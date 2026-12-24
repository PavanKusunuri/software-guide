import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';

/* Live labs referenced by lesson.lab. Every lab is real code (real React renders, real DOM events,
   real pipeline execution) or a small deterministic model (streams, balancer, replica set, shards). */

const Seg = ({ value, onChange, options }) => (
  <div className="lab-seg" role="group">
    {options.map(([v, l]) => <button key={String(v)} className={value === v ? 'on' : ''} onClick={() => onChange(v)}>{l}</button>)}
  </div>
);
const Check = ({ checked, onChange, children }) => (
  <label><input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} /> {children}</label>
);

/* ---------- JavaScript: bubbling & delegation ---------- */
function DelegationLab() {
  const [log, setLog] = useState([]);
  const [capture, setCapture] = useState(false);
  const [stop, setStop] = useState(false);
  const [items, setItems] = useState([1, 2, 3]);
  const [picked, setPicked] = useState(null);
  const add = (s) => setLog((l) => [...l, `${l.length + 1}. ${s}`]);
  const start = () => setLog([]);
  return (
    <div className="lab">
      <div className="lab-row">
        <Check checked={capture} onChange={setCapture}>listen in the <b>capture</b> phase too</Check>
        <Check checked={stop} onChange={setStop}>middle calls <code>stopPropagation()</code></Check>
      </div>
      <div className="lab-grid2">
        <div>
          <div className="bub l1" onClickCapture={() => { start(); if (capture) add('outer: capture'); }} onClick={() => add('outer: bubble')}>
            <small>outer</small>
            <div className="bub l2" onClickCapture={() => capture && add('middle: capture')} onClick={(e) => { add('middle: bubble'); if (stop) { e.stopPropagation(); add('   ✋ stopPropagation()'); } }}>
              <small>middle</small>
              <div className="bub l3" onClickCapture={() => capture && add('inner: capture')} onClick={() => add('inner: target / bubble')}>click me (inner)</div>
            </div>
          </div>
        </div>
        <div>
          {log.length === 0 ? <p className="lab-note">Click the inner box. The order shows the event travelling down (capture, if enabled) and then up (bubble).</p>
            : log.map((l) => <div key={l} className="logline">{l}</div>)}
        </div>
      </div>
      <div className="lab-card">
        <h5>Delegation: one listener on the &lt;ul&gt;</h5>
        <ul style={{ margin: '0 0 8px', paddingLeft: 18 }} onClick={(e) => { const li = e.target.closest('li'); if (li) setPicked(li.dataset.id); }}>
          {items.map((i) => <li key={i} data-id={i} style={{ cursor: 'pointer', padding: '2px 0' }}>Item {i} <b style={{ color: '#f5c542' }}>{picked === String(i) ? '← selected' : ''}</b></li>)}
        </ul>
        <button className="lab-btn" onClick={() => setItems((x) => [...x, x.length + 1])}>+ add item (no new listener needed)</button>
        <p className="lab-note" style={{ marginTop: 8 }}>New items work immediately because the handler lives on the parent and uses <code>e.target.closest('li')</code>.</p>
      </div>
    </div>
  );
}

/* ---------- JavaScript: debounce / throttle ---------- */
function DebounceLab() {
  const [wait, setWait] = useState(500);
  const ev = useRef({ raw: [], deb: [], thr: [] });
  const timer = useRef(null); const last = useRef(-1e9); const timeouts = useRef([]);
  const [, tick] = useState(0);
  useEffect(() => {
    let id; const loop = () => { tick((n) => n + 1); id = requestAnimationFrame(loop); };
    id = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(id); clearTimeout(timer.current); timeouts.current.forEach(clearTimeout); };
  }, []);
  const fire = () => {
    const now = performance.now();
    ev.current.raw.push(now);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => ev.current.deb.push(performance.now()), wait);
    if (now - last.current >= wait) { last.current = now; ev.current.thr.push(now); }
  };
  const burst = () => { for (let i = 0; i < 12; i++) timeouts.current.push(setTimeout(fire, i * 120)); };
  const W = 7000; const now = performance.now();
  const e = ev.current;
  for (const k of ['raw', 'deb', 'thr']) e[k] = e[k].filter((t) => now - t < W + 500);
  const lane = (k, name, color) => (
    <div className="lane"><span className="lane-name">{name}</span>
      {e[k].map((t) => <i key={t} className="lane-dot" style={{ '--dc': color, left: `${(1 - (now - t) / W) * 100}%` }} />)}</div>
  );
  return (
    <div className="lab">
      <div className="lab-row">
        <button className="lab-btn go" onClick={fire}>Fire one event</button>
        <button className="lab-btn" onClick={burst}>Burst of 12 events (every 120 ms)</button>
        <label>wait: <b>{wait} ms</b> <input type="range" min={200} max={1200} step={100} value={wait} onChange={(x) => setWait(+x.target.value)} /></label>
      </div>
      {lane('raw', 'raw events', '#9aa4b8')}
      {lane('deb', `debounced (${wait}ms)`, '#4cc9f0')}
      {lane('thr', `throttled (${wait}ms)`, '#f5c542')}
      <p className="lab-note">Dots drift left over 7 seconds. Try a burst: <b>debounce</b> fires once, after the burst ends; <b>throttle</b> fires at most once per interval during it.</p>
    </div>
  );
}

/* ---------- JavaScript: shallow vs deep copy ---------- */
const mk = () => ({ name: 'Asha', joined: new Date('2024-01-05'), address: { city: 'Pune' }, tags: ['a'] });
function show(o) { return JSON.stringify(o, function (k, v) { const raw = this[k]; return raw instanceof Date ? `Date(${raw.toISOString().slice(0, 10)})` : v; }, 2); }
function CopyLab() {
  const [method, setMethod] = useState('spread');
  const orig = useRef(mk()); const copy = useRef(null); const snap = useRef('');
  const [, force] = useState(0);
  const reset = useCallback((m) => {
    orig.current = mk(); snap.current = show(orig.current);
    const o = orig.current;
    copy.current = m === 'assign' ? o : m === 'spread' ? { ...o } : m === 'json' ? JSON.parse(JSON.stringify(o)) : structuredClone(o);
    force((n) => n + 1);
  }, []);
  useEffect(() => reset(method), [method, reset]);
  const mut = (fn) => { fn(copy.current); force((n) => n + 1); };
  if (!copy.current) return null;
  const changed = show(orig.current) !== snap.current;
  const j = method === 'json';
  return (
    <div className="lab">
      <div className="lab-row"><b>Copy with:</b>
        <Seg value={method} onChange={setMethod} options={[['assign', 'b = a'], ['spread', '{ ...a }'], ['json', 'JSON trick'], ['clone', 'structuredClone']]} /></div>
      <div className="lab-row">
        <button className="lab-btn" onClick={() => mut((c) => { c.name = 'Ravi'; })}>copy.name = "Ravi"</button>
        <button className="lab-btn" onClick={() => mut((c) => { c.address.city = 'Goa'; })}>copy.address.city = "Goa"</button>
        <button className="lab-btn" onClick={() => mut((c) => { c.tags.push('b'); })}>copy.tags.push("b")</button>
        <button className="lab-btn" onClick={() => reset(method)}>↺ reset</button>
      </div>
      <div className="lab-grid2">
        <div><b>original</b><pre className={`lab-pre ${changed ? 'changed' : ''}`}>{show(orig.current)}</pre></div>
        <div><b>copy</b><pre className="lab-pre">{show(copy.current)}</pre></div>
      </div>
      <p className={`lab-note ${changed ? 'bad' : 'ok'}`}>{changed ? '💥 The original changed too: something was shared.' : '✅ Original untouched so far.'}</p>
      {j && <p className="lab-note warn">JSON trick: look at <code>joined</code>. It became a plain string, not a Date.</p>}
    </div>
  );
}

