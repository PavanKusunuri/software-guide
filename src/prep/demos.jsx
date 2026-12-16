import { useEffect, useMemo, useState } from 'react';
import { Demo, Slider, Seg, Check, Btn, Stat, Meter, fmtN, fmtMs } from '../playbook/ui.jsx';

/* =====================================================================
   1. JavaScript event loop — step through a fixed script
   ===================================================================== */
const EL_CODE = `console.log('A');
setTimeout(() => console.log('B'), 0);
Promise.resolve().then(() => console.log('C'));
queueMicrotask(() => console.log('D'));
console.log('E');`;
const EL_STEPS = [
  { note: 'Ready. The script is about to run on the call stack.', stack: [], micro: [], macro: [], out: [] },
  { note: "Sync code: console.log('A') runs immediately.", stack: ["log('A')"], micro: [], macro: [], out: ['A'] },
  { note: 'setTimeout hands the timer to the browser/Node. When it fires (0 ms), the callback joins the MACROtask queue — it cannot run yet.', stack: ['setTimeout'], micro: [], macro: ['B'], out: ['A'] },
  { note: 'Promise.then: the promise is already resolved, so the callback is queued as a MICROtask.', stack: ['.then'], micro: ['C'], macro: ['B'], out: ['A'] },
  { note: 'queueMicrotask puts D in the same microtask queue, behind C.', stack: ['queueMicrotask'], micro: ['C', 'D'], macro: ['B'], out: ['A'] },
  { note: "console.log('E') — still synchronous, so it prints before anything queued.", stack: ["log('E')"], micro: ['C', 'D'], macro: ['B'], out: ['A', 'E'] },
  { note: 'The script finished and the stack is empty. Rule: drain ALL microtasks before touching the next macrotask.', stack: [], micro: ['C', 'D'], macro: ['B'], out: ['A', 'E'] },
  { note: 'Run microtask C.', stack: ['C'], micro: ['D'], macro: ['B'], out: ['A', 'E', 'C'] },
  { note: 'Run microtask D. The microtask queue is now empty.', stack: ['D'], micro: [], macro: ['B'], out: ['A', 'E', 'C', 'D'] },
  { note: 'Only now does the loop take ONE macrotask: the timer callback B. Final order: A E C D B.', stack: ['B'], micro: [], macro: [], out: ['A', 'E', 'C', 'D', 'B'] },
];
export function EventLoopDemo() {
  const [i, setI] = useState(0);
  const [auto, setAuto] = useState(false);
  useEffect(() => {
    if (!auto) return undefined;
    const t = setInterval(() => setI((v) => { if (v >= EL_STEPS.length - 1) { setAuto(false); return v; } return v + 1; }), 1300);
    return () => clearInterval(t);
  }, [auto]);
  const s = EL_STEPS[i];
  const lane = (title, items, cls) => (
    <div className="pr-lane"><small>{title}</small><div className="pr-chips">{items.map((x, k) => <span key={x + k} className={`pr-chip ${cls}`}>{x}</span>)}{!items.length && <span style={{ color: 'var(--muted)', fontSize: 12 }}>empty</span>}</div></div>
  );
  return (
    <Demo
      stage={<>
        <pre className="pr-pre">{EL_CODE}</pre>
        <div className="pr-lanes">
          {lane('Call stack', s.stack, 'sync run')}
          {lane('Microtasks', s.micro, 'micro')}
          {lane('Macrotasks', s.macro, 'macro')}
          <div className="pr-lane"><small>Console</small><div className="pr-out">{s.out.map((o, k) => <span key={k}>{o}</span>)}{!s.out.length && <span style={{ opacity: 0.4 }}>—</span>}</div></div>
        </div>
      </>}
      controls={<>
        <Btn tone="primary" onClick={() => setI((v) => Math.min(v + 1, EL_STEPS.length - 1))} disabled={i >= EL_STEPS.length - 1}>Step ▶ ({i}/{EL_STEPS.length - 1})</Btn>
        <Btn onClick={() => { setI(0); setAuto(false); }}>↺ Reset</Btn>
        <Btn onClick={() => setAuto((a) => !a)} disabled={i >= EL_STEPS.length - 1}>{auto ? '⏸ Pause' : '⏵ Auto-play'}</Btn>
      </>}
      note={s.note}
    />
  );
}

