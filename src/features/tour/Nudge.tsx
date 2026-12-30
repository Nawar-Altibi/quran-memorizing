import { useLayoutEffect, useState, type RefObject } from 'react';

/** A soft ring over the thing to press, until it is pressed. It only points: the finger goes through it. */
export function Nudge({ within, target, wait = 700 }: { within: RefObject<HTMLElement | null>; target: string; wait?: number }) {
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);
  useLayoutEffect(() => {
    const find = () => {
      const box = within.current;
      const el = box?.querySelector(target);
      if (!box || !el) return setAt(null);
      const a = box.getBoundingClientRect();
      const b = el.getBoundingClientRect();
      setAt({ x: b.left - a.left + b.width / 2, y: b.top - a.top + b.height / 2 });
    };
    setAt(null);
    const id = setTimeout(find, wait); // once the scene has settled in its place
    window.addEventListener('resize', find);
    return () => {
      clearTimeout(id);
      window.removeEventListener('resize', find);
    };
  }, [within, target, wait]);
  return at && <i className="nudge" style={{ left: at.x, top: at.y }} aria-hidden="true" />;
}
