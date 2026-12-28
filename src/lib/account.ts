import { create } from 'zustand';
import { useStore } from '../store/store';
import { onPhone } from './native';

/** What the screens need to know about the account. The Firebase code itself loads only when used. */
export interface Account {
  user: { uid: string; email: string } | null;
  sync: 'idle' | 'busy' | 'offline' | 'error';
  syncedAt: number | null;
}

export const useAccount = create<Account>(() => ({ user: null, sync: 'idle', syncedAt: null }));

type Cloud = typeof import('./cloud');
let cloud: Promise<Cloud> | null = null;

/** Call early wherever a sign-in button shows: Safari only opens the Google window straight from a tap. */
export function loadCloud(): Promise<Cloud> {
  cloud ??= import('./cloud').catch((e) => {
    cloud = null; // offline on the first try; allow another
    throw e;
  });
  return cloud;
}

/** On launch: only people who already have an account load it. */
export function startCloud() {
  if (!useStore.getState().owner) return;
  loadCloud().catch(() => {
    useAccount.setState({ sync: 'offline' });
    window.addEventListener('online', startCloud, { once: true });
  });
}

/** Google refuses to sign people in inside the browsers built into chat and social apps. */
export const inAppBrowser = () => !onPhone && /FBAN|FBAV|Instagram|Snapchat|musical_ly|TikTok|; wv\)/i.test(navigator.userAgent);

/** null when the person simply changed their mind. */
export function accountError(e: unknown): string | null {
  const code = (e as { code?: string })?.code ?? '';
  if (/popup-closed-by-user|cancelled-popup-request|user-cancelled|SIGN_IN_CANCELED/.test(code)) return null;
  if (code === 'other-account') return 'الحفظ على هذا الجهاز مرتبط بحساب آخر. ادخل بالحساب نفسه، أو اختر «البدء من جديد» أولًا.';
  if (code === 'auth/user-mismatch') return 'اخترت حسابًا آخر. اختر الحساب الذي دخلت به.';
  if (code === 'auth/popup-blocked') return 'منع المتصفح نافذة Google. اسمح بالنوافذ المنبثقة لهذا الموقع ثم حاول من جديد.';
  if (/network-request-failed|unavailable|deadline-exceeded|offline/.test(code) || !navigator.onLine) return 'لا يوجد اتصال بالإنترنت. حاول حين يعود الاتصال.';
  if (/not-supported|storage-unsupported/.test(code)) return 'هذا المتصفح لا يدعم تسجيل الدخول. افتح وِرد في Chrome أو Safari.';
  return 'تعذّر الوصول إلى حسابك الآن. حاول بعد قليل، وحفظك على هذا الجهاز في أمان.';
}
