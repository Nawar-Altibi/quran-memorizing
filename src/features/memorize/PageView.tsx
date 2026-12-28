import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion, useDragControls } from 'motion/react';
import { useStore } from '../../store/store';
import { usePageBar, usePlan, useQuietScroll, useQuran, useToday } from '../../lib/hooks';
import { useRecitation } from '../../lib/audio';
import { ar, juzOf, surahsOnPage, TOTAL_PAGES } from '../../lib/quran';
import { RATING_LABEL, type Rating } from '../../lib/scheduler';
import { Pick } from '../../components/Pick';
import { Sheet } from '../../components/Sheet';
import { STAR_POINTS, Tile } from '../../components/Tile';
import { Guide } from './Guide';
import { PageText } from './PageText';
import { TafsirSheet } from './TafsirSheet';
import { Voice } from './Voice';
import { BackIcon, NextPageIcon, PauseIcon, PlayIcon, RepeatIcon } from '../../icons/icons';
import './memorize.css';

type Veil = 'off' | 'starts' | 'all';
const VEIL_LABEL: Record<Veil, string> = { off: 'النص ظاهر', starts: 'أوائل الآيات', all: 'إخفاء الكل' };
const REPEATS = [1, 3, 5, 10];

export function PageView() {
  const { n } = useParams();
  const page = Math.min(TOTAL_PAGES, Math.max(1, Number(n) || 1));
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const today = useToday();
  const { quran, error } = useQuran();
  const { plan } = usePlan(quran);

  const state = useStore((s) => s.pages[page]);
  const settings = useStore((s) => s.settings);
  const update = useStore((s) => s.updateSettings);
  const pendingHalf = useStore((s) => s.pendingHalf);
  const halfDoneToday = useStore((s) => s.log[today]?.halfPage === page);
  const { memorize, memorizeHalf, review } = useStore.getState();

  const mode: 'new' | 'review' = (params.get('mode') as 'new' | 'review') ?? (state ? 'review' : 'new');
  const ayahs = useMemo(() => quran?.pages[page] ?? [], [quran, page]);

  // opened from the plan, a new page starts guided and a review starts from memory
  const guided = params.get('mode') === 'new' && !state && params.get('view') !== 'page';
  const [veil, setVeil] = useState<Veil>(params.get('mode') === 'review' ? 'starts' : 'off');
  const [revealed, setRevealed] = useState<Set<string>>(new Set());
  const [loop, setLoop] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [asked, setAsked] = useState<number | null>(null); // the ayah whose tafsir is open
  const rec = useRecitation(ayahs, settings.reciter, settings.repeat, loop);
  const quiet = useQuietScroll();
  const leaf = useDragControls();
  const side = useRef(0);
  usePageBar();

  useEffect(() => {
    setRevealed(new Set());
    window.scrollTo({ top: 0 });
  }, [page, veil]);
  useEffect(() => setAsked(null), [page]);

  const half = settings.dailyNew < 1 && mode === 'new' && !state;
  const isSecondHalf = half && pendingHalf === page && !halfDoneToday;

  const due = [...plan.near, ...plan.far];
  const inPlan = due.includes(page);

  const finish = (rating: Rating) => {
    rec.stop();
    setSheet(false);
    if (!state) {
      memorize(page, rating);
      return navigate(`/done/${page}`, { replace: true });
    }
    review(page, rating);
    // straight to the next page of today's review; the day ends on its own screen
    const rest = due.filter((p) => p !== page);
    if (inPlan && rest.length) navigate(`/page/${rest[0]}?mode=review`, { replace: true });
    else if (inPlan && !plan.newPages.length) navigate('/done', { replace: true });
    else navigate('/', { replace: true });
  };

  const askOrStoreHalf = () => {
    if (half && !isSecondHalf) {
      memorizeHalf(page);
      useStore.getState().setGuide(null);
      navigate('/done', { replace: true });
    } else setSheet(true);
  };

  // plain reading turns pages, by button, by finger or by the arrow keys; the mushaf runs right to left
  const turns = !params.has('mode');
  const go = (p: number) => {
    if (p < 1 || p > TOTAL_PAGES) return;
    side.current = Math.sign(p - page);
    navigate(`/page/${p}`, { replace: true });
  };
  const turn = useRef(go);
  turn.current = go;
  useEffect(() => {
    if (!turns) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || (e.target as HTMLElement).closest?.('select, input, [role=dialog], [role=radiogroup]')) return;
      if (e.key === 'ArrowLeft') turn.current(page + 1);
      if (e.key === 'ArrowRight') turn.current(page - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [turns, page]);
  const back = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate('/'));
  const setView = (view: 'guide' | 'page') =>
    setParams(view === 'page' ? { mode: 'new', view: 'page' } : { mode: 'new' }, { replace: true });

  const names = quran ? surahsOnPage(quran, page).map((s) => s.name).join('، ') : ' ';

  return (
    <div className={`mz ${guided ? 'is-guided' : ''} ${quiet ? 'is-quiet' : ''} ${rec.playing ? 'is-reciting' : ''}`} style={{ '--q-scale': settings.fontScale } as CSSProperties}>
      <header className="mz__bar">
        <button onClick={back} className="mz__icon-btn" aria-label="رجوع">
          <BackIcon />
        </button>
        <div className="mz__where">
          <strong className="display">{names}</strong>
          <small>
            الصفحة {ar(page)}، الجزء {ar(juzOf(page))}
          </small>
        </div>
        {params.get('mode') === 'new' && !state && !halfDoneToday && (
          <button className="mz__view" onClick={() => setView(guided ? 'page' : 'guide')}>
            {guided ? 'الصفحة كاملة' : 'خطوة خطوة'}
          </button>
        )}
        {inPlan && params.get('mode') === 'review' && (
          <span className="mz__count">
            {ar(plan.doneReview.length + 1)} من {ar(due.length + plan.doneReview.length)}
          </span>
        )}
        {turns && (
          <div className="mz__pager">
            <button className="mz__icon-btn" disabled={page <= 1} onClick={() => go(page - 1)} aria-label="الصفحة السابقة">
              <BackIcon />
            </button>
            <button className="mz__icon-btn" disabled={page >= TOTAL_PAGES} onClick={() => go(page + 1)} aria-label="الصفحة التالية">
              <NextPageIcon />
            </button>
          </div>
        )}
      </header>

      {guided && !halfDoneToday ? (
        quran ? (
          <Guide key={page} quran={quran} page={page} half={half ? (isSecondHalf ? 'second' : 'first') : null} onFinish={askOrStoreHalf} />
        ) : (
          <main className="mz__sheet">{error ? <p className="mz__error">{error}</p> : <div className="mz__loading" />}</main>
        )
      ) : (
        <div className="mz__body">
          <div className="mz__tools">
            <Pick label="وضع التسميع" value={veil} onChange={setVeil} options={Object.entries(VEIL_LABEL) as [Veil, string][]} />
            <div className="mz__font" role="group" aria-label="حجم الخط">
              <button onClick={() => update({ fontScale: Math.max(0.8, +(settings.fontScale - 0.1).toFixed(1)) })} aria-label="تصغير الخط" data-mark="أ−" />
              <button onClick={() => update({ fontScale: Math.min(1.6, +(settings.fontScale + 0.1).toFixed(1)) })} aria-label="تكبير الخط" data-mark="أ+" />
            </div>
            {veil !== 'off' && (
              <p className="mz__veil-hint muted">
                {veil === 'starts' ? 'سمّع الآية من أولها، ثم انقر عليها لتتأكد.' : 'سمّع الصفحة من حفظك، وانقر على أي آية لكشفها.'}
              </p>
            )}
          </div>

          <motion.main
            key={page}
            className="mz__sheet"
            initial={side.current ? { opacity: 0, x: side.current * -48 } : false}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
            drag={turns ? 'x' : false}
            dragListener={false}
            dragControls={leaf}
            dragDirectionLock
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={{ left: page <= 1 ? 0.06 : 0.45, right: page >= TOTAL_PAGES ? 0.06 : 0.45 }}
            onPointerDown={(e) => turns && e.pointerType === 'touch' && leaf.start(e)}
            onDragEnd={(_, { offset, velocity }) => {
              if (offset.x > 70 || velocity.x > 480) go(page + 1);
              else if (offset.x < -70 || velocity.x < -480) go(page - 1);
            }}
          >
            {error && <p className="mz__error">{error}</p>}
            {!quran && !error && <div className="mz__loading" aria-label="جارٍ تحميل الصفحة" />}
            {quran && (
              <PageText
                quran={quran}
                ayahs={ayahs}
                current={rec.index}
                hide={veil === 'off' ? 'none' : veil}
                shown={revealed}
                onTafsir={setAsked}
                onAyah={(i) => {
                  if (veil !== 'off' && !revealed.has(`${i}:*`)) {
                    setRevealed(new Set(revealed).add(`${i}:*`));
                  } else {
                    rec.playFrom(i);
                  }
                }}
              />
            )}
            <p className="mz__page-no">
              <svg viewBox="-52 -52 104 104" aria-hidden="true">
                <polygon points={STAR_POINTS} />
              </svg>
              <span>{ar(page)}</span>
            </p>
          </motion.main>

          <footer className="mz__dock">
            {rec.error && <p className="mz__audio-error">{rec.error}</p>}
            <div className="player">
              <button className="player__play" onClick={rec.toggle} aria-label={rec.playing ? 'إيقاف مؤقت' : 'تشغيل التلاوة'}>
                {rec.playing ? <PauseIcon size={22} /> : <PlayIcon size={22} />}
                {rec.loading && <span className="player__spin" />}
              </button>
              <div className="player__now">
                {rec.index === null ? (
                  <span className="muted player__hint">انقر على الآية لتسمعها، وعلى رقمها لتفسيرها</span>
                ) : (
                  <>
                    <Voice on={rec.playing} />
                    <strong>الآية {ar(ayahs[rec.index].ayah)}</strong>
                    {settings.repeat > 1 && (
                      <span className="muted">
                        {' '}
                        التكرار {ar(rec.round)} من {ar(settings.repeat)}
                      </span>
                    )}
                  </>
                )}
              </div>
              <div className="player__opts">
                <label className="player__repeat">
                  <span className="sr-only">عدد تكرار كل آية</span>
                  <select value={settings.repeat} onChange={(e) => update({ repeat: Number(e.target.value) })}>
                    {REPEATS.map((r) => (
                      <option key={r} value={r}>
                        ×{ar(r)}
                      </option>
                    ))}
                  </select>
                </label>
                <button className={`player__loop ${loop ? 'on' : ''}`} onClick={() => setLoop(!loop)} aria-pressed={loop} title="إعادة الصفحة كاملة بعد آخر آية">
                  <RepeatIcon size={20} />
                  <span className="sr-only">إعادة الصفحة</span>
                </button>
              </div>
            </div>
            {half && !isSecondHalf && !halfDoneToday ? (
              <button className="btn btn--primary mz__done" onClick={askOrStoreHalf}>
                سجّل النصف الأول
              </button>
            ) : halfDoneToday && !state ? (
              <p className="mz__note muted">سجّلت النصف الأول اليوم. النصف الثاني ينتظرك غدًا.</p>
            ) : !state && !params.has('mode') ? (
              <button className="btn btn--primary mz__done" onClick={() => setView('guide')}>
                احفظ هذه الصفحة خطوة خطوة
              </button>
            ) : (
              <button className="btn btn--primary mz__done" onClick={() => setSheet(true)}>
                {state ? 'سجّل المراجعة' : 'سجّل الحفظ'}
              </button>
            )}
          </footer>
        </div>
      )}

      <AnimatePresence>
        {sheet && (
          <RatingSheet
            title={mode === 'new' && !state ? 'كيف كان حفظك؟' : 'كيف كانت مراجعتك؟'}
            onPick={finish}
            onClose={() => setSheet(false)}
          />
        )}
        {asked !== null && ayahs[asked] && (
          <TafsirSheet quran={quran!} ayahs={ayahs} at={asked} hidden={(i) => veil !== 'off' && !revealed.has(`${i}:*`)} onMove={setAsked} onClose={() => setAsked(null)} />
        )}
      </AnimatePresence>
    </div>
  );
}

const RATINGS: { r: Rating; note: string; strength: number }[] = [
  { r: 'itqan', note: 'سمّعتها بلا خطأ تقريبًا', strength: 3 },
  { r: 'good', note: 'أخطاء قليلة صحّحتها بنفسي', strength: 1 },
  { r: 'weak', note: 'ما زالت تتفلّت، أعيدها غدًا', strength: 0 },
];

function RatingSheet({ title, onPick, onClose }: { title: string; onPick: (r: Rating) => void; onClose: () => void }) {
  return (
    <Sheet label={title} onClose={onClose}>
      <h2 className="display sheet__title">{title}</h2>
      <div className="sheet__opts">
        {RATINGS.map(({ r, note, strength }) => (
          <button key={r} className={`rate rate--${r}`} onClick={() => onPick(r)}>
            <span className="rate__tile">
              <Tile state={{ strength, due: r === 'weak' }} />
            </span>
            <span>
              <strong>{RATING_LABEL[r]}</strong>
              <small>{note}</small>
            </span>
          </button>
        ))}
      </div>
    </Sheet>
  );
}
