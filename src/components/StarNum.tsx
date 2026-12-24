import { ar } from '../lib/quran';
import { STAR_POINTS } from './Tile';

/** A number on the app's own star. */
export function StarNum({ n, on }: { n: number; on?: boolean }) {
  return (
    <span className={`star-num ${on ? 'is-on' : ''}`}>
      <svg viewBox="-52 -52 104 104" aria-hidden="true">
        <polygon points={STAR_POINTS} />
      </svg>
      <span>{ar(n)}</span>
    </span>
  );
}
