import { C, Box, Wire, Packet, Pill, Note, Cross, curve } from '../../arch/engine.jsx';

const CL = { x: 70, y: 290 };
const GW = { x: 225, y: 290 };
const SV = { users: { x: 450, y: 105 }, orders: { x: 450, y: 290 }, pay: { x: 450, y: 475 } };
const DBX = 625;
const BR = { x: 800, y: 290 };
const NT = { x: 890, y: 105 };

const A_GW = [[128, 290], [160, 290]];
const GW_ORD = curve([290, 290], [350, 290], [372, 290]);
const GW_USR = curve([270, 262], [320, 130], [372, 110]);
const ORD_USR = [[450, 258], [450, 140]];
const USR_ORD = [[470, 140], [470, 258]];
const ORD_BR = curve([528, 290], [650, 330], [738, 300]);
const BR_PAY = curve([745, 335], [650, 440], [528, 470]);
const BR_NT = curve([815, 245], [860, 190], [875, 142]);

const SERVICES = [
  { id: 'users', icon: '👤', label: 'Users', sub: 'Node · :3001', color: C.cyan },
  { id: 'orders', icon: '🛒', label: 'Orders', sub: 'Node · :3002', color: C.amber },
  { id: 'pay', icon: '💳', label: 'Payments', sub: 'Node · :3003', color: C.green },
];

