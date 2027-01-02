import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { Recitation } from '../../lib/audio';
import { ar, RECITERS } from '../../lib/quran';
import { spring } from '../../lib/motion';
import { useStore } from '../../store/store';
import { Sheet } from '../../components/Sheet';
import { CheckIcon, EarIcon, NextAyahIcon, PauseIcon, PlayIcon, PrevAyahIcon, RepeatIcon } from '../../icons/icons';
import { Voice } from './Voice';

const REPEATS = [1, 3, 5, 10];

/** The gold button: it is the only gold on the screen, so the ear finds it first. */
export function PlayButton({ rec, label, disabled, small }: { rec: Recitation; label: string; disabled?: boolean; small?: boolean }) {
  return (
    <button className={`play ${small ? 'play--small' : ''}`} onClick={rec.toggle} disabled={disabled} aria-label={rec.playing ? 'إيقاف مؤقت' : label}>
      {rec.playing ? <PauseIcon size={26} /> : <PlayIcon size={26} />}
      {rec.loading && <span className="player__spin" />}
    </button>
  );
}

/** Repeat, the ayah before, play, the ayah after, and who is heard. */
export function Player({ rec, count, label, disabled }: { rec: Recitation; count: number; label: string; disabled?: boolean }) {
  const at = rec.index;
  return (
    <div className="player">
      <Repeats />
      <div className="player__mid">
        <button className="icon-btn" disabled={at === null || at === 0} onClick={() => at !== null && rec.playFrom(at - 1)} aria-label="الآية السابقة">
          <PrevAyahIcon size={24} />
        </button>
        <PlayButton rec={rec} label={label} disabled={disabled} />
        <button className="icon-btn" disabled={at === null || at >= count - 1} onClick={() => at !== null && rec.playFrom(at + 1)} aria-label="الآية التالية">
          <NextAyahIcon size={24} />
        </button>
      </div>
      <ReciterChip onOpen={rec.stop} />
    </div>
  );
}

export function Repeats() {
  const repeat = useStore((s) => s.settings.repeat);
  const update = useStore((s) => s.updateSettings);
  return (
    <label className="chip player__repeat">
      <RepeatIcon size={18} />
      <span className="sr-only">عدد تكرار كل آية</span>
      <select value={repeat} onChange={(e) => update({ repeat: Number(e.target.value) })}>
        {REPEATS.map((r) => (
          <option key={r} value={r}>
            ×{ar(r)}
          </option>
        ))}
      </select>
    </label>
  );
}

const reciterOf = (id: string) => RECITERS.find((r) => r.id === id) ?? RECITERS[0];

function ReciterChip({ onOpen }: { onOpen: () => void }) {
  const reciter = useStore((s) => s.settings.reciter);
  const [open, setOpen] = useState(false);
  const { name } = reciterOf(reciter);
  return (
    <>
      <button
        className="chip player__who"
        aria-haspopup="dialog"
        aria-label={`القارئ: ${name}`}
        onClick={() => {
          onOpen();
          setOpen(true);
        }}
      >
        <span>{name.split('،')[0]}</span>
      </button>
      <AnimatePresence>{open && <ReciterSheet onClose={() => setOpen(false)} />}</AnimatePresence>
    </>
  );
}

/** All the reciters, each with how they read. */
export function ReciterSheet({ onClose }: { onClose: () => void }) {
  const reciter = useStore((s) => s.settings.reciter);
  const update = useStore((s) => s.updateSettings);
  return (
    <Sheet label="من تسمع؟" onClose={onClose} className="sheet--reciters">
      <h2 className="sheet__title">من تسمع؟</h2>
      <div className="rows reciters" role="radiogroup" aria-label="القارئ">
        {RECITERS.map((r) => {
          const on = r.id === reciter;
          return (
            <div key={r.id}>
              <button role="radio" aria-checked={on} className={on ? 'is-on' : ''} onClick={() => update({ reciter: r.id })}>
                <motion.span className="reciters__dot" initial={false} animate={{ scale: on ? [0.8, 1] : 1 }} transition={spring(460, true)}>
                  {on ? <Voice on={false} /> : <EarIcon size={21} />}
                </motion.span>
                <span className="reciters__who">
                  <strong>{r.name}</strong>
                  <small>{r.note}</small>
                </span>
                {on && <CheckIcon size={22} />}
              </button>
            </div>
          );
        })}
      </div>
    </Sheet>
  );
}
