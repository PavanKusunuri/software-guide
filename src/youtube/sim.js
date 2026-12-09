// Teaching model of a YouTube-style video platform.
// The SHAPE of the system follows what YouTube and Google have published (see data.js).
// The NUMBERS (capacities, rates, prices) are invented teaching assumptions: none of them is
// YouTube's. The value is in how the parts react to each other when you change or break one.

export const TIERS = {
  edge: { icon: '📡', name: 'Edge cache nodes', one: 'edge node', cap: 200, unit: 'Gbps', price: 1200, limits: [1, 6000] },
  video: { icon: '🎞️', name: 'Video origin servers', one: 'video server', cap: 40, unit: 'Gbps', price: 400, limits: [1, 6000] },
  web: { icon: '⚙️', name: 'Web / API servers', one: 'web server', cap: 2000, unit: 'req/s', price: 150, limits: [1, 6000] },
  recs: { icon: '🧠', name: 'Recommendation servers', one: 'recommendation server', cap: 500, unit: 'req/s', price: 600, limits: [1, 3000] },
  mcache: { icon: '⚡', name: 'Metadata cache nodes', one: 'cache node', cap: 100_000, unit: 'reads/s', price: 300, limits: [1, 500] },
  thumb: { icon: '🖼️', name: 'Thumbnail store nodes', one: 'thumbnail node', cap: 20_000, unit: 'reads/s', price: 250, limits: [1, 1000] },
  upload: { icon: '⬆️', name: 'Upload servers', one: 'upload server', cap: 10, unit: 'Gbps', price: 250, limits: [1, 500] },
  worker: { icon: '🎬', name: 'Transcoders', one: 'transcoder', cap: 2, unit: 'video-sec/s', price: 150, limits: [1, 20_000] },
  events: { icon: '📈', name: 'View-event processors', one: 'event processor', cap: 50_000, unit: 'events/s', price: 200, limits: [1, 1000] },
};

export const DB = { cap: 5000, price: 700, shards: [1, 256], replicas: [0, 5] };

export const LIMITS = {
  viewers: [100, 100_000_000], // people watching at the same moment
  uploads: [0.01, 500], // hours of video uploaded per minute
  longTail: [2, 60], // % of watch time on videos too unpopular to cache
  regions: [1, 5],
};

export const MODEL = {
  viewSeconds: 300, // one video view starts every 5 minutes per viewer
  pageRps: 0.02, // page / API requests per viewer per second
  thumbRps: 0.2, // thumbnail requests per viewer per second
  readsPerPage: 5, // metadata reads per page request
  writeRps: 0.001, // likes, comments, history writes per viewer per second
  syncViewWrites: 3, // database writes per view when counting inline
  sqlRecReads: 10, // heavy reads per view when "related videos" is a database query
  eventRps: 0.1, // playback events per viewer per second
  cacheHit: 0.92,
  mbps: 3, // average stream with H.264 only
  vp9Saving: 0.3,
  sourceMbps: 10, // uploaded source file
  inlineCost: 300, // web request-equivalents per second of video encoded on a web server
  thumbWebCost: 0.5, // web request-equivalents per thumbnail served from web-server disks
  accelSpeedup: 20,
  vp9Cost: 5,
  gbPerHourH264: 3,
  gbPerHourVp9: 2,
  storagePrice: 0.01, // $/GB-month
  egressPrice: { own: 0.02, cdn: 0.01, edge: 0.002 }, // $/GB
  secondsPerMonth: 2_600_000,
  failoverTicks: 7,
};

export const MAX_TILES = 24;
export const MAX_SHARD_COLS = 12;

export const tileCount = (n) => Math.min(n, MAX_TILES);
export const shardCols = (cfg) => (cfg.db === 'sharded' ? Math.min(cfg.shards, MAX_SHARD_COLS) : 1);
export const dbShards = (cfg) => (cfg.db === 'sharded' ? cfg.shards : 1);
export const dbReplicas = (cfg) => (cfg.db === 'single' ? 0 : cfg.db === 'replicas' ? Math.max(1, cfg.replicas) : cfg.replicas);
export const dbServers = (cfg) => dbShards(cfg) * (1 + dbReplicas(cfg));

