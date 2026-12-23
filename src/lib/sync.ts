import type { DayLog, PageState } from './scheduler';
import type { Settings } from '../store/store';

/** What travels between a person's devices. The guided-flow position stays on the device. */
export interface SaveData {
  settings: Settings;
  settingsAt: number; // ms, last change to the settings
  pages: Record<number, PageState>;
  removed: Record<number, number>; // page → ms it was taken out
  log: Record<string, DayLog>;
  pendingHalf: number | null;
  seenStories: string[];
  readTales: string[];
  /** ms of the last deliberate start-over or restore; the later one replaces everything */
  epoch: number;
}

/** When a page last changed. Saves from before `at` existed only know the day. */
const changedAt = (p?: PageState) => (p ? (p.at ?? (Date.parse(p.lastReviewed) || 0)) : -1);

const union = <T,>(a: T[], b: T[]) => [...new Set([...a, ...b])];

function newerPage(a?: PageState, b?: PageState) {
  const d = changedAt(a) - changedAt(b) || (a?.reviews ?? 0) - (b?.reviews ?? 0) || (a?.strength ?? 0) - (b?.strength ?? 0);
  return d >= 0 ? a : b;
}

function mergeDay(a?: DayLog, b?: DayLog): DayLog {
  if (!a || !b) return (a ?? b)!;
  const half = a.halfPage ?? b.halfPage;
  const passages = Math.max(a.passages ?? 0, b.passages ?? 0);
  return {
    newPages: union(a.newPages, b.newPages),
    reviewed: union(a.reviewed, b.reviewed),
    ...(half ? { halfPage: half } : {}),
    ...(passages ? { passages } : {}),
  };
}

/**
 * Joins two saves without losing work from either: a page keeps its latest
 * state, a day keeps everything done in it, and only a page taken out later
 * than it was last touched stays out.
 */
export function merge(a: SaveData, b: SaveData): SaveData {
  if (a.epoch !== b.epoch) return a.epoch > b.epoch ? a : b;

  const removed: SaveData['removed'] = {};
  for (const p of union(Object.keys(a.removed), Object.keys(b.removed)).map(Number)) {
    removed[p] = Math.max(a.removed[p] ?? 0, b.removed[p] ?? 0);
  }
  const pages: SaveData['pages'] = {};
  for (const p of union(Object.keys(a.pages), Object.keys(b.pages)).map(Number)) {
    const page = newerPage(a.pages[p], b.pages[p])!;
    if (changedAt(page) >= (removed[p] ?? 0)) {
      pages[p] = page;
      delete removed[p];
    }
  }
  const log: SaveData['log'] = {};
  for (const day of union(Object.keys(a.log), Object.keys(b.log)).sort()) log[day] = mergeDay(a.log[day], b.log[day]);

  const latest = a.settingsAt >= b.settingsAt ? a : b;
  const half = latest.pendingHalf ?? a.pendingHalf ?? b.pendingHalf;
  return {
    settings: latest.settings,
    settingsAt: latest.settingsAt,
    pages,
    removed,
    log,
    pendingHalf: half !== null && pages[half] ? null : half,
    seenStories: union(a.seenStories, b.seenStories).sort().slice(-60), // ids start with the day
    readTales: union(a.readTales, b.readTales),
    epoch: a.epoch,
  };
}

/**
 * The first meeting of a device and an account. Nothing here was ever deleted
 * from the account's point of view, so both sides are kept, and the settings
 * the person already had in the account win over a fresh set-up.
 */
export function adopt(device: SaveData, account: SaveData): SaveData {
  const known = account.settings.onboarded;
  return merge(
    { ...device, epoch: account.epoch, removed: {}, settingsAt: known ? -1 : Math.max(device.settingsAt, account.settingsAt + 1) },
    account,
  );
}

/** Same content, whatever order it was written in. */
export function same(a: SaveData, b: SaveData): boolean {
  return canon(a) === canon(b);
}

function canon(v: unknown): string {
  return JSON.stringify(v, (key, x) => {
    if (Array.isArray(x)) return key === 'seenStories' || key === 'readTales' || key === 'newPages' || key === 'reviewed' ? [...x].sort() : x;
    if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).sort(([k], [l]) => (k < l ? -1 : 1)));
    return x;
  });
}

/** Reads a save back, refusing anything that isn't one. */
export function decode(text: string): SaveData {
  const d = JSON.parse(text) as Partial<SaveData>;
  if (!d || typeof d.settings !== 'object' || typeof d.pages !== 'object' || typeof d.log !== 'object') {
    throw new Error('unreadable save');
  }
  return {
    settings: d.settings as Settings,
    settingsAt: d.settingsAt ?? 0,
    pages: d.pages as SaveData['pages'],
    removed: d.removed ?? {},
    log: d.log as SaveData['log'],
    pendingHalf: d.pendingHalf ?? null,
    seenStories: d.seenStories ?? [],
    readTales: d.readTales ?? [],
    epoch: d.epoch ?? 0,
  };
}
