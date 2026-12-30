import { useState } from 'react';
import { Demo, Slider, Seg, Check, Btn, Stat, Meter, useTick } from '../ui.jsx';

/* 71 · Schema evolution */
const CHANGES = [
  { id: 'add', l: 'Add optional field', back: true, fwd: true },
  { id: 'rename', l: 'Rename a field', back: false, fwd: false },
  { id: 'req', l: 'Make optional field required', back: false, fwd: true },
  { id: 'remove', l: 'Remove a field', back: true, fwd: false },
  { id: 'type', l: 'Change field type', back: false, fwd: false },
];
export function SchemaDemo() {
  const [id, setId] = useState('add');
  const [registry, setRegistry] = useState(false);
  const c = CHANGES.find((x) => x.id === id);
  const safe = c.back && c.fwd;
  const blocked = registry && !safe;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Producer v2 ships a schema change while consumers still run v1 (and old events sit in the queue).</p>
        <div className="pb-stages">{CHANGES.map((x) => <span key={x.id} className={id === x.id ? 'lit' : ''} style={{ cursor: 'pointer' }} onClick={() => setId(x.id)}>{x.l}</span>)}</div>
        {blocked ? <p className="pb-note" style={{ color: '#ffb454' }}>🚧 CI rejected the change: incompatible with the registered schema. Use a new field or a new topic version.</p> : <>
          <p className="pb-note" style={{ color: c.fwd ? '#5fe39a' : '#ff8a93' }}>Old consumers reading new events (forward): {c.fwd ? 'OK, unknown fields ignored.' : '💥 break or misread.'}</p>
          <p className="pb-note" style={{ color: c.back ? '#5fe39a' : '#ff8a93' }}>New consumers reading old events (backward): {c.back ? 'OK, defaults fill gaps.' : '💥 old events fail to parse.'}</p>
        </>}
      </>}
      controls={<Check label="Schema registry compatibility check" checked={registry} onChange={setRegistry} hint="Rejects breaking changes at build time." />}
      stats={<>
        <Stat label="Backward" value={c.back ? 'safe' : 'breaks'} tone={c.back ? 'ok' : 'bad'} />
        <Stat label="Forward" value={c.fwd ? 'safe' : 'breaks'} tone={c.fwd ? 'ok' : 'bad'} />
        <Stat label="Deploy outcome" value={blocked ? 'blocked' : safe ? 'smooth' : 'incident'} tone={blocked ? 'warn' : safe ? 'ok' : 'bad'} />
      </>}
      note="Only additive, optional changes are safe both ways. Everything else needs a new version, dual publishing and a migration window."
    />
  );
}

/* 72 · Search ranking */
const ITEMS = [
  { n: 'Red sock (red red red)', text: 9, title: 3, pop: 5, age: 2 },
  { n: 'Red Runner trail shoe', text: 6, title: 9, pop: 70, age: 200 },
  { n: 'Running shoes, red (2025 model)', text: 7, title: 8, pop: 30, age: 5 },
  { n: 'Shoe laces', text: 4, title: 3, pop: 60, age: 400 },
];
export function RankingDemo() {
  const [tb, setTb] = useState(1);
  const [pop, setPop] = useState(0);
  const [fresh, setFresh] = useState(0);
  const score = (d) => d.text + d.title * tb + (d.pop / 10) * pop + Math.max(0, 10 - d.age / 30) * fresh;
  const ranked = ITEMS.map((d) => ({ ...d, s: score(d) })).sort((a, b) => b.s - a.s);
  const max = ranked[0].s;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Query: <b>red running shoes</b>. Tune the signals and watch the order change.</p>
        {ranked.map((d, i) => <Meter key={d.n} value={d.s} max={max} tone={i === 0 ? 'ok' : 'warn'} label={`${i + 1}. ${d.n}`} right={d.s.toFixed(1)} />)}
        <p className="pb-note">{ranked[0].n.startsWith('Red sock') ? '⚠ The keyword-stuffed sock wins on text alone.' : '✅ A relevant shoe leads.'}</p>
      </>}
      controls={<>
        <Slider label="Title boost" value={tb} min={0} max={3} step={0.5} onChange={setTb} fmt={(v) => `${v}×`} />
        <Slider label="Popularity weight" value={pop} min={0} max={3} step={0.5} onChange={setPop} fmt={(v) => `${v}×`} />
        <Slider label="Freshness weight" value={fresh} min={0} max={2} step={0.5} onChange={setFresh} fmt={(v) => `${v}×`} />
      </>}
      stats={<>
        <Stat label="Top result" value={ranked[0].n.split(' ').slice(0, 2).join(' ')} tone={ranked[0].n.startsWith('Red sock') ? 'bad' : 'ok'} />
        <Stat label="Signals active" value={1 + (tb ? 1 : 0) + (pop ? 1 : 0) + (fresh ? 1 : 0)} />
      </>}
      note="Text match finds candidates; boosts, behaviour and freshness decide the order. Always confirm changes with judged queries and A/B tests."
    />
  );
}

