import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { TABS } from '../../app/Layout';
import { Arch, type ArchProps, type ArchTile } from '../../components/Arch';
import { cellOf, galleryGeo, shapeOf } from '../../components/arch-shape';
import { EarnedStar, settle, type EarnedStarHandle } from '../../components/EarnedStar';
import { Lamp, LampMark } from '../../components/Lamp';
import { StarNum } from '../../components/StarNum';
import { EarIcon, HintIcon, PauseIcon } from '../../icons/icons';
import { useRecitation } from '../../lib/audio';
import { buzz } from '../../lib/hooks';
import { OUT_CURVE, sparks, spring, still } from '../../lib/motion';
import { nextWord } from '../../lib/passages';
import type { Ayah, Quran } from '../../lib/quran';
import { dateKey } from '../../lib/scheduler';
import { useStore } from '../../store/store';
import { STEPS } from '../memorize/Guide';
import { PageText } from '../memorize/PageText';
import { TafsirSheet } from '../memorize/TafsirSheet';
import { PlayButton } from '../memorize/Player';
import { Voice } from '../memorize/Voice';
import { DAYS, weekday } from '../today/Today';
import { Nudge } from './Nudge';

const EASE = OUT_CURVE;
const SPRING = spring(820);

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
            <StarNum n={p + 1} colour={p === 0 ? 's3' : undefined} />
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
        <ol className="guide__steps" aria-hidden="true">
          {STEPS.map((s, i) => (
            <li key={s.name}>
              <button tabIndex={-1} aria-current={i === step ? 'step' : undefined} className={i < step ? 'is-done' : ''} disabled>
                {s.name}
              </button>
            </li>
          ))}
        </ol>
        <div className="practice__page">
          <PageText
            quran={quran}
            ayahs={ayahs}
            current={rec.index}
            hide={hide}
            shown={shown}
            onAyah={listening ? (i) => { setTouched(true); rec.playFrom(i); } : undefined}
            onWord={reveal}
            onTafsir={(i) => setAsked(i)}
          />
        </div>
        {rec.note && <p className="mz__audio-note" role="status">{rec.note}</p>}
        {listening ? (
          <div className="practice__play" onClickCapture={() => setTouched(true)}>
            <PlayButton rec={rec} label="شغّل المقطع" />
          </div>
        ) : (
          <div className="guide__tools">
            <button className="chip" onClick={rec.toggle}>
              {rec.playing ? <PauseIcon size={18} /> : <EarIcon size={18} />}
              {rec.playing ? 'أوقف' : 'ذكّرني بالصوت'}
              {rec.playing && !rec.loading && <Voice on />}
              {rec.loading && <span className="player__spin" />}
            </button>
            <button className="chip" data-hint onClick={() => reveal(nextWord(ayahs, shown, hide))}>
              <HintIcon size={18} /> كلمة
            </button>
          </div>
        )}
      </motion.div>
      {!touched && <Nudge key={step} within={box} target={['.play', '.word.veil', '[data-hint] svg'][step]} wait={1100} />}
      <AnimatePresence>
        {asked !== null && <TafsirSheet quran={quran} ayahs={ayahs} at={asked} hidden={() => !listening} onMove={setAsked} onClose={() => setAsked(null)} />}
      </AnimatePresence>
    </motion.div>
  );
}

/* ---------- sunset: the first star is set, and the lamp of the day is lit ---------- */

const wall = (held: (i: number) => ArchTile['state']): ArchTile[] => Array.from({ length: 20 }, (_, page) => ({ page, state: held(page) }));
const star = (strength: number, nextDue = '9') => ({ strength, memorizedAt: '', lastReviewed: '', nextDue, reviews: 0 });

const BAY = galleryGeo(700);

