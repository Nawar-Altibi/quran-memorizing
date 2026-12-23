import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { accountError, loadCloud, useAccount, type Account } from '../../lib/account';
import { useStore } from '../../store/store';
import { SignIn } from './SignIn';

/** In the settings: where the progress is kept, and the way in and out of the account. */
export function AccountCard() {
  const { user, sync, syncedAt } = useAccount();
  const owner = useStore((s) => s.owner);
  const [ask, setAsk] = useState<'leave' | 'delete' | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  const run = async (what: 'signOut' | 'deleteAccount', done: string) => {
    setBusy(true);
    setNote(null);
    try {
      await (await loadCloud())[what]();
      setNote({ ok: true, text: done });
      setAsk(null);
    } catch (e) {
      const text = accountError(e);
      if (text) setNote({ ok: false, text });
    }
    setBusy(false);
  };

  return (
    <div className="account">
      {!user ? (
        <>
          <h3 className="account__title">{owner ? 'سجّل الدخول من جديد' : 'احفظ تقدّمك في حسابك'}</h3>
          <p className="muted">
            {owner
              ? 'انتهت جلستك. حفظك على هذا الجهاز في أمان، ويعود إلى المزامنة حين تدخل.'
              : 'تقدّمك محفوظ على هذا الجهاز فقط. ادخل بحسابك ليبقى معك إن ضاع الجهاز أو غيّرته.'}
          </p>
          <SignIn onDone={(found) => setNote({ ok: true, text: found ? 'اجتمع حفظ هذا الجهاز مع حفظ حسابك.' : 'صار تقدّمك محفوظًا في حسابك.' })} />
        </>
      ) : (
        <>
          <h3 className="account__title">تقدّمك محفوظ في حسابك</h3>
          <p className="account__who">
            <bdi>{user.email}</bdi>
          </p>
          <Status sync={sync} syncedAt={syncedAt} />
          {ask ? (
            <div className="account__ask">
              <p>
                {ask === 'leave'
                  ? 'يبقى حفظك في حسابك، ويُزال من هذا الجهاز. ادخل متى شئت ليعود.'
                  : 'يُحذف حسابك والنسخة المحفوظة فيه نهائيًا، ولا يمكن التراجع. ويبقى حفظك على هذا الجهاز. ستطلب منك Google تأكيد حسابك.'}
              </p>
              <div className="account__actions">
                <button
                  className="btn btn--line"
                  disabled={busy}
                  onClick={() =>
                    ask === 'leave' ? run('signOut', 'خرجت من حسابك.') : run('deleteAccount', 'حُذف حسابك ونسخته. حفظك ما زال على هذا الجهاز.')
                  }
                >
                  {busy ? 'لحظة من فضلك…' : ask === 'leave' ? 'اخرج' : 'احذف حسابي'}
                </button>
                <button className="btn btn--quiet" disabled={busy} onClick={() => setAsk(null)}>
                  إلغاء
                </button>
              </div>
            </div>
          ) : (
            <div className="account__actions">
              <button className="btn btn--quiet" onClick={() => setAsk('leave')}>
                تسجيل الخروج
              </button>
              <button className="account__link" onClick={() => setAsk('delete')}>
                حذف الحساب
              </button>
            </div>
          )}
        </>
      )}
      {note && (
        <p className={`account__note ${note.ok ? 'ok' : 'err'}`} role="status">
          {note.text}
        </p>
      )}
      <Link className="account__link" to="/privacy">
        ماذا نحفظ عنك؟
      </Link>
    </div>
  );
}

function Status({ sync, syncedAt }: Pick<Account, 'sync' | 'syncedAt'>) {
  const [, tick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 30_000);
    return () => clearInterval(id);
  }, []);

  const text =
    sync === 'busy'
      ? 'يُحفظ الآن…'
      : sync === 'offline'
        ? 'لا يوجد اتصال. حفظك على الجهاز، ويُرفع حين يعود.'
        : sync === 'error'
          ? 'لم يصل آخر تغيير إلى حسابك بعد. هو على الجهاز، وسنعيد المحاولة.'
          : syncedAt
            ? `آخر حفظ ${ago(syncedAt)}`
            : 'يُحفظ الآن…';
  return (
    <p className={`account__state is-${sync}`} role="status">
      {text}
    </p>
  );
}

const rtf = new Intl.RelativeTimeFormat('ar-u-nu-arab', { numeric: 'auto' });

function ago(t: number) {
  const min = Math.round((Date.now() - t) / 60_000);
  if (min < 1) return 'الآن';
  return min < 60 ? rtf.format(-min, 'minute') : rtf.format(-Math.round(min / 60), 'hour');
}
