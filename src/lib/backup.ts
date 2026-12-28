import { handToPhone, onPhone } from './native';
import type { DayLog, PageState } from './scheduler';
import type { Settings } from '../store/store';

export interface BackupData {
  settings: Settings;
  pages: Record<number, PageState>;
  log: Record<string, DayLog>;
  pendingHalf: number | null;
  seenStories: string[];
  readTales: string[];
}

const KIND = 'fusaifisa-backup';

export function serialize(data: BackupData, now = new Date()): string {
  return JSON.stringify({ kind: KIND, version: 1, exportedAt: now.toISOString(), data }, null, 1);
}

/** Throws an Arabic message the UI can show as-is. */
export function parse(text: string): BackupData {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error('الملف ليس نسخة احتياطية صالحة (JSON غير مقروء).');
  }
  const o = json as { kind?: string; data?: BackupData };
  if (o?.kind !== KIND || !o.data) throw new Error('هذا الملف ليس نسخة من وِرد.');
  const { settings, pages, log } = o.data;
  if (typeof settings !== 'object' || typeof pages !== 'object' || typeof log !== 'object') {
    throw new Error('النسخة ناقصة: لا تحتوي على الإعدادات أو الصفحات.');
  }
  for (const [p, s] of Object.entries(pages)) {
    const n = Number(p);
    if (!(n >= 1 && n <= 604) || typeof s?.nextDue !== 'string') {
      throw new Error(`بيانات الصفحة ${p} غير صالحة.`);
    }
  }
  return {
    settings,
    pages,
    log,
    pendingHalf: o.data.pendingHalf ?? null,
    seenStories: Array.isArray(o.data.seenStories) ? o.data.seenStories : [],
    readTales: Array.isArray(o.data.readTales) ? o.data.readTales : [],
  };
}

/** Resolves to whether the file was kept: on a phone the person may change their mind while choosing its place. */
export async function download(data: BackupData): Promise<boolean> {
  const blob = new Blob([serialize(data)], { type: 'application/json' });
  const name = `wird-${new Date().toISOString().slice(0, 10)}.json`;
  if (onPhone) return handToPhone('save', blob, name);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  return true;
}
