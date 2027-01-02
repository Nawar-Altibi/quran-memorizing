/** One recital of one ayah: which ayah of the page, and which repetition, from 1. */
export interface Turn {
  i: number;
  round: number;
}

/** What is recited after `t`, or null when the page is done. */
export function after({ i, round }: Turn, o: { count: number; repeat: number; loop: boolean }): Turn | null {
  if (round < o.repeat) return { i, round: round + 1 };
  if (i + 1 < o.count) return { i: i + 1, round: 1 };
  return o.loop ? { i: 0, round: 1 } : null;
}
