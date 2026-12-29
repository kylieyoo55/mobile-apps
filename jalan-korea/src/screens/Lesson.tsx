// Complete 5+1 Chapter Lesson Player + 3-Chapter Mini Test + Ch.150 Final Exam + Tryout Mock Exam + CompleteScreen.
// Chapter dialogues feature Momoring's Chinese Panda face + Jalan Korea's 3D Baby Tiger face (SpeakerAvatar).
import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useScreenSize } from '../components/DeviceFrame';
import { SpeakerAvatar } from '../components/SpeakerAvatar';
import {
  CHAPTER_TEST_MAX_WRONG,
  CHAPTER_TEST_SIZE,
  QuizQuestion,
  buildAssessmentQuestions,
  buildCumulativeChapterTest,
  checkpointById,
  getChapter,
  lookupWordById,
} from '../data/courses';
import { getHangulStepItems, type HangulLessonItem } from '../data/hangulCurriculum';
import { prefetchKoreanAudio } from '../googleTts';
import { useAudioPreloader, type PreloadAudioItem } from '../hooks/useAudioPreloader';
import { tr } from '../i18n';
import { evaluateChapterTest } from '../lib/chapterGate';
import { shuffle, shuffleOptions } from '../lib/shuffle';
import { type Route, useNav } from '../nav';
import { playSfx, preloadSfx } from '../sfx';
import { useDisplayName, useStore } from '../store';
import { C, shadow } from '../theme';
import { STEP_NAMES, TRACK_META, type BuildItem, type Chapter, type DialogueLine, type G, type Track, type Word } from '../types';
import { NodeLessonPlayer } from './NodeLessonPlayer';
import {
  BigRound,
  Block,
  CTA,
  Card,
  FullMascot,
  Hearts,
  Mascot,
  Option,
  Progress,
  RoundIcon,
  Screen,
  SpeakerBtn,
  Tap,
  Wave,
  sayKorean,
  stopAllSpeech,
} from '../ui';

/* ---------- Shared Feedback Banner ---------- */
function FeedbackBar({ ok, answer, nl, onNext }: { ok: boolean; answer?: string; nl: 'id' | 'en'; onNext: () => void }) {
  return (
    <View style={{ paddingHorizontal: 22, paddingBottom: 18, paddingTop: 6 }}>
      <View
        style={{
          flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
          backgroundColor: ok ? C.greenBg : '#FFF1F2',
          borderWidth: 1, borderColor: ok ? C.greenLine : '#FDA4AF',
          borderRadius: 12, paddingVertical: 10, paddingHorizontal: 12, marginBottom: 10,
        }}
      >
        <Ionicons name={ok ? 'checkmark-circle' : 'close-circle'} size={20} color={ok ? C.green : C.heart} />
        <Text style={{ color: ok ? C.green : C.heart, fontWeight: '700', fontSize: 14.5, marginLeft: 6, flexShrink: 1 }}>
          {ok ? tr('correct', nl) : `${tr('wrong', nl)} ${answer ?? ''}`}
        </Text>
      </View>
      <CTA label={tr('continue', nl)} arrow={false} onPress={onNext} />
    </View>
  );
}

/* ---------- Match Pairs Exercise (Step 2) ---------- */
function MatchPairs({ words, nl, onComplete, hideRom = false }: { words: Word[]; nl: 'id' | 'en'; onComplete: (ok: boolean) => void; hideRom?: boolean }) {
  const { s } = useStore();
  const { height } = useScreenSize();
  const pairs = useMemo(() => words.slice(0, 4), [words]);
  const rightOrder = useMemo(() => shuffle(pairs.map((_, i) => i)), [pairs]);
  const [sel, setSel] = useState<number | null>(null);
  const [matched, setMatched] = useState<number[]>([]);
  const [miss, setMiss] = useState(0);
  const [bad, setBad] = useState<number | null>(null);

  const rows = Math.max(1, pairs.length);
  const gap = 12;
  const cardH = Math.max(106, Math.floor((height - 205 - (rows - 1) * gap) / rows));

  const pickRight = (i: number) => {
    sayKorean(pairs[i].ko);
    if (sel === null) return;
    if (sel === i) {
      playSfx('correct', s.sound);
      const next = [...matched, i];
      setMatched(next);
      setSel(null);
      if (next.length === pairs.length) onComplete(miss <= 1);
    } else {
      playSfx('wrong', s.sound);
      setMiss((m) => m + 1);
      setBad(i);
      setTimeout(() => setBad(null), 450);
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <Text style={{ fontSize: 15.5, fontWeight: '700', color: C.text, textAlign: 'center', marginBottom: 14 }}>
        {nl === 'id' ? 'Pasangkan arti dengan kata Korea' : 'Match each meaning with its Korean word'}
      </Text>
      <View style={{ flex: 1, gap }}>
        {pairs.map((wLeft, rowIdx) => {
          const rightIdx = rightOrder[rowIdx];
          const wRight = pairs[rightIdx];
          const leftDone = matched.includes(rowIdx);
          const leftActive = sel === rowIdx;
          const rightDone = matched.includes(rightIdx);
          return (
            <View key={wLeft.id} style={{ height: cardH, flexDirection: 'row', gap }}>
              <Pressable
                onPress={leftDone ? undefined : () => setSel(rowIdx)}
                style={({ pressed }) => ({
                  flex: 1, height: cardH, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 8,
                  alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
                  backgroundColor: leftDone ? C.greenBg : leftActive ? C.skySoft : '#fff',
                  borderWidth: 2, borderColor: leftDone ? C.greenLine : leftActive ? C.skyDark : C.line,
                  opacity: leftDone ? 0.55 : pressed ? 0.92 : 1, ...shadow,
                })}
              >
                <Text numberOfLines={3} adjustsFontSizeToFit style={{ textAlign: 'center', fontSize: 15, fontWeight: '700', color: C.text }}>
                  {wLeft.m[nl]}
                </Text>
              </Pressable>
              <Pressable
                onPress={rightDone ? undefined : () => pickRight(rightIdx)}
                style={({ pressed }) => ({
                  flex: 1, height: cardH, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 8,
                  alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
                  backgroundColor: rightDone ? C.greenBg : bad === rightIdx ? '#FFF1F2' : '#fff',
                  borderWidth: 2, borderColor: rightDone ? C.greenLine : bad === rightIdx ? C.heart : C.line,
                  opacity: rightDone ? 0.55 : pressed ? 0.92 : 1, ...shadow,
                })}
              >
                <Text numberOfLines={2} adjustsFontSizeToFit style={{ textAlign: 'center', fontSize: 19, fontWeight: '800', color: C.text }}>
                  {wRight.ko}
                </Text>
                {!hideRom && wRight.rom ? (
                  <Text numberOfLines={1} style={{ textAlign: 'center', fontSize: 12, color: C.skyDark, marginTop: 3 }}>
                    {wRight.rom}
                  </Text>
                ) : null}
              </Pressable>
            </View>
          );
        })}
      </View>
    </View>
  );
}

/* ---------- Sentence Builder Exercise (Step 4) ---------- */
function SentenceBuilder({
  prompt, answer, extras, rom, nl, locked, onSubmit, audio, zone = 'natural', noRom = false, badge,
}: {
  prompt: string; answer: string[]; extras: string[]; rom: string; nl: 'id' | 'en'; locked: boolean; onSubmit: (ok: boolean) => void;
  audio?: string; zone?: 'auto' | 'precise' | 'natural'; noRom?: boolean; badge?: string;
}) {
  const tokens = useMemo(() => shuffle([...answer, ...extras]), [answer, extras]);
  const [chosen, setChosen] = useState<number[]>([]);
  const fullAudio = audio ?? answer.join(' ');
  // Never leak Hangul characters in the romanization hint line before the learner answers
  const safeRom = !noRom && rom && !/[가-힣ㄱ-ㅎㅏ-ㅣ]/.test(rom) ? rom : '';

  useEffect(() => {
    if (fullAudio) sayKorean(fullAudio, { zone });
  }, [fullAudio, zone]);

  return (
    <View style={{ flex: 1 }}>
      <Text style={{ fontSize: 15, fontWeight: '700', color: C.text, textAlign: 'center', marginBottom: 10 }}>
        {badge ?? tr('translate', nl)}
      </Text>
      <Card style={{ padding: 18, marginBottom: 16, alignItems: 'center' }}>
        <Text style={{ fontSize: 18, fontWeight: '700', color: C.text, textAlign: 'center' }}>{prompt}</Text>
        {safeRom ? <Text style={{ fontSize: 12.5, color: C.skyDark, marginTop: 4, textAlign: 'center' }}>{safeRom}</Text> : null}
        {fullAudio ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12 }}>
            <SpeakerBtn size={42} onPress={() => sayKorean(fullAudio, { zone })} />
            <SpeakerBtn size={42} slow onPress={() => sayKorean(fullAudio, { zone, rate: 0.65 })} />
          </View>
        ) : null}
      </Card>

      <View
        style={{
          minHeight: 68, borderBottomWidth: 2, borderColor: C.line,
          flexDirection: 'row', flexWrap: 'wrap', paddingBottom: 8, marginBottom: 16,
        }}
      >
        {chosen.map((idx, pos) => (
          <Block key={`${idx}-${pos}`} text={tokens[idx]} filled onPress={locked ? undefined : () => setChosen(chosen.filter((_, p) => p !== pos))} />
        ))}
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' }}>
        {tokens.map((t, idx) => (
          <Block
            key={`${t}-${idx}`}
            text={t}
            used={chosen.includes(idx)}
            onPress={locked ? undefined : () => { setChosen([...chosen, idx]); sayKorean(t); }}
          />
        ))}
      </View>

      <View style={{ flex: 1, minHeight: 16 }} />
      {!locked ? (
        <CTA
          label={nl === 'id' ? 'Periksa' : 'Check'}
          arrow={false}
          disabled={chosen.length !== answer.length}
          onPress={() => {
            const ok = chosen.map((i) => tokens[i]).join(' ') === answer.join(' ');
            if (ok && fullAudio) sayKorean(fullAudio, { zone });
            onSubmit(ok);
          }}
        />
      ) : null}
    </View>
  );
}

/* ---------- 5+1 Chapter Lesson Screen (10-Word Progressive Arc + 10 Exercise Types) ---------- */
type StepItem =
  | { k: 'flash'; w: Word; packLabel?: string }
  | { k: 'wordQ'; w: Word; opts: Word[]; ans: number }
  | { k: 'reverseQ'; w: Word; opts: Word[]; ans: number }
  | { k: 'listenQ'; w: Word; opts: Word[]; ans: number }
  | { k: 'listenMeaningQ'; audio: string; rom: string; answerText: G; opts: G[]; ans: number; wordId?: string }
  | { k: 'trueFalseQ'; ko: string; rom: string; audio: string; shownMeaning: G; realMeaning: G; isTrue: boolean; wordId?: string }
  | { k: 'contextFillQ'; sentence: string; m: G; opts: string[]; ans: number; answer: string; audio: string; wordId?: string }
  | { k: 'match'; words: Word[] }
  | { k: 'dialogue' }
  | { k: 'dialogueReplyQ'; partner: DialogueLine; opts: string[]; ans: number; answerKo: string; answerM: G }
  | { k: 'fill' }
  | { k: 'grammar' }
  | { k: 'build'; item: BuildItem; noRom?: boolean; badge?: G }
  | { k: 'roleplay'; partner: DialogueLine; reply: DialogueLine }
  | { k: 'speak'; idx: number };

/** Turns an actual Panda/Tiger dialogue sentence into a clean 3–6 block SentenceBuilder item. */
function buildFromDialogueLine(line: DialogueLine, ch: Chapter): BuildItem | null {
  const rawTokens = line.ko.trim().split(/\s+/).filter(Boolean);
  if (rawTokens.length < 2) return null;
  let answer = rawTokens;
  if (rawTokens.length > 6) {
    // Group adjacent short words so the block tray stays 4–6 clean, fun chunks
    const grouped: string[] = [];
    for (let k = 0; k < rawTokens.length; k += 2) {
      grouped.push(rawTokens[k + 1] ? `${rawTokens[k]} ${rawTokens[k + 1]}` : rawTokens[k]);
    }
    answer = grouped;
  }
  const inLine = new Set(answer);
  const extras = shuffle(ch.words.map((w) => w.ko).filter((ko) => !inLine.has(ko) && !line.ko.includes(ko))).slice(0, 2);
  return {
    prompt: line.m,
    answer,
    extras,
    rom: line.rom,
  };
}

function normKey(s: string): string {
  return s.replace(/[.,?!~\s]+/g, '').trim();
}

function buildFromExample(w: Word, ch: Chapter): BuildItem | null {
  if (!w.ex?.ko) return null;
  const rawTokens = w.ex.ko.trim().split(/\s+/).filter(Boolean);
  if (rawTokens.length < 2) return null;
  let answer = rawTokens;
  if (rawTokens.length > 6) {
    const grouped: string[] = [];
    for (let k = 0; k < rawTokens.length; k += 2) {
      grouped.push(rawTokens[k + 1] ? `${rawTokens[k]} ${rawTokens[k + 1]}` : rawTokens[k]);
    }
    answer = grouped;
  }
  const inLine = new Set(answer);
  const extras = shuffle(ch.words.map((x) => x.ko).filter((ko) => !inLine.has(ko) && !w.ex!.ko.includes(ko))).slice(0, 2);
  return { prompt: w.ex.m, answer, extras, rom: w.ex.rom };
}

