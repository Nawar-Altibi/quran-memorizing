import { memo, type CSSProperties } from 'react';
import { hijriDay, moonPath, type Tone } from '../lib/sky';
import { useSkyTone } from '../lib/hooks';
import './sky.css';

export type SkySize = 'today' | 'head' | 'head sky--low' | 'sun' | 'riwaq' | 'full';

/**
 * The sky of this very minute over old Damascus, with the roof line of the app's own wall at its foot.
 * Purely a backdrop: everything a person needs to read or press stands in front of it.
 */
export const Sky = memo(function Sky({ size, birds, tone }: { size: SkySize; birds?: boolean; tone?: Tone }) {
  const now = useSkyTone();
  const { night, t } = tone ?? now;
  const style = { '--t': t.toFixed(3) } as Record<string, string>;
  if (tone) for (const k of ['top', 'mid', 'low', 'far', 'near'] as const) style[`--sky-${k}`] = tone[k];
  return (
    <div className={`sky sky--${size} ${tone ? 'sky--told' : ''}`} data-night={night || undefined} style={style as CSSProperties} aria-hidden="true">
      <div className="sky__deep">
        {night && <Stars />}
        <span className="sky__orb">
          {night ? (
            <svg viewBox="-14 -14 28 28">
              <path d={moonPath(hijriDay(), 12)} fill="#fdf3d3" />
            </svg>
          ) : null}
        </span>
        {!night && <Clouds />}
        <Mountain lit={night} />
      </div>
      {birds && !night && <Birds />}
      <City lit={night} />
      <i className="sky__roof" />
    </div>
  );
});

/* ---------- drawn once, seeded so they never jump between renders ---------- */

const seeded = (n: number) => {
  const x = Math.sin(n * 91.7) * 43758.5453;
  return x - Math.floor(x);
};

const STARS = Array.from({ length: 46 }, (_, i) => ({
  x: Math.round(seeded(i + 1) * 800),
  y: Math.round(seeded(i + 60) ** 1.4 * 230),
  r: 0.7 + seeded(i + 120) * 1.1,
  blink: i % 5 === 0,
}));

function Stars() {
  return (
    // round line caps that do not scale: a star is a point of light on any screen, never a ball
    <svg className="sky__stars" viewBox="0 0 800 260" preserveAspectRatio="none" fill="none" stroke="#fff" strokeLinecap="round">
      {STARS.map((s, i) => (
        <path key={i} d={`M${s.x} ${s.y}h.01`} strokeWidth={s.r * 1.7} vectorEffect="non-scaling-stroke" className={s.blink ? 'is-blinking' : undefined} style={s.blink ? { animationDelay: `${-i * 0.9}s` } : undefined} />
      ))}
    </svg>
  );
}

const CLOUD = 'M8 30c-9 0-10-13 1-13 1-9 13-12 18-5C32 2 50 2 53 13c9-3 17 3 15 10 7 1 7 8-1 8z';

function Clouds() {
  return (
    <>
      <svg className="sky__cloud" viewBox="0 0 76 32" fill="#fff">
        <path d={CLOUD} />
      </svg>
      <svg className="sky__cloud sky__cloud--far" viewBox="0 0 76 32" fill="#fff">
        <path d={CLOUD} />
      </svg>
    </>
  );
}

function Birds() {
  return (
    <svg className="sky__birds" viewBox="0 0 90 40" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round">
      {[
        [10, 22],
        [28, 12],
        [40, 24],
        [56, 8],
        [72, 18],
      ].map(([x, y], i) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <path d="M-6-2q4-3 6 2 2-5 6-2" className="sky__wing" style={{ animationDelay: `${-i * 0.23}s` }} />
        </g>
      ))}
    </svg>
  );
}

/** Mount Qasioun, with the houses that climb its foot lit after sunset. */
const LAMPS = Array.from({ length: 70 }, (_, i) => ({ x: Math.round(seeded(i + 300) * 1400), y: Math.round(118 + seeded(i + 400) * 60) }));

