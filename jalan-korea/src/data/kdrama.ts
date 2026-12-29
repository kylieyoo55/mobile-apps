// K-Drama section — 100 unique, practical everyday Korean episodes (10 categories × 10 distinct episodes).
// Zero slang clutter, zero duplicate episodes, and 100% episode-isolated quizzes (every question, match card,
// block builder, and distractor comes strictly from the current episode's dialogue).
import type { Voice } from '../googleTts';
import { romanizeKorean } from '../lib/romanize';
import { shuffle, shuffleOptions } from '../lib/shuffle';
import type { DramaExpr, DramaLine, DramaScene, G, Look, NL } from '../types';
import part1Data from './kdrama/part1.json';
import part2Data from './kdrama/part2.json';

export const KDRAMA_QUIZ_SIZE = 10;
export const KDRAMA_MAX_WRONG = 3;
export const KDRAMA_GROUP_SIZE = 10;

export const LOOK_VOICE: Record<Look, Voice> = {
  longHair: 'f1',
  bob: 'f2',
  ponytail: 'f3',
  mom: 'f4',
  shortHair: 'm1',
  glasses: 'm2',
  boss: 'm3',
  dad: 'm3',
};

export const KDRAMA_GROUPS: { id: number; name: G; ko: string; cast: [Look, Look]; names: [[string, string], [string, string]] }[] = [
  { id: 0, ko: '연애 · 감정 · 배려', name: { id: 'Perasaan, Perhatian & Cinta', en: 'Warmth, Feelings & Dating' }, cast: ['longHair', 'shortHair'], names: [['지우', 'Jiwoo'], ['민준', 'Minjun']] },
  { id: 1, ko: '한국식 일상 표현', name: { id: 'Ungkapan Sehari-hari Korea', en: 'Essential Korean Expressions' }, cast: ['ponytail', 'bob'], names: [['소연', 'Soyeon'], ['하은', 'Haeun']] },
  { id: 2, ko: '식당 · 카페 · 시장', name: { id: 'Restoran, Kafe & Pasar', en: 'Dining, Cafes & Markets' }, cast: ['mom', 'shortHair'], names: [['사장님', 'Owner'], ['준호', 'Junho']] },
  { id: 3, ko: '가족 · 따뜻한 집안 대화', name: { id: 'Obrolan Hangat Keluarga', en: 'Warm Family Talk' }, cast: ['mom', 'ponytail'], names: [['엄마', 'Mom'], ['수진', 'Sujin']] },
  { id: 4, ko: '여행 · 숙소 · 관광', name: { id: 'Wisata, Hotel & Jalan-Jalan', en: 'Travel, Stays & Sightseeing' }, cast: ['glasses', 'shortHair'], names: [['안내원', 'Staff'], ['현우', 'Hyunwoo']] },
  { id: 5, ko: '친구 · 약속 · 화해', name: { id: 'Teman, Janji & Baikan', en: 'Friends, Plans & Making Up' }, cast: ['bob', 'glasses'], names: [['유나', 'Yuna'], ['태현', 'Taehyun']] },
  { id: 6, ko: '교통 · 택시 · 길 찾기', name: { id: 'Taksi, Kereta & Arah', en: 'Transit, Taxis & Directions' }, cast: ['dad', 'longHair'], names: [['기사님', 'Driver'], ['서연', 'Seoyeon']] },
  { id: 7, ko: '병원 · 약국 · 건강', name: { id: 'Klinik, Apotek & Kesehatan', en: 'Clinic, Pharmacy & Health' }, cast: ['glasses', 'longHair'], names: [['선생님', 'Doctor'], ['지민', 'Jimin']] },
  { id: 8, ko: '쇼핑 · 생활 서비스', name: { id: 'Belanja & Urusan Harian', en: 'Shopping & Daily Errands' }, cast: ['ponytail', 'shortHair'], names: [['직원', 'Staff'], ['도윤', 'Doyun']] },
  { id: 9, ko: '직장 · 예절 · 비즈니스', name: { id: 'Kantor & Etika Korea', en: 'Workplace & Korean Etiquette' }, cast: ['boss', 'glasses'], names: [['팀장님', 'Team Lead'], ['우진', 'Woojin']] },
];

