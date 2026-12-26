import { useState } from 'react';
import { Demo, Slider, Seg, Check, Btn, Stat, Meter, Log, fmtN, fmtMs } from '../ui.jsx';
import { estimate, slowPages, parallel, downtime, budget, pageLoad, apiCost } from './models.js';

const fmtB = (b) => { const u = ['B', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB']; let i = 0; while (b >= 1000 && i < 6) { b /= 1000; i += 1; } return `${b >= 100 ? Math.round(b) : +b.toFixed(1)} ${u[i]}`; };
const pct = (x, d = 1) => `${(x * 100).toFixed(d)}%`;

/* 41 */
const USERS = [1e5, 1e6, 1e7, 5e7, 2e8, 1e9];
const SIZES = [['100 B', 100], ['1 KB', 1e3], ['100 KB', 1e5], ['1 MB', 1e6]];
export function EstimationDemo() {
  const [u, setU] = useState(1); const [writes, setW] = useState(1); const [ratio, setR] = useState(10); const [bytes, setB] = useState(1e3); const [years, setY] = useState(5);
  const e = estimate({ dau: USERS[u], writes, ratio, bytes, years });
  const peak = e.peakR + e.peakW;
  const verdict = peak < 1000 ? ['ok', 'One good server and one database can handle this. Keep it simple.'] : peak < 20000 ? ['warn', 'You need several app servers, a cache and read replicas.'] : ['bad', 'You need a CDN or edge layer, a large cache and probably a sharded database.'];
  return (
    <Demo
      stage={<>
        <div className="pb-ledger">
          <span>{fmtN(USERS[u])} users × {writes} writes ÷ 86,400 s = <b>{fmtN(e.w)} writes/s</b></span>
          <span>× {ratio} reads per write = <b>{fmtN(e.r)} reads/s</b></span>
          <span>× 3 for the peak = <b>{fmtN(peak)} requests/s</b></span>
          <span>{fmtB(USERS[u] * writes * bytes)} per day × 365 × {years} y × 3 copies = <b>{fmtB(e.storage)}</b></span>
        </div>
        <p className={`pb-verdict ${verdict[0]}`}>{verdict[1]}</p>
        {e.storage > 1e13 && <p className="pb-flag warn">Over 10 TB: too much for one comfortable database. Shard it, or move big items to object storage.</p>}
      </>}
      controls={<>
        <Slider label="Daily active users" value={u} min={0} max={5} onChange={setU} fmt={(v) => fmtN(USERS[v])} />
        <Slider label="Writes per user per day" value={writes} min={1} max={20} onChange={setW} />
        <Slider label="Reads per write" value={ratio} min={1} max={100} onChange={setR} />
        <Seg label="Item size" value={bytes} onChange={setB} options={SIZES.map(([l, v]) => ({ l, v }))} />
        <Slider label="Keep for" value={years} min={1} max={10} onChange={setY} fmt={(v) => `${v} y`} />
      </>}
      stats={<>
        <Stat label="Peak traffic" value={`${fmtN(peak)}/s`} tone={verdict[0]} />
        <Stat label="Storage, 3 copies" value={fmtB(e.storage)} />
        <Stat label="Peak outgoing data" value={`${fmtB(e.egress)}/s`} sub={`${fmtB(e.egress * 8).replace('B', 'b')}it/s on the wire`} />
        <Stat label="App servers" value={e.servers} sub="at 2,000 requests/s each" />
      </>}
      note="Every number here is a rough guess on purpose. Being within a factor of three is enough to choose the right design."
    />
  );
}

/* 42 */
const LADDER = [['CPU cache (L1)', 0.5], ['Main memory', 100], ['Send 1 KB over 1 Gbps', 10e3], ['Read from SSD (random)', 100e3], ['Round trip in a data centre', 500e3], ['Read 1 MB from SSD', 1e6], ['Hard disk seek', 10e6], ['Round trip Europe ↔ California', 150e6]];
const nice = (ns) => (ns < 1e3 ? `${ns} ns` : ns < 1e6 ? `${ns / 1e3} µs` : `${ns / 1e6} ms`);
const human = (ns) => { const s = ns * 2; return s < 60 ? `${s} s` : s < 3600 ? `${Math.round(s / 60)} min` : s < 86400 ? `${Math.round(s / 3600)} h` : s < 86400 * 365 ? `${Math.round(s / 86400)} days` : `${(s / 86400 / 365).toFixed(1)} years`; };
export function LatencyDemo() {
  const [n, setN] = useState(60); const [p, setP] = useState(1); const [hedge, setHedge] = useState(false); const [hum, setHum] = useState(false);
  const slow = slowPages(p, n, hedge);
  return (
    <Demo
      stage={<>
        <h4 className="pb-h4">The speed ladder {hum && <span className="pb-dim small">if a CPU cache read took one second</span>}</h4>
        {LADDER.map(([l, ns]) => <Meter key={l} label={l} right={hum ? human(ns) : nice(ns)} value={Math.log10(ns * 4)} max={Math.log10(150e6 * 4)} tone={ns < 1e4 ? 'ok' : ns < 1e6 ? 'info' : ns < 1e8 ? 'warn' : 'bad'} />)}
        <Btn small onClick={() => setHum(!hum)}>{hum ? 'Show real time' : 'Show in human time'}</Btn>
        <h4 className="pb-h4">100 page views, each waiting for {n} parallel {n === 1 ? 'call' : 'calls'}</h4>
        <div className="pb-dots">{Array.from({ length: 100 }, (_, i) => <i key={i} style={{ background: i < Math.round(slow * 100) ? '#ff3b4e' : '#2ecc71' }} />)}</div>
      </>}
      controls={<>
        <Slider label="Parallel calls per page" value={n} min={1} max={100} onChange={setN} />
        <Slider label="Calls that are slow" value={p} min={0.1} max={5} step={0.1} onChange={setP} fmt={(v) => `${v}%`} />
        <Check label="Hedged requests" checked={hedge} onChange={setHedge} hint="Send a second copy when the first is late. Both must be slow to lose." />
      </>}
      stats={<>
        <Stat label="One call is slow" value={`${p}%`} />
        <Stat label="A page is slow" value={pct(slow)} tone={slow > 0.3 ? 'bad' : slow > 0.05 ? 'warn' : 'ok'} />
        <Stat label="Extra traffic" value={hedge ? '≈ 5%' : '0%'} sub="if you hedge after the p95 time" />
      </>}
      note="The bars use a logarithmic scale: each step to the right is many times slower, not a little slower."
    />
  );
}

/* 43 */
const PARTS = ['Load balancer', 'App', 'Cache', 'Database'];
export function AvailabilityDemo() {
  const [a, setA] = useState([99.9, 99.9, 99.9, 99.9]); const [c, setC] = useState([1, 1, 1, 1]); const [shared, setS] = useState(0);
  const each = PARTS.map((_, i) => parallel(a[i] / 100, c[i], shared / 100));
  const total = each.reduce((x, y) => x * y, 1); const h = downtime(total);
  const set = (arr, f, i, v) => f(arr.map((x, j) => (j === i ? v : x)));
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">A request needs <b>all four</b> parts. Copies of the same part back each other up.</p>
        <div className="pb-servers">
          {PARTS.map((p, i) => (
            <div key={p} className={`pb-server ${each[i] === Math.min(...each) && each[i] < 0.9995 ? 'slow' : ''}`}>
              <b>{p}</b>
              <select aria-label={`${p} availability`} value={a[i]} onChange={(e) => set(a, setA, i, Number(e.target.value))} style={{ font: 'inherit', background: '#12152a', color: 'inherit', borderRadius: 8, padding: 4 }}>{[99, 99.5, 99.9, 99.99].map((v) => <option key={v} value={v}>{v}%</option>)}</select>
              <div className="pb-stepper"><button aria-label={`Fewer ${p} copies`} onClick={() => set(c, setC, i, Math.max(1, c[i] - 1))}>−</button><b>{c[i]}×</b><button aria-label={`More ${p} copies`} onClick={() => set(c, setC, i, Math.min(4, c[i] + 1))}>+</button></div>
              <small>{(each[i] * 100).toFixed(4)}%</small>
            </div>
          ))}
        </div>
        <Meter label="Downtime per year" right={h < 1 ? `${Math.round(h * 60)} min` : `${h.toFixed(1)} h`} value={Math.log10(1 + h * 60)} max={Math.log10(1 + 200 * 60)} tone={h < 1 ? 'ok' : h < 10 ? 'warn' : 'bad'} />
      </>}
      controls={<>
        <Slider label="Failures that hit all copies" value={shared} min={0} max={50} onChange={setS} fmt={(v) => `${v}%`} hint="Bad deploys, power cuts, wrong configuration." />
        <Btn onClick={() => { setA([99.9, 99.9, 99.9, 99.9]); setC([1, 1, 1, 1]); setS(0); }}>Reset</Btn>
      </>}
      stats={<>
        <Stat label="Whole system" value={`${(total * 100).toFixed(3)}%`} tone={total > 0.9999 ? 'ok' : total > 0.999 ? 'warn' : 'bad'} />
        <Stat label="Downtime / year" value={h < 1 ? `${Math.round(h * 60)} min` : `${h.toFixed(1)} h`} />
        <Stat label="Downtime / month" value={`${Math.round((h * 60) / 12)} min`} />
      </>}
      note="A second copy of the weakest part usually buys more than making any single part better."
    />
  );
}

