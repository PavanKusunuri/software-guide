import { useMemo, useState } from 'react';
import { Demo, Slider, Seg, Check, Stat } from '../ui.jsx';
import SeqPlayer from '../seq.jsx';
import { WalDemo, MvccDemo, NPlusOneDemo, PubSubDemo, EventualDemo } from './more9.jsx';
import { IsolationDemo, AcidDemo, DeadlockDemo } from './more8.jsx';
import { EventSourcingDemo } from './more5.jsx';
import { OutboxDemo } from './more4.jsx';
import { CapDemo } from './more1.jsx';
import { TraceDemo } from './more2.jsx';

/* Animated sequence on top, the original interactive simulation kept underneath. */
function Anim({ actors, frames, initial, hint, controls, stats, note, orig, origTitle }) {
  return (
    <Demo
      stage={<SeqPlayer actors={actors} frames={frames} initial={initial} hint={hint} />}
      controls={controls}
      stats={stats}
      note={note}
      extra={orig ? (
        <div className="pb-sub">
          <h4 className="pb-h4">{origTitle || 'Now try it yourself'}</h4>
          {orig}
        </div>
      ) : null}
    />
  );
}

/* ===================== 94 · Write-ahead logging ===================== */
const WAL_ACTORS = [{ id: 'app', name: 'Client', icon: '🧑‍💻' }, { id: 'mem', name: 'Memory', icon: '🧠' }, { id: 'log', name: 'WAL (disk)', icon: '📜' }, { id: 'pg', name: 'Data pages', icon: '💽' }];
function walFrames(wal, checkpoint) {
  const f = [];
  const init = { mem: ['(empty)'], log: [wal ? 'empty' : 'disabled'], pg: ['(empty)'] };
  f.push({ from: 'app', to: wal ? 'log' : 'mem', label: wal ? 'append SET a=1 · fsync' : 'SET a = 1', say: wal ? 'Write-ahead: the change is appended to the sequential log and flushed to disk BEFORE anything else happens.' : 'Without a log the write only touches memory, which is fast but volatile.', state: { ...init, ...(wal ? { log: ['SET a=1  (durable)'] } : {}) } });
  if (wal) { f.push({ from: 'log', to: 'app', label: 'fsync ok', tone: 'ok', flag: { log: 'ok' } }); f.push({ from: 'app', to: 'mem', label: 'apply SET a = 1', state: { mem: ['a = 1 (dirty page)'] } }); } else f.push({ from: 'mem', to: 'mem', label: 'a = 1 (dirty page)', state: { mem: ['a = 1 (dirty page)'] } });
  f.push({ from: 'mem', to: 'app', label: 'ACK: committed', tone: 'ok', say: 'The client is told the write succeeded. The data page on disk has NOT been updated yet; flushing pages is lazy.' });
  if (checkpoint) {
    f.push({ from: 'mem', to: 'pg', label: 'checkpoint: flush dirty pages', tone: 'ok', state: { pg: ['a = 1'] }, say: 'A checkpoint writes dirty pages to their home location on disk.' });
    if (wal) f.push({ from: 'log', to: 'log', label: 'truncate log before checkpoint', tone: 'ok', state: { log: ['empty (recovery stays short)'] } });
  }
  f.push({ label: '💥 power failure — memory is wiped', tone: 'bad', flag: { mem: 'bad' }, state: { mem: ['(gone)'] }, say: 'Everything in RAM disappears, including the acknowledged write.' });
  f.push({ label: '🔌 restart: crash recovery', tone: 'warn' });
  if (checkpoint) {
    f.push({ from: 'pg', to: 'mem', label: 'load pages', tone: 'ok', state: { mem: ['a = 1 ✓'] }, flag: { mem: 'ok' }, say: 'The page was already checkpointed, so it is simply reloaded. Nothing to replay.' });
  } else if (wal) {
    f.push({ from: 'log', to: 'mem', label: 'replay SET a=1', tone: 'ok', state: { mem: ['a = 1 ✓ (rebuilt from log)'] }, flag: { mem: 'ok', log: 'ok' }, say: 'The database replays the log records that were not yet in the data pages. The acknowledged write survives.' });
  } else {
    f.push({ from: 'pg', to: 'mem', label: 'load pages', tone: 'warn', state: { mem: ['a missing ✗'] }, flag: { mem: 'bad' }, say: 'The data page never got the write and there is no log to replay. The client was told “committed” but the data is lost.' });
  }
  return f;
}
export function WalAnimated() {
  const [wal, setWal] = useState(true);
  const [cp, setCp] = useState(false);
  const frames = useMemo(() => walFrames(wal, cp), [wal, cp]);
  return (
    <Anim actors={WAL_ACTORS} frames={frames} hint="Write one value, then crash the server. Press ▶ Play."
      controls={<>
        <Check label="Write-ahead logging" checked={wal} onChange={setWal} hint="Append to the log before acknowledging." />
        <Check label="Checkpoint before the crash" checked={cp} onChange={setCp} hint="Flush pages and truncate the log." />
      </>}
      stats={<>
        <Stat label="Acknowledged write survives" value={wal || cp ? 'yes' : 'NO'} tone={wal || cp ? 'ok' : 'bad'} />
        <Stat label="Disk write pattern" value={wal ? 'sequential append' : 'random pages'} />
      </>}
      note="The log is a cheap sequential append, so the database can acknowledge at once and update the data pages lazily. After a crash the log is replayed to redo what the pages were missing."
      orig={<WalDemo />} origTitle="Now write, checkpoint and crash it yourself" />
  );
}

