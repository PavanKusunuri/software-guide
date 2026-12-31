// Building blocks shared by the case-study chapters (WhatsApp and PhonePe).
import { createContext, useContext, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import './case.css';

const Evidence = createContext({ evidence: {}, src: {} });

export function EvidenceProvider({ evidence, src, children }) {
  return <Evidence.Provider value={{ evidence, src }}>{children}</Evidence.Provider>;
}

export function Badge({ level }) {
  const e = useContext(Evidence).evidence[level];
  return e ? <span className={`badge ${level}`} title={e.hint}>{e.icon} {e.label}</span> : null;
}

export function Sources({ keys }) {
  const { src } = useContext(Evidence);
  if (!keys?.length) return null;
  return (
    <div className="srcs">
      {keys.map((k) => <a key={k} href={src[k].url} target="_blank" rel="noreferrer noopener">↗ {src[k].label}</a>)}
    </div>
  );
}

/* The site menu is sticky and wraps differently at each width: scroll targets must clear it. */
export function useMenuOffset() {
  const root = useRef(null);
  useEffect(() => {
    const menu = document.getElementById('episodes');
    if (!menu) return undefined;
    const watch = new ResizeObserver(() => root.current?.style.setProperty('--cs-menu', `${menu.offsetHeight}px`));
    watch.observe(menu);
    return () => watch.disconnect();
  }, []);
  return root;
}

export const jumpTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });

export function JumpNav({ items }) {
  return (
    <nav className="cs-jump" aria-label="In this case study">
      {items.map(([id, label]) => <button key={id} onClick={() => jumpTo(id)}>{label}</button>)}
    </nav>
  );
}

export function Chapter({ id, eyebrow, title, lead, children }) {
  return (
    <section id={id} className="section">
      <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
        <span className="eyebrow">{eyebrow}</span>
        <h2>{title}</h2>
        {lead && <p>{lead}</p>}
      </motion.div>
      <div className="cs-stack">{children}</div>
    </section>
  );
}

export function Panel({ title, level, children, className = '' }) {
  return (
    <div className={`panel ${className}`}>
      {(title || level) && (
        <div className="cs-head">
          {title && <h3 className="cs-h3">{title}</h3>}
          {level && <Badge level={level} />}
        </div>
      )}
      {children}
    </div>
  );
}

/* Explanatory paragraphs. **bold** is the only markup. */
export const bold = (text) => text.split(/(\*\*[^*]+\*\*)/g).map((p, i) => (p.startsWith('**') ? <strong key={i}>{p.slice(2, -2)}</strong> : p));

export function Prose({ paras }) {
  return <div className="cs-prose">{paras.map((p) => <p key={p}>{bold(p)}</p>)}</div>;
}

export function Tabs({ tabs, value, onChange, label }) {
  return (
    <div className="trace-tabs cs-center" role="tablist" aria-label={label}>
      {tabs.map(([k, text]) => (
        <button key={k} role="tab" aria-selected={value === k} className={`chip wide ${value === k ? 'on' : ''}`} onClick={() => onChange(k)}>{text}</button>
      ))}
    </div>
  );
}

export function Table({ head, rows }) {
  return (
    <div className="cs-scroll">
      <table className="cs-table">
        <thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>{r.map((c, k) => (k === 0 ? <th key={k}>{c}</th> : <td key={k}>{c}</td>))}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Range({ label, value, set, min, max, step = 1, fmt = (v) => v }) {
  return (
    <label className="cs-range">
      <span>{label} <b>{fmt(value)}</b></span>
      <input type="range" min={min} max={max} step={step} value={value} aria-label={label} onChange={(e) => set(+e.target.value)} />
    </label>
  );
}

/* Big numbers in a row. items: [value, caption, tone?] */
export function Sums({ items }) {
  return (
    <div className="cs-sums" aria-live="polite">
      {items.map(([v, l, tone]) => (
        <div key={l}><b className={tone}>{v}</b><span>{l}</span></div>
      ))}
    </div>
  );
}

/* Small static box-and-arrow diagrams.
   nodes: [id, x, y, title, subtitle?, tone?]  (x, y are centres)
   edges: [from, to, label?, 'dashed'?] */
const W = 140;
const H = 50;
const TONES = { plain: '#6b7590', hot: '#ff4d57', new: '#2ecc71', data: '#b57bff', work: '#ff9e3d', user: '#4cc9f0' };

function exit([, x, y], tx, ty) {
  const dx = tx - x;
  const dy = ty - y;
  const k = Math.min(dx ? (W / 2 + 3) / Math.abs(dx) : Infinity, dy ? (H / 2 + 3) / Math.abs(dy) : Infinity);
  return [x + dx * k, y + dy * k];
}

export function Flow({ id, nodes, edges, width = 760, height = 200, label }) {
  const by = Object.fromEntries(nodes.map((n) => [n[0], n]));
  return (
    <>
      <small className="cs-swipe">Swipe the diagram sideways →</small>
      <div className="cs-flow">
        <svg viewBox={`-2 0 ${width + 4} ${height}`} style={{ minWidth: Math.min(width, 640), maxWidth: width * 1.25 }} role="img" aria-label={label}>
          <defs>
            <marker id={`${id}-arrow`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" fill="#8f9bb3" />
            </marker>
          </defs>
          {edges.map(([a, b, text, style]) => {
            const [x1, y1] = exit(by[a], by[b][1], by[b][2]);
            const [x2, y2] = exit(by[b], by[a][1], by[a][2]);
            return (
              <g key={`${a}-${b}`}>
                <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#8f9bb3" strokeOpacity=".75" strokeWidth="1.5"
                  strokeDasharray={style === 'dashed' ? '5 5' : undefined} markerEnd={`url(#${id}-arrow)`} />
                {text && <text x={(x1 + x2) / 2} y={(y1 + y2) / 2 - 5} fontSize="10.5" fill="#cdd3e1" textAnchor="middle" className="cs-flow-label">{text}</text>}
              </g>
            );
          })}
          {nodes.map(([key, x, y, title, sub, tone = 'plain']) => (
            <g key={key}>
              <rect x={x - W / 2} y={y - H / 2} width={W} height={H} rx="11" fill="#0e111c" stroke={TONES[tone]} strokeWidth="1.6" />
              <text x={x} y={sub ? y - 3 : y + 4} fontSize="12" fontWeight="700" fill="#f4f6fb" textAnchor="middle">{title}</text>
              {sub && <text x={x} y={y + 14} fontSize="10" fill="#9aa4b8" textAnchor="middle">{sub}</text>}
            </g>
          ))}
        </svg>
      </div>
    </>
  );
}
