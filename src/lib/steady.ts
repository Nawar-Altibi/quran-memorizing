/** Two hosts with the very same files: the second is asked when the first does not answer. */
export const HOSTS = ['https://everyayah.com/data', 'https://mirrors.quranicaudio.com/everyayah'];

/** How long to wait before each new try, after a broken connection. When they run out the listener has to press play. */
const DELAYS = [300, 1000, 2000, 4000, 8000, 12000];
/** A file that gives no sign of life for this long is asked for again; a little longer each time. */
const patience = (tries: number) => 6000 + 2000 * tries;

/** waiting: for the sound to arrive. trying: it broke off, asking again. lost: tried enough. */
export type Sound = 'waiting' | 'playing' | 'trying' | 'paused' | 'lost';

/**
 * An audio element that does not fall silent for good. A phone's connection drops and hangs, and the element itself
 * then stays quiet forever: with an error, or with none at all. This one asks again, from where the voice stopped.
 */
export class Steady {
  /** the host that answered last, shared by every page */
  static host = 0;

  private path = '';
  private host = 0;
  private at = 0; // the last second heard
  private from = 0; // where the current try began
  private tries = 0;
  private wanted = false;
  private sound = false; // the element has something to play right now
  private state: Sound = 'paused';
  private timer: ReturnType<typeof setTimeout> | undefined;
  private off: () => void;

  constructor(
    private el: HTMLAudioElement,
    private on: { onState: (s: Sound) => void; onEnded: () => void },
  ) {
    const events: Record<string, () => void> = {
      playing: () => {
        this.sound = true;
        Steady.host = this.host;
        this.alive();
        if (this.wanted) this.become('playing');
      },
      waiting: () => {
        this.sound = false;
        if (this.state === 'playing' && this.wanted) this.become('waiting');
      },
      progress: () => this.alive(),
      timeupdate: () => {
        const t = el.currentTime;
        if (t <= this.at) return;
        this.at = t;
        if (t > this.from + 1) this.tries = 0;
        this.alive();
      },
      loadedmetadata: () => {
        if (this.at > 0) el.currentTime = this.at;
        this.alive();
      },
      // a phone call or the headset; not the end of the file, nor a pause that was already taken back
      pause: () => {
        if (this.wanted && !el.ended && !el.error && el.paused !== false) this.pause();
      },
      error: () => {
        this.sound = false;
        if (this.wanted) this.retry(DELAYS[this.tries]);
      },
      ended: () => {
        clearTimeout(this.timer);
        this.on.onEnded();
      },
    };
    const online = () => {
      if (this.wanted && this.state === 'trying') this.ask();
    };
    for (const e in events) el.addEventListener(e, events[e]);
    globalThis.addEventListener?.('online', online);
    this.off = () => {
      for (const e in events) el.removeEventListener(e, events[e]);
      globalThis.removeEventListener?.('online', online);
    };
  }

  /** `path` is the file within a host, such as «Alafasy_128kbps/112001.mp3». */
  play(path: string) {
    this.path = path;
    this.host = Steady.host;
    this.at = 0;
    this.tries = 0;
    this.wanted = true;
    this.become('waiting');
    this.ask();
  }

  /** The same file from its start. It is here already, so the connection does not matter. */
  again() {
    if (!this.sound) return this.play(this.path);
    this.at = 0;
    this.from = 0;
    this.el.currentTime = 0;
    this.begin();
  }

  resume() {
    this.wanted = true;
    this.tries = 0;
    if (this.sound) return this.begin();
    this.become('waiting');
    this.ask();
  }

  pause() {
    this.wanted = false;
    clearTimeout(this.timer);
    this.el.pause();
    this.become('paused');
  }

  stop() {
    this.pause();
    this.sound = false;
  }

  dispose() {
    this.off();
    this.stop();
    this.el.removeAttribute?.('src');
  }

  private become(s: Sound) {
    if (s === this.state) return;
    this.state = s;
    this.on.onState(s);
  }

  private ask() {
    this.sound = false;
    this.from = this.at;
    this.el.src = `${HOSTS[this.host]}/${this.path}`;
    this.begin();
  }

  private begin() {
    this.alive();
    this.el.play().catch((e: Error) => {
      // sound needs a press first. Anything else reaches the error event
      if (e?.name === 'NotAllowedError' && this.wanted) this.pause();
    });
  }

  /** Something arrived or was heard: count the silence from now. */
  private alive() {
    if (!this.wanted || (this.state === 'trying' && this.el.error)) return;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.retry(0), patience(this.tries));
  }

  private retry(delay: number | undefined) {
    clearTimeout(this.timer);
    if (delay === undefined || this.tries >= DELAYS.length) {
      this.wanted = false;
      this.sound = false;
      this.el.pause();
      return this.become('lost');
    }
    this.tries++;
    this.become('trying');
    this.timer = setTimeout(() => {
      this.host = (this.host + 1) % HOSTS.length;
      this.ask();
    }, delay);
  }
}
