// Pure helpers for presenting CUQ data. Kept free of React so they can be unit-tested.

/**
 * Official CUQ score (Holmes et al., 2019), used only to preview what the backend computes:
 * ((sum of odd items - 8) + (40 - sum of even items)) / 64 * 100.
 * `answers` maps question id (1-16) to a 1-5 answer.
 */
export function cuqScore(answers: Record<number, number>): number {
  let odd = 0;
  let even = 0;
  for (let id = 1; id <= 16; id++) {
    const value = answers[id];
    if (value === undefined) throw new Error(`Missing answer for question ${id}`);
    if (id % 2 === 1) odd += value;
    else even += value;
  }
  return ((odd - 8) + (40 - even)) / 64 * 100;
}

/** Groups exact scores into ten 10-point bins (0-10, 10-20, ..., 90-100). */
export function binScores(distribution: { score: number; count: number }[]): number[] {
  const bins = new Array<number>(10).fill(0);
  for (const { score, count } of distribution) {
    const index = Math.min(9, Math.max(0, Math.floor(score / 10)));
    bins[index] += count;
  }
  return bins;
}

export function binLabel(index: number): string {
  return `${index * 10}–${index * 10 + 10}`;
}

let numberLocale = 'pt-BR';
/** Called by the preferences provider so numbers follow the interface language. */
export function setNumberLocale(locale: string) {
  numberLocale = locale;
}

/** Formats a number for the interface language (pt-BR by default), or a dash when missing. */
export function fmt(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return value.toLocaleString(numberLocale, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}
