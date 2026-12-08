import { motion } from 'framer-motion';
import { LIMITS, CAP, PRESETS } from './sim.js';
import { fmt } from '../sim/netflix.js';

const LOG_MIN = Math.log10(LIMITS.users[0]);
const LOG_MAX = Math.log10(LIMITS.users[1]);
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
      <input type="range" min={min} max={max} value={value} disabled={disabled} onChange={(e) => onChange(+e.target.value)} />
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
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(+e.target.value)} />
      {hint && <div className="ctl-hint">{hint}</div>}
    </div>
  );
}

export default function Controls({ cfg, setCfg, autoscale, setAutoscale, onChaos, onReset }) {
  const set = (k) => (v) => setCfg((c) => ({ ...c, [k]: v }));
  const apply = (s) => setCfg((c) => ({ ...c, ...s }));
  return (
    <div className="panel controls">
      <h3>🎛️ Control Room</h3>
      <div className="ctl-section">Traffic</div>

      <div className="ctl viewers">
        <div className="ctl-head">
          <span className="ctl-label"><span className="ctl-icon">👥</span>Connected users</span>
          <motion.b className="big" key={cfg.users} initial={{ scale: 1.25 }} animate={{ scale: 1 }}>{fmt(cfg.users)}</motion.b>
        </div>
        <input type="range" min="0" max="100" step="0.5" value={toPos(cfg.users)} onChange={(e) => set('users')(fromPos(+e.target.value))} />
        <div className="chips">
          {PRESETS.map((p) => <button key={p.label} className="chip" onClick={() => apply(p.set)}>{p.label}</button>)}
        </div>
      </div>

      <Knob icon="💬" label="Messages / user / min" value={cfg.mpm} min={0.5} max={10} step={0.5} onChange={set('mpm')} />
      <Knob icon="👪" label="Group traffic" value={cfg.groupShare} unit="%" min={0} max={95} onChange={set('groupShare')} hint="share of messages sent in groups" />
      <Knob icon="🔢" label="Group size" value={cfg.groupSize} min={2} max={1024} onChange={set('groupSize')} hint="members per group (limit announced in 2022: 1,024)" />
      <Knob icon="💻" label="Devices per user" value={cfg.devices} min={1} max={5} onChange={set('devices')} hint="phone + linked companions (launch limit: 4 companions)" />
      <Knob icon="😴" label="Recipients offline" value={cfg.offlinePct} unit="%" min={0} max={90} onChange={set('offlinePct')} />
      <Knob icon="🖼️" label="Messages with media" value={cfg.mediaPct} unit="%" min={0} max={50} onChange={set('mediaPct')} />
      <Knob icon="📞" label="Users in a call" value={cfg.callPct} unit="%" min={0} max={10} step={0.5} onChange={set('callPct')} />

      <div className="ctl-section">Infrastructure</div>
      <Server icon="🖥️" label="Chat servers" value={cfg.chat} min={LIMITS.chat[0]} max={LIMITS.chat[1]} onChange={set('chat')} disabled={autoscale}
        hint={`${fmt(CAP.conns)} connections each (reported) · ${fmt(CAP.chatOps)} ops/s (assumed)`} note={autoscale ? 'autoscaling' : null} />
      <label className="toggle">
        <input type="checkbox" checked={autoscale} onChange={(e) => setAutoscale(e.target.checked)} />
        <span className="track"><span className="thumb" /></span>
        <span>Autoscale chat servers</span>
      </label>
      <Server icon="📥" label="Offline-queue nodes" value={cfg.offline} min={LIMITS.offline[0]} max={LIMITS.offline[1]} onChange={set('offline')} hint={`${fmt(CAP.offline)} writes/s each (assumed)`} />
      <Server icon="🔔" label="Push gateways" value={cfg.push} min={LIMITS.push[0]} max={LIMITS.push[1]} onChange={set('push')} hint={`${fmt(CAP.push)} pushes/s each (assumed)`} />
      <Server icon="🔑" label="Key servers" value={cfg.keys} min={LIMITS.keys[0]} max={LIMITS.keys[1]} onChange={set('keys')} hint={`${fmt(CAP.keys)} fetches/s each (assumed)`} />
      <Server icon="📦" label="Blob-store nodes" value={cfg.blob} min={LIMITS.blob[0]} max={LIMITS.blob[1]} onChange={set('blob')} hint={`${CAP.blob} Gbps each (assumed)`} />
      <Server icon="📞" label="Call relays" value={cfg.relay} min={LIMITS.relay[0]} max={LIMITS.relay[1]} onChange={set('relay')} hint={`${CAP.relay} Gbps each (assumed)`} />

      <div className="btn-row">
        <button className="btn danger" onClick={onChaos}>🐒 Kill a server</button>
        <button className="btn ghost" onClick={onReset}>↺ Reset</button>
      </div>
    </div>
  );
}
