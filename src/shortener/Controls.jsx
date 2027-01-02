import { motion } from 'framer-motion';
import { LIMITS, PRESETS, TIER_IDS, TIERS, used, tierName, fmt, money } from './sim.js';

// logarithmic slider: 0..100 position <-> value across several orders of magnitude
const LOG_MIN = Math.log10(LIMITS.day[0]);
const LOG_MAX = Math.log10(LIMITS.day[1]);
const toPos = (v) => ((Math.log10(v) - LOG_MIN) / (LOG_MAX - LOG_MIN)) * 100;
const fromPos = (p) => {
  const raw = 10 ** (LOG_MIN + (p / 100) * (LOG_MAX - LOG_MIN));
  const mag = 10 ** (Math.floor(Math.log10(raw)) - 1);
  return Math.round(raw / mag) * mag;
};
const stepFor = (v) => (v < 10 ? 1 : 10 ** (Math.floor(Math.log10(v)) - 1));

function Toggle({ label, checked, onChange, disabled, hint }) {
  return (
    <label className={`toggle ${disabled ? 'us-off' : ''}`}>
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span className="track"><span className="thumb" /></span>
      <span>{label}{hint && <small className="us-sub">{hint}</small>}</span>
    </label>
  );
}

function Choice({ label, value, options, onChange, hint }) {
  return (
    <div className="ctl compact">
      <div className="ctl-label">{label}</div>
      <div className="chips">
        {options.map(([v, text]) => <button key={v} className={`chip ${value === v ? 'on' : ''}`} aria-pressed={value === v} onClick={() => onChange(v)}>{text}</button>)}
      </div>
      {hint && <div className="ctl-hint">{hint}</div>}
    </div>
  );
}

const CODE_HINT = { hash: 'hash the URL, check it is free', random: 'random code, check it is free', counter: 'one shared counter', ranges: 'blocks of IDs per server' };

export default function Controls({ cfg, st, monthly, setCfg, autoscale, setAutoscale, autoheal, setAutoheal, actions }) {
  const set = (k) => (v) => setCfg((c) => ({ ...c, [k]: v }));
  const setN = (t, v) => setCfg((c) => ({ ...c, n: { ...c.n, [t]: Math.min(LIMITS.n[1], Math.max(LIMITS.n[0], v)) } }));

  return (
    <div className="panel controls">
      <h3>🎛️ Control Room</h3>

      <div className="ctl viewers">
        <div className="ctl-head">
          <span className="ctl-label"><span className="ctl-icon">👆</span>Redirects per day</span>
          <motion.b className="big" key={cfg.day} initial={{ scale: 1.2 }} animate={{ scale: 1 }}>{fmt(cfg.day)}</motion.b>
        </div>
        <input type="range" aria-label="Redirects per day" aria-valuetext={fmt(cfg.day)} min="0" max="100" step="0.5" value={toPos(cfg.day)} onChange={(e) => set('day')(fromPos(+e.target.value))} />
        <div className="us-presets">
          {PRESETS.map((p) => <button key={p.id} className="chip" onClick={() => actions.preset(p)}>{p.label}</button>)}
        </div>
        <div className="us-bill"><span>Estimated bill (assumed prices)</span><b>{money(monthly)}<small>/month</small></b></div>
        <button className="btn small us-wide" onClick={actions.rightSize}>⚖️ Size the fleet for this load</button>
      </div>

      <div className="ctl-section">Break things</div>
      <div className="us-breaks">
        <button className="btn small danger" onClick={actions.chaos}>🐒 Kill a random server</button>
        <button className="btn small danger" onClick={actions.viral}>🔥 Viral link</button>
        <button className="btn small danger" onClick={actions.spam}>🤖 Spam bot</button>
        <button className={`btn small danger ${st.dnsDown ? 'us-active' : ''}`} aria-pressed={st.dnsDown} onClick={actions.dns}>{st.dnsDown ? '📶 Restore DNS' : '📵 Cut DNS'}</button>
        <button className="btn small" onClick={actions.restore}>♻️ Restore all</button>
        <button className="btn small ghost" onClick={actions.reset}>↺ Reset</button>
      </div>
      <Toggle label="Auto-heal" hint="replace dead servers after ~60 s" checked={autoheal} onChange={setAutoheal} />
      <Toggle label="Autoscale" hint="stateless tiers only" checked={autoscale} onChange={setAutoscale} />

      <div className="ctl-section">Design decisions</div>
      <Choice label="Where codes come from" value={cfg.strategy} onChange={set('strategy')} options={[['hash', 'Hash'], ['random', 'Random'], ['counter', 'Counter'], ['ranges', 'Ranges']]} hint={CODE_HINT[cfg.strategy]} />
      <Choice label="Code length" value={cfg.length} onChange={set('length')} options={[[5, '5'], [6, '6'], [7, '7'], [8, '8']]} />
      <Choice label="Redirect status" value={cfg.code} onChange={set('code')} options={[[302, '302'], [301, '301']]} hint={cfg.code === 301 ? 'browsers may remember it' : 'every click reaches you'} />
      <Choice label="Count clicks" value={cfg.analytics} onChange={set('analytics')} options={[['off', 'Off'], ['inline', 'Inline'], ['queue', 'Queue']]} />
      <Toggle label="Redirect cache" checked={cfg.cache} onChange={set('cache')} />
      <Toggle label="Edge cache" hint="answer near the user" checked={cfg.edge} onChange={set('edge')} />
      <Toggle label="Hot codes in app memory" checked={cfg.hotCache} onChange={set('hotCache')} />
      <Toggle label="Rate-limit link creation" checked={cfg.limiter} onChange={set('limiter')} />
      <Choice label="Database replicas per shard" value={cfg.replicas} onChange={set('replicas')} options={[[0, '0'], [1, '1'], [2, '2']]} />
      <div className="ctl compact">
        <div className="ctl-head"><span className="ctl-label">Clicks per new link</span><b className="knob-val">{cfg.ratio}</b></div>
        <input type="range" aria-label="Clicks per new link" min={LIMITS.ratio[0]} max={LIMITS.ratio[1]} step="10" value={cfg.ratio} onChange={(e) => set('ratio')(+e.target.value)} />
      </div>

      <details className="us-fleet">
        <summary>🖥️ Set server counts by hand</summary>
        {TIER_IDS.filter((t) => used(t, cfg) && !(t === 'keys' && cfg.strategy === 'counter')).map((t) => (
          <div key={t} className="us-fleet-row">
            <span>{TIERS[t].icon} {t === 'db' ? 'DB shards' : tierName(t, cfg)}</span>
            <div className="stepper">
              <button disabled={cfg.n[t] <= 1} onClick={() => setN(t, cfg.n[t] - stepFor(cfg.n[t]))} aria-label={`Fewer ${TIERS[t].name}`}>−</button>
              <b>{fmt(cfg.n[t])}</b>
              <button onClick={() => setN(t, cfg.n[t] + stepFor(cfg.n[t]))} aria-label={`More ${TIERS[t].name}`}>+</button>
            </div>
          </div>
        ))}
      </details>
    </div>
  );
}
