import { memo, useId, useMemo, type ReactNode } from 'react';
import { ar } from '../lib/quran';
import { hijriDay, moonPath, periodAt, SKY, type Period } from '../lib/sky';
import type { PageState } from '../lib/scheduler';
import { STAR_POINTS } from './Tile';
import './arch.css';

/* ---------- geometry (one drawing, every size) ---------- */

const W = 300;
const H = 384;
const X0 = 34; // inner opening
const X1 = 266;
const SPAN = X1 - X0;
const CX = W / 2;
const BAND = 22; // striped stone around the opening
const R = SPAN * 0.62;
const TOP = 30;
const SPRING = TOP + Math.sqrt(R * R - (R - SPAN / 2) ** 2);
const BASE = 376;
const COLS = 5;
const CELL = SPAN / COLS;
const DADO_ROWS = 4;

const OPENING = `M${X0} ${BASE}V${SPRING}A${R} ${R} 0 0 1 ${CX} ${TOP}A${R} ${R} 0 0 1 ${X1} ${SPRING}V${BASE}Z`;

/** Alternating stones, as in Damascene ablaq: courses up both jambs, then wedges to the crown. */
const STONES = (() => {
  const courses = 6;
  const wedges = 8;
  const f = (n: number) => n.toFixed(1);
  const list: { d: string; key: string; rank: number }[] = [];
  const add = (pts: [number, number][], rank: number) => {
    const d = (m: boolean) => 'M' + pts.map(([x, y]) => `${f(m ? W - x : x)} ${f(y)}`).join('L') + 'Z';
    list.push({ d: d(false), key: `l${rank}`, rank }, { d: d(true), key: `r${rank}`, rank });
  };
  const step = (BASE - SPRING) / courses;
  for (let i = 0; i < courses; i++) {
    const y1 = BASE - i * step;
    add([[X0 - BAND, y1], [X0, y1], [X0, y1 - step], [X0 - BAND, y1 - step]], i);
  }
  const cx = X0 + R;
  const inner = Math.acos((CX - cx) / R);
  const outer = Math.acos((CX - cx) / (R + BAND));
  const at = (r: number, end: number, u: number): [number, number] => {
    const a = Math.PI + (end - Math.PI) * u;
    return [cx + r * Math.cos(a), SPRING - r * Math.sin(a)];
  };
  for (let i = 0; i < wedges; i++) {
    const u0 = i / wedges;
    const u1 = (i + 1) / wedges;
    const mid = (u0 + u1) / 2;
    add(
      [at(R, inner, u0), at(R, inner, mid), at(R, inner, u1), at(R + BAND, outer, u1), at(R + BAND, outer, mid), at(R + BAND, outer, u0)],
      courses + i,
    );
  }
  return { list, total: courses + wedges };
})();

/** The cross that eight-point stars leave between them. */
const CROSS =
  '0,-50 14.6,-35.4 14.6,-14.6 35.4,-14.6 50,0 35.4,14.6 14.6,14.6 14.6,35.4 0,50 -14.6,35.4 -14.6,14.6 -35.4,14.6 -50,0 -35.4,-14.6 -14.6,-14.6 -14.6,-35.4';

/** Tiles are laid like a wall: from the floor up, right to left; a short top row is centred. */
function cellOf(k: number, count: number) {
  const row = Math.floor(k / COLS);
  const inRow = Math.min(COLS, count - row * COLS);
  const shift = inRow === 1 ? 2 : inRow === 3 ? 1 : 0;
  const col = COLS - 1 - shift - (k % COLS);
  return { row, col, x: X0 + (col + 0.5) * CELL, y: BASE - (row + 0.5) * CELL };
}

/* ---------- the arch ---------- */

export interface ArchTile {
  page: number;
  state: PageState | null | undefined;
}

export interface ArchProps {
  tiles: ArchTile[];
  /** 0 = lantern out, 1 = fully lit */
  light?: number;
  period?: Period;
  current?: number;
  /** page whose tile is being set right now */
  fresh?: number;
  picked?: number | null;
  numbers?: boolean;
  mini?: boolean;
  today?: string;
  onPage?: (page: number) => void;
  label: string;
  className?: string;
}

