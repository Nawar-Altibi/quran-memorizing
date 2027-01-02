import { bytesOf, Lost } from './files';
import { soundStart } from './mp3';
import type { Turn } from './order';
import type { Sound } from './steady';

export interface Piece extends Turn {
  path: string; // within a host: see HOSTS in files.ts
}

/** Seconds made ready beyond what is heard. */
const AHEAD = 30;
/** Bytes at either end of a file, enough to see how long it is silent there. */
const HEAD = 16_384;
/** Bytes to gather before the voice sets off, two or three seconds: with less it would stumble on a slow connection. */
const START = 40_960;

/** Samples that an mp3 decoder lags behind. */
const DELAY = 529;

const TYPE = 'audio/mpeg';

interface Span {
  piece: Piece;
  from: number;
  to: number; // where the next one begins; Infinity while it arrives
}

/**
 * Plays the ayahs as one unbroken recording. Each file is laid right where the one before it ends, so nothing has to
 * be opened between two ayahs: a pause is only heard where the reciter made one. An iPhone has no MediaSource and
 * is served by Steady.
 */
export class Joined {
  static can() {
    // the last one stands for a browser new enough for the rest of this file
    return !!globalThis.MediaSource?.isTypeSupported(TYPE) && 'changeType' in SourceBuffer.prototype && 'throwIfAborted' in AbortSignal.prototype;
  }

  private media: MediaSource | null = null;
  private buffer: SourceBuffer | null = null;
  private url = '';
  private spans: Span[] = [];
  private now: Span | null = null;
  private work = new AbortController(); // the filling under way
  private rest: Piece | null = null; // what was not fetched when the connection was lost
  private whole = { path: '', parts: [] as Uint8Array<ArrayBuffer>[], hz: 44_100 }; // the last file, for its repetitions
  private wanted = false;
  private dry = true; // nothing to hear right now
  private trouble = false;
  private state: Sound = 'paused';
  private edge: ReturnType<typeof setTimeout> | undefined;
  private moved: (() => void) | null = null;
  private off: () => void;

  constructor(
    private el: HTMLAudioElement,
    private on: {
      onState: (s: Sound) => void;
      onPiece: (p: Piece) => void;
      onEnded: () => void;
      /** this browser cannot join these files */
      onUnable: (p: Piece) => void;
      after: (p: Piece) => Piece | null;
    },
  ) {
    const events: Record<string, () => void> = {
      playing: () => {
        this.dry = false;
        this.look();
        this.show();
      },
      waiting: () => {
        this.dry = true;
        if (this.rest && this.wanted) this.fill(this.rest);
        this.show();
      },
      timeupdate: () => this.look(),
      // a phone call or the headset; not the end, nor a pause that was already taken back
      pause: () => {
        if (this.wanted && !el.ended && !el.error && el.paused) this.pause();
      },
      ended: () => {
        if (this.wanted) this.on.onEnded();
      },
      error: () => {
        if (this.wanted && this.now) this.unable(this.now.piece);
      },
    };
    for (const e in events) el.addEventListener(e, events[e]);
    this.off = () => {
      for (const e in events) el.removeEventListener(e, events[e]);
    };
  }

  play(piece: Piece) {
    this.clear();
    this.wanted = true;
    this.dry = true;
    this.trouble = false;
    const media = (this.media = new MediaSource());
    this.el.src = this.url = URL.createObjectURL(media);
    media.addEventListener(
      'sourceopen',
      () => {
        if (media !== this.media) return;
        this.buffer = media.addSourceBuffer(TYPE);
        this.fill(piece);
      },
      { once: true },
    );
    this.on.onPiece(piece);
    this.begin();
    this.show();
  }

  resume() {
    this.wanted = true;
    if (this.rest) this.fill(this.rest);
    this.begin();
    this.show();
  }

  pause() {
    this.wanted = false;
    this.el.pause();
    this.show();
  }

  stop() {
    this.pause();
    this.clear();
  }