function buildStepItems(ch: Chapter, step: number): StepItem[] {
  const ws = ch.words;
  const setA = ws.slice(0, Math.min(5, ws.length));
  const setB = ws.length > 5 ? ws.slice(5, 10) : ws.slice(0, Math.min(5, ws.length));
  const fillFullNorm = normKey(ch.fill.sentence.replace('___', ch.fill.answer));

  const makeWordQ = (w: Word, kind: 'wordQ' | 'listenQ' | 'reverseQ'): StepItem => {
    const others = shuffle(ws.filter((x) => x.ko !== w.ko)).slice(0, 3);
    const sh = shuffleOptions([w, ...others], 0);
    return { k: kind, w, opts: sh.options, ans: sh.answer };
  };

  const makeListenMeaningQ = (w: Word, preferSentence = true): StepItem => {
    const useEx = preferSentence && Boolean(w.ex?.ko);
    const answerText = useEx ? w.ex!.m : w.m;
    const poolDistractors = shuffle(ws.filter((x) => x.ko !== w.ko))
      .slice(0, 3)
      .map((x) => (useEx && x.ex ? x.ex.m : x.m));
    const sh = shuffleOptions([answerText, ...poolDistractors], 0);
    return {
      k: 'listenMeaningQ',
      audio: useEx ? w.ex!.ko : w.ko,
      rom: useEx ? w.ex!.rom : w.rom,
      answerText,
      opts: sh.options,
      ans: sh.answer,
      wordId: w.id,
    };
  };

  const makeTrueFalseQ = (w: Word, wantTrue: boolean): StepItem => {
    const other = shuffle(ws.filter((x) => x.ko !== w.ko))[0] ?? w;
    const useEx = Boolean(w.ex?.ko) && wantTrue;
    return {
      k: 'trueFalseQ',
      ko: useEx ? w.ex!.ko : w.ko,
      rom: useEx ? w.ex!.rom : w.rom,
      audio: useEx ? w.ex!.ko : w.ko,
      shownMeaning: wantTrue ? (useEx ? w.ex!.m : w.m) : other.m,
      realMeaning: useEx ? w.ex!.m : w.m,
      isTrue: wantTrue,
      wordId: w.id,
    };
  };

  const makeContextFillQ = (candidates: Word[], usedNorms: Set<string>): StepItem | null => {
    for (const w of candidates) {
      const clean = w.ko.replace(/[?.!~]+$/g, '');
      if (w.ex?.ko && clean.length >= 1 && w.ex.ko.includes(clean)) {
        const sNorm = normKey(w.ex.ko);
        if (usedNorms.has(sNorm) || sNorm === fillFullNorm) continue;
        usedNorms.add(sNorm);
        const blanked = w.ex.ko.replace(clean, '___');
        const dist = shuffle(ws.filter((x) => x.ko !== w.ko).map((x) => x.ko.replace(/[?.!~]+$/g, ''))).slice(0, 3);
        const sh = shuffleOptions([clean, ...dist], 0);
        return {
          k: 'contextFillQ',
          sentence: blanked,
          m: w.ex.m,
          opts: sh.options,
          ans: sh.answer,
          answer: clean,
          audio: w.ex.ko,
          wordId: w.id,
        };
      }
    }
    return null;
  };

  const makeDialogueReplyQ = (): StepItem | null => {
    const lines = ch.dialogue;
    if (lines.length < 2) return null;
    const partner = lines[0];
    const reply = lines[1];
    const distractorPool: string[] = [];
    for (const d of lines.slice(2)) if (d.ko !== reply.ko && d.ko !== partner.ko) distractorPool.push(d.ko);
    if (ch.grammar.example.ko !== reply.ko && ch.grammar.example.ko !== partner.ko) distractorPool.push(ch.grammar.example.ko);
    for (const w of ws) {
      if (w.ex?.ko && w.ex.ko !== reply.ko && w.ex.ko !== partner.ko && !distractorPool.includes(w.ex.ko)) {
        distractorPool.push(w.ex.ko);
      }
    }
    const dist = shuffle(distractorPool).slice(0, 3);
    if (dist.length < 2) return null;
    const sh = shuffleOptions([reply.ko, ...dist], 0);
    return {
      k: 'dialogueReplyQ',
      partner,
      opts: sh.options,
      ans: sh.answer,
      answerKo: reply.ko,
      answerM: reply.m,
    };
  };

  const dlgBuilds = ch.dialogue
    .map((line) => buildFromDialogueLine(line, ch))
    .filter((b): b is BuildItem => b !== null);

  switch (step) {
    case 0: { // Step 1: Word Pack 1 (Words 1–5) + Randomized, Strictly Non-Repeating Multi-Format Checks + Match
      const qOrder = shuffle(setA);
      const q1 = qOrder[0] ? makeWordQ(qOrder[0], 'wordQ') : null;
      const q2 = qOrder[1] ? makeWordQ(qOrder[1], 'reverseQ') : null;
      const q3 = qOrder[2] ? makeTrueFalseQ(qOrder[2], Math.random() < 0.5) : null;
      const q4 = qOrder[3] ? makeWordQ(qOrder[3], 'listenQ') : null;
      const out: StepItem[] = [
        { k: 'flash', w: setA[0], packLabel: 'PACK 1 · 1/5' },
        { k: 'flash', w: setA[1] ?? setA[0], packLabel: 'PACK 1 · 2/5' },
        { k: 'flash', w: setA[2] ?? setA[0], packLabel: 'PACK 1 · 3/5' },
      ];
      if (q1) out.push(q1);
      if (q2) out.push(q2);
      if (setA[3]) out.push({ k: 'flash', w: setA[3], packLabel: 'PACK 1 · 4/5' });
      if (setA[4]) out.push({ k: 'flash', w: setA[4], packLabel: 'PACK 1 · 5/5' });
      if (q3) out.push(q3);
      if (q4) out.push(q4);
      out.push({ k: 'match', words: shuffle(setA).slice(0, 4) });
      return out;
    }

    case 1: { // Step 2: Word Pack 2 (NEW Words 6–10) + Strictly Non-Repeating Listening / O-X / Context Fill / Match
      const usedNorms = new Set<string>();
      const qOrder = shuffle(setB);
      const q1 = qOrder[0] ? makeWordQ(qOrder[0], 'listenQ') : null;
      const q2 = qOrder[1] ? makeTrueFalseQ(qOrder[1], false) : null;
      const q3 = makeContextFillQ(qOrder.slice(2), usedNorms) ?? (qOrder[2] ? makeWordQ(qOrder[2], 'reverseQ') : null);
      const q4 = qOrder[3] ? makeListenMeaningQ(qOrder[3]) : null;
      const out: StepItem[] = [
        { k: 'flash', w: setB[0], packLabel: 'PACK 2 · 1/5' },
        { k: 'flash', w: setB[1] ?? setB[0], packLabel: 'PACK 2 · 2/5' },
        { k: 'flash', w: setB[2] ?? setB[0], packLabel: 'PACK 2 · 3/5' },
      ];
      if (q1) out.push(q1);
      if (q2) out.push(q2);
      if (setB[3]) out.push({ k: 'flash', w: setB[3], packLabel: 'PACK 2 · 4/5' });
      if (setB[4]) out.push({ k: 'flash', w: setB[4], packLabel: 'PACK 2 · 5/5' });
      if (q3) out.push(q3);
      if (q4) out.push(q4);
      out.push({ k: 'match', words: shuffle(setB).slice(0, 4) });
      return out;
    }

    case 2: { // Step 3: Quiz Arcade (All 10 Words Combined — 100% Unique Randomized Mix!)
      const usedNorms = new Set<string>([fillFullNorm]);
      const pool = shuffle(ws.filter((w) => normKey(w.ko) !== normKey(ch.fill.answer)));
      const arcade: StepItem[] = [{ k: 'fill' }];
      if (pool[0]) arcade.push(makeTrueFalseQ(pool[0], true));
      if (pool[1]) arcade.push(makeListenMeaningQ(pool[1]));
      const ctx = makeContextFillQ(pool.slice(2), usedNorms);
      if (ctx) arcade.push(ctx);
      else if (pool[2]) arcade.push(makeWordQ(pool[2], 'wordQ'));
      if (pool[3]) arcade.push(makeWordQ(pool[3], 'reverseQ'));
      if (pool[4]) arcade.push(makeTrueFalseQ(pool[4], false));
      const matchWords = shuffle(pool.slice(5, 9).length >= 4 ? pool.slice(5, 9) : ws).slice(0, 4);
      return [{ k: 'grammar' }, ...shuffle(arcade), { k: 'match', words: matchWords }];
    }

    case 3: { // Step 4: Panda & Tiger Dialogue + Reply Quiz + Strictly Deduplicated Sentence Builders!
      const items: StepItem[] = [{ k: 'dialogue' }];
      const replyQ = makeDialogueReplyQ();
      if (replyQ) items.push(replyQ);

      const seenBuilds = new Set<string>();
      const pushBuild = (b: BuildItem | null | undefined, badge?: G): boolean => {
        if (!b) return false;
        const key = normKey(b.answer.join(' '));
        if (!key || seenBuilds.has(key)) return false;
        seenBuilds.add(key);
        items.push({ k: 'build', item: b, badge });
        return true;
      };

      const buildCandidates: { b: BuildItem; badge?: G }[] = [];
      if (dlgBuilds[0]) buildCandidates.push({ b: dlgBuilds[0], badge: { id: 'Susun kalimat dari dialog tadi!', en: 'Build the dialogue line you just heard!' } });
      if (dlgBuilds[1]) buildCandidates.push({ b: dlgBuilds[1], badge: { id: 'Susun balasan dialog tadi!', en: 'Build the reply from the dialogue!' } });
      for (const cb of ch.builds) buildCandidates.push({ b: cb });
      for (const w of shuffle(ws)) {
        const eb = buildFromExample(w, ch);
        if (eb) buildCandidates.push({ b: eb, badge: { id: 'Susun kalimat contoh baru!', en: 'Build a new example sentence!' } });
      }

      let addedBuilds = 0;
      for (const cand of buildCandidates) {
        if (addedBuilds >= 3) break;
        if (pushBuild(cand.b, cand.badge)) addedBuilds++;
      }
      return items;
    }

    case 4: { // Step 5: Live Roleplay Speaking + Deduplicated Listen-Build + Unique Shadowing / Listening!
      const items: StepItem[] = [];
      const usedSentences = new Set<string>();

      if (ch.dialogue.length >= 2) {
        items.push({ k: 'roleplay', partner: ch.dialogue[0], reply: ch.dialogue[1] });
        usedSentences.add(normKey(ch.dialogue[0].ko));
        usedSentences.add(normKey(ch.dialogue[1].ko));
      }

      // Pick a listen-only build that does NOT repeat any roleplay sentence
      const buildCandidate =
        ch.builds.find((b) => !usedSentences.has(normKey(b.answer.join(' ')))) ??
        shuffle(ws).map((w) => buildFromExample(w, ch)).find((b): b is BuildItem => !!b && !usedSentences.has(normKey(b.answer.join(' ')))) ??
        ch.builds[1] ??
        ch.builds[0];
      if (buildCandidate) {
        usedSentences.add(normKey(buildCandidate.answer.join(' ')));
        items.push({
          k: 'build',
          item: buildCandidate,
          noRom: true,
          badge: { id: '🎧 Dengarkan lalu susun kalimat!', en: '🎧 Listen & build the sentence!' },
        });
      }

      if (ch.dialogue.length >= 4 && !usedSentences.has(normKey(ch.dialogue[3].ko))) {
        items.push({ k: 'roleplay', partner: ch.dialogue[2], reply: ch.dialogue[3] });
        usedSentences.add(normKey(ch.dialogue[2].ko));
        usedSentences.add(normKey(ch.dialogue[3].ko));
      }

      // Add a shadowing prompt ONLY if it is distinct from already-practiced sentences; otherwise add a fun listening check
      const freshSpeakIdx = ch.speaks.findIndex((sp) => !usedSentences.has(normKey(sp.ko)));
      if (freshSpeakIdx >= 0) {
        usedSentences.add(normKey(ch.speaks[freshSpeakIdx].ko));
        items.push({ k: 'speak', idx: freshSpeakIdx });
      } else {
        const freshWord = shuffle(ws).find((w) => !usedSentences.has(normKey(w.ex?.ko ?? w.ko)));
        if (freshWord) items.push(makeListenMeaningQ(freshWord));
      }

      return items;
    }

    default: { // Step 6: Chapter Boss Test ★ (10 Distinct Targets & Formats — Strictly Zero Duplicates!)
      const usedNorms = new Set<string>([fillFullNorm]);
      const bossPool = shuffle(ws.filter((w) => normKey(w.ko) !== normKey(ch.fill.answer)));
      const boss: StepItem[] = [{ k: 'fill' }];

      if (bossPool[0]) boss.push(makeWordQ(bossPool[0], 'wordQ'));
      if (bossPool[1]) boss.push(makeWordQ(bossPool[1], 'reverseQ'));
      if (bossPool[2]) boss.push(makeWordQ(bossPool[2], 'listenQ'));
      if (bossPool[3]) boss.push(makeListenMeaningQ(bossPool[3]));
      if (bossPool[4]) boss.push(makeTrueFalseQ(bossPool[4], true));
      if (bossPool[5]) boss.push(makeTrueFalseQ(bossPool[5], false));

      const ctx = makeContextFillQ(bossPool.slice(6), usedNorms);
      if (ctx) boss.push(ctx);
      else if (bossPool[6]) boss.push(makeWordQ(bossPool[6], 'reverseQ'));

      const replyQ = makeDialogueReplyQ();
      if (replyQ) boss.push(replyQ);
      else if (bossPool[7]) boss.push(makeWordQ(bossPool[7], 'listenQ'));

      const bossBuild =
        dlgBuilds.find((b) => !usedNorms.has(normKey(b.answer.join(' ')))) ??
        ch.builds.find((b) => !usedNorms.has(normKey(b.answer.join(' ')))) ??
        ch.builds[0];
      if (bossBuild) {
        boss.push({
          k: 'build',
          item: bossBuild,
          noRom: true,
          badge: { id: 'Tantangan Akhir · Susun Kalimat!', en: 'Boss Challenge · Build the Sentence!' },
        });
      }
      return shuffle(boss);
    }
  }
}

export function LessonScreen({ track, chapter, step, session }: { track: Track; chapter: number; step: number; session?: number }) {
  // Hangul Chapters 1 & 2 remain completely untouched
  const hangulItems = useMemo(() => getHangulStepItems(chapter, step), [chapter, step]);
  if (hangulItems) {
    return <HangulChapterPlayer track={track} chapter={chapter} step={step} items={hangulItems} />;
  }
  // Chapters 3–150: Upgraded 6-Node Multi-Session Zero-Duplication Quiz Engine
  if (chapter >= 3) {
    return <NodeLessonPlayer track={track} chapter={chapter} nodeIndex={step} session={session} />;
  }
  return <StandardLessonScreen track={track} chapter={chapter} step={step} />;
}

/**
 * Cumulative 20-Question Gate Exam for Chapters 3–150 (Step 6 · Chapter Test ★).
 * - Draws strictly from words & sentences in Chapters 3..`chapter` (NEVER Hangul Ch.1–2!).
 * - Prioritizes words the learner missed most often + cumulative random review of all prior chapters.
 * - Pass rule: 20 questions, 4 or more wrong (`wrong >= 4`) = FAIL (next chapter stays locked).
 * - Retake generates a brand-new randomized 20-question set avoiding the previous attempt's questions.
 */
