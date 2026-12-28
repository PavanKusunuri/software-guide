// Capacity model shared by the new case studies. Teaching numbers, not any company's.
// Traffic is split into flows; each flow walks its path through the nodes, in `order`.
//  - a node that is switched off is skipped (it absorbs nothing)
//  - a `buffer` node passes at most cap×count per second; the excess waits, it is not an error
//  - any other node fails what is above cap×count, and may answer `absorb` of the rest itself

export function defaultBuild(surge) {
  return Object.fromEntries(surge.nodes.map((n) => [n.id, { on: !!n.required || !!n.start, count: 1 }]));
}

export function simulate(surge, build, rps) {
  const flows = surge.flows.map((f) => ({ ...f, live: rps * f.share, sent: rps * f.share, failed: 0, waiting: 0, ms: 0 }));
  const nodes = {};

  for (const n of surge.nodes) {
    const b = build[n.id];
    const on = n.required || b.on;
    const through = flows.filter((f) => f.path.includes(n.id));
    const load = through.reduce((a, f) => a + f.live, 0);
    if (!on) { nodes[n.id] = { on: false, load: 0, util: null, failed: 0, waiting: 0 }; continue; }
    // a booster (e.g. shards) multiplies another node's capacity instead of taking traffic itself
    const boost = surge.nodes.reduce((a, x) => a + (x.boosts === n.id && build[x.id].on ? build[x.id].count : 0), 0);
    const cap = n.cap * b.count * (1 + boost);
    const util = cap === Infinity ? 0 : load / cap;
    const over = load > cap ? 1 - cap / load : 0;
    let failed = 0;
    let waiting = 0;
    for (const f of through) {
      const extra = f.live * over;
      if (n.buffer) { f.waiting += extra; waiting += extra; }
      else { f.failed += extra; failed += extra; }
      f.ms += f.live > 0 ? (n.ms || 1) / (1 - Math.min(n.buffer ? 0.5 : util, 0.95)) : 0;
      f.live -= extra;
      f.live *= 1 - (n.absorb?.[f.id] || 0);
    }
    nodes[n.id] = { on: true, load, util, failed, waiting, cap };
  }

  const failed = flows.reduce((a, f) => a + f.failed, 0);
  const waiting = flows.reduce((a, f) => a + f.waiting, 0);
  const latency = Math.round(flows.reduce((a, f) => a + f.ms * f.share, 0));
  const cost = surge.nodes.reduce((a, n) => a + ((n.required || build[n.id].on) ? n.cost * build[n.id].count : 0), 0);
  const errorPct = rps ? (failed / rps) * 100 : 0;
  return { nodes, failed, waiting, latency, cost, errorPct, healthy: errorPct < 0.5 && latency < surge.sloMs };
}

export function short(n) {
  if (n >= 1e6) return `${+(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `${+(n / 1e3).toFixed(1)}k`;
  return `${Math.round(n)}`;
}
