import { expect, it } from 'vitest';
import { after } from './order';

const walk = (o: { count: number; repeat: number; loop: boolean }, steps = 20) => {
  const out: string[] = [];
  for (let p: { i: number; round: number } | null = { i: 0, round: 1 }; p && out.length < steps; p = after(p, o)) out.push(`${p.i}.${p.round}`);
  return out.join(' ');
};

it('recites each ayah as often as asked, then the next', () => {
  expect(walk({ count: 3, repeat: 1, loop: false })).toBe('0.1 1.1 2.1');
  expect(walk({ count: 2, repeat: 3, loop: false })).toBe('0.1 0.2 0.3 1.1 1.2 1.3');
});

it('starts the page again when looping', () => {
  expect(walk({ count: 2, repeat: 1, loop: true }, 5)).toBe('0.1 1.1 0.1 1.1 0.1');
});

it('moves on when the number of repetitions was lowered in the middle', () => {
  expect(after({ i: 0, round: 4 }, { count: 2, repeat: 1, loop: false })).toEqual({ i: 1, round: 1 });
});