/* ---------- React ---------- */
function BatchLab() {
  const [a, setA] = useState(0); const [b, setB] = useState(0);
  const renders = useRef(0); renders.current++;
  return (
    <div className="lab">
      <div className="lab-grid2">
        <div className="lab-card"><h5>setA(a + 1) ×3</h5><div className="lab-stat">{a}</div>
          <button className="lab-btn" onClick={() => { setA(a + 1); setA(a + 1); setA(a + 1); }}>+3 (snapshot)</button></div>
        <div className="lab-card"><h5>setB(p ⇒ p + 1) ×3</h5><div className="lab-stat">{b}</div>
          <button className="lab-btn go" onClick={() => { setB((p) => p + 1); setB((p) => p + 1); setB((p) => p + 1); }}>+3 (functional)</button></div>
      </div>
      <p className="lab-note">Component renders so far: <b>{renders.current}</b>. Each click makes <b>one</b> render, however many setters it calls (batching). The left button only adds 1 because all three calls read the same snapshot.</p>
    </div>
  );
}

const EffChild = memo(function EffChild({ id, mode, log, tick }) {
  useEffect(() => {
    log(`✔ effect runs: subscribe(room ${id})`);
    return () => log(`↩ cleanup: unsubscribe(room ${id})`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, mode === 'empty' ? [] : mode === 'id' ? [id] : undefined);
  return <div className="lab-card">child is mounted, props: <b>id = {id}</b> · parent renders: {tick}</div>;
});
function EffectLab() {
  const [id, setId] = useState(1); const [mode, setMode] = useState('id'); const [other, setOther] = useState(0);
  const [mounted, setMounted] = useState(true); const [lines, setLines] = useState([]);
  const log = useCallback((s) => setLines((l) => [...l.slice(-11), s]), []);
  return (
    <div className="lab">
      <div className="lab-row"><b>Dependencies:</b>
        <Seg value={mode} onChange={(m) => { setMode(m); setLines([]); }} options={[['empty', '[]'], ['id', '[id]'], ['none', 'no array']]} /></div>
      <div className="lab-row">
        <button className="lab-btn go" onClick={() => setId((x) => x + 1)}>change id (now {id})</button>
        <button className="lab-btn" onClick={() => setOther((x) => x + 1)}>unrelated re-render ({other})</button>
        <button className="lab-btn" onClick={() => setMounted((m) => !m)}>{mounted ? 'unmount child' : 'mount child'}</button>
        <button className="lab-btn" onClick={() => setLines([])}>clear log</button>
      </div>
      {mounted ? <EffChild key={mode} id={id} mode={mode} log={log} tick={other} /> : <div className="lab-card">child is unmounted</div>}
      <div>{lines.length === 0 ? <p className="lab-note">Interact above and watch when effects and cleanups run.</p> : lines.map((l, i) => <div key={i} className="logline">{l}</div>)}</div>
    </div>
  );
}

function useRenders() { const n = useRef(0); n.current++; return n.current; }
function RB({ name, n, children }) {
  return (
    <div key={n} className="render-box flash" style={{ marginTop: 6 }}>
      <span className="n">{n}</span><b>{name}</b>
      {children && <div style={{ paddingLeft: 12 }}>{children}</div>}
    </div>
  );
}
const Header = () => { const n = useRenders(); return <RB name="Header (no props)" n={n} />; };
const Sidebar = () => { const n = useRenders(); return <RB name="Sidebar (no props)" n={n} />; };
const HeaderM = memo(Header); const SidebarM = memo(Sidebar);
function Counter() {
  const [c, setC] = useState(0); const n = useRenders();
  return <RB name={`Counter (own state: ${c})`} n={n}><button className="lab-btn" onClick={() => setC(c + 1)}>+1 in Counter</button></RB>;
}
function RenderLab() {
  const [a, setA] = useState(0); const [useMemoed, setUseMemoed] = useState(false); const n = useRenders();
  const H = useMemoed ? HeaderM : Header; const S = useMemoed ? SidebarM : Sidebar;
  return (
    <div className="lab">
      <div className="lab-row">
        <button className="lab-btn go" onClick={() => setA(a + 1)}>setState in App (now {a})</button>
        <Check checked={useMemoed} onChange={setUseMemoed}>wrap Header and Sidebar in <code>React.memo</code></Check>
      </div>
      <RB name="App (owns the state above)" n={n}><H /><S /><Counter /></RB>
      <p className="lab-note">The big number is how many times each component function has run. Click the App button: every child re-renders unless memoized. Click the Counter button: only <b>Counter</b> renders, because state changes re-render the owner and its descendants, not siblings or parents.</p>
    </div>
  );
}

function Row({ label }) { return <li style={{ display: 'flex', gap: 8, alignItems: 'center', padding: '3px 0' }}><input className="lab-in" placeholder="type here" style={{ width: 130 }} /> <b>{label}</b></li>; }
function KeysLab() {
  const nextId = useRef(4);
  const base = () => [{ id: 1, n: 'Apple' }, { id: 2, n: 'Banana' }, { id: 3, n: 'Cherry' }];
  const [items, setItems] = useState(base); const [mode, setMode] = useState('index'); const [salt, setSalt] = useState(0);
  return (
    <div className="lab">
      <div className="lab-row"><b>key =</b><Seg value={mode} onChange={(m) => { setMode(m); setSalt((s) => s + 1); }} options={[['index', 'array index'], ['id', 'stable id']]} />
        <button className="lab-btn go" onClick={() => setItems((x) => [...x].reverse())}>reverse list</button>
        <button className="lab-btn" onClick={() => setItems((x) => [{ id: nextId.current, n: `New ${nextId.current++}` }, ...x])}>add at top</button>
        <button className="lab-btn" onClick={() => { setItems(base()); setSalt((s) => s + 1); }}>↺ reset</button></div>
      <ul key={`${salt}-${mode}`} style={{ listStyle: 'none', margin: 0, padding: 0 }}>
        {items.map((it, i) => <Row key={mode === 'index' ? i : it.id} label={it.n} />)}
      </ul>
      <p className="lab-note">1. Type a different word in each input. 2. Press <b>reverse list</b> or <b>add at top</b>. With <b>index</b> keys the typed text stays in position while the labels move (React reuses rows by position). With <b>id</b> keys each input follows its item.</p>
    </div>
  );
}

function FormsLab() {
  const [mode, setMode] = useState('controlled');
  const [email, setEmail] = useState(''); const [pw, setPw] = useState(''); const [touched, setTouched] = useState({});
  const [out, setOut] = useState(null); const renders = useRenders();
  const errs = { email: /^\S+@\S+\.\S+$/.test(email) ? '' : 'Enter a valid email', pw: pw.length >= 8 ? '' : 'At least 8 characters' };
  const ok = !errs.email && !errs.pw;
  return (
    <div className="lab">
      <Seg value={mode} onChange={(m) => { setMode(m); setOut(null); }} options={[['controlled', 'Controlled (state)'], ['uncontrolled', 'Uncontrolled (FormData)']]} />
      {mode === 'controlled' ? (
        <form key="controlled" className="lab-card" noValidate onSubmit={(e) => { e.preventDefault(); if (ok) setOut({ email, pw: '••••' }); }}>
          <div className="lab-row"><input className="lab-in" placeholder="email" value={email} onChange={(e) => setEmail(e.target.value)} onBlur={() => setTouched((t) => ({ ...t, email: true }))} />
            {touched.email && errs.email && <span style={{ color: '#ff9aa2' }}>{errs.email}</span>}</div>
          <div className="lab-row" style={{ marginTop: 6 }}><input className="lab-in" type="password" placeholder="password" value={pw} onChange={(e) => setPw(e.target.value)} onBlur={() => setTouched((t) => ({ ...t, pw: true }))} />
            {touched.pw && errs.pw && <span style={{ color: '#ff9aa2' }}>{errs.pw}</span>}</div>
          <div className="lab-row" style={{ marginTop: 8 }}><button className="lab-btn go" disabled={!ok}>Submit</button><span className="lab-note">renders so far: <b>{renders}</b> (one per keystroke)</span></div>
        </form>
      ) : (
        <form key="uncontrolled" className="lab-card" onSubmit={(e) => { e.preventDefault(); const d = Object.fromEntries(new FormData(e.currentTarget)); setOut({ ...d, pw: '••••' }); }}>
          <div className="lab-row"><input className="lab-in" name="email" placeholder="email" required type="email" /><input className="lab-in" name="pw" type="password" minLength={8} required placeholder="password" /></div>
          <div className="lab-row" style={{ marginTop: 8 }}><button className="lab-btn go">Submit</button><span className="lab-note">renders so far: <b>{renders}</b> (typing causes none; the DOM holds the values)</span></div>
        </form>
      )}
      {out && <pre className="lab-pre">{JSON.stringify(out, null, 2)}</pre>}
    </div>
  );
}

const PlainHeavy = (p) => { const n = useRenders(); return <RB name="Heavy (no memo)" n={n}><small>onSave: {typeof p.onSave}</small></RB>; };
const MemoHeavy = memo(function MemoHeavy(p) { const n = useRenders(); return <RB name="Heavy (React.memo)" n={n}><small>onSave: {typeof p.onSave}</small></RB>; });
function MemoLab() {
  const [tick, setTick] = useState(0);
  const [useMemoComp, setUseMemoComp] = useState(true); const [stableFn, setStableFn] = useState(false); const [stableObj, setStableObj] = useState(false);
  const fnStable = useCallback(() => {}, []); const objStable = useMemo(() => ({ theme: 'dark' }), []);
  const onSave = stableFn ? fnStable : () => {}; const config = stableObj ? objStable : { theme: 'dark' };
  const H = useMemoComp ? MemoHeavy : PlainHeavy;
  return (
    <div className="lab">
      <div className="lab-row"><Check checked={useMemoComp} onChange={setUseMemoComp}>child wrapped in <code>React.memo</code></Check>
        <Check checked={stableFn} onChange={setStableFn}><code>onSave</code> via <code>useCallback</code></Check>
        <Check checked={stableObj} onChange={setStableObj}><code>config</code> via <code>useMemo</code></Check></div>
      <div className="lab-row"><button className="lab-btn go" onClick={() => setTick(tick + 1)}>re-render Parent ({tick})</button></div>
      <H onSave={onSave} config={config} label="static" />
      <p className={`lab-note ${useMemoComp && stableFn && stableObj ? 'ok' : ''}`}>{useMemoComp && stableFn && stableObj ? '✅ All props are referentially stable: Heavy is skipped when only the parent changes.' : useMemoComp ? '⚠️ memo is on, but an inline function/object is a new reference every render, so the comparison fails and Heavy still re-renders. Stabilise every non-primitive prop.' : 'Without memo, a parent render always re-renders the child.'}</p>
    </div>
  );
}

/* ---------- Node: streams backpressure ---------- */
function StreamsLab() {
  const [prod, setProd] = useState(12); const [cons, setCons] = useState(4); const [hwm, setHwm] = useState(8); const [respect, setRespect] = useState(true);
  const [s, setS] = useState({ buf: 0, sent: 0, done: 0, paused: false, crashed: false });
  const acc = useRef({ p: 0, c: 0 }); const cfg = useRef({});
  cfg.current = { prod, cons, hwm, respect };
  useEffect(() => {
    const id = setInterval(() => {
      const { prod: P, cons: C, hwm: H, respect: R } = cfg.current;
      setS((st) => {
        if (st.crashed) return st;
        let { buf, sent, done, paused } = st;
        acc.current.p += P * 0.1; acc.current.c += C * 0.1;
        const canWrite = !(R && paused);
        const add = Math.floor(acc.current.p); acc.current.p -= add;
        const take = Math.floor(acc.current.c); acc.current.c -= take;
        if (canWrite) { buf += add; sent += add; }
        const drained = Math.min(buf, take); buf -= drained; done += drained;
        if (R && !paused && buf >= H) paused = true;
        if (paused && buf === 0) paused = false;
        return { buf, sent, done, paused, crashed: buf > 120 };
      });
    }, 100);
    return () => clearInterval(id);
  }, []);
  const reset = () => { acc.current = { p: 0, c: 0 }; setS({ buf: 0, sent: 0, done: 0, paused: false, crashed: false }); };
  return (
    <div className="lab">
      <div className="lab-row">
        <label>producer {prod}/s <input type="range" min={1} max={30} value={prod} onChange={(e) => setProd(+e.target.value)} /></label>
        <label>consumer {cons}/s <input type="range" min={1} max={20} value={cons} onChange={(e) => setCons(+e.target.value)} /></label>
        <label>highWaterMark {hwm} <input type="range" min={2} max={30} value={hwm} onChange={(e) => setHwm(+e.target.value)} /></label>
        <Check checked={respect} onChange={setRespect}>respect backpressure (<code>drain</code>)</Check>
        <button className="lab-btn" onClick={reset}>↺ reset</button>
      </div>
      <div className="lab-grid2">
        <div className="lab-card"><h5>Producer</h5><div className="lab-stat">{s.paused ? '⏸ paused' : '▶ writing'}</div><small>sent {s.sent} chunks</small></div>
        <div className="lab-card"><h5>Writable buffer</h5><div className="lab-stat">{s.buf}</div><small>limit {hwm}</small>
          <div className={`lab-meter ${s.buf > hwm ? 'bad' : ''}`}><i style={{ width: `${Math.min(100, (s.buf / 120) * 100)}%` }} /></div></div>
        <div className="lab-card"><h5>Consumer (disk)</h5><div className="lab-stat">{s.done}</div><small>written chunks</small></div>
      </div>
      <p className={`lab-note ${s.crashed ? 'bad' : respect ? 'ok' : 'warn'}`}>{s.crashed ? '💥 Out of memory: the buffer grew without limit because the producer ignored write() === false.' : respect ? '✅ When the buffer reaches the highWaterMark the producer pauses until the buffer drains, so memory stays bounded.' : '⚠️ Backpressure ignored: with a fast producer and slow consumer the buffer keeps growing.'}</p>
    </div>
  );
}

/* ---------- Node: load balancer / cluster ---------- */
function BalancerLab() {
  const [n, setN] = useState(1); const [rate, setRate] = useState(8); const [cost, setCost] = useState(200);
  const model = useRef({ w: [], rr: 0, t: 0, done: 0, sum: 0, failed: 0, acc: 0 });
  const [, bump] = useState(0); const cfg = useRef({}); cfg.current = { n, rate, cost };
  const reset = useCallback(() => { model.current = { w: Array.from({ length: cfg.current.n }, () => ({ q: [], cur: null, up: true, revive: 0 })), rr: 0, t: 0, done: 0, sum: 0, failed: 0, acc: 0 }; bump((x) => x + 1); }, []);
  useEffect(() => { reset(); }, [n, reset]);
  useEffect(() => {
    const id = setInterval(() => {
      const m = model.current; const { rate: R, cost: C } = cfg.current; m.t += 100;
      m.acc += R * 0.1; const arr = Math.floor(m.acc); m.acc -= arr;
      for (let k = 0; k < arr; k++) {
        const alive = m.w.map((w, i) => (w.up ? i : -1)).filter((i) => i >= 0);
        if (!alive.length) { m.failed++; continue; }
        const i = alive[m.rr++ % alive.length]; m.w[i].q.push(m.t);
      }
      m.w.forEach((w) => {
        if (!w.up) { if (m.t >= w.revive) w.up = true; return; }
        if (w.cur && m.t >= w.cur.end) { m.done++; m.sum += m.t - w.cur.at; w.cur = null; }
        if (!w.cur && w.q.length) w.cur = { at: w.q.shift(), end: m.t + C };
      });
      bump((x) => x + 1);
    }, 100);
    return () => clearInterval(id);
  }, []);
  const m = model.current;
  const kill = () => { const alive = m.w.filter((w) => w.up); if (!alive.length) return; const w = alive[Math.floor(Math.random() * alive.length)]; m.failed += w.q.length + (w.cur ? 1 : 0); w.q = []; w.cur = null; w.up = false; w.revive = m.t + 3000; bump((x) => x + 1); };
  const capacity = Math.round((n * 1000) / cost);
  return (
    <div className="lab">
      <div className="lab-row"><b>Processes:</b><Seg value={n} onChange={setN} options={[[1, '1 (plain Node)'], [2, '2'], [4, '4 (cluster)']]} />
        <label>load {rate} req/s <input type="range" min={1} max={40} value={rate} onChange={(e) => setRate(+e.target.value)} /></label>
        <label>CPU per request {cost} ms <input type="range" min={50} max={500} step={50} value={cost} onChange={(e) => setCost(+e.target.value)} /></label>
        <button className="lab-btn" onClick={kill}>💀 crash a worker</button></div>
      <div className="workers">
        {m.w.map((w, i) => (
          <div key={i} className={`worker ${w.up ? '' : 'dead'}`}><b>{w.up ? `worker ${i + 1}` : `worker ${i + 1} (restarting)`}</b>
            <div className="q-dots">{w.cur && <i className="run" />}{w.q.slice(0, 40).map((q, k) => <i key={k} />)}</div><small>queue {w.q.length}</small></div>
        ))}
      </div>
      <div className="lab-grid2">
        <div className="lab-card"><h5>Avg latency</h5><div className="lab-stat">{m.done ? Math.round(m.sum / m.done) : 0} ms</div></div>
        <div className="lab-card"><h5>Capacity ≈ {capacity} req/s</h5><div className="lab-stat">{rate > capacity ? '🔥 overloaded' : '✅ keeping up'}</div></div>
        <div className="lab-card"><h5>Failed (crash / no worker)</h5><div className="lab-stat">{m.failed}</div></div>
      </div>
      <p className="lab-note">Each request blocks a process for its CPU time. One process saturates at about {Math.round(1000 / cost)} req/s and the queue (latency) explodes beyond that. More processes raise capacity, and a crash only loses one worker's requests. The primary re-forks it after 3 s.</p>
    </div>
  );
}

/* ---------- MongoDB: index race ---------- */
const CITIES = ['Pune', 'Goa', 'Delhi', 'Mumbai'];
const DOCS = Array.from({ length: 36 }, (_, i) => ({ id: i + 1, city: CITIES[(i * 7 + (i >> 2)) % 4], age: 18 + ((i * 11) % 40) }));
function IndexLab() {
  const [city, setCity] = useState('Pune'); const [age, setAge] = useState(35); const [idx, setIdx] = useState('none'); const [step, setStep] = useState(0);
  const match = (d) => d.city === city && d.age > age;
  const plan = useMemo(() => {
    let scan = DOCS;
    if (idx === 'city') scan = DOCS.filter((d) => d.city === city);
    if (idx === 'city_age') scan = DOCS.filter(match);
    if (idx === 'age_city') scan = DOCS.filter((d) => d.age > age);
    const docsExamined = idx === 'none' ? DOCS.length : idx === 'age_city' ? DOCS.filter(match).length : scan.length;
    return { scan, keys: idx === 'none' ? 0 : scan.length, docsExamined, returned: DOCS.filter(match).length };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [city, age, idx]);
  useEffect(() => { setStep(0); const id = setInterval(() => setStep((s) => (s < plan.scan.length ? s + 1 : s)), 70); return () => clearInterval(id); }, [plan]);
  const scanned = new Map(plan.scan.slice(0, step).map((d, i) => [d.id, i]));
  return (
    <div className="lab">
      <div className="lab-row"><code>db.users.find(&#123; city: </code><select value={city} onChange={(e) => setCity(e.target.value)}>{CITIES.map((c) => <option key={c}>{c}</option>)}</select>
        <code>, age: &#123; $gt: </code><b>{age}</b><input type="range" min={18} max={55} value={age} onChange={(e) => setAge(+e.target.value)} /><code>&#125; &#125;)</code></div>
      <div className="lab-row"><b>Index:</b><Seg value={idx} onChange={setIdx} options={[['none', 'none (COLLSCAN)'], ['city', '{ city }'], ['city_age', '{ city, age }'], ['age_city', '{ age, city }']]} /></div>
      <div className="cells">{DOCS.map((d) => <div key={d.id} className={`cell ${scanned.has(d.id) ? (match(d) ? 'hit' : 'scan') : ''}`}>{d.city.slice(0, 3)} {d.age}</div>)}</div>
      <div className="lab-grid2">
        <div className="lab-card"><h5>stage</h5><div className="lab-stat">{idx === 'none' ? 'COLLSCAN' : 'IXSCAN → FETCH'}</div></div>
        <div className="lab-card"><h5>keys / docs examined</h5><div className="lab-stat">{idx === 'none' ? '0' : plan.keys} / {plan.docsExamined}</div></div>
        <div className="lab-card"><h5>nReturned</h5><div className="lab-stat">{plan.returned}</div></div>
      </div>
      <p className="lab-note">Yellow = examined and rejected, green = returned. The best index is where <b>examined ≈ returned</b>: <code>&#123; city, age &#125;</code> (equality first, then range). <code>&#123; age, city &#125;</code> puts the range first, so it scans every age match across all cities.</p>
    </div>
  );
}

/* ---------- MongoDB: aggregation pipeline ---------- */
const ORDERS = [
  { _id: 1, customer: 'Asha', category: 'books', status: 'paid', amount: 40 }, { _id: 2, customer: 'Bo', category: 'tech', status: 'paid', amount: 120 },
  { _id: 3, customer: 'Asha', category: 'tech', status: 'paid', amount: 300 }, { _id: 4, customer: 'Cy', category: 'books', status: 'pending', amount: 25 },
  { _id: 5, customer: 'Bo', category: 'books', status: 'refunded', amount: 60 }, { _id: 6, customer: 'Cy', category: 'tech', status: 'paid', amount: 80 },
  { _id: 7, customer: 'Asha', category: 'home', status: 'paid', amount: 55 }, { _id: 8, customer: 'Dee', category: 'home', status: 'paid', amount: 210 },
  { _id: 9, customer: 'Dee', category: 'tech', status: 'pending', amount: 99 }, { _id: 10, customer: 'Bo', category: 'home', status: 'paid', amount: 35 },
];
function Table({ rows }) {
  if (!rows.length) return <p className="lab-note">no documents</p>;
  const cols = Object.keys(rows[0]);
  return <div className="docs-wrap"><table className="docs"><thead><tr>{cols.map((c) => <th key={c}>{c}</th>)}</tr></thead>
    <tbody>{rows.map((r, i) => <tr key={i}>{cols.map((c) => <td key={c}>{String(r[c])}</td>)}</tr>)}</tbody></table></div>;
}
function AggLab() {
  const [status, setStatus] = useState('paid'); const [by, setBy] = useState('customer'); const [acc, setAcc] = useState('sum'); const [sort, setSort] = useState(true); const [lim, setLim] = useState(0);
  const stages = []; let rows = ORDERS; const code = [];
  if (status !== 'all') { rows = rows.filter((r) => r.status === status); stages.push(['$match', rows]); code.push(`{ $match: { status: '${status}' } }`); }
  if (by !== 'none') {
    const g = {}; rows.forEach((r) => { (g[r[by]] ||= []).push(r.amount); });
    rows = Object.entries(g).map(([k, v]) => ({ _id: k, value: acc === 'sum' ? v.reduce((a, b) => a + b, 0) : acc === 'count' ? v.length : Math.round(v.reduce((a, b) => a + b, 0) / v.length) }));
    stages.push(['$group', rows]); code.push(`{ $group: { _id: '$${by}', value: { ${acc === 'sum' ? "$sum: '$amount'" : acc === 'count' ? '$sum: 1' : "$avg: '$amount'"} } } }`);
    if (sort) { rows = [...rows].sort((a, b) => b.value - a.value); stages.push(['$sort', rows]); code.push('{ $sort: { value: -1 } }'); }
  }
  if (lim > 0) { rows = rows.slice(0, lim); stages.push(['$limit', rows]); code.push(`{ $limit: ${lim} }`); }
  return (
    <div className="lab">
      <div className="lab-row"><b>$match status</b><Seg value={status} onChange={setStatus} options={[['all', 'all'], ['paid', 'paid'], ['pending', 'pending'], ['refunded', 'refunded']]} /></div>
      <div className="lab-row"><b>$group by</b><Seg value={by} onChange={setBy} options={[['none', 'skip'], ['customer', 'customer'], ['category', 'category']]} />
        <Seg value={acc} onChange={setAcc} options={[['sum', '$sum amount'], ['count', 'count'], ['avg', '$avg amount']]} />
        <Check checked={sort} onChange={setSort}>$sort desc</Check>
        <label>$limit <select value={lim} onChange={(e) => setLim(+e.target.value)}><option value={0}>none</option><option value={1}>1</option><option value={2}>2</option><option value={3}>3</option></select></label></div>
      <pre className="lab-pre">{`db.orders.aggregate([\n  ${code.join(',\n  ') || '/* no stages: returns every document */'}\n])`}</pre>
      <div className="lab-grid2">
        <div><b>input: orders ({ORDERS.length})</b><Table rows={ORDERS} /></div>
        {stages.map(([n, r]) => <div key={n}><b>after {n} ({r.length})</b><Table rows={r} /></div>)}
      </div>
    </div>
  );
}

/* ---------- MongoDB: replica set ---------- */
function ReplicaLab() {
  const m = useRef({ nodes: [{ up: true, log: [], lost: [] }, { up: true, log: [], lost: [] }, { up: true, log: [], lost: [] }], primary: 0, n: 0, ev: [], acked: {}, st: {} });
  const timers = useRef([]); const [, bump] = useState(0);
  const [wc, setWc] = useState('1'); const [lag, setLag] = useState(1500);
  const cfg = useRef({}); cfg.current = { wc, lag };
  const say = (s) => { m.current.ev = [s, ...m.current.ev].slice(0, 9); bump((x) => x + 1); };
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms));
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const count = (id) => m.current.nodes.filter((n) => n.up && n.log.includes(id)).length;
  const elect = () => {
    const s = m.current; const up = s.nodes.map((n, i) => (n.up ? i : -1)).filter((i) => i >= 0);
    if (up.length < 2) { s.primary = null; say('❌ no majority (need 2 of 3): set is read-only, no primary'); return; }
    s.primary = up.sort((a, b) => s.nodes[b].log.length - s.nodes[a].log.length || a - b)[0];
    say(`🗳️ election: node ${s.primary + 1} wins with ${up.length}/3 votes → new PRIMARY`);
  };
  const write = () => {
    const s = m.current; if (s.primary === null) return say('✘ write rejected: no primary');
    const id = `w${++s.n}`; const p = s.primary; const w = cfg.current.wc; s.nodes[p].log.push(id); s.st[id] = { w, p, acked: false };
    if (w === '1') { s.st[id].acked = true; say(`✅ ${id} acknowledged to client (w:1, only node ${p + 1} has it)`); } else say(`⏳ ${id} written on node ${p + 1}, waiting for majority…`);
    later(() => {
      if (!s.nodes[p].up || s.primary !== p) return;
      s.nodes.forEach((nd, i) => { if (i !== p && nd.up && !nd.log.includes(id)) nd.log.push(id); });
      if (w === 'majority' && !s.st[id].acked && count(id) >= 2) { s.st[id].acked = true; say(`✅ ${id} acknowledged (w:majority, ${count(id)} nodes have it)`); }
      bump((x) => x + 1);
    }, cfg.current.lag);
    bump((x) => x + 1);
  };
  const kill = () => {
    const s = m.current; if (s.primary === null) return; const p = s.primary; s.nodes[p].up = false; s.primary = null;
    say(`💀 primary node ${p + 1} crashed`);
    Object.entries(s.st).forEach(([id, v]) => { if (v.p === p && !v.acked) say(`⌛ ${id}: never reached a majority, client gets a write-concern timeout (not acked)`); });
    later(elect, 1500);
  };
  const revive = () => {
    const s = m.current; s.nodes.forEach((nd, i) => {
      if (nd.up) return; nd.up = true;
      const ref = s.primary === null ? null : s.nodes[s.primary].log;
      if (ref) {
        const lost = nd.log.filter((x) => !ref.includes(x)); nd.log = [...ref]; nd.lost = lost;
        lost.forEach((id) => say(s.st[id]?.acked ? `🔥 ${id} WAS ACKNOWLEDGED but is rolled back on node ${i + 1}: DATA LOST (use w:majority)` : `↩ ${id} rolled back on node ${i + 1} (it was never acknowledged)`));
      }
      say(`🔄 node ${i + 1} rejoined as SECONDARY`);
    });
    if (s.primary === null) later(elect, 800);
    bump((x) => x + 1);
  };
  const s = m.current;
  return (
    <div className="lab">
      <div className="lab-row"><b>Write concern:</b><Seg value={wc} onChange={setWc} options={[['1', 'w: 1'], ['majority', 'w: "majority"']]} />
        <label>replication lag {lag} ms <input type="range" min={300} max={4000} step={100} value={lag} onChange={(e) => setLag(+e.target.value)} /></label></div>
      <div className="lab-row"><button className="lab-btn go" onClick={write}>✍️ write a document</button><button className="lab-btn" onClick={kill}>💀 kill the primary</button><button className="lab-btn" onClick={revive}>🔄 restart crashed nodes</button></div>
      <div className="rnodes">
        {s.nodes.map((nd, i) => (
          <div key={i} className={`rnode ${s.primary === i ? 'primary' : ''} ${nd.up ? '' : 'down'}`}><b>node {i + 1}</b><small>{!nd.up ? 'DOWN' : s.primary === i ? 'PRIMARY' : 'secondary'}</small>
            <div className="wl">{nd.log.map((x) => <i key={x}>{x}</i>)}{nd.lost.map((x) => <i key={`l${x}`} className="lost">{x}</i>)}</div></div>
        ))}
      </div>
      <div>{s.ev.length === 0 ? <p className="lab-note">Try: set <b>w: 1</b> and a long lag, press write, immediately kill the primary, then restart. Then repeat with <b>w: "majority"</b>.</p> : s.ev.map((e, i) => <div key={i} className="logline">{e}</div>)}</div>
    </div>
  );
}

/* ---------- MongoDB: shard keys ---------- */
const hash = (n) => { let x = (n * 2654435761) >>> 0; x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; x ^= x >>> 13; return x >>> 0; };
const COUNTRIES = ['IN', 'IN', 'IN', 'IN', 'IN', 'IN', 'IN', 'US', 'US', 'UK'];
const KEYS = {
  monotonic: { label: '{ createdAt: 1 } ranged', shard: (i) => 2, field: 'createdAt', note: 'Every new document has the largest key, so it always lands in the last chunk. One shard takes 100% of writes: a hot shard.' },
  hashed: { label: '{ customerId: "hashed" }', shard: (i) => hash(i) % 3, field: 'customerId', note: 'The hash spreads documents almost evenly, so writes are balanced. Range queries on customerId become scatter-gather.' },
  country: { label: '{ country: 1 } ranged', shard: (i) => ({ IN: 0, US: 1, UK: 2 })[COUNTRIES[i % 10]], field: 'country', note: 'Only 3 distinct values: chunks cannot split further (jumbo chunks) and the biggest country overloads its shard.' },
};
function ShardLab() {
  const [key, setKey] = useState('hashed'); const [by, setBy] = useState('key'); const [n, setN] = useState(0);
  useEffect(() => { setN(0); const id = setInterval(() => setN((x) => (x < 150 ? x + 6 : x)), 80); return () => clearInterval(id); }, [key]);
  const counts = [0, 0, 0]; for (let i = 0; i < n; i++) counts[KEYS[key].shard(i)]++;
  const max = Math.max(...counts, 1); const hot = n > 0 && max / n > 0.5;
  return (
    <div className="lab">
      <div className="lab-row"><b>Shard key:</b><Seg value={key} onChange={setKey} options={Object.entries(KEYS).map(([k, v]) => [k, v.label])} /></div>
      <div className="shards">
        {counts.map((c, i) => <div key={i} className={`shard ${hot && c === max ? 'hotsh' : ''}`}><b>Shard {'ABC'[i]}</b><div className="bar"><i style={{ height: `${(c / 150) * 100}%` }} /></div><small>{c} docs ({n ? Math.round((c / n) * 100) : 0}%)</small></div>)}
      </div>
      <p className={`lab-note ${hot ? 'bad' : 'ok'}`}>{hot ? '🔥 ' : '✅ '}{KEYS[key].note}</p>
      <div className="lab-row"><b>Query by:</b><Seg value={by} onChange={setBy} options={[['key', `the shard key (${KEYS[key].field})`], ['other', 'another field']]} /></div>
      <p className="lab-note">{by === 'key' ? '🎯 Targeted: mongos looks up the chunk and sends the query to 1 shard.' : '📡 Scatter-gather: the router cannot tell where the data is, so it asks all 3 shards and merges the answers.'}</p>
    </div>
  );
}


/* ---------- SQL: join types on real rows ---------- */
const J_CUSTOMERS = [{ id: 1, name: 'Asha' }, { id: 2, name: 'Ben' }, { id: 3, name: 'Chen' }];
const J_ORDERS = [{ id: 101, customer_id: 1, total: 250 }, { id: 102, customer_id: 1, total: 80 }, { id: 103, customer_id: 2, total: 400 }, { id: 104, customer_id: 9, total: 60 }];
const JOIN_SQL = {
  inner: 'FROM customers c INNER JOIN orders o ON o.customer_id = c.id',
  left: 'FROM customers c LEFT JOIN orders o ON o.customer_id = c.id',
  right: 'FROM customers c RIGHT JOIN orders o ON o.customer_id = c.id',
  full: 'FROM customers c LEFT JOIN orders o ON ...\nUNION\nSELECT ... FROM customers c RIGHT JOIN orders o ON ...',
  anti: 'FROM customers c LEFT JOIN orders o ON o.customer_id = c.id\nWHERE o.id IS NULL',
  cross: 'FROM customers c CROSS JOIN orders o',
};
function runJoin(kind) {
  const rows = []; const matchedO = new Set();
  const cust = (c) => ({ cname: c ? c.name : null, oid: null, total: null });
  J_CUSTOMERS.forEach((c) => {
    const ms = J_ORDERS.filter((o) => o.customer_id === c.id);
    ms.forEach((o) => { matchedO.add(o.id); rows.push({ cname: c.name, oid: o.id, total: o.total }); });
    if (!ms.length) rows.push({ ...cust(c), _unmatched: 'L' });
  });
  const orphan = J_ORDERS.filter((o) => !matchedO.has(o.id)).map((o) => ({ cname: null, oid: o.id, total: o.total, _unmatched: 'R' }));
  if (kind === 'inner') return rows.filter((r) => !r._unmatched);
  if (kind === 'left') return rows;
  if (kind === 'right') return [...rows.filter((r) => r._unmatched !== 'L'), ...orphan];
  if (kind === 'full') return [...rows, ...orphan];
  if (kind === 'anti') return rows.filter((r) => r._unmatched === 'L');
  return J_CUSTOMERS.flatMap((c) => J_ORDERS.map((o) => ({ cname: c.name, oid: o.id, total: o.total })));
}
function JoinsLab() {
  const [kind, setKind] = useState('inner');
  const out = runJoin(kind);
  const T = ({ rows, cols }) => (
    <div className="docs-wrap"><table className="docs"><thead><tr>{cols.map((c) => <th key={c}>{c}</th>)}</tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i}>{cols.map((c) => <td key={c}>{String(r[c])}</td>)}</tr>)}</tbody></table></div>
  );
  return (
    <div className="lab">
      <Seg value={kind} onChange={setKind} options={[['inner', 'INNER'], ['left', 'LEFT'], ['right', 'RIGHT'], ['full', 'FULL'], ['anti', 'LEFT … IS NULL'], ['cross', 'CROSS']]} />
      <div className="lab-grid2" style={{ marginTop: 8 }}>
        <div className="lab-card"><h5>customers</h5><T rows={J_CUSTOMERS} cols={['id', 'name']} /></div>
        <div className="lab-card"><h5>orders (104 is an orphan)</h5><T rows={J_ORDERS} cols={['id', 'customer_id', 'total']} /></div>
      </div>
      <pre className="tsout">{'SELECT c.name, o.id, o.total\n' + JOIN_SQL[kind]}</pre>
      <div className="lab-card" style={{ marginTop: 6 }}><h5>Result · {out.length} row{out.length === 1 ? '' : 's'}</h5>
        <T rows={out.map((r) => ({ name: r.cname ?? 'NULL', 'o.id': r.oid ?? 'NULL', total: r.total ?? 'NULL' }))} cols={['name', 'o.id', 'total']} /></div>
      <p className="lab-note">{kind === 'inner' && 'Only matching pairs: Chen (no orders) and order 104 (no customer) vanish.'}{kind === 'left' && 'Every customer kept; Chen gets NULLs.'}{kind === 'right' && 'Every order kept; the orphan order 104 gets a NULL customer.'}{kind === 'full' && 'Both unmatched sides survive. MySQL has no FULL JOIN, so emulate it with LEFT UNION RIGHT.'}{kind === 'anti' && 'The anti-join: customers who never ordered.'}{kind === 'cross' && 'No condition: 3 × 4 = 12 combinations (a Cartesian product).'}</p>
    </div>
  );
}

