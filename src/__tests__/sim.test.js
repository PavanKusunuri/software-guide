import { describe, it, expect } from 'vitest';
import * as netflix from '../sim/netflix.js';
import * as whatsapp from '../whatsapp/sim.js';

const sims = [
  ['netflix', netflix],
  ['whatsapp', whatsapp],
];

describe.each(sims)('%s simulator', (_name, sim) => {
  it('is deterministic for the same config', () => {
    expect(sim.simulate(sim.DEFAULT_CONFIG)).toEqual(sim.simulate(sim.DEFAULT_CONFIG));
  });

  it('keeps success within [0, 1] and returns finite latency', () => {
    for (const jitter of [0.5, 1, 2, 10]) {
      const r = sim.simulate(sim.DEFAULT_CONFIG, jitter);
      expect(r.success).toBeGreaterThanOrEqual(0);
      expect(r.success).toBeLessThanOrEqual(1.0000001);
      expect(Number.isFinite(r.latency)).toBe(true);
    }
  });

  it('never gets worse when load drops', () => {
    const low = sim.simulate(sim.DEFAULT_CONFIG, 0.1);
    const high = sim.simulate(sim.DEFAULT_CONFIG, 20);
    expect(low.success).toBeGreaterThanOrEqual(high.success);
  });

  it('defines missions with unique ids', () => {
    const ids = sim.MISSIONS.map((m) => m.id);
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('default config sits inside the declared limits', () => {
    for (const [key, [lo, hi]] of Object.entries(sim.LIMITS)) {
      if (key in sim.DEFAULT_CONFIG) {
        expect(sim.DEFAULT_CONFIG[key]).toBeGreaterThanOrEqual(lo);
        expect(sim.DEFAULT_CONFIG[key]).toBeLessThanOrEqual(hi);
      }
    }
  });
});

describe('netflix specifics', () => {
  it('more API servers never reduce success', () => {
    const base = { ...netflix.DEFAULT_CONFIG, viewers: 200000 };
    const a = netflix.simulate({ ...base, api: 2 });
    const b = netflix.simulate({ ...base, api: 40 });
    expect(b.success).toBeGreaterThanOrEqual(a.success);
  });

  it('classifies health by utilisation', () => {
    expect(netflix.health(0.1)).toBe('ok');
    expect(netflix.health(0.6)).toBe('warm');
    expect(netflix.health(0.9)).toBe('hot');
    expect(netflix.health(1.2)).toBe('critical');
  });

  it('formats numbers compactly', () => {
    expect(netflix.fmt(950)).toBe('950');
    expect(netflix.fmt(1500)).toBe('1.5K');
    expect(netflix.fmt(2_000_000)).toBe('2M');
    expect(netflix.fmt(Infinity)).toBe('∞');
  });
});
