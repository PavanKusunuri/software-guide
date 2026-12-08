import { fmt } from '../sim/netflix.js';
import { CAP } from './sim.js';
import { Particles, Node } from '../components/kit.jsx';

const NODES = {
  sender: { x: 90, y: 180, w: 132, h: 96 },
  chat: { x: 450, y: 180, w: 210, h: 112 },
  recipient: { x: 880, y: 180, w: 150, h: 96 },
  keys: { x: 215, y: 380, w: 170, h: 96 },
  offline: { x: 450, y: 380, w: 196, h: 96 },
  push: { x: 690, y: 380, w: 196, h: 96 },
  blob: { x: 450, y: 565, w: 200, h: 90 },
  relay: { x: 500, y: 45, w: 200, h: 70 },
};

const EDGES = [
  { id: 'e-send', d: 'M158,180 L344,180', color: '#4cc9f0', label: ['encrypted msg', 251, 168] },
  { id: 'e-deliver', d: 'M556,180 L804,180', color: '#2ecc71', label: ['deliver (fan-out)', 680, 168] },
  { id: 'e-keys', d: 'M400,236 C400,300 215,290 215,332', color: '#b57bff', label: ['prekey bundles', 230, 292] },
  { id: 'e-offline', d: 'M450,236 L450,332', color: '#ff9e3d', label: ['recipient offline', 505, 290] },
  { id: 'e-push', d: 'M550,380 L588,380', color: '#f5c542', label: null },
  { id: 'e-wake', d: 'M740,332 C780,285 870,290 880,228', color: '#f5c542', label: ['wake-up push', 800, 300] },
  { id: 'e-mup', d: 'M70,228 C70,450 130,565 350,565', color: '#e5589b', label: ['encrypted upload', 118, 470] },
  { id: 'e-mdown', d: 'M550,565 C800,565 890,450 890,228', color: '#e5589b', label: ['download + decrypt', 870, 480] },
  { id: 'e-call-a', d: 'M100,132 C110,45 250,45 400,45', color: '#e50914', label: ['call media (SRTP)', 240, 36] },
  { id: 'e-call-b', d: 'M600,45 C750,45 870,45 880,132', color: '#e50914', label: null },
];

const L = (n) => Math.log10(n + 1);

export default function Diagram({ cfg, sim, selected, onSelect, flash, trace }) {
  const u = sim.util;
  const flows = {
    'e-send': [L(sim.inbound) * 2, 2.2, sim.drops.send],
    'e-deliver': [L(sim.online) * 2, 2.4, sim.drops.deliver],
    'e-keys': [L(sim.keyLoad) * 2.2, 3, sim.drops.keys],
    'e-offline': [L(sim.toOffline) * 2, 2.4, sim.drops.offline],
    'e-push': [L(sim.queued) * 1.6, 1.6, sim.drops.push],
    'e-wake': [L(sim.queued) * 1.8, 2.6, sim.drops.push],
    'e-mup': [L(sim.upGbps * 100) * 2.2, 3.4, sim.drops.blob],
    'e-mdown': [L(sim.downGbps * 100) * 2.2, 3.4, sim.drops.blob],
    'e-call-a': [L(sim.relayLoad * 1000) * 2.4, 3, sim.drops.relay],
    'e-call-b': [L(sim.relayLoad * 1000) * 2.4, 3, sim.drops.relay],
  };
  const tEdges = new Set(trace?.edges || []);
  const tNodes = new Set(trace?.nodes || []);
  const dim = trace ? 0.25 : 1;
  const common = (id) => ({ id, selected: selected === id, onSelect, active: tNodes.has(id), flash: flash?.id === id ? flash.t : null });

  return (
    <svg viewBox="0 0 1000 620" className="diagram" role="img" aria-label="WhatsApp-style messaging architecture diagram">
      <defs>
        <pattern id="wdots" width="24" height="24" patternUnits="userSpaceOnUse">
          <circle cx="1.5" cy="1.5" r="1.1" fill="rgba(255,255,255,.07)" />
        </pattern>
      </defs>
      <rect width="1000" height="620" fill="url(#wdots)" />

      {EDGES.map((e) => {
        const f = flows[e.id];
        const lit = tEdges.has(e.id);
        return (
          <g key={e.id} opacity={trace && !lit ? dim : 1}>
            <path id={e.id} d={e.d} fill="none" stroke={e.color} strokeOpacity={lit ? 0.9 : 0.28} strokeWidth={lit ? 3.4 : 2.2} strokeDasharray="4 7" className="flow-line" />
            {!trace && <Particles edge={e} count={f[0]} drop={f[2]} speed={f[1]} />}
            {lit && (
              <circle r="9" fill="#fff" style={{ filter: `drop-shadow(0 0 10px ${e.color})` }}>
                <animateMotion dur="1.6s" repeatCount="indefinite"><mpath href={`#${e.id}`} /></animateMotion>
              </circle>
            )}
            {e.label && <text x={e.label[1]} y={e.label[2]} fontSize="12" fill={e.color} textAnchor="middle" opacity=".9">{e.label[0]}</text>}
          </g>
        );
      })}

      <g opacity={trace && !tNodes.has('relay') ? dim : 1}><Node n={NODES.relay} icon="📞" label="Call relays" util={u.relay} count={cfg.relay} detail={`${sim.relayLoad.toFixed(sim.relayLoad < 10 ? 1 : 0)} / ${cfg.relay * CAP.relay} Gbps`} {...common('relay')} /></g>
      <g opacity={trace && !tNodes.has('sender') ? dim : 1}><Node n={NODES.sender} icon="📱" label="Sender" util={null} detail={`${fmt(sim.users)} online`} {...common('sender')} /></g>
      <g opacity={trace && !tNodes.has('chat') ? dim : 1}><Node n={NODES.chat} icon="🖥️" label="Chat servers" util={u.chat} count={cfg.chat} detail={`${fmt(sim.users)} conns · ${fmt(sim.opsLoad)} ops/s`} {...common('chat')} /></g>
      <g opacity={trace && !tNodes.has('recipient') ? dim : 1}><Node n={NODES.recipient} icon="📲" label="Recipients" util={null} detail={`${cfg.devices} device${cfg.devices > 1 ? 's' : ''}/user`} {...common('recipient')} /></g>
      <g opacity={trace && !tNodes.has('keys') ? dim : 1}><Node n={NODES.keys} icon="🔑" label="Key server" util={u.keys} count={cfg.keys} detail={`${fmt(sim.keyLoad)} prekey/s`} {...common('keys')} /></g>
      <g opacity={trace && !tNodes.has('offline') ? dim : 1}><Node n={NODES.offline} icon="📥" label="Offline queue" util={u.offline} count={cfg.offline} detail={`${fmt(sim.toOffline)} writes/s`} {...common('offline')} /></g>
      <g opacity={trace && !tNodes.has('push') ? dim : 1}><Node n={NODES.push} icon="🔔" label="Push gateways" util={u.push} count={cfg.push} detail={`${fmt(sim.queued)} pushes/s`} {...common('push')} /></g>
      <g opacity={trace && !tNodes.has('blob') ? dim : 1}><Node n={NODES.blob} icon="📦" label="Blob store" util={u.blob} count={cfg.blob} detail={`${sim.blobLoad.toFixed(sim.blobLoad < 10 ? 1 : 0)} / ${cfg.blob * CAP.blob} Gbps`} {...common('blob')} /></g>
    </svg>
  );
}
