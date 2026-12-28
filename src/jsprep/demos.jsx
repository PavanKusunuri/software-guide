import { useEffect, useMemo, useRef, useState } from 'react';
import { simulate, PRESETS } from './sim.js';

/* ───────────── 1. Event loop visualiser ───────────── */
export function EventLoopLab() {
  const [pid, setPid] = useState(PRESETS[0].id);
  const [i, setI] = useState(0);
  const [play, setPlay] = useState(false);
  const preset = PRESETS.find((p) => p.id === pid);
  const frames = useMemo(() => simulate(preset.ops), [preset]);
  const f = frames[Math.min(i, frames.length - 1)];
  const last = i >= frames.length - 1;

  useEffect(() => {
    if (!play) return undefined;
    if (last) { setPlay(false); return undefined; }
    const t = setTimeout(() => setI((x) => x + 1), 1100);
    return () => clearTimeout(t);
  }, [play, i, last]);

  const pick = (id) => { setPid(id); setI(0); setPlay(false); };
  return (
    <div className="pbl-demo jp-demo">
      <div className="jp-chips" role="tablist" aria-label="Examples">
        {PRESETS.map((p) => <button key={p.id} className={p.id === pid ? 'on' : ''} onClick={() => pick(p.id)}>{p.title}</button>)}
      </div>
      <div className="jp-el">
        <pre className="jp-el-code"><code>{preset.code}</code></pre>
        <div className="jp-el-board">
          <Lane title="Call stack" tone="stack" items={[...f.stack].reverse()} empty="(empty)" />
          <Lane title="Microtask queue" sub="promises · await" tone="micro" items={f.micro} empty="(empty)" />
          <Lane title="Macrotask queue" sub="timers · I/O · events" tone="macro" items={f.macro} empty="(empty)" />
          <div className="jp-lane out">
            <h5>Console</h5>
            <div className="jp-lane-items">{f.out.length ? f.out.map((o, k) => <span key={k} className="jp-chip out">{o}</span>) : <em>(nothing yet)</em>}</div>
          </div>
        </div>
      </div>
      <p className={`jp-note ${f.kind}`} aria-live="polite"><b>Step {Math.min(i, frames.length - 1) + 1}/{frames.length}</b> {f.note}</p>
      <div className="jp-ctrls">
        <button onClick={() => { setPlay(false); setI(0); }}>↺ Reset</button>
        <button onClick={() => { setPlay(false); setI((x) => Math.max(0, x - 1)); }} disabled={i === 0}>← Back</button>
        <button className="primary" onClick={() => { setPlay(false); setI((x) => Math.min(frames.length - 1, x + 1)); }} disabled={last}>Step →</button>
        <button onClick={() => { if (last) setI(0); setPlay((p) => !p); }}>{play ? '⏸ Pause' : '▶ Auto-play'}</button>
      </div>
    </div>
  );
}
function Lane({ title, sub, tone, items, empty }) {
  return (
    <div className={`jp-lane ${tone}`}>
      <h5>{title}{sub && <small>{sub}</small>}</h5>
      <div className="jp-lane-items">{items.length ? items.map((t, k) => <span key={`${t}-${k}`} className={`jp-chip ${tone}`}>{t}</span>) : <em>{empty}</em>}</div>
    </div>
  );
}

