import { motion, AnimatePresence } from 'framer-motion';
import Sparkline from '../components/Sparkline.jsx';
import { fmtMoney, fmtMin, fmtPct, BILL_TARGET } from './sim.js';

const STATUS = {
  smooth: { text: 'Playing smoothly', color: '#2ecc71', icon: '▶' },
  slow: { text: 'Degraded', color: '#f5c542', icon: '⏳' },
  down: { text: 'Outage', color: '#ff3b4e', icon: '⚠' },
};

function Stat({ label, value, sub, color }) {
  return (
    <div className="stat">
      <span className="stat-label">{label}</span>
      <span className="stat-value" style={{ color }}>{value}</span>
      {sub && <span className="stat-sub">{sub}</span>}
    </div>
  );
}

const tone = (good, bad) => (good ? '#2ecc71' : bad ? '#ff3b4e' : '#f5c542');
const PARTS = [['bandwidth', 'Bandwidth', '#ff4d57'], ['servers', 'Servers', '#4cc9f0'], ['storage', 'New storage', '#f5c542']];

export default function Metrics({ sim, history, onApplyFix }) {
  const st = STATUS[sim.status];
  const { cost } = sim;
  return (
    <div className="panel metrics">
      <div className="status" style={{ '--c': st.color }}>
        <motion.span key={sim.status} className="status-dot" initial={{ scale: 0.4 }} animate={{ scale: 1 }}>{st.icon}</motion.span>
        <div>
          <div className="status-title">{st.text}</div>
          <div className="status-sub">What users experience right now</div>
        </div>
      </div>

      <div className="stats yt-stats">
        <Stat label="Video delivered" value={fmtPct(sim.videoOk)} color={tone(sim.videoOk >= 0.995, sim.videoOk < 0.9)} sub={sim.qualityDrop > 0.01 ? 'at reduced quality' : `${Math.round(sim.offload * 100)}% from caches`} />
        <Stat label="Pages loading" value={fmtPct(sim.pageOk)} color={tone(sim.pageOk >= 0.99, sim.pageOk < 0.9)} sub={`${Math.round(sim.latency)} ms`} />
        <Stat label="Video start" value={`${(sim.startup / 1000).toFixed(1)} s`} color={tone(sim.startup < 900, sim.startup > 1800)} />
        <Stat label="Replica lag" value={`${Math.round(sim.replicaLag)} s`} color={tone(sim.replicaLag < 1, sim.replicaLag > 30)} sub="new comment visible after" />
        <Stat label="New video live in" value={fmtMin(sim.publishMin)} color={tone(sim.publishMin <= 15, sim.publishMin > 60)} />
        <Stat label="Bill per month" value={fmtMoney(cost.total)} sub="if this load ran all month" />
      </div>

      <div className="sparks">
        <div><span>Failed requests</span><Sparkline data={history.fail} max={100} color="#ff3b4e" /></div>
        <div><span>Video start time</span><Sparkline data={history.start} max={4000} color="#4cc9f0" /></div>
      </div>

      <div className="yt-bill">
        <div className="yt-billbar" role="img" aria-label={PARTS.map(([k, l]) => `${l} ${fmtMoney(cost[k])}`).join(', ')}>
          {PARTS.map(([k, , color]) => <i key={k} style={{ width: `${(cost[k] / cost.total) * 100}%`, background: color }} />)}
        </div>
        <div className="yt-billkey">
          {PARTS.map(([k, label, color]) => <span key={k}><i style={{ background: color }} />{label} <b>{fmtMoney(cost[k])}</b></span>)}
          <span className="yt-muted">Teaching prices, not Google’s. “Cut the bill” target: {fmtMoney(BILL_TARGET)}</span>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {sim.bottleneck ? (
          <motion.div key={sim.bottleneck.name} className="hint warn" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <strong>🚧 Bottleneck: {sim.bottleneck.name}</strong>
            <p>{sim.bottleneck.text}</p>
            <button className="btn small" onClick={() => onApplyFix(sim.bottleneck.fix)}>Apply fix → {sim.bottleneck.fix.label}</button>
          </motion.div>
        ) : (
          <motion.div key="ok" className="hint good" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <strong>✅ No component is overloaded</strong>
            <p>Push the viewer slider up until something turns red, or take a server down in the server room.</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
