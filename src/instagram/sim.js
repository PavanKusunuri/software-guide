// Teaching model of a photo-sharing service in the shape of Instagram.
// Instagram has not published the capacity of any tier, so every per-server number here is a
// teaching assumption (see ASSUMPTIONS in data.js). Two behaviour ratios do come from a public
// source: Instagram's 2016 QCon slides give 300M daily users, 4.2B likes and 95M uploads a day.
//
// Everything in this file is pure: (config, runtime state) -> numbers. The UI owns the clock.

export const CAP = {
  lb: 150_000, // requests/s per load balancer
  api: 1000, // requests/s per app server
  cache: 100_000, // operations/s per memcache node
  dbWrite: 5000, // writes/s per shard primary
  dbRead: 8000, // reads/s per database copy
  feed: 25_000, // operations/s per feed-store node
  ranker: 500, // feed rankings/s per ranking server
  queue: 20_000, // jobs/s per queue broker
  media: 10, // uploads/s per media worker
  fan: 5000, // feed inserts/s per fan-out worker
  cdn: 100, // Gbps per CDN edge site
  origin: 10, // Gbps per media origin server
};

export const MODEL = {
  peak: 2, // busy-hour traffic compared with the daily average
  feeds: 20, // feed loads per daily user
  likes: 14, // 4.2B likes / 300M users (2016 slides)
  uploads: 0.32, // 95M uploads / 300M users (2016 slides)
  other: 30, // profile, comments, search and the rest
  images: 200, // images/video segments fetched per user per day
  imageKB: 150,
  lookups: 10, // cache lookups to fill one feed page from a ready-made list
  hit: 0.98, // memcache hit ratio when warm
  cdnHit: 0.95,
  herd: 4, // duplicate database reads per cold key without a lease
  celebShare: 0.4, // share of all follower deliveries that comes from huge accounts
  tickS: 5, // simulated seconds per tick
  failoverS: 30, // time to promote a replica
  rewarmS: 60, // time for an emptied cache slice to refill
  healS: 60, // time to boot a replacement server
};

// max = how many blocks the diagram draws. With more servers than that, one block is a slice of the fleet.
export const TIERS = {
  cdn: { name: 'CDN edge', one: 'edge site', icon: '🌐', max: 12, cols: 6, price: 2, def: 'cdn' },
  origin: { name: 'Media origin', one: 'origin server', icon: '🖼️', max: 12, cols: 6, price: 0.8, def: 'storage' },
  lb: { name: 'Load balancer', one: 'load balancer', icon: '🚦', max: 4, cols: 4, price: 0.3, def: 'lb' },
  api: { name: 'App servers', one: 'app server', icon: '🐍', max: 16, cols: 8, price: 0.4, def: 'app' },
  cache: { name: 'Memcache', one: 'cache node', icon: '⚡', max: 12, cols: 6, price: 0.8, def: 'cache' },
  db: { name: 'PostgreSQL', one: 'database server', icon: '🐘', max: 6, cols: 6, price: 1.5, def: 'db' },
  ranker: { name: 'Ranking', one: 'ranking server', icon: '🧠', max: 12, cols: 6, price: 2.5, def: 'ranking' },
  feed: { name: 'Feed store', one: 'feed-store node', icon: '📚', max: 12, cols: 6, price: 1, def: 'feedstore' },
  queue: { name: 'Task queue', one: 'queue broker', icon: '📨', max: 6, cols: 6, price: 0.5, def: 'queue' },
  media: { name: 'Media workers', one: 'media worker', icon: '🎞️', max: 12, cols: 6, price: 0.6, def: 'media' },
  fan: { name: 'Fan-out workers', one: 'fan-out worker', icon: '📤', max: 12, cols: 6, price: 0.3, def: 'fanout' },
};
export const TIER_IDS = Object.keys(TIERS);
export const LIMITS = { dau: [1000, 2_000_000_000], followers: [20, 1000], n: [1, 20_000] };
const CDN_PER_GB = 0.004;
const EGRESS_PER_GB = 0.02; // sending bytes from your own servers without a CDN
export const HOURS = 730;

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const pass = (cap, load) => (load <= 0 ? 1 : Math.min(1, cap / load));
const ratio = (load, cap) => (load <= 0 ? 0 : cap <= 0 ? 2 : load / cap);

function lat(base, u) {
  const q = base / (1 - Math.min(u, 0.9));
  return Math.min(5000, u > 1 ? q * (1 + (u - 1) * 3) : q);
}

