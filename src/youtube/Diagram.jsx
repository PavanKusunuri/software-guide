import { motion } from 'framer-motion';
import { fmt, health } from '../sim/netflix.js';
import { Particles, HEALTH_COLOR } from '../components/kit.jsx';
import {
  tileCount, tileLostWithDc, dbMemberLostWithDc, shardCols, dbReplicas, dbShards, used, fmtGbps, fmtMin,
} from './sim.js';

const NODES = {
  viewers: { x: 66, y: 200, w: 112, h: 112 },
  edge: { x: 300, y: 68, w: 200, h: 112 },
  video: { x: 570, y: 68, w: 200, h: 112 },
  thumb: { x: 850, y: 68, w: 200, h: 112 },
  web: { x: 300, y: 242, w: 200, h: 112 },
  mcache: { x: 570, y: 242, w: 200, h: 112 },
  db: { x: 850, y: 281, w: 220, h: 190 },
  recs: { x: 300, y: 416, w: 200, h: 112 },
  events: { x: 570, y: 416, w: 200, h: 112 },
  creators: { x: 66, y: 590, w: 112, h: 96 },
  upload: { x: 241, y: 590, w: 190, h: 112 },
  queue: { x: 420, y: 590, w: 112, h: 96 },
  worker: { x: 600, y: 590, w: 190, h: 112 },
  storage: { x: 850, y: 590, w: 200, h: 112 },
};

const EDGES = [
  { id: 'yt-edge', d: 'M84,144 C100,80 140,60 200,60', color: '#ff4d57', label: ['video', 112, 76] },
  { id: 'yt-page', d: 'M122,220 L200,236', color: '#4cc9f0', label: ['pages', 160, 218] },
  { id: 'yt-fill', d: 'M470,68 L400,68', color: '#ff4d57', label: ['misses', 435, 58] },
  { id: 'yt-direct', d: 'M90,144 C150,-6 380,-4 478,34', color: '#ff4d57', label: ['video', 150, 40] },
  { id: 'yt-thumb', d: 'M116,150 C250,128 600,150 750,96', color: '#6ab4ff', label: ['thumbnails', 640, 150] },
  { id: 'yt-cache', d: 'M400,242 L470,242', color: '#b57bff', label: null },
  { id: 'yt-db', d: 'M670,242 L740,242', color: '#2ecc71', label: ['miss', 705, 232] },
  { id: 'yt-nocache', d: 'M400,224 C470,170 670,170 740,224', color: '#2ecc71', label: ['every read', 570, 178] },
  { id: 'yt-recs', d: 'M300,298 L300,360', color: '#f5c542', label: ['up next', 330, 332] },
  { id: 'yt-events', d: 'M400,280 C440,320 450,380 470,404', color: '#e5589b', label: ['views', 446, 330] },
  { id: 'yt-agg', d: 'M670,410 C710,400 715,370 740,350', color: '#e5589b', label: ['totals', 722, 408] },
  { id: 'yt-up', d: 'M122,590 L146,590', color: '#ff9e3d', label: null },
  { id: 'yt-queue', d: 'M336,590 L364,590', color: '#ff9e3d', label: null },
  { id: 'yt-work', d: 'M476,590 L505,590', color: '#ff9e3d', label: null },
  { id: 'yt-out', d: 'M695,590 L750,590', color: '#ff9e3d', label: ['renditions', 722, 580] },
  { id: 'yt-raw', d: 'M241,646 C320,692 700,692 800,646', color: '#8f9bb3', label: ['original file', 520, 674] },
  { id: 'yt-store', d: 'M950,590 C1012,520 1004,60 700,22 L670,26', color: '#8f9bb3', label: null },
];

const L = (n) => Math.log10(n + 1);

// A server rack drawn as clickable squares. Click one to take it down.
function Rack({ tiles, x, y, w, color, onToggle, label }) {
  const cols = 12;
  const size = 12;
  const gap = 3;
  const startX = x + (w - (Math.min(tiles.length, cols) * (size + gap) - gap)) / 2;
  return tiles.map((t, i) => (
    <g key={i} className="yt-srv" onClick={(e) => { e.stopPropagation(); onToggle(i); }}>
      <title>{`${label} ${i + 1}: ${t === 'up' ? 'running (click to take it down)' : t === 'dc' ? 'lost with the data centre' : 'down (click to restart)'}`}</title>
      <rect x={startX + (i % cols) * (size + gap)} y={y + Math.floor(i / cols) * (size + gap)} width={size} height={size} rx={3}
        fill={t === 'up' ? color : t === 'dc' ? '#3a3f4f' : '#3d1018'} stroke={t === 'down' ? '#ff3b4e' : 'transparent'} />
      {t !== 'up' && (
        <text x={startX + (i % cols) * (size + gap) + size / 2} y={y + Math.floor(i / cols) * (size + gap) + 10} fontSize="10" textAnchor="middle" fill={t === 'down' ? '#ff6b73' : '#8f9bb3'}>✕</text>
      )}
    </g>
  ));
}

