import { forwardRef, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { motion, type HTMLMotionProps } from 'motion/react';
import { useSkyTone } from '../lib/hooks';
import type { Stage } from '../lib/stage';
import { Arch, BareArch, STARS, type ArchProps } from './Arch';
import { Lamp } from './Lamp';
import './scene.css';

interface Props extends Omit<ArchProps, 'geo'> {
  stage: Stage;
  /** the lamp in the crown; without it the arch is empty */
  light?: number | null;
  falling?: boolean;
  /** the whole arch is a way to somewhere */
  to?: string;
  /** words that stand in the sky of the arch */
  words?: ReactNode;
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
export const Scene = forwardRef<HTMLDivElement, Props>(function Scene({ stage, light = null, falling, to, words, inside, moved, corners, next, children, className = '', ...arch }, ref) {
  const { wide, geo, u, width, height } = stage;
  const room = (geo.base - 4 * ((geo.x1 - geo.x0) / 5) - geo.top) / (wide ? 413 : 313.6); // how much of the full sky there is
  const size = (wide ? 2 : 1.55) * u * Math.max(0.66, Math.min(1, room));
  const chain = Math.max(24, (wide ? 48 : 44) * Math.min(1, room * room));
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
          {words && <div className="scene__words" style={{ bottom: height - (geo.base - 4 * ((geo.x1 - geo.x0) / 5)) * u + 50 * u * Math.max(0.2, Math.min(1, room * 1.6 - 0.6)) }}>{words}</div>}
          {inside}
        </motion.div>
        {corners}
      </div>
      <i className="scene__floor" aria-hidden="true" />
      <div className="scene__text">{children}</div>
    </div>
  );
});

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
