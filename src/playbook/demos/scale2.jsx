import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Demo, Slider, Seg, Btn, Stat, Meter, Log, LineChart, Legend, Check, useTick, clamp, sum, fmtMs } from '../ui.jsx';

/* =====================================================================
   05 · CDN
   ===================================================================== */
const CITIES = [
  { id: 'ny', name: 'New York', x: 110, edge: 'na', direct: 45 },
  { id: 'ldn', name: 'London', x: 300, edge: 'eu', direct: 120 },
  { id: 'bom', name: 'Mumbai', x: 500, edge: 'as', direct: 230 },
  { id: 'tyo', name: 'Tokyo', x: 660, edge: 'as', direct: 210 },
];
const EDGES = { na: { name: 'Edge · N. America', x: 110, toOrigin: 40 }, eu: { name: 'Edge · Europe', x: 300, toOrigin: 110 }, as: { name: 'Edge · Asia', x: 580, toOrigin: 220 } };
const ORIGIN = { x: 380, y: 250 };
const FILES = [
  { v: 'logo', l: '🖼️ logo.png', cache: true, server: 20 },
  { v: 'video', l: '🎞️ video segment', cache: true, server: 60 },
  { v: 'api', l: '👤 /api/me', cache: false, server: 120, t: 'Personalised — must never be shared between users' },
];

