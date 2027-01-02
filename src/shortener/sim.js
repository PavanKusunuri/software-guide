// Teaching model of a URL shortener. Every per-server number here is an assumption
// (see ASSUMPTIONS in data.js). Everything in this file is pure: (config, state) -> numbers.
// The UI owns the clock.

export const CAP = {
  edge: 50_000, // redirects/s per edge node
  lb: 100_000, // requests/s per load balancer
  api: 4000, // requests/s per app server
  cache: 50_000, // lookups/s per cache node
  dbWrite: 5000, // writes/s per shard primary
  dbRead: 10_000, // reads/s per database copy
  counter: 10_000, // IDs/s from one central counter
  queue: 50_000, // click events/s per queue broker
  worker: 5000, // click events/s per analytics worker
};

export const MODEL = {
  peak: 3, // busiest second compared with the daily average
  repeat: 0.25, // share of clicks from a browser that has followed the same link before
  edgeHit: 0.7, // share of ordinary clicks an edge cache can answer
  edgeHotHit: 0.99, // the same, for one very popular link
  hit: 0.95, // cache hit ratio when warm
  years: 5, // how long links are kept when counting storage and used codes
  recordBytes: 500,
  viralX: 2, // extra clicks on one link, as a multiple of all normal traffic
  spamX: 40, // bot creations, as a multiple of normal creations
  tickS: 5, // simulated seconds per tick
  failoverS: 30, // time to promote a database replica
  rewarmS: 60, // time for an emptied cache slice to refill
  healS: 60, // time to boot a replacement server
  blockS: 300, // how long IDs already handed to app servers last without the key service
  eventS: 600, // how long a viral link or a spam attack lasts
};

// max = how many squares the diagram draws. With more servers, one square is a slice of the fleet.
export const TIERS = {
  edge: { name: 'Edge cache', one: 'edge node', icon: '🌍', max: 8, cols: 4, price: 0.5 },
  lb: { name: 'Load balancer', one: 'load balancer', icon: '🚦', max: 4, cols: 4, price: 0.3 },
  api: { name: 'App servers', one: 'app server', icon: '🖥️', max: 12, cols: 6, price: 0.2 },
  keys: { name: 'Key service', one: 'key server', icon: '🔢', max: 4, cols: 4, price: 0.2 },
  cache: { name: 'Redirect cache', one: 'cache node', icon: '⚡', max: 8, cols: 4, price: 0.6 },
  db: { name: 'Link database', one: 'database server', icon: '🗄️', max: 6, cols: 6, price: 1.2 },
  queue: { name: 'Click queue', one: 'queue broker', icon: '📨', max: 4, cols: 4, price: 0.5 },
  worker: { name: 'Click workers', one: 'click worker', icon: '📊', max: 12, cols: 6, price: 0.2 },
};
export const TIER_IDS = Object.keys(TIERS);
export const LIMITS = { day: [100_000, 20_000_000_000], ratio: [10, 1000], n: [1, 2000] };
const STORAGE_TB_MONTH = 100;
const HOURS = 730;

const pass = (cap, load) => (load <= 0 ? 1 : Math.min(1, cap / load));
const ratio = (load, cap) => (load <= 0 ? 0 : cap <= 0 ? 2 : load / cap);

function lat(base, u) {
  const q = base / (1 - Math.min(u, 0.9));
  return Math.min(5000, u > 1 ? q * (1 + (u - 1) * 3) : q);
}

export const used = (tier, cfg) =>
  tier === 'edge' ? cfg.edge
    : tier === 'keys' ? cfg.strategy === 'counter' || cfg.strategy === 'ranges'
      : tier === 'cache' ? cfg.cache
        : tier === 'queue' || tier === 'worker' ? cfg.analytics === 'queue'
          : true;

// a single central counter cannot be multiplied: that is its weakness
export const countOf = (tier, cfg) => (tier === 'keys' && cfg.strategy === 'counter' ? 1 : cfg.n[tier]);
export const blocksOf = (tier, cfg) => Math.min(countOf(tier, cfg), TIERS[tier].max);
export const copiesOf = (cfg) => 1 + cfg.replicas;
export const tierName = (tier, cfg) => (tier === 'keys' && cfg.strategy === 'counter' ? 'Central counter' : TIERS[tier].name);

