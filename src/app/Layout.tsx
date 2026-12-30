import { useRef } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { BeadsIcon, MihrabIcon, PalmIcon, RahlIcon, RiwaqIcon } from '../icons/icons';
import { Sky, type SkySize } from '../components/Sky';
import { buzz, useWide } from '../lib/hooks';
import { useSwipe } from '../lib/swipe';
import { STORY_TABS, storyTab } from '../features/stories/Stories';
import './layout.css';

export const TABS = [
  { to: '/', label: 'اليوم', Icon: MihrabIcon },
  { to: '/mushaf', label: 'المصحف', Icon: RahlIcon },
  { to: '/riwaq', label: 'الرِّواق', Icon: RiwaqIcon },
  { to: '/stories', label: 'الحكايات', Icon: PalmIcon },
  { to: '/progress', label: 'تقدّمي', Icon: BeadsIcon },
];

const SKY: Record<string, SkySize> = { '/': 'today', '/riwaq': 'riwaq', '/progress': 'sun', '/settings': 'head sky--low' };

/** Every screen a finger can turn to, side by side: the stories have parts of their own. */
const STOPS = TABS.flatMap(({ to }) => (to === '/stories' ? STORY_TABS.map(([part]) => `${to}?tab=${part}`) : [to]));

export function Layout() {
  const { pathname, search } = useLocation();
  const go = useNavigate();
  const wide = useWide();
  const main = useRef<HTMLElement>(null);
  const stop = STOPS.indexOf(pathname === '/stories' ? `${pathname}?tab=${storyTab(new URLSearchParams(search))}` : pathname);
  useSwipe(main, { at: stop, of: STOPS.length, on: !wide, go: (n) => { buzz(6); go(STOPS[n], { replace: pathname === '/stories' && STOPS[n].startsWith(pathname) }); } });
  // the settings live behind «تقدّمي»
  const here = pathname === '/settings' ? '/progress' : pathname;
  const at = TABS.findIndex((t) => t.to === here);
  const before = useRef(at);
  // the new screen comes in from the side its tab is on
  const side = Math.sign(at - before.current);
  before.current = at;

  return (
    <div className="shell">
      <Sky size={SKY[pathname] ?? 'head'} birds={pathname === '/'} />
      <nav className="nav" aria-label="الأقسام">
        <div className="nav__brand display" aria-hidden="true">
          وِرد
        </div>
        {TABS.map(({ to, label, Icon }) => {
          const on = to === here;
          return (
            <Link key={to} to={to} className={`nav__item ${on ? 'active' : ''}`} aria-current={on ? 'page' : undefined} onClick={() => buzz(6)}>
              {on && (
                <motion.svg layoutId="niche" className="nav__niche" viewBox="0 0 52 58" transition={{ type: 'spring', stiffness: 430, damping: 36 }}>
                  <path d="M0 58V34A35.200 35.200 0 0 1 26 0 35.200 35.200 0 0 1 52 34V58z" className="nav__niche-wall" />
                  <path d="M4 58V34.600A31 31 0 0 1 26 5 31 31 0 0 1 48 34.600V58z" className="nav__niche-line" />
                </motion.svg>
              )}
              <span className="nav__icon">
                <Icon size={24} />
              </span>
              <span className="nav__label">{label}</span>
            </Link>
          );
        })}
      </nav>
      <main className="shell__main" ref={main}>
        <motion.div key={pathname} initial={{ opacity: 0, x: side * -14 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}>
          <Outlet />
        </motion.div>
      </main>
    </div>
  );
}
