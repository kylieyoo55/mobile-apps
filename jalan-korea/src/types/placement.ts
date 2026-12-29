// Strict 5-Tier Adaptive Placement Test schema for Jalan Korea v2.0.
// Prevents over-placement via Floor Gate (Tier 0), sequential Hard Gates, separate SKIPPED tracking, and skip-ratio capping.
import type { G } from '../types';

export type PlacementTier = 0 | 1 | 2 | 3 | 4; // 0: Pre-A1, 1: A1, 2: A2, 3: B1, 4: B2+

export type AnswerOutcome = 'CORRECT' | 'WRONG' | 'SKIPPED';

export interface PlacementQuestion {
  id: string;
  tier: PlacementTier;
  skill: 'hangul_decode' | 'vocab' | 'grammar' | 'pragmatics' | 'reading';
  ko: string;
  prompt: G;
  options: G[];
  correctIndex: number;
  hasAudio: boolean;
  hasRomanization: boolean; // Tier 0 is strictly false
  audio?: string;
}

export interface TierStats {
  tier: PlacementTier;
  asked: number;
  correct: number;
  wrong: number;
  skipped: number;
  maxStreak: number;
}

export interface PlacementPolicy {
  maxQuestions: number; // 12
  minCorrectToPassTier: Record<PlacementTier, number>;
  maxWrongAllowedToPassTier: Record<PlacementTier, number>;
  maxSkippedAllowedToPassTier: Record<PlacementTier, number>;
  tierToStartChapter: Record<PlacementTier, number>;
  /** Hard tier cap when overall skip ratio indicates guessing/avoidance */
  hardCapTierWhenHighSkip: PlacementTier;
}

export interface PlacementResult {
  assignedTier: PlacementTier;
  startChapter: number; // Mapped conservatively to Ch. 1..150
  confidence: 'LOW' | 'MEDIUM' | 'HIGH';
  skipRatio: number;
  reason: string;
  tierStats: Record<PlacementTier, TierStats>;
  canFastTrack: boolean; // Allows "Try higher level" only when Tier 0 passed & tier < 4
}

/** Stored under user progress in AsyncStorage + Firestore `jalankorea_progress/{uid}` for QA & auditability. */
export interface PlacementAuditRecord {
  version: 'v2-strict-gate';
  assignedTier: PlacementTier;
  startChapter: number;
  confidence: 'LOW' | 'MEDIUM' | 'HIGH';
  skipRatio: number;
  reason: string;
  completedAt: string;
  fastTrackUsed: boolean;
}
