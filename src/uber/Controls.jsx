import { motion } from 'framer-motion';
import { fmt } from '../sim/netflix.js';
import { TIERS, LIMITS, MAX_SERVERS, isOff } from './sim.js';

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
export const RIDERS = logScale(LIMITS.riders);
const stepFor = (v) => (v < 10 ? 1 : v < 50 ? 5 : v < 200 ? 10 : 50);
const PRESETS = [['Quiet', 20_000], ['City', 100_000], ['Friday', 1_000_000], ['NYE', 10_000_000]];

function Knob({ icon, label, value, unit = '', limits, step = 1, onChange, hint }) {
  return (
    <div className="ctl compact">
      <div className="ctl-head">
        <span className="ctl-label"><span className="ctl-icon">{icon}</span>{label}</span>
        <b className="knob-val">{value}{unit}</b>
      </div>
      <input type="range" aria-label={label} min={limits[0]} max={limits[1]} step={step} value={value} onChange={(e) => onChange(+e.target.value)} />
      {hint && <div className="ctl-hint">{hint}</div>}
    </div>
  );
}

function Choice({ icon, label, value, options, onChange }) {
  return (
    <div className="ctl compact">
      <div className="ctl-label"><span className="ctl-icon">{icon}</span>{label}</div>
      <div className="chips">
        {options.map(([v, text]) => (
          <button key={v} className={`chip ${value === v ? 'on' : ''}`} aria-pressed={value === v} onClick={() => onChange(v)}>{text}</button>
        ))}
      </div>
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

export default function Controls({ cfg, setCfg, setServers, faults, autoscale, setAutoscale, missionOn, onSize, onReset }) {
  const set = (k) => (v) => setCfg((c) => ({ ...c, [k]: v }));

  return (
    <div className="panel controls">
      <h3>🎛️ Control Room</h3>

      <div className="ctl-section">Traffic</div>
      <div className="ctl viewers">
        <div className="ctl-head">
          <span className="ctl-label"><span className="ctl-icon">👥</span>Riders online</span>
          <motion.b className="big" key={cfg.riders} initial={{ scale: 1.25 }} animate={{ scale: 1 }}>{fmt(cfg.riders)}</motion.b>
        </div>
        <input type="range" aria-label="Riders online" min="0" max="100" step="0.5" value={RIDERS.toPos(cfg.riders)} onChange={(e) => set('riders')(RIDERS.fromPos(+e.target.value))} />
        <div className="chips">
          {PRESETS.map(([label, riders]) => <button key={label} className="chip" onClick={() => set('riders')(riders)}>{label}</button>)}
        </div>
      </div>
      <button className="btn primary ub-size" onClick={onSize} disabled={missionOn}>✨ Size servers for this load</button>
      {missionOn && <div className="ctl-hint">Off during a mission: sizing the tiers is the exercise.</div>}
      <Toggle checked={autoscale} onChange={setAutoscale}>Autoscale the stateless tiers</Toggle>

      <Knob icon="🚗" label="Drivers per 100 riders" value={cfg.driversPer100} limits={LIMITS.driversPer100} onChange={set('driversPer100')} />
      <Knob icon="🙋" label="Requesting a ride / min" value={cfg.requestPct} unit="%" limits={LIMITS.requestPct} step={0.1} onChange={set('requestPct')} />
      <Knob icon="🔥" label="Requests from one spot" value={cfg.hotPct} unit="%" limits={LIMITS.hotPct} onChange={set('hotPct')} hint="a stadium or airport emptying at once" />
      <Choice icon="📍" label="Drivers report every" value={cfg.pingS} onChange={set('pingS')} options={[[1, '1 s'], [4, '4 s'], [10, '10 s'], [30, '30 s']]} />

      <div className="ctl-section">Design choices</div>
      <Choice icon="🗺️" label="Driver positions live in" value={cfg.locStore} onChange={set('locStore')} options={[['memory', 'Memory'], ['sql', 'Database']]} />
      <Choice icon="📡" label="Apps learn news by" value={cfg.updates} onChange={set('updates')} options={[['push', 'Push'], ['poll', 'Polling']]} />
      <Choice icon="🤝" label="Matching" value={cfg.matching} onChange={set('matching')} options={[['batched', 'Batched'], ['greedy', 'Nearest']]} />
      <Toggle checked={cfg.splitHot} onChange={set('splitHot')}>Split hot map cells</Toggle>
      <Toggle checked={cfg.surge} onChange={set('surge')}>Surge pricing</Toggle>
      <Toggle checked={cfg.replicas} onChange={set('replicas')}>Standby copy of each DB shard</Toggle>
      <Toggle checked={cfg.standby} onChange={set('standby')}>Standby region (doubles the bill)</Toggle>

      <div className="ctl-section">Servers</div>
      {TIERS.map((t) => {
        const off = isOff(cfg, t.id);
        const value = cfg.n[t.id];
        const step = stepFor(value);
        const dead = Object.keys(faults.dead[t.id] || {}).filter((i) => Number(i) < value).length;
        return (
          <div key={t.id} className={`ub-server ${off ? 'disabled' : ''}`}>
            <span className="ctl-icon">{t.icon}</span>
            <span className="ub-server-name"><b>{t.name}</b><small>{off ? 'not used' : `${fmt(t.cap)} ${t.unit} each`}{!off && dead > 0 && <em> · {dead} down</em>}</small></span>
            <div className="stepper">
              <button disabled={off || value <= 1} onClick={() => setServers(t.id, Math.max(1, value - step))} aria-label={`Remove ${t.name}`}>−</button>
              <b>{value}</b>
              <button disabled={off || value >= MAX_SERVERS} onClick={() => setServers(t.id, Math.min(MAX_SERVERS, value + step))} aria-label={`Add ${t.name}`}>+</button>
            </div>
          </div>
        );
      })}

      <div className="btn-row"><button className="btn ghost" onClick={onReset}>↺ Reset everything</button></div>
    </div>
  );
}
