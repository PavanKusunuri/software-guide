import { C, Box, Wire, Packet, Pill, Note, Zone, Cross, curve, seg } from '../../arch/engine.jsx';

const rev = (a) => [...a].reverse();
const W_AS = [[155, 150], [235, 150]];
const W_SR = curve([335, 175], [440, 230], [470, 262]);
const W_F = [[285, 181], [285, 379]];
const W_BS = [[155, 410], [235, 410]];
const W_SQ = [[315, 440], [330, 480], [575, 480]];
const W_QP = [[670, 480], [690, 480]];
const W_PB = [[690, 515], [90, 515], [90, 442]];
const W_K = curve([795, 175], [600, 80], [335, 118]);

export default {
  steps: [
    { title: 'A connection that stays open', text: 'Each phone keeps one long-lived connection to a chat server and sends a tiny heartbeat every so often. No heartbeat means the user is gone, so the server frees the connection.', dur: 8 },
    { title: 'Send: store, then acknowledge', text: 'Ana’s message reaches her chat server, is stored durably, and only then does she see one tick. The server looks up which server Ben is connected to and forwards it.', dur: 10 },
    { title: 'Ben is offline: queue and wake', text: 'No connection, so the message waits in Ben’s offline queue and a push notification wakes his phone. When he reconnects, it is delivered, acknowledged and deleted.', dur: 11 },
    { title: 'Why Erlang fits', text: 'Every connection is a tiny isolated Erlang process, so one machine can hold a huge number. If one crashes, its supervisor restarts it and nobody else notices.', dur: 9 },
    { title: 'Retries without duplicates', text: 'A packet is lost, so Ana’s phone resends with the same message ID. Ben’s side recognises the ID and ignores the repeat. At-least-once plus de-duplication looks like exactly-once.', dur: 10 },
    { title: 'Servers only carry ciphertext', text: 'Messages are encrypted on the sender’s device with keys that only the recipient holds. A key server hands out public keys, never private ones.', dur: 8 },
  ],

  draw({ s, p }) {
    const normal = s !== 3;
    const benOnline = s === 0 || s === 1 || s >= 4 || (s === 2 && p > 0.75);
    const ticks = s === 1 ? (p > 0.85 ? '✓✓' : p > 0.4 ? '✓' : '') : s === 2 ? '✓' : s === 4 ? (p > 0.8 ? '✓✓' : '✓') : '';
    return (
      <g>
        {normal && (
          <>
            <Wire pts={W_AS} color={C.green} dashed on={s === 0 || s === 1 || s === 4 || s === 5} />
            <Wire pts={W_BS} color={C.blue} dashed on={s === 0 || (s === 1 && p > 0.6) || (s === 2 && p > 0.75)} show={benOnline} />
            <Wire pts={W_SR} color={C.amber} on={s === 1 && p > 0.3} show={s >= 1} />
            <Wire pts={W_F} color={C.green} on={s === 1 && p > 0.55 && p < 0.75} show={s >= 1} />
            <Wire pts={W_SQ} color={C.cyan} on={s === 2 && p < 0.5} show={s === 2} />
            <Wire pts={W_QP} color={C.violet} on={s === 2 && p > 0.3 && p < 0.6} show={s === 2} />
            <Wire pts={W_PB} color={C.violet} on={s === 2 && p > 0.4 && p < 0.7} show={s === 2} />
            <Wire pts={W_K} color={C.pink} on={s === 5} show={s === 5} />

            <Box x={90} y={150} w={130} h={62} icon="👩" label="Ana" sub={ticks ? `message ${ticks}` : 'phone'} color={C.green} hot={s === 1 && p < 0.2 || s === 4 && p < 0.3} />
            <Box x={90} y={410} w={130} h={62} icon={benOnline ? '👨' : '😴'} label="Ben" sub={benOnline ? 'online' : 'offline'} color={C.blue} dim={!benOnline} hot={s === 2 && p > 0.8 || s === 1 && p > 0.85} />
            <Box x={285} y={150} w={100} h={62} icon="🔌" label="Chat server" sub="holds sockets" color={C.green} hot={s === 0 || s === 1 && p > 0.1 && p < 0.35} />
            <Box x={285} y={410} w={100} h={62} icon="🔌" label="Chat server" sub="Ben’s" color={C.blue} hot={s === 1 && p > 0.7 || s === 2 && p > 0.8} />
            <Zone x={445} y={225} w={200} h={105} color={C.amber} label="ROUTING" on={s === 1} show={s >= 1} />
            <Box x={545} y={280} w={160} h={58} db label="Session registry" sub="user → server" color={C.amber} show={s >= 1} hot={s === 1 && p > 0.3 && p < 0.7} />
            <Box x={620} y={480} w={110} h={58} db label="Offline queue" sub="until delivered" color={C.cyan} show={s === 2} hot={s === 2 && p < 0.5} />
            <Box x={795} y={480} w={140} h={58} icon="🔔" label="Push gateway" sub="wake the phone" color={C.violet} show={s === 2} hot={s === 2 && p > 0.4 && p < 0.7} />
            <Box x={795} y={140} w={150} h={62} icon="🔑" label="Key server" sub="public keys only" color={C.pink} show={s === 5} hot={s === 5} />
          </>
        )}

        {s === 0 && (
          <>
            {[0, 1].map((k) => <Packet key={k} pts={W_AS} p={p} from={0.15 + k * 0.4} to={0.3 + k * 0.4} color={C.green} label="ping" r={5} />)}
            {[0, 1].map((k) => <Packet key={`b${k}`} pts={W_BS} p={p} from={0.25 + k * 0.4} to={0.4 + k * 0.4} color={C.blue} label="ping" r={5} />)}
            <Pill x={445} y={400} text="no ping for a while → close and mark offline" color={C.amber} show={p > 0.65} />
          </>
        )}
        {s === 1 && (
          <>
            <Packet pts={W_AS} p={p} from={0.02} to={0.2} color={C.green} label="msg #81" />
            <Pill x={285} y={90} text="stored ✓ then ack" color={C.green} show={p > 0.22 && p < 0.7} />
            <Packet pts={W_SR} p={p} from={0.3} to={0.5} color={C.amber} label="where is Ben?" />
            <Packet pts={rev(W_SR)} p={p} from={0.5} to={0.65} color={C.amber} label="on server 2" />
            <Packet pts={W_F} p={p} from={0.62} to={0.76} color={C.green} label="forward" />
            <Packet pts={rev(W_BS)} p={p} from={0.78} to={0.92} color={C.green} label="msg #81" />
          </>
        )}
        {s === 2 && (
          <>
            <Packet pts={W_SQ} p={p} from={0.05} to={0.38} color={C.cyan} label="store for Ben" />
            <Packet pts={W_QP} p={p} from={0.35} to={0.45} color={C.violet} r={5} />
            <Packet pts={W_PB} p={p} from={0.48} to={0.72} color={C.violet} label="you have a message" />
            <Packet pts={rev(W_BS)} p={p} from={0.78} to={0.92} color={C.green} label="deliver, then delete" />
            <Pill x={445} y={400} text="push is best effort: the queue is the truth" color={C.amber} show={p > 0.5} />
          </>
        )}
        {s === 3 && (
          <>
            <Zone x={70} y={60} w={860} h={400} color={C.orange} label="ONE ERLANG VM · one tiny process per connection" on />
            {Array.from({ length: 96 }, (_, i) => {
              const cx = 105 + (i % 16) * 51; const cy = 110 + Math.floor(i / 16) * 38;
              const crashed = i === 37 && p > 0.45 && p < 0.7;
              const born = seg(p, 0, 0.35) * 96 > i;
              return <circle key={i} cx={cx} cy={cy} r={crashed ? 8 : 7} fill={crashed ? C.red : born ? C.orange : '#1a2038'} opacity={born ? 0.9 : 0.4} style={{ transition: 'fill .3s' }} />;
            })}
            <Box x={500} y={375} w={190} h={60} icon="🧑‍🔧" label="Supervisor" sub={p > 0.7 ? 'restarted the process' : p > 0.45 ? 'one process crashed' : 'watching all of them'} color={C.green} dead={p > 0.45 && p < 0.6} hot={p >= 0.6} />
            <Note x={500} y={450} size={12.5} show={p > 0.7}>Other connections never noticed. “Let it crash” keeps failures small.</Note>
          </>
        )}
        {s === 4 && (
          <>
            <Packet pts={W_AS} p={p} from={0.02} to={0.14} color={C.green} label="#81" />
            <Cross x={200} y={150} show={p > 0.15 && p < 0.4} />
            <Packet pts={W_AS} p={p} from={0.45} to={0.6} color={C.amber} label="#81 again" />
            <Pill x={445} y={90} text="same ID → receiver ignores the copy" color={C.amber} show={p > 0.65} />
            <Pill x={445} y={400} text="at-least-once delivery + de-duplication" color={C.green} show={p > 0.5} />
          </>
        )}
        {s === 5 && (
          <>
            <Packet pts={rev(W_K)} p={p} from={0.05} to={0.4} color={C.pink} label="Ben’s public key" />
            <Pill x={335} y={290} text="🔒 encrypted on Ana’s phone" color={C.green} show={p > 0.4} />
            <Pill x={335} y={335} text="server sees ciphertext only" color={C.amber} show={p > 0.6} />
            <Pill x={335} y={380} text="🔓 decrypted on Ben’s phone" color={C.blue} show={p > 0.8} />
          </>
        )}
      </g>
    );
  },
};
