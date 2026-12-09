// Teaching model of a ride-hailing platform.
// Uber has not published per-server capacities or prices, so EVERY capacity and cost here is a
// teaching assumption (listed in ASSUMPTIONS in data.js). The value is in how the parts react to
// load and to failure, not in the figures themselves.

export const TIERS = [
  { id: 'gateway', icon: '🚪', name: 'API gateway', cap: 6000, unit: 'req/s', price: 200, floor: 3, blip: 3 },
  { id: 'push', icon: '📡', name: 'Push servers', cap: 50_000, unit: 'connections', price: 250, floor: 3, blip: 6 },
  { id: 'location', icon: '📍', name: 'Location index', cap: 4000, unit: 'updates/s', price: 350, floor: 3, blip: 2 },
  { id: 'match', icon: '🤝', name: 'Matching', cap: 15, unit: 'requests/s', price: 350, floor: 3, blip: 4 },
  { id: 'eta', icon: '🗺️', name: 'ETA & routing', cap: 800, unit: 'ETAs/s', price: 350, floor: 3, blip: 2 },
  { id: 'trip', icon: '🧾', name: 'Trip service', cap: 70, unit: 'changes/s', price: 200, floor: 3, blip: 3 },
  { id: 'db', icon: '🗄️', name: 'Trip database', cap: 150, unit: 'writes/s', price: 900, floor: 2, blip: 8 },
  { id: 'kafka', icon: '📨', name: 'Event log', cap: 3500, unit: 'events/s', price: 500, floor: 3, blip: 3 },
  { id: 'pay', icon: '💳', name: 'Payments', cap: 15, unit: 'charges/s', price: 200, floor: 2, blip: 2 },
];
export const TIER = Object.fromEntries(TIERS.map((t) => [t.id, t]));
export const MAX_SERVERS = 3000;
export const MAX_TILES = 12;

// Colour of a tier by how busy it is. Sizing aims near 60%, so that has to read as healthy.
export const health = (u) => (u > 1 ? 'critical' : u > 0.85 ? 'hot' : u > 0.7 ? 'warm' : 'ok');

export const MODEL = {
  browseRps: 0.05, // app calls per rider per second
  pollRps: 0.25, // one poll every 4 s per app when there is no push channel
  tripS: 900, // seconds a driver is busy with one trip
  candidates: 8, // drivers whose ETA is compared for one request
  greedyCandidates: 5,
  previewRps: 0.01, // ETA previews per rider per second
  stateChanges: 6, // database writes in the life of a trip
  splitInto: 49, // sub-cells a hot cell is split into (two levels of a 1:7 grid)
  regionSwitchS: 12,
};

export const LIMITS = { riders: [1000, 20_000_000], driversPer100: [5, 40], requestPct: [0.2, 3], hotPct: [0, 80] };

export const DEFAULT_CONFIG = {
  riders: 100_000, // riders with the app open
  driversPer100: 20, // drivers online per 100 riders
  requestPct: 1, // % of riders who request a ride each minute
  hotPct: 5, // % of requests coming from one small area
  pingS: 4, // seconds between driver location updates
  locStore: 'memory', // 'memory' = geo index in RAM, 'sql' = rows in the trip database
  updates: 'push', // 'push' or 'poll'
  matching: 'batched', // 'batched' or 'greedy'
  splitHot: false,
  surge: true,
  replicas: true, // a standby copy of every database shard
  standby: false, // a second region ready to take over
  n: { gateway: 3, push: 5, location: 3, match: 3, eta: 3, trip: 3, db: 2, kafka: 3, pay: 2 },
};

export const NO_FAULTS = { dead: {}, region: null, zone: false };

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const pass = (cap, load) => (load <= 0 ? 1 : cap <= 0 ? 0 : Math.min(1, cap / load));
function lat(base, u) {
  const q = base / (1 - Math.min(u, 0.95));
  return Math.min(2500, u > 1 ? q * (1 + (u - 1) * 2) : q);
}