/* ───────────── 2. Debounce vs throttle ───────────── */
const WIN = 6000;
export function DebounceLab() {
  const [ms, setMs] = useState(600);
  const [now, setNow] = useState(() => performance.now());
  const [ev, setEv] = useState([]);
  const timers = useRef({ deb: null, thr: null, last: -1e9, pending: false });

  useEffect(() => {
    const id = setInterval(() => { const n = performance.now(); setNow(n); setEv((e) => e.filter((x) => n - x.t < WIN + 500)); }, 80);
    const t = timers.current;
    return () => { clearInterval(id); clearTimeout(t.deb); clearTimeout(t.thr); };
  }, []);

  const add = (lane) => setEv((e) => [...e, { lane, t: performance.now(), id: Math.random() }]);
  const tap = () => {
    const t = timers.current; const n = performance.now();
    add('raw');
    clearTimeout(t.deb);
    t.deb = setTimeout(() => add('deb'), ms);
    const remaining = ms - (n - t.last);
    if (remaining <= 0) { clearTimeout(t.thr); t.thr = null; t.last = n; add('thr'); t.pending = false; }
    else { t.pending = true; if (!t.thr) t.thr = setTimeout(() => { t.thr = null; t.last = performance.now(); if (t.pending) { t.pending = false; add('thr'); } }, remaining); }
  };
  const lanes = [
    { id: 'raw', label: 'Raw events', note: 'every tap', color: 'var(--cyan)' },
    { id: 'deb', label: 'Debounced', note: `fires ${ms}ms after the LAST tap`, color: 'var(--amber)' },
    { id: 'thr', label: 'Throttled', note: `at most once per ${ms}ms`, color: 'var(--green)' },
  ];
  return (
    <div className="pbl-demo jp-demo">
      <div className="jp-ctrls">
        <button className="primary big" onClick={tap}>👆 Tap fast!</button>
        <label className="jp-range">Wait time: <b>{ms}ms</b>
          <input type="range" min="200" max="1500" step="100" value={ms} onChange={(e) => setMs(+e.target.value)} />
        </label>
        <button onClick={() => setEv([])}>Clear</button>
      </div>
      <div className="jp-lanes">
        {lanes.map((l) => (
          <div key={l.id} className="jp-tl" style={{ '--lc': l.color }}>
            <div className="jp-tl-h"><b>{l.label}</b><small>{l.note}</small><span>{ev.filter((e) => e.lane === l.id).length} call{ev.filter((e) => e.lane === l.id).length === 1 ? "" : "s"}</span></div>
            <div className="jp-tl-track">
              {ev.filter((e) => e.lane === l.id && now - e.t <= WIN).map((e) => (
                <i key={e.id} style={{ left: `${100 - ((now - e.t) / WIN) * 100}%` }} />
              ))}
            </div>
          </div>
        ))}
      </div>
      <p className="jp-note sync">Time flows right → left. Tap quickly and compare the counters: many raw events, one debounced call after you stop, and a steady trickle of throttled calls.</p>
    </div>
  );
}

