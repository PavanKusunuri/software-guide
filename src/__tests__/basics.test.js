/* The beginner layer: Start Here lessons, "In plain words" introductions and the tappable glossary. */
import { describe, it, expect } from 'vitest';
import { INDEX } from 'virtual:site-index';
import { BASICS, BASICS_BY_ID, GROUPS } from '../basics/index.js';
import { TOC } from '../basics/toc.js';
import { PLAIN } from '../basics/plain/index.js';
import { TERMS, findTerms } from '../basics/glossary.js';
import { DEEP } from '../basics/deep/index.js';
import { litLines } from '../basics/Deep.jsx';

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

describe('the in-depth part of each lesson', () => {
  it('exists for every lesson and for nothing else', () => {
    expect(Object.keys(DEEP).sort()).toEqual(BASICS.map((l) => l.id).sort());
  });

  it.each(Object.entries(DEEP))('%s has depth: sections, mistakes, interview answers and a working extra quiz', (_, d) => {
    expect(d.watch.length).toBeGreaterThan(0);
    expect(d.more.length).toBeGreaterThan(0);
    expect(d.mistakes.length).toBeGreaterThanOrEqual(3);
    expect(d.asked.length).toBeGreaterThanOrEqual(3);
    d.checks.forEach((q) => expect(q.options[q.answer]).toBeTruthy());
    d.more.filter((s) => s.table).forEach(({ table }) => table.rows.forEach((r) => expect(r.length, r[0]).toBe(table.head.length)));
  });

  const modes = Object.entries(DEEP).flatMap(([id, d]) => d.watch.flatMap((w) => w.modes.map((m) => [`${id}: ${w.title} (${m.id})`, m])));

  /* The player silently skips an id it does not know, and a wrong line number lights up the wrong code. */
  it.each(modes)('%s only points at things and code lines that exist', (_, { scene, code }) => {
    const ids = new Set([...scene.nodes.map((n) => n.id), ...(scene.zones || []).map((z, k) => z.id || `z${k}`)]);
    expect(ids.size).toBe(scene.nodes.length + (scene.zones || []).length);
    const lines = code?.src.split('\n');
    scene.steps.forEach((step) => {
      const used = [...(step.go || []).flatMap(([from, to]) => [from, to]), ...Object.keys(step.set || {}), ...(step.show || []), ...(step.hide || [])];
      used.forEach((ref) => expect(ids.has(ref), `${ref} in "${step.say}"`).toBe(true));
      // The player shows captions as plain text, so backticks would appear literally.
      expect(step.say).not.toContain('`');
      if (step.hl) expect(code, step.say).toBeTruthy();
      litLines(step.hl).forEach((n) => expect(lines?.[n - 1]?.trim(), `line ${n} in "${step.say}"`).toBeTruthy());
    });
  });
});
