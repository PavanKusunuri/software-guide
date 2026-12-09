import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Diagram from './Diagram.jsx';
import Rack from './Rack.jsx';
import Controls from './Controls.jsx';
import Metrics from './Metrics.jsx';
import Trace from './Trace.jsx';
import {
  DEFAULT_CONFIG, MISSIONS, SCENARIOS, TIERS, MODEL, used, blockKeys, freshState, evaluate, step, toggleBlock, toggleRegion,
  celebrityPost, celebFollowers, rightSize, autoscaleStep, diagnose, audit, missionMet, fmt,
} from './sim.js';
import { TRACES } from './data.js';

const HIST = 60;
const clock = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
const VERDICT = { ok: ['good', 'No impact'], brief: ['warn', 'Brief errors'], degraded: ['warn', 'Degraded'], outage: ['bad', 'Outage'] };

// The live simulator. It owns the 700 ms tick, so the chapters below do not re-render with it.
export default function Playground({ request }) {
  const [world, setWorld] = useState(() => ({ cfg: DEFAULT_CONFIG, st: freshState() }));
  const [autoscale, setAutoscale] = useState(false);
  const [autoheal, setAutoheal] = useState(false);
  const [paused, setPaused] = useState(false);
  const [jit, setJit] = useState(1);
  const [history, setHistory] = useState({ latency: [], fail: [] });
  const [log, setLog] = useState([{ id: 0, t: 0, text: 'A healthy 2011-style system. Click any small square to take it down.' }]);
  const [toast, setToast] = useState(null);
  const [selected, setSelected] = useState('db');
  const [activeMission, setActiveMission] = useState(null);
  const [done, setDone] = useState([]);
  const [celebrate, setCelebrate] = useState(null);
  const [traceKey, setTraceKey] = useState(null);
  const [traceStep, setTraceStep] = useState(0);

  const { cfg, st } = world;
  const sim = useMemo(() => evaluate(cfg, st, jit), [cfg, st, jit]);
  const healthy = useMemo(() => evaluate(cfg, freshState(), jit), [cfg, jit]);
  const broken = st.regionDown || st.dnsDown || Object.keys(st.down).length > 0 || st.fanBacklog > 0 || st.warm < 0.99;
  const diagnosis = useMemo(() => diagnose(cfg, st, sim), [cfg, st, sim]);
  const risks = useMemo(() => audit(cfg), [cfg]);

  const time = useRef(0);
  const logId = useRef(1);
  const worldRef = useRef(world);
  const flags = useRef({});
  const missionRef = useRef({ streak: 0 });
  const prev = useRef({ status: 'smooth', fan: 0, failover: false });
  worldRef.current = world;
  flags.current = { autoscale, autoheal, paused, activeMission };

  const note = useCallback((text) => {
    const entry = { id: logId.current++, t: time.current, text };
    setLog((l) => [entry, ...l].slice(0, 7));
  }, []);
  const say = useCallback((msg) => setToast({ msg, t: Date.now() }), []);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 4600);
    return () => clearTimeout(id);
  }, [toast]);

  useEffect(() => {
    const id = setInterval(() => {
      const f = flags.current;
      if (f.paused) return;
      const now = Date.now();
      const jitter = 1 + 0.025 * Math.sin(now / 1700) + 0.012 * Math.sin(now / 430);
      setJit(jitter);
      time.current += MODEL.tickS;

      let { cfg: c, st: s } = worldRef.current;
      s = step(c, s, { autoheal: f.autoheal });
      if (f.autoscale) c = autoscaleStep(c);
      const next = { cfg: c, st: s };
      worldRef.current = next;
      setWorld(next);

      const m = evaluate(c, s, jitter);
      setHistory((h) => ({
        latency: [...h.latency.slice(-(HIST - 1)), Math.min(1000, m.latency)],
        fail: [...h.fail.slice(-(HIST - 1)), (1 - m.success) * 100],
      }));

      const was = prev.current;
      const failover = Object.keys(s.promote).length > 0;
      if (was.failover && !failover) note('👑 A replica was promoted. Writes on that shard work again.');
      if (was.fan > 0 && s.fanBacklog === 0) note('📭 Fan-out backlog fully drained.');
      if (was.status !== m.status) note(m.status === 'smooth' ? '✅ Users see a healthy app again.' : m.status === 'slow' ? '⏳ Users notice: degraded.' : '⚠️ Users are now hitting errors.');
      prev.current = { status: m.status, fan: s.fanBacklog, failover };

      const mi = MISSIONS.find((x) => x.id === f.activeMission);
      if (mi) {
        missionRef.current.streak = missionMet(mi, c, s, evaluate(c, s)) ? missionRef.current.streak + 1 : 0;
        if (missionRef.current.streak >= 5) {
          missionRef.current.streak = 0;
          setDone((d) => (d.includes(mi.id) ? d : [...d, mi.id]));
          setCelebrate(mi);
          setActiveMission(null);
        }
      }
    }, 700);
    return () => clearInterval(id);
  }, [note]);

  // every learner action goes through here so the clock sees it at once
  const change = useCallback((fn) => {
    const next = fn(worldRef.current);
    worldRef.current = next;
    setWorld(next);
  }, []);
  const setCfg = useCallback((update) => change((w) => ({ ...w, cfg: typeof update === 'function' ? update(w.cfg) : update })), [change]);
  const setSt = (fn) => change((w) => ({ ...w, st: fn(w.cfg, w.st) }));

  const describe = (key, c) => {
    const [tier, a, b] = key.split(':');
    if (tier === 'db') return `a database ${Number(b) === (worldRef.current.st.primary[a] ?? 0) ? 'primary' : 'replica'} in shard group ${Number(a) + 1}`;
    const each = c.n[tier] / Math.min(c.n[tier], TIERS[tier].max);
    return each > 1.001 ? `${fmt(each)} ${TIERS[tier].one}s` : `${TIERS[tier].one} ${Number(a) + 1}`;
  };

  const toggle = (key) => {
    const { cfg: c, st: s } = worldRef.current;
    note(s.down[key] ? `♻️ Restored ${describe(key, c)}.` : `⛔ Took down ${describe(key, c)}.`);
    setSt((c2, s2) => toggleBlock(c2, s2, key));
    setSelected(key.split(':')[0]);
  };

  const setTier = (tier, takeDown) => {
    note(takeDown ? `⛔ Took down all of ${TIERS[tier].name}.` : `♻️ Restored ${TIERS[tier].name}.`);
    setSt((c, s) => blockKeys(tier, c).reduce((acc, k) => (!!acc.down[k] === takeDown ? acc : toggleBlock(c, acc, k)), s));
  };

  const restoreAll = (s) => ({ ...s, down: {}, heal: {}, regionDown: false, regionFail: 0, dnsDown: false });

  const applyPreset = (nextCfg, nextSt = freshState()) => {
    change(() => ({ cfg: nextCfg, st: nextSt }));
    setHistory({ latency: [], fail: [] });
    prev.current = { status: evaluate(nextCfg, nextSt).status, fan: nextSt.fanBacklog, failover: false };
  };

  const actions = {
    preset: (p) => { applyPreset(p.cfg); setActiveMission(null); note(`${p.label}: ${p.note}`); },
    rightSize: () => { setCfg((c) => ({ ...c, n: rightSize(c) })); note(`⚖️ Fleet sized for ${fmt(worldRef.current.cfg.dau)} daily users (about 55% busy, at least two of each).`); },
    chaos: () => {
      const { cfg: c, st: s } = worldRef.current;
      const pool = Object.keys(TIERS).filter((t) => used(t, c)).flatMap((t) => blockKeys(t, c)).filter((k) => !s.down[k]);
      if (!pool.length) { say('🐒 Nothing left to kill.'); return; }
      const key = pool[Math.floor(Math.random() * pool.length)];
      toggle(key);
      say(`🐒 Chaos: ${describe(key, c)} just died. Watch what users feel.`);
    },
    celebrity: () => {
      const c = worldRef.current.cfg;
      setSt(celebrityPost);
      note(`⭐ An account with ${fmt(celebFollowers(c))} followers posted${c.fanout === 'push' ? ': every feed must be written.' : c.fanout === 'hybrid' ? ': stored once, pulled when followers look.' : '.'}`);
      setSelected('fan');
    },
    region: () => { note(worldRef.current.st.regionDown ? '🌕 Region restored.' : '🌑 A region went dark.'); setSt(toggleRegion); },
    dns: () => { note(worldRef.current.st.dnsDown ? '📶 DNS answers again.' : '📵 DNS stopped answering.'); setSt((c, s) => ({ ...s, dnsDown: !s.dnsDown })); },
    setRegions: (regions) => change((w) => ({ cfg: { ...w.cfg, regions }, st: { ...w.st, regionDown: false, regionFail: 0 } })),
    restore: () => { setSt((c, s) => restoreAll(s)); note('♻️ Everything restored.'); },
    reset: () => { applyPreset(DEFAULT_CONFIG); setAutoscale(false); setAutoheal(false); setActiveMission(null); setLog([{ id: logId.current++, t: time.current, text: '↺ Back to the starting system.' }]); },
  };

  const applyFix = (fix) => {
    change(({ cfg: c, st: s }) => {
      let nextCfg = { ...c, ...(fix.patch || {}) };
      if (fix.tiers) {
        const target = rightSize(nextCfg);
        nextCfg = { ...nextCfg, n: { ...nextCfg.n, ...Object.fromEntries(fix.tiers.map((t) => [t, target[t]])) } };
      }
      let nextSt = s;
      if (fix.action === 'restore') nextSt = restoreAll(s);
      if (fix.action === 'dns') nextSt = { ...s, dnsDown: false };
      if (fix.action === 'region') nextSt = toggleRegion(c, s);
      if (fix.action === 'drain') nextSt = { ...s, fanBacklog: 0 };
      return { cfg: nextCfg, st: nextSt };
    });
    note(`🔧 Fix applied: ${fix.label}.`);
  };

  const startMission = (mi) => {
    applyPreset(mi.start);
    setAutoscale(false);
    setAutoheal(false);
    setActiveMission(mi.id);
    missionRef.current.streak = 0;
    note(`🎯 Mission “${mi.title}”: ${mi.text}`);
    document.getElementById('ig-stage')?.scrollIntoView({ behavior: 'smooth' });
  };

  // chapters further down the page can load a scenario into the simulator
  useEffect(() => {
    if (!request) return;
    const sc = SCENARIOS[request.id];
    const s = sc.act ? sc.act(sc.cfg, freshState()) : freshState();
    applyPreset(sc.cfg, s);
    setSelected(sc.select);
    setActiveMission(null);
    setTraceKey(null);
    setAutoheal(false);
    setAutoscale(false);
    setPaused(false);
    note(`🧪 ${sc.msg}`);
    say(sc.msg);
    document.getElementById('ig-stage')?.scrollIntoView({ behavior: 'smooth' });
  }, [request]);

  const stepData = traceKey ? TRACES[traceKey].steps[traceStep] : null;

  return (
    <section id="ig-playground" className="section playground">
      <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
        <span className="eyebrow">🎮 Run it yourself</span>
        <h2>Run Instagram yourself, then break it</h2>
        <p>Change the number of users. <b>Click any small square to take that server down</b>, click it again to bring it back, and watch what people using the app feel.</p>
      </motion.div>

      <div className="missions ig-missions">
        {MISSIONS.map((m) => (
          <button key={m.id} className={`mission ${activeMission === m.id ? 'active' : ''} ${done.includes(m.id) ? 'done' : ''}`} onClick={() => startMission(m)}>
            <span className="m-check">{done.includes(m.id) ? '✓' : activeMission === m.id ? '●' : '○'}</span>
            <span><b>{m.title}</b><small>{m.text}</small></span>
          </button>
        ))}
      </div>

      <div className="stage" id="ig-stage">
        <div className="ig-main">
          <div className="panel diagram-wrap">
            <Diagram cfg={cfg} st={st} sim={sim} selected={selected} onSelect={setSelected} onToggle={toggle}
              trace={stepData ? { nodes: stepData.nodes, edges: stepData.edges } : null} />
            <p className="ig-swipe">↔ Swipe the diagram, or use the large buttons below.</p>
            <Rack cfg={cfg} st={st} selected={selected} onSelect={setSelected} onToggle={toggle} onTier={setTier} />
          </div>

          <Metrics cfg={cfg} sim={sim} healthy={broken ? healthy : null} history={history} diagnosis={diagnosis} onFix={applyFix} />

          <div className="ig-two">
            <div className="panel">
              <div className="trace-head">
                <h3>📜 Incident log</h3>
                <span className="trace-sub">simulated time {clock(time.current)}</span>
                <button className="btn small ig-pause" aria-pressed={paused} onClick={() => setPaused((p) => !p)}>{paused ? '▶ Resume' : '⏸ Pause'}</button>
              </div>
              <ol className="ig-log" aria-live="polite">
                {log.map((e) => <li key={e.id}><time>{clock(e.t)}</time>{e.text}</li>)}
              </ol>
            </div>
            <div className="panel">
              <div className="trace-head">
                <h3>💥 Blast radius</h3>
                <span className="trace-sub">if one more thing failed on this design</span>
              </div>
              <ul className="ig-risks">
                {risks.map((r) => (
                  <li key={r.tier}>
                    <span>{r.name}{r.note && <small>{r.note}</small>}</span>
                    <span className={`ig-pill ${VERDICT[r.verdict][0]}`}>{VERDICT[r.verdict][1]}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <Trace active={traceKey} setActive={setTraceKey} step={traceStep} setStep={setTraceStep} />
        </div>
        <div className="side">
          <Controls cfg={cfg} st={st} monthly={sim.monthly} setCfg={setCfg} autoscale={autoscale} setAutoscale={setAutoscale}
            autoheal={autoheal} setAutoheal={setAutoheal} actions={actions} />
        </div>
      </div>

      <AnimatePresence>
        {toast && (
          <motion.div key={toast.t} className="toast" role="status" initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 40 }}>
            {toast.msg}
          </motion.div>
        )}
        {celebrate && (
          <motion.div className="celebrate" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setCelebrate(null)}>
            {Array.from({ length: 28 }, (_, i) => (
              <motion.i key={i} style={{ left: `${(i * 37) % 100}%`, background: ['#e1306c', '#f5c542', '#4cc9f0', '#2ecc71', '#b57bff'][i % 5] }}
                initial={{ y: -20, opacity: 1 }} animate={{ y: '100vh', rotate: 360 * ((i % 3) + 1), opacity: 0.9 }} transition={{ duration: 2.2 + (i % 5) * 0.3, ease: 'easeIn' }} />
            ))}
            <motion.div className="celebrate-card" initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: 'spring' }}>
              <div className="trophy">🏆</div>
              <h3>Mission complete: {celebrate.title}</h3>
              <p>{celebrate.text}</p>
              <button className="btn primary">Keep playing</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