// Work arriving at each tier. It depends on traffic and design choices, not on how many servers exist.
export function loads(cfg, jitter = 1) {
  const M = MODEL;
  const riders = cfg.riders * jitter;
  const drivers = (riders * cfg.driversPer100) / 100;
  const demand = (riders * cfg.requestPct) / 100 / 60; // people who want a ride, per second
  const baseSupply = drivers / M.tripS; // trips per second the drivers can absorb
  const short = demand / Math.max(baseSupply, 0.001);
  const surgeX = cfg.surge ? 1 + clamp((short - 0.9) * 0.9, 0, 1.8) : 1;
  const supply = baseSupply * (1 + (surgeX - 1) * 0.25); // higher fares bring a few more drivers online
  const requests = demand / (1 + (surgeX - 1) * 0.7); // and some riders decide to wait
  const polling = cfg.updates === 'poll';
  const sql = cfg.locStore === 'sql';
  const pings = drivers / cfg.pingS;
  const poll = polling ? (riders + drivers) * M.pollRps : 0;
  const gateway = riders * M.browseRps + pings + requests * 3 + poll;
  const candidates = cfg.matching === 'batched' ? M.candidates : M.greedyCandidates;
  const tripWrites = Math.min(requests, supply) * M.stateChanges;
  return {
    riders, drivers, demand, supply, requests, surgeX, pings, poll,
    gateway,
    push: polling ? 0 : riders + drivers,
    location: sql ? 0 : pings,
    match: requests,
    eta: requests * candidates + riders * M.previewRps,
    trip: tripWrites,
    db: tripWrites + (sql ? pings : 0),
    kafka: pings + tripWrites,
    pay: Math.min(requests, supply),
  };
}

export const isOff = (cfg, tier) => (tier === 'push' && cfg.updates === 'poll') || (tier === 'location' && cfg.locStore === 'sql');

// How many servers of a tier are dead, and how many died so recently that traffic still goes to them.
function deaths(faults, cfg, tier, now) {
  const entries = Object.entries(faults.dead[tier] || {}).filter(([i]) => Number(i) < cfg.n[tier]);
  const window = TIER[tier].blip + (tier === 'location' ? cfg.pingS : 0); // the index refills on the next ping
  const recent = entries.filter(([, at]) => now - at < window);
  const left = recent.length ? Math.max(...recent.map(([, at]) => window - (now - at))) : 0;
  return { dead: entries.length, recent: recent.length, left };
}

// Each database shard has a primary and, optionally, a standby (faults.dead.standby).
// A shard is unreachable only when every copy of it is gone.
function shards(faults, cfg, now) {
  const standbyDown = faults.dead.standby || {};
  const down = Object.entries(faults.dead.db || {}).filter(([i]) => Number(i) < cfg.n.db);
  let lost = 0;
  let promoting = 0;
  let left = 0;
  for (const [i, at] of down) {
    if (!cfg.replicas || standbyDown[i] != null) lost += 1;
    else if (now - at < TIER.db.blip) {
      promoting += 1;
      left = Math.max(left, TIER.db.blip - (now - at));
    }
  }
  return { dead: down.length, lost, promoting, left };
}

