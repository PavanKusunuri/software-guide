import { useMemo, useRef, useState } from 'react';
import { Demo, Slider, Seg, Check, Btn, Stat, Meter, Log, LineChart, Legend, useTick, rng, fmtMs, fmtN } from '../ui.jsx';
import { useSteps, StepBar, Script, KV, hash32 } from './xkit.jsx';

/* =====================================================================
   51 · Cache stampede
   ===================================================================== */
const KEYS = 20; const CAP = 150;
export function StampedeDemo() {
  const [mit, setMit] = useState('none');
  const [ttl, setTtl] = useState(8);
  const [rate, setRate] = useState(400);
  const [qt, setQt] = useState(0.6);
  const mk = (m, t) => ({ now: 0, keys: Array.from({ length: KEYS }, (_, i) => ({ exp: t * (m === 'jitter' ? 0.5 + (i / KEYS) : 1), until: 0, ref: false })), hist: [], peak: 0, stalled: 0, r: rng(5) });
  const S = useRef(mk('none', 8));
  const [v, setV] = useState({ hist: [], peak: 0, stalled: 0, over: false });
  const P = useRef({}); P.current = { mit, ttl, rate, qt };
  const reset = (m = P.current.mit, t = P.current.ttl) => { S.current = mk(m, t); };
  useTick(() => {
    const s = S.current; const p = P.current; s.now += 0.1;
    let db = 0; const load = Math.max(1, (s.hist[s.hist.length - 1] || 0) / CAP);
    const n = (p.rate / 10) / KEYS;
    s.keys.forEach((k) => {
      if (k.ref && s.now >= k.until) { k.ref = false; k.exp = s.now + p.ttl * (p.mit === 'jitter' ? 0.7 + s.r() * 0.6 : 1); }
      if (!k.ref && s.now >= k.exp) { k.ref = true; k.until = s.now + p.qt * load; db += p.mit === 'none' || p.mit === 'jitter' ? n : 1; if (p.mit === 'lock') s.stalled += n; }
      else if (k.ref) { if (p.mit === 'none' || p.mit === 'jitter') db += n; else if (p.mit === 'lock') s.stalled += n; }
    });
    s.hist.push(db * 10); if (s.hist.length > 150) s.hist.shift();
    s.peak = Math.max(s.peak, db * 10);
    setV({ hist: s.hist.slice(), peak: s.peak, stalled: s.stalled, over: db * 10 > CAP });
  }, 100);
  const hit = 100 - Math.min(100, (v.hist.reduce((a, b) => a + b, 0) / Math.max(1, v.hist.length) / Math.max(1, rate)) * 100);
  return (
    <Demo
      stage={
        <>
          <p className="pb-hintline"><b>{KEYS} hot keys</b> were cached at the same moment with a <b>{ttl}s</b> TTL. What happens when they all expire together?</p>
          <LineChart series={[{ label: 'DB queries/s', data: v.hist, color: '#ff7a59', area: true }]} xMax={150} yMax={Math.max(400, rate)} hlines={[{ y: CAP, label: `DB capacity ${CAP}/s` }]} yFmt={(y) => fmtN(y)} />
          <p className={`pb-verdict ${v.over ? 'bad' : 'ok'}`}>{v.over ? '🔥 Database overloaded — queries queue up, recompute slows, more requests pile in…' : 'Database comfortably within capacity.'}</p>
        </>
      }
      controls={
        <>
          <Seg label="Protection" value={mit} onChange={(m) => { setMit(m); reset(m); }} options={[{ v: 'none', l: 'None' }, { v: 'jitter', l: 'TTL jitter' }, { v: 'lock', l: 'Single-flight' }, { v: 'swr', l: 'Stale-while-revalidate' }]} />
          <Slider label="TTL" value={ttl} min={3} max={20} onChange={(t) => { setTtl(t); reset(undefined, t); }} fmt={(x) => `${x} s`} />
          <Slider label="Traffic" value={rate} min={100} max={1000} step={50} onChange={setRate} fmt={(x) => `${x} req/s`} />
          <Slider label="Recompute cost" value={qt} min={0.2} max={2} step={0.1} onChange={setQt} fmt={(x) => `${x.toFixed(1)} s`} />
          <Btn tone="danger" onClick={() => { S.current.keys.forEach((k) => { k.exp = S.current.now; }); }}>🧹 Flush the cache</Btn>
        </>
      }
      stats={<>
        <Stat label="Peak DB load" value={`${Math.round(v.peak)}/s`} tone={v.peak > CAP ? 'bad' : 'ok'} sub={`capacity ${CAP}/s`} />
        <Stat label="Requests made to wait" value={fmtN(v.stalled)} tone={mit === 'lock' && v.stalled ? 'warn' : 'ok'} />
      </>}
      note="When a hot key expires, every concurrent request misses and recomputes it — a thundering herd. Fixes: spread expiries with jitter; let only one request rebuild while the rest wait (single-flight/lock); or serve the stale value while one refresh runs in the background (stale-while-revalidate)."
    />
  );
}

/* =====================================================================
   52 · Distributed caching — consistent hashing
   ===================================================================== */
const COLORS = ['#ff7a59', '#4cc9f0', '#3ddc84', '#b57bff', '#f5c542', '#ff5d9e', '#7ee8fa', '#c0ff6b', '#ffa6a6'];
const KEYSN = Array.from({ length: 80 }, (_, i) => `user:${i}`);
const KEYH = KEYSN.map((k) => hash32(k) / 4294967296);
function owners(nodes, vn, kind) {
  if (kind === 'mod') return KEYSN.map((k) => nodes[hash32(k) % nodes.length]);
  const pts = [];
  nodes.forEach((n) => { for (let v = 0; v < vn; v++) pts.push({ n, h: hash32(`node${n}#${v}`) / 4294967296 }); });
  pts.sort((a, b) => a.h - b.h);
  return KEYH.map((h) => (pts.find((p) => p.h >= h) || pts[0]).n);
}

