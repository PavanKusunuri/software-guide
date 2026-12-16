import { useEffect, useMemo, useRef, useState } from 'react';
import { Demo, Slider, Seg, Check, Btn, Stat, Log, useTick, fmtMs, fmtN } from '../ui.jsx';
import { useSteps, StepBar, KV, Bars } from './xkit.jsx';

/* =====================================================================
   46 · N+1 queries
   ===================================================================== */
const STRATS = {
  n1: { l: 'N+1 (loop)', q: (n) => 1 + n, sql: (k, n) => (k === 0 ? 'SELECT * FROM posts LIMIT ' + n + ';' : `SELECT * FROM users WHERE id = ${100 + k};`) },
  join: { l: 'JOIN', q: () => 1, sql: (k, n) => `SELECT p.*, u.name FROM posts p JOIN users u ON u.id = p.user_id LIMIT ${n};` },
  batch: { l: 'Batch IN (…)', q: () => 2, sql: (k, n) => (k === 0 ? `SELECT * FROM posts LIMIT ${n};` : `SELECT * FROM users WHERE id IN (101, 102, … ${100 + n});`) },
};

export function NPlusOneDemo() {
  const [n, setN] = useState(30);
  const [rtt, setRtt] = useState(4);
  const [st, setSt] = useState('n1');
  const [p, setP] = useState(0);
  const [on, setOn] = useState(false);
  const total = STRATS[st].q(n);
  useTick(() => setP((x) => { const nx = Math.min(total, x + Math.max(1, Math.ceil(total / 24))); if (nx >= total) setOn(false); return nx; }), 70, on);
  const run = () => { setP(0); setOn(true); };
  const last = Array.from({ length: Math.min(4, p) }, (_, i) => p - 1 - i).filter((k) => k >= 0);
  const t = (q) => q * rtt + 2;
  return (
    <Demo
      stage={
        <>
          <p className="pb-hintline">Render a feed of <b>{n} posts</b>, each showing its author’s name. Every query costs one <b>{rtt} ms</b> network round trip.</p>
          <div className="pb-ctl-head"><span>{STRATS[st].l}: queries sent</span><b>{p} / {total}</b></div>
          <div className="pb-meter"><div className="pb-meter-track"><i className={total > 10 ? 'bad' : 'ok'} style={{ width: `${(p / total) * 100}%` }} /></div></div>
          <pre className="x-mono">{last.length ? last.map((k) => STRATS[st].sql(st === 'n1' || st === 'batch' ? Math.min(k, st === 'batch' ? 1 : k) : 0, n)).join('\n') : '-- press “Load page” to watch the queries fly'}</pre>
          <Bars rows={Object.entries(STRATS).map(([k, s]) => ({ label: s.l, value: t(s.q(n)), text: `${s.q(n)} q · ${fmtMs(t(s.q(n)))}`, tone: k === 'n1' ? 'bad' : 'ok' }))} />
        </>
      }
      controls={
        <>
          <Seg label="Loading strategy" value={st} onChange={(v) => { setSt(v); setP(0); setOn(false); }} options={Object.entries(STRATS).map(([v, s]) => ({ v, l: s.l }))} />
          <Slider label="Posts on the page" value={n} min={5} max={100} step={5} onChange={(v) => { setN(v); setP(0); setOn(false); }} />
          <Slider label="Round-trip per query" value={rtt} min={1} max={20} onChange={setRtt} fmt={(v) => `${v} ms`} />
          <Btn tone="primary" onClick={run}>▶ Load page</Btn>
        </>
      }
      stats={<>
        <Stat label="Queries" value={total} tone={total > 10 ? 'bad' : 'ok'} />
        <Stat label="DB time on the wire" value={fmtMs(t(total))} tone={t(total) > 100 ? 'bad' : 'ok'} />
      </>}
      note="Each query is cheap — it’s the count that kills you. The ORM quietly fires one query per row as you loop. Ask for the related rows up front (JOIN / eager loading) or batch the ids, and 31 queries become 1–2. It also scales with traffic: 1,000 users × 31 queries hammers the database."
    />
  );
}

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
  const covering = usable && !star && idx;
  const scanned = usable ? f.match : rows;
  const ms = usable ? 0.04 + f.match * (covering ? 0.002 : 0.012) : rows * 0.00035 + 0.1;
  const node = usable ? (covering ? 'Index Only Scan' : 'Index Scan') : 'Seq Scan';
  const key = [form, idx, fx, rows, star].join();
  useEffect(() => { setSweep(0); }, [key]);
  useTick(() => setSweep((x) => Math.min(100, x + (usable ? 50 : 4))), 50, sweep < 100);
  const cells = 100;
  const plan = `${node} on users${usable ? ` using ${form === 'func' ? 'users_lower_email_idx' : 'users_email_idx'}` : ''}  (actual rows=${fmtN(f.match)})\n  ${usable ? `Index Cond: (${f.sql.replace('WHERE ', '')})` : `Filter: (${f.sql.replace('WHERE ', '')})\n  Rows Removed by Filter: ${fmtN(Math.max(0, rows - f.match))}`}\nRows examined: ${fmtN(scanned)}\nExecution Time: ${ms < 10 ? ms.toFixed(2) : Math.round(ms)} ms`;
  const tip = usable ? (covering ? '✅ Index-only scan: the answer is in the index, the table is never touched.' : '✅ The planner uses the index.') : form === 'func' ? '⚠ Wrapping the column in a function hides it from a plain index. Add an expression index on LOWER(email), or store it lower-cased.' : form === 'like' ? '⚠ A leading wildcard can’t use a B-tree — it can’t know where to start. Consider trigram / full-text search.' : '⚠ No usable index → every row is read. Add one on the filtered column.';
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
      note="Application code has bugs, races and other services writing to the same tables; the database is the last line of defence. Constraints make invalid states impossible instead of merely unlikely — and a UNIQUE constraint is the only race-proof way to enforce uniqueness."
    />
  );
}