/* ===================== 95 · MVCC ===================== */
const MV_ACTORS = [{ id: 'r', name: 'Reader', icon: '👁' }, { id: 'd', name: 'Row versions', icon: '🗄️' }, { id: 'w', name: 'Writer', icon: '✍️' }];
function mvccFrames(lock) {
  const f = [];
  if (!lock) {
    f.push({ from: 'r', to: 'd', label: 'BEGIN · snapshot at tx 1', say: 'MVCC: the reader gets a snapshot, a frozen view of the data as of tx 1.', state: { d: ['v1: 100  (xmin 1, live)'] } });
    f.push({ from: 'd', to: 'r', label: 'balance = 100', tone: 'ok', state: { r: ['sees 100'] } });
    f.push({ from: 'w', to: 'd', label: 'UPDATE balance = 90  (tx 2)', say: 'A writer updates the same row while the reader is still open.' });
    f.push({ from: 'd', to: 'd', label: 'write NEW version, keep old', tone: 'ok', state: { d: ['v1: 100  (xmax 2, old)', 'v2: 90  (xmin 2, live)'] }, say: 'Writers never overwrite in place. They add a new row version and stamp the old one as expired.' });
    f.push({ from: 'd', to: 'w', label: 'commit ok — no waiting', tone: 'ok', flag: { w: 'ok' }, say: 'The writer was not blocked by the reader.' });
    f.push({ from: 'r', to: 'd', label: 'read again', say: 'The reader reads the same row a second time.' });
    f.push({ from: 'd', to: 'r', label: '100 (its snapshot)', tone: 'ok', state: { r: ['still sees 100 ✓ repeatable'] }, flag: { r: 'ok' }, say: 'Readers see the newest version committed before their snapshot, so the answer is stable and nobody waited.' });
    f.push({ from: 'r', to: 'd', label: 'COMMIT', say: 'The reader finishes. Nobody needs the old version any more.' });
    f.push({ from: 'd', to: 'd', label: 'VACUUM removes v1', tone: 'ok', state: { d: ['v2: 90  (live)'] }, say: 'Cleanup reclaims dead versions. A long-running reader would pin them and cause table bloat.' });
    return f;
  }
  f.push({ from: 'r', to: 'd', label: 'SELECT … (shared lock)', say: 'Without MVCC a reader takes a lock to keep the row stable.', state: { d: ['balance = 100', '🔒 read-locked'] } });
  f.push({ from: 'd', to: 'r', label: 'balance = 100', tone: 'ok' });
  f.push({ from: 'w', to: 'd', label: 'UPDATE balance = 90' });
  f.push({ from: 'd', to: 'w', label: '… blocked by reader’s lock …', tone: 'warn', flag: { w: 'warn' }, state: { w: ['waiting for the reader'] }, say: 'The writer must wait. With many readers, writes queue up and throughput collapses.' });
  f.push({ from: 'r', to: 'd', label: 'COMMIT (release lock)', state: { d: ['balance = 100'] } });
  f.push({ from: 'd', to: 'w', label: 'lock granted', tone: 'ok', state: { d: ['balance = 90'], w: ['done, after waiting'] }, flag: { w: 'ok' }, say: 'Only now does the write proceed. MVCC removes this reader-blocks-writer problem.' });
  return f;
}
export function MvccAnimated() {
  const [lock, setLock] = useState(false);
  const frames = useMemo(() => mvccFrames(lock), [lock]);
  return (
    <Anim actors={MV_ACTORS} frames={frames} hint="A reader and a writer touch the same row. Press ▶ Play."
      controls={<Check label="Locking instead of MVCC" checked={lock} onChange={setLock} hint="Readers hold locks, so writers wait." />}
      stats={<>
        <Stat label="Writer waits for reader" value={lock ? 'YES' : 'never'} tone={lock ? 'bad' : 'ok'} />
        <Stat label="Reader sees stable data" value="yes" tone="ok" />
        <Stat label="Cost" value={lock ? 'blocking' : 'extra versions + VACUUM'} tone={lock ? 'warn' : ''} />
      </>}
      note="MVCC trades storage (several versions of a row) for concurrency: readers never block writers and writers never block readers."
      orig={<MvccDemo />} origTitle="Now run readers, writers and VACUUM yourself" />
  );
}

