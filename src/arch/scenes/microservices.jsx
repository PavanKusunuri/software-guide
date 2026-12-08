import { C, Box, Wire, Packet, Pill, Note, Cross, Zone } from '../engine.jsx';

const SV = [
  { id: 'users', icon: '👤', label: 'Users', color: C.cyan, x: 450 },
  { id: 'catalog', icon: '🛍️', label: 'Catalog', color: C.violet, x: 615 },
  { id: 'orders', icon: '🧾', label: 'Orders', color: C.amber, x: 780 },
  { id: 'pay', icon: '💳', label: 'Payments', color: C.green, x: 920 },
];
const SY = 255;
const GW = [235, 100];
const toSvc = (x) => [[GW[0] + 70, GW[1]], [x, GW[1]], [x, SY - 36]];
const toDb = (x) => [[x, SY + 34], [x, 422]];

export default {
  steps: [
    { title: 'Many small services', text: 'Each service owns one business capability and its own database. They talk only over the network, through published APIs.' },
    { title: 'One front door', text: 'The client calls an API gateway, which routes each request to the service that owns it. Here “checkout” goes to Orders, which asks Payments.', dur: 8 },
    { title: 'Scale only what is hot', text: 'A sale hits and browsing explodes. Add copies of Catalog alone; you do not pay to scale Users or Payments with it.', dur: 7 },
    { title: 'A failure stays contained', text: 'Payments crashes. Browsing and sign-in keep working. Orders can hold the order and charge later instead of taking the whole site down.', dur: 7 },
    { title: 'Teams deploy independently', text: 'The Users team ships version 2 on a Tuesday afternoon. Nobody else rebuilds, retests or redeploys anything.' },
    { title: 'The price: a distributed system', text: 'One click became a chain of network calls. Latency adds up, calls can fail halfway, and you now need tracing, retries and data consistency plans.', dur: 7 },
  ],

  draw({ s, p }) {
    const dead = s === 3 && p > 0.12;
    const hot = {
      users: (s === 3 && p > 0.7) || (s === 4 && p > 0.1),
      catalog: (s === 2 && p > 0.15) || (s === 3 && p > 0.45) || (s === 5 && p > 0.7),
      orders: (s === 1 && p > 0.35 && p < 0.7) || (s === 5 && p > 0.25 && p < 0.55),
      pay: (s === 1 && p > 0.72) || (s === 5 && p > 0.45 && p < 0.72),
    };
    const hop = s === 5 ? [p > 0.2, p > 0.38, p > 0.56, p > 0.74].filter(Boolean).length : 0;

    return (
      <g>
        <Zone x={370} y={190} w={620} h={330} color={C.grey} />
        <Note x={680} y={510} size={11.5} bold>EACH SERVICE = OWN CODE · OWN DATA · OWN TEAM</Note>

        {SV.map((v) => (
          <g key={v.id}>
            <Wire pts={toSvc(v.x)} color={v.color} on={s === 0 || hot[v.id]} />
            <Wire pts={toDb(v.x)} color={v.color} on={hot[v.id] && !(dead && v.id === 'pay')} />
          </g>
        ))}
        <Wire pts={[[95, 100], [GW[0] - 72, 100]]} color={C.blue} on={s > 0} />

        <Box x={60} y={100} w={80} h={62} label="📱 App" sub="client" color={C.blue} />
        <Box x={GW[0]} y={GW[1]} w={140} h={70} icon="🚪" label="Gateway" sub="routes calls" color={C.blue} hot={s === 1 && p < 0.35} />

        {/* extra Catalog copies */}
        {[1, 2].map((k) => (
          <Box key={k} x={615} y={s === 2 ? SY + k * 68 : SY} w={124} h={62} icon="🛍️" label="Catalog" sub={`copy ${k + 1}`} color={C.violet}
            show={s === 2 && p > 0.12 + k * 0.18} hot={s === 2 && p > 0.5 + k * 0.1} />
        ))}

        {SV.map((v) => {
          const isDead = dead && v.id === 'pay';
          const ver = v.id === 'users' && s === 4 && p > 0.55 ? 'v2 ✨' : isDead ? 'down!' : 'v1';
          return (
            <g key={v.id}>
              <Box x={v.x} y={SY} w={124} h={68} icon={v.icon} label={v.label} sub={ver} color={v.color} hot={hot[v.id] && !isDead} dead={isDead} />
              <Box x={v.x} y={455} w={104} h={64} db label={`${v.label} DB`} color={v.color} dim={isDead} />
            </g>
          );
        })}

        {s === 0 && SV.map((v, i) => <Packet key={v.id} pts={toDb(v.x)} p={p} from={0.2 + i * 0.12} to={0.6 + i * 0.12} color={v.color} />)}

        {s === 1 && (
          <>
            <Packet pts={[[95, 100], [235, 100]]} p={p} from={0.02} to={0.18} color={C.blue} label="checkout" />
            <Packet pts={toSvc(780)} p={p} from={0.2} to={0.42} color={C.amber} label="create order" />
            <Packet pts={toDb(780)} p={p} from={0.45} to={0.62} color={C.amber} label="save" />
            <Packet pts={[[842, SY], [858, SY]]} p={p} from={0.55} to={0.72} color={C.green} label="charge $40" />
            <Packet pts={toDb(920)} p={p} from={0.76} to={0.92} color={C.green} />
          </>
        )}

        {s === 2 && Array.from({ length: 9 }, (_, i) => (
          <Packet key={i} pts={[[95, 100], [235, 100], [615, 100], [615, SY + (i % 3) * 68 - 31]]}
            p={p} from={0.08 + i * 0.08} to={0.34 + i * 0.08} color={C.violet} r={5} />
        ))}

        {s === 3 && (
          <>
            <Packet pts={toSvc(920)} p={p} from={0.16} to={0.38} color={C.red} label="charge" />
            <Cross x={920} y={200} show={p > 0.38 && p < 0.9} />
            <Packet pts={toSvc(615)} p={p} from={0.3} to={0.55} color={C.green} label="browse ✓" />
            <Packet pts={toSvc(450)} p={p} from={0.52} to={0.76} color={C.green} label="sign in ✓" />
            <Pill x={780} y={330} text="⏳ order saved, charge later" color={C.amber} show={p > 0.45} />
          </>
        )}

        {s === 4 && (
          <>
            <Packet pts={[[450, 30], [450, SY - 36]]} p={p} from={0.1} to={0.52} color={C.cyan} label="🚀 deploy v2" />
            {SV.slice(1).map((v) => <Pill key={v.id} x={v.x} y={328} text="untouched" color={C.grey} show={p > 0.6} />)}
          </>
        )}

        {s === 5 && (
          <>
            <Packet pts={[[95, 100], [235, 100]]} p={p} from={0.05} to={0.2} color={C.blue} />
            <Packet pts={toSvc(780)} p={p} from={0.2} to={0.38} color={C.amber} />
            <Packet pts={[[842, SY], [858, SY]]} p={p} from={0.4} to={0.56} color={C.green} />
            <Packet pts={[[920, SY - 36], [920, 150], [615, 150], [615, SY - 36]]} p={p} from={0.56} to={0.74} color={C.violet} />
            <Pill x={190} y={190} text={`network hops: ${hop}`} color={C.amber} size={15} show={hop > 0} />
            <Pill x={190} y={228} text={`latency: ~${hop * 25 + 5} ms`} color={C.red} size={15} show={hop > 0} />
            <Note x={190} y={258} show={hop > 0}>(illustrative numbers)</Note>
          </>
        )}
      </g>
    );
  },
};
