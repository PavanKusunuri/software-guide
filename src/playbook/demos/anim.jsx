import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Demo, Slider, Seg, Check, Btn, Stat, Meter } from '../ui.jsx';
import SeqPlayer from '../seq.jsx';
import { LockingDemo as LockingNumbers, SemanticsDemo as SemanticsNumbers } from './more9.jsx';
import { RaceDemo as RaceNumbers } from './more8.jsx';
import { StampedeDemo as StampedeNumbers } from './more4.jsx';

const Sub = ({ title, children }) => (
  <div className="pb-sub">
    <h4 className="pb-h4">{title}</h4>
    {children}
  </div>
);

/* =====================================================================
   51 · Two-phase commit (and saga for contrast)
   ===================================================================== */
const TPC_ACTORS = [{ id: 'c', name: 'Coordinator', icon: '🎛️' }, { id: 'a', name: 'Bank A (debit)', icon: '🏦' }, { id: 'b', name: 'Bank B (credit)', icon: '🏦' }];
function tpcFrames(mode, vote, crash) {
  const yes = vote === 'yes'; const f = [];
  const start = { a: ['balance = 100'], b: ['balance = 20'] };
  if (mode === 'saga') {
    f.push({ from: 'c', to: 'a', label: 'debit $50 (commit now)', say: 'A saga has no global lock. Each step commits locally, one after another.', state: start });
    f.push({ from: 'a', to: 'a', label: 'commit: 100 → 50', tone: 'ok', state: { a: ['balance = 50  (visible to everyone!)'] }, flag: { a: 'warn' }, say: 'A’s money is gone immediately. Anyone reading now sees the in-between state: $50 has left A but not arrived at B.' });
    f.push({ from: 'a', to: 'c', label: 'done', tone: 'ok' });
    f.push({ from: 'c', to: 'b', label: 'credit $50' });
    if (yes) {
      f.push({ from: 'b', to: 'b', label: 'commit: 20 → 70', tone: 'ok', state: { b: ['balance = 70'] }, flag: { a: 'ok', b: 'ok' } });
      f.push({ from: 'b', to: 'c', label: 'done', tone: 'ok', say: 'Both steps succeeded: A = 50, B = 70. Money is consistent and nothing was locked across the two banks.' });
    } else {
      f.push({ from: 'b', to: 'c', label: 'FAILED: account frozen', tone: 'bad', flag: { b: 'bad' }, say: 'Step 2 fails, but step 1 has already committed. We cannot roll it back.' });
      f.push({ from: 'c', to: 'a', label: 'COMPENSATE: refund $50', tone: 'warn', say: 'Instead of a rollback, a compensating action undoes the earlier step.' });
      f.push({ from: 'a', to: 'a', label: 'commit: 50 → 100', tone: 'ok', state: { a: ['balance = 100  (refunded)'] }, flag: { a: 'ok' }, say: 'Consistent again, and nothing was blocked. The price: for a moment the debit was visible. Compensations must be idempotent and designed up front.' });
    }
    return f;
  }
  f.push({ from: 'c', to: 'a', label: 'PREPARE: debit $50', say: 'Phase 1 — voting. The coordinator asks every participant: “can you commit this, if I ask you to?”', state: start });
  f.push({ from: 'c', to: 'b', label: 'PREPARE: credit $50' });
  f.push({ from: 'a', to: 'a', label: 'lock row + write log → ready', tone: 'ok', state: { a: ['balance = 100', '🔒 locked, promised to commit'] }, say: 'A locks the row and durably logs its promise. From now on it may not change its mind.' });
  if (yes) f.push({ from: 'b', to: 'b', label: 'lock row + write log → ready', tone: 'ok', state: { b: ['balance = 20', '🔒 locked, promised to commit'] } });
  else f.push({ from: 'b', to: 'b', label: 'cannot commit (account frozen)', tone: 'bad', state: { b: ['balance = 20', 'refuses'] }, flag: { b: 'bad' } });
  f.push({ from: 'a', to: 'c', label: 'VOTE YES', tone: 'ok' });
  f.push({ from: 'b', to: 'c', label: yes ? 'VOTE YES' : 'VOTE NO', tone: yes ? 'ok' : 'bad', say: yes ? 'Everyone voted yes.' : 'One “no” is enough to abort the whole transaction.' });
  if (crash && yes) {
    f.push({ from: 'c', to: 'c', label: 'decide COMMIT (log it)', tone: 'ok', state: { c: ['decision: COMMIT'] }, say: 'Phase 2 starts: the coordinator writes its decision to durable storage.' });
    f.push({ from: 'c', to: 'c', label: '💥 coordinator crashes', tone: 'bad', flag: { c: 'bad', a: 'warn', b: 'warn' }, state: { c: ['crashed: decision logged, not sent'] }, say: 'The coordinator dies after logging the decision and before telling anyone.' });
    f.push({ label: '🔒 A and B are “in doubt”: locked, cannot commit or abort alone', tone: 'bad', state: { a: ['🔒 IN DOUBT — waiting'], b: ['🔒 IN DOUBT — waiting'] }, say: 'This is 2PC’s big flaw: blocking. Participants promised to commit, so they must hold their row locks until the coordinator returns.' });
    f.push({ label: '⏳ every other transaction touching these rows queues up behind the locks', tone: 'bad', say: 'Availability suffers: the two accounts are frozen for minutes. This is why sagas, or consensus-backed coordinators, are preferred at scale.' });
    f.push({ label: '♻ coordinator restarts and reads its decision log', tone: 'warn', flag: { c: 'warn' }, state: { c: ['recovered: log says COMMIT'] } });
  }
  if (!(crash && yes)) f.push({ from: 'c', to: 'c', label: yes ? 'decide COMMIT (log it)' : 'decide ABORT (log it)', tone: yes ? 'ok' : 'warn', flag: { c: yes ? 'ok' : 'warn' }, state: { c: [yes ? 'decision: COMMIT' : 'decision: ABORT'] }, say: 'Phase 2 — the decision is written durably first, then sent to everyone.' });
  f.push({ from: 'c', to: 'a', label: yes ? 'COMMIT' : 'ABORT' });
  f.push({ from: 'c', to: 'b', label: yes ? 'COMMIT' : 'ABORT' });
  if (yes) {
    f.push({ from: 'a', to: 'a', label: 'apply 100 → 50, unlock', tone: 'ok', state: { a: ['balance = 50'] }, flag: { a: 'ok' } });
    f.push({ from: 'b', to: 'b', label: 'apply 20 → 70, unlock', tone: 'ok', state: { b: ['balance = 70'] }, flag: { b: 'ok' }, say: 'Atomic: both banks end up committed. A reader that queried both between the two commits could still catch only one updated: 2PC gives atomicity, not isolation across databases.' });
  } else {
    f.push({ from: 'a', to: 'a', label: 'undo, unlock', tone: 'ok', state: { a: ['balance = 100 (unchanged)'] }, flag: { a: 'ok' } });
    f.push({ from: 'b', to: 'b', label: 'undo, unlock', tone: 'ok', state: { b: ['balance = 20 (unchanged)'] }, flag: { b: 'ok' }, say: 'Rolled back everywhere: no money moved and no one saw a partial result.' });
  }
  return f;
}
export function TwoPcAnimated() {
  const [mode, setMode] = useState('2pc');
  const [vote, setVote] = useState('yes');
  const [crash, setCrash] = useState(false);
  const frames = useMemo(() => tpcFrames(mode, vote, crash), [mode, vote, crash]);
  const blocked = mode === '2pc' && crash && vote === 'yes';
  return (
    <Demo
      stage={<SeqPlayer actors={TPC_ACTORS} frames={frames} hint="Move $50 from Bank A to Bank B across two databases. Press ▶ Play." />}
      controls={<>
        <Seg label="Protocol" value={mode} onChange={setMode} options={[{ v: '2pc', l: 'Two-phase commit' }, { v: 'saga', l: 'Saga' }]} />
        <Seg label="Bank B can commit?" value={vote} onChange={setVote} options={[{ v: 'yes', l: 'Yes' }, { v: 'no', l: 'No' }]} />
        <Check label="Coordinator crashes after the votes" checked={crash && mode === '2pc'} onChange={setCrash} hint="Only for two-phase commit." />
      </>}
      stats={<>
        <Stat label="Atomic" value={mode === '2pc' ? 'yes' : 'eventually'} tone={mode === '2pc' ? 'ok' : 'warn'} />
        <Stat label="Locks held" value={blocked ? 'indefinitely' : mode === '2pc' ? 'during 2 phases' : 'none'} tone={blocked ? 'bad' : 'ok'} />
        <Stat label="In-between state visible" value={mode === 'saga' ? 'yes' : 'only between the commits'} tone={mode === 'saga' ? 'warn' : 'ok'} />
      </>}
      note="2PC gives all-or-nothing atomicity but blocks if the coordinator fails after the votes. A saga stays available but exposes intermediate states and needs compensating actions."
    />
  );
}