/* ===================== 88 · Isolation levels ===================== */
const IS_ACTORS = [{ id: 't1', name: 'Transaction T1', icon: '🅰️' }, { id: 'd', name: 'Database', icon: '🗄️' }, { id: 't2', name: 'Transaction T2', icon: '🅱️' }];
const LV_NAMES = ['Read Uncommitted', 'Read Committed', 'Repeatable Read', 'Serializable'];
function isoFrames(lv, an) {
  const f = [];
  if (an === 'dirty') {
    f.push({ from: 't2', to: 'd', label: 'UPDATE bal 100 → 70 (not committed)', say: `T2 changes a balance but has not committed yet. Level: ${LV_NAMES[lv]}.`, state: { d: ['bal = 70 (uncommitted)', 'committed value: 100'] } });
    f.push({ from: 't1', to: 'd', label: 'SELECT bal' });
    f.push({ from: 'd', to: 't1', label: lv === 0 ? '70  (dirty read!)' : '100  (committed only)', tone: lv === 0 ? 'bad' : 'ok', state: { t1: [lv === 0 ? 'read 70 ✗' : 'read 100 ✓'] }, flag: { t1: lv === 0 ? 'bad' : 'ok' }, say: lv === 0 ? 'T1 read data that was never committed.' : 'T1 only sees committed data.' });
    f.push({ from: 't2', to: 'd', label: 'ROLLBACK', tone: 'warn', state: { d: ['bal = 100'] }, say: lv === 0 ? 'T2 rolls back, so the 70 T1 acted on never existed.' : 'T2 rolls back; T1 was never affected.' });
    return f;
  }
  if (an === 'nonrep') {
    f.push({ from: 't1', to: 'd', label: 'SELECT bal', say: `T1 reads a balance twice in one transaction. Level: ${LV_NAMES[lv]}.`, state: { d: ['bal = 100'] } });
    f.push({ from: 'd', to: 't1', label: '100', state: { t1: ['first read: 100'] } });
    f.push({ from: 't2', to: 'd', label: 'UPDATE bal = 70; COMMIT', state: { d: ['bal = 70'] } });
    f.push({ from: 't1', to: 'd', label: 'SELECT bal (again)' });
    const bad = lv <= 1;
    f.push({ from: 'd', to: 't1', label: bad ? '70  (≠ 100!)' : '100  (snapshot)', tone: bad ? 'bad' : 'ok', state: { t1: [bad ? 'first 100, then 70 ✗' : 'both reads 100 ✓'] }, flag: { t1: bad ? 'bad' : 'ok' }, say: bad ? 'Same row, two answers in one transaction: a non-repeatable read.' : 'T1 keeps reading from its own snapshot, so the answer is repeatable.' });
    return f;
  }
  f.push({ from: 't1', to: 'd', label: 'COUNT(orders > $50)', say: `T1 runs the same range query twice. Level: ${LV_NAMES[lv]}.`, state: { d: ['2 matching orders'] } });
  f.push({ from: 'd', to: 't1', label: '2', state: { t1: ['first count: 2'] } });
  f.push({ from: 't2', to: 'd', label: 'INSERT order $80; COMMIT', state: { d: ['3 matching orders'] } });
  f.push({ from: 't1', to: 'd', label: 'COUNT(orders > $50) (again)' });
  const bad = lv <= 2;
  f.push({ from: 'd', to: 't1', label: bad ? '3  (phantom row!)' : '2  (serializable)', tone: bad ? 'bad' : 'ok', state: { t1: [bad ? 'first 2, then 3 ✗' : 'both counts 2 ✓'] }, flag: { t1: bad ? 'bad' : 'ok' }, say: bad ? 'A new row matching the query appeared mid-transaction: a phantom read (classic definition; some engines prevent it at Repeatable Read).' : 'Serializable behaves as if transactions ran one after another, so no phantoms.' });
  return f;
}
export function IsolationAnimated() {
  const [lv, setLv] = useState(1);
  const [an, setAn] = useState('nonrep');
  const frames = useMemo(() => isoFrames(lv, an), [lv, an]);
  return (
    <Anim actors={IS_ACTORS} frames={frames} hint="Pick an isolation level and an anomaly, then press ▶ Play."
      controls={<>
        <Seg label="Isolation level" value={lv} onChange={setLv} options={LV_NAMES.map((l, v) => ({ v, l }))} />
        <Seg label="Anomaly" value={an} onChange={setAn} options={[{ v: 'dirty', l: 'Dirty read' }, { v: 'nonrep', l: 'Non-repeatable' }, { v: 'phantom', l: 'Phantom' }]} />
      </>}
      stats={<><Stat label="Level" value={LV_NAMES[lv]} /><Stat label="Concurrency" value={['highest', 'high', 'medium', 'lowest'][lv]} tone={lv < 2 ? 'ok' : 'warn'} /></>}
      note="Stronger isolation gives fewer surprises but more blocking or aborted transactions. Choose the weakest level that keeps your invariants safe."
      orig={<IsolationDemo />} origTitle="Compare all three anomalies at once" />
  );
}

/* ===================== 87 · ACID ===================== */
const AC_ACTORS = [{ id: 'app', name: 'App', icon: '🧑‍💻' }, { id: 'db', name: 'Database', icon: '🗄️' }, { id: 'wal', name: 'Disk (WAL)', icon: '📜' }];
function acidFrames(tx, crash) {
  const f = []; const st0 = { db: ['Alice $100', 'Bob $50', 'total $150'] };
  if (tx) f.push({ from: 'app', to: 'db', label: 'BEGIN', say: 'Move $30 from Alice to Bob. Both updates are wrapped in one transaction.', state: st0 });
  else f.push({ label: 'No transaction: each statement commits on its own', tone: 'warn', say: 'Move $30 from Alice to Bob as two separate statements.', state: st0 });
  f.push({ from: 'app', to: 'db', label: 'UPDATE Alice −30', state: { db: ['Alice $70', 'Bob $50', tx ? '(uncommitted)' : 'total $120 ✗ (committed!)'] } });
  if (crash) {
    f.push({ from: 'db', to: 'db', label: '💥 server crashes', tone: 'bad', flag: { db: 'bad' }, say: 'The crash happens after the debit and before the credit.' });
    if (tx) f.push({ from: 'wal', to: 'db', label: 'recovery: undo uncommitted work', tone: 'ok', state: { db: ['Alice $100', 'Bob $50', 'total $150 ✓'] }, flag: { db: 'ok' }, say: 'Atomicity: the half-finished transaction is rolled back. It is all or nothing.' });
    else f.push({ label: '❌ $30 has vanished', tone: 'bad', state: { db: ['Alice $70', 'Bob $50', 'total $120 ✗'] }, say: 'The debit was already committed on its own, so recovery keeps it. Without a transaction the money is lost.' });
    return f;
  }
  f.push({ from: 'app', to: 'db', label: 'UPDATE Bob +30', state: { db: ['Alice $70', 'Bob $80', tx ? '(uncommitted)' : 'total $150'] } });
  f.push({ from: 'db', to: 'db', label: 'CHECK balance ≥ 0 ✓', tone: 'ok', say: 'Consistency: the database verifies its rules before committing.' });
  if (tx) {
    f.push({ from: 'app', to: 'db', label: 'COMMIT' });
    f.push({ from: 'db', to: 'wal', label: 'fsync log (durable)', tone: 'ok', say: 'Durability: the commit is on disk before the client is told.' });
    f.push({ from: 'db', to: 'app', label: 'COMMIT ok', tone: 'ok', state: { db: ['Alice $70', 'Bob $80', 'total $150 ✓'] }, flag: { db: 'ok' }, say: 'Atomic, consistent and durable. (Isolation stops other transactions seeing the half-way state in between.)' });
  }
  return f;
}
export function AcidAnimated() {
  const [tx, setTx] = useState(true);
  const [crash, setCrash] = useState(true);
  const frames = useMemo(() => acidFrames(tx, crash), [tx, crash]);
  return (
    <Anim actors={AC_ACTORS} frames={frames} hint="Transfer $30 from Alice to Bob. Press ▶ Play."
      controls={<>
        <Check label="Wrap in a transaction" checked={tx} onChange={setTx} hint="BEGIN … COMMIT (atomicity)." />
        <Check label="Crash between the two updates" checked={crash} onChange={setCrash} />
      </>}
      stats={<><Stat label="Total money" value={tx || !crash ? '$150 ✓' : '$120 ✗'} tone={tx || !crash ? 'ok' : 'bad'} /><Stat label="Atomic" value={tx ? 'yes' : 'no'} tone={tx ? 'ok' : 'bad'} /></>}
      note="Atomicity, consistency, isolation and durability work together: the transaction groups the writes, constraints guard the rules, the log makes the commit durable."
      orig={<AcidDemo />} origTitle="Now try amounts, failures and constraints" />
  );
}