/* ---------- SQL: isolation anomalies ---------- */
const LEVELS = ['READ UNCOMMITTED', 'READ COMMITTED', 'REPEATABLE READ', 'SERIALIZABLE'];
function IsolationLab() {
  const [lvl, setLvl] = useState(2); const [sc, setSc] = useState('nonrep'); const [lock, setLock] = useState(false);
  const scripts = {
    dirty: { title: 'Dirty read', seq: [['B', 'UPDATE accounts SET balance = 500 WHERE id = 1;  (not committed)'], ['A', 'SELECT balance → '], ['B', 'ROLLBACK']], seen: lvl === 0 ? 500 : 1000, base: 1000, bad: lvl === 0, why: 'A read a value that B later rolled back.' },
    nonrep: { title: 'Non-repeatable read', seq: [['A', 'SELECT balance → 1000'], ['B', 'UPDATE … balance = 500; COMMIT'], ['A', 'SELECT balance → ']], seen: lvl <= 1 ? 500 : 1000, base: 1000, bad: lvl <= 1, why: 'The same row gave different values inside one transaction.' },
    phantom: { title: 'Phantom read', seq: [['A', 'SELECT COUNT(*) WHERE total > 100 → 2'], ['B', 'INSERT order (total 300); COMMIT'], ['A', (lock ? 'SELECT … FOR UPDATE → ' : 'SELECT COUNT(*) WHERE total > 100 → ')]], seen: lvl === 3 ? 2 : lvl <= 1 ? 3 : (lock ? 3 : 2), base: 2, bad: !(lvl === 3 || (lvl === 2 && !lock)), why: 'New rows matching the range appeared during the transaction.' },
  }; const s = scripts[sc];
  return (
    <div className="lab">
      <div className="lab-row"><b>Isolation level:</b><Seg value={lvl} onChange={setLvl} options={LEVELS.map((l, i) => [i, l.replace('READ ', 'R. ').replace('REPEATABLE', 'REPEAT.')])} /></div>
      <div className="lab-row"><b>Scenario:</b><Seg value={sc} onChange={setSc} options={[['dirty', 'Dirty read'], ['nonrep', 'Non-repeatable'], ['phantom', 'Phantom']]} />
        {sc === 'phantom' && <Check checked={lock} onChange={setLock}>locking read (FOR UPDATE)</Check>}</div>
      <div className="lab-card" style={{ marginTop: 8 }}>
        <h5>{s.title} @ {LEVELS[lvl]}</h5>
        {s.seq.map(([who, t], i) => <div key={i} className="logline"><b style={{ color: who === 'A' ? '#4cc9f0' : '#ff8a5c' }}>Session {who}</b> · {t}{i === s.seq.length - 1 && who === 'A' ? <b>{s.seen}</b> : ''}</div>)}
        <p style={{ margin: '8px 0 0', fontWeight: 700, color: s.bad ? '#ff9aa2' : '#3ddc84' }}>{s.bad ? `⚠ Anomaly occurs: ${s.why}` : '✔ Prevented at this level.'}</p>
      </div>
      <p className="lab-note">Standard behaviour, with InnoDB specifics: REPEATABLE READ uses an MVCC snapshot for plain SELECTs (so phantoms are hidden), but locking reads and writes see the latest committed data.</p>
    </div>
  );
}