  /** The repetitions or the loop changed: what was made ready after the present ayah may be wrong now. */
  replan() {
    const at = this.spans.indexOf(this.now!);
    if (at < 0 || this.now!.to === Infinity) return;
    const next = this.on.after(this.now!.piece);
    const ready = this.spans[at + 1]?.piece;
    if (ready && next && ready.i === next.i && ready.round === next.round && at + 2 === this.spans.length) return;
    this.spans.length = at + 1;
    this.fill(next);
  }

  dispose() {
    this.off();
    this.stop();
    this.el.removeAttribute('src');
  }

  private clear() {
    this.work.abort();
    clearTimeout(this.edge);
    URL.revokeObjectURL(this.url);
    this.media = this.buffer = this.now = this.rest = null;
    this.spans = [];
  }

  private begin() {
    this.el.play().catch((e: Error) => {
      if (e?.name === 'NotAllowedError' && this.wanted) this.pause(); // sound needs a press first
    });
  }

  private show() {
    const s: Sound = this.wanted ? (!this.dry ? 'playing' : this.trouble && !this.ready() ? 'trying' : 'waiting') : this.rest && this.dry ? 'lost' : 'paused';
    if (s === this.state) return;
    this.state = s;
    this.on.onState(s);
  }

  private unable(piece: Piece) {
    this.stop();
    this.on.onUnable(piece);
  }

  /** Which ayah is being heard. */
  private look() {
    const t = this.el.currentTime + 0.02;
    const now = this.spans.findLast((s) => s.from <= t) ?? null;
    if (now && now !== this.now) {
      this.now = now;
      this.on.onPiece(now.piece);
    }
    clearTimeout(this.edge);
    if (now && now.to < t + 1 && !this.el.paused) this.edge = setTimeout(() => this.look(), Math.max(20, (now.to - t) * 1000));
    this.moved?.();
  }

  /** Lays `piece` and all that follows it, staying a little ahead of the voice. */
  private async fill(piece: Piece | null) {
    this.work.abort();
    const { signal } = (this.work = new AbortController());
    this.rest = null;
    let next = piece;
    try {
      for (; next; next = this.on.after(next)) {
        while (this.spans.length && this.end() - this.el.currentTime > AHEAD) await this.move(signal);
        await this.lay(next, signal);
      }
      await this.idle(signal);
      if (this.media?.readyState === 'open') this.media.endOfStream();
    } catch (e) {
      if (signal.aborted) return;
      if (!(e instanceof Lost)) return this.unable(next!);
      this.rest = next;
      // what is ready is still heard; then it is tried once more
      if (!this.dry) return;
      this.wanted = false;
      this.el.pause();
      this.show();
    }
  }

  /** There is something to hear, though the element did not set off yet. */
  private ready() {
    return this.end() > this.el.currentTime + 0.3;
  }

  /** Where the laid pieces end. One that did not arrive whole does not count. */
  private end() {
    return this.spans.findLast((s) => s.to < Infinity)?.to ?? 0;
  }

