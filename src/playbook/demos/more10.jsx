import { useMemo, useState, useEffect } from 'react';
import { Demo, Slider, Seg, Check, Btn, Stat, rng, useTick } from '../ui.jsx';
import SeqPlayer from '../seq.jsx';

/* =====================================================================
   99 · REST APIs
   ===================================================================== */
const REST = {
  get: { v: 'GET', path: '/orders/42', intent: 'read order 42', safe: 'yes', idem: 'yes', cache: 'yes', ok: '200 OK' },
  etag: { v: 'GET', path: '/orders/42', intent: 'read order 42 (cached copy v7)', safe: 'yes', idem: 'yes', cache: 'yes', ok: '304 Not Modified' },
  post: { v: 'POST', path: '/orders', intent: 'create a new order', safe: 'no', idem: 'NO', cache: 'no', ok: '201 Created' },
  put: { v: 'PUT', path: '/orders/42', intent: 'replace order 42 (total = 35)', safe: 'no', idem: 'yes', cache: 'no', ok: '200 OK' },
  del: { v: 'DELETE', path: '/orders/42', intent: 'delete order 42', safe: 'no', idem: 'yes', cache: 'no', ok: '204 No Content' },
};

function restFrames(m, prob, retry) {
  const M = REST[m]; const f = [];
  const db0 = ['order #42  total=30'];
  f.push({ from: 'c', to: 'a', label: `${M.v} ${M.path}${m === 'etag' ? '  If-None-Match: "v7"' : ''}`, say: `The URL names the resource and the HTTP verb names the action: ${M.v} = ${M.intent}.`, state: { c: [`wants: ${M.intent}`], d: db0 } });
  f.push({ from: 'a', to: 'a', label: 'check token', say: 'Stateless: the token, id and body all travel inside the request. The server keeps no session, so any server behind the load balancer can answer.' });
  if (prob === 'unauth') {
    f.push({ from: 'a', to: 'c', label: '401 Unauthorized', tone: 'bad', say: 'No valid credentials, so the request stops here. (403 Forbidden would mean: logged in, but not allowed.) The database was never touched.', flag: { a: 'bad', c: 'bad' }, state: { c: ['request refused'] } });
    return f;
  }
  if (prob === 'bad') {
    f.push({ from: 'a', to: 'a', label: 'validate input', tone: 'bad', say: m === 'post' || m === 'put' ? 'The body is invalid (total must be a number).' : 'The request is malformed (bad id / query).' });
    f.push({ from: 'a', to: 'c', label: m === 'post' || m === 'put' ? '422 Unprocessable Entity' : '400 Bad Request', tone: 'bad', say: 'A client mistake is a 4xx code that says what to fix. Retrying the same request will fail the same way.', flag: { a: 'warn', c: 'bad' } });
    return f;
  }
  if (prob === 'crash') {
    f.push({ from: 'a', to: 'd', label: 'query', say: 'The API asks the database to do the work.' });
    f.push({ from: 'd', to: 'd', label: 'connection lost', tone: 'bad', say: 'The database is unreachable.', flag: { d: 'bad' } });
    f.push({ from: 'a', to: 'c', label: '500 Internal Server Error', tone: 'bad', say: 'A server fault is a 5xx code. The client did nothing wrong. Retrying later (with backoff) may work.', flag: { a: 'bad' } });
    return f;
  }
  f.push({ from: 'a', to: 'a', label: m === 'get' || m === 'etag' || m === 'del' ? 'parse id' : 'validate body', tone: 'ok', say: 'Input is fine. Now the server does the real work.' });
  const missing = prob === 'missing';
  if (m === 'get' || m === 'etag') {
    f.push({ from: 'a', to: 'd', label: m === 'etag' ? 'version of #42?' : 'SELECT … id = 42', say: m === 'etag' ? 'With a conditional GET the server only needs to compare version numbers, not load the whole order.' : 'Reading is safe: it changes nothing.' });
    if (missing) {
      f.push({ from: 'd', to: 'a', label: '0 rows', tone: 'warn', say: 'There is no order 42.' });
      f.push({ from: 'a', to: 'c', label: '404 Not Found', tone: 'bad', say: 'The resource does not exist, so 404. A 4xx: the client asked for something that is not there.', flag: { c: 'bad' } });
      return f;
    }
    f.push({ from: 'd', to: 'a', label: m === 'etag' ? 'still v7' : 'row #42', tone: 'ok' });
    if (retry && m === 'get') {
      f.push({ from: 'a', to: 'c', label: '200 OK  {id:42,…}', lost: true, tone: 'warn', say: 'The response is lost on the way back. The client times out and does not know whether the call worked.' });
      f.push({ from: 'c', to: 'c', label: 'timeout → retry', tone: 'warn' });
      f.push({ from: 'c', to: 'a', label: 'GET /orders/42 (again)' });
      f.push({ from: 'a', to: 'c', label: '200 OK  {id:42,…}', tone: 'ok', say: 'GET is safe and idempotent: repeating it changes nothing, so retrying is always fine.', flag: { c: 'ok' }, state: { c: ['order #42 received'] } });
      return f;
    }
    if (m === 'etag') f.push({ from: 'a', to: 'c', label: '304 Not Modified (no body)', tone: 'ok', say: 'Nothing changed, so no body is sent. The client reuses its cached copy: HTTP caching in action.', flag: { c: 'ok' }, state: { c: ['reuse cached #42 (v7)', 'bytes saved ✓'] } });
    else f.push({ from: 'a', to: 'c', label: '200 OK  {id:42, total:30}', tone: 'ok', say: 'Success: 200 with the resource as JSON.', flag: { c: 'ok' }, state: { c: ['got #42 total=30'] } });
    return f;
  }
  if (m === 'post') {
    if (missing) {
      f.push({ from: 'a', to: 'd', label: 'INSERT … (cart 9)' });
      f.push({ from: 'd', to: 'a', label: 'unique violation', tone: 'warn', say: 'An order for this cart already exists.' });
      f.push({ from: 'a', to: 'c', label: '409 Conflict', tone: 'bad', say: 'The request conflicts with the current state of the resource, so 409.', flag: { c: 'bad' } });
      return f;
    }
    f.push({ from: 'a', to: 'd', label: 'INSERT order', say: 'POST creates a new resource under the collection. The server chooses the new id.' });
    f.push({ from: 'd', to: 'a', label: 'new id = 43', tone: 'ok', state: { d: [...db0, 'order #43  (new)'] } });
    if (retry) {
      f.push({ from: 'a', to: 'c', label: '201 Created', lost: true, tone: 'warn', say: 'The success response is lost. From the client’s side it looks as though the request failed.' });
      f.push({ from: 'c', to: 'c', label: 'timeout → retry', tone: 'warn' });
      f.push({ from: 'c', to: 'a', label: 'POST /orders (again)' });
      f.push({ from: 'a', to: 'd', label: 'INSERT order', tone: 'bad' });
      f.push({ from: 'd', to: 'a', label: 'new id = 44', tone: 'bad', state: { d: [...db0, 'order #43  (new)', 'order #44  DUPLICATE'] }, flag: { d: 'bad' } });
      f.push({ from: 'a', to: 'c', label: '201 Created', tone: 'bad', say: 'POST is not idempotent: the retry created a second order. The customer is charged twice. Fix: send an Idempotency-Key header (lesson 25).', flag: { c: 'bad' } });
      return f;
    }
    f.push({ from: 'a', to: 'c', label: '201 Created  Location: /orders/43', tone: 'ok', say: 'Success: 201 Created, with a Location header pointing at the new resource.', flag: { c: 'ok', d: 'ok' }, state: { c: ['created /orders/43'] } });
    return f;
  }
  if (m === 'put') {
    f.push({ from: 'a', to: 'd', label: 'UPDATE #42 SET total=35', say: 'PUT replaces the whole resource with the representation you sent.' });
    if (missing) {
      f.push({ from: 'd', to: 'a', label: '0 rows', tone: 'warn' });
      f.push({ from: 'a', to: 'c', label: '404 Not Found', tone: 'bad', say: 'This API does not let clients create orders with PUT, so there is nothing to replace. (An API that did would create it and return 201.)', flag: { c: 'bad' } });
      return f;
    }
    f.push({ from: 'd', to: 'a', label: '1 row', tone: 'ok', state: { d: ['order #42  total=35'] } });
    if (retry) {
      f.push({ from: 'a', to: 'c', label: '200 OK', lost: true, tone: 'warn', say: 'The response is lost, so the client retries.' });
      f.push({ from: 'c', to: 'c', label: 'timeout → retry', tone: 'warn' });
      f.push({ from: 'c', to: 'a', label: 'PUT /orders/42 (again)' });
      f.push({ from: 'a', to: 'd', label: 'UPDATE #42 SET total=35' });
      f.push({ from: 'd', to: 'a', label: '1 row', tone: 'ok' });
      f.push({ from: 'a', to: 'c', label: '200 OK', tone: 'ok', say: 'PUT is idempotent: applying it twice leaves exactly the same state (total=35). Retrying is safe.', flag: { c: 'ok', d: 'ok' }, state: { c: ['order #42 updated'] } });
      return f;
    }
    f.push({ from: 'a', to: 'c', label: '200 OK', tone: 'ok', say: 'Success: the order is replaced.', flag: { c: 'ok', d: 'ok' }, state: { c: ['order #42 updated'] } });
    return f;
  }
  // delete
  f.push({ from: 'a', to: 'd', label: 'DELETE #42', say: 'DELETE removes the resource.' });
  if (missing) {
    f.push({ from: 'd', to: 'a', label: '0 rows', tone: 'warn' });
    f.push({ from: 'a', to: 'c', label: '404 Not Found', tone: 'bad', say: 'It is already gone (or never existed).', flag: { c: 'bad' } });
    return f;
  }
  f.push({ from: 'd', to: 'a', label: '1 row', tone: 'ok', state: { d: ['(no orders)'] } });
  if (retry) {
    f.push({ from: 'a', to: 'c', label: '204 No Content', lost: true, tone: 'warn', say: 'The response is lost, so the client retries.' });
    f.push({ from: 'c', to: 'c', label: 'timeout → retry', tone: 'warn' });
    f.push({ from: 'c', to: 'a', label: 'DELETE /orders/42 (again)' });
    f.push({ from: 'a', to: 'd', label: 'DELETE #42' });
    f.push({ from: 'd', to: 'a', label: '0 rows', tone: 'warn' });
    f.push({ from: 'a', to: 'c', label: '404 Not Found', tone: 'ok', say: 'DELETE is idempotent: the end state is the same (the order is gone). The status code may differ, but nothing bad happened.', flag: { c: 'ok', d: 'ok' }, state: { c: ['order #42 is gone ✓'] } });
    return f;
  }
  f.push({ from: 'a', to: 'c', label: '204 No Content', tone: 'ok', say: 'Success: deleted, with nothing to send back.', flag: { c: 'ok', d: 'ok' }, state: { c: ['order #42 deleted'] } });
  return f;
}
const REST_ACTORS = [{ id: 'c', name: 'Client', icon: '📱' }, { id: 'a', name: 'REST API', icon: '🚪' }, { id: 'd', name: 'Database', icon: '🗄️' }];