export const blockKeys = (tier, cfg) => {
  const b = blocksOf(tier, cfg);
  if (tier !== 'db') return Array.from({ length: b }, (_, i) => `${tier}:${i}`);
  return Array.from({ length: b }, (_, i) => Array.from({ length: copiesOf(cfg) }, (__, m) => `db:${i}:${m}`)).flat();
};
export const downCount = (tier, cfg, st) => blockKeys(tier, cfg).filter((k) => st.down[k]).length;
export const primaryOf = (i, cfg, st) => ((st.primary[i] ?? 0) < copiesOf(cfg) ? st.primary[i] ?? 0 : 0);

function upShare(tier, cfg, st) {
  const b = blocksOf(tier, cfg);
  let up = 0;
  for (let i = 0; i < b; i++) if (!st.down[`${tier}:${i}`]) up++;
  return up / b;
}

// ---------- short codes ----------
export const space = (length) => 62 ** length;
export const storedLinks = (cfg) => (cfg.day / cfg.ratio) * 365 * MODEL.years;
const picksAtRandom = (cfg) => cfg.strategy === 'random' || cfg.strategy === 'hash';
// chance that a freshly picked code is already taken, once five years of links are stored
export const collision = (cfg) => (picksAtRandom(cfg) ? Math.min(1, storedLinks(cfg) / space(cfg.length)) : 0);

export const freshState = () => ({
  down: {}, // 'api:3' or 'db:1:0' -> true
  primary: {}, // db square -> which copy is primary
  promote: {}, // db square -> seconds of failover left
  heal: {}, // down key -> seconds spent down (auto-heal)
  warm: 1, // share of the cache holding useful data
  backlog: 0, // click events waiting to be counted
  keyLeft: MODEL.blockS, // seconds of codes left if the key service is gone
  viral: 0, // seconds left of a viral link
  spam: 0, // seconds left of a spam attack
  dnsDown: false,
});

