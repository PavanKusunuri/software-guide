import { motion, AnimatePresence } from 'framer-motion';
import Sparkline from './Sparkline.jsx';
import { fmt } from '../sim/netflix.js';

const STATUS = {
  smooth: { text: 'Playing smoothly', color: '#2ecc71', icon: '▶' },
  buffering: { text: 'Buffering…', color: '#f5c542', icon: '⏳' },
  down: { text: 'Service down', color: '#ff3b4e', icon: '⚠' },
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

export default function Metrics({ sim, history, onApplyFix }) {
  const st = STATUS[sim.status];
  const successPct = sim.success * 100;
  return (
    <div className="panel metrics">
      <div className="status" style={{ '--c': st.color }}>
        <motion.span key={sim.status} className="status-dot" initial={{ scale: 0.4 }} animate={{ scale: 1 }}>{st.icon}</motion.span>
        <div>
          <div className="status-title">{st.text}</div>
          <div className="status-sub">What a viewer sees right now</div>
        </div>
      </div>

      <div className="stats">
        <Stat label="Requests OK" value={`${successPct.toFixed(successPct > 99.9 ? 0 : 1)}%`} color={successPct > 99 ? '#2ecc71' : successPct > 90 ? '#f5c542' : '#ff3b4e'} />
        <Stat label="Avg latency" value={`${Math.round(sim.latency)} ms`} color={sim.latency < 150 ? '#2ecc71' : sim.latency < 400 ? '#f5c542' : '#ff3b4e'} />
        <Stat label="Cache hit" value={`${Math.round(sim.hitRatio * 100)}%`} />
        <Stat label="Video start" value={sim.startDelay ? `${(sim.startDelay / 1000).toFixed(1)} s` : '—'} color={sim.startDelay < 1500 ? '#2ecc71' : '#f5c542'} />
        <Stat label="Bandwidth" value={`${fmt(sim.demand)} Gbps`} />
        <Stat label="Cost" value={`$${Math.round(sim.cost)}/hr`} sub={`$${((sim.cost / Math.max(sim.viewers, 1)) * 1000).toFixed(2)} per 1K viewers`} />
      </div>

      <div className="sparks">
        <div><span>Latency</span><Sparkline data={history.latency} max={600} color="#4cc9f0" /></div>
        <div><span>Failed requests</span><Sparkline data={history.fail} max={100} color="#ff3b4e" /></div>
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
            <p>Try raising viewers, or unleash the Chaos Monkey to test resilience.</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