export function used(cfg, tier) {
  if (tier === 'edge') return cfg.delivery !== 'own';
  if (tier === 'recs') return cfg.ranking === 'ml';
  if (tier === 'mcache') return cfg.cache;
  if (tier === 'thumb') return cfg.thumbs === 'store';
  if (tier === 'worker') return cfg.encode !== 'inline';
  if (tier === 'events') return cfg.views === 'async';
  return true;
}

// Edge nodes sit inside internet providers, not in your data centres.
export const tileLostWithDc = (cfg, tier, i) => tier !== 'edge' && i % cfg.regions === 0;
export const dbMemberLostWithDc = (cfg, col, m) => (col + m) % cfg.regions === 0;

export const NO_FAULTS = { down: {}, dcDown: false, failover: {} };

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const pass = (cap, load) => (load <= 0 ? 1 : load > cap ? cap / load : 1);
const ratio = (load, cap) => (load <= 0 ? 0 : cap <= 0 ? 2 : load / cap);

function lat(base, u) {
  const q = base / (1 - Math.min(u, 0.96));
  return Math.min(8000, u > 1 ? q * (1 + (u - 1) * 3) : q);
}

export function aliveFraction(cfg, env, tier) {
  const t = tileCount(cfg[tier]);
  const down = env.down[tier] || [];
  let alive = 0;
  for (let i = 0; i < t; i++) {
    if (down.includes(i)) continue;
    if (env.dcDown && tileLostWithDc(cfg, tier, i)) continue;
    alive++;
  }
  return alive / t;
}

export const workerCap = (cfg) => TIERS.worker.cap * (cfg.encode === 'accel' ? MODEL.accelSpeedup : 1);

// ---- the database: each column of the server room stands for one shard (or a group of shards)
export function dbState(cfg, env, writes, reads) {
  const shards = dbShards(cfg);
  const replicas = dbReplicas(cfg);
  const cols = shardCols(cfg);
  const w = writes / shards;
  const r = reads / shards;
  const down = env.down.db || [];
  const out = { readPass: 0, writePass: 0, util: 0, primaryUtil: 0, replicaUtil: 0, deadShards: 0, failing: 0, cols: [] };

  for (let c = 0; c < cols; c++) {
    const alive = [];
    for (let m = 0; m <= replicas; m++) {
      if (down.includes(`${c}:${m}`)) continue;
      if (env.dcDown && dbMemberLostWithDc(cfg, c, m)) continue;
      alive.push(m);
    }
    let rp = 0;
    let wp = 0;
    let pu = 0;
    let ru = 0;
    const dead = alive.length === 0;
    const failing = !dead && (env.failover[c] || 0) > 0;
    if (dead) {
      pu = 2;
      ru = 2;
      out.deadShards += 1 / cols;
    } else if (alive.length === 1) {
      pu = (w + r) / DB.cap;
      ru = pu;
      rp = pass(DB.cap, w + r);
      wp = rp;
    } else {
      const readers = alive.length - 1;
      pu = w / DB.cap;
      ru = (w + r / readers) / DB.cap; // every replica must also replay every write
      wp = pass(DB.cap, w);
      rp = pass(readers * Math.max(0, DB.cap - w), r);
    }
    if (failing) {
      wp = 0;
      out.failing += 1 / cols;
    }
    out.readPass += rp / cols;
    out.writePass += wp / cols;
    out.primaryUtil = Math.max(out.primaryUtil, pu);
    out.replicaUtil = Math.max(out.replicaUtil, ru);
    out.cols.push({ primary: dead ? null : alive[0], alive: alive.length, failing });
  }
  out.util = Math.max(out.primaryUtil, out.replicaUtil);
  return out;
}

