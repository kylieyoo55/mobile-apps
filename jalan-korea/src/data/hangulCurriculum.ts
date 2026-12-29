// Authentic step-by-step Hangul Chapters 1 & 2 ported directly from jalankorea-app (hangul-1.ts & hangul-2.ts).
// Principle: ONLY letters, syllables, and short words (<=3 syllables) with Zone A ultra-accurate WaveNet audio.
// ZERO sentences until Chapter 3!
import type { G } from '../types';

export type HangulLessonItem =
  | {
      k: 'h_info';
      title: G;
      body: G;
      art: string;
    }
  | {
      k: 'h_card';
      ko: string;
      say: string;
      rom: string;
      m: G;
      art: string;
      badge: 'LETTER' | 'SYLLABLE' | 'WORD';
    }
  | {
      k: 'h_hear';
      say: string;
      prompt: G;
      opts: string[];
      ans: number;
    }
  | {
      k: 'h_build';
      meaning: G;
      pieces: string[];
      answer: string[];
      result: string;
      rom: string;
    }
  | {
      k: 'h_match';
      pairs: { ko: string; rom: string; m: G }[];
    };

const card = (
  ko: string,
  id: string,
  en: string,
  art: string,
  rom: string,
  say = ko,
  badge: 'LETTER' | 'SYLLABLE' | 'WORD' = 'LETTER',
): HangulLessonItem => ({ k: 'h_card', ko, say, rom, m: { id, en }, art, badge });

const info = (tid: string, ten: string, bid: string, ben: string, art: string): HangulLessonItem => ({
  k: 'h_info',
  title: { id: tid, en: ten },
  body: { id: bid, en: ben },
  art,
});

const hear = (say: string, opts: string[], ans: number, isWord = false): HangulLessonItem => ({
  k: 'h_hear',
  say,
  prompt: isWord
    ? { id: 'Dengarkan lalu pilih kata yang tepat', en: 'Listen and pick the right word' }
    : { id: 'Dengarkan bunyinya lalu pilih huruf yang tepat', en: 'Listen to the sound and pick the right letter' },
  opts,
  ans,
});

const build = (id: string, en: string, pieces: string[], answer: string[], result: string, rom: string): HangulLessonItem => ({
  k: 'h_build',
  meaning: { id, en },
  pieces,
  answer,
  result,
  rom,
});

const match = (pairs: [string, string, string, string][]): HangulLessonItem => ({
  k: 'h_match',
  pairs: pairs.map(([ko, rom, id, en]) => ({ ko, rom, m: { id, en } })),
});

