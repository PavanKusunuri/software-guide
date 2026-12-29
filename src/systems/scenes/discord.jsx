import { C, Box, Wire, Packet, Pill, Note, Zone, curve } from '../../arch/engine.jsx';

const CL = [{ id: 'a', y: 100, n: 'Ben' }, { id: 'b', y: 230, n: 'Cy' }, { id: 'c', y: 360, n: 'Ana' }];
const rev = (a) => [...a].reverse();
const sock = (y) => [[160, y], [225, y]];
const toGuild = (y) => curve([360, y], [520, 230], [565, 230]);
const toRelay = (ry) => curve([565, 230], [545, ry], [525, ry]);
const relayOut = (ry, y) => curve([435, ry], [395, (ry + y) / 2], [360, y]);
const W_API = [[90, 389], [90, 470], [565, 470]];
const W_AG = curve([640, 441], [640, 360], [640, 262]);
const W_DS = [[715, 470], [735, 470]];
const W_DB = [[865, 470], [900, 470]];

export default {
  steps: [
    { title: 'A live connection per user', text: 'Each client opens a WebSocket to the gateway, which keeps a session for it. The server can now push events instantly: no polling.' },
    { title: 'One coordinator per community', text: 'All sessions belonging to one server (a “guild”) are tied to that guild’s process. It knows who is listening.', dur: 7 },
    { title: 'Send by API, receive by socket', text: 'Ana posts a message through the HTTP API. The guild process then fans a “message created” event out to every connected session.', dur: 9 },
    { title: 'Store behind data services', text: 'The message is also saved. Data services sit in front of the database and merge duplicate reads of the same hot data into one query.', dur: 8 },
    { title: 'Huge guilds get relays', text: 'When a guild has very many people online, one process fanning out to all of them is too much. Relays share that work.', dur: 8 },
    { title: 'Voice is a separate path', text: 'Real-time audio does not travel through this message path. It uses WebRTC, built for low-latency media.', dur: 6 },
  ],

  draw({ s, p }) {
    const relays = s === 4;
    const ry = [165, 295];
    return (
      <g>
        {CL.map((c) => <Wire key={c.id} pts={sock(c.y)} color={C.violet} dashed on={s === 0 || (s === 2 && p > 0.45)} show={s !== 5} />)}
        {CL.map((c, i) => (
          <Wire key={`g${c.id}`} pts={relays ? relayOut(ry[i === 2 ? 1 : i === 0 ? 0 : 1], c.y) : toGuild(c.y)} color={C.violet} on={s === 1 || (s === 2 && p > 0.3) || relays} show={s >= 1 && s !== 5} />
        ))}
        {relays && ry.map((y) => <Wire key={y} pts={toRelay(y)} color={C.amber} on />)}
        <Wire pts={W_API} color={C.cyan} on={s === 2 && p < 0.35} show={s >= 2 && s !== 5} />
        <Wire pts={W_AG} color={C.cyan} on={s === 2 && p > 0.2 && p < 0.4} show={s >= 2 && s !== 5} />
        <Wire pts={W_DS} color={C.green} on={s === 3} show={s >= 2 && s !== 5} />
        <Wire pts={W_DB} color={C.green} on={s === 3} show={s >= 2 && s !== 5} />

        <Zone x={200} y={36} w={200} h={414} color={C.violet} label="GATEWAY · sessions" on={s <= 2} show={s !== 5} />
        {CL.map((c) => (
          <Box key={c.id} x={90} y={c.y} w={130} h={58} icon="🧑‍💻" label={c.n} sub="WebSocket" color={C.blue} hot={(s === 0 && p > 0.2) || (s === 2 && p > 0.65 && c.id !== 'c')} show={s !== 5} />
        ))}
        {CL.map((c) => <Box key={`s${c.id}`} x={300} y={c.y} w={120} h={46} label="session" color={C.violet} hot={s === 0 && p > 0.4} show={s !== 5} />)}
        <Box x={640} y={230} w={150} h={64} icon="🏠" label="Guild process" sub="one per community" color={C.violet} hot={s === 1 || (s === 2 && p > 0.4 && p < 0.7)} show={s !== 5} />
        {relays && ry.map((y, i) => <Box key={y} x={480} y={y} w={90} h={44} icon="🔁" label="relay" color={C.amber} hot />)}
        <Box x={640} y={470} w={150} h={58} icon="🌐" label="HTTP API" sub="send message" color={C.cyan} show={s >= 2 && s !== 5} hot={s === 2 && p < 0.35} />
        <Box x={800} y={470} w={130} h={58} icon="🦀" label="Data service" sub="merges reads" color={C.green} show={s >= 2 && s !== 5} hot={s === 3} />
        <Box x={945} y={470} w={90} h={66} db label="ScyllaDB" sub="messages" color={C.green} show={s >= 2 && s !== 5} hot={s === 3 && p > 0.5} />

        {s === 0 && CL.map((c, i) => <Packet key={c.id} pts={sock(c.y)} p={p} from={0.1 + i * 0.1} to={0.35 + i * 0.1} color={C.violet} label="connect" />)}
        {s === 1 && CL.map((c, i) => <Packet key={c.id} pts={toGuild(c.y)} p={p} from={0.1 + i * 0.12} to={0.4 + i * 0.12} color={C.violet} label="join" />)}
        {s === 2 && (
          <>
            <Packet pts={W_API} p={p} from={0} to={0.3} color={C.cyan} label="POST message" />
            <Packet pts={W_AG} p={p} from={0.3} to={0.48} color={C.cyan} label="new msg" />
            {CL.map((c) => <Packet key={c.id} pts={rev(toGuild(c.y))} p={p} from={0.5} to={0.78} color={C.green} label="message created" />)}
          </>
        )}
        {s === 3 && (
          <>
            <Packet pts={W_DS} p={p} from={0.05} to={0.35} color={C.green} label="save" />
            <Packet pts={W_DB} p={p} from={0.35} to={0.55} color={C.green} />
            <Pill x={780} y={395} text="same hot read ×1000 → 1 query" color={C.green} show={p > 0.55} />
          </>
        )}
        {s === 4 && (
          <>
            <Packet pts={rev(toRelay(ry[0]))} p={p} from={0.1} to={0.35} color={C.amber} label="event" />
            <Packet pts={rev(toRelay(ry[1]))} p={p} from={0.1} to={0.35} color={C.amber} label="event" />
            {CL.map((c, i) => <Packet key={c.id} pts={rev(relayOut(ry[i === 0 ? 0 : 1], c.y))} p={p} from={0.4} to={0.65} color={C.green} />)}
            <Pill x={640} y={350} text="fan-out work shared" color={C.amber} show={p > 0.5} />
          </>
        )}
        {s === 5 && (
          <>
            <Box x={200} y={280} w={150} h={64} icon="🎙️" label="Voice client" color={C.pink} hot />
            <Box x={770} y={280} w={170} h={64} icon="🔊" label="Voice server" sub="WebRTC" color={C.pink} hot />
            <Wire pts={[[275, 280], [685, 280]]} color={C.pink} on />
            <Packet pts={[[275, 280], [685, 280]]} p={p} from={0.1} to={0.55} color={C.pink} label="audio" />
            <Packet pts={rev([[275, 280], [685, 280]])} p={p} from={0.45} to={0.9} color={C.pink} label="audio" />
            <Note x={485} y={350} size={13}>Separate from chat events: built for speed, not storage</Note>
          </>
        )}
      </g>
    );
  },
};