export function RestDemo() {
  const [m, setM] = useState('get');
  const [prob, setProb] = useState('none');
  const [retry, setRetry] = useState(false);
  const frames = useMemo(() => restFrames(m, prob, retry && prob === 'none'), [m, prob, retry]);
  const M = REST[m];
  return (
    <Demo
      stage={<SeqPlayer actors={REST_ACTORS} frames={frames} initial={{ d: ['order #42  total=30'] }} hint={`Press ▶ Play to watch ${M.v} ${M.path} travel through the system.`} />}
      controls={<>
        <Seg label="HTTP request" value={m} onChange={setM} options={[{ v: 'get', l: 'GET' }, { v: 'etag', l: 'GET + ETag' }, { v: 'post', l: 'POST' }, { v: 'put', l: 'PUT' }, { v: 'del', l: 'DELETE' }]} />
        <Seg label="What goes wrong?" value={prob} onChange={setProb} options={[{ v: 'none', l: 'Nothing' }, { v: 'unauth', l: '401' }, { v: 'bad', l: '4xx input' }, { v: 'missing', l: '404/409' }, { v: 'crash', l: '500' }]} />
        <Check label="Client retries after a timeout" checked={retry && prob === 'none'} onChange={setRetry} hint="The response is lost on the way back, so the client sends the request again." />
      </>}
      stats={<>
        <Stat label="Safe (no side effects)" value={M.safe} tone={M.safe === 'yes' ? 'ok' : ''} />
        <Stat label="Idempotent (retry-safe)" value={M.idem} tone={M.idem === 'yes' ? 'ok' : 'bad'} />
        <Stat label="Cacheable" value={M.cache} />
        <Stat label="Success code" value={M.ok} />
      </>}
      note="URL = the noun, verb = the action, status code = the outcome. 2xx worked, 4xx is the client’s fault, 5xx is the server’s. Retrying is safe for GET, PUT and DELETE, but a retried POST can create a duplicate."
    />
  );
}

