import { describe, expect, it } from 'vitest';
import { INDEX } from 'virtual:site-index';
import { FS_LESSONS, FS_CATS } from '../fullstack/content.js';
import { FS_DEMOS } from '../fullstack/demos.jsx';
import { buildQuery, IMPLS, UNIT_TESTS, runTest, catches, UI_CHANGES, uiVerdict, REFUND_TESTS, coverage, NEEDS, rankHosts } from '../fullstack/logic.js';

const pages = new Set(INDEX.map((i) => i.key));

describe('full-stack lessons', () => {
  it('ids are unique and numbered in order', () => {
    expect(new Set(FS_LESSONS.map((l) => l.id)).size).toBe(FS_LESSONS.length);
    expect(FS_LESSONS.map((l) => l.n)).toEqual(FS_LESSONS.map((_, i) => i + 1));
  });

  it.each(FS_LESSONS.map((l) => [l.id, l]))('%s is complete, and its links lead to real lessons', (id, l) => {
    expect(FS_CATS.some((c) => c.id === l.cat)).toBe(true);
    expect(FS_DEMOS[id]).toBeTruthy();
    expect(pages.has(`fullstack:${id}`)).toBe(true);
    for (const f of ['icon', 'title', 'tagline', 'problem', 'real']) expect(l[f]).toBeTruthy();
    for (const f of ['tryIt', 'idea', 'terms', 'steps', 'use', 'watch', 'related']) expect(l[f].length).toBeGreaterThan(0);
    expect(l.code.src).toBeTruthy();
    const q = l.quiz;
    expect(q.options[q.answer]).toBeTruthy();
    expect(q.why).toBeTruthy();
    expect(q.notes).toHaveLength(q.options.length);
    q.notes.forEach((n, i) => expect(Boolean(n)).toBe(i !== q.answer));
    l.related.forEach(([ep, item]) => expect(pages.has(`${ep}:${item}`), `${ep}:${item}`).toBe(true));
  });
});

/* The lessons make claims about their simulators. These hold the simulators to them. */
describe('ORM query builder', () => {
  const base = { where: 'all', cols: 'all', sort: false, limit: 0, author: false };
  it('sends values as parameters, never inside the SQL', () => {
    const q = buildQuery({ ...base, where: 'popular', sort: true, limit: 2 });
    expect(q.params).toEqual([true, 100, 2]);
    expect(q.sql[0]).not.toMatch(/100|true/);
    expect(q.result.map((r) => r.views)).toEqual([310, 120]);
  });
  it('loads authors with one extra query, however many posts there are', () => {
    expect(buildQuery(base).sql).toHaveLength(1);
    expect(buildQuery({ ...base, author: true }).sql).toHaveLength(2);
  });
});

describe('unit-testing lab', () => {
  const pick = (...ids) => UNIT_TESTS.filter((t) => ids.includes(t.id));
  const impl = (id) => IMPLS.find((i) => i.id === id);
  it('correct code passes every test, and every bug is caught by the full suite', () => {
    expect(UNIT_TESTS.every((t) => runTest(t, impl('good')).pass)).toBe(true);
    IMPLS.filter((i) => i.id !== 'good').forEach((i) => expect(catches(i, UNIT_TESTS), i.id).toBe(true));
  });
  it('only the boundary test exposes the off-by-one bug', () => {
    expect(UNIT_TESTS.filter((t) => catches(impl('edge'), [t])).map((t) => t.id)).toEqual(['boundary']);
  });
  it('three tests are enough for all four bugs', () => {
    IMPLS.filter((i) => i.id !== 'good').forEach((i) => expect(catches(i, pick('boundary', 'cents', 'invalid')), i.id).toBe(true));
  });
});

describe('component-testing lab', () => {
  const count = (sel, v) => UI_CHANGES.filter((c) => uiVerdict(c, sel) === v).length;
  it('role + name misses no bug, class and test id miss two', () => {
    expect(['css', 'testid', 'role'].map((s) => count(s, 'missed'))).toEqual([2, 2, 0]);
    expect(['css', 'testid', 'role'].map((s) => count(s, 'alarm'))).toEqual([1, 0, 1]);
  });
});

describe('coverage lab', () => {
  const [recent, , old] = REFUND_TESTS;
  it('one test gives 100% line coverage and still misses the bug', () => {
    expect(coverage([recent], true, true)).toMatchObject({ line: 100, branch: 50, failed: 0 });
    expect(coverage([recent, old], true, true).failed).toBe(1);
  });
  it('removing the assertions changes no coverage number and catches nothing', () => {
    expect(coverage(REFUND_TESTS, false, true)).toMatchObject({ line: 100, branch: 100, failed: 0 });
  });
  it('correct code never fails', () => expect(coverage(REFUND_TESTS, true, false).failed).toBe(0));
});

describe('hosting picker', () => {
  const best = (...needs) => rankHosts(needs)[0].id;
  it('matches the advice in the lesson', () => {
    expect(best()).toBe('static');
    expect(best('server')).toBe('paas');
    expect(best('server', 'spiky')).toBe('functions');
    expect(best('server', 'custom', 'long')).toBe('containers');
  });
  it('only your own server survives “full control of the OS”', () => {
    expect(rankHosts(['os']).filter((h) => !h.blocked).map((h) => h.id)).toEqual(['vm']);
  });
  it('always leaves at least one option', () => {
    for (let m = 0; m < 2 ** NEEDS.length; m += 1) expect(rankHosts(NEEDS.filter((_, i) => m & (1 << i)).map((n) => n.id))[0].blocked).toBe(false);
  });
});