export const freshState = () => ({
  down: {}, // 'api:3' or 'db:1:0' -> true
  primary: {}, // db block -> which copy is primary
  promote: {}, // db block -> seconds of failover left
  heal: {}, // down key -> seconds spent down (auto-heal)
  warm: 1, // share of the cache that holds useful data
  fanBacklog: 0, // feed inserts waiting
  mediaBacklog: 0, // uploads waiting to be processed
  regionDown: false,
  regionFail: 0, // seconds of write failover left after losing a region
  dnsDown: false,
  celeb: 0, // seconds left of a celebrity-post spike
  celebPosts: 0,
  worstDelay: 0, // worst feed delay seen since the last celebrity post
});

export const used = (tier, cfg) =>
  tier === 'cdn' ? cfg.cdn
    : tier === 'cache' ? cfg.useCache
      : tier === 'ranker' ? cfg.ranking
        : tier === 'feed' ? cfg.fanout !== 'pull'
          : tier === 'queue' || tier === 'media' ? cfg.queue
            : tier === 'fan' ? cfg.queue && cfg.fanout !== 'pull'
              : true;

export const blocksOf = (tier, cfg) => Math.min(cfg.n[tier], TIERS[tier].max);
export const copiesOf = (cfg) => 1 + cfg.replicas;
export const celebFollowers = (cfg) => Math.round(Math.min(100_000_000, cfg.dau * 0.3));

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

const pushPerPost = (cfg) =>
  cfg.fanout === 'push' ? cfg.followers : cfg.fanout === 'hybrid' ? cfg.followers * (1 - MODEL.celebShare) : 0;

