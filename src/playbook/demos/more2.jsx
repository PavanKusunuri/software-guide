import { useMemo, useRef, useState } from 'react';
import { Demo, Slider, Seg, Btn, Stat, Meter, Log, Check, useTick, rng, sum, fmtMs } from '../ui.jsx';

/* =====================================================================
   26 · Bulkheads
   ===================================================================== */
const POOL = 12;
export function BulkheadDemo() {
  const [bulk, setBulk] = useState(false);
  const [slow, setSlow] = useState(4);
  const [rate, setRate] = useState(6);
  const [view, setView] = useState({ jobs: [], win: [] });
  const S = useRef({ jobs: [], win: [], acc: { c: 0, r: 0 } });
  const P = useRef({}); P.current = { bulk, slow, rate };
  useTick(() => {
    const s = S.current; const p = P.current;
    s.jobs.forEach((j) => { j.rem -= 0.1; }); s.jobs = s.jobs.filter((j) => j.rem > 0);
    const tick = { c: [0, 0], r: [0, 0] };
    ['c', 'r'].forEach((t) => {
      s.acc[t] += p.rate / 10;
      while (s.acc[t] >= 1) {
        s.acc[t] -= 1;
        const used = p.bulk ? s.jobs.filter((j) => j.t === t).length : s.jobs.length;
        if (used < (p.bulk ? POOL / 2 : POOL)) { s.jobs.push({ t, rem: t === 'c' ? 0.2 : p.slow }); tick[t][0] += 1; } else tick[t][1] += 1;
      }
    });
    s.win.push(tick); if (s.win.length > 30) s.win.shift();
    setView({ jobs: s.jobs.map((j) => j.t), win: s.win.slice() });
  }, 100);
  const pct = (t) => { const ok = sum(view.win.map((w) => w[t][0])); const bad = sum(view.win.map((w) => w[t][1])); return ok + bad ? Math.round((ok / (ok + bad)) * 100) : 100; };
  const slots = Array.from({ length: POOL }, (_, i) => view.jobs[i] ?? null);
  const cs = view.jobs.filter((t) => t === 'c').length; const rs = view.jobs.length - cs;
  return (
    <Demo
      stage={
        <>
          <p className="pb-hintline">Your service has <b>{POOL} worker threads</b>. Checkout calls take 0.2 s. The Reviews dependency {bulk ? 'is walled off to 6 threads' : 'shares the same pool'}.</p>
          {bulk ? (
            <div className="pb-two"><div className="pb-card slim"><b>💳 Checkout pool (6)</b><div className="pb-slots big">{Array.from({ length: 6 }, (_, i) => <i key={i} className={i < cs ? 'busy' : 'idle'} />)}</div></div>
              <div className="pb-card slim"><b>⭐ Reviews pool (6)</b><div className="pb-slots big">{Array.from({ length: 6 }, (_, i) => <i key={i} className={i < rs ? 'rev' : 'idle'} />)}</div></div></div>
          ) : (
            <div className="pb-card slim"><b>🧵 Shared thread pool ({POOL})</b><div className="pb-slots big">{slots.map((t, i) => <i key={i} className={t === 'c' ? 'busy' : t === 'r' ? 'rev' : 'idle'} />)}</div></div>
          )}
          <p className="pb-legend-line"><i className="lt" /> checkout call &nbsp; <i style={{ background: '#b57bff' }} /> reviews call (slow)</p>
          <Meter value={100 - pct('c')} max={100} tone="bad" label="Checkout requests rejected (last 3 s)" right={`${100 - pct('c')}%`} />
        </>
      }
      controls={
        <>
          <Check label="Bulkheads: separate pools" checked={bulk} onChange={setBulk} hint="Each dependency gets its own limit." />
          <Slider label="Reviews call duration" value={slow} min={0.2} max={10} step={0.2} onChange={setSlow} fmt={(v) => `${v.toFixed(1)} s`} hint="The slow dependency." />
          <Slider label="Traffic (each type)" value={rate} min={2} max={15} onChange={setRate} fmt={(v) => `${v}/s`} />
        </>
      }
      stats={<>
        <Stat label="Checkout success" value={`${pct('c')}%`} tone={pct('c') > 95 ? 'ok' : 'bad'} sub="the revenue path" />
        <Stat label="Reviews success" value={`${pct('r')}%`} tone={pct('r') > 95 ? 'ok' : 'warn'} sub="nice-to-have" />
      </>}
      note="Without bulkheads, one slow dependency hoards every thread and takes unrelated features down with it. With them, Reviews degrades alone and Checkout never notices — like watertight compartments in a ship."
    />
  );
}

