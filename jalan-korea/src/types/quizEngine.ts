// Learning Density Upgrade & Zero-Duplication Quiz Engine TypeScript schema.
import type { ImgKey } from '../images';
import type { G } from '../types';

export type ExerciseType =
  | 'translation_blank'
  | 'vocab_choice'
  | 'vocab_picture'
  | 'listen_blank'
  | 'sentence_choice'
  | 'matching_pairs'
  | 'meme_sentence';

export type NodeType =
  | 'learn_a'
  | 'practice_a'
  | 'learn_b'
  | 'practice_b'
  | 'review'
  | 'story';

export interface ChapterNodeSpec {
  index: number; // 0..5
  type: NodeType;
  icon: 'school' | 'barbell' | 'shuffle' | 'film';
  sessions: number; // 2 for learn/practice/review, 1 for story
  title: G;
  sub: G;
  hasGrammarCard?: 'A' | 'B';
}

export interface NodeProgressEntry {
  completedSessions: number;
  usedSignatures: string[];
}

export interface GrammarCard {
  id: string;
  pattern: string;       // 예: "V + -고 싶어요"
  titleEn: string;
  titleId: string;
  explanationEn: string;
  explanationId: string;
  examples: { ko: string; en: string; id: string }[];
}

export type MemeSymbol = '=' | '≠' | '>' | '<' | '?';

export interface SentenceItem {
  id: string;
  group: 'A' | 'B';
  ko: string;
  romanization: string;
  en: string;
  idText: string;
  audioUrl?: string;
  blocks: string[];           // 정답 단어 블록
  distractors: string[];      // 오답 방해 블록
  blankTargets: string[];     // 빈칸 뚫을 핵심 단어
  acceptedAnswers?: string[]; // 복수 정답 허용 배열
  memeImageUrl?: string;      // 밈 퀴즈용 동물/호랑이 이미지 (URL 또는 에셋 키)
  memeAssetKey?: ImgKey;      // 로컬 번들 3D 클레이 밈 에셋 키
  memeSymbol?: MemeSymbol;
  memeCaption?: G;
  /** Semantic match confidence (4 = exact scene match, 3 = strong mood match, 1 = generic chat) */
  memeMatchScore?: number;
}

export interface TranslationBlankPayload {
  sentenceKo: string;
  romanization: string;
  audioUrl?: string;
  /** Translation split into segments where `null` marks a blank slot */
  parts: (string | null)[];
  /** Expected target tokens for the 1–2 blanks in order */
  blankAnswers: string[];
  /** Full canonical translation */
  fullTranslation: string;
  /** Shuffled word blocks (answers + distractors) */
  blocks: string[];
  acceptedAnswers?: string[];
  wordId?: string;
}

export interface VocabChoicePayload {
  mode: 'audio' | 'picture';
  ko: string;
  romanization: string;
  meaning: string;
  emoji?: string;
  pos?: string;
  audioUrl?: string;
  options: { label: string; sub?: string; ko: string; isCorrect: boolean }[];
  correctIndex: number;
  wordId?: string;
}

export interface ListenBlankPayload {
  fullKo: string;
  romanization: string;
  translation: string;
  audioUrl?: string;
  /** Korean sentence segments where `null` marks a blank slot (2–3 blanks) */
  parts: (string | null)[];
  /** Expected Korean blocks for the blank slots in order */
  blankAnswers: string[];
  /** Shuffled Korean word blocks (blankAnswers + distractors) */
  blocks: string[];
  acceptedAnswers?: string[];
  /** Default romanization visibility (true in Learn, false in Practice B for challenge) */
  defaultShowRom: boolean;
  wordId?: string;
}

export interface SentenceChoicePayload {
  translationPrompt: string;
  correctKo: string;
  correctRom: string;
  audioUrl?: string;
  options: { ko: string; rom: string; isCorrect: boolean }[];
  correctIndex: number;
  wordId?: string;
}

export interface MatchingPairsPayload {
  pairs: {
    id: string;
    ko: string;
    romanization: string;
    meaning: string;
    audioUrl?: string;
  }[];
}

export interface MemeSentencePayload {
  promptTranslation: string;
  fullKo: string;
  romanization: string;
  audioUrl?: string;
  memeImageUrl?: string;
  memeAssetKey: ImgKey;
  memeSymbol: MemeSymbol;
  memeCaption: G;
  answerBlocks: string[];
  blocks: string[];
  acceptedAnswers?: string[];
  wordId?: string;
}

export interface QuizQuestion {
  signature: string;          // `${itemId}::${type}`
  itemId: string;
  type: ExerciseType;
  isPreviousMistake?: boolean;
  /** Optional alternating voice hint ('f1'|'m1'|...) assigned per question */
  voiceIndex?: number;
  payload: any;
}
