/* Lessons for the Node.js guide. **bold** is rendered as <strong>. */

export const GROUPS = [
  { id: 'runtime', name: 'How Node runs your code', icon: '⚙️' },
  { id: 'core', name: 'Core Node.js toolkit', icon: '🧰' },
  { id: 'web', name: 'Building a web server', icon: '🌐' },
  { id: 'arch', name: 'Architecture', icon: '🏗️' },
];

export const TOPICS = [
  /* ------------------------------------------------------------ */
  {
    id: 'callstack', group: 'runtime', icon: '📚', name: 'The Call Stack', short: 'Call Stack', color: '#4cc9f0',
    tagline: 'How JavaScript keeps track of “what am I doing right now?”',
    analogy: 'A stack of plates in a cafeteria. You can only add or take a plate from the top. The last plate put on is the first one taken off.',
    plain: [
      '**JavaScript is single-threaded.** It has one call stack, so it can do exactly one thing at a time.',
      '**Calling a function pushes a frame** (its arguments and local variables) on top. **Returning pops it.** The function on top is the one running.',
      '**A stack trace is the call stack printed out.** When an error says “at c, at b, at a”, that is the stack at the moment it broke.',
      '**The stack is small.** Infinite or very deep recursion overflows it: RangeError: Maximum call stack size exceeded.',
      '**While the stack is busy nothing else can run**: no timers, no incoming requests. That is why long loops freeze a Node server.',
    ],
    code: {
      title: 'A stack trace is the call stack',
      src: `function c() { throw new Error('boom'); }
function b() { c(); }
function a() { b(); }
a();`,
      out: ['Error: boom', '    at c (app.js:1:22)', '    at b (app.js:2:16)', '    at a (app.js:3:16)', '    at Object.<anonymous> (app.js:4:1)'],
      note: 'Read it top-down: c was on top (running), called by b, called by a, called from the file itself. Same order as the frames in the animation.',
    },
    dos: ['Keep functions short and fast. The stack is shared by everything.', 'Give recursion a base case, or loop instead for large inputs.', 'Move CPU-heavy work (image resize, big JSON, crypto loops) to worker_threads or another process.'],
    donts: ['Don’t run long synchronous loops or readFileSync / execSync in request handlers.', 'Don’t assume “async” means “runs on another thread”: your callbacks still run on this one stack.', 'Don’t ignore stack traces. They tell you exactly how the code got there.'],
    remember: ['Single thread', 'Push on call, pop on return', 'Last in, first out', 'Busy stack = frozen server'],
  },

  /* ------------------------------------------------------------ */
  {
    id: 'microtask', group: 'runtime', icon: '⚡', name: 'Microtask Queue', short: 'Microtasks', color: '#b57bff',
    tagline: 'The VIP lane: promise callbacks that run before anything else waits in line.',
    analogy: 'A hospital queue with an emergency door. Ordinary patients (timers, I/O) wait in the waiting room, but emergencies (promises) are always seen as soon as the doctor is free, even if they arrived later.',
    plain: [
      '**What goes in:** callbacks of .then() / .catch() / .finally(), the code after every await, queueMicrotask(fn), and in Node process.nextTick(fn).',
      '**When they run:** as soon as the call stack is empty, and always before the next macrotask (timer, I/O…).',
      '**The whole queue is drained.** If a microtask adds another microtask, that one also runs before the loop moves on.',
      '**process.nextTick has its own queue that runs before promise microtasks.** Handy, but easy to abuse.',
      '**async/await is promises in disguise.** An async function runs synchronously until its first await. Everything after it continues as a microtask.',
    ],
    code: {
      title: 'Which one is first: timeout, promise or nextTick?',
      src: `const log = console.log;
log('A');
setTimeout(() => log('timeout'), 0);
Promise.resolve()
  .then(() => log('then 1'))
  .then(() => log('then 2'));
process.nextTick(() => log('tick'));
log('B');`,
      out: ['A', 'B', 'tick', 'then 1', 'then 2', 'timeout'],
      note: 'Synchronous code first (A, B). Then nextTick, then promises. The 0 ms timer comes last: it is a macrotask.',
    },
    predict: {
      q: 'Predict the output, then reveal it.',
      src: `console.log('1');
setTimeout(() => console.log('2'), 0);
Promise.resolve().then(() => console.log('3'));
(async () => {
  console.log('4');
  await null;
  console.log('5');
})();
console.log('6');`,
      answer: ['1', '4', '6', '3', '5', '2'],
      why: '1 prints. The timer is scheduled (macrotask). The promise callback is queued (microtask). The async function runs synchronously, so 4 prints, then await hands the rest (5) to the microtask queue. 6 prints. Stack empty → microtasks in order: 3 then 5. Finally the timer: 2.',
    },
    dos: ['Use promises/async-await freely. They are exactly what the microtask queue is for.', 'Use setImmediate (or a macrotask) when you need to let I/O and timers breathe between chunks of work.', 'Prefer queueMicrotask() or promises over process.nextTick unless you really need to run before them.'],
    donts: ['Don’t recursively schedule microtasks or nextTicks forever: timers and I/O are starved.', 'Don’t expect setTimeout(fn, 0) to beat a promise. It never will.', 'Don’t forget await in front of async calls inside loops. The rest of the code won’t wait.'],
    remember: ['Sync → nextTick → promises → timers', 'Drain until empty', 'await = split into microtasks', 'Starvation is real'],
  },

  /* ------------------------------------------------------------ */
  {
    id: 'macrotask', group: 'runtime', icon: '🔄', name: 'Macrotask Queue & the Event Loop', short: 'Macrotasks', color: '#f5c542',
    tagline: 'Timers, I/O and events, taken one at a time by the event loop.',
    analogy: 'A single checkout lane at a shop. Customers (macrotasks) are served one at a time, in order. After each customer, the cashier clears any quick “priority” items (microtasks) before calling the next one.',
    plain: [
      '**What goes in:** setTimeout / setInterval callbacks, I/O completions (file read finished, network data arrived), setImmediate callbacks, close events.',
      '**The event loop is the manager.** When the call stack is empty it takes the next callback and pushes it onto the stack. That is how a single thread handles thousands of connections.',
      '**One macrotask per turn.** After it, Node drains the microtask queue (nextTick, then promises) before taking the next one (Node 11+).',
      '**libuv does the waiting.** Timers, sockets and file reads are handled by the OS and a small thread pool. Only the callbacks come back to your thread.',
      '**The loop moves through phases:** timers → pending → poll (I/O) → check (setImmediate) → close.',
      '**setTimeout(fn, 100) means “at least 100 ms”.** It runs when the timer is due and the stack is free, not exactly on time.',
    ],
    code: {
      title: 'setImmediate vs setTimeout inside an I/O callback',
      src: `const fs = require('fs');
fs.readFile(__filename, () => {
  setTimeout(() => console.log('timeout'), 0);
  setImmediate(() => console.log('immediate'));
  process.nextTick(() => console.log('nextTick'));
});`,
      out: ['nextTick', 'immediate', 'timeout'],
      note: 'After poll (I/O) comes the check phase, so setImmediate runs before the loop wraps around to timers. nextTick runs first because it is a microtask.',
    },
    predict: {
      q: 'T1 schedules a promise. Does M1 print before or after T2?',
      src: `setTimeout(() => {
  console.log('T1');
  Promise.resolve().then(() => console.log('M1'));
}, 0);
setTimeout(() => console.log('T2'), 0);
console.log('sync');`,
      answer: ['sync', 'T1', 'M1', 'T2'],
      why: 'sync runs first. T1 and T2 are both macrotasks. The loop takes T1 only. When T1 ends, microtasks are drained, so M1 runs before the loop takes T2.',
    },
    dos: ['Split big jobs into chunks and yield with setImmediate so other requests get a turn.', 'Use worker_threads for CPU-bound work like image processing or heavy parsing.', 'Use async APIs (fs.promises, streams) rather than their *Sync versions on servers.'],
    donts: ['Don’t use readFileSync, JSON.parse of huge data or tight loops inside request handlers.', 'Don’t rely on exact timer precision. Timers are a minimum delay.', 'Don’t assume setTimeout vs setImmediate order from the main module. It can vary. Inside an I/O callback it is fixed.'],
    remember: ['Stack empty → loop takes ONE macrotask', 'Microtasks drain between tasks', 'Phases: timers · poll · check', 'Never block the loop'],
  },

  /* ------------------------------------------------------------ */
  {
    id: 'events', group: 'runtime', icon: '📣', name: 'Events & EventEmitter', short: 'Events', color: '#3ddc84',
    tagline: 'Announce that something happened. Anyone who cares can react.',
    analogy: 'A radio station. It broadcasts without knowing who is tuned in. Listeners can tune in or out any time, and the station just keeps broadcasting.',
    plain: [
      '**EventEmitter** (require(\'events\')) is Node’s built-in observer pattern: emitter.on(name, fn) subscribes, emitter.emit(name, …args) announces.',
      '**Listeners run synchronously**, in the order they were added, before emit() returns. Emitting is not asynchronous by itself.',
      '**once() / off():** once runs a listener a single time. off (removeListener) unsubscribes.',
      '**Arguments are passed through:** emit(\'order\', { id: 7 }) calls every listener with that object.',
      '**The \'error\' event is special.** Emitting \'error\' without a listener throws and can crash the process.',
      '**Much of Node is an EventEmitter:** http servers, streams, sockets, child processes, process. Extend it to make your own.',
    ],
    code: {
      title: 'A small order system',
      src: `const { EventEmitter } = require('events');
const orders = new EventEmitter();

orders.on('created', (o) => console.log('email for', o.id));
orders.on('created', (o) => console.log('reserve stock for', o.id));
orders.once('created', (o) => console.log('first order ever!', o.id));
orders.on('error', (e) => console.error('failed:', e.message));

orders.emit('created', { id: 1 });
orders.emit('created', { id: 2 });
orders.emit('error', new Error('card declined'));`,
      out: ['email for 1', 'reserve stock for 1', 'first order ever! 1', 'email for 2', 'reserve stock for 2', 'failed: card declined'],
      note: 'Registration order decides call order. The once() listener is gone after the first emit. The error event is handled because a listener exists.',
    },
    predict: {
      q: 'Is emit() asynchronous? Predict the order.',
      src: `const { EventEmitter } = require('events');
const e = new EventEmitter();
e.on('hi', () => console.log('A'));
e.on('hi', () => console.log('B'));
console.log('start');
e.emit('hi');
console.log('end');`,
      answer: ['start', 'A', 'B', 'end'],
      why: 'emit() calls every listener right away, in order, and only then returns. “end” prints after A and B. If you need async delivery, wrap the work in setImmediate or a promise inside the listener.',
    },
    dos: ['Always add an \'error\' listener to emitters that can fail (streams, sockets, your own).', 'Remove listeners you no longer need (off) so objects can be garbage-collected.', 'Document your event names and payload shapes, just like function parameters.'],
    donts: ['Don’t add listeners inside a loop or per request on a long-lived emitter: you get the “MaxListenersExceededWarning” leak.', 'Don’t do slow synchronous work inside a listener. It blocks emit() and its caller.', 'Don’t use events when a plain function call or a promise is clearer.'],
    remember: ['on = subscribe, emit = announce', 'Sync, in registration order', 'Always handle \'error\'', 'Streams & servers are emitters'],
  },

  /* ------------------------------------------------------------ */
  {
    id: 'modules', group: 'core', icon: '📦', name: 'Modules: require, import & the cache', short: 'Modules', color: '#4cc9f0',
    tagline: 'How Node splits code into files, finds them, and loads each one only once.',
    analogy: 'A library with a lending desk. Each book (file) keeps its pages private. You ask the desk for a book by name; the first time it fetches it from the shelf, afterwards it hands you the same copy that is already out.',
    plain: [
      '**Every file is a module** with its own scope. Variables are private unless you put them on module.exports (CommonJS) or use export (ESM).',
      '**require(name) resolves in order:** built-in modules (fs, path…), then relative paths (./x, ../x), then node_modules folders going up the tree.',
      '**Modules run once and are cached** in require.cache. Every later require returns the same object, so a module is effectively a singleton (handy for a DB connection).',
      '**Circular requires** give the second file an incomplete exports object. Avoid them by extracting shared code or requiring inside the function.',
      '**CommonJS vs ESM:** require is synchronous and dynamic. import is static (analysed before running), supports top-level await and tree shaking. Set "type": "module" in package.json to use ESM in .js files.',
      '**Use the node: prefix** for built-ins (import fs from "node:fs") to make it obvious they are not npm packages.',
    ],
    code: {
      title: 'Same module, two syntaxes',
      src: `// math.cjs  (CommonJS)
const add = (a, b) => a + b;
module.exports = { add };

// main.cjs
const { add } = require('./math.cjs');
console.log(add(2, 3));

// math.mjs  (ES module)
export const add = (a, b) => a + b;

// main.mjs
import { add } from './math.mjs';
console.log(add(2, 3));`,
      out: ['5', '5'],
      note: 'Both print 5. In ESM there is no __dirname; use import.meta.url instead.',
    },
    predict: {
      q: 'counter.js does `let n = 0; module.exports = () => ++n;`. Two different files each call `require("./counter")()` once. What do they get?',
      src: `// counter.js
let n = 0;
module.exports = () => ++n;

// a.js
console.log(require('./counter')());
// b.js (loaded after a.js in the same process)
console.log(require('./counter')());`,
      answer: ['1', '2'],
      why: 'counter.js ran only once and was cached, so both files share the same n. The second call continues from 1. This is why modules behave like singletons.',
    },
    dos: ['Keep one responsibility per module and export a small, clear API.', 'Use the node: prefix for built-ins.', 'Share long-lived things (db pool, config) by exporting one instance from a module.', 'Pick one module system per package and stick to it.'],
    donts: ['Don’t create circular dependencies; extract the shared part instead.', 'Don’t mutate require.cache in app code.', 'Don’t mix assumptions: __dirname and require don’t exist in ESM by default.', 'Don’t require inside hot loops. Load at the top unless you need lazy loading.'],
    remember: ['One file = one scope', 'Run once, cached', 'Resolve: built-in → path → node_modules', 'ESM is static, CJS is dynamic'],
  },

  /* ------------------------------------------------------------ */
  {
    id: 'streams', group: 'core', icon: '🌊', name: 'Streams, Buffers & Backpressure', short: 'Streams', color: '#3ddc84',
    tagline: 'Process big data a chunk at a time instead of loading it all into memory.',
    analogy: 'Water through a pipe versus carrying a whole lake in a bucket. You only ever hold the water that is in the pipe right now. If the sink is slow, you close the tap a little (backpressure).',
    plain: [
      '**Four kinds:** Readable (source), Writable (destination), Duplex (both, like a socket) and Transform (changes data on the way, like gzip).',
      '**Chunks, not files.** Data arrives in pieces (64 KB for fs streams), so memory use stays small even for multi-GB files.',
      '**pipe / pipeline connect them.** Prefer stream.pipeline(): it forwards errors and destroys every stream when one fails, which pipe() does not.',
      '**Backpressure:** write() returns false when the writable’s buffer (highWaterMark) is full. The source must pause until “drain”. pipe/pipeline handle this automatically.',
      '**Buffers are raw bytes** (Buffer.from, buf.toString). Streams emit Buffers unless you call setEncoding.',
      '**Streams are EventEmitters:** data, end, error, finish, drain. Remember to handle “error”.',
    ],
    code: {
      title: 'Compress a huge file without loading it',
      src: `const fs = require('node:fs');
const zlib = require('node:zlib');
const { pipeline } = require('node:stream/promises');

await pipeline(
  fs.createReadStream('big.log'),
  zlib.createGzip(),
  fs.createWriteStream('big.log.gz'),
);
console.log('done');`,
      out: ['done'],
      note: 'A 5 GB log compresses using roughly the same small amount of memory as a 5 MB one. Serving a file in an HTTP response works the same way: createReadStream(file).pipe(res).',
    },
    predict: {
      q: 'You loop over a million rows calling `writable.write(row)` and ignore its return value, while the destination is slow. What happens to memory?',
      src: `for (const row of rows) {
  out.write(row);   // return value ignored
}`,
      answer: ['write() returns false', 'data piles up in memory', 'memory grows until crash'],
      why: 'Each write is accepted and buffered even after the highWaterMark is reached, so the process keeps queuing data faster than the destination drains it. Respect the return value (wait for “drain”), or use pipeline / for await…of with stream.Readable.',
    },
    dos: ['Use streams for files, uploads, downloads, logs, CSV/JSON lines and proxying.', 'Use stream.pipeline (or stream/promises) so errors are handled and resources are closed.', 'Respect backpressure: if write() is false, wait for “drain”.', 'Use for await (const chunk of readable) for readable code.'],
    donts: ['Don’t fs.readFile big files inside request handlers.', 'Don’t forget error handlers on every stream.', 'Don’t ignore write()’s return value.', 'Don’t concatenate chunks into one string/Buffer if you only need to forward them.'],
    remember: ['Chunks, not whole files', 'pipeline > pipe', 'write() false = pause', 'Buffer = bytes'],
  },

  /* ------------------------------------------------------------ */
  {
    id: 'workers', group: 'core', icon: '🧵', name: 'Worker Threads, Cluster & Child Processes', short: 'Threads & Cluster', color: '#b57bff',
    tagline: 'How to use more than one CPU core without freezing the event loop.',
    analogy: 'A restaurant with one chef at the pass. If he spends ten minutes carving one huge roast, every other order waits. Fix: a prep cook for heavy jobs (worker thread), or open more kitchens, one per stove (cluster).',
    plain: [
      '**Async I/O is not the problem.** Waiting on a DB or network does not block the loop. CPU work (hashing, image resize, big JSON, loops) does.',
      '**worker_threads** run JS in a separate thread with its own V8 and event loop. Communicate with postMessage; share memory only through SharedArrayBuffer.',
      '**cluster** forks full Node processes (one per core) that share a server port. Great for throughput and resilience, but no shared memory between workers.',
      '**child_process** (spawn, execFile, fork) runs another program or script and talks over pipes/IPC: ffmpeg, git, Python…',
      '**A worker pool** (e.g. piscina) is better than creating a thread per request; starting one has a cost.',
      '**In containers/Kubernetes** you usually run one process per container and scale containers instead of using cluster.',
    ],
    code: {
      title: 'Offload CPU work to a worker thread',
      src: `// main.js
const { Worker } = require('node:worker_threads');
function hash(data) {
  return new Promise((resolve, reject) => {
    const w = new Worker('./hash-worker.js', { workerData: data });
    w.once('message', resolve);
    w.once('error', reject);
  });
}
console.log(await hash('hello'));

// hash-worker.js
const { parentPort, workerData } = require('node:worker_threads');
parentPort.postMessage(heavyHash(workerData));`,
      out: ['2cf24dba5fb0a30e…'],
      note: 'While the worker computes, the main thread keeps answering other requests. Wrap it in a pool in real apps.',
    },
    predict: {
      q: 'A route runs `for (let i = 0; i < 5e9; i++) {}` inside the handler. A health-check request arrives one second later. When is it answered?',
      src: `app.get('/slow', (req, res) => {
  for (let i = 0; i < 5e9; i++) {}
  res.send('done');
});
app.get('/health', (req, res) => res.send('ok'));`,
      answer: ['/slow loop finishes', '/slow replied', '/health answered'],
      why: 'The loop holds the call stack, so the event loop cannot take /health from the queue. It is answered only after /slow finishes, and your load balancer may already have marked the server dead. Move the loop to a worker thread.',
    },
    dos: ['Measure first: confirm the loop is blocked (event-loop lag, profiler).', 'Reuse workers with a pool.', 'Use cluster, PM2 or multiple containers to use every core.', 'Handle worker “error” and “exit” events.'],
    donts: ['Don’t use worker threads for I/O waits; async already handles that.', 'Don’t keep session data in a cluster worker’s memory (other workers can’t see it). Use Redis or a DB.', 'Don’t spawn a thread/process per request.', 'Don’t run sync APIs (execSync, readFileSync, crypto.pbkdf2Sync) in handlers.'],
    remember: ['CPU work blocks the loop', 'Worker thread = offload', 'Cluster = one process per core', 'Pool, don’t spawn per request'],
  },

  /* ------------------------------------------------------------ */
  {
    id: 'errors', group: 'core', icon: '🛟', name: 'Error Handling & Graceful Shutdown', short: 'Errors & Shutdown', color: '#ff4d5e',
    tagline: 'Catch what you can, crash cleanly when you can’t, and always close the door politely.',
    analogy: 'A fire drill. Small spills get mopped up on the spot (try/catch). A real fire means everyone leaves in an orderly way (graceful shutdown), and the building manager (PM2, Docker) reopens with a fresh floor.',
    plain: [
      '**Operational errors** (bad input, DB down, timeouts) are expected: handle them and return a proper response. **Programmer errors** (undefined is not a function) are bugs: fix them.',
      '**Sync code:** try / catch. **Callbacks:** the error-first style, cb(err, data). **Promises:** .catch() or await in try / catch. A throw inside a callback is NOT caught by an outer try.',
      '**Throw Error objects** (or subclasses with a code/status), never plain strings, so you keep a stack trace.',
      '**Express:** a middleware with four arguments (err, req, res, next) is the central error handler. In Express 4 forward async errors with next(err).',
      '**unhandledRejection / uncaughtException** are last-resort hooks: log, then exit. The process may be in a bad state.',
      '**Graceful shutdown:** on SIGTERM / SIGINT, stop accepting connections, finish in-flight work, close DB and queues, then exit. Add a timeout.',
    ],
    code: {
      title: 'Central handler + graceful shutdown',
      src: `app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message });
});

const server = app.listen(3000);

process.on('unhandledRejection', (e) => { console.error(e); process.exit(1); });

function shutdown(signal) {
  console.log(signal + ' received');
  server.close(async () => {
    await db.end();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT',  () => shutdown('SIGINT'));`,
      out: ['SIGTERM received'],
      note: 'server.close() stops new connections but lets active requests finish. The unref()’d timer is the safety net.',
    },
    predict: {
      q: 'Does the catch block run? Say yes or no, then reveal.',
      src: `try {
  setTimeout(() => { throw new Error('late'); }, 0);
} catch (e) {
  console.log('caught');
}`,
      answer: ['catch does NOT run', 'error is uncaught', 'process crashes'],
      why: 'The callback runs later from the event loop on a fresh call stack, after the try block has already finished. Handle errors inside the callback, or wrap the async work in a promise and await it inside try / catch.',
    },
    dos: ['Create a central error handler and use error classes with status codes.', 'Always attach .catch or await inside try/catch to promises.', 'Log with context (request id, stack).', 'Handle SIGTERM so deploys don’t drop requests; set a shutdown timeout.'],
    donts: ['Don’t swallow errors with an empty catch.', 'Don’t keep running after uncaughtException; exit and restart.', 'Don’t leak stack traces or internals to API clients.', 'Don’t throw strings or plain objects.'],
    remember: ['Operational vs programmer errors', 'try/catch can’t see the future', 'Log, then exit', 'SIGTERM → drain → exit'],
  },

  /* ------------------------------------------------------------ */
  {
    id: 'middleware', group: 'web', icon: '🧱', name: 'Middleware', short: 'Middleware', color: '#ff6fae',
    tagline: 'Small functions that every request passes through, one after another.',
    analogy: 'Airport security. You pass through check-in, ID check, baggage scan and boarding gate in order. Any stage can stop you, and each stage adds something (a stamp, a boarding pass) before you move on.',
    plain: [
      '**Signature:** (req, res, next). A middleware reads or changes req / res, then either answers or calls next() to continue.',
      '**They run in the order registered** with app.use() or in a route’s handler list. Order is part of your logic.',
      '**They share data through req.** Parsers add req.body, auth adds req.user, and so on.',
      '**Short-circuit by responding without calling next().** Auth, rate-limiting and validation use this to stop bad requests early.',
      '**Error middleware has 4 parameters** (err, req, res, next). Express skips to it when something throws or calls next(err). Register it last.',
      '**Common uses:** logging, body parsing, CORS, authentication, validation, compression, rate limiting, error handling.',
    ],
    code: {
      title: 'A tiny Express pipeline',
      src: `const express = require('express');
const app = express();

app.use((req, res, next) => {            // logger
  console.log(req.method, req.url);
  next();
});
app.use(express.json());                 // sets req.body
app.use((req, res, next) => {            // auth
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token' });
  req.user = { id: 7 };                  // pretend we verified it
  next();
});

app.get('/me', (req, res) => res.json({ user: req.user }));

app.use((err, req, res, next) => {       // error handler (4 args)
  res.status(500).json({ error: err.message });
});`,
      note: 'Request: logger → json parser → auth → /me handler. Without a token, auth answers 401 and the handler never runs.',
    },
    dos: ['Keep each middleware focused on one job.', 'Always either respond or call next(), never both and never neither (the request will hang).', 'Put generic middleware (logging, parsing, CORS) first and the error handler last.', 'Wrap async handlers (or use Express 5) so rejected promises reach the error handler.'],
    donts: ['Don’t put auth after the routes it should protect.', 'Don’t forget return before res.send() when you stop early. Otherwise next code may still run.', 'Don’t do heavy synchronous work inside middleware that runs on every request.'],
    remember: ['(req, res, next)', 'Order = execution order', 'No next() = chain stops', '4 args = error handler'],
  },

  /* ------------------------------------------------------------ */
  {
    id: 'jwt', group: 'web', icon: '🎫', name: 'Token Authentication (JWT)', short: 'JWT Auth', color: '#ff8a5b',
    tagline: 'Prove who you are on every request without sending your password again.',
    analogy: 'A festival wristband. You show ID once at the gate (login), get a tamper-proof band (token), and from then on staff just glance at the band. They don’t phone the ticket office each time.',
    plain: [
      '**Login once:** the client sends credentials, the server checks them (against a password hash) and issues a signed token.',
      '**A JWT has 3 parts**, joined by dots: header (algorithm), payload (claims such as sub, role, exp) and signature.',
      '**The signature is the trust.** It is made from header + payload using a secret (HS256) or a private key (RS256). Change one character and it no longer matches.',
      '**The client sends it on every call**, typically Authorization: Bearer <token>. A middleware verifies it and sets req.user.',
      '**Stateless:** the server needs no session store to check it. That scales nicely across many servers.',
      '**Expiry + refresh tokens:** keep access tokens short-lived (minutes). Use a longer-lived refresh token to get new ones.',
    ],
    code: {
      title: 'Sign on login, verify in middleware (jsonwebtoken)',
      src: `const jwt = require('jsonwebtoken');
const SECRET = process.env.JWT_SECRET;

app.post('/login', async (req, res) => {
  const user = await findUser(req.body.email);
  if (!user || !(await bcrypt.compare(req.body.password, user.hash)))
    return res.status(401).json({ error: 'Bad credentials' });

  const token = jwt.sign({ sub: user.id, role: user.role }, SECRET, { expiresIn: '15m' });
  res.json({ token });
});

function auth(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1];
  try {
    req.user = jwt.verify(token, SECRET);   // checks signature AND exp
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}`,
      note: 'jwt.verify throws if the signature doesn’t match or the token has expired, so the catch returns 401.',
    },
    dos: ['Use HTTPS everywhere. A stolen token works for whoever holds it.', 'Keep access tokens short (5–15 min) and use refresh tokens, stored in an httpOnly cookie.', 'Keep the secret in an environment variable, long and random. Rotate if leaked.', 'Hash passwords with bcrypt or argon2. Never store them in plain text.'],
    donts: ['Don’t put passwords or private data in the payload. It is encoded, not encrypted.', 'Don’t trust a token without verifying its signature and exp (never just decode it).', 'Don’t store long-lived tokens in localStorage if XSS is a risk. Prefer httpOnly cookies.', 'Don’t expect instant logout: a JWT stays valid until it expires unless you keep a deny-list.'],
    remember: ['header.payload.signature', 'Signed ≠ encrypted', 'Stateless verification', 'Short access + refresh token'],
  },

  /* ------------------------------------------------------------ */
  {
    id: 'cors', group: 'web', icon: '🛂', name: 'CORS', short: 'CORS', color: '#6ab4ff',
    tagline: 'Why your browser blocks calls to another origin, and how a server says “it’s fine”.',
    analogy: 'A building’s front desk. Your frontend (a visitor from another company) asks to see data inside. The desk (browser) checks with the owner (server): “Is this visitor on your list?” No note from the owner? No entry.',
    plain: [
      '**Origin = scheme + host + port.** https://app.com and https://api.com are different origins, and so are http vs https and different ports.',
      '**The browser enforces CORS,** not the server. A cross-origin response is hidden from your JS unless the server sends permission headers.',
      '**The key header:** Access-Control-Allow-Origin: https://app.com (or * for fully public APIs).',
      '**Preflight:** for “non-simple” requests (PUT/DELETE, JSON body, Authorization header) the browser first sends OPTIONS and checks Allow-Methods / Allow-Headers. Result cached by Max-Age.',
      '**Credentials (cookies):** need credentials: \'include\' on the client plus Access-Control-Allow-Credentials: true on the server, and the origin can’t be *.',
      '**It is not an API security feature.** curl, Postman and other servers ignore CORS. Still authenticate and authorize every request.',
    ],
    code: {
      title: 'Allow one origin with the cors package (or by hand)',
      src: `const cors = require('cors');

app.use(cors({
  origin: ['https://app.com'],           // who may call
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,                     // allow cookies
  maxAge: 600,                           // cache preflight 10 min
}));

// what it does for you, by hand:
// res.set('Access-Control-Allow-Origin', 'https://app.com');
// if (req.method === 'OPTIONS') return res.sendStatus(204);`,
      note: 'Put cors() before your routes (and before auth) so preflight OPTIONS requests are answered even though they carry no token.',
    },
    dos: ['List exact origins you trust instead of reflecting any Origin header.', 'Register CORS middleware before auth and routes. Preflights have no Authorization header.', 'During development, use a proxy (Vite/webpack dev server) as an alternative to loosening CORS.', 'Use Vary: Origin when the allowed origin changes per request (the cors package does).'],
    donts: ['Don’t use * together with credentials. Browsers reject it.', 'Don’t “fix” CORS by disabling it in production or by echoing every origin.', 'Don’t treat CORS as protection against attackers. It only restricts browsers.', 'Don’t debug it from the server logs alone. Open DevTools → Network to see the preflight and headers.'],
    remember: ['Browser enforces it', 'Origin = scheme + host + port', 'OPTIONS = preflight', '* ≠ credentials'],
  },

  /* ------------------------------------------------------------ */
  {
    id: 'microservices', group: 'arch', icon: '🧩', name: 'Microservices with Node.js', short: 'Microservices', color: '#c9a7ff',
    tagline: 'Many small Node apps, each owning one job and its own data.',
    analogy: 'A food court versus one giant restaurant kitchen. Each stall (service) has its own staff, menu and till. If the noodle stall closes, the burger stall keeps selling. Busy stalls can hire more cooks without touching the others.',
    plain: [
      '**One service = one business capability** (users, orders, payments) with its own code, deploy and database.',
      '**Node fits well:** small start-up time, lightweight, great at I/O-heavy work such as gateways and APIs. Use worker_threads for CPU-heavy parts.',
      '**API gateway:** one entry point for clients that handles auth, rate limiting and routing to the right service.',
      '**Sync communication** (HTTP/REST, gRPC): ask and wait. Simple, but couples services at runtime. Add timeouts, retries and circuit breakers.',
      '**Async communication** (RabbitMQ, Kafka, SQS): publish events, consumers react on their own time. Better isolation, but eventual consistency.',
      '**Database per service:** no sharing tables. Other services get data through APIs or events.',
      '**The price:** network failures, distributed tracing, versioning and many deployments. Start with a well-structured monolith unless you feel the pain.',
    ],
    code: {
      title: 'Gateway + event publishing (sketch)',
      src: `// gateway.js: route by path
const { createProxyMiddleware } = require('http-proxy-middleware');
app.use('/orders', auth, createProxyMiddleware({ target: 'http://orders:3002' }));
app.use('/users',  auth, createProxyMiddleware({ target: 'http://users:3001' }));

// orders-service: save, then announce
app.post('/orders', async (req, res) => {
  const order = await db.orders.insert(req.body);
  await broker.publish('order.created', order);   // RabbitMQ / Kafka
  res.status(201).json({ id: order.id });         // don't wait for payments
});

// payments-service: react on its own time
broker.subscribe('order.created', async (order) => {
  await chargeCard(order);
});`,
      note: 'Orders replies 201 immediately. Payments and Notifications consume the event later. If Payments is down, the event waits in the broker.',
    },
    dos: ['Draw service boundaries around business capabilities, not technical layers.', 'Set timeouts and retries (with back-off) on every network call, and use circuit breakers.', 'Make consumers idempotent. Events can be delivered more than once.', 'Add health checks, centralized logs and trace IDs from day one.'],
    donts: ['Don’t split too early. Many tiny services with one team is a distributed monolith.', 'Don’t share a database between services.', 'Don’t chain many synchronous calls (A→B→C→D). Latency and failures multiply.', 'Don’t forget that “one transaction” across services now needs patterns like sagas.'],
    remember: ['One service, one job, one DB', 'Gateway = front door', 'Sync = ask, async = announce', 'Isolation costs complexity'],
  },
];

export const ORDER = [
  { n: '1', label: 'Synchronous code', note: 'everything on the call stack, top to bottom', color: '#4cc9f0' },
  { n: '2', label: 'process.nextTick', note: 'Node’s own queue, before promises', color: '#ff6fae' },
  { n: '3', label: 'Promise / await / queueMicrotask', note: 'whole microtask queue drained', color: '#b57bff' },
  { n: '4', label: 'One macrotask', note: 'timer · I/O · setImmediate · close', color: '#f5c542' },
  { n: '5', label: 'Repeat from 2', note: 'microtasks again, then the next macrotask', color: '#3ddc84' },
];
