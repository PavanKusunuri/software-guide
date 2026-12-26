/* Scenes for the core Node.js lessons: modules, streams, threads/cluster, errors. */
import { C, Box, Wire, Packet, Pill, Note, Zone, Cross, curve, seg } from '../../arch/engine.jsx';

const line = (a, b) => [a, b];

/* =========================================================
   1. Modules: require, the cache, circular imports, CJS vs ESM
   ========================================================= */
const MOD = { main: [130, 280], math: [480, 150], util: [480, 410], cache: [820, 280] };
const toMath = line([200, 262], [400, 160]);
const toUtil = line([200, 298], [400, 400]);
const cacheIn = line([560, 160], [750, 262]);
const cacheOut = line([750, 298], [200, 290]);

export const modules = {
  steps: [
    { title: 'Every file is a module', text: 'In Node each file has its own private scope. Nothing leaks out unless you export it, and nothing comes in unless you require() / import it. No more global variable soup.', dur: 7 },
    { title: 'require() finds the file', text: 'require("./math") looks for ./math.js, ./math.json, ./math/index.js. A bare name like "express" is searched in ./node_modules, then ../node_modules, then up to the root. Built-ins like "fs" win first.', dur: 8 },
    { title: 'It runs once and hands back module.exports', text: 'Node wraps the file in a function, runs it, and returns whatever it put on module.exports. That object is what your variable now holds.', dur: 7 },
    { title: 'The second require is free: the cache', text: 'The result is stored in require.cache by file path. Any later require of the same file returns that very same object, without running the file again. Modules are singletons.', dur: 8 },
    { title: 'Circular imports see a half-built module', text: 'If a.js requires b.js and b.js requires a.js, b gets a’s exports as they are so far (often empty). The loop is cut by the cache, but you may read undefined.', dur: 8 },
    { title: 'CommonJS vs ES Modules', text: 'CommonJS (require) is loaded synchronously at run time. ESM (import) is analysed before running, so bundlers can tree-shake, and it supports top-level await. Pick one per package: "type": "module" in package.json.', dur: 8 },
  ],
  draw({ s, p }) {
    const cached = s >= 3;
    const first = s === 2;
    const base = s >= 1 && s <= 3;
    return (
      <g>
        <Wire pts={toMath} color={C.cyan} on={s === 1 || first} show={base} />
        <Wire pts={toUtil} color={C.pink} on={s === 3 && p > 0.45} show={s === 3} />
        <Wire pts={cacheIn} color={C.amber} on={first && p > 0.55} show={s >= 2 && base} />
        <Wire pts={cacheOut} color={C.amber} on={s === 3} show={s === 3} />

        <Box x={MOD.main[0]} y={MOD.main[1]} w={150} h={76} icon="📄" label="main.js" sub={s === 5 ? 'import / export' : 'require("./math")'} color={C.green} hot={s === 1 || s === 3} show={base} />
        <Box x={MOD.math[0]} y={MOD.math[1]} w={170} h={76} icon="➕" label="math.js" sub={first && p > 0.2 && p < 0.6 ? 'running…' : 'module.exports = {…}'} color={C.cyan} hot={first && p > 0.2 && p < 0.6} show={base} />
        <Box x={MOD.util[0]} y={MOD.util[1]} w={170} h={76} icon="🧰" label="util.js" sub="(also needs math)" color={C.pink} show={s === 3} />
        <Box x={MOD.cache[0]} y={MOD.cache[1]} w={190} h={96} icon="🗃️" label="require.cache" sub={cached ? '{ "/app/math.js": exports }' : 'empty'} color={C.amber} hot={s === 3} show={s >= 2 && base} db />

        {/* step 0 */}
        {s === 0 && [0, 1, 2].map((i) => (
          <Box key={i} x={250 + i * 230} y={280} w={170} h={80} icon="📄" label={['app.js', 'db.js', 'auth.js'][i]} sub="own private scope" color={[C.green, C.cyan, C.pink][i]} hot={p > 0.2 + i * 0.2} />
        ))}
        {s === 0 && <Pill x={480} y={400} text="no shared globals: only what you export" color={C.green} show={p > 0.6} />}

        {/* step 1: lookup chain */}
        {s === 1 && ['./math.js', './math.json', './math/index.js', 'node_modules/…'].map((t, i) => (
          <Pill key={t} x={480} y={250 + i * 38} text={`${i + 1}. ${t}`} color={i === 0 ? C.green : C.grey} show={p > 0.15 + i * 0.15} />
        ))}
        <Packet pts={toMath} p={s === 1 ? p : 0} from={0.1} to={0.6} color={C.cyan} label="require" />

        {/* step 2 */}
        {first && <Packet pts={toMath} p={p} from={0.0} to={0.25} color={C.cyan} label="load" />}
        {first && <Packet pts={cacheIn} p={p} from={0.55} to={0.8} color={C.amber} label="store" />}
        {first && <Packet pts={line([400, 175], [200, 265])} p={p} from={0.8} to={0.98} color={C.green} label="exports" />}
        <Pill x={480} y={55} text="wrapped: (function (exports, require, module) { … })" color={C.violet} show={first && p > 0.15} size={11.5} />

        {/* step 3 */}
        {s === 3 && <Packet pts={cacheOut} p={p} from={0.15} to={0.55} color={C.amber} label="same object" />}
        {s === 3 && <Pill x={480} y={55} text="file NOT executed again" color={C.green} show={p > 0.5} />}
        {s === 3 && <Pill x={820} y={190} text="2nd require → cache hit" color={C.amber} show={p > 0.3} />}

        {/* step 4: circular */}
        {s === 4 && (
          <g>
            <Box x={300} y={280} w={150} h={76} icon="🅰️" label="a.js" sub={p > 0.5 ? 'exports = {} so far' : 'requires b'} color={C.cyan} hot={p < 0.5} />
            <Box x={660} y={280} w={150} h={76} icon="🅱️" label="b.js" sub="requires a" color={C.pink} hot={p > 0.3} />
            <Wire pts={curve([375, 262], [480, 200], [585, 262])} color={C.cyan} on={p > 0.1} />
            <Wire pts={curve([585, 298], [480, 360], [375, 298])} color={C.pink} on={p > 0.4} />
            <Packet pts={curve([375, 262], [480, 200], [585, 262])} p={p} from={0.1} to={0.4} color={C.cyan} label="require b" />
            <Packet pts={curve([585, 298], [480, 360], [375, 298])} p={p} from={0.4} to={0.7} color={C.pink} label="require a" />
            <Pill x={480} y={440} text="b receives an unfinished a: values may be undefined" color={C.red} show={p > 0.72} />
            <Note x={480} y={490} size={12.5} color="#8f9ab0" show={p > 0.8}>Fix: move shared code to a third file, or require lazily inside the function.</Note>
          </g>
        )}

        {/* step 5: CJS vs ESM */}
        {s === 5 && (
          <g>
            <Zone x={90} y={190} w={380} h={190} color={C.amber} label="COMMONJS" on={p < 0.5} />
            <Zone x={490} y={190} w={380} h={190} color={C.cyan} label="ES MODULES" on={p >= 0.5} />
            {['const fs = require("fs")', 'module.exports = { add }', 'loaded at run time (sync)', '__dirname, __filename'].map((t, i) => (
              <Note key={t} x={110} y={240 + i * 30} anchor="start" size={13} color="#dfe5f2" show={p > 0.1 + i * 0.1}>{t}</Note>
            ))}
            {['import fs from "node:fs"', 'export const add = …', 'analysed first · tree-shakable', 'top-level await · import.meta.url'].map((t, i) => (
              <Note key={t} x={510} y={240 + i * 30} anchor="start" size={13} color="#dfe5f2" show={p > 0.45 + i * 0.1}>{t}</Note>
            ))}
            <Pill x={480} y={440} text={'package.json: "type": "module", or use .mjs / .cjs'} color={C.green} show={p > 0.8} />
          </g>
        )}
      </g>
    );
  },
};