/* =====================================================================
   27 · Blue-green & canary
   ===================================================================== */
export function DeployDemo() {
  const [strat, setStrat] = useState('canary');
  const [bug, setBug] = useState(true);
  const [gate, setGate] = useState(3);
  const [view, setView] = useState({ pct: 0, status: 'v1 is live', bad: 0, hist: [], phase: 'idle' });
  const S = useRef({ pct: 0, phase: 'idle', t: 0, step: 0, bad: 0, hist: [], status: 'v1 is live', roll: 0, obs: [] });
  const P = useRef({}); P.current = { strat, bug, gate };
  const STEPS = [5, 25, 50, 100];
  const deploy = () => { const s = S.current; Object.assign(s, { phase: 'run', t: 0, step: 0, bad: 0, hist: [], roll: 0, obs: [], pct: strat === 'canary' ? 5 : 100, status: strat === 'canary' ? 'canary at 5%…' : 'v2 live for everyone' }); };
  const rollback = () => { const s = S.current; if (s.phase !== 'run') return; if (P.current.strat === 'bigbang') { s.phase = 'rolling'; s.roll = 8; s.status = 'redeploying v1… (slow)'; } else { s.pct = 0; s.phase = 'done'; s.status = 'rolled back instantly'; } };
  useTick(() => {
    const s = S.current; const p = P.current;
    if (s.phase === 'idle' || s.phase === 'done') { setView({ pct: s.pct, status: s.status, bad: s.bad, hist: s.hist.slice(), phase: s.phase }); return; }
    s.t += 1;
    const reqNew = Math.round(100 * (s.pct / 100));
    const bad = p.bug ? Math.round(reqNew * 0.08 * (0.7 + Math.random() * 0.6)) : 0;
    s.bad += bad; s.hist.push(s.pct ? (bad / Math.max(1, reqNew)) * 100 : 0); if (s.hist.length > 40) s.hist.shift();
    s.obs.push(bad / Math.max(1, reqNew) * 100); if (s.obs.length > 4) s.obs.shift();
    if (s.phase === 'rolling') { s.roll -= 1; if (s.roll <= 0) { s.pct = 0; s.phase = 'done'; s.status = 'rolled back after a slow redeploy'; } }
    else if (p.strat === 'canary' && s.t % 5 === 0) {
      const err = sum(s.obs) / s.obs.length;
      if (err > p.gate) { s.pct = 0; s.phase = 'done'; s.status = `🛑 auto-rollback: canary error ${err.toFixed(1)}% > ${p.gate}% gate`; }
      else if (s.step < 3) { s.step += 1; s.pct = STEPS[s.step]; s.status = `canary healthy → ${s.pct}%`; }
      else { s.phase = 'done'; s.status = '✅ v2 fully rolled out'; }
    }
    setView({ pct: s.pct, status: s.status, bad: s.bad, hist: s.hist.slice(), phase: s.phase });
  }, 500);
  return (
    <Demo
      stage={
        <>
          <div className="pb-split"><i className="v1" style={{ width: `${100 - view.pct}%` }}>v1 · {100 - view.pct}%</i><i className="v2" style={{ width: `${view.pct}%` }}>{view.pct ? `v2 · ${view.pct}%` : ''}</i></div>
          <p className={`pb-verdict ${view.phase === 'done' && /🛑|rolled/.test(view.status) ? 'warn' : view.bad > 40 && view.phase === 'run' ? 'bad' : 'ok'}`}>{view.status}</p>
          <div className="pb-ctl-head"><span>Errors seen by users (per tick)</span><b className={view.bad ? 'bad' : ''}>{view.bad} bad responses so far</b></div>
          <div className="pb-strip tall">{view.hist.map((h, i) => <i key={i} style={{ height: `${Math.min(100, 6 + h * 6)}%`, background: h > 1 ? '#ff3b4e' : '#2ecc7188' }} />)}</div>
        </>
      }
      controls={
        <>
          <Seg label="Release strategy" value={strat} onChange={setStrat} options={[{ v: 'bigbang', l: 'Big-bang' }, { v: 'bluegreen', l: 'Blue-green' }, { v: 'canary', l: 'Canary' }]} />
          <Check label="v2 has a hidden bug (8% errors)" checked={bug} onChange={setBug} />
          <Slider label="Canary error gate" value={gate} min={1} max={10} onChange={setGate} fmt={(v) => `${v}%`} disabled={strat !== 'canary'} />
          <div className="pb-col"><Btn tone="primary" onClick={deploy}>🚀 Deploy v2</Btn><Btn tone="danger" onClick={rollback} disabled={view.phase !== 'run'}>⏪ Roll back</Btn></div>
        </>
      }
      stats={<>
        <Stat label="Users who hit the bug" value={view.bad} tone={view.bad > 60 ? 'bad' : view.bad ? 'warn' : 'ok'} />
        <Stat label="Rollback speed" value={strat === 'bigbang' ? '~4 s (redeploy)' : strat === 'bluegreen' ? 'instant (flip back)' : 'automatic'} tone={strat === 'bigbang' ? 'warn' : 'ok'} />
      </>}
      note="Deploy with the bug under each strategy. Big-bang hurts everyone until you notice and redeploy; blue-green hurts everyone but can flip back instantly; canary exposes only a sliver and aborts itself. (You must press Roll back for the first two — as a human would.)"
    />
  );
}

