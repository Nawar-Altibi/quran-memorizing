import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../../store/store';
import { hijriToday, useJuzTiles, useMedia, usePlan, useQuran, useRiwaq, useSkyTone, weekdayToday } from '../../lib/hooks';
import { ar, countOf, dayPages, daysCount, juzOf, juzPages, pagesCount, pagesObj, surahsOnPage, type Quran } from '../../lib/quran';
import { addDays, isActive, type DailyPlan, type StreakInfo } from '../../lib/scheduler';
import { Iwan } from '../../components/Iwan';
import { LampMark } from '../../components/Lamp';
import { TaleCard } from '../stories/TaleCard';
import { nextTale, openTales } from '../../content/tales';
import { BeadsIcon, CheckIcon, NextPageIcon, RahlIcon, StarIcon } from '../../icons/icons';
import { StoryBar } from '../stories/StoryViewer';
import { buildStories } from '../stories/dailyStories';
import './today.css';

/** The wall is tiled in front of the reader once a day; after that it is simply there. */
const firstOfDay = (today: string) => {
  try {
    if (sessionStorage.getItem('wall') === today) return false;
    sessionStorage.setItem('wall', today);
    return true;
  } catch {
    return false;
  }
};

export function Today() {
  const { quran, error } = useQuran();
  const { plan, today, streak, order } = usePlan(quran);
  const pages = useStore((s) => s.pages);
  const log = useStore((s) => s.log);
  const settings = useStore((s) => s.settings);
  const guide = useStore((s) => s.guide);
  const seen = useStore((s) => s.seenStories);
  const markSeen = useStore((s) => s.markStorySeen);
  const navigate = useNavigate();
  const riwaq = useRiwaq();
  const sky = useSkyTone();
  const wide = useMedia('(min-width: 960px)');
  const [arriving] = useState(() => firstOfDay(today));

  const stories = useMemo(
    () => (quran ? buildStories({ quran, plan, pages, log, today, streak: streak.days, navigate }) : []),
    [quran, plan, pages, log, today, streak.days, navigate],
  );

  const held = Object.keys(pages).length;
  const nextPage = order.find((p) => !pages[p]);
  const lastNew = plan.doneNew.at(-1);
  // the arch you're building: today's page, else the one just finished, else what comes next
  const focus = plan.newPages[0] ?? lastNew ?? nextPage ?? 1;
  const juz = juzOf(focus);
  const tiles = useJuzTiles(juz, order);

  const left = plan.newPages.length + plan.near.length + plan.far.length;
  const done = plan.doneNew.length + plan.doneReview.length;
  const started = isActive(log[today]);
  const light = !started ? 0 : left === 0 ? 1 : 0.15 + 0.4 * (done / (left + done));

  const lead = leadFor({ quran, plan, streak, held, left, done, started, anchor: settings.anchor, guide: guide?.page, halfDone: !!log[today]?.halfPage });
  const juzLeft = juzPages(juz).filter((p) => !pages[p]).length;

  return (
    <div className="page page--wide today">
      <section className="court">
        <header className="court__hi">
          <p>
            {weekdayToday()}، {hijriToday()}
          </p>
          <h1 className="display">{settings.name ? `أهلًا يا ${settings.name}` : 'أهلًا بك في وِردك'}</h1>
          {streak.days > 0 && (
            <Link to="/progress" className="sky-btn court__streak">
              <LampMark lit />
              <span className="court__num" aria-hidden="true">
                {ar(streak.days)}
              </span>
              <span className="court__days">{daysCount(streak.days)} على التوالي</span>
            </Link>
          )}
        </header>

        <Link to={`/riwaq?juz=${juz}`} className="court__iwan">
          {/* on a phone the arch covers the middle of the sky, so the sun is seen through it instead */}
          <Iwan juz={juz} tiles={tiles} light={light} current={plan.newPages[0]} riwaq={riwaq} orb={!wide && sky.t > 0.2 && sky.t < 0.8} arriving={arriving && order.length > 0} />
        </Link>

        <div className="court__act">
          {error ? (
            <p className="court__error">{error}. تأكد من الاتصال ثم أعد فتح الصفحة.</p>
          ) : (
            <>
              <h2 className="court__line display">{lead.title}</h2>
              <p className="court__sub muted">{lead.sub}</p>
              {lead.to && (
                <Link to={lead.to} className="btn btn--primary btn--big">
                  {lead.cta}
                </Link>
              )}
              {streak.away !== null && streak.away >= 3 && settings.intention && (
                <p className="court__why">كتبتَ يوم بدأت: «{settings.intention}»</p>
              )}
              <p className="court__juz muted">
                {juzLeft === 0
                  ? 'اكتمل هذا القوس.'
                  : juzLeft === tiles.length
                    ? 'كل صفحة تحفظها نجمة في هذا القوس.'
                    : `${juzLeft === 1 ? 'بقيت' : 'بقي'} ${pagesCount(juzLeft)} ليكتمل هذا القوس.`}
              </p>
            </>
          )}
        </div>
      </section>

      <div className="today__grid">
        {quran && left + done > 0 && <Wird quran={quran} plan={plan} left={left} done={done} today={today} />}
        <Week log={log} today={today} streak={streak} />
        {stories.length > 0 && (
          <section className="section today__stories">
            <header className="section__head">
              <h2>نافذة اليوم</h2>
            </header>
            <StoryBar stories={stories} seen={seen} onSeen={markSeen} />
          </section>
        )}
        <NextTale held={held} />
      </div>
    </div>
  );
}

