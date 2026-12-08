import { fmt } from '../sim/netflix.js';
import { BANK_LIMIT } from './sim.js';
import { Particles, Node } from '../components/kit.jsx';

const NODES = {
  payer: { x: 90, y: 250, w: 132, h: 96 },
  edge: { x: 285, y: 250, w: 160, h: 96 },
  pay: { x: 505, y: 250, w: 206, h: 112 },
  npci: { x: 805, y: 250, w: 180, h: 90 },
  risk: { x: 505, y: 70, w: 200, h: 96 },
  rbank: { x: 715, y: 70, w: 160, h: 86 },
  bbank: { x: 905, y: 70, w: 160, h: 86 },
  store: { x: 505, y: 420, w: 212, h: 96 },
  recon: { x: 805, y: 420, w: 196, h: 96 },
  bus: { x: 505, y: 565, w: 206, h: 90 },
  notify: { x: 285, y: 565, w: 180, h: 90 },
  merchant: { x: 90, y: 565, w: 132, h: 90 },
};

const EDGES = [
  { id: 'p-req', d: 'M156,250 L205,250', color: '#4cc9f0', label: null },
  { id: 'p-pay', d: 'M365,250 L402,250', color: '#4cc9f0', label: null },
  { id: 'p-risk', d: 'M505,194 L505,118', color: '#b57bff', label: ['score before debit', 442, 160] },
  { id: 'p-npci', d: 'M608,250 L715,250', color: '#2ecc71', label: ['UPI request', 662, 240] },
  { id: 'p-debit', d: 'M765,205 C750,160 715,165 715,113', color: '#ff9e3d', label: ['① debit', 700, 160] },
  { id: 'p-credit', d: 'M845,205 C860,160 905,165 905,113', color: '#2ecc71', label: ['② credit', 918, 160] },
  { id: 'p-store', d: 'M505,306 L505,372', color: '#f5c542', label: ['every state', 548, 344] },
  { id: 'p-read', d: 'M300,298 C300,390 340,420 399,420', color: '#6ab4ff', label: ['status & history reads', 270, 405] },
  { id: 'p-events', d: 'M505,468 L505,520', color: '#e5589b', label: ['events', 530, 498] },
  { id: 'p-notify', d: 'M402,565 L375,565', color: '#e5589b', label: null },
  { id: 'p-merchant', d: 'M195,565 L156,565', color: '#e5589b', label: null },
  { id: 'p-back', d: 'M270,520 C250,440 130,380 115,298', color: '#e5589b', label: ['result to app', 150, 350] },
  { id: 'p-status', d: 'M600,306 C630,380 660,420 707,420', color: '#ff6b73', label: ['pending', 668, 372] },
  { id: 'p-check', d: 'M805,372 L805,295', color: '#ff6b73', label: ['check status', 852, 338] },
  { id: 'p-qr', d: 'M45,520 L45,298', color: '#9aa4b8', label: ['scan QR', 38, 450], quiet: true },
  { id: 'p-order', d: 'M120,520 C130,430 255,400 262,298', color: '#9aa4b8', label: ['orders & status', 150, 490], quiet: true },
];

const L = (n) => Math.log10(n + 1);