function Box({ id, n, icon, label, detail, util, count, selected, onSelect, off, active, children }) {
  const lvl = off || util == null ? 'ok' : health(util);
  const color = off ? '#4b5563' : HEALTH_COLOR[lvl];
  const left = n.x - n.w / 2;
  const top = n.y - n.h / 2;
  return (
    <g onClick={() => onSelect(id)} style={{ cursor: 'pointer' }} opacity={off ? 0.55 : 1}>
      {(active || (lvl === 'critical' && !off)) && (
        <rect x={left - 6} y={top - 6} width={n.w + 12} height={n.h + 12} rx={20} fill="none" stroke={active ? '#fff' : color} strokeWidth="2.5" className="pulse-ring" />
      )}
      <rect x={left} y={top} width={n.w} height={n.h} rx={14} fill="rgba(14,17,28,.94)" stroke={selected ? '#fff' : color}
        strokeWidth={selected ? 2.5 : 1.6} strokeDasharray={off ? '5 5' : undefined} style={{ filter: `drop-shadow(0 0 ${lvl === 'ok' ? 5 : 13}px ${color}66)` }} />
      <text x={left + 9} y={top + 26} fontSize="19">{icon}</text>
      <text x={left + 36} y={top + 24} fontSize="12.5" fontWeight="700" fill="#f4f6fb">{label}</text>
      {count != null && !off && (
        <text x={left + n.w - 9} y={top + 24} fontSize="11.5" fontWeight="800" fill={color} textAnchor="end">×{fmt(count)}</text>
      )}
      <text x={left + 10} y={top + 43} fontSize="11" fill="#9aa4b8">{detail}</text>
      {children?.(color)}
      {util != null && !off && (
        <g>
          <rect x={left + 10} y={top + n.h - 13} width={n.w - 20} height={5} rx={2.5} fill="rgba(255,255,255,.09)" />
          <motion.rect x={left + 10} y={top + n.h - 13} height={5} rx={2.5} fill={color} initial={false}
            animate={{ width: (n.w - 20) * Math.min(1, util) }} transition={{ type: 'spring', stiffness: 90, damping: 20 }} />
        </g>
      )}
    </g>
  );
}

