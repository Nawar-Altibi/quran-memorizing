import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { CloseIcon } from '../../icons/icons';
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

export function StoryBar({ stories, seen, onSeen }: { stories: Story[]; seen: string[]; onSeen: (id: string) => void }) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <>
      <div className="ring-bar" role="list" aria-label="قصص اليوم">
        {stories.map((s, i) => (
          <button
            key={s.id}
            role="listitem"
            className={`ring ring--${s.tone} ${seen.includes(s.id) ? 'is-seen' : ''}`}
            onClick={() => setOpen(i)}
          >
            <span className="ring__circle">{s.icon}</span>
            <span className="ring__label">{s.ring}</span>
          </button>
        ))}
      </div>
      {createPortal(
        <AnimatePresence>
          {open !== null && (
            <StoryViewer stories={stories} start={open} onSeen={onSeen} onClose={() => setOpen(null)} />
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  );
}

function StoryViewer({
  stories,
  start,
  onSeen,
  onClose,
}: {
  stories: Story[];
  start: number;
  onSeen: (id: string) => void;
  onClose: () => void;
}) {
  const [i, setI] = useState(start);
  const [paused, setPaused] = useState(false);
  const story = stories[i];

  const next = useCallback(() => (i + 1 < stories.length ? setI(i + 1) : onClose()), [i, stories.length, onClose]);
  const prev = useCallback(() => setI(Math.max(0, i - 1)), [i]);

  useEffect(() => {
    onSeen(story.id);
  }, [story.id, onSeen]);

  useEffect(() => {
    if (paused) return;
    const t = setTimeout(next, DURATION);
    return () => clearTimeout(t);
  }, [i, paused, next]);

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
      className={`story story--${story.tone}`}
      role="dialog"
      aria-modal="true"
      aria-label={story.ring}
      initial={{ opacity: 0, scale: 0.94 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.22 }}
    >
      <div className="story__bars">
        {stories.map((s, k) => (
          <span key={s.id} className="story__bar">
            <span
              className={`story__fill ${k < i ? 'is-done' : ''} ${k === i ? 'is-now' : ''}`}
              style={k === i ? { animationDuration: `${DURATION}ms`, animationPlayState: paused ? 'paused' : 'running' } : undefined}
            />
          </span>
        ))}
      </div>
      <header className="story__head">
        <span className="story__icon">{story.icon}</span>
        <span>{story.ring}</span>
        <button className="story__close" onClick={onClose} aria-label="إغلاق">
          <CloseIcon />
        </button>
      </header>

      {/* tap zones: right half = previous, left half = next (RTL) */}
      <div
        className="story__stage"
        onPointerDown={() => setPaused(true)}
        onPointerUp={() => setPaused(false)}
        onPointerLeave={() => setPaused(false)}
      >
        <button className="story__zone story__zone--prev" onClick={prev} aria-label="السابقة" />
        <button className="story__zone story__zone--next" onClick={next} aria-label="التالية" />
        <AnimatePresence mode="wait">
          <motion.div
            key={story.id}
            className="story__body"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            {story.body}
          </motion.div>
        </AnimatePresence>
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