/* 73 · Time series */
export function TimeSeriesDemo() {
  const [days, setDays] = useState(7);
  const [src, setSrc] = useState('raw');
  const [card, setCard] = useState(100);
  const [ret, setRet] = useState(7);
  const perDay = 10000 * 86400;
  const rows = src === 'raw' ? days * perDay : days * 10000 * 1440;
  const series = card * 50;
  const store = ((Math.min(ret, 365) * perDay * 16) / 1e12 / 12 + (365 * 10000 * 1440 * 24) / 1e12 / 1).toFixed(2);
  const sec = Math.max(0.02, rows / 4e8);
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">10,000 sensors report every second. Dashboard: <b>average per minute over {days} days</b>.</p>
        <Meter value={Math.log10(rows)} max={11} tone={rows > 1e9 ? 'bad' : 'ok'} label="Rows scanned (log scale)" right={rows.toLocaleString()} />
        <Meter value={sec} max={8} tone={sec > 2 ? 'bad' : 'ok'} label="Query time" right={`${sec.toFixed(2)} s`} />
        {src === 'raw' && days > ret && <p className="pb-note" style={{ color: '#ffb454' }}>Raw points older than {ret} days are already deleted, so this range needs the rollup.</p>}
        <p className="pb-note">Distinct series (hosts × tags): <b>{series.toLocaleString()}</b> {series > 100000 ? '— cardinality explosion.' : ''}</p>
      </>}
      controls={<>
        <Seg label="Read from" value={src} onChange={setSrc} options={[{ v: 'raw', l: 'Raw points' }, { v: 'roll', l: '1-min rollup' }]} />
        <Slider label="Dashboard range" value={days} min={1} max={90} onChange={setDays} fmt={(v) => `${v} d`} />
        <Slider label="Raw retention" value={ret} min={1} max={90} onChange={setRet} fmt={(v) => `${v} d`} />
        <Slider label="Tag values (cardinality)" value={card} min={10} max={20000} step={10} onChange={setCard} />
      </>}
      stats={<>
        <Stat label="Rows" value={rows >= 1e9 ? `${(rows / 1e9).toFixed(1)}B` : `${(rows / 1e6).toFixed(0)}M`} tone={rows > 1e9 ? 'bad' : 'ok'} />
        <Stat label="Query" value={`${sec.toFixed(2)} s`} tone={sec > 2 ? 'bad' : 'ok'} />
        <Stat label="Storage / yr" value={`${store} TB`} />
      </>}
      note="Time chunks make range scans cheap, rollups make wide dashboards cheap, and retention keeps storage bounded. Unbounded tags undo all three."
    />
  );
}

