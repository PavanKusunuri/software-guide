import { useRef, useState } from 'react';
import { Demo, Slider, Seg, Check, Btn, Stat, Meter, Log, useTick, rng, fmtMs } from '../ui.jsx';
import { useSteps, StepBar, Script, KV } from './xkit.jsx';

/* =====================================================================
   41 · Race conditions — flash sale with 20 items in stock
   ===================================================================== */
function wave(stock, B, mode, r) {
  if (mode !== 'naive') {
    let sold = 0; let rej = 0; let s = stock;
    for (let i = 0; i < B; i++) { if (s > 0) { s -= 1; sold += 1; } else rej += 1; }
    return { stock: s, sold, rej, lost: 0 };
  }
  const ev = [];
  for (let i = 0; i < B; i++) { const t = r() * 6; ev.push({ t, k: 'r', i }); ev.push({ t: t + 0.5 + r() * 3, k: 'w', i }); }
  ev.sort((a, b) => a.t - b.t);
  const seen = {}; let s = stock; let sold = 0; let rej = 0;
  ev.forEach((e) => {
    if (e.k === 'r') seen[e.i] = s;
    else if (seen[e.i] > 0) { s = seen[e.i] - 1; sold += 1; } else rej += 1;
  });
  return { stock: s, sold, rej, lost: sold - (stock - s) };
}

export function RaceDemo() {
  const START = 20;
  const [mode, setMode] = useState('naive');
  const [B, setB] = useState(6);
  const [on, setOn] = useState(false);
  const [v, setV] = useState({ stock: START, sold: 0, wave: 0, lost: 0, log: [] });
  const S = useRef({ stock: START, sold: 0, wave: 0, lost: 0, log: [], r: rng(7) });
  const P = useRef({}); P.current = { mode, B };
  const reset = () => { S.current = { stock: START, sold: 0, wave: 0, lost: 0, log: [], r: rng(Math.floor(Math.random() * 999)) }; setV({ stock: START, sold: 0, wave: 0, lost: 0, log: [] }); setOn(false); };
  useTick(() => {
    const s = S.current; const p = P.current;
    if (s.stock <= 0 || s.wave >= 40) { setOn(false); return; }
    const w = wave(s.stock, p.B, p.mode, s.r);
    s.wave += 1; s.sold += w.sold; s.lost += w.lost; s.stock = w.stock;
    s.log = [{ id: s.wave, tone: w.lost ? 'bad' : '', text: `wave ${s.wave}: ${p.B} buyers → ${w.sold} orders confirmed, stock now ${w.stock}${w.lost ? ` (⚠ ${w.lost} decrements lost)` : ''}` }, ...s.log].slice(0, 6);
    setV({ stock: s.stock, sold: s.sold, wave: s.wave, lost: s.lost, log: s.log });
  }, 600, on);
  const over = Math.max(0, v.sold - START);
  const sql = { naive: 'SELECT stock …;  -- app checks > 0\nUPDATE items SET stock = <read value> − 1;', atomic: 'UPDATE items SET stock = stock − 1\n WHERE id = 1 AND stock > 0;  -- 1 atomic statement', lock: 'BEGIN;\nSELECT stock FROM items WHERE id=1 FOR UPDATE;\nUPDATE items SET stock = stock − 1; COMMIT;' }[mode];
  return (
    <Demo
      stage={
        <>
          <p className="pb-hintline">A flash sale has <b>{START} items</b>. Every wave, <b>{B} buyers</b> hit “Buy” at nearly the same moment.</p>
          <div className="pb-slots big">{Array.from({ length: START }, (_, i) => <i key={i} className={i < v.stock ? 'busy' : ''} />)}</div>
          <pre className="x-mono">{sql}</pre>
          <Log items={v.log} />
        </>
      }
      controls={
        <>
          <Seg label="How is stock updated?" value={mode} onChange={(m) => { setMode(m); reset(); }} options={[{ v: 'naive', l: 'Read, then write' }, { v: 'atomic', l: 'Atomic UPDATE' }, { v: 'lock', l: 'Row lock' }]} />
          <Slider label="Concurrent buyers per wave" value={B} min={1} max={20} onChange={setB} />
          <div className="pb-col"><Btn tone="primary" onClick={() => setOn(true)} disabled={on || v.stock <= 0}>▶ Start sale</Btn><Btn onClick={reset}>↺ Reset</Btn></div>
        </>
      }
      stats={<>
        <Stat label="Orders confirmed" value={v.sold} tone={over ? 'bad' : 'ok'} sub={`only ${START} exist`} />
        <Stat label="Oversold" value={over} tone={over ? 'bad' : 'ok'} sub="customers promised stock we lack" />
        <Stat label="Lost updates" value={v.lost} tone={v.lost ? 'bad' : 'ok'} />
      </>}
      note="With read-then-write, two buyers both read “5 left”, both write “4” — two sales, one decrement. Make the check-and-change a single atomic step (a conditional UPDATE, or a row lock) and the race disappears — more buyers only means more rejections, never oversells."
    />
  );
}

