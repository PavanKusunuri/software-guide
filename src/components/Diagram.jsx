import { motion, AnimatePresence } from 'framer-motion';
import { health, fmt, CAP } from '../sim/netflix.js';

const HEALTH_COLOR = { ok: '#2ecc71', warm: '#f5c542', hot: '#ff8a3d', critical: '#ff3b4e' };

const NODES = {
  users: { x: 90, y: 300, w: 124, h: 96 },
  lb: { x: 270, y: 300, w: 130, h: 92 },
  api: { x: 470, y: 300, w: 164, h: 104 },
  cache: { x: 695, y: 215, w: 154, h: 96 },
  db: { x: 880, y: 395, w: 150, h: 104 },
  cdn: { x: 470, y: 92, w: 196, h: 96 },
  origin: { x: 860, y: 92, w: 150, h: 92 },
};

const EDGES = [
  { id: 'e-users-lb', d: 'M152,300 L203,300', color: '#4cc9f0', label: null },
  { id: 'e-lb-api', d: 'M336,300 L386,300', color: '#4cc9f0', label: null },
  { id: 'e-api-cache', d: 'M552,288 C600,288 600,215 616,215', color: '#b57bff', label: ['cache lookups', 568, 252] },
  { id: 'e-cache-db', d: 'M772,232 C850,232 880,290 880,342', color: '#ff9e3d', label: ['cache misses', 905, 300] },
  { id: 'e-users-cdn', d: 'M90,250 C90,92 220,92 370,92', color: '#e50914', label: ['video stream', 160, 140] },
  { id: 'e-cdn-origin', d: 'M570,92 L784,92', color: '#f5c542', label: ['cache fill (misses)', 677, 78] },
];

const clampN = (v, a, b) => Math.min(b, Math.max(a, v));

function Particles({ edge, count, drop, speed }) {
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

function Blades({ count, x, y, w, color }) {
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

function Node({ id, n, icon, label, util, count, detail, selected, onSelect, flash, off }) {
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
      {lvl === 'critical' && !off && (
        <rect x={left - 5} y={top - 5} width={n.w + 10} height={n.h + 10} rx={20} fill="none" stroke={color} strokeWidth="2" className="pulse-ring" />
      )}
      <rect x={left} y={top} width={n.w} height={n.h} rx={16} fill="rgba(14,17,28,.92)" stroke={selected ? '#fff' : color}
        strokeWidth={selected ? 2.5 : 1.6} style={{ filter: `drop-shadow(0 0 ${lvl === 'ok' ? 6 : 14}px ${color}66)`, transition: 'stroke .4s' }} />
      <text x={left + 12} y={top + 28} fontSize="24">{icon}</text>
      <text x={left + 44} y={top + 25} fontSize="14" fontWeight="700" fill="#f4f6fb">{label}</text>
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
          <motion.rect x={left + 12} y={top + n.h - 18} height={6} rx={3} fill={color} initial={{ width: 0 }}
            animate={{ width: (n.w - 24) * pct }} transition={{ type: 'spring', stiffness: 90, damping: 18 }} />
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

export default function Diagram({ cfg, sim, selected, onSelect, flash }) {
  const u = sim.util;
  const dropOf = { 'e-users-lb': sim.drops.lb, 'e-lb-api': sim.drops.api, 'e-api-cache': 0, 'e-cache-db': sim.drops.db, 'e-users-cdn': 1 - sim.videoOk, 'e-cdn-origin': sim.drops.origin };
  const flows = {
    'e-users-lb': [Math.log10(sim.reqRps + 1) * 2, 2.2],
    'e-lb-api': [Math.log10(sim.apiIn + 1) * 2, 2.2],
    'e-api-cache': [Math.log10(sim.apiServed + 1) * 2, 2.6],
    'e-cache-db': [Math.log10(sim.dbIn + 1) * 2, 2.8],
    'e-users-cdn': [cfg.cdn === 0 ? 0 : Math.log10(sim.demand + 1) * 3.2, 3.4],
    'e-cdn-origin': [Math.log10(sim.originLoad + 1) * 3.2, 3.2],
  };
  // when CDN is off, route all video to origin visually
  const cdnOff = cfg.cdn === 0;

  return (
    <svg viewBox="0 0 1000 480" className="diagram" role="img" aria-label="Netflix-style architecture diagram">
      <defs>
        <pattern id="dots" width="24" height="24" patternUnits="userSpaceOnUse">
          <circle cx="1.5" cy="1.5" r="1.1" fill="rgba(255,255,255,.07)" />
        </pattern>
      </defs>
      <rect width="1000" height="480" fill="url(#dots)" />

      {EDGES.map((e) => (
        <g key={e.id}>
          <path id={e.id} d={e.d} fill="none" stroke={e.color} strokeOpacity=".28" strokeWidth="2.2" strokeDasharray="4 7" className="flow-line" />
          <Particles edge={e} count={flows[e.id][0]} drop={dropOf[e.id]} speed={flows[e.id][1]} />
          {e.label && (
            <text x={e.label[1]} y={e.label[2]} fontSize="12" fill={e.color} textAnchor="middle" opacity=".85">{e.label[0]}</text>
          )}
        </g>
      ))}

      <Node id="users" n={NODES.users} icon="👥" label="Viewers" util={null} count={null} detail={`${fmt(sim.viewers)} online`} selected={selected === 'users'} onSelect={onSelect} />
      <Node id="lb" n={NODES.lb} icon="🚦" label="Load Balancer" util={u.lb} detail={`${fmt(sim.reqRps)} req/s`} selected={selected === 'lb'} onSelect={onSelect} />
      <Node id="api" n={NODES.api} icon="🖥️" label="API Servers" util={u.api} count={cfg.api} detail={`${fmt(sim.apiIn)} / ${fmt(cfg.api * CAP.api)} rps`} selected={selected === 'api'} onSelect={onSelect} flash={flash?.id === 'api' ? flash.t : null} />
      <Node id="cache" n={NODES.cache} icon="⚡" label="Cache" util={u.cache} count={cfg.cache} detail={`${Math.round(sim.hitRatio * 100)}% hit ratio`} selected={selected === 'cache'} onSelect={onSelect} flash={flash?.id === 'cache' ? flash.t : null} />
      <Node id="db" n={NODES.db} icon="🗄️" label="Database" util={u.db} count={cfg.db} detail={`${fmt(sim.dbIn)} / ${fmt(cfg.db * CAP.db)} qps`} selected={selected === 'db'} onSelect={onSelect} flash={flash?.id === 'db' ? flash.t : null} />
      <Node id="cdn" n={NODES.cdn} icon="🌍" label="CDN" util={cdnOff ? null : u.cdn} count={cfg.cdn} off={cdnOff} detail={cdnOff ? 'OFF — add appliances' : `${fmt(sim.cdnServed)} / ${fmt(cfg.cdn * CAP.cdn)} Gbps`} selected={selected === 'cdn'} onSelect={onSelect} flash={flash?.id === 'cdn' ? flash.t : null} />
      <Node id="origin" n={NODES.origin} icon="📦" label="Origin (S3)" util={u.origin} detail={`${fmt(sim.originLoad)} / ${CAP.origin} Gbps`} selected={selected === 'origin'} onSelect={onSelect} />
    </svg>
  );
}