/* 74 · Graph */
const NODES = ['You', 'Ana', 'Ben', 'Cy', 'Dee', 'Eli', 'Fay', 'Gus', 'Hal'];
const EDGES = [[0, 1], [0, 2], [1, 3], [1, 4], [2, 4], [2, 5], [3, 6], [4, 6], [4, 7], [5, 7], [6, 8], [7, 8]];
export function GraphDemo() {
  const [hops, setHops] = useState(2);
  const [rows, setRows] = useState(1000000);
  const [index, setIndex] = useState(true);
  const dist = NODES.map(() => 99); dist[0] = 0;
  for (let h = 1; h <= 5; h += 1) EDGES.forEach(([a, b]) => { if (dist[a] === h - 1 && dist[b] > h) dist[b] = h; if (dist[b] === h - 1 && dist[a] > h) dist[a] = h; });
  const reach = NODES.map((n, i) => ({ n, d: dist[i] })).filter((x) => x.d > 0 && x.d <= hops);
  const travCost = 6 ** hops;
  // indexed: each row followed costs a B-tree lookup; no index: each hop scans the table once
  const joinCost = index ? travCost * (Math.ceil(Math.log(rows) / Math.log(200)) + 1) : rows * hops;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Who is within <b>{hops}</b> hop{hops > 1 ? 's' : ''} of you?</p>
        <div className="pb-stages">{NODES.map((n, i) => <span key={n} className={dist[i] === 0 ? 'lit' : dist[i] <= hops ? 'lit' : 'off'}>{n}{dist[i] > 0 && dist[i] <= hops ? ` (${dist[i]})` : ''}</span>)}</div>
        <p className="pb-note">Found: {reach.map((x) => x.n).join(', ') || 'nobody'}</p>
        <Meter value={Math.log10(joinCost)} max={12} tone="bad" label="SQL self-joins (log10 work)" right={joinCost.toLocaleString()} />
        <Meter value={Math.log10(travCost)} max={12} tone="ok" label="Graph traversal (log10 work)" right={travCost.toLocaleString()} />
      </>}
      controls={<>
        <Slider label="Hops" value={hops} min={1} max={5} onChange={setHops} />
        <Check label="Index on the edges table" checked={index} onChange={setIndex} />
        <Slider label="Rows in edges table" value={Math.log10(rows) * 10} min={40} max={90} onChange={(v) => setRows(Math.round(10 ** (v / 10)))} fmt={() => rows.toLocaleString()} />
      </>}
      stats={<>
        <Stat label="Join work" value={joinCost >= 1e9 ? `${(joinCost / 1e9).toFixed(0)}B` : joinCost.toLocaleString()} tone={joinCost > 1e9 ? 'bad' : 'ok'} />
        <Stat label="Traversal work" value={travCost.toLocaleString()} tone="ok" />
      </>}
      note="With an index, each join step is a lookup that gets slightly dearer as the table grows; without one, every hop scans the table. A native graph follows pointers, so it pays only for the neighbours it touches. Watch out for supernodes with huge degree."
    />
  );
}

/* 75 · Payments */
export function PaymentDemo() {
  const [key, setKey] = useState(false);
  const [state, setState] = useState({ charges: 0, attempts: 0 });
  const [ledger, setLedger] = useState(true);
  const attempt = () => setState((s) => ({ attempts: s.attempts + 1, charges: key ? Math.min(1, s.charges + 1) : s.charges + 1 }));
  const imbalance = ledger ? 0 : state.charges * 25;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">The charge request times out, so the client <b>retries</b>. Click it a few times.</p>
        <Btn onClick={attempt} tone="primary">Send “charge $25”</Btn> <Btn onClick={() => setState({ charges: 0, attempts: 0 })}>Reset</Btn>
        <p className="pb-note" style={{ color: state.charges > 1 ? '#ff8a93' : '#5fe39a' }}>{state.attempts} attempts → customer charged <b>{state.charges}×</b> (${state.charges * 25}).{state.charges > 1 ? ' 💥 Double charge.' : ''}</p>
        <div className="pb-stages"><span className="lit">DEBIT cust:42 ${ledger ? 25 : 25}</span><span className={ledger ? 'lit' : 'stop'}>{ledger ? 'CREDIT merchant:9 $25' : 'credit never posted ✘'}</span></div>
        <p className="pb-note" style={{ color: imbalance ? '#ff8a93' : '#5fe39a' }}>{!imbalance ? 'Entries net to zero: books balance.' : `Unbalanced by $${imbalance}: reconciliation will flag it.`}</p>
      </>}
      controls={<>
        <Check label="Idempotency key on the request" checked={key} onChange={(v) => { setKey(v); setState({ charges: 0, attempts: 0 }); }} />
        <Check label="Atomic double-entry posting" checked={ledger} onChange={setLedger} hint="Debit and credit commit together." />
      </>}
      stats={<>
        <Stat label="Charges" value={state.charges} tone={state.charges > 1 ? 'bad' : 'ok'} />
        <Stat label="Ledger balance" value={`$${imbalance}`} tone={imbalance ? 'bad' : 'ok'} />
        <Stat label="Money unit" value="integer cents" sub="never floats" />
      </>}
      note="Idempotency makes retries safe; atomic balanced entries make the books provable; reconciliation catches whatever slips through."
    />
  );
}

