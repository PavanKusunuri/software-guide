import { useEffect, useMemo, useReducer, useState } from 'react';
import { Demo, Seg, Check, Btn, Stat, Slider, Meter } from '../playbook/ui.jsx';

/* ───────────────────────── shared helpers ───────────────────────── */
const Verdict = ({ tone = '', children }) => <div className={`iv-verdict ${tone}`} role="status" aria-live="polite">{children}</div>;

/* ───────────────────────── 01 · project walkthrough builder ───────────────────────── */
const PW_KEY = 'scalelab.interview.project';
const EXAMPLE = {
  what: 'an order-tracking web app', who: 'about 5,000 retailers', front: 'React', api: 'a Node.js REST API', data: 'PostgreSQL',
  extra: 'a queue and a Lambda that sends status emails', cloud: 'AWS', role: 'frontend developer', size: '6', owned: 'the tracking page and the status-update API',
  problem: 'the tracking page was slow with large order lists', action: 'added pagination and moved filtering to the server', result: 'cut page load from 4 s to 1.5 s',
};
const EMPTY = Object.fromEntries(Object.keys(EXAMPLE).map((k) => [k, '']));
const FIELDS = [
  ['what', 'What is it?', 'an order-tracking web app'], ['who', 'Who uses it / scale', 'about 5,000 retailers'],
  ['front', 'Frontend', 'React'], ['api', 'Backend / API', 'a Node.js REST API'], ['data', 'Database', 'PostgreSQL'],
  ['extra', 'Anything else in the flow', 'a queue and a Lambda for emails'], ['cloud', 'Hosting', 'AWS'],
  ['role', 'Your role', 'frontend developer'], ['size', 'Team size', '6'], ['owned', 'What you owned', 'the tracking page and its API'],
  ['problem', 'One challenge', 'the page was slow with big lists'], ['action', 'What you did', 'added pagination, filtered on the server'], ['result', 'Result', 'cut load time from 4 s to 1.5 s'],
];

export function ProjectDemo() {
  const [v, setV] = useState(() => { try { return { ...EXAMPLE, ...JSON.parse(localStorage.getItem(PW_KEY) || '{}') }; } catch { return EXAMPLE; } });
  const [copied, setCopied] = useState(false);
  useEffect(() => { try { localStorage.setItem(PW_KEY, JSON.stringify(v)); } catch { /* ignore */ } }, [v]);
  const set = (k) => (e) => setV((o) => ({ ...o, [k]: e.target.value }));
  const f = (k, alt) => (v[k] && v[k].trim()) || alt;
  const parts = [
    ['Context', `It is ${f('what', '[what it is]')} used by ${f('who', '[who and how many]')}.`],
    ['Architecture', `A user in the ${f('front', '[frontend]')} app triggers an action. It calls ${f('api', '[your API]')}, which reads and writes ${f('data', '[database]')}${v.extra.trim() ? `, with ${v.extra.trim()}` : ''}. Everything runs on ${f('cloud', '[hosting]')}.`],
    ['My role', `I was the ${f('role', '[role]')} on a team of ${f('size', '[n]')}. I owned ${f('owned', '[what you owned]')}.`],
    ['Challenge', `The hardest part was that ${f('problem', '[the problem]')}. I ${f('action', '[what you did]')}.`],
    ['Result', `That ${f('result', '[the result]')}.`],
  ];
  const text = parts.map(([, t]) => t).join(' ');
  const words = text.split(/\s+/).filter(Boolean).length;
  const secs = Math.round((words / 130) * 60);
  const tone = secs < 60 ? 'warn' : secs <= 130 ? 'ok' : 'bad';
  const copy = async () => { try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1400); } catch { /* ignore */ } };
  return (
    <Demo
      stage={<>
        <div className="iv-answer" aria-live="polite">
          {parts.map(([h, t]) => <p key={h}><span>{h}</span>{t}</p>)}
        </div>
        <div className="pb-row">
          <Btn tone="primary" onClick={copy}>{copied ? '✓ Copied' : '📋 Copy answer'}</Btn>
          <Btn onClick={() => setV(EXAMPLE)}>Load example</Btn>
          <Btn onClick={() => setV(EMPTY)}>Clear</Btn>
        </div>
      </>}
      controls={<div className="iv-form">
        {FIELDS.map(([k, label, ph]) => (
          <label key={k} className="iv-field"><span>{label}</span><input value={v[k]} onChange={set(k)} placeholder={ph} /></label>
        ))}
        <small>Saved only in your browser. The example above is made up: replace it with your own project.</small>
      </div>}
      stats={<>
        <Stat label="Words" value={words} />
        <Stat label="Speaking time" value={`~${secs}s`} tone={tone} sub="at ~130 words a minute" />
      </>}
      note="Aim for 60–120 seconds for the first pass. If it runs long, cut technology names, not the role or the result."
    />
  );
}

