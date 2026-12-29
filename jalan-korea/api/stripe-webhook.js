// Vercel Serverless Stripe Webhook for Jalan Korea.
// Verifies Stripe-Signature HMAC-SHA256 and syncs subscription entitlements to Firestore `jalankorea_profiles/{uid}`.
import crypto from 'crypto';
import { findProfileUidByCustomerId, mergeProfileDoc } from './_firestoreAdmin.js';

export const config = {
  api: {
    bodyParser: false,
  },
};

async function readRawBody(req) {
  if (Buffer.isBuffer(req.body)) return req.body;
  if (typeof req.body === 'string') return Buffer.from(req.body, 'utf8');
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk, 'utf8') : chunk);
  }
  return Buffer.concat(chunks);
}

function verifyStripeSignature(rawBody, header, secret) {
  if (!header) return false;
  const parts = Object.fromEntries(
    String(header)
      .split(',')
      .map((kv) => {
        const idx = kv.indexOf('=');
        return idx < 0 ? [kv, ''] : [kv.slice(0, idx).trim(), kv.slice(idx + 1).trim()];
      }),
  );
  const ts = parts.t;
  const sig = parts.v1;
  if (!ts || !sig) return false;
  const ageSec = Math.abs(Math.floor(Date.now() / 1000) - Number(ts));
  if (!Number.isFinite(ageSec) || ageSec > 300) return false;
  const expected = crypto.createHmac('sha256', secret).update(`${ts}.${rawBody.toString('utf8')}`).digest('hex');
  if (expected.length !== sig.length) return false;
  return crypto.timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(sig, 'hex'));
}

const parseList = (v) =>
  new Set(
    String(v || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  );

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).send('Method not allowed');

  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) return res.status(503).send('Missing STRIPE_WEBHOOK_SECRET');

  const rawBody = await readRawBody(req);
  const sigHeader = req.headers['stripe-signature'];
  if (!verifyStripeSignature(rawBody, sigHeader, webhookSecret)) {
    return res.status(400).send('Invalid Stripe signature');
  }

  let event;
  try {
    event = JSON.parse(rawBody.toString('utf8'));
  } catch {
    return res.status(400).send('Invalid JSON payload');
  }

  const plusIds = parseList(process.env.STRIPE_PLUS_PRICE_IDS);
  const proIds = parseList(process.env.STRIPE_PRO_PRICE_IDS);

  try {
    if (event.type === 'checkout.session.completed') {
      const s = event.data?.object || {};
      const uid = s.metadata?.user_id || s.client_reference_id;
      const plan = s.metadata?.plan === 'plus' ? 'plus' : 'pro';
      if (uid) {
        await mergeProfileDoc(uid, {
          planType: plan,
          pricingTier: s.metadata?.pricing_tier || 'tier2',
          stripeCustomerId: s.customer || null,
          subscriptionStatus: 'active',
          updatedAt: new Date().toISOString(),
        });
      }
    } else if (event.type === 'customer.subscription.updated' || event.type === 'customer.subscription.deleted') {
      const sub = event.data?.object || {};
      const isDeleted = event.type === 'customer.subscription.deleted';
      const status = isDeleted ? 'canceled' : (sub.status || 'inactive');
      const priceId = sub.items?.data?.[0]?.price?.id;
      const active = !isDeleted && (status === 'active' || status === 'trialing');

      let planType;
      if (!active && (status === 'canceled' || status === 'unpaid')) planType = 'free';
      else if (priceId && plusIds.has(priceId)) planType = 'plus';
      else if (priceId && proIds.has(priceId)) planType = 'pro';
      else if (sub.metadata?.plan === 'plus' || sub.metadata?.plan === 'pro') planType = sub.metadata.plan;

      const patch = {
        subscriptionStatus: status,
        updatedAt: new Date().toISOString(),
      };
      if (planType) patch.planType = planType;

      let uid = sub.metadata?.user_id || null;
      if (!uid && sub.customer) uid = await findProfileUidByCustomerId(sub.customer);
      if (uid) await mergeProfileDoc(uid, patch);
    }

    return res.status(200).json({ received: true });
  } catch (e) {
    return res.status(500).json({ error: e.message || String(e) });
  }
}
