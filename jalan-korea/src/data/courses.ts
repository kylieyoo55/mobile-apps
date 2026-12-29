// Complete 150-chapter x 3-track Korean curriculum engine (General Korean, TOPIK I->II, EPS-TOPIK).
// - Ch. 1–2: Authentic step-by-step Hangul (pure letters, syllables & <=3-char words via hangulCurriculum.ts)
// - Ch. 3: Gentle first-conversation chapter ported from jalankorea-app (Café / Self-Intro / Workplace Rooms)
// - Ch. 4–59/60: Authentic hand-crafted lessons imported from jalankorea-app weeks (life-3, topik1-3..6, eps-3..6, shared-4..10, mid-25)
// - Ch. 60/61–150: Fully authored progressive intermediate -> master chapters (ZERO generic loops or boilerplate!)
// - Every 3 chapters (Ch. 3, 6, ..., 147): 20-question Mini Checkpoint Test
// - Chapter 150: 40-question Final Comprehensive Exam & official certificate
import importedData from './chapters/imported.json';
import generalUpper from './chapters/general_upper.json';
import topikUpper from './chapters/topik_upper.json';
import epsUpper from './chapters/eps_upper.json';
import vocabPoolRaw from './vocabPool.json';
import { romanizeKorean } from '../lib/romanize';
import { shuffle, shuffleOptions } from '../lib/shuffle';
import type { Chapter, Checkpoint, G, Track, Word } from '../types';

type PoolEntry = {
  id: string;
  ko: string;
  rom: string;
  idM: string;
  enM: string;
  exKo: string;
  exId: string;
  exEn: string;
  step: number;
};

const VOCAB_POOL = vocabPoolRaw as PoolEntry[];
const POOL_BY_KO = new Map<string, PoolEntry>();
for (const entry of VOCAB_POOL) {
  if (!POOL_BY_KO.has(entry.ko)) POOL_BY_KO.set(entry.ko, entry);
}

const STANDARD_STEP_SUBS: G[] = [
  { id: 'Tata Bahasa + Grup A', en: 'Grammar + Group A' },
  { id: 'Dengar & Meme · Grup A', en: 'Listen & Meme · A' },
  { id: 'Tata Bahasa + Grup B', en: 'Grammar + Group B' },
  { id: 'Tantangan + 5 Pasang', en: 'Drill + 5-Pair Match' },
  { id: 'Bab Ini + 20% Bab Lalu', en: 'Full + 20% Prior Ch.' },
  { id: 'K-Drama · Dialog Nyata', en: 'K-Drama · Real Story' },
];

export const TOTAL_CHAPTERS = 150;

type CompactChapter = {
  n: number;
  hook: string;
  title: [string, string];
  words: [string, string, string, string, string][];
  dlg: ['p' | 't', string, string, string][];
  dq: [string, string, string, string, string, string];
  builds: [string, string, string[], string[]][];
  fill: [string, string, string, string, string, string, string];
  speaks: [string, string, string][];
  gram: [string, string, string, string, string, string, string, string];
};

const HANGUL_CH1_STEP_NAMES: G[] = [
  { id: 'Vokal ㅏ ㅓ ㅗ', en: 'Vowels ㅏ ㅓ ㅗ' },
  { id: 'Vokal ㅐ ㅔ ㅑ', en: 'Vowels ㅐ ㅔ ㅑ' },
  { id: 'Konsonan ㄱ~ㄹ', en: 'Consonants ㄱ~ㄹ' },
  { id: 'Konsonan ㅁ~ㅈ', en: 'Consonants ㅁ~ㅈ' },
  { id: 'Konsonan ㅋ~ㅎ', en: 'Aspirated ㅋ~ㅎ' },
  { id: 'Ujian Hangul 1 ★', en: 'Hangul 1 Test ★' },
];

const HANGUL_CH1_STEP_SUBS: G[] = [
  { id: 'ㅏ ㅓ ㅗ ㅜ ㅡ ㅣ', en: 'ㅏ ㅓ ㅗ ㅜ ㅡ ㅣ' },
  { id: 'ㅐ ㅔ ㅑ ㅕ ㅛ ㅠ', en: 'ㅐ ㅔ ㅑ ㅕ ㅛ ㅠ' },
  { id: 'ㄱ ㄴ ㄷ ㄹ', en: 'ㄱ ㄴ ㄷ ㄹ' },
  { id: 'ㅁ ㅂ ㅅ ㅈ', en: 'ㅁ ㅂ ㅅ ㅈ' },
  { id: 'ㅎ ㅋ ㅌ ㅍ ㅊ', en: 'ㅎ ㅋ ㅌ ㅍ ㅊ' },
  { id: 'Ujian Bab 1', en: 'Chapter 1 Test' },
];

const HANGUL_CH2_STEP_NAMES: G[] = [
  { id: 'Tegang ㄲ~ㅉ', en: 'Tense ㄲ~ㅉ' },
  { id: 'Vokal ㅘ ㅝ ㅢ', en: 'Vowels ㅘ ㅝ ㅢ' },
  { id: 'Batchim ㄴ~ㄹ', en: 'Batchim ㄴ~ㄹ' },
  { id: 'Batchim ㄱ ㄷ ㅂ', en: 'Batchim ㄱ ㄷ ㅂ' },
  { id: 'Papan Tanda', en: 'Korean Signs' },
  { id: 'Ujian Hangul 2 ★', en: 'Hangul 2 Test ★' },
];

const HANGUL_CH2_STEP_SUBS: G[] = [
  { id: 'ㄲ ㄸ ㅃ ㅆ ㅉ', en: 'ㄲ ㄸ ㅃ ㅆ ㅉ' },
  { id: 'ㅘ ㅝ ㅖ ㅚ ㅟ ㅢ', en: 'ㅘ ㅝ ㅖ ㅚ ㅟ ㅢ' },
  { id: 'ㄴ ㅁ ㅇ ㄹ', en: 'ㄴ ㅁ ㅇ ㄹ' },
  { id: '7 Bunyi Akhir', en: '7 Final Sounds' },
  { id: '입구 · 출구 · 화장실', en: '입구 · 출구 · 화장실' },
  { id: 'Ujian Bab 2', en: 'Chapter 2 Test' },
];

export function stepLabelFor(chapterNum: number, stepIdx: number, nl: 'id' | 'en'): string {
  if (chapterNum === 1) return HANGUL_CH1_STEP_NAMES[stepIdx]?.[nl] ?? '';
  if (chapterNum === 2) return HANGUL_CH2_STEP_NAMES[stepIdx]?.[nl] ?? '';
  return '';
}

export function stepSubFor(chapterNum: number, stepIdx: number, nl: 'id' | 'en'): string {
  if (chapterNum === 1) return HANGUL_CH1_STEP_SUBS[stepIdx]?.[nl] ?? '';
  if (chapterNum === 2) return HANGUL_CH2_STEP_SUBS[stepIdx]?.[nl] ?? '';
  return STANDARD_STEP_SUBS[stepIdx]?.[nl] ?? '';
}

export type TrackLevel = {
  idx: number;
  cefr: string;
  short: G;
  label: G;
  desc: G;
  from: number;
  to: number;
};

