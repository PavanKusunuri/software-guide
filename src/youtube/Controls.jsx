import { motion } from 'framer-motion';
import { TIERS, DB, LIMITS, TRAFFIC_PRESETS, used, workerCap, autoSize } from './sim.js';
import { fmt } from '../sim/netflix.js';

// logarithmic slider: position 0..100 <-> value across several orders of magnitude
const logScale = ([min, max], integer = true) => {
  const a = Math.log10(min);
  const b = Math.log10(max);
  return {
    toPos: (v) => ((Math.log10(v) - a) / (b - a)) * 100,
    fromPos: (p) => {
      const raw = Math.pow(10, a + (p / 100) * (b - a));
      const mag = Math.pow(10, Math.floor(Math.log10(raw)) - 1);
      const v = Math.min(max, Math.max(min, Math.round(raw / mag) * mag));
      return integer ? Math.round(v) : Number(v.toPrecision(2));
    },
  };
};
const VIEWERS = logScale(LIMITS.viewers);
const UPLOADS = logScale(LIMITS.uploads, false);

const stepFor = (v) => (v < 10 ? 1 : Math.max(1, Math.round(v * 0.1)));
export function QuickViewers({ cfg, setCfg }) {
  return (
    <label className="panel yt-quick">
      <span>👥 Watching right now <b>{fmt(cfg.viewers)}</b></span>
      <input type="range" aria-label="People watching right now (quick control)" min="0" max="100" step="0.5" value={VIEWERS.toPos(cfg.viewers)}
        onChange={(e) => { const viewers = VIEWERS.fromPos(+e.target.value); setCfg((c) => ({ ...c, viewers })); }} />
    </label>
  );
}

export const fmtUploads = (v) => (v < 1 ? v.toFixed(2) : Math.round(v));

function Stepper({ label, value, min, max, onChange, disabled }) {
  const st = stepFor(value);
  return (
    <div className="stepper">
      <button disabled={disabled || value <= min} onClick={() => onChange(Math.max(min, value - st))} aria-label={`Remove ${label}`}>−</button>
      <b>{fmt(value)}</b>
      <button disabled={disabled || value >= max} onClick={() => onChange(Math.min(max, value + st))} aria-label={`Add ${label}`}>+</button>
    </div>
  );
}

function Server({ icon, label, hint, value, limits, onChange, disabled }) {
  const [min, max] = limits;
  const scale = logScale(limits);
  return (
    <div className={`ctl compact ${disabled ? 'disabled' : ''}`}>
      <div className="ctl-head">
        <span className="ctl-label"><span className="ctl-icon">{icon}</span>{label}</span>
        <Stepper label={label} value={value} min={min} max={max} onChange={onChange} disabled={disabled} />
      </div>
      <input type="range" aria-label={label} min="0" max="100" step="0.5" value={scale.toPos(value)} disabled={disabled} onChange={(e) => onChange(scale.fromPos(+e.target.value))} />
      <div className="ctl-hint">{hint}</div>
    </div>
  );
}

const CHOICES = [
  ['delivery', '🚚', 'Who sends the video', [['own', 'Own servers'], ['cdn', 'Rented CDN'], ['edge', 'ISP edge']]],
  ['db', '🗄️', 'Database', [['single', 'One server'], ['replicas', 'Replicas'], ['sharded', 'Shards']]],
  ['thumbs', '🖼️', 'Thumbnails', [['files', 'Files on web'], ['store', 'Own store']]],
  ['encode', '🎬', 'Encoding', [['inline', 'On web'], ['queue', 'Queue + CPU'], ['accel', 'Queue + chip']]],
  ['codec', '🧬', 'Codecs', [['h264', 'H.264'], ['popular', '+VP9 popular'], ['all', '+VP9 all']]],
  ['views', '🔢', 'View counting', [['sync', 'In the request'], ['async', 'Event stream']]],
  ['ranking', '🧠', '“Up next”', [['sql', 'DB query'], ['ml', 'Own service']]],
];

// switching a feature on should not leave it with a single, instantly overloaded server
const SIZES = { delivery: ['edge', 'video'], thumbs: ['thumb', 'web'], encode: ['worker', 'web'], views: ['events'], ranking: ['recs'], cache: ['mcache'] };

function Toggle({ checked, onChange, children }) {
  return (
    <label className="toggle">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="track"><span className="thumb" /></span>
      <span>{children}</span>
    </label>
  );
}

