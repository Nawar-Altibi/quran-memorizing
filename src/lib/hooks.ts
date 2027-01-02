import { useEffect, useLayoutEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { create } from 'zustand';
import { juzPages, loadQuran, type Quran } from './quran';
import { dailyPlan, dateKey, pageOrder, streakInfo } from './scheduler';
import { skyAt, toneOf, type Period, type Tone } from './sky';
import { useStore } from '../store/store';
import { barsOver } from './native';

export function useQuran() {
  const [state, set] = useState<{ quran: Quran | null; error: string | null }>({
    quran: null,
    error: null,
  });
  useEffect(() => {
    let alive = true;
    loadQuran().then(
      (quran) => alive && set({ quran, error: null }),
      (e: Error) => alive && set({ quran: null, error: e.message }),
    );
    return () => {
      alive = false;
    };
  }, []);
  return state;
}

/** Re-renders when the calendar day changes (app left open overnight). */
export function useToday() {
  const [today, setToday] = useState(dateKey);
  useEffect(() => {
    const id = setInterval(() => setToday(dateKey()), 60_000);
    return () => clearInterval(id);
  }, []);
  return today;
}

export function useOrder(quran: Quran | null) {
  const { startMode, startPage } = useStore((s) => s.settings);
  return useMemo(
    () => (quran ? pageOrder(startMode, quran.surahs.map((s) => s.pages), startPage) : []),
    [quran, startMode, startPage],
  );
}

export function usePlan(quran: Quran | null) {
  const today = useToday();
  const order = useOrder(quran);
  const pages = useStore((s) => s.pages);
  const log = useStore((s) => s.log);
  const dailyNew = useStore((s) => s.settings.dailyNew);
  const pendingHalf = useStore((s) => s.pendingHalf);
  return useMemo(() => {
    const plan = dailyPlan({
      pages,
      order,
      dailyNew,
      today,
      log: log[today],
      prevHalf: pendingHalf ?? undefined,
    });
    return { plan, today, streak: streakInfo(log, today), order };
  }, [pages, order, dailyNew, today, log, pendingHalf]);
}

/** A juz as a wall: its pages in the order they're memorized, so it fills from the floor up. */
export function useJuzTiles(juz: number, order: number[]) {
  const pages = useStore((s) => s.pages);
  return useMemo(() => {
    const rank = new Map(order.map((p, i) => [p, i]));
    return juzPages(juz)
      .sort((a, b) => (rank.get(a) ?? a) - (rank.get(b) ?? b))
      .map((page) => ({ page, state: pages[page] }));
  }, [juz, order, pages]);
}

/** Every juz in the order it is memorized, with how much of it is held. */
export function useRiwaq() {
  const pages = useStore((s) => s.pages);
  const startMode = useStore((s) => s.settings.startMode);
  return useMemo(() => {
    const list = Array.from({ length: 30 }, (_, i) => {
      const all = juzPages(i + 1);
      return { juz: i + 1, fill: all.filter((p) => pages[p]).length / all.length };
    });
    return startMode === 'backward' ? list.reverse() : list;
  }, [pages, startMode]);
}

/* ---------- the theme, the hour's sky, and the phone's status bar over them ---------- */

export const isNight = () => document.documentElement.dataset.theme === 'night';
const useTone = create<Tone>(() => skyAt(new Date(), typeof document !== 'undefined' && isNight()));
export const useSkyTone = () => useTone();

function paint() {
  const root = document.documentElement;
  const tone = skyAt(new Date(), isNight());
  for (const k of ['top', 'mid', 'low', 'far', 'near'] as const) root.style.setProperty(`--sky-${k}`, tone[k]);
  useTone.setState(tone);
  paintBar();
}

/** What is at the very top of a screen: the plaster beside the arch, the band over a page, or the sky of an hour. */
type Top = 'wall' | 'band' | 'plaster' | Period;
let over: Top | null = null;

/** The status bar continues whatever is under it. */
function paintBar() {
  const root = document.documentElement;
  const read = (name: string) => getComputedStyle(root).getPropertyValue(name).trim();
  const colour = !over ? useTone.getState().top : over === 'wall' || over === 'band' || over === 'plaster' ? read(`--${over}`) : toneOf(over, isNight()).top;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', colour);
  barsOver(colour, read('--plaster'));
}

export function useTop(top: Top) {
  useLayoutEffect(() => {
    over = top;
    paintBar();
    return () => {
      over = null;
      paintBar();
    };
  }, [top]);
}

export function useThemeEffect() {
  const theme = useStore((s) => s.settings.theme);
  useLayoutEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      document.documentElement.dataset.theme = theme === 'night' || (theme === 'auto' && mq.matches) ? 'night' : 'day';
      paint();
    };
    apply();
    mq.addEventListener('change', apply);
    const id = setInterval(paint, 60_000);
    const back = () => document.visibilityState === 'visible' && paint();
    document.addEventListener('visibilitychange', back);
    return () => {
      mq.removeEventListener('change', apply);
      clearInterval(id);
      document.removeEventListener('visibilitychange', back);
    };
  }, [theme]);
}

export function useMedia(query: string) {
  return useSyncExternalStore(
    (on) => {
      const mq = window.matchMedia(query);
      mq.addEventListener('change', on);
      return () => mq.removeEventListener('change', on);
    },
    () => window.matchMedia(query).matches,
  );
}

/** Wide and tall enough for the rail, and for two things side by side. The same query opens the wide part of every style file. */
export const RAIL = '(min-width: 800px) and (min-height: 560px)';
export const useRail = () => useMedia(RAIL);

/** True while the reader moves down the page: bars step aside, and come back on the way up or at either end. */
export function useQuietScroll() {
  const [quiet, setQuiet] = useState(false);
  useEffect(() => {
    let from = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      const left = document.documentElement.scrollHeight - window.innerHeight - y;
      if (y < 60 || left < 90) {
        setQuiet(false);
        from = y;
      } else if (y > from + 18) {
        setQuiet(true);
        from = y;
      } else if (y < from - 10) {
        setQuiet(false);
        from = y;
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  return quiet;
}

/** A short tick in the hand on phones that have one, or a few in a row. */
export const buzz = (ms: number | number[] = 8) => {
  if (matchMedia('(pointer: coarse)').matches) navigator.vibrate?.(ms);
};

export function hijriToday() {
  return hijri(new Date(), { day: 'numeric', month: 'long', year: 'numeric' });
}

function hijri(d: Date, opts: Intl.DateTimeFormatOptions) {
  try {
    return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', opts).format(d);
  } catch {
    return '';
  }
}

/** «رجب ١٤٥٠ هـ» for a date key. */
export function hijriMonth(key: string) {
  return hijri(dayOf(key), { month: 'long', year: 'numeric' });
}

const dayOf = (key: string) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
};

/** «١٥ رجب» */
export const hijriDayMonth = (key: string) => hijri(dayOf(key), { day: 'numeric', month: 'long' });

/** «رجب», to stand over the weeks of the calendar. */
export const hijriMonthName = (key: string) => hijri(dayOf(key), { month: 'long' });

/** «الثلاثاء ١٣ رجب» */
export const dayName = (key: string) =>
  `${new Intl.DateTimeFormat('ar', { weekday: 'long' }).format(dayOf(key))} ${hijri(dayOf(key), { day: 'numeric', month: 'long' })}`;

export function weekdayToday() {
  return new Intl.DateTimeFormat('ar', { weekday: 'long' }).format(new Date());
}
