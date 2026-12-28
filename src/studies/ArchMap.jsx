import { useId } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const W = 158;
const H = 80;

// state per node: { tone: 'ok'|'warm'|'hot'|'off', sub, meter (0..1), badge, isNew }
export default function ArchMap({ study, visible, state = {}, flow = () => ({}), onPick, label }) {
  const uid = useId().replace(/:/g, '');
  const at = Object.fromEntries(study.nodes.map((n) => [n.id, n]));
  const edges = study.edges.filter(([a, b, via]) => visible.has(a) && visible.has(b) && !via?.some((v) => visible.has(v)));

  return (
    <svg viewBox="0 0 950 400" className="cs-map" role="img" aria-label={label}>
      <defs>
        <pattern id={`${uid}g`} width="26" height="26" patternUnits="userSpaceOnUse">
          <path d="M26 0H0V26" fill="none" stroke="rgba(255,255,255,.045)" />
        </pattern>
        <linearGradient id={`${uid}n`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1b2036" />
          <stop offset="1" stopColor="#0d101c" />
        </linearGradient>
      </defs>
      <rect width="950" height="400" fill={`url(#${uid}g)`} />

      {edges.map(([a, b]) => {
        const id = `${uid}-${a}-${b}`;
        const { count = 3, bad = 0 } = flow(a, b);
        const n = Math.max(0, Math.min(10, Math.round(count)));
        return (
          <g key={id}>
            <motion.path id={id} d={`M${at[a].x},${at[a].y} L${at[b].x},${at[b].y}`} fill="none" stroke={study.accent}
              strokeOpacity=".32" strokeWidth="2" strokeDasharray="4 7" className="flow-line"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} />
            {Array.from({ length: n }, (_, i) => {
              const red = i < Math.ceil(n * bad);
              const color = red ? '#ff3b4e' : study.accent;
              return (
                <circle key={i} r={red ? 4.5 : 3.4} fill={color} style={{ filter: `drop-shadow(0 0 5px ${color})` }}>
                  <animateMotion dur="1.8s" begin={`-${((i / n) * 1.8).toFixed(2)}s`} repeatCount="indefinite">
                    <mpath href={`#${id}`} />
                  </animateMotion>
                </circle>
              );
            })}
          </g>
        );
      })}

      <AnimatePresence>
        {study.nodes.filter((n) => visible.has(n.id)).map((n) => {
          const s = state[n.id] || {};
          const color = { ok: study.accent, warm: '#f5c542', hot: '#ff3b4e', off: '#4b5563' }[s.tone || 'ok'];
          const left = n.x - W / 2;
          const top = n.y - H / 2;
          return (
            <motion.g key={n.id} initial={{ opacity: 0, scale: 0.3 }} animate={{ opacity: s.tone === 'off' ? 0.45 : 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.3 }} transition={{ type: 'spring', stiffness: 220, damping: 18 }}
              style={{ transformOrigin: `${n.x}px ${n.y}px`, cursor: onPick ? 'pointer' : 'default' }} onClick={() => onPick?.(n.id)}>
              {(s.tone === 'hot' || s.isNew) && (
                <rect x={left - 5} y={top - 5} width={W + 10} height={H + 10} rx={18} fill="none" stroke={s.isNew ? '#fff' : color} strokeWidth="2" className="pulse-ring" />
              )}
              <rect x={left} y={top} width={W} height={H} rx={14} fill={`url(#${uid}n)`} stroke={color} strokeWidth="1.7"
                style={{ filter: `drop-shadow(0 0 ${s.tone === 'hot' ? 16 : 7}px ${color}77)` }} />
              <text x={left + 12} y={top + 32} fontSize="24">{n.icon}</text>
              {s.badge && <text x={left + W - 12} y={top + 24} fontSize="15" fontWeight="800" textAnchor="end" fill={color}>{s.badge}</text>}
              <text x={left + 12} y={top + 55} fontSize="14" fontWeight="700" fill="#f4f6fb">{n.label}</text>
              {s.sub && <text x={left + 12} y={top + 71} fontSize="12" fill="#9aa4b8">{s.sub}</text>}
              {s.meter != null && (
                <g>
                  <rect x={left + 48} y={top + 24} width={52} height={5} rx={2.5} fill="rgba(255,255,255,.1)" />
                  <motion.rect x={left + 48} y={top + 24} height={5} rx={2.5} fill={color} initial={{ width: 0 }} animate={{ width: 52 * Math.min(1, s.meter) }} />
                </g>
              )}
            </motion.g>
          );
        })}
      </AnimatePresence>
    </svg>
  );
}
