import { C, Box, Wire, Packet, Pill, Note, Zone, Cross, curve, seg } from '../../arch/engine.jsx';

const rev = (a) => [...a].reverse();
const seatXY = (k) => [85 + (k % 4) * 78, 125 + Math.floor(k / 4) * 80];
const TARGET = 5;
const PRE = { 0: 'BOOKED', 2: 'BOOKED', 7: 'BOOKED' };

const W_AB = curve([135, 340], [300, 330], [480, 190]);
const W_BB = curve([135, 460], [320, 440], [485, 205]);
const W_BH = curve([635, 160], [690, 110], [725, 110]);
const W_BD = curve([635, 190], [690, 250], [725, 270]);
const W_BP = [[560, 200], [560, 335]];
const W_PD = curve([625, 365], [700, 330], [730, 300]);
const W_ED = [[800, 400], [800, 305]];

function Seat({ k, state, label, double }) {
  const [x, y] = seatXY(k);
  const col = double ? C.red : state === 'HELD' ? C.amber : state === 'BOOKED' ? C.violet : C.green;
  const fill = state === 'AVAILABLE' ? 'rgba(61,220,132,.07)' : double ? 'rgba(255,77,94,.25)' : state === 'HELD' ? 'rgba(245,197,66,.28)' : 'rgba(181,123,255,.28)';
  return (
    <g>
      <rect x={x - 27} y={y - 25} width={54} height={50} rx={10} fill={fill} stroke={col} strokeWidth={k === TARGET ? 2.6 : 1.6} style={{ transition: 'fill .4s, stroke .4s' }} />
      <text x={x} y={y - 3} textAnchor="middle" fontSize="14" fontWeight="800" fill="#f4f6fb">{k + 1}</text>
      <text x={x} y={y + 14} textAnchor="middle" fontSize="9.5" fontWeight="700" fill={col}>{label || state}</text>
    </g>
  );
}

