// Teaching model of a BookMyShow / redBus-style ticket booking platform.
// Neither company has published the capacity of its booking path, so EVERY number here is a
// teaching assumption (listed in ASSUMPTIONS in data.js). The value is in how the parts react
// to each other, not in the figures themselves.

export const CAP = {
  api: 2000, // requests/s per API gateway server
  search: 3000, // queries/s per search node
  cache: 50_000, // seat-map reads/s per cache node
  lock: 25_000, // hold operations/s per seat-hold shard
  svc: 500, // bookings/s per booking-service instance
  db: 1500, // write transactions/s per database shard
  pay: 300, // payments/s per payment-gateway integration
  worker: 400, // tickets/s per ticket worker
};

export const LIMITS = {
  users: [1000, 20_000_000],
  admit: [50, 20_000],
  api: [1, 1000],
  search: [1, 300],
  cache: [1, 100],
  lock: [1, 64],
  svc: [1, 200],
  db: [1, 64],
  pay: [1, 80],
  worker: [1, 100],
};

export const DEFAULT_CONFIG = {
  users: 50_000, // people on the app right now
  buyPct: 3, // % of them who try to hold seats each minute
  hotPct: 10, // % of attempts aimed at the single hottest show / trip
  hotSeats: 300, // seats in that hottest show / trip
  payOk: 90, // % of payments that succeed
  holdStore: 'redis', // 'redis' = in-memory seat holds, 'db' = row locks in the database
  room: false, // virtual waiting room on?
  admit: 1000, // buyers per second the waiting room lets through
  api: 2,
  search: 1,
  cache: 1,
  lock: 1,
  svc: 1,
  db: 1,
  pay: 1,
  worker: 1,
};

export const MODEL = {
  browseRps: 0.1, // listing/search calls per user per second
  edgeHit: 0.8, // share of browse calls answered at the CDN
  seatShare: 0.15, // share of users looking at a seat map
  refreshS: 4, // seconds between seat-map refreshes
  sessionS: 120, // how long an admitted buyer stays on booking screens
  callsPerAttempt: 3, // API calls per hold attempt
  seatsPerBooking: 2.5,
  contendS: 60, // window in which earlier picks still block later ones
  coldConflict: 0.05, // "seat taken" rate on ordinary shows
  dbWrites: 3, // pending row, confirm, outbox row
  payReach: 0.85, // held bookings that actually attempt payment
};

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const pass = (cap, load) => (load > cap ? cap / load : 1);

function lat(base, u) {
  const q = base / (1 - Math.min(u, 0.96));
  return Math.min(3000, u > 1 ? q * (1 + (u - 1) * 3) : q);
}

// Hash-sharding spreads *different* shows across shards, but one show lives on one shard.
// Returns the load on the busiest shard and the share of all requests that survive it.
function sharded(hot, cold, shards, cap) {
  const total = hot + cold;
  const hottest = hot + cold / shards;
  const survived = total > 0 ? 1 - (hottest / total) * (1 - pass(cap, hottest)) : 1;
  return { total, hottest, util: hottest / cap, pass: survived };
}