/* =====================================================================
   28 · Distributed tracing
   ===================================================================== */
function build(sc, r) {
  const J = () => 0.9 + r() * 0.2; const sp = []; const add = (name, svc, start, dur, depth, info, err) => sp.push({ name, svc, start, dur, depth, info, err });
  let c = 14 * J(); const invStart = c + 3; let q = invStart + 4; const qs = [];
  if (sc === 'n1') for (let i = 0; i < 12; i++) { qs.push(['SELECT stock WHERE sku=?', q, 18 * J()]); q += 20 * J(); }
  else { const d = sc === 'slowdb' ? 640 * J() : 24 * J(); qs.push(['SELECT stock …', q, d]); q += d; }
  const invDur = q - invStart + 4; c = invStart + invDur + 2;
  const payStart = c;
  let pe = c + 3;
  if (sc === 'retry') { add('POST /charge (attempt 1)', 'payment', pe, 300, 3, 'timed out after 300 ms', true); pe += 340 * J(); }
  add(sc === 'retry' ? 'POST /charge (attempt 2)' : 'POST /charge', 'payment', pe, 88 * J(), 3, 'HTTP 200'); pe += 90;
  const payDur = pe - payStart + 3; c = payStart + payDur + 2;
  const ordDur = c - 6; const total = c + 8;
  sp.unshift({ name: 'GET /checkout', svc: 'gateway', start: 0, dur: total, depth: 0, info: 'entry point · auth + routing' });
  sp.push({ name: 'orders.createOrder', svc: 'orders', start: 6, dur: ordDur, depth: 1, info: 'business logic' });
  sp.push({ name: 'inventory.reserve', svc: 'inventory', start: invStart, dur: invDur, depth: 2, info: 'checks stock' });
  qs.forEach(([n, s, d]) => sp.push({ name: n, svc: 'inventory-db', start: s, dur: d, depth: 3, info: 'database query' }));
  sp.push({ name: 'payment.charge', svc: 'payment', start: payStart, dur: payDur, depth: 2, info: 'calls the card provider' });
  const order = (a) => a.sort((x, y) => x.start - y.start || x.depth - y.depth);
  return { spans: order(sp), total };
}
export function TraceDemo() {
  const [sc, setSc] = useState('normal');
  const [seed, setSeed] = useState(1);
  const [sel, setSel] = useState(null);
  const T = useMemo(() => build(sc, rng(seed * 97 + sc.length)), [sc, seed]);
  const trace = useMemo(() => (seed * 2654435761 >>> 0).toString(16).padStart(8, '0') + 'a91c4e7b02d5f3684b1c9e02', [seed]);
  const slowest = [...T.spans].filter((s) => s.depth > 0).sort((a, b) => b.dur - a.dur)[0];
  const COL = { gateway: '#4cc9f0', orders: '#3ddc84', inventory: '#f5c542', 'inventory-db': '#ff7a59', payment: '#b57bff' };
  const shown = sel ?? slowest;
  return (
    <Demo
      stage={
        <>
          <code className="pb-code inline small">traceparent: 00-{trace}-{(seed * 7919 >>> 0).toString(16).padStart(8, '0')}b3c1d4e6-01</code>
          <div className="pb-wf">
            {T.spans.map((s, i) => (
              <button key={i} className={`pb-wfrow ${s === slowest ? 'slow' : ''} ${shown === s ? 'sel' : ''}`} onClick={() => setSel(s)}>
                <span className="n" style={{ paddingLeft: s.depth * 14 }}>{s.name}</span>
                <span className="bar"><i style={{ left: `${(s.start / T.total) * 100}%`, width: `${Math.max(0.6, (s.dur / T.total) * 100)}%`, background: s.err ? '#ff3b4e' : COL[s.svc] }} /></span>
                <span className="d">{fmtMs(s.dur)}</span>
              </button>
            ))}
          </div>
          <p className="pb-flag"><b>{shown.svc}</b> · {shown.name} · {fmtMs(shown.dur)} ({Math.round((shown.dur / T.total) * 100)}% of the request) — {shown.info}{shown === slowest && !sel ? ' ← slowest span' : ''}</p>
        </>
      }
      controls={
        <>
          <Seg label="What went wrong?" value={sc} onChange={(v) => { setSc(v); setSel(null); }} options={[{ v: 'normal', l: 'Nothing' }, { v: 'slowdb', l: 'Slow DB query' }, { v: 'n1', l: 'N+1 queries' }, { v: 'retry', l: 'Payment retry' }]} />
          <div className="pb-col"><Btn tone="primary" onClick={() => { setSeed((x) => x + 1); setSel(null); }}>📨 Send another request</Btn></div>
          <p className="pb-dim small">Click any bar for details.</p>
        </>
      }
      stats={<>
        <Stat label="Total request time" value={fmtMs(T.total)} tone={T.total > 500 ? 'bad' : 'ok'} />
        <Stat label="Spans" value={T.spans.length} sub="across 5 services" />
        <Stat label="Where the time went" value={slowest.svc} sub={`${Math.round((slowest.dur / T.total) * 100)}% in one span`} tone="warn" />
      </>}
      note="Each service logs its own view; a trace stitches them together with a shared trace ID passed in a header. The waterfall shows at a glance whether time is spent in a slow query, 12 tiny queries (N+1), or a retried call."
    />
  );
}

