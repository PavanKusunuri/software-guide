import { fmt, CAP } from '../sim/netflix.js';
import { Particles, Node, clampN } from './kit.jsx';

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

export default function Diagram({ cfg, sim, selected, onSelect, flash, trace }) {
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

  // while a request is being followed, only its path stays bright
  const tEdges = new Set(trace?.edges);
  const tNodes = new Set(trace?.nodes);
  const node = (id, props) => (
    <g opacity={trace && !tNodes.has(id) ? 0.25 : 1}>
      <Node id={id} n={NODES[id]} selected={selected === id} active={tNodes.has(id)} onSelect={onSelect} flash={flash?.id === id ? flash.t : null} {...props} />
    </g>
  );

  return (
    <svg viewBox="0 0 1000 480" className="diagram" role="img" aria-label="Netflix-style architecture diagram">
      <defs>
        <pattern id="dots" width="24" height="24" patternUnits="userSpaceOnUse">
          <circle cx="1.5" cy="1.5" r="1.1" fill="rgba(255,255,255,.07)" />
        </pattern>
      </defs>
      <rect width="1000" height="480" fill="url(#dots)" />

      {EDGES.map((e) => {
        const lit = tEdges.has(e.id);
        return (
          <g key={e.id} opacity={trace && !lit ? 0.25 : 1}>
            <path id={e.id} d={e.d} fill="none" stroke={e.color} strokeOpacity={lit ? 0.9 : 0.28} strokeWidth={lit ? 3.4 : 2.2} strokeDasharray="4 7" className="flow-line" />
            {!trace && <Particles edge={e} count={flows[e.id][0]} drop={dropOf[e.id]} speed={flows[e.id][1]} />}
            {lit && (
              <circle r="9" fill="#fff" style={{ filter: `drop-shadow(0 0 10px ${e.color})` }}>
                <animateMotion dur="1.6s" repeatCount="indefinite"><mpath href={`#${e.id}`} /></animateMotion>
              </circle>
            )}
            {e.label && (
              <text x={e.label[1]} y={e.label[2]} fontSize="12" fill={e.color} textAnchor="middle" opacity=".85">{e.label[0]}</text>
            )}
          </g>
        );
      })}

      {node('users', { icon: '👥', label: 'Viewers', util: null, count: null, detail: `${fmt(sim.viewers)} online` })}
      {node('lb', { icon: '🚦', label: 'Load Balancer', util: u.lb, detail: `${fmt(sim.reqRps)} req/s` })}
      {node('api', { icon: '🖥️', label: 'API Servers', util: u.api, count: cfg.api, detail: `${fmt(sim.apiIn)} / ${fmt(cfg.api * CAP.api)} rps` })}
      {node('cache', { icon: '⚡', label: 'Cache', util: u.cache, count: cfg.cache, detail: `${Math.round(sim.hitRatio * 100)}% hit ratio` })}
      {node('db', { icon: '🗄️', label: 'Database', util: u.db, count: cfg.db, detail: `${fmt(sim.dbIn)} / ${fmt(cfg.db * CAP.db)} qps` })}
      {node('cdn', { icon: '🌍', label: 'CDN', util: cdnOff ? null : u.cdn, count: cfg.cdn, off: cdnOff, detail: cdnOff ? 'OFF — add appliances' : `${fmt(sim.cdnServed)} / ${fmt(cfg.cdn * CAP.cdn)} Gbps` })}
      {node('origin', { icon: '📦', label: 'Origin', util: u.origin, detail: `${fmt(sim.originLoad)} / ${CAP.origin} Gbps` })}
    </svg>
  );
}