export default function Controls({ cfg, setCfg, autoscale, setAutoscale, onReset }) {
  const set = (k) => (v) => setCfg((c) => ({ ...c, [k]: v }));
  const choose = (k, v) => setCfg((c) => {
    if (c[k] === v) return c;
    let next = { ...c, [k]: v };
    if (k === 'db') {
      if (v === 'replicas') next.replicas = Math.max(1, c.replicas || 2);
      if (v === 'sharded') { next.shards = Math.max(2, c.shards === 1 ? 4 : c.shards); next.replicas = c.replicas || 2; }
    }
    // only grow tiers, never shrink what the learner has already set
    const tiers = SIZES[k] || [];
    const sized = autoSize(next, tiers);
    tiers.forEach((t) => { if (used(sized, t)) next = { ...next, [t]: Math.max(used(c, t) ? c[t] : 1, sized[t]) }; });
    return next;
  });

  const server = (key, hint, extra = {}) => (used(cfg, key) ? (
    <Server key={key} icon={TIERS[key].icon} label={TIERS[key].name} hint={hint} value={cfg[key]} limits={TIERS[key].limits} onChange={set(key)} {...extra} />
  ) : null);
  const AUTO = ['web', 'recs', 'thumb', 'upload', 'worker', 'events'];
  const auto = (key) => ({ disabled: autoscale && AUTO.includes(key) });

  return (
    <div className="panel controls">
      <h3>🎛️ Control Room</h3>

      <div className="ctl-section">Traffic</div>
      <div className="ctl viewers">
        <div className="ctl-head">
          <span className="ctl-label"><span className="ctl-icon">👥</span>Watching right now</span>
          <motion.b className="big" key={cfg.viewers} initial={{ scale: 1.2 }} animate={{ scale: 1 }}>{fmt(cfg.viewers)}</motion.b>
        </div>
        <input type="range" aria-label="People watching right now" min="0" max="100" step="0.5" value={VIEWERS.toPos(cfg.viewers)} onChange={(e) => set('viewers')(VIEWERS.fromPos(+e.target.value))} />
        <div className="chips yt-wrap">
          {TRAFFIC_PRESETS.map((p) => <button key={p.label} className="chip wide" onClick={() => setCfg((c) => ({ ...c, ...p.set }))}>{p.label}</button>)}
        </div>
      </div>
      <div className="ctl compact">
        <div className="ctl-head">
          <span className="ctl-label"><span className="ctl-icon">🎥</span>Uploads</span>
          <b className="knob-val">{fmtUploads(cfg.uploads)} h/min</b>
        </div>
        <input type="range" aria-label="Hours of video uploaded per minute" min="0" max="100" step="0.5" value={UPLOADS.toPos(cfg.uploads)} onChange={(e) => set('uploads')(UPLOADS.fromPos(+e.target.value))} />
        <div className="ctl-hint">hours of video arriving every minute</div>
      </div>
      <div className="ctl compact">
        <div className="ctl-head">
          <span className="ctl-label"><span className="ctl-icon">🕸️</span>Long-tail watching</span>
          <b className="knob-val">{cfg.longTail}%</b>
        </div>
        <input type="range" aria-label="Share of watching on unpopular videos" min={LIMITS.longTail[0]} max={LIMITS.longTail[1]} value={cfg.longTail} onChange={(e) => set('longTail')(+e.target.value)} />
        <div className="ctl-hint">share on videos too rare to cache</div>
      </div>

      <div className="ctl-section">Architecture</div>
      {CHOICES.map(([key, icon, label, options]) => (
        <div key={key} className="ctl compact">
          <div className="ctl-label"><span className="ctl-icon">{icon}</span>{label}</div>
          <div className="chips" role="group" aria-label={label}>
            {options.map(([v, text]) => (
              <button key={v} className={`chip yt-chip ${cfg[key] === v ? 'on' : ''}`} aria-pressed={cfg[key] === v} onClick={() => choose(key, v)}>{text}</button>
            ))}
          </div>
        </div>
      ))}
      <Toggle checked={cfg.cache} onChange={(v) => choose('cache', v)}>Metadata cache</Toggle>
      <Toggle checked={cfg.fallbacks} onChange={set('fallbacks')}>Graceful fallbacks (lower quality, generic list)</Toggle>
      <div className="ctl compact">
        <div className="ctl-head">
          <span className="ctl-label"><span className="ctl-icon">🌍</span>Data centres</span>
          <Stepper label="data centres" value={cfg.regions} min={LIMITS.regions[0]} max={LIMITS.regions[1]} onChange={set('regions')} />
        </div>
        <div className="ctl-hint">servers are spread evenly across them</div>
      </div>

      <div className="ctl-section">Servers</div>
      <Toggle checked={autoscale} onChange={setAutoscale}>Autoscale the stateless tiers</Toggle>
      {cfg.db !== 'single' && (
        <div className="ctl compact">
          <div className="ctl-head">
            <span className="ctl-label"><span className="ctl-icon">👯</span>Replicas{cfg.db === 'sharded' ? ' per shard' : ''}</span>
            <Stepper label="replicas" value={cfg.replicas} min={cfg.db === 'replicas' ? 1 : DB.replicas[0]} max={DB.replicas[1]} onChange={set('replicas')} />
          </div>
          <div className="ctl-hint">{fmt(DB.cap)} queries/s per database server (assumed)</div>
        </div>
      )}
      {cfg.db === 'sharded' && (
        <Server icon="🧩" label="Database shards" hint="each shard takes its own slice of writes" value={cfg.shards} limits={DB.shards} onChange={set('shards')} />
      )}
      {server('edge', `${TIERS.edge.cap} Gbps each (assumed)`)}
      {server('video', `${TIERS.video.cap} Gbps each (assumed)`)}
      {server('web', `${fmt(TIERS.web.cap)} req/s each (assumed)`, auto('web'))}
      {server('mcache', `${fmt(TIERS.mcache.cap)} reads/s each (assumed)`)}
      {server('recs', `${TIERS.recs.cap} requests/s each (assumed)`, auto('recs'))}
      {server('thumb', `${fmt(TIERS.thumb.cap)} reads/s each (assumed)`, auto('thumb'))}
      {server('events', `${fmt(TIERS.events.cap)} events/s each (assumed)`, auto('events'))}
      {server('upload', `${TIERS.upload.cap} Gbps each (assumed)`, auto('upload'))}
      {server('worker', `${workerCap(cfg)} video-seconds/s each (assumed)`, auto('worker'))}

      <div className="btn-row">
        <button className="btn ghost" onClick={onReset}>↺ Back to 2005</button>
      </div>
    </div>
  );
}
