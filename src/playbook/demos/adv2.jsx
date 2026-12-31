import { useMemo, useState } from 'react';
import { Demo, Slider, Seg, Check, Btn, Stat, Meter, Log, LineChart, Legend, rng, fmtH, fmtMs, fmtN } from '../ui.jsx';

/* =====================================================================
   46 · Zero-downtime migrations
   ===================================================================== */
const NAMES = ['Asha', 'Ben', 'Chen', 'Dara', 'Elif', 'Femi', 'Goran', 'Hana', 'Ivo', 'Jin', 'Kira', 'Luis', 'Maya', 'Noor'];
const INITIAL = { hasOld: true, hasNew: false, writes: 'old', reads: 'old', n: 4, rows: NAMES.slice(0, 4).map((x, i) => ({ id: i + 1, old: x, neu: null })), log: [] };
const STEPS = [
  { id: 'add', l: '1 · Add column full_name', say: 'Added the new column. Nothing uses it yet.' },
  { id: 'dual', l: '2 · Deploy: write both', say: 'Code now writes name and full_name.' },
  { id: 'backfill', l: '3 · Backfill old rows', say: 'Copied name into empty full_name values.' },
  { id: 'readNew', l: '4 · Deploy: read full_name', say: 'Reads now use full_name.' },
  { id: 'stopOld', l: '5 · Deploy: stop writing name', say: 'Only full_name is written now.' },
  { id: 'drop', l: '6 · Drop column name', say: 'Dropped the old column.' },
];
const insert = (s) => {
  const broken = (s.writes !== 'new' && !s.hasOld) || (s.writes !== 'old' && !s.hasNew);
  if (broken) return { ...s, log: [{ text: 'A signup failed: the code writes a column that does not exist', tone: 'bad' }, ...s.log] };
  const name = NAMES[s.n % NAMES.length];
  return { ...s, n: s.n + 1, rows: [...s.rows, { id: s.n + 1, old: s.writes !== 'new' ? name : null, neu: s.writes !== 'old' ? name : null }] };
};
const apply = (s, id) => {
  const t = { ...s };
  if (id === 'add') t.hasNew = true;
  if (id === 'dual') t.writes = 'both';
  if (id === 'backfill' && s.hasNew && s.hasOld) t.rows = s.rows.map((r) => ({ ...r, neu: r.neu ?? r.old }));
  if (id === 'readNew') t.reads = 'new';
  if (id === 'stopOld') t.writes = 'new';
  if (id === 'drop') { t.hasOld = false; t.rows = s.rows.map((r) => ({ ...r, old: null })); }
  t.log = [{ text: STEPS.find((x) => x.id === id).say }, ...s.log];
  return insert(t); // users keep signing up between releases
};

