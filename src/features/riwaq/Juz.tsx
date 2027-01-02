import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { animate, useDragControls, useMotionValue, useReducedMotion } from 'motion/react';
import { useStore } from '../../store/store';
import { buzz, useJuzTiles, useToday, useTop } from '../../lib/hooks';
import { ar, daysObj, juzName, juzPages, surahsOnPage, type Quran } from '../../lib/quran';
import { daysBetween } from '../../lib/scheduler';
import { BOUNCE, play, spring } from '../../lib/motion';
import { useStage } from '../../lib/stage';
import { Scene } from '../../components/Scene';
import { Star } from '../../components/Tile';
import { BackIcon, NextPageIcon, RahlIcon, SearchIcon } from '../../icons/icons';

const LEGEND = [
  { s: 0, label: 'جديدة' },
  { s: 2, label: 'تثبت' },
  { s: 4, label: 'راسخة' },
  { s: 5, label: 'متقنة' },
] as const;

interface Props {
  juz: number;
  list: number[];
  quran: Quran;
  order: number[];
  next?: number;
  onGo: (juz: number) => void;
}

/** One arch, up close: every page is a star with its number, and a finger walks to the arch beside it. */
export function Juz({ juz, list, quran, order, next, onGo }: Props) {
  const today = useToday();
  const navigate = useNavigate();
  const tiles = useJuzTiles(juz, order);
  const stage = useStage(236);
  const { wide, width } = stage;
  const still = useReducedMotion();
  const room = useRef<HTMLDivElement>(null);
  useTop('wall');

  const first = tiles.find((t) => t.state && t.state.nextDue <= today) ?? tiles.find((t) => t.page === next) ?? tiles[0];
  const [chosen, setPicked] = useState<number | null>(null);
  const picked = chosen !== null && tiles.some((t) => t.page === chosen) ? chosen : first.page;
  const held = tiles.filter((t) => t.state).length;
  const surahs = [...new Map(juzPages(juz).flatMap((p) => surahsOnPage(quran, p).map((s) => [s.id, { name: s.name, page: p }] as const))).values()];
  const names = surahs.map((s) => s.name);
  const at = list.indexOf(juz);

  // the arches run from right to left, so pulling to the right brings the next one
  const x = useMotionValue(0);
  const drag = useDragControls();
  const pulled = useRef(false);
  const going = useRef(false);
  const go = (step: 1 | -1) => {
    const to = list[at + step];
    if (!to || going.current) return;
    buzz();
    if (still) return onGo(to);
    going.current = true;
    animate(x, step * (width + 20), {
      duration: 0.13,
      ease: 'easeIn',
      onComplete: () => {
        going.current = false;
        x.set(-step * (width + 20));
        onGo(to);
        animate(x, 0, spring(520));
      },
    });
  };
  useEffect(() => () => x.stop(), [x]);

  const pick = (page: number) => {
    if (pulled.current) return;
    buzz(6);
    setPicked(page);
    play(room.current?.querySelectorAll('.arch__tile')[tiles.findIndex((t) => t.page === page)], [{ transform: 'scale(.8) rotate(-22deg)' }, { transform: 'none' }], 520, BOUNCE);
  };

  const title = (
    <div className="juz__title">
      <button className="icon-btn" disabled={at === 0} onClick={() => go(-1)} aria-label={at > 0 ? juzName(list[at - 1]) : 'لا قوس قبله'}>
        <BackIcon size={22} />
      </button>
      <h1>{juzName(juz)}</h1>
      <button className="icon-btn" disabled={at === 29} onClick={() => go(1)} aria-label={at < 29 ? juzName(list[at + 1]) : 'لا قوس بعده'}>
        <NextPageIcon size={22} />
      </button>
    </div>
  );
  const sub = (
    <p aria-live="polite">
      {names.length > 3 ? `من ${names[0]} إلى ${names.at(-1)}` : names.join('، ')}. {held === tiles.length ? 'اكتمل القوس.' : `محفوظ ${ar(held)} من ${ar(tiles.length)}.`}
    </p>
  );
  const legend = (
    <ul className="legend" aria-label="دليل الألوان">
      {LEGEND.map((l) => (
        <li key={l.label}>
          <Star colour={`s${l.s}`} size={20} />
          {l.label}
        </li>
      ))}
      <li>
        <i className="legend__due" />
        حان وقتها
      </li>
    </ul>
  );

  return (
    <div className="juz">
      <Scene
        ref={room}
        stage={stage}
        tiles={tiles}
        numbers
        today={today}
        period={wide ? undefined : 'duha'}
        orb={false}
        current={next}
        picked={picked}
        onPage={pick}
        label={`صفحات ${juzName(juz)}`}
        words={
          !wide && (
            <>
              {title}
              {sub}
            </>
          )
        }
        moved={{
          style: { x },
          drag: 'x',
          dragListener: false,
          dragControls: drag,
          dragDirectionLock: true,
          dragConstraints: { left: 0, right: 0 },
          dragElastic: { left: at === 29 ? 0.5 : 1, right: at === 29 ? 0.12 : 1 },
          dragMomentum: false,
          onPointerDown: (e) => {
            pulled.current = false;
            if (e.pointerType === 'touch') drag.start(e);
          },
          onDragStart: () => {
            pulled.current = true;
          },
          onDragEnd: (_, { offset, velocity }) => {
            if (at < 29 && velocity.x > -120 && (offset.x > 70 || velocity.x > 420)) go(1);
            else if (at > 0 && velocity.x < 120 && (offset.x < -70 || velocity.x < -420)) go(-1);
          },
        }}
        corners={
          !wide && (
            <>
              <button className="icon-btn scene__corner scene__corner--start" onClick={() => navigate('/riwaq', { replace: true })} aria-label="العودة إلى الرِّواق">
                <BackIcon size={23} />
              </button>
              <Link className="icon-btn scene__corner scene__corner--end" to="/mushaf" aria-label="ابحث عن سورة">
                <SearchIcon size={23} />
              </Link>
            </>
          )
        }
      >
        {wide && (
          <>
            <button className="btn btn--text juz__back" onClick={() => navigate('/riwaq', { replace: true })}>
              <BackIcon size={20} /> الرِّواق
            </button>
            {title}
            {sub}
          </>
        )}
        {wide && legend}
        <PageFacts key={picked} page={picked} quran={quran} />
        {!wide && legend}
        <section className="juz__surahs">
          <h2>سور هذا الجزء</h2>
          <div>
            {surahs.map((s) => (
              <Link key={s.name} className="chip" to={`/page/${s.page}`}>
                {s.name}
              </Link>
            ))}
          </div>
        </section>
      </Scene>
    </div>
  );
}

