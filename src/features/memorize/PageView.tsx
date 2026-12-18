import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useStore } from '../../store/store';
import { useQuran, useToday } from '../../lib/hooks';
import { useRecitation } from '../../lib/audio';
import { ar, juzOf, surahsOnPage, TOTAL_PAGES, type Ayah, type Quran } from '../../lib/quran';
import { RATING_LABEL, type Rating } from '../../lib/scheduler';
import { Tile } from '../../components/Tile';
import { BackIcon, NextPageIcon, PauseIcon, PlayIcon, RepeatIcon, VeilIcon } from '../../icons/icons';
import './memorize.css';

type Veil = 'off' | 'starts' | 'all';
const VEIL_LABEL: Record<Veil, string> = { off: 'النص ظاهر', starts: 'أوائل الآيات', all: 'إخفاء الكل' };
const REPEATS = [1, 3, 5, 10];

export function PageView() {
  const { n } = useParams();
  const page = Math.min(TOTAL_PAGES, Math.max(1, Number(n) || 1));
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const today = useToday();
  const { quran, error } = useQuran();

  const state = useStore((s) => s.pages[page]);
  const settings = useStore((s) => s.settings);
  const update = useStore((s) => s.updateSettings);
  const pendingHalf = useStore((s) => s.pendingHalf);
  const halfDoneToday = useStore((s) => s.log[today]?.halfPage === page);
  const { memorize, memorizeHalf, review } = useStore.getState();

  const mode: 'new' | 'review' = (params.get('mode') as 'new' | 'review') ?? (state ? 'review' : 'new');
  const ayahs = useMemo(() => quran?.pages[page] ?? [], [quran, page]);

  const [veil, setVeil] = useState<Veil>('off');
  const [revealed, setRevealed] = useState<Set<number>>(new Set());
  const [loop, setLoop] = useState(false);
  const [sheet, setSheet] = useState(false);
  const rec = useRecitation(ayahs, settings.reciter, settings.repeat, loop);

  useEffect(() => {
    setRevealed(new Set());
    window.scrollTo({ top: 0 });
  }, [page, veil]);

  const half = settings.dailyNew < 1 && mode === 'new' && !state;
  const isSecondHalf = half && pendingHalf === page && !halfDoneToday;

  const finish = (rating: Rating) => {
    rec.stop();
    if (mode === 'new' && !state) {
      memorize(page, rating);
      navigate('/mosaic');
    } else {
      review(page, rating);
      navigate('/');
    }
  };

  const go = (p: number) => navigate(`/page/${p}`, { replace: true });
  const back = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate('/'));

  return (
    <div className="mz" style={{ ['--q-scale' as string]: settings.fontScale }}>
      <header className="mz__bar">
        <button onClick={back} className="mz__icon-btn" aria-label="رجوع">
          <BackIcon />
        </button>
        <div className="mz__where">
          <strong>{quran ? surahsOnPage(quran, page).map((s) => s.name).join('، ') : ' '}</strong>
          <small>
            الصفحة {ar(page)}، الجزء {ar(juzOf(page))}
          </small>
        </div>
        <div className="mz__pager">
          <button className="mz__icon-btn" disabled={page <= 1} onClick={() => go(page - 1)} aria-label="الصفحة السابقة">
            <BackIcon />
          </button>
          <button className="mz__icon-btn" disabled={page >= TOTAL_PAGES} onClick={() => go(page + 1)} aria-label="الصفحة التالية">
            <NextPageIcon />
          </button>
        </div>
      </header>

      <div className="mz__tools">
        <span className={`mz__mode mz__mode--${mode}`}>
          <span className="mz__mode-tile">
            <Tile state={state ? { strength: state.strength, due: false } : null} current={!state} />
          </span>
          {mode === 'new'
            ? half
              ? isSecondHalf
                ? 'حفظ: النصف الثاني'
                : 'حفظ: النصف الأول'
              : state
                ? 'محفوظة'
                : 'حفظ جديد'
            : `مراجعة، القوة ${ar(state?.strength ?? 0)} من ٥`}
        </span>
        <div className="seg" role="radiogroup" aria-label="وضع التسميع">
          <VeilIcon size={18} className="seg__icon" />
          {(Object.keys(VEIL_LABEL) as Veil[]).map((v) => (
            <button key={v} role="radio" aria-checked={veil === v} className={veil === v ? 'on' : ''} onClick={() => setVeil(v)}>
              {VEIL_LABEL[v]}
            </button>
          ))}
        </div>
        <div className="mz__font" aria-label="حجم الخط">
          <button onClick={() => update({ fontScale: Math.max(0.8, +(settings.fontScale - 0.1).toFixed(1)) })} aria-label="تصغير الخط">
            أ−
          </button>
          <button onClick={() => update({ fontScale: Math.min(1.6, +(settings.fontScale + 0.1).toFixed(1)) })} aria-label="تكبير الخط">
            أ+
          </button>
        </div>
      </div>

      {veil !== 'off' && (
        <p className="mz__veil-hint muted">
          {veil === 'starts' ? 'سمّع الآية من أولها، ثم انقر عليها لتتأكد.' : 'سمّع الصفحة من حفظك، وانقر على أي آية لكشفها.'}
        </p>
      )}

      <main className="mz__sheet">
        {error && <p className="mz__error">{error}</p>}
        {!quran && !error && <div className="mz__loading" aria-label="جارٍ تحميل الصفحة" />}
        {quran && (
          <PageText
            quran={quran}
            ayahs={ayahs}
            current={rec.index}
            veil={veil}
            revealed={revealed}
            onAyah={(i) => {
              if (veil !== 'off' && !revealed.has(i)) {
                setRevealed(new Set(revealed).add(i));
              } else {
                rec.playFrom(i);
              }
            }}
          />
        )}
        <p className="mz__page-no">{ar(page)}</p>
      </main>

      <footer className="mz__dock">
        {rec.error && <p className="mz__audio-error">{rec.error}</p>}
        <div className="player">
          <button className="player__play" onClick={rec.toggle} aria-label={rec.playing ? 'إيقاف مؤقت' : 'تشغيل التلاوة'}>
            {rec.playing ? <PauseIcon size={22} /> : <PlayIcon size={22} />}
            {rec.loading && <span className="player__spin" />}
          </button>
          <div className="player__now">
            {rec.index === null ? (
              <span className="muted">انقر على أي آية لتسمعها</span>
            ) : (
              <>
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
            <button
              className={`player__loop ${loop ? 'on' : ''}`}
              onClick={() => setLoop(!loop)}
              aria-pressed={loop}
              title="إعادة الصفحة كاملة بعد آخر آية"
            >
              <RepeatIcon size={20} />
              <span className="sr-only">إعادة الصفحة</span>
            </button>
          </div>
        </div>
        {half && !isSecondHalf && !halfDoneToday ? (
          <button
            className="btn btn--primary mz__done"
            onClick={() => {
              memorizeHalf(page);
              navigate('/');
            }}
          >
            سجّل النصف الأول
          </button>
        ) : halfDoneToday && !state ? (
          <p className="mz__note muted">سجّلت النصف الأول اليوم. النصف الثاني ينتظرك غدًا.</p>
        ) : (
          <button className="btn btn--primary mz__done" onClick={() => setSheet(true)}>
            {mode === 'new' && !state ? 'سجّل الحفظ' : 'سجّل المراجعة'}
          </button>
        )}
      </footer>

      <AnimatePresence>
        {sheet && (
          <RatingSheet
            title={mode === 'new' && !state ? 'كيف كان حفظك؟' : 'كيف كانت مراجعتك؟'}
            onPick={finish}
            onClose={() => setSheet(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function PageText({
  quran,
  ayahs,
  current,
  veil,
  revealed,
  onAyah,
}: {
  quran: Quran;
  ayahs: Ayah[];
  current: number | null;
  veil: Veil;
  revealed: Set<number>;
  onAyah: (i: number) => void;
}) {
  // group consecutive ayahs by surah so each surah opening gets its header
  const blocks: { surah: number; start: boolean; items: { a: Ayah; i: number }[] }[] = [];
  ayahs.forEach((a, i) => {
    const last = blocks.at(-1);
    if (!last || last.surah !== a.surah) blocks.push({ surah: a.surah, start: a.ayah === 1, items: [] });
    blocks.at(-1)!.items.push({ a, i });
  });
  const bismillah = quran.pages[1][0].text;

  return (
    <>
      {blocks.map((b) => {
        const s = quran.surahs[b.surah - 1];
        return (
          <section key={b.surah} className="mz__surah">
            {b.start && (
              <header className="surah-band">
                <span className="surah-band__name display">سورة {s.name}</span>
                <span className="surah-band__meta">
                  {s.place}، آياتها {ar(s.ayahs)}
                </span>
              </header>
            )}
            {b.start && s.bismillah && <p className="mz__bismillah">{bismillah}</p>}
            <p className="mz__text">
              {b.items.map(({ a, i }) => {
                const hidden = veil !== 'off' && !revealed.has(i);
                const words = a.text.split(' ');
                return (
                  <span key={i}>
                    <span
                      role="button"
                      tabIndex={0}
                      className={`ayah ${current === i ? 'is-playing' : ''} ${hidden ? 'is-veiled' : ''}`}
                      onClick={() => onAyah(i)}
                      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onAyah(i))}
                      aria-label={hidden ? `الآية ${ar(a.ayah)} مخفية، انقر لكشفها` : undefined}
                    >
                      {hidden && veil === 'starts' ? (
                        <>
                          {words[0]} <span className="veil">{words.slice(1).join(' ')}</span>
                        </>
                      ) : hidden ? (
                        <span className="veil">{a.text}</span>
                      ) : (
                        a.text
                      )}
                    </span>
                    <span className="ayah-end">{'۝' + ar(a.ayah)}</span>{' '}
                  </span>
                );
              })}
            </p>
          </section>
        );
      })}
    </>
  );
}

const RATINGS: { r: Rating; note: string; strength: number }[] = [
  { r: 'itqan', note: 'سمّعتها بلا خطأ تقريبًا', strength: 3 },
  { r: 'good', note: 'أخطاء قليلة صحّحتها بنفسي', strength: 1 },
  { r: 'weak', note: 'ما زالت تتفلّت، أعيدها غدًا', strength: 0 },
];

function RatingSheet({ title, onPick, onClose }: { title: string; onPick: (r: Rating) => void; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <motion.div className="scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 380, damping: 36 }}
        onClick={(e) => e.stopPropagation()}
      >
        <span className="sheet__grip" aria-hidden="true" />
        <h2 className="display sheet__title">{title}</h2>
        <div className="sheet__opts">
          {RATINGS.map(({ r, note, strength }, k) => (
            <button key={r} className={`rate rate--${r}`} onClick={() => onPick(r)} autoFocus={k === 0}>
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
      </motion.div>
    </motion.div>
  );
}
