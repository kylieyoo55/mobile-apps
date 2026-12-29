// Hybrid Dual Google Cloud Text-to-Speech client routed securely through Vercel `/api/tts` Edge-cached proxy.
// - ZERO Google API keys in client web or mobile APK bundles!
// - Zone A ('precise'): Hangul jamo & <=3-char words -> ko-KR-Standard-A / Wavenet-A
// - Zone B ('natural'): Dialogues, K-Drama, CBT Listening -> ko-KR-Chirp3-HD multi-speaker voices
// - Multi-layer cache: In-memory Blob URLs -> Browser CacheStorage / Expo FileSystem cache -> Vercel Edge CDN.
import { File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';
import { playUri } from './lib/audioPlayer';

const PROD_ORIGIN = (process.env.EXPO_PUBLIC_APP_URL ?? 'https://jalan-korea.vercel.app').replace(/\/$/, '');
const TTS_ENDPOINT = Platform.OS === 'web' ? '/api/tts' : `${PROD_ORIGIN}/api/tts`;

/** Always enabled via the secure `/api/tts` serverless proxy (falls back gracefully to device TTS if offline). */
export const googleTtsOn = true;

/** Named character voices: 4 women (f1-f4) and 3 men (m1-m3). */
export type Voice = 'f1' | 'f2' | 'f3' | 'f4' | 'm1' | 'm2' | 'm3';

/** Explicit speech engine mode override; 'auto' applies the Hybrid Dual Korean Audio routing rule. */
export type AudioZone = 'auto' | 'precise' | 'natural';

/** Strips punctuation & spaces to count core Hangul/letter length for Hybrid Audio routing. */
const coreText = (text: string) => text.replace(/[\s.,?!~…"'()\-–—:;/·\[\]{}]/g, '');

/**
 * Strict 2-Zone Korean Audio Router:
 * - Zone A ('precise'): Standalone Hangul jamo (ㄱ-ㅎ, ㅏ-ㅣ) OR any 1~3 character word.
 * - Zone B ('natural'): 4+ character words, phrases, and full sentences / K-Drama dialogues.
 */
export function resolveAudioZone(text: string, hint: AudioZone = 'auto'): 'precise' | 'natural' {
  if (hint === 'precise') return 'precise';
  const trimmed = text.trim();
  if (/^[\u3131-\u3163\u1100-\u11FF\s,·/]+$/.test(trimmed)) return 'precise';
  const len = [...coreText(trimmed)].length;
  if (len <= 3) return 'precise';
  return 'natural';
}

const JAMO_SPEECH: Record<string, string> = {
  ㄱ: '기역', ㄴ: '니은', ㄷ: '디귿', ㄹ: '리을', ㅁ: '미음', ㅂ: '비읍', ㅅ: '시옷',
  ㅇ: '이응', ㅈ: '지읒', ㅊ: '치읓', ㅋ: '키읔', ㅌ: '티읕', ㅍ: '피읖', ㅎ: '히읗',
  ㄲ: '쌍기역', ㄸ: '쌍디귿', ㅃ: '쌍비읍', ㅆ: '쌍시옷', ㅉ: '쌍지읒',
  ㅏ: '아', ㅑ: '야', ㅓ: '어', ㅕ: '여', ㅗ: '오', ㅛ: '요', ㅜ: '우', ㅠ: '유', ㅡ: '으', ㅣ: '이',
  ㅐ: '애', ㅒ: '얘', ㅔ: '에', ㅖ: '예', ㅘ: '와', ㅙ: '왜', ㅚ: '외', ㅝ: '워', ㅞ: '웨', ㅟ: '위', ㅢ: '의',
};

export function normalizeKoreanSpeech(text: string): string {
  const t = text.trim().normalize('NFC');
  if (t.length === 1 && JAMO_SPEECH[t]) return JAMO_SPEECH[t];
  return t
    .replace(/[\u3131-\u3163]/g, (ch) => JAMO_SPEECH[ch] ?? ch)
    .replace(/[~～]+/g, '')
    .replace(/…+|\.{2,}/g, ', ')
    .replace(/(^|\s)[ㅋㅎㅠㅜ]{2,}(?=\s|[.,?!]|$)/g, ' ')
    .replace(/\p{Extended_Pictographic}/gu, '')
    .replace(/[·•→←↔★☆♥♡♪♫※—–|/"'“”‘’()\[\]{}]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const memCache = new Map<string, Promise<string>>();
let seq = 0;
export const cancelGoogleTts = () => { seq++; };

const hash = (s: string) => {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return h.toString(16);
};

function calibrateRate(zone: 'precise' | 'natural', rate: number): { ttsRate: number; playRate: number } {
  if (zone === 'precise') {
    const ttsRate = rate <= 0.65 ? 0.68 : Math.max(0.72, Math.min(0.9, rate));
    return { ttsRate, playRate: 1 };
  }
  const ttsRate = rate <= 0.65 ? 0.75 : Math.max(0.78, Math.min(1.02, +rate.toFixed(2)));
  const playRate = rate <= 0.65 ? 0.9 : 1;
  return { ttsRate, playRate };
}

function buildProxyUrl(speakText: string, zone: 'precise' | 'natural', ttsRate: number, voice: Voice): string {
  const qs = `t=${encodeURIComponent(speakText)}&z=${zone}&v=${voice}&r=${ttsRate}`;
  return `${TTS_ENDPOINT}?${qs}`;
}

const WEB_CACHE_NAME = 'jk-tts-mp3-v1';

async function fetchProxyAudio(text: string, zone: 'precise' | 'natural', ttsRate: number, voice: Voice): Promise<string> {
  const speakText = normalizeKoreanSpeech(text);
  if (!speakText) throw new Error('Empty speech text');
  const url = buildProxyUrl(speakText, zone, ttsRate, voice);

  if (Platform.OS === 'web') {
    // Layer 2: Persistent Browser CacheStorage (survives page reloads with 0 network cost)
    const cacheStorage = typeof window !== 'undefined' && 'caches' in window ? window.caches : null;
    if (cacheStorage) {
      try {
        const c = await cacheStorage.open(WEB_CACHE_NAME);
        const hit = await c.match(url);
        if (hit && hit.ok) {
          const blob = await hit.blob();
          return URL.createObjectURL(blob);
        }
        const res = await fetch(url);
        if (!res.ok) throw new Error(`TTS proxy ${res.status}`);
        c.put(url, res.clone()).catch(() => {});
        const blob = await res.blob();
        return URL.createObjectURL(blob);
      } catch {
        // Fallback to direct fetch if CacheStorage is unavailable (e.g. private browsing)
      }
    }
    const res = await fetch(url);
    if (!res.ok) throw new Error(`TTS proxy ${res.status}`);
    const blob = await res.blob();
    return URL.createObjectURL(blob);
  }

  // Native Android / iOS: Persistent local Expo cache MP3 file
  const file = new File(Paths.cache, `jk-tts-${hash(`${zone}|${voice}|${ttsRate}|${speakText}`)}.mp3`);
  if (file.exists) return file.uri;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`TTS proxy ${res.status}`);
  const buf = new Uint8Array(await res.arrayBuffer());
  file.create();
  await file.write(buf);
  return file.uri;
}

function getOrFetchAudio(text: string, zone: 'precise' | 'natural', ttsRate: number, voice: Voice): Promise<string> {
  const k = `${zone}|${ttsRate}|${voice}|${text}`;
  let p = memCache.get(k);
  if (!p) {
    p = fetchProxyAudio(text, zone, ttsRate, voice);
    memCache.set(k, p);
    p.catch(() => memCache.delete(k));
  }
  return p;
}

/**
 * Silent sliding-window prefetcher (N+1 / N+2) for CBT Listening, K-Drama dialogues, and Chapter dialogues.
 * Populates memory + CacheStorage / FileSystem cache in the background without playing audio.
 */
export function prefetchKoreanAudio(
  text: string,
  opts?: { rate?: number; voice?: Voice; zone?: AudioZone },
): void {
  if (!text || !text.trim()) return;
  const zone = resolveAudioZone(text, opts?.zone ?? 'auto');
  const rate = opts?.rate ?? (zone === 'precise' ? 0.82 : 0.92);
  const { ttsRate } = calibrateRate(zone, rate);
  const voice: Voice = opts?.voice ?? 'f1';
  void getOrFetchAudio(text, zone, ttsRate, voice).catch(() => {});
}

/**
 * Speaks Korean via the Edge-cached `/api/tts` proxy.
 * Fires `onStart()` ONLY once the MP3 is loaded and playback actually begins (protects CBT 2/2 count on network errors).
 */
export function speakGoogleKorean(
  text: string,
  rate: number,
  onFail: () => void,
  voice?: Voice,
  onDone?: () => void,
  zoneHint: AudioZone = 'auto',
  onStart?: () => void,
) {
  const mine = ++seq;
  const zone = resolveAudioZone(text, zoneHint);
  const { ttsRate, playRate } = calibrateRate(zone, rate);
  const p = getOrFetchAudio(text, zone, ttsRate, voice ?? 'f1');

  p.then((uri) => {
    if (mine !== seq) return;
    const started = playUri(uri, () => { if (mine === seq) onDone?.(); }, playRate);
    if (!started) {
      onFail();
      return;
    }
    onStart?.();
  }).catch(() => {
    if (mine === seq) onFail();
  });
}