export default function Diagram({ cfg, env, sim, selected, onSelect, onToggle, trace }) {
  const u = sim.util;
  const own = cfg.delivery === 'own';
  const visible = {
    'yt-edge': !own, 'yt-direct': own, 'yt-fill': !own, 'yt-cache': cfg.cache, 'yt-db': cfg.cache, 'yt-nocache': !cfg.cache,
    'yt-recs': cfg.ranking === 'ml', 'yt-events': cfg.views === 'async', 'yt-agg': cfg.views === 'async',
    'yt-thumb': cfg.thumbs === 'store', 'yt-queue': cfg.encode !== 'inline', 'yt-work': cfg.encode !== 'inline',
  };
  const flows = {
    'yt-edge': [L(sim.edgeServed) * 3, 1.4, 0],
    'yt-direct': [L(sim.originDemand) * 3 + 2, 2.4, 1 - sim.videoOk],
    'yt-fill': [L(sim.originDemand) * 1.8, 1.4, 1 - sim.videoOk],
    'yt-page': [L(sim.pageRps) * 2, 1.2, sim.drops.web],
    'yt-thumb': [L(sim.thumbRps) * 1.6, 2.8, sim.drops.thumb],
    'yt-cache': [L(sim.metaReads) * 1.6, 1.1, 0],
    'yt-db': [L(sim.dbReads + sim.dbWrites) * 1.6, 1.2, sim.drops.db],
    'yt-nocache': [L(sim.dbReads + sim.dbWrites) * 2, 2, sim.drops.db],
    'yt-recs': [L(sim.recsLoad) * 2, 1, sim.drops.recs],
    'yt-events': [L(sim.eventLoad) * 1.8, 1.8, 0],
    'yt-agg': [L(sim.eventLoad) * 0.8, 1.8, 0],
    'yt-up': [L(sim.uploadVs) * 2, 1, sim.drops.upload],
    'yt-queue': [L(sim.uploadVs) * 2, 1, 0],
    'yt-work': [L(sim.encodeWork) * 1.8, 1, 0],
    'yt-out': [cfg.encode === 'inline' ? 0 : L(sim.encodeWork) * 1.4, 1.2, 0],
    'yt-raw': [L(sim.uploadVs) * 2, 4, sim.drops.upload],
    'yt-store': [L(sim.originDemand + sim.uploadVs) * 1.5, 5, 0],
  };
  const tEdges = new Set(trace?.edges || []);
  const tNodes = new Set(trace?.nodes || []);
  const dim = (id) => (trace && !tNodes.has(id) ? 0.22 : 1);

  const rackStates = (tier) =>
    Array.from({ length: tileCount(cfg[tier]) }, (_, i) =>
      (env.down[tier] || []).includes(i) ? 'down' : env.dcDown && tileLostWithDc(cfg, tier, i) ? 'dc' : 'up');

  const server = (id, icon, label, detail, offText) => {
    const n = NODES[id];
    const on = used(cfg, id);
    return {
      id, icon, label, off: !on, util: on ? u[id] : null, count: on ? cfg[id] : null, detail: on ? detail : offText,
      children: on ? (color) => (
        <Rack tiles={rackStates(id)} x={n.x - n.w / 2 + 10} y={n.y - n.h / 2 + 52} w={n.w - 20} color={color} label={label} onToggle={(i) => onToggle(id, i)} />
      ) : null,
    };
  };

  const dbCols = shardCols(cfg);
  const replicas = dbReplicas(cfg);
  const dbBox = {
    id: 'db', icon: '🗄️', label: cfg.db === 'sharded' ? 'DB shards' : 'Database', util: u.db, count: dbShards(cfg) * (replicas + 1),
    detail: sim.db.failing > 0 ? 'failing over, writes paused' : sim.replicaLag > 1 ? `replica lag ${Math.round(sim.replicaLag)} s` : `${fmt(sim.dbReads)} r · ${fmt(sim.dbWrites)} w /s`,
    children: (color) => {
      const n = NODES.db;
      const cell = Math.min(13, Math.floor(100 / (replicas + 1)) - 3);
      const left = n.x - (dbCols * (13 + 3) - 3) / 2;
      const top = n.y - n.h / 2 + 52;
      return Array.from({ length: dbCols }, (_, c) =>
        Array.from({ length: replicas + 1 }, (_, m) => {
          const down = (env.down.db || []).includes(`${c}:${m}`);
          const dc = !down && env.dcDown && dbMemberLostWithDc(cfg, c, m);
          const primary = sim.db.cols[c]?.primary === m;
          const failing = primary && sim.db.cols[c]?.failing;
          const x = left + c * 16;
          const y = top + m * (cell + 3);
          return (
            <g key={`${c}:${m}`} className="yt-srv" onClick={(e) => { e.stopPropagation(); onToggle('db', `${c}:${m}`); }}>
              <title>{`Shard ${c + 1}, copy ${m + 1}${primary ? ' (primary)' : ''}: click to ${down ? 'restart' : 'take down'}`}</title>
              <rect x={x} y={y} width={13} height={cell} rx={3} fill={down ? '#3d1018' : dc ? '#3a3f4f' : failing ? '#f5c542' : color}
                opacity={down || dc || primary ? 1 : 0.55} stroke={down ? '#ff3b4e' : primary ? '#fff' : 'transparent'} />
              {(down || dc) && <text x={x + 6.5} y={y + cell - 2} fontSize="9" textAnchor="middle" fill={down ? '#ff6b73' : '#8f9bb3'}>✕</text>}
            </g>
          );
        }));
    },
  };

  const boxes = [
    { id: 'viewers', icon: '👥', label: 'Viewers', detail: `${fmt(sim.viewers)} watching`, children: () => <text x={18} y={230} fontSize="11" fill="#9aa4b8">{fmtGbps(sim.demand)}</text> },
    server('edge', '📡', cfg.delivery === 'cdn' ? 'Rented CDN' : 'ISP edge caches', `${fmtGbps(sim.edgeServed)} · ${Math.round(sim.offload * 100)}% offload`, 'no caches yet'),
    server('video', '🎞️', 'Video origin', `${fmtGbps(sim.originDemand)} to serve`),
    server('thumb', '🖼️', 'Thumbnail store', `${fmt(sim.thumbLoad)} reads/s`, 'files on web servers'),
    server('web', '⚙️', cfg.encode === 'inline' ? 'Web + encoding' : 'Web / API', `${fmt(sim.webLoad)} req/s of work`),
    server('mcache', '⚡', 'Metadata cache', `${fmt(sim.metaReads)} reads/s`, 'no cache yet'),
    dbBox,
    server('recs', '🧠', 'Recommendations', sim.recsDegraded > 0.01 && cfg.fallbacks ? 'showing generic list' : `${fmt(sim.recsLoad)} req/s`, 'a database query'),
    server('events', '📈', 'View counting', (sim.eventsU ?? 0) > 1 ? 'counts falling behind' : `${fmt(sim.eventLoad)} events/s`, 'counted inline in DB'),
    { id: 'creators', icon: '🎥', label: 'Creators', detail: `${cfg.uploads < 1 ? cfg.uploads.toFixed(2) : Math.round(cfg.uploads)} h/min` },
    server('upload', '⬆️', 'Upload', `${fmtGbps(sim.ingest)} in`),
    { id: 'queue', icon: '📨', label: 'Queue', off: cfg.encode === 'inline', detail: cfg.encode === 'inline' ? 'no queue yet' : (u.worker ?? 0) > 1 ? 'backlog growing' : 'draining' },
    server('worker', '🎬', cfg.encode === 'accel' ? 'Transcode (VCU)' : 'Transcode (CPU)', `publish in ${fmtMin(sim.publishMin)}`, 'done on web servers'),
    { id: 'storage', icon: '🗃️', label: 'File storage', detail: 'originals + renditions' },
  ];

  return (
    <svg viewBox="0 -6 1020 700" className="diagram" role="img" aria-label="YouTube-style architecture diagram. Click a server square to take it down.">
      <defs>
        <pattern id="ytdots" width="24" height="24" patternUnits="userSpaceOnUse">
          <circle cx="1.5" cy="1.5" r="1.1" fill="rgba(255,255,255,.07)" />
        </pattern>
      </defs>
      <rect y="-6" width="1020" height="700" fill="url(#ytdots)" />
      <line x1="10" y1="505" x2="1010" y2="505" stroke="rgba(255,255,255,.12)" strokeDasharray="3 6" />
      <text x="14" y="498" fontSize="11" fill="#8f9bb3" letterSpacing="1">WATCH PATH</text>
      <text x="14" y="522" fontSize="11" fill="#8f9bb3" letterSpacing="1">UPLOAD PATH</text>

      {EDGES.filter((e) => visible[e.id] !== false).map((e) => {
        const [count, speed, drop] = flows[e.id];
        const lit = tEdges.has(e.id) || (own && e.id === 'yt-direct' && tEdges.has('yt-edge'));
        return (
          <g key={e.id} opacity={trace && !lit ? 0.18 : 1}>
            <path id={e.id} d={e.d} fill="none" stroke={e.color} strokeOpacity={lit ? 0.95 : 0.28} strokeWidth={lit ? 3.4 : 2} strokeDasharray="4 7" className="flow-line" />
            {!trace && <Particles edge={e} count={count} drop={drop} speed={speed} />}
            {lit && (
              <circle r="8" fill="#fff" style={{ filter: `drop-shadow(0 0 10px ${e.color})` }}>
                <animateMotion dur="1.6s" repeatCount="indefinite"><mpath href={`#${e.id}`} /></animateMotion>
              </circle>
            )}
            {e.label && <text x={e.label[1]} y={e.label[2]} fontSize="11" fill={e.color} textAnchor="middle">{e.label[0]}</text>}
          </g>
        );
      })}

      {boxes.map(({ id, children, ...props }) => (
        <g key={id} opacity={dim(id)}>
          <Box id={id} n={NODES[id]} selected={selected === id} onSelect={onSelect} active={tNodes.has(id)} {...props}>{children}</Box>
        </g>
      ))}

      {env.dcDown && (
        <g>
          <rect x="360" y="478" width="300" height="26" rx="13" fill="#3d1018" stroke="#ff3b4e" />
          <text x="510" y="496" fontSize="12.5" fontWeight="700" fill="#ffb4ba" textAnchor="middle">🔌 1 of {cfg.regions} data centre{cfg.regions > 1 ? 's' : ''} is dark</text>
        </g>
      )}
    </svg>
  );
}
