// Unbiased Fisher-Yates shuffling helpers with fixed-position option protection.
export function shuffle<T>(a: readonly T[], rnd: () => number = Math.random): T[] {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

export const FIXED_OPTION_RE =
  /^[OX]([\s·]|$)|^(true|false|benar|salah|맞아요|아니에요|예|아니오)$|all of the above|none of the above|semua (jawaban )?benar|tidak ada jawaban/i;

function extractTexts(o: unknown, depth = 0): string[] {
  if (depth > 4) return [];
  if (typeof o === 'string') return [o];
  if (Array.isArray(o)) return o.flatMap((x) => extractTexts(x, depth + 1));
  if (!o || typeof o !== 'object') return [];
  return Object.values(o as Record<string, unknown>).flatMap((v) => extractTexts(v, depth + 1));
}

export function hasFixedOption(options: readonly unknown[]): boolean {
  return options.some((o) => extractTexts(o).some((s) => FIXED_OPTION_RE.test(s.trim())));
}

export function shuffleOrder(options: readonly unknown[], rnd: () => number = Math.random): number[] {
  const base = options.map((_, i) => i);
  if (options.length <= 1 || hasFixedOption(options)) return base;
  return shuffle(base, rnd);
}

export function shuffleOptions<T>(
  options: readonly T[],
  answerIndex: number,
  rnd: () => number = Math.random,
): { options: T[]; answer: number; order: number[] } {
  const order = shuffleOrder(options, rnd);
  const nextOptions = order.map((i) => options[i]);
  const answer = answerIndex >= 0 && answerIndex < options.length ? order.indexOf(answerIndex) : answerIndex;
  return { options: nextOptions, answer, order };
}
