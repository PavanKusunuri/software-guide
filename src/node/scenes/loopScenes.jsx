import { C, Box, Note, clamp } from '../../arch/engine.jsx';
import { runtimeScene, it } from '../runtime.jsx';

const IDLE = ['Waiting for work…', C.grey];
const BUSY = ['Script is running on the stack', C.cyan];
const frame = (o) => ({ at: 0, ...o });

/* =====================================================
   1 · CALL STACK
   ===================================================== */
const sk = {
  main: it('main', 'main()', C.cyan), a: it('a', 'a()', C.cyan), b: it('b', 'b()', C.cyan), c: it('c', 'c()', C.cyan),
  log: it('log', "console.log('C')", C.green),
};
const fOver = (k) => Array.from({ length: k }, (_, i) => it(`f${i}`, 'f()', i === 9 ? C.red : C.cyan));

export const callstack = runtimeScene({
  code: ['function c() { console.log(\'C\') }', 'function b() { c() }', 'function a() { b() }', '', 'a();'],
  steps: [
    { title: 'One stack, one thing at a time', text: 'JavaScript has a single call stack: a pile of “what am I in the middle of?” notes. Only the function on top is running. Everything else waits underneath.',
      frames: [frame({ loop: IDLE, pills: [[406, 280, 'empty stack = idle', C.cyan]] })] },
    { title: 'The file starts running', text: 'Node wraps your script in one big frame, main(). It sits at the bottom until the whole file has finished.',
      frames: [frame({ line: 4, stack: [sk.main], loop: BUSY, hot: 'stack' })] },
    { title: 'a() is called → push', text: 'Calling a function pushes a new frame on top. Now a() is the one running, and main() is paused underneath it.',
      frames: [frame({ line: 2, stack: [sk.main, sk.a], loop: BUSY, hot: 'stack' })] },
    { title: 'b() then c() → push, push', text: 'a() calls b(), and b() calls c(). Each call stacks on top of the previous one. The stack is now 4 frames deep.',
      frames: [frame({ line: 1, stack: [sk.main, sk.a, sk.b], loop: BUSY, hot: 'stack' }), frame({ at: 0.5, line: 0, stack: [sk.main, sk.a, sk.b, sk.c] })] },
    { title: 'console.log runs on top', text: 'console.log is a function too, so it gets a frame, prints C, and is done in a blink.',
      frames: [frame({ line: 0, stack: [sk.main, sk.a, sk.b, sk.c, sk.log], loop: BUSY, hot: 'stack' }), frame({ at: 0.45, line: 0, stack: [sk.main, sk.a, sk.b, sk.c, sk.log], logs: ['C'], loop: BUSY, hot: 'stack' })] },
    { title: 'Return → pop (last in, first out)', text: 'When a function returns, its frame is popped. The most recent call always finishes first: c, then b, then a, then main.', dur: 7,
      frames: [
        frame({ line: 0, stack: [sk.main, sk.a, sk.b, sk.c], logs: ['C'], loop: BUSY, hot: 'stack' }),
        frame({ at: 0.22, line: 1, stack: [sk.main, sk.a, sk.b], logs: ['C'], loop: BUSY, hot: 'stack' }),
        frame({ at: 0.44, line: 2, stack: [sk.main, sk.a], logs: ['C'], loop: BUSY, hot: 'stack' }),
        frame({ at: 0.66, line: 4, stack: [sk.main], logs: ['C'], loop: BUSY, hot: 'stack' }),
        frame({ at: 0.86, line: -1, stack: [], logs: ['C'], loop: ['Stack is empty ✓', C.green], loopSub: 'Only now can the event loop hand over queued callbacks.' }),
      ] },
    { title: 'Stack overflow: too deep', text: 'A function that keeps calling itself never returns, so frames keep piling up. The stack has a size limit, and Node throws RangeError: Maximum call stack size exceeded.', dur: 8,
      code: ['function f() {', '  f(); // never returns', '}', '', 'f();'],
      frames: [
        frame({ line: 4, stack: fOver(1), loop: BUSY, hot: 'stack' }),
        ...Array.from({ length: 9 }, (_, i) => frame({ at: 0.08 + i * 0.07, line: 1, stack: fOver(i + 2), loop: BUSY, hot: 'stack' })),
        frame({ at: 0.78, line: 1, stack: fOver(10), loop: ['RangeError: stack overflow 💥', C.red], loopSub: 'Maximum call stack size exceeded. The process crashes unless you catch it. Add a base case!', hot: 'stack' }),
      ] },
    { title: 'Why long work freezes everything', text: 'A 10 ms timer is ready, but the stack is busy with a 3-second loop. Nothing can interrupt it: the timer must wait, and so would every other user of your server.', dur: 9,
      code: ['setTimeout(sayHi, 10);', '// heavy synchronous work:', 'const end = Date.now() + 3000;', 'while (Date.now() < end) {}', 'console.log(\'done\');'],
      frames: [
        frame({ line: 0, stack: [sk.main], loop: BUSY }),
        frame({ at: 0.12, line: 0, stack: [sk.main], apis: [it('hi', 'sayHi', C.amber, '10 ms')], loop: BUSY }),
        frame({ at: 0.28, line: 3, stack: [sk.main, it('spin', 'while(…){}', C.red)], apis: [it('hi', 'sayHi', C.amber, '10 ms')], loop: BUSY, hot: 'stack' }),
        frame({ at: 0.4, line: 3, stack: [sk.main, it('spin', 'while(…){}', C.red)], macro: [it('hi', 'sayHi', C.amber, 'ready… waiting')], loop: ['Stack busy: cannot start the timer', C.red], loopSub: 'No clicks, no requests, no timers get through. Everything waits.', hot: 'macro' }),
        frame({ at: 0.7, line: 4, stack: [sk.main, it('done', "console.log('done')", C.green)], logs: ['done'], macro: [it('hi', 'sayHi', C.amber, '3 s late 😬')], loop: ['Stack busy: cannot start the timer', C.red] }),
        frame({ at: 0.86, line: -1, stack: [], logs: ['done'], macro: [it('hi', 'sayHi', C.amber, '3 s late 😬')], loop: ['Stack empty → take the timer', C.green], hot: 'macro' }),
      ] },
    { title: 'Keep it short, keep it moving', text: 'Rule of thumb: never block the stack. Split heavy work, stream data, or push CPU-bound jobs to worker threads. When the stack is empty, the event loop gets to deliver everything that is waiting. That is the next lesson.', dur: 7,
      frames: [frame({ stack: [], loop: ['Stack empty → queues get their turn', C.green], hot: 'stack', pills: [[750, 212, 'next: the microtask queue', C.violet], [750, 334, 'then: the macrotask queue', C.amber]] })] },
  ],
});

