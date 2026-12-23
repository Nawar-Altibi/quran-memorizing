import { TOTAL_PAGES } from './quran';

export type Rating = 'itqan' | 'good' | 'weak';
export type StartMode = 'backward' | 'forward' | 'custom';

export interface PageState {
  strength: number; // 0..5
  memorizedAt: string; // date key
  lastReviewed: string;
  nextDue: string;
  reviews: number;
  at?: number; // ms of the last change, to settle two devices disagreeing
}

export interface DayLog {
  newPages: number[];
  reviewed: number[];
  halfPage?: number; // first half of this page done (half-page plan)
  passages?: number; // passages learned in the guided flow, even if the page isn't finished
}

export const INTERVALS = [1, 3, 7, 14, 30, 60];
export const NEAR_COUNT = 5;
export const FAR_CAP = 10;

export const RATING_LABEL: Record<Rating, string> = {
  itqan: 'متقن',
  good: 'جيد',
  weak: 'يحتاج تثبيت',
};

/* ---------- dates (local calendar days) ---------- */

export function dateKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDays(key: string, n: number): string {
  const [y, m, d] = key.split('-').map(Number);
  return dateKey(new Date(y, m - 1, d + n));
}

export function daysBetween(a: string, b: string): number {
  const [y1, m1, d1] = a.split('-').map(Number);
  const [y2, m2, d2] = b.split('-').map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
}

/* ---------- memorization order ---------- */

/**
 * backward: from An-Nas towards Al-Baqarah, surah by surah (pages ascending inside a surah).
 * forward: from Al-Fatihah to An-Nas. custom: forward starting at `startPage`.
 */
export function pageOrder(
  mode: StartMode,
  surahPages: [number, number][], // index 0 = surah 1
  startPage = 1,
): number[] {
  if (mode === 'forward') return range(1, TOTAL_PAGES);
  if (mode === 'custom') {
    const s = clamp(startPage, 1, TOTAL_PAGES);
    return [...range(s, TOTAL_PAGES), ...range(1, s - 1)];
  }
  const seen = new Set<number>();
  const order: number[] = [];
  for (let i = surahPages.length - 1; i >= 0; i--) {
    const [a, b] = surahPages[i];
    for (let p = a; p <= b; p++) {
      if (!seen.has(p)) {
        seen.add(p);
        order.push(p);
      }
    }
  }
  return order;
}

/* ---------- rating ---------- */

export function afterMemorize(rating: Rating, today: string): PageState {
  const strength = rating === 'itqan' ? 1 : 0;
  return {
    strength,
    memorizedAt: today,
    lastReviewed: today,
    nextDue: addDays(today, INTERVALS[strength]),
    reviews: 0,
  };
}

export function afterReview(prev: PageState, rating: Rating, today: string): PageState {
  const strength =
    rating === 'itqan'
      ? Math.min(5, prev.strength + 1)
      : rating === 'weak'
        ? Math.max(0, prev.strength - 1)
        : prev.strength;
  const interval = rating === 'weak' ? 1 : INTERVALS[strength];
  return { ...prev, strength, lastReviewed: today, nextDue: addDays(today, interval), reviews: prev.reviews + 1 };
}

/* ---------- daily plan ---------- */

export interface DailyPlan {
  newPages: number[];
  half: 'first' | 'second' | null;
  near: number[];
  far: number[];
  doneNew: number[];
  doneReview: number[];
}

