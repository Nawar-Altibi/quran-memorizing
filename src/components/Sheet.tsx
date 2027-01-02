import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { animate, motion, useDragControls, useIsPresent, useMotionValue, useTransform } from 'motion/react';
import { useMedia } from '../lib/hooks';
import { OUT_CURVE, spring } from '../lib/motion';
import { CloseIcon } from '../icons/icons';

/** Comes up from the bottom on phones and can be pulled back down; a centred panel on wide screens. Wrap in AnimatePresence. */
export function Sheet({ label, onClose, className = '', children }: { label: string; onClose: () => void; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  const wide = useMedia('(min-width: 700px) and (min-height: 560px)');
  const drag = useDragControls();
  const y = useMotionValue(0);
  const veil = useTransform(y, [0, 520], [1, 0.25]);
  // on its way out it must not swallow the next tap, which is already meant for what is under it
  const here = useIsPresent();

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    ref.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return close.current();
      if (e.key !== 'Tab' || !ref.current) return;
      // keep the focus inside the dialog
      const items = ref.current.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input, select, [tabindex="0"]');
      const first = items[0];
      const last = items[items.length - 1];
      const at = document.activeElement;
      if (e.shiftKey && (at === first || at === ref.current)) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && at === last) {
        e.preventDefault();
        first?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      before?.focus?.({ preventScroll: true });
    };
  }, []);

  const last = useRef({ v: 0, t: 0 });
  const away = wide ? { opacity: 0, y: 22, scale: 0.97 } : { y: '102%' };
  const leave = { duration: wide ? 0.16 : 0.24, ease: OUT_CURVE };
  return createPortal(
    <motion.div className="scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: leave }} transition={{ duration: 0.24 }} style={{ pointerEvents: here ? undefined : 'none' }} onClick={onClose}>
      <motion.i className="scrim__veil" style={{ opacity: veil }} />
      <motion.div
        ref={ref}
        tabIndex={-1}
        className={`sheet ${className}`}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        initial={away}
        animate={wide ? { opacity: 1, y: 0, scale: 1 } : { y: 0 }}
        exit={{ ...away, transition: leave }}
        transition={wide ? { duration: 0.34, ease: OUT_CURVE } : spring(480)}
        style={wide ? undefined : { y }}
        drag={wide ? false : 'y'}
        dragListener={false}
        dragControls={drag}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0.04, bottom: 1 }}
        dragMomentum={false}
        onDrag={(_, info) => {
          if (!info.delta.y) return;
          const t = performance.now();
          last.current = { v: (info.delta.y / Math.max(t - last.current.t, 8)) * 1000, t };
        }}
        onDragEnd={(e, info) => {
          // the speed of the last move decides: a finger that rested, or turned back, has changed its mind
          const gone = e.type === 'pointercancel' || performance.now() - last.current.t > 50;
          const v = gone ? 0 : last.current.v;
          if (e.type !== 'pointercancel' && v > -200 && (info.offset.y > 130 || v > 520)) close.current();
          else animate(y, 0, { type: 'spring', duration: 0.4, bounce: 0.12, velocity: v });
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sheet__bar" onPointerDown={(e) => drag.start(e)}>
          <i />
        </div>
        <button className="icon-btn sheet__close" onClick={onClose} aria-label="إغلاق">
          <CloseIcon size={22} />
        </button>
        <div className="sheet__in">{children}</div>
      </motion.div>
    </motion.div>,
    document.body,
  );
}