/* ───────────────────────── 02 · lambda vs cron ───────────────────────── */
const SERVER_MONTH = 8; // rounded, assumed cost of a small always-on instance
const lambdaCost = (perMonth, sec, mb) => (perMonth / 1e6) * 0.2 + perMonth * sec * (mb / 1024) * 0.0000166667;
const usd = (n) => (n < 0.01 ? '<$0.01' : n < 100 ? `$${n.toFixed(2)}` : `$${Math.round(n).toLocaleString('en-US')}`);

export function LambdaCronDemo() {
  const [e, setE] = useState(1);
  const [sec, setSec] = useState(5);
  const [mb, setMb] = useState(512);
  const [trig, setTrig] = useState('clock');
  const [down, setDown] = useState(false);
  const runs = Math.round(10 ** e);
  const perMonth = runs * 30;
  const cost = lambdaCost(perMonth, sec, mb);
  const tooLong = sec > 900;
  const cheaper = cost < SERVER_MONTH ? 'Lambda' : 'Server';
  const slots = Array.from({ length: 12 }, (_, i) => i);
  const downSlots = down ? [4, 5, 6] : [];
  const items = [
    { ok: !tooLong, t: tooLong ? 'Over Lambda’s 15-minute limit: use ECS/Fargate, Batch or a Kubernetes CronJob.' : 'Fits inside Lambda’s 15-minute limit.' },
    { ok: !down, t: down ? 'Cron misses the runs while the server is down; the schedule has no server to lose in Lambda.' : 'Server is up, so cron runs on time.' },
    { ok: trig === 'clock', t: trig === 'clock' ? 'Time-based work is what cron was made for.' : 'A file upload is an event: cron has to poll every minute (delay, wasted runs); Lambda reacts instantly.' },
  ];
  return (
    <Demo
      stage={<>
        <div className="iv-lanes">
          <div className="iv-lane">
            <b>🖥️ Cron on one server</b>
            <div className="iv-ticks">{slots.map((i) => <i key={i} className={downSlots.includes(i) ? 'miss' : 'ok'} title={downSlots.includes(i) ? 'missed: server down' : 'ran'} />)}</div>
            <small>{down ? 'Red = server was down at the scheduled time: run missed.' : 'Every tick ran, as long as the machine stays healthy.'}</small>
          </div>
          <div className="iv-lane">
            <b>λ Lambda + EventBridge</b>
            <div className="iv-ticks">{slots.map((i) => <i key={i} className={tooLong ? 'miss' : 'ok'} title={tooLong ? 'timed out at 15 min' : 'ran'} />)}</div>
            <small>{tooLong ? 'Red = each run is stopped at 15 minutes.' : 'No server to be down; failed runs can be retried.'}</small>
          </div>
        </div>
        <ul className="iv-points">{items.map((x, i) => <li key={i} className={x.ok ? 'ok' : 'bad'}><span>{x.ok ? '✔' : '✘'}</span>{x.t}</li>)}</ul>
      </>}
      controls={<>
        <Slider label="Runs per day" value={e} onChange={setE} min={0} max={5} step={0.25} fmt={() => runs.toLocaleString('en-US')} hint="Slide from once a day up to 100,000 a day" />
        <Slider label="Seconds per run" value={sec} onChange={setSec} min={1} max={1200} step={1} fmt={(x) => `${x}s`} hint="Lambda stops at 900s (15 min)" />
        <Seg label="Lambda memory" value={mb} onChange={setMb} options={[128, 512, 1024, 2048].map((m) => ({ v: m, l: `${m} MB` }))} />
        <Seg label="What starts the work?" value={trig} onChange={setTrig} options={[{ v: 'clock', l: '⏰ Clock' }, { v: 'upload', l: '📤 File upload' }]} />
        <Check label="Server is down at job time" checked={down} onChange={setDown} />
      </>}
      stats={<>
        <Stat label="Lambda / month" value={usd(cost)} tone={cheaper === 'Lambda' ? 'ok' : 'warn'} sub="requests + GB-seconds, before free tier" />
        <Stat label="Small server / month" value={`≈ $${SERVER_MONTH}`} tone={cheaper === 'Server' ? 'ok' : ''} sub="assumed flat price, runs 24/7" />
        <Stat label="Cheaper here" value={cheaper} />
      </>}
      note="Prices are rounded, illustrative figures (us-east-1 style: $0.20 per million requests, $0.0000166667 per GB-second). Check current AWS pricing, and note the monthly free tier is ignored here."
    />
  );
}

