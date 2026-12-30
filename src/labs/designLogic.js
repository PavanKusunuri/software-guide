/* Pure logic behind the case-study labs. No React in here. */

/* ---------- URL shortener ---------- */
const B62 = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
export const space = (len) => 62 ** len;
export function base62(n, len = 0) { let x = BigInt(n); let s = ''; do { s = B62[Number(x % 62n)] + s; x /= 62n; } while (x > 0n); return s.padStart(len, '0'); }
const MULT = 387420489n * 2n + 5n; // odd and not divisible by 31, so it has an inverse mod 62^n
export const scramble = (n, len) => base62((BigInt(n) * MULT + 987654321n) % (62n ** BigInt(len)), len);
export const randomCode = (len, rnd) => Array.from({ length: len }, () => B62[Math.floor(rnd() * 62)]).join('');
/** Expected number of colliding inserts when k random codes are drawn from N. */
export const expectedCollisions = (k, N) => k - N * (1 - Math.exp(-k / N));

/* ---------- Google Docs: operational transformation ---------- */
/** ops: {t:'i', p, c, by} insert before p | {t:'d', p} delete at p */
export const apply = (doc, op) => (!op ? doc : op.t === 'i' ? doc.slice(0, op.p) + op.c + doc.slice(op.p) : doc.slice(0, op.p) + doc.slice(op.p + 1));
export const applyAll = (doc, ops) => ops.reduce(apply, doc);
/** Rewrite a so that it does the same thing after b has been applied. aFirst breaks ties. */
export function transform(a, b, aFirst) {
  if (!a || !b) return a;
  if (b.t === 'i') return a.p > b.p || (a.p === b.p && !(a.t === 'i' && aFirst)) ? { ...a, p: a.p + 1 } : a;
  if (a.t === 'd' && a.p === b.p) return null; // both deleted the same letter
  return a.p > b.p ? { ...a, p: a.p - 1 } : a;
}
/** Two lists written against the same document → each rewritten to follow the other. */
export function transformLists(A, B) {
  let b = [...B]; const outA = [];
  for (let a of A) { const nb = []; for (const y of b) { nb.push(transform(y, a, false)); a = transform(a, y, true); } outA.push(a); b = nb; }
  return [outA, b];
}
/** Typing in a text box → operations (common prefix and suffix stay). */
export function diffOps(from, to) {
  let s = 0; while (s < from.length && s < to.length && from[s] === to[s]) s++;
  let e = 0; while (e < from.length - s && e < to.length - s && from[from.length - 1 - e] === to[to.length - 1 - e]) e++;
  return [...Array.from({ length: from.length - e - s }, () => ({ t: 'd', p: s })), ...[...to.slice(s, to.length - e)].map((c, i) => ({ t: 'i', p: s + i, c }))];
}

/* ---------- Typeahead ---------- */
export function buildTrie(entries, k = 5) {
  const root = { kids: {}, top: [] }; let nodes = 1;
  [...entries].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).forEach(([w, n]) => { let x = root; if (x.top.length < k) x.top.push([w, n]); for (const c of w) { if (!x.kids[c]) { x.kids[c] = { kids: {}, top: [] }; nodes++; } x = x.kids[c]; if (x.top.length < k) x.top.push([w, n]); } });
  return { root, nodes };
}
export function lookup(trie, prefix) { let x = trie.root; let steps = 0; for (const c of prefix) { x = x.kids[c]; steps++; if (!x) return { top: [], steps }; } return { top: x.top, steps }; }
export const scan = (entries, prefix, k = 5) => entries.filter(([w]) => w.startsWith(prefix)).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, k);

