import { memo, useId, useMemo, type CSSProperties, type KeyboardEvent } from 'react';
import { ar } from '../lib/quran';
import { isNight, useSkyTone } from '../lib/hooks';
import { hijriDay, moonPath, toneOf, type Period } from '../lib/sky';
import type { PageState } from '../lib/scheduler';
import { COLS, MINI, WALL, cellOf, shapeOf, type Geo, type Shape } from './arch-shape';
import { STAR_POINTS } from './Tile';
import './arch.css';

/** The cross that eight-point stars leave between them. */
const CROSS = [
  [0, -50], [14.6, -35.4], [14.6, -14.6], [35.4, -14.6], [50, 0], [35.4, 14.6], [14.6, 14.6], [14.6, 35.4],
  [0, 50], [-14.6, 35.4], [-14.6, 14.6], [-35.4, 14.6], [-50, 0], [-35.4, -14.6], [-14.6, -14.6], [-14.6, -35.4],
];
const STAR = STAR_POINTS.split(' ').map((p) => p.split(',').map(Number));
const put = (pts: number[][], x: number, y: number, k: number) => 'M' + pts.map(([a, b]) => `${(x + a * k).toFixed(1)} ${(y + b * k).toFixed(1)}`).join('L') + 'Z';

export interface ArchTile {
  page: number;
  state: PageState | null | undefined;
}

export interface ArchProps {
  tiles: ArchTile[];
  geo: Geo;
  /** another hour than the present one */
  period?: Period;
  /** the page of today: a ring of gold waits for it */
  current?: number;
  picked?: number | null;
  numbers?: boolean;
  /** words stand in its sky: the pale of the horizon keeps lower, so white stays readable by day */
  deep?: boolean;
  /** the sun or the moon */
  orb?: boolean;
  /** the tiles run up the wall once */
  arriving?: boolean;
  today?: string;
  onPage?: (page: number) => void;
  label: string;
}

