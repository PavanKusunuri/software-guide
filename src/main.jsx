import { createRoot } from 'react-dom/client';
import { inject } from '@vercel/analytics';
import App from './App.jsx';
import './styles.css';

createRoot(document.getElementById('root')).render(<App />);

/* Privacy-friendly page-view analytics (no cookies). Only active in production builds and ignores Do Not Track. */
if (import.meta.env.PROD && navigator.doNotTrack !== '1') {
  try { inject({ mode: 'production' }); } catch { /* analytics must never break the app */ }
}

/* Offline support. */
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => { /* ignore */ }); });
}
