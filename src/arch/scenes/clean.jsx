import { C, Packet, Pill, Wire, Cross, Note, seg, ease, within } from '../engine.jsx';

const CX = 500;
const CY = 285;
/* outermost first so inner circles paint on top */
const RINGS = [
  { r: 262, label: 'FRAMEWORKS & DRIVERS', color: C.blue },
  { r: 196, label: 'INTERFACE ADAPTERS', color: C.green },
  { r: 130, label: 'USE CASES', color: C.pink },
  { r: 66, label: 'ENTITIES', color: C.amber },
];

const at = (r, deg) => [CX + r * Math.cos((deg * Math.PI) / 180), CY + r * Math.sin((deg * Math.PI) / 180)];

/* items living on each ring: [ring radius, angle, label, swapped label] */
const ITEMS = [
  { r: 232, a: 180, t: '🌐 Express', alt: '⚡ Fastify', ring: 0 },
  { r: 232, a: 0, t: '🐬 MySQL', alt: '🍃 MongoDB', ring: 0 },
  { r: 232, a: 90, t: '📱 UI', ring: 0 },
  { r: 163, a: 145, t: 'Controller', ring: 1 },
  { r: 163, a: 35, t: 'Repository', ring: 1 },
  { r: 163, a: 90, t: 'Presenter', ring: 1 },
  { r: 98, a: 180, t: 'PlaceOrder', ring: 2 },
  { r: 98, a: 0, t: '«interface»', ring: 2 },
];