/** Chapter 1 (6 steps of 5+1 roadmap): Basic Vowels -> Y-Vowels -> Consonants ㄱㄴㄷㄹ -> ㅁㅂㅅㅈ -> ㅎㅋㅌㅍㅊ -> Chapter 1 Hangul Test */
export const HANGUL_CH1_STEPS: HangulLessonItem[][] = [
  // Step 1 (Node 1): 6 Basic Vowels + silent ㅇ + first 2-syllable vowel words
  [
    info(
      'Huruf Korea = Hangul',
      'Korean Letters = Hangul',
      'Hangul dibuat dari konsonan + vokal dalam satu kotak suku kata. Hari ini kita mulai pelan-pelan dari 6 vokal dasar saja!',
      'Hangul combines consonants and vowels into neat syllable blocks. Today we start gently with just the 6 basic vowels!',
      '🔤',
    ),
    card('ㅏ', 'vokal "a"', 'vowel "a"', '👄', 'a', '아', 'LETTER'),
    card('ㅓ', 'vokal "eo" (o terbuka)', 'vowel "eo" (open o)', '😮', 'eo', '어', 'LETTER'),
    hear('아', ['ㅏ', 'ㅓ'], 0),
    card('ㅗ', 'vokal "o" (bibir bulat)', 'vowel "o" (round lips)', '⭕', 'o', '오', 'LETTER'),
    card('ㅜ', 'vokal "u"', 'vowel "u"', '🌀', 'u', '우', 'LETTER'),
    hear('오', ['ㅏ', 'ㅓ', 'ㅗ', 'ㅜ'], 2),
    card('ㅡ', 'vokal "eu" (bibir datar)', 'vowel "eu" (flat lips)', '➖', 'eu', '으', 'LETTER'),
    card('ㅣ', 'vokal "i"', 'vowel "i"', '📏', 'i', '이', 'LETTER'),
    hear('으', ['ㅡ', 'ㅣ', 'ㅜ', 'ㅗ'], 0),
    info(
      'ㅇ di depan vokal = tidak berbunyi',
      'Silent ㅇ before a vowel',
      'Vokal tidak pernah berdiri sendiri. Tambahkan ㅇ diam di depannya: ㅇ+ㅏ = 아 (a), ㅇ+ㅗ = 오 (o), ㅇ+ㅣ = 이 (i).',
      'A vowel never stands alone. Place a silent ㅇ in front: ㅇ+ㅏ = 아 (a), ㅇ+ㅗ = 오 (o), ㅇ+ㅣ = 이 (i).',
      '⭕',
    ),
    card('아이', 'anak', 'child', '🧒', 'a-i', '아이', 'WORD'),
    card('오이', 'timun', 'cucumber', '🥒', 'o-i', '오이', 'WORD'),
    build('timun', 'cucumber', ['ㅇ', 'ㅗ', 'ㅇ', 'ㅣ'], ['ㅇ', 'ㅗ', 'ㅇ', 'ㅣ'], '오이', 'o-i'),
    match([['ㅏ', 'a', 'vokal a', 'vowel a'], ['ㅓ', 'eo', 'vokal eo', 'vowel eo'], ['ㅗ', 'o', 'vokal o', 'vowel o'], ['ㅜ', 'u', 'vokal u', 'vowel u']]),
  ],

  // Step 2 (Node 2): ㅐ ㅔ and Y-vowels ㅑ ㅕ ㅛ ㅠ + 우유, 여우, 이유
  [
    card('ㅐ', 'vokal "ae" (mirip "e")', 'vowel "ae" (like "e")', '🍳', 'ae', '애', 'LETTER'),
    card('ㅔ', 'vokal "e"', 'vowel "e"', '🎵', 'e', '에', 'LETTER'),
    card('ㅑ', 'vokal "ya" (ㅏ + garis)', 'vowel "ya" (ㅏ + stroke)', '✌️', 'ya', '야', 'LETTER'),
    card('ㅕ', 'vokal "yeo"', 'vowel "yeo"', '🪜', 'yeo', '여', 'LETTER'),
    hear('야', ['ㅏ', 'ㅑ', 'ㅓ', 'ㅕ'], 1),
    card('ㅛ', 'vokal "yo"', 'vowel "yo"', '🪀', 'yo', '요', 'LETTER'),
    card('ㅠ', 'vokal "yu"', 'vowel "yu"', '☂️', 'yu', '유', 'LETTER'),
    hear('유', ['ㅗ', 'ㅛ', 'ㅜ', 'ㅠ'], 3),
    card('우유', 'susu', 'milk', '🥛', 'u-yu', '우유', 'WORD'),
    card('여우', 'rubah', 'fox', '🦊', 'yeo-u', '여우', 'WORD'),
    build('susu', 'milk', ['ㅇ', 'ㅠ', 'ㅇ', 'ㅜ'], ['ㅇ', 'ㅜ', 'ㅇ', 'ㅠ'], '우유', 'u-yu'),
    hear('우유', ['우유', '여우', '아이', '오이'], 0, true),
    match([['ㅑ', 'ya', 'ya', 'ya'], ['ㅕ', 'yeo', 'yeo', 'yeo'], ['ㅛ', 'yo', 'yo', 'yo'], ['ㅠ', 'yu', 'yu', 'yu']]),
  ],

  // Step 3 (Node 3): Consonants ㄱ ㄴ ㄷ ㄹ + syllables & simple nouns
  [
    info(
      'Konsonan + Vokal = 1 Kotak',
      'Consonant + Vowel = 1 Block',
      'Vokal tegak (ㅏ ㅓ ㅣ) di kanan: ㄱ+ㅏ = 가. Vokal datar (ㅗ ㅜ ㅡ) di bawah: ㄱ+ㅗ = 고.',
      'Tall vowels (ㅏ ㅓ ㅣ) go on the right: ㄱ+ㅏ = 가. Flat vowels (ㅗ ㅜ ㅡ) go underneath: ㄱ+ㅗ = 고.',
      '🧩',
    ),
    card('ㄱ', 'konsonan "g/k" (가 = ga)', 'consonant "g/k" (가 = ga)', '🔑', 'g / k', '가', 'LETTER'),
    card('ㄴ', 'konsonan "n" (나 = na)', 'consonant "n" (나 = na)', '👃', 'n', '나', 'LETTER'),
    hear('나', ['가', '나'], 1),
    build('suku kata "na"', 'syllable "na"', ['ㄴ', 'ㄱ', 'ㅏ'], ['ㄴ', 'ㅏ'], '나', 'na'),
    card('ㄷ', 'konsonan "d/t" (다 = da)', 'consonant "d/t" (다 = da)', '🚪', 'd / t', '다', 'LETTER'),
    card('ㄹ', 'konsonan "r/l" (라 = ra)', 'consonant "r/l" (라 = ra)', '〰️', 'r / l', '라', 'LETTER'),
    hear('다', ['가', '나', '다', '라'], 2),
    card('나라', 'negara', 'country', '🗺️', 'na-ra', '나라', 'WORD'),
    card('고기', 'daging', 'meat', '🥩', 'go-gi', '고기', 'WORD'),
    card('다리', 'kaki / jembatan', 'leg / bridge', '🦵', 'da-ri', '다리', 'WORD'),
    build('daging', 'meat', ['ㄱ', 'ㅗ', 'ㄱ', 'ㅣ'], ['ㄱ', 'ㅗ', 'ㄱ', 'ㅣ'], '고기', 'go-gi'),
    match([['나라', 'na-ra', 'negara', 'country'], ['고기', 'go-gi', 'daging', 'meat'], ['다리', 'da-ri', 'kaki', 'leg'], ['구두', 'gu-du', 'sepatu', 'shoes']]),
  ],

  // Step 4 (Node 4): Consonants ㅁ ㅂ ㅅ ㅈ + everyday nouns
  [
    card('ㅁ', 'konsonan "m" (마 = ma)', 'consonant "m" (마 = ma)', '⬜', 'm', '마', 'LETTER'),
    card('ㅂ', 'konsonan "b/p" (바 = ba)', 'consonant "b/p" (바 = ba)', '🪣', 'b / p', '바', 'LETTER'),
    hear('마', ['마', '바', '나', '다'], 0),
    card('ㅅ', 'konsonan "s" (사 = sa)', 'consonant "s" (사 = sa)', '⛺', 's', '사', 'LETTER'),
    card('ㅈ', 'konsonan "j" (자 = ja)', 'consonant "j" (자 = ja)', '🔺', 'j', '자', 'LETTER'),
    hear('자', ['사', '자', '다', '바'], 1),
    card('모자', 'topi', 'hat', '🧢', 'mo-ja', '모자', 'WORD'),
    card('나무', 'pohon', 'tree', '🌳', 'na-mu', '나무', 'WORD'),
    card('바다', 'laut', 'sea', '🌊', 'ba-da', '바다', 'WORD'),
    card('버스', 'bus', 'bus', '🚌', 'beo-seu', '버스', 'WORD'),
    build('topi', 'hat', ['ㅈ', 'ㅁ', 'ㅏ', 'ㅗ'], ['ㅁ', 'ㅗ', 'ㅈ', 'ㅏ'], '모자', 'mo-ja'),
    hear('바다', ['바다', '바지', '나무', '모자'], 0, true),
    match([['모자', 'mo-ja', 'topi', 'hat'], ['나무', 'na-mu', 'pohon', 'tree'], ['바다', 'ba-da', 'laut', 'sea'], ['버스', 'beo-seu', 'bus', 'bus']]),
  ],

  // Step 5 (Node 5): Aspirated ㅋ ㅌ ㅍ ㅊ + ㅎ
  [
    info(
      'Garis Tambahan = Hembusan Napas',
      'Extra Stroke = Puff of Air',
      'ㄱ→ㅋ, ㄷ→ㅌ, ㅂ→ㅍ, ㅈ→ㅊ. Bentuknya mirip, tapi yang kedua diucapkan dengan hembusan udara kuat!',
      'ㄱ→ㅋ, ㄷ→ㅌ, ㅂ→ㅍ, ㅈ→ㅊ. They look similar, but the second set is pronounced with a crisp puff of air!',
      '🌬️',
    ),
    card('ㅎ', 'konsonan "h" (하 = ha)', 'consonant "h" (하 = ha)', '😮‍💨', 'h', '하', 'LETTER'),
    card('ㅋ', 'konsonan "k" berhembus (카)', 'aspirated "k" (카)', '🌬️', 'k', '카', 'LETTER'),
    card('ㅌ', 'konsonan "t" berhembus (타)', 'aspirated "t" (타)', '💨', 't', '타', 'LETTER'),
    hear('카', ['가', '카'], 1),
    card('ㅍ', 'konsonan "p" berhembus (파)', 'aspirated "p" (파)', '🎈', 'p', '파', 'LETTER'),
    card('ㅊ', 'konsonan "ch" berhembus (차)', 'aspirated "ch" (차)', '🚂', 'ch', '차', 'LETTER'),
    hear('파', ['바', '파', '마', '하'], 1),
    card('커피', 'kopi', 'coffee', '☕', 'keo-pi', '커피', 'WORD'),
    card('기차', 'kereta api', 'train', '🚆', 'gi-cha', '기차', 'WORD'),
    card('포도', 'anggur', 'grapes', '🍇', 'po-do', '포도', 'WORD'),
    build('kopi', 'coffee', ['ㅍ', 'ㅋ', 'ㅣ', 'ㅓ'], ['ㅋ', 'ㅓ', 'ㅍ', 'ㅣ'], '커피', 'keo-pi'),
    match([['커피', 'keo-pi', 'kopi', 'coffee'], ['기차', 'gi-cha', 'kereta api', 'train'], ['포도', 'po-do', 'anggur', 'grapes'], ['치마', 'chi-ma', 'rok', 'skirt']]),
  ],

  // Step 6 (Node 6 — Chapter 1 Test ★): Pure Hangul 1 Test (Vowels, Basic & Aspirated Consonants, <=3-syllable words)
  [
    hear('아', ['ㅏ', 'ㅓ', 'ㅗ', 'ㅜ'], 0),
    hear('유', ['ㅗ', 'ㅛ', 'ㅜ', 'ㅠ'], 3),
    hear('나', ['가', '나', '다', '라'], 1),
    hear('타', ['다', '타', '가', '카'], 1),
    hear('우유', ['우유', '오이', '아이', '여우'], 0, true),
    hear('커피', ['커피', '기차', '포도', '모자'], 0, true),
    hear('바다', ['바다', '나무', '고기', '버스'], 0, true),
    build('topi', 'hat', ['ㅁ', 'ㅗ', 'ㅈ', 'ㅏ'], ['ㅁ', 'ㅗ', 'ㅈ', 'ㅏ'], '모자', 'mo-ja'),
    match([['아이', 'a-i', 'anak', 'child'], ['고기', 'go-gi', 'daging', 'meat'], ['기차', 'gi-cha', 'kereta api', 'train'], ['포도', 'po-do', 'anggur', 'grapes']]),
  ],
];

