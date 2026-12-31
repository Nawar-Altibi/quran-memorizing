import { useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence } from 'motion/react';
import { useStore, type Settings as Prefs } from '../../store/store';
import { juzPages, pagesCount, pagesObj, RECITERS } from '../../lib/quran';
import { download, parse } from '../../lib/backup';
import { downloadReminder } from '../../lib/reminder';
import { useAccount } from '../../lib/account';
import { onPhone } from '../../lib/native';
import { Head } from '../../components/Head';
import { JuzPicker } from '../../components/JuzPicker';
import { Pick } from '../../components/Pick';
import { Sheet } from '../../components/Sheet';
import { ANCHORS } from '../onboarding/Onboarding';
import { AccountCard } from '../account/AccountCard';
import { CrescentIcon, InkwellIcon, SunIcon } from '../../icons/icons';
import './settings.css';

export function Settings() {
  const settings = useStore((s) => s.settings);
  const update = useStore((s) => s.updateSettings);
  const restore = useStore((s) => s.restore);
  const signedIn = useAccount((s) => !!s.user);
  const reset = useStore((s) => s.reset);
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [time, setTime] = useState('05:30');
  const [picking, setPicking] = useState(false);

  const exportNow = async () => {
    const { settings, pages, log, pendingHalf, seenStories, readTales } = useStore.getState();
    try {
      const kept = await download({ settings, pages, log, pendingHalf, seenStories, readTales });
      if (kept) setMsg({ ok: true, text: `حُفظت النسخة في ${onPhone ? 'المكان الذي اخترته' : 'مجلد التنزيلات'}. احتفظ بها في مكان آمن.` });
    } catch {
      setMsg({ ok: false, text: 'تعذّر حفظ الملف. جرّب مكانًا آخر.' });
    }
  };

  const importFile = async (file: File) => {
    try {
      const data = parse(await file.text());
      restore(data);
      const held = pagesCount(Object.keys(data.pages).length);
      setMsg({ ok: true, text: signedIn ? `انضمّت النسخة إلى حفظك، وفيها ${held}.` : `استُعيدت النسخة، وفيها ${held}.` });
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    }
  };

  return (
    <div className="page page--wide settings">
      <Head title="الإعدادات" back="/progress" />

      <div className="settings__cols">
        <Group title="الحفظ">
          <Row label="الحفظ اليومي" wide>
            <Pick
              label="الحفظ اليومي"
              value={settings.dailyNew}
              onChange={(dailyNew) => update({ dailyNew })}
              options={[
                [0.5, 'نصف صفحة'],
                [1, 'صفحة'],
                [2, 'صفحتان'],
              ]}
            />
          </Row>
          <Row label="ترتيب الحفظ" wide>
            <Pick<Prefs['startMode']>
              label="ترتيب الحفظ"
              value={settings.startMode}
              onChange={(startMode) => update({ startMode })}
              options={[
                ['backward', 'من جزء عمّ'],
                ['forward', 'من الفاتحة'],
                ['custom', 'من صفحة'],
              ]}
            />
          </Row>
          {settings.startMode === 'custom' && (
            <Row label="صفحة البداية">
              <input
                className="settings__num"
                type="number"
                inputMode="numeric"
                min={1}
                max={604}
                value={settings.startPage}
                onChange={(e) => update({ startPage: Math.min(604, Math.max(1, Number(e.target.value) || 1)) })}
                aria-label="صفحة البداية"
              />
            </Row>
          )}
          <Row label="محفوظ سابق">
            <button className="btn btn--quiet" onClick={() => setPicking(true)}>
              أضف أجزاء تحفظها
            </button>
          </Row>
        </Group>

        <Group title="القراءة والمظهر">
          <Row label="القارئ" note={RECITERS.find((r) => r.id === settings.reciter)?.note}>
            <select value={settings.reciter} onChange={(e) => update({ reciter: e.target.value })} aria-label="القارئ">
              {RECITERS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </Row>
          <Row label="المظهر" wide>
            <Pick<Prefs['theme']>
              label="المظهر"
              value={settings.theme}
              onChange={(theme) => update({ theme })}
              options={[
                ['day', <><SunIcon size={17} /> نهار</>],
                ['night', <><CrescentIcon size={17} /> ليل</>],
                ['auto', 'حسب الجهاز'],
              ]}
            />
          </Row>
        </Group>

        <Group title="أنت ووقتك">
          <Row label="اسمك">
            <input value={settings.name} maxLength={30} onChange={(e) => update({ name: e.target.value })} placeholder="اختياري" aria-label="اسمك" />
          </Row>
          <Row label="نيّتك">
            <input value={settings.intention} maxLength={80} onChange={(e) => update({ intention: e.target.value })} placeholder="لماذا تحفظ القرآن؟" aria-label="نيّتك" />
          </Row>
          <Row label="وقت الورد">
            <select value={settings.anchor} onChange={(e) => update({ anchor: e.target.value })} aria-label="وقت الورد">
              <option value="">غير محدد</option>
              {ANCHORS.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </Row>
          <Row label="تذكير يومي" note={onPhone ? 'يفتح تقويم هاتفك على الموعد، فاحفظه ليذكّرك كل يوم في هذه الساعة.' : 'ينزل ملف تقويم، افتحه ليذكّرك هاتفك كل يوم في هذه الساعة.'}>
            <input className="settings__num" type="time" value={time} onChange={(e) => setTime(e.target.value || '05:30')} aria-label="ساعة التذكير" />
            <button className="btn btn--quiet" onClick={() => void downloadReminder(time).catch(() => setMsg({ ok: false, text: 'لم نجد في هاتفك تقويمًا يفتح الموعد.' }))}>
              أضفه إلى تقويمك
            </button>
          </Row>
        </Group>

        <Group title="كيف يعمل وِرد؟">
          <Row label="جولة في دقيقة" note="من تقسيم الصفحة إلى أول نجمة وقنديل. لا تغيّر شيئًا من حفظك.">
            <Link className="btn btn--quiet" to="/tour" state={{ from: 'settings' }}>
              ابدأ الجولة
            </Link>
          </Row>
        </Group>

        <AccountCard />

        <section className="card backup">
          <h2>
            <InkwellIcon size={24} /> نسخة احتياطية
          </h2>
          <p className="muted">ملف فيه تقدّمك كله، تحتفظ به أو تنقله بنفسك، من دون حساب.</p>
          <div className="backup__actions">
            <button className="btn btn--primary" onClick={exportNow}>
              صدّر نسخة
            </button>
            <button className="btn btn--quiet" onClick={() => fileRef.current?.click()}>
              استورد نسخة
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) importFile(f);
                e.target.value = '';
              }}
            />
          </div>
          {msg && (
            <p className={`backup__msg ${msg.ok ? 'ok' : 'err'}`} role="status">
              {msg.text}
            </p>
          )}
        </section>

        <div className="danger">
          {confirmReset ? (
            <>
              <p>
                {signedIn ? 'سيُحذف كل تقدّمك من حسابك ومن كل أجهزتك' : 'سيُحذف كل تقدّمك من هذا الجهاز'} ولا يمكن التراجع. صدّر نسخة أولًا إن أردت الاحتفاظ بها.
              </p>
              <div className="danger__actions">
                <button className="btn btn--line danger__btn" onClick={() => reset(signedIn)}>
                  احذف كل التقدّم
                </button>
                <button className="btn btn--quiet" onClick={() => setConfirmReset(false)}>
                  إلغاء
                </button>
              </div>
            </>
          ) : (
            <button className="danger__link" onClick={() => setConfirmReset(true)}>
              البدء من جديد
            </button>
          )}
        </div>
      </div>

      <AnimatePresence>{picking && <ImportSheet onClose={() => setPicking(false)} />}</AnimatePresence>
    </div>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="card group">
      <h2>{title}</h2>
      {children}
    </section>
  );
}

