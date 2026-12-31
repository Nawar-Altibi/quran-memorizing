import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { TABS } from '../../app/Layout';
import { Arch, type ArchTile } from '../../components/Arch';
import { Lamp, LampMark } from '../../components/Lamp';
import { StarNum } from '../../components/StarNum';
import { STAR_POINTS } from '../../components/Tile';
import { EarIcon, HintIcon, PauseIcon, PlayIcon } from '../../icons/icons';
import { useRecitation } from '../../lib/audio';
import { buzz } from '../../lib/hooks';
import { nextWord } from '../../lib/passages';
import type { Ayah, Quran } from '../../lib/quran';
import { dateKey } from '../../lib/scheduler';
import { useStore } from '../../store/store';
import { STEPS } from '../memorize/Guide';
import { PageText } from '../memorize/PageText';
import { TafsirSheet } from '../memorize/TafsirSheet';
import { Voice } from '../memorize/Voice';
import { DAYS, weekday } from '../today/Today';
import { Nudge } from './Nudge';

const EASE = [0.23, 1, 0.32, 1] as const;
const SPRING = { type: 'spring', stiffness: 210, damping: 22 } as const;

/* ---------- dawn: one page, coming apart into the passages it is learned in ---------- */

export function Leaf() {
  return (
    <div className="leaf" aria-hidden="true">
      {[0, 1, 2].map((p) => (
        <motion.div
          key={p}
          layoutId={p === 0 ? 'paper' : undefined}
          className={`leaf__part ${p === 0 ? 'is-first' : ''}`}
          initial={{ y: (1 - p) * 16, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ y: { ...SPRING, delay: 0.95 }, opacity: { duration: 0.45 } }}
        >
          <span className="leaf__lines">
            {[0, 1, 2, 3, 4].map((l) => (
              <motion.i key={l} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.4, ease: EASE, delay: 0.1 + (p * 5 + l) * 0.045 }} />
            ))}
          </span>
          <motion.span className="leaf__no" initial={{ scale: 0, rotate: -120 }} animate={{ scale: 1, rotate: 0 }} transition={{ ...SPRING, delay: 1.25 + p * 0.16 }}>
            <StarNum n={p + 1} on={p === 0} />
          </motion.span>
        </motion.div>
      ))}
    </div>
  );
}

/* ---------- morning to afternoon: one passage, learned the way every passage is ---------- */

/** The three steps of the real screen, on a surah everyone knows. `step` is 0 to 2. */
export function Practice({ quran, step, onReady }: { quran: Quran; step: number; onReady: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const ayahs = useMemo<Ayah[]>(() => quran.pages[604].filter((a) => a.surah === 112), [quran]);
  const open = useMemo(() => new Set(ayahs.map((_, i) => `${i}:*`)), [ayahs]);
  const reciter = useStore((s) => s.settings.reciter);
  const [shown, setShown] = useState<Set<string>>(open);
  const [asked, setAsked] = useState<number | null>(null);
  const [touched, setTouched] = useState(false);
  const rec = useRecitation(ayahs, reciter, 1, false);
  const { stop } = rec;
  const listening = step === 0;
  const hide = step === 2 ? 'all' : 'gaps';

  // the words are all on the page first, then the curtains are drawn over them
  useEffect(() => {
    stop();
    setTouched(false);
    const id = setTimeout(() => setShown(listening ? open : new Set()), listening ? 0 : 260);
    return () => clearTimeout(id);
  }, [step, listening, open, stop]);

  // heard to the end
  const heard = useRef(false);
  useEffect(() => {
    if (rec.index === ayahs.length - 1) heard.current = true;
    else if (rec.index === null && heard.current && listening) {
      heard.current = false;
      onReady();
    }
  }, [rec.index, ayahs, listening, onReady]);

  const reveal = (key: string | null) => {
    if (!key) return;
    setTouched(true);
    const next = new Set(shown).add(key);
    setShown(next);
    if (!nextWord(ayahs, next, hide)) onReady();
  };

  return (
    <motion.div ref={box} layoutId="paper" className="practice" transition={SPRING}>
      <motion.div className="practice__in" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.35, delay: 0.15 }}>
        <div className="guide__steps" aria-hidden="true">
          {STEPS.map((s, i) => (
            <button key={s.name} tabIndex={-1} aria-current={i === step ? 'step' : undefined} className={i < step ? 'is-done' : ''} disabled>
              {s.name}
            </button>
          ))}
        </div>
        <div className="mz__sheet">
          <PageText
            quran={quran}
            ayahs={ayahs}
            current={rec.index}
            hide={hide}
            shown={shown}
            onAyah={listening ? (i) => { setTouched(true); rec.playFrom(i); } : undefined}
            onWord={reveal}
            onTafsir={setAsked}
          />
        </div>
        {rec.note && <p className="mz__audio-note" role="status">{rec.note}</p>}
        <div className="guide__tools">
          <button className={`guide__tool ${listening ? 'is-main' : ''}`} onClick={() => { setTouched(true); rec.toggle(); }}>
            {rec.playing ? <PauseIcon size={20} /> : listening ? <PlayIcon size={20} /> : <EarIcon size={20} />}
            {rec.playing ? 'أوقف' : listening ? 'شغّل المقطع' : 'ذكّرني بالصوت'}
            {rec.playing && !rec.loading && <Voice on />}
            {rec.loading && <span className="player__spin" />}
          </button>
          {!listening && (
            <button className="guide__tool" data-hint onClick={() => reveal(nextWord(ayahs, shown, hide))}>
              <HintIcon size={20} /> كلمة
            </button>
          )}
        </div>
      </motion.div>
      {!touched && <Nudge key={step} within={box} target={['.guide__tool svg', '.word.veil', '[data-hint] svg'][step]} wait={1100} />}
      <AnimatePresence>
        {asked !== null && <TafsirSheet quran={quran} ayahs={ayahs} at={asked} hidden={() => !listening} onMove={setAsked} onClose={() => setAsked(null)} />}
      </AnimatePresence>
    </motion.div>
  );
}

