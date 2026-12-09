import { C, Box, Wire, Packet, Pill, Note } from '../../arch/engine.jsx';

/* Scene 1: the big picture, from browser to Node to database and back */
const BR = [80, 225];
const SRV = [290, 225];
const EXP = [560, 225];
const HND = [820, 225];
const DB = [820, 75];

const W_IN = [[BR[0], 225], [SRV[0], 225]];
const W_EXP = [[SRV[0], 225], [EXP[0], 225]];
const W_HND = [[EXP[0], 225], [HND[0], 225]];
const W_DB = [[800, 190], [800, 112]];
const W_DB_BACK = [[840, 112], [840, 190]];
const W_OUT = [[HND[0], 225], [HND[0], 345], [BR[0], 345], [BR[0], 262]];

function Token({ x, y, t, color, show = true, hot }) {
  return (
    <g className="ax-t" style={{ transform: `translate(${x}px, ${y}px) scale(${show ? (hot ? 1.2 : 1) : 0.4})`, opacity: show ? 1 : 0 }}>
      <rect x={-19} y={-13} width={38} height={26} rx={9} fill="#0c0f1d" stroke={color} strokeWidth={hot ? 2.4 : 1.4} style={{ filter: hot ? `drop-shadow(0 0 8px ${color})` : undefined }} />
      <text y={4.5} textAnchor="middle" fontSize="12.5" fontWeight="800" fill="#f4f6fb">{t}</text>
    </g>
  );
}

