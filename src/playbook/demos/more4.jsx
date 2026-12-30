import { useState } from 'react';
import { Demo, Slider, Seg, Check, Btn, Stat, Meter, useTick, rng, clamp } from '../ui.jsx';

/* 41 · Transactions */
export function TxDemo() {
  const [mode, setMode] = useState('naive');
  const [conc, setConc] = useState(20);
  const [res, setRes] = useState(null);
  const run = () => {
    const stock = 10; const r = rng(7);
    let sold = 0; let retries = 0;
    if (mode === 'naive') {
      sold = Array.from({ length: conc }).filter(() => r() < 0.9).length;   // all read "10 left", all write
      setRes({ sold, over: Math.max(0, sold - stock), retries: 0 });
      return;
    }
    for (let i = 0; i < conc; i += 1) {
      if (mode === 'optimistic' && r() < Math.min(0.7, conc / 60)) retries += 1;   // version mismatch, retry
      if (sold < stock) sold += 1;
    }
    setRes({ sold, over: 0, retries });
  };
  return (
    <Demo
      stage={<>
        <p className="pb-hintline"><b>10 tickets</b> left and <b>{conc}</b> buyers click at the same moment. Strategy: <b>{mode}</b>.</p>
        <Btn onClick={run} tone="primary">Run the rush</Btn>
        {res && <Meter value={res.sold} max={10} tone={res.over ? 'bad' : 'ok'} label="Tickets sold (limit 10)" right={`${res.sold}`} />}
        {res && <p className="pb-note" style={{ color: res.over ? '#ff8a93' : '#5fe39a' }}>{res.over ? `Oversold by ${res.over}! Lost updates.` : 'Consistent: never more than 10 sold.'}</p>}
      </>}
      controls={<>
        <Seg label="Strategy" value={mode} onChange={(v) => { setMode(v); setRes(null); }} options={[{ v: 'naive', l: 'Read, then write' }, { v: 'atomic', l: 'Atomic UPDATE' }, { v: 'optimistic', l: 'Optimistic' }]} />
        <Slider label="Concurrent buyers" value={conc} min={5} max={60} onChange={(v) => { setConc(v); setRes(null); }} />
      </>}
      stats={<>
        <Stat label="Sold" value={res ? res.sold : '—'} />
        <Stat label="Oversold" value={res ? res.over : '—'} tone={res && res.over ? 'bad' : 'ok'} />
        <Stat label="Retries" value={res ? res.retries : '—'} sub="optimistic only" />
      </>}
      note="Read-then-write has a gap between the check and the write. Atomic statements close the gap; optimistic locking detects conflicts and retries instead of holding locks."
    />
  );
}

/* 42 · Consistent hashing */
const hh = (s) => { let x = 2166136261; for (let i = 0; i < s.length; i += 1) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return (x >>> 0) / 4294967296; };
const KEYS = Array.from({ length: 600 }, (_, i) => `key-${i}`);
function ownerRing(nodes, vn, key) {
  const pts = [];
  nodes.forEach((n) => { for (let i = 0; i < vn; i += 1) pts.push([hh(`${n}#${i}`), n]); });
  pts.sort((a, b) => a[0] - b[0]);
  const k = hh(key);
  return (pts.find((p) => p[0] >= k) || pts[0])[1];
}
export function ConsistentHashDemo() {
  const [n, setN] = useState(4);
  const [mode, setMode] = useState('ring');
  const [vn, setVn] = useState(50);
  const names = (c) => Array.from({ length: c }, (_, i) => `N${i}`);
  const own = (c, key) => (mode === 'mod' ? names(c)[Math.floor(hh(key) * 1e6) % c] : ownerRing(names(c), mode === 'ring' ? vn : 1, key));
  const moved = KEYS.filter((k) => own(n, k) !== own(n + 1, k)).length;
  const load = names(n).map((nm) => KEYS.filter((k) => own(n, k) === nm).length);
  const max = Math.max(...load);
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">600 keys on <b>{n}</b> nodes. Add one more… how many keys must move?</p>
        {load.map((c, i) => <Meter key={i} value={c} max={Math.max(max, 1) * 1.1} tone="ok" label={`Node N${i}`} right={`${c} keys`} />)}
      </>}
      controls={<>
        <Seg label="Routing" value={mode} onChange={setMode} options={[{ v: 'mod', l: 'hash % N' }, { v: 'one', l: 'Ring · 1 point' }, { v: 'ring', l: 'Ring · virtual' }]} />
        <Slider label="Nodes" value={n} min={2} max={9} onChange={setN} />
        {mode === 'ring' && <Slider label="Virtual nodes each" value={vn} min={5} max={200} onChange={setVn} />}
      </>}
      stats={<>
        <Stat label={`Keys moved by adding node ${n + 1}`} value={`${Math.round((moved / KEYS.length) * 100)}%`} tone={moved / KEYS.length > 0.5 ? 'bad' : 'ok'} sub={`ideal ≈ ${Math.round(100 / (n + 1))}%`} />
        <Stat label="Imbalance (max/avg)" value={(max / (KEYS.length / n)).toFixed(2)} tone={max / (KEYS.length / n) > 1.4 ? 'warn' : 'ok'} />
      </>}
      note="Modulo routing reshuffles almost everything. A ring moves only about 1/N of keys, and virtual nodes smooth out the lopsided single-point ring."
    />
  );
}