/* ───────────────────────── 03 · context api ───────────────────────── */
const TREE = [
  { id: 'App', d: 0, note: 'holds state in prop-drilling mode' },
  { id: 'Layout', d: 1 }, { id: 'Sidebar', d: 2 }, { id: 'Profile', d: 3 },
  { id: 'Avatar', d: 4, uses: 'theme' }, { id: 'Main', d: 2 }, { id: 'Banner', d: 3, uses: 'counter' },
];

export function ContextDemo() {
  const [mode, setMode] = useState('context');
  const [bundle, setBundle] = useState(false);
  const [counts, setCounts] = useState(() => Object.fromEntries(TREE.map((n) => [n.id, 1])));
  const [hit, setHit] = useState({ ids: [], tick: 0 });
  const fire = (kind) => {
    let ids;
    if (mode === 'props') ids = TREE.map((n) => n.id);
    else if (bundle) ids = TREE.filter((n) => n.uses).map((n) => n.id);
    else ids = TREE.filter((n) => n.uses === kind).map((n) => n.id);
    setCounts((c) => { const n = { ...c }; ids.forEach((i) => { n[i] += 1; }); return n; });
    setHit((h) => ({ ids, tick: h.tick + 1 }));
  };
  const reset = () => { setCounts(Object.fromEntries(TREE.map((n) => [n.id, 1]))); setHit({ ids: [], tick: 0 }); };
  const total = Object.values(counts).reduce((a, b) => a + b, 0) - TREE.length;
  return (
    <Demo
      stage={<>
        <div className="iv-tree" role="tree">
          {TREE.map((n) => {
            const on = hit.ids.includes(n.id);
            return (
              <div key={`${n.id}-${on ? hit.tick : 0}`} className={`iv-node ${n.uses ? 'consumer' : ''} ${on ? 'flash' : ''}`} style={{ marginLeft: n.d * 22 }} role="treeitem">
                <b>{'<'}{n.id}{' />'}</b>
                <small>{n.uses ? `reads ${n.uses}` : mode === 'props' ? 'passes props along' : 'does not care'}</small>
                <em title="times rendered">{counts[n.id]}×</em>
              </div>
            );
          })}
        </div>
        <div className="pb-row">
          <Btn tone="primary" onClick={() => fire('theme')}>🎨 Change theme</Btn>
          <Btn onClick={() => fire('counter')}>🔢 Tick counter (changes fast)</Btn>
          <Btn onClick={reset}>Reset</Btn>
        </div>
      </>}
      controls={<>
        <Seg label="How is the value shared?" value={mode} onChange={setMode} options={[{ v: 'props', l: 'Prop drilling' }, { v: 'context', l: 'Context API' }]} />
        <Check label="Bundle theme + counter in one context" checked={bundle} onChange={setBundle} hint={mode === 'props' ? 'Applies to Context mode' : 'Off = two separate contexts'} />
      </>}
      stats={<>
        <Stat label="Extra renders so far" value={total} tone={total > 12 ? 'bad' : total > 5 ? 'warn' : 'ok'} />
        <Stat label="Last change re-rendered" value={`${hit.ids.length} of ${TREE.length}`} />
      </>}
      note={mode === 'props'
        ? 'Prop drilling: the state lives in <App>, so a change re-renders the whole path of components, and each must forward the prop.'
        : bundle
          ? 'One shared context: any change re-renders every consumer, even the one that did not read the part that changed. Split contexts or use a selector-based store.'
          : 'Separate contexts with a provider that takes {children}: only the components that call useContext re-render. (A simplified model of React’s behaviour.)'}
    />
  );
}