function Row({ label, note, wide, children }: { label: string; note?: string; wide?: boolean; children: ReactNode }) {
  return (
    <div className={`row ${wide ? 'row--wide' : ''}`}>
      <span className="row__label">{label}</span>
      <div className="row__control">{children}</div>
      {note && <small className="muted">{note}</small>}
    </div>
  );
}

function ImportSheet({ onClose }: { onClose: () => void }) {
  const pages = useStore((s) => s.pages);
  const importPages = useStore((s) => s.importPages);
  const [picked, setPicked] = useState<number[]>([]);
  const held = useMemo(
    () => Array.from({ length: 30 }, (_, i) => i + 1).filter((j) => juzPages(j).every((p) => pages[p])),
    [pages],
  );
  const adding = picked.flatMap(juzPages).filter((p) => !pages[p]).length;
  return (
    <Sheet label="أضف أجزاء تحفظها" onClose={onClose}>
      <h2 className="display sheet__title">أجزاء تحفظها من قبل</h2>
      <p className="muted" style={{ textAlign: 'center' }}>
        تُضاف إلى رِواقك، وتوزَّع مراجعتها على الأيام القادمة.
      </p>
      <JuzPicker value={picked} onChange={setPicked} held={held} />
      <button
        className="btn btn--primary btn--big"
        disabled={!adding}
        onClick={() => {
          importPages(picked.flatMap(juzPages));
          onClose();
        }}
      >
        {adding ? `أضف ${pagesObj(adding)}` : 'اختر جزءًا'}
      </button>
    </Sheet>
  );
}