/* 43 · Raft */
export function RaftDemo() {
  const [up, setUp] = useState([true, true, true, true, true]);
  const [leader, setLeader] = useState(0);
  const [term, setTerm] = useState(1);
  const [log, setLog] = useState([]);
  const alive = up.filter(Boolean).length;
  const quorum = alive >= 3;
  const toggle = (i) => {
    const nu = up.slice(); nu[i] = !nu[i]; setUp(nu);
    if (i === leader && !nu[i]) {
      const next = nu.findIndex((x) => x);
      if (nu.filter(Boolean).length >= 3 && next >= 0) { setLeader(next); setTerm((t) => t + 1); } else setLeader(-1);
    } else if (leader === -1 && nu.filter(Boolean).length >= 3) { setLeader(nu.findIndex((x) => x)); setTerm((t) => t + 1); }
  };
  const write = () => setLog((l) => [...l, quorum && leader >= 0 ? { t: term, ok: true } : { t: term, ok: false }].slice(-8));
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Click a node to crash or restart it. A write commits only with a <b>majority (3 of 5)</b>.</p>
        <div className="pb-stages">{up.map((u, i) => <span key={i} className={!u ? 'stop' : i === leader ? 'lit' : ''} style={{ cursor: 'pointer' }} onClick={() => toggle(i)}>{u ? (i === leader ? '👑' : '🟢') : '💀'} Node {i + 1}</span>)}</div>
        <Btn onClick={write} tone="primary">Client write</Btn>
        <div className="pb-stages">{log.map((e, i) => <span key={i} className={e.ok ? 'lit' : 'stop'}>{e.ok ? `✔ committed (term ${e.t})` : '✘ no quorum'}</span>)}</div>
      </>}
      stats={<>
        <Stat label="Alive" value={`${alive}/5`} tone={quorum ? 'ok' : 'bad'} />
        <Stat label="Leader" value={leader >= 0 ? `Node ${leader + 1}` : 'none'} tone={leader >= 0 ? 'ok' : 'bad'} />
        <Stat label="Term" value={term} />
        <Stat label="Writes" value={quorum ? 'accepted' : 'blocked'} tone={quorum ? 'ok' : 'bad'} />
      </>}
      note="With 5 nodes you can lose 2 and keep going; lose a 3rd and the cluster refuses writes rather than risk two leaders (split brain). That is consistency over availability."
    />
  );
}

