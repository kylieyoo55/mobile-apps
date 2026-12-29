// Hydrates any of the 450 Jalan Korea chapters (150 x 3 tracks) into rich Group A/B GrammarCards & SentenceItems.
import type { ImgKey } from '../images';
import { lookupStudioAudio } from './audioBank';
import { romanizeKorean } from './romanize';
import { shuffle } from './shuffle';
import type { Chapter, G, Word } from '../types';
import type { GrammarCard, MemeSymbol, SentenceItem } from '../types/quizEngine';

export interface HydratedChapterContent {
  grammarA: GrammarCard;
  grammarB: GrammarCard;
  wordsA: Word[];
  wordsB: Word[];
  sentencesA: SentenceItem[];
  sentencesB: SentenceItem[];
}

/** Maps common Korean / English meanings to intuitive visual emojis for vocab_picture cards. */
const EMOJI_RULES: [RegExp, string][] = [
  [/커피|coffee|kopi|카페|cafe|kafe|라떼|latte/i, '☕'],
  [/물|water|air|주스|juice|jus|차|tea|teh|음료|drink|minum/i, '🥤'],
  [/빵|bread|roti|케이크|cake|kue|간식|snack|과자/i, '🥐'],
  [/밥|rice|nasi|비빔밥|음식|food|makan|식당|restoran|restaurant|김치|국|라면/i, '🍚'],
  [/고기|meat|daging|불고기|삼겹살|치킨|chicken/i, '🍖'],
  [/과일|fruit|buah|사과|apple|바나나|딸기|오이|채소/i, '🍎'],
  [/집|house|home|rumah|방|room|kamar|기숙사|dorm|asrama|호텔|hotel/i, '🏠'],
  [/학교|school|sekolah|학생|student|pelajar|교실|선생님|teacher|guru|공부|study|belajar|책|book|buku/i, '📚'],
  [/회사|office|kantor|공장|factory|pabrik|일|work|kerja|창고|warehouse/i, '🏢'],
  [/병원|hospital|klinik|약|medicine|obat|의사|doctor|dokter|건강|health|아프|sick|sakit/i, '🏥'],
  [/버스|bus|지하철|subway|kereta|택시|taxi|taksi|차|car|mobil|비행기|plane|공항|airport/i, '🚇'],
  [/시간|time|waktu|시계|clock|오늘|today|내일|tomorrow|어제|yesterday|아침|점심|저녁|밤/i, '⏰'],
  [/돈|money|uang|가격|price|harga|원|비싸|expensive|싸|cheap|계산|pay|bayar|쇼핑|shop|belanja/i, '💳'],
  [/사람|person|orang|친구|friend|teman|가족|family|keluarga|엄마|아빠|이름|name|nama/i, '🧑‍🤝‍🧑'],
  [/한국|korea|나라|country|negara|서울|seoul|여행|travel|wisata|지도|map|길|road|jalan/i, '🇰🇷'],
  [/날씨|weather|cuaca|비|rain|hujan|눈|snow|바람|wind|덥|hot|panas|춥|cold|dingin/i, '🌤️'],
  [/전화|phone|telepon|핸드폰|메시지|message|pesan|문자|연락|contact/i, '📱'],
  [/사랑|love|cinta|좋아|like|suka|행복|happy|senang|기쁘|웃|smile/i, '💛'],
  [/슬프|sad|sedih|화나|angry|marah|피곤|tired|lelah|힘들|hard|sulit|걱정|worry/i, '😥'],
  [/안전|safety|헬멧|helmet|장갑|gloves|위험|danger|bahaya|주의|warning|금지/i, '⛑️'],
  [/감사|thank|terima kasih|안녕|hello|halo|미안|sorry|maaf|죄송/i, '🙏'],
  [/사진|photo|foto|카메라|영화|movie|film|노래|song|lagu|음악|music/i, '🎬'],
  [/운동|exercise|olahraga|걷|walk|달리|run|수영|swim/i, '🏃'],
  [/자다|sleep|tidur|쉬|rest|istirahat|일어나|wake/i, '😴'],
  [/옷|clothes|baju|신발|shoes|가방|bag|tas|모자|hat/i, '👕'],
  [/강아지|dog|고양이|cat|호랑이|tiger|동물|animal/i, '🐯'],
  [/하나|둘|셋|넷|다섯|숫자|number|angka|일|이|삼/i, '🔢'],
];

