import { useState } from 'react';

export default function ThemeToggle() {
  const [theme, setTheme] = useState(() => globalThis.document?.documentElement.dataset.theme || 'dark');
  const next = theme === 'light' ? 'dark' : 'light';
  const toggle = () => {
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch { /* private mode */ }
    setTheme(next);
  };
  return (
    <button type="button" className="nb-iconbtn theme-toggle" onClick={toggle} aria-label={`Switch to ${next} mode`} title={`Switch to ${next} mode`}>
      <span aria-hidden="true">{next === 'light' ? '☀️' : '🌙'}</span>
    </button>
  );
}