/* 44 */
export function SloDemo() {
  const [slo, setSlo] = useState(99.9); const [err, setErr] = useState(0.05);
  const b = budget(slo, err); const days = Array.from({ length: 30 }, (_, i) => Math.max(0, 1 - ((i + 1) / 30) * b.burn));
  const act = b.burn >= 14.4 ? ['bad', '📟 Page someone now: the budget is disappearing in hours or a few days.'] : b.burn > 1 ? ['warn', '🎫 Open a ticket: at this speed you will miss the target this month.'] : ['ok', '🚀 Healthy: you have budget to spend on releases and experiments.'];
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Error budget left on each day of the month:</p>
        <div className="pb-strip tall">{days.map((d, i) => <i key={i} title={`Day ${i + 1}: ${Math.round(d * 100)}% left`} style={{ height: `${Math.max(4, d * 100)}%`, background: d > 0.5 ? '#2ecc71' : d > 0 ? '#f5c542' : '#ff3b4e' }} />)}</div>
        <p className={`pb-verdict ${act[0]}`}>{act[1]}</p>
      </>}
      controls={<>
        <Seg label="SLO (30 days)" value={slo} onChange={setSlo} options={[99, 99.5, 99.9, 99.99].map((v) => ({ v, l: `${v}%` }))} />
        <Slider label="Requests that fail" value={err} min={0} max={3} step={0.01} onChange={setErr} fmt={(v) => `${v}%`} />
        <Btn small onClick={() => setErr(0.05)}>Normal day (0.05%)</Btn><Btn small tone="danger" onClick={() => setErr(2)}>Bad deploy (2%)</Btn>
      </>}
      stats={<>
        <Stat label="Budget" value={`${b.minutes.toFixed(b.minutes < 10 ? 1 : 0)} min`} sub="of full outage per 30 days" />
        <Stat label="Burn rate" value={`${b.burn < 10 ? +b.burn.toFixed(2) : Math.round(b.burn)}×`} tone={act[0]} />
        <Stat label="Budget lasts" value={b.lastsDays > 30 ? 'all month' : b.lastsDays < 1 ? `${(b.lastsDays * 24).toFixed(1)} h` : `${b.lastsDays.toFixed(1)} days`} tone={act[0]} />
      </>}
      note="Burn rate = current error rate ÷ allowed error rate. It tells you how urgent a problem is, which a raw error percentage does not."
    />
  );
}