export function evaluate(cfg, st, jitter = 1) {
  const M = MODEL;
  const dns = st.dnsDown;
  const reads = ((cfg.day * jitter) / 86400) * M.peak;
  const newLinks = reads / cfg.ratio;
  const viral = st.viral > 0 ? reads * M.viralX : 0;
  const clicks = reads + viral;
  const spam = st.spam > 0 ? newLinks * M.spamX : 0;
  // with a 301 the browser remembers the answer, so a repeat click never reaches you
  const browser = cfg.code === 301 ? M.repeat : 0;
  const sent = dns ? 0 : clicks * (1 - browser);
  const hotSent = dns ? 0 : viral * (1 - browser);

  const cap = (tier, each) => countOf(tier, cfg) * upShare(tier, cfg, st) * each;

  // ---- edge cache answers a share of redirects before they reach you
  const edgeFrac = cfg.edge && sent > 0 ? Math.min(1, cap('edge', CAP.edge) / sent) : 0;
  const edgeNormal = (sent - hotSent) * edgeFrac * M.edgeHit;
  const edgeHot = hotSent * edgeFrac * M.edgeHotHit;
  const edgeServed = edgeNormal + edgeHot;
  const originNormal = sent - hotSent - edgeNormal;
  const originHot = hotSent - edgeHot;

  // ---- front door: a rate limiter refuses nearly all bot requests cheaply
  const spamThrough = cfg.limiter ? spam * 0.01 : spam;
  const creates = dns ? 0 : newLinks + spamThrough;
  const refused = dns ? 0 : spam - spamThrough;
  const lbLoad = originNormal + originHot + creates + refused;
  const lbPass = pass(cap('lb', CAP.lb), lbLoad);
  const apiLoad = (originNormal + originHot + creates + refused * 0.1) * lbPass;
  const apiPass = pass(cap('api', CAP.api), apiLoad);
  const a = lbPass * apiPass;

  // ---- redirect cache. Codes are spread over nodes, so one viral code lands on one node
  const normal = a * originNormal;
  const hot = a * originHot * (cfg.hotCache ? 0.001 : 1); // app servers may keep hot codes in memory
  const nodes = cfg.cache ? countOf('cache', cfg) * upShare('cache', cfg, st) : 0;
  let normalMiss = normal;
  let hotOverflow = hot;
  let hit = 0;
  let cacheUtil = cfg.cache ? ratio(normal + hot, 0) : 0;
  if (nodes > 0) {
    const perNode = normal / nodes;
    const hotNode = perNode + hot;
    const normalHits = normal * pass(CAP.cache, perNode) * M.hit * st.warm;
    const hotServed = hot * pass(CAP.cache, hotNode);
    normalMiss = normal - normalHits;
    hotOverflow = hot - hotServed;
    hit = normal + hot > 0 ? (normalHits + hotServed) / (normal + hot) : 1;
    cacheUtil = ratio(hot > 1 ? hotNode : perNode, CAP.cache);
  }

  // ---- database: shards, each with a primary and optional replicas
  const check = picksAtRandom(cfg);
  const p = collision(cfg);
  const tries = 1 / (1 - Math.min(p, 0.95));
  const clickWrites = cfg.analytics === 'inline' ? a * (originNormal + originHot) : 0;
  const dbReads = normalMiss + (check ? a * creates * tries : 0);
  const dbWrites = a * creates + clickWrites;
  const blocks = blocksOf('db', cfg);
  const perBlock = cfg.n.db / blocks;
  const copies = copiesOf(cfg);
  const aliveIn = (i) => Array.from({ length: copies }, (_, m) => m).filter((m) => !st.down[`db:${i}:${m}`]).length;
  let writePass = 0;
  let readPass = 0;
  let dbU = 0;
  let noPrimary = 0;
  let failingOver = false;
  for (let i = 0; i < blocks; i++) {
    const primaryUp = !st.down[`db:${i}:${primaryOf(i, cfg, st)}`];
    const promoting = (st.promote[i] ?? 0) > 0;
    if (promoting) failingOver = true;
    if (!primaryUp) noPrimary++;
    const wCap = primaryUp && !promoting ? CAP.dbWrite * perBlock : 0;
    const rCap = CAP.dbRead * perBlock * aliveIn(i);
    writePass += wCap > 0 ? pass(wCap, dbWrites / blocks) : 0;
    readPass += rCap > 0 ? pass(rCap, dbReads / blocks) : 0;
    dbU = Math.max(dbU, ratio(dbReads / blocks, rCap), ratio(dbWrites / blocks, primaryUp ? CAP.dbWrite * perBlock : 0));
  }
  writePass /= blocks;
  readPass /= blocks;
  const dbRest = dbU;
  // what the cache could not take of a viral code all goes to the one shard that owns it
  const hotShardCap = CAP.dbRead * aliveIn(0);
  const hotLoad = hotOverflow > 1 ? dbReads / cfg.n.db + hotOverflow : 0;
  const hotPass = hotLoad > 0 ? (hotShardCap > 0 ? pass(hotShardCap, hotLoad) : 0) : 1;
  dbU = Math.max(dbU, ratio(hotLoad, hotShardCap));

  // ---- where codes come from
  let keyOk = 1;
  if (cfg.strategy === 'counter') keyOk = upShare('keys', cfg, st) > 0 ? pass(CAP.counter, a * creates) : 0;
  if (cfg.strategy === 'ranges') keyOk = upShare('keys', cfg, st) > 0 || st.keyLeft > 0 ? 1 : 0;
  const stored = storedLinks(cfg);
  const full = stored >= space(cfg.length);

  // ---- what users get
  const missShare = normal > 0 ? normalMiss / normal : 0;
  // counting the click inside the request makes the redirect depend on a database write
  const inlineOk = cfg.analytics === 'inline' ? writePass : 1;
  const okNormal = a * (1 - missShare * (1 - readPass)) * inlineOk;
  const hotFail = hot > 1 ? (hotOverflow / hot) * (1 - hotPass) : 0;
  const okHot = a * (1 - hotFail) * inlineOk;
  const redirectOk = clicks > 0 ? (clicks * browser + edgeServed + originNormal * okNormal + originHot * okHot) / clicks : 1;
  const createOk = dns || full ? 0 : a * keyOk * writePass * (check ? readPass : 1);

  // ---- click counting
  const events = cfg.analytics === 'queue' ? a * (originNormal + originHot) + edgeServed : 0;
  const queueCap = cfg.analytics === 'queue' ? cap('queue', CAP.queue) : 0;
  const queuePass = cfg.analytics !== 'queue' ? 1 : queueCap > 0 ? pass(queueCap, events) : 0;
  const workerIn = events * queuePass;
  const workerCap = cfg.analytics === 'queue' ? cap('worker', CAP.worker) : 0;
  const countDelay = cfg.analytics !== 'queue' ? 0 : workerCap > 0 ? st.backlog / workerCap : st.backlog > 0 || workerIn > 0 ? Infinity : 0;
  const counted = clicks <= 0 || cfg.analytics === 'off' ? 0
    : cfg.analytics === 'inline' ? (a * (originNormal + originHot) * writePass) / clicks
      : workerIn / clicks;

  const util = {
    edge: cfg.edge ? ratio(sent, cap('edge', CAP.edge)) : 0,
    lb: ratio(lbLoad, cap('lb', CAP.lb)),
    api: ratio(apiLoad, cap('api', CAP.api)),
    // range requests are tiny: one call hands out a very large block of IDs
    keys: !used('keys', cfg) ? 0 : cfg.strategy === 'counter' ? ratio(a * creates, cap('keys', CAP.counter)) : ratio(a * creates / 1000, cap('keys', CAP.counter)),
    cache: cacheUtil,
    db: dbU,
    queue: cfg.analytics === 'queue' ? ratio(events, queueCap) : 0,
    worker: cfg.analytics === 'queue' ? ratio(workerIn, workerCap) : 0,
  };

  // ---- time to get redirected, including the network trip
  const serverMs = lat(3, util.lb) + lat(6, util.api) + (cfg.cache ? lat(1, util.cache) : 0) + missShare * lat(5, util.db) + (cfg.analytics === 'inline' ? lat(8, util.db) : 0);
  const originMs = 70 + serverMs;
  const latency = dns ? 0 : clicks > 0 ? (edgeServed * 12 + (originNormal + originHot) * originMs) / clicks : 0;

  // ---- bill (all prices assumed)
  let hourly = 0;
  for (const t of TIER_IDS) if (used(t, cfg)) hourly += (t === 'db' ? cfg.n.db * copies : countOf(t, cfg)) * TIERS[t].price;
  const storageTB = (stored * M.recordBytes) / 1e12;
  const monthly = hourly * HOURS + storageTB * copies * STORAGE_TB_MONTH;

  let status = 'smooth';
  if (redirectOk < 0.9 || createOk < 0.5) status = 'down';
  else if (redirectOk < 0.995 || createOk < 0.995 || latency > 150 || countDelay > 60 || queuePass < 0.999) status = 'slow';

  return {
    reads, clicks, newLinks, creates, refused, sent, edgeServed, originReads: originNormal + originHot, hit, dbReads: dbReads + hotOverflow, dbWrites,
    events, workerIn, workerCap, countDelay, counted, queuePass, redirectOk, createOk, latency, monthly, storageTB, stored, full,
    collision: p, noPrimary, failingOver, keyOk, util, status,
    // one cache node (and maybe one shard) carries a viral code; the others carry only the rest
    hotKey: nodes > 0 && hot > 1, hotShard: hotLoad > 0, restUtil: { cache: nodes > 0 ? ratio(normal / nodes, CAP.cache) : cacheUtil, db: dbRest },
    loads: { edge: sent, lb: lbLoad, api: apiLoad, cache: normal, dbReads, dbWrites, events },
  };
}