export function flow(cfg, jitter = 1) {
  const M = MODEL;
  const U = cfg.users * jitter;

  // ---- browsing: mostly answered at the edge
  const browse = U * M.browseRps;
  const edge = browse * M.edgeHit;
  const searchIn = browse - edge;

  // ---- who gets into the booking flow
  const buyers = U * (cfg.buyPct / 100);
  const demand = buyers / 60; // hold attempts per second
  const admitted = cfg.room ? Math.min(demand, cfg.admit) : demand;
  const turnedToQueue = demand - admitted;
  const waitS = cfg.room && demand > cfg.admit ? buyers / cfg.admit : 0;

  // ---- API gateway
  const wantMap = U * M.seatShare;
  const seatViewers = cfg.room ? Math.min(wantMap, cfg.admit * M.sessionS) : wantMap;
  const mapRps = seatViewers / M.refreshS;
  const apiIn = searchIn + mapRps + admitted * M.callsPerAttempt;
  const apiCap = cfg.api * CAP.api;
  const apiPass = pass(apiCap, apiIn);

  // ---- search + seat-map cache
  const searchLoad = searchIn * apiPass;
  const searchPass = pass(cfg.search * CAP.search, searchLoad);
  const mapIn = mapRps * apiPass;
  const cacheCap = cfg.cache * CAP.cache;
  const spill = Math.max(0, mapIn - cacheCap); // overflow reads fall through to the database

  // ---- seat holds: the contended step
  const hot = cfg.hotPct / 100;
  const attempts = admitted * apiPass;
  const hotAtt = attempts * hot;
  const coldAtt = attempts - hotAtt;
  const x = (hotAtt * M.seatsPerBooking * M.contendS) / cfg.hotSeats;
  const hotConflict = Math.min(0.97, x / (1 + x));

  const useRedis = cfg.holdStore === 'redis';
  const lockStore = useRedis ? sharded(hotAtt, coldAtt, cfg.lock, CAP.lock) : { hottest: 0, util: 0, pass: 1 };

  const hotWon = hotAtt * (1 - hotConflict) * lockStore.pass;
  const coldWon = coldAtt * (1 - M.coldConflict) * lockStore.pass;
  const won = hotWon + coldWon;

  // ---- database. With in-memory holds it only sees winners; with row locks it sees everyone.
  const hotDb = hotWon * M.dbWrites + (useRedis ? 0 : hotAtt) + spill * hot;
  const coldDb = coldWon * M.dbWrites + (useRedis ? 0 : coldAtt) + spill * (1 - hot);
  const db = sharded(hotDb, coldDb, cfg.db, CAP.db);

  // ---- booking service → payment → tickets
  const svcPass = pass(cfg.svc * CAP.svc, won);
  const held = won * svcPass * db.pass;
  const payIn = held * M.payReach;
  const payPass = pass(cfg.pay * CAP.pay, payIn);
  const confirmed = payIn * payPass * (cfg.payOk / 100);
  const workerCap = cfg.worker * CAP.worker;
  const workerU = confirmed / workerCap;
  // Workers pull from a queue: too few of them means tickets arrive late, not that bookings fail.
  const ticketDelay = workerU > 1 ? ((confirmed - workerCap) * 300) / workerCap : 1;

  const util = {
    api: apiIn / apiCap,
    search: searchLoad / (cfg.search * CAP.search),
    cache: mapIn / cacheCap,
    lock: lockStore.util,
    svc: won / (cfg.svc * CAP.svc),
    db: db.util,
    pay: payIn / (cfg.pay * CAP.pay),
    worker: workerU,
  };

  const success = apiPass * lockStore.pass * svcPass * db.pass * payPass;
  const browseOk = apiPass * searchPass;
  const latency =
    lat(20, util.api) + (useRedis ? lat(2, util.lock) : 0) + lat(25, util.svc) + lat(12, util.db);
  const hotSeatsPerS = won > 0 ? confirmed * (hotWon / won) * M.seatsPerBooking : 0;
  const selloutS = hotSeatsPerS > 0 ? cfg.hotSeats / hotSeatsPerS : Infinity;

  return {
    users: U, browse, edge, searchIn: searchLoad, buyers, demand, admitted, turnedToQueue, waitS,
    seatViewers, mapIn, spill, apiIn, attempts, hotAtt, hotConflict,
    conflictRate: attempts > 0 ? 1 - won / (attempts * lockStore.pass) : 0,
    lockLoad: lockStore.hottest, dbLoad: db.total, dbHottest: db.hottest, hotDb,
    hotWrites: hotWon * M.dbWrites + (useRedis ? 0 : hotAtt), // hot-show writes, ignoring cache spill
    won, held, payIn, confirmed, ticketDelay, selloutS, success, browseOk, latency, util,
    drops: {
      api: 1 - apiPass,
      search: 1 - searchPass,
      lock: 1 - lockStore.pass,
      svc: 1 - svcPass,
      db: 1 - db.pass,
      pay: 1 - payPass,
    },
  };
}

