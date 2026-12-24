/** The sky seen through the arch: it follows the clock, and its moon follows the hijri day. */
export type Period = 'fajr' | 'duha' | 'zuhr' | 'asr' | 'maghrib' | 'isha';

export interface SkyTone {
  /** top, middle, horizon */
  stops: [string, string, string];
  skyline: string;
  night: boolean;
}

export const SKY: Record<Period, SkyTone> = {
  fajr: { stops: ['#1b2a60', '#6c6aa6', '#f2b79c'], skyline: '#2b2c5c', night: true },
  duha: { stops: ['#3f93bd', '#8cc8d8', '#e2f1ea'], skyline: '#5b9dad', night: false },
  zuhr: { stops: ['#2579ae', '#6fb8d6', '#d3ecf0'], skyline: '#4d92ab', night: false },
  asr: { stops: ['#4b88b0', '#bcc3ae', '#f4cf8a'], skyline: '#94784d', night: false },
  maghrib: { stops: ['#28306a', '#b3586c', '#f4a65c'], skyline: '#3a2348', night: true },
  isha: { stops: ['#0a1230', '#152659', '#2f4a8a'], skyline: '#0a1534', night: true },
};

/* ---------- the sky over every screen: it moves with the minutes, not in six jumps ---------- */

export interface Tone {
  /** top, middle, horizon. White text sits on the upper half, so those two stay deep. */
  top: string;
  mid: string;
  low: string;
  /** the mountain, then the roofs in front of it */
  far: string;
  near: string;
  night: boolean;
  /** how far the sun or the moon has crossed, 0 to 1 */
  t: number;
}

type Hue = [number, number, number];
const hue = (hex: string): Hue => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Hue;
const mix = (a: Hue, b: Hue, k: number): Hue => a.map((v, i) => v + (b[i] - v) * k) as Hue;
const css = (h: Hue) => `rgb(${h.map(Math.round).join(' ')})`;

/** hour, top, middle, horizon, mountain, roofs */
const HOURS = (
  [
    [0, '#070e26', '#0f1f4b', '#25457f', '#142a60', '#0a1534'],
    [4, '#0a1233', '#252d66', '#6a5790', '#2b2d66', '#141b47'],
    [5.4, '#17255a', '#5a5896', '#f0b297', '#75648f', '#3a3570'],
    [6.8, '#1c4a7c', '#5f8bb4', '#fbdcb4', '#94a0b8', '#5c6f95'],
    [9, '#155d8a', '#4390b7', '#d2e9e6', '#83b4c6', '#4a86a0'],
    [12.5, '#10588a', '#3787b3', '#cbe6ee', '#7ab0c8', '#407f9c'],
    [15, '#1a5a85', '#5f93a8', '#efdfb8', '#a3ae9f', '#688288'],
    [16.4, '#27507a', '#8a8078', '#f7ca85', '#b48f64', '#77604a'],
    [17.4, '#222a64', '#9a4a66', '#f7a65c', '#87435f', '#472a50'],
    [18.5, '#121a46', '#493a73', '#c2695f', '#4b3464', '#221b47'],
    [19.7, '#0a1230', '#152659', '#2f4a8a', '#1a2e67', '#0a1534'],
    [24, '#070e26', '#0f1f4b', '#25457f', '#142a60', '#0a1534'],
  ] as [number, ...string[]][]
).map(([h, ...c]) => ({ h, c: c.map(hue) }));

const RISE = 6.2;
const SET = 17.4;
const DUSK = hue('#0b142e');

/** `dim` draws the same hour for someone reading in the night theme. */
export function skyAt(d = new Date(), dim = false): Tone {
  const h = d.getHours() + d.getMinutes() / 60;
  const i = HOURS.findIndex((x) => x.h > h);
  const from = HOURS[i - 1];
  const to = HOURS[i];
  const k = (h - from.h) / (to.h - from.h);
  const night = h < RISE || h >= SET;
  const [top, mid, low, far, near] = from.c.map((c, n) => {
    const now = mix(c, to.c[n], k);
    return css(dim && !night ? mix(now, DUSK, 0.52) : now);
  });
  const t = night ? ((h - SET + 24) % 24) / (RISE - SET + 24) : (h - RISE) / (SET - RISE);
  return { top, mid, low, far, near, night, t };
}

/** A named hour, for windows that show another time than now. */
const HOUR_OF: Record<Period, number> = { fajr: 5.3, duha: 9.5, zuhr: 12.5, asr: 15.8, maghrib: 17.6, isha: 22 };
const told = new Map<string, Tone>();
export function toneOf(period: Period, dim = false): Tone {
  const key = `${period}${dim}`;
  if (!told.has(key)) {
    const h = HOUR_OF[period];
    told.set(key, skyAt(new Date(2026, 0, 1, Math.floor(h), (h % 1) * 60), dim));
  }
  return told.get(key)!;
}

/** By the clock only: the app never asks for a location. */
export function periodAt(d = new Date()): Period {
  const h = d.getHours() + d.getMinutes() / 60;
  if (h < 4 || h >= 19.5) return 'isha';
  if (h < 6.5) return 'fajr';
  if (h < 11.5) return 'duha';
  if (h < 15) return 'zuhr';
  if (h < 17) return 'asr';
  return 'maghrib';
}

export function hijriDay(d = new Date()): number {
  try {
    const n = Number(new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric' }).format(d).replace(/\D/g, ''));
    return n >= 1 && n <= 30 ? n : 14;
  } catch {
    return 14;
  }
}

/** Lit part of the moon on a hijri day, as a path around 0,0. */
export function moonPath(day: number, r: number): string {
  const phase = Math.min(0.985, Math.max(0.03, (day - 0.5) / 29.53));
  const waxing = phase < 0.5;
  const k = Math.cos(2 * Math.PI * phase);
  const rx = (Math.abs(k) * r).toFixed(2);
  const limb = waxing ? 1 : 0;
  const terminator = k > 0 ? 1 - limb : limb;
  return `M0 ${-r}A${r} ${r} 0 0 ${limb} 0 ${r}A${rx} ${r} 0 0 ${terminator} 0 ${-r}Z`;
}
