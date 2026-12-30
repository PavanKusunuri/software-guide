/* Pure logic for the CS demos: no React, so it can be tested on its own. */

/* ---------- CPU scheduling ---------- */
export const JOBS = [{ n: 'A', len: 10 }, { n: 'B', len: 3 }, { n: 'C', len: 6 }, { n: 'D', len: 2 }];
/** All jobs arrive at t=0. Returns gantt slices plus finish and first-response times. */
export function schedule(algo, quantum, cost) {
  let q = JOBS.map((j) => ({ ...j, left: j.len }));
  if (algo === 'sjf') q.sort((a, b) => a.len - b.len);
  const slices = []; const finish = {}; const first = {}; let t = 0; let prev = null; let switches = 0;
  while (q.length) {
    const j = q.shift();
    if (prev && prev !== j.n) { switches += 1; if (cost) { slices.push({ n: 'sw', a: t, b: t + cost }); t += cost; } }
    const run = algo === 'rr' ? Math.min(quantum, j.left) : j.left;
    if (first[j.n] == null) first[j.n] = t;
    const last = slices.at(-1);
    if (last?.n === j.n) last.b = t + run; else slices.push({ n: j.n, a: t, b: t + run });
    t += run; j.left -= run; prev = j.n;
    if (j.left > 0) q.push(j); else finish[j.n] = t;
  }
  const avg = (f) => JOBS.reduce((a, j) => a + f(j), 0) / JOBS.length;
  return { slices, end: t, switches, wait: avg((j) => finish[j.n] - j.len), response: avg((j) => first[j.n]), wasted: switches * cost };
}

/* ---------- counter++ race ---------- */
export const newRace = () => ({ mem: 0, t: [{ pc: 0, reg: null }, { pc: 0, reg: null }], lock: null });
/** One step of thread i. With a mutex, a blocked thread stays where it is. */
export function raceStep(s, i, mode) {
  const n = { mem: s.mem, lock: s.lock, t: s.t.map((x) => ({ ...x })) }; const me = n.t[i];
  if (me.pc >= 3) return { s: n, msg: null };
  if (mode === 'atomic') { n.mem += 1; me.pc = 3; me.reg = n.mem; return { s: n, msg: 'read, add and write in one indivisible step' }; }
  if (mode === 'mutex' && me.pc === 0) { if (n.lock != null && n.lock !== i) return { s: n, blocked: true, msg: 'blocked: the other thread holds the lock' }; n.lock = i; }
  let msg;
  if (me.pc === 0) { me.reg = n.mem; msg = `reads ${me.reg}`; } else if (me.pc === 1) { me.reg += 1; msg = `computes ${me.reg}`; } else { n.mem = me.reg; msg = `writes ${me.reg}`; if (n.lock === i) n.lock = null; }
  me.pc += 1;
  return { s: n, msg };
}
export function raceMany(mode, runs, rand) {
  let bad = 0;
  for (let k = 0; k < runs; k++) { let s = newRace(); while (s.t.some((x) => x.pc < 3)) s = raceStep(s, rand() < 0.5 ? 0 : 1, mode).s; if (s.mem !== 2) bad += 1; }
  return bad;
}

/* ---------- deadlock ---------- */
const PLAN = { none: [['A', 'B'], ['B', 'A']], order: [['A', 'B'], ['A', 'B']], timeout: [['A', 'B'], ['B', 'A']] };
export const newDead = () => ({ pc: [0, 0], own: { A: null, B: null }, wait: [null, null], done: [false, false] });
export function deadStep(s, i, mode) {
  const n = { pc: [...s.pc], own: { ...s.own }, wait: [...s.wait], done: [...s.done] }; const want = PLAN[mode][i];
  if (n.done[i]) return { s: n, msg: null };
  if (n.pc[i] < 2) {
    const L = want[n.pc[i]];
    if (n.own[L] != null) {
      if (mode === 'timeout' && n.wait[i] === L && n.pc[i] === 1) { n.own[want[0]] = null; n.pc[i] = 0; n.wait[i] = null; return { s: n, msg: `gives up on ${L}, releases ${want[0]}, will retry`, tone: 'warn' }; }
      n.wait[i] = L; return { s: n, msg: `waits for lock ${L}`, tone: 'bad' };
    }
    n.own[L] = i; n.wait[i] = null; n.pc[i] += 1; return { s: n, msg: `takes lock ${L}`, tone: 'ok' };
  }
  n.own.A = n.own.A === i ? null : n.own.A; n.own.B = n.own.B === i ? null : n.own.B; n.done[i] = true;
  return { s: n, msg: 'transfers the money and releases both locks', tone: 'ok' };
}
export const isDead = (s) => s.wait[0] && s.wait[1] && s.own[s.wait[0]] === 1 && s.own[s.wait[1]] === 0;