/* 44 · SLO */
export function SloDemo() {
  const [slo, setSlo] = useState(99.9);
  const [days, setDays] = useState(30);
  const [bad, setBad] = useState(20);
  const [burn, setBurn] = useState(4);
  const budget = days * 24 * 60 * (1 - slo / 100);
  const left = budget - bad;
  const page = burn >= 14.4;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">SLO <b>{slo}%</b> over <b>{days} days</b> allows <b>{budget.toFixed(1)} min</b> of badness. You have already used <b>{bad} min</b>.</p>
        <Meter value={bad} max={budget} label="Error budget used" right={`${Math.round((bad / budget) * 100)}%`} />
        <p className="pb-note" style={{ color: left < 0 ? '#ff8a93' : '#5fe39a' }}>{left < 0 ? 'Budget exhausted: freeze risky releases and fix reliability.' : `${left.toFixed(1)} min left: keep shipping, within reason.`}</p>
        <p className="pb-note">At burn rate <b>{burn}×</b> the whole budget is gone in <b>{(days / burn).toFixed(1)} days</b>. {page ? '🚨 Page someone now.' : burn >= 2 ? '🎫 Open a ticket.' : 'Fine.'}</p>
      </>}
      controls={<>
        <Slider label="SLO target" value={slo} min={99} max={99.99} step={0.01} onChange={setSlo} fmt={(v) => `${v}%`} />
        <Slider label="Window (days)" value={days} min={7} max={30} onChange={setDays} />
        <Slider label="Bad minutes so far" value={bad} min={0} max={120} onChange={setBad} />
        <Slider label="Current burn rate" value={burn} min={1} max={20} onChange={setBurn} fmt={(v) => `${v}×`} />
      </>}
      stats={<>
        <Stat label="Budget" value={`${budget.toFixed(1)} min`} />
        <Stat label="Remaining" value={`${left.toFixed(1)} min`} tone={left < 0 ? 'bad' : 'ok'} />
        <Stat label="Alert" value={page ? 'PAGE' : burn >= 2 ? 'ticket' : 'none'} tone={page ? 'bad' : 'ok'} />
      </>}
      note="Every extra nine cuts the budget tenfold. Alert on burn rate so you are paged for fast burns and merely notified of slow ones."
    />
  );
}

/* 45 · OWASP */
export function OwaspDemo() {
  const [safe, setSafe] = useState(false);
  const [authz, setAuthz] = useState(false);
  const [input, setInput] = useState("' OR '1'='1");
  const [oid, setOid] = useState(18);
  const injected = !safe && /'\s*or\s*'?1'?\s*=\s*'?1/i.test(input);
  const idor = !authz && oid !== 17;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Login as <b>alice</b> (user 1). Type a password:</p>
        <input className="pb-input" value={input} onChange={(e) => setInput(e.target.value)} style={{ width: '100%', padding: 8, borderRadius: 8, border: '1px solid #444', background: 'transparent', color: 'inherit' }} aria-label="password" />
        <p className="pb-note" style={{ fontFamily: 'monospace' }}>{safe ? 'SELECT * FROM users WHERE name=$1 AND pw=$2   -- params sent separately' : `SELECT * FROM users WHERE name='alice' AND pw='${input}'`}</p>
        <p className="pb-note" style={{ color: injected ? '#ff8a93' : '#5fe39a' }}>{injected ? '💥 Logged in as alice without the password (SQL injection).' : 'Login rejected.'}</p>
        <p className="pb-hintline">Alice owns order <b>17</b>. She requests order <b>{oid}</b>:</p>
        <Slider label="GET /orders/:id" value={oid} min={15} max={20} onChange={setOid} />
        <p className="pb-note" style={{ color: idor ? '#ff8a93' : '#5fe39a' }}>{idor ? `💥 Order ${oid} (someone else's) was returned: IDOR.` : oid === 17 ? 'Own order returned.' : '404: not yours.'}</p>
      </>}
      controls={<>
        <Check label="Parameterised queries" checked={safe} onChange={setSafe} hint="Input is data, never SQL." />
        <Check label="Ownership check on every object" checked={authz} onChange={setAuthz} hint="WHERE id = $1 AND user_id = $2" />
      </>}
      stats={<>
        <Stat label="Injection" value={injected ? 'EXPLOITED' : 'blocked'} tone={injected ? 'bad' : 'ok'} />
        <Stat label="Access control" value={idor ? 'BROKEN' : 'enforced'} tone={idor ? 'bad' : 'ok'} />
      </>}
      note="Two of the most common real-world flaws, each fixed by one habit: parameterise every query and authorise every object server-side."
    />
  );
}

