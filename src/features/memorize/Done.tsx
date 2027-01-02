import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { useStore } from '../../store/store';
import { buzz, useJuzTiles, usePlan, useQuran, useTop } from '../../lib/hooks';
import { lettersOnPages } from '../../lib/passages';
import { ar, countOf, dayPages, daysCount, juzName, juzOf, juzPages, pagesCount, surahsOnPage } from '../../lib/quran';
import { taleOpenedAt } from '../../content/tales';
import { noteFor } from '../../content/surah-notes';
import { cellOf, shapeOf } from '../../components/arch-shape';
import { Scene } from '../../components/Scene';
import { EarnedStar, settle, type EarnedStarHandle } from '../../components/EarnedStar';
import { sparks } from '../../lib/motion';
import { useStage } from '../../lib/stage';
import { TaleCover } from '../stories/TaleCover';
import { TaleReader } from '../stories/Tales';
import { SaveInvite } from '../account/SaveInvite';
import './done.css';

/**
 * The end of a sitting, and the one place the app celebrates.
 * With a page: its star is earned, and the reader sets it in the arch. When nothing is left for the day, the lamp takes light.
 */
export function Done() {
  const { n } = useParams();
  const page = n ? Number(n) : null;
  const { quran } = useQuran();
  const { plan, today, streak, order } = usePlan(quran);
  const pages = useStore((s) => s.pages);
  const log = useStore((s) => s.log);
  const [tale, setTale] = useState(false);

  const halfPage = log[today]?.halfPage;
  const focus = page ?? plan.doneNew.at(-1) ?? halfPage ?? plan.doneReview.at(-1) ?? 1;
  const juz = juzOf(focus);
  const tiles = useJuzTiles(juz, order);
  const stage = useStage(216);
  const room = useRef<HTMLDivElement>(null);
  const big = useRef<EarnedStarHandle>(null);
  // the page just finished hangs in the sky of its arch until the reader sets it in the wall
  const [set, setSet] = useState(page === null);
  const [lit, setLit] = useState(false);
  useTop('wall');

  const { geo, u, wide } = stage;
  const shape = shapeOf(geo);
  const k = tiles.findIndex((t) => t.page === page);
  const sky = (shape.sill - geo.top) * u;
  const size = Math.min((wide ? 190 : 146) * u, sky * 0.46);
  const spot = { x: shape.cx * u, y: geo.top * u + sky * 0.36 };
  const colour = `s${(page && pages[page]?.strength) || 0}`;

  useEffect(() => {
    if (!set) buzz([12, 50, 24]);
    // once, when it is earned
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const place = () => {
    const to = cellOf(k, tiles.length, shape);
    big.current?.fly(to.x * u, to.y * u, shape.cell * 0.95 * u, () => {
      setSet(true);
      buzz([20, 30, 40]);
    });
  };

  useEffect(() => {
    if (set && page !== null) settle(room.current?.querySelectorAll('.arch__tile')[k]);
  }, [set, page, k]);

  // when nothing is left for today the lamp takes light
  const finished = !!quran && plan.newPages.length + plan.near.length + plan.far.length === 0;
  useEffect(() => {
    if (!set || !finished) return;
    const id = setTimeout(
      () => {
        setLit(true);
        buzz(18);
        sparks(room.current, spot.x, geo.top * u + sky * 0.42, 16, ['#ffd98a', '#f08a24'], 130 * u, 14);
      },
      page === null ? 700 : 900,
    );
    return () => clearTimeout(id);
    // the size of the window has no say in it
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [set, finished, page]);

  const letters = useMemo(
    () =>
      !quran
        ? 0
        : page
          ? lettersOnPages(quran, [page])
          : lettersOnPages(quran, [...plan.doneNew, ...plan.doneReview]) + (halfPage ? Math.round(lettersOnPages(quran, [halfPage]) / 2) : 0),
    [quran, page, plan.doneNew, plan.doneReview, halfPage],
  );

  if (page !== null && !pages[page]) return <Navigate to="/" replace />;
  if (!quran) return null;

  const held = Object.keys(pages).length;
  const juzLeft = juzPages(juz).filter((p) => !pages[p]).length;
  const reviews = [...plan.near, ...plan.far];
  const doneCount = plan.doneNew.length + plan.doneReview.length;
  const opened = page !== null && plan.doneNew.includes(page) ? taleOpenedAt(held) : null;
  // a surah that is now complete, and only because of this page
  const surah = page !== null ? surahsOnPage(quran, page).find((s) => range(s.pages).every((p) => pages[p])) : undefined;
  const note = surah && noteFor(surah.id);
  const juzWhole = page !== null && juzLeft === 0;

  const title = held === 604 && page
    ? 'اكتمل الرِّواق، واكتمل المصحف في صدرك'
    : juzWhole
      ? `اكتمل قوس ${juzName(juz)}`
      : page
        ? surah
          ? `أتممت سورة ${surah.name}`
          : 'نجمة جديدة في رِواقك'
        : finished
          ? 'اكتمل وِردك، وامتلأ قنديلك نورًا'
          : 'خطوة طيبة في وِرد اليوم';

  const line = juzWhole
    ? 'الحمد لله الذي بنعمته تتمّ الصالحات.'
    : page
      ? `الصفحة ${ar(page)} أخذت مكانها.`
      : `${dayPages(doneCount, !!halfPage)} ${doneCount > 2 ? 'بين حفظ ومراجعة' : 'اليوم'}.`;
  const more = juzWhole
    ? ''
    : page
      ? `${juzLeft === 1 ? 'بقيت' : 'بقي'} ${pagesCount(juzLeft)} ليكتمل هذا القوس.`
      : streak.days > 1
        ? `هذا يومك ${ar(streak.days)} على التوالي.`
        : 'بارك الله في وقتك.';

  const bare = set ? tiles : tiles.map((t) => (t.page === page ? { ...t, state: null } : t));
  const say = wide ? 'rise' : 'is-coming';
  const words = (
    <h1 key={String(set)} className={`done__title ${say}`}>
      {set ? title : 'الحمد لله'}
    </h1>
  );
  const sub = (
    <p key={`p${set}`} className={say}>
      {set ? line : 'الذي بنعمته تتمّ الصالحات.'}
    </p>
  );
  const said = (
    <div className="done__say">
      {words}
      {sub}
    </div>
  );

  return (
    <div className={`done ${juzWhole && set ? 'is-juz' : ''} ${set ? '' : 'is-earned'}`}>
      <Scene
        ref={room}
        stage={stage}
        tiles={bare}
        current={set ? undefined : page!}
        light={set ? (finished && lit ? 1 : 0.5) : null}
        falling={page !== null}
        label={`قوس ${juzName(juz)}`}
        orb={set}
        words={!wide && words}
        sub={sub}
        hung={set ? undefined : sky * 0.36 + size / 2}
        inside={
          page !== null && (
            <>
              <i className={`done__glow ${set ? 'is-gone' : ''}`} style={{ left: spot.x, top: spot.y, width: size * 1.65, height: size * 1.65 }} aria-hidden="true" />
              {!set && (
                <EarnedStar ref={big} room={room} x={spot.x} y={spot.y} size={size} colour={colour} wide={wide} />
              )}
            </>
          )
        }
      >
        {!set ? (
          <div className="done__text" key="earned">
            {wide && said}
            <p className="done__whole rise">صفحة كاملة صارت في صدرك.</p>
            <div className="done__go rise">
              <button className="btn btn--primary btn--big" onClick={place}>
                ضعها في القوس
              </button>
              <Link className="btn btn--text is-soft" to="/" replace>
                أكتفي الآن
              </Link>
            </div>
          </div>
        ) : (
          <div className="done__text" key="set">
            {wide && said}
            {more && <p className="done__whole rise">{more}</p>}
            <div className="done__go rise">
              {reviews.length > 0 ? (
                <Link className="btn btn--primary btn--big" to={`/page/${reviews[0]}?mode=review`} replace>
                  تابع إلى المراجعة، {pagesCount(reviews.length)}
                </Link>
              ) : plan.newPages.length > 0 ? (
                <Link className="btn btn--primary btn--big" to={`/page/${plan.newPages[0]}?mode=new`} replace>
                  احفظ الصفحة التالية
                </Link>
              ) : null}
              <Link className={`btn ${finished ? 'btn--primary btn--big' : 'btn--text is-soft'}`} to="/" replace>
                {finished ? 'إلى الغد إن شاء الله' : 'أكتفي الآن'}
              </Link>
            </div>
            {opened ? (
              <button className="done__tale card rise" onClick={() => setTale(true)}>
                <span className="done__cover">
                  <TaleCover tale={opened} />
                </span>
                <span>
                  <small>فُتحت لك حكاية</small>
                  <strong>{opened.title}</strong>
                </span>
              </button>
            ) : (
              note && (
                <p className="done__note card rise">
                  <strong>وقفة مع سورة {surah!.name}</strong> {note.pause}
                </p>
              )
            )}
            <p className="done__letters rise">
              قرأت نحو {countOf(letters, 'حرف واحد', 'حرفين', 'أحرف', 'حرفًا')}. قال ﷺ: «من قرأ حرفًا من كتاب الله فله به حسنة، والحسنة بعشر
              أمثالها» <span>(الترمذي)</span>
            </p>
            {page !== null && <SaveInvite />}
          </div>
        )}
      </Scene>
      <TaleReader tale={tale ? opened : null} onClose={() => setTale(false)} />
      <span className="sr-only" role="status">
        {set && `${title}. ${streak.days > 0 ? `${daysCount(streak.days)} على التوالي حتى ${today}.` : ''}`}
      </span>
    </div>
  );
}

const range = ([a, b]: [number, number]) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