/* ---------- TypeScript: utility types computed from a property table ---------- */
const BASE = [['id', 'number', false], ['name', 'string', false], ['email', 'string', true], ['passwordHash', 'string', false], ['role', "'user' | 'admin'", false]];
function UtilityLab() {
  const [u, setU] = useState('Partial'); const [keys, setKeys] = useState(['id', 'name']);
  const toggle = (k) => setKeys((ks) => ks.includes(k) ? ks.filter((x) => x !== k) : [...ks, k]);
  const keyed = u === 'Pick' || u === 'Omit';
  const apply = () => {
    let props = BASE.map(([k, t, o]) => ({ k, t, o, ro: false }));
    if (u === 'Partial') props = props.map((p) => ({ ...p, o: true }));
    if (u === 'Required') props = props.map((p) => ({ ...p, o: false }));
    if (u === 'Readonly') props = props.map((p) => ({ ...p, ro: true }));
    if (u === 'Pick') props = props.filter((p) => keys.includes(p.k));
    if (u === 'Omit') props = props.filter((p) => !keys.includes(p.k));
    if (u === 'Record') return `type Result = Record<'id' | 'name' | 'email', string>;\n// = {\n//   id: string;\n//   name: string;\n//   email: string;\n// }`;
    return `type Result = ${u}<User${keyed ? `, ${keys.length ? keys.map((k) => `'${k}'`).join(' | ') : 'never'}` : ''}>;\n// = {\n${props.map((p) => `//   ${p.ro ? 'readonly ' : ''}${p.k}${p.o ? '?' : ''}: ${p.t}${p.o && u === 'Partial' ? ' | undefined' : ''};`).join('\n')}\n// }`;
  };
  return (
    <div className="lab">
      <pre className="tsout">{'interface User {\n' + BASE.map(([k, t, o]) => `  ${k}${o ? '?' : ''}: ${t};`).join('\n') + '\n}'}</pre>
      <div className="lab-row" style={{ marginTop: 8 }}><b>Utility:</b><Seg value={u} onChange={setU} options={['Partial', 'Required', 'Readonly', 'Pick', 'Omit', 'Record'].map((x) => [x, x])} /></div>
      {keyed && <div className="lab-row">{BASE.map(([k]) => <Check key={k} checked={keys.includes(k)} onChange={() => toggle(k)}><code>{k}</code></Check>)}</div>}
      <pre className="tsout">{apply()}</pre>
      <p className="lab-note">{u === 'Partial' && 'Partial<T> = { [K in keyof T]?: T[K] } - every property optional. Typical for PATCH bodies.'}{u === 'Required' && 'Required<T> removes ? from every property (-?). Notice email becomes mandatory.'}{u === 'Readonly' && 'Readonly<T> marks every property readonly (compile-time only).'}{u === 'Pick' && 'Pick<T, K> keeps only the chosen keys. Typical for list rows.'}{u === 'Omit' && 'Omit<T, K> drops the chosen keys. Try omitting passwordHash for a public type.'}{u === 'Record' && 'Record<K, V> builds an object type from a union of keys, each mapped to V.'}</p>
    </div>
  );
}

