// Core UI kit for Jalan Korea v2.0 (Momoring polish in Pastel Sky Blue + Hybrid Korean Audio).
import { Ionicons } from '@expo/vector-icons';
import * as Speech from 'expo-speech';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  ImageStyle,
  Platform,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AudioZone,
  cancelGoogleTts,
  googleTtsOn,
  normalizeKoreanSpeech,
  resolveAudioZone,
  speakGoogleKorean,
  type Voice,
} from './googleTts';
import { IMG, ImgKey } from './images';
import { lookupStudioAudio, preloadAudioBank } from './lib/audioBank';
import { playUri, stopAudioPlayer } from './lib/audioPlayer';
import { initAudio, playSfx } from './sfx';
import { useStore } from './store';
import { C, R, examChip, shadow } from './theme';

type Toast = (msg: string) => void;
let toastFn: Toast = () => {};
export const setToast = (fn: Toast) => { toastFn = fn; };
export const showToast: Toast = (msg) => { toastFn(msg); };

let webUtter: SpeechSynthesisUtterance | null = null;
let lastWebCancelAt = 0;
if (Platform.OS === 'web' && typeof window !== 'undefined' && window.speechSynthesis) {
  void preloadAudioBank();
  const ss = window.speechSynthesis;
  ss.getVoices();
  ss.addEventListener?.('voiceschanged', () => ss.getVoices());
  const unlock = () => {
    window.removeEventListener('pointerdown', unlock, true);
    window.removeEventListener('touchend', unlock, true);
    try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; ss.speak(u); } catch { /* ignore */ }
  };
  window.addEventListener('pointerdown', unlock, true);
  window.addEventListener('touchend', unlock, true);
}

const MALE_VOICE_RE = /injoon|hyunsu|bongjin|gookmin|minsu|joon|jinho|seunghyun|male|남자|남성/i;
const FEMALE_VOICE_RE = /sunhi|heami|jimin|seohyeon|soonbok|yujin|yuna|sora|female|여자|여성/i;
const isMaleVoiceId = (v?: Voice) => v === 'm1' || v === 'm2' || v === 'm3';

function webKoreanVoice(voice?: Voice, precise = false): { voice: SpeechSynthesisVoice | null; matchedGender: boolean } {
  const ss = typeof window !== 'undefined' ? window.speechSynthesis : undefined;
  if (!ss) return { voice: null, matchedGender: false };
  const vs = ss.getVoices().filter((v) => v.lang.toLowerCase().replace('_', '-').startsWith('ko'));
  if (!vs.length) return { voice: null, matchedGender: false };

  // Zone A (1~3 Korean chars & Hangul jamo): prioritize ultra-accurate standard announcer TTS (local SAPI Heami / Google 한국의 / SunHi)
  if (precise && !voice) {
    const rankPrecise = (v: SpeechSynthesisVoice) =>
      (v.lang.toLowerCase().replace('_', '-') === 'ko-kr' ? 4 : 0) +
      (v.localService ? 5 : 0) +
      (/heami|sunhi|google/i.test(v.name) ? 3 : 0);
    return { voice: vs.sort((a, b) => rankPrecise(b) - rankPrecise(a))[0], matchedGender: true };
  }

  const wantMale = isMaleVoiceId(voice);
  const wantFemale = Boolean(voice && !wantMale);
  const rank = (v: SpeechSynthesisVoice) =>
    (v.lang.toLowerCase().replace('_', '-') === 'ko-kr' ? 4 : 0) +
    (/natural|online|neural/i.test(v.name) ? 5 : /google/i.test(v.name) ? 3 : 0) +
    (v.localService ? 0 : 1);

  if (wantMale) {
    const males = vs.filter((v) => MALE_VOICE_RE.test(v.name)).sort((a, b) => rank(b) - rank(a));
    if (males.length) {
      const idx = voice === 'm2' ? 1 : voice === 'm3' ? 2 : 0;
      return { voice: males[idx % males.length], matchedGender: true };
    }
    // Chrome on Windows often only ships female Korean voices (Google 한국의 ignores pitch, while local SAPI voices obey pitch).
    const pitchCapable = vs.filter((v) => v.localService).sort((a, b) => rank(b) - rank(a));
    return { voice: pitchCapable[0] ?? vs.sort((a, b) => rank(b) - rank(a))[0], matchedGender: false };
  }

  if (wantFemale) {
    const females = vs.filter((v) => FEMALE_VOICE_RE.test(v.name) || (!MALE_VOICE_RE.test(v.name) && /google/i.test(v.name)))
      .sort((a, b) => rank(b) - rank(a));
    if (females.length) {
      const idx = voice === 'f2' ? 1 : voice === 'f3' ? 2 : voice === 'f4' ? 3 : 0;
      return { voice: females[idx % females.length], matchedGender: true };
    }
  }

  return { voice: vs.sort((a, b) => rank(b) - rank(a))[0], matchedGender: !wantMale };
}

