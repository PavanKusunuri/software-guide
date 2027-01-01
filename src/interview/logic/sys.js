/* Pure logic behind the system design demos */
import { sha256 } from '../../security/util.js';

/* ---------- estimation (1 day = 100,000 s on purpose, like in the lesson) ---------- */
export function estimate({ dau, writes, reads, kb, viewKb, years }) {
  const w = (dau * writes) / 1e5; const r = (dau * reads) / 1e5; const peak = 3;
  const dayBytes = dau * writes * kb * 1e3;
  return { w, r, wPeak: w * peak, rPeak: r * peak, ratio: w ? r / w : Infinity, dayBytes, total: dayBytes * 365 * years * 3, egress: r * peak * viewKb * 1e3, servers: Math.max(2, Math.ceil(((w + r) * peak) / 1000 / 0.6)) };
}
export const bytes = (b) => { const u = ['B', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB']; let i = 0; while (b >= 1000 && i < 6) { b /= 1000; i += 1; } return `${b >= 100 ? Math.round(b) : +b.toFixed(1)} ${u[i]}`; };
export function advice(e, { kb }) {
  const a = [];
  if (e.rPeak + e.wPeak < 1000) a.push(['ok', '**Keep it simple.** One database and two small servers (for safety) are enough. Say so with confidence.']);
  if (e.ratio >= 20 && e.rPeak >= 1000) a.push(['', `**Cache hard.** ${Math.round(e.ratio)} reads for every write.`]);
  if (e.ratio < 1) a.push(['', '**Writes dominate.** Batch them, put a queue in front, consider an LSM-based store.']);
  if (e.rPeak >= 5000) a.push(['', '**Read replicas** behind the cache.']);
  if (e.wPeak >= 5000) a.push(['', '**Partition the database.** One primary will not take this many writes.']);
  if (kb >= 100) a.push(['', '**Object storage** for the files, only metadata in the database.']);
  else if (e.total >= 1e13) a.push(['', '**Partition by size:** this is too much for one database server.']);
  if (e.egress >= 1e9) a.push(['', `**CDN.** ${bytes(e.egress)}/s at peak is not something to serve yourself.`]);
  return a;
}

/* ---------- hash ring ---------- */
export function h32(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
  return h >>> 0;
}
export const KEYS = Array.from({ length: 1000 }, (_, i) => `user:${i}`);
export const ring = (servers, v) => servers.flatMap((s) => Array.from({ length: v }, (_, i) => ({ p: h32(`${s}#${i}`), s }))).sort((a, b) => a.p - b.p);
export function owners(servers, v) {
  const r = ring(servers, v);
  return KEYS.map((k) => { const h = h32(k); let lo = 0; let hi = r.length; while (lo < hi) { const m = (lo + hi) >> 1; if (r[m].p < h) lo = m + 1; else hi = m; } return r[lo % r.length].s; });
}
export const ownersMod = (servers) => KEYS.map((k) => servers[h32(k) % servers.length]);
export const movedPct = (a, b) => (a.filter((x, i) => x !== b[i]).length / a.length) * 100;

/* ---------- short links ---------- */
const AB = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
export const encode = (n) => { let x = BigInt(n); if (x === 0n) return '0'; let o = ''; while (x > 0n) { o = AB[Number(x % 62n)] + o; x /= 62n; } return o; };
const SPACE = 62n ** 7n; const MUL = 1580030173n;       // no common factor with 62, so this is reversible
export const scramble = (n) => (BigInt(n) * MUL) % SPACE;
export const space = (len) => 62 ** len;
export const expectedCollisions = (len, n) => (n * n) / (2 * space(len));

/* ---------- notifications ---------- */
export const CHANNELS = [{ id: 'push', l: 'Push', icon: '📱' }, { id: 'email', l: 'Email', icon: '📧' }, { id: 'sms', l: 'SMS', icon: '💬' }];
export function notify({ prefs, down, seen, event }) {
  const keys = new Set(seen);
  const rows = CHANNELS.map((c) => {
    const key = `${event}:${c.id}`;
    if (!prefs[c.id]) return { ...c, status: 'skipped', tone: '', why: 'The user turned this channel off. Reason saved.' };
    if (keys.has(key)) return { ...c, status: 'duplicate', tone: 'warn', why: `Key ${key} already exists, so it is ignored.` };
    if (down[c.id]) return { ...c, status: 'dead-letter', tone: 'bad', why: 'Provider down: tried 5 times with growing pauses, then moved to the dead-letter queue.' };
    keys.add(key);
    return { ...c, status: 'sent', tone: 'ok', why: `Saved as ${key} and accepted by the provider.` };
  });
  return { rows, seen: [...keys] };
}
/** A login code joins behind a campaign of 5 million mails, sent at 2,000 per second. */
export const codeDelay = (shared, mails = 5e6, rate = 2000) => (shared ? mails / rate : 0.5);

/* ---------- autocomplete ---------- */
export const PHRASES = { cat: 95, car: 90, care: 70, 'car rental': 66, 'cat food': 62, cake: 58, 'cake recipe': 54, camera: 50, card: 40, 'cat videos': 38, career: 36, canada: 33, 'car wash': 30, cable: 24, cactus: 12, coffee: 88, 'coffee near me': 60, cricket: 85, 'cricket score': 83, dog: 60, 'dog food': 44, weather: 99, 'weather tomorrow': 77, web: 20 };
export function buildTrie(counts, k = 5) {
  const root = { kids: {}, top: [], end: null };
  Object.entries(counts).sort((a, b) => b[1] - a[1]).forEach(([p, n]) => {
    let node = root;
    for (const ch of p) { node.kids[ch] ??= { kids: {}, top: [], end: null }; node = node.kids[ch]; if (node.top.length < k) node.top.push([p, n]); }
    node.end = [p, n];
  });
  return root;
}
export function suggest(root, prefix, stored) {
  let node = root; let visited = 0;
  for (const ch of prefix) { node = node.kids[ch]; if (!node) return { list: [], visited }; visited += 1; }
  if (stored) return { list: node.top, visited };
  const all = []; const todo = [node]; visited -= 1;
  while (todo.length) { const x = todo.pop(); visited += 1; if (x.end) all.push(x.end); todo.push(...Object.values(x.kids)); }
  return { list: all.sort((a, b) => b[1] - a[1]).slice(0, 5), visited };
}

/* ---------- crawler ---------- */
const WEB = { 'shop.com': 14, 'news.org': 6, 'blog.net': 5 };
export function links(url) {
  const [host, p] = url.split('/'); const n = Number(p);
  if (host === 'cal.org') return [`cal.org/${n + 1}`];                     // “next month”, for ever
  const out = [];
  for (let i = 1; i <= 4; i += 1) out.push(`${host}/${(n * 3 + i) % WEB[host]}`);
  if (n === 0) out.push('news.org/0', 'blog.net/0', 'cal.org/1');
  return out;
}
export const crawlStart = (o) => ({ ...o, tick: 0, frontier: [{ u: 'shop.com/0', d: 0 }], seen: ['shop.com/0'], fetched: [], last: [], worst: 0, dropped: 0 });
export function crawl(s, workers = 6) {
  const take = []; const rest = []; const busy = {};
  s.frontier.forEach((x) => { const h = x.u.split('/')[0]; if (take.length < workers && !(s.polite && busy[h])) { busy[h] = (busy[h] || 0) + 1; take.push(x); } else rest.push(x); });
  const seen = new Set(s.seen); let dropped = s.dropped;
  take.forEach((x) => links(x.u).forEach((u) => {
    if (s.dedupe && seen.has(u)) return;
    if (s.limit && x.d + 1 > 6) { dropped += 1; return; }
    seen.add(u); if (rest.length < 3000) rest.push({ u, d: x.d + 1 });
  }));
  return { ...s, tick: s.tick + (take.length ? 1 : 0), frontier: rest, seen: [...seen], fetched: [...s.fetched, ...take.map((x) => x.u)], last: take.map((x) => x.u), worst: Math.max(s.worst, 0, ...Object.values(busy)), dropped };
}

/* ---------- file chunks ---------- */
export function chunk(text, mode, size = 32) {
  const out = []; let from = 0;
  for (let i = 0; i < text.length; i += 1) {
    const len = i - from + 1;
    const cut = mode === 'fixed' ? len === size : (len >= 12 && h32(text.slice(i - 3, i + 1)) % 20 === 0) || len === 96;
    if (cut) { out.push(text.slice(from, i + 1)); from = i + 1; }
  }
  if (from < text.length) out.push(text.slice(from));
  return out.map((t) => ({ t, h: sha256(t).slice(0, 6) }));
}

/* ---------- LSM store ---------- */
export const DEL = '🪦';
export const lsmStart = () => ({ mem: {}, files: [], n: 0, id: 0, note: 'Empty store.' });
export function lsmPut(s, k, v) {
  const mem = { ...s.mem, [k]: v }; const n = { ...s, mem, note: `${v === DEL ? 'Tombstone for' : 'Wrote'} ${k}: appended to the log, then added to the memtable.` };
  if (Object.keys(mem).length < 4) return n;
  return { ...n, mem: {}, id: s.id + 1, files: [{ id: s.id + 1, data: Object.fromEntries(Object.entries(mem).sort(([a], [b]) => (a < b ? -1 : 1))) }, ...s.files], note: `The memtable is full (4 keys), so it was written to disk as sorted file ${s.id + 1}.` };
}
export function lsmGet(s, k, bloom) {
  const path = []; let disk = 0;
  const end = (v) => ({ path, disk, value: v === DEL || v === undefined ? null : v, tomb: v === DEL });
  if (k in s.mem) { path.push({ t: 'memtable: found', tone: 'ok' }); return end(s.mem[k]); }
  path.push({ t: 'memtable: no' });
  for (const f of s.files) {
    const has = k in f.data;
    if (bloom && !has) { path.push({ t: `file ${f.id}: Bloom filter says no, skipped`, tone: 'on' }); continue; }
    disk += 1; path.push({ t: `file ${f.id}: read from disk, ${has ? 'found' : 'not there'}`, tone: has ? 'ok' : 'warn' });
    if (has) return end(f.data[k]);
  }
  return end(undefined);
}
export function lsmCompact(s) {
  if (!s.files.length) return s;
  const merged = Object.assign({}, ...[...s.files].reverse().map((f) => f.data));
  const before = s.files.reduce((a, f) => a + Object.keys(f.data).length, 0);
  const data = Object.fromEntries(Object.entries(merged).filter(([, v]) => v !== DEL).sort(([a], [b]) => (a < b ? -1 : 1)));
  return { ...s, id: s.id + 1, files: [{ id: s.id + 1, data }], note: `Merged ${s.files.length} file(s): ${before} entries became ${Object.keys(data).length}. Old values and tombstones are gone.` };
}

/* ---------- operational transformation (two inserts) ---------- */
export const ins = (t, op) => t.slice(0, op.pos) + op.ch + t.slice(op.pos);
export const shift = (op, other) => (other.pos < op.pos || (other.pos === op.pos && other.user < op.user) ? { ...op, pos: op.pos + 1 } : op);
export function collab(text, a, b, ot) {
  const a1 = ins(text, a); const b1 = ins(text, b);
  const bForA = ot ? shift(b, a) : b; const aForB = ot ? shift(a, b) : a;
  return { a1, b1, bForA, aForB, a2: ins(a1, bForA), b2: ins(b1, aForB) };
}
