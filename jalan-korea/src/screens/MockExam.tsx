// Authentic Official-Format CBT Mock Exam Engine (TOPIK I, TOPIK II, EPS-TOPIK CBT)
// Features: Section countdown timers, OMR question navigator, dual-voice (여자/남자) Listening
// playback with real 2-play limit, visual Korean safety signs/notices/tables/payslips,
// official 200-point grading (1~6급 / EPS PASS ≥110), and full transcript + explanation review.
import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import {
  buildQuickPracticePaper,
  getMockPaper,
  gradeMockExam,
  type AuthenticMockQ,
  type ExamCard,
  type ExamKind,
  type MockExamPaper,
} from '../data/mockExams';
import { useAudioPreloader, type PreloadAudioItem } from '../hooks/useAudioPreloader';
import { clearCbtDraftLocal, loadCbtDraftLocal, useAutoSaveCbtDraft } from '../hooks/useCbtDraft';
import { useNav } from '../nav';
import { playSfx } from '../sfx';
import { useStore } from '../store';
import { C, shadow } from '../theme';
import type { CbtDraftState } from '../types';
import { CTA, Card, Screen, sayKorean, stopAllSpeech } from '../ui';

const CIRCLED = ['①', '②', '③', '④'] as const;
const MAX_PLAYS = 2;

type SpeakerTurn = {
  who: 'f' | 'm' | 'n';
  label: string;
  text: string;
};

/** Splits official Korean listening scripts like "여자: ... 남자: ..." into sequential turns. */
function parseListeningTurns(script: string): SpeakerTurn[] {
  const re = /(여자|남자)\s*:\s*/g;
  const matches: { who: 'f' | 'm'; label: string; start: number; end: number }[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(script)) !== null) {
    matches.push({
      who: m[1] === '여자' ? 'f' : 'm',
      label: m[1],
      start: m.index,
      end: m.index + m[0].length,
    });
  }
  if (!matches.length) {
    return [{ who: 'f', label: '안내', text: script.trim() }];
  }
  const turns: SpeakerTurn[] = [];
  for (let i = 0; i < matches.length; i++) {
    const cur = matches[i];
    const nextStart = i + 1 < matches.length ? matches[i + 1].start : script.length;
    const text = script.slice(cur.end, nextStart).trim();
    if (text) turns.push({ who: cur.who, label: cur.label, text });
  }
  return turns.length ? turns : [{ who: 'f', label: '안내', text: script.trim() }];
}

function fmtClock(sec: number): string {
  const clamped = Math.max(0, sec);
  const mm = Math.floor(clamped / 60);
  const ss = clamped % 60;
  return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}

/* ---------- Visual Korean Exam Stimulus Card (Safety Signs, Notices, Payslips, Tables) ---------- */
function ExamCardView({ card }: { card: ExamCard }) {
  const palette =
    card.accent === 'danger'
      ? { bg: '#FEF2F2', border: '#EF4444', badgeBg: '#DC2626', badgeTx: '#fff', title: '#991B1B' }
      : card.accent === 'warn'
        ? { bg: '#FFFBEB', border: '#F59E0B', badgeBg: '#D97706', badgeTx: '#fff', title: '#92400E' }
        : card.accent === 'safe'
          ? { bg: '#ECFDF5', border: '#10B981', badgeBg: '#059669', badgeTx: '#fff', title: '#065F46' }
          : card.accent === 'info'
            ? { bg: '#EFF6FF', border: '#3B82F6', badgeBg: '#2563EB', badgeTx: '#fff', title: '#1E3A8A' }
            : { bg: '#F8FAFC', border: '#94A3B8', badgeBg: '#475569', badgeTx: '#fff', title: '#1E293B' };

  if (card.kind === 'sign') {
    return (
      <View
        style={{
          marginTop: 12,
          borderRadius: 16,
          backgroundColor: palette.bg,
          borderWidth: 2.5,
          borderColor: palette.border,
          padding: 16,
          alignItems: 'center',
        }}
      >
        {card.badge ? (
          <View style={{ backgroundColor: palette.badgeBg, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 99, marginBottom: 10 }}>
            <Text style={{ fontSize: 11.5, fontWeight: '800', color: palette.badgeTx }}>{card.badge}</Text>
          </View>
        ) : null}
        {card.icon ? <Text style={{ fontSize: 44, marginBottom: 6 }}>{card.icon}</Text> : null}
        <Text style={{ fontSize: 20, fontWeight: '900', color: palette.title, textAlign: 'center' }}>
          {card.title}
        </Text>
        {card.lines.map((line, i) => (
          <Text key={i} style={{ fontSize: 13, fontWeight: '700', color: C.text, textAlign: 'center', marginTop: 6 }}>
            {line}
          </Text>
        ))}
      </View>
    );
  }

  return (
    <View
      style={{
        marginTop: 12,
        borderRadius: 14,
        backgroundColor: palette.bg,
        borderWidth: 1.5,
        borderColor: palette.border,
        overflow: 'hidden',
      }}
    >
      <View style={{ backgroundColor: palette.badgeBg, paddingHorizontal: 14, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ fontSize: 12, fontWeight: '800', color: palette.badgeTx }}>
          {card.badge ?? (card.kind === 'receipt' ? '🧾 영수증' : card.kind === 'table' ? '📊 자료' : '📢 안내문')}
        </Text>
      </View>
      <View style={{ padding: 14 }}>
        <Text style={{ fontSize: 15.5, fontWeight: '800', color: palette.title, marginBottom: 8 }}>
          {card.title}
        </Text>
        {card.lines.map((line, i) => (
          <Text key={i} style={{ fontSize: 13.5, lineHeight: 21, color: C.text, marginTop: i > 0 ? 4 : 0 }}>
            {line}
          </Text>
        ))}
      </View>
    </View>
  );
}