/* 45 */
export function HttpDemo() {
  const [proto, setP] = useState('h1'); const [files, setF] = useState(24); const [rtt, setR] = useState(80); const [loss, setL] = useState(0); const [seed, setSeed] = useState(7);
  const all = Object.fromEntries(['h1', 'h2', 'h3'].map((k) => [k, pageLoad({ proto: k, files, rtt, loss, seed })]));
  const avg = (d) => d.reduce((x, y) => x + y, 0) / d.length; const max = Math.max(...Object.values(all).flat()); const done = all[proto];
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Each bar is one file. It ends when the file has <b>completely arrived</b>.</p>
        <div className="pb-col" style={{ gap: 3 }}>{done.map((d, i) => <div key={i} style={{ height: 8, borderRadius: 4, width: `${(d / max) * 100}%`, transition: 'width .3s', background: `linear-gradient(90deg, rgba(255,255,255,.12) ${((proto === 'h3' ? 1 : 2) * rtt * 100) / d}%, #4cc9f0 0)` }} title={fmtMs(d)} />)}</div>
        <p className="pb-dim small">Grey: connecting and encrypting. Blue: waiting for data.</p>
      </>}
      controls={<>
        <Seg label="Protocol" value={proto} onChange={setP} options={[{ v: 'h1', l: 'HTTP/1.1' }, { v: 'h2', l: 'HTTP/2' }, { v: 'h3', l: 'HTTP/3' }]} />
        <Slider label="Files on the page" value={files} min={6} max={48} step={6} onChange={setF} />
        <Slider label="Round trip" value={rtt} min={10} max={300} step={10} onChange={setR} fmt={(v) => `${v} ms`} />
        <Slider label="Packets lost" value={loss} min={0} max={10} step={0.5} onChange={setL} fmt={(v) => `${v}%`} />
        <Btn small onClick={() => setSeed(seed + 1)} disabled={!loss}>Lose other packets</Btn>
      </>}
      stats={['h1', 'h2', 'h3'].map((k) => <Stat key={k} label={{ h1: 'HTTP/1.1', h2: 'HTTP/2', h3: 'HTTP/3' }[k]} value={fmtMs(Math.max(...all[k]))} sub={`until all files are there · average file ${fmtMs(avg(all[k]))}`} tone={Math.max(...all[k]) === Math.min(...Object.values(all).map((d) => Math.max(...d))) ? 'ok' : ''} />)}
      note="Simplified model: two packets per file, a sending window that doubles every round trip, and one extra round trip to resend a lost packet. Real networks are messier, but the ranking is typical."
    />
  );
}

