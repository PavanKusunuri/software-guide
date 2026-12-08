// A deliberately simple, deterministic model of a Netflix-style architecture.
// Numbers are teaching-scale, not Netflix's real figures.

export const CAP = {
  lb: 150000, // requests/s the load balancer tier can route
  api: 1000, // requests/s per API server
  cache: 20000, // ops/s per cache node
  db: 1500, // queries/s per database node
  cdn: 200, // Gbps per CDN appliance
  origin: 200, // Gbps the origin storage can push
};

export const COST = { lb: 6, api: 0.5, cache: 1.5, db: 2.5, cdn: 6, origin: 25 }; // $/hour

export const LIMITS = {
  viewers: [1000, 5000000],
  api: [1, 150],
  cache: [1, 40],
  db: [1, 100],
  cdn: [0, 100],
};

export const DEFAULT_CONFIG = { viewers: 10000, api: 2, cache: 1, db: 1, cdn: 0 };

const REQ_PER_VIEWER = 0.02; // browse/search/metadata requests per second per viewer
const GBPS_PER_VIEWER = 0.002; // ~2 Mbps average stream per concurrent viewer
const CDN_FILL = 0.04; // share of CDN traffic that misses and goes to origin

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// latency grows hyperbolically as a server nears 100% utilisation, then explodes (timeouts)
function lat(base, u) {
  const q = base / (1 - Math.min(u, 0.96));
  return Math.min(3000, u > 1 ? q * (1 + (u - 1) * 3) : q);
}

export function simulate(cfg, jitter = 1) {
  const V = cfg.viewers * jitter;

  // ---------- API path ----------
  const reqRps = V * REQ_PER_VIEWER;
  const lbPass = Math.min(1, CAP.lb / Math.max(reqRps, 1));
  const apiIn = reqRps * lbPass;
  const apiCap = cfg.api * CAP.api;
  const apiPass = Math.min(1, apiCap / Math.max(apiIn, 1));
  const apiServed = apiIn * apiPass;

  const cacheCap = cfg.cache * CAP.cache;
  const overflow = Math.max(0, apiServed - cacheCap); // cache saturated -> straight to DB
  const handled = apiServed - overflow;
  const hitRatio = 0.35 + 0.57 * (1 - Math.exp(-cfg.cache / 2.5));
  const hits = handled * hitRatio;
  const dbIn = handled - hits + overflow;
  const dbCap = cfg.db * CAP.db;
  const dbPass = Math.min(1, dbCap / Math.max(dbIn, 1));
  const dbServed = dbIn * dbPass;

  const success = reqRps > 0 ? (hits + dbServed) / reqRps : 1;
  const effHit = apiServed > 0 ? hits / apiServed : 0;

  const lbU = reqRps / CAP.lb;
  const apiU = apiIn / apiCap;
  const cacheU = apiServed / cacheCap;
  const dbU = dbIn / dbCap;

  const latency =
    lat(4, lbU) +
    lat(18, apiU) +
    effHit * lat(1.5, cacheU) +
    (1 - effHit) * lat(12, dbU);

  // ---------- Video path ----------
  const demand = V * GBPS_PER_VIEWER; // Gbps
  const cdnCap = cfg.cdn * CAP.cdn;
  const cdnServed = Math.min(demand, cdnCap);
  const direct = demand - cdnServed; // traffic with no CDN capacity -> origin
  const originLoad = cdnServed * CDN_FILL + direct;
  const originU = originLoad / CAP.origin;
  const originPass = Math.min(1, CAP.origin / Math.max(originLoad, 0.001));
  const videoOk =
    demand > 0
      ? (cdnServed * (1 - CDN_FILL) + cdnServed * CDN_FILL * originPass + direct * originPass) / demand
      : 1;
  const cdnU = cdnCap > 0 ? demand / cdnCap : 0;
  const startDelay = cdnServed > 0 || direct > 0
    ? (cdnServed * lat(60, Math.min(cdnU, 1.5)) + direct * lat(450, originU)) / Math.max(demand, 0.001)
    : 0;

  // ---------- Verdict ----------
  let status = 'smooth';
  if (success < 0.9 || videoOk < 0.9) status = 'down';
  else if (success < 0.99 || videoOk < 0.98 || latency > 400 || startDelay > 1500) status = 'buffering';

  const cost =
    COST.lb + COST.origin + cfg.api * COST.api + cfg.cache * COST.cache + cfg.db * COST.db + cfg.cdn * COST.cdn;

  const util = { lb: lbU, api: apiU, cache: cacheU, db: dbU, cdn: cdnU, origin: originU };

  return {
    viewers: V,
    reqRps,
    apiIn,
    apiServed,
    hits,
    dbIn,
    dbServed,
    demand,
    cdnServed,
    originLoad,
    hitRatio: effHit,
    success,
    videoOk,
    latency,
    startDelay,
    status,
    cost,
    util,
    drops: { lb: 1 - lbPass, api: 1 - apiPass, db: 1 - dbPass, origin: 1 - originPass },
    bottleneck: findBottleneck(cfg, util, { apiIn, demand }),
  };
}