/* =========================================================
   2. Streams, Buffers and backpressure
   ========================================================= */
const PIPE = { src: 110, mid: 480, dst: 850, y: 280 };
const srcToMid = line([PIPE.src + 80, PIPE.y], [PIPE.mid - 90, PIPE.y]);
const midToDst = line([PIPE.mid + 90, PIPE.y], [PIPE.dst - 80, PIPE.y]);

function Chunks({ x, y, n, max, color, label }) {
  return (
    <g>
      {Array.from({ length: max }, (_, i) => (
        <rect key={i} x={x - 52 + i * 21} y={y} width="17" height="22" rx="4" fill={i < n ? color : 'none'} fillOpacity=".75" stroke={color} strokeOpacity={i < n ? 1 : 0.3} style={{ transition: 'all .3s' }} />
      ))}
      <Note x={x} y={y + 40} size={11} color="#8f9ab0">{label}</Note>
    </g>
  );
}

export const streams = {
  steps: [
    { title: 'The problem: read it all, then use it', text: 'fs.readFile loads the whole file into memory before your code sees a single byte. A 2 GB video means 2 GB of RAM per request. A few users and the server falls over.', dur: 7 },
    { title: 'Streams: small chunks, one at a time', text: 'A stream hands you data in chunks (default 64 KB for files). You process chunk 1 while chunk 2 is still being read. Memory stays flat no matter how big the file is.', dur: 8 },
    { title: 'pipe(): connect streams like plumbing', text: 'readable.pipe(transform).pipe(writable). Each stage only knows its neighbour. Here: read file → gzip → write file. Use stream.pipeline() so errors clean up every stage.', dur: 8 },
    { title: 'Backpressure: the slow consumer', text: 'What if the destination is slower than the source? Its internal buffer (highWaterMark) fills up and write() returns false, which means “stop, I am full”.', dur: 8 },
    { title: 'pause, drain, resume', text: 'The source pauses. When the destination empties its buffer it emits “drain” and the source resumes. pipe() and pipeline() do this for you, so memory never balloons.', dur: 8 },
    { title: 'Buffers are the raw bytes', text: 'Each chunk is a Buffer: a fixed-size block of bytes outside the JS heap. Convert with buf.toString("utf8") or Buffer.from("hi"). Text streams can decode to strings for you.', dur: 8 },
  ],
  draw({ s, p }) {
    const flowing = s === 1 || s === 2 || s === 3 || s === 4;
    const full = s === 3 ? Math.round(seg(p, 0.1, 0.7) * 5) : s === 4 ? Math.round((1 - seg(p, 0.1, 0.8)) * 5) : 2;
    const paused = (s === 3 && p > 0.6) || (s === 4 && p < 0.65);
    if (s === 0) {
      const fill = seg(p, 0.1, 0.8);
      return (
        <g>
          <Box x={150} y={280} w={190} h={100} icon="🎬" label="movie.mp4" sub="2 GB on disk" color={C.amber} hot />
          <Wire pts={line([245, 280], [420, 280])} color={C.amber} on show />
          <Packet pts={line([245, 280], [420, 280])} p={p} from={0.1} to={0.8} color={C.amber} label="2 GB at once" r={11} />
          <Zone x={440} y={150} w={400} h={260} color={C.red} label="NODE PROCESS MEMORY (RAM)" on />
          <rect x="470" y="200" width={340 * fill} height="60" rx="10" fill={C.red} fillOpacity=".55" />
          <rect x="470" y="200" width="340" height="60" rx="10" fill="none" stroke={C.red} />
          <Note x={640} y="300" size={14} color="#ffd0d4" bold>{Math.round(fill * 2000)} MB used</Note>
          <Pill x={640} y={350} text="× 100 users = 200 GB 💥" color={C.red} show={p > 0.7} />
          <Note x={480} y={480} size={12.5} color="#8f9ab0">fs.readFile(&quot;movie.mp4&quot;, cb)</Note>
        </g>
      );
    }
    if (s === 5) {
      const bytes = ['48', '65', '6c', '6c', '6f'];
      return (
        <g>
          <Note x={480} y={110} size={15} color="#dfe5f2" bold>Buffer.from(&quot;Hello&quot;)</Note>
          {bytes.map((b, i) => (
            <g key={b + i} style={{ opacity: seg(p, 0.1 + i * 0.1, 0.25 + i * 0.1), transition: 'opacity .3s' }}>
              <rect x={290 + i * 80} y="180" width="64" height="64" rx="10" fill="#0f1324" stroke={C.violet} strokeWidth="1.8" />
              <text x={322 + i * 80} y="220" textAnchor="middle" fontSize="20" fontWeight="800" fill={C.violet} fontFamily="ui-monospace, Menlo, monospace">{b}</text>
              <text x={322 + i * 80} y="270" textAnchor="middle" fontSize="16" fill="#dfe5f2" fontFamily="ui-monospace, Menlo, monospace">{'Hello'[i]}</text>
            </g>
          ))}
          <Note x={480} y={320} size={12.5} color="#8f9ab0" show={p > 0.6}>hex bytes (top) ↔ UTF-8 characters (bottom)</Note>
          <Pill x={290} y={400} text="buf.toString('utf8') → 'Hello'" color={C.green} show={p > 0.7} />
          <Pill x={680} y={400} text="buf.length → 5 bytes" color={C.cyan} show={p > 0.8} />
          <Note x={480} y={480} size={12.5} color="#8f9ab0" show={p > 0.85}>Always think in bytes for files, sockets and crypto. Strings are a view of them.</Note>
        </g>
      );
    }
    const gz = s === 2;
    return (
      <g>
        <Wire pts={srcToMid} color={C.cyan} on={flowing && !paused} />
        <Wire pts={midToDst} color={C.green} on={flowing && !(s === 3 && p > 0.6)} show={gz || s >= 3} />
        {!gz && s < 3 && <Wire pts={line([PIPE.src + 80, PIPE.y], [PIPE.dst - 80, PIPE.y])} color={C.cyan} on />}
        <Box x={PIPE.src} y={PIPE.y} w={160} h={90} icon="📄" label="Readable" sub="fs.createReadStream" color={C.cyan} hot={flowing && !paused} />
        {(gz || s >= 3) && <Box x={PIPE.mid} y={PIPE.y} w={170} h={90} icon="🗜️" label={gz ? 'gzip Transform' : 'Pipe'} sub={gz ? 'compress each chunk' : 'pass chunks along'} color={C.violet} hot={gz} />}
        <Box x={PIPE.dst} y={PIPE.y} w={160} h={90} icon={s >= 3 ? '🐌' : '💾'} label="Writable" sub={s >= 3 ? 'slow disk / client' : 'fs.createWriteStream'} color={C.green} hot={s === 3 && p > 0.3} />

        {flowing && !paused && [0, 1, 2].map((i) => (
          <Packet key={i} pts={gz ? srcToMid : line([PIPE.src + 80, PIPE.y], [PIPE.dst - 80, PIPE.y])} p={(p * 2 + i * 0.33) % 1} from={0} to={0.95} color={C.cyan} r={6} />
        ))}
        {gz && [0, 1].map((i) => <Packet key={`g${i}`} pts={midToDst} p={(p * 2 + i * 0.5) % 1} from={0} to={0.95} color={C.green} r={5} />)}

        {s >= 3 && <Chunks x={PIPE.dst} y={190} n={full} max={5} color={full >= 5 ? C.red : C.green} label={`write buffer ${full}/5 (highWaterMark)`} />}
        <Pill x={480} y={140} text="memory stays flat: ~64 KB in flight" color={C.green} show={s === 1 && p > 0.5} />
        <Pill x={480} y={140} text="stream.pipeline(src, gzip, dest, cb)" color={C.violet} show={gz && p > 0.5} />
        <Pill x={PIPE.dst} y={130} text="write() → false  (“I'm full”)" color={C.red} show={s === 3 && p > 0.65} />
        <Pill x={PIPE.src} y={170} text="paused ⏸" color={C.amber} show={paused} />
        <Pill x={PIPE.dst} y={130} text="'drain' event → resume ▶" color={C.green} show={s === 4 && p > 0.62} />
        <Note x={480} y={470} size={12.5} color="#8f9ab0" show={s === 4 && p > 0.7}>Without backpressure the buffer would keep growing until the process runs out of memory.</Note>
      </g>
    );
  },
};