export function flow(cfg, env = NO_FAULTS, jitter = 1) {
  const M = MODEL;
  const V = cfg.viewers * jitter;
  const views = V / M.viewSeconds;
  const uploadVs = cfg.uploads * 60; // seconds of video arriving each second
  const live = {};
  Object.keys(TIERS).forEach((k) => { live[k] = used(cfg, k) ? cfg[k] * aliveFraction(cfg, env, k) : 0; });
  const siteDown = env.dcDown && cfg.regions === 1;

  // ---- video bytes: edge first, whatever is left goes to your own servers
  const popular = 1 - cfg.longTail / 100;
  const saving = cfg.codec === 'h264' ? 0 : cfg.codec === 'popular' ? popular * M.vp9Saving : M.vp9Saving;
  const mbps = M.mbps * (1 - saving);
  const demand = (V * mbps) / 1000; // Gbps
  const hitMax = cfg.delivery === 'edge' ? 0.97 : cfg.delivery === 'cdn' ? 0.92 : 0;
  const wantEdge = demand * popular * hitMax;
  const edgeCap = live.edge * TIERS.edge.cap;
  const edgeServed = Math.min(wantEdge, edgeCap);
  const originRaw = demand - edgeServed;
  const originCap = live.video * TIERS.video.cap;
  // Adaptive bitrate: if the origin is short, players step down to smaller renditions.
  const originDemand = cfg.fallbacks && originRaw > originCap ? Math.max(originCap, originRaw * 0.5) : originRaw;
  const qualityDrop = originRaw > 0 ? 1 - originDemand / originRaw : 0;
  const originServed = Math.min(originDemand, originCap);
  const videoOk = demand > 0 ? (edgeServed + originServed) / (edgeServed + originDemand) : 1;
  const offload = demand > 0 ? edgeServed / demand : 0;

  // ---- web / API tier (and everything the early design piled onto it)
  const pageRps = V * M.pageRps;
  const thumbRps = V * M.thumbRps;
  const thumbOnWeb = cfg.thumbs === 'files' ? thumbRps * M.thumbWebCost : 0;
  const workFactor = cfg.codec === 'h264' ? 1 : cfg.codec === 'popular' ? 1.3 : 1 + M.vp9Cost;
  const encodeOnWeb = cfg.encode === 'inline' ? uploadVs * M.inlineCost * workFactor : 0;
  const webLoad = pageRps + thumbOnWeb + encodeOnWeb;
  const webCap = live.web * TIERS.web.cap;
  const webPass = siteDown ? 0 : pass(webCap, webLoad);

  // ---- recommendations
  const recsLoad = cfg.ranking === 'ml' ? views * webPass : 0;
  const recsCap = live.recs * TIERS.recs.cap;
  const recsPass = pass(recsCap, recsLoad);

  // ---- metadata cache, then the database
  const metaReads = pageRps * webPass * M.readsPerPage;
  const cacheCap = live.mcache * TIERS.mcache.cap;
  const cached = cfg.cache ? Math.min(metaReads, cacheCap) * M.cacheHit : 0;
  const sqlReads = cfg.ranking === 'sql' ? views * webPass * M.sqlRecReads : 0;
  const dbReads = metaReads - cached + sqlReads;
  const baseWrites = V * M.writeRps * webPass;
  const counterWrites = cfg.views === 'sync' ? views * webPass * M.syncViewWrites : views * webPass * 0.02;
  const dbWrites = baseWrites + counterWrites;
  const db = dbState(cfg, env, dbWrites, dbReads);
  const replicaLag = dbReplicas(cfg) > 0 && db.replicaUtil > 0.7 ? Math.min(600, ((db.replicaUtil - 0.7) / 0.3) ** 2 * 30) : 0;

  const readOk = metaReads > 0 ? (cached + (metaReads - cached) * db.readPass) / metaReads : db.readPass;
  const recsOk = cfg.fallbacks ? 1 : cfg.ranking === 'ml' ? recsPass : db.readPass;
  const writeWeight = cfg.views === 'sync' ? 1 : 0.05; // inline counting makes page loads wait on a write
  const pageOk = webPass * readOk * recsOk * (1 - writeWeight * (1 - db.writePass));
  const recsDegraded = cfg.ranking === 'ml' ? 1 - recsPass : 1 - db.readPass;

  // ---- thumbnails
  const thumbEdge = cfg.thumbs === 'store' && cfg.delivery !== 'own' ? 0.9 : 0;
  const thumbLoad = cfg.thumbs === 'store' ? thumbRps * (1 - thumbEdge) : 0;
  const thumbCap = live.thumb * TIERS.thumb.cap;
  const thumbOk = cfg.thumbs === 'files' ? webPass : thumbEdge + (1 - thumbEdge) * (siteDown ? 0 : pass(thumbCap, thumbLoad));

  // ---- upload → transcode → publish
  const ingest = (uploadVs * M.sourceMbps) / 1000; // Gbps
  const uploadCap = live.upload * TIERS.upload.cap;
  const uploadOk = siteDown ? 0 : pass(uploadCap, ingest) * (cfg.encode === 'inline' ? webPass : 1);
  const encodeWork = uploadVs * workFactor * uploadOk;
  const wCap = live.worker * workerCap(cfg);
  const workerU = cfg.encode === 'inline' ? null : ratio(encodeWork, wCap);
  let publishMin; // minutes from upload to watchable
  if (siteDown || uploadOk === 0) publishMin = Infinity;
  else if (cfg.encode === 'inline') publishMin = webPass < 1 ? 240 : 3 + (webLoad / webCap) * 10;
  else if (wCap <= 0) publishMin = Infinity;
  else {
    const base = cfg.encode === 'accel' ? 2 : 8;
    publishMin = workerU <= 0.85 ? base : workerU <= 1 ? base + (workerU - 0.85) * 120 : Math.min(2880, base + 18 + (workerU - 1) * 600);
  }

  // ---- view counting
  const eventLoad = cfg.views === 'async' ? V * M.eventRps : 0;
  const eventCap = live.events * TIERS.events.cap;
  const eventsU = cfg.views === 'async' ? ratio(eventLoad, eventCap) : null;

  // ---- timings
  const edgeBase = cfg.delivery === 'edge' ? 200 : 320;
  const originMs = lat(350, ratio(originDemand, originCap));
  const startup = demand > 0 ? offload * edgeBase + (1 - offload) * originMs + (env.dcDown ? 120 : 0) : 0;
  const webU = ratio(webLoad, webCap);
  const latency =
    lat(30, webU) +
    (cfg.cache ? lat(1, ratio(metaReads, cacheCap)) : 0) +
    lat(8, db.util) +
    (cfg.ranking === 'ml' ? lat(25, ratio(recsLoad, recsCap)) : lat(20, db.util)) +
    (env.dcDown ? 80 : 0);

  // ---- monthly bill if this load ran all month (teaching prices)
  const perMonth = (gbps) => (gbps / 8) * M.secondsPerMonth; // GB
  const bandwidth = perMonth(edgeServed) * M.egressPrice[cfg.delivery] + perMonth(originServed) * M.egressPrice.own;
  let servers = dbServers(cfg) * DB.price;
  Object.entries(TIERS).forEach(([k, t]) => {
    if (!used(cfg, k)) return;
    if (k === 'edge' && cfg.delivery === 'cdn') return; // a rented CDN bills per GB instead
    servers += cfg[k] * (k === 'worker' && cfg.encode === 'accel' ? t.price * 3 : t.price);
  });
  const hoursPerMonth = cfg.uploads * 60 * 24 * 30;
  const gbPerHour = M.gbPerHourH264 + (cfg.codec === 'all' ? M.gbPerHourVp9 : cfg.codec === 'popular' ? M.gbPerHourVp9 * 0.05 : 0);
  const storage = hoursPerMonth * gbPerHour * M.storagePrice;

  const util = {
    edge: used(cfg, 'edge') ? ratio(wantEdge, edgeCap) : null,
    video: ratio(originDemand, originCap),
    web: webU,
    recs: used(cfg, 'recs') ? ratio(recsLoad, recsCap) : null,
    mcache: cfg.cache ? ratio(metaReads, cacheCap) : null,
    db: db.util,
    thumb: used(cfg, 'thumb') ? ratio(thumbLoad, thumbCap) : null,
    upload: ratio(ingest, uploadCap),
    worker: workerU,
    events: eventsU,
  };

  return {
    viewers: V, views, uploadVs, demand, mbps, wantEdge, edgeServed, originRaw, originDemand, originServed, offload, qualityDrop,
    videoOk, pageRps, thumbRps, webLoad, thumbOnWeb, encodeOnWeb, webPass, recsLoad, recsPass, recsDegraded,
    metaReads, cached, sqlReads, dbReads, dbWrites, counterWrites, db, replicaLag, readOk, pageOk, thumbLoad, thumbOk,
    ingest, uploadOk, encodeWork, publishMin, eventLoad, eventsU, startup, latency, util, live,
    cost: { bandwidth, servers, storage, total: bandwidth + servers + storage },
    drops: {
      edge: 0, video: 1 - videoOk, web: 1 - webPass, recs: 1 - recsPass, db: 1 - db.readPass,
      thumb: 1 - thumbOk, upload: 1 - uploadOk,
    },
  };
}

