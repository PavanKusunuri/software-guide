import { describe, it, expect } from 'vitest';
import { PROBLEMS, PROBLEM_GROUPS } from '../problems/content.js';
import { PROBLEMS as LLD, GROUPS as LLD_GROUPS } from '../lld/content.js';
import { INDEX } from 'virtual:site-index';
import { SECTIONS } from '../nav/routes.js';
import { PALETTE } from '../practice/canvasData.js';
import { getBank } from '../practice/bank.js';

const KEYS = new Set(INDEX.map((i) => i.key));
const dead = (links) => links.filter(([ep, id]) => !SECTIONS[ep] || (id && !KEYS.has(`${ep}:${id}`))).map((l) => l.join(':'));
const quizOk = (q) => q.options.length === 4 && new Set(q.options).size === 4 && q.answer >= 0 && q.answer < 4 && Boolean(q.why);

describe('design problems', () => {
  it('have unique ids', () => expect(new Set(PROBLEMS.map((p) => p.id)).size).toBe(PROBLEMS.length));
  it.each(PROBLEMS.map((p) => [p.id, p]))('%s is complete and its links lead somewhere', (id, p) => {
    expect(PROBLEM_GROUPS.map((g) => g.id)).toContain(p.cat);
    const nodes = p.arch.tiers.flatMap((t) => t.nodes.map((n) => n[0]));
    expect(new Set(nodes).size).toBe(nodes.length);
    const used = p.arch.paths.flatMap((x) => x.steps.flatMap((s) => s.nodes));
    expect(used.filter((n) => !nodes.includes(n))).toEqual([]);
    expect([...p.canvas.needs.map((n) => n[0]), ...p.canvas.good].filter((c) => !PALETTE[c])).toEqual([]);
    expect(p.canvas.needs.map((n) => n[0]).filter((c) => p.canvas.good.includes(c))).toEqual([]);
    expect(dead(p.related)).toEqual([]);
    expect(quizOk(p.quiz)).toBe(true);
    for (const d of p.deep) expect(d.body.length > 0 || d.options?.length > 0).toBe(true);
    expect(getBank().mcq.filter((q) => q.ep === 'problems' && q.id === id).length).toBeGreaterThanOrEqual(3);
  });
});

/* Runs every machine-coding solution against its own tests, the same way runner.js does in the browser. */
const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor;
describe('machine-coding problems', () => {
  it.each(LLD.map((p) => [p.id, p]))('%s passes its own tests', async (id, p) => {
    const failed = []; let n = 0;
    const check = (name, ok) => { n += 1; if (!ok) failed.push(name); };
    await new AsyncFunction('log', 'check', 'sleep', `${p.solution}\n${p.tests}`)(() => {}, check, (ms) => new Promise((r) => setTimeout(r, ms)));
    expect(failed).toEqual([]);
    expect(n).toBeGreaterThan(2);
    expect(LLD_GROUPS.map((g) => g.id)).toContain(p.cat);
    expect(dead(p.related || [])).toEqual([]);
    expect(dead((p.patterns || []).map(([k, l]) => ['patterns', k, l]))).toEqual([]);
    expect(quizOk(p.quiz)).toBe(true);
    expect(getBank().mcq.filter((q) => q.ep === 'lld' && q.id === id).length).toBeGreaterThanOrEqual(3);
  }, 10000);
});