/* =========================================================
   3. Worker threads and cluster
   ========================================================= */
const REQ = ['A', 'B', 'C', 'D'];
export const workers = {
  steps: [
    { title: 'One thread, one queue', text: 'Your JavaScript runs on a single thread. Requests wait in line for the event loop. As long as every handler is quick, it feels instant.', dur: 7 },
    { title: 'A CPU-heavy handler blocks everyone', text: 'Request A hashes a huge file or loops a billion times. The thread is busy, so B, C and D just wait, even though they only need a millisecond. The whole server looks frozen.', dur: 8 },
    { title: 'worker_threads: do the heavy part elsewhere', text: 'Spawn a Worker with its own JS engine and event loop. Send it the job with postMessage; it replies with a message. The main thread stays free to answer B, C and D.', dur: 9 },
    { title: 'cluster: one process per CPU core', text: 'A single process can use only one core. cluster (or PM2) forks one worker process per core; the primary shares the listening port and spreads connections. Four cores ≈ four times the throughput.', dur: 9 },
    { title: 'Which tool for which job?', text: 'Slow because of waiting (DB, network)? Do nothing: async is enough. CPU-heavy inside one request? worker_threads. Use all cores / survive a crash? cluster or containers. Run another program? child_process.', dur: 9 },
  ],
  draw({ s, p }) {
    if (s <= 2) {
      const blocked = s === 1;
      const offload = s === 2;
      return (
        <g>
          <Zone x={300} y={150} w={360} h={250} color={C.cyan} label="MAIN THREAD · event loop" on={!offload || p < 0.3} />
          <Box x={480} y={280} w={200} h={90} icon={blocked ? '🔥' : '🧵'} label={blocked ? 'A: hash(hugeFile)' : offload ? 'serving B, C, D' : 'handling requests'} sub={blocked ? 'CPU at 100%, loop stuck' : 'free & responsive'} color={blocked ? C.red : C.cyan} dead={blocked && p > 0.4} hot={!blocked} />
          {REQ.map((r, i) => {
            const waiting = blocked && i > 0;
            return <Box key={r} x={110} y={150 + i * 85} w={110} h={54} icon="🌐" label={`req ${r}`} sub={waiting ? 'waiting…' : s === 2 && i === 0 ? 'offloaded' : 'ok'} color={waiting ? C.amber : C.green} dim={s === 0 && p < i * 0.15} />;
          })}
          {REQ.map((r, i) => <Wire key={r} pts={line([165, 150 + i * 85], [380, 280])} color={C.grey} on={!blocked} />)}
          {!blocked && REQ.map((r, i) => <Packet key={r} pts={line([165, 150 + i * 85], [380, 280])} p={(p * 1.6 + i * 0.22) % 1} from={0} to={0.9} color={C.green} r={5} />)}
          {blocked && <Pill x={480} y={110} text="B, C, D stuck behind A: latency spikes" color={C.red} show={p > 0.45} />}
          {offload && (
            <g>
              <Zone x={720} y={150} w={200} h={250} color={C.violet} label="WORKER THREAD" on />
              <Box x={820} y={280} w={160} h={90} icon="🧮" label="hash(hugeFile)" sub="own V8 + event loop" color={C.violet} hot />
              <Wire pts={line([580, 262], [740, 262])} color={C.violet} on show />
              <Wire pts={line([740, 300], [580, 300])} color={C.green} on show />
              <Packet pts={line([580, 262], [740, 262])} p={p} from={0.1} to={0.4} color={C.violet} label="postMessage(job)" />
              <Packet pts={line([740, 300], [580, 300])} p={p} from={0.7} to={0.95} color={C.green} label="result" />
              <Pill x={480} y={110} text="main thread never blocked ✓" color={C.green} show={p > 0.5} />
              <Note x={480} y={470} size={12.5} color="#8f9ab0">new Worker(&apos;./hash.js&apos;) · worker.on(&apos;message&apos;, …) · parentPort.postMessage(…)</Note>
            </g>
          )}
          {s === 0 && <Note x={480} y={470} size={12.5} color="#8f9ab0">fast handlers + one thread = fine</Note>}
        </g>
      );
    }
    if (s === 3) {
      const cores = [0, 1, 2, 3];
      return (
        <g>
          <Box x={110} y={280} w={130} h={80} icon="👥" label="Clients" sub="port 3000" color={C.pink} hot />
          <Box x={350} y={280} w={170} h={90} icon="🎛️" label="Primary" sub="cluster.fork() × 4" color={C.amber} hot={p < 0.4} />
          <Wire pts={line([175, 280], [265, 280])} color={C.pink} on />
          {cores.map((c) => (
            <g key={c}>
              <Wire pts={line([435, 280], [600, 130 + c * 105])} color={C.green} on={p > 0.3} show={p > 0.15} />
              <Box x={700} y={130 + c * 105} w={190} h={70} icon="⚙️" label={`Worker ${c + 1}`} sub={`core ${c + 1} · own memory`} color={C.green} show={p > 0.15 + c * 0.1} hot={p > 0.5 && Math.floor(p * 8) % 4 === c} />
            </g>
          ))}
          {p > 0.5 && cores.map((c) => <Packet key={c} pts={line([435, 280], [600, 130 + c * 105])} p={(p * 2 + c * 0.25) % 1} from={0} to={0.9} color={C.green} r={5} />)}
          <Pill x={350} y={170} text="shares the port, round-robin" color={C.amber} show={p > 0.35} />
          <Pill x={350} y={400} text="worker crashes → primary forks a new one" color={C.cyan} show={p > 0.75} size={11.5} />
        </g>
      );
    }
    const rows = [
      { icon: '⏳', q: 'Slow because it waits (DB, HTTP, files)?', a: 'async / await · nothing else needed', c: C.green },
      { icon: '🔥', q: 'CPU-heavy inside one request?', a: 'worker_threads (+ a pool)', c: C.violet },
      { icon: '🧩', q: 'Use every core / survive crashes?', a: 'cluster · PM2 · containers', c: C.amber },
      { icon: '🖥️', q: 'Run another program (ffmpeg, git)?', a: 'child_process.spawn / execFile', c: C.cyan },
    ];
    return (
      <g>
        {rows.map((r, i) => (
          <g key={r.q} style={{ opacity: seg(p, i * 0.18, i * 0.18 + 0.15), transition: 'opacity .3s' }}>
            <Box x={280} y={110 + i * 105} w={440} h={70} icon={r.icon} label={r.q} color={r.c} />
            <Wire pts={line([500, 110 + i * 105], [600, 110 + i * 105])} color={r.c} on />
            <Box x={780} y={110 + i * 105} w={300} h={70} label={r.a} color={r.c} hot={p > 0.8} />
          </g>
        ))}
      </g>
    );
  },
};