export default {
  steps: [
    { title: 'The race: check, then act', text: 'Ana and Ben both read “seat 6 is free” at the same instant, then both write “booked”. Each step looked fine alone, but together the seat is sold twice.', dur: 9 },
    { title: 'Claim it atomically', text: 'Taking the hold is one indivisible operation: set the key only if it does not exist, with an expiry. Exactly one request wins; the other is told the seat is taken.', dur: 9 },
    { title: 'Pay inside the hold window', text: 'The seat is held for Ana while she pays. A countdown (the key’s expiry) guarantees an abandoned hold cannot block the seat forever.', dur: 9 },
    { title: 'Confirm: verify, then commit', text: 'When payment succeeds, check the hold still belongs to Ana, then insert the booking. A unique constraint on trip, seat and segment makes the database refuse any second sale.', dur: 10 },
    { title: 'Expiry and a late payment', text: 'Ana walks away; the hold expires and Ben takes the seat. When Ana’s payment finally lands, the ownership check fails, so the booking is refused and she is refunded automatically.', dur: 12 },
    { title: 'Segments: one seat, two sales', text: 'On a bus A → B → C seat 6 can be sold for A→B and again for B→C. Occupancy is tracked per hop; a request is allowed only if every hop it needs is free.', dur: 9 },
  ],

  draw({ s, p }) {
    let state = 'AVAILABLE'; let label; let dbl = false; let holdOwner = '';
    if (s === 0) { if (p > 0.4) { state = 'BOOKED'; label = p > 0.7 ? 'DOUBLE' : 'BOOKED'; dbl = p > 0.7; } }
    else if (s === 1) { if (p > 0.35) { state = 'HELD'; label = 'Ana'; holdOwner = 'Ana'; } }
    else if (s === 2) { state = 'HELD'; label = 'Ana'; holdOwner = 'Ana'; }
    else if (s === 3) { if (p < 0.55) { state = 'HELD'; label = 'Ana'; holdOwner = 'Ana'; } else { state = 'BOOKED'; label = 'Ana ✓'; } }
    else if (s === 4) {
      if (p < 0.28) { state = 'HELD'; label = 'Ana'; holdOwner = 'Ana'; }
      else if (p < 0.42) { state = 'AVAILABLE'; label = 'expired'; }
      else { state = 'HELD'; label = 'Ben'; holdOwner = 'Ben'; }
    }
    const ttl = s === 2 ? 1 - p * 0.8 : s === 1 ? 1 : s === 3 ? 0.35 : s === 4 ? (p < 0.28 ? 1 - p * 3.5 : p < 0.42 ? 0 : 1 - (p - 0.42) * 0.5) : 0;
    const showMap = s <= 4;
    return (
      <g>
        {showMap && (
          <>
            <Zone x={30} y={60} w={340} h={215} color={C.amber} label="TRIP 7 · SEAT MAP" on={s <= 1} />
            {Array.from({ length: 8 }, (_, k) => (k === TARGET
              ? <Seat key={k} k={k} state={state} label={label} double={dbl} />
              : <Seat key={k} k={k} state={PRE[k] || 'AVAILABLE'} label={PRE[k] ? 'sold' : 'free'} />))}
            {(s === 2 || s === 4 || s === 1 && p > 0.35 || s === 3) && holdOwner && (
              <g>
                <rect x={45} y={248} width={310} height={9} rx={4.5} fill="rgba(255,255,255,.1)" />
                <rect x={45} y={248} width={310 * Math.max(0, ttl)} height={9} rx={4.5} fill={ttl < 0.3 ? C.red : C.amber} />
                <Note x={45} y={242} size={11} anchor="start" color="#9aa4b8">hold time left (the key’s expiry)</Note>
              </g>
            )}
          </>
        )}

        <Wire pts={W_AB} color={C.green} on={s === 0 || s === 1 || s === 3} show={showMap} />
        <Wire pts={W_BB} color={C.blue} on={s === 0 || s === 1 || (s === 4 && p > 0.3 && p < 0.5)} show={showMap} />
        <Wire pts={W_BH} color={C.amber} on={s === 1 || (s === 4 && p > 0.3 && p < 0.5)} show={showMap && s !== 0} />
        <Wire pts={W_BD} color={C.cyan} on={s === 0 || s === 3 || (s === 4 && p > 0.6)} show={showMap} />
        <Wire pts={W_BP} color={C.green} on={s === 2 || (s === 4 && p > 0.55)} show={s >= 2 && showMap} />
        <Wire pts={W_PD} color={C.green} on={s === 3 && p < 0.45} show={s >= 2 && showMap} />
        <Wire pts={W_ED} color={C.grey} on={s === 4 && p > 0.15 && p < 0.35} show={s === 4} arrow />

        {showMap && (
          <>
            <Box x={80} y={340} w={110} h={58} icon="👩" label="Ana" sub={s === 4 && p > 0.3 ? 'walked away' : 'books seat 6'} color={C.green} dim={s === 4 && p > 0.3 && p < 0.55} />
            <Box x={80} y={460} w={110} h={58} icon="👨" label="Ben" sub="wants seat 6" color={C.blue} />
            <Box x={560} y={175} w={150} h={64} icon="🧾" label="Booking service" sub="orchestrates" color={C.cyan} hot={s !== 4 || p > 0.3} />
            <Box x={800} y={105} w={150} h={64} db label="Hold store" sub="set if absent + expiry" color={C.amber} show={s !== 0} hot={s === 1 && p > 0.3 || s === 4 && p > 0.35 && p < 0.5} />
            <Box x={800} y={270} w={150} h={64} db label="Seat database" sub={s === 3 ? 'UNIQUE (trip, seat, segment)' : 'source of truth'} color={C.violet} hot={s === 0 || s === 3 && p > 0.45} />
            <Box x={560} y={365} w={150} h={62} icon="💳" label="Payment" sub={s === 4 && p > 0.55 ? 'late callback' : 'external, slow'} color={C.green} show={s >= 2} hot={s === 2 || s === 3 && p < 0.45 || s === 4 && p > 0.55} />
            <Box x={800} y={430} w={150} h={58} icon="🧹" label="Expiry cleanup" sub="releases stale holds" color={C.grey} show={s === 4} hot={s === 4 && p > 0.15 && p < 0.35} />
          </>
        )}

        {s === 0 && (
          <>
            <Packet pts={W_AB} p={p} from={0.05} to={0.3} color={C.green} label="read: free" />
            <Packet pts={W_BB} p={p} from={0.05} to={0.3} color={C.blue} label="read: free" />
            <Packet pts={W_BD} p={p} from={0.32} to={0.55} color={C.cyan} label="write: booked" />
            <Packet pts={W_BD} p={p} from={0.38} to={0.62} color={C.cyan} label="write: booked" />
            <Pill x={560} y={500} text="check-then-act: a classic race condition" color={C.red} show={p > 0.7} size={13} />
          </>
        )}
        {s === 1 && (
          <>
            <Packet pts={W_AB} p={p} from={0.03} to={0.2} color={C.green} label="hold seat 6" />
            <Packet pts={W_BB} p={p} from={0.04} to={0.21} color={C.blue} label="hold seat 6" />
            <Packet pts={W_BH} p={p} from={0.22} to={0.4} color={C.amber} label="SET NX EX" />
            <Pill x={800} y={190} text="Ana: OK  ·  Ben: nil" color={C.amber} show={p > 0.4} />
            <Cross x={225} y={430} show={p > 0.6} />
            <Pill x={330} y={470} text="seat just taken: pick another" color={C.red} show={p > 0.6} />
          </>
        )}
        {s === 2 && (
          <>
            <Packet pts={W_BP} p={p} from={0.05} to={0.4} color={C.green} label="pay" />
            <Pill x={800} y={190} text="owner: Ana · expires in minutes" color={C.amber} show />
            <Pill x={300} y={440} text="no payment in time → seat released" color={C.cyan} show={p > 0.5} />
          </>
        )}
        {s === 3 && (
          <>
            <Packet pts={W_PD} p={p} from={0.05} to={0.4} color={C.green} label="paid ✓ callback" />
            <Packet pts={W_BD} p={p} from={0.5} to={0.8} color={C.cyan} label="insert booking" />
            <Pill x={560} y={470} text="1. is the hold still Ana’s?  2. insert  3. delete hold" color={C.green} show={p > 0.15} size={12} />
            <Pill x={800} y={355} text="a 2nd insert would be rejected" color={C.violet} show={p > 0.8} />
          </>
        )}
        {s === 4 && (
          <>
            <Packet pts={W_ED} p={p} from={0.15} to={0.32} color={C.grey} label="clean up" r={5} />
            <Packet pts={W_BB} p={p} from={0.3} to={0.42} color={C.blue} label="hold seat 6" />
            <Packet pts={W_BP} p={p} from={0.55} to={0.7} color={C.green} label="Ana’s payment" />
            <Cross x={560} y={290} show={p > 0.75} />
            <Pill x={300} y={440} text="hold belongs to Ben → refuse, refund Ana" color={C.red} show={p > 0.75} size={12.5} />
          </>
        )}

        {s === 5 && (
          <g>
            <rect x={80} y={90} width={840} height={330} rx={18} fill="#0c0f1d" stroke="rgba(255,255,255,.14)" />
            <Note x={110} y={125} size={13} anchor="start" color="#9aa4b8">Seat 6 on a bus that goes A → B → C</Note>
            {[['A', 180], ['B', 500], ['C', 820]].map(([n, x]) => (
              <g key={n}><circle cx={x} cy={230} r="18" fill="#0f1324" stroke="#fff" strokeWidth="2" /><text x={x} y={236} textAnchor="middle" fontSize="16" fontWeight="800" fill="#fff">{n}</text></g>
            ))}
            <rect x={200} y={219} width={280} height={22} rx={11} fill={C.violet} opacity={seg(p, 0, 0.25) > 0 ? 0.9 : 0.15} />
            <Note x={340} y={235} size={12} color="#0c0618" bold show={p > 0.1}>sold A → B</Note>
            <rect x={520} y={219} width={280} height={22} rx={11} fill={p > 0.5 ? C.green : 'rgba(61,220,132,.25)'} opacity={p > 0.5 ? 0.95 : 0.7} style={{ transition: 'fill .5s' }} />
            <Note x={660} y={235} size={12} color={p > 0.5 ? '#07120b' : '#cdd3e1'} bold>{p > 0.5 ? 'sold B → C' : 'still free'}</Note>
            <Note x={500} y={300} size={14} color="#e8ecf6" bold show={p > 0.25}>Request for A → C needs both hops: refused if either is taken</Note>
            <Note x={500} y={332} size={13} color={C.green} show={p > 0.5}>Request for B → C only needs the second hop: allowed</Note>
            <Note x={500} y={375} size={12} color="#9aa4b8" show={p > 0.7}>Unique key (trip, seat, hop) enforces this in the database</Note>
          </g>
        )}
      </g>
    );
  },
};