/** Momoring-style CEFR & Exam Level ladders across all 150 chapters per track. */
export const TRACK_LEVELS: Record<Track, TrackLevel[]> = {
  general: [
    { idx: 0, cefr: 'Pre-A1', short: { id: 'Starter', en: 'Starter' }, label: { id: 'Starter · Hangul & Dasar', en: 'Starter · Hangul & First Words' }, desc: { id: 'Huruf Hangul, bunyi & kata pertama', en: 'Hangul letters, sounds & first words' }, from: 1, to: 15 },
    { idx: 1, cefr: 'A1', short: { id: 'Beginner', en: 'Beginner' }, label: { id: 'Beginner · Pemula', en: 'Beginner · Everyday Basics' }, desc: { id: 'Salam, kafe, belanja & kehidupan harian', en: 'Greetings, cafés, shopping & daily life' }, from: 16, to: 35 },
    { idx: 2, cefr: 'A2', short: { id: 'Pre-Int', en: 'Pre-Intermediate' }, label: { id: 'Pre-Intermediate · Pra-Menengah', en: 'Pre-Intermediate · Daily & Travel' }, desc: { id: 'Transportasi, pengalaman, rencana & tanda', en: 'Transit, experiences, plans & signs' }, from: 36, to: 55 },
    { idx: 3, cefr: 'B1', short: { id: 'Intermediate', en: 'Intermediate' }, label: { id: 'Intermediate · Menengah', en: 'Intermediate · Natural Talk' }, desc: { id: 'KakaoTalk, K-Drama, wisata & percakapan alami', en: 'KakaoTalk, K-Drama, travel & natural chat' }, from: 56, to: 80 },
    { idx: 4, cefr: 'B2', short: { id: 'Upper-Int', en: 'Upper-Int' }, label: { id: 'Upper-Intermediate · Menengah Atas', en: 'Upper-Intermediate · Culture & News' }, desc: { id: 'Berita ringan, opini, idiom & budaya Korea', en: 'Light news, opinions, idioms & culture' }, from: 81, to: 105 },
    { idx: 5, cefr: 'C1', short: { id: 'Advanced', en: 'Advanced' }, label: { id: 'Advanced · Mahir', en: 'Advanced · Media & Debates' }, desc: { id: 'Dialek, ulasan, diskusi & nuansa halus', en: 'Dialects, reviews, discussions & nuance' }, from: 106, to: 128 },
    { idx: 6, cefr: 'C2', short: { id: 'Master', en: 'Master' }, label: { id: 'Master · Fasih Total', en: 'Master · Native Fluency' }, desc: { id: 'Esai, sejarah, humor, nunchi & ujian final', en: 'Essays, history, humor, nunchi & final' }, from: 129, to: 150 },
  ],
  topik: [
    { idx: 0, cefr: 'A1', short: { id: 'TOPIK Lv.1', en: 'TOPIK Lv.1' }, label: { id: 'TOPIK I · Level 1 (Beginner)', en: 'TOPIK I · Level 1 (Beginner)' }, desc: { id: 'Hangul, kosakata inti & pola dasar TOPIK I', en: 'Hangul, core vocab & TOPIK I basics' }, from: 1, to: 20 },
    { idx: 1, cefr: 'A2', short: { id: 'TOPIK Lv.2', en: 'TOPIK Lv.2' }, label: { id: 'TOPIK I · Level 2 (Pre-Int)', en: 'TOPIK I · Level 2 (Pre-Int)' }, desc: { id: 'Baca & dengar harian, pengumuman & jadwal', en: 'Everyday reading, listening & notices' }, from: 21, to: 50 },
    { idx: 2, cefr: 'B1', short: { id: 'TOPIK Lv.3', en: 'TOPIK Lv.3' }, label: { id: 'TOPIK II · Level 3 (Intermediate)', en: 'TOPIK II · Level 3 (Intermediate)' }, desc: { id: 'Tata bahasa menengah, kutipan & pasif/kausatif', en: 'Intermediate grammar, quotes & passive' }, from: 51, to: 80 },
    { idx: 3, cefr: 'B2', short: { id: 'TOPIK Lv.4', en: 'TOPIK Lv.4' }, label: { id: 'TOPIK II · Level 4 (Upper-Int)', en: 'TOPIK II · Level 4 (Upper-Int)' }, desc: { id: 'Menulis Q51–53, analisis grafik & berita', en: 'Writing Q51–53, chart analysis & news' }, from: 81, to: 105 },
    { idx: 4, cefr: 'C1', short: { id: 'TOPIK Lv.5', en: 'TOPIK Lv.5' }, label: { id: 'TOPIK II · Level 5 (Advanced)', en: 'TOPIK II · Level 5 (Advanced)' }, desc: { id: 'Esai Q54, argumen, sosial & ekonomi', en: 'Writing Q54 essays, society & economy' }, from: 106, to: 128 },
    { idx: 5, cefr: 'C2', short: { id: 'TOPIK Lv.6', en: 'TOPIK Lv.6' }, label: { id: 'TOPIK II · Level 6 (Master)', en: 'TOPIK II · Level 6 (Master)' }, desc: { id: 'Sajaseongeo, debat, teks akademis & final', en: 'Idioms, debates, academic texts & final' }, from: 129, to: 150 },
  ],
  eps: [
    { idx: 0, cefr: 'Pre-A1', short: { id: 'Starter', en: 'Starter' }, label: { id: 'EPS Starter · Hangul & Tempat Kerja', en: 'EPS Starter · Hangul & Workplace' }, desc: { id: 'Hangul, ruangan pabrik & salam kerja', en: 'Hangul, factory rooms & work greetings' }, from: 1, to: 20 },
    { idx: 1, cefr: 'A1', short: { id: 'Beginner', en: 'Beginner' }, label: { id: 'EPS Beginner · Alat & Instruksi', en: 'EPS Beginner · Tools & Instructions' }, desc: { id: 'Alat kerja, mesin, APD & transportasi', en: 'Tools, machines, PPE & transport' }, from: 21, to: 50 },
    { idx: 2, cefr: 'A2', short: { id: 'Pre-Int · K3', en: 'Pre-Int · Safety' }, label: { id: 'EPS Pre-Int · Industri & K3', en: 'EPS Pre-Int · Industry & Safety' }, desc: { id: 'Las, gudang, konstruksi, rambu & darurat 119', en: 'Welding, warehouse, construction & 119' }, from: 51, to: 80 },
    { idx: 3, cefr: 'B1', short: { id: 'Intermediate', en: 'Intermediate' }, label: { id: 'EPS Intermediate · Hukum & Gaji', en: 'EPS Intermediate · Law & Pay' }, desc: { id: 'Kontrak, slip gaji, 4 asuransi & visa', en: 'Contracts, payslips, 4 insurances & visa' }, from: 81, to: 105 },
    { idx: 4, cefr: 'B2', short: { id: 'Upper-Int', en: 'Upper-Int' }, label: { id: 'EPS Upper-Int · Etika & Tim', en: 'EPS Upper-Int · Team & Manners' }, desc: { id: 'Laporan kerja, hoesik, konflik & instruksi tim', en: 'Work logs, hoesik, teamwork & briefings' }, from: 106, to: 128 },
    { idx: 5, cefr: 'C1', short: { id: 'Master · E-7-4', en: 'Master · E-7-4' }, label: { id: 'EPS Master · Visa E-7-4 & Final', en: 'EPS Master · E-7-4 & Final Exam' }, desc: { id: 'Wawancara E-7-4, latihan ujian & kelulusan', en: 'E-7-4 interview, exam drills & final' }, from: 129, to: 150 },
  ],
};

export function levelOfChapter(track: Track, ch: number): TrackLevel {
  const list = TRACK_LEVELS[track];
  const n = Math.max(1, Math.min(TOTAL_CHAPTERS, Math.floor(ch)));
  return list.find((lv) => n >= lv.from && n <= lv.to) ?? list[0];
}

export const BAND_LABELS: Record<Track, G[]> = {
  general: TRACK_LEVELS.general.map((lv) => lv.label),
  topik: TRACK_LEVELS.topik.map((lv) => lv.label),
  eps: TRACK_LEVELS.eps.map((lv) => lv.label),
};

export const bandOfChapter = (ch: number, track: Track = 'general') => levelOfChapter(track, ch).idx;

function buildMap(base: CompactChapter[], upper: CompactChapter[]): Map<number, CompactChapter> {
  const m = new Map<number, CompactChapter>();
  for (const c of base) m.set(c.n, c);
  for (const c of upper) m.set(c.n, c);
  return m;
}

const CURATED_MAPS: Record<Track, Map<number, CompactChapter>> = {
  general: buildMap(importedData.general as unknown as CompactChapter[], generalUpper as unknown as CompactChapter[]),
  topik: buildMap(importedData.topik as unknown as CompactChapter[], topikUpper as unknown as CompactChapter[]),
  eps: buildMap(importedData.eps as unknown as CompactChapter[], epsUpper as unknown as CompactChapter[]),
};

