import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { useStore } from '../../store/store';
import { buzz, useJuzTiles, useMedia, usePlan, useQuran, useRiwaq, useSkyTone } from '../../lib/hooks';
import { lettersOnPages } from '../../lib/passages';
import { ar, countOf, dayPages, daysCount, juzName, juzOf, juzPages, pagesCount, surahsOnPage } from '../../lib/quran';
import { taleOpenedAt } from '../../content/tales';
import { noteFor } from '../../content/surah-notes';
import { Iwan } from '../../components/Iwan';
import { Sky } from '../../components/Sky';
import { TaleCover } from '../stories/TaleCover';
import { TaleReader } from '../stories/Tales';
import { SaveInvite } from '../account/SaveInvite';
import './done.css';

/**
 * The end of a sitting, and the one place the app celebrates.
 * With a page: its star is set into the arch. Without: the day's lantern is lit.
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
  const riwaq = useRiwaq();
  const sky = useSkyTone();
  const wide = useMedia('(min-width: 960px)');

  // first the star is set, then the lamp of the day takes light
  const [lit, setLit] = useState(false);
  useEffect(() => {
    const land = page ? setTimeout(() => buzz(18), 1350) : 0;
    const light = setTimeout(() => setLit(true), page ? 2100 : 700);
    return () => {
      clearTimeout(land);
      clearTimeout(light);
    };
  }, [page]);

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
  const allDone = plan.newPages.length + reviews.length === 0;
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
        : allDone
          ? 'اكتمل وِردك، وامتلأ قنديلك نورًا'
          : 'خطوة طيبة في وِرد اليوم';

  const line = juzWhole
    ? 'الحمد لله الذي بنعمته تتمّ الصالحات.'
    : page
      ? `الصفحة ${ar(page)} أخذت مكانها. ${juzLeft === 1 ? 'بقيت' : 'بقي'} ${pagesCount(juzLeft)} ليكتمل القوس.`
      : `${dayPages(doneCount, !!halfPage)} ${doneCount > 2 ? 'بين حفظ ومراجعة' : 'اليوم'}. ${streak.days > 1 ? `هذا يومك ${ar(streak.days)} على التوالي.` : 'بارك الله في وقتك.'}`;

  return (
    <div className={`done ${juzWhole ? 'is-juz' : ''}`}>
      <Sky size="today" birds />
      <div className="done__arch">
        <Iwan
          key={focus}
          juz={juz}
          tiles={tiles}
          riwaq={riwaq}
          fresh={page ?? undefined}
          light={allDone && lit ? 1 : 0.35}
          orb={!wide && sky.t > 0.2 && sky.t < 0.8}
          label={`قوس ${juzName(juz)}`}
        />
      </div>
      <motion.div
        className="done__text"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: page ? 1.5 : 0.3, duration: 0.5, ease: [0.23, 1, 0.32, 1] }}
      >
        <h1 className="display">{title}</h1>
        <p>{line}</p>
        <p className="done__letters muted">
          قرأت نحو {countOf(letters, 'حرف واحد', 'حرفين', 'أحرف', 'حرفًا')}. قال ﷺ: «من قرأ حرفًا من كتاب الله فله به حسنة، والحسنة بعشر
          أمثالها» <span>(الترمذي)</span>
        </p>

        {opened ? (
          <button className="done__tale card" onClick={() => setTale(true)}>
            <span className="done__cover">
              <TaleCover tale={opened} />
            </span>
            <span>
              <strong>فُتحت لك حكاية</strong>
              <span className="display">{opened.title}</span>
            </span>
          </button>
        ) : (
          note && (
            <p className="done__note card">
              <strong className="display">وقفة مع سورة {surah!.name}</strong> {note.pause}
            </p>
          )
        )}

        <div className="done__go">
          {reviews.length > 0 ? (
            <Link className="btn btn--primary btn--big" to={`/page/${reviews[0]}?mode=review`} replace>
              تابع إلى المراجعة، {pagesCount(reviews.length)}
            </Link>
          ) : plan.newPages.length > 0 ? (
            <Link className="btn btn--primary btn--big" to={`/page/${plan.newPages[0]}?mode=new`} replace>
              احفظ الصفحة التالية
            </Link>
          ) : null}
          <Link className={`btn ${allDone ? 'btn--primary btn--big' : 'btn--quiet'}`} to="/" replace>
            {allDone ? 'إلى الغد إن شاء الله' : 'أكتفي الآن'}
          </Link>
        </div>
        {page !== null && <SaveInvite />}
      </motion.div>
      <TaleReader tale={tale ? opened : null} onClose={() => setTale(false)} />
      <span className="sr-only" role="status">
        {title}. {streak.days > 0 && `${daysCount(streak.days)} على التوالي حتى ${today}.`}
      </span>
    </div>
  );
}

const range = ([a, b]: [number, number]) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
