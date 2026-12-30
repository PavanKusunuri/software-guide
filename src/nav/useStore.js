import { useEffect, useState } from 'react';
import { SECTIONS, readRoute } from './routes.js';
import { CHANGED, bookmarks, recent, parseKey } from './store.js';

/* Bookmarks and recently viewed pages, kept current across the app and other tabs. */
export function useSaved() {
  const [state, setState] = useState(() => ({ bookmarks: bookmarks(), recent: recent() }));
  useEffect(() => {
    const sync = () => setState({ bookmarks: bookmarks(), recent: recent() });
    sync();
    window.addEventListener(CHANGED, sync);
    window.addEventListener('storage', sync);
    return () => { window.removeEventListener(CHANGED, sync); window.removeEventListener('storage', sync); };
  }, []);
  return state;
}

/* The lesson in the address bar, which can change with or without a route change. */
export function useUrlItem(ep) {
  const [item, setItem] = useState(() => readRoute().item);
  useEffect(() => {
    const sync = () => setItem(readRoute().item);
    sync();
    /* replaceItem() announces sl:url; App announces sl:route after a normal navigation. */
    const events = ['sl:url', 'sl:route', 'popstate'];
    events.forEach((e) => window.addEventListener(e, sync));
    return () => events.forEach((e) => window.removeEventListener(e, sync));
  }, [ep]);
  return item;
}

/* Turns stored page keys into something to show. Lesson titles are downloaded only when there is a list to show. */
export function usePageLabels(wanted) {
  const [meta, setMeta] = useState(null);
  useEffect(() => {
    if (!wanted) return undefined;
    let live = true;
    import('virtual:site-meta').then((m) => { if (live) setMeta(m.META); }).catch(() => { /* section names will do */ });
    return () => { live = false; };
  }, [wanted]);
  return (key) => {
    const { ep, item } = parseKey(key);
    const s = SECTIONS[ep];
    const lesson = item ? meta?.[`${ep}:${item}`]?.[0] : null;
    return { ep, item, icon: s.icon, title: lesson || s.name, where: lesson ? s.short : '' };
  };
}
