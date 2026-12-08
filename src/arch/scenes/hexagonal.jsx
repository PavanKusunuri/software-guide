import { C, Box, Wire, Packet, Pill, Note, seg, ease, lerp } from '../engine.jsx';

const CX = 500;
const CY = 285;
const hex = (r) => Array.from({ length: 6 }, (_, i) => {
  const a = (Math.PI / 3) * i;
  return `${CX + r * Math.cos(a)},${CY + r * Math.sin(a)}`;
}).join(' ');

const PORTS = {
  api: { x: 365, y: 215, name: 'OrderAPI', color: C.cyan },
  notify: { x: 635, y: 355, name: 'Notifier', color: C.pink },
  repo: { x: 635, y: 215, name: 'OrderRepo', color: C.green },
  pay: { x: 660, y: 285, name: 'Payments', color: C.amber },
};

/** an adapter with a plug that reaches into its port */
function Plug({ x, y, port, color, on, show = true }) {
  const left = x < CX;
  return <Wire pts={[[x + (left ? 82 : -82), y], [PORTS[port].x + (left ? -12 : 12), PORTS[port].y]]} color={color} show={show} on={on} arrow={false} width={3} />;
}

export default {
  steps: [
    { title: 'A core with sockets', text: 'The domain logic sits inside the hexagon. It exposes “ports”: interfaces that describe what it offers and what it needs. No HTTP, no SQL inside.' },
    { title: 'Driving adapters call in', text: 'On the left, adapters turn the outside world into port calls. A REST controller converts an HTTP request into “placeOrder()”.' },
    { title: 'Driven adapters are called', text: 'On the right, the core asks for what it needs through ports. Adapters translate that into SQL, a Stripe call, or an email.', dur: 8 },
    { title: 'Same core, new entry points', text: 'Add a command-line tool or a message-queue consumer: each is just another adapter plugged into the same port.', dur: 7 },
    { title: 'Unplug and replace', text: 'Postgres is unplugged and an in-memory adapter is plugged in. The core cannot tell the difference, which makes testing easy.', dur: 7 },
    { title: 'Change vendors safely', text: 'Moving from Stripe to PayPal means writing one new adapter that satisfies the same port. Business rules stay as they were.', dur: 7 },
  ],

  draw({ s, p }) {
    const intro = s === 0 ? ease(seg(p, 0, 0.35)) : 1;
    const memT = s === 4 ? ease(seg(p, 0.2, 0.6)) : 0;
    const payT = s === 5 ? ease(seg(p, 0.2, 0.6)) : 0;
    const cli = s === 3 && p > 0.1;
    const queue = s === 3 && p > 0.45;

    return (
      <g>
        <Note x={130} y={40} size={13} color={C.cyan} bold>DRIVING SIDE · they call us</Note>
        <Note x={870} y={40} size={13} color={C.amber} bold>DRIVEN SIDE · we call them</Note>

        <g transform={`translate(${CX},${CY}) scale(${intro}) rotate(${(1 - intro) * -120}) translate(${-CX},${-CY})`}>
          <polygon points={hex(168)} fill="#10152a" stroke={C.violet} strokeWidth="2.5" style={{ filter: `drop-shadow(0 0 18px ${C.violet}66)` }} />
          <polygon points={hex(100)} fill={C.violet} opacity={(s === 1 && p > 0.65) || (s === 2 && p < 0.25) || (s === 3 && p > 0.7) ? 0.35 : 0.13} style={{ transition: 'opacity .3s' }} />
        </g>
        <Note x={CX} y={CY - 10} size={17} color="#fff" bold>DOMAIN CORE</Note>
        <Note x={CX} y={CY + 12} size={12.5} color="#cdd3e1">Order · pricing rules</Note>
        <Note x={CX} y={CY + 30} size={12.5} color="#cdd3e1">PlaceOrder use case</Note>

        {/* adapters: left */}
        <Plug x={130} y={cli || queue ? 150 : 215} port="api" color={C.cyan} on={s === 1} />
        <Plug x={130} y={285} port="api" color={C.cyan} show={cli} on={cli && p > 0.25} />
        <Plug x={130} y={420} port="api" color={C.cyan} show={queue} on={queue && p > 0.6} />
        <Box x={130} y={cli || queue ? 150 : 215} w={164} h={64} icon="🌐" label="REST adapter" sub="HTTP → call" color={C.cyan} hot={s === 1 && p < 0.45} />
        <Box x={cli ? 130 : -60} y={285} w={164} h={64} icon="⌨️" label="CLI adapter" sub="terminal → call" color={C.cyan} show={cli} hot={s === 3 && p > 0.15 && p < 0.45} />
        <Box x={queue ? 130 : -60} y={420} w={164} h={64} icon="📨" label="Queue adapter" sub="message → call" color={C.cyan} show={queue} hot={s === 3 && p > 0.5} />

        {/* adapters: right */}
        <Plug x={870} y={150} port="repo" color={C.green} on={s === 2 && p < 0.55} show={!(s === 4 && p > 0.2 && p < 0.58)} />
        <Plug x={870} y={285} port="pay" color={C.amber} on={s === 2 && p > 0.3} show={!(s === 5 && p > 0.2 && p < 0.58)} />
        <Plug x={870} y={420} port="notify" color={C.pink} on={s === 2 && p > 0.55} />

        <Box x={lerp(870, 1120, memT)} y={150} w={164} h={64} icon="🐘" label="Postgres adapter" color={C.green} show={memT < 0.95} hot={s === 2 && p > 0.3 && p < 0.55} />
        <Box x={lerp(1120, 870, memT)} y={150} w={164} h={64} icon="🧪" label="In-memory" sub="for tests" color={C.violet} show={memT > 0.05} hot={s === 4 && p > 0.62} />
        <Box x={lerp(870, 1120, payT)} y={285} w={164} h={64} icon="💳" label="Stripe adapter" color={C.amber} show={payT < 0.95} hot={s === 2 && p > 0.55 && p < 0.78} />
        <Box x={lerp(1120, 870, payT)} y={285} w={164} h={64} icon="🅿️" label="PayPal adapter" color={C.blue} show={payT > 0.05} hot={s === 5 && p > 0.62} />
        <Box x={870} y={420} w={164} h={64} icon="✉️" label="Email adapter" color={C.pink} hot={s === 2 && p > 0.8} />

        {/* ports */}
        {Object.entries(PORTS).map(([id, port], i) => (
          <g key={id} className="ax-t" style={{ transform: `translate(${port.x}px, ${port.y}px) scale(${s === 0 && p < 0.35 + i * 0.1 ? 0 : 1})` }}>
            <circle r="13" fill="#07080f" stroke={port.color} strokeWidth="3" />
            <circle r="5" fill={port.color} className="ax-blink" />
            <text x={id === 'api' ? 18 : -18} y={4} textAnchor={id === 'api' ? 'start' : 'end'} fontSize="11.5" fontWeight="700" fill={port.color}>{port.name}</text>
          </g>
        ))}

        <Pill x={500} y={500} text="⬤ port = an interface the core owns" color={C.violet} show={s === 0 && p > 0.6} size={13} />

        {s === 1 && (
          <>
            <Packet pts={[[10, 215], [60, 215]]} p={p} from={0.02} to={0.2} color={C.blue} label="POST" />
            <Packet pts={[[212, 215], [365, 215], [440, 260]]} p={p} from={0.3} to={0.7} color={C.cyan} label="placeOrder()" />
          </>
        )}
        {s === 2 && (
          <>
            <Packet pts={[[560, 260], [635, 215], [788, 150]]} p={p} from={0.08} to={0.35} color={C.green} label="save()" />
            <Packet pts={[[580, 285], [660, 285], [788, 285]]} p={p} from={0.36} to={0.6} color={C.amber} label="charge()" />
            <Packet pts={[[560, 310], [635, 355], [788, 420]]} p={p} from={0.62} to={0.84} color={C.pink} label="send()" />
          </>
        )}
        {s === 3 && (
          <>
            <Packet pts={[[212, 285], [365, 215], [440, 260]]} p={p} from={0.2} to={0.45} color={C.cyan} label="placeOrder()" />
            <Packet pts={[[212, 420], [365, 215], [440, 260]]} p={p} from={0.58} to={0.82} color={C.cyan} label="placeOrder()" />
          </>
        )}
        {s === 4 && <Packet pts={[[560, 260], [635, 215], [788, 150]]} p={p} from={0.62} to={0.85} color={C.violet} label="save()" />}
        {s === 5 && <Packet pts={[[580, 285], [660, 285], [788, 285]]} p={p} from={0.62} to={0.85} color={C.blue} label="charge()" />}

        <Pill x={500} y={500} text="core code changed: 0 lines" color={C.green} show={(s === 4 || s === 5) && p > 0.65} size={14} />
      </g>
    );
  },
};