export function statusOf(s) {
  if (s.videoOk < 0.9 || s.pageOk < 0.9) return 'down';
  const slow =
    s.videoOk < 0.995 || s.pageOk < 0.99 || s.thumbOk < 0.98 || s.uploadOk < 0.99 || s.startup > 1800 ||
    s.latency > 700 || s.replicaLag > 5 || s.publishMin > 30 || s.qualityDrop > 0.05 || (s.eventsU ?? 0) > 1 || s.db.failing > 0;
  return slow ? 'slow' : 'smooth';
}

export function simulate(cfg, env = NO_FAULTS, jitter = 1) {
  const s = flow(cfg, env, jitter);
  return { ...s, status: statusOf(s), bottleneck: findBottleneck(cfg, env, s) };
}

// ---- sizing: how many servers would carry this load at about half busy?
const wideOpen = (cfg) => {
  const open = { ...cfg };
  Object.entries(TIERS).forEach(([k, t]) => { open[k] = t.limits[1]; });
  return flow(open, NO_FAULTS);
};

function loadsOf(cfg, s) {
  return {
    edge: s.wantEdge, video: s.originRaw, web: s.webLoad, recs: s.recsLoad, mcache: s.metaReads,
    thumb: s.thumbLoad, upload: s.ingest, worker: s.encodeWork, events: s.eventLoad,
  };
}