/* =====================================================================
   29 · Event-driven architecture
   ===================================================================== */
const CONS = [{ id: 'email', n: '📧 Email', rate: 3, ms: 300 }, { id: 'inv', n: '📦 Inventory', rate: 5, ms: 100 }, { id: 'ana', n: '📈 Analytics', rate: 1, ms: 600 }, { id: 'loy', n: '🎁 Loyalty', rate: 4, ms: 200 }];
export function EventDemo() {
  const [mode, setMode] = useState('events');
  const [view, setView] = useState({ prod: 0, off: { email: 0, inv: 0, ana: 0, loy: 0 }, down: {}, failed: 0, ok: 0 });
  const S = useRef({ prod: 0, off: { email: 0, inv: 0, ana: 0, loy: 0 }, acc: { email: 0, inv: 0, ana: 0, loy: 0 }, down: {}, failed: 0, ok: 0 });
  const M = useRef(mode); M.current = mode;
  const snap = () => setView({ prod: S.current.prod, off: { ...S.current.off }, down: { ...S.current.down }, failed: S.current.failed, ok: S.current.ok });
  useTick(() => {
    const s = S.current;
    CONS.forEach((c) => {
      if (s.down[c.id]) return;
      s.acc[c.id] += c.rate * 0.2; const n = Math.floor(s.acc[c.id]); s.acc[c.id] -= n;
      s.off[c.id] = Math.min(s.prod, s.off[c.id] + n);
    });
    snap();
  }, 200);
  const place = (k = 1) => {
    const s = S.current;
    for (let i = 0; i < k; i++) {
      if (M.current === 'direct') {
        if (CONS.some((c) => s.down[c.id])) { s.failed += 1; continue; }
        s.ok += 1; s.prod += 1; CONS.forEach((c) => { s.off[c.id] = s.prod; });
      } else { s.ok += 1; s.prod += 1; }
    }
    snap();
  };
  const toggle = (id) => { S.current.down[id] = !S.current.down[id]; snap(); };
  const reset = () => { S.current = { prod: 0, off: { email: 0, inv: 0, ana: 0, loy: 0 }, acc: { email: 0, inv: 0, ana: 0, loy: 0 }, down: {}, failed: 0, ok: 0 }; snap(); };
  const lat = mode === 'direct' ? sum(CONS.map((c) => c.ms)) : 15;
  return (
    <Demo
      stage={
        <>
          <div className="pb-qbox"><b>🛒 Order service</b><small>{mode === 'events' ? `publishes “OrderPlaced” to the broker — ${view.prod} events in the log` : 'calls each service one after another and waits'}</small></div>
          <div className="pb-cons">
            {CONS.map((c) => {
              const lag = view.prod - view.off[c.id];
              return (
                <div key={c.id} className={`pb-card slim ${view.down[c.id] ? 'danger' : ''}`}>
                  <b>{c.n}</b>
                  <Meter value={lag} max={20} tone={lag > 10 ? 'bad' : lag > 3 ? 'warn' : 'ok'} right={view.down[c.id] ? 'DOWN' : lag ? `${lag} behind` : 'caught up'} />
                  <small className="pb-dim">{c.rate}/s · {c.ms} ms each</small>
                  <Btn small tone={view.down[c.id] ? '' : 'danger'} onClick={() => toggle(c.id)}>{view.down[c.id] ? '🔧 Bring back' : '💥 Take down'}</Btn>
                </div>
              );
            })}
          </div>
        </>
      }
      controls={
        <>
          <Seg label="How do services talk?" value={mode} onChange={(v) => { setMode(v); reset(); }} options={[{ v: 'events', l: 'Events (pub/sub)' }, { v: 'direct', l: 'Direct calls' }]} />
          <div className="pb-col"><Btn tone="primary" onClick={() => place(1)}>🛒 Place an order</Btn><Btn onClick={() => place(10)}>🔥 Burst of 10 orders</Btn><Btn small onClick={reset}>↺ Reset</Btn></div>
        </>
      }
      stats={<>
        <Stat label="Customer waits" value={fmtMs(lat)} tone={mode === 'direct' ? 'warn' : 'ok'} sub={mode === 'direct' ? 'sum of every downstream call' : 'publish and return'} />
        <Stat label="Orders accepted / failed" value={`${view.ok} / ${view.failed}`} tone={view.failed ? 'bad' : 'ok'} />
      </>}
      note="With events the order service doesn't know or care who listens: add consumers freely, and a down consumer simply falls behind and catches up (events are retained). With direct calls the slowest or dead service blocks every order."
    />
  );
}