/* =====================================================================
   2. React re-renders — model the rules, count the renders
   ===================================================================== */
export function RenderDemo() {
  const [memo, setMemo] = useState(false);
  const [stable, setStable] = useState(true);
  const [c, setC] = useState({ parent: 1, child: 1 });
  const skip = memo && stable;
  const parentChange = () => setC((x) => ({ parent: x.parent + 1, child: x.child + (skip ? 0 : 1) }));
  const propChange = () => setC((x) => ({ parent: x.parent + 1, child: x.child + 1 }));
  return (
    <Demo
      stage={<>
        <pre className="pr-pre">{`function Parent() {
  const [count, setCount] = useState(0);
  const options = ${stable ? 'useMemo(() => ({ dense: true }), [])' : '{ dense: true }  // new object every render'};
  return <Child options={options} />;
}
const Child = ${memo ? 'React.memo(' : ''}function Child({ options }) { … }${memo ? ')' : ''};`}</pre>
        <div className="pb-stats">
          <Stat label="Parent renders" value={c.parent} />
          <Stat label="Child renders" value={c.child} tone={c.child > c.parent - 1 && skip === false ? 'bad' : 'ok'} sub={skip ? 'skipped on parent-only changes' : 'renders every time its parent does'} />
        </div>
      </>}
      controls={<>
        <Check label="Wrap Child in React.memo" checked={memo} onChange={setMemo} />
        <Check label="Keep the options prop referentially stable" checked={stable} onChange={setStable} hint="useMemo / useCallback / module constant" />
        <Btn onClick={parentChange}>Parent state changes</Btn>
        <Btn onClick={propChange}>Child’s data really changes</Btn>
        <Btn tone="danger" onClick={() => setC({ parent: 1, child: 1 })}>Reset counts</Btn>
      </>}
      note="Rule of thumb: a component re-renders when its state changes, its parent re-renders, or a context it reads changes. memo skips the “parent re-rendered” case — but only if props are shallow-equal. A fresh object/array/function each render defeats it."
    />
  );
}

/* =====================================================================
   3. CSS flexbox playground (real flexbox)
   ===================================================================== */
export function FlexDemo() {
  const [dir, setDir] = useState('row');
  const [jc, setJc] = useState('flex-start');
  const [ai, setAi] = useState('stretch');
  const [wrap, setWrap] = useState('nowrap');
  const [gap, setGap] = useState(8);
  const [grow, setGrow] = useState(false);
  const css = `.container {\n  display: flex;\n  flex-direction: ${dir};\n  justify-content: ${jc};\n  align-items: ${ai};\n  flex-wrap: ${wrap};\n  gap: ${gap}px;\n}${grow ? '\n.item:nth-child(2) { flex: 1; }' : ''}`;
  return (
    <Demo
      stage={<>
        <div className="pr-flexbox" style={{ flexDirection: dir, justifyContent: jc, alignItems: ai, flexWrap: wrap, gap, width: wrap === 'wrap' ? 230 : undefined, maxWidth: '100%' }}>
          {[1, 2, 3, 4, 5].map((n) => <div key={n} style={{ ...(grow && n === 2 ? { flex: 1 } : {}), height: ai === 'stretch' ? undefined : 30 + n * 6 }}>{n}</div>)}
        </div>
        <pre className="pr-pre">{css}</pre>
      </>}
      controls={<>
        <Seg label="flex-direction" value={dir} onChange={setDir} options={[{ v: 'row', l: 'row' }, { v: 'column', l: 'column' }]} />
        <Seg label="justify-content (main axis)" value={jc} onChange={setJc} options={[{ v: 'flex-start', l: 'start' }, { v: 'center', l: 'center' }, { v: 'space-between', l: 'between' }, { v: 'flex-end', l: 'end' }]} />
        <Seg label="align-items (cross axis)" value={ai} onChange={setAi} options={[{ v: 'stretch', l: 'stretch' }, { v: 'flex-start', l: 'start' }, { v: 'center', l: 'center' }, { v: 'flex-end', l: 'end' }]} />
        <Seg label="flex-wrap (container 230px)" value={wrap} onChange={setWrap} options={[{ v: 'nowrap', l: 'nowrap' }, { v: 'wrap', l: 'wrap' }]} />
        <Slider label="gap" value={gap} onChange={setGap} min={0} max={32} fmt={(v) => `${v}px`} />
        <Check label="Item 2 gets flex: 1" checked={grow} onChange={setGrow} />
      </>}
      note="Flexbox is one-dimensional: justify-content works along the main axis, align-items across it — and switching to column swaps which is which."
    />
  );
}

