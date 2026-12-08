import { motion, AnimatePresence } from 'framer-motion';
import Sparkline from '../components/Sparkline.jsx';
import { fmt } from '../sim/netflix.js';

const STATUS = {
  smooth: { text: 'Payments flowing', color: '#2ecc71', icon: '✓' },
  contained: { text: 'Bad bank contained', color: '#4cc9f0', icon: '✂' },
  buffering: { text: 'Pending & slow', color: '#f5c542', icon: '⏳' },
  down: { text: 'Money at risk', color: '#ff3b4e', icon: '⚠' },
};

function Stat({ label, value, sub, color }) {
  return (
    <div className="stat">
      <span className="stat-label">{label}</span>
      <motion.span key={value} className="stat-value" style={{ color }} initial={{ opacity: 0.4, y: 4 }} animate={{ opacity: 1, y: 0 }}>{value}</motion.span>
      {sub && <span className="stat-sub">{sub}</span>}
    </div>
  );
}

const pctColor = (p) => (p > 0.99 ? '#2ecc71' : p > 0.9 ? '#f5c542' : '#ff3b4e');
const pc = (p) => `${(p * 100).toFixed(p > 0.999 ? 0 : 1)}%`;
const fixLabel = (fix) => (fix.value === true ? (fix.key === 'idem' ? 'turn on idempotency' : 'turn on the breaker') : `set to ${fix.value}`);

export default function Metrics({ sim, history, onApplyFix }) {
  const st = STATUS[sim.status];
  const b = sim.bottleneck;
  return (
    <div className="panel metrics">
      <div className="status" style={{ '--c': st.color }}>
        <motion.span key={sim.status} className="status-dot" initial={{ scale: 0.4 }} animate={{ scale: 1 }}>{st.icon}</motion.span>
        <div>
          <div className="status-title">{st.text}</div>
          <div className="status-sub">What customers experience right now</div>
        </div>
      </div>

      <div className="stats">
        <Stat label="Succeeded" value={pc(sim.success)} color={pctColor(sim.success)} sub={`your part: ${pc(sim.ownSuccess)}`} />
        <Stat label="Avg time to result" value={`${(sim.latency / 1000).toFixed(1)} s`} color={sim.latency < 2000 ? '#2ecc71' : sim.latency < 4000 ? '#f5c542' : '#ff3b4e'} />
        <Stat label="Charged twice" value={`${fmt(sim.duplicates)}/s`} color={sim.duplicates > 0.5 ? '#ff3b4e' : '#2ecc71'} sub="duplicate debits" />
        <Stat label="Left pending" value={pc(sim.pendingShare)} color={sim.pendingShare < 0.02 ? '#2ecc71' : sim.pendingShare < 0.1 ? '#f5c542' : '#ff3b4e'} sub={`${fmt(sim.pendingRate)}/s`} />
        <Stat label="Alerts on time" value={pc(sim.confirm)} color={pctColor(sim.confirm)} sub="receipts & shop alerts" />
        <Stat label="Reads / sec" value={fmt(sim.reads)} sub="status + history" />
      </div>

      <div className="sparks">
        <div><span>Time to result</span><Sparkline data={history.latency} max={8000} color="#4cc9f0" /></div>
        <div><span>Not succeeded</span><Sparkline data={history.fail} max={100} color="#ff3b4e" /></div>
      </div>

      <AnimatePresence mode="wait">
        {b ? (
          <motion.div key={b.id} className="hint warn" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <strong>🚧 {b.fix ? 'Bottleneck' : 'Outside your control'}: {b.id.toUpperCase()}</strong>
            <p>{b.text}</p>
            {b.fix && <button className="btn small" onClick={() => onApplyFix(b.fix)}>Apply fix → {fixLabel(b.fix)}</button>}
          </motion.div>
        ) : (
          <motion.div key="ok" className="hint good" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <strong>✅ All components healthy</strong>
            <p>Try the “Festival” preset, then the “Slow bank” preset. The second one cannot be fixed by adding servers alone.</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