/* ---------- sunset: the first star is set, and the lamp of the day is lit ---------- */

const wall = (held: (i: number) => ArchTile['state']): ArchTile[] => Array.from({ length: 20 }, (_, page) => ({ page, state: held(page) }));
const star = (strength: number, nextDue = '9') => ({ strength, memorizedAt: '', lastReviewed: '', nextDue, reviews: 0 });

export function FirstStar({ strength }: { strength: number }) {
  const still = useReducedMotion();
  const [lit, setLit] = useState(false);
  const tiles = useMemo(() => wall((i) => (i === 0 ? star(strength) : null)), [strength]);
  useEffect(() => {
    const id = setTimeout(() => { setLit(true); buzz(18); }, still ? 0 : 2250); // the star has landed and taken its glaze
    return () => clearTimeout(id);
  }, [still]);
  return (
    <motion.div className="tour__wall-scene" initial={{ opacity: 0, y: 26 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }}>
      <div className="bay tour__bay">
        <Arch tiles={tiles} fresh={0} period="maghrib" orb={false} label="قوس فيه أول نجمة" />
        <Lamp light={lit ? 1 : 0} />
        {lit && !still && <Glints />}
      </div>
      <Lanterns lit={lit} />
    </motion.div>
  );
}

/** The light leaves the lamp once, as the app's own stars. */
function Glints() {
  return (
    <span className="glints" aria-hidden="true">
      {Array.from({ length: 10 }, (_, i) => (
        <svg key={i} viewBox="-52 -52 104 104" style={{ '--a': `${i * 36 + 9}deg`, '--far': i % 2 ? 1 : 0.68, '--i': i } as CSSProperties}>
          <polygon points={STAR_POINTS} />
        </svg>
      ))}
    </span>
  );
}

function Lanterns({ lit }: { lit: boolean }) {
  const today = weekday();
  return (
    <div className="lanterns" aria-hidden="true">
      <svg className="week__rope" viewBox="0 0 700 60" preserveAspectRatio="none">
        <path d="M0 4Q350 72 700 4" vectorEffect="non-scaling-stroke" />
      </svg>
      <ol className="week__row">
        {DAYS.map((name, i) => (
          <motion.li
            key={name}
            className={`week__day ${i === today ? 'is-today' : ''} ${lit ? 'is-on' : ''}`}
            style={{ '--i': i } as CSSProperties}
            initial={{ opacity: 0, y: -14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...SPRING, delay: 0.5 + i * 0.06 }}
          >
            <span className="week__lamp">
              <LampMark lit={lit && i === today} />
            </span>
            <span>{name}</span>
          </motion.li>
        ))}
      </ol>
    </div>
  );
}

