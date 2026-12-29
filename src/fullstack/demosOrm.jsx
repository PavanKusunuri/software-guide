import { useState } from 'react';
import { Demo, Seg, Check, Btn, Stat, Slider, Meter, fmtMs } from '../playbook/ui.jsx';
import { CodeBox, Verdict } from '../security/sx.jsx';
import { buildQuery, nPlusOne, migrationFiles, mismatch, migrate, columnsOf, RACE } from './logic.js';

/* ───────────── 01 · ORM basics ───────────── */
export function OrmDemo() {
  const [o, setO] = useState({ where: 'published', cols: 'all', sort: false, limit: 0, author: false });
  const set = (k) => (v) => setO((x) => ({ ...x, [k]: v }));
  const q = buildQuery(o);
  return (
    <Demo
      stage={<>
        <CodeBox label="What you write (Prisma)">{q.orm}</CodeBox>
        {q.sql.map((s, i) => <CodeBox key={i} label={`SQL query ${i + 1} the ORM sends (simplified)`}>{s}</CodeBox>)}
        {q.params.length > 0 && <CodeBox label="Bound parameters: sent separately, so no SQL injection" tone="ok">{JSON.stringify(q.params)}</CodeBox>}
        <CodeBox label={`What you get back: ${q.result.length} plain object${q.result.length === 1 ? '' : 's'}`}>{q.result.map((r) => JSON.stringify(r)).join('\n') || '[]'}</CodeBox>
      </>}
      controls={<>
        <Seg label="Filter" value={o.where} onChange={set('where')} options={[{ v: 'all', l: 'None' }, { v: 'published', l: 'Published' }, { v: 'popular', l: '100+ views' }]} />
        <Seg label="Columns" value={o.cols} onChange={set('cols')} options={[{ v: 'all', l: 'All' }, { v: 'title', l: 'Only title' }]} />
        <Seg label="Limit" value={o.limit} onChange={set('limit')} options={[{ v: 0, l: 'None' }, { v: 2, l: '2' }, { v: 3, l: '3' }]} />
        <Check label="Sort by views" checked={o.sort} onChange={set('sort')} />
        <Check label="Load the author too" checked={o.author} onChange={set('author')} hint="Follow the relation to another table." />
      </>}
      stats={<>
        <Stat label="SQL queries" value={q.sql.length} />
        <Stat label="Rows returned" value={q.result.length} />
        <Stat label="Limit set?" value={o.limit ? 'Yes' : 'No'} tone={o.limit ? 'ok' : 'warn'} sub={o.limit ? undefined : 'fine for 5 rows, not for 5 million'} />
      </>}
      note="Every option you change on the ORM call changes the SQL. If you cannot predict the SQL, turn on query logging and look."
    />
  );
}