/* 46 · Cache stampede */
export function StampedeDemo() {
  const [mode, setMode] = useState('none');
  const [conc, setConc] = useState(2000);
  const [res, setRes] = useState(null);
  const run = () => {
    const db = mode === 'none' ? conc : 1;
    const lat = mode === 'stale' ? 8 : mode === 'single' ? 120 + 5 : Math.round(120 + db / 8);
    setRes({ db, lat, crash: db > 600 });
  };
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">A hot key expires and <b>{conc}</b> requests arrive in the same instant.</p>
        <Btn onClick={run} tone="primary">Expire the key</Btn>
        {res && <Meter value={res.db} max={800} tone={res.crash ? 'bad' : 'ok'} label="Concurrent DB queries (capacity ~600)" right={`${res.db}`} />}
        {res && <p className="pb-note" style={{ color: res.crash ? '#ff8a93' : '#5fe39a' }}>{res.crash ? '💥 Database overloaded: everything times out.' : 'Database stays healthy.'}</p>}
      </>}
      controls={<>
        <Seg label="Protection" value={mode} onChange={(v) => { setMode(v); setRes(null); }} options={[{ v: 'none', l: 'None' }, { v: 'single', l: 'Single-flight' }, { v: 'stale', l: 'Stale-while-revalidate' }]} />
        <Slider label="Concurrent requests" value={conc} min={100} max={5000} step={100} onChange={(v) => { setConc(v); setRes(null); }} />
      </>}
      stats={<>
        <Stat label="DB queries" value={res ? res.db : '—'} tone={res && res.crash ? 'bad' : 'ok'} />
        <Stat label="User latency" value={res ? `${res.lat} ms` : '—'} sub={mode === 'stale' ? 'old value served' : mode === 'single' ? 'wait for 1 rebuild' : ''} />
      </>}
      note="Single-flight collapses N misses into one rebuild; stale-while-revalidate hides even that rebuild by serving the previous value. Add TTL jitter so keys do not expire together."
    />
  );
}

/* 47 · Zero-downtime migrations */
const PHASES = ['Expand: add column', 'Dual-write + backfill', 'Switch reads', 'Contract: drop old'];
export function MigrationDemo() {
  const [plan, setPlan] = useState('phased');
  const [rows, setRows] = useState(200);
  const [deploy, setDeploy] = useState(10);
  const [p, setP] = useState(-1);
  // 100 req/s; during a rolling deploy about half of them hit servers still running the old code
  const failed = Math.round((100 * deploy * 60 * 0.5) / 1000);
  useTick(() => setP((x) => { if (x < 0 || x >= 3) return x; return x + 1; }), 900, p >= 0 && plan === 'phased');
  const start = () => setP(0);
  const done = plan === 'phased' ? p >= 3 : p >= 0;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Rename <code>fullname → name</code> on a <b>{rows}M-row</b> table while traffic keeps flowing.</p>
        {plan === 'phased'
          ? <div className="pb-stages">{PHASES.map((s, i) => <span key={s} className={i <= p ? 'lit' : 'off'}>{i <= p ? '✅' : '⚪'} {s}</span>)}</div>
          : <div className="pb-stages"><span className={p >= 0 ? 'stop' : ''}>{p >= 0 ? '💥' : '⚪'} ALTER TABLE … RENAME COLUMN (instant, but old servers still ask for fullname)</span></div>}
        <Btn onClick={start} tone="primary">Run migration</Btn>
        {p >= 0 && <p className="pb-note" style={{ color: plan === 'naive' ? '#ff8a93' : '#5fe39a' }}>{plan === 'naive' ? `💥 ~${failed}k requests failed: until the deploy finished, old code asked for a column that no longer existed.` : done ? `Done with zero failed requests. The backfill ran in small batches for about ${Math.ceil(rows / 10)} min without a long lock.` : 'In progress: every step works for old and new app versions.'}</p>}
      </>}
      controls={<>
        <Seg label="Plan" value={plan} onChange={(v) => { setPlan(v); setP(-1); }} options={[{ v: 'naive', l: 'One-step ALTER' }, { v: 'phased', l: 'Expand / contract' }]} />
        {plan === 'naive'
          ? <Slider label="Rolling deploy takes" value={deploy} min={2} max={30} onChange={setDeploy} fmt={(v) => `${v} min`} />
          : <Slider label="Table size (M rows)" value={rows} min={10} max={500} step={10} onChange={setRows} />}
      </>}
      stats={<>
        <Stat label="Old code broken for" value={plan === 'naive' ? `${deploy} min` : '0 min'} tone={plan === 'naive' ? 'bad' : 'ok'} />
        <Stat label="Failed requests" value={p >= 0 ? (plan === 'naive' ? `${failed}k` : 0) : '—'} tone={plan === 'naive' && p >= 0 ? 'bad' : 'ok'} />
        <Stat label="Releases needed" value={plan === 'naive' ? 1 : 3} />
      </>}
      note="More steps, but each one is small, reversible and compatible with the app version on either side of the deploy."
    />
  );
}