function CumulativeChapterTestScreen({ track, chapter }: { track: Track; chapter: number }) {
  const { s, addXp, completeStep, recordMissed, recordChapterGate, saveChapterTestSigs, setTrackChapter } = useStore();
  const nav = useNav();
  const { height } = useScreenSize();
  const nl = s.nl;

  const gateKey = `${track}:${chapter}`;
  const prevGateKey = `${track}:${Math.max(3, chapter - 1)}`;
  const curGate = s.chapterGates[gateKey];
  const boostedFromPrev = chapter > 3 ? (s.chapterGates[prevGateKey]?.boostedWordIds ?? []) : [];

  const prevSigsRef = useRef<Set<string>>(new Set(s.chapterTestPrevSigs[gateKey] ?? []));
  const [attempt, setAttempt] = useState(1);
  const [questions, setQuestions] = useState<QuizQuestion[]>(() =>
    buildCumulativeChapterTest(
      track,
      chapter,
      nl,
      s.missedWords,
      s.wordMissCounts,
      prevSigsRef.current,
      boostedFromPrev,
    ),
  );
  const [i, setI] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [missedQs, setMissedQs] = useState<QuizQuestion[]>([]);
  const [doneState, setDoneState] = useState<'active' | 'passed' | 'conditional' | 'failed' | 'rescue'>('active');
  const [rescueQs, setRescueQs] = useState<QuizQuestion[]>([]);
  const [rescueIdx, setRescueIdx] = useState(0);
  const [rescuePicked, setRescuePicked] = useState<number | null>(null);

  const q = doneState === 'rescue' ? rescueQs[rescueIdx] : questions[i];
  const livesLeft = Math.max(0, CHAPTER_TEST_MAX_WRONG + 1 - wrong);
  const scopeStart = chapter <= 10 ? Math.max(3, chapter - 2) : 3;

  const preloadItems = useMemo<PreloadAudioItem[]>(
    () =>
      questions.map((item) => ({
        id: item.id,
        text: item.audio ?? '',
        zone: (item.audio?.length ?? 0) >= 4 ? 'natural' : 'precise',
      })),
    [questions],
  );
  useAudioPreloader(preloadItems, i, {
    enabled: doneState === 'active',
    dataSaver: s.dataSaver,
    lookahead: 1,
  });

  useEffect(() => { preloadSfx(); }, []);
  useEffect(() => {
    stopAllSpeech();
    if ((doneState !== 'active' && doneState !== 'rescue') || !q) return;
    if (q.audio && (q.kind === 'listen' || q.kind === 'ox')) {
      sayKorean(q.audio, { zone: q.audio.length >= 4 ? 'natural' : 'precise' });
    }
  }, [i, rescueIdx, q, doneState]);

  const choose = (optIdx: number) => {
    if (!q) return;
    if (doneState === 'rescue') {
      if (rescuePicked !== null) return;
      setRescuePicked(optIdx);
      const isRight = optIdx === q.answer;
      playSfx(isRight ? 'correct' : 'wrong', s.sound);
      return;
    }
    if (picked !== null || doneState !== 'active') return;
    setPicked(optIdx);
    const isRight = optIdx === q.answer;
    playSfx(isRight ? 'correct' : 'wrong', s.sound);
    if (q.wordId) recordMissed(q.wordId, !isRight);
    if (!isRight) {
      setWrong((w) => w + 1);
      setMissedQs((prev) => [...prev, q]);
    }
  };

  const next = () => {
    stopAllSpeech();
    if (doneState === 'rescue') {
      const curRescue = rescueQs[rescueIdx];
      const ok = curRescue && rescuePicked === curRescue.answer;
      if (!ok) {
        playSfx('fail', s.sound);
        setRescuePicked(null);
        setDoneState('failed');
        return;
      }
      if (rescueIdx + 1 < rescueQs.length) {
        setRescuePicked(null);
        setRescueIdx((k) => k + 1);
        return;
      }
      // Passed all 3 targeted mini-drill questions => Conditional Soft-Pass!
      // Keep missed words weighted extra (x2) so they return in the next chapter's test.
      const boostedIds = Array.from(new Set(missedQs.map((mq) => mq.wordId).filter(Boolean) as string[])).slice(0, 6);
      for (const wid of boostedIds) {
        recordMissed(wid, true);
      }
      recordChapterGate(track, chapter, {
        passed: true,
        provisional: true,
        boostedWordIds: boostedIds,
      });
      completeStep(track, chapter, 5);
      addXp(45);
      playSfx('complete', s.sound);
      setDoneState('conditional');
      return;
    }

    // 4 or more wrong => fail & offer 60s targeted mini-drill (once per chapter) or fresh 20-Q retake
    if (wrong > CHAPTER_TEST_MAX_WRONG) {
      const sigs = questions.map((item) => item.sig).filter(Boolean) as string[];
      saveChapterTestSigs(track, chapter, sigs);
      const evalRes = evaluateChapterTest({
        chapterId: chapter,
        wrongCount: wrong,
        wrongWordIds: missedQs.map((mq) => mq.wordId).filter(Boolean) as string[],
        rescueUsedCount: curGate?.rescueUsedCount ?? 0,
      });
      recordChapterGate(track, chapter, {
        passed: false,
        provisional: false,
        boostedWordIds: evalRes.boostedWordIds,
      });
      playSfx('fail', s.sound);
      setDoneState('failed');
      return;
    }
    if (i + 1 < questions.length) {
      setPicked(null);
      setI(i + 1);
      return;
    }
    // Finished all 20 questions with 0..3 wrong => PASS and unlock next chapter!
    const sigs = questions.map((item) => item.sig).filter(Boolean) as string[];
    saveChapterTestSigs(track, chapter, sigs);
    recordChapterGate(track, chapter, {
      passed: true,
      provisional: false,
      boostedWordIds: [],
    });
    completeStep(track, chapter, 5);
    addXp(60);
    playSfx(wrong === 0 ? 'perfect' : 'complete', s.sound);
    setDoneState('passed');
  };

  const startRescueDrill = () => {
    stopAllSpeech();
    const drill = shuffle(missedQs).slice(0, 3).map((mq, idx) => {
      if (mq.kind === 'ox') return { ...mq, id: `rescue-${idx}` };
      const sh = shuffleOptions(mq.options, mq.answer);
      return { ...mq, id: `rescue-${idx}`, options: sh.options, answer: sh.answer };
    });
    if (!drill.length) return;
    recordChapterGate(track, chapter, {
      rescueUsedCount: (curGate?.rescueUsedCount ?? 0) + 1,
    });
    setRescueQs(drill);
    setRescueIdx(0);
    setRescuePicked(null);
    setDoneState('rescue');
  };

  const retakeFresh = () => {
    stopAllSpeech();
    const seen = new Set<string>(s.chapterTestPrevSigs[gateKey] ?? []);
    for (const item of questions) {
      if (item.sig) seen.add(item.sig);
    }
    prevSigsRef.current = seen;
    saveChapterTestSigs(track, chapter, Array.from(seen).slice(-20));
    const nextPaper = buildCumulativeChapterTest(
      track,
      chapter,
      nl,
      s.missedWords,
      s.wordMissCounts,
      seen,
      boostedFromPrev,
    );
    setQuestions(nextPaper);
    setI(0);
    setWrong(0);
    setPicked(null);
    setMissedQs([]);
    setAttempt((a) => a + 1);
    setDoneState('active');
  };

  if (doneState === 'passed' || doneState === 'conditional' || doneState === 'failed') {
    const passed = doneState === 'passed' || doneState === 'conditional';
    const isConditional = doneState === 'conditional';
    const answeredCount = doneState === 'passed' ? questions.length : i + 1;
    const correctCount = Math.max(0, answeredCount - wrong);
    const acc = Math.round((correctCount / Math.max(1, questions.length)) * 100);
    const nextCh = Math.min(150, chapter + 1);

    // Mistake Cause Diagnosis (Listening vs Context/Grammar vs Vocabulary)
    const causeCounts = { listen: 0, fill: 0, vocab: 0 };
    for (const mq of missedQs) {
      if (mq.kind === 'listen') causeCounts.listen++;
      else if (mq.kind === 'fill') causeCounts.fill++;
      else causeCounts.vocab++;
    }
    const topCause =
      causeCounts.listen >= causeCounts.fill && causeCounts.listen >= causeCounts.vocab
        ? { id: '🎧 Fokus: Pendengaran & Pelafalan', en: '🎧 Focus: Listening & Pronunciation', count: causeCounts.listen }
        : causeCounts.fill >= causeCounts.vocab
          ? { id: '📝 Fokus: Konteks & Tata Bahasa', en: '📝 Focus: Context & Particles', count: causeCounts.fill }
          : { id: '📖 Fokus: Makna Kosakata', en: '📖 Focus: Vocabulary Meaning', count: causeCounts.vocab };

    const rescueEval = evaluateChapterTest({
      chapterId: chapter,
      wrongCount: wrong,
      wrongWordIds: missedQs.map((mq) => mq.wordId).filter(Boolean) as string[],
      rescueUsedCount: curGate?.rescueUsedCount ?? 0,
    });
    const canOfferRescue = rescueEval.canRescue;

    return (
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        {passed ? (
          <FullMascot k="tiger_done" maxH={height * 0.38} />
        ) : (
          <View style={{ alignItems: 'center', paddingTop: 46 }}>
            <Mascot k="tiger_study" width={155} />
          </View>
        )}
        <View style={{ paddingHorizontal: 24, marginTop: 10 }}>
          <Text style={{ fontSize: 26, fontWeight: '900', color: passed ? C.skyDark : C.heart, textAlign: 'center' }}>
            {isConditional
              ? (nl === 'id' ? `Lulus Bersyarat · Bab ${chapter}!` : `Conditional Pass · Ch. ${chapter}!`)
              : passed
                ? (nl === 'id' ? `Lulus Ujian Bab ${chapter}!` : `Chapter ${chapter} Passed!`)
                : (nl === 'id' ? 'Belum Lulus · 60 Detik Latihan!' : 'Not Passed · 60s Target Drill!')}
          </Text>
          <Text style={{ fontSize: 14, color: C.sub, textAlign: 'center', marginTop: 6, lineHeight: 20 }}>
            {isConditional
              ? (nl === 'id'
                  ? `Hebat! Kamu menaklukkan 3 soal latihan fokus. Bab ${nextCh} terbuka, dan kata lemah tadi akan muncul lagi di ujian berikutnya!`
                  : `Nice save! You aced the 3-question recovery drill. Ch. ${nextCh} is unlocked, and those weak words will return on your next test!`)
              : passed
                ? (nl === 'id'
                    ? `Bab ${nextCh} sekarang sudah terbuka! Kamu menguasai materi Bab ${scopeStart}–${chapter}.`
                    : `Chapter ${nextCh} is now unlocked! You mastered cumulative material from Ch. ${scopeStart}–${chapter}.`)
                : (nl === 'id'
                    ? `Salah ${wrong} soal (4+ salah belum membuka Bab ${nextCh}). Selesaikan 3 soal kilat dari kesalahanmu untuk Lulus Bersyarat, atau ulangi 20 soal acak baru!`
                    : `Missed ${wrong} questions (4+ wrong blocks Ch. ${nextCh}). Ace a 60s 3-question mini drill on your mistakes for a Conditional Pass, or retake a brand-new random 20-Q exam!`)}
          </Text>

          {!passed && missedQs.length > 0 ? (
            <Card style={{ marginTop: 14, padding: 12, backgroundColor: '#FFFBEB', borderWidth: 1, borderColor: '#FDE68A' }}>
              <Text style={{ fontSize: 12.5, fontWeight: '800', color: '#92400E', textAlign: 'center' }}>
                {topCause[nl]} ({topCause.count} {nl === 'id' ? 'salah' : 'missed'})
              </Text>
            </Card>
          ) : null}

          <View style={{ flexDirection: 'row', gap: 12, marginTop: 14 }}>
            <Card style={{ flex: 1, padding: 13, alignItems: 'center' }}>
              <Text style={{ fontSize: 23, fontWeight: '900', color: passed ? C.green : C.heart }}>
                {correctCount}/{CHAPTER_TEST_SIZE}
              </Text>
              <Text style={{ fontSize: 11.5, color: C.sub, marginTop: 2 }}>
                {nl === 'id' ? `Salah ${wrong} (maks. 3)` : `${wrong} wrong (max 3)`}
              </Text>
            </Card>
            <Card style={{ flex: 1, padding: 13, alignItems: 'center' }}>
              <Text style={{ fontSize: 23, fontWeight: '900', color: C.skyDark }}>
                {passed ? (isConditional ? '+45 XP' : '+60 XP') : `${acc}%`}
              </Text>
              <Text style={{ fontSize: 11.5, color: C.sub, marginTop: 2 }}>
                {passed ? (nl === 'id' ? `Akurasi ${acc}%` : `${acc}% Accuracy`) : (nl === 'id' ? `Percobaan #${attempt}` : `Attempt #${attempt}`)}
              </Text>
            </Card>
          </View>
        </View>

        <View style={{ flex: 1 }} />
        <View style={{ padding: 22, gap: 10 }}>
          {passed ? (
            <>
              {chapter < 150 ? (
                <CTA
                  label={nl === 'id' ? `Lanjut ke Bab ${nextCh}` : `Continue to Chapter ${nextCh}`}
                  onPress={() => {
                    setTrackChapter(track, nextCh);
                    nav.reset({ name: 'tabs', tab: 'learn' });
                  }}
                />
              ) : null}
              <Pressable
                onPress={() => nav.reset({ name: 'tabs', tab: 'learn' })}
                style={{ alignItems: 'center', paddingVertical: 8 }}
              >
                <Text style={{ color: C.skyDark, fontWeight: '800', fontSize: 14.5 }}>
                  {nl === 'id' ? 'Kembali ke Beranda' : 'Back to Home'}
                </Text>
              </Pressable>
            </>
          ) : (
            <>
              {canOfferRescue ? (
                <CTA
                  label={nl === 'id' ? '⚡ Latihan Kilat 3 Soal (Lulus Bersyarat)' : '⚡ 60s Mini Drill (3 Qs → Conditional Pass)'}
                  icon="flash"
                  onPress={startRescueDrill}
                />
              ) : null}
              <Pressable
                onPress={retakeFresh}
                style={{
                  paddingVertical: 14,
                  borderRadius: 16,
                  backgroundColor: canOfferRescue ? '#fff' : C.skyDark,
                  borderWidth: 1.5,
                  borderColor: C.skyDark,
                  alignItems: 'center',
                }}
              >
                <Text style={{ color: canOfferRescue ? C.skyDark : '#fff', fontWeight: '800', fontSize: 15 }}>
                  ↻ {nl === 'id' ? 'Ulangi Ujian (20 Soal Acak Baru)' : 'Retake Exam (New Random 20 Qs)'}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => nav.reset({ name: 'tabs', tab: 'learn' })}
                style={{ alignItems: 'center', paddingVertical: 8 }}
              >
                <Text style={{ color: C.sub, fontWeight: '700', fontSize: 14 }}>
                  {nl === 'id' ? 'Pelajari Ulang Bab Ini' : 'Review This Chapter First'}
                </Text>
              </Pressable>
            </>
          )}
        </View>
      </View>
    );
  }

  if (!q) return null;
  const activePicked = doneState === 'rescue' ? rescuePicked : picked;
  const isRight = activePicked === q.answer;
  const feedbackAnswer =
    q.kind === 'ox' && q.realMeaning
      ? `${q.ko} = ${q.realMeaning[nl]}`
      : q.options[q.answer]?.title ?? '';

  return (
    <Screen>
      <View style={{ paddingHorizontal: 18, paddingTop: 10 }}>
        <Text style={{ textAlign: 'center', color: doneState === 'rescue' ? '#B45309' : C.skyDark, fontSize: 13, fontWeight: '800' }}>
          {doneState === 'rescue'
            ? (nl === 'id' ? `⚡ Latihan Kilat Pemulihan · 3/3 untuk Lulus Bersyarat` : `⚡ 60s Target Mini Drill · 3/3 for Conditional Pass`)
            : (nl === 'id'
                ? `Ujian Bab ${chapter} ★ · Akumulasi Bab ${scopeStart}–${chapter}`
                : `Ch. ${chapter} Test ★ · Cumulative Ch. ${scopeStart}–${chapter}`)}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
          <RoundIcon name="close" size={34} onPress={() => nav.reset({ name: 'tabs', tab: 'learn' })} />
          <Progress
            value={
              doneState === 'rescue'
                ? (rescueIdx + (rescuePicked !== null ? 1 : 0)) / Math.max(1, rescueQs.length)
                : (i + (picked !== null ? 1 : 0)) / questions.length
            }
            style={{ flex: 1, marginHorizontal: 12 }}
          />
          {doneState === 'rescue' ? (
            <Text style={{ fontWeight: '900', color: '#B45309', fontSize: 12.5 }}>
              ⚡ {rescueIdx + 1}/{rescueQs.length}
            </Text>
          ) : (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={{ fontWeight: '900', color: wrong >= CHAPTER_TEST_MAX_WRONG ? C.heart : C.sub, fontSize: 12.5 }}>
                ✕ {wrong}/{CHAPTER_TEST_MAX_WRONG}
              </Text>
              <Hearts n={livesLeft} />
            </View>
          )}
        </View>
      </View>

      <ScrollView contentContainerStyle={{ flexGrow: 1, padding: 18 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
          <View
            style={{
              backgroundColor: doneState === 'rescue' || q.isWeak ? '#FEF3C7' : C.skySoft,
              borderRadius: 99,
              paddingHorizontal: 10,
              paddingVertical: 4,
            }}
          >
            <Text style={{ fontSize: 11.5, fontWeight: '800', color: doneState === 'rescue' || q.isWeak ? '#B45309' : C.skyDark }}>
              {doneState === 'rescue'
                ? (nl === 'id' ? '⚡ Fokus Kesalahanmu' : '⚡ Targeting Your Mistake')
                : q.isWeak
                  ? (nl === 'id' ? `🔥 Kata Sering Salah · Bab ${q.fromChapter ?? chapter}` : `🔥 Weak Word · Ch. ${q.fromChapter ?? chapter}`)
                  : q.fromChapter && q.fromChapter < chapter
                    ? (nl === 'id' ? `📚 Ulasan Bab ${q.fromChapter}` : `📚 Review · Ch. ${q.fromChapter}`)
                    : (nl === 'id' ? `⭐ Bab ${chapter}` : `⭐ Ch. ${chapter}`)}
            </Text>
          </View>
          <Text style={{ fontSize: 12.5, fontWeight: '800', color: C.sub }}>
            {doneState === 'rescue' ? `${rescueIdx + 1} / ${rescueQs.length}` : `${i + 1} / ${questions.length}`}
          </Text>
        </View>

        <View style={{ alignItems: 'center', marginBottom: -12, zIndex: 3 }}>
          <Mascot k={q.kind === 'listen' ? 'tiger_listen' : 'tiger_peek'} width={196} />
        </View>

        {q.kind === 'ox' ? (
          <View style={{ flex: 1 }}>
            <Card style={{ padding: 20, alignItems: 'center', marginBottom: 16 }}>
              <View style={{ backgroundColor: '#FEF3C7', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4, marginBottom: 8 }}>
                <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#B45309' }}>
                  {nl === 'id' ? '⚡ BENAR / SALAH (O / X)' : '⚡ TRUE / FALSE (O / X)'}
                </Text>
              </View>
              <Text style={{ fontSize: 28, fontWeight: '800', color: C.text, textAlign: 'center' }}>{q.ko}</Text>
              {q.audio ? (
                <View style={{ marginTop: 10 }}>
                  <SpeakerBtn size={40} onPress={() => sayKorean(q.audio!)} />
                </View>
              ) : null}
              <View style={{ width: '100%', height: 1, backgroundColor: C.lineSoft, marginVertical: 14 }} />
              <Text style={{ fontSize: 13, color: C.sub, fontWeight: '600' }}>
                {nl === 'id' ? 'Apakah artinya ini?' : 'Does this mean:'}
              </Text>
              <Text style={{ fontSize: 20, fontWeight: '800', color: C.skyDark, marginTop: 6, textAlign: 'center' }}>
                “{q.shownMeaning?.[nl]}”
              </Text>
            </Card>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              {[
                { idx: 0, icon: 'ellipse-outline' as const, label: nl === 'id' ? 'BENAR (O)' : 'TRUE (O)', accent: C.green },
                { idx: 1, icon: 'close' as const, label: nl === 'id' ? 'SALAH (X)' : 'FALSE (X)', accent: C.heart },
              ].map((btn) => {
                const isAnswer = btn.idx === q.answer;
                const isPicked = activePicked === btn.idx;
                const bg = activePicked === null ? '#fff' : isAnswer ? C.greenBg : isPicked ? '#FFF1F2' : '#fff';
                const border = activePicked === null ? C.line : isAnswer ? C.green : isPicked ? C.heart : C.lineSoft;
                return (
                  <Pressable
                    key={btn.idx}
                    disabled={activePicked !== null}
                    onPress={() => choose(btn.idx)}
                    style={({ pressed }) => ({
                      flex: 1,
                      height: 86,
                      borderRadius: 20,
                      backgroundColor: bg,
                      borderWidth: 2,
                      borderColor: border,
                      alignItems: 'center',
                      justifyContent: 'center',
                      opacity: activePicked !== null && !isAnswer && !isPicked ? 0.45 : pressed ? 0.88 : 1,
                      ...shadow,
                    })}
                  >
                    <Ionicons name={btn.icon} size={30} color={btn.accent} />
                    <Text style={{ fontSize: 14, fontWeight: '900', color: btn.accent, marginTop: 4 }}>{btn.label}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : (
          <>
            <Card style={{ padding: 20, alignItems: 'center', marginBottom: 16, minHeight: 148, justifyContent: 'center' }}>
              <Text style={{ fontSize: 15, fontWeight: '700', color: C.sub, textAlign: 'center' }}>
                {q.kind === 'fill' ? tr('fillBlank', nl) : q.prompt[nl]}
              </Text>
              {q.ko ? (
                <Text style={{ fontSize: q.ko.length > 14 ? 21 : 29, fontWeight: '800', color: C.text, marginTop: 10, textAlign: 'center', lineHeight: 30 }}>
                  {q.ko}
                </Text>
              ) : null}
              {q.kind === 'fill' ? (
                <Text style={{ fontSize: 14, color: C.skyDark, marginTop: 8, textAlign: 'center', fontWeight: '600' }}>
                  {q.prompt[nl]}
                </Text>
              ) : null}
              {q.audio ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 12 }}>
                  <SpeakerBtn size={46} onPress={() => sayKorean(q.audio!, { zone: q.audio!.length >= 4 ? 'natural' : 'precise' })} />
                  {q.kind === 'listen' ? (
                    <SpeakerBtn size={42} slow onPress={() => sayKorean(q.audio!, { rate: 0.65 })} />
                  ) : null}
                </View>
              ) : null}
            </Card>

            {q.options.map((o, idx) => (
              <Option
                key={idx}
                n={idx + 1}
                title={o.title}
                onPress={activePicked === null ? () => choose(idx) : undefined}
                state={activePicked === null ? 'idle' : idx === q.answer ? 'correct' : idx === activePicked ? 'wrong' : 'dim'}
              />
            ))}
          </>
        )}
      </ScrollView>

      {activePicked !== null ? (
        <FeedbackBar
          ok={isRight}
          answer={feedbackAnswer}
          nl={nl}
          onNext={next}
        />
      ) : null}
    </Screen>
  );
}

/** Step-by-step Hangul player for Chapters 1 & 2 (ported from jalankorea-app: pure letters, syllables, <=3-char words, ZERO sentences!). */
function HangulChapterPlayer({
  track, chapter, step, items: rawItems,
}: {
  track: Track; chapter: number; step: number; items: HangulLessonItem[];
}) {
  const { s, addXp, completeStep } = useStore();
  const nav = useNav();
  const nl = s.nl;
  const isExam = step === 5;
  // Randomize Step 6 Boss Test order fresh each run while keeping learning steps 1–5 in logical order
  const items = useMemo(() => (isExam ? shuffle(rawItems) : rawItems), [isExam, rawItems]);
  const [i, setI] = useState(0);
  const [lives, setLives] = useState(5);
  const [correctCount, setCorrectCount] = useState(0);
  const [gradedCount, setGradedCount] = useState(0);
  const [res, setRes] = useState<{ ok: boolean; answer?: string } | null>(null);
  const [picked, setPicked] = useState<number | null>(null);

  const cur = items[i];

  useEffect(() => { preloadSfx(); }, []);
  useEffect(() => {
    stopAllSpeech();
    setRes(null);
    setPicked(null);
    if (!cur) return;
    if (cur.k === 'h_card') sayKorean(cur.say, { zone: 'precise', rate: 0.84 });
    if (cur.k === 'h_hear') sayKorean(cur.say, { zone: 'precise', rate: 0.82 });
  }, [i, cur]);

  const finish = (finalCorrect: number, finalGraded: number, outOfLives = false) => {
    const acc = finalGraded > 0 ? Math.round((finalCorrect / finalGraded) * 100) : 100;
    const passed = !outOfLives && (!isExam || acc >= 70);
    const xp = passed ? (isExam ? 50 : 25) : 10;
    if (passed) {
      completeStep(track, chapter, step);
      addXp(xp);
      playSfx(acc >= 100 ? 'perfect' : 'complete', s.sound);
    } else {
      playSfx('fail', s.sound);
    }
    nav.reset({
      name: 'complete',
      xp,
      acc,
      passed,
      title: passed ? tr('amazing', nl) : tr('tryAgain', nl),
      subtitle: `${TRACK_META[track].name[nl]} · ${nl === 'id' ? `Bab ${chapter}` : `Ch. ${chapter}`} · Step ${step + 1}/6`,
    });
  };

  const grade = (ok: boolean, answer?: string) => {
    if (res) return;
    playSfx(ok ? 'correct' : 'wrong', s.sound);
    const nc = correctCount + (ok ? 1 : 0);
    const ng = gradedCount + 1;
    setCorrectCount(nc);
    setGradedCount(ng);
    setRes({ ok, answer });
    if (!ok) {
      const nlives = lives - 1;
      setLives(nlives);
      if (nlives <= 0) setTimeout(() => finish(nc, ng, true), 900);
    }
  };

  const advance = () => {
    if (i + 1 >= items.length) finish(correctCount, gradedCount);
    else setI(i + 1);
  };

  const hearOpts = useMemo(
    () => (cur && cur.k === 'h_hear' ? shuffleOptions(cur.opts, cur.ans) : { options: [], answer: 0 }),
    [cur],
  );

  if (!cur) return null;

  return (
    <Screen>
      <View style={{ paddingHorizontal: 18, paddingTop: 10 }}>
        <Text style={{ textAlign: 'center', color: C.skyDark, fontSize: 13, fontWeight: '800' }}>
          {nl === 'id' ? `Bab ${chapter} · Hangul` : `Ch. ${chapter} · Hangul`} · Step {step + 1}/6
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
          <RoundIcon name="close" size={34} onPress={() => nav.reset({ name: 'tabs', tab: 'learn' })} />
          <Progress value={(i + (res ? 1 : 0)) / items.length} style={{ flex: 1, marginHorizontal: 12 }} />
          <Hearts n={lives} />
        </View>
      </View>

      <ScrollView contentContainerStyle={{ flexGrow: 1, padding: 18 }}>
        {cur.k === 'h_info' ? (
          <View style={{ flex: 1, justifyContent: 'center' }}>
            <View style={{ alignItems: 'center', marginBottom: -12, zIndex: 3 }}>
              <Mascot k="tiger_peek" width={240} />
            </View>
            <Card style={{ padding: 24 }}>
              <Text style={{ fontSize: 40, textAlign: 'center' }}>{cur.art}</Text>
              <Text style={{ fontSize: 21, fontWeight: '800', color: C.text, textAlign: 'center', marginTop: 10 }}>{cur.title[nl]}</Text>
              <Text style={{ fontSize: 15, color: C.sub, textAlign: 'center', marginTop: 10, lineHeight: 23 }}>{cur.body[nl]}</Text>
            </Card>
            <CTA label={tr('continue', nl)} onPress={advance} style={{ marginTop: 22 }} />
          </View>
        ) : cur.k === 'h_card' ? (
          <View style={{ flex: 1, justifyContent: 'center' }}>
            <View style={{ alignItems: 'center', marginBottom: -12, zIndex: 3 }}>
              <Mascot k="tiger_peek" width={250} />
            </View>
            <Card style={{ padding: 24 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <View style={{ backgroundColor: C.skySoft, borderRadius: 12, paddingHorizontal: 11, paddingVertical: 5 }}>
                  <Text style={{ fontSize: 11.5, fontWeight: '800', color: C.skyDark, letterSpacing: 0.4 }}>
                    NEW {cur.badge}
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <SpeakerBtn size={44} onPress={() => sayKorean(cur.say, { zone: 'precise', rate: 0.84 })} />
                  <SpeakerBtn size={44} slow onPress={() => sayKorean(cur.say, { zone: 'precise', rate: 0.65 })} />
                </View>
              </View>
              <Text style={{ fontSize: 54, fontWeight: '800', color: C.text, marginTop: 10 }}>{cur.ko}</Text>
              <Text style={{ fontSize: 15.5, fontWeight: '600', color: C.sub, marginTop: 2 }}>
                / {cur.rom} / · {cur.m[nl]}
              </Text>
              <View style={{ backgroundColor: C.bg, borderRadius: 16, paddingVertical: 22, marginTop: 18, alignItems: 'center' }}>
                <Text style={{ fontSize: 52 }}>{cur.art}</Text>
              </View>
            </Card>
            <CTA label={tr('continue', nl)} onPress={advance} style={{ marginTop: 22 }} />
          </View>
        ) : cur.k === 'h_hear' ? (
          <View style={{ flex: 1 }}>
            <View style={{ alignItems: 'center', marginBottom: -12, zIndex: 3 }}>
              <Mascot k="tiger_listen" width={205} />
            </View>
            <Card style={{ padding: 22, alignItems: 'center', marginBottom: 16 }}>
              <Text style={{ fontSize: 15, fontWeight: '700', color: C.text, textAlign: 'center' }}>{cur.prompt[nl]}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 14 }}>
                <BigRound icon="volume-high" size={68} onPress={() => sayKorean(cur.say, { zone: 'precise', rate: 0.82 })} />
                <SpeakerBtn size={44} slow onPress={() => sayKorean(cur.say, { zone: 'precise', rate: 0.65 })} />
              </View>
            </Card>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
              {hearOpts.options.map((opt, idx) => {
                const isAns = idx === hearOpts.answer;
                const isPicked = idx === picked;
                return (
                  <Tap
                    key={idx}
                    onPress={res ? undefined : () => { setPicked(idx); grade(isAns, hearOpts.options[hearOpts.answer]); }}
                    style={{ width: '48.5%', marginBottom: 10 }}
                  >
                    <View
                      style={{
                        paddingVertical: 20, borderRadius: 18, alignItems: 'center', justifyContent: 'center',
                        backgroundColor: !res ? '#fff' : isAns ? C.greenBg : isPicked ? '#FFF1F2' : '#fff',
                        borderWidth: 2, borderColor: !res ? C.line : isAns ? C.greenLine : isPicked ? C.heart : C.line,
                        opacity: res && !isAns && !isPicked ? 0.55 : 1,
                        ...shadow,
                      }}
                    >
                      <Text style={{ fontSize: opt.length <= 2 ? 34 : 24, fontWeight: '800', color: C.text }}>{opt}</Text>
                    </View>
                  </Tap>
                );
              })}
            </View>
          </View>
        ) : cur.k === 'h_build' ? (
          <SentenceBuilder
            key={`hb-${i}`}
            prompt={`${nl === 'id' ? 'Susun huruf untuk:' : 'Combine letters for:'} ${cur.meaning[nl]}`}
            answer={cur.answer}
            extras={cur.pieces.filter((p) => !cur.answer.includes(p))}
            rom={cur.rom}
            audio={cur.result}
            zone="precise"
            nl={nl}
            locked={!!res}
            onSubmit={(ok) => {
              if (ok) sayKorean(cur.result, { zone: 'precise', rate: 0.84 });
              grade(ok, `${cur.result} (${cur.answer.join(' + ')})`);
            }}
          />
        ) : (
          <MatchPairs
            words={cur.pairs.map((p, idx) => ({ id: `hm-${i}-${idx}`, ko: p.ko, rom: p.rom, m: p.m, pos: { id: 'huruf', en: 'letter' } }))}
            nl={nl}
            hideRom
            onComplete={(ok) => grade(ok, '')}
          />
        )}
      </ScrollView>

      {res ? <FeedbackBar ok={res.ok} answer={res.answer} nl={nl} onNext={advance} /> : null}
    </Screen>
  );
}

function ChapterDialogue({
  ch,
  nl,
  dialogueOpts,
  res,
  picked,
  onPick,
}: {
  ch: Chapter;
  nl: 'id' | 'en';
  dialogueOpts: { options: string[]; answer: number };
  res: { ok: boolean; answer?: string } | null;
  picked: number | null;
  onPick: (idx: number) => void;
}) {
  const [shown, setShown] = useState(0);
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const [autoPlaying, setAutoPlaying] = useState(false);
  const [showMeaning, setShowMeaning] = useState(true);
  const seqRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const innerScroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const lines = ch.dialogue;
  const allRevealed = shown >= lines.length;

  const scrollEnd = () => {
    setTimeout(() => innerScroll.current?.scrollToEnd({ animated: true }), 70);
  };

  const clearPending = () => {
    seqRef.current += 1;
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => () => {
    clearPending();
    stopAllSpeech();
  }, []);

  // Sliding-window preload for Panda & Tiger turns (N+1, N+2) unless Data Saver is on
  const { s: dlgStore } = useStore();
  useEffect(() => {
    if (dlgStore.dataSaver) return;
    for (const offset of [0, 1, 2]) {
      const target = lines[shown + offset];
      if (target) prefetchKoreanAudio(target.ko, { voice: target.voice, zone: 'natural' });
    }
  }, [lines, shown, dlgStore.dataSaver]);

  const speakTurn = (idx: number, chain: boolean) => {
    const line = lines[idx];
    if (!line) {
      setActiveIdx(null);
      setAutoPlaying(false);
      return;
    }
    clearPending();
    const token = seqRef.current;
    setShown((prev) => Math.max(prev, idx + 1));
    setActiveIdx(idx);
    setAutoPlaying(chain);
    scrollEnd();

    sayKorean(line.ko, {
      voice: line.voice,
      zone: 'natural',
      onDone: () => {
        if (seqRef.current !== token) return;
        setActiveIdx(null);
        if (chain && idx + 1 < lines.length) {
          timerRef.current = setTimeout(() => {
            if (seqRef.current !== token) return;
            speakTurn(idx + 1, true);
          }, 500);
        } else {
          setAutoPlaying(false);
          scrollEnd();
        }
      },
    });
  };

  const pauseAuto = () => {
    clearPending();
    stopAllSpeech();
    setActiveIdx(null);
    setAutoPlaying(false);
  };

  const replayAll = () => {
    setShown(0);
    speakTurn(0, true);
  };

  const id = nl === 'id';

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        ref={innerScroll}
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 18, paddingBottom: 16 }}
      >
        <Card style={{ padding: 14, marginBottom: 14, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 12.5, fontWeight: '800', color: C.skyDark }}>
              {id ? 'DIALOG PANDA & HARIMAU (AUDIO BERGANTIAN)' : 'PANDA & TIGER DIALOGUE (TURN-BY-TURN AUDIO)'}
            </Text>
            <Text style={{ fontSize: 12.5, color: C.sub, marginTop: 3 }}>
              {shown === 0
                ? (id ? 'Tekan mulai untuk mendengar dialog satu per satu' : 'Tap Start to hear Panda & Tiger speak turn by turn')
                : (id ? 'Ketuk balon mana saja untuk mendengar ulang' : 'Tap any bubble to replay its voice')}
            </Text>
          </View>
          <Pressable
            onPress={() => setShowMeaning((v) => !v)}
            hitSlop={8}
            style={{ backgroundColor: C.skySoft, borderRadius: 11, paddingHorizontal: 10, paddingVertical: 6 }}
          >
            <Text style={{ fontSize: 11.5, fontWeight: '700', color: C.skyDark }}>
              {showMeaning ? (id ? 'Sembunyi' : 'Hide') : (id ? 'Arti' : 'Meaning')}
            </Text>
          </Pressable>
        </Card>

        {shown === 0 ? (
          <View style={{ alignItems: 'center', paddingVertical: 32 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 36 }}>
              <View style={{ alignItems: 'center' }}>
                <SpeakerAvatar who="panda" size={96} />
                <Text style={{ fontSize: 15, fontWeight: '800', color: C.text, marginTop: 10 }}>팬더 (Panda)</Text>
              </View>
              <View style={{ alignItems: 'center' }}>
                <SpeakerAvatar who="tiger" size={96} />
                <Text style={{ fontSize: 15, fontWeight: '800', color: C.text, marginTop: 10 }}>호랑이 (Tiger)</Text>
              </View>
            </View>
          </View>
        ) : (
          <>
            {lines.slice(0, shown).map((line, li) => {
              const isTiger = line.who === 'tiger';
              const isSpeaking = activeIdx === li;
              return (
                <View
                  key={li}
                  style={{
                    flexDirection: 'row', alignItems: 'flex-start',
                    alignSelf: isTiger ? 'flex-end' : 'flex-start', maxWidth: '94%', marginBottom: 12,
                  }}
                >
                  {!isTiger ? <SpeakerAvatar who="panda" size={48} /> : null}
                  <View style={{ flexShrink: 1, alignItems: isTiger ? 'flex-end' : 'flex-start' }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 3 }}>
                      <Text style={{ fontSize: 11.5, fontWeight: '700', color: C.sub }}>{line.name}</Text>
                      {isSpeaking ? (
                        <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: C.skySoft, borderRadius: 8, paddingHorizontal: 6, paddingVertical: 1, gap: 3 }}>
                          <Ionicons name="volume-high" size={11} color={C.skyDark} />
                          <Text style={{ fontSize: 10.5, fontWeight: '800', color: C.skyDark }}>
                            {id ? 'Berbicara…' : 'Speaking…'}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                    <Tap onPress={() => speakTurn(li, false)}>
                      <View
                        style={{
                          backgroundColor: isTiger ? C.skyBubble : '#fff',
                          borderRadius: 16,
                          padding: 12,
                          borderWidth: isSpeaking ? 2 : 1,
                          borderColor: isSpeaking ? C.skyDark : 'transparent',
                          ...shadow,
                        }}
                      >
                        <Text style={{ fontSize: 16.5, fontWeight: '800', color: C.text }}>{line.ko}</Text>
                        <Text style={{ fontSize: 11.5, color: C.skyDark, marginTop: 2 }}>{line.rom}</Text>
                        {showMeaning ? <Text style={{ fontSize: 12.5, color: C.sub, marginTop: 3 }}>{line.m[nl]}</Text> : null}
                      </View>
                    </Tap>
                  </View>
                  {isTiger ? <SpeakerAvatar who="tiger" size={48} /> : null}
                </View>
              );
            })}

            {allRevealed ? (
              <View style={{ marginTop: 8 }}>
                <Pressable
                  onPress={autoPlaying ? pauseAuto : replayAll}
                  style={{
                    alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6,
                    backgroundColor: C.skySoft, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 7, marginBottom: 12,
                  }}
                >
                  <Ionicons name={autoPlaying ? 'stop-circle-outline' : 'refresh'} size={15} color={C.skyDark} />
                  <Text style={{ fontSize: 12.5, fontWeight: '800', color: C.skyDark }}>
                    {autoPlaying ? (id ? 'Hentikan Audio' : 'Stop Audio') : (id ? 'Putar Ulang Semua Dialog' : 'Replay Full Dialogue')}
                  </Text>
                </Pressable>

                <Text style={{ fontSize: 15, fontWeight: '800', color: C.text, marginBottom: 10 }}>{ch.dialogueQ.q[nl]}</Text>
                {dialogueOpts.options.map((opt, idx) => (
                  <Option
                    key={idx}
                    n={idx + 1}
                    title={opt}
                    onPress={res ? undefined : () => onPick(idx)}
                    state={!res ? 'idle' : idx === dialogueOpts.answer ? 'correct' : idx === picked ? 'wrong' : 'dim'}
                  />
                ))}
              </View>
            ) : null}
          </>
        )}
      </ScrollView>

      {/* Pinned bottom action bar — Start / Next Line always anchored cleanly at the very bottom */}
      {!allRevealed ? (
        <View style={{ paddingHorizontal: 22, paddingTop: 8, paddingBottom: 18, backgroundColor: C.bg, borderTopWidth: 1, borderTopColor: C.lineSoft }}>
          {shown === 0 ? (
            <CTA
              label={id ? 'Mulai Dialog (Audio Otomatis)' : 'Start Dialogue (Auto Audio)'}
              icon="volume-high"
              onPress={() => speakTurn(0, true)}
            />
          ) : (
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {autoPlaying ? (
                <Pressable
                  onPress={pauseAuto}
                  style={{
                    flex: 1, height: 52, borderRadius: 16, backgroundColor: '#fff',
                    borderWidth: 1.5, borderColor: C.line, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
                  }}
                >
                  <Ionicons name="pause" size={18} color={C.sub} />
                  <Text style={{ fontSize: 14, fontWeight: '700', color: C.sub }}>{id ? 'Jeda' : 'Pause'}</Text>
                </Pressable>
              ) : null}
              <View style={{ flex: 2 }}>
                <CTA
                  label={`${id ? 'Berikutnya' : 'Next'} (${shown}/${lines.length})`}
                  icon="play"
                  onPress={() => speakTurn(shown, true)}
                />
              </View>
            </View>
          )}
        </View>
      ) : null}
    </View>
  );
}