function findBottleneck(cfg, util, { apiIn, demand }) {
  const entries = [
    ['api', util.api],
    ['cache', util.cache],
    ['db', util.db],
    ['origin', util.origin],
    ['cdn', util.cdn],
  ].sort((a, b) => b[1] - a[1]);
  const [id, u] = entries[0];
  if (u < 0.85) return null;

  const need = (load, per, target = 0.6) => Math.ceil(load / (per * target));
  switch (id) {
    case 'api':
      return {
        id: 'api',
        text: 'API servers are overloaded — requests are queuing and timing out. Scale out the stateless tier.',
        fix: { key: 'api', value: clamp(need(apiIn, CAP.api), ...LIMITS.api) },
      };
    case 'cache':
      return {
        id: 'cache',
        text: 'The cache is saturated, so reads leak through to the database. Add cache nodes.',
        fix: { key: 'cache', value: clamp(need(apiIn, CAP.cache, 0.5), ...LIMITS.cache) },
      };
    case 'db': {
      const missRate = Math.max(0.05, 1 - (0.35 + 0.57 * (1 - Math.exp(-cfg.cache / 2.5))));
      return {
        id: 'db',
        text: 'The database is the bottleneck. Add DB nodes (shard/replicate) — or better, raise the cache hit ratio so fewer queries reach it.',
        fix: { key: 'db', value: clamp(need(apiIn * missRate, CAP.db), ...LIMITS.db) },
      };
    }
    default:
      return {
        id: 'cdn',
        text:
          cfg.cdn === 0
            ? 'All video streams are hitting the origin. Deploy CDN appliances close to viewers.'
            : 'CDN capacity is exhausted and video spills back to the origin. Add CDN appliances.',
        fix: { key: 'cdn', value: clamp(need(demand, CAP.cdn, 0.7), ...LIMITS.cdn) },
      };
  }
}

export function health(u) {
  if (u > 1) return 'critical';
  if (u > 0.8) return 'hot';
  if (u > 0.55) return 'warm';
  return 'ok';
}

export const MISSIONS = [
  { id: 'm1', title: 'Weeknight crowd', viewers: 100000, budget: null, text: 'Keep 100K viewers streaming smoothly.' },
  { id: 'm2', title: 'Weekend binge', viewers: 1000000, budget: 250, text: 'Serve 1M viewers for under $250/hr.' },
  { id: 'm3', title: 'Finale night', viewers: 5000000, budget: 700, text: 'Survive 5M viewers for under $700/hr.' },
];

export const fmt = (n, d = 1) => {
  if (!isFinite(n)) return '∞';
  const a = Math.abs(n);
  if (a >= 1e6) return (n / 1e6).toFixed(d).replace(/\.0$/, '') + 'M';
  if (a >= 1e3) return (n / 1e3).toFixed(a >= 1e5 ? 0 : d).replace(/\.0$/, '') + 'K';
  return Math.round(n).toString();
};
