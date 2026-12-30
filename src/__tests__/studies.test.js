import { test, expect } from 'vitest';
import { simulate, defaultBuild } from '../studies/surge.js';
import checkout from '../studies/cases/checkout.js';
import flashsale from '../studies/cases/flashsale.js';
import rail from '../studies/cases/rail.js';
import livematch from '../studies/cases/livematch.js';

const CASES = [checkout, flashsale, rail, livematch];
const all = (c, v) => Object.fromEntries(c.once.guards.map(([id]) => [id, v]));

for (const c of CASES) {
  const ids = new Set(c.nodes.map((n) => n.id));

  test(`${c.id}: every failure is safe with all guards on`, () => {
    for (const [s] of c.once.scenarios) expect(c.once.run(s, all(c, true)).ok, s).toBe(true);
  });

  test(`${c.id}: every failure breaks without the protecting guard`, () => {
    for (const [s] of c.once.scenarios) expect(c.once.run(s, { ...all(c, false), ...c.once.preset?.[s] }).ok, s).toBe(false);
  });

  test(`${c.id}: every guard matters somewhere, and steps name real actors`, () => {
    const actors = new Set(c.once.actors.map(([a]) => a));
    const combos = 1 << c.once.guards.length;
    const matters = new Set();
    for (let m = 0; m < combos; m++) {
      const on = Object.fromEntries(c.once.guards.map(([id], i) => [id, !!(m & (1 << i))]));
      for (const [s] of c.once.scenarios) {
        const r = c.once.run(s, on);
        for (const step of r.steps) { expect(actors.has(step.from), step.from).toBe(true); expect(actors.has(step.to), step.to).toBe(true); }
        for (const [id] of c.once.guards) if (c.once.run(s, { ...on, [id]: !on[id] }).ok !== r.ok) matters.add(id);
      }
    }
    expect([...matters].sort()).toEqual(c.once.guards.map(([g]) => g).sort());
  });

  test(`${c.id}: diagram and growth stages are consistent`, () => {
    for (const [a, b] of c.edges) expect(ids.has(a) && ids.has(b), `${a}-${b}`).toBe(true);
    for (const n of c.grow.start) expect(ids.has(n), n).toBe(true);
    for (const st of c.grow.stages) {
      expect(st.options.filter((o) => o.right).length, st.title).toBe(1);
      for (const n of st.add || []) expect(ids.has(n), n).toBe(true);
    }
    for (const n of c.surge.nodes) expect(ids.has(n.id), n.id).toBe(true);
  });

  test(`${c.id}: peak overwhelms the starter system and can be survived`, () => {
    const s = c.surge;
    expect(simulate(s, defaultBuild(s), s.max).healthy).toBe(false);
    const full = Object.fromEntries(s.nodes.map((n) => [n.id, { on: true, count: n.max }]));
    const r = simulate(s, full, s.max);
    expect(r.healthy, `errors ${r.errorPct.toFixed(1)}% latency ${r.latency}ms`).toBe(true);
  });
}