/* ---------- night: what is held is kept by coming back to it ---------- */

const HELD = [5, 4, 4, 3, 5, 3, 4, 2, 3, 2, 1, 2, 1, 1];
const DUE = [3, 7, 11];

export function Reviews({ onReady }: { onReady: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [done, setDone] = useState<number[]>([]);
  const [asks, setAsks] = useState(0);
  const today = dateKey();
  const tiles = useMemo(
    () => wall((i) => (i < HELD.length ? star(HELD[i] + (done.includes(i) ? 1 : 0), DUE.includes(i) && !done.includes(i) ? today : '9') : null)),
    [done, today],
  );
  const next = DUE.find((p) => !done.includes(p));
  const press = (page: number) => {
    if (!DUE.includes(page) || done.includes(page)) return setAsks(asks + 1); // show again where to press
    buzz(12);
    const all = [...done, page];
    setDone(all);
    if (all.length === DUE.length) onReady();
  };
  return (
    <motion.div ref={box} className="tour__wall-scene" initial={{ opacity: 0, y: 26 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }}>
      <div className="bay tour__bay tour__bay--reviews">
        <Arch tiles={tiles} period="isha" orb={false} today={today} picked={done.at(-1)} onPage={press} arriving label="قوس بعد أسابيع من الحفظ" />
        <Lamp light={done.length / DUE.length} />
      </div>
      {next !== undefined && <Nudge key={`${next}-${asks}`} within={box} target={'.arch__hit[aria-label*="حان موعد"]'} wait={done.length || asks ? 380 : 1700} />}
    </motion.div>
  );
}

/* ---------- dawn again: where everything is ---------- */

const ABOUT: Record<string, string> = {
  '/': 'وِردك لهذا اليوم، وزرّ واحد يبدأ به.',
  '/mushaf': 'اقرأ أي صفحة واسمعها، وانقر على رقم الآية لتفسيرها.',
  '/riwaq': 'ثلاثون قوسًا، لكل جزء قوس يكتمل بصفحاته.',
  '/stories': 'قصص أهل القرآن والأنبياء، وتعريف بالسور.',
  '/progress': 'كم حفظت ومتى تختم. ومنه الإعدادات، وفيها هذه الجولة إن أردتها ثانية.',
};

export function Doors() {
  const still = useReducedMotion();
  const [at, setAt] = useState(0);
  const [walking, setWalking] = useState(true);
  // the light walks past the five doors once, unless a finger gets there first
  useEffect(() => {
    if (!walking || still) return;
    const id = setTimeout(() => (at === TABS.length - 1 ? (setWalking(false), setAt(0)) : setAt(at + 1)), at ? 2300 : 2900);
    return () => clearTimeout(id);
  }, [at, walking, still]);
  return (
    <div className="doors" style={{ '--at': at } as CSSProperties}>
      <p className="doors__about" aria-live="polite">
        <motion.span key={at} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: EASE }}>
          {ABOUT[TABS[at].to]}
        </motion.span>
      </p>
      <div className="doors__row" role="radiogroup" aria-label="أقسام وِرد">
        {TABS.map(({ to, label, Icon }, i) => (
          <motion.button
            key={to}
            role="radio"
            aria-checked={i === at}
            className={`door ${i === at ? 'is-on' : ''}`}
            onClick={() => { setWalking(false); setAt(i); buzz(6); }}
            initial={{ opacity: 0, y: 34 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...SPRING, delay: 0.15 + i * 0.09 }}
          >
            <svg viewBox="0 0 52 100" aria-hidden="true">
              <path d="M0 100V34A35.200 35.200 0 0 1 26 0 35.200 35.200 0 0 1 52 34V100z" className="door__wall" />
              <path d="M4 100V34.600A31 31 0 0 1 26 5 31 31 0 0 1 48 34.600V100z" className="door__line" />
            </svg>
            <span className="door__sign">
              <Icon size={26} />
              {label}
            </span>
          </motion.button>
        ))}
      </div>
    </div>
  );
}