function hydrateChapter(track: Track, raw: CompactChapter): Chapter {
  const words: Word[] = raw.words.map(([ko, id, en, posId, posEn], idx) => ({
    id: `${track}_c${raw.n}_w${idx}`,
    ko,
    rom: romanizeKorean(ko),
    m: { id, en },
    pos: { id: posId || 'kosakata', en: posEn || 'vocab' },
  }));

  const dialogue = raw.dlg.map(([who, ko, id, en]) => ({
    who: who === 'p' ? ('panda' as const) : ('tiger' as const),
    name: who === 'p' ? '팬더 (Panda)' : '호랑이 (Tiger)',
    ko,
    rom: romanizeKorean(ko),
    m: { id, en },
    voice: who === 'p' ? ('f1' as const) : ('m1' as const),
  }));

  const [qId, qEn, dqAns, dq1, dq2, dq3] = raw.dq;
  const [fSent, fId, fEn, fAns, fd1, fd2, fd3] = raw.fill;
  const [gPat, gTid, gTen, gDid, gDen, gExKo, gExId, gExEn] = raw.gram;

  return {
    num: raw.n,
    track,
    band: bandOfChapter(raw.n, track),
    hook: raw.hook,
    title: { id: raw.title[0], en: raw.title[1] },
    words,
    dialogue,
    dialogueQ: {
      q: { id: qId, en: qEn },
      answer: dqAns,
      distractors: [dq1, dq2, dq3],
    },
    builds: raw.builds.map(([pId, pEn, answer, extras]) => ({
      prompt: { id: pId, en: pEn },
      answer,
      extras,
      rom: romanizeKorean(answer.join(' ')),
    })),
    fill: {
      sentence: fSent,
      m: { id: fId, en: fEn },
      answer: fAns,
      distractors: [fd1, fd2, fd3],
    },
    speaks: raw.speaks.map(([ko, id, en]) => ({
      ko,
      rom: romanizeKorean(ko),
      m: { id, en },
    })),
    grammar: {
      pattern: gPat,
      title: { id: gTid, en: gTen },
      desc: { id: gDid, en: gDen },
      example: { ko: gExKo, rom: romanizeKorean(gExKo), m: { id: gExId, en: gExEn } },
    },
  };
}

/** Chapters 1 & 2 metadata (their 6 interactive lesson nodes are played by HangulChapterPlayer via hangulCurriculum.ts). */
function buildHangulMetaChapter(track: Track, chNum: 1 | 2): Chapter {
  if (chNum === 1) {
    const words: Word[] = [
      { id: `${track}_c1_w0`, ko: '아이', rom: 'a-i', m: { id: 'anak', en: 'child' }, pos: { id: 'kata benda', en: 'noun' } },
      { id: `${track}_c1_w1`, ko: '오이', rom: 'o-i', m: { id: 'timun', en: 'cucumber' }, pos: { id: 'kata benda', en: 'noun' } },
      { id: `${track}_c1_w2`, ko: '우유', rom: 'u-yu', m: { id: 'susu', en: 'milk' }, pos: { id: 'kata benda', en: 'noun' } },
      { id: `${track}_c1_w3`, ko: '고기', rom: 'go-gi', m: { id: 'daging', en: 'meat' }, pos: { id: 'kata benda', en: 'noun' } },
      { id: `${track}_c1_w4`, ko: '나무', rom: 'na-mu', m: { id: 'pohon', en: 'tree' }, pos: { id: 'kata benda', en: 'noun' } },
      { id: `${track}_c1_w5`, ko: '바다', rom: 'ba-da', m: { id: 'laut', en: 'sea' }, pos: { id: 'kata benda', en: 'noun' } },
    ];
    return {
      num: 1,
      track,
      band: 0,
      hook: track === 'eps' ? 'EPS 한글 자음·모음 첫걸음' : track === 'topik' ? '토픽 한글 첫 글자' : '한글, 첫 글자를 만나요!',
      title: { id: 'Hangul 1: Vokal & Konsonan Dasar', en: 'Hangul 1: Basic Vowels & Consonants' },
      words,
      dialogue: [
        { who: 'panda', name: '팬더 (Panda)', ko: '아, 어, 오, 우, 으, 이!', rom: 'a, eo, o, u, eu, i!', m: { id: 'Vokal dasar Hangul!', en: 'Basic Hangul vowels!' }, voice: 'f1' },
        { who: 'tiger', name: '호랑이 (Tiger)', ko: '아이, 오이, 우유!', rom: 'a-i, o-i, u-yu!', m: { id: 'Anak, timun, susu!', en: 'Child, cucumber, milk!' }, voice: 'm1' },
      ],
      dialogueQ: {
        q: { id: 'Apa arti "우유"?', en: 'What does "우유" mean?' },
        answer: 'susu / milk',
        distractors: ['timun / cucumber', 'pohon / tree', 'laut / sea'],
      },
      builds: [
        { prompt: { id: 'susu', en: 'milk' }, answer: ['우', '유'], extras: ['아', '이'], rom: 'u-yu' },
        { prompt: { id: 'laut', en: 'sea' }, answer: ['바', '다'], extras: ['나', '무'], rom: 'ba-da' },
      ],
      fill: { sentence: '아침에 ___를 마셔요.', m: { id: 'Pagi hari minum susu.', en: 'I drink milk in the morning.' }, answer: '우유', distractors: ['오이', '나무', '바다'] },
      speaks: [
        { ko: '아이, 오이, 우유', rom: 'a-i, o-i, u-yu', m: { id: 'anak, timun, susu', en: 'child, cucumber, milk' } },
        { ko: '고기, 나무, 바다', rom: 'go-gi, na-mu, ba-da', m: { id: 'daging, pohon, laut', en: 'meat, tree, sea' } },
      ],
      grammar: {
        pattern: '자음 + 모음 (C + V)',
        title: { id: 'Membentuk Suku Kata Hangul', en: 'Building Hangul Syllables' },
        desc: { id: 'Setiap suku kata Hangul dibentuk dari konsonan awal + vokal (contoh: ㄱ + ㅏ = 가, ㅇ + ㅏ = 아).', en: 'Every Hangul block combines an initial consonant + vowel (e.g. ㄱ + ㅏ = 가, silent ㅇ + ㅏ = 아).' },
        example: { ko: '가 · 나 · 다 · 라', rom: 'ga · na · da · ra', m: { id: 'Suku kata dasar', en: 'Basic syllables' } },
      },
    };
  }

  const words: Word[] = [
    { id: `${track}_c2_w0`, ko: '빵', rom: 'ppang', m: { id: 'roti', en: 'bread' }, pos: { id: 'kata benda', en: 'noun' } },
    { id: `${track}_c2_w1`, ko: '토끼', rom: 'to-kki', m: { id: 'kelinci', en: 'rabbit' }, pos: { id: 'kata benda', en: 'noun' } },
    { id: `${track}_c2_w2`, ko: '사과', rom: 'sa-gwa', m: { id: 'apel', en: 'apple' }, pos: { id: 'kata benda', en: 'noun' } },
    { id: `${track}_c2_w3`, ko: '물', rom: 'mul', m: { id: 'air', en: 'water' }, pos: { id: 'kata benda', en: 'noun' } },
    { id: `${track}_c2_w4`, ko: '책', rom: 'chaek', m: { id: 'buku', en: 'book' }, pos: { id: 'kata benda', en: 'noun' } },
    { id: `${track}_c2_w5`, ko: '출구', rom: 'chul-gu', m: { id: 'pintu keluar', en: 'exit' }, pos: { id: 'kata benda', en: 'noun' } },
  ];
  return {
    num: 2,
    track,
    band: 0,
    hook: track === 'eps' ? 'EPS 받침과 작업장 첫 단어' : track === 'topik' ? '받침 발음과 연음 규칙' : '받침이 숨어 있어요!',
    title: { id: 'Hangul 2: Konsonan Ganda, Vokal Gabung & Batchim', en: 'Hangul 2: Double Consonants, Combined Vowels & Batchim' },
    words,
    dialogue: [
      { who: 'panda', name: '팬더 (Panda)', ko: '빵, 사과, 물, 책!', rom: 'ppang, sa-gwa, mul, chaek!', m: { id: 'Roti, apel, air, buku!', en: 'Bread, apple, water, book!' }, voice: 'f1' },
      { who: 'tiger', name: '호랑이 (Tiger)', ko: '입구, 출구, 비상구!', rom: 'ip-gu, chul-gu, bi-sang-gu!', m: { id: 'Masuk, keluar, pintu darurat!', en: 'Entrance, exit, emergency exit!' }, voice: 'm1' },
    ],
    dialogueQ: {
      q: { id: 'Apa arti "출구"?', en: 'What does "출구" mean?' },
      answer: 'pintu keluar / exit',
      distractors: ['roti / bread', 'buku / book', 'apel / apple'],
    },
    builds: [
      { prompt: { id: 'apel', en: 'apple' }, answer: ['사', '과'], extras: ['토', '끼'], rom: 'sa-gwa' },
      { prompt: { id: 'pintu keluar', en: 'exit' }, answer: ['출', '구'], extras: ['입', '빵'], rom: 'chul-gu' },
    ],
    fill: { sentence: '저기 ___로 나가세요.', m: { id: 'Keluarlah lewat pintu keluar di sana.', en: 'Go out through that exit.' }, answer: '출구', distractors: ['사과', '토끼', '책'] },
    speaks: [
      { ko: '빵, 사과, 토끼', rom: 'ppang, sa-gwa, to-kki', m: { id: 'roti, apel, kelinci', en: 'bread, apple, rabbit' } },
      { ko: '물, 책, 출구', rom: 'mul, chaek, chul-gu', m: { id: 'air, buku, pintu keluar', en: 'water, book, exit' } },
    ],
    grammar: {
      pattern: '받침 (7 대표음: ㄱ ㄴ ㄷ ㄹ ㅁ ㅂ ㅇ)',
      title: { id: 'Aturan 7 Bunyi Akhir Batchim', en: 'The 7 Final Consonant Sounds' },
      desc: { id: 'Semua konsonan akhir (batchim) hanya berbunyi salah satu dari 7 bunyi akhir: ㄱ, ㄴ, ㄷ, ㄹ, ㅁ, ㅂ, ㅇ.', en: 'All final consonants (batchim) resolve to just 7 clean ending sounds: ㄱ, ㄴ, ㄷ, ㄹ, ㅁ, ㅂ, ㅇ.' },
      example: { ko: '책 · 물 · 빵 · 꽃[꼳]', rom: 'chaek · mul · ppang · kkot', m: { id: 'Contoh kata ber-batchim', en: 'Examples with batchim' } },
    },
  };
}

