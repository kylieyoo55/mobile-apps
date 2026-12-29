// Cross-platform (Web + Android/iOS) local CBT mock exam draft auto-save with 24h TTL.
// Protects learner answers, remaining section time, and 2/2 audio play counts from disconnects or app reloads.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect } from 'react';
import type { CbtDraftState } from '../types';

const DRAFT_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const keyFor = (examId: string) => `jalankorea.cbt.draft.v2.${examId}`;

export async function saveCbtDraftLocal(draft: CbtDraftState): Promise<void> {
  try {
    await AsyncStorage.setItem(keyFor(draft.examId), JSON.stringify({ ...draft, updatedAt: Date.now() }));
  } catch {
    // Ignore private-browsing or quota errors gracefully
  }
}

export async function loadCbtDraftLocal(examId: string): Promise<CbtDraftState | null> {
  try {
    const raw = await AsyncStorage.getItem(keyFor(examId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CbtDraftState;
    if (!parsed || parsed.examId !== examId || parsed.remainingSec <= 0) return null;
    if (Date.now() - parsed.updatedAt > DRAFT_TTL_MS) {
      await AsyncStorage.removeItem(keyFor(examId)).catch(() => {});
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function clearCbtDraftLocal(examId: string): Promise<void> {
  try {
    await AsyncStorage.removeItem(keyFor(examId));
  } catch {
    // Ignore storage removal errors
  }
}

export function useAutoSaveCbtDraft(draft: CbtDraftState | null) {
  useEffect(() => {
    if (!draft || draft.remainingSec <= 0) return;
    void saveCbtDraftLocal(draft);
  }, [draft]);
}
