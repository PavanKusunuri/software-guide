import { useEffect, useRef, useState } from 'react';
import { Demo, Seg, Check, Btn, Stat, Slider } from '../playbook/ui.jsx';
import '../reactdive/rd.css';
import '../jslab/jslab.css';
import './nodelab.css';

/* ───────────────────────── 1 · order of execution (rule-based model of Node's queues) ───────────────────────── */
export function OrderDemo() {
  const [on, setOn] = useState({ tick: true, promise: true, timeout: true, immediate: true });
  const [from, setFrom] = useState('main');
  const flip = (k) => setOn((o) => ({ ...o, [k]: !o[k] }));
  const lines = [{ code: 'console.log("sync A")', why: 'Synchronous: runs immediately, in order.' }];
  const sched = [
    on.timeout && 'setTimeout(() => console.log("timeout"), 0)',
    on.immediate && 'setImmediate(() => console.log("immediate"))',
    on.promise && 'Promise.resolve().then(() => console.log("promise"))',
    on.tick && 'process.nextTick(() => console.log("nextTick"))',
  ].filter(Boolean);
  lines.push({ code: 'console.log("sync B")', why: 'Still synchronous: the whole script finishes before any callback.' });
  if (on.tick) lines.push({ code: 'nextTick', why: 'Stack is empty: the nextTick queue is drained first.' });
  if (on.promise) lines.push({ code: 'promise', why: 'Then the promise microtask queue.' });
  const phases = from === 'main'
    ? [on.timeout && { code: 'timeout', why: 'Timers phase. From the main script this vs setImmediate is not guaranteed, but timeout usually wins.' }, on.immediate && { code: 'immediate', why: 'Check phase (setImmediate).' }]
    : [on.immediate && { code: 'immediate', why: 'Inside an I/O callback the loop is in poll; the next phase is check, so immediate always runs first.' }, on.timeout && { code: 'timeout', why: 'Timers only run when the loop comes back round to the timers phase.' }];
  phases.filter(Boolean).forEach((p) => lines.push(p));
  return (
    <Demo
      stage={<>
        <pre className="jl-code">{(from === 'io' ? 'fs.readFile(file, () => {   // inside an I/O callback\n' : '// main script\n')}{'console.log("sync A")\n'}{sched.join('\n')}{'\nconsole.log("sync B")'}{from === 'io' ? '\n})' : ''}</pre>
        <b className="rd-sub">Output order</b>
        <ol className="nl-order">{lines.map((l, i) => <li key={l.code}><span>{i + 1}</span><b>{l.code.replace(/^console.log\("(.*)"\)$/, '$1')}</b><em>{l.why}</em></li>)}</ol>
      </>}
      controls={<>
        <Seg label="Called from" value={from} onChange={setFrom} options={[{ v: 'main', l: 'Main script' }, { v: 'io', l: 'I/O callback' }]} />
        <Check label="process.nextTick" checked={on.tick} onChange={() => flip('tick')} />
        <Check label="Promise.then" checked={on.promise} onChange={() => flip('promise')} />
        <Check label="setTimeout 0" checked={on.timeout} onChange={() => flip('timeout')} />
        <Check label="setImmediate" checked={on.immediate} onChange={() => flip('immediate')} />
      </>}
      note="This applies Node's documented queue order: sync, then nextTick, then promises, then the event-loop phases."
    />
  );
}

