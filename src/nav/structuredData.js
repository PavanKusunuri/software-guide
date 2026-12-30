/* JSON-LD for the build-time pages: what the page is, and where it sits in the site. */
import { SECTIONS, groupOf, hrefFor } from './routes.js';
import { SITE_NAME } from './meta.js';

/* Sections that are not lessons. */
const PAGE_TYPES = { about: 'AboutPage', progress: 'WebPage', labs: 'CollectionPage', casestudies: 'CollectionPage', devstack: 'CollectionPage' };
const CONTEXT = 'https://schema.org';

/* `trail` is [[name, path], ...] from the home page down. Addresses must be absolute, so none without a base. */
export const breadcrumbs = (trail, base) => ({
  '@context': CONTEXT, '@type': 'BreadcrumbList',
  itemListElement: trail.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: base + path })),
});

/* `m` is pageMeta()'s result for the page. */
export function structuredData(m, ep, base = '') {
  const site = { '@type': 'WebSite', name: SITE_NAME, ...(base ? { url: `${base}/` } : {}) };
  if (m.kind === 'home') return [{ '@context': CONTEXT, ...site, description: m.description }];

  const type = (m.kind === 'section' && PAGE_TYPES[ep]) || 'LearningResource';
  const page = {
    '@context': CONTEXT, '@type': type, name: m.heading, description: m.description, inLanguage: 'en', isPartOf: site,
    ...(type === 'LearningResource' ? { learningResourceType: m.kind === 'item' ? 'Lesson' : 'Study guide' } : {}),
    ...(base ? { url: base + m.path } : {}),
  };
  if (!base) return [page];

  const group = groupOf(ep);
  const trail = [['Home', '/']];
  if (group?.hub && group.hub !== ep) trail.push([group.label, hrefFor(group.hub)]);
  if (m.path !== hrefFor(ep)) trail.push([SECTIONS[ep].name, hrefFor(ep)], [m.heading, m.path]);
  else trail.push([SECTIONS[ep].name, m.path]);
  return [page, breadcrumbs(trail, base)];
}