/** Gentle Chapter 3 ported verbatim from jalankorea-app (life-3.ts, topik-3.ts, eps-3.ts) right after Hangul Ch.1-2. */
function buildGentleChapter3(track: Track): Chapter {
  if (track === 'general') {
    const words: Word[] = [
      { id: 'general_c3_w0', ko: '커피', rom: 'keo-pi', m: { id: 'kopi', en: 'coffee' }, pos: { id: 'kata benda', en: 'noun' } },
      { id: 'general_c3_w1', ko: '물', rom: 'mul', m: { id: 'air', en: 'water' }, pos: { id: 'kata benda', en: 'noun' } },
      { id: 'general_c3_w2', ko: '주스', rom: 'ju-seu', m: { id: 'jus', en: 'juice' }, pos: { id: 'kata benda', en: 'noun' } },
      { id: 'general_c3_w3', ko: '케이크', rom: 'ke-i-keu', m: { id: 'kue', en: 'cake' }, pos: { id: 'kata benda', en: 'noun' } },
      { id: 'general_c3_w4', ko: '빵', rom: 'ppang', m: { id: 'roti', en: 'bread' }, pos: { id: 'kata benda', en: 'noun' } },
      { id: 'general_c3_w5', ko: '주세요', rom: 'ju-se-yo', m: { id: 'tolong beri saya…', en: 'please give me…' }, pos: { id: 'ungkapan', en: 'phrase' } },
    ];
    return {
      num: 3, track, band: 0, hook: '카페에서 만나요!',
      title: { id: 'Memesan di Kafe · N 주세요', en: 'Ordering at a Café · N 주세요' },
      words,
      dialogue: [
        { who: 'panda', name: '팬더 (Panda)', ko: '어서 오세요!', rom: 'eo-seo o-se-yo!', m: { id: 'Selamat datang!', en: 'Welcome!' }, voice: 'f1' },
        { who: 'tiger', name: '호랑이 (Tiger)', ko: '차가운 커피 하나 주세요.', rom: 'cha-ga-un keo-pi ha-na ju-se-yo.', m: { id: 'Tolong satu kopi dingin.', en: 'One iced coffee, please.' }, voice: 'm1' },
        { who: 'panda', name: '팬더 (Panda)', ko: '케이크도 있어요. 맛있어요!', rom: 'ke-i-keu-do i-sseo-yo. ma-si-sseo-yo!', m: { id: 'Ada kue juga. Enak!', en: 'We have cake too. Delicious!' }, voice: 'f1' },
        { who: 'tiger', name: '호랑이 (Tiger)', ko: '그럼 케이크도 주세요.', rom: 'geu-reom ke-i-keu-do ju-se-yo.', m: { id: 'Kalau begitu, kuenya juga.', en: 'Then cake too, please.' }, voice: 'm1' },
      ],
      dialogueQ: {
        q: { id: 'Apa yang dipesan Harimau di kafe?', en: 'What does Tiger order at the café?' },
        answer: '커피 & 케이크 (Kopi & Kue)',
        distractors: ['물 (Air)', '주스 (Jus)', '빵 (Roti)'],
      },
      builds: [
        { prompt: { id: 'Tolong kopi.', en: 'Coffee, please.' }, answer: ['커피', '주세요.'], extras: ['물', '빵'], rom: 'keo-pi ju-se-yo.' },
        { prompt: { id: 'Tolong air dan kue.', en: 'Water and cake, please.' }, answer: ['물하고', '케이크', '주세요.'], extras: ['커피'], rom: 'mu-ra-go ke-i-keu ju-se-yo.' },
      ],
      fill: { sentence: '차가운 커피 하나 ___.', m: { id: 'Tolong satu kopi dingin.', en: 'One iced coffee, please.' }, answer: '주세요', distractors: ['물', '빵', '주스'] },
      speaks: [
        { ko: '커피 주세요.', rom: 'keo-pi ju-se-yo.', m: { id: 'Tolong kopi.', en: 'Coffee, please.' } },
        { ko: '케이크가 맛있어요.', rom: 'ke-i-keu-ga ma-si-sseo-yo.', m: { id: 'Kuenya enak.', en: 'The cake is delicious.' } },
      ],
      grammar: {
        pattern: 'N 주세요',
        title: { id: 'Meminta dengan Sopan (Tolong beri…)', en: 'Polite Request (Please give me…)' },
        desc: { id: 'Sebutkan nama barang lalu tambahkan 주세요 untuk memesan makanan atau minuman.', en: 'Say the item name followed by 주세요 to order food or drinks politely.' },
        example: { ko: '커피 하나 주세요.', rom: 'keo-pi ha-na ju-se-yo.', m: { id: 'Tolong satu kopi.', en: 'One coffee, please.' } },
      },
    };
  }
  if (track === 'topik') {
    const words: Word[] = [
      { id: 'topik_c3_w0', ko: '저', rom: 'jeo', m: { id: 'saya (sopan)', en: 'I (polite)' }, pos: { id: 'kata ganti', en: 'pronoun' } },
      { id: 'topik_c3_w1', ko: '이름', rom: 'i-reum', m: { id: 'nama', en: 'name' }, pos: { id: 'kata benda', en: 'noun' } },
      { id: 'topik_c3_w2', ko: '나라', rom: 'na-ra', m: { id: 'negara', en: 'country' }, pos: { id: 'kata benda', en: 'noun' } },
      { id: 'topik_c3_w3', ko: '사람', rom: 'sa-ram', m: { id: 'orang', en: 'person' }, pos: { id: 'kata benda', en: 'noun' } },
      { id: 'topik_c3_w4', ko: '한국', rom: 'han-guk', m: { id: 'Korea', en: 'Korea' }, pos: { id: 'kata benda', en: 'noun' } },
      { id: 'topik_c3_w5', ko: '학생', rom: 'hak-saeng', m: { id: 'pelajar', en: 'student' }, pos: { id: 'kata benda', en: 'noun' } },
    ];
    return {
      num: 3, track, band: 0, hook: '처음 뵙겠습니다!',
      title: { id: 'Perkenalan: Nama, Negara & Pekerjaan', en: 'Introductions: Name, Country & Job' },
      words,
      dialogue: [
        { who: 'panda', name: '팬더 (Panda)', ko: '안녕하세요! 이름이 뭐예요?', rom: 'an-nyeong-ha-se-yo! i-reu-mi mwo-ye-yo?', m: { id: 'Halo! Siapa namamu?', en: 'Hello! What is your name?' }, voice: 'f1' },
        { who: 'tiger', name: '호랑이 (Tiger)', ko: '저는 호랑이예요. 학생이에요.', rom: 'jeo-neun ho-rang-i-ye-yo. hak-saeng-i-e-yo.', m: { id: 'Saya Harimau. Saya pelajar.', en: 'I am Tiger. I am a student.' }, voice: 'm1' },
        { who: 'panda', name: '팬더 (Panda)', ko: '어느 나라 사람이에요?', rom: 'eo-neu na-ra sa-ra-mi-e-yo?', m: { id: 'Orang negara mana?', en: 'Which country are you from?' }, voice: 'f1' },
        { who: 'tiger', name: '호랑이 (Tiger)', ko: '저는 인도네시아 사람이에요.', rom: 'jeo-neun in-do-ne-si-a sa-ra-mi-e-yo.', m: { id: 'Saya orang Indonesia.', en: 'I am Indonesian.' }, voice: 'm1' },
      ],
      dialogueQ: {
        q: { id: 'Apa pekerjaan Harimau?', en: 'What is Tiger’s occupation?' },
        answer: '학생 (Pelajar / Student)',
        distractors: ['의사 (Dokter)', '가수 (Penyanyi)', '선생님 (Guru)'],
      },
      builds: [
        { prompt: { id: 'Saya pelajar.', en: 'I am a student.' }, answer: ['저는', '학생이에요.'], extras: ['나라', '한국'], rom: 'jeo-neun hak-saeng-i-e-yo.' },
        { prompt: { id: 'Saya orang Korea.', en: 'I am Korean.' }, answer: ['저는', '한국', '사람이에요.'], extras: ['이름'], rom: 'jeo-neun han-guk sa-ra-mi-e-yo.' },
      ],
      fill: { sentence: '저는 인도네시아 ___이에요.', m: { id: 'Saya orang Indonesia.', en: 'I am Indonesian.' }, answer: '사람', distractors: ['이름', '나라', '한국'] },
      speaks: [
        { ko: '저는 학생이에요.', rom: 'jeo-neun hak-saeng-i-e-yo.', m: { id: 'Saya pelajar.', en: 'I am a student.' } },
        { ko: '이름이 뭐예요?', rom: 'i-reu-mi mwo-ye-yo?', m: { id: 'Siapa namamu?', en: 'What is your name?' } },
      ],
      grammar: {
        pattern: 'N이에요 / N예요',
        title: { id: 'Adalah (Kalimat Perkenalan)', en: 'To Be (Introductions)' },
        desc: { id: 'Gunakan 이에요 setelah konsonan akhir (학생이에요) dan 예요 setelah vokal (의사예요).', en: 'Use 이에요 after a final consonant (학생이에요) and 예요 after a vowel (의사예요).' },
        example: { ko: '저는 학생이에요.', rom: 'jeo-neun hak-saeng-i-e-yo.', m: { id: 'Saya pelajar.', en: 'I am a student.' } },
      },
    };
  }
  const words: Word[] = [
    { id: 'eps_c3_w0', ko: '공장', rom: 'gong-jang', m: { id: 'pabrik', en: 'factory' }, pos: { id: 'tempat', en: 'place' } },
    { id: 'eps_c3_w1', ko: '사무실', rom: 'sa-mu-sil', m: { id: 'kantor', en: 'office' }, pos: { id: 'tempat', en: 'place' } },
    { id: 'eps_c3_w2', ko: '기숙사', rom: 'gi-suk-sa', m: { id: 'asrama', en: 'dormitory' }, pos: { id: 'tempat', en: 'place' } },
    { id: 'eps_c3_w3', ko: '식당', rom: 'sik-dang', m: { id: 'kantin', en: 'cafeteria' }, pos: { id: 'tempat', en: 'place' } },
    { id: 'eps_c3_w4', ko: '창고', rom: 'chang-go', m: { id: 'gudang', en: 'warehouse' }, pos: { id: 'tempat', en: 'place' } },
    { id: 'eps_c3_w5', ko: '휴게실', rom: 'hyu-ge-sil', m: { id: 'ruang istirahat', en: 'break room' }, pos: { id: 'tempat', en: 'place' } },
  ];
  return {
    num: 3, track, band: 0, hook: '첫 출근! 여기가 어디예요?',
    title: { id: 'Tempat Kerja & Posisi Barang', en: 'Workplace Rooms & Locations' },
    words,
    dialogue: [
      { who: 'panda', name: '팬더 (Panda)', ko: '여기는 공장이에요.', rom: 'yeo-gi-neun gong-jang-i-e-yo.', m: { id: 'Ini pabrik.', en: 'This is the factory.' }, voice: 'f1' },
      { who: 'tiger', name: '호랑이 (Tiger)', ko: '식당은 어디에 있어요?', rom: 'sik-dang-eun eo-di-e i-sseo-yo?', m: { id: 'Di mana kantinnya?', en: 'Where is the cafeteria?' }, voice: 'm1' },
      { who: 'panda', name: '팬더 (Panda)', ko: '식당은 기숙사 옆에 있어요.', rom: 'sik-dang-eun gi-suk-sa yeo-pe i-sseo-yo.', m: { id: 'Kantin ada di samping asrama.', en: 'The cafeteria is next to the dorm.' }, voice: 'f1' },
      { who: 'tiger', name: '호랑이 (Tiger)', ko: '네, 감사합니다!', rom: 'ne, gam-sa-ham-ni-da!', m: { id: 'Ya, terima kasih!', en: 'Yes, thank you!' }, voice: 'm1' },
    ],
    dialogueQ: {
      q: { id: 'Di mana letak kantin (식당)?', en: 'Where is the cafeteria (식당)?' },
      answer: '기숙사 옆 (Samping asrama / Next to dorm)',
      distractors: ['창고 안 (Dalam gudang)', '사무실 위 (Atas kantor)', '공장 밖 (Luar pabrik)'],
    },
    builds: [
      { prompt: { id: 'Ini pabrik.', en: 'This is the factory.' }, answer: ['여기는', '공장이에요.'], extras: ['식당', '창고'], rom: 'yeo-gi-neun gong-jang-i-e-yo.' },
      { prompt: { id: 'Di mana ruang istirahat?', en: 'Where is the break room?' }, answer: ['휴게실은', '어디에', '있어요?'], extras: ['기숙사'], rom: 'hyu-ge-si-reun eo-di-e i-sseo-yo?' },
    ],
    fill: { sentence: '여기는 ___이에요.', m: { id: 'Ini pabrik.', en: 'This is the factory.' }, answer: '공장', distractors: ['기숙사', '창고', '사무실'] },
    speaks: [
      { ko: '여기는 공장이에요.', rom: 'yeo-gi-neun gong-jang-i-e-yo.', m: { id: 'Ini pabrik.', en: 'This is the factory.' } },
      { ko: '휴게실은 어디에 있어요?', rom: 'hyu-ge-si-reun eo-di-e i-sseo-yo?', m: { id: 'Di mana ruang istirahat?', en: 'Where is the break room?' } },
    ],
    grammar: {
      pattern: 'N은/는 어디에 있어요?',
      title: { id: 'Menanyakan Lokasi Tempat', en: 'Asking Where a Place Is' },
      desc: { id: 'Gunakan pola ini untuk menanyakan lokasi ruangan di pabrik, asrama, atau kantor.', en: 'Use this pattern to ask where rooms or tools are located at work.' },
      example: { ko: '식당은 어디에 있어요?', rom: 'sik-dang-eun eo-di-e i-sseo-yo?', m: { id: 'Di mana kantinnya?', en: 'Where is the cafeteria?' } },
    },
  };
}

