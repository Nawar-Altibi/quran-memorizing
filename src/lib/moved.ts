import { saveOf, useStore, type AppState, type GuideState } from '../store/store';
import { adopt, decode, type SaveData } from './sync';

// The site used to live on GitHub Pages, and a browser never shows one address what another has saved.
// So the page left there (moved/index.html) sends the old save along, after the #, which no server sees.
const OLD = 'https://nawar-altibi.github.io';
const MARK = '#moved=';

interface Arrival {
  save: SaveData;
  guide: GuideState | null;
}

export function unpack(hash: string): Arrival | null {
  if (!hash.startsWith(MARK)) return null;
  try {
    const { state } = JSON.parse(decodeURIComponent(hash.slice(MARK.length)));
    return { save: decode(JSON.stringify(state)), guide: state.guide ?? null };
  } catch {
    return null;
  }
}

/** Joined as a device meeting an account is: nothing from either side is lost, and what is here already wins. */
export function join(here: AppState, { save, guide }: Arrival) {
  const joined = adopt(save, saveOf(here));
  const place = here.guide ?? guide;
  return { ...joined, guide: place && !joined.pages[place.page] ? place : null, owner: here.owner };
}

/** Call before the first screen: the router reads the same part of the address. */
export function receive() {
  const { hash } = location;
  if (!hash.startsWith(MARK)) return;
  history.replaceState(null, '', location.pathname); // what someone memorized shouldn't stay in the history
  const arrival = unpack(hash);
  if (!arrival) return;
  const known = document.referrer.startsWith(`${OLD}/`);
  if (known || confirm('وصل مع هذا الرابط حفظٌ من عنوان وِرد القديم. هل تضيفه إلى حفظك هنا؟')) {
    useStore.setState((here) => join(here, arrival));
  }
}
