/** The arch as numbers: one drawing for every size. All measures are in the units of its own viewBox. */
export interface Geo {
  w: number;
  h: number;
  /** the two sides of the opening */
  x0: number;
  x1: number;
  /** the crown, and the floor the tiles stand on */
  top: number;
  base: number;
  /** how wide the striped stone is */
  band: number;
}

export const COLS = 5;
/** Twenty pages make the wall; what a longer juz has more rises above it. */
export const WALL = 20;

/** You stand inside it: its stones are the two sides of the phone. */
export const phoneGeo = (h: number, top: number): Geo => ({ w: 390, h, x0: 31, x1: 359, top, base: h - 8, band: 31 });
/** The open arch of the gallery, beside the words. */
export const galleryGeo = (h: number): Geo => ({ w: 500, h, x0: 42, x1: 458, top: 44, base: h - 10, band: 42 });
export const MINI: Geo = { w: 112, h: 150, x0: 12, x1: 100, top: 12, base: 150, band: 10 };
export const MINI_WIDE: Geo = { w: 172, h: 230, x0: 18, x1: 154, top: 18, base: 230, band: 15 };

const f = (n: number) => +n.toFixed(2);
type Point = [number, number];

export interface Shape {
  geo: Geo;
  cx: number;
  cell: number;
  /** where the sides begin to lean in */
  spring: number;
  /** the top of the tiled wall */
  sill: number;
  opening: string;
  /** each course on both sides, from the floor to the key stone */
  stones: string[];
}

const made = new Map<string, Shape>();

export function shapeOf(geo: Geo): Shape {
  const key = Object.values(geo).join();
  let s = made.get(key);
  if (!s) made.set(key, (s = draw(geo)));
  return s;
}

function draw(geo: Geo): Shape {
  const { x0, x1, top, base, band } = geo;
  const span = x1 - x0;
  const r = span * 0.62;
  const spring = top + Math.sqrt(r * r - (r - span / 2) ** 2);
  const cx = (x0 + x1) / 2;
  const cell = span / COLS;
  const opening = `M${x0} ${f(base)}V${f(spring)}A${f(r)} ${f(r)} 0 0 1 ${cx} ${f(top)}A${f(r)} ${f(r)} 0 0 1 ${x1} ${f(spring)}V${f(base)}Z`;

  const courses = 6;
  const wedges = 8;
  const stones: string[] = [];
  const add = (pts: Point[]) => {
    const side = (mirror: boolean) => 'M' + pts.map(([x, y]) => `${f(mirror ? 2 * cx - x : x)} ${f(y)}`).join('L') + 'Z';
    stones.push(side(false) + side(true));
  };
  const step = (base - spring) / courses;
  for (let i = 0; i < courses; i++) {
    const y = base - i * step;
    add([[x0 - band, y], [x0, y], [x0, y - step], [x0 - band, y - step]]);
  }
  const ox = x0 + r;
  const inner = Math.acos((cx - ox) / r);
  const outer = Math.acos((cx - ox) / (r + band));
  const at = (radius: number, end: number, u: number): Point => {
    const a = Math.PI + (end - Math.PI) * u;
    return [ox + radius * Math.cos(a), spring - radius * Math.sin(a)];
  };
  for (let i = 0; i < wedges; i++) {
    const u = i / wedges;
    const v = (i + 1) / wedges;
    const m = (u + v) / 2;
    add([at(r, inner, u), at(r, inner, m), at(r, inner, v), at(r + band, outer, v), at(r + band, outer, m), at(r + band, outer, u)]);
  }
  return { geo, cx, cell, spring, sill: base - (WALL / COLS) * cell, opening, stones };
}

/** Tiles are laid like a wall: from the floor up, right to left; a short top row is centred. */
export function cellOf(k: number, count: number, { geo, cell }: Shape) {
  const row = Math.floor(k / COLS);
  const inRow = Math.min(COLS, count - row * COLS);
  const shift = inRow === 1 ? 2 : inRow === 3 ? 1 : 0;
  const col = COLS - 1 - shift - (k % COLS);
  return { row, col, x: geo.x0 + (col + 0.5) * cell, y: geo.base - (row + 0.5) * cell };
}

/** The outline of an opening on its own, 300 by 384: windows on the tales are cut to it. */
export const WINDOW: Geo = { w: 300, h: 384, x0: 34, x1: 266, top: 30, base: 376, band: 22 };
export const COVER_PATH = shapeOf(WINDOW).opening;
