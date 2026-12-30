import { useState } from 'react';
import { Demo, Slider, Seg, Check, Btn, Stat, Meter, useTick, rng } from '../ui.jsx';

/* 51 · 2PC & locks */
export function TwoPcDemo() {
  const [vote, setVote] = useState('yes');
  const [crash, setCrash] = useState(false);
  const [mode, setMode] = useState('2pc');
  const [phase, setPhase] = useState(-1);
  const stages = mode === '2pc' ? ['Prepare', 'Votes in', crash ? 'Coordinator crashed' : vote === 'yes' ? 'Commit' : 'Abort'] : ['Debit A (commit)', 'Credit B', vote === 'yes' ? 'Done' : 'Compensate A'];
  useTick(() => setPhase((p) => (p >= 0 && p < 2 ? p + 1 : p)), 800, phase >= 0);
  const blocked = mode === '2pc' && crash && phase >= 2;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Move money across two databases. {mode === '2pc' ? 'Both must commit together.' : 'Each step commits locally; failures are compensated.'}</p>
        <div className="pb-stages">{stages.map((s, i) => <span key={s} className={i > phase ? 'off' : blocked && i === 2 ? 'stop' : 'lit'}>{i <= phase ? (blocked && i === 2 ? '⛔' : '✅') : '⚪'} {s}</span>)}</div>
        <Btn onClick={() => setPhase(0)} tone="primary">Run transfer</Btn>
        {phase >= 2 && <p className="pb-note" style={{ color: blocked ? '#ff8a93' : '#5fe39a' }}>{blocked ? '🔒 Participants hold row locks and cannot decide alone: all writes to these rows wait until the coordinator returns.' : vote === 'yes' ? 'Transfer completed consistently.' : 'Rolled back: no money lost.'}</p>}
      </>}
      controls={<>
        <Seg label="Protocol" value={mode} onChange={(v) => { setMode(v); setPhase(-1); }} options={[{ v: '2pc', l: 'Two-phase commit' }, { v: 'saga', l: 'Saga' }]} />
        <Seg label="Participant B votes" value={vote} onChange={(v) => { setVote(v); setPhase(-1); }} options={[{ v: 'yes', l: 'Yes' }, { v: 'no', l: 'No' }]} />
        <Check label="Coordinator crashes after prepare" checked={crash} onChange={(v) => { setCrash(v); setPhase(-1); }} />
      </>}
      stats={<>
        <Stat label="Atomic" value="yes" tone="ok" />
        <Stat label="Locks held" value={blocked ? 'indefinitely' : 'briefly'} tone={blocked ? 'bad' : 'ok'} />
        <Stat label="Availability" value={blocked ? 'blocked' : 'ok'} tone={blocked ? 'bad' : 'ok'} />
      </>}
      note="2PC gives atomicity but blocks if the coordinator fails after prepare. Sagas stay available but expose intermediate states and need compensations."
    />
  );
}

