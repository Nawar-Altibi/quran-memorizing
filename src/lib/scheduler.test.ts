import { describe, expect, it } from 'vitest';
import { addDays, afterMemorize, afterReview, dailyPlan, pageOrder, streak, type PageState } from './scheduler';
import { parse, serialize } from './backup';
import { defaultSettings } from '../store/store';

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
  it('counts consecutive days ending yesterday or today', () => {
    const day = { newPages: [1], reviewed: [] };
    expect(streak({ [addDays(T, -1)]: day, [addDays(T, -2)]: day }, T)).toBe(2);
    expect(streak({ [T]: day, [addDays(T, -2)]: day }, T)).toBe(1);
    expect(streak({}, T)).toBe(0);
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
    };
    expect(parse(serialize(data))).toEqual(data);
  });
  it('rejects foreign files with a clear message', () => {
    expect(() => parse('{"a":1}')).toThrow('ليس نسخة من فسيفساء');
    expect(() => parse('nope')).toThrow('JSON');
  });
});
