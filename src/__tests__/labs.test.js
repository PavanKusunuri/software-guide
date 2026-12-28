/* The labs in src/labs make claims next to them. These tests hold the simulators to those claims. */
import { describe, it, expect } from 'vitest';
import * as CS from '../labs/csLogic.js';
import * as D from '../labs/designLogic.js';
import * as O from '../labs/lldLogic.js';
import { storyChecks } from '../lessons/storyChecks.js';
import { PROBLEM_LABS } from '../labs/design.jsx';
import { LLD_LABS } from '../labs/lld.jsx';
import { JAVA } from '../labs/JavaCode.jsx';
import { WIDGETS } from '../lessons/widgets.jsx';
import { DEFS } from '../lessons/defs.js';
import { BY_ID } from '../lld/content.js';
import { PROBLEMS } from '../problems/content.js';
import { rng } from '../playbook/ui.jsx';

describe('labs are attached to pages that exist', () => {
  it('design problems, machine coding, Java files and lesson widgets', () => {
    const problems = new Set(PROBLEMS.map((p) => p.id));
    Object.keys(PROBLEM_LABS).forEach((id) => expect(problems.has(id), id).toBe(true));
    Object.keys(LLD_LABS).forEach((id) => expect(BY_ID[id], id).toBeTruthy());
    Object.entries(JAVA).forEach(([id, [, src]]) => { expect(LLD_LABS[id] || PROBLEM_LABS[id], id).toBeTruthy(); expect(src).toMatch(/class /); });
    Object.values(DEFS).flatMap((d) => d.lessons).filter((l) => l.widget).forEach((l) => expect(WIDGETS[l.widget], l.id).toBeTruthy());
  });
});

describe('core CS labs', () => {
  it('unprotected counters lose updates, a mutex or atomic never does', () => {
    expect(CS.raceMany('none', 500, rng(1))).toBeGreaterThan(0);
    expect(CS.raceMany('mutex', 500, rng(1))).toBe(0);
    expect(CS.raceMany('atomic', 500, rng(1))).toBe(0);
  });
  it('FIFO page replacement can fault more with more memory, LRU and OPT cannot', () => {
    const refs = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5];
    const faults = (n, algo) => CS.paging(refs, n, algo).faults;
    expect([faults(3, 'fifo'), faults(4, 'fifo')]).toEqual([9, 10]);
    ['lru', 'opt'].forEach((a) => expect(faults(4, a)).toBeLessThanOrEqual(faults(3, a)));
  });
});

describe('design-problem labs', () => {
  it('operational transformation always converges, applying changes as they are does not', () => {
    const r = rng(7); let naive = 0;
    for (let k = 0; k < 2000; k += 1) {
      const base = 'hello world'.slice(0, Math.floor(r() * 12));
      const edit = () => { let d = base; return Array.from({ length: Math.floor(r() * 6) }, () => { const op = r() < 0.5 || !d.length ? { t: 'i', p: Math.floor(r() * (d.length + 1)), c: 'xyz'[Math.floor(r() * 3)] } : { t: 'd', p: Math.floor(r() * d.length) }; d = D.apply(d, op); return op; }); };
      const A = edit(); const B = edit(); const [a2, b2] = D.transformLists(A, B);
      expect(D.applyAll(D.applyAll(base, A), b2)).toBe(D.applyAll(D.applyAll(base, B), a2));
      if (D.applyAll(D.applyAll(base, A), B) !== D.applyAll(D.applyAll(base, B), A)) naive += 1;
    }
    expect(naive).toBeGreaterThan(500);
  });
  it('trie lookups return the same suggestions as a full scan', () => {
    const words = [['news', 5], ['new york', 9], ['netflix', 7], ['ne', 1], ['nepal', 9], ['nest', 3], ['zoo', 2]];
    const trie = D.buildTrie(words);
    ['', 'n', 'ne', 'new', 'zoo', 'x'].forEach((p) => expect(D.lookup(trie, p).top).toEqual(D.scan(words, p)));
  });
  it('inserting at the start re-uploads everything with fixed chunks, a little with content-defined chunks', () => {
    const r = rng(3); const text = Array.from({ length: 1500 }, () => 'abcdefghij klmnop'[Math.floor(r() * 17)]).join(''); const next = `!${text}`;
    const up = (cut) => D.upload(cut(text), cut(next)).bytes;
    expect(up(D.chunkFixed)).toBeGreaterThan(1400);
    expect(up(D.chunkByContent)).toBeLessThan(200);
    expect(D.chunkByContent(next).join('')).toBe(next);
  });
  it('a polite crawler never overloads a site', () => {
    let s = D.crawlNew(); for (let i = 0; i < 60; i += 1) s = D.crawlStep(s, { workers: 16, polite: true, dedupe: true, cap: 100 });
    expect(s.down).toEqual({}); expect(s.wasted).toBe(0);
  });
  it('an urgent queue keeps login codes fast, an idempotency key removes duplicates', () => {
    const run = (split, lost, dedupe) => { const r = rng(5); let s = D.enqueue(D.enqueue(D.notifyNew(), 'promo', 300, split), 'otp', 1, split); for (let i = 0; i < 150; i += 1) s = D.notifyStep(s, { rate: 10, down: false, lost, dedupe }, r); return s; };
    expect(run(false, 0, true).otpWait[0]).toBeGreaterThan(25);
    expect(run(true, 0, true).otpWait[0]).toBe(1);
    expect(run(true, 0.3, false).dupes).toBeGreaterThan(20);
    expect(run(true, 0.3, true).dupes).toBe(0);
  });
});

describe('object-oriented design labs', () => {
  it('Splitwise: parts add up, and settling needs at most people - 1 payments', () => {
    expect(Object.values(O.splitEqual(10000, ['a', 'b', 'c']))).toEqual([3334, 3333, 3333]);
    const net = { a: 500, b: -200, c: -400, d: 100 }; const ts = O.simplify(net);
    expect(ts.length).toBeLessThanOrEqual(3);
    ts.forEach((t) => { net[t.from] += t.v; net[t.to] -= t.v; }); expect(Object.values(net).every((v) => v === 0)).toBe(true);
  });
  it('vending machine finds change where a greedy choice gets stuck', () => {
    expect(O.change(60, { 50: 1, 20: 3 })).toEqual([20, 20, 20]);
    expect(O.change(25, { 50: 1, 20: 2, 10: 1, 5: 0 })).toBe(null);
  });
  it('the elevator serves every stop', () => {
    let e = O.pickUp(O.goTo(O.goTo(O.elevatorNew(0), 5), 8), 4, -1); const seen = [];
    for (let i = 0; i < 60; i += 1) { e = O.stepElevator(e); if (e.open === 2) seen.push(e.floor); }
    expect(seen).toEqual([5, 8, 4]);
  });
});

it('story checks notice a story without numbers that only says "we"', () => {
  const fails = (st) => storyChecks(st).filter((c) => !c.ok).map((c) => c.t);
  expect(fails({ s: 'We had a problem.', t: 'Fix it.', a: 'We fixed our code and we shipped it to all of us in the end.', r: 'It went well.' })).toEqual(expect.arrayContaining(['“I” more often than “we”', 'The result has a number']));
  expect(fails({ r: 'Errors fell by half.', a: 'I did it' })).not.toContain('The result has a number');
});
