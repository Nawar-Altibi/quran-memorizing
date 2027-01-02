import type { CSSProperties } from 'react';
import type { Period } from '../../lib/sky';
import type { Tale } from '../../content/tales';
import { Stars } from '../../components/Sky';
import { GOLD, MOTIFS } from './motifs';

/** Deeper than the home sky: white text stands in front of it and has to stay readable. */
const DEEP: Record<Period, { sky: [string, string, string]; far: string; near: string; night: boolean }> = {
  fajr: { sky: ['#141f4c', '#4f4d86', '#f2b79c'], far: '#6a5b8c', near: '#231f47', night: true },
  duha: { sky: ['#0f4763', '#23708f', '#d6ebe2'], far: '#6fa9b4', near: '#1f5c70', night: false },
  zuhr: { sky: ['#0d3f63', '#1f6a92', '#cbe6ec'], far: '#639fb8', near: '#1b5473', night: false },
  asr: { sky: ['#20475f', '#6b6a52', '#f4c983'], far: '#b18a52', near: '#5a4224', night: false },
  maghrib: { sky: ['#1d2554', '#8a3f5c', '#f4a65c'], far: '#7d3c56', near: '#2c1838', night: true },
  isha: { sky: ['#0a1230', '#14235a', '#33508f'], far: '#1c2f68', near: '#080f27', night: true },
};

/**
 * The place where the tale happens. `p` runs 0→1 with the telling: we walk closer,
 * the moon or sun crosses from right to left, and the light grows.
 */
export function TaleScene({ tale, p }: { tale: Pick<Tale, 'sky' | 'motif'>; p: number }) {
  const tone = DEEP[tale.sky];
  const [a, b, c] = tone.sky;
  return (
    <div className="place" aria-hidden="true" style={{ '--p': p, '--ground': tone.near, background: `linear-gradient(${a}, ${b} 42%, ${c} 66%)` } as CSSProperties}>
      {tone.night && (
        <div className="place__stars">
          <Stars />
        </div>
      )}
      <svg className="place__orb" viewBox="-21 -21 42 42">
        {tone.night ? <path d="M-8-20a20 20 0 1 0 15 33A17 17 0 0 1-8-20z" fill="#fdf3d3" /> : <circle r="21" fill="#fff4cf" />}
      </svg>
      <i className="place__ground" />
      <svg className="place__land" viewBox="0 0 390 420">
        <path className="place__far" d="M-1500 316c180-50 320-60 520-24s300 30 460-4 300-32 460 12c60-44 130-48 190-18s110 14 160-12 100-18 160 14c140 40 260-40 420-30s260 60 420 20 240-20 320 6v140h-3110z" fill={tone.far} />
        <g className={`place__at place__at--${tale.motif}`}>
          <radialGradient id="place-glow">
            <stop offset="0" stopColor={GOLD} stopOpacity=".75" />
            <stop offset="1" stopColor={GOLD} stopOpacity="0" />
          </radialGradient>
          <circle className="place__glow" cx="150" cy="310" r="130" fill="url(#place-glow)" />
          <g fill={tone.near} style={{ color: tone.near }}>
            {MOTIFS[tale.motif]}
          </g>
        </g>
        <path className="place__near" d="M-1500 384c300-30 600 20 900 10s360-20 540-2c90-26 170-24 250-10s150 8 260-14c260-26 520 30 760 16s260-20 360-4v80h-3070z" fill={tone.near} />
      </svg>
    </div>
  );
}
