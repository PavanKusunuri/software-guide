import { useRef, useState } from 'react';
import { Demo, Slider, Seg, Check, Btn, Stat, Meter, Log, LineChart, useTick } from '../ui.jsx';

/* 49 · ACID */
export function AcidDemo() {
  const [bal, setBal] = useState({ a: 100, b: 50 });
  const [amt, setAmt] = useState(30);
  const [crash, setCrash] = useState('none');
  const [tx, setTx] = useState(true);
  const [rule, setRule] = useState(true);
  const [msg, setMsg] = useState(null);
  const transfer = () => {
    if (rule && bal.a - amt < 0) { setMsg({ tone: 'warn', t: `Consistency: CHECK (balance ≥ 0) failed — transaction rejected, nothing changed.` }); return; }
    if (crash === 'mid') {
      if (tx) setMsg({ tone: 'ok', t: '💥 Crash after the debit, before the credit — recovery ROLLS BACK the debit (atomicity). Nothing changed.' });
      else { setBal({ a: bal.a - amt, b: bal.b }); setMsg({ tone: 'bad', t: `💥 Crash after the debit, before the credit. $${amt} has vanished.` }); }
      return;
    }
    setBal({ a: bal.a - amt, b: bal.b + amt });
    setMsg({ tone: 'ok', t: `Committed: Alice → Bob $${amt}. Both updates became durable together.` });
  };
  const total = bal.a + bal.b;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Transfer money from <b>Alice</b> to <b>Bob</b>. Total money in the bank must always be $150.</p>
        <div className="pb-two">
          <div className="pb-card slim"><b>👩 Alice</b><span style={{ fontSize: 26, fontWeight: 800 }}>${bal.a}</span></div>
          <div className="pb-card slim"><b>👨 Bob</b><span style={{ fontSize: 26, fontWeight: 800 }}>${bal.b}</span></div>
        </div>
        <div className="pb-row"><Btn tone="primary" onClick={transfer}>Transfer ${amt}</Btn><Btn small onClick={() => { setBal({ a: 100, b: 50 }); setMsg(null); }}>↺ Reset</Btn></div>
        {msg && <p className="pb-note" style={{ color: msg.tone === 'ok' ? '#5fe39a' : msg.tone === 'warn' ? '#f5c542' : '#ff8a93' }}>{msg.t}</p>}
      </>}
      controls={<>
        <Slider label="Amount" value={amt} min={10} max={150} step={10} onChange={setAmt} fmt={(v) => `$${v}`} />
        <Seg label="Failure injection" value={crash} onChange={setCrash} options={[{ v: 'none', l: 'None' }, { v: 'mid', l: 'Crash mid-transfer' }]} />
        <Check label="Wrap in a transaction" checked={tx} onChange={setTx} hint="BEGIN … COMMIT (atomicity)." />
        <Check label="Enforce CHECK balance ≥ 0" checked={rule} onChange={setRule} hint="Consistency constraint." />
      </>}
      stats={<>
        <Stat label="Total money" value={`$${total}`} tone={total === 150 ? 'ok' : 'bad'} sub="invariant: $150" />
        <Stat label="Alice ≥ 0" value={bal.a >= 0 ? 'yes' : 'NO'} tone={bal.a >= 0 ? 'ok' : 'bad'} />
      </>}
      note="Atomicity (all-or-nothing) and consistency (constraints) are visible here. Isolation and durability are covered in lessons 50 and 62."
    />
  );
}

