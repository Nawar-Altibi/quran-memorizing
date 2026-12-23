import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../../store/store';
import { hijriToday, useJuzTiles, usePlan, useQuran, weekdayToday } from '../../lib/hooks';
import { ar, countOf, dayPages, daysCount, juzOf, juzPages, pagesCount, pagesObj, surahsOnPage, type Quran } from '../../lib/quran';
import { addDays, isActive, type DailyPlan, type StreakInfo } from '../../lib/scheduler';
import { Arch, LanternMark } from '../../components/Arch';
import { Tile } from '../../components/Tile';
import { TaleCover } from '../stories/TaleCover';
import { nextTale, openTales } from '../../content/tales';
import { CheckIcon } from '../../icons/icons';
import { StoryBar } from '../stories/StoryViewer';
import { buildStories } from '../stories/dailyStories';
import './today.css';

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
      <section className="hero">
        <header className="hero__head">
          <p className="muted">
            {weekdayToday()}، {hijriToday()}
          </p>
          <h1 className="display">{settings.name ? `أهلًا يا ${settings.name}` : 'أهلًا بك في وِردك'}</h1>
        </header>

        <Link to={`/riwaq?juz=${juz}`} className="hero__arch">
          <Arch
            tiles={tiles}
            light={light}
            current={plan.newPages[0]}
            label={`قوس الجزء ${ar(juz)}: محفوظ ${ar(tiles.length - juzLeft)} من ${ar(tiles.length)} صفحة. افتح الرِّواق.`}
          />
        </Link>

        <div className="hero__act">
          {error ? (
            <p className="hero__error">{error}. تأكد من الاتصال ثم أعد فتح الصفحة.</p>
          ) : (
            <>
              <h2 className="hero__line">{lead.title}</h2>
              <p className="hero__sub muted">{lead.sub}</p>
              {lead.to && (
                <Link to={lead.to} className="btn btn--primary btn--big">
                  {lead.cta}
                </Link>
              )}
              {streak.away !== null && streak.away >= 3 && settings.intention && (
                <p className="hero__why">كتبتَ يوم بدأت: «{settings.intention}»</p>
              )}
              <p className="hero__juz muted">
                {juzLeft === 0
                  ? `اكتمل قوس الجزء ${ar(juz)}.`
                  : juzLeft === tiles.length
                    ? `هذا قوس الجزء ${ar(juz)}، وكل صفحة تحفظها نجمة فيه.`
                    : `${juzLeft === 1 ? 'بقيت' : 'بقي'} ${pagesCount(juzLeft)} ليكتمل قوس الجزء ${ar(juz)}.`}
              </p>
            </>
          )}
        </div>
      </section>

      <div className="today__cols">
        <div>
          <Week log={log} today={today} streak={streak} />
          {quran && left + done > 0 && <Wird quran={quran} plan={plan} />}
        </div>
        <div>
          {stories.length > 0 && (
            <section className="section">
              <header className="section__head">
                <h2>نافذة اليوم</h2>
              </header>
              <StoryBar stories={stories} seen={seen} onSeen={markSeen} />
            </section>
          )}
          <NextTale held={held} />
        </div>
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

/* ---------- the week, as lanterns ---------- */

const DAYS = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];

function Week({ log, today, streak }: { log: ReturnType<typeof useStore.getState>['log']; today: string; streak: StreakInfo }) {
  const dow = (new Date().getDay() + 1) % 7; // Saturday = 0
  return (
    <section className="section week">
      <header className="section__head">
        <h2>قناديل الأسبوع</h2>
        {streak.days > 0 && <span>{daysCount(streak.days)} على التوالي</span>}
      </header>
      <ol className="week__row">
        {DAYS.map((name, i) => {
          const key = addDays(today, i - dow);
          const lit = isActive(log[key]);
          const rest = streak.rests.includes(key);
          return (
            <li key={name} className={`week__day ${key === today ? 'is-today' : ''} ${key > today ? 'is-ahead' : ''}`}>
              <span className="week__lamp">
                <LanternMark lit={lit} />
              </span>
              <span>{name}</span>
              <span className="sr-only">{lit ? 'أُنجز' : rest ? 'يوم راحة' : key > today ? 'لم يأتِ بعد' : 'لم يُنجز'}</span>
              {rest && <small aria-hidden="true">راحة</small>}
            </li>
          );
        })}
      </ol>
      <p className="week__note muted">لك يوم راحة كل أسبوع لا يقطع التوالي.</p>
    </section>
  );
}

/* ---------- today's wird ---------- */

function Wird({ quran, plan }: { quran: Quran; plan: DailyPlan }) {
  const doneNear = plan.doneReview;
  return (
    <section className="section">
      <header className="section__head">
        <h2>وِرد اليوم</h2>
      </header>
      <ul className="wird">
        <WirdRow
          quran={quran}
          title={plan.half ? (plan.half === 'first' ? 'حفظ النصف الأول' : 'حفظ النصف الثاني') : 'حفظ جديد'}
          todo={plan.newPages}
          done={plan.doneNew}
          mode="new"
        />
        <WirdRow quran={quran} title="مراجعة القريب" todo={plan.near} done={doneNear} mode="review" />
        <WirdRow quran={quran} title="مراجعة البعيد" todo={plan.far} done={[]} mode="review" />
      </ul>
    </section>
  );
}

function WirdRow({ quran, title, todo, done, mode }: { quran: Quran; title: string; todo: number[]; done: number[]; mode: 'new' | 'review' }) {
  const pages = useStore((s) => s.pages);
  if (!todo.length && !done.length) return null;
  const names = [...new Set((todo.length ? todo : done).flatMap((p) => surahsOnPage(quran, p).map((s) => s.name)))];
  const body = (
    <>
      <span className="wird__what">
        <strong>{title}</strong>
        <small className="muted">
          {names.slice(0, 3).join('، ')}
          {names.length > 3 && ` و${countOf(names.length - 3, 'سورة أخرى', 'سورتان', 'سور أخرى', 'سورة أخرى')}`}
        </small>
      </span>
      <span className="wird__tiles" aria-hidden="true">
        {done.map((p) => (
          <span key={p} className="wird__done">
            <CheckIcon size={14} strokeWidth={3} />
          </span>
        ))}
        {todo.map((p) => (
          <Tile key={p} size={24} state={pages[p] ? { strength: pages[p].strength, due: false } : null} current={mode === 'new'} />
        ))}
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
  const left = tale.unlock - held;
  return (
    <section className="section">
      <header className="section__head">
        <h2>{waiting ? 'حكاية فُتحت لك' : 'الحكاية القادمة'}</h2>
      </header>
      <Link to={waiting ? `/stories?tale=${tale.id}` : '/stories'} className="next-tale">
        <span className="next-tale__cover">
          <TaleCover tale={tale} locked={!waiting} />
        </span>
        <span className="next-tale__text">
          <strong className="display">{tale.title}</strong>
          <span>{tale.hook}</span>
          <small>{waiting ? 'اقرأها الآن' : `تُفتح بعد ${pagesObj(left)}`}</small>
        </span>
      </Link>
    </section>
  );
}
