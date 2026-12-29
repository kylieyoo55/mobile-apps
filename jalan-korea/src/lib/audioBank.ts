// Gender-strict studio Korean MP3 bank (/audio/*.mp3 from Jalan Korea's recorded audio assets).
// Strict gender rule: male characters ONLY match `m|<text>` clips; female characters ONLY match `f|<text>` clips.
import { Platform } from 'react-native';

export type BankGender = 'male' | 'female';

export function audioBankKey(text: string, gender: BankGender): string {
  const s = `${gender === 'male' ? 'm' : 'f'}|${text.trim()}`;
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

let available: Set<string> | null = null;
let loadPromise: Promise<void> | null = null;

export function preloadAudioBank(): Promise<void> {
  if (Platform.OS !== 'web' || typeof fetch === 'undefined') return Promise.resolve();
  if (loadPromise) return loadPromise;
  loadPromise = fetch('/audio/index.json', { cache: 'no-cache' })
    .then((r) => (r.ok ? r.json() : []))
    .then((list: string[]) => { available = new Set(list); })
    .catch(() => { available = new Set(); });
  return loadPromise;
}

/** Returns studio MP3 URL ONLY when a clip matching the exact requested gender exists. */
export function lookupStudioAudio(text: string, gender: BankGender): string | null {
  if (Platform.OS !== 'web') return null;
  if (!available) {
    void preloadAudioBank();
    return null;
  }
  const key = audioBankKey(text, gender);
  return available.has(key) ? `/audio/${key}.mp3` : null;
}