/* =====================================================================
   42 · Deadlocks
   ===================================================================== */
function deadlockScript(order, detect, timeout) {
  const ev = []; const L = { A: '-', B: '-' };
  const add = (lane, text, tone) => ev.push({ lane, text, tone, a: L.A, b: L.B });
  L.A = 'T1'; add(0, 'LOCK row A ✓', 'ok');
  if (order === 'same') {
    add(1, 'LOCK row A … waits for T1', 'warn');
    L.B = 'T1'; add(0, 'LOCK row B ✓', 'ok');
    L.A = '-'; L.B = '-'; add(0, 'COMMIT — releases A, B', 'ok');
    L.A = 'T2'; add(1, 'LOCK row A ✓ (got it)', 'ok');
    L.B = 'T2'; add(1, 'LOCK row B ✓', 'ok');
    L.A = '-'; L.B = '-'; add(1, 'COMMIT', 'ok');
    return { ev, stall: 0, dead: false };
  }
  L.B = 'T2'; add(1, 'LOCK row B ✓', 'ok');
  add(0, 'LOCK row B … waits for T2', 'warn');
  add(1, 'LOCK row A … waits for T1', 'bad');
  if (detect) {
    add(1, '⚡ DB finds the cycle, aborts T2 (victim)', 'bad');
    L.B = 'T1'; L.A = 'T1'; add(0, 'LOCK row B ✓ (T2 gave up)', 'ok');
    L.A = '-'; L.B = '-'; add(0, 'COMMIT', 'ok');
    add(1, 'app retries T2 → succeeds', 'ok');
    return { ev, stall: 0.1, dead: true };
  }
  add(0, '🧊 …both frozen, nobody can proceed…', 'bad');
  add(1, `⏱ lock wait timeout after ${timeout}s → T2 fails`, 'bad');
  L.B = 'T1'; L.A = 'T1'; add(0, 'LOCK row B ✓', 'ok');
  L.A = '-'; L.B = '-'; add(0, 'COMMIT', 'ok');
  return { ev, stall: timeout, dead: true };
}

export function DeadlockDemo() {
  const [order, setOrder] = useState('opposite');
  const [detect, setDetect] = useState(true);
  const [timeout, setTimeoutS] = useState(8);
  const { ev, stall, dead } = deadlockScript(order, detect, timeout);
  const s = useSteps(ev.length, 1000);
  const cur = ev[s.i - 1];
  const own = (o) => (o === '-' ? 'free' : o);
  return (
    <Demo
      stage={
        <>
          <p className="pb-hintline">T1 transfers A→B. T2 transfers {order === 'opposite' ? <b>B→A</b> : 'A→B'}. Each must lock both rows.</p>
          <Script lanes={['Transaction 1', 'Transaction 2']} events={ev} i={s.i} />
          <div className="x-row3">
            <div className="x-box"><b>Lock on row A</b>{own(cur ? cur.a : '-')}</div>
            <div className="x-box"><b>Lock on row B</b>{own(cur ? cur.b : '-')}</div>
            <div className={`x-box ${s.i >= ev.length ? (dead ? 'warn' : 'ok') : ''}`}><b>Status</b>{s.i < ev.length ? (s.on ? 'running…' : 'ready') : dead ? 'recovered after deadlock' : 'finished cleanly'}</div>
          </div>
        </>
      }
      controls={
        <>
          <Seg label="Lock order" value={order} onChange={(o) => { setOrder(o); s.reset(); }} options={[{ v: 'opposite', l: 'T2 locks B then A' }, { v: 'same', l: 'Same order (A,B)' }]} />
          <Check label="Deadlock detection" checked={detect} onChange={(c) => { setDetect(c); s.reset(); }} hint="Real databases spot wait-for cycles." />
          <Slider label="Lock wait timeout" value={timeout} min={2} max={30} onChange={(v2) => { setTimeoutS(v2); s.reset(); }} fmt={(v2) => `${v2} s`} disabled={detect || order === 'same'} />
          <StepBar s={s} len={ev.length} />
        </>
      }
      stats={<>
        <Stat label="Deadlock?" value={dead ? 'yes' : 'no'} tone={dead ? 'bad' : 'ok'} />
        <Stat label="Frozen for" value={dead ? fmtMs(stall * 1000) : '0 ms'} tone={stall > 1 ? 'bad' : 'ok'} sub="all work on those rows" />
      </>}
      note="A deadlock is a cycle: T1 waits for T2 who waits for T1. The cure isn’t faster hardware — it’s a global rule (always lock rows in the same order), plus detection or timeouts and a retry as the safety net."
    />
  );
}

