import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Demo, Slider, Seg, Btn, Stat, Meter, Log, LineChart, Legend, useTick, clamp, sum, fmtN, money, rng } from '../ui.jsx';

/* =====================================================================
   01 · Vertical vs Horizontal
   ===================================================================== */
const TIERS = [
  { name: 'Small', cap: 500, cost: 70, spec: '2 vCPU · 4 GB' },
  { name: 'Medium', cap: 1000, cost: 150, spec: '4 vCPU · 16 GB' },
  { name: 'Large', cap: 2000, cost: 420, spec: '16 vCPU · 64 GB' },
  { name: 'XL', cap: 3500, cost: 1300, spec: '48 vCPU · 192 GB' },
  { name: 'Max', cap: 5000, cost: 3600, spec: '96 vCPU · 768 GB' },
];

function Side({ load, title, sub, cap, cost, dead, children, onKill, onHeal, extra }) {
  const served = Math.min(load, cap);
  const dropped = load - served;
  return (
    <div className={`pb-card ${cap === 0 ? 'danger' : ''}`}>
      <div className="pb-card-head"><b>{title}</b><small>{sub}</small></div>
      <div className="pb-fleet">{children}</div>
      <Meter value={load} max={Math.max(cap, 1)} label="Load vs capacity" right={`${fmtN(load)} / ${fmtN(cap)} rps`} />
      <div className="pb-kv">
        <span>Served</span><b className="ok">{fmtN(served)} rps</b>
        <span>Dropped</span><b className={dropped ? 'bad' : ''}>{fmtN(dropped)} rps</b>
        <span>Monthly cost</span><b>{money(cost)}</b>
      </div>
      {extra}
      <div className="pb-row">
        {dead ? <Btn small onClick={onHeal}>🔧 Replace server</Btn> : <Btn small tone="danger" onClick={onKill}>💥 Kill a server</Btn>}
      </div>
    </div>
  );
}