/* 52 · Kafka */
const PARTS = 3;
export function KafkaDemo() {
  const [consumers, setConsumers] = useState(2);
  const [compact, setCompact] = useState(false);
  const [events, setEvents] = useState([]);
  const keys = ['user-1', 'user-2', 'user-3', 'user-4'];
  const part = (k) => Number(k.slice(-1)) % PARTS;
  const send = () => {
    const k = keys[Math.floor(Math.random() * keys.length)];
    setEvents((e) => [...e, { k, v: (e.reduce((m, x) => Math.max(m, x.v || 0), 0)) + 1, p: part(k) }].slice(-14));
  };
  // compaction keeps the latest value per key; a null value (tombstone) removes the key
  const shown = compact ? Object.values(events.reduce((a, e) => ({ ...a, [e.k]: e }), {})).filter((e) => e.v !== null) : events;
  const tombstone = () => setEvents((e) => (e.length ? [...e, { k: e[e.length - 1].k, v: null, p: e[e.length - 1].p }].slice(-14) : e));
  const idle = Math.max(0, consumers - PARTS);
  const owned = (i) => Array.from({ length: PARTS }, (_, p) => p).filter((p) => p % consumers === i).map((p) => `P${p}`).join(', ');
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Topic with <b>{PARTS} partitions</b>. Same key → same partition → ordered.</p>
        <Btn onClick={send} tone="primary">Produce event</Btn> <Btn onClick={tombstone} disabled={!events.length}>Send tombstone for last key</Btn> <Btn onClick={() => setEvents([])}>Clear</Btn>
        {Array.from({ length: PARTS }, (_, p) => (
          <div key={p} className="pb-stages"><span className="lit">P{p}</span>{shown.filter((e) => e.p === p).map((e, i) => <span key={i}>{e.k}:{e.v === null ? '🪦 null' : `v${e.v}`}</span>)}</div>
        ))}
        <div className="pb-stages">{Array.from({ length: consumers }, (_, i) => <span key={i} className={i < PARTS ? 'lit' : 'off'}>{i < PARTS ? `C${i + 1} reads ${owned(i)}` : `C${i + 1} idle`}</span>)}</div>
      </>}
      controls={<>
        <Slider label="Consumers in group" value={consumers} min={1} max={6} onChange={setConsumers} />
        <Check label="Log compaction" checked={compact} onChange={setCompact} hint="Keep only the latest value per key." />
      </>}
      stats={<>
        <Stat label="Records on disk" value={shown.length} />
        <Stat label="Idle consumers" value={idle} tone={idle ? 'warn' : 'ok'} sub="partitions cap parallelism" />
      </>}
      note="Partitions give ordering and parallelism; consumer groups give independent replay; compaction turns the log into a table of latest values."
    />
  );
}

/* 53 · Gossip */
export function GossipDemo() {
  const [n, setN] = useState(64);
  const [fan, setFan] = useState(2);
  const [drop, setDrop] = useState(10);
  const [inf, setInf] = useState(1);
  const [round, setRound] = useState(0);
  const step = () => {
    setInf((x) => {
      let nx = x; const r = rng(round * 97 + x);
      for (let i = 0; i < x; i += 1) for (let f = 0; f < fan; f += 1) { if (r() * 100 >= drop && r() < (n - nx) / n) nx += 1; }
      return Math.min(n, nx);
    });
    setRound((r) => r + 1);
  };
  const reset = () => { setInf(1); setRound(0); };
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">One node learns a rumour. Each round, every informed node tells <b>{fan}</b> random peers.</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>{Array.from({ length: n }, (_, i) => <i key={i} style={{ width: 11, height: 11, borderRadius: 3, background: i < inf ? '#3ddc84' : '#444' }} />)}</div>
        <Btn onClick={step} tone="primary" disabled={inf >= n}>Next round</Btn> <Btn onClick={reset}>Reset</Btn>
        <Meter value={inf} max={n} label="Nodes informed" right={`${inf}/${n}`} />
      </>}
      controls={<>
        <Slider label="Cluster size" value={n} min={16} max={256} step={16} onChange={(v) => { setN(v); reset(); }} />
        <Slider label="Fanout" value={fan} min={1} max={5} onChange={(v) => { setFan(v); reset(); }} />
        <Slider label="Message loss" value={drop} min={0} max={60} onChange={(v) => { setDrop(v); reset(); }} fmt={(v) => `${v}%`} />
      </>}
      stats={<>
        <Stat label="Round" value={round} />
        <Stat label="Coverage" value={`${Math.round((inf / n) * 100)}%`} tone={inf >= n ? 'ok' : ''} />
        <Stat label="Best case rounds" value={(Math.log(n) / Math.log(fan + 1)).toFixed(1)} sub={`log of N, base ${fan + 1}`} />
      </>}
      note="Spread is exponential, so doubling the cluster adds only about one round. Lost messages slow it slightly but never stop it."
    />
  );
}

