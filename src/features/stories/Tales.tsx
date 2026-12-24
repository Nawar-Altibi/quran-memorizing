import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence } from 'motion/react';
import { useStore } from '../../store/store';
import { ar, pagesObj } from '../../lib/quran';
import { nextTale, openTales, TALES, type Tale } from '../../content/tales';
import { LockIcon, RahlIcon } from '../../icons/icons';
import { StoryViewer, type Story } from './StoryViewer';
import { TaleCard } from './TaleCard';
import { TaleCover } from './TaleCover';
import { TaleScene } from './TaleScene';

/** True accounts of people and the Quran. One more opens as the riwaq grows. */
export function Tales({ focus }: { focus: string | null }) {
  const held = useStore((s) => Object.keys(s.pages).length);
  const read = useStore((s) => s.readTales);
  const [open, setOpen] = useState<Tale | null>(() => TALES.find((t) => t.id === focus && t.unlock <= held) ?? null);
  const opened = TALES.filter((t) => t.unlock <= held).length;

  // read now if one is waiting; otherwise the one ahead
  const front = openTales(held).find((t) => !read.includes(t.id)) ?? nextTale(held);

  return (
    <>
      {front && <TaleCard tale={front} held={held} onOpen={() => setOpen(front)} className="tale-card--front" />}
      <p className="stories__intro muted">
        فُتح لك {ar(opened)} من {ar(TALES.length)}، وكلما حفظت أكثر انفتح المزيد.
      </p>
      <ul className="tales">
        {TALES.map((t) => {
          const locked = t.unlock > held;
          const isRead = read.includes(t.id);
          return (
            <li key={t.id}>
              <button className="tale" disabled={locked} onClick={() => setOpen(t)}>
                <span className="tale__cover">
                  <TaleCover tale={t} locked={locked} />
                  {locked && (
                    <span className="tale__lock">
                      <LockIcon size={22} />
                    </span>
                  )}
                </span>
                <span className="tale__title display">{t.title}</span>
                <span className={`tale__state ${!locked && !isRead ? 'is-new' : ''}`}>
                  {locked ? `بعد ${pagesObj(t.unlock - held)}` : isRead ? 'قرأتها' : 'جديدة'}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <TaleReader tale={open} onClose={() => setOpen(null)} />
    </>
  );
}

const noop = () => {};

export function TaleReader({ tale, onClose }: { tale: Tale | null; onClose: () => void }) {
  return createPortal(<AnimatePresence>{tale && <Reader key={tale.id} tale={tale} onClose={onClose} />}</AnimatePresence>, document.body);
}

function Reader({ tale, onClose }: { tale: Tale; onClose: () => void }) {
  const markRead = useStore((s) => s.markTaleRead);
  const beats = useMemo<Story[]>(() => {
    const base = { ring: tale.title, tone: 'lapis' as const, icon: <RahlIcon size={20} /> };
    return [
      {
        ...base,
        id: `${tale.id}-0`,
        body: (
          <>
            <p className="story__title">{tale.title}</p>
            <p className="story__text">{tale.hook}</p>
          </>
        ),
      },
      ...tale.beats.map((b, i) => ({
        ...base,
        id: `${tale.id}-${i + 1}`,
        body: <p className="story__beat">{b}</p>,
      })),
      {
        ...base,
        id: `${tale.id}-end`,
        body: (
          <>
            <p className="story__you">وأنت؟</p>
            <p className="story__text">{tale.forYou}</p>
            <p className="story__ref">{tale.source}</p>
          </>
        ),
        action: { label: 'تمّت الحكاية', onClick: noop },
      },
    ];
  }, [tale]);

  return (
    <StoryViewer
      stories={beats}
      start={0}
      auto={false}
      backdrop={(p) => <TaleScene tale={tale} p={p} />}
      onSeen={(id) => id.endsWith('-end') && markRead(tale.id)}
      onClose={onClose}
    />
  );
}
