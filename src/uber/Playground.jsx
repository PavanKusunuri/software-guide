import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { fmt } from '../sim/netflix.js';
import Diagram, { groupName } from './Diagram.jsx';
import Controls from './Controls.jsx';
import Metrics from './Metrics.jsx';
import ServerRoom from './ServerRoom.jsx';
import Trace from './Trace.jsx';
import { Badge } from './Badge.jsx';
import { COMPONENTS, TRACES } from './data.js';
import {
  simulate, missionMet, rightSize, configFrom, isOff,
  DEFAULT_CONFIG, NO_FAULTS, MAX_SERVERS, MISSIONS, SCENARIOS, TIERS, TIER, ERAS,
} from './sim.js';

const HIST = 60;
const TICK_MS = 700; // one tick is one simulated second
const AUTOSCALED = ['gateway', 'eta', 'trip', 'pay'];
const EMPTY_HISTORY = { latency: [], fail: [] };
const NODE_TO_COMPONENT = Object.fromEntries(Object.entries(COMPONENTS).flatMap(([key, c]) => c.diagramIds.map((n) => [n, key])));

// The live simulator. It owns the tick, so the chapters below do not re-render with it.
export default function Playground({ command, selected, onSelect }) {
  const [cfg, setCfg] = useState(DEFAULT_CONFIG);
  const [faults, setFaults] = useState(NO_FAULTS);
  const [now, setNow] = useState(0);
  const [autoscale, setAutoscale] = useState(false);
  const [history, setHistory] = useState(EMPTY_HISTORY);
  const [backlog, setBacklog] = useState({ pay: 0, events: 0 });
  const [toast, setToast] = useState(null);
  const [activeMission, setActiveMission] = useState(null);
  const [done, setDone] = useState([]);
  const [celebrate, setCelebrate] = useState(null);
  const [traceKey, setTraceKey] = useState(null);
  const [traceStep, setTraceStep] = useState(0);

  const jit = 1 + 0.025 * Math.sin(now / 2.4) + 0.012 * Math.sin(now / 0.9);
  const sim = useMemo(() => simulate(cfg, faults, now, jit), [cfg, faults, now, jit]);
  const healthy = useMemo(() => simulate(cfg, NO_FAULTS, now, jit), [cfg, now, jit]);

  const live = useRef({});
  live.current = { sim, cfg, faults, now, autoscale, mission: activeMission };
  const streak = useRef(0);

  const showToast = useCallback((msg) => setToast({ msg, t: Date.now() }), []);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(id);
  }, [toast]);

  useEffect(() => {
    const id = setInterval(() => {
      const { sim: s, cfg: c, faults: f, autoscale: auto, mission } = live.current;
      setNow((n) => n + 1);
      setHistory((h) => ({
        latency: [...h.latency.slice(-(HIST - 1)), s.latency],
        fail: [...h.fail.slice(-(HIST - 1)), (1 - s.success) * 100],
      }));
      // queued work grows while capacity is short and drains from whatever is spare afterwards
      setBacklog((b) => ({
        pay: Math.max(0, b.pay + s.pay * s.success - s.tiers.pay.capacity),
        events: Math.max(0, b.events + s.kafka - s.tiers.kafka.capacity),
      }));

      if (auto) {
        const next = { ...c.n };
        let changed = false;
        for (const tier of AUTOSCALED) {
          // dead instances are replaced, so they are counted on top of what the load needs
          const target = Math.min(MAX_SERVERS, Math.max(TIER[tier].floor, Math.ceil(s.tiers[tier].load / (TIER[tier].cap * 0.6))) + s.tiers[tier].dead);
          const diff = target - c.n[tier];
          if (diff) {
            next[tier] = c.n[tier] + Math.sign(diff) * Math.max(1, Math.ceil(Math.abs(diff) * 0.3));
            changed = true;
          }
        }
        if (changed) setCfg((p) => ({ ...p, n: { ...p.n, ...Object.fromEntries(AUTOSCALED.map((t) => [t, next[t]])) } }));
      }

      const m = MISSIONS.find((x) => x.id === mission);
      if (m) {
        streak.current = missionMet(m, c, f, s) ? streak.current + 1 : 0;
        if (streak.current >= 5) {
          streak.current = 0;
          setDone((d) => (d.includes(m.id) ? d : [...d, m.id]));
          setCelebrate(m);
          setActiveMission(null);
        }
      }
    }, TICK_MS);
    return () => clearInterval(id);
  }, []);

  const scrollTo = (id = 'ub-stage') => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });

  const load = (nextCfg, nextFaults = NO_FAULTS) => {
    setCfg(nextCfg);
    setFaults(nextFaults);
    setAutoscale(false);
    setActiveMission(null);
    setHistory(EMPTY_HISTORY);
    setBacklog({ pay: 0, events: 0 });
    setTraceKey(null);
  };

  // "Try it" buttons elsewhere on the page send a scenario here.
  useEffect(() => {
    if (!command) return;
    const sc = SCENARIOS[command.id];
    let next = configFrom(sc.set, sc.size);
    if (sc.after) next = sc.after(next);
    const f = sc.faults ? sc.faults(live.current.now, next) : NO_FAULTS;
    load(next, f);
    const first = Object.keys(f.dead)[0];
    if (first) onSelect(first);
    showToast(`🧪 ${sc.toast}`);
    scrollTo(command.target);
  }, [command]);

  const setServers = (tier, value) => {
    setCfg((c) => ({ ...c, n: { ...c.n, [tier]: value } }));
    if (AUTOSCALED.includes(tier)) setAutoscale(false);
    // removed servers take their failures with them
    setFaults((f) => {
      const keys = (tier === 'db' ? ['db', 'standby'] : [tier]).filter((k) => f.dead[k]);
      if (!keys.length) return f;
      const kept = keys.map((k) => [k, Object.fromEntries(Object.entries(f.dead[k]).filter(([i]) => Number(i) < value))]);
      return { ...f, dead: { ...f.dead, ...Object.fromEntries(kept) } };
    });
  };

  const toggle = (tier, ids) => {
    const dead = { ...(faults.dead[tier] || {}) };
    const revive = ids.every((i) => dead[i] != null);
    ids.forEach((i) => {
      if (revive) delete dead[i];
      else if (dead[i] == null) dead[i] = now;
    });
    setFaults({ ...faults, zone: revive ? false : faults.zone, dead: { ...faults.dead, [tier]: dead } });
    onSelect(tier === 'standby' ? 'db' : tier);
    showToast(revive ? `🛠️ ${groupName(tier, ids)} is back.` : `💥 ${groupName(tier, ids)} is down. Check the server room for the impact.`);
  };

  const chaos = () => {
    const pool = TIERS.filter((t) => !isOff(cfg, t.id) && sim.tiers[t.id].alive > 0);
    if (!pool.length) { showToast('🐒 Nothing left to kill.'); return; }
    const tier = pool[Math.floor(Math.random() * pool.length)].id;
    const alive = [];
    for (let i = 0; i < cfg.n[tier]; i++) if (faults.dead[tier]?.[i] == null) alive.push(i);
    toggle(tier, [alive[Math.floor(Math.random() * alive.length)]]);
  };

  const zone = () => {
    if (faults.zone) { setFaults(NO_FAULTS); showToast('🛠️ The zone is back.'); return; }
    // servers are spread over three zones, so one zone holds every third server of every tier
    const dead = Object.fromEntries(TIERS.map((t) => [t.id, Object.fromEntries(
      Array.from({ length: Math.ceil(cfg.n[t.id] / 3) }, (_, i) => [i * 3, now]),
    )]));
    setFaults({ ...faults, dead, zone: true });
    showToast('🏢 One of three zones is gone: every third server in every tier.');
  };

  const region = () => {
    const back = faults.region != null;
    setFaults({ ...faults, region: back ? null : now });
    showToast(back ? '🛠️ The region is back.' : cfg.standby ? '🌍 Region lost. Failing over to the standby…' : '🌍 Region lost, and there is no standby.');
  };

  const startMission = (m) => {
    // the traffic changes but the servers do not: sizing them is the exercise
    load({ ...DEFAULT_CONFIG, ...m.set });
    setActiveMission(m.id);
    streak.current = 0;
    scrollTo();
  };

  const trace = traceKey ? TRACES[traceKey].steps[traceStep] : null;
  const compKey = NODE_TO_COMPONENT[selected] || 'match';
  const sel = COMPONENTS[compKey];
  const era = ERAS.find((e) => ['updates', 'locStore', 'matching', 'splitHot', 'surge', 'replicas', 'standby'].every((k) => (e.set[k] ?? DEFAULT_CONFIG[k]) === cfg[k]))?.id;

  return (
    <section id="ub-playground" className="section playground">
      <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
        <span className="eyebrow">🎮 Chapter 3 · Run it yourself</span>
        <h2>Change the load. Break a server. Watch.</h2>
        <p>Every small square in the diagram is a server: <b>click one to take it down</b>. Red dots are failing requests. Click a box to learn what it does.</p>
      </motion.div>

      <div className="ub-eras" role="group" aria-label="Load an architecture">
        <span>Architecture:</span>
        {ERAS.map((e) => (
          <button key={e.id} className={`chip wide ${era === e.id ? 'on' : ''}`} aria-pressed={era === e.id} onClick={() => load(configFrom(e.set, e.size))}>{e.label}</button>
        ))}
      </div>

      <div className="missions ub-missions">
        {MISSIONS.map((m) => (
          <button key={m.id} className={`mission ${activeMission === m.id ? 'active' : ''} ${done.includes(m.id) ? 'done' : ''}`} onClick={() => startMission(m)}>
            <span className="m-check">{done.includes(m.id) ? '✓' : activeMission === m.id ? '●' : '○'}</span>
            <span><b>{m.title}</b><small>{m.text}</small></span>
          </button>
        ))}
      </div>

      <div className="stage" id="ub-stage">
        <div className="ub-main">
          <div className="panel diagram-wrap">
            <Diagram cfg={cfg} sim={sim} faults={faults} selected={selected} onSelect={onSelect} onToggle={toggle} trace={trace} />
            <AnimatePresence mode="wait">
              <motion.div key={compKey} className="selected-card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
                <span className="def-icon">{sel.icon}</span>
                <div>
                  <b>{sel.title}</b> <em>· {sel.real}</em> <Badge level={sel.how.level} />
                  <p>{sel.what}</p>
                  <button className="ub-link" onClick={() => document.getElementById(`ub-def-${compKey}`)?.scrollIntoView({ behavior: 'smooth' })}>Full definition & sources ↓</button>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
          <Metrics sim={sim} history={history} onApplyFix={(patch) => { setCfg((c) => ({ ...c, ...patch })); if (patch.n) setAutoscale(false); }} />
          <ServerRoom
            cfg={cfg} sim={sim} healthy={healthy} faults={faults} backlog={backlog}
            onToggle={toggle} onKill={chaos} onZone={zone} onRegion={region}
            onRepair={() => { setFaults(NO_FAULTS); setBacklog({ pay: 0, events: 0 }); showToast('🛠️ Everything restarted.'); }}
          />
          <Trace active={traceKey} setActive={setTraceKey} step={traceStep} setStep={setTraceStep} />
        </div>
        <div className="side">
          <Controls
            cfg={cfg} setCfg={setCfg} setServers={setServers} faults={faults}
            autoscale={autoscale} setAutoscale={setAutoscale}
            missionOn={activeMission != null}
            onSize={() => { setCfg((c) => ({ ...c, n: rightSize(c) })); showToast('✨ Each tier sized to run at about 60%.'); }}
            onReset={() => load(DEFAULT_CONFIG)}
          />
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
              <p>{fmt(celebrate.set.riders)} riders and every request handled. Nice engineering!</p>
              <button className="btn primary">Keep playing</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
