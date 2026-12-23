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
