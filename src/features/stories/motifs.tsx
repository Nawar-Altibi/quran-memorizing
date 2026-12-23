import type { ReactNode } from 'react';
import type { Motif } from '../../content/tales';

export const GOLD = '#ffd98a';

/** Places from the tales, drawn on a 300×352 ground. `currentColor` is the skyline. */
export const MOTIFS: Record<Motif, ReactNode> = {
  tent: (
    <>
      <path d="M70 350l72-96 72 96z" />
      <path d="M142 254v-16" stroke="currentColor" strokeWidth="4" />
      <path d="M142 276l-22 74h44z" fill={GOLD} opacity=".9" />
      <path d="M50 350l22-30M234 350l-22-30" stroke="currentColor" strokeWidth="2" />
    </>
  ),
  mosque: (
    <>
      <path d="M86 350v-62h22q0-42 42-56 42 14 42 56h22v62z" />
      <path d="M58 350V204h-5v-8h5v-22l10-24 10 24v22h5v8h-5v146z" />
      <path d="M148 232v-14h4v14z" />
      <path d="M138 350v-28q0-14 12-20 12 6 12 20v28z" fill={GOLD} opacity=".9" />
    </>
  ),
  palm: (
    <>
      <path d="M140 352c6-44 4-78-4-112l9-1c10 36 12 70 8 113z" />
      <path d="M140 242c-24-22-52-18-68 6 24-10 44-8 62 4-22 0-38 12-44 34 16-18 32-24 50-22 10-24 34-36 62-28-14-18-42-18-58-2 6-20 24-32 46-30-22-16-50-4-50 38z" />
      <path d="M142 250c26-6 50 6 58 32-18-16-34-20-54-18z" />
    </>
  ),
  book: (
    <>
      <path d="M150 276c-20-16-48-20-78-16v52c30-4 58 0 78 14 20-14 48-18 78-14v-52c-30-4-58 0-78 16z" fill="#f6efd9" />
      <path d="M150 276v50" stroke={GOLD} strokeWidth="3" />
      <path d="M98 352l52-30 52 30h-18l-34-18-34 18z" />
    </>
  ),
  mountain: (
    <>
      <path d="M30 352l58-104 26 34 40-78 64 104 22-26 40 70z" />
      <path d="M154 204l-16 32 14-8 12 12 8-10z" fill="#f6efd9" opacity=".7" />
    </>
  ),
  minbar: (
    <>
      <path d="M92 352v-22h20v-22h20v-22h20v-22h20v-18h40v106z" />
      <path d="M166 246v-46q0-18 26-32 26 14 26 32v46h-8v-42h-36v42z" />
      <path d="M190 168v-14h4v14z" />
    </>
  ),
  house: (
    <>
      <path d="M72 352V262h70v-24h84v114z" />
      <path d="M166 312v-30q0-12 14-20 14 8 14 20v30z" fill={GOLD} />
      <path d="M94 312v-14q0-8 8-12 8 4 8 12v14z" fill={GOLD} opacity=".7" />
    </>
  ),
  ring: (
    <>
      <circle cx="150" cy="296" r="38" fill="none" stroke="#e8edf0" strokeWidth="11" />
      <path d="M150 232l14 14-14 16-14-16z" fill="#e8edf0" />
    </>
  ),
  lamps: (
    <>
      <path d="M76 352v-60h52v-20h96v80z" />
      <g fill={GOLD} className="motif-lamps">
        {[[110, 226, 7], [138, 204, 6], [166, 228, 8], [190, 196, 6], [150, 172, 5], [212, 232, 6], [120, 180, 4]].map(([x, y, r]) => (
          <g key={`${x}`}>
            <circle cx={x} cy={y} r={r * 2.2} opacity=".25" />
            <circle cx={x} cy={y} r={r * 0.8} />
          </g>
        ))}
      </g>
    </>
  ),
};
