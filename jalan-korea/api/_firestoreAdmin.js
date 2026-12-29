// Zero-dependency Firebase Auth token verifier & Firestore REST helper for Jalan Korea Vercel Serverless Functions.
// Uses FIREBASE_SERVICE_ACCOUNT_JSON (from jalan-korea-v2) for trusted writes to `jalankorea_profiles/{uid}`.
import crypto from 'crypto';

let cachedToken = { token: '', exp: 0 };

function base64url(input) {
  return Buffer.from(input).toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function parseServiceAccount() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw) throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON is not configured.');
  const sa = typeof raw === 'string' ? JSON.parse(raw) : raw;
  if (!sa.client_email || !sa.private_key || !sa.project_id) {
    throw new Error('Invalid FIREBASE_SERVICE_ACCOUNT_JSON (missing client_email, private_key, or project_id).');
  }
  return sa;
}

async function getGoogleAccessToken() {
  const now = Math.floor(Date.now() / 1000);
  if (cachedToken.token && cachedToken.exp > now + 60) return cachedToken.token;

  const sa = parseServiceAccount();
  const header = base64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = base64url(
    JSON.stringify({
      iss: sa.client_email,
      scope: 'https://www.googleapis.com/auth/datastore',
      aud: 'https://oauth2.googleapis.com/token',
      iat: now,
      exp: now + 3600,
    }),
  );
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(`${header}.${claim}`);
  const sig = base64url(signer.sign(sa.private_key));
  const assertion = `${header}.${claim}.${sig}`;

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }).toString(),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) {
    throw new Error(data.error_description || data.error || `Google OAuth token error (${res.status})`);
  }
  cachedToken = { token: data.access_token, exp: now + Number(data.expires_in || 3600) };
  return cachedToken.token;
}

function toFirestoreValue(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  return { stringValue: String(v) };
}

function fromFirestoreFields(fields = {}) {
  const out = {};
  for (const [k, val] of Object.entries(fields)) {
    if ('stringValue' in val) out[k] = val.stringValue;
    else if ('booleanValue' in val) out[k] = val.booleanValue;
    else if ('integerValue' in val) out[k] = Number(val.integerValue);
    else if ('doubleValue' in val) out[k] = Number(val.doubleValue);
    else if ('nullValue' in val) out[k] = null;
  }
  return out;
}

/** Verifies a Firebase Auth ID token using Firebase Identity Toolkit REST API. */
export async function verifyFirebaseIdToken(idToken) {
  const apiKey = process.env.EXPO_PUBLIC_FIREBASE_API_KEY;
  if (!apiKey) throw new Error('EXPO_PUBLIC_FIREBASE_API_KEY is not configured.');
  const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken }),
  });
  const data = await res.json().catch(() => ({}));
  const user = data?.users?.[0];
  if (!res.ok || !user?.localId) {
    throw new Error('Invalid or expired Firebase ID token.');
  }
  return { uid: user.localId, email: user.email || undefined };
}

export async function getProfileDoc(uid) {
  const sa = parseServiceAccount();
  const token = await getGoogleAccessToken();
  const url = `https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents/jalankorea_profiles/${encodeURIComponent(uid)}`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (res.status === 404) return {};
  if (!res.ok) throw new Error(`Firestore read failed (${res.status})`);
  const doc = await res.json();
  return fromFirestoreFields(doc.fields);
}

export async function mergeProfileDoc(uid, patch) {
  const sa = parseServiceAccount();
  const token = await getGoogleAccessToken();
  const keys = Object.keys(patch).filter((k) => patch[k] !== undefined);
  const mask = keys.map((k) => `updateMask.fieldPaths=${encodeURIComponent(k)}`).join('&');
  const url = `https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents/jalankorea_profiles/${encodeURIComponent(uid)}?${mask}`;
  const fields = {};
  for (const k of keys) fields[k] = toFirestoreValue(patch[k]);
  const res = await fetch(url, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields }),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Firestore write failed (${res.status}): ${errText}`);
  }
}

export async function findProfileUidByCustomerId(stripeCustomerId) {
  const sa = parseServiceAccount();
  const token = await getGoogleAccessToken();
  const url = `https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents:runQuery`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: 'jalankorea_profiles' }],
        where: {
          fieldFilter: {
            field: { fieldPath: 'stripeCustomerId' },
            op: 'EQUAL',
            value: { stringValue: stripeCustomerId },
          },
        },
        limit: 1,
      },
    }),
  });
  if (!res.ok) return null;
  const rows = await res.json().catch(() => []);
  const name = rows?.[0]?.document?.name;
  if (!name) return null;
  return name.split('/').pop() || null;
}
