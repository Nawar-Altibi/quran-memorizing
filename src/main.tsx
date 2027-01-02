import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/aref-ruqaa/arabic-400.css';
import '@fontsource/aref-ruqaa/arabic-700.css';
import '@fontsource/amiri-quran/arabic-400.css';
import '@fontsource-variable/readex-pro/index.css';
import './app/tokens.css';
import './app/global.css';
import { App } from './app/App';
import { receive } from './lib/moved';

receive();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
