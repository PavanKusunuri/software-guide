import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Diagram from './Diagram.jsx';
import Controls, { QuickViewers } from './Controls.jsx';
import Metrics from './Metrics.jsx';
import ServerRoom from './ServerRoom.jsx';
import Trace from './Trace.jsx';
import { Badge } from './Badge.jsx';
import {
  simulate, missionMet, sizeFor, used, tileCount, shardCols, dbReplicas, dbMemberLostWithDc, tileLostWithDc,
  autoSize, DEFAULT_CONFIG, ERAS, MISSIONS, MODEL, TIERS,
} from './sim.js';
import { COMPONENTS, TRACES } from './data.js';

const HIST = 60;
const NODE_TO_COMPONENT = Object.fromEntries(
  Object.entries(COMPONENTS).flatMap(([key, c]) => c.diagramIds.map((node) => [node, key])),
);
const AUTOSCALED = ['web', 'recs', 'thumb', 'upload', 'worker', 'events'];
const HEALTHY = { down: {}, dcDown: false, failover: {} };

// Which database columns lose their primary (but keep a copy) when `next` replaces `prev`?
function failoverFrom(cfg, prev, next) {
  const replicas = dbReplicas(cfg);
  const primaryOf = (env, c) => {
    for (let m = 0; m <= replicas; m++) {
      if ((env.down.db || []).includes(`${c}:${m}`)) continue;
      if (env.dcDown && dbMemberLostWithDc(cfg, c, m)) continue;
      return m;
    }
    return null;
  };
  const failover = { ...prev.failover };
  for (let c = 0; c < shardCols(cfg); c++) {
    const was = primaryOf(prev, c);
    const now = primaryOf(next, c);
    // losing the primary promotes a replica; a restarted old primary simply rejoins
    if (was != null && now != null && now > was) failover[c] = MODEL.failoverTicks;
  }
  return failover;
}

