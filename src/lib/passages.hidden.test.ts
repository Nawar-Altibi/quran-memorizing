import { describe, expect, it } from 'vitest';
import { nextWord } from './passages';
import type { Ayah } from './quran';

const ayah = (n: number, text: string) => ({ surah: 1, ayah: n, page: 1, juz: 1, text }) as Ayah;
const two = [ayah(1, 'أ ب ج د'), ayah(2, 'ه و')];

/** Every word a hint gives away, in order, until none is left. */
const all = (hide: Parameters<typeof nextWord>[2]) => {
  const shown = new Set<string>();
  for (let key = nextWord(two, shown, hide); key; key = nextWord(two, shown, hide)) shown.add(key);
  return [...shown];
};

describe('nextWord', () => {
  it('gives the hidden words in reading order, then nothing', () => {
    expect(all('none')).toEqual([]);
    expect(all('gaps')).toEqual(['0:2', '1:1']);
    expect(all('starts')).toEqual(['0:1', '0:2', '0:3', '1:1']);
    expect(all('all')).toEqual(['0:1', '0:2', '0:3', '1:0', '1:1']); // the very first word is given
  });

  it('passes over an ayah that was opened whole', () => {
    expect(nextWord(two, new Set(['0:*']), 'all')).toBe('1:0');
  });
});
