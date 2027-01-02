import { Link } from 'react-router-dom';
import { pagesObj } from '../../lib/quran';
import type { Tale } from '../../content/tales';
import { LockIcon, NextPageIcon } from '../../icons/icons';
import { TaleCover } from './TaleCover';
import './tale-card.css';

/** A tale through its window: the one to read now, or the one waiting ahead. */
export function TaleCard({ tale, held, to, onOpen }: { tale: Tale; held: number; to?: string; onOpen?: () => void }) {
  const left = tale.unlock - held;
  const open = left <= 0;
  const body = (
    <>
      <span className="tale-card__pic">
        <TaleCover tale={tale} locked={!open} />
      </span>
      <span className="tale-card__text">
        <strong>{tale.title}</strong>
        <span>{tale.hook}</span>
        <span className="tale-card__go">
          {open ? 'اقرأها الآن' : `تُفتح بعد ${pagesObj(left)}`}
          {open ? <NextPageIcon size={17} /> : <LockIcon size={17} />}
        </span>
      </span>
    </>
  );
  const cls = `tale-card card ${open ? 'is-open' : ''}`;
  if (to) return <Link to={to} className={cls}>{body}</Link>;
  if (onOpen && open) return <button onClick={onOpen} className={cls}>{body}</button>;
  return <div className={cls}>{body}</div>;
}
