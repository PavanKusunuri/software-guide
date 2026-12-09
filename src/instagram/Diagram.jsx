import { motion } from 'framer-motion';
import { Particles, HEALTH_COLOR } from '../components/kit.jsx';
import { health } from '../sim/netflix.js';
import { TIERS, used, blocksOf, copiesOf, primaryOf, fmt, fmtTime } from './sim.js';

// box centre and size for every part of the system
const NODES = {
  users: { x: 62, y: 70, w: 104, h: 96 },
  cdn: { x: 252, y: 70, w: 180, h: 112 },
  origin: { x: 497, y: 70, w: 180, h: 112 },
  store: { x: 742, y: 70, w: 160, h: 96 },
  lb: { x: 150, y: 245, w: 132, h: 112 },
  api: { x: 368, y: 245, w: 192, h: 124 },
  cache: { x: 630, y: 245, w: 180, h: 124 },
  db: { x: 882, y: 245, w: 192, h: 134 },
  ranker: { x: 150, y: 428, w: 180, h: 112 },
  feed: { x: 630, y: 428, w: 180, h: 112 },
  fan: { x: 882, y: 428, w: 192, h: 112 },
  queue: { x: 368, y: 576, w: 180, h: 100 },
  media: { x: 650, y: 576, w: 180, h: 100 },
};

const EDGES = [
  { id: 'ig-cdn', d: 'M114,70 L162,70', color: '#4cc9f0' },
  { id: 'ig-origin', d: 'M342,70 L407,70', color: '#6ab4ff', label: ['misses', 374, 60] },
  { id: 'ig-store', d: 'M587,70 L662,70', color: '#6ab4ff' },
  { id: 'ig-lb', d: 'M62,118 C62,200 66,245 84,245', color: '#4cc9f0' },
  { id: 'ig-api', d: 'M216,245 L272,245', color: '#4cc9f0' },
  { id: 'ig-cache', d: 'M464,245 L540,245', color: '#b57bff', label: ['read', 502, 235] },
  { id: 'ig-db', d: 'M720,245 L786,245', color: '#2ecc71', label: ['miss / write', 753, 169] },
  { id: 'ig-rank', d: 'M286,307 C260,350 240,372 212,372', color: '#ff7ac6', label: ['rank', 276, 354] },
  { id: 'ig-feed', d: 'M440,307 C460,380 490,428 540,428', color: '#f5c542', label: ['read feed', 486, 374] },
  { id: 'ig-queue', d: 'M368,307 L368,526', color: '#ff9e3d', label: ['tasks', 394, 470] },
  { id: 'ig-media', d: 'M458,576 L560,576', color: '#ff9e3d' },
  { id: 'ig-render', d: 'M740,552 C754,540 754,520 754,500 L754,118', color: '#8f9bb3', label: ['renditions', 754, 330] },
  { id: 'ig-fan', d: 'M458,552 C560,506 760,500 842,484', color: '#f5c542' },
  { id: 'ig-insert', d: 'M786,428 L720,428', color: '#f5c542', label: ['push', 753, 418] },
];

const L = (n) => Math.log10(n + 1);
const press = (fn) => (e) => {
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); fn(); }
};

function Blocks({ tier, cfg, st, color, left, top, width, onToggle }) {
  const regionGone = st.regionDown && cfg.regions === 1 && tier !== 'cdn';
  const bw = 19;
  const bh = 15;
  const gap = 4;
  const cols = tier === 'db' ? blocksOf(tier, cfg) : Math.min(blocksOf(tier, cfg), TIERS[tier].cols);
  const x0 = left + (width - (cols * (bw + gap) - gap)) / 2;

  const cell = (key, x, y, { text, strong, title }) => {
    const dead = !!st.down[key] || regionGone;
    const act = () => onToggle(key);
    return (
      <g key={key} role="button" tabIndex={0} className="ig-block" aria-pressed={dead}
        aria-label={`${title}: ${dead ? 'down, click to restore' : 'up, click to take down'}`}
        onClick={(e) => { e.stopPropagation(); act(); }} onKeyDown={press(act)}>
        <title>{`${title} · ${dead ? 'DOWN (click to restore)' : 'up (click to take down)'}`}</title>
        <rect x={x} y={y} width={bw} height={bh} rx={3.5} fill={dead ? '#12070b' : color} fillOpacity={dead ? 1 : strong ? 0.95 : 0.45}
          stroke={dead ? '#ff3b4e' : color} strokeWidth={dead ? 1.5 : 1.2} strokeDasharray={dead ? '3 2' : undefined} />
        <text x={x + bw / 2} y={y + 11.5} fontSize="10.5" fontWeight="800" textAnchor="middle" fill={dead ? '#ff8a93' : '#0a0c16'}>{dead ? '✕' : text}</text>
      </g>
    );
  };

  if (tier === 'db') {
    return Array.from({ length: cols }, (_, i) => {
      const primary = primaryOf(i, cfg, st);
      const promoting = (st.promote[i] ?? 0) > 0;
      return (
        <g key={i}>
          {Array.from({ length: copiesOf(cfg) }, (__, m) =>
            cell(`db:${i}:${m}`, x0 + i * (bw + gap), top + m * (bh + 3), {
              text: m === primary ? 'P' : 'r', strong: m === primary, title: `Shard group ${i + 1}, ${m === primary ? 'primary' : 'replica'}`,
            }))}
          {promoting && <rect x={x0 + i * (bw + gap) - 2} y={top - 2} width={bw + 4} height={copiesOf(cfg) * (bh + 3) + 1} rx={5} fill="none" stroke="#f5c542" strokeWidth="2" className="ig-blink" />}
        </g>
      );
    });
  }

  return Array.from({ length: blocksOf(tier, cfg) }, (_, i) =>
    cell(`${tier}:${i}`, x0 + (i % cols) * (bw + gap), top + Math.floor(i / cols) * (bh + gap), {
      text: '', strong: true, title: `${TIERS[tier].name} block ${i + 1}`,
    }));
}