/* ---------- Web crawler ---------- */
export const SITES = [{ h: 'news.example', pages: 30, slow: 1 }, { h: 'shop.example', pages: 60, slow: 1 }, { h: 'tiny-blog.example', pages: 12, slow: 1 }, { h: 'calendar.example', pages: Infinity, slow: 1 }];
export function crawlNew() { return { t: 0, front: SITES.map((s) => ({ h: s.h, url: 0 })), seen: new Set(SITES.map((s) => `${s.h}/0`)), done: {}, last: {}, now: {}, dup: 0, fetched: 0, wasted: 0, down: {} }; }
/** One tick = 1 s. Every worker fetches one page. */
export function crawlStep(s0, { workers, polite, dedupe, cap }) {
  const s = { ...s0, t: s0.t + 1, front: [...s0.front], seen: new Set(s0.seen), done: { ...s0.done }, last: { ...s0.last }, now: {}, down: { ...s0.down } };
  for (let w = 0; w < workers; w++) {
    const i = s.front.findIndex((u) => !polite || (s.last[u.h] !== s.t)); if (i < 0) break;
    const [u] = s.front.splice(i, 1); const site = SITES.find((x) => x.h === u.h); s.last[u.h] = s.t; s.now[u.h] = (s.now[u.h] || 0) + 1; s.fetched++;
    if (u.again) s.wasted++; else s.done[u.h] = (s.done[u.h] || 0) + 1;
    // each page links to the next two pages and back to the home page
    [u.url * 2 + 1, u.url * 2 + 2, 0].forEach((n) => { if (n >= site.pages || (cap && n >= cap)) return; const key = `${u.h}/${n}`; const old = s.seen.has(key); if (old) s.dup++; if (old && dedupe) return; if (s.front.length < 4000) s.front.push({ h: u.h, url: n, again: old }); s.seen.add(key); });
  }
  Object.entries(s.now).forEach(([h, n]) => { if (n > 3) s.down[h] = (s.down[h] || 0) + 1; });
  return s;
}

/* ---------- Notifications ---------- */
export function notifyNew() { return { t: 0, id: 0, hi: [], lo: [], retry: [], dlq: [], sent: 0, dupes: 0, delivered: new Set(), otpWait: [], ok: 0 }; }
export const enqueue = (s, kind, n, split) => { const add = Array.from({ length: n }, (_, i) => ({ id: s.id + i, kind, born: s.t, tries: 0 })); const q = split && kind === 'otp' ? 'hi' : 'lo'; return { ...s, id: s.id + n, [q]: [...s[q], ...add] }; };
/** One tick: the provider accepts `rate` messages. lost = accepted, but our answer got lost, so we retry. */
export function notifyStep(s0, { rate, down, lost, dedupe, max = 4 }, rnd) {
  const s = { ...s0, t: s0.t + 1, delivered: new Set(s0.delivered), otpWait: [...s0.otpWait], dlq: [...s0.dlq] };
  const due = s.retry.filter((m) => m.at <= s.t); s.retry = s.retry.filter((m) => m.at > s.t);
  const line = [...s.hi, ...due.filter((m) => m.kind === 'otp'), ...due.filter((m) => m.kind !== 'otp'), ...s.lo]; const now = line.slice(0, rate); const left = new Set(line.slice(rate).map((m) => m.id));
  s.hi = s.hi.filter((m) => left.has(m.id)); s.lo = s.lo.filter((m) => left.has(m.id)); s.retry = [...s.retry, ...due.filter((m) => left.has(m.id))];
  now.forEach((m) => {
    const again = () => { const tries = m.tries + 1; if (tries >= max) s.dlq.push({ ...m, tries }); else s.retry.push({ ...m, tries, at: s.t + 2 ** tries + Math.floor(rnd() * 2) }); };
    if (down) { again(); return; }
    if (s.delivered.has(m.id)) { if (dedupe) s.ok++; else { s.dupes++; s.sent++; } } else { s.delivered.add(m.id); s.sent++; if (m.kind === 'otp') s.otpWait.push(s.t - m.born); }
    if (rnd() < lost) again();
  });
  return s;
}

/* ---------- Dropbox: chunking ---------- */
export function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16).padStart(8, '0'); }
export const chunkFixed = (text, size = 32) => { const out = []; for (let i = 0; i < text.length; i += size) out.push(text.slice(i, i + size)); return out; };
/** Cut where a hash of the last 8 characters ends in zeros, so the cut depends only on nearby content. */
export function chunkByContent(text, { win = 8, mask = 31, min = 12, max = 80 } = {}) {
  const out = []; let start = 0;
  for (let i = 0; i < text.length; i++) { const len = i - start + 1; if (len < min) continue; const h = parseInt(hash(text.slice(i - win + 1, i + 1)), 16); if (((h ^ (h >>> 15)) & mask) === 0 || len >= max) { out.push(text.slice(start, i + 1)); start = i + 1; } }
  if (start < text.length) out.push(text.slice(start)); return out;
}
export function upload(oldChunks, chunks) { const have = new Set(oldChunks.map(hash)); let bytes = 0; const marks = chunks.map((c) => { const isNew = !have.has(hash(c)); if (isNew) { bytes += c.length; have.add(hash(c)); } return isNew; }); return { bytes, marks }; }
