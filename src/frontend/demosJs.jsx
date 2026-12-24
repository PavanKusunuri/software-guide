import { useEffect, useRef, useState } from 'react';
import { Demo, Slider, Seg, Check, Btn, Stat } from '../playbook/ui.jsx';
import { PUZZLES } from './puzzles.js';

/* 01 · Event loop */
export function EventLoopDemo() {
  const [pid, setPid] = useState('classic');
  const [at, setAt] = useState(-1);
  const p = PUZZLES.find((x) => x.id === pid);
  const s = p.steps[at] || { stack: [], micro: [], macro: [], out: [], say: 'Guess the output first. Then step through it.' };
  const last = at === p.steps.length - 1;
  const box = (title, items, cls) => (
    <div className={`fe-queue ${cls}`}><small>{title}</small>{items.map((i, n) => <code key={`${i}${n}`}>{i}</code>)}{!items.length && <i>empty</i>}</div>
  );
  return (
    <Demo
      stage={<>
        <ol className="fe-lines">{p.code.split('\n').map((l, i) => <li key={i} className={s.line === i + 1 ? 'on' : ''}><code>{l}</code></li>)}</ol>
        <p className="fe-say" aria-live="polite">{s.say}</p>
        <div className="fe-queues">{box('Call stack', s.stack, 'stack')}{box('Microtasks', s.micro, 'micro')}{box('Tasks', s.macro, 'macro')}</div>
        <div className="fe-console"><small>Console</small><code>{s.out.length ? s.out.join('  →  ') : '…'}</code></div>
      </>}
      controls={<>
        <Seg label="Puzzle" value={pid} onChange={(v) => { setPid(v); setAt(-1); }} options={PUZZLES.map((x, i) => ({ v: x.id, l: `${i + 1}`, t: x.name }))} />
        <p className="fe-small">{p.name}</p>
        <Btn tone="primary" disabled={last} onClick={() => setAt(at + 1)}>{at < 0 ? 'Start' : 'Next step'}</Btn>
        <Btn disabled={at < 0} onClick={() => setAt(at - 1)}>Back</Btn>
      </>}
      note="Order to remember: synchronous code → all microtasks → one task → repeat."
    />
  );
}

/* 02 · Closures: these loops really run */
const LOOPS = {
  var: { code: 'for (var i = 0; i < 3; i++) {\n  setTimeout(() => console.log(i), 400);\n}', boxes: ['i = 3'], why: 'One shared i. It is already 3 when the first timer fires.' },
  let: { code: 'for (let i = 0; i < 3; i++) {\n  setTimeout(() => console.log(i), 400);\n}', boxes: ['i = 0', 'i = 1', 'i = 2'], why: 'let makes a new i for each pass, so each callback has its own.' },
  iife: { code: 'for (var i = 0; i < 3; i++) {\n  ((n) => setTimeout(() => console.log(n), 400))(i);\n}', boxes: ['n = 0', 'n = 1', 'n = 2'], why: 'Each function call creates a new scope with its own n. This was the fix before let.' },
};
export function ClosureDemo() {
  const [kind, setKind] = useState('var');
  const [out, setOut] = useState([]);
  const timers = useRef([]);
  const clear = () => { timers.current.forEach(clearTimeout); timers.current = []; setOut([]); };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const run = () => {
    clear();
    const log = (v) => setOut((o) => [...o, v]);
    const later = (fn) => timers.current.push(setTimeout(fn, 400));
    if (kind === 'var') { for (var i = 0; i < 3; i++) later(() => log(i)); }
    if (kind === 'let') { for (let j = 0; j < 3; j++) later(() => log(j)); }
    if (kind === 'iife') { for (var k = 0; k < 3; k++) ((n) => later(() => log(n)))(k); }
  };
  const l = LOOPS[kind];
  return (
    <Demo
      stage={<>
        <pre className="fe-pre">{l.code}</pre>
        <div className="fe-boxes"><small>Variables the callbacks can see when they run</small><div>{l.boxes.map((b) => <code key={b}>{b}</code>)}</div></div>
        <div className="fe-console"><small>Console</small><code>{out.length ? out.join('  ') : '…'}</code></div>
      </>}
      controls={<>
        <Seg label="Loop" value={kind} onChange={(v) => { clear(); setKind(v); }} options={[{ v: 'var', l: 'var' }, { v: 'let', l: 'let' }, { v: 'iife', l: 'var + fn' }]} />
        <Btn tone="primary" onClick={run}>Run it</Btn>
      </>}
      note={l.why}
    />
  );
}