function StandardLessonScreen({ track, chapter, step }: { track: Track; chapter: number; step: number }) {
  const { s, addXp, completeStep, recordMissed } = useStore();
  const nav = useNav();
  const nl = s.nl;
  const ch = useMemo(() => getChapter(track, chapter), [track, chapter]);
  const items = useMemo(() => buildStepItems(ch, step), [ch, step]);

  const [i, setI] = useState(0);
  const [lives, setLives] = useState(5);
  const [correctCount, setCorrectCount] = useState(0);
  const [gradedCount, setGradedCount] = useState(0);
  const [res, setRes] = useState<{ ok: boolean; answer?: string } | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  useEffect(() => { preloadSfx(); }, []);
  useEffect(() => {
    stopAllSpeech();
    setRes(null);
    setPicked(null);
    setSpeaking(false);
    const cur = items[i];
    if (!cur) return;
    if (cur.k === 'flash') sayKorean(cur.w.ko);
    if (cur.k === 'listenQ') sayKorean(cur.w.ko);
    if (cur.k === 'listenMeaningQ') sayKorean(cur.audio, { zone: 'natural' });
    if (cur.k === 'trueFalseQ') sayKorean(cur.audio);
    if (cur.k === 'dialogueReplyQ') sayKorean(cur.partner.ko, { voice: cur.partner.voice, zone: 'natural' });
    if (cur.k === 'roleplay') sayKorean(cur.partner.ko, { voice: cur.partner.voice, zone: 'natural' });
  }, [i, items]);

  const cur = items[i];
  const isExam = step === 5;

  const finishLesson = (finalCorrect: number, finalGraded: number, outOfLives = false) => {
    const acc = finalGraded > 0 ? Math.round((finalCorrect / finalGraded) * 100) : 100;
    const passed = !outOfLives && (!isExam || acc >= 70);
    const xp = passed ? (isExam ? 50 : 25) : 10;
    if (passed) {
      completeStep(track, chapter, step);
      addXp(xp);
      playSfx(acc >= 100 ? 'perfect' : 'complete', s.sound);
    } else {
      playSfx('fail', s.sound);
    }
    nav.reset({
      name: 'complete',
      xp,
      acc,
      passed,
      title: passed ? tr('amazing', nl) : tr('tryAgain', nl),
      subtitle: `${TRACK_META[track].name[nl]} · ${nl === 'id' ? `Bab ${chapter}` : `Ch. ${chapter}`} · ${STEP_NAMES[step][nl]}`,
    });
  };

  const grade = (ok: boolean, answer?: string, wordId?: string) => {
    if (res) return;
    playSfx(ok ? 'correct' : 'wrong', s.sound);
    if (wordId) recordMissed(wordId, !ok);
    const nextCorrect = correctCount + (ok ? 1 : 0);
    const nextGraded = gradedCount + 1;
    setCorrectCount(nextCorrect);
    setGradedCount(nextGraded);
    setRes({ ok, answer });
    if (!ok) {
      const nextLives = lives - 1;
      setLives(nextLives);
      if (nextLives <= 0) {
        setTimeout(() => finishLesson(nextCorrect, nextGraded, true), 900);
      }
    }
  };

  const advance = () => {
    if (i + 1 >= items.length) {
      finishLesson(correctCount, gradedCount);
    } else {
      setI(i + 1);
    }
  };

  const dialogueOpts = useMemo(() => shuffleOptions([ch.dialogueQ.answer, ...ch.dialogueQ.distractors], 0), [ch]);
  const fillOpts = useMemo(() => shuffleOptions([ch.fill.answer, ...ch.fill.distractors], 0), [ch]);

  if (!cur) return null;

  return (
    <Screen>
      {/* Top Progress Bar */}
      <View style={{ paddingHorizontal: 18, paddingTop: 10 }}>
        <Text style={{ textAlign: 'center', color: C.skyDark, fontSize: 13, fontWeight: '800' }}>
          {nl === 'id' ? `Bab ${chapter}` : `Ch. ${chapter}`} · Step {step + 1}/6 · {STEP_NAMES[step][nl]}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
          <RoundIcon name="close" size={34} onPress={() => nav.reset({ name: 'tabs', tab: 'learn' })} />
          <Progress value={(i + (res ? 1 : 0)) / items.length} style={{ flex: 1, marginHorizontal: 12 }} />
          <Hearts n={lives} />
        </View>
      </View>

      {cur.k === 'dialogue' ? (
        <ChapterDialogue
          key={`dlg-${track}-${chapter}-${step}`}
          ch={ch}
          nl={nl}
          dialogueOpts={dialogueOpts}
          res={res}
          picked={picked}
          onPick={(idx) => {
            setPicked(idx);
            grade(idx === dialogueOpts.answer, ch.dialogueQ.answer);
          }}
        />
      ) : (
      <ScrollView ref={scrollRef} contentContainerStyle={{ flexGrow: 1, padding: 18 }}>
        {cur.k === 'flash' ? (
          <View style={{ flex: 1, justifyContent: 'center', paddingTop: 6 }}>
            {/* BIG Convenience Store Tiger peeking right over the white card (exact user reference!) */}
            <View style={{ alignItems: 'center', marginBottom: -12, zIndex: 3 }}>
              <Mascot k="tiger_peek" width={230} />
            </View>
            <Card style={{ padding: 22, paddingTop: 22 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <View style={{ backgroundColor: C.skySoft, borderRadius: 12, paddingHorizontal: 11, paddingVertical: 5 }}>
                  <Text style={{ fontSize: 11.5, fontWeight: '800', color: C.skyDark, letterSpacing: 0.4 }}>
                    {cur.packLabel ?? 'NEW WORD'}
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <SpeakerBtn size={44} onPress={() => sayKorean(cur.w.ko)} />
                  <SpeakerBtn size={44} slow onPress={() => sayKorean(cur.w.ko, { rate: 0.65 })} />
                </View>
              </View>
              <Text style={{ fontSize: 36, fontWeight: '800', color: C.text, marginTop: 12 }}>{cur.w.ko}</Text>
              <Text style={{ fontSize: 14.5, fontWeight: '600', color: C.sub, marginTop: 4 }}>/ {cur.w.rom} / · {cur.w.pos[nl]}</Text>
              <View style={{ backgroundColor: C.bg, borderRadius: 16, padding: 16, marginTop: 14, alignItems: 'center' }}>
                <Text style={{ fontSize: 19, fontWeight: '700', color: C.text, textAlign: 'center' }}>{cur.w.m[nl]}</Text>
              </View>
              {cur.w.ex ? (
                <Tap onPress={() => sayKorean(cur.w.ex!.ko, { zone: 'natural' })} style={{ marginTop: 12 }}>
                  <View style={{ backgroundColor: C.skySoft, borderRadius: 14, padding: 12, flexDirection: 'row', alignItems: 'center' }}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 10.5, fontWeight: '800', color: C.skyDark, letterSpacing: 0.4 }}>
                        {nl === 'id' ? 'CONTOH KALIMAT' : 'IN A SENTENCE'}
                      </Text>
                      <Text style={{ fontSize: 15.5, fontWeight: '800', color: C.text, marginTop: 3 }}>{cur.w.ex.ko}</Text>
                      <Text style={{ fontSize: 12.5, color: C.sub, marginTop: 2 }}>{cur.w.ex.m[nl]}</Text>
                    </View>
                    <Ionicons name="volume-high" size={20} color={C.skyDark} style={{ marginLeft: 8 }} />
                  </View>
                </Tap>
              ) : null}
            </Card>
            <CTA label={tr('continue', nl)} onPress={advance} style={{ marginTop: 18 }} />
          </View>
        ) : cur.k === 'wordQ' ? (
          <View style={{ flex: 1 }}>
            <View style={{ alignItems: 'center', marginBottom: -12, zIndex: 3 }}>
              <Mascot k="tiger_peek" width={220} />
            </View>
            <Card style={{ padding: 22, alignItems: 'center', marginBottom: 16, minHeight: 155, justifyContent: 'center' }}>
              <Text style={{ fontSize: 13.5, color: C.sub, fontWeight: '600' }}>
                {nl === 'id' ? 'Pilih arti yang tepat' : 'Pick the right meaning'}
              </Text>
              <Text style={{ fontSize: 34, fontWeight: '800', color: C.text, marginTop: 8 }}>{cur.w.ko}</Text>
              <Text style={{ fontSize: 14.5, color: C.skyDark, marginTop: 3 }}>{cur.w.rom}</Text>
              <View style={{ marginTop: 12 }}>
                <SpeakerBtn size={42} onPress={() => sayKorean(cur.w.ko)} />
              </View>
            </Card>
            {cur.opts.map((o, idx) => (
              <Option
                key={o.id}
                n={idx + 1}
                title={o.m[nl]}
                onPress={res ? undefined : () => { setPicked(idx); grade(idx === cur.ans, cur.opts[cur.ans].m[nl], cur.w.id); }}
                state={!res ? 'idle' : idx === cur.ans ? 'correct' : idx === picked ? 'wrong' : 'dim'}
              />
            ))}
          </View>
        ) : cur.k === 'reverseQ' ? (
          /* Meaning -> Korean active recall */
          <View style={{ flex: 1 }}>
            <View style={{ alignItems: 'center', marginBottom: -12, zIndex: 3 }}>
              <Mascot k="tiger_peek" width={215} />
            </View>
            <Card style={{ padding: 22, alignItems: 'center', marginBottom: 16, minHeight: 145, justifyContent: 'center' }}>
              <View style={{ backgroundColor: C.skySoft, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4, marginBottom: 8 }}>
                <Text style={{ fontSize: 11.5, fontWeight: '800', color: C.skyDark }}>
                  {nl === 'id' ? 'PILIH BAHASA KOREANYA' : 'PICK THE KOREAN WORD'}
                </Text>
              </View>
              <Text style={{ fontSize: 24, fontWeight: '800', color: C.text, textAlign: 'center' }}>{cur.w.m[nl]}</Text>
            </Card>
            {cur.opts.map((o, idx) => (
              <Option
                key={o.id}
                n={idx + 1}
                title={o.ko}
                sub={res ? `${o.rom} · ${o.m[nl]}` : undefined}
                onPress={
                  res
                    ? undefined
                    : () => {
                        setPicked(idx);
                        sayKorean(o.ko);
                        grade(idx === cur.ans, `${cur.w.ko} (${cur.w.rom})`, cur.w.id);
                      }
                }
                state={!res ? 'idle' : idx === cur.ans ? 'correct' : idx === picked ? 'wrong' : 'dim'}
              />
            ))}
          </View>
        ) : cur.k === 'listenQ' ? (
          <View style={{ flex: 1 }}>
            <View style={{ alignItems: 'center', marginBottom: -12, zIndex: 3 }}>
              <Mascot k="tiger_listen" width={196} />
            </View>
            <Card style={{ padding: 22, alignItems: 'center', marginBottom: 16 }}>
              <Text style={{ fontSize: 14.5, color: C.sub, fontWeight: '600', textAlign: 'center' }}>{tr('tapListen', nl)}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 12 }}>
                <BigRound icon="volume-high" size={68} onPress={() => sayKorean(cur.w.ko)} />
                <SpeakerBtn size={44} slow onPress={() => sayKorean(cur.w.ko, { rate: 0.65 })} />
              </View>
            </Card>
            {cur.opts.map((o, idx) => (
              <Option
                key={o.id}
                n={idx + 1}
                title={o.ko}
                sub={res ? `${o.rom} · ${o.m[nl]}` : undefined}
                onPress={res ? undefined : () => { setPicked(idx); grade(idx === cur.ans, `${cur.w.ko} (${cur.w.m[nl]})`, cur.w.id); }}
                state={!res ? 'idle' : idx === cur.ans ? 'correct' : idx === picked ? 'wrong' : 'dim'}
              />
            ))}
          </View>
        ) : cur.k === 'listenMeaningQ' ? (
          /* Pure Listening Comprehension (Audio only -> Meaning) */
          <View style={{ flex: 1 }}>
            <View style={{ alignItems: 'center', marginBottom: -12, zIndex: 3 }}>
              <Mascot k="tiger_listen" width={196} />
            </View>
            <Card style={{ padding: 22, alignItems: 'center', marginBottom: 16 }}>
              <View style={{ backgroundColor: C.skySoft, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4, marginBottom: 8 }}>
                <Text style={{ fontSize: 11.5, fontWeight: '800', color: C.skyDark }}>
                  {nl === 'id' ? '🎧 DENGARKAN & PAHAMI ARTI' : '🎧 LISTEN & UNDERSTAND'}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 6 }}>
                <BigRound icon="volume-high" size={68} onPress={() => sayKorean(cur.audio, { zone: 'natural' })} />
                <SpeakerBtn size={44} slow onPress={() => sayKorean(cur.audio, { zone: 'natural', rate: 0.65 })} />
              </View>
              {res ? (
                <Text style={{ fontSize: 16, fontWeight: '800', color: C.skyDark, marginTop: 12, textAlign: 'center' }}>
                  {cur.audio}
                </Text>
              ) : null}
            </Card>
            {cur.opts.map((o, idx) => (
              <Option
                key={idx}
                n={idx + 1}
                title={o[nl]}
                onPress={res ? undefined : () => { setPicked(idx); grade(idx === cur.ans, cur.answerText[nl], cur.wordId); }}
                state={!res ? 'idle' : idx === cur.ans ? 'correct' : idx === picked ? 'wrong' : 'dim'}
              />
            ))}
          </View>
        ) : cur.k === 'trueFalseQ' ? (
          /* O / X True-False Speed Check */
          <View style={{ flex: 1, justifyContent: 'center' }}>
            <View style={{ alignItems: 'center', marginBottom: -12, zIndex: 3 }}>
              <Mascot k="tiger_peek" width={210} />
            </View>
            <Card style={{ padding: 22, alignItems: 'center', marginBottom: 18 }}>
              <View style={{ backgroundColor: '#FEF3C7', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4, marginBottom: 10 }}>
                <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#B45309' }}>
                  {nl === 'id' ? '⚡ KUIS CEPAT BENAR / SALAH (O / X)' : '⚡ QUICK O / X CHECK'}
                </Text>
              </View>
              <Text style={{ fontSize: cur.ko.length <= 10 ? 32 : 21, fontWeight: '800', color: C.text, textAlign: 'center' }}>
                {cur.ko}
              </Text>
              <Text style={{ fontSize: 13.5, color: C.skyDark, marginTop: 3, textAlign: 'center' }}>{cur.rom}</Text>
              <View style={{ marginTop: 10 }}>
                <SpeakerBtn size={40} onPress={() => sayKorean(cur.audio)} />
              </View>
              <View style={{ width: '100%', height: 1, backgroundColor: C.lineSoft, marginVertical: 14 }} />
              <Text style={{ fontSize: 13, color: C.sub, fontWeight: '600' }}>
                {nl === 'id' ? 'Apakah artinya ini?' : 'Does this mean:'}
              </Text>
              <Text style={{ fontSize: 20, fontWeight: '800', color: C.skyDark, marginTop: 6, textAlign: 'center' }}>
                “{cur.shownMeaning[nl]}”
              </Text>
            </Card>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              {[
                { val: true, idx: 0, icon: 'ellipse-outline' as const, label: nl === 'id' ? 'BENAR (O)' : 'TRUE (O)', accent: C.green, bg: C.greenBg, line: C.greenLine },
                { val: false, idx: 1, icon: 'close' as const, label: nl === 'id' ? 'SALAH (X)' : 'FALSE (X)', accent: C.heart, bg: '#FFF1F2', line: '#FDA4AF' },
              ].map((btn) => {
                const isAnswer = btn.val === cur.isTrue;
                const isPicked = picked === btn.idx;
                const bg = !res ? '#fff' : isAnswer ? C.greenBg : isPicked ? '#FFF1F2' : '#fff';
                const border = !res ? C.line : isAnswer ? C.green : isPicked ? C.heart : C.lineSoft;
                return (
                  <Pressable
                    key={String(btn.val)}
                    disabled={!!res}
                    onPress={() => {
                      setPicked(btn.idx);
                      grade(btn.val === cur.isTrue, `${cur.ko} = ${cur.realMeaning[nl]}`, cur.wordId);
                    }}
                    style={({ pressed }) => ({
                      flex: 1,
                      height: 86,
                      borderRadius: 20,
                      backgroundColor: bg,
                      borderWidth: 2,
                      borderColor: border,
                      alignItems: 'center',
                      justifyContent: 'center',
                      opacity: res && !isAnswer && !isPicked ? 0.45 : pressed ? 0.88 : 1,
                      ...shadow,
                    })}
                  >
                    <Ionicons name={btn.icon} size={30} color={btn.accent} />
                    <Text style={{ fontSize: 14, fontWeight: '900', color: btn.accent, marginTop: 4 }}>{btn.label}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : cur.k === 'contextFillQ' ? (
          /* Real-Sentence Context Cloze */
          <View style={{ flex: 1 }}>
            <View style={{ alignItems: 'center', marginBottom: -12, zIndex: 3 }}>
              <Mascot k="tiger_peek" width={210} />
            </View>
            <Card style={{ padding: 22, alignItems: 'center', marginBottom: 16 }}>
              <View style={{ backgroundColor: C.skySoft, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4, marginBottom: 8 }}>
                <Text style={{ fontSize: 11.5, fontWeight: '800', color: C.skyDark }}>
                  {nl === 'id' ? 'LENGKAPI KALIMAT NYATA' : 'COMPLETE THE SENTENCE'}
                </Text>
              </View>
              <Text style={{ fontSize: 21, fontWeight: '800', color: C.text, textAlign: 'center', lineHeight: 30 }}>
                {res ? cur.audio : cur.sentence}
              </Text>
              <Text style={{ fontSize: 14, color: C.sub, textAlign: 'center', marginTop: 8 }}>{cur.m[nl]}</Text>
              {res ? (
                <View style={{ marginTop: 10 }}>
                  <SpeakerBtn size={40} onPress={() => sayKorean(cur.audio, { zone: 'natural' })} />
                </View>
              ) : null}
            </Card>
            {cur.opts.map((opt, idx) => (
              <Option
                key={idx}
                n={idx + 1}
                title={opt}
                onPress={
                  res
                    ? undefined
                    : () => {
                        setPicked(idx);
                        if (idx === cur.ans) sayKorean(cur.audio, { zone: 'natural' });
                        grade(idx === cur.ans, cur.answer, cur.wordId);
                      }
                }
                state={!res ? 'idle' : idx === cur.ans ? 'correct' : idx === picked ? 'wrong' : 'dim'}
              />
            ))}
          </View>
        ) : cur.k === 'match' ? (
          <MatchPairs key={`m-${i}`} words={cur.words} nl={nl} onComplete={(ok) => grade(ok, '')} />
        ) : cur.k === 'dialogueReplyQ' ? (
          /* Interactive Dialogue Reply Challenge */
          <View style={{ flex: 1 }}>
            <Card style={{ padding: 14, marginBottom: 14 }}>
              <Text style={{ fontSize: 12, fontWeight: '800', color: C.skyDark }}>
                {nl === 'id' ? '💬 BALAS DIALOG PANDA' : '💬 REPLY TO PANDA'}
              </Text>
              <Text style={{ fontSize: 13, color: C.sub, marginTop: 2 }}>
                {nl === 'id' ? 'Pilih balasan bahasa Korea yang paling alami:' : 'Choose the most natural Korean reply:'}
              </Text>
            </Card>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginBottom: 16 }}>
              <SpeakerAvatar who={cur.partner.who} size={52} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: C.sub, marginBottom: 3 }}>{cur.partner.name}</Text>
                <Tap onPress={() => sayKorean(cur.partner.ko, { voice: cur.partner.voice, zone: 'natural' })}>
                  <View style={{ backgroundColor: '#fff', borderRadius: 16, padding: 14, ...shadow }}>
                    <Text style={{ fontSize: 17.5, fontWeight: '800', color: C.text }}>{cur.partner.ko}</Text>
                    <Text style={{ fontSize: 12, color: C.skyDark, marginTop: 2 }}>{cur.partner.rom}</Text>
                    <Text style={{ fontSize: 13, color: C.sub, marginTop: 3 }}>{cur.partner.m[nl]}</Text>
                  </View>
                </Tap>
              </View>
            </View>
            {cur.opts.map((opt, idx) => (
              <Option
                key={idx}
                n={idx + 1}
                title={opt}
                onPress={
                  res
                    ? undefined
                    : () => {
                        setPicked(idx);
                        sayKorean(opt, { voice: 'm1', zone: 'natural' });
                        grade(idx === cur.ans, `${cur.answerKo} (${cur.answerM[nl]})`);
                      }
                }
                state={!res ? 'idle' : idx === cur.ans ? 'correct' : idx === picked ? 'wrong' : 'dim'}
              />
            ))}
          </View>
        ) : cur.k === 'fill' ? (
          <View style={{ flex: 1 }}>
            <View style={{ alignItems: 'center', marginBottom: -12, zIndex: 3 }}>
              <Mascot k="tiger_peek" width={220} />
            </View>
            <Card style={{ padding: 22, alignItems: 'center', marginBottom: 16 }}>
              <Text style={{ fontSize: 13.5, fontWeight: '700', color: C.skyDark }}>{tr('fillBlank', nl)}</Text>
              <Text style={{ fontSize: 22, fontWeight: '800', color: C.text, textAlign: 'center', marginTop: 10, lineHeight: 32 }}>
                {ch.fill.sentence}
              </Text>
              <Text style={{ fontSize: 14, color: C.sub, textAlign: 'center', marginTop: 8 }}>{ch.fill.m[nl]}</Text>
            </Card>
            {fillOpts.options.map((opt, idx) => (
              <Option
                key={idx}
                n={idx + 1}
                title={opt}
                onPress={res ? undefined : () => { setPicked(idx); grade(idx === fillOpts.answer, ch.fill.answer); }}
                state={!res ? 'idle' : idx === fillOpts.answer ? 'correct' : idx === picked ? 'wrong' : 'dim'}
              />
            ))}
          </View>
        ) : cur.k === 'grammar' ? (
          <View style={{ flex: 1, justifyContent: 'center' }}>
            <Card style={{ padding: 22 }}>
              <View style={{ backgroundColor: C.skySoft, alignSelf: 'flex-start', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4 }}>
                <Text style={{ fontSize: 12, fontWeight: '800', color: C.skyDark }}>
                  {nl === 'id' ? 'POLA TATA BAHASA' : 'GRAMMAR FOCUS'}
                </Text>
              </View>
              <Text style={{ fontSize: 28, fontWeight: '800', color: C.skyDark, marginTop: 10 }}>{ch.grammar.pattern}</Text>
              <Text style={{ fontSize: 18, fontWeight: '800', color: C.text, marginTop: 4 }}>{ch.grammar.title[nl]}</Text>
              <Text style={{ fontSize: 14.5, color: C.sub, marginTop: 8, lineHeight: 22 }}>{ch.grammar.desc[nl]}</Text>
              <Tap onPress={() => sayKorean(ch.grammar.example.ko, { zone: 'natural' })} style={{ marginTop: 16 }}>
                <View style={{ backgroundColor: C.skySoft, borderRadius: 14, padding: 14, flexDirection: 'row', alignItems: 'center' }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 17, fontWeight: '800', color: C.text }}>{ch.grammar.example.ko}</Text>
                    <Text style={{ fontSize: 12, color: C.skyDark, marginTop: 2 }}>{ch.grammar.example.rom}</Text>
                    <Text style={{ fontSize: 13.5, color: C.sub, marginTop: 3 }}>{ch.grammar.example.m[nl]}</Text>
                  </View>
                  <Ionicons name="volume-high" size={22} color={C.skyDark} />
                </View>
              </Tap>
            </Card>
            <CTA label={tr('continue', nl)} onPress={advance} style={{ marginTop: 22 }} />
          </View>
        ) : cur.k === 'build' ? (
          <SentenceBuilder
            key={`build-${i}-${cur.item.answer.join('_')}`}
            prompt={cur.item.prompt[nl]}
            answer={cur.item.answer}
            extras={cur.item.extras}
            rom={cur.item.rom}
            noRom={cur.noRom ?? true}
            badge={cur.badge?.[nl]}
            nl={nl}
            locked={!!res}
            onSubmit={(ok) => grade(ok, cur.item.answer.join(' '))}
          />
        ) : cur.k === 'roleplay' ? (
          /* Live 2-Person Roleplay: Panda speaks -> Learner replies as Tiger */
          <View style={{ flex: 1, justifyContent: 'center' }}>
            <Card style={{ padding: 14, marginBottom: 14 }}>
              <Text style={{ fontSize: 12, fontWeight: '800', color: C.skyDark }}>
                {nl === 'id' ? '🎭 ROLEPLAY · KAMU JADI HARIMAU!' : '🎭 LIVE ROLEPLAY · YOUR TURN AS TIGER!'}
              </Text>
              <Text style={{ fontSize: 13, color: C.sub, marginTop: 2 }}>
                {nl === 'id' ? 'Dengarkan Panda lalu ucapkan balasanmu dengan lantang' : 'Listen to Panda, then speak your reply aloud'}
              </Text>
            </Card>

            <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginBottom: 14 }}>
              <SpeakerAvatar who={cur.partner.who} size={50} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: C.sub, marginBottom: 3 }}>{cur.partner.name}</Text>
                <Tap onPress={() => sayKorean(cur.partner.ko, { voice: cur.partner.voice, zone: 'natural' })}>
                  <View style={{ backgroundColor: '#fff', borderRadius: 16, padding: 13, ...shadow }}>
                    <Text style={{ fontSize: 16.5, fontWeight: '800', color: C.text }}>{cur.partner.ko}</Text>
                    <Text style={{ fontSize: 12.5, color: C.sub, marginTop: 3 }}>{cur.partner.m[nl]}</Text>
                  </View>
                </Tap>
              </View>
            </View>

            <Card style={{ padding: 20, alignItems: 'center', backgroundColor: C.skySoft, borderWidth: 1.5, borderColor: C.skyPastel }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <SpeakerAvatar who="tiger" size={38} />
                <Text style={{ fontSize: 12.5, fontWeight: '800', color: C.skyDark }}>
                  {nl === 'id' ? 'GILIRANMU (HARIMAU)' : 'YOUR REPLY (TIGER)'}
                </Text>
              </View>
              <Text style={{ fontSize: 20, fontWeight: '800', color: C.text, textAlign: 'center', marginTop: 4 }}>
                {cur.reply.ko}
              </Text>
              <Text style={{ fontSize: 12.5, color: C.skyDark, marginTop: 3, textAlign: 'center' }}>{cur.reply.rom}</Text>
              <Text style={{ fontSize: 13.5, color: C.sub, marginTop: 4, textAlign: 'center' }}>{cur.reply.m[nl]}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14 }}>
                <Wave active={speaking} />
                <BigRound
                  icon={speaking ? 'mic' : 'volume-high'}
                  active={speaking}
                  onPress={() => {
                    setSpeaking(true);
                    sayKorean(cur.reply.ko, {
                      voice: cur.reply.voice,
                      zone: 'natural',
                      onDone: () => setTimeout(() => setSpeaking(false), 600),
                    });
                  }}
                />
                <Wave active={speaking} flip />
              </View>
            </Card>

            <CTA
              label={nl === 'id' ? 'Sudah Saya Jawab!' : 'I Spoke My Reply!'}
              onPress={() => grade(true, '')}
              style={{ marginTop: 16 }}
            />
          </View>
        ) : (
          /* AI Speaking & Shadowing */
          <View style={{ flex: 1, justifyContent: 'center' }}>
            <Card style={{ padding: 24, alignItems: 'center' }}>
              <Mascot k="tiger_speak" width={116} />
              <Text style={{ fontSize: 13.5, color: C.sub, fontWeight: '600', marginTop: 8, textAlign: 'center' }}>{tr('tapSpeak', nl)}</Text>
              <Text style={{ fontSize: 22, fontWeight: '800', color: C.text, textAlign: 'center', marginTop: 12 }}>
                {ch.speaks[cur.idx].ko}
              </Text>
              <Text style={{ fontSize: 13.5, color: C.skyDark, marginTop: 4 }}>{ch.speaks[cur.idx].rom}</Text>
              <Text style={{ fontSize: 14.5, color: C.sub, marginTop: 4, textAlign: 'center' }}>{ch.speaks[cur.idx].m[nl]}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 18 }}>
                <Wave active={speaking} />
                <BigRound
                  icon={speaking ? 'mic' : 'volume-high'}
                  active={speaking}
                  onPress={() => {
                    setSpeaking(true);
                    sayKorean(ch.speaks[cur.idx].ko, {
                      zone: 'natural',
                      onDone: () => setTimeout(() => setSpeaking(false), 600),
                    });
                  }}
                />
                <Wave active={speaking} flip />
              </View>
            </Card>
            <CTA
              label={nl === 'id' ? 'Sudah Saya Ucapkan!' : 'I Spoke It Aloud!'}
              onPress={() => grade(true, '')}
              style={{ marginTop: 20 }}
            />
          </View>
        )}
      </ScrollView>
      )}

      {res ? <FeedbackBar ok={res.ok} answer={res.answer} nl={nl} onNext={advance} /> : null}
    </Screen>
  );
}

