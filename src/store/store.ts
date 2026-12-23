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
  replaceAll: (data: Pick<AppState, 'settings' | 'pages' | 'log' | 'pendingHalf' | 'seenStories' | 'readTales'>) => void;
  reset: () => void;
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
  intention: '',
  anchor: '',
};

const emptyDay = (): DayLog => ({ newPages: [], reviewed: [] });

function withDay(log: Record<string, DayLog>, key: string, fn: (d: DayLog) => DayLog) {
  return { ...log, [key]: fn(log[key] ?? emptyDay()) };
}

export const useStore = create<AppState>()(
  persist(
    (set) => ({
      settings: defaultSettings,
      pages: {},
      log: {},
      pendingHalf: null,
      seenStories: [],
      readTales: [],
      guide: null,

      updateSettings: (s) => set((st) => ({ settings: { ...st.settings, ...s } })),

      memorize: (page, rating) =>
        set((st) => {
          const today = dateKey();
          return {
            pages: { ...st.pages, [page]: afterMemorize(rating, today) },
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
            pages: { ...st.pages, [page]: afterReview(prev, rating, today) },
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
          return { pages };
        }),

      markStorySeen: (id) =>
        set((st) => (st.seenStories.includes(id) ? {} : { seenStories: [...st.seenStories, id].slice(-60) })),

      markTaleRead: (id) =>
        set((st) => (st.readTales.includes(id) ? {} : { readTales: [...st.readTales, id] })),

      setGuide: (guide) => set({ guide }),

      logPassage: () =>
        set((st) => ({ log: withDay(st.log, dateKey(), (d) => ({ ...d, passages: (d.passages ?? 0) + 1 })) })),

      importPages: (list) =>
        set((st) => ({ pages: { ...importedPages(list.filter((p) => !st.pages[p]), dateKey()), ...st.pages } })),

      replaceAll: (data) => set({ ...data, settings: { ...defaultSettings, ...data.settings }, guide: null }),

      reset: () =>
        set({
          settings: defaultSettings,
          pages: {},
          log: {},
          pendingHalf: null,
          seenStories: [],
          readTales: [],
          guide: null,
        }),
    }),
    {
      name: 'fusaifisa',
      version: 1,
      partialize: ({ settings, pages, log, pendingHalf, seenStories, readTales, guide }) => ({
        settings,
        pages,
        log,
        pendingHalf,
        seenStories,
        readTales,
        guide,
      }),
      // settings gained fields over time; keep defaults for the ones an older save lacks
      merge: (saved, current) => {
        const s = (saved ?? {}) as Partial<AppState>;
        return { ...current, ...s, settings: { ...current.settings, ...s.settings } };
      },
    },
  ),
);
