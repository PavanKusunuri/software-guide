import test from 'node:test';
import assert from 'node:assert/strict';
import { simulate, defaultBuild } from '../src/studies/surge.js';
import checkout from '../src/studies/cases/checkout.js';
import flashsale from '../src/studies/cases/flashsale.js';
import rail from '../src/studies/cases/rail.js';
import livematch from '../src/studies/cases/livematch.js';

const CASES = [checkout, flashsale, rail, livematch];
const all = (c, v) => Object.fromEntries(c.once.guards.map(([id]) => [id, v]));

for (const c of CASES) {
  const ids = new Set(c.nodes.map((n) => n.id));

  test(`${c.id}: every failure is safe with all guards on`, () => {
    for (const [s] of c.once.scenarios) assert.ok(c.once.run(s, all(c, true)).ok, s);
  });

  test(`${c.id}: every failure breaks without the protecting guard`, () => {
    for (const [s] of c.once.scenarios) assert.equal(c.once.run(s, { ...all(c, false), ...c.once.preset?.[s] }).ok, false, s);
  });

  test(`${c.id}: every guard matters somewhere, and steps name real actors`, () => {
    const actors = new Set(c.once.actors.map(([a]) => a));
    const combos = 1 << c.once.guards.length;
    const matters = new Set();
    for (let m = 0; m < combos; m++) {
      const on = Object.fromEntries(c.once.guards.map(([id], i) => [id, !!(m & (1 << i))]));
      for (const [s] of c.once.scenarios) {
        const r = c.once.run(s, on);
        for (const step of r.steps) { assert.ok(actors.has(step.from), step.from); assert.ok(actors.has(step.to), step.to); }
        for (const [id] of c.once.guards) if (c.once.run(s, { ...on, [id]: !on[id] }).ok !== r.ok) matters.add(id);
      }
    }
    assert.deepEqual([...matters].sort(), c.once.guards.map(([g]) => g).sort());
  });

  test(`${c.id}: diagram and growth stages are consistent`, () => {
    for (const [a, b] of c.edges) assert.ok(ids.has(a) && ids.has(b), `${a}-${b}`);
    for (const n of c.grow.start) assert.ok(ids.has(n), n);
    for (const st of c.grow.stages) {
      assert.equal(st.options.filter((o) => o.right).length, 1, st.title);
      for (const n of st.add || []) assert.ok(ids.has(n), n);
    }
    for (const n of c.surge.nodes) assert.ok(ids.has(n.id), n.id);
  });

  test(`${c.id}: peak overwhelms the starter system and can be survived`, () => {
    const s = c.surge;
    assert.equal(simulate(s, defaultBuild(s), s.max).healthy, false);
    const full = Object.fromEntries(s.nodes.map((n) => [n.id, { on: true, count: n.max }]));
    const r = simulate(s, full, s.max);
    assert.ok(r.healthy, `errors ${r.errorPct.toFixed(1)}% latency ${r.latency}ms`);
  });
}
