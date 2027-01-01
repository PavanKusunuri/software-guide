import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Diagram from './Diagram.jsx';
import Controls from './Controls.jsx';
import Metrics from './Metrics.jsx';
import Trace, { Badge } from './Trace.jsx';
import Definitions from './Definitions.jsx';
import { simulate, missionMet, DEFAULT_CONFIG, LIMITS, MISSIONS } from './sim.js';
import { COMPONENTS, TRACES, EVIDENCE, SRC } from './data.js';
import { EvidenceProvider, JumpNav, jumpTo } from '../deepcase/ui.jsx';
import { Problem, Story, Choices, Data, Infra, Failure, Cost, Design } from '../deepcase/Chapters.jsx';
import { SCENARIOS, PROBLEM, STORY, CHOICES, DATA, INFRA, FAILURE, COST, DESIGN, costModel, rupees } from './chapters.js';
import { Napkin, PollLab, StateLab, FailoverLab } from './labs.jsx';
import { fmt } from '../sim/netflix.js';

const clamp = (v, [a, b]) => Math.min(b, Math.max(a, v));
const HIST = 60;
const NODE_TO_COMPONENT = { payer: 'app', edge: 'edge', pay: 'pay', risk: 'risk', npci: 'upi', rbank: 'banks', bbank: 'banks', store: 'store', recon: 'failures', bus: 'events', notify: 'push', merchant: 'pg' };
const KILLABLE = { edge: 'API-edge node', pay: 'payment instance', risk: 'risk-engine node', store: 'transaction-store node', bus: 'event broker', notify: 'notification worker', recon: 'status-check worker' };

const NAV = [
  ['pp-problem', '💼 Problem'],
  ['pp-story', '🕰️ Scaling story'],
  ['pp-playground', '🎮 Simulator'],
  ['pp-choices', '🧰 Tech choices'],
  ['pp-data', '🗄️ Data'],
  ['pp-infra', '🌍 Infrastructure'],
  ['pp-failures', '🧯 Failures'],
  ['pp-cost', '💰 Cost'],
  ['pp-design', '📐 Design sheet'],
  ['pp-definitions', '📖 Definitions'],
];