/* =====================================================================
   4. Transaction isolation anomalies
   ===================================================================== */
const LEVELS = ['READ UNCOMMITTED', 'READ COMMITTED', 'REPEATABLE READ', 'SERIALIZABLE'];
const SCEN = {
  dirty: { name: 'Dirty read', allow: [1, 0, 0, 0], steps: (bad) => [
    ['T1', "UPDATE accounts SET balance = 50 WHERE id = 1;  -- not committed", ''],
    ['T2', 'SELECT balance FROM accounts WHERE id = 1;', bad ? '→ 50  (uncommitted value!)' : '→ 100  (last committed value)'],
    ['T1', 'ROLLBACK;', 'balance is 100 again'],
  ], verdict: (bad) => (bad ? 'T2 acted on a balance of 50 that never officially existed.' : 'T2 only ever saw committed data.') },
  nonrep: { name: 'Non-repeatable read', allow: [1, 1, 0, 0], steps: (bad) => [
    ['T1', 'SELECT balance FROM accounts WHERE id = 1;', '→ 100'],
    ['T2', 'UPDATE accounts SET balance = 50 WHERE id = 1; COMMIT;', ''],
    ['T1', 'SELECT balance FROM accounts WHERE id = 1;  -- same query', bad ? '→ 50  (changed mid-transaction)' : '→ 100  (same snapshot)'],
  ], verdict: (bad) => (bad ? 'The same query returned two different answers inside one transaction.' : 'T1 keeps seeing a consistent snapshot.') },
  phantom: { name: 'Phantom read', allow: [1, 1, 1, 0], steps: (bad) => [
    ['T1', "SELECT COUNT(*) FROM orders WHERE status = 'open';", '→ 2'],
    ['T2', "INSERT INTO orders (status) VALUES ('open'); COMMIT;", ''],
    ['T1', "SELECT COUNT(*) FROM orders WHERE status = 'open';", bad ? '→ 3  (a phantom row appeared)' : '→ 2  (no phantom)'],
  ], verdict: (bad) => (bad ? 'A new row matching the predicate appeared. (PostgreSQL’s REPEATABLE READ is snapshot-based and blocks this; the SQL standard allows it.)' : 'The result set is stable.') },
  skew: { name: 'Write skew', allow: [1, 1, 1, 0], steps: (bad) => [
    ['T1', 'SELECT COUNT(*) FROM doctors WHERE on_call;  -- rule: at least 1', '→ 2'],
    ['T2', 'SELECT COUNT(*) FROM doctors WHERE on_call;', '→ 2'],
    ['T1', "UPDATE doctors SET on_call = false WHERE name = 'Alice'; COMMIT;", ''],
    ['T2', "UPDATE doctors SET on_call = false WHERE name = 'Bob'; COMMIT;", bad ? 'commits OK → 0 doctors on call!' : 'ERROR: could not serialize access → retry'],
  ], verdict: (bad) => (bad ? 'Each transaction was valid alone; together they broke the invariant. Snapshot isolation cannot see it.' : 'The database aborted one transaction; your code must retry it.') },
};
export function IsolationDemo() {
  const [sc, setSc] = useState('dirty');
  const [lv, setLv] = useState(1);
  const s = SCEN[sc];
  const bad = !!s.allow[lv];
  return (
    <Demo
      stage={<>
        <table className="pr-table">
          <thead><tr><th>Tx</th><th>Statement</th><th>Result</th></tr></thead>
          <tbody>{s.steps(bad).map((r, k) => <tr key={k}><td><b>{r[0]}</b></td><td><code>{r[1]}</code></td><td className={r[2].includes('!') || r[2].includes('changed') || r[2].includes('phantom') || r[2].includes('uncommitted') ? 'bad' : ''}>{r[2]}</td></tr>)}</tbody>
        </table>
        <div className="pb-stats">
          <Stat label="Isolation level" value={LEVELS[lv]} />
          <Stat label={s.name} value={bad ? 'POSSIBLE ✗' : 'PREVENTED ✓'} tone={bad ? 'bad' : 'ok'} />
        </div>
        <p className="pb-note">{s.verdict(bad)}</p>
      </>}
      controls={<>
        <Seg label="Anomaly" value={sc} onChange={setSc} options={Object.entries(SCEN).map(([v, x]) => ({ v, l: x.name }))} />
        <Slider label="Isolation level" value={lv} onChange={setLv} min={0} max={3} fmt={(v) => LEVELS[v]} hint="Higher = fewer anomalies, more blocking or retries." />
      </>}
    />
  );
}