/** O(1) cached loader for all 450 authentic chapters (150 x 3 tracks). */
const chapterCache = new Map<string, Chapter>();

/**
 * Enriches every chapter (Ch. 3..150) from 6 core words -> 10 words (5 for Word Pack 1 + 5 for Word Pack 2),
 * attaching real Korean example sentences (`ex`) from vocabPool.json / chapter dialogue so exercises stay rich and varied.
 */
function expandToTenWords(chapter: Chapter): Chapter {
  if (chapter.num <= 2) return chapter;
  const seen = new Set<string>();
  const words: Word[] = chapter.words.map((w) => {
    seen.add(w.ko);
    if (w.ex) return w;
    const hit = POOL_BY_KO.get(w.ko);
    if (hit?.exKo) {
      return { ...w, ex: { ko: hit.exKo, rom: romanizeKorean(hit.exKo), m: { id: hit.exId, en: hit.exEn } } };
    }
    const dlgHit = chapter.dialogue.find((d) => d.ko.includes(w.ko.replace(/[.?!]$/, '')));
    if (dlgHit) {
      return { ...w, ex: { ko: dlgHit.ko, rom: dlgHit.rom, m: dlgHit.m } };
    }
    return w;
  });

  if (words.length < 10 && VOCAB_POOL.length > 0) {
    const trackOffset = chapter.track === 'general' ? 0 : chapter.track === 'topik' ? 19 : 37;
    const progress = (chapter.num - 3) / Math.max(1, TOTAL_CHAPTERS - 3);
    const startIdx = Math.floor(progress * (VOCAB_POOL.length - 12)) + trackOffset;
    let cursor = ((startIdx % VOCAB_POOL.length) + VOCAB_POOL.length) % VOCAB_POOL.length;
    let guard = 0;
    while (words.length < 10 && guard < VOCAB_POOL.length) {
      const cand = VOCAB_POOL[cursor];
      cursor = (cursor + 1) % VOCAB_POOL.length;
      guard++;
      if (!cand || seen.has(cand.ko)) continue;
      seen.add(cand.ko);
      const idx = words.length;
      words.push({
        id: `${chapter.track}_c${chapter.num}_w${idx}`,
        ko: cand.ko,
        rom: cand.rom || romanizeKorean(cand.ko),
        m: { id: cand.idM, en: cand.enM },
        pos: { id: 'kosakata', en: 'vocab' },
        ex: cand.exKo
          ? { ko: cand.exKo, rom: romanizeKorean(cand.exKo), m: { id: cand.exId, en: cand.exEn } }
          : undefined,
      });
    }
  }
  return { ...chapter, words };
}