/* =====================================================================
   91 · Optimistic vs pessimistic locking
   ===================================================================== */
const LK_ACTORS = [{ id: 'a', name: 'User A', icon: '🧑' }, { id: 'd', name: 'Database row', icon: '🗄️' }, { id: 'b', name: 'User B', icon: '👩' }];
function lockingFrames(mode) {
  const f = [];
  const s0 = { d: ['price = 10', 'version = 3'] };
  if (mode === 'none') {
    f.push({ from: 'a', to: 'd', label: 'read price', say: 'Two users edit the same product at the same time, with no concurrency control.', state: s0 });
    f.push({ from: 'b', to: 'd', label: 'read price' });
    f.push({ from: 'a', to: 'd', label: 'save price = 12', state: { d: ['price = 12', 'version = 3'] } });
    f.push({ from: 'b', to: 'd', label: 'save price = 15', tone: 'bad', state: { d: ['price = 15', 'A’s edit silently lost'] }, flag: { d: 'bad' }, say: 'Last writer wins and A’s update disappears with no error. This is a lost update.' });
    return f;
  }
  if (mode === 'opt') {
    f.push({ from: 'a', to: 'd', label: 'read (price 10, v3)', say: 'Optimistic: nobody is locked out. Each reader remembers the version it saw.', state: s0 });
    f.push({ from: 'b', to: 'd', label: 'read (price 10, v3)' });
    f.push({ from: 'a', to: 'd', label: 'UPDATE … SET price=12, v=4 WHERE v=3', tone: 'ok', state: { d: ['price = 12', 'version = 4'] }, flag: { d: 'ok' }, say: 'A’s write is guarded by WHERE version = 3. It matches, so it succeeds and the version moves to 4.' });
    f.push({ from: 'b', to: 'd', label: 'UPDATE … SET price=15 WHERE v=3', tone: 'bad', say: 'B tries the same guarded write, but the version is now 4.' });
    f.push({ from: 'd', to: 'b', label: '0 rows updated → conflict!', tone: 'bad', state: { b: ['conflict detected'] }, flag: { b: 'warn' }, say: 'Zero rows matched, so B knows someone else won. Nothing was overwritten.' });
    f.push({ from: 'b', to: 'd', label: 're-read (price 12, v4)', tone: 'warn', say: 'B re-reads the fresh data (or asks the user to merge) and retries.' });
    f.push({ from: 'b', to: 'd', label: 'UPDATE … SET price=15, v=5 WHERE v=4', tone: 'ok', state: { d: ['price = 15', 'version = 5'], b: ['saved after retry'] }, flag: { d: 'ok', b: 'ok' }, say: 'No locks were held, and no update was lost. The cost was one retry for B.' });
    return f;
  }
  f.push({ from: 'a', to: 'd', label: 'SELECT … FOR UPDATE', say: 'Pessimistic: lock the row before working on it.', state: s0 });
  f.push({ from: 'd', to: 'a', label: 'row locked 🔒 (read 10)', tone: 'ok', state: { d: ['price = 10', '🔒 locked by A'] }, flag: { d: 'warn' } });
  f.push({ from: 'b', to: 'd', label: 'SELECT … FOR UPDATE', say: 'B tries to take the same lock.' });
  f.push({ from: 'd', to: 'b', label: '… blocked, waiting …', tone: 'warn', state: { b: ['waiting for A’s lock'] }, flag: { b: 'warn' }, say: 'B must wait until A commits. Nothing can be lost, but B is stalled (and if A goes to lunch, B waits a long time).' });
  f.push({ from: 'a', to: 'd', label: 'UPDATE price=12; COMMIT', tone: 'ok', state: { d: ['price = 12', 'lock released'] } });
  f.push({ from: 'd', to: 'b', label: 'lock granted (read 12)', tone: 'ok', state: { b: ['got the lock'] }, flag: { b: 'ok' } });
  f.push({ from: 'b', to: 'd', label: 'UPDATE price=15; COMMIT', tone: 'ok', state: { d: ['price = 15'] }, flag: { d: 'ok' }, say: 'B saw A’s change before editing. No conflict, no retry. The cost: B queued, and locks reduce concurrency.' });
  return f;
}
export function LockingAnimated() {
  const [mode, setMode] = useState('opt');
  const frames = useMemo(() => lockingFrames(mode), [mode]);
  return (
    <Demo
      stage={<SeqPlayer actors={LK_ACTORS} frames={frames} hint="Two users edit the same product price. Press ▶ Play." />}
      controls={<Seg label="Concurrency control" value={mode} onChange={setMode} options={[{ v: 'none', l: 'None' }, { v: 'opt', l: 'Optimistic' }, { v: 'pess', l: 'Pessimistic' }]} />}
      stats={<>
        <Stat label="Lost update" value={mode === 'none' ? 'YES' : 'no'} tone={mode === 'none' ? 'bad' : 'ok'} />
        <Stat label="Locks held while editing" value={mode === 'pess' ? 'yes' : 'no'} tone={mode === 'pess' ? 'warn' : 'ok'} />
        <Stat label="Conflict handling" value={mode === 'opt' ? 'retry' : mode === 'pess' ? 'wait' : 'none'} />
      </>}
      note="Optimistic: check the version at write time and retry on conflict. Pessimistic: lock first and make others wait. Pick by how often writers collide."
      extra={<Sub title="Now run it 500 times at different contention levels"><LockingNumbers /></Sub>}
    />
  );
}