/* =====================================================================
   100 · Distributed locking
   ===================================================================== */
const LOCK_ACTORS = [{ id: 'a', name: 'Worker A', icon: '👷' }, { id: 'l', name: 'Lock service', icon: '🔒' }, { id: 'b', name: 'Worker B', icon: '🧑‍🔧' }, { id: 's', name: 'Storage', icon: '🗄️' }];
function lockFrames(sc, fence) {
  const f = [];
  if (sc === 'none') {
    f.push({ from: 'a', to: 's', label: 'read balance', say: 'Two workers must each add 10 to the balance. There is no lock.', state: { s: ['balance = 100'], a: ['…'], b: ['…'] } });
    f.push({ from: 's', to: 'a', label: '100', state: { a: ['read 100'] } });
    f.push({ from: 'b', to: 's', label: 'read balance', say: 'B reads while A is still working, so B also sees 100.' });
    f.push({ from: 's', to: 'b', label: '100', state: { b: ['read 100'] } });
    f.push({ from: 'a', to: 's', label: 'write 110', state: { s: ['balance = 110'] } });
    f.push({ from: 'b', to: 's', label: 'write 110', tone: 'bad', say: 'B overwrites A’s result. Two +10 updates were made, yet the balance is 110 instead of 120: a lost update.', state: { s: ['balance = 110  (expected 120)'] }, flag: { s: 'bad' } });
    return f;
  }
  if (sc === 'lock') {
    f.push({ from: 'a', to: 'l', label: 'SET lock NX PX 10000', say: 'A asks the lock service for the lock, atomically: set only if absent, with a 10 s lease.', state: { s: ['balance = 100'] } });
    f.push({ from: 'l', to: 'a', label: 'OK  token 33', tone: 'ok', say: 'A wins and gets fencing token 33: a number the lock service raises on every grant. Plain Redis SET NX does not give you one.', state: { l: ['held by A (token 33)'], a: ['holds lock'] }, flag: { a: 'ok' } });
    f.push({ from: 'b', to: 'l', label: 'SET lock NX …', say: 'B tries at the same moment.' });
    f.push({ from: 'l', to: 'b', label: 'FAIL: held by A', tone: 'warn', say: 'Only one worker is let in. B must wait and try again.', state: { b: ['waiting'] } });
    f.push({ from: 'a', to: 's', label: 'read, write 110 (t=33)', state: { s: ['balance = 110'] } });
    f.push({ from: 'a', to: 'l', label: 'release (if owner)', say: 'A releases the lock, only if it is still the owner.', state: { l: ['free'], a: ['done'] }, flag: { a: '' } });
    f.push({ from: 'b', to: 'l', label: 'SET lock NX …' });
    f.push({ from: 'l', to: 'b', label: 'OK  token 34', tone: 'ok', state: { l: ['held by B (token 34)'], b: ['holds lock'] }, flag: { b: 'ok' } });
    f.push({ from: 'b', to: 's', label: 'read 110, write 120 (t=34)', tone: 'ok', say: 'B now sees A’s result. The final balance is 120, correct.', state: { s: ['balance = 120 ✓'] }, flag: { s: 'ok' } });
    return f;
  }
  f.push({ from: 'a', to: 'l', label: 'SET lock NX PX 10000', say: 'A acquires the lock with a 10 s lease.', state: { s: ['balance = 100', 'highest token seen: —'] } });
  f.push({ from: 'l', to: 'a', label: 'OK  token 33', tone: 'ok', state: { l: ['held by A (token 33)'], a: ['holds lock (33)'] }, flag: { a: 'ok' } });
  f.push({ from: 'a', to: 's', label: 'read balance', state: { a: ['read 100'] } });
  f.push({ label: '💤 A freezes (GC pause / VM stall) for 15 s …', tone: 'warn', say: 'A is paused. It cannot renew the lease and does not know time is passing.', state: { a: ['paused… still thinks it holds the lock'] }, flag: { a: 'warn' } });
  f.push({ label: '⏱ 10 s lease expires — the lock service frees the lock', tone: 'warn', say: 'The lease is the only way to recover from a crashed holder, so the lock expires on schedule.', state: { l: ['free (lease expired)'] } });
  f.push({ from: 'b', to: 'l', label: 'SET lock NX PX 10000' });
  f.push({ from: 'l', to: 'b', label: 'OK  token 34', tone: 'ok', state: { l: ['held by B (token 34)'], b: ['holds lock (34)'] }, flag: { b: 'ok' } });
  f.push({ from: 'b', to: 's', label: 'read 100, write 110 (t=34)', tone: 'ok', say: 'B does its work: the balance is now 110.', state: { s: ['balance = 110', 'highest token seen: 34'] } });
  f.push({ label: '⏰ A wakes up — it still believes it holds the lock', tone: 'warn', say: 'A has no idea 15 s have passed. From its point of view the lock is still its own.', state: { a: ['awake: “I hold the lock”'] } });
  if (fence) {
    f.push({ from: 'a', to: 's', label: 'write 105 (t=33)', tone: 'warn', state: { a: ['sent write with token 33'] } });
    f.push({ from: 's', to: 'a', label: '✋ REJECTED: 33 < 34', tone: 'ok', say: 'Fencing works: the storage has already seen token 34, so it refuses the stale token 33. The data stays correct even though the lock failed.', state: { s: ['balance = 110 ✓', 'highest token seen: 34'] }, flag: { s: 'ok', a: 'warn' } });
  } else {
    f.push({ from: 'a', to: 's', label: 'write 105 (no token)', tone: 'bad', state: { s: ['balance = 105  (B’s update lost!)'] }, flag: { s: 'bad' }, say: 'Two workers believed they held the lock. A’s stale write overwrites B’s. The lease expiry made the lock unsafe, and nothing at the storage can tell. Turn on fencing tokens and replay.' });
  }
  return f;
}
export function LockDemo() {
  const [sc, setSc] = useState('pause');
  const [fence, setFence] = useState(false);
  const frames = useMemo(() => lockFrames(sc, fence), [sc, fence]);
  return (
    <Demo
      stage={<SeqPlayer actors={LOCK_ACTORS} frames={frames} hint="Pick a scenario on the right, then press ▶ Play." />}
      controls={<>
        <Seg label="Scenario" value={sc} onChange={setSc} options={[{ v: 'none', l: 'No lock' }, { v: 'lock', l: 'Lock' }, { v: 'pause', l: 'Worker pauses' }]} />
        <Check label="Fencing tokens" checked={fence} onChange={setFence} hint="The storage rejects any write whose token is older than one it has seen. Matters in “Worker pauses”." />
      </>}
      stats={<>
        <Stat label="Scenario" value={sc === 'none' ? 'unprotected' : sc === 'lock' ? 'lock held' : 'lease expires'} tone={sc === 'none' ? 'bad' : sc === 'lock' ? 'ok' : 'warn'} />
        <Stat label="Fencing" value={fence ? 'on' : 'off'} tone={fence ? 'ok' : sc === 'pause' ? 'bad' : ''} />
        <Stat label="Safe?" value={sc === 'none' ? 'no' : sc === 'lock' ? 'yes' : fence ? 'yes' : 'NO'} tone={sc === 'lock' || (sc === 'pause' && fence) ? 'ok' : 'bad'} />
      </>}
      note="A lease stops a crashed holder from blocking everyone, but a paused holder can wake up after its lease expired. Only a fencing token checked by the storage makes the write safe."
    />
  );
}