/* 76 · Notifications */
export function NotifyDemo() {
  const [split, setSplit] = useState(false);
  const [dedupe, setDedupe] = useState(false);
  const [quiet, setQuiet] = useState(false);
  const [retry, setRetry] = useState(true);
  const blast = 200000; const rate = 5000;
  const otpWait = split ? 1 : Math.round(blast / rate);
  const dup = retry && !dedupe ? Math.round(blast * 0.03) : 0;
  const night = quiet ? 0 : 18000;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">A flash-sale blast of <b>{blast.toLocaleString()}</b> messages is queued. A user then requests a login OTP.</p>
        <Meter value={otpWait} max={40} tone={otpWait > 10 ? 'bad' : 'ok'} label="OTP delivery delay" right={`${otpWait} s`} />
        <Meter value={dup} max={8000} tone={dup ? 'bad' : 'ok'} label="Duplicate notifications" right={dup.toLocaleString()} />
        <Meter value={night} max={20000} tone={night ? 'warn' : 'ok'} label="Users woken at night" right={night.toLocaleString()} />
      </>}
      controls={<>
        <Check label="Separate priority queues" checked={split} onChange={setSplit} hint="OTPs skip the bulk backlog." />
        <Check label="Retries on provider errors" checked={retry} onChange={setRetry} />
        <Check label="Dedupe by event id" checked={dedupe} onChange={setDedupe} />
        <Check label="Quiet hours & preferences" checked={quiet} onChange={setQuiet} />
      </>}
      stats={<>
        <Stat label="OTP delay" value={`${otpWait} s`} tone={otpWait > 10 ? 'bad' : 'ok'} />
        <Stat label="Duplicates" value={dup.toLocaleString()} tone={dup ? 'bad' : 'ok'} />
        <Stat label="Night sends" value={night.toLocaleString()} tone={night ? 'warn' : 'ok'} />
      </>}
      note="One shared queue lets bulk traffic block urgent messages; retries need idempotent job ids; preferences and caps protect users and sender reputation."
    />
  );
}

/* 77 · Geospatial */
export function GeoDemo() {
  const [cell, setCell] = useState(10);
  const [grid, setGrid] = useState(true);
  const [nb, setNb] = useState(true);
  const drivers = 2000000; const area = 100; // 100 x 100 cells at size 1 => normalised
  const perCell = grid ? drivers / ((100 / cell) ** 2) : drivers;
  const cells = nb ? 9 : 1;
  const checks = Math.round(grid ? perCell * cells : drivers);
  // a 3×3 block only covers the whole circle when a cell is at least as wide as the radius
  const missed = !grid ? 0 : cell < 2 ? 30 : nb ? 0 : 22;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Find drivers within 2 km among <b>{drivers.toLocaleString()}</b>. Grid cell is <b>{cell} km</b> wide.</p>
        {grid && <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 2, maxWidth: 220 }}>{Array.from({ length: 25 }, (_, i) => { const mid = i === 12; const nbr = [6, 7, 8, 11, 13, 16, 17, 18].includes(i); return <i key={i} style={{ height: 30, borderRadius: 4, background: mid ? '#ff7a59' : nbr && nb ? '#4cc9f0' : '#333' }} />; })}</div>}
        <Meter value={Math.log10(Math.max(checks, 1))} max={7} tone={checks > 100000 ? 'bad' : 'ok'} label="Distance calculations (log10)" right={checks.toLocaleString()} />
        {missed > 0 && <p className="pb-note" style={{ color: '#ff8a93' }}>{cell < 2 ? `⚠ Cells are narrower than the 2 km radius: the cells searched do not cover the circle, so about ${missed}% of nearby drivers are missed.` : `⚠ Rider near a cell edge: about ${missed}% of true nearby drivers are in a neighbouring cell and are missed.`}</p>}
      </>}
      controls={<>
        <Check label="Spatial grid index" checked={grid} onChange={setGrid} />
        <Check label="Also search 8 neighbouring cells" checked={nb} onChange={setNb} />
        <Slider label="Cell size" value={cell} min={1} max={25} onChange={setCell} fmt={(v) => `${v} km`} />
      </>}
      stats={<>
        <Stat label="Candidates checked" value={checks.toLocaleString()} tone={checks > 100000 ? 'bad' : 'ok'} />
        <Stat label="Est. latency" value={`${Math.max(2, Math.round(checks / 4000))} ms`} tone={checks > 100000 ? 'bad' : 'ok'} />
        <Stat label="Missed drivers" value={`${missed}%`} tone={missed ? 'bad' : 'ok'} />
      </>}
      note="Cells shrink the candidate set from millions to thousands. Make cells about as wide as the search radius, not narrower, and always include the neighbours."
    />
  );
}

