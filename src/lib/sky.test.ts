import { describe, expect, it } from 'vitest';
import { periodAt, skyAt } from './sky';

const at = (h: number, m = 0) => new Date(2026, 11, 24, h, m);
const rgb = (s: string) => s.match(/\d+/g)!.map(Number);
const lum = (s: string) => {
  const [r, g, b] = rgb(s).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const onWhite = (s: string) => 1.05 / (lum(s) + 0.05);
const between = (a: string, b: string, k: number) => `rgb(${rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * k)).join(' ')})`;

describe('skyAt', () => {
  it('keeps white text readable at every minute, in both themes', () => {
    for (let m = 0; m < 1440; m += 5)
      for (const dim of [false, true]) {
        const s = skyAt(at(0, m), dim);
        expect(onWhite(s.top), `top at ${m}`).toBeGreaterThanOrEqual(4.5);
        expect(onWhite(between(s.top, s.mid, 0.5)), `small text at ${m}`).toBeGreaterThanOrEqual(4.5);
        expect(onWhite(s.mid), `headings at ${m}`).toBeGreaterThanOrEqual(3);
      }
  });

  it('moves without jumps, midnight included', () => {
    for (let m = 0; m < 1440; m++) {
      const a = rgb(skyAt(at(0, m)).low);
      const b = rgb(skyAt(at(0, m + 1)).low);
      expect(Math.max(...a.map((v, i) => Math.abs(v - b[i]))), `minute ${m}`).toBeLessThanOrEqual(3);
    }
  });

  it('carries the sun across the day and the moon across the night', () => {
    expect(skyAt(at(6, 30)).night).toBe(false);
    expect(skyAt(at(6, 30)).t).toBeLessThan(0.1);
    expect(skyAt(at(17)).t).toBeGreaterThan(0.9);
    expect(skyAt(at(18)).night).toBe(true);
    expect(skyAt(at(18)).t).toBeLessThan(0.1);
    expect(skyAt(at(5)).t).toBeGreaterThan(0.85);
    expect(periodAt(at(10))).toBe('duha');
  });
});
