import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  afterMemorize,
  afterReview,
  dateKey,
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
}

export interface AppState {
  settings: Settings;
  pages: Record<number, PageState>;
  log: Record<string, DayLog>;
  pendingHalf: number | null;
  seenStories: string[];
  /** last page that triggered the glaze animation on the mosaic */
  lastGlazed: number | null;

  updateSettings: (s: Partial<Settings>) => void;
  memorize: (page: number, rating: Rating) => void;
  memorizeHalf: (page: number) => void;
  review: (page: number, rating: Rating) => void;
  unmark: (page: number) => void;
  markStorySeen: (id: string) => void;
  clearGlaze: () => void;
  replaceAll: (data: Pick<AppState, 'settings' | 'pages' | 'log' | 'pendingHalf' | 'seenStories'>) => void;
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
      lastGlazed: null,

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
            lastGlazed: page,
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

      clearGlaze: () => set({ lastGlazed: null }),

      replaceAll: (data) => set({ ...data, lastGlazed: null }),

      reset: () =>
        set({ settings: defaultSettings, pages: {}, log: {}, pendingHalf: null, seenStories: [], lastGlazed: null }),
    }),
    {
      name: 'fusaifisa',
      version: 1,
      partialize: ({ settings, pages, log, pendingHalf, seenStories }) => ({
        settings,
        pages,
        log,
        pendingHalf,
        seenStories,
      }),
    },
  ),
);