export function CdnDemo() {
  const [cdn, setCdn] = useState(true);
  const [file, setFile] = useState('logo');
  const [ttl, setTtl] = useState(30);
  const [, force] = useState(0);
  const [anim, setAnim] = useState(null);
  const S = useRef({ now: 0, cache: { na: {}, eu: {}, as: {} }, n: 0, hits: 0, lat: 0, base: 0, origin: 0, log: [], id: 0 });

  useTick(() => { S.current.now += 1; force((x) => x + 1); }, 250);

  const req = (city, f, animate) => {
    const s = S.current;
    const F = FILES.find((x) => x.v === f);
    const e = EDGES[city.edge];
    const base = city.direct + F.server;
    let lat; let kind;
    if (!cdn) { lat = base; kind = 'DIRECT'; s.origin += 1; }
    else if (!F.cache) { lat = 20 + e.toOrigin + F.server; kind = 'BYPASS'; s.origin += 1; }
    else {
      const c = s.cache[city.edge][f];
      if (c && c > s.now) { lat = 20 + 5; kind = 'HIT'; s.hits += 1; }
      else { lat = 20 + e.toOrigin + F.server; kind = 'MISS'; s.origin += 1; s.cache[city.edge][f] = s.now + ttl; }
    }
    s.n += 1; s.lat += lat; s.base += base;
    if (animate) {
      s.log = [{ id: s.id++, tone: kind === 'HIT' ? 'ok' : kind === 'MISS' ? 'warn' : '', text: `${city.name} → ${F.l.slice(3)}: ${kind === 'HIT' ? '⚡ HIT' : kind === 'MISS' ? '🐢 MISS (fetched from origin, now cached)' : kind === 'BYPASS' ? '↪ not cacheable — passed through' : 'direct to origin'}  ·  ${lat} ms${cdn ? ` (without CDN: ${base} ms)` : ''}` }, ...s.log].slice(0, 6);
      const pts = kind === 'DIRECT' ? [[city.x, 40], [ORIGIN.x, ORIGIN.y], [city.x, 40]] : kind === 'HIT' ? [[city.x, 40], [e.x, 135], [city.x, 40]] : [[city.x, 40], [e.x, 135], [ORIGIN.x, ORIGIN.y], [e.x, 135], [city.x, 40]];
      setAnim({ k: s.id, pts, ms: lat, kind });
    }
    force((x) => x + 1);
  };
  const burst = () => { for (let i = 0; i < 100; i++) req(CITIES[Math.floor(Math.random() * 4)], file, false); S.current.log = [{ id: S.current.id++, tone: 'ok', text: '🔥 100 random users just requested this file — see the stats below' }, ...S.current.log].slice(0, 6); force((x) => x + 1); };
  const purge = () => { S.current.cache = { na: {}, eu: {}, as: {} }; S.current.log = [{ id: S.current.id++, tone: 'warn', text: '🧹 Purged: every edge forgot everything' }, ...S.current.log].slice(0, 6); force((x) => x + 1); };
  const reset = () => { S.current = { ...S.current, n: 0, hits: 0, lat: 0, base: 0, origin: 0, log: [] }; force((x) => x + 1); };

  const s = S.current;
  const F = FILES.find((x) => x.v === file);
  return (
    <Demo
      stage={
        <>
          <svg viewBox="0 0 760 300" className="pb-svg" role="img" aria-label="CDN map">
            {cdn && CITIES.map((c) => <line key={c.id} x1={c.x} y1={52} x2={EDGES[c.edge].x} y2={118} className="cdn-line" />)}
            {Object.entries(EDGES).map(([k, e]) => cdn && <line key={k} x1={e.x} y1={150} x2={ORIGIN.x} y2={ORIGIN.y - 20} className="cdn-line dash" />)}
            {!cdn && CITIES.map((c) => <line key={c.id} x1={c.x} y1={52} x2={ORIGIN.x} y2={ORIGIN.y - 20} className="cdn-line dash long" />)}
            {Object.entries(EDGES).map(([k, e]) => {
              const exp = s.cache[k][file];
              const live = cdn && exp && exp > s.now;
              return (
                <g key={k} opacity={cdn ? 1 : 0.25}>
                  <rect x={e.x - 62} y={118} width={124} height={34} rx={10} className={`cdn-edge ${live ? 'full' : ''}`} />
                  <text x={e.x} y={133} textAnchor="middle" className="cdn-t">{e.name}</text>
                  <text x={e.x} y={146} textAnchor="middle" className="cdn-s">{live ? `cached · ${exp - s.now}s left` : 'empty'}</text>
                </g>
              );
            })}
            <g><rect x={ORIGIN.x - 80} y={ORIGIN.y - 20} width={160} height={40} rx={10} className="cdn-origin" /><text x={ORIGIN.x} y={ORIGIN.y - 2} textAnchor="middle" className="cdn-t">🏢 Origin · Virginia</text><text x={ORIGIN.x} y={ORIGIN.y + 12} textAnchor="middle" className="cdn-s">{s.origin} requests hit me</text></g>
            {CITIES.map((c) => (
              <g key={c.id} onClick={() => req(c, file, true)} style={{ cursor: 'pointer' }} role="button" aria-label={`Request from ${c.name}`}>
                <circle cx={c.x} cy={36} r={19} className="cdn-user" />
                <text x={c.x} y={42} textAnchor="middle" fontSize="18">👤</text>
                <text x={c.x} y={16} textAnchor="middle" className="cdn-t">{c.name}</text>
              </g>
            ))}
            {anim && (
              <motion.circle key={anim.k} r={7} fill={anim.kind === 'HIT' ? '#2ecc71' : anim.kind === 'MISS' ? '#f5c542' : '#4cc9f0'}
                initial={{ cx: anim.pts[0][0], cy: anim.pts[0][1] }}
                animate={{ cx: anim.pts.map((p) => p[0]), cy: anim.pts.map((p) => p[1]) }}
                transition={{ duration: clamp(anim.ms / 160, 0.5, 2.2), ease: 'linear' }} />
            )}
          </svg>
          <p className="pb-hintline">👆 Click a city to send a request for the selected file.</p>
          <Log items={s.log} />
        </>
      }
      controls={
        <>
          <Check label="CDN enabled" checked={cdn} onChange={(v) => { setCdn(v); reset(); }} hint="Turn off to feel what every user suffers without it." />
          <Seg label="Requested file" value={file} onChange={setFile} options={FILES.map((f) => ({ v: f.v, l: f.l, t: f.t }))} />
          {!F.cache && <p className="pb-flag warn">Per-user data has <code>Cache-Control: private</code> — the CDN passes it through.</p>}
          <Slider label="Cache TTL" value={ttl} min={5} max={120} step={5} onChange={setTtl} fmt={(v) => `${v} s`} hint="How long an edge may reuse its copy before re-checking the origin." />
          <div className="pb-col"><Btn onClick={burst}>🔥 100 random users</Btn><Btn onClick={purge}>🧹 Purge edges</Btn><Btn small onClick={reset}>↺ Reset stats</Btn></div>
        </>
      }
      stats={
        <>
          <Stat label="Avg latency" value={s.n ? fmtMs(s.lat / s.n) : '—'} sub={s.n ? `without CDN: ${fmtMs(s.base / s.n)}` : ''} tone={s.n && s.lat < s.base * 0.6 ? 'ok' : ''} />
          <Stat label="Cache hit ratio" value={s.n ? `${Math.round((s.hits / s.n) * 100)}%` : '—'} />
          <Stat label="Origin load" value={s.n ? `${Math.round((s.origin / s.n) * 100)}%` : '—'} sub="of all requests reach origin" tone={s.n && s.origin / s.n < 0.3 ? 'ok' : ''} />
        </>
      }
      note="The first user in each region pays for a MISS and warms the edge; everybody after gets a HIT served from a few ms away. Long TTL = better hit ratio but staler content — which is why you purge (or version file names) on deploys."
    />
  );
}