/* 46 */
const REQS = [{ p: '/api/orders', i: '🔧', to: 'API servers' }, { p: '/logo.png', i: '🖼️', to: 'Image servers', c: true }, { p: '/home', i: '🏠', to: 'Web servers' }];
export function ProxyDemo() {
  const [mode, setMode] = useState('reverse'); const [layer, setLayer] = useState(4); const [log, setLog] = useState([]); const [cache, setCache] = useState([]); const [k, setK] = useState(0);
  const reset = () => { setLog([]); setCache([]); setK(0); };
  const send = (r) => {
    let text; let tone = '';
    if (mode === 'forward') { text = `${r.p}: the website sees the proxy’s address 203.0.113.9, not yours`; tone = 'ok'; } else if (layer === 4) { text = `${r.i} ${r.p} → server ${(k % 3) + 1} (next in line; the path is invisible)`; tone = 'warn'; } else if (cache.includes(r.p)) { text = `${r.i} ${r.p} → answered from the proxy’s cache, no server used`; tone = 'ok'; } else { text = `${r.i} ${r.p} → ${r.to}`; tone = 'ok'; if (r.c) setCache([...cache, r.p]); }
    setLog([{ id: k, text, tone }, ...log]); setK(k + 1);
  };
  const sees = mode === 'forward' ? 'which sites staff visit' : layer === 4 ? 'IP addresses and ports' : 'host, path, headers, cookies';
  return (
    <Demo
      stage={<>
        <div className="pb-stages">{(mode === 'forward' ? ['🙂 You (hidden)', '🕶️ Forward proxy', '🌐 Internet', '🖥️ Website'] : ['🙂 Visitor', '🌐 Internet', `🚪 Reverse proxy L${layer}`, '🖥️ Your servers (hidden)']).map((x) => <span key={x} className={x.includes('proxy') ? 'lit' : ''}>{x}</span>)}</div>
        <div className="pb-row">{REQS.map((r) => <Btn key={r.p} onClick={() => send(r)}>{r.i} GET {r.p}</Btn>)}</div>
        <Log items={log} />
      </>}
      controls={<>
        <Seg label="Kind of proxy" value={mode} onChange={(v) => { setMode(v); reset(); }} options={[{ v: 'reverse', l: 'Reverse' }, { v: 'forward', l: 'Forward' }]} />
        {mode === 'reverse' && <Seg label="Layer" value={layer} onChange={(v) => { setLayer(v); reset(); }} options={[{ v: 4, l: 'Layer 4' }, { v: 7, l: 'Layer 7' }]} />}
        <Btn small onClick={reset}>Clear</Btn>
      </>}
      stats={<>
        <Stat label="The proxy can see" value={sees} />
        <Stat label="Hides" value={mode === 'forward' ? 'the client' : 'the servers'} />
        <Stat label="CPU cost" value={mode === 'reverse' && layer === 4 ? 'very low' : 'higher'} sub={mode === 'reverse' && layer === 7 ? 'decrypts and reads each request' : ''} />
      </>}
      note="Same place in the network, very different abilities: what a proxy can do depends on how much of the request it can read."
    />
  );
}

