import { describe, expect, it } from 'vitest';
import { addDays, afterMemorize, afterReview, dailyPlan, importedPages, khatmDay, pageOrder, streakInfo, type PageState } from './scheduler';
import { parse, serialize } from './backup';
import { defaultSettings } from '../store/store';
import { splitPassages, wordsOf } from './passages';
import { countOf, daysCount, type Ayah } from './quran';
import { reminderIcs } from './reminder';
import { TALES, nextTale, openTales, taleOpenedAt } from '../content/tales';

const T = '2026-12-17';
const surahPages: [number, number][] = [[1, 1], [2, 50], [50, 76]];

describe('dates', () => {
  it('adds days across months', () => expect(addDays('2026-12-30', 3)).toBe('2027-01-02'));
});

describe('pageOrder', () => {
  it('backward goes surah by surah from the last one', () => {
    const o = pageOrder('backward', surahPages);
    expect(o.slice(0, 3)).toEqual([50, 51, 52]);
    expect(o.indexOf(2)).toBe(27); // shared page 50 not repeated
    expect(o.at(-1)).toBe(1);
    expect(new Set(o).size).toBe(o.length);
  });
  it('custom wraps around', () => {
    const o = pageOrder('custom', surahPages, 600);
    expect(o.slice(0, 6)).toEqual([600, 601, 602, 603, 604, 1]);
    expect(o).toHaveLength(604);
  });
});

describe('ratings', () => {
  it('itqan on memorize starts at strength 1 (3 days)', () => {
    const s = afterMemorize('itqan', T);
    expect(s.strength).toBe(1);
    expect(s.nextDue).toBe(addDays(T, 3));
  });
  it('review moves strength up, keeps, and drops', () => {
    const s: PageState = { ...afterMemorize('good', T), strength: 2 };
    expect(afterReview(s, 'itqan', T).strength).toBe(3);
    expect(afterReview(s, 'good', T).strength).toBe(2);
    const weak = afterReview(s, 'weak', T);
    expect(weak.strength).toBe(1);
    expect(weak.nextDue).toBe(addDays(T, 1));
  });
  it('caps at 5', () => {
    const s: PageState = { ...afterMemorize('itqan', T), strength: 5 };
    expect(afterReview(s, 'itqan', T).strength).toBe(5);
  });
});

describe('dailyPlan', () => {
  const order = Array.from({ length: 604 }, (_, i) => i + 1);
  const mk = (memorizedAt: string, nextDue: string, strength = 1): PageState => ({
    strength, memorizedAt, lastReviewed: memorizedAt, nextDue, reviews: 0,
  });

  it('suggests next unmemorized pages', () => {
    const plan = dailyPlan({ pages: { 1: mk('2026-12-10', '2027-01-01') }, order, dailyNew: 2, today: T });
    expect(plan.newPages).toEqual([2, 3]);
  });

  it('subtracts pages already done today', () => {
    const plan = dailyPlan({
      pages: { 1: mk(T, '2026-12-18') }, order, dailyNew: 2, today: T,
      log: { newPages: [1], reviewed: [] },
    });
    expect(plan.newPages).toEqual([2]);
  });

  it('near = last 5 memorized before today; far = due others, oldest first', () => {
    const pages: Record<number, PageState> = {};
    for (let p = 1; p <= 10; p++) pages[p] = mk(addDays(T, -20 + p), addDays(T, p <= 3 ? -p : 5));
    const plan = dailyPlan({ pages, order, dailyNew: 1, today: T });
    expect(plan.near.sort((a, b) => a - b)).toEqual([6, 7, 8, 9, 10]);
    expect(plan.far).toEqual([3, 2, 1]);
  });

  it('half-page plan offers the second half next day', () => {
    const plan = dailyPlan({ pages: {}, order, dailyNew: 0.5, today: T, prevHalf: 1 });
    expect(plan).toMatchObject({ newPages: [1], half: 'second' });
  });
});