function sayWebKorean(text: string, rate = 0.88, pitch = 1, onDone?: () => void, voice?: Voice, precise = false) {
  const ss = typeof window !== 'undefined' ? window.speechSynthesis : undefined;
  if (!ss) { onDone?.(); return; }
  const picked = ss.getVoices().length ? webKoreanVoice(voice, precise) : { voice: null, matchedGender: false };
  const v = picked.voice;
  const u = new SpeechSynthesisUtterance(normalizeKoreanSpeech(text));
  u.lang = v?.lang ?? 'ko-KR';
  if (v) u.voice = v;
  u.rate = rate;
  // For Zone A (1~3 chars & Hangul without explicit character), keep crystal-clear neutral pitch 1.0
  if (precise && !voice) {
    u.pitch = 1.0;
  } else if (isMaleVoiceId(voice)) {
    // When a real male voice is selected, keep pitch natural; when falling back to a female voice for a male character, lower pitch clearly.
    u.pitch = picked.matchedGender
      ? (voice === 'm3' ? 0.92 : voice === 'm2' ? 0.97 : 1.0)
      : (voice === 'm3' ? 0.62 : voice === 'm2' ? 0.68 : 0.74);
  } else {
    u.pitch = picked.matchedGender ? Math.min(1.12, Math.max(0.96, pitch)) : pitch;
  }
  u.onend = () => onDone?.();
  u.onerror = () => onDone?.();
  webUtter = u;
  ss.resume();
  const recentlyCancelled = Date.now() - lastWebCancelAt < 120;
  if (ss.speaking || ss.pending) {
    ss.cancel();
    lastWebCancelAt = Date.now();
    setTimeout(() => { if (webUtter === u) ss.speak(u); }, 90);
  } else if (recentlyCancelled) {
    setTimeout(() => { if (webUtter === u) ss.speak(u); }, 90);
  } else {
    ss.speak(u);
  }
}

let nativeSeq = 0;
let nativeKoVoices: Speech.Voice[] | null = null;
function loadNativeKoVoices(): Promise<Speech.Voice[]> {
  if (nativeKoVoices) return Promise.resolve(nativeKoVoices);
  return Speech.getAvailableVoicesAsync()
    .then((all) => {
      nativeKoVoices = all.filter((v) => (v.language || '').toLowerCase().replace('_', '-').startsWith('ko'));
      return nativeKoVoices;
    })
    .catch(() => []);
}

function sayNativeKorean(text: string, rate = 0.88, pitch = 1, onDone?: () => void, voice?: Voice) {
  initAudio();
  const seq = ++nativeSeq;
  const speakNow = async () => {
    if (seq !== nativeSeq) return;
    const koVoices = await loadNativeKoVoices();
    if (seq !== nativeSeq) return;
    const wantMale = isMaleVoiceId(voice);
    const pool = koVoices.filter((v) =>
      wantMale ? MALE_VOICE_RE.test(`${v.name} ${v.identifier}`) : FEMALE_VOICE_RE.test(`${v.name} ${v.identifier}`),
    );
    const chosen = pool[0];
    const finalPitch = wantMale ? (chosen ? 0.98 : 0.74) : pitch;
    Speech.speak(normalizeKoreanSpeech(text), {
      language: 'ko-KR',
      ...(chosen ? { voice: chosen.identifier } : {}),
      rate,
      pitch: finalPitch,
      onDone,
      onError: () => onDone?.(),
    });
  };
  Speech.isSpeakingAsync()
    .then((busy) => (busy ? Speech.stop().finally(() => setTimeout(() => { void speakNow(); }, 60)) : speakNow()))
    .catch(() => { void speakNow(); });
}

const PITCH: Record<Voice, number> = {
  f1: 1.04, f2: 1.1, f3: 1.06, f4: 0.98, m1: 0.74, m2: 0.68, m3: 0.62,
};

