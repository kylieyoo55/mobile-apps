// Shared cross-platform audio player for Google Cloud TTS blobs/files.
import { Platform } from 'react-native';
import { type AudioPlayer, createAudioPlayer } from 'expo-audio';
import { initAudio } from '../sfx';

const players = new Map<string, AudioPlayer>();
const SILENT_WAV =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

let webEl: HTMLAudioElement | null = null;
if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof Audio !== 'undefined') {
  webEl = new Audio();
  webEl.preload = 'auto';
  const unlock = () => {
    window.removeEventListener('pointerdown', unlock, true);
    window.removeEventListener('touchend', unlock, true);
    if (!webEl) return;
    webEl.src = SILENT_WAV;
    webEl.play().catch(() => {});
  };
  window.addEventListener('pointerdown', unlock, true);
  window.addEventListener('touchend', unlock, true);
}

export function stopAudioPlayer() {
  if (webEl) {
    webEl.onended = null;
    webEl.onerror = null;
    webEl.pause();
  }
  for (const p of players.values()) {
    try { p.pause(); } catch { /* ignore */ }
  }
}

export function playUri(uri: string, onDone?: () => void, playbackRate = 1): boolean {
  initAudio();
  if (Platform.OS === 'web') {
    if (!webEl) return false;
    webEl.onended = null;
    webEl.onerror = null;
    webEl.pause();
    webEl.src = uri;
    webEl.defaultPlaybackRate = playbackRate;
    webEl.playbackRate = playbackRate;
    (webEl as HTMLAudioElement & { preservesPitch?: boolean }).preservesPitch = true;
    webEl.currentTime = 0;
    webEl.onended = () => { if (webEl) webEl.onended = null; onDone?.(); };
    webEl.onerror = () => { if (webEl) webEl.onerror = null; onDone?.(); };
    webEl.play().catch(() => {
      if (webEl) { webEl.onended = null; webEl.onerror = null; }
      onDone?.();
    });
    return true;
  }
  try {
    let p = players.get(uri);
    if (!p) {
      p = createAudioPlayer({ uri });
      players.set(uri, p);
    }
    if (onDone) {
      const sub = p.addListener('playbackStatusUpdate', (status) => {
        if (status.didJustFinish) {
          try { sub.remove(); } catch { /* ignore */ }
          onDone();
        }
      });
    }
    p.seekTo(0).catch(() => {});
    try { p.setPlaybackRate(playbackRate); } catch { /* ignore */ }
    p.play();
    return true;
  } catch {
    return false;
  }
}