/* =====================================================================
   06 · Redis cache (cache-aside)
   ===================================================================== */
const NK = 20;
const sampleKey = (skew) => {
  const w = Array.from({ length: NK }, (_, i) => 1 / (i + 1) ** skew);
  let r = Math.random() * sum(w);
  for (let i = 0; i < NK; i++) { r -= w[i]; if (r <= 0) return i; }
  return NK - 1;
};

export function CacheDemo() {
  const [size, setSize] = useState(6);
  const [ttl, setTtl] = useState(20);
  const [rate, setRate] = useState(15);
  const [skew, setSkew] = useState(1);
  const [auto, setAuto] = useState(true);
  const [sel, setSel] = useState(0);
  const [, force] = useState(0);
  const S = useRef({ now: 0, cache: new Map(), db: Array(NK).fill(1), win: [], hist: [], dbq: [], flash: {}, hits: 0, miss: 0, stale: 0, lat: 0, acc: 0 });

  const access = (k) => {
    const s = S.current;
    const e = s.cache.get(k);
    let hit = false;
    if (size > 0 && e && e.exp > s.now) {
      hit = true; e.last = s.now + Math.random(); s.hits += 1; s.lat += 1;
      if (e.ver !== s.db[k]) s.stale += 1;
    } else {
      s.miss += 1; s.lat += 40; s.dbq.push(s.now);
      if (size > 0) {
        if (!e && s.cache.size >= size) { let o = null; s.cache.forEach((v, kk) => { if (o == null || v.last < s.cache.get(o).last) o = kk; }); s.cache.delete(o); }
        s.cache.set(k, { ver: s.db[k], exp: s.now + ttl * 5, last: s.now });
      }
    }
    s.win.push(hit ? 1 : 0); if (s.win.length > 120) s.win.shift();
    s.flash[k] = { hit, t: s.now };
  };

  useTick(() => {
    const s = S.current;
    s.now += 1;
    while (size > 0 && s.cache.size > size) { let o = null; s.cache.forEach((v, kk) => { if (o == null || v.last < s.cache.get(o).last) o = kk; }); s.cache.delete(o); }
    if (auto) { s.acc += rate / 5; while (s.acc >= 1) { s.acc -= 1; access(sampleKey(skew)); } }
    s.dbq = s.dbq.filter((t) => t > s.now - 25);
    s.hist.push(s.win.length ? (sum(s.win) / s.win.length) * 100 : 0); if (s.hist.length > 80) s.hist.shift();
    force((x) => x + 1);
  }, 200);

  const s = S.current;
  const ratio = s.win.length ? sum(s.win) / s.win.length : 0;
  const total = s.hits + s.miss;
  const click = (k) => { setSel(k); access(k); force((x) => x + 1); };
  return (
    <Demo
      stage={
        <>
          <div className="pb-flow">
            <span>📱 App</span><i>→</i><span className="c">⚡ Redis<small>1 ms</small></span><i className="dim">miss →</i><span className="d">🗄️ Database<small>40 ms</small></span>
          </div>
          <div className="pb-keys">
            {Array.from({ length: NK }, (_, k) => {
              const e = s.cache.get(k);
              const live = size > 0 && e && e.exp > s.now;
              const f = s.flash[k] && s.now - s.flash[k].t < 4 ? (s.flash[k].hit ? 'hit' : 'miss') : '';
              const stale = live && e.ver !== s.db[k];
              return (
                <button key={k} className={`pb-key ${live ? 'cached' : ''} ${f} ${stale ? 'stale' : ''} ${sel === k ? 'sel' : ''}`} onClick={() => click(k)} title="Click to read this product">
                  <b>#{k + 1}</b>
                  <small>{live ? (stale ? 'STALE' : 'cached') : 'not cached'}</small>
                  <span className="pb-pop" style={{ height: `${(1 / (k + 1) ** skew) * 100}%` }} />
                </button>
              );
            })}
          </div>
          <p className="pb-hintline">Bars show how popular each product is. Click a tile to read it yourself (green flash = hit, amber = miss).</p>
          <div className="pb-ctl-head"><span>Cache hit ratio over time</span><b>{Math.round(ratio * 100)}%</b></div>
          <LineChart h={110} xMax={80} yMax={100} yFmt={(v) => `${Math.round(v)}%`} series={[{ label: 'hit', data: s.hist, color: '#4cc9f0', area: true }]} />
        </>
      }
      controls={
        <>
          <Slider label="Cache capacity" value={size} min={0} max={NK} onChange={setSize} fmt={(v) => (v === 0 ? 'no cache' : `${v} keys`)} hint="Evicts the Least Recently Used key when full." />
          <Slider label="TTL (time to live)" value={ttl} min={2} max={60} onChange={setTtl} fmt={(v) => `${v} s`} />
          <Slider label="Traffic" value={rate} min={5} max={60} onChange={setRate} fmt={(v) => `${v} req/s`} />
          <Slider label="Popularity skew" value={skew} min={0} max={1.6} step={0.1} onChange={setSkew} fmt={(v) => (v === 0 ? 'uniform' : v.toFixed(1))} hint="Real traffic is lopsided: a few hot keys get most reads." />
          <Check label="Auto traffic" checked={auto} onChange={setAuto} />
          <div className="pb-col">
            <Btn onClick={() => { s.cache.clear(); force((x) => x + 1); }}>🧊 Flush cache (cold start)</Btn>
            <Btn onClick={() => { s.db[sel] += 1; force((x) => x + 1); }}>✏️ Update product #{sel + 1} in DB</Btn>
            <Btn onClick={() => { s.cache.delete(sel); force((x) => x + 1); }}>🗑️ Invalidate key #{sel + 1}</Btn>
          </div>
        </>
      }
      stats={
        <>
          <Stat label="Avg latency" value={total ? `${(s.lat / total).toFixed(1)} ms` : '—'} sub="uncached: 40 ms" tone={total && s.lat / total < 15 ? 'ok' : 'warn'} />
          <Stat label="DB queries / sec" value={(s.dbq.length / 5).toFixed(1)} sub={`without cache: ${rate}`} tone="ok" />
          <Stat label="Stale reads served" value={s.stale} tone={s.stale ? 'bad' : ''} sub="update a row, keep reading it" />
        </>
      }
      note="Cache-aside: read the cache; on a miss read the DB and fill the cache. Notice that even a tiny cache gives a big hit ratio when traffic is skewed. Update a hot row and keep clicking it: you'll see stale data until the TTL expires or you invalidate."
    />
  );
}