/* ───────────────────────── 2 · blocking the event loop (real timing) ───────────────────────── */
const WORKER_SRC = 'onmessage=function(e){var end=performance.now()+e.data;while(performance.now()<end){}postMessage("done")}';
export function BlockingDemo() {
  const [ticks, setTicks] = useState(0);
  const [maxGap, setMaxGap] = useState(0);
  const [status, setStatus] = useState('idle');
  const last = useRef(0);
  const worker = useRef(null);
  useEffect(() => {
    last.current = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      const gap = now - last.current; last.current = now;
      setTicks((t) => t + 1); setMaxGap((m) => Math.max(m, Math.round(gap)));
    }, 50);
    return () => { clearInterval(id); worker.current?.terminate(); };
  }, []);
  const reset = () => { setTicks(0); setMaxGap(0); setStatus('idle'); };
  const blockMain = () => {
    setStatus('blocking the main thread for 1.5 s…');
    setTimeout(() => { const end = performance.now() + 1500; while (performance.now() < end) { /* busy */ } setStatus('main thread was blocked 1.5 s'); }, 80);
  };
  const runWorker = () => {
    setStatus('worker is running the same 1.5 s loop…');
    worker.current?.terminate();
    const w = new Worker(URL.createObjectURL(new Blob([WORKER_SRC], { type: 'text/javascript' })));
    worker.current = w;
    w.onmessage = () => { setStatus('worker finished; the main thread never blocked'); w.terminate(); };
    w.postMessage(1500);
  };
  return (
    <Demo
      stage={<>
        <div className="nl-beat" aria-live="off"><span>event loop ticks (every 50 ms)</span><b>{ticks}</b></div>
        <div className="nl-hearts">{Array.from({ length: 30 }, (_, i) => <i key={i} className={i < ticks % 30 ? 'on' : ''} />)}</div>
        <p className="rd-note" aria-live="polite">{status}</p>
      </>}
      controls={<div className="rd-actions">
        <Btn tone="primary" onClick={blockMain}>Run heavy loop on the main thread</Btn>
        <Btn onClick={runWorker}>Run the same loop in a Worker</Btn>
        <Btn onClick={reset}>Reset</Btn>
      </div>}
      stats={<><Stat label="Ticks" value={ticks} /><Stat label="Longest gap between ticks" value={`${maxGap} ms`} tone={maxGap > 200 ? 'bad' : 'ok'} sub="50 ms is normal" /></>}
      note="Real timers and a real busy loop. The ticks stop while the main thread is blocked, and carry on when the work runs in a Worker."
    />
  );
}

/* ───────────────────────── 3 · streams and backpressure (simulation) ───────────────────────── */
const SIM0 = { buf: 0, produced: 0, consumed: 0, max: 0, hist: [], paused: false };
export function StreamDemo() {
  const [prod, setProd] = useState(6);
  const [cons, setCons] = useState(3);
  const [hwm, setHwm] = useState(16);
  const [bp, setBp] = useState(false);
  const [run, setRun] = useState(false);
  const [s, setS] = useState(SIM0);
  const cfg = useRef({});
  cfg.current = { prod, cons, hwm, bp };
  useEffect(() => {
    if (!run) return undefined;
    const id = setInterval(() => setS((st) => {
      const { prod: p, cons: c, hwm: h, bp: b } = cfg.current;
      const paused = b && st.buf >= h;
      const made = paused ? 0 : b ? Math.min(p, h - st.buf) : p;
      let buf = st.buf + made;
      const eaten = Math.min(buf, c); buf -= eaten;
      return { buf, produced: st.produced + made, consumed: st.consumed + eaten, max: Math.max(st.max, buf), hist: [...st.hist, buf].slice(-40), paused: b && buf >= h };
    }), 150);
    return () => clearInterval(id);
  }, [run]);
  const scale = Math.max(hwm * 2, ...s.hist, 1);
  return (
    <Demo
      stage={<>
        <div className="nl-flow">
          <div className="nl-node">Producer<small>{prod} chunks / tick</small></div>
          <div className={`nl-pipe ${s.paused ? 'paused' : run ? 'live' : ''}`}>{s.paused ? '⏸ paused (backpressure)' : run ? '▶ flowing' : 'stopped'}</div>
          <div className="nl-node">Consumer<small>{cons} chunks / tick</small></div>
        </div>
        <div className="nl-bars" aria-label="buffer size over time">
          <div className="nl-hwm" style={{ bottom: `${(hwm / scale) * 100}%` }}><span>highWaterMark {hwm}</span></div>
          {s.hist.map((v, i) => <i key={i} className={v > hwm ? 'over' : ''} style={{ height: `${(v / scale) * 100}%` }} />)}
        </div>
        <p className="rd-note">Buffer = chunks waiting between producer and consumer. At 64 KB per chunk, {s.buf} chunks is {Math.round(s.buf * 64)} KB of memory.</p>
      </>}
      controls={<>
        <Slider label="Producer speed" value={prod} onChange={setProd} min={1} max={10} />
        <Slider label="Consumer speed" value={cons} onChange={setCons} min={1} max={10} />
        <Slider label="highWaterMark" value={hwm} onChange={setHwm} min={4} max={40} />
        <Check label="Respect backpressure (pause when full)" checked={bp} onChange={setBp} />
        <div className="rd-actions"><Btn tone="primary" onClick={() => setRun((r) => !r)}>{run ? 'Pause' : 'Start'}</Btn><Btn onClick={() => { setRun(false); setS(SIM0); }}>Reset</Btn></div>
      </>}
      stats={<><Stat label="Buffer now" value={s.buf} tone={s.buf > hwm ? 'bad' : 'ok'} /><Stat label="Peak buffer" value={s.max} tone={s.max > hwm ? 'bad' : 'ok'} /><Stat label="Produced" value={s.produced} /><Stat label="Consumed" value={s.consumed} /></>}
    />
  );
}

