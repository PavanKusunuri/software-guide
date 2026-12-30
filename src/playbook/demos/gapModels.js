/* Pure logic behind gaps1.jsx, gaps2.jsx and gaps3.jsx. No React here, so src/__tests__/gaps.test.js can check what the lessons claim. */
import { clamp, rng } from '../ui.jsx';

export { rng };
export const hash32 = (str) => { let h = 2166136261; for (const c of String(str)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); return (h ^ (h >>> 16)) >>> 0; };

/* tail-latency */
export const slowPages = (pct, n, hedge) => 1 - (1 - (hedge ? (pct / 100) ** 2 : pct / 100)) ** n;

/* availability-math */
export const parallel = (a, copies, shared = 0) => { const u = 1 - a; return copies === 1 ? a : 1 - (u * shared + (u * (1 - shared)) ** copies); };
export const downtime = (a) => (1 - a) * 365 * 24;

/* cache-policies */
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

/* storage-types */
export const SCHEMES = { copies: { n: 3, need: 1, label: '3 copies', over: 3 }, ec: { n: 9, need: 6, label: 'Erasure coding 6 + 3', over: 1.5 }, raid1: { n: 2, need: 1, label: 'RAID 1 (mirror)', over: 2 }, raid5: { n: 4, need: 3, label: 'RAID 5 (3 + 1)', over: 4 / 3 } };

/* quorum */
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

/* merkle-trees */
export function merkleCompare(bad, n = 16) {
  let count = 0; const visited = [];
  const walk = (lo, size) => { count += 1; const diff = bad.some((b) => b >= lo && b < lo + size); visited.push([lo, size, diff]); if (diff && size > 1) { walk(lo, size / 2); walk(lo + size / 2, size / 2); } };
  walk(0, n); return { count, visited };
}

/* stream-windows */
export function lateEvents(late, seed = 4) { const R = rng(seed); return Array.from({ length: 80 }, (_, i) => { const ev = (i / 80) * 480 + R() * 5; return { ev, at: ev + (R() * 100 < late ? 20 + R() * 100 : R() * 4) }; }); }
export function windows(evs, { by, wait, fix }) {
  const W = Array.from({ length: 8 }, () => ({ n: 0, truth: 0, dropped: 0, fixed: 0 }));
  evs.forEach((e) => { const k = Math.min(7, Math.floor(e.ev / 60)); W[k].truth += 1; if (by === 'proc') { const p = Math.floor(e.at / 60); if (p < 8) W[p].n += 1; return; } const closes = (k + 1) * 60 + wait; if (e.at <= closes) W[k].n += 1; else if (fix) W[k].fixed += 1; else W[k].dropped += 1; });
  return W;
}

/* mapreduce */
export const TEXTS = { even: ['the cat sat on the mat', 'a dog and a cat ran', 'the mat and the dog'], skew: ['go go go go stop go', 'go go go go go go', 'go stop go go go wait'] };
export function mapReduce(kind, combine, reducers = 3) {
  const maps = TEXTS[kind].map((l) => { const p = l.split(' ').map((w) => [w, 1]); if (!combine) return p; const c = {}; p.forEach(([w]) => { c[w] = (c[w] || 0) + 1; }); return Object.entries(c); });
  const red = Array.from({ length: reducers }, () => ({})); let load = Array(reducers).fill(0);
  maps.flat().forEach(([w, n]) => { const r = hash32(w) % reducers; red[r][w] = (red[r][w] || 0) + n; load[r] += 1; });
  return { maps, red, load, sent: maps.flat().length };
}

/* strangler-fig */
export function featureDays(style, teams) {
  const [work, wait] = { mono: [3, 0.9], modular: [3.4, 0.4], micro: [5.5, 0.05], distributed: [5.5, 1] }[style];
  return { work, wait: wait * (teams - 1), total: work + wait * (teams - 1) };
}