const FALLBACK_EMOJIS = ['✨', '💬', '🌟', '🎯', '📝', '🎒', '🌈', '💡', '🧭', '🎈'];

export function getWordEmoji(word: Word, idx = 0): string {
  const hay = `${word.ko} ${word.m.en} ${word.m.id}`;
  for (const [re, emoji] of EMOJI_RULES) {
    if (re.test(hay)) return emoji;
  }
  return FALLBACK_EMOJIS[idx % FALLBACK_EMOJIS.length];
}

export function normalizeSentence(s: string): string {
  return s
    .trim()
    .normalize('NFC')
    .replace(/[.?!,~…"'“”‘’]+/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/** Splits a Korean sentence into 2–6 clean word/phrase blocks for block assembly & blank filling. */
export function tokenizeKoreanSentence(ko: string): string[] {
  const clean = ko.trim().replace(/\s+/g, ' ');
  const raw = clean.split(' ').filter(Boolean);
  if (raw.length <= 6) return raw;
  const grouped: string[] = [];
  for (let i = 0; i < raw.length; i += 2) {
    grouped.push(raw[i + 1] ? `${raw[i]} ${raw[i + 1]}` : raw[i]);
  }
  return grouped;
}

/**
 * Generates natural Korean alternative answers (`acceptedAnswers`) to reflect flexible Korean word order:
 * - Swapping adjacent topic/subject/adverbial/object chunks before the final predicate
 * - Optional dropped leading pronoun (`저는`, `나는`, `우리는`)
 */
export function generateAcceptedAnswers(ko: string, blocks: string[]): string[] {
  const canonicalNorm = normalizeSentence(ko);
  const out: string[] = [];
  const add = (candidate: string) => {
    const trimmed = candidate.trim();
    if (!trimmed) return;
    const norm = normalizeSentence(trimmed);
    if (!norm || norm === canonicalNorm) return;
    if (!out.some((x) => normalizeSentence(x) === norm)) out.push(trimmed);
  };

  // 1. Pre-predicate word order flexibility in Korean (e.g. "저는 오늘 커피를 마셔요" <-> "오늘 저는 커피를 마셔요")
  if (blocks.length >= 3) {
    const headSwapped = [blocks[1], blocks[0], ...blocks.slice(2)].join(' ');
    const p0 = blocks[0];
    const p1 = blocks[1];
    const isMovable = (tok: string) =>
      /(은|는|이|가|을|를|에|에서|으로|로|도|하고|와|과)$/.test(tok.replace(/[.,?!]+$/, '')) ||
      /^(오늘|내일|어제|지금|매일|항상|자주|정말|아주|조금|여기|저기|거기|보통|먼저|같이|함께)$/.test(tok.replace(/[.,?!]+$/, ''));
    if (isMovable(p0) && isMovable(p1)) {
      add(headSwapped);
    }
  }

  // 2. If 4+ blocks, swapping blocks[1] and blocks[2] when both are pre-predicate modifiers
  if (blocks.length >= 4) {
    const midSwapped = [blocks[0], blocks[2], blocks[1], ...blocks.slice(3)].join(' ');
    const isMod = (tok: string) =>
      /(에|에서|으로|로|을|를|하고|와|과|도)$/.test(tok.replace(/[.,?!]+$/, '')) ||
      /^(오늘|내일|어제|지금|매일|정말|아주|조금|같이|함께|먼저|잘|많이)$/.test(tok.replace(/[.,?!]+$/, ''));
    if (isMod(blocks[1]) && isMod(blocks[2])) {
      add(midSwapped);
    }
  }

  // 3. Natural pro-drop (omitting leading 저는 / 나는 / 우리는 when 3+ blocks)
  if (blocks.length >= 3 && /^(저는|나는|우리는|여기는)$/.test(blocks[0])) {
    add(blocks.slice(1).join(' '));
  }

  return out;
}

export interface MemeSceneMatch {
  assetKey: ImgKey;
  symbol: MemeSymbol;
  caption: G;
  score: number;
}

const NEGATION_RE =
  /(없어요|없어|없습니다|없는데|아니에요|아니야|아닙니다|안\s|못\s|말고|하지 마|싫어|don't|doesn't|didn't|not |never|no money|cannot|can't|dislike|bukan|tidak|jangan|belum|tanpa)/i;
const QUESTION_RE =
  /(\?$|뭐|무엇|어디|언제|누구|왜|어떻게|몇|무슨|어느|얼마|인가요|나요\?|까요\?|세요\?|어요\?|아요\?|what |where |when |who |why |how |which |are you |do you |can you |apa |di mana|kapan|siapa|mengapa|kenapa|bagaimana)/i;
const POSITIVE_MORE_RE =
  /(더\s|좋아|맛있|최고|크|많|빨리|보다|better|more|bigger|love|best|delicious|yummy|lebih|suka|enak|bagus)/i;
const LESS_SMALL_RE = /(작|조금|적|덜|싸|가볍|짧|less|small|little|cheap|short|sedikit|kecil|murah)/i;

/**
 * Strictly matches a Korean sentence to a semantically fitting 3D clay animal meme scene.
 * Food / coffee / sleepy scenes are NEVER used as generic fallbacks for unrelated sentences;
 * neutral statements fall back cleanly to `meme_talking_chat` (two friends chatting).
 */
export function matchMemeScene(ko: string, en: string, idText = ''): MemeSceneMatch {
  const hay = `${ko} ${en} ${idText}`.toLowerCase();
  const isNeg = NEGATION_RE.test(hay);
  const isQ = ko.trim().endsWith('?') || en.trim().endsWith('?') || QUESTION_RE.test(hay);

  // 1. Money / Wallet / Broke / Price / Bank / Pay
  if (
    /(돈|지갑|비싸|싸요|싸다|가격|계산|카드|현금|은행|송금|월급|원\b|환전|money|wallet|broke|expensive|cheap|price|pay|paid|bank|cash|card|salary|cost|uang|dompet|mahal|murah|bayar|bank|gaji)/i.test(
      hay,
    )
  ) {
    if (isQ) {
      return {
        assetKey: 'meme_tiger_broke',
        symbol: '?',
        caption: { id: 'Harga / Uang (?)', en: 'Price / Money (?)' },
        score: 4,
      };
    }
    if (isNeg) {
      return {
        assetKey: 'meme_tiger_broke',
        symbol: '≠',
        caption: { id: 'Dompet kosong! (≠)', en: 'Empty wallet! (≠)' },
        score: 4,
      };
    }
    return {
      assetKey: 'meme_tiger_broke',
      symbol: /(비싸|expensive|mahal)/i.test(hay) ? '>' : LESS_SMALL_RE.test(hay) ? '<' : '=',
      caption: { id: 'Uang & Belanja', en: 'Money & Shopping' },
      score: 4,
    };
  }

  // 2. Questions — asking a friend vs puzzled curiosity
  if (isQ) {
    const isAskingSomeone =
      /(씨|어디|가요|가세요|와요|오세요|누구|만나|몇\s*시|언제|뭐\s*해|뭐\s*하|같이|where|going|coming|who|when|are you|do you|di mana|pergi|siapa|kapan)/i.test(
        hay,
      );
    if (isAskingSomeone) {
      return {
        assetKey: 'meme_asking_friend',
        symbol: '?',
        caption: { id: 'Bertanya pada teman (?)', en: 'Asking a friend (?)' },
        score: 4,
      };
    }
    return {
      assetKey: 'meme_tiger_confused',
      symbol: '?',
      caption: { id: 'Penasaran / Bertanya (?)', en: 'Curious / Asking (?)' },
      score: 4,
    };
  }

  // 3. Coffee / Café / Drinks
  if (
    /(커피|카페|물\b|물을|물이|주스|녹차|홍차|차\s*한|라떼|아메리카노|음료|마시|마셔|마셨|빵|케이크|coffee|cafe|café|drink|drinking|tea|water|juice|latte|bakery|bread|cake|kopi|minum|air|jus|teh|roti|kue)/i.test(
      hay,
    )
  ) {
    return {
      assetKey: 'meme_tiger_coffee',
      symbol: isNeg ? '≠' : POSITIVE_MORE_RE.test(hay) ? '>' : '=',
      caption: { id: 'Kafe & Minuman', en: 'Café & Drinks' },
      score: 4,
    };
  }

  // 4. Food / Eating / Restaurant / Delicious / Hungry
  if (
    /(밥|음식|먹어|먹고|먹다|먹었|드시|식당|맛있|맛없|고기|김치|요리|배고|비빔밥|불고기|라면|점심|저녁|식사|반찬|food|eat|eating|ate|rice|meal|delicious|hungry|restaurant|lunch|dinner|dish|makan|nasi|enak|lapar|restoran)/i.test(
      hay,
    )
  ) {
    return {
      assetKey: 'meme_puppy_food',
      symbol: isNeg ? '≠' : POSITIVE_MORE_RE.test(hay) ? '>' : '=',
      caption: { id: 'Makanan & Makan', en: 'Food & Eating' },
      score: 4,
    };
  }

  // 5. Negation / Refusal / Absence (general non-money, non-food negatives)
  if (isNeg) {
    return {
      assetKey: 'meme_cat_nope',
      symbol: '≠',
      caption: { id: 'Bukan / Tidak (≠)', en: 'Nope! / Not (≠)' },
      score: 3,
    };
  }

  // 6. Travel / Transit / Going / Commute / Places (statements)
  if (
    /(가요|가다|가고|갔어요|갈\s*거|와요|오다|왔어요|버스|지하철|택시|공항|비행기|여행|길|역|출근|퇴근|학교에|회사에|집에|타요|타고|내려|go |going|went|come |bus|subway|taxi|airport|travel|station|trip|commute|pergi|datang|naik bus|kereta|stasiun|wisata)/i.test(
      hay,
    )
  ) {
    return {
      assetKey: 'meme_puppy_travel',
      symbol: '>',
      caption: { id: 'Berangkat / Perjalanan', en: 'On the go!' },
      score: 4,
    };
  }

  // 7. Sleepy / Tired / Study / Work / Busy / Alarm / Health / Rest
  if (
    /(피곤|졸려|졸리|자요|자다|잤어요|잠|공부|책|시험|숙제|바빠|바쁘|힘들|쉬어|쉬고|일해|일하|야근|아프|아파|병원|약|늦었|늦어|알람|sleep|tired|exhausted|study|studying|exam|homework|busy|overtime|rest|sick|hospital|late|tidur|lelah|belajar|ujian|sibuk|sakit|terlambat)/i.test(
      hay,
    )
  ) {
    return {
      assetKey: 'meme_cat_sleepy',
      symbol: LESS_SMALL_RE.test(hay) ? '<' : '=',
      caption: { id: 'Belajar / Kerja / Lelah', en: 'Study / Work / Tired' },
      score: 4,
    };
  }

  // 8. Happy / Greeting / Thanks / Love / Like / Positive
  if (
    /(좋아|좋아요|사랑|감사|고마|안녕|반가|행복|재미|최고|예쁘|멋있|기쁘|환영|축하|잘\s*지내|like|love|thank|hello|nice to meet|happy|good|great|fun|welcome|congrats|suka|cinta|terima kasih|halo|senang|bagus|seru)/i.test(
      hay,
    )
  ) {
    return {
      assetKey: 'meme_puppy_happy',
      symbol: POSITIVE_MORE_RE.test(hay) ? '>' : '=',
      caption: { id: 'Senang / Salam / Suka', en: 'Happy / Greeting!' },
      score: 3,
    };
  }

  // 9. Universal Conversation Fallback (two cute friends chatting — ALWAYS natural for any everyday Korean statement)
  return {
    assetKey: 'meme_talking_chat',
    symbol: POSITIVE_MORE_RE.test(hay) ? '>' : LESS_SMALL_RE.test(hay) ? '<' : '=',
    caption: { id: 'Percakapan Sehari-hari', en: 'Everyday Chat' },
    score: 1,
  };
}

/** Picks 2–3 core target Korean words to blank out in `listen_blank`. */
function pickBlankTargets(blocks: string[]): string[] {
  if (blocks.length <= 1) return blocks.slice();
  if (blocks.length === 2) return blocks.slice();
  if (blocks.length === 3) return [blocks[1], blocks[2]];
  // For 4+ blocks, blank 2–3 meaningful blocks (prefer non-trivial tokens)
  const targetCount = blocks.length >= 5 ? 3 : 2;
  const scored = blocks.map((b, idx) => ({
    b,
    idx,
    score: b.replace(/[.,?!]/g, '').length + (idx === blocks.length - 1 ? 1.5 : 0),
  }));
  const chosenIdxs = new Set(
    scored
      .sort((a, b) => b.score - a.score)
      .slice(0, targetCount)
      .map((x) => x.idx),
  );
  return blocks.filter((_, idx) => chosenIdxs.has(idx));
}

function makeSentenceItem(
  id: string,
  group: 'A' | 'B',
  ko: string,
  en: string,
  idText: string,
  distractorPool: string[],
  seedIdx: number,
  explicitBlocks?: string[],
  explicitExtras?: string[],
): SentenceItem {
  const cleanKo = ko.trim();
  const blocks = explicitBlocks && explicitBlocks.length >= 2 ? explicitBlocks : tokenizeKoreanSentence(cleanKo);
  const blockSet = new Set(blocks.map((b) => normalizeSentence(b)));
  const distractors: string[] = [];
  for (const d of [...(explicitExtras ?? []), ...shuffle(distractorPool)]) {
    const dt = d.trim();
    if (!dt || blockSet.has(normalizeSentence(dt)) || distractors.includes(dt)) continue;
    distractors.push(dt);
    if (distractors.length >= 3) break;
  }
  const blankTargets = pickBlankTargets(blocks);
  const acceptedAnswers = generateAcceptedAnswers(cleanKo, blocks);
  const studioFemale = lookupStudioAudio(cleanKo, 'female');
  const studioMale = lookupStudioAudio(cleanKo, 'male');
  const audioUrl = (seedIdx % 2 === 0 ? studioFemale ?? studioMale : studioMale ?? studioFemale) ?? undefined;
  const meme = matchMemeScene(cleanKo, en, idText);

  return {
    id,
    group,
    ko: cleanKo,
    romanization: romanizeKorean(cleanKo),
    en: en.trim(),
    idText: idText.trim(),
    audioUrl,
    blocks,
    distractors,
    blankTargets,
    acceptedAnswers,
    memeAssetKey: meme.assetKey,
    memeSymbol: meme.symbol,
    memeCaption: meme.caption,
    memeMatchScore: meme.score,
  };
}

/** Ensures a Word always has a usable sentence (real `w.ex` or a clean contextual sentence). */
function sentenceForWord(w: Word): { ko: string; en: string; id: string } {
  if (w.ex?.ko && w.ex.ko.trim().split(/\s+/).length >= 2) {
    return { ko: w.ex.ko, en: w.ex.m.en, id: w.ex.m.id };
  }
  const clean = w.ko.replace(/[.?!~]+$/, '');
  const hasBatchim = (() => {
    const last = clean.charCodeAt(clean.length - 1);
    return last >= 0xac00 && last <= 0xd7a3 && (last - 0xac00) % 28 !== 0;
  })();
  // Verb/adjective ending in 요/다 vs noun
  if (/(요|다|세요)$/.test(clean)) {
    return {
      ko: `지금 정말 ${clean}.`,
      en: `Really ${w.m.en} right now.`,
      id: `Sekarang benar-benar ${w.m.id}.`,
    };
  }
  return {
    ko: `여기에 ${clean}${hasBatchim ? '이' : '가'} 있어요.`,
    en: `There is ${w.m.en} here.`,
    id: `Di sini ada ${w.m.id}.`,
  };
}

const contentCache = new Map<string, HydratedChapterContent>();

/**
 * Hydrates a chapter (Ch. 3..150) into Group A / Group B GrammarCards and SentenceItems.
 * Memoized per `${track}:${num}` for instant O(1) access across sessions.
 */
export function getHydratedChapterContent(ch: Chapter): HydratedChapterContent {
  const key = `${ch.track}:${ch.num}`;
  const hit = contentCache.get(key);
  if (hit) return hit;

  const words = ch.words;
  const wordsA = words.slice(0, Math.min(5, words.length));
  const wordsB = words.length > 5 ? words.slice(5, 10) : words.slice(0, Math.min(5, words.length));

  const distractorPool = [
    ...words.map((w) => w.ko),
    ...ch.fill.distractors,
    ...ch.builds.flatMap((b) => b.extras),
    '오늘', '내일', '정말', '여기', '지금', '아주',
  ];

  const seenNorm = new Set<string>();
  const sentencesA: SentenceItem[] = [];
  const sentencesB: SentenceItem[] = [];

  const pushUnique = (
    target: SentenceItem[],
    group: 'A' | 'B',
    ko: string,
    en: string,
    idText: string,
    explicitBlocks?: string[],
    explicitExtras?: string[],
  ) => {
    if (ko.includes('→') || ko.includes('->')) return;
    const norm = normalizeSentence(ko);
    if (!norm || seenNorm.has(norm)) return;
    seenNorm.add(norm);
    const idx = target.length;
    const id = `${ch.track}_c${ch.num}_s${group.toLowerCase()}_${idx}`;
    target.push(makeSentenceItem(id, group, ko, en, idText, distractorPool, idx + (group === 'B' ? 3 : 0), explicitBlocks, explicitExtras));
  };

  // --- Group A sentences: grammar example, build[0], dialogue[0..1], speaks[0], Group A word examples ---
  pushUnique(sentencesA, 'A', ch.grammar.example.ko, ch.grammar.example.m.en, ch.grammar.example.m.id);
  if (ch.builds[0]) {
    pushUnique(
      sentencesA,
      'A',
      ch.builds[0].answer.join(' '),
      ch.builds[0].prompt.en,
      ch.builds[0].prompt.id,
      ch.builds[0].answer,
      ch.builds[0].extras,
    );
  }
  if (ch.dialogue[0]) {
    pushUnique(sentencesA, 'A', ch.dialogue[0].ko, ch.dialogue[0].m.en, ch.dialogue[0].m.id);
  }
  if (ch.speaks[0]) {
    pushUnique(sentencesA, 'A', ch.speaks[0].ko, ch.speaks[0].m.en, ch.speaks[0].m.id);
  }
  for (const w of wordsA) {
    if (sentencesA.length >= 7) break;
    const s = sentenceForWord(w);
    pushUnique(sentencesA, 'A', s.ko, s.en, s.id);
  }

  // --- Group B sentences: fill sentence, build[1], dialogue[1..3], speaks[1], Group B word examples ---
  const fillFullKo = ch.fill.sentence.replace('___', ch.fill.answer);
  pushUnique(sentencesB, 'B', fillFullKo, ch.fill.m.en, ch.fill.m.id, undefined, ch.fill.distractors);
  if (ch.builds[1]) {
    pushUnique(
      sentencesB,
      'B',
      ch.builds[1].answer.join(' '),
      ch.builds[1].prompt.en,
      ch.builds[1].prompt.id,
      ch.builds[1].answer,
      ch.builds[1].extras,
    );
  }
  for (const line of ch.dialogue.slice(1)) {
    if (sentencesB.length >= 5) break;
    pushUnique(sentencesB, 'B', line.ko, line.m.en, line.m.id);
  }
  if (ch.speaks[1]) {
    pushUnique(sentencesB, 'B', ch.speaks[1].ko, ch.speaks[1].m.en, ch.speaks[1].m.id);
  }
  for (const w of wordsB) {
    if (sentencesB.length >= 7) break;
    const s = sentenceForWord(w);
    pushUnique(sentencesB, 'B', s.ko, s.en, s.id);
  }

  // Guarantee at least 5 sentences in each group even for minimal chapters
  for (const w of wordsA) {
    if (sentencesA.length >= 5) break;
    const fallbackKo = `이것은 ${w.ko}예요.`;
    pushUnique(sentencesA, 'A', fallbackKo, `This is ${w.m.en}.`, `Ini adalah ${w.m.id}.`);
  }
  for (const w of wordsB) {
    if (sentencesB.length >= 5) break;
    const fallbackKo = `저는 ${w.ko} 좋아해요.`;
    pushUnique(sentencesB, 'B', fallbackKo, `I like ${w.m.en}.`, `Saya suka ${w.m.id}.`);
  }

  // --- Grammar Mini Card A (primary chapter grammar) ---
  const grammarA: GrammarCard = {
    id: `${ch.track}_c${ch.num}_gram_a`,
    pattern: ch.grammar.pattern,
    titleEn: ch.grammar.title.en,
    titleId: ch.grammar.title.id,
    explanationEn: ch.grammar.desc.en,
    explanationId: ch.grammar.desc.id,
    examples: [
      { ko: ch.grammar.example.ko, en: ch.grammar.example.m.en, id: ch.grammar.example.m.id },
      ...sentencesA.slice(1, 3).map((s) => ({ ko: s.ko, en: s.en, id: s.idText })),
    ],
  };

  // --- Grammar Mini Card B (Group B practical sentence/dialogue pattern) ---
  const keyExB = sentencesB[0] ?? sentencesA[0];
  const patternB = ch.fill.sentence.includes('___')
    ? ch.fill.sentence.replace('___', `[${ch.fill.answer}]`)
    : `${ch.grammar.pattern} · Step B`;
  const grammarB: GrammarCard = {
    id: `${ch.track}_c${ch.num}_gram_b`,
    pattern: patternB,
    titleEn: `Real-Life Usage · ${ch.title.en}`,
    titleId: `Pola Kalimat Nyata · ${ch.title.id}`,
    explanationEn: `Apply "${ch.grammar.pattern}" naturally with Group B vocabulary in questions and everyday responses.`,
    explanationId: `Gunakan pola "${ch.grammar.pattern}" secara alami bersama kosakata Grup B dalam tanya-jawab sehari-hari.`,
    examples: [
      ...(keyExB ? [{ ko: keyExB.ko, en: keyExB.en, id: keyExB.idText }] : []),
      ...sentencesB.slice(1, 3).map((s) => ({ ko: s.ko, en: s.en, id: s.idText })),
    ],
  };

  const result: HydratedChapterContent = {
    grammarA,
    grammarB,
    wordsA,
    wordsB,
    sentencesA,
    sentencesB,
  };
  contentCache.set(key, result);
  return result;
}

export const MEME_SYMBOL_HINT: Record<MemeSymbol, G> = {
  '=': { id: 'Percakapan (=)', en: 'Everyday Chat (=)' },
  '≠': { id: 'Bukan / Tidak (≠)', en: 'Nope! / Not (≠)' },
  '>': { id: 'Lebih / Suka (>)', en: 'More / Better (>)' },
  '<': { id: 'Sedikit / Kecil (<)', en: 'Less / Smaller (<)' },
  '?': { id: 'Bertanya (?)', en: 'Asking (?)' },
};