/* =====================================================
   2 · MICROTASK QUEUE
   ===================================================== */
const mt = {
  main: it('main', 'main()', C.cyan),
  logA: it('logA', "log('A')", C.green), logB: it('logB', "log('B')", C.green),
  st: it('st', 'setTimeout()', C.cyan), pr: it('pr', 'Promise.then()', C.cyan), nt: it('nt', 'nextTick()', C.cyan),
  t: it('t', 'timeout', C.amber, 'callback'),
  then1: it('then1', 'then 1', C.violet, 'promise'), then2: it('then2', 'then 2', C.violet, 'promise'),
  tick: it('tick', 'tick', C.pink, 'nextTick'),
  logT: it('logT', "log('tick')", C.green), log1: it('log1', "log('then 1')", C.green), log2: it('log2', "log('then 2')", C.green), logTO: it('logTO', "log('timeout')", C.green),
};
const MCODE = ['const log = console.log;', "log('A');", "setTimeout(() => log('timeout'), 0);", 'Promise.resolve()', "  .then(() => log('then 1'))", "  .then(() => log('then 2'));", "process.nextTick(() => log('tick'));", "log('B');"];
const mq = (id, n) => it(id, 'loop()', C.violet, `microtask ${n}`);

export const microtask = runtimeScene({
  code: MCODE,
  steps: [
    { title: 'Two waiting lines', text: 'Finished async work waits in a queue. There are two: the microtask queue (promise callbacks, queueMicrotask, await, process.nextTick) and the macrotask queue (timers, I/O). Microtasks are the VIP lane.',
      frames: [frame({ loop: IDLE, pills: [[750, 212, 'promises · await · queueMicrotask · nextTick', C.violet], [750, 334, 'timers · I/O · events (next lesson)', C.amber]] })] },
    { title: 'Sync code runs first', text: 'Node runs the script top to bottom. log(“A”) is plain synchronous code, so it prints straight away.',
      frames: [frame({ line: 1, stack: [mt.main, mt.logA], loop: BUSY, hot: 'stack' }), frame({ at: 0.5, line: 1, stack: [mt.main, mt.logA], logs: ['A'], loop: BUSY, hot: 'stack' })] },
    { title: 'setTimeout → macrotask', text: 'setTimeout hands the callback to Node’s timer. After 0 ms it is not run: it joins the back of the macrotask queue and waits for the stack to clear.',
      frames: [
        frame({ line: 2, stack: [mt.main, mt.st], logs: ['A'], loop: BUSY, hot: 'stack' }),
        frame({ at: 0.3, line: 2, stack: [mt.main], apis: [mt.t], logs: ['A'], loop: BUSY, hot: 'apis' }),
        frame({ at: 0.65, line: 2, stack: [mt.main], macro: [mt.t], logs: ['A'], loop: BUSY, hot: 'macro' }),
      ] },
    { title: '.then() → microtask', text: 'The promise is already resolved, so its first .then() callback goes straight into the microtask queue. “then 2” is not queued yet: it only exists once “then 1” finishes.',
      frames: [
        frame({ line: 3, stack: [mt.main, mt.pr], macro: [mt.t], logs: ['A'], loop: BUSY, hot: 'stack' }),
        frame({ at: 0.45, line: 4, stack: [mt.main], micro: [mt.then1], macro: [mt.t], logs: ['A'], loop: BUSY, hot: 'micro' }),
      ] },
    { title: 'process.nextTick → front of the VIP lane', text: 'process.nextTick is a Node special: its callbacks run before promise microtasks. The queue is now: tick, then 1.',
      frames: [
        frame({ line: 6, stack: [mt.main, mt.nt], micro: [mt.then1], macro: [mt.t], logs: ['A'], loop: BUSY, hot: 'stack' }),
        frame({ at: 0.45, line: 6, stack: [mt.main], micro: [mt.tick, mt.then1], macro: [mt.t], logs: ['A'], loop: BUSY, hot: 'micro', pills: [[750, 160, 'nextTick cuts in line', C.pink]] }),
      ] },
    { title: 'Last line, then the stack empties', text: 'log(“B”) prints. The script is finished, main() pops off, and the stack is empty. Only now does the event loop look at the queues, and it checks microtasks first.',
      frames: [
        frame({ line: 7, stack: [mt.main, mt.logB], micro: [mt.tick, mt.then1], macro: [mt.t], logs: ['A'], loop: BUSY, hot: 'stack' }),
        frame({ at: 0.4, line: 7, stack: [mt.main, mt.logB], micro: [mt.tick, mt.then1], macro: [mt.t], logs: ['A', 'B'], loop: BUSY, hot: 'stack' }),
        frame({ at: 0.75, line: -1, stack: [], micro: [mt.tick, mt.then1], macro: [mt.t], logs: ['A', 'B'], loop: ['Stack empty → drain microtasks', C.violet], loopSub: 'The macrotask queue has to wait until the VIP lane is completely empty.', hot: 'micro' }),
      ] },
    { title: 'nextTick runs first', text: 'The front item moves to the stack and runs: “tick” prints. process.nextTick always beats promise callbacks.',
      frames: [
        frame({ line: 6, stack: [mt.tick], micro: [mt.then1], macro: [mt.t], logs: ['A', 'B'], loop: ['Draining microtasks', C.violet], hot: 'micro' }),
        frame({ at: 0.4, line: 6, stack: [mt.tick, mt.logT], micro: [mt.then1], macro: [mt.t], logs: ['A', 'B', 'tick'], loop: ['Draining microtasks', C.violet], hot: 'stack' }),
        frame({ at: 0.8, line: -1, stack: [], micro: [mt.then1], macro: [mt.t], logs: ['A', 'B', 'tick'], loop: ['Draining microtasks', C.violet], hot: 'micro' }),
      ] },
    { title: 'then 1 runs → queues then 2', text: '“then 1” prints, and when it returns, the promise resolves and “then 2” joins the microtask queue. The queue is still not empty, so the loop keeps draining.',
      frames: [
        frame({ line: 4, stack: [mt.then1], micro: [], macro: [mt.t], logs: ['A', 'B', 'tick'], loop: ['Draining microtasks', C.violet], hot: 'micro' }),
        frame({ at: 0.3, line: 4, stack: [mt.then1, mt.log1], macro: [mt.t], logs: ['A', 'B', 'tick', 'then 1'], loop: ['Draining microtasks', C.violet], hot: 'stack' }),
        frame({ at: 0.65, line: 5, stack: [mt.then1], micro: [mt.then2], macro: [mt.t], logs: ['A', 'B', 'tick', 'then 1'], loop: ['Draining microtasks', C.violet], hot: 'micro' }),
      ] },
    { title: 'then 2 runs, the VIP lane is empty', text: 'Even though “then 2” was added later, it still runs before the timer. Microtasks added while draining are drained in the same go.',
      frames: [
        frame({ line: 5, stack: [mt.then2], macro: [mt.t], logs: ['A', 'B', 'tick', 'then 1'], loop: ['Draining microtasks', C.violet], hot: 'micro' }),
        frame({ at: 0.35, line: 5, stack: [mt.then2, mt.log2], macro: [mt.t], logs: ['A', 'B', 'tick', 'then 1', 'then 2'], loop: ['Draining microtasks', C.violet], hot: 'stack' }),
        frame({ at: 0.75, line: -1, stack: [], macro: [mt.t], logs: ['A', 'B', 'tick', 'then 1', 'then 2'], loop: ['Microtasks empty ✓', C.green], loopSub: 'Now the loop may take one macrotask.', hot: 'macro' }),
      ] },
    { title: 'Finally, the timer', text: 'Only when every microtask is done does the timer callback get its turn. Final order: A, B, tick, then 1, then 2, timeout. Even a 0 ms timer comes last.',
      frames: [
        frame({ line: 2, stack: [mt.t], macro: [], logs: ['A', 'B', 'tick', 'then 1', 'then 2'], loop: ['Take next macrotask', C.amber], hot: 'macro' }),
        frame({ at: 0.45, line: 2, stack: [mt.t, mt.logTO], logs: ['A', 'B', 'tick', 'then 1', 'then 2', 'timeout'], loop: ['Take next macrotask', C.amber], hot: 'stack' }),
      ] },
    { title: 'Danger: starving the loop', text: 'The loop drains microtasks until the queue is empty. If every microtask schedules another one, it never is, and the waiting timer (and all I/O) is starved forever. Never loop with microtasks.', dur: 8,
      code: ['function loop() {', '  queueMicrotask(loop);', '}', '', 'loop();'],
      frames: [
        frame({ line: 4, stack: [mq('q0', 0)], macro: [mt.t], loop: BUSY, hot: 'stack' }),
        frame({ at: 0.2, line: 1, stack: [mq('q0', 0)], micro: [mq('q1', 1)], macro: [mt.t], loop: ['Draining microtasks…', C.violet], hot: 'micro' }),
        frame({ at: 0.4, line: 1, stack: [mq('q1', 1)], micro: [mq('q2', 2)], macro: [mt.t], loop: ['Draining microtasks…', C.violet], hot: 'micro' }),
        frame({ at: 0.6, line: 1, stack: [mq('q2', 2)], micro: [mq('q3', 3)], macro: [mt.t], loop: ['Never empty → timer starved 🥶', C.red], loopSub: 'The timeout callback can wait forever. Use setImmediate to yield.', hot: 'micro' }),
        frame({ at: 0.8, line: 1, stack: [mq('q3', 3)], micro: [mq('q4', 4)], macro: [mt.t], loop: ['Never empty → timer starved 🥶', C.red], loopSub: 'The timeout callback can wait forever. Use setImmediate to yield.', hot: 'micro' }),
      ] },
  ],
});

