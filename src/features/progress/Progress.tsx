import { useMemo, useRef, useState } from 'react';
import { useStore, type Settings } from '../../store/store';
import { hijriMonth, useQuran, useToday } from '../../lib/hooks';
import { ar, countOf, juzPages, pagesCount, pagesObj, RECITERS, TOTAL_PAGES } from '../../lib/quran';
import { lettersOnPages } from '../../lib/passages';
import { addDays, isActive, khatmDay, type DayLog } from '../../lib/scheduler';
import { download, parse } from '../../lib/backup';
import { downloadReminder } from '../../lib/reminder';
import { useAccount } from '../../lib/account';
import { JuzPicker } from '../../components/JuzPicker';
import { Sheet } from '../../components/Sheet';
import { ANCHORS } from '../onboarding/Onboarding';
import { AccountCard } from '../account/AccountCard';
import { AnimatePresence } from 'motion/react';
import { CrescentIcon, InkwellIcon, SunIcon } from '../../icons/icons';
import './progress.css';

export function Progress() {
  const pages = useStore((s) => s.pages);
  const log = useStore((s) => s.log);
  const today = useToday();

  const total = Object.keys(pages).length;
  const { quran } = useQuran();
  const dailyNew = useStore((s) => s.settings.dailyNew);
  const activeDays = Object.values(log).filter(isActive).length;
  const letters = useMemo(
    () => (quran ? lettersOnPages(quran, Object.values(log).flatMap((d) => [...d.newPages, ...d.reviewed])) : 0),
    [quran, log],
  );
  const reviews = Object.values(pages).reduce((n, p) => n + p.reviews, 0);
  const juzFill = useMemo(
    () => Array.from({ length: 30 }, (_, i) => juzPages(i + 1)).map((ps) => ps.filter((p) => pages[p]).length / ps.length),
    [pages],
  );
  const fullJuz = juzFill.filter((f) => f === 1).length;

  return (
    <div className="page progress">
      <h1 className="display progress__title">تقدّمي</h1>

      <section className="progress__top">
        <Shamsa fill={juzFill} total={total} />
        <div className="progress__facts">
          <p className="progress__lede">
            {total === 0
              ? 'لم تبدأ بعد. أول صفحة تحفظها ستضيء أول قطعة في هذه الشمسة.'
              : total === TOTAL_PAGES
                ? 'المصحف كلّه في صدرك، ما شاء الله.'
                : `في صدرك ${pagesCount(total)}. على مقدارك الحالي تختم في ${hijriMonth(khatmDay(total, dailyNew, today))} بإذن الله.`}
          </p>
          <dl className="facts">
            <div>
              <dt>أجزاء مكتملة</dt>
              <dd>{ar(fullJuz)}</dd>
            </div>
            <div>
              <dt>أيام مع القرآن</dt>
              <dd>{ar(activeDays)}</dd>
            </div>
            <div>
              <dt>مرات المراجعة</dt>
              <dd>{ar(reviews)}</dd>
            </div>
          </dl>
          {letters > 0 && (
            <p className="progress__letters muted">
              مرّ على لسانك نحو {countOf(letters, 'حرف واحد', 'حرفين', 'أحرف', 'حرفًا')} من كتاب الله.
            </p>
          )}
        </div>
      </section>

      <section className="progress__section">
        <h2 className="display">آخر ستة عشر أسبوعًا</h2>
        <Calendar log={log} today={today} />
      </section>

      <SettingsPanel />
    </div>
  );
}

