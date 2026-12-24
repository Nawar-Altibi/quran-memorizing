import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { animate, motion, useDragControls, useIsPresent, useMotionValue, useTransform } from 'motion/react';
import { useMedia } from '../lib/hooks';
import { CloseIcon } from '../icons/icons';

const GLIDE = [0.32, 0.72, 0, 1] as const;

/** Comes up from the bottom on phones and can be pulled back down; a centred panel on wide screens. Wrap in AnimatePresence. */
export function Sheet({ label, onClose, className = '', children }: { label: string; onClose: () => void; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  const wide = useMedia('(min-width: 700px)');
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

  const away = wide ? { opacity: 0, y: 14, scale: 0.98 } : { y: '100%' };
  const leave = { duration: wide ? 0.16 : 0.3, ease: GLIDE };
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
        transition={{ duration: wide ? 0.24 : 0.42, ease: GLIDE }}
        style={wide ? undefined : { y }}
        drag={wide ? false : 'y'}
        dragListener={false}
        dragControls={drag}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0.04, bottom: 1 }}
        dragMomentum={false}
        onDragEnd={(_, info) => {
          if (info.offset.y > 130 || info.velocity.y > 520) close.current();
          else animate(y, 0, { type: 'spring', duration: 0.4, bounce: 0.12, velocity: info.velocity.y });
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sheet__bar" onPointerDown={(e) => drag.start(e)}>
          <i />
        </div>
        <button className="sheet__close" onClick={onClose} aria-label="إغلاق">
          <CloseIcon size={18} />
        </button>
        <div className="sheet__in">{children}</div>
      </motion.div>
    </motion.div>,
    document.body,
  );
}
