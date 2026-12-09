import { motion, AnimatePresence } from 'framer-motion';
import Sparkline from '../components/Sparkline.jsx';
import { fmt } from '../sim/netflix.js';

const STATUS = {
  smooth: { text: 'Rides flowing', color: '#2ecc71', icon: '🚗' },
  slow: { text: 'Degraded', color: '#f5c542', icon: '⏳' },
  down: { text: 'Rides failing', color: '#ff3b4e', icon: '⚠' },
};
const PARTS = [['compute', 'Services', '#4cc9f0'], ['data', 'Database + event log', '#f5c542'], ['region', 'Standby region', '#ff4d57']];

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
const pc = (p) => `${(p * 100).toFixed(p > 0.9995 || p < 0.0005 ? 0 : 1)}%`;
const money = (v) => `$${fmt(v)}`;

export default function Metrics({ sim, history, onApplyFix }) {
  const st = STATUS[sim.status];
  const perTrip = isFinite(sim.perTrip) ? `$${sim.perTrip < 0.01 ? sim.perTrip.toFixed(4) : sim.perTrip.toFixed(2)} per trip` : 'no trips';
  return (
    <div className="panel metrics">
      <div className="status" style={{ '--c': st.color }}>
        <motion.span key={sim.status} className="status-dot" initial={{ scale: 0.4 }} animate={{ scale: 1 }}>{st.icon}</motion.span>
        <div>
          <div className="status-title">{st.text}</div>
          <div className="status-sub">What riders experience right now</div>
        </div>
      </div>

      <div className="stats">
        <Stat label="Requests handled" value={pc(sim.success)} color={tone(sim.success >= 0.995, sim.success < 0.95)} sub={`${fmt(sim.lostPerMin)} fail / min`} />
        <Stat label="Got a car" value={pc(sim.gotRide)} color={tone(sim.gotRide >= 0.9, sim.gotRide < 0.7)} sub={sim.surgeX > 1.01 ? `surge ×${sim.surgeX.toFixed(1)}` : 'normal fares'} />
        <Stat label="Time to match" value={`${sim.timeToMatch.toFixed(1)} s`} sub={`${sim.matched < 10 ? sim.matched.toFixed(1) : fmt(sim.matched)} trips / sec`} />
        <Stat label="Pickup wait" value={`${sim.pickupMin.toFixed(1)} min`} color={tone(sim.pickupMin <= 5.2, sim.pickupMin > 6.5)} sub="driver’s drive to you" />
        <Stat label="API latency" value={`${Math.round(sim.latency)} ms`} color={tone(sim.latency < 250, sim.latency > 600)} />
        <Stat label="Bill per month" value={money(sim.monthly)} sub={perTrip} />
      </div>

      <div className="sparks">
        <div><span>Failed requests</span><Sparkline data={history.fail} max={100} color="#ff3b4e" /></div>
        <div><span>Latency</span><Sparkline data={history.latency} max={800} color="#4cc9f0" /></div>
      </div>

      <div className="ub-bill">
        <div className="ub-billbar" role="img" aria-label={PARTS.map(([k, l]) => `${l} ${money(sim.cost[k])}`).join(', ')}>
          {PARTS.map(([k, , color]) => <i key={k} style={{ width: `${(sim.cost[k] / sim.monthly) * 100}%`, background: color }} />)}
        </div>
        <div className="ub-billkey">
          {PARTS.map(([k, label, color]) => <span key={k}><i style={{ background: color }} />{label} <b>{money(sim.cost[k])}</b></span>)}
          <span className="ub-muted">Teaching prices, not Uber’s.</span>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {sim.bottleneck ? (
          <motion.div key={sim.bottleneck.name} className="hint warn" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <strong>🚧 Bottleneck: {sim.bottleneck.name}</strong>
            <p>{sim.bottleneck.text}</p>
            {sim.bottleneck.fix && <button className="btn small" onClick={() => onApplyFix(sim.bottleneck.fix.patch)}>Apply fix → {sim.bottleneck.fix.label}</button>}
          </motion.div>
        ) : (
          <motion.div key="ok" className="hint good" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <strong>✅ No component is overloaded</strong>
            <p>{sim.gotRide < 0.9
              ? 'The software is fine, yet many riders get no car: there are not enough drivers. No server fixes that. Try surge pricing or more drivers.'
              : 'Push the riders slider up until something turns red, or take a server down in the server room.'}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
