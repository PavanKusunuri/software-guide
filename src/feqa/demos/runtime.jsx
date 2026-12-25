import { useRef, useState } from 'react';
import { Demo, Slider, Seg, Check, Btn, Stat, Legend, LineChart, useTick, clamp, fmtN } from '../../playbook/ui.jsx';
import { useAuto, useRaf, PlayBtn, Say } from './kit.jsx';

/* =============== 2 · global page load =============== */
const REGIONS = [
  { n: '🇺🇸 New York', o: 12, e: 5, bw: 80 }, { n: '🇬🇧 London', o: 76, e: 6, bw: 50 }, { n: '🇧🇷 São Paulo', o: 120, e: 12, bw: 25 },
  { n: '🇮🇳 Mumbai', o: 195, e: 14, bw: 18 }, { n: '🇦🇺 Sydney', o: 205, e: 9, bw: 40 }, { n: '🇰🇪 Nairobi', o: 235, e: 38, bw: 7 },
];
export function GlobalLoadDemo() {
  const [f, setF] = useState({ cdn: false, edge: false, js: false, img: false, pre: false });
  const [auto, setAuto] = useAuto();
  const [t, setT] = useState(9000);
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v, ...(k === 'cdn' && !v ? { edge: false } : {}), ...(k === 'edge' && v ? { cdn: true } : {}) }));
  const kb = { js: f.js ? 170 : 900, img: f.img ? 180 : 1400 };
  const rows = REGIONS.map((r) => {
    const a = f.cdn ? r.e : r.o; // nearest TLS endpoint
    const connect = 3 * a; // DNS-ish + TCP + TLS 1.3
    const html = f.edge ? r.e + 25 : r.o + 220;
    const dl = (k) => (k * 8) / r.bw; // ms, since kb*8/Mbps = ms
    const js = a + dl(kb.js) + kb.js * 0.55; // download + parse/execute on a mid phone
    const img = a + dl(kb.img);
    const start = connect + html;
    /* preload + server-rendered hero: image does not wait for JS */
    const imgStart = f.pre ? start : start + js;
    return { ...r, seg: [{ c: 'cn', a: 0, d: connect }, { c: 'ht', a: connect, d: html }, { c: 'js', a: start, d: js }, { c: 'im', a: imgStart, d: img }], lcp: imgStart + img + 60 };
  });
  const max = Math.max(...rows.map((r) => r.lcp)); const scale = Math.max(max, 3200) * 1.04;
  useRaf((dt) => setT((x) => (x > max + 1400 ? 0 : x + Math.min(dt, 60) * 1.4)), auto);
  const at = auto ? t : 1e9;
  const good = rows.filter((r) => r.lcp <= 2500).length;
  return (
    <Demo
      stage={<>
        <div className="fe-wf">
          {rows.map((r) => (
            <div key={r.n} className="fe-wfrow">
              <span>{r.n}</span>
              <div>
                <u style={{ left: `${(2500 / scale) * 100}%` }} />
                {r.seg.map((s) => <i key={s.c} className={s.c} style={{ left: `${(s.a / scale) * 100}%`, width: `${(clamp(at - s.a, 0, s.d) / scale) * 100}%` }} />)}
              </div>
              <b className={r.lcp <= 2500 ? 'ok' : r.lcp <= 4000 ? 'warn' : 'bad'}>{at >= r.lcp ? `${(r.lcp / 1000).toFixed(1)} s` : '…'}</b>
            </div>
          ))}
        </div>
        <Legend items={[{ label: 'connect', color: '#b57bff' }, { label: 'HTML', color: '#4cc9f0' }, { label: 'JavaScript', color: '#f5c542' }, { label: 'hero image', color: '#2ecc71' }, { label: 'dashed line: 2.5 s, “good” LCP', color: '#fff' }]} />
        <PlayBtn on={auto} set={setAuto} label="page loads" />
      </>}
      controls={<>
        <p className="pb-hintline">The only origin server is in <b>Virginia, USA</b>.</p>
        <Check label="Static files on a CDN" checked={f.cdn} onChange={set('cdn')} hint="Connections end at a nearby edge." />
        <Check label="Cache / render HTML at the edge" checked={f.edge} onChange={set('edge')} hint="No trip to Virginia for the first byte." />
        <Check label="Split and compress JS" checked={f.js} onChange={set('js')} hint="900 KB → 170 KB for this route." />
        <Check label="AVIF, right-sized images" checked={f.img} onChange={set('img')} hint="1.4 MB → 180 KB." />
        <Check label="Hero in HTML + high priority" checked={f.pre} onChange={set('pre')} hint="The image stops waiting for JavaScript." />
      </>}
      stats={<>
        <Stat label="Slowest region LCP" value={`${(max / 1000).toFixed(1)} s`} tone={max <= 2500 ? 'ok' : max <= 4000 ? 'warn' : 'bad'} />
        <Stat label="Regions with good LCP" value={`${good} / ${rows.length}`} tone={good === rows.length ? 'ok' : 'warn'} />
        <Stat label="Downloaded per visit" value={`${fmtN((kb.js + kb.img) * 1000)}B`} />
        <Stat label="New York only" value={`${(rows[0].lcp / 1000).toFixed(1)} s`} sub="why it “works on my machine”" />
      </>}
      note="A simplified model with rounded network numbers. The lesson holds in practice: far-away users pay for every round trip, slow networks pay for every kilobyte, and slow phones pay again to run the JavaScript."
    />
  );
}