/* 50 · Isolation levels */
const LEVELS = [{ v: 0, l: 'Read Uncommitted' }, { v: 1, l: 'Read Committed' }, { v: 2, l: 'Repeatable Read' }, { v: 3, l: 'Serializable' }];
export function IsolationDemo() {
  const [lv, setLv] = useState(1);
  const rows = [
    { name: 'Dirty read', how: 'T2 sets balance 100→70 (uncommitted) then rolls back. T1 reads.', a: 100, b: lv === 0 ? 70 : 100, bad: lv === 0, why: lv === 0 ? 'T1 saw 70 — a value that never officially existed.' : 'T1 only sees committed data.' },
    { name: 'Non-repeatable read', how: 'T1 reads balance. T2 commits 100→70. T1 reads again.', a: 100, b: lv <= 1 ? 70 : 100, bad: lv <= 1, why: lv <= 1 ? 'Same row, two different answers in one transaction.' : 'T1 keeps reading from its snapshot.' },
    { name: 'Phantom read', how: 'T1 counts orders > $50. T2 inserts one and commits. T1 counts again.', a: 2, b: lv <= 2 ? 3 : 2, bad: lv <= 2, why: lv <= 2 ? 'A new row appeared (classic definition; some engines prevent it at this level).' : 'Serializable prevents even new matching rows.' },
  ];
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Choose a level; see what T1 observes while T2 runs concurrently.</p>
        <table className="pb-table">
          <thead><tr><th>Anomaly</th><th>T1 first read</th><th>T1 second read</th><th>Result</th></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.name}><td><b>{r.name}</b><br /><small className="pb-dim">{r.how}</small></td><td>{r.a}</td><td style={{ color: r.bad ? '#ff8a93' : '#5fe39a', fontWeight: 700 }}>{r.b}</td>
              <td><span className={`pb-badge ${r.bad ? 'bad' : 'ok'}`}>{r.bad ? 'ALLOWED ⚠' : 'prevented ✓'}</span><br /><small className="pb-dim">{r.why}</small></td></tr>
          ))}</tbody>
        </table>
      </>}
      controls={<Seg label="Isolation level" value={lv} onChange={setLv} options={LEVELS} />}
      stats={<>
        <Stat label="Anomalies allowed" value={rows.filter((r) => r.bad).length} tone={rows.some((r) => r.bad) ? 'warn' : 'ok'} sub="of 3 shown" />
        <Stat label="Concurrency" value={['highest', 'high', 'medium', 'lowest'][lv]} tone={lv < 2 ? 'ok' : 'warn'} />
      </>}
      note="Stronger isolation = fewer surprises but more blocking or aborted transactions. Pick the weakest level that keeps your invariants safe."
    />
  );
}

