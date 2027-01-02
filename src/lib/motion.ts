/** The app's own way of moving. The same curves stand in app/tokens.css for what moves by CSS. */
export const OUT = 'cubic-bezier(0.2, 0.85, 0.25, 1)';
export const SPRING = 'linear(0, 0.142, 0.381, 0.6, 0.764, 0.873, 0.939, 0.975, 0.993, 1.001, 1.004, 1.004, 1.003, 1.002, 1.001, 1.001, 1, 1, 1, 1, 1)';
export const BOUNCE =
  'linear(0, 0.102, 0.312, 0.547, 0.756, 0.916, 1.021, 1.077, 1.096, 1.091, 1.072, 1.05, 1.028, 1.012, 1, 0.994, 0.991, 0.991, 0.992, 0.995, 0.997, 0.999, 1, 1.001, 1.001, 1.001, 1.001, 1.001, 1)';

/** The same two springs for Motion, which can be caught half way: they settle in about half of `ms`. */
export const spring = (ms: number, bouncy = false) => {
  const k = 900 / ms;
  return { type: 'spring', stiffness: (bouncy ? 210 : 170) * k * k, damping: (bouncy ? 17 : 22) * k } as const;
};

export const OUT_CURVE = [0.2, 0.85, 0.25, 1] as const;

export const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Plays once over what is there. For a reader who asked for less motion nothing travels: at most it fades in. */
export function play(el: Element | null | undefined, frames: Keyframe[], ms: number, easing = OUT, more: KeyframeAnimationOptions = {}) {
  if (!el) return undefined;
  if (!still()) return el.animate(frames, { duration: ms, easing, fill: 'backwards', ...more });
  return frames[0].opacity === undefined ? undefined : el.animate([{ opacity: frames[0].opacity }, { opacity: frames.at(-1)!.opacity ?? 1 }], { duration: 140, fill: 'backwards' });
}

const STAR = 'M0-50 14.64-35.36H35.36V-14.64L50 0 35.36 14.64V35.36H14.64L0 50-14.64 35.36H-35.36V14.64L-50 0-35.36-14.64V-35.36H-14.64Z';

/** Small stars that fly off something finished. `x` and `y` are inside `host`, which must be positioned. */
export function sparks(host: HTMLElement | null, x: number, y: number, n: number, colours: string[], far: number, size: number) {
  if (!host || still()) return;
  for (let i = 0; i < n; i++) {
    const s = document.createElement('i');
    const z = size * (0.6 + Math.random() * 0.8);
    s.setAttribute('aria-hidden', 'true');
    s.innerHTML = `<svg viewBox="-50 -50 100 100" width="${z}" height="${z}" style="display:block"><path d="${STAR}" style="fill:${colours[i % colours.length]}"/></svg>`;
    s.style.cssText = `position:absolute;z-index:6;left:${x - z / 2}px;top:${y - z / 2}px;pointer-events:none`;
    host.appendChild(s);
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.5;
    const r = far * (0.55 + Math.random() * 0.6);
    const at = (k: number, turn: number, scale: number) => `translate(${Math.cos(a) * r * k}px, ${Math.sin(a) * r * k}px) rotate(${turn}deg) scale(${scale})`;
    s.animate(
      [
        { transform: at(0, 0, 0.3), opacity: 1 },
        { transform: at(1, 150, 1), opacity: 1, offset: 0.6 },
        { transform: at(1.12, 210, 0.2), opacity: 0 },
      ],
      { duration: 760 + Math.random() * 240, easing: OUT, fill: 'forwards' },
    ).onfinish = () => s.remove();
  }
}
