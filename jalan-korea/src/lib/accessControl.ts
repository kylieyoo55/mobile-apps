// Identical Momoring subscription tiers, PPP regional pricing, 7-day Reverse Trial, and Stripe checkout helper.
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';
import type { G, NL, Track } from '../types';

export type PlanType = 'free' | 'pro' | 'plus';
export type PricingTier = 'tier1' | 'kr' | 'tier2';
export type BillingCycle = 'monthly' | 'yearly';
export type PaywallReason = 'node' | 'track' | 'drama' | 'report' | 'mock' | 'upgrade';

export const TRIAL_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;

export type SubscriptionState = {
  planType: PlanType;
  pricingTier: PricingTier;
  pricingTierManual?: boolean;
  billingCycle: BillingCycle;
  activeTrack: Track | null;
  trialStartedAt?: string | null;
  trialEndsAt?: string | null;
  stripeCustomerId: string | null;
  subscriptionStatus: string;
  simPlan?: PlanType | null;
};

export type TierPricing = {
  badge: G;
  currency: string;
  freeLabel: string;
  pro: { monthly: string; yearly: string; monthlyNote?: G; yearlySavingsPct: number };
  plus: { monthly: string; yearly: string; monthlyNote?: G; yearlySavingsPct: number };
};

export const PRICING_BY_TIER: Record<PricingTier, TierPricing> = {
  tier1: {
    badge: { id: 'Global (USD $)', en: 'Global (USD $)' },
    currency: 'USD',
    freeLabel: '$0',
    pro: { monthly: '$7.99', yearly: '$59.99', yearlySavingsPct: 37 },
    plus: { monthly: '$11.99', yearly: '$89.99', yearlySavingsPct: 37 },
  },
  kr: {
    badge: { id: 'Korea (KRW ₩)', en: 'Korea (KRW ₩)' },
    currency: 'KRW',
    freeLabel: '₩0',
    pro: { monthly: '₩8,900', yearly: '₩69,000', yearlySavingsPct: 35 },
    plus: { monthly: '₩12,900', yearly: '₩99,000', yearlySavingsPct: 36 },
  },
  tier2: {
    badge: { id: 'Indonesia / Emerging (USD $)', en: 'Emerging (USD $)' },
    currency: 'USD',
    freeLabel: '$0',
    pro: {
      monthly: '$2.99',
      yearly: '$24.99',
      monthlyNote: { id: 'Referensi Indonesia: 49.000 IDR', en: 'ID ref: 49,000 IDR' },
      yearlySavingsPct: 30,
    },
    plus: {
      monthly: '$4.99',
      yearly: '$39.99',
      monthlyNote: { id: 'Referensi Indonesia: 79.000 IDR', en: 'ID ref: 79,000 IDR' },
      yearlySavingsPct: 33,
    },
  },
};

const TIER2_TZ = /Jakarta|Makassar|Jayapura|Bangkok|Ho_Chi_Minh|Saigon|Manila|Istanbul|Kuala_Lumpur|Yangon|Phnom_Penh|Vientiane|Lagos|Nairobi|Cairo|Johannesburg|Casablanca|Warsaw|Bucharest|Budapest|Prague|Sofia|Belgrade|Kyiv|Almaty|Tashkent|Karachi|Dhaka|Kolkata|Mumbai/i;
const KR_TZ = /Seoul/i;

export function detectPricingTier(): PricingTier {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone ?? '';
    if (tz) {
      if (KR_TZ.test(tz)) return 'kr';
      if (TIER2_TZ.test(tz)) return 'tier2';
      return 'tier1';
    }
  } catch { /* ignore */ }
  return 'tier2';
}

export function defaultSubscription(): SubscriptionState {
  const now = Date.now();
  return {
    planType: 'free',
    pricingTier: detectPricingTier(),
    pricingTierManual: false,
    billingCycle: 'yearly',
    activeTrack: null,
    trialStartedAt: new Date(now).toISOString(),
    trialEndsAt: new Date(now + TRIAL_DAYS * DAY_MS).toISOString(),
    stripeCustomerId: null,
    subscriptionStatus: 'inactive',
    simPlan: null,
  };
}