export function sizeFor(cfg, tier, target = 0.5) {
  const load = loadsOf(cfg, wideOpen(cfg))[tier];
  const cap = tier === 'worker' ? workerCap(cfg) : TIERS[tier].cap;
  return clamp(Math.ceil(load / (cap * target)), ...TIERS[tier].limits);
}

export function autoSize(cfg, keys = Object.keys(TIERS)) {
  const next = { ...cfg };
  keys.forEach((k) => { if (used(next, k)) next[k] = sizeFor(next, k); });
  return next;
}

// ---- what is hurting most, and one concrete thing to do about it
const NAMES = (n) => n.toLocaleString('en-US');

function findBottleneck(cfg, env, s) {
  const bn = (id, name, text, patch, label, extra = {}) => ({ id, name, text, fix: { patch, label, ...extra } });
  const downTiles = (tier) => (env.down[tier] || []).length > 0;

  if (env.dcDown && cfg.regions === 1) {
    return bn('web', 'Everything was in one data centre', 'With one location, losing it takes every page, upload and cache miss with it. Spread the system over several regions.', { regions: 3 }, 'run in 3 regions');
  }

  // add servers (or restart dead ones) until the tier sits near half busy
  const grow = (tier, name, text) => {
    if (downTiles(tier)) {
      const healthy = flow(cfg, { ...env, down: { ...env.down, [tier]: [] } });
      if ((healthy.util[tier] ?? 0) < 0.85) return bn(tier, name, `${text} Some of them are down: bring them back.`, {}, `restart failed ${TIERS[tier].one}s`, { revive: tier });
    }
    const alive = Math.max(aliveFraction(cfg, env, tier), 0.25);
    const n = clamp(Math.max(Math.ceil(sizeFor(cfg, tier) / alive), cfg[tier] + 1), ...TIERS[tier].limits);
    return bn(tier, name, text, { [tier]: n }, `set to ${NAMES(n)}`);
  };

  const hurt = [];
  const add = (id, u) => { if (u != null && u > 0.85) hurt.push([id, u]); };
  Object.entries(s.util).forEach(([k, u]) => { if (k !== 'edge') add(k, u); });
  // A busy edge only matters when its overflow is hurting the origin.
  if (s.util.edge > 1) hurt.push(['edge', s.util.edge]);
  if (s.db.deadShards > 0) hurt.push(['db', 5]);
  if (!hurt.length) return null;
  hurt.sort((a, b) => b[1] - a[1]);

  let [id] = hurt[0];
  if (id === 'video' && s.util.edge > 1) id = 'edge';

  const withArch = (patch, tiers) => {
    const next = autoSize({ ...cfg, ...patch }, tiers);
    return { ...patch, ...Object.fromEntries(tiers.filter((t) => used(next, t)).map((t) => [t, next[t]])) };
  };

  switch (id) {
    case 'web': {
      if (s.encodeOnWeb > s.webLoad * 0.4) {
        return bn('web', 'Encoding on the web servers', 'Transcoding is eating the machines that should answer pages. Put uploads on a queue and let separate workers do it.', withArch({ encode: 'queue' }, ['worker', 'web']), 'queue + separate transcoders');
      }
      if (s.thumbOnWeb > s.webLoad * 0.4) {
        return bn('web', 'Millions of tiny thumbnail files', 'Each page asks for many small images, and disks full of small files serve them badly. Move thumbnails to their own store.', withArch({ thumbs: 'store' }, ['thumb', 'web']), 'dedicated thumbnail store');
      }
      return grow('web', 'Web / API servers', 'Page requests are queuing. This tier keeps no state, so add servers.');
    }
    case 'video':
      if (cfg.delivery === 'own') {
        return bn('video', 'Your own servers are shipping every byte', 'Video is far heavier than anything else here. Serve popular videos from caches near viewers.', withArch({ delivery: 'cdn' }, ['edge', 'video']), 'put a CDN in front');
      }
      return grow('video', 'Video origin servers', 'Cache misses and the long tail are overloading the origin.');
    case 'edge':
      return grow('edge', 'Edge capacity', 'The edge is full, so video spills back to your origin servers.');
    case 'recs':
      return grow('recs', 'Recommendation servers', cfg.fallbacks ? 'Ranking is overloaded; some pages show a generic list instead.' : 'Ranking is overloaded and pages wait on it, then fail.');
    case 'mcache':
      return grow('mcache', 'Metadata cache', 'Reads that overflow the cache fall through to the database.');
    case 'db': {
      if (s.db.deadShards > 0) {
        if ((env.down.db || []).length) {
          return bn('db', 'A database shard has no server left', 'Its videos, comments and accounts cannot be read or written at all.', {}, 'restart database servers', { revive: 'db' });
        }
        return bn('db', 'A shard had no copy elsewhere', 'The lost data centre held the only copy. Keep replicas in other regions.', { db: cfg.db === 'single' ? 'replicas' : cfg.db, replicas: 2, regions: Math.max(cfg.regions, 3) }, '2 replicas across regions');
      }
      if (cfg.cache && s.util.mcache > 1) {
        return grow('mcache', 'Metadata cache', 'The cache is full, so reads are falling through to the database. Grow the cache before touching the database.');
      }
      if (cfg.views === 'sync' && s.counterWrites > (s.dbWrites + s.dbReads) * 0.15) {
        return bn('db', 'Counting views inside the page request', 'Every view writes to the database straight away. Record events in a stream and add them up later.', withArch({ views: 'async' }, ['events']), 'count views asynchronously');
      }
      if (!cfg.cache && s.metaReads > s.sqlReads) {
        return bn('db', 'Every page reads the database', 'The same popular video rows are read over and over. Cache them in memory.', withArch({ cache: true }, ['mcache']), 'add a metadata cache');
      }
      if (cfg.ranking === 'sql' && s.sqlReads > s.dbReads * 0.5) {
        return bn('db', '“Related videos” is a database query', 'A heavy query on every view competes with everything else. Give recommendations their own service.', withArch({ ranking: 'ml' }, ['recs']), 'separate recommendation service');
      }
      if (cfg.db === 'single') {
        return bn('db', 'One database server', 'Reads and writes share one machine. Add read replicas and send reads to them.', { db: 'replicas', replicas: 2 }, 'primary + 2 replicas');
      }
      const writesPerShard = s.dbWrites / dbShards(cfg);
      const replicas = dbReplicas(cfg);
      if (writesPerShard < DB.cap * 0.4 && replicas < 3) {
        return bn('db', 'Read replicas are saturated', 'Reads outgrew the copies. Add another replica.', { replicas: replicas + 1 }, `${replicas + 1} replicas per shard`);
      }
      const reps = Math.max(replicas, 2);
      const need = Math.ceil(Math.max(s.dbWrites / (DB.cap * 0.35), s.dbReads / (reps * DB.cap * 0.35)));
      const shards = clamp(Math.max(need, dbShards(cfg) * 2), ...DB.shards);
      return bn('db', cfg.db === 'sharded' ? 'Shards are full' : 'Replicas can no longer help', 'Every replica replays every write, so more copies add no write room. Split the data across shards.', { db: 'sharded', shards, replicas: reps }, `${shards} shards × ${reps} replicas`);
    }
    case 'thumb':
      return grow('thumb', 'Thumbnail store', 'Thumbnails are loading slowly or not at all.');
    case 'upload':
      return grow('upload', 'Upload servers', 'Creators’ uploads are stalling. Resumable uploads mean they retry rather than start again.');
    case 'worker': {
      if (cfg.encode !== 'accel' && sizeFor(cfg, 'worker') > 2000) {
        return bn('worker', 'CPUs cannot keep up with uploads', 'Software encoding at this volume needs an enormous fleet. Google built its own video chip for exactly this.', withArch({ encode: 'accel' }, ['worker']), 'use hardware accelerators');
      }
      return grow('worker', 'Transcoders', 'The upload queue is growing, so new videos publish late.');
    }
    case 'events':
      return grow('events', 'View-event processors', 'Nothing fails, but view counts and statistics fall behind.');
    default:
      return null;
  }
}