/* ───────────────────────── 4 · rate limiting ───────────────────────── */
const WIN = 10; const LIMIT = 5; const REFILL = LIMIT / WIN;
const RL0 = { t: 0, fixed: {}, log: [], tokens: LIMIT, last: 0, ev: [] };
function sendOne(s) {
  const w = Math.floor(s.t / WIN);
  const fOk = (s.fixed[w] || 0) < LIMIT;
  const recent = s.log.filter((x) => x > s.t - WIN);
  const sOk = recent.length < LIMIT;
  const tokens = Math.min(LIMIT, s.tokens + (s.t - s.last) * REFILL);
  const bOk = tokens >= 1;
  return {
    ...s,
    fixed: fOk ? { ...s.fixed, [w]: (s.fixed[w] || 0) + 1 } : s.fixed,
    log: sOk ? [...recent, s.t] : recent,
    tokens: bOk ? tokens - 1 : tokens, last: s.t,
    ev: [...s.ev, { t: s.t, f: fOk, s: sOk, b: bOk }].slice(-30),
  };
}
export function RateLimitDemo() {
  const [s, setS] = useState(RL0);
  const send = (n) => setS((st) => { let x = st; for (let i = 0; i < n; i++) x = sendOne(x); return x; });
  const adv = (d) => setS((st) => ({ ...st, t: st.t + d }));
  const jump = (t) => setS((st) => ({ ...st, t: Math.max(st.t, t) }));
  const w = Math.floor(s.t / WIN);
  const tokensNow = Math.min(LIMIT, s.tokens + (s.t - s.last) * REFILL);
  const cols = [
    { k: 'f', name: 'Fixed window', state: `window ${w * WIN}–${w * WIN + WIN} s: ${s.fixed[w] || 0}/${LIMIT} used` },
    { k: 's', name: 'Sliding window', state: `last ${WIN} s: ${s.log.filter((x) => x > s.t - WIN).length}/${LIMIT} used` },
    { k: 'b', name: 'Token bucket', state: `${tokensNow.toFixed(1)} / ${LIMIT} tokens` },
  ];
  return (
    <Demo
      stage={<>
        <div className="nl-clock">virtual time <b>t = {s.t} s</b> <small>limit {LIMIT} requests per {WIN} s</small></div>
        <div className="nl-cols">{cols.map((c) => (
          <div key={c.k} className="nl-col">
            <b>{c.name}</b><small>{c.state}</small>
            <div className="nl-dots">{s.ev.length === 0 && <em>no requests yet</em>}{s.ev.map((e, i) => <span key={i} className={e[c.k] ? 'ok' : 'no'} title={`t=${e.t}s`}>{e[c.k] ? '✓' : '✗'}<i>{e.t}</i></span>)}</div>
          </div>))}
        </div>
      </>}
      controls={<>
        <b className="rd-sub">Send requests</b>
        <div className="rd-actions"><Btn tone="primary" onClick={() => send(1)}>Send 1</Btn><Btn onClick={() => send(5)}>Burst ×5</Btn></div>
        <b className="rd-sub">Move time forward</b>
        <div className="rd-actions"><Btn small onClick={() => adv(1)}>+1 s</Btn><Btn small onClick={() => adv(5)}>+5 s</Btn><Btn small onClick={() => jump(9)}>to 9 s</Btn><Btn small onClick={() => jump(11)}>to 11 s</Btn><Btn small onClick={() => setS(RL0)}>Reset</Btn></div>
      </>}
      note="Boundary attack: Reset, go to 9 s, Burst ×5, go to 11 s, Burst ×5. The fixed window lets all 10 through."
    />
  );
}