export const Arch = memo(function Arch({
  tiles,
  light = 0,
  period,
  current,
  fresh,
  picked,
  numbers,
  mini,
  today,
  onPage,
  label,
  className = '',
}: ArchProps) {
  const id = useId();
  const time = period ?? periodAt();
  const held = tiles.filter((t) => t.state).length;
  const whole = tiles.length > 0 && held === tiles.length;
  const rows = Math.ceil(tiles.length / COLS);
  const raised = Math.round((held / Math.max(1, tiles.length)) * STONES.total);

  const crosses = useMemo(() => {
    if (mini) return [];
    const filled = new Set<string>();
    const laid = new Set<string>();
    tiles.forEach((t, k) => {
      const { row, col } = cellOf(k, tiles.length);
      laid.add(`${row}:${col}`);
      if (t.state && t.page !== fresh) filled.add(`${row}:${col}`);
    });
    const out: { x: number; y: number; on: boolean; key: string }[] = [];
    for (let r = 0; r <= rows; r++)
      for (let c = 0; c <= COLS; c++) {
        const around = [`${r}:${c}`, `${r}:${c - 1}`, `${r - 1}:${c}`, `${r - 1}:${c - 1}`].filter((k) => laid.has(k));
        if (!around.length) continue;
        out.push({ x: X0 + c * CELL, y: BASE - r * CELL, on: around.every((k) => filled.has(k)), key: `${r}:${c}` });
      }
    return out;
  }, [tiles, mini, rows, fresh]);

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className={`arch ${mini ? 'arch--mini' : ''} ${whole ? 'is-whole' : ''} ${held === 0 ? 'is-bare' : ''} ${className}`}
      role={onPage ? 'group' : 'img'}
      aria-label={label}
    >
      <defs>
        <clipPath id={`${id}o`}>
          <path d={OPENING} />
        </clipPath>
      </defs>

      {!mini && <Spandrels />}

      {STONES.list.map((s) => (
        <path
          key={s.key}
          d={s.d}
          className={`arch__stone ${s.rank % 2 ? 'is-pale' : s.rank < raised ? 'is-raised' : ''} ${
            whole && s.rank === STONES.total - 1 ? 'is-key' : ''
          }`}
        />
      ))}

      <g clipPath={`url(#${id}o)`}>
        <Sky time={time} id={id} mini={mini} />
        <rect className="arch__dado" x={X0} y={BASE - DADO_ROWS * CELL} width={SPAN} height={DADO_ROWS * CELL} />
        {crosses.map((c) => (
          <polygon
            key={c.key}
            points={CROSS}
            transform={`translate(${c.x.toFixed(1)} ${c.y.toFixed(1)}) scale(${CELL / 100})`}
            className={`arch__cross ${c.on ? 'is-on' : ''}`}
          />
        ))}
        {tiles.map((t, k) => {
          const { x, y } = cellOf(k, tiles.length);
          const s = t.state;
          const due = !!s && !!today && s.nextDue <= today;
          const star = (
            <g className={t.page === fresh ? 'arch__fresh' : undefined}>
              <polygon
                points={STAR_POINTS}
                className={`arch__star ${s ? 'is-held' : ''} ${t.page === current ? 'is-current' : ''} ${t.page === picked ? 'is-picked' : ''}`}
                style={s ? { fill: `var(--s${s.strength})` } : undefined}
              />
              {s && s.strength >= 5 && !numbers && <circle r="11" className="arch__seal" />}
              {numbers && (
                <text className={`arch__no ${s && s.strength >= 2 ? 'on-dark' : ''}`} y="9" textAnchor="middle">
                  {ar(t.page)}
                </text>
              )}
              {due && !mini && <circle cx="30" cy="-30" r="10" className="arch__due" />}
            </g>
          );
          return (
            <g
              key={t.page}
              transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${CELL / 100})`}
              {...(onPage && {
                role: 'button',
                tabIndex: 0,
                className: 'arch__hit',
                'aria-label': `الصفحة ${ar(t.page)}${s ? '، محفوظة' : ''}`,
                onClick: () => onPage(t.page),
                onKeyDown: (e: React.KeyboardEvent) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onPage(t.page);
                  }
                },
              })}
            >
              {star}
            </g>
          );
        })}
        {!mini && <Lantern light={light} id={id} />}
      </g>
      <path d={OPENING} className="arch__edge" />
    </svg>
  );
});

function Spandrels() {
  return (
    <g className="arch__spandrel">
      <path d={`M3 ${BASE}V3H${W - 3}V${BASE}`} />
      {[36, W - 36].map((x) => (
        <g key={x} transform={`translate(${x} 38)`}>
          <polygon points={STAR_POINTS} transform="scale(.36)" />
          <polygon points={STAR_POINTS} transform="scale(.17)" className="arch__spandrel-eye" />
        </g>
      ))}
    </g>
  );
}

/* ---------- sky ---------- */

const STARS = [
  [88, 128, 1.1], [112, 74, 1.4], [134, 104, 0.9], [176, 66, 1.2], [198, 112, 1], [222, 142, 1.3], [70, 156, 0.9],
  [160, 134, 1], [120, 150, 1.1], [208, 84, 0.8], [182, 152, 0.9], [96, 104, 0.8],
];

function Sky({ time, id, mini }: { time: Period; id: string; mini?: boolean }) {
  const tone = SKY[time];
  return (
    <>
      <defs>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={tone.stops[0]} />
          <stop offset=".55" stopColor={tone.stops[1]} />
          <stop offset="1" stopColor={tone.stops[2]} />
        </linearGradient>
      </defs>
      <rect className="arch__sky" x={X0} y={TOP} width={SPAN} height={BASE - DADO_ROWS * CELL - TOP + 2} fill={`url(#${id}s)`} />
      {!mini && (
        <>
          {tone.night ? (
            <>
              <g fill="#fff">
                {STARS.map(([x, y, r], i) => (
                  <circle key={i} cx={x} cy={y} r={r} className="arch__twinkle" style={{ animationDelay: `${(i * 0.7) % 4}s` }} />
                ))}
              </g>
              <Moon x={206} y={104} />
            </>
          ) : (
            <circle cx={time === 'duha' ? 212 : time === 'zuhr' ? 196 : 92} cy={time === 'zuhr' ? 88 : 122} r="12" fill="#fff4cf" />
          )}
          <Skyline fill={tone.skyline} lit={tone.night} />
        </>
      )}
    </>
  );
}

function Moon({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r="12" fill="#fff" opacity=".12" />
      <path d={moonPath(hijriDay(), 12)} fill="#fdf3d3" />
    </g>
  );
}

/** Domes, a minaret and palms on the horizon. */
function Skyline({ fill, lit }: { fill: string; lit: boolean }) {
  return (
    <g fill={fill}>
      <path d="M34 200v-20h14v-6h12v6h6v-12h22v12h10v-8q0-15 15-22q15 7 15 22v8h12v-10h16v10h10v-6q0-20 22-28q22 8 22 28v6h12v-8h12v8h22v20z" />
      <path d="M73 200v-62h-3v-4h3v-12h-2v-3h2l5-13 5 13h2v3h-2v12h3v4h-3v62z" />
      <path d="M187 142v-5a4 4 0 1 1 2 0v5z" />
      <path d="M248 200c1-16 0-27-2-36-6-3-12-1-15 4 1-7 7-10 13-8-3-5-9-6-13-4 4-5 12-4 15 2 2-6 9-8 14-5-5 0-10 3-11 7 6-1 11 3 12 9-3-5-8-7-12-6 3 10 3 22 3 37z" />
      {lit && (
        <g fill="#ffd98a" opacity=".85">
          <rect x="111" y="178" width="4" height="8" rx="2" />
          <rect x="180" y="174" width="4" height="9" rx="2" />
          <rect x="191" y="174" width="4" height="9" rx="2" />
          <rect x="76" y="143" width="4" height="7" rx="2" />
        </g>
      )}
    </g>
  );
}

/* ---------- lantern ---------- */

function Lantern({ light, id }: { light: number; id: string }) {
  const lit = light > 0;
  return (
    <g className={`lamp ${lit ? 'is-lit' : ''}`} style={{ ['--light' as string]: light }}>
      <defs>
        <radialGradient id={`${id}g`}>
          <stop offset="0" stopColor="#ffd98a" stopOpacity=".95" />
          <stop offset=".4" stopColor="#ffc35c" stopOpacity=".4" />
          <stop offset="1" stopColor="#ffb84a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle className="lamp__glow" cx={CX} cy="93" r="74" fill={`url(#${id}g)`} />
      <g className="lamp__swing">
        <LanternBody x={CX} y={0} />
      </g>
    </g>
  );
}

function LanternBody({ x, y }: { x: number; y: number }): ReactNode {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M0 30v27" className="lamp__chain" />
      <circle cy="59" r="3" className="lamp__line" />
      <path d="M0 62c7 3 10 7 11 12h-22c1-5 4-9 11-12z" className="lamp__metal" />
      <path d="M-11 74h22l5 20-7 18h-18l-7-18z" className="lamp__glass" />
      <path d="M-4 74l-3 20 3 18M4 74l3 20-3 18M-16 94h32" className="lamp__line" />
      <path d="M0 84c4 5 6 9 6 13a6 6 0 0 1-12 0c0-4 2-8 6-13z" className="lamp__flame" />
      <path d="M-9 112h18l-3 6h-12zM0 118v6" className="lamp__metal lamp__line" />
    </g>
  );
}

/** The lantern on its own, for the week strip. */
export function LanternMark({ lit }: { lit: boolean }) {
  return (
    <svg viewBox="-20 54 40 72" className={`lamp lamp--mark ${lit ? 'is-lit' : ''}`} aria-hidden="true">
      <LanternBody x={0} y={0} />
    </svg>
  );
}

/** The bare arch outline, for covers and masks. */
export const COVER_PATH = `M${X0} ${BASE}V${SPRING}A${R} ${R} 0 0 1 ${CX} ${TOP}A${R} ${R} 0 0 1 ${X1} ${SPRING}V${BASE}Z`;