/* ---------- Sequential Dual-Voice CBT Audio Player (여자 f1 / 남자 m1) ---------- */
function ListeningAudioPlayer({
  q,
  playsUsed,
  enforceLimit,
  onStartPlay,
  nl,
}: {
  q: AuthenticMockQ;
  playsUsed: number;
  enforceLimit: boolean;
  onStartPlay: () => void;
  nl: 'id' | 'en';
}) {
  const [playing, setPlaying] = useState(false);
  const [activeTurn, setActiveTurn] = useState<number>(-1);
  const [audioErr, setAudioErr] = useState(false);
  const runRef = useRef(0);
  const turns = useMemo(() => parseListeningTurns(q.audio ?? ''), [q.audio]);
  const locked = enforceLimit && playsUsed >= MAX_PLAYS && !playing;
  const remaining = Math.max(0, MAX_PLAYS - playsUsed);

  const stopPlayback = useCallback(() => {
    runRef.current += 1;
    stopAllSpeech();
    setPlaying(false);
    setActiveTurn(-1);
  }, []);

  useEffect(() => {
    stopPlayback();
    setAudioErr(false);
    return () => {
      runRef.current += 1;
      stopAllSpeech();
    };
  }, [q.id, stopPlayback]);

  const startPlayback = () => {
    if (playing) {
      stopPlayback();
      return;
    }
    if (locked || !turns.length) return;
    setAudioErr(false);
    const myRun = ++runRef.current;
    let countedThisRun = false;
    setPlaying(true);

    const speakStep = (idx: number) => {
      if (runRef.current !== myRun) return;
      if (idx >= turns.length) {
        setPlaying(false);
        setActiveTurn(-1);
        return;
      }
      const turn = turns[idx];
      setActiveTurn(idx);
      sayKorean(turn.text, {
        voice: turn.who === 'm' ? 'm1' : 'f1',
        zone: 'natural',
        rate: 0.92,
        strictAudio: enforceLimit,
        // Only deduct 1 from the official 2/2 play limit once audio actually loads & starts playing!
        onStart: () => {
          if (runRef.current !== myRun) return;
          if (!countedThisRun) {
            countedThisRun = true;
            onStartPlay();
          }
        },
        onFail: () => {
          if (runRef.current !== myRun) return;
          setPlaying(false);
          setActiveTurn(-1);
          setAudioErr(true);
        },
        onDone: () => {
          if (runRef.current !== myRun) return;
          setTimeout(() => speakStep(idx + 1), 360);
        },
      });
    };
    speakStep(0);
  };

  return (
    <View
      style={{
        marginTop: 12,
        borderRadius: 16,
        backgroundColor: playing ? '#EFF6FF' : locked ? '#F1F5F9' : '#F8FAFC',
        borderWidth: 1.5,
        borderColor: playing ? C.skyDark : C.line,
        padding: 14,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
          <Pressable
            onPress={startPlayback}
            disabled={locked}
            style={{
              width: 48,
              height: 48,
              borderRadius: 24,
              backgroundColor: locked ? '#CBD5E1' : playing ? '#EF4444' : C.skyDark,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons name={playing ? 'stop' : 'volume-high'} size={22} color="#fff" />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 14.5, fontWeight: '800', color: locked ? C.muted : C.text }}>
              {playing
                ? (nl === 'id' ? 'Sedang memutar audio ujian...' : 'Playing exam audio...')
                : locked
                  ? (nl === 'id' ? 'Batas putar habis (0/2)' : 'No plays remaining (0/2)')
                  : (nl === 'id' ? 'Putar Audio Mendengar' : 'Play Listening Audio')}
            </Text>
            <Text style={{ fontSize: 12, color: C.sub, marginTop: 2 }}>
              {enforceLimit
                ? (nl === 'id'
                    ? `Batas resmi CBT: ${remaining}/${MAX_PLAYS} kali putar tersisa`
                    : `Official CBT limit: ${remaining}/${MAX_PLAYS} plays left`)
                : (nl === 'id' ? 'Mode ulasan · Putar ulang tanpa batas' : 'Review mode · Unlimited replay')}
            </Text>
          </View>
        </View>
      </View>

      {/* Network / TTS failure retry banner — explicitly reassures learner that 2/2 count was NOT deducted */}
      {audioErr ? (
        <View
          style={{
            marginTop: 10,
            borderRadius: 10,
            backgroundColor: '#FFFBEB',
            borderWidth: 1,
            borderColor: '#FCD34D',
            paddingHorizontal: 10,
            paddingVertical: 7,
          }}
        >
          <Text style={{ fontSize: 12, fontWeight: '700', color: '#92400E' }}>
            ⚠️ {nl === 'id'
              ? 'Gagal memuat audio (jaringan lambat). Kuota 2/2 TIDAK berkurang — ketuk lagi untuk memutar.'
              : 'Audio failed to load (network issue). Your 2/2 play count was NOT deducted — tap to retry.'}
          </Text>
        </View>
      ) : null}

      {/* Active turn speaker pills while playing (does NOT spoil transcript during live exam!) */}
      {turns.length > 1 ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
          {turns.map((t, idx) => {
            const isNow = playing && activeTurn === idx;
            const isPast = playing && activeTurn > idx;
            return (
              <View
                key={idx}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 4,
                  paddingHorizontal: 9,
                  paddingVertical: 4,
                  borderRadius: 99,
                  backgroundColor: isNow ? C.skyDark : isPast ? '#DBEAFE' : '#fff',
                  borderWidth: 1,
                  borderColor: isNow ? C.skyDark : C.line,
                }}
              >
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: isNow ? '#fff' : C.sub }}>
                  {t.who === 'm' ? '👨 남자' : '👩 여자'} {idx + 1}
                </Text>
              </View>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

/* ---------- Main Authentic CBT Mock Exam Screen ---------- */
export function MockExamScreen({ exam, setNum }: { exam: ExamKind; setNum: number }) {
  const { s, set, addXp } = useStore();
  const nav = useNav();
  const nl = s.nl;

  const fullPaper = useMemo(() => getMockPaper(exam, setNum), [exam, setNum]);
  const hasQuickOption = fullPaper.questions.length > 20;

  const [mode, setMode] = useState<'full' | 'quick'>('full');
  const paper: MockExamPaper = useMemo(
    () => (mode === 'quick' && hasQuickOption ? buildQuickPracticePaper(fullPaper) : fullPaper),
    [fullPaper, mode, hasQuickOption],
  );

  const [phase, setPhase] = useState<'intro' | 'exam' | 'result' | 'review'>('intro');
  const [secIdx, setSecIdx] = useState(0);
  const [qIdxInSec, setQIdxInSec] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [playCounts, setPlayCounts] = useState<Record<string, number>>({});
  const [omrOpen, setOmrOpen] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);
  const [reviewFilter, setReviewFilter] = useState<'wrong' | 'all'>('wrong');
  const [secLeft, setSecLeft] = useState(0);
  const examId = `${exam}:${setNum}`;
  const [savedDraft, setSavedDraft] = useState<CbtDraftState | null>(null);
  const savedScoreRef = useRef(false);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  // Load any locally saved CBT draft (24h TTL — survives app close or weak mobile signal!)
  useEffect(() => {
    void loadCbtDraftLocal(examId).then((draft) => {
      if (draft) setSavedDraft(draft);
    });
  }, [examId]);

  const sectionQuestions = useMemo(() => {
    return paper.sections.map((sec) => paper.questions.filter((q) => q.sec === sec.sec));
  }, [paper]);

  const activeSpec = paper.sections[secIdx] ?? paper.sections[0];
  const activeQs = sectionQuestions[secIdx] ?? [];
  const currentQ = activeQs[qIdxInSec];

  // Global 1-based question number across the whole paper
  const globalNumber = useMemo(() => {
    let offset = 0;
    for (let i = 0; i < secIdx; i++) offset += (sectionQuestions[i]?.length ?? 0);
    return offset + qIdxInSec + 1;
  }, [secIdx, qIdxInSec, sectionQuestions]);

  // Sliding-window audio preload (N+1 and N+2) via reusable useAudioPreloader hook (skipped in Data Saver mode)
  const listeningPreloadItems = useMemo<PreloadAudioItem[]>(() => {
    if (activeSpec.sec !== 'L') return [];
    const list: PreloadAudioItem[] = [];
    for (const qItem of activeQs) {
      if (!qItem.audio) continue;
      const turns = parseListeningTurns(qItem.audio);
      turns.forEach((turn, tIdx) => {
        list.push({
          id: `${qItem.id}#${tIdx}`,
          text: turn.text,
          voice: turn.who === 'm' ? 'm1' : 'f1',
          zone: 'natural',
          rate: 0.92,
        });
      });
    }
    return list;
  }, [activeSpec.sec, activeQs]);

  const currentTurnOffset = useMemo(() => {
    if (activeSpec.sec !== 'L') return 0;
    let offset = 0;
    for (let idx = 0; idx < qIdxInSec && idx < activeQs.length; idx++) {
      const a = activeQs[idx]?.audio;
      if (a) offset += parseListeningTurns(a).length;
    }
    return offset;
  }, [activeSpec.sec, activeQs, qIdxInSec]);

  useAudioPreloader(listeningPreloadItems, currentTurnOffset, {
    enabled: phase === 'exam' && activeSpec.sec === 'L',
    dataSaver: s.dataSaver,
    lookahead: 6, // covers current question + N+1 and N+2 multi-turn dialogues
  });

  // Persist active CBT exam progress locally so answers & remaining time never vanish on disconnect
  const liveDraft = useMemo<CbtDraftState | null>(
    () =>
      phase === 'exam' && secLeft > 0
        ? {
            examId,
            mode,
            secIdx,
            qIdxInSec,
            answers,
            remainingSec: secLeft,
            audioPlaysUsed: playCounts,
            updatedAt: Date.now(),
          }
        : null,
    [phase, examId, mode, secIdx, qIdxInSec, answers, secLeft, playCounts],
  );
  useAutoSaveCbtDraft(liveDraft);

  // Finish and grade the exam
  const submitExam = useCallback(() => {
    stopAllSpeech();
    setPhase('result');
    setOmrOpen(false);
    setSavedDraft(null);
    void clearCbtDraftLocal(examId);
    if (!savedScoreRef.current) {
      savedScoreRef.current = true;
      const lQs = paper.questions.filter((q) => q.sec === 'L');
      const rQs = paper.questions.filter((q) => q.sec === 'R');
      const lOk = lQs.filter((q) => answers[q.id] === q.answer).length;
      const rOk = rQs.filter((q) => answers[q.id] === q.answer).length;
      const res = gradeMockExam(exam, lOk, lQs.length, rOk, rQs.length);
      const key = `${exam}:${setNum}`;
      const prev = s.mockDone[key] ?? 0;
      if (res.score200 >= prev) {
        set({ mockDone: { ...s.mockDone, [key]: res.score200 } });
      }
      addXp(res.passed ? 80 : 40);
      playSfx(res.passed ? 'complete' : 'fail', s.sound);
    }
  }, [paper, answers, exam, setNum, examId, s.mockDone, s.sound, set, addXp]);

  // Move to next section or submit if last section
  const advanceSection = useCallback(() => {
    stopAllSpeech();
    if (secIdx + 1 < paper.sections.length) {
      const next = secIdx + 1;
      setSecIdx(next);
      setQIdxInSec(0);
      setOmrOpen(false);
      setSecLeft((paper.sections[next]?.minutes ?? 25) * 60);
      scrollRef.current?.scrollTo({ y: 0, animated: false });
    } else {
      submitExam();
    }
  }, [secIdx, paper.sections, submitExam]);

  // Countdown timer during live exam
  useEffect(() => {
    if (phase !== 'exam') return;
    const t = setInterval(() => {
      setSecLeft((prev) => {
        if (prev <= 1) {
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [phase]);

  // Auto-advance section / auto-submit when timer hits 0
  useEffect(() => {
    if (phase === 'exam' && secLeft === 0) {
      advanceSection();
    }
  }, [phase, secLeft, advanceSection]);

  const startExam = () => {
    savedScoreRef.current = false;
    setSavedDraft(null);
    void clearCbtDraftLocal(examId);
    setAnswers({});
    setPlayCounts({});
    setSecIdx(0);
    setQIdxInSec(0);
    setOmrOpen(false);
    setConfirmExit(false);
    setSecLeft((paper.sections[0]?.minutes ?? 25) * 60);
    setPhase('exam');
  };

  const resumeDraft = () => {
    if (!savedDraft) return;
    savedScoreRef.current = false;
    setMode(savedDraft.mode);
    setSecIdx(savedDraft.secIdx);
    setQIdxInSec(savedDraft.qIdxInSec);
    setAnswers(savedDraft.answers ?? {});
    setPlayCounts(savedDraft.audioPlaysUsed ?? {});
    setSecLeft(Math.max(15, savedDraft.remainingSec));
    setOmrOpen(false);
    setConfirmExit(false);
    setPhase('exam');
  };

  // Compute grade summary for Result & Review screens
  const gradeData = useMemo(() => {
    const lQs = paper.questions.filter((q) => q.sec === 'L');
    const rQs = paper.questions.filter((q) => q.sec === 'R');
    const lOk = lQs.filter((q) => answers[q.id] === q.answer).length;
    const rOk = rQs.filter((q) => answers[q.id] === q.answer).length;
    const res = gradeMockExam(exam, lOk, lQs.length, rOk, rQs.length);
    return { lOk, lTotal: lQs.length, rOk, rTotal: rQs.length, res };
  }, [paper, answers, exam]);

  /* ===================== PHASE 1: OFFICIAL CBT INTRO BRIEFING ===================== */
  if (phase === 'intro') {
    const totalMins = paper.sections.reduce((acc, s0) => acc + s0.minutes, 0);
    return (
      <Screen>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12 }}>
          <Pressable
            onPress={() => nav.back()}
            style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', ...shadow }}
          >
            <Ionicons name="arrow-back" size={20} color={C.text} />
          </Pressable>
          <Text style={{ flex: 1, textAlign: 'center', fontSize: 15, fontWeight: '800', color: C.text }}>
            {fullPaper.code}
          </Text>
          <View style={{ width: 38 }} />
        </View>

        <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 32 }}>
          <Card style={{ padding: 18, borderColor: C.skyPastel, borderWidth: 1.5 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              <View style={{ backgroundColor: C.skySoft, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99 }}>
                <Text style={{ fontSize: 11.5, fontWeight: '800', color: C.skyDark }}>{fullPaper.levelTag[nl]}</Text>
              </View>
              <Text style={{ fontSize: 12, fontWeight: '800', color: C.sub }}>
                {paper.questions.length} {nl === 'id' ? 'Soal' : 'Qs'} · {totalMins} {nl === 'id' ? 'Menit' : 'Min'}
              </Text>
            </View>
            <Text style={{ fontSize: 20, fontWeight: '900', color: C.text, lineHeight: 27 }}>
              {fullPaper.title[nl]}
            </Text>
            <Text style={{ fontSize: 13.5, color: C.sub, marginTop: 6, lineHeight: 20 }}>
              {fullPaper.subtitle[nl]}
            </Text>

            {/* Official Section Structure */}
            <View style={{ marginTop: 14, gap: 8 }}>
              {paper.sections.map((sec, i) => (
                <View
                  key={sec.sec}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    backgroundColor: '#F8FAFC',
                    borderWidth: 1,
                    borderColor: C.line,
                    borderRadius: 12,
                    paddingHorizontal: 12,
                    paddingVertical: 10,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: sec.sec === 'L' ? '#DBEAFE' : '#E0E7FF', alignItems: 'center', justifyContent: 'center' }}>
                      <Ionicons name={sec.sec === 'L' ? 'headset' : 'document-text'} size={14} color={sec.sec === 'L' ? '#1D4ED8' : '#4338CA'} />
                    </View>
                    <Text style={{ fontSize: 14, fontWeight: '800', color: C.text }}>
                      {i + 1}. {sec.label[nl]}
                    </Text>
                  </View>
                  <Text style={{ fontSize: 12.5, fontWeight: '700', color: C.skyDark }}>
                    {sec.count} {nl === 'id' ? 'soal' : 'Qs'} · {sec.minutes} {nl === 'id' ? 'mnt' : 'min'}
                  </Text>
                </View>
              ))}
            </View>

            {/* Passing threshold */}
            <View style={{ marginTop: 12, backgroundColor: '#FFFBEB', borderColor: '#FDE68A', borderWidth: 1, borderRadius: 12, padding: 10 }}>
              <Text style={{ fontSize: 12.5, fontWeight: '700', color: '#92400E' }}>
                🏆 {fullPaper.passRule[nl]}
              </Text>
            </View>
          </Card>

          {/* Full Exam vs Quick 20-Q Mode Selector */}
          {hasQuickOption ? (
            <Card style={{ marginTop: 14, padding: 14 }}>
              <Text style={{ fontSize: 13.5, fontWeight: '800', color: C.text, marginBottom: 10 }}>
                {nl === 'id' ? 'Pilih Mode Simulasi' : 'Choose Exam Mode'}
              </Text>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Pressable
                  onPress={() => setMode('full')}
                  style={{
                    flex: 1,
                    padding: 12,
                    borderRadius: 14,
                    backgroundColor: mode === 'full' ? C.skySoft : '#F8FAFC',
                    borderWidth: 2,
                    borderColor: mode === 'full' ? C.skyDark : C.line,
                  }}
                >
                  <Text style={{ fontSize: 13.5, fontWeight: '800', color: mode === 'full' ? C.skyDark : C.text }}>
                    🎯 {nl === 'id' ? 'Ujian Penuh' : 'Full Official'}
                  </Text>
                  <Text style={{ fontSize: 11.5, color: C.sub, marginTop: 3 }}>
                    {fullPaper.questions.length} {nl === 'id' ? 'soal asli' : 'real Qs'} · {fullPaper.sections.reduce((a, b) => a + b.minutes, 0)}m
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setMode('quick')}
                  style={{
                    flex: 1,
                    padding: 12,
                    borderRadius: 14,
                    backgroundColor: mode === 'quick' ? C.skySoft : '#F8FAFC',
                    borderWidth: 2,
                    borderColor: mode === 'quick' ? C.skyDark : C.line,
                  }}
                >
                  <Text style={{ fontSize: 13.5, fontWeight: '800', color: mode === 'quick' ? C.skyDark : C.text }}>
                    ⚡ {nl === 'id' ? 'Latihan Cepat' : 'Quick Practice'}
                  </Text>
                  <Text style={{ fontSize: 11.5, color: C.sub, marginTop: 3 }}>
                    20 {nl === 'id' ? 'soal inti' : 'core Qs'} · 30m
                  </Text>
                </Pressable>
              </View>
            </Card>
          ) : null}

          {/* Official CBT Rules */}
          <Card style={{ marginTop: 14, padding: 14 }}>
            <Text style={{ fontSize: 13.5, fontWeight: '800', color: C.text, marginBottom: 8 }}>
              {nl === 'id' ? 'Aturan Ruang Ujian CBT' : 'Real CBT Exam Rules'}
            </Text>
            {[
              nl === 'id'
                ? '⏱️ Timer hitung mundur berjalan per bagian (otomatis pindah saat waktu habis).'
                : '⏱️ Countdown timer runs per section (auto-advances when time expires).',
              nl === 'id'
                ? '🎧 Audio Mendengar memakai suara pria & wanita asli, maksimal 2 kali putar per soal.'
                : '🎧 Listening uses dual male & female voices, limited to 2 plays per question.',
              nl === 'id'
                ? '📋 Gunakan peta OMR di kanan atas untuk melompat antar nomor soal dengan bebas.'
                : '📋 Use the OMR sheet button at top-right to jump to any question freely.',
              nl === 'id'
                ? '💡 Kunci jawaban, transkrip audio & pembahasan lengkap muncul setelah ujian selesai.'
                : '💡 Answer key, full audio transcripts & explanations unlock after submitting.',
            ].map((rule, i) => (
              <Text key={i} style={{ fontSize: 12.5, color: C.sub, lineHeight: 19, marginTop: i ? 5 : 0 }}>
                {rule}
              </Text>
            ))}
          </Card>

          {savedDraft ? (
            <Card style={{ marginTop: 16, padding: 14, backgroundColor: '#ECFDF5', borderWidth: 1.5, borderColor: C.green }}>
              <Text style={{ fontSize: 13.5, fontWeight: '800', color: '#065F46' }}>
                💾 {nl === 'id' ? 'Ujian Tersimpan Ditemukan' : 'Saved Exam In Progress'}
              </Text>
              <Text style={{ fontSize: 12, color: '#047857', marginTop: 3 }}>
                {nl === 'id'
                  ? `Terjawab ${Object.keys(savedDraft.answers ?? {}).length} soal · Sisa waktu ${fmtClock(savedDraft.remainingSec)}`
                  : `${Object.keys(savedDraft.answers ?? {}).length} answered · ${fmtClock(savedDraft.remainingSec)} remaining`}
              </Text>
              <CTA
                label={nl === 'id' ? 'Lanjutkan Ujian Tersimpan' : 'Resume Saved Exam'}
                icon="play"
                onPress={resumeDraft}
                style={{ marginTop: 10 }}
              />
            </Card>
          ) : null}

          <CTA
            label={
              savedDraft
                ? (nl === 'id' ? 'Mulai Ulang dari Awal' : 'Start Fresh Exam')
                : (nl === 'id' ? 'Mulai Ujian CBT Sekarang' : 'Start Official CBT Exam')
            }
            icon="play"
            onPress={startExam}
            style={{ marginTop: 14 }}
          />
        </ScrollView>
      </Screen>
    );
  }

  /* ===================== PHASE 2: LIVE CBT EXAM RUNNER ===================== */
  if (phase === 'exam' && currentQ) {
    const answeredInSec = activeQs.filter((q) => answers[q.id] !== undefined).length;
    const isLastInSec = qIdxInSec === activeQs.length - 1;
    const isLastSection = secIdx === paper.sections.length - 1;
    const chosen = answers[currentQ.id];
    const urgent = secLeft <= 120;

    return (
      <Screen>
        {/* Top CBT Bar */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: 14,
            paddingVertical: 10,
            backgroundColor: '#fff',
            borderBottomWidth: 1,
            borderBottomColor: C.line,
            gap: 8,
          }}
        >
          <Pressable
            onPress={() => setConfirmExit(true)}
            style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' }}
          >
            <Ionicons name="close" size={19} color={C.text} />
          </Pressable>

          <View style={{ flex: 1 }}>
            <Text numberOfLines={1} style={{ fontSize: 12, fontWeight: '800', color: C.skyDark }}>
              {exam} · {activeSpec.label[nl]}
            </Text>
            <Text style={{ fontSize: 11, color: C.sub, fontWeight: '600' }}>
              {nl === 'id' ? `Nomor ${globalNumber} / ${paper.questions.length}` : `Question ${globalNumber} / ${paper.questions.length}`}
            </Text>
          </View>

          {/* Countdown Timer */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
              backgroundColor: urgent ? '#FEE2E2' : '#F1F5F9',
              paddingHorizontal: 10,
              paddingVertical: 6,
              borderRadius: 99,
            }}
          >
            <Ionicons name="time-outline" size={14} color={urgent ? '#DC2626' : C.text} />
            <Text style={{ fontSize: 13, fontWeight: '900', color: urgent ? '#DC2626' : C.text }}>
              {fmtClock(secLeft)}
            </Text>
          </View>

          {/* OMR Toggle */}
          <Pressable
            onPress={() => setOmrOpen((v) => !v)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
              backgroundColor: omrOpen ? C.skyDark : C.skySoft,
              paddingHorizontal: 10,
              paddingVertical: 6,
              borderRadius: 99,
            }}
          >
            <Ionicons name="grid" size={13} color={omrOpen ? '#fff' : C.skyDark} />
            <Text style={{ fontSize: 12, fontWeight: '800', color: omrOpen ? '#fff' : C.skyDark }}>
              {answeredInSec}/{activeQs.length}
            </Text>
          </Pressable>
        </View>

        {/* Exit Confirmation Inline Banner */}
        {confirmExit ? (
          <View style={{ backgroundColor: '#FEF2F2', paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#FECACA', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <Text style={{ flex: 1, fontSize: 12.5, fontWeight: '700', color: '#991B1B' }}>
              {nl === 'id' ? 'Keluar dari ujian? Jawaban belum tersimpan.' : 'Leave this exam? Unsubmitted answers will be lost.'}
            </Text>
            <Pressable onPress={() => setConfirmExit(false)} style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, backgroundColor: '#fff' }}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: C.text }}>{nl === 'id' ? 'Lanjut' : 'Stay'}</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                stopAllSpeech();
                nav.back();
              }}
              style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, backgroundColor: '#DC2626' }}
            >
              <Text style={{ fontSize: 12, fontWeight: '800', color: '#fff' }}>{nl === 'id' ? 'Keluar' : 'Exit'}</Text>
            </Pressable>
          </View>
        ) : null}

        {/* Collapsible OMR Answer Grid */}
        {omrOpen ? (
          <View style={{ backgroundColor: '#F8FAFC', borderBottomWidth: 1, borderBottomColor: C.line, padding: 14 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <Text style={{ fontSize: 12.5, fontWeight: '800', color: C.text }}>
                OMR · {activeSpec.label[nl]} ({answeredInSec}/{activeQs.length})
              </Text>
              <Text style={{ fontSize: 11, color: C.sub }}>
                {nl === 'id' ? 'Ketuk nomor untuk lompat' : 'Tap a number to jump'}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {activeQs.map((item, idx) => {
                const isCur = idx === qIdxInSec;
                const isAns = answers[item.id] !== undefined;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => {
                      stopAllSpeech();
                      setQIdxInSec(idx);
                      setOmrOpen(false);
                      scrollRef.current?.scrollTo({ y: 0, animated: false });
                    }}
                    style={{
                      width: 36,
                      height: 34,
                      borderRadius: 9,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: isCur ? C.skyDark : isAns ? '#DBEAFE' : '#fff',
                      borderWidth: 1.5,
                      borderColor: isCur ? C.skyDark : isAns ? C.sky : C.line,
                    }}
                  >
                    <Text style={{ fontSize: 12.5, fontWeight: '800', color: isCur ? '#fff' : isAns ? C.skyDark : C.sub }}>
                      {idx + 1}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}

        {/* Question Sheet */}
        <ScrollView ref={scrollRef} contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
          {/* Section Tag + Official Stem */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <View style={{ backgroundColor: currentQ.sec === 'L' ? '#DBEAFE' : '#E0E7FF', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99 }}>
              <Text style={{ fontSize: 11.5, fontWeight: '800', color: currentQ.sec === 'L' ? '#1D4ED8' : '#4338CA' }}>
                Q{globalNumber} · {currentQ.tag ?? (currentQ.sec === 'L' ? '듣기' : '읽기')}
              </Text>
            </View>
          </View>

          {currentQ.stem ? (
            <Text style={{ fontSize: 13, fontWeight: '700', color: C.sub, marginBottom: 4, lineHeight: 19 }}>
              {currentQ.stem}
            </Text>
          ) : null}

          {/* Listening Player OR Reading Card/Passage */}
          {currentQ.sec === 'L' ? (
            <ListeningAudioPlayer
              q={currentQ}
              playsUsed={playCounts[currentQ.id] ?? 0}
              enforceLimit
              onStartPlay={() => setPlayCounts((prev) => ({ ...prev, [currentQ.id]: (prev[currentQ.id] ?? 0) + 1 }))}
              nl={nl}
            />
          ) : null}

          {currentQ.card ? <ExamCardView card={currentQ.card} /> : null}

          {currentQ.passage ? (
            <View
              style={{
                marginTop: 12,
                backgroundColor: '#fff',
                borderRadius: 14,
                borderWidth: 1.5,
                borderColor: '#CBD5E1',
                padding: 16,
                ...shadow,
              }}
            >
              <Text style={{ fontSize: 16, lineHeight: 26, color: C.text, fontWeight: '500' }}>
                {currentQ.passage}
              </Text>
            </View>
          ) : null}

          {/* Question Prompt */}
          <Text style={{ fontSize: 16.5, fontWeight: '800', color: C.text, marginTop: 16, marginBottom: 12, lineHeight: 24 }}>
            {globalNumber}. {currentQ.prompt[nl]}
          </Text>

          {/* 4 Official Circled Choices ① ② ③ ④ */}
          <View style={{ gap: 10 }}>
            {currentQ.options.map((opt, idx) => {
              const selected = chosen === idx;
              return (
                <Pressable
                  key={idx}
                  onPress={() => setAnswers((prev) => ({ ...prev, [currentQ.id]: idx }))}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    padding: 14,
                    borderRadius: 14,
                    backgroundColor: selected ? C.skySoft : '#fff',
                    borderWidth: 2,
                    borderColor: selected ? C.skyDark : C.line,
                    ...shadow,
                  }}
                >
                  <Text style={{ fontSize: 18, fontWeight: '900', color: selected ? C.skyDark : C.sub, marginRight: 10 }}>
                    {CIRCLED[idx]}
                  </Text>
                  <Text style={{ flex: 1, fontSize: 15.5, fontWeight: selected ? '800' : '600', color: C.text, lineHeight: 22 }}>
                    {opt}
                  </Text>
                  {selected ? <Ionicons name="checkmark-circle" size={20} color={C.skyDark} /> : null}
                </Pressable>
              );
            })}
          </View>
        </ScrollView>

        {/* Bottom CBT Navigation Footer */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            paddingHorizontal: 16,
            paddingVertical: 12,
            backgroundColor: '#fff',
            borderTopWidth: 1,
            borderTopColor: C.line,
          }}
        >
          <Pressable
            disabled={qIdxInSec === 0}
            onPress={() => {
              stopAllSpeech();
              setQIdxInSec((i) => Math.max(0, i - 1));
              scrollRef.current?.scrollTo({ y: 0, animated: false });
            }}
            style={{
              paddingHorizontal: 16,
              paddingVertical: 13,
              borderRadius: 14,
              backgroundColor: qIdxInSec === 0 ? '#F1F5F9' : '#E2E8F0',
              opacity: qIdxInSec === 0 ? 0.5 : 1,
            }}
          >
            <Text style={{ fontSize: 14, fontWeight: '800', color: C.text }}>
              ← {nl === 'id' ? 'Sebelumnya' : 'Prev'}
            </Text>
          </Pressable>

          {!isLastInSec ? (
            <Pressable
              onPress={() => {
                stopAllSpeech();
                setQIdxInSec((i) => i + 1);
                scrollRef.current?.scrollTo({ y: 0, animated: false });
              }}
              style={{
                flex: 1,
                paddingVertical: 13,
                borderRadius: 14,
                backgroundColor: C.skyDark,
                alignItems: 'center',
              }}
            >
              <Text style={{ fontSize: 14.5, fontWeight: '800', color: '#fff' }}>
                {nl === 'id' ? 'Soal Berikutnya →' : 'Next Question →'}
              </Text>
            </Pressable>
          ) : !isLastSection ? (
            <Pressable
              onPress={advanceSection}
              style={{
                flex: 1,
                paddingVertical: 13,
                borderRadius: 14,
                backgroundColor: '#4F46E5',
                alignItems: 'center',
              }}
            >
              <Text style={{ fontSize: 14.5, fontWeight: '800', color: '#fff' }}>
                {nl === 'id' ? `Lanjut ke ${paper.sections[secIdx + 1]?.label.id} →` : `Next: ${paper.sections[secIdx + 1]?.label.en} →`}
              </Text>
            </Pressable>
          ) : (
            <Pressable
              onPress={submitExam}
              style={{
                flex: 1,
                paddingVertical: 13,
                borderRadius: 14,
                backgroundColor: C.green,
                alignItems: 'center',
              }}
            >
              <Text style={{ fontSize: 14.5, fontWeight: '900', color: '#fff' }}>
                ✓ {nl === 'id' ? 'Kumpulkan Jawaban' : 'Submit Exam'}
              </Text>
            </Pressable>
          )}
        </View>
      </Screen>
    );
  }

  /* ===================== PHASE 3: OFFICIAL SCORE REPORT ===================== */
  if (phase === 'result') {
    const { lOk, lTotal, rOk, rTotal, res } = gradeData;
    const wrongCount = paper.questions.filter((q) => answers[q.id] !== q.answer).length;

    return (
      <Screen>
        <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 36 }}>
          <Card style={{ padding: 20, alignItems: 'center', borderWidth: 2, borderColor: res.passed ? C.green : '#F59E0B' }}>
            <View
              style={{
                paddingHorizontal: 14,
                paddingVertical: 5,
                borderRadius: 99,
                backgroundColor: res.passed ? C.greenBg : '#FEF3C7',
              }}
            >
              <Text style={{ fontSize: 13, fontWeight: '900', color: res.passed ? C.green : '#B45309' }}>
                {res.gradeBadge}
              </Text>
            </View>

            <Text style={{ fontSize: 48, fontWeight: '900', color: C.text, marginTop: 10 }}>
              {res.score200}
              <Text style={{ fontSize: 20, fontWeight: '700', color: C.sub }}> / 200</Text>
            </Text>
            <Text style={{ fontSize: 15, fontWeight: '800', color: res.passed ? C.green : '#B45309', marginTop: 4, textAlign: 'center' }}>
              {res.gradeLabel[nl]}
            </Text>
            <Text style={{ fontSize: 12.5, color: C.sub, marginTop: 4 }}>
              {fullPaper.code} · {nl === 'id' ? 'Akurasi' : 'Accuracy'} {res.pct}% · +{res.passed ? 80 : 40} XP
            </Text>

            {/* Section Subscores */}
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 18, width: '100%' }}>
              <View style={{ flex: 1, backgroundColor: '#EFF6FF', borderRadius: 14, padding: 12, alignItems: 'center' }}>
                <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#1D4ED8' }}>
                  🎧 {nl === 'id' ? 'Mendengar' : 'Listening'}
                </Text>
                <Text style={{ fontSize: 22, fontWeight: '900', color: C.text, marginTop: 4 }}>
                  {res.l100}<Text style={{ fontSize: 12, color: C.sub }}>/100</Text>
                </Text>
                <Text style={{ fontSize: 11.5, color: C.sub, marginTop: 2 }}>
                  {lOk}/{lTotal} {nl === 'id' ? 'benar' : 'correct'}
                </Text>
              </View>
              <View style={{ flex: 1, backgroundColor: '#EEF2FF', borderRadius: 14, padding: 12, alignItems: 'center' }}>
                <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#4338CA' }}>
                  📖 {nl === 'id' ? 'Membaca' : 'Reading'}
                </Text>
                <Text style={{ fontSize: 22, fontWeight: '900', color: C.text, marginTop: 4 }}>
                  {res.r100}<Text style={{ fontSize: 12, color: C.sub }}>/100</Text>
                </Text>
                <Text style={{ fontSize: 11.5, color: C.sub, marginTop: 2 }}>
                  {rOk}/{rTotal} {nl === 'id' ? 'benar' : 'correct'}
                </Text>
              </View>
            </View>
          </Card>

          {/* Review & Retake Actions */}
          <View style={{ marginTop: 16, gap: 10 }}>
            {wrongCount > 0 ? (
              <CTA
                label={nl === 'id' ? `Pelajari Soal Salah (${wrongCount} Soal)` : `Review Mistakes (${wrongCount} Qs)`}
                icon="alert-circle"
                onPress={() => {
                  setReviewFilter('wrong');
                  setPhase('review');
                }}
              />
            ) : null}
            <Pressable
              onPress={() => {
                setReviewFilter('all');
                setPhase('review');
              }}
              style={{
                paddingVertical: 14,
                borderRadius: 16,
                backgroundColor: '#fff',
                borderWidth: 1.5,
                borderColor: C.skyDark,
                alignItems: 'center',
              }}
            >
              <Text style={{ fontSize: 15, fontWeight: '800', color: C.skyDark }}>
                📖 {nl === 'id' ? 'Lihat Semua Transkrip & Pembahasan' : 'Review All Transcripts & Explanations'}
              </Text>
            </Pressable>
            <Pressable
              onPress={startExam}
              style={{
                paddingVertical: 13,
                borderRadius: 16,
                backgroundColor: '#F1F5F9',
                alignItems: 'center',
              }}
            >
              <Text style={{ fontSize: 14, fontWeight: '700', color: C.text }}>
                ↻ {nl === 'id' ? 'Ulangi Ujian Ini' : 'Retake This Exam'}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => nav.back()}
              style={{ paddingVertical: 10, alignItems: 'center' }}
            >
              <Text style={{ fontSize: 14, fontWeight: '700', color: C.sub }}>
                {nl === 'id' ? 'Kembali ke Daftar Tryout' : 'Back to Mock Exams'}
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </Screen>
    );
  }

  /* ===================== PHASE 4: FULL TRANSCRIPT & EXPLANATION REVIEW ===================== */
  const reviewItems = paper.questions
    .map((q, idx) => ({ q, num: idx + 1, chosen: answers[q.id], isCorrect: answers[q.id] === q.answer }))
    .filter((item) => (reviewFilter === 'wrong' ? !item.isCorrect : true));

  return (
    <Screen>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: 14,
          paddingVertical: 10,
          backgroundColor: '#fff',
          borderBottomWidth: 1,
          borderBottomColor: C.line,
          gap: 10,
        }}
      >
        <Pressable
          onPress={() => {
            stopAllSpeech();
            setPhase('result');
          }}
          style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' }}
        >
          <Ionicons name="arrow-back" size={19} color={C.text} />
        </Pressable>
        <Text style={{ flex: 1, fontSize: 15, fontWeight: '800', color: C.text }}>
          {reviewFilter === 'wrong'
            ? (nl === 'id' ? `Pembahasan Salah (${reviewItems.length})` : `Mistake Review (${reviewItems.length})`)
            : (nl === 'id' ? `Semua Pembahasan (${reviewItems.length})` : `Full Review (${reviewItems.length})`)}
        </Text>
        <Pressable
          onPress={() => setReviewFilter((f) => (f === 'wrong' ? 'all' : 'wrong'))}
          style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 99, backgroundColor: C.skySoft }}
        >
          <Text style={{ fontSize: 11.5, fontWeight: '800', color: C.skyDark }}>
            {reviewFilter === 'wrong' ? (nl === 'id' ? 'Semua' : 'Show All') : (nl === 'id' ? 'Salah saja' : 'Wrong Only')}
          </Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 36, gap: 14 }}>
        {reviewItems.map(({ q, num, chosen, isCorrect }) => (
          <Card key={q.id} style={{ padding: 15, borderWidth: 1.5, borderColor: isCorrect ? C.greenLine : '#FECACA' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
              <Text style={{ fontSize: 12.5, fontWeight: '800', color: C.skyDark }}>
                Q{num} · {q.tag ?? (q.sec === 'L' ? '듣기' : '읽기')}
              </Text>
              <View style={{ paddingHorizontal: 9, paddingVertical: 3, borderRadius: 99, backgroundColor: isCorrect ? C.greenBg : '#FEE2E2' }}>
                <Text style={{ fontSize: 11, fontWeight: '800', color: isCorrect ? C.green : '#DC2626' }}>
                  {isCorrect ? (nl === 'id' ? '✓ Benar' : '✓ Correct') : (nl === 'id' ? '✕ Salah' : '✕ Wrong')}
                </Text>
              </View>
            </View>

            {/* Audio player + full revealed Korean transcript */}
            {q.sec === 'L' && q.audio ? (
              <View>
                <ListeningAudioPlayer q={q} playsUsed={0} enforceLimit={false} onStartPlay={() => {}} nl={nl} />
                <View style={{ marginTop: 8, backgroundColor: '#F8FAFC', borderRadius: 10, padding: 10, borderWidth: 1, borderColor: C.line }}>
                  <Text style={{ fontSize: 11, fontWeight: '800', color: C.sub, marginBottom: 3 }}>
                    📝 {nl === 'id' ? 'Transkrip Audio (대본)' : 'Audio Transcript (대본)'}
                  </Text>
                  <Text style={{ fontSize: 14, lineHeight: 21, color: C.text }}>{q.audio}</Text>
                </View>
              </View>
            ) : null}

            {q.card ? <ExamCardView card={q.card} /> : null}

            {q.passage ? (
              <View style={{ marginTop: 8, backgroundColor: '#F8FAFC', borderRadius: 10, padding: 12, borderWidth: 1, borderColor: C.line }}>
                <Text style={{ fontSize: 14.5, lineHeight: 22, color: C.text }}>{q.passage}</Text>
              </View>
            ) : null}

            <Text style={{ fontSize: 15, fontWeight: '800', color: C.text, marginTop: 10, marginBottom: 8 }}>
              {q.prompt[nl]}
            </Text>

            <View style={{ gap: 6 }}>
              {q.options.map((opt, idx) => {
                const isAns = idx === q.answer;
                const isPicked = idx === chosen;
                const bg = isAns ? C.greenBg : isPicked && !isAns ? '#FEE2E2' : '#F8FAFC';
                const bd = isAns ? C.green : isPicked && !isAns ? '#EF4444' : C.line;
                return (
                  <View
                    key={idx}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      paddingHorizontal: 11,
                      paddingVertical: 9,
                      borderRadius: 10,
                      backgroundColor: bg,
                      borderWidth: 1.5,
                      borderColor: bd,
                    }}
                  >
                    <Text style={{ fontSize: 15, fontWeight: '800', color: isAns ? C.green : isPicked ? '#DC2626' : C.sub, marginRight: 8 }}>
                      {CIRCLED[idx]}
                    </Text>
                    <Text style={{ flex: 1, fontSize: 14, fontWeight: isAns || isPicked ? '700' : '500', color: C.text }}>
                      {opt}
                    </Text>
                    {isAns ? <Text style={{ fontSize: 11, fontWeight: '800', color: C.green }}>✓</Text> : null}
                    {isPicked && !isAns ? <Text style={{ fontSize: 11, fontWeight: '800', color: '#DC2626' }}>✕</Text> : null}
                  </View>
                );
              })}
            </View>

            {/* Explanation Box */}
            <View style={{ marginTop: 10, backgroundColor: '#FFFBEB', borderRadius: 10, padding: 10, borderWidth: 1, borderColor: '#FDE68A' }}>
              <Text style={{ fontSize: 13, lineHeight: 19, color: '#78350F', fontWeight: '600' }}>
                💡 {q.explain[nl]}
              </Text>
            </View>
          </Card>
        ))}
      </ScrollView>
    </Screen>
  );
}