/* 51 · Deadlocks */
const TL = {
  opp: [
    { m: 'Start: both transactions begin.', s: [[], null, 'running', [], null, 'running'] },
    { m: 'T1: LOCK row A ✔', s: [['A'], null, 'running', [], null, 'running'] },
    { m: 'T2: LOCK row B ✔', s: [['A'], null, 'running', ['B'], null, 'running'] },
    { m: 'T1: wants B — held by T2, so it waits…', s: [['A'], 'B', 'waiting', ['B'], null, 'running'] },
    { m: 'T2: wants A — held by T1, so it waits… 🔁 CYCLE: T1 → T2 → T1', s: [['A'], 'B', 'waiting', ['B'], 'A', 'waiting'], dead: true },
  ],
  detect: [
    { m: 'DB deadlock detector finds the cycle → aborts T2 (victim), releasing B.', s: [['A'], 'B', 'waiting', [], null, 'aborted'] },
    { m: 'T1: LOCK B ✔ and COMMIT. Locks released.', s: [[], null, 'committed', [], null, 'aborted'] },
    { m: 'T2 retries from the start and succeeds. (Your code must retry!)', s: [[], null, 'committed', [], null, 'committed'] },
  ],
  same: [
    { m: 'Start: both transactions begin.', s: [[], null, 'running', [], null, 'running'] },
    { m: 'T1: LOCK row A ✔ (lower id first)', s: [['A'], null, 'running', [], null, 'running'] },
    { m: 'T2: wants A (lower id first) — waits for T1. No cycle possible.', s: [['A'], null, 'running', [], 'A', 'waiting'] },
    { m: 'T1: LOCK row B ✔', s: [['A', 'B'], null, 'running', [], 'A', 'waiting'] },
    { m: 'T1: COMMIT — releases A and B.', s: [[], null, 'committed', [], 'A', 'running'] },
    { m: 'T2: LOCK A ✔, LOCK B ✔, COMMIT.', s: [[], null, 'committed', [], null, 'committed'] },
  ],
};
export function DeadlockDemo() {
  const [order, setOrder] = useState('opp');
  const [detector, setDetector] = useState(false);
  const [step, setStep] = useState(0);
  const steps = order === 'same' ? TL.same : detector ? [...TL.opp, ...TL.detect] : TL.opp;
  const cur = steps[Math.min(step, steps.length - 1)];
  const [h1, w1, st1, h2, w2, st2] = cur.s;
  const deadlocked = order === 'opp' && !detector && step >= TL.opp.length - 1;
  const card = (name, holds, wait, st) => (
    <div className={`pb-card slim ${st === 'aborted' ? 'danger' : ''}`}><b>{name} <span className={`pb-badge ${st === 'committed' ? 'ok' : st === 'aborted' ? 'bad' : st === 'waiting' ? 'warn' : ''}`}>{st}</span></b>
      <div className="pb-kv"><span>holds</span><b>{holds.length ? holds.map((r) => `🔒${r}`).join(' ') : '—'}</b><span>waiting for</span><b>{wait ? `⏳ ${wait}` : '—'}</b></div></div>
  );
  return (
    <Demo
      stage={<>
        <div className="pb-two">{card('T1', h1, w1, st1)}{card('T2', h2, w2, st2)}</div>
        <p className="pb-note" style={{ color: deadlocked ? '#ff8a93' : undefined }}>{cur.m}{deadlocked && ' ☠️ Both wait forever — requests hang until something intervenes.'}</p>
        <div className="pb-row"><Btn tone="primary" onClick={() => setStep((s) => Math.min(s + 1, steps.length - 1))} disabled={step >= steps.length - 1}>Next step ▶</Btn><Btn small onClick={() => setStep(0)}>↺ Restart</Btn></div>
      </>}
      controls={<>
        <Seg label="Lock order" value={order} onChange={(v) => { setOrder(v); setStep(0); }} options={[{ v: 'opp', l: 'T1: A→B, T2: B→A' }, { v: 'same', l: 'Both: A→B' }]} />
        <Check label="Deadlock detector / lock timeout" checked={detector} onChange={(v) => { setDetector(v); setStep(0); }} disabled={order === 'same'} hint="Aborts a victim to break the cycle." />
      </>}
      stats={<>
        <Stat label="Step" value={`${Math.min(step, steps.length - 1) + 1}/${steps.length}`} />
        <Stat label="State" value={deadlocked ? 'DEADLOCK' : st1 === 'committed' && st2 === 'committed' ? 'done' : 'running'} tone={deadlocked ? 'bad' : 'ok'} />
      </>}
      note="Deadlock needs a cycle. Always lock rows in one global order and the cycle can never form; keep a detector and retry logic as the safety net."
    />
  );
}

/* 52 · Race conditions */
export function RaceDemo() {
  const [clients, setClients] = useState(10);
  const [lat, setLat] = useState(30);
  const [atomic, setAtomic] = useState(false);
  const [res, setRes] = useState(null);
  const run = () => {
    const TOTAL = 1000; const per = Math.ceil(TOTAL / clients); const ev = []; let op = 0;
    for (let c = 0; c < clients && op < TOTAL; c += 1) {
      let t = Math.random() * lat;
      for (let i = 0; i < per && op < TOTAL; i += 1) {
        ev.push({ t, k: 'r', op }); ev.push({ t: t + lat, k: 'w', op });
        t += lat + 0.001 + Math.random() * lat * 0.5; op += 1;
      }
    }
    ev.sort((a, b) => a.t - b.t || (a.k === 'w' ? -1 : 1));
    let counter = 0; const seen = {};
    ev.forEach((e) => { if (e.k === 'r') seen[e.op] = counter; else counter = atomic ? counter + 1 : seen[e.op] + 1; });
    setRes({ final: counter, lost: TOTAL - counter });
  };
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">{clients} clients each “like” a post. Expected final count: <b>1000</b>. Each like = {atomic ? <code>UPDATE … SET likes = likes + 1</code> : <>read <code>likes</code>, add 1 in code, write it back</>}.</p>
        <div className="pb-flow"><span>read likes</span><i>→</i><span>+1 (in app)</span><i>→</i><span>write likes</span></div>
        <Btn tone="primary" onClick={run}>Run 1,000 likes</Btn>
        {res && <Meter value={res.final} max={1000} tone={res.lost ? 'bad' : 'ok'} label="Final counter" right={`${res.final} / 1000`} />}
      </>}
      controls={<>
        <Slider label="Concurrent clients" value={clients} min={1} max={50} onChange={setClients} />
        <Slider label="Read→write latency" value={lat} min={1} max={100} onChange={setLat} fmt={(v) => `${v} ms`} />
        <Check label="Atomic increment" checked={atomic} onChange={setAtomic} hint="One indivisible operation in the database." />
      </>}
      stats={<>
        <Stat label="Final value" value={res ? res.final : '—'} />
        <Stat label="Lost updates" value={res ? res.lost : '—'} tone={res ? (res.lost ? 'bad' : 'ok') : ''} />
      </>}
      note="No error is ever raised — updates silently disappear. More concurrency or a wider read→write gap means more overlap. Make the operation atomic, or let the database arbitrate."
    />
  );
}