export function flow(cfg, faults = NO_FAULTS, now = 0, jitter = 1) {
  const L = loads(cfg, jitter);
  const tiers = {};
  let settling = 0; // seconds until failure detection and takeover finish

  for (const { id, cap } of TIERS) {
    const n = cfg.n[id];
    const off = isOff(cfg, id);
    const isDb = id === 'db';
    const db = isDb ? shards(faults, cfg, now) : null;
    const { dead, recent, left } = isDb ? { dead: db.dead, recent: db.promoting, left: db.left } : deaths(faults, cfg, id, now);
    const alive = n - dead;
    // Healthy database shards hold different data, so they cannot stand in for an unreachable one.
    const lost = isDb ? db.lost / n : 0;
    // A dead server keeps receiving traffic until something notices.
    const blip = off ? 0 : recent / n;
    const capacity = (isDb ? n - db.lost : alive) * cap;
    const load = off ? 0 : L[id];
    const util = off ? 0 : capacity > 0 ? load / capacity : load > 0 ? 9.99 : 0;
    const ok = off ? 1 : pass(capacity, load * (1 - lost)) * (1 - blip) * (1 - lost);
    if (!off && left > settling) settling = left;
    tiers[id] = { n, dead, alive, off, load, capacity, util, ok, blip, lost, left: off ? 0 : left };
  }

  // Matching is split by area, so a hot spot lands on one server unless the area is split further.
  const hot = L.requests * (cfg.hotPct / 100);
  const cold = L.requests - hot;
  const m = tiers.match;
  const owners = Math.max(0, m.alive);
  let hottest = 0;
  let matchOk = 0;
  if (owners > 0) {
    const hotOwners = cfg.splitHot ? Math.min(owners, MODEL.splitInto) : 1;
    hottest = hot / hotOwners + cold / owners;
    const share = L.requests > 0 ? hot / L.requests : 0;
    matchOk = (share * pass(TIER.match.cap, hottest) + (1 - share) * pass(TIER.match.cap, cold / owners)) * (1 - m.blip);
  }
  m.ok = matchOk;
  m.hottest = hottest;
  m.util = owners > 0 ? hottest / TIER.match.cap : 9.99;

  let regionOk = 1;
  let regionState = 'up';
  if (faults.region != null) {
    const age = now - faults.region;
    if (!cfg.standby) { regionOk = 0; regionState = 'dark'; }
    else if (age < MODEL.regionSwitchS) { regionOk = 0; regionState = 'switching'; settling = MODEL.regionSwitchS - age; }
    else regionState = 'standby';
  }

  // ETA, the event log and payments are NOT on this list: they degrade or queue instead of failing a ride.
  const success = regionOk * tiers.gateway.ok * tiers.push.ok * tiers.location.ok * tiers.match.ok * tiers.trip.ok * tiers.db.ok;
  const supplyShare = pass(L.supply, L.requests);
  const matched = L.requests * success * supplyShare;
  const gotRide = L.demand > 0 ? matched / L.demand : 1;

  const etaFallback = 1 - tiers.eta.ok;
  const stale = 1 - tiers.location.ok;
  const eventShort = Math.max(0, L.kafka - tiers.kafka.capacity);
  const payShort = Math.max(0, L.pay * success - tiers.pay.capacity);

  const sql = cfg.locStore === 'sql';
  const latency = lat(15, tiers.gateway.util) + lat(25, tiers.match.util) + lat(15, tiers.trip.util)
    + lat(10, tiers.db.util) + (sql ? lat(40, tiers.db.util) : lat(4, tiers.location.util));
  const timeToMatch = (cfg.matching === 'batched' ? 2 : 0.3) + (cfg.updates === 'poll' ? 2.5 : 0.2) + latency / 1000;
  const tight = clamp(L.requests / Math.max(L.supply, 0.001) - 0.8, 0, 1);
  const pickupMin = (cfg.matching === 'batched' ? 4.2 : 5)
    * (1 + 0.35 * etaFallback) * (1 + 0.4 * stale) * (1 + tight) * (1 + Math.max(0, cfg.pingS - 4) * 0.02);

  const cost = { compute: 0, data: 0, region: 0 };
  for (const t of TIERS) {
    if (isOff(cfg, t.id)) continue;
    const stateful = t.id === 'db' || t.id === 'kafka';
    cost[stateful ? 'data' : 'compute'] += cfg.n[t.id] * t.price * (t.id === 'db' && cfg.replicas ? 2 : 1);
  }
  if (cfg.standby) cost.region = cost.compute + cost.data;
  const monthly = cost.compute + cost.data + cost.region;
  const perTrip = matched > 0 ? monthly / (matched * 86_400 * 30) : Infinity;

  return {
    ...L, tiers, hot, hottest, success, gotRide, matched, supplyShare, etaFallback, stale,
    eventShort, payShort, latency, timeToMatch, pickupMin, cost, monthly, perTrip,
    lostPerMin: L.requests * (1 - success) * 60,
    regionState, settling,
  };
}

export function simulate(cfg, faults = NO_FAULTS, now = 0, jitter = 1) {
  const s = flow(cfg, faults, now, jitter);
  let status = 'smooth';
  if (s.success < 0.95) status = 'down';
  else if (s.success < 0.995 || s.latency > 600 || s.etaFallback > 0.05 || s.eventShort > 0 || s.payShort > 0) status = 'slow';
  return { ...s, status, bottleneck: findBottleneck(cfg, s) };
}

// Servers needed to run each tier at about 60%, so one loss still leaves headroom.
export function rightSize(cfg) {
  const L = loads(cfg, 1.06);
  return Object.fromEntries(TIERS.map((t) => {
    let need = Math.ceil(L[t.id] / (t.cap * 0.6));
    if (t.id === 'match') {
      const hot = L.requests * (cfg.hotPct / 100);
      const cold = L.requests - hot;
      const perHot = cfg.splitHot ? hot / MODEL.splitInto : hot;
      const spare = t.cap * 0.75 - perHot;
      if (spare > 0) need = Math.max(need, Math.ceil(cold / spare));
      if (cfg.splitHot) need = Math.max(need, Math.ceil(Math.min(MODEL.splitInto, hot / (t.cap * 0.3))));
    }
    return [t.id, clamp(need, t.floor, MAX_SERVERS)];
  }));
}