export function isTrialActive(sub: SubscriptionState, isAdmin = false): boolean {
  if (isAdmin && sub.simPlan) return false;
  if (sub.planType !== 'free') return false;
  if (!sub.trialEndsAt) return false;
  const ends = Date.parse(sub.trialEndsAt);
  return Number.isFinite(ends) && ends > Date.now();
}

export function trialDaysLeft(sub: SubscriptionState, isAdmin = false): number {
  if (!isTrialActive(sub, isAdmin) || !sub.trialEndsAt) return 0;
  return Math.max(1, Math.ceil((Date.parse(sub.trialEndsAt) - Date.now()) / DAY_MS));
}

export function effectivePlan(sub: SubscriptionState, isAdmin = false): PlanType {
  if (isAdmin && sub.simPlan) return sub.simPlan;
  if (sub.planType !== 'free') return sub.planType;
  if (isTrialActive(sub, isAdmin)) return 'pro';
  return 'free';
}

export const isUnrestrictedAdmin = (sub: SubscriptionState, isAdmin = false) => isAdmin && !sub.simPlan;

export function canAccessTrack(sub: SubscriptionState, track: Track, isAdmin = false): boolean {
  if (isUnrestrictedAdmin(sub, isAdmin)) return true;
  if (effectivePlan(sub, isAdmin) === 'plus') return true;
  return !sub.activeTrack || sub.activeTrack === track;
}

export function canAccessChapter(sub: SubscriptionState, chapterNum: number, track: Track, isAdmin = false): boolean {
  if (isUnrestrictedAdmin(sub, isAdmin)) return true;
  const plan = effectivePlan(sub, isAdmin);
  if (plan === 'plus') return true;
  if (plan === 'pro') return canAccessTrack(sub, track, isAdmin);
  return chapterNum <= 1 && canAccessTrack(sub, track, isAdmin);
}

export function canAccessDramaScenario(sub: SubscriptionState, indexInGroup: number, isAdmin = false): boolean {
  if (isUnrestrictedAdmin(sub, isAdmin)) return true;
  const plan = effectivePlan(sub, isAdmin);
  if (plan === 'plus') return true;
  if (plan === 'pro') return indexInGroup < 5;
  return indexInGroup === 0;
}

export function canAccessParentReport(sub: SubscriptionState, isAdmin = false): boolean {
  if (isUnrestrictedAdmin(sub, isAdmin)) return true;
  const plan = effectivePlan(sub, isAdmin);
  return plan === 'pro' || plan === 'plus';
}

export function canAccessMockTest(sub: SubscriptionState, setNum: number, isAdmin = false): boolean {
  if (isUnrestrictedAdmin(sub, isAdmin)) return true;
  const plan = effectivePlan(sub, isAdmin);
  if (plan === 'plus') return true;
  if (plan === 'pro') return setNum <= 10;
  return setNum === 1;
}

export function recommendedPlanFor(sub: SubscriptionState, reason?: PaywallReason, isAdmin = false): 'pro' | 'plus' {
  if (reason === 'track') return 'plus';
  return effectivePlan(sub, isAdmin) === 'pro' ? 'plus' : 'pro';
}

