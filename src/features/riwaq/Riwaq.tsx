import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence } from 'motion/react';
import { useStore } from '../../store/store';
import { useJuzTiles, usePlan, useQuran, useToday } from '../../lib/hooks';
import { ar, countOf, daysObj, juzOf, juzPages, surahsOnPage, TOTAL_PAGES, type Quran } from '../../lib/quran';
import { daysBetween } from '../../lib/scheduler';
import { periodAt } from '../../lib/sky';
import { Arch } from '../../components/Arch';
import { Sheet } from '../../components/Sheet';
import { Tile } from '../../components/Tile';
import './riwaq.css';

const LEGEND = [
  { s: 0, label: 'جديدة' },
  { s: 2, label: 'تثبت' },
  { s: 4, label: 'راسخة' },
  { s: 5, label: 'متقنة' },
] as const;

/** The whole Quran as an arcade: thirty arches, one per juz. */
export function Riwaq() {
  const { quran } = useQuran();
  const { order, plan } = usePlan(quran);
  const pages = useStore((s) => s.pages);
  const startMode = useStore((s) => s.settings.startMode);
  const [params, setParams] = useSearchParams();
  const asked = Number(params.get('juz'));
  const open = asked >= 1 && asked <= 30 ? asked : null;
  const setOpen = (j: number | null) => setParams(j ? { juz: String(j) } : {}, { replace: true });

  const held = Object.keys(pages).length;
  const juzList = useMemo(() => {
    const list = Array.from({ length: 30 }, (_, i) => i + 1);
    return startMode === 'backward' ? list.reverse() : list;
  }, [startMode]);
  const whole = juzList.filter((j) => juzPages(j).every((p) => pages[p])).length;
  const next = plan.newPages[0] ?? order.find((p) => !pages[p]);
  const here = next ? juzOf(next) : null;

  return (
    <div className="page page--wide riwaq">
      <header className="riwaq__head">
        <h1 className="display">الرِّواق</h1>
        <p>
          {held === 0
            ? 'في أروقة المساجد كان الناس يحفظون القرآن. هذا رِواقك: ثلاثون قوسًا، وكل صفحة تحفظها نجمة فيه.'
            : `في رِواقك ${countOf(held, 'نجمة واحدة', 'نجمتان', 'نجوم', 'نجمة')} من ${ar(TOTAL_PAGES)}${
                whole ? `، واكتمل ${countOf(whole, 'قوس واحد', 'قوسان', 'أقواس', 'قوسًا')} من ثلاثين` : ''
              }.`}
        </p>
      </header>

      <ul className="arcade">
        {juzList.map((j) => (
          <li key={j}>
            <JuzArch juz={j} order={order} here={j === here} onOpen={() => setOpen(j)} />
          </li>
        ))}
      </ul>

      <AnimatePresence>
        {open !== null && quran && <JuzSheet key={open} juz={open} quran={quran} order={order} next={next} onClose={() => setOpen(null)} />}
      </AnimatePresence>
    </div>
  );
}

function JuzArch({ juz, order, here, onOpen }: { juz: number; order: number[]; here: boolean; onOpen: () => void }) {
  const tiles = useJuzTiles(juz, order);
  const held = tiles.filter((t) => t.state).length;
  const whole = held === tiles.length;
  return (
    <button className={`arcade__arch ${here ? 'is-here' : ''} ${whole ? 'is-whole' : ''} ${held ? '' : 'is-bare'}`} onClick={onOpen}>
      <Arch mini tiles={tiles} period={whole ? 'isha' : periodAt()} label="" />
      <span className="arcade__no">{ar(juz)}</span>
      <span className="arcade__state">
        {whole ? 'مكتمل' : here ? 'أنت هنا' : held ? `${ar(held)} من ${ar(tiles.length)}` : ''}
      </span>
      <span className="sr-only">
        الجزء {ar(juz)}، محفوظ {ar(held)} من {ar(tiles.length)}
      </span>
    </button>
  );
}

/* ---------- one arch, up close ---------- */

