import { C, Box, Wire, Packet, Pill, Note, Zone, curve, seg, ease, clamp } from '../engine.jsx';

const SLOTS = Array.from({ length: 12 }, (_, i) => ({ x: 370 + (i % 4) * 90, y: 150 + Math.floor(i / 4) * 80 }));
const SRC = [
  { icon: '🌐', label: 'HTTP request', y: 150, color: C.cyan },
  { icon: '🖼️', label: 'File upload', y: 270, color: C.pink },
  { icon: '⏰', label: 'Schedule', y: 390, color: C.amber },
];

export default {
  steps: [
    { title: 'Nothing running, nothing billed', text: 'You upload small functions. The cloud provider owns the servers, and with no traffic there are zero instances and no compute charge.' },
    { title: 'First event: cold start', text: 'A request arrives. The platform creates an instance, loads your code, then runs it. That first start-up adds noticeable delay.', dur: 7 },
    { title: 'Next event: warm start', text: 'The instance is kept around for a while, so the next request reuses it and starts almost immediately.' },
    { title: 'A spike? Instances multiply', text: 'A thousand people arrive at once. The platform starts more copies automatically, with no capacity planning on your side.', dur: 7 },
    { title: 'Anything can trigger code', text: 'An uploaded photo triggers a resize function; a timer triggers a nightly report. State lives in managed databases and storage.', dur: 8 },
    { title: 'Back to zero', text: 'Traffic stops and instances are reclaimed. You paid for the milliseconds your code ran, not for idle servers.', dur: 7 },
  ],

  draw({ s, p }) {
    let live;
    if (s === 0) live = 0;
    else if (s === 1) live = p > 0.2 ? 1 : 0;
    else if (s === 2) live = 1;
    else if (s === 3) live = 1 + Math.floor(ease(seg(p, 0.1, 0.65)) * 11 + 0.001);
    else if (s === 4) live = 2;
    else live = Math.ceil((1 - ease(seg(p, 0.1, 0.75))) * 12);

    const boot = s === 1 ? seg(p, 0.22, 0.65) : 1;
    // illustrative running bill, in thousandths of a cent
    const bill = s === 0 ? 0 : s === 1 ? (p > 0.65 ? 1 : 0) : s === 2 ? (p > 0.5 ? 2 : 1) : s === 3 ? 2 + Math.floor(seg(p, 0.15, 1) * 40) : s === 4 ? 42 + (p > 0.45 ? 3 : 0) + (p > 0.8 ? 3 : 0) : 48;

    return (
      <g>
        <Zone x={312} y={85} w={376} h={320} color={C.violet} label="CLOUD PROVIDER · function instances" on={live > 0} />

        {SRC.map((e, i) => {
          const on = (i === 0 && s >= 1 && s <= 3) || (s === 4 && i > 0);
          return (
            <g key={e.label}>
              <Wire pts={curve([180, e.y], [250, e.y], [308, 240])} color={e.color} on={on} />
              <Box x={95} y={e.y} w={164} h={64} icon={e.icon} label={e.label} sub="event source" color={e.color} hot={s === 4 && i > 0 && p < (i === 1 ? 0.3 : 0.62) && p > (i === 1 ? 0 : 0.4)} dim={s === 0} />
            </g>
          );
        })}

        <Wire pts={curve([692, 230], [750, 170], [800, 170])} color={C.green} on={s >= 1 && s <= 3} />
        <Wire pts={curve([692, 260], [750, 350], [800, 350])} color={C.blue} on={s === 4} />
        <Box x={890} y={170} w={170} h={90} db icon="🗄️" label="Managed DB" color={C.green} hot={(s === 1 && p > 0.9) || (s === 2 && p > 0.75)} />
        <Box x={890} y={350} w={170} h={90} db icon="🪣" label="Object storage" color={C.blue} hot={s === 4 && p > 0.45} />

        {/* empty slots */}
        {SLOTS.map((q, i) => <rect key={i} x={q.x - 37} y={q.y - 30} width={74} height={60} rx={12} fill="none" stroke="rgba(255,255,255,.1)" strokeDasharray="4 5" />)}

        {SLOTS.map((q, i) => {
          const on = i < live;
          const resize = s === 4 && i === 0;
          const report = s === 4 && i === 1;
          const color = resize ? C.pink : report ? C.amber : s === 1 && boot < 1 ? C.grey : C.violet;
          return (
            <g key={i} className="ax-t" style={{ transform: `translate(${q.x}px, ${q.y}px) scale(${on ? 1 : 0})`, opacity: on ? 1 : 0 }}>
              <rect x={-37} y={-30} width={74} height={60} rx={12} fill="#171c33" stroke={color} strokeWidth="2" style={{ filter: `drop-shadow(0 0 9px ${color}aa)` }} />
              <text y={3} textAnchor="middle" fontSize="23" fontWeight="800" fill={color}>λ</text>
              <text y={22} textAnchor="middle" fontSize="9.5" fill="#cdd3e1">{resize ? 'resize()' : report ? 'report()' : s === 1 && boot < 1 ? 'booting…' : 'order()'}</text>
            </g>
          );
        })}

        {s === 0 && (
          <text x={500} y={250} textAnchor="middle" fontSize="44" className="ax-blink">💤</text>
        )}

        {/* cold start progress */}
        {s === 1 && p > 0.2 && (
          <g>
            <rect x={320} y={190} width={360} height={10} rx={5} fill="rgba(255,255,255,.1)" />
            <rect x={320} y={190} width={360 * boot} height={10} rx={5} fill={boot < 1 ? C.amber : C.green} />
            <Note x={500} y={222} size={13} color={boot < 1 ? C.amber : C.green} bold>
              {boot < 0.35 ? '① start container' : boot < 0.7 ? '② load your code' : boot < 1 ? '③ initialise' : '✓ running'}
            </Note>
          </g>
        )}

        {s === 1 && (
          <>
            <Packet pts={[[180, 150], [250, 160], [370, 150]]} p={p} from={0.02} to={0.2} color={C.cyan} label="request" />
            <Packet pts={[[410, 150], [800, 170]]} p={p} from={0.72} to={0.9} color={C.green} />
            <Pill x={500} y={265} text="slow first reply: hundreds of ms+" color={C.amber} show={p > 0.65} />
          </>
        )}
        {s === 2 && (
          <>
            <Packet pts={[[180, 150], [370, 150]]} p={p} from={0.15} to={0.4} color={C.cyan} label="request" />
            <Packet pts={[[410, 150], [800, 170]]} p={p} from={0.48} to={0.72} color={C.green} />
            <Pill x={500} y={240} text="⚡ warm: no start-up wait" color={C.green} show={p > 0.45} size={14} />
          </>
        )}
        {s === 3 && SLOTS.map((q, i) => (
          <Packet key={i} pts={[[180, 150], [260, 200], [q.x, q.y]]} p={p} from={0.05 + i * 0.05} to={0.22 + i * 0.05} color={C.cyan} r={5} />
        ))}
        {s === 4 && (
          <>
            <Packet pts={[[180, 270], [370, 150]]} p={p} from={0.05} to={0.3} color={C.pink} label="photo.jpg" />
            <Packet pts={[[370, 180], [800, 350]]} p={p} from={0.34} to={0.55} color={C.pink} label="thumbnail" />
            <Packet pts={[[180, 390], [460, 150]]} p={p} from={0.45} to={0.68} color={C.amber} label="02:00" />
            <Packet pts={[[460, 180], [800, 350]]} p={p} from={0.72} to={0.92} color={C.amber} label="report.pdf" />
          </>
        )}

        {/* meters */}
        <g>
          <rect x={200} y={438} width={600} height={96} rx={16} fill="rgba(255,255,255,.03)" stroke="rgba(255,255,255,.1)" />
          <Note x={320} y={466} size={11.5} bold>INSTANCES RUNNING</Note>
          <text x={320} y={510} textAnchor="middle" fontSize="34" fontWeight="800" fill={live ? C.violet : C.grey}>{live}</text>
          <Note x={525} y={466} size={11.5} bold>LOAD</Note>
          {Array.from({ length: 12 }, (_, i) => (
            <rect key={i} x={447 + i * 13} y={515 - (8 + i * 2.5)} width={9} height={8 + i * 2.5} rx={2} fill={i < clamp(live, 0, 12) ? C.violet : 'rgba(255,255,255,.1)'} />
          ))}
          <Note x={700} y={466} size={11.5} bold>BILL (illustrative)</Note>
          <text x={700} y={508} textAnchor="middle" fontSize="28" fontWeight="800" fill={bill ? C.green : C.grey}>${(bill / 100000).toFixed(5)}</text>
        </g>
        <Pill x={500} y={265} text="idle = $0 compute ✓" color={C.green} show={s === 5 && p > 0.75} size={15} />
      </g>
    );
  },
};
