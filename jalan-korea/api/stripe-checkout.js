// Vercel Serverless API for Jalan Korea Stripe Checkout & Customer Billing Portal.
// Verifies Firebase ID token and stores stripeCustomerId in Firestore `jalankorea_profiles/{uid}`.
import { getProfileDoc, mergeProfileDoc, verifyFirebaseIdToken } from './_firestoreAdmin.js';

async function stripePost(path, secretKey, params) {
  const res = await fetch(`https://api.stripe.com/v1${path}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${secretKey}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams(params).toString(),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error?.message || `Stripe error ${res.status}`);
  return data;
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const stripeKey = process.env.STRIPE_SECRET_KEY;
  if (!stripeKey) return res.status(503).json({ error: 'STRIPE_SECRET_KEY is not configured.' });

  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  if (!token) return res.status(401).json({ error: 'Missing Authorization Bearer token.' });

  let user;
  try {
    user = await verifyFirebaseIdToken(token);
  } catch (e) {
    return res.status(401).json({ error: e.message || 'Invalid Firebase ID token.' });
  }

  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const returnUrl = String(body.returnUrl || 'https://jalan-korea.vercel.app').replace(/\/+$/, '');

  let prof = {};
  const hasAdminDb = Boolean(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
  if (hasAdminDb) {
    try { prof = await getProfileDoc(user.uid); } catch { prof = {}; }
  }

  const customerId = typeof prof.stripeCustomerId === 'string' && prof.stripeCustomerId
    ? prof.stripeCustomerId
    : (typeof body.stripeCustomerId === 'string' ? body.stripeCustomerId : undefined);
  const active = prof.subscriptionStatus === 'active' || prof.subscriptionStatus === 'trialing';

  try {
    if (customerId && (body.mode === 'portal' || active)) {
      const portal = await stripePost('/billing_portal/sessions', stripeKey, {
        customer: customerId,
        return_url: `${returnUrl}?portal=done`,
      });
      return res.status(200).json({ url: portal.url, via: 'portal' });
    }

    if (!body.priceId || (body.plan !== 'pro' && body.plan !== 'plus')) {
      return res.status(400).json({ error: 'Missing valid priceId or plan (pro/plus).' });
    }

    let ensuredCustomerId = customerId;
    if (!ensuredCustomerId) {
      const customer = await stripePost('/customers', stripeKey, {
        ...(user.email ? { email: user.email } : {}),
        'metadata[user_id]': user.uid,
        'metadata[app]': 'jalan-korea',
      });
      ensuredCustomerId = customer.id;
      if (hasAdminDb) {
        await mergeProfileDoc(user.uid, {
          pricingTier: body.pricingTier || 'tier2',
          stripeCustomerId: ensuredCustomerId,
          planType: prof.planType || 'free',
          subscriptionStatus: prof.subscriptionStatus || 'inactive',
          updatedAt: new Date().toISOString(),
        }).catch(() => {});
      }
    }

    const session = await stripePost('/checkout/sessions', stripeKey, {
      mode: 'subscription',
      customer: ensuredCustomerId,
      'line_items[0][price]': body.priceId,
      'line_items[0][quantity]': '1',
      client_reference_id: user.uid,
      success_url: `${returnUrl}?checkout=success`,
      cancel_url: `${returnUrl}?checkout=cancel`,
      allow_promotion_codes: 'true',
      'metadata[user_id]': user.uid,
      'metadata[plan]': body.plan,
      'metadata[pricing_tier]': body.pricingTier || 'tier2',
      'metadata[billing_cycle]': body.billingCycle || 'yearly',
      'subscription_data[metadata][user_id]': user.uid,
      'subscription_data[metadata][plan]': body.plan,
      'subscription_data[metadata][pricing_tier]': body.pricingTier || 'tier2',
    });

    return res.status(200).json({ url: session.url, via: 'checkout' });
  } catch (e) {
    return res.status(500).json({ error: e.message || String(e) });
  }
}
