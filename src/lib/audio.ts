import { useCallback, useEffect, useRef, useState } from 'react';
import { audioUrl, type Ayah } from './quran';

export interface Recitation {
  index: number | null; // ayah index on the page being recited
  playing: boolean;
  loading: boolean;
  error: string | null;
  round: number; // 1-based repetition of the current ayah
  playFrom: (i: number) => void;
  toggle: () => void;
  stop: () => void;
}

/**
 * Plays page ayahs one by one, repeating each `repeat` times.
 * With `loop`, the whole page starts again after the last ayah.
 */
export function useRecitation(ayahs: Ayah[], reciter: string, repeat: number, loop: boolean): Recitation {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [index, setIndex] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [round, setRound] = useState(1);
  const st = useRef({ index: null as number | null, round: 1, repeat, loop, ayahs, reciter });
  st.current.repeat = repeat;
  st.current.loop = loop;
  st.current.ayahs = ayahs;
  st.current.reciter = reciter;

  const load = useCallback((i: number, r: number) => {
    const a = st.current.ayahs[i];
    const el = audio.current!;
    st.current.index = i;
    st.current.round = r;
    setIndex(i);
    setRound(r);
    setError(null);
    setLoading(true);
    el.src = audioUrl(st.current.reciter, a.surah, a.ayah);
    el.play().catch(() => {
      /* handled by the error event */
    });
    const next = st.current.ayahs[i + 1];
    if (next) new Audio(audioUrl(st.current.reciter, next.surah, next.ayah)).preload = 'auto';
  }, []);

  useEffect(() => {
    const el = new Audio();
    el.preload = 'auto';
    audio.current = el;
    const onPlaying = () => {
      setPlaying(true);
      setLoading(false);
    };
    const onPause = () => setPlaying(false);
    const onError = () => {
      setLoading(false);
      setPlaying(false);
      setError(navigator.onLine ? 'تعذّر تشغيل التلاوة. جرّب قارئًا آخر من الإعدادات.' : 'التلاوة تحتاج اتصالًا بالإنترنت لأول مرة.');
    };
    const onEnded = () => {
      const { index: i, round: r, repeat: rep, loop: lp, ayahs: list } = st.current;
      if (i === null) return;
      if (r < rep) return load(i, r + 1);
      if (i + 1 < list.length) return load(i + 1, 1);
      if (lp) return load(0, 1);
      st.current.index = null;
      setIndex(null);
      setPlaying(false);
    };
    el.addEventListener('playing', onPlaying);
    el.addEventListener('pause', onPause);
    el.addEventListener('error', onError);
    el.addEventListener('ended', onEnded);
    return () => {
      el.pause();
      el.removeAttribute('src');
      el.removeEventListener('playing', onPlaying);
      el.removeEventListener('pause', onPause);
      el.removeEventListener('error', onError);
      el.removeEventListener('ended', onEnded);
    };
  }, [load]);

  // stop when the page or reciter changes
  useEffect(() => {
    audio.current?.pause();
    st.current.index = null;
    setIndex(null);
  }, [ayahs, reciter]);

  const playFrom = useCallback((i: number) => load(i, 1), [load]);
  const toggle = useCallback(() => {
    const el = audio.current!;
    if (st.current.index === null) return load(0, 1);
    if (el.paused) el.play().catch(() => {});
    else el.pause();
  }, [load]);
  const stop = useCallback(() => {
    audio.current?.pause();
    st.current.index = null;
    setIndex(null);
  }, []);

  return { index, playing, loading, error, round, playFrom, toggle, stop };
}