/* =====================================================================
   49 · Zero-downtime migrations (expand / contract)
   ===================================================================== */
function migPlan(strategy, op, rowsM) {
  const bf = Math.max(1, Math.round(rowsM * 0.6));
  const rewrite = op === 'type' ? Math.round(rowsM * 1.8) : 0;
  if (strategy === 'big') {
    return [
      { t: 'Today', sql: '-- app v1 reads & writes users.name', cols: ['name'], v1: 100, v2: 0, err: 0, lock: 0, d: 'Healthy. Both schema and code agree.' },
      { t: 'Run the ALTER', sql: op === 'rename' ? 'ALTER TABLE users RENAME COLUMN name TO full_name;' : 'ALTER TABLE users ALTER COLUMN name TYPE varchar(80);', cols: ['full_name'], v1: 100, v2: 0, err: 100, lock: rewrite, d: op === 'rename' ? 'The column vanished under app v1 — every request now fails until v2 is deployed.' : `The whole table is rewritten under an exclusive lock: writes blocked ~${rewrite}s while v1 keeps serving.` },
      { t: 'Roll out app v2', sql: '-- deploy v2 (reads full_name)', cols: ['full_name'], v1: 50, v2: 50, err: 50, lock: 0, d: 'Rolling deploy: half the pods are still v1 and still broken.' },
      { t: 'Done (after the pain)', sql: '-- v2 everywhere', cols: ['full_name'], v1: 0, v2: 100, err: 0, lock: 0, d: 'Works, but users saw errors — and a rollback is now impossible without another outage.' },
    ];
  }
  return [
    { t: 'Today', sql: '-- app v1 reads & writes users.name', cols: ['name'], v1: 100, v2: 0, err: 0, lock: 0, d: 'Healthy.' },
    { t: '1 · Expand', sql: 'ALTER TABLE users ADD COLUMN full_name varchar(80) NULL;', cols: ['name', 'full_name'], v1: 100, v2: 0, err: 0, lock: 0, d: 'Adding a nullable column is instant and invisible to v1.' },
    { t: '2 · Dual-write (deploy v2)', sql: '-- v2 writes BOTH name and full_name, reads name', cols: ['name', 'full_name'], v1: 40, v2: 60, err: 0, lock: 0, d: 'v1 and v2 coexist safely during the rolling deploy.' },
    { t: '3 · Backfill', sql: 'UPDATE users SET full_name = name WHERE full_name IS NULL  -- in batches of 5,000', cols: ['name', 'full_name'], v1: 0, v2: 100, err: 0, lock: 0, d: `Copy old rows in small batches (~${bf}s for ${rowsM}M rows) so no long lock is ever held.` },
    { t: '4 · Switch reads', sql: '-- v2.1 reads full_name (still dual-writes)', cols: ['name', 'full_name'], v1: 0, v2: 100, err: 0, lock: 0, d: 'If anything looks wrong, roll back the code — the old column is still current.' },
    { t: '5 · Contract', sql: 'ALTER TABLE users DROP COLUMN name;', cols: ['full_name'], v1: 0, v2: 100, err: 0, lock: 0, d: 'Only now, when nothing reads it, drop the old column.' },
  ];
}

