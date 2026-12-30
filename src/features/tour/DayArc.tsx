import { useEffect, useId } from 'react';
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react';
import { ar } from '../../lib/quran';
import { hijriDay, moonPath, type Period } from '../../lib/sky';

const W = 300;
const xAt = (t: number) => 284 - t * 268; // east on the right, as the sun goes over the app's own sky
const yAt = (t: number) => 60 - Math.sin(t * Math.PI) * 42;
const PATH = 'M' + Array.from({ length: 41 }, (_, i) => `${xAt(i / 40).toFixed(1)} ${yAt(i / 40).toFixed(1)}`).join('L');

/** How far the tour has gone, told by the light itself: the sun crosses, reddens, and leaves its path to the moon. */
export function DayArc({ step, hours }: { step: number; hours: Period[] }) {
  const id = useId();
  const still = useReducedMotion();
  const last = hours.length - 1;
  const t = useMotionValue(step / last);
  const x = useTransform(t, xAt);
  const y = useTransform(t, yAt);
  const passed = useTransform(x, (v) => W - v);

  useEffect(() => {
    const going = animate(t, step / last, { duration: still ? 0 : 1.4, ease: [0.4, 0, 0.2, 1] });
    return () => going.stop();
  }, [t, step, last, still]);

  const moon = step > 0 && (hours[step] === 'isha' || hours[step] === 'fajr');
  const low = hours[step] === 'maghrib' || step === 0;
  return (
    <svg className="day-arc" viewBox={`0 0 ${W} 74`} role="img" aria-label={`الخطوة ${ar(step + 1)} من ${ar(hours.length)}`}>
      <clipPath id={id}>
        <motion.rect y="0" height="74" x={x} width={passed} />
      </clipPath>
      <path d={PATH} className="day-arc__way" />
      <path d={PATH} className="day-arc__gone" clipPath={`url(#${id})`} />
      {hours.map((_, i) => (
        <circle key={i} cx={xAt(i / last)} cy={yAt(i / last)} r="3" className={`day-arc__stop ${i < step ? 'is-gone' : ''}`} />
      ))}
      <motion.g style={{ x, y }}>
        <g className={`day-arc__sun ${low ? 'is-low' : ''} ${moon ? 'is-away' : ''}`}>
          <circle r="19" opacity=".22" />
          <circle r="13" opacity=".3" />
          <circle r="8.500" />
        </g>
        <g className={`day-arc__moon ${moon ? '' : 'is-away'}`}>
          <circle r="17" opacity=".16" />
          <path d={moonPath(hijriDay(), 9.5)} />
        </g>
      </motion.g>
    </svg>
  );
}