export function RingDemo() {
  const [vn, setVn] = useState(20);
  const [st, setSt] = useState({ nodes: [1, 2, 3, 4], prev: [1, 2, 3, 4], next: 5 });
  const cur = useMemo(() => owners(st.nodes, vn, 'ring'), [st.nodes, vn]);
  const prv = useMemo(() => owners(st.prev, vn, 'ring'), [st.prev, vn]);
  const mCur = useMemo(() => owners(st.nodes, vn, 'mod'), [st.nodes, vn]);
  const mPrv = useMemo(() => owners(st.prev, vn, 'mod'), [st.prev, vn]);
  const moved = cur.filter((o, i) => o !== prv[i]).length;
  const movedMod = mCur.filter((o, i) => o !== mPrv[i]).length;
  const counts = st.nodes.map((n) => cur.filter((o) => o === n).length);
  const imb = Math.max(...counts) / (KEYSN.length / st.nodes.length);
  const add = () => setSt((s) => (s.nodes.length >= 8 ? s : { nodes: [...s.nodes, s.next], prev: s.nodes, next: s.next + 1 }));
  const del = () => setSt((s) => (s.nodes.length <= 2 ? s : { nodes: s.nodes.slice(0, -1), prev: s.nodes, next: s.next }));
  const C = 130; const R = 100;
  const pt = (h, r) => [C + Math.cos(h * 2 * Math.PI - Math.PI / 2) * r, C + Math.sin(h * 2 * Math.PI - Math.PI / 2) * r];
  return (
    <Demo
      stage={
        <>
          <svg className="x-ring" viewBox="0 0 260 260" style={{ maxWidth: 300, margin: '0 auto', display: 'block' }}>
            <circle cx={C} cy={C} r={R} fill="none" stroke="rgba(255,255,255,.15)" strokeWidth="2" />
            {st.nodes.flatMap((n, ni) => Array.from({ length: Math.min(vn, 30) }, (_, v) => { const [x, y] = pt(hash32(`node${n}#${v}`) / 4294967296, R + 12); return <circle key={`${n}-${v}`} cx={x} cy={y} r="3.2" fill={COLORS[(n - 1) % COLORS.length]} />; }))}
            {KEYH.map((h, i) => { const [x, y] = pt(h, R); const moved1 = cur[i] !== prv[i]; return <circle key={i} cx={x} cy={y} r={moved1 ? 4.6 : 3} fill={COLORS[(cur[i] - 1) % COLORS.length]} stroke={moved1 ? '#fff' : 'none'} strokeWidth="1.2" style={{ transition: 'fill .4s' }} />; })}
            <text x={C} y={C - 4} textAnchor="middle" style={{ fontSize: 13, fontWeight: 700 }}>{st.nodes.length} cache nodes</text>
            <text x={C} y={C + 12} textAnchor="middle">80 keys · white ring = moved</text>
          </svg>
          <div className="x-kv">{st.nodes.map((n, i) => <span key={n}><i style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 3, background: COLORS[(n - 1) % COLORS.length], marginRight: 6 }} />node {n}: <b>{counts[i]}</b></span>)}</div>
        </>
      }
      controls={
        <>
          <div className="pb-col"><Btn tone="primary" onClick={add} disabled={st.nodes.length >= 8}>➕ Add a cache node</Btn><Btn tone="danger" onClick={del} disabled={st.nodes.length <= 2}>➖ Remove a node</Btn><Btn onClick={() => setSt({ nodes: [1, 2, 3, 4], prev: [1, 2, 3, 4], next: 5 })}>↺ Reset</Btn></div>
          <Slider label="Virtual nodes per server" value={vn} min={1} max={100} onChange={setVn} hint="More points on the ring → more even load." />
        </>
      }
      stats={<>
        <Stat label="Keys moved: consistent hashing" value={`${moved} / 80`} tone={moved < 30 ? 'ok' : 'warn'} sub="each moved key = a cache miss" />
        <Stat label="Keys moved: hash % N" value={`${movedMod} / 80`} tone={movedMod > 40 ? 'bad' : 'warn'} sub="almost everything reshuffles" />
        <Stat label="Load imbalance" value={`${imb.toFixed(2)}×`} tone={imb < 1.4 ? 'ok' : 'warn'} sub="busiest node vs fair share" />
      </>}
      note="With hash(key) % N, changing N remaps nearly every key — your whole cache goes cold and the database takes the hit. On a hash ring each key belongs to the next node clockwise, so adding or removing a node only moves about 1/N of the keys. Virtual nodes smooth out the uneven slices."
    />
  );
}

/* =====================================================================
   53 · Reverse proxy
   ===================================================================== */
