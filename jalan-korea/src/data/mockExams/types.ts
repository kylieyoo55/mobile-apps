// Authentic official-format mock exam types for TOPIK I, TOPIK II, and EPS-TOPIK CBT.
import type { G } from '../../types';

export type ExamKind = 'TOPIK I' | 'TOPIK II' | 'EPS-TOPIK';
export type MockSection = 'L' | 'R';

/** Structured visual stimulus card (safety sign, notice, timetable, payslip, receipt). */
export type ExamCard = {
  kind: 'sign' | 'notice' | 'table' | 'receipt';
  badge?: string;
  accent?: 'danger' | 'warn' | 'info' | 'safe' | 'neutral';
  icon?: string;
  title: string;
  lines: string[];
};

export type AuthenticMockQ = {
  id: string;
  sec: MockSection;
  /** Official section category badge, e.g. '듣기 · 물음에 맞는 대답' or '읽기 · 표지판' */
  tag?: string;
  /** Official Korean instruction line, e.g. '다음을 읽고 ( )에 들어갈 가장 알맞은 것을 고르십시오.' */
  stem?: string;
  /** Audio script for Listening questions (supports '여자: ... 남자: ...' dual-voice playback) */
  audio?: string;
  /** Reading passage text */
  passage?: string;
  /** Optional visual sign/notice/table/receipt card */
  card?: ExamCard;
  /** Question prompt */
  prompt: G;
  /** Four Korean exam choices (① ② ③ ④) */
  options: string[];
  /** Zero-based index of the correct option (0..3) */
  answer: number;
  /** Bilingual explanation shown during post-exam Review */
  explain: G;
};

export type ExamSectionSpec = {
  sec: MockSection;
  label: G;
  minutes: number;
  count: number;
};

export type MockExamPaper = {
  exam: ExamKind;
  setNum: number;
  code: string;
  levelTag: G;
  title: G;
  subtitle: G;
  totalPoints: number;
  passRule: G;
  sections: ExamSectionSpec[];
  questions: AuthenticMockQ[];
};
