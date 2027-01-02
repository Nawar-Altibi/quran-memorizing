import { useCallback, useEffect, useRef, useState } from 'react';
import { hosts, HOSTS } from './files';
import { Joined, type Piece } from './joined';
import { after, type Turn } from './order';
import { audioPath, type Ayah } from './quran';
import { Steady, type Sound } from './steady';

/**
 * Puts ayahs in the service worker's cache one after the other, to be heard without a pause and again offline.
 * Steady only asks for ranges of a file, and those are never kept, so the whole file is asked for here.
 */
async function keep(paths: string[]) {
  for (const path of paths) {
    if (coming.has(path)) continue;
    coming.add(path);
    const signal = AbortSignal.timeout?.(60_000);
    await fetch(`${HOSTS[hosts.best]}/${path}`, { signal }).then((r) => r.blob()).catch(() => {});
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

/** What plays the ayahs: Joined where the browser can, otherwise one file after the other, with a short hole between. */
interface Voice {
  play(p: Piece): void;
  resume(): void;
  pause(): void;
  stop(): void;
  dispose(): void;
  replan?(): void;
}

/**
 * Plays page ayahs in order, repeating each `repeat` times.
 * With `loop`, the whole page starts again after the last ayah.
 */
export function useRecitation(ayahs: Ayah[], reciter: string, repeat: number, loop: boolean): Recitation {
  const voice = useRef<Voice | null>(null);
  const [index, setIndex] = useState<number | null>(null);
  const [sound, setSound] = useState<Sound>('paused');
  const [round, setRound] = useState(1);
  const [early, setEarly] = useState(false); // play was pressed before the page's ayahs arrived
  const st = useRef({ index: null as number | null, sound: 'paused' as Sound, early, repeat, loop, ayahs, reciter });
  st.current.early = early;
  st.current.repeat = repeat;
  st.current.loop = loop;
  st.current.ayahs = ayahs;
  st.current.reciter = reciter;

  const at = useCallback((t: Turn | null) => {
    st.current.index = t?.i ?? null;
    setIndex(t?.i ?? null);
    setRound(t?.round ?? 1);
  }, []);

  const stop = useCallback(() => {
    voice.current?.stop();
    setEarly(false);
    at(null);
  }, [at]);

  const playFrom = useCallback((i: number) => voice.current!.play(pieceOf(st.current, { i, round: 1 })), []);

  useEffect(() => {
    const el = new Audio();
    el.preload = 'auto';
    el.crossOrigin = 'anonymous'; // or what the cache holds cannot be played
    void globalThis.caches?.delete('recitation'); // the first cache, whose files could not be played again
    const on = {
      onState: (s: Sound) => {
        st.current.sound = s;
        setSound(s);
      },
      onPiece: at,
      onEnded: stop,
      after: (p: Piece) => {
        const next = after(p, { count: st.current.ayahs.length, repeat: st.current.repeat, loop: st.current.loop });
        return next && pieceOf(st.current, next);
      },
    };
    const single = () => oneByOne(el, { ...on, upcoming: (p) => st.current.ayahs.slice(p.i + 1, p.i + 3).map((_, k) => pieceOf(st.current, { i: p.i + 1 + k, round: 1 }).path) });
    voice.current = Joined.can()
      ? new Joined(el, {
          ...on,
          onUnable: (p) => {
            voice.current?.dispose();
            voice.current = single();
            voice.current.play(p);
          },
        })
      : single();
    return () => {
      voice.current?.dispose();
      voice.current = null;
    };
  }, [at, stop]);

  // stop when the page or reciter changes, and start if the page was only being waited for
  useEffect(() => {
    const waited = st.current.early && ayahs.length > 0;
    stop();
    if (waited) playFrom(0);
  }, [ayahs, reciter, stop, playFrom]);

  useEffect(() => voice.current?.replan?.(), [repeat, loop]);

  const toggle = useCallback(() => {
    if (!st.current.ayahs.length) return setEarly((was) => !was);
    if (st.current.index === null) return playFrom(0);
    if (st.current.sound === 'paused' || st.current.sound === 'lost') voice.current!.resume();
    else voice.current!.pause();
  }, [playFrom]);

  return {
    index,
    playing: early || (sound !== 'paused' && sound !== 'lost'),
    loading: early || sound === 'waiting' || sound === 'trying',
    note: NOTES[sound]?.() ?? null,
    round,
    playFrom,
    toggle,
    stop,
  };
}

function pieceOf({ ayahs, reciter }: { ayahs: Ayah[]; reciter: string }, { i, round }: Turn): Piece {
  return { i, round, path: audioPath(reciter, ayahs[i].surah, ayahs[i].ayah) };
}

/** Opens one file after the other. */
function oneByOne(
  el: HTMLAudioElement,
  on: {
    onState: (s: Sound) => void;
    onPiece: (p: Piece) => void;
    onEnded: () => void;
    after: (p: Piece) => Piece | null;
    upcoming: (p: Piece) => string[];
  },
): Voice {
  let now: Piece | null = null;
  const steady = new Steady(el, {
    onState: on.onState,
    onEnded: () => {
      const next = now && on.after(now);
      if (!next) return on.onEnded();
      const same = next.path === now!.path;
      on.onPiece((now = next));
      if (same) steady.again();
      else steady.play(next.path);
    },
  });
  // once the ayah will play to its end, the connection is free for the next two
  let kept = '';
  const onEnough = () => {
    if (!now || kept === now.path) return;
    kept = now.path;
    void keep([...on.upcoming(now), now.path]);
  };
  el.addEventListener('canplaythrough', onEnough);
  return {
    play: (p) => {
      on.onPiece((now = p));
      steady.play(p.path);
    },
    resume: () => steady.resume(),
    pause: () => steady.pause(),
    stop: () => steady.stop(),
    dispose: () => {
      el.removeEventListener('canplaythrough', onEnough);
      steady.dispose();
    },
  };
}