export function ProxyDemo() {
  const W = 10;
  const [proxy, setProxy] = useState(true);
  const [cache, setCache] = useState(true);
  const [buf, setBuf] = useState(true);
  const [rps, setRps] = useState(40);
  const [slow, setSlow] = useState(25);
  const S = useRef({ jobs: [], acc: 0, win: [], r: rng(11) });
  const [v, setV] = useState({ busy: 0, win: [], edge: 0 });
  const P = useRef({}); P.current = { proxy, cache, buf, rps, slow };
  useTick(() => {
    const s = S.current; const p = P.current;
    s.jobs.forEach((j) => { j.rem -= 0.1; }); s.jobs = s.jobs.filter((j) => j.rem > 0);
    s.acc += p.rps / 10; const t = { ok: 0, rej: 0, edge: 0 };
    while (s.acc >= 1) {
      s.acc -= 1;
      const isStatic = s.r() < 0.6; const isSlow = s.r() * 100 < p.slow;
      if (p.proxy && p.cache && isStatic && s.r() < 0.95) { t.edge += 1; continue; }
      const hold = (isStatic ? 0.05 : 0.2) + (isSlow && !(p.proxy && p.buf) ? 1.6 : 0);
      if (s.jobs.length < W) { s.jobs.push({ rem: hold, slow: isSlow && !(p.proxy && p.buf) }); t.ok += 1; } else t.rej += 1;
    }
    s.win.push(t); if (s.win.length > 30) s.win.shift();
    setV({ busy: s.jobs.length, slots: s.jobs.map((j) => j.slow), win: s.win.slice() });
  }, 100);
  const ok = v.win.reduce((a, w) => a + w.ok, 0); const rej = v.win.reduce((a, w) => a + w.rej, 0); const edge = v.win.reduce((a, w) => a + w.edge, 0);
  const total = ok + rej + edge || 1;
  const slots = Array.from({ length: W }, (_, i) => (v.slots ? v.slots[i] : undefined));
  return (
    <Demo
      stage={
        <>
          <div className="x-row3">
            <div className="x-box"><b>🌍 Clients</b>{rps} req/s · {slow}% on slow mobile links</div>
            <div className={`x-box ${proxy ? 'ok' : ''}`}><b>🛡 Reverse proxy</b>{proxy ? `${cache ? 'caches static · ' : ''}${buf ? 'buffers slow clients' : 'pass-through'}` : 'absent'}</div>
            <div className={`x-box ${rej / total > 0.05 ? 'bad' : ''}`}><b>🖥 App server ({W} workers)</b><div className="pb-slots big">{slots.map((s, i) => <i key={i} className={s === undefined ? '' : s ? 'rev' : 'busy'} />)}</div></div>
          </div>
          <p className="pb-legend-line"><i className="lt" /> worker busy with a normal request &nbsp; <i style={{ background: '#b57bff' }} /> worker pinned by a slow client</p>
          <Meter value={rej / total} max={1} tone="bad" label="Requests rejected (503) last 3 s" right={`${Math.round((rej / total) * 100)}%`} />
        </>
      }
      controls={
        <>
          <Check label="Put a reverse proxy in front" checked={proxy} onChange={setProxy} hint="nginx / HAProxy / Envoy / CloudFront" />
          <Check label="Cache static files at the proxy" checked={cache} onChange={setCache} disabled={!proxy} />
          <Check label="Buffer responses for slow clients" checked={buf} onChange={setBuf} disabled={!proxy} />
          <Slider label="Traffic" value={rps} min={10} max={120} step={5} onChange={setRps} fmt={(x) => `${x}/s`} />
          <Slider label="Slow clients" value={slow} min={0} max={80} step={5} onChange={setSlow} fmt={(x) => `${x}%`} />
        </>
      }
      stats={<>
        <Stat label="Served by the proxy alone" value={`${Math.round((edge / total) * 100)}%`} tone="ok" sub="never touched the app" />
        <Stat label="Workers busy" value={`${v.busy} / ${W}`} tone={v.busy >= W ? 'bad' : v.busy > 7 ? 'warn' : 'ok'} />
      </>}
      note="A reverse proxy sits in front of your servers and speaks to the internet on their behalf: TLS termination, caching, compression, routing by path, rate limits, and hiding the backend. The classic win: it absorbs slow clients so a precious app worker isn’t tied up trickling bytes to a phone on 2G."
    />
  );
}

/* =====================================================================
   54 · Dead letter queues
   ===================================================================== */