// ---------- time ----------
export function step(cfg, st, { autoheal = false, jitter = 1, dt = MODEL.tickS } = {}) {
  const next = { ...st, down: { ...st.down }, primary: { ...st.primary }, promote: { ...st.promote }, heal: { ...st.heal } };

  // a shard whose primary died promotes a surviving copy after a pause
  const copies = copiesOf(cfg);
  for (let i = 0; i < blocksOf('db', cfg); i++) {
    const p = primaryOf(i, cfg, next);
    const survivor = Array.from({ length: copies }, (_, m) => m).find((m) => !next.down[`db:${i}:${m}`]);
    if (!next.down[`db:${i}:${p}`] || survivor === undefined) { delete next.promote[i]; continue; }
    if (next.promote[i] === undefined) next.promote[i] = MODEL.failoverS;
    else next.promote[i] -= dt;
    if (next.promote[i] <= 0) { next.primary[i] = survivor; delete next.promote[i]; }
  }

  next.viral = Math.max(0, st.viral - dt);
  next.spam = Math.max(0, st.spam - dt);
  const keysGone = cfg.strategy === 'ranges' && upShare('keys', cfg, next) === 0;
  next.keyLeft = keysGone ? Math.max(0, st.keyLeft - dt) : MODEL.blockS;
  next.warm = Math.min(1, st.warm + dt / MODEL.rewarmS);

  const now = evaluate(cfg, next, jitter);
  next.backlog = cfg.analytics === 'queue' ? Math.max(0, st.backlog + (now.workerIn - now.workerCap) * dt) : 0;
  if (next.backlog < 1) next.backlog = 0;

  if (autoheal) {
    for (const key of Object.keys(next.down)) {
      next.heal[key] = (next.heal[key] ?? 0) + dt;
      if (next.heal[key] >= MODEL.healS) { delete next.down[key]; delete next.heal[key]; }
    }
  } else next.heal = {};
  return next;
}