export function MigrationDemo() {
  const [plan, setPlan] = useState('expand');
  const [s, setS] = useState(INITIAL);
  const [old, setOld] = useState(50);
  const [back, setBack] = useState(false);

  const readsBroken = (s.reads === 'old' && !s.hasOld) || (s.reads === 'new' && !s.hasNew);
  const writesBroken = (s.writes !== 'new' && !s.hasOld) || (s.writes !== 'old' && !s.hasNew);
  const missing = readsBroken ? 0 : s.rows.filter((r) => (s.reads === 'old' ? r.old : r.neu) == null).length;
  const lost = s.rows.filter((r) => r.old == null && r.neu == null).length;
  const failing = back ? 100 : old;

  return (
    <Demo
      stage={<>
        <Seg label="How do we rename users.name to full_name?" value={plan} onChange={setPlan} options={[{ v: 'bang', l: 'Big-bang rename' }, { v: 'expand', l: 'Expand, then contract' }]} />
        {plan === 'bang' ? <>
          <p className="pb-flag bad">The migration has run: the column is now <code>full_name</code>. Servers still on the old code ask for <code>name</code>.</p>
          <Meter value={failing} max={100} tone={failing ? 'bad' : 'ok'} label="Requests failing" right={`${failing}%`} />
        </> : <>
          <div className="pb-row">{STEPS.map((x) => <Btn key={x.id} small onClick={() => setS((c) => apply(c, x.id))}>{x.l}</Btn>)}</div>
          <table className="pb-table">
            <thead><tr><th>id</th><th>name {s.hasOld ? '' : '(dropped)'}</th><th>full_name {s.hasNew ? '' : '(not added)'}</th></tr></thead>
            <tbody>{s.rows.slice(-7).map((r) => <tr key={r.id}><td>{r.id}</td><td className={s.hasOld && r.old == null ? 'bad' : ''}>{s.hasOld ? r.old ?? 'NULL' : '—'}</td><td className={s.hasNew && r.neu == null ? 'bad' : ''}>{s.hasNew ? r.neu ?? 'NULL' : '—'}</td></tr>)}</tbody>
          </table>
          <Log items={s.log.map((e, i) => ({ ...e, id: s.log.length - i }))} max={4} />
        </>}
      </>}
      controls={plan === 'bang' ? <>
        <Slider label="Servers still on old code" value={old} min={0} max={100} step={10} onChange={setOld} fmt={(x) => `${x}%`} hint="A rolling deploy replaces them gradually." />
        <Check label="Roll the release back" checked={back} onChange={setBack} hint="The old code returns. The column does not." />
      </> : <>
        <Btn onClick={() => setS(insert)}>👤 New signup</Btn>
        <Btn onClick={() => setS(INITIAL)}>Start over</Btn>
        <p className="pb-hintline">Code now <b>reads</b> {s.reads === 'old' ? 'name' : 'full_name'} and <b>writes</b> {s.writes === 'both' ? 'both columns' : s.writes === 'old' ? 'name' : 'full_name'}.</p>
      </>}
      stats={plan === 'bang' ? <>
        <Stat label="Downtime" value={failing ? 'yes' : 'ended'} tone={failing ? 'bad' : 'ok'} />
        <Stat label="Safe to roll back?" value="no" tone="bad" />
      </> : <>
        <Stat label="Reads / writes" value={readsBroken || writesBroken ? 'FAILING' : 'working'} tone={readsBroken || writesBroken ? 'bad' : 'ok'} />
        <Stat label="Users shown with no name" value={missing} tone={missing ? 'bad' : 'ok'} />
        <Stat label="Names lost for good" value={lost} tone={lost ? 'bad' : 'ok'} />
      </>}
      note="Follow 1 to 6 and nothing breaks. Then start over and try another order: backfilling before dual writes leaves newer rows empty, and dropping early breaks whatever still uses the column."
    />
  );
}

/* =====================================================================
   47 · Stream processing
   ===================================================================== */
const EVENTS = (() => {
  const r = rng(11);
  return Array.from({ length: 150 }, (_, i) => {
    const p = r(); const d = r();
    const delay = p < 0.75 ? d * 3 : p < 0.92 ? 5 + d * 20 : 30 + d * 60;
    return { et: i * 2, at: i * 2 + delay, delay };
  }).sort((a, b) => a.at - b.at);
})();

function windowCounts(mode, allow) {
  const truth = [0, 0, 0]; const got = [0, 0, 0]; const done = [null, null, null]; const tag = new Map();
  let max = -Infinity;
  EVENTS.forEach((e) => {
    const w = Math.floor(e.et / 60);
    if (w < 3) truth[w] += 1;
    if (mode === 'event') {
      const late = (w + 1) * 60 <= max - allow;
      if (w < 3) { if (late) tag.set(e, 'late'); else got[w] += 1; }
      max = Math.max(max, e.et);
      done.forEach((d, i) => { if (d == null && max - allow >= (i + 1) * 60) done[i] = e.at; });
    } else {
      const p = Math.floor(e.at / 60);
      if (p < 3) got[p] += 1;
      if (w < 3 && p !== w) tag.set(e, 'moved');
    }
  });
  const waits = mode === 'event' ? done.map((d, i) => (d == null ? null : d - (i + 1) * 60)).filter((x) => x != null) : [0, 0, 0];
  return { truth, got, tag, wait: waits.length ? waits.reduce((a, b) => a + b, 0) / waits.length : 0 };
}

