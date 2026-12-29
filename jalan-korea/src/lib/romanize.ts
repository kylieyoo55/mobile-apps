// Lightweight Revised Romanization of Korean (Hangul -> romanization) with zero dependencies.
const INITIAL = ['g', 'kk', 'n', 'd', 'tt', 'r', 'm', 'b', 'pp', 's', 'ss', '', 'j', 'jj', 'ch', 'k', 't', 'p', 'h'];
const MEDIAL = [
  'a', 'ae', 'ya', 'yae', 'eo', 'e', 'yeo', 'ye', 'o', 'wa', 'wae', 'oe', 'yo', 'u', 'wo', 'we', 'wi', 'yu', 'eu', 'ui', 'i',
];
const FINAL = [
  '', 'k', 'k', 'k', 'n', 'n', 'n', 't', 'l', 'k', 'm', 'p', 'l', 'l', 'p', 'l', 'm', 'p', 'p', 't', 't', 'ng', 't', 't', 'k', 't', 'p', 't',
];

const JAMO_ROM: Record<string, string> = {
  ㄱ: 'g', ㄲ: 'kk', ㄴ: 'n', ㄷ: 'd', ㄸ: 'tt', ㄹ: 'r', ㅁ: 'm', ㅂ: 'b', ㅃ: 'pp',
  ㅅ: 's', ㅆ: 'ss', ㅇ: 'ng', ㅈ: 'j', ㅉ: 'jj', ㅊ: 'ch', ㅋ: 'k', ㅌ: 't', ㅍ: 'p', ㅎ: 'h',
  ㅏ: 'a', ㅐ: 'ae', ㅑ: 'ya', ㅒ: 'yae', ㅓ: 'eo', ㅔ: 'e', ㅕ: 'yeo', ㅖ: 'ye',
  ㅗ: 'o', ㅘ: 'wa', ㅙ: 'wae', ㅚ: 'oe', ㅛ: 'yo', ㅜ: 'u', ㅝ: 'wo', ㅞ: 'we', ㅟ: 'wi', ㅠ: 'yu', ㅡ: 'eu', ㅢ: 'ui', ㅣ: 'i',
};

export function romanizeKorean(input: string): string {
  let out = '';
  let prevWasHangul = false;
  for (const ch of input) {
    const code = ch.charCodeAt(0);
    if (code >= 0xac00 && code <= 0xd7a3) {
      const idx = code - 0xac00;
      const i = Math.floor(idx / 588);
      const m = Math.floor((idx % 588) / 28);
      const f = idx % 28;
      const syl = INITIAL[i] + MEDIAL[m] + FINAL[f];
      if (prevWasHangul && out.length > 0) out += '-';
      out += syl;
      prevWasHangul = true;
    } else if (JAMO_ROM[ch]) {
      out += JAMO_ROM[ch];
      prevWasHangul = false;
    } else {
      out += ch;
      prevWasHangul = false;
    }
  }
  return out
    .replace(/p-n/g, 'm-n')
    .replace(/k-n/g, 'ng-n')
    .replace(/t-n/g, 'n-n')
    .replace(/-+/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
}