export function paywallMessage(reason: PaywallReason | undefined, sub: SubscriptionState, nl: NL, isAdmin = false): string {
  const plan = effectivePlan(sub, isAdmin);
  const id = nl === 'id';
  switch (reason) {
    case 'node':
      return plan === 'free'
        ? (id ? 'Bab pertama gratis 100%! Upgrade ke Pro untuk membuka semua level di jalurmu.' : 'Starter is free! Upgrade to Pro to unlock every level in your track.')
        : (id ? 'Upgrade ke Plus untuk membuka semua 3 jalur (General + TOPIK + EPS-TOPIK)!' : 'Upgrade to Plus to unlock all 3 tracks (General + TOPIK + EPS-TOPIK)!');
    case 'track':
      return id
        ? 'Pro membuka 1 jalur penuh. Upgrade ke Plus untuk membuka General + TOPIK + EPS-TOPIK sekaligus!'
        : 'Pro includes 1 full track. Upgrade to Plus to unlock General + TOPIK + EPS-TOPIK together!';
    case 'drama':
      return plan === 'free'
        ? (id ? 'Episode 1 setiap kategori K-Drama gratis! Pro membuka 5 ep/kategori, Plus membuka 100% semua episode.' : 'Episode #1 of every K-Drama category is free! Pro unlocks 5/category; Plus unlocks 100%!')
        : (id ? 'Pro membuka 5 episode per kategori. Upgrade ke Plus untuk semua 100 episode K-Drama!' : 'Pro includes 5 episodes per category. Upgrade to Plus for all 100 K-Drama episodes!');
    case 'report':
      return id
        ? 'Laporan belajar mingguan lengkap tersedia di Pro & Plus (termasuk 7 hari uji coba gratis)!'
        : 'Full weekly progress reports are included in Pro & Plus (and your 7-day free trial)!';
    case 'mock':
      return id
        ? 'Free: Tryout Resmi #1 gratis · Pro: hingga 10 paket · Plus: semua paket Tryout Resmi TOPIK I, II & EPS-TOPIK CBT tanpa batas!'
        : 'Free: Official Mock #1 · Pro: up to 10 papers · Plus: all official TOPIK I, TOPIK II & EPS-TOPIK CBT papers unlimited!';
    default:
      return id
        ? 'Pilih paket terbaik untuk perjalanan belajar bahasa Koreamu!'
        : 'Choose the best plan for your Korean learning journey.';
  }
}

export function planLabel(plan: PlanType): string {
  return plan === 'plus' ? 'Plus' : plan === 'pro' ? 'Pro' : 'Free';
}

export function stripePriceId(tier: PricingTier, plan: 'pro' | 'plus', cycle: BillingCycle): string | undefined {
  const key = `EXPO_PUBLIC_STRIPE_PRICE_${tier.toUpperCase()}_${plan.toUpperCase()}_${cycle.toUpperCase()}`;
  return (process.env as Record<string, string | undefined>)[key];
}

export async function startStripeCheckout(params: {
  mode?: 'checkout' | 'portal';
  plan: 'pro' | 'plus';
  pricingTier: PricingTier;
  billingCycle: BillingCycle;
  userId?: string;
  email?: string;
  accessToken?: string;
  stripeCustomerId?: string | null;
}): Promise<{ ok: boolean; configured: boolean; error?: string }> {
  const endpoint = process.env.EXPO_PUBLIC_STRIPE_CHECKOUT_URL;
  if (!endpoint) return { ok: false, configured: false };
  const priceId = stripePriceId(params.pricingTier, params.plan, params.billingCycle);
  if (params.mode !== 'portal' && !priceId) {
    return { ok: false, configured: true, error: `Missing Price ID for ${params.pricingTier}/${params.plan}/${params.billingCycle}` };
  }
  const returnUrl = Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.origin : 'jalankorea://';
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (params.accessToken) headers.Authorization = `Bearer ${params.accessToken}`;
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        mode: params.mode ?? 'checkout',
        priceId,
        plan: params.plan,
        pricingTier: params.pricingTier,
        billingCycle: params.billingCycle,
        userId: params.userId,
        email: params.email,
        stripeCustomerId: params.stripeCustomerId,
        returnUrl,
      }),
    });
    if (!res.ok) return { ok: false, configured: true, error: `HTTP ${res.status}` };
    const data = (await res.json()) as { url?: string };
    if (!data.url) return { ok: false, configured: true, error: 'Missing checkout URL' };
    if (Platform.OS === 'web' && typeof window !== 'undefined') window.location.href = data.url;
    else await WebBrowser.openBrowserAsync(data.url);
    return { ok: true, configured: true };
  } catch (e) {
    return { ok: false, configured: true, error: (e as Error).message };
  }
}
