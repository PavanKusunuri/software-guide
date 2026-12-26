/* Pure logic behind the newer simulators. No React here, so scripts/check.mjs can test the claims the lessons make. */
import { rng, clamp } from '../util.js';

export const hash32 = (str) => { let h = 2166136261; for (const c of String(str)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); return (h ^ (h >>> 16)) >>> 0; };

/* 41 */
export function estimate({ dau, writes, ratio, bytes, years, peak = 3, copies = 3 }) {
  const w = (dau * writes) / 86400; const r = w * ratio;
  return { w, r, peakW: w * peak, peakR: r * peak, storage: dau * writes * bytes * 365 * years * copies, egress: r * peak * bytes, cache: dau * writes * bytes * Math.min(ratio, 5) * 0.2, servers: Math.max(2, Math.ceil(((w + r) * peak) / 2000)) };
}
/* 42 */
export const slowPages = (pct, n, hedge) => 1 - (1 - (hedge ? (pct / 100) ** 2 : pct / 100)) ** n;
/* 43 */
export const parallel = (a, copies, shared = 0) => { const u = 1 - a; return copies === 1 ? a : 1 - (u * shared + (u * (1 - shared)) ** copies); };
export const downtime = (a) => (1 - a) * 365 * 24;
/* 44 */
export const budget = (slo, err, days = 30) => { const b = 1 - slo / 100; const burn = err / 100 / b; return { burn, used: burn, minutes: b * days * 1440, lastsDays: burn ? days / burn : Infinity }; };

/* 45: each file is 2 packets. TCP delivers in order; QUIC only orders inside one stream. */
export function pageLoad({ proto, files, rtt, loss, seed = 7 }) {
  const R = rng(seed); const lost = Array.from({ length: files * 2 }, () => R() * 100 < loss);
  const done = Array(files).fill(0);
  if (proto === 'h1') {
    const conn = Array(6).fill(2 * rtt);
    for (let f = 0; f < files; f += 1) { const c = f % 6; const hit = lost.slice(f * 2, f * 2 + 2).some(Boolean); conn[c] += rtt * (hit ? 2 : 1); done[f] = conn[c]; }
    return done;
  }
  const setup = (proto === 'h2' ? 2 : 1) * rtt; let cwnd = 10; let left = cwnd; let round = 1; let hol = 0;
  for (let p = 0; p < files * 2; p += 1) { // packets are interleaved: file 0, 1, 2 ... then again
    if (!left) { round += 1; cwnd *= 2; left = cwnd; } left -= 1;
    const f = p % files; let at = setup + round * rtt + (lost[p] ? rtt : 0);
    if (proto === 'h2') { hol = Math.max(hol, at); at = hol; }
    done[f] = Math.max(done[f], at);
  }
  return done;
}
/* 47 */
export function apiCost({ style, posts, rtt, tailored }) {
  const json = 200 + posts * 120; // bytes the screen really needs
  if (style === 'rest' && !tailored) return { calls: 2 + posts, trips: 3, bytes: 2500 + posts * 1400 + posts * 150, need: json, ms: 3 * rtt };
  if (style === 'grpc') return { calls: 1, trips: 1, bytes: Math.round(json * 0.45), need: Math.round(json * 0.45), ms: rtt };
  return { calls: 1, trips: 1, bytes: json, need: json, ms: rtt };
}
export { rng, clamp };

/* 48: scores for each database family, from the answers given */
export function pickDb({ shape, scale, atomic, flexible }) {
  const sc = { Relational: 3, Document: 2, 'Key-value': 1, 'Wide-column': 1, Graph: 0, 'Time-series': 0 };
  const add = (o) => Object.entries(o).forEach(([k, v]) => { sc[k] += v; });
  add({ tables: { Relational: 3 }, nested: { Document: 5 }, key: { 'Key-value': 5, 'Wide-column': 2 }, deep: { Graph: 8, Relational: 1 }, time: { 'Time-series': 8, 'Wide-column': 3 } }[shape]);
  if (scale === 'huge') add({ Relational: -3, 'Key-value': 3, 'Wide-column': 5, Document: 1 });
  if (atomic) add({ Relational: 4, Document: -1, 'Key-value': -2, 'Wide-column': -4, 'Time-series': -3 });
  if (flexible) add({ Relational: 4, Document: -1, 'Key-value': -3, 'Wide-column': -3 });
  return Object.entries(sc).map(([k, v]) => [k, Math.max(0, v)]).sort((a, b) => b[1] - a[1]);
}