export default {
  steps: [
    { title: 'Business rules in the middle', text: 'Entities (core rules) sit at the centre, use cases around them, then adapters, and finally frameworks and databases on the outside.', dur: 7 },
    { title: 'The Dependency Rule', text: 'Source code dependencies point only inward. Inner circles never import, name or even know about anything outside them.' },
    { title: 'A request goes in and comes out', text: 'HTTP hits the framework, the controller converts it, the use case runs, entities enforce rules, then the result is presented outward.', dur: 9 },
    { title: 'How can a use case reach a database?', text: 'The use case defines an interface it needs. The repository outside implements it. The call goes out, but the dependency still points in.', dur: 8 },
    { title: 'Frameworks become replaceable details', text: 'Swap Express for Fastify, or MySQL for MongoDB. Only the outer rings change; your rules are not even recompiled.', dur: 7 },
    { title: 'Test the core on its own', text: 'Remove the web server and database entirely. Use cases run against a fake repository, so tests are fast and reliable.' },
  ],

  draw({ s, p }) {
    const path = [at(255, 180), at(163, 145), at(98, 180), [CX - 20, CY]];
    const back = [[CX - 10, CY + 20], at(98, 90), at(163, 90), at(255, 90)];
    const ringHot = (i) => {
      if (s === 2) {
        const inT = [within(p, 0, 0.14), within(p, 0.14, 0.28) || within(p, 0.68, 0.82), within(p, 0.28, 0.4) || within(p, 0.54, 0.68), within(p, 0.4, 0.54)];
        return inT[i] || (i === 0 && p > 0.82);
      }
      if (s === 3) return i === 2;
      if (s === 4) return i === 0 && p > 0.15;
      if (s === 5) return i >= 2;
      return false;
    };
    const testing = s === 5 && p > 0.15;
    const swapped = s === 4 && p > 0.45;
    const spin = s === 4 ? ease(seg(p, 0.25, 0.65)) : 0;

    return (
      <g>
        {RINGS.map((ring, i) => {
          const grow = s === 0 ? ease(seg(p, (3 - i) * 0.17, (3 - i) * 0.17 + 0.3)) : 1;
          const faded = testing && i < 2;
          return (
            <g key={ring.label} style={{ opacity: faded ? 0.13 : 1, transition: 'opacity .6s' }}>
              <circle cx={CX} cy={CY} r={ring.r * grow} fill="#0d1122" stroke={ring.color} strokeWidth={ringHot(i) ? 3.5 : 1.6}
                style={{ filter: ringHot(i) ? `drop-shadow(0 0 16px ${ring.color})` : 'none', transition: 'stroke-width .3s' }} />
              <circle cx={CX} cy={CY} r={ring.r * grow} fill={ring.color} opacity={ringHot(i) ? 0.17 : 0.06} style={{ transition: 'opacity .3s' }} />
              <text x={CX} y={i === 3 ? CY - 6 : CY - ring.r + 20} textAnchor="middle" fontSize="11.5" fontWeight="800" letterSpacing="1.3" fill={ring.color} opacity={grow > 0.9 ? 1 : 0}>{ring.label}</text>
            </g>
          );
        })}
        <text x={CX} y={CY + 14} textAnchor="middle" fontSize="13" fontWeight="700" fill="#fff">Order</text>

        {ITEMS.map((it) => {
          const [x, y] = at(it.r, it.a);
          const isSwap = it.alt && s === 4;
          const faded = testing && it.ring < 2;
          const shown = s !== 0 || p > (3 - it.ring) * 0.17 + 0.28;
          const rotate = isSwap ? Math.abs(Math.cos(spin * Math.PI)) : 1;
          return (
            <g key={it.t} style={{ opacity: !shown ? 0 : faded ? 0.15 : 1, transition: 'opacity .5s' }}>
              <g transform={`translate(${x},${y}) scale(1, ${Math.max(0.04, rotate)})`}>
                <rect x={-47} y={-14} width={94} height={28} rx={8} fill="#171c33" stroke={isSwap && swapped ? C.cyan : RINGS[it.ring].color} strokeWidth={isSwap ? 2.4 : 1.2}
                  style={{ filter: isSwap ? `drop-shadow(0 0 10px ${C.cyan})` : 'none' }} />
                <text y={4.5} textAnchor="middle" fontSize="12" fontWeight="700" fill="#f4f6fb">{isSwap && spin > 0.5 ? it.alt : it.t}</text>
              </g>
            </g>
          );
        })}

        {/* inward arrows */}
        {[120, 225, 270, 315].map((a) => (
          <Wire key={a} pts={[at(250, a), at(72, a)]} color="#ffffff" show={s === 1} on={s === 1} />
        ))}
        {s === 1 && [120, 225, 270, 315].map((a, i) => <Packet key={a} pts={[at(250, a), at(72, a)]} p={p} from={0.1 + i * 0.08} to={0.65 + i * 0.08} color="#ffffff" r={5} />)}
        {s === 1 && (
          <>
            <Wire pts={[at(80, 60), at(225, 60)]} color={C.red} on show={p > 0.45} />
            <Cross x={at(155, 60)[0]} y={at(155, 60)[1]} show={p > 0.65} />
            <Pill x={800} y={500} text="inner → outer: forbidden" color={C.red} show={p > 0.65} />
          </>
        )}

        {s === 2 && (
          <>
            {path.slice(0, 3).map((a, i) => <Packet key={i} pts={[a, path[i + 1]]} p={p} from={i * 0.14} to={i * 0.14 + 0.12} color={C.cyan} label={i === 0 ? 'POST /orders' : undefined} />)}
            {back.slice(0, 3).map((a, i) => <Packet key={i} pts={[a, back[i + 1]]} p={p} from={0.54 + i * 0.14} to={0.66 + i * 0.14} color={C.green} label={i === 2 ? '201 Created' : undefined} />)}
            <Pill x={130} y={90} text={p < 0.14 ? '1 · framework receives' : p < 0.28 ? '2 · controller converts' : p < 0.4 ? '3 · use case runs' : p < 0.54 ? '4 · entity checks rules' : p < 0.82 ? '5 · result presented' : '6 · response sent'} color={C.cyan} size={14} />
          </>
        )}

        {s === 3 && (
          <>
            <Wire pts={[[614, 303], [628, 360]]} color={C.cyan} on show={p > 0.1} />
            <Packet pts={[at(98, 0), at(163, 35), at(232, 0)]} p={p} from={0.15} to={0.55} color={C.cyan} label="save(order)" />
            <Wire pts={[[606, 365], [588, 304]]} color={C.amber} on show={p > 0.5} />
            <Pill x={850} y={140} text="① call flows outward →" color={C.cyan} show={p > 0.2} size={13} />
            <Pill x={850} y={175} text="② dependency points inward ←" color={C.amber} show={p > 0.55} size={13} />
            <Pill x={850} y={430} text="Repository implements" color={C.green} show={p > 0.65} />
            <Pill x={850} y={460} text="OrderRepository «interface»" color={C.pink} show={p > 0.65} />
          </>
        )}

        <Pill x={140} y={90} text="outer rings swapped" color={C.cyan} show={s === 4 && p > 0.6} size={14} />
        <Pill x={860} y={90} text="rules untouched ✓" color={C.green} show={s === 4 && p > 0.7} size={14} />

        <Pill x={150} y={285} text="🧪 unit test" color={C.cyan} show={testing} size={14} />
        <Pill x={850} y={285} text="FakeRepository" color={C.violet} show={testing && p > 0.3} size={14} />
        {s === 5 && (
          <>
            <Packet pts={[[205, 285], [CX - 25, 285]]} p={p} from={0.25} to={0.5} color={C.cyan} />
            <Packet pts={[[CX + 98, 285], [790, 285]]} p={p} from={0.5} to={0.72} color={C.violet} />
          </>
        )}
        <Pill x={860} y={480} text="✓ 200 tests · 1.2 s" color={C.green} show={s === 5 && p > 0.75} size={15} />
        <Note x={860} y={508} show={s === 5 && p > 0.75}>(illustrative)</Note>
      </g>
    );
  },
};