/* ---------- TypeScript: narrowing a union with real runtime checks ---------- */
const SAMPLES = { str: ['"hello"', 'hello'], num: ['42.5', 42.5], nul: ['null', null], arr: ['[3, 1, 2]', [3, 1, 2]], obj: ["{ kind: 'circle', r: 2 }", { kind: 'circle', r: 2 }] };
function NarrowLab() {
  const [pick, setPick] = useState('str');
  const [label, v] = SAMPLES[pick];
  const checks = [
    ['x === null', 'null', () => v === null, () => "return 'none'"],
    ["typeof x === 'string'", 'string', () => typeof v === 'string', () => `x.toUpperCase() → ${JSON.stringify(String(v).toUpperCase())}`],
    ["typeof x === 'number'", 'number', () => typeof v === 'number', () => `x.toFixed(1) → ${JSON.stringify(Number(v).toFixed(1))}`],
    ['Array.isArray(x)', 'number[]', () => Array.isArray(v), () => `Math.max(...x) → ${Math.max(...v)}`],
    ["x.kind === 'circle'", "{ kind: 'circle'; r: number }", () => v && v.kind === 'circle', () => `Math.PI * x.r ** 2 → ${(Math.PI * v.r ** 2).toFixed(2)}`],
  ];
  let hit = -1; checks.forEach((c, i) => { if (hit < 0 && c[2]()) hit = i; });
  return (
    <div className="lab">
      <pre className="tsout">{"type X = string | number | null | number[] | { kind: 'circle'; r: number };\nfunction describe(x: X) { /* guards below */ }"}</pre>
      <div className="lab-row" style={{ marginTop: 8 }}><b>Runtime value of x:</b><Seg value={pick} onChange={setPick} options={Object.entries(SAMPLES).map(([k, [l]]) => [k, l])} /></div>
      <div className="stage-row" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
        {checks.map(([cond, type, , op], i) => (
          <div key={cond} className={`stage ${i === hit ? 'ran' : i < hit ? 'fail' : 'skip'}`}>
            {i < hit ? '✘' : i === hit ? '✔' : '·'} if ({cond}) → <i>x: {type}</i>{i === hit && <div style={{ marginTop: 4, color: '#3ddc84' }}>{op()}</div>}
            {i < hit && <span style={{ opacity: .7 }}>  (false; type shrinks, remaining union loses “{type}”)</span>}
          </div>
        ))}
      </div>
      <p className="lab-note">Each failed check removes a member from the union for the code that follows. Inside the matching branch x is narrowed to exactly one type, which is why that branch may call type-specific methods. {label}</p>
    </div>
  );
}

