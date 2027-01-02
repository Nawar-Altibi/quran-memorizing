import { useRef } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { BeadsIcon, MihrabIcon, PalmIcon, RahlIcon, RiwaqIcon, TuneIcon } from '../icons/icons';
import { buzz, useRail } from '../lib/hooks';
import { OUT_CURVE, spring } from '../lib/motion';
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
const SETTINGS = { to: '/settings', label: 'الإعدادات', Icon: TuneIcon };

/** Every screen a finger can turn to, side by side: the stories have parts of their own. */
const STOPS = TABS.flatMap(({ to }) => (to === '/stories' ? STORY_TABS.map(([part]) => `${to}?tab=${part}`) : [to]));

export function Layout() {
  const { pathname, search } = useLocation();
  const go = useNavigate();
  const rail = useRail();
  const main = useRef<HTMLElement>(null);
  const stop = STOPS.indexOf(pathname === '/stories' ? `${pathname}?tab=${storyTab(new URLSearchParams(search))}` : pathname);
  useSwipe(main, { at: stop, of: STOPS.length, on: !rail, go: (n) => { buzz(6); go(STOPS[n], { replace: pathname === '/stories' && STOPS[n].startsWith(pathname) }); } });
  // on a phone the settings live behind «تقدّمي»; the rail has room for them at its foot
  const items = rail ? [...TABS, SETTINGS] : TABS;
  const here = pathname === '/settings' && !rail ? '/progress' : pathname;
  const at = items.findIndex((t) => t.to === here);
  const before = useRef(at);
  // the new screen comes in from the side its tab is on
  const side = Math.sign(at - before.current);
  before.current = at;

  return (
    <div className="shell">
      <main className="shell__main" ref={main}>
        <motion.div key={pathname} initial={{ opacity: 0, x: rail ? 0 : side * -14 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.22, ease: OUT_CURVE }}>
          <Outlet />
        </motion.div>
      </main>
      <nav className="nav" aria-label="الأقسام">
        <div className="nav__brand" aria-hidden="true">
          وِرد
        </div>
        {items.map(({ to, label, Icon }) => {
          const on = to === here;
          return (
            <Link key={to} to={to} className={`nav__item ${on ? 'is-on' : ''} ${to === '/settings' ? 'nav__item--foot' : ''}`} aria-current={on ? 'page' : undefined} onClick={() => buzz(6)}>
              {on && <Niche />}
              <span className="nav__icon">
                <Icon size={25} />
              </span>
              <span className="nav__label">{label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

/** The lit niche that walks between the tabs. */
function Niche() {
  return (
    <motion.svg layoutId="niche" className="nav__niche" viewBox="0 0 58 62" transition={spring(520)} aria-hidden="true">
      <path d="M4 62V27C4 12 16 5 29 0C42 5 54 12 54 27V62Z" className="nav__niche-wall" />
      <path d="M8.500 62V28C8.500 15.500 18.500 9.500 29 5C39.500 9.500 49.500 15.500 49.500 28V62" className="nav__niche-line" />
    </motion.svg>
  );
}
