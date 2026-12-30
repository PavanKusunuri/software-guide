import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Demo, Slider, Seg, Btn, Stat, Meter, Log, Check, useTick, clamp, sum, fmtN, fmtMs } from '../ui.jsx';

/* =====================================================================
   09 · Indexes
   ===================================================================== */
const QS = [
  { id: 'email', l: 'email =', sql: "SELECT * FROM users\nWHERE email = 'ana@x.io';", col: 'email', match: 1 },
  { id: 'city', l: 'city =', sql: "SELECT * FROM users\nWHERE city = 'Pune';", col: 'city', frac: 0.05 },
  { id: 'lower', l: 'LOWER(email)', sql: "SELECT * FROM users\nWHERE LOWER(email) = 'ana@x.io';", col: 'email', match: 1, bad: 'The column is wrapped in a function, so the sorted index on email is useless. Fix: query email directly, or create an index on LOWER(email).' },
  { id: 'like', l: "LIKE '%…'", sql: "SELECT * FROM users\nWHERE email LIKE '%@gmail.com';", col: 'email', frac: 0.4, bad: 'A leading wildcard means "ends with…". A B-tree is sorted from the left, so it cannot jump to the right place. (Prefix searches like \'ana%\' are fine.)' },
  { id: 'order', l: 'ORDER BY', sql: 'SELECT * FROM users\nORDER BY created DESC\nLIMIT 10;', col: 'created', match: 10, sort: true },
];
const CELLS = 150;
const matchedCells = (q) => {
  if (q.id === 'email' || q.id === 'lower') return new Set([97]);
  if (q.id === 'city') return new Set(Array.from({ length: CELLS }, (_, i) => i).filter((i) => (i * 7) % 20 === 3));
  if (q.id === 'like') return new Set(Array.from({ length: CELLS }, (_, i) => i).filter((i) => (i * 5) % 12 < 5));
  return new Set(Array.from({ length: 10 }, (_, i) => CELLS - 1 - i));
};

