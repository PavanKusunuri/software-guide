import { C, Box, Wire, Packet, Pill, Note, Zone, curve, lerp, seg, clamp } from '../../arch/engine.jsx';

const R = 36;
const DX = Math.sqrt(3) * R;
const cellC = (col, row) => [80 + col * DX + (row % 2) * (DX / 2), 120 + row * R * 1.5];
const hexD = (x, y) => Array.from({ length: 6 }, (_, k) => {
  const a = (Math.PI / 180) * (60 * k - 30);
  return `${k ? 'L' : 'M'}${(x + (R - 2) * Math.cos(a)).toFixed(1)},${(y + (R - 2) * Math.sin(a)).toFixed(1)}`;
}).join('') + 'Z';
const CELLS = [];
for (let r = 0; r < 6; r++) for (let c = 0; c < 8; c++) CELLS.push({ c, r, xy: cellC(c, r) });

const A0 = [150, 215]; const B0 = [400, 165]; const C0 = [300, 335];
const RIDER = [262, 258]; const DEST = [490, 372]; const RIDER2 = [330, 300];
const ETA = { a: '4 min', b: '8 min', c: '6 min' };

const W_LOC = (from) => curve(from, [(from[0] + 680) / 2, from[1] - 40], [672, 110]);
const W_LG = [[760, 140], [760, 186]];
const W_GD = [[760, 244], [760, 291]];
const W_DT = [[760, 349], [760, 396]];
const W_RD = curve([262, 258], [520, 330], [672, 320]);
const W_DG = curve([675, 300], [640, 255], [675, 225]);
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const STATES = ['REQUESTED', 'MATCHED', 'ARRIVED', 'STARTED', 'COMPLETED'];

const Car = ({ xy, color = C.green, tag, ring, dim }) => (
  <g className="ax-t" style={{ transform: `translate(${xy[0]}px, ${xy[1]}px)`, opacity: dim ? 0.35 : 1 }}>
    {ring && <circle r="24" fill="none" stroke={color} strokeWidth="2" className="ax-ring" style={{ transformBox: 'fill-box', transformOrigin: 'center' }} />}
    <circle r="17" fill="#0f1324" stroke={color} strokeWidth="2" />
    <text y="6" textAnchor="middle" fontSize="18">🚗</text>
    {tag && (
      <g transform="translate(0,-30)">
        <rect x={-24} y={-11} width={48} height={20} rx={10} fill="#0c0f1d" stroke={color} />
        <text y={4} textAnchor="middle" fontSize="11.5" fontWeight="800" fill="#f4f6fb">{tag}</text>
      </g>
    )}
  </g>
);

