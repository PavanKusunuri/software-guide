/* The lessons in content/more10.js make claims about their simulators. These tests hold the simulators to them. */
import { describe, it, expect } from 'vitest';
import * as M from '../playbook/demos/models11.js';
import { MORE10 } from '../playbook/content/more10.js';
import { LESSONS, NEXT_UP } from '../playbook/content/index.js';
import { DEMOS } from '../playbook/demos/index.js';
import XE from '../practice/extra/playbookE.js';
import { PLAIN } from '../basics/plain/index.js';
import { CURRICULUM } from '../interview/plan.js';

describe('lessons 138-147', () => {
  it('are numbered in order and complete', () => {
    expect(MORE10.map((l) => l.n)).toEqual([138, 139, 140, 141, 142, 143, 144, 145, 146, 147]);
    for (const g of MORE10) {
      const l = LESSONS.find((x) => x.id === g.id);
      expect([l.idea.length, l.steps.length, l.tryIt.length, l.terms.length, l.use.length, l.watch.length], g.id).toEqual([3, 4, 4, 3, 3, 3]);
      expect(DEMOS[g.id], g.id).toBeTruthy();
      expect(PLAIN.playbook[g.id], g.id).toBeTruthy();
      expect(l.followups.length === 3 && l.followups.every((f) => f.more), g.id).toBe(true);
      expect(l.terms.every((t) => t.more), g.id).toBe(true);
      expect(XE[g.id]?.length, g.id).toBe(2);
      for (const [q, o, a, why] of XE[g.id]) expect(q && why && o.length === 4 && o[a], g.id).toBeTruthy();
      expect(CURRICULUM.some(([ep, id]) => ep === 'playbook' && id === g.id), g.id).toBe(true);
      expect(NEXT_UP).not.toContain(g.title);
    }
  });
});