/* =====================================================
   3 · MACROTASK QUEUE + event loop phases
   ===================================================== */
const mk = {
  main: it('main', 'main()', C.cyan),
  st1: it('st1', 'setTimeout()', C.cyan), st2: it('st2', 'setTimeout()', C.cyan),
  logS: it('logS', "log('sync')", C.green),
  t1: it('t1', 'T1', C.amber, 'timer cb'), t2: it('t2', 'T2', C.amber, 'timer cb'),
  logT1: it('logT1', "log('T1')", C.green), logT2: it('logT2', "log('T2')", C.green), logM1: it('logM1', "log('M1')", C.green),
  pr: it('pr', 'Promise.then()', C.cyan), m1: it('m1', 'M1', C.violet, 'promise'),
};
const KCODE = ['const log = console.log;', "const m1 = () => log('M1');", 'setTimeout(() => {', "  log('T1');", '  Promise.resolve().then(m1);', '}, 0);', "setTimeout(() => log('T2'), 0);", "log('sync');"];
const WAIT = ['Draining microtasks', C.violet];

const PHASES = [
  { id: 'timers', label: 'timers', sub: 'setTimeout · setInterval', color: C.amber },
  { id: 'pending', label: 'pending callbacks', sub: 'some system / TCP errors', color: C.grey },
  { id: 'poll', label: 'poll', sub: 'I/O: files, sockets, network', color: C.cyan },
  { id: 'check', label: 'check', sub: 'setImmediate callbacks', color: C.green },
  { id: 'close', label: 'close callbacks', sub: "socket.on('close')", color: C.pink },
];
const RX = 345;
const RY = 175;
const CX = 500;
const CY = 292;
const angleOf = (i) => ((-90 + i * 72) * Math.PI) / 180;

