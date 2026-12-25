// Pure helpers for the URL shortener labs. No React in here, so they are easy to reason about.

const ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';

export const b62 = (n, pad = 7) => {
  let x = Math.floor(n);
  let s = '';
  do { s = ALPHABET[x % 62] + s; x = Math.floor(x / 62); } while (x > 0);
  return s.padStart(pad, '0');
};

export const unb62 = (s) => [...s].reduce((a, c) => a * 62 + ALPHABET.indexOf(c), 0);

// small deterministic random numbers, so a "run" can be repeated exactly
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 32-bit FNV-1a: a cheap stand-in for "some hash function"
export function fnv(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  // final avalanche step (from murmur3) so similar strings land far apart
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
  return h >>> 0;
}

// ---------- capacity maths ----------
export function capacity({ perMonth, readRatio, years, bytes, peak }) {
  const writeQps = perMonth / (30 * 86400);
  const readQps = writeQps * readRatio;
  const total = perMonth * 12 * years;
  const storage = total * bytes;
  let len = 1;
  while (total / 62 ** len > 0.01 && len < 12) len++; // keep the keyspace under 1% full
  return { writeQps, readQps, peakRead: readQps * peak, total, storage, len, fill: total / 62 ** len };
}

// ---------- LRU cache simulation with Zipf popularity ----------
export function zipfSampler(n, s, rand) {
  const cdf = new Float64Array(n);
  let sum = 0;
  for (let i = 0; i < n; i++) { sum += 1 / (i + 1) ** s; cdf[i] = sum; }
  return () => {
    const u = rand() * sum;
    let lo = 0; let hi = n - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (cdf[m] < u) lo = m + 1; else hi = m; }
    return lo;
  };
}

export class Lru {
  constructor(size) { this.size = size; this.map = new Map(); }
  get(k) {
    if (!this.map.has(k)) return false;
    this.map.delete(k); this.map.set(k, 1);
    return true;
  }
  put(k) {
    if (this.size <= 0) return;
    this.map.set(k, 1);
    if (this.map.size > this.size) this.map.delete(this.map.keys().next().value);
  }
}

// ---------- rate limiters, one tick = one second ----------
export const PATTERNS = {
  steady: { label: 'Steady user', note: '5 requests every second.', at: () => 5 },
  burst: { label: 'Short burst', note: 'Quiet, then 40 requests in one second (a page loads many links).', at: (t) => (t === 8 ? 40 : 2) },
  abuse: { label: 'Scraper', note: '30 requests every second, nonstop.', at: () => 30 },
  edge: { label: 'Window-edge trick', note: 'Sends 10 at the end of one window and 10 at the start of the next.', at: (t) => (t % 10 === 9 || t % 10 === 0 ? 10 : 0) },
};

export function runLimiter({ algo, pattern, capacity: cap, refill, seconds = 30 }) {
  const at = PATTERNS[pattern].at;
  const rows = [];
  let tokens = cap;
  let used = 0;
  for (let t = 0; t < seconds; t++) {
    const want = at(t);
    let ok;
    if (algo === 'bucket') {
      tokens = Math.min(cap, tokens + refill);
      ok = Math.min(want, Math.floor(tokens));
      tokens -= ok;
    } else {
      if (t % 10 === 0) used = 0; // a fixed window of 10 seconds, limit = capacity
      ok = Math.min(want, Math.max(0, cap - used));
      used += ok;
    }
    rows.push({ t, want, ok, no: want - ok, level: algo === 'bucket' ? tokens : cap - used });
  }
  return rows;
}

// ---------- consistent hashing ring ----------
export function buildRing(servers, vnodes) {
  const pts = [];
  servers.forEach((s) => {
    for (let v = 0; v < vnodes; v++) pts.push({ s, pos: fnv(`${s}#${v}`) / 4294967296 });
  });
  return pts.sort((a, b) => a.pos - b.pos);
}

export function ownerOf(ring, pos) {
  for (const p of ring) if (p.pos >= pos) return p.s;
  return ring[0].s; // wrap around the ring
}

export const KEYS = Array.from({ length: 240 }, (_, i) => ({ id: i, key: b62(fnv(`key-${i}`), 6), pos: fnv(`k${i}`) / 4294967296 }));