function PageFacts({ page, quran }: { page: number; quran: Quran }) {
  const st = useStore((s) => s.pages[page]);
  const unmark = useStore((s) => s.unmark);
  const today = useToday();
  const [confirm, setConfirm] = useState(false);
  const star = useRef<SVGSVGElement>(null);
  useEffect(() => {
    play(star.current, [{ transform: 'rotate(-90deg) scale(.6)' }, { transform: 'none' }], 560, BOUNCE);
  }, []);
  const due = st ? daysBetween(today, st.nextDue) : 0;

  return (
    <section className="card facts-card" aria-live="polite">
      <div className="facts-card__head">
        <Star ref={star} colour={st ? `s${st.strength}` : 'tile-empty'} size={48} />
        <div>
          <h2>
            الصفحة {ar(page)}، {surahsOnPage(quran, page).map((s) => s.name).join('، ')}
          </h2>
          <p>
            {st
              ? `حُفظت ${ago(daysBetween(st.memorizedAt, today))}. ثباتها ${ar(st.strength)} من ٥، ومراجعتها ${due <= 0 ? 'اليوم' : due === 1 ? 'غدًا' : `بعد ${daysObj(due)}`}.`
              : 'لم تحفظها بعد.'}
          </p>
        </div>
      </div>
      <div className="facts-card__go">
        <Link className="btn btn--quiet" to={`/page/${page}`}>
          <RahlIcon size={21} /> {st ? 'افتحها' : 'اقرأها'}
        </Link>
        <Link className="btn btn--primary" to={`/page/${page}?mode=${st ? 'review' : 'new'}`}>
          {st ? 'راجعها الآن' : 'احفظها'}
        </Link>
      </div>
      {st && !confirm && (
        <button className="facts-card__undo" onClick={() => setConfirm(true)}>
          ألغِ تسجيل الحفظ
        </button>
      )}
      {st && confirm && (
        <div className="facts-card__sure" role="alert">
          <p>ستعود الصفحة غير محفوظة ويُحذف سجل مراجعتها.</p>
          <button className="btn btn--danger" onClick={() => unmark(page)}>
            نعم، أزِل النجمة
          </button>
          <button className="btn btn--text is-soft" onClick={() => setConfirm(false)}>
            إلغاء
          </button>
        </div>
      )}
    </section>
  );
}

const ago = (n: number) => (n <= 0 ? 'اليوم' : n === 1 ? 'أمس' : `قبل ${daysObj(n)}`);
