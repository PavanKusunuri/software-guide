/* Previous / next / all lessons as real <a href> links, under every section that has lessons. The sections' own
   menus are buttons, so without this a crawler (or "open in new tab") has no way from one lesson to another.
   Rendered in the browser by App and at build time by scripts/prerender.mjs. */
import { useEffect, useState } from 'react';
import { useNav } from './NavContext.jsx';
import { SECTIONS, hrefFor, readRoute } from './routes.js';

/* A section's lessons from `virtual:site-meta`, in order. `href` matches the canonical address: the first lesson
   is the section page itself. */
export function lessonsOfSection(ep, meta) {
  const prefix = `${ep}:`;
  return Object.entries(meta || {})
    .filter(([key]) => key.startsWith(prefix))
    .map(([key, [title, , isFirst]]) => {
      const item = key.slice(prefix.length);
      return { item, title, href: hrefFor(ep, isFirst ? null : item) };
    });
}

export default function LessonLinks({ ep, meta: given }) {
  const { go } = useNav();
  const [loaded, setLoaded] = useState(null);
  const [, setUrlChanges] = useState(0);
  const meta = given || loaded;

  useEffect(() => {
    if (given) return undefined;
    let live = true;
    import('virtual:site-meta').then((m) => { if (live) setLoaded(() => m.META); }, () => { /* offline: no links */ });
    return () => { live = false; };
  }, [given]);

  /* Sections switch lesson by rewriting the address themselves; follow it. */
  useEffect(() => {
    const sync = () => setUrlChanges((n) => n + 1);
    window.addEventListener('sl:url', sync);
    return () => window.removeEventListener('sl:url', sync);
  }, []);

  const list = lessonsOfSection(ep, meta);
  if (list.length < 2) return null;

  const here = readRoute();
  const at = Math.max(0, list.findIndex((l) => here.ep === ep && l.item === here.item));
  const prev = list[at - 1];
  const next = list[at + 1];

  const open = (l) => (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    window.scrollTo(0, 0);
    go(ep, l.item);
  };
  const link = (l, props) => <a href={l.href} onClick={open(l)} {...props}>{props?.children || l.title}</a>;

  return (
    <nav className="llinks" aria-label={`Lessons in ${SECTIONS[ep].name}`}>
      <div className="llinks-step">
        {prev ? link(prev, { rel: 'prev', children: <><small>← Previous</small>{prev.title}</> }) : <span />}
        {next ? link(next, { rel: 'next', className: 'llinks-next', children: <><small>Next →</small>{next.title}</> }) : <span />}
      </div>
      <details className="llinks-all">
        <summary>All {list.length} lessons in {SECTIONS[ep].name}</summary>
        <ul>
          {list.map((l, i) => <li key={l.item}>{link(l, i === at ? { 'aria-current': 'page' } : {})}</li>)}
        </ul>
      </details>
    </nav>
  );
}
