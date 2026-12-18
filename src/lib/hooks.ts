import { useEffect, useMemo, useState } from 'react';
import { loadQuran, type Quran } from './quran';
import { dailyPlan, dateKey, pageOrder, streak } from './scheduler';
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
    return { plan, today, streak: streak(log, today), order };
  }, [pages, order, dailyNew, today, log, pendingHalf]);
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
  try {
    return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date());
  } catch {
    return '';
  }
}

export function weekdayToday() {
  return new Intl.DateTimeFormat('ar', { weekday: 'long' }).format(new Date());
}
