import { fmt } from '../sim/netflix.js';
import { Particles, Node } from '../components/kit.jsx';

const NODES = {
  users: { x: 70, y: 270, w: 112, h: 96 },
  room: { x: 225, y: 270, w: 150, h: 96 },
  api: { x: 420, y: 270, w: 180, h: 104 },
  lock: { x: 650, y: 270, w: 180, h: 104 },
  svc: { x: 895, y: 270, w: 180, h: 104 },
  cdn: { x: 212, y: 80, w: 160, h: 96 },
  search: { x: 420, y: 80, w: 180, h: 96 },
  cache: { x: 650, y: 80, w: 180, h: 96 },
  pay: { x: 895, y: 80, w: 180, h: 96 },
  db: { x: 895, y: 480, w: 180, h: 104 },
  queue: { x: 622, y: 480, w: 160, h: 96 },
  worker: { x: 380, y: 480, w: 180, h: 96 },
};

const EDGES = [
  { id: 'bk-cdn', d: 'M70,222 C70,130 85,80 132,80', color: '#4cc9f0', label: ['static pages', 60, 150] },
  { id: 'bk-room', d: 'M126,270 L150,270', color: '#4cc9f0', label: null },
  { id: 'bk-api', d: 'M300,270 L330,270', color: '#4cc9f0', label: null },
  { id: 'bk-search', d: 'M420,218 L420,128', color: '#6ab4ff', label: ['search', 448, 178] },
  { id: 'bk-cache', d: 'M480,218 C492,150 520,95 560,88', color: '#b57bff', label: ['seat map', 536, 166] },
  { id: 'bk-lock', d: 'M510,270 L560,270', color: '#f5c542', label: ['hold', 535, 260] },
  { id: 'bk-svc', d: 'M740,270 L805,270', color: '#2ecc71', label: ['held', 772, 260] },
  { id: 'bk-pay', d: 'M895,218 L895,128', color: '#e5589b', label: ['pay + webhook', 944, 178] },
  { id: 'bk-db', d: 'M895,322 L895,428', color: '#2ecc71', label: ['confirm', 925, 380] },
  { id: 'bk-queue', d: 'M805,480 L702,480', color: '#ff9e3d', label: ['events', 753, 470] },
  { id: 'bk-work', d: 'M542,480 L470,480', color: '#ff9e3d', label: null },
  { id: 'bk-ticket', d: 'M290,480 C140,480 70,430 70,318', color: '#ff9e3d', label: ['e-ticket + SMS', 160, 440] },
  { id: 'bk-cdc', d: 'M820,434 C745,385 800,150 740,92', color: '#8f9bb3', label: ['seat-map refresh', 725, 390] },
];

const L = (n) => Math.log10(n + 1);

