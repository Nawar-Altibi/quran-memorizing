import { useMemo, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../../store/store';
import { dayName, hijriMonth, hijriMonthName, useQuran, useToday } from '../../lib/hooks';
import { ar, countOf, daysCount, juzName, juzPages, pagesCount, pagesObj, TOTAL_PAGES } from '../../lib/quran';
import { lettersOnPages } from '../../lib/passages';
import { addDays, isActive, khatmDay, type DayLog } from '../../lib/scheduler';
import { Head } from '../../components/Head';
import { TuneIcon } from '../../icons/icons';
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
  const juz = useMemo(
    () => Array.from({ length: 30 }, (_, i) => juzPages(i + 1)).map((ps) => ({ held: ps.filter((p) => pages[p]).length, of: ps.length })),
    [pages],
  );
  const fullJuz = juz.filter((j) => j.held === j.of).length;

  return (
    <div className="page page--wide progress">
      <div className="sun">
        <Head
          title="تقدّمي"
          end={
            <Link to="/settings" className="sky-btn">
              <TuneIcon size={20} /> الإعدادات
            </Link>
          }
        />
        <Shamsa juz={juz} total={total} />
        <div className="sun__text">
          <p className="sun__lede">
            {total === 0
              ? 'لم تبدأ بعد. أول صفحة تحفظها ستضيء أول قطعة في هذه الشمسة.'
              : total === TOTAL_PAGES
                ? 'المصحف كلّه في صدرك، ما شاء الله.'
                : `في صدرك ${pagesCount(total)}. على مقدارك الحالي تختم في ${hijriMonth(khatmDay(total, dailyNew, today))} بإذن الله.`}
          </p>
          {letters > 0 && <p className="muted">مرّ على لسانك نحو {countOf(letters, 'حرف واحد', 'حرفين', 'أحرف', 'حرفًا')} من كتاب الله.</p>}
        </div>
      </div>

      <dl className="facts card">
        <div>
          <dd className="display">{ar(fullJuz)}</dd>
          <dt>أجزاء مكتملة</dt>
        </div>
        <div>
          <dd className="display">{ar(activeDays)}</dd>
          <dt>أيام مع القرآن</dt>
        </div>
        <div>
          <dd className="display">{ar(reviews)}</dd>
          <dt>مرات المراجعة</dt>
        </div>
      </dl>

      <section className="section progress__cal">
        <header className="section__head">
          <h2>آخر ستة عشر أسبوعًا</h2>
        </header>
        <Calendar log={log} today={today} />
      </section>
    </div>
  );
}

/* ---------- shamsa: the illuminated sun of old manuscripts, one ray per juz ---------- */

