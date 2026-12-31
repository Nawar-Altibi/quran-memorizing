import { useCallback, useEffect, useRef, useState } from 'react';
import { audioPath, type Ayah } from './quran';
import { HOSTS, Steady, type Sound } from './steady';

/**
 * Puts ayahs in the service worker's cache one after the other, to be heard without a pause and again offline.
 * A player only asks for ranges of a file, and those are never kept, so the whole file is asked for here.
 */
async function keep(paths: string[]) {
  for (const path of paths) {
    if (coming.has(path)) continue;
    coming.add(path);
    const signal = AbortSignal.timeout?.(60_000);
    await fetch(`${HOSTS[Steady.host]}/${path}`, { signal }).then((r) => r.blob()).catch(() => {});
    coming.delete(path);
  }
}
const coming = new Set<string>();

export interface Recitation {
  index: number | null; // ayah index on the page being recited
  playing: boolean; // it is meant to be heard, though it may still be on its way
  loading: boolean;
  note: string | null; // why nothing is heard
  round: number; // 1-based repetition of the current ayah
  playFrom: (i: number) => void;
  toggle: () => void;
  stop: () => void;
}

const NOTES: Partial<Record<Sound, () => string>> = {
  trying: () => (navigator.onLine ? 'الاتصال ضعيف، نحاول إكمال التلاوة…' : 'لا يوجد اتصال بالإنترنت، ننتظر عودته…'),
  lost: () => 'انقطعت التلاوة. اضغط زر التشغيل لنكمل من حيث توقفت.',
};

/**
 * Plays page ayahs one by one, repeating each `repeat` times.
 * With `loop`, the whole page starts again after the last ayah.
 */
export function useRecitation(ayahs: Ayah[], reciter: string, repeat: number, loop: boolean): Recitation {
  const audio = useRef<Steady | null>(null);
  const [index, setIndex] = useState<number | null>(null);
  const [sound, setSound] = useState<Sound>('paused');
  const [round, setRound] = useState(1);
  const st = useRef({ index: null as number | null, round: 1, sound: 'paused' as Sound, repeat, loop, ayahs, reciter });
  st.current.repeat = repeat;
  st.current.loop = loop;
  st.current.ayahs = ayahs;
  st.current.reciter = reciter;

  const at = useCallback((i: number | null, r = 1) => {
    st.current.index = i;
    st.current.round = r;
    setIndex(i);
    setRound(r);
  }, []);

  const stop = useCallback(() => {
    audio.current?.stop();
    at(null);
  }, [at]);

  const load = useCallback(
    (i: number) => {
      const a = st.current.ayahs[i];
      at(i);
      audio.current!.play(audioPath(st.current.reciter, a.surah, a.ayah));
    },
    [at],
  );

  useEffect(() => {
    const el = new Audio();
    el.preload = 'auto';
    el.crossOrigin = 'anonymous'; // or what the cache holds cannot be played
    void globalThis.caches?.delete('recitation'); // the first cache, whose files could not be played again
    const steady = new Steady(el, {
      onState: (s) => {
        st.current.sound = s;
        setSound(s);
      },
      onEnded: () => {
        const { index: i, round: r, repeat: rep, loop: lp, ayahs: list } = st.current;
        if (i === null) return;
        if (r < rep) {
          at(i, r + 1);
          return steady.again();
        }
        if (i + 1 < list.length) return load(i + 1);
        if (lp) return load(0);
        stop();
      },
    });
    audio.current = steady;
    // once the ayah will play to its end, the connection is free for the next two
    let kept = '';
    const onEnough = () => {
      const { index: i, ayahs: list, reciter: who } = st.current;
      if (i === null || kept === el.src) return;
      kept = el.src;
      void keep([list[i + 1], list[i + 2], list[i]].filter(Boolean).map((a) => audioPath(who, a.surah, a.ayah)));
    };
    el.addEventListener('canplaythrough', onEnough);
    return () => {
      el.removeEventListener('canplaythrough', onEnough);
      steady.dispose();
    };
  }, [at, load, stop]);

  // stop when the page or reciter changes
  useEffect(() => stop(), [ayahs, reciter, stop]);

  const toggle = useCallback(() => {
    if (st.current.index === null) return load(0);
    if (st.current.sound === 'paused' || st.current.sound === 'lost') audio.current!.resume();
    else audio.current!.pause();
  }, [load]);

  return {
    index,
    playing: sound !== 'paused' && sound !== 'lost',
    loading: sound === 'waiting' || sound === 'trying',
    note: NOTES[sound]?.() ?? null,
    round,
    playFrom: load,
    toggle,
    stop,
  };
}
