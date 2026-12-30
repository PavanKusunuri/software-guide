import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { structuredData } from '../nav/structuredData.js';
import { pageMeta } from '../nav/meta.js';
import { SECTIONS } from '../nav/routes.js';

const base = 'https://example.test';
const lessons = { 'playbook:cdn': ['CDN', 'Serve from the edge.'] };
const data = (ep, item) => structuredData(pageMeta(ep, item, lessons), ep, base);
const names = (ld) => ld.itemListElement.map((x) => x.name);

describe('structured data', () => {
  it('describes the home page as the site', () => expect(data('home')).toMatchObject([{ '@type': 'WebSite', url: `${base}/` }]));

  it('marks a lesson as one, with its breadcrumb trail', () => {
    const [page, crumbs] = data('playbook', 'cdn');
    expect(page).toMatchObject({ '@type': 'LearningResource', learningResourceType: 'Lesson', url: `${base}/playbook/cdn` });
    expect(names(crumbs)).toEqual(['Home', 'Scaling Playbook', 'CDN']);
  });

  it('puts the group hub in the trail, once', () => {
    expect(names(data('netflix')[1])).toEqual(['Home', 'Case Studies', 'Netflix']);
    expect(names(data('labs')[1])).toEqual(['Home', 'Engineering Labs']);
  });

  it('does not call utility pages learning material', () => {
    expect(data('about')[0]['@type']).toBe('AboutPage');
    expect(data('progress')[0]['@type']).toBe('WebPage');
    expect(data('progress')[0].learningResourceType).toBeUndefined();
  });
});

describe('hosting rules', () => {
  const vercel = JSON.parse(readFileSync('vercel.json', 'utf8'));

  it('serves the app for every section and only for sections, so a wrong address is a real 404', () => {
    expect(vercel.rewrites).toHaveLength(1);
    const [, list] = vercel.rewrites[0].source.match(/^\/:section\(([^)]+)\)\/:item\*$/);
    expect(list.split('|').sort()).toEqual(Object.keys(SECTIONS).sort());
  });
});