/** One sentence and one button: whatever comes next, never a menu. */
function leadFor(a: {
  quran: Quran | null;
  plan: DailyPlan;
  streak: StreakInfo;
  held: number;
  left: number;
  done: number;
  started: boolean;
  anchor: string;
  guide?: number;
  halfDone: boolean;
}): { title: string; sub: string; cta?: string; to?: string } {
  const { quran, plan, streak, held, left, done, started, anchor, guide } = a;
  if (!quran) return { title: 'نجهّز وِردك…', sub: 'لحظة واحدة.' };
  const surah = (p: number) => surahsOnPage(quran, p)[0].name;
  const reviews = [...plan.near, ...plan.far];
  const fresh = plan.newPages[0];

  if (held === 604 && !reviews.length)
    return { title: 'المصحف كلّه في صدرك', sub: 'ما شاء الله. حافظ عليه بمراجعتك اليومية.', cta: 'شاهد رِواقك', to: '/riwaq' };
  if (left === 0)
    return {
      title: 'أتممت وِردك، وقنديلك مضيء',
      sub: `${dayPages(done, a.halfDone)} اليوم${done > 2 ? ' بين حفظ ومراجعة' : ''}. نلتقي غدًا إن شاء الله.`,
      cta: 'اقرأ حكاية من أهل القرآن',
      to: '/stories',
    };
  if (streak.away !== null && streak.away >= 3 && reviews.length)
    return {
      title: 'محفوظك ما زال ينتظرك',
      sub: 'لا تعوّض ما فات. راجع صفحة واحدة اليوم، وهذا يكفي لتعود.',
      cta: `راجع صفحة ${ar(reviews[0])}، ${surah(reviews[0])}`,
      to: `/page/${reviews[0]}?mode=review`,
    };
  if (fresh) {
    const going = guide === fresh;
    return {
      title: held === 0 ? 'ضع أول نجمة في رِواقك' : started ? 'أكمل، فقد بدأت' : 'قنديل اليوم ينتظرك',
      sub:
        plan.half === 'second'
          ? 'أكمل النصف الثاني من صفحة الأمس.'
          : going
            ? 'توقفت في منتصف الصفحة، ومكانك محفوظ.'
            : anchor && !started
              ? `موعدك ${anchor}، أو الآن إن تيسّر لك.`
              : 'نقسمها لك إلى مقاطع قصيرة: تسمع، ثم تملأ الفراغ، ثم تسمّع.',
      cta: `${going ? 'أكمل' : 'احفظ'} ${plan.half ? 'نصف ' : ''}صفحة ${ar(fresh)}، ${surah(fresh)}`,
      to: `/page/${fresh}?mode=new`,
    };
  }
  return {
    title: started ? 'بقيت المراجعة' : 'قنديل اليوم ينتظرك',
    sub: 'المراجعة هي التي تبقي الحفظ حيًّا.',
    cta: `راجع ${pagesObj(reviews.length)}`,
    to: `/page/${reviews[0]}?mode=review`,
  };
}

/* ---------- the week: seven lanterns on one rope ---------- */

export const DAYS = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];

/** Saturday is 0. */
export const weekday = () => (new Date().getDay() + 1) % 7;

function Week({ log, today, streak }: { log: ReturnType<typeof useStore.getState>['log']; today: string; streak: StreakInfo }) {
  const dow = weekday();
  return (
    <section className="section week">
      <header className="section__head">
        <h2>قناديل الأسبوع</h2>
        {streak.days > 0 && <span>{daysCount(streak.days)} على التوالي</span>}
      </header>
      <div className="card week__card">
        <svg className="week__rope" viewBox="0 0 700 60" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 4Q350 72 700 4" vectorEffect="non-scaling-stroke" />
        </svg>
        <ol className="week__row">
          {DAYS.map((name, i) => {
            const key = addDays(today, i - dow);
            const lit = isActive(log[key]);
            const rest = streak.rests.includes(key);
            return (
              <li key={name} className={`week__day ${key === today ? 'is-today' : ''} ${key > today ? 'is-ahead' : ''}`} style={{ '--i': i } as CSSProperties}>
                <span className="week__lamp">
                  <LampMark lit={lit} />
                </span>
                <span>{name}</span>
                <span className="sr-only">{lit ? 'أُنجز' : rest ? 'يوم راحة' : key > today ? 'لم يأتِ بعد' : 'لم يُنجز'}</span>
                {rest && <small aria-hidden="true">راحة</small>}
              </li>
            );
          })}
        </ol>
        <p className="week__note muted">لك يوم راحة كل أسبوع لا يقطع التوالي.</p>
      </div>
    </section>
  );
}

