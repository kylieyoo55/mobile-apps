// Persistent local + Cloud Firestore state store for Jalan Korea v2.0.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { useAuth } from './lib/auth';
import {
  defaultSubscription,
  detectPricingTier,
  effectivePlan,
  isTrialActive,
  isUnrestrictedAdmin,
  trialDaysLeft,
  type BillingCycle,
  type PricingTier,
  type SubscriptionState,
} from './lib/accessControl';
import { firestoreDb } from './lib/firebase';
import type { Certificate, ChapterGateState, NL, NodeProgressEntry, Track } from './types';
import type { PlacementAuditRecord } from './types/placement';

export type State = {
  nl: NL;
  name: string;
  track: Track;
  onboarded: boolean;
  xp: number;
  weekXp: number[]; // Mon..Sun
  streak: number;
  lastStudy: string | null;
  sound: boolean;
  /** Low-bandwidth mode: disables automatic background audio preloading */
  dataSaver: boolean;
  /** Active chapter (1..150) per track */
  currentChapter: Record<Track, number>;
  /** Highest unlocked chapter (1..150) per track */
  unlockedChapter: Record<Track, number>;
  /** Steps finished (0..6) per `${track}:${chapterNum}` */
  chapterSteps: Record<string, number>;
  /** Multi-session node progress & usedInNode signatures keyed by `${track}:${chapterNum}` -> nodeIdx -> entry */
  nodeProgress: Record<string, Record<number, NodeProgressEntry>>;
  /** Claimed chapter reward chests (`${track}:${chapterNum}`) */
  claimedChests: string[];
  /** Checkpoint test IDs passed (`general-mini-3`, `general-final-150`, etc.) */
  checkpointsPassed: string[];
  /** K-Drama scene IDs passed (`kd-1` .. `kd-100`) */
  kdramaPassed: string[];
  /** Missed word IDs for spaced repetition Review tab */
  missedWords: string[];
  /** Cumulative mistake counts per wordId (used to prioritize weak words in every Chapter Test) */
  wordMissCounts: Record<string, number>;
  /** Persistent Ch. 3–150 Chapter Test ★ pass, 60s Conditional Pass & x2 boosted words keyed by `${track}:${ch}` */
  chapterGates: Record<string, ChapterGateState>;
  /** Recent Chapter Test ★ 20-Q signatures keyed by `${track}:${ch}` so retakes across reloads stay brand new */
  chapterTestPrevSigs: Record<string, string[]>;
  /** Strict Placement Test v2 audit record (assigned tier, start chapter, confidence, skip ratio) */
  placement: PlacementAuditRecord | null;
  /** Tryout mock best scores (`TOPIK I:1` -> 85) */
  mockDone: Record<string, number>;
  /** Completed Hangul groups (0..5) */
  hangulDone: number[];
  /** Official certificates earned */
  certificates: Certificate[];
  /** Momoring-identical subscription, 7-day trial & PPP pricing tier */
  sub: SubscriptionState;
};

const initial: State = {
  nl: 'id',
  name: '',
  track: 'general',
  onboarded: false,
  xp: 0,
  weekXp: [0, 0, 0, 0, 0, 0, 0],
  streak: 0,
  lastStudy: null,
  sound: true,
  dataSaver: false,
  currentChapter: { general: 1, topik: 1, eps: 1 },
  unlockedChapter: { general: 1, topik: 1, eps: 1 },
  chapterSteps: {},
  nodeProgress: {},
  claimedChests: [],
  checkpointsPassed: [],
  kdramaPassed: [],
  missedWords: [],
  wordMissCounts: {},
  chapterGates: {},
  chapterTestPrevSigs: {},
  placement: null,
  mockDone: {},
  hangulDone: [],
  certificates: [],
  sub: defaultSubscription(),
};

const ymd = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const todayStr = () => ymd(new Date());
export const todayIdx = () => (new Date().getDay() + 6) % 7;

export function nextStreak(streak: number, last: string | null, today: string): number {
  if (last === today) return Math.max(1, streak);
  const y = new Date(`${today}T00:00:00`);
  y.setDate(y.getDate() - 1);
  return last === ymd(y) ? streak + 1 : 1;
}

