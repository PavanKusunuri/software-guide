import { useState } from 'react';

export default function ThemeToggle() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || 'dark');
  const next = theme === 'light' ? 'dark' : 'light';
  const toggle = () => {
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch { /* private mode */ }
    setTheme(next);
  };
  return (
    <button className="theme-toggle" onClick={toggle}>
      {next === 'light' ? '☀️ Light mode' : '🌙 Dark mode'}
    </button>
  );
}