// The live simulator. It owns the 700 ms tick, so the other labs on the page do not re-render with it.
export default function Playground({ command, selected, onSelect }) {
  const [cfg, setCfg] = useState(DEFAULT_CONFIG);
  const [env, setEnv] = useState(HEALTHY);
  const [autoscale, setAutoscale] = useState(false);
  const [jit, setJit] = useState(1);
  const [history, setHistory] = useState({ fail: [], start: [] });
  const [toast, setToast] = useState(null);
  const [activeMission, setActiveMission] = useState(null);
  const [done, setDone] = useState([]);
  const [celebrate, setCelebrate] = useState(null);
  const [traceKey, setTraceKey] = useState(null);
  const [traceStep, setTraceStep] = useState(0);

  const sim = useMemo(() => simulate(cfg, env, jit), [cfg, env, jit]);
  const ref = useRef({});
  ref.current = { sim, cfg, env, autoscale, activeMission };
  const streak = useRef(0);

  const showToast = useCallback((msg) => setToast({ msg, t: Date.now() }), []);
  useEffect(() => {
    if (!toast) return undefined;
    const id = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(id);
  }, [toast]);

  useEffect(() => {
    const id = setInterval(() => {
      const t = Date.now();
      setJit(1 + 0.025 * Math.sin(t / 1700) + 0.012 * Math.sin(t / 430));
      const { sim: s, cfg: c, env: e, autoscale: auto, activeMission: mid } = ref.current;
      setHistory((h) => ({
        fail: [...h.fail.slice(-(HIST - 1)), (1 - Math.min(s.videoOk, s.pageOk)) * 100],
        start: [...h.start.slice(-(HIST - 1)), s.startup],
      }));

      // count down any database failover
      setEnv((prev) => {
        const keys = Object.keys(prev.failover);
        if (!keys.length) return prev;
        const failover = {};
        keys.forEach((k) => { if (prev.failover[k] > 1) failover[k] = prev.failover[k] - 1; });
        return { ...prev, failover };
      });

      if (auto) {
        const patch = {};
        AUTOSCALED.filter((k) => used(c, k)).forEach((k) => {
          const target = sizeFor(c, k);
          const diff = target - c[k];
          if (Math.abs(diff) > c[k] * 0.05) patch[k] = c[k] + Math.sign(diff) * Math.max(1, Math.ceil(Math.abs(diff) * 0.35));
        });
        if (Object.keys(patch).length) setCfg((p) => ({ ...p, ...patch }));
      }

      const m = MISSIONS.find((x) => x.id === mid);
      if (m) {
        streak.current = missionMet(m, c, e, s) ? streak.current + 1 : 0;
        if (streak.current >= 5) {
          streak.current = 0;
          setDone((d) => (d.includes(m.id) ? d : [...d, m.id]));
          setCelebrate(m);
          setActiveMission(null);
        }
      }
    }, 700);
    return () => clearInterval(id);
  }, []);

  // drop "down" marks that point at tiles which no longer exist after a config change
  useEffect(() => {
    setEnv((prev) => {
      let changed = false;
      const down = {};
      Object.entries(prev.down).forEach(([k, list]) => {
        const kept = list.filter((id) => {
          if (k === 'db') {
            const [c, m] = id.split(':').map(Number);
            return c < shardCols(cfg) && m <= dbReplicas(cfg);
          }
          return used(cfg, k) && id < tileCount(cfg[k]);
        });
        if (kept.length !== list.length) changed = true;
        down[k] = kept;
      });
      return changed ? { ...prev, down } : prev;
    });
  }, [cfg]);

  const toggle = (tier, id) => {
    setEnv((prev) => {
      const list = prev.down[tier] || [];
      const down = { ...prev.down, [tier]: list.includes(id) ? list.filter((x) => x !== id) : [...list, id] };
      const next = { ...prev, down };
      return tier === 'db' ? { ...next, failover: failoverFrom(cfg, prev, next) } : next;
    });
  };

  const toggleDc = () => {
    const going = !env.dcDown;
    setEnv((prev) => {
      const next = { ...prev, dcDown: going };
      return { ...next, failover: going ? failoverFrom(cfg, prev, next) : {} };
    });
    showToast(going
      ? `🔌 One of ${cfg.regions} data centre${cfg.regions > 1 ? 's' : ''} just went dark. ${cfg.regions === 1 ? 'It was the only one.' : 'Can the others carry its share?'}`
      : '🔌 The data centre is back.');
  };

  const killRandom = () => {
    const pool = [];
    Object.keys(TIERS).filter((k) => used(cfg, k)).forEach((k) => {
      for (let i = 0; i < tileCount(cfg[k]); i++) {
        if (!(env.down[k] || []).includes(i) && !(env.dcDown && tileLostWithDc(cfg, k, i))) pool.push([k, i]);
      }
    });
    for (let c = 0; c < shardCols(cfg); c++) {
      for (let m = 0; m <= dbReplicas(cfg); m++) if (!(env.down.db || []).includes(`${c}:${m}`)) pool.push(['db', `${c}:${m}`]);
    }
    if (!pool.length) { showToast('🐒 Nothing left to kill.'); return; }
    // choose the tier first, so tiers with many servers do not soak up every strike
    const tiers = [...new Set(pool.map(([k]) => k))];
    const tier = tiers[Math.floor(Math.random() * tiers.length)];
    const options = pool.filter(([k]) => k === tier);
    const [k, id] = options[Math.floor(Math.random() * options.length)];
    toggle(k, id);
    showToast(`🐒 A ${k === 'db' ? 'database server' : TIERS[k].one}${k !== 'db' && cfg[k] > tileCount(cfg[k]) ? ' group' : ''} just died. Check the impact table.`);
  };

  const revive = () => setEnv(HEALTHY);

  const applyFix = (fix) => {
    setCfg((c) => ({ ...c, ...fix.patch }));
    if (fix.revive) setEnv((e) => ({ ...e, down: { ...e.down, [fix.revive]: [] }, failover: {} }));
    if (AUTOSCALED.some((k) => k in fix.patch)) setAutoscale(false);
  };

  const load = useCallback((nextCfg, nextEnv = HEALTHY) => {
    setCfg(nextCfg);
    setEnv(nextEnv);
    setAutoscale(false);
    setHistory({ fail: [], start: [] });
  }, []);

  const scrollToStage = () => document.getElementById('yt-stage')?.scrollIntoView({ behavior: 'smooth' });

  // "Try it" buttons elsewhere on the page send a scenario here
  useEffect(() => {
    if (!command) return;
    // a scenario may size some tiers for its traffic, so only the part being taught struggles
    const next = autoSize({ ...ERAS[command.era].cfg, ...command.patch }, command.size || []);
    const down = {};
    Object.entries(command.kill || {}).forEach(([k, share]) => {
      if (k === 'db') down.db = ['0:0'];
      else down[k] = Array.from({ length: Math.max(1, Math.round(tileCount(next[k]) * share)) }, (_, i) => i);
    });
    const scenario = { down, dcDown: !!command.dcDown, failover: {} };
    if (command.kill?.db || command.dcDown) scenario.failover = failoverFrom(next, HEALTHY, scenario);
    load(next, scenario);
    setActiveMission(null);
    setTraceKey(null);
    showToast(command.say);
    document.getElementById(command.target || 'yt-stage')?.scrollIntoView({ behavior: 'smooth' });
  }, [command, load, showToast]);

  const startMission = (m) => {
    const base = { ...ERAS[m.era].cfg, ...m.traffic };
    load(base, { down: {}, dcDown: !!m.dcDown, failover: {} });
    setActiveMission(m.id);
    streak.current = 0;
    scrollToStage();
  };

  const stepData = traceKey ? TRACES[traceKey].steps[traceStep] : null;
  const trace = stepData ? { nodes: stepData.nodes, edges: stepData.edges } : null;
  const compKey = NODE_TO_COMPONENT[selected] || 'edge';
  const sel = COMPONENTS[compKey];
  const era = Object.keys(ERAS).find((k) => ['delivery', 'db', 'cache', 'thumbs', 'encode', 'codec', 'views', 'ranking'].every((f) => ERAS[k].cfg[f] === cfg[f]));

  return (
    <section id="yt-playground" className="section playground">
      <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
        <span className="eyebrow">🎮 Chapter 3 · Run it yourself</span>
        <h2>Change the load. Break a server. Watch.</h2>
        <p>Every small square in the diagram is a server: <b>click one to take it down</b>. Red dots are failing requests. Click a box to learn what it does.</p>
      </motion.div>

      <div className="yt-eras" role="group" aria-label="Load an architecture">
        <span>Architecture:</span>
        {Object.entries(ERAS).map(([k, e]) => (
          <button key={k} className={`chip wide ${era === k ? 'on' : ''}`} aria-pressed={era === k} onClick={() => { load(e.cfg); setActiveMission(null); }}>{e.label}</button>
        ))}
      </div>

      <div className="missions yt-missions">
        {MISSIONS.map((m) => (
          <button key={m.id} className={`mission ${activeMission === m.id ? 'active' : ''} ${done.includes(m.id) ? 'done' : ''}`} onClick={() => startMission(m)}>
            <span className="m-check">{done.includes(m.id) ? '✓' : activeMission === m.id ? '●' : '○'}</span>
            <span><b>{m.title}</b><small>{m.text}</small></span>
          </button>
        ))}
      </div>

      <div className="stage" id="yt-stage">
        <div className="yt-main">
          <QuickViewers cfg={cfg} setCfg={setCfg} />
          <div className="panel diagram-wrap">
            <Diagram cfg={cfg} env={env} sim={sim} selected={selected} onSelect={onSelect} onToggle={toggle} trace={trace} />
            <p className="yt-swipe">↔ swipe the diagram · tap bigger server tiles in the server room below · all settings are further down</p>
            <AnimatePresence mode="wait">
              <motion.div key={compKey} className="selected-card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
                <span className="def-icon">{sel.icon}</span>
                <div>
                  <b>{sel.title}</b> <em>· {sel.real}</em> <Badge level={sel.how.level} />
                  <p>{sel.what}</p>
                  <button className="yt-link" onClick={() => document.getElementById(`yt-def-${compKey}`)?.scrollIntoView({ behavior: 'smooth' })}>Full definition & sources ↓</button>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
          <Metrics sim={sim} history={history} onApplyFix={applyFix} />
          <ServerRoom cfg={cfg} env={env} sim={sim} onToggle={toggle} onKill={killRandom} onDc={toggleDc} onRevive={revive} />
          <Trace active={traceKey} setActive={setTraceKey} step={traceStep} setStep={setTraceStep} />
        </div>
        <div className="side">
          <Controls cfg={cfg} setCfg={setCfg} autoscale={autoscale} setAutoscale={setAutoscale} onReset={() => { load(DEFAULT_CONFIG); setActiveMission(null); }} />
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
              <motion.i key={i} style={{ left: `${(i * 37) % 100}%`, background: ['#e50914', '#f5c542', '#4cc9f0', '#2ecc71', '#b57bff'][i % 5] }}
                initial={{ y: -20, opacity: 1 }} animate={{ y: '100vh', rotate: 360 * ((i % 3) + 1), opacity: 0.9 }} transition={{ duration: 2.2 + (i % 5) * 0.3, ease: 'easeIn' }} />
            ))}
            <motion.div className="celebrate-card" initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: 'spring' }}>
              <div className="trophy">🏆</div>
              <h3>Mission complete: {celebrate.title}</h3>
              <p>Smooth under exactly the conditions it asked for. Nice engineering!</p>
              <button className="btn primary">Keep playing</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