/* =====================================================================
   43 · Transactions & ACID — transfer $ from A to B
   ===================================================================== */
function acidScript({ txn, crash, wal, amount, check }) {
  const ev = []; const A0 = 500; const B0 = 100; let a = A0; let b = B0;
  const add = (lane, text, tone) => ev.push({ lane, text, tone, a, b });
  add(0, txn ? 'BEGIN' : '(no transaction: each statement autocommits)');
  if (txn) add(1, 'transaction opened');
  add(0, `UPDATE A: −$${amount}`);
  if (check && a - amount < 0) { add(1, 'CHECK (balance ≥ 0) violated ✗ — statement rejected', 'bad'); add(1, 'nothing changed → state stays consistent', 'ok'); return ev; }
  a -= amount; add(1, `A: $${a + amount} → $${a}`, a < 0 ? 'bad' : '');
  const recover = (committedLater) => {
    if (txn && !committedLater) { a = A0; b = B0; add(1, 'recovery: undo uncommitted work → rolled back', 'ok'); }
    else if (!committedLater) add(1, 'recovery: no undo possible — half-finished transfer stays', 'bad');
  };
  if (crash === 'debit') { add(1, '💥 CRASH', 'bad'); recover(false); return ev; }
  add(0, `UPDATE B: +$${amount}`); b += amount; add(1, `B: $${b - amount} → $${b}`);
  if (crash === 'precommit') { add(1, '💥 CRASH before COMMIT', 'bad'); recover(false); return ev; }
  add(0, txn ? 'COMMIT' : '(already autocommitted)');
  add(1, wal ? 'commit record fsynced to the write-ahead log' : 'ack sent — data only in memory, not on disk', wal ? 'ok' : 'warn');
  if (crash === 'postcommit') {
    add(1, '💥 POWER LOSS', 'bad');
    if (wal) add(1, 'recovery: replay WAL → committed data restored', 'ok');
    else { a = A0; b = B0; add(1, 'recovery: memory gone — the “saved” transfer vanished', 'bad'); }
  }
  return ev;
}

