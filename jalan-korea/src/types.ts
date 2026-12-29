// Core domain types for Jalan Korea v2.0
import type { Voice } from './googleTts';

/** UI / explanation languages: Bahasa Indonesia ('id') and English ('en'). */
export type NL = 'id' | 'en';
export type G = Record<NL, string>;

/** Three full 150-chapter Korean learning tracks. */
export type Track = 'general' | 'topik' | 'eps';

/** Momoring Chinese character portraits used in K-Drama scenes. */
export type Look = 'longHair' | 'bob' | 'ponytail' | 'mom' | 'shortHair' | 'glasses' | 'boss' | 'dad';

export type Word = {
  id: string;
  ko: string;
  rom: string;
  m: G;
  pos: G;
  /** Optional real-life Korean example sentence for richer learning & context quizzes */
  ex?: { ko: string; rom: string; m: G };
};

export type DialogueLine = {
  /** 'panda' = Chinese Panda NPC avatar, 'tiger' = 3D Korean Baby Tiger learner avatar */
  who: 'panda' | 'tiger';
  name: string;
  ko: string;
  rom: string;
  m: G;
  voice: Voice;
};

export type GrammarPoint = {
  pattern: string;
  title: G;
  desc: G;
  example: { ko: string; rom: string; m: G };
};

export type BuildItem = {
  prompt: G;
  answer: string[];
  extras: string[];
  rom: string;
};

export type FillItem = {
  sentence: string; // uses ___ for the blank
  m: G;
  answer: string;
  distractors: string[];
};

export type Chapter = {
  num: number; // 1..150
  track: Track;
  band: number; // 0..4 (Starter, Elementary, Pre-Int, Intermediate, Advanced)
  hook: string; // Korean headline
  title: G;
  words: Word[]; // 10 words per chapter (Ch.3-150): 5 in Word Pack 1 + 5 in Word Pack 2
  dialogue: DialogueLine[]; // 3-4 turn dialogue (Panda + Tiger)
  dialogueQ: { q: G; answer: string; distractors: string[] };
  builds: BuildItem[]; // 2 sentence builder items
  fill: FillItem; // 1 fill-in-the-blank item
  speaks: { ko: string; rom: string; m: G }[]; // 2 speaking/shadowing prompts
  grammar: GrammarPoint;
};

export type Checkpoint = {
  id: string; // e.g. 'general-mini-3' .. 'general-mini-147', 'general-final-150'
  track: Track;
  kind: 'mini' | 'final';
  afterChapter: number; // 3, 6, 9, ..., 147, or 150
  fromChapter: number;
  toChapter: number;
  size: number; // 20 for mini every 3 chapters, 40 for Ch.150 final comprehensive exam
  maxWrong: number; // 4 for mini, 8 for final
  title: G;
};

export type DramaExpr = {
  book: string;
  real: string;
  rom: string;
  m: G;
  note: G;
};

export type DramaLine = {
  who: 'A' | 'B';
  ko: string;
  rom: string;
  m: G;
  note: G;
  words: { ko: string; rom: string; m: G; key?: boolean }[];
};

export type DramaScene = {
  id: string; // 'kd-1' .. 'kd-100'
  group: number; // 0..9 (10 categories)
  epNo: number; // 1..100
  title: string; // Korean headline
  rom: string;
  sub: G;
  cast: {
    A: { name: string; rom: string; look: Look };
    B: { name: string; rom: string; look: Look };
  };
  lines: DramaLine[];
  expr: DramaExpr[];
  vocab?: { ko: string; rom: string; m: G }[];
  storyQ: { q: G; opts: G[] }; // opts[0] is correct; app shuffles
  replyQ: { partner: string; opts: string[]; explain: G }; // opts[0] is correct
};

export type Certificate = {
  id: string;
  track: Track;
  learnerName: string;
  issuedAt: string;
  score: number;
};

/** Persistent Ch. 3–150 cumulative Chapter Test ★ pass & 60s Conditional Pass rescue state. */
export type ChapterGateState = {
  passed: boolean;
  provisional: boolean; // true if unlocked via 60s 3-question recovery mini-drill
  boostedWordIds: string[]; // weak words carried forward with x2 weight into the next chapter's test
  rescueUsedCount: number; // enforces 1-time 60s rescue limit per chapter
  lastAttemptAt: number;
};

/** Local CBT mock exam draft state (auto-saved on every answer/timer tick with 24h expiry). */
export type CbtDraftState = {
  examId: string; // e.g. "TOPIK I:1"
  mode: 'full' | 'quick';
  secIdx: number;
  qIdxInSec: number;
  answers: Record<string, number>;
  remainingSec: number;
  audioPlaysUsed: Record<string, number>;
  updatedAt: number;
};

export type {
  ChapterNodeSpec,
  ExerciseType,
  GrammarCard,
  NodeProgressEntry,
  NodeType,
  QuizQuestion as EngineQuizQuestion,
  SentenceItem,
} from './types/quizEngine';

export const STEP_NAMES: G[] = [
  { id: 'Belajar A', en: 'Learn A' },
  { id: 'Latihan A', en: 'Practice A' },
  { id: 'Belajar B', en: 'Learn B' },
  { id: 'Latihan B', en: 'Practice B' },
  { id: 'Ulasan Campur', en: 'Mix Review' },
  { id: 'K-Drama & Cerita', en: 'K-Drama Story' },
];

export const TRACK_META: Record<Track, { name: G; badge: string; desc: G; color: string; chapters: number }> = {
  general: {
    name: { id: 'Bahasa Korea Umum', en: 'General Korean' },
    badge: '150 Ch',
    desc: { id: 'Hangul hingga fasih sehari-hari', en: 'Hangul to fluent daily Korean' },
    color: 'sky',
    chapters: 150,
  },
  topik: {
    name: { id: 'Persiapan TOPIK I & II', en: 'TOPIK I → II Prep' },
    badge: '150 Ch',
    desc: { id: 'Target skor tinggi TOPIK I–II', en: 'Structured TOPIK I–II mastery' },
    color: 'indigo',
    chapters: 150,
  },
  eps: {
    name: { id: 'Persiapan EPS-TOPIK', en: 'EPS-TOPIK Prep' },
    badge: '150 Ch',
    desc: { id: 'Kerja di Korea, K3 & ujian EPS', en: 'Work in Korea, safety & EPS exam' },
    color: 'teal',
    chapters: 150,
  },
};
