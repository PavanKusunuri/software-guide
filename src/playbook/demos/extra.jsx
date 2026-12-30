import { useEffect, useRef, useState } from 'react';
import { Demo, Slider, Seg, Check, Btn, Stat, Meter, Log, Legend, useTick, rng, fmtMs, fmtN } from '../ui.jsx';
import { KV, hash32 } from './xkit.jsx';

/* =====================================================================
   47 · Query optimisation & EXPLAIN ANALYZE
   ===================================================================== */
const FORMS = {
  exact: { sql: "WHERE email = 'ann@x.io'", match: 1 },
  func: { sql: "WHERE LOWER(email) = 'ann@x.io'", match: 1 },
  like: { sql: "WHERE email LIKE '%@x.io'", match: 800 },
  prefix: { sql: "WHERE email LIKE 'ann%'", match: 40 },
};
const SIZES = [{ v: 10000, l: '10K' }, { v: 1000000, l: '1M' }, { v: 100000000, l: '100M' }];

export function ExplainDemo() {
  const [form, setForm] = useState('func');
  const [idx, setIdx] = useState(true);
  const [fx, setFx] = useState(false);
  const [rows, setRows] = useState(1000000);
  const [star, setStar] = useState(true);
  const [sweep, setSweep] = useState(0);
  const f = FORMS[form];
  const usable = (form === 'exact' || form === 'prefix') && idx || (form === 'func' && fx);
  const covering = usable && !star && idx && form !== 'func'; // an index on lower(email) cannot return email
  const scanned = usable ? f.match : rows;
  const ms = usable ? 0.04 + f.match * (covering ? 0.002 : 0.012) : rows * 0.00035 + 0.1;
  const node = usable ? (covering ? 'Index Only Scan' : 'Index Scan') : 'Seq Scan';
  const key = [form, idx, fx, rows, star].join();
  useEffect(() => { setSweep(0); }, [key]);
  useTick(() => setSweep((x) => Math.min(100, x + (usable ? 50 : 4))), 50, sweep < 100);
  const cells = 100;
  const plan = `${node} on users${usable ? ` using ${form === 'func' ? 'users_lower_email_idx' : 'users_email_idx'}` : ''}  (actual rows=${fmtN(f.match)})\n  ${usable ? `Index Cond: (${f.sql.replace('WHERE ', '')})` : `Filter: (${f.sql.replace('WHERE ', '')})\n  Rows Removed by Filter: ${fmtN(Math.max(0, rows - f.match))}`}\nRows examined: ${fmtN(scanned)}\nExecution Time: ${ms < 10 ? ms.toFixed(2) : Math.round(ms)} ms`;
  const note = form === 'prefix' ? ' In PostgreSQL, LIKE \'x%\' needs a text_pattern_ops index unless the column uses the C collation.' : '';
  const tip = usable ? (covering ? '✅ Index-only scan: the answer is in the index, so the table is not read (while PostgreSQL’s visibility map is up to date).' : '✅ The planner uses the index.') + note : form === 'func' ? '⚠ Wrapping the column in a function hides it from a plain index. Add an expression index on LOWER(email), or store it lower-cased.' : form === 'like' ? '⚠ A leading wildcard can’t use a B-tree — it can’t know where to start. Consider trigram / full-text search.' : '⚠ No usable index → every row is read. Add one on the filtered column.';
  return (
    <Demo
      stage={
        <>
          <pre className="x-mono"><span className="hl">EXPLAIN ANALYZE</span>{'\n'}SELECT {star ? '*' : 'email'} FROM users {f.sql};</pre>
          <div className="x-grid" style={{ gridTemplateColumns: 'repeat(25, 1fr)' }}>{Array.from({ length: cells }, (_, i) => <i key={i} className={usable ? (i < 1 ? 'hit' : '') : i < sweep ? 'scan' : ''} />)}</div>
          <pre className="x-mono">{plan}</pre>
          <p className={`pb-verdict ${usable ? 'ok' : 'warn'}`}>{tip}</p>
        </>
      }
      controls={
        <>
          <Seg label="Query shape" value={form} onChange={setForm} options={[{ v: 'exact', l: '= value' }, { v: 'func', l: 'LOWER()' }, { v: 'like', l: "LIKE '%x'" }, { v: 'prefix', l: "LIKE 'x%'" }]} />
          <Seg label="Table size" value={rows} onChange={setRows} options={SIZES} />
          <Check label="Index on email" checked={idx} onChange={setIdx} />
          <Check label="Expression index on LOWER(email)" checked={fx} onChange={setFx} />
          <Check label="SELECT * (not just email)" checked={star} onChange={setStar} hint="Selecting only indexed columns allows an index-only scan." />
        </>
      }
      stats={<>
        <Stat label="Plan" value={node} tone={usable ? 'ok' : 'bad'} />
        <Stat label="Rows examined" value={fmtN(scanned)} tone={usable ? 'ok' : 'bad'} />
        <Stat label="Execution time" value={fmtMs(ms)} tone={ms < 5 ? 'ok' : ms < 200 ? 'warn' : 'bad'} />
      </>}
      note="Never guess — measure. EXPLAIN ANALYZE shows the plan the database actually chose and the rows it touched. Look for Seq Scans on big tables, large “Rows Removed by Filter”, and estimates that differ wildly from actual rows."
    />
  );
}

