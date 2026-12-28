import { expect, it } from 'vitest';
import mukhtasar from '../../public/data/mukhtasar.json?raw';
import muyassar from '../../public/data/muyassar.json?raw';
import reasons from '../../public/data/nuzul.json?raw';
import quran from '../../public/data/quran.json?raw';
import { ayahsName, hasReason, passageOf, piecesOf, reasonsOf, reportsOf, type Passage, type Piece, type Reason } from './tafsir';

const { ayahs } = JSON.parse(quran) as { ayahs: [number, number, number, number, string][] };
const nuzul: Reason[] = JSON.parse(reasons);
const textOf = (p: Piece[]) => p.map((x) => ('text' in x ? x.text : '')).join(' ');

it.each([['mukhtasar', mukhtasar], ['muyassar', muyassar]])('%s explains every ayah exactly once', (_, json) => {
  const covered = (JSON.parse(json) as Passage[]).flatMap(([s, from, to, text]) => {
    expect(text.trim()).not.toBe('');
    for (const l of text.split('\n')) expect(textOf(piecesOf(l))).not.toMatch(/[_{}]/);
    return Array.from({ length: to - from + 1 }, (_, i) => `${s}:${from + i}`);
  });
  expect(covered).toEqual(ayahs.map(([s, a]) => `${s}:${a}`));
});

it('marks exactly the ayahs that have a reason', () => {
  for (const [s, a] of ayahs) expect(hasReason(s, a), `${s}:${a}`).toBe(reasonsOf(nuzul, s, a).length > 0);
});

it('files each reason by the place it names, not where the source left it', () => {
  expect(reasonsOf(nuzul, 38, 1)).toEqual([]); // it was about Ya-Sin 78
  expect(reasonsOf(nuzul, 36, 78)).toHaveLength(1);
  expect(reasonsOf(nuzul, 2, 113)).toHaveLength(1); // also stood under 2:104
  expect(reasonsOf(nuzul, 2, 104)[0].a).toEqual([104]);
  expect(reasonsOf(nuzul, 80, 5)[0].a).toEqual([1, 2, 3, 4, 5, 6, 7]);
  expect(reasonsOf(nuzul, 111, 4)[0].a).toEqual([1, 2, 3, 4, 5]);
  expect(reasonsOf(nuzul, 3, 173)[0].a).toEqual([172, 173, 174]); // «see the previous hadith»
});

it('leaves no mark of the source and loses no word in any reason', () => {
  const letters = (s: string) => s.replace(/[^\u0621-\u064a]/g, '');
  for (const r of nuzul) {
    const reports = reportsOf(r.t);
    const shown = reports.flatMap((x) => x.lines).map(textOf).join(' ');
    const notes = reports.flatMap((x) => x.notes).map(textOf).join(' ');
    expect(shown + notes).not.toMatch(/[¬¥\u0001{}]/);
    expect(letters(shown).length + letters(notes).length).toBe(letters(r.t).length);
    for (const x of reports) expect(x.lines.flat().filter((p) => 'note' in p).map((p) => 'note' in p && p.note)).toEqual(x.notes.map((_, i) => i + 1));
  }
});

it('finds the passage an ayah is explained in', () => {
  const book: Passage[] = [[1, 1, 1, 'أ'], [1, 2, 4, 'ب'], [2, 1, 3, 'ج']];
  expect(passageOf(book, 1, 3)?.[3]).toBe('ب');
  expect(passageOf(book, 2, 3)?.[3]).toBe('ج');
  expect(passageOf(book, 2, 4)).toBeUndefined();
});

it('names ayahs the way they are said', () => {
  expect(ayahsName([5])).toBe('الآية ٥');
  expect(ayahsName([1, 2])).toBe('الآيتان ١ و٢');
  expect(ayahsName([1, 2], true)).toBe('الآيتين ١ و٢');
  expect(ayahsName([1, 2, 3])).toBe('الآيات ١–٣');
  expect(ayahsName([44, 45, 47])).toBe('الآيات ٤٤، ٤٥، ٤٧');
});

it('splits a text into reports, quotes and notes', () => {
  expect(piecesOf('نزلت {عَبَسَ}.')).toEqual([{ text: 'نزلت ' }, { text: 'عَبَسَ', as: 'quran' }, { text: '.' }]);
  expect(piecesOf('{* عَبَسَ ( 1)}')).toEqual([{ text: 'عَبَسَ (١)', as: 'quran' }]);
  expect(piecesOf('_قطّب_ وجهه')).toEqual([{ text: 'قطّب', as: 'word' }, { text: ' وجهه' }]);
  expect(textOf(piecesOf('_سالك_ ثم_'))).toBe('سالك ثم');
  expect(textOf(piecesOf('نزلت: {لَيْسَ لَكَ'))).toBe('نزلت: ﴿لَيْسَ لَكَ');
  const [a, b] = reportsOf('7 - قال ¬أخرجه البخاري\nومسلم.¥.\nثم\n\n8 - وقال ¬صحيح.¥.');
  expect(a.lines).toHaveLength(2);
  expect(a.notes).toEqual([[{ text: 'أخرجه البخاري\nومسلم.' }]]);
  expect(b.lines[0]).toEqual([{ text: 'وقال' }, { note: 1 }, { text: '.' }]);
});
