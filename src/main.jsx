import './stylesheets.js';
import { createRoot } from 'react-dom/client';
import { inject } from '@vercel/analytics';
import App from './App.jsx';
import { PAGES, preloadPage } from './pages.jsx';
import { readRoute } from './nav/routes.js';
import { migrateStorage } from './nav/store.js';
import { startMetrics } from './analytics.js';

migrateStorage();

/* The HTML already shows this page's content, so keep it on screen until the section's code is here. */
const mount = () => createRoot(document.getElementById('root')).render(<App />);
Promise.resolve(PAGES[readRoute().ep]?.preload()).then(mount, mount);

/* Privacy-friendly page-view analytics (no cookies). Only active in production builds and ignores Do Not Track. */
if (import.meta.env.PROD && navigator.doNotTrack !== '1' && !navigator.globalPrivacyControl) {
  try { inject({ mode: 'production' }); } catch { /* analytics must never break the app */ }
}

startMetrics();

/* Offline support. */
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => { /* ignore */ }); });
}

/* Installed as an app: fetch the remaining sections one by one in the background, so every lesson works offline.
   In a normal browser tab only the sections you open are downloaded. */
if (import.meta.env.PROD && matchMedia('(display-mode: standalone)').matches && !navigator.connection?.saveData) {
  window.addEventListener('load', () => setTimeout(async () => {
    try { await navigator.serviceWorker?.ready; } catch { return; }
    for (const ep of Object.keys(PAGES)) await preloadPage(ep);
    import('./nav/SearchPalette.jsx').catch(() => { /* ignore */ });
  }, 5000));
}
