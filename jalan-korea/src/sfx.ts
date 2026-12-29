// Short sound effects for answers and pass/celebration results (Momoring feel, reliable on Web + Native).
import { type AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { Image, Platform } from 'react-native';

const FILES = {
  click: require('../assets/sfx/click-quiet.wav'),
  correct: require('../assets/sfx/correct.wav'),
  wrong: require('../assets/sfx/wrong.wav'),
  complete: require('../assets/sfx/complete.wav'),
  perfect: require('../assets/sfx/perfect.wav'),
  fail: require('../assets/sfx/fail.wav'),
};
export type Sfx = keyof typeof FILES;

const players: Partial<Record<Sfx, AudioPlayer>> = {};
const lastPlayed: Partial<Record<Sfx, number>> = {};
let ready = false;

/* ---------- Web Audio API engine (zero-latency, never cut off on screen transitions) ---------- */
let webCtx: AudioContext | null = null;
const webBuffers: Partial<Record<Sfx, AudioBuffer>> = {};
const webLoading = new Set<Sfx>();

function resolveUri(mod: unknown): string | null {
  if (typeof mod === 'string') return mod;
  if (mod && typeof mod === 'object' && 'uri' in mod && typeof (mod as { uri?: unknown }).uri === 'string') {
    return (mod as { uri: string }).uri;
  }
  try {
    const res = Image.resolveAssetSource(mod as number);
    return res?.uri ?? null;
  } catch {
    return null;
  }
}

function getWebCtx(): AudioContext | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  if (!webCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctx) webCtx = new Ctx();
  }
  if (webCtx && webCtx.state === 'suspended') {
    webCtx.resume().catch(() => {});
  }
  return webCtx;
}

if (Platform.OS === 'web' && typeof window !== 'undefined') {
  const unlock = () => {
    window.removeEventListener('pointerdown', unlock, true);
    window.removeEventListener('touchend', unlock, true);
    getWebCtx();
    preloadSfx();
  };
  window.addEventListener('pointerdown', unlock, true);
  window.addEventListener('touchend', unlock, true);
}

function loadWebBuffer(k: Sfx) {
  if (webBuffers[k] || webLoading.has(k)) return;
  const ctx = getWebCtx();
  const uri = resolveUri(FILES[k]);
  if (!ctx || !uri) return;
  webLoading.add(k);
  fetch(uri)
    .then((r) => r.arrayBuffer())
    .then((ab) => ctx.decodeAudioData(ab))
    .then((buf) => { webBuffers[k] = buf; })
    .catch(() => {})
    .finally(() => { webLoading.delete(k); });
}

/** Synthesized bright celebration chime fallback if a WAV buffer is still decoding on first play. */
function synthFallback(k: Sfx, ctx: AudioContext) {
  const now = ctx.currentTime;
  const playTone = (freq: number, start: number, dur: number, vol = 0.16, type: OscillatorType = 'triangle') => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now + start);
    gain.gain.setValueAtTime(0.0001, now + start);
    gain.gain.exponentialRampToValueAtTime(vol, now + start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + start);
    osc.stop(now + start + dur + 0.02);
  };
  if (k === 'perfect') {
    playTone(523.25, 0.0, 0.18, 0.2);
    playTone(659.25, 0.09, 0.18, 0.2);
    playTone(783.99, 0.18, 0.2, 0.22);
    playTone(1046.5, 0.28, 0.48, 0.25);
  } else if (k === 'complete') {
    playTone(523.25, 0.0, 0.16, 0.18);
    playTone(659.25, 0.1, 0.18, 0.2);
    playTone(783.99, 0.21, 0.38, 0.22);
  } else if (k === 'correct') {
    playTone(587.33, 0.0, 0.11, 0.15);
    playTone(880.0, 0.07, 0.18, 0.17);
  } else if (k === 'wrong') {
    playTone(240, 0.0, 0.16, 0.14, 'sine');
    playTone(190, 0.1, 0.2, 0.14, 'sine');
  } else if (k === 'fail') {
    playTone(392, 0.0, 0.18, 0.14, 'sine');
    playTone(330, 0.16, 0.2, 0.14, 'sine');
    playTone(261.6, 0.34, 0.34, 0.14, 'sine');
  }
}

function playWebSfx(k: Sfx) {
  const ctx = getWebCtx();
  const vol = k === 'click' ? 0.45 : k === 'complete' || k === 'perfect' ? 0.95 : 0.78;
  const buf = webBuffers[k];
  if (ctx && buf) {
    try {
      const src = ctx.createBufferSource();
      const gain = ctx.createGain();
      src.buffer = buf;
      gain.gain.value = vol;
      src.connect(gain);
      gain.connect(ctx.destination);
      src.start(0);
      return;
    } catch { /* fall through */ }
  }
  loadWebBuffer(k);
  const uri = resolveUri(FILES[k]);
  if (uri && typeof Audio !== 'undefined') {
    const a = new Audio(uri);
    a.volume = vol;
    a.play().catch(() => {
      if (ctx) synthFallback(k, ctx);
    });
    return;
  }
  if (ctx) synthFallback(k, ctx);
}

export function initAudio() {
  if (ready) return;
  ready = true;
  if (Platform.OS !== 'web') {
    setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'mixWithOthers' }).catch(() => {});
  }
}

function player(k: Sfx): AudioPlayer {
  initAudio();
  return (players[k] ??= createAudioPlayer(FILES[k]));
}

export function playSfx(k: Sfx, on: boolean) {
  if (!on) return;
  const now = Date.now();
  const dedupeMs = k === 'complete' || k === 'perfect' || k === 'fail' ? 600 : 60;
  if (lastPlayed[k] && now - lastPlayed[k]! < dedupeMs) return;
  lastPlayed[k] = now;

  if (Platform.OS === 'web') {
    playWebSfx(k);
    return;
  }
  try {
    const p = player(k);
    p.seekTo(0).catch(() => {});
    p.play();
  } catch { /* ignore */ }
}

export function preloadSfx() {
  if (Platform.OS === 'web') {
    (Object.keys(FILES) as Sfx[]).forEach((k) => loadWebBuffer(k));
    return;
  }
  (Object.keys(FILES) as Sfx[]).forEach((k) => {
    try { player(k); } catch { /* ignore */ }
  });
}