/* =====================================================================
   5. N+1 queries
   ===================================================================== */
export function NPlusOneDemo() {
  const [n, setN] = useState(25);
  const [rtt, setRtt] = useState(2);
  const [mode, setMode] = useState('n1');
  const q = mode === 'n1' ? 1 + n : mode === 'join' ? 1 : 2;
  const ms = q * rtt + n * 0.05;
  const sql = mode === 'n1'
    ? [`SELECT * FROM posts LIMIT ${n};`, ...Array.from({ length: Math.min(3, n) }, (_, i) => `SELECT * FROM users WHERE id = ${i + 1};  -- per post`), n > 3 ? `… ${n - 3} more queries` : ''].filter(Boolean)
    : mode === 'join'
      ? [`SELECT p.*, u.name FROM posts p JOIN users u ON u.id = p.user_id LIMIT ${n};`]
      : [`SELECT * FROM posts LIMIT ${n};`, 'SELECT * FROM users WHERE id IN (1, 2, 3, …);  -- one batch'];
  return (
    <Demo
      stage={<>
        <pre className="pr-pre">{sql.join('\n')}</pre>
        <div className="pb-stats">
          <Stat label="Queries" value={q} tone={q > 10 ? 'bad' : 'ok'} />
          <Stat label="DB time (round trips)" value={fmtMs(ms)} tone={ms > 50 ? 'bad' : 'ok'} />
        </div>
        <Meter value={ms} max={Math.max(60, ms)} label="Latency added to the request" right={fmtMs(ms)} />
      </>}
      controls={<>
        <Seg label="Loading strategy" value={mode} onChange={setMode} options={[{ v: 'n1', l: 'N+1 (lazy)' }, { v: 'join', l: 'JOIN' }, { v: 'batch', l: 'Batch IN' }]} />
        <Slider label="Rows on the page (N)" value={n} onChange={setN} min={1} max={100} />
        <Slider label="App ↔ DB round trip" value={rtt} onChange={setRtt} min={1} max={10} fmt={(v) => `${v} ms`} hint="Cross-AZ or a managed DB makes each trip pricier." />
      </>}
      note="N+1 hides in ORMs: looping over posts and touching post.author fires one query per row. Each query is fast; the round trips are what hurt."
    />
  );
}

/* =====================================================================
   6. What happens before the first byte (DNS → TCP → TLS → HTTP)
   ===================================================================== */