function Phases({ p }) {
  const lap = clamp(p / 1.02);
  const a = -90 + lap * 360;
  const ar = (a * Math.PI) / 180;
  const active = Math.round((((a + 90) % 360) + 360) % 360 / 72) % 5;
  const dx = CX + RX * Math.cos(ar);
  const dy = CY + RY * Math.sin(ar);
  return (
    <g>
      <ellipse cx={CX} cy={CY} rx={RX} ry={RY} fill="none" stroke={C.cyan} strokeOpacity=".4" strokeWidth="2.5" strokeDasharray="7 8" className="ax-flow" />
      {PHASES.map((ph, i) => (
        <Box key={ph.id} x={CX + RX * Math.cos(angleOf(i))} y={CY + RY * Math.sin(angleOf(i))} w={206} h={62} label={`${i + 1}. ${ph.label}`} sub={ph.sub} color={ph.color} hot={active === i} dim={active !== i && false} />
      ))}
      <g style={{ filter: `drop-shadow(0 0 10px ${C.cyan})` }}>
        <circle cx={dx} cy={dy} r="11" fill={C.cyan} opacity=".25" />
        <circle cx={dx} cy={dy} r="6" fill="#fff" />
      </g>
      <text x={CX} y={CY - 24} textAnchor="middle" fontSize="40">🔄</text>
      <text x={CX} y={CY + 10} textAnchor="middle" fontSize="16" fontWeight="800" fill="#f4f6fb">one lap = one “tick”</text>
      <text x={CX} y={CY + 34} textAnchor="middle" fontSize="12.5" fill={C.violet} fontWeight="700">⚡ after EVERY callback: nextTick + promises drain</text>
      <text x={CX} y={CY + 54} textAnchor="middle" fontSize="12" fill="#9aa4b8">poll waits here for I/O when there is nothing else to do</text>
      <Note x={CX} y={540} size={12.5} color="#6f7b92">Inside an I/O callback, setImmediate (check) always beats setTimeout. From the main module the order can vary.</Note>
    </g>
  );
}