/* ───────────────────────── 04 · redux ───────────────────────── */
const ITEMS = { shoes: 'Shoes', hat: 'Hat', bag: 'Bag' };
function cartReducer(state, action) {
  switch (action.type) {
    case 'cart/added': return { ...state, items: [...state.items, action.payload] };
    case 'cart/removed': return { ...state, items: state.items.filter((_, i) => i !== state.items.length - 1) };
    case 'cart/cleared': return { ...state, items: [] };
    default: return state;
  }
}
function histReducer(h, a) {
  if (a.type === 'dispatch') {
    const base = h.past.slice(0, h.at + 1);
    const state = cartReducer(base[base.length - 1].state, a.action);
    return { past: [...base, { action: a.action, state }], at: base.length };
  }
  if (a.type === 'goto') return { ...h, at: a.at };
  return { past: [{ action: { type: '@@init' }, state: { items: [] } }], at: 0 };
}

export function ReduxDemo() {
  const [h, dispatch] = useReducer(histReducer, { past: [{ action: { type: '@@init' }, state: { items: [] } }], at: 0 });
  const [f, setF] = useState({ shared: false, complex: false, history: false, team: false, server: false, tiny: false });
  const cur = h.past[h.at];
  const send = (action) => dispatch({ type: 'dispatch', action });
  const t = (k) => (v) => setF((o) => ({ ...o, [k]: v }));
  const score = ['shared', 'complex', 'history', 'team'].filter((k) => f[k]).length;
  let rec; let why;
  if (f.server && !(f.shared && f.complex)) { rec = 'React Query / RTK Query + local state'; why = 'Mostly fetched data: a server-state library handles caching, refetching and loading flags better than hand-written Redux.'; }
  else if (score >= 3) { rec = 'Redux Toolkit'; why = 'Many shared pieces, complex updates and a need for traceability: Redux’s strict flow, devtools and middleware pay off.'; }
  else if (score === 2 && !f.tiny) { rec = 'Context + useReducer (or Zustand)'; why = 'Some shared state with real logic, but not enough pressure to justify a full store yet.'; }
  else { rec = 'useState (and lift state up)'; why = 'Little shared or complex state. Keep it local; reach for a library only when it starts to hurt.'; }
  return (
    <Demo
      stage={<>
        <div className="iv-store">
          <div>
            <small>Dispatch an action</small>
            <div className="pb-row">
              {Object.entries(ITEMS).map(([id, name]) => <Btn key={id} tone="primary" small onClick={() => send({ type: 'cart/added', payload: name })}>+ {name}</Btn>)}
              <Btn small onClick={() => send({ type: 'cart/removed' })}>Remove last</Btn>
              <Btn small onClick={() => send({ type: 'cart/cleared' })}>Clear</Btn>
            </div>
            <small>Store state at step {h.at}</small>
            <pre className="iv-json">{JSON.stringify(cur.state, null, 2)}</pre>
          </div>
          <div>
            <small>Action log (click to time-travel)</small>
            <ol className="iv-actions">
              {h.past.map((p, i) => (
                <li key={i}><button className={i === h.at ? 'on' : i > h.at ? 'future' : ''} onClick={() => dispatch({ type: 'goto', at: i })}>
                  <code>{p.action.type}</code>{p.action.payload ? <span>{p.action.payload}</span> : null}
                </button></li>
              ))}
            </ol>
            <Btn small onClick={() => dispatch({ type: 'reset' })}>Reset store</Btn>
          </div>
        </div>
      </>}
      controls={<>
        <p className="iv-ctl-title">Describe your app:</p>
        <Check label="Many far-apart components share state" checked={f.shared} onChange={t('shared')} />
        <Check label="Complex update logic" checked={f.complex} onChange={t('complex')} />
        <Check label="Need undo / replay / audit trail" checked={f.history} onChange={t('history')} />
        <Check label="Large team, needs one pattern" checked={f.team} onChange={t('team')} />
        <Check label="Mostly data fetched from a server" checked={f.server} onChange={t('server')} />
        <Check label="Small app, a few screens" checked={f.tiny} onChange={t('tiny')} />
      </>}
      extra={<div className="iv-rec"><small>Suggested approach</small><b>{rec}</b><p>{why}</p><Meter value={score} max={4} label="Redux pressure" right={`${score} / 4`} /></div>}
      note="Every change is a named action handled by a pure reducer, so the whole history can be replayed. That traceability is what Redux sells."
    />
  );
}