export function NetworkDemo() {
  const [rtt, setRtt] = useState(80);
  const [tls, setTls] = useState('1.3');
  const [reuse, setReuse] = useState(false);
  const [quic, setQuic] = useState(false);
  const rows = useMemo(() => {
    const r = [];
    if (!reuse) {
      r.push({ k: 'DNS', a: '→ A? example.com', b: '← 93.184.216.34', rtt: 1 });
      if (quic) r.push({ k: 'QUIC+TLS', a: '→ Initial (ClientHello)', b: '← ServerHello, cert, done', rtt: 1 });
      else {
        r.push({ k: 'TCP', a: '→ SYN … ACK →', b: '← SYN-ACK', rtt: 1 });
        r.push({ k: `TLS ${tls}`, a: tls === '1.3' ? '→ ClientHello (+key share)' : '→ ClientHello … key exchange', b: tls === '1.3' ? '← ServerHello, cert, Finished' : '← ServerHello, cert … Finished', rtt: tls === '1.3' ? 1 : 2 });
      }
    }
    r.push({ k: 'HTTP', a: '→ GET /', b: '← 200 OK (first byte)', rtt: 1 });
    return r;
  }, [tls, reuse, quic]);
  const total = rows.reduce((s, x) => s + x.rtt, 0);
  let acc = 0;
  return (
    <Demo
      stage={<>
        <div className="pr-pkt">
          {rows.map((x) => { acc += x.rtt; return (
            <div key={x.k} className="pr-pkt-row on">
              <b>{x.k}</b>
              <div><div className="arrow">{x.a} &nbsp;|&nbsp; {x.b}</div></div>
              <b>+{x.rtt * rtt} ms</b>
            </div>
          ); })}
        </div>
        <div className="pb-stats">
          <Stat label="Round trips before first byte" value={total} />
          <Stat label="Time to first byte (network only)" value={fmtMs(total * rtt)} tone={total * rtt > 400 ? 'bad' : 'ok'} />
        </div>
      </>}
      controls={<>
        <Slider label="Round-trip time" value={rtt} onChange={setRtt} min={10} max={300} step={10} fmt={(v) => `${v} ms`} hint="Same city ≈ 10 ms · cross-continent ≈ 150 ms." />
        <Seg label="TLS version" value={tls} onChange={setTls} options={[{ v: '1.2', l: 'TLS 1.2' }, { v: '1.3', l: 'TLS 1.3' }]} />
        <Check label="HTTP/3 (QUIC): transport + crypto in one trip" checked={quic} onChange={setQuic} />
        <Check label="Reuse an existing connection (keep-alive)" checked={reuse} onChange={setReuse} hint="Skips DNS, TCP and TLS entirely." />
      </>}
      note="Latency is mostly round trips, not bandwidth. That is why CDNs (shorter RTT), keep-alive, TLS 1.3 and HTTP/3 all help."
    />
  );
}

/* =====================================================================
   7. LRU cache
   ===================================================================== */