/* 53 · Optimistic vs pessimistic locking */
export function LockingDemo() {
  const [mode, setMode] = useState('opt');
  const [p, setP] = useState(30);
  const [res, setRes] = useState(null);
  const run = () => {
    const N = 500; const c = p / 100; let lost = 0; let retries = 0; let failed = 0; let time = 0;
    for (let i = 0; i < N; i += 1) {
      const conflict = Math.random() < c;
      if (mode === 'none') { if (conflict) lost += 1; time += 50; }
      else if (mode === 'opt') { let r = 0; let hit = conflict; while (hit && r < 8) { r += 1; hit = Math.random() < c; } if (hit) failed += 1; retries += r; time += 50 * (1 + r); }
      else { time += 55 + (conflict ? 60 + Math.random() * 120 : 0); }
    }
    setRes({ lost, retries, failed, avg: Math.round(time / N) });
  };
  const text = { none: 'No concurrency control: last write wins.', opt: 'UPDATE … WHERE version = ? — conflicts are detected and retried.', pess: 'SELECT … FOR UPDATE — others queue behind the lock.' }[mode];
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">500 updates hit the same kind of row. <b>{p}%</b> of the time another writer overlaps. {text}</p>
        <Btn tone="primary" onClick={run}>Run 500 updates</Btn>
        {res && <>
          <Meter value={res.avg} max={400} label="Average time per update" right={`${res.avg} ms`} />
          <p className="pb-dim small">Teaching model: 50 ms of work; pessimistic adds a lock + wait cost; optimistic repeats the work after each conflict.</p>
        </>}
      </>}
      controls={<>
        <Seg label="Strategy" value={mode} onChange={(v) => { setMode(v); setRes(null); }} options={[{ v: 'none', l: 'None' }, { v: 'opt', l: 'Optimistic' }, { v: 'pess', l: 'Pessimistic' }]} />
        <Slider label="Contention" value={p} min={0} max={90} onChange={(v) => { setP(v); setRes(null); }} fmt={(v) => `${v}%`} hint="Chance another writer overlaps." />
      </>}
      stats={<>
        <Stat label="Lost updates" value={res ? res.lost : '—'} tone={res ? (res.lost ? 'bad' : 'ok') : ''} />
        <Stat label="Retries" value={res ? res.retries : '—'} tone={res && res.retries > 200 ? 'warn' : ''} sub="wasted work" />
        <Stat label="Gave up" value={res ? res.failed : '—'} tone={res && res.failed ? 'bad' : ''} />
        <Stat label="Avg time" value={res ? `${res.avg} ms` : '—'} />
      </>}
      note="Low contention: optimistic is cheaper (no locks). High contention: retries pile up and pessimistic (or an atomic update) wins. Always check how many rows your UPDATE affected."
    />
  );
}