type Ctx = {
  s: State;
  set: (p: Partial<State>) => void;
  addXp: (amount: number) => void;
  setTrackChapter: (track: Track, ch: number) => void;
  completeStep: (track: Track, ch: number, stepIdx: number) => void;
  completeNodeSession: (track: Track, ch: number, nodeIdx: number, totalSessions: number, usedSigs: string[]) => void;
  claimChapterChest: (track: Track, ch: number, bonusXp?: number) => boolean;
  recordMissed: (wordId: string, wrong: boolean) => void;
  recordChapterGate: (track: Track, ch: number, patch: Partial<ChapterGateState>) => void;
  saveChapterTestSigs: (track: Track, ch: number, sigs: string[]) => void;
  reset: () => void;
  ready: boolean;
};

const StoreCtx = createContext<Ctx>({
  s: initial,
  set: () => {},
  addXp: () => {},
  setTrackChapter: () => {},
  completeStep: () => {},
  completeNodeSession: () => {},
  claimChapterChest: () => false,
  recordMissed: () => {},
  recordChapterGate: () => {},
  saveChapterTestSigs: () => {},
  reset: () => {},
  ready: false,
});

const KEY = 'jalankorea.v2.2.state';

function mergeState(raw: Partial<State>): State {
  return {
    ...initial,
    ...raw,
    currentChapter: { ...initial.currentChapter, ...(raw.currentChapter ?? {}) },
    unlockedChapter: { ...initial.unlockedChapter, ...(raw.unlockedChapter ?? {}) },
    chapterSteps: { ...(raw.chapterSteps ?? {}) },
    nodeProgress: { ...(raw.nodeProgress ?? {}) },
    claimedChests: [...(raw.claimedChests ?? [])],
    mockDone: { ...(raw.mockDone ?? {}) },
    wordMissCounts: { ...(raw.wordMissCounts ?? {}) },
    chapterGates: { ...(raw.chapterGates ?? {}) },
    chapterTestPrevSigs: { ...(raw.chapterTestPrevSigs ?? {}) },
    placement: raw.placement ?? null,
    sub: { ...defaultSubscription(), ...(raw.sub ?? {}) },
  };
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [s, setS] = useState<State>(initial);
  const [ready, setReady] = useState(false);
  const userId = useRef<string | null>(null);
  const local = useRef<State | null>(null);
  const pending = useRef<{ id: string; state: State } | null>(null);
  const { session } = useAuth();
  const uid = session?.user.id ?? null;
  const userEmail = session?.user.email?.toLowerCase() ?? null;
  const userEmailVerified = Boolean(session?.user.emailVerified);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (raw) {
          const parsed = mergeState(JSON.parse(raw));
          local.current = parsed;
          setS(parsed);
        }
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (!uid) {
      if (userId.current) {
        userId.current = null;
        setS(initial);
      }
      return;
    }
    if (!firestoreDb || userId.current === uid) return;
    const db = firestoreDb;
    (async () => {
      try {
        const ref = doc(db, 'jalankorea_progress', uid);
        const snap = await getDoc(ref);
        let nextState: State | null = snap.exists() && snap.data().state
          ? mergeState(snap.data().state as Partial<State>)
          : null;
        if (!nextState) {
          const seed = local.current ?? initial;
          const payload = JSON.stringify(seed);
          if (payload.length <= 240_000) {
            await setDoc(ref, { state: JSON.parse(payload), updatedAt: new Date().toISOString() });
          }
          nextState = seed;
        }
        // Sync server-managed subscription profile from Firestore `jalankorea_profiles/{uid}`
        let hasActiveProfile = false;
        try {
          const profSnap = await getDoc(doc(db, 'jalankorea_profiles', uid));
          if (profSnap.exists()) {
            const p = profSnap.data() as Partial<SubscriptionState>;
            hasActiveProfile = p.subscriptionStatus === 'active' && (p.planType === 'pro' || p.planType === 'plus');
            nextState = {
              ...nextState,
              sub: {
                ...nextState.sub,
                planType: p.planType ?? nextState.sub.planType,
                pricingTier: p.pricingTier ?? nextState.sub.pricingTier,
                activeTrack: p.activeTrack ?? nextState.sub.activeTrack,
                trialStartedAt: p.trialStartedAt ?? nextState.sub.trialStartedAt,
                trialEndsAt: p.trialEndsAt ?? nextState.sub.trialEndsAt,
                stripeCustomerId: p.stripeCustomerId ?? nextState.sub.stripeCustomerId,
                subscriptionStatus: p.subscriptionStatus ?? nextState.sub.subscriptionStatus,
              },
            };
          }
        } catch { /* profile doc may not exist yet */ }
        // Sync pre-provisioned email grant from Firestore `jalankorea_email_grants/{email}` (verified email only)
        let appliedGrant = false;
        if (!hasActiveProfile && userEmail && userEmailVerified) {
          try {
            const grantSnap = await getDoc(doc(db, 'jalankorea_email_grants', userEmail));
            if (grantSnap.exists()) {
              const g = grantSnap.data() as Partial<SubscriptionState>;
              if (g.planType === 'pro' || g.planType === 'plus') {
                appliedGrant = true;
                nextState = {
                  ...nextState,
                  sub: {
                    ...nextState.sub,
                    planType: g.planType,
                    subscriptionStatus: g.subscriptionStatus ?? 'active',
                  },
                };
              }
            }
          } catch { /* grant doc may not exist */ }
          // Pre-approved verified subscriber entitlements (overridden by Firestore profile/grant if set)
          if (!appliedGrant) {
            const GRANTED_PLANS: Record<string, 'pro' | 'plus'> = {
              'kylieyoo55@gmail.com': 'plus',
              'scissorsneedfoodtoo@gmail.com': 'plus',
              'kylie.laos55@gmail.com': 'pro',
            };
            const grantedPlan = GRANTED_PLANS[userEmail];
            if (grantedPlan) {
              nextState = {
                ...nextState,
                sub: {
                  ...nextState.sub,
                  planType: grantedPlan,
                  subscriptionStatus: 'active',
                },
              };
            }
          }
        }
        if (nextState) setS(nextState);
        userId.current = uid;
      } catch (e) {
        console.warn('[firestore] sync failed:', (e as Error).message);
      }
    })();
  }, [uid, userEmail, userEmailVerified, ready]);

  const flush = () => {
    const p = pending.current;
    const db = firestoreDb;
    if (!p || !db) return;
    pending.current = null;
    const payload = JSON.stringify(p.state);
    if (payload.length > 240_000) return; // guard under Firestore 250KB schema budget
    setDoc(doc(db, 'jalankorea_progress', p.id), {
      state: JSON.parse(payload),
      updatedAt: new Date().toISOString(),
    }).catch((e) => console.warn('[firestore] save failed:', (e as Error).message));
  };

  useEffect(() => {
    if (!ready) return;
    local.current = s;
    AsyncStorage.setItem(KEY, JSON.stringify(s)).catch(() => {});
    if (!firestoreDb || !userId.current) return;
    pending.current = { id: userId.current, state: s };
    const t = setTimeout(flush, 1000);
    return () => clearTimeout(t);
  }, [s, ready]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => { if (st !== 'active') flush(); });
    const onHide = () => flush();
    if (Platform.OS === 'web' && typeof window !== 'undefined') window.addEventListener('pagehide', onHide);
    return () => {
      sub.remove();
      if (Platform.OS === 'web' && typeof window !== 'undefined') window.removeEventListener('pagehide', onHide);
    };
  }, []);

  const set = (p: Partial<State>) => setS((prev) => ({ ...prev, ...p }));

  const addXp = (amount: number) => {
    const today = todayStr();
    const idx = todayIdx();
    setS((prev) => ({
      ...prev,
      xp: prev.xp + amount,
      weekXp: prev.weekXp.map((x, i) => (i === idx ? x + amount : x)),
      streak: nextStreak(prev.streak, prev.lastStudy, today),
      lastStudy: today,
    }));
  };

  const setTrackChapter = (track: Track, ch: number) => {
    const clamped = Math.max(1, Math.min(150, ch));
    setS((prev) => ({
      ...prev,
      track,
      currentChapter: { ...prev.currentChapter, [track]: clamped },
      unlockedChapter: { ...prev.unlockedChapter, [track]: Math.max(prev.unlockedChapter[track], clamped) },
    }));
  };

  const completeStep = (track: Track, ch: number, stepIdx: number) => {
    const key = `${track}:${ch}`;
    setS((prev) => {
      const done = Math.max(prev.chapterSteps[key] ?? 0, stepIdx + 1);
      const nextUnlock = done >= 6 ? Math.min(150, Math.max(prev.unlockedChapter[track], ch + 1)) : prev.unlockedChapter[track];
      return {
        ...prev,
        chapterSteps: { ...prev.chapterSteps, [key]: done },
        unlockedChapter: { ...prev.unlockedChapter, [track]: nextUnlock },
      };
    });
  };

  const completeNodeSession = (
    track: Track,
    ch: number,
    nodeIdx: number,
    totalSessions: number,
    usedSigs: string[],
  ) => {
    const key = `${track}:${ch}`;
    setS((prev) => {
      const chMap = { ...(prev.nodeProgress[key] ?? {}) };
      const cur: NodeProgressEntry = chMap[nodeIdx] ?? { completedSessions: 0, usedSignatures: [] };
      const nextCompleted = Math.min(totalSessions, cur.completedSessions + 1);
      // Merge used signatures so subsequent sessions in the same node NEVER repeat questions;
      // if user replays after finishing all sessions of the node, keep only the latest session's sigs to prevent exhaustion.
      const mergedSigs =
        cur.completedSessions >= totalSessions
          ? usedSigs.slice(0, 24)
          : Array.from(new Set([...cur.usedSignatures, ...usedSigs])).slice(0, 48);

      chMap[nodeIdx] = {
        completedSessions: nextCompleted,
        usedSignatures: mergedSigs,
      };

      const nextNodeProgress: Record<string, Record<number, NodeProgressEntry>> = {
        ...prev.nodeProgress,
        [key]: chMap,
      };
      // Cap stored chapter keys to 24 to stay comfortably inside Firestore's 250KB budget
      const keys = Object.keys(nextNodeProgress);
      if (keys.length > 24) {
        for (const oldKey of keys.slice(0, keys.length - 24)) delete nextNodeProgress[oldKey];
      }

      const nodeDone = nextCompleted >= totalSessions;
      const doneSteps = nodeDone
        ? Math.max(prev.chapterSteps[key] ?? 0, nodeIdx + 1)
        : (prev.chapterSteps[key] ?? 0);
      const nextUnlock =
        doneSteps >= 6 ? Math.min(150, Math.max(prev.unlockedChapter[track], ch + 1)) : prev.unlockedChapter[track];

      return {
        ...prev,
        nodeProgress: nextNodeProgress,
        chapterSteps: { ...prev.chapterSteps, [key]: doneSteps },
        unlockedChapter: { ...prev.unlockedChapter, [track]: nextUnlock },
      };
    });
  };

  const claimChapterChest = (track: Track, ch: number, bonusXp = 50): boolean => {
    const key = `${track}:${ch}`;
    if (s.claimedChests.includes(key)) return false;
    const today = todayStr();
    const idx = todayIdx();
    setS((prev) => {
      if (prev.claimedChests.includes(key)) return prev;
      return {
        ...prev,
        claimedChests: [...prev.claimedChests, key],
        xp: prev.xp + bonusXp,
        weekXp: prev.weekXp.map((x, i) => (i === idx ? x + bonusXp : x)),
        streak: nextStreak(prev.streak, prev.lastStudy, today),
        lastStudy: today,
      };
    });
    return true;
  };

  const recordMissed = (wordId: string, wrong: boolean) => {
    setS((prev) => {
      const has = prev.missedWords.includes(wordId);
      const nextCounts = wrong
        ? { ...prev.wordMissCounts, [wordId]: (prev.wordMissCounts[wordId] ?? 0) + 1 }
        : prev.wordMissCounts;
      const nextMissed =
        wrong && !has
          ? [...prev.missedWords, wordId]
          : !wrong && has
            ? prev.missedWords.filter((id) => id !== wordId)
            : prev.missedWords;
      if (nextMissed === prev.missedWords && nextCounts === prev.wordMissCounts) return prev;
      return { ...prev, missedWords: nextMissed, wordMissCounts: nextCounts };
    });
  };

  const recordChapterGate = (track: Track, ch: number, patch: Partial<ChapterGateState>) => {
    const key = `${track}:${ch}`;
    setS((prev) => {
      const cur: ChapterGateState = prev.chapterGates[key] ?? {
        passed: false,
        provisional: false,
        boostedWordIds: [],
        rescueUsedCount: 0,
        lastAttemptAt: 0,
      };
      return {
        ...prev,
        chapterGates: {
          ...prev.chapterGates,
          [key]: { ...cur, ...patch, lastAttemptAt: Date.now() },
        },
      };
    });
  };

  const saveChapterTestSigs = (track: Track, ch: number, sigs: string[]) => {
    const key = `${track}:${ch}`;
    setS((prev) => {
      const nextMap: Record<string, string[]> = { ...prev.chapterTestPrevSigs, [key]: sigs.slice(0, 24) };
      // Keep only the 24 most recent chapter keys to stay comfortably under Firestore's 250KB budget
      const keys = Object.keys(nextMap);
      if (keys.length > 24) {
        for (const oldKey of keys.slice(0, keys.length - 24)) delete nextMap[oldKey];
      }
      return { ...prev, chapterTestPrevSigs: nextMap };
    });
  };

  const reset = () => setS(initial);

  return (
    <StoreCtx.Provider
      value={{
        s,
        set,
        addXp,
        setTrackChapter,
        completeStep,
        completeNodeSession,
        claimChapterChest,
        recordMissed,
        recordChapterGate,
        saveChapterTestSigs,
        reset,
        ready,
      }}
    >
      {children}
    </StoreCtx.Provider>
  );
}

