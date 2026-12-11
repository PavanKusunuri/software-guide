/* Page metadata shared by the browser (live updates) and the build-time prerender script. */
import { SECTIONS, hrefFor } from './routes.js';
import { byKey } from './searchIndex.js';

export const SITE_NAME = 'ScaleLab';
export const HOME_TITLE = 'ScaleLab: interview prep for system design, machine coding, CS fundamentals and behavioural rounds';
export const HOME_DESC = 'Interactive lessons, simulators, runnable machine-coding problems, flashcards, mock interviews and a study plan for software-engineering interviews. Everything except DSA.';

const clip = (s, n = 160) => (s.length > n ? `${s.slice(0, n - 1).replace(/\s+\S*$/, '')}…` : s);

export function pageMeta(ep, item) {
  if (!ep || ep === 'home') return { title: HOME_TITLE, description: HOME_DESC, path: '/', heading: SITE_NAME, kind: 'home' };
  const sec = SECTIONS[ep];
  if (!sec) return { title: HOME_TITLE, description: HOME_DESC, path: '/', heading: SITE_NAME, kind: 'home' };
  const it = item ? byKey[`${ep}:${item}`] : null;
  if (it) return { title: `${it.title} · ${sec.short} · ${SITE_NAME}`, description: clip(it.sub || sec.blurb), path: hrefFor(ep, item), heading: it.title, kind: 'item', section: sec.name };
  return { title: `${sec.name} · ${SITE_NAME}`, description: clip(sec.blurb), path: hrefFor(ep), heading: sec.name, kind: 'section', section: sec.name };
}

/* Browser-only: apply metadata to <head>. */
export function applyMeta(ep, item) {
  const m = pageMeta(ep, item);
  document.title = m.title;
  const set = (sel, attr, val, make) => {
    let el = document.head.querySelector(sel);
    if (!el) { el = document.createElement(make.tag); Object.entries(make.attrs).forEach(([k, v]) => el.setAttribute(k, v)); document.head.appendChild(el); }
    el.setAttribute(attr, val);
  };
  const url = `${location.origin}${m.path}`;
  set('meta[name="description"]', 'content', m.description, { tag: 'meta', attrs: { name: 'description' } });
  set('link[rel="canonical"]', 'href', url, { tag: 'link', attrs: { rel: 'canonical' } });
  set('meta[property="og:title"]', 'content', m.title, { tag: 'meta', attrs: { property: 'og:title' } });
  set('meta[property="og:description"]', 'content', m.description, { tag: 'meta', attrs: { property: 'og:description' } });
  set('meta[property="og:url"]', 'content', url, { tag: 'meta', attrs: { property: 'og:url' } });
  set('meta[name="twitter:title"]', 'content', m.title, { tag: 'meta', attrs: { name: 'twitter:title' } });
  set('meta[name="twitter:description"]', 'content', m.description, { tag: 'meta', attrs: { name: 'twitter:description' } });
}