export function IndexDemo() {
  const [exp, setExp] = useState(6);
  const [qid, setQid] = useState('email');
  const [idx, setIdx] = useState({ email: false, city: false, created: false });
  const [step, setStep] = useState(0);
  const N = 10 ** exp;
  const q = QS.find((x) => x.id === qid);
  const usable = idx[q.col] && !q.bad;
  const levels = Math.max(2, Math.ceil(Math.log(N) / Math.log(200)) + 1);
  const matches = q.match ?? Math.round(N * q.frac);

  const scanMs = N * 0.0002 + (q.sort ? N * 0.0004 : 0);
  const idxMs = levels * 0.05 + matches * (q.frac ? 0.0012 : 0.002);
  const ms = usable ? idxMs : scanMs;
  const rows = usable ? matches : N;
  const nIdx = Object.values(idx).filter(Boolean).length;

  const key = `${qid}${JSON.stringify(idx)}${exp}`;
  useEffect(() => {
    setStep(0);
    const id = setInterval(() => setStep((s) => { if (s >= CELLS + 40) { clearInterval(id); return s; } return s + 2; }), 22);
    return () => clearInterval(id);
  }, [key]);

  const hit = matchedCells(q);
  const plan = usable
    ? `${q.sort ? 'Index Scan Backward' : 'Index Scan'} using idx_users_${q.col}${q.sort ? ' (stops after 10 rows)' : `\n  Index Cond: (${q.col} …)`}\n  rows=${fmtN(matches)}  pages≈${levels + (q.frac ? Math.ceil(matches / 100) : 1)}`
    : `${q.sort ? 'Sort: created DESC, keep the top 10 (heapsort)\n  -> Seq Scan on users' : `Seq Scan on users\n  Filter: (${q.col} …)`}\n  rows scanned=${fmtN(N)}`;

  return (
    <Demo
      stage={
        <>
          <Seg label="Pick a query" value={qid} onChange={setQid} options={QS.map((x) => ({ v: x.id, l: x.l }))} />
          <pre className="pb-code sqlcode">{q.sql}</pre>
          <div className="pb-idxgrid-wrap">
            <div className="pb-idxgrid" aria-label="table rows">
              {Array.from({ length: CELLS }, (_, i) => {
                const m = hit.has(i);
                let cls = '';
                if (usable) { if (step > levels * 8 && m) cls = 'match'; } else { if (i * 1 <= step) cls = m ? 'match' : 'scanned'; }
                return <i key={i} className={cls} />;
              })}
            </div>
            <div className="pb-tree">
              <b>{usable ? 'B-tree walk' : 'No usable index'}</b>
              {usable ? Array.from({ length: levels }, (_, l) => (
                <div key={l} className={`pb-tnode ${step > l * 8 ? 'on' : ''}`} style={{ width: `${40 + (l / levels) * 55}%` }}>{l === 0 ? 'root' : l === levels - 1 ? 'leaf → row pointer' : 'branch'}</div>
              )) : <small className="pb-dim">The database has to read every row and test the condition ({fmtN(N)} rows).</small>}
            </div>
          </div>
          <pre className={`pb-code ${usable ? 'good' : 'bad'}`}>{plan}</pre>
          {idx[q.col] && q.bad && <p className="pb-flag bad">⚠ You have the index, but the query can't use it. {q.bad}</p>}
          {!idx[q.col] && <p className="pb-flag">💡 Tick the <b>{q.col}</b> index on the right and watch this query change.</p>}
          {usable && q.frac && <p className="pb-flag warn">Low selectivity: this matches {Math.round(q.frac * 100)}% of the table, so the index helps less. PostgreSQL would likely use a bitmap scan here, and a full scan once the share gets large.</p>}
        </>
      }
      controls={
        <>
          <Slider label="Rows in table" value={exp} min={3} max={8} onChange={setExp} fmt={() => fmtN(N)} hint="Scan cost grows with the table. Index cost barely moves." />
          <div className="pb-ctl"><div className="pb-ctl-head"><span>Indexes that exist</span></div>
            <Check label="email" checked={idx.email} onChange={(v) => setIdx({ ...idx, email: v })} />
            <Check label="city" checked={idx.city} onChange={(v) => setIdx({ ...idx, city: v })} />
            <Check label="created" checked={idx.created} onChange={(v) => setIdx({ ...idx, created: v })} />
          </div>
        </>
      }
      stats={
        <>
          <Stat label="Rows examined" value={fmtN(rows)} tone={rows > 100000 ? 'bad' : 'ok'} />
          <Stat label="Query time (est.)" value={fmtMs(ms)} tone={ms > 200 ? 'bad' : ms > 20 ? 'warn' : 'ok'} sub={usable ? `${Math.max(1, Math.round(scanMs / ms))}× faster than a scan` : 'full scan'} />
          <Stat label="Cost of the indexes" value={`INSERT ${(1 + nIdx * 0.6).toFixed(1)}×`} sub={`+${fmtN(N * nIdx * 40)} B disk`} tone={nIdx > 2 ? 'warn' : ''} />
        </>
      }
      note="Indexes make reads fast by paying on every write (each INSERT/UPDATE must also update every index) and in disk space. Index the columns you filter, join and sort on — not everything."
    />
  );
}

/* =====================================================================
   10 · Connection pooling
   ===================================================================== */
const DBMAX = 40;
const mkInst = (n) => Array.from({ length: n }, () => ({ busy: [], q: [] }));

export function PoolDemo() {
  const [mode, setMode] = useState('none');
  const [rate, setRate] = useState(380);
  const [inst, setInst] = useState(2);
  const [pool, setPool] = useState(20);
  const [view, setView] = useState({ inst: mkInst(2), ok: 0, err: 0, lat: 0, open: 0 });
  const S = useRef({ inst: mkInst(2), acc: [], okw: [], errw: [], lat: 0, tot: { ok: 0, err: 0 } });

  useEffect(() => { S.current = { inst: mkInst(inst), acc: [], okw: [], errw: [], lat: 0, tot: { ok: 0, err: 0 } }; }, [mode, inst]);

  useTick(() => {
    const s = S.current;
    let ok = 0; let err = 0;
    const per = rate / inst * 0.05;
    const eff = (i) => (mode === 'pool' ? clamp(DBMAX - i * pool, 0, pool) : Infinity);
    s.inst.forEach((it, i) => {
      // advance
      it.busy.forEach((j) => { j.rem -= 50; });
      it.busy.filter((j) => j.rem <= 0).forEach((j) => { ok += 1; s.lat = s.lat * 0.9 + (j.wait + j.total) * 0.1; });
      it.busy = it.busy.filter((j) => j.rem > 0);
      it.q.forEach((j) => { j.wait += 50; });
      const dead = it.q.filter((j) => j.wait > 400); err += dead.length; it.q = it.q.filter((j) => j.wait <= 400);
      while (mode === 'pool' && it.q.length && it.busy.length < eff(i)) { const j = it.q.shift(); it.busy.push({ rem: 80, total: 80, wait: j.wait }); }
      // arrivals
      it.acc = (it.acc || 0) + per;
      while (it.acc >= 1) {
        it.acc -= 1;
        if (mode === 'none') {
          const used = sum(s.inst.map((x) => x.busy.length));
          if (used >= DBMAX) err += 1; else it.busy.push({ rem: 120, total: 120, wait: 0 });
        } else if (eff(i) === 0) err += 1;
        else if (it.busy.length < eff(i)) it.busy.push({ rem: 80, total: 80, wait: 0 });
        else it.q.push({ wait: 0 });
      }
    });
    s.okw.push(ok); s.errw.push(err); if (s.okw.length > 20) { s.okw.shift(); s.errw.shift(); }
    const open = mode === 'none' ? sum(s.inst.map((x) => x.busy.length)) : Math.min(inst * pool, DBMAX);
    setView({ inst: s.inst.map((x) => ({ busy: x.busy.length, q: x.q.length })), ok: sum(s.okw), err: sum(s.errw), lat: s.lat, open, refused: mode === 'pool' && inst * pool > DBMAX });
  }, 50);

  const open = view.open || 0;
  return (
    <Demo
      stage={
        <>
          <div className="pb-pool">
            <div className="pb-poolinst">
              {view.inst.map((it, i) => (
                <div key={i} className="pb-card slim">
                  <b>App #{i + 1}</b>
                  {mode === 'pool' ? (
                    <div className="pb-slots">{Array.from({ length: pool }, (_, k) => <i key={k} className={`${k < it.busy ? 'busy' : 'idle'} ${DBMAX - i * pool <= k ? 'refused' : ''}`} />)}</div>
                  ) : <div className="pb-slots"><small>{it.busy} new connections open</small></div>}
                  <small className={it.q ? 'bad' : 'pb-dim'}>{it.q ? `⏳ ${it.q} waiting for a free connection` : 'no waiting'}</small>
                </div>
              ))}
            </div>
            <div className="pb-arrow">⇣</div>
            <div className={`pb-card ${view.refused || open >= DBMAX ? 'danger' : ''}`}>
              <b>🗄️ Database <small>max_connections = {DBMAX}</small></b>
              <div className="pb-slots db">{Array.from({ length: DBMAX }, (_, k) => <i key={k} className={k < open ? 'busy' : 'idle'} />)}</div>
              <Meter value={open} max={DBMAX} right={`${open} / ${DBMAX} connections`} />
              {view.refused && <p className="pb-flag bad">Apps × pool size = {inst * pool} &gt; {DBMAX}. The database refuses the extras, so some app instances get fewer connections or none.</p>}
              {mode === 'none' && <p className="pb-dim small">Every request: TCP + TLS + auth handshake (+40 ms), then query (80 ms), then disconnect.</p>}
            </div>
          </div>
        </>
      }
      controls={
        <>
          <Seg label="Connection strategy" value={mode} onChange={setMode} options={[{ v: 'none', l: 'New connection per request' }, { v: 'pool', l: 'Connection pool' }]} />
          <Slider label="Traffic (all app instances)" value={rate} min={20} max={400} step={10} onChange={setRate} fmt={(v) => `${v} req/s`} />
          <Slider label="App instances" value={inst} min={1} max={8} onChange={setInst} />
          <Slider label="Pool size per instance" value={pool} min={1} max={30} onChange={setPool} disabled={mode === 'none'} hint="Total = instances × pool size. It must fit under the DB limit." />
        </>
      }
      stats={
        <>
          <Stat label="Successful / sec" value={Math.round(view.ok / 1)} tone="ok" />
          <Stat label="Errors / sec" value={Math.round(view.err)} tone={view.err > 3 ? 'bad' : 'ok'} sub={mode === 'none' ? '"too many connections"' : 'timeouts + refused'} />
          <Stat label="Avg latency" value={`${Math.round(view.lat)} ms`} tone={view.lat > 250 ? 'bad' : view.lat > 140 ? 'warn' : 'ok'} sub={mode === 'pool' ? 'includes waiting for a connection' : ''} />
        </>
      }
      note="A pool pays the handshake once and reuses connections, protecting the database from connection storms. Sizing is a balance: too small and requests queue (latency); too large — across all instances — and you exhaust the database. Try 8 instances × 10 connections."
    />
  );
}

/* =====================================================================
   11 · Replication
   ===================================================================== */
const initNodes = (r) => [{ id: 'P', role: 'primary', v: 0, alive: true }, ...Array.from({ length: r }, (_, i) => ({ id: `R${i + 1}`, role: 'replica', v: 0, alive: true }))];

export function ReplicationDemo() {
  const [replicas, setReplicas] = useState(2);
  const [lag, setLag] = useState(1500);
  const [sync, setSync] = useState(false);
  const [nodes, setNodes] = useState(initNodes(2));
  const [packets, setPackets] = useState([]);
  const [logs, setLogs] = useState([]);
  const [acked, setAcked] = useState(0);
  const [readFrom, setReadFrom] = useState('R1');
  const ref = useRef({ nodes, latest: 0, acked: 0, timers: [], pid: 0, lid: 0 });
  ref.current.nodes = nodes;

  const log = (text, tone) => setLogs((l) => [{ id: ref.current.lid++, text, tone }, ...l].slice(0, 6));
  const later = (fn, ms) => { const t = setTimeout(fn, ms); ref.current.timers.push(t); return t; };
  useEffect(() => () => ref.current.timers.forEach(clearTimeout), []);

  const reset = (r = replicas) => {
    ref.current.timers.forEach(clearTimeout); ref.current.timers = [];
    ref.current.latest = 0; ref.current.acked = 0;
    setNodes(initNodes(r)); setPackets([]); setLogs([]); setAcked(0);
    setReadFrom('R1');
  };

  const write = () => {
    const R = ref.current;
    const p = R.nodes.find((n) => n.role === 'primary' && n.alive);
    if (!p) return log('❌ Write failed: no primary is available (failover in progress?)', 'bad');
    const v = ++R.latest;
    setNodes((ns) => ns.map((n) => (n.id === p.id ? { ...n, v } : n)));
    const targets = R.nodes.filter((n) => n.role === 'replica' && n.alive);
    targets.forEach((t) => {
      const pid = R.pid++;
      setPackets((ps) => [...ps, { id: pid, to: t.id, v }]);
      later(() => {
        setPackets((ps) => ps.filter((x) => x.id !== pid));
        setNodes((ns) => ns.map((n) => (n.id === t.id && n.alive ? { ...n, v: Math.max(n.v, v) } : n)));
      }, lag);
    });
    if (sync && targets.length) {
      log(`✍️ Write v${v} on the primary… waiting for replicas to confirm (${lag} ms)`, 'warn');
      later(() => { R.acked = Math.max(R.acked, v); setAcked(R.acked); log(`✅ v${v} acknowledged to the client — safely on ${targets.length + 1} nodes`, 'ok'); }, lag);
    } else {
      R.acked = Math.max(R.acked, v); setAcked(R.acked);
      log(`✍️ Write v${v} acknowledged in 2 ms — replicas will catch up in ~${lag} ms`, 'ok');
    }
  };

  const read = (id) => {
    const n = ref.current.nodes.find((x) => x.id === id);
    if (!n || !n.alive) return log(`❌ ${id} is down`, 'bad');
    const stale = ref.current.acked - n.v;
    if (stale > 0) log(`📖 Read from ${id}: got v${n.v}, but you already saved v${ref.current.acked} — STALE by ${stale} 😬`, 'bad');
    else log(`📖 Read from ${id}: v${n.v} ✓ up to date`, 'ok');
  };

  const crash = () => {
    const R = ref.current;
    const p = R.nodes.find((n) => n.role === 'primary' && n.alive);
    if (!p) return;
    // in-flight replication from the dead primary never arrives
    R.timers.forEach(clearTimeout); R.timers = [];
    setPackets([]);
    setNodes((ns) => ns.map((n) => (n.id === p.id ? { ...n, alive: false } : n)));
    log('💥 Primary crashed! In-flight replication is lost. Detecting failure…', 'bad');
    later(() => {
      const cand = R.nodes.filter((n) => n.role === 'replica' && n.alive).sort((a, b) => b.v - a.v)[0];
      if (!cand) return log('☠️ No replica left to promote — total outage', 'bad');
      const lost = Math.max(0, R.acked - cand.v);
      setNodes((ns) => ns.map((n) => (n.id === cand.id ? { ...n, role: 'primary' } : n.id === p.id ? { ...n, role: 'dead' } : n)));
      R.latest = cand.v; R.acked = cand.v; setAcked(cand.v);
      log(lost ? `🔁 ${cand.id} promoted to primary — but ${lost} acknowledged write${lost > 1 ? 's were' : ' was'} LOST forever (it was never replicated)` : `🔁 ${cand.id} promoted to primary — no data lost ✓`, lost ? 'bad' : 'ok');
      setReadFrom(cand.id === 'R1' ? 'R2' : 'R1');
    }, 1500);
  };

  const primary = nodes.find((n) => n.role === 'primary' && n.alive);
  const alive = nodes.filter((n) => n.alive).length;
  return (
    <Demo
      stage={
        <>
          <div className="pb-repl">
            {nodes.filter((n) => n.role !== 'dead').map((n) => (
              <div key={n.id} className={`pb-rnode ${n.role} ${!n.alive ? 'dead' : ''}`}>
                <small>{n.role === 'primary' ? '✍️ PRIMARY (reads + writes)' : '📖 replica (reads)'}</small>
                <b>{n.alive ? n.id : '☠️ down'}</b>
                <motion.span key={n.v} className="ver" initial={{ scale: 1.5 }} animate={{ scale: 1 }}>v{n.v}</motion.span>
                {primary && n.role === 'replica' && n.v < primary.v && n.alive && <em className="behind">{primary.v - n.v} behind</em>}
              </div>
            ))}
          </div>
          <div className="pb-packets" aria-hidden="true">
            <AnimatePresence>
              {packets.map((p) => (
                <motion.i key={p.id} initial={{ left: '8%', opacity: 1 }} animate={{ left: '86%' }} exit={{ opacity: 0 }} transition={{ duration: lag / 1000, ease: 'linear' }} style={{ top: `${10 + (nodes.findIndex((n) => n.id === p.to)) * 22}px` }}>v{p.v}</motion.i>
              ))}
            </AnimatePresence>
          </div>
          <Log items={logs} />
        </>
      }
      controls={
        <>
          <Seg label="Replication mode" value={sync ? 'sync' : 'async'} onChange={(v) => setSync(v === 'sync')} options={[{ v: 'async', l: 'Async (fast)' }, { v: 'sync', l: 'Synchronous (safe)' }]} />
          <Slider label="Network / replication lag" value={lag} min={100} max={3000} step={100} onChange={setLag} fmt={(v) => `${v} ms`} />
          <Slider label="Replicas" value={replicas} min={1} max={3} onChange={(v) => { setReplicas(v); reset(v); }} />
          <div className="pb-col">
            <Btn tone="primary" onClick={write}>✍️ Write (update the row)</Btn>
            <div className="pb-row">
              <Btn onClick={() => read(readFrom)}>📖 Read from</Btn>
              <select value={readFrom} onChange={(e) => setReadFrom(e.target.value)} aria-label="read target">
                {nodes.filter((n) => n.role !== 'dead').map((n) => <option key={n.id} value={n.id}>{n.id}{n.role === 'primary' ? ' (primary)' : ''}</option>)}
              </select>
            </div>
            <Btn tone="danger" onClick={crash} disabled={!primary}>💥 Crash the primary</Btn>
            <Btn small onClick={() => reset()}>↺ Reset</Btn>
          </div>
        </>
      }
      stats={
        <>
          <Stat label="Read capacity" value={`${alive}×`} sub="if reads are spread over all nodes" tone="ok" />
          <Stat label="Write latency" value={sync ? `≈ ${lag} ms` : '≈ 2 ms'} tone={sync ? 'warn' : 'ok'} sub={sync ? 'waits for replicas' : 'replicas catch up later'} />
          <Stat label="Last acknowledged write" value={`v${acked}`} />
        </>
      }
      note="Try: Write, then immediately read from a replica — you get the old value (replication lag). Then Write and crash the primary before replicas catch up: in async mode that acknowledged write is gone. Synchronous replication prevents that, at the cost of slower writes."
    />
  );
}