function Box({ id, icon, label, detail, util, count, off, selected, active, onSelect, children }) {
  const n = NODES[id];
  const left = n.x - n.w / 2;
  const top = n.y - n.h / 2;
  const lvl = off || util == null ? 'ok' : health(util);
  const color = off ? '#4b5563' : HEALTH_COLOR[lvl];
  const act = () => onSelect(id);
  return (
    <g onClick={act} style={{ cursor: 'pointer' }}>
      {active && <rect x={left - 7} y={top - 7} width={n.w + 14} height={n.h + 14} rx={20} fill="none" stroke="#fff" strokeWidth="2.5" className="pulse-ring" />}
      {lvl === 'critical' && !off && <rect x={left - 4} y={top - 4} width={n.w + 8} height={n.h + 8} rx={18} fill="none" stroke={color} strokeWidth="2" className="pulse-ring" />}
      <rect x={left} y={top} width={n.w} height={n.h} rx={14} fill="rgba(14,17,28,.94)" stroke={selected ? '#fff' : color} strokeWidth={selected ? 2.4 : 1.5} strokeDasharray={off ? '5 5' : undefined} />
      <g role="button" tabIndex={0} aria-label={`Inspect ${label}`} onKeyDown={press(act)} className="ig-block">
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
  const dead = st.dnsDown;
  const flows = {
    'ig-cdn': [cfg.cdn ? L(sim.gbps) * 3 : 0, 1.4, 1 - sim.mediaOk],
    'ig-origin': [L(sim.originLoad) * 2.5, 1.8, 1 - sim.mediaOk],
    'ig-store': [L(sim.originLoad) * 2, 2, 0],
    'ig-lb': [L(sim.total) * 1.8, 1.4, dead ? 1 : 1 - sim.success],
    'ig-api': [L(sim.apiIn) * 1.8, 1.2, 1 - sim.success],
    'ig-cache': [cfg.useCache ? L(sim.cacheOps) * 1.8 : 0, 1.3, 0],
    'ig-db': [L(sim.dbReads + sim.writes) * 2, 1.6, 1 - sim.writePass],
    'ig-rank': [cfg.ranking ? L(sim.rankDemand) * 1.8 : 0, 2, 1 - sim.ranked],
    'ig-feed': [cfg.fanout !== 'pull' ? L(sim.feed) * 2 : 0, 2, 1 - sim.feedOk],
    'ig-queue': [cfg.queue ? L(sim.jobs) * 2 : 0, 2.4, 0],
    'ig-media': [cfg.queue ? L(sim.mediaIn) * 2.4 : 0, 1.6, 0],
    'ig-render': [cfg.queue ? L(sim.mediaIn) * 1.8 : 0, 4, 0],
    'ig-fan': [cfg.queue && cfg.fanout !== 'pull' ? L(sim.insertDemand) * 1.6 : 0, 2.4, 0],
    'ig-insert': [cfg.queue && cfg.fanout !== 'pull' ? L(sim.fanCap > 0 ? sim.insertDemand : 0) * 1.6 : 0, 1.4, 0],
  };
  const hidden = {
    'ig-cdn': !cfg.cdn, 'ig-origin': !cfg.cdn, 'ig-rank': !cfg.ranking, 'ig-feed': cfg.fanout === 'pull', 'ig-queue': !cfg.queue,
    'ig-media': !cfg.queue, 'ig-render': !cfg.queue, 'ig-fan': !cfg.queue || cfg.fanout === 'pull', 'ig-insert': !cfg.queue || cfg.fanout === 'pull',
  };
  const tEdges = new Set(trace?.edges || []);
  const tNodes = new Set(trace?.nodes || []);

  const detail = {
    users: `${fmt(sim.dau)} a day`,
    cdn: !cfg.cdn ? 'OFF' : `${fmt(sim.gbps)} Gbps peak`,
    origin: `${fmt(sim.originLoad)} Gbps`,
    store: 'all photos & video',
    lb: `${fmt(sim.total)} req/s`,
    api: `${fmt(sim.apiIn)} req/s`,
    cache: !cfg.useCache ? 'OFF' : st.dnsDown ? 'no requests' : `${Math.round(sim.hit * 100)}% hits`,
    db: sim.failingOver ? 'failing over…' : `${fmt(sim.writes)} writes/s`,
    ranker: !cfg.ranking ? 'OFF: newest first' : st.dnsDown ? 'no requests' : `${Math.round(sim.ranked * 100)}% of feeds ranked`,
    feed: cfg.fanout === 'pull' ? 'unused (pull)' : `${fmt(sim.feedLoad)} ops/s`,
    queue: !cfg.queue ? 'OFF: all inline' : `${fmt(sim.jobs)} jobs/s`,
    media: !cfg.queue ? 'inside app servers' : sim.mediaDelay > 5 ? `behind: ${fmtTime(sim.mediaDelay)}` : `${fmt(sim.mediaIn)} uploads/s`,
    fan: cfg.fanout === 'pull' ? 'unused (pull)' : !cfg.queue ? 'inside app servers' : sim.fanDelay > 5 ? `behind: ${fmtTime(sim.fanDelay)}` : `${fmt(sim.insertDemand)} inserts/s`,
  };

  return (
    <svg viewBox="0 0 990 636" className="diagram" role="group" aria-label="Instagram-style architecture. Click a small square to take a server down.">
      <defs>
        <pattern id="igdots" width="24" height="24" patternUnits="userSpaceOnUse">
          <circle cx="1.5" cy="1.5" r="1.1" fill="rgba(255,255,255,.07)" />
        </pattern>
      </defs>
      <rect width="990" height="636" fill="url(#igdots)" />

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
            {e.label && <text x={e.label[1]} y={e.label[2]} fontSize="11.5" fill={e.color} textAnchor="middle" className="ig-edge-label">{e.label[0]}</text>}
          </g>
        );
      })}
      {!cfg.cdn && (
        <path d="M114,94 C200,150 360,140 420,118" fill="none" stroke="#ff9e3d" strokeWidth="2.2" strokeDasharray="4 7" className="flow-line" />
      )}

      {Object.entries(NODES).map(([id, n]) => {
        const tier = TIERS[id];
        const off = tier ? !used(id, cfg) : false;
        const name = tier ? tier.name : id === 'users' ? 'Users' : 'Storage';
        const icon = tier ? tier.icon : id === 'users' ? '👥' : '🪣';
        const util = tier && !off ? sim.util[id] : null;
        const color = HEALTH_COLOR[util == null ? 'ok' : health(util)];
        return (
          <g key={id} opacity={trace && !tNodes.has(id) ? 0.28 : off ? 0.6 : 1}>
            <Box id={id} icon={icon} label={name} detail={detail[id]} util={util} off={off}
              count={tier ? fmt(id === 'db' ? cfg.n.db : cfg.n[id]) : null}
              selected={selected === id} active={tNodes.has(id)} onSelect={onSelect}>
              {tier && !off && <Blocks tier={id} cfg={cfg} st={st} color={color} left={n.x - n.w / 2} top={n.y - n.h / 2 + 48} width={n.w} onToggle={onToggle} />}
            </Box>
          </g>
        );
      })}

      {(st.dnsDown || st.regionDown) && (
        <g className="ig-blink">
          <rect x="300" y="146" width="390" height="30" rx="15" fill="#3b0d14" stroke="#ff3b4e" />
          <text x="495" y="166" textAnchor="middle" fontSize="13.5" fontWeight="800" fill="#ff8a93">
            {st.dnsDown ? '📵 DNS is not answering: no requests arrive' : cfg.regions === 3 ? '🌗 1 of 3 regions is down' : '🌑 Your only region is down'}
          </text>
        </g>
      )}
    </svg>
  );
}
