import { useId } from 'react';
import { COVER_PATH } from '../../components/arch-shape';
import { SKY } from '../../lib/sky';
import type { Tale } from '../../content/tales';
import { MOTIFS } from './motifs';

/** An arch window onto the scene of the tale. No people are drawn, only the place. */
export function TaleCover({ tale, locked }: { tale: Pick<Tale, 'sky' | 'motif'>; locked?: boolean }) {
  const id = useId();
  const tone = SKY[tale.sky];
  return (
    <svg viewBox="30 24 240 356" className={`cover ${locked ? 'is-locked' : ''}`} aria-hidden="true">
      <defs>
        <clipPath id={`${id}c`}>
          <path d={COVER_PATH} />
        </clipPath>
        {locked && (
          <pattern id="lattice" width="24" height="24" patternUnits="userSpaceOnUse" patternTransform="translate(6 8)">
            <path d="M0 0h24v24H0zM12 3.500l2.500 2.500h3.500v3.500l2.500 2.500-2.500 2.500V18h-3.500L12 20.500 9.500 18H6v-3.500L3.500 12 6 9.500V6h3.500z" fillRule="evenodd" className="cover__wood" />
          </pattern>
        )}
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={tone.stops[0]} />
          <stop offset=".6" stopColor={tone.stops[1]} />
          <stop offset="1" stopColor={tone.stops[2]} />
        </linearGradient>
      </defs>
      <g clipPath={`url(#${id}c)`}>
        <rect x="30" y="24" width="240" height="356" fill={`url(#${id}s)`} />
        {tone.night ? (
          <g fill="#fff">
            {[[96, 130, 2], [128, 88, 2.4], [170, 120, 1.8], [206, 150, 2.2], [150, 160, 1.6], [84, 178, 1.8], [226, 196, 1.6]].map(
              ([x, y, r]) => (
                <circle key={`${x}`} cx={x} cy={y} r={r} opacity=".85" />
              ),
            )}
            <path d="M196 92a17 17 0 1 0 12 28 14 14 0 0 1-12-28z" fill="#fdf3d3" />
          </g>
        ) : (
          <circle cx="196" cy="128" r="20" fill="#fff4cf" />
        )}
        <path d="M30 300c40-26 84-30 124-12s80 10 116-8v104H30z" fill={tone.skyline} opacity=".55" />
        <g fill={tone.skyline} style={{ color: tone.skyline }}>{MOTIFS[tale.motif]}</g>
        <path d="M30 344c50-12 90-10 130-4s76 4 110-4v48H30z" fill={tone.skyline} />
        {/* not opened yet: the window has its wooden lattice drawn, and the light still comes through */}
        {locked && <rect x="30" y="24" width="240" height="356" fill="url(#lattice)" className="cover__shutter" />}
        {locked && <path d="M150 24v356M34 176h232" className="cover__frame" />}
      </g>
      <path d={COVER_PATH} fill="none" stroke="var(--saffron)" strokeWidth="3" />
    </svg>
  );
}