describe('simulators do what the lessons say', () => {
  it('import: a checkpoint repeats one chunk at most, and only no checkpoint plus no upsert duplicates rows', () => {
    const redone = [100, 500, 1000, 5000, 10000].map((chunk) => M.importJob({ chunk, crash: true }).redone);
    expect(redone).toEqual([...redone].sort((a, b) => a - b));
    expect(M.importJob({ chunk: 1000, crash: true }).redone).toBeLessThan(1000);
    expect(M.importJob({ crash: true, checkpoint: false }).duplicates).toBe(0);
    expect(M.importJob({ crash: true, upsert: false }).duplicates).toBe(0);
    expect(M.importJob({ crash: true, checkpoint: false, upsert: false }).duplicates).toBeGreaterThan(50000);
    expect(M.importJob({ chunk: 10000 }).seconds).toBeLessThan(M.importJob({ chunk: 100 }).seconds);
  });
  it('offline first: notes wait, then arrive once; a lost reply duplicates only without ids', () => {
    const two = M.addNote(M.addNote(M.emptyPhone(), 'local'), 'local');
    expect([two.local.length, two.outbox.length, two.server.length]).toEqual([2, 2, 0]);
    expect(M.addNote(M.emptyPhone(), 'server').local).toHaveLength(0);
    const online = { ...two, online: true };
    expect(M.syncPhone(M.syncPhone(online, { loseReply: true }), {}).server).toEqual([1, 2]);
    expect(M.syncPhone(M.syncPhone(online, { loseReply: true, ids: false }), { ids: false }).server).toEqual([1, 1, 2]);
  });
  it('calls: mesh upload grows, an SFU keeps it at one stream, an MCU also shrinks download', () => {
    expect(M.callModel({ people: 10, topology: 'mesh' })).toMatchObject({ up: 13.5, encodes: 9 });
    expect(M.callModel({ people: 10, topology: 'sfu' })).toMatchObject({ up: 1.5, down: 13.5, serverCodecs: 0 });
    expect(M.callModel({ people: 10, topology: 'mcu' })).toMatchObject({ up: 1.5, down: 1.5, serverCodecs: 20 });
    expect(M.callModel({ people: 3, topology: 'sfu', strict: true }).relayed).toBeGreaterThan(0);
  });
  it('ordering: the right key keeps order, a random key or a late retry breaks it', () => {
    expect(M.deliver({ key: 'order' }).broken).toEqual([]);
    expect(M.deliver({ key: 'random' }).broken.length).toBeGreaterThan(0);
    expect(M.deliver({ key: 'shop' }).busiest).toBeGreaterThanOrEqual(0.75);
    expect(M.deliver({ key: 'order', fail: true, retry: 'block' }).broken).toEqual([]);
    expect(M.deliver({ key: 'order', fail: true, retry: 'later' }).broken).toEqual(['A']);
    expect(M.deliver({ key: 'random', partitions: 1 }).broken).toEqual([]);
  });
  it('storage engines: LSM rewrites less, tiered less still but reads more', () => {
    const load = { rows: 1e8, rowBytes: 100 };
    const leveled = M.lsm(load);
    const tiered = M.lsm({ ...load, mode: 'tiered' });
    expect(leveled.writeAmp).toBeLessThan(M.btree(load).writeAmp);
    expect(tiered.writeAmp).toBeLessThan(leveled.writeAmp);
    expect(tiered.runs).toBeGreaterThan(leveled.runs);
    expect(M.lsm({ ...load, bloom: false }).reads).toBeGreaterThan(leveled.reads);
  });
  it('caches: cost steps up with size, order helps, a shared line hurts', () => {
    const ns = [16, 512, 16384, 1048576].map((sizeKB) => M.access({ sizeKB, pattern: 'random' }).ns);
    expect(ns).toEqual([1, 4, 20, 100]);
    expect(M.access({ sizeKB: 1048576, pattern: 'seq' }).ns).toBeLessThan(20);
    expect(M.counters({ threads: 2, padded: false })).toBeLessThan(M.counters({ threads: 1 }));
    expect(M.counters({ threads: 2, padded: true })).toBeGreaterThan(M.counters({ threads: 1 }));
  });
  it('plans: free refuses, retries over-bill without ids, Business wins above 2.7 million', () => {
    expect(M.bill({ plan: 'free', requests: 30000 }).refused).toBe(20000);
    expect(M.bill({ plan: 'pro', requests: 2000000, retryPct: 10 }).overcharge).toBe(0);
    expect(M.bill({ plan: 'pro', requests: 2000000, retryPct: 10, dedupe: false }).overcharge).toBeCloseTo(20, 5);
    expect(M.bill({ plan: 'pro', requests: 2600000 }).cost).toBeLessThan(199);
    expect(M.bill({ plan: 'pro', requests: 2800000 }).cost).toBeGreaterThan(199);
  });
  it('rollouts: waves limit the damage unless they move too fast; a boot crash needs hand repair', () => {
    expect(M.rollout({ strategy: 'all', showsAfter: 10, bake: 15 }).affected).toBe(10000);
    expect(M.rollout({ strategy: 'waves', showsAfter: 10, bake: 15 }).affected).toBe(100);
    expect(M.rollout({ strategy: 'waves', showsAfter: 30, bake: 15 }).affected).toBe(5000);
    expect(M.rollout({ strategy: 'all', showsAfter: 10, bake: 15, kind: 'boot' }).manual).toBe(10000);
    expect(M.rollout({ strategy: 'waves', showsAfter: 10, bake: 15, kind: 'boot' }).manual).toBe(100);
  });
  it('blockchain: an edit breaks its block and all later ones; a majority attacker always catches up', () => {
    expect(M.chain(0).every((b) => b.ok)).toBe(true);
    expect(M.chain(3).map((b) => b.ok)).toEqual([true, true, false, false, false, false]);
    expect(M.catchUp(0.1, 6)).toBeLessThan(M.catchUp(0.1, 2));
    expect(M.catchUp(0.5, 12)).toBe(1);
  });
  it('capacity: matches the lesson’s code sample', () => {
    const r = M.capacity({ peak: 4000, growthPct: 10, servers: 20 });
    expect(r.needed).toBe(15);
    expect(r.months).toBeCloseTo(4.0, 1);
    expect(M.capacity({ peak: 4000, growthPct: 10, servers: 20, sale: 2 }).months).toBe(0);
  });
});