export default {
  steps: [
    { title: 'One big app, one big risk', text: 'In a monolith, users, orders and payments live in a single Node process: one codebase, one deploy, one database. Simple to start. But one bug, one slow query or one hot feature can drag the whole thing down.', dur: 8 },
    { title: 'Split by business capability', text: 'Microservices split it into small Node apps (Express, Fastify, NestJS), each owning one capability and its own database. Each has its own repo, port, deploy pipeline and team, and talks to the others over the network.', dur: 8 },
    { title: 'The API gateway: one front door', text: 'Clients don’t know about ten services. They call one gateway, which authenticates, rate-limits and routes by path: /orders → Orders, /users → Users. The services behind it can change freely.', dur: 8 },
    { title: 'Synchronous call: ask and wait', text: 'Orders needs to know the customer, so it makes an HTTP (or gRPC) call to Users and waits for the answer. Simple, but it couples them: if Users is slow or down, Orders is too. Use timeouts and retries.', dur: 8 },
    { title: 'Asynchronous events: announce', text: 'For “after the order is created” work, Orders publishes an order.created event to a broker (RabbitMQ, Kafka, SQS). Payments and Notifications subscribe on their own time. The client gets its answer right away.', dur: 9 },
    { title: 'Failures stay contained', text: 'Payments crashes. Orders keeps accepting orders and the events wait safely in the broker. When Payments returns, it catches up. Circuit breakers stop callers from hammering a service that is down.', dur: 9 },
    { title: 'Scale only what is hot', text: 'Black Friday: Orders is slammed, Users is calm. Run 3 copies of Orders behind a load balancer and leave the others alone. In a monolith you’d have to scale everything together.', dur: 8 },
  ],

  draw({ s, p }) {
    const mono = s === 0;
    const split = s >= 1;
    const dead = s === 5 && p > 0.12 && p < 0.78;
    const queued = s === 4 ? Math.floor(p * 3) : s === 5 ? (p < 0.12 ? 0 : p < 0.78 ? 1 + Math.floor((p - 0.12) * 5) : Math.max(0, 4 - Math.floor((p - 0.78) * 20))) : 0;
    const replicas = s === 6;
    const bro = s >= 4;

    return (
      <g>
        {/* monolith */}
        <g className="ax-t" style={{ opacity: mono ? 1 : 0, transform: `scale(${mono ? 1 : 0.8})`, transformOrigin: '500px 290px', pointerEvents: 'none' }}>
          <rect x="300" y="130" width="400" height="320" rx="22" fill="#0f1324" stroke={C.red} strokeWidth="2" style={{ filter: `drop-shadow(0 0 18px ${C.red}55)` }} />
          <text x="500" y="168" textAnchor="middle" fontSize="16" fontWeight="800" fill="#f4f6fb">🏢 one Node.js process</text>
          {['👤 users module', '🛒 orders module', '💳 payments module'].map((t, i) => (
            <g key={t}>
              <rect x="340" y={192 + i * 62} width="320" height="46" rx="10" fill="rgba(255,255,255,.06)" stroke="rgba(255,255,255,.2)" />
              <text x="360" y={221 + i * 62} fontSize="14.5" fill="#e6e9f2">{t}</text>
            </g>
          ))}
          <text x="500" y="428" textAnchor="middle" fontSize="12" fill="#9aa4b8">one database · one deploy · one crash domain</text>
          <ellipse cx="500" cy="482" rx="60" ry="14" fill="#0f1324" stroke={C.amber} />
          <text x="500" y="487" textAnchor="middle" fontSize="11.5" fill={C.amber}>single DB</text>
        </g>
        <g className="ax-t" style={{ opacity: mono ? 1 : 0, transform: mono ? 'none' : 'translateX(-30px)' }}>
          <Wire pts={[[130, 290], [298, 290]]} color={C.grey} show={mono} />
        </g>

        {/* wires */}
        <Wire pts={A_GW} color={C.pink} on={s === 2} show={split && s !== 0} />
        <Wire pts={GW_ORD} color={C.amber} on={s === 2 || s === 4 || s === 6} show={split} />
        <Wire pts={GW_USR} color={C.cyan} on={false} show={split} dashed />
        <Wire pts={ORD_USR} color={C.cyan} on={s === 3} show={s >= 3 && s < 5} />
        <Wire pts={USR_ORD} color={C.cyan} on={s === 3 && p > 0.5} show={s >= 3 && s < 5} />
        <Wire pts={ORD_BR} color={C.violet} on={s === 4 || s === 5} show={bro} />
        <Wire pts={BR_PAY} color={C.green} on={s === 4 && p > 0.4} show={bro} />
        <Wire pts={BR_NT} color={C.pink} on={s === 4 && p > 0.4} show={bro} />

        {/* services + their own databases */}
        {replicas && [2, 1].map((k) => <Box key={k} x={SV.orders.x + k * 14} y={SV.orders.y + k * 14} w={160} h={74} label=" " color={C.amber} dim />)}
        {SERVICES.map((v) => {
          const pos = SV[v.id];
          const isDead = v.id === 'pay' && dead;
          const hot = (v.id === 'orders' && (s === 2 && p > 0.5 || s === 3 && p < 0.25 || s === 4 && p < 0.3 || replicas)) || (v.id === 'users' && s === 3 && p > 0.3 && p < 0.6) || (v.id === 'pay' && s === 4 && p > 0.7) || (v.id === 'pay' && s === 5 && p > 0.8);
          return (
            <g key={v.id}>
              <Box x={pos.x} y={pos.y} w={160} h={74} icon={v.icon} label={v.label} sub={isDead ? 'down 💥' : replicas && v.id === 'orders' ? '× 3 copies' : v.sub} color={v.color} show={split} dead={isDead} hot={hot} />
              <Box x={DBX} y={pos.y} w={96} h={72} db label="DB" sub="own data" color={v.color} show={split} dim={isDead} />
              <Wire pts={[[pos.x + 82, pos.y], [DBX - 50, pos.y]]} color={v.color} show={split} arrow={false} on={false} />
            </g>
          );
        })}
        <Box x={GW.x} y={GW.y} w={116} h={76} icon="🚪" label="Gateway" sub="auth · route" color={C.violet} show={split} hot={s === 2 && p > 0.2 && p < 0.55} />
        <Box x={CL.x} y={CL.y} w={110} h={70} label="📱 Client" sub={s === 4 && p > 0.3 ? '201 Accepted' : 'app / web'} color={C.pink} hot={(s === 4 && p > 0.3 && p < 0.5)} show={split || mono} />
        <Box x={BR.x} y={BR.y} w={124} h={110} icon="📨" label="Broker" sub={queued ? `${queued} event${queued > 1 ? 's' : ''} waiting` : 'Kafka / RabbitMQ'} color={C.violet} show={bro} hot={(s === 4 && p > 0.3 && p < 0.5) || (s === 5 && p > 0.78)} />
        <Box x={NT.x} y={NT.y} w={130} h={74} icon="✉️" label="Notify" sub="emails & push" color={C.pink} show={bro} hot={s === 4 && p > 0.75} />

        {/* packets */}
        {s === 2 && (
          <>
            <Packet pts={A_GW} p={p} from={0.05} to={0.25} color={C.pink} label="POST /orders" />
            <Packet pts={GW_ORD} p={p} from={0.5} to={0.8} color={C.amber} label="→ Orders" />
          </>
        )}
        {s === 3 && (
          <>
            <Packet pts={ORD_USR} p={p} from={0.08} to={0.4} color={C.cyan} label="GET /users/7" />
            <Packet pts={USR_ORD} p={p} from={0.55} to={0.88} color={C.cyan} label="user ✓" />
          </>
        )}
        {s === 4 && (
          <>
            <Packet pts={ORD_BR} p={p} from={0.1} to={0.42} color={C.violet} label="order.created" />
            <Packet pts={BR_PAY} p={p} from={0.5} to={0.8} color={C.green} label="order.created" />
            <Packet pts={BR_NT} p={p} from={0.5} to={0.8} color={C.pink} label="order.created" />
          </>
        )}
        {s === 5 && (
          <>
            <Packet pts={ORD_BR} p={p} from={0.2} to={0.45} color={C.violet} label="order.created" />
            <Packet pts={BR_PAY} p={p} from={0.82} to={0.97} color={C.green} />
          </>
        )}
        {s === 6 && [0, 1, 2].map((i) => <Packet key={i} pts={GW_ORD} p={p} from={0.1 + i * 0.22} to={0.34 + i * 0.22} color={C.amber} />)}

        <Cross x={SV.pay.x + 90} y={SV.pay.y - 50} show={dead} />
        <Pill x={500} y={55} text="one crash takes down everything" color={C.red} show={mono && p > 0.3} />
        <Pill x={450} y={205} text="own repo · own deploy · own DB" color={C.cyan} show={s === 1 && p > 0.5} />
        <Pill x={225} y={190} text="JWT check · rate limit" color={C.violet} show={s === 2 && p > 0.25} />
        <Pill x={450} y={382} text="⏱ if Users is slow, Orders is slow" color={C.amber} show={s === 3 && p > 0.7} />
        <Pill x={800} y={430} text="fire and forget · decoupled" color={C.violet} show={s === 4 && p > 0.55} />
        <Pill x={225} y={380} text="client doesn’t wait for payment" color={C.pink} show={s === 4 && p > 0.3} />
        <Pill x={300} y={400} text="circuit breaker: stop calling it" color={C.red} show={s === 5 && p > 0.3 && p < 0.7} />
        <Pill x={300} y={400} text="Orders kept working the whole time ✓" color={C.green} show={s === 5 && p > 0.5 && p < 0.75} />
        <Pill x={620} y={500} text="Payments is back and drains the backlog" color={C.green} show={s === 5 && p > 0.8} />
        <Pill x={450} y={382} text="load balancer → 3 copies" color={C.amber} show={replicas && p > 0.3} />
        <Pill x={450} y={55} text="Users × 1 · Payments × 1: no need to scale" color={C.grey} show={replicas && p > 0.5} />
        <Note x={450} y={540} size={12.5} color="#6f7b92" show={s === 1 && p > 0.7}>each service = its own small Express/Fastify app in a container</Note>
      </g>
    );
  },
};