/* ===================== 89 · Deadlocks ===================== */
const DL_ACTORS = [{ id: 't1', name: 'T1', icon: '🅰️' }, { id: 'a', name: 'Row A', icon: '🔒' }, { id: 'b', name: 'Row B', icon: '🔒' }, { id: 't2', name: 'T2', icon: '🅱️' }];
function deadlockFrames(order, det) {
  const f = [];
  if (order === 'same') {
    f.push({ from: 't1', to: 'a', label: 'LOCK A', tone: 'ok', say: 'Both transactions always lock rows in the same order: A, then B.', state: { a: ['held by T1'], b: ['free'] } });
    f.push({ from: 't2', to: 'a', label: 'LOCK A?', say: 'T2 wants A first as well.' });
    f.push({ from: 'a', to: 't2', label: 'wait for T1', tone: 'warn', flag: { t2: 'warn' }, state: { t2: ['waiting for A'] }, say: 'T2 waits, but it holds nothing T1 needs, so no cycle can form.' });
    f.push({ from: 't1', to: 'b', label: 'LOCK B', tone: 'ok', state: { b: ['held by T1'] } });
    f.push({ from: 't1', to: 't1', label: 'COMMIT — release A and B', tone: 'ok', state: { a: ['free'], b: ['free'] } });
    f.push({ from: 'a', to: 't2', label: 'lock granted', tone: 'ok', flag: { t2: 'ok' }, state: { a: ['held by T2'], t2: ['running'] } });
    f.push({ from: 't2', to: 'b', label: 'LOCK B · COMMIT', tone: 'ok', state: { a: ['free'], b: ['free'], t2: ['done ✓'] }, say: 'Both finish with no deadlock. A global lock order makes the cycle impossible.' });
    return f;
  }
  f.push({ from: 't1', to: 'a', label: 'LOCK A', tone: 'ok', say: 'T1 locks A first, but T2 will lock B first: opposite orders.', state: { a: ['held by T1'], b: ['free'] } });
  f.push({ from: 't2', to: 'b', label: 'LOCK B', tone: 'ok', state: { b: ['held by T2'] } });
  f.push({ from: 't1', to: 'b', label: 'LOCK B?', say: 'T1 now needs B.' });
  f.push({ from: 'b', to: 't1', label: 'held by T2: wait', tone: 'warn', flag: { t1: 'warn' }, state: { t1: ['holds A, waits for B'] } });
  f.push({ from: 't2', to: 'a', label: 'LOCK A?', say: 'T2 needs A, which T1 holds.' });
  f.push({ from: 'a', to: 't2', label: 'held by T1: wait', tone: 'warn', flag: { t2: 'warn' }, state: { t2: ['holds B, waits for A'] } });
  f.push({ label: '🔁 cycle: T1 waits for T2, T2 waits for T1', tone: 'bad', flag: { t1: 'bad', t2: 'bad' }, say: 'Neither can ever proceed: a deadlock.' });
  if (det) {
    f.push({ from: 'a', to: 't2', label: 'detector aborts T2 (victim)', tone: 'warn', state: { t2: ['aborted, locks released'], b: ['free'] }, say: 'The database finds the cycle in its wait-for graph and aborts one transaction.' });
    f.push({ from: 'b', to: 't1', label: 'lock granted', tone: 'ok', flag: { t1: 'ok', t2: '' }, state: { t1: ['COMMIT ✓'], a: ['free'], b: ['free'] } });
    f.push({ from: 't2', to: 'a', label: 'retry from the start → ok', tone: 'ok', state: { t2: ['retried ✓'] }, say: 'Your code must retry the victim. Better still, lock in a consistent order.' });
  } else {
    f.push({ label: '☠ both wait forever (until a timeout fires)', tone: 'bad', say: 'With no detector or lock timeout, requests hang and pile up behind these two rows.' });
  }
  return f;
}
export function DeadlockAnimated() {
  const [order, setOrder] = useState('opp');
  const [det, setDet] = useState(true);
  const frames = useMemo(() => deadlockFrames(order, det), [order, det]);
  return (
    <Anim actors={DL_ACTORS} frames={frames} hint="Two transactions lock two rows. Press ▶ Play."
      controls={<>
        <Seg label="Lock order" value={order} onChange={setOrder} options={[{ v: 'opp', l: 'Opposite' }, { v: 'same', l: 'Same (A→B)' }]} />
        <Check label="Deadlock detector" checked={det && order === 'opp'} onChange={setDet} hint="Aborts a victim to break the cycle." />
      </>}
      stats={<><Stat label="Cycle possible" value={order === 'opp' ? 'yes' : 'never'} tone={order === 'opp' ? 'bad' : 'ok'} /><Stat label="Outcome" value={order === 'same' ? 'both commit' : det ? 'victim retried' : 'hangs'} tone={order === 'opp' && !det ? 'bad' : 'ok'} /></>}
      note="A deadlock needs a cycle of waits. Lock rows in one global order and the cycle cannot form; keep a detector and retry logic as the safety net."
      orig={<DeadlockDemo />} origTitle="Step through it yourself" />
  );
}

