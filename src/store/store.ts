import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  afterMemorize,
  afterReview,
  dateKey,
  importedPages,
  type DayLog,
  type PageState,
  type Rating,
  type StartMode,
} from '../lib/scheduler';
import { adopt, type SaveData } from '../lib/sync';
import type { BackupData } from '../lib/backup';

export interface Settings {
  onboarded: boolean;
  name: string;
  startMode: StartMode;
  startPage: number;
  dailyNew: number;
  reciter: string;
  repeat: number;
  theme: 'day' | 'night' | 'auto';
  fontScale: number;
  tafsir: 'mukhtasar' | 'muyassar';
  /** why they memorize, in their own words; shown back when it helps */
  intention: string;
  /** the daily moment they tied the wird to, e.g. «بعد الفجر» */
  anchor: string;
}

/** Where the guided flow stopped, so leaving a page never loses the work. */
export interface GuideState {
  page: number;
  passage: number;
  step: number;
}

export interface AppState {
  settings: Settings;
  pages: Record<number, PageState>;
  log: Record<string, DayLog>;
  pendingHalf: number | null;
  seenStories: string[];
  readTales: string[];
  guide: GuideState | null;

  /* for joining this device with the account */
  settingsAt: number;
  removed: Record<number, number>;
  epoch: number;
  /** the account this device's data belongs to; null until the first sign-in */
  owner: string | null;
  /** pages held when the finish screen next offers to save to an account */
  inviteAt: number;

  updateSettings: (s: Partial<Settings>) => void;
  memorize: (page: number, rating: Rating) => void;
  memorizeHalf: (page: number) => void;
  review: (page: number, rating: Rating) => void;
  unmark: (page: number) => void;
  markStorySeen: (id: string) => void;
  markTaleRead: (id: string) => void;
  setGuide: (g: GuideState | null) => void;
  /** one passage learned: enough to count the day */
  logPassage: () => void;
  /** pages already known before using the app */
  importPages: (pages: number[]) => void;
  /** restore a backup: takes the device's place, or joins the account's save if there is one */
  restore: (data: BackupData) => void;
  /** start over; `everywhere` empties the account and its other devices too */
  reset: (everywhere: boolean) => void;
  applySave: (data: SaveData, owner: string) => void;
  /** keep the data on this device, but no longer tied to an account */
  unlink: () => void;
  snoozeInvite: () => void;
}

export const defaultSettings: Settings = {
  onboarded: false,
  name: '',
  startMode: 'backward',
  startPage: 1,
  dailyNew: 1,
  reciter: 'Husary_Muallim_128kbps',
  repeat: 3,
  theme: 'auto',
  fontScale: 1,
  tafsir: 'mukhtasar',
  intention: '',
  anchor: '',
};

/** Everything a fresh device starts with. */
const blank = () => ({
  settings: defaultSettings,
  pages: {} as Record<number, PageState>,
  log: {} as Record<string, DayLog>,
  pendingHalf: null as number | null,
  seenStories: [] as string[],
  readTales: [] as string[],
  guide: null as GuideState | null,
  settingsAt: 0,
  removed: {} as Record<number, number>,
  epoch: 0,
  owner: null as string | null,
  inviteAt: 1,
});

/** The part of the state that is saved to the account. */
export function saveOf(s: AppState): SaveData {
  const { settings, settingsAt, pages, removed, log, pendingHalf, seenStories, readTales, epoch } = s;
  return { settings, settingsAt, pages, removed, log, pendingHalf, seenStories, readTales, epoch };
}

const emptyDay = (): DayLog => ({ newPages: [], reviewed: [] });

function withDay(log: Record<string, DayLog>, key: string, fn: (d: DayLog) => DayLog) {
  return { ...log, [key]: fn(log[key] ?? emptyDay()) };
}