/* 48 · Feed fan-out */
export function FeedDemo() {
  const [followers, setFollowers] = useState(200);
  const [mode, setMode] = useState('push');
  const [reads, setReads] = useState(50);
  const thr = 100000;
  const writes = mode === 'pull' ? 1 : mode === 'push' ? followers : followers >= thr ? 1 : followers;
  const readCost = mode === 'pull' ? 300 : mode === 'push' ? 1 : followers >= thr ? 4 : 1;
  const totalRead = readCost * reads;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">One user with <b>{followers.toLocaleString()}</b> followers posts. Each follower opens the app <b>{reads}×</b> a day.</p>
        <Meter value={Math.log10(writes + 1)} max={7} tone={writes > 1e5 ? 'bad' : 'ok'} label="Write work for one post (log scale)" right={writes.toLocaleString()} />
        <Meter value={Math.log10(readCost + 1)} max={3} tone={readCost > 100 ? 'bad' : 'ok'} label="Lookups per feed read (log scale)" right={readCost} />
        <p className="pb-note">{mode === 'hybrid' && followers >= thr ? 'Celebrity: skipped fan-out; followers pull this author at read time.' : mode === 'hybrid' ? 'Normal user: pushed into followers’ feeds.' : mode === 'push' ? 'Cheap reads, heavy writes.' : 'Cheap writes, heavy reads.'}</p>
      </>}
      controls={<>
        <Seg label="Strategy" value={mode} onChange={setMode} options={[{ v: 'pull', l: 'Fan-out on read' }, { v: 'push', l: 'Fan-out on write' }, { v: 'hybrid', l: 'Hybrid' }]} />
        <Slider label="Followers" value={Math.round(Math.log10(followers) * 10)} min={20} max={80} onChange={(v) => setFollowers(Math.round(10 ** (v / 10)))} fmt={() => followers.toLocaleString()} />
        <Slider label="Feed reads per follower/day" value={reads} min={1} max={200} onChange={setReads} />
      </>}
      stats={<>
        <Stat label="Writes / post" value={writes.toLocaleString()} tone={writes > 1e5 ? 'bad' : 'ok'} />
        <Stat label="Daily read lookups" value={(totalRead * Math.min(followers, 1e7)).toLocaleString()} tone={mode === 'pull' && followers > 1e4 ? 'bad' : 'ok'} />
      </>}
      note="Push is great until an outlier shows up; pull is great until everyone reads constantly. Hybrid pushes for the many and pulls for the few huge accounts."
    />
  );
}

/* 49 · Outbox */
export function OutboxDemo() {
  const [outbox, setOutbox] = useState(false);
  const [dedupe, setDedupe] = useState(false);
  const [retry, setRetry] = useState(true);
  const [res, setRes] = useState(null);
  const run = () => {
    const r = rng(Math.floor(Math.random() * 1e6)); const N = 200;
    let saved = 0; let published = 0; let lost = 0; let dup = 0; let effects = 0;
    for (let i = 0; i < N; i += 1) {
      const crash = r() < 0.15;
      if (!outbox) { saved += 1; if (crash) lost += 1; else { published += 1; effects += 1; } } else {
        saved += 1; const twice = retry && r() < 0.15;
        published += 1; effects += 1;
        if (twice) { published += 1; dup += 1; if (!dedupe) effects += 1; }
      }
    }
    setRes({ saved, published, lost, dup, bad: lost + (dedupe ? 0 : dup), effects });
  };
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">200 orders are saved, each must publish <b>OrderPlaced</b>. The service crashes 15% of the time between the two steps.</p>
        <div className="pb-stages"><span className="lit">DB write</span><span className={outbox ? 'lit' : 'off'}>outbox row (same tx)</span><span className={outbox ? 'lit' : 'off'}>relay / CDC</span><span className="lit">Broker</span><span className="lit">Consumer</span></div>
        <Btn onClick={run} tone="primary">Process 200 orders</Btn>
        {res && <p className="pb-note" style={{ color: res.bad ? '#ff8a93' : '#5fe39a' }}>{res.bad ? `${res.lost} events lost, ${res.dup} duplicated${dedupe ? ' (ignored by consumer)' : ' (processed twice)'}.` : 'Every order produced exactly one effect.'}</p>}
      </>}
      controls={<>
        <Check label="Transactional outbox" checked={outbox} onChange={(v) => { setOutbox(v); setRes(null); }} hint="Event row committed with the data." />
        <Check label="Relay retries (at-least-once)" checked={retry} onChange={(v) => { setRetry(v); setRes(null); }} />
        <Check label="Idempotent consumer" checked={dedupe} onChange={(v) => { setDedupe(v); setRes(null); }} hint="Dedupe by event id." />
      </>}
      stats={<>
        <Stat label="Lost events" value={res ? res.lost : '—'} tone={res && res.lost ? 'bad' : 'ok'} />
        <Stat label="Duplicates" value={res ? res.dup : '—'} tone={res && res.dup && !dedupe ? 'warn' : 'ok'} />
        <Stat label="Wrong effects" value={res ? res.bad : '—'} tone={res && res.bad ? 'bad' : 'ok'} />
      </>}
      note="Dual writes lose events on crashes. The outbox trades that for duplicates — which idempotent consumers absorb. Result: effectively exactly-once behaviour."
    />
  );
}

