import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useStore } from '../../store/store';
import { usePlan, useQuran, useToday } from '../../lib/hooks';
import { ar, daysCount, juzPages, pagesCount, surahsOnPage, TOTAL_PAGES, type Quran } from '../../lib/quran';
import { daysBetween } from '../../lib/scheduler';
import { noteFor } from '../../content/surah-notes';
import { STAR_POINTS, Tile } from '../../components/Tile';
import { CloseIcon, LanternIcon } from '../../icons/icons';
import './mosaic.css';

const LEGEND = [
  { s: null, label: 'لم تُحفظ' },
  { s: 0, label: 'جديدة' },
  { s: 2, label: 'تثبت' },
  { s: 4, label: 'راسخة' },
  { s: 5, label: 'متقنة' },
] as const;

export function Mosaic() {
  const { quran } = useQuran();
  const today = useToday();
  const { streak } = usePlan(quran);
  const pages = useStore((s) => s.pages);
  const startMode = useStore((s) => s.settings.startMode);
  // keep the glazed page locally; the store flag is consumed once so it never replays
  const [glazed, setGlazed] = useState(() => useStore.getState().lastGlazed);
  const clearGlaze = useStore((s) => s.clearGlaze);
  const [picked, setPicked] = useState<number | null>(null);
  const glazeRef = useRef<HTMLDivElement>(null);

  const total = Object.keys(pages).length;
  const juzOrder = useMemo(() => {
    const list = Array.from({ length: 30 }, (_, i) => i + 1);
    return startMode === 'backward' ? list.reverse() : list;
  }, [startMode]);

  useEffect(() => {
    if (!glazed) return;
    clearGlaze();
    glazeRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    const t = setTimeout(() => setGlazed(null), 9000);
    return () => clearTimeout(t);
  }, [glazed, clearGlaze]);

  const juzDone = (j: number) => juzPages(j).every((p) => pages[p]);

  return (
    <div className="page page--wide mosaic">
      <header className="mosaic__head">
        <h1 className="display">الفسيفساء</h1>
        <p>
          {total === 0
            ? 'هنا ستُرصّ بلاطاتك. كل صفحة تحفظها تأخذ لونها، ويغمق لونها كلما ثبتت بالمراجعة.'
            : `في صدرك ${pagesCount(total)} من ${ar(TOTAL_PAGES)}، أي ${describe(total)}.`}
        </p>
        <ul className="legend" aria-label="دليل الألوان">
          {LEGEND.map((l) => (
            <li key={l.label}>
              <span className="legend__tile">
                <Tile state={l.s === null ? null : { strength: l.s, due: false }} />
              </span>
              {l.label}
            </li>
          ))}
          <li>
            <span className="legend__tile">
              <Tile state={{ strength: 1, due: true }} />
            </span>
            حان وقت مراجعتها
          </li>
        </ul>
      </header>

      <div className="mosaic__grid">
        {juzOrder.map((j) => (
          <section key={j} className={`juz ${juzDone(j) ? 'is-done' : ''}`} aria-label={`الجزء ${ar(j)}`}>
            <h2 className="juz__name">
              الجزء {ar(j)}
              {juzDone(j) && <span className="juz__seal">مكتمل</span>}
            </h2>
            <div className="juz__tiles">
              {juzPages(j).map((p) => {
                const st = pages[p];
                const isGlazed = p === glazed;
                return (
                  <button
                    key={p}
                    className="mtile"
                    onClick={() => setPicked(p)}
                    aria-label={`الصفحة ${ar(p)}${st ? '، محفوظة' : ''}`}
                  >
                    {isGlazed ? (
                      <div ref={glazeRef} className="mtile__glaze">
                        <GlazeTile strength={st?.strength ?? 0} />
                      </div>
                    ) : (
                      <Tile state={st ? { strength: st.strength, due: st.nextDue <= today } : null} />
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      <AnimatePresence>
        {glazed && quran && <GlazeBanner key="b" page={glazed} quran={quran} streak={streak} onClose={() => setGlazed(null)} />}
      </AnimatePresence>
      <AnimatePresence>
        {picked !== null && quran && <TileSheet key="s" page={picked} quran={quran} onClose={() => setPicked(null)} />}
      </AnimatePresence>
    </div>
  );
}

function describe(total: number) {
  const juz = total / 20;
  if (juz < 0.5) return 'خطواتك الأولى، والبدايات أجمل ما في الطريق';
  if (juz < 1) return 'قرابة نصف جزء';
  if (juz < 1.5) return 'قرابة جزء كامل';
  return `قرابة ${ar(Math.round(juz))} أجزاء`;
}

/** The orchestrated moment: the tile sets into place, then the glaze floods in. */
function GlazeTile({ strength }: { strength: number }) {
  return (
    <svg viewBox="-60 -60 120 120" className="glaze-svg" aria-hidden="true">
      <motion.circle
        r="40"
        fill="none"
        stroke="var(--saffron)"
        strokeWidth="2.5"
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: [0.6, 1.5], opacity: [0, 0.9, 0] }}
        transition={{ delay: 1.0, duration: 1.1, ease: 'easeOut' }}
      />
      <motion.g
        initial={{ scale: 1.8, rotate: -45, opacity: 0 }}
        animate={{ scale: 1, rotate: 0, opacity: 1 }}
        transition={{ delay: 0.35, type: 'spring', stiffness: 120, damping: 12 }}
      >
        <motion.polygon
          points={STAR_POINTS}
          initial={{ fill: 'var(--tile-empty)' }}
          animate={{ fill: `var(--s${strength})` }}
          transition={{ delay: 0.95, duration: 0.7 }}
        />
        <motion.polygon
          points={STAR_POINTS}
          fill="#fff"
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0.55, 0] }}
          transition={{ delay: 0.95, duration: 0.9 }}
        />
      </motion.g>
    </svg>
  );
}

function GlazeBanner({ page, quran, streak, onClose }: { page: number; quran: Quran; streak: number; onClose: () => void }) {
  const surahs = surahsOnPage(quran, page);
  // a surah that *begins* on this page has a story worth unlocking now
  const opened = surahs.find((s) => s.pages[0] === page && noteFor(s.id));
  return (
    <motion.aside
      className="glaze-banner"
      role="status"
      initial={{ y: 40, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 40, opacity: 0 }}
      transition={{ delay: 1.6, duration: 0.4 }}
    >
      <span className="glaze-banner__lantern">
        <LanternIcon size={30} lit />
      </span>
      <div className="glaze-banner__text">
        <strong>رُصّت بلاطة الصفحة {ar(page)}</strong>
        <span>
          {streak > 1 ? `فانوسك مضيء منذ ${daysCount(streak)}.` : 'أوقدت فانوس اليوم.'}{' '}
          {opened && (
            <Link to={`/stories?surah=${opened.id}`}>اقرأ وقفة مع سورة {opened.name}</Link>
          )}
        </span>
      </div>
      <button className="glaze-banner__close" onClick={onClose} aria-label="إغلاق">
        <CloseIcon size={18} />
      </button>
    </motion.aside>
  );
}

function TileSheet({ page, quran, onClose }: { page: number; quran: Quran; onClose: () => void }) {
  const st = useStore((s) => s.pages[page]);
  const unmark = useStore((s) => s.unmark);
  const today = useToday();
  const navigate = useNavigate();
  const [confirm, setConfirm] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const due = st ? daysBetween(today, st.nextDue) : 0;
  return (
    <motion.div className="scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div
        className="sheet tile-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={`الصفحة ${ar(page)}`}
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 380, damping: 36 }}
        onClick={(e) => e.stopPropagation()}
      >
        <span className="sheet__grip" aria-hidden="true" />
        <div className="tile-sheet__top">
          <span className="tile-sheet__tile">
            <Tile state={st ? { strength: st.strength, due: due <= 0 } : null} />
          </span>
          <div>
            <h2 className="display">الصفحة {ar(page)}</h2>
            <p className="muted">{surahsOnPage(quran, page).map((s) => s.name).join('، ')}</p>
          </div>
        </div>
        {st ? (
          <dl className="tile-sheet__facts">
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
        ) : (
          <p className="muted">لم تُحفظ بعد.</p>
        )}
        <div className="tile-sheet__actions">
          <button className="btn btn--primary" onClick={() => navigate(`/page/${page}`)}>
            {st ? 'افتح للمراجعة' : 'افتح الصفحة'}
          </button>
          {st &&
            (confirm ? (
              <button
                className="btn btn--line tile-sheet__danger"
                onClick={() => {
                  unmark(page);
                  onClose();
                }}
              >
                نعم، أزِل البلاطة
              </button>
            ) : (
              <button className="btn btn--quiet" onClick={() => setConfirm(true)}>
                ألغِ تسجيل الحفظ
              </button>
            ))}
        </div>
        {confirm && <p className="muted tile-sheet__warn">ستعود الصفحة غير محفوظة ويُحذف سجل مراجعتها.</p>}
      </motion.div>
    </motion.div>
  );
}

function relDay(n: number, dir: 'past' | 'future') {
  if (n <= 0) return dir === 'past' ? 'اليوم' : 'اليوم';
  if (n === 1) return dir === 'past' ? 'أمس' : 'غدًا';
  return dir === 'past' ? `قبل ${daysCount(n)}` : `بعد ${daysCount(n)}`;
}
