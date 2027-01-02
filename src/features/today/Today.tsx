import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../../store/store';
import { hijriDayMonth, hijriToday, useJuzTiles, usePlan, useQuran, useTop, weekdayToday } from '../../lib/hooks';
import { ar, countOf, dayPages, daysCount, juzName, juzOf, juzPages, pagesCount, pagesObj, surahsOnPage, type Quran } from '../../lib/quran';
import { addDays, isActive, type DailyPlan, type StreakInfo } from '../../lib/scheduler';
import { useStage } from '../../lib/stage';
import { LampMark } from '../../components/Lamp';
import { Scene } from '../../components/Scene';
import { TaleCard } from '../stories/TaleCard';
import { nextTale, openTales } from '../../content/tales';
import { BeadsIcon, CheckIcon, RahlIcon, StarIcon } from '../../icons/icons';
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
  useTop('wall');
  const { quran, error } = useQuran();
  const { plan, today, streak, order } = usePlan(quran);
  const pages = useStore((s) => s.pages);
  const log = useStore((s) => s.log);
  const settings = useStore((s) => s.settings);
  const guide = useStore((s) => s.guide);
  const seen = useStore((s) => s.seenStories);
  const markSeen = useStore((s) => s.markStorySeen);
  const navigate = useNavigate();
  const stage = useStage();
  const { wide } = stage;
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

  const lead: Lead = error
    ? { title: 'لم يُفتح المصحف', sub: `${error}. تأكد من الاتصال ثم أعد فتح الصفحة.` }
    : leadFor({ quran, plan, streak, held, left, done, started, anchor: settings.anchor, guide: guide?.page, halfDone: !!log[today]?.halfPage });
  const juzLeft = juzPages(juz).filter((p) => !pages[p]).length;
  const room =
    juzLeft === 0
      ? 'اكتمل هذا القوس.'
      : juzLeft === tiles.length
        ? 'كل صفحة تحفظها نجمة في هذا القوس.'
        : `${juzLeft === 1 ? 'بقيت' : 'بقي'} ${pagesCount(juzLeft)} ليكتمل هذا القوس.`;
  const why = streak.away !== null && streak.away >= 3 && settings.intention && <p className="today__why">كتبتَ يوم بدأت: «{settings.intention}»</p>;
  const hello = settings.name ? `أهلًا يا ${settings.name}` : '';
  const cta = lead.to && (
    <Link to={lead.to} className="btn btn--primary btn--big">
      {lead.cta}
    </Link>
  );
  const days = streak.days > 0 && (
    <Link to="/progress" className={wide ? 'today__days' : 'scene__corner scene__corner--end today__days'}>
      <LampMark lit />
      {wide ? <span>{daysCount(streak.days)} على التوالي</span> : <strong aria-hidden="true">{ar(streak.days)}</strong>}
      {!wide && <span className="sr-only">{daysCount(streak.days)} على التوالي</span>}
    </Link>
  );
  const wird = quran && left + done > 0 && <Wird quran={quran} plan={plan} left={left} done={done} today={today} beads={wide} />;

  return (
    <div className="today">
      <Scene
        stage={stage}
        tiles={tiles}
        current={plan.newPages[0]}
        arriving={arriving && order.length > 0}
        light={light}
        to={`/riwaq?juz=${juz}`}
        next="/riwaq"
        label={`${juzName(juz)}: محفوظ ${ar(tiles.length - juzLeft)} من ${ar(tiles.length)} صفحة. افتح الرِّواق.`}
        words={
          !wide && (
            <>
              <h1 className={lead.title.length > 21 ? 'is-long' : ''}>{lead.title}</h1>
              <p>{lead.sub}</p>
            </>
          )
        }
        corners={
          !wide && (
            <>
              <p className="scene__corner scene__corner--start today__date">
                <span>{weekdayToday()}</span>
                <small>{hijriDayMonth(today)}</small>
              </p>
              {days}
            </>
          )
        }
      >
        {wide ? (
          <>
            <div className="today__line rise">
              <span>
                {hello && <strong>{hello}</strong>}
                {weekdayToday()} {hijriToday()}
              </span>
              {days}
            </div>
            <div className="today__lead rise">
              <h1>{lead.short ?? lead.title}</h1>
              <p className="muted">{lead.sub}</p>
            </div>
            <div className="today__go rise">
              {cta}
              {left === 0 && done > 0 ? (
                <Link to="/riwaq" className="btn btn--text">
                  انظر إلى رِواقك
                </Link>
              ) : (
                <p className="muted">{room}</p>
              )}
            </div>
            {why}
            {wird}
          </>
        ) : (
          <>
            {cta}
            {left + done > 0 && <Beads done={done} total={left + done} day={today} />}
            {why}
            <p className="today__room muted">
              {hello && `${hello}. `}
              {room}
            </p>
          </>
        )}
      </Scene>

      <div className="page today__more">
        <div className="today__grid">
          {!wide && wird}
          <Week log={log} today={today} streak={streak} wide={wide} />
          <NextTale held={held} />
          {stories.length > 0 && (
            <section className="today__stories">
              <header className="section__head">
                <h2>نافذة اليوم</h2>
              </header>
              <StoryBar stories={stories} seen={seen} onSeen={markSeen} />
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

interface Lead {
  title: string;
  /** the same in fewer words, where it is written large */
  short?: string;
  sub: string;
  cta?: string;
  to?: string;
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
}): Lead {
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
      short: 'قنديلك مضيء',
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

/** Where the rope is at each of the seven, as a share of how deep it hangs. */
const SAG = DAYS.map((_, i) => 1 - ((i - 3) / 3.5) ** 2);

function Week({ log, today, streak, wide }: { log: ReturnType<typeof useStore.getState>['log']; today: string; streak: StreakInfo; wide: boolean }) {
  const dow = weekday();
  const note = 'لك يوم راحة كل أسبوع لا يقطع التوالي.';
  return (
    <section className="week">
      <header className="section__head">
        <h2>قناديل الأسبوع</h2>
        <span>{wide ? note : streak.days > 0 && `${daysCount(streak.days)} على التوالي`}</span>
      </header>
      <div className="card week__card">
        <svg className="week__rope" viewBox="0 0 700 40" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 1Q350 77 700 1" vectorEffect="non-scaling-stroke" />
        </svg>
        <ol className="week__row">
          {DAYS.map((name, i) => {
            const key = addDays(today, i - dow);
            const lit = isActive(log[key]);
            const rest = streak.rests.includes(key);
            return (
              <li key={name} className={`week__day ${key === today ? 'is-today' : ''} ${key > today ? 'is-ahead' : ''}`} style={{ '--sag': SAG[i].toFixed(3), '--i': i } as CSSProperties}>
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
      </div>
      {!wide && <p className="week__note muted">{note}</p>}
    </section>
  );
}

/* ---------- today's wird ---------- */

function Wird({ quran, plan, left, done, today, beads }: { quran: Quran; plan: DailyPlan; left: number; done: number; today: string; beads: boolean }) {
  const newTitle = plan.half ? (plan.half === 'first' ? 'حفظ النصف الأول' : 'حفظ النصف الثاني') : 'حفظ جديد';
  const state = !left ? 'تمّ كلّه' : done ? `تمّ ${ar(done)} من ${ar(left + done)}` : pagesCount(left);
  return (
    <section className={`wird ${beads ? 'rise' : ''}`}>
      <header className="section__head">
        <h2>وِرد اليوم</h2>
        {beads ? (
          <>
            <Beads done={done} total={left + done} day={today} />
            <span className="sr-only">{state}</span>
          </>
        ) : (
          <span>{state}</span>
        )}
      </header>
      <ul className="card rows wird__card">
        <WirdRow quran={quran} title={newTitle} todo={plan.newPages} done={plan.doneNew} mode="new" icon={<StarIcon size={23} />} />
        <WirdRow quran={quran} title="مراجعة القريب" todo={plan.near} done={plan.doneReview} mode="review" icon={<RahlIcon size={23} />} />
        <WirdRow quran={quran} title="مراجعة البعيد" todo={plan.far} done={[]} mode="review" icon={<BeadsIcon size={23} />} />
      </ul>
    </section>
  );
}

let shown = { day: '', done: 0 };

/** The wird as a string of beads: what is done has been passed along the thread. */
function Beads({ done, total, day }: { done: number; total: number; day: string }) {
  // coming back from a page, its bead slides over in front of the reader
  const [from] = useState(() => (shown.day === day ? shown.done : 0));
  useEffect(() => {
    shown = { day, done };
  }, [day, done]);
  return (
    <div className="beads" aria-hidden="true" style={{ '--n': total } as CSSProperties}>
      {Array.from({ length: total }, (_, i) => (
        <i key={i} className={i < done ? `is-done ${i >= from ? 'is-new' : ''}` : undefined} style={{ '--k': Math.max(0, i - from) } as CSSProperties} />
      ))}
    </div>
  );
}

function WirdRow({ quran, title, todo, done, mode, icon }: { quran: Quran; title: string; todo: number[]; done: number[]; mode: 'new' | 'review'; icon: ReactNode }) {
  if (!todo.length && !done.length) return null;
  const names = [...new Set((todo.length ? todo : done).flatMap((p) => surahsOnPage(quran, p).map((s) => s.name)))];
  const body = (
    <>
      <span className="wird__icon">{todo.length ? icon : <CheckIcon size={23} />}</span>
      <span className="wird__what">
        <strong>{title}</strong>
        <small>
          {names.slice(0, 3).join('، ')}
          {names.length > 3 && ` و${countOf(names.length - 3, 'سورة أخرى', 'سورتان', 'سور أخرى', 'سورة أخرى')}`}
        </small>
      </span>
      <span className="wird__state">{todo.length ? pagesCount(todo.length) : 'تمّ'}</span>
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
    <section className="today__tale">
      <header className="section__head">
        <h2>{waiting ? 'حكاية فُتحت لك' : 'الحكاية القادمة'}</h2>
      </header>
      <TaleCard tale={tale} held={held} to={waiting ? `/stories?tale=${tale.id}` : '/stories'} />
    </section>
  );
}