export function DlqDemo() {
  const [dlq, setDlq] = useState(true);
  const [max, setMax] = useState(3);
  const [poison, setPoison] = useState(10);
  const [rate, setRate] = useState(4);
  const [fixed, setFixed] = useState(false);
  const S = useRef({ q: [], dead: [], ok: 0, waste: 0, acc: 0, id: 0, r: rng(9), hist: [] });
  const [v, setV] = useState({ q: [], dead: [], ok: 0, waste: 0, hist: [] });
  const P = useRef({}); P.current = { dlq, max, poison, rate, fixed };
  const reset = () => { S.current = { q: [], dead: [], ok: 0, waste: 0, acc: 0, id: 0, r: rng(Math.floor(Math.random() * 99)), hist: [] }; };
  useTick(() => {
    const s = S.current; const p = P.current;
    s.acc += p.rate / 5;
    while (s.acc >= 1) { s.acc -= 1; s.id += 1; s.q.push({ id: s.id, bad: s.r() * 100 < p.poison, tries: 0 }); }
    const m = s.q.shift();                                   // the single worker handles 5 msgs/s
    if (m) {
      m.tries += 1;
      if (!m.bad || p.fixed) s.ok += 1;
      else { s.waste += 1; if (p.dlq && m.tries >= p.max) s.dead.push(m); else s.q.push(m); }
    }
    s.hist.push(s.q.length); if (s.hist.length > 60) s.hist.shift();
    setV({ q: s.q.slice(-48), len: s.q.length, dead: s.dead.slice(-30), dn: s.dead.length, ok: s.ok, waste: s.waste, hist: s.hist.slice() });
  }, 200);
  const redrive = () => { const s = S.current; P.current.fixed = true; setFixed(true); s.dead.forEach((m) => { m.tries = 0; }); s.q.push(...s.dead); s.dead = []; };
  const stuck = v.q.filter((m) => m.bad).length;
  return (
    <Demo
      stage={
        <>
          <p className="pb-hintline">One worker handles <b>5 messages/s</b>. Some messages are <b>poison</b> — they crash the handler every time (bad JSON, a deleted customer…).</p>
          <div className="x-box"><b>📬 Main queue · {v.len ?? 0} waiting</b><div className="x-chips">{(v.q || []).map((m) => <i key={m.id} className={m.bad && !fixed ? (m.tries ? 'retry' : 'poison') : fixed && m.bad ? 'fixed' : ''} title={`#${m.id}`} />)}</div></div>
          <div className={`x-box ${v.dn ? 'warn' : ''}`}><b>🪦 Dead-letter queue · {v.dn ?? 0}</b><div className="x-chips">{(v.dead || []).map((m) => <i key={m.id} className="poison" />)}{!v.dn && <small style={{ color: 'var(--muted)' }}>{dlq ? 'empty' : 'no DLQ configured'}</small>}</div></div>
          <LineChart series={[{ label: 'queue depth', data: v.hist || [], color: '#4cc9f0', area: true }]} xMax={60} h={110} yFmt={(y) => fmtN(y)} />
        </>
      }
      controls={
        <>
          <Check label="Dead-letter queue enabled" checked={dlq} onChange={(c) => { setDlq(c); reset(); setFixed(false); }} />
          <Slider label="Max delivery attempts" value={max} min={1} max={10} onChange={setMax} disabled={!dlq} />
          <Slider label="Poison messages" value={poison} min={0} max={40} step={2} onChange={setPoison} fmt={(x) => `${x}%`} />
          <Slider label="Incoming rate" value={rate} min={1} max={8} onChange={setRate} fmt={(x) => `${x}/s`} />
          <div className="pb-col"><Btn tone="primary" onClick={redrive} disabled={!v.dn}>🛠 Fix the bug & redrive DLQ</Btn><Btn onClick={() => { reset(); setFixed(false); }}>↺ Reset</Btn></div>
        </>
      }
      stats={<>
        <Stat label="Processed OK" value={v.ok} tone="ok" />
        <Stat label="Wasted attempts" value={v.waste} tone={v.waste > 40 ? 'bad' : 'warn'} sub="on messages that can never succeed" />
        <Stat label="Queue depth" value={v.len ?? 0} tone={(v.len ?? 0) > 30 ? 'bad' : 'ok'} />
      </>}
      note="Without a DLQ a poison message is retried forever and eats worker capacity until the whole queue backs up. A dead-letter queue sets bad messages aside after N attempts so healthy traffic flows; you inspect them, fix the bug, then redrive. Alert on DLQ depth — it’s a bug report."
    />
  );
}

/* =====================================================================
   55 · Background workers & job scheduling
   ===================================================================== */
const HORIZON = 60;
function schedule({ inst, lock, guard, every, dur, crash }) {
  const runs = []; const CR = 25;
  const crashT = crash ? CR : Infinity;
  let globalEnd = -1; const selfEnd = Array(inst).fill(-1);
  for (let f = every; f <= HORIZON; f += every) {
    const alive = Array.from({ length: inst }, (_, i) => i).filter((i) => !(i === 0 && f + i * 0.15 >= crashT));
    const who = lock ? alive.slice(0, 1) : alive;
    who.forEach((i) => {
      const s = f + i * 0.15;
      const busy = lock ? globalEnd > s : selfEnd[i] > s;
      if (guard && busy) { runs.push({ i, s, e: s + 0.6, kind: 'skip' }); return; }
      let e = s + dur; let kind = 'ok';
      if (i === 0 && e > crashT && s < crashT) { e = crashT; kind = 'crash'; }
      runs.push({ i, s, e, kind, f });
      if (lock) globalEnd = e; selfEnd[i] = e;
    });
    if (lock && alive.length === 0) runs.push({ i: 0, s: f, e: f + 0.6, kind: 'missed', f });
  }
  const real = runs.filter((r) => r.kind === 'ok' || r.kind === 'crash');
  const bySlot = {}; real.forEach((r) => { bySlot[r.f] = (bySlot[r.f] || 0) + 1; });
  const dup = Object.values(bySlot).reduce((a, n) => a + Math.max(0, n - 1), 0);
  let maxc = 0; real.forEach((a) => { maxc = Math.max(maxc, real.filter((b) => b.s <= a.s && b.e > a.s).length); });
  const done = real.filter((r) => r.kind === 'ok'); const slots = new Set(done.map((r) => r.f)).size;
  return { runs, dup, maxc, expected: Math.floor(HORIZON / every), slots };
}

