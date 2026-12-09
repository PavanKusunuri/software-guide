import { motion, AnimatePresence } from 'framer-motion';
import Sparkline from '../components/Sparkline.jsx';
import { fmt, fmtTime } from './sim.js';

const STATUS = {
  smooth: { text: 'Everything works', color: '#2ecc71', icon: '✓' },
  slow: { text: 'Degraded', color: '#f5c542', icon: '⏳' },
  down: { text: 'Users are hitting errors', color: '#ff3b4e', icon: '⚠' },
};

const tone = (p) => (p >= 0.995 ? '#2ecc71' : p >= 0.9 ? '#f5c542' : '#ff3b4e');
const pc = (p) => (p >= 0.9995 ? '100%' : `${(Math.floor(p * 1000) / 10).toFixed(1)}%`);

// What a person using the app can actually do right now.
function Impact({ icon, label, value, color, note, was }) {
  return (
    <div className="ig-impact" style={{ '--c': color }}>
      <span className="ig-impact-icon">{icon}</span>
      <div>
        <small>{label}</small>
        <b>{value}</b>
        <em>{note}</em>
        {was && <em className="ig-was">if nothing were broken: {was}</em>}
      </div>
    </div>
  );
}

export default function Metrics({ cfg, sim, healthy, history, diagnosis, onFix }) {
  const s = STATUS[sim.status];
  const unreachable = sim.success === 0;
  const late = sim.fanDelay > 5;
  const processing = sim.mediaDelay > 5;
  const noPosts = sim.writeOk === 0; // nothing can be posted, so delivery times would be meaningless
  // only mention the healthy figure where breaking something actually changed it
  const was = (worse, text) => (healthy && worse ? text : null);

  return (
    <div className="panel ig-metrics">
      <div className="ig-statusrow">
        <div className="status" style={{ '--c': s.color }}>
          <motion.span key={sim.status} className="status-dot" initial={{ scale: 0.4 }} animate={{ scale: 1 }}>{s.icon}</motion.span>
          <div>
            <div className="status-title">{s.text}</div>
            <div className="status-sub">{pc(sim.success)} of requests succeed</div>
          </div>
        </div>
        <div className="sparks">
          <div><span>Feed latency</span><Sparkline data={history.latency} max={1000} color="#4cc9f0" /></div>
          <div><span>Failed requests</span><Sparkline data={history.fail} max={100} color="#ff3b4e" /></div>
        </div>
      </div>

      <div className="ig-impacts">
        <Impact icon="🏠" label="Open the feed" value={pc(sim.feedOk)} color={tone(sim.feedOk)}
          was={was(healthy && (sim.feedOk < healthy.feedOk - 0.001 || sim.latency > healthy.latency * 1.15), healthy && `${pc(healthy.feedOk)}, ${Math.round(healthy.latency)} ms`)}
          note={unreachable ? 'nothing loads' : `${Math.round(sim.latency)} ms${sim.latency >= 10000 ? '+ (timeouts)' : ''}`} />
        <Impact icon="❤️" label="Like, comment, post" value={pc(sim.writeOk)} color={tone(sim.writeOk)}
          was={was(healthy && sim.writeOk < healthy.writeOk - 0.001, healthy && pc(healthy.writeOk))}
          note={noPosts ? 'nothing gets through' : sim.failingOver ? 'failover in progress' : `upload answers in ${sim.uploadS.toFixed(1)} s`} />
        <Impact icon="🖼️" label="Photos & video load" value={pc(sim.mediaOk)} color={tone(sim.mediaOk)}
          was={was(healthy && sim.mediaOk < healthy.mediaOk - 0.001, healthy && pc(healthy.mediaOk))}
          note={cfg.cdn ? 'served via CDN' : 'from your own servers'} />
        <Impact icon="🕒" label="Followers see a new post" value={noPosts ? '—' : cfg.fanout === 'pull' ? 'on open' : !isFinite(sim.fanDelay) ? 'stalled' : late ? `+${fmtTime(sim.fanDelay)}` : 'in seconds'}
          color={noPosts || sim.fanDelay > 60 ? '#ff3b4e' : late ? '#f5c542' : '#2ecc71'}
          note={noPosts ? 'there are no new posts' : cfg.fanout === 'pull' ? 'built when they look' : late ? (cfg.queue ? 'queue is behind' : 'delivery is behind') : 'delivery is keeping up'} />
        <Impact icon="🎞️" label="Your upload is viewable" value={noPosts ? '—' : !isFinite(sim.mediaDelay) ? 'stalled' : processing ? `+${fmtTime(sim.mediaDelay)}` : 'in seconds'}
          color={noPosts || sim.mediaDelay > 60 ? '#ff3b4e' : processing ? '#f5c542' : '#2ecc71'}
          note={noPosts ? 'uploads are failing' : cfg.queue ? 'processed in background' : 'processed while you wait'} />
        <Impact icon="🧠" label="Feed order" value={unreachable ? '—' : !cfg.ranking ? 'newest' : sim.ranked >= 0.99 ? 'ranked' : sim.ranked <= 0 ? 'newest' : `${Math.round(sim.ranked * 100)}% ranked`}
          color={unreachable ? '#ff3b4e' : !cfg.ranking || sim.ranked >= 0.9 ? '#2ecc71' : '#f5c542'}
          note={unreachable ? 'nothing loads' : !cfg.ranking ? 'no ranking in this design' : sim.ranked < 0.99 ? 'fallback in use' : `${fmt(sim.rankDemand)} rankings/s`} />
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
            <p>Now break something: click a small square in the diagram, or drag “Daily users” up without adding servers.</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
