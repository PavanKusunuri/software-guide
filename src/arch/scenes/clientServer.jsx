import { C, Box, Wire, Packet, Pill, Note, Cross, curve, ease, seg, lerp } from '../engine.jsx';

const CLIENTS = [
  { icon: '💻', label: 'Laptop', y: 90 },
  { icon: '📱', label: 'Phone', y: 215 },
  { icon: '📟', label: 'Kiosk', y: 340 },
  { icon: '⌚', label: 'Watch', y: 465 },
];
const SX = 590;
const SY = 280;
const wire = (y, sx = SX, sy = SY) => curve([172, y], [330, y], [sx - 85, sy]);
const rev = (a) => [...a].reverse();

export default {
  steps: [
    { title: 'Askers and answerers', text: 'Clients show the interface and ask for things. A server waits, does the work, keeps the data and answers.' },
    { title: 'Request, then response', text: 'The laptop asks for a balance. The server checks who is asking, reads the database and sends the answer back.', dur: 7 },
    { title: 'One server, many clients', text: 'Phones, laptops and kiosks use the same server at once and all see the same data. Fix a bug on the server and everyone gets the fix.' },
    { title: 'The server is the authority', text: 'A tampered client asks for free money. The server never trusts the client: it validates every request and refuses.' },
    { title: 'The weak point', text: 'All roads lead to one machine. It slows down under load, and if it dies, every client is stuck.', dur: 8 },
    { title: 'Grow the server side', text: 'Put a load balancer in front of several identical servers. Clients notice nothing: they still call one address.', dur: 7 },
  ],

  draw({ s, p }) {
    const overloaded = s === 4 && p > 0.15 && p < 0.55;
    const dead = s === 4 && p >= 0.55;
    const grown = s === 5;
    const g = grown ? ease(seg(p, 0, 0.35)) : 0;
    const load = s === 4 ? seg(p, 0, 0.5) : s === 2 ? 0.5 : grown ? 0.3 : 0.15;
    const targetX = grown ? 470 : SX;

    return (
      <g>
        {CLIENTS.map((c, i) => {
          const on = (s === 1 && i === 0) || s === 2 || (s === 3 && i === 2) || (s === 4 && p < 0.55) || grown;
          return <Wire key={c.label} pts={wire(c.y, targetX)} color={dead ? C.red : C.cyan} on={on} arrow={false} />;
        })}
        {CLIENTS.map((c, i) => (
          <Box key={c.label} x={95} y={c.y} w={150} h={70} icon={c.icon} label={c.label}
            sub={dead ? '⚠ can’t connect' : s === 1 && i === 0 && p > 0.88 ? 'balance: $120' : s === 3 && i === 2 ? 'tampered 😈' : 'client'}
            color={dead ? C.red : s === 3 && i === 2 ? C.amber : C.cyan} hot={(s === 1 && i === 0) || (s === 3 && i === 2)} />
        ))}

        {/* single server */}
        <Wire pts={[[SX + 85, SY], [785, SY]]} color={C.green} on={s === 1 || s === 2} show={!grown} />
        <Box x={SX} y={SY} w={170} h={110} icon="🖥️" label="Server" sub={dead ? 'down!' : overloaded ? 'overloaded 🔥' : 'logic + rules'} color={overloaded ? C.amber : C.violet}
          show={!grown} hot={overloaded || (s === 1 && p > 0.3 && p < 0.7) || (s === 3 && p > 0.4)} dead={dead} />

        {/* scaled out */}
        <Box x={470} y={SY} w={140} h={80} icon="🚦" label="Balancer" sub="one address" color={C.blue} show={grown} />
        {[-1, 0, 1].map((k) => (
          <g key={k}>
            <Wire pts={curve([540, SY], [580, SY + k * 130 * g], [610, SY + k * 130 * g])} color={C.violet} show={grown && g > 0.9} on={grown} />
            <Box x={lerp(SX, 690, g)} y={SY + k * 130 * g} w={150} h={70} icon="🖥️" label={`Server ${k + 2}`} sub="identical" color={C.violet} show={grown} />
            <Wire pts={curve([768, SY + k * 130 * g], [790, SY + k * 130 * g], [815, SY + k * 16])} color={C.green} show={grown && g > 0.9} arrow={false} />
          </g>
        ))}

        <Box x={grown ? 890 : 865} y={SY} w={150} h={110} db icon="🗄️" label="Database" sub="the truth" color={C.green} hot={(s === 1 && p > 0.5 && p < 0.65) || (grown && p > 0.8)} dim={dead} />

        {/* load gauge */}
        <g style={{ opacity: s === 4 && !dead ? 1 : 0, transition: 'opacity .4s' }}>
          <rect x={SX - 70} y={182} width={140} height={10} rx={5} fill="rgba(255,255,255,.1)" />
          <rect x={SX - 70} y={182} width={140 * load} height={10} rx={5} fill={load > 0.75 ? C.red : load > 0.5 ? C.amber : C.green} />
          <Note x={SX} y={173} size={11.5} bold>LOAD {Math.round(load * 100)}%</Note>
        </g>

        {s === 0 && (
          <>
            <Pill x={95} y={530} text="CLIENTS" color={C.cyan} show={p > 0.15} size={13} />
            <Pill x={SX} y={530} text="SERVER" color={C.violet} show={p > 0.4} size={13} />
            <Pill x={865} y={530} text="DATA" color={C.green} show={p > 0.65} size={13} />
          </>
        )}
        {s === 1 && (
          <>
            <Packet pts={wire(90)} p={p} from={0.05} to={0.35} color={C.cyan} label="GET /balance" />
            <Packet pts={[[SX + 85, SY], [785, SY]]} p={p} from={0.4} to={0.52} color={C.green} />
            <Packet pts={[[785, SY], [SX + 85, SY]]} p={p} from={0.55} to={0.67} color={C.green} label="120" />
            <Packet pts={rev(wire(90))} p={p} from={0.68} to={0.9} color={C.green} label="200 OK $120" />
            <Pill x={SX} y={190} text="🔐 who is asking? ✓" color={C.violet} show={p > 0.34} />
          </>
        )}
        {s === 2 && CLIENTS.map((c, i) => (
          <g key={c.label}>
            <Packet pts={wire(c.y)} p={p} from={0.05 + i * 0.07} to={0.4 + i * 0.07} color={C.cyan} />
            <Packet pts={rev(wire(c.y))} p={p} from={0.55 + i * 0.05} to={0.85 + i * 0.05} color={C.green} />
          </g>
        ))}
        {s === 3 && (
          <>
            <Packet pts={wire(340)} p={p} from={0.08} to={0.42} color={C.amber} label="set balance = 1,000,000" />
            <Cross x={SX - 105} y={SY} show={p > 0.42} />
            <Packet pts={rev(wire(340))} p={p} from={0.56} to={0.86} color={C.red} label="403 Forbidden" />
            <Pill x={SX} y={190} text="never trust the client" color={C.red} show={p > 0.45} size={14} />
          </>
        )}
        {s === 4 && CLIENTS.flatMap((c, i) => [0, 1, 2].map((k) => (
          <Packet key={`${i}-${k}`} pts={wire(c.y)} p={p} from={i * 0.03 + k * 0.13} to={i * 0.03 + k * 0.13 + 0.22} color={k === 2 ? C.red : C.cyan} r={5} />
        )))}
        <Pill x={SX} y={400} text="single point of failure" color={C.red} show={dead} size={15} />

        {grown && CLIENTS.map((c, i) => (
          <g key={c.label}>
            <Packet pts={wire(c.y, 470)} p={p} from={0.38 + i * 0.07} to={0.58 + i * 0.07} color={C.cyan} />
            <Packet pts={curve([540, SY], [580, SY + ((i % 3) - 1) * 130], [615, SY + ((i % 3) - 1) * 130])} p={p} from={0.6 + i * 0.07} to={0.74 + i * 0.07} color={C.violet} />
          </g>
        ))}
        <Pill x={690} y={505} text="one dies, others carry on ✓" color={C.green} show={grown && p > 0.7} size={13} />
      </g>
    );
  },
};