/* ===================== 59 · Event sourcing ===================== */
const ES_ACTORS = [{ id: 'app', name: 'App', icon: '🧑‍💻' }, { id: 'log', name: 'Event log', icon: '📚' }, { id: 'proj', name: 'Balance view', icon: '🧮' }];
function esFrames(sc) {
  const f = [];
  const ev = ['Deposited 100', 'Withdrew 30', 'Deposited 50'];
  f.push({ from: 'app', to: 'log', label: `append: ${ev[0]}`, say: 'Event sourcing stores every change as an immutable event, not just the latest value.', state: { log: [`#1 ${ev[0]}`], proj: ['balance = 0'] } });
  f.push({ from: 'log', to: 'proj', label: 'apply #1', state: { proj: ['balance = 100'] } });
  f.push({ from: 'app', to: 'log', label: `append: ${ev[1]}`, state: { log: [`#1 ${ev[0]}`, `#2 ${ev[1]}`] } });
  f.push({ from: 'log', to: 'proj', label: 'apply #2', state: { proj: ['balance = 70'] } });
  f.push({ from: 'app', to: 'log', label: `append: ${ev[2]}`, state: { log: [`#1 ${ev[0]}`, `#2 ${ev[1]}`, `#3 ${ev[2]}`] } });
  f.push({ from: 'log', to: 'proj', label: 'apply #3', tone: 'ok', state: { proj: ['balance = 120'] }, say: 'The current balance is just the fold of all events. Events are never edited or deleted.' });
  if (sc === 'rebuild') {
    f.push({ from: 'proj', to: 'proj', label: '💥 view database lost', tone: 'bad', state: { proj: ['(gone)'] }, flag: { proj: 'bad' }, say: 'The read model is only a cache of the log, so losing it is not data loss.' });
    f.push({ from: 'log', to: 'proj', label: 'replay #1 … #3', tone: 'ok', state: { proj: ['balance = 120 ✓ rebuilt'] }, flag: { proj: 'ok' }, say: 'Replaying the events from the start rebuilds the exact same state, and you can build entirely new views the same way.' });
  } else if (sc === 'travel') {
    f.push({ from: 'log', to: 'proj', label: 'replay #1 … #2 only', tone: 'warn', state: { proj: ['balance at event #2 = 70'] }, say: 'Time travel: stop the replay early to see the state at any past moment. A plain UPDATE would have overwritten that history.' });
  }
  return f;
}
export function EventSourcingAnimated() {
  const [sc, setSc] = useState('rebuild');
  const frames = useMemo(() => esFrames(sc), [sc]);
  return (
    <Anim actors={ES_ACTORS} frames={frames} hint="Three events are recorded, then you choose what to do with the log."
      controls={<Seg label="After the events…" value={sc} onChange={setSc} options={[{ v: 'rebuild', l: 'Lose the view' }, { v: 'travel', l: 'Time travel' }, { v: 'none', l: 'Just append' }]} />}
      stats={<><Stat label="Events stored" value="3" /><Stat label="History kept" value="100%" tone="ok" /></>}
      note="State = the replay of an append-only log. You gain a full audit trail, rebuildable views and time travel, and you pay in storage and in having to version your events."
      orig={<EventSourcingDemo />} origTitle="Now work with the event log yourself" />
  );
}

/* ===================== 49 · Transactional outbox ===================== */
const OB_ACTORS = [{ id: 'app', name: 'Order service', icon: '🧑‍💻' }, { id: 'db', name: 'Database', icon: '🗄️' }, { id: 'rl', name: 'Relay / CDC', icon: '📡' }, { id: 'br', name: 'Broker', icon: '📣' }];
function outboxFrames(ob, relayCrash) {
  const f = [];
  if (!ob) {
    f.push({ from: 'app', to: 'db', label: 'INSERT order #9', say: 'Dual write: save the order, then separately publish an event. Two systems, no shared transaction.', state: { db: ['order #9 ✓'], br: ['(no event)'] } });
    f.push({ from: 'db', to: 'app', label: 'COMMIT ok', tone: 'ok' });
    f.push({ from: 'app', to: 'app', label: '💥 crash before publish', tone: 'bad', flag: { app: 'bad' } });
    f.push({ from: 'app', to: 'br', label: 'publish OrderPlaced', lost: true, tone: 'bad' });
    f.push({ label: '⚠ order saved, event lost forever', tone: 'bad', flag: { br: 'bad' }, state: { br: ['OrderPlaced MISSING ✗'] }, say: 'Payments and shipping never hear about order #9. The two writes cannot be made atomic without help.' });
    return f;
  }
  f.push({ from: 'app', to: 'db', label: 'INSERT order + INSERT outbox row (ONE tx)', say: 'The event is written to an outbox table in the SAME transaction as the order, so they commit or fail together.', state: { db: ['order #9 ✓', 'outbox: OrderPlaced (unsent)'], br: ['(no event)'] } });
  f.push({ from: 'db', to: 'app', label: 'COMMIT ok', tone: 'ok', flag: { db: 'ok' } });
  f.push({ from: 'app', to: 'app', label: '💥 crash (harmless now)', tone: 'warn', say: 'Even if the service dies here, the event is safely stored in the database.' });
  f.push({ from: 'rl', to: 'db', label: 'poll outbox (or tail log)', dashed: true });
  f.push({ from: 'db', to: 'rl', label: 'OrderPlaced (unsent)' });
  f.push({ from: 'rl', to: 'br', label: 'publish OrderPlaced', tone: 'ok', state: { br: ['OrderPlaced ✓'] }, flag: { br: 'ok' } });
  if (relayCrash) {
    f.push({ from: 'rl', to: 'rl', label: '💥 relay crashes before marking sent', tone: 'bad', say: 'The event was published but the outbox row is still “unsent”.' });
    f.push({ from: 'rl', to: 'br', label: 'publish OrderPlaced (again)', tone: 'warn', state: { br: ['OrderPlaced ×2 (duplicate)'] }, say: 'After restart the relay publishes it again: at-least-once. Consumers must dedupe by event id (idempotency).' });
  }
  f.push({ from: 'rl', to: 'db', label: 'mark outbox row sent', tone: 'ok', state: { db: ['order #9 ✓', 'outbox: sent ✓'] }, say: relayCrash ? 'Duplicates are possible but loss is not, and an idempotent consumer makes the result effectively exactly-once.' : 'The event is guaranteed to be published eventually, with no lost events.' });
  return f;
}
export function OutboxAnimated() {
  const [ob, setOb] = useState(true);
  const [rc, setRc] = useState(false);
  const frames = useMemo(() => outboxFrames(ob, rc && ob), [ob, rc]);
  return (
    <Anim actors={OB_ACTORS} frames={frames} hint="Save an order and publish an event. Press ▶ Play."
      controls={<>
        <Check label="Transactional outbox" checked={ob} onChange={setOb} hint="Event row committed with the data." />
        <Check label="Relay crashes before marking sent" checked={rc && ob} onChange={setRc} hint="Shows the duplicate it can cause." />
      </>}
      stats={<><Stat label="Event lost" value={ob ? 'never' : 'YES'} tone={ob ? 'ok' : 'bad'} /><Stat label="Duplicates" value={ob && rc ? 'possible' : 'no'} tone={ob && rc ? 'warn' : 'ok'} /></>}
      note="The outbox turns a dual write into one local transaction plus a reliable relay. It trades lost events for possible duplicates, which idempotent consumers absorb."
      orig={<OutboxDemo />} origTitle="Now process 200 orders with random crashes" />
  );
}

