// 6-Node Multi-Session Lesson Player for Jalan Korea (Ch. 3..150).
// Supports:
// - Grammar Mini Card (learn_a, learn_b) & K-Drama/Real-Life Dialogue Intro (story)
// - All 6 Core Exercise Types (translation_blank, vocab_choice/vocab_picture, listen_blank, sentence_choice, 5-pair matching_pairs, meme_sentence)
// - Zero-Duplication Shuffle Bag (`usedInNode` Set)
// - Forced Mistake Review (`PREVIOUS MISTAKE` queue — session ends ONLY when empty; accuracy from 1st attempts only)
// - Multiple Accepted Answers (`Another possible answer` feedback banner)
// - Combo Badge (`Combo x2!`), Exit Confirmation Modal (`Oh no! Don't go!` with teary 3D tiger), Alternating M/F Cached Audio
import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Image, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { SpeakerAvatar } from '../components/SpeakerAvatar';
import { getChapter } from '../data/courses';
import { prefetchKoreanAudio } from '../googleTts';
import { tr } from '../i18n';
import { IMG } from '../images';
import {
  CHAPTER_NODES,
  buildNodeSession,
  computeFirstAttemptAccuracy,
  evaluateSentenceAnswer,
  initQuizSession,
  recordAndAdvanceSession,
  voiceForIndex,
} from '../lib/quizEngine';
import { shuffle } from '../lib/shuffle';
import { useNav } from '../nav';
import { playSfx, preloadSfx } from '../sfx';
import { useStore } from '../store';
import { C, shadow } from '../theme';
import { TRACK_META, type Chapter, type NL, type Track } from '../types';
import type {
  GrammarCard,
  ListenBlankPayload,
  MatchingPairsPayload,
  MemeSentencePayload,
  QuizQuestion,
  SentenceChoicePayload,
  TranslationBlankPayload,
  VocabChoicePayload,
} from '../types/quizEngine';
import {
  BigRound,
  Block,
  CTA,
  Card,
  Mascot,
  Option,
  Progress,
  RoundIcon,
  Screen,
  SpeakerBtn,
  Tap,
  sayKorean,
  stopAllSpeech,
} from '../ui';