/* 03 · this: every option calls a real function */
function makeGreet(arrow) {
  return arrow ? () => (this === undefined ? 'this is undefined' : String(this)) : function greet() { return this === undefined ? 'this is undefined' : `Hi, ${this.name}`; };
}
const CALLS = {
  method: { l: 'user.greet()', run: (u) => u.greet(), rule: 'Method call: this is the object before the dot.' },
  plain: { l: 'const g = user.greet; g()', run: (u) => { const g = u.greet; return g(); }, rule: 'Plain call: nothing before the dot, so this is undefined in a module.' },
  call: { l: 'user.greet.call(admin)', run: (u, a) => u.greet.call(a), rule: 'call(): this is the object you pass.' },
  bind: { l: 'user.greet.bind(user)()', run: (u) => u.greet.bind(u)(), rule: 'bind(): a new function with this fixed for good.' },
  wrap: { l: 'const g = () => user.greet(); g()', run: (u) => { const g = () => u.greet(); return g(); }, rule: 'The wrapper still makes a method call inside, so this is kept.' },
};
export function ThisDemo() {
  const [how, setHow] = useState('method');
  const [arrow, setArrow] = useState(false);
  const user = { name: 'Asha', greet: makeGreet(arrow) };
  const res = CALLS[how].run(user, { name: 'Admin' });
  return (
    <Demo
      stage={<>
        <pre className="fe-pre">{arrow ? "const user = {\n  name: 'Asha',\n  greet: () => `Hi, ${this.name}`,\n};" : "const user = {\n  name: 'Asha',\n  greet() { return `Hi, ${this.name}`; },\n};"}{`\nconst admin = { name: 'Admin' };`}</pre>
        <div className="fe-choices">{Object.entries(CALLS).map(([k, c]) => <button key={k} className={how === k ? 'on' : ''} aria-pressed={how === k} onClick={() => setHow(k)}><code>{c.l}</code></button>)}</div>
        <div className={`fe-console ${res.startsWith('Hi') ? 'ok' : 'bad'}`} aria-live="polite"><small>Result</small><code>{res.startsWith('Hi') ? res : 'TypeError: this is undefined'}</code></div>
      </>}
      controls={<Check label="Make greet an arrow function" checked={arrow} onChange={setArrow} hint="Arrows ignore how they are called." />}
      note={arrow ? 'An arrow takes this from the code around the object. At the top of a module that is undefined, and no call style can change it.' : CALLS[how].rule}
    />
  );
}

/* 04 · Prototype chain: walks real objects */
class Animal { speak() { return 'some sound'; } }
class Dog extends Animal { name = 'Rex'; bark() { return 'Woof'; } }
export function ProtoDemo() {
  const [prop, setProp] = useState('bark');
  const [own, setOwn] = useState(false);
  const dog = new Dog();
  if (own) dog.speak = () => 'hi';
  const names = ['dog', 'Dog.prototype', 'Animal.prototype', 'Object.prototype'];
  const chain = [];
  for (let o = dog; o; o = Object.getPrototypeOf(o)) chain.push(o);
  const hit = chain.findIndex((o) => Object.hasOwn(o, prop));
  const show = [own ? ['name', 'speak'] : ['name'], ['bark'], ['speak'], ['toString', '…']];
  return (
    <Demo
      stage={<ol className="fe-chain">{names.map((n, i) => (
        <li key={n} className={i === hit ? 'hit' : hit === -1 || i < hit ? 'miss' : ''}><b>{n}</b><span>{show[i].map((x) => <code key={x}>{x}</code>)}</span><em>{i === hit ? 'found here' : hit === -1 || i < hit ? 'not here, go up' : 'not checked'}</em></li>
      ))}<li className={hit === -1 ? 'hit end' : 'end'}><b>null</b><span /><em>{hit === -1 ? 'end of chain → undefined' : ''}</em></li></ol>}
      controls={<>
        <Seg label="Read dog.…" value={prop} onChange={setProp} options={['name', 'bark', 'speak', 'toString', 'fly'].map((v) => ({ v, l: v }))} />
        <Check label="Own speak on dog" checked={own} onChange={setOwn} hint="dog.speak = () => 'hi'" />
      </>}
      note={hit === -1 ? `dog.${prop} is undefined. Calling it would throw “dog.${prop} is not a function”.` : `Found after following ${hit} link${hit === 1 ? '' : 's'}.${own && prop === 'speak' ? ' It hides the one on Animal.prototype.' : ''}`}
    />
  );
}