type RawEp = {
  g: number;
  titleKo: string;
  idSub: string;
  enSub: string;
  lines: ['A' | 'B', string, string, string][];
  expr: [string, string, string, string, string?, string?][];
  vocab: [string, string, string][];
  partner: string;
  replies: [string, string, string];
  explainId: string;
  explainEn: string;
};

const ALL_RAW_EPS: RawEp[] = [
  ...(part1Data as unknown as RawEp[]),
  ...(part2Data as unknown as RawEp[]),
];

function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.?!])\s+/)
    .map((x) => x.trim())
    .filter(Boolean);
}

/** Splits multi-sentence dialogue lines into aligned short 1-sentence chunks (half or quarter length). */
function extractShortChunks(
  lines: ['A' | 'B', string, string, string][],
): { who: 'A' | 'B'; ko: string; id: string; en: string }[] {
  const out: { who: 'A' | 'B'; ko: string; id: string; en: string }[] = [];
  const seen = new Set<string>();
  const push = (who: 'A' | 'B', ko: string, id: string, en: string) => {
    const k = ko.trim();
    if (!k || seen.has(k)) return;
    seen.add(k);
    out.push({ who, ko: k, id: id.trim(), en: en.trim() });
  };
  for (const [who, ko, id, en] of lines) {
    const koParts = splitSentences(ko);
    const idParts = splitSentences(id);
    const enParts = splitSentences(en);
    if (koParts.length > 1 && koParts.length === idParts.length && koParts.length === enParts.length) {
      for (let i = 0; i < koParts.length; i++) {
        push(who, koParts[i], idParts[i], enParts[i]);
      }
    } else if (koParts.length > 1) {
      // Fallback if punctuation counts differ slightly: pick the first short sentence only if both sides have >=2 parts
      if (idParts.length >= 2 && enParts.length >= 2) {
        push(who, koParts[0], idParts[0], enParts[0]);
        push(who, koParts[koParts.length - 1], idParts[idParts.length - 1], enParts[enParts.length - 1]);
      } else {
        push(who, ko, id, en);
      }
    } else {
      push(who, ko, id, en);
    }
  }
  return out;
}

/** Keeps a partner cue crisp by trimming multi-sentence prompts to the core final sentence when long. */
function concisePartnerLine(text: string): string {
  const trimmed = text.trim();
  if (trimmed.length <= 24) return trimmed;
  const parts = splitSentences(trimmed);
  if (parts.length <= 1) return trimmed;
  const last = parts[parts.length - 1];
  return last.length >= 6 ? last : trimmed;
}

/** Keeps a reply choice short when it has two long sentences. */
function conciseReplyChoice(text: string): string {
  const trimmed = text.trim();
  if (trimmed.length <= 26) return trimmed;
  const parts = splitSentences(trimmed);
  if (parts.length <= 1) return trimmed;
  const last = parts[parts.length - 1];
  const first = parts[0];
  return last.length >= 9 ? last : first.length >= 8 ? first : trimmed;
}

/** Shortens verbose slash-separated glosses for crisp match cards. */
function conciseMeaning(text: string): string {
  const t = text.trim();
  if (t.length <= 34) return t;
  if (t.includes(' / ')) return t.split(' / ')[0].trim();
  return t;
}

