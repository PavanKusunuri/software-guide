import { C, Box, Wire, Packet, Pill, Note, curve, seg } from '../../arch/engine.jsx';

const EM = { x: 480, y: 280 };
const LIS = [
  { id: 'email', icon: '✉️', label: 'sendEmail', sub: 'on(\'order\')', color: C.cyan, y: 95 },
  { id: 'stock', icon: '📦', label: 'reserveStock', sub: 'on(\'order\')', color: C.amber, y: 225 },
  { id: 'stats', icon: '📊', label: 'trackStats', sub: 'once(\'order\')', color: C.violet, y: 355 },
  { id: 'err', icon: '🛟', label: 'handleError', sub: 'on(\'error\')', color: C.red, y: 485 },
];
const LX = 850;
const toL = (y) => curve([585, 280], [700, y], [LX - 80, y]);
const fromL = (y) => curve([LX - 80, y], [700, y + 18], [585, 292]);
const EMIT = curve([200, 280], [330, 280], [378, 280]);

const RING = [
  { id: 'http', icon: '🌐', label: 'http.Server', sub: "'request'", color: C.cyan, x: 480, y: 70 },
  { id: 'stream', icon: '📄', label: 'fs.ReadStream', sub: "'data' · 'end'", color: C.green, x: 800, y: 195 },
  { id: 'proc', icon: '⚙️', label: 'process', sub: "'exit' · 'SIGINT'", color: C.amber, x: 800, y: 395 },
  { id: 'sock', icon: '🔌', label: 'net.Socket', sub: "'data' · 'close'", color: C.pink, x: 160, y: 395 },
  { id: 'child', icon: '👶', label: 'child_process', sub: "'exit' · 'message'", color: C.violet, x: 160, y: 195 },
];