export function AcidDemo() {
  const [txn, setTxn] = useState(true);
  const [wal, setWal] = useState(true);
  const [check, setCheck] = useState(true);
  const [crash, setCrash] = useState('debit');
  const [amount, setAmount] = useState(200);
  const ev = acidScript({ txn, crash, wal, amount, check });
  const s = useSteps(ev.length, 900);
  const cur = s.i ? ev[s.i - 1] : { a: 500, b: 100 };
  const total = cur.a + cur.b;
  const done = s.i >= ev.length;
  return (
    <Demo
      stage={
        <>
          <Script lanes={['Application', 'Database']} events={ev} i={s.i} />
          <div className="x-row3">
            <div className={`x-box ${cur.a < 0 ? 'bad' : ''}`}><b>Account A</b>${cur.a}</div>
            <div className="x-box"><b>Account B</b>${cur.b}</div>
            <div className={`x-box ${total === 600 ? 'ok' : 'bad'}`}><b>Total money</b>${total} {total === 600 ? '✓' : '✗ should be 600'}</div>
          </div>
          {done && <p className={`pb-verdict ${total === 600 && cur.a >= 0 ? 'ok' : 'bad'}`}>{total === 600 && cur.a >= 0 ? '✅ Invariant intact: money neither created nor destroyed.' : '❌ Data corrupted — the system lost or invented money.'}</p>}
        </>
      }
      controls={
        <>
          <Check label="Wrap in a transaction (Atomicity)" checked={txn} onChange={(c) => { setTxn(c); s.reset(); }} />
          <Check label="CHECK balance ≥ 0 (Consistency)" checked={check} onChange={(c) => { setCheck(c); s.reset(); }} />
          <Check label="Write-ahead log + fsync (Durability)" checked={wal} onChange={(c) => { setWal(c); s.reset(); }} />
          <Seg label="Inject failure" value={crash} onChange={(c) => { setCrash(c); s.reset(); }} options={[{ v: 'none', l: 'None' }, { v: 'debit', l: 'After debit' }, { v: 'precommit', l: 'Pre-commit' }, { v: 'postcommit', l: 'After commit' }]} />
          <Slider label="Transfer amount" value={amount} min={50} max={700} step={50} onChange={(a) => { setAmount(a); s.reset(); }} fmt={(v) => `$${v}`} hint="A starts with $500." />
          <StepBar s={s} len={ev.length} label="▶ Transfer" />
        </>
      }
      note="ACID: Atomic (all-or-nothing), Consistent (rules like balance ≥ 0 always hold), Isolated (concurrent transactions don’t interfere — next lesson), Durable (once committed, it survives a crash). Turn each switch off and pick a crash to see exactly what it was protecting."
    />
  );
}

/* =====================================================================
   44 · Isolation levels
   ===================================================================== */
const LEVELS = [{ v: 0, l: 'Read Uncommitted' }, { v: 1, l: 'Read Committed' }, { v: 2, l: 'Repeatable Read' }, { v: 3, l: 'Serializable' }];
const ANOM = ['Dirty read', 'Non-repeatable read', 'Phantom read', 'Write skew'];
const ALLOWED = [[1, 1, 1, 1], [0, 1, 1, 1], [0, 0, 0, 1], [0, 0, 0, 0]];

function isoScript(sc, lv) {
  const E = (lane, text, tone) => ({ lane, text, tone });
  if (sc === 'dirty') {
    const r = lv === 0 ? 50 : 100;
    return { ev: [E(1, 'BEGIN; UPDATE acct SET bal=50  (was 100)'), E(0, `BEGIN; SELECT bal → ${r}`, r === 50 ? 'bad' : 'ok'), E(1, 'ROLLBACK (bal back to 100)', 'warn'), E(0, 'SELECT bal → 100', r === 50 ? 'bad' : 'ok')], bad: lv === 0, why: 'T1 acted on 50 — a value that never officially existed.' };
  }
  if (sc === 'nonrep') {
    const r = lv <= 1 ? 50 : 100;
    return { ev: [E(0, 'BEGIN; SELECT bal → 100'), E(1, 'UPDATE bal=50; COMMIT'), E(0, `SELECT bal → ${r}`, r === 50 ? 'bad' : 'ok')], bad: lv <= 1, why: 'Same query, same transaction, two different answers.' };
  }
  if (sc === 'phantom') {
    const r = lv <= 1 ? 4 : 3;
    return { ev: [E(0, "BEGIN; SELECT COUNT(*) WHERE dept='eng' → 3"), E(1, "INSERT eng employee; COMMIT"), E(0, `SELECT COUNT(*) WHERE dept='eng' → ${r}`, r === 4 ? 'bad' : 'ok')], bad: lv <= 1, why: 'A new row “appeared” mid-transaction. (Postgres/MySQL snapshots stop this at Repeatable Read; the SQL standard doesn’t require it.)' };
  }
  const ser = lv === 3;
  return {
    ev: [E(0, 'BEGIN; on_call count → 2 (safe to leave)'), E(1, 'BEGIN; on_call count → 2 (safe to leave)'), E(0, 'UPDATE alice: off call; COMMIT', 'ok'), E(1, ser ? 'UPDATE bob … COMMIT → ❌ serialization failure, retry' : 'UPDATE bob: off call; COMMIT', ser ? 'warn' : 'bad'), ser ? E(1, 'retry sees 1 on call → refuses to leave', 'ok') : E(1, '⚠ 0 doctors on call!', 'bad')],
    bad: !ser, why: 'Each transaction was valid alone; together they broke the rule. Only Serializable (or explicit locking) catches it.',
  };
}