function findBottleneck(cfg, s) {
  const patch = (p, label) => ({ patch: p, label });
  const scale = (id) => {
    const t = s.tiers[id];
    // matching must also leave room on the server that owns the hot area, which rightSize knows about
    const base = id === 'match' ? rightSize(cfg).match : Math.ceil(t.load / (TIER[id].cap * 0.6));
    const need = base + (id === 'db' && cfg.replicas ? 0 : t.dead);
    const value = clamp(Math.max(need, cfg.n[id] + 1), 1, MAX_SERVERS);
    return patch({ n: { ...cfg.n, [id]: value } }, `set ${TIER[id].name} to ${value}`);
  };

  if (s.regionState === 'dark') {
    return { name: 'Whole region lost', text: 'Everything ran in one place, so nothing is left to take over. A second region must exist BEFORE the outage.', fix: patch({ standby: true }, 'add a standby region') };
  }
  if (s.regionState === 'switching') {
    return { name: 'Failing over to the standby region', text: 'Phones are reconnecting and state is being rebuilt. Wait for it to finish.', fix: null };
  }
  const db = s.tiers.db;
  if (db.lost > 0) {
    return { name: 'A database shard has no live copy', text: cfg.replicas ? 'Its primary and its standby are both down. Restart one of them: other shards hold different data, so they cannot help.' : 'Its trips are unreachable until the server comes back. Other shards hold different data, so they cannot help.', fix: cfg.replicas ? null : patch({ replicas: true }, 'keep a standby for every shard') };
  }
  if (cfg.locStore === 'sql' && db.util > 0.85) {
    return { name: 'Driver locations are hammering the database', text: 'Every driver writes a new position every few seconds, and each one is thrown away moments later. Keep positions in memory.', fix: patch({ locStore: 'memory', n: { ...cfg.n, location: rightSize({ ...cfg, locStore: 'memory' }).location } }, 'use an in-memory geo index') };
  }
  if (cfg.updates === 'poll' && s.tiers.gateway.util > 0.85) {
    return { name: 'Polling is flooding the gateway', text: `${Math.round((s.poll / s.gateway) * 100)}% of requests are apps asking “anything new?”. Push the news to them instead.`, fix: patch({ updates: 'push', n: { ...cfg.n, push: rightSize({ ...cfg, updates: 'push' }).push } }, 'switch to push') };
  }
  const m = s.tiers.match;
  if (cfg.splitHot && s.hot / MODEL.splitInto > TIER.match.cap * 0.9 && m.util > 0.9) {
    return { name: 'A crowd bigger than the split', text: `Even divided into ${MODEL.splitInto} sub-cells, each one gets more than a server can take. More servers will not help: you would split further, queue riders, or let surge pricing thin the crowd.`, fix: null };
  }
  if (!cfg.splitHot && m.alive > 1 && s.hot > TIER.match.cap * 0.5 && m.util > 0.85) {
    return { name: 'One hot area', text: 'The crowd is in one map cell, and one cell belongs to one matching server. Adding servers does not split it. Split the cell into smaller ones.', fix: patch({ splitHot: true }, 'split hot cells') };
  }
  const worst = TIERS.map((t) => t.id).filter((id) => !s.tiers[id].off).sort((a, b) => s.tiers[b].util - s.tiers[a].util)[0];
  // When the whole path is slow, warm tiers are worth pointing at too.
  if (s.tiers[worst].util <= (s.latency > 500 ? 0.7 : 0.9)) return null;
  const why = {
    gateway: 'The front door cannot take the request rate. It keeps no state, so add servers.',
    push: 'There are more open app connections than the servers can hold, so some phones never hear about their ride.',
    location: 'Driver updates arrive faster than the index absorbs them. Riders see drivers where they used to be.',
    match: 'Ride requests are queuing for a matching server.',
    eta: 'ETA calls are overflowing, so matching falls back to straight-line distance. Pickups get slower.',
    trip: 'Trip state changes are backing up.',
    db: 'Trip writes are saturating the shards. More shards spread them.',
    kafka: 'The event log is behind. Rides still work, but analytics and surge pricing see old data.',
    pay: 'Charges are queuing. Riders are not blocked, but the backlog grows.',
  };
  return { name: TIER[worst].name, text: why[worst], fix: scale(worst) };
}