  private async lay(piece: Piece, signal: AbortSignal) {
    const buffer = this.buffer!;
    await this.idle(signal);
    const from = this.end();
    this.spans = this.spans.filter((s) => s.to < Infinity);
    const { buffered } = buffer;
    // other than the silence at the end of the piece before, which is laid over
    if (buffered.length && buffered.end(buffered.length - 1) > from + 0.15) {
      buffer.remove(from, Infinity);
      await this.idle(signal);
    }
    const span: Span = { piece, from, to: Infinity };
    const fresh = this.whole.path !== piece.path;
    let { hz } = this.whole;
    const source = fresh ? bytesOf(piece.path, signal, (t) => this.troubled(t)) : this.whole.parts;
    let parts: Uint8Array<ArrayBuffer>[] = [];
    let laid = 0;
    let begun = !fresh; // the names and the card at its start were taken off
    const flush = async (last = false) => {
      if (!begun) {
        const all = await joinedBytes(parts);
        const start = soundStart(all) ?? (last ? { at: 0, hz } : null);
        if (!start) return;
        hz = start.hz;
        parts = [all.subarray(start.at)];
        begun = true;
      }
      if (!laid) {
        // the first frames of an mp3 decode to silence, which would be a hole in the middle of the echo
        const lead = from ? (await silence(parts)).start : 0;
        signal.throwIfAborted();
        buffer.changeType(TYPE); // a new file, whose format may differ
        buffer.timestampOffset = Math.max(0, from - lead);
        buffer.appendWindowStart = from;
        this.spans.push(span);
      }
      while (laid < parts.length) await this.append(parts[laid++], signal);
    };
    let size = 0; // gathered and not laid yet
    for await (const part of source) {
      parts.push(part);
      size += part.length;
      if (size < (this.dry ? START : laid ? 0 : HEAD)) continue;
      await flush();
      size = 0;
    }
    await flush(true);
    this.whole = { path: piece.path, parts, hz };
    // the next one is laid over the silence that fills the last frame, and over the decoder's delay, which comes on top
    const { end } = await silence(parts);
    const tail = end && end + DELAY / hz;
    signal.throwIfAborted();
    span.to = Math.max(from, buffer.buffered.end(buffer.buffered.length - 1) - tail);
    this.look();
  }

  private troubled(t: boolean) {
    this.trouble = t;
    this.show();
  }

  private async append(part: Uint8Array<ArrayBuffer>, signal: AbortSignal) {
    for (;;) {
      await this.idle(signal);
      try {
        this.buffer!.appendBuffer(part);
        return await this.idle(signal);
      } catch (e) {
        if ((e as Error).name !== 'QuotaExceededError') throw e;
      }
      // full: make room by what was heard already
      const heard = this.el.currentTime - 10;
      if (heard > 0) this.buffer!.remove(0, heard);
      else await this.move(signal);
    }
  }

  /** Until the buffer is free for the next step. */
  private idle(signal: AbortSignal) {
    return new Promise<void>((done, no) => {
      const buffer = this.buffer;
      if (signal.aborted || !buffer) return no(signal.reason);
      if (!buffer.updating) return done();
      const end = (f: () => void) => () => {
        buffer.removeEventListener('updateend', free);
        buffer.removeEventListener('error', bad);
        signal.removeEventListener('abort', stop);
        f();
      };
      const free = end(done);
      const bad = end(() => no(new Error('this file cannot be joined')));
      const stop = end(() => no(signal.reason));
      buffer.addEventListener('updateend', free);
      buffer.addEventListener('error', bad);
      signal.addEventListener('abort', stop);
    });
  }

  /** Until the voice has moved on a little. */
  private move(signal: AbortSignal) {
    return new Promise<void>((done, no) => {
      const stop = () => no(signal.reason);
      signal.addEventListener('abort', stop, { once: true });
      this.moved = () => {
        signal.removeEventListener('abort', stop);
        this.moved = null;
        done();
      };
    });
  }
}

const joinedBytes = async (parts: Uint8Array<ArrayBuffer>[]) => new Uint8Array(await new Blob(parts).arrayBuffer());

/** How long a file is completely silent at its two ends, in seconds: an artefact of mp3, two frames at most. */
async function silence(parts: Uint8Array<ArrayBuffer>[]) {
  const file = new Blob(parts);
  const quiet = async (b: Blob, end: boolean) => {
    try {
      const sound = (await new OfflineAudioContext(1, 1, 44_100).decodeAudioData(await b.arrayBuffer())).getChannelData(0);
      const loud = (x: number) => Math.abs(x) > 1e-4;
      const at = end ? sound.length - 1 - sound.findLastIndex(loud) : sound.findIndex(loud);
      return at < 0 || at === sound.length ? 0 : Math.min(0.11, at / 44_100);
    } catch {
      return 0;
    }
  };
  const [start, end] = await Promise.all([quiet(file.slice(0, HEAD), false), quiet(file.slice(-HEAD), true)]);
  return { start, end };
}