/**
 * Speaks Korean aloud using Hybrid Dual Google Cloud TTS when EXPO_PUBLIC_GOOGLE_TTS_API_KEY is configured:
 * - Zone A (Hangul jamo & <=3 chars): precise WaveNet/Standard voice
 * - Zone B (Dialogues, K-Drama & >=4 chars): natural Chirp3-HD multi-speaker voices
 * Gracefully falls back to Web Speech / expo-speech when offline or without API key.
 */
export function sayKorean(
  text: string,
  opts?: {
    rate?: number;
    voice?: Voice;
    zone?: AudioZone;
    /** Optional pre-generated storage audio URL played first before hitting live TTS proxy. */
    audioUrl?: string;
    /** When true (e.g. CBT Listening 2/2 limit), network/TTS failures invoke `onFail` instead of silently deducting a play via device fallback. */
    strictAudio?: boolean;
    onStart?: () => void;
    onDone?: () => void;
    onFail?: () => void;
  },
) {
  if (!text.trim()) { opts?.onDone?.(); return; }
  const zone = resolveAudioZone(text, opts?.zone ?? 'auto');
  const rate = opts?.rate ?? (zone === 'precise' ? 0.82 : 0.92);
  const voice = opts?.voice;
  const gender = isMaleVoiceId(voice) ? 'male' : 'female';
  const pitch = voice ? PITCH[voice] : 1;

  const deviceFallback = () => {
    cancelGoogleTts();
    stopAudioPlayer();
    if (opts?.strictAudio) {
      opts.onFail?.();
      return;
    }
    opts?.onStart?.();
    if (Platform.OS === 'web') sayWebKorean(text, rate, pitch, opts?.onDone, voice, zone === 'precise');
    else sayNativeKorean(text, rate, pitch, opts?.onDone, voice);
  };

  // Priority 1: Pre-generated storage audio URL or studio MP3 bank (avoids live TTS calls completely)
  const preGeneratedUrl = opts?.audioUrl || (zone === 'natural' ? lookupStudioAudio(text, gender) : null);
  if (preGeneratedUrl) {
    stopAllSpeech();
    const playRate = opts?.rate !== undefined ? Math.max(0.65, Math.min(1.2, opts.rate)) : 1;
    if (playUri(preGeneratedUrl, opts?.onDone, playRate)) {
      opts?.onStart?.();
      return;
    }
  }

  // Priority 2: Cached Edge TTS proxy (memory + CacheStorage/FileSystem + Vercel Edge CDN)
  if (googleTtsOn) {
    stopAllSpeech();
    speakGoogleKorean(text, rate, deviceFallback, voice, opts?.onDone, zone, opts?.onStart);
    return;
  }
  deviceFallback();
}

export function stopAllSpeech() {
  nativeSeq++;
  webUtter = null;
  cancelGoogleTts();
  stopAudioPlayer();
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.speechSynthesis?.cancel();
    lastWebCancelAt = Date.now();
  } else {
    Speech.stop().catch(() => {});
  }
}

export function ToastHost() {
  const [msg, setMsg] = useState('');
  const ins = useSafeAreaInsets();
  useEffect(() => {
    setToast((m) => { setMsg(m); setTimeout(() => setMsg(''), 4500); });
    return () => setToast(() => {});
  }, []);
  if (!msg) return null;
  return (
    <Pressable
      onPress={() => setMsg('')}
      style={{
        position: 'absolute', left: 16, right: 16, top: ins.top + 10, zIndex: 99,
        backgroundColor: '#0F172A', borderRadius: 14, padding: 12,
      }}
    >
      <Text style={{ color: '#fff', fontSize: 13.5, lineHeight: 19 }}>{msg}</Text>
    </Pressable>
  );
}

/* ---------- Layout & Cards ---------- */
export function Screen({ children, style, top = true }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; top?: boolean }) {
  const ins = useSafeAreaInsets();
  return (
    <LinearGradient colors={[C.bgTop, C.bg, C.bgBottom]} style={[{ flex: 1, paddingTop: top ? ins.top : 0 }, style]}>
      {children}
    </LinearGradient>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[st.card, style]}>{children}</View>;
}

