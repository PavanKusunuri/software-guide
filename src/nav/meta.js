/* Page metadata shared by the browser (live updates) and the build-time prerender script. */
import { SECTIONS, hrefFor } from './routes.js';

export const SITE_NAME = 'ScaleLab';
export const HOME_TITLE = 'ScaleLab: learn engineering by breaking things | interactive labs';
export const HOME_DESC = 'Interactive simulations, real-world case studies and engineering challenges for developers: frontend, backend, system design and interview preparation.';

const clip = (s, n = 160) => (s.length > n ? `${s.slice(0, n - 1).replace(/\s+\S*$/, '')}…` : s);

/* Search engines cut long titles, so drop the parts that matter least first. */
const lessonTitle = (title, section) => [`${title} · ${section} · ${SITE_NAME}`, `${title} · ${section}`, `${title} · ${SITE_NAME}`].find((t) => t.length <= 70) || title;

/* A one-line subtitle says too little on its own in a search result: say where the lesson is from. */
const describe = (sub, sec) => {
  if (!sub) return sec.blurb;
  if (sub.length >= 70) return sub;
  return `${/[.?!]$/.test(sub) ? sub : `${sub}.`} From ${sec.name} on ${SITE_NAME}.`;
};

/* `lessons` maps "section:lesson" to [title, subtitle, isFirst]; without it a lesson page gets its section's title.
   `path` is the canonical address: a section's first lesson is a copy of the section page, so it points there. */
export function pageMeta(ep, item, lessons) {
  if (!ep || ep === 'home') return { title: HOME_TITLE, description: HOME_DESC, path: '/', heading: SITE_NAME, kind: 'home' };
  const sec = SECTIONS[ep];
  if (!sec) return { title: HOME_TITLE, description: HOME_DESC, path: '/', heading: SITE_NAME, kind: 'home' };
  const [title, sub, isFirst] = (item && lessons?.[`${ep}:${item}`]) || [];
  if (title) return { title: lessonTitle(title, ep.startsWith('dev-') ? sec.name : sec.short), description: clip(describe(sub, sec)), path: hrefFor(ep, isFirst ? null : item), heading: title, kind: 'item', section: sec.name };
  return { title: `${sec.name} · ${SITE_NAME}`, description: clip(sec.blurb), path: hrefFor(ep), heading: sec.name, kind: 'section', section: sec.name };
}

/* Browser-only: apply metadata to <head>. Lesson titles load on demand. */
let latest = 0;
export async function applyMeta(ep, item) {
  latest += 1;
  const mine = latest;
  if (!item) { write(pageMeta(ep)); return; }
  let lessons;
  try { ({ META: lessons } = await import('virtual:site-meta')); } catch { /* offline: use the section's title */ }
  if (mine === latest) write(pageMeta(ep, item, lessons));
}

function write(m) {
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