/* ───────────────────────── 5 · caching ───────────────────────── */
const HIT_MS = 2; const MISS_MS = 120;
const C0 = { t: 0, price: 100, cache: null, hits: 0, misses: 0, stale: 0, ms: 0, log: [] };
function readOnce(s, ttl) {
  const c = s.cache && s.cache.exp > s.t ? s.cache : null;
  if (c) {
    const isStale = c.v !== s.price;
    return { ...s, hits: s.hits + 1, stale: s.stale + (isStale ? 1 : 0), ms: s.ms + HIT_MS, log: [...s.log, { t: s.t, kind: isStale ? 'stale' : 'hit', v: c.v, ms: HIT_MS }].slice(-10) };
  }
  return { ...s, cache: { v: s.price, exp: s.t + ttl }, misses: s.misses + 1, ms: s.ms + MISS_MS, log: [...s.log, { t: s.t, kind: 'miss', v: s.price, ms: MISS_MS }].slice(-10) };
}
export function CacheDemo() {
  const [s, setS] = useState(C0);
  const [ttl, setTtl] = useState(30);
  const [inv, setInv] = useState(false);
  const total = s.hits + s.misses;
  return (
    <Demo
      stage={<>
        <div className="nl-clock">virtual time <b>t = {s.t} s</b> <small>DB price <b>{s.price}</b> · cached {s.cache && s.cache.exp > s.t ? <b>{s.cache.v} (expires t={s.cache.exp})</b> : <em>empty</em>}</small></div>
        <ol className="rd-log">{s.log.length === 0 && <li className="mute">Press “Read product”</li>}{s.log.map((e, i) => <li key={i} className={e.kind === 'hit' ? 'eff' : e.kind === 'stale' ? 'clean' : ''}>t={e.t}s · {e.kind === 'miss' ? 'MISS → read DB, fill cache' : e.kind === 'hit' ? 'HIT' : 'HIT but STALE'} · price {e.v} · {e.ms} ms</li>)}</ol>
      </>}
      controls={<>
        <div className="rd-actions"><Btn tone="primary" onClick={() => setS((x) => readOnce(x, ttl))}>Read product</Btn>
          <Btn onClick={() => setS((x) => ({ ...x, price: x.price + 10, cache: inv ? null : x.cache }))}>Update price in DB (+10)</Btn></div>
        <div className="rd-actions"><Btn small onClick={() => setS((x) => ({ ...x, t: x.t + 5 }))}>+5 s</Btn><Btn small onClick={() => setS((x) => ({ ...x, t: x.t + 30 }))}>+30 s</Btn><Btn small onClick={() => setS(C0)}>Reset</Btn></div>
        <Slider label="TTL" value={ttl} onChange={setTtl} min={5} max={120} step={5} fmt={(v) => `${v} s`} />
        <Check label="Invalidate the cache key on write" checked={inv} onChange={setInv} />
      </>}
      stats={<><Stat label="Hit ratio" value={total ? `${Math.round((s.hits / total) * 100)}%` : '—'} tone="ok" /><Stat label="Avg latency" value={total ? `${Math.round(s.ms / total)} ms` : '—'} /><Stat label="Stale reads" value={s.stale} tone={s.stale ? 'bad' : 'ok'} /></>}
    />
  );
}

export const NL_DEMOS = {
  'node-order': OrderDemo,
  'node-blocking': BlockingDemo,
  'node-streams': StreamDemo,
  'node-rate-limit': RateLimitDemo,
  'node-cache': CacheDemo,
};
