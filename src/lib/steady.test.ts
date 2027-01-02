import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { hosts, HOSTS } from './files';
import { Steady } from './steady';

/** The parts of an <audio> that matter here, played by hand. */
class FakeAudio extends EventTarget {
  asked: string[] = [];
  currentTime = 0;
  ended = false;
  error: unknown = null;
  answer: () => Promise<void> = () => Promise.resolve();
  get src() {
    return this.asked.at(-1) ?? '';
  }
  set src(url: string) {
    this.asked.push(url);
    this.currentTime = 0;
    this.ended = false;
    this.error = null;
  }
  play = vi.fn(() => {
    this.ended = false;
    return this.answer();
  });
  pause = vi.fn();
  say(event: string) {
    this.dispatchEvent(new Event(event));
  }
  heard(at: number) {
    this.say('loadedmetadata');
    this.say('playing');
    this.currentTime = at;
    this.say('timeupdate');
  }
  breaks() {
    this.error = { code: 2 };
    this.say('error');
  }
  finishes() {
    this.ended = true;
    this.say('pause');
    this.say('ended');
  }
}

let el: FakeAudio;
let states: string[];
let ended: number;
let steady: Steady;

beforeEach(() => {
  hosts.best = 0;
  vi.useFakeTimers();
  el = new FakeAudio();
  states = [];
  ended = 0;
  steady = new Steady(el as unknown as HTMLAudioElement, { onState: (s) => states.push(s), onEnded: () => ended++ });
});
afterEach(() => {
  steady.stop();
  vi.useRealTimers();
});

const [main, spare] = HOSTS;

it('plays an ayah through', () => {
  steady.play('A/112001.mp3');
  expect(el.asked).toEqual([`${main}/A/112001.mp3`]);
  el.heard(1);
  el.finishes();
  expect(states).toEqual(['waiting', 'playing']);
  expect(ended).toBe(1);
  vi.advanceTimersByTime(60_000);
  expect(el.asked).toHaveLength(1);
});

it('asks the other host when the connection breaks, and goes on from the same place', () => {
  steady.play('A/112001.mp3');
  el.heard(4.2);
  el.breaks();
  expect(states.at(-1)).toBe('trying');
  vi.advanceTimersByTime(1000);
  expect(el.src).toBe(`${spare}/A/112001.mp3`);
  el.say('loadedmetadata');
  expect(el.currentTime).toBe(4.2);
  el.say('playing');
  expect(states.at(-1)).toBe('playing');
});

it('asks again when the download hangs without an error', () => {
  steady.play('A/112001.mp3');
  vi.advanceTimersByTime(10_000);
  expect(el.src).toBe(`${spare}/A/112001.mp3`);
});

it('leaves a slow download alone as long as it moves', () => {
  steady.play('A/112001.mp3');
  for (let i = 0; i < 20; i++) {
    vi.advanceTimersByTime(3000);
    el.say('progress');
  }
  expect(el.asked).toHaveLength(1);
});

it('stays with the host that answered', () => {
  steady.play('A/112001.mp3');
  el.breaks();
  vi.advanceTimersByTime(1000);
  el.heard(1);
  el.finishes();
  steady.play('A/112002.mp3');
  expect(el.src).toBe(`${spare}/A/112002.mp3`);
});

it('gives up after a while, and the play button starts over from the same place', () => {
  steady.play('A/112001.mp3');
  el.heard(3);
  for (let i = 0; i < 40 && states.at(-1) !== 'lost'; i++) {
    el.breaks();
    vi.advanceTimersByTime(20_000);
  }
  expect(states.at(-1)).toBe('lost');
  const before = el.asked.length;
  vi.advanceTimersByTime(300_000);
  expect(el.asked).toHaveLength(before);

  steady.resume();
  expect(el.asked).toHaveLength(before + 1);
  el.say('loadedmetadata');
  expect(el.currentTime).toBe(3);
});

it('does nothing more once paused', () => {
  steady.play('A/112001.mp3');
  el.breaks();
  steady.pause();
  expect(states.at(-1)).toBe('paused');
  vi.advanceTimersByTime(60_000);
  expect(el.asked).toHaveLength(1);
});

it('goes on after a pause without asking for the file again', () => {
  steady.play('A/112001.mp3');
  el.heard(2);
  steady.pause();
  steady.resume();
  expect(el.asked).toHaveLength(1);
  expect(el.play).toHaveBeenCalledTimes(2);
});

it('starts a hung ayah over when paused and pressed again', () => {
  steady.play('A/112001.mp3');
  steady.pause();
  steady.resume();
  expect(el.asked).toHaveLength(2);
});

it('repeats an ayah without asking for the file again', () => {
  steady.play('A/112001.mp3');
  el.heard(5);
  el.finishes();
  steady.again();
  expect(el.asked).toHaveLength(1);
  expect(el.currentTime).toBe(0);
  expect(el.play).toHaveBeenCalledTimes(2);
});

it('waits for a press when the browser does not allow sound', async () => {
  el.answer = () => Promise.reject(Object.assign(new Error(), { name: 'NotAllowedError' }));
  steady.play('A/112001.mp3');
  await vi.advanceTimersByTimeAsync(0);
  expect(states.at(-1)).toBe('paused');
  await vi.advanceTimersByTimeAsync(60_000);
  expect(el.asked).toHaveLength(1);
});

it('notices when something else pauses it, such as a phone call', () => {
  steady.play('A/112001.mp3');
  el.heard(2);
  el.say('pause');
  expect(states.at(-1)).toBe('paused');
});

it('shows that it waits when the sound runs out in the middle', () => {
  steady.play('A/112001.mp3');
  el.heard(2);
  el.say('waiting');
  expect(states.at(-1)).toBe('waiting');
});
