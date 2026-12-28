import { useEffect, useMemo, useRef, useState } from 'react';

/* Labs for the deep-dive lessons in ./more. Same building blocks and CSS (.lab-*) as labs.jsx. */

const Seg = ({ value, onChange, options }) => (
  <div className="lab-seg" role="group">
    {options.map(([v, l]) => <button key={String(v)} className={value === v ? 'on' : ''} aria-pressed={value === v} onClick={() => onChange(v)}>{l}</button>)}
  </div>
);
const Card = ({ title, children }) => <div className="lab-card"><h5>{title}</h5>{children}</div>;
const Meter = ({ pct, bad }) => <div className={`lab-meter ${bad ? 'bad' : ''}`}><i style={{ width: `${Math.max(1, Math.min(100, pct))}%` }} /></div>;
const nf = (n) => n.toLocaleString('en-US');

/* Drives a 0..total clock (in simulated ms). `speed` = simulated ms per real ms. */
function useClock(total, speed) {
  const [t, setT] = useState(total);
  const raf = useRef(0);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  const start = () => {
    cancelAnimationFrame(raf.current);
    const t0 = performance.now();
    const tick = (now) => {
      const v = Math.min(total, Math.max(0, now - t0) * speed);
      setT(v);
      if (v < total) raf.current = requestAnimationFrame(tick);
    };
    setT(0);
    raf.current = requestAnimationFrame(tick);
  };
  return [t, start];
}

/* ---------- SQL: OFFSET vs keyset ---------- */
function PaginationLab() {
  const [exp, setExp] = useState(0);
  const size = 20;
  const page = Math.round(10 ** exp);
  const offset = (page - 1) * size;
  const offRows = offset + size;
  const keyRows = size;
  const scale = (n) => (Math.log10(n) / 7) * 100;
  return (
    <div className="lab">
      <div className="lab-row">
        <label htmlFor="pg-range">Page <b>{nf(page)}</b></label>
        <input id="pg-range" type="range" min="0" max="5" step="0.05" value={exp} onChange={(e) => setExp(+e.target.value)} style={{ flex: 1, minWidth: 160 }} />
        {[1, 100, 100000].map((p) => <button key={p} className="lab-btn" onClick={() => setExp(Math.log10(p))}>page {nf(p)}</button>)}
      </div>
      <div className="lab-grid2">
        <Card title="OFFSET">
          <pre className="lab-pre">{`ORDER BY id DESC\nLIMIT ${size} OFFSET ${nf(offset)}`}</pre>
          <p><span className="lab-stat">{nf(offRows)}</span> rows walked, {nf(offset)} thrown away</p>
          <Meter pct={scale(offRows)} bad={offRows > 10000} />
        </Card>
        <Card title="Keyset">
          <pre className="lab-pre">{`WHERE id < :last_id\nORDER BY id DESC LIMIT ${size}`}</pre>
          <p><span className="lab-stat">{nf(keyRows)}</span> rows walked after one index seek</p>
          <Meter pct={scale(keyRows)} />
        </Card>
      </div>
      <p className={`lab-note ${page > 500 ? 'bad' : 'ok'}`}>{page === 1 ? 'On page 1 both do the same work. This is why the problem is missed in testing.' : `OFFSET does ${nf(Math.round(offRows / keyRows))}× the work for the same 20 rows. (Bars use a logarithmic scale.)`}</p>
    </div>
  );
}

