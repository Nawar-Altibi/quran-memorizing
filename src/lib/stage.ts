import { useSyncExternalStore } from 'react';
import { galleryGeo, phoneGeo, type Geo } from '../components/arch-shape';
import { RAIL } from './hooks';

export interface Stage {
  /** the gallery with its rail, or a phone you stand inside */
  wide: boolean;
  geo: Geo;
  /** what one unit of the drawing is on the screen */
  u: number;
  /** the arch on the screen */
  width: number;
  height: number;
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/**
 * How big the great arch may be here. Its width follows the screen and its tiles follow the width; what gives
 * way on a short screen is the sky, so that the button under the arch is always in sight.
 * `foot` is what has to stay visible below it on a phone; `text` is how wide the words beside it want to be.
 */
function measure(vw: number, vh: number, safe: number, wide: boolean, foot: number, text: number): Stage {
  if (!wide) {
    const width = Math.min(vw, 460);
    const u = width / 390;
    const top = (safe + 20) / u;
    const h = clamp((vh - foot) / u, top + 425, top + 610);
    return { wide, geo: phoneGeo(h, top), u, width, height: h * u };
  }
  const tall = clamp(vh - 72, 660, 900) - 28;
  const width = Math.min(tall / 1.6, vw - 116 - text - (vw < 1180 ? 84 : 120));
  const u = width / 500;
  const h = clamp(tall / u, 640, 980);
  return { wide, geo: galleryGeo(h), u, width, height: h * u };
}

const on = (f: () => void) => {
  window.addEventListener('resize', f);
  return () => window.removeEventListener('resize', f);
};

/** The height that stays when a browser's bars come and go, so the arch never jumps under a finger. */
const size = () => `${document.documentElement.clientWidth} ${document.documentElement.clientHeight} ${matchMedia(RAIL).matches ? 1 : 0}`;

const made = new Map<string, Stage>();

export function useStage(foot = 196, text = 0): Stage {
  const [w, h, wide] = useSyncExternalStore(on, size).split(' ').map(Number);
  const safe = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--safe-t')) || 0;
  const words = text || (w >= 1180 ? 440 : w >= 960 ? 350 : 300);
  const key = [w, h, safe, wide, foot, words].join();
  let s = made.get(key);
  if (!s) made.set(key, (s = measure(w, h, safe, !!wide, foot, words)));
  return s;
}