export function VerticalHorizontal() {
  const [load, setLoad] = useState(1800);
  const [tier, setTier] = useState(1);
  const [n, setN] = useState(2);
  const [deadV, setDeadV] = useState(false);
  const [deadH, setDeadH] = useState(false);
  const [resizing, setResizing] = useState(false);
  const resizeTimer = useRef(0);
  useEffect(() => () => clearTimeout(resizeTimer.current), []);

  const T = TIERS[tier];
  // A resize reboots the only machine, so it serves nothing until it is back.
  const capV = deadV || resizing ? 0 : T.cap;
  const aliveH = deadH ? n - 1 : n;
  const capH = aliveH * 500;
  const costV = T.cost;
  const costH = n * 70 + (n > 1 ? 25 : 0);
  const per1k = (cost, cap) => (cap ? money((cost / cap) * 1000) : '—');

  const changeTier = (i) => {
    if (i === tier) return;
    setTier(i);
    setDeadV(false);
    setResizing(true);
    clearTimeout(resizeTimer.current);
    resizeTimer.current = setTimeout(() => setResizing(false), 1400);
  };

  return (
    <Demo
      stage={
        <>
          <Slider label="Traffic" value={load} min={100} max={12000} step={100} onChange={setLoad} fmt={(v) => `${fmtN(v)} requests/sec`} hint="Drag up and watch which approach runs out of road first." />
          <div className="pb-two">
            <Side load={load} title="⬆️ Vertical" sub="one bigger machine" cap={capV} cost={costV} dead={deadV} onKill={() => setDeadV(true)} onHeal={() => setDeadV(false)}
              extra={
                <>
                  <div className="pb-chips">
                    {TIERS.map((t, i) => <button key={t.name} className={i === tier ? 'on' : ''} onClick={() => changeTier(i)}>{t.name}</button>)}
                  </div>
                  <small className="pb-dim">{T.spec} · {fmtN(T.cap)} rps · {tier === TIERS.length - 1 ? 'biggest size in this model: you have hit the ceiling' : 'resize = reboot = downtime'}</small>
                  {resizing && <div className="pb-flag warn">⏳ Rebooting to resize… traffic is dropped</div>}
                </>
              }>
              <motion.div className={`pb-bigbox ${deadV ? 'dead' : ''}`} animate={{ scale: 0.7 + tier * 0.15 }} transition={{ type: 'spring' }}>
                {deadV ? '☠️' : '🖥️'}
              </motion.div>
            </Side>
            <Side load={load} title="↔️ Horizontal" sub="many small machines + load balancer" cap={capH} cost={costH} dead={deadH} onKill={() => setDeadH(true)} onHeal={() => setDeadH(false)}
              extra={
                <>
                  <div className="pb-stepper">
                    <button onClick={() => setN(Math.max(1, n - 1))} aria-label="remove server">−</button>
                    <b>{n} servers</b>
                    <button onClick={() => setN(Math.min(24, n + 1))} aria-label="add server">+</button>
                  </div>
                  <small className="pb-dim">Each: 500 rps · $70/mo. {n === 1 ? 'With one server you have a single point of failure.' : `Losing one still leaves ${fmtN((n - 1) * 500)} rps.`}</small>
                </>
              }>
              <div className="pb-minis">
                <AnimatePresence>
                  {Array.from({ length: n }, (_, i) => (
                    <motion.span key={i} className={`pb-mini ${deadH && i === n - 1 ? 'dead' : ''}`} initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}>{deadH && i === n - 1 ? '☠️' : '🖥️'}</motion.span>
                  ))}
                </AnimatePresence>
              </div>
            </Side>
          </div>
        </>
      }
      stats={
        <>
          <Stat label="Cost per 1K rps of capacity" value={`V ${per1k(costV, capV)}`} sub={`H ${per1k(costH, capH)}`} />
          <Stat label="Biggest load possible" value="V 5K rps" sub="H no one-machine limit; a shared database usually hits first" />
          <Stat label="Survives losing a server?" value={n > 1 ? 'Horizontal ✓' : 'Neither ✗'} sub={n > 1 ? 'Vertical ✗ — it is one box' : 'add a second server to fix that'} tone={n > 1 ? 'ok' : 'bad'} />
        </>
      }
      note="Illustrative numbers, not a benchmark. Cloud prices usually rise in line with vCPUs within one instance family; what often does not is throughput, because locks and memory bandwidth inside one machine are shared. The very largest machines can also carry a premium. Horizontal capacity assumes a stateless app and a database that keeps up."
    />
  );
}

/* =====================================================================
   02 · Load balancer
   ===================================================================== */
const ALGOS = [
  { v: 'rr', l: 'Round robin', t: 'Takes turns: 1,2,3,4,1,2…' },
  { v: 'random', l: 'Random' },
  { v: 'least', l: 'Least connections', t: 'Picks the server with the fewest active requests' },
  { v: 'hash', l: 'IP hash (sticky)', t: 'Same client always lands on the same server' },
];
const hashC = (c) => (Math.imul(c + 1, 2654435761) >>> 0) % 4;