export function StreamDemo() {
  const [mode, setMode] = useState('event');
  const [allow, setAllow] = useState(10);
  const r = useMemo(() => windowCounts(mode, allow), [mode, allow]);
  const bad = r.tag.size;
  const total = r.truth.reduce((a, b) => a + b, 0);

  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Each dot is an event: across is <b>when it happened</b>, up is <b>how late it arrived</b>. Count them in one-minute windows.</p>
        <svg viewBox="0 0 640 130" className="pb-chart" role="img" aria-label="events by time and delay">
          {[0, 60, 120, 180].map((t) => <g key={t}><line x1={10 + t * 3.4} x2={10 + t * 3.4} y1="6" y2="112" stroke="rgba(255,255,255,.2)" strokeDasharray="3 4" /><text x={10 + t * 3.4} y="124" textAnchor={t ? 'middle' : 'start'} className="tick">{t / 60} min</text></g>)}
          {EVENTS.filter((e) => e.et < 180).map((e) => <circle key={e.et} cx={10 + e.et * 3.4} cy={108 - e.delay * 1.1} r="3" fill={r.tag.get(e) === 'late' ? '#ff3b4e' : r.tag.get(e) === 'moved' ? '#f5c542' : '#3ddc84'} />)}
        </svg>
        <Legend items={[{ label: 'counted in its own minute', color: '#3ddc84' }, mode === 'event' ? { label: 'arrived too late: dropped', color: '#ff3b4e' } : { label: 'counted in a later minute', color: '#f5c542' }]} />
        <div className="pb-shards">
          {r.truth.map((t, i) => (
            <div key={i} className="pb-shard">
              <b>Minute {i + 1}</b>
              <Meter value={r.got[i]} max={t} tone={r.got[i] === t ? 'ok' : 'warn'} right={`counted ${r.got[i]}, true ${t}`} />
            </div>
          ))}
        </div>
      </>}
      controls={<>
        <Seg label="Windows are based on" value={mode} onChange={setMode} options={[{ v: 'event', l: 'Event time' }, { v: 'processing', l: 'Processing time' }]} />
        <Slider label="Allowed delay (watermark)" value={allow} min={0} max={90} step={5} onChange={setAllow} fmt={(x) => `${x}s`} disabled={mode !== 'event'} />
      </>}
      stats={<>
        <Stat label="Counted correctly" value={`${total - bad}/${total}`} tone={bad ? (bad > 8 ? 'bad' : 'warn') : 'ok'} />
        <Stat label={mode === 'event' ? 'Dropped as late' : 'In the wrong minute'} value={bad} tone={bad ? 'warn' : 'ok'} />
        <Stat label="Result delayed after window ends" value={`${Math.round(r.wait)}s`} />
      </>}
      note="Processing time answers at once but files events under the wrong minute. Event time with a watermark trades waiting for completeness: no setting gives both instant and perfect."
    />
  );
}

/* =====================================================================
   48 · Multi-tenancy
   ===================================================================== */
export function TenantDemo() {
  const [model, setModel] = useState('pool');
  const [load, setLoad] = useState(120);
  const [limits, setLimits] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [rls, setRls] = useState(false);
  const tenants = [['A', 10], ['B', 10], ['C', load]].map(([name, want]) => ({ name, want, let: limits ? Math.min(want, 40) : want }));
  const shared = tenants.reduce((a, t) => a + t.let, 0) / 100;
  const util = (t) => (model === 'silo' ? t.let / 40 : shared);
  const latency = (u) => (u >= 0.98 ? 1000 : Math.round(20 / (1 - u)));
  const aLat = latency(util(tenants[0]));
  const leak = forgot && model === 'pool' && !rls;
  const cost = { pool: '1×', bridge: '1.2×', silo: '3×' }[model];
  const runs = model === 'pool' ? 1 : 300;

  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Three customers: <b>A</b> and <b>B</b> are small, <b>C</b> can get very busy. {model === 'silo' ? 'Each has its own stack (40 requests/s).' : 'They share one database that handles 100 requests/s.'}</p>
        {tenants.map((t) => (
          <Meter key={t.name} value={util(t)} max={1} label={`Tenant ${t.name}: wants ${t.want}/s, admitted ${t.let}/s${t.want > t.let ? ' (rest get 429)' : ''}`} right={`${latency(util(t)) >= 1000 ? 'timing out' : `${latency(util(t))} ms`}`} />
        ))}
        {forgot && (
          <p className={`pb-flag ${leak ? 'bad' : ''}`}>
            {leak ? '🚨 SELECT * FROM invoices returned A’s, B’s and C’s invoices to tenant A.'
              : model === 'pool' ? '🛡️ Row-level security filtered the query to tenant A, despite the missing WHERE.'
                : model === 'bridge' ? '🛡️ The query ran in A’s own schema, so only A’s rows came back (as long as the right schema was selected).'
                  : '🛡️ A’s database holds only A’s data.'}
          </p>
        )}
      </>}
      controls={<>
        <Seg label="Isolation model" value={model} onChange={setModel} options={[{ v: 'pool', l: 'Pool' }, { v: 'bridge', l: 'Bridge' }, { v: 'silo', l: 'Silo' }]} />
        <Slider label="Tenant C’s requests per second" value={load} min={10} max={200} step={10} onChange={setLoad} />
        <Check label="Per-tenant limit (40/s)" checked={limits} onChange={setLimits} />
        <Check label="A developer forgot WHERE tenant_id" checked={forgot} onChange={setForgot} />
        <Check label="Row-level security (pool)" checked={rls} onChange={setRls} />
      </>}
      stats={<>
        <Stat label="Tenant A latency" value={aLat >= 1000 ? 'timing out' : `${aLat} ms`} tone={aLat > 100 ? 'bad' : aLat > 50 ? 'warn' : 'ok'} />
        <Stat label="Data leak" value={leak ? 'YES' : 'no'} tone={leak ? 'bad' : 'ok'} />
        <Stat label="Relative cost" value={cost} sub="illustrative" />
        <Stat label="Migration runs (300 tenants)" value={runs} tone={runs > 1 ? 'warn' : 'ok'} />
      </>}
      note="A shared pool is cheap, and fair only if you make it fair. Silos remove noisy neighbours and most leak paths, and you pay for that in money and operations."
    />
  );
}