export function SchedulerDemo() {
  const [inst, setInst] = useState(3);
  const [lock, setLock] = useState(false);
  const [guard, setGuard] = useState(false);
  const [every, setEvery] = useState(10);
  const [dur, setDur] = useState(6);
  const [crash, setCrash] = useState(false);
  const [t, setT] = useState(0);
  useTick(() => setT((x) => (x >= HORIZON + 4 ? 0 : x + 0.5)), 100);
  const r = schedule({ inst, lock, guard, every, dur, crash });
  const W = 640; const X = (s) => 36 + (s / HORIZON) * (W - 46); const H = 30 + inst * 30;
  const col = { ok: '#3ddc84', crash: '#ff3b4e', skip: 'rgba(255,255,255,.3)', missed: '#ff3b4e' };
  return (
    <Demo
      stage={
        <>
          <p className="pb-hintline">A “send invoices” job should run <b>once</b> every {every}s. You run {inst} app instances for availability — and each has its own scheduler.</p>
          <svg viewBox={`0 0 ${W} ${H}`} className="pb-chart" style={{ width: '100%' }}>
            {Array.from({ length: Math.floor(HORIZON / every) }, (_, k) => <g key={k}><line x1={X((k + 1) * every)} x2={X((k + 1) * every)} y1="10" y2={H - 6} stroke="rgba(255,255,255,.18)" strokeDasharray="3 4" /><text x={X((k + 1) * every)} y="9" textAnchor="middle" className="tick">⏰</text></g>)}
            {Array.from({ length: inst }, (_, i) => <text key={i} x="2" y={34 + i * 30} className="tick">inst {i + 1}</text>)}
            {r.runs.map((x, k) => <rect key={k} x={X(x.s)} y={22 + x.i * 30} width={Math.max(3, X(x.e) - X(x.s))} height="18" rx="4" fill={col[x.kind]} opacity={x.s <= t ? 1 : 0.18} />)}
            {crash && <text x={X(25)} y={H - 8} fill="#ff6b7a" className="tick" textAnchor="middle">💥 instance 1 dies</text>}
            <line x1={X(Math.min(t, HORIZON))} x2={X(Math.min(t, HORIZON))} y1="10" y2={H - 6} stroke="#4cc9f0" strokeWidth="2" />
          </svg>
          <Legend items={[{ label: 'job run', color: '#3ddc84' }, { label: 'killed mid-run', color: '#ff3b4e' }, { label: 'skipped', color: 'rgba(255,255,255,.4)' }]} />
        </>
      }
      controls={
        <>
          <Slider label="App instances" value={inst} min={1} max={4} onChange={setInst} />
          <Check label="Distributed lock (one winner per tick)" checked={lock} onChange={setLock} hint="Redis SET NX / DB row / etcd lease" />
          <Check label="Skip if previous run still going" checked={guard} onChange={setGuard} />
          <Slider label="Run every" value={every} min={5} max={20} onChange={setEvery} fmt={(x) => `${x}s`} />
          <Slider label="Job duration" value={dur} min={1} max={25} onChange={setDur} fmt={(x) => `${x}s`} />
          <Check label="Instance 1 crashes at 25 s" checked={crash} onChange={setCrash} />
        </>
      }
      stats={<>
        <Stat label="Duplicate runs" value={r.dup} tone={r.dup ? 'bad' : 'ok'} sub="customers invoiced twice" />
        <Stat label="Max concurrent copies" value={r.maxc} tone={r.maxc > 1 ? 'bad' : 'ok'} />
        <Stat label="Slots completed" value={`${r.slots} / ${r.expected}`} tone={r.slots < r.expected ? 'warn' : 'ok'} />
      </>}
      note="Scale a cron-in-the-app to N instances and the job runs N times. Either run the scheduler as one dedicated process, or let every instance try but take a distributed lock so exactly one wins — and keep other instances ready to take over if it dies. Put the real work on queue workers so a slow job never blocks the scheduler."
    />
  );
}

/* =====================================================================
   56 · Webhook verification
   ===================================================================== */
const sign = (secret, ts, body) => hash32(`${secret}:${ts}.${body}`).toString(16).padStart(8, '0') + hash32(`${body}.${ts}:${secret}`).toString(16).padStart(8, '0');
export function WebhookVerifyDemo() {
  const SECRET = 'whsec_demo_9f2';
  const [verify, setVerify] = useState(true);
  const [fresh, setFresh] = useState(true);
  const [dedupe, setDedupe] = useState(true);
  const S = useRef({ clock: 100, id: 0, seen: new Set(), captured: null });
  const [paid, setPaid] = useState({ real: 0, fake: 0 });
  const [log, setLog] = useState([]); const lid = useRef(0);
  const [last, setLast] = useState(null);
  const handle = (ev, kind) => {
    const s = S.current; let res;
    if (verify && ev.sig !== sign(SECRET, ev.ts, ev.body)) res = { ok: false, why: 'signature mismatch — not from the provider' };
    else if (fresh && s.clock - ev.ts > 5) res = { ok: false, why: `timestamp is ${s.clock - ev.ts} min old (tolerance 5) — replay` };
    else if (dedupe && s.seen.has(ev.id)) res = { ok: true, why: `event ${ev.id} already processed — acknowledged, not re-applied`, skip: true };
    else { s.seen.add(ev.id); res = { ok: true, why: 'accepted → order marked PAID' }; setPaid((p) => (kind === 'genuine' || kind === 'replay' ? { ...p, real: p.real + 1 } : { ...p, fake: p.fake + 1 })); }
    setLast(ev); setLog((l) => [{ id: ++lid.current, tone: res.ok ? (kind === 'forged' || kind === 'tamper' ? 'bad' : '') : 'ok', text: `${{ genuine: 'Genuine', forged: 'Forged', replay: 'Replayed', tamper: 'Tampered' }[kind]} event → ${res.ok ? '200' : '401'}: ${res.why}${res.ok && (kind === 'forged' || kind === 'tamper') ? ' ⚠ ATTACK SUCCEEDED' : ''}` }, ...l].slice(0, 6));
  };
  const mk = (amount) => { const s = S.current; s.id += 1; const ts = s.clock; const body = JSON.stringify({ id: `evt_${s.id}`, type: 'payment.succeeded', amount }); return { id: `evt_${s.id}`, ts, body, sig: sign(SECRET, ts, body) }; };
  const genuine = () => { const e = mk(10); S.current.captured = e; handle(e, 'genuine'); };
  const forged = () => { const s = S.current; s.id += 1; const body = JSON.stringify({ id: `evt_${s.id}`, type: 'payment.succeeded', amount: 1000 }); handle({ id: `evt_${s.id}`, ts: s.clock, body, sig: 'deadbeefdeadbeef' }, 'forged'); };
  const tamper = () => { const e = mk(10); const body = e.body.replace('"amount":10', '"amount":1000'); handle({ ...e, body }, 'tamper'); };
  const replay = () => { const s = S.current; if (!s.captured) { setLog((l) => [{ id: ++lid.current, text: 'Send a genuine event first — the attacker needs something to capture.' }, ...l].slice(0, 6)); return; } s.clock += 10; handle(s.captured, 'replay'); };
  return (
    <Demo
      stage={
        <>
          <pre className="x-mono">{last ? `POST /webhooks/payments\nX-Signature: ${last.sig}\nX-Timestamp: ${last.ts}\n\n${last.body}` : '-- pick an attacker move on the right →'}</pre>
          <KV items={[{ k: 'Real payments recorded', v: paid.real, tone: 'ok' }, { k: 'Fake / duplicate credited', v: paid.fake, tone: paid.fake ? 'bad' : 'ok' }]} />
          <Log items={log} />
        </>
      }
      controls={
        <>
          <Check label="Verify HMAC signature" checked={verify} onChange={setVerify} hint="HMAC(secret, timestamp + body)" />
          <Check label="Reject old timestamps (> 5 min)" checked={fresh} onChange={setFresh} />
          <Check label="De-duplicate by event id" checked={dedupe} onChange={setDedupe} />
          <div className="pb-col">
            <Btn tone="primary" onClick={genuine}>✅ Provider sends a real event</Btn>
            <Btn tone="danger" onClick={forged}>🕵 Attacker forges an event</Btn>
            <Btn tone="danger" onClick={tamper}>✏ Attacker edits amount 10 → 1000</Btn>
            <Btn tone="danger" onClick={replay}>🔁 Attacker replays a captured event</Btn>
          </div>
        </>
      }
      note="A webhook URL is public: anyone can POST to it. The provider signs each delivery with a shared secret; you recompute the HMAC over the raw body and compare in constant time. A signed timestamp stops replays, and the event id makes processing idempotent. (This demo uses a toy hash, real systems use HMAC-SHA256.)"
    />
  );
}