export const macrotask = runtimeScene({
  code: KCODE,
  steps: [
    { title: 'What is a macrotask?', text: 'Each timer callback, I/O completion, setImmediate callback or UI event is one macrotask. The event loop takes one at a time. Between each, it empties the microtask queue.',
      frames: [frame({ loop: IDLE, pills: [[750, 212, 'promises & nextTick: jump the line', C.violet], [750, 334, 'setTimeout · setInterval · setImmediate · I/O', C.amber]] })] },
    { title: 'Register two timers', text: 'Two setTimeout calls hand their callbacks to Node’s timer machinery. The code does not wait: the stack is free again right away.',
      frames: [
        frame({ line: 2, stack: [mk.main, mk.st1], loop: BUSY, hot: 'stack' }),
        frame({ at: 0.2, line: 2, stack: [mk.main], apis: [mk.t1], loop: BUSY, hot: 'apis' }),
        frame({ at: 0.4, line: 6, stack: [mk.main, mk.st2], apis: [mk.t1], loop: BUSY, hot: 'stack' }),
        frame({ at: 0.6, line: 6, stack: [mk.main], apis: [mk.t1, mk.t2], loop: BUSY, hot: 'apis' }),
      ] },
    { title: 'Sync code finishes, timers expire', text: 'log(“sync”) prints and the stack empties. The 0 ms timers have expired, so both callbacks line up in the macrotask queue, in the order they were created.',
      frames: [
        frame({ line: 7, stack: [mk.main, mk.logS], apis: [mk.t1, mk.t2], loop: BUSY, hot: 'stack' }),
        frame({ at: 0.3, line: 7, stack: [mk.main, mk.logS], apis: [mk.t1, mk.t2], logs: ['sync'], loop: BUSY, hot: 'stack' }),
        frame({ at: 0.55, line: -1, stack: [], apis: [mk.t1, mk.t2], logs: ['sync'], loop: IDLE, hot: 'apis' }),
        frame({ at: 0.75, line: -1, stack: [], macro: [mk.t1, mk.t2], logs: ['sync'], loop: IDLE, hot: 'macro' }),
      ] },
    { title: 'The loop takes ONE macrotask', text: 'Stack empty, microtasks empty → the loop moves the front macrotask (T1) to the stack. T2 does not run yet: it waits for the next turn.',
      frames: [
        frame({ stack: [], macro: [mk.t1, mk.t2], logs: ['sync'], loop: ['Next macrotask, please', C.amber], hot: 'macro' }),
        frame({ at: 0.4, line: 2, stack: [mk.t1], macro: [mk.t2], logs: ['sync'], loop: ['Running T1', C.amber], hot: 'stack' }),
      ] },
    { title: 'T1 runs and schedules a promise', text: 'Inside T1, log(“T1”) prints and Promise.then(m1) puts M1 into the microtask queue. T1 finishes.',
      frames: [
        frame({ line: 3, stack: [mk.t1, mk.logT1], macro: [mk.t2], logs: ['sync'], loop: ['Running T1', C.amber], hot: 'stack' }),
        frame({ at: 0.3, line: 3, stack: [mk.t1, mk.logT1], macro: [mk.t2], logs: ['sync', 'T1'], loop: ['Running T1', C.amber], hot: 'stack' }),
        frame({ at: 0.55, line: 4, stack: [mk.t1, mk.pr], macro: [mk.t2], logs: ['sync', 'T1'], loop: ['Running T1', C.amber], hot: 'stack' }),
        frame({ at: 0.8, line: 4, stack: [mk.t1], micro: [mk.m1], macro: [mk.t2], logs: ['sync', 'T1'], loop: ['Running T1', C.amber], hot: 'micro' }),
      ] },
    { title: 'Microtasks cut in before T2', text: 'T1 is done, so the loop empties the microtask queue before touching the next macrotask. M1 prints before T2, even though T2 was queued earlier.', dur: 7,
      frames: [
        frame({ stack: [], micro: [mk.m1], macro: [mk.t2], logs: ['sync', 'T1'], loop: WAIT, loopSub: 'T2 has been waiting longer, but microtasks go first.', hot: 'micro' }),
        frame({ at: 0.3, line: 1, stack: [mk.m1], macro: [mk.t2], logs: ['sync', 'T1'], loop: WAIT, hot: 'stack' }),
        frame({ at: 0.55, line: 1, stack: [mk.m1, mk.logM1], macro: [mk.t2], logs: ['sync', 'T1', 'M1'], loop: WAIT, hot: 'stack' }),
        frame({ at: 0.85, line: -1, stack: [], macro: [mk.t2], logs: ['sync', 'T1', 'M1'], loop: ['Microtasks empty ✓', C.green], hot: 'macro' }),
      ] },
    { title: 'Next turn: T2', text: 'Now T2 gets its turn. Final order: sync, T1, M1, T2. That is the whole rhythm: one macrotask, drain all microtasks, repeat.',
      frames: [
        frame({ stack: [], macro: [mk.t2], logs: ['sync', 'T1', 'M1'], loop: ['Next macrotask, please', C.amber], hot: 'macro' }),
        frame({ at: 0.3, line: 6, stack: [mk.t2], logs: ['sync', 'T1', 'M1'], loop: ['Running T2', C.amber], hot: 'stack' }),
        frame({ at: 0.6, line: 6, stack: [mk.t2, mk.logT2], logs: ['sync', 'T1', 'M1', 'T2'], loop: ['Running T2', C.amber], hot: 'stack' }),
        frame({ at: 0.9, line: -1, stack: [], logs: ['sync', 'T1', 'M1', 'T2'], loop: ['All done. Waiting for work…', C.grey] }),
      ] },
    { title: 'One lap of the loop: its phases', text: 'Under the hood, Node’s loop (libuv) visits fixed phases in order. Timers first, then I/O in poll, then setImmediate in check. Each phase has its own queue of callbacks.', dur: 11,
      view: ({ p }) => <Phases p={p} />, frames: [frame({})] },
    { title: 'Never block a macrotask', text: 'A macrotask that takes 3 seconds holds the stack for 3 seconds. Every waiting request, timer and click sits in line behind it. Split the work, stream it, or move CPU-heavy jobs to worker_threads.', dur: 8,
      code: ['app.get(\'/report\', (req, res) => {', '  // 3 s of CPU work:', '  const out = crunch(bigData);', '  res.json(out);', '});'],
      frames: [
        frame({ line: 2, stack: [it('h', '/report', C.red, 'crunching…')], macro: [it('r2', 'GET /home', C.amber, 'waiting')], loop: ['Busy: everyone else waits', C.red], loopSub: 'One slow handler delays every other user of this process.', hot: 'stack' }),
        frame({ at: 0.35, line: 2, stack: [it('h', '/report', C.red, 'crunching…')], macro: [it('r2', 'GET /home', C.amber, 'waiting'), it('r3', 'POST /login', C.amber, 'waiting')], loop: ['Busy: everyone else waits', C.red], hot: 'macro' }),
        frame({ at: 0.65, line: 2, stack: [it('h', '/report', C.red, 'crunching…')], macro: [it('r2', 'GET /home', C.amber, 'waiting'), it('r3', 'POST /login', C.amber, 'waiting'), it('r4', 'timer', C.amber, 'late')], loop: ['Busy: everyone else waits', C.red], hot: 'macro' }),
      ] },
    { title: 'The order, in one line', text: 'sync code → process.nextTick → promise microtasks → (one) macrotask → microtasks again → next macrotask … Learn this sentence and you can predict most Node output.', dur: 8,
      frames: [frame({ loop: ['sync → nextTick → promises → 1 macrotask', C.green], loopSub: 'Predict the output in the challenge below the animation.', pills: [[406, 280, '① sync', C.cyan], [750, 212, '② nextTick, then promises', C.violet], [750, 334, '③ ONE macrotask', C.amber]] })] },
  ],
});
