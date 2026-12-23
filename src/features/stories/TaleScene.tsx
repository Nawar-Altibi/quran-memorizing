import type { CSSProperties } from 'react';
import type { Period } from '../../lib/sky';
import type { Tale } from '../../content/tales';
import { GOLD, MOTIFS } from './motifs';

/** Deeper than the home sky: white text sits on the top half and has to stay readable. */
const DEEP: Record<Period, { sky: [string, string, string]; far: string; near: string; night: boolean }> = {
  fajr: { sky: ['#141f4c', '#4f4d86', '#f2b79c'], far: '#6a5b8c', near: '#231f47', night: true },
  duha: { sky: ['#0f4763', '#23708f', '#d6ebe2'], far: '#6fa9b4', near: '#1f5c70', night: false },
  zuhr: { sky: ['#0d3f63', '#1f6a92', '#cbe6ec'], far: '#639fb8', near: '#1b5473', night: false },
  asr: { sky: ['#20475f', '#6b6a52', '#f4c983'], far: '#b18a52', near: '#5a4224', night: false },
  maghrib: { sky: ['#1d2554', '#8a3f5c', '#f4a65c'], far: '#7d3c56', near: '#2c1838', night: true },
  isha: { sky: ['#0a1230', '#14235a', '#33508f'], far: '#1c2f68', near: '#080f27', night: true },
};

// Kept to the scene's own band: loose dots behind Arabic text read as letter dots.
const STARS = [[28, 40, 1.6], [74, 92, 1.3], [118, 30, 1.8], [168, 74, 1.4], [226, 26, 1.5], [262, 96, 1.7], [318, 52, 1.4], [362, 104, 1.6], [348, 18, 1.3]];

/**
 * The place where the tale happens. `p` runs 0→1 with the telling: we walk closer,
 * the moon or sun crosses from right to left, and the light grows.
 */
export function TaleScene({ tale, p }: { tale: Pick<Tale, 'sky' | 'motif'>; p: number }) {
  const tone = DEEP[tale.sky];
  const [a, b, c] = tone.sky;
  return (
    <div
      className="scene"
      aria-hidden="true"
      style={{ '--p': p, background: `linear-gradient(${a}, ${b} 56%, ${c} 92%)` } as CSSProperties}
    >
      {/* on its own, so it keeps to the band under the words however wide the landscape is drawn */}
      <svg className="scene__orb" viewBox="-21 -21 42 42">
        {tone.night ? (
          <path d="M-8-20a20 20 0 1 0 15 33A17 17 0 0 1-8-20z" fill="#fdf3d3" />
        ) : (
          <circle r="21" fill="#fff4cf" />
        )}
      </svg>
      <svg className="scene__land" viewBox="0 0 390 420" preserveAspectRatio="xMidYMax slice">
        {tone.night && (
          <g fill="#fff">
            {STARS.map(([x, y, r]) => (
              <circle key={x} cx={x} cy={y} r={r} opacity=".8" />
            ))}
          </g>
        )}
        <path
          className="scene__far"
          d="M-60 300c60-44 130-48 190-18s110 14 160-12 100-18 160 14v160H-60z"
          fill={tone.far}
        />
        <g className={`scene__place scene__place--${tale.motif}`}>
          <radialGradient id="scene-glow">
            <stop offset="0" stopColor={GOLD} stopOpacity=".75" />
            <stop offset="1" stopColor={GOLD} stopOpacity="0" />
          </radialGradient>
          <circle className="scene__glow" cx="150" cy="310" r="130" fill="url(#scene-glow)" />
          <g fill={tone.near} style={{ color: tone.near }}>
            {MOTIFS[tale.motif]}
          </g>
        </g>
        <path className="scene__near" d="M-60 392c90-26 170-24 250-10s150 8 260-14v80H-60z" fill={tone.near} />
      </svg>
    </div>
  );
}