/* ───────────── 02 · N+1 ───────────── */
const N1_MODES = [{ v: 'lazy', l: 'Query in a loop' }, { v: 'batch', l: 'Eager load (IN)' }, { v: 'join', l: 'JOIN' }];
export function NPlusOneDemo() {
  const [posts, setPosts] = useState(50);
  const [latency, setLatency] = useState(2);
  const [mode, setMode] = useState('lazy');
  const cur = nPlusOne({ posts, latency, mode });
  const worst = nPlusOne({ posts, latency, mode: 'lazy' }).ms;
  const head = mode === 'join'
    ? ['SELECT p.*, u.* FROM posts p JOIN users u ON u.id = p.author_id']
    : ['SELECT * FROM posts', ...(mode === 'batch' ? ['SELECT * FROM users WHERE id IN (1, 2, 3, …)'] : Array.from({ length: Math.min(posts, 5) }, (_, i) => `SELECT * FROM users WHERE id = ${i + 1}`))];
  const hidden = cur.queries - head.length;
  return (
    <Demo
      stage={<>
        <ul className="pb-log">
          {head.map((q, i) => <li key={q} className={mode === 'lazy' && i ? 'bad' : 'ok'}><code>{q}</code></li>)}
          {hidden > 0 && <li className="bad">… and {hidden} more queries that look almost the same</li>}
        </ul>
        {N1_MODES.map((m) => {
          const r = nPlusOne({ posts, latency, mode: m.v });
          return <Meter key={m.v} label={m.l} right={`${r.queries} ${r.queries === 1 ? 'query' : 'queries'} · ${fmtMs(r.ms)}`} value={r.ms} max={worst} tone={m.v === 'lazy' ? 'bad' : 'ok'} />;
        })}
      </>}
      controls={<>
        <Seg label="How do you load authors?" value={mode} onChange={setMode} options={N1_MODES} />
        <Slider label="Posts on the page" value={posts} onChange={setPosts} min={1} max={200} />
        <Slider label="Round trip to the database" value={latency} onChange={setLatency} min={0.2} max={20} step={0.2} fmt={(v) => `${v} ms`} hint="About 0.2 ms on your laptop, 1–2 ms in a data centre, more across regions." />
      </>}
      stats={<>
        <Stat label="Queries" value={cur.queries} tone={cur.queries > 10 ? 'bad' : 'ok'} />
        <Stat label="Time in database calls" value={fmtMs(cur.ms)} tone={cur.ms > 100 ? 'bad' : cur.ms > 30 ? 'warn' : 'ok'} />
        <Stat label="Growth" value={mode === 'lazy' ? '1 + N' : 'constant'} tone={mode === 'lazy' ? 'bad' : 'ok'} />
      </>}
      note="Set latency to 0.2 ms and N+1 looks harmless. That is why it passes on your laptop and hurts in production."
    />
  );
}

/* ───────────── 03 · Migrations ───────────── */
const ENVS = [{ id: 'dev', name: '💻 Your laptop' }, { id: 'staging', name: '🎭 Staging' }, { id: 'prod', name: '🚀 Production' }];
const startEnvs = () => { const f = migrationFiles(false); return { dev: f.slice(0, 4), staging: f.slice(0, 2), prod: f.slice(0, 1) }; };
export function MigrationDemo() {
  const [envs, setEnvs] = useState(startEnvs);
  const [edited, setEdited] = useState(false);
  const files = migrationFiles(edited);
  const bad = ENVS.map((e) => mismatch(envs[e.id], files));
  const schemas = new Set(ENVS.map((e) => columnsOf(envs[e.id]).join()));
  const pending = ENVS.filter((e) => envs[e.id].length < files.length).length;
  return (
    <Demo
      stage={<>
        <div className="fs-cards">
          {ENVS.map((e, i) => {
            const a = envs[e.id];
            return (
              <div key={e.id} className={`pb-card slim ${bad[i] ? 'danger' : ''}`}>
                <b>{e.name}</b>
                <ul className="fs-migs">
                  {files.map((f, k) => <li key={f.id} className={a[k] ? (a[k].sum === f.sum ? 'ok' : 'bad') : 'dim'}>{a[k] ? (a[k].sum === f.sum ? '✓' : '✘') : '○'} {f.id}</li>)}
                </ul>
                <small className="pb-dim">users ({columnsOf(a).join(', ') || 'no table yet'})</small>
                <div className="pb-row">
                  <Btn small tone="primary" disabled={!!bad[i] || a.length === files.length} onClick={() => setEnvs((x) => ({ ...x, [e.id]: migrate(a, files) }))}>Migrate</Btn>
                  <Btn small disabled={!a.length} onClick={() => setEnvs((x) => ({ ...x, [e.id]: a.slice(0, -1) }))}>Undo last</Btn>
                </div>
              </div>
            );
          })}
        </div>
        {bad.some(Boolean)
          ? <Verdict tone="bad">✘ Checksum mismatch: <b>002_add_name</b> was changed after it ran in {ENVS.filter((_, i) => bad[i]).map((e) => e.name).join(' and ')}. The tool refuses to continue because the file no longer describes that database.</Verdict>
          : pending ? <Verdict tone="warn">{pending} database{pending > 1 ? 's are' : ' is'} behind the code. Code that reads <b>users.plan</b> fails there.</Verdict>
            : schemas.size > 1 ? <Verdict tone="bad">✘ Drift: every migration has run, yet the databases have different columns.</Verdict>
              : <Verdict tone="ok">✔ All three databases ran the same files in the same order, so they have the same schema.</Verdict>}
      </>}
      controls={<>
        <Check label="Edit 002 after it was applied" checked={edited} onChange={setEdited} hint="Someone “fixes” an old file instead of adding a new one." />
        <Btn small onClick={() => { setEnvs(startEnvs()); setEdited(false); }}>↺ Reset</Btn>
        <p className="pb-dim small">“Undo last” removes the column and everything stored in it. That is why teams rarely undo migrations in production.</p>
      </>}
      stats={<>
        <Stat label="Databases up to date" value={`${3 - pending} / 3`} tone={pending ? 'warn' : 'ok'} />
        <Stat label="Different schemas" value={schemas.size} tone={schemas.size > 1 ? 'warn' : 'ok'} />
        <Stat label="Checksum errors" value={bad.filter(Boolean).length} tone={bad.some(Boolean) ? 'bad' : 'ok'} />
      </>}
      note="Each database keeps its own table of migrations it has run. “Migrate” means: run the files that are not in that table yet, in order."
    />
  );
}

