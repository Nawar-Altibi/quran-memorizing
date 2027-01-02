/** Two hosts with the very same files: the second is asked when the first does not answer. */
export const HOSTS = ['https://everyayah.com/data', 'https://mirrors.quranicaudio.com/everyayah'];
/** `best` is the one that answered last, shared by every page. */
export const hosts = { best: 0 };

/** How long to wait before each new try, after a broken connection. When they run out the listener has to press play. */
export const DELAYS = [300, 1000, 2000, 3000, 4000, 4000, 4000, 4000, 4000];
/** A file that gives no sign of life for this long is asked for again; a little longer each time. */
export const patience = (tries: number) => 6000 + 2000 * tries;

/** Every try was used up. */
export class Lost extends Error {}

/**
 * The bytes of a file, as they arrive. A connection that drops or hangs is taken up again from the same byte, at the
 * other host. `onTrouble` hears true while it is being tried again, and false when bytes arrive.
 */
export async function* bytesOf(path: string, signal: AbortSignal, onTrouble: (t: boolean) => void): AsyncGenerator<Uint8Array<ArrayBuffer>> {
  let host = hosts.best;
  let got = 0;
  let tries = 0;
  let fine = false;
  for (let asks = 1; ; asks++) {
    const url = `${HOSTS[host]}/${path}`;
    const ask = new AbortController();
    const end = () => ask.abort();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const alive = () => {
      clearTimeout(timer);
      timer = setTimeout(end, patience(tries));
    };
    signal.addEventListener('abort', end);
    try {
      signal.throwIfAborted();
      alive();
      const res = await fetch(url, { signal: ask.signal, headers: got ? { Range: `bytes=${got}-` } : {} });
      if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);
      let skip = res.status === 206 ? 0 : got;
      const reader = res.body.getReader();
      for (;;) {
        alive();
        const { done, value } = await reader.read();
        clearTimeout(timer); // the time the listener of these bytes takes does not count
        if (done) {
          // a file that came in parts is not kept by the service worker, so it is asked for whole
          if (asks > 1) void fetch(url).then((r) => r.blob()).catch(() => {});
          return;
        }
        const part = value.subarray(skip);
        skip -= value.length - part.length;
        if (!part.length) continue;
        got += part.length;
        tries = 0;
        hosts.best = host;
        if (!fine) onTrouble(!(fine = true));
        yield part;
      }
    } catch (e) {
      if (signal.aborted) throw e;
    } finally {
      clearTimeout(timer);
      signal.removeEventListener('abort', end);
    }
    if (tries >= DELAYS.length) throw new Lost();
    fine = false;
    onTrouble(true);
    await rest(DELAYS[tries++], signal);
    host = (host + 1) % HOSTS.length;
  }
}

/** Waits, but not once the connection is back. */
function rest(ms: number, signal: AbortSignal) {
  return new Promise<void>((done, no) => {
    const end = (f: () => void) => () => {
      clearTimeout(timer);
      globalThis.removeEventListener?.('online', back);
      signal.removeEventListener('abort', stop);
      f();
    };
    const back = end(done);
    const stop = end(() => no(signal.reason));
    const timer = setTimeout(back, ms);
    globalThis.addEventListener?.('online', back);
    signal.addEventListener('abort', stop);
  });
}
