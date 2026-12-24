import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useStore } from '../../store/store';
import { buzz, useJuzTiles, usePlan, useQuran, useToday } from '../../lib/hooks';
import { ar, countOf, daysObj, juzName, juzOf, juzPages, surahsOnPage, TOTAL_PAGES, type Quran } from '../../lib/quran';
import { daysBetween } from '../../lib/scheduler';
import { Arch } from '../../components/Arch';
import { Head } from '../../components/Head';
import { Lamp } from '../../components/Lamp';
import { Sheet } from '../../components/Sheet';
import { Tile } from '../../components/Tile';
import { BackIcon, NextPageIcon } from '../../icons/icons';
import './riwaq.css';

const LEGEND = [
  { s: 0, label: 'جديدة' },
  { s: 2, label: 'تثبت' },
  { s: 4, label: 'راسخة' },
  { s: 5, label: 'متقنة' },
] as const;

/** The whole Quran as one façade: thirty arches, one per juz, storey over storey. */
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
      <Head title="الرِّواق">
        <p>
          {held === 0
            ? 'في أروقة المساجد كان الناس يحفظون القرآن. هذا رِواقك: ثلاثون قوسًا، وكل صفحة تحفظها نجمة فيه.'
            : `في رِواقك ${countOf(held, 'نجمة واحدة', 'نجمتان', 'نجوم', 'نجمة')} من ${ar(TOTAL_PAGES)}${
                whole ? `، واكتمل ${countOf(whole, 'قوس واحد', 'قوسان', 'أقواس', 'قوسًا')} من ثلاثين` : ''
              }.`}
        </p>
      </Head>

      <ul className="arcade">
        {juzList.map((j, i) => (
          <li key={j} style={{ '--i': i } as CSSProperties}>
            <JuzArch juz={j} order={order} here={j === here} onOpen={() => setOpen(j)} />
          </li>
        ))}
      </ul>

      {/* the polished marble of the courtyard gives the lowest storey back */}
      <div className="floor" aria-hidden="true">
        {juzList.slice(-6).map((j) => (
          <span key={j}>
            <Reflection juz={j} order={order} />
          </span>
        ))}
      </div>

      <AnimatePresence>
        {open !== null && quran && <JuzSheet key="juz" juz={open} list={juzList} quran={quran} order={order} next={next} onGo={setOpen} onClose={() => setOpen(null)} />}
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
      <span className="arcade__bay">
        <Arch mini tiles={tiles} period={whole ? 'isha' : undefined} label="" />
        <span className="arcade__no">{ar(juz)}</span>
      </span>
      <span className="arcade__state">{whole ? 'مكتمل' : here ? 'أنت هنا' : held ? `${ar(held)} من ${ar(tiles.length)}` : ''}</span>
      <span className="sr-only">
        الجزء {ar(juz)}، محفوظ {ar(held)} من {ar(tiles.length)}
      </span>
    </button>
  );
}

function Reflection({ juz, order }: { juz: number; order: number[] }) {
  return <Arch mini tiles={useJuzTiles(juz, order)} label="" />;
}

/* ---------- one arch, up close ---------- */

const slide = {
  from: (d: number) => ({ x: d * -56, opacity: 0 }),
  rest: { x: 0, opacity: 1 },
  to: (d: number) => ({ x: d * 56, opacity: 0 }),
};

function JuzSheet({
  juz,
  list,
  quran,
  order,
  next,
  onGo,
  onClose,
}: {
  juz: number;
  list: number[];
  quran: Quran;
  order: number[];
  next?: number;
  onGo: (juz: number) => void;
  onClose: () => void;
}) {
  const today = useToday();
  const tiles = useJuzTiles(juz, order);
  const [picked, setPicked] = useState<number | null>(null);
  const [side, setSide] = useState(0);
  const held = tiles.filter((t) => t.state).length;
  const names = [...new Set(juzPages(juz).flatMap((p) => surahsOnPage(quran, p).map((s) => s.name)))];
  const at = list.indexOf(juz);

  const go = (step: 1 | -1) => {
    const to = list[at + step];
    if (!to) return;
    buzz();
    setSide(step);
    setPicked(null);
    onGo(to);
  };

  return (
    <Sheet label={juzName(juz)} onClose={onClose} className="juz-sheet">
      <header className="juz-sheet__head">
        <button className="juz-sheet__go" disabled={at === 0} onClick={() => go(-1)} aria-label={at > 0 ? juzName(list[at - 1]) : 'لا قوس قبله'}>
          <BackIcon size={20} />
        </button>
        <h2 className="display sheet__title">{juzName(juz)}</h2>
        <button className="juz-sheet__go" disabled={at === 29} onClick={() => go(1)} aria-label={at < 29 ? juzName(list[at + 1]) : 'لا قوس بعده'}>
          <NextPageIcon size={20} />
        </button>
        <p className="muted">
          {names.length > 3 ? `من ${names[0]} إلى ${names.at(-1)}` : names.join('، ')}.{' '}
          {held === tiles.length ? 'اكتمل القوس.' : `محفوظ ${ar(held)} من ${ar(tiles.length)}.`}
        </p>
      </header>
      <div className="juz-sheet__stage">
        <AnimatePresence mode="popLayout" initial={false} custom={side}>
          <motion.div
            key={juz}
            className="juz-sheet__arch bay"
            custom={side}
            variants={slide}
            initial="from"
            animate="rest"
            exit="to"
            transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
            drag="x"
            dragDirectionLock
            dragSnapToOrigin
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={{ left: at === 0 ? 0.08 : 0.5, right: at === 29 ? 0.08 : 0.5 }}
            onDragEnd={(_, { offset, velocity }) => {
              // the arches run from right to left, so pulling to the right brings the next one
              if (offset.x > 60 || velocity.x > 420) go(1);
              else if (offset.x < -60 || velocity.x < -420) go(-1);
            }}
          >
            <Arch tiles={tiles} numbers today={today} orb={false} current={next} picked={picked} onPage={setPicked} label={`صفحات ${juzName(juz)}`} />
            <Lamp light={held / tiles.length} />
          </motion.div>
        </AnimatePresence>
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