/* 54 · Rate-limit algorithms */
export function RateAlgoDemo() {
  const [algo, setAlgo] = useState('fixed');
  const [cap, setCap] = useState(10);
  const [res, setRes] = useState(null);
  const run = () => {
    const LIMIT = 10; const out = [];
    let tokens = cap; let q = 0; let prev = 0; let cur = 0; let win = 0;
    for (let t = 0; t < 40; t += 1) {
      const burst = t >= 18 && t < 22 ? 5 : t % 10 === 5 ? 1 : 0; // quiet traffic, then a burst straddling the 20s window edge
      let ok = 0;
      if (t % 20 === 0) { win += 1; prev = cur; cur = 0; }
      tokens = Math.min(cap, tokens + 0.5);
      for (let i = 0; i < burst; i += 1) {
        if (algo === 'fixed') { if (cur < LIMIT) { cur += 1; ok += 1; } } else if (algo === 'sliding') { const est = prev * (1 - (t % 20) / 20) + cur; if (est < LIMIT) { cur += 1; ok += 1; } } else if (algo === 'token') { if (tokens >= 1) { tokens -= 1; ok += 1; } } else if (q < 5) { q += 1; }
      }
      if (algo === 'leaky') { const drain = Math.min(q, 1); q -= drain; ok = drain; }
      out.push(ok);
    }
    const around = out.slice(16, 24).reduce((a, b) => a + b, 0);
    setRes({ out, around, win });
  };
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Limit ≈ <b>10 per 20 s</b>. A burst of 5/s hits around the window edge (t=18-22).</p>
        <Btn onClick={run} tone="primary">Simulate 40 seconds</Btn>
        {res && <div style={{ display: 'flex', gap: 2, alignItems: 'flex-end', height: 70 }}>{res.out.map((v, i) => <i key={i} style={{ width: 9, height: 8 + v * 11, background: i >= 16 && i < 24 ? '#ff7a59' : '#4cc9f0', borderRadius: 2 }} />)}</div>}
        {res && <p className="pb-note">Accepted in the 8 s around the edge: <b>{res.around}</b> {res.around > 12 ? '— the boundary burst got through.' : '— the burst was contained.'}</p>}
      </>}
      controls={<>
        <Seg label="Algorithm" value={algo} onChange={(v) => { setAlgo(v); setRes(null); }} options={[{ v: 'fixed', l: 'Fixed' }, { v: 'sliding', l: 'Sliding' }, { v: 'token', l: 'Token' }, { v: 'leaky', l: 'Leaky' }]} />
        {algo === 'token' && <Slider label="Bucket capacity" value={cap} min={2} max={30} onChange={(v) => { setCap(v); setRes(null); }} />}
      </>}
      stats={<>
        <Stat label="Accepted total" value={res ? res.out.reduce((a, b) => a + b, 0) : '—'} />
        <Stat label="Edge burst" value={res ? res.around : '—'} tone={res && res.around > 12 ? 'bad' : 'ok'} />
        <Stat label="Smooth output" value={algo === 'leaky' ? 'yes' : 'no'} tone={algo === 'leaky' ? 'ok' : ''} />
      </>}
      note="Fixed windows leak double bursts at the boundary; sliding counters and buckets fix that. Token buckets permit bursts on purpose; leaky buckets flatten them."
    />
  );
}

/* 55 · Data lakes */
export function LakeDemo() {
  const [fmt, setFmt] = useState('row');
  const [cols, setCols] = useState(3);
  const [part, setPart] = useState(false);
  const [stream, setStream] = useState(false);
  const total = 5000; // GB
  const scanned = (fmt === 'row' ? total : (total * cols) / 50) * (part ? 1 / 30 : 1);
  const cost = (scanned / 1000) * 5;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Query: <code>SELECT {cols} of 50 columns, last day</code> over a 5 TB table.</p>
        <Meter value={scanned} max={total} label="Data scanned" right={`${scanned >= 1000 ? (scanned / 1000).toFixed(1) + ' TB' : Math.round(scanned) + ' GB'}`} />
        <p className="pb-note">Dashboard freshness: <b>{stream ? 'seconds (stream processing)' : 'hours (nightly batch)'}</b>.</p>
      </>}
      controls={<>
        <Seg label="Storage layout" value={fmt} onChange={setFmt} options={[{ v: 'row', l: 'Row / JSON' }, { v: 'col', l: 'Columnar (Parquet)' }]} />
        <Slider label="Columns selected" value={cols} min={1} max={50} onChange={setCols} />
        <Check label="Partitioned by date" checked={part} onChange={setPart} />
        <Check label="Stream processing" checked={stream} onChange={setStream} />
      </>}
      stats={<>
        <Stat label="Scanned" value={scanned >= 1000 ? `${(scanned / 1000).toFixed(1)} TB` : `${Math.round(scanned)} GB`} tone={scanned > 2000 ? 'bad' : 'ok'} />
        <Stat label="Query cost" value={`$${cost.toFixed(2)}`} tone={cost > 10 ? 'bad' : 'ok'} sub="at $5 / TB" />
        <Stat label="Freshness" value={stream ? 'seconds' : 'hours'} tone={stream ? 'ok' : ''} />
      </>}
      note="Columnar layout and partition pruning cut bytes read by orders of magnitude; streaming trades batch simplicity for freshness."
    />
  );
}

