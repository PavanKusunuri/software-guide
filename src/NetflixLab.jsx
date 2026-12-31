import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Diagram from './components/Diagram.jsx';
import Controls from './components/Controls.jsx';
import Metrics from './components/Metrics.jsx';
import Definitions from './components/Definitions.jsx';
import { simulate, DEFAULT_CONFIG, LIMITS, CAP, MISSIONS, fmt } from './sim/netflix.js';
import { COMPONENTS } from './data/definitions.js';
import { CaseNav, CaseBefore, CaseAfter } from './components/CaseChapters.jsx';
import { NETFLIX } from './cases/netflix.js';
import NetflixExtra from './cases/netflix/Extra.jsx';
import Trace from './cases/netflix/Trace.jsx';
import { TRACES } from './cases/netflix/trace.js';

const clamp = (v, [a, b]) => Math.min(b, Math.max(a, v));
const HIST = 60;

export default function NetflixLab() {
  const [cfg, setCfg] = useState(DEFAULT_CONFIG);
  const [autoscale, setAutoscale] = useState(false);
  const [selected, setSelected] = useState('api');
  const [jit, setJit] = useState(1);
  const [history, setHistory] = useState({ latency: [], fail: [] });
  const [flash, setFlash] = useState(null);
  const [toast, setToast] = useState(null);
  const [activeMission, setActiveMission] = useState(null);
  const [done, setDone] = useState([]);
  const [celebrate, setCelebrate] = useState(null);
  const [traceKey, setTraceKey] = useState(null);
  const [traceStep, setTraceStep] = useState(0);
  const trace = traceKey ? TRACES[traceKey].steps[traceStep] : null;

  const sim = useMemo(() => simulate(cfg, jit), [cfg, jit]);

  // refs so the interval always sees fresh values
  const simRef = useRef(sim);
  const cfgRef = useRef(cfg);
  const autoRef = useRef(autoscale);
  const missionRef = useRef({ id: null, streak: 0 });
  simRef.current = sim;
  cfgRef.current = cfg;
  autoRef.current = autoscale;
  missionRef.current.id = activeMission;

  const showToast = useCallback((msg) => {
    setToast({ msg, t: Date.now() });
  }, []);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 3800);
    return () => clearTimeout(id);
  }, [toast]);

  useEffect(() => {
    const id = setInterval(() => {
      const t = Date.now();
      setJit(1 + 0.035 * Math.sin(t / 1700) + 0.02 * Math.sin(t / 430));

      const s = simRef.current;
      setHistory((h) => ({
        latency: [...h.latency.slice(-(HIST - 1)), s.latency],
        fail: [...h.fail.slice(-(HIST - 1)), (1 - s.success) * 100],
      }));

      // Autoscaling: nudge API servers toward ~60% utilisation
      if (autoRef.current) {
        const c = cfgRef.current;
        const target = clamp(Math.ceil(s.apiIn / (CAP.api * 0.6)), LIMITS.api);
        if (target !== c.api) {
          const diff = target - c.api;
          const step = Math.sign(diff) * Math.max(1, Math.ceil(Math.abs(diff) * 0.3));
          setCfg((p) => ({ ...p, api: clamp(p.api + step, LIMITS.api) }));
        }
      }

      // Mission tracking
      const m = MISSIONS.find((x) => x.id === missionRef.current.id);
      if (m) {
        const ok =
          s.viewers >= m.viewers * 0.9 && s.status === 'smooth' && s.success >= 0.995 && (m.budget == null || s.cost <= m.budget);
        missionRef.current.streak = ok ? missionRef.current.streak + 1 : 0;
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

  const applyFix = (fix) => {
    setCfg((c) => ({ ...c, [fix.key]: fix.value }));
    if (fix.key === 'api') setAutoscale(false);
  };

  const chaos = () => {
    const names = { api: 'API server', cache: 'cache node', db: 'database node', cdn: 'CDN appliance' };
    const pool = ['api', 'cache', 'db', 'cdn'].filter((k) => cfg[k] > (k === 'cdn' ? 1 : 1));
    if (!pool.length) {
      showToast('🐒 Chaos Monkey found nothing to break — you only have single points of failure! Add redundancy first.');
      return;
    }
    const k = pool[Math.floor(Math.random() * pool.length)];
    setCfg((c) => ({ ...c, [k]: c[k] - 1 }));
    setFlash({ id: k, t: Date.now() });
    showToast(`🐒 Chaos Monkey terminated a ${names[k]} (${cfg[k]} → ${cfg[k] - 1}). Can the system absorb it?`);
  };

  const reset = () => {
    setCfg(DEFAULT_CONFIG);
    setAutoscale(false);
    setActiveMission(null);
    setHistory({ latency: [], fail: [] });
  };

  const startMission = (m) => {
    setCfg((c) => ({ ...c, viewers: m.viewers }));
    setActiveMission(m.id);
    missionRef.current.streak = 0;
    document.getElementById('playground')?.scrollIntoView({ behavior: 'smooth' });
  };

  // chapter drills load a scenario into the playground
  const tryScenario = useCallback((set) => {
    setCfg({ ...DEFAULT_CONFIG, ...set });
    setAutoscale(false);
    setActiveMission(null);
    document.getElementById('playground')?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  const goDefinition = (id) => {
    setSelected(id);
  };

  const sel = COMPONENTS[selected];

  return (
    <>
      <CaseNav data={NETFLIX} />
      <CaseBefore data={NETFLIX} />

      <section id="playground" className="section playground">
        <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
          <span className="eyebrow">🎮 Playground · Episode 1</span>
          <h2>Streaming at scale</h2>
          <p>Every glowing dot is traffic. <span className="dot g" /> healthy · <span className="dot r" /> dropped. Click a box to learn about it.</p>
        </motion.div>

        <div className="missions">
          {MISSIONS.map((m) => (
            <button key={m.id} className={`mission ${activeMission === m.id ? 'active' : ''} ${done.includes(m.id) ? 'done' : ''}`} onClick={() => startMission(m)}>
              <span className="m-check">{done.includes(m.id) ? '✓' : activeMission === m.id ? '●' : '○'}</span>
              <span><b>{m.title}</b><small>{m.text}</small></span>
            </button>
          ))}
        </div>

        <div className="stage">
          <div className="panel diagram-wrap">
            <Diagram cfg={cfg} sim={sim} selected={selected} onSelect={goDefinition} flash={flash} trace={trace} />
            <AnimatePresence mode="wait">
              <motion.div key={selected} className="selected-card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
                <span className="def-icon">{sel.icon}</span>
                <div>
                  <b>{sel.title}</b> <em>· {sel.real}</em>
                  <p>{sel.what}</p>
                  <a href={`#def-${selected}`} onClick={() => setSelected(selected)}>Full definition ↓</a>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
          <div className="side">
            <Controls cfg={cfg} setCfg={setCfg} autoscale={autoscale} setAutoscale={setAutoscale} onChaos={chaos} onReset={reset} onFocus={() => {}} />
          </div>
        </div>

        <Trace active={traceKey} setActive={setTraceKey} step={traceStep} setStep={setTraceStep} />

        <Metrics sim={sim} history={history} onApplyFix={applyFix} />
      </section>

      <CaseAfter data={NETFLIX} onTry={tryScenario} />
      <NetflixExtra />

      <Definitions selected={selected} onSelect={goDefinition} />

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
              <p>You kept {fmt(celebrate.viewers)} viewers streaming smoothly. Nice scaling!</p>
              <button className="btn primary">Keep playing</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