/* ---------- Exit Confirmation Modal ("Oh no! Don't go!") ---------- */
function ExitConfirmModal({
  visible,
  nl,
  onStay,
  onQuit,
}: {
  visible: boolean;
  nl: NL;
  onStay: () => void;
  onQuit: () => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onStay}>
      <View
        style={{
          flex: 1,
          backgroundColor: 'rgba(15, 23, 42, 0.48)',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
        }}
      >
        <View
          style={{
            width: '100%',
            maxWidth: 360,
            backgroundColor: '#FFFFFF',
            borderRadius: 28,
            padding: 24,
            alignItems: 'center',
            borderWidth: 2,
            borderColor: C.skyPastel,
            ...shadow,
          }}
        >
          <View
            style={{
              width: 148,
              height: 148,
              borderRadius: 74,
              backgroundColor: C.skySoft,
              overflow: 'hidden',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 14,
              borderWidth: 3,
              borderColor: '#FFFFFF',
              ...shadow,
            }}
          >
            <Image
              source={IMG.tiger_sad.src}
              style={{ width: 148, height: 148 }}
              resizeMode="cover"
            />
          </View>

          <Text style={{ fontSize: 22, fontWeight: '900', color: C.text, textAlign: 'center' }}>
            Oh no! Don&apos;t go!
          </Text>
          <Text style={{ fontSize: 14.5, color: C.sub, textAlign: 'center', marginTop: 8, lineHeight: 21 }}>
            {nl === 'id'
              ? 'Kalau kamu keluar sekarang, progres sesi ini akan hilang! Lanjutkan belajar sebentar lagi ya?'
              : 'If you leave now, your progress in this session will be lost! Keep going just a bit more?'}
          </Text>

          <View style={{ width: '100%', marginTop: 20, gap: 10 }}>
            <CTA
              label={nl === 'id' ? 'Lanjutkan Belajar' : 'Keep Learning'}
              arrow={false}
              onPress={onStay}
            />
            <Pressable
              onPress={onQuit}
              style={({ pressed }) => ({
                height: 48,
                borderRadius: 24,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: pressed ? '#FFE4E6' : '#FFF1F2',
                borderWidth: 1.5,
                borderColor: '#FDA4AF',
              })}
            >
              <Text style={{ fontSize: 15, fontWeight: '800', color: C.heart }}>
                {nl === 'id' ? 'Keluar' : 'Quit Session'}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

/* ---------- Feedback Bottom Sheet (Supports "Another possible answer") ---------- */
function SessionFeedbackBar({
  ok,
  isAlternative,
  answer,
  nl,
  willRetry,
  onNext,
}: {
  ok: boolean;
  isAlternative?: boolean;
  answer?: string;
  nl: NL;
  willRetry?: boolean;
  onNext: () => void;
}) {
  return (
    <View style={{ paddingHorizontal: 20, paddingBottom: 18, paddingTop: 6 }}>
      <View
        style={{
          backgroundColor: ok ? C.greenBg : '#FFF1F2',
          borderWidth: 1.5,
          borderColor: ok ? C.greenLine : '#FDA4AF',
          borderRadius: 16,
          paddingVertical: 11,
          paddingHorizontal: 14,
          marginBottom: 10,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons
            name={ok ? 'checkmark-circle' : 'close-circle'}
            size={21}
            color={ok ? C.green : C.heart}
          />
          <Text
            style={{
              color: ok ? C.green : C.heart,
              fontWeight: '800',
              fontSize: 15,
              marginLeft: 7,
              flexShrink: 1,
            }}
          >
            {ok
              ? isAlternative
                ? 'Another possible answer!'
                : tr('correct', nl)
              : `${tr('wrong', nl)} ${answer ?? ''}`}
          </Text>
        </View>
        {ok && isAlternative && answer ? (
          <Text style={{ color: '#2E7D56', fontSize: 12.5, textAlign: 'center', marginTop: 4, fontWeight: '600' }}>
            {nl === 'id' ? `Bentuk utama: ${answer}` : `Primary form: ${answer}`}
          </Text>
        ) : null}
        {!ok && willRetry ? (
          <Text style={{ color: '#BE123C', fontSize: 12, textAlign: 'center', marginTop: 4, fontWeight: '600' }}>
            {nl === 'id'
              ? 'Soal ini akan muncul kembali di akhir sesi (PREVIOUS MISTAKE).'
              : 'This question will return at the end (PREVIOUS MISTAKE).'}
          </Text>
        ) : null}
      </View>
      <CTA label={tr('continue', nl)} arrow={false} onPress={onNext} />
    </View>
  );
}

/* ---------- 0. Grammar Mini Card (Intro for learn_a & learn_b) ---------- */
function GrammarMiniCardView({
  card,
  nl,
  onStart,
}: {
  card: GrammarCard;
  nl: NL;
  onStart: () => void;
}) {
  return (
    <View style={{ flex: 1, justifyContent: 'center' }}>
      <View style={{ alignItems: 'center', marginBottom: -12, zIndex: 3 }}>
        <Mascot k="tiger_peek" width={168} />
      </View>
      <Card style={{ padding: 18 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
          <View style={{ backgroundColor: C.skySoft, borderRadius: 12, paddingHorizontal: 11, paddingVertical: 4 }}>
            <Text style={{ fontSize: 11.5, fontWeight: '800', color: C.skyDark, letterSpacing: 0.4 }}>
              🎓 {nl === 'id' ? 'KARTU TATA BAHASA MINI' : 'GRAMMAR MINI CARD'}
            </Text>
          </View>
        </View>

        <View
          style={{
            backgroundColor: '#EEF6FE',
            borderWidth: 1.5,
            borderColor: C.skyPastel,
            borderRadius: 16,
            paddingVertical: 10,
            paddingHorizontal: 14,
            alignItems: 'center',
          }}
        >
          <Text style={{ fontSize: 21, fontWeight: '900', color: C.skyDark, textAlign: 'center' }}>
            {card.pattern}
          </Text>
        </View>

        <Text style={{ fontSize: 16.5, fontWeight: '800', color: C.text, marginTop: 12 }}>
          {nl === 'id' ? card.titleId : card.titleEn}
        </Text>
        <Text style={{ fontSize: 13.5, color: C.sub, marginTop: 4, lineHeight: 20 }}>
          {nl === 'id' ? card.explanationId : card.explanationEn}
        </Text>

        <View style={{ marginTop: 12, gap: 7 }}>
          {card.examples.slice(0, 3).map((ex, idx) => (
            <Tap
              key={idx}
              onPress={() => sayKorean(ex.ko, { voice: voiceForIndex(idx), zone: 'natural' })}
            >
              <View
                style={{
                  backgroundColor: C.bg,
                  borderRadius: 14,
                  padding: 10,
                  borderWidth: 1,
                  borderColor: C.line,
                  flexDirection: 'row',
                  alignItems: 'center',
                }}
              >
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 15, fontWeight: '800', color: C.text }}>{ex.ko}</Text>
                  <Text style={{ fontSize: 12, color: C.sub, marginTop: 2 }}>
                    {nl === 'id' ? ex.id : ex.en}
                  </Text>
                </View>
                <Ionicons name="volume-high" size={19} color={C.skyDark} style={{ marginLeft: 8 }} />
              </View>
            </Tap>
          ))}
        </View>
      </Card>
      <CTA
        label={nl === 'id' ? 'Mulai Latihan!' : 'Start Exercises!'}
        onPress={onStart}
        style={{ marginTop: 14 }}
      />
    </View>
  );
}

/* ---------- 0b. K-Drama / Real-Life Story Intro (Node 6 `story`) ---------- */
function StoryDialogueIntro({
  ch,
  nl,
  onStartQuiz,
}: {
  ch: Chapter;
  nl: NL;
  onStartQuiz: () => void;
}) {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const [showMeaning, setShowMeaning] = useState(true);
  const lines = ch.dialogue;

  const playLine = (idx: number) => {
    const line = lines[idx];
    if (!line) return;
    setActiveIdx(idx);
    sayKorean(line.ko, {
      voice: line.voice,
      zone: 'natural',
      onDone: () => setActiveIdx(null),
    });
  };

  return (
    <View style={{ flex: 1 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <View style={{ backgroundColor: '#FFF0F5', borderRadius: 12, paddingHorizontal: 11, paddingVertical: 5 }}>
          <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#D64572' }}>
            🎬 {nl === 'id' ? 'DIALOG K-DRAMA & NYATA' : 'K-DRAMA & REAL-LIFE STORY'}
          </Text>
        </View>
        <Pressable
          onPress={() => setShowMeaning((v) => !v)}
          style={{
            backgroundColor: C.skySoft,
            borderRadius: 10,
            paddingHorizontal: 10,
            paddingVertical: 5,
          }}
        >
          <Text style={{ fontSize: 12, fontWeight: '700', color: C.skyDark }}>
            {showMeaning ? (nl === 'id' ? 'Sembunyikan Arti' : 'Hide Meaning') : (nl === 'id' ? 'Tampilkan Arti' : 'Show Meaning')}
          </Text>
        </Pressable>
      </View>

      <Text style={{ fontSize: 18, fontWeight: '800', color: C.text, marginBottom: 4 }}>{ch.hook}</Text>
      <Text style={{ fontSize: 13, color: C.sub, marginBottom: 14 }}>{tr('tapLines', nl)}</Text>

      <View style={{ gap: 10 }}>
        {lines.map((line, idx) => {
          const isTiger = line.who === 'tiger';
          const speaking = activeIdx === idx;
          return (
            <Tap key={idx} onPress={() => playLine(idx)}>
              <View
                style={{
                  flexDirection: isTiger ? 'row-reverse' : 'row',
                  alignItems: 'flex-end',
                  gap: 8,
                }}
              >
                <SpeakerAvatar who={line.who} size={42} />
                <View
                  style={{
                    flex: 1,
                    backgroundColor: speaking ? C.skyBubble : isTiger ? '#EEF6FE' : '#FFFFFF',
                    borderRadius: 18,
                    padding: 13,
                    borderWidth: 1.5,
                    borderColor: speaking ? C.skyDark : C.line,
                    ...shadow,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Text style={{ fontSize: 11.5, fontWeight: '800', color: C.skyDark }}>{line.name}</Text>
                    <Ionicons name="volume-high" size={16} color={C.skyDark} />
                  </View>
                  <Text style={{ fontSize: 16.5, fontWeight: '800', color: C.text, marginTop: 4 }}>{line.ko}</Text>
                  <Text style={{ fontSize: 12, color: C.skyDark, marginTop: 2 }}>{line.rom}</Text>
                  {showMeaning ? (
                    <Text style={{ fontSize: 13, color: C.sub, marginTop: 4 }}>{line.m[nl]}</Text>
                  ) : null}
                </View>
              </View>
            </Tap>
          );
        })}
      </View>

      <View style={{ flex: 1, minHeight: 18 }} />
      <CTA
        label={nl === 'id' ? 'Lanjut ke Tantangan Cerita' : 'Continue to Story Quiz'}
        onPress={() => {
          stopAllSpeech();
          onStartQuiz();
        }}
        style={{ marginTop: 16 }}
      />
    </View>
  );
}

/* ---------- 1. `translation_blank` ---------- */
function TranslationBlankExercise({
  payload,
  voice,
  nl,
  locked,
  onSubmit,
}: {
  payload: TranslationBlankPayload;
  voice: ReturnType<typeof voiceForIndex>;
  nl: NL;
  locked: boolean;
  onSubmit: (ok: boolean, canonical: string, isAlternative?: boolean) => void;
}) {
  const [filled, setFilled] = useState<(number | null)[]>(() => payload.blankAnswers.map(() => null));

  useEffect(() => {
    sayKorean(payload.sentenceKo, { voice, zone: 'natural', audioUrl: payload.audioUrl });
  }, [payload.sentenceKo, payload.audioUrl, voice]);

  const tapBlock = (blockIdx: number) => {
    if (locked || filled.includes(blockIdx)) return;
    const slotIdx = filled.findIndex((x) => x === null);
    if (slotIdx === -1) return;
    const next = [...filled];
    next[slotIdx] = blockIdx;
    setFilled(next);
  };

  const clearSlot = (slotIdx: number) => {
    if (locked) return;
    const next = [...filled];
    next[slotIdx] = null;
    setFilled(next);
  };

  const allFilled = filled.every((x) => x !== null);
  let blankCursor = 0;

  return (
    <View style={{ flex: 1 }}>
      <Text style={{ fontSize: 14.5, fontWeight: '800', color: C.skyDark, textAlign: 'center', marginBottom: 10 }}>
        {nl === 'id' ? 'Lengkapi terjemahan dari kalimat Korea ini' : 'Fill the blank in the translation'}
      </Text>

      <Card style={{ padding: 20, alignItems: 'center', marginBottom: 16 }}>
        <Text style={{ fontSize: 22, fontWeight: '800', color: C.text, textAlign: 'center', lineHeight: 30 }}>
          {payload.sentenceKo}
        </Text>
        <Text style={{ fontSize: 13, color: C.skyDark, marginTop: 5, textAlign: 'center' }}>
          {payload.romanization}
        </Text>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
          <SpeakerBtn
            size={42}
            onPress={() => sayKorean(payload.sentenceKo, { voice, zone: 'natural', audioUrl: payload.audioUrl })}
          />
          <SpeakerBtn
            size={42}
            slow
            onPress={() => sayKorean(payload.sentenceKo, { voice, zone: 'natural', rate: 0.7, audioUrl: payload.audioUrl })}
          />
        </View>
      </Card>

      {/* Translation sentence with 1–2 interactive blank slots */}
      <Card style={{ padding: 18, marginBottom: 18, backgroundColor: C.skySoft, borderColor: C.skyPastel, borderWidth: 1.5 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
          {payload.parts.map((part, idx) => {
            if (part !== null) {
              return (
                <Text key={`t-${idx}`} style={{ fontSize: 17, fontWeight: '700', color: C.text, lineHeight: 28 }}>
                  {part}
                </Text>
              );
            }
            const mySlot = blankCursor++;
            const chosenIdx = filled[mySlot];
            const text = chosenIdx !== null ? payload.blocks[chosenIdx] : '______';
            return (
              <Pressable
                key={`b-${idx}`}
                onPress={() => clearSlot(mySlot)}
                style={{
                  minWidth: 74,
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 12,
                  backgroundColor: chosenIdx !== null ? C.skyDark : '#FFFFFF',
                  borderWidth: 2,
                  borderColor: chosenIdx !== null ? C.skyDark : C.sky,
                  alignItems: 'center',
                }}
              >
                <Text style={{ fontSize: 16, fontWeight: '800', color: chosenIdx !== null ? '#FFFFFF' : C.skyDark }}>
                  {text}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Card>

      {/* Word block bank */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' }}>
        {payload.blocks.map((tok, idx) => (
          <Block
            key={`${tok}-${idx}`}
            text={tok}
            used={filled.includes(idx)}
            onPress={() => tapBlock(idx)}
          />
        ))}
      </View>

      <View style={{ flex: 1, minHeight: 16 }} />
      {!locked ? (
        <CTA
          label={nl === 'id' ? 'Periksa' : 'Check'}
          arrow={false}
          disabled={!allFilled}
          onPress={() => {
            const pickedWords = filled.map((bi) => (bi !== null ? payload.blocks[bi] : ''));
            const ok = pickedWords.every(
              (w, i) => w.trim().toLowerCase() === (payload.blankAnswers[i] ?? '').trim().toLowerCase(),
            );
            onSubmit(ok, payload.fullTranslation, false);
          }}
        />
      ) : null}
    </View>
  );
}

/* ---------- 2. `vocab_choice` & `vocab_picture` ---------- */
function VocabChoiceExercise({
  payload,
  voice,
  nl,
  locked,
  onPick,
}: {
  payload: VocabChoicePayload;
  voice: ReturnType<typeof voiceForIndex>;
  nl: NL;
  locked: boolean;
  onPick: (ok: boolean, canonical: string, wordId?: string) => void;
}) {
  const [picked, setPicked] = useState<number | null>(null);
  const isPicture = payload.mode === 'picture';

  useEffect(() => {
    if (!isPicture) {
      sayKorean(payload.ko, { voice, audioUrl: payload.audioUrl });
    }
  }, [isPicture, payload.ko, payload.audioUrl, voice]);

  return (
    <View style={{ flex: 1 }}>
      <View style={{ alignItems: 'center', marginBottom: -12, zIndex: 3 }}>
        <Mascot k={isPicture ? 'tiger_peek' : 'tiger_listen'} width={196} />
      </View>

      <Card style={{ padding: 20, alignItems: 'center', marginBottom: 16 }}>
        <Text style={{ fontSize: 13.5, fontWeight: '700', color: C.skyDark, marginBottom: 8 }}>
          {isPicture
            ? (nl === 'id' ? 'Pilih kata Korea yang sesuai gambar & arti' : 'Pick the Korean word for this card')
            : (nl === 'id' ? 'Dengarkan kata & pilih artinya' : 'Listen to the word & pick its meaning')}
        </Text>

        {isPicture ? (
          <>
            <View
              style={{
                width: 92,
                height: 92,
                borderRadius: 28,
                backgroundColor: C.skySoft,
                borderWidth: 2,
                borderColor: C.skyPastel,
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 10,
              }}
            >
              <Text style={{ fontSize: 48 }}>{payload.emoji ?? '✨'}</Text>
            </View>
            <Text style={{ fontSize: 22, fontWeight: '800', color: C.text, textAlign: 'center' }}>
              {payload.meaning}
            </Text>
            {payload.pos ? (
              <Text style={{ fontSize: 12.5, color: C.sub, marginTop: 3 }}>{payload.pos}</Text>
            ) : null}
          </>
        ) : (
          <>
            <Text style={{ fontSize: 32, fontWeight: '900', color: C.text }}>{payload.ko}</Text>
            <Text style={{ fontSize: 14, color: C.skyDark, marginTop: 2 }}>{payload.romanization}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 12 }}>
              <BigRound
                icon="volume-high"
                size={60}
                onPress={() => sayKorean(payload.ko, { voice, audioUrl: payload.audioUrl })}
              />
              <SpeakerBtn
                size={42}
                slow
                onPress={() => sayKorean(payload.ko, { voice, rate: 0.7, audioUrl: payload.audioUrl })}
              />
            </View>
          </>
        )}
      </Card>

      {payload.options.map((opt, idx) => (
        <Option
          key={`${opt.ko}-${idx}`}
          n={idx + 1}
          title={opt.label}
          sub={locked ? (isPicture ? opt.sub : `${opt.ko}`) : undefined}
          onPress={
            locked
              ? undefined
              : () => {
                  setPicked(idx);
                  if (isPicture) sayKorean(opt.ko, { voice });
                  const canonical = isPicture ? `${payload.ko} (${payload.romanization})` : payload.meaning;
                  onPick(opt.isCorrect, canonical, payload.wordId);
                }
          }
          state={!locked ? 'idle' : opt.isCorrect ? 'correct' : idx === picked ? 'wrong' : 'dim'}
        />
      ))}
    </View>
  );
}

/* ---------- 3. `listen_blank` (Auto-play + 0.7x slow + Romanization On/Off toggle) ---------- */
function ListenBlankExercise({
  payload,
  voice,
  nl,
  locked,
  onSubmit,
}: {
  payload: ListenBlankPayload;
  voice: ReturnType<typeof voiceForIndex>;
  nl: NL;
  locked: boolean;
  onSubmit: (ok: boolean, canonical: string, isAlternative?: boolean) => void;
}) {
  const [showRom, setShowRom] = useState(payload.defaultShowRom);
  const [filled, setFilled] = useState<(number | null)[]>(() => payload.blankAnswers.map(() => null));

  useEffect(() => {
    sayKorean(payload.fullKo, { voice, zone: 'natural', audioUrl: payload.audioUrl });
  }, [payload.fullKo, payload.audioUrl, voice]);

  const tapBlock = (blockIdx: number) => {
    if (locked || filled.includes(blockIdx)) return;
    const slotIdx = filled.findIndex((x) => x === null);
    if (slotIdx === -1) return;
    sayKorean(payload.blocks[blockIdx], { voice });
    const next = [...filled];
    next[slotIdx] = blockIdx;
    setFilled(next);
  };

  const clearSlot = (slotIdx: number) => {
    if (locked) return;
    const next = [...filled];
    next[slotIdx] = null;
    setFilled(next);
  };

  const allFilled = filled.every((x) => x !== null);
  let blankCursor = 0;

  return (
    <View style={{ flex: 1 }}>
      {/* Top Romanization On/Off Toggle */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
        <Text style={{ fontSize: 14, fontWeight: '800', color: C.skyDark }}>
          🎧 {nl === 'id' ? 'Dengar & Lengkapi Kalimat' : 'Listen & Fill the Blanks'}
        </Text>
        <Pressable
          onPress={() => setShowRom((v) => !v)}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 5,
            backgroundColor: showRom ? C.skyDark : '#FFFFFF',
            borderWidth: 1.5,
            borderColor: C.skyDark,
            borderRadius: 14,
            paddingHorizontal: 10,
            paddingVertical: 5,
          }}
        >
          <Ionicons name={showRom ? 'eye' : 'eye-off'} size={14} color={showRom ? '#fff' : C.skyDark} />
          <Text style={{ fontSize: 11.5, fontWeight: '800', color: showRom ? '#fff' : C.skyDark }}>
            {nl === 'id' ? (showRom ? 'Romaji ON' : 'Romaji OFF') : (showRom ? 'Romanization ON' : 'Romanization OFF')}
          </Text>
        </Pressable>
      </View>

      <Card style={{ padding: 18, alignItems: 'center', marginBottom: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <BigRound
            icon="volume-high"
            size={64}
            onPress={() => sayKorean(payload.fullKo, { voice, zone: 'natural', audioUrl: payload.audioUrl })}
          />
          <Pressable
            onPress={() => sayKorean(payload.fullKo, { voice, zone: 'natural', rate: 0.7, audioUrl: payload.audioUrl })}
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              backgroundColor: pressed ? C.skyPastel : C.skySoft,
              borderWidth: 1.5,
              borderColor: C.sky,
              borderRadius: 20,
              paddingHorizontal: 14,
              paddingVertical: 10,
            })}
          >
            <Ionicons name="speedometer-outline" size={18} color={C.skyDark} />
            <Text style={{ fontSize: 13.5, fontWeight: '800', color: C.skyDark }}>0.7x</Text>
          </Pressable>
        </View>

        <Text style={{ fontSize: 14, color: C.sub, textAlign: 'center', marginTop: 10 }}>
          “{payload.translation}”
        </Text>
        {showRom ? (
          <Text style={{ fontSize: 13, color: C.skyDark, textAlign: 'center', marginTop: 4, fontWeight: '600' }}>
            {payload.romanization}
          </Text>
        ) : null}
      </Card>

      {/* Korean sentence with 2–3 interactive blanks */}
      <Card style={{ padding: 16, marginBottom: 16, backgroundColor: '#F8FBFF', borderColor: C.skyPastel, borderWidth: 1.5 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 7 }}>
          {payload.parts.map((part, idx) => {
            if (part !== null) {
              return (
                <Text key={`k-${idx}`} style={{ fontSize: 19, fontWeight: '800', color: C.text, lineHeight: 30 }}>
                  {part}
                </Text>
              );
            }
            const mySlot = blankCursor++;
            const chosenIdx = filled[mySlot];
            const text = chosenIdx !== null ? payload.blocks[chosenIdx] : '_____';
            return (
              <Pressable
                key={`kb-${idx}`}
                onPress={() => clearSlot(mySlot)}
                style={{
                  minWidth: 68,
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 12,
                  backgroundColor: chosenIdx !== null ? C.skyDark : '#FFFFFF',
                  borderWidth: 2,
                  borderColor: chosenIdx !== null ? C.skyDark : C.sky,
                  alignItems: 'center',
                }}
              >
                <Text style={{ fontSize: 17, fontWeight: '800', color: chosenIdx !== null ? '#FFFFFF' : C.skyDark }}>
                  {text}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Card>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' }}>
        {payload.blocks.map((tok, idx) => (
          <Block
            key={`${tok}-${idx}`}
            text={tok}
            used={filled.includes(idx)}
            onPress={() => tapBlock(idx)}
          />
        ))}
      </View>

      <View style={{ flex: 1, minHeight: 16 }} />
      {!locked ? (
        <CTA
          label={nl === 'id' ? 'Periksa' : 'Check'}
          arrow={false}
          disabled={!allFilled}
          onPress={() => {
            let curSlot = 0;
            const assembled = payload.parts
              .map((part) => {
                if (part !== null) return part;
                const bi = filled[curSlot++];
                return bi !== null ? payload.blocks[bi] : '';
              })
              .join(' ')
              .replace(/\s+/g, ' ')
              .trim();
            const res = evaluateSentenceAnswer(assembled, payload.fullKo, payload.acceptedAnswers);
            if (res.ok) sayKorean(payload.fullKo, { voice, zone: 'natural', audioUrl: payload.audioUrl });
            onSubmit(res.ok, res.canonical, res.isAlternative);
          }}
        />
      ) : null}
    </View>
  );
}

/* ---------- 4. `sentence_choice` ---------- */
function SentenceChoiceExercise({
  payload,
  voice,
  nl,
  locked,
  onPick,
}: {
  payload: SentenceChoicePayload;
  voice: ReturnType<typeof voiceForIndex>;
  nl: NL;
  locked: boolean;
  onPick: (ok: boolean, canonical: string) => void;
}) {
  const [picked, setPicked] = useState<number | null>(null);

  return (
    <View style={{ flex: 1 }}>
      <View style={{ alignItems: 'center', marginBottom: -12, zIndex: 3 }}>
        <Mascot k="tiger_study" width={186} />
      </View>
      <Card style={{ padding: 20, alignItems: 'center', marginBottom: 16 }}>
        <Text style={{ fontSize: 13, fontWeight: '800', color: C.skyDark, marginBottom: 8 }}>
          {nl === 'id' ? 'PILIH KALIMAT KOREA YANG TEPAT' : 'PICK THE CORRECT KOREAN SENTENCE'}
        </Text>
        <Text style={{ fontSize: 20, fontWeight: '800', color: C.text, textAlign: 'center', lineHeight: 28 }}>
          “{payload.translationPrompt}”
        </Text>
      </Card>

      {payload.options.map((opt, idx) => (
        <Option
          key={`${opt.ko}-${idx}`}
          n={idx + 1}
          title={opt.ko}
          sub={locked ? opt.rom : undefined}
          onPress={
            locked
              ? undefined
              : () => {
                  setPicked(idx);
                  sayKorean(opt.ko, { voice, zone: 'natural' });
                  onPick(opt.isCorrect, payload.correctKo);
                }
          }
          state={!locked ? 'idle' : opt.isCorrect ? 'correct' : idx === picked ? 'wrong' : 'dim'}
        />
      ))}
    </View>
  );
}

/* ---------- 5. `matching_pairs` (5-Pair Matching: Left Korean+Rom, Right Meaning) ---------- */
function FivePairMatchExercise({
  payload,
  voice,
  nl,
  onComplete,
}: {
  payload: MatchingPairsPayload;
  voice: ReturnType<typeof voiceForIndex>;
  nl: NL;
  onComplete: (ok: boolean) => void;
}) {
  const { s } = useStore();
  const pairs = payload.pairs;
  const rightOrder = useMemo(() => shuffle(pairs.map((_, i) => i)), [pairs]);
  const [selLeft, setSelLeft] = useState<number | null>(null);
  const [selRight, setSelRight] = useState<number | null>(null);
  const [matched, setMatched] = useState<number[]>([]);
  const [miss, setMiss] = useState(0);
  const [badPair, setBadPair] = useState<{ l: number; r: number } | null>(null);

  const tryMatch = (lIdx: number, rIdx: number) => {
    if (lIdx === rIdx) {
      playSfx('correct', s.sound);
      const next = [...matched, lIdx];
      setMatched(next);
      setSelLeft(null);
      setSelRight(null);
      if (next.length === pairs.length) {
        onComplete(miss <= 1);
      }
    } else {
      playSfx('wrong', s.sound);
      setMiss((m) => m + 1);
      setBadPair({ l: lIdx, r: rIdx });
      setSelLeft(null);
      setSelRight(null);
      setTimeout(() => setBadPair(null), 460);
    }
  };

  const tapLeft = (idx: number) => {
    if (matched.includes(idx)) return;
    sayKorean(pairs[idx].ko, { voice, audioUrl: pairs[idx].audioUrl });
    if (selRight !== null) {
      tryMatch(idx, selRight);
    } else {
      setSelLeft(selLeft === idx ? null : idx);
    }
  };

  const tapRight = (idx: number) => {
    if (matched.includes(idx)) return;
    if (selLeft !== null) {
      tryMatch(selLeft, idx);
    } else {
      setSelRight(selRight === idx ? null : idx);
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <Text style={{ fontSize: 15, fontWeight: '800', color: C.text, textAlign: 'center', marginBottom: 4 }}>
        {nl === 'id' ? 'Pasangkan 5 Kata Korea dengan Artinya' : 'Match all 5 Korean pairs'}
      </Text>
      <Text style={{ fontSize: 12.5, color: C.sub, textAlign: 'center', marginBottom: 12 }}>
        {matched.length}/{pairs.length} {nl === 'id' ? 'cocok' : 'matched'}
      </Text>

      <View style={{ gap: 9 }}>
        {pairs.map((leftItem, rowIdx) => {
          const rightIdx = rightOrder[rowIdx];
          const rightItem = pairs[rightIdx];
          const leftDone = matched.includes(rowIdx);
          const rightDone = matched.includes(rightIdx);
          const leftSel = selLeft === rowIdx;
          const rightSel = selRight === rightIdx;
          const leftBad = badPair?.l === rowIdx;
          const rightBad = badPair?.r === rightIdx;

          return (
            <View key={leftItem.id} style={{ flexDirection: 'row', gap: 10 }}>
              {/* Left: Korean + Romanization */}
              <Pressable
                onPress={() => tapLeft(rowIdx)}
                style={({ pressed }) => ({
                  flex: 1,
                  minHeight: 70,
                  borderRadius: 16,
                  paddingHorizontal: 10,
                  paddingVertical: 10,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: leftDone
                    ? C.greenBg
                    : leftBad
                      ? '#FFF1F2'
                      : leftSel
                        ? C.skySoft
                        : '#FFFFFF',
                  borderWidth: 2,
                  borderColor: leftDone
                    ? C.greenLine
                    : leftBad
                      ? C.heart
                      : leftSel
                        ? C.skyDark
                        : C.line,
                  opacity: leftDone ? 0.5 : pressed ? 0.9 : 1,
                  ...shadow,
                })}
              >
                <Text numberOfLines={2} style={{ fontSize: 17, fontWeight: '800', color: C.text, textAlign: 'center' }}>
                  {leftItem.ko}
                </Text>
                <Text numberOfLines={1} style={{ fontSize: 11.5, color: C.skyDark, marginTop: 2 }}>
                  {leftItem.romanization}
                </Text>
              </Pressable>

              {/* Right: Meaning */}
              <Pressable
                onPress={() => tapRight(rightIdx)}
                style={({ pressed }) => ({
                  flex: 1,
                  minHeight: 70,
                  borderRadius: 16,
                  paddingHorizontal: 10,
                  paddingVertical: 10,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: rightDone
                    ? C.greenBg
                    : rightBad
                      ? '#FFF1F2'
                      : rightSel
                        ? C.skySoft
                        : '#FFFFFF',
                  borderWidth: 2,
                  borderColor: rightDone
                    ? C.greenLine
                    : rightBad
                      ? C.heart
                      : rightSel
                        ? C.skyDark
                        : C.line,
                  opacity: rightDone ? 0.5 : pressed ? 0.9 : 1,
                  ...shadow,
                })}
              >
                <Text numberOfLines={3} style={{ fontSize: 14, fontWeight: '700', color: C.text, textAlign: 'center' }}>
                  {rightItem.meaning}
                </Text>
              </Pressable>
            </View>
          );
        })}
      </View>
    </View>
  );
}

/* ---------- 6. `meme_sentence` (Funny 3D Animal Meme + Intuitive Symbol `=`, `≠`, `>`, `<`) ---------- */
function MemeSentenceExercise({
  payload,
  voice,
  nl,
  locked,
  onSubmit,
}: {
  payload: MemeSentencePayload;
  voice: ReturnType<typeof voiceForIndex>;
  nl: NL;
  locked: boolean;
  onSubmit: (ok: boolean, canonical: string, isAlternative?: boolean) => void;
}) {
  const [chosen, setChosen] = useState<number[]>([]);
  const symbolColors: Record<'=' | '≠' | '>' | '<' | '?', { bg: string; border: string; fg: string }> = {
    '=': { bg: '#E0F2FE', border: '#38BDF8', fg: '#0369A1' },
    '≠': { bg: '#FFE4E6', border: '#FB7185', fg: '#BE123C' },
    '>': { bg: '#FEF3C7', border: '#F59E0B', fg: '#B45309' },
    '<': { bg: '#EDE9FE', border: '#A78BFA', fg: '#6D28D9' },
    '?': { bg: '#EEF2FF', border: '#6366F1', fg: '#4338CA' },
  };
  const sc = symbolColors[payload.memeSymbol];

  return (
    <View style={{ flex: 1 }}>
      <View style={{ alignItems: 'center', marginBottom: 8 }}>
        <View style={{ backgroundColor: '#FEF3C7', borderRadius: 12, paddingHorizontal: 11, paddingVertical: 4 }}>
          <Text style={{ fontSize: 11.5, fontWeight: '900', color: '#B45309' }}>
            🐾 {nl === 'id' ? 'KUIS MEME LUCU · SUSUN KALIMAT!' : 'FUNNY MEME QUIZ · BUILD IT!'}
          </Text>
        </View>
      </View>

      {/* Funny Animal Meme Image with Overlaid Intuitive Symbol Badge (`=`, `≠`, `>`, `<`) */}
      <Card style={{ padding: 12, marginBottom: 14 }}>
        <View style={{ width: '100%', aspectRatio: 4 / 3, borderRadius: 16, overflow: 'hidden', backgroundColor: C.skySoft }}>
          <Image
            source={payload.memeImageUrl ? { uri: payload.memeImageUrl } : IMG[payload.memeAssetKey].src}
            style={{ width: '100%', height: '100%' }}
            resizeMode="cover"
          />
          {/* Intuitive Comparison/Identity Symbol Overlay */}
          <View
            style={{
              position: 'absolute',
              top: 10,
              right: 10,
              width: 54,
              height: 54,
              borderRadius: 27,
              backgroundColor: sc.bg,
              borderWidth: 3,
              borderColor: sc.border,
              alignItems: 'center',
              justifyContent: 'center',
              ...shadow,
            }}
          >
            <Text style={{ fontSize: 28, fontWeight: '900', color: sc.fg }}>{payload.memeSymbol}</Text>
          </View>
          <View
            style={{
              position: 'absolute',
              bottom: 10,
              left: 10,
              backgroundColor: 'rgba(15, 23, 42, 0.72)',
              borderRadius: 12,
              paddingHorizontal: 10,
              paddingVertical: 5,
            }}
          >
            <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#FFFFFF' }}>
              {payload.memeCaption[nl]}
            </Text>
          </View>
        </View>

        <Text style={{ fontSize: 17, fontWeight: '800', color: C.text, textAlign: 'center', marginTop: 12 }}>
          “{payload.promptTranslation}”
        </Text>
      </Card>

      {/* Assembled blocks tray */}
      <View
        style={{
          minHeight: 60,
          borderBottomWidth: 2,
          borderColor: C.line,
          flexDirection: 'row',
          flexWrap: 'wrap',
          paddingBottom: 8,
          marginBottom: 14,
          justifyContent: 'center',
        }}
      >
        {chosen.map((idx, pos) => (
          <Block
            key={`${idx}-${pos}`}
            text={payload.blocks[idx]}
            filled
            onPress={locked ? undefined : () => setChosen(chosen.filter((_, p) => p !== pos))}
          />
        ))}
      </View>

      {/* Word blocks */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' }}>
        {payload.blocks.map((tok, idx) => (
          <Block
            key={`${tok}-${idx}`}
            text={tok}
            used={chosen.includes(idx)}
            onPress={
              locked
                ? undefined
                : () => {
                    sayKorean(tok, { voice });
                    setChosen([...chosen, idx]);
                  }
            }
          />
        ))}
      </View>

      <View style={{ flex: 1, minHeight: 14 }} />
      {!locked ? (
        <CTA
          label={nl === 'id' ? 'Periksa' : 'Check'}
          arrow={false}
          disabled={chosen.length === 0}
          onPress={() => {
            const submitted = chosen.map((bi) => payload.blocks[bi]).join(' ');
            const res = evaluateSentenceAnswer(submitted, payload.fullKo, payload.acceptedAnswers);
            if (res.ok) sayKorean(payload.fullKo, { voice, zone: 'natural', audioUrl: payload.audioUrl });
            onSubmit(res.ok, res.canonical, res.isAlternative);
          }}
        />
      ) : null}
    </View>
  );
}

/* ---------- Main 6-Node Multi-Session Player ---------- */
export function NodeLessonPlayer({
  track,
  chapter,
  nodeIndex,
  session,
}: {
  track: Track;
  chapter: number;
  nodeIndex: number;
  session?: number;
}) {
  const { s, addXp, completeNodeSession, recordMissed } = useStore();
  const nav = useNav();
  const nl = s.nl;

  const ch = useMemo(() => getChapter(track, chapter), [track, chapter]);
  const prevCh = useMemo(() => (chapter > 3 ? getChapter(track, chapter - 1) : null), [track, chapter]);
  const nodeSpec = CHAPTER_NODES[Math.max(0, Math.min(CHAPTER_NODES.length - 1, nodeIndex))];

  const chKey = `${track}:${chapter}`;
  const storedNode = s.nodeProgress[chKey]?.[nodeIndex];
  const resolvedSessionIndex = useMemo(() => {
    if (typeof session === 'number') return Math.max(0, Math.min(nodeSpec.sessions - 1, session));
    const doneCount = storedNode?.completedSessions ?? 0;
    return doneCount >= nodeSpec.sessions ? 0 : doneCount;
  }, [session, storedNode?.completedSessions, nodeSpec.sessions]);

  const builtSession = useMemo(() => {
    const usedInNode = new Set<string>(
      (storedNode?.completedSessions ?? 0) >= nodeSpec.sessions ? [] : (storedNode?.usedSignatures ?? []),
    );
    return buildNodeSession({
      ch,
      prevCh,
      nodeIndex,
      sessionIndex: resolvedSessionIndex,
      nl,
      usedInNode,
    });
    // Freeze session questions for this run
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [track, chapter, nodeIndex, resolvedSessionIndex, nl]);

  const [phase, setPhase] = useState<'grammar' | 'story' | 'quiz'>(() =>
    builtSession.grammarCard ? 'grammar' : builtSession.hasStoryDialogue ? 'story' : 'quiz',
  );
  const [quizState, setQuizState] = useState(() => initQuizSession(builtSession.questions));
  const [questionKey, setQuestionKey] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; isAlternative?: boolean; answer?: string } | null>(null);
  const [exitOpen, setExitOpen] = useState(false);
  const startedAtRef = useRef<number>(Date.now());

  useEffect(() => {
    preloadSfx();
    return () => { stopAllSpeech(); };
  }, []);

  // Sliding-window N+1 audio prefetch (skip when Data Saver is on)
  useEffect(() => {
    if (s.dataSaver || phase !== 'quiz') return;
    const nextQ = quizState.regularQueue[0] ?? quizState.mistakeQueue[0];
    if (!nextQ) return;
    const voice = voiceForIndex(nextQ.voiceIndex ?? 0);
    if (nextQ.type === 'translation_blank') {
      const p = nextQ.payload as TranslationBlankPayload;
      if (!p.audioUrl) prefetchKoreanAudio(p.sentenceKo, { voice, zone: 'natural' });
    } else if (nextQ.type === 'listen_blank') {
      const p = nextQ.payload as ListenBlankPayload;
      if (!p.audioUrl) prefetchKoreanAudio(p.fullKo, { voice, zone: 'natural' });
    } else if (nextQ.type === 'vocab_choice') {
      const p = nextQ.payload as VocabChoicePayload;
      if (!p.audioUrl) prefetchKoreanAudio(p.ko, { voice });
    }
  }, [phase, quizState.regularQueue, quizState.mistakeQueue, s.dataSaver]);

  const finishSession = (finalState: ReturnType<typeof initQuizSession>) => {
    stopAllSpeech();
    const acc = computeFirstAttemptAccuracy(finalState);
    const durationSec = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
    const baseXp = nodeSpec.type === 'story' ? 40 : nodeSpec.type === 'review' ? 35 : 25;
    const comboBonus = finalState.maxCombo >= 5 ? 10 : finalState.maxCombo >= 3 ? 5 : 0;
    const xp = baseXp + comboBonus;

    const usedSigs = builtSession.questions.map((q) => q.signature);
    completeNodeSession(track, chapter, nodeIndex, nodeSpec.sessions, usedSigs);
    addXp(xp);
    playSfx(acc >= 100 ? 'perfect' : 'complete', s.sound);

    const nextSess = resolvedSessionIndex + 1;
    const hasNextInNode = nextSess < nodeSpec.sessions;

    nav.reset({
      name: 'complete',
      xp,
      acc,
      passed: true,
      title: acc >= 95 ? (nl === 'id' ? 'Sempurna!' : 'Perfect!') : tr('amazing', nl),
      subtitle: `${TRACK_META[track].name[nl]} · ${nl === 'id' ? `Bab ${chapter}` : `Ch. ${chapter}`} · ${nodeSpec.title[nl]} (${resolvedSessionIndex + 1}/${nodeSpec.sessions})`,
      durationSec,
      maxCombo: finalState.maxCombo,
      sessionInfo: { current: resolvedSessionIndex + 1, total: nodeSpec.sessions },
      nextAction: hasNextInNode
        ? {
            label: nl === 'id' ? `Lanjut Sesi ${nextSess + 1}/${nodeSpec.sessions}` : `Start Session ${nextSess + 1}/${nodeSpec.sessions}`,
            route: { name: 'lesson', track, chapter, step: nodeIndex, session: nextSess },
          }
        : undefined,
    });
  };

  const handleAnswer = (ok: boolean, answer?: string, isAlternative?: boolean, wordId?: string) => {
    if (feedback) return;
    playSfx(ok ? 'correct' : 'wrong', s.sound);
    if (wordId) recordMissed(wordId, !ok);
    setFeedback({ ok, isAlternative, answer });
  };

  const handleContinue = () => {
    if (!feedback) return;
    stopAllSpeech();
    const nextState = recordAndAdvanceSession(quizState, feedback.ok);
    setFeedback(null);
    if (nextState.finished) {
      finishSession(nextState);
    } else {
      setQuizState(nextState);
      setQuestionKey((k) => k + 1);
    }
  };

  const cur = quizState.current;
  const totalRegular = Math.max(1, quizState.totalRegular);
  // Progress reflects cleared regular questions + leaves small gap until mistakeQueue empties
  const pendingMistakes = quizState.mistakeQueue.length + (cur?.isPreviousMistake ? 1 : 0);
  const progressValue =
    phase !== 'quiz'
      ? 0.05
      : Math.min(
          pendingMistakes > 0 ? 0.94 : 1,
          (quizState.completedCount + (feedback?.ok ? 1 : 0)) / (totalRegular + pendingMistakes),
        );

  const liveCombo = feedback ? (feedback.ok ? quizState.combo + 1 : 0) : quizState.combo;

  return (
    <Screen>
      {/* Top Progress Header */}
      <View style={{ paddingHorizontal: 18, paddingTop: 10, paddingBottom: 4 }}>
        <Text style={{ textAlign: 'center', color: C.skyDark, fontSize: 13, fontWeight: '800' }}>
          {nl === 'id' ? `Bab ${chapter}` : `Ch. ${chapter}`} · {nodeSpec.title[nl]} ·{' '}
          {nl === 'id' ? `Sesi ${resolvedSessionIndex + 1}/${nodeSpec.sessions}` : `Session ${resolvedSessionIndex + 1}/${nodeSpec.sessions}`}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
          <RoundIcon name="close" size={34} onPress={() => setExitOpen(true)} />
          <Progress value={progressValue} style={{ flex: 1, marginHorizontal: 12 }} />
          <View
            style={{
              backgroundColor: C.skySoft,
              borderRadius: 12,
              paddingHorizontal: 9,
              paddingVertical: 4,
              borderWidth: 1,
              borderColor: C.skyPastel,
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: '800', color: C.skyDark }}>
              {Math.min(quizState.completedCount, totalRegular)}/{totalRegular}
            </Text>
          </View>
        </View>

        {/* Combo Badge (2+ consecutive correct answers) */}
        {liveCombo >= 2 ? (
          <View style={{ alignItems: 'center', marginTop: 8 }}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 5,
                backgroundColor: '#FFF7ED',
                borderWidth: 1.5,
                borderColor: '#FB923C',
                borderRadius: 999,
                paddingHorizontal: 12,
                paddingVertical: 4,
              }}
            >
              <Ionicons name="flame" size={14} color="#EA580C" />
              <Text style={{ fontSize: 12.5, fontWeight: '900', color: '#EA580C' }}>
                Combo x{liveCombo}!
              </Text>
            </View>
          </View>
        ) : null}

        {/* Red PREVIOUS MISTAKE Badge */}
        {phase === 'quiz' && cur?.isPreviousMistake ? (
          <View style={{ alignItems: 'center', marginTop: 8 }}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                backgroundColor: '#FEE2E2',
                borderWidth: 1.5,
                borderColor: '#EF4444',
                borderRadius: 999,
                paddingHorizontal: 13,
                paddingVertical: 4.5,
              }}
            >
              <Ionicons name="refresh-circle" size={16} color="#DC2626" />
              <Text style={{ fontSize: 12, fontWeight: '900', color: '#DC2626', letterSpacing: 0.5 }}>
                PREVIOUS MISTAKE
              </Text>
            </View>
          </View>
        ) : null}
      </View>

      {/* Main Content Area */}
      <ScrollView contentContainerStyle={{ flexGrow: 1, padding: 18 }}>
        {phase === 'grammar' && builtSession.grammarCard ? (
          <GrammarMiniCardView
            card={builtSession.grammarCard}
            nl={nl}
            onStart={() => {
              stopAllSpeech();
              setPhase('quiz');
            }}
          />
        ) : phase === 'story' ? (
          <StoryDialogueIntro
            ch={ch}
            nl={nl}
            onStartQuiz={() => setPhase('quiz')}
          />
        ) : cur ? (
          <View key={`q-${questionKey}-${cur.signature}`} style={{ flex: 1 }}>
            {cur.type === 'translation_blank' ? (
              <TranslationBlankExercise
                payload={cur.payload as TranslationBlankPayload}
                voice={voiceForIndex(cur.voiceIndex ?? questionKey)}
                nl={nl}
                locked={!!feedback}
                onSubmit={(ok, canonical, isAlt) => handleAnswer(ok, canonical, isAlt, (cur.payload as TranslationBlankPayload).wordId)}
              />
            ) : cur.type === 'vocab_choice' || cur.type === 'vocab_picture' ? (
              <VocabChoiceExercise
                payload={cur.payload as VocabChoicePayload}
                voice={voiceForIndex(cur.voiceIndex ?? questionKey)}
                nl={nl}
                locked={!!feedback}
                onPick={(ok, canonical, wordId) => handleAnswer(ok, canonical, false, wordId)}
              />
            ) : cur.type === 'listen_blank' ? (
              <ListenBlankExercise
                payload={cur.payload as ListenBlankPayload}
                voice={voiceForIndex(cur.voiceIndex ?? questionKey)}
                nl={nl}
                locked={!!feedback}
                onSubmit={(ok, canonical, isAlt) => handleAnswer(ok, canonical, isAlt, (cur.payload as ListenBlankPayload).wordId)}
              />
            ) : cur.type === 'sentence_choice' ? (
              <SentenceChoiceExercise
                payload={cur.payload as SentenceChoicePayload}
                voice={voiceForIndex(cur.voiceIndex ?? questionKey)}
                nl={nl}
                locked={!!feedback}
                onPick={(ok, canonical) => handleAnswer(ok, canonical, false, (cur.payload as SentenceChoicePayload).wordId)}
              />
            ) : cur.type === 'matching_pairs' ? (
              <FivePairMatchExercise
                payload={cur.payload as MatchingPairsPayload}
                voice={voiceForIndex(cur.voiceIndex ?? questionKey)}
                nl={nl}
                onComplete={(ok) => handleAnswer(ok, '', false)}
              />
            ) : (
              <MemeSentenceExercise
                payload={cur.payload as MemeSentencePayload}
                voice={voiceForIndex(cur.voiceIndex ?? questionKey)}
                nl={nl}
                locked={!!feedback}
                onSubmit={(ok, canonical, isAlt) => handleAnswer(ok, canonical, isAlt, (cur.payload as MemeSentencePayload).wordId)}
              />
            )}
          </View>
        ) : null}
      </ScrollView>

      {/* Bottom Feedback Sheet */}
      {feedback ? (
        <SessionFeedbackBar
          ok={feedback.ok}
          isAlternative={feedback.isAlternative}
          answer={feedback.answer}
          nl={nl}
          willRetry={!feedback.ok}
          onNext={handleContinue}
        />
      ) : null}

      {/* Exit Confirmation Modal ("Oh no! Don't go!") */}
      <ExitConfirmModal
        visible={exitOpen}
        nl={nl}
        onStay={() => setExitOpen(false)}
        onQuit={() => {
          setExitOpen(false);
          stopAllSpeech();
          nav.reset({ name: 'tabs', tab: 'learn' });
        }}
      />
    </Screen>
  );
}