/* 54 · Distributed locking */
export function DistLockDemo() {
  const [ttl, setTtl] = useState(5);
  const [pause, setPause] = useState(9);
  const [fence, setFence] = useState(false);
  const [ran, setRan] = useState(false);
  const expired = pause > ttl;
  const corrupt = expired && !fence;
  const lines = [{ id: 1, text: 't=0s  Client A acquires the lock (fencing token 1).', tone: 'ok' }, { id: 2, text: `t=0s  A hits a ${pause}s GC pause / network stall…`, tone: 'warn' }];
  if (expired) {
    lines.push({ id: 3, text: `t=${ttl}s  Lease expires. Client B acquires the lock (token 2) and writes. ✔`, tone: 'ok' });
    lines.push({ id: 4, text: `t=${pause}s  A wakes up — it still believes it holds the lock — and writes with token 1.`, tone: 'warn' });
    lines.push(fence ? { id: 5, text: 'Storage rejects token 1 < 2 ✔ — stale writer fenced off.', tone: 'ok' } : { id: 5, text: '💥 Storage accepts it. A overwrote B’s work: both “held” the lock.', tone: 'bad' });
  } else lines.push({ id: 3, text: `t=${pause}s  A finishes within its lease and writes safely.`, tone: 'ok' });
  const W = 15;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Lock lease (TTL) vs how long Client A freezes. The timeline shows who writes.</p>
        <div style={{ position: 'relative', height: 54 }}>
          <div style={{ position: 'absolute', top: 6, left: 0, height: 14, width: `${(ttl / W) * 100}%`, background: 'rgba(76,201,240,.45)', borderRadius: 6 }} title="lock lease" />
          <div style={{ position: 'absolute', top: 28, left: 0, height: 14, width: `${(pause / W) * 100}%`, background: expired ? 'rgba(255,59,78,.55)' : 'rgba(46,204,113,.55)', borderRadius: 6 }} title="A paused" />
          <small style={{ position: 'absolute', top: 0, right: 0 }} className="pb-dim">0 → {W}s</small>
        </div>
        <p className="pb-legend-line"><i style={{ background: 'rgba(76,201,240,.7)' }} /> lock lease &nbsp; <i style={{ background: expired ? 'rgba(255,59,78,.7)' : 'rgba(46,204,113,.7)' }} /> A paused</p>
        <Btn tone="primary" onClick={() => setRan(true)}>▶ Play timeline</Btn>
        {ran && <Log items={lines} max={6} />}
      </>}
      controls={<>
        <Slider label="Lock TTL (lease)" value={ttl} min={1} max={10} onChange={(v) => { setTtl(v); setRan(false); }} fmt={(v) => `${v} s`} />
        <Slider label="Client A pause" value={pause} min={0} max={15} onChange={(v) => { setPause(v); setRan(false); }} fmt={(v) => `${v} s`} />
        <Check label="Fencing tokens" checked={fence} onChange={(v) => { setFence(v); setRan(false); }} hint="Storage rejects writes with an old token." />
      </>}
      stats={<>
        <Stat label="Lease expired" value={expired ? 'yes' : 'no'} tone={expired ? 'warn' : 'ok'} />
        <Stat label="Two “holders”" value={expired ? 'yes' : 'no'} tone={expired ? 'warn' : 'ok'} />
        <Stat label="Data corrupted" value={corrupt ? 'YES' : 'no'} tone={corrupt ? 'bad' : 'ok'} />
      </>}
      note="A longer TTL only makes the failure rarer. The fix that actually guarantees safety is the fencing token checked by the resource itself."
    />
  );
}

/* 55 · Eventual consistency */
const ITEMS = ['milk', 'eggs', 'bread', 'apples', 'rice'];
export function EventualDemo() {
  const fresh = () => ({ phone: { items: [], ts: 0 }, laptop: { items: [], ts: 0 }, clock: 0, added: [], synced: false });
  const [mode, setMode] = useState('lww');
  const [s, setS] = useState(fresh);
  const add = (who) => setS((st) => {
    const item = ITEMS[st.added.length % ITEMS.length];
    const clock = st.clock + 1;
    return { ...st, clock, [who]: { items: [...st[who].items, item], ts: clock }, added: [...st.added, item], synced: false };
  });
  const sync = () => setS((st) => {
    let items;
    if (mode === 'lww') items = (st.phone.ts >= st.laptop.ts ? st.phone : st.laptop).items;
    else items = [...new Set([...st.phone.items, ...st.laptop.items])];
    return { ...st, phone: { ...st.phone, items }, laptop: { ...st.laptop, items }, synced: true };
  });
  const same = JSON.stringify(s.phone.items) === JSON.stringify(s.laptop.items);
  const lost = s.synced ? s.added.filter((x) => !s.phone.items.includes(x)).length : 0;
  const cart = (name, items) => <div className="pb-card slim"><b>{name}</b><div className="pb-stages">{items.length ? items.map((i, k) => <span key={k} className="lit">{i}</span>) : <span className="off">empty</span>}</div></div>;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Two replicas of one shopping cart, temporarily unable to talk. Add items on each, then sync.</p>
        <div className="pb-two">{cart('📱 Phone replica', s.phone.items)}{cart('💻 Laptop replica', s.laptop.items)}</div>
        <div className="pb-row"><Btn onClick={() => add('phone')}>➕ Add item on phone</Btn><Btn onClick={() => add('laptop')}>➕ Add item on laptop</Btn><Btn tone="primary" onClick={sync}>🔄 Sync replicas</Btn><Btn small onClick={() => setS(fresh())}>↺ Reset</Btn></div>
      </>}
      controls={<Seg label="Conflict resolution" value={mode} onChange={(v) => { setMode(v); setS(fresh()); }} options={[{ v: 'lww', l: 'Last-write-wins' }, { v: 'crdt', l: 'Merge (CRDT set)' }]} />}
      stats={<>
        <Stat label="Replicas agree" value={same ? 'yes' : 'not yet'} tone={same ? 'ok' : 'warn'} />
        <Stat label="Items lost" value={s.synced ? lost : '—'} tone={s.synced ? (lost ? 'bad' : 'ok') : ''} />
      </>}
      note="Replicas converge either way — but last-write-wins converges by throwing one side’s work away. A mergeable data type (here: set union) keeps everything and still converges."
    />
  );
}