/* =====================================================================
   90 · Race conditions
   ===================================================================== */
const RC_ACTORS = [{ id: 'a', name: 'Thread A', icon: '🧵' }, { id: 'd', name: 'likes (database)', icon: '🗄️' }, { id: 'b', name: 'Thread B', icon: '🧶' }];
function raceFrames(atomic) {
  const f = [];
  if (!atomic) {
    f.push({ from: 'a', to: 'd', label: 'read likes', say: 'Two people press “like” at the same moment. Each handler reads the counter, adds one in code and writes it back.', state: { d: ['likes = 0'] } });
    f.push({ from: 'd', to: 'a', label: '0', state: { a: ['read 0'] } });
    f.push({ from: 'b', to: 'd', label: 'read likes', say: 'B reads before A has written, so B also sees 0.' });
    f.push({ from: 'd', to: 'b', label: '0', state: { b: ['read 0'] } });
    f.push({ from: 'a', to: 'a', label: '0 + 1 = 1', state: { a: ['computed 1'] } });
    f.push({ from: 'b', to: 'b', label: '0 + 1 = 1', state: { b: ['computed 1'] } });
    f.push({ from: 'a', to: 'd', label: 'write 1', state: { d: ['likes = 1'] } });
    f.push({ from: 'b', to: 'd', label: 'write 1', tone: 'bad', state: { d: ['likes = 1  (should be 2)'] }, flag: { d: 'bad' }, say: 'Two likes were pressed but the counter says 1. No error was raised: a check-then-act race silently loses an update.' });
    return f;
  }
  f.push({ from: 'a', to: 'd', label: 'UPDATE likes = likes + 1', say: 'The fix: make the read-modify-write one indivisible operation inside the database.', state: { d: ['likes = 0'] } });
  f.push({ from: 'b', to: 'd', label: 'UPDATE likes = likes + 1', say: 'B arrives at the same time. The database serialises the two statements internally.' });
  f.push({ from: 'd', to: 'a', label: 'ok → 1', tone: 'ok', state: { d: ['likes = 1'] } });
  f.push({ from: 'd', to: 'b', label: 'ok → 2', tone: 'ok', state: { d: ['likes = 2 ✓'] }, flag: { d: 'ok' }, say: 'Both updates are counted. There is no gap between reading and writing in which another thread can slip in.' });
  return f;
}
export function RaceAnimated() {
  const [atomic, setAtomic] = useState(false);
  const frames = useMemo(() => raceFrames(atomic), [atomic]);
  return (
    <Demo
      stage={<SeqPlayer actors={RC_ACTORS} frames={frames} hint="Two threads increment the same counter. Press ▶ Play." />}
      controls={<Check label="Atomic increment" checked={atomic} onChange={setAtomic} hint="UPDATE … SET likes = likes + 1 instead of read, add in code, write." />}
      stats={<>
        <Stat label="Final value" value={atomic ? '2 ✓' : '1 ✗'} tone={atomic ? 'ok' : 'bad'} sub="two likes pressed" />
        <Stat label="Error raised?" value="never" tone={atomic ? 'ok' : 'warn'} sub="races fail silently" />
      </>}
      note="A race condition is a gap between checking or reading and acting. Close the gap with an atomic operation, a lock or a unique constraint."
      extra={<Sub title="Now run 1,000 likes with many concurrent clients"><RaceNumbers /></Sub>}
    />
  );
}