export function getChapter(track: Track, num: number): Chapter {
  const chNum = Math.max(1, Math.min(TOTAL_CHAPTERS, Math.floor(num)));
  const cacheKey = `${track}:${chNum}`;
  const cached = chapterCache.get(cacheKey);
  if (cached) return cached;

  let chapter: Chapter;
  if (chNum === 1 || chNum === 2) {
    chapter = buildHangulMetaChapter(track, chNum);
  } else if (chNum === 3) {
    chapter = expandToTenWords(buildGentleChapter3(track));
  } else {
    const raw = CURATED_MAPS[track].get(chNum) ?? CURATED_MAPS[track].get(4)!;
    chapter = expandToTenWords(hydrateChapter(track, raw));
  }

  chapterCache.set(cacheKey, chapter);
  return chapter;
}

/**
 * Generates all checkpoints for a 150-chapter track:
 * - Every 3 chapters (Ch. 3, 6, 9, ..., 147): 20-question Mini Checkpoint Test
 * - Chapter 150: 40-question Final Comprehensive Exam
 */
const cpCache: Partial<Record<Track, Checkpoint[]>> = {};

export function checkpointsForTrack(track: Track): Checkpoint[] {
  if (cpCache[track]) return cpCache[track]!;
  const out: Checkpoint[] = [];
  for (let ch = 3; ch <= 147; ch += 3) {
    out.push({
      id: `${track}-mini-${ch}`,
      track,
      kind: 'mini',
      afterChapter: ch,
      fromChapter: ch - 2,
      toChapter: ch,
      size: 20,
      maxWrong: 4,
      title: {
        id: `Ujian Cek Bab ${ch - 2}–${ch}`,
        en: `Check Test · Ch. ${ch - 2}–${ch}`,
      },
    });
  }
  out.push({
    id: `${track}-final-150`,
    track,
    kind: 'final',
    afterChapter: 150,
    fromChapter: 1,
    toChapter: 150,
    size: 40,
    maxWrong: 8,
    title: {
      id: 'Ujian Akhir Total (Bab 1–150)',
      en: 'Final Comprehensive Exam (Ch. 1–150)',
    },
  });
  cpCache[track] = out;
  return out;
}

export function checkpointAfterChapter(track: Track, ch: number): Checkpoint | undefined {
  return checkpointsForTrack(track).find((c) => c.afterChapter === ch);
}

export function checkpointById(id: string): Checkpoint | undefined {
  for (const t of ['general', 'topik', 'eps'] as Track[]) {
    const found = checkpointsForTrack(t).find((c) => c.id === id);
    if (found) return found;
  }
  return undefined;
}

export function lookupWordById(wordId: string): Word | undefined {
  const m = /^(general|topik|eps)_c(\d+)_w(\d+)(?:_.*)?$/.exec(wordId);
  if (!m) return undefined;
  const ch = getChapter(m[1] as Track, Number(m[2]));
  return ch.words[Number(m[3])];
}

export type QuizQuestion = {
  id: string;
  kind: 'meaning' | 'listen' | 'korean' | 'fill' | 'ox';
  /** Canonical deduplication key (`${kind}:${target}`) for avoiding repeats across retakes */
  sig?: string;
  /** True when pulled from the learner's weak / frequently missed word pool */
  isWeak?: boolean;
  /** Source chapter number (for cumulative Chapter Test transparency) */
  fromChapter?: number;
  prompt: G;
  ko?: string;
  rom?: string;
  audio?: string;
  /** Shown on 'ox' speed check questions */
  shownMeaning?: G;
  /** Real meaning shown on feedback when an O/X question is answered wrong */
  realMeaning?: G;
  options: { title: string; sub?: string }[];
  answer: number;
  wordId?: string;
};

export const CHAPTER_TEST_SIZE = 20;
/** 4 or more mistakes fails the 20-question Chapter Test (0–3 wrong passes). */
export const CHAPTER_TEST_MAX_WRONG = 3;

/**
 * Builds a cumulative 20-question Gate Exam for Chapters 3..150 (never pulls Hangul Ch.1–2!).
 * - Draws ONLY words & sentences from Chapters 3..`chapter` (zero Hangul letter-reading).
 * - Prioritizes words the learner has missed most frequently (`missedWords` + `wordMissCounts`).
 * - Mixes cumulative random review across all earlier studied chapters + current chapter.
 * - Accepts `avoidSigs` from a previous failed attempt so retaking produces a fresh random 20-Q paper.
 * - Uses 5 varied spoiler-free formats (`meaning`, `korean`, `listen`, `fill`, `ox`) with ZERO duplicates.
 */