/* 56 · Multi-tenancy */
export function TenantDemo() {
  const [rls, setRls] = useState(false);
  const [quota, setQuota] = useState(false);
  const [spike, setSpike] = useState(300);
  const cap = 400; const others = 100;
  const used = quota ? Math.min(spike, 150) : spike;
  const total = used + others;
  const slow = total > cap ? Math.round((total / cap) * 100) : 100;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Tenant <b>Acme</b> sends <b>{spike}</b> req/s; ten small tenants send {others} req/s combined. Capacity {cap}/s.</p>
        <Meter value={total} max={cap} label="Shared platform load" right={`${total}/${cap}`} />
        <p className="pb-note" style={{ color: total > cap ? '#ff8a93' : '#5fe39a' }}>{total > cap ? `Everyone is slowed to ${slow}% latency: noisy neighbour.` : 'All tenants served normally.'}</p>
        <p className="pb-note" style={{ fontFamily: 'monospace' }}>{rls ? 'SELECT * FROM invoices;  → only Acme rows (policy applied)' : 'SELECT * FROM invoices;  → 💥 rows from ALL tenants (filter forgotten)'}</p>
      </>}
      controls={<>
        <Check label="Row-level security" checked={rls} onChange={setRls} hint="DB enforces tenant_id on every query." />
        <Check label="Per-tenant quota (150/s)" checked={quota} onChange={setQuota} />
        <Slider label="Acme traffic spike" value={spike} min={50} max={800} step={10} onChange={setSpike} fmt={(v) => `${v}/s`} />
      </>}
      stats={<>
        <Stat label="Data leak risk" value={rls ? 'contained' : 'HIGH'} tone={rls ? 'ok' : 'bad'} />
        <Stat label="Others' latency" value={`${slow}%`} tone={slow > 100 ? 'bad' : 'ok'} />
        <Stat label="Rejected from Acme" value={quota ? Math.max(0, spike - 150) : 0} tone={quota && spike > 150 ? 'warn' : 'ok'} />
      </>}
      note="Isolation needs two layers: data (RLS, schemas) and resources (quotas, fair queues). Without them, shared infrastructure shares failures too."
    />
  );
}

/* 57 · Edge & serverless */
export function EdgeDemo() {
  const [where, setWhere] = useState('edge');
  const [cold, setCold] = useState(20);
  const [prov, setProv] = useState(false);
  const [dist, setDist] = useState(150);
  const [rps, setRps] = useState(5);
  const net = where === 'origin' ? dist * 2 : 15;
  const coldMs = where === 'edge' ? 5 : 600;
  const avg = Math.round(net + 30 + (prov ? 0 : (cold / 100) * coldMs));
  const lambda = rps * 2592000 * 0.0000002 * 5;       // rough per-request pricing
  const box = 70;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">User is <b>{dist} ms</b> from the origin region. Code runs {where === 'edge' ? 'at the nearest edge location' : 'in the origin region as a serverless function'}.</p>
        <Meter value={net} max={400} label="Network round trip" right={`${net} ms`} />
        <Meter value={avg} max={1200} label="Average total latency" right={`${avg} ms`} />
        <p className="pb-note">Monthly cost at {rps} req/s: serverless ≈ <b>${Math.round(lambda)}</b> vs one container ≈ <b>${box}</b>. {lambda > box ? 'Constant load favours containers.' : 'Spiky or low load favours serverless.'}</p>
      </>}
      controls={<>
        <Seg label="Run code at" value={where} onChange={setWhere} options={[{ v: 'edge', l: 'Edge' }, { v: 'origin', l: 'Origin (serverless)' }]} />
        <Slider label="Distance to origin" value={dist} min={20} max={300} step={10} onChange={setDist} fmt={(v) => `${v} ms`} />
        <Slider label="Cold-start rate" value={cold} min={0} max={80} onChange={setCold} fmt={(v) => `${v}%`} />
        <Check label="Provisioned concurrency" checked={prov} onChange={setProv} hint="Pre-warmed instances; costs money when idle." />
        <Slider label="Steady traffic" value={rps} min={1} max={100} onChange={setRps} fmt={(v) => `${v} req/s`} />
      </>}
      stats={<>
        <Stat label="Average latency" value={`${avg} ms`} tone={avg > 500 ? 'bad' : 'ok'} />
        <Stat label="Cold starts" value={prov ? 'none' : `${cold}%`} tone={prov ? 'ok' : cold > 30 ? 'warn' : ''} />
        <Stat label="Serverless $/mo" value={`$${Math.round(lambda)}`} />
      </>}
      note="Edge slashes distance and cold starts; serverless removes idle cost. But constant high traffic and chatty database access push you back toward containers."
    />
  );
}