export function evaluate(cfg, st, jitter = 1) {
  const M = MODEL;
  const demand = ((cfg.dau * jitter) / 86400) * M.peak;
  const per = st.dnsDown ? 0 : demand; // without DNS no request arrives, so no tier carries load
  const feed = per * M.feeds;
  const like = per * M.likes;
  const upload = per * M.uploads;
  const other = per * M.other;
  const total = feed + like + upload + other;
  const gbpsFor = (users) => (users * M.images * M.imageKB * 1000 * 8) / 1e9;
  const gbps = gbpsFor(per);

  const regionShare = st.regionDown ? (cfg.regions === 3 ? 2 / 3 : 0) : 1;
  // CDN edges live outside your regions, so a region outage does not take them down.
  const cap = (tier, each) => cfg.n[tier] * upShare(tier, cfg, st) * each * (tier === 'cdn' ? 1 : regionShare);

  // ---- front door
  const lbPass = pass(cap('lb', CAP.lb), total);
  const inserts = upload * pushPerPost(cfg);
  // Without a queue the app server resizes the photo and writes every follower's feed itself.
  let inline = 0;
  if (!cfg.queue) {
    inline = upload * (CAP.api / CAP.media) + inserts * (CAP.api / CAP.fan);
    if (st.celeb > 0 && cfg.fanout === 'push') inline += (celebFollowers(cfg) / M.rewarmS) * (CAP.api / CAP.fan);
  }
  const apiIn = (total + inline) * lbPass;
  const apiPass = pass(cap('api', CAP.api), apiIn);
  const a = lbPass * apiPass;

  // ---- cache
  const lookups = cfg.fanout === 'pull'
    ? Math.min(cfg.followers, 500)
    : M.lookups + (cfg.fanout === 'hybrid' ? 2 : 0) + (st.celeb > 0 && cfg.fanout === 'hybrid' ? 2 : 0);
  const cacheOps = a * (feed * lookups + (like + other) * 2);
  const cacheCap = cfg.useCache ? cap('cache', CAP.cache) : 0;
  let dbReads = cacheOps;
  let hit = 0;
  if (cacheCap > 0) {
    const handled = Math.min(cacheOps, cacheCap);
    const steady = handled * (1 - M.hit);
    const cold = handled * M.hit * (1 - st.warm);
    dbReads = steady + cold * (cfg.lease ? 1 : M.herd) + (cacheOps - handled);
    hit = cacheOps > 0 ? (handled - steady - cold) / cacheOps : 1;
  }
  const missRatio = cacheOps > 0 ? Math.min(1, dbReads / cacheOps) : 0;

  // ---- database: shards, each with a primary and optional replicas
  const writes = a * (like + upload * 3 + other * 0.05);
  const blocks = blocksOf('db', cfg);
  const perBlock = cfg.n.db / blocks;
  const copies = copiesOf(cfg);
  let writePass = 0;
  let readPass = 0;
  let dbU = 0;
  let failingOver = false;
  let noPrimary = 0;
  for (let i = 0; i < blocks; i++) {
    const alive = regionShare === 0 ? 0 : Array.from({ length: copies }, (_, m) => m).filter((m) => !st.down[`db:${i}:${m}`]).length;
    const primaryUp = regionShare > 0 && !st.down[`db:${i}:${primaryOf(i, cfg, st)}`];
    const promoting = (st.promote[i] ?? 0) > 0;
    if (promoting) failingOver = true;
    if (!primaryUp) noPrimary++;
    const wCap = primaryUp && !promoting ? CAP.dbWrite * perBlock : 0;
    const rCap = CAP.dbRead * perBlock * alive;
    writePass += wCap > 0 ? pass(wCap, writes / blocks) : 0;
    readPass += rCap > 0 ? pass(rCap, dbReads / blocks) : 0;
    dbU = Math.max(dbU, ratio(dbReads / blocks, rCap), ratio(writes / blocks, primaryUp ? CAP.dbWrite * perBlock : 0));
  }
  writePass /= blocks;
  readPass /= blocks;
  if (st.regionDown && cfg.regions === 3 && st.regionFail > 0) writePass *= 2 / 3;

  // ---- feed store (replicated three ways, so a few dead nodes lose capacity, not data)
  const usesFeed = cfg.fanout !== 'pull';
  const feedCap = usesFeed ? cap('feed', CAP.feed) : 0;
  const insertDemand = a * inserts;

  // ---- queue and workers
  const jobs = a * (upload * 2 + like);
  const queueCap = cfg.queue ? cap('queue', CAP.queue) : 0;
  const queueRate = cfg.queue ? (queueCap > 0 ? pass(queueCap, jobs) : 0) : 1;
  const mediaCap = cfg.queue ? cap('media', CAP.media) * queueRate : a * upload;
  const fanCap = !usesFeed ? 0 : cfg.queue ? Math.min(cap('fan', CAP.fan), Math.max(0, feedCap - a * feed)) * queueRate : insertDemand;
  const fanRate = st.fanBacklog > 0 ? fanCap : Math.min(fanCap, insertDemand);

  const feedLoad = usesFeed ? a * feed + fanRate : 0;
  let feedPass = 1;
  if (usesFeed) {
    const lost = 1 - (regionShare === 0 ? 0 : upShare('feed', cfg, st));
    const reachable = lost >= 1 ? 0 : 1 - lost ** Math.min(3, cfg.n.feed);
    feedPass = reachable * pass(feedCap, a * feed);
  }

  const delay = (backlog, rate, incoming) => (rate > 0 ? backlog / rate : backlog > 0 || incoming > 0 ? Infinity : 0);
  const fanDelay = usesFeed && cfg.queue ? delay(st.fanBacklog, fanCap, insertDemand) : 0;
  const mediaDelay = cfg.queue ? delay(st.mediaBacklog, mediaCap, a * upload) : 0;

  // ---- ranking: if it cannot keep up, the rest of the feeds fall back to newest-first
  const rankDemand = cfg.ranking ? a * feed * (cfg.precompute ? 0.7 : 1) : 0;
  const rankCap = cfg.ranking ? cap('ranker', CAP.ranker) : 0;
  const ranked = cfg.ranking ? (rankCap > 0 ? pass(rankCap, rankDemand) : 0) : 0;

  // ---- what users get
  const needsDb = (n) => 1 - (1 - missRatio) ** n;
  let feedOk = a * (1 - needsDb(lookups) * (1 - readPass)) * feedPass;
  let readOk = a * (1 - needsDb(2) * (1 - readPass));
  let writeOk = a * writePass;

  // ---- images and video: CDN first, origin for the misses
  const cdnCap = cfg.cdn ? cap('cdn', CAP.cdn) : 0;
  const cdnServed = Math.min(gbps, cdnCap);
  const originLoad = cdnServed * (1 - M.cdnHit) + (gbps - cdnServed);
  const originCap = cap('origin', CAP.origin);
  let mediaOk = gbps > 0 ? (cdnServed * M.cdnHit + originLoad * pass(originCap, originLoad)) / gbps : 1;

  if (st.dnsDown) { feedOk = 0; readOk = 0; writeOk = 0; mediaOk = 0; }

  const success = st.dnsDown ? 0 : (feed * feedOk + (like + upload) * writeOk + other * readOk) / total;

  const util = {
    cdn: ratio(gbps, cdnCap),
    origin: ratio(originLoad, originCap),
    lb: ratio(total, cap('lb', CAP.lb)),
    api: ratio(apiIn, cap('api', CAP.api)),
    cache: ratio(cacheOps, cacheCap),
    db: dbU,
    feed: ratio(feedLoad, feedCap),
    ranker: ratio(rankDemand, rankCap),
    queue: ratio(jobs, queueCap),
    media: ratio(a * upload, cap('media', CAP.media)),
    fan: ratio(insertDemand, cap('fan', CAP.fan)),
  };
  for (const t of TIER_IDS) if (!used(t, cfg)) util[t] = 0;

  const rawLatency =
    lat(3, util.lb) +
    lat(30, util.api) +
    (cfg.useCache ? lat(2, util.cache) : 0) +
    missRatio * Math.min(lookups, 20) * lat(4, util.db) +
    (usesFeed ? lat(12, util.feed) : lat(90, util.db)) +
    (cfg.ranking ? 60 * ranked : 0);
  const latency = st.dnsDown ? 10_000 : Math.min(10_000, rawLatency); // past this the app has long given up
  const uploadS = 0.3 + (cfg.queue ? 0 : 1 + (pushPerPost(cfg) / 1000)) + (cfg.regions === 3 ? 0.08 : 0);

  // ---- bill (all prices assumed)
  let hourly = 0;
  for (const t of TIER_IDS) {
    if (!used(t, cfg)) continue;
    const servers = t === 'db' ? cfg.n.db * (copies + cfg.regions - 1) : cfg.n[t];
    hourly += servers * TIERS[t].price;
  }
  const gbPerHour = (gbpsFor(demand) / jitter / M.peak / 8) * 3600;
  const bandwidth = gbPerHour * (cfg.cdn ? CDN_PER_GB : EGRESS_PER_GB);
  const monthly = (hourly + bandwidth) * HOURS;

  let status = 'smooth';
  if (success < 0.9 || mediaOk < 0.9) status = 'down';
  else if (success < 0.995 || mediaOk < 0.995 || latency > 600 || fanDelay > 60 || mediaDelay > 60 || (cfg.ranking && ranked < 0.9)) status = 'slow';

  return {
    dau: cfg.dau, feed, like, upload, total, gbps, apiIn, cacheOps, hit, missRatio, dbReads, writes,
    insertDemand, fanCap, jobs, mediaCap, mediaIn: a * upload, fanDelay, mediaDelay, feedLoad, rankDemand, ranked,
    originLoad, cdnServed, writePass, readPass, failingOver, noPrimary, feedOk, writeOk, readOk, mediaOk,
    success, latency, uploadS, monthly, bandwidthMonthly: bandwidth * HOURS, status, util,
  };
}