/* ───────────── 3. Event bubbling & capturing ───────────── */
export function BubbleLab() {
  const [capture, setCapture] = useState(false);
  const [stopAt, setStopAt] = useState('none');
  const [log, setLog] = useState([]);
  const refs = { outer: useRef(null), middle: useRef(null), inner: useRef(null) };
  const wrap = useRef(null);
  const buf = useRef([]);

  useEffect(() => {
    const undo = [];
    const on = (el, type, fn, opt) => { el.addEventListener(type, fn, opt); undo.push(() => el.removeEventListener(type, fn, opt)); };
    on(wrap.current, 'click', () => { buf.current = []; setTimeout(() => setLog([...buf.current]), 0); }, true);
    Object.entries(refs).forEach(([name, r]) => {
      const el = r.current;
      if (capture) on(el, 'click', () => buf.current.push(`▼ capture · ${name}`), true);
      on(el, 'click', (e) => {
        buf.current.push(e.target === el ? `● target · ${name}` : `▲ bubble · ${name}`);
        if (stopAt === name) { buf.current.push(`✋ stopPropagation() in ${name}`); e.stopPropagation(); }
      });
    });
    return () => undo.forEach((u) => u());
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [capture, stopAt]);

  return (
    <div className="pbl-demo jp-demo">
      <div className="jp-ctrls">
        <label className="jp-check"><input type="checkbox" checked={capture} onChange={(e) => setCapture(e.target.checked)} /> also listen in the capture phase</label>
        <label className="jp-check">stop propagation at
          <select value={stopAt} onChange={(e) => setStopAt(e.target.value)}>
            <option value="none">nowhere</option><option value="inner">inner</option><option value="middle">middle</option><option value="outer">outer</option>
          </select>
        </label>
      </div>
      <div className="jp-bubble" ref={wrap}>
        <div className="jp-box outer" ref={refs.outer}><span>outer</span>
          <div className="jp-box middle" ref={refs.middle}><span>middle</span>
            <div className="jp-box inner" ref={refs.inner}><span>inner (click me)</span></div>
          </div>
        </div>
        <ol className="jp-log" aria-live="polite">
          {log.length ? log.map((l, k) => <li key={k}>{l}</li>) : <li className="dim">Click any box to see the order listeners run.</li>}
        </ol>
      </div>
    </div>
  );
}

/* ───────────── 4. Prototype chain explorer ───────────── */
class Animal { constructor(n) { this.name = n; } speak() { return this.name; } }
class Dog extends Animal { fetch() { return 'ball'; } }
const SAMPLES = {
  dog: { label: 'dog = new Dog("Rex")', make: () => new Dog('Rex'), name: 'dog', props: ['name', 'fetch', 'speak', 'toString', 'nope'] },
  arr: { label: 'arr = [1, 2, 3]', make: () => [1, 2, 3], name: 'arr', props: ['length', 'map', 'hasOwnProperty', 'call', 'nope'] },
  fn: { label: 'fn = function () {}', make: () => function fn() {}, name: 'fn', props: ['name', 'call', 'bind', 'toString', 'nope'] },
};
function chainOf(obj) {
  const out = [];
  let o = obj; let k = 0;
  while (o) {
    const label = k === 0 ? 'the object itself' : Object.hasOwn(o, 'constructor') ? `${o.constructor.name}.prototype` : 'prototype';
    out.push({ o, label, keys: Object.getOwnPropertyNames(o) });
    o = Object.getPrototypeOf(o); k++;
  }
  return out;
}
export function ProtoLab() {
  const [sid, setSid] = useState('dog');
  const [prop, setProp] = useState('speak');
  const s = SAMPLES[sid];
  const obj = useMemo(() => s.make(), [s]);
  const chain = useMemo(() => chainOf(obj), [obj]);
  const hit = chain.findIndex((n) => n.keys.includes(prop));
  return (
    <div className="pbl-demo jp-demo">
      <div className="jp-chips">
        {Object.entries(SAMPLES).map(([id, x]) => <button key={id} className={id === sid ? 'on' : ''} onClick={() => { setSid(id); setProp(x.props[0]); }}>{x.label}</button>)}
      </div>
      <div className="jp-ctrls">
        <label className="jp-check">Look up property <input className="jp-input" value={prop} onChange={(e) => setProp(e.target.value.trim())} spellCheck="false" aria-label="Property name" /></label>
        <div className="jp-chips small">{s.props.map((p) => <button key={p} className={p === prop ? 'on' : ''} onClick={() => setProp(p)}>{p}</button>)}</div>
      </div>
      <ol className="jp-chain">
        {chain.map((n, k) => {
          const found = k === hit;
          const passed = hit === -1 || k < hit;
          return (
            <li key={k} className={found ? 'found' : passed ? 'passed' : 'unreached'}>
              <b>{k === 0 ? s.name : n.label}</b>
              <small>{k === 0 ? 'the object itself' : '[[Prototype]] link'}</small>
              <code>{n.keys.slice(0, 7).join(', ')}{n.keys.length > 7 ? `, … +${n.keys.length - 7}` : ''}</code>
              {found && <span className="jp-found">✅ found “{prop}” here</span>}
              {!found && passed && <span className="jp-miss">not here, keep walking ↓</span>}
            </li>
          );
        })}
        <li className={hit === -1 ? 'found miss' : 'unreached'}><b>null</b><small>end of the chain</small>{hit === -1 && <span className="jp-found">❌ “{prop}” is not on the chain → <code>undefined</code></span>}</li>
      </ol>
    </div>
  );
}