/* 50: scripted interleavings, following PostgreSQL behaviour */
export const ISOLATION = {
  lost: {
    title: 'Two withdrawals of 80 from a balance of 100', ok: 'balance is 20 and only one withdrawal was paid',
    rc: { steps: [['A', 'SELECT balance → 100'], ['B', 'SELECT balance → 100'], ['A', 'UPDATE balance = 20; COMMIT ✓ pays out 80'], ['B', 'UPDATE balance = 20; COMMIT ✓ pays out 80']], bad: 'Balance is 20, but 160 was paid out. A’s update was lost.' },
    snap: { steps: [['A', 'SELECT balance → 100'], ['B', 'SELECT balance → 100'], ['A', 'UPDATE balance = 20; COMMIT ✓ pays out 80'], ['B', 'UPDATE … ✗ aborted: the row changed after my snapshot'], ['B', 'RETRY: SELECT balance → 20, not enough money']] },
    lock: { steps: [['A', 'SELECT … FOR UPDATE → 100 🔒'], ['B', 'SELECT … FOR UPDATE ⏳ waits for A'], ['A', 'UPDATE balance = 20; COMMIT ✓ pays out 80 🔓'], ['B', '…continues and reads → 20, not enough money']] },
    ser: { steps: [['A', 'SELECT balance → 100'], ['B', 'SELECT balance → 100'], ['A', 'UPDATE balance = 20; COMMIT ✓ pays out 80'], ['B', 'UPDATE … ✗ aborted: serialization failure'], ['B', 'RETRY: SELECT balance → 20, not enough money']] },
  },
  skew: {
    title: 'Two doctors both want to leave; one must stay on call', ok: 'one doctor is still on call',
    rc: { steps: [['A', 'SELECT count(on call) → 2, fine'], ['B', 'SELECT count(on call) → 2, fine'], ['A', 'UPDATE Asha: off call; COMMIT ✓'], ['B', 'UPDATE Ben: off call; COMMIT ✓']], bad: 'Nobody is on call. The two updates touched different rows, so nothing looked wrong.' },
    snap: { steps: [['A', 'SELECT count(on call) → 2, fine'], ['B', 'SELECT count(on call) → 2 (own snapshot)'], ['A', 'UPDATE Asha: off call; COMMIT ✓'], ['B', 'UPDATE Ben: off call; COMMIT ✓ (a different row, no conflict seen)']], bad: 'Nobody is on call. A snapshot does not notice write skew.' },
    lock: { steps: [['A', 'SELECT both rows FOR UPDATE → 2 🔒'], ['B', 'SELECT both rows FOR UPDATE ⏳ waits for A'], ['A', 'UPDATE Asha: off call; COMMIT ✓ 🔓'], ['B', '…continues, counts → 1, must stay']] },
    ser: { steps: [['A', 'SELECT count(on call) → 2, fine'], ['B', 'SELECT count(on call) → 2, fine'], ['A', 'UPDATE Asha: off call; COMMIT ✓'], ['B', 'UPDATE Ben; COMMIT ✗ aborted: serialization failure'], ['B', 'RETRY: count → 1, must stay']] },
  },
};