// ---------- time ----------
export function step(cfg, st, { autoheal = false, jitter = 1, dt = MODEL.tickS } = {}) {
  const next = { ...st, down: { ...st.down }, primary: { ...st.primary }, promote: { ...st.promote }, heal: { ...st.heal } };

  // database failover: a shard whose primary died promotes a surviving copy after a pause
  const copies = copiesOf(cfg);
  for (let i = 0; i < blocksOf('db', cfg); i++) {
    const p = primaryOf(i, cfg, next);
    const survivor = Array.from({ length: copies }, (_, m) => m).find((m) => !next.down[`db:${i}:${m}`]);
    if (!next.down[`db:${i}:${p}`] || survivor === undefined) { delete next.promote[i]; continue; }
    if (next.promote[i] === undefined) next.promote[i] = MODEL.failoverS;
    else next.promote[i] -= dt;
    if (next.promote[i] <= 0) { next.primary[i] = survivor; delete next.promote[i]; }
  }

  next.regionFail = Math.max(0, st.regionFail - dt);
  next.celeb = Math.max(0, st.celeb - dt);

  const now = evaluate(cfg, next, jitter);
  // refilling is slower while the database is too busy to answer the misses
  next.warm = Math.min(1, st.warm + dt / (now.readPass < 0.99 ? MODEL.rewarmS * 3 : MODEL.rewarmS));
  next.fanBacklog = cfg.queue && cfg.fanout !== 'pull' ? Math.max(0, st.fanBacklog + (now.insertDemand - now.fanCap) * dt) : 0;
  next.mediaBacklog = cfg.queue ? Math.max(0, st.mediaBacklog + (now.mediaIn - now.mediaCap) * dt) : 0;
  if (next.fanBacklog < 1) next.fanBacklog = 0;
  if (next.mediaBacklog < 1) next.mediaBacklog = 0;
  if (next.fanBacklog > 0 && now.fanCap > 0) next.worstDelay = Math.max(st.worstDelay, next.fanBacklog / now.fanCap);
  else if (next.fanBacklog > 0) next.worstDelay = Infinity;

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
    else warm *= (upBefore) / (upBefore + 1);
  }
  return { ...st, down, heal, warm };
}

