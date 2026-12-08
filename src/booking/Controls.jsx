import { motion } from 'framer-motion';
import { LIMITS, CAP, PRESETS } from './sim.js';
import { fmt } from '../sim/netflix.js';

// logarithmic slider helpers: 0..100 position <-> value across several orders of magnitude
const logScale = ([min, max]) => {
  const a = Math.log10(min);
  const b = Math.log10(max);
  return {
    toPos: (v) => ((Math.log10(v) - a) / (b - a)) * 100,
    fromPos: (p) => {
      const raw = Math.pow(10, a + (p / 100) * (b - a));
      const mag = Math.pow(10, Math.floor(Math.log10(raw)) - 1);
      return Math.round(raw / mag) * mag;
    },
  };
};
const USERS = logScale(LIMITS.users);
const ADMIT = logScale(LIMITS.admit);
const stepFor = (v) => (v < 10 ? 1 : v < 50 ? 5 : v < 200 ? 10 : 50);
const SEAT_CHOICES = [[40, 'Bus'], [300, 'Screen'], [600, 'IMAX'], [5000, 'Arena'], [50_000, 'Stadium']];

function Server({ icon, label, hint, value, limits, onChange, disabled, note }) {
  const [min, max] = limits;
  const st = stepFor(value);
  return (
    <div className={`ctl compact ${disabled ? 'disabled' : ''}`}>
      <div className="ctl-head">
        <span className="ctl-label"><span className="ctl-icon">{icon}</span>{label}</span>
        <div className="stepper">
          <button disabled={disabled || value <= min} onClick={() => onChange(Math.max(min, value - st))} aria-label={`Remove ${label}`}>−</button>
          <motion.b key={value} initial={{ y: -8, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>{value}</motion.b>
          <button disabled={disabled || value >= max} onClick={() => onChange(Math.min(max, value + st))} aria-label={`Add ${label}`}>+</button>
        </div>
      </div>
      <input type="range" aria-label={label} min={min} max={max} value={value} disabled={disabled} onChange={(e) => onChange(+e.target.value)} />
      <div className="ctl-hint">{hint}{note && <span> · {note}</span>}</div>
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
      <input type="range" aria-label={label} min={min} max={max} step={step} value={value} onChange={(e) => onChange(+e.target.value)} />
      {hint && <div className="ctl-hint">{hint}</div>}
    </div>
  );
}

export default function Controls({ cfg, setCfg, autoscale, setAutoscale, onChaos, onReset }) {
  const set = (k) => (v) => setCfg((c) => ({ ...c, [k]: v }));
  const server = (key, icon, label, hint, extra = {}) => (
    <Server icon={icon} label={label} hint={hint} value={cfg[key]} limits={LIMITS[key]} onChange={set(key)} {...extra} />
  );

  return (
    <div className="panel controls">
      <h3>🎛️ Control Room</h3>
      <div className="ctl-section">Traffic</div>

      <div className="ctl viewers">
        <div className="ctl-head">
          <span className="ctl-label"><span className="ctl-icon">👥</span>Users on the app</span>
          <motion.b className="big" key={cfg.users} initial={{ scale: 1.25 }} animate={{ scale: 1 }}>{fmt(cfg.users)}</motion.b>
        </div>
        <input type="range" aria-label="Users on the app" min="0" max="100" step="0.5" value={USERS.toPos(cfg.users)} onChange={(e) => set('users')(USERS.fromPos(+e.target.value))} />
        <div className="chips">
          {PRESETS.map((p) => <button key={p.label} className="chip" onClick={() => setCfg((c) => ({ ...c, ...p.set }))}>{p.label}</button>)}
        </div>
      </div>

      <Knob icon="🛒" label="Trying to book / min" value={cfg.buyPct} unit="%" min={0.5} max={30} step={0.5} onChange={set('buyPct')} />
      <Knob icon="🔥" label="Chasing one show" value={cfg.hotPct} unit="%" min={0} max={100} onChange={set('hotPct')} hint="share of attempts on the single hottest show or trip" />
      <div className="ctl compact">
        <div className="ctl-head">
          <span className="ctl-label"><span className="ctl-icon">🪑</span>Seats in that show</span>
          <b className="knob-val">{fmt(cfg.hotSeats)}</b>
        </div>
        <div className="chips">
          {SEAT_CHOICES.map(([n, label]) => (
            <button key={n} className={`chip ${cfg.hotSeats === n ? 'on' : ''}`} onClick={() => set('hotSeats')(n)} title={`${n.toLocaleString('en-US')} seats`}>{label}</button>
          ))}
        </div>
      </div>
      <Knob icon="💳" label="Payments that succeed" value={cfg.payOk} unit="%" min={50} max={100} onChange={set('payOk')} />

      <div className="ctl-section">Booking design</div>
      <div className="ctl compact">
        <div className="ctl-label"><span className="ctl-icon">🔐</span>Where seats are held</div>
        <div className="chips">
          <button className={`chip ${cfg.holdStore === 'redis' ? 'on' : ''}`} onClick={() => set('holdStore')('redis')}>In memory (TTL)</button>
          <button className={`chip ${cfg.holdStore === 'db' ? 'on' : ''}`} onClick={() => set('holdStore')('db')}>DB row locks</button>
        </div>
      </div>
      <label className="toggle">
        <input type="checkbox" checked={cfg.room} onChange={(e) => set('room')(e.target.checked)} />
        <span className="track"><span className="thumb" /></span>
        <span>Virtual waiting room</span>
      </label>
      {cfg.room && (
        <div className="ctl compact">
          <div className="ctl-head">
            <span className="ctl-label"><span className="ctl-icon">🚪</span>Admit rate</span>
            <b className="knob-val">{fmt(cfg.admit)}/s</b>
          </div>
          <input type="range" aria-label="Admit rate" min="0" max="100" step="0.5" value={ADMIT.toPos(cfg.admit)} onChange={(e) => set('admit')(ADMIT.fromPos(+e.target.value))} />
          <div className="ctl-hint">buyers let into seat selection each second</div>
        </div>
      )}

      <div className="ctl-section">Infrastructure</div>
      {server('api', '⚙️', 'API servers', `${fmt(CAP.api)} req/s each (assumed)`, { disabled: autoscale, note: autoscale ? 'autoscaling' : null })}
      <label className="toggle">
        <input type="checkbox" checked={autoscale} onChange={(e) => setAutoscale(e.target.checked)} />
        <span className="track"><span className="thumb" /></span>
        <span>Autoscale API servers</span>
      </label>
      {server('search', '🔎', 'Search nodes', `${fmt(CAP.search)} queries/s each (assumed)`)}
      {server('cache', '🪑', 'Seat-map cache nodes', `${fmt(CAP.cache)} reads/s each (assumed)`)}
      {server('lock', '⏱️', 'Seat-hold shards', `${fmt(CAP.lock)} ops/s each · one show = one shard`, { disabled: cfg.holdStore === 'db' })}
      {server('svc', '🧾', 'Booking instances', `${fmt(CAP.svc)} bookings/s each (assumed)`)}
      {server('db', '🗄️', 'Database shards', `${fmt(CAP.db)} writes/s each · one show = one shard`)}
      {server('pay', '💳', 'Payment gateways', `${fmt(CAP.pay)} payments/s each (assumed)`)}
      {server('worker', '🎫', 'Ticket workers', `${fmt(CAP.worker)} tickets/s each (assumed)`)}

      <div className="btn-row">
        <button className="btn danger" onClick={onChaos}>🐒 Kill a server</button>
        <button className="btn ghost" onClick={onReset}>↺ Reset</button>
      </div>
    </div>
  );
}
