import { describe, it, expect } from 'vitest';
import { simulate, DB_LIMIT } from '../components/heroSim.js';

const base = { traffic: 1500, servers: 3, killed: 0, cache: false };

describe('home page demo model', () => {
  it('serves everything in the starting state', () => expect(simulate(base)).toMatchObject({ served: 1500, failed: 0, bottleneck: null }));
  it('drops requests when a server dies with no spare', () => expect(simulate({ ...base, killed: 1 })).toMatchObject({ served: 1000, failed: 500, bottleneck: 'app' }));
  it('moves the bottleneck to the database, which more servers cannot fix', () => {
    const r = simulate({ traffic: 3000, servers: 6, killed: 0, cache: false });
    expect(r).toMatchObject({ served: DB_LIMIT, failed: 1000, bottleneck: 'database' });
    expect(simulate({ traffic: 3000, servers: 10, killed: 0, cache: false }).served).toBe(DB_LIMIT);
  });
  it('lets the cache take load off the database', () => expect(simulate({ traffic: 3000, servers: 6, killed: 0, cache: true })).toMatchObject({ served: 3000, failed: 0, dbLoad: 600 }));
  it('never serves more than arrives, or a negative amount', () => {
    for (const traffic of [0, 500, 5000]) for (const servers of [1, 5]) for (const killed of [0, 1, 9]) for (const cache of [false, true]) {
      const r = simulate({ traffic, servers, killed, cache });
      expect(r.served).toBeGreaterThanOrEqual(0);
      expect(r.served + r.failed).toBe(traffic);
    }
  });
});
