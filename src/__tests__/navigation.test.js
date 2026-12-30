import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import { GROUPS, SECTIONS, hrefFor } from '../nav/routes.js';
import { LABS, FEATURED, TOPICS } from '../labs/data.js';
import { JOURNEYS } from '../components/journeys.js';
import { PATHS } from '../components/paths.js';
import { LESSONS } from '../playbook/content/index.js';

const listed = GROUPS.flatMap((g) => g.columns.flatMap((c) => c.items));

describe('menu', () => {
  it('lists every section exactly once', () => {
    expect([...listed].sort()).toEqual(Object.keys(SECTIONS).sort());
  });

  it('only links to Atlas pages that exist', () => {
    GROUPS.flatMap((g) => g.columns.flatMap((c) => c.links || [])).forEach((l) => expect(existsSync(`public${l.href}`), l.href).toBe(true));
  });

  it('has a real page behind every group hub', () => {
    GROUPS.filter((g) => g.hub).forEach((g) => expect(SECTIONS[g.hub], g.id).toBeTruthy());
  });
});

describe('labs and learning journeys', () => {
  it('has no duplicate or unreachable lab', () => {
    expect(new Set(LABS.map((l) => l.id)).size).toBe(LABS.length);
    expect(FEATURED.every(Boolean)).toBe(true);
    LABS.forEach((l) => {
      expect(TOPICS, l.id).toContain(l.topic);
      if (l.href) expect(existsSync(`public${l.href}index.html`), l.id).toBe(true);
      else expect(SECTIONS[l.ep], l.id).toBeTruthy();
    });
  });

  it('names lessons that exist', () => {
    const ids = new Set(LESSONS.map((l) => l.id));
    LABS.filter((l) => l.ep === 'playbook').forEach((l) => expect(ids, l.id).toContain(l.item));
    JOURNEYS.flatMap((j) => j.topics).filter(([, ep, item]) => ep === 'playbook' && item).forEach(([label, , item]) => expect(ids, label).toContain(item));
  });

  it('every topic filter shows at least one lab', () => {
    TOPICS.forEach((t) => expect(LABS.some((l) => l.topic === t), t).toBe(true));
  });

  it('journeys point at real sections and guided paths', () => {
    JOURNEYS.forEach((j) => {
      j.topics.forEach(([label, ep, item]) => { expect(SECTIONS[ep], label).toBeTruthy(); expect(hrefFor(ep, item)).not.toBe('/'); });
      j.paths.forEach((id) => expect(PATHS.find((p) => p.id === id), id).toBeTruthy());
    });
  });
});