export const MISSIONS = [
  { id: 'u1', title: 'Friday night', text: '1M riders online, everything green.', set: { riders: 1_000_000, requestPct: 1, hotPct: 5 } },
  { id: 'u2', title: 'Stadium lets out', text: '2M riders, 35% of requests from one spot.', set: { riders: 2_000_000, requestPct: 1, hotPct: 35 } },
  { id: 'u3', title: 'Survive a zone outage', text: '500K riders. Kill a zone and stay green.', set: { riders: 500_000, requestPct: 1, hotPct: 5 }, need: 'zone' },
  { id: 'u4', title: 'Survive a region outage', text: '500K riders. Lose the region and recover.', set: { riders: 500_000, requestPct: 1, hotPct: 5 }, need: 'region' },
];

// A mission only counts if the traffic was not made easier than the mission asked for.
export function missionMet(m, cfg, faults, s) {
  const t = m.set;
  return (
    cfg.riders >= t.riders && cfg.requestPct >= t.requestPct && cfg.hotPct >= t.hotPct &&
    (m.need !== 'zone' || faults.zone) &&
    (m.need !== 'region' || faults.region != null) &&
    s.status === 'smooth' && s.settling === 0
  );
}

export const ERAS = [
  { id: 'early', label: '① Early', set: { riders: 2000, updates: 'poll', locStore: 'sql', matching: 'greedy', splitHot: false, surge: false, replicas: false, standby: false, n: { gateway: 1, push: 1, location: 1, match: 1, eta: 1, trip: 1, db: 1, kafka: 1, pay: 1 } } },
  { id: 'split', label: '② Split', set: { riders: 300_000, updates: 'poll', locStore: 'memory', matching: 'greedy', splitHot: false, surge: true, replicas: true, standby: false }, size: true },
  { id: 'today', label: '③ Today-style', set: { riders: 1_000_000, updates: 'push', locStore: 'memory', matching: 'batched', splitHot: true, surge: true, replicas: true, standby: true }, size: true },
];

// Builds a full config from the defaults plus a patch, optionally sizing the servers for it.
export function configFrom(set, size = false) {
  const cfg = { ...DEFAULT_CONFIG, ...set };
  if (size) cfg.n = rightSize(cfg);
  return cfg;
}

// Only servers that exist can die, so ones added afterwards start healthy.
const kill = (tier, count = 1) => (now, cfg) => ({ ...NO_FAULTS, dead: { [tier]: Object.fromEntries(Array.from({ length: Math.min(count, cfg.n[tier]) }, (_, i) => [i, now])) } });

// Ready-made experiments that the chapters below the simulator can launch.
export const SCENARIOS = {
  split: { toast: 'Services split, still polling and matching the nearest driver. Push the riders up.', set: ERAS[1].set, size: true },
  today: { toast: 'Push, batched matching, split cells and a standby region. Now try to break it.', set: ERAS[2].set, size: true },
  early: { toast: 'Early-days setup: one server each, polling, positions in the database. Now drag “Riders online” to the right.', set: ERAS[0].set },
  polling: { toast: 'Servers sized for push, then every app starts polling instead. Look at the gateway, then switch back.', set: { riders: 1_000_000 }, size: true, after: (c) => ({ ...c, updates: 'poll' }) },
  sqlLocations: { toast: 'Driver positions now go into the trip database. Watch it drown.', set: { riders: 300_000, locStore: 'sql' }, size: true, after: (c) => ({ ...c, n: { ...c.n, db: 8 } }) },
  hotspot: { toast: 'A stadium just emptied: 40% of requests come from one spot. Try adding matching servers first.', set: { riders: 1_000_000, hotPct: 40 }, size: true },
  noReplica: { toast: 'No standby copies, and one database shard just died.', set: { riders: 500_000, replicas: false }, size: true, faults: kill('db') },
  dbPrimary: { toast: 'A shard primary died. Watch the standby take over.', set: { riders: 500_000 }, size: true, faults: kill('db') },
  pushDown: { toast: 'A push server died. Its phones must reconnect.', set: { riders: 500_000 }, size: true, faults: kill('push') },
  geoDown: { toast: 'A location server died. Its map cells refill from the next driver updates.', set: { riders: 500_000 }, size: true, faults: kill('location') },
  payDown: { toast: 'Every payment worker is down. Do rides still happen?', set: { riders: 300_000 }, size: true, faults: kill('pay', Infinity) },
  etaDown: { toast: 'Routing is down. Matching falls back to straight-line distance.', set: { riders: 300_000 }, size: true, faults: kill('eta', Infinity) },
  region: { toast: 'The whole region is gone, and a standby region exists. Count the seconds.', set: { riders: 500_000, standby: true }, size: true, faults: (now) => ({ ...NO_FAULTS, region: now }) },
};
