import { describe, expect, it } from 'vitest';
import { adopt, decode, merge, same, type SaveData } from './sync';
import { afterMemorize, importedPages, type PageState } from './scheduler';
import { defaultSettings } from '../store/store';

const D = '2026-12-23';
const at = (h: number) => Date.UTC(2026, 11, 23, h);
const save = (p: Partial<SaveData> = {}): SaveData => ({
  settings: { ...defaultSettings, onboarded: true },
  settingsAt: 0,
  pages: {},
  removed: {},
  log: {},
  pendingHalf: null,
  seenStories: [],
  readTales: [],
  epoch: 0,
  ...p,
});
const page = (h: number, more: Partial<PageState> = {}): PageState => ({ ...afterMemorize('good', D), at: at(h), ...more });

describe('merge', () => {
  it('keeps what each device did', () => {
    const phone = save({ pages: { 604: page(8) }, log: { [D]: { newPages: [604], reviewed: [], passages: 3 } }, readTales: ['amr'] });
    const laptop = save({ pages: { 603: page(9) }, log: { [D]: { newPages: [603], reviewed: [604] } }, readTales: ['ubayy'] });
    const m = merge(phone, laptop);
    expect(Object.keys(m.pages)).toEqual(['603', '604']);
    expect(m.log[D]).toEqual({ newPages: [604, 603], reviewed: [604], passages: 3 });
    expect(m.readTales).toEqual(['amr', 'ubayy']);
  });
  it('gives the same result either way round, and again', () => {
    const a = save({ pages: { 1: page(8), 2: page(12, { strength: 4 }) }, removed: { 3: at(9) }, log: { [D]: { newPages: [1], reviewed: [2] } }, settingsAt: 5 });
    const b = save({ pages: { 2: page(10), 3: page(7) }, removed: { 1: at(6) }, log: { [D]: { newPages: [3], reviewed: [], halfPage: 9 } }, seenStories: ['x'] });
    const m = merge(a, b);
    expect(same(m, merge(b, a))).toBe(true);
    expect(same(merge(m, a), m)).toBe(true);
    expect(same(merge(m, b), m)).toBe(true);
    expect(m.pages[2].strength).toBe(4);
  });
  it('a page taken out stays out until it is memorized again', () => {
    const out = save({ removed: { 5: at(10) } });
    expect(merge(out, save({ pages: { 5: page(9) } })).pages[5]).toBeUndefined();
    const back = merge(out, save({ pages: { 5: page(11) } }));
    expect(back.pages[5]).toBeDefined();
    expect(back.removed[5]).toBeUndefined();
  });
  it('a start-over reaches the other devices instead of being undone by them', () => {
    const over = save({ epoch: at(12) });
    const old = save({ pages: { 5: page(9) } });
    expect(merge(old, over).pages).toEqual({});
    expect(merge(over, old).pages).toEqual({});
  });
  it('drops a half page that was finished elsewhere', () => {
    expect(merge(save({ pendingHalf: 5 }), save({ pages: { 5: page(9) } })).pendingHalf).toBeNull();
  });
  it('compares saves from before changes were timed', () => {
    const { at: _, ...old } = page(9);
    expect(merge(save({ pages: { 5: old } }), save({ pages: { 5: page(9, { strength: 3 }) } })).pages[5].strength).toBe(3);
  });
});

describe('adopt', () => {
  const account = save({ settings: { ...defaultSettings, onboarded: true, name: 'قديم' }, settingsAt: 10, pages: { 600: page(3, { strength: 5 }) } });
  it('never loses the account to a new device, whatever happened there', () => {
    const device = save({ epoch: at(20), settingsAt: at(20), removed: { 600: at(20) }, settings: { ...defaultSettings, onboarded: true, name: 'جديد' } });
    const m = adopt(device, account);
    expect(m.pages[600].strength).toBe(5);
    expect(m.settings.name).toBe('قديم');
  });
  it('keeps the account settings even from a save that never timed them', () => {
    const old = save({ settings: { ...defaultSettings, onboarded: true, name: 'قديم' } });
    expect(adopt(save({ settings: defaultSettings }), old).settings.name).toBe('قديم');
  });
  it('brings the device pages along', () => {
    expect(Object.keys(adopt(save({ pages: { 604: page(8) } }), account).pages)).toEqual(['600', '604']);
  });
  it('trusts what the account knows of a page over a page ticked as known', () => {
    expect(adopt(save({ pages: importedPages([600], D) }), account).pages[600].strength).toBe(5);
  });
  it('takes the device settings when the account never finished setting up', () => {
    const empty = save({ settings: defaultSettings, settingsAt: 10 });
    expect(adopt(save({ settingsAt: 1 }), empty).settings.onboarded).toBe(true);
  });
});

describe('decode', () => {
  it('round-trips and refuses anything else', () => {
    const s = save({ pages: { 5: page(9) } });
    expect(same(decode(JSON.stringify(s)), s)).toBe(true);
    expect(() => decode('{}')).toThrow();
    expect(() => decode('null')).toThrow();
  });
});