export default {
  h: 450,
  steps: [
    { title: 'You hit Enter', text: 'The browser turns the URL into an HTTP request (a small block of text: method, path, headers, body) and sends it across the internet to your server’s IP and port.' },
    { title: 'Node’s HTTP server receives it', text: 'The operating system accepts the connection and Node’s built-in http server reads the text. It builds two objects for you: req (what came in) and res (how to answer), then fires the “request” event.' },
    { title: 'The event loop lines requests up', text: 'Node runs your JavaScript on ONE thread. The event loop is the dispatcher: requests A, B and C wait in a queue and each callback runs to completion, one at a time.', dur: 7 },
    { title: 'Express runs the middleware chain', text: 'Express is a library on top of http. It takes req and res and pushes them through your middleware (logger, body parser, auth…) and then to the matching route. Next tab shows this part in slow motion.' },
    { title: 'The handler asks the database', text: 'Your handler calls await db.query(). Node does not stand and wait: it hands the job to the OS / database driver and immediately moves on. That is “non-blocking I/O”.' },
    { title: 'Thread is free, so B gets served', text: 'While A waits for the database, the event loop picks request B and runs it. One thread serves thousands of connections because most time is spent waiting, not computing.', dur: 7 },
    { title: 'The database answers', text: 'The result comes back. Node puts “continue request A” into the queue as a new callback, and the loop resumes your handler right after the await.' },
    { title: 'The response goes back', text: 'The handler calls res.json(post). Node writes the HTTP response (status, headers, body) to the same connection and the browser renders it. Request finished.' },
  ],

  draw({ s, p }) {
    const aGone = s === 4 || s === 5; // A is waiting on the DB
    const aBack = s === 6;
    const bServing = s === 5;
    return (
      <g>
        <Wire pts={W_IN} color={C.cyan} on={s === 0} />
        <Wire pts={W_EXP} color={C.green} on={s === 3} />
        <Wire pts={W_HND} color={C.violet} on={s === 3 && p > 0.6} />
        <Wire pts={W_DB} color={C.amber} on={s === 4 && p > 0.3} />
        <Wire pts={W_DB_BACK} color={C.amber} on={s === 6} />
        <Wire pts={W_OUT} color={C.green} on={s === 7} />

        <Note x={206} y={212} size={11.5}>🌐 internet · HTTP</Note>
        <Note x={560} y={300} size={11.5} color="#9aa4b8" show={s >= 3}>req + res passed along</Note>
        <Note x={450} y={368} size={11.5} color="#9aa4b8" show={s === 7}>HTTP response: 200 OK + JSON</Note>

        <Box x={BR[0]} y={BR[1]} w={104} h={74} icon="🧑‍💻" label="Browser" sub="client" color={C.pink} hot={s === 0 && p < 0.3 || s === 7 && p > 0.7} />
        <Box x={SRV[0]} y={SRV[1]} w={160} h={78} icon="🟩" label="Node http" sub="listens on :3000" color={C.green} hot={s === 1 || (s === 2 && p < 0.3)} />
        <Box x={EXP[0]} y={EXP[1]} w={170} h={78} icon="🚂" label="Express" sub="middleware → route" color={C.violet} hot={s === 3} />
        <Box x={HND[0]} y={HND[1]} w={150} h={78} icon="⚙️" label="Route handler" sub={aGone ? 'await… ⏳' : s === 7 ? 'res.json() ✓' : 'your code'} color={C.cyan} hot={s === 4 && p < 0.4 || s === 6 && p > 0.5 || s === 7 && p < 0.5} />
        <Box x={DB[0]} y={DB[1]} w={150} h={74} db icon="🗄️" label="Database" sub={s === 4 || s === 5 ? 'working… ⏳' : 'async I/O'} color={C.amber} hot={s === 4 && p > 0.5 || s === 5} />

        {/* the event loop with its queue */}
        <Box x={290} y={62} w={230} h={64} icon="🔁" label="Event loop" sub={bServing ? 'now running: B' : 'ONE thread'} color={C.orange} hot={s === 2 || bServing || (aBack && p < 0.5)} />
        <Token x={226} y={138} t="A" color={C.cyan} show={s >= 1 && !aGone} hot={s === 2 && p > 0.2 || aBack} />
        <Token x={290} y={138} t="B" color={C.amber} show={s >= 2 && s !== 5} />
        <Token x={354} y={138} t="C" color={C.pink} show={s >= 2} />
        <Token x={290} y={104} t="B" color={C.amber} show={bServing} hot />
        <Note x={420} y={142} size={11} anchor="start" show={s === 2}>queue</Note>

        {s === 0 && <Packet pts={W_IN} p={p} from={0.1} to={0.65} color={C.cyan} label="POST /posts" />}
        {s === 1 && <Packet pts={[[SRV[0] - 30, 225], [SRV[0] + 30, 225]]} p={p} from={0.2} to={0.7} color={C.green} label="req+res" />}
        {s === 3 && (
          <>
            <Packet pts={W_EXP} p={p} from={0.05} to={0.45} color={C.green} label="req" />
          </>
        )}
        {s === 4 && (
          <>
            <Packet pts={W_HND} p={p} from={0.02} to={0.28} color={C.violet} label="req" />
            <Packet pts={W_DB} p={p} from={0.4} to={0.8} color={C.amber} label="SELECT…" />
          </>
        )}
        {s === 6 && (
          <>
            <Packet pts={W_DB_BACK} p={p} from={0.05} to={0.5} color={C.amber} label="rows" />
            <Packet pts={[[SRV[0], 138], [SRV[0], 190]]} p={p} from={0.55} to={0.85} color={C.cyan} label="A: resume" />
          </>
        )}
        {s === 7 && <Packet pts={W_OUT} p={p} from={0.05} to={0.85} color={C.green} label="200 OK" />}

        <Pill x={SRV[0]} y={290} text="req, res created" color={C.green} show={s === 1 && p > 0.5} />
        <Pill x={290} y={190} text="one callback at a time" color={C.orange} show={s === 2 && p > 0.55} />
        <Pill x={EXP[0]} y={170} text="logger → json → auth → route" color={C.violet} show={s === 3 && p > 0.5} />
        <Pill x={HND[0]} y={290} text="doesn’t block the thread" color={C.amber} show={s === 4 && p > 0.6} />
        <Pill x={560} y={120} text="thread is free ✨ serving B" color={C.amber} show={bServing && p > 0.35} />
        <Pill x={HND[0]} y={290} text="continues after await" color={C.cyan} show={s === 6 && p > 0.7} />
      </g>
    );
  },
};