/* =====================================================================
   46 · Cache stampede
   ===================================================================== */
const ST_ACTORS = [{ id: 'u', name: '1,000 users', icon: '👥' }, { id: 'c', name: 'Cache', icon: '⚡' }, { id: 'd', name: 'Database', icon: '🗄️' }];
function stampedeFrames(mode) {
  const f = [];
  f.push({ label: '⏱ The hot key “home-feed” expires', tone: 'warn', say: 'A very popular key reaches its TTL. For the next few hundred milliseconds there is no cached copy.', state: { c: ['(empty)'], d: ['healthy: capacity ~600 queries'] } });
  if (mode === 'none') {
    f.push({ from: 'u', to: 'c', label: 'GET home-feed  ×1000', say: 'A thousand requests arrive in the same moment.' });
    f.push({ from: 'c', to: 'u', label: 'MISS ×1000', tone: 'warn', flag: { c: 'warn' } });
    f.push({ from: 'u', to: 'd', label: '1,000 identical SELECTs', tone: 'bad', say: 'Every one of them goes to the database to rebuild the same value.', flag: { d: 'bad' }, state: { d: ['1000 concurrent queries'] } });
    f.push({ from: 'd', to: 'd', label: '💥 overloaded: queries time out', tone: 'bad', state: { d: ['DOWN — nothing can rebuild the cache'] }, say: 'The database collapses under the herd, nothing refills the cache, and the stampede continues. This is how one expired key causes a full outage.' });
    return f;
  }
  if (mode === 'single') {
    f.push({ from: 'u', to: 'c', label: 'GET home-feed  ×1000', say: 'The same thousand requests arrive.' });
    f.push({ from: 'c', to: 'c', label: 'first miss takes a lock · 999 wait', tone: 'ok', state: { c: ['rebuilding…', '999 requests waiting'] }, say: 'Single-flight (request coalescing): only the first request is allowed to rebuild. The other 999 wait for its result instead of hitting the database.' });
    f.push({ from: 'c', to: 'd', label: '1 SELECT', tone: 'ok', state: { d: ['1 query'] } });
    f.push({ from: 'd', to: 'c', label: 'fresh value', tone: 'ok', state: { c: ['home-feed = fresh ✓'] }, flag: { c: 'ok' } });
    f.push({ from: 'c', to: 'u', label: 'value ×1000', tone: 'ok', say: 'One query served a thousand users. The cost was a brief wait while the single rebuild ran.', flag: { d: 'ok' } });
    return f;
  }
  f.push({ from: 'u', to: 'c', label: 'GET home-feed  ×1000', say: 'The same thousand requests arrive. This time the cache kept the expired value around, flagged as stale.' });
  f.push({ from: 'c', to: 'u', label: 'STALE value ×1000 (instant)', tone: 'ok', state: { c: ['serving stale copy', 'refreshing in background'] }, say: 'Stale-while-revalidate: users get an instant, slightly old answer. Nobody waits.', flag: { c: 'ok' } });
  f.push({ from: 'c', to: 'd', label: '1 background refresh', tone: 'ok', state: { d: ['1 query'] } });
  f.push({ from: 'd', to: 'c', label: 'fresh value', tone: 'ok', state: { c: ['home-feed = fresh ✓'] }, say: 'A single background refresh replaces the entry. Users never waited and the database saw one query. Add random TTL jitter so keys do not all expire together.', flag: { d: 'ok' } });
  return f;
}
export function StampedeAnimated() {
  const [mode, setMode] = useState('none');
  const frames = useMemo(() => stampedeFrames(mode), [mode]);
  return (
    <Demo
      stage={<SeqPlayer actors={ST_ACTORS} frames={frames} hint="A hot cache key expires while 1,000 users ask for it. Press ▶ Play." />}
      controls={<Seg label="Protection" value={mode} onChange={setMode} options={[{ v: 'none', l: 'None' }, { v: 'single', l: 'Single-flight' }, { v: 'stale', l: 'Stale-while-revalidate' }]} />}
      stats={<>
        <Stat label="DB queries" value={mode === 'none' ? '1,000' : '1'} tone={mode === 'none' ? 'bad' : 'ok'} />
        <Stat label="User waits" value={mode === 'none' ? 'timeouts' : mode === 'single' ? 'one rebuild' : 'none'} tone={mode === 'none' ? 'bad' : mode === 'single' ? 'warn' : 'ok'} />
      </>}
      note="Collapse many misses into one rebuild (single-flight), or hide even that rebuild by serving the old value meanwhile. Randomise TTLs so hot keys don’t expire together."
      extra={<Sub title="Now change the number of concurrent requests"><StampedeNumbers /></Sub>}
    />
  );
}

