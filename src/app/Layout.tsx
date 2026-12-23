import { NavLink, Outlet } from 'react-router-dom';
import { motion } from 'motion/react';
import { BeadsIcon, MihrabIcon, PalmIcon, RahlIcon, RiwaqIcon } from '../icons/icons';
import './layout.css';

const TABS = [
  { to: '/', label: 'اليوم', Icon: MihrabIcon },
  { to: '/mushaf', label: 'المصحف', Icon: RahlIcon },
  { to: '/riwaq', label: 'الرِّواق', Icon: RiwaqIcon },
  { to: '/stories', label: 'الحكايات', Icon: PalmIcon },
  { to: '/progress', label: 'تقدّمي', Icon: BeadsIcon },
];

export function Layout() {
  return (
    <div className="shell">
      <nav className="nav" aria-label="الأقسام">
        <div className="nav__brand display" aria-hidden="true">
          وِرد
        </div>
        {TABS.map(({ to, label, Icon }) => (
          <NavLink key={to} to={to} end={to === '/'} className="nav__item">
            {({ isActive }) => (
              <>
                <span className="nav__icon">
                  {isActive && <motion.span layoutId="nav-glow" className="nav__glow" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                  <Icon size={24} />
                </span>
                <span className="nav__label">{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>
      <main className="shell__main">
        <Outlet />
      </main>
    </div>
  );
}