/* ───────────────────────── 05 · call stack & event loop ───────────────────────── */
const F = (line, stack, web, micro, macro, out, say) => ({ line, stack, web, micro, macro, out, say });
const SNIPPETS = {
  order: {
    label: 'Order puzzle',
    code: ["console.log('A');", 'setTimeout(() => console.log(\'B\'), 0);', 'Promise.resolve().then(() => console.log(\'C\'));', "console.log('D');"],
    frames: [
      F(-1, ['main()'], [], [], [], [], 'The script starts: main() is pushed onto the call stack.'),
      F(0, ['main()', "log('A')"], [], [], [], [], 'Line 1 calls console.log("A").'),
      F(0, ['main()'], [], [], [], ['A'], 'It prints A and pops off the stack. Synchronous code runs immediately.'),
      F(1, ['main()', 'setTimeout(cb)'], [], [], [], ['A'], 'Line 2 calls setTimeout. The engine hands the timer to the browser.'),
      F(1, ['main()'], ['⏲ timer 0ms → log("B")'], [], [], ['A'], 'The timer lives in a Web API now. The stack keeps going.'),
      F(2, ['main()', 'promise.then(cb)'], ['⏲ timer 0ms → log("B")'], ['then → log("C")'], [], ['A'], 'The promise is already resolved, so its .then callback goes straight to the microtask queue.'),
      F(2, ['main()'], [], ['then → log("C")'], ['timer → log("B")'], ['A'], 'Meanwhile the 0 ms timer finished and queued its callback as a macrotask.'),
      F(3, ['main()', "log('D')"], [], ['then → log("C")'], ['timer → log("B")'], ['A'], 'Line 4 calls console.log("D"). Queues must wait: the stack is busy.'),
      F(3, ['main()'], [], ['then → log("C")'], ['timer → log("B")'], ['A', 'D'], 'D is printed. All synchronous code is done.'),
      F(-1, [], [], ['then → log("C")'], ['timer → log("B")'], ['A', 'D'], 'main() returns. The stack is empty, so the event loop acts: microtasks first.'),
      F(-1, ['cb: log("C")'], [], [], ['timer → log("B")'], ['A', 'D'], 'The microtask moves onto the stack.'),
      F(-1, [], [], [], ['timer → log("B")'], ['A', 'D', 'C'], 'C is printed. The microtask queue is now empty.'),
      F(-1, ['cb: log("B")'], [], [], [], ['A', 'D', 'C'], 'Only now does the loop take one macrotask: the timer callback.'),
      F(-1, [], [], [], [], ['A', 'D', 'C', 'B'], 'Done: A, D, C, B. Sync first, then microtasks, then macrotasks.'),
    ],
  },
  async: {
    label: 'async / await',
    code: ['async function f() {', "  console.log('1');", '  await null;', "  console.log('2');", '}', "console.log('0');", 'f();', "setTimeout(() => console.log('4'), 0);", "console.log('3');"],
    frames: [
      F(-1, ['main()'], [], [], [], [], 'The function is defined. main() runs top to bottom.'),
      F(5, ['main()', "log('0')"], [], [], [], [], 'console.log("0") runs.'),
      F(6, ['main()', 'f()'], [], [], [], ['0'], 'f() is called and pushed onto the stack. It runs synchronously until the first await.'),
      F(1, ['main()', 'f()', "log('1')"], [], [], [], ['0'], 'Inside f: console.log("1").'),
      F(2, ['main()', 'f()'], [], [], [], ['0', '1'], 'Reaches await. The rest of f is scheduled as a microtask and f returns a promise.'),
      F(2, ['main()'], [], ['resume f() after await'], [], ['0', '1'], 'f() leaves the stack. Its remainder waits in the microtask queue.'),
      F(7, ['main()', 'setTimeout(cb)'], [], ['resume f() after await'], [], ['0', '1'], 'setTimeout hands a timer to the Web API.'),
      F(7, ['main()'], [], ['resume f() after await'], ['timer → log("4")'], ['0', '1'], 'The 0 ms timer finishes and queues a macrotask.'),
      F(8, ['main()', "log('3')"], [], ['resume f() after await'], ['timer → log("4")'], ['0', '1'], 'Synchronous code continues: console.log("3").'),
      F(8, ['main()'], [], ['resume f() after await'], ['timer → log("4")'], ['0', '1', '3'], '3 is printed.'),
      F(-1, [], [], ['resume f() after await'], ['timer → log("4")'], ['0', '1', '3'], 'The stack is empty. Microtasks run before any macrotask.'),
      F(3, ['f() resumes'], [], [], ['timer → log("4")'], ['0', '1', '3'], 'f() continues after the await.'),
      F(3, ['f() resumes', "log('2')"], [], [], ['timer → log("4")'], ['0', '1', '3'], 'console.log("2") runs.'),
      F(-1, [], [], [], ['timer → log("4")'], ['0', '1', '3', '2'], '2 is printed. Microtasks are empty.'),
      F(-1, ['cb: log("4")'], [], [], [], ['0', '1', '3', '2'], 'Now the loop takes the timer callback.'),
      F(-1, [], [], [], [], ['0', '1', '3', '2', '4'], 'Done: 0, 1, 3, 2, 4. Code after await runs later, as a microtask.'),
    ],
  },
  stack: {
    label: 'Call stack',
    code: ["function c() { console.log('hi'); }", 'function b() { c(); }', 'function a() { b(); }', 'a();'],
    frames: [
      F(-1, ['main()'], [], [], [], [], 'The functions are defined. main() is on the stack.'),
      F(3, ['main()', 'a()'], [], [], [], [], 'a() is called: pushed on top.'),
      F(2, ['main()', 'a()', 'b()'], [], [], [], [], 'a calls b: pushed on top.'),
      F(1, ['main()', 'a()', 'b()', 'c()'], [], [], [], [], 'b calls c: pushed on top. The newest call is always at the top.'),
      F(0, ['main()', 'a()', 'b()', 'c()', "log('hi')"], [], [], [], [], 'c calls console.log.'),
      F(0, ['main()', 'a()', 'b()', 'c()'], [], [], [], ['hi'], 'log prints "hi" and is popped.'),
      F(1, ['main()', 'a()', 'b()'], [], [], [], ['hi'], 'c returns: popped. Last in, first out.'),
      F(2, ['main()', 'a()'], [], [], [], ['hi'], 'b returns: popped.'),
      F(3, ['main()'], [], [], [], ['hi'], 'a returns: popped.'),
      F(-1, [], [], [], [], ['hi'], 'main() finishes. The stack is empty. Endless recursion would keep pushing until “Maximum call stack size exceeded”.'),
    ],
  },
};