export function MigrationDemo() {
  const [strategy, setStrategy] = useState('expand');
  const [op, setOp] = useState('rename');
  const [rows, setRows] = useState(50);
  const plan = migPlan(strategy, op, rows);
  const s = useSteps(plan.length, 1500);
  const k = Math.max(0, s.i - 1);
  const ph = plan[k];
  const peakErr = Math.max(...plan.slice(0, k + 1).map((p) => p.err));
  const locked = plan.slice(0, k + 1).reduce((x, p) => x + p.lock, 0);
  return (
    <Demo
      stage={
        <>
          <div className="x-row4">{plan.map((p, i) => <div key={p.t} className={`x-box ${i === k ? (p.err ? 'bad' : 'ok') : ''}`} style={{ opacity: i <= k ? 1 : 0.4 }}><b>{i + 1 > 0 ? p.t : ''}</b></div>)}</div>
          <pre className="x-mono">{ph.sql}</pre>
          <div className="x-row3">
            <div className="x-box"><b>Table columns</b>{ph.cols.map((c) => <code key={c} style={{ marginRight: 6 }}>{c}</code>)}</div>
            <div className="x-box"><b>Traffic on app v1 / v2</b>{ph.v1}% / {ph.v2}%</div>
            <div className={`x-box ${ph.err ? 'bad' : 'ok'}`}><b>Request errors</b>{ph.err}%</div>
          </div>
          <p className={`pb-verdict ${ph.err || ph.lock ? 'bad' : 'ok'}`}>{ph.d}</p>
        </>
      }
      controls={
        <>
          <Seg label="Strategy" value={strategy} onChange={(v) => { setStrategy(v); s.reset(); }} options={[{ v: 'big', l: 'One big ALTER' }, { v: 'expand', l: 'Expand / contract' }]} />
          <Seg label="Change" value={op} onChange={(v) => { setOp(v); s.reset(); }} options={[{ v: 'rename', l: 'Rename column' }, { v: 'type', l: 'Change type' }]} />
          <Slider label="Table size" value={rows} min={1} max={500} onChange={(v) => { setRows(v); s.reset(); }} fmt={(v) => `${v}M rows`} />
          <StepBar s={s} len={plan.length} label="▶ Migrate" />
        </>
      }
      stats={<>
        <Stat label="Peak error rate" value={`${peakErr}%`} tone={peakErr ? 'bad' : 'ok'} />
        <Stat label="Writes blocked" value={`${locked}s`} tone={locked ? 'bad' : 'ok'} />
        <Stat label="Rollback possible?" value={strategy === 'expand' ? 'yes, every step' : 'no'} tone={strategy === 'expand' ? 'ok' : 'bad'} />
      </>}
      note="The trick: never ship a schema change and the code that needs it at the same instant. Make every step backwards-compatible with the code that’s currently running — add, dual-write, backfill in batches, switch, then remove. More steps, zero downtime."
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
  const archive = (how) => setMsg(how === 'drop' ? `DROP PARTITION orders_2024_01 → metadata change, ~1 ms. ${rowsM / 12}M rows gone instantly.` : `DELETE … WHERE month = 1 → scans and logs ${rowsM / 12}M rows: ~${Math.round((rowsM / 12) * 4)} s, bloats the table, needs VACUUM.`);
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
          <pre className="x-mono">SELECT … FROM orders{'\n'}{q === 'none' ? '-- no WHERE on the partition key' : `WHERE ${q === 'date' ? "created_at >= '2024-" + String(t + 1).padStart(2, '0') + "-01'" : q === 'user' ? 'user_id = 42' : "region = 'EU'"};`}</pre>
          <p className={`pb-verdict ${pruned ? 'ok' : 'warn'}`}>{pruned ? `✅ Partition pruning: only 1 of ${sc.n} partitions is read.` : `⚠ The filter doesn’t use the partition key (${sc.key}) — all ${sc.n} partitions are scanned.`}</p>
          {msg && <p className="pb-note">{msg}</p>}
        </>
      }
      controls={
        <>
          <Seg label="Partition scheme" value={scheme} onChange={(v) => { setScheme(v); setMsg(''); }} options={Object.entries(SCHEMES).map(([v, s]) => ({ v, l: s.l.split(' ')[0] }))} />
          <Seg label="Query filters by" value={q} onChange={setQ} options={QUERIES} />
          <Slider label="Table size" value={rowsM} min={24} max={960} step={24} onChange={setRowsM} fmt={(v) => `${v}M rows`} />
          <Btn onClick={() => archive('drop')}>🗃 Archive Jan: DROP PARTITION</Btn>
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
