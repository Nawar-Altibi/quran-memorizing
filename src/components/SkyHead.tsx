import type { ReactNode } from 'react';
import { useTop } from '../lib/hooks';
import type { Period } from '../lib/sky';
import { Sky } from './Sky';

const day: Period[] = ['duha', 'zuhr', 'asr'];

/** The name of a screen, written in the sky of its own hour. */
export function SkyHead({ title, text, period, end, orb, className = '', children }: { title: string; text?: ReactNode; period: Period; end?: ReactNode; orb?: boolean; className?: string; children?: ReactNode }) {
  useTop(period);
  return (
    <header className={`sky-head ${day.includes(period) ? 'is-day' : ''} ${className}`}>
      <Sky period={period} orb={orb} />
      <div className="sky-head__text">
        <div className="rise">
          <h1>{title}</h1>
          {text && <p>{text}</p>}
        </div>
      </div>
      {end && <div className="sky-head__end">{end}</div>}
      {children}
    </header>
  );
}