// ---------- things a learner can do ----------
export function toggleBlock(cfg, st, key) {
  const [tier] = key.split(':');
  const down = { ...st.down };
  const heal = { ...st.heal };
  delete heal[key];
  let warm = st.warm;
  const restoring = !!down[key];
  if (restoring) delete down[key];
  else down[key] = true;
  if (tier === 'cache') {
    const b = blocksOf('cache', cfg);
    const upBefore = b - blockKeys('cache', cfg).filter((k) => st.down[k]).length;
    // losing a node empties its slice of keys; a returning node comes back empty
    if (!restoring) warm *= upBefore > 0 ? 1 - 1 / upBefore : 0;
    else warm *= upBefore / (upBefore + 1);
  }
  return { ...st, down, heal, warm };
}

export const startViral = (cfg, st) => ({ ...st, viral: MODEL.eventS });
export const startSpam = (cfg, st) => ({ ...st, spam: MODEL.eventS });

// servers per tier so that each runs about 55% busy, and at least two of each. A viral link or
// spam burst in `st` is included, so that sizing follows the traffic arriving now
export function rightSize(cfg, st = freshState()) {
  const huge = { ...cfg, n: Object.fromEntries(TIER_IDS.map((t) => [t, 1_000_000])) };
  const { loads } = evaluate(huge, { ...freshState(), viral: st.viral, spam: st.spam });
  const need = (load, each) => Math.min(LIMITS.n[1], Math.max(2, Math.ceil(load / (each * 0.55))));
  return {
    edge: need(loads.edge, CAP.edge),
    lb: need(loads.lb, CAP.lb),
    api: need(loads.api, CAP.api),
    keys: 2,
    cache: need(loads.cache, CAP.cache),
    db: Math.max(need(loads.dbWrites, CAP.dbWrite), need(loads.dbReads, CAP.dbRead * copiesOf(cfg))),
    queue: need(loads.events, CAP.queue),
    worker: need(loads.events, CAP.worker),
  };
}
const sized = (cfg) => ({ ...cfg, n: rightSize(cfg) });

export function autoscaleStep(cfg, st) {
  const target = rightSize(cfg, st);
  const n = { ...cfg.n };
  // only tiers that keep no data can be grown and shrunk on the fly
  for (const t of ['edge', 'lb', 'api', 'worker']) {
    const gap = target[t] - n[t];
    if (gap > 0) n[t] += Math.max(1, Math.ceil(gap / 3));
    else if (gap < 0) n[t] -= 1;
  }
  return { ...cfg, n };
}

