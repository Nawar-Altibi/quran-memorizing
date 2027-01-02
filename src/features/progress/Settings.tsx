import { useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence } from 'motion/react';
import { useStore, type Settings as Prefs } from '../../store/store';
import { juzPages, pagesCount, pagesObj, RECITERS } from '../../lib/quran';
import { download, parse } from '../../lib/backup';
import { downloadReminder } from '../../lib/reminder';
import { useAccount } from '../../lib/account';
import { useRail, useTop } from '../../lib/hooks';
import { onPhone } from '../../lib/native';
import { JuzPicker } from '../../components/JuzPicker';
import { Pick } from '../../components/Pick';
import { Sheet } from '../../components/Sheet';
import { ANCHORS } from '../onboarding/Onboarding';
import { AccountCard } from '../account/AccountCard';
import { FontSize } from '../memorize/PageView';
import { ReciterSheet } from '../memorize/Player';
import {
  BackIcon,
  BellIcon,
  ClockIcon,
  CrescentIcon,
  DeviceIcon,
  EarIcon,
  HintIcon,
  InkwellIcon,
  NextPageIcon,
  PalmIcon,
  RahlIcon,
  RiwaqIcon,
  StarIcon,
  SunIcon,
} from '../../icons/icons';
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
  const [hearing, setHearing] = useState(false);
  const rail = useRail();
  useTop('plaster');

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

  const reciter = RECITERS.find((r) => r.id === settings.reciter) ?? RECITERS[0];

  return (
    <div className="page settings">
      <header className="settings__head">
        {!rail && (
          <Link className="icon-btn" to="/progress" aria-label="رجوع إلى تقدّمي">
            <BackIcon size={23} />
          </Link>
        )}
        <h1>الإعدادات</h1>
      </header>

      <div className="settings__cols">
        <div>
          <Group title="كم تحفظ كل يوم؟">
            <div className="amounts" role="radiogroup" aria-label="الحفظ اليومي">
              {AMOUNTS.map(([n, label]) => (
                <button key={n} role="radio" aria-checked={settings.dailyNew === n} className={settings.dailyNew === n ? 'is-on' : ''} onClick={() => update({ dailyNew: n })}>
                  <Leaves n={n} />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </Group>

          <Group title="ترتيب الحفظ">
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
            <div className="card rows settings__rows">
              {settings.startMode === 'custom' && (
                <Row icon={<RahlIcon size={23} />} label="صفحة البداية">
                  <input
                    className="settings__in settings__in--num"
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
              <Press icon={<StarIcon size={23} />} label="أجزاء تحفظها من قبل" note="أضفها إلى رِواقك" onClick={() => setPicking(true)} />
            </div>
          </Group>

          <Group title="القراءة والمظهر">
            <div className="looks" role="radiogroup" aria-label="المظهر">
              {LOOKS.map(([v, label, Icon]) => (
                <button key={v} role="radio" aria-checked={settings.theme === v} className={settings.theme === v ? 'is-on' : ''} onClick={() => update({ theme: v })}>
                  <Icon size={23} />
                  <span>{label}</span>
                </button>
              ))}
            </div>
            <div className="card rows settings__rows">
              <Press icon={<EarIcon size={23} />} label="القارئ" note={reciter.name} onClick={() => setHearing(true)} />
              <div className="settings__font">
                <FontSize value={settings.fontScale} onChange={(fontScale) => update({ fontScale })} />
              </div>
            </div>
          </Group>
        </div>

        <div>
          <Group title="أنت ووقتك">
            <div className="card rows settings__rows">
              <Row icon={<PalmIcon size={23} />} label="اسمك">
                <input className="settings__in" value={settings.name} maxLength={30} onChange={(e) => update({ name: e.target.value })} placeholder="اختياري" aria-label="اسمك" />
              </Row>
              <Row icon={<HintIcon size={23} />} label="نيّتك">
                <input className="settings__in" value={settings.intention} maxLength={80} onChange={(e) => update({ intention: e.target.value })} placeholder="لماذا تحفظ القرآن؟" aria-label="نيّتك" />
              </Row>
              <Row icon={<ClockIcon size={23} />} label="وقت الورد">
                <select className="settings__in" value={settings.anchor} onChange={(e) => update({ anchor: e.target.value })} aria-label="وقت الورد">
                  <option value="">غير محدد</option>
                  {ANCHORS.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </Row>
              <Row
                icon={<BellIcon size={23} />}
                label="تذكير يومي"
                note={onPhone ? 'يفتح تقويم هاتفك على الموعد، فاحفظه ليذكّرك كل يوم في هذه الساعة.' : 'ينزل ملف تقويم، افتحه ليذكّرك هاتفك كل يوم في هذه الساعة.'}
              >
                <input className="settings__in settings__in--time" type="time" value={time} onChange={(e) => setTime(e.target.value || '05:30')} aria-label="ساعة التذكير" />
                <button className="chip" onClick={() => void downloadReminder(time).catch(() => setMsg({ ok: false, text: 'لم نجد في هاتفك تقويمًا يفتح الموعد.' }))}>
                  أضفه
                </button>
              </Row>
            </div>
          </Group>

          <Group title="تقدّمك">
            <AccountCard />
            <div className="card rows settings__rows">
              <Press icon={<InkwellIcon size={23} />} label="احفظ نسخة في ملف" note="فيه تقدّمك كله، تحتفظ به من دون حساب" onClick={exportNow} />
              <Press icon={<DeviceIcon size={23} />} label="استعد نسخة من ملف" onClick={() => fileRef.current?.click()} />
              <Link className="set-row" to="/tour" state={{ from: 'settings' }}>
                <RiwaqIcon size={23} />
                <span className="set-row__label">
                  <strong>جولة في دقيقة</strong>
                  <small>كيف يعمل وِرد؟ لا تغيّر شيئًا من حفظك</small>
                </span>
                <NextPageIcon size={20} className="set-row__go" />
              </Link>
            </div>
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
            {msg && (
              <p className={`settings__msg ${msg.ok ? 'ok' : 'err'}`} role="status">
                {msg.text}
              </p>
            )}
            {confirmReset ? (
              <div className="danger">
                <p>
                  {signedIn ? 'سيُحذف كل تقدّمك من حسابك ومن كل أجهزتك' : 'سيُحذف كل تقدّمك من هذا الجهاز'} ولا يمكن التراجع. احفظ نسخة أولًا إن أردت الاحتفاظ بها.
                </p>
                <button className="btn btn--danger" onClick={() => reset(signedIn)}>
                  احذف كل التقدّم
                </button>
                <button className="btn btn--text is-soft" onClick={() => setConfirmReset(false)}>
                  إلغاء
                </button>
              </div>
            ) : (
              <button className="danger__link" onClick={() => setConfirmReset(true)}>
                البدء من جديد
              </button>
            )}
          </Group>
        </div>
      </div>

      <AnimatePresence>
        {picking && <ImportSheet onClose={() => setPicking(false)} />}
        {hearing && <ReciterSheet onClose={() => setHearing(false)} />}
      </AnimatePresence>
    </div>
  );
}

const AMOUNTS: [number, string][] = [
  [0.5, 'نصف صفحة'],
  [1, 'صفحة'],
  [2, 'صفحتان'],
];

const LOOKS: [Prefs['theme'], string, typeof SunIcon][] = [
  ['day', 'نهار', SunIcon],
  ['night', 'ليل', CrescentIcon],
  ['auto', 'حسب الجهاز', DeviceIcon],
];

/** The page of a mushaf in miniature: as many of its lines are inked as there is to learn. */
export function Leaves({ n }: { n: number }) {
  return (
    <span className="leaves" aria-hidden="true">
      {Array.from({ length: Math.ceil(n) }, (_, p) => (
        <svg key={p} viewBox="0 0 36 50">
          <rect x=".75" y=".75" width="34.500" height="48.500" rx="5" />
          {Array.from({ length: 7 }, (_, l) => (
            <path key={l} d={`M${l === 6 ? 15 : 7} ${9 + l * 5.4}H29`} className={n < 1 && l > 2 ? 'is-pale' : ''} />
          ))}
        </svg>
      ))}
    </span>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="group">
      <h2>{title}</h2>
      {children}
    </section>
  );
}

function Row({ icon, label, note, children }: { icon: ReactNode; label: string; note?: string; children: ReactNode }) {
  return (
    <div className="set-row">
      {icon}
      <span className="set-row__label">{label}</span>
      <div className="set-row__control">{children}</div>
      {note && <small>{note}</small>}
    </div>
  );
}

/** A row that leads somewhere. */
function Press({ icon, label, note, onClick }: { icon: ReactNode; label: string; note?: string; onClick: () => void }) {
  return (
    <button className="set-row" onClick={onClick}>
      {icon}
      <span className="set-row__label">
        <strong>{label}</strong>
        {note && <small>{note}</small>}
      </span>
      <NextPageIcon size={20} className="set-row__go" />
    </button>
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
      <h2 className="sheet__title">أجزاء تحفظها من قبل</h2>
      <p className="settings__import">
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
