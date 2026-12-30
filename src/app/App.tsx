import { useEffect, useLayoutEffect } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { useStore } from '../store/store';
import { useThemeEffect } from '../lib/hooks';
import { startCloud } from '../lib/account';
import { Layout } from './Layout';
import { Today } from '../features/today/Today';
import { Mushaf } from '../features/memorize/Mushaf';
import { PageView } from '../features/memorize/PageView';
import { Done } from '../features/memorize/Done';
import { Riwaq } from '../features/riwaq/Riwaq';
import { Stories } from '../features/stories/Stories';
import { Progress } from '../features/progress/Progress';
import { Settings } from '../features/progress/Settings';
import { Onboarding } from '../features/onboarding/Onboarding';
import { Privacy } from '../features/account/Privacy';
import { Tour } from '../features/tour/Tour';

export function App() {
  useThemeEffect();
  useEffect(startCloud, []);
  const onboarded = useStore((s) => s.settings.onboarded);
  return (
    <MotionConfig reducedMotion="user">
      <HashRouter>
        <ScrollToTop />
        {onboarded ? (
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<Today />} />
              <Route path="mushaf" element={<Mushaf />} />
              <Route path="riwaq" element={<Riwaq />} />
              <Route path="stories" element={<Stories />} />
              <Route path="progress" element={<Progress />} />
              <Route path="settings" element={<Settings />} />
            </Route>
            <Route path="page/:n" element={<PageView />} />
            <Route path="done/:n?" element={<Done />} />
            <Route path="privacy" element={<Privacy />} />
            <Route path="tour" element={<Tour />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        ) : (
          <Routes>
            <Route path="privacy" element={<Privacy />} />
            <Route path="tour" element={<Tour />} />
            <Route path="*" element={<Onboarding />} />
          </Routes>
        )}
      </HashRouter>
    </MotionConfig>
  );
}

/** Every screen opens at its top; query changes (sheets, tabs) keep the place. */
function ScrollToTop() {
  const { pathname } = useLocation();
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}
