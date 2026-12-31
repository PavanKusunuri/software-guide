/* The logic behind the simulators for lessons 138-147. Round figures chosen to show the shape, not to predict a real system. */

/* ---------- 138 bulk import ---------- */
export function importJob({ rows = 100000, chunk = 1000, workers = 1, crash = false, checkpoint = true, upsert = true, badPct = 1 }) {
  const done = crash ? 57321 : 0;                          // the row being worked on when the worker dies
  const committed = Math.floor(done / chunk) * chunk;      // only finished chunks reached the database
  const redone = checkpoint ? done - committed : done;     // the unfinished chunk, or everything so far
  const repeated = checkpoint ? 0 : committed;             // already stored, then processed again
  const rejected = Math.round((rows * badPct) / 100);
  const duplicates = upsert ? 0 : Math.round(repeated * (1 - badPct / 100));
  const chunks = Math.ceil(rows / chunk) + Math.ceil(redone / chunk);
  const ms = (chunks * 40 + (rows + redone) * 0.2) / Math.min(workers, 8);   // beyond 8 the database is the limit
  return { seconds: ms / 1000, redone, duplicates, rejected, stored: rows - rejected + duplicates, memoryKB: chunk * Math.min(workers, 8) };
}

/* ---------- 139 offline first ---------- */
export const emptyPhone = () => ({ online: false, next: 1, local: [], outbox: [], server: [], log: '' });

export function addNote(s, mode) {
  const id = s.next;
  if (mode === 'server') {
    if (!s.online) return { ...s, log: 'No network, so nothing could be saved.' };
    return { ...s, next: id + 1, local: [...s.local, { id, pending: false }], server: [...s.server, id], log: `Note ${id} saved after the server answered.` };
  }
  return { ...s, next: id + 1, local: [...s.local, { id, pending: true }], outbox: [...s.outbox, id], log: `Note ${id} is on screen and waiting in the outbox.` };
}

export function syncPhone(s, { loseReply = false, ids = true } = {}) {
  if (!s.online) return { ...s, log: 'Still offline: the outbox waits.' };
  if (!s.outbox.length) return { ...s, log: 'Nothing to send.' };
  const server = [...s.server];
  const receive = (id) => { if (!ids || !server.includes(id)) server.push(id); };
  if (loseReply) {
    receive(s.outbox[0]);
    return { ...s, server, log: `The server got note ${s.outbox[0]}, but the reply was lost, so the phone keeps it queued.` };
  }
  s.outbox.forEach(receive);
  return { ...s, server, outbox: [], local: s.local.map((n) => ({ ...n, pending: false })), log: `Sent ${s.outbox.length} in order.` };
}

/* ---------- 140 calls ---------- */
export function callModel({ people, topology, mbps = 1.5, strict = false }) {
  const others = people - 1;
  const up = topology === 'mesh' ? others * mbps : mbps;
  const down = topology === 'mcu' ? mbps : others * mbps;
  const serverIn = topology === 'mesh' ? 0 : people * mbps;
  const serverOut = topology === 'mesh' ? 0 : topology === 'sfu' ? people * others * mbps : people * mbps;
  const relayed = strict ? up + down : 0;                  // one person behind a strict firewall
  return { up, down, serverIn, serverOut, relayed, encodes: topology === 'mesh' ? others : 1, serverCodecs: topology === 'mcu' ? people * 2 : 0 };
}

/* ---------- 141 ordering ---------- */
export const STEPS = ['created', 'paid', 'shipped'];
const ORDERS = 'ABCDEFGH';
const SPEED = [1, 3, 2, 4];                                 // ticks each consumer needs per message

export function deliver({ key = 'order', partitions = 4, fail = false, retry = 'block' }) {
  let seed = 7;
  const random = () => { seed = (seed * 75 + 74) % 65537; return seed; };
  const events = STEPS.flatMap((step, s) => [...ORDERS].map((order, o) => ({ order, step, s, o })));
  const lanes = Array.from({ length: partitions }, () => []);
  for (const e of events) {
    const shop = e.o < 6 ? 0 : e.o - 5;                     // one big shop has six of the eight orders
    const p = key === 'order' ? e.o % partitions : key === 'shop' ? shop % partitions : random() % partitions;
    lanes[p].push(e);
  }
  const doneAt = new Map();
  let time = 0;
  const handled = lanes.map((lane, p) => {
    const queue = [...lane];
    const seen = [];
    let t = 0;
    let failed = !fail;
    while (queue.length) {
      const e = queue.shift();
      t += SPEED[p % SPEED.length];
      if (!failed && e.order === 'A' && e.step === 'paid') {
        failed = true;
        if (retry === 'later') { queue.push(e); continue; }  // set aside: others overtake it
        t += 6;                                              // block: wait, then try again in place
      }
      doneAt.set(`${e.order}${e.s}`, t);
      seen.push(e);
    }
    time = Math.max(time, t);
    return seen;
  });
  const broken = [...ORDERS].filter((o) => !(doneAt.get(`${o}0`) < doneAt.get(`${o}1`) && doneAt.get(`${o}1`) < doneAt.get(`${o}2`)));
  const busiest = Math.max(...lanes.map((l) => l.length)) / events.length;
  return { lanes: handled, broken, time, busiest };
}

