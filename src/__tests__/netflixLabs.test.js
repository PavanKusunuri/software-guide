import { describe, expect, test } from 'vitest';
import { APPLIANCES, ENCODES, MIXES, TITLES, cost, fill, freshReplicas, history, ladder, pickRung, read, steer, write } from '../cases/netflix/models.js';
import { PARTS } from '../cases/netflix/parts.js';
import { TRACES } from '../cases/netflix/trace.js';
import study from '../cases/netflix/study.js';
import { NETFLIX } from '../cases/netflix.js';

// Each test checks something the lab's own text tells the reader.
describe('encoding lab', () => {
  const top = (t, s) => ladder(t, s).at(-1).kbps;
  test('per title saves bits on animation and spends more on grainy action', () => {
    expect(top('animation', 'title')).toBeLessThan(top('animation', 'fixed'));
    expect(top('action', 'title')).toBeGreaterThan(top('action', 'fixed'));
  });
  test('per shot never needs more than per title', () => {
    Object.keys(TITLES).forEach((t) => expect(top(t, 'shot')).toBeLessThanOrEqual(top(t, 'title')));
  });
  test('a very slow connection stalls', () => expect(pickRung(ladder('animation', 'fixed'), 200)).toBeNull());
});

describe('replica lab', () => {
  test('ONE write and ONE read can be stale', () => {
    const { replicas } = write(freshReplicas(), 'ONE', 2);
    expect(read(replicas, 'ONE').version).toBe(1);
  });
  test('quorum write and read stay correct with any one zone cut off', () => {
    const { replicas } = write(freshReplicas(), 'QUORUM', 2);
    ['a', 'b', 'c'].forEach((zone) => {
      const cut = replicas.map((r) => (r.zone === zone ? { ...r, up: false } : r));
      expect(read(cut, 'QUORUM').version).toBe(2);
    });
  });
  test('ALL is unavailable with a zone cut off', () => {
    const cut = freshReplicas().map((r) => (r.zone === 'a' ? { ...r, up: false } : r));
    expect(write(cut, 'ALL', 2).ok).toBe(false);
    expect(read(cut, 'ALL').ok).toBe(false);
  });
});

test('splitting history into live and packed parts makes a long history smaller', () => {
  const h = history(5000);
  expect(h.splitKB).toBeLessThan(h.wideKB);
});

describe('steering lab', () => {
  const all = (patch = {}) => Object.fromEntries(APPLIANCES.map((a) => [a.id, { healthy: true, hasFile: true, ...patch[a.id] }]));
  test('prefers a box inside the provider and falls back further away', () => {
    expect(steer(all())[0].distance).toBe(1);
    expect(steer(all({ isp1: { healthy: false }, isp2: { hasFile: false } }))[0].id).toBe('ixp');
  });
  test('offers nothing when no box has the file', () => {
    expect(steer(all(Object.fromEntries(APPLIANCES.map((a) => [a.id, { hasFile: false }]))))).toEqual([]);
  });
});

test('filling ahead keeps the evening peak below cache-on-request at every setting', () => {
  for (const miss of [5, 15, 40]) for (const updates of [20, 80, 200]) {
    const f = fill(miss, updates);
    expect(f.peakProactive).toBeLessThan(f.peakOnDemand);
  }
});

test('delivery choice moves the bill more than encoding does', () => {
  const worst = cost('cloud', 'fixed').total;
  expect(cost('isp', 'fixed').total).toBeLessThan(cost('cloud', 'best').total);
  Object.keys(MIXES).forEach((m) => Object.keys(ENCODES).forEach((e) => expect(cost(m, e).total).toBeLessThanOrEqual(worst + 1)));
});

test('every documented or reported claim has a source that exists', () => {
  const claims = [...PARTS, ...Object.values(TRACES).flatMap((t) => t.steps)];
  claims.forEach((c) => {
    if (c.level === 'documented' || c.level === 'reported') expect(c.src?.length, c.title).toBeGreaterThan(0);
    (c.src ?? []).forEach((k) => expect(study.src[k], k).toBeTruthy());
  });
});

test('the chapter menu lists the new chapters', () => {
  const ids = NETFLIX.more.map(([id]) => id);
  ['ck-publish', 'ck-delivery', 'ck-state', 'ck-parts'].forEach((id) => expect(ids).toContain(id));
});
