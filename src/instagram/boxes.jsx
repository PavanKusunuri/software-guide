import { motion } from 'framer-motion';

const TONE = { good: '#2ecc71', warn: '#f5c542', bad: '#ff3b4e', off: '#4b5563', plain: '#5b6785', hot: '#4cc9f0' };

// where the straight line from a box centre towards (tx, ty) leaves the box
function edgePoint(n, tx, ty) {
  const dx = tx - n.x;
  const dy = ty - n.y;
  const k = Math.min(dx ? n.w / 2 / Math.abs(dx) : Infinity, dy ? n.h / 2 / Math.abs(dy) : Infinity);
  return [n.x + dx * k, n.y + dy * k];
}

// A small box-and-arrow diagram. edges: [from, to, label?]. `lit` is a set of node ids and "a>b" edge keys.
export function ArchSvg({ view, nodes, edges, lit, label, onPick, id }) {
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const marker = `ah-${id}`;
  return (
    <div className="ig-scroll">
      <svg viewBox={`0 0 ${view[0]} ${view[1]}`} className="ig-arch" role="img" aria-label={label}>
        <defs>
          <marker id={marker} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" fill="#8f9bb3" />
          </marker>
        </defs>
        {edges.map(([a, b, text]) => {
          const from = byId[a];
          const to = byId[b];
          const [x1, y1] = edgePoint(from, to.x, to.y);
          const [x2, y2] = edgePoint(to, from.x, from.y);
          const on = !lit || lit.has(`${a}>${b}`);
          return (
            <g key={`${a}-${b}`} opacity={on ? 1 : 0.15}>
              <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={lit && on ? '#4cc9f0' : '#8f9bb3'} strokeWidth={lit && on ? 3 : 1.7} strokeDasharray="5 6" className="flow-line" markerEnd={`url(#${marker})`} />
              {text && <text x={(x1 + x2) / 2} y={(y1 + y2) / 2 - 6} fontSize="12" textAnchor="middle" fill="#9aa4b8">{text}</text>}
            </g>
          );
        })}
        {nodes.map((n, i) => {
          const color = TONE[n.tone ?? 'plain'];
          const lines = [n.sub, n.sub2].filter(Boolean);
          const top = n.y - n.h / 2;
          const mid = n.y - (lines.length * 15) / 2;
          return (
            <motion.g key={n.id} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: !lit || lit.has(n.id) ? 1 : 0.25, scale: 1 }} transition={{ delay: i * 0.03 }}
              onClick={onPick ? () => onPick(n.id) : undefined} style={{ cursor: onPick ? 'pointer' : 'default' }}>
              <rect x={n.x - n.w / 2} y={top} width={n.w} height={n.h} rx="12" fill="rgba(18,22,38,.96)" stroke={color} strokeWidth={n.tone ? 2 : 1.4} />
              <text x={n.x} y={mid + 5} fontSize="13.5" fontWeight="700" textAnchor="middle" fill="#f4f6fb">{n.icon} {n.title}</text>
              {lines.map((line, k) => <text key={line} x={n.x} y={mid + 23 + k * 15} fontSize="11.5" textAnchor="middle" fill="#9aa4b8">{line}</text>)}
            </motion.g>
          );
        })}
      </svg>
    </div>
  );
}

// A one-line process: chips joined by arrows. Wraps on narrow screens.
export function Flow({ steps, tone }) {
  return (
    <div className={`ig-flow ${tone ?? ''}`}>
      {steps.map((s, i) => (
        <span key={s}>
          {i > 0 && <i aria-hidden="true">→</i>}
          <b>{s}</b>
        </span>
      ))}
    </div>
  );
}

export function ChapterHead({ n, title, children, as: Heading = 'h2' }) {
  return (
    <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
      <span className="eyebrow">Chapter {n}</span>
      <Heading>{title}</Heading>
      <p>{children}</p>
    </motion.div>
  );
}

export const TryIt = ({ run, id, children = 'Try it in the simulator' }) => (
  <button className="btn small ig-try" onClick={() => run(id)}>🧪 {children} ↑</button>
);