/* 56 · Dead letter queue */
const mkQ = () => Array.from({ length: 14 }, (_, i) => ({ id: i + 1, poison: i === 3 || i === 9, att: 0 }));
export function DlqDemo() {
  const [dlqOn, setDlqOn] = useState(false);
  const [max, setMax] = useState(3);
  const [v, setV] = useState({ q: mkQ(), dlq: [], done: 0, wasted: 0 });
  const S = useRef({ q: mkQ(), dlq: [], done: 0, wasted: 0 });
  const P = useRef({}); P.current = { dlqOn, max };
  const reset = () => { S.current = { q: mkQ(), dlq: [], done: 0, wasted: 0 }; setV({ ...S.current, q: S.current.q.slice() }); };
  useTick(() => {
    const s = S.current; const p = P.current;
    const m = s.q[0];
    if (m) {
      if (!m.poison) { s.q.shift(); s.done += 1; }
      else { m.att += 1; s.wasted += 1; if (p.dlqOn && m.att >= p.max) { s.q.shift(); s.dlq.push(m); } }
    }
    setV({ q: s.q.slice(), dlq: s.dlq.slice(), done: s.done, wasted: s.wasted });
  }, 500);
  const redrive = () => { const s = S.current; s.q.push(...s.dlq.map((m) => ({ ...m, poison: false, att: 0 }))); s.dlq = []; };
  const stuck = v.q.length > 0 && v.q[0].poison && !dlqOn;
  const chip = (m, i) => <span key={m.id} className={i === 0 && m.poison ? 'stop' : m.poison ? 'off' : 'lit'} style={{ minWidth: 38, textAlign: 'center' }}>{m.poison ? '☠️' : '✉️'}{m.id}</span>;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">A consumer processes the head of the queue every 0.5 s. Messages marked ☠️ are <b>poison</b> — they always fail.</p>
        <div className="pb-card slim"><b>Main queue ({v.q.length})</b><div className="pb-stages">{v.q.length ? v.q.map(chip) : <span className="off">empty</span>}</div></div>
        <div className="pb-card slim"><b>Dead letter queue ({v.dlq.length})</b><div className="pb-stages">{v.dlq.length ? v.dlq.map(chip) : <span className="off">empty</span>}</div></div>
        {stuck && <p className="pb-note" style={{ color: '#ff8a93' }}>🚧 Head-of-line blocking: the poison message is retried forever and nothing behind it is processed.</p>}
        <div className="pb-row"><Btn onClick={redrive} disabled={!v.dlq.length}>🔧 Fix the bug &amp; redrive DLQ</Btn><Btn small onClick={reset}>↺ Restart</Btn></div>
      </>}
      controls={<>
        <Check label="Dead letter queue" checked={dlqOn} onChange={setDlqOn} hint="Park a message after N failed attempts." />
        <Slider label="Max attempts" value={max} min={1} max={6} onChange={setMax} disabled={!dlqOn} />
      </>}
      stats={<>
        <Stat label="Processed" value={v.done} tone="ok" />
        <Stat label="Waiting" value={v.q.length} tone={stuck ? 'bad' : ''} />
        <Stat label="In DLQ" value={v.dlq.length} tone={v.dlq.length ? 'warn' : ''} />
        <Stat label="Wasted attempts" value={v.wasted} tone={v.wasted > 6 ? 'bad' : ''} />
      </>}
      note="Without a DLQ one bad message halts the pipeline. With it, healthy traffic keeps flowing and the poison message waits for a human — then gets redriven after the fix."
    />
  );
}