// ---- the architecture at different points in the story, sized to be healthy
const ARCH_2005 = {
  delivery: 'own', db: 'single', cache: false, thumbs: 'files', encode: 'inline', codec: 'h264',
  views: 'sync', ranking: 'sql', fallbacks: false, regions: 1,
};

const BASE_COUNTS = { edge: 1, video: 1, web: 1, recs: 1, mcache: 1, thumb: 1, upload: 1, worker: 1, events: 1, shards: 1, replicas: 0, longTail: 15 };

export const ERAS = {
  y2005: {
    label: '2005 · One room', short: '2005',
    cfg: autoSize({ ...BASE_COUNTS, ...ARCH_2005, viewers: 500, uploads: 0.05 }),
  },
  y2007: {
    label: '2007 · Firefighting', short: '2007',
    cfg: autoSize({ ...BASE_COUNTS, ...ARCH_2005, viewers: 350_000, uploads: 5, delivery: 'cdn', db: 'replicas', replicas: 5, cache: true, thumbs: 'store', encode: 'queue', views: 'async', regions: 3 }),
  },
  y2012: {
    label: '2010s · Sharded', short: '2010s',
    cfg: autoSize({ ...BASE_COUNTS, ...ARCH_2005, viewers: 3_000_000, uploads: 60, delivery: 'cdn', db: 'sharded', shards: 8, replicas: 3, cache: true, thumbs: 'store', encode: 'queue', codec: 'popular', views: 'async', ranking: 'ml', regions: 3 }),
  },
  today: {
    label: 'Today · Planet scale', short: 'Today',
    cfg: autoSize({ ...BASE_COUNTS, ...ARCH_2005, viewers: 20_000_000, uploads: 500, delivery: 'edge', db: 'sharded', shards: 32, replicas: 3, cache: true, thumbs: 'store', encode: 'accel', codec: 'all', views: 'async', ranking: 'ml', fallbacks: true, regions: 4 }),
  },
};

