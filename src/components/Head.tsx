import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { BackIcon } from '../icons/icons';

/** The name of a screen, written in the sky over the roofs. */
export function Head({ title, back, children, end }: { title: string; back?: string; children?: ReactNode; end?: ReactNode }) {
  return (
    <header className="head">
      <div className="head__row">
        {back && (
          <Link to={back} className="sky-btn" aria-label="رجوع">
            <BackIcon size={20} />
          </Link>
        )}
        <h1 className="display">{title}</h1>
        {end}
      </div>
      {children}
    </header>
  );
}
