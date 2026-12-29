/* Core CS, second batch: the simulators must behave as the lessons say, and every link must lead somewhere. */
import { describe, it, expect } from 'vitest';
import { contains, emptyPool, finishTask, overlaps, poolSize, submitTask, subnetInfo } from '../lessons/csMore/logic.js';

describe('subnet calculator', () => {
  it('computes size, range and usable addresses', () => {
    expect(subnetInfo('10.0.4.0/22')).toMatchObject({ size: 1024, first: '10.0.4.0', last: '10.0.7.255', mask: '255.255.252.0', usable: 1022, aws: 1019, isPrivate: true });
    expect(subnetInfo('0.0.0.0/0')).toMatchObject({ size: 2 ** 32, last: '255.255.255.255', isPrivate: false });
    expect(subnetInfo('203.0.113.7/32')).toMatchObject({ size: 1, usable: 1, isPrivate: false });
    expect(subnetInfo('172.32.0.0/16').isPrivate).toBe(false);
  });
  it('refuses bad input instead of guessing', () => {
    ['', '10.0.0/8', '10.0.0.256/8', '10.0.0.0/33', 'abc'].forEach((t) => expect(subnetInfo(t).error, t).toBeTruthy());
    expect(contains(subnetInfo('10.0.0.0/8'), 'nonsense')).toBe(null);
  });
  it('knows what is inside and what overlaps', () => {
    const v = subnetInfo('10.0.4.0/22');
    expect(contains(v, '10.0.7.255')).toBe(true); expect(contains(v, '10.0.8.0')).toBe(false);
    expect(overlaps(v, subnetInfo('10.0.6.0/24'))).toBe(true); expect(overlaps(v, subnetInfo('10.0.8.0/24'))).toBe(false);
  });
});

describe('thread pool: the queue fills before extra threads start', () => {
  const cfg = { core: 2, max: 4, queue: 3 };
  it('matches the Java program in the lesson: 1 2 2 2 2 3 4 4, one rejected', () => {
    let s = emptyPool; const seen = [];
    for (let i = 0; i < 8; i += 1) { s = submitTask(s, cfg); seen.push(s.running.length); }
    expect(seen).toEqual([1, 2, 2, 2, 2, 3, 4, 4]); expect(s.queued.length).toBe(3); expect(s.rejected).toBe(1);
    s = finishTask(s); expect(s.running).toContain(3); expect(s.queued).toEqual([4, 5]); expect(s.done).toBe(1);
  });
  it('sizes a pool for waiting work', () => { expect(poolSize(8, 90, 10)).toBe(80); expect(poolSize(8, 0, 10)).toBe(8); });
});
