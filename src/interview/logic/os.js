/* Pure logic behind the OS demos */

/** Two threads run count++ once. Each thread has 3 steps (plus lock and unlock when a mutex is used). */
export const raceStart = (lock) => ({ lock, count: 0, owner: null, t: [{ pc: 0, reg: null }, { pc: 0, reg: null }], log: [] });
export const PROG = { off: ['read', 'add', 'write'], on: ['lock', 'read', 'add', 'write', 'unlock'] };
export function raceStep(s, i) {
  const prog = PROG[s.lock ? 'on' : 'off']; const th = s.t[i]; const op = prog[th.pc];
  if (!op) return s;
  const n = { ...s, t: s.t.map((x) => ({ ...x })) }; const me = n.t[i]; let text;
  if (op === 'lock') {
    if (s.owner !== null) return { ...s, log: [{ id: s.log.length, text: `T${i + 1} wants the lock, but T${s.owner + 1} has it. It waits.`, tone: 'warn' }, ...s.log] };
    n.owner = i; text = 'takes the lock';
  } else if (op === 'unlock') { n.owner = null; text = 'releases the lock'; }
  else if (op === 'read') { me.reg = s.count; text = `reads count → ${s.count}`; }
  else if (op === 'add') { me.reg = th.reg + 1; text = `adds 1 → ${me.reg} (only in its own register)`; }
  else { n.count = th.reg; text = `writes count = ${th.reg}`; }
  me.pc += 1;
  n.log = [{ id: s.log.length, text: `T${i + 1} ${text}`, tone: i ? 'ok' : '' }, ...s.log];
  return n;
}
export const raceDone = (s) => s.t.every((t) => t.pc >= PROG[s.lock ? 'on' : 'off'].length);
export function raceMany(lock, runs, rnd = Math.random) {
  let wrong = 0;
  for (let r = 0; r < runs; r += 1) { let s = raceStart(lock); while (!raceDone(s)) s = { ...raceStep(s, rnd() < 0.5 ? 0 : 1), log: [] }; if (s.count !== 2) wrong += 1; }
  return wrong;
}

/** Deadlock: T1 moves money A→B, T2 moves money B→A. */
export const dlStart = (ordered) => ({ ordered, pc: [0, 0], held: { A: null, B: null }, wait: [null, null], log: [] });
export const dlProg = (ordered) => [['A', 'B'], ordered ? ['A', 'B'] : ['B', 'A']];
export function dlStep(s, i) {
  const want = dlProg(s.ordered)[i]; const pc = s.pc[i];
  if (pc > 2) return s;
  const n = { ...s, pc: [...s.pc], held: { ...s.held }, wait: [...s.wait] };
  const say = (text, tone) => { n.log = [{ id: s.log.length, text: `T${i + 1} ${text}`, tone }, ...s.log]; return n; };
  if (pc < 2) {
    const k = want[pc]; const o = s.held[k];
    if (o !== null && o !== i) { n.wait[i] = k; return say(`waits for ${k} (held by T${o + 1})`, 'bad'); }
    n.held[k] = i; n.wait[i] = null; n.pc[i] += 1; return say(`locks ${k}`);
  }
  for (const k of ['A', 'B']) if (n.held[k] === i) n.held[k] = null;
  n.pc[i] = 3; return say('moves the money and releases both locks', 'ok');
}
export const isDeadlock = (s) => s.wait[0] !== null && s.wait[1] !== null && s.held[s.wait[0]] === 1 && s.held[s.wait[1]] === 0;

/** Garbage collection over a small fixed graph */
export const OBJS = { A: [150, 70], B: [255, 40], C: [255, 110], D: [150, 185], E: [255, 185], F: [365, 75], G: [365, 150] };
export const baseEdges = { rootA: true, cacheF: false };
export const edges = (o) => [
  ...(o.rootA ? [['root', 'A']] : []), ...(o.cacheF ? [['cache', 'F']] : []), ['A', 'B'], ['A', 'C'], ['C', 'F'], ['F', 'G'], ['D', 'E'], ['E', 'D'],
];
export function reachable(o) {
  const es = edges(o); const seen = new Set(); const todo = ['root', 'cache'];
  while (todo.length) { const x = todo.pop(); es.forEach(([a, b]) => { if (a === x && !seen.has(b)) { seen.add(b); todo.push(b); } }); }
  return seen;
}
/** Reference counting: repeatedly free whatever has no incoming reference. */
export function refCountKeeps(o) {
  const live = new Set(Object.keys(OBJS)); const es = edges(o); let changed = true;
  while (changed) { changed = false; for (const k of [...live]) if (!es.some(([a, b]) => b === k && (live.has(a) || a === 'root' || a === 'cache'))) { live.delete(k); changed = true; } }
  return live;
}