/* =====================================================================
   101 · Change Data Capture
   ===================================================================== */
const CDC_DUAL = [{ id: 'app', name: 'App', icon: '🧑‍💻' }, { id: 'db', name: 'Database', icon: '🗄️' }, { id: 'ix', name: 'Search index', icon: '🔎' }];
const CDC_LOG = [{ id: 'app', name: 'App', icon: '🧑‍💻' }, { id: 'db', name: 'Database + WAL', icon: '🗄️' }, { id: 'cn', name: 'CDC connector', icon: '📡' }, { id: 'ix', name: 'Search index', icon: '🔎' }];
function cdcFrames(mode, crash) {
  const f = [];
  if (mode === 'dual') {
    f.push({ from: 'app', to: 'db', label: 'INSERT order #7', say: 'The app saves the order, then separately updates the search index. Two writes, two systems, no shared transaction.', state: { db: ['(empty)'], ix: ['(empty)'] } });
    f.push({ from: 'db', to: 'app', label: 'COMMIT ok', tone: 'ok', state: { db: ['order #7 ✓'] }, flag: { db: 'ok' } });
    f.push({ from: 'app', to: 'app', label: '💥 process crashes', tone: 'bad', say: 'The app dies after the first write and before the second. Nothing is retried.', flag: { app: 'bad' }, state: { app: ['crashed'] } });
    f.push({ from: 'app', to: 'ix', label: 'index order #7', lost: true, tone: 'bad', say: 'The update never reaches the index.' });
    f.push({ label: '⚠ Database and index now disagree — until someone notices', tone: 'bad', say: 'Order #7 exists in the database but customers cannot find it in search. Dual writes eventually drift apart, and nothing repairs them.', state: { ix: ['order #7 MISSING ✗'] }, flag: { ix: 'bad' } });
    return f;
  }
  f.push({ from: 'app', to: 'db', label: 'INSERT order #7', say: 'The app only writes to its own database. It knows nothing about search.', state: { db: ['(empty)', 'WAL offset: 1040'], cn: ['saved offset: 1040'], ix: ['(empty)'] } });
  f.push({ from: 'db', to: 'db', label: 'append to WAL @1041', tone: 'ok', say: 'Every committed change is already in the write-ahead log (lesson 94), and log-based CDC hands changes out in commit order.', state: { db: ['order #7 ✓', 'WAL offset: 1041'] }, flag: { db: 'ok' } });
  f.push({ from: 'db', to: 'app', label: 'COMMIT ok', tone: 'ok', state: { app: ['done — unaware of consumers'] } });
  f.push({ from: 'cn', to: 'db', label: 'read WAL after 1040', say: 'The connector tails the log from its saved offset. This adds almost no load on the tables.', dashed: true });
  f.push({ from: 'db', to: 'cn', label: 'change @1041: INSERT order #7', state: { cn: ['read @1041, not saved yet'] } });
  if (crash) {
    f.push({ from: 'cn', to: 'cn', label: '💥 connector crashes', tone: 'bad', say: 'The connector dies before saving its offset or publishing. In a dual write this would lose the change forever.', flag: { cn: 'bad' }, state: { cn: ['crashed (offset still 1040)'] } });
    f.push({ label: '🔁 connector restarts from its saved offset 1040', tone: 'warn', say: 'The log is durable and the bookmark was never moved, so nothing is lost. It simply reads again.', flag: { cn: 'warn' } });
    f.push({ from: 'cn', to: 'db', label: 'read WAL after 1040', dashed: true });
    f.push({ from: 'db', to: 'cn', label: 'change @1041: INSERT order #7' });
  }
  f.push({ from: 'cn', to: 'ix', label: 'event: order #7 inserted', tone: 'ok', say: crash ? 'After recovery the event is published. It is at-least-once: a crash between publishing and saving the offset could deliver it twice, so the index applies events idempotently (upsert by id).' : 'The connector turns the row change into an event and delivers it. The index applies it as an idempotent upsert.' });
  f.push({ from: 'ix', to: 'cn', label: 'ack', tone: 'ok', state: { ix: ['order #7 ✓'], cn: ['saved offset: 1041'] }, flag: { ix: 'ok', cn: 'ok' }, say: 'The offset is saved only after the delivery succeeds. The search index is consistent with the database, with no code in the app.' });
  return f;
}
export function CdcDemo() {
  const [mode, setMode] = useState('cdc');
  const [crash, setCrash] = useState(false);
  const frames = useMemo(() => cdcFrames(mode, crash), [mode, crash]);
  return (
    <Demo
      stage={<SeqPlayer actors={mode === 'dual' ? CDC_DUAL : CDC_LOG} frames={frames} hint="Choose how the search index is kept in sync, then press ▶ Play." />}
      controls={<>
        <Seg label="How is the index kept in sync?" value={mode} onChange={setMode} options={[{ v: 'dual', l: 'App writes both' }, { v: 'cdc', l: 'CDC from the log' }]} />
        <Check label="Connector crashes mid-way" checked={crash && mode === 'cdc'} onChange={setCrash} hint="Only in CDC mode: shows resuming from the saved log offset." />
      </>}
      stats={<>
        <Stat label="Change lost?" value={mode === 'dual' ? 'YES' : 'no'} tone={mode === 'dual' ? 'bad' : 'ok'} />
        <Stat label="App code needed" value={mode === 'dual' ? 'in every writer' : 'none'} tone={mode === 'dual' ? 'warn' : 'ok'} />
        <Stat label="Delivery" value={mode === 'dual' ? 'best effort' : 'at-least-once'} tone={mode === 'dual' ? 'bad' : 'ok'} sub={mode === 'cdc' ? 'consumer must be idempotent' : ''} />
      </>}
      note="The database log is written atomically with every commit, so reading it captures every change, in order, even when the connector or the app crashes. That is why CDC replaces fragile dual writes."
    />
  );
}

