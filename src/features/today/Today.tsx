import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { useStore } from '../../store/store';
import { hijriToday, usePlan, useQuran, weekdayToday } from '../../lib/hooks';
import { ar, daysCount, juzOf, juzPages, pagesCount, surahsOnPage, type Quran } from '../../lib/quran';
import { Tile } from '../../components/Tile';
import { CheckIcon, LanternIcon } from '../../icons/icons';
import { StoryBar } from '../stories/StoryViewer';
import { buildStories } from '../stories/dailyStories';
import './today.css';

export function Today() {
  const { quran, error } = useQuran();
  const { plan, today, streak, order } = usePlan(quran);
  const pages = useStore((s) => s.pages);
  const log = useStore((s) => s.log);
  const name = useStore((s) => s.settings.name);
  const seen = useStore((s) => s.seenStories);
  const markSeen = useStore((s) => s.markStorySeen);
  const navigate = useNavigate();

  const stories = useMemo(
    () => (quran ? buildStories({ quran, plan, pages, log, today, streak, navigate }) : []),
    [quran, plan, pages, log, today, streak, navigate],
  );

  const total = Object.keys(pages).length;
  const nextPage = order.find((p) => !pages[p]);
  const dueToday = plan.newPages.length + plan.near.length + plan.far.length;
  const doneToday = plan.doneNew.length + plan.doneReview.length;
  const allDone = dueToday === 0 && doneToday > 0;

  return (
    <div className="page today">
      <header className="today__head">
        <div>
          <p className="today__date muted">
            {weekdayToday()}، {hijriToday()}
          </p>
          <h1 className="today__title display">{name ? `أهلًا يا ${name}` : 'وردُ اليوم'}</h1>
        </div>
        <div className={`lantern ${streak > 0 ? 'is-lit' : ''}`} title="أيام متتالية من الحفظ أو المراجعة">
          <LanternIcon size={34} lit={streak > 0} />
          <span>{streak > 0 ? daysCount(streak) : 'أشعل فانوسك'}</span>
        </div>
      </header>

      {error && <p className="today__error">{error} تأكد من الاتصال ثم أعد فتح الصفحة.</p>}

      {stories.length > 0 && <StoryBar stories={stories} seen={seen} onSeen={markSeen} />}

      {quran && (
        <>
          {allDone ? (
            <Finished done={doneToday} />
          ) : (
            <div className="ward">
              <WardGroup
                title="الحفظ الجديد"
                hint={
                  plan.half === 'first'
                    ? 'النصف الأول من الصفحة اليوم، والنصف الثاني غدًا.'
                    : plan.half === 'second'
                      ? 'أكمل النصف الثاني من صفحة الأمس.'
                      : 'اقرأ، استمع، كرّر، ثم سمّع لنفسك.'
                }
                quran={quran}
                todo={plan.newPages}
                done={plan.doneNew}
                mode="new"
                empty={nextPage ? null : 'ما شاء الله، أتممت حفظ المصحف كاملًا.'}
              />
              <WardGroup
                title="المراجعة القريبة"
                hint="آخر ما حفظت، يُراجع كل يوم حتى يثبت."
                quran={quran}
                todo={plan.near}
                done={plan.doneReview.filter((p) => !plan.far.includes(p))}
                mode="review"
                empty={total === 0 ? 'تبدأ المراجعة بعد أول صفحة تحفظها.' : null}
              />
              {(plan.far.length > 0 || total > 5) && (
                <WardGroup
                  title="المراجعة البعيدة"
                  hint="صفحات قديمة حان موعدها، الأضعف أولًا."
                  quran={quran}
                  todo={plan.far}
                  done={[]}
                  mode="review"
                  empty="لا صفحات بعيدة مستحقة اليوم."
                />
              )}
            </div>
          )}

          {nextPage && <JuzStrip quran={quran} page={plan.newPages[0] ?? nextPage} />}
        </>
      )}
    </div>
  );
}

function WardGroup({
  title,
  hint,
  quran,
  todo,
  done,
  mode,
  empty,
}: {
  title: string;
  hint: string;
  quran: Quran;
  todo: number[];
  done: number[];
  mode: 'new' | 'review';
  empty: string | null;
}) {
  const pages = useStore((s) => s.pages);
  if (!todo.length && !done.length && !empty) return null;
  return (
    <section className="ward__group">
      <header className="ward__head">
        <h2>{title}</h2>
        {todo.length + done.length > 0 && (
          <span className="ward__count">
            {ar(done.length)} / {ar(todo.length + done.length)}
          </span>
        )}
      </header>
      <p className="ward__hint muted">{hint}</p>
      {todo.length === 0 && done.length === 0 ? (
        <p className="ward__empty muted">{empty}</p>
      ) : (
        <ul className="ward__list">
          {todo.map((p) => (
            <li key={p}>
              <Link to={`/page/${p}?mode=${mode}`} className="ward__row">
                <span className="ward__tile">
                  <Tile state={pages[p] ? { strength: pages[p].strength, due: false } : null} current={mode === 'new'} />
                  <span>{ar(p)}</span>
                </span>
                <span className="ward__what">
                  <strong>{surahsOnPage(quran, p).map((s) => s.name).join('، ')}</strong>
                  <small className="muted">
                    الصفحة {ar(p)}، الجزء {ar(juzOf(p))}
                  </small>
                </span>
                <span className="ward__go">{mode === 'new' ? 'ابدأ الحفظ' : 'راجِع'}</span>
              </Link>
            </li>
          ))}
          {done.map((p) => (
            <li key={p} className="ward__row is-done">
              <span className="ward__tile">
                <CheckIcon size={20} />
              </span>
              <span className="ward__what">
                <strong>{surahsOnPage(quran, p).map((s) => s.name).join('، ')}</strong>
                <small className="muted">الصفحة {ar(p)}، تمّت اليوم</small>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Finished({ done }: { done: number }) {
  return (
    <motion.section
      className="finished"
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5 }}
    >
      <h2 className="display">أتممت وِرد اليوم</h2>
      <p>
        {pagesCount(done)} بين حفظ ومراجعة. بارك الله في وقتك، ونلتقي غدًا على صفحة جديدة.
      </p>
      <Link to="/mosaic" className="btn btn--primary">
        شاهد الفسيفساء
      </Link>
    </motion.section>
  );
}

/** The juz you're working in, as a strip of tiles: where you are in the bigger picture. */
function JuzStrip({ quran, page }: { quran: Quran; page: number }) {
  const pages = useStore((s) => s.pages);
  const juz = juzOf(page);
  const list = juzPages(juz);
  const doneCount = list.filter((p) => pages[p]).length;
  return (
    <section className="juz-strip">
      <header className="ward__head">
        <h2>الجزء {ar(juz)}</h2>
        <span className="ward__count">
          {ar(doneCount)} / {ar(list.length)}
        </span>
      </header>
      <p className="ward__hint muted">
        {doneCount === 0
          ? `أول بلاطة فيه: ${surahsOnPage(quran, page)[0].name}.`
          : `باقي ${pagesCount(list.length - doneCount)} لتكمل هذا الجزء.`}
      </p>
      <div className="juz-strip__tiles">
        {list.map((p) => (
          <Link key={p} to={`/page/${p}`} aria-label={`الصفحة ${ar(p)}`}>
            <Tile state={pages[p] ? { strength: pages[p].strength, due: false } : null} current={p === page} />
          </Link>
        ))}
      </div>
    </section>
  );
}
