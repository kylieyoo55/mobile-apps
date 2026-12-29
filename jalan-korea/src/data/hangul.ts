// Hangul Starter Lab (Zone A: Ultra-accurate WaveNet/Standard pronunciation for vowels, consonants & <=3-char words).
import type { G } from '../types';

export type HangulItem = {
  big: string;
  say: string;
  rom: string;
  name?: string;
  m?: G;
};

export type HangulGroup = {
  id: number;
  ko: string;
  title: G;
  tip: G;
  items: HangulItem[];
};

export const HANGUL_GROUPS: HangulGroup[] = [
  {
    id: 0,
    ko: '기본 모음',
    title: { id: 'Vokal Dasar', en: 'Basic Vowels' },
    tip: {
      id: 'Vokal Korea dibangun dari garis lurus. ㅇ di awal suku kata hanya penanda kosong agar vokal bisa berdiri.',
      en: 'Korean vowels are built from simple strokes. The circle ㅇ at the start is silent so the vowel can form a syllable.',
    },
    items: [
      { big: 'ㅏ', say: '아', rom: 'a' },
      { big: 'ㅓ', say: '어', rom: 'eo' },
      { big: 'ㅗ', say: '오', rom: 'o' },
      { big: 'ㅜ', say: '우', rom: 'u' },
      { big: 'ㅡ', say: '으', rom: 'eu' },
      { big: 'ㅣ', say: '이', rom: 'i' },
    ],
  },
  {
    id: 1,
    ko: '이중 모음',
    title: { id: 'Vokal Lanjutan & Gabung', en: 'Y-Vowels & Diphthongs' },
    tip: {
      id: 'Tambahkan satu garis pendek ke vokal dasar untuk bunyi "y": ㅏ → ㅑ (ya). ㅐ dan ㅔ terdengar sangat mirip.',
      en: 'Add one short stroke to add a "y" sound: ㅏ → ㅑ (ya). ㅐ and ㅔ sound nearly identical in modern speech.',
    },
    items: [
      { big: 'ㅑ', say: '야', rom: 'ya' },
      { big: 'ㅕ', say: '여', rom: 'yeo' },
      { big: 'ㅛ', say: '요', rom: 'yo' },
      { big: 'ㅠ', say: '유', rom: 'yu' },
      { big: 'ㅐ', say: '애', rom: 'ae' },
      { big: 'ㅔ', say: '에', rom: 'e' },
      { big: 'ㅘ', say: '와', rom: 'wa' },
      { big: 'ㅝ', say: '워', rom: 'wo' },
      { big: 'ㅢ', say: '의', rom: 'ui' },
    ],
  },
  {
    id: 2,
    ko: '기본 자음',
    title: { id: 'Konsonan Dasar', en: 'Basic Consonants' },
    tip: {
      id: 'Sepuluh konsonan dasar dipasangkan dengan vokal ㅏ agar bunyinya terdengar jelas dengan suara presisi.',
      en: 'Ten basic consonants paired with ㅏ so each consonant sound is crisp and unmistakable.',
    },
    items: [
      { big: '가', say: '가', rom: 'ga', name: 'ㄱ' },
      { big: '나', say: '나', rom: 'na', name: 'ㄴ' },
      { big: '다', say: '다', rom: 'da', name: 'ㄷ' },
      { big: '라', say: '라', rom: 'ra', name: 'ㄹ' },
      { big: '마', say: '마', rom: 'ma', name: 'ㅁ' },
      { big: '바', say: '바', rom: 'ba', name: 'ㅂ' },
      { big: '사', say: '사', rom: 'sa', name: 'ㅅ' },
      { big: '아', say: '아', rom: 'a', name: 'ㅇ' },
      { big: '자', say: '자', rom: 'ja', name: 'ㅈ' },
      { big: '하', say: '하', rom: 'ha', name: 'ㅎ' },
    ],
  },
  {
    id: 3,
    ko: '거센소리 · 된소리',
    title: { id: 'Konsonan Napas & Tegang', en: 'Aspirated & Tense Consonants' },
    tip: {
      id: 'ㅋ ㅌ ㅍ ㅊ diucapkan dengan hembusan napas kuat. ㄲ ㄸ ㅃ ㅆ ㅉ diucapkan tegang tanpa hembusan.',
      en: 'ㅋ ㅌ ㅍ ㅊ release a strong puff of air. ㄲ ㄸ ㅃ ㅆ ㅉ are pronounced crisply with tension and no puff.',
    },
    items: [
      { big: '카', say: '카', rom: 'ka', name: 'ㅋ' },
      { big: '타', say: '타', rom: 'ta', name: 'ㅌ' },
      { big: '파', say: '파', rom: 'pa', name: 'ㅍ' },
      { big: '차', say: '차', rom: 'cha', name: 'ㅊ' },
      { big: '까', say: '까', rom: 'kka', name: 'ㄲ' },
      { big: '따', say: '따', rom: 'tta', name: 'ㄸ' },
      { big: '빠', say: '빠', rom: 'ppa', name: 'ㅃ' },
      { big: '싸', say: '싸', rom: 'ssa', name: 'ㅆ' },
      { big: '짜', say: '짜', rom: 'jja', name: 'ㅉ' },
    ],
  },
  {
    id: 4,
    ko: '받침 (종성)',
    title: { id: 'Batchim (Konsonan Akhir)', en: 'Batchim (Final Consonants)' },
    tip: {
      id: 'Konsonan di bagian bawah suku kata disebut batchim. Contoh: 한 = ㅎ + ㅏ + ㄴ (han).',
      en: 'A consonant at the bottom of a syllable block is called batchim. Example: 한 = ㅎ + ㅏ + ㄴ (han).',
    },
    items: [
      { big: '한', say: '한', rom: 'han', m: { id: 'Korea / satu', en: 'Korea / one' } },
      { big: '밥', say: '밥', rom: 'bap', m: { id: 'nasi', en: 'rice / meal' } },
      { big: '물', say: '물', rom: 'mul', m: { id: 'air', en: 'water' } },
      { big: '집', say: '집', rom: 'jip', m: { id: 'rumah', en: 'house' } },
      { big: '책', say: '책', rom: 'chaek', m: { id: 'buku', en: 'book' } },
      { big: '강', say: '강', rom: 'gang', m: { id: 'sungai', en: 'river' } },
      { big: '산', say: '산', rom: 'san', m: { id: 'gunung', en: 'mountain' } },
      { big: '꽃', say: '꽃', rom: 'kkot', m: { id: 'bunga', en: 'flower' } },
    ],
  },
  {
    id: 5,
    ko: '첫 단어 읽기',
    title: { id: 'Kata Pertama (≤3 Suku Kata)', en: 'First Words (≤3 Syllables)' },
    tip: {
      id: 'Semua kata pendek hingga 3 huruf memakai audio presisi tinggi agar setiap suku kata terdengar sangat jernih.',
      en: 'All short words up to 3 syllables use our precise articulation engine so every sound is crystal clear.',
    },
    items: [
      { big: '사람', say: '사람', rom: 'sa-ram', m: { id: 'orang', en: 'person' } },
      { big: '학교', say: '학교', rom: 'hak-gyo', m: { id: 'sekolah', en: 'school' } },
      { big: '한국', say: '한국', rom: 'han-guk', m: { id: 'Korea', en: 'Korea' } },
      { big: '커피', say: '커피', rom: 'keo-pi', m: { id: 'kopi', en: 'coffee' } },
      { big: '버스', say: '버스', rom: 'beo-seu', m: { id: 'bus', en: 'bus' } },
      { big: '회사', say: '회사', rom: 'hoe-sa', m: { id: 'perusahaan', en: 'company' } },
      { big: '공장', say: '공장', rom: 'gong-jang', m: { id: 'pabrik', en: 'factory' } },
      { big: '사랑해', say: '사랑해', rom: 'sa-rang-hae', m: { id: 'aku cinta kamu', en: 'I love you' } },
    ],
  },
];
