import { fmt } from '../sim/netflix.js';
import { Particles, HEALTH_COLOR } from '../components/kit.jsx';
import { TIER, MAX_TILES, health } from './sim.js';

const W = 170;
const H = 118;
const NODES = {
  users: { x: 70, y: 290, w: 118, h: 108 },
  gateway: { x: 250, y: 170 },
  push: { x: 250, y: 420 },
  location: { x: 470, y: 90 },
  match: { x: 470, y: 290 },
  eta: { x: 690, y: 90 },
  trip: { x: 690, y: 290 },
  pay: { x: 900, y: 90 },
  db: { x: 900, y: 290 },
  kafka: { x: 690, y: 480 },
  pricing: { x: 470, y: 480, w: W, h: 84 },
};

const EDGES = [
  { id: 'ub-api', d: 'M96,236 C100,190 125,170 165,170', color: '#4cc9f0' },
  { id: 'ub-stream', d: 'M165,420 C122,420 96,390 96,344', color: '#e5589b', label: ['push', 112, 412] },
  { id: 'ub-loc', d: 'M335,150 C362,130 355,90 385,90', color: '#6ab4ff', label: ['GPS', 348, 98] },
  { id: 'ub-req', d: 'M335,192 C368,205 352,282 385,286', color: '#4cc9f0', label: ['request', 335, 252] },
  { id: 'ub-near', d: 'M470,149 L470,231', color: '#6ab4ff', label: ['nearby?', 501, 214] },
  { id: 'ub-eta', d: 'M532,231 C552,170 575,100 605,94', color: '#b57bff', label: ['ETAs', 592, 150] },
  { id: 'ub-offer', d: 'M410,349 C398,395 372,420 335,420', color: '#e5589b', label: ['offer', 409, 394] },
  { id: 'ub-trip', d: 'M555,290 L605,290', color: '#2ecc71' },
  { id: 'ub-db', d: 'M775,290 L815,290', color: '#2ecc71' },
  { id: 'ub-pay', d: 'M740,231 C756,170 785,100 815,94', color: '#f5c542', label: ['charge', 805, 150] },
  { id: 'ub-events', d: 'M690,349 L690,421', color: '#ff9e3d', label: ['events', 720, 390] },
  { id: 'ub-lk', d: 'M555,100 C600,110 598,410 625,421', color: '#8f9bb3' },
  { id: 'ub-surge', d: 'M605,480 L555,480', color: '#ff9e3d' },
  { id: 'ub-price', d: 'M470,438 L470,349', color: '#ff9e3d', label: ['surge', 493, 400] },
  { id: 'ub-sql', d: 'M335,176 C470,215 740,170 842,231', color: '#ff3b4e', label: ['every GPS update is a DB write', 640, 214], sqlOnly: true },
];

const L = (n) => Math.log10(n + 1);

// Groups the servers of a tier into at most `max` clickable squares.
export function groups(n, max = MAX_TILES) {
  const size = Math.max(1, Math.ceil(n / max));
  return Array.from({ length: Math.ceil(n / size) }, (_, i) => {
    const start = i * size;
    return Array.from({ length: Math.min(size, n - start) }, (_, j) => start + j);
  });
}

export const groupName = (tier, ids) => {
  const [name, noun] = tier === 'standby' ? ['Database standby', 'copy'] : tier === 'db' ? ['Database primary', 'shard'] : [TIER[tier].name, 'server'];
  return `${name}, ${ids.length > 1 ? `${noun}s ${ids[0] + 1} to ${ids[ids.length - 1] + 1}` : `${noun} ${ids[0] + 1}`}`;
};

function Tiles({ tier, n, dead, standby, onToggle, x, y }) {
  return groups(n).map((ids, i) => {
    const down = ids.filter((k) => dead[k] != null).length;
    // a dead database primary whose standby is alive is covered, not lost
    const lost = ids.filter((k) => dead[k] != null && !(standby && standby[k] == null)).length;
    const color = down === 0 ? '#2ecc71' : lost === 0 ? '#f5c542' : lost === ids.length ? '#ff3b4e' : '#ff8a3d';
    const tx = x + (i % 6) * 25;
    const ty = y + Math.floor(i / 6) * 17;
    const label = `${down === ids.length ? 'Bring back' : 'Take down'} ${groupName(tier, ids)}`;
    const act = (e) => { e.stopPropagation(); onToggle(tier, ids); };
    return (
      <g key={i} className="ub-tile" role="button" tabIndex={0} aria-label={label} onClick={act}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(e); } }}>
        <title>{label}</title>
        <rect x={tx} y={ty} width={21} height={13} rx={3} fill={color} fillOpacity={down ? 0.3 : 0.75} stroke={color} />
        {lost === ids.length && <path d={`M${tx + 6},${ty + 3} l9,7 M${tx + 15},${ty + 3} l-9,7`} stroke="#ff8a93" strokeWidth="1.8" />}
      </g>
    );
  });
}