export function LoadBalancerDemo() {
  const [algo, setAlgo] = useState('rr');
  const [rate, setRate] = useState(30);
  const [slow, setSlow] = useState(false);
  const [view, setView] = useState({ servers: [[], [], [], []], served: [0, 0, 0, 0], avg: 0, last: null });
  const sim = useRef({ servers: [[], [], [], []], served: [0, 0, 0, 0], lat: [], rr: 0, acc: 0, last: null, tick: 0 });

  const reset = () => { sim.current = { servers: [[], [], [], []], served: [0, 0, 0, 0], lat: [], rr: 0, acc: 0, last: null, tick: 0 }; setView({ servers: [[], [], [], []], served: [0, 0, 0, 0], avg: 0, last: null }); };

  useTick(() => {
    const s = sim.current;
    s.tick += 1;
    // 1. process
    s.servers.forEach((jobs, i) => {
      const speed = (slow && i === 2 ? 0.35 : 1) * Math.min(1, 4 / Math.max(jobs.length, 1));
      jobs.forEach((j) => { j.rem -= 100 * speed; });
      const done = jobs.filter((j) => j.rem <= 0);
      done.forEach((j) => { s.served[i] += 1; s.lat.push((s.tick - j.born) * 100); });
      s.servers[i] = jobs.filter((j) => j.rem > 0);
    });
    if (s.lat.length > 200) s.lat = s.lat.slice(-200);
    // 2. arrivals
    s.acc += rate / 10;
    while (s.acc >= 1) {
      s.acc -= 1;
      const heavy = Math.random() < 0.15;
      const client = Math.random() < 0.5 ? 0 : 1 + Math.floor(Math.random() * 5);
      let t;
      if (algo === 'rr') t = s.rr++ % 4;
      else if (algo === 'random') t = Math.floor(Math.random() * 4);
      else if (algo === 'hash') t = hashC(client);
      else t = s.servers.reduce((b, j, i, a) => (j.length < a[b].length ? i : b), 0);
      s.servers[t].push({ rem: heavy ? 2500 : 300, heavy, born: s.tick });
      s.last = t;
    }
    setView({ servers: s.servers.map((j) => j.slice()), served: s.served.slice(), avg: s.lat.length ? sum(s.lat) / s.lat.length : 0, last: s.last });
  }, 100);

  const loads = view.servers.map((j) => j.length);
  const max = Math.max(...loads);
  return (
    <Demo
      stage={
        <>
          <div className="pb-lb"><div className="pb-lbnode">🚦 Load balancer<small>{ALGOS.find((a) => a.v === algo).l}{view.last != null ? ` → last sent to S${view.last + 1}` : ''}</small></div></div>
          <div className="pb-servers">
            {view.servers.map((jobs, i) => (
              <div key={i} className={`pb-server ${slow && i === 2 ? 'slow' : ''} ${jobs.length > 14 ? 'hot' : ''}`}>
                <b>S{i + 1} {slow && i === 2 && <em>🐢 degraded</em>}</b>
                <div className="pb-jobs">
                  {jobs.slice(0, 40).map((j, k) => <i key={k} className={j.heavy ? 'heavy' : ''} />)}
                </div>
                <Meter value={jobs.length} max={16} right={`${jobs.length} active`} />
                <small>{view.served[i]} done</small>
              </div>
            ))}
          </div>
          <p className="pb-legend-line"><i className="lt" /> light request (300 ms) &nbsp; <i className="hv" /> heavy request (2.5 s). A server shares its CPU: more concurrent work = everything on it gets slower.</p>
        </>
      }
      controls={
        <>
          <Seg label="Algorithm" value={algo} onChange={(v) => { setAlgo(v); reset(); }} options={ALGOS} />
          <Slider label="Traffic" value={rate} min={5} max={70} onChange={setRate} fmt={(v) => `${v} req/s`} />
          <label className="pb-check"><input type="checkbox" checked={slow} onChange={(e) => setSlow(e.target.checked)} /><span className="pb-box" /><span>Make S3 slow (bad disk, noisy neighbour)<small>Real fleets are never perfectly uniform.</small></span></label>
          <Btn small onClick={reset}>↺ Reset counters</Btn>
        </>
      }
      stats={
        <>
          <Stat label="Avg latency" value={`${Math.round(view.avg)} ms`} tone={view.avg > 1500 ? 'bad' : view.avg > 700 ? 'warn' : 'ok'} />
          <Stat label="Busiest server" value={`${max} active`} sub={`vs ${Math.min(...loads)} on the idlest`} tone={max > 14 ? 'bad' : max > 8 ? 'warn' : 'ok'} />
          <Stat label="Imbalance" value={max - Math.min(...loads) > 8 ? 'High' : max - Math.min(...loads) > 3 ? 'Some' : 'Even'} tone={max - Math.min(...loads) > 8 ? 'bad' : 'ok'} />
        </>
      }
      note="Round robin is blind to how heavy each request is. Least-connections reacts to real load. IP-hash keeps users on one server (useful for caches) but one noisy client can pile onto a single machine."
    />
  );
}

