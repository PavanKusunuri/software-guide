import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Diagram from './Diagram.jsx';
import Controls from './Controls.jsx';
import Metrics from './Metrics.jsx';
import Trace, { Badge } from './Trace.jsx';
import Definitions from './Definitions.jsx';
import OrderingLab from './OrderingLab.jsx';
import { simulate, DEFAULT_CONFIG, LIMITS, CAP, MISSIONS } from './sim.js';
import { COMPONENTS, TRACES, EVIDENCE, SRC } from './data.js';
import { EvidenceProvider, JumpNav, jumpTo } from '../deepcase/ui.jsx';
import { Problem, Story, Choices, Data, Infra, Failure, Cost, Design } from '../deepcase/Chapters.jsx';
import { SCENARIOS, PROBLEM, STORY, CHOICES, DATA, INFRA, FAILURE, COST, DESIGN, costModel } from './chapters.js';
import { Napkin, GroupLab, JourneyLab, StormLab } from './labs.jsx';
import { money } from '../playbook/ui.jsx';
import { fmt } from '../sim/netflix.js';

const clamp = (v, [a, b]) => Math.min(b, Math.max(a, v));
const HIST = 60;
const NODE_TO_COMPONENT = { sender: 'phone', recipient: 'phone', chat: 'chat', keys: 'keys', offline: 'offline', push: 'push', blob: 'blob', relay: 'relay' };
const KILLABLE = { chat: 'chat server', offline: 'offline-queue node', push: 'push gateway', keys: 'key server', blob: 'blob-store node', relay: 'call relay' };

const NAV = [
  ['wa-problem', '💼 Problem'],
  ['wa-story', '🕰️ Scaling story'],
  ['wa-playground', '🎮 Simulator'],
  ['wa-choices', '🧰 Tech choices'],
  ['wa-data', '🗄️ Data'],
  ['wa-infra', '🌍 Infrastructure'],
  ['wa-failures', '🧯 Failures'],
  ['wa-cost', '💰 Cost'],
  ['wa-design', '📐 Design sheet'],
  ['wa-ordering', '🔀 Ordering lab'],
  ['wa-definitions', '📖 Definitions'],
];

export default function WhatsAppLab() {
  const [cfg, setCfg] = useState(DEFAULT_CONFIG);
  const [autoscale, setAutoscale] = useState(false);
  const [selected, setSelected] = useState('chat');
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
      setHistory((h) => ({
        latency: [...h.latency.slice(-(HIST - 1)), s.latency],
        fail: [...h.fail.slice(-(HIST - 1)), (1 - s.success) * 100],
      }));

      if (autoRef.current) {
        const c = cfgRef.current;
        const target = clamp(Math.ceil(Math.max(s.users / (CAP.conns * 0.8), s.opsLoad / (CAP.chatOps * 0.6))), LIMITS.chat);
        if (target !== c.chat) {
          const diff = target - c.chat;
          const step = Math.sign(diff) * Math.max(1, Math.ceil(Math.abs(diff) * 0.3));
          setCfg((p) => ({ ...p, chat: clamp(p.chat + step, LIMITS.chat) }));
        }
      }

      const m = MISSIONS.find((x) => x.id === missionRef.current.id);
      if (m) {
        const ok = s.status === 'smooth' && s.success >= 0.995 && s.users >= (m.set.users || 0) * 0.9;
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
    if (fix.key === 'chat') setAutoscale(false);
  };

  const chaos = () => {
    const pool = Object.keys(KILLABLE).filter((k) => cfg[k] > 1);
    if (!pool.length) {
      showToast('🐒 Nothing to kill — every tier is a single point of failure. Add redundancy first.');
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
    setActiveMission(m.id);
    missionRef.current.streak = 0;
    document.getElementById('wa-playground')?.scrollIntoView({ behavior: 'smooth' });
  };

  // Chapter buttons load a named scenario into the simulator; a fix is applied on top of it.
  const runScenario = (key, fix) => {
    const scene = SCENARIOS[key];
    setCfg({ ...DEFAULT_CONFIG, ...scene.set, ...fix?.set });
    setAutoscale(false);
    setActiveMission(null);
    setTraceKey(null);
    setHistory({ latency: [], fail: [] });
    showToast(fix ? fix.say : scene.say);
    jumpTo('wa-playground');
  };

  const stepData = traceKey ? TRACES[traceKey].steps[traceStep] : null;
  const trace = stepData ? { nodes: stepData.nodes, edges: stepData.edges } : null;

  const compKey = NODE_TO_COMPONENT[selected] || 'chat';
  const sel = COMPONENTS[compKey];

  return (
    <EvidenceProvider evidence={EVIDENCE} src={SRC}>
      <JumpNav items={NAV} />
      <Problem {...PROBLEM}><Napkin /></Problem>
      <Story {...STORY} onRun={runScenario} />

      <section id="wa-playground" className="section playground">
        <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
          <span className="eyebrow">🎮 Playground · Episode 2</span>
          <h2>Messaging at planetary scale</h2>
          <p>Cyan = sends · green = deliveries · orange = offline queue · gold = push · pink = media · red = calls. Red dots are drops. Click a box to learn about it.</p>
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
            <Diagram cfg={cfg} sim={sim} selected={selected} onSelect={setSelected} flash={flash} trace={trace} />
            <AnimatePresence mode="wait">
              <motion.div key={compKey} className="selected-card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
                <span className="def-icon">{sel.icon}</span>
                <div>
                  <b>{sel.title}</b> <em>· {sel.real}</em> <Badge level={sel.how.level} />
                  <p>{sel.what}</p>
                  <a href={`#wa-def-${compKey}`}>Full definition & sources ↓</a>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
          <div className="side">
            <Controls cfg={cfg} setCfg={setCfg} autoscale={autoscale} setAutoscale={setAutoscale} onChaos={chaos} onReset={reset} />
          </div>
        </div>

        <Trace active={traceKey} setActive={setTraceKey} step={traceStep} setStep={setTraceStep} />
        <Metrics sim={sim} history={history} onApplyFix={applyFix} />
      </section>

      <Choices {...CHOICES}><GroupLab /></Choices>
      <Data {...DATA}><JourneyLab /></Data>
      <Infra {...INFRA}><StormLab /></Infra>
      <Failure {...FAILURE} onRun={runScenario} />
      <Cost {...COST} compute={costModel} money={money} />
      <Design {...DESIGN} />
      <OrderingLab />

      <Definitions selected={selected} onSelect={setSelected} />

      <AnimatePresence>
        {toast && (
          <motion.div key={toast.t} className="toast" initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 40 }}>
            {toast.msg}
          </motion.div>
        )}
        {celebrate && (
          <motion.div className="celebrate" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setCelebrate(null)}>
            {Array.from({ length: 28 }, (_, i) => (
              <motion.i key={i} style={{ left: `${(i * 37) % 100}%`, background: ['#25d366', '#f5c542', '#4cc9f0', '#e50914', '#b57bff'][i % 5] }}
                initial={{ y: -20, opacity: 1 }} animate={{ y: '100vh', rotate: 360 * ((i % 3) + 1), opacity: 0.9 }} transition={{ duration: 2.2 + (i % 5) * 0.3, ease: 'easeIn' }} />
            ))}
            <motion.div className="celebrate-card" initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: 'spring' }}>
              <div className="trophy">🏆</div>
              <h3>Mission complete: {celebrate.title}</h3>
              <p>{fmt(celebrate.set.users)} connected users, messages flowing. Nice scaling!</p>
              <button className="btn primary">Keep playing</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </EvidenceProvider>
  );
}
