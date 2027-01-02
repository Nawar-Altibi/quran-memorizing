import type { ComponentProps } from 'react';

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

/** The star on its own. `colour` is the name of a colour token. */
export function Star({ colour, size, ...rest }: ComponentProps<'svg'> & { colour?: string; size?: number }) {
  return (
    <svg viewBox="-50 -50 100 100" width={size} height={size} aria-hidden="true" style={colour ? { fill: `var(--${colour})` } : undefined} {...rest}>
      <polygon points={STAR_POINTS} />
    </svg>
  );
}
