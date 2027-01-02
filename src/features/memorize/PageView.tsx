import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion, useDragControls } from 'motion/react';
import { useStore } from '../../store/store';
import { usePlan, useQuietScroll, useQuran, useRail, useToday, useTop } from '../../lib/hooks';
import { useRecitation } from '../../lib/audio';
import { ar, juzOf, surahsOnPage, TOTAL_PAGES } from '../../lib/quran';
import type { Rating } from '../../lib/scheduler';
import { Pick } from '../../components/Pick';
import { Star } from '../../components/Tile';
import { OUT_CURVE } from '../../lib/motion';
import { Guide } from './Guide';
import { PageText } from './PageText';
import { PlayButton, Player } from './Player';
import { RatingSheet } from './RatingSheet';
import { TafsirSheet, TafsirSide } from './TafsirSheet';
import { BackIcon, CloseIcon, NextPageIcon, RepeatIcon, TypeIcon } from '../../icons/icons';
import './memorize.css';

type Veil = 'off' | 'starts' | 'all';
const VEIL_LABEL: Record<Veil, string> = { off: 'النص ظاهر', starts: 'أوائل الآيات', all: 'إخفاء الكل' };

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
  const [asked, setAsked] = useState<{ at: number; why?: boolean } | null>(null); // the ayah whose tafsir is open
  const rec = useRecitation(ayahs, settings.reciter, settings.repeat, loop);
  const quiet = useQuietScroll();
  const leaf = useDragControls();
  const side = useRef(0);
  const rail = useRail();
  const [tools, setTools] = useState(false);
  const [where, setWhere] = useState('');
  useTop('band');

  useEffect(() => {
    setRevealed(new Set());
    window.scrollTo({ top: 0 });
  }, [page, veil]);
  useEffect(() => setAsked(null), [page]);
  useEffect(() => {
    if (quiet) setTools(false);
  }, [quiet]);
  const { stop } = rec;
  useEffect(() => {
    if (error) stop();
  }, [error, stop]);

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
  const fresh = params.get('mode') === 'new' && !state && !halfDoneToday;
  const count = inPlan && params.get('mode') === 'review' ? `، ${ar(plan.doneReview.length + 1)} من ${ar(due.length + plan.doneReview.length)}` : '';
  const inGuide = guided && !halfDoneToday;
  const at = rec.index;
  const size = <FontSize value={settings.fontScale} onChange={(fontScale) => update({ fontScale })} />;
  const view = fresh && (
    <Pick label="طريقة الحفظ" value={guided ? 'guide' : 'page'} onChange={setView} options={[['guide', 'خطوة خطوة'], ['page', 'الصفحة كاملة']]} />
  );

  const tafsir = asked && ayahs[asked.at] && {
    quran: quran!,
    ayahs,
    at: asked.at,
    why: asked.why,
    hidden: (i: number) => veil !== 'off' && !revealed.has(`${i}:*`),
    onMove: (i: number) => setAsked({ at: i }),
    onListen: rec.playFrom,
    onClose: () => setAsked(null),
  };

  // one thing to do here, whatever brought the reader to this page
  const main =
    half && !isSecondHalf && !halfDoneToday ? (
      <button className="btn btn--primary" onClick={askOrStoreHalf}>
        سجّل النصف الأول
      </button>
    ) : halfDoneToday && !state ? (
      <p className="mz__note">سجّلت النصف الأول اليوم. النصف الثاني ينتظرك غدًا.</p>
    ) : !state && !params.has('mode') ? (
      <button className="btn btn--primary" onClick={() => setView('guide')}>
        احفظها خطوة خطوة
      </button>
    ) : (
      <button className="btn btn--primary" onClick={() => setSheet(true)}>
        {state ? 'سجّل المراجعة' : 'سجّل الحفظ'}
      </button>
    );

  const now = at !== null && ayahs[at] && (
    <>
      <div className="now">
        <strong>
          الآية {ar(ayahs[at].ayah)} من {quran!.surahs[ayahs[at].surah - 1].name}
        </strong>
        {settings.repeat > 1 && (
          <span>
            التكرار {ar(rec.round)} من {ar(settings.repeat)}
          </span>
        )}
      </div>
      <div className="now__bar" aria-hidden="true">
        <i style={{ transform: `scaleX(${(at + rec.round / settings.repeat) / ayahs.length})` }} />
      </div>
    </>
  );
  const again = (
    <button className={`chip ${loop ? 'is-on' : ''}`} onClick={() => setLoop(!loop)} aria-pressed={loop}>
      <RepeatIcon size={18} /> أعد الصفحة بعد آخر آية
    </button>
  );

  return (
    <div className={`mz ${quiet ? 'is-quiet' : ''} ${rec.playing ? 'is-reciting' : ''}`} style={{ '--q-scale': settings.fontScale } as CSSProperties}>
      <header className="mz__bar">
        <button onClick={back} className="icon-btn" aria-label={inGuide ? 'إغلاق' : 'رجوع'}>
          {inGuide ? <CloseIcon size={23} /> : <BackIcon size={23} />}
        </button>
        <div className="mz__where">
          <strong>{inGuide && !names.includes('،') ? `سورة ${names}` : names}</strong>
          <small>
            {inGuide ? `صفحة ${ar(page)}، ${where}` : `الصفحة ${ar(page)}، الجزء ${ar(juzOf(page))}`}
            {count}
          </small>
        </div>
        {rail ? (
          <div className="mz__end">
            {turns && <Pager page={page} go={go} />}
          </div>
        ) : (
          <button className="icon-btn" onClick={() => setTools(!tools)} aria-expanded={tools} aria-controls="mz-tools" aria-label="حجم الخط وطريقة العرض">
            <TypeIcon size={23} />
          </button>
        )}
      </header>
      <AnimatePresence>
        {!rail && tools && (
          <motion.div id="mz-tools" className="mz__drop card" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6, transition: { duration: 0.12 } }} transition={{ duration: 0.22, ease: OUT_CURVE }}>
            {size}
            {view}
            {!inGuide && again}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mz__body">
        {inGuide && quran ? (
          <Guide key={page} quran={quran} page={page} half={half ? (isSecondHalf ? 'second' : 'first') : null} onWhere={setWhere} onFinish={askOrStoreHalf} />
        ) : (
          <>
            <motion.main
              key={page}
              className="mz__sheet"
              initial={side.current ? { opacity: 0, x: side.current * -48 } : false}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.28, ease: OUT_CURVE }}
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
                  onTafsir={(i, why) => setAsked({ at: i, why })}
                  onAyah={(i) => {
                    if (veil !== 'off' && !revealed.has(`${i}:*`)) {
                      setRevealed(new Set(revealed).add(`${i}:*`));
                    } else {
                      rec.playFrom(i);
                    }
                  }}
                />
              )}
              <div className="mz__foot">
                {turns && !rail && <Turn page={page} to={page - 1} go={go} />}
                <p className="mz__page-no">
                  <Star />
                  <span>{ar(page)}</span>
                </p>
                {turns && !rail && <Turn page={page} to={page + 1} go={go} />}
              </div>
            </motion.main>

            <aside className="mz__panel">
              {rail && tafsir ? (
                <TafsirSide {...tafsir} />
              ) : rail ? (
                <>
                  <div className="mz__card">
                    {view}
                    <Pick down label="وضع التسميع" value={veil} onChange={setVeil} options={Object.entries(VEIL_LABEL) as [Veil, string][]} />
                    {size}
                  </div>
                  <div className="mz__card">
                    {now || <p className="now"><strong>استمع للصفحة</strong></p>}
                    <Player rec={rec} count={ayahs.length} label="تشغيل التلاوة" disabled={!!error} />
                    {again}
                  </div>
                  {rec.note && <p className="mz__audio-note" role="status">{rec.note}</p>}
                  {main}
                  <p className="mz__hint">{HINT[veil]}</p>
                </>
              ) : rec.playing ? (
                <>
                  {now || <p className="now"><strong>لحظة، نجهّز التلاوة…</strong></p>}
                  {rec.note && <p className="mz__audio-note" role="status">{rec.note}</p>}
                  <Player rec={rec} count={ayahs.length} label="تشغيل التلاوة" />
                </>
              ) : (
                <>
                  <Pick label="وضع التسميع" value={veil} onChange={setVeil} options={Object.entries(VEIL_LABEL) as [Veil, string][]} />
                  {rec.note && <p className="mz__audio-note" role="status">{rec.note}</p>}
                  <div className="mz__do">
                    <PlayButton small rec={rec} label="تشغيل التلاوة" disabled={!!error} />
                    {main}
                  </div>
                </>
              )}
            </aside>
          </>
        )}
      </div>

      <AnimatePresence>
        {sheet && (
          <RatingSheet
            title={mode === 'new' && !state ? 'كيف كان حفظك؟' : 'كيف كانت مراجعتك؟'}
            onPick={finish}
            onClose={() => setSheet(false)}
          />
        )}
        {!rail && tafsir && <TafsirSheet {...tafsir} />}
      </AnimatePresence>
    </div>
  );
}

