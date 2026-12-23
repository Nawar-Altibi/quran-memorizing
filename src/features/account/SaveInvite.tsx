import { useState } from 'react';
import { useAccount } from '../../lib/account';
import { useStore } from '../../store/store';
import { SignIn } from './SignIn';

/** Offered once there is something worth keeping: after the first page, then every ten at most. */
export function SaveInvite() {
  const user = useAccount((s) => s.user);
  const owner = useStore((s) => s.owner);
  const held = useStore((s) => Object.keys(s.pages).length);
  const inviteAt = useStore((s) => s.inviteAt);
  const snooze = useStore((s) => s.snoozeInvite);
  const [saved, setSaved] = useState(false);

  if (saved) {
    return (
      <p className="invite invite--done" role="status">
        صار حفظك في حسابك، ويلحق بك إلى أي جهاز.
      </p>
    );
  }
  if (user || owner || held < inviteAt) return null;
  return (
    <aside className="invite" aria-label="احفظ تقدّمك في حسابك">
      <strong>لا تدع نجومك تضيع</strong>
      <p className="muted">حفظك الآن على هذا الجهاز وحده. ادخل بحسابك ليبقى معك أينما فتحت وِرد.</p>
      <SignIn onDone={() => setSaved(true)} />
      <button className="account__link" onClick={snooze}>
        ليس الآن
      </button>
    </aside>
  );
}
