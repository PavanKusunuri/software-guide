import { useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Demo, Slider, Seg, Check, Btn, Stat, Legend, useTick, clamp, fmtN, fmtMs } from '../../playbook/ui.jsx';
import { useAuto, useRaf, PlayBtn, Say, prefersReduced } from './kit.jsx';

/* =============== 1 · 100k rows =============== */
const ROW = 36; const VIEW = 288;
const NAMES = ['Asha', 'Ben', 'Chen', 'Divya', 'Elif', 'Farid', 'Grace', 'Hugo'];

export function VirtualListDemo() {
  const [n, setN] = useState(100000);
  const [over, setOver] = useState(4);
  const [auto, setAuto] = useAuto();
  const [top, setTop] = useState(0);
  const [probe, setProbe] = useState(0);
  const [res, setRes] = useState(null);
  const box = useRef(null); const probeRef = useRef(null); const dir = useRef(1);

  useRaf((dt) => {
    const el = box.current; if (!el) return;
    if (el.scrollTop + VIEW >= n * ROW - 2) dir.current = -1; else if (el.scrollTop <= 0) dir.current = 1;
    el.scrollTop += dir.current * Math.max(1, Math.min(dt, 50) * 0.35);
  }, auto);

  const first = Math.max(0, Math.floor(top / ROW) - over);
  const last = Math.min(n, Math.ceil((top + VIEW) / ROW) + over);
  const rows = [];
  for (let i = first; i < last; i += 1) rows.push(i);
  const visible = (i) => (i + 1) * ROW > top && i * ROW < top + VIEW;

  const measure = () => {
    const time = (count) => {
      const t = performance.now();
      flushSync(() => setProbe(count));
      void probeRef.current.offsetHeight; // force style + layout
      return performance.now() - t;
    };
    time(1);
    const small = time(rows.length); time(0);
    const big = time(5000); time(0);
    setRes({ small, big });
  };

  return (
    <Demo
      stage={<>
        <div className="fq-virt">
          <div className="fq-scroll" ref={box} style={{ height: VIEW }} tabIndex={0} role="region" aria-label="Virtualised list"
            onScroll={(e) => setTop(e.currentTarget.scrollTop)} onWheel={() => setAuto(false)} onPointerDown={() => setAuto(false)}>
            <div style={{ height: n * ROW, position: 'relative' }}>
              {rows.map((i) => (
                <div key={i} className={`fq-row ${visible(i) ? '' : 'over'}`} style={{ transform: `translateY(${i * ROW}px)`, height: ROW }}>
                  <span>#{(i + 1).toLocaleString('en-US')}</span><b>{NAMES[i % 8]}</b><em>order {((i * 7919) % 99991) + 1}</em>
                </div>
              ))}
            </div>
          </div>
          <div className="fq-dom" aria-hidden="true">
            <small>Full list</small>
            <div className="fq-map"><i style={{ top: `${(top / Math.max(1, n * ROW - VIEW)) * 97}%` }} /></div>
          </div>
          <div className="fq-dom" aria-hidden="true">
            <small>Rows in the DOM</small>
            <div className="fq-nodes">{rows.map((i) => <i key={i} className={visible(i) ? 'v' : 'o'} />)}</div>
          </div>
        </div>
        <Legend items={[{ label: 'visible row', color: '#4cc9f0' }, { label: 'overscan (rendered just off-screen)', color: '#b57bff' }]} />
        <div className="pb-row"><PlayBtn on={auto} set={setAuto} label="scroll" /><Btn small tone="primary" onClick={measure}>⏱ Mount 5,000 real rows and time it</Btn></div>
        {res && <Say tone={res.big > 50 ? 'bad' : 'warn'}>Measured in <b>your</b> browser: {rows.length} windowed rows took <b>{fmtMs(res.small)}</b>; 5,000 plain rows took <b>{fmtMs(res.big)}</b>. Scaled up linearly, {n.toLocaleString('en-US')} rows would block for roughly <b>{fmtMs((res.big / 5000) * n)}</b>.</Say>}
        <div className="fq-probe" ref={probeRef} aria-hidden="true">{Array.from({ length: probe }, (_, i) => <div key={i} className="fq-row plain"><span>#{i}</span><b>{NAMES[i % 8]}</b><em>order {i}</em></div>)}</div>
      </>}
      controls={<>
        <Slider label="Items in the list" value={n} min={1000} max={100000} step={1000} onChange={(v) => { setN(v); setRes(null); }} fmt={(v) => v.toLocaleString('en-US')} hint="Watch “Rows in the DOM”: it does not move." />
        <Slider label="Overscan rows" value={over} min={0} max={12} onChange={setOver} hint="0 = blank flashes on a fast fling. Too many = extra work per scroll." />
      </>}
      stats={<>
        <Stat label="Items" value={fmtN(n)} />
        <Stat label="Rows mounted" value={rows.length} tone="ok" sub="constant, however long the list" />
        <Stat label="If you rendered them all" value={fmtN(n * 4)} tone="bad" sub="DOM elements (4 per row)" />
        <Stat label="First mounted row" value={`#${(first + 1).toLocaleString('en-US')}`} sub="startIndex − overscan" />
      </>}
      note="This is a real windowed list, not a picture of one. A tall empty spacer gives the scrollbar its true size, and only the rows near the viewport exist, moved into place with translateY."
    />
  );
}

/* =============== 5 · DevTools profiling =============== */
export function ProfilerDemo() {
  const [memoSort, setMemoSort] = useState(false);
  const [stable, setStable] = useState(false);
  const [virt, setVirt] = useState(false);
  const [defer, setDefer] = useState(false);
  const [auto, setAuto] = useAuto();
  const [t, setT] = useState(0);
  const WORD = 'running shoes';

  const sort = memoSort ? 0 : 45; const rowsMs = virt ? 4 : 90;
  const parts = [
    { id: 'Header', ms: 1 }, { id: 'SearchBox', ms: 2 },
    { id: 'Filters', ms: stable ? 0 : 14 },
    { id: 'ProductList', ms: 3 + sort + rowsMs, kids: [{ id: 'sortProducts()', ms: sort }, { id: `Row × ${virt ? 20 : '2,000'}`, ms: rowsMs }] },
    { id: 'SalesChart', ms: stable ? 0 : 60 },
  ];
  const list = parts[3].ms; const total = 1 + parts.reduce((a, p) => a + p.ms, 0);
  const blocking = Math.round(3 + total - (defer ? list : 0) + 8);
  const MAX = 220; const w = (ms) => `${(ms / MAX) * 100}%`;
  const heat = (ms) => (ms === 0 ? 'none' : ms < 5 ? 'cool' : ms < 25 ? 'warm' : 'hot');

  /* one keystroke every 130 ms; each needs `blocking` ms before the next paint */
  useRaf((dt) => setT((x) => (x + Math.min(dt, 60)) % 5200), auto);
  const pressed = clamp(Math.floor(t / 130), 0, WORD.length);
  const painted = clamp(Math.floor(t / Math.max(130, blocking + 10)), 0, pressed);
  const sweep = (t % 2600) / 2600;

  return (
    <Demo
      stage={<>
        <div className="fq-type">
          <div><small>Keys pressed</small><code>{WORD.slice(0, pressed)}<i /></code></div>
          <div><small>What the user sees</small><code className={pressed - painted > 1 ? 'lag' : ''}>{WORD.slice(0, painted)}<i /></code></div>
        </div>
        <div className="fq-flame" role="img" aria-label="Flame chart of one keystroke">
          <span className="fq-play" style={{ left: `${sweep * 100}%` }} />
          <div className="fq-fl"><b className="cool" style={{ width: w(total) }}>App · {total} ms</b></div>
          <div className="fq-fl">{parts.map((p) => <b key={p.id} className={heat(p.ms)} style={{ width: p.ms ? w(p.ms) : 14 }} title={`${p.id}: ${p.ms ? `${p.ms} ms` : 'did not render'}`}>{p.ms ? `${p.id} ${p.ms}` : ''}</b>)}</div>
          <div className="fq-fl"><u style={{ width: stable ? `calc(${w(3)} + 14px)` : w(17) }} />{parts[3].kids.filter((k) => k.ms).map((k) => <b key={k.id} className={heat(k.ms)} style={{ width: w(k.ms) }} title={k.id}>{k.id} {k.ms}</b>)}</div>
          <div className="fq-axis"><span>0</span><span style={{ left: w(50) }}>▲ 50 ms: long task</span><span>{MAX} ms</span></div>
        </div>
        <Legend items={[{ label: 'fast', color: '#2ecc71' }, { label: 'worth a look', color: '#f5c542' }, { label: 'the bottleneck', color: '#ff3b4e' }, { label: 'did not render', color: '#4a5168' }]} />
        <PlayBtn on={auto} set={setAuto} label="typing" />
      </>}
      controls={<>
        <p className="pb-hintline">Apply one fix, re-read the chart, repeat.</p>
        <Check label="useMemo the sort" checked={memoSort} onChange={setMemoSort} hint="Same products + same sort key = same array." />
        <Check label="memo + stable props" checked={stable} onChange={setStable} hint="Chart and Filters did not change: skip them." />
        <Check label="Virtualise the rows" checked={virt} onChange={setVirt} hint="2,000 rows → 20 on screen." />
        <Check label="useDeferredValue for the list" checked={defer} onChange={setDefer} hint="Input paints first; list follows, interruptible." />
      </>}
      stats={<>
        <Stat label="Interaction → paint" value={`${blocking} ms`} tone={blocking <= 50 ? 'ok' : blocking <= 200 ? 'warn' : 'bad'} sub="INP is good at ≤ 200 ms" />
        <Stat label="Total render work" value={`${total} ms`} sub={defer ? 'some of it not blocking' : 'all of it blocking'} />
        <Stat label="Biggest cost now" value={[...parts].sort((a, b) => b.ms - a.ms)[0].id} />
        <Stat label="Long task?" value={blocking > 50 ? 'Yes' : 'No'} tone={blocking > 50 ? 'bad' : 'ok'} sub="> 50 ms" />
      </>}
      note="Times are a teaching model of one keystroke on a mid-range phone. Notice that useDeferredValue makes typing feel instant but does not remove work: total render time stays the same until you fix the sort and the rows."
    />
  );
}

/* =============== 10 · state & re-renders =============== */
const NODES = [
  { id: 'App', x: 300, y: 30 },
  { id: 'Header', x: 130, y: 105, p: 'App' }, { id: 'Main', x: 400, y: 105, p: 'App' },
  { id: 'UserMenu', x: 65, y: 185, p: 'Header' }, { id: 'CartBadge', x: 190, y: 185, p: 'Header' },
  { id: 'Search', x: 305, y: 185, p: 'Main' }, { id: 'List', x: 435, y: 185, p: 'Main' }, { id: 'Sidebar', x: 545, y: 185, p: 'Main' },
  { id: 'Row 1', x: 345, y: 262, p: 'List' }, { id: 'Row 2', x: 435, y: 262, p: 'List' }, { id: 'Row 3', x: 525, y: 262, p: 'List' },
];
const EVERY = NODES.map((x) => x.id);
const NEED = { type: ['Search'], like: ['Row 2'], cart: ['CartBadge'] };
const RENDER = {
  one: { type: EVERY, like: EVERY, cart: EVERY },
  split: { type: ['Search', 'List'], like: ['List', 'Row 1', 'Row 2', 'Row 3'], cart: ['CartBadge', 'Row 1', 'Row 2', 'Row 3'] },
  store: NEED,
};
const ACTION = { type: '⌨️ Type in search', like: '❤️ Like row 2', cart: '🛒 Add to cart' };
const EXPLAIN = {
  one: 'All state lives in App. Every change re-renders App and, by default, everything below it.',
  split: 'One context per topic with memoised children. Better, but every consumer of a context re-renders when any part of its value changes.',
  store: 'Typing state lives inside Search; shared state sits in a store and each component subscribes to just the slice it shows.',
};

export function RerenderDemo() {
  const [mode, setMode] = useState('one');
  const [auto, setAuto] = useAuto();
  const [hit, setHit] = useState({ k: 0, a: null, set: [] });
  const [tot, setTot] = useState({ all: 0, waste: 0, actions: 0 });
  const step = useRef(0);
  const fire = (a) => {
    const set = RENDER[mode][a];
    setHit((h) => ({ k: h.k + 1, a, set }));
    setTot((s) => ({ all: s.all + set.length, waste: s.waste + set.filter((x) => !NEED[a].includes(x)).length, actions: s.actions + 1 }));
  };
  useTick(() => { fire(['type', 'like', 'cart'][step.current % 3]); step.current += 1; }, 1500, auto);
  const pick = (m) => { setMode(m); setTot({ all: 0, waste: 0, actions: 0 }); setHit((h) => ({ ...h, a: null, set: [] })); };
  const by = Object.fromEntries(NODES.map((x) => [x.id, x]));
  return (
    <Demo
      stage={<>
        <svg className="pb-svg fq-tree" viewBox="0 0 610 295" role="img" aria-label="Component tree; components flash when they re-render">
          {NODES.filter((x) => x.p).map((x) => <line key={x.id} x1={by[x.p].x} y1={by[x.p].y + 15} x2={x.x} y2={x.y - 15} stroke="rgba(255,255,255,.18)" strokeWidth="1.5" />)}
          {NODES.map((x) => {
            const on = hit.set.includes(x.id); const need = hit.a && NEED[hit.a].includes(x.id);
            return (
              <g key={x.id}>
                <rect x={x.x - 41} y={x.y - 15} width="82" height="30" rx="9" fill="rgba(255,255,255,.06)" stroke="rgba(255,255,255,.22)" />
                {on && <rect key={hit.k} className={`fq-flash ${need ? 'need' : 'waste'}`} x={x.x - 41} y={x.y - 15} width="82" height="30" rx="9" />}
                <text x={x.x} y={x.y + 4} textAnchor="middle" className="fq-nt">{x.id}</text>
              </g>
            );
          })}
        </svg>
        <Legend items={[{ label: 'had to re-render', color: '#2ecc71' }, { label: 'wasted re-render', color: '#ff3b4e' }]} />
        <div className="pb-row">{Object.entries(ACTION).map(([k, l]) => <Btn key={k} small onClick={() => { setAuto(false); fire(k); }}>{l}</Btn>)}<PlayBtn on={auto} set={setAuto} label="actions" /></div>
        <Say tone={mode === 'one' ? 'bad' : mode === 'split' ? 'warn' : ''}>{hit.a && <b>{ACTION[hit.a]} → {hit.set.length} re-render{hit.set.length > 1 ? 's' : ''}. </b>}{EXPLAIN[mode]}</Say>
      </>}
      controls={<Seg label="Where does state live?" value={mode} onChange={pick} options={[{ v: 'one', l: 'Everything in App' }, { v: 'split', l: 'Split contexts + memo' }, { v: 'store', l: 'Colocated + store selectors' }]} />}
      stats={<>
        <Stat label="User actions" value={tot.actions} />
        <Stat label="Component renders" value={tot.all} />
        <Stat label="Wasted renders" value={tot.waste} tone={tot.waste ? 'bad' : 'ok'} />
        <Stat label="Renders per action" value={tot.actions ? (tot.all / tot.actions).toFixed(1) : '—'} tone={!tot.actions ? '' : tot.all / tot.actions < 2 ? 'ok' : 'warn'} />
      </>}
      note="A wasted re-render is only a problem when it is slow or very frequent. Move state down first; it needs no library. Reach for a store when far-apart components share fast-changing data."
    />
  );
}

/* =============== 12 · big dataset, free main thread (REAL work) =============== */
/* self-contained: its source is also sent to the worker */
function crunch(from, to, acc) {
  let a = acc;
  for (let i = from; i < to; i += 1) { a = Math.imul(a ^ i, 2654435761); a ^= a >>> 15; a = (a + Math.sqrt(i & 1023)) | 0; }
  return a;
}
const yieldTask = () => new Promise((r) => { if (globalThis.scheduler?.yield) globalThis.scheduler.yield().then(r); else setTimeout(r, 0); });
/* yielding alone lets clicks in, but Chrome may keep running our continuation ahead of painting:
   if no frame was drawn lately, wait for one (or 100 ms, in case the tab is hidden) */
const nextFrame = () => new Promise((r) => { const t = setTimeout(r, 100); requestAnimationFrame(() => { clearTimeout(t); setTimeout(r, 0); }); });

export function MainThreadDemo() {
  const [busy, setBusy] = useState(null);
  const [out, setOut] = useState({});
  const [bars, setBars] = useState([]);
  const [clicks, setClicks] = useState(0);
  const [prog, setProg] = useState(0);
  const ball = useRef(null); const rec = useRef(null); const worker = useRef(null); const alive = useRef(true); const lastFrame = useRef(0);
  const [motion] = useState(() => !prefersReduced());
  useEffect(() => { alive.current = true; return () => { alive.current = false; worker.current?.terminate(); }; }, []);
  useRaf((dt, now) => {
    lastFrame.current = performance.now();
    if (ball.current && motion) ball.current.style.left = `${50 + 46 * Math.sin(now / 450)}%`;
    if (rec.current) { rec.current.push(dt); if (rec.current.length % 6 === 0) setBars(rec.current.slice(-90)); }
  });

  const run = async (mode) => {
    setBusy(mode); setProg(0); setBars([]); rec.current = [];
    await new Promise((r) => setTimeout(r, 250)); // a few smooth frames first
    /* size the job so it takes about 1.2 s of CPU on this device */
    let t = performance.now(); let n = 0; while (performance.now() - t < 12) { crunch(n, n + 20000, 1); n += 20000; }
    const rows = Math.round(n * 100);
    t = performance.now();
    if (mode === 'sync') crunch(0, rows, 1);
    else if (mode === 'chunk') {
      let i = 0; let a = 1; let shown = 0;
      while (i < rows && alive.current) {
        const end = performance.now() + 8;
        while (performance.now() < end && i < rows) { a = crunch(i, Math.min(rows, i + 20000), a); i += 20000; }
        if (performance.now() - shown > 100) { shown = performance.now(); setProg(i / rows); }
        await (performance.now() - lastFrame.current > 30 ? nextFrame() : yieldTask());
      }
    } else {
      await new Promise((resolve) => {
        const url = URL.createObjectURL(new Blob([`const f=${crunch.toString()};onmessage=(e)=>postMessage(f(0,e.data,1));`], { type: 'text/javascript' }));
        const w = new Worker(url); worker.current = w;
        w.onmessage = resolve; w.onerror = resolve; w.postMessage(rows);
        URL.revokeObjectURL(url);
      });
      worker.current?.terminate(); worker.current = null;
    }
    const took = performance.now() - t;
    await new Promise((r) => setTimeout(r, 200));
    if (!alive.current) return;
    const frames = rec.current; rec.current = null;
    setBars(frames.slice(-90)); setProg(1); setBusy(null);
    setOut((o) => ({ ...o, [mode]: { took, freeze: Math.max(...frames), rows } }));
  };
  const L = { sync: 'Sync loop', chunk: 'Chunk + yield', worker: 'Web Worker' };
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Pick an approach, then keep clicking the counter while it works. <b>The freeze is real.</b></p>
        <div className="fq-ball"><i ref={ball} /></div>
        <div className="pb-row">
          {Object.entries(L).map(([k, l]) => <Btn key={k} tone={k === 'sync' ? 'danger' : ''} disabled={!!busy} onClick={() => run(k)}>{busy === k ? '⏳ ' : ''}{l}</Btn>)}
          <Btn tone="primary" onClick={() => setClicks((c) => c + 1)}>👆 Clicked {clicks}×</Btn>
        </div>
        <div className="fq-frames" role="img" aria-label="Time per frame">
          {bars.map((b, i) => <i key={i} className={b > 100 ? 'bad' : b > 34 ? 'warn' : ''} style={{ height: `${clamp((b / 200) * 100, 4, 100)}%` }} />)}
          {!bars.length && <span>Frame times appear here: short green bars = smooth, a tall red bar = frozen.</span>}
        </div>
        {busy === 'chunk' && <div className="pb-meter-track"><i className="info" style={{ width: `${prog * 100}%` }} /></div>}
      </>}
      controls={<div className="fq-table">
        <div><b>Approach</b><b>Freeze</b><b>Total</b></div>
        {Object.entries(L).map(([k, l]) => <div key={k}><span>{l}</span><em className={!out[k] ? '' : out[k].freeze > 100 ? 'bad' : 'ok'}>{out[k] ? fmtMs(out[k].freeze) : '—'}</em><em>{out[k] ? fmtMs(out[k].took) : '—'}</em></div>)}
        <small>“Freeze” is the longest gap between two frames. Chunking usually finishes a little later than the sync loop, and that is a trade worth making.</small>
      </div>}
      note="The same number-crunching runs three ways, sized to roughly one second of CPU on your device. Total work barely changes; what changes is who waits for it."
    />
  );
}

