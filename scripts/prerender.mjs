/* Post-build step: writes one static HTML file per page (title, description, canonical, Open Graph, JSON-LD and a
   crawlable summary with internal links), plus sitemap.xml and robots.txt. The interactive app still hydrates
   client-side; crawlers and link previews get real per-page metadata without running JavaScript. */
import { createServer } from 'vite';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const base = (process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '')).replace(/\/$/, '');

const vite = await createServer({ root, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true } });
let INDEX, SECTIONS, hrefFor, pageMeta, SITE_NAME;
try {
  ({ INDEX } = await vite.ssrLoadModule('/src/nav/searchIndex.js'));
  ({ SECTIONS, hrefFor } = await vite.ssrLoadModule('/src/nav/routes.js'));
  ({ pageMeta, SITE_NAME } = await vite.ssrLoadModule('/src/nav/meta.js'));
} finally { await vite.close(); }

const template = readFileSync(join(dist, 'index.html'), 'utf8');
const swap = (html, re, val) => (re.test(html) ? html.replace(re, () => val) : html);

function render(ep, item, extraBody = '') {
  const m = pageMeta(ep, item);
  const url = base ? base + m.path : '';
  let h = template;
  h = swap(h, /<title>[\s\S]*?<\/title>/, `<title>${esc(m.title)}</title>`);
  h = swap(h, /<meta name="description"[^>]*>/, `<meta name="description" content="${esc(m.description)}" />`);
  h = swap(h, /<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${esc(m.title)}" />`);
  h = swap(h, /<meta property="og:description"[^>]*>/, `<meta property="og:description" content="${esc(m.description)}" />`);
  const ld = m.kind === 'home'
    ? { '@context': 'https://schema.org', '@type': 'WebSite', name: SITE_NAME, description: m.description, ...(url ? { url: `${url}/`.replace(/\/\/$/, '/') } : {}) }
    : { '@context': 'https://schema.org', '@type': 'LearningResource', name: m.heading, description: m.description, learningResourceType: 'Interview preparation lesson', inLanguage: 'en', isPartOf: { '@type': 'WebSite', name: SITE_NAME }, ...(url ? { url } : {}) };
  const head = [
    url ? `<link rel="canonical" href="${esc(url)}" />` : '',
    url ? `<meta property="og:url" content="${esc(url)}" />` : '',
    `<meta name="twitter:title" content="${esc(m.title)}" />`,
    `<meta name="twitter:description" content="${esc(m.description)}" />`,
    `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`,
  ].filter(Boolean).join('\n    ');
  h = h.replace('<!--prerender-head-->', () => head);
  const body = `<div class="prerender" style="max-width:860px;margin:0 auto;padding:32px 20px;font-family:system-ui,sans-serif;color:#dfe3ff"><p><a href="/" style="color:#9fb0ff">${esc(SITE_NAME)}</a>${m.section && m.kind === 'item' ? ` / <a href="${hrefFor(ep)}" style="color:#9fb0ff">${esc(m.section)}</a>` : ''}</p><h1>${esc(m.heading)}</h1><p>${esc(m.description)}</p>${extraBody}</div>`;
  h = h.replace('<!--prerender-body-->', () => body);
  return { html: h, path: m.path };
}

const write = (path, html) => {
  const file = path === '/' ? join(dist, 'index.html') : join(dist, `${path.replace(/^\//, '')}.html`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
};

const byEp = {};
for (const it of INDEX) if (it.item) (byEp[it.ep] ||= []).push(it);
const list = (arr) => `<ul>${arr.map((i) => `<li><a href="${hrefFor(i.ep, i.item)}" style="color:#9fb0ff">${esc(i.title)}</a>${i.sub ? ` — ${esc(i.sub)}` : ''}</li>`).join('')}</ul>`;

const urls = ['/'];
const home = render('home', null, `<h2>Sections</h2><ul>${Object.values(SECTIONS).map((s) => `<li><a href="${hrefFor(s.id)}" style="color:#9fb0ff">${esc(s.name)}</a> — ${esc(s.blurb)}</li>`).join('')}</ul>`);
write('/', home.html);

for (const s of Object.values(SECTIONS)) {
  const sec = render(s.id, null, byEp[s.id] ? list(byEp[s.id]) : '');
  write(sec.path, sec.html); urls.push(sec.path);
  for (const it of byEp[s.id] || []) {
    const i = byEp[s.id].indexOf(it);
    const near = [byEp[s.id][i - 1], byEp[s.id][i + 1]].filter(Boolean);
    const page = render(s.id, it.item, near.length ? `<h2>Next in ${esc(s.name)}</h2>${list(near)}` : '');
    write(page.path, page.html); urls.push(page.path);
  }
}

if (base) {
  const today = new Date().toISOString().slice(0, 10);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${esc(base + (u === '/' ? '/' : u))}</loc><lastmod>${today}</lastmod></url>`).join('\n')}\n</urlset>\n`;
  writeFileSync(join(dist, 'sitemap.xml'), xml);
}
writeFileSync(join(dist, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /api/\n${base ? `Sitemap: ${base}/sitemap.xml\n` : ''}`);
console.log(`prerender: ${urls.length} pages${base ? ', sitemap.xml written' : ' (no SITE_URL / VERCEL_PROJECT_PRODUCTION_URL, so no sitemap or canonical URLs)'}`);