/* =====================================================================
   07 · Rate limiting
   ===================================================================== */
const RL = [
  { v: 'fixed', l: 'Fixed window' },
  { v: 'sliding', l: 'Sliding window' },
  { v: 'bucket', l: 'Token bucket' },
];

export function RateLimitDemo() {
  const [algo, setAlgo] = useState('fixed');
  const [limit, setLimit] = useState(5);
  const [win, setWin] = useState(5);
  const [traffic, setTraffic] = useState('steady');
  const [, force] = useState(0);
  const S = useRef({ now: 0, ev: [], tokens: 5, count: 0, wstart: 0, allowed: [], ok: 0, no: 0, last: null });

  const Wt = win * 10;
  const send = () => {
    const s = S.current;
    let ok = false; let retry = 0;
    if (algo === 'fixed') {
      if (Math.floor(s.now / Wt) !== s.wstart) { s.wstart = Math.floor(s.now / Wt); s.count = 0; }
      ok = s.count < limit; if (ok) s.count += 1; retry = (s.wstart + 1) * Wt - s.now;
    } else if (algo === 'sliding') {
      s.allowed = s.allowed.filter((t) => t > s.now - Wt);
      ok = s.allowed.length < limit; if (ok) s.allowed.push(s.now); retry = ok ? 0 : s.allowed[0] + Wt - s.now;
    } else {
      ok = s.tokens >= 1; if (ok) s.tokens -= 1; retry = Math.ceil((1 - s.tokens) / (limit / Wt));
    }
    s.ev.push({ t: s.now, ok }); if (ok) s.ok += 1; else s.no += 1;
    s.last = { ok, retry: Math.ceil(retry / 10), rem: algo === 'bucket' ? Math.floor(s.tokens) : algo === 'fixed' ? Math.max(0, limit - s.count) : Math.max(0, limit - s.allowed.length) };
  };

  useTick(() => {
    const s = S.current;
    s.now += 1;
    if (algo === 'bucket') s.tokens = Math.min(limit, s.tokens + limit / Wt);
    s.ev = s.ev.filter((e) => e.t > s.now - 300);
    if (traffic === 'steady' && s.now % 10 === 0) send();
    if (traffic === 'bursty' && s.now % 30 === 0) for (let i = 0; i < limit + 3; i++) send();
    if (traffic === 'bot' && s.now % 1 === 0) { send(); send(); }
    if (traffic === 'edge') { const m = s.now % Wt; if (m === Wt - 3 || m === 2) for (let i = 0; i < limit; i++) send(); }
    force((x) => x + 1);
  }, 100);

  const reset = () => { S.current = { now: 0, ev: [], tokens: limit, count: 0, wstart: 0, allowed: [], ok: 0, no: 0, last: null }; force((x) => x + 1); };
  const s = S.current;
  const inWin = algo === 'fixed' ? (Math.floor(s.now / Wt) === s.wstart ? s.count : 0) : s.allowed.filter((t) => t > s.now - Wt).length;
  const remaining = Wt - (s.now % Wt);
  // allowed count in any trailing 1s window to show boundary burst
  const burst = Math.max(0, ...s.ev.filter((e) => e.ok).map((e) => s.ev.filter((x) => x.ok && x.t >= e.t && x.t < e.t + 10 + Wt / 5).length));

  return (
    <Demo
      stage={
        <>
          <div className="pb-ctl-head"><span>Last 30 seconds of requests <small className="pb-dim">(green = served, red = 429)</small></span></div>
          <svg viewBox="0 0 600 70" className="pb-svg rl">
            {algo === 'fixed' && Array.from({ length: Math.ceil(300 / Wt) + 1 }, (_, i) => { const t = (Math.floor(s.now / Wt) - i) * Wt; const x = 600 - (s.now - t) * 2; return x > 0 && x < 600 ? <line key={i} x1={x} x2={x} y1={0} y2={70} className="rl-win" /> : null; })}
            {algo === 'sliding' && <rect x={600 - Wt * 2} y={0} width={Wt * 2} height={70} className="rl-slide" />}
            {s.ev.map((e, i) => <rect key={i} x={600 - (s.now - e.t) * 2 - 1.5} y={e.ok ? 14 : 38} width={3} height={e.ok ? 24 : 22} rx={1} fill={e.ok ? '#2ecc71' : '#ff3b4e'} />)}
            <text x={6} y={10} className="tick">older</text><text x={594} y={10} textAnchor="end" className="tick">now</text>
          </svg>
          {algo === 'bucket' ? (
            <div className="pb-bucket">
              <b>🪣 Bucket</b>
              <div>{Array.from({ length: limit }, (_, i) => <i key={i} className={s.tokens >= i + 1 ? 'full' : s.tokens > i ? 'part' : ''} style={{ opacity: s.tokens > i && s.tokens < i + 1 ? 0.35 + (s.tokens - i) * 0.65 : undefined }} />)}</div>
              <small>{s.tokens.toFixed(1)} / {limit} tokens · refills {(limit / win).toFixed(1)}/s. A request costs 1 token. Burst size = bucket size.</small>
            </div>
          ) : (
            <div className="pb-ctl">
              <Meter value={inWin} max={limit} tone={inWin >= limit ? 'bad' : 'ok'} label={algo === 'fixed' ? `Counter in this ${win}s window` : `Requests in the last ${win}s (sliding)`} right={`${inWin} / ${limit}`} />
              {algo === 'fixed' && <small className="pb-dim">Counter resets to 0 in {(remaining / 10).toFixed(1)}s — then a whole new allowance appears at once.</small>}
            </div>
          )}
          <pre className="pb-resp">{s.last ? (s.last.ok ? `HTTP/1.1 200 OK\nX-RateLimit-Limit: ${limit}\nX-RateLimit-Remaining: ${s.last.rem}` : `HTTP/1.1 429 Too Many Requests\nRetry-After: ${Math.max(1, s.last.retry)}\nX-RateLimit-Remaining: 0`) : 'Send a request to see the response…'}</pre>
        </>
      }
      controls={
        <>
          <Seg label="Algorithm" value={algo} onChange={(v) => { setAlgo(v); setTimeout(reset, 0); }} options={RL} />
          <Slider label="Limit" value={limit} min={2} max={15} onChange={(v) => { setLimit(v); S.current.tokens = v; }} fmt={(v) => `${v} requests`} />
          <Slider label="Per window of" value={win} min={2} max={10} onChange={setWin} fmt={(v) => `${v} s`} />
          <div className="pb-row"><Btn tone="primary" onClick={() => { send(); force((x) => x + 1); }}>Send 1</Btn><Btn onClick={() => { for (let i = 0; i < 10; i++) send(); force((x) => x + 1); }}>Burst ×10</Btn></div>
          <Seg label="Automatic client" value={traffic} onChange={setTraffic} options={[{ v: 'off', l: 'Off' }, { v: 'steady', l: 'Polite' }, { v: 'bursty', l: 'Bursty' }, { v: 'bot', l: 'Bot' }, { v: 'edge', l: 'Edge attack', t: 'Sends a full allowance just before and just after a fixed-window reset' }]} />
          <Btn small onClick={reset}>↺ Reset</Btn>
        </>
      }
      stats={
        <>
          <Stat label="Served" value={s.ok} tone="ok" />
          <Stat label="Rejected (429)" value={s.no} tone={s.no ? 'bad' : ''} />
          <Stat label="Peak burst accepted" value={burst} sub={algo === 'fixed' && traffic === 'edge' && burst > limit ? `⚠ ${burst} ≈ 2× the limit!` : 'in a short moment'} tone={algo === 'fixed' && burst > limit * 1.5 ? 'bad' : ''} />
        </>
      }
      note="Pick 'Fixed window' + 'Edge attack': a client that straddles the window reset gets nearly double the limit through. Sliding window and token bucket close that loophole; token bucket additionally lets polite clients save up for a short burst."
    />
  );
}

