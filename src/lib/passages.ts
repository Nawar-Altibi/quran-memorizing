import type { Ayah, Quran } from './quran';

/** Base letters only: no harakat, no waqf signs, no dagger alef. */
const LETTER = /[\u0621-\u063A\u0641-\u064A\u0671]/g;

export const letterCount = (text: string) => text.match(LETTER)?.length ?? 0;

export const lettersOnPages = (q: Quran, pages: number[]) =>
  pages.reduce((n, p) => n + (q.pages[p] ?? []).reduce((m, a) => m + letterCount(a.text), 0), 0);

/** Words of an ayah. Stand-alone waqf signs stay attached to the word before them. */
export function wordsOf(text: string): string[] {
  const out: string[] = [];
  for (const w of text.split(' ')) {
    if (!w) continue;
    if (out.length && letterCount(w) === 0) out[out.length - 1] += ` ${w}`;
    else out.push(w);
  }
  return out;
}

/** none: everything shows. gaps: every third word is hidden. starts: only first words show. all: everything is hidden. */
export type Hide = 'none' | 'gaps' | 'starts' | 'all';

export const isHidden = (hide: Hide, i: number, w: number) => {
  if (hide === 'none') return false;
  if (hide === 'gaps') return (w + i) % 3 === 2;
  if (hide === 'starts') return w > 0;
  return !(i === 0 && w === 0); // the very first word is always given, to start from
};

/** The first word still hidden, as "ayahIndex:wordIndex": what a hint gives away. */
export function nextWord(ayahs: Ayah[], shown: Set<string>, hide: Hide): string | null {
  for (let i = 0; i < ayahs.length; i++) {
    if (shown.has(`${i}:*`)) continue;
    const count = wordsOf(ayahs[i].text).length;
    for (let w = 0; w < count; w++) if (isHidden(hide, i, w) && !shown.has(`${i}:${w}`)) return `${i}:${w}`;
  }
  return null;
}

/** A half-open range of ayah indexes on a page. */
export type Passage = [from: number, to: number];

const TARGET = 130; // letters: roughly three or four mushaf lines

/**
 * Cuts a page into short passages that can each be learned in one sitting.
 * A passage never crosses into another surah, and a tiny leftover joins the one before it.
 */
export function splitPassages(ayahs: Ayah[]): Passage[] {
  const out: Passage[] = [];
  let from = 0;
  let size = 0;
  ayahs.forEach((a, i) => {
    size += letterCount(a.text);
    const next = ayahs[i + 1];
    const surahEnds = next && next.surah !== a.surah;
    if (next && !surahEnds && size < TARGET) return;
    const prev = out.at(-1);
    const sameSurah = prev && ayahs[prev[0]].surah === a.surah;
    if (prev && sameSurah && size < TARGET * 0.45) prev[1] = i + 1;
    else out.push([from, i + 1]);
    from = i + 1;
    size = 0;
  });
  return out;
}