/* =============== 3 · memory leak =============== */
const LEAKS = {
  listener: { l: 'removeEventListener on unmount', mb: 1.8, nodes: 140, path: 'window → “resize” listener → closure → <ChatPanel> (detached)' },
  timer: { l: 'clearInterval on unmount', mb: 0.9, nodes: 60, path: 'timer → setInterval callback → closure → <PriceTicker> (detached)' },
  cache: { l: 'Limit the cache (LRU, 50 items)', mb: 1.3, nodes: 0, path: 'module scope → responseCache Map → 1 more entry per visit' },
};
const freshHeap = () => ({ base: 28, trash: 0, nodes: 0, visits: 0, hist: [28], marks: 0, dead: false });
export function LeakDemo() {
  const [fix, setFix] = useState({ listener: false, timer: false, cache: false });
  const [auto, setAuto] = useAuto();
  const [h, setH] = useState(freshHeap);
  const visit = () => setH((s) => {
    if (s.dead) return s;
    let { base, trash, nodes } = s;
    Object.entries(LEAKS).forEach(([k, l]) => { if (!fix[k]) { base += l.mb; nodes += l.nodes; } });
    trash += 9; if (trash > 42) trash = 0;
    const heap = base + trash;
    return { base, trash, nodes, visits: s.visits + 1, hist: [...s.hist, heap].slice(-80), dead: heap > 300 };
  });
  useTick(visit, 260, auto && !h.dead);
  const gc = () => setH((s) => ({ ...s, trash: 0, hist: [...s.hist, s.base].slice(-80) }));
  const active = Object.entries(LEAKS).filter(([k]) => !fix[k]);
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">A user keeps opening and closing the same screen. <b>Every close should give the memory back.</b></p>
        <LineChart series={[{ label: 'heap', data: h.hist, color: active.length ? '#ff7d89' : '#5fe39a', area: true }]} xMax={80} yMax={300} yFmt={(v) => `${Math.round(v)} MB`} xLabel="visits →" h={170} />
        <div className="fe-ghosts" aria-label={`${h.nodes} detached nodes`}>
          <span className="live">📱 live screen</span>
          {Array.from({ length: Math.min(36, Math.round(h.nodes / 200)) }, (_, i) => <i key={i}>👻</i>)}
          {!h.nodes && <small>No ghosts: closed screens are really gone.</small>}
        </div>
        {h.dead ? <Say tone="bad"><b>💥 Tab crashed.</b> The heap passed the limit after {h.visits} visits. Tick the fixes, then reload.</Say>
          : active.length ? <Say tone="warn"><b>What a heap snapshot would show (retainers):</b><br />{active.map(([k, l]) => <span key={k} className="fe-mono">{l.path}<br /></span>)}</Say>
            : <Say><b>Healthy sawtooth.</b> Memory climbs, the garbage collector runs, and it drops back to the same floor.{h.base > 60 && ' Memory that already leaked stays until a reload: a fix only helps new page loads.'}</Say>}
      </>}
      controls={<>
        {Object.entries(LEAKS).map(([k, l]) => <Check key={k} label={l.l} checked={fix[k]} onChange={(v) => setFix((x) => ({ ...x, [k]: v }))} />)}
        <div className="pb-row"><PlayBtn on={auto} set={setAuto} label="visits" /><Btn small onClick={gc} disabled={h.dead}>🧹 Force GC</Btn><Btn small tone="primary" onClick={() => setH(freshHeap())}>↻ Reload page</Btn></div>
      </>}
      stats={<>
        <Stat label="Visits" value={h.visits} />
        <Stat label="Heap after GC" value={`${Math.round(h.base)} MB`} tone={h.base > 100 ? 'bad' : h.base > 45 ? 'warn' : 'ok'} sub="the number to watch" />
        <Stat label="Detached DOM nodes" value={fmtN(h.nodes)} tone={h.nodes > 1000 ? 'bad' : h.nodes ? 'warn' : 'ok'} />
        <Stat label="Verdict" value={active.length ? 'Leaking' : 'No new leaks'} tone={active.length ? 'bad' : 'ok'} />
      </>}
      note="A rising line alone proves nothing, because garbage waits for the collector. Force a GC and compare the floor: if the floor climbs with every visit, something still holds a reference."
    />
  );
}