describe('streak', () => {
  const day = { newPages: [1], reviewed: [] };
  const log = (...back: number[]) => Object.fromEntries(back.map((n) => [addDays(T, -n), day]));

  it('counts consecutive days ending yesterday or today', () => {
    expect(streakInfo(log(1, 2), T)).toMatchObject({ days: 2, rests: [], away: 1 });
    expect(streakInfo({}, T)).toEqual({ days: 0, rests: [], away: null });
  });
  it('forgives one missed day a week without counting it', () => {
    expect(streakInfo(log(0, 2, 3), T)).toMatchObject({ days: 3, rests: [addDays(T, -1)] });
  });
  it('stops at two missed days in a row, or two misses within a week', () => {
    expect(streakInfo(log(0, 3), T).days).toBe(1);
    expect(streakInfo(log(0, 2, 4), T).days).toBe(2);
    expect(streakInfo(log(3, 4), T)).toMatchObject({ days: 0, away: 3 });
  });
  it('allows another rest after seven days', () => {
    expect(streakInfo(log(0, 2, 3, 4, 5, 6, 7, 9), T).days).toBe(8);
  });
  it('a learned passage counts the day', () => {
    expect(streakInfo({ [T]: { newPages: [], reviewed: [], passages: 1 } }, T).days).toBe(1);
  });
});

describe('khatm and imports', () => {
  it('projects the last page from the daily amount', () => {
    expect(khatmDay(600, 1, T)).toBe(addDays(T, 4));
    expect(khatmDay(603, 0.5, T)).toBe(addDays(T, 2));
  });
  it('imported pages are held and their first checks are spread out', () => {
    const p = importedPages(Array.from({ length: 12 }, (_, i) => i + 1), T);
    expect(Object.keys(p)).toHaveLength(12);
    expect(p[1].nextDue).toBe(addDays(T, 1));
    expect(p[12].nextDue).toBe(addDays(T, 3));
  });
});

describe('passages', () => {
  const ay = (surah: number, ayah: number, letters: number): Ayah => ({ surah, ayah, page: 1, juz: 1, text: 'ب'.repeat(letters) });
  it('covers every ayah once, in order', () => {
    const list = Array.from({ length: 12 }, (_, i) => ay(2, i + 1, 50));
    const ps = splitPassages(list);
    expect(ps[0][0]).toBe(0);
    expect(ps.at(-1)![1]).toBe(12);
    ps.slice(1).forEach((p, i) => expect(p[0]).toBe(ps[i][1]));
  });
  it('starts a new passage with a new surah and absorbs a tiny tail', () => {
    expect(splitPassages([ay(113, 5, 20), ay(114, 1, 20)])).toEqual([[0, 1], [1, 2]]);
    expect(splitPassages([ay(2, 1, 180), ay(2, 2, 20)])).toEqual([[0, 2]]);
  });
  it('keeps waqf signs with the word before them', () => {
    expect(wordsOf('رَيْبَ ۛ فِيهِ')).toEqual(['رَيْبَ ۛ', 'فِيهِ']);
  });
});

describe('arabic counts', () => {
  it('follows the number', () => {
    expect([1, 2, 3, 11, 99, 100, 105].map(daysCount)).toEqual([
      'يوم واحد', 'يومان', '٣ أيام', '١١ يومًا', '٩٩ يومًا', '١٠٠ يوم', '١٠٥ أيام',
    ]);
    expect(countOf(0, 'صفحة واحدة', 'صفحتان', 'صفحات', 'صفحة')).toBe('٠ صفحة');
  });
});

describe('reminder', () => {
  it('is a daily event at the chosen local time', () => {
    const ics = reminderIcs('05:30', new Date(2026, 11, 17, 9));
    expect(ics).toContain('DTSTART:20261217T053000');
    expect(ics).toContain('RRULE:FREQ=DAILY');
    expect(ics).toMatch(/DTSTAMP:\d{8}T\d{6}Z/);
  });
});

describe('tales', () => {
  it('open in order as pages are held', () => {
    expect(TALES.map((t) => t.unlock)).toEqual([...TALES.map((t) => t.unlock)].sort((a, b) => a - b));
    expect(openTales(0)).toHaveLength(1);
    expect(nextTale(1)?.unlock).toBe(3);
    expect(taleOpenedAt(5)?.id).toBe('usayd');
    expect(nextTale(604)).toBeNull();
  });
});

describe('backup', () => {
  it('round-trips', () => {
    const data = {
      settings: { ...defaultSettings, onboarded: true },
      pages: { 5: afterMemorize('good', T) },
      log: { [T]: { newPages: [5], reviewed: [] } },
      pendingHalf: null,
      seenStories: ['a'],
      readTales: ['amr'],
    };
    expect(parse(serialize(data))).toEqual(data);
  });
  it('rejects foreign files with a clear message', () => {
    expect(() => parse('{"a":1}')).toThrow('ليس نسخة من وِرد');
    expect(() => parse('nope')).toThrow('JSON');
  });
});
