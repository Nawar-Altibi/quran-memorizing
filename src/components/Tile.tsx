import { memo } from 'react';

/** Eight-point star (khatam) outline, 16 vertices, centered in a 100×100 box. */
export const STAR_POINTS = (() => {
  const outer = 50;
  const inner = (outer / Math.SQRT2) / Math.cos(Math.PI / 8);
  const pts: string[] = [];
  for (let i = 0; i < 16; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i * Math.PI) / 8 - Math.PI / 2;
    pts.push(`${(r * Math.cos(a)).toFixed(2)},${(r * Math.sin(a)).toFixed(2)}`);
  }
  return pts.join(' ');
})();

export type TileState = { strength: number; due: boolean } | null;

export const Tile = memo(function Tile({
  state,
  current,
  size = '100%',
}: {
  state: TileState;
  current?: boolean;
  size?: number | string;
}) {
  const fill = state ? `var(--s${state.strength})` : 'var(--tile-empty)';
  return (
    <svg viewBox="-52 -52 104 104" width={size} height={size} aria-hidden="true" className="tile-svg">
      <polygon
        points={STAR_POINTS}
        fill={fill}
        stroke={current ? 'var(--saffron)' : 'none'}
        strokeWidth={current ? 5 : 0}
        strokeDasharray={current ? '7 5' : undefined}
      />
      {state && state.strength >= 5 && <circle r="11" fill="var(--saffron)" />}
      {state?.due && <circle r="8" fill="var(--plaster)" stroke="var(--rose)" strokeWidth="5" />}
    </svg>
  );
});