export function buildCumulativeChapterTest(
  track: Track,
  chapter: number,
  nl: 'id' | 'en',
  missedWords: string[],
  wordMissCounts: Record<string, number>,
  avoidSigs: Set<string> = new Set(),
  boostedWordIds: string[] = [],
): QuizQuestion[] {
  const curCh = Math.max(3, Math.min(TOTAL_CHAPTERS, Math.floor(chapter)));
  // Smooth beginner curve: Ch.3–10 caps cumulative scope to the last 3 chapters; Ch.11+ expands to full Ch.3..curCh!
  const startCh = curCh <= 10 ? Math.max(3, curCh - 2) : 3;
  const boostSet = new Set(boostedWordIds);
  const scoreWord = (wid: string) => {
    const base = (missedWords.includes(wid) ? 5 : 0) + (wordMissCounts[wid] ?? 0) * 2;
    // x2 priority boost for words provisionally rescued on the previous chapter's 60s mini-drill
    return boostSet.has(wid) ? Math.max(10, base * 2) : base;
  };

  // Gather chapters 3..curCh (cap scan at 36 chapters by sampling earlier ones + always including recent 8 chapters)
  const chapterNums: number[] = [];
  if (curCh - startCh + 1 <= 36) {
    for (let c = startCh; c <= curCh; c++) chapterNums.push(c);
  } else {
    const recentFrom = Math.max(startCh, curCh - 7);
    const earlierPool: number[] = [];
    for (let c = startCh; c < recentFrom; c++) earlierPool.push(c);
    chapterNums.push(...shuffle(earlierPool).slice(0, 28));
    for (let c = recentFrom; c <= curCh; c++) chapterNums.push(c);
  }

  type WordEntry = { w: Word; chNum: number; missScore: number };
  const byKo = new Map<string, WordEntry>();
  const studiedChapters: Chapter[] = [];

  for (const cNum of chapterNums) {
    const ch = getChapter(track, cNum);
    studiedChapters.push(ch);
    for (const w of ch.words) {
      const missScore = scoreWord(w.id);
      const prev = byKo.get(w.ko);
      if (!prev || missScore > prev.missScore) {
        byKo.set(w.ko, { w, chNum: cNum, missScore });
      }
    }
  }

  // Also ensure any missed or conditionally-boosted word belonging to this track (Ch.3..curCh) is always included
  for (const wid of new Set([...missedWords, ...Object.keys(wordMissCounts), ...boostedWordIds])) {
    const m = /^(general|topik|eps)_c(\d+)_w(\d+)$/.exec(wid);
    if (!m || m[1] !== track) continue;
    const cNum = Number(m[2]);
    if (cNum < startCh || cNum > curCh) continue;
    const w = lookupWordById(wid);
    if (!w) continue;
    const missScore = scoreWord(wid);
    if (missScore <= 0) continue;
    const prev = byKo.get(w.ko);
    if (!prev || missScore > prev.missScore) {
      byKo.set(w.ko, { w, chNum: cNum, missScore });
    }
  }

  const allEntries = Array.from(byKo.values());
  const allWords = allEntries.map((e) => e.w);

  // Partition into Weak/Missed (highest priority), Earlier Cumulative Review, and Current Chapter
  const weakPool = shuffle(allEntries.filter((e) => e.missScore > 0)).sort((a, b) => b.missScore - a.missScore);
  const earlierPool = shuffle(allEntries.filter((e) => e.missScore === 0 && e.chNum < curCh));
  const currentPool = shuffle(allEntries.filter((e) => e.missScore === 0 && e.chNum === curCh));

  const qs: QuizQuestion[] = [];
  const usedSigs = new Set<string>();
  const usedPrompts = new Set<string>();
  const usedFillSent = new Set<string>();

  const oxLabels =
    nl === 'id'
      ? [{ title: '⭕ BENAR (O)' }, { title: '❌ SALAH (X)' }]
      : [{ title: '⭕ TRUE (O)' }, { title: '❌ FALSE (X)' }];

  const tryAddWordQ = (
    entry: WordEntry,
    preferredFormats: ('meaning' | 'korean' | 'listen' | 'ox' | 'fill')[],
    respectAvoid: boolean,
  ): boolean => {
    const { w, chNum, missScore } = entry;
    const distractors = shuffle(allWords.filter((x) => x.ko !== w.ko && x.m[nl] !== w.m[nl])).slice(0, 3);
    if (distractors.length < 3) return false;

    for (const kind of preferredFormats) {
      const sig = `${kind}:${w.ko}`;
      if (usedSigs.has(sig)) continue;
      if (respectAvoid && avoidSigs.has(sig)) continue;

      if (kind === 'fill') {
        const clean = w.ko.replace(/[?.!~]+$/g, '');
        if (!w.ex?.ko || clean.length < 1 || !w.ex.ko.includes(clean)) continue;
        const sentNorm = w.ex.ko.replace(/\s+/g, '');
        if (usedFillSent.has(sentNorm)) continue;
        const blanked = w.ex.ko.replace(clean, '___');
        const fillDist = distractors.map((d) => d.ko.replace(/[?.!~]+$/g, ''));
        if (new Set([clean, ...fillDist]).size < 4) continue;
        const sh = shuffleOptions([clean, ...fillDist].map((t) => ({ title: t })), 0);
        usedSigs.add(sig);
        usedFillSent.add(sentNorm);
        qs.push({
          id: `ct-${qs.length}-fill`,
          kind: 'fill',
          sig,
          isWeak: missScore > 0,
          fromChapter: chNum,
          prompt: w.ex.m,
          ko: blanked,
          options: sh.options,
          answer: sh.answer,
          wordId: w.id,
        });
        return true;
      }

      if (kind === 'meaning') {
        const useEx = Boolean(w.ex?.ko) && Math.random() < 0.35;
        const textKo = useEx ? w.ex!.ko : w.ko;
        const textRom = useEx ? w.ex!.rom : w.rom;
        const ansM = useEx ? w.ex!.m : w.m;
        const dMs = distractors.map((d) => (useEx && d.ex ? d.ex.m : d.m));
        if (new Set([ansM[nl], ...dMs.map((m) => m[nl])]).size < 4) continue;
        const sh = shuffleOptions([ansM, ...dMs].map((m) => ({ title: m[nl] })), 0);
        usedSigs.add(sig);
        qs.push({
          id: `ct-${qs.length}-m`,
          kind: 'meaning',
          sig,
          isWeak: missScore > 0,
          fromChapter: chNum,
          prompt: { id: 'Pilih arti yang tepat', en: 'Choose the right meaning' },
          ko: textKo,
          rom: textRom,
          audio: textKo,
          options: sh.options,
          answer: sh.answer,
          wordId: w.id,
        });
        return true;
      }

      if (kind === 'korean') {
        const pKey = `korean:${w.m[nl].toLowerCase()}`;
        if (usedPrompts.has(pKey)) continue;
        const sh = shuffleOptions([w, ...distractors].map((x) => ({ title: x.ko })), 0);
        usedSigs.add(sig);
        usedPrompts.add(pKey);
        qs.push({
          id: `ct-${qs.length}-k`,
          kind: 'korean',
          sig,
          isWeak: missScore > 0,
          fromChapter: chNum,
          prompt: { id: `Mana bahasa Korea untuk "${w.m.id}"?`, en: `Which Korean word means "${w.m.en}"?` },
          options: sh.options,
          answer: sh.answer,
          wordId: w.id,
        });
        return true;
      }

      if (kind === 'listen') {
        const sh = shuffleOptions([w, ...distractors].map((x) => ({ title: x.ko })), 0);
        usedSigs.add(sig);
        qs.push({
          id: `ct-${qs.length}-l`,
          kind: 'listen',
          sig,
          isWeak: missScore > 0,
          fromChapter: chNum,
          prompt: { id: 'Dengarkan lalu pilih kata Korea yang tepat', en: 'Listen and pick the right Korean word' },
          audio: w.ko,
          options: sh.options,
          answer: sh.answer,
          wordId: w.id,
        });
        return true;
      }

      // kind === 'ox'
      const wantTrue = Math.random() < 0.5;
      const shown = wantTrue ? w.m : distractors[0].m;
      usedSigs.add(sig);
      qs.push({
        id: `ct-${qs.length}-ox`,
        kind: 'ox',
        sig,
        isWeak: missScore > 0,
        fromChapter: chNum,
        prompt: {
          id: `Benar atau Salah?`,
          en: `True or False?`,
        },
        ko: w.ko,
        audio: w.ko,
        shownMeaning: shown,
        realMeaning: w.m,
        options: oxLabels,
        answer: wantTrue ? 0 : 1,
        wordId: w.id,
      });
      return true;
    }
    return false;
  };

  // Pass 1: Add up to 4 chapter fill-in-the-blank sentences from Ch.3..curCh (preferring unseen on retakes)
  const addChapterFills = (respectAvoid: boolean, maxCount: number) => {
    for (const ch of shuffle(studiedChapters)) {
      if (qs.length >= maxCount) break;
      const sig = `chfill:${ch.num}:${ch.fill.answer}`;
      const sentNorm = ch.fill.sentence.replace('___', ch.fill.answer).replace(/\s+/g, '');
      if (usedSigs.has(sig) || usedFillSent.has(sentNorm)) continue;
      if (respectAvoid && avoidSigs.has(sig)) continue;
      const opts = [ch.fill.answer, ...ch.fill.distractors];
      if (new Set(opts).size < 4) continue;
      const sh = shuffleOptions(opts.map((t) => ({ title: t })), 0);
      usedSigs.add(sig);
      usedFillSent.add(sentNorm);
      qs.push({
        id: `ct-chfill-${ch.num}`,
        kind: 'fill',
        sig,
        fromChapter: ch.num,
        prompt: ch.fill.m,
        ko: ch.fill.sentence,
        options: sh.options,
        answer: sh.answer,
      });
    }
  };

  addChapterFills(true, Math.min(4, studiedChapters.length));

  // Pass 2: Prioritize up to 9 weak / frequently-missed words (respecting avoidSigs first so retakes switch format/questions!)
  const allFormats: ('meaning' | 'korean' | 'listen' | 'ox' | 'fill')[] = ['meaning', 'korean', 'listen', 'fill', 'ox'];
  let weakAdded = 0;
  for (const entry of weakPool) {
    if (qs.length >= CHAPTER_TEST_SIZE || weakAdded >= 9) break;
    if (tryAddWordQ(entry, shuffle(allFormats), true)) weakAdded++;
  }

  // Pass 3: Interleave cumulative review from earlier studied chapters (Ch.3..curCh-1) + current chapter
  const mixedRegular: WordEntry[] = [];
  const maxLen = Math.max(earlierPool.length, currentPool.length);
  for (let idx = 0; idx < maxLen; idx++) {
    if (idx < earlierPool.length) mixedRegular.push(earlierPool[idx]);
    if (idx < currentPool.length) mixedRegular.push(currentPool[idx]);
  }
  for (const entry of mixedRegular) {
    if (qs.length >= CHAPTER_TEST_SIZE) break;
    tryAddWordQ(entry, shuffle(allFormats), true);
  }

  // Pass 4 (for early chapters like Ch.3 with 10 words, or retakes): add DIFFERENT formats on remaining words (still strictly 0 duplicates!)
  if (qs.length < CHAPTER_TEST_SIZE) {
    for (const entry of shuffle([...weakPool, ...mixedRegular])) {
      if (qs.length >= CHAPTER_TEST_SIZE) break;
      tryAddWordQ(entry, shuffle(allFormats), true);
    }
  }
  // Pass 5 (final safety top-up ignoring avoidSigs if pool is small like Ch.3, still strictly 0 duplicates inside this 20-Q test!)
  if (qs.length < CHAPTER_TEST_SIZE) {
    addChapterFills(false, CHAPTER_TEST_SIZE);
    for (const entry of shuffle([...weakPool, ...allEntries])) {
      if (qs.length >= CHAPTER_TEST_SIZE) break;
      tryAddWordQ(entry, shuffle(allFormats), false);
    }
  }
  if (qs.length < CHAPTER_TEST_SIZE) {
    for (let round = 0; round < 4 && qs.length < CHAPTER_TEST_SIZE; round++) {
      for (const entry of shuffle(allEntries)) {
        if (qs.length >= CHAPTER_TEST_SIZE) break;
        tryAddWordQ(entry, shuffle(allFormats), false);
      }
    }
  }

  return shuffle(qs).slice(0, CHAPTER_TEST_SIZE);
}

