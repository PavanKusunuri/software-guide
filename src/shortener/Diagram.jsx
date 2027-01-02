import { motion } from 'framer-motion';
import { Particles, HEALTH_COLOR } from '../components/kit.jsx';
import { health } from '../sim/netflix.js';
import { TIERS, used, blocksOf, copiesOf, primaryOf, countOf, tierName, fmt, fmtTime } from './sim.js';

// box centre and size for every part of the system
const NODES = {
  users: { x: 62, y: 250, w: 104, h: 96 },
  edge: { x: 232, y: 80, w: 172, h: 112 },
  lb: { x: 232, y: 250, w: 156, h: 112 },
  api: { x: 466, y: 250, w: 192, h: 124 },
  keys: { x: 466, y: 80, w: 180, h: 112 },
  cache: { x: 736, y: 80, w: 180, h: 112 },
  db: { x: 736, y: 250, w: 192, h: 134 },
  queue: { x: 466, y: 422, w: 180, h: 112 },
  worker: { x: 736, y: 422, w: 192, h: 112 },
  store: { x: 924, y: 422, w: 124, h: 96 },
};

const EDGES = [
  { id: 'us-edge', d: 'M62,202 C62,110 92,80 146,80', color: '#4cc9f0' },
  { id: 'us-edgelb', d: 'M232,136 L232,194', color: '#6ab4ff', label: ['misses', 260, 170] },
  { id: 'us-lb', d: 'M114,250 L154,250', color: '#4cc9f0' },
  { id: 'us-api', d: 'M310,250 L370,250', color: '#4cc9f0' },
  { id: 'us-keys', d: 'M466,188 L466,136', color: '#f5c542', label: ['IDs', 485, 167] },
  { id: 'us-cache', d: 'M540,188 C552,112 584,80 646,80', color: '#b57bff', label: ['look up', 590, 128] },
  { id: 'us-db', d: 'M562,250 L640,250', color: '#2ecc71', label: ['miss / save', 601, 238] },
  { id: 'us-queue', d: 'M466,312 L466,366', color: '#ff9e3d', label: ['clicks', 492, 343] },
  { id: 'us-worker', d: 'M556,422 L640,422', color: '#ff9e3d' },
  { id: 'us-store', d: 'M832,422 L862,422', color: '#ff9e3d' },
];

const L = (n) => Math.log10(n + 1);
const press = (fn) => (e) => {
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); fn(); }
};

function Blocks({ tier, cfg, st, color, hot, left, top, width, onToggle }) {
  const bw = 19;
  const bh = 15;
  const gap = 4;
  const cols = tier === 'db' ? blocksOf(tier, cfg) : Math.min(blocksOf(tier, cfg), TIERS[tier].cols);
  const x0 = left + (width - (cols * (bw + gap) - gap)) / 2;

  const cell = (key, x, y, { text, strong, title, paint = color }) => {
    const dead = !!st.down[key];
    const act = () => onToggle(key);
    return (
      <g key={key} role="button" tabIndex={0} className="us-block" aria-pressed={dead}
        aria-label={`${title}: ${dead ? 'down, click to restore' : 'up, click to take down'}`}
        onClick={(e) => { e.stopPropagation(); act(); }} onKeyDown={press(act)}>
        <title>{`${title} · ${dead ? 'DOWN (click to restore)' : 'up (click to take down)'}`}</title>
        <rect x={x} y={y} width={bw} height={bh} rx={3.5} fill={dead ? '#12070b' : paint} fillOpacity={dead ? 1 : strong ? 0.95 : 0.45}
          stroke={dead ? '#ff3b4e' : paint} strokeWidth={dead ? 1.5 : 1.2} strokeDasharray={dead ? '3 2' : undefined} />
        <text x={x + bw / 2} y={y + 11.5} fontSize="10.5" fontWeight="800" textAnchor="middle" fill={dead ? '#ff8a93' : '#0a0c16'}>{dead ? '✕' : text}</text>
      </g>
    );
  };

  // `hot` = { square, color }: one square painted differently from the rest
  const paintOf = (i) => (hot && i === hot.square ? hot.color : color);

  if (tier === 'db') {
    return Array.from({ length: cols }, (_, i) => {
      const primary = primaryOf(i, cfg, st);
      const promoting = (st.promote[i] ?? 0) > 0;
      return (
        <g key={i}>
          {Array.from({ length: copiesOf(cfg) }, (__, m) =>
            cell(`db:${i}:${m}`, x0 + i * (bw + gap), top + m * (bh + 3), {
              text: m === primary ? 'P' : 'r', strong: m === primary, paint: paintOf(i), title: `Shard group ${i + 1}, ${m === primary ? 'primary' : 'replica'}`,
            }))}
          {promoting && <rect x={x0 + i * (bw + gap) - 2} y={top - 2} width={bw + 4} height={copiesOf(cfg) * (bh + 3) + 1} rx={5} fill="none" stroke="#f5c542" strokeWidth="2" className="us-blink" />}
        </g>
      );
    });
  }

  return Array.from({ length: blocksOf(tier, cfg) }, (_, i) =>
    cell(`${tier}:${i}`, x0 + (i % cols) * (bw + gap), top + Math.floor(i / cols) * (bh + gap), {
      text: '', strong: true, paint: paintOf(i), title: `${tierName(tier, cfg)}, square ${i + 1}`,
    }));
}

