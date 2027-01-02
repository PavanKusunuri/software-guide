import { motion, AnimatePresence } from 'framer-motion';
import Sparkline from '../components/Sparkline.jsx';
import { fmt, fmtTime, space } from './sim.js';

const STATUS = {
  smooth: { text: 'Everything works', color: '#2ecc71', icon: '✓' },
  slow: { text: 'Degraded', color: '#f5c542', icon: '⏳' },
  down: { text: 'Users are hitting errors', color: '#ff3b4e', icon: '⚠' },
};

const tone = (p) => (p >= 0.995 ? '#2ecc71' : p >= 0.9 ? '#f5c542' : '#ff3b4e');
const pc = (p) => (p >= 0.9995 ? '100%' : `${(Math.floor(p * 1000) / 10).toFixed(1)}%`);

// What a person using the service can actually do right now.
function Impact({ icon, label, value, color, note }) {
  return (
    <div className="us-impact" style={{ '--c': color }}>
      <span className="us-impact-icon">{icon}</span>
      <div>
        <small>{label}</small>
        <b>{value}</b>
        <em>{note}</em>
      </div>
    </div>
  );
}

export default function Metrics({ cfg, st, sim, history, diagnosis, onFix }) {
  const s = STATUS[sim.status];
  const usedShare = sim.stored / space(cfg.length);
  const uncounted = cfg.analytics === 'off';
  const late = sim.countDelay > 5;

  return (
    <div className="panel us-metrics">
      <div className="us-statusrow">
        <div className="status" style={{ '--c': s.color }}>
          <motion.span key={sim.status} className="status-dot" initial={{ scale: 0.4 }} animate={{ scale: 1 }}>{s.icon}</motion.span>
          <div>
            <div className="status-title">{s.text}</div>
            <div className="status-sub">{pc(sim.redirectOk)} of clicks reach their page</div>
          </div>
        </div>
        <div className="sparks">
          <div><span>Redirect time</span><Sparkline data={history.latency} max={500} color="#4cc9f0" /></div>
          <div><span>Failed clicks</span><Sparkline data={history.fail} max={100} color="#ff3b4e" /></div>
        </div>
      </div>

      <div className="us-impacts">
        <Impact icon="🔗" label="Open a short link" value={pc(sim.redirectOk)} color={tone(sim.redirectOk)}
          note={st.dnsDown ? (cfg.code === 301 ? 'only browser copies work' : 'nothing resolves') : st.viral > 0 ? 'one link is viral' : `${fmt(sim.clicks)} clicks/s`} />
        <Impact icon="✂️" label="Make a new link" value={pc(sim.createOk)} color={tone(sim.createOk)}
          note={st.dnsDown ? 'nothing resolves' : sim.full ? 'no codes left' : sim.keyOk === 0 ? 'no IDs available' : sim.failingOver ? 'failover in progress' : st.spam > 0 ? 'bot attack' : `${fmt(sim.newLinks)} a second`} />
        <Impact icon="⏱️" label="Redirect time" value={st.dnsDown ? '—' : `${Math.round(sim.latency)} ms`} color={st.dnsDown ? '#ff3b4e' : sim.latency <= 150 ? '#2ecc71' : '#f5c542'} note="average, including network" />
        <Impact icon="📊" label="Clicks counted" value={uncounted ? 'off' : pc(sim.counted)}
          color={uncounted ? '#9aa4b8' : sim.countDelay > 60 ? '#ff3b4e' : sim.counted < 0.995 || late ? '#f5c542' : '#2ecc71'}
          note={uncounted ? 'not measured' : late ? `${fmtTime(sim.countDelay)} behind` : cfg.code === 301 ? 'repeat clicks unseen' : cfg.analytics === 'inline' ? 'written during the click' : 'up to date'} />
        <Impact icon="⚡" label="Cache hit rate" value={!cfg.cache ? 'off' : st.dnsDown ? '—' : pc(sim.hit)} color={!cfg.cache || st.dnsDown ? '#9aa4b8' : sim.hit >= 0.9 ? '#2ecc71' : '#f5c542'}
          note={!cfg.cache ? 'every click reads the database' : st.warm < 0.99 ? 'refilling' : 'warm'} />
        <Impact icon="🔤" label="Codes used in 5 years" value={usedShare >= 1 ? 'all' : usedShare < 0.001 ? '<0.1%' : pc(usedShare)}
          color={usedShare >= 1 ? '#ff3b4e' : usedShare > 0.05 ? '#f5c542' : '#2ecc71'} note={`${fmt(sim.stored)} of ${fmt(space(cfg.length))}`} />
      </div>

      <AnimatePresence mode="wait">
        {diagnosis ? (
          <motion.div key={diagnosis.title} className="hint warn" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <strong>🚧 {diagnosis.title}</strong>
            <p>{diagnosis.text}</p>
            {diagnosis.fix && <button className="btn small" onClick={() => onFix(diagnosis.fix)}>Apply fix → {diagnosis.fix.label}</button>}
          </motion.div>
        ) : (
          <motion.div key="ok" className="hint good" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <strong>✅ No bottleneck</strong>
            <p>Now break something: click a small square in the diagram, start a viral link, or drag “Redirects per day” up.</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