/* ---------- SQL: partition pruning ---------- */
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function PartitionLab() {
  const [q, setQ] = useState('month');
  const [m, setM] = useState(4);
  const [dropped, setDropped] = useState([]);
  const hit = (i) => q === 'cust' || q === 'func' || (q === 'month' ? i === m : i >= m && i < m + 3);
  const live = MONTHS.map((_, i) => i).filter((i) => !dropped.includes(i));
  const read = live.filter(hit);
  const sql = { month: `WHERE placed_at >= '${MONTHS[m]} 1' AND placed_at < next month`, quarter: `WHERE placed_at in ${MONTHS[m]} + 2 months`, cust: 'WHERE customer_id = 42', func: `WHERE MONTH(placed_at) = ${m + 1}` }[q];
  return (
    <div className="lab">
      <div className="lab-row"><Seg value={q} onChange={setQ} options={[['month', 'one month'], ['quarter', 'three months'], ['cust', 'by customer only'], ['func', 'MONTH(placed_at)']]} /></div>
      <pre className="lab-pre">SELECT SUM(total) FROM orders {sql};</pre>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(64px, 1fr))', gap: 6 }}>
        {MONTHS.map((name, i) => {
          const gone = dropped.includes(i); const on = !gone && hit(i);
          return (
            <button key={name} className="lab-btn" disabled={gone} onClick={() => setM(i)} aria-label={`${name} partition${on ? ', read' : ''}`}
              style={{ padding: '12px 4px', borderColor: on ? '#3ddc84' : undefined, background: on ? 'rgba(61,220,132,.2)' : undefined }}>
              {name}<br /><small>{gone ? 'dropped' : on ? 'read' : 'skipped'}</small>
            </button>
          );
        })}
      </div>
      <div className="lab-row">
        <button className="lab-btn" disabled={live.length <= 1} onClick={() => setDropped((d) => [...d, live[0]])}>DROP oldest partition</button>
        <button className="lab-btn" onClick={() => setDropped([])}>reset</button>
      </div>
      <p className={`lab-note ${read.length > 3 ? 'bad' : 'ok'}`}>
        <b>{read.length} of {live.length}</b> partitions read (about {nf(read.length * 30)}M rows).{' '}
        {q === 'cust' && 'There is no condition on the partition column, so nothing can be skipped.'}
        {q === 'func' && 'Wrapping the column in MONTH() hides it from the optimiser, so pruning is lost. Use a date range.'}
        {(q === 'month' || q === 'quarter') && 'The date range matches the partition column, so the other months are never opened. Click a month to move the range.'}
      </p>
    </div>
  );
}

/* ---------- Next.js: waterfall vs parallel vs streaming ---------- */
const CALLS = [['profile', 100, '#4cc9f0'], ['orders', 300, '#f5c542'], ['notifications', 200, '#b57bff'], ['recommendations', 800, '#ff8a5c']];
const TOTAL = CALLS.reduce((a, c) => a + c[1], 0);
function WaterfallLab() {
  const [mode, setMode] = useState('seq');
  const [t, start] = useClock(TOTAL, 0.55);
  let acc = 0;
  const bars = CALLS.map(([n, d, c]) => { const s = mode === 'seq' ? acc : 0; acc += d; return { n, d, c, s, e: s + d }; });
  const done = Math.max(...bars.map((b) => b.e));
  const first = mode === 'stream' ? Math.min(...bars.map((b) => b.e)) : done;
  const pick = (m) => { setMode(m); start(); };
  return (
    <div className="lab">
      <div className="lab-row"><Seg value={mode} onChange={pick} options={[['seq', 'await one by one'], ['par', 'Promise.all'], ['stream', 'Suspense streaming']]} /><button className="lab-btn go" onClick={start}>▶ Load page</button></div>
      <div style={{ display: 'grid', gap: 7 }}>
        {bars.map((b) => (
          <div key={b.n} style={{ display: 'grid', gridTemplateColumns: '118px 1fr', gap: 8, alignItems: 'center', fontSize: 13.5 }}>
            <span>{b.n} <small>{b.d} ms</small></span>
            <div style={{ position: 'relative', height: 18, borderRadius: 6, background: 'rgba(255,255,255,.06)' }}>
              <i style={{ position: 'absolute', left: `${(b.s / TOTAL) * 100}%`, width: `${(Math.max(0, Math.min(t, b.e) - b.s) / TOTAL) * 100}%`, top: 0, bottom: 0, borderRadius: 6, background: b.c }} />
            </div>
          </div>
        ))}
      </div>
      <div className="lab-grid2">
        {bars.map((b) => {
          const vis = mode === 'stream' ? t >= b.e : t >= done;
          return <div key={b.n} className="lab-card" style={{ opacity: vis ? 1 : 0.45, borderColor: vis ? b.c : undefined, transition: 'opacity .25s' }}><h5>{b.n}</h5>{vis ? 'visible ✓' : mode === 'stream' ? 'skeleton…' : 'blank'}</div>;
        })}
      </div>
      <p className={`lab-note ${mode === 'seq' ? 'bad' : 'ok'}`}>First content after <b>{first} ms</b>, everything after <b>{done} ms</b>. {mode === 'seq' ? 'The total is the sum of all four, although no call needs another one.' : mode === 'par' ? 'The total is the slowest call, but the user still waits for it before seeing anything.' : 'The same total as parallel, but each part appears as soon as it is ready.'}</p>
    </div>
  );
}