/* =====================================================================
   57 · Webhook delivery & retries
   ===================================================================== */
const POLICIES = { none: [], fixed: [5, 5, 5], exp: [2, 4, 8, 16, 32] };
function deliver({ policy, fail, outage, ackLoss, dedupe }) {
  const r = rng(21); const events = []; let dupes = 0; let lost = 0; let attemptsSum = 0; let delivered = 0;
  for (let e = 0; e < 14; e++) {
    const t0 = e * 3; const delays = POLICIES[policy]; const at = [];
    let t = t0; let processed = 0; let acked = false;
    for (let k = 0; k <= delays.length && !acked; k++) {
      const down = outage && t >= 12 && t < 32;
      let res = 'fail';
      if (!down && r() * 100 >= fail) { processed += dedupe && processed ? 0 : 1; res = r() * 100 < ackLoss ? 'noack' : 'ok'; if (res === 'ok') acked = true; }
      else if (!down) res = 'fail';
      at.push({ t, res });
      t += delays[k] ?? 0;
    }
    const lostE = processed === 0;
    if (lostE) lost += 1; else delivered += 1; if (processed > 1) dupes += processed - 1;
    attemptsSum += at.length; events.push({ e, at, lostE, processed });
  }
  return { events, dupes, lost, delivered, avg: attemptsSum / 14 };
}

export function WebhookRetryDemo() {
  const [policy, setPolicy] = useState('exp');
  const [fail, setFail] = useState(15);
  const [outage, setOutage] = useState(true);
  const [ack, setAck] = useState(15);
  const [dedupe, setDedupe] = useState(false);
  const [now, setNow] = useState(0);
  const d = deliver({ policy, fail, outage, ackLoss: ack, dedupe });
  useTick(() => setNow((x) => (x >= 80 ? 0 : x + 1)), 150);
  const W = 640; const X = (t) => 34 + (t / 80) * (W - 44);
  const col = { ok: '#3ddc84', fail: '#ff3b4e', noack: '#f5c542' };
  return (
    <Demo
      stage={
        <>
          <p className="pb-hintline">14 events are sent, one every 3 s. Your endpoint {outage ? <b>is down from 12 s to 32 s</b> : 'stays up'} and flakes {fail}% of the time.</p>
          <svg viewBox={`0 0 ${W} ${14 * 16 + 18}`} className="pb-chart" style={{ width: '100%' }}>
            {outage && <rect x={X(12)} y="0" width={X(32) - X(12)} height={14 * 16 + 4} fill="rgba(255,59,78,.12)" />}
            {d.events.map((ev) => (
              <g key={ev.e}>
                <text x="2" y={ev.e * 16 + 13} className="tick">evt {ev.e + 1}</text>
                <line x1={X(ev.at[0].t)} x2={X(ev.at[ev.at.length - 1].t)} y1={ev.e * 16 + 9} y2={ev.e * 16 + 9} stroke="rgba(255,255,255,.2)" />
                {ev.at.map((a, k) => <circle key={k} cx={X(a.t)} cy={ev.e * 16 + 9} r="5" fill={col[a.res]} opacity={a.t <= now ? 1 : 0.15} />)}
                {ev.lostE && <text x={X(ev.at[ev.at.length - 1].t) + 10} y={ev.e * 16 + 13} fill="#ff6b7a" className="tick">LOST</text>}
                {ev.processed > 1 && <text x={X(ev.at[ev.at.length - 1].t) + 10} y={ev.e * 16 + 13} fill="#f5c542" className="tick">processed ×{ev.processed}</text>}
              </g>
            ))}
            <line x1={X(now)} x2={X(now)} y1="0" y2={14 * 16 + 4} stroke="#4cc9f0" strokeWidth="2" />
          </svg>
          <Legend items={[{ label: '2xx — delivered', color: '#3ddc84' }, { label: 'error / timeout', color: '#ff3b4e' }, { label: 'processed but ack lost', color: '#f5c542' }]} />
        </>
      }
      controls={
        <>
          <Seg label="Sender’s retry policy" value={policy} onChange={setPolicy} options={[{ v: 'none', l: 'No retries' }, { v: 'fixed', l: '3 × every 5s' }, { v: 'exp', l: 'Exponential' }]} />
          <Slider label="Endpoint error rate" value={fail} min={0} max={60} step={5} onChange={setFail} fmt={(x) => `${x}%`} />
          <Slider label="Response lost in transit" value={ack} min={0} max={50} step={5} onChange={setAck} fmt={(x) => `${x}%`} hint="Processed, but the 200 never arrived." />
          <Check label="Endpoint outage (12–32 s)" checked={outage} onChange={setOutage} />
          <Check label="Receiver de-duplicates by event id" checked={dedupe} onChange={setDedupe} />
        </>
      }
      stats={<>
        <Stat label="Events delivered" value={`${d.delivered} / 14`} tone={d.lost ? 'bad' : 'ok'} />
        <Stat label="Lost for good" value={d.lost} tone={d.lost ? 'bad' : 'ok'} />
        <Stat label="Duplicate processing" value={d.dupes} tone={d.dupes ? 'bad' : 'ok'} sub="double shipments, double emails" />
        <Stat label="Avg attempts / event" value={d.avg.toFixed(1)} />
      </>}
      note="Delivery is at-least-once: senders retry on any non-2xx or timeout with exponential backoff (plus jitter), then give up and disable the endpoint. Retries fix lost events but create duplicates — so respond 2xx fast, queue the real work, and de-duplicate by event id."
    />
  );
}