/* ===================== 96 · N+1 queries ===================== */
const NP_ACTORS = [{ id: 'app', name: 'App / ORM', icon: '🧑‍💻' }, { id: 'db', name: 'Database', icon: '🗄️' }];
function npFrames(mode, n) {
  const f = [];
  const authors = Array.from({ length: n }, (_, i) => i + 1);
  if (mode === 'join') {
    f.push({ from: 'app', to: 'db', label: 'SELECT posts JOIN authors LIMIT ' + n, say: 'One query returns the posts together with their authors.' });
    f.push({ from: 'db', to: 'app', label: `${n} rows (posts + authors)`, tone: 'ok', state: { app: ['1 query'] }, flag: { app: 'ok' }, say: 'A single round trip, whatever the number of posts.' });
    return f;
  }
  f.push({ from: 'app', to: 'db', label: `SELECT * FROM posts LIMIT ${n}`, say: `Show ${n} posts, each with its author’s name.`, state: { app: ['1 query'] } });
  f.push({ from: 'db', to: 'app', label: `${n} posts` });
  if (mode === 'batch') {
    f.push({ from: 'app', to: 'db', label: `SELECT * FROM authors WHERE id IN (${authors.join(',')})`, tone: 'ok', say: 'Eager loading: collect the author ids and fetch them all in ONE extra query.', state: { app: ['2 queries'] } });
    f.push({ from: 'db', to: 'app', label: `${n} authors`, tone: 'ok', flag: { app: 'ok' }, say: 'Two queries in total, regardless of how many posts.' });
    return f;
  }
  authors.forEach((a, i) => {
    f.push({ from: 'app', to: 'db', label: `SELECT * FROM authors WHERE id = ${a}`, tone: 'warn', state: { app: [`${i + 2} queries`] }, say: i === 0 ? 'Lazy loading: the code touches post.author inside a loop, so the ORM runs one query PER post.' : undefined });
    f.push({ from: 'db', to: 'app', label: `author ${a}` });
  });
  f.push({ label: `⚠ ${n + 1} queries for one page (1 + N)`, tone: 'bad', flag: { app: 'bad' }, say: `Each query is fast, but ${n + 1} round trips add up and the count grows with the data. With 100 posts it would be 101 queries.` });
  return f;
}
export function NPlusOneAnimated() {
  const [mode, setMode] = useState('n1');
  const [n, setN] = useState(4);
  const frames = useMemo(() => npFrames(mode, n), [mode, n]);
  const q = mode === 'join' ? 1 : mode === 'batch' ? 2 : n + 1;
  return (
    <Anim actors={NP_ACTORS} frames={frames} hint="Render a list of posts with their authors. Press ▶ Play."
      controls={<>
        <Seg label="Loading strategy" value={mode} onChange={setMode} options={[{ v: 'n1', l: 'Lazy (N+1)' }, { v: 'batch', l: 'Batch IN' }, { v: 'join', l: 'JOIN' }]} />
        <Slider label="Posts on the page" value={n} min={2} max={7} onChange={setN} />
      </>}
      stats={<><Stat label="Queries" value={q} tone={q > 3 ? 'bad' : 'ok'} /><Stat label="At 100 posts" value={mode === 'n1' ? '101' : mode === 'batch' ? '2' : '1'} tone={mode === 'n1' ? 'bad' : 'ok'} /></>}
      note="N+1 hides inside loops and ORMs. Fix it with a join, a batched IN query or a dataloader, and count queries per request in tests."
      orig={<NPlusOneDemo />} origTitle="Now scale it up and compare latency" />
  );
}

