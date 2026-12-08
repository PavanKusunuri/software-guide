import { motion } from 'framer-motion';
import { LIMITS, CAP, PRESETS } from './sim.js';
import { fmt } from '../sim/netflix.js';

const LOG_MIN = Math.log10(LIMITS.tps[0]);
const LOG_MAX = Math.log10(LIMITS.tps[1]);
const toPos = (v) => ((Math.log10(v) - LOG_MIN) / (LOG_MAX - LOG_MIN)) * 100;
const fromPos = (p) => {
  const raw = Math.pow(10, LOG_MIN + (p / 100) * (LOG_MAX - LOG_MIN));
  const mag = Math.pow(10, Math.floor(Math.log10(raw)) - 1);
  return Math.round(raw / mag) * mag;
};
const stepFor = (v) => (v < 10 ? 1 : v < 50 ? 5 : v < 200 ? 10 : 50);

function Server({ icon, label, hint, value, min, max, onChange, disabled, note }) {
  const st = stepFor(value);
  return (
    <div className={`ctl ${disabled ? 'disabled' : ''}`}>
      <div className="ctl-head">
        <span className="ctl-label"><span className="ctl-icon">{icon}</span>{label}</span>
        <div className="stepper">
          <button disabled={disabled || value <= min} onClick={() => onChange(Math.max(min, value - st))} aria-label={`Remove ${label}`}>−</button>
          <motion.b key={value} initial={{ y: -8, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>{value}</motion.b>
          <button disabled={disabled || value >= max} onClick={() => onChange(Math.min(max, value + st))} aria-label={`Add ${label}`}>+</button>
        </div>
      </div>
      <input type="range" min={min} max={max} value={value} disabled={disabled} aria-label={label} onChange={(e) => onChange(+e.target.value)} />
      <div className="ctl-hint">{hint}{note && <span className="ctl-suffix"> · {note}</span>}</div>
    </div>
  );
}

function Knob({ icon, label, value, unit = '', min, max, step = 1, onChange, hint }) {
  return (
    <div className="ctl compact">
      <div className="ctl-head">
        <span className="ctl-label"><span className="ctl-icon">{icon}</span>{label}</span>
        <b className="knob-val">{value}{unit}</b>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} aria-label={label} onChange={(e) => onChange(+e.target.value)} />
      {hint && <div className="ctl-hint">{hint}</div>}
    </div>
  );
}

function Toggle({ checked, onChange, children }) {
  return (
    <label className="toggle">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="track"><span className="thumb" /></span>
      <span>{children}</span>
    </label>
  );
}

export default function Controls({ cfg, setCfg, autoscale, setAutoscale, onChaos, onOutage, onReset }) {
  const set = (k) => (v) => setCfg((c) => ({ ...c, [k]: v }));
  const apply = (s) => setCfg((c) => ({ ...c, ...s }));
  const server = (key, icon, label, hint, extra) => (
    <Server icon={icon} label={label} value={cfg[key]} min={LIMITS[key][0]} max={LIMITS[key][1]} onChange={set(key)} hint={hint} {...extra} />
  );
  return (
    <div className="panel controls">
      <h3>🎛️ Control Room</h3>
      <div className="ctl-section">Traffic</div>

      <div className="ctl viewers">
        <div className="ctl-head">
          <span className="ctl-label"><span className="ctl-icon">💳</span>Payments / second</span>
          <motion.b className="big" key={cfg.tps} initial={{ scale: 1.25 }} animate={{ scale: 1 }}>{fmt(cfg.tps)}</motion.b>
        </div>
        <input type="range" min="0" max="100" step="0.5" value={toPos(cfg.tps)} aria-label="Payments per second" onChange={(e) => set('tps')(fromPos(+e.target.value))} />
        <div className="chips">
          {PRESETS.map((p) => <button key={p.label} className="chip" onClick={() => apply(p.set)}>{p.label}</button>)}
        </div>
      </div>

      <Knob icon="🏪" label="Payments to shops" value={cfg.merchantPct} unit="%" min={0} max={100} onChange={set('merchantPct')} />
      <Knob icon="👀" label="Reads per payment" value={cfg.reads} min={1} max={30} onChange={set('reads')} hint="status polls + history views" />
      <Knob icon="👆" label="Retries / double taps" value={cfg.retryPct} unit="%" min={0} max={50} onChange={set('retryPct')} />
      <Knob icon="🐢" label="Traffic on a slow bank" value={cfg.slowShare} unit="%" min={0} max={60} onChange={set('slowShare')} />
      <Knob icon="⏱️" label="That bank answers in" value={cfg.slowSecs} unit=" s" min={1} max={40} onChange={set('slowSecs')} hint="above 15 s the outcome is unknown → pending" />

      <div className="ctl-section">Safety nets</div>
      <Toggle checked={cfg.idem} onChange={set('idem')}>Idempotency keys</Toggle>
      <Toggle checked={cfg.breaker} onChange={set('breaker')}>Circuit breaker per bank</Toggle>
      <Toggle checked={cfg.push} onChange={set('push')}>Push result to app (poll less)</Toggle>

      <div className="ctl-section">Infrastructure</div>
      {server('edge', '🚪', 'API-edge nodes', `${fmt(CAP.edge)} req/s each (assumed)`)}
      {server('pay', '⚙️', 'Payment instances', `${fmt(CAP.pay)} pay/s · ${fmt(CAP.slots)} in flight (assumed)`, { disabled: autoscale, note: autoscale ? 'autoscaling' : null })}
      <Toggle checked={autoscale} onChange={setAutoscale}>Autoscale payment instances</Toggle>
      {server('risk', '🛡️', 'Risk-engine nodes', `${fmt(CAP.risk)} scores/s each (assumed)`)}
      {server('store', '🗄️', 'Txn-store nodes', `${fmt(CAP.store)} ops/s each (assumed)`)}
      {server('bus', '📨', 'Event brokers', `${fmt(CAP.bus)} events/s each (assumed)`)}
      {server('notify', '🔔', 'Notify workers', `${fmt(CAP.notify)} msgs/s each (assumed)`)}
      {server('recon', '⏳', 'Status-check workers', `${fmt(CAP.recon)} checks/s each (assumed)`)}

      <div className="btn-row">
        <button className="btn danger" onClick={onChaos}>🐒 Kill a server</button>
        <button className="btn danger" onClick={onOutage}>🌩️ Lose a data centre</button>
      </div>
      <div className="btn-row">
        <button className="btn ghost" onClick={onReset}>↺ Reset</button>
      </div>
    </div>
  );
}
