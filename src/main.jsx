import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';

// After a new deploy, an old tab may ask for files that are gone. Reload once to get the new ones.
window.addEventListener('vite:preloadError', () => {
  try {
    if (Date.now() - Number(sessionStorage.getItem('scalelab.reload') || 0) < 60000) return;
    sessionStorage.setItem('scalelab.reload', String(Date.now()));
    location.reload();
  } catch { /* ignore */ }
});

createRoot(document.getElementById('root')).render(<App />);
