import { motion, AnimatePresence } from 'framer-motion';
import Sparkline from '../components/Sparkline.jsx';
import { fmt } from '../sim/netflix.js';
import { fmtTime } from './sim.js';

const STATUS = {
  smooth: { text: 'Booking smoothly', color: '#2ecc71', icon: '🎟' },
  slow: { text: 'Slow & flaky', color: '#f5c542', icon: '⏳' },
  down: { text: 'Bookings failing', color: '#ff3b4e', icon: '⚠' },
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

export default function Metrics({ cfg, sim, history, onApplyFix }) {
  const st = STATUS[sim.status];
  const queueing = cfg.room && sim.turnedToQueue > 0;
  return (
    <div className="panel metrics">
      <div className="status" style={{ '--c': st.color }}>
        <motion.span key={sim.status} className="status-dot" initial={{ scale: 0.4 }} animate={{ scale: 1 }}>{st.icon}</motion.span>
        <div>
          <div className="status-title">{st.text}</div>
          <div className="status-sub">What buyers experience right now</div>
        </div>
      </div>

      <div className="stats">
        <Stat label="Bookings OK" value={pc(sim.success)} color={pctColor(sim.success)} sub={`browsing ${pc(sim.browseOk)}`} />
        <Stat label="Hold latency" value={`${Math.round(sim.latency)} ms`} color={sim.latency < 200 ? '#2ecc71' : sim.latency < 400 ? '#f5c542' : '#ff3b4e'} />
        <Stat label="Confirmed / sec" value={fmt(sim.confirmed)} sub="paid and ticketed" />
        <Stat label="“Seat taken”" value={`${Math.round(sim.conflictRate * 100)}%`} sub="a correct answer, not an error" />
        <Stat label="Hot show sells out" value={fmtTime(sim.selloutS)} sub={`${fmt(cfg.hotSeats)} seats`} />
        <Stat label="Queue wait" value={queueing ? fmtTime(sim.waitS) : cfg.room ? 'none' : 'no queue'} color={queueing ? '#f5c542' : undefined} sub={queueing ? 'to admit this minute’s crowd' : cfg.room ? 'demand below admit rate' : 'waiting room off'} />
      </div>

      <div className="sparks">
        <div><span>Latency</span><Sparkline data={history.latency} max={600} color="#4cc9f0" /></div>
        <div><span>Failed bookings</span><Sparkline data={history.fail} max={100} color="#ff3b4e" /></div>
      </div>

      <AnimatePresence mode="wait">
        {sim.bottleneck ? (
          <motion.div key={sim.bottleneck.name} className="hint warn" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <strong>🚧 Bottleneck: {sim.bottleneck.name}</strong>
            <p>{sim.bottleneck.text}</p>
            <button className="btn small" onClick={() => onApplyFix(sim.bottleneck.fix.patch)}>Apply fix → {sim.bottleneck.fix.label}</button>
          </motion.div>
        ) : (
          <motion.div key="ok" className="hint good" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <strong>✅ All components healthy</strong>
            <p>
              {queueing
                ? `The queue is protecting the system. About ${fmt((sim.buyers * cfg.hotPct) / 100)} people want the hot show this minute and it has ${fmt(cfg.hotSeats)} seats, so be honest with them about their chances.`
                : 'Try the “Concert drop” preset, then see why adding servers alone cannot save one hot show.'}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