/* ---------- Assessment Runner (3-Chapter Mini Test, Ch.150 Final Exam, Tryout Mock, Review Quiz) ---------- */
function AssessmentRunner({
  title,
  questions,
  maxWrong,
  xpReward,
  onPass,
  certTrack,
}: {
  title: string;
  questions: QuizQuestion[];
  maxWrong: number;
  xpReward: number;
  onPass?: (acc: number) => void;
  certTrack?: Track;
}) {
  const { s, addXp, recordMissed } = useStore();
  const nav = useNav();
  const nl = s.nl;
  const [i, setI] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);

  const q = questions[i];

  useEffect(() => {
    stopAllSpeech();
    if (q?.audio && q.kind === 'listen') sayKorean(q.audio);
  }, [i, q]);

  const choose = (idx: number) => {
    if (picked !== null || !q) return;
    setPicked(idx);
    const right = idx === q.answer;
    playSfx(right ? 'correct' : 'wrong', s.sound);
    if (q.wordId) recordMissed(q.wordId, !right);
    if (!right) setWrong((w) => w + 1);
  };

  const next = () => {
    if (i + 1 < questions.length) {
      setPicked(null);
      setI(i + 1);
      return;
    }
    const rightTotal = questions.length - wrong;
    const acc = Math.round((rightTotal / Math.max(1, questions.length)) * 100);
    const passed = wrong <= maxWrong;
    if (passed) {
      addXp(xpReward);
      onPass?.(acc);
      playSfx('perfect', s.sound);
    } else {
      playSfx('fail', s.sound);
    }
    nav.reset({
      name: 'complete',
      xp: passed ? xpReward : 15,
      acc,
      passed,
      title: passed ? tr('amazing', nl) : tr('tryAgain', nl),
      subtitle: `${title} · ${rightTotal}/${questions.length}`,
      certTrack: passed ? certTrack : undefined,
    });
  };

  if (!q) return null;
  const right = picked === q.answer;

  return (
    <Screen>
      <View style={{ paddingHorizontal: 18, paddingTop: 10 }}>
        <Text style={{ textAlign: 'center', color: C.skyDark, fontSize: 13.5, fontWeight: '800' }}>{title}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
          <RoundIcon name="close" size={34} onPress={() => nav.back()} />
          <Progress value={(i + (picked !== null ? 1 : 0)) / questions.length} style={{ flex: 1, marginHorizontal: 12 }} />
          <Text style={{ fontWeight: '800', color: wrong > maxWrong ? C.heart : C.sub, fontSize: 13 }}>
            ✕ {wrong}/{maxWrong}
          </Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ flexGrow: 1, padding: 18 }}>
        <Text style={{ textAlign: 'center', color: C.sub, fontSize: 12.5, marginBottom: 4 }}>
          {i + 1}/{questions.length}
        </Text>
        <View style={{ alignItems: 'center', marginBottom: -12, zIndex: 3 }}>
          <Mascot k={q.kind === 'listen' ? 'tiger_listen' : 'tiger_peek'} width={215} />
        </View>
        <Card style={{ padding: 22, alignItems: 'center', marginBottom: 16, minHeight: 150, justifyContent: 'center' }}>
          <Text style={{ fontSize: 16, fontWeight: '700', color: C.text, textAlign: 'center' }}>{q.prompt[nl]}</Text>
          {q.ko ? <Text style={{ fontSize: 30, fontWeight: '800', color: C.skyDark, marginTop: 10 }}>{q.ko}</Text> : null}
          {q.rom ? <Text style={{ fontSize: 13.5, color: C.sub, marginTop: 3 }}>{q.rom}</Text> : null}
          {q.audio ? (
            <View style={{ marginTop: 12 }}>
              <SpeakerBtn size={44} onPress={() => sayKorean(q.audio!)} />
            </View>
          ) : null}
        </Card>

        {q.options.map((o, idx) => (
          <Option
            key={idx}
            n={idx + 1}
            title={o.title}
            sub={o.sub}
            onPress={picked === null ? () => choose(idx) : undefined}
            state={picked === null ? 'idle' : idx === q.answer ? 'correct' : idx === picked ? 'wrong' : 'dim'}
          />
        ))}
      </ScrollView>

      {picked !== null ? (
        <FeedbackBar ok={right} answer={q.options[q.answer].title} nl={nl} onNext={next} />
      ) : null}
    </Screen>
  );
}