function Box({ id, n, icon, label, detail, util, off, selected, active, onSelect, badge, children }) {
  const w = n.w || W;
  const h = n.h || H;
  const left = n.x - w / 2;
  const top = n.y - h / 2;
  const level = util == null || off ? 'ok' : health(util);
  const color = off ? '#4b5563' : HEALTH_COLOR[level];
  return (
    <g onClick={() => onSelect(id)} style={{ cursor: 'pointer' }}>
      {active && <rect x={left - 7} y={top - 7} width={w + 14} height={h + 14} rx={20} fill="none" stroke="#fff" strokeWidth="2.5" className="pulse-ring" />}
      {level === 'critical' && <rect x={left - 4} y={top - 4} width={w + 8} height={h + 8} rx={18} fill="none" stroke={color} strokeWidth="2" className="pulse-ring" />}
      <rect x={left} y={top} width={w} height={h} rx={15} fill="rgba(14,17,28,.94)" stroke={selected ? '#fff' : color} strokeWidth={selected ? 2.5 : 1.6}
        strokeDasharray={off ? '6 5' : undefined} style={{ filter: `drop-shadow(0 0 ${level === 'ok' ? 5 : 13}px ${color}66)` }} />
      <text x={left + 9} y={top + 23} fontSize="17">{icon}</text>
      <text x={left + 33} y={top + 21} fontSize="12.5" fontWeight="700" fill="#f4f6fb">{label}</text>
      {badge && <text x={left + w - 9} y={top + 38} fontSize="11.5" fontWeight="800" fill={color} textAnchor="end">{badge}</text>}
      <text x={left + 10} y={top + 38} fontSize="10.5" fill="#9aa4b8">{detail}</text>
      {children}
      {util != null && !off && (
        <>
          <rect x={left + 11} y={top + h - 14} width={w - 22} height={5} rx={2.5} fill="rgba(255,255,255,.08)" />
          <rect x={left + 11} y={top + h - 14} height={5} rx={2.5} fill={color} width={(w - 22) * Math.min(1, Math.max(0, util))} style={{ transition: 'width .4s' }} />
        </>
      )}
    </g>
  );
}