/* ---------- page replacement ---------- */
export function paging(refs, frames, algo) {
  let mem = []; let faults = 0;
  const rows = refs.map((p, i) => {
    const hit = mem.includes(p); let out = null;
    if (hit) { if (algo === 'lru') mem = [...mem.filter((x) => x !== p), p]; } else {
      faults += 1;
      if (mem.length === frames) {
        out = mem[0];
        if (algo === 'opt') { const next = (x) => { const k = refs.indexOf(x, i + 1); return k < 0 ? Infinity : k; }; out = mem.reduce((a, b) => (next(b) > next(a) ? b : a)); }
        mem = mem.filter((x) => x !== out);
      }
      mem = [...mem, p];
    }
    return { p, hit, out, mem: [...mem] };
  });
  return { rows, faults };
}

/* ---------- garbage collection ---------- */
export const HEAP = { session: ['user'], user: [], cache: ['old1', 'old2'], old1: [], old2: [], cycA: ['cycB'], cycB: ['cycA'] };
export const ROOTS = ['session', 'cache', 'cycA'];
export function collect(roots, alive, mode) {
  const live = new Set();
  if (mode === 'trace') {
    const go = (o) => { if (live.has(o) || !alive.includes(o)) return; live.add(o); HEAP[o].forEach(go); };
    roots.forEach(go);
    return alive.filter((o) => live.has(o));
  }
  let cur = [...alive];
  for (;;) {
    const cnt = (o) => (roots.includes(o) ? 1 : 0) + cur.filter((x) => HEAP[x].includes(o)).length;
    const next = cur.filter((o) => cnt(o) > 0);
    if (next.length === cur.length) return cur;
    cur = next;
  }
}

/* ---------- TCP window (in packets of ~1460 bytes) ---------- */
export function tcpRun({ kb, rtt, mbps, lossAt, warm }) {
  const pkts = Math.ceil((kb * 1024) / 1460); const bdp = Math.max(1, ((mbps * 1e6) / 8) * (rtt / 1000) / 1460);
  let cwnd = 10; let ss = Infinity; let sent = 0; const cw = []; const setup = warm ? 0 : 2; let r = 0;
  while (sent < pkts && r < 400) {
    r += 1; cw.push(cwnd);
    sent += Math.min(cwnd, bdp);
    if (r === lossAt) { ss = Math.max(2, Math.floor(cwnd / 2)); cwnd = ss; } else if (cwnd < ss) cwnd = Math.min(cwnd * 2, ss); else cwnd += 1;
  }
  return { cw, rounds: r, setup, bdp, ms: (setup + r) * rtt };
}

/* ---------- LSM ---------- */
export const newLsm = () => ({ mem: {}, files: [], user: 0, disk: 0, v: 0 });
export const LSM_LIMIT = 4;
export function lsmPut(s, k) {
  const v = s.v + 1; let mem = { ...s.mem, [k]: v }; let { files, disk } = s; let flushed = false;
  if (Object.keys(mem).length >= LSM_LIMIT) { files = [Object.entries(mem).sort(([a], [b]) => (a < b ? -1 : 1)), ...files]; disk += LSM_LIMIT; mem = {}; flushed = true; }
  return { s: { ...s, mem, files, disk, user: s.user + 1, v }, flushed };
}
export function lsmGet(s, k, bloom) {
  if (s.mem[k]) return { v: s.mem[k], path: [{ where: 'memtable', hit: true }], reads: 0 };
  const path = [{ where: 'memtable', hit: false }]; let reads = 0;
  for (let i = 0; i < s.files.length; i++) {
    const row = s.files[i].find(([x]) => x === k);
    if (!row && bloom) { path.push({ where: `file ${i + 1}`, skip: true }); continue; }
    reads += 1; path.push({ where: `file ${i + 1}`, hit: !!row });
    if (row) return { v: row[1], path, reads };
  }
  return { v: null, path, reads };
}
export function lsmCompact(s) {
  const m = {}; [...s.files].reverse().forEach((f) => f.forEach(([k, v]) => { m[k] = v; }));
  const rows = Object.entries(m).sort(([a], [b]) => (a < b ? -1 : 1));
  return { ...s, files: rows.length ? [rows] : [], disk: s.disk + rows.length };
}