function Box({ id, icon, label, detail, util, count, off, selected, active, onSelect, children }) {
  const n = NODES[id];
  const left = n.x - n.w / 2;
  const top = n.y - n.h / 2;
  const lvl = off || util == null ? 'ok' : health(util);
  const color = off ? '#4b5563' : HEALTH_COLOR[lvl];
  const act = () => onSelect?.(id);
  return (
    <g onClick={act} style={{ cursor: onSelect ? 'pointer' : 'default' }}>
      {active && <rect x={left - 7} y={top - 7} width={n.w + 14} height={n.h + 14} rx={20} fill="none" stroke="#fff" strokeWidth="2.5" className="pulse-ring" />}
      {lvl === 'critical' && !off && <rect x={left - 4} y={top - 4} width={n.w + 8} height={n.h + 8} rx={18} fill="none" stroke={color} strokeWidth="2" className="pulse-ring" />}
      <rect x={left} y={top} width={n.w} height={n.h} rx={14} fill="rgba(14,17,28,.94)" stroke={selected ? '#fff' : color} strokeWidth={selected ? 2.4 : 1.5} strokeDasharray={off ? '5 5' : undefined} />
      <g role={onSelect ? 'button' : undefined} tabIndex={onSelect ? 0 : undefined} aria-label={onSelect ? `Inspect ${label}` : undefined} onKeyDown={press(act)} className="us-block">
        <text x={left + 10} y={top + 23} fontSize="18">{icon}</text>
        <text x={left + 36} y={top + 21} fontSize="12.5" fontWeight="700" fill={off ? '#8a93a6' : '#f4f6fb'}>{label}</text>
        {count != null && !off && <text x={left + n.w - 9} y={top + 40} fontSize="11.5" fontWeight="800" fill={color} textAnchor="end">×{count}</text>}
        <text x={left + 10} y={top + 40} fontSize="11.5" fill="#9aa4b8">{detail}</text>
      </g>
      {children}
      {util != null && !off && (
        <g>
          <rect x={left + 10} y={top + n.h - 11} width={n.w - 20} height={5} rx={2.5} fill="rgba(255,255,255,.08)" />
          <motion.rect x={left + 10} y={top + n.h - 11} height={5} rx={2.5} fill={color} initial={{ width: 0 }}
            animate={{ width: (n.w - 20) * Math.min(1, util) }} transition={{ duration: 0.45, ease: 'easeOut' }} />
        </g>
      )}
    </g>
  );
}