export function IsolationDemo() {
  const [sc, setSc] = useState('nonrep');
  const [lv, setLv] = useState(1);
  const { ev, bad, why } = isoScript(sc, lv);
  const s = useSteps(ev.length, 1000);
  const ai = { dirty: 0, nonrep: 1, phantom: 2, skew: 3 }[sc];
  return (
    <Demo
      stage={
        <>
          <Script lanes={['Transaction 1 (reader)', 'Transaction 2 (writer)']} events={ev} i={s.i} />
          {s.i >= ev.length && <p className={`pb-verdict ${bad ? 'bad' : 'ok'}`}>{bad ? `❌ Anomaly allowed: ${ANOM[ai]}. ${why}` : `✅ ${LEVELS[lv].l} prevents the ${ANOM[ai].toLowerCase()}.`}</p>}
          <table className="x-matrix"><thead><tr><th>Level</th>{ANOM.map((a) => <th key={a}>{a}</th>)}</tr></thead>
            <tbody>{LEVELS.map((L) => <tr key={L.v} className={L.v === lv ? 'cur' : ''}><td>{L.l}</td>{ALLOWED[L.v].map((x, k) => <td key={k} className={x ? 'y' : 'n'}>{x ? 'possible' : 'prevented'}</td>)}</tr>)}</tbody></table>
        </>
      }
      controls={
        <>
          <Seg label="Anomaly to provoke" value={sc} onChange={(v) => { setSc(v); s.reset(); }} options={[{ v: 'dirty', l: 'Dirty' }, { v: 'nonrep', l: 'Non-repeat' }, { v: 'phantom', l: 'Phantom' }, { v: 'skew', l: 'Write skew' }]} />
          <Seg label="Isolation level" value={lv} onChange={(v) => { setLv(v); s.reset(); }} options={LEVELS.map((L) => ({ v: L.v, l: ['RU', 'RC', 'RR', 'SER'][L.v], t: L.l }))} />
          <StepBar s={s} len={ev.length} />
        </>
      }
      note="Higher isolation = fewer surprises but more locking, aborts and retries. Most databases default to Read Committed (Postgres, Oracle, SQL Server) or Repeatable Read (MySQL InnoDB). Pick the weakest level that keeps your invariants safe."
    />
  );
}

/* =====================================================================
   45 · Optimistic vs pessimistic locking
   ===================================================================== */