/* =============== 9 · failing at peak =============== */
const CAP = 400;
export function PeakDemo() {
  const [spike, setSpike] = useState(8);
  const [retry, setRetry] = useState('naive');
  const [f, setF] = useState({ cache: false, breaker: false, fallback: false, kill: false });
  const [auto, setAuto] = useAuto();
  const [s, setS] = useState({ load: [], fresh: 100, fall: 0, broken: 0, fails: 0 });
  const P = useRef({}); P.current = { spike, retry, f };
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  useTick(() => setS((o) => {
    const { spike: sp, retry: r, f: g } = P.current;
    const users = 100 * sp * (0.95 + Math.random() * 0.1);
    const need = users * (g.kill ? 0.6 : 1) * (g.cache ? 0.35 : 1);
    const extra = g.breaker ? 0 : o.fails * (r === 'naive' ? 2.2 : r === 'jitter' ? 0.5 : 0);
    let load = Math.min(need + extra, 6000);
    if (g.breaker) load = Math.min(load, CAP * 0.95);
    const eff = load <= CAP ? CAP : CAP * Math.max(0.35, CAP / load); // overloaded servers do less useful work
    const ok = Math.min(need, load, eff * (need / Math.max(need, load)));
    const rate = need ? clamp(ok / need, 0, 1) : 1;
    const viaCache = g.cache ? 0.65 : 0;
    const fresh = (viaCache + (1 - viaCache) * rate) * 100;
    const miss = 100 - fresh;
    return { load: [...o.load, load].slice(-60), fresh, fall: g.fallback ? miss : 0, broken: g.fallback ? 0 : miss, fails: need - ok };
  }), 280, auto);
  const now = s.load[s.load.length - 1] || 0;
  const face = s.broken > 40 ? 'broken' : s.fresh < 95 && f.fallback ? 'degraded' : s.broken > 5 ? 'flaky' : 'good';
  return (
    <Demo
      stage={<>
        <div className="fe-peak">
          <div className={`fe-phone ${face}`}>
            <b>FlashSale</b>
            {face === 'broken' ? <><div className="spin" /><p>Loading…</p></> : <>
              <div className="card">👟 Sneaker X<br /><small>{face === 'degraded' ? '₹4,999 · price from 1 min ago' : '₹4,999'}</small></div>
              <button tabIndex={-1} type="button">{face === 'degraded' ? 'Join the queue' : 'Buy now'}</button>
              {!f.kill && face !== 'degraded' && <div className="rec">You may also like…</div>}
              {face === 'flaky' && <p className="err">Something went wrong</p>}
            </>}
          </div>
          <div className="fe-grow">
            <LineChart series={[{ label: 'load', data: s.load, color: now > CAP ? '#ff7d89' : '#4cc9f0', area: true }]} xMax={60} yMax={Math.max(900, ...s.load) * 1.1} hlines={[{ y: CAP, label: 'backend capacity' }]} xLabel="requests / second, live" h={190} />
          </div>
        </div>
        <div className="fe-split" role="img" aria-label="Share of users by experience"><i className="g" style={{ width: `${s.fresh}%` }} /><i className="y" style={{ width: `${s.fall}%` }} /><i className="r" style={{ width: `${s.broken}%` }} /></div>
        <Legend items={[{ label: 'works', color: '#2ecc71' }, { label: 'usable fallback', color: '#f5c542' }, { label: 'broken screen', color: '#ff3b4e' }]} />
      </>}
      controls={<>
        <Slider label="Traffic" value={spike} min={1} max={15} onChange={setSpike} fmt={(v) => `${v}× normal`} />
        <Seg label="When a request fails, the client…" value={retry} onChange={setRetry} options={[{ v: 'none', l: 'gives up' }, { v: 'naive', l: 'retries at once' }, { v: 'jitter', l: 'backs off + jitter' }]} />
        <Check label="Serve cached data (SWR)" checked={f.cache} onChange={set('cache')} />
        <Check label="Circuit breaker" checked={f.breaker} onChange={set('breaker')} hint="Stops calling a struggling API." />
        <Check label="Fallback UI" checked={f.fallback} onChange={set('fallback')} hint="Queue page, old price, clear message." />
        <Check label="Kill switch: recommendations" checked={f.kill} onChange={set('kill')} hint="Turn off the non-essential widget." />
        <PlayBtn on={auto} set={setAuto} label="traffic" />
      </>}
      stats={<>
        <Stat label="Hitting the backend" value={`${fmtN(now)}/s`} tone={now > CAP ? 'bad' : 'ok'} sub={`capacity ${CAP}/s`} />
        <Stat label="Feature works" value={`${Math.round(s.fresh)}%`} tone={s.fresh > 95 ? 'ok' : s.fresh > 60 ? 'warn' : 'bad'} />
        <Stat label="Broken screens" value={`${Math.round(s.broken)}%`} tone={s.broken > 5 ? 'bad' : 'ok'} />
      </>}
      note="Instant retries turn a small overload into a flood that the client itself created. Fix the order of defence: stop making it worse, serve something useful, shed non-essential work, and only then look for the root cause."
    />
  );
}

