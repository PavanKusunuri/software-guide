import { motion, AnimatePresence } from 'framer-motion';
import { health } from '../sim/netflix.js';

export const HEALTH_COLOR = { ok: '#2ecc71', warm: '#f5c542', hot: '#ff8a3d', critical: '#ff3b4e' };

export const clampN = (v, a, b) => Math.min(b, Math.max(a, v));

export function Particles({ edge, count, drop, speed }) {
  const n = clampN(Math.round(count), 0, 16);
  const bad = Math.round(n * clampN(drop, 0, 1));
  return Array.from({ length: n }, (_, i) => {
    const dur = speed;
    const red = i < bad;
    return (
      <circle key={i} r={red ? 4 : 3.2} fill={red ? '#ff3b4e' : edge.color} opacity={0.95}
        style={{ filter: `drop-shadow(0 0 4px ${red ? '#ff3b4e' : edge.color})` }}>
        <animateMotion dur={`${dur}s`} begin={`-${((i / n) * dur).toFixed(2)}s`} repeatCount="indefinite">
          <mpath href={`#${edge.id}`} />
        </animateMotion>
      </circle>
    );
  });
}

export function Blades({ count, x, y, w, color }) {
  const show = Math.min(count, 24);
  const cols = 12;
  const size = 7;
  const gap = 3;
  const total = Math.min(show, cols) * (size + gap) - gap;
  const startX = x + (w - total) / 2;
  return (
    <g>
      {Array.from({ length: show }, (_, i) => (
        <motion.rect
          key={i}
          x={startX + (i % cols) * (size + gap)}
          y={y + Math.floor(i / cols) * (size + gap)}
          width={size}
          height={size}
          rx={2}
          fill={color}
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: [0.55, 1, 0.55], scale: 1 }}
          transition={{ opacity: { repeat: Infinity, duration: 1.6, delay: (i % 7) * 0.12 }, scale: { type: 'spring' } }}
          style={{ transformOrigin: 'center', transformBox: 'fill-box' }}
        />
      ))}
      {count > 24 && (
        <text x={startX + cols * (size + gap) + 2} y={y + size + (count > 12 ? gap + size : 0)} fontSize="9" fill="#9aa4b8">
          +{count - 24}
        </text>
      )}
    </g>
  );
}

export function Node({ id, n, icon, label, util, count, detail, selected, onSelect, flash, off, active }) {
  const lvl = off ? 'ok' : util == null ? 'ok' : health(util);
  const color = off ? '#4b5563' : HEALTH_COLOR[lvl];
  const left = n.x - n.w / 2;
  const top = n.y - n.h / 2;
  const pct = util == null ? 0 : clampN(util, 0, 1);
  return (
    <motion.g
      onClick={() => onSelect(id)}
      style={{ cursor: 'pointer', transformOrigin: `${n.x}px ${n.y}px` }}
      whileHover={{ scale: 1.04 }}
      animate={flash ? { x: [0, -7, 7, -5, 5, 0], scale: [1, 0.96, 1.03, 1] } : { x: 0 }}
      transition={{ duration: 0.5 }}
    >
      {active && (
        <rect x={left - 8} y={top - 8} width={n.w + 16} height={n.h + 16} rx={22} fill="none" stroke="#ffffff" strokeWidth="2.5" className="pulse-ring" />
      )}
      {lvl === 'critical' && !off && (
        <rect x={left - 5} y={top - 5} width={n.w + 10} height={n.h + 10} rx={20} fill="none" stroke={color} strokeWidth="2" className="pulse-ring" />
      )}
      <rect x={left} y={top} width={n.w} height={n.h} rx={16} fill="rgba(14,17,28,.92)" stroke={selected ? '#fff' : color}
        strokeWidth={selected ? 2.5 : 1.6} style={{ filter: `drop-shadow(0 0 ${lvl === 'ok' ? 6 : 14}px ${color}66)`, transition: 'stroke .4s' }} />
      <text x={left + 12} y={top + 28} fontSize="24">{icon}</text>
      <text x={left + 44} y={top + 25} fontSize="13.5" fontWeight="700" fill="#f4f6fb">{label}</text>
      {count != null && count > 0 && (
        <g>
          <rect x={left + n.w - 44} y={top + 8} width={34} height={20} rx={10} fill={color} opacity=".18" />
          <text x={left + n.w - 27} y={top + 22} fontSize="13" fontWeight="800" fill={color} textAnchor="middle">×{count}</text>
        </g>
      )}
      <text x={left + 12} y={top + 47} fontSize="12.5" fill="#9aa4b8">{detail}</text>
      {count != null && count > 0 && <Blades count={count} x={left + 12} y={top + 56} w={n.w - 24} color={color} />}
      {util != null && !off && (
        <g>
          <rect x={left + 12} y={top + n.h - 18} width={n.w - 24} height={6} rx={3} fill="rgba(255,255,255,.08)" />
          <motion.rect x={left + 12} y={top + n.h - 18} height={6} rx={3} fill={color} initial={{ width: 0.01 }}
            animate={{ width: (n.w - 24) * pct }} transition={{ type: 'spring', stiffness: 90, damping: 20 }} />
        </g>
      )}
      <AnimatePresence>
        {flash && (
          <motion.text key={flash} x={n.x} y={n.y} fontSize="40" textAnchor="middle"
            initial={{ opacity: 1, y: 0, scale: 0.6 }} animate={{ opacity: 0, y: -40, scale: 1.6 }} exit={{ opacity: 0 }} transition={{ duration: 0.9 }}>
            💥
          </motion.text>
        )}
      </AnimatePresence>
    </motion.g>
  );
}