/* 51 */
export const LSM_LIMIT = 4;
export const lsmNew = () => ({ wal: [], mem: {}, files: [], v: 0 });
export function lsmPut(s, k) {
  const v = s.v + 1; const mem = { ...s.mem, [k]: v }; const wal = [...s.wal, [k, v]];
  if (Object.keys(mem).length < LSM_LIMIT) return { ...s, v, mem, wal };
  return { ...s, v, mem: {}, wal: [], files: [mem, ...s.files] };
}
export const lsmCompact = (s) => ({ ...s, files: s.files.length ? [Object.assign({}, ...[...s.files].reverse())] : [] });
export const lsmCrash = (s) => ({ ...s, mem: Object.fromEntries(s.wal) });
export function lsmGet(s, k) { let checked = 1; if (k in s.mem) return { v: s.mem[k], checked, where: 'memtable' }; for (let i = 0; i < s.files.length; i += 1) { checked += 1; if (k in s.files[i]) return { v: s.files[i][k], checked, where: `SSTable ${s.files.length - i}` }; } return { v: null, checked, where: 'nowhere' }; }

/* 52 */
export function workload(kind, n = 3000, seed = 3) {
  const R = rng(seed); const out = [];
  for (let i = 0; i < n; i += 1) {
    if (kind === 'scan' && i % 500 >= 400) out.push(`scan${i}`); // a report reads 100 items once
    else if (kind === 'trend') out.push(R() < 0.85 ? `t${Math.floor(i / 500)}-${Math.floor(R() * 9)}` : `x${Math.floor(R() * 400)}`);
    else out.push(R() < 0.8 ? `fav${Math.floor(R() * 9)}` : `x${Math.floor(R() * 400)}`);
  }
  return out;
}
export function hitRate(policy, keys, cap = 12) {
  const c = new Map(); let hits = 0;
  keys.forEach((k, t) => {
    const e = c.get(k);
    if (e) { hits += 1; e.last = t; e.n += 1; return; }
    if (c.size >= cap) {
      const by = { lru: (x) => x.last, fifo: (x) => x.born, lfu: (x) => x.n * 1e6 + x.last }[policy];
      let v; let best = Infinity; c.forEach((x, id) => { if (by(x) < best) { best = by(x); v = id; } }); c.delete(v);
    }
    c.set(k, { born: t, last: t, n: 1 });
  });
  return hits / keys.length;
}

/* 53 */
export function ring(servers, vnodes) { return servers.flatMap((s) => Array.from({ length: vnodes }, (_, i) => [hash32(`v${i}${s}`), s])).sort((a, b) => a[0] - b[0]); }
export function ringOwner(points, key) { const h = hash32(key); let lo = 0; let hi = points.length; while (lo < hi) { const m = (lo + hi) >> 1; if (points[m][0] < h) lo = m + 1; else hi = m; } return points[lo % points.length][1]; }
export const KEYS = Array.from({ length: 5000 }, (_, i) => `key${i}`);
export const moved = (f, g) => KEYS.filter((k) => f(k) !== g(k)).length / KEYS.length;

/* 54 */
export function geoPoints(n = 260, seed = 11) { const R = rng(seed); const c = [[26, 30], [70, 62], [40, 78]]; return Array.from({ length: n }, (_, i) => { if (i % 5 === 0) return [R() * 100, R() * 100]; const [x, y] = c[i % 3]; return [clamp(x + (R() + R() + R() - 1.5) * 18, 0, 99.9), clamp(y + (R() + R() + R() - 1.5) * 18, 0, 99.9)]; }); }
export function quadtree(pts, cap = 8, box = [0, 0, 100], depth = 0) {
  const [x, y, s] = box; const mine = pts.filter(([a, b]) => a >= x && a < x + s && b >= y && b < y + s);
  if (mine.length <= cap || depth >= 6) return [{ box, pts: mine }];
  const h = s / 2; return [[x, y], [x + h, y], [x, y + h], [x + h, y + h]].flatMap(([a, b]) => quadtree(mine, cap, [a, b, h], depth + 1));
}
export const near = (pts, [x, y], r) => pts.filter(([a, b]) => Math.hypot(a - x, b - y) <= r);
export const GRID = 12.5; // 8 x 8 boxes
export function geoSearch(pts, u, r, nb) { const cx = Math.floor(u[0] / GRID); const cy = Math.floor(u[1] / GRID); const k = nb ? 1 : 0; const cand = pts.filter(([a, b]) => Math.abs(Math.floor(a / GRID) - cx) <= k && Math.abs(Math.floor(b / GRID) - cy) <= k); return { cand, found: near(cand, u, r) }; }
export function quadSearch(leaves, [x, y], r) { const hit = leaves.filter(({ box: [a, b, s] }) => Math.hypot(x - clamp(x, a, a + s), y - clamp(y, b, b + s)) <= r); const cand = hit.flatMap((l) => l.pts); return { cand, found: near(cand, [x, y], r), hit }; }