export function LruDemo() {
  const [cap, setCap] = useState(4);
  const [order, setOrder] = useState(['A', 'B', 'C']);
  const [stat, setStat] = useState({ hit: 0, miss: 0 });
  const [log, setLog] = useState('Click a key to GET it. On a miss we “load” it and PUT it in the cache.');
  const [flash, setFlash] = useState('');
  const KEYS = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
  const get = (k) => {
    setFlash(k);
    if (order.includes(k)) {
      setOrder([k, ...order.filter((x) => x !== k)]);
      setStat((s) => ({ ...s, hit: s.hit + 1 }));
      setLog(`HIT ${k}: moved to the front (most recently used). O(1) with hash map + doubly linked list.`);
    } else {
      let next = [k, ...order]; let ev = '';
      if (next.length > cap) { ev = next[next.length - 1]; next = next.slice(0, cap); }
      setOrder(next);
      setStat((s) => ({ ...s, miss: s.miss + 1 }));
      setLog(`MISS ${k}: loaded and inserted at the front.${ev ? ` Cache full → evicted least-recently-used “${ev}”.` : ''}`);
    }
  };
  const resize = (v) => { setCap(v); setOrder((o) => o.slice(0, v)); };
  const total = stat.hit + stat.miss;
  return (
    <Demo
      stage={<>
        <div className="pr-cache">
          {order.map((k, i) => <div key={k} className={`pr-slot ${i === 0 ? 'head' : ''} ${i === order.length - 1 && order.length === cap ? 'tail' : ''} ${flash === k ? 'hit' : ''}`}>{k}<small>{i === 0 ? 'MRU' : i === order.length - 1 && order.length === cap ? 'next victim' : '·'}</small></div>)}
          {!order.length && <span style={{ color: 'var(--muted)' }}>empty</span>}
        </div>
        <div className="pb-stats">
          <Stat label="Hits" value={stat.hit} tone="ok" /><Stat label="Misses" value={stat.miss} tone={stat.miss > stat.hit ? 'bad' : ''} />
          <Stat label="Hit ratio" value={total ? `${Math.round((stat.hit / total) * 100)}%` : '–'} />
        </div>
      </>}
      controls={<>
        <div className="pb-ctl"><div className="pb-ctl-head"><span>GET key</span></div><div className="pb-seg">{KEYS.map((k) => <button key={k} onClick={() => get(k)}>{k}</button>)}</div></div>
        <Slider label="Capacity" value={cap} onChange={resize} min={2} max={6} />
        <Btn tone="danger" onClick={() => { setOrder([]); setStat({ hit: 0, miss: 0 }); setLog('Cleared.'); }}>Clear</Btn>
      </>}
      note={log}
    />
  );
}

/* =====================================================================
   8. STAR answer coach
   ===================================================================== */
const words = (t) => (t.trim() ? t.trim().split(/\s+/).length : 0);
export function StarDemo() {
  const [f, setF] = useState({ s: '', t: '', a: '', r: '' });
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const wc = { s: words(f.s), t: words(f.t), a: words(f.a), r: words(f.r) };
  const total = wc.s + wc.t + wc.a + wc.r;
  const I = (f.a.match(/\bI\b/g) || []).length; const WE = (f.a.match(/\bwe\b/gi) || []).length;
  const flags = [
    { l: 'Setup is brief (≤ 25% of the answer)', ok: total > 20 && (wc.s + wc.t) / total <= 0.3, show: total > 20 },
    { l: 'Action is the longest part', ok: wc.a >= Math.max(wc.s, wc.t, wc.r), show: total > 20 },
    { l: 'Says “I” (your actions), not only “we”', ok: I >= 2 && I >= WE, show: wc.a > 8 },
    { l: 'Result has a number', ok: /\d/.test(f.r), show: wc.r > 3 },
    { l: 'Mentions a lesson / what you’d change', ok: /learn|next time|differently|improv|realis/i.test(f.s + f.t + f.a + f.r), show: total > 30 },
    { l: 'Spoken length 60–150 s (~130 words/min)', ok: total / 130 * 60 >= 60 && total / 130 * 60 <= 150, show: total > 30 },
  ];
  const fields = [['s', 'Situation', 'Where, when, what was at stake? (1–2 sentences)'], ['t', 'Task', 'What was YOUR responsibility or goal?'], ['a', 'Action', 'What did YOU do — step by step, with decisions and trade-offs?'], ['r', 'Result', 'Outcome with numbers, plus what you learned.']];
  return (
    <Demo
      stage={<div className="pr-star">
        {fields.map(([k, n, ph]) => <label key={k}><span>{n} <small style={{ color: 'var(--muted)', fontWeight: 500 }}>· {wc[k]} words</small></span><textarea value={f[k]} onChange={set(k)} placeholder={ph} /></label>)}
      </div>}
      controls={<>
        <Stat label="Spoken length" value={`${Math.round((total / 130) * 60)} s`} sub={`${total} words · aim for 90–120 s`} tone={total / 130 * 60 > 150 ? 'bad' : ''} />
        <div className="pr-flags">{flags.map((x) => <span key={x.l} className={x.show ? (x.ok ? 'ok' : 'bad') : ''}>{x.ok && x.show ? '✓' : x.show ? '✗' : '○'} {x.l}</span>)}</div>
      </>}
      note="Draft a real story here. Nothing leaves your browser. Practise saying it aloud with a timer."
    />
  );
}