/* ---------- Next.js: render strategy simulator (virtual clock) ---------- */
function StrategiesLab() {
  const [mode, setMode] = useState('isr'); const [t, setT] = useState(0); const [cms, setCms] = useState(1);
  const [built, setBuilt] = useState({ v: 1, at: 0 }); const [renders, setRenders] = useState(0); const [rows, setRows] = useState([]);
  const REV = 30;
  const reset = (m) => { setMode(m); setT(0); setCms(1); setBuilt({ v: 1, at: 0 }); setRenders(0); setRows([]); };
  const visit = () => {
    let r;
    if (mode === 'csr') r = { src: 'browser', ttfb: 40, seen: cms, note: 'empty shell first, data fetched in browser (~900 ms to content, no HTML for crawlers)' };
    else if (mode === 'ssr') { setRenders((n) => n + 1); r = { src: 'server render', ttfb: 320, seen: cms, note: 'rendered fresh on this request' }; }
    else if (mode === 'ssg') r = { src: 'CDN (static)', ttfb: 25, seen: built.v, note: built.v < cms ? 'STALE until the next build/deploy' : 'matches the build' };
    else {
      const stale = t - built.at >= REV;
      if (stale) { setRenders((n) => n + 1); r = { src: 'CDN (stale) + background regen', ttfb: 25, seen: built.v, note: `older than ${REV}s → serve stale, regenerate now` }; setBuilt({ v: cms, at: t }); }
      else r = { src: 'CDN (cached)', ttfb: 25, seen: built.v, note: built.v < cms ? `within ${REV}s window → still old` : 'fresh' };
    }
    setRows((x) => [{ t, ...r, fresh: r.seen === cms }, ...x].slice(0, 7));
  };
  return (
    <div className="lab">
      <div className="lab-row"><b>Strategy:</b><Seg value={mode} onChange={reset} options={[['csr', 'CSR'], ['ssr', 'SSR'], ['ssg', 'SSG'], ['isr', `ISR (${REV}s)`]]} /></div>
      <div className="lab-row">
        <button className="lab-btn go" onClick={visit}>👤 visit page</button>
        <button className="lab-btn" onClick={() => setT((x) => x + 10)}>⏱ +10s</button>
        <button className="lab-btn" onClick={() => setCms((x) => x + 1)}>✏️ editor publishes (content v{cms + 1})</button>
        {mode === 'ssg' && <button className="lab-btn" onClick={() => setBuilt({ v: cms, at: t })}>🔨 redeploy</button>}
        <span className="lab-note">t = {t}s · CMS = <b>v{cms}</b> · {mode === 'ssg' || mode === 'isr' ? <>cached = <b>v{built.v}</b> · </> : null}server renders: <b>{renders}</b></span>
      </div>
      <div className="docs-wrap"><table className="docs"><thead><tr><th>t</th><th>served from</th><th>TTFB</th><th>content</th><th>why</th></tr></thead>
        <tbody>{rows.length === 0 ? <tr><td colSpan={5}>Visit the page, publish new content, move the clock, and compare.</td></tr> : rows.map((r, i) => <tr key={i}><td>{r.t}s</td><td>{r.src}</td><td>{r.ttfb} ms</td><td style={{ color: r.fresh ? '#3ddc84' : '#ff9aa2' }}>v{r.seen} {r.fresh ? '(fresh)' : '(stale)'}</td><td style={{ whiteSpace: 'normal' }}>{r.note}</td></tr>)}</tbody></table></div>
    </div>
  );
}