/* 55 */
export const SCHEMES = { copies: { n: 3, need: 1, label: '3 copies', over: 3 }, ec: { n: 9, need: 6, label: 'Erasure coding 6 + 3', over: 1.5 }, raid1: { n: 2, need: 1, label: 'RAID 1 (mirror)', over: 2 }, raid5: { n: 4, need: 3, label: 'RAID 5 (3 + 1)', over: 4 / 3 } };

/* 56 */
export function migration(st) {
  const e = [];
  if (!st.old && st.reads === 'old') e.push('Servers ask for full_name, which no longer exists. Every request fails.');
  if (!st.neu && st.reads === 'new') e.push('Servers ask for display_name, which does not exist yet. Every request fails.');
  if (!st.old && st.writes !== 'new') e.push('The app still writes full_name. Every sign-up fails.');
  if (!st.neu && st.writes !== 'old') e.push('The app writes display_name, which does not exist yet. Every sign-up fails.');
  if (st.neu && st.reads === 'new' && !st.filled) e.push('Users who signed up earlier have an empty name: the backfill is missing.');
  return e;
}

/* 58 */
const pickN = (arr, n, R) => arr.map((x) => [R(), x]).sort((a, b) => a[0] - b[0]).slice(0, n).map((x) => x[1]);
export function quorumWrite(nodes, W, R = Math.random) {
  const up = nodes.map((_, i) => i).filter((i) => nodes[i].up); if (up.length < W) return null;
  const v = Math.max(...nodes.map((n) => Math.max(n.v, n.next || 0))) + 1; const now = pickN(up, W, R);
  return nodes.map((n, i) => (now.includes(i) ? { ...n, v, next: 0 } : n.up ? { ...n, next: v } : n)); // the others receive it later
}
export function quorumRead(nodes, r, R = Math.random) {
  const up = nodes.map((_, i) => i).filter((i) => nodes[i].up); if (up.length < r) return null;
  const asked = pickN(up, r, R); const v = Math.max(...asked.map((i) => nodes[i].v));
  return { v, asked, repaired: asked.filter((i) => nodes[i].v < v), nodes: nodes.map((n, i) => (asked.includes(i) ? { ...n, v, next: n.next > v ? n.next : 0 } : n)) };
}

/* 59: clocks. An event is { id, p, lam, vec, from } */
export function clockEvent(evs, p, from = null) {
  const mine = [...evs].reverse().find((e) => e.p === p); const vec = mine ? [...mine.vec] : [0, 0, 0]; let lam = mine ? mine.lam : 0;
  const src = evs.find((e) => e.id === from); if (src) { src.vec.forEach((x, i) => { vec[i] = Math.max(vec[i], x); }); lam = Math.max(lam, src.lam); }
  vec[p] += 1; return [...evs, { id: evs.length, p, lam: lam + 1, vec, from: src ? from : null }];
}
export function clockCompare(a, b) { const le = (x, y) => x.every((v, i) => v <= y[i]); return le(a.vec, b.vec) ? (le(b.vec, a.vec) ? 'same' : 'before') : le(b.vec, a.vec) ? 'after' : 'concurrent'; }

/* 60 */
export function gossipRound(known, fan, loss, R = Math.random) {
  const next = [...known]; let msgs = 0;
  known.forEach((k) => { if (!k) return; for (let i = 0; i < fan; i += 1) { msgs += 1; if (R() >= loss) next[Math.floor(R() * known.length)] = true; } });
  return { known: next, msgs };
}

