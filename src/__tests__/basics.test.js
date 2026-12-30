/* The beginner layer: Start Here lessons, "In plain words" introductions and the tappable glossary. */
import { describe, it, expect } from 'vitest';
import { INDEX } from 'virtual:site-index';
import { BASICS, BASICS_BY_ID, GROUPS } from '../basics/index.js';
import { TOC } from '../basics/toc.js';
import { PLAIN } from '../basics/plain/index.js';
import { TERMS, findTerms } from '../basics/glossary.js';

const KEYS = new Set(INDEX.map((i) => i.key));
const AREAS = ['playbook', 'security', 'aws', 'patterns', 'arch', 'cs'];
const entries = Object.entries(PLAIN).flatMap(([area, list]) => Object.entries(list).map(([id, e]) => [`${area}/${id}`, area, id, e]));

describe('plain-words introductions', () => {
  it.each(entries)('%s belongs to a real page, links to real lessons and uses short sentences', (_, area, id, e) => {
    expect(KEYS.has(AREAS.includes(area) ? `${area}:${id}` : `${id}:`)).toBe(true);
    expect(e.p).toBeTruthy();
    expect(e.pre.length).toBeGreaterThan(0);
    e.pre.forEach((pre) => expect(BASICS_BY_ID[pre], pre).toBeTruthy());
    e.p.split(/(?<=[.?!])\s+/).forEach((s) => expect(s.split(/\s+/).length, s).toBeLessThanOrEqual(32));
  });
});

describe('Start Here lessons', () => {
  it('has the same names in the light table of contents', () => {
    expect(TOC).toEqual(BASICS.map(({ id, icon, short }) => ({ id, icon, short })));
  });

  it.each(BASICS.map((l) => [l.id, l]))('%s has a group, a working quiz and live links', (_, l) => {
    expect(GROUPS.map((g) => g.id)).toContain(l.group);
    expect(l.quiz.options[l.quiz.answer]).toBeTruthy();
    l.next.forEach((to) => expect(KEYS.has(`${to.ep}:${to.t || to.p || to.a || ''}`), to.label).toBe(true));
  });
});

describe('glossary', () => {
  it('defines each spelling once and can find it', () => {
    const forms = TERMS.flatMap((t) => t.forms);
    expect(forms.filter((f, i) => forms.indexOf(f) !== i)).toEqual([]);
    TERMS.forEach((t) => expect(findTerms(`a ${t.name} b`).length, t.name).toBeGreaterThan(0));
    TERMS.forEach((t) => t.basics && expect(BASICS_BY_ID[t.basics], t.name).toBeTruthy());
  });
});
