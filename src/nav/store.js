/* What ScaleLab remembers about you. It all lives in localStorage as strings under the `scalelab.` prefix, so
   one sync code (and, one day, a server) can carry it: see site/Progress.jsx. A page is stored as "section" or
   "section/lesson"; the lists are newest first and merge by union. */
import { SECTIONS } from './routes.js';

const BOOKMARKS = 'scalelab.bookmarks';
const RECENT = 'scalelab.recent';
export const RECENT_MAX = 12;
export const CHANGED = 'sl:store';

export const pageKey = (ep, item) => (item ? `${ep}/${item}` : ep);
export const parseKey = (key) => {
  const i = key.indexOf('/');
  return i < 0 ? { ep: key, item: null } : { ep: key.slice(0, i), item: key.slice(i + 1) };
};

const read = (k) => {
  try {
    const v = JSON.parse(localStorage.getItem(k) || '[]');
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string' && Object.hasOwn(SECTIONS, parseKey(x).ep)) : [];
  } catch { return []; }
};
const write = (k, v) => {
  try { localStorage.setItem(k, JSON.stringify(v)); window.dispatchEvent(new Event(CHANGED)); } catch { /* storage unavailable */ }
};

export const bookmarks = () => read(BOOKMARKS);
export const recent = () => read(RECENT);

export function toggleBookmark(key) {
  const list = bookmarks();
  const on = !list.includes(key);
  write(BOOKMARKS, on ? [key, ...list] : list.filter((x) => x !== key));
  return on;
}
export const visit = (key) => write(RECENT, [key, ...recent().filter((x) => x !== key)].slice(0, RECENT_MAX));
export const clearRecent = () => write(RECENT, []);

/* ---------- completion ---------- */
/* Sections record what you finished in their own lists. These are their key shapes. */
export const isDoneKey = (k) => /^scalelab\.(.+\.done|learn\..+|sql\.(quiz|challenges))$/.test(k);

export function doneCounts() {
  const out = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || !isDoneKey(k)) continue;
      try {
        const v = JSON.parse(localStorage.getItem(k));
        if (Array.isArray(v)) out.push([k, v.length]);
      } catch { /* not a list */ }
    }
  } catch { /* storage unavailable */ }
  return out;
}

/* One key was written without the prefix, so backup and reset missed it. */
export function migrateStorage() {
  try {
    const old = localStorage.getItem('gc-done');
    if (old === null) return;
    const now = 'scalelab.gitcicd.done';
    const merged = new Set([...JSON.parse(localStorage.getItem(now) || '[]'), ...JSON.parse(old)]);
    localStorage.setItem(now, JSON.stringify([...merged]));
    localStorage.removeItem('gc-done');
  } catch { /* leave the old value where it is */ }
}