export function CheckpointScreen({ checkpointId }: { checkpointId: string }) {
  const { s, set } = useStore();
  const displayName = useDisplayName();
  const cp = checkpointById(checkpointId);
  const questions = useMemo(
    () => (cp ? buildAssessmentQuestions(cp.track, cp.fromChapter, cp.toChapter, cp.size, s.nl) : []),
    [cp, s.nl],
  );
  if (!cp) return null;

  return (
    <AssessmentRunner
      title={cp.title[s.nl]}
      questions={questions}
      maxWrong={cp.maxWrong}
      xpReward={cp.kind === 'final' ? 200 : 60}
      certTrack={cp.kind === 'final' ? cp.track : undefined}
      onPass={(acc) => {
        const nextPassed = s.checkpointsPassed.includes(cp.id) ? s.checkpointsPassed : [...s.checkpointsPassed, cp.id];
        if (cp.kind === 'final') {
          const exists = s.certificates.some((c) => c.track === cp.track);
          const certs = exists
            ? s.certificates
            : [
                ...s.certificates,
                {
                  id: `cert-${cp.track}-${Date.now()}`,
                  track: cp.track,
                  learnerName: displayName,
                  issuedAt: new Date().toISOString(),
                  score: acc,
                },
              ];
          set({ checkpointsPassed: nextPassed, certificates: certs });
        } else {
          set({ checkpointsPassed: nextPassed });
        }
      }}
    />
  );
}