/* =====================================================================
   49 · Edge computing
   ===================================================================== */
const SEG = [['conn', 'connection set-up', '#9aa4b8'], ['trip', 'request round trip', '#4cc9f0'], ['cold', 'cold start', '#b57bff'], ['work', 'code', '#3ddc84'], ['db', 'database calls', '#ff7a59']];

export function EdgeDemo() {
  const [rtt, setRtt] = useState(200);
  const [q, setQ] = useState(1);
  const [copy, setCopy] = useState(false);
  const [first, setFirst] = useState(true);
  const [cold, setCold] = useState(false);
  const edge = { conn: first ? 20 : 0, trip: 10, cold: cold ? 5 : 0, work: 10, db: q * (copy ? 2 : rtt) };
  const origin = { conn: first ? 2 * rtt : 0, trip: rtt, cold: cold ? 400 : 0, work: 10, db: q * 2 };
  const total = (o) => SEG.reduce((a, [k]) => a + o[k], 0);
  const max = Math.max(total(edge), total(origin));
  const te = total(edge); const to = total(origin);

  return (
    <Demo
      stage={<>
        <p className="pb-hintline">The database is in <b>Virginia</b>. Where should the code run?</p>
        {[['At the edge, near the user', edge], ['In Virginia, near the data', origin]].map(([name, o]) => (
          <div key={name} className="pb-bar">
            <div className="pb-meter-head"><span>{name}</span><span>{fmtMs(total(o))}</span></div>
            <div>{SEG.map(([k, label, color]) => o[k] > 0 && <i key={k} style={{ width: `${(o[k] / max) * 100}%`, background: color }} title={`${label}: ${o[k]} ms`} />)}</div>
          </div>
        ))}
        <Legend items={SEG.map(([, label, color]) => ({ label, color }))} />
      </>}
      controls={<>
        <Seg label="The user is in" value={rtt} onChange={setRtt} options={[{ v: 200, l: 'Sydney' }, { v: 80, l: 'London' }, { v: 10, l: 'New York' }]} />
        <Slider label="Database calls, one after another" value={q} min={0} max={8} onChange={setQ} />
        <Check label="Data is copied to the edge" checked={copy} onChange={setCopy} hint="Fine for data that may be slightly stale." />
        <Check label="First visit (new connection)" checked={first} onChange={setFirst} />
        <Check label="Cold start" checked={cold} onChange={setCold} />
      </>}
      stats={<>
        <Stat label="Edge" value={fmtMs(te)} tone={te <= to ? 'ok' : 'bad'} />
        <Stat label="Region" value={fmtMs(to)} tone={to <= te ? 'ok' : 'warn'} />
        <Stat label="Faster choice" value={te < to ? 'Edge' : to < te ? 'Region' : 'Tie'} />
      </>}
      note="Illustrative timings. The edge wins when little or nothing must be fetched from far away. Every sequential call back to a distant database pays the whole distance again."
    />
  );
}