/* ===================== 97 · Publish / subscribe ===================== */
const PS_FAN = [{ id: 'p', name: 'Publisher', icon: '🛒' }, { id: 't', name: 'Topic', icon: '📣' }, { id: 'e', name: 'Email', icon: '📧' }, { id: 'a', name: 'Analytics', icon: '📈' }];
const PS_Q = [{ id: 'p', name: 'Publisher', icon: '🛒' }, { id: 't', name: 'Queue', icon: '📬' }, { id: 'e', name: 'Worker 1', icon: '⚙️' }, { id: 'a', name: 'Worker 2', icon: '⚙️' }];
function psFrames(mode, off) {
  const f = [];
  if (mode === 'queue') {
    f.push({ from: 'p', to: 't', label: 'enqueue job 1', say: 'A work queue: each message is handled by exactly one of the competing workers.' });
    f.push({ from: 't', to: 'e', label: 'job 1', tone: 'ok', state: { e: ['processing job 1'] } });
    f.push({ from: 'p', to: 't', label: 'enqueue job 2' });
    f.push({ from: 't', to: 'a', label: 'job 2', tone: 'ok', state: { a: ['processing job 2'] }, say: 'The jobs are split between the workers to share the load. Nobody gets both.' });
    return f;
  }
  f.push({ from: 'p', to: 't', label: 'publish OrderPlaced', say: 'Pub/sub: the publisher announces an event without knowing who is listening.' });
  f.push({ from: 't', to: 'e', label: 'OrderPlaced', tone: 'ok', state: { e: ['got OrderPlaced ✓'] } });
  if (off) {
    f.push({ from: 't', to: 'a', label: 'OrderPlaced', lost: true, tone: 'warn', flag: { a: 'warn' }, state: { a: ['offline'] }, say: 'Analytics is offline. A durable subscription keeps its own copy waiting instead of dropping it.' });
    f.push({ label: '🔌 Analytics comes back online', tone: 'ok' });
    f.push({ from: 't', to: 'a', label: 'redeliver OrderPlaced', tone: 'ok', flag: { a: 'ok' }, state: { a: ['got OrderPlaced ✓ (late)'] }, say: 'Each subscriber has its own position, so a slow or offline consumer catches up without affecting the others.' });
  } else {
    f.push({ from: 't', to: 'a', label: 'OrderPlaced', tone: 'ok', flag: { a: 'ok' }, state: { a: ['got OrderPlaced ✓'] }, say: 'Every subscriber gets its own copy. Add a new one without touching the publisher.' });
  }
  return f;
}
export function PubSubAnimated() {
  const [mode, setMode] = useState('fan');
  const [off, setOff] = useState(false);
  const frames = useMemo(() => psFrames(mode, off && mode === 'fan'), [mode, off]);
  return (
    <Anim actors={mode === 'fan' ? PS_FAN : PS_Q} frames={frames} hint="Publish events and watch who receives them. Press ▶ Play."
      controls={<>
        <Seg label="Delivery model" value={mode} onChange={setMode} options={[{ v: 'fan', l: 'Pub/Sub fan-out' }, { v: 'queue', l: 'Work queue' }]} />
        <Check label="Analytics is offline at first" checked={off && mode === 'fan'} onChange={setOff} hint="Only in fan-out mode." />
      </>}
      stats={<><Stat label="Copies per event" value={mode === 'fan' ? 'one per subscriber' : 'exactly one'} /><Stat label="Publisher changes to add a consumer" value="0" tone="ok" /></>}
      note="Fan-out gives every subscriber its own copy; a work queue splits messages among competing workers. Real systems combine both (consumer groups)."
      orig={<PubSubDemo />} origTitle="Now publish, add subscribers and take them offline" />
  );
}

/* ===================== 92 · Eventual consistency ===================== */
const EC_ACTORS = [{ id: 'ph', name: 'Phone replica', icon: '📱' }, { id: 'lp', name: 'Laptop replica', icon: '💻' }];
function ecFrames(mode) {
  const f = [];
  f.push({ label: '📴 the two replicas cannot talk to each other', tone: 'warn', say: 'A shared shopping list lives on two devices. They are temporarily disconnected, and both stay available for writes.', state: { ph: ['list: (empty)'], lp: ['list: (empty)'] } });
  f.push({ from: 'ph', to: 'ph', label: 'add “milk”', tone: 'ok', state: { ph: ['list: milk'] }, say: 'The phone accepts the write immediately.' });
  f.push({ from: 'lp', to: 'lp', label: 'add “eggs”', tone: 'ok', state: { lp: ['list: eggs'] }, say: 'The laptop accepts a different write at the same time. The replicas now disagree (that is allowed for a while).' });
  f.push({ label: '📶 connectivity returns — replicas sync', tone: 'ok' });
  f.push({ from: 'ph', to: 'lp', label: 'send state {milk}' });
  f.push({ from: 'lp', to: 'ph', label: 'send state {eggs}' });
  if (mode === 'lww') {
    f.push({ from: 'lp', to: 'lp', label: 'last write wins → keep newest', tone: 'bad', state: { ph: ['list: eggs'], lp: ['list: eggs'] }, flag: { ph: 'bad', lp: 'bad' }, say: 'Both replicas converge, but “milk” was silently thrown away. Last-write-wins loses concurrent updates.' });
  } else {
    f.push({ from: 'lp', to: 'lp', label: 'merge = union (CRDT set)', tone: 'ok', state: { ph: ['list: milk, eggs'], lp: ['list: milk, eggs'] }, flag: { ph: 'ok', lp: 'ok' }, say: 'A merge that is commutative and idempotent always converges, and keeps both updates.' });
  }
  return f;
}
export function EventualAnimated() {
  const [mode, setMode] = useState('lww');
  const frames = useMemo(() => ecFrames(mode), [mode]);
  return (
    <Anim actors={EC_ACTORS} frames={frames} hint="Edit a list on two disconnected devices, then sync. Press ▶ Play."
      controls={<Seg label="Conflict rule" value={mode} onChange={setMode} options={[{ v: 'lww', l: 'Last write wins' }, { v: 'crdt', l: 'Merge (CRDT set)' }]} />}
      stats={<><Stat label="Replicas converge" value="yes" tone="ok" /><Stat label="Update lost" value={mode === 'lww' ? 'YES' : 'no'} tone={mode === 'lww' ? 'bad' : 'ok'} /></>}
      note="Eventual consistency guarantees convergence, not that no data is lost. The conflict rule decides: last-write-wins is simple but lossy, CRDTs merge without loss."
      orig={<EventualDemo />} origTitle="Now try it with your own edits" />
  );
}