export function toggleRegion(cfg, st) {
  const regionDown = !st.regionDown;
  return {
    ...st,
    regionDown,
    regionFail: regionDown && cfg.regions === 3 ? MODEL.failoverS : 0,
    warm: cfg.regions === 3 ? st.warm * (2 / 3) : regionDown ? st.warm : 0,
  };
}

export function celebrityPost(cfg, st) {
  const queued = cfg.queue && cfg.fanout === 'push' ? celebFollowers(cfg) : 0;
  const next = { ...st, fanBacklog: st.fanBacklog + queued, celeb: MODEL.rewarmS, celebPosts: st.celebPosts + 1 };
  const { fanDelay } = evaluate(cfg, next);
  return { ...next, worstDelay: fanDelay };
}

// ---------- sizing ----------
const HUGE = Object.fromEntries(TIER_IDS.map((t) => [t, LIMITS.n[1] * 50]));

// Servers needed per tier for ~55% utilisation, with at least two of everything.
export function rightSize(cfg) {
  const m = evaluate({ ...cfg, n: HUGE }, freshState());
  const T = 0.55;
  const need = (load, each, min = 2) => clamp(Math.ceil(load / (each * T)), min, LIMITS.n[1]);
  return {
    cdn: need(m.gbps, CAP.cdn),
    origin: need(m.originLoad, CAP.origin),
    lb: need(m.total, CAP.lb),
    api: need(m.apiIn, CAP.api),
    cache: need(m.cacheOps, CAP.cache),
    db: Math.max(need(m.writes, CAP.dbWrite), need(m.dbReads, CAP.dbRead * copiesOf(cfg))),
    ranker: need(m.rankDemand, CAP.ranker),
    feed: need(m.feedLoad, CAP.feed, 3),
    queue: need(m.jobs, CAP.queue),
    media: need(m.upload, CAP.media),
    fan: need(m.insertDemand, CAP.fan),
  };
}

export const sized = (cfg) => ({ ...cfg, n: rightSize(cfg) });

// Autoscaling only moves stateless tiers; databases and caches do not scale in seconds.
export const STATELESS = ['cdn', 'origin', 'lb', 'api', 'ranker', 'media', 'fan'];
export function autoscaleStep(cfg) {
  const target = rightSize(cfg);
  let changed = false;
  const n = { ...cfg.n };
  for (const t of STATELESS) {
    const diff = target[t] - n[t];
    if (diff === 0) continue;
    n[t] += Math.sign(diff) * Math.max(1, Math.ceil(Math.abs(diff) * 0.35));
    changed = true;
  }
  return changed ? { ...cfg, n } : cfg;
}