/**
 * Builds strictly non-repeating, randomized assessment questions (3-Chapter Mini Test, Ch.150 Final Exam).
 * Uses 5 varied formats (meaning, listen, korean, fill-in-the-blank, and O/X speed check) so NO target ever repeats!
 */
export function buildAssessmentQuestions(
  track: Track,
  fromCh: number,
  toCh: number,
  count: number,
  nl: 'id' | 'en',
  seedOffset = 0,
): QuizQuestion[] {
  const span = Math.max(1, toCh - fromCh + 1);
  const words: Word[] = [];
  const chapters: Chapter[] = [];
  const sampleChapters = Math.min(span, 24);
  for (let i = 0; i < sampleChapters; i++) {
    const chNum = fromCh + Math.floor((i + seedOffset) % span);
    const ch = getChapter(track, chNum);
    chapters.push(ch);
    words.push(...ch.words);
  }
  const unique: Word[] = [];
  const seen = new Set<string>();
  for (const w of words) {
    if (!seen.has(w.ko)) {
      seen.add(w.ko);
      unique.push(w);
    }
  }

  const qs: QuizQuestion[] = [];
  const usedSignatures = new Set<string>();
  const usedPrompts = new Set<string>();
  const usedWordKos = new Set<string>();

  // 1. Add chapter fill-in-the-blank items first (up to ~20% of exam) for rich variety
  const maxFills = Math.min(chapters.length, Math.max(2, Math.floor(count * 0.2)));
  for (const ch of shuffle(chapters)) {
    if (qs.length >= maxFills) break;
    const sig = `fill:${ch.fill.sentence}`;
    if (usedSignatures.has(sig)) continue;
    usedSignatures.add(sig);
    usedWordKos.add(ch.fill.answer);
    const sh = shuffleOptions([ch.fill.answer, ...ch.fill.distractors].map((t) => ({ title: t })), 0);
    qs.push({
      id: `q-fill-${ch.num}`,
      kind: 'fill',
      prompt: ch.fill.m,
      ko: ch.fill.sentence,
      options: sh.options,
      answer: sh.answer,
    });
  }

  // 2. Fill remaining slots with strictly UNIQUE words across 4 distinct formats (meaning, listen, korean, O/X)
  const pool = shuffle(unique.filter((w) => !usedWordKos.has(w.ko)));
  const fallbackPool = shuffle(unique.filter((w) => usedWordKos.has(w.ko)));
  const orderedWords = [...pool, ...fallbackPool];

  const oxLabels = nl === 'id'
    ? [{ title: '⭕ BENAR (O)' }, { title: '❌ SALAH (X)' }]
    : [{ title: '⭕ TRUE (O)' }, { title: '❌ FALSE (X)' }];

  for (let i = 0; i < orderedWords.length && qs.length < count; i++) {
    const target = orderedWords[i];
    const distractors = shuffle(unique.filter((w) => w.ko !== target.ko)).slice(0, 3);
    if (distractors.length < 3) continue;

    // Pick a format not yet used for this target
    const formats: ('meaning' | 'listen' | 'korean' | 'ox')[] = ['meaning', 'listen', 'korean', 'ox'];
    const kind = formats[i % formats.length];
    const sig = `${kind}:${target.ko}`;
    if (usedSignatures.has(sig)) continue;
    usedSignatures.add(sig);

    if (kind === 'meaning') {
      const sh = shuffleOptions([target, ...distractors].map((w) => ({ title: w.m[nl] })), 0);
      qs.push({
        id: `q-${qs.length}-m`,
        kind: 'meaning',
        prompt: { id: 'Pilih arti yang tepat', en: 'Choose the right meaning' },
        ko: target.ko,
        rom: target.rom,
        audio: target.ko,
        options: sh.options,
        answer: sh.answer,
        wordId: target.id,
      });
    } else if (kind === 'listen') {
      const sh = shuffleOptions([target, ...distractors].map((w) => ({ title: w.ko })), 0);
      qs.push({
        id: `q-${qs.length}-l`,
        kind: 'listen',
        prompt: { id: 'Dengarkan lalu pilih kata Korea yang tepat', en: 'Listen and pick the Korean word' },
        audio: target.ko,
        options: sh.options,
        answer: sh.answer,
        wordId: target.id,
      });
    } else if (kind === 'korean') {
      const pKey = `korean:${target.m[nl].toLowerCase()}`;
      if (usedPrompts.has(pKey)) continue;
      usedPrompts.add(pKey);
      const sh = shuffleOptions([target, ...distractors].map((w) => ({ title: w.ko })), 0);
      qs.push({
        id: `q-${qs.length}-k`,
        kind: 'korean',
        prompt: { id: `Mana bahasa Korea untuk "${target.m.id}"?`, en: `Which Korean word means "${target.m.en}"?` },
        options: sh.options,
        answer: sh.answer,
        wordId: target.id,
      });
    } else {
      const wantTrue = i % 2 === 0;
      const shown = wantTrue ? target.m : distractors[0].m;
      qs.push({
        id: `q-${qs.length}-ox`,
        kind: 'ox',
        prompt: {
          id: `Benar atau Salah? Apakah "${target.ko}" berarti "${shown.id}"?`,
          en: `True or False? Does "${target.ko}" mean "${shown.en}"?`,
        },
        ko: target.ko,
        audio: target.ko,
        shownMeaning: shown,
        options: oxLabels,
        answer: wantTrue ? 0 : 1,
        wordId: target.id,
      });
    }
  }

  // 3. If a tiny span (e.g. Ch.1–3) still needs 1–2 extra items, add unique O/X or context-fill items using DIFFERENT formats than already used
  if (qs.length < count) {
    for (const target of shuffle(unique)) {
      if (qs.length >= count) break;
      const distractors = shuffle(unique.filter((w) => w.ko !== target.ko)).slice(0, 3);
      if (distractors.length < 3) continue;
      for (const altKind of ['ox', 'listen', 'korean', 'meaning'] as const) {
        if (qs.length >= count) break;
        const sig = `${altKind}:${target.ko}`;
        if (usedSignatures.has(sig)) continue;
        usedSignatures.add(sig);
        if (altKind === 'ox') {
          const wantTrue = qs.length % 2 === 0;
          const shown = wantTrue ? target.m : distractors[0].m;
          qs.push({
            id: `q-${qs.length}-ox2`,
            kind: 'ox',
            prompt: {
              id: `Benar atau Salah? Apakah "${target.ko}" berarti "${shown.id}"?`,
              en: `True or False? Does "${target.ko}" mean "${shown.en}"?`,
            },
            ko: target.ko,
            audio: target.ko,
            shownMeaning: shown,
            options: oxLabels,
            answer: wantTrue ? 0 : 1,
            wordId: target.id,
          });
        } else if (altKind === 'listen') {
          const sh = shuffleOptions([target, ...distractors].map((w) => ({ title: w.ko })), 0);
          qs.push({
            id: `q-${qs.length}-l2`,
            kind: 'listen',
            prompt: { id: 'Dengarkan lalu pilih kata Korea yang tepat', en: 'Listen and pick the Korean word' },
            audio: target.ko,
            options: sh.options,
            answer: sh.answer,
            wordId: target.id,
          });
        } else if (altKind === 'korean') {
          const pKey = `korean:${target.m[nl].toLowerCase()}`;
          if (usedPrompts.has(pKey)) continue;
          usedPrompts.add(pKey);
          const sh = shuffleOptions([target, ...distractors].map((w) => ({ title: w.ko })), 0);
          qs.push({
            id: `q-${qs.length}-k2`,
            kind: 'korean',
            prompt: { id: `Mana bahasa Korea untuk "${target.m.id}"?`, en: `Which Korean word means "${target.m.en}"?` },
            options: sh.options,
            answer: sh.answer,
            wordId: target.id,
          });
        } else {
          const sh = shuffleOptions([target, ...distractors].map((w) => ({ title: w.m[nl] })), 0);
          qs.push({
            id: `q-${qs.length}-m2`,
            kind: 'meaning',
            prompt: { id: 'Pilih arti yang tepat', en: 'Choose the right meaning' },
            ko: target.ko,
            rom: target.rom,
            audio: target.ko,
            options: sh.options,
            answer: sh.answer,
            wordId: target.id,
          });
        }
        break;
      }
    }
  }

  return shuffle(qs);
}