/* =============== 11 · monitoring pipeline =============== */
export function MonitorDemo() {
  const [rate, setRate] = useState(10);
  const [keep, setKeep] = useState(true);
  const [batch, setBatch] = useState(true);
  const [scrub, setScrub] = useState(true);
  const [auto, setAuto] = useAuto();
  const [s, setS] = useState({ err: [], t: 0, bad: null, alert: null, sent: 0, reqs: 0, last: 'web-vital' });
  const P = useRef({}); P.current = { rate, keep, batch };
  useTick(() => setS((o) => {
    const p = P.current; const t = o.t + 1; const broken = o.bad != null;
    const errs = broken ? 28 + Math.random() * 8 : Math.random() * 1.6; // errors/s really happening
    const share = p.keep ? 1 : p.rate / 100;
    let seen = 0; for (let i = 0; i < Math.round(errs); i += 1) if (Math.random() < share) seen += 1;
    const err = [...o.err, seen].slice(-60);
    const ev = Math.round(200 * (p.rate / 100)) + seen;
    /* only count errors since this release, over a 3-second window */
    const alert = o.alert ?? (broken && err.slice(-Math.min(3, t - o.bad)).reduce((a, b) => a + b, 0) >= 12 ? t : null);
    return { ...o, err, t, alert, sent: o.sent + ev, reqs: o.reqs + (p.batch ? Math.ceil(ev / 20) : ev), last: seen ? 'error' : 'web-vital' };
  }), 500, auto);
  const down = s.bad != null; const tt = s.alert != null ? s.alert - s.bad : null;
  const STAGES = [['📱', 'Browser', 'errors, vitals, clicks'], ['🎲', 'Sample', `${rate}% of sessions${keep ? ' + all errors' : ''}`], ['🧽', 'Scrub', scrub ? 'emails and tokens removed' : 'OFF: private data leaks'], ['📦', 'Batch', batch ? '20 per beacon' : '1 request per event'], ['📊', 'Collector', 'source maps, grouping'], ['🔔', 'Alert', s.alert != null ? 'on-call paged!' : 'quiet']];
  return (
    <Demo
      stage={<>
        <div className={`fe-mon ${auto ? 'run' : ''}`}>
          {STAGES.map(([ic, n, d], i) => <div key={n} className={`${i === 2 && !scrub ? 'bad' : ''} ${i === 5 && s.alert != null ? 'fire' : ''}`}><span>{ic}</span><b>{n}</b><small>{d}</small></div>)}
          {[0, 1, 2, 3, 4].map((i) => <i key={i} className={down && i % 2 ? 'e' : ''} style={{ animationDelay: `${i * -0.8}s` }} />)}
        </div>
        <pre className="pb-code">{scrub
          ? '{ "type": "error", "msg": "price is undefined", "release": "web@2.14.0",\n  "route": "/checkout/:id", "session": "s_81f…", "user": "[removed]" }'
          : '{ "type": "error", "msg": "price is undefined", "release": "web@2.14.0",\n  "route": "/checkout/918?token=eyJhbGci…", "user": "asha@example.com" }  ← ✘'}</pre>
        <LineChart series={[{ label: 'errors seen', data: s.err, color: down ? '#ff7d89' : '#4cc9f0', area: true }]} xMax={60} yMax={45} hlines={[{ y: 4, label: 'alert threshold', color: '#f5c542' }]} xLabel="errors reported per second (time runs 2× faster here)" h={140} />
        <div className="pb-row">
          {!down ? <Btn tone="danger" onClick={() => setS((o) => ({ ...o, bad: o.t, alert: null }))} disabled={!auto}>🚢 Ship a broken release</Btn> : <Btn tone="primary" onClick={() => setS((o) => ({ ...o, bad: null, alert: null }))}>⏪ Roll back</Btn>}
          <PlayBtn on={auto} set={setAuto} label="events" />
        </div>
      </>}
      controls={<>
        <Slider label="Sample rate" value={rate} min={1} max={100} onChange={setRate} fmt={(v) => `${v}%`} hint="Applies to vitals and logs." />
        <Check label="Always keep errors" checked={keep} onChange={setKeep} hint="Off = errors are sampled away too." />
        <Check label="Batch before sending" checked={batch} onChange={setBatch} />
        <Check label="Scrub personal data" checked={scrub} onChange={setScrub} hint="In the browser, before it leaves." />
      </>}
      stats={<>
        <Stat label="Time to alert" value={tt != null ? `${tt}s` : down ? 'not yet…' : '—'} tone={tt != null ? (tt < 6 ? 'ok' : 'warn') : down ? 'bad' : ''} />
        <Stat label="Events sent" value={fmtN(s.sent)} />
        <Stat label="Network requests used" value={fmtN(s.reqs)} tone={batch ? 'ok' : 'bad'} />
        <Stat label="Private data" value={scrub ? 'Removed' : 'Leaking'} tone={scrub ? 'ok' : 'bad'} />
      </>}
      note="Try 1% sampling with “Always keep errors” off, then ship the broken release: the alert may take far longer or never fire. Sample the boring events, keep the rare and important ones."
    />
  );
}