/* =====================================================================
   102 · Cache invalidation
   ===================================================================== */
const CI_ACTORS = [{ id: 'r', name: 'Reader', icon: '👤' }, { id: 'c', name: 'Cache', icon: '⚡' }, { id: 'd', name: 'Database', icon: '🗄️' }, { id: 'w', name: 'Writer', icon: '✍️' }];
function ciFrames(sc, ttl) {
  const f = []; const init = { c: ['price = 10  (ttl 60 s)'], d: ['price = 10'] };
  if (sc === 'ttl') {
    f.push({ from: 'w', to: 'd', label: 'UPDATE price = 12', say: 'TTL only: the writer changes the database and does nothing to the cache.', state: { ...init, d: ['price = 12'] } });
    f.push({ from: 'r', to: 'c', label: 'GET price', say: 'A reader asks the cache.' });
    f.push({ from: 'c', to: 'r', label: 'HIT  10', tone: 'warn', say: 'Stale! The cache still holds 10 although the real price is 12. Readers see it until the entry expires.', flag: { c: 'warn' }, state: { r: ['sees 10 ✗'] } });
    f.push({ label: '⏱ 60 s pass — the TTL expires and the key is removed', tone: 'warn', state: { c: ['(empty)'] } });
    f.push({ from: 'r', to: 'c', label: 'GET price' });
    f.push({ from: 'c', to: 'r', label: 'MISS', tone: 'warn' });
    f.push({ from: 'r', to: 'd', label: 'SELECT price' });
    f.push({ from: 'd', to: 'r', label: '12', tone: 'ok' });
    f.push({ from: 'r', to: 'c', label: 'SET price=12 (ttl 60)', tone: 'ok', say: 'The cache is finally correct, but only after up to a full TTL of stale reads. Simple, and fine for data that can be a little old.', state: { c: ['price = 12'], r: ['sees 12 ✓'] }, flag: { c: 'ok' } });
    return f;
  }
  if (sc === 'delete') {
    f.push({ from: 'w', to: 'd', label: 'UPDATE price = 12', say: 'Cache-aside with delete-on-write. Step 1: update the source of truth.', state: { ...init, d: ['price = 12'] } });
    f.push({ from: 'w', to: 'c', label: 'DEL price', tone: 'ok', say: 'Step 2: delete the cached key. Deleting is idempotent and cannot store an older value.', state: { c: ['(empty)'] }, flag: { c: 'ok' } });
    f.push({ from: 'r', to: 'c', label: 'GET price' });
    f.push({ from: 'c', to: 'r', label: 'MISS', tone: 'warn' });
    f.push({ from: 'r', to: 'd', label: 'SELECT price' });
    f.push({ from: 'd', to: 'r', label: '12', tone: 'ok' });
    f.push({ from: 'r', to: 'c', label: 'SET price=12', tone: 'ok', say: 'The next reader rebuilds the entry from the database. Fresh immediately, with no waiting for a TTL.', state: { c: ['price = 12'], r: ['sees 12 ✓'] } });
    return f;
  }
  if (sc === 'through') {
    f.push({ from: 'w', to: 'c', label: 'PUT price = 12', say: 'Write-through: the writer talks to the cache, which writes to the database.', state: init });
    f.push({ from: 'c', to: 'd', label: 'UPDATE price = 12', state: { c: ['price = 12'] } });
    f.push({ from: 'd', to: 'c', label: 'ok', tone: 'ok', state: { d: ['price = 12'] }, say: 'The cache and database are updated together. A write is slower (two hops) but the cache is never behind.', flag: { c: 'ok', d: 'ok' } });
    f.push({ from: 'r', to: 'c', label: 'GET price' });
    f.push({ from: 'c', to: 'r', label: 'HIT  12', tone: 'ok', say: 'Readers always get the new value straight from the cache.', state: { r: ['sees 12 ✓'] } });
    return f;
  }
  // race
  f.push({ from: 'r', to: 'c', label: 'GET price', say: 'The classic race. The key has just been evicted, so a reader misses…', state: { c: ['(empty)'], d: ['price = 10'] } });
  f.push({ from: 'c', to: 'r', label: 'MISS', tone: 'warn' });
  f.push({ from: 'r', to: 'd', label: 'SELECT price', say: 'The reader loads from the database and gets the OLD value 10, then gets slow (GC, network).' });
  f.push({ from: 'd', to: 'r', label: '10', state: { r: ['holding 10 (about to cache it)'] } });
  f.push({ from: 'w', to: 'd', label: 'UPDATE price = 12', say: 'Meanwhile a writer updates the database…', state: { d: ['price = 12'] } });
  f.push({ from: 'w', to: 'c', label: 'DEL price', say: '…and deletes the cache key. Nothing there to delete yet.' });
  f.push({ from: 'r', to: 'c', label: 'SET price = 10  (stale!)', tone: 'bad', say: 'Now the slow reader finishes and stores the OLD value after the delete. The cache is wrong, and nothing will fix it.', state: { c: ['price = 10  ✗ stale'] }, flag: { c: 'bad' } });
  if (ttl) {
    f.push({ label: '⏱ TTL safety net: 60 s later the stale entry expires', tone: 'ok', say: 'Because every entry has a TTL, the damage is bounded to 60 s. The next read repopulates the cache from the database.', state: { c: ['(empty) → rebuilt: price = 12 ✓'] }, flag: { c: 'ok' } });
  } else {
    f.push({ label: '♾ Without a TTL the stale 10 lives on indefinitely', tone: 'bad', say: 'No expiry means no healing. Customers see 10 for hours or days until a restart. Always set a TTL, even when you invalidate explicitly.', state: { r: ['keeps seeing 10 ✗'] } });
  }
  return f;
}
export function CacheInvalidationDemo() {
  const [sc, setSc] = useState('delete');
  const [ttl, setTtl] = useState(false);
  const frames = useMemo(() => ciFrames(sc, ttl), [sc, ttl]);
  return (
    <Demo
      stage={<SeqPlayer actors={CI_ACTORS} frames={frames} initial={{ c: ['price = 10  (ttl 60 s)'], d: ['price = 10'] }} hint="Pick an invalidation strategy, then press ▶ Play. The price changes from 10 to 12." />}
      controls={<>
        <Seg label="Strategy" value={sc} onChange={setSc} options={[{ v: 'ttl', l: 'TTL only' }, { v: 'delete', l: 'Delete on write' }, { v: 'through', l: 'Write-through' }, { v: 'race', l: 'Race' }]} />
        <Check label="TTL safety net" checked={ttl} onChange={setTtl} hint="Matters in “Race”: a stale entry expires and heals." />
      </>}
      stats={<>
        <Stat label="Staleness window" value={sc === 'ttl' ? 'up to TTL' : sc === 'race' ? (ttl ? 'up to TTL' : 'forever') : 'none'} tone={sc === 'race' && !ttl ? 'bad' : sc === 'ttl' ? 'warn' : 'ok'} />
        <Stat label="Write cost" value={sc === 'through' ? '2 hops' : sc === 'delete' ? 'DB + DEL' : sc === 'ttl' ? 'DB only' : 'DB + DEL'} />
        <Stat label="Complexity" value={sc === 'ttl' ? 'lowest' : sc === 'race' ? 'subtle' : 'low'} />
      </>}
      note="Delete on write keeps data fresh; a TTL guarantees that any stale entry the race leaves behind eventually disappears. Use both."
    />
  );
}