function Mountain({ lit }: { lit: boolean }) {
  return (
    <svg className="sky__far" viewBox="0 0 1400 200" preserveAspectRatio="xMidYMax slice">
      <path
        d="M0 200V96c60-6 108-26 172-40 70-15 120 4 186-14 74-20 118-36 196-32 66 3 96 26 158 30 84 6 122-22 206-18 78 4 110 34 186 36 92 2 142-26 296-6v148z"
        fill="var(--sky-far)"
      />
      {lit && (
        <g fill="#ffdf9e">
          {LAMPS.map((l, i) => (
            <circle key={i} cx={l.x} cy={l.y} r={i % 4 ? 0.9 : 1.4} opacity={0.35 + (i % 3) * 0.2} />
          ))}
        </g>
      )}
    </svg>
  );
}

/** Flat roofs either side of the great mosque: its hall, the gable, the dome and two of its minarets. */
const HOUSES = (() => {
  let d = 'M0 170';
  let x = 0;
  for (let i = 0; x < 1400; i++) {
    const w = 18 + Math.round(seeded(i + 11) * 34);
    const h = 16 + Math.round(seeded(i + 31) * 26);
    d += `V${170 - h}H${Math.min(1400, x + w)}`;
    x += w;
  }
  return `${d}V170Z`;
})();

const WINDOWS = Array.from({ length: 34 }, (_, i) => ({ x: Math.round(seeded(i + 500) * 1390), y: 152 + (i % 3) * 5 })).filter((w) => w.x < 496 || w.x > 910);

function City({ lit }: { lit: boolean }) {
  return (
    <svg className="sky__near" viewBox="0 0 1400 170" preserveAspectRatio="xMidYMax slice">
      <g fill="var(--sky-near)">
        <path d={HOUSES} />
        {/* the hall and its gable */}
        <path d="M498 170v-42h404v42zM636 130v-24l54-22 54 22v24z" />
        {/* the dome of the eagle */}
        <path d="M664 90V72h52v18zM660 73c-6-24 12-38 30-46 18 8 36 22 30 46z" />
        <path d="M689 28V14h2v14zM690 5a4.500 4.500 0 1 0 3.600 7.200 3.700 3.700 0 0 1-3.600-7.200z" />
        {/* west minaret */}
        <path d="M466 170V74h-4v-6h4V46h-3v-5h4l11-30 11 30h4v5h-3v22h4v6h-4v96zM477 12V3h2v9z" />
        {/* the minaret of Jesus */}
        <path d="M912 170V82h-5v-6h5V54h4v-5h-3v-4h5l10-33 10 33h5v4h-3v5h4v22h5v6h-5v88zM927 13V4h2v9z" />
        {/* a small dome, cypresses, palms */}
        <path d="M1086 140v-10h6q2-20 22-26 20 6 22 26h6v10z" />
        <path d="M246 150c-8-18-5-44 0-60 5 16 8 42 0 60zM264 152c-6-14-4-34 0-46 4 12 6 32 0 46zM1204 152c-9-20-5-48 0-66 5 18 9 46 0 66z" />
        <path d="M1002 170c2-24 1-42-3-58l5-1c5 17 6 36 5 59zM1001 112c-10-10-24-9-32 1 11-4 21-2 28 2-11 0-18 6-21 17 8-9 16-13 25-12 6-12 18-17 32-13-7-10-21-10-29-1 3-9 12-15 23-14-11-8-26-2-26 20z" />
      </g>
      {lit && (
        <g fill="#ffd98a">
          {WINDOWS.map((w, i) => (
            <rect key={i} x={w.x} y={w.y} width="3" height="5" rx="1.500" opacity={0.5 + (i % 3) * 0.2} />
          ))}
          {[520, 548, 576, 604, 776, 804, 832, 860].map((x) => (
            <path key={x} d={`M${x} 158v-12q0-5 5-7 5 2 5 7v12z`} opacity=".85" />
          ))}
          <path d="M682 160v-22q0-7 8-11 8 4 8 11v22z" />
          <rect x="475" y="50" width="6" height="9" rx="3" />
          <rect x="925" y="58" width="6" height="10" rx="3" />
        </g>
      )}
    </svg>
  );
}