/* 58 · HTTP/2, HTTP/3 */
export function HttpDemo() {
  const [loss, setLoss] = useState(1);
  const [rtt, setRtt] = useState(100);
  const [res, setRes] = useState(null);
  const model = (proto) => {
    const hs = proto === 'h3' ? 1 : 2; // TCP then TLS 1.3, or QUIC's combined handshake
    const conns = proto === 'h1' ? 6 : 1;
    const rounds = proto === 'h1' ? Math.ceil(80 / conns) : 80 / 40;
    const stall = loss * (proto === 'h2' ? 14 : proto === 'h1' ? 5 : 1.5) * (rtt / 100) * 10;
    return Math.round(hs * rtt + rounds * rtt * (proto === 'h1' ? 0.5 : 0.35) + stall);
  };
  const run = () => setRes({ h1: model('h1'), h2: model('h2'), h3: model('h3') });
  const max = res ? Math.max(res.h1, res.h2, res.h3) : 1;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Load a page of 80 resources at <b>{rtt} ms</b> RTT and <b>{loss}%</b> packet loss.</p>
        <Btn onClick={run} tone="primary">Load page</Btn>
        {res && [['HTTP/1.1 (6 connections)', 'h1'], ['HTTP/2 (1 TCP connection)', 'h2'], ['HTTP/3 (QUIC)', 'h3']].map(([l, k]) => <Meter key={k} value={res[k]} max={max} tone={k === 'h3' ? 'ok' : k === 'h2' ? 'warn' : 'bad'} label={l} right={`${res[k]} ms`} />)}
      </>}
      controls={<>
        <Slider label="Packet loss" value={loss} min={0} max={5} step={0.5} onChange={(v) => { setLoss(v); setRes(null); }} fmt={(v) => `${v}%`} />
        <Slider label="Round-trip time" value={rtt} min={20} max={300} step={10} onChange={(v) => { setRtt(v); setRes(null); }} fmt={(v) => `${v} ms`} />
      </>}
      stats={<>
        <Stat label="Handshake RTTs" value="2 / 2 / 1" sub="h1 / h2 / h3, with TLS 1.3" />
        <Stat label="A lost packet stalls" value="1 conn / all / 1" sub="h1 connection · h2 streams · h3 stream" />
      </>}
      note="Multiplexing fixes HTTP-level queueing; QUIC fixes TCP-level head-of-line blocking and shortens the handshake. Gains grow with loss and latency."
    />
  );
}