/* =====================================================================
   98 · Message delivery semantics
   ===================================================================== */
const DS_ACTORS = [{ id: 'p', name: 'Producer', icon: '📤' }, { id: 'c', name: 'Consumer', icon: '📥' }, { id: 'x', name: 'Payments DB', icon: '💳' }];
function semanticsFrames(sem, fault) {
  const f = []; const msg = 'charge $5  (id m-17)';
  f.push({ from: 'p', to: 'c', label: msg, lost: fault === 'msg', tone: fault === 'msg' ? 'warn' : '', say: fault === 'msg' ? 'The producer sends one charge message, and the network drops it.' : 'The producer sends one charge message.', state: { x: ['charges applied: 0'], c: ['seen ids: —'] } });
  if (fault === 'msg') {
    if (sem === 'most') {
      f.push({ label: '🚫 at-most-once: the producer never retries', tone: 'bad', say: 'At-most-once = send and forget. Fast and simple, but the message is gone and the customer is never charged.', state: { x: ['charges applied: 0  ✗ lost'] }, flag: { x: 'bad' } });
      return f;
    }
    f.push({ label: '⏱ no ack within 2 s → timeout', tone: 'warn', say: 'The producer waits for an acknowledgement. It never comes, so it retries.' });
    f.push({ from: 'p', to: 'c', label: `${msg}  (retry)` });
    f.push({ from: 'c', to: 'x', label: 'apply charge', state: { x: ['charges applied: 1'], c: ['seen ids: m-17'] } });
    f.push({ from: 'c', to: 'p', label: 'ACK', tone: 'ok', flag: { x: 'ok' }, say: 'The retry got through and was acknowledged. Charged exactly once. Retrying turned a lost message into a success.' });
    return f;
  }
  f.push({ from: 'c', to: 'x', label: 'apply charge', state: { x: ['charges applied: 1'], c: ['seen ids: m-17'] } });
  f.push({ from: 'c', to: 'p', label: 'ACK', lost: true, tone: 'warn', say: 'The message arrived and the charge was applied, but the acknowledgement is lost on the way back.' });
  if (sem === 'most') {
    f.push({ label: '✔ at-most-once: the producer does not care about the ack', tone: 'ok', say: 'The charge happened once. At-most-once is only lossy when the message itself is dropped, as the “message lost” fault shows.', flag: { x: 'ok' } });
    return f;
  }
  f.push({ label: '⏱ no ack → the producer cannot tell lost message from lost ack', tone: 'warn', say: 'From the producer’s side the two failures look identical, so it must retry to avoid losing the message.' });
  f.push({ from: 'p', to: 'c', label: `${msg}  (retry)` });
  if (sem === 'least') {
    f.push({ from: 'c', to: 'x', label: 'apply charge AGAIN', tone: 'bad', state: { x: ['charges applied: 2  ✗ DUPLICATE'], c: ['seen ids: m-17, m-17'] }, flag: { x: 'bad' } });
    f.push({ from: 'c', to: 'p', label: 'ACK', tone: 'ok', say: 'At-least-once never loses a message, but the retry was a duplicate and the customer was charged twice.' });
    return f;
  }
  f.push({ from: 'c', to: 'c', label: 'm-17 already processed → skip', tone: 'ok', state: { c: ['seen ids: m-17', 'duplicate ignored'] }, flag: { c: 'ok' }, say: 'The consumer remembers processed ids and ignores the duplicate. At-least-once plus an idempotent consumer.' });
  f.push({ from: 'c', to: 'p', label: 'ACK', tone: 'ok', state: { x: ['charges applied: 1  ✓'] }, flag: { x: 'ok' }, say: 'Retries guarantee nothing is lost, and the idempotent consumer guarantees nothing is applied twice: effectively-once.' });
  return f;
}
export function SemanticsAnimated() {
  const [sem, setSem] = useState('least');
  const [fault, setFault] = useState('ack');
  const frames = useMemo(() => semanticsFrames(sem, fault), [sem, fault]);
  return (
    <Demo
      stage={<SeqPlayer actors={DS_ACTORS} frames={frames} hint="Pick a delivery guarantee and a network fault, then press ▶ Play." />}
      controls={<>
        <Seg label="Delivery guarantee" value={sem} onChange={setSem} options={[{ v: 'most', l: 'At-most-once' }, { v: 'least', l: 'At-least-once' }, { v: 'once', l: '+ idempotent consumer' }]} />
        <Seg label="Network fault" value={fault} onChange={setFault} options={[{ v: 'msg', l: 'Message lost' }, { v: 'ack', l: 'Ack lost' }]} />
      </>}
      stats={<>
        <Stat label="Message lost?" value={sem === 'most' && fault === 'msg' ? 'YES' : 'no'} tone={sem === 'most' && fault === 'msg' ? 'bad' : 'ok'} />
        <Stat label="Duplicate charge?" value={sem === 'least' && fault === 'ack' ? 'YES' : 'no'} tone={sem === 'least' && fault === 'ack' ? 'bad' : 'ok'} />
        <Stat label="Charges applied" value={sem === 'most' && fault === 'msg' ? '0' : sem === 'least' && fault === 'ack' ? '2' : '1'} tone={sem === 'most' && fault === 'msg' ? 'bad' : sem === 'least' && fault === 'ack' ? 'bad' : 'ok'} sub="ideal: 1" />
      </>}
      note="Exactly-once delivery can’t exist over an unreliable network. What you build is at-least-once delivery plus an idempotent consumer, which gives exactly-once effects."
      extra={<Sub title="Now send 100 messages over a lossy network"><SemanticsNumbers /></Sub>}
    />
  );
}

