import { useId, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { spring } from '../lib/motion';

/** One choice out of a few; the thumb slides to it. */
export function Pick<T extends string | number>({
  value,
  onChange,
  options,
  label,
  role = 'radio',
  down,
}: {
  value: T;
  onChange: (v: T) => void;
  options: [T, ReactNode][];
  label: string;
  role?: 'radio' | 'tab';
  /** one under the other, for a narrow side panel */
  down?: boolean;
}) {
  const id = useId();
  return (
    <div className={`pick ${down ? 'pick--down' : ''}`} role={role === 'tab' ? 'tablist' : 'radiogroup'} aria-label={label}>
      {options.map(([v, text]) => {
        const on = v === value;
        return (
          <button key={String(v)} type="button" role={role} {...(role === 'tab' ? { 'aria-selected': on } : { 'aria-checked': on })} className={on ? 'is-on' : ''} onClick={() => onChange(v)}>
            {on && <motion.span layoutId={id} className="pick__thumb" transition={spring(520)} />}
            <span>{text}</span>
          </button>
        );
      })}
    </div>
  );
}
