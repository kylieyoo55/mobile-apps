// Strict 5-Tier Adaptive Placement Evaluation Engine for Jalan Korea v2.0.
// Rules:
// 1) SKIPPED is tracked separately from WRONG (skipping never lets a user climb tiers).
// 2) Tier 0 (Pure Hangul decoding, no audio/romanization) is a strict floor gate: 2/2, 0 wrong, 0 skipped -> else Ch. 1.
// 3) Sequential Hard Gates: must pass Tier k to advance to Tier k+1; failing Tier k immediately early-stops at Tier k-1.
// 4) High skip ratio (>=35%) hard-caps placement at Tier 2 (A2, Ch. 18) to prevent lucky-guess over-placement.
import type {
  AnswerOutcome,
  PlacementPolicy,
  PlacementQuestion,
  PlacementResult,
  PlacementTier,
  TierStats,
} from '../types/placement';

export const DEFAULT_PLACEMENT_POLICY: PlacementPolicy = {
  maxQuestions: 12,
  minCorrectToPassTier: { 0: 2, 1: 2, 2: 2, 3: 2, 4: 2 },
  maxWrongAllowedToPassTier: { 0: 0, 1: 1, 2: 1, 3: 0, 4: 0 },
  maxSkippedAllowedToPassTier: { 0: 0, 1: 1, 2: 1, 3: 0, 4: 0 },
  tierToStartChapter: { 0: 1, 1: 3, 2: 18, 3: 45, 4: 80 },
  hardCapTierWhenHighSkip: 2,
};

export type PlacementHistoryItem = {
  q: PlacementQuestion;
  outcome: AnswerOutcome;
};

function computeTierStats(history: PlacementHistoryItem[]): Record<PlacementTier, TierStats> {
  const tiers: PlacementTier[] = [0, 1, 2, 3, 4];
  const tierStats = {} as Record<PlacementTier, TierStats>;
  for (const t of tiers) {
    tierStats[t] = { tier: t, asked: 0, correct: 0, wrong: 0, skipped: 0, maxStreak: 0 };
  }

  let streak = 0;
  for (const { q, outcome } of history) {
    const st = tierStats[q.tier];
    st.asked += 1;
    if (outcome === 'CORRECT') {
      st.correct += 1;
      streak += 1;
      st.maxStreak = Math.max(st.maxStreak, streak);
    } else if (outcome === 'WRONG') {
      st.wrong += 1;
      streak = 0;
    } else {
      st.skipped += 1;
      streak = 0;
    }
  }
  return tierStats;
}

export function didPassTier(
  stats: TierStats,
  tier: PlacementTier,
  policy: PlacementPolicy = DEFAULT_PLACEMENT_POLICY,
): boolean {
  return (
    stats.asked >= policy.minCorrectToPassTier[tier] &&
    stats.correct >= policy.minCorrectToPassTier[tier] &&
    stats.wrong <= policy.maxWrongAllowedToPassTier[tier] &&
    stats.skipped <= policy.maxSkippedAllowedToPassTier[tier]
  );
}

/**
 * Checks whether the test should immediately early-stop after answering a question in `tier`.
 * - Stops immediately mid-tier if passing `tier` has already become mathematically impossible
 *   (e.g., 1 wrong or 1 skip on Tier 0 immediately locks Pre-A1 / Ch. 1).
 * - Also stops at the end of `tier` if `didPassTier` is false.
 */
export function shouldEarlyStopAfterStep(
  history: PlacementHistoryItem[],
  currentTier: PlacementTier,
  tierTotalQuestions: number,
  isEndOfTier: boolean,
  policy: PlacementPolicy = DEFAULT_PLACEMENT_POLICY,
): boolean {
  const tierStats = computeTierStats(history);
  const st = tierStats[currentTier];

  // Mathematical impossibility check (e.g. Tier 0 allows 0 wrong and 0 skipped -> 1 mistake/skip stops immediately!)
  const remainingInTier = Math.max(0, tierTotalQuestions - st.asked);
  const maxPossibleCorrect = st.correct + remainingInTier;
  if (
    st.wrong > policy.maxWrongAllowedToPassTier[currentTier] ||
    st.skipped > policy.maxSkippedAllowedToPassTier[currentTier] ||
    maxPossibleCorrect < policy.minCorrectToPassTier[currentTier]
  ) {
    return true;
  }

  if (isEndOfTier && !didPassTier(st, currentTier, policy)) {
    return true;
  }

  return false;
}

export function evaluatePlacement(
  history: PlacementHistoryItem[],
  policy: PlacementPolicy = DEFAULT_PLACEMENT_POLICY,
): PlacementResult {
  const tierStats = computeTierStats(history);
  const totalAsked = history.length;
  const totalSkipped = history.filter((h) => h.outcome === 'SKIPPED').length;
  const skipRatio = totalAsked > 0 ? +(totalSkipped / totalAsked).toFixed(2) : 0;

  // Strict Tier 0 Floor Gate: failing or skipping Hangul decoding ALWAYS starts at Ch. 1
  const t0 = tierStats[0];
  const t0Passed = didPassTier(t0, 0, policy);
  if (!t0Passed) {
    return {
      assignedTier: 0,
      startChapter: policy.tierToStartChapter[0],
      confidence: t0.asked === 0 ? 'LOW' : 'HIGH',
      skipRatio,
      reason: 'Hangul decoding gate not met (strict Tier 0 floor).',
      tierStats,
      canFastTrack: false,
    };
  }

  // Sequential Hard Gates: must pass Tier 1 -> 2 -> 3 -> 4 in order
  let highestPassed: PlacementTier = 0;
  for (const t of [1, 2, 3, 4] as PlacementTier[]) {
    if (!didPassTier(tierStats[t], t, policy)) break;
    highestPassed = t;
  }

  let assignedTier: PlacementTier = highestPassed;
  let reason = `Passed sequentially up to Tier ${highestPassed}.`;

  // High skip ratio hard cap prevents lucky-guess over-placement
  if (skipRatio >= 0.35 && assignedTier > policy.hardCapTierWhenHighSkip) {
    assignedTier = policy.hardCapTierWhenHighSkip;
    reason = `Capped to Tier ${assignedTier} due to high skip ratio (${Math.round(skipRatio * 100)}%).`;
  }

  const confidence: PlacementResult['confidence'] =
    totalSkipped === 0 && totalAsked >= 6 ? 'HIGH' : skipRatio >= 0.25 ? 'LOW' : 'MEDIUM';

  return {
    assignedTier,
    startChapter: policy.tierToStartChapter[assignedTier],
    confidence,
    skipRatio,
    reason,
    tierStats,
    canFastTrack: assignedTier < 4,
  };
}