/* =====================================================================
   30 · Multi-region
   ===================================================================== */
const U = { ny: 'US users', ldn: 'EU users', tyo: 'Asia users' };
const REGS = { use: 'US-East', euw: 'EU-West', apn: 'Asia-Pacific' };
const LATM = { ny: { use: 20, euw: 80, apn: 170 }, ldn: { use: 80, euw: 15, apn: 200 }, tyo: { use: 170, euw: 220, apn: 20 } };
const ORD = { ny: ['use', 'euw', 'apn'], ldn: ['euw', 'use', 'apn'], tyo: ['apn', 'use', 'euw'] };
export function RegionDemo() {
  const [mode, setMode] = useState('single');
  const [down, setDown] = useState({ use: false, euw: false, apn: false });
  const rows = Object.keys(U).map((u) => {
    let reg = null; let note = ''; let tone = 'ok';
    if (mode === 'single') { if (!down.use) reg = 'use'; else { note = 'the only region is down'; tone = 'bad'; } }
    else if (mode === 'passive') {
      if (!down.use) reg = 'use'; else if (!down.euw) { reg = 'euw'; note = 'failed over to standby (~5 min RTO)'; tone = 'warn'; } else { note = 'primary and standby down'; tone = 'bad'; }
    } else { reg = ORD[u].find((r) => !down[r]) || null; if (!reg) { note = 'every region down'; tone = 'bad'; } else if (reg !== ORD[u][0]) { note = 'rerouted to next-nearest region'; tone = 'warn'; } }
    return { u, reg, note, tone, lat: reg ? LATM[u][reg] : null };
  });
  const up = rows.filter((r) => r.reg).length;
  const avg = up ? Math.round(sum(rows.filter((r) => r.reg).map((r) => r.lat)) / up) : 0;
  return (
    <Demo
      stage={
        <>
          <div className="pb-dnsmap">
            {Object.entries(REGS).map(([k, n]) => (
              <div key={k} className={`pb-region ${down[k] ? 'dead' : ''}`}><b>{down[k] ? '☠️' : '🏢'} {n}</b><small>{down[k] ? 'outage' : mode === 'single' && k !== 'use' ? 'not deployed' : mode === 'passive' && k === 'use' ? 'PRIMARY' : mode === 'passive' && k === 'euw' ? 'standby' : mode === 'passive' ? 'not deployed' : 'serving'}</small></div>
            ))}
          </div>
          <table className="pb-table">
            <thead><tr><th>Users</th><th>Served by</th><th>Latency</th><th>Status</th></tr></thead>
            <tbody>{rows.map((r) => <tr key={r.u}><td>{U[r.u]}</td><td>{r.reg ? REGS[r.reg] : '—'}</td><td>{r.lat ? `${r.lat} ms` : '—'}</td><td className={r.tone}>{r.reg ? (r.note || '✓ healthy') : `✗ ${r.note}`}</td></tr>)}</tbody>
          </table>
        </>
      }
      controls={
        <>
          <Seg label="Architecture" value={mode} onChange={setMode} options={[{ v: 'single', l: 'Single region' }, { v: 'passive', l: 'Active-passive' }, { v: 'active', l: 'Active-active' }]} />
          <div className="pb-ctl"><div className="pb-ctl-head"><span>Take a region down</span></div>
            {Object.entries(REGS).map(([k, n]) => <Check key={k} label={n} checked={down[k]} onChange={(v) => setDown({ ...down, [k]: v })} />)}
          </div>
        </>
      }
      stats={<>
        <Stat label="Users still served" value={`${up} / 3 groups`} tone={up === 3 ? 'ok' : up ? 'warn' : 'bad'} />
        <Stat label="Avg latency" value={up ? `${avg} ms` : '—'} tone={avg && avg < 60 ? 'ok' : 'warn'} />
        <Stat label="Relative cost" value={mode === 'single' ? '1×' : mode === 'passive' ? '≈ 1.8×' : '≈ 2.6×'} sub={mode === 'active' ? 'hardest: conflicting writes' : mode === 'passive' ? 'simple, but failover takes time' : 'cheapest, riskiest'} />
      </>}
      note="Single region: one outage is a total outage. Active-passive: a standby takes over, with minutes of downtime and possible data loss. Active-active: every region serves users — best latency and resilience, but writes can conflict and cost is highest."
    />
  );
}
