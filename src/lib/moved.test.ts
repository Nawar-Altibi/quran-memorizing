import { describe, expect, it } from 'vitest';
import { join, unpack } from './moved';
import { afterMemorize, type PageState } from './scheduler';
import { defaultSettings, saveOf, useStore, type AppState } from '../store/store';

const D = '2026-12-23';
const at = (h: number) => Date.UTC(2026, 11, 23, h);
const page = (h: number, more: Partial<PageState> = {}): PageState => ({ ...afterMemorize('good', D), at: at(h), ...more });
const blank = useStore.getInitialState();
const state = (p: Partial<AppState>): AppState => ({ ...blank, ...p });
const settled = { ...defaultSettings, onboarded: true };

/** What the old address sends: the store as it was persisted there. */
const sent = (p: Partial<AppState>) =>
  '#moved=' + encodeURIComponent(JSON.stringify({ state: { ...saveOf(state(p)), guide: p.guide ?? null, owner: p.owner ?? null, inviteAt: 1 }, version: 1 }));

describe('moving from the old address', () => {
  it('a fresh device continues where the old address stopped', () => {
    const old = { settings: { ...settled, name: 'سلمى', dailyNew: 2 }, settingsAt: 5, pages: { 604: page(8) }, log: { [D]: { newPages: [604], reviewed: [] } }, epoch: 7, owner: 'someone' };
    const now = join(blank, unpack(sent(old))!);
    expect(now.settings).toMatchObject({ name: 'سلمى', dailyNew: 2, onboarded: true });
    expect(now.pages).toEqual(old.pages);
    expect(now.log).toEqual(old.log);
    expect(now.owner).toBeNull(); // the sign-in itself did not travel
  });

  it('keeps what was already done here, and opening the old address again changes nothing', () => {
    const here = state({ settings: { ...settled, name: 'هنا' }, settingsAt: 9, pages: { 603: page(12), 604: page(13, { strength: 4 }) }, removed: { 602: at(14) }, owner: 'me' });
    const link = sent({ settings: { ...settled, name: 'هناك' }, settingsAt: 99, pages: { 601: page(7), 602: page(7), 604: page(8) } });
    const once = { ...here, ...join(here, unpack(link)!) };
    expect(Object.keys(once.pages)).toEqual(['601', '603', '604']); // 602 was taken out here later
    expect(once.pages[604].strength).toBe(4);
    expect(once.settings.name).toBe('هنا');
    expect(once.owner).toBe('me');
    expect(join(once, unpack(link)!)).toMatchObject({ pages: once.pages, settings: once.settings, log: once.log });
  });

  it('brings the place reached inside a page', () => {
    const guide = { page: 600 } as AppState['guide'];
    expect(join(blank, unpack(sent({ settings: settled, guide }))!).guide).toEqual(guide);
  });

  it('ignores ordinary addresses and unreadable ones', () => {
    for (const h of ['', '#/', '#/mushaf', '#moved=', '#moved=%7B', '#moved=%E0%A4%A', '#moved=null', '#moved=%7B%22state%22%3A%7B%7D%7D']) expect(unpack(h)).toBeNull();
  });
});