export function simulate(cfg, jitter = 1) {
  const s = flow(cfg, jitter);
  const worst = Math.min(s.success, s.browseOk);
  let status = 'smooth';
  if (worst < 0.9) status = 'down';
  else if (worst < 0.99 || s.latency > 400 || s.ticketDelay > 30) status = 'slow';
  return { ...s, status, bottleneck: findBottleneck(cfg, s) };
}

// What would reach the stores if the front tiers were not themselves the limit.
const wideOpen = (cfg, jitter = 1) => flow({ ...cfg, api: LIMITS.api[1], cache: LIMITS.cache[1] }, jitter);

// Highest admit rate (from a short ladder) that keeps both contended stores comfortable.
const LADDER = [20000, 10000, 5000, 3000, 2000, 1500, 1000, 750, 500, 300, 200, 100, 50];
function safeAdmit(cfg) {
  const ok = LADDER.find((admit) => {
    const f = wideOpen({ ...cfg, room: true, admit }, 1.06);
    const lockFine = cfg.holdStore !== 'redis' || f.hotAtt < CAP.lock * 0.7;
    return lockFine && f.hotWrites < CAP.db * 0.6;
  });
  return ok ?? LIMITS.admit[0];
}

function findBottleneck(cfg, s) {
  const [id, u] = Object.entries(s.util).sort((a, b) => b[1] - a[1])[0];
  if (u < 0.85) return null;

  const need = (load, per, t = 0.6) => Math.ceil(load / (per * t));
  const set = (key, v) => {
    const value = clamp(Math.max(v, cfg[key] + 1), ...LIMITS[key]);
    return { patch: { [key]: value }, label: `set to ${value}` };
  };
  const room = () => {
    const admit = safeAdmit(cfg);
    return { patch: { room: true, admit }, label: `waiting room on, admit ${admit.toLocaleString('en-US')}/s` };
  };
  const useRedis = { patch: { holdStore: 'redis' }, label: 'move seat holds in-memory' };

  // One hot show is the problem that more servers cannot solve, so it is diagnosed first.
  const open = wideOpen(cfg);
  const hotLock = cfg.holdStore === 'redis' && open.hotAtt > CAP.lock * 0.85;
  const hotRows = open.hotWrites > CAP.db * 0.85;
  if (hotLock || hotRows) {
    if (cfg.holdStore === 'db') {
      return { id: 'db', name: 'Database (row locks on the hot show)', text: 'Every attempt on the hot show, winner or loser, opens a transaction on the same few rows. Reject losers in memory so only winners reach the database.', fix: useRedis };
    }
    return {
      id: hotLock ? 'lock' : 'db',
      name: 'One hot show',
      text: 'One show lives on one shard, so adding shards cannot split its load. Limit how many buyers reach it at once: use the waiting room.',
      fix: room(),
    };
  }

  const cacheFix = { id: 'cache', name: 'Seat-map cache', text: 'Seat maps are refreshed constantly. Reads that overflow the cache fall through to the booking database. Add cache nodes.', fix: set('cache', need(s.mapIn, CAP.cache)) };

  switch (id) {
    case 'api':
      return { id, name: 'API gateway', text: 'Too many requests for the gateway tier. It is stateless, so add servers.', fix: set('api', need(s.apiIn, CAP.api)) };
    case 'search':
      return { id, name: 'Search', text: 'Movie, event and route searches are queuing. Add search nodes (replicas).', fix: set('search', need(s.searchIn, CAP.search)) };
    case 'cache':
      return cacheFix;
    case 'lock': {
      const shards = Math.ceil((s.attempts - s.hotAtt) / Math.max(CAP.lock * 0.1, CAP.lock * 0.8 - s.hotAtt));
      return { id, name: 'Seat holds', text: 'Hold operations across many shows are saturating the shards. Add shards.', fix: set('lock', shards) };
    }
    case 'svc':
      return { id, name: 'Booking service', text: 'Booking instances are saturated. They are stateless, so add more.', fix: set('svc', need(s.won, CAP.svc)) };
    case 'db': {
      if (s.spill > s.dbLoad * 0.2) return cacheFix; // the database is drowning in seat-map reads, not bookings
      if (cfg.holdStore === 'db') {
        return { id, name: 'Database (row locks)', text: 'Every attempt, winner or loser, opens a transaction on the seat rows. Reject losers in memory so only winners reach the database.', fix: useRedis };
      }
      // The busiest shard carries the hot show plus its slice of everything else; aim under 80%.
      const spare = CAP.db * 0.8 - s.hotDb;
      if (spare < CAP.db * 0.1) {
        return { id, name: 'One hot show', text: 'The hot show alone nearly fills its shard, so more shards will not help. Admit fewer buyers at once.', fix: room() };
      }
      const shards = Math.ceil((s.dbLoad - s.hotDb) / spare);
      return { id, name: 'Database', text: 'Bookings spread across many shows are saturating the shards. Sharding by show/trip splits this load.', fix: set('db', shards) };
    }
    case 'pay':
      return { id, name: 'Payment gateways', text: 'Your payment provider limit is reached. Route across more gateway integrations (or negotiate a higher limit).', fix: set('pay', need(s.payIn, CAP.pay)) };
    default:
      return { id: 'worker', name: 'Ticket workers', text: 'Bookings succeed, but e-tickets and SMS are piling up in the queue. Add workers to drain it.', fix: set('worker', need(s.confirmed, CAP.worker)) };
  }
}