// ---------- diagnosis ----------
export function diagnose(cfg, st, m) {
  if (st.dnsDown) {
    return { title: 'Nobody can reach your domain', text: 'Every server is healthy, but the name does not resolve, so no request arrives. For a shortener the domain is the product: every link ever shared stops working.', fix: { label: 'restore DNS', action: 'dns' } };
  }
  const dead = TIER_IDS.find((t) => used(t, cfg) && t !== 'db' && downCount(t, cfg, st) === blocksOf(t, cfg));
  if (dead === 'keys' && cfg.strategy === 'counter') {
    return { title: 'The counter is gone', text: 'One counter hands out every ID, so nobody can create a link. Redirects still work: they never need a new ID.', fix: { label: 'hand out ID ranges instead', patch: { strategy: 'ranges' }, action: 'restore' } };
  }
  if (dead === 'keys') {
    return st.keyLeft > 0
      ? { title: 'Key service down, still creating', text: `App servers are spending the ID block they already hold. About ${Math.round(st.keyLeft)} simulated seconds of codes remain.`, fix: { label: 'restore the key service', action: 'restore' } }
      : { title: 'Out of reserved IDs', text: 'The blocks held by app servers are used up, so creating links fails. Redirects are unaffected.', fix: { label: 'restore the key service', action: 'restore' } };
  }
  if (dead) {
    const notes = {
      edge: 'Every click now travels to your region.',
      cache: 'Every redirect now reads the database.',
      queue: 'Redirects still work, but click events are being thrown away. Counting must never break redirecting.',
      worker: 'Clicks are safely queued and will be counted when workers return.',
    };
    return { title: `${tierName(dead, cfg)}: all down`, text: notes[dead] ?? 'Nothing behind this tier can be reached.', fix: { label: 'restore all servers', action: 'restore' } };
  }
  if (m.noPrimary > 0) {
    if (cfg.replicas === 0) return { title: 'A shard has no replica', text: 'Its primary is down and there is no copy to promote. Links stored there cannot be read or written.', fix: { label: 'add replicas and restore', patch: { replicas: 2 }, action: 'restore' } };
    return { title: 'Database failover in progress', text: `Writes for the affected shard fail while a replica is promoted (about ${MODEL.failoverS} simulated seconds). Redirects carry on from the cache and the other copies.`, fix: null };
  }
  if (m.full) {
    return { title: 'You have run out of codes', text: `${cfg.length} characters give ${fmt(space(cfg.length))} codes, fewer than the ${fmt(m.stored)} links this traffic creates in ${MODEL.years} years.`, fix: { label: 'use 7 characters', patch: { length: 7 } } };
  }
  if (st.spam > 0 && !cfg.limiter && m.status !== 'smooth') {
    return { title: 'A bot is creating links', text: `It asks for ${fmt(m.newLinks * MODEL.spamX)} new links a second. Refuse it at the front door instead of buying servers to store spam.`, fix: { label: 'turn on rate limiting', patch: { limiter: true } } };
  }
  if (st.viral > 0 && !cfg.edge && m.util.cache >= 0.85) {
    return { title: 'One code is melting one node', text: 'All clicks for a code go to the cache node that owns it. Adding cache nodes does not help. Serve the hot code from the edge or from app server memory.', fix: { label: 'cache it at the edge', patch: { edge: true }, tiers: ['edge'] } };
  }

  const hot = TIER_IDS.filter((t) => used(t, cfg)).map((t) => [t, m.util[t]]).sort((x, y) => y[1] - x[1])[0];
  const [id, u] = hot;
  if (u >= 0.85 && id === 'db' && cfg.analytics === 'inline') {
    return { title: 'Every click writes to the database', text: 'Counting inside the redirect turns a read-heavy system into a write-heavy one. Put click events on a queue.', fix: { label: 'count through a queue', patch: { analytics: 'queue' }, tiers: ['queue', 'worker', 'db'] } };
  }
  if (u >= 0.85 && id === 'db' && !cfg.cache) {
    return { title: 'The database answers every click', text: 'A link almost never changes after it is made, which is the ideal thing to cache.', fix: { label: 'add a cache', patch: { cache: true }, tiers: ['cache', 'db'] } };
  }
  if (u >= 0.85) {
    return id === 'keys'
      ? { title: 'The central counter is the limit', text: 'Every new link waits for the same counter.', fix: { label: 'hand out ID ranges', patch: { strategy: 'ranges' } } }
      : { title: `Overloaded: ${tierName(id, cfg).toLowerCase()}`, text: `It is at ${Math.round(Math.min(u, 9.99) * 100)}% of what it can take.`, fix: { label: 'size this tier', tiers: [id] } };
  }
  if (m.collision > 0.05) {
    return { title: 'Codes collide often', text: `${Math.round(m.collision * 100)}% of random picks would already be taken, so creating a link needs retries. Use longer codes, or IDs that cannot collide.`, fix: { label: 'use 7 characters', patch: { length: Math.min(8, cfg.length + 1) } } };
  }
  if (m.countDelay > 60) {
    return { title: 'Click counts are far behind', text: 'Redirects are fine. The numbers on the dashboard are old until the workers catch up.', fix: { label: 'size the workers', tiers: ['worker'] } };
  }
  return null;
}