export default function Diagram({ cfg, sim, selected, onSelect, flash, trace }) {
  const u = sim.util;
  const d = sim.drops;
  // [particle count, seconds per trip, dropped share]
  const flows = {
    'p-req': [L(sim.attempts) * 1.6, 1.4, d.edge],
    'p-pay': [L(sim.executed) * 1.6, 1.4, d.edge],
    'p-risk': [L(sim.executed) * 2, 1.8, d.risk],
    'p-npci': [L(sim.executed) * 2.2, 2, d.pay],
    'p-debit': [L(sim.executed) * 1.8, 2, d.debit],
    'p-credit': [L(sim.executed) * 1.8, 2, d.debit],
    'p-store': [L(sim.executed) * 2, 2, d.store],
    'p-read': [L(sim.reads) * 2, 2.6, d.edge],
    'p-events': [L(sim.busLoad) * 1.8, 1.8, d.bus],
    'p-notify': [L(sim.notifyLoad), 1.2, d.notify],
    'p-merchant': [(L(sim.notifyLoad) * cfg.merchantPct) / 80, 1.2, d.notify],
    'p-back': [L(sim.notifyLoad) * (cfg.push ? 2.4 : 1.2), 2.6, d.notify],
    'p-status': [L(sim.checkLoad) * 2, 2.8, d.recon],
    'p-check': [L(sim.checkLoad) * 1.8, 2.4, d.recon],
  };
  const tEdges = new Set(trace?.edges || []);
  const tNodes = new Set(trace?.nodes || []);
  const dim = 0.25;
  const fade = (id) => (trace && !tNodes.has(id) ? dim : 1);
  const common = (id) => ({ id, n: NODES[id], selected: selected === id, onSelect, active: tNodes.has(id), flash: flash?.ids.includes(id) ? flash.t : null });

  // The payer bank is not yours: show its health from the slow-bank sliders.
  const bankUtil = cfg.slowShare > 0 ? cfg.slowSecs / BANK_LIMIT + (cfg.slowSecs > BANK_LIMIT ? 0.1 : 0) : 0.2;

  return (
    <svg viewBox="0 0 1000 620" className="diagram" role="img" aria-label="PhonePe-style UPI payment architecture diagram">
      <defs>
        <pattern id="pdots" width="24" height="24" patternUnits="userSpaceOnUse">
          <circle cx="1.5" cy="1.5" r="1.1" fill="rgba(255,255,255,.07)" />
        </pattern>
      </defs>
      <rect width="1000" height="620" fill="url(#pdots)" />

      {EDGES.map((e) => {
        const f = flows[e.id];
        const lit = tEdges.has(e.id);
        return (
          <g key={e.id} opacity={trace && !lit ? dim : 1}>
            <path id={e.id} d={e.d} fill="none" stroke={e.color} strokeOpacity={lit ? 0.9 : e.quiet ? 0.2 : 0.3} strokeWidth={lit ? 3.4 : 2.2} strokeDasharray="4 7" className="flow-line" />
            {!trace && f && <Particles edge={e} count={f[0]} drop={f[2]} speed={f[1]} />}
            {lit && (
              <circle r="9" fill="#fff" style={{ filter: `drop-shadow(0 0 10px ${e.color})` }}>
                <animateMotion dur="1.6s" repeatCount="indefinite"><mpath href={`#${e.id}`} /></animateMotion>
              </circle>
            )}
            {e.label && <text x={e.label[1]} y={e.label[2]} fontSize="12" fill={e.color} textAnchor="middle" opacity=".9">{e.label[0]}</text>}
          </g>
        );
      })}

      <g opacity={fade('risk')}><Node {...common('risk')} icon="🛡️" label="Risk engine" util={u.risk} count={cfg.risk} detail={`${fmt(sim.executed)} scores/s`} /></g>
      <g opacity={fade('rbank')}><Node {...common('rbank')} icon="🏦" label="Payer bank" util={bankUtil} detail={sim.open ? 'breaker open ✂' : sim.slow ? `${cfg.slowShare}% take ${cfg.slowSecs}s` : 'answering'} /></g>
      <g opacity={fade('bbank')}><Node {...common('bbank')} icon="🏛️" label="Payee bank" util={null} detail="credits payee" /></g>
      <g opacity={fade('payer')}><Node {...common('payer')} icon="📱" label="Payer app" util={null} detail={`${fmt(sim.tps)} pay/s`} /></g>
      <g opacity={fade('edge')}><Node {...common('edge')} icon="🚪" label="API edge" util={u.edge} count={cfg.edge} detail={`${fmt(sim.edgeLoad)} req/s`} /></g>
      <g opacity={fade('pay')}><Node {...common('pay')} icon="⚙️" label="Payments" util={u.pay} count={cfg.pay} detail={`${fmt(sim.inflight)} in flight`} /></g>
      <g opacity={fade('npci')}><Node {...common('npci')} icon="🔀" label="UPI switch" util={null} detail="NPCI · not yours" /></g>
      <g opacity={fade('store')}><Node {...common('store')} icon="🗄️" label="Txn store" util={u.store} count={cfg.store} detail={`${fmt(sim.storeLoad)} reads+writes/s`} /></g>
      <g opacity={fade('recon')}><Node {...common('recon')} icon="⏳" label="Status checks" util={u.recon} count={cfg.recon} detail={`${fmt(sim.pendingRate)} pending/s`} /></g>
      <g opacity={fade('bus')}><Node {...common('bus')} icon="📨" label="Event stream" util={u.bus} count={cfg.bus} detail={`${fmt(sim.busLoad)} events/s`} /></g>
      <g opacity={fade('notify')}><Node {...common('notify')} icon="🔔" label="Notify" util={u.notify} count={cfg.notify} detail={`${fmt(sim.notifyLoad)} msgs/s`} /></g>
      <g opacity={fade('merchant')}><Node {...common('merchant')} icon="🏪" label="Merchant" util={null} detail={`${cfg.merchantPct}% of pays`} /></g>
    </svg>
  );
}