/* ===================== 23 · CAP theorem ===================== */
const CP_ACTORS = [{ id: 'c', name: 'Client', icon: '🧑' }, { id: 'a', name: 'Node A', icon: '🖥️' }, { id: 'b', name: 'Node B', icon: '🖥️' }];
function capFrames(mode) {
  const f = [];
  f.push({ label: '✂ network partition: A and B cannot reach each other', tone: 'bad', say: 'Partitions happen. Now you must choose between consistency and availability.', state: { a: ['x = 1'], b: ['x = 1'] } });
  f.push({ from: 'c', to: 'a', label: 'write x = 2' });
  f.push({ from: 'a', to: 'b', label: 'replicate x = 2', lost: true, tone: 'bad' });
  if (mode === 'cp') {
    f.push({ from: 'a', to: 'c', label: 'ERROR: cannot reach quorum', tone: 'warn', flag: { a: 'warn' }, state: { a: ['x = 1 (write refused)'] }, say: 'CP: A refuses the write because it cannot confirm B has it. Data stays consistent, but the system is unavailable for writes.' });
    f.push({ from: 'c', to: 'b', label: 'read x' });
    f.push({ from: 'b', to: 'c', label: 'x = 1', tone: 'ok', flag: { b: 'ok' }, say: 'Every node agrees: x = 1. Correct, but the client’s write failed.' });
    return f;
  }
  f.push({ from: 'a', to: 'c', label: 'OK (accepted locally)', tone: 'ok', state: { a: ['x = 2'] }, say: 'AP: A accepts the write on its own so the system stays available.' });
  f.push({ from: 'c', to: 'b', label: 'read x' });
  f.push({ from: 'b', to: 'c', label: 'x = 1  (stale!)', tone: 'warn', flag: { b: 'warn' }, state: { b: ['x = 1 (stale)'] }, say: 'B has not seen the write, so another client reads a stale value. Available but inconsistent.' });
  f.push({ label: '🩹 partition heals: replicas reconcile', tone: 'ok', state: { a: ['x = 2'], b: ['x = 2 ✓'] }, flag: { a: 'ok', b: 'ok' }, say: 'Once connected again the nodes converge (eventual consistency), using a conflict rule if both took writes.' });
  return f;
}
export function CapAnimated() {
  const [mode, setMode] = useState('cp');
  const frames = useMemo(() => capFrames(mode), [mode]);
  return (
    <Anim actors={CP_ACTORS} frames={frames} hint="A partition cuts the two nodes apart. Choose how the system behaves."
      controls={<Seg label="During the partition, prefer…" value={mode} onChange={setMode} options={[{ v: 'cp', l: 'Consistency (CP)' }, { v: 'ap', l: 'Availability (AP)' }]} />}
      stats={<><Stat label="Writes accepted" value={mode === 'cp' ? 'refused' : 'yes'} tone={mode === 'cp' ? 'warn' : 'ok'} /><Stat label="Reads fresh" value={mode === 'cp' ? 'yes' : 'maybe stale'} tone={mode === 'cp' ? 'ok' : 'warn'} /></>}
      note="You cannot avoid partitions, so the real choice is what to give up while one lasts: refuse requests (CP) or serve possibly stale data (AP). Pick per feature."
      orig={<CapDemo />} origTitle="Now partition a cluster yourself" />
  );
}

/* ===================== 28 · Distributed tracing ===================== */
const TR_ACTORS = [{ id: 'c', name: 'Client', icon: '📱' }, { id: 'g', name: 'Gateway', icon: '🚪' }, { id: 'o', name: 'Orders', icon: '📦' }, { id: 'p', name: 'Payments', icon: '💳' }];
function traceFrames(on) {
  const f = []; const id = on ? '  trace=abc' : '';
  f.push({ from: 'c', to: 'g', label: 'POST /checkout' + id, say: on ? 'The gateway creates a trace id and will pass it along with every call.' : 'A slow checkout. Three services, three separate log files.', state: { g: [on ? 'trace abc started' : 'log: request in'] } });
  f.push({ from: 'g', to: 'o', label: 'create order' + (on ? '  trace=abc span=2' : '') });
  f.push({ from: 'o', to: 'p', label: 'charge card' + (on ? '  trace=abc span=3' : '') });
  f.push({ from: 'p', to: 'p', label: 'slow query: 950 ms', tone: 'bad', state: { p: [on ? 'span 3: 950 ms ⚠' : 'log: charge done'] }, flag: { p: on ? 'bad' : '' } });
  f.push({ from: 'p', to: 'o', label: '200 OK' });
  f.push({ from: 'o', to: 'g', label: '201 Created', state: { o: [on ? 'span 2: 1,100 ms' : 'log: order saved'] } });
  f.push({ from: 'g', to: 'c', label: '201  (1.2 s total)', tone: 'warn', state: { g: [on ? 'span 1: 1,200 ms' : 'log: response 1.2 s'] }, say: 'The customer waited 1.2 seconds. Which service was responsible?' });
  if (on) f.push({ label: '🔎 trace view: gateway 1200 › orders 1100 › payments 950 ms', tone: 'ok', flag: { p: 'bad', g: 'ok', o: 'ok' }, say: 'All spans share one trace id, so you see the whole request as a tree. Payments’ slow query stands out within seconds.' });
  else f.push({ label: '❓ three logs, no shared id — which request is which?', tone: 'bad', say: 'You must match timestamps by hand across services under load. Debugging takes hours instead of seconds.' });
  return f;
}
export function TraceAnimated() {
  const [on, setOn] = useState(true);
  const frames = useMemo(() => traceFrames(on), [on]);
  return (
    <Anim actors={TR_ACTORS} frames={frames} hint="Follow one slow checkout through three services. Press ▶ Play."
      controls={<Check label="Propagate a trace id" checked={on} onChange={setOn} hint="Every call carries the same trace and span ids." />}
      stats={<><Stat label="Find the slow service" value={on ? 'seconds' : 'hours'} tone={on ? 'ok' : 'bad'} /><Stat label="Correlation" value={on ? 'trace id' : 'timestamps'} tone={on ? 'ok' : 'warn'} /></>}
      note="A trace is the tree of timed spans one request created across services. Propagating the id in headers is what makes it possible."
      orig={<TraceDemo />} origTitle="Now inject latency and read the trace yourself" />
  );
}
