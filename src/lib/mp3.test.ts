import { expect, it } from 'vitest';
import { soundStart } from './mp3';

const text = (s: string) => [...s].map((c) => c.charCodeAt(0));
/** MPEG 1 layer 3, 128 kb/s, 44.1 kHz: frames of 417 bytes. */
const frame = (inside = '') => {
  const f = new Uint8Array(417);
  f.set([0xff, 0xfb, 0x90, 0x00]);
  f.set(text(inside), 36);
  return [...f];
};
/** MPEG 2 layer 3, 64 kb/s, 22.05 kHz: frames of 208 bytes. */
const low = (inside = '') => {
  const f = new Uint8Array(208);
  f.set([0xff, 0xf3, 0x80, 0x00]);
  f.set(text(inside), 21);
  return [...f];
};
const id3 = (size: number) => [...text('ID3'), 3, 0, 0, (size >> 21) & 127, (size >> 14) & 127, (size >> 7) & 127, size & 127, ...new Array<number>(size).fill(0)];
const at = (...parts: number[][]) => soundStart(Uint8Array.from(parts.flat()))?.at;

it('reads the sample rate', () => {
  expect(soundStart(Uint8Array.from([...frame(), ...frame()]))?.hz).toBe(44_100);
  expect(soundStart(Uint8Array.from([...low(), ...low()]))?.hz).toBe(22_050);
});

it('starts at the first byte of a bare file', () => {
  expect(at(frame(), frame(), frame())).toBe(0);
});

it('passes over the card a file may start with, which holds no sound', () => {
  expect(at(frame('Info'), frame(), frame())).toBe(417);
  expect(at(frame('Xing'), frame(), frame())).toBe(417);
  expect(at(low('Info'), low(), low())).toBe(208);
});

it('passes over names and pictures', () => {
  expect(at(id3(300), frame(), frame())).toBe(310);
  expect(at(id3(300), frame('Info'), frame())).toBe(310 + 417);
});

it('says when it needs more of the file', () => {
  expect(soundStart(Uint8Array.from(id3(5000).slice(0, 2000)))).toBeNull();
});

it('leaves a file it does not understand as it is', () => {
  expect(at(new Array<number>(900).fill(7))).toBe(0);
});