export const DEFAULT_CONFIG = ERAS.y2005.cfg;

export const TRAFFIC_PRESETS = [
  { label: 'Friends', set: { viewers: 500, uploads: 0.05 } },
  { label: '100M views/day', set: { viewers: 350_000, uploads: 5 } },
  { label: 'Evening peak', set: { viewers: 10_000_000, uploads: 200 } },
  { label: 'World final', set: { viewers: 50_000_000, uploads: 500 } },
];

export const BILL_TARGET = 40_000_000;

export const MISSIONS = [
  { id: 'y1', title: 'Your first viral video', text: 'Start in 2005. Keep 20K viewers smooth.', era: 'y2005', traffic: { viewers: 20_000, uploads: 0.05 } },
  { id: 'y2', title: '100 million views a day', text: 'About 350K watching at once. The 2005 design will not do.', era: 'y2005', traffic: { viewers: 350_000, uploads: 5 } },
  { id: 'y3', title: 'World final night', text: '20M watching, 100 hours uploaded a minute.', era: 'y2012', traffic: { viewers: 20_000_000, uploads: 100 } },
  { id: 'y4', title: 'A data centre goes dark', text: '10M watching with one region gone, and still smooth.', era: 'y2012', traffic: { viewers: 10_000_000, uploads: 60 }, dcDown: true },
  { id: 'y5', title: 'Cut the bill', text: '10M watching, smooth, for under $40M a month.', era: 'y2012', traffic: { viewers: 10_000_000, uploads: 100 }, maxCost: BILL_TARGET },
];

// A mission only counts if the situation was not made easier than it asked.
export function missionMet(m, cfg, env, s) {
  return (
    cfg.viewers >= m.traffic.viewers &&
    cfg.uploads >= m.traffic.uploads &&
    cfg.longTail >= 15 &&
    (!m.dcDown || env.dcDown) &&
    s.status === 'smooth' &&
    (!m.maxCost || s.cost.total <= m.maxCost)
  );
}

export const fmtMoney = (n) => {
  if (n >= 1e9) return `$${(n / 1e9).toFixed(1)}B`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `$${Math.round(n / 1e3)}K`;
  return `$${Math.round(n)}`;
};
export const fmtGbps = (g) => (g >= 1000 ? `${(g / 1000).toFixed(g >= 100_000 ? 0 : 1)} Tbps` : `${g < 10 ? g.toFixed(1) : Math.round(g)} Gbps`);
export const fmtMin = (m) => {
  if (!isFinite(m)) return 'never';
  if (m < 90) return `${Math.max(1, Math.round(m))} min`;
  if (m < 2880) return `${(m / 60).toFixed(1)} h`;
  return '2+ days';
};
export const fmtPct = (p) => `${(p * 100).toFixed(p > 0.9995 || p === 0 ? 0 : 1)}%`;