/* =====================================================================
   103 · Exponential backoff with jitter
   ===================================================================== */
const BIN = 0.5; const NB = 80; // 40 s in half-second bins
function simulateBackoff(strategy, clients, cap, seed = 7) {
  const r = rng(seed);
  const pend = Array.from({ length: NB + 30 }, () => []);
  const wait = (k) => {                                  // delay before retry number k+1
    const exp = Math.min(16, 1 * 2 ** k);
    return Math.max(0.05, strategy === 'fixed' ? 1 : strategy === 'exp' ? exp : r() * exp);
  };
  // t = 0: the service was down, so every client just failed once and now schedules its first retry
  for (let i = 0; i < clients; i += 1) { const t = wait(0); pend[Math.floor(t / BIN)].push({ id: i, k: 1, t }); }
  const load = new Array(NB).fill(0); const served = new Array(NB).fill(0); const done = new Array(clients).fill(null);
  let attempts = 0;
  for (let b = 0; b < NB; b += 1) {
    const q = pend[b];
    for (let qi = 0; qi < q.length; qi += 1) {          // retries landing in this same bin are appended and handled too
      const a = q[qi];
      load[b] += 1; attempts += 1;
      if (served[b] < cap) { served[b] += 1; done[a.id] = a.t; continue; }
      const tn = a.t + wait(a.k); const bn = Math.floor(tn / BIN);
      if (bn < NB) pend[bn].push({ id: a.id, k: a.k + 1, t: tn });
    }
  }
  const times = done.filter((x) => x !== null).sort((a, b) => a - b);
  return { load, served, attempts, finished: times.length, last: times[times.length - 1] ?? null, peak: Math.max(...load) };
}
export function BackoffDemo() {
  const [strategy, setStrategy] = useState('fixed');
  const [clients, setClients] = useState(300);
  const [cap, setCap] = useState(30);
  const sim = useMemo(() => simulateBackoff(strategy, clients, cap), [strategy, clients, cap]);
  const [pos, setPos] = useState(0); const [run, setRun] = useState(false);
  useEffect(() => { setPos(0); setRun(false); }, [strategy, clients, cap]);
  useTick(() => setPos((p) => { if (p >= NB) { setRun(false); return NB; } return p + 1; }), 70, run);
  const W = 640; const H = 190; const top = 14; const bot = 26; const left = 8; const bw = (W - left - 8) / NB;
  const ymax = Math.max(sim.peak, cap * 2);
  const y = (v) => top + (H - top - bot) * (1 - v / ymax);
  const shown = Math.min(pos, NB);
  const servedSoFar = sim.served.slice(0, shown).reduce((a, b) => a + b, 0);
  const rejectedSoFar = sim.load.slice(0, shown).reduce((a, b) => a + b, 0) - servedSoFar;
  const doneAll = pos >= NB;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">The service was down and <b>{clients}</b> clients all failed at the same instant (t = 0). It is back, and can handle <b>{cap}</b> requests per half-second. Each client now retries after the wait you choose. Watch the load arrive.</p>
        <div className="pb-row"><Btn tone="primary" onClick={() => { if (doneAll || pos === 0) setPos(1); setRun((x) => !x); }}>{run ? '⏸ Pause' : doneAll ? '↺ Replay' : pos === 0 ? '▶ Play' : '▶ Resume'}</Btn><Btn small onClick={() => { setRun(false); setPos(NB); }}>⏭ Show all</Btn><Btn small onClick={() => { setRun(false); setPos(0); }}>⏮ Reset</Btn></div>
        <svg viewBox={`0 0 ${W} ${H}`} className="pb-svg" role="img" aria-label="Retry load over time">
          <line x1={left} x2={W - 8} y1={y(cap)} y2={y(cap)} stroke="#f5c542" strokeDasharray="5 4" />
          <text x={W - 10} y={y(cap) - 4} textAnchor="end" className="tick" fill="#f5c542">service capacity ({cap} / 0.5 s)</text>
          {sim.load.map((v, i) => {
            if (i >= shown) return null;
            const ok = Math.min(v, sim.served[i]);
            return <g key={i}>
              <rect x={left + i * bw} y={y(ok)} width={Math.max(1, bw - 1)} height={Math.max(0, y(0) - y(ok))} fill="#3ddc84" />
              <rect x={left + i * bw} y={y(v)} width={Math.max(1, bw - 1)} height={Math.max(0, y(ok) - y(v))} fill="#ff5d6c" />
            </g>;
          })}
          <line x1={left} x2={W - 8} y1={y(0)} y2={y(0)} stroke="rgba(255,255,255,.25)" />
          {[0, 10, 20, 30, 40].map((s) => <text key={s} x={left + (s / BIN) * bw} y={H - 8} className="tick" textAnchor="middle">{s}s</text>)}
          {shown > 0 && shown < NB && <line x1={left + shown * bw} x2={left + shown * bw} y1={top} y2={y(0)} stroke="#4cc9f0" strokeWidth={1.5} />}
          {shown === 0 && <text x={W / 2} y={H / 2} textAnchor="middle" className="tick">press ▶ Play to start the clock</text>}
        </svg>
        <p className="pb-dim small">green = requests the service accepted · red = rejected (over capacity, the client must retry)</p>
      </>}
      controls={<>
        <Seg label="Wait between retries" value={strategy} onChange={setStrategy} options={[{ v: 'fixed', l: 'Fixed 1 s' }, { v: 'exp', l: 'Exponential' }, { v: 'jitter', l: 'Exp. + jitter' }]} />
        <Slider label="Clients retrying" value={clients} min={50} max={600} step={50} onChange={setClients} />
        <Slider label="Service capacity" value={cap} min={10} max={60} step={5} onChange={setCap} fmt={(v) => `${v} / 0.5 s`} />
      </>}
      stats={<>
        <Stat label="Peak load" value={`${sim.peak}`} tone={sim.peak > cap * 3 ? 'bad' : sim.peak > cap * 1.5 ? 'warn' : 'ok'} sub={`${(sim.peak / cap).toFixed(1)}× capacity`} />
        <Stat label="Rejected so far" value={`${rejectedSoFar}`} tone={rejectedSoFar > clients ? 'bad' : ''} sub="wasted calls" />
        <Stat label="Served so far" value={`${servedSoFar} / ${clients}`} tone={doneAll && servedSoFar === clients ? 'ok' : ''} />
        <Stat label="Everyone served by" value={sim.finished < clients ? `only ${sim.finished}/${clients} in 40 s` : `${sim.last.toFixed(1)} s`} tone={sim.finished < clients ? 'bad' : sim.last < 15 ? 'ok' : 'warn'} sub={`total calls ${sim.attempts}`} />
      </>}
      note="Fixed delays bring every client back together, again and again, so calls are wasted on every round. Exponential backoff alone retreats in synchronised waves, leaving capacity idle in between. Jitter spreads the retries: lower peaks, far fewer wasted calls and no long idle gaps. A fixed delay can still finish sooner here, but only by hammering the service."
    />
  );
}
