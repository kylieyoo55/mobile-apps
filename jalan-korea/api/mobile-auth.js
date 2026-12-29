// Vercel Serverless OAuth bridge for Jalan Korea native APK/mobile Google Sign-In.
import crypto from 'crypto';

const DEFAULT_CLIENT_ID = process.env.GOOGLE_OAUTH_CLIENT_ID || '';

const ALLOWED_SCHEMES = ['jalankorea://', 'exp://'];

function isAllowedRedirect(url) {
  return typeof url === 'string' && ALLOWED_SCHEMES.some((s) => url.startsWith(s));
}

async function readBodyParams(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(req.body)) {
      if (v !== undefined && v !== null) p.set(k, String(v));
    }
    return p;
  }
  if (typeof req.body === 'string') return new URLSearchParams(req.body);
  if (Buffer.isBuffer(req.body)) return new URLSearchParams(req.body.toString('utf8'));
  const chunks = [];
  for await (const chunk of req) chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  return new URLSearchParams(Buffer.concat(chunks).toString('utf8'));
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'jalan-korea.vercel.app';
  const proto = String(req.headers['x-forwarded-proto'] || 'https').split(',')[0].trim();
  const selfUrl = `${proto}://${host}/api/mobile-auth`;

  if (req.method === 'POST') {
    const body = await readBodyParams(req);
    const state = body.get('state') || '';
    const target = isAllowedRedirect(state) ? state : 'jalankorea://auth';
    const out = new URLSearchParams();
    for (const k of ['id_token', 'access_token', 'error', 'error_description']) {
      const v = body.get(k);
      if (v) out.set(k, v);
    }
    if (!body.get('id_token') && !body.get('error')) out.set('error', 'missing_id_token');
    const sep = target.includes('?') ? '&' : '?';
    res.writeHead(302, { Location: `${target}${sep}${out.toString()}` });
    res.end();
    return;
  }

  const redirect = req.query?.redirect;
  if (typeof redirect === 'string' && redirect.length > 0) {
    if (!isAllowedRedirect(redirect)) {
      res.status(400).json({ error: 'Invalid redirect scheme. Expected jalankorea:// or exp://.' });
      return;
    }
    if (!DEFAULT_CLIENT_ID) {
      res.status(503).json({ error: 'GOOGLE_OAUTH_CLIENT_ID is not configured on Vercel for jalan-korea-v2.' });
      return;
    }
    const nonce = crypto.randomBytes(16).toString('hex');
    const params = new URLSearchParams({
      client_id: DEFAULT_CLIENT_ID,
      redirect_uri: selfUrl,
      response_type: 'id_token',
      response_mode: 'form_post',
      scope: 'openid email profile',
      nonce,
      prompt: 'select_account',
      state: redirect,
    });
    res.writeHead(302, { Location: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}` });
    res.end();
    return;
  }

  res.status(200).setHeader('Content-Type', 'text/html; charset=utf-8').send(`<!doctype html>
<html><head><meta charset="utf-8" /><title>Jalan Korea Sign-In</title></head>
<body style="font-family:sans-serif;background:#F3F8FC;color:#26323F;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0">
  <div style="background:#fff;border-radius:22px;padding:28px;text-align:center;box-shadow:0 10px 28px rgba(123,163,194,.16)">
    <h2>Returning to Jalan Korea…</h2>
    <a href="jalankorea://auth" style="display:inline-block;margin-top:12px;background:#7ABDE0;color:#fff;padding:12px 22px;border-radius:14px;text-decoration:none;font-weight:700">Open Jalan Korea</a>
  </div>
</body></html>`);
}
