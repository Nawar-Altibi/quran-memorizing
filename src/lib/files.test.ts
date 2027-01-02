import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { bytesOf, hosts, HOSTS, Lost } from './files';

const FILE = Uint8Array.from({ length: 10 }, (_, i) => i);
const asked: { url: string; range: string | null }[] = [];
type Act = 'whole' | 'breaks' | 'hangs' | 'refuses' | 'missing' | 'ignores range';

/** A host that sends the file in two halves, and misbehaves as told, one act for each request. */
function serve(...acts: Act[]) {
  vi.stubGlobal('fetch', async (url: string, init: RequestInit = {}) => {
    const range = new Headers(init.headers).get('range');
    asked.push({ url, range });
    const act = acts.shift() ?? 'whole';
    const gone = new Promise<never>((_, no) => init.signal?.addEventListener('abort', () => no(new Error('aborted'))));
    gone.catch(() => {});
    if (act === 'refuses') throw new TypeError('Failed to fetch');
    if (act === 'missing') return new Response('', { status: 404 });
    const from = range && act !== 'ignores range' ? Number(range.match(/\d+/)![0]) : 0;
    const rest = FILE.slice(from);
    const half = Math.ceil(rest.length / 2);
    let sent = 0;
    const body = new ReadableStream<Uint8Array>({
      async pull(c) {
        if (sent++ === 0) return c.enqueue(rest.slice(0, half));
        if (act === 'breaks') throw new TypeError('network error');
        if (act === 'hangs') await gone;
        if (sent === 2 && half < rest.length) return c.enqueue(rest.slice(half));
        c.close();
      },
    }, { highWaterMark: 0 });
    return new Response(body, { status: from ? 206 : 200 });
  });
}

async function read(signal = new AbortController().signal) {
  const trouble: boolean[] = [];
  const got: number[] = [];
  const reading = (async () => {
    for await (const part of bytesOf('A/112001.mp3', signal, (t) => trouble.push(t))) got.push(...part);
  })();
  reading.catch(() => {});
  for (let i = 0; i < 120; i++) await vi.advanceTimersByTimeAsync(1000);
  const error = await reading.then(() => null, (e) => e);
  return { got, trouble, error };
}

beforeEach(() => {
  vi.useFakeTimers();
  hosts.best = 0;
  asked.length = 0;
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('reads a file through', async () => {
  serve('whole');
  expect(await read()).toEqual({ got: [...FILE], trouble: [false], error: null });
  expect(asked).toEqual([{ url: `${HOSTS[0]}/A/112001.mp3`, range: null }]);
});

it('goes on from where a broken download stopped, at the other host', async () => {
  serve('breaks', 'whole');
  const r = await read();
  expect(r.got).toEqual([...FILE]);
  expect(r.trouble).toEqual([false, true, false]);
  expect(asked[1]).toEqual({ url: `${HOSTS[1]}/A/112001.mp3`, range: 'bytes=5-' });
  expect(hosts.best).toBe(1);
});

it('does not wait forever for a download that hangs', async () => {
  serve('hangs', 'whole');
  expect((await read()).got).toEqual([...FILE]);
});

it('skips what it has when the host sends the file from its start again', async () => {
  serve('breaks', 'ignores range');
  expect((await read()).got).toEqual([...FILE]);
});

it('asks for the whole file once more after a resumed download, so that it is kept for offline', async () => {
  serve('breaks', 'whole', 'whole');
  await read();
  expect(asked).toHaveLength(3);
  expect(asked[2].range).toBeNull();
});

it('tries the other host when a file is missing', async () => {
  serve('missing', 'whole');
  expect((await read()).got).toEqual([...FILE]);
});

it('gives up in the end', async () => {
  serve(...Array<Act>(50).fill('refuses'));
  const r = await read();
  expect(r.error).toBeInstanceOf(Lost);
  expect(asked.length).toBeLessThan(12);
});

it('stops asking once told to', async () => {
  serve(...Array<Act>(50).fill('refuses'));
  const c = new AbortController();
  setTimeout(() => c.abort(), 500);
  const r = await read(c.signal);
  expect(r.error).not.toBeNull();
  expect(r.error).not.toBeInstanceOf(Lost);
  expect(asked.length).toBeLessThan(3);
});