const HINT: Record<Veil, string> = {
  off: 'انقر على الآية لتسمعها، وعلى رقمها لتفسيرها.',
  starts: 'سمّع الآية من أولها، ثم انقر عليها لتتأكد.',
  all: 'سمّع الصفحة من حفظك، وانقر على أي آية لكشفها.',
};

function Pager({ page, go }: { page: number; go: (p: number) => void }) {
  return (
    <>
      <Turn page={page} to={page - 1} go={go} />
      <Turn page={page} to={page + 1} go={go} />
    </>
  );
}

function Turn({ page, to, go }: { page: number; to: number; go: (p: number) => void }) {
  return (
    <button className="icon-btn" disabled={to < 1 || to > TOTAL_PAGES} onClick={() => go(to)} aria-label={to < page ? 'الصفحة السابقة' : 'الصفحة التالية'}>
      {to < page ? <BackIcon size={22} /> : <NextPageIcon size={22} />}
    </button>
  );
}

/** Smaller or bigger letters, from 0.8 to 1.6. */
export function FontSize({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const to = (d: number) => onChange(Math.min(1.6, Math.max(0.8, +(value + d).toFixed(1))));
  return (
    <div className="font-size" role="group" aria-label="حجم الخط">
      <span>حجم الخط</span>
      <button className="icon-btn is-filled" disabled={value <= 0.8} onClick={() => to(-0.1)} aria-label="تصغير الخط">
        <TypeIcon size={17} />
      </button>
      <button className="icon-btn is-filled" disabled={value >= 1.6} onClick={() => to(0.1)} aria-label="تكبير الخط">
        <TypeIcon size={24} />
      </button>
    </div>
  );
}