/* ---------- 142 storage engines ---------- */
export function btree({ rows, rowBytes, page = 16384, fanout = 500 }) {
  const perLeaf = Math.max(2, Math.floor((page * 0.7) / rowBytes));
  let pages = Math.ceil(rows / perLeaf);
  let depth = 1;
  while (pages > 1) { pages = Math.ceil(pages / fanout); depth += 1; }
  return { depth, writeAmp: page / rowBytes };             // worst case: one changed row per page written
}

export function lsm({ rows, rowBytes, mode = 'leveled', bloom = true, memtable = 64e6, ratio = 10 }) {
  const levels = Math.max(1, Math.ceil(Math.log((rows * rowBytes) / memtable) / Math.log(ratio)));
  const runs = mode === 'leveled' ? levels : levels * (ratio / 2);        // sorted runs a lookup may have to check
  const writeAmp = 2 + (mode === 'leveled' ? levels * (ratio / 2) : levels);  // log + flush + compaction
  const reads = bloom ? 1 + 0.01 * (runs - 1) : runs;
  return { levels, runs, writeAmp, reads, spaceAmp: mode === 'leveled' ? 1.1 : 2 };
}

/* ---------- 143 caches ---------- */
export const CACHE_LEVELS = [
  { name: 'L1', kb: 32, ns: 1 }, { name: 'L2', kb: 1024, ns: 4 }, { name: 'L3', kb: 32768, ns: 20 }, { name: 'Memory', kb: Infinity, ns: 100 },
];

export function access({ sizeKB, pattern }) {
  const level = CACHE_LEVELS.find((l) => sizeKB <= l.kb);
  // in order, one 64-byte line serves eight 8-byte values: one slow read, then seven from L1
  const ns = pattern === 'random' ? level.ns : (7 * CACHE_LEVELS[0].ns + level.ns) / 8;
  return { level: level.name, ns };
}

/** Million increments per second, in total. */
export const counters = ({ threads, padded }) => (threads === 1 ? 1000 : padded ? 2000 : 50);

export const commitsPerSecond = (mode) => ({ none: 200000, each: 200, group: 20000 })[mode];

/* ---------- 144 plans ---------- */
export const PLANS = {
  free: { label: 'Free', price: 0, included: 10000, per1000: null, rate: 2 },
  pro: { label: 'Pro', price: 29, included: 1000000, per1000: 0.1, rate: 50 },
  business: { label: 'Business', price: 199, included: 10000000, per1000: 0.05, rate: 500 },
};

export function bill({ plan, requests, retryPct = 0, dedupe = true }) {
  const p = PLANS[plan];
  const factor = dedupe ? 1 : 1 + retryPct / 100;          // without ids, every retry is counted again
  const counted = Math.round(requests * factor);
  if (p.per1000 === null) {
    const served = Math.min(requests, Math.floor(p.included / factor));
    return { cost: p.price, counted: Math.min(counted, p.included), refused: requests - served, overcharge: 0 };
  }
  const price = (units) => p.price + (Math.max(0, units - p.included) / 1000) * p.per1000;
  return { cost: price(counted), counted, refused: 0, overcharge: price(counted) - price(requests) };
}

/* ---------- 145 rollouts ---------- */
export const WAVES = [0.01, 0.1, 0.5, 1];

export function rollout({ strategy, showsAfter, bake, kind = 'errors', auto = true, fleet = 10000 }) {
  const shows = kind === 'boot' ? 0 : showsAfter;          // a crash on start is visible at once
  const detected = shows + 2;
  const started = strategy === 'all' ? [1] : WAVES.filter((_, i) => i * bake < detected);
  const affected = Math.round(fleet * started[started.length - 1]);
  const respond = auto ? 5 : 45;                           // minutes to get the old version back
  const stuck = kind === 'boot';
  return { affected, waves: started.length, manual: stuck ? affected : 0, minutes: stuck ? null : detected - shows + respond };
}

/* ---------- 146 blockchain ---------- */
const fnv = (text) => {                                     // a toy fingerprint, not a secure hash
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (h >>> 0).toString(16).padStart(8, '0');
};
export const AMOUNTS = [5, 2, 8, 1, 4, 6];

export function chain(edited = 0) {
  let prev = '00000000';
  let broken = false;
  return AMOUNTS.map((amount, i) => {
    const stored = fnv(`${prev}|${amount}`);
    const now = i + 1 === edited ? fnv(`${prev}|${amount * 100}`) : stored;
    broken = broken || now !== stored;
    const block = { n: i + 1, amount: i + 1 === edited ? amount * 100 : amount, prev, hash: now, ok: !broken };
    prev = stored;                                          // the next block still names the old fingerprint
    return block;
  });
}

/** Chance that an attacker with share q of the power ever catches up from z blocks behind. */
export const catchUp = (q, z) => (q >= 0.5 ? 1 : (q / (1 - q)) ** z);

/* ---------- 147 capacity ---------- */
export function capacity({ peak, growthPct, servers, perServer = 500, target = 0.65, spares = 2, sale = 1, leadWeeks = 2 }) {
  const load = peak * sale;
  const needed = Math.ceil(load / (perServer * target)) + spares;
  const usable = Math.max(0, servers - spares) * perServer * target;
  const months = load >= usable ? 0 : growthPct > 0 ? Math.log(usable / load) / Math.log(1 + growthPct / 100) : Infinity;
  const orderInWeeks = months * (52 / 12) - leadWeeks;
  const series = Array.from({ length: 13 }, (_, m) => load * (1 + growthPct / 100) ** m);
  return { needed, usable, months, orderInWeeks, series };
}