export default function Diagram({ cfg, sim, faults, selected, onSelect, onToggle, trace }) {
  const sql = cfg.locStore === 'sql';
  const poll = cfg.updates === 'poll';
  const dark = sim.regionState === 'dark' || sim.regionState === 'switching';
  const t = sim.tiers;
  const drop = (id) => (dark ? 1 : t[id].off ? 0 : 1 - t[id].ok);
  const flows = {
    'ub-api': [L(sim.gateway) * 1.8, 1.4, drop('gateway')],
    'ub-stream': [poll ? 0 : L(sim.push) * 1.3, 2.2, drop('push')],
    'ub-loc': [sql ? 0 : L(sim.pings) * 2, 1.6, drop('location')],
    'ub-req': [L(sim.requests * 10) * 2, 1.8, drop('match')],
    'ub-near': [sql ? 0 : L(sim.requests * 10) * 1.6, 1.6, drop('location')],
    'ub-eta': [L(sim.eta) * 1.7, 1.8, drop('eta')],
    'ub-offer': [poll ? 0 : L(sim.matched * 10) * 1.8, 2, drop('push')],
    'ub-trip': [L(sim.matched * 10) * 2, 1, drop('trip')],
    'ub-db': [L(sim.db) * 2.2, 1, drop('db')],
    'ub-pay': [L(sim.pay * 10) * 1.6, 2.4, drop('pay')],
    'ub-events': [L(sim.trip) * 1.6, 1.6, drop('kafka')],
    'ub-lk': [sql ? 0 : L(sim.pings) * 1.4, 3, drop('kafka')],
    'ub-surge': [cfg.surge ? 4 : 0, 1.4, 0],
    'ub-price': [cfg.surge ? 3 : 0, 2.4, 0],
    'ub-sql': [sql ? L(sim.pings) * 3 : 0, 2.6, drop('db')],
  };
  const lit = new Set(trace?.edges || []);
  const on = new Set(trace?.nodes || []);
  const dim = (id) => (trace && !on.has(id) ? 0.25 : 1);
  const common = (id) => ({ id, n: NODES[id], selected: selected === id, active: on.has(id), onSelect });

  const detail = {
    gateway: poll ? `${fmt(sim.gateway)} req/s, ${Math.round((sim.poll / sim.gateway) * 100)}% polls` : `${fmt(sim.gateway)} req/s`,
    push: poll ? 'OFF: apps are polling' : `${fmt(sim.push)} connections`,
    location: sql ? 'OFF: kept in database' : `${fmt(sim.pings)} updates/s`,
    match: `${sim.hottest.toFixed(sim.hottest < 10 ? 1 : 0)}/s busiest server`,
    eta: sim.etaFallback > 0.01 ? `${Math.round(sim.etaFallback * 100)}% straight-line` : `${fmt(sim.eta)} ETAs/s`,
    trip: `${fmt(sim.trip)} changes/s`,
    db: `${fmt(sim.db)} writes/s`,
    kafka: sim.eventShort > 0 ? `lagging ${fmt(sim.eventShort)}/s` : `${fmt(sim.kafka)} events/s`,
    pay: sim.payShort > 0 ? `queue +${fmt(sim.payShort)}/s` : `${fmt(sim.pay)} charges/s`,
  };

  return (
    <svg viewBox="0 0 1000 548" className="diagram" role="group" aria-label="Ride-hailing architecture. Each small square is a server you can take down.">
      <defs>
        <pattern id="ubdots" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r="1.1" fill="rgba(255,255,255,.07)" /></pattern>
      </defs>
      <rect width="1000" height="548" fill="url(#ubdots)" />

      {EDGES.filter((e) => !e.sqlOnly || sql).map((e) => {
        const [count, speed, bad] = flows[e.id];
        const hl = lit.has(e.id);
        return (
          <g key={e.id} opacity={trace && !hl ? 0.2 : 1}>
            <path id={e.id} d={e.d} fill="none" stroke={e.color} strokeOpacity={hl ? 0.9 : 0.28} strokeWidth={hl ? 3.4 : 2} strokeDasharray="4 7" className="flow-line" />
            {!trace && <Particles edge={e} count={count} drop={bad} speed={speed} />}
            {hl && (
              <circle r="8" fill="#fff" style={{ filter: `drop-shadow(0 0 10px ${e.color})` }}>
                <animateMotion dur="1.6s" repeatCount="indefinite"><mpath href={`#${e.id}`} /></animateMotion>
              </circle>
            )}
            {e.label && <text x={e.label[1]} y={e.label[2]} fontSize="11.5" fill={e.color} textAnchor="middle">{e.label[0]}</text>}
          </g>
        );
      })}

      <g opacity={dim('users')}>
        <Box {...common('users')} icon="📱" label="Apps" detail={`${fmt(sim.riders)} riders`}>
          <text x={NODES.users.x - 49} y={NODES.users.y + 1} fontSize="10.5" fill="#9aa4b8">{fmt(sim.drivers)} drivers</text>
          <text x={NODES.users.x - 49} y={NODES.users.y + 30} fontSize="19">🧍 🚗</text>
        </Box>
      </g>
      <g opacity={dim('pricing')}>
        <Box {...common('pricing')} icon="📈" label="Surge pricing" off={!cfg.surge} detail={!cfg.surge ? 'OFF' : sim.surgeX > 1.01 ? `fares ×${sim.surgeX.toFixed(1)}` : 'normal fares'} />
      </g>

      {Object.keys(detail).map((id) => {
        const tier = t[id];
        const n = NODES[id];
        return (
          <g key={id} opacity={dim(id)}>
            <Box {...common(id)} icon={TIER[id].icon} label={TIER[id].name} detail={detail[id]} util={dark ? 1.2 : tier.util} off={tier.off}
              badge={tier.off ? null : tier.dead ? `${tier.alive}/${tier.n}` : `×${tier.n}`}>
              {!tier.off && (
                <Tiles tier={id} n={tier.n} dead={faults.dead[id] || {}} standby={id === 'db' && cfg.replicas ? faults.dead.standby || {} : null} onToggle={onToggle} x={n.x - W / 2 + 12} y={n.y - H / 2 + 49} />
              )}
            </Box>
          </g>
        );
      })}

      {dark && (
        <g pointerEvents="none">
          <rect width="1000" height="548" fill="rgba(40,0,8,.62)" />
          <text x="500" y="268" textAnchor="middle" fontSize="34" fontWeight="800" fill="#ff8a93">{sim.regionState === 'switching' ? 'Failing over…' : 'REGION DOWN'}</text>
          <text x="500" y="300" textAnchor="middle" fontSize="15" fill="#f4c7cc">{sim.regionState === 'switching' ? `standby region takes over in ${sim.settling} s` : 'no standby region: every app is offline'}</text>
        </g>
      )}
    </svg>
  );
}
