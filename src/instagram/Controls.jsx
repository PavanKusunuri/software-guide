import { motion } from 'framer-motion';
import { LIMITS, PRESETS, TIERS, TIER_IDS, used, fmt, money, celebFollowers } from './sim.js';

// logarithmic slider: 0..100 position <-> value across several orders of magnitude
export const logScale = ([min, max]) => {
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
const DAU = logScale(LIMITS.dau);
const stepFor = (v) => (v < 10 ? 1 : Math.pow(10, Math.floor(Math.log10(v)) - 1));

function Toggle({ label, checked, onChange, disabled, hint }) {
  return (
    <label className={`toggle ${disabled ? 'ig-off' : ''}`}>
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span className="track"><span className="thumb" /></span>
      <span>{label}{hint && <small className="ig-sub">{hint}</small>}</span>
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

export default function Controls({ cfg, st, monthly, setCfg, autoscale, setAutoscale, autoheal, setAutoheal, actions }) {
  const set = (k) => (v) => setCfg((c) => ({ ...c, [k]: v }));
  const setN = (t, v) => setCfg((c) => ({ ...c, n: { ...c.n, [t]: Math.min(LIMITS.n[1], Math.max(LIMITS.n[0], v)) } }));

  return (
    <div className="panel controls">
      <h3>🎛️ Control Room</h3>

      <div className="ctl viewers">
        <div className="ctl-head">
          <span className="ctl-label"><span className="ctl-icon">👥</span>Daily users</span>
          <motion.b className="big" key={cfg.dau} initial={{ scale: 1.2 }} animate={{ scale: 1 }}>{fmt(cfg.dau)}</motion.b>
        </div>
        <input type="range" aria-label="Daily active users" aria-valuetext={fmt(cfg.dau)} min="0" max="100" step="0.5" value={DAU.toPos(cfg.dau)} onChange={(e) => set('dau')(DAU.fromPos(+e.target.value))} />
        <div className="ig-presets">
          {PRESETS.map((p) => <button key={p.id} className="chip" onClick={() => actions.preset(p)}>{p.label}</button>)}
        </div>
        <div className="ig-bill"><span>Estimated bill (assumed prices)</span><b>{money(monthly)}<small>/month</small></b></div>
        <button className="btn small ig-wide" onClick={actions.rightSize}>⚖️ Size the fleet for this load</button>
      </div>

      <div className="ctl-section">Break things</div>
      <div className="ig-breaks">
        <button className="btn small danger" onClick={actions.chaos}>🐒 Kill a random server</button>
        <button className="btn small danger" onClick={actions.celebrity} title={`A post by an account with ${fmt(celebFollowers(cfg))} followers`}>⭐ Celebrity posts</button>
        <button className={`btn small danger ${st.regionDown ? 'ig-active' : ''}`} aria-pressed={st.regionDown} onClick={actions.region}>{st.regionDown ? '🌕 Restore region' : '🌑 Lose a region'}</button>
        <button className={`btn small danger ${st.dnsDown ? 'ig-active' : ''}`} aria-pressed={st.dnsDown} onClick={actions.dns}>{st.dnsDown ? '📶 Restore DNS' : '📵 Cut DNS'}</button>
        <button className="btn small" onClick={actions.restore}>♻️ Restore all</button>
        <button className="btn small ghost" onClick={actions.reset}>↺ Reset</button>
      </div>
      <Toggle label="Auto-heal" hint="replace dead servers after ~60 s" checked={autoheal} onChange={setAutoheal} />
      <Toggle label="Autoscale" hint="stateless tiers only" checked={autoscale} onChange={setAutoscale} />

      <div className="ctl-section">Design decisions</div>
      <Choice label="How feeds are built" value={cfg.fanout} onChange={set('fanout')} options={[['pull', 'Pull'], ['push', 'Push'], ['hybrid', 'Hybrid']]}
        hint={cfg.fanout === 'pull' ? 'assemble at read time' : cfg.fanout === 'push' ? 'write to every follower when posting' : 'push normal accounts, pull huge ones'} />
      <Toggle label="CDN for photos & video" checked={cfg.cdn} onChange={set('cdn')} />
      <Toggle label="memcache" checked={cfg.useCache} onChange={set('useCache')} />
      <Toggle label="Cache leases" hint="stop thundering herds" checked={cfg.lease} disabled={!cfg.useCache} onChange={set('lease')} />
      <Toggle label="Task queue for slow work" checked={cfg.queue} onChange={set('queue')} />
      <Toggle label="Ranked feed" checked={cfg.ranking} onChange={set('ranking')} />
      <Toggle label="Precompute some rankings off-peak" checked={cfg.precompute} disabled={!cfg.ranking} onChange={set('precompute')} />
      <Choice label="Database replicas per shard" value={cfg.replicas} onChange={set('replicas')} options={[[0, '0'], [1, '1'], [2, '2']]} />
      <Choice label="Regions" value={cfg.regions} onChange={actions.setRegions} options={[[1, 'One'], [3, 'Three']]} />
      <div className="ctl compact">
        <div className="ctl-head"><span className="ctl-label">Average followers</span><b className="knob-val">{cfg.followers}</b></div>
        <input type="range" aria-label="Average followers" min={LIMITS.followers[0]} max={LIMITS.followers[1]} step="10" value={cfg.followers} onChange={(e) => set('followers')(+e.target.value)} />
      </div>

      <details className="ig-fleet">
        <summary>🖥️ Set server counts by hand</summary>
        {TIER_IDS.filter((t) => used(t, cfg)).map((t) => (
          <div key={t} className="ig-fleet-row">
            <span>{TIERS[t].icon} {t === 'db' ? 'DB shards' : TIERS[t].name}</span>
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
