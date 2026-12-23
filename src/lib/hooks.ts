import { useEffect, useMemo, useState } from 'react';
import { juzPages, loadQuran, type Quran } from './quran';
import { dailyPlan, dateKey, pageOrder, streakInfo } from './scheduler';
import { useStore } from '../store/store';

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

export function useThemeEffect() {
  const theme = useStore((s) => s.settings.theme);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const night = theme === 'night' || (theme === 'auto' && mq.matches);
      document.documentElement.dataset.theme = night ? 'night' : 'day';
      document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute('content', night ? '#0F1A2E' : '#0E5E5A');
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [theme]);
}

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
  const [y, m, d] = key.split('-').map(Number);
  return hijri(new Date(y, m - 1, d), { month: 'long', year: 'numeric' });
}

export function weekdayToday() {
  return new Intl.DateTimeFormat('ar', { weekday: 'long' }).format(new Date());
}