/* 57 · Backpressure */
export function BackpressureDemo() {
  const [mode, setMode] = useState('unbounded');
  const [prod, setProd] = useState(60);
  const [cons, setCons] = useState(40);
  const [view, setView] = useState({ q: 0, dropped: 0, eff: 0, crashed: false, hist: [] });
  const S = useRef({ q: 0, dropped: 0, a: 0, c: 0, crashed: false, hist: [], win: [] });
  const P = useRef({}); P.current = { mode, prod, cons };
  const reset = () => { S.current = { q: 0, dropped: 0, a: 0, c: 0, crashed: false, hist: [], win: [] }; };
  useTick(() => {
    const s = S.current; const p = P.current; const CAP = 100; const LIMIT = 600;
    if (!s.crashed) {
      s.a += p.prod / 10; const want = Math.floor(s.a); s.a -= want;
      let acc = want;
      if (p.mode !== 'unbounded') { acc = Math.min(want, CAP - s.q); if (p.mode === 'drop') s.dropped += want - acc; }
      s.q += acc; s.win.push(acc); if (s.win.length > 10) s.win.shift();
      s.c += p.cons / 10; const take = Math.min(s.q, Math.floor(s.c)); s.c -= Math.floor(s.c); s.q -= take;
      if (s.q > LIMIT) s.crashed = true;
    }
    s.hist.push(s.q); if (s.hist.length > 150) s.hist.shift();
    setView({ q: s.q, dropped: s.dropped, eff: s.win.reduce((x, y) => x + y, 0), crashed: s.crashed, hist: s.hist.slice() });
  }, 100);
  const lat = view.q / Math.max(1, cons);
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Producer wants <b>{prod}/s</b>; the consumer handles <b>{cons}/s</b>. What happens to the buffer between them?</p>
        <LineChart series={[{ label: 'queue', data: view.hist, color: '#ff7a59', area: true }]} yMax={mode === 'unbounded' ? 650 : 130} xMax={150} hlines={mode === 'unbounded' ? [{ y: 600, label: 'out of memory', color: '#ff3b4e' }] : [{ y: 100, label: 'buffer limit', color: '#f5c542' }]} h={140} />
        {view.crashed && <p className="pb-note" style={{ color: '#ff8a93' }}>💥 Out of memory — the process was killed.</p>}
        <Btn small onClick={reset}>↺ Reset</Btn>
      </>}
      controls={<>
        <Seg label="Policy" value={mode} onChange={(v) => { setMode(v); reset(); }} options={[{ v: 'unbounded', l: 'Unbounded' }, { v: 'drop', l: 'Drop when full' }, { v: 'bp', l: 'Backpressure' }]} />
        <Slider label="Producer rate" value={prod} min={10} max={100} onChange={setProd} fmt={(v) => `${v}/s`} />
        <Slider label="Consumer rate" value={cons} min={10} max={100} onChange={setCons} fmt={(v) => `${v}/s`} />
      </>}
      stats={<>
        <Stat label="Queue length" value={Math.round(view.q)} tone={view.q > 300 ? 'bad' : view.q > 90 ? 'warn' : 'ok'} />
        <Stat label="Wait time" value={`${lat.toFixed(1)} s`} tone={lat > 3 ? 'bad' : lat > 1.5 ? 'warn' : 'ok'} />
        <Stat label="Dropped" value={view.dropped} tone={view.dropped ? 'bad' : 'ok'} />
        <Stat label="Producer accepted" value={`${view.eff}/s`} sub={mode === 'bp' ? 'throttled to match' : ''} />
      </>}
      note="Unbounded: latency explodes then memory dies. Drop: stable but lossy. Backpressure: the producer is slowed to the consumer’s pace — nothing lost, nothing explodes (the delay moves upstream)."
    />
  );
}