/* 47 */
export function ApiStyleDemo() {
  const [style, setS] = useState('rest'); const [posts, setN] = useState(10); const [rtt, setR] = useState(120); const [tail, setT] = useState(false);
  const c = apiCost({ style, posts, rtt, tailored: tail }); const waste = 1 - c.need / c.bytes;
  const lines = style === 'rest' ? (tail ? ['GET /screens/profile/42'] : ['GET /users/42', `GET /users/42/posts?limit=${posts}`, `GET /posts/…/comments/count  × ${posts}`]) : style === 'graphql' ? [`{ user(id: 42) { name posts(first: ${posts}) { title commentCount } } }`] : [`GetProfile({ user_id: 42, posts: ${posts} })`];
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">The screen needs a <b>name</b>, <b>{posts} post titles</b> and <b>{posts} comment counts</b>.</p>
        <pre className="pb-code">{lines.join('\n')}</pre>
        <Meter label="Bytes received" right={`${(c.bytes / 1000).toFixed(1)} KB`} value={c.bytes} max={2500 + 20 * 1550} tone="info" />
        <Meter label="…of which the screen uses" right={`${(c.need / 1000).toFixed(1)} KB`} value={c.need} max={2500 + 20 * 1550} tone="ok" />
      </>}
      controls={<>
        <Seg label="Style" value={style} onChange={setS} options={[{ v: 'rest', l: 'REST' }, { v: 'graphql', l: 'GraphQL' }, { v: 'grpc', l: 'gRPC' }]} />
        <Slider label="Posts on the screen" value={posts} min={1} max={20} onChange={setN} />
        <Slider label="Round trip" value={rtt} min={1} max={300} onChange={setR} fmt={(v) => `${v} ms`} />
        {style === 'rest' && <Check label="REST with a tailored endpoint" checked={tail} onChange={setT} hint="One endpoint built for this screen (a “backend for frontend”)." />}
      </>}
      stats={<>
        <Stat label="Calls" value={c.calls} tone={c.calls > 3 ? 'bad' : 'ok'} />
        <Stat label="Time on the network" value={fmtMs(c.ms)} sub={`${c.trips} round ${c.trips > 1 ? 'trips, one after another' : 'trip'}`} tone={c.ms > 300 ? 'bad' : 'ok'} />
        <Stat label="Wasted data" value={pct(waste, 0)} tone={waste > 0.5 ? 'warn' : 'ok'} />
      </>}
      note="Sizes are typical examples, not measurements. gRPC looks best here, but a browser cannot call it directly, so it is mostly used between servers."
    />
  );
}
