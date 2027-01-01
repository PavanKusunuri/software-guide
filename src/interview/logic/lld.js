/* Pure logic behind the low-level design demos */

/* ---------- parking lot ---------- */
export const KINDS = { bike: { l: 'Motorcycle', icon: '🏍️', size: 1 }, car: { l: 'Car', icon: '🚗', size: 2 }, truck: { l: 'Truck', icon: '🚚', size: 3 } };
export const SPOTS = [3, 2, 2, 1, 1, 2, 3, 1].map((size, i) => ({ id: `A${i + 1}`, size, v: null, at: 0 }));
export function pickSpot(spots, size, rule) {
  const ok = spots.filter((s) => !s.v && s.size >= size);
  return rule === 'fit' ? ok.sort((a, b) => a.size - b.size)[0] : ok[0];
}
export const fee = (minutes) => 20 + (Math.max(1, Math.ceil(minutes / 60)) - 1) * 10;

/* ---------- LRU: order[0] is the most recent ---------- */
export function lru(state, op, key) {
  const has = state.order.includes(key);
  const rest = state.order.filter((k) => k !== key);
  if (op === 'get' && !has) return { ...state, misses: state.misses + 1, last: `get ${key}: miss`, evicted: null };
  const order = [key, ...rest];
  const evicted = order.length > state.cap ? order.pop() : null;
  return { ...state, order, evicted, hits: state.hits + (op === 'get' ? 1 : 0), last: op === 'get' ? `get ${key}: hit, moved to the front` : `put ${key}${has ? ' (update)' : ''}${evicted ? `: full, so ${evicted} is evicted` : ''}` };
}

/* ---------- elevator ---------- */
export function route(algo, start, reqs) {
  const left = [...new Set(reqs)];
  if (algo === 'fcfs') return left;
  if (algo === 'near') {
    const out = []; let at = start;
    while (left.length) {
      left.sort((a, b) => Math.abs(a - at) - Math.abs(b - at) || a - b);
      at = left.shift(); out.push(at);
    }
    return out;
  }
  const up = left.filter((f) => f >= start).sort((a, b) => a - b);
  const down = left.filter((f) => f < start).sort((a, b) => b - a);
  return [...up, ...down];
}
export const travel = (start, stops) => stops.reduce((a, f) => ({ at: f, d: a.d + Math.abs(f - a.at) }), { at: start, d: 0 }).d;

/* ---------- splitwise: integer paise ---------- */
export function shares(total, people) {
  const base = Math.floor(total / people.length); let left = total - base * people.length;
  return Object.fromEntries(people.map((p) => { const x = base + (left > 0 ? 1 : 0); left -= 1; return [p, x]; }));
}
export function balances(expenses, people) {
  const b = Object.fromEntries(people.map((p) => [p, 0]));
  expenses.forEach((e) => { b[e.by] += e.total; Object.entries(shares(e.total, people)).forEach(([p, s]) => { b[p] -= s; }); });
  return b;
}
export function settle(bal) {
  const all = Object.entries(bal).map(([p, n]) => ({ p, n })); const out = [];
  for (;;) {
    const lo = all.reduce((a, b) => (b.n < a.n ? b : a)); const hi = all.reduce((a, b) => (b.n > a.n ? b : a));
    if (lo.n === 0) return out;
    const amt = Math.min(-lo.n, hi.n); lo.n += amt; hi.n -= amt; out.push({ from: lo.p, to: hi.p, amt });
  }
}
export function rawDebts(expenses, people) {
  return expenses.flatMap((e) => Object.entries(shares(e.total, people)).filter(([p]) => p !== e.by).map(([p, s]) => ({ from: p, to: e.by, amt: s })));
}
