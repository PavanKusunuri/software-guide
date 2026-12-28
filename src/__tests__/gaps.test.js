/* The lessons in content/gaps.js make claims about their simulators. These tests hold the simulators to them. */
import { describe, it, expect } from 'vitest';
import * as M from '../playbook/demos/gapModels.js';
import { GAPS } from '../playbook/content/gaps.js';
import { LESSONS } from '../playbook/content/index.js';
import { DEMOS } from '../playbook/demos/index.js';
import XC from '../practice/extra/playbookC.js';
import * as M2 from '../playbook/demos/gapModels2.js';
import { GAPS2 } from '../playbook/content/gaps2.js';
import XD from '../practice/extra/playbookD.js';

describe('gap lessons', () => {
  it('have a demo, follow-ups, notes and extra questions, and unique ids and numbers', () => {
    expect(new Set(LESSONS.map((l) => l.id)).size).toBe(LESSONS.length);
    expect(new Set(LESSONS.map((l) => l.n)).size).toBe(LESSONS.length);
    for (const g of [...GAPS, ...GAPS2]) {
      const l = LESSONS.find((x) => x.id === g.id);
      expect(DEMOS[g.id], g.id).toBeTruthy();
      expect(l.followups.length, g.id).toBe(3);
      expect(l.followups.every((f) => f.more), g.id).toBe(true);
      expect(l.quiz.notes.map((n) => n === '').indexOf(true), g.id).toBe(l.quiz.answer);
      const extra = XC[g.id] || XD[g.id];
      expect(extra?.length, g.id).toBe(2);
      for (const [q, o, a, why] of extra) { expect(q && why && o.length === 4 && o[a], g.id).toBeTruthy(); }
    }
  });
});

describe('simulators do what the lessons say', () => {
  it('tail latency: 100 calls at 1% make 63% of pages slow, hedging nearly removes it', () => {
    expect(M.slowPages(1, 100, false)).toBeCloseTo(0.634, 2);
    expect(M.slowPages(1, 100, true)).toBeLessThan(0.02);
  });
  it('availability: series, parallel and shared failures', () => {
    expect(0.999 ** 4).toBeCloseTo(0.996, 3);
    expect(M.parallel(0.99, 2)).toBeCloseTo(0.9999, 6);
    expect(M.parallel(0.99, 2, 0.1)).toBeLessThan(0.9991);
    expect(M.downtime(0.999)).toBeCloseTo(8.76, 1);
  });
  it('caches: LFU survives a scan, LRU follows a trend', () => {
    const scan = M.workload('scan'); const trend = M.workload('trend');
    expect(M.hitRate('lfu', scan)).toBeGreaterThan(M.hitRate('lru', scan));
    expect(M.hitRate('lru', trend)).toBeGreaterThan(M.hitRate('lfu', trend));
  });
  it('storage: 6 + 3 survives three failures with half the space of three copies', () => {
    const { ec, copies } = M.SCHEMES;
    expect(ec.n - ec.need).toBe(3);
    expect(ec.over).toBe(copies.over / 2);
  });
  it('quorum: W + R > N always reads the newest confirmed write, W + R = N does not', () => {
    const R = M.rng(1);
    const stale = (N, W, r) => {
      let old = 0;
      for (let i = 0; i < 400; i += 1) {
        const w = M.quorumWrite(Array.from({ length: N }, () => ({ v: 1, up: true, next: 0 })), W, R);
        if (M.quorumRead(w, r, R).v !== 2) old += 1;
      }
      return old;
    };
    expect(stale(3, 2, 2)).toBe(0);
    expect(stale(5, 3, 3)).toBe(0);
    expect(stale(5, 2, 3)).toBeGreaterThan(0);
    expect(M.quorumWrite([{ v: 1, up: true }, { v: 1, up: true }, { v: 1, up: false }], 3)).toBeNull();
  });
  it('Merkle tree: equal data needs one comparison, neighbours are cheaper than distant blocks', () => {
    expect(M.merkleCompare([]).count).toBe(1);
    expect(M.merkleCompare([4, 5, 6]).count).toBeLessThan(M.merkleCompare([1, 6, 12]).count);
  });
  it('windows: event time with a long wait is exact, arrival time is not', () => {
    const evs = M.lateEvents(30); const wrong = (o) => M.windows(evs, o).filter((w) => w.n + w.fixed !== w.truth).length;
    expect(wrong({ by: 'proc' })).toBeGreaterThan(0);
    expect(wrong({ by: 'event', wait: 0 })).toBeGreaterThan(0);
    expect(wrong({ by: 'event', wait: 120 })).toBe(0);
    expect(wrong({ by: 'event', wait: 0, fix: true })).toBe(0);
  });
  it('MapReduce: a combiner sends fewer pairs and the counts stay the same', () => {
    for (const k of ['even', 'skew']) {
      const a = M.mapReduce(k, false); const b = M.mapReduce(k, true);
      expect(b.sent).toBeLessThan(a.sent); expect(b.red).toEqual(a.red);
    }
    const s = M.mapReduce('skew', false); expect(Math.max(...s.load) / s.sent).toBeGreaterThan(0.6);
  });
  it('strangler fig: one team is fastest with a monolith, twelve are not', () => {
    const d = (s, t) => M.featureDays(s, t).total;
    expect(d('mono', 1)).toBeLessThan(d('micro', 1));
    expect(d('micro', 12)).toBeLessThan(d('mono', 12));
    expect(d('distributed', 12)).toBeGreaterThan(d('mono', 12));
  });
  it('vector search: a wider search finds more and compares more, still far below a full scan', () => {
    const p = M.vecPoints(); const g = M.vecGraph(p); const R = M.rng(7); let n = 0; let w = 0; let cn = 0; let cw = 0;
    for (let i = 0; i < 60; i += 1) {
      const q = [R() * 100, R() * 100]; const e = M.vecExact(p, q, 5); const a = M.vecSearch(p, g, q, 5, 5); const b = M.vecSearch(p, g, q, 5, 40);
      n += a.found.filter((x) => e.includes(x)).length; w += b.found.filter((x) => e.includes(x)).length; cn += a.compared; cw += b.compared;
    }
    expect(w).toBeGreaterThan(n); expect(w / 300).toBeGreaterThan(0.97); expect(cw).toBeGreaterThan(cn); expect(cw / 60).toBeLessThan(400);
  });
  it('LLM serving: continuous beats simple batching beats one at a time; long answers leave less room', () => {
    const t = (mode) => M.llmRun({ mode, slots: 8 }).steps;
    expect(t('continuous')).toBeLessThan(t('static')); expect(t('static')).toBeLessThan(t('one'));
    expect(M.kvFit({ answer: 12000 })).toBeLessThan(M.kvFit({ answer: 500 }));
  });
  it('recommendations: no exploration shows one topic, 10% finds what the user loves', () => {
    const a = M.explore({ rounds: 200, eps: 0 }); const b = M.explore({ rounds: 200, eps: 0.1 });
    expect(a.shown.filter(Boolean).length).toBe(1); expect(b.shown.indexOf(Math.max(...b.shown))).toBe(3); expect(b.rate).toBeGreaterThan(a.rate);
    expect(M.funnel(400)).toBeGreaterThanOrEqual(0.9);
  });
});

