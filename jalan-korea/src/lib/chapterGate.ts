// Pure evaluation logic for Ch. 3+ cumulative Chapter Test ★ & 60s Conditional Pass rescue gate.
// Preserves Hangul Chapters 1–2 untouched.
import { CHAPTER_TEST_MAX_WRONG } from '../data/courses';

export type ChapterEvalResult = {
  status: 'PASSED' | 'FAILED';
  canRescue: boolean;
  boostedWordIds: string[];
};

export function evaluateChapterTest(params: {
  chapterId: number;
  wrongCount: number;
  wrongWordIds: string[];
  rescueUsedCount?: number;
}): ChapterEvalResult {
  const { chapterId, wrongCount, wrongWordIds, rescueUsedCount = 0 } = params;

  // Hangul Chapters 1–2 remain untouched
  if (chapterId <= 2) {
    return { status: 'PASSED', canRescue: false, boostedWordIds: [] };
  }

  // Official pass threshold: 0..3 wrong out of 20
  if (wrongCount <= CHAPTER_TEST_MAX_WRONG) {
    return { status: 'PASSED', canRescue: false, boostedWordIds: [] };
  }

  // 4+ wrong: offer 60s 3-question recovery mini-drill ONCE per chapter when >=2 weak words exist
  const uniqueWrong = Array.from(new Set(wrongWordIds.filter(Boolean))).slice(0, 6);
  const canRescue = rescueUsedCount < 1 && uniqueWrong.length >= 2;
  return {
    status: 'FAILED',
    canRescue,
    boostedWordIds: uniqueWrong,
  };
}