/* =====================================================================
   03 · Multiple servers → stateless
   ===================================================================== */
const MODES = [
  { v: 'local', l: 'Sessions in server memory' },
  { v: 'sticky', l: 'Sticky sessions' },
  { v: 'shared', l: 'Shared store (Redis)' },
];

export function StatelessDemo() {
  const [mode, setMode] = useState('local');
  const [servers, setServers] = useState([{ alive: true, sess: null }, { alive: true, sess: null }, { alive: true, sess: null }]);
  const [shared, setShared] = useState(null);
  const [logs, setLogs] = useState([]);
  const [flash, setFlash] = useState(null);
  const [me, setMe] = useState({ logged: false, pin: null });
  const rr = useRef(0);
  const id = useRef(0);

  const log = (text, tone) => setLogs((l) => [{ id: id.current++, text, tone }, ...l].slice(0, 7));

  const route = (alive) => {
    const up = alive.map((a, i) => (a.alive ? i : -1)).filter((i) => i >= 0);
    if (!up.length) return null;
    if (mode === 'sticky' && me.pin != null && alive[me.pin].alive) return me.pin;
    const t = up.find((i) => i >= rr.current % 3) ?? up[0];
    rr.current = t + 1;
    return t;
  };

  const send = (kind) => {
    const alive = servers.map((s) => ({ ...s }));
    const t = route(alive);
    if (t == null) return log('503 — every server is down', 'bad');
    setFlash(t); setTimeout(() => setFlash(null), 500);
    const has = mode === 'shared' ? shared : alive[t].sess;
    if (kind === 'login') {
      const sess = { user: 'ana', cart: [] };
      if (mode === 'shared') setShared(sess); else { alive[t].sess = sess; setServers(alive); }
      setMe({ logged: true, pin: t });
      log(`S${t + 1}: logged in ✓ — session created ${mode === 'shared' ? 'in Redis' : `in S${t + 1}'s memory`}`, 'ok');
    } else if (!has) {
      log(`S${t + 1}: 401 — "who are you?" S${t + 1} has no session for you. User is logged out! 😡`, 'bad');
      setMe((m) => ({ ...m, logged: false }));
    } else if (kind === 'add') {
      const upd = { ...has, cart: [...has.cart, '📚'] };
      if (mode === 'shared') setShared(upd); else { alive[t].sess = upd; setServers(alive); }
      log(`S${t + 1}: item added ✓ (cart now ${upd.cart.length})`, 'ok');
    } else {
      log(`S${t + 1}: cart has ${has.cart.length} item(s) ✓`, 'ok');
    }
  };

  const killHolder = () => {
    const holder = mode === 'shared' ? 0 : servers.findIndex((s) => s.sess);
    const i = holder < 0 ? 0 : holder;
    setServers((ss) => ss.map((s, k) => (k === i ? { alive: false, sess: null } : s)));
    log(`💥 S${i + 1} crashed${mode === 'shared' ? ' — nothing important lived there' : ' — and took the user’s session with it'}`, 'warn');
  };
  const reset = () => { setServers([{ alive: true, sess: null }, { alive: true, sess: null }, { alive: true, sess: null }]); setShared(null); setLogs([]); setMe({ logged: false, pin: null }); rr.current = 0; };

  return (
    <Demo
      stage={
        <>
          <div className="pb-lb"><div className="pb-lbnode">🚦 Load balancer<small>{mode === 'sticky' ? 'pins you to one server (cookie)' : 'round robin'}</small></div></div>
          <div className="pb-servers three">
            {servers.map((s, i) => (
              <div key={i} className={`pb-server ${!s.alive ? 'dead' : ''} ${flash === i ? 'flash' : ''}`}>
                <b>{s.alive ? '🖥️' : '☠️'} Server {i + 1}</b>
                <div className="pb-mem">
                  <small>memory</small>
                  {s.sess ? <code>session: ana · cart {s.sess.cart.length}</code> : <code className="dim">empty</code>}
                </div>
              </div>
            ))}
          </div>
          <div className={`pb-redis ${mode === 'shared' ? 'on' : ''}`}>
            <b>🔴 Shared session store (Redis)</b>
            {mode === 'shared' ? (shared ? <code>session: ana · cart {shared.cart.length}</code> : <code className="dim">empty</code>) : <code className="dim">not used in this mode</code>}
          </div>
          <Log items={logs} />
        </>
      }
      controls={
        <>
          <Seg label="Where does session state live?" value={mode} onChange={(v) => { setMode(v); reset(); }} options={MODES} />
          <div className="pb-ctl"><div className="pb-ctl-head"><span>You are the user</span></div>
            <div className="pb-col">
              <Btn onClick={() => send('login')}>🔑 Log in</Btn>
              <Btn onClick={() => send('add')}>🛒 Add to cart</Btn>
              <Btn onClick={() => send('view')}>👀 View cart</Btn>
              <Btn tone="danger" onClick={killHolder}>💥 Crash the server holding my session</Btn>
              <Btn small onClick={reset}>↺ Reset</Btn>
            </div>
          </div>
        </>
      }
      stats={<>
        <Stat label="Logged in?" value={me.logged ? 'Yes ✓' : 'No'} tone={me.logged ? 'ok' : 'warn'} />
        <Stat label="Servers alive" value={`${servers.filter((s) => s.alive).length} / 3`} />
        <Stat label="Can add servers freely?" value={mode === 'shared' ? 'Yes' : 'Not safely'} tone={mode === 'shared' ? 'ok' : 'bad'} />
      </>}
      note="Try it: log in, then click 'Add to cart' a few times in the first mode. The load balancer moves you between servers and each one has forgotten you. Switch to Shared store and the problem vanishes."
    />
  );
}

/* =====================================================================
   04 · Auto scaling
   ===================================================================== */
const N_T = 120;
const CAP = 100;
const gauss = (t, c, w) => Math.exp(-(((t - c) / w) ** 2));
function makeTraffic(kind) {
  const r = rng(7);
  return Array.from({ length: N_T }, (_, t) => {
    if (kind === 'wave') return 250 + 700 * gauss(t, 35, 12) + 1000 * gauss(t, 85, 14) + (r() - 0.5) * 40;
    if (kind === 'spike') return 300 + (t >= 40 ? 1500 * Math.exp(-(t - 40) / 28) : 0) + (r() - 0.5) * 30;
    return 800 + 300 * Math.sin(t / 6) + (r() - 0.5) * 160;
  });
}
function runScaling(traffic, { target, boot, min, max }) {
  let running = min;
  let pending = [];
  let cool = 0;
  const cap = []; const inst = []; let cost = 0;
  traffic.forEach((tr) => {
    pending = pending.map((p) => p - 1);
    running += pending.filter((p) => p <= 0).length;
    pending = pending.filter((p) => p > 0);
    const want = clamp(Math.ceil(tr / (CAP * target)), min, max);
    const have = running + pending.length;
    if (want > have) for (let i = 0; i < want - have; i++) pending.push(boot);
    else if (want < running && cool <= 0) { running -= Math.max(1, Math.floor((running - want) * 0.3)); cool = 3; }
    cool -= 1;
    cap.push(running * CAP); inst.push(running);
    cost += running + pending.length;
  });
  return { cap, inst, cost };
}

export function AutoScalingDemo() {
  const [pattern, setPattern] = useState('spike');
  const [target, setTarget] = useState(0.6);
  const [boot, setBoot] = useState(4);
  const [max, setMax] = useState(24);
  const [fixed, setFixed] = useState(8);
  const [t, setT] = useState(N_T);
  const [playing, setPlaying] = useState(false);

  const traffic = useMemo(() => makeTraffic(pattern), [pattern]);
  const auto = useMemo(() => runScaling(traffic, { target, boot, min: 2, max }), [traffic, target, boot, max]);
  const fixedCap = fixed * CAP;

  useTick(() => setT((x) => { if (x >= N_T) { setPlaying(false); return N_T; } return x + 1; }), 120, playing);
  const play = () => { setT(1); setPlaying(true); };

  const upto = (a) => a.slice(0, t);
  const dropped = (capArr) => sum(upto(traffic).map((x, i) => Math.max(0, x - (typeof capArr === 'number' ? capArr : capArr[i]))));
  const total = sum(upto(traffic));
  const dA = dropped(auto.cap);
  const dF = dropped(fixedCap);
  const costA = sum(auto.inst.slice(0, t)) * 0.05;
  const costF = fixed * t * 0.05;

  return (
    <Demo
      stage={
        <>
          <Seg label="Traffic pattern" value={pattern} onChange={(v) => { setPattern(v); }} options={[{ v: 'wave', l: '📈 Daily waves' }, { v: 'spike', l: '⚡ Flash sale spike' }, { v: 'noisy', l: '〰️ Noisy plateau' }]} />
          <Legend items={[{ label: 'Traffic (rps)', color: '#4cc9f0' }, { label: 'Auto-scaled capacity', color: '#2ecc71' }, { label: `Fixed fleet (${fixed} servers)`, color: '#f5c542' }]} />
          <LineChart xMax={N_T} yMax={2000} series={[
            { label: 'traffic', data: upto(traffic), color: '#4cc9f0', area: true },
            { label: 'auto', data: upto(auto.cap), color: '#2ecc71', width: 2.5 },
          ]} hlines={[{ y: fixedCap, color: '#f5c542', label: 'fixed fleet' }]} xLabel="time →" />
          <div className="pb-ctl-head"><span>Servers running (auto-scaled)</span><b>{auto.inst[Math.max(0, t - 1)]}</b></div>
          <LineChart h={70} xMax={N_T} yMax={Math.max(24, max)} yFmt={(v) => Math.round(v)} series={[{ label: 'inst', data: upto(auto.inst), color: '#2ecc71', area: true }]} />
          <div className="pb-row"><Btn tone="primary" onClick={play} disabled={playing}>{playing ? 'Running…' : '▶ Replay the day'}</Btn><Btn small onClick={() => { setPlaying(false); setT(N_T); }}>Show full timeline</Btn></div>
        </>
      }
      controls={
        <>
          <Slider label="Target utilisation" value={target} min={0.3} max={0.9} step={0.05} onChange={setTarget} fmt={(v) => `${Math.round(v * 100)}% CPU`} hint="Lower = more headroom for surprises, higher = cheaper." />
          <Slider label="Boot time of a new server" value={boot} min={1} max={12} onChange={setBoot} fmt={(v) => `${v} ticks`} hint="VM boot + app start + warm-up. Containers are faster." />
          <Slider label="Max servers (safety cap)" value={max} min={4} max={30} onChange={setMax} />
          <Slider label="Fixed fleet for comparison" value={fixed} min={2} max={24} onChange={setFixed} fmt={(v) => `${v} servers`} />
        </>
      }
      stats={
        <>
          <Stat label="Dropped — auto" value={`${total ? ((dA / total) * 100).toFixed(1) : 0}%`} tone={dA / (total || 1) > 0.02 ? 'bad' : 'ok'} sub="requests with no capacity" />
          <Stat label="Dropped — fixed" value={`${total ? ((dF / total) * 100).toFixed(1) : 0}%`} tone={dF / (total || 1) > 0.02 ? 'bad' : 'ok'} />
          <Stat label="Cost — auto vs fixed" value={`${money(costA * 10)} vs ${money(costF * 10)}`} sub="pay only for what runs" />
        </>
      }
      note="Try the Flash sale spike with a long boot time: autoscaling is reactive, so a sudden jump still drops requests while new servers boot. Fixes: lower the target (more headroom), scale on a faster signal, or pre-warm before a known event."
    />
  );
}
