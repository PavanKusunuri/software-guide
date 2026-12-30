import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Diagram from './Diagram.jsx';
import Controls from './Controls.jsx';
import Metrics from './Metrics.jsx';
import Trace, { Badge } from './Trace.jsx';
import { simulate, missionMet, DEFAULT_CONFIG, LIMITS, CAP, MISSIONS } from './sim.js';
import { COMPONENTS, TRACES } from './data.js';
import { fmt } from '../sim/netflix.js';
import { PageTitle } from '../components/Heading.jsx';

const clamp = (v, [a, b]) => Math.min(b, Math.max(a, v));
const HIST = 60;
const NODE_TO_COMPONENT = Object.fromEntries(
  Object.entries(COMPONENTS).flatMap(([key, c]) => c.diagramIds.map((node) => [node, key])),
);
const KILLABLE = { api: 'API server', search: 'search node', cache: 'seat-map cache node', lock: 'seat-hold shard', svc: 'booking instance', db: 'database shard', pay: 'payment gateway', worker: 'ticket worker' };

// The live simulator. It owns the 700 ms tick, so the other labs on the page do not re-render with it.
export default function Playground({ selected, onSelect }) {
  const [cfg, setCfg] = useState(DEFAULT_CONFIG);
  const [autoscale, setAutoscale] = useState(false);
  const [jit, setJit] = useState(1);
  const [history, setHistory] = useState({ latency: [], fail: [] });
  const [flash, setFlash] = useState(null);
  const [toast, setToast] = useState(null);
  const [activeMission, setActiveMission] = useState(null);
  const [done, setDone] = useState([]);
  const [celebrate, setCelebrate] = useState(null);
  const [traceKey, setTraceKey] = useState(null);
  const [traceStep, setTraceStep] = useState(0);

  const sim = useMemo(() => simulate(cfg, jit), [cfg, jit]);
  const simRef = useRef(sim);
  const cfgRef = useRef(cfg);
  const autoRef = useRef(autoscale);
  const missionRef = useRef({ id: null, streak: 0 });
  simRef.current = sim;
  cfgRef.current = cfg;
  autoRef.current = autoscale;
  missionRef.current.id = activeMission;

  const showToast = useCallback((msg) => setToast({ msg, t: Date.now() }), []);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 4200);
    return () => clearTimeout(id);
  }, [toast]);

  useEffect(() => {
    const id = setInterval(() => {
      const t = Date.now();
      setJit(1 + 0.035 * Math.sin(t / 1700) + 0.02 * Math.sin(t / 430));
      const s = simRef.current;
      const c = cfgRef.current;
      setHistory((h) => ({
        latency: [...h.latency.slice(-(HIST - 1)), s.latency],
        fail: [...h.fail.slice(-(HIST - 1)), (1 - s.success) * 100],
      }));

      if (autoRef.current) {
        const target = clamp(Math.ceil(s.apiIn / (CAP.api * 0.6)), LIMITS.api);
        if (target !== c.api) {
          const diff = target - c.api;
          const step = Math.sign(diff) * Math.max(1, Math.ceil(Math.abs(diff) * 0.3));
          setCfg((p) => ({ ...p, api: clamp(p.api + step, LIMITS.api) }));
        }
      }

      const m = MISSIONS.find((x) => x.id === missionRef.current.id);
      if (m) {
        missionRef.current.streak = missionMet(m, c, s) ? missionRef.current.streak + 1 : 0;
        if (missionRef.current.streak >= 5) {
          missionRef.current.streak = 0;
          setDone((d) => (d.includes(m.id) ? d : [...d, m.id]));
          setCelebrate(m);
          setActiveMission(null);
        }
      }
    }, 700);
    return () => clearInterval(id);
  }, []);

  const applyFix = (patch) => {
    setCfg((c) => ({ ...c, ...patch }));
    if ('api' in patch) setAutoscale(false);
  };

  const chaos = () => {
    const pool = Object.keys(KILLABLE).filter((k) => cfg[k] > 1 && !(k === 'lock' && cfg.holdStore === 'db'));
    if (!pool.length) {
      showToast('🐒 Nothing to kill: every tier is a single point of failure. Add redundancy first.');
      return;
    }
    const k = pool[Math.floor(Math.random() * pool.length)];
    setCfg((c) => ({ ...c, [k]: c[k] - 1 }));
    setFlash({ id: k, t: Date.now() });
    showToast(`🐒 A ${KILLABLE[k]} just died (${cfg[k]} → ${cfg[k] - 1}). Can the rest absorb the load?`);
  };

  const reset = () => {
    setCfg(DEFAULT_CONFIG);
    setAutoscale(false);
    setActiveMission(null);
    setHistory({ latency: [], fail: [] });
  };

  const startMission = (m) => {
    setCfg({ ...DEFAULT_CONFIG, ...m.set });
    setAutoscale(false);
    setActiveMission(m.id);
    missionRef.current.streak = 0;
    document.getElementById('bk-stage')?.scrollIntoView({ behavior: 'smooth' });
  };

  const stepData = traceKey ? TRACES[traceKey].steps[traceStep] : null;
  const trace = stepData ? { nodes: stepData.nodes, edges: stepData.edges } : null;
  const compKey = NODE_TO_COMPONENT[selected] || 'holds';
  const sel = COMPONENTS[compKey];

  return (
    <section id="bk-playground" className="section playground">
      <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
        <span className="eyebrow">🎮 Playground · Episode 4</span>
        <PageTitle>Selling every seat exactly once</PageTitle>
        <p>Cyan = requests · gold = seat holds · green = bookings · pink = payments · orange = tickets. Red dots are failures. Click a box to learn about it.</p>
      </motion.div>

      <div className="missions bk-missions">
        {MISSIONS.map((m) => (
          <button key={m.id} className={`mission ${activeMission === m.id ? 'active' : ''} ${done.includes(m.id) ? 'done' : ''}`} onClick={() => startMission(m)}>
            <span className="m-check">{done.includes(m.id) ? '✓' : activeMission === m.id ? '●' : '○'}</span>
            <span><b>{m.title}</b><small>{m.text}</small></span>
          </button>
        ))}
      </div>

      <div className="stage" id="bk-stage">
        <div className="bk-main">
          <div className="panel diagram-wrap">
            <Diagram cfg={cfg} sim={sim} selected={selected} onSelect={onSelect} flash={flash} trace={trace} />
            <AnimatePresence mode="wait">
              <motion.div key={compKey} className="selected-card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
                <span className="def-icon">{sel.icon}</span>
                <div>
                  <b>{sel.title}</b> <em>· {sel.real}</em> <Badge level={sel.how.level} />
                  <p>{sel.what}</p>
                  <a href={`#bk-def-${compKey}`}>Full definition & sources ↓</a>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
          <Trace active={traceKey} setActive={setTraceKey} step={traceStep} setStep={setTraceStep} />
          <Metrics cfg={cfg} sim={sim} history={history} onApplyFix={applyFix} />
        </div>
        <div className="side">
          <Controls cfg={cfg} setCfg={setCfg} autoscale={autoscale} setAutoscale={setAutoscale} onChaos={chaos} onReset={reset} />
        </div>
      </div>

      <AnimatePresence>
        {toast && (
          <motion.div key={toast.t} className="toast" initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 40 }}>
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
              <p>{fmt(celebrate.set.users)} users, seats selling, nothing failing. Nice engineering!</p>
              <button className="btn primary">Keep playing</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