/* vector-search */
const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
export function vecPoints(n = 400, seed = 21) { const R = rng(seed); const c = Array.from({ length: 9 }, () => [10 + R() * 80, 10 + R() * 80]); return Array.from({ length: n }, (_, i) => { const [x, y] = c[i % 9]; return i % 4 === 0 ? [R() * 100, R() * 100] : [clamp(x + (R() + R() - 1) * 14, 1, 99), clamp(y + (R() + R() - 1) * 14, 1, 99)]; }); }
export function vecGraph(pts, m = 5, seed = 5) {
  const R = rng(seed); const g = pts.map(() => new Set());
  pts.forEach((p, i) => { pts.map((q, j) => [d2(p, q), j]).filter(([, j]) => j !== i).sort((a, b) => a[0] - b[0]).slice(0, m).forEach(([, j]) => { g[i].add(j); g[j].add(i); }); });
  for (let i = 0; i < pts.length; i += 12) { const j = Math.floor(R() * pts.length); if (j !== i) { g[i].add(j); g[j].add(i); } }
  return g.map((s) => [...s]);
}
export const vecExact = (pts, q, k) => pts.map((p, i) => [d2(p, q), i]).sort((a, b) => a[0] - b[0]).slice(0, k).map((x) => x[1]);
export function vecSearch(pts, g, q, k, width, start = 0) {
  const seen = new Set([start]); const first = [d2(pts[start], q), start]; let cand = [first]; let best = [first]; const path = [];
  while (cand.length) {
    cand.sort((a, b) => a[0] - b[0]); const [d, i] = cand.shift(); if (best.length >= width && d > best[best.length - 1][0]) break; path.push(i);
    g[i].forEach((j) => { if (seen.has(j)) return; seen.add(j); const e = [d2(pts[j], q), j]; if (best.length < width || e[0] < best[best.length - 1][0]) { cand.push(e); best.push(e); best.sort((a, b) => a[0] - b[0]); best = best.slice(0, width); } });
  }
  return { found: best.slice(0, k).map((x) => x[1]), compared: seen.size, path };
}

/* llm-serving */
export function llmRun({ mode, slots, scale = 1, n = 24, seed = 6 }) {
  const R = rng(seed); const len = Array.from({ length: n }, () => Math.round((R() < 0.25 ? 30 + R() * 30 : 4 + R() * 12) * scale)); const free = Array(mode === 'one' ? 1 : slots).fill(0); const jobs = [];
  if (mode === 'static') { let t = 0; for (let i = 0; i < n; i += slots) { const g = len.slice(i, i + slots); g.forEach((l, k) => jobs.push({ i: i + k, slot: k, from: t, to: t + l })); t += Math.max(...g); } } else len.forEach((l, i) => { const s = free.indexOf(Math.min(...free)); jobs.push({ i, slot: s, from: free[s], to: free[s] + l }); free[s] += l; });
  const steps = Math.max(...jobs.map((j) => j.to)); const tokens = len.reduce((a, b) => a + b, 0);
  return { jobs, steps, tokens, use: tokens / (steps * slots), wait: jobs.reduce((a, j) => a + j.from, 0) / n };
}
/* Largest number of requests that fit: weights take 16 GB, each token of the cache 0.2 MB */
export const kvFit = ({ gb = 24, weights = 16, prompt = 2000, answer = 500, mbPerToken = 0.2 }) => Math.floor(((gb - weights) * 1000) / ((prompt + answer) * mbPerToken));

/* recommendations */
export function funnel(keep, n = 20000, seed = 9) {
  const R = rng(seed); const items = Array.from({ length: n }, () => { const v = R() + R() + R(); return { v, rough: v + (R() - 0.5) * 0.5 }; });
  const top = new Set([...items].sort((a, b) => b.v - a.v).slice(0, 10)); if (!keep) return 1;
  return [...items].sort((a, b) => b.rough - a.rough).slice(0, keep).filter((x) => top.has(x)).length / 10;
}
export const TOPICS = [['⚽ Football', 0.35], ['🍳 Cooking', 0.45], ['🎸 Music', 0.3], ['🚀 Space', 0.8], ['🐶 Animals', 0.5], ['📈 Money', 0.15]];
export function explore({ rounds, eps, seed = 2 }) {
  const R = rng(seed); const shown = TOPICS.map(() => 0); const liked = TOPICS.map(() => 0); let hits = 1; const hist = [1]; shown[0] = 1; liked[0] = 1; // the first video was football, and they liked it
  for (let i = 1; i < rounds; i += 1) { const est = TOPICS.map((_, k) => (shown[k] ? liked[k] / shown[k] : 0)); const k = R() < eps ? Math.floor(R() * TOPICS.length) : est.indexOf(Math.max(...est)); const ok = R() < TOPICS[k][1]; shown[k] += 1; if (ok) { liked[k] += 1; hits += 1; } hist.push(hits / (i + 1)); }
  return { shown, liked, rate: hits / rounds, hist };
}
