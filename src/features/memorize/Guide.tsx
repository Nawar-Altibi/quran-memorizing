import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useStore } from '../../store/store';
import { useRecitation } from '../../lib/audio';
import { nextWord, splitPassages, type Hide } from '../../lib/passages';
import { ar, type Quran } from '../../lib/quran';
import { useRail } from '../../lib/hooks';
import { BOUNCE, OUT_CURVE, play } from '../../lib/motion';
import { EarIcon, HintIcon, PauseIcon } from '../../icons/icons';
import { PageText } from './PageText';
import { Player } from './Player';
import { TafsirSheet, TafsirSide } from './TafsirSheet';
import { Voice } from './Voice';

export const STEPS: { name: string; hint: string; hide: Hide; next: string }[] = [
  { name: 'استمع', hint: 'اسمع المقطع وتابع بعينك، وردّد مع القارئ. ولتفسير آية انقر على رقمها.', hide: 'none', next: 'سمعتها، التالي' },
  { name: 'املأ الفراغ', hint: 'اقرأ بصوتك، وأكمل الكلمات الغائبة من ذاكرتك. انقر على كلمة لتراها.', hide: 'gaps', next: 'أكملتها، التالي' },
  { name: 'سمّع', hint: 'الآن من حفظك. إن توقفت فاطلب كلمة.', hide: 'all', next: 'حفظت المقطع' },
];

/**
 * Learning a page in small wins: each short passage is heard, completed, then recited.
 * The last step ties the passages together.
 */
export function Guide({
  quran,
  page,
  half,
  onWhere,
  onFinish,
}: {
  quran: Quran;
  page: number;
  half: 'first' | 'second' | null;
  /** which passage this is, for the bar over the page */
  onWhere: (text: string) => void;
  onFinish: () => void;
}) {
  const ayahs = quran.pages[page];
  const settings = useStore((s) => s.settings);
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
  const [asked, setAsked] = useState<{ at: number; why?: boolean } | null>(null); // the ayah whose tafsir is open
  const rail = useRail();
  const rec = useRecitation(slice, settings.reciter, settings.repeat, false);
  const hintRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setShown(new Set());
    setAsked(null);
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
    const key = nextWord(slice, shown, now.hide);
    if (key) setShown(new Set(shown).add(key));
    play(hintRef.current, [{ transform: 'scale(.94)' }, { transform: 'none' }], 380, BOUNCE);
  };

  const listening = now.hide === 'none';
  const which = `المقطع ${ar(Math.min(at + 1, passages.length))} من ${ar(passages.length)}`;
  useEffect(() => onWhere(joining ? 'المقاطع كلها' : which), [onWhere, joining, which]);

  const tafsir = asked && {
    quran,
    ayahs: slice,
    at: asked.at,
    why: asked.why,
    hidden: () => !listening,
    onMove: (i: number) => setAsked({ at: i }),
    onListen: rec.playFrom,
    onClose: () => setAsked(null),
  };

  return (
    <>
      <main className="mz__sheet">
        {passages.length > 1 && (
          <div className="guide__path" role="img" aria-label={which}>
            <span>{joining ? 'المقاطع كلها' : which}</span>
            {passages.map((_, i) => (
              <i key={i} className={i < at ? 'is-done' : i === at ? 'is-now' : ''} />
            ))}
          </div>
        )}
        <PageText
          quran={quran}
          ayahs={slice}
          current={rec.index}
          hide={now.hide}
          shown={shown}
          onWord={(key) => setShown(new Set(shown).add(key))}
          onAyah={listening ? rec.playFrom : undefined}
          onTafsir={(i, why) => setAsked({ at: i, why })}
        />
      </main>

      <aside className="mz__panel">
        {rail && tafsir ? (
          <TafsirSide {...tafsir} />
        ) : (
          <>
            <div className="mz__card guide__card">
              {joining ? (
                <h1 className="guide__join">{now.name}</h1>
              ) : (
                <ol className="guide__steps">
                  {STEPS.map((s, i) => (
                    <li key={s.name}>
                      <button aria-current={i === step ? 'step' : undefined} className={i < step ? 'is-done' : ''} onClick={() => go(at, i)}>
                        <i aria-hidden="true">{ar(i + 1)}</i>
                        <span>{s.name}</span>
                      </button>
                      {rail && i === step && <p className="guide__hint">{now.hint}</p>}
                    </li>
                  ))}
                </ol>
              )}
              {/* no exit animation: the words must never lag behind the button */}
              {(joining || !rail) && (
                <motion.p key={`${at}-${step}`} className="guide__hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2, ease: OUT_CURVE }}>
                  {now.hint}
                </motion.p>
              )}
            </div>
            {rec.note && <p className="mz__audio-note" role="status">{rec.note}</p>}
            {listening ? (
              <div className="mz__card">
                <Player rec={rec} count={slice.length} label="شغّل المقطع" />
              </div>
            ) : (
              <div className="guide__tools">
                <button className="chip" onClick={rec.toggle}>
                  {rec.playing ? <PauseIcon size={18} /> : <EarIcon size={18} />}
                  {rec.playing ? 'أوقف' : 'ذكّرني بالصوت'}
                  {rec.playing && !rec.loading && <Voice on />}
                  {rec.loading && <span className="player__spin" />}
                </button>
                <button className="chip" onClick={() => (joining ? setShown(new Set()) : go(at, step - 1))}>
                  أعيدها
                </button>
              </div>
            )}
            <div className="guide__go">
              {!listening && (
                <button ref={hintRef} className="btn btn--quiet" data-hint onClick={hint}>
                  <HintIcon size={21} /> كلمة
                </button>
              )}
              <button className="btn btn--primary" onClick={next}>
                {now.next}
              </button>
            </div>
          </>
        )}
      </aside>
      <AnimatePresence>{!rail && tafsir && <TafsirSheet {...tafsir} />}</AnimatePresence>
    </>
  );
}