/** Chapter 2 (6 steps of 5+1 roadmap): Tense Consonants -> Combined Vowels -> Batchim 1 -> Batchim 2 -> Reading Signs -> Chapter 2 Hangul Test */
export const HANGUL_CH2_STEPS: HangulLessonItem[][] = [
  // Step 1 (Node 1): Tense Double Consonants ㄲ ㄸ ㅃ ㅆ ㅉ
  [
    info(
      'Tiga Keluarga Bunyi',
      'Three Sound Families',
      '가 (biasa), 카 (berhembus), 까 (tegang tanpa udara). Konsonan kembar ㄲ ㄸ ㅃ ㅆ ㅉ diucapkan tegas dan kuat!',
      '가 (plain), 카 (aspirated), 까 (tense, no puff). Double consonants ㄲ ㄸ ㅃ ㅆ ㅉ are crisp and firm!',
      '💪',
    ),
    card('ㄲ', 'konsonan tegang "kk" (까)', 'tense "kk" (까)', '💪', 'kk', '까', 'LETTER'),
    card('ㄸ', 'konsonan tegang "tt" (따)', 'tense "tt" (따)', '🥁', 'tt', '따', 'LETTER'),
    card('ㅃ', 'konsonan tegang "pp" (빠)', 'tense "pp" (빠)', '🎯', 'pp', '빠', 'LETTER'),
    hear('까', ['가', '카', '까'], 2),
    card('ㅆ', 'konsonan tegang "ss" (싸)', 'tense "ss" (싸)', '🐍', 'ss', '싸', 'LETTER'),
    card('ㅉ', 'konsonan tegang "jj" (짜)', 'tense "jj" (짜)', '⚡', 'jj', '짜', 'LETTER'),
    hear('짜', ['자', '차', '짜'], 2),
    card('아빠', 'ayah', 'dad', '👨', 'a-ppa', '아빠', 'WORD'),
    card('토끼', 'kelinci', 'rabbit', '🐰', 'to-kki', '토끼', 'WORD'),
    card('찌개', 'sup kental Korea', 'Korean stew', '🍲', 'jji-gae', '찌개', 'WORD'),
    build('kelinci', 'rabbit', ['ㅌ', 'ㅗ', 'ㄲ', 'ㅣ'], ['ㅌ', 'ㅗ', 'ㄲ', 'ㅣ'], '토끼', 'to-kki'),
    match([['아빠', 'a-ppa', 'ayah', 'dad'], ['오빠', 'o-ppa', 'kakak laki-laki', 'older brother'], ['토끼', 'to-kki', 'kelinci', 'rabbit'], ['찌개', 'jji-gae', 'sup Korea', 'stew']]),
  ],

  // Step 2 (Node 2): Combined Vowels ㅘ ㅝ ㅖ ㅚ ㅟ ㅢ
  [
    card('ㅘ', 'vokal "wa" (ㅗ+ㅏ)', 'vowel "wa" (ㅗ+ㅏ)', '🌊', 'wa', '와', 'LETTER'),
    card('ㅝ', 'vokal "wo" (ㅜ+ㅓ)', 'vowel "wo" (ㅜ+ㅓ)', '🐺', 'wo', '워', 'LETTER'),
    hear('와', ['와', '워'], 0),
    card('ㅖ', 'vokal "ye"', 'vowel "ye"', '✅', 'ye', '예', 'LETTER'),
    card('ㅚ', 'vokal "oe" (dibaca "we")', 'vowel "oe" (sounds "we")', '🔄', 'oe / we', '외', 'LETTER'),
    card('ㅟ', 'vokal "wi"', 'vowel "wi"', '🌬️', 'wi', '위', 'LETTER'),
    card('ㅢ', 'vokal "ui"', 'vowel "ui"', '➕', 'ui', '의', 'LETTER'),
    hear('위', ['외', '위', '의', '워'], 1),
    card('사과', 'apel', 'apple', '🍎', 'sa-gwa', '사과', 'WORD'),
    card('회사', 'perusahaan', 'company', '🏢', 'hoe-sa', '회사', 'WORD'),
    card('의사', 'dokter', 'doctor', '🩺', 'ui-sa', '의사', 'WORD'),
    build('apel', 'apple', ['ㅅ', 'ㅏ', 'ㄱ', 'ㅘ'], ['ㅅ', 'ㅏ', 'ㄱ', 'ㅘ'], '사과', 'sa-gwa'),
    match([['사과', 'sa-gwa', 'apel', 'apple'], ['과자', 'gwa-ja', 'camilan', 'snack'], ['회사', 'hoe-sa', 'perusahaan', 'company'], ['의사', 'ui-sa', 'dokter', 'doctor']]),
  ],

  // Step 3 (Node 3): Batchim 1 (ㄴ ㅁ ㅇ ㄹ)
  [
    info(
      'Apa itu Batchim (받침)?',
      'What is Batchim (받침)?',
      'Konsonan di bagian bawah kotak suku kata disebut batchim. 가+ㄴ = 간 (gan), 바+ㅁ = 밤 (bam), 강 = gang.',
      'A consonant placed at the bottom of a syllable block is called batchim. 가+ㄴ = 간 (gan), 바+ㅁ = 밤 (bam), 강 = gang.',
      '🧱',
    ),
    card('안', 'batchim -ㄴ ("n")', 'final -ㄴ ("n")', '🔚', 'an', '안', 'SYLLABLE'),
    card('암', 'batchim -ㅁ ("m")', 'final -ㅁ ("m")', '🤐', 'am', '암', 'SYLLABLE'),
    card('앙', 'batchim -ㅇ ("ng")', 'final -ㅇ ("ng")', '🔔', 'ang', '앙', 'SYLLABLE'),
    card('알', 'batchim -ㄹ ("l")', 'final -ㄹ ("l")', '👅', 'al', '알', 'SYLLABLE'),
    hear('간', ['가', '간', '감', '강'], 1),
    card('산', 'gunung', 'mountain', '⛰️', 'san', '산', 'WORD'),
    card('물', 'air', 'water', '💧', 'mul', '물', 'WORD'),
    card('사람', 'orang', 'person', '🧍', 'sa-ram', '사람', 'WORD'),
    card('공장', 'pabrik', 'factory', '🏭', 'gong-jang', '공장', 'WORD'),
    build('pabrik', 'factory', ['ㄱ', 'ㅗ', 'ㅇ', 'ㅈ', 'ㅏ', 'ㅇ'], ['ㄱ', 'ㅗ', 'ㅇ', 'ㅈ', 'ㅏ', 'ㅇ'], '공장', 'gong-jang'),
    match([['산', 'san', 'gunung', 'mountain'], ['물', 'mul', 'air', 'water'], ['사람', 'sa-ram', 'orang', 'person'], ['공장', 'gong-jang', 'pabrik', 'factory']]),
  ],

  // Step 4 (Node 4): Batchim 2 (ㄱ ㄷ ㅂ — 7 end sounds)
  [
    info(
      'Hanya 7 Bunyi Akhir',
      'Only 7 Final Sounds',
      'Batchim apa pun dibaca dengan 7 bunyi saja: ㄱ ㄴ ㄷ ㄹ ㅁ ㅂ ㅇ. Contoh: 옷 dibaca [옫], 앞 dibaca [압].',
      'Every final consonant reduces to one of 7 sounds: ㄱ ㄴ ㄷ ㄹ ㅁ ㅂ ㅇ. Example: 옷 reads [옫], 앞 reads [압].',
      '7️⃣',
    ),
    card('밥', 'nasi; makanan', 'rice; meal', '🍚', 'bap', '밥', 'WORD'),
    card('책', 'buku', 'book', '📕', 'chaek', '책', 'WORD'),
    card('옷', 'baju (dibaca [옫])', 'clothes (reads [ot])', '👕', 'ot', '옷', 'WORD'),
    card('꽃', 'bunga (dibaca [꼳])', 'flower (reads [kkot])', '🌸', 'kkot', '꽃', 'WORD'),
    card('약', 'obat', 'medicine', '💊', 'yak', '약', 'WORD'),
    hear('박', ['박', '밥', '받', '반'], 0),
    hear('책', ['책', '약', '밥', '꽃'], 0, true),
    build('buku', 'book', ['ㅊ', 'ㅐ', 'ㄱ'], ['ㅊ', 'ㅐ', 'ㄱ'], '책', 'chaek'),
    match([['밥', 'bap', 'nasi', 'rice'], ['책', 'chaek', 'buku', 'book'], ['옷', 'ot', 'baju', 'clothes'], ['꽃', 'kkot', 'bunga', 'flower']]),
  ],

  // Step 5 (Node 5): Reading Korean Signs (표지판 읽기)
  [
    info(
      'Bunyi Pindah ke Depan (연음)',
      'Liaison Rule (연음)',
      'Jika batchim bertemu ㅇ (vokal), bunyinya pindah ke depan: 한국어 → [한구거], 음악 → [으막].',
      'When a batchim is followed by ㅇ, its sound glides forward: 한국어 → [han-gu-geo], 음악 → [eu-mak].',
      '➡️',
    ),
    card('입구', 'pintu masuk', 'entrance', '🚪', 'ip-gu', '입구', 'WORD'),
    card('출구', 'pintu keluar', 'exit', '🚶', 'chul-gu', '출구', 'WORD'),
    card('화장실', 'toilet', 'restroom', '🚻', 'hwa-jang-sil', '화장실', 'WORD'),
    card('금연', 'dilarang merokok', 'no smoking', '🚭', 'geu-myeon', '금연', 'WORD'),
    card('위험', 'bahaya', 'danger', '⚠️', 'wi-heom', '위험', 'WORD'),
    card('비상구', 'pintu darurat', 'emergency exit', '🟩', 'bi-sang-gu', '비상구', 'WORD'),
    hear('출구', ['출구', '입구', '비상구', '화장실'], 0, true),
    hear('금연', ['금연', '위험', '음악', '한국어'], 0, true),
    match([['입구', 'ip-gu', 'pintu masuk', 'entrance'], ['출구', 'chul-gu', 'pintu keluar', 'exit'], ['금연', 'geu-myeon', 'dilarang merokok', 'no smoking'], ['위험', 'wi-heom', 'bahaya', 'danger']]),
  ],

  // Step 6 (Node 6 — Chapter 2 Hangul Gate Test ★)
  [
    hear('까', ['가', '카', '까'], 2),
    hear('와', ['와', '워', '위', '의'], 0),
    hear('꽃', ['꽃', '밥', '책', '물'], 0, true),
    hear('사과', ['사과', '회사', '의사', '과자'], 0, true),
    hear('공장', ['공장', '사람', '가방', '화장실'], 0, true),
    hear('출구', ['출구', '입구', '금연', '위험'], 0, true),
    build('kelinci', 'rabbit', ['ㅌ', 'ㅗ', 'ㄲ', 'ㅣ'], ['ㅌ', 'ㅗ', 'ㄲ', 'ㅣ'], '토끼', 'to-kki'),
    match([['밥', 'bap', 'nasi', 'rice'], ['물', 'mul', 'air', 'water'], ['화장실', 'hwa-jang-sil', 'toilet', 'restroom'], ['비상구', 'bi-sang-gu', 'pintu darurat', 'emergency exit']]),
  ],
];

export function getHangulStepItems(chapterNum: number, stepIdx: number): HangulLessonItem[] | null {
  if (chapterNum === 1) return HANGUL_CH1_STEPS[Math.min(5, Math.max(0, stepIdx))];
  if (chapterNum === 2) return HANGUL_CH2_STEPS[Math.min(5, Math.max(0, stepIdx))];
  return null;
}