/* =====================================================================
   48 · Foreign key & unique constraints
   ===================================================================== */
const SEED = { users: [{ id: 1, email: 'ann@x.io' }, { id: 2, email: 'bob@x.io' }], orders: [{ id: 10, user: 1 }, { id: 11, user: 1 }, { id: 12, user: 2 }], next: 13, nextU: 3 };

export function ConstraintDemo() {
  const [fk, setFk] = useState(true);
  const [uq, setUq] = useState(true);
  const [onDel, setOnDel] = useState('restrict');
  const [db, setDb] = useState(SEED);
  const [log, setLog] = useState([]);
  const lid = useRef(0);
  const say = (text, tone) => setLog((l) => [{ id: ++lid.current, text, tone }, ...l].slice(0, 6));
  const orphans = db.orders.filter((o) => o.user === null || !db.users.some((u) => u.id === o.user));
  const dupes = db.users.length - new Set(db.users.map((u) => u.email)).size;
  const act = {
    badOrder: () => {
      if (fk) return say('✗ INSERT order(user_id=99) rejected: foreign key violation — user 99 does not exist', 'ok');
      setDb((d) => ({ ...d, orders: [...d.orders, { id: d.next, user: 99 }], next: d.next + 1 })); say('INSERT accepted… but the order belongs to nobody (orphan)', 'bad');
    },
    delUser: () => {
      if (!db.users.some((u) => u.id === 1)) return say('user 1 is already gone', '');
      if (fk && onDel === 'restrict') return say('✗ DELETE user 1 rejected: orders still reference it (RESTRICT)', 'ok');
      setDb((d) => ({ ...d, users: d.users.filter((u) => u.id !== 1), orders: fk && onDel === 'cascade' ? d.orders.filter((o) => o.user !== 1) : d.orders.map((o) => (o.user === 1 ? { ...o, user: fk && onDel === 'null' ? null : 1 } : o)) }));
      say(fk ? (onDel === 'cascade' ? 'DELETE user 1 → CASCADE also deleted their orders (intentional, but dangerous!)' : 'DELETE user 1 → orders kept with user_id = NULL (SET NULL)') : 'DELETE accepted… their orders now point at a user that no longer exists', fk ? 'warn' : 'bad');
    },
    dupEmail: () => {
      if (uq && db.users.some((u) => u.email === 'ann@x.io')) return say('✗ INSERT rejected: duplicate key — email ann@x.io already exists (UNIQUE)', 'ok');
      setDb((d) => ({ ...d, users: [...d.users, { id: d.nextU, email: 'ann@x.io' }], nextU: d.nextU + 1 })); say('INSERT accepted — now two accounts share one email; “forgot password” is ambiguous', 'bad');
    },
  };
  return (
    <Demo
      stage={
        <>
          <div className="pb-two">
            <div className="x-box"><b>users</b><table className="pb-table x-db"><tbody>{db.users.map((u) => <tr key={u.id}><td>{u.id}</td><td className={db.users.filter((x) => x.email === u.email).length > 1 ? 'bad' : ''}>{u.email}</td></tr>)}</tbody></table></div>
            <div className="x-box"><b>orders</b><table className="pb-table x-db"><tbody>{db.orders.map((o) => <tr key={o.id}><td>#{o.id}</td><td className={o.user === null || !db.users.some((u) => u.id === o.user) ? 'bad' : ''}>user_id = {o.user === null ? 'NULL' : o.user}</td></tr>)}</tbody></table></div>
          </div>
          <KV items={[{ k: 'Orphan orders', v: orphans.length, tone: orphans.length ? 'bad' : 'ok' }, { k: 'Duplicate emails', v: dupes, tone: dupes ? 'bad' : 'ok' }]} />
          <Log items={log} />
        </>
      }
      controls={
        <>
          <Check label="FOREIGN KEY orders.user_id → users.id" checked={fk} onChange={setFk} />
          <Seg label="ON DELETE" value={onDel} onChange={setOnDel} options={[{ v: 'restrict', l: 'RESTRICT' }, { v: 'cascade', l: 'CASCADE' }, { v: 'null', l: 'SET NULL' }]} />
          <Check label="UNIQUE (users.email)" checked={uq} onChange={setUq} />
          <div className="pb-col">
            <Btn onClick={act.badOrder}>➕ Order for user 99</Btn>
            <Btn onClick={act.delUser}>🗑 Delete user 1</Btn>
            <Btn onClick={act.dupEmail}>➕ Sign up ann@x.io again</Btn>
            <Btn onClick={() => { setDb(SEED); setLog([]); }}>↺ Reset data</Btn>
          </div>
        </>
      }
      note="Application code has bugs, races and other services writing to the same tables; the database is the last line of defence. Constraints make invalid states impossible instead of merely unlikely — and a UNIQUE constraint is the simplest race-proof way to enforce uniqueness."
    />
  );
}

/* =====================================================================
   50 · Partitioning
   ===================================================================== */
const SCHEMES = {
  range: { l: 'Range (by month)', n: 12, label: (i) => 'JFMAMJJASOND'[i], key: 'date' },
  hash: { l: 'Hash (by user_id)', n: 8, label: (i) => `h${i}`, key: 'user' },
  list: { l: 'List (by region)', n: 4, label: (i) => ['US', 'EU', 'IN', 'AP'][i], key: 'region' },
};
const QUERIES = [{ v: 'date', l: 'a month' }, { v: 'user', l: 'a user' }, { v: 'region', l: 'a region' }, { v: 'none', l: 'no filter' }];

export function PartitionDemo() {
  const [scheme, setScheme] = useState('range');
  const [q, setQ] = useState('date');
  const [rowsM, setRowsM] = useState(240);
  const [target, setTarget] = useState(6);
  const [flash, setFlash] = useState(0);
  const [msg, setMsg] = useState('');
  const sc = SCHEMES[scheme];
  const t = target % sc.n;
  const pruned = sc.key === q;
  const scanned = pruned ? 1 : sc.n;
  const rowsScanned = (rowsM / sc.n) * scanned;
  useEffect(() => { setFlash(0); }, [scheme, q, target]);
  useTick(() => setFlash((x) => x + 1), 120, flash < sc.n + 1);
  const lit = (i) => (pruned ? i === t : i < flash);
  const archive = (how) => setMsg(how === 'drop' ? (scheme !== 'range' ? 'January rows are spread across the partitions, so there is no January partition to drop: you would have to DELETE them.' : `DROP TABLE orders_2024_01 (the January partition) → a metadata change that takes milliseconds. ${rowsM / 12}M rows gone at once.`) : `DELETE … WHERE month = 1 → scans and logs ${rowsM / 12}M rows: ~${Math.round((rowsM / 12) * 4)} s, bloats the table, needs VACUUM.`);
  return (
    <Demo
      stage={
        <>
          <p className="pb-hintline">orders table split into <b>{sc.n} partitions</b> — {sc.l}. Click one to choose which value the query looks for.</p>
          <div className="x-grid" style={{ gridTemplateColumns: `repeat(${Math.min(sc.n, 12)}, 1fr)`, gap: 6 }}>
            {Array.from({ length: sc.n }, (_, i) => (
              <button key={i} onClick={() => setTarget(i)} className="pb-btn small" style={{ aspectRatio: 'auto', padding: '14px 0', background: lit(i) ? (pruned ? 'rgba(61,220,132,.35)' : 'rgba(76,201,240,.35)') : undefined, outline: i === t ? '2px solid #ffb347' : 'none' }}>{sc.label(i)}</button>
            ))}
          </div>
          <pre className="x-mono">SELECT … FROM orders{'\n'}{q === 'none' ? '-- no WHERE on the partition key' : `WHERE ${q === 'date' ? `created_at >= '2024-${String(t + 1).padStart(2, '0')}-01' AND created_at < '${t === 11 ? '2025-01' : `2024-${String(t + 2).padStart(2, '0')}`}-01'` : q === 'user' ? 'user_id = 42' : `region = '${scheme === 'list' ? sc.label(t) : 'EU'}'`};`}</pre>
          <p className={`pb-verdict ${pruned ? 'ok' : 'warn'}`}>{pruned ? `✅ Partition pruning: only 1 of ${sc.n} partitions is read.` : `⚠ The filter doesn’t use the partition key (${sc.key}) — all ${sc.n} partitions are scanned.`}</p>
          {msg && <p className="pb-note">{msg}</p>}
        </>
      }
      controls={
        <>
          <Seg label="Partition scheme" value={scheme} onChange={(v) => { setScheme(v); setMsg(''); }} options={Object.entries(SCHEMES).map(([v, s]) => ({ v, l: s.l.split(' ')[0] }))} />
          <Seg label="Query filters by" value={q} onChange={setQ} options={QUERIES} />
          <Slider label="Table size" value={rowsM} min={24} max={960} step={24} onChange={setRowsM} fmt={(v) => `${v}M rows`} />
          <Btn onClick={() => archive('drop')}>🗃 Archive Jan: drop the partition</Btn>
          <Btn onClick={() => archive('del')}>🐌 Archive Jan: DELETE rows</Btn>
        </>
      }
      stats={<>
        <Stat label="Partitions scanned" value={`${scanned} / ${sc.n}`} tone={pruned ? 'ok' : 'warn'} />
        <Stat label="Rows read" value={`${fmtN(rowsScanned * 1e6)}`} tone={pruned ? 'ok' : 'bad'} sub={`of ${rowsM}M`} />
        <Stat label="Approx query time" value={fmtMs(rowsScanned * 4)} tone={rowsScanned < 40 ? 'ok' : 'warn'} />
      </>}
      note="Partitioning splits one logical table into physical pieces on the same server, so queries that filter on the partition key skip the rest (pruning) and old data is removed by dropping a partition instead of deleting millions of rows. It is not sharding — that spreads pieces across servers."
    />
  );
}
/* =====================================================================
   53 · Reverse proxy
   ===================================================================== */
export function ProxyDemo() {
  const W = 10;
  const [proxy, setProxy] = useState(true);
  const [cache, setCache] = useState(true);
  const [buf, setBuf] = useState(true);
  const [rps, setRps] = useState(40);
  const [slow, setSlow] = useState(25);
  const S = useRef({ jobs: [], acc: 0, win: [], r: rng(11) });
  const [v, setV] = useState({ busy: 0, win: [], edge: 0 });
  const P = useRef({}); P.current = { proxy, cache, buf, rps, slow };
  useTick(() => {
    const s = S.current; const p = P.current;
    s.jobs.forEach((j) => { j.rem -= 0.1; }); s.jobs = s.jobs.filter((j) => j.rem > 0);
    s.acc += p.rps / 10; const t = { ok: 0, rej: 0, edge: 0 };
    while (s.acc >= 1) {
      s.acc -= 1;
      const isStatic = s.r() < 0.6; const isSlow = s.r() * 100 < p.slow;
      if (p.proxy && p.cache && isStatic && s.r() < 0.95) { t.edge += 1; continue; }
      const hold = (isStatic ? 0.05 : 0.2) + (isSlow && !(p.proxy && p.buf) ? 1.6 : 0);
      if (s.jobs.length < W) { s.jobs.push({ rem: hold, slow: isSlow && !(p.proxy && p.buf) }); t.ok += 1; } else t.rej += 1;
    }
    s.win.push(t); if (s.win.length > 30) s.win.shift();
    setV({ busy: s.jobs.length, slots: s.jobs.map((j) => j.slow), win: s.win.slice() });
  }, 100);
  const ok = v.win.reduce((a, w) => a + w.ok, 0); const rej = v.win.reduce((a, w) => a + w.rej, 0); const edge = v.win.reduce((a, w) => a + w.edge, 0);
  const total = ok + rej + edge || 1;
  const slots = Array.from({ length: W }, (_, i) => (v.slots ? v.slots[i] : undefined));
  return (
    <Demo
      stage={
        <>
          <div className="x-row3">
            <div className="x-box"><b>🌍 Clients</b>{rps} req/s · {slow}% on slow mobile links</div>
            <div className={`x-box ${proxy ? 'ok' : ''}`}><b>🛡 Reverse proxy</b>{proxy ? `${cache ? 'caches static · ' : ''}${buf ? 'buffers slow clients' : 'pass-through'}` : 'absent'}</div>
            <div className={`x-box ${rej / total > 0.05 ? 'bad' : ''}`}><b>🖥 App server ({W} workers)</b><div className="pb-slots big">{slots.map((s, i) => <i key={i} className={s === undefined ? '' : s ? 'rev' : 'busy'} />)}</div></div>
          </div>
          <p className="pb-legend-line"><i className="lt" /> worker busy with a normal request &nbsp; <i style={{ background: '#b57bff' }} /> worker pinned by a slow client</p>
          <Meter value={rej / total} max={1} tone="bad" label="Requests rejected (503) last 3 s" right={`${Math.round((rej / total) * 100)}%`} />
        </>
      }
      controls={
        <>
          <Check label="Put a reverse proxy in front" checked={proxy} onChange={setProxy} hint="nginx / HAProxy / Envoy / CloudFront" />
          <Check label="Cache static files at the proxy" checked={cache} onChange={setCache} disabled={!proxy} />
          <Check label="Buffer responses for slow clients" checked={buf} onChange={setBuf} disabled={!proxy} />
          <Slider label="Traffic" value={rps} min={10} max={120} step={5} onChange={setRps} fmt={(x) => `${x}/s`} />
          <Slider label="Slow clients" value={slow} min={0} max={80} step={5} onChange={setSlow} fmt={(x) => `${x}%`} />
        </>
      }
      stats={<>
        <Stat label="Served by the proxy alone" value={`${Math.round((edge / total) * 100)}%`} tone="ok" sub="never touched the app" />
        <Stat label="Workers busy" value={`${v.busy} / ${W}`} tone={v.busy >= W ? 'bad' : v.busy > 7 ? 'warn' : 'ok'} />
      </>}
      note="A reverse proxy sits in front of your servers and speaks to the internet on their behalf: TLS termination, caching, compression, routing by path, rate limits, and hiding the backend. The classic win: it absorbs slow clients so a precious app worker isn’t tied up trickling bytes to a phone on 2G."
    />
  );
}

/* =====================================================================
   55 · Background workers & job scheduling
   ===================================================================== */
const HORIZON = 60;
function schedule({ inst, lock, guard, every, dur, crash }) {
  const runs = []; const CR = 25;
  const crashT = crash ? CR : Infinity;
  let globalEnd = -1; const selfEnd = Array(inst).fill(-1);
  for (let f = every; f <= HORIZON; f += every) {
    const alive = Array.from({ length: inst }, (_, i) => i).filter((i) => !(i === 0 && f + i * 0.15 >= crashT));
    const who = lock ? alive.slice(0, 1) : alive;
    who.forEach((i) => {
      const s = f + i * 0.15;
      const busy = lock ? globalEnd > s : selfEnd[i] > s;
      if (guard && busy) { runs.push({ i, s, e: s + 0.6, kind: 'skip' }); return; }
      let e = s + dur; let kind = 'ok';
      if (i === 0 && e > crashT && s < crashT) { e = crashT; kind = 'crash'; }
      runs.push({ i, s, e, kind, f });
      if (lock) globalEnd = e; selfEnd[i] = e;
    });
    if (lock && alive.length === 0) runs.push({ i: 0, s: f, e: f + 0.6, kind: 'missed', f });
  }
  const real = runs.filter((r) => r.kind === 'ok' || r.kind === 'crash');
  const bySlot = {}; real.forEach((r) => { bySlot[r.f] = (bySlot[r.f] || 0) + 1; });
  const dup = Object.values(bySlot).reduce((a, n) => a + Math.max(0, n - 1), 0);
  let maxc = 0; real.forEach((a) => { maxc = Math.max(maxc, real.filter((b) => b.s <= a.s && b.e > a.s).length); });
  const done = real.filter((r) => r.kind === 'ok'); const slots = new Set(done.map((r) => r.f)).size;
  return { runs, dup, maxc, expected: Math.floor(HORIZON / every), slots };
}

export function SchedulerDemo() {
  const [inst, setInst] = useState(3);
  const [lock, setLock] = useState(false);
  const [guard, setGuard] = useState(false);
  const [every, setEvery] = useState(10);
  const [dur, setDur] = useState(6);
  const [crash, setCrash] = useState(false);
  const [t, setT] = useState(0);
  useTick(() => setT((x) => (x >= HORIZON + 4 ? 0 : x + 0.5)), 100);
  const r = schedule({ inst, lock, guard, every, dur, crash });
  const W = 640; const X = (s) => 36 + (s / HORIZON) * (W - 46); const H = 30 + inst * 30;
  const col = { ok: '#3ddc84', crash: '#ff3b4e', skip: 'rgba(255,255,255,.3)', missed: '#ff3b4e' };
  return (
    <Demo
      stage={
        <>
          <p className="pb-hintline">A “send invoices” job should run <b>once</b> every {every}s. You run {inst} app instances for availability — and each has its own scheduler.</p>
          <svg viewBox={`0 0 ${W} ${H}`} className="pb-chart" style={{ width: '100%' }}>
            {Array.from({ length: Math.floor(HORIZON / every) }, (_, k) => <g key={k}><line x1={X((k + 1) * every)} x2={X((k + 1) * every)} y1="10" y2={H - 6} stroke="rgba(255,255,255,.18)" strokeDasharray="3 4" /><text x={X((k + 1) * every)} y="9" textAnchor="middle" className="tick">⏰</text></g>)}
            {Array.from({ length: inst }, (_, i) => <text key={i} x="2" y={34 + i * 30} className="tick">inst {i + 1}</text>)}
            {r.runs.map((x, k) => <rect key={k} x={X(x.s)} y={22 + x.i * 30} width={Math.max(3, X(x.e) - X(x.s))} height="18" rx="4" fill={col[x.kind]} opacity={x.s <= t ? 1 : 0.18} />)}
            {crash && <text x={X(25)} y={H - 8} fill="#ff6b7a" className="tick" textAnchor="middle">💥 instance 1 dies</text>}
            <line x1={X(Math.min(t, HORIZON))} x2={X(Math.min(t, HORIZON))} y1="10" y2={H - 6} stroke="#4cc9f0" strokeWidth="2" />
          </svg>
          <Legend items={[{ label: 'job run', color: '#3ddc84' }, { label: 'killed mid-run', color: '#ff3b4e' }, { label: 'skipped', color: 'rgba(255,255,255,.4)' }]} />
        </>
      }
      controls={
        <>
          <Slider label="App instances" value={inst} min={1} max={4} onChange={setInst} />
          <Check label="Distributed lock (one winner per tick)" checked={lock} onChange={setLock} hint="Redis SET NX / DB row / etcd lease" />
          <Check label="Skip if previous run still going" checked={guard} onChange={setGuard} />
          <Slider label="Run every" value={every} min={5} max={20} onChange={setEvery} fmt={(x) => `${x}s`} />
          <Slider label="Job duration" value={dur} min={1} max={25} onChange={setDur} fmt={(x) => `${x}s`} />
          <Check label="Instance 1 crashes at 25 s" checked={crash} onChange={setCrash} />
        </>
      }
      stats={<>
        <Stat label="Duplicate runs" value={r.dup} tone={r.dup ? 'bad' : 'ok'} sub="customers invoiced twice" />
        <Stat label="Max concurrent copies" value={r.maxc} tone={r.maxc > 1 ? 'bad' : 'ok'} />
        <Stat label="Slots completed" value={`${r.slots} / ${r.expected}`} tone={r.slots < r.expected ? 'warn' : 'ok'} />
      </>}
      note="Scale a cron-in-the-app to N instances and the job runs N times. Either run the scheduler as one dedicated process, or let every instance try but take a distributed lock so exactly one wins — and keep other instances ready to take over if it dies. Put the real work on queue workers so a slow job never blocks the scheduler."
    />
  );
}

/* =====================================================================
   56 · Webhook verification
   ===================================================================== */
const sign = (secret, ts, body) => hash32(`${secret}:${ts}.${body}`).toString(16).padStart(8, '0') + hash32(`${body}.${ts}:${secret}`).toString(16).padStart(8, '0');
export function WebhookVerifyDemo() {
  const SECRET = 'whsec_demo_9f2';
  const [verify, setVerify] = useState(true);
  const [fresh, setFresh] = useState(true);
  const [dedupe, setDedupe] = useState(true);
  const S = useRef({ clock: 100, id: 0, seen: new Set(), captured: null });
  const [paid, setPaid] = useState({ real: 0, fake: 0 });
  const [log, setLog] = useState([]); const lid = useRef(0);
  const [last, setLast] = useState(null);
  const handle = (ev, kind) => {
    const s = S.current; let res;
    if (verify && ev.sig !== sign(SECRET, ev.ts, ev.body)) res = { ok: false, why: 'signature mismatch — not from the provider' };
    else if (fresh && s.clock - ev.ts > 5) res = { ok: false, why: `timestamp is ${s.clock - ev.ts} min old (tolerance 5) — replay` };
    else if (dedupe && s.seen.has(ev.id)) res = { ok: true, why: `event ${ev.id} already processed — acknowledged, not re-applied`, skip: true };
    else { s.seen.add(ev.id); res = { ok: true, why: 'accepted → order marked PAID' }; setPaid((p) => (kind === 'genuine' ? { ...p, real: p.real + 1 } : { ...p, fake: p.fake + 1 })); }
    setLast(ev); setLog((l) => [{ id: ++lid.current, tone: res.ok ? (res.skip || kind === 'genuine' ? '' : 'bad') : 'ok', text: `${{ genuine: 'Genuine', forged: 'Forged', replay: 'Replayed', tamper: 'Tampered' }[kind]} event → ${res.ok ? '200' : '401'}: ${res.why}${res.ok && !res.skip && kind !== 'genuine' ? ' ⚠ ATTACK SUCCEEDED' : ''}` }, ...l].slice(0, 6));
  };
  const mk = (amount) => { const s = S.current; s.id += 1; const ts = s.clock; const body = JSON.stringify({ id: `evt_${s.id}`, type: 'payment.succeeded', amount }); return { id: `evt_${s.id}`, ts, body, sig: sign(SECRET, ts, body) }; };
  const genuine = () => { const e = mk(10); S.current.captured = e; handle(e, 'genuine'); };
  const forged = () => { const s = S.current; s.id += 1; const body = JSON.stringify({ id: `evt_${s.id}`, type: 'payment.succeeded', amount: 1000 }); handle({ id: `evt_${s.id}`, ts: s.clock, body, sig: 'deadbeefdeadbeef' }, 'forged'); };
  const tamper = () => { const e = mk(10); const body = e.body.replace('"amount":10', '"amount":1000'); handle({ ...e, body }, 'tamper'); };
  const replay = () => { const s = S.current; if (!s.captured) { setLog((l) => [{ id: ++lid.current, text: 'Send a genuine event first — the attacker needs something to capture.' }, ...l].slice(0, 6)); return; } s.clock += 10; handle(s.captured, 'replay'); };
  return (
    <Demo
      stage={
        <>
          <pre className="x-mono">{last ? `POST /webhooks/payments\nX-Signature: ${last.sig}\nX-Timestamp: ${last.ts}\n\n${last.body}` : '-- pick an attacker move on the right →'}</pre>
          <KV items={[{ k: 'Real payments recorded', v: paid.real, tone: 'ok' }, { k: 'Fake / duplicate credited', v: paid.fake, tone: paid.fake ? 'bad' : 'ok' }]} />
          <Log items={log} />
        </>
      }
      controls={
        <>
          <Check label="Verify HMAC signature" checked={verify} onChange={setVerify} hint="HMAC(secret, timestamp + body)" />
          <Check label="Reject old timestamps (> 5 min)" checked={fresh} onChange={setFresh} />
          <Check label="De-duplicate by event id" checked={dedupe} onChange={setDedupe} />
          <div className="pb-col">
            <Btn tone="primary" onClick={genuine}>✅ Provider sends a real event</Btn>
            <Btn tone="danger" onClick={forged}>🕵 Attacker forges an event</Btn>
            <Btn tone="danger" onClick={tamper}>✏ Attacker edits amount 10 → 1000</Btn>
            <Btn tone="danger" onClick={replay}>🔁 Attacker replays a captured event</Btn>
          </div>
        </>
      }
      note="A webhook URL is public: anyone can POST to it. The provider signs each delivery with a shared secret; you recompute the HMAC over the raw body and compare in constant time. A signed timestamp stops replays, and the event id makes processing idempotent. (This demo uses a toy hash, real systems use HMAC-SHA256.)"
    />
  );
}

/* =====================================================================
   57 · Webhook delivery & retries
   ===================================================================== */
const POLICIES = { none: [], fixed: [5, 5, 5], exp: [2, 4, 8, 16, 32] };
function deliver({ policy, fail, outage, ackLoss, dedupe }) {
  const r = rng(21); const events = []; let dupes = 0; let lost = 0; let attemptsSum = 0; let delivered = 0;
  for (let e = 0; e < 14; e++) {
    const t0 = e * 3; const delays = POLICIES[policy]; const at = [];
    let t = t0; let processed = 0; let acked = false;
    for (let k = 0; k <= delays.length && !acked; k++) {
      const down = outage && t >= 12 && t < 32;
      let res = 'fail';
      if (!down && r() * 100 >= fail) { processed += dedupe && processed ? 0 : 1; res = r() * 100 < ackLoss ? 'noack' : 'ok'; if (res === 'ok') acked = true; }
      else if (!down) res = 'fail';
      at.push({ t, res });
      t += delays[k] ?? 0;
    }
    const lostE = processed === 0;
    if (lostE) lost += 1; else delivered += 1; if (processed > 1) dupes += processed - 1;
    attemptsSum += at.length; events.push({ e, at, lostE, processed });
  }
  return { events, dupes, lost, delivered, avg: attemptsSum / 14 };
}

export function WebhookRetryDemo() {
  const [policy, setPolicy] = useState('exp');
  const [fail, setFail] = useState(15);
  const [outage, setOutage] = useState(true);
  const [ack, setAck] = useState(15);
  const [dedupe, setDedupe] = useState(false);
  const [now, setNow] = useState(0);
  const d = deliver({ policy, fail, outage, ackLoss: ack, dedupe });
  useTick(() => setNow((x) => (x >= 80 ? 0 : x + 1)), 150);
  const W = 640; const X = (t) => 34 + (t / 80) * (W - 44);
  const col = { ok: '#3ddc84', fail: '#ff3b4e', noack: '#f5c542' };
  return (
    <Demo
      stage={
        <>
          <p className="pb-hintline">14 events are sent, one every 3 s. Your endpoint {outage ? <b>is down from 12 s to 32 s</b> : 'stays up'} and flakes {fail}% of the time.</p>
          <svg viewBox={`0 0 ${W} ${14 * 16 + 18}`} className="pb-chart" style={{ width: '100%' }}>
            {outage && <rect x={X(12)} y="0" width={X(32) - X(12)} height={14 * 16 + 4} fill="rgba(255,59,78,.12)" />}
            {d.events.map((ev) => (
              <g key={ev.e}>
                <text x="2" y={ev.e * 16 + 13} className="tick">evt {ev.e + 1}</text>
                <line x1={X(ev.at[0].t)} x2={X(ev.at[ev.at.length - 1].t)} y1={ev.e * 16 + 9} y2={ev.e * 16 + 9} stroke="rgba(255,255,255,.2)" />
                {ev.at.map((a, k) => <circle key={k} cx={X(a.t)} cy={ev.e * 16 + 9} r="5" fill={col[a.res]} opacity={a.t <= now ? 1 : 0.15} />)}
                {ev.lostE && <text x={X(ev.at[ev.at.length - 1].t) + 10} y={ev.e * 16 + 13} fill="#ff6b7a" className="tick">LOST</text>}
                {ev.processed > 1 && <text x={X(ev.at[ev.at.length - 1].t) + 10} y={ev.e * 16 + 13} fill="#f5c542" className="tick">processed ×{ev.processed}</text>}
              </g>
            ))}
            <line x1={X(now)} x2={X(now)} y1="0" y2={14 * 16 + 4} stroke="#4cc9f0" strokeWidth="2" />
          </svg>
          <Legend items={[{ label: '2xx — delivered', color: '#3ddc84' }, { label: 'error / timeout', color: '#ff3b4e' }, { label: 'processed but ack lost', color: '#f5c542' }]} />
        </>
      }
      controls={
        <>
          <Seg label="Sender’s retry policy" value={policy} onChange={setPolicy} options={[{ v: 'none', l: 'No retries' }, { v: 'fixed', l: '3 × every 5s' }, { v: 'exp', l: 'Exponential' }]} />
          <Slider label="Endpoint error rate" value={fail} min={0} max={60} step={5} onChange={setFail} fmt={(x) => `${x}%`} />
          <Slider label="Response lost in transit" value={ack} min={0} max={50} step={5} onChange={setAck} fmt={(x) => `${x}%`} hint="Processed, but the 200 never arrived." />
          <Check label="Endpoint outage (12–32 s)" checked={outage} onChange={setOutage} />
          <Check label="Receiver de-duplicates by event id" checked={dedupe} onChange={setDedupe} />
        </>
      }
      stats={<>
        <Stat label="Events delivered" value={`${d.delivered} / 14`} tone={d.lost ? 'bad' : 'ok'} />
        <Stat label="Lost for good" value={d.lost} tone={d.lost ? 'bad' : 'ok'} />
        <Stat label="Duplicate processing" value={d.dupes} tone={d.dupes ? 'bad' : 'ok'} sub="double shipments, double emails" />
        <Stat label="Avg attempts / event" value={d.avg.toFixed(1)} />
      </>}
      note="Delivery is at-least-once: most senders retry a non-2xx or timeout with exponential backoff (plus jitter), then give up on that event, and some disable an endpoint that keeps failing. Retries fix lost events but create duplicates — so respond 2xx fast, queue the real work, and de-duplicate by event id."
    />
  );
}