// ---------- diagnosis ----------
export function diagnose(cfg, st, m) {
  if (st.dnsDown) {
    return { title: 'Nobody can find you', text: 'Every server is healthy, but DNS no longer answers, so no request arrives. More servers cannot help. This is the shape of Meta’s October 2021 outage.', fix: { label: 'restore DNS', action: 'dns' } };
  }
  if (st.regionDown && cfg.regions === 1) {
    return { title: 'Your only region is down', text: 'App servers, databases and caches all lived in one place. Only images already cached at the CDN still load.', fix: { label: 'restore the region', action: 'region' } };
  }
  const dead = TIER_IDS.find((t) => used(t, cfg) && t !== 'db' && downCount(t, cfg, st) === blocksOf(t, cfg));
  if (dead) {
    const notes = {
      cache: 'Every read now goes to PostgreSQL.',
      feed: 'No ready-made feeds can be read.',
      ranker: 'Feeds still load, newest first. Nothing errors: that is graceful degradation.',
      queue: 'Uploads are accepted, but nothing processes them. This model assumes pending jobs are kept in the database and replayed later.',
      media: 'Uploads are accepted but never become viewable.',
      fan: 'New posts save, but never reach followers’ feeds.',
      cdn: 'All image traffic falls on your origin servers.',
    };
    return { title: `${TIERS[dead].name}: all down`, text: notes[dead] ?? 'Nothing behind this tier can be reached.', fix: { label: 'restore all servers', action: 'restore' } };
  }
  if (m.noPrimary > 0) {
    if (cfg.replicas > 0 && downCount('db', cfg, st) < blocksOf('db', cfg) * copiesOf(cfg)) return { title: 'Database failover in progress', text: `Writes for the affected shard fail while a replica is promoted (about ${MODEL.failoverS} simulated seconds). Reads carry on from the other copies and the cache.`, fix: null };
    if (cfg.replicas === 0) return { title: 'A shard has no replica', text: 'Its primary is down and there is no copy to promote. Those users cannot like, comment or post until it returns.', fix: { label: 'add replicas and restore', patch: { replicas: 2 }, action: 'restore' } };
  }
  if (st.regionDown && st.regionFail > 0) return { title: 'Moving writes out of the lost region', text: 'Replicas in another region are being promoted. Reads are already served by the surviving regions.', fix: null };

  const hot = Object.entries(m.util).filter(([t]) => used(t, cfg)).sort((x, y) => y[1] - x[1])[0];
  const [id, u] = hot;
  const overloaded = u >= 0.85;

  if (overloaded && !cfg.useCache && id === 'db') {
    return { title: 'The database answers every read', text: 'Likes, profiles and posts are read far more often than they change. Put memcache in front.', fix: { label: 'add memcache', patch: { useCache: true }, tiers: ['cache', 'db'] } };
  }
  if (overloaded && cfg.fanout === 'pull' && (id === 'db' || id === 'cache')) {
    return { title: 'Building every feed at read time', text: `Each feed load looks up ${Math.min(cfg.followers, 500)} followed accounts. Prepare feeds when a post is published instead.`, fix: { label: 'switch to hybrid fan-out', patch: { fanout: 'hybrid' }, tiers: ['db', 'cache', 'feed', 'queue', 'fan'] } };
  }
  if (!cfg.cdn && m.util.origin >= 0.85) {
    return { title: 'Your servers are sending every photo', text: `${fmt(m.gbps)} Gbps of images leave your own machines. A CDN serves most of them near the viewer, and costs less per GB.`, fix: { label: 'turn on the CDN', patch: { cdn: true }, tiers: ['cdn', 'origin'] } };
  }
  if (overloaded && !cfg.queue && id === 'api') {
    return { title: 'Uploads are doing everything inline', text: 'The app server resizes photos (and writes follower feeds) while the user waits. Hand that work to a queue.', fix: { label: 'move slow work to a queue', patch: { queue: true }, tiers: ['api', 'queue', 'media', 'fan', 'feed'] } };
  }
  if (cfg.fanout === 'push' && st.celeb + st.fanBacklog > 0 && m.fanDelay > 30) {
    return { title: 'One celebrity post is clogging the queue', text: `Pushing to ${celebFollowers(cfg).toLocaleString('en-US')} feeds takes so long that everyone else’s posts wait behind it. Pull huge accounts at read time instead.`, fix: { label: 'switch to hybrid fan-out', patch: { fanout: 'hybrid' }, action: 'drain' } };
  }
  const draining = { title: 'Draining the backlog', text: 'Capacity is back and the queued work is being processed. Notice that nothing was lost while it waited.', fix: null };
  if (st.fanBacklog > 0 && m.fanCap > m.insertDemand && (id === 'feed' || id === 'fan' || !overloaded)) return draining;
  if (cfg.useCache && st.warm < 0.9 && m.util.db >= 0.85) {
    return {
      title: cfg.lease ? 'Cold cache: waiting for it to refill' : 'Thundering herd on a cold cache',
      text: cfg.lease ? 'The lost keys are being refilled once each. The database is under pressure until that finishes.' : `Many requests miss the same key at once and all query the database (about ${MODEL.herd}× the work). A lease lets one request refill it while the rest wait or use stale data.`,
      fix: cfg.lease ? null : { label: 'turn on cache leases', patch: { lease: true } },
    };
  }
  if (overloaded) {
    const lost = downCount(id, cfg, st);
    const why = {
      api: 'App servers are stateless, so add more.',
      cache: 'Cache nodes are full, and the overflow goes to the database.',
      db: 'Shards are saturated. Add shards (primaries take the writes) or replicas (copies take reads).',
      feed: 'Feed-store nodes are saturated. It is a masterless store, so add nodes.',
      ranker: 'Ranking cannot keep up. The rest of the feeds fall back to newest-first.',
      queue: 'Brokers are saturated, so background work slows down.',
      media: 'Photos wait longer before they can be viewed.',
      fan: 'New posts take longer to reach followers.',
      origin: 'Cache misses are more than the origin can send.',
      cdn: 'The edge sites are full and the overflow lands on your origin.',
      lb: 'The front door itself is full.',
    };
    return {
      title: `Bottleneck: ${TIERS[id].name}`,
      text: `${why[id]}${lost ? ` (${lost} block${lost > 1 ? 's are' : ' is'} down.)` : ''}`,
      fix: { label: `size ${TIERS[id].name.toLowerCase()} for this load`, tiers: [id] },
    };
  }
  if (m.fanDelay > 60 || m.mediaDelay > 60) return draining;
  return null;
}