/* =====================================================================
   08 · Queue + background jobs
   ===================================================================== */
export function QueueDemo() {
  const [mode, setMode] = useState('async');
  const [rate, setRate] = useState(3);
  const [workers, setWorkers] = useState(4);
  const [jt, setJt] = useState(1);
  const [view, setView] = useState({ q: 0, w: [], done: 0, dlq: 0, hist: [], log: [] });
  const S = useRef({ q: [], w: Array(10).fill(null), done: 0, dlq: 0, hist: [], acc: 0, n: 0, log: [], id: 0 });

  const log = (text, tone) => { const s = S.current; s.log = [{ id: s.id++, text, tone }, ...s.log].slice(0, 5); };

  useTick(() => {
    const s = S.current;
    s.n += 1;
    s.acc += rate / 10;
    while (s.acc >= 1) { s.acc -= 1; s.q.push({ attempts: 0 }); }
    for (let i = 0; i < 10; i++) {
      if (i >= workers) { if (s.w[i]) { s.q.unshift(s.w[i].job); s.w[i] = null; } continue; }
      let w = s.w[i];
      if (!w && s.q.length) { const job = s.q.shift(); w = { job, rem: jt * (0.8 + Math.random() * 0.4), full: 0 }; w.full = w.rem; s.w[i] = w; }
      if (w) {
        w.rem -= 0.1;
        if (w.rem <= 0) {
          if (w.job.poison) {
            w.job.attempts += 1;
            if (w.job.attempts >= 3) { s.dlq += 1; log('☠️ Poison job failed 3× → moved to the dead-letter queue for a human to inspect', 'bad'); }
            else { s.q.push(w.job); log(`Job failed (attempt ${w.job.attempts}/3) → back on the queue to retry`, 'warn'); }
          } else s.done += 1;
          s.w[i] = null;
        }
      }
    }
    if (s.n % 5 === 0) { s.hist.push(s.q.length); if (s.hist.length > 80) s.hist.shift(); }
    setView({ q: s.q.length, w: s.w.map((x) => (x ? { p: 1 - x.rem / x.full, poison: x.job.poison } : null)), done: s.done, dlq: s.dlq, hist: s.hist.slice(), log: s.log.slice(), poisonQ: s.q.filter((j) => j.poison).length });
  }, 100);

  const cap = workers / jt;
  const backlog = view.q || 0;
  const syncWait = jt + backlog / cap;
  const over = rate > cap;
  return (
    <Demo
      stage={
        <>
          <div className="pb-qflow">
            <div className="pb-qbox"><b>🌐 Web request</b><small>{mode === 'async' ? 'saves the user, enqueues a job, replies right away' : 'does the slow work itself, user waits'}</small></div>
            <i>→</i>
            <div className="pb-qbox queue">
              <b>📬 Queue <em>{view.q}</em></b>
              <div className="pb-qitems">{Array.from({ length: Math.min(view.q || 0, 48) }, (_, i) => <span key={i} />)}{view.q > 48 && <small>+{view.q - 48}</small>}</div>
            </div>
            <i>→</i>
            <div className="pb-workers">
              {Array.from({ length: 10 }, (_, i) => (
                <div key={i} className={`pb-worker ${i >= workers ? 'off' : ''} ${view.w?.[i]?.poison ? 'poison' : ''}`}>
                  <small>W{i + 1}</small>
                  <span style={{ height: `${(view.w?.[i]?.p || 0) * 100}%` }} />
                </div>
              ))}
            </div>
          </div>
          <div className="pb-row spread">
            <span className="pb-pill ok">✅ done {view.done}</span>
            <span className={`pb-pill ${view.dlq ? 'bad' : ''}`}>☠️ dead-letter queue {view.dlq}</span>
          </div>
          <div className="pb-ctl-head"><span>Queue depth over time</span><b>{view.q}</b></div>
          <LineChart h={110} xMax={80} yMax={Math.max(20, ...(view.hist || [0]))} yFmt={(v) => Math.round(v)} series={[{ label: 'q', data: view.hist || [], color: over ? '#ff3b4e' : '#4cc9f0', area: true }]} />
          <Log items={view.log || []} max={3} />
        </>
      }
      controls={
        <>
          <Seg label="How does the web request behave?" value={mode} onChange={setMode} options={[{ v: 'sync', l: 'Synchronous' }, { v: 'async', l: 'Queue + workers' }]} />
          <Slider label="Jobs arriving" value={rate} min={1} max={20} onChange={setRate} fmt={(v) => `${v} / sec`} />
          <Slider label="Workers" value={workers} min={1} max={10} onChange={setWorkers} />
          <Slider label="Time per job" value={jt} min={0.5} max={5} step={0.5} onChange={setJt} fmt={(v) => `${v} s`} hint="e.g. send email, resize image, call a slow partner API" />
          <div className="pb-col">
            <Btn onClick={() => { S.current.q.push({ attempts: 0, poison: true }); }}>☠️ Enqueue a poison job</Btn>
            <Btn onClick={() => { const s = S.current; const i = s.w.findIndex((x, k) => x && k < workers); if (i >= 0) { s.q.unshift(s.w[i].job); s.w[i] = null; log('💥 A worker crashed mid-job → the job returns to the queue (at-least-once delivery)', 'warn'); } }}>💥 Crash a busy worker</Btn>
            <Btn small onClick={() => { S.current = { q: [], w: Array(10).fill(null), done: 0, dlq: 0, hist: [], acc: 0, n: 0, log: [], id: 0 }; }}>↺ Reset</Btn>
          </div>
        </>
      }
      stats={
        <>
          <Stat label="User waits" value={mode === 'async' ? '≈ 20 ms' : fmtMs(syncWait * 1000)} tone={mode === 'async' ? 'ok' : syncWait > 4 ? 'bad' : 'warn'} sub={mode === 'async' ? 'just enqueue and return' : 'does the work inline'} />
          <Stat label="Worker capacity" value={`${cap.toFixed(1)} jobs/s`} sub={`arriving: ${rate}/s`} tone={over ? 'bad' : 'ok'} />
          <Stat label="Backlog clears in" value={over ? 'never (growing)' : backlog ? fmtMs((backlog / (cap - rate + 0.0001)) * 1000) : '—'} tone={over ? 'bad' : 'ok'} sub={over ? 'add workers!' : ''} />
        </>
      }
      note="A queue absorbs bursts: the web tier stays fast, and workers drain at their own pace. If arrivals exceed capacity the queue grows without bound — the fix is more workers (or shedding load). Poison jobs get a few retries, then land in a dead-letter queue instead of blocking everyone."
    />
  );
}
