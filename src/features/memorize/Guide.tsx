import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useStore } from '../../store/store';
import { useRecitation } from '../../lib/audio';
import { splitPassages, wordsOf } from '../../lib/passages';
import { ar, type Quran } from '../../lib/quran';
import { Tile } from '../../components/Tile';
import { EarIcon, HintIcon, PauseIcon, PlayIcon } from '../../icons/icons';
import { PageText, type Hide } from './PageText';
import { TafsirSheet } from './TafsirSheet';
import { Voice } from './Voice';

const REPEATS = [1, 3, 5, 10];

const STEPS: { name: string; hint: string; hide: Hide; next: string }[] = [
  { name: 'استمع', hint: 'اسمع المقطع وتابع بعينك، وردّد مع القارئ. ولتفسير آية انقر على رقمها.', hide: 'none', next: 'سمعتها، التالي' },
  { name: 'املأ الفراغ', hint: 'اقرأ بصوتك، وأكمل الكلمات الغائبة من ذاكرتك. انقر على كلمة لتراها.', hide: 'gaps', next: 'أكملتها، التالي' },
  { name: 'سمّع', hint: 'الآن من حفظك. إن توقفت فاطلب كلمة.', hide: 'all', next: 'حفظت المقطع' },
];

const ORDINAL = ['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن'];

/**
 * Learning a page in small wins: each short passage is heard, completed, then recited.
 * The last step ties the passages together.
 */
export function Guide({
  quran,
  page,
  half,
  onFinish,
}: {
  quran: Quran;
  page: number;
  half: 'first' | 'second' | null;
  onFinish: () => void;
}) {
  const ayahs = quran.pages[page];
  const settings = useStore((s) => s.settings);
  const update = useStore((s) => s.updateSettings);
  const saved = useStore((s) => s.guide);
  const { setGuide, logPassage } = useStore.getState();

  const passages = useMemo(() => {
    const all = splitPassages(ayahs);
    if (!half || all.length < 2) return all;
    const mid = Math.ceil(all.length / 2);
    return half === 'first' ? all.slice(0, mid) : all.slice(mid);
  }, [ayahs, half]);

  const resume = saved?.page === page && saved.passage <= passages.length;
  const at = resume ? saved.passage : 0;
  const step = resume ? saved.step : 0;
  const joining = at === passages.length; // all passages learned: recite them as one
  const [from, to] = joining ? [passages[0][0], passages.at(-1)![1]] : passages[at];
  const slice = useMemo(() => ayahs.slice(from, to), [ayahs, from, to]);
  const now = joining
    ? { name: 'اربط المقاطع', hint: 'سمّع ما حفظته كلّه متصلًا، من أوله إلى آخره.', hide: 'all' as Hide, next: 'سمّعتها كلها' }
    : STEPS[step];

  const [shown, setShown] = useState<Set<string>>(new Set());
  const [asked, setAsked] = useState<number | null>(null); // the ayah whose tafsir is open
  const rec = useRecitation(slice, settings.reciter, settings.repeat, false);
  const topRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setShown(new Set());
    window.scrollTo({ top: 0 });
  }, [at, step]);

  const go = (passage: number, nextStep: number) => {
    rec.stop();
    setGuide({ page, passage, step: nextStep });
  };

  const next = () => {
    if (joining) return onFinish();
    if (step < 2) return go(at, step + 1);
    logPassage();
    // a single passage needs no joining
    if (passages.length === 1) return onFinish();
    go(at + 1, 0);
  };

  const hint = () => {
    for (let i = 0; i < slice.length; i++) {
      const words = wordsOf(slice[i].text);
      for (let w = 0; w < words.length; w++) {
        const key = `${i}:${w}`;
        if (!shown.has(key) && !(i === 0 && w === 0)) return setShown(new Set(shown).add(key));
      }
    }
  };

  const listening = now.hide === 'none';

  return (
    <>
      <div className="guide" ref={topRef}>
        <ol className="guide__path" aria-label={`المقطع ${ar(Math.min(at + 1, passages.length))} من ${ar(passages.length)}`}>
          {passages.map((_, i) => (
            <li key={i} className={i === at ? 'is-now' : i < at ? 'is-done' : ''}>
              <Tile size={i === at ? 38 : 26} state={i < at ? { strength: 3, due: false } : null} current={i === at} />
            </li>
          ))}
        </ol>
        {/* no exit animation: the heading must never lag behind the button */}
        <motion.div
          key={`${at}-${step}`}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
        >
          <h1 className="display">{now.name}</h1>
          <p className="guide__hint">{now.hint}</p>
        </motion.div>
        {!joining && (
          <div className="guide__steps">
            {STEPS.map((s, i) => (
              <button key={s.name} aria-current={i === step ? 'step' : undefined} className={i < step ? 'is-done' : ''} onClick={() => go(at, i)}>
                {s.name}
              </button>
            ))}
          </div>
        )}
      </div>

      <main className="mz__sheet mz__sheet--guide">
        {passages.length > 1 && !joining && <p className="guide__which">المقطع {ORDINAL[at] ?? ar(at + 1)}</p>}
        <PageText
          quran={quran}
          ayahs={slice}
          current={rec.index}
          hide={now.hide}
          shown={shown}
          onWord={(key) => setShown(new Set(shown).add(key))}
          onAyah={listening ? rec.playFrom : undefined}
          onTafsir={setAsked}
        />
      </main>

      <footer className="mz__dock">
        {rec.error && <p className="mz__audio-error">{rec.error}</p>}
        <div className="guide__tools">
          <button className={`guide__tool ${listening ? 'is-main' : ''}`} onClick={rec.toggle}>
            {rec.playing ? <PauseIcon size={20} /> : listening ? <PlayIcon size={20} /> : <EarIcon size={20} />}
            {rec.playing ? 'أوقف' : listening ? 'شغّل المقطع' : 'ذكّرني بالصوت'}
            {rec.playing && <Voice on />}
            {rec.loading && <span className="player__spin" />}
          </button>
          {listening ? (
            <label className="guide__tool">
              <span>كرّر كل آية</span>
              <select value={settings.repeat} onChange={(e) => update({ repeat: Number(e.target.value) })}>
                {REPEATS.map((r) => (
                  <option key={r} value={r}>
                    ×{ar(r)}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <button className="guide__tool" onClick={hint}>
              <HintIcon size={20} /> كلمة
            </button>
          )}
        </div>
        <div className="guide__go">
          {!listening && (
            <button className="btn btn--quiet" onClick={() => (joining ? setShown(new Set()) : go(at, step - 1))}>
              أعيدها
            </button>
          )}
          <button className="btn btn--primary" onClick={next}>
            {now.next}
          </button>
        </div>
      </footer>
      <AnimatePresence>
        {asked !== null && <TafsirSheet quran={quran} ayahs={slice} at={asked} hidden={() => !listening} onMove={setAsked} onClose={() => setAsked(null)} />}
      </AnimatePresence>
    </>
  );
}
