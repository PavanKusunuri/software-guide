// Small static box-and-arrow diagrams for the chapters.
// nodes: [id, x, y, title, subtitle?, tone?]  (x, y are centres)
// edges: [from, to, label?, 'dashed'?]
const W = 136;
const H = 50;
const TONES = { plain: '#6b7590', hot: '#ff4d57', new: '#2ecc71', data: '#b57bff', work: '#ff9e3d', user: '#4cc9f0' };

// where the line from a box centre towards (tx, ty) leaves the box
function exit([, x, y], tx, ty) {
  const dx = tx - x;
  const dy = ty - y;
  const k = Math.min(dx ? (W / 2 + 3) / Math.abs(dx) : Infinity, dy ? (H / 2 + 3) / Math.abs(dy) : Infinity);
  return [x + dx * k, y + dy * k];
}

export default function Flow({ id, nodes, edges, width = 760, height = 205, label }) {
  const by = Object.fromEntries(nodes.map((n) => [n[0], n]));
  return (
    <>
      <small className="ub-swipe">Swipe the diagram sideways →</small>
      <div className="ub-flow">
        <svg viewBox={`0 0 ${width} ${height}`} style={{ minWidth: Math.min(width, 620), maxWidth: width * 1.25 }} role="img" aria-label={label}>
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
                {text && <text x={(x1 + x2) / 2} y={(y1 + y2) / 2 - 5} fontSize="10.5" fill="#cdd3e1" textAnchor="middle" className="ub-flow-label">{text}</text>}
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