/* 59 · Event sourcing */
export function EventSourcingDemo() {
  const [events, setEvents] = useState([{ t: 'Opened', a: 0 }]);
  const [at, setAt] = useState(null);
  const [snap, setSnap] = useState(false);
  const add = (t, a) => { setEvents((e) => [...e, { t, a }]); setAt(null); };
  const upto = at === null ? events.length : at;
  const bal = events.slice(0, upto).reduce((s, e) => s + (e.t === 'Deposited' ? e.a : e.t === 'Withdrawn' ? -e.a : 0), 0);
  const replay = snap ? upto % 5 : upto;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">State is never stored — it is the <b>sum of events</b>. Click an event to travel back in time.</p>
        <div className="pb-stages">{events.map((e, i) => <span key={i} className={i < upto ? 'lit' : 'off'} style={{ cursor: 'pointer' }} onClick={() => setAt(i + 1)}>#{i + 1} {e.t}{e.a ? ` ${e.a}` : ''}</span>)}</div>
        <Btn onClick={() => add('Deposited', 50)} tone="primary">Deposit 50</Btn> <Btn onClick={() => add('Withdrawn', 20)}>Withdraw 20</Btn> <Btn onClick={() => add('Withdrawn', -20)} title="Compensating event">Correct: re-add 20</Btn> <Btn onClick={() => setAt(null)}>Now</Btn>
      </>}
      controls={<Check label="Use snapshots (every 5 events)" checked={snap} onChange={setSnap} />}
      stats={<>
        <Stat label={at === null ? 'Balance now' : `Balance at #${upto}`} value={bal} tone={bal < 0 ? 'bad' : 'ok'} />
        <Stat label="Events stored" value={events.length} />
        <Stat label="Events to replay" value={replay} sub={snap ? 'from snapshot' : 'from the start'} />
      </>}
      note="History is the source of truth: audit, time travel and new read models come free. Mistakes are fixed by appending a compensating event, never by editing the past."
    />
  );
}

/* 60 · LLM & RAG */
const DOCS = [
  { id: 1, t: 'Refunds are available within 30 days of purchase.', role: 'all' },
  { id: 2, t: 'Enterprise plans include a 99.95% uptime SLA.', role: 'all' },
  { id: 3, t: 'Internal: executive bonus pool is 12% of profit.', role: 'admin' },
];
export function RagDemo() {
  const [q, setQ] = useState(0);
  const [rag, setRag] = useState(true);
  const [perm, setPerm] = useState(false);
  const [role, setRole] = useState('all');
  const qs = [{ q: 'What is the refund window?', d: 1, bad: 'Refunds are available for 90 days, no questions asked.' }, { q: 'Do enterprise plans have an SLA?', d: 2, bad: 'Yes, a 99.999% SLA with credits.' }, { q: 'What is the executive bonus pool?', d: 3, bad: 'I cannot say.' }];
  const cur = qs[q];
  const doc = DOCS.find((d) => d.id === cur.d);
  const allowed = !perm || doc.role === 'all' || role === 'admin';
  const retrieved = rag && allowed ? doc : null;
  const leak = rag && !perm && doc.role === 'admin' && role !== 'admin';
  const answer = retrieved ? `${retrieved.t} [${retrieved.id}]` : rag ? 'I do not know based on the documents you can access.' : cur.bad;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Ask a question as a <b>{role === 'admin' ? 'admin' : 'regular user'}</b>.</p>
        <Seg value={q} onChange={setQ} options={qs.map((x, i) => ({ v: i, l: `Q${i + 1}` }))} />
        <p className="pb-note"><b>Q:</b> {cur.q}</p>
        <p className="pb-note">🔎 Retrieved: {retrieved ? `[${retrieved.id}] “${retrieved.t}”` : rag ? 'nothing allowed' : '(retrieval off)'}</p>
        <p className="pb-note" style={{ color: leak ? '#ff8a93' : !rag ? '#ffb454' : '#5fe39a' }}><b>A:</b> {answer}</p>
        {leak && <p className="pb-note" style={{ color: '#ff8a93' }}>💥 Permission leak: a restricted document reached an unauthorised user.</p>}
        {!rag && <p className="pb-note" style={{ color: '#ffb454' }}>⚠ Ungrounded answer: plausible but invented (hallucination).</p>}
      </>}
      controls={<>
        <Check label="Retrieval (RAG)" checked={rag} onChange={setRag} />
        <Check label="Enforce permissions at retrieval" checked={perm} onChange={setPerm} />
        <Seg label="User role" value={role} onChange={setRole} options={[{ v: 'all', l: 'User' }, { v: 'admin', l: 'Admin' }]} />
      </>}
      stats={<>
        <Stat label="Grounded" value={retrieved ? 'yes, cited' : 'no'} tone={retrieved ? 'ok' : 'warn'} />
        <Stat label="Leak" value={leak ? 'YES' : 'no'} tone={leak ? 'bad' : 'ok'} />
        <Stat label="Context tokens" value={retrieved ? '~40' : '0'} sub="cost scales with context" />
      </>}
      note="RAG grounds answers in your documents and lets you cite sources. Permissions must be applied in the retrieval query, because the model will repeat whatever it is shown."
    />
  );
}
