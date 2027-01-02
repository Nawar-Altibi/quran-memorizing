import { useEffect, useRef, useState } from 'react';
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react';
import { buzz } from '../lib/hooks';
import './lamp.css';

const HANG = { type: 'spring', stiffness: 24, damping: 0.75, restDelta: 0.02, restSpeed: 0.02 } as const;

/**
 * The lantern of the day on its chain. It hangs like a real one: a breeze moves it now and then,
 * and a finger can push it. `light` is 0 when out, part of the way while the wird is under way, 1 when done.
 * `size` is one unit of its drawing on the screen and `chain` is in those units.
 */
export function Lamp({ light, size, chain, falling }: { light: number; size: number; chain: number; falling?: boolean }) {
  const turn = useMotionValue(0);
  const ref = useRef<HTMLSpanElement>(null);
  const still = useReducedMotion();
  const held = useRef(false);
  const [seen, setSeen] = useState(false);
  // its light moves with it
  const drift = useTransform(turn, (a) => a * -2);

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting));
    io.observe(ref.current!);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (still || !seen) return;
    let id = 0;
    const breeze = (first = false) => {
      if (!held.current && Math.abs(turn.get()) < 1.5)
        animate(turn, 0, { ...HANG, velocity: (Math.random() > 0.5 ? 1 : -1) * (first ? 26 : 8 + Math.random() * 10) });
      id = window.setTimeout(breeze, 9000 + Math.random() * 6000);
    };
    breeze(true);
    return () => {
      clearTimeout(id);
      turn.stop();
    };
  }, [seen, still, turn]);

  // a push: the lamp follows the finger around the point it hangs from, then swings itself out
  const grab = (e: React.PointerEvent) => {
    if (still) return;
    const box = ref.current!.getBoundingClientRect();
    const px = box.left + box.width / 2;
    const reach = box.height * 0.8;
    const from = e.clientX;
    let last = { x: e.clientX, at: e.timeStamp, v: 0 };
    held.current = true;
    turn.stop();
    const angle = (x: number) => Math.max(-42, Math.min(42, (-Math.atan2(x - px, reach) * 180) / Math.PI));
    const move = (m: PointerEvent) => {
      const v = (m.clientX - last.x) / Math.max(1, m.timeStamp - last.at);
      last = { x: m.clientX, at: m.timeStamp, v };
      if (Math.abs(m.clientX - from) > 4) turn.set(angle(m.clientX));
    };
    const up = () => {
      held.current = false;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      buzz(8);
      const tapped = Math.abs(last.x - from) <= 4;
      animate(turn, 0, { ...HANG, velocity: tapped ? (from < px ? -80 : 80) : Math.max(-190, Math.min(190, -last.v * 120)) });
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };

  return (
    <span
      ref={ref}
      className={`lamp-hang ${light > 0 ? 'is-lit' : ''} ${light >= 1 ? 'is-full' : ''} ${falling ? 'is-falling' : ''}`}
      style={{ width: 48 * size, height: (chain + 68) * size }}
      aria-hidden="true"
    >
      <motion.i className="lamp-hang__glow" style={{ x: drift, top: (chain + 42) * size, width: size * 156, height: size * 156 }} />
      <motion.svg
        viewBox={`-24 0 48 ${chain + 68}`}
        style={{ rotate: turn }}
        onPointerDown={grab}
        onClick={(e) => {
          // pushing the lamp is not pressing the arch behind it
          e.preventDefault();
          e.stopPropagation();
        }}
      >
        <path d={`M0 0v${chain}`} className="lamp__line" />
        <LampBody y={chain - 57} />
      </motion.svg>
    </span>
  );
}

function LampBody({ y = 0 }: { y?: number }) {
  return (
    <g transform={`translate(0 ${y})`}>
      <circle cy="59" r="3" className="lamp__line" />
      <path d="M0 62c7 3 10 7 11 12h-22c1-5 4-9 11-12z" className="lamp__metal" />
      <path d="M-11 74h22l5 20-7 18h-18l-7-18z" className="lamp__glass" />
      <path d="M0 84c4 5 6 9 6 13a6 6 0 0 1-12 0c0-4 2-8 6-13z" className="lamp__flame" />
      <path d="M-4 74l-3 20 3 18M4 74l3 20-3 18M-16 94h32" className="lamp__line" />
      <path d="M-9 112h18l-3 6h-12zM0 118v6" className="lamp__metal lamp__line" />
    </g>
  );
}

/** The lantern on its own, for the week and for small marks. */
export function LampMark({ lit }: { lit: boolean }) {
  return (
    <svg viewBox="-20 54 40 72" className={`lamp-mark ${lit ? 'is-lit is-full' : ''}`} aria-hidden="true">
      <LampBody />
    </svg>
  );
}
