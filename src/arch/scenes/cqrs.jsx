import { C, Box, Wire, Packet, Pill, Note, Zone, curve } from '../engine.jsx';

const CMD = curve([140, 255], [180, 140], [240, 140]);
const TO_MODEL = [[396, 140], [452, 140]];
const TO_WDB = [[608, 140], [708, 140]];
const PROJ = [[790, 188], [790, 285], [585, 285]];
const TO_RDB = [[500, 320], [500, 365], [660, 420], [700, 420]];
const QUERY = curve([140, 305], [180, 420], [240, 420]);
const READ = [[396, 420], [700, 420]];
const BACK = curve([240, 445], [100, 470], [90, 315]);

export default {
  steps: [
    { title: 'Two paths, two models', text: 'Commands change things; queries only read. CQRS gives each its own model, and often its own database.' },
    { title: 'A command takes the write path', text: '“PlaceOrder” is validated against business rules and stored in a write database designed for correctness.', dur: 7 },
    { title: 'Events update the read model', text: 'The write side publishes what happened. A projector turns it into ready-made views shaped exactly like the screens that need them.', dur: 7 },
    { title: 'A query is a cheap lookup', text: 'Reads go straight to the prepared view: no joins, no business logic, very fast.' },
    { title: 'The catch: eventual consistency', text: 'Query straight after writing and you may see the old value, because the projector has not caught up yet. The UI must expect this.', dur: 10 },
    { title: 'Scale and extend each side', text: 'Reads usually dwarf writes, so add read replicas, or a whole new view such as search, without touching the write model.', dur: 7 },
  ],

  draw({ s, p }) {
    // write side count and read side count
    const written = s < 1 ? 3 : s === 1 ? (p > 0.75 ? 4 : 3) : s === 4 ? (p > 0.2 ? 5 : 4) : s === 5 ? 5 : 4;
    const readable = s < 2 ? 3 : s === 2 ? (p > 0.78 ? 4 : 3) : s === 4 ? (p > 0.7 ? 5 : 4) : s === 5 ? 5 : 4;
    const stale = written !== readable;
    const more = s === 5;

    return (
      <g>
        <Zone x={222} y={62} w={750} h={160} color={C.orange} label="WRITE SIDE · commands" on={s === 1 || (s === 4 && p < 0.25)} />
        <Zone x={222} y={345} w={750} h={195} color={C.cyan} label="READ SIDE · queries" on={s === 3 || s === 5} />

        <Wire pts={CMD} color={C.orange} on={s === 1} />
        <Wire pts={TO_MODEL} color={C.orange} on={s === 1} />
        <Wire pts={TO_WDB} color={C.orange} on={s === 1} />
        <Wire pts={PROJ} color={C.violet} on={s === 2 || s === 4} />
        <Wire pts={TO_RDB} color={C.violet} on={s === 2 || s === 4} />
        <Wire pts={QUERY} color={C.cyan} on={s === 3 || s === 4} />
        <Wire pts={READ} color={C.cyan} on={s === 3 || s === 4} />

        <Box x={90} y={280} w={120} h={66} label="🧑 Client" sub={s === 3 && p > 0.85 ? '“4 orders”' : s === 4 && p > 0.52 && p < 0.82 ? '“4 orders” 😕' : 'web / app'} color={C.blue} />
        <Box x={318} y={140} w={156} h={68} icon="✍️" label="Command API" sub="intent to change" color={C.orange} hot={s === 1 && p > 0.15 && p < 0.4} />
        <Box x={530} y={140} w={156} h={68} icon="🧠" label="Domain model" sub="enforces rules" color={C.orange} hot={s === 1 && p > 0.4 && p < 0.7} />
        <Box x={790} y={140} w={164} h={92} db icon="🗄️" label="Write DB" sub={`orders: ${written}`} color={C.orange} hot={(s === 1 && p > 0.72) || (s === 4 && p > 0.18 && p < 0.38)} />

        <Box x={500} y={285} w={170} h={64} icon="🔄" label="Projector" sub="builds views" color={C.violet} hot={(s === 2 && p > 0.35 && p < 0.62) || (s === 4 && p > 0.55 && p < 0.7) || (more && p > 0.45)} />

        <Box x={318} y={420} w={156} h={68} icon="🔍" label="Query API" sub="read only" color={C.cyan} hot={(s === 3 && p > 0.1 && p < 0.45) || (s === 4 && p > 0.25 && p < 0.45)} />

        {/* replicas */}
        {[2, 1].map((k) => (
          <Box key={k} x={more && p > 0.12 + k * 0.08 ? 790 - k * 12 : 790} y={more && p > 0.12 + k * 0.08 ? 420 - k * 14 : 420} w={164} h={92} db label="" color={C.cyan} show={more && p > 0.12 + k * 0.08} />
        ))}
        <Box x={790} y={420} w={164} h={92} db icon="📋" label="Read DB" sub={`view: ${readable} orders`} color={C.cyan} hot={(s === 2 && p > 0.76) || (s === 3 && p > 0.45 && p < 0.7) || (s === 4 && p > 0.7)} />

        <Box x={more && p > 0.4 ? 560 : 500} y={more && p > 0.4 ? 500 : 285} w={164} h={56} icon="🔎" label="Search view" color={C.green} show={more && p > 0.4} hot={more && p > 0.75} />

        {s === 0 && (
          <>
            <Packet pts={[...CMD, ...TO_WDB]} p={p} from={0.1} to={0.7} color={C.orange} label="change" />
            <Packet pts={[...QUERY, ...READ]} p={p} from={0.3} to={0.9} color={C.cyan} label="ask" />
          </>
        )}
        {s === 1 && (
          <>
            <Packet pts={CMD} p={p} from={0.02} to={0.22} color={C.orange} label="PlaceOrder" />
            <Packet pts={TO_MODEL} p={p} from={0.28} to={0.45} color={C.orange} />
            <Packet pts={TO_WDB} p={p} from={0.55} to={0.75} color={C.orange} label="save" />
            <Pill x={530} y={200} text="stock available ✓" color={C.green} show={p > 0.48} />
          </>
        )}
        {s === 2 && (
          <>
            <Packet pts={PROJ} p={p} from={0.05} to={0.4} color={C.violet} label="OrderPlaced" />
            <Packet pts={TO_RDB} p={p} from={0.52} to={0.76} color={C.violet} label="update view" />
          </>
        )}
        {s === 3 && (
          <>
            <Packet pts={QUERY} p={p} from={0.02} to={0.25} color={C.cyan} label="my orders?" />
            <Packet pts={READ} p={p} from={0.28} to={0.5} color={C.cyan} />
            <Packet pts={[...READ].reverse()} p={p} from={0.55} to={0.7} color={C.green} label="4 orders" />
            <Packet pts={BACK} p={p} from={0.7} to={0.86} color={C.green} label="4 orders" />
            <Pill x={560} y={470} text="one lookup · ~2 ms" color={C.green} show={p > 0.5} />
          </>
        )}
        {s === 4 && (
          <>
            <Packet pts={[...CMD, ...TO_WDB]} p={p} from={0.02} to={0.2} color={C.orange} label="order #5" />
            <Packet pts={PROJ} p={p} from={0.22} to={0.62} color={C.violet} label="event (in flight…)" />
            <Packet pts={QUERY} p={p} from={0.22} to={0.34} color={C.cyan} label="how many?" />
            <Packet pts={READ} p={p} from={0.34} to={0.42} color={C.cyan} />
            <Packet pts={BACK} p={p} from={0.44} to={0.54} color={C.amber} label="4 (stale!)" />
            <Packet pts={TO_RDB} p={p} from={0.62} to={0.72} color={C.violet} />
          </>
        )}
        <Pill x={790} y={315} text={stale ? `write ${written} ≠ read ${readable}` : 'in sync ✓'} color={stale ? C.red : C.green} show={s === 4} size={14} />

        {more && [0, 1, 2, 3, 4, 5].map((k) => <Packet key={k} pts={[[396, 420], [700 - (k % 3) * 12, 420 - (k % 3) * 14]]} p={p} from={0.3 + k * 0.09} to={0.46 + k * 0.09} color={C.cyan} r={5} />)}
        <Pill x={790} y={505} text="×3 read replicas" color={C.cyan} show={more && p > 0.3} />
        <Note x={880} y={285} size={13} color={C.violet} bold show={s === 2}>asynchronous</Note>
      </g>
    );
  },
};