/** An arch standing on its own on the wall, as wide as its place. */
function Bay({ light, falling, children, room, className = '', ...arch }: Omit<ArchProps, 'geo'> & { light: number | null; falling?: boolean; children?: (u: number) => ReactNode; room?: RefObject<HTMLDivElement | null>; className?: string }) {
  const own = useRef<HTMLDivElement>(null);
  const box = room ?? own;
  const [u, setU] = useState(0);
  useLayoutEffect(() => {
    const fit = () => setU(box.current!.offsetWidth / BAY.w);
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(box.current!);
    return () => ro.disconnect();
  }, [box]);
  return (
    <div ref={box} className={`tour__bay ${className}`}>
      <Arch geo={BAY} {...arch} />
      {u > 0 && light !== null && (
        <div className="scene__hook" style={{ top: BAY.top * u }}>
          <Lamp light={light} size={2 * u} chain={34} falling={falling} />
        </div>
      )}
      {u > 0 && children?.(u)}
    </div>
  );
}

export function FirstStar({ strength }: { strength: number }) {
  const room = useRef<HTMLDivElement>(null);
  const big = useRef<EarnedStarHandle>(null);
  const [set, setSet] = useState(false);
  const [lit, setLit] = useState(false);
  const tiles = useMemo(() => wall((i) => (i === 0 && set ? star(strength) : null)), [strength, set]);
  const shape = shapeOf(BAY);
  const sky = { x: shape.cx, y: BAY.top + (shape.sill - BAY.top) * 0.44 };

  // here it finds its own way down
  useEffect(() => {
    const id = setTimeout(() => {
      const u = room.current!.offsetWidth / BAY.w;
      const to = cellOf(0, 20, shape);
      big.current?.fly(to.x * u, to.y * u, shape.cell * 0.95 * u, () => {
        setSet(true);
        buzz([20, 30, 40]);
      });
    }, still() ? 0 : 1500);
    return () => clearTimeout(id);
  }, [shape]);

  useEffect(() => {
    if (!set) return;
    settle(room.current?.querySelector('.arch__tile'));
    const id = setTimeout(() => {
      setLit(true);
      const u = room.current!.offsetWidth / BAY.w;
      sparks(room.current, sky.x * u, sky.y * u, 16, ['#ffd98a', '#f08a24'], 170 * u, 14);
    }, still() ? 0 : 950);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [set]);

  return (
    <motion.div className="tour__wall-scene" initial={{ opacity: 0, y: 26 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }}>
      <Bay room={room} tiles={tiles} current={0} period="maghrib" orb={false} light={set ? (lit ? 1 : 0.4) : null} falling label="قوس فيه أول نجمة">
        {(u) => !set && <EarnedStar ref={big} room={room} x={sky.x * u} y={sky.y * u} size={170 * u} colour={`s${strength}`} />}
      </Bay>
      <Lanterns lit={lit} />
    </motion.div>
  );
}

function Lanterns({ lit }: { lit: boolean }) {
  const today = weekday();
  return (
    <div className="lanterns" aria-hidden="true">
      <svg viewBox="0 0 700 60" preserveAspectRatio="none">
        <path d="M0 2Q350 60 700 2" vectorEffect="non-scaling-stroke" />
      </svg>
      <ol className="lanterns__row">
        {DAYS.map((name, i) => (
          <motion.li
            key={name}
            className={`lanterns__day ${i === today ? 'is-today' : ''}`}
            style={{ '--i': i } as CSSProperties}
            initial={{ opacity: 0, y: -14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...SPRING, delay: 0.5 + i * 0.06 }}
          >
            <span>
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
      <Bay className="tour__bay--reviews" tiles={tiles} period="isha" orb={false} today={today} picked={done.at(-1)} onPage={press} arriving light={done.length / DUE.length} label="قوس بعد أسابيع من الحفظ" />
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
  const calm = useReducedMotion();
  const [at, setAt] = useState(0);
  const [walking, setWalking] = useState(true);
  // the light walks past the five doors once, unless a finger gets there first
  useEffect(() => {
    if (!walking || calm) return;
    const id = setTimeout(() => (at === TABS.length - 1 ? (setWalking(false), setAt(0)) : setAt(at + 1)), at ? 2300 : 2900);
    return () => clearTimeout(id);
  }, [at, walking, calm]);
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