/* 58 · Two-phase commit */
const P3 = ['Orders DB', 'Payments DB', 'Stock DB'];
const mk = (m, s, locks, tone) => ({ m, s, locks, tone });
const SCEN = {
  yes: [
    mk('Coordinator starts a distributed transaction.', ['idle', 'idle', 'idle'], 0),
    mk('PHASE 1 — Coordinator → all: PREPARE (can you commit?)', ['idle', 'idle', 'idle'], 0),
    mk('Each participant logs the change, takes locks, and votes YES.', ['prepared', 'prepared', 'prepared'], 3),
    mk('PHASE 2 — All voted YES. Coordinator durably logs COMMIT and sends it.', ['prepared', 'prepared', 'prepared'], 3),
    mk('All participants commit and release their locks. ✔ Atomic.', ['committed', 'committed', 'committed'], 0, 'ok'),
  ],
  no: [
    mk('Coordinator starts a distributed transaction.', ['idle', 'idle', 'idle'], 0),
    mk('PHASE 1 — Coordinator → all: PREPARE', ['idle', 'idle', 'idle'], 0),
    mk('Orders YES, Payments YES, but Stock votes NO (out of stock).', ['prepared', 'prepared', 'aborted'], 2),
    mk('PHASE 2 — A vote was NO. Coordinator logs ABORT and tells everyone.', ['prepared', 'prepared', 'aborted'], 2),
    mk('Everyone rolls back and releases locks. ✔ Atomic (nothing happened).', ['aborted', 'aborted', 'aborted'], 0, 'ok'),
  ],
  crash: [
    mk('Coordinator starts a distributed transaction.', ['idle', 'idle', 'idle'], 0),
    mk('PHASE 1 — Coordinator → all: PREPARE', ['idle', 'idle', 'idle'], 0),
    mk('All vote YES and hold locks, promising to commit if told to.', ['prepared', 'prepared', 'prepared'], 3),
    mk('💥 Coordinator crashes before sending its decision.', ['prepared', 'prepared', 'prepared'], 3, 'bad'),
    mk('Participants are IN DOUBT: they can’t commit or abort on their own, so rows stay locked.', ['in doubt', 'in doubt', 'in doubt'], 3, 'bad'),
    mk('⏳ Blocked until the coordinator recovers. Other transactions queue behind the locks.', ['in doubt', 'in doubt', 'in doubt'], 3, 'bad'),
  ],
};
export function TwoPcDemo() {
  const [sc, setSc] = useState('yes');
  const [i, setI] = useState(0);
  const steps = SCEN[sc]; const cur = steps[Math.min(i, steps.length - 1)];
  const cls = { idle: '', prepared: 'lit', committed: 'lit', aborted: 'stop', 'in doubt': 'stop' };
  return (
    <Demo
      stage={<>
        <div className="pb-stages">{P3.map((n, k) => <span key={n} className={cls[cur.s[k]]}>{n}: <b>{cur.s[k]}</b></span>)}</div>
        <p className="pb-note" style={{ color: cur.tone === 'bad' ? '#ff8a93' : cur.tone === 'ok' ? '#5fe39a' : undefined }}>{cur.m}</p>
        <div className="pb-row"><Btn tone="primary" onClick={() => setI((x) => Math.min(x + 1, steps.length - 1))} disabled={i >= steps.length - 1}>Next step ▶</Btn><Btn small onClick={() => setI(0)}>↺ Restart</Btn></div>
      </>}
      controls={<Seg label="Scenario" value={sc} onChange={(v) => { setSc(v); setI(0); }} options={[{ v: 'yes', l: 'All vote yes' }, { v: 'no', l: 'One votes no' }, { v: 'crash', l: 'Coordinator crashes' }]} />}
      stats={<>
        <Stat label="Locks held" value={cur.locks} tone={cur.locks ? 'warn' : 'ok'} sub="participants holding row locks" />
        <Stat label="Round trips (happy path)" value="4 messages × N" sub="prepare, vote, commit, ack" />
      </>}
      note="2PC gives all-or-nothing across databases, but a coordinator failure between the phases leaves participants blocked. That’s why microservices prefer sagas and the outbox pattern."
    />
  );
}