export const MISSIONS = [
  { id: 'b1', title: 'Friday releases', text: '500K users browsing and booking, no errors.', set: { users: 500_000, buyPct: 3, hotPct: 5, hotSeats: 300 } },
  { id: 'b2', title: 'Blockbuster opening', text: '2M users, 40% chasing one 600-seat show.', set: { users: 2_000_000, buyPct: 5, hotPct: 40, hotSeats: 600 } },
  { id: 'b3', title: 'Long-weekend bus rush', text: '3M travellers spread over thousands of buses.', set: { users: 3_000_000, buyPct: 6, hotPct: 2, hotSeats: 40 } },
  { id: 'b4', title: 'Stadium concert drop', text: '10M fans, 50K seats. Sell out inside 10 min, no errors.', set: { users: 10_000_000, buyPct: 20, hotPct: 95, hotSeats: 50_000 }, maxSelloutS: 600 },
];

// A mission only counts if the traffic was not made easier than the mission asked for.
export function missionMet(m, cfg, s) {
  const t = m.set;
  return (
    cfg.users >= t.users &&
    cfg.buyPct >= t.buyPct &&
    cfg.hotPct >= t.hotPct &&
    cfg.hotSeats === t.hotSeats &&
    s.status === 'smooth' &&
    s.success >= 0.995 &&
    s.browseOk >= 0.995 &&
    (!m.maxSelloutS || s.selloutS <= m.maxSelloutS)
  );
}

export const PRESETS = [
  { label: 'Weeknight', set: { users: 200_000, buyPct: 2, hotPct: 5, hotSeats: 300 } },
  { label: 'Opening day', set: { users: 2_000_000, buyPct: 5, hotPct: 40, hotSeats: 600 } },
  { label: 'Concert drop', set: { users: 10_000_000, buyPct: 20, hotPct: 95, hotSeats: 50_000 } },
];

export const fmtTime = (s) => {
  if (!isFinite(s)) return '—';
  if (s < 90) return `${Math.max(1, Math.round(s))} s`;
  if (s < 5400) return `${Math.round(s / 60)} min`;
  return `${(s / 3600).toFixed(1)} h`;
};