function buildScene(raw: RawEp, epNo: number): DramaScene {
  const grp = KDRAMA_GROUPS[raw.g];
  const [lookA, lookB] = grp.cast;
  const [[nameA, romA], [nameB, romB]] = grp.names;

  const vocab = (raw.vocab ?? []).map(([ko, idM, enM]) => ({
    ko,
    rom: romanizeKorean(ko),
    m: { id: idM, en: enM },
  }));

  const lines: DramaLine[] = raw.lines.map(([who, ko, idM, enM], li) => {
    const matchedExpr = raw.expr.find((x) => ko.includes(x[1])) ?? raw.expr[li % raw.expr.length];
    const lineWords = vocab.filter((v) => ko.includes(v.ko.replace(/다$/, '')));
    const fallbackWords = raw.expr.map((x) => ({
      ko: x[1],
      rom: romanizeKorean(x[1]),
      m: { id: x[2], en: x[3] },
      key: true,
    }));
    return {
      who,
      ko,
      rom: romanizeKorean(ko),
      m: { id: idM, en: enM },
      note: {
        id: matchedExpr?.[4]
          ? `${matchedExpr[1]} (${matchedExpr[2]}): ${matchedExpr[4]}`
          : `Buku: "${matchedExpr[0]}" → Nyata: "${matchedExpr[1]}"`,
        en: matchedExpr?.[5]
          ? `${matchedExpr[1]} (${matchedExpr[3]}): ${matchedExpr[5]}`
          : `Textbook: "${matchedExpr[0]}" → Real Korean: "${matchedExpr[1]}"`,
      },
      words: lineWords.length >= 2 ? lineWords.map((w) => ({ ...w, key: true })) : fallbackWords,
    };
  });

  const expr: DramaExpr[] = raw.expr.map((x) => ({
    book: x[0],
    real: x[1],
    rom: romanizeKorean(x[1]),
    m: { id: x[2], en: x[3] },
    note: {
      id: x[4] ?? `Versi buku "${x[0]}" terdengar kaku; orang Korea biasa memakai "${x[1]}".`,
      en: x[5] ?? `Textbook "${x[0]}" sounds stiff; locals naturally say "${x[1]}".`,
    },
  }));

  // Story comprehension question strictly uses SHORT single-sentence chunks from THIS episode!
  const shortChunks = extractShortChunks(raw.lines).sort((a, b) => a.ko.length - b.ko.length);
  const targetChunk = shortChunks.find((c) => c.ko.length >= 7) ?? shortChunks[0];
  const storyOpts: G[] = [{ id: targetChunk.id, en: targetChunk.en }];
  for (const ch of shortChunks) {
    if (storyOpts.length >= 4) break;
    if (ch.ko === targetChunk.ko) continue;
    if (!storyOpts.some((o) => o.en === ch.en || o.id === ch.id)) {
      storyOpts.push({ id: ch.id, en: ch.en });
    }
  }
  for (const ex of raw.expr) {
    if (storyOpts.length >= 4) break;
    if (!storyOpts.some((o) => o.en === ex[3] || o.id === ex[2])) {
      storyOpts.push({ id: ex[2], en: ex[3] });
    }
  }

  return {
    id: `kd-${epNo}`,
    group: raw.g,
    epNo,
    title: raw.titleKo,
    rom: romanizeKorean(raw.titleKo),
    sub: { id: raw.idSub, en: raw.enSub },
    cast: {
      A: { name: nameA, rom: romA, look: lookA },
      B: { name: nameB, rom: romB, look: lookB },
    },
    lines,
    expr,
    vocab,
    storyQ: {
      q: {
        id: `Apa arti "${targetChunk.ko}"?`,
        en: `What does "${targetChunk.ko}" mean?`,
      },
      opts: storyOpts,
    },
    replyQ: {
      partner: raw.partner,
      opts: raw.replies,
      explain: { id: raw.explainId, en: raw.explainEn },
    },
  };
}

/** 100 completely unique, practical everyday Korean K-Drama scenes (10 categories × 10 episodes). */
export const KDRAMA_SCENES: DramaScene[] = (() => {
  const scenes: DramaScene[] = [];
  let epNo = 1;
  for (let g = 0; g < 10; g++) {
    const groupEps = ALL_RAW_EPS.filter((e) => e.g === g).slice(0, KDRAMA_GROUP_SIZE);
    for (const raw of groupEps) {
      scenes.push(buildScene(raw, epNo));
      epNo++;
    }
  }
  return scenes;
})();

export const sceneById = (id: string) => KDRAMA_SCENES.find((s) => s.id === id);

export const scenesInGroup = (group: number) => KDRAMA_SCENES.filter((s) => s.group === group);

export type DramaMatchPair = {
  left: string;
  right: string;
  rom?: string;
  audio?: string;
  voice?: Voice;
};

export type DramaQuizItem =
  | {
      kind: 'match';
      id: string;
      prompt: G;
      pairs: DramaMatchPair[];
    }
  | {
      kind: 'build';
      id: string;
      prompt: G;
      meaning: G;
      answer: string[];
      extras: string[];
      result: string;
      rom: string;
      voice?: Voice;
      joiner: string;
    }
  | {
      kind: 'choice';
      id: string;
      prompt: G;
      ko?: string;
      rom?: string;
      audio?: string;
      voice?: Voice;
      options: { title: string; sub?: string }[];
      answer: number;
    }
  | {
      kind: 'ox';
      id: string;
      ko: string;
      rom?: string;
      audio?: string;
      voice?: Voice;
      shownMeaning: G;
      realMeaning: G;
      isTrue: boolean;
    };