/* ---------- Images & Mascot ---------- */
export function Img({
  k, width, style, radius = 0, fit = 'contain',
}: {
  k: ImgKey; width: number | `${number}%`; style?: StyleProp<ImageStyle>; radius?: number; fit?: 'cover' | 'contain';
}) {
  const size = typeof width === 'number' ? { width, height: width / IMG[k].ar } : { width, aspectRatio: IMG[k].ar };
  return <Image source={IMG[k].src} style={[size, { borderRadius: radius }, style]} resizeMode={fit} />;
}

export function Mascot({
  k, width, style, radius = 0, bob = true, fit = 'contain',
}: {
  k: ImgKey; width: number | `${number}%`; style?: StyleProp<ViewStyle>; radius?: number; bob?: boolean; fit?: 'cover' | 'contain';
}) {
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!bob) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: 2400, easing: Easing.inOut(Easing.sin), useNativeDriver: Platform.OS !== 'web' }),
        Animated.timing(v, { toValue: 0, duration: 2400, easing: Easing.inOut(Easing.sin), useNativeDriver: Platform.OS !== 'web' }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [bob, v]);
  const translateY = v.interpolate({ inputRange: [0, 1], outputRange: [0, -3] });
  const scale = v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.012] });
  return (
    <Animated.View style={[{ transform: [{ translateY }, { scale }] }, style]}>
      <Img k={k} width={width} radius={radius} fit={fit} />
    </Animated.View>
  );
}

export function FullMascot({ k, maxH }: { k: ImgKey; maxH?: number }) {
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: 1500, easing: Easing.inOut(Easing.sin), useNativeDriver: Platform.OS !== 'web' }),
        Animated.timing(v, { toValue: 0, duration: 1500, easing: Easing.inOut(Easing.sin), useNativeDriver: Platform.OS !== 'web' }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [v]);
  const scale = v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] });
  return (
    <View style={{ width: '100%', aspectRatio: IMG[k].ar, maxHeight: maxH, overflow: 'hidden', backgroundColor: C.bg }} pointerEvents="none">
      <Animated.Image source={IMG[k].src} resizeMode="cover" style={{ width: '100%', height: '100%', transform: [{ scale }] }} />
      <LinearGradient colors={['rgba(240,249,255,0)', C.bg]} locations={[0.68, 1]} style={StyleSheet.absoluteFill} />
    </View>
  );
}

/* ---------- Interactive Controls ---------- */
function usePress() {
  const [sc] = useState(() => new Animated.Value(1));
  const to = (x: number) => Animated.spring(sc, { toValue: x, useNativeDriver: Platform.OS !== 'web', speed: 40, bounciness: 6 }).start();
  return { sc, onPressIn: () => to(0.97), onPressOut: () => to(1) };
}

function useClick(onPress?: () => void) {
  const { s } = useStore();
  return () => { playSfx('click', s.sound); onPress?.(); };
}

export function CTA({
  label, onPress, disabled, arrow = true, icon, style,
}: {
  label: string; onPress: () => void; disabled?: boolean; arrow?: boolean; icon?: keyof typeof Ionicons.glyphMap; style?: StyleProp<ViewStyle>;
}) {
  const p = usePress();
  const click = useClick(onPress);
  return (
    <Animated.View style={[{ transform: [{ scale: p.sc }], opacity: disabled ? 0.5 : 1 }, style]}>
      <Pressable onPress={disabled ? undefined : click} onPressIn={p.onPressIn} onPressOut={p.onPressOut}>
        <LinearGradient colors={[C.ctaFrom, C.ctaTo]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={st.cta}>
          <Text style={st.ctaTxt}>{label}</Text>
          {icon ? <Ionicons name={icon} size={18} color="#fff" style={{ marginLeft: 8 }} /> : arrow ? <Ionicons name="arrow-forward" size={19} color="#fff" style={{ marginLeft: 8 }} /> : null}
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
}

export function FlatCTA({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  const p = usePress();
  const click = useClick(onPress);
  return (
    <Animated.View style={{ transform: [{ scale: p.sc }], opacity: disabled ? 0.5 : 1 }}>
      <Pressable onPress={disabled ? undefined : click} onPressIn={p.onPressIn} onPressOut={p.onPressOut} style={st.flat}>
        <Text style={st.ctaTxt}>{label}</Text>
        <Ionicons name="arrow-forward" size={19} color="#fff" style={{ marginLeft: 8 }} />
      </Pressable>
    </Animated.View>
  );
}

export function Tap({ children, onPress, style }: { children: React.ReactNode; onPress?: () => void; style?: StyleProp<ViewStyle> }) {
  const p = usePress();
  const click = useClick(onPress);
  return (
    <Animated.View style={[{ transform: [{ scale: p.sc }] }, style]}>
      <Pressable onPress={onPress ? click : undefined} onPressIn={onPress ? p.onPressIn : undefined} onPressOut={onPress ? p.onPressOut : undefined}>
        {children}
      </Pressable>
    </Animated.View>
  );
}

export function RoundIcon({
  name, onPress, size = 40, color = C.accentText, bg = '#fff',
}: {
  name: keyof typeof Ionicons.glyphMap; onPress?: () => void; size?: number; color?: string; bg?: string;
}) {
  return (
    <Pressable onPress={onPress} style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }, shadow]}>
      <Ionicons name={name} size={size * 0.5} color={color} />
    </Pressable>
  );
}