/* ───────────── 04 · Transactions ───────────── */
const RACE_MODES = [{ v: 'naive', l: 'Read, then write' }, { v: 'tx', l: 'Same, in a transaction' }, { v: 'atomic', l: 'Atomic update' }, { v: 'optimistic', l: 'Optimistic (version)' }, { v: 'pessimistic', l: 'Pessimistic (lock)' }];
export function TransactionDemo() {
  const [mode, setMode] = useState('naive');
  const [n, setN] = useState(0);
  const steps = RACE[mode];
  const cur = steps[n - 1];
  const orders = cur?.orders ?? 0;
  const over = orders > 1;
  const finished = n === steps.length;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline"><b>One ticket left.</b> Ana and Ben press “Buy” at the same moment.</p>
        <div className="fs-lanes">
          {steps.map((x, i) => (
            <div key={i} className={`fs-lane ${x.who === 'Ben' ? 'right' : ''} ${i < n ? `on ${x.tone}` : ''}`}>
              <small>{x.who}</small><code>{x.sql}</code>{i < n && <p>{x.note}</p>}
            </div>
          ))}
        </div>
        <div className="pb-row">
          <Btn tone="primary" disabled={finished} onClick={() => setN(n + 1)}>Next step ▸</Btn>
          <Btn disabled={finished} onClick={() => setN(steps.length)}>Run to the end</Btn>
          <Btn disabled={!n} onClick={() => setN(0)}>↺ Restart</Btn>
        </div>
        {finished && (over
          ? <Verdict tone="bad">💥 Two orders for one ticket. This is a <b>lost update</b>: Ben overwrote Ana’s change using an old value.</Verdict>
          : <Verdict tone="ok">✔ One ticket, one order. The other buyer sees “Sold out”.</Verdict>)}
      </>}
      controls={<Seg label="How is the purchase coded?" value={mode} onChange={(v) => { setMode(v); setN(0); }} options={RACE_MODES} />}
      stats={<>
        <Stat label="Stock in database" value={cur?.stock ?? 1} />
        <Stat label="Orders created" value={orders} tone={over ? 'bad' : orders ? 'ok' : ''} />
        <Stat label="Step" value={`${n} / ${steps.length}`} />
      </>}
      note="A transaction makes several writes all-or-nothing. By itself, at the common READ COMMITTED level, it does not stop two requests from acting on the same old value."
    />
  );
}