export function dailyPlan(opts: {
  pages: Record<number, PageState>;
  order: number[];
  dailyNew: number; // 0.5 | 1 | 2 ...
  today: string;
  log?: DayLog;
  prevHalf?: number; // a page whose first half was done on an earlier day
}): DailyPlan {
  const { pages, order, dailyNew, today, log } = opts;
  const doneNew = log?.newPages ?? [];
  const doneReview = log?.reviewed ?? [];

  // new pages
  const remaining = order.filter((p) => !pages[p]);
  let newPages: number[];
  let half: DailyPlan['half'] = null;
  if (dailyNew < 1) {
    // One half per day; second half finishes the page.
    if (doneNew.length || log?.halfPage) newPages = [];
    else {
      newPages = remaining.slice(0, 1);
      half = opts.prevHalf && opts.prevHalf === newPages[0] ? 'second' : 'first';
    }
  } else {
    newPages = remaining.slice(0, Math.max(0, Math.round(dailyNew) - doneNew.length));
  }

  // near review: most recently memorized pages, excluding today's
  const memorized = Object.entries(pages)
    .map(([p, s]) => ({ page: Number(p), ...s }))
    .filter((s) => s.memorizedAt !== today);
  const recent = [...memorized]
    .sort((a, b) => (b.memorizedAt.localeCompare(a.memorizedAt)) || order.indexOf(b.page) - order.indexOf(a.page))
    .slice(0, NEAR_COUNT)
    .map((s) => s.page);
  const near = recent.filter((p) => !doneReview.includes(p) && pages[p].lastReviewed !== today);

  // far review: due pages outside the near set, oldest due first
  const farCap = Math.max(3, Math.min(FAR_CAP, Math.ceil(memorized.length / 7)));
  const reviewedFarToday = doneReview.filter((p) => !recent.includes(p)).length;
  const far = memorized
    .filter((s) => !recent.includes(s.page) && s.nextDue <= today && s.lastReviewed !== today)
    .sort((a, b) => a.nextDue.localeCompare(b.nextDue) || a.strength - b.strength)
    .slice(0, Math.max(0, farCap - reviewedFarToday))
    .map((s) => s.page);

  return { newPages, half, near, far, doneNew, doneReview };
}

/* ---------- streak ---------- */

export const isActive = (d?: DayLog) =>
  !!d && (d.newPages.length > 0 || d.reviewed.length > 0 || !!d.halfPage || !!d.passages);

export interface StreakInfo {
  days: number;
  /** missed days that were forgiven (at most one in any seven) */
  rests: string[];
  /** whole days since the last activity; null when there was never any */
  away: number | null;
}

/**
 * Consecutive active days ending today or yesterday. One missed day a week is a
 * rest day: it isn't counted, but it doesn't put the lantern out either.
 */
export function streakInfo(log: Record<string, DayLog>, today: string): StreakInfo {
  const on = (k: string) => isActive(log[k]);
  const rests: string[] = [];
  let day = on(today) ? today : addDays(today, -1);
  let days = 0;
  for (;;) {
    if (on(day)) {
      days++;
      day = addDays(day, -1);
      continue;
    }
    const before = addDays(day, -1);
    const last = rests.at(-1);
    if (!on(before) || (last && daysBetween(day, last) < 7)) break;
    rests.push(day);
    day = before;
  }
  const lastActive = Object.keys(log).filter((k) => k <= today && on(k)).sort().at(-1);
  return { days, rests, away: lastActive ? daysBetween(lastActive, today) : null };
}

/** The day the last page would be memorized at a steady daily amount. */
export function khatmDay(memorized: number, dailyNew: number, today: string): string {
  return addDays(today, Math.ceil(Math.max(0, TOTAL_PAGES - memorized) / dailyNew));
}

/** Pages memorized before using the app: held, but due for a check spread over the coming days. */
export function importedPages(list: number[], today: string): Record<number, PageState> {
  const at = addDays(today, -30);
  return Object.fromEntries(
    list.map((p, i) => [
      p,
      { strength: 2, memorizedAt: at, lastReviewed: at, nextDue: addDays(today, 1 + Math.floor(i / 5)), reviews: 0 },
    ]),
  );
}

/* ---------- helpers ---------- */

function range(a: number, b: number): number[] {
  return b < a ? [] : Array.from({ length: b - a + 1 }, (_, i) => a + i);
}
function clamp(n: number, lo: number, hi: number) {
  return Math.min(hi, Math.max(lo, n));
}