// ---------- "what if one block dies?" ----------
export function audit(cfg) {
  const healthy = freshState();
  const base = evaluate(cfg, healthy);
  const rows = [];
  const judge = (m) => (m.success < 0.9 || m.mediaOk < 0.9 ? 'outage' : m.success < Math.min(0.995, base.success - 0.002) || m.mediaOk < Math.min(0.995, base.mediaOk - 0.002) || m.fanDelay === Infinity || m.mediaDelay === Infinity || m.fanCap < m.insertDemand * 0.999 || m.mediaCap < m.mediaIn * 0.999 || (cfg.ranking && m.ranked < 0.9) || m.latency > 600 ? 'degraded' : 'ok');

  for (const t of TIER_IDS) {
    if (!used(t, cfg)) continue;
    if (t === 'db') {
      const st = toggleBlock(cfg, healthy, 'db:0:0');
      if (cfg.replicas === 0) rows.push({ tier: t, name: 'A database primary', verdict: 'outage', note: 'no copy to promote' });
      else {
        const after = judge(evaluate(cfg, { ...st, primary: { 0: 1 } }));
        rows.push({ tier: t, name: 'A database primary', verdict: after === 'ok' ? 'brief' : after, note: after === 'ok' ? `writes pause ~${MODEL.failoverS}s on one shard` : 'weaker even after failover' });
      }
      continue;
    }
    const verdict = judge(evaluate(cfg, toggleBlock(cfg, healthy, `${t}:0`)));
    const share = cfg.n[t] / blocksOf(t, cfg);
    rows.push({ tier: t, name: share > 1 ? `${Math.round(share)} ${TIERS[t].one}s (one block)` : `One ${TIERS[t].one}`, verdict, note: cfg.n[t] === 1 ? 'single point of failure' : '' });
  }
  const region = cfg.regions === 3 ? judge(evaluate(cfg, { ...healthy, regionDown: true, warm: 2 / 3 })) : 'outage';
  rows.push({ tier: 'region', name: 'A whole region', verdict: region, note: cfg.regions === 3 ? (region === 'ok' ? 'survivors absorb it' : 'survivors are short of room') : 'you only have one' });
  return rows;
}

// ---------- presets, scenarios, missions ----------
const base = { dau: 7_000_000, followers: 200, fanout: 'push', cdn: true, useCache: true, lease: false, queue: true, ranking: false, precompute: false, replicas: 1, regions: 1 };
const ONE_OF_EACH = Object.fromEntries(TIER_IDS.map((t) => [t, 1]));

export const DAY_ONE = { ...base, dau: 25_000, fanout: 'pull', cdn: false, useCache: false, queue: false, replicas: 0, n: ONE_OF_EACH };
export const ERA_2011 = sized({ ...base });
export const ERA_2016 = sized({ ...base, dau: 300_000_000, fanout: 'hybrid', lease: true, ranking: true, replicas: 2, regions: 3 });
export const TODAY = sized({ ...ERA_2016, dau: 2_000_000_000, precompute: true });
export const DEFAULT_CONFIG = ERA_2011;

export const PRESETS = [
  { id: 'dayOne', label: '🌱 One of each', cfg: DAY_ONE, note: 'The starting point: no cache, no CDN, no queue. Drag users up and watch what breaks first.' },
  { id: 'era2011', label: '📸 2011-style', cfg: ERA_2011, note: 'Cache, CDN, queue and precomputed feeds in one region. The daily-user number is assumed.' },
  { id: 'era2016', label: '🏢 2016-scale', cfg: ERA_2016, note: '300M daily users (from Instagram’s 2016 talk), three regions, ranked feed.' },
  { id: 'today', label: '🌍 Today-scale', cfg: TODAY, note: 'Meta reported 3B monthly users in 2025. The 2B daily figure here is an assumption.' },
];

const mid = sized({ ...base, dau: 10_000_000, fanout: 'hybrid', replicas: 2, lease: true });
const big = sized({ ...ERA_2016 });
const bigPush = sized({ ...ERA_2016, fanout: 'push' });
const kill = (...keys) => (cfg, st) => keys.reduce((s, k) => toggleBlock(cfg, s, k), st);