export function Progress({ value, height = 8, track = C.track, style }: { value: number; height?: number; track?: string; style?: StyleProp<ViewStyle> }) {
  const clamped = Math.max(0, Math.min(1, value));
  const [w] = useState(() => new Animated.Value(clamped));
  useEffect(() => {
    Animated.timing(w, { toValue: clamped, duration: 400, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [clamped, w]);
  return (
    <View style={[{ height, borderRadius: height, backgroundColor: track, overflow: 'hidden' }, style]}>
      <Animated.View style={{ height, width: w.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }}>
        <LinearGradient colors={['#A8D6F8', '#6EB3E8']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1, borderRadius: height }} />
      </Animated.View>
    </View>
  );
}

export function ExamChip({ label, color, active, onPress }: { label: string; color: string; active?: boolean; onPress?: () => void }) {
  const c = examChip[color] ?? examChip.sky;
  return (
    <Pressable
      onPress={onPress}
      style={{
        backgroundColor: c.bg, borderRadius: 9, paddingHorizontal: 10, paddingVertical: 5,
        marginRight: 6, marginTop: 6, borderWidth: 1.5, borderColor: active ? c.fg : 'transparent',
      }}
    >
      <Text style={{ color: c.fg, fontSize: 12.5, fontWeight: '700' }}>{label}</Text>
    </Pressable>
  );
}

export function Hearts({ n, label }: { n: number; label?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <Ionicons name="heart" size={17} color={C.heart} />
      <Text style={{ marginLeft: 4, fontSize: 14.5, color: label ? C.text : C.heart, fontWeight: '700' }}>
        {label ? `${n} ${label}` : n}
      </Text>
    </View>
  );
}

export function Option({
  n, title, sub, state = 'idle', onPress, right,
}: {
  n: number; title: string; sub?: string; state?: 'idle' | 'correct' | 'wrong' | 'dim'; onPress?: () => void; right?: React.ReactNode;
}) {
  const correct = state === 'correct';
  const wrong = state === 'wrong';
  return (
    <Tap onPress={onPress} style={{ marginBottom: 10 }}>
      <View
        style={[
          st.opt,
          correct && { backgroundColor: C.greenBg, borderColor: C.greenLine },
          wrong && { backgroundColor: '#FFF1F2', borderColor: '#FDA4AF' },
          state === 'dim' && { opacity: 0.55 },
        ]}
      >
        <View style={[st.num, correct && { backgroundColor: C.green, borderColor: C.green }]}>
          <Text style={{ color: correct ? '#fff' : C.sub, fontWeight: '700', fontSize: 13 }}>{n}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 16.5, fontWeight: '600', color: C.text }}>{title}</Text>
          {sub ? <Text style={{ fontSize: 12.5, color: C.sub, marginTop: 2 }}>{sub}</Text> : null}
        </View>
        {correct ? (
          <Ionicons name="checkmark-circle" size={22} color={C.green} />
        ) : wrong ? (
          <Ionicons name="close-circle" size={22} color={C.heart} />
        ) : (
          right
        )}
      </View>
    </Tap>
  );
}

export function Block({ text, onPress, used, filled }: { text: string; onPress?: () => void; used?: boolean; filled?: boolean }) {
  return (
    <Tap onPress={used ? undefined : onPress} style={{ marginRight: 8, marginBottom: 8 }}>
      <View
        style={[
          st.block,
          filled && { backgroundColor: C.skySoft, borderColor: C.sky },
          used && { backgroundColor: '#E2EFF8', borderColor: '#E2EFF8' },
        ]}
      >
        <Text style={{ fontSize: 17, color: used ? 'transparent' : filled ? C.skyDark : C.text, fontWeight: '600', textAlign: 'center' }}>
          {text}
        </Text>
      </View>
    </Tap>
  );
}