/* =====================================================================
   42 · Consistent hashing (with a visible ring)
   ===================================================================== */
const hh = (s) => { // FNV-1a followed by a murmur-style finaliser so similar names (N0#1, N0#2…) spread evenly
  let x = 2166136261; for (let i = 0; i < s.length; i += 1) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); }
  x ^= x >>> 16; x = Math.imul(x, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
};
const KEYS = Array.from({ length: 600 }, (_, i) => `key-${i}`);
const SAMPLE = KEYS.filter((_, i) => i % 5 === 0); // 120 dots drawn on the ring
const NODE_COLORS = ['#ff7a59', '#3ddc84', '#4cc9f0', '#b57bff', '#f5c542', '#ff5d9e', '#7dd3fc', '#a3e635', '#fb923c', '#94a3b8'];
const buildRing = (nodes, vn) => {
  const pts = [];
  nodes.forEach((n) => { for (let i = 0; i < vn; i += 1) pts.push([hh(`${n}#${i}`), n]); });
  return pts.sort((a, b) => a[0] - b[0]);
};
const ringOwner = (pts, key) => { const k = hh(key); return (pts.find((p) => p[0] >= k) || pts[0])[1]; };

export function RingAnimated() {
  const [n, setN] = useState(4);
  const [mode, setMode] = useState('ring');
  const [vn, setVn] = useState(100);
  const [added, setAdded] = useState(false);
  const names = (c) => Array.from({ length: c }, (_, i) => `N${i}`);
  const rings = useMemo(() => Object.fromEntries([n, n + 1].map((c) => [c, mode === 'mod' ? null : buildRing(names(c), mode === 'ring' ? vn : 1)])), [n, mode, vn]);
  const own = (c, key) => (mode === 'mod' ? names(c)[Math.floor(hh(key) * 1e6) % c] : ringOwner(rings[c], key));
  const moved = KEYS.filter((k) => own(n, k) !== own(n + 1, k)).length;
  const nodes = added ? n + 1 : n;
  const load = names(nodes).map((nm) => KEYS.filter((k) => own(nodes, k) === nm).length);
  const max = Math.max(...load);
  const R = 92; const cx = 130; const cy = 120;
  const pos = (t, r) => [cx + r * Math.sin(t * 2 * Math.PI), cy - r * Math.cos(t * 2 * Math.PI)];
  const col = (nm) => NODE_COLORS[Number(nm.slice(1)) % NODE_COLORS.length];
  const ticks = [];
  if (mode !== 'mod') names(nodes).forEach((nm) => { for (let i = 0; i < Math.min(mode === 'ring' ? vn : 1, 10); i += 1) ticks.push([nm, hh(`${nm}#${i}`)]); });
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">600 keys on <b>{nodes}</b> nodes{mode === 'mod' ? <> (keys sit at their hash position; colour = node chosen by <code>hash % N</code>).</> : <>. Each key walks clockwise to the next node marker.</>} Press <b>Add a node</b> and watch how many keys change colour (white outline = moved).</p>
        <div className="pb-ring">
          <svg viewBox="0 0 260 240" className="pb-svg ring" role="img" aria-label="Hash ring">
            <circle cx={cx} cy={cy} r={R} fill="none" stroke="rgba(255,255,255,.18)" strokeWidth={2} />
            {SAMPLE.map((k) => {
              const [x, y] = pos(hh(k), R - 14); const was = own(n, k); const now = own(nodes, k); const mv = added && was !== now;
              return <motion.circle key={k} cx={x} cy={y} animate={{ r: mv ? 4.6 : 3 }} fill={col(now)} stroke={mv ? '#fff' : 'none'} strokeWidth={1.6} transition={{ duration: 0.4 }} />;
            })}
            {ticks.map(([nm, t], i) => { const [x1, y1] = pos(t, R - 3); const [x2, y2] = pos(t, R + 8); return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={col(nm)} strokeWidth={2} strokeLinecap="round" />; })}
            <text x={cx} y={cy - 4} textAnchor="middle" className="tick" fill="#cdd3e1">{nodes} nodes</text>
            <text x={cx} y={cy + 12} textAnchor="middle" className="tick" fill={added ? '#ffd9a8' : '#9aa4b8'}>{added ? `${Math.round((moved / KEYS.length) * 100)}% of keys moved` : 'press “Add a node”'}</text>
          </svg>
          <div className="pb-ring-meters">
            {load.map((c, i) => <Meter key={i} value={c} max={Math.max(max, 1) * 1.1} tone="ok" label={<span style={{ color: col(`N${i}`) }}>● Node N{i}</span>} right={`${c} keys`} />)}
          </div>
        </div>
        <div className="pb-row"><Btn tone="primary" onClick={() => setAdded((a) => !a)}>{added ? '↺ Remove the new node' : `➕ Add node N${n}`}</Btn></div>
      </>}
      controls={<>
        <Seg label="Routing" value={mode} onChange={(v) => { setMode(v); setAdded(false); }} options={[{ v: 'mod', l: 'hash % N' }, { v: 'one', l: 'Ring · 1 point' }, { v: 'ring', l: 'Ring · virtual' }]} />
        <Slider label="Nodes (before adding)" value={n} min={2} max={9} onChange={(v) => { setN(v); setAdded(false); }} />
        {mode === 'ring' && <Slider label="Virtual nodes each" value={vn} min={5} max={200} onChange={setVn} />}
      </>}
      stats={<>
        <Stat label={`Keys moved by adding node N${n}`} value={`${Math.round((moved / KEYS.length) * 100)}%`} tone={moved / KEYS.length > 0.5 ? 'bad' : 'ok'} sub={`ideal ≈ ${Math.round(100 / (n + 1))}%`} />
        <Stat label="Imbalance (max/avg)" value={(max / (KEYS.length / nodes)).toFixed(2)} tone={max / (KEYS.length / nodes) > 1.4 ? 'warn' : 'ok'} />
      </>}
      note="Modulo routing reshuffles almost every key when N changes. On a ring only the keys between the new node and its neighbour move (about 1/N), and virtual nodes even out the lopsided single-point ring."
    />
  );
}
