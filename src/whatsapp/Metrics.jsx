import { motion, AnimatePresence } from 'framer-motion';
import Sparkline from '../components/Sparkline.jsx';
import { fmt } from '../sim/netflix.js';

const STATUS = {
  smooth: { text: 'Messages flowing', color: '#2ecc71', icon: '✓✓' },
  buffering: { text: 'Delays & drops', color: '#f5c542', icon: '⏳' },
  down: { text: 'Service degraded badly', color: '#ff3b4e', icon: '⚠' },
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

export default function Metrics({ sim, history, onApplyFix }) {
  const st = STATUS[sim.status];
  const pc = (p) => `${(p * 100).toFixed(p > 0.999 ? 0 : 1)}%`;
  return (
    <div className="panel metrics">
      <div className="status" style={{ '--c': st.color }}>
        <motion.span key={sim.status} className="status-dot" initial={{ scale: 0.4 }} animate={{ scale: 1 }}>{st.icon}</motion.span>
        <div>
          <div className="status-title">{st.text}</div>
          <div className="status-sub">What users experience right now</div>
        </div>
      </div>

      <div className="stats">
        <Stat label="Messages delivered" value={pc(sim.success)} color={pctColor(sim.success)} />
        <Stat label="Avg latency" value={`${Math.round(sim.latency)} ms`} color={sim.latency < 150 ? '#2ecc71' : sim.latency < 400 ? '#f5c542' : '#ff3b4e'} />
        <Stat label="Sends / sec" value={fmt(sim.S)} sub="messages from users" />
        <Stat label="Fan-out" value={`×${sim.amplification.toFixed(1)}`} sub="deliveries per send" />
        <Stat label="Media OK" value={pc(sim.passes.blob)} color={pctColor(sim.passes.blob)} sub={`${sim.blobLoad.toFixed(sim.blobLoad < 10 ? 1 : 0)} Gbps`} />
        <Stat label="Calls OK" value={pc(sim.passes.relay)} color={pctColor(sim.passes.relay)} sub={`${fmt(sim.callers)} callers`} />
      </div>

      <div className="sparks">
        <div><span>Latency</span><Sparkline data={history.latency} max={600} color="#4cc9f0" /></div>
        <div><span>Undelivered</span><Sparkline data={history.fail} max={100} color="#ff3b4e" /></div>
      </div>

      <AnimatePresence mode="wait">
        {sim.bottleneck ? (
          <motion.div key={sim.bottleneck.id} className="hint warn" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <strong>🚧 Bottleneck: {sim.bottleneck.id.toUpperCase()}</strong>
            <p>{sim.bottleneck.text}</p>
            <button className="btn small" onClick={() => onApplyFix(sim.bottleneck.fix)}>Apply fix → set to {sim.bottleneck.fix.value}</button>
          </motion.div>
        ) : (
          <motion.div key="ok" className="hint good" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <strong>✅ All components healthy</strong>
            <p>Try a bigger group size, more devices per user, or the “Big event” preset — then watch fan-out hit the chat tier.</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