export function MockExamScreen({ exam, setNum }: { exam: 'TOPIK I' | 'TOPIK II' | 'EPS-TOPIK'; setNum: number }) {
  const { s, set } = useStore();
  const track: Track = exam === 'EPS-TOPIK' ? 'eps' : 'topik';
  const from = exam === 'TOPIK II' ? 61 : 1;
  const to = exam === 'TOPIK I' ? 60 : 150;
  const questions = useMemo(() => buildAssessmentQuestions(track, from, to, 20, s.nl, setNum * 7), [track, from, to, s.nl, setNum]);

  return (
    <AssessmentRunner
      title={`${exam} · Mock #${setNum}`}
      questions={questions}
      maxWrong={6}
      xpReward={50}
      onPass={(acc) => {
        const key = `${exam}:${setNum}`;
        set({ mockDone: { ...s.mockDone, [key]: Math.max(s.mockDone[key] ?? 0, acc) } });
      }}
    />
  );
}

export function ReviewQuizScreen() {
  const { s } = useStore();
  const words = useMemo(() => s.missedWords.map((id) => lookupWordById(id)).filter((x): x is Word => !!x), [s.missedWords]);
  const fallback = useMemo(() => getChapter(s.track, s.currentChapter[s.track]).words, [s.track, s.currentChapter]);
  const pool = words.length ? words : fallback;
  const questions = useMemo<QuizQuestion[]>(
    () =>
      pool.map((w, idx) => {
        const dist = shuffle(fallback.filter((x) => x.ko !== w.ko)).slice(0, 3);
        const sh = shuffleOptions([w, ...dist].map((x) => ({ title: x.m[s.nl] })), 0);
        return {
          id: `rev-${idx}`,
          kind: 'meaning',
          prompt: { id: 'Pilih arti kata yang sedang diulas', en: 'Choose the right meaning' },
          ko: w.ko,
          rom: w.rom,
          audio: w.ko,
          options: sh.options,
          answer: sh.answer,
          wordId: w.id,
        };
      }),
    [pool, fallback, s.nl],
  );

  return <AssessmentRunner title={tr('reviewTitle', s.nl)} questions={questions} maxWrong={Math.max(2, Math.floor(questions.length / 3))} xpReward={30} />;
}