/* =============== 14 · janky animation (REAL lanes) =============== */
const PROPS = {
  left: { l: 'left / top', s: [1, 1, 1, 1] }, height: { l: 'height', s: [1, 1, 1, 1] },
  shadow: { l: 'box-shadow', s: [1, 0, 1, 1] }, color: { l: 'background', s: [1, 0, 1, 1] },
  transform: { l: 'transform', s: [0, 0, 0, 1] }, opacity: { l: 'opacity', s: [0, 0, 0, 1] },
};
export function JankDemo() {
  const [prop, setProp] = useState('left');
  const [els, setEls] = useState(800);
  const [cpu, setCpu] = useState(4);
  const [hz, setHz] = useState(60);
  const [blocked, setBlocked] = useState(false);
  const p = PROPS[prop];
  const cost = useMemo(() => {
    const [st, la, pa, co] = p.s;
    return [st * (0.3 + els * 0.0006) * cpu, la * (0.4 + els * 0.003) * cpu, pa * (0.8 + els * 0.0008) * cpu, co * 0.6];
  }, [p, els, cpu]);
  const total = cost.reduce((a, b) => a + b, 0); const budget = 1000 / hz;
  const fps = Math.round(total <= budget ? hz : hz / Math.ceil(total / budget));
  const block = () => {
    setBlocked(true);
    setTimeout(() => { const end = performance.now() + 1500; while (performance.now() < end) { /* a long task */ } setBlocked(false); }, 60);
  };
  const names = ['Style', 'Layout', 'Paint', 'Composite'];
  return (
    <Demo
      stage={<>
        <div className="fq-lanes">
          <div><small>animates <code>left</code> · main thread</small><div className="fq-lane"><i className="byleft" /></div></div>
          <div><small>animates <code>transform</code> · compositor thread</small><div className="fq-lane"><i className="bytransform" /></div></div>
        </div>
        <div className="pb-row"><Btn tone="danger" onClick={block} disabled={blocked}>{blocked ? '🧊 Main thread blocked…' : '🧊 Block the main thread for 1.5 s'}</Btn>{prefersReduced() && <span className="pb-hintline">Your system asks for reduced motion, so the lanes stay still.</span>}</div>
        <div className="fq-pipe">{names.map((nm, i) => <span key={nm} className={p.s[i] ? 'on' : ''}>{nm}<small>{p.s[i] ? `${cost[i].toFixed(1)} ms` : 'skipped'}</small></span>)}</div>
        <div className="fq-budget"><div style={{ width: `${clamp((total / (budget * 2)) * 100, 1, 100)}%` }} className={total > budget ? 'bad' : 'ok'} /><em>frame budget {budget.toFixed(1)} ms</em></div>
      </>}
      controls={<>
        <Seg label="Property you animate" value={prop} onChange={setProp} options={Object.entries(PROPS).map(([v, o]) => ({ v, l: o.l }))} />
        <Slider label="Elements affected by layout" value={els} min={50} max={3000} step={50} onChange={setEls} />
        <Slider label="Phone CPU vs your laptop" value={cpu} min={1} max={8} onChange={setCpu} fmt={(v) => `${v}× slower`} />
        <Seg label="Screen refresh rate" value={hz} onChange={setHz} options={[{ v: 60, l: '60 Hz' }, { v: 120, l: '120 Hz' }]} />
      </>}
      stats={<>
        <Stat label="Work per frame" value={`${total.toFixed(1)} ms`} tone={total > budget ? 'bad' : 'ok'} sub={`budget ${budget.toFixed(1)} ms`} />
        <Stat label="Frame rate" value={`${fps} fps`} tone={fps >= hz ? 'ok' : fps >= hz / 2 ? 'warn' : 'bad'} />
        <Stat label="Needs main thread?" value={p.s[0] ? 'Yes' : 'No'} tone={p.s[0] ? 'bad' : 'ok'} />
      </>}
      note="The two lanes are real CSS animations. When you block the main thread, the left lane freezes while the transform lane keeps gliding, because the compositor thread can move an existing layer on its own. The per-stage costs are a simplified model."
    />
  );
}
