import { forwardRef, useImperativeHandle, useLayoutEffect, useRef, type RefObject } from 'react';
import { BOUNCE, play, sparks, still } from '../lib/motion';
import { STAR_POINTS } from './Tile';
import './earned-star.css';

interface Props {
  /** what it stands in and throws its sparks over */
  room: RefObject<HTMLElement | null>;
  /** its middle and its size, on the screen */
  x: number;
  y: number;
  size: number;
  colour: string;
  /** everything a little wider and slower */
  wide?: boolean;
}

export interface EarnedStarHandle {
  /** down to its own place in the wall; `land` is called once, when it is there */
  fly: (x: number, y: number, size: number, land: () => void) => void;
}

/** A page just finished: its star turns into the sky of the arch and waits to be set in the wall. */
export const EarnedStar = forwardRef<EarnedStarHandle, Props>(function EarnedStar({ room, x, y, size, colour, wide }, ref) {
  const el = useRef<HTMLDivElement>(null);
  const flying = useRef(false);

  useLayoutEffect(() => {
    play(el.current, [{ transform: 'scale(.1) rotate(-220deg)', opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: 'none', opacity: 1 }], 1100, BOUNCE);
    const id = setTimeout(() => sparks(room.current, x, y, wide ? 20 : 18, ['#ffd98a', 'var(--s0)', '#fff'], size * 1.04, wide ? 17 : 15), 420);
    return () => clearTimeout(id);
    // once, when it is earned
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useImperativeHandle(ref, () => ({
    fly(tx, ty, end, land) {
      if (flying.current || !el.current) return;
      flying.current = true;
      if (still()) return land();
      const lift = wide ? [-14, -40] : [-10, -34];
      el.current.animate(
        [
          { transform: 'none', easing: 'cubic-bezier(.5,0,.7,.4)' },
          { transform: `translate(${lift[0]}px, ${lift[1]}px) scale(1.12) rotate(-20deg)`, offset: 0.28, easing: 'cubic-bezier(.45,.05,.3,1)' },
          { transform: `translate(${tx - x}px, ${ty - y}px) scale(${end / size}) rotate(360deg)` },
        ],
        { duration: wide ? 1050 : 980, fill: 'forwards' },
      ).onfinish = () => {
        sparks(room.current, tx, ty, wide ? 16 : 14, ['#ffd98a', 'var(--s1)'], end * 1.3, wide ? 15 : 13);
        land();
      };
    },
  }));

  return (
    <div ref={el} className="earned" style={{ left: x - size / 2, top: y - size / 2, width: size, height: size }} aria-hidden="true">
      <svg viewBox="-50 -50 100 100">
        <polygon points={STAR_POINTS} style={{ fill: `var(--${colour})` }} />
        <polygon points={STAR_POINTS} transform="scale(.65)" className="earned__line" />
      </svg>
    </div>
  );
});

/** It settles among the others. */
export const settle = (tile: Element | null | undefined) => play(tile, [{ transform: 'scale(1.25)' }, { transform: 'none' }], 620, BOUNCE);