/* ---------- Next.js: tags vs paths ---------- */
const ENTRIES = [
  { id: '/', name: 'Home (featured)', tags: ['products', 'product-42'], uses42: true },
  { id: '/phones', name: 'Phones list', tags: ['products', 'product-42', 'product-43'], uses42: true },
  { id: '/p/42', name: 'Phone 42', tags: ['products', 'product-42'], uses42: true },
  { id: '/p/99', name: 'Laptop 99', tags: ['products', 'product-99'], uses42: false },
  { id: '/blog', name: 'Blog', tags: ['posts'], uses42: false },
];
function CacheTagsLab() {
  const fresh = () => Object.fromEntries(ENTRIES.map((e) => [e.id, { price: 500, state: 'cached' }]));
  const [db, setDb] = useState(500);
  const [cache, setCache] = useState(fresh);
  const [msg, setMsg] = useState('Every page is cached with price ₹500. Change the price first.');
  const expire = (test, label) => {
    const n = ENTRIES.filter(test).length;
    setCache((c) => Object.fromEntries(ENTRIES.map((e) => [e.id, test(e) ? { ...c[e.id], state: 'expired' } : c[e.id]])));
    setMsg(`${label} expired ${n} ${n === 1 ? 'entry' : 'entries'}. Click a page to visit it.`);
  };
  const visit = (e) => {
    const c = cache[e.id];
    if (c.state === 'expired') { setCache((o) => ({ ...o, [e.id]: { price: db, state: 'cached' } })); setMsg(`${e.id}: cache miss. Rebuilt from the database.`); } else setMsg(`${e.id}: cache hit${e.uses42 && c.price !== db ? '. The visitor sees the OLD price!' : ', and it is correct.'}`);
  };
  const wrong = ENTRIES.filter((e) => e.uses42 && cache[e.id].price !== db && cache[e.id].state === 'cached').length;
  const lost = ENTRIES.filter((e) => !e.uses42 && cache[e.id].state === 'expired').length;
  return (
    <div className="lab">
      <div className="lab-row">
        <b>Database: product 42 = ₹{db}</b>
        <button className="lab-btn go" onClick={() => { setDb((d) => d - 50); setMsg('The database changed. The cache does not know.'); }}>admin lowers price</button>
      </div>
      <div className="lab-row">
        <button className="lab-btn" onClick={() => expire((e) => e.id === '/p/42', "revalidatePath('/p/42')")}>path /p/42</button>
        <button className="lab-btn" onClick={() => expire((e) => e.tags.includes('product-42'), "updateTag('product-42')")}>tag product-42</button>
        <button className="lab-btn" onClick={() => expire((e) => e.tags.includes('products'), "updateTag('products')")}>tag products</button>
        <button className="lab-btn" onClick={() => { setDb(500); setCache(fresh()); setMsg('Reset.'); }}>reset</button>
      </div>
      <div className="lab-grid2">
        {ENTRIES.map((e) => {
          const c = cache[e.id]; const stale = e.uses42 && c.state === 'cached' && c.price !== db;
          return (
            <button key={e.id} className="lab-card" onClick={() => visit(e)} style={{ textAlign: 'left', color: 'inherit', font: 'inherit', cursor: 'pointer', borderColor: stale ? '#ff3b4e' : c.state === 'expired' ? '#f5c542' : '#3ddc84' }}>
              <h5>{e.id}</h5>{e.name}{e.uses42 && <> · ₹{c.price}</>}<br />
              <small>{c.state === 'expired' ? '⏳ expired' : stale ? '✗ stale' : '✓ fresh'} · {e.tags.join(', ')}</small>
            </button>
          );
        })}
      </div>
      <p className={`lab-note ${wrong ? 'bad' : lost ? 'warn' : 'ok'}`} aria-live="polite">{msg} {wrong ? `${wrong} page(s) show a wrong price.` : ''}{lost ? ` ${lost} unrelated page(s) will be rebuilt for nothing.` : ''}</p>
    </div>
  );
}

