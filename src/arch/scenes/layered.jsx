import { C, Box, Pill, Packet, Wire, Cross, Note, seg, ease, within } from '../engine.jsx';

const LAYERS = [
  { name: 'PRESENTATION', who: 'OrderController', job: 'HTTP, screens, input checks', color: C.cyan, y: 150 },
  { name: 'BUSINESS', who: 'OrderService', job: 'rules: discounts, stock limits', color: C.violet, y: 255 },
  { name: 'PERSISTENCE', who: 'OrderRepository', job: 'turns objects into queries', color: C.amber, y: 360 },
  { name: 'DATABASE', who: 'orders table', job: 'stores the rows', color: C.green, y: 465 },
];
const DOWN = ['validate input', 'apply 10% discount', 'build SQL', 'read rows'];
const UP = ['JSON response', 'Order object', 'map to object', 'rows'];

const X = 230;
const W = 590;
const mid = 520;

export default {
  steps: [
    { title: 'Stack the responsibilities', text: 'The app is cut into horizontal layers. Each layer has exactly one kind of job and only knows about the layer directly below it.' },
    { title: 'A request travels down', text: 'A click enters at the top and is handed down one layer at a time. Each layer does its own part and passes the rest on.', dur: 8 },
    { title: 'The response travels back up', text: 'Rows become objects, objects become a response. Every layer translates the data into the shape the layer above expects.', dur: 7 },
    { title: 'No skipping layers', text: 'The screen may not query the database directly. If it did, business rules would be bypassed and every schema change would break the UI.' },
    { title: 'Swap one layer, keep the rest', text: 'Moving from MySQL to PostgreSQL? Only the persistence side changes. Controllers and business rules never notice.', dur: 7 },
    { title: 'The price: pass-through code', text: 'A trivial read still passes through every layer, even when a layer adds nothing. This is called the “sinkhole” smell.' },
  ],

  draw({ s, p }) {
    const swapped = s === 4 && p > 0.45;
    const active = (i) => {
      if (s === 1) return within(p, i * 0.22 + 0.1, i * 0.22 + 0.34);
      if (s === 2) return within(p, (3 - i) * 0.22 + 0.1, (3 - i) * 0.22 + 0.34);
      if (s === 4) return i >= 2 && p > 0.3;
      if (s === 5) return within(p, i * 0.2, i * 0.2 + 0.3);
      return false;
    };
    const stops = [[mid, 55], ...LAYERS.map((l) => [mid, l.y])];

    return (
      <g>
        <Box x={mid} y={52} w={170} h={54} icon="🧑‍💻" label="Browser" sub="the user" color={C.blue} hot={(s === 1 && p < 0.1) || (s === 2 && p > 0.9)} />

        {LAYERS.map((l, i) => {
          const inT = s === 0 ? ease(seg(p, i * 0.15, i * 0.15 + 0.35)) : 1;
          const on = active(i);
          const db = i === 3;
          const slide = db && s === 4 ? (p < 0.45 ? ease(seg(p, 0.15, 0.45)) * 520 : -(1 - ease(seg(p, 0.45, 0.75))) * 520) : 0;
          const who = db ? (swapped ? '🐘 PostgreSQL' : s === 4 ? '🐬 MySQL' : l.who) : l.who;
          return (
            <g key={l.name} transform={`translate(${slide}, ${(1 - inT) * -70})`} opacity={inT * (1 - Math.min(Math.abs(slide) / 420, 1))}>
              <g style={{ filter: on ? `drop-shadow(0 0 16px ${l.color})` : 'none', transition: 'filter .3s' }}>
                {/* 3D slab */}
                <path d={`M${X},${l.y - 32} l26,-14 h${W} l-26,14 Z`} fill={l.color} fillOpacity=".28" stroke={l.color} strokeOpacity=".7" />
                <path d={`M${X + W},${l.y - 32} l26,-14 v64 l-26,14 Z`} fill={l.color} fillOpacity=".16" stroke={l.color} strokeOpacity=".7" />
                <rect x={X} y={l.y - 32} width={W} height={64} fill="#0f1324" stroke={l.color} strokeWidth="1.8" />
                <rect x={X} y={l.y - 32} width={W} height={64} fill={l.color} opacity={on ? 0.22 : 0.06} style={{ transition: 'opacity .3s' }} />
              </g>
              <text x={X + 18} y={l.y + 5} fontSize="13" fontWeight="800" letterSpacing="1.4" fill={l.color}>{l.name}</text>
              <text x={mid + 22} y={l.y + 5} fontSize="14" fontWeight="700" fill="#f4f6fb">{who}</text>
              <text x={X + W - 16} y={l.y + 4} fontSize="11.5" fill="#9aa4b8" textAnchor="end">{l.job}</text>
            </g>
          );
        })}

        {s === 1 && stops.slice(0, 4).map((a, i) => (
          <Packet key={i} pts={[a, stops[i + 1]]} p={p} from={i * 0.22} to={i * 0.22 + 0.14} color={C.cyan} label={i === 0 ? 'POST /orders' : undefined} />
        ))}
        {s === 2 && stops.slice(0, 4).map((a, i) => {
          const k = 3 - i;
          return <Packet key={i} pts={[stops[i + 1], a]} p={p} from={k * 0.22} to={k * 0.22 + 0.14} color={C.green} label={i === 0 ? '201 Created' : undefined} />;
        })}
        {LAYERS.map((l, i) => (
          <g key={l.name}>
            <Pill x={925} y={l.y - 8} text={DOWN[i]} color={l.color} show={s === 1 && p > i * 0.22 + 0.12} />
            <Pill x={925} y={l.y - 8} text={UP[i]} color={l.color} show={s === 2 && p > (3 - i) * 0.22 + 0.05} />
            <Pill x={110} y={l.y - 8} text="unchanged ✓" color={C.green} show={s === 4 && i < 2 && p > 0.75} />
            <Pill x={110} y={l.y - 8} text="adapted" color={C.amber} show={s === 4 && i >= 2 && p > 0.75} />
            <Pill x={110} y={l.y - 8} text="just forwarding" color={C.grey} show={s === 5 && i < 3 && p > i * 0.2 + 0.12} />
          </g>
        ))}

        {/* forbidden shortcut */}
        {s === 3 && (
          <g>
            <Wire pts={[[X - 6, 150], [150, 150], [150, 465], [X - 10, 465]]} color={C.red} on />
            <Packet pts={[[X, 150], [150, 150], [150, 308]]} p={p} from={0.1} to={0.5} color={C.red} label="SELECT *" />
            <Cross x={150} y={308} show={p > 0.5} />
            <Note x={150} y={510} color={C.red} bold show={p > 0.55}>shortcut forbidden</Note>
          </g>
        )}

        {s === 5 && [0, 1, 2].map((k) => (
          <Packet key={k} pts={stops} p={p} from={k * 0.12} to={0.7 + k * 0.12} color={C.grey} r={6} label={k === 0 ? 'GET /countries' : undefined} />
        ))}

        <Note x={mid} y={535} show={s === 0 && p > 0.7}>dependencies point downwards only ↓</Note>
      </g>
    );
  },
};
