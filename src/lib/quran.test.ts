import { expect, it } from 'vitest';
import { juzName } from './quran';

it('writes the name of every juz', () => {
  expect(juzName(1)).toBe('الجزء الأول');
  expect(juzName(10)).toBe('الجزء العاشر');
  expect(juzName(11)).toBe('الجزء الحادي عشر');
  expect(juzName(12)).toBe('الجزء الثاني عشر');
  expect(juzName(19)).toBe('الجزء التاسع عشر');
  expect(juzName(20)).toBe('الجزء العشرون');
  expect(juzName(21)).toBe('الجزء الحادي والعشرون');
  expect(juzName(28)).toBe('الجزء الثامن والعشرون');
  expect(juzName(29)).toBe('الجزء التاسع والعشرون');
  expect(juzName(30)).toBe('الجزء الثلاثون');
  expect(new Set(Array.from({ length: 30 }, (_, i) => juzName(i + 1))).size).toBe(30);
});
