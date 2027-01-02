import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useDragControls } from 'motion/react';
import { CloseIcon } from '../../icons/icons';
import { Sky } from '../../components/Sky';
import { isNight } from '../../lib/hooks';
import { OUT_CURVE } from '../../lib/motion';
import { toneOf, type Period } from '../../lib/sky';
import './stories.css';

export interface Story {
  id: string;
  ring: string; // label under the ring
  icon: ReactNode;
  tone: 'glaze' | 'lapis' | 'saffron' | 'rose';
  body: ReactNode;
  action?: { label: string; onClick: () => void };
}

const DURATION = 7000;

/** Each of the day's stories is told under its own sky, all of them deep enough for white words. */
const HOUR: Record<Story['tone'], Period> = { glaze: 'isha', lapis: 'fajr', saffron: 'maghrib', rose: 'maghrib' };

export function StoryBar({ stories, seen, onSeen }: { stories: Story[]; seen: string[]; onSeen: (id: string) => void }) {
  const [open, setOpen] = useState<number | null>(null);
  const [from, setFrom] = useState('50% 50%');
  return (
    <>
      <div className="ring-bar" role="list" aria-label="قصص اليوم">
        {stories.map((s, i) => (
          <button
            key={s.id}
            role="listitem"
            className={`ring ${seen.includes(s.id) ? 'is-seen' : ''}`}
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              setFrom(`${Math.round(((r.left + r.width / 2) / innerWidth) * 100)}% ${Math.round(((r.top + r.height / 2) / innerHeight) * 100)}%`);
              setOpen(i);
            }}
          >
            <span className="ring__circle">{s.icon}</span>
            <span className="ring__label">{s.ring}</span>
          </button>
        ))}
      </div>
      {createPortal(
        <AnimatePresence>
          {open !== null && (
            <StoryViewer stories={stories} start={open} from={from} onSeen={onSeen} onClose={() => setOpen(null)} />
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  );
}

export function StoryViewer({
  stories,
  start,
  auto = true,
  backdrop,
  from = '50% 50%',
  onSeen,
  onClose,
}: {
  stories: Story[];
  start: number;
  /** advance on a timer; off for tales, which are read at the reader's pace */
  auto?: boolean;
  /** full-bleed scene behind the text, given how far through we are (0 to 1) */
  backdrop?: (progress: number) => ReactNode;
  /** the point it opens out of */
  from?: string;
  onSeen: (id: string) => void;
  onClose: () => void;
}) {
  const [i, setI] = useState(start);
  const [paused, setPaused] = useState(false);
  const story = stories[i];
  const root = useRef<HTMLDivElement>(null);
  const pull = useDragControls();
  const way = useRef(1); // the words come in from the side they are read from

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    root.current?.focus({ preventScroll: true });
    return () => before?.focus?.({ preventScroll: true });
  }, []);

  const next = useCallback(() => {
    way.current = 1;
    if (i + 1 < stories.length) setI(i + 1);
    else onClose();
  }, [i, stories.length, onClose]);
  const prev = useCallback(() => {
    way.current = -1;
    setI(Math.max(0, i - 1));
  }, [i]);

  useEffect(() => {
    onSeen(story.id);
  }, [story.id, onSeen]);

  useEffect(() => {
    if (paused || !auto) return;
    const t = setTimeout(next, DURATION);
    return () => clearTimeout(t);
  }, [i, paused, auto, next]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') next(); // RTL: left is forward
      if (e.key === 'ArrowRight') prev();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [next, prev, onClose]);

  return (
    <motion.div
      ref={root}
      tabIndex={-1}
      className={`story ${backdrop ? 'story--tale' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label={story.ring}
      style={{ transformOrigin: from }}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1, pointerEvents: 'auto' }}
      exit={{ opacity: 0, scale: 0.96, pointerEvents: 'none', transition: { duration: 0.16 } }}
      transition={{ duration: 0.28, ease: OUT_CURVE }}
      drag="y"
      dragListener={false}
      dragControls={pull}
      dragDirectionLock
      dragConstraints={{ top: 0, bottom: 0 }}
      dragElastic={{ top: 0, bottom: 0.7 }}
      onPointerDown={(e) => e.pointerType === 'touch' && pull.start(e)}
      onDragEnd={(_, { offset, velocity }) => (offset.y > 120 || velocity.y > 600) && onClose()}
    >
      {backdrop ? backdrop(stories.length > 1 ? i / (stories.length - 1) : 1) : <Sky tone={toneOf(HOUR[story.tone], isNight())} orb={false} crest={false} className="story__sky" />}
      <div className="story__bars">
        {stories.map((s, k) => (
          <span key={s.id} className="story__bar">
            <span
              className={`story__fill ${k < i || (!auto && k === i) ? 'is-done' : ''} ${auto && k === i ? 'is-now' : ''}`}
              style={k === i ? { animationDuration: `${DURATION}ms`, animationPlayState: paused ? 'paused' : 'running' } : undefined}
            />
          </span>
        ))}
      </div>
      <header className="story__head">
        <span className="story__ring">{story.ring}</span>
        <button className="icon-btn" onClick={onClose} aria-label="إغلاق">
          <CloseIcon size={24} />
        </button>
      </header>

      {/* tap zones: right half = previous, left half = next (RTL).
          A tap must not leave focus on a zone, or the next arrow key rings half the screen. */}
      <div
        className="story__stage"
        onMouseDown={(e) => e.preventDefault()}
        onPointerDown={() => setPaused(true)}
        onPointerUp={() => setPaused(false)}
        onPointerLeave={() => setPaused(false)}
      >
        <button className="story__zone story__zone--prev" onClick={prev} aria-label="السابقة" />
        <button className="story__zone story__zone--next" onClick={next} aria-label="التالية" />
        <motion.div
          key={story.id}
          className="story__body"
          aria-live="polite"
          initial={{ opacity: 0, x: way.current * -18 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.36, ease: OUT_CURVE }}
        >
          {story.body}
        </motion.div>
        {!auto && i === 0 && <p className="story__tap">انقر على يسار الشاشة لتكمل</p>}
      </div>

      {story.action && (
        <footer className="story__foot">
          <button
            className="btn story__cta"
            onClick={() => {
              onClose();
              story.action!.onClick();
            }}
          >
            {story.action.label}
          </button>
        </footer>
      )}
    </motion.div>
  );
}