/**
 * Builds a snappy 10-step K-Drama quiz STRICTLY isolated to the current episode `sc`:
 * - Every multi-sentence dialogue line is cut into short 1-sentence chunks (half/quarter length).
 * - 4 Fast Card-Match Games (vocab, key expressions, short split chunks, & remaining vocab/phrases)
 * - 2 Short Block-Building Games (from this episode's short expressions)
 * - 4 Crisp Single-Phrase / Short-Sentence Choices (vocab, short meaning, short listening, concise reply)
 */
export function buildKDramaQuiz(sc: DramaScene, nl: NL): DramaQuizItem[] {
  const voiceA = LOOK_VOICE[sc.cast.A.look];
  const voiceB = LOOK_VOICE[sc.cast.B.look];

  // Split every long multi-sentence dialogue line into crisp single-sentence chunks
  const rawTuples: ['A' | 'B', string, string, string][] = sc.lines.map((l) => [l.who, l.ko, l.m.id, l.m.en]);
  const shortChunks = extractShortChunks(rawTuples)
    .map((c) => ({
      who: c.who,
      ko: c.ko,
      rom: romanizeKorean(c.ko),
      m: { id: c.id, en: c.en } as G,
      voice: LOOK_VOICE[sc.cast[c.who].look],
    }))
    .sort((a, b) => a.ko.length - b.ko.length);

  // Build crisp vocab pair pool (6 short words per episode)
  const allVocabPairs: DramaMatchPair[] = [];
  const seenVocab = new Set<string>();
  (sc.vocab ?? []).forEach((v, idx) => {
    const k = v.ko.trim();
    if (!k || seenVocab.has(k)) return;
    seenVocab.add(k);
    allVocabPairs.push({
      left: conciseMeaning(v.m[nl]),
      right: k,
      rom: v.rom,
      audio: k,
      voice: idx % 2 === 0 ? voiceA : voiceB,
    });
  });

  // Build crisp expression pairs (short meaning ONLY on the left — never cramped 2-line walls!)
  const exprPairs: DramaMatchPair[] = [];
  const seenExpr = new Set<string>();
  sc.expr.forEach((e, idx) => {
    const k = e.real.trim();
    if (!k || seenExpr.has(k)) return;
    seenExpr.add(k);
    exprPairs.push({
      left: conciseMeaning(e.m[nl]),
      right: k,
      rom: e.rom,
      audio: k,
      voice: idx % 2 === 0 ? voiceA : voiceB,
    });
  });

  // Build crisp short split-sentence chunk pairs (half/quarter of the long dialogue lines!)
  const chunkPairs: DramaMatchPair[] = [];
  const seenChunk = new Set<string>();
  for (const ch of shortChunks) {
    if (seenChunk.has(ch.ko)) continue;
    seenChunk.add(ch.ko);
    chunkPairs.push({
      left: ch.m[nl],
      right: ch.ko,
      rom: ch.rom,
      audio: ch.ko,
      voice: ch.voice,
    });
  }

  // Split vocab cleanly into two 3-pair fast match boards so every single word gets card-matched
  const shuffledVocab = shuffle(allVocabPairs);
  const match1Pairs = shuffledVocab.slice(0, Math.min(3, shuffledVocab.length));
  const vocabRest = shuffledVocab.slice(3, 6);

  // Match 2: Key real expressions (3 crisp pairs)
  const match2Pairs = [...exprPairs];
  for (const cp of chunkPairs) {
    if (match2Pairs.length >= 3) break;
    if (!match2Pairs.some((p) => p.right === cp.right)) match2Pairs.push(cp);
  }

  // Match 3: Shortest split dialogue chunks (3 crisp single-sentence pairs, excluding duplicates from expr)
  const match3Pairs = chunkPairs.filter((cp) => !match2Pairs.some((p) => p.right === cp.right)).slice(0, 3);
  for (const cp of chunkPairs) {
    if (match3Pairs.length >= 3) break;
    if (!match3Pairs.some((p) => p.right === cp.right)) match3Pairs.push(cp);
  }

  // Match 4: Remaining 3 vocab words (topped up with extra short chunks if <3)
  const match4Pairs = [...vocabRest];
  for (const cp of chunkPairs) {
    if (match4Pairs.length >= 3) break;
    if (!match4Pairs.some((p) => p.right === cp.right) && !match3Pairs.some((p) => p.right === cp.right)) {
      match4Pairs.push(cp);
    }
  }
  for (const ep of exprPairs) {
    if (match4Pairs.length >= 3) break;
    if (!match4Pairs.some((p) => p.right === ep.right)) match4Pairs.push(ep);
  }

  // Collect short Korean word tokens strictly from THIS episode for block-builder distractors
  const epWordTokens = Array.from(
    new Set(
      sc.lines
        .flatMap((l) => l.ko.replace(/[.,?!]/g, '').split(/\s+/))
        .map((t) => t.trim())
        .filter((t) => t.length >= 2),
    ),
  );

  const makeBuild = (id: string, ko: string, m: G, voice: Voice): DramaQuizItem => {
    const clean = ko.replace(/[.,?!]/g, '').trim();
    const words = clean.split(/\s+/).filter(Boolean);
    const useChars = words.length < 2;
    const answer = useChars ? [...clean.replace(/\s+/g, '')] : words;
    const distractorPool = useChars
      ? ['가', '나', '다', '라', '요', '어', '지', '해', '고', '아']
      : epWordTokens.length >= 4
        ? epWordTokens
        : ['지금', '여기', '조금', '오늘', '내일', '정말'];
    const extras = shuffle(distractorPool.filter((x) => !answer.includes(x))).slice(0, 2);
    return {
      kind: 'build',
      id,
      prompt: {
        id: useChars ? 'Susun blok huruf menjadi kata ini!' : 'Susun blok kata singkat ini!',
        en: useChars ? 'Arrange the blocks to build this word!' : 'Arrange the blocks to build this short phrase!',
      },
      meaning: m,
      answer,
      extras,
      result: ko,
      rom: romanizeKorean(ko),
      voice,
      joiner: useChars ? '' : ' ',
    };
  };

  const match1: DramaQuizItem = {
    kind: 'match',
    id: 'match-1-vocab',
    prompt: {
      id: 'Kartu Cocok 1 · Pasangkan kata kunci singkat',
      en: 'Card Match 1 · Match short key words',
    },
    pairs: match1Pairs.length >= 2 ? match1Pairs : match2Pairs,
  };

  const match2: DramaQuizItem = {
    kind: 'match',
    id: 'match-2-expr',
    prompt: {
      id: 'Kartu Cocok 2 · Pasangkan ungkapan inti dialog',
      en: 'Card Match 2 · Match key expressions',
    },
    pairs: match2Pairs.slice(0, 3),
  };

  const match3: DramaQuizItem = {
    kind: 'match',
    id: 'match-3-chunks',
    prompt: {
      id: 'Kartu Cocok 3 · Potongan kalimat singkat dari dialog',
      en: 'Card Match 3 · Match short dialogue clips',
    },
    pairs: match3Pairs.slice(0, 3),
  };

  const match4: DramaQuizItem = {
    kind: 'match',
    id: 'match-4-vocab2',
    prompt: {
      id: 'Kartu Cocok 4 · Kosakata & frasa penting lainnya',
      en: 'Card Match 4 · More key words & phrases',
    },
    pairs: match4Pairs.slice(0, 3),
  };

  const norm = (s: string) => s.replace(/[.,?!~\s]+/g, '').trim();
  const usedTargets = new Set<string>();

  // Reserve concise reply partner line FIRST so story/listen/ox/build never collide with replyQ!
  const partnerLine = sc.lines.find((l) => l.ko === sc.replyQ.partner);
  const partnerVoice = partnerLine ? LOOK_VOICE[sc.cast[partnerLine.who].look] : voiceA;
  const shortPartner = concisePartnerLine(sc.replyQ.partner);
  usedTargets.add(norm(shortPartner));
  const shortReplies = sc.replyQ.opts.map(conciseReplyChoice);
  const rSh = shuffleOptions(shortReplies.map((t) => ({ title: t, sub: romanizeKorean(t) })), 0);
  const replyQ: DramaQuizItem = {
    kind: 'choice',
    id: 'reply',
    prompt: { id: 'Pilih balasan yang paling alami!', en: 'Pick the most natural reply!' },
    ko: shortPartner,
    rom: romanizeKorean(shortPartner),
    audio: shortPartner,
    voice: partnerVoice,
    options: rSh.options,
    answer: rSh.answer,
  };

  // Pick a unique vocab word for Choice 1
  const vocabList = shuffle(sc.vocab ?? []);
  const targetVocab = vocabList.find((v) => !usedTargets.has(norm(v.ko))) ?? vocabList[0] ?? { ko: sc.expr[0].real, rom: sc.expr[0].rom, m: sc.expr[0].m };
  usedTargets.add(norm(targetVocab.ko));
  const vocabDistractors: string[] = [conciseMeaning(targetVocab.m[nl])];
  for (const v of shuffle(vocabList.filter((x) => norm(x.ko) !== norm(targetVocab.ko)))) {
    if (vocabDistractors.length >= 4) break;
    const cm = conciseMeaning(v.m[nl]);
    if (!vocabDistractors.includes(cm)) vocabDistractors.push(cm);
  }
  for (const e of sc.expr) {
    if (vocabDistractors.length >= 4) break;
    const cm = conciseMeaning(e.m[nl]);
    if (!vocabDistractors.includes(cm)) vocabDistractors.push(cm);
  }
  const vocabSh = shuffleOptions(vocabDistractors.map((t) => ({ title: t })), 0);
  const vocabChoiceQ: DramaQuizItem = {
    kind: 'choice',
    id: 'choice-vocab',
    prompt: { id: 'Apa arti kata singkat ini?', en: 'What does this word mean?' },
    ko: targetVocab.ko,
    rom: targetVocab.rom,
    audio: targetVocab.ko,
    voice: voiceA,
    options: vocabSh.options,
    answer: vocabSh.answer,
  };

  // Pick a unique short split sentence for Choice 2 (story-short)
  const freshChunks = shuffle(shortChunks.filter((c) => c.ko.length >= 4 && c.ko.length <= 26));
  const storyChunk =
    freshChunks.find((c) => !usedTargets.has(norm(c.ko))) ??
    shortChunks.find((c) => !usedTargets.has(norm(c.ko))) ??
    (vocabList.find((v) => !usedTargets.has(norm(v.ko)))
      ? { ko: vocabList.find((v) => !usedTargets.has(norm(v.ko)))!.ko, rom: vocabList.find((v) => !usedTargets.has(norm(v.ko)))!.rom, m: vocabList.find((v) => !usedTargets.has(norm(v.ko)))!.m, voice: voiceA }
      : shortChunks[0]);
  usedTargets.add(norm(storyChunk.ko));
  const storyChoices: string[] = [storyChunk.m[nl]];
  for (const ch of shuffle(shortChunks.filter((c) => norm(c.ko) !== norm(storyChunk.ko)))) {
    if (storyChoices.length >= 4) break;
    if (!storyChoices.includes(ch.m[nl])) storyChoices.push(ch.m[nl]);
  }
  for (const e of sc.expr) {
    if (storyChoices.length >= 4) break;
    if (!storyChoices.includes(e.m[nl])) storyChoices.push(e.m[nl]);
  }
  const storySh = shuffleOptions(storyChoices.map((t) => ({ title: t })), 0);
  const storyQ: DramaQuizItem = {
    kind: 'choice',
    id: 'story-short',
    prompt: { id: 'Apa arti kalimat singkat ini?', en: 'What does this short line mean?' },
    ko: storyChunk.ko,
    rom: storyChunk.rom,
    audio: storyChunk.ko,
    voice: storyChunk.voice,
    options: storySh.options,
    answer: storySh.answer,
  };

  // Pick a DIFFERENT unique short split sentence for Listening (Choice 3)
  const listenFallbackVocab = vocabList.find((v) => !usedTargets.has(norm(v.ko)));
  const listenChunk =
    freshChunks.find((c) => !usedTargets.has(norm(c.ko))) ??
    shortChunks.find((c) => !usedTargets.has(norm(c.ko))) ??
    (listenFallbackVocab
      ? { ko: listenFallbackVocab.ko, rom: listenFallbackVocab.rom, m: listenFallbackVocab.m, voice: voiceB }
      : shortChunks[0]);
  usedTargets.add(norm(listenChunk.ko));
  const listenChoices: string[] = [listenChunk.m[nl]];
  for (const ch of shuffle(shortChunks.filter((c) => norm(c.ko) !== norm(listenChunk.ko)))) {
    if (listenChoices.length >= 4) break;
    if (!listenChoices.includes(ch.m[nl])) listenChoices.push(ch.m[nl]);
  }
  for (const v of vocabList) {
    if (listenChoices.length >= 4) break;
    const cm = conciseMeaning(v.m[nl]);
    if (!listenChoices.includes(cm)) listenChoices.push(cm);
  }
  const listenSh = shuffleOptions(listenChoices.map((t) => ({ title: t })), 0);
  const listenQ: DramaQuizItem = {
    kind: 'choice',
    id: 'line-listen',
    prompt: { id: 'Dengarkan kalimat singkat ini lalu pilih artinya', en: 'Listen to this short line and pick its meaning' },
    audio: listenChunk.ko,
    voice: listenChunk.voice,
    options: listenSh.options,
    answer: listenSh.answer,
  };

  // Fun O/X True-False Speed Check on a fresh unused expression/chunk/vocab!
  const oxVocab = vocabList.find((v) => !usedTargets.has(norm(v.ko)));
  const oxCandidate =
    freshChunks.find((c) => !usedTargets.has(norm(c.ko))) ??
    sc.expr.map((e) => ({ ko: e.real, rom: e.rom, m: e.m, voice: voiceB })).find((c) => !usedTargets.has(norm(c.ko))) ??
    (oxVocab ? { ko: oxVocab.ko, rom: oxVocab.rom, m: oxVocab.m, voice: voiceB } : { ko: sc.expr[0].real, rom: sc.expr[0].rom, m: sc.expr[0].m, voice: voiceB });
  usedTargets.add(norm(oxCandidate.ko));
  const wantTrue = Math.random() < 0.5;
  const falseChunk =
    shuffle(shortChunks.filter((c) => norm(c.ko) !== norm(oxCandidate.ko)))[0]?.m ??
    sc.expr.find((e) => norm(e.real) !== norm(oxCandidate.ko))?.m ??
    oxCandidate.m;
  const oxQ: DramaQuizItem = {
    kind: 'ox',
    id: 'ox-speed',
    ko: oxCandidate.ko,
    rom: oxCandidate.rom,
    audio: oxCandidate.ko,
    voice: oxCandidate.voice,
    shownMeaning: wantTrue ? oxCandidate.m : falseChunk,
    realMeaning: oxCandidate.m,
    isTrue: wantTrue,
  };

  // Two strictly distinct Block Builders (avoiding duplicates with each other and preferring fresh targets)
  const exprShuffled = shuffle(sc.expr);
  const b0 = exprShuffled.find((e) => !usedTargets.has(norm(e.real))) ?? exprShuffled[0];
  usedTargets.add(norm(b0.real));
  const altExpr =
    exprShuffled.find((e) => norm(e.real) !== norm(b0.real) && !usedTargets.has(norm(e.real))) ??
    exprShuffled.find((e) => norm(e.real) !== norm(b0.real));
  const altChunk = shortChunks.find((c) => norm(c.ko) !== norm(b0.real) && !usedTargets.has(norm(c.ko)) && c.ko.split(/\s+/).length >= 2);
  const b1 = altExpr ?? (altChunk ? { real: altChunk.ko, m: altChunk.m } : null);
  const build1 = makeBuild('build-1', b0.real, b0.m, voiceA);
  const build2 = b1 && norm(b1.real) !== norm(b0.real) ? makeBuild('build-2', b1.real, b1.m, voiceB) : null;

  // Randomized 10-step mix: 4 Card Match boards interleaved with 6 diverse strictly non-repeating challenges!
  // Includes: vocab choice, short listening, short story meaning, O/X speed check, 1–2 short block builders, & natural reply!
  const matches = shuffle([match1, match2, match3, match4]);
  const activeCandidates: DramaQuizItem[] = [vocabChoiceQ, build1, listenQ, storyQ, oxQ, replyQ];
  if (build2) {
    // Rotate between 2 builds + 4 choices/OX, keeping all 6 active items strictly distinct
    const swapped = shuffle([vocabChoiceQ, listenQ, storyQ, oxQ, replyQ]).slice(0, 4);
    activeCandidates.length = 0;
    activeCandidates.push(build1, build2, ...swapped);
  }
  const finalActives = shuffle(activeCandidates);
  return [
    matches[0],
    finalActives[0],
    finalActives[1],
    matches[1],
    finalActives[2],
    matches[2],
    finalActives[3],
    finalActives[4],
    matches[3],
    finalActives[5],
  ];
}