function JuzSheet({ juz, quran, order, next, onClose }: { juz: number; quran: Quran; order: number[]; next?: number; onClose: () => void }) {
  const today = useToday();
  const tiles = useJuzTiles(juz, order);
  const [picked, setPicked] = useState<number | null>(null);
  const held = tiles.filter((t) => t.state).length;
  const names = [...new Set(juzPages(juz).flatMap((p) => surahsOnPage(quran, p).map((s) => s.name)))];

  return (
    <Sheet label={`الجزء ${ar(juz)}`} onClose={onClose} className="juz-sheet">
      <header className="juz-sheet__head">
        <h2 className="display sheet__title">الجزء {ar(juz)}</h2>
        <p className="muted">
          {names.length > 3 ? `من ${names[0]} إلى ${names.at(-1)}` : names.join('، ')}.{' '}
          {held === tiles.length ? 'اكتمل القوس.' : `محفوظ ${ar(held)} من ${ar(tiles.length)}.`}
        </p>
      </header>
      <div className="juz-sheet__arch">
        <Arch
          tiles={tiles}
          numbers
          today={today}
          light={held / tiles.length}
          current={next}
          picked={picked}
          onPage={setPicked}
          label={`صفحات الجزء ${ar(juz)}`}
        />
      </div>
      {picked !== null ? (
        <PageFacts key={picked} page={picked} quran={quran} />
      ) : (
        <ul className="legend" aria-label="دليل الألوان">
          {LEGEND.map((l) => (
            <li key={l.label}>
              <Tile size={20} state={{ strength: l.s, due: false }} />
              {l.label}
            </li>
          ))}
          <li>
            <i className="legend__due" />
            حان وقت مراجعتها
          </li>
        </ul>
      )}
    </Sheet>
  );
}

function PageFacts({ page, quran }: { page: number; quran: Quran }) {
  const st = useStore((s) => s.pages[page]);
  const unmark = useStore((s) => s.unmark);
  const today = useToday();
  const navigate = useNavigate();
  const [confirm, setConfirm] = useState(false);
  useEffect(() => setConfirm(false), [page]);
  const due = st ? daysBetween(today, st.nextDue) : 0;

  return (
    <section className="page-facts" aria-live="polite">
      <h3>
        الصفحة {ar(page)} <span className="muted">{surahsOnPage(quran, page).map((s) => s.name).join('، ')}</span>
      </h3>
      {st && (
        <dl>
          <div>
            <dt>حُفظت</dt>
            <dd>{relDay(daysBetween(st.memorizedAt, today), 'past')}</dd>
          </div>
          <div>
            <dt>الثبات</dt>
            <dd>{ar(st.strength)} من ٥</dd>
          </div>
          <div>
            <dt>المراجعة القادمة</dt>
            <dd>{relDay(due, 'future')}</dd>
          </div>
        </dl>
      )}
      <div className="page-facts__actions">
        <button className="btn btn--primary" onClick={() => navigate(`/page/${page}?mode=${st ? 'review' : 'new'}`)}>
          {st ? 'راجعها' : 'احفظها'}
        </button>
        {!st && (
          <button className="btn btn--quiet" onClick={() => navigate(`/page/${page}`)}>
            اقرأها
          </button>
        )}
        {st && !confirm && (
          <button className="btn btn--quiet" onClick={() => setConfirm(true)}>
            ألغِ تسجيل الحفظ
          </button>
        )}
        {st && confirm && (
          <button className="btn btn--line page-facts__danger" onClick={() => unmark(page)}>
            نعم، أزِل النجمة
          </button>
        )}
      </div>
      {confirm && st && <p className="page-facts__warn">ستعود الصفحة غير محفوظة ويُحذف سجل مراجعتها.</p>}
    </section>
  );
}

function relDay(n: number, dir: 'past' | 'future') {
  if (n <= 0) return dir === 'past' ? 'اليوم' : 'اليوم';
  if (n === 1) return dir === 'past' ? 'أمس' : 'غدًا';
  return dir === 'past' ? `قبل ${daysObj(n)}` : `بعد ${daysObj(n)}`;
}