export default function PhonePeLab() {
  const [cfg, setCfg] = useState(DEFAULT_CONFIG);
  const [autoscale, setAutoscale] = useState(false);
  const [selected, setSelected] = useState('pay');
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
        const target = clamp(Math.ceil(s.need.pay / 0.6), LIMITS.pay);
        if (target !== c.pay) {
          const diff = target - c.pay;
          const step = Math.sign(diff) * Math.max(1, Math.ceil(Math.abs(diff) * 0.3));
          setCfg((p) => ({ ...p, pay: clamp(p.pay + step, LIMITS.pay) }));
        }
      }

      const m = MISSIONS.find((x) => x.id === missionRef.current.id);
      if (m) {
        missionRef.current.streak = missionMet(m, cfgRef.current, s) ? missionRef.current.streak + 1 : 0;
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
    if (fix.key === 'pay') setAutoscale(false);
  };

  const chaos = () => {
    const pool = Object.keys(KILLABLE).filter((k) => cfg[k] > 1);
    if (!pool.length) {
      showToast('🐒 Nothing to kill — every tier is a single point of failure. Add redundancy first.');
      return;
    }
    const k = pool[Math.floor(Math.random() * pool.length)];
    setCfg((c) => ({ ...c, [k]: c[k] - 1 }));
    setFlash({ ids: [k], t: Date.now() });
    showToast(`🐒 A ${KILLABLE[k]} just died (${cfg[k]} → ${cfg[k] - 1}). Can the rest absorb the load?`);
  };

  // Two active-active sites: losing one takes away half of every tier.
  const outage = () => {
    const hit = Object.keys(KILLABLE).filter((k) => cfg[k] > 1);
    if (!hit.length) {
      showToast('🌩️ You only have one of everything, so losing that site is losing the service. Add redundancy first.');
      return;
    }
    setAutoscale(false);
    setCfg((c) => ({ ...c, ...Object.fromEntries(hit.map((k) => [k, Math.ceil(c[k] / 2)])) }));
    setFlash({ ids: hit, t: Date.now() });
    showToast('🌩️ One of two data centres is gone: half your capacity with it. Did you leave enough headroom?');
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
    document.getElementById('pp-playground')?.scrollIntoView({ behavior: 'smooth' });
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
    jumpTo('pp-playground');
  };

  const stepData = traceKey ? TRACES[traceKey].steps[traceStep] : null;
  const trace = stepData ? { nodes: stepData.nodes, edges: stepData.edges } : null;

  const compKey = NODE_TO_COMPONENT[selected] || 'pay';
  const sel = COMPONENTS[compKey];

  return (
    <EvidenceProvider evidence={EVIDENCE} src={SRC}>
      <JumpNav items={NAV} />
      <Problem {...PROBLEM}><Napkin /></Problem>
      <Story {...STORY} onRun={runScenario} />

      <section id="pp-playground" className="section playground">
        <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
          <span className="eyebrow">🎮 Playground · Episode 3</span>
          <h2>UPI payments at national scale</h2>
          <p>A PhonePe-style app: cyan = requests · violet = fraud checks · orange = debit · green = credit · gold = records · pink = alerts. Red dots are failures. Click a box to learn about it.</p>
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
          {/* minWidth 0 lets the diagram scroll inside its panel on phones instead of widening the column */}
          <div style={{ minWidth: 0 }}>
            <div className="panel diagram-wrap">
              <Diagram cfg={cfg} sim={sim} selected={selected} onSelect={setSelected} flash={flash} trace={trace} />
              <AnimatePresence mode="wait">
                <motion.div key={compKey} className="selected-card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
                  <span className="def-icon">{sel.icon}</span>
                  <div>
                    <b>{sel.title}</b> <em>· {sel.real}</em> <Badge level={sel.how.level} />
                    <p>{sel.what}</p>
                    <a href={`#pp-def-${compKey}`}>Full definition & sources ↓</a>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
            {/* under the diagram (not below the tall control column) so the lit-up steps stay in view */}
            <Trace active={traceKey} setActive={setTraceKey} step={traceStep} setStep={setTraceStep} />
          </div>
          <div className="side">
            <Controls cfg={cfg} setCfg={setCfg} autoscale={autoscale} setAutoscale={setAutoscale} onChaos={chaos} onOutage={outage} onReset={reset} />
          </div>
        </div>

        <Metrics sim={sim} history={history} onApplyFix={applyFix} />
      </section>

      <Choices {...CHOICES}><PollLab /></Choices>
      <Data {...DATA}><StateLab /></Data>
      <Infra {...INFRA}><FailoverLab /></Infra>
      <Failure {...FAILURE} onRun={runScenario} />
      <Cost {...COST} compute={costModel} money={rupees} />
      <Design {...DESIGN} />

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
              <motion.i key={i} style={{ left: `${(i * 37) % 100}%`, background: ['#b57bff', '#f5c542', '#4cc9f0', '#2ecc71', '#e5589b'][i % 5] }}
                initial={{ y: -20, opacity: 1 }} animate={{ y: '100vh', rotate: 360 * ((i % 3) + 1), opacity: 0.9 }} transition={{ duration: 2.2 + (i % 5) * 0.3, ease: 'easeIn' }} />
            ))}
            <motion.div className="celebrate-card" initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: 'spring' }}>
              <div className="trophy">🏆</div>
              <h3>Mission complete: {celebrate.title}</h3>
              <p>{fmt(celebrate.set.tps)} payments a second, and nobody charged twice. Nice scaling!</p>
              <button className="btn primary">Keep playing</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </EvidenceProvider>
  );
}