/* 78 · Video streaming */
const LADDER = [{ n: '240p', k: 400 }, { n: '480p', k: 1100 }, { n: '720p', k: 2800 }, { n: '1080p', k: 5000 }, { n: '4K', k: 15000 }];
export function VideoDemo() {
  const [bw, setBw] = useState(6000);
  const [abr, setAbr] = useState(true);
  const [workers, setWorkers] = useState(4);
  const [t, setT] = useState(0);
  useTick(() => setT((x) => x + 1), 900, true);
  const wob = bw * (0.7 + 0.5 * Math.abs(Math.sin(t / 2)));       // fluctuating throughput
  const fits = LADDER.filter((l) => l.k <= wob * 0.8);
  const pick = abr ? (fits[fits.length - 1] || LADDER[0]) : LADDER[3];
  const stall = pick.k > wob;
  const encode = Math.round(120 / workers);
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Network throughput right now: <b>{(wob / 1000).toFixed(1)} Mbps</b>. Player {abr ? 'adapts per segment' : 'is locked to 1080p'}.</p>
        <div className="pb-stages">{LADDER.map((l) => <span key={l.n} className={l.n === pick.n ? (stall ? 'stop' : 'lit') : l.k <= wob ? '' : 'off'}>{l.n}</span>)}</div>
        <Meter value={Math.min(wob, 16000)} max={16000} label="Available bandwidth" right={`${(wob / 1000).toFixed(1)} Mbps`} />
        <p className="pb-note" style={{ color: stall ? '#ff8a93' : '#5fe39a' }}>{stall ? '⏳ Buffering: chosen bitrate exceeds throughput.' : `Smooth playback at ${pick.n}.`}</p>
        <p className="pb-note">Transcoding a 10-minute upload into 5 renditions with <b>{workers}</b> parallel workers ≈ <b>{encode} s</b>.</p>
      </>}
      controls={<>
        <Slider label="Average bandwidth" value={bw} min={500} max={20000} step={250} onChange={setBw} fmt={(v) => `${(v / 1000).toFixed(1)} Mbps`} />
        <Check label="Adaptive bitrate (ABR)" checked={abr} onChange={setAbr} />
        <Slider label="Transcode workers" value={workers} min={1} max={32} onChange={setWorkers} />
      </>}
      stats={<>
        <Stat label="Playing" value={pick.n} tone={stall ? 'bad' : 'ok'} />
        <Stat label="Stalling" value={stall ? 'yes' : 'no'} tone={stall ? 'bad' : 'ok'} />
        <Stat label="Encode time" value={`${encode} s`} />
      </>}
      note="Segments on a CDN plus a bitrate ladder let every viewer get the best quality their connection sustains, and chunked jobs let transcoding scale out."
    />
  );
}