/* ---------- today's wird ---------- */

function Wird({ quran, plan, left, done, today }: { quran: Quran; plan: DailyPlan; left: number; done: number; today: string }) {
  const newTitle = plan.half ? (plan.half === 'first' ? 'حفظ النصف الأول' : 'حفظ النصف الثاني') : 'حفظ جديد';
  return (
    <section className="section wird">
      <header className="section__head">
        <h2>وِرد اليوم</h2>
        <span>{!left ? 'تمّ كلّه' : done ? `تمّ ${ar(done)} من ${ar(left + done)}` : pagesCount(left)}</span>
      </header>
      <div className="card wird__card">
        <Beads done={done} total={left + done} day={today} />
        <ul>
          <WirdRow quran={quran} title={newTitle} todo={plan.newPages} done={plan.doneNew} mode="new" icon={<StarIcon size={22} />} />
          <WirdRow quran={quran} title="مراجعة القريب" todo={plan.near} done={plan.doneReview} mode="review" icon={<RahlIcon size={22} />} />
          <WirdRow quran={quran} title="مراجعة البعيد" todo={plan.far} done={[]} mode="review" icon={<BeadsIcon size={22} />} />
        </ul>
      </div>
    </section>
  );
}

let shown = { day: '', done: 0 };

/** The wird as a string of beads: what is done has been passed along the thread. */
function Beads({ done, total, day }: { done: number; total: number; day: string }) {
  // coming back from a page, its bead slides over in front of the reader
  const [from] = useState(() => (shown.day === day ? shown.done : 0));
  const [at, setAt] = useState(from);
  useEffect(() => {
    shown = { day, done };
    const id = setTimeout(() => setAt(done), 350);
    return () => clearTimeout(id);
  }, [day, done]);
  return (
    <div className="beads" aria-hidden="true" style={{ '--n': total } as CSSProperties}>
      {Array.from({ length: total }, (_, i) => (
        <i key={i} className={i < at ? 'is-done' : undefined} style={{ '--i': i, '--k': Math.max(0, i - from) } as CSSProperties} />
      ))}
    </div>
  );
}

function WirdRow({ quran, title, todo, done, mode, icon }: { quran: Quran; title: string; todo: number[]; done: number[]; mode: 'new' | 'review'; icon: ReactNode }) {
  if (!todo.length && !done.length) return null;
  const names = [...new Set((todo.length ? todo : done).flatMap((p) => surahsOnPage(quran, p).map((s) => s.name)))];
  const body = (
    <>
      <span className="wird__icon">{todo.length ? icon : <CheckIcon size={20} strokeWidth={2.6} />}</span>
      <span className="wird__what">
        <strong>{title}</strong>
        <small className="muted">
          {names.slice(0, 3).join('، ')}
          {names.length > 3 && ` و${countOf(names.length - 3, 'سورة أخرى', 'سورتان', 'سور أخرى', 'سورة أخرى')}`}
        </small>
      </span>
      <span className="wird__state">{todo.length ? pagesCount(todo.length) : 'تمّ'}</span>
      {todo.length > 0 && <NextPageIcon size={18} className="wird__go" />}
    </>
  );
  return (
    <li>
      {todo.length ? (
        <Link to={`/page/${todo[0]}?mode=${mode}`} className="wird__row">
          {body}
        </Link>
      ) : (
        <div className="wird__row is-done">{body}</div>
      )}
    </li>
  );
}

/* ---------- the tale waiting ahead ---------- */

function NextTale({ held }: { held: number }) {
  const read = useStore((s) => s.readTales);
  const waiting = openTales(held).find((t) => !read.includes(t.id));
  const tale = waiting ?? nextTale(held);
  if (!tale) return null;
  return (
    <section className="section next">
      <header className="section__head">
        <h2>{waiting ? 'حكاية فُتحت لك' : 'الحكاية القادمة'}</h2>
      </header>
      <TaleCard tale={tale} held={held} to={waiting ? `/stories?tale=${tale.id}` : '/stories'} />
    </section>
  );
}