function Lane({ title, tone, items, empty }) {
  return (
    <div className={`iv-box ${tone}`}>
      <small>{title}</small>
      <div className="iv-box-items">
        {items.length ? items.map((x, i) => <span key={`${x}-${i}`}>{x}</span>) : <i>{empty}</i>}
      </div>
    </div>
  );
}

export function EventLoopDemo() {
  const [snip, setSnip] = useState('order');
  const [step, setStep] = useState(0);
  const [auto, setAuto] = useState(false);
  const s = SNIPPETS[snip];
  const fr = s.frames[step];
  const last = step >= s.frames.length - 1;
  useEffect(() => {
    if (!auto) return undefined;
    if (last) { setAuto(false); return undefined; }
    const id = setTimeout(() => setStep((x) => x + 1), 1100);
    return () => clearTimeout(id);
  }, [auto, step, last]);
  const choose = (v) => { setSnip(v); setStep(0); setAuto(false); };
  return (
    <Demo
      stage={<>
        <div className="iv-el">
          <pre className="iv-codeview">{s.code.map((l, i) => <div key={i} className={i === fr.line ? 'on' : ''}><span>{i + 1}</span>{l}</div>)}</pre>
          <div className="iv-boxes">
            <Lane title="Call stack (top = running)" tone="stack" items={[...fr.stack].reverse()} empty="empty" />
            <Lane title="Web APIs (timers, fetch…)" tone="web" items={fr.web} empty="nothing waiting" />
            <Lane title="Microtask queue (promises)" tone="micro" items={fr.micro} empty="empty" />
            <Lane title="Macrotask queue (timers, events)" tone="macro" items={fr.macro} empty="empty" />
            <div className="iv-box out"><small>Console</small><div className="iv-box-items">{fr.out.length ? fr.out.map((x, i) => <span key={i}>{x}</span>) : <i>no output yet</i>}</div></div>
          </div>
        </div>
        <Verdict>{fr.say}</Verdict>
      </>}
      controls={<>
        <Seg label="Example" value={snip} onChange={choose} options={Object.entries(SNIPPETS).map(([v, o]) => ({ v, l: o.label }))} />
        <div className="pb-row">
          <Btn small disabled={step === 0} onClick={() => { setAuto(false); setStep((x) => x - 1); }}>← Back</Btn>
          <Btn small tone="primary" disabled={last} onClick={() => { setAuto(false); setStep((x) => x + 1); }}>Step →</Btn>
          <Btn small onClick={() => { if (last) setStep(0); setAuto((a) => !a); }}>{auto ? '⏸ Pause' : '▶ Auto'}</Btn>
          <Btn small onClick={() => { setStep(0); setAuto(false); }}>Reset</Btn>
        </div>
        <small className="iv-hint">Step {step} of {s.frames.length - 1}</small>
      </>}
      note="Hand-scripted trace of the real rules: synchronous code, then every microtask, then one macrotask, repeat."
    />
  );
}