/* ---------- Celebration Complete Screen ---------- */
function formatDurationMmSs(sec: number): string {
  const clamped = Math.max(0, Math.floor(sec));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function CompleteScreen({
  xp,
  acc,
  passed,
  title,
  subtitle,
  certTrack,
  durationSec,
  maxCombo,
  sessionInfo,
  nextAction,
}: {
  xp: number;
  acc: number;
  passed: boolean;
  title: string;
  subtitle: string;
  certTrack?: Track;
  durationSec?: number;
  maxCombo?: number;
  sessionInfo?: { current: number; total: number };
  nextAction?: { label: string; route: Route };
}) {
  const { s } = useStore();
  const nav = useNav();
  const { height } = useScreenSize();
  const nl = s.nl;

  useEffect(() => {
    stopAllSpeech();
    playSfx(passed ? (acc >= 100 ? 'perfect' : 'complete') : 'fail', s.sound);
  }, [passed, acc, s.sound]);

  const timeTag =
    durationSec === undefined
      ? ''
      : durationSec <= 270
        ? (nl === 'id' ? 'Cepat! · Fast!' : 'Fast!')
        : durationSec <= 420
          ? (nl === 'id' ? 'Ritme Bagus!' : 'Great pace!')
          : (nl === 'id' ? 'Fokus Penuh!' : 'Steady!');

  const accTag =
    acc >= 100
      ? (nl === 'id' ? 'Sempurna!' : 'Perfect!')
      : acc >= 80
        ? (nl === 'id' ? 'Bagus sekali! · Well done!' : 'Well done!')
        : (nl === 'id' ? 'Terus semangat!' : 'Good effort!');

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: 24 }} showsVerticalScrollIndicator={false}>
        {passed ? (
          <FullMascot k="tiger_done" maxH={height * 0.36} />
        ) : (
          <View style={{ alignItems: 'center', paddingTop: 54 }}>
            <Mascot k="tiger_study" width={150} />
          </View>
        )}
        <View style={{ paddingHorizontal: 22, marginTop: 10 }}>
          {sessionInfo ? (
            <View style={{ alignItems: 'center', marginBottom: 6 }}>
              <View
                style={{
                  backgroundColor: C.skySoft,
                  borderWidth: 1,
                  borderColor: C.skyPastel,
                  borderRadius: 999,
                  paddingHorizontal: 12,
                  paddingVertical: 4,
                }}
              >
                <Text style={{ fontSize: 12, fontWeight: '800', color: C.skyDark }}>
                  {nl === 'id'
                    ? `Sesi ${sessionInfo.current}/${sessionInfo.total} Selesai!`
                    : `Session ${sessionInfo.current}/${sessionInfo.total} Complete!`}
                </Text>
              </View>
            </View>
          ) : null}

          <Text style={{ fontSize: 27, fontWeight: '900', color: C.skyDark, textAlign: 'center' }}>{title}</Text>
          <Text style={{ fontSize: 14, color: C.sub, textAlign: 'center', marginTop: 5 }}>{subtitle}</Text>

          {/* Total XP Hero Card */}
          <Card
            style={{
              marginTop: 18,
              paddingVertical: 14,
              paddingHorizontal: 18,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: '#FFFBEB',
              borderWidth: 1.5,
              borderColor: '#FDE68A',
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 21,
                  backgroundColor: '#FEF3C7',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name="sparkles" size={22} color="#D97706" />
              </View>
              <View>
                <Text style={{ fontSize: 12, fontWeight: '800', color: '#B45309', letterSpacing: 0.4 }}>
                  TOTAL XP
                </Text>
                <Text style={{ fontSize: 24, fontWeight: '900', color: '#92400E' }}>+{xp} XP</Text>
              </View>
            </View>
            {maxCombo && maxCombo >= 2 ? (
              <View
                style={{
                  backgroundColor: '#FFEDD5',
                  borderRadius: 12,
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  borderWidth: 1,
                  borderColor: '#FDBA74',
                }}
              >
                <Text style={{ fontSize: 12, fontWeight: '900', color: '#EA580C' }}>🔥 Max x{maxCombo}</Text>
              </View>
            ) : null}
          </Card>

          {/* 2-Column Split Summary Card: Elapsed Time + First-Attempt Accuracy */}
          <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
            {durationSec !== undefined ? (
              <Card style={{ flex: 1, padding: 15, alignItems: 'center', borderWidth: 1.5, borderColor: C.skyPastel }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                  <Ionicons name="time-outline" size={16} color={C.skyDark} />
                  <Text style={{ fontSize: 11.5, fontWeight: '800', color: C.skyDark }}>
                    {nl === 'id' ? 'WAKTU' : 'TIME'}
                  </Text>
                </View>
                <Text style={{ fontSize: 25, fontWeight: '900', color: C.text, marginTop: 4 }}>
                  {formatDurationMmSs(durationSec)}
                </Text>
                <Text style={{ fontSize: 12.5, fontWeight: '800', color: C.skyDark, marginTop: 2 }}>{timeTag}</Text>
              </Card>
            ) : null}

            <Card style={{ flex: 1, padding: 15, alignItems: 'center', borderWidth: 1.5, borderColor: passed ? C.greenLine : '#FDA4AF' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                <Ionicons name="checkmark-done-circle-outline" size={16} color={passed ? C.green : C.heart} />
                <Text style={{ fontSize: 11.5, fontWeight: '800', color: passed ? C.green : C.heart }}>
                  {nl === 'id' ? 'AKURASI' : 'ACCURACY'}
                </Text>
              </View>
              <Text style={{ fontSize: 25, fontWeight: '900', color: passed ? C.green : C.heart, marginTop: 4 }}>
                {acc}%
              </Text>
              <Text style={{ fontSize: 12.5, fontWeight: '800', color: passed ? C.green : C.heart, marginTop: 2 }}>
                {accTag}
              </Text>
            </Card>
          </View>
        </View>

        <View style={{ flex: 1, minHeight: 16 }} />
        <View style={{ paddingHorizontal: 22, paddingTop: 16, gap: 10 }}>
          {certTrack ? (
            <CTA
              label={nl === 'id' ? 'Lihat Sertifikat Kelulusan!' : 'View Official Certificate!'}
              icon="ribbon"
              onPress={() => nav.reset({ name: 'certificates' })}
            />
          ) : null}
          {nextAction ? (
            <CTA
              label={nextAction.label}
              icon="play"
              onPress={() => nav.reset(nextAction.route)}
            />
          ) : null}
          {nextAction ? (
            <Pressable
              onPress={() => nav.reset({ name: 'tabs', tab: 'learn' })}
              style={{
                height: 48,
                borderRadius: 24,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: '#FFFFFF',
                borderWidth: 1.5,
                borderColor: C.line,
              }}
            >
              <Text style={{ fontSize: 14.5, fontWeight: '800', color: C.sub }}>
                {nl === 'id' ? 'Kembali ke Peta Bab' : 'Back to Chapter Map'}
              </Text>
            </Pressable>
          ) : (
            <CTA label={tr('continue', nl)} onPress={() => nav.reset({ name: 'tabs', tab: 'learn' })} />
          )}
        </View>
      </ScrollView>
    </View>
  );
}
