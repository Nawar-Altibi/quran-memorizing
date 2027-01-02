import type { CSSProperties } from 'react';
import { ar } from '../lib/quran';
import { Star } from './Tile';

/** A number on the app's own star. `colour` is one of the tile colours; the deep ones carry light ink. */
export function StarNum({ n, colour }: { n: number; colour?: string }) {
  return (
    <span className={`star-num ${colour && /s[2-5]/.test(colour) ? 'is-dark' : ''}`} style={colour ? ({ '--star': `var(--${colour})` } as CSSProperties) : undefined}>
      <Star />
      <span>{ar(n)}</span>
    </span>
  );
}
