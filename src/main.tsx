import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/plus-jakarta-sans';
import '@fontsource-variable/bricolage-grotesque';
import './styles/index.css';
import { App } from './app/App';
import { registerSW } from 'virtual:pwa-register';
import { useStore } from './store/store';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

if (import.meta.env.PROD) registerSW({ immediate: true });

// Test hook used by the Playwright smoke tests and screenshot script (never needed by users).
if (import.meta.env.DEV || new URLSearchParams(location.search).has('e2e')) {
  (window as unknown as { __sprig?: typeof useStore }).__sprig = useStore;
}
