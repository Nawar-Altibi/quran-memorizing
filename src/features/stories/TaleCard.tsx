import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { pagesObj } from '../../lib/quran';
import type { Tale } from '../../content/tales';
import { LockIcon, NextPageIcon } from '../../icons/icons';
import { TaleScene } from './TaleScene';
import './tale-card.css';

/** A tale with its place drawn large: the one to read now, or the one waiting ahead. */
export function TaleCard({ tale, held, to, onOpen, className = '' }: { tale: Tale; held: number; to?: string; onOpen?: () => void; className?: string }) {
  const left = tale.unlock - held;
  const open = left <= 0;
  const body: ReactNode = (
    <>
      <span className="tale-card__pic">
        <TaleScene tale={tale} p={open ? 0.42 : 0.1} />
      </span>
      <span className="tale-card__text">
        <strong className="display">{tale.title}</strong>
        <span className="muted">{tale.hook}</span>
        <span className="tale-card__go">
          {open ? 'اقرأها الآن' : `تُفتح بعد ${pagesObj(left)}`}
          {open ? <NextPageIcon size={18} /> : <LockIcon size={18} />}
        </span>
      </span>
    </>
  );
  const cls = `tale-card card ${open ? 'is-open' : 'is-locked'} ${className}`;
  if (to) return <Link to={to} className={cls}>{body}</Link>;
  if (onOpen && open) return <button onClick={onOpen} className={cls}>{body}</button>;
  return <div className={cls}>{body}</div>;
}