/* ---------- Next.js: where does the JavaScript go? (server/client boundary) ---------- */
const RSC_TREE = [
  { id: 'page', name: 'ProductPage', kb: 2, parent: null, needs: false },
  { id: 'md', name: 'Markdown (90 KB lib)', kb: 90, parent: 'page', needs: false },
  { id: 'reviews', name: 'ReviewsList (date-fns 20 KB)', kb: 24, parent: 'page', needs: false },
  { id: 'gallery', name: 'ImageGallery (swipe, state)', kb: 14, parent: 'page', needs: true },
  { id: 'cart', name: 'AddToCartButton (onClick)', kb: 3, parent: 'page', needs: true },
  { id: 'footer', name: 'Footer', kb: 1, parent: 'page', needs: false },
];
function RscLab() {
  const [client, setClient] = useState([]);
  const isClient = (id) => { const n = RSC_TREE.find((x) => x.id === id); return client.includes(id) || (n.parent && isClient(n.parent)); };
  const toggle = (id) => setClient((c) => c.includes(id) ? c.filter((x) => x !== id) : [...c, id]);
  const js = RSC_TREE.filter((n) => isClient(n.id)).reduce((a, n) => a + n.kb, 0);
  const errs = RSC_TREE.filter((n) => n.needs && !isClient(n.id));
  const all = RSC_TREE.reduce((a, n) => a + n.kb, 0);
  return (
    <div className="lab">
      <p className="lab-note" style={{ marginTop: 0 }}>Click a component to toggle <code>"use client"</code>. Everything imported below a client component ships to the browser too.</p>
      <div style={{ display: 'grid', gap: 6 }}>
        {RSC_TREE.map((n) => {
          const c = isClient(n.id); const bad = n.needs && !c;
          return <button key={n.id} className={`stage ${bad ? 'fail' : c ? 'ran' : ''}`} style={{ marginLeft: n.parent ? 24 : 0, textAlign: 'left', cursor: 'pointer', color: 'inherit' }} onClick={() => toggle(n.id)}>
            {c ? '🌐 client' : '🖥️ server'} · {n.name} · {n.kb} KB{n.needs ? ' · uses state/handlers' : ''}{bad ? '  ✘ useState/onClick in a Server Component!' : ''}</button>;
        })}
      </div>
      <div className="lab-row" style={{ marginTop: 8 }}>
        <div className="lab-card"><h5>JS sent to browser</h5><b style={{ fontSize: 22 }}>{js} KB</b> <span className="lab-note">of {all} KB total ({Math.round((js / all) * 100)}%)</span></div>
        <div className="lab-card"><h5>Verdict</h5>{errs.length ? <span style={{ color: '#ff9aa2' }}>Build error: {errs.map((e) => e.name.split(' ')[0]).join(', ')} need "use client".</span> : js <= 20 ? <span style={{ color: '#3ddc84' }}>Lean: only interactive leaves are client components.</span> : <span style={{ color: '#f5c542' }}>Heavy: push "use client" down to the smallest leaves.</span>}</div>
      </div>
      <div className="lab-row"><button className="lab-btn" onClick={() => setClient(['page'])}>everything client (old SPA style)</button><button className="lab-btn go" onClick={() => setClient(['gallery', 'cart'])}>best practice: only the leaves</button></div>
    </div>
  );
}