describe('second batch: simulators do what the lessons say', () => {
  it('queue: latency is flat at low load, huge near capacity, and Little’s law holds', () => {
    const low = M2.queueModel(20, 20, 100); const high = M2.queueModel(199, 20, 100);
    expect(low.latency).toBeCloseTo(100, 0);
    expect(high.latency).toBeGreaterThan(400);
    expect(high.inProgress).toBeCloseTo(199 * high.latency / 1000, 6);
    expect(M2.queueModel(200, 20, 100).latency).toBe(Infinity);
  });
  it('addresses: sizes, private ranges and the smallest prefix', () => {
    expect(M2.subnetSize(26)).toBe(64);
    expect(M2.isPrivate('172.20.4.1')).toBe(true);
    expect(M2.isPrivate('172.40.1.1')).toBe(false);
    expect(M2.prefixFor(500)).toBe(23);
  });
  it('runtimes: containers fit more, and the advantage shrinks as the app grows', () => {
    const gain = (mb) => M2.fitCount('container', mb) / M2.fitCount('vm', mb);
    expect(gain(100)).toBeGreaterThan(gain(4000));
    expect(gain(100)).toBeGreaterThan(1);
  });
  it('heartbeats: a longer timeout gives fewer false alarms and slower detection', () => {
    const at = (timeout) => M2.detector({ interval: 1, timeout, jitter: 1, pause: 4 });
    expect(at(1.5).falseAlarms).toBeGreaterThan(at(4).falseAlarms);
    expect(at(10).falseAlarms).toBe(0);
    expect(at(10).detect).toBeGreaterThan(at(2).detect);
  });
  it('views and training', () => {
    const c = { reads: 500, writes: 1000, rows: 2e6, everyMin: 10 };
    expect(M2.viewCost('refresh', c).work).toBeLessThan(M2.viewCost('none', c).work);
    expect(M2.trainStep(8, 800, 10).speedup).toBeLessThan(8);
    expect(M2.trainStep(16, 800, 10).efficiency).toBeLessThan(M2.trainStep(2, 800, 10).efficiency);
  });
});
