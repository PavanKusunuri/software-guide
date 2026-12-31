// Pure teaching models behind the Netflix labs. Every number here is invented.
// Nothing is Netflix's real data. Tests: src/__tests__/netflixLabs.test.js

/* ---------- Encoding lab ---------- */
// quality = ceiling × bitrate / (bitrate + half × complexity)
export const RES = [
  { h: 240, ceil: 48, half: 60 },
  { h: 360, ceil: 63, half: 130 },
  { h: 480, ceil: 75, half: 260 },
  { h: 720, ceil: 89, half: 560 },
  { h: 1080, ceil: 100, half: 1100 },
];
const FIXED = [[240, 250], [360, 600], [480, 1100], [720, 2500], [1080, 4500], [1080, 6000]];

export const TITLES = {
  animation: { icon: '🎨', name: 'Flat animation', shots: [0.3, 0.35, 0.55, 0.4, 0.35, 0.5, 0.55, 0.4] },
  drama: { icon: '🗣️', name: 'Dialogue drama', shots: [0.5, 0.6, 0.9, 0.55, 0.85, 0.9, 0.6, 0.7] },
  action: { icon: '💥', name: 'Grainy action', shots: [1.7, 0.9, 1.6, 1.5, 1.0, 1.7, 1.4, 0.8] },
};

export const quality = (h, kbps, c) => {
  const r = RES.find((x) => x.h === h);
  return (r.ceil * kbps) / (kbps + r.half * c);
};

// cheapest resolution + bitrate that reaches quality q for complexity c
function cheapest(q, c) {
  return RES.filter((r) => r.ceil > q)
    .map((r) => ({ h: r.h, kbps: (r.half * c * q) / (r.ceil - q) }))
    .reduce((a, b) => (b.kbps < a.kbps ? b : a));
}

const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
// one setting for the whole title has to hold up in the harder scenes
const titleComplexity = (shots) => [...shots].sort((a, b) => a - b)[Math.floor(0.75 * (shots.length - 1))];

export function ladder(titleId, strategy) {
  const { shots } = TITLES[titleId];
  return FIXED.map(([h, kbps]) => {
    if (strategy === 'fixed') return { h, kbps, q: quality(h, kbps, titleComplexity(shots)) };
    const target = quality(h, kbps, 1); // what the fixed ladder gives an average title
    const best = cheapest(target, titleComplexity(shots));
    const rate = strategy === 'shot' ? best.kbps * (mean(shots) / titleComplexity(shots)) : best.kbps;
    return { h: best.h, kbps: Math.round(rate / 10) * 10, q: target };
  });
}

// the player keeps some headroom below the measured bandwidth
export const pickRung = (rungs, kbpsAvailable) => [...rungs].reverse().find((r) => r.kbps <= kbpsAvailable * 0.8) || null;

/* ---------- Replica lab ---------- */
export const LEVELS = { ONE: 1, QUORUM: 2, ALL: 3 };
export const freshReplicas = () => ['a', 'b', 'c'].map((z) => ({ zone: z, up: true, version: 1 }));

export function write(replicas, level, version) {
  const need = LEVELS[level];
  const up = replicas.filter((r) => r.up);
  if (up.length < need) return { ok: false, replicas };
  // the write is acknowledged once `need` copies have it; the others may still be behind
  const acked = new Set(up.slice(0, need).map((r) => r.zone));
  return { ok: true, replicas: replicas.map((r) => (acked.has(r.zone) ? { ...r, version } : r)) };
}

export function read(replicas, level) {
  const need = LEVELS[level];
  const up = replicas.filter((r) => r.up);
  if (up.length < need) return { ok: false, asked: [] };
  // worst case: the copies that answer first are the most out-of-date ones
  const asked = [...up].sort((a, b) => a.version - b.version).slice(0, need);
  return { ok: true, asked: asked.map((r) => r.zone), version: Math.max(...asked.map((r) => r.version)) };
}

export const repair = (replicas) => {
  const latest = Math.max(...replicas.map((r) => r.version));
  return replicas.map((r) => (r.up ? { ...r, version: latest } : r));
};

/* ---------- Viewing history lab ---------- */
export const RECENT = 200;
export const KB_PER_ENTRY = 0.2;
export const RATIO = 4;
export function history(titles) {
  const live = Math.min(titles, RECENT);
  const old = titles - live;
  return { live, old, wideKB: titles * KB_PER_ENTRY, splitKB: live * KB_PER_ENTRY + (old * KB_PER_ENTRY) / RATIO };
}

/* ---------- Steering lab ---------- */
export const APPLIANCES = [
  { id: 'isp1', name: 'Inside your ISP · box 1', distance: 1, load: 70 },
  { id: 'isp2', name: 'Inside your ISP · box 2', distance: 1, load: 40 },
  { id: 'ixp', name: 'Internet exchange · your city', distance: 2, load: 30 },
  { id: 'far', name: 'Internet exchange · far away', distance: 3, load: 10 },
];
export const steer = (state) =>
  APPLIANCES.filter((a) => state[a.id].healthy && state[a.id].hasFile)
    .sort((a, b) => a.distance - b.distance || a.load - b.load)
    .slice(0, 3);

/* ---------- Fill lab ---------- */
// demand at one provider, by hour of day (peak = 100)
export const DEMAND = [30, 18, 10, 7, 6, 8, 12, 18, 24, 28, 32, 36, 40, 42, 44, 48, 55, 65, 78, 90, 100, 96, 75, 48];
export const WINDOW = [2, 3, 4, 5, 6, 7, 8, 9];
export function fill(missPct, updates) {
  const onDemand = DEMAND.map((d) => (d * missPct) / 100);
  const proactive = DEMAND.map((d, h) => (WINDOW.includes(h) ? updates / WINDOW.length : 0) + d * 0.01);
  const peak = (series) => Math.max(...series.slice(18, 23));
  const total = (series) => series.reduce((s, x) => s + x, 0);
  return { onDemand, proactive, peakOnDemand: peak(onDemand), peakProactive: peak(proactive), totalOnDemand: total(onDemand), totalProactive: total(proactive) };
}

/* ---------- Cost lab ---------- */
export const MIXES = {
  cloud: { label: '☁️ Everything from the cloud', isp: 0, ixp: 0, cloud: 1 },
  ixp: { label: '🔀 Appliances at exchanges', isp: 0, ixp: 0.95, cloud: 0.05 },
  isp: { label: '🏠 Mostly inside ISPs', isp: 0.7, ixp: 0.28, cloud: 0.02 },
};
export const ENCODES = {
  fixed: { label: 'One fixed ladder', bytes: 1, compute: 0.2 },
  title: { label: 'Per title', bytes: 0.8, compute: 0.6 },
  best: { label: 'Per shot + newer codec', bytes: 0.6, compute: 1.5 },
};
const PRICE = { isp: 1, ixp: 2, cloud: 20 }; // relative cost of one byte

// cost index: "everything from the cloud, one fixed ladder" at full demand = 100
export function cost(mixId, encodeId, demand = 1) {
  const m = MIXES[mixId];
  const e = ENCODES[encodeId];
  const delivery = (demand * e.bytes * (m.isp * PRICE.isp + m.ixp * PRICE.ixp + m.cloud * PRICE.cloud) * 100) / PRICE.cloud;
  return { delivery, compute: e.compute, total: delivery + e.compute };
}