/* ---------- NestJS: request lifecycle pipeline ---------- */
function PipelineLab() {
  const [fail, setFail] = useState('none');
  const [on, setOn] = useState({ mw: true, guard: true, ic: true, pipe: true, filter: true });
  const stages = [['mw', 'Middleware'], ['guard', 'Guard'], ['ic', 'Interceptor ↓'], ['pipe', 'Pipe'], ['handler', 'Handler'], ['ic2', 'Interceptor ↑']];
  const failAt = { auth: 'guard', body: 'pipe', crash: 'handler', none: null }[fail];
  const run = () => {
    const st = {}; const log = []; let err = null;
    for (const [id, name] of stages) {
      const key = id === 'ic2' ? 'ic' : id;
      if (err) { st[id] = 'skip'; continue; }
      if (key in on && !on[key]) { st[id] = 'skip'; log.push(`${name} disabled → skipped`); continue; }
      if (failAt === id) {
        st[id] = 'fail';
        err = id === 'guard' ? { code: 401, msg: 'Unauthorized' } : id === 'pipe' ? { code: 400, msg: 'qty must be an integer number' } : { code: 500, msg: 'Internal server error' };
        log.push(`${name} threw ${err.code}`); continue;
      }
      st[id] = 'ran';
      log.push({ mw: 'req id = a1b2 assigned', guard: 'JWT valid, role customer ✔', ic: 'timer started', pipe: 'body validated → CreateOrderDto', handler: 'order #43 created', ic2: 'wrapped { data }, 42 ms' }[id]);
    }
    if (failAt && !err) { st.guard = st.guard || 'ran'; }
    if (failAt === 'guard' && !on.guard) log.push('(guard disabled: the anonymous request got through!)');
    if (failAt === 'pipe' && !on.pipe) log.push('(pipe disabled: invalid data reached the handler!)');
    let res;
    if (err) res = on.filter ? { code: err.code, body: `{ "statusCode": ${err.code}, "message": "${err.msg}", "requestId": "a1b2" }` } : { code: err.code, body: `(default Nest error) ${err.msg}` };
    else res = { code: 201, body: '{ "data": { "id": 43 } }' };
    return { st, log, res, err };
  };
  const r = run();
  const Tog = ({ k, label }) => <Check checked={on[k]} onChange={(v) => setOn((o) => ({ ...o, [k]: v }))}>{label}</Check>;
  return (
    <div className="lab">
      <div className="lab-row"><b>Make this request fail at:</b><Seg value={fail} onChange={setFail} options={[['none', 'nothing (happy path)'], ['auth', 'no token (guard)'], ['body', 'bad body (pipe)'], ['crash', 'handler bug']]} /></div>
      <div className="lab-row"><b>Enabled:</b><Tog k="mw" label="middleware" /><Tog k="guard" label="guard" /><Tog k="ic" label="interceptor" /><Tog k="pipe" label="ValidationPipe" /><Tog k="filter" label="custom exception filter" /></div>
      <div className="stage-row">{stages.map(([id, name], i) => <span key={id} style={{ display: 'contents' }}><span className={`stage ${r.st[id] || ''}`}>{name}</span>{i < stages.length - 1 && <span className="stage-arrow">→</span>}</span>)}<span className="stage-arrow">→</span><span className={`stage ${r.err ? 'ran' : 'skip'}`}>Filter</span></div>
      <div className="lab-grid2">
        <div className="lab-card"><h5>What ran</h5>{r.log.map((l, i) => <div key={i} className="logline">{l}</div>)}</div>
        <div className="lab-card"><h5>Response</h5><b style={{ color: r.res.code < 300 ? '#3ddc84' : '#ff9aa2', fontSize: 20 }}>{r.res.code}</b><pre className="tsout" style={{ whiteSpace: 'pre-wrap' }}>{r.res.body}</pre></div>
      </div>
      <p className="lab-note">Green = ran, red = threw, grey = skipped because an earlier stage failed. Errors always travel to the exception filter, which formats the response. Try disabling the guard or the pipe and notice what reaches your handler.</p>
    </div>
  );
}

export const LABS = {
  delegation: DelegationLab, debounce: DebounceLab, copy: CopyLab,
  batch: BatchLab, effect: EffectLab, render: RenderLab, keys: KeysLab, forms: FormsLab, memo: MemoLab,
  streams: StreamsLab, balancer: BalancerLab,
  index: IndexLab, agg: AggLab, replica: ReplicaLab, shard: ShardLab,
  joins: JoinsLab, isolation: IsolationLab, utility: UtilityLab, narrow: NarrowLab,
  strategies: StrategiesLab, rsc: RscLab, pipeline: PipelineLab,
};
