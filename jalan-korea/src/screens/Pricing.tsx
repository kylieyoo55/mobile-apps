// Jalan Korea Plans screen (identical structure & tiers to Momoring Plans, styled in Milky Pastel Sky Blue + Convenience Store Tiger).
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  PRICING_BY_TIER,
  paywallMessage,
  recommendedPlanFor,
  startStripeCheckout,
  type BillingCycle,
  type PaywallReason,
  type PlanType,
  type PricingTier,
} from '../lib/accessControl';
import { useAuth } from '../lib/auth';
import { useNav } from '../nav';
import { useStore, useSubscription } from '../store';
import { C } from '../theme';
import { Img, showToast } from '../ui';

function CheckRow({ text, muted = false }: { text: string; muted?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginTop: 7 }}>
      <Ionicons name="checkmark" size={16} color={muted ? C.muted : C.skyDark} style={{ marginRight: 8, marginTop: 1 }} />
      <Text style={{ flex: 1, fontSize: 13.5, lineHeight: 19, color: muted ? C.sub : C.text, fontWeight: '500' }}>{text}</Text>
    </View>
  );
}

export function PricingScreen({ reason, recommended }: { reason?: PaywallReason; recommended?: 'pro' | 'plus' }) {
  const { s } = useStore();
  const { sub, setSub, isAdmin, plan: currentPlan, trialActive, trialDaysLeft } = useSubscription();
  const { session, getIdToken } = useAuth();
  const nav = useNav();
  const ins = useSafeAreaInsets();
  const nl = s.nl;
  const id = nl === 'id';

  const defaultRec = recommended ?? recommendedPlanFor(sub, reason, isAdmin);
  const [selected, setSelected] = useState<PlanType>(defaultRec);
  const [cycle, setCycle] = useState<BillingCycle>(sub.billingCycle ?? 'yearly');
  const [tierView, setTierView] = useState<PricingTier>(sub.pricingTier);
  const [busy, setBusy] = useState(false);

  const tier = isAdmin ? tierView : sub.pricingTier;
  const pricing = PRICING_BY_TIER[tier];
  const proPrice = cycle === 'yearly' ? pricing.pro.yearly : pricing.pro.monthly;
  const plusPrice = cycle === 'yearly' ? pricing.plus.yearly : pricing.plus.monthly;
  const proNote = cycle === 'monthly' ? pricing.pro.monthlyNote?.[nl] : undefined;
  const plusNote = cycle === 'monthly' ? pricing.plus.monthlyNote?.[nl] : undefined;

  const onContinue = async () => {
    if (selected === 'free') { nav.back(); return; }
    setBusy(true);
    try {
      const idToken = await getIdToken();
      const res = await startStripeCheckout({
        mode: sub.subscriptionStatus === 'active' && sub.stripeCustomerId ? 'portal' : 'checkout',
        plan: selected,
        pricingTier: tier,
        billingCycle: cycle,
        userId: session?.user.id,
        email: session?.user.email,
        accessToken: idToken ?? session?.access_token,
        stripeCustomerId: sub.stripeCustomerId,
      });
      if (res.ok) return;
      if (!res.configured) {
        if (isAdmin || __DEV__) {
          setSub({
            planType: selected,
            billingCycle: cycle,
            pricingTier: tier,
            subscriptionStatus: 'active',
            simPlan: isAdmin ? selected : null,
          });
          showToast(id ? `Beralih ke paket ${selected.toUpperCase()} (mode pratinjau)` : `Switched to ${selected.toUpperCase()} (preview mode)`);
          nav.back();
          return;
        }
        showToast(id ? 'Sistem pembayaran sedang disiapkan.' : 'Checkout is being configured.');
      } else {
        showToast(id ? `Gagal membuka checkout: ${res.error ?? ''}` : `Could not open checkout: ${res.error ?? ''}`);
      }
    } finally {
      setBusy(false);
    }
  };

  const cardStyle = (p: PlanType) => {
    const active = selected === p;
    return {
      backgroundColor: '#FFFFFF',
      borderRadius: 22,
      padding: 18,
      marginBottom: 13,
      borderWidth: active ? 2.5 : 1.5,
      borderColor: active ? C.sky : C.line,
      shadowColor: C.shadow,
      shadowOpacity: active ? 0.2 : 0.1,
      shadowRadius: active ? 14 : 8,
      shadowOffset: { width: 0, height: 6 },
      elevation: active ? 4 : 2,
    } as const;
  };

  const ctaText =
    selected === 'free'
      ? (id ? 'Lanjut Gratis' : 'Continue Free')
      : !trialActive && selected === currentPlan && !isAdmin
        ? (id ? 'Paket Aktif Saat Ini' : 'Current Plan')
        : selected === 'plus'
          ? (id ? 'Mulai dengan Plus' : 'Start Plus Plan')
          : (id ? 'Mulai dengan Pro' : 'Start Pro Plan');

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }} bounces={false}>
        {/* Milky Pastel Sky Blue top hero with user's exact Convenience Store Tiger */}
        <LinearGradient
          colors={[C.headerFrom, C.headerTo]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            paddingTop: Math.max(ins.top, 14) + 8,
            paddingBottom: 26,
            paddingHorizontal: 20,
            borderBottomLeftRadius: 28,
            borderBottomRightRadius: 28,
            overflow: 'hidden',
          }}
        >
          <View pointerEvents="none" style={{ position: 'absolute', right: 4, bottom: -10 }}>
            <Img k="tiger_main" width={136} />
          </View>

          <Pressable
            onPress={nav.back}
            style={{
              width: 36, height: 36, borderRadius: 18,
              backgroundColor: 'rgba(255,255,255,0.32)', alignItems: 'center', justifyContent: 'center', marginBottom: 14,
            }}
          >
            <Ionicons name="close" size={20} color="#fff" />
          </Pressable>

          <Text style={{ fontSize: 28, fontWeight: '900', color: '#fff', letterSpacing: -0.3 }}>Jalan Korea Plans</Text>
          <Text style={{ fontSize: 14.5, fontWeight: '600', color: 'rgba(255,255,255,0.95)', marginTop: 4, maxWidth: '62%' }}>
            {id ? 'Pilih paket belajar bahasa Korea yang paling pas' : 'Choose the best plan for your Korean journey'}
          </Text>
          {trialActive ? (
            <View style={{ alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.28)', borderRadius: 999, paddingHorizontal: 11, paddingVertical: 5, marginTop: 10 }}>
              <Text style={{ fontSize: 12, fontWeight: '800', color: '#fff' }}>
                {id ? `🎁 Uji Coba Pro Gratis D-${trialDaysLeft} · Tanpa Kartu Kredit` : `🎁 Pro Free Trial D-${trialDaysLeft} · No card required`}
              </Text>
            </View>
          ) : null}
        </LinearGradient>

        <View style={{ paddingHorizontal: 18, paddingTop: 14 }}>
          {reason ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: C.skySoft, borderWidth: 1, borderColor: C.skyPastel, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 11, marginBottom: 12 }}>
              <Ionicons name="lock-open" size={18} color={C.skyDark} style={{ marginRight: 9 }} />
              <Text style={{ flex: 1, fontSize: 13.5, fontWeight: '700', color: C.skyDark, lineHeight: 19 }}>
                {paywallMessage(reason, sub, nl, isAdmin)}
              </Text>
            </View>
          ) : null}

          {/* Billing cycle toggle + PPP region badge */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, gap: 8, flexWrap: 'wrap' }}>
            <View style={{ flexDirection: 'row', backgroundColor: C.skySoft, borderRadius: 999, padding: 3 }}>
              {(['monthly', 'yearly'] as const).map((c) => {
                const on = cycle === c;
                return (
                  <Pressable key={c} onPress={() => setCycle(c)} style={{ paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999, backgroundColor: on ? '#fff' : 'transparent' }}>
                    <Text style={{ fontSize: 12.5, fontWeight: '800', color: on ? C.skyDark : C.sub }}>
                      {c === 'monthly'
                        ? (id ? 'Bulanan' : 'Monthly')
                        : (id ? `Tahunan · Hemat ${pricing.pro.yearlySavingsPct}%` : `Yearly · Save ${pricing.pro.yearlySavingsPct}%`)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <View style={{ backgroundColor: '#fff', borderWidth: 1, borderColor: C.line, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 }}>
              <Text style={{ fontSize: 11.5, fontWeight: '700', color: C.sub }}>{pricing.badge[nl]}</Text>
            </View>
          </View>

          {isAdmin ? (
            <View style={{ flexDirection: 'row', gap: 6, marginBottom: 12 }}>
              {(['kr', 'tier1', 'tier2'] as const).map((tv) => (
                <Pressable key={tv} onPress={() => setTierView(tv)} style={{ flex: 1, paddingVertical: 6, borderRadius: 10, alignItems: 'center', backgroundColor: tierView === tv ? C.text : C.skySoft }}>
                  <Text style={{ fontSize: 11.5, fontWeight: '700', color: tierView === tv ? '#fff' : C.sub }}>
                    {tv === 'kr' ? 'KR (₩)' : tv === 'tier1' ? 'Global ($)' : 'Emerging ($)'}
                  </Text>
                </Pressable>
              ))}
            </View>
          ) : null}

          {/* FREE card */}
          <Pressable onPress={() => setSelected('free')} style={cardStyle('free')}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ fontSize: 20, fontWeight: '900', color: C.text }}>Free</Text>
              <Text style={{ fontSize: 20, fontWeight: '900', color: C.sub }}>{pricing.freeLabel}</Text>
            </View>
            <CheckRow muted text={id ? 'Lab Hangul Dasar (Audio Presisi WaveNet) 100% gratis' : 'Hangul Starter Lab (Precise WaveNet Audio) 100% free'} />
            <CheckRow muted text={id ? 'Bab 1 penuh + Episode 1 setiap kategori K-Drama' : 'Full Chapter 1 + Episode #1 of every K-Drama category'} />
            <CheckRow muted text={id ? 'Tryout #1 gratis per jenis ujian' : 'Free Mock Test #1 per exam format'} />
          </Pressable>

          {/* PRO card */}
          <Pressable onPress={() => setSelected('pro')} style={cardStyle('pro')}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={{ fontSize: 20, fontWeight: '900', color: C.text }}>Pro</Text>
                <View style={{ backgroundColor: C.skySoft, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3 }}>
                  <Text style={{ fontSize: 11, fontWeight: '800', color: C.skyDark }}>POPULAR</Text>
                </View>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={{ fontSize: 21, fontWeight: '900', color: C.skyDark }}>
                  {proPrice}
                  <Text style={{ fontSize: 12, fontWeight: '600', color: C.sub }}>/{cycle === 'yearly' ? 'yr' : 'mo'}</Text>
                </Text>
                {proNote ? <Text style={{ fontSize: 11, color: C.sub }}>{proNote}</Text> : null}
              </View>
            </View>
            <CheckRow text={id ? '1 jalur penuh 150 Bab (General OR TOPIK OR EPS-TOPIK)' : '1 full 150-Chapter track (General OR TOPIK OR EPS-TOPIK)'} />
            <CheckRow text={id ? 'K-Drama: 5 episode per kategori (50 episode)' : 'K-Drama: 5 episodes per category (50 episodes)'} />
            <CheckRow text={id ? 'Laporan Belajar Mingguan + Audio Hibrida Google Penuh' : 'Weekly Parent Report + Full Hybrid Google Cloud TTS'} />
          </Pressable>

          {/* PLUS card */}
          <Pressable onPress={() => setSelected('plus')} style={cardStyle('plus')}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={{ fontSize: 20, fontWeight: '900', color: C.text }}>Plus</Text>
                <View style={{ backgroundColor: '#FEF3C7', borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3 }}>
                  <Text style={{ fontSize: 11, fontWeight: '800', color: '#B45309' }}>ALL ACCESS</Text>
                </View>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={{ fontSize: 21, fontWeight: '900', color: C.skyDark }}>
                  {plusPrice}
                  <Text style={{ fontSize: 12, fontWeight: '600', color: C.sub }}>/{cycle === 'yearly' ? 'yr' : 'mo'}</Text>
                </Text>
                {plusNote ? <Text style={{ fontSize: 11, color: C.sub }}>{plusNote}</Text> : null}
              </View>
            </View>
            <CheckRow text={id ? 'SEMUA 3 jalur penuh (450 Bab: General 150 + TOPIK 150 + EPS-TOPIK 150)' : 'ALL 3 full tracks (450 Chapters: General 150 + TOPIK 150 + EPS-TOPIK 150)'} />
            <CheckRow text={id ? 'K-Drama 100% terbuka (semua 100 episode)' : 'K-Drama 100% unlocked (all 100 episodes)'} />
            <CheckRow text={id ? '50 paket Tryout TOPIK I, TOPIK II & EPS-TOPIK tanpa batas + Sertifikat Resmi' : 'All 50 TOPIK I, TOPIK II & EPS-TOPIK mock tests + Official Certificates'} />
          </Pressable>
        </View>
      </ScrollView>

      {/* Bottom Sticky CTA */}
      <View style={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: Math.max(ins.bottom, 16), backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: C.lineSoft }}>
        <Pressable disabled={busy} onPress={onContinue}>
          <LinearGradient colors={[C.ctaFrom, C.ctaTo]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={{ height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', flexDirection: 'row' }}>
            {busy ? <ActivityIndicator color="#fff" /> : <Text style={{ color: '#fff', fontSize: 17, fontWeight: '800' }}>{ctaText}</Text>}
          </LinearGradient>
        </Pressable>
      </View>
    </View>
  );
}