/* ───────────────────────── 06 · unique characters ───────────────────────── */
const uniqueSet = (s) => [...new Set(s)].join('');
const uniqueManual = (s) => { const seen = new Set(); let out = ''; for (const ch of s) { if (!seen.has(ch)) { seen.add(ch); out += ch; } } return out; };
const uniqueFilter = (s) => { const a = [...s]; return a.filter((c, i) => a.indexOf(c) === i).join(''); };

export function UniqueDemo() {
  const [text, setText] = useState('google');
  const [mode, setMode] = useState('first');
  const [ci, setCi] = useState(false);
  const [i, setI] = useState(0);
  const [auto, setAuto] = useState(false);
  const chars = useMemo(() => [...text], [text]);
  const key = (c) => (ci ? c.toLowerCase() : c);
  const trace = useMemo(() => {
    const seen = new Set(); let out = '';
    return chars.map((c) => { const dup = seen.has(key(c)); if (!dup) { seen.add(key(c)); out += c; } return { c, dup, seen: [...seen], out }; });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chars, ci]);
  const counts = useMemo(() => { const m = new Map(); chars.forEach((c) => m.set(key(c), (m.get(key(c)) || 0) + 1)); return m; }, [chars, ci]); // eslint-disable-line react-hooks/exhaustive-deps
  const result = mode === 'first' ? (trace.length ? trace[trace.length - 1].out : '')
    : mode === 'once' ? chars.filter((c) => counts.get(key(c)) === 1).join('')
      : String(counts.size === chars.length);
  const agree = !ci && uniqueSet(text) === uniqueManual(text) && uniqueManual(text) === uniqueFilter(text);
  const upto = Math.min(i, trace.length);
  const view = upto ? trace[upto - 1] : { seen: [], out: '' };
  useEffect(() => {
    if (!auto) return undefined;
    if (i >= trace.length) { setAuto(false); return undefined; }
    const id = setTimeout(() => setI((x) => x + 1), 650);
    return () => clearTimeout(id);
  }, [auto, i, trace.length]);
  const edit = (v) => { setText(v); setI(0); setAuto(false); };
  return (
    <Demo
      stage={<>
        <input className="iv-big" value={text} onChange={(e) => edit(e.target.value)} aria-label="Input string" spellCheck={false} />
        {mode === 'first' && <>
          <div className="iv-chars" aria-label="Characters being scanned">
            {chars.map((c, k) => <span key={k} className={k < upto ? (trace[k].dup ? 'dup' : 'new') : k === upto ? 'next' : ''}>{c === ' ' ? '␣' : c}</span>)}
          </div>
          <div className="iv-set"><small>seen = Set</small><div>{view.seen.length ? view.seen.map((c) => <span key={c}>{c}</span>) : <i>empty</i>}</div></div>
          <div className="iv-set"><small>result so far</small><div><strong>{view.out || '…'}</strong></div></div>
        </>}
        {mode === 'once' && (
          <div className="iv-set"><small>counts (pass 1) → keep characters with count 1</small>
            <div>{[...counts].map(([c, n]) => <span key={c} className={n === 1 ? 'keep' : 'drop'}>{c} ×{n}</span>)}</div></div>
        )}
        {mode === 'all' && <Verdict tone={result === 'true' ? 'ok' : 'bad'}>{result === 'true' ? 'Every character is distinct.' : `Repeated character found: “${[...counts].find(([, n]) => n > 1)?.[0]}”.`}</Verdict>}
        <div className="iv-result"><small>Output</small><b>{mode === 'all' ? result : `"${result}"`}</b></div>
      </>}
      controls={<>
        <Seg label="What does “unique” mean?" value={mode} onChange={(v) => { setMode(v); setI(0); setAuto(false); }}
          options={[{ v: 'first', l: 'Keep each once' }, { v: 'once', l: 'Appears once' }, { v: 'all', l: 'All distinct?' }]} />
        <Check label="Case-insensitive" checked={ci} onChange={(v) => { setCi(v); setI(0); }} />
        {mode === 'first' && <div className="pb-row">
          <Btn small tone="primary" disabled={i >= trace.length} onClick={() => { setAuto(false); setI((x) => x + 1); }}>Step →</Btn>
          <Btn small onClick={() => { if (i >= trace.length) setI(0); setAuto((a) => !a); }}>{auto ? '⏸ Pause' : '▶ Play'}</Btn>
          <Btn small onClick={() => { setI(0); setAuto(false); }}>Reset</Btn>
        </div>}
        <div className="pb-row">{['google', 'Google', 'aabbcc', '', 'a😀b😀'].map((x) => <Btn key={x} small onClick={() => edit(x)}>{x === '' ? '(empty)' : x}</Btn>)}</div>
      </>}
      stats={<>
        <Stat label="Length" value={chars.length} />
        <Stat label="Distinct" value={counts.size} />
        <Stat label="Three solutions agree" value={mode === 'first' && !ci ? (agree ? '✔ yes' : '✘ no') : '—'} tone={mode === 'first' && !ci ? (agree ? 'ok' : 'bad') : ''} sub="Set · loop · filter" />
      </>}
      note="Real code runs here: the output is computed by the same functions shown below. Spreading the string with [...s] keeps emoji whole."
    />
  );
}

export const IV_DEMOS = {
  'project-walkthrough': ProjectDemo,
  'lambda-vs-cron': LambdaCronDemo,
  'context-api': ContextDemo,
  'redux-when': ReduxDemo,
  'event-loop': EventLoopDemo,
  'unique-chars': UniqueDemo,
};