export default {
  steps: [
    { title: 'The observer idea', text: 'An EventEmitter is a tiny announcement board. It keeps a map: event name → list of functions. Code that cares about an event adds a function. Code that makes the event simply shouts.' },
    { title: 'on() = “tell me when it happens”', text: 'Each .on(\'order\', fn) adds fn to the list stored under “order”. Nothing runs yet. The listeners are just remembered, in the order they were added.', dur: 7 },
    { title: 'emit() = announce it', text: 'When an order is placed, checkout calls emitter.emit(\'order\', data). It doesn’t know who is listening, or even whether anyone is. That is the point: loose coupling.' },
    { title: 'Listeners run now, one by one', text: 'Surprise: emit() is synchronous. It calls listener 1, waits for it to finish, then 2, then 3, in registration order, and only then returns. A slow listener delays the code that emitted.', dur: 8 },
    { title: 'once() runs one time only', text: 'A listener added with once() is removed right after its first call. On the second emit, only the permanent listeners run. Use off() / removeListener() to remove the others yourself.', dur: 8 },
    { title: 'The special “error” event', text: 'If something emits \'error\' and nobody listens, Node throws and the process crashes. Always add .on(\'error\', …) to emitters that can fail, like streams and sockets.', dur: 8 },
    { title: 'Node is built on this', text: 'Servers, streams, sockets, child processes and process itself are all EventEmitters. Once you know .on() and .emit(), the whole Node API reads the same way.', dur: 8 },
  ],

  draw({ s, p }) {
    const ring = s === 6;
    const count = s === 0 ? 0 : s === 1 ? Math.floor(seg(p, 0.1, 0.8) * 3 + 0.001) : 3;
    const emitter = (
      <Box x={EM.x} y={EM.y} w={210} h={104} icon="📣" label="EventEmitter" sub={`listeners.order = [${'fn, '.repeat(Math.max(count - 1, 0))}${count ? 'fn' : ''}]`} color={C.green}
        hot={(s === 2 && p > 0.4) || s === 3 || (s === 4 && p > 0.1)} dead={s === 5 && p > 0.3 && p < 0.55} />
    );
    if (ring) {
      return (
        <g>
          {RING.map((r, i) => {
            const pts = curve([EM.x, EM.y], [(EM.x + r.x) / 2 + (i % 2 ? 20 : -20), (EM.y + r.y) / 2], [r.x, r.y > EM.y ? r.y - 40 : r.y + 40]);
            return (
              <g key={r.id}>
                <Wire pts={pts} color={r.color} on arrow />
                <Packet pts={pts} p={(p * 2.2 + i * 0.19) % 1} from={0} to={0.8} color={r.color} />
              </g>
            );
          })}
          {RING.map((r) => <Box key={r.id} x={r.x} y={r.y} w={170} h={64} icon={r.icon} label={r.label} sub={r.sub} color={r.color} />)}
          <Box x={EM.x} y={EM.y} w={210} h={104} icon="📣" label="EventEmitter" sub="the shared base class" color={C.green} hot />
          <Note x={EM.x} y={EM.y + 90} size={13} color="#cdd3e1" bold>class Server extends EventEmitter {'{ }'}</Note>
        </g>
      );
    }

    const visible = (i) => (s === 0 ? false : s === 1 ? count > i : i < 3 ? true : s === 5 && p > 0.62);
    const statsGone = (s === 4 && p > 0.45);
    const crash = s === 5 && p < 0.55;

    return (
      <g>
        {/* subscriptions (listener → emitter) */}
        {LIS.map((l, i) => i < 3 && <Wire key={l.id} pts={fromL(l.y)} color={l.color} on={s === 1 && count === i + 1} show={visible(i) && s <= 2} dashed />)}
        {/* emits (emitter → listener) */}
        {LIS.map((l, i) => i < 3 && <Wire key={`o${l.id}`} pts={toL(l.y)} color={l.color} on={s === 3 || (s === 4 && i < 2 && p > 0.5)} show={visible(i) && s >= 3 && !(i === 2 && statsGone)} />)}
        <Wire pts={curve([585, 292], [700, 470], [LX - 80, 485])} color={C.red} on={s === 5 && p > 0.7} show={s === 5 && p > 0.62} />
        <Wire pts={EMIT} color={C.pink} on={s === 2 || (s === 3 && p < 0.15) || (s === 4 && p < 0.25) || (s === 5 && p < 0.3)} show={s >= 2} />

        <Box x={110} y={280} w={180} h={78} icon="🛒" label="checkout.js" sub={s === 3 && p > 0.12 && p < 0.88 ? 'waiting for emit()…' : 'emit(\'order\', data)'} color={C.pink}
          hot={(s === 2 && p < 0.4) || (s === 4 && p < 0.25) || (s === 5 && p < 0.3)} />
        {emitter}

        {LIS.map((l, i) => (
          <Box key={l.id} x={LX} y={l.y} w={170} h={70} icon={l.icon} label={l.label} sub={l.sub} color={l.color}
            show={visible(i)} dim={i === 2 && statsGone}
            hot={(s === 1 && count === i + 1 && p % 0.23 < 0.1) || (s === 3 && p > 0.15 + i * 0.22 && p < 0.37 + i * 0.22) || (s === 4 && i < 2 && p > 0.62) || (s === 4 && i === 2 && p > 0.12 && p < 0.42) || (s === 5 && i === 3 && p > 0.75)} />
        ))}

        {/* packets */}
        {s === 1 && LIS.slice(0, 3).map((l, i) => <Packet key={l.id} pts={fromL(l.y)} p={p} from={0.1 + i * 0.23} to={0.3 + i * 0.23} color={l.color} label="subscribe" />)}
        {s === 2 && <Packet pts={EMIT} p={p} from={0.12} to={0.6} color={C.pink} label="emit" />}
        {s === 3 && (
          <>
            <Packet pts={EMIT} p={p} from={0.02} to={0.14} color={C.pink} />
            {LIS.slice(0, 3).map((l, i) => <Packet key={l.id} pts={toL(l.y)} p={p} from={0.15 + i * 0.22} to={0.32 + i * 0.22} color={l.color} label={`#${i + 1}`} />)}
          </>
        )}
        {s === 4 && (
          <>
            <Packet pts={EMIT} p={p} from={0.05} to={0.24} color={C.pink} label="emit #2" />
            {LIS.slice(0, 2).map((l, i) => <Packet key={l.id} pts={toL(l.y)} p={p} from={0.5 + i * 0.1} to={0.68 + i * 0.1} color={l.color} />)}
          </>
        )}
        {s === 5 && (
          <>
            <Packet pts={EMIT} p={p} from={0.05} to={0.28} color={C.red} label="emit('error')" />
            <Packet pts={curve([585, 292], [700, 470], [LX - 80, 485])} p={p} from={0.68} to={0.9} color={C.red} label="err" />
          </>
        )}

        {/* callouts */}
        <Pill x={EM.x} y={170} text="a map: event name → list of functions" color={C.green} show={s === 0 && p > 0.2} />
        <Pill x={LX} y={480} text="added in order: 1, 2, 3" color={C.cyan} show={s === 1 && p > 0.82} />
        <Pill x={110} y={200} text="doesn’t know who listens" color={C.pink} show={s === 2 && p > 0.65} />
        <Pill x={620} y={450} text="1 → 2 → 3, one after another (sync)" color={C.green} show={s === 3 && p > 0.45} />
        <Pill x={110} y={360} text="emit() returned ✓" color={C.green} show={s === 3 && p > 0.92} />
        <Pill x={LX} y={420} text="once → removed" color={C.violet} show={s === 4 && p > 0.45} />
        <Pill x={620} y={450} text="2nd emit: only 2 listeners left" color={C.green} show={s === 4 && p > 0.75} />
        <Pill x={480} y={176} text="💥 no 'error' listener → throws, process crashes" color={C.red} show={crash && p > 0.3} />
        <Pill x={480} y={176} text="with a listener the error is handled ✓" color={C.green} show={s === 5 && p > 0.8} />
        <Note x={480} y={520} size={13} color="#6f7b92" show={s === 0 && p > 0.4}>emitter.on(name, fn) · emitter.emit(name, …args) · emitter.once · emitter.off</Note>
      </g>
    );
  },
};
