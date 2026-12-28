import marked from '../content/nuzul-ayahs.json';
import { ar } from './quran';

/* The texts come from the Tafsir Center's database, as they are: see scripts/build-tafsir.mjs */

export type Tafsir = 'mukhtasar' | 'muyassar';
export const TAFSIRS: Record<Tafsir, { name: string; by: string }> = {
  mukhtasar: { name: 'المختصر', by: 'المختصر في تفسير القرآن الكريم، مركز تفسير للدراسات القرآنية' },
  muyassar: { name: 'الميسّر', by: 'التفسير الميسّر، مجمع الملك فهد لطباعة المصحف الشريف' },
};

/** [surah, first ayah, last ayah, text] */
export type Passage = [number, number, number, string];
/** Why these ayahs were revealed. Notes stand between ¬ and ¥. */
export interface Reason {
  s: number;
  a: number[];
  t: string;
}
export interface Books extends Record<Tafsir, Passage[]> {
  nuzul: Reason[];
}

const ready: Partial<Books> = {};
const coming: Partial<Record<keyof Books, Promise<void>>> = {};

/** What is here already, so an open book never blinks. */
export const bookNow = <K extends keyof Books>(book: K): Books[K] | undefined => ready[book];

export function loadBook(book: keyof Books): Promise<void> {
  return (coming[book] ??= fetch(`${import.meta.env.BASE_URL}data/${book}.json`)
    .then(async (r) => {
      if (!r.ok) throw new Error(String(r.status));
      ready[book] = await r.json();
    })
    .catch((e) => {
      delete coming[book]; // the next try starts over
      throw e;
    }));
}

/** Known without loading anything: the page marks these ayahs. */
export const hasReason = (surah: number, ayah: number) => !!(marked as Record<string, number[]>)[surah]?.includes(ayah);

export const passageOf = (book: Passage[], surah: number, ayah: number) => book.find(([s, from, to]) => s === surah && ayah >= from && ayah <= to);
export const reasonsOf = (book: Reason[], surah: number, ayah: number) => book.filter((r) => r.s === surah && r.a.includes(ayah));

/** «الآية ٥»، «الآيتان ١ و٢»، «الآيات ١–٣»، «الآيات ٤٤، ٤٥، ٤٧». `of` is the form after a noun: «تفسير الآيتين». */
export function ayahsName(list: number[], of = false) {
  if (list.length === 1) return `الآية ${ar(list[0])}`;
  if (list.length === 2) return `${of ? 'الآيتين' : 'الآيتان'} ${ar(list[0])} و${ar(list[1])}`;
  const runs: number[][] = [];
  for (const n of list) {
    const last = runs.at(-1);
    if (last && n === last.at(-1)! + 1) last.push(n);
    else runs.push([n]);
  }
  return `الآيات ${runs.map((r) => (r.length > 2 ? `${ar(r[0])}–${ar(r.at(-1)!)}` : r.map(ar).join('، '))).join('، ')}`;
}

/** A piece of a text: plain words, a quote from the Quran, the words of the ayah being explained, or the place of a note. */
export type Piece = { text: string; as?: 'quran' | 'word' } | { note: number };
export interface Report {
  lines: Piece[][];
  notes: Piece[][];
}

/** A line of text in its pieces: the source writes a quote {…} and a word of the ayah _…_. */
export const piecesOf = (line: string): Piece[] =>
  // a mark whose other half is missing cannot say where the word begins
  (line.split('_').length % 2 ? line : line.replaceAll('_', ''))
    .split(/(\{[^{}]*\}|_[^_]+_|\u0001\d+\u0001)/)
    .filter(Boolean)
    .map((p): Piece => {
      const inside = p.slice(1, -1);
      if (p[0] === '\u0001') return { note: Number(inside) };
      if (p[0] === '{') return { text: inside.replace(/^\*/, '').replace(/\(\s*(\d+)\s*\)/g, (_, n) => `(${ar(n)})`).trim(), as: 'quran' };
      return p[0] === '_' && inside ? { text: inside, as: 'word' } : { text: p.replace('{', '﴿').replace('}', '﴾') }; // a quote that runs over the line
    });

/** The reports in one reason: each opens with its number in the book, which says nothing here and is left out. */
export function reportsOf(text: string): Report[] {
  const notes: string[] = [];
  const bare = text.replace(/\s*¬([^¥]*)¥/g, (_, n: string) => `\u0001${notes.push(n.trim()) - 1}\u0001`);
  return bare
    .split(/^(?=\d{1,3}\s*-\s)/m)
    .filter((r) => r.trim())
    .map((r) => {
      const own: string[] = [];
      const body = r.replace(/^\d{1,3}\s*-\s*/, '').replace(/\u0001(\d+)\u0001/g, (_, n) => `\u0001${own.push(notes[+n])}\u0001`);
      return { lines: body.split('\n').filter((l) => l.trim()).map((l) => piecesOf(l.trim())), notes: own.map(piecesOf) };
    });
}