const SEG = (Math.PI * 2) / 30;
const HUB = 47;
const TIP = 100;
const at = (r: number, a: number) => `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;

/** One ray, cut to a point like a leaf of gold. */
const ray = (() => {
  const a = SEG / 2 - 0.018;
  return `M${at(HUB, -Math.PI / 2 - a)} L${at(TIP - 9, -Math.PI / 2 - a)} L${at(TIP, -Math.PI / 2)} L${at(TIP - 9, -Math.PI / 2 + a)} L${at(HUB, -Math.PI / 2 + a)} A${HUB} ${HUB} 0 0 0 ${at(HUB, -Math.PI / 2 - a)}Z`;
})();

function Shamsa({ juz, total }: { juz: { held: number; of: number }[]; total: number }) {
  const [on, setOn] = useState<number | null>(null);
  const pct = Math.round((total / TOTAL_PAGES) * 1000) / 10;
  const whole = juz.flatMap((j, i) => (j.held === j.of ? [ar(i + 1)] : []));
  const picked = on === null ? null : juz[on];
  return (
    <figure className="shamsa">
      <svg viewBox="-112 -112 224 224" role="img" aria-label={`محفوظ ${ar(pct)}٪ من المصحف${whole.length ? `. الأجزاء المكتملة: ${whole.join('، ')}` : ''}`} onPointerLeave={() => setOn(null)}>
        <defs>
          <clipPath id="ray">
            <path d={ray} />
          </clipPath>
        </defs>
        <circle r="107" className="shamsa__rim" />
        {juz.map((j, i) => {
          const share = j.held / j.of;
          return (
            // juz 1 stands at the top; the rest follow clockwise
            <g key={i} transform={`rotate(${i * 12})`} className={`shamsa__ray ${on === i ? 'is-on' : ''}`} style={{ '--i': i } as CSSProperties} onPointerEnter={() => setOn(i)} onClick={() => setOn(i)}>
              <path d={ray} className="shamsa__empty" />
              {share > 0 && (
                <g clipPath="url(#ray)">
                  <circle r={HUB + (TIP - HUB) * share} className="shamsa__gold" />
                </g>
              )}
              {share === 1 && <circle cy="-107" r="2.600" className="shamsa__seal" />}
            </g>
          );
        })}
        <circle r="43" className="shamsa__hub" />
        <circle r="38.500" className="shamsa__ring" />
        <text y={picked ? 3 : 5} textAnchor="middle" className={`shamsa__pct ${picked ? 'is-juz' : ''}`}>
          {picked ? juzName(on! + 1).replace('الجزء ', '') : `${ar(pct)}٪`}
        </text>
        <text y="21" textAnchor="middle" className="shamsa__sub">
          {picked ? `${ar(picked.held)} من ${ar(picked.of)}` : 'من المصحف'}
        </text>
      </svg>
    </figure>
  );
}

/* ---------- sixteen weeks, one star a day ---------- */

const WEEKS = 16;
const WEEKDAYS = ['سبت', '', 'اثنين', '', 'أربعاء', '', 'جمعة'];

function Calendar({ log, today }: { log: Record<string, DayLog>; today: string }) {
  // align the grid so the last column ends with today; weeks start on Saturday
  const dow = (new Date().getDay() + 1) % 7; // Sat=0
  const start = addDays(today, -(WEEKS - 1) * 7 - dow);
  const cells = Array.from({ length: WEEKS * 7 }, (_, i) => addDays(start, i));
  const [day, setDay] = useState(today);
  const level = (k: string) => {
    const d = log[k];
    if (!d) return 0;
    const n = d.newPages.length * 2 + d.reviewed.length + (d.halfPage || (d.passages && !d.newPages.length) ? 1 : 0);
    return n === 0 ? 0 : n <= 2 ? 1 : n <= 5 ? 2 : 3;
  };
  const busy = cells.filter((k) => k <= today && level(k) > 0).length;

  // a month is named over the first week that starts in it
  const months = Array.from({ length: WEEKS }, (_, w) => hijriMonthName(cells[w * 7]));
  const named = months.map((m, w) => (w === 0 ? (months[3] === m ? m : '') : m !== months[w - 1] && w < WEEKS - 1 ? m : ''));

  // the finger or the mouse runs over the stars; the line under them says what that day held
  const read = (e: React.PointerEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const col = Math.floor(((box.right - e.clientX) / box.width) * WEEKS);
    const row = Math.floor(((e.clientY - box.top) / box.height) * 7);
    const k = cells[Math.min(WEEKS - 1, Math.max(0, col)) * 7 + Math.min(6, Math.max(0, row))];
    if (k && k <= today) setDay(k);
  };

  return (
    <div className="cal card">
      <div className="cal__box">
        <div className="cal__months muted" aria-hidden="true">
          {named.map((m, w) => (
            <span key={w}>{m}</span>
          ))}
        </div>
        <div className="cal__days muted" aria-hidden="true">
          {WEEKDAYS.map((d, i) => (
            <span key={i}>{d}</span>
          ))}
        </div>
        <div className="cal__grid" role="img" aria-label={`حفظت أو راجعت في ${daysCount(busy)} من آخر ستة عشر أسبوعًا`} onPointerMove={read} onPointerDown={read} onPointerLeave={(e) => e.pointerType === 'mouse' && setDay(today)}>
          {cells.map((k, i) => (
            <i key={k} className={`cal__day l${k > today ? 'x' : level(k)} ${k === day ? 'is-read' : ''}`} style={{ '--w': Math.floor(i / 7) } as CSSProperties} />
          ))}
        </div>
      </div>
      <div className="cal__foot">
        <p>
          <strong>{day === today ? 'اليوم' : dayName(day)}</strong> <span className="muted">{describeDay(log[day])}</span>
        </p>
        <div className="cal__legend muted" aria-hidden="true">
          أقل
          {[0, 1, 2, 3].map((l) => (
            <i key={l} className={`cal__day l${l}`} />
          ))}
          أكثر
        </div>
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