/* =========================================================
   4. Error handling and graceful shutdown
   ========================================================= */
export const errors = {
  steps: [
    { title: 'Sync errors: try / catch works', text: 'A throw inside synchronous code travels up the call stack until something catches it. try { JSON.parse(bad) } catch (e) { … } is enough.', dur: 7 },
    { title: 'Async errors escape try / catch', text: 'By the time a callback or timer runs, the try block is long gone, so the throw has nowhere to go and the process crashes. Errors from callbacks must be passed along: cb(err), or handled in the callback itself.', dur: 9 },
    { title: 'Promises: .catch and await + try/catch', text: 'A rejected promise skips .then handlers until a .catch. With async/await you are back to plain try / catch. A rejection nobody handles fires "unhandledRejection", and on modern Node it crashes the process.', dur: 9 },
    { title: 'Last resort: log, then exit', text: 'process.on("uncaughtException") and "unhandledRejection" are for logging and cleaning up, not for carrying on. After one, your program state is unknown. Exit and let a supervisor (PM2, Docker, systemd) restart a fresh process.', dur: 9 },
    { title: 'Graceful shutdown on SIGTERM', text: 'Deploys and scale-downs send SIGTERM. Stop accepting new connections (server.close), let in-flight requests finish, close the database, then exit(0). Add a timeout so a stuck request cannot block you forever.', dur: 10 },
  ],
  draw({ s, p }) {
    if (s === 0) {
      return (
        <g>
          {['a()', 'b()', 'c()'].map((f, i) => <Box key={f} x={480} y={400 - i * 86} w={170} h={56} label={f} sub={i === 2 ? 'throw new Error' : 'calls ' + ['b', 'c'][i] + '()'} color={i === 2 ? C.red : C.cyan} dead={i === 2 && p > 0.3 && p < 0.6} />)}
          <Wire pts={curve([560, 175], [640, 240], [685, 320])} color={C.red} on={p > 0.35} />
          <Packet pts={curve([560, 175], [640, 240], [685, 320])} p={p} from={0.35} to={0.8} color={C.red} label="Error bubbles up" />
          <Box x={780} y={330} w={190} h={90} icon="🛟" label="try / catch" sub="catches it here" color={C.green} hot={p > 0.8} />
          <Pill x={480} y={90} text="stack unwinds until a catch is found" color={C.amber} show={p > 0.5} />
        </g>
      );
    }
    if (s === 1) {
      return (
        <g>
          <Box x={150} y={170} w={200} h={70} icon="🛡️" label="try { … }" sub={p > 0.3 ? 'block already finished' : 'setTimeout(cb)'} color={C.green} dim={p > 0.3} />
          <Wire pts={line([250, 170], [440, 170])} color={C.amber} on show />
          <Box x={520} y={170} w={170} h={70} icon="⏱️" label="timer / I/O" sub="waits in libuv" color={C.amber} hot={p < 0.5} />
          <Wire pts={line([605, 170], [760, 280])} color={C.amber} on={p > 0.4} show={p > 0.3} />
          <Box x={800} y={290} w={190} h={90} icon="🔥" label="callback runs" sub="throw new Error()" color={C.red} dead={p > 0.65} show={p > 0.4} />
          <Packet pts={line([605, 170], [760, 280])} p={p} from={0.4} to={0.65} color={C.amber} label="callback" />
          <Cross x={150} y={170} show={p > 0.75} />
          <Pill x={480} y={400} text="no catch on the stack → process crashes 💥" color={C.red} show={p > 0.7} />
          <Note x={480} y={470} size={12.5} color="#8f9ab0" show={p > 0.8}>Fix: if (err) return cb(err) — or switch to promises and await.</Note>
        </g>
      );
    }
    if (s === 2) {
      return (
        <g>
          <Box x={110} y={280} w={150} h={80} icon="📡" label="fetchUser()" sub="returns a promise" color={C.cyan} hot={p < 0.3} />
          <Wire pts={line([185, 280], [320, 280])} color={C.cyan} on />
          <Box x={400} y={280} w={150} h={80} icon="❌" label="rejected" sub="Error: 404" color={C.red} dead={p > 0.25 && p < 0.5} show={p > 0.15} />
          <Wire pts={line([475, 280], [590, 200])} color={C.green} on={p > 0.5} show={p > 0.45} />
          <Wire pts={line([475, 280], [590, 370])} color={C.red} on={p > 0.5} show={p > 0.45} />
          <Box x={690} y={200} w={190} h={80} icon="✅" label=".catch / try-catch" sub="handled, request gets 500" color={C.green} hot={p > 0.6} show={p > 0.45} />
          <Box x={690} y={370} w={210} h={80} icon="⚠️" label="no handler" sub="unhandledRejection → exit" color={C.red} dim={p < 0.7} show={p > 0.45} />
          <Packet pts={line([475, 280], [590, 200])} p={p} from={0.5} to={0.75} color={C.green} label="handled" />
          <Pill x={480} y={110} text="await inside try/catch = readable error handling" color={C.green} show={p > 0.8} />
        </g>
      );
    }
    if (s === 3) {
      return (
        <g>
          <Box x={140} y={280} w={190} h={90} icon="💣" label="uncaught error" sub="state is now unknown" color={C.red} dead={p > 0.1 && p < 0.35} />
          <Wire pts={line([240, 280], [350, 280])} color={C.amber} on={p > 0.2} />
          <Box x={450} y={280} w={190} h={90} icon="📝" label="log it" sub="process.on('uncaughtException')" color={C.amber} hot={p > 0.3 && p < 0.55} />
          <Wire pts={line([550, 280], [650, 280])} color={C.red} on={p > 0.5} show={p > 0.45} />
          <Box x={750} y={200} w={190} h={80} icon="🚪" label="process.exit(1)" sub="don't keep running" color={C.red} show={p > 0.45} hot={p > 0.55} />
          <Wire pts={line([750, 240], [750, 330])} color={C.green} on={p > 0.7} show={p > 0.65} />
          <Box x={750} y={370} w={210} h={80} icon="♻️" label="PM2 · Docker · systemd" sub="starts a fresh process" color={C.green} show={p > 0.65} hot={p > 0.8} />
          <Packet pts={line([240, 280], [350, 280])} p={p} from={0.15} to={0.4} color={C.red} label="error" />
        </g>
      );
    }
    const phase = p < 0.2 ? 0 : p < 0.45 ? 1 : p < 0.7 ? 2 : 3;
    const steps = ['SIGTERM received', 'server.close(): no new connections', 'finish in-flight requests', 'close DB, exit(0)'];
    return (
      <g>
        {steps.map((t, i) => (
          <Pill key={t} x={480} y={70 + i * 36} text={`${i + 1}. ${t}`} color={i <= phase ? C.green : C.grey} solid={i === phase} show size={12.5} />
        ))}
        <Box x={110} y={330} w={140} h={70} icon="📮" label="Orchestrator" sub="sends SIGTERM" color={C.pink} hot={phase === 0} />
        <Box x={480} y={330} w={180} h={90} icon="🟢" label="Node server" sub={phase >= 3 ? 'exited cleanly' : phase >= 1 ? 'draining…' : 'running'} color={phase >= 3 ? C.grey : C.cyan} hot={phase >= 1 && phase < 3} dim={phase >= 3} />
        <Box x={850} y={330} w={140} h={70} icon="🗄️" label="Database" sub={phase >= 3 ? 'connection closed' : 'pool open'} color={C.violet} db hot={phase === 3} />
        <Wire pts={line([180, 330], [390, 330])} color={C.pink} on={phase === 0} />
        <Wire pts={line([570, 330], [780, 330])} color={C.violet} on={phase === 3} />
        <Packet pts={line([180, 330], [390, 330])} p={p} from={0.02} to={0.2} color={C.pink} label="SIGTERM" />
        {[0, 1, 2].map((i) => (
          <Box key={i} x={400 + i * 80} y={470} w={64} h={40} label={`req ${i + 1}`} color={phase >= 2 ? C.green : C.amber} dim={phase >= 3} />
        ))}
        <Note x={320} y={470} anchor="end" size={12} color="#8f9ab0">in-flight:</Note>
        <Note x={800} y={475} size={12} color="#8f9ab0" show={phase >= 2}>timeout (e.g. 10 s) → force exit</Note>
      </g>
    );
  },
};
