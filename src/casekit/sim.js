// Shared simulation core for the data-driven case studies in src/cases.
// Each study supplies `sim.flow(cfg, event)`, which turns a configuration into tier loads.
// Everything here is a deterministic teaching model, not any company's real capacity planning.

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/** One horizontally scaled tier: `n` identical units that can each handle `cap`. */
export function tier(load, n, cap) {
  const total = n * cap;
  const u = total > 0 ? load / total : load > 0 ? 99 : 0;
  const pass = load > total ? total / load : 1;
  return { load, total, u, pass, served: load * pass };
}

/** Response time: flat while a tier is quiet, climbing steeply as it nears 100% busy. */
export function lat(base, u) {
  const q = base / (1 - Math.min(u, 0.96));
  return Math.min(4000, u > 1 ? q * (1 + (u - 1) * 3) : q);
}

export function simulate(sim, cfg, event = null, jitter = 1) {
  const r = sim.flow({ ...cfg, load: cfg.load * jitter }, event);
  const cost = Object.entries(sim.parts).reduce((sum, [k, p]) => sum + (cfg[k] ?? 0) * (p.cost ?? 0), sim.baseCost ?? 0) + (r.extraCost ?? 0);
  const limit = sim.latencyLimit ?? 400;
  let status = 'smooth';
  if (r.ok < 0.9) status = 'down';
  else if (r.ok < 0.99 || r.latency > limit || r.degraded) status = 'degraded';
  return { ...r, cost, status, bottleneck: findBottleneck(sim, cfg, r.tiers) };
}

/** Units needed to bring a tier to a comfortable 60% busy. */
export const unitsFor = (part, load) => clamp(Math.ceil(load / (part.cap * 0.6)), part.min, part.max);

function findBottleneck(sim, cfg, tiers) {
  const hot = Object.entries(tiers).filter(([k, t]) => t.u >= 0.85 && sim.parts[k]).sort((a, b) => b[1].u - a[1].u);
  if (!hot.length) return null;
  const [id, t] = hot[0];
  const part = sim.parts[id];
  // Switches and outages change what one unit can do right now, so measure it instead of using part.cap.
  const cap = cfg[id] > 0 && t.total > 0 ? t.total / cfg[id] : part.cap;
  const value = Math.max(unitsFor({ ...part, cap }, t.load), Math.min(cfg[id], part.max));
  const lever = (t.levers ?? part.levers ?? []).map((k) => sim.toggles.find((x) => x.key === k)).find((x) => x && !cfg[x.key]);
  return {
    id, label: part.label, text: t.why ?? part.hot,
    fix: t.unscalable || value <= cfg[id] ? null : { key: id, value },
    lever: lever ? { key: lever.key, label: lever.label } : null,
  };
}

export function defaults(sim) {
  const cfg = { load: sim.load.start };
  for (const [k, p] of Object.entries(sim.parts)) cfg[k] = p.start;
  for (const t of sim.toggles ?? []) cfg[t.key] = false;
  for (const k of sim.knobs ?? []) cfg[k.key] = k.start;
  return cfg;
}

export function missionMet(m, cfg, s) {
  return cfg.load >= m.load && s.status === 'smooth' && s.ok >= 0.99 && (m.budget == null || s.cost <= m.budget)
    && Object.entries(m.set ?? {}).every(([k, v]) => cfg[k] >= v);
}

/** Smooth connector between two diagram boxes, leaving from whichever sides face each other. */
export function link(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  if (Math.abs(dx) >= (a.w + b.w) / 2) {
    const s = Math.sign(dx);
    const x1 = a.x + (s * a.w) / 2;
    const x2 = b.x - (s * b.w) / 2;
    const mx = (x1 + x2) / 2;
    return { d: `M${x1},${a.y} C${mx},${a.y} ${mx},${b.y} ${x2},${b.y}`, x: mx, y: (a.y + b.y) / 2 };
  }
  const s = Math.sign(dy);
  const y1 = a.y + (s * a.h) / 2;
  const y2 = b.y - (s * b.h) / 2;
  const my = (y1 + y2) / 2;
  return { d: `M${a.x},${y1} C${a.x},${my} ${b.x},${my} ${b.x},${y2}`, x: (a.x + b.x) / 2, y: my };
}

export const fmt = (n) => {
  if (!isFinite(n)) return '∞';
  const a = Math.abs(n);
  for (const [size, suffix] of [[1e15, 'Q'], [1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']]) {
    if (a >= size * 0.9995) return `${(n / size).toFixed(a >= size * 100 ? 0 : 1).replace(/\.0$/, '')}${suffix}`;
  }
  return a > 0 && a < 10 ? n.toFixed(1).replace(/\.0$/, '') : Math.round(n).toString();
};
export const pct = (x) => `${(x * 100).toFixed(x > 0.999 || x < 0.0005 ? 0 : 1)}%`;
export const ms = (x) => (x >= 1000 ? `${(x / 1000).toFixed(1)} s` : `${Math.round(x)} ms`);
/** Colour for a value where lower is better. */
export const tone = (v, good, bad) => (v <= good ? '#2ecc71' : v <= bad ? '#f5c542' : '#ff3b4e');