export const useStore = create<AppState>()(
  persist(
    (set) => ({
      ...blank(),

      updateSettings: (s) => set((st) => ({ settings: { ...st.settings, ...s }, settingsAt: Date.now() })),

      memorize: (page, rating) =>
        set((st) => {
          const today = dateKey();
          return {
            pages: { ...st.pages, [page]: { ...afterMemorize(rating, today), at: Date.now() } },
            log: withDay(st.log, today, (d) => ({
              ...d,
              newPages: d.newPages.includes(page) ? d.newPages : [...d.newPages, page],
            })),
            pendingHalf: st.pendingHalf === page ? null : st.pendingHalf,
            guide: st.guide?.page === page ? null : st.guide,
          };
        }),

      memorizeHalf: (page) =>
        set((st) => ({
          pendingHalf: page,
          log: withDay(st.log, dateKey(), (d) => ({ ...d, halfPage: page })),
        })),

      review: (page, rating) =>
        set((st) => {
          const prev = st.pages[page];
          if (!prev) return {};
          const today = dateKey();
          return {
            pages: { ...st.pages, [page]: { ...afterReview(prev, rating, today), at: Date.now() } },
            log: withDay(st.log, today, (d) => ({
              ...d,
              reviewed: d.reviewed.includes(page) ? d.reviewed : [...d.reviewed, page],
            })),
          };
        }),

      unmark: (page) =>
        set((st) => {
          const pages = { ...st.pages };
          delete pages[page];
          return { pages, removed: { ...st.removed, [page]: Date.now() } };
        }),

      markStorySeen: (id) =>
        set((st) => (st.seenStories.includes(id) ? {} : { seenStories: [...st.seenStories, id].slice(-60) })),

      markTaleRead: (id) =>
        set((st) => (st.readTales.includes(id) ? {} : { readTales: [...st.readTales, id] })),

      setGuide: (guide) => set({ guide }),

      logPassage: () =>
        set((st) => ({ log: withDay(st.log, dateKey(), (d) => ({ ...d, passages: (d.passages ?? 0) + 1 })) })),

      importPages: (list) =>
        set((st) => {
          const fresh = importedPages(list.filter((p) => !st.pages[p]), dateKey());
          // stamped only when it undoes a removal: otherwise what another device knows of the page is better
          for (const p of Object.keys(fresh).map(Number)) if (st.removed[p]) fresh[p].at = Date.now();
          return { pages: { ...fresh, ...st.pages } };
        }),

      restore: (data) =>
        set((st) => {
          const save: SaveData = { ...saveOf(st), ...data, settings: { ...defaultSettings, ...data.settings }, removed: {} };
          if (!st.owner) return { ...save, guide: null };
          const now = Date.now();
          // a page in the backup comes back even if it was taken out since
          save.pages = Object.fromEntries(Object.entries(save.pages).map(([p, s]) => [p, st.removed[Number(p)] ? { ...s, at: now } : s]));
          return { ...adopt(save, saveOf(st)), guide: null };
        }),

      reset: (everywhere) =>
        set((st) =>
          everywhere
            ? { ...blank(), settingsAt: Date.now(), epoch: Math.max(Date.now(), st.epoch + 1), owner: st.owner, inviteAt: st.inviteAt }
            : blank(),
        ),

      applySave: (data, owner) =>
        set((st) => ({
          ...data,
          settings: { ...defaultSettings, ...data.settings },
          guide: st.guide && !data.pages[st.guide.page] ? st.guide : null,
          owner,
        })),

      unlink: () => set({ owner: null, epoch: 0, removed: {} }),

      snoozeInvite: () => set((st) => ({ inviteAt: Object.keys(st.pages).length + 10 })),
    }),
    {
      name: 'fusaifisa',
      version: 1,
      partialize: (s) => ({ ...saveOf(s), guide: s.guide, owner: s.owner, inviteAt: s.inviteAt }),
      // settings gained fields over time; keep defaults for the ones an older save lacks
      merge: (saved, current) => {
        const s = (saved ?? {}) as Partial<AppState>;
        return { ...current, ...s, settings: { ...current.settings, ...s.settings } };
      },
    },
  ),
);

// another tab changed the save: follow it, so an old tab never writes stale progress back
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === 'fusaifisa' && e.newValue) void useStore.persist.rehydrate();
  });
}
