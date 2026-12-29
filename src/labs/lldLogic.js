/* The same algorithms as the Java solutions, for the simulators. */
export function elevatorNew(id) { return { id, floor: 0, dir: 0, up: [], down: [], open: 0 }; }
const uniq = (a, f) => (a.includes(f) ? a : [...a, f]);
export const goTo = (e, f) => (f > e.floor ? { ...e, up: uniq(e.up, f) } : f < e.floor ? { ...e, down: uniq(e.down, f) } : { ...e, open: 2 });
export const pickUp = (e, f, d) => (d > 0 ? { ...e, up: uniq(e.up, f) } : { ...e, down: uniq(e.down, f) });
export const stops = (e) => [...e.up, ...e.down];
export function stepElevator(e0) {
  const e = { ...e0 };
  if (e.open) { e.open -= 1; return e; }
  const all = stops(e);
  const openHere = () => { const k = e.dir > 0 ? 'up' : 'down'; if (!e[k].includes(e.floor)) return false; e[k] = e[k].filter((x) => x !== e.floor); e.open = 2; return true; };
  if (!e.dir) { if (!all.length) return e; const near = all.reduce((a, b) => (Math.abs(b - e.floor) < Math.abs(a - e.floor) ? b : a)); e.dir = near >= e.floor ? 1 : -1; }
  if (openHere()) return e;
  if (!all.length) { e.dir = 0; return e; }
  if (!all.some((f) => (f - e.floor) * e.dir > 0)) { e.dir = -e.dir; openHere(); return e; }
  e.floor += e.dir;
  return e;
}
export function cost(e, from, want) {
  const all = stops(e); const dist = Math.abs(from - e.floor);
  if (!all.length || !e.dir) return dist;
  if ((from - e.floor) * e.dir >= 0 && e.dir === want) return dist;
  const turn = e.dir > 0 ? Math.max(e.floor, ...all) : Math.min(e.floor, ...all);
  return Math.abs(turn - e.floor) + Math.abs(turn - from);
}

export function splitEqual(total, people) { const b = Math.floor(total / people.length); let x = total % people.length; return Object.fromEntries(people.map((p) => [p, b + (x-- > 0 ? 1 : 0)])); }
export function simplify(net) {
  const c = []; const d = []; Object.entries(net).forEach(([w, v]) => { if (v > 0) c.push({ w, v }); if (v < 0) d.push({ w, v: -v }); });
  const top = (a) => a.sort((x, y) => y.v - x.v || (x.w < y.w ? -1 : 1)); const out = [];
  while (d.length && c.length) { top(c); top(d); const pay = Math.min(c[0].v, d[0].v); out.push({ from: d[0].w, to: c[0].w, v: pay }); c[0].v -= pay; d[0].v -= pay; if (!c[0].v) c.shift(); if (!d[0].v) d.shift(); }
  return out;
}
export function change(amount, coins, kinds = [50, 20, 10, 5], i = 0) {
  if (!amount) return [];
  if (i === kinds.length) return null;
  for (let n = Math.min(Math.floor(amount / kinds[i]), coins[kinds[i]] || 0); n >= 0; n--) { const r = change(amount - n * kinds[i], coins, kinds, i + 1); if (r) return [...Array(n).fill(kinds[i]), ...r]; }
  return null;
}
