import { forwardRef, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { motion, type HTMLMotionProps } from 'motion/react';
import { useSkyTone } from '../lib/hooks';
import type { Stage } from '../lib/stage';
import { Arch, BareArch, STARS, type ArchProps } from './Arch';
import { COLS, WALL } from './arch-shape';
import { Lamp } from './Lamp';
import './scene.css';

interface Props extends Omit<ArchProps, 'geo'> {
  stage: Stage;
  /** the lamp in the crown; without it the arch is empty */
  light?: number | null;
  falling?: boolean;
  /** the whole arch is a way to somewhere */
  to?: string;
  /** a title that stands in the sky of the arch, and a line under it; what has no room there comes under the floor */
  words?: ReactNode;
  sub?: ReactNode;
  /** how far down something else hangs in the crown, in px from its top */
  hung?: number;
  /** what else is inside the arch, in the units of its own drawing times --u */
  inside?: ReactNode;
  /** how a finger moves the arch aside */
  moved?: HTMLMotionProps<'div'>;
  /** on a phone: the two corners beside the crown */
  corners?: ReactNode;
  /** in the gallery: the arch beside this one leads here */
  next?: string;
  /** under the floor on a phone, beside the arch in the gallery */
  children: ReactNode;
  className?: string;
}

/**
 * The room of this app. On a phone you stand inside the great arch and its stones are the sides of the screen;
 * on a wide screen it is a gallery: the arch, the next one waiting beside it, and words on the plaster.
 */
export const Scene = forwardRef<HTMLDivElement, Props>(function Scene({ stage, light = null, falling, to, words, sub, hung, inside, moved, corners, next, children, className = '', ...arch }, ref) {
  const { wide, geo, u, width, height } = stage;
  const cell = (geo.x1 - geo.x0) / COLS;
  const sky = geo.base - Math.ceil(Math.max(WALL, arch.tiles.length) / COLS) * cell - geo.top; // a long juz rises higher
  const room = sky / (wide ? 413 : 313.6); // how much of the full sky there is
  const size = (wide ? 2 : 1.55) * u * Math.max(0.66, Math.min(1, room));
  const chain = Math.max(wide ? 24 : 14, (wide ? 48 : 44) * Math.min(1, room * room));
  const taken = hung ?? (light === null ? 76 * u : (chain + 68) * size);
  const [said, place, fits] = useRoom((sky - 24) * u - taken, words, sub);
  const drawing = <Arch geo={geo} deep={!!words} {...arch} />;
  return (
    <div className={`scene ${wide ? 'scene--wide' : ''} ${className}`} style={{ '--u': `${u}px`, '--arch-w': `${width}px`, '--arch-h': `${height}px` } as CSSProperties}>
      <div className="scene__gallery">
        {wide && (
          <div className="scene__next" aria-hidden={next ? undefined : true}>
            {next ? <Link to={next} aria-label="الأقواس الأخرى"><BareArch geo={geo} /></Link> : <BareArch geo={geo} />}
            <BareArch geo={geo} />
          </div>
        )}
        <motion.div className="scene__arch" ref={ref} {...moved}>
          {to ? <Link to={to} className="scene__way">{drawing}</Link> : drawing}
          <Blink stage={stage} night={arch.period} />
          {light !== null && (
            <div className="scene__hook" style={{ top: geo.top * u }}>
              <Lamp light={light} size={size} chain={chain} falling={falling} />
            </div>
          )}
          {words && (
            <div ref={said} className={`scene__words ${fits.title ? '' : 'is-out'} ${fits.sub ? '' : 'is-short'}`} style={{ bottom: height - (geo.top + sky - 24) * u + Math.min(26 * u, place) }}>
              <div>{words}</div>
              {sub && <div>{sub}</div>}
            </div>
          )}
          {inside}
        </motion.div>
        {corners}
      </div>
      <i className="scene__floor" aria-hidden="true" />
      <div className="scene__text">
        {words && !(fits.title && fits.sub) && (
          <div className="scene__below">
            {!fits.title && words}
            {!fits.sub && sub}
          </div>
        )}
        {children}
      </div>
    </div>
  );
});

/** Whether the words fit between what hangs in the crown and the top of the wall, and how much is left under them. */
function useRoom(free: number, words: ReactNode, sub: ReactNode) {
  const ref = useRef<HTMLDivElement>(null);
  const [[title, line], set] = useState([0, 0]);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => set((was) => {
      const now = Array.from(el.children, (c) => (c as HTMLElement).offsetHeight);
      return was[0] === now[0] && was[1] === (now[1] ?? 0) ? was : [now[0], now[1] ?? 0];
    });
    read();
    const ro = new ResizeObserver(read);
    for (const c of el.children) ro.observe(c);
    return () => ro.disconnect();
  }, [words, sub]);
  const fits = { title: title <= free, sub: title + line <= free };
  return [ref, Math.max(4, (free - title - (fits.sub ? line : 0)) * 0.4), fits] as const;
}

/** A few of the stars blink. They are apart from the drawing so that only they are painted again. */
function Blink({ stage, night }: { stage: Stage; night?: ArchProps['period'] }) {
  const tone = useSkyTone();
  const dark = night ? ['fajr', 'maghrib', 'isha'].includes(night) : tone.night;
  if (!dark) return null;
  const { geo, u } = stage;
  const k = (geo.x1 - geo.x0) / 232;
  const tall = (geo.base - 4 * k * 46.4 - geo.top) / (313.6 * ((geo.x1 - geo.x0) / 328));
  return (
    <span className="scene__stars" aria-hidden="true">
      {STARS.filter((_, i) => i % 2 === 0).map(([x, y, r], i) => (
        <i key={x} style={{ left: (geo.x0 + (x - 34) * k) * u, top: (geo.top + (y - 30) * k * 0.8 * tall) * u, width: r * 3.4 * u, height: r * 3.4 * u, animationDelay: `${-i * 0.9}s` }} />
      ))}
    </span>
  );
}