export function LockingDemo() {
  const [mode, setMode] = useState('opt');
  const [rate, setRate] = useState(12);
  const [hot, setHot] = useState(40);
  const [work, setWork] = useState(5);
  const blank = () => ({ jobs: [], lock: {}, q: {}, ver: {}, now: 0, done: 0, conflicts: 0, lat: [], acc: 0, failed: 0, attempts: 0, hist: [], r: rng(3) });
  const S = useRef(blank());
  const [v, setV] = useState({ done: 0, conflicts: 0, lat: 0, failed: 0, att: 0, active: 0, waiting: 0, hist: [] });
  const P = useRef({}); P.current = { mode, rate, hot, work };
  const reset = () => { S.current = blank(); };
  useTick(() => {
    const s = S.current; const p = P.current; s.now += 1;
    s.acc += p.rate / 10;
    let doneNow = 0;
    while (s.acc >= 1) {
      s.acc -= 1;
      const row = s.r() * 100 < p.hot ? 0 : 1 + Math.floor(s.r() * 50);
      const j = { row, born: s.now, rem: p.work, tries: 1, v: s.ver[row] || 0 };
      if (p.mode === 'pess') { if (!s.lock[row]) { s.lock[row] = j; s.jobs.push(j); } else (s.q[row] = s.q[row] || []).push(j); s.attempts += 1; } else { s.jobs.push(j); s.attempts += 1; }
    }
    s.jobs.forEach((j) => { j.rem -= 1; });
    const still = [];
    s.jobs.forEach((j) => {
      if (j.rem > 0) { still.push(j); return; }
      if (p.mode === 'opt') {
        if ((s.ver[j.row] || 0) !== j.v) {
          s.conflicts += 1;
          if (j.tries >= 6) { s.failed += 1; return; }
          j.tries += 1; j.v = s.ver[j.row] || 0; j.rem = p.work; s.attempts += 1; still.push(j); return;
        }
        s.ver[j.row] = (s.ver[j.row] || 0) + 1;
      } else { delete s.lock[j.row]; const nx = (s.q[j.row] || []).shift(); if (nx) { s.lock[j.row] = nx; still.push(nx); } }
      s.done += 1; doneNow += 1; s.lat.push((s.now - j.born) * 100); if (s.lat.length > 60) s.lat.shift();
    });
    s.jobs = still;
    s.hist.push(doneNow); if (s.hist.length > 40) s.hist.shift();
    const waiting = Object.values(s.q).reduce((x, a) => x + a.length, 0);
    setV({ done: s.done, conflicts: s.conflicts, lat: s.lat.length ? s.lat.reduce((x, y) => x + y, 0) / s.lat.length : 0, failed: s.failed, att: s.done ? s.attempts / s.done : 0, active: s.jobs.length, waiting, hist: s.hist.slice() });
  }, 100);
  const peak = Math.max(1, ...v.hist);
  return (
    <Demo
      stage={
        <>
          <p className="pb-hintline">{mode === 'opt' ? <>Everyone <b>works freely</b>; at save time a <code>version</code> check rejects writers whose row changed underneath them — they redo the work.</> : <>The first writer <b>locks the row</b>; everyone else queues behind it. No wasted work, but waiting.</>}</p>
          <div className="x-row3">
            <div className="x-box"><b>{mode === 'opt' ? 'In flight' : 'Holding locks'}</b>{v.active}</div>
            <div className={`x-box ${v.waiting > 20 ? 'bad' : v.waiting ? 'warn' : ''}`}><b>Queued on a lock</b>{v.waiting}</div>
            <div className={`x-box ${v.conflicts > v.done ? 'bad' : v.conflicts ? 'warn' : ''}`}><b>Version conflicts</b>{v.conflicts}</div>
          </div>
          <div className="pb-ctl-head"><span>Completed updates per 100 ms</span><b>{v.hist.length ? v.hist[v.hist.length - 1] : 0}</b></div>
          <div className="pb-strip tall">{v.hist.map((h, i) => <i key={i} style={{ height: `${Math.max(6, (h / peak) * 100)}%`, background: '#4cc9f0' }} />)}</div>
        </>
      }
      controls={
        <>
          <Seg label="Strategy" value={mode} onChange={(m) => { setMode(m); reset(); }} options={[{ v: 'opt', l: 'Optimistic (version)' }, { v: 'pess', l: 'Pessimistic (lock)' }]} />
          <Slider label="Requests per second" value={rate} min={2} max={40} onChange={setRate} />
          <Slider label="Contention (hit the same hot row)" value={hot} min={0} max={100} step={5} onChange={setHot} fmt={(x) => `${x}%`} hint="0% = everyone edits different rows." />
          <Slider label="Work between read & write" value={work} min={1} max={12} onChange={setWork} fmt={(x) => `${x * 100} ms`} />
          <Btn onClick={reset}>↺ Reset stats</Btn>
        </>
      }
      stats={<>
        <Stat label="Completed" value={v.done} />
        <Stat label="Avg latency" value={fmtMs(v.lat)} tone={v.lat > 1500 ? 'bad' : v.lat > 600 ? 'warn' : 'ok'} />
        <Stat label="Attempts / success" value={v.att.toFixed(2)} tone={v.att > 2 ? 'bad' : v.att > 1.3 ? 'warn' : 'ok'} sub="wasted work" />
        <Stat label="Gave up (6 tries)" value={v.failed} tone={v.failed ? 'bad' : 'ok'} />
      </>}
      note="Low contention → optimistic wins: no lock overhead and almost no conflicts. Crank contention up → optimistic burns CPU on retries and starves, while pessimistic simply queues fairly. Rule of thumb: optimistic for rarely-clashing edits, pessimistic for hot rows like inventory counters."
    />
  );
}
