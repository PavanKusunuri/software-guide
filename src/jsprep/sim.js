/* A deliberately small model of the JavaScript event loop.
   Ops: {t:'log',v} · {t:'timeout',ms,label,body} · {t:'micro',label,body} · {t:'call',name,body} */

export function simulate(ops) {
  const frames = [];
  const out = [];
  let stack = ['main()'];
  const micro = [];
  const macro = [];
  let now = 0;
  let seq = 0;
  const sortedMacro = () => [...macro].sort((a, b) => a.due - b.due || a.seq - b.seq);
  const snap = (note, kind = 'sync') =>
    frames.push({
      stack: [...stack],
      micro: micro.map((m) => m.label),
      macro: sortedMacro().map((m) => `${m.label} · ${m.due}ms`),
      out: [...out],
      note,
      kind,
    });

  const body = (list) => {
    for (const op of list) {
      if (op.t === 'log') {
        out.push(op.v);
        snap(`console.log('${op.v}') prints straight away`);
      } else if (op.t === 'timeout') {
        macro.push({ label: op.label, due: now + op.ms, seq: seq++, body: op.body });
        snap(`setTimeout hands the timer to the host. After ${op.ms}ms its callback joins the macrotask queue`, 'queue');
      } else if (op.t === 'micro') {
        micro.push({ label: op.label, body: op.body });
        snap(`${op.label} is queued as a microtask`, 'queue');
      } else if (op.t === 'call') {
        stack.push(op.name);
        snap(`${op.name} is pushed onto the call stack`);
        body(op.body);
        stack.pop();
        snap(`${op.name} returns and is popped`);
      }
    }
  };

  snap('Script starts: main() is the first frame on the call stack');
  body(ops);
  stack = [];
  snap('Script finished. Stack is empty, so the event loop looks at the queues', 'loop');
  while (micro.length || macro.length) {
    while (micro.length) {
      const m = micro.shift();
      stack = [m.label];
      snap(`Microtask queue always drains first: run ${m.label}`, 'micro');
      body(m.body);
      stack = [];
      snap('Microtask done. Check the microtask queue again', 'loop');
    }
    if (macro.length) {
      const m = sortedMacro()[0];
      macro.splice(macro.indexOf(m), 1);
      now = Math.max(now, m.due);
      stack = [m.label];
      snap(`Microtasks are empty, so take ONE macrotask: ${m.label}`, 'macro');
      body(m.body);
      stack = [];
      snap('Macrotask done. Drain microtasks again before the next one', 'loop');
    }
  }
  return frames;
}

const L = (v) => ({ t: 'log', v });
const T = (label, ms, body) => ({ t: 'timeout', label, ms, body });
const M = (label, body) => ({ t: 'micro', label, body });
const C = (name, body) => ({ t: 'call', name, body });

export const PRESETS = [
  {
    id: 'classic', title: 'Timer vs promise',
    code: `console.log('A');
setTimeout(() => console.log('B'), 0);
Promise.resolve().then(() => console.log('C'));
console.log('D');`,
    ops: [L('A'), T('timeout cb', 0, [L('B')]), M('promise.then cb', [L('C')]), L('D')],
  },
  {
    id: 'nested', title: 'Queues inside queues',
    code: `setTimeout(() => {
  console.log('timeout 1');
  Promise.resolve().then(() => console.log('micro inside timeout'));
}, 0);
setTimeout(() => console.log('timeout 2'), 0);
Promise.resolve().then(() => {
  console.log('micro 1');
  setTimeout(() => console.log('timeout from micro'), 0);
});
console.log('sync');`,
    ops: [
      T('timeout 1 cb', 0, [L('timeout 1'), M('then (inside timeout)', [L('micro inside timeout')])]),
      T('timeout 2 cb', 0, [L('timeout 2')]),
      M('then #1', [L('micro 1'), T('timeout cb (from micro)', 0, [L('timeout from micro')])]),
      L('sync'),
    ],
  },
  {
    id: 'await', title: 'async / await',
    code: `async function a() {
  console.log('a start');
  await b();
  console.log('a end');
}
async function b() { console.log('b'); }

console.log('script start');
setTimeout(() => console.log('timeout'), 0);
a();
new Promise((res) => { console.log('promise executor'); res(); })
  .then(() => console.log('then'));
console.log('script end');`,
    ops: [
      L('script start'),
      T('timeout cb', 0, [L('timeout')]),
      C('a()', [L('a start'), C('b()', [L('b')]), M('a() continues after await', [L('a end')])]),
      C('Promise executor', [L('promise executor')]),
      M('then cb', [L('then')]),
      L('script end'),
    ],
  },
  {
    id: 'delays', title: 'Timers with delays',
    code: `setTimeout(() => console.log('100ms'), 100);
setTimeout(() => console.log('0ms'), 0);
setTimeout(() => console.log('50ms'), 50);
Promise.resolve().then(() => console.log('micro'));
console.log('sync');`,
    ops: [T('100ms cb', 100, [L('100ms')]), T('0ms cb', 0, [L('0ms')]), T('50ms cb', 50, [L('50ms')]), M('then cb', [L('micro')]), L('sync')],
  },
];