/** Tiny event-loop interpreter. Ops: {log}, {timer:[...]}, {micro:[...]}. Returns one frame for each step. */
export function runLoop(program) {
  const frames = []; const out = []; const micro = []; const macro = [];
  const snap = (note, stack) => frames.push({ note, stack, out: [...out], micro: micro.map((m) => m.name), macro: macro.map((m) => m.name) });
  const exec = (ops, name) => ops.forEach((op) => {
    if (op.log !== undefined) { out.push(op.log); snap(`log ${op.log}`, [name, `log('${op.log}')`]); }
    else if (op.timer) { macro.push({ name: op.name, ops: op.timer }); snap(`setTimeout puts ${op.name} in the macrotask queue`, [name, 'setTimeout()']); }
    else { micro.push({ name: op.name, ops: op.micro }); snap(`${op.say || '.then'} puts ${op.name} in the microtask queue`, [name, op.say || '.then()']); }
  });
  const drain = () => { while (micro.length) { const m = micro.shift(); snap(`The stack is empty: take microtask ${m.name}`, [m.name]); exec(m.ops, m.name); } };
  snap('The script starts', ['main script']); exec(program, 'main script'); drain();
  while (macro.length) { const m = macro.shift(); snap(`No microtasks left: take macrotask ${m.name}`, [m.name]); exec(m.ops, m.name); drain(); }
  snap('All queues are empty. The loop waits for new events.', []);
  return frames;
}
export const SNIPPETS = {
  classic: { l: 'The classic', src: "console.log('A');\nsetTimeout(() => console.log('B'), 0);\nPromise.resolve().then(() => console.log('C'));\nconsole.log('D');", prog: [{ log: 'A' }, { name: 'timer(B)', timer: [{ log: 'B' }] }, { name: 'then(C)', micro: [{ log: 'C' }] }, { log: 'D' }] },
  nested: { l: 'Promise inside a timer', src: "setTimeout(() => {\n  console.log('1');\n  Promise.resolve().then(() => console.log('2'));\n}, 0);\nsetTimeout(() => console.log('3'), 0);\nconsole.log('4');", prog: [{ name: 'timer 1', timer: [{ log: '1' }, { name: 'then(2)', micro: [{ log: '2' }] }] }, { name: 'timer 2', timer: [{ log: '3' }] }, { log: '4' }] },
  async: { l: 'async / await', src: "async function load() {\n  console.log('1');\n  await null;            // the function pauses here\n  console.log('2');\n}\nconsole.log('3');\nload();\nconsole.log('4');", prog: [{ log: '3' }, { log: '1' }, { name: 'rest of load()', say: 'await', micro: [{ log: '2' }] }, { log: '4' }] },
  chain: { l: 'Promise chain vs timer', src: "setTimeout(() => console.log('timer'), 0);\nPromise.resolve()\n  .then(() => console.log('p1'))\n  .then(() => console.log('p2'));\nqueueMicrotask(() => console.log('m'));", prog: [{ name: 'timer', timer: [{ log: 'timer' }] }, { name: 'then(p1)', micro: [{ log: 'p1' }, { name: 'then(p2)', micro: [{ log: 'p2' }] }] }, { name: 'm', say: 'queueMicrotask', micro: [{ log: 'm' }] }] },
};

/** Workers: how much gets done, and how much memory is used (teaching numbers) */
export function pool({ kind, n, cores, io }) {
  const mem = kind === 'proc' ? n * 40 : 40 + n * 2;
  const perWorker = io ? 0.1 : 1;                 // share of its time a worker needs the CPU
  const speed = Math.min(n, cores / perWorker);
  return { mem, speed, idle: Math.max(0, n - speed), cpu: Math.min(1, (speed * perWorker) / cores) };
}
