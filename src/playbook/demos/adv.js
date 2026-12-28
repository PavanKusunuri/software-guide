/* Pure logic behind the advanced demos, kept apart from the UI so it can be checked on its own. */
export function hash32(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
  return h >>> 0;
}
export const HUES = ['#4cc9f0', '#ff7a59', '#3ddc84', '#b57bff', '#f5c542', '#ff6fb5', '#6a8dff', '#2dd4bf'];

export function buildRing(servers, vnodes) {
  return servers.flatMap((s) => Array.from({ length: vnodes }, (_, i) => ({ at: hash32(`server-${s}#${i}`), server: s }))).sort((a, b) => a.at - b.at);
}
export function ownerOf(ring, h) {
  let lo = 0; let hi = ring.length;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (ring[mid].at < h) lo = mid + 1; else hi = mid; }
  return ring[lo % ring.length].server;
}

/* ---------- Raft (messages are instant; timing is driven by the buttons) ---------- */
export const newRaft = () => ({
  nodes: Array.from({ length: 5 }, (_, id) => ({ id, up: true, term: 0, role: 'follower', log: [], commit: 0, votedFor: null })),
  split: false, next: 1,
});
const side = (r, id) => (r.split ? (id < 2 ? 'a' : 'b') : 'all');
export const reach = (r, a, b) => r.nodes[a].up && r.nodes[b].up && side(r, a) === side(r, b);
const clone = (r) => ({ ...r, nodes: r.nodes.map((n) => ({ ...n, log: [...n.log] })) });
const lastTerm = (n) => (n.log.length ? n.log[n.log.length - 1].term : 0);
const newer = (a, b) => lastTerm(a) > lastTerm(b) || (lastTerm(a) === lastTerm(b) && a.log.length >= b.log.length);

function replicate(r, L) {
  let have = 0;
  for (const n of r.nodes) {
    if (!reach(r, L.id, n.id)) continue;
    if (n.term > L.term) { L.role = 'follower'; L.term = n.term; L.votedFor = null; return false; }
    if (n.term < L.term) { n.term = L.term; n.votedFor = null; }
    if (n !== L) { n.role = 'follower'; n.log = [...L.log]; }
    have += 1;
  }
  const majority = have >= 3;
  if (majority && lastTerm(L) === L.term) L.commit = L.log.length;
  for (const n of r.nodes) if (reach(r, L.id, n.id)) n.commit = Math.max(n.commit, Math.min(L.commit, n.log.length));
  return majority;
}
export const leaders = (r) => r.nodes.filter((n) => n.up && n.role === 'leader');
export function heartbeat(r0) {
  const r = clone(r0);
  [...leaders(r)].sort((a, b) => b.term - a.term).forEach((L) => { if (L.role === 'leader') replicate(r, L); });
  return r;
}
export function elect(r0, id) {
  const r = clone(r0); const c = r.nodes[id];
  if (!c.up) return { r, votes: 0, won: false };
  c.term = Math.max(...r.nodes.filter((n) => reach(r, id, n.id)).map((n) => n.term)) + 1;
  c.role = 'candidate'; c.votedFor = id;
  let votes = 0;
  for (const n of r.nodes) {
    if (!reach(r, id, n.id)) continue;
    if (n !== c) { n.term = c.term; n.votedFor = null; n.role = 'follower'; }
    if (n === c || newer(c, n)) { n.votedFor = id; votes += 1; }
  }
  const won = votes >= 3;
  c.role = won ? 'leader' : 'follower';
  if (won) replicate(r, c);
  return { r, votes, won };
}
export function clientWrite(r0, id) {
  const r = clone(r0); const L = r.nodes[id];
  if (!L.up || L.role !== 'leader') return { r, ok: false, reason: 'not a leader' };
  L.log.push({ term: L.term, v: `x=${r.next}` }); r.next += 1;
  const ok = replicate(r, L);
  return { r, ok, reason: ok ? '' : 'no majority' };
}
export function setUp(r0, id, up) {
  const r = clone(r0); const n = r.nodes[id]; n.up = up; n.role = 'follower';
  return heartbeat(r);
}
export const setSplit = (r0, split) => heartbeat({ ...clone(r0), split });

/* ---------- gossip ---------- */
export function gossipRound(informed, fanout, loss, rand) {
  const next = [...informed]; let msgs = 0; const n = informed.length;
  informed.forEach((known, i) => {
    if (!known) return;
    for (let f = 0; f < fanout; f++) { let j = Math.floor(rand() * (n - 1)); if (j >= i) j += 1; msgs += 1; if (rand() >= loss) next[j] = true; }
  });
  return { next, msgs };
}

/* ---------- expand / contract migration ---------- */
export const MIG_STEPS = {
  add: '➕ Add new column', dual: '✍️ Deploy: write both columns', backfill: '🚚 Backfill old rows',
  readNew: '👓 Deploy: read the new column', stopOld: '✂️ Deploy: stop writing the old column', drop: '🗑️ Drop the old column',
};
export function migrate(done, step) {
  const has = (s) => done.includes(s);
  const bad = (msg) => ({ ok: false, msg });
  if (step === 'add') return { ok: true, msg: 'New empty column. Old code ignores it.' };
  if (step === 'dual') return has('add') ? { ok: true, msg: 'New and changed rows are now correct in both columns.' } : bad('Writes fail: the new column does not exist.');
  if (step === 'backfill') {
    if (!has('add')) return bad('The new column does not exist yet.');
    if (has('drop')) return bad('The old column is gone. There is nothing left to copy.');
    return has('dual') ? { ok: true, msg: 'Old rows copied in small batches. Both columns match.' } : bad('Rows written after the copy will be missing the new value, because nobody writes both yet.');
  }
  if (step === 'readNew') {
    if (!has('add')) return bad('Reads fail: the new column does not exist.');
    if (!has('dual')) return bad('New sign-ups show an empty name, because nobody writes the new column.');
    return has('backfill') ? { ok: true, msg: 'Users see the same data from the new column. The old one is still correct, so you can roll back.' } : bad('Older users see an empty name, because their rows were never copied.');
  }
  if (step === 'stopOld') return has('readNew') && has('dual') ? { ok: true, msg: 'The old column is now frozen. Nothing reads it.' } : bad('Code that still reads the old column now shows stale data.');
  return has('stopOld') ? { ok: true, msg: 'Migration finished. Users noticed nothing.' } : bad('Running code still uses the old column. Every one of those requests fails.');
}