/* =====================================================================
   58 · Eventual consistency (quorum replicas)
   ===================================================================== */
export function ConsistencyDemo() {
  const N = 3;
  const [w, setW] = useState(1);
  const [rd, setRd] = useState(1);
  const [delay, setDelay] = useState(1.5);
  const [auto, setAuto] = useState(true);
  const S = useRef({ now: 0, vers: [0, 0, 0], pend: [], latest: 0, reads: 0, stale: 0, acc: 0, r: rng(4), lastRead: null, pulse: [0, 0, 0], wr: 0 });
  const [v, setV] = useState({ vers: [0, 0, 0], reads: 0, stale: 0, last: null, pend: 0, latest: 0 });
  const P = useRef({}); P.current = { w, rd, delay, auto };
  const write = () => {
    const s = S.current; const p = P.current; s.latest += 1; const ver = s.latest;
    const order = [0, 1, 2].sort(() => s.r() - 0.5);
    order.forEach((rep, k) => { if (k < p.w) { s.vers[rep] = Math.max(s.vers[rep], ver); } else s.pend.push({ rep, ver, at: s.now + p.delay * (0.6 + s.r() * 0.8) }); });
  };
  useTick(() => {
    const s = S.current; const p = P.current; s.now += 0.1;
    s.pend = s.pend.filter((x) => { if (s.now >= x.at) { s.vers[x.rep] = Math.max(s.vers[x.rep], x.ver); return false; } return true; });
    s.wr += 0.1; if (p.auto && s.wr >= 3) { s.wr = 0; write(); }
    s.acc += 0.1;
    if (s.acc >= 0.3 && s.latest > 0) {
      s.acc = 0; const picks = [0, 1, 2].sort(() => s.r() - 0.5).slice(0, p.rd); const got = Math.max(...picks.map((i) => s.vers[i]));
      s.reads += 1; const stale = got < s.latest; if (stale) s.stale += 1; s.lastRead = { got, stale, picks };
    }
    setV({ vers: s.vers.slice(), reads: s.reads, stale: s.stale, last: s.lastRead, pend: s.pend.length, latest: s.latest });
  }, 100);
  const strong = rd + w > N;
  const pct = v.reads ? Math.round((v.stale / v.reads) * 100) : 0;
  return (
    <Demo
      stage={
        <>
          <p className="pb-hintline">Three replicas hold the same record. A write is acknowledged once <b>W={w}</b> replicas have it; the rest catch up after ~{delay.toFixed(1)}s. A read asks <b>R={rd}</b> replica(s) and takes the newest version.</p>
          <div className="x-row3">{v.vers.map((ver, i) => <div key={i} className={`x-box ${ver < v.latest ? 'warn' : 'ok'} ${v.last && v.last.picks.includes(i) ? 'x-pulse' : ''}`}><b>Replica {i + 1}</b>version {ver}{ver < v.latest ? ' (behind)' : ''}</div>)}</div>
          <KV items={[{ k: 'Latest acknowledged write', v: `v${v.latest}` }, { k: 'Updates in flight', v: v.pend }, { k: 'Last read returned', v: v.last ? `v${v.last.got}${v.last.stale ? ' ⚠ stale' : ' ✓'}` : '—', tone: v.last && v.last.stale ? 'bad' : 'ok' }]} />
          <p className={`pb-verdict ${strong ? 'ok' : 'warn'}`}>{strong ? `R + W = ${rd + w} > N = ${N}: every read overlaps the latest write’s replicas → reads are never stale.` : `R + W = ${rd + w} ≤ N = ${N}: a read can miss the replicas that have the new value → eventually consistent.`}</p>
        </>
      }
      controls={
        <>
          <Slider label="Write quorum W" value={w} min={1} max={3} onChange={setW} />
          <Slider label="Read quorum R" value={rd} min={1} max={3} onChange={setRd} />
          <Slider label="Replication delay" value={delay} min={0.3} max={5} step={0.1} onChange={setDelay} fmt={(x) => `${x.toFixed(1)} s`} />
          <Check label="Write a new version every 3 s" checked={auto} onChange={setAuto} />
          <Btn tone="primary" onClick={write}>✍ Write a new version</Btn>
        </>
      }
      stats={<>
        <Stat label="Reads" value={v.reads} />
        <Stat label="Stale reads" value={`${pct}%`} tone={pct === 0 ? 'ok' : pct < 30 ? 'warn' : 'bad'} sub={`${v.stale} of ${v.reads}`} />
      </>}
      note="“Eventual” means: if writes stop, all replicas converge — but in the meantime reads can be stale. You choose the trade-off per operation: low W and R = fast and available but possibly stale; R + W > N = consistent but slower and less available during failures."
    />
  );
}