/* =====================================================================
   50 · SLOs and error budgets (10 million requests in 30 days)
   ===================================================================== */
const REQ = 10e6;
const MONTH = 43200; // minutes in 30 days
const RULES = [{ k: 14.4, win: 60, name: 'Page' }, { k: 6, win: 360, name: 'Page' }, { k: 1, win: 4320, name: 'Ticket' }];

export function SloDemo() {
  const [slo, setSlo] = useState(99.9);
  const [err, setErr] = useState(5);
  const [dur, setDur] = useState(30);
  const [bg, setBg] = useState(0.02);
  const allowed = (100 - slo) / 100;
  const base = bg / 100;
  const spike = Math.max(err / 100, base);
  const incident = (REQ / MONTH) * dur * (spike - base);
  const used = (REQ * base + incident) / (REQ * allowed);
  const burn = (dur ? spike : base) / allowed;
  const alerts = RULES.map((r) => {
    const th = r.k * allowed;
    if (base > th) return { ...r, after: 0 };
    if (spike <= th) return null;
    const after = ((th - base) * r.win) / (spike - base);
    return after <= dur ? { ...r, after } : null;
  }).filter(Boolean).sort((a, b) => a.after - b.after);
  const page = alerts.find((a) => a.name === 'Page');
  const top = page || alerts[0];
  const when = top && (top.after < 1 / 60 ? 'already firing' : `after ${fmtH(top.after / 60)}`);
  const left = Array.from({ length: 31 }, (_, d) => Math.max(0, 100 - ((REQ * base * (d / 30) + (d >= 10 ? incident : 0)) / (REQ * allowed)) * 100));
  const policy = used >= 1 ? ['Budget spent: freeze risky releases', 'bad'] : used >= 0.5 ? ['Over half spent: release with care', 'warn'] : ['Healthy: keep shipping', 'ok'];

  return (
    <Demo
      stage={<>
        <p className="pb-hintline">A service with <b>10 million requests</b> in 30 days. An incident happens on day 10.</p>
        <LineChart series={[{ label: 'budget left %', data: left, color: policy[1] === 'bad' ? '#ff3b4e' : policy[1] === 'warn' ? '#f5c542' : '#3ddc84', area: true }]} yMax={100} yFmt={(v) => `${Math.round(v)}%`} xLabel="day 30 →" />
        <p className={`pb-flag ${policy[1] === 'ok' ? '' : policy[1]}`}><b>{policy[0]}</b></p>
      </>}
      controls={<>
        <Seg label="Target (SLO)" value={slo} onChange={setSlo} options={[{ v: 99, l: '99%' }, { v: 99.9, l: '99.9%' }, { v: 99.99, l: '99.99%' }]} />
        <Slider label="Error rate during the incident" value={err} min={0} max={100} onChange={setErr} fmt={(v) => `${v}%`} />
        <Slider label="Incident length" value={dur} min={0} max={600} step={5} onChange={setDur} fmt={(v) => fmtH(v / 60)} />
        <Slider label="Everyday error rate" value={bg} min={0} max={0.2} step={0.01} onChange={setBg} fmt={(v) => `${v.toFixed(2)}%`} />
      </>}
      stats={<>
        <Stat label="Error budget" value={`${fmtN(REQ * allowed)} fail`} sub={`or ${fmtH((MONTH * allowed) / 60)} of total outage`} />
        <Stat label="Budget used" value={`${Math.round(used * 100).toLocaleString('en-US')}%`} tone={policy[1]} />
        <Stat label="Burn rate in incident" value={`${+burn.toFixed(1)}×`} tone={burn >= 14.4 ? 'bad' : burn > 1 ? 'warn' : 'ok'} />
        <Stat label="Strongest alert" value={top ? top.name : 'none'} tone={page ? 'bad' : top ? 'warn' : 'ok'} sub={top ? (page && base > allowed ? `${when}; a ticket is already open` : when) : 'not fast or long enough'} />
      </>}
      note="Alert rules used: page at 14.4× over 1 hour or 6× over 6 hours, ticket at 1× over 3 days. A tiny everyday error rate can spend a strict budget without any incident at all."
    />
  );
}