// "what if one more thing failed?" for the design as it stands
export function audit(cfg) {
  const healthy = freshState();
  const judge = (m) => (m.redirectOk < 0.9 || m.createOk < 0.5 ? 'outage' : m.redirectOk < 0.995 || m.createOk < 0.995 || m.queuePass < 0.999 || m.workerCap < m.workerIn * 0.999 || m.latency > 150 ? 'degraded' : 'ok');
  return TIER_IDS.filter((t) => used(t, cfg)).map((t) => {
    if (t === 'db') {
      if (cfg.replicas === 0) return { tier: t, name: 'A database primary', verdict: 'outage', note: 'no copy to promote' };
      const after = judge(evaluate(cfg, { ...toggleBlock(cfg, healthy, 'db:0:0'), primary: { 0: 1 } }));
      return { tier: t, name: 'A database primary', verdict: after === 'ok' ? 'brief' : after, note: after === 'ok' ? `writes pause ~${MODEL.failoverS}s on one shard` : 'weaker even after failover' };
    }
    const count = countOf(t, cfg);
    const share = count / blocksOf(t, cfg);
    const name = share > 1 ? `${Math.round(share)} ${TIERS[t].one}s (one square)` : t === 'keys' && cfg.strategy === 'counter' ? 'The central counter' : `One ${TIERS[t].one}`;
    if (t === 'keys' && cfg.strategy === 'ranges' && count === 1) return { tier: t, name, verdict: 'degraded', note: `codes run out after ~${MODEL.blockS / 60} min` };
    return { tier: t, name, verdict: judge(evaluate(cfg, toggleBlock(cfg, healthy, `${t}:0`))), note: count === 1 ? 'single point of failure' : '' };
  });
}

// ---------- presets, scenarios, missions ----------
const base = { day: 1_000_000_000, ratio: 100, strategy: 'ranges', length: 7, code: 302, edge: false, cache: true, hotCache: false, analytics: 'queue', limiter: false, replicas: 1 };
const ONE_OF_EACH = Object.fromEntries(TIER_IDS.map((t) => [t, 1]));

export const WEEKEND = { ...base, day: 1_000_000, strategy: 'counter', cache: false, analytics: 'inline', replicas: 0, n: ONE_OF_EACH };
export const POPULAR = sized(base);
export const GIANT = sized({ ...base, day: 10_000_000_000, edge: true, hotCache: true, limiter: true, replicas: 2 });
export const DEFAULT_CONFIG = POPULAR;

export const PRESETS = [
  { id: 'weekend', label: '🌱 Weekend project', cfg: WEEKEND, note: 'One of everything, one counter, clicks counted inside the redirect. Drag the traffic up and watch what breaks.' },
  { id: 'popular', label: '🚀 Popular', cfg: POPULAR, note: '1B redirects a day: cache, ID ranges and queued click counting.' },
  { id: 'giant', label: '🌍 Giant', cfg: GIANT, note: '10B redirects a day with edge caching, hot-code caching and rate limiting.' },
];

const kill = (...keys) => (cfg, st) => keys.reduce((s, k) => toggleBlock(cfg, s, k), st);
const killTier = (tier) => (cfg, st) => blockKeys(tier, cfg).reduce((s, k) => toggleBlock(cfg, s, k), st);
const counterCfg = sized({ ...base, strategy: 'counter' });