/* =====================================================================
   59 · Distributed transactions: 2PC vs Saga
   ===================================================================== */
function dtScript(proto, fail) {
  const E = (lane, text, tone) => ({ lane, text, tone });
  const PARTS = [1, 2, 3]; const N = ['Orders', 'Payment', 'Inventory'];
  const ev = [];
  if (proto === '2pc') {
    ev.push(E(0, 'PREPARE → all participants'));
    PARTS.forEach((p) => ev.push(p === 3 && fail === 'no' ? E(p, '🔒 locks held · votes NO ✗', 'bad') : E(p, '🔒 locks held · votes YES', 'warn')));
    if (fail === 'crash') {
      ev.push(E(0, '💥 coordinator crashes before deciding', 'bad'));
      PARTS.forEach((p) => ev.push(E(p, '⏳ in doubt — cannot commit or abort, locks STILL held', 'bad')));
      ev.push(E(0, 'coordinator restarts → reads its log → COMMIT', 'ok'));
      PARTS.forEach((p) => ev.push(E(p, 'commit & release locks', 'ok')));
    } else if (fail === 'no') {
      ev.push(E(0, 'a NO vote → ABORT everyone', 'bad'));
      PARTS.forEach((p) => ev.push(E(p, 'rollback & release locks', 'ok')));
    } else {
      ev.push(E(0, 'all YES → COMMIT', 'ok'));
      PARTS.forEach((p) => ev.push(E(p, 'commit & release locks', 'ok')));
    }
  } else {
    ev.push(E(1, 'Orders: create order #7 (commits locally)', 'ok'));
    ev.push(E(2, 'Payment: charge $50 (commits locally)', 'ok'));
    if (fail === 'no') {
      ev.push(E(3, 'Inventory: out of stock ✗', 'bad'));
      ev.push(E(0, 'saga orchestrator → run compensations', 'warn'));
      ev.push(E(2, 'Payment: refund $50', 'warn'));
      ev.push(E(1, 'Orders: cancel order #7', 'warn'));
    } else {
      if (fail === 'crash') { ev.push(E(0, '💥 orchestrator crashes mid-saga', 'bad')); ev.push(E(0, 'restarts → resumes from durable saga log', 'ok')); }
      ev.push(E(3, 'Inventory: reserve 1 unit (commits locally)', 'ok'));
      ev.push(E(0, 'saga complete ✓', 'ok'));
    }
  }
  return { ev, N };
}

export function TwoPcDemo() {
  const [proto, setProto] = useState('2pc');
  const [fail, setFail] = useState('none');
  const { ev } = dtScript(proto, fail);
  const s = useSteps(ev.length, 1000);
  const blocked = proto === '2pc' && fail === 'crash';
  return (
    <Demo
      stage={
        <>
          <Script lanes={['Coordinator', 'Orders DB', 'Payment DB', 'Inventory DB']} events={ev} i={s.i} />
          <div className="x-row3">
            <div className={`x-box ${proto === '2pc' ? 'warn' : 'ok'}`}><b>Locks held across services</b>{proto === '2pc' ? 'yes — until the final decision' : 'none — each step commits locally'}</div>
            <div className={`x-box ${blocked ? 'bad' : 'ok'}`}><b>If coordinator dies</b>{proto === '2pc' ? 'participants block (in doubt)' : 'saga resumes from its log'}</div>
            <div className={`x-box ${proto === '2pc' ? 'ok' : 'warn'}`}><b>Isolation</b>{proto === '2pc' ? 'strong: nobody sees half-done work' : 'weak: others can see the intermediate state'}</div>
          </div>
        </>
      }
      controls={
        <>
          <Seg label="Protocol" value={proto} onChange={(v) => { setProto(v); s.reset(); }} options={[{ v: '2pc', l: 'Two-phase commit' }, { v: 'saga', l: 'Saga' }]} />
          <Seg label="Failure to inject" value={fail} onChange={(v) => { setFail(v); s.reset(); }} options={[{ v: 'none', l: 'None' }, { v: 'no', l: 'Inventory fails' }, { v: 'crash', l: 'Coordinator crash' }]} />
          <StepBar s={s} len={ev.length} />
        </>
      }
      stats={<>
        <Stat label="Strategy" value={proto === '2pc' ? 'atomic commit' : 'compensate'} />
        <Stat label="Latency cost" value={proto === '2pc' ? '2 round trips + locks' : '1 hop / step'} tone={proto === '2pc' ? 'warn' : 'ok'} />
      </>}
      note="Two-phase commit gives true all-or-nothing across databases: vote (prepare), then decide (commit). The price is locks held across the network and a blocking failure mode if the coordinator vanishes. Sagas drop atomicity for availability: commit each step locally and undo with compensating actions if a later step fails."
    />
  );
}