/* 05 · Promise combinators */
const REQ = [{ n: 'A', ms: 300 }, { n: 'B', ms: 800 }, { n: 'C', ms: 500 }];
export function plan(mode, bad) {
  const bars = []; let end; let ok = true; let text;
  if (mode === 'seq') {
    let t = 0;
    for (const r of REQ) {
      bars.push({ ...r, from: t, fail: r.n === bad }); t += r.ms;
      if (r.n === bad) { ok = false; break; }
    }
    end = t; text = ok ? 'A, B and C, one after another' : `throws at ${bad}; later requests never start`;
    return { bars, end, ok, text };
  }
  REQ.forEach((r) => bars.push({ ...r, from: 0, fail: r.n === bad }));
  const byTime = [...REQ].sort((a, b) => a.ms - b.ms);
  const badReq = REQ.find((r) => r.n === bad);
  if (mode === 'all') { ok = !badReq; end = badReq ? badReq.ms : 800; text = ok ? 'all three results' : `rejects because of ${bad}; the others keep running, results lost`; }
  if (mode === 'settled') { end = 800; text = badReq ? `${REQ.filter((r) => r !== badReq).map((r) => r.n).join(' and ')} succeeded, ${bad} reported as rejected` : 'all three succeeded'; }
  if (mode === 'race') { const f = byTime[0]; end = f.ms; ok = f.n !== bad; text = ok ? `${f.n} settled first` : `rejects: ${f.n} settled first, with an error`; }
  if (mode === 'any') { const f = byTime.find((r) => r.n !== bad); end = f.ms; text = `${f.n}, the first success`; }
  return { bars, end, ok, text };
}
export function PromiseDemo() {
  const [mode, setMode] = useState('seq');
  const [bad, setBad] = useState('');
  const r = plan(mode, bad);
  const names = { seq: 'await one by one', all: 'Promise.all', settled: 'Promise.allSettled', race: 'Promise.race', any: 'Promise.any' };
  return (
    <Demo
      stage={<>
        <div className="fe-choices">{Object.entries(names).map(([k, n]) => <button key={k} className={mode === k ? 'on' : ''} aria-pressed={mode === k} onClick={() => setMode(k)}><code>{n}</code></button>)}</div>
        <div className="fe-gantt">
          {r.bars.map((b) => <div key={b.n}><span>{b.n}</span><i className={b.fail ? 'bad' : ''} style={{ marginLeft: `${b.from / 16}%`, width: `${b.ms / 16}%` }}>{b.ms} ms{b.fail ? ' ✘' : ''}</i></div>)}
          <div className="end"><span /><u style={{ marginLeft: `${r.end / 16}%` }} /></div>
        </div>
      </>}
      controls={<Seg label="Which request fails?" value={bad} onChange={setBad} options={[{ v: '', l: 'None' }, { v: 'A', l: 'A' }, { v: 'B', l: 'B' }, { v: 'C', l: 'C' }]} />}
      stats={<><Stat label="You get an answer after" value={`${r.end} ms`} tone={r.end > 1000 ? 'warn' : 'ok'} /><Stat label="Outcome" value={r.ok ? 'Fulfilled' : 'Rejected'} tone={r.ok ? 'ok' : 'bad'} sub={r.text} /></>}
      note="The pink line marks when your code continues. Bars that go past it are still running: nothing was cancelled."
    />
  );
}

/* 06 · Copies: real mutation */
const COPIES = {
  assign: { l: 'copy = original', f: (o) => o },
  spread: { l: 'copy = { ...original }', f: (o) => ({ ...o }) },
  path: { l: 'copy = { ...original, address: { ...original.address } }', f: (o) => ({ ...o, address: { ...o.address } }) },
  clone: { l: 'copy = structuredClone(original)', f: (o) => structuredClone(o) },
};
export function CopyDemo() {
  const [how, setHow] = useState('spread');
  const [top, setTop] = useState(false);
  const [deep, setDeep] = useState(false);
  const a = { name: 'Asha', address: { city: 'Pune' } };
  const b = COPIES[how].f(a);
  if (top) b.name = 'Ben';
  if (deep) b.address.city = 'Delhi';
  const card = (t, o, hurt) => <div className={`fe-obj ${hurt ? 'bad' : ''}`}><small>{t}</small><code>name: '{o.name}'</code><code>address.city: '{o.address.city}'</code></div>;
  const hurt = a.name !== 'Asha' || a.address.city !== 'Pune';
  return (
    <Demo
      stage={<>
        <div className="fe-choices">{Object.entries(COPIES).map(([k, c]) => <button key={k} className={how === k ? 'on' : ''} aria-pressed={how === k} onClick={() => setHow(k)}><code>{c.l}</code></button>)}</div>
        <div className="pb-two">{card('original', a, hurt)}{card('copy', b)}</div>
      </>}
      controls={<><Check label="copy.name = 'Ben'" checked={top} onChange={setTop} /><Check label="copy.address.city = 'Delhi'" checked={deep} onChange={setDeep} /></>}
      stats={<>
        <Stat label="copy === original" value={String(b === a)} />
        <Stat label="same address object" value={String(b.address === a.address)} tone={b.address === a.address ? 'warn' : 'ok'} />
        <Stat label="Original" value={hurt ? 'Changed!' : 'Safe'} tone={hurt ? 'bad' : 'ok'} />
      </>}
      note="Sharing nested objects is fine as long as nobody mutates them. It is even useful: unchanged parts keep the same reference, so React can skip them."
    />
  );
}