export const SCENARIOS = {
  weekend: { cfg: WEEKEND, select: 'api', msg: 'One of everything. Raise “redirects per day” and fix each red box as it appears.' },
  inline: { cfg: { ...POPULAR, analytics: 'inline' }, select: 'db', msg: 'Clicks are now counted inside the redirect. Watch the database take a write for every click.' },
  shortCodes: { cfg: { ...POPULAR, strategy: 'random', length: 6 }, select: 'db', msg: 'Random 6-character codes at this traffic: about a third of picks are already taken.' },
  tooShort: { cfg: { ...POPULAR, strategy: 'random', length: 5 }, select: 'db', msg: '5 characters: fewer codes than the links you will store. Creating fails outright.' },
  permanent: { cfg: { ...POPULAR, code: 301 }, select: 'api', msg: '301 redirects: less load, but some clicks are never seen, so they are never counted.' },
  viral: { cfg: POPULAR, act: startViral, select: 'cache', msg: 'One link just went viral. Watch the single cache node that owns its code.' },
  spam: { cfg: POPULAR, act: startSpam, select: 'db', msg: 'A bot is creating links as fast as it can. Try the rate limiter.' },
  counterDies: { cfg: counterCfg, act: killTier('keys'), select: 'keys', msg: 'The single counter died. Creating fails at once; redirects carry on.' },
  rangesDie: { cfg: POPULAR, act: killTier('keys'), select: 'keys', msg: 'The whole key service is down. App servers still hold ID blocks: watch the countdown.' },
  primaryDies: { cfg: POPULAR, act: kill('db:0:0'), select: 'db', msg: 'A database primary died. Writes on that shard fail until a replica is promoted.' },
  noReplica: { cfg: sized({ ...base, replicas: 0 }), act: kill('db:0:0'), select: 'db', msg: 'The same failure with no replica. It does not recover on its own.' },
  cacheLoss: { cfg: POPULAR, act: kill('cache:0'), select: 'cache', msg: 'Half the cache is gone. Watch the load on the database jump until the cache refills.' },
  workers: { cfg: POPULAR, act: killTier('worker'), select: 'worker', msg: 'All click workers are down. Redirects do not care; counts fall behind. Then restore them.' },
  dns: { cfg: POPULAR, act: (cfg, st) => ({ ...st, dnsDown: true }), select: 'lb', msg: 'DNS stopped answering. Every box is green and no link works.' },
};

export const MISSIONS = [
  { id: 'u1', title: 'Grow up', text: '1B redirects a day, everything smooth, bill under $20K a month.', start: WEEKEND, day: 1_000_000_000, budget: 20_000 },
  { id: 'u2', title: 'Go viral', text: '1B a day and one link explodes. Stay smooth, under $20K a month.', start: POPULAR, act: startViral, day: 1_000_000_000, budget: 20_000, viral: true },
  { id: 'u3', title: 'Nothing is fatal', text: '1B a day, and losing any one square must not cause an outage. Under $20K.', start: { ...counterCfg, replicas: 0 }, day: 1_000_000_000, budget: 20_000, resilient: true },
  { id: 'u4', title: 'Beat the bot', text: 'A spam bot attacks. Stay smooth without paying more than $14K a month.', start: POPULAR, act: startSpam, day: 1_000_000_000, budget: 14_000, spam: true },
];

export function missionMet(mi, cfg, st, m) {
  if (cfg.day < mi.day) return false;
  if (m.status !== 'smooth' || m.monthly > mi.budget) return false;
  if (mi.viral && st.viral <= 0) return false;
  if (mi.spam && st.spam <= 0) return false;
  if (mi.resilient && audit(cfg).some((r) => r.verdict === 'outage')) return false;
  return true;
}

// ---------- the back-of-envelope estimate in chapter 1 ----------
export function estimate({ perMonth, ratio: readsPerWrite, years }) {
  const writes = perMonth / (30 * 86400);
  const links = perMonth * 12 * years;
  let length = 4;
  while (links / space(length) > 0.01 && length < 12) length++; // keep under 1% of codes used
  return { writes, reads: writes * readsPerWrite, links, storageTB: (links * MODEL.recordBytes) / 1e12, length };
}

// ---------- formatting ----------
export const fmt = (n) => {
  if (!isFinite(n)) return '∞';
  const a = Math.abs(n);
  for (const [size, suffix] of [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']]) {
    if (a >= size) return `${(n / size).toFixed(a >= size * 100 ? 0 : 1).replace(/\.0$/, '')}${suffix}`;
  }
  return Math.round(n).toString();
};
export const money = (n) => `$${fmt(n)}`;
export const fmtTime = (s) => {
  if (!isFinite(s)) return 'stalled';
  if (s < 1) return 'instant';
  if (s < 90) return `${Math.round(s)} s`;
  if (s < 5400) return `${Math.round(s / 60)} min`;
  return `${(s / 3600).toFixed(1)} h`;
};