/* 79 · IaC / platform */
export function IacDemo() {
  const [mode, setMode] = useState('manual');
  const [drift, setDrift] = useState(0);
  const [policy, setPolicy] = useState(false);
  const [rebuilt, setRebuilt] = useState(null);
  const click = () => setDrift((d) => d + 1);
  const gitops = mode === 'gitops';
  useTick(() => setDrift((d) => (gitops && d > 0 ? d - 1 : d)), 1000, gitops);
  const rebuild = () => setRebuilt(mode === 'manual' ? 'Nobody remembers the 47 console clicks: environment cannot be recreated.' : 'terraform apply: identical environment in 12 minutes.');
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Someone “just fixes” prod in the console. Click to introduce drift, then see what each approach does.</p>
        <Btn onClick={click} tone="primary">Manual console change</Btn> <Btn onClick={rebuild}>Rebuild environment</Btn>
        <Meter value={drift} max={6} tone={drift ? 'bad' : 'ok'} label="Drift: differences between Git and reality" right={drift} />
        {mode === 'gitops' && <p className="pb-note">🔁 Controller reconciles drift back to Git every second.</p>}
        <p className="pb-note" style={{ fontFamily: 'monospace', color: policy ? '#5fe39a' : '#ffb454' }}>{policy ? 'CI policy: public bucket → plan rejected before it exists.' : 'No policy: public bucket reaches production.'}</p>
        {rebuilt && <p className="pb-note" style={{ color: mode === 'manual' ? '#ff8a93' : '#5fe39a' }}>{rebuilt}</p>}
      </>}
      controls={<>
        <Seg label="Operating model" value={mode} onChange={(v) => { setMode(v); setDrift(0); setRebuilt(null); }} options={[{ v: 'manual', l: 'Console clicks' }, { v: 'iac', l: 'IaC + review' }, { v: 'gitops', l: 'GitOps' }]} />
        <Check label="Policy as code in CI" checked={policy} onChange={setPolicy} />
      </>}
      stats={<>
        <Stat label="Reproducible" value={mode === 'manual' ? 'no' : 'yes'} tone={mode === 'manual' ? 'bad' : 'ok'} />
        <Stat label="Audit trail" value={mode === 'manual' ? 'cloud logs only' : 'Git history'} tone={mode === 'manual' ? 'bad' : 'ok'} />
        <Stat label="Drift" value={drift} tone={drift ? 'bad' : 'ok'} />
      </>}
      note="Code in Git gives review, history and rebuilds; a reconciling controller removes drift; policy checks stop mistakes before they exist."
    />
  );
}

/* 80 · Privacy */
const STORES2 = ['Primary DB', 'Redis cache', 'Search index', 'Data warehouse', 'Backups', 'Logs'];
export function PrivacyDemo() {
  const [prop, setProp] = useState(false);
  const [shred, setShred] = useState(false);
  const [logs, setLogs] = useState(true);
  const [done, setDone] = useState(false);
  const left = (s) => {
    if (!done) return true;
    if (s === 'Primary DB') return false;
    if (s === 'Backups') return !shred;
    if (s === 'Logs') return logs;
    return !prop;
  };
  const remaining = STORES2.filter(left);
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">A user exercises their <b>right to erasure</b>. Where does their data remain?</p>
        <Btn onClick={() => setDone(true)} tone="primary">Delete user 42</Btn> <Btn onClick={() => setDone(false)}>Reset</Btn>
        <div className="pb-stages">{STORES2.map((s) => <span key={s} className={!done ? '' : left(s) ? 'stop' : 'lit'}>{!done ? '📦' : left(s) ? '⚠️' : '✅'} {s}</span>)}</div>
        {done && <p className="pb-note" style={{ color: remaining.length ? '#ff8a93' : '#5fe39a' }}>{remaining.length ? `Non-compliant: personal data still in ${remaining.join(', ')}.` : 'Erased everywhere, with an audit entry containing no personal data.'}</p>}
      </>}
      controls={<>
        <Check label="Propagate erasure events to caches, search, warehouse" checked={prop} onChange={setProp} />
        <Check label="Per-user keys (crypto-shredding)" checked={shred} onChange={setShred} hint="Delete the key; backups become unreadable." />
        <Check label="Personal data written to logs" checked={logs} onChange={setLogs} hint="Turn off by redacting at the source." />
      </>}
      stats={<>
        <Stat label="Stores still holding data" value={done ? remaining.length : '—'} tone={done && remaining.length ? 'bad' : 'ok'} />
        <Stat label="Backups handled" value={shred ? 'crypto-shred' : 'retained'} tone={shred ? 'ok' : 'warn'} />
        <Stat label="Log leak" value={logs ? 'yes' : 'no'} tone={logs ? 'bad' : 'ok'} />
      </>}
      note="Erasure is only as good as your data map. Propagate through events, shred keys for backups, and keep personal data out of logs in the first place."
    />
  );
}
