import { motion } from 'framer-motion';
import { COST, LIMITS, CAP, fmt } from '../sim/netflix.js';

const LOG_MIN = Math.log10(LIMITS.viewers[0]);
const LOG_MAX = Math.log10(LIMITS.viewers[1]);
const toPos = (v) => ((Math.log10(v) - LOG_MIN) / (LOG_MAX - LOG_MIN)) * 100;
const fromPos = (p) => {
  const raw = Math.pow(10, LOG_MIN + (p / 100) * (LOG_MAX - LOG_MIN));
  const mag = Math.pow(10, Math.floor(Math.log10(raw)) - 1);
  return Math.round(raw / mag) * mag;
};

function Row({ icon, label, hint, value, min, max, onChange, disabled, suffix, id, onFocusRow }) {
  return (
    <div className={`ctl ${disabled ? 'disabled' : ''}`} onMouseEnter={() => onFocusRow?.(id)}>
      <div className="ctl-head">
        <span className="ctl-label"><span className="ctl-icon">{icon}</span>{label}</span>
        <div className="stepper">
          <button disabled={disabled || value <= min} onClick={() => onChange(Math.max(min, value - 1))} aria-label={`Remove ${label}`}>−</button>
          <motion.b key={value} initial={{ y: -8, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>{value}</motion.b>
          <button disabled={disabled || value >= max} onClick={() => onChange(Math.min(max, value + 1))} aria-label={`Add ${label}`}>+</button>
        </div>
      </div>
      <input type="range" min={min} max={max} value={value} disabled={disabled} onChange={(e) => onChange(+e.target.value)} />
      <div className="ctl-hint">{hint}{suffix && <span className="ctl-suffix"> · {suffix}</span>}</div>
    </div>
  );
}

export default function Controls({ cfg, setCfg, autoscale, setAutoscale, onChaos, onReset, onFocus }) {
  const set = (k) => (v) => setCfg((c) => ({ ...c, [k]: v }));
  return (
    <div className="panel controls">
      <h3>🎛️ Control Room</h3>

      <div className="ctl viewers">
        <div className="ctl-head">
          <span className="ctl-label"><span className="ctl-icon">👥</span>Concurrent viewers</span>
          <motion.b className="big" key={cfg.viewers} initial={{ scale: 1.25 }} animate={{ scale: 1 }}>{fmt(cfg.viewers)}</motion.b>
        </div>
        <input type="range" min="0" max="100" step="0.5" value={toPos(cfg.viewers)} onChange={(e) => set('viewers')(fromPos(+e.target.value))} />
        <div className="chips">
          {[1e4, 1e5, 1e6, 5e6].map((v) => (
            <button key={v} className={`chip ${cfg.viewers === v ? 'on' : ''}`} onClick={() => set('viewers')(v)}>{fmt(v)}</button>
          ))}
        </div>
      </div>

      <Row id="api" icon="🖥️" label="API servers" value={cfg.api} min={LIMITS.api[0]} max={LIMITS.api[1]} onChange={set('api')} disabled={autoscale} onFocusRow={onFocus}
        hint={`${fmt(CAP.api)} req/s each · $${COST.api}/hr`} suffix={autoscale ? 'autoscaling' : null} />
      <label className="toggle">
        <input type="checkbox" checked={autoscale} onChange={(e) => setAutoscale(e.target.checked)} />
        <span className="track"><span className="thumb" /></span>
        <span>Autoscale API servers</span>
      </label>
      <Row id="cache" icon="⚡" label="Cache nodes" value={cfg.cache} min={LIMITS.cache[0]} max={LIMITS.cache[1]} onChange={set('cache')} onFocusRow={onFocus}
        hint={`${fmt(CAP.cache)} ops/s each · more nodes = higher hit ratio · $${COST.cache}/hr`} />
      <Row id="db" icon="🗄️" label="Database nodes" value={cfg.db} min={LIMITS.db[0]} max={LIMITS.db[1]} onChange={set('db')} onFocusRow={onFocus}
        hint={`${fmt(CAP.db)} queries/s each · $${COST.db}/hr`} />
      <Row id="cdn" icon="🌍" label="CDN appliances" value={cfg.cdn} min={LIMITS.cdn[0]} max={LIMITS.cdn[1]} onChange={set('cdn')} onFocusRow={onFocus}
        hint={`${CAP.cdn} Gbps each · $${COST.cdn}/hr`} />

      <div className="btn-row">
        <button className="btn danger" onClick={onChaos}>🐒 Chaos Monkey</button>
        <button className="btn ghost" onClick={onReset}>↺ Reset</button>
      </div>
    </div>
  );
}