export function Wave({ active, flip }: { active?: boolean; flip?: boolean }) {
  const hs = [4, 7, 10, 6, 15, 22, 13, 28, 18, 25, 11, 16, 8, 6, 4];
  const bars = flip ? [...hs].reverse() : hs;
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!active) { v.setValue(0); return; }
    const l = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: 280, useNativeDriver: Platform.OS !== 'web' }),
        Animated.timing(v, { toValue: 0, duration: 280, useNativeDriver: Platform.OS !== 'web' }),
      ]),
    );
    l.start();
    return () => l.stop();
  }, [active, v]);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', height: 38 }}>
      {bars.map((h, i) => (
        <Animated.View
          key={i}
          style={{
            width: 2.5, marginHorizontal: 1.6, height: h, borderRadius: 2,
            backgroundColor: i % 3 === 0 ? C.skyPastel : C.sky,
            transform: [{ scaleY: v.interpolate({ inputRange: [0, 1], outputRange: [1, i % 2 ? 1.55 : 0.6] }) }],
          }}
        />
      ))}
    </View>
  );
}

export function BigRound({ icon, onPress, active, size = 74 }: { icon: keyof typeof Ionicons.glyphMap; onPress: () => void; active?: boolean; size?: number }) {
  const [ring] = useState(() => new Animated.Value(0));
  const click = useClick(onPress);
  useEffect(() => {
    const l = Animated.loop(
      Animated.timing(ring, { toValue: 1, duration: active ? 900 : 1800, useNativeDriver: Platform.OS !== 'web' }),
    );
    l.start();
    return () => l.stop();
  }, [active, ring]);
  return (
    <Pressable onPress={click} style={{ width: size + 24, height: size + 24, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View
        style={{
          position: 'absolute', width: size, height: size, borderRadius: size, backgroundColor: C.skyPastel,
          opacity: ring.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0] }),
          transform: [{ scale: ring.interpolate({ inputRange: [0, 1], outputRange: [1, 1.45] }) }],
        }}
      />
      <LinearGradient
        colors={[C.skyPastel, C.skyDark]}
        style={[{ width: size, height: size, borderRadius: size, alignItems: 'center', justifyContent: 'center' }, shadow, { shadowOpacity: 0.3 }]}
      >
        <Ionicons name={icon} size={size * 0.46} color="#fff" style={icon === 'play' ? { marginLeft: 4 } : undefined} />
      </LinearGradient>
    </Pressable>
  );
}

export function SpeakerBtn({ onPress, size = 34, slow }: { onPress: () => void; size?: number; slow?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      style={{
        width: size, height: size, borderRadius: size,
        backgroundColor: slow ? '#FEF3C7' : C.skySoft,
        alignItems: 'center', justifyContent: 'center',
      }}
    >
      <Ionicons name={slow ? 'speedometer-outline' : 'volume-high'} size={size * 0.54} color={slow ? '#D97706' : C.skyDark} />
    </Pressable>
  );
}

export const st = StyleSheet.create({
  card: { backgroundColor: C.card, borderRadius: R.card, ...shadow },
  cta: { height: 56, borderRadius: R.btn, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  flat: { height: 54, borderRadius: 16, backgroundColor: C.flatCta, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  ctaTxt: { color: '#fff', fontSize: 17.5, fontWeight: '600' },
  opt: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff',
    borderRadius: 15, borderWidth: 1.5, borderColor: C.line, paddingVertical: 13, paddingHorizontal: 14,
  },
  num: {
    width: 26, height: 26, borderRadius: 13, borderWidth: 1, borderColor: C.line,
    backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', marginRight: 12,
  },
  block: {
    backgroundColor: '#fff', borderWidth: 1.5, borderColor: C.line, borderRadius: 12,
    paddingHorizontal: 13, paddingVertical: 8, alignItems: 'center',
    shadowColor: C.shadow, shadowOpacity: 0.06, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 1,
  },
  h1: { fontSize: 26, fontWeight: '800', color: C.text, textAlign: 'center' },
  h1sub: { fontSize: 14.5, color: C.sub, textAlign: 'center', marginTop: 6 },
});