/** One juz as an arch: a page is a star in its wall, and the stones turn to glaze as the wall fills. */
export const Arch = memo(function Arch({ tiles, geo, period, current, picked, numbers, orb = true, deep, arriving, today, onPage, label }: ArchProps) {
  const now = useSkyTone();
  const tone = period ? toneOf(period, isNight()) : now;
  const shape = shapeOf(geo);
  const { sill, cell, cx } = shape;
  const { x0, x1, base } = geo;
  const held = tiles.filter((t) => t.state).length;
  const whole = tiles.length > 0 && held === tiles.length;
  const extra = tiles.length - WALL;
  const [crosses, lit] = useCrosses(tiles, shape);

  return (
    <svg
      viewBox={`0 0 ${geo.w} ${geo.h}`}
      className={`arch ${whole ? 'is-whole' : ''} ${arriving ? 'is-arriving' : ''}`}
      style={period && ({ '--sky-top': tone.top, '--sky-mid': tone.mid, '--sky-low': tone.low, '--sky-near': tone.near } as CSSProperties)}
      role={label ? (onPage ? 'group' : 'img') : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
    >
      <Beyond shape={shape} night={tone.night} t={tone.t} orb={orb} deep={deep} wall={Math.max(WALL, tiles.length) / COLS} />
      <path className="arch__wall" d={`M${x0} ${sill}H${x1}V${base}H${x0}Z`} />
      {extra > 0 && <path className="arch__wall" d={`M${cx - (extra * cell) / 2 - 2} ${sill - cell - 2}h${extra * cell + 4}v${cell + 2}h${-extra * cell - 4}Z`} />}
      <path className="arch__cross" d={crosses} />
      <path className="arch__cross is-on" d={lit} />
      {tiles.map((t, k) => {
        const { x, y } = cellOf(k, tiles.length, shape);
        const s = t.state;
        const due = !!s && !!today && s.nextDue <= today;
        return (
          <g
            key={t.page}
            transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${((cell / 100) * 0.95).toFixed(4)})`}
            style={arriving ? ({ '--k': k } as CSSProperties) : undefined}
            {...(onPage && {
              role: 'button',
              tabIndex: 0,
              className: 'arch__hit',
              'aria-label': `الصفحة ${ar(t.page)}${s ? '، محفوظة' : ''}${due ? '، حان موعد مراجعتها' : ''}`,
              'aria-pressed': picked === undefined ? undefined : t.page === picked,
              onClick: () => onPage(t.page),
              onKeyDown: (e: KeyboardEvent) => {
                if (e.key !== 'Enter' && e.key !== ' ') return;
                e.preventDefault();
                onPage(t.page);
              },
            })}
          >
            <g className="arch__tile">
              <polygon points={STAR_POINTS} className={`arch__star ${t.page === current || t.page === picked ? 'is-ringed' : ''}`} style={s ? { fill: `var(--s${s.strength})` } : undefined} />
              {s && <polygon points={STAR_POINTS} transform="scale(.65)" className="arch__facet" />}
              {s && s.strength >= 5 && !numbers && <circle r="10" className="arch__seal" />}
              {numbers && (
                <text className={s && s.strength >= 2 ? 'arch__no on-dark' : 'arch__no'} y="8" textAnchor="middle">
                  {ar(t.page)}
                </text>
              )}
              {due && <circle cx="31" cy="-31" r="9" className="arch__due" />}
            </g>
          </g>
        );
      })}
      <Stones shape={shape} part={tiles.length ? held / tiles.length : 0} whole={whole} thin={1.6} />
      <path d={shape.opening} className="arch__edge" />
    </svg>
  );
});

/** The crosses between the stars: one path for the bare ones and one for those with four lit neighbours. */
function useCrosses(tiles: ArchTile[], shape: Shape) {
  return useMemo(() => {
    const laid = new Map<string, boolean>(tiles.map((t, k) => { const { row, col } = cellOf(k, tiles.length, shape); return [`${row}:${col}`, !!t.state] as const; }));
    const out = ['', ''];
    for (let r = 0; r <= Math.ceil(tiles.length / 5); r++)
      for (let c = 0; c <= 5; c++) {
        const around = [`${r}:${c}`, `${r}:${c - 1}`, `${r - 1}:${c}`, `${r - 1}:${c - 1}`].filter((k) => laid.has(k));
        if (around.length) out[+around.every((k) => laid.get(k))] += put(CROSS, shape.geo.x0 + c * shape.cell, shape.geo.base - r * shape.cell, (shape.cell / 100) * 0.95);
      }
    return out;
  }, [tiles, shape]);
}

/** Honey and pale courses in turn, as in Damascene ablaq; the honey ones are glazed from the floor up as the pages come. */
function Stones({ shape, part, whole, thin }: { shape: Shape; part: number; whole: boolean; thin: number }) {
  const { stones } = shape;
  const raised = Math.round(part * stones.length);
  const of = (test: (i: number) => boolean) => stones.filter((_, i) => test(i)).join('');
  return (
    <g className="arch__stones" strokeWidth={thin}>
      <path className="is-pale" d={of((i) => i % 2 === 1)} />
      <path d={of((i) => i % 2 === 0 && i >= raised)} />
      <path className="is-raised" d={of((i) => i % 2 === 0 && i < raised)} />
      {whole && <path className="is-key" d={stones[stones.length - 1]} />}
    </g>
  );
}

/* ---------- what is seen through it ---------- */

/** Where the stars of the night stand, for a 232-wide opening. The scene lets a few of them blink. */
export const STARS = [
  [88, 128, 1.1], [112, 74, 1.4], [134, 104, 0.9], [176, 66, 1.2], [198, 112, 1], [222, 142, 1.3], [70, 156, 0.9], [160, 134, 1], [208, 84, 0.8], [96, 104, 0.8],
];

function Beyond({ shape, night, t, orb, deep, wall }: { shape: Shape; night: boolean; t: number; orb: boolean; deep?: boolean; wall: number }) {
  const id = useId();
  const { geo, sill } = shape;
  const k = (geo.x1 - geo.x0) / 232;
  const tall = (sill - geo.top) / (313.6 * ((geo.x1 - geo.x0) / 328)); // less sky on a short screen
  const end = (sill - geo.top) / (geo.base - geo.top);
  const low = (geo.base - Math.ceil(wall) * shape.cell - geo.top) / (geo.base - geo.top); // where the tiles of this juz really end
  const sx = (x: number) => geo.x0 + (x - 34) * k;
  const sy = (y: number) => geo.top + (y - 30) * k * 0.8 * tall;
  return (
    <>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--sky-top)' }} />
          <stop offset={(end * (deep ? 0.84 : 0.55)).toFixed(3)} style={{ stopColor: 'var(--sky-mid)' }} />
          <stop offset={(end * (deep ? 1.3 : 1)).toFixed(3)} style={{ stopColor: 'var(--sky-low)' }} />
        </linearGradient>
        {deep && !night && (
          <linearGradient id={`${id}w`} x1="0" y1="0" x2="0" y2="1">
            <stop offset={(low * 0.3).toFixed(3)} className="arch__shade" stopOpacity="0" />
            <stop offset={(low * 0.58).toFixed(3)} className="arch__shade" stopOpacity=".74" />
            <stop offset={(low * 0.84).toFixed(3)} className="arch__shade" stopOpacity=".6" />
            <stop offset={low.toFixed(3)} className="arch__shade" stopOpacity="0" />
          </linearGradient>
        )}
      </defs>
      <path d={shape.opening} fill={`url(#${id})`} />
      {night && (
        <g fill="#fff" opacity=".85">
          {STARS.map(([x, y, r]) => (
            <circle key={x} cx={sx(x)} cy={sy(y)} r={r * 1.15} />
          ))}
        </g>
      )}
      {orb && (
        <g transform={`translate(${sx(222 - t * 172).toFixed(1)} ${sy(148 - Math.sin(t * Math.PI) * 28).toFixed(1)}) scale(${k.toFixed(3)})`}>
          <circle r="21" fill="#fdf3d3" opacity=".16" />
          {night ? <path d={moonPath(hijriDay(), 11)} fill="#fdf3d3" /> : <circle r="11" fill="#fff6d8" />}
        </g>
      )}
      <Skyline lit={night} transform={`translate(${geo.x0 - 34 * k} ${sill + 2 - 200 * 0.62 * k}) scale(${k} ${k * 0.62})`} />
      {deep && !night && <path d={shape.opening} fill={`url(#${id}w)`} />}
    </>
  );
}

/** Domes, a minaret and palms on the horizon. */
function Skyline({ lit, transform }: { lit: boolean; transform: string }) {
  return (
    <g transform={transform}>
      <path
        style={{ fill: 'var(--sky-near)' }}
        d="M34 200v-20h14v-6h12v6h6v-12h22v12h10v-8q0-15 15-22q15 7 15 22v8h12v-10h16v10h10v-6q0-20 22-28q22 8 22 28v6h12v-8h12v8h22v20zM73 200v-62h-3v-4h3v-12h-2v-3h2l5-13 5 13h2v3h-2v12h3v4h-3v62zM248 200c1-16 0-27-2-36-6-3-12-1-15 4 1-7 7-10 13-8-3-5-9-6-13-4 4-5 12-4 15 2 2-6 9-8 14-5-5 0-10 3-11 7 6-1 11 3 12 9-3-5-8-7-12-6 3 10 3 22 3 37z"
      />
      {lit && <path style={{ fill: 'var(--bright)' }} d="M111 178h4v8h-4zM180 174h4v9h-4zM191 174h4v9h-4zM76 143h4v7h-4z" />}
    </g>
  );
}

/* ---------- the same arch from far away ---------- */

/** One of thirty in the riwaq: its stars are a few shapes, one for each colour. */
export const MiniArch = memo(function MiniArch({ tiles, geo = MINI, period = 'duha' }: { tiles: ArchTile[]; geo?: Geo; period?: Period }) {
  useSkyTone(); // the theme may have turned
  const id = useId();
  const tone = toneOf(period, isNight());
  const shape = shapeOf(geo);
  const held = tiles.filter((t) => t.state).length;
  const whole = held === tiles.length && held > 0;
  const extra = tiles.length - WALL;
  const { sill, cell, cx } = shape;
  const end = (sill - geo.top) / (geo.base - geo.top);
  const byColour = new Map<string, string>();
  const seals: [number, number][] = [];
  tiles.forEach((t, k) => {
    const { x, y } = cellOf(k, tiles.length, shape);
    const colour = t.state ? `s${t.state.strength}` : 'tile-empty';
    byColour.set(colour, (byColour.get(colour) ?? '') + put(STAR, x, y, (cell / 100) * 0.9));
    if (t.state?.strength === 5) seals.push([x, y]);
  });
  return (
    <svg viewBox={`0 0 ${geo.w} ${geo.h}`} className={`arch ${held ? '' : 'is-bare'}`} aria-hidden="true">
      {held ? (
        <>
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={tone.top} />
              <stop offset={(end * 1.05).toFixed(3)} stopColor={tone.mid} />
              <stop offset={Math.min(1, end * 1.5).toFixed(3)} stopColor={tone.low} />
            </linearGradient>
          </defs>
          <path d={shape.opening} fill={`url(#${id})`} />
          {whole && <circle cx={cx} cy={shape.spring - 4} r={cell * 1.3} className="arch__glow" />}
        </>
      ) : (
        <path d={shape.opening} className="arch__niche" />
      )}
      <path className="arch__wall" d={`M${geo.x0} ${sill}H${geo.x1}V${geo.base}H${geo.x0}Z${extra > 0 ? `M${cx - (extra * cell) / 2 - 2} ${sill - cell - 2}h${extra * cell + 4}v${cell + 2}h${-extra * cell - 4}Z` : ''}`} />
      {[...byColour].map(([c, d]) => (
        <path key={c} d={d} style={{ fill: `var(--${c})` }} />
      ))}
      {seals.map(([x, y]) => (
        <circle key={`${x},${y}`} cx={x} cy={y} r={cell * 0.12} className="arch__seal" />
      ))}
      <Stones shape={shape} part={held / Math.max(1, tiles.length)} whole={whole} thin={0.8} />
      <path d={shape.opening} className="arch__edge is-thin" />
    </svg>
  );
});

/** An arch nobody has begun: the one that waits beside the open one. */
export const BareArch = memo(function BareArch({ geo }: { geo: Geo }) {
  const shape = shapeOf(geo);
  const { cell, sill } = shape;
  const stars = Array.from({ length: WALL }, (_, k) => { const { x, y } = cellOf(k, WALL, shape); return put(STAR, x, y, (cell / 100) * 0.9); }).join('');
  return (
    <svg viewBox={`0 0 ${geo.w} ${geo.h}`} className="arch is-bare" aria-hidden="true">
      <path d={shape.opening} className="arch__niche" />
      <path className="arch__wall" d={`M${geo.x0} ${sill}H${geo.x1}V${geo.base}H${geo.x0}Z`} />
      <path d={stars} style={{ fill: 'var(--tile-empty)' }} />
      <Stones shape={shape} part={0} whole={false} thin={1.6} />
      <path d={shape.opening} className="arch__edge" />
    </svg>
  );
});