/* ---------- React: when to show a validation error ---------- */
const emailError = (v) => (!v ? 'Email is required' : /^\S+@\S+\.\S+$/.test(v) ? '' : 'Enter a valid email, like name@site.com');
function FormTimingLab() {
  const [mode, setMode] = useState('blur');
  const [v, setV] = useState('');
  const [touched, setTouched] = useState(false);
  const [sent, setSent] = useState(false);
  const [noise, setNoise] = useState(0);
  const [ok, setOk] = useState(false);
  const err = emailError(v);
  const show = err && (mode === 'change' ? v.length > 0 || sent : mode === 'blur' ? touched || sent : sent);
  const reset = (m) => { setMode(m); setV(''); setTouched(false); setSent(false); setNoise(0); setOk(false); };
  return (
    <div className="lab">
      <div className="lab-row"><b>Show errors:</b><Seg value={mode} onChange={reset} options={[['change', 'on every key'], ['blur', 'after leaving the field'], ['submit', 'only on submit']]} /></div>
      <form className="lab-card" noValidate onSubmit={(e) => { e.preventDefault(); setSent(true); setOk(!err); }}>
        <label htmlFor="ft-email" style={{ display: 'block', marginBottom: 4 }}>Email</label>
        <div className="lab-row">
          <input id="ft-email" className="lab-in" type="email" value={v} autoComplete="off" aria-invalid={!!show} aria-describedby="ft-err"
            onChange={(e) => { const x = e.target.value; setV(x); setOk(false); if (emailError(x) && mode === 'change') setNoise((n) => n + 1); }}
            onBlur={() => setTouched(true)} style={{ flex: 1, minWidth: 160, borderColor: show ? '#ff3b4e' : undefined }} />
          <button className="lab-btn go">Join</button>
        </div>
        <p id="ft-err" role="alert" style={{ minHeight: 22, margin: '6px 0 0', color: '#ff9aa2', fontSize: 14 }}>{show ? `⚠ ${err}` : ''}</p>
      </form>
      <div className="lab-grid2">
        <Card title="State">touched: <b>{String(touched)}</b><br />submitted: <b>{String(sent)}</b><br />error (computed): <b>{err || 'none'}</b></Card>
        <Card title="How it feels">{ok ? '✅ Accepted' : mode === 'change' ? `Told off ${noise} time(s) while still typing.` : mode === 'blur' ? 'Quiet while you type, then live while you correct it.' : 'Quiet until submit. Fine for one field, unpleasant with eight.'}</Card>
      </div>
      <p className="lab-note">Type an address slowly in each mode. The rule is identical; only the moment of showing it differs.</p>
    </div>
  );
}

/* ---------- React: search race ---------- */
const REQS = [{ q: 're', start: 0, dur: 1800 }, { q: 'react', start: 500, dur: 500 }];
const RACE_END = 2100;
function RaceLab() {
  const [fix, setFix] = useState(false);
  const [t, start] = useClock(RACE_END, 1);
  const arrivals = REQS.map((r) => ({ ...r, end: r.start + r.dur }));
  const aborted = (r) => fix && r.q === 're' && t >= REQS[1].start;
  const landed = arrivals.filter((r) => t >= r.end && !aborted(r)).sort((a, b) => b.end - a.end)[0];
  const box = t >= REQS[1].start ? 'react' : 're';
  const wrong = landed && landed.q !== box;
  return (
    <div className="lab">
      <div className="lab-row"><Seg value={fix} onChange={(v) => { setFix(v); start(); }} options={[[false, 'no cleanup'], [true, 'abort in cleanup']]} /><button className="lab-btn go" onClick={start}>▶ Type “re” then “react”</button></div>
      {arrivals.map((r) => {
        const stop = aborted(r);
        const end = stop ? REQS[1].start : r.end;
        return (
          <div key={r.q} style={{ display: 'grid', gridTemplateColumns: '92px 1fr 90px', gap: 8, alignItems: 'center', fontSize: 13.5 }}>
            <code>q={r.q}</code>
            <div style={{ position: 'relative', height: 16, borderRadius: 6, background: 'rgba(255,255,255,.06)' }}>
              <i style={{ position: 'absolute', left: `${(r.start / RACE_END) * 100}%`, width: `${(Math.max(0, Math.min(t, end) - r.start) / RACE_END) * 100}%`, top: 0, bottom: 0, borderRadius: 6, background: stop ? '#6b7280' : r.q === 'react' ? '#3ddc84' : '#f5c542' }} />
            </div>
            <span>{stop ? '✋ aborted' : t >= r.end ? 'arrived' : t >= r.start ? 'waiting…' : ''}</span>
          </div>
        );
      })}
      <div className="lab-grid2">
        <Card title="Search box"><span className="lab-stat">{box}</span></Card>
        <Card title="Results on screen">{landed ? <span style={{ color: wrong ? '#ff9aa2' : '#3ddc84' }}>{wrong ? '✗' : '✓'} results for “{landed.q}”</span> : 'loading…'}</Card>
      </div>
      <p className={`lab-note ${t < RACE_END ? '' : wrong ? 'bad' : 'ok'}`}>{t < RACE_END ? 'The first, broad search is slower than the second one.' : wrong ? 'The late reply for “re” overwrote the correct results, and nothing will repair it.' : 'The cleanup aborted the first request, so only the newest reply can reach the screen.'}</p>
    </div>
  );
}