/* 61: a deliberately small Raft. A new leader's first sync stands for the no-op entry real Raft writes. */
export const raftNew = () => ({ term: 1, leader: 0, n: 0, committed: [], nodes: Array.from({ length: 5 }, () => ({ up: true, cut: false, log: [], lt: 1 })) });
const reach = (s) => s.nodes.map((_, i) => i).filter((i) => s.nodes[i].up && !s.nodes[i].cut);
function raftSync(s) {
  const L = s.nodes[s.leader]; const r = reach(s); if (s.leader === null || !r.includes(s.leader)) return s;
  const nodes = s.nodes.map((n, i) => (r.includes(i) ? { ...n, log: L.log, lt: s.term } : n));
  return { ...s, nodes, committed: r.length >= 3 ? L.log : s.committed };
}
export function raftWrite(s, to = s.leader) {
  if (to === null || !s.nodes[to].up) return s; const n = s.n + 1; const isLeader = to === s.leader;
  const nodes = s.nodes.map((x, i) => (i === to ? { ...x, log: [...x.log, n] } : x)); const t = { ...s, n, nodes };
  return isLeader ? raftSync(t) : t; // an old, cut-off leader only fills its own log
}
export function raftElect(s) {
  const r = reach(s); if (r.length < 3) return { ...s, leader: s.leader !== null && s.nodes[s.leader].up && !r.includes(s.leader) ? s.leader : null };
  const best = [...r].sort((a, b) => s.nodes[b].lt - s.nodes[a].lt || s.nodes[b].log.length - s.nodes[a].log.length || a - b)[0];
  return raftSync({ ...s, term: s.term + 1, leader: best });
}
export function raftSet(s, i, ch) {
  const t = { ...s, nodes: s.nodes.map((n, k) => (k === i ? { ...n, ...ch } : n)) };
  if (s.leader === i && ch.up === false) return { ...t, leader: null }; return raftSync(t);
}

/* 62 */
export function lockStory({ lease, pause, fencing }) {
  const w1 = 2 + pause; const expired = w1 > lease; // worker 1 writes 2 s after waking the lock, plus the pause
  const t2 = expired ? lease : w1; const w2 = t2 + 2;
  return { w1, w2, t2, expired, rejected: expired && fencing && w1 > w2, damaged: expired && !fencing, early: expired && w1 <= w2 };
}

/* 64 */
export const snow = { bits: (t, m, q) => (BigInt(t) << 22n) | (BigInt(m) << 12n) | BigInt(q) };
export function snowNext(st, clock, machine, guard) {
  if (guard && clock < st.last) return { wait: st.last - clock };
  const seq = clock === st.last ? st.seq + 1 : 0; return { id: snow.bits(clock, machine, seq).toString(), t: clock, seq, st: { last: clock, seq } };
}

/* 65: word-level collaboration */
export const BASE = [{ id: 'b1', after: null, w: 'Hello' }, { id: 'b2', after: 'b1', w: 'world' }];
export function crdtText(ops) {
  const seen = new Map([...BASE, ...ops].map((o) => [o.id, o])); const kids = {}; seen.forEach((o) => { (kids[o.after] ||= []).push(o); });
  const out = []; const walk = (p) => (kids[p] || []).sort((a, b) => (a.id < b.id ? 1 : -1)).forEach((o) => { out.push(o.w); walk(o.id); }); walk(null); return out.join(' ');
}
export function positionText(own, other) { const d = BASE.map((o) => o.w); [...own, ...other].forEach((o) => d.splice(o.pos, 0, o.w)); return d.join(' '); }

/* 66 */
export function merkleCompare(bad, n = 16) {
  let count = 0; const visited = [];
  const walk = (lo, size) => { count += 1; const diff = bad.some((b) => b >= lo && b < lo + size); visited.push([lo, size, diff]); if (diff && size > 1) { walk(lo, size / 2); walk(lo + size / 2, size / 2); } };
  walk(0, n); return { count, visited };
}
