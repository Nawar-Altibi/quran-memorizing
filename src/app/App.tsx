import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { useStore } from '../store/store';
import { useThemeEffect } from '../lib/hooks';
import { Layout } from './Layout';
import { Today } from '../features/today/Today';
import { Mushaf } from '../features/memorize/Mushaf';
import { PageView } from '../features/memorize/PageView';
import { Mosaic } from '../features/mosaic/Mosaic';
import { Stories } from '../features/stories/Stories';
import { Progress } from '../features/progress/Progress';
import { Onboarding } from '../features/onboarding/Onboarding';

export function App() {
  useThemeEffect();
  const onboarded = useStore((s) => s.settings.onboarded);
  return (
    <MotionConfig reducedMotion="user">
      <HashRouter>
        {onboarded ? (
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<Today />} />
              <Route path="mushaf" element={<Mushaf />} />
              <Route path="mosaic" element={<Mosaic />} />
              <Route path="stories" element={<Stories />} />
              <Route path="progress" element={<Progress />} />
            </Route>
            <Route path="page/:n" element={<PageView />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        ) : (
          <Onboarding />
        )}
      </HashRouter>
    </MotionConfig>
  );
}