/** A 30-segment rosette, one petal per juz, filled by how much of it you hold. */
function Shamsa({ fill, total }: { fill: number[]; total: number }) {
  const R = 100;
  const r0 = 44;
  const seg = (Math.PI * 2) / 30;
  const petals = fill.map((f, i) => {
    // start at the top and go clockwise, juz 1 first
    const a0 = -Math.PI / 2 + i * seg + 0.012;
    const a1 = a0 + seg - 0.024;
    const rf = r0 + (R - r0) * Math.max(f, 0);
    const p = (r: number, a: number) => `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
    const shape = (r: number) => `M${p(r0, a0)} L${p(r, a0)} A${r} ${r} 0 0 1 ${p(r, a1)} L${p(r0, a1)} A${r0} ${r0} 0 0 0 ${p(r0, a0)}Z`;
    return { i, bg: shape(R), fg: f > 0 ? shape(rf) : null, full: f === 1 };
  });
  const pct = Math.round((total / TOTAL_PAGES) * 1000) / 10;
  return (
    <figure className="shamsa" aria-label={`نسبة المحفوظ ${ar(pct)}٪ من المصحف`}>
      <svg viewBox="-108 -108 216 216">
        {petals.map((p) => (
          <g key={p.i}>
            <path d={p.bg} fill="var(--tile-empty)">
              <title>{`الجزء ${ar(p.i + 1)}`}</title>
            </path>
            {p.fg && <path d={p.fg} fill={p.full ? 'var(--s4)' : 'var(--s2)'} />}
          </g>
        ))}
        <circle r="40" fill="var(--paper)" stroke="var(--saffron)" strokeWidth="1.5" />
        <text y="4" textAnchor="middle" className="shamsa__pct">
          {ar(pct)}٪
        </text>
        <text y="24" textAnchor="middle" className="shamsa__sub">
          من المصحف
        </text>
      </svg>
    </figure>
  );
}

function Calendar({ log, today }: { log: Record<string, DayLog>; today: string }) {
  const weeks = 16;
  // align the grid so the last column ends with today; weeks start on Saturday
  const dow = (new Date().getDay() + 1) % 7; // Sat=0
  const start = addDays(today, -(weeks - 1) * 7 - dow);
  const cells = Array.from({ length: weeks * 7 }, (_, i) => addDays(start, i));
  const level = (k: string) => {
    const d = log[k];
    if (!d) return 0;
    const n = d.newPages.length * 2 + d.reviewed.length + (d.halfPage || (d.passages && !d.newPages.length) ? 1 : 0);
    return n === 0 ? 0 : n <= 2 ? 1 : n <= 5 ? 2 : 3;
  };
  return (
    <div className="cal">
      <div className="cal__grid" role="img" aria-label="أيام الحفظ والمراجعة في آخر ستة عشر أسبوعًا">
        {cells.map((k) => (
          <span
            key={k}
            className={`cal__day l${k > today ? 'x' : level(k)} ${k === today ? 'is-today' : ''}`}
            title={k <= today ? `${k}: ${describeDay(log[k])}` : undefined}
          />
        ))}
      </div>
      <div className="cal__legend muted">
        <span>أقل</span>
        {[0, 1, 2, 3].map((l) => (
          <span key={l} className={`cal__day l${l}`} />
        ))}
        <span>أكثر</span>
      </div>
    </div>
  );
}

function describeDay(d?: DayLog) {
  if (!d || !isActive(d)) return 'لا نشاط';
  const parts = [];
  if (d.newPages.length) parts.push(`حفظ ${pagesObj(d.newPages.length)}`);
  if (d.halfPage) parts.push('نصف صفحة');
  if (d.passages && !d.newPages.length) parts.push(`حفظ ${countOf(d.passages, 'مقطع واحد', 'مقطعين', 'مقاطع', 'مقطعًا')}`);
  if (d.reviewed.length) parts.push(`مراجعة ${pagesObj(d.reviewed.length)}`);
  return parts.join('، ');
}

/* ---------------- settings ---------------- */

function SettingsPanel() {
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

  const exportNow = () => {
    const { settings, pages, log, pendingHalf, seenStories, readTales } = useStore.getState();
    download({ settings, pages, log, pendingHalf, seenStories, readTales });
    setMsg({ ok: true, text: 'حُفظت النسخة في مجلد التنزيلات. احتفظ بها في مكان آمن.' });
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
    <section className="progress__section settings">
      <h2 className="display">الإعدادات</h2>

      <Row label="الحفظ اليومي">
        <Seg<number>
          value={settings.dailyNew}
          onChange={(dailyNew) => update({ dailyNew })}
          options={[
            [0.5, 'نصف صفحة'],
            [1, 'صفحة'],
            [2, 'صفحتان'],
          ]}
        />
      </Row>

      <Row label="ترتيب الحفظ">
        <Seg<Settings['startMode']>
          value={settings.startMode}
          onChange={(startMode) => update({ startMode })}
          options={[
            ['backward', 'من جزء عمّ'],
            ['forward', 'من الفاتحة'],
            ['custom', 'من صفحة'],
          ]}
        />
        {settings.startMode === 'custom' && (
          <input
            className="settings__num"
            type="number"
            min={1}
            max={604}
            value={settings.startPage}
            onChange={(e) => update({ startPage: Math.min(604, Math.max(1, Number(e.target.value) || 1)) })}
            aria-label="صفحة البداية"
          />
        )}
      </Row>

      <Row label="القارئ">
        <select className="settings__select" value={settings.reciter} onChange={(e) => update({ reciter: e.target.value })}>
          {RECITERS.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
      </Row>

      <Row label="المظهر">
        <Seg<Settings['theme']>
          value={settings.theme}
          onChange={(theme) => update({ theme })}
          options={[
            ['day', <><SunIcon size={16} /> نهار</>],
            ['night', <><CrescentIcon size={16} /> ليل</>],
            ['auto', 'حسب الجهاز'],
          ]}
        />
      </Row>

      <Row label="اسمك">
        <input
          className="settings__text"
          value={settings.name}
          maxLength={30}
          onChange={(e) => update({ name: e.target.value })}
          placeholder="اختياري"
        />
      </Row>

      <Row label="نيّتك">
        <input
          className="settings__text settings__text--wide"
          value={settings.intention}
          maxLength={80}
          onChange={(e) => update({ intention: e.target.value })}
          placeholder="لماذا تحفظ القرآن؟"
          aria-label="نيّتك"
        />
      </Row>

      <Row label="وقت الورد">
        <select className="settings__select" value={settings.anchor} onChange={(e) => update({ anchor: e.target.value })} aria-label="وقت الورد">
          <option value="">غير محدد</option>
          {ANCHORS.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </Row>

      <Row label="تذكير يومي">
        <input className="settings__num" type="time" value={time} onChange={(e) => setTime(e.target.value || '05:30')} aria-label="ساعة التذكير" />
        <button className="btn btn--quiet" onClick={() => downloadReminder(time)}>
          أضفه إلى تقويمك
        </button>
        <small className="muted settings__note">ينزل ملف تقويم، افتحه ليذكّرك هاتفك كل يوم في هذه الساعة.</small>
      </Row>

      <Row label="محفوظ سابق">
        <button className="btn btn--quiet" onClick={() => setPicking(true)}>
          أضف أجزاء تحفظها
        </button>
      </Row>

      <AnimatePresence>{picking && <ImportSheet onClose={() => setPicking(false)} />}</AnimatePresence>

      <AccountCard />

      <div className="backup">
        <span className="backup__icon">
          <InkwellIcon size={28} />
        </span>
        <div className="backup__text">
          <strong>نسخة احتياطية</strong>
          <p className="muted">ملف فيه تقدّمك كله، تحتفظ به أو تنقله بنفسك، من دون حساب.</p>
        </div>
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
      </div>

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
    </section>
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

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="settings__row">
      <span className="settings__label">{label}</span>
      <div className="settings__control">{children}</div>
    </div>
  );
}

function Seg<T extends string | number>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (v: T) => void;
  options: [T, React.ReactNode][];
}) {
  return (
    <div className="pseg" role="radiogroup">
      {options.map(([v, label]) => (
        <button key={String(v)} role="radio" aria-checked={v === value} className={v === value ? 'on' : ''} onClick={() => onChange(v)}>
          {label}
        </button>
      ))}
    </div>
  );
}