export default {
  steps: [
    { title: 'Drivers stream their location', text: 'Every online driver’s phone sends a small ping every few seconds. Only the latest position is kept in a fast in-memory index; old pings are not needed for matching.', dur: 8 },
    { title: 'A rider asks for a car', text: 'The request finds the rider’s hexagon on the map and looks at it and its neighbours in the geo index. Only drivers in those cells are candidates, not the whole city.', dur: 8 },
    { title: 'Rank by arrival time, not distance', text: 'Dispatch estimates the time each candidate needs on real roads. The nearest on the map is not always the fastest to arrive.', dur: 8 },
    { title: 'One driver, one offer', text: 'The chosen driver is atomically marked OFFERED before the offer is sent. A second rider’s request cannot claim the same driver at the same moment.', dur: 9 },
    { title: 'The trip is a state machine', text: 'Each trip moves through explicit states, saved at every step. Live positions are pushed to the rider while the car approaches and during the ride.', dur: 11 },
    { title: 'Price follows local balance', text: 'Per cell, demand versus supply sets a smoothed price multiplier, shown to the rider before they confirm. Higher prices cool demand and attract drivers.', dur: 9 },
  ],

  draw({ s, p }) {
    let A = A0; let B = B0; let Cc = C0;
    if (s === 0) {
      A = [A0[0] + Math.sin(p * 6) * 10, A0[1] + Math.cos(p * 6) * 8];
      B = [B0[0] - Math.sin(p * 5) * 10, B0[1] + Math.sin(p * 4) * 8];
      Cc = [C0[0] + Math.cos(p * 5) * 9, C0[1] - Math.sin(p * 6) * 8];
    }
    let riderOn = s >= 1 && s <= 4;
    let rideDone = false;
    if (s === 4) {
      if (p < 0.4) A = [lerp(A0[0], RIDER[0], seg(p, 0, 0.4)), lerp(A0[1], RIDER[1], seg(p, 0, 0.4))];
      else if (p < 0.5) A = RIDER;
      else { const t = seg(p, 0.5, 0.95); A = [lerp(RIDER[0], DEST[0], t), lerp(RIDER[1], DEST[1], t)]; }
      riderOn = p < 0.45;
      rideDone = p > 0.95;
    }
    const near = (xy) => dist(xy, RIDER) < 150;
    const ratio = (xy) => clamp(1.6 - dist(xy, [430, 270]) / 150, 0.2, 1.6);
    const stateIdx = s === 4 ? (p < 0.05 ? 0 : p < 0.38 ? 1 : p < 0.5 ? 2 : p < 0.93 ? 3 : 4) : s === 3 ? 1 : 0;

    return (
      <g>
        <Zone x={30} y={55} w={575} h={420} color={C.green} label="CITY MAP · hexagon cells" on={s === 1 || s === 5} />
        {CELLS.map(({ c, r, xy }) => {
          let fill = 'rgba(255,255,255,.03)'; let stroke = 'rgba(255,255,255,.12)';
          if ((s === 1 || s === 2) && near(xy)) { fill = 'rgba(76,201,240,.16)'; stroke = C.cyan; }
          if (s === 5) {
            const q = ratio(xy);
            const col = q > 1.2 ? '255,77,94' : q > 0.8 ? '245,197,66' : '61,220,132';
            fill = `rgba(${col},${0.12 + 0.2 * Math.min(1, q / 1.6)})`; stroke = `rgba(${col},.55)`;
          }
          return <path key={`${c}-${r}`} d={hexD(xy[0], xy[1])} fill={fill} stroke={stroke} strokeWidth="1.3" style={{ transition: 'fill .5s, stroke .5s' }} />;
        })}

        {/* services */}
        <Wire pts={W_LG} color={C.cyan} on={s === 0} />
        <Wire pts={W_GD} color={C.amber} on={s === 1 || s === 2} />
        <Wire pts={W_DT} color={C.violet} on={s >= 3 && s <= 4} />
        {s >= 1 && s <= 4 && <Wire pts={W_RD} color={C.pink} on={s === 1} />}
        <Box x={760} y={110} w={170} h={58} icon="📡" label="Location service" sub="ingests pings" color={C.cyan} hot={s === 0} />
        <Box x={760} y={215} w={170} h={58} icon="🗺️" label="Geo index" sub="latest position per cell" color={C.amber} hot={s === 0 && p > 0.5 || s === 1 || s === 5} />
        <Box x={760} y={320} w={170} h={58} icon="🎯" label="Dispatch" sub="matches supply + demand" color={C.green} hot={s >= 1 && s <= 3} />
        <Box x={760} y={425} w={170} h={58} icon="🔄" label="Trip service" sub="state machine" color={C.violet} hot={s >= 3 && s <= 4} />
        <Note x={760} y={470} size={11.5} color="#7c879d">{s === 5 ? 'price = base × local multiplier' : ''}</Note>

        {/* cars, rider */}
        <Car xy={A} tag={s === 2 || s === 3 ? ETA.a : undefined} ring={s === 3 || (s === 2 && p > 0.6)} />
        <Car xy={B} color={C.blue} tag={s === 2 ? ETA.b : undefined} dim={s === 1 && !near(B0)} />
        <Car xy={Cc} color={C.violet} tag={s === 2 ? ETA.c : undefined} />
        {riderOn && (
          <g className="ax-t" style={{ transform: `translate(${RIDER[0]}px, ${RIDER[1]}px)` }}>
            <circle r="9" fill={C.pink} /><circle r="18" fill="none" stroke={C.pink} strokeWidth="2" className="ax-ring" style={{ transformBox: 'fill-box', transformOrigin: 'center' }} />
            <text y="-24" textAnchor="middle" fontSize="12" fontWeight="800" fill={C.pink}>rider</text>
          </g>
        )}
        {s === 3 && p > 0.45 && (
          <g>
            <circle cx={RIDER2[0]} cy={RIDER2[1]} r="8" fill={C.amber} />
            <text x={RIDER2[0]} y={RIDER2[1] - 16} textAnchor="middle" fontSize="12" fontWeight="800" fill={C.amber}>2nd rider</text>
          </g>
        )}
        {s === 4 && <circle cx={DEST[0]} cy={DEST[1]} r="8" fill="none" stroke={C.green} strokeWidth="3" strokeDasharray="4 3" />}

        {s === 0 && [A, B, Cc].map((xy, i) => <Packet key={i} pts={W_LOC(xy)} p={p} from={0.1 + i * 0.15} to={0.45 + i * 0.15} color={i ? (i === 1 ? C.blue : C.violet) : C.green} r={5} />)}
        {s === 0 && <Pill x={760} y={500} text="only the latest position matters" color={C.cyan} show={p > 0.6} />}
        {s === 1 && (
          <>
            <Packet pts={W_RD} p={p} from={0.05} to={0.4} color={C.pink} label="ride request" />
            <Packet pts={W_DG} p={p} from={0.45} to={0.65} color={C.amber} label="who is near?" />
            <Pill x={300} y={500} text="look in this cell + its neighbours only" color={C.cyan} show={p > 0.5} />
          </>
        )}
        {s === 2 && (
          <>
            <Pill x={300} y={500} text="ETA on real roads, with traffic" color={C.green} show={p > 0.3} />
            <Pill x={760} y={500} text="best = soonest arrival" color={C.green} show={p > 0.65} />
          </>
        )}
        {s === 3 && (
          <>
            <Packet pts={curve([675, 320], [440, 290], [A[0] + 12, A[1]])} p={p} from={0.1} to={0.4} color={C.green} label="offer" />
            <Pill x={300} y={500} text="state: AVAILABLE → OFFERED (atomic)" color={C.amber} show={p > 0.35} />
            <Pill x={760} y={500} text="2nd request: driver already claimed" color={C.red} show={p > 0.7} />
          </>
        )}
        {s === 4 && <Note x={760} y={500} size={12} color="#cdd3e1">live position pushed to the rider</Note>}
        {s === 5 && (
          <>
            <Note x={300} y={500} size={12.5} color="#cdd3e1">red = many riders, few drivers · green = balanced</Note>
            <Pill x={760} y={500} text="illustrative multiplier ×1.0 to ×2.0" color={C.amber} show={p > 0.3} />
          </>
        )}
        {(s === 3 || s === 4) && STATES.map((st, i) => (
          <Pill key={st} x={95 + i * 112} y={525} text={st} size={10.5} color={i <= stateIdx ? C.green : C.grey} solid={i === stateIdx} show />
        ))}
        {rideDone && <Pill x={300} y={500} text="trip complete: charge the rider" color={C.green} />}
      </g>
    );
  },
};