/* =====================================================================
   9. Back-of-envelope estimator
   ===================================================================== */
const bytes = (b) => { const u = ['B', 'KB', 'MB', 'GB', 'TB', 'PB']; let i = 0; let v = b; while (v >= 1000 && i < u.length - 1) { v /= 1000; i++; } return `${+v.toFixed(v >= 100 ? 0 : 1)} ${u[i]}`; };
export function EstimateDemo() {
  const [dau, setDau] = useState(50);      // millions
  const [acts, setActs] = useState(10);    // writes per user per day
  const [ratio, setRatio] = useState(20);  // reads per write
  const [kb, setKb] = useState(2);
  const [peak, setPeak] = useState(3);
  const [years, setYears] = useState(3);
  const r = useMemo(() => {
    const wDay = dau * 1e6 * acts;
    const wQps = wDay / 86400; const rQps = wQps * ratio;
    const day = wDay * kb * 1e3;
    return { wDay, wQps, rQps, wPeak: wQps * peak, rPeak: rQps * peak, day, total: day * 365 * years, egress: rQps * peak * kb * 1e3 * 8 };
  }, [dau, acts, ratio, kb, peak, years]);
  return (
    <Demo
      stage={<>
        <table className="pr-table">
          <tbody>
            <tr><th>Writes / day</th><td>{fmtN(r.wDay)}</td></tr>
            <tr><th>Write QPS (avg → peak)</th><td>{fmtN(r.wQps)} → <b>{fmtN(r.wPeak)}</b></td></tr>
            <tr><th>Read QPS (avg → peak)</th><td>{fmtN(r.rQps)} → <b>{fmtN(r.rPeak)}</b></td></tr>
            <tr><th>New data / day</th><td>{bytes(r.day)}</td></tr>
            <tr><th>Storage after {years} yr (before replication)</th><td><b>{bytes(r.total)}</b> · ×3 replicas = {bytes(r.total * 3)}</td></tr>
            <tr><th>Peak read bandwidth</th><td>{bytes(r.egress / 8)}/s ≈ {fmtN(r.egress / 1e9)} Gbps</td></tr>
          </tbody>
        </table>
        <p className="pb-note">Rules of thumb: 1 day ≈ 10⁵ s (86 400). 1 M requests/day ≈ 12 QPS. One well-tuned SQL node ≈ low thousands of write QPS; a Redis node ≈ 100 K ops/s.</p>
      </>}
      controls={<>
        <Slider label="Daily active users" value={dau} onChange={setDau} min={1} max={500} fmt={(v) => `${v} M`} />
        <Slider label="Writes per user per day" value={acts} onChange={setActs} min={1} max={100} />
        <Slider label="Reads per write" value={ratio} onChange={setRatio} min={1} max={200} />
        <Slider label="Payload per write" value={kb} onChange={setKb} min={1} max={500} fmt={(v) => `${v} KB`} />
        <Slider label="Peak ÷ average" value={peak} onChange={setPeak} min={1} max={10} fmt={(v) => `×${v}`} />
        <Slider label="Retention" value={years} onChange={setYears} min={1} max={10} fmt={(v) => `${v} yr`} />
      </>}
    />
  );
}

export const DEMOS = {
  'event-loop': EventLoopDemo,
  'react-rendering': RenderDemo,
  'css-layout': FlexDemo,
  'transactions-isolation': IsolationDemo,
  'n-plus-one': NPlusOneDemo,
  'network-journey': NetworkDemo,
  'lru-cache': LruDemo,
  'star-method': StarDemo,
  'estimation': EstimateDemo,
};