/* 50 · Backpressure */
export function BackpressureDemo() {
  const [mode, setMode] = useState('none');
  const [load, setLoad] = useState(300);
  const cap = 100;
  const [t, setT] = useState(0);
  const [q, setQ] = useState(0);
  useTick(() => {
    setT((x) => x + 1);
    setQ((cur) => {
      const arrive = load; const maxQ = mode === 'none' ? Infinity : 60;
      let n = cur + arrive;
      n = Math.max(0, n - cap);
      return clamp(n, 0, maxQ === Infinity ? 1e6 : maxQ);
    });
  }, 600, true);
  const lat = Math.round((q / cap) * 1000);
  const shed = mode === 'none' ? 0 : Math.max(0, load - cap);
  const ok = mode === 'none' ? (lat > 5000 ? 0 : cap) : cap;
  // checkout is 20% of traffic: random shedding drops it like everything else, priority shedding keeps it
  const checkout = load <= cap ? 100 : mode === 'prio' ? Math.min(100, Math.round((cap / (load * 0.2)) * 100)) : mode === 'shed' ? Math.round((cap / load) * 100) : lat > 5000 ? 0 : 100;
  // newest-first: the requests that do get served barely wait
  const wait = mode === 'prio' && load > cap ? 100 : lat;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Capacity is <b>{cap} req/s</b>; arrivals are <b>{load} req/s</b>. Policy: <b>{mode === 'none' ? 'unbounded queue' : mode === 'shed' ? 'bounded queue + shed' : 'LIFO + priority shed'}</b>.</p>
        <Meter value={q} max={mode === 'none' ? 2000 : 60} label="Queue length" right={Math.round(q)} />
        <Meter value={wait} max={5000} label="Wait for served requests" right={`${(wait / 1000).toFixed(1)} s`} />
        <p className="pb-note" style={{ color: lat > 5000 ? '#ff8a93' : '#5fe39a' }}>{lat > 5000 ? '💥 Waits exceed client timeouts: you are doing work nobody wants.' : shed ? `Shedding ${shed} req/s with fast 503s; accepted work stays fast.` : 'Healthy.'}</p>
        <Btn onClick={() => { setQ(0); setT(0); }}>Reset ({t}s)</Btn>
      </>}
      controls={<>
        <Seg label="Policy" value={mode} onChange={(v) => { setMode(v); setQ(0); }} options={[{ v: 'none', l: 'Unbounded queue' }, { v: 'shed', l: 'Bounded + shed' }, { v: 'prio', l: 'LIFO + priority' }]} />
        <Slider label="Arrival rate" value={load} min={50} max={500} step={10} onChange={setLoad} fmt={(v) => `${v}/s`} />
      </>}
      stats={<>
        <Stat label="Useful throughput" value={`${ok}/s`} tone={ok ? 'ok' : 'bad'} />
        <Stat label="Rejected fast" value={`${shed}/s`} tone={shed ? 'warn' : 'ok'} />
        <Stat label="Checkout served" value={`${checkout}%`} tone={checkout > 95 ? 'ok' : 'bad'} />
        <Stat label="Wait" value={`${(wait / 1000).toFixed(1)} s`} tone={wait > 5000 ? 'bad' : 'ok'} />
      </>}
      note="Past capacity, queues only convert overload into latency. Bound them, reject early, and protect the important traffic."
    />
  );
}
