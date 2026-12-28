import { useEffect, useRef } from 'react';

/* ---------- hooks & helpers ---------- */
export function useTick(fn, ms, on = true) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    if (!on) return undefined;
    const id = setInterval(() => ref.current(), ms);
    return () => clearInterval(id);
  }, [ms, on]);
}

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const sum = (a) => a.reduce((x, y) => x + y, 0);
export const pick = (arr, r = Math.random()) => arr[Math.floor(r * arr.length) % arr.length];

export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const fmtN = (n) => {
  if (n >= 1e9) return `${+(n / 1e9).toFixed(1)}B`;
  if (n >= 1e6) return `${+(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `${+(n / 1e3).toFixed(1)}K`;
  return `${Math.round(n)}`;
};
export const fmtMs = (ms) => (ms >= 1000 ? `${(ms / 1000).toFixed(ms >= 10000 ? 0 : 1)} s` : ms >= 10 ? `${Math.round(ms)} ms` : `${+ms.toFixed(1)} ms`);
export const fmtH = (h) => {
  if (h < 1 / 60) return `${Math.round(h * 3600)}s`;
  if (h < 1) return `${Math.round(h * 60)} min`;
  const hh = Math.floor(h);
  const mm = Math.round((h - hh) * 60);
  return mm ? `${hh}h ${mm}m` : `${hh}h`;
};
export const money = (n) => `$${Math.round(n).toLocaleString('en-US')}`;

/* ---------- controls ---------- */
export function Slider({ label, value, onChange, min, max, step = 1, fmt = (v) => v, hint, disabled }) {
  return (
    <div className={`pb-ctl ${disabled ? 'off' : ''}`}>
      <div className="pb-ctl-head"><span>{label}</span><b>{fmt(value)}</b></div>
      <input type="range" min={min} max={max} step={step} value={value} disabled={disabled} aria-label={label}
        onChange={(e) => onChange(Number(e.target.value))} />
      {hint && <small>{hint}</small>}
    </div>
  );
}

export function Seg({ label, value, onChange, options }) {
  return (
    <div className="pb-ctl">
      {label && <div className="pb-ctl-head"><span>{label}</span></div>}
      <div className="pb-seg" role="group" aria-label={label}>
        {options.map((o) => (
          <button key={o.v} className={value === o.v ? 'on' : ''} onClick={() => onChange(o.v)} title={o.t}>{o.l}</button>
        ))}
      </div>
    </div>
  );
}

export function Check({ label, checked, onChange, hint, disabled }) {
  return (
    <label className="pb-check" style={disabled ? { opacity: 0.45 } : undefined}>
      <input type="checkbox" disabled={disabled} checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="pb-box" />
      <span>{label}{hint && <small>{hint}</small>}</span>
    </label>
  );
}

export function Btn({ children, onClick, tone = '', disabled, small, title }) {
  return <button className={`pb-btn ${tone} ${small ? 'small' : ''}`} onClick={onClick} disabled={disabled} title={title}>{children}</button>;
}

export function Stat({ label, value, tone = '', sub }) {
  return (
    <div className={`pb-stat ${tone}`}>
      <span>{label}</span>
      <b>{value}</b>
      {sub && <small>{sub}</small>}
    </div>
  );
}

export const Stats = ({ children }) => <div className="pb-stats">{children}</div>;

export function Demo({ stage, controls, stats, note, extra }) {
  return (
    <div className="pb-demo">
      <div className={`pb-demo-grid ${controls ? '' : 'solo'}`}>
        <div className="pb-stage">{stage}</div>
        {controls && <div className="pb-controls">{controls}</div>}
      </div>
      {stats && <Stats>{stats}</Stats>}
      {note && <p className="pb-note">{note}</p>}
      {extra}
    </div>
  );
}

export function Meter({ value, max = 1, tone, label, right }) {
  const p = clamp(max ? value / max : 0, 0, 1);
  const t = tone || (p > 1 ? 'bad' : p > 0.85 ? 'bad' : p > 0.65 ? 'warn' : 'ok');
  return (
    <div className="pb-meter">
      {(label || right) && <div className="pb-meter-head"><span>{label}</span><span>{right}</span></div>}
      <div className="pb-meter-track"><i className={t} style={{ width: `${p * 100}%` }} /></div>
    </div>
  );
}

export function Log({ items, max = 6 }) {
  return (
    <ul className="pb-log" aria-live="polite">
      {items.slice(0, max).map((l) => (
        <li key={l.id} className={l.tone || ''}>{l.text}</li>
      ))}
      {!items.length && <li className="dim">Nothing yet. Press a button to start.</li>}
    </ul>
  );
}

/* ---------- charts ---------- */
export function LineChart({ series, w = 640, h = 150, yMax, xMax, hlines = [], vlines = [], yFmt = (v) => fmtN(v), area = true, xLabel }) {
  const pad = { l: 48, r: 10, t: 10, b: xLabel ? 22 : 14 };
  const n = xMax ?? Math.max(2, ...series.map((s) => s.data.length));
  const top = yMax ?? Math.max(1, ...series.flatMap((s) => s.data)) * 1.15;
  const X = (i) => pad.l + (i / Math.max(1, n - 1)) * (w - pad.l - pad.r);
  const Y = (v) => pad.t + (1 - clamp(v / top, 0, 1)) * (h - pad.t - pad.b);
  const path = (d) => d.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join('');
  return (
    <svg className="pb-chart" viewBox={`0 0 ${w} ${h}`} role="img" aria-label="chart">
      {[0, 0.5, 1].map((f) => (
        <g key={f}>
          <line x1={pad.l} x2={w - pad.r} y1={Y(top * f)} y2={Y(top * f)} className="grid" />
          <text x={pad.l - 6} y={Y(top * f) + 4} textAnchor="end" className="tick">{yFmt(top * f)}</text>
        </g>
      ))}
      {series.map((s) => (
        <g key={s.label}>
          {area && s.area && s.data.length > 1 && (
            <path d={`${path(s.data)}L${X(s.data.length - 1)},${Y(0)}L${X(0)},${Y(0)}Z`} fill={s.color} opacity=".14" />
          )}
          <path d={path(s.data)} fill="none" stroke={s.color} strokeWidth={s.width || 2} strokeDasharray={s.dash} strokeLinejoin="round" />
        </g>
      ))}
      {hlines.map((l, i) => (
        <g key={i}>
          <line x1={pad.l} x2={w - pad.r} y1={Y(l.y)} y2={Y(l.y)} stroke={l.color || '#ff3b4e'} strokeDasharray="5 4" strokeWidth="1.5" />
          {l.label && <text x={w - pad.r - 4} y={Y(l.y) - 4} textAnchor="end" className="tick" fill={l.color || '#ff3b4e'}>{l.label}</text>}
        </g>
      ))}
      {vlines.map((l, i) => (
        <g key={i}>
          <line x1={X(l.x)} x2={X(l.x)} y1={pad.t} y2={h - pad.b} stroke={l.color || '#fff'} strokeDasharray="4 4" strokeWidth="1.5" />
          {l.label && <text x={X(l.x) + 4} y={pad.t + 10} className="tick" fill={l.color || '#fff'}>{l.label}</text>}
        </g>
      ))}
      {xLabel && <text x={w - pad.r} y={h - 4} textAnchor="end" className="tick">{xLabel}</text>}
    </svg>
  );
}

export function Legend({ items }) {
  return (
    <div className="pb-legend">
      {items.map((i) => <span key={i.label}><i style={{ background: i.color }} />{i.label}</span>)}
    </div>
  );
}