export default function Diagram({ cfg, sim, selected, onSelect, flash, trace }) {
  const u = sim.util;
  const useRedis = cfg.holdStore === 'redis';
  const flows = {
    'bk-cdn': [L(sim.edge) * 2.2, 2.6, 0],
    'bk-room': [L(sim.demand * 3 + sim.mapIn) * 1.8, 1.2, 0],
    'bk-api': [L(sim.apiIn) * 1.8, 1.2, sim.drops.api],
    'bk-search': [L(sim.searchIn) * 2, 2.2, sim.drops.search],
    'bk-cache': [L(sim.mapIn) * 2, 2.4, 0],
    'bk-lock': [L(sim.attempts) * 2.6, 1.4, sim.drops.lock],
    'bk-svc': [L(sim.won) * 2.6, 1.6, sim.drops.svc],
    'bk-pay': [L(sim.payIn) * 2.4, 2.6, sim.drops.pay],
    'bk-db': [L(sim.dbLoad) * 2.2, 2.2, sim.drops.db],
    'bk-queue': [L(sim.confirmed) * 2.4, 2, 0],
    'bk-work': [L(sim.confirmed) * 2, 1.6, 0],
    'bk-ticket': [L(sim.confirmed) * 2.4, 3.4, 0],
    'bk-cdc': [L(sim.confirmed) * 1.6, 3.4, 0],
  };
  const tEdges = new Set(trace?.edges || []);
  const tNodes = new Set(trace?.nodes || []);
  const dim = (id) => (trace && !tNodes.has(id) ? 0.25 : 1);
  const common = (id) => ({ id, n: NODES[id], selected: selected === id, onSelect, active: tNodes.has(id), flash: flash?.id === id ? flash.t : null });

  const nodes = [
    { id: 'users', icon: '👥', label: 'Buyers', util: null, detail: `${fmt(sim.users)} online` },
    { id: 'cdn', icon: '🌐', label: 'CDN', util: null, detail: `${fmt(sim.edge)} req/s at edge` },
    { id: 'room', icon: '🚪', label: 'Queue page', util: null, off: !cfg.room, detail: !cfg.room ? 'waiting room OFF' : sim.turnedToQueue > 0 ? `admits ${fmt(sim.admitted)}/s` : 'open — no queue' },
    { id: 'api', icon: '⚙️', label: 'API tier', util: u.api, count: cfg.api, detail: `${fmt(sim.apiIn)} req/s` },
    { id: 'search', icon: '🔎', label: 'Search', util: u.search, count: cfg.search, detail: `${fmt(sim.searchIn)} queries/s` },
    { id: 'cache', icon: '🪑', label: 'Seat maps', util: u.cache, count: cfg.cache, detail: sim.spill > 0 ? `${fmt(sim.spill)}/s spill to DB!` : `${fmt(sim.mapIn)} reads/s` },
    { id: 'lock', icon: '⏱️', label: 'Seat holds', util: useRedis ? u.lock : null, count: useRedis ? cfg.lock : 0, off: !useRedis, detail: useRedis ? `${fmt(sim.lockLoad)} ops/s busiest` : 'using DB row locks' },
    { id: 'svc', icon: '🧾', label: 'Bookings', util: u.svc, count: cfg.svc, detail: `${fmt(sim.won)} held/s` },
    { id: 'pay', icon: '💳', label: 'Payments', util: u.pay, count: cfg.pay, detail: `${fmt(sim.payIn)} payments/s` },
    { id: 'db', icon: '🗄️', label: 'Database', util: u.db, count: cfg.db, detail: `${fmt(sim.dbHottest)} tx/s busiest` },
    { id: 'queue', icon: '📨', label: 'Queue', util: null, detail: sim.ticketDelay > 30 ? 'backlog growing' : 'draining' },
    { id: 'worker', icon: '🎫', label: 'Workers', util: u.worker, count: cfg.worker, detail: `${fmt(sim.confirmed)} tickets/s` },
  ];

  return (
    <svg viewBox="0 0 1000 548" className="diagram" role="img" aria-label="Ticket booking architecture diagram">
      <defs>
        <pattern id="bkdots" width="24" height="24" patternUnits="userSpaceOnUse">
          <circle cx="1.5" cy="1.5" r="1.1" fill="rgba(255,255,255,.07)" />
        </pattern>
      </defs>
      <rect width="1000" height="548" fill="url(#bkdots)" />

      {EDGES.map((e) => {
        const [count, speed, drop] = flows[e.id];
        const lit = tEdges.has(e.id);
        return (
          <g key={e.id} opacity={trace && !lit ? 0.25 : 1}>
            <path id={e.id} d={e.d} fill="none" stroke={e.color} strokeOpacity={lit ? 0.9 : 0.28} strokeWidth={lit ? 3.4 : 2.2} strokeDasharray="4 7" className="flow-line" />
            {!trace && <Particles edge={e} count={count} drop={drop} speed={speed} />}
            {lit && (
              <circle r="9" fill="#fff" style={{ filter: `drop-shadow(0 0 10px ${e.color})` }}>
                <animateMotion dur="1.6s" repeatCount="indefinite"><mpath href={`#${e.id}`} /></animateMotion>
              </circle>
            )}
            {e.label && <text x={e.label[1]} y={e.label[2]} fontSize="12" fill={e.color} textAnchor="middle" opacity=".9">{e.label[0]}</text>}
          </g>
        );
      })}

      {nodes.map(({ id, ...props }) => (
        <g key={id} opacity={dim(id)}><Node {...common(id)} {...props} /></g>
      ))}
    </svg>
  );
}