/* 07 · Debounce & throttle: real timers on real input */
export function DebounceDemo() {
  const [wait, setWait] = useState(400);
  const [text, setText] = useState('');
  const [n, setN] = useState({ raw: 0, deb: 0, thr: 0 });
  const [sent, setSent] = useState('');
  const timer = useRef(); const last = useRef(-Infinity);
  const inc = (k) => setN((x) => ({ ...x, [k]: x[k] + 1 }));
  useEffect(() => () => clearTimeout(timer.current), []);
  const type = (e) => {
    const v = e.target.value; setText(v); inc('raw');
    const now = Date.now();
    if (now - last.current >= wait) { last.current = now; inc('thr'); }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => { inc('deb'); setSent(v); }, wait);
  };
  const reset = () => { clearTimeout(timer.current); last.current = -Infinity; setText(''); setSent(''); setN({ raw: 0, deb: 0, thr: 0 }); };
  return (
    <Demo
      stage={<>
        <label className="fe-field">Type quickly here<input className="pb-input" value={text} onChange={type} placeholder="javascript interview questions" /></label>
        <div className="fe-console"><small>Last debounced value</small><code>{sent || '…'}</code></div>
      </>}
      controls={<><Slider label="Wait" value={wait} min={100} max={1000} step={100} onChange={setWait} fmt={(v) => `${v} ms`} /><Btn onClick={reset}>Reset</Btn></>}
      stats={<><Stat label="Every change" value={n.raw} sub="calls" tone="bad" /><Stat label="Throttled" value={n.thr} sub="steady rate while typing" /><Stat label="Debounced" value={n.deb} sub="only after you stop" tone="ok" /></>}
      note="If each call were an API request, compare how many you would send for the same sentence."
    />
  );
}

/* 08 · TypeScript: messages checked against tsc --strict */
const TS = {
  any: { l: 'any', code: 'const user: any = await getUser();\nuser.name.toUpperCase();', msg: 'No error. The compiler trusts you.', run: 'Crash: cannot read properties of null', bad: true },
  unknown: { l: 'unknown', code: 'const user: unknown = await getUser();\nuser.name.toUpperCase();', msg: "'user' is of type 'unknown'.", run: 'Never runs: fix it first' },
  nullable: { l: 'User | null', code: 'const user: User | null = await getUser();\nuser.name.toUpperCase();', msg: "'user' is possibly 'null'.", run: 'Never runs: fix it first' },
  narrowed: { l: 'narrowed', code: 'const user: User | null = await getUser();\nif (user === null) return showDeleted();\nuser.name.toUpperCase();', msg: 'No error. After the check, user is a User.', run: 'Works, and deleted users are handled' },
  union: { l: 'union', code: "type State =\n  | { status: 'loading' }\n  | { status: 'error'; message: string }\n  | { status: 'ready'; user: User };\n\nstate.user.name;   // no check on status yet", msg: "Property 'user' does not exist on type 'State'.", run: "Never runs: check status === 'ready' first" },
};
export function TypeDemo() {
  const [k, setK] = useState('any');
  const t = TS[k]; const good = k === 'narrowed';
  return (
    <Demo
      stage={<>
        <p className="fe-small">For a deleted user, the API returns <code>null</code>.</p>
        <pre className="fe-pre">{t.code}</pre>
        <div className={`fe-console ${good ? 'ok' : t.bad ? 'warn' : 'bad'}`}><small>Compiler</small><code>{t.msg}</code></div>
      </>}
      controls={<Seg label="Type it as" value={k} onChange={setK} options={Object.entries(TS).map(([v, x]) => ({ v, l: x.l }))} />}
      stats={<><Stat label="Bug found" value={t.bad ? 'By a user' : good ? 'Already fixed' : 'At compile time'} tone={t.bad ? 'bad' : 'ok'} /><Stat label="In production" value={t.bad ? 'Crash' : 'Safe'} tone={t.bad ? 'bad' : 'ok'} sub={t.run} /></>}
      note="A compile error is the cheap version of a production crash."
    />
  );
}