export const useStore = () => useContext(StoreCtx);

export function useDisplayName() {
  const { s } = useStore();
  const user = useAuth().session?.user;
  const meta = user?.user_metadata;
  return s.name.trim() || meta?.full_name || meta?.name || user?.email?.split('@')[0] || (s.nl === 'id' ? 'Teman' : 'Friend');
}

const GRANTED_PLANS_BY_EMAIL: Record<string, 'pro' | 'plus'> = {
  'kylieyoo55@gmail.com': 'plus',
  'scissorsneedfoodtoo@gmail.com': 'plus',
  'kylie.laos55@gmail.com': 'pro',
};

export function useSubscription() {
  const { s, set } = useStore();
  const { isAdmin, session } = useAuth();
  const sub: SubscriptionState = { ...defaultSubscription(), ...(s.sub ?? {}) };
  const emailLower = session?.user.email?.toLowerCase();
  const granted = session?.user.emailVerified && emailLower ? GRANTED_PLANS_BY_EMAIL[emailLower] : undefined;
  if (granted && sub.planType === 'free') {
    sub.planType = granted;
    sub.subscriptionStatus = 'active';
  }
  if (!sub.pricingTierManual) sub.pricingTier = detectPricingTier();
  const setSub = (p: Partial<SubscriptionState>) => set({ sub: { ...sub, ...p } });
  return {
    sub,
    setSub,
    isAdmin,
    bypassAdmin: isUnrestrictedAdmin(sub, isAdmin),
    plan: effectivePlan(sub, isAdmin),
    trialActive: isTrialActive(sub, isAdmin),
    trialDaysLeft: trialDaysLeft(sub, isAdmin),
    pricingTier: sub.pricingTier as PricingTier,
    billingCycle: sub.billingCycle as BillingCycle,
  };
}
