import { C, Box, Wire, Packet, Pill, Note, Zone, curve, clamp, lerp, seg, ease } from '../engine.jsx';

const CONS = [
  { id: 'email', icon: '✉️', label: 'Email', sub: 'send receipt', color: C.cyan, y: 105 },
  { id: 'stock', icon: '📦', label: 'Inventory', sub: 'reserve stock', color: C.amber, y: 225 },
  { id: 'stats', icon: '📊', label: 'Analytics', sub: 'update dashboards', color: C.violet, y: 345 },
  { id: 'fraud', icon: '🕵️', label: 'Fraud check', sub: 'added later', color: C.pink, y: 465 },
];

const IN = curve([190, 280], [260, 280], [300, 280]);
const out = (y) => curve([640, 280], [730, y], [790, y]);

const cellX = (i) => 318 + i * 39;

export default {
  steps: [
    { title: 'Announce, don’t command', text: 'Checkout publishes a fact, “OrderPlaced”, to a broker. It does not know or care who is listening.' },
    { title: 'Reply immediately', text: 'Once the broker has stored the event, Checkout is done and answers the user. It does not wait for emails or dashboards.' },
    { title: 'Fan-out in parallel', text: 'Every interested service gets its own copy and works at its own speed. A slow dashboard does not slow down the receipt.' },
    { title: 'Add a consumer, change nothing', text: 'Need fraud detection? Subscribe a new service. Checkout is not edited or redeployed. It can even replay old events.', dur: 7 },
    { title: 'A consumer goes down', text: 'Email crashes. Orders still flow, and the events wait safely in the log. Email’s bookmark (its offset) simply stops moving.', dur: 7 },
    { title: 'Recover and catch up', text: 'Email restarts, reads from its bookmark and works through the backlog. Nothing was lost. Others never noticed.', dur: 7 },
  ],

  draw({ s, p }) {
    // number of events in the log at this moment
    let count;
    if (s === 0) count = p > 0.6 ? 1 : 0;
    else if (s === 1) count = p > 0.3 ? 2 : 1;
    else if (s === 2) count = 2;
    else if (s === 3) count = p > 0.5 ? 3 : 2;
    else if (s === 4) count = 3 + [0.2, 0.45, 0.7].filter((t) => p > t).length;
    else count = 6;

    const fraudOn = s > 3 || (s === 3 && p > 0.15);
    const emailDead = s === 4 && p > 0.08;
    const emailBack = s === 5 ? Math.floor(seg(p, 0.15, 0.8) * 3 + 0.001) : 0;

    // how far each consumer has read
    const offsets = {
      email: s < 2 ? 0 : s === 2 ? (p > 0.55 ? 2 : 0) : s === 3 ? (p > 0.8 ? 3 : 2) : s === 4 ? 3 : 3 + emailBack,
      stock: s < 2 ? 0 : s === 2 ? (p > 0.65 ? 2 : 0) : s === 3 ? (p > 0.8 ? 3 : 2) : count,
      stats: s < 2 ? 0 : s === 2 ? Math.floor(seg(p, 0.5, 0.95) * 2) : s === 3 ? (p > 0.85 ? 3 : 2) : count,
      fraud: s === 3 ? Math.floor(seg(p, 0.55, 0.92) * 3 + 0.001) : count,
    };
    const lag = count - offsets.email;

    return (
      <g>
        <Wire pts={IN} color={C.green} on={s < 2 || s === 4} />
        {CONS.map((c) => (
          <Wire key={c.id} pts={out(c.y)} color={c.color} show={c.id !== 'fraud' || fraudOn} on={s === 2 || (s === 3 && c.id === 'fraud') || (s === 5 && c.id === 'email')} />
        ))}

        <Zone x={300} y={170} w={340} h={220} color={C.green} label="EVENT BROKER · topic “orders”" on={s < 2} />

        {/* the append-only log */}
        {Array.from({ length: 8 }, (_, i) => (
          <g key={i}>
            <rect x={cellX(i)} y={215} width={34} height={40} rx={7} fill="rgba(255,255,255,.04)" stroke="rgba(255,255,255,.16)" />
            <g className="ax-t" style={{ transform: `translate(${cellX(i) + 17}px, 235px) scale(${i < count ? 1 : 0})`, opacity: i < count ? 1 : 0 }}>
              <rect x={-14} y={-17} width={28} height={34} rx={6} fill={C.green} />
              <text y={5} textAnchor="middle" fontSize="13" fontWeight="800" fill="#07120b">{i + 1}</text>
            </g>
          </g>
        ))}

        {/* each consumer's read position */}
        {CONS.map((c, i) => {
          const show = (c.id !== 'fraud' || fraudOn) && s >= 2;
          const off = clamp(offsets[c.id], 0, 8);
          const x = off === 0 ? 332 : cellX(off - 1) + 17;
          return (
            <g key={c.id} className="ax-t" style={{ transform: `translate(${x}px, ${278 + i * 24}px)`, opacity: show ? 1 : 0 }}>
              <path d="M0,-12 L7,0 L-7,0 Z" fill={c.color} />
              <text y={11} textAnchor="middle" fontSize="10.5" fontWeight="800" fill={c.color}>{c.label}</text>
            </g>
          );
        })}
        <Note x={470} y={378} size={11} show={s >= 2}>▲ bookmarks (offsets): who has read up to where</Note>

        <Box x={110} y={445} w={130} h={54} icon="🧑" label="User" color={C.cyan} show={s === 1} hot={s === 1 && p > 0.7} />
        <Box x={110} y={280} w={160} h={76} icon="🛒" label="Checkout" sub="producer" color={C.green} hot={s < 2 && p < 0.4} />
        {CONS.map((c) => {
          const dead = c.id === 'email' && emailDead;
          const working = (s === 2 && p > 0.45) || (s === 3 && c.id === 'fraud' && p > 0.55) || (s === 5 && c.id === 'email' && p > 0.12);
          return (
            <Box key={c.id} x={c.id === 'fraud' && !fraudOn ? 960 : 880} y={c.y} w={178} h={68} icon={c.icon} label={c.label} sub={dead ? 'crashed' : c.sub} color={c.color}
              show={c.id !== 'fraud' || fraudOn} hot={working && !dead} dead={dead} />
          );
        })}

        {s === 0 && <Packet pts={[...IN, [335, 235]]} p={p} from={0.2} to={0.62} color={C.green} label="OrderPlaced" />}
        {s === 1 && (
          <>
            <Packet pts={[...IN, [374, 235]]} p={p} from={0.02} to={0.3} color={C.green} label="OrderPlaced" />
            <Packet pts={[[110, 318], [110, 416]]} p={p} from={0.38} to={0.7} color={C.cyan} label="202 Accepted" />
            <Pill x={150} y={500} text="user is done in ~20 ms ✓" color={C.cyan} show={p > 0.7} />
          </>
        )}
        {s === 2 && CONS.slice(0, 3).map((c, i) => (
          <Packet key={c.id} pts={out(c.y)} p={p} from={0.1} to={0.45 + i * 0.12} color={c.color} label="event" />
        ))}
        {s === 3 && (
          <>
            <Packet pts={[...IN, [413, 235]]} p={p} from={0.2} to={0.5} color={C.green} label="OrderPlaced" />
            {[0, 1, 2].map((k) => <Packet key={k} pts={out(465)} p={p} from={0.5 + k * 0.1} to={0.68 + k * 0.1} color={C.pink} label={`replay ${k + 1}`} />)}
            <Pill x={110} y={355} text="code unchanged ✓" color={C.green} show={p > 0.4} />
          </>
        )}
        {s === 4 && [0, 1, 2].map((k) => (
          <g key={k}>
            <Packet pts={[...IN, [cellX(3 + k) + 17, 235]]} p={p} from={0.05 + k * 0.25} to={0.2 + k * 0.25} color={C.green} />
            <Packet pts={out(225)} p={p} from={0.22 + k * 0.25} to={0.36 + k * 0.25} color={C.amber} r={5} />
          </g>
        ))}
        {s === 5 && [0, 1, 2].map((k) => (
          <Packet key={k} pts={out(105)} p={p} from={0.15 + k * 0.21} to={0.36 + k * 0.21} color={C.cyan} label={`event ${4 + k}`} />
        ))}

        <g transform={`translate(0, ${lerp(8, 0, ease(seg(p, 0, 0.2)))})`}>
          <Pill x={880} y={42} text={lag > 0 ? `backlog: ${lag}` : 'caught up ✓'} color={lag > 0 ? C.red : C.green} show={s >= 4} size={14} />
        </g>
      </g>
    );
  },
};
