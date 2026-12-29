// Reusable sliding-window audio preloader (N+1 / N+2) for CBT Listening, K-Drama, and Chapter Tests.
// Respects Data Saver mode and silently ignores background prefetch errors (live playback retries cleanly).
import { useEffect, useRef } from 'react';
import { prefetchKoreanAudio, type AudioZone, type Voice } from '../googleTts';

export type PreloadAudioItem = {
  id: string;
  text: string;
  voice?: Voice;
  zone?: AudioZone;
  rate?: number;
};

export function useAudioPreloader(
  items: PreloadAudioItem[],
  currentIndex: number,
  options?: {
    enabled?: boolean;
    dataSaver?: boolean;
    lookahead?: number;
  },
) {
  const enabled = options?.enabled ?? true;
  const dataSaver = options?.dataSaver ?? false;
  const lookahead = options?.lookahead ?? 2;
  const prefetchedRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!enabled || dataSaver || !items.length || currentIndex < 0) return;

    const start = Math.max(0, currentIndex);
    const end = Math.min(items.length, start + 1 + lookahead);
    for (let idx = start; idx < end; idx++) {
      const item = items[idx];
      if (!item?.text?.trim()) continue;
      const cacheKey = `${item.id}|${item.voice ?? 'f1'}|${item.zone ?? 'auto'}|${item.rate ?? ''}`;
      if (prefetchedRef.current.has(cacheKey)) continue;
      prefetchedRef.current.add(cacheKey);
      prefetchKoreanAudio(item.text, {
        voice: item.voice,
        zone: item.zone,
        rate: item.rate,
      });
    }
  }, [items, currentIndex, enabled, dataSaver, lookahead]);

  return {
    clearPreloadState: () => {
      prefetchedRef.current.clear();
    },
  };
}