export const SCENARIOS = {
  dayOne: { cfg: DAY_ONE, select: 'api', msg: 'One of everything. Raise “daily users” and fix each red box as it appears.' },
  noCdn: { cfg: sized({ ...base, cdn: false }), select: 'origin', msg: 'No CDN: your own origin sends every photo. Look at the bill, then turn the CDN on.' },
  pull: { cfg: { ...ERA_2016, fanout: 'pull' }, select: 'db', msg: 'Feeds built at read time, with a fleet sized for precomputed feeds. Watch cache and database.' },
  era2011: { cfg: ERA_2011, select: 'db', msg: 'A 2011-style single-region design. Click any block to take it down.' },
  era2016: { cfg: ERA_2016, select: 'api', msg: '2016-scale: three regions, hybrid fan-out, ranking.' },
  primaryDies: { cfg: mid, act: kill('db:0:0'), select: 'db', msg: 'A database primary just died. Writes on that shard fail until a replica is promoted.' },
  noReplica: { cfg: sized({ ...base, replicas: 0 }), act: kill('db:0:0'), select: 'db', msg: 'The same failure with no replica. It does not recover on its own.' },
  herd: { cfg: { ...big, lease: false, n: { ...big.n, db: Math.ceil(big.n.db * 0.8) } }, act: (cfg, st) => kill('cache:0', 'cache:1', 'cache:2', 'cache:3')(cfg, st), select: 'cache', msg: 'A third of the cache is gone, with no leases. See what reaches the database, then turn leases on.' },
  workers: { cfg: big, act: (cfg, st) => blockKeys('fan', cfg).slice(0, Math.floor(blocksOf('fan', cfg) * 0.75)).reduce((s, k) => toggleBlock(cfg, s, k), st), select: 'fan', msg: 'Most fan-out workers are down. Uploads still succeed; delivery falls behind. Then restore them.' },
  celebPush: { cfg: bigPush, act: celebrityPost, select: 'fan', msg: 'A huge account just posted, and this design pushes to every follower.' },
  celebHybrid: { cfg: big, act: celebrityPost, select: 'fan', msg: 'The same post with hybrid fan-out: followers pull it when they open the app.' },
  ranker: { cfg: big, act: (cfg, st) => blockKeys('ranker', cfg).reduce((s, k) => toggleBlock(cfg, s, k), st), select: 'ranker', msg: 'Ranking is entirely down. Feeds still load, newest first.' },
  region1: { cfg: sized({ ...ERA_2016, regions: 1 }), act: toggleRegion, select: 'api', msg: 'One region, and it just went dark.' },
  region3: { cfg: big, act: toggleRegion, select: 'db', msg: 'Three regions and one just went dark. Watch writes fail briefly, then recover.' },
  dns: { cfg: big, act: (cfg, st) => ({ ...st, dnsDown: true }), select: 'lb', msg: 'DNS stopped answering. Every box is green and nobody can reach you.' },
};

export const MISSIONS = [
  { id: 'i1', title: 'Go viral', text: '10M daily users, everything smooth, bill under $150K a month.', start: DAY_ONE, dau: 10_000_000, budget: 150_000 },
  { id: 'i2', title: 'Nothing is fatal', text: '10M daily users, and no single lost block or region may cause an outage.', start: DEFAULT_CONFIG, dau: 10_000_000, budget: 250_000, resilient: true },
  { id: 'i3', title: 'Celebrity night', text: '300M users. A huge account posts; feeds must never fall 10 s behind. Under $3.2M.', start: bigPush, dau: 300_000_000, budget: 3_200_000, celeb: true },
  { id: 'i4', title: 'Lose a region', text: '300M users, one region down, still smooth. Under $5M a month.', start: sized({ ...ERA_2016, regions: 1 }), dau: 300_000_000, budget: 5_000_000, region: true },
];

export function missionMet(mi, cfg, st, m) {
  if (cfg.dau < mi.dau || cfg.followers < base.followers) return false;
  if (m.status !== 'smooth' || m.monthly > mi.budget) return false;
  if (mi.celeb && (st.celebPosts === 0 || st.fanBacklog > 0 || st.celeb > 0 || st.worstDelay > 10 || !cfg.queue)) return false;
  if (mi.region && (!st.regionDown || st.regionFail > 0)) return false;
  if (mi.resilient && audit(cfg).some((r) => r.verdict === 'outage')) return false;
  return true;
}

// ---------- formatting ----------
export const fmt = (n) => {
  if (!isFinite(n)) return '∞';
  const a = Math.abs(n);
  for (const [size, suffix] of [[1e9, 'B'], [1e6, 'M'], [1e3, 'K']]) {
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