/* ---------- React: virtualised list (real DOM) ---------- */
const ROW_H = 30; const VIEW_H = 240;
function VirtualLab() {
  const [virt, setVirt] = useState(true);
  const [n, setN] = useState(2000);
  const [top, setTop] = useState(0);
  const box = useRef(null);
  const [nodes, setNodes] = useState(0);
  const [ms, setMs] = useState(null);
  const from = virt ? Math.max(0, Math.floor(top / ROW_H) - 3) : 0;
  const to = virt ? Math.min(n, Math.ceil((top + VIEW_H) / ROW_H) + 3) : n;
  const rows = useMemo(() => Array.from({ length: Math.max(0, to - from) }, (_, i) => from + i), [from, to]);
  useEffect(() => { setNodes(box.current ? box.current.querySelectorAll('[data-row]').length : 0); }, [rows]);
  const change = (fn) => {
    const t0 = performance.now();
    if (box.current) box.current.scrollTop = 0;
    setTop(0); fn();
    requestAnimationFrame(() => requestAnimationFrame(() => setMs(Math.round(performance.now() - t0))));
  };
  return (
    <div className="lab">
      <div className="lab-row">
        <Seg value={virt} onChange={(v) => change(() => setVirt(v))} options={[[false, 'render every row'], [true, 'virtualised']]} />
        <Seg value={n} onChange={(v) => change(() => setN(v))} options={[[200, '200 rows'], [2000, '2,000'], [8000, '8,000']]} />
      </div>
      <div ref={box} tabIndex={0} role="region" aria-label="Scrollable list" onScroll={(e) => virt && setTop(e.currentTarget.scrollTop)} style={{ height: VIEW_H, overflow: 'auto', border: '1px solid var(--line)', borderRadius: 12 }}>
        <div style={{ height: n * ROW_H, position: 'relative' }}>
          {rows.map((i) => (
            <div key={i} data-row style={{ position: 'absolute', top: i * ROW_H, left: 0, right: 0, height: ROW_H, padding: '5px 12px', fontSize: 13.5, display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--line)' }}>
              <span>Order #{1000 + i}</span><span>₹{(i * 37) % 900 + 100}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="lab-grid2">
        <Card title="Row elements in the DOM"><span className="lab-stat">{nf(nodes)}</span></Card>
        <Card title="Last switch, on your device"><span className="lab-stat">{ms === null ? '–' : `${ms} ms`}</span></Card>
      </div>
      <p className={`lab-note ${virt ? 'ok' : 'warn'}`}>{virt ? 'Scroll: the count stays small, while the rows change. These are real DOM elements.' : 'Every row exists, though you can see only eight of them. Switch between the modes at 8,000 rows and compare the time.'}</p>
    </div>
  );
}

export const LABS_MORE = { pagination: PaginationLab, partition: PartitionLab, waterfall: WaterfallLab, cacheTags: CacheTagsLab, formTiming: FormTimingLab, race: RaceLab, virtual: VirtualLab };