export default function Diagram({ cfg, st, sim, selected, onSelect, onToggle, trace }) {
  const hidden = {
    'us-edge': !cfg.edge, 'us-edgelb': !cfg.edge, 'us-keys': !used('keys', cfg), 'us-cache': !cfg.cache,
    'us-queue': cfg.analytics !== 'queue', 'us-worker': cfg.analytics !== 'queue', 'us-store': cfg.analytics !== 'queue',
  };
  // [how many dots, seconds per trip, share drawn in red]
  const flows = {
    'us-edge': [L(sim.loads.edge) * 2, 1.6, 0],
    'us-edgelb': [L(sim.originReads) * 1.5, 1.4, 1 - sim.redirectOk],
    'us-lb': [L(sim.loads.lb) * 1.8, 1.4, st.dnsDown ? 1 : 1 - sim.redirectOk],
    'us-api': [L(sim.loads.api) * 1.8, 1.2, 1 - sim.redirectOk],
    'us-keys': [L(sim.creates) * 1.2, 2.4, 1 - sim.keyOk],
    'us-cache': [L(sim.loads.cache) * 1.8, 1.3, 0],
    'us-db': [L(sim.dbReads + sim.dbWrites) * 1.8, 1.6, 1 - sim.createOk],
    'us-queue': [L(sim.events) * 1.8, 1.6, 1 - sim.queuePass],
    'us-worker': [L(sim.workerCap > 0 ? sim.workerIn : 0) * 1.8, 1.6, 0],
    'us-store': [L(sim.workerCap > 0 ? sim.workerIn : 0) * 0.6, 1.2, 0],
  };
  const tEdges = new Set(trace?.edges || []);
  const tNodes = new Set(trace?.nodes || []);

  const detail = {
    users: `${fmt(sim.clicks)} clicks/s`,
    edge: !cfg.edge ? 'OFF' : `${fmt(sim.edgeServed)}/s answered`,
    lb: `${fmt(sim.loads.lb)} req/s`,
    api: `${fmt(sim.loads.api)} req/s`,
    keys: !used('keys', cfg) ? 'not needed' : cfg.strategy === 'counter' ? `${fmt(sim.creates)} IDs/s` : st.keyLeft < 300 ? `blocks left: ${Math.round(st.keyLeft)} s` : 'hands out blocks',
    cache: !cfg.cache ? 'OFF' : st.dnsDown ? 'no requests' : `${Math.round(sim.hit * 100)}% hits`,
    db: sim.failingOver ? 'failing over…' : `${fmt(sim.dbWrites)} writes/s`,
    queue: cfg.analytics !== 'queue' ? (cfg.analytics === 'inline' ? 'unused: inline' : 'not counting') : `${fmt(sim.events)} events/s`,
    worker: cfg.analytics !== 'queue' ? 'unused' : sim.countDelay > 5 ? `behind: ${fmtTime(sim.countDelay)}` : `${fmt(sim.workerIn)} events/s`,
    store: 'click totals',
  };

  return (
    <svg viewBox="0 0 990 492" className="diagram" role="group" aria-label="URL shortener architecture. Click a small square to take a server down.">
      <defs>
        <pattern id="usdots" width="24" height="24" patternUnits="userSpaceOnUse">
          <circle cx="1.5" cy="1.5" r="1.1" fill="rgba(255,255,255,.07)" />
        </pattern>
      </defs>
      <rect width="990" height="492" fill="url(#usdots)" />

      {EDGES.map((e) => {
        if (hidden[e.id] && !tEdges.has(e.id)) return null;
        const [count, speed, drop] = flows[e.id];
        const lit = tEdges.has(e.id);
        return (
          <g key={e.id} opacity={trace && !lit ? 0.2 : 1}>
            <path id={e.id} d={e.d} fill="none" stroke={e.color} strokeOpacity={lit ? 0.9 : 0.28} strokeWidth={lit ? 3.4 : 2.2} strokeDasharray="4 7" className="flow-line" />
            {!trace && <Particles edge={e} count={count} drop={drop} speed={speed} />}
            {lit && (
              <circle r="8" fill="#fff" style={{ filter: `drop-shadow(0 0 10px ${e.color})` }}>
                <animateMotion dur="1.6s" repeatCount="indefinite"><mpath href={`#${e.id}`} /></animateMotion>
              </circle>
            )}
            {e.label && <text x={e.label[1]} y={e.label[2]} fontSize="11.5" fill={e.color} textAnchor="middle" className="us-edge-label">{e.label[0]}</text>}
          </g>
        );
      })}

      {Object.entries(NODES).map(([id, n]) => {
        const tier = TIERS[id];
        const off = tier ? !used(id, cfg) : id === 'store' && cfg.analytics !== 'queue';
        const name = tier ? tierName(id, cfg) : id === 'users' ? 'Users' : 'Stats';
        const icon = tier ? tier.icon : id === 'users' ? '👥' : '📈';
        const util = tier && !off ? sim.util[id] : null;
        let color = HEALTH_COLOR[util == null ? 'ok' : health(util)];
        // with a viral code, only the square that owns it takes the box's worst colour
        let hot = null;
        if ((id === 'cache' && sim.hotKey) || (id === 'db' && sim.hotShard)) {
          const square = id === 'db' ? 0 : Array.from({ length: blocksOf(id, cfg) }, (_, i) => i).find((i) => !st.down[`${id}:${i}`]);
          hot = { square, color };
          color = HEALTH_COLOR[health(sim.restUtil[id])];
        }
        return (
          <g key={id} opacity={trace && !tNodes.has(id) ? 0.28 : off ? 0.6 : 1}>
            <Box id={id} icon={icon} label={name} detail={detail[id]} util={util} off={off}
              count={tier ? fmt(countOf(id, cfg)) : null}
              selected={selected === id} active={tNodes.has(id)} onSelect={tier ? onSelect : undefined}>
              {tier && !off && <Blocks tier={id} cfg={cfg} st={st} color={color} hot={hot} left={n.x - n.w / 2} top={n.y - n.h / 2 + 48} width={n.w} onToggle={onToggle} />}
            </Box>
          </g>
        );
      })}

      {st.dnsDown && (
        <g className="us-blink">
          <rect x="300" y="150" width="390" height="30" rx="15" fill="#3b0d14" stroke="#ff3b4e" />
          <text x="495" y="170" textAnchor="middle" fontSize="13.5" fontWeight="800" fill="#ff8a93">📵 DNS is not answering: no requests arrive</text>
        </g>
      )}
    </svg>
  );
}