/* =============== 15 · real-time updates =============== */
const TICK = ['TCS', 'INFY', 'RELI', 'HDFC', 'WIPR', 'ITC', 'SBIN', 'LT', 'AXIS', 'MRTI', 'TITN', 'ASIA'];
export function RealtimeUiDemo() {
  const [rate, setRate] = useState(600);
  const [mode, setMode] = useState('each');
  const [row, setRow] = useState(false);
  const [resume, setResume] = useState(true);
  const [auto, setAuto] = useAuto();
  const [s, setS] = useState(() => ({ px: TICK.map((_, i) => 900 + i * 130), up: TICK.map(() => 0), lag: 0, off: 0, missed: 0, k: 0, wait: 0 }));
  const cost = row ? 0.25 : 3; // ms per render: one cell vs whole table
  const perSec = mode === 'each' ? rate : mode === 'raf' ? Math.min(rate, 60) : Math.min(rate, 4);
  const cells = mode === 'each' ? 1 : Math.min(TICK.length, rate / perSec);
  const busy = perSec * (row ? cost * cells : cost) / 1000; // share of main thread
  const P = useRef({}); P.current = { rate, mode, busy, resume };
  useTick(() => setS((o) => {
    const p = P.current; const k = o.k + 1;
    if (o.off > 0) {
      const off = o.off - 1; const missed = o.missed + p.rate * 0.25;
      return off ? { ...o, k, off, missed } : { ...o, k, off, missed: p.resume ? 0 : missed, up: TICK.map(() => (p.resume ? k : 0)) };
    }
    const lag = p.busy > 1 ? Math.min(30, o.lag + 0.25 * (1 - 1 / p.busy)) : Math.max(0, o.lag - 0.5);
    const every = p.busy > 1 ? Math.min(8, Math.ceil(p.busy * 2)) : 1; // a jammed UI repaints rarely
    if (k % every) return { ...o, k, lag };
    const px = o.px.slice(); const up = o.up.slice();
    for (let i = 0; i < TICK.length; i += 1) if (Math.random() < Math.min(0.8, p.rate / 200)) { const d = (Math.random() - 0.49) * 6; px[i] += d; up[i] = d > 0 ? k : -k; }
    return { ...o, k, px, up, lag };
  }), 250, auto);
  const off = s.off > 0;
  return (
    <Demo
      stage={<>
        <div className={`fe-wire ${off ? 'cut' : ''} ${auto ? 'run' : ''}`}><span>📡 Server</span><div>{[0, 1, 2, 3, 4, 5].map((i) => <i key={i} style={{ animationDelay: `${i * -0.25}s` }} />)}{off && <b>connection lost · retrying with backoff…</b>}</div><span>🖥️ Browser</span></div>
        <div className={`fe-prices ${off ? 'stale' : ''}`}>{TICK.map((n, i) => <div key={n}><small>{n}</small><b key={s.up[i]} className={s.up[i] > 0 ? 'u' : s.up[i] < 0 ? 'd' : ''}>{s.px[i].toFixed(1)}</b></div>)}</div>
        <div className="pb-row"><Btn tone="danger" small disabled={off || !auto} onClick={() => setS((o) => ({ ...o, off: 14, missed: 0 }))}>✂️ Cut the connection</Btn><PlayBtn on={auto} set={setAuto} label="feed" /></div>
        {off ? <Say tone="warn">Prices are greyed out on purpose: <b>show that data is stale</b> instead of pretending it is live. Missed so far: {fmtN(s.missed)} messages.</Say>
          : s.missed > 0 ? <Say tone="bad"><b>Reconnected, but {fmtN(s.missed)} updates are gone.</b> The screen looks live and is wrong until each price happens to change again.</Say>
            : busy > 1 ? <Say tone="bad"><b>The main thread cannot keep up.</b> It needs {(busy * 1000).toFixed(0)} ms of rendering per second, and a second only has 1,000 ms.</Say>
              : <Say>Smooth: rendering uses {Math.max(0.1, busy * 100).toFixed(busy < 0.1 ? 1 : 0)}% of the main thread.</Say>}
      </>}
      controls={<>
        <Slider label="Messages from server" value={rate} min={10} max={2000} step={10} onChange={setRate} fmt={(v) => `${v}/s`} />
        <Seg label="When do we setState?" value={mode} onChange={setMode} options={[{ v: 'each', l: 'every message' }, { v: 'raf', l: 'once per frame' }, { v: 'slow', l: '4× a second' }]} />
        <Check label="Each cell subscribes to itself" checked={row} onChange={setRow} hint="Only changed cells re-render, not the table." />
        <Check label="Resume from last message id" checked={resume} onChange={setResume} hint="After a reconnect, ask for what we missed." />
      </>}
      stats={<>
        <Stat label="React updates" value={`${Math.round(perSec)}/s`} tone={perSec > 60 ? 'bad' : 'ok'} sub="screens only show 60–120/s" />
        <Stat label="Main thread used" value={`${Math.min(999, Math.max(1, Math.round(busy * 100)))}%`} tone={busy > 1 ? 'bad' : busy > 0.4 ? 'warn' : 'ok'} />
        <Stat label="Screen is behind by" value={`${s.lag.toFixed(1)} s`} tone={s.lag > 1 ? 'bad' : 'ok'} />
        <Stat label="Lost updates" value={fmtN(s.missed)} tone={s.missed && !off ? 'bad' : 'ok'} />
      </>}
      note="Render costs are modelled. The two ideas to remember: receive as fast as you like but paint at most once per frame, and treat every reconnect as “I may have missed something”."
    />
  );
}
