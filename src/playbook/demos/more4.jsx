import { useRef, useState } from 'react';
import { Demo, Slider, Seg, Check, Btn, Stat, Meter, Log, useTick, sum } from '../ui.jsx';

const mono = { margin: 0, fontSize: 12, lineHeight: 1.5, whiteSpace: 'pre-wrap', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', color: '#cdd3e1' };

/* 41 · REST APIs */
const PROPS = { GET: ['safe', 'idempotent'], POST: [], PUT: ['idempotent'], PATCH: [], DELETE: ['idempotent'] };
const REQS = [['GET', '/users'], ['GET', '/users/1'], ['POST', '/users'], ['PUT', '/users/1'], ['DELETE', '/users/1']];
export function RestDemo() {
  const [users, setUsers] = useState([{ id: 1, name: 'Ada' }, { id: 2, name: 'Linus' }]);
  const [twice, setTwice] = useState(false);
  const [log, setLog] = useState([]);
  const nid = useRef(3); const lid = useRef(0);
  const reset = () => { setUsers([{ id: 1, name: 'Ada' }, { id: 2, name: 'Linus' }]); nid.current = 3; setLog([]); };
  const send = (method, path) => {
    let list = users.slice();
    const entries = [];
    for (let i = 0; i < (twice ? 2 : 1); i += 1) {
      const m = path.match(/^\/users\/(\d+)$/);
      const idx = m ? list.findIndex((u) => u.id === Number(m[1])) : -1;
      let code; let body;
      if (method === 'GET' && !m) { code = 200; body = `${list.length} users`; }
      else if (method === 'GET') { code = idx >= 0 ? 200 : 404; body = idx >= 0 ? list[idx].name : 'not_found'; }
      else if (method === 'POST') { const u = { id: nid.current, name: `User ${nid.current}` }; nid.current += 1; list = [...list, u]; code = 201; body = `created #${u.id}`; }
      else if (method === 'PUT') { if (idx >= 0) { list = list.map((u, k) => (k === idx ? { ...u, name: 'Updated' } : u)); code = 200; body = 'replaced'; } else { code = 404; body = 'not_found'; } }
      else { if (idx >= 0) { list = list.filter((_, k) => k !== idx); code = 204; body = 'deleted'; } else { code = 404; body = 'not_found'; } }
      lid.current += 1;
      entries.push({ id: lid.current, text: `${method} ${path} → ${code} ${body}`, tone: code < 300 ? 'ok' : 'warn' });
    }
    setUsers(list);
    setLog((l) => [...entries.reverse(), ...l].slice(0, 8));
  };
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">A tiny <b>/users</b> API. Methods are verbs, URLs are nouns, status codes are the outcome.</p>
        <div className="pb-stages">{users.length ? users.map((u) => <span key={u.id} className="lit">#{u.id} {u.name}</span>) : <span className="off">(no users)</span>}</div>
        <div className="pb-col">{REQS.map(([m, p]) => (
          <div key={m + p} className="pb-row"><Btn onClick={() => send(m, p)}>{m} {p}</Btn>
            {PROPS[m].map((x) => <span key={x} className={`pb-badge ${x === 'safe' ? 'ok' : 'warn'}`}>{x}</span>)}
            {!PROPS[m].length && <span className="pb-badge bad">not idempotent</span>}</div>
        ))}</div>
        <Log items={log} max={8} />
      </>}
      controls={<>
        <Check label="Send each request twice" checked={twice} onChange={setTwice} hint="Simulates a client retry after a timeout." />
        <Btn small onClick={reset}>↺ Reset data</Btn>
      </>}
      stats={<>
        <Stat label="Users in store" value={users.length} />
        <Stat label="Last status" value={log[0] ? log[0].text.split(' → ')[1].split(' ')[0] : '—'} tone={log[0] && log[0].tone === 'ok' ? 'ok' : 'warn'} />
      </>}
      note="Repeating GET, PUT or DELETE leaves the same end state, so a client can safely retry. Repeating POST creates a second resource — that’s why POST retries need an idempotency key."
    />
  );
}

/* 42 · Microservices */
const SVC = [{ n: 'Catalog', base: 30 }, { n: 'Search', base: 20 }, { n: 'Cart', base: 25 }, { n: 'Payments', base: 15 }];
export function MicroDemo() {
  const [arch, setArch] = useState('mono');
  const [x, setX] = useState(1);
  const [crash, setCrash] = useState(false);
  const load = SVC.map((s) => (s.n === 'Search' ? s.base * x : s.base));
  const need = load.map((l) => Math.ceil(l / 25));
  const monoInst = Math.max(...need);
  const inst = arch === 'mono' ? need.map(() => monoInst) : need;
  const cost = arch === 'mono' ? monoInst * 4 : sum(need) * 1.25;
  const up = crash ? (arch === 'mono' ? 0 : 3) : 4;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">{arch === 'mono' ? <>One deployable contains every feature. To add Search capacity you must clone <b>everything</b>.</> : <>Each feature is its own service with its own instances. Scale only what is hot.</>}</p>
        {SVC.map((s, i) => {
          const dead = crash && (arch === 'mono' || s.n === 'Search');
          const util = load[i] / (inst[i] * 25);
          return <Meter key={s.n} tone={dead ? 'bad' : undefined} value={dead ? 1 : util} max={1} label={`${dead ? '💥 ' : ''}${s.n}`} right={dead ? 'down' : `${inst[i]}× instances · ${Math.round(util * 100)}% busy`} />;
        })}
        <p className="pb-dim small">Bars show how busy each feature’s capacity is. Low bars in monolith mode = paid-for capacity sitting idle.</p>
      </>}
      controls={<>
        <Seg label="Architecture" value={arch} onChange={setArch} options={[{ v: 'mono', l: 'Monolith' }, { v: 'micro', l: 'Microservices' }]} />
        <Slider label="Search traffic" value={x} min={1} max={10} onChange={setX} fmt={(v) => `×${v}`} />
        <Check label="Search crashes (memory leak)" checked={crash} onChange={setCrash} />
      </>}
      stats={<>
        <Stat label="Instances" value={sum(inst)} sub={arch === 'mono' ? `${monoInst} full copies` : 'across 4 services'} />
        <Stat label="Relative cost" value={`${cost.toFixed(1)}`} tone={arch === 'micro' && x > 3 ? 'ok' : ''} sub="monolith copy = 4, service = 1.25" />
        <Stat label="Features up" value={`${up}/4`} tone={up === 4 ? 'ok' : up === 0 ? 'bad' : 'warn'} />
      </>}
      note="At low load a monolith is simpler and cheaper — microservices add overhead. Their payoff is independent scaling, fault isolation and team autonomy once the system and organisation are big."
    />
  );
}

/* 43 · AuthN & AuthZ */
const ACTIONS = [
  { l: 'View product catalogue', pub: true },
  { l: 'Edit a profile', own: true },
  { l: 'View invoice #124', own: true },
  { l: 'Delete any user', role: 'admin' },
  { l: 'Refund an order', role: 'admin' },
];
export function AuthzDemo() {
  const [who, setWho] = useState('anon');
  const [other, setOther] = useState(false);
  const [log, setLog] = useState([]);
  const id = useRef(0);
  const decide = (a) => {
    if (a.pub) return [200, 'allowed (public)'];
    if (who === 'anon') return [401, 'not authenticated — who are you?'];
    if (a.role === 'admin') return who === 'admin' ? [200, 'allowed (admin role)'] : [403, 'authenticated but not authorized (needs admin)'];
    if (who === 'admin') return [200, 'allowed (admin role)'];
    return other ? [403, 'role OK, but this object belongs to someone else (ownership check)'] : [200, 'allowed (you own it)'];
  };
  const run = (a) => {
    const [code, why] = decide(a); id.current += 1;
    setLog((l) => [{ id: id.current, text: `${a.l} → ${code} ${why}`, tone: code === 200 ? 'ok' : code === 401 ? 'warn' : 'bad' }, ...l].slice(0, 7));
  };
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Pick an identity, then try actions. <b>401</b> = unknown caller, <b>403</b> = known but not allowed.</p>
        <div className="pb-col">{ACTIONS.map((a) => <Btn key={a.l} onClick={() => run(a)}>{a.l}</Btn>)}</div>
        <Log items={log} max={7} />
      </>}
      controls={<>
        <Seg label="Caller" value={who} onChange={(v) => { setWho(v); setLog([]); }} options={[{ v: 'anon', l: 'Anonymous' }, { v: 'user', l: 'Alice (user)' }, { v: 'admin', l: 'Root (admin)' }]} />
        <Check label="Target is someone else’s data" checked={other} onChange={setOther} hint="Edit profile / invoice that Alice doesn’t own." />
      </>}
      stats={<>
        <Stat label="Authenticated" value={who === 'anon' ? 'no' : 'yes'} tone={who === 'anon' ? 'bad' : 'ok'} />
        <Stat label="Role" value={who === 'anon' ? '—' : who} />
      </>}
      note="Authentication answers “who”; authorization answers “may they, on this object”. Checking only the role — without ownership — is the classic IDOR bug."
    />
  );
}

/* 44 · Consistent hashing */
const H = (s) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
  return h >>> 0;
};
const KEYS = Array.from({ length: 400 }, (_, i) => `key-${i}`);
const COLORS = ['#ff7a59', '#4cc9f0', '#3ddc84', '#b57bff', '#f5c542', '#ff5fa2', '#7ee0d1', '#9aa6ff', '#ffb36b', '#c3e86b'];
const buildRing = (nodes, vn) => nodes.flatMap((n) => Array.from({ length: vn }, (_, i) => ({ h: H(`node-${n}#${i}`), n }))).sort((a, b) => a.h - b.h);
const ringOwner = (ring, key) => { const hk = H(key); return (ring.find((p) => p.h >= hk) || ring[0]).n; };
const modOwner = (nodes, key) => nodes[H(key) % nodes.length];
export function HashRingDemo() {
  const [nodes, setNodes] = useState([0, 1, 2, 3]);
  const [next, setNext] = useState(4);
  const [vn, setVn] = useState(40);
  const [moved, setMoved] = useState(null);
  const ring = buildRing(nodes, vn);
  const own = KEYS.map((k) => ringOwner(ring, k));
  const counts = nodes.map((n) => own.filter((o) => o === n).length);
  const imb = Math.max(...counts) / (KEYS.length / nodes.length);
  const change = (newNodes) => {
    const r2 = buildRing(newNodes, vn);
    const mod = KEYS.filter((k) => modOwner(nodes, k) !== modOwner(newNodes, k)).length;
    const con = KEYS.filter((k) => ringOwner(ring, k) !== ringOwner(r2, k)).length;
    setMoved({ mod: Math.round((mod / KEYS.length) * 100), con: Math.round((con / KEYS.length) * 100) });
    setNodes(newNodes);
  };
  const add = () => { if (nodes.length >= 10) return; change([...nodes, next]); setNext(next + 1); };
  const remove = () => { if (nodes.length <= 2) return; change(nodes.slice(0, -1)); };
  const R = 80; const C = 100;
  const pt = (h, r) => [C + r * Math.sin((h / 4294967296) * 2 * Math.PI), C - r * Math.cos((h / 4294967296) * 2 * Math.PI)];
  return (
    <Demo
      stage={<>
        <svg viewBox="0 0 200 200" style={{ width: '100%', maxWidth: 260, margin: '0 auto', display: 'block' }} role="img" aria-label="hash ring">
          <circle cx={C} cy={C} r={R} fill="none" stroke="rgba(255,255,255,.18)" strokeWidth="2" />
          {KEYS.filter((_, i) => i % 4 === 0).map((k) => { const [x, y] = pt(H(k), R - 12); return <circle key={k} cx={x} cy={y} r="1.6" fill={COLORS[ringOwner(ring, k) % 10]} opacity=".8" />; })}
          {ring.map((p, i) => { const [x, y] = pt(p.h, R); return <circle key={i} cx={x} cy={y} r={vn > 20 ? 2.2 : 4} fill={COLORS[p.n % 10]} stroke="#0a0c16" strokeWidth=".6" />; })}
          <text x={C} y={C + 4} textAnchor="middle" fontSize="11" fill="#9aa3b8">{nodes.length} nodes</text>
        </svg>
        <div className="pb-stages">{nodes.map((n, i) => <span key={n} className="lit" style={{ borderColor: COLORS[n % 10] }}>Node {n}: {counts[i]} keys</span>)}</div>
        <div className="pb-row"><Btn tone="primary" onClick={add}>➕ Add node</Btn><Btn onClick={remove}>➖ Remove node</Btn></div>
      </>}
      controls={<>
        <Slider label="Virtual nodes per server" value={vn} min={1} max={150} onChange={(v) => { setVn(v); setMoved(null); }} hint="More points on the ring = smoother balance." />
      </>}
      stats={<>
        <Stat label="Keys moved: hash % N" value={moved ? `${moved.mod}%` : '—'} tone={moved ? 'bad' : ''} sub="almost everything" />
        <Stat label="Keys moved: ring" value={moved ? `${moved.con}%` : '—'} tone={moved ? 'ok' : ''} sub="≈ 1 / N" />
        <Stat label="Load imbalance" value={`${imb.toFixed(2)}×`} tone={imb < 1.25 ? 'ok' : 'warn'} sub="busiest ÷ average" />
      </>}
      note="Dots on the ring are node positions; faint dots are keys coloured by owner. A key belongs to the next node clockwise. Adding a node steals only the keys just before it."
    />
  );
}

/* 45 · Thread pooling */
const CORES = 8;
export function ThreadPoolDemo() {
  const [mode, setMode] = useState('pool');
  const [size, setSize] = useState(8);
  const [rate, setRate] = useState(30);
  const [dur, setDur] = useState(0.2);
  const [view, setView] = useState({ active: 0, queue: 0, done: 0, rej: 0, tput: 0, lat: 0, crashed: false });
  const S = useRef({ active: [], queue: [], done: 0, rej: 0, acc: 0, t: 0, win: [], lats: [], crashed: false });
  const P = useRef({}); P.current = { mode, size, rate, dur };
  const reset = () => { S.current = { active: [], queue: [], done: 0, rej: 0, acc: 0, t: 0, win: [], lats: [], crashed: false }; };
  useTick(() => {
    const s = S.current; const p = P.current;
    if (!s.crashed) {
      s.t += 0.05; s.acc += p.rate / 20;
      while (s.acc >= 1) {
        s.acc -= 1;
        const task = { rem: p.dur, born: s.t };
        if (p.mode === 'pool') { if (s.active.length < p.size) s.active.push(task); else if (s.queue.length < 50) s.queue.push(task); else s.rej += 1; }
        else s.active.push(task);
      }
      if (p.mode === 'per' && s.active.length >= 400) s.crashed = true;
      const n = s.active.length;
      const speed = n ? Math.min(1, CORES / n) / (1 + n / 120) : 0;
      s.active.forEach((a) => { a.rem -= speed * 0.05; });
      const fin = s.active.filter((a) => a.rem <= 0);
      s.active = s.active.filter((a) => a.rem > 0);
      fin.forEach((a) => { s.done += 1; s.lats.push(s.t - a.born); });
      if (s.lats.length > 30) s.lats = s.lats.slice(-30);
      while (p.mode === 'pool' && s.active.length < p.size && s.queue.length) s.active.push(s.queue.shift());
      s.win.push(fin.length); if (s.win.length > 40) s.win.shift();
    }
    const lat = s.lats.length ? sum(s.lats) / s.lats.length : 0;
    setView({ active: s.active.length, queue: s.queue.length, done: s.done, rej: s.rej, tput: sum(s.win) / (s.win.length * 0.05 || 1), lat, crashed: s.crashed });
  }, 50);
  const slots = Math.min(64, mode === 'pool' ? size : Math.max(view.active, 8));
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">{CORES} CPU cores. Each task needs {dur.toFixed(1)} s of CPU. {mode === 'pool' ? `A pool of ${size} workers pulls from a queue (max 50).` : 'Every request spawns its own thread — no limit.'}</p>
        <div className="pb-card slim"><b>🧵 Threads {view.crashed ? '💥 OUT OF MEMORY' : `(${view.active} busy)`}</b>
          <div className="pb-slots big">{Array.from({ length: slots }, (_, i) => <i key={i} className={i < view.active ? 'busy' : 'idle'} />)}</div>
          {view.active > slots && <small className="pb-dim">…and {view.active - slots} more</small>}</div>
        {mode === 'pool' && <Meter value={view.queue} max={50} label="Work queue" right={`${view.queue} / 50`} />}
        <Btn small onClick={reset}>↺ Reset</Btn>
      </>}
      controls={<>
        <Seg label="Model" value={mode} onChange={(v) => { setMode(v); reset(); }} options={[{ v: 'pool', l: 'Thread pool' }, { v: 'per', l: 'Thread per request' }]} />
        <Slider label="Pool size" value={size} min={1} max={64} onChange={setSize} disabled={mode !== 'pool'} />
        <Slider label="Arrival rate" value={rate} min={5} max={150} onChange={setRate} fmt={(v) => `${v}/s`} />
        <Slider label="Task CPU time" value={dur} min={0.05} max={0.6} step={0.05} onChange={setDur} fmt={(v) => `${v.toFixed(2)} s`} />
      </>}
      stats={<>
        <Stat label="Throughput" value={`${view.tput.toFixed(0)}/s`} tone={view.tput >= rate * 0.9 ? 'ok' : 'warn'} sub={`capacity ≈ ${Math.round(CORES / dur)}/s`} />
        <Stat label="Avg latency" value={`${view.lat.toFixed(2)} s`} tone={view.lat < dur * 2 ? 'ok' : 'warn'} />
        <Stat label="Rejected" value={view.rej} tone={view.rej ? 'bad' : 'ok'} />
        <Stat label="Completed" value={view.done} />
      </>}
      note="Past about one thread per core, extra runnable threads only add context-switch overhead and memory. A bounded pool + bounded queue keeps work flowing and fails fast when overloaded."
    />
  );
}

/* 46 · Design patterns */
export function PatternsDemo() {
  const [p, setP] = useState('strategy');
  const [ship, setShip] = useState('standard');
  const [extra, setExtra] = useState(false);
  const rules = { standard: 5, express: 15, pickup: 0, ...(extra ? { drone: 9 } : {}) };
  const [subs, setSubs] = useState({ email: true, sms: false, analytics: true });
  const [feed, setFeed] = useState([]);
  const fid = useRef(0);
  const [dec, setDec] = useState({ log: true, cache: true, retry: false });
  const cache = useRef(null);
  const publish = () => {
    const lines = Object.keys(subs).filter((k) => subs[k]).map((k) => ({ id: (fid.current += 1), text: `→ ${k} handler received OrderPlaced`, tone: 'ok' }));
    setFeed(lines.length ? lines : [{ id: (fid.current += 1), text: 'No subscribers — publisher doesn’t care.', tone: 'warn' }]);
  };
  const call = () => {
    const out = [];
    if (dec.log) out.push('log: getUser(42) start');
    if (dec.cache && cache.current) out.push('cache: HIT — inner call skipped');
    else {
      let tries = 1; const ok = () => Math.random() > 0.5;
      let res = ok();
      if (!res && dec.retry) { while (!res && tries < 3) { tries += 1; res = ok(); } }
      out.push(res ? `fetchUser: ok${tries > 1 ? ` after ${tries} attempts (retry)` : ''}` : `fetchUser: FAILED${dec.retry ? ' after 3 attempts' : ' (no retry decorator)'}`);
      if (res && dec.cache) { cache.current = true; out.push('cache: stored result'); }
    }
    if (dec.log) out.push('log: done');
    setFeed(out.map((t) => ({ id: (fid.current += 1), text: t, tone: t.includes('FAILED') ? 'bad' : t.includes('HIT') ? 'ok' : '' })));
  };
  const chain = [dec.log && 'Logging', dec.cache && 'Cache', dec.retry && 'Retry', 'fetchUser'].filter(Boolean).join(' → ');
  return (
    <Demo
      stage={<>
        <Seg label="Pattern" value={p} onChange={(v) => { setP(v); setFeed([]); }} options={[{ v: 'strategy', l: 'Strategy' }, { v: 'observer', l: 'Observer' }, { v: 'decorator', l: 'Decorator' }]} />
        {p === 'strategy' && <>
          <p className="pb-hintline">Same cart, same <code>quote()</code> call — only the injected shipping strategy changes.</p>
          <div className="pb-stages">{Object.keys(rules).map((k) => <span key={k} className={ship === k ? 'lit' : ''} style={{ cursor: 'pointer' }} onClick={() => setShip(k)}>{k}</span>)}</div>
          <Log items={[{ id: 1, text: `quote(cart, ${ship}) → items $80 + shipping $${rules[ship] ?? 5} = $${80 + (rules[ship] ?? 5)}`, tone: 'ok' }]} />
          <Btn small onClick={() => setExtra(true)} disabled={extra}>➕ Add a new “drone” strategy (no existing code edited)</Btn>
        </>}
        {p === 'observer' && <>
          <p className="pb-hintline">The publisher announces an event; whoever subscribed reacts. It never references them.</p>
          <div className="pb-row">{Object.keys(subs).map((k) => <Check key={k} label={k} checked={subs[k]} onChange={(v) => setSubs({ ...subs, [k]: v })} />)}</div>
          <Btn tone="primary" onClick={publish}>📣 publish(OrderPlaced)</Btn>
          <Log items={feed} />
        </>}
        {p === 'decorator' && <>
          <p className="pb-hintline">Wrap one function with behaviours — the caller’s code never changes.</p>
          <div className="pb-row">{[['log', 'Logging'], ['cache', 'Cache'], ['retry', 'Retry']].map(([k, l]) => <Check key={k} label={l} checked={dec[k]} onChange={(v) => { cache.current = null; setDec({ ...dec, [k]: v }); }} />)}</div>
          <div className="pb-stages"><span className="lit">{chain}</span></div>
          <Btn tone="primary" onClick={call}>getUser(42)</Btn>
          <Log items={feed} />
        </>}
      </>}
      note="Three of the most-used patterns. Each removes a growing if/else or copy-pasted wrapper by putting the variation behind a stable interface."
    />
  );
}

/* 47 · SOLID */
const SOLID = {
  S: { n: 'Single Responsibility', req: 'Change how invoices are emailed', before: 4, after: 1,
    bad: 'class InvoiceService {\n  create() { /* business rules */ }\n  toPdf()  { /* rendering */ }\n  save()   { /* SQL */ }\n  email()  { /* SMTP */ }\n}', good: 'class InvoiceCalculator { create() {} }\nclass InvoicePdf       { render() {} }\nclass InvoiceRepo      { save() {} }\nclass InvoiceMailer    { send() {} }', note: 'The email change touches only InvoiceMailer.' },
  O: { n: 'Open / Closed', req: 'Add a “Black Friday” discount', before: 3, after: 0,
    bad: 'function price(c, type) {\n  if (type === "member") …\n  else if (type === "bulk") …\n  // edit here for every new type\n}', good: 'interface Discount { apply(c): number }\nclass Member implements Discount {…}\nclass Bulk   implements Discount {…}\n// new: class BlackFriday implements Discount {…}', note: 'New class + registration; the checkout code is untouched.' },
  L: { n: 'Liskov Substitution', req: 'Add a Penguin bird', before: 2, after: 0,
    bad: 'class Bird { fly() {} }\nclass Penguin extends Bird {\n  fly() { throw new Error("can’t fly"); }  // breaks callers\n}', good: 'class Bird { eat() {} }\nclass FlyingBird extends Bird { fly() {} }\nclass Penguin extends Bird { swim() {} }', note: 'Callers that need fly() ask for FlyingBird; nothing breaks.' },
  I: { n: 'Interface Segregation', req: 'Add a read-only report client', before: 3, after: 0,
    bad: 'interface Repo { get(); list(); save(); delete(); purge(); }\n// ReportClient must stub save/delete/purge', good: 'interface Reader { get(); list(); }\ninterface Writer { save(); delete(); }\n// ReportClient depends on Reader only', note: 'Clients depend only on the methods they use.' },
  D: { n: 'Dependency Inversion', req: 'Switch from MySQL to Postgres', before: 5, after: 1,
    bad: 'class Orders {\n  db = new MySqlClient();   // concrete\n}', good: 'class Orders {\n  constructor(private db: Database) {}   // abstraction\n}\n// composition root picks Postgres', note: 'Only the wiring changes; business code is untouched.' },
};
export function SolidDemo() {
  const [k, setK] = useState('S');
  const [after, setAfter] = useState(false);
  const [asked, setAsked] = useState(false);
  const d = SOLID[k];
  const files = after ? d.after : d.before;
  return (
    <Demo
      stage={<>
        <Seg label="Principle" value={k} onChange={(v) => { setK(v); setAsked(false); }} options={Object.keys(SOLID).map((x) => ({ v: x, l: x, t: SOLID[x].n }))} />
        <p className="pb-hintline"><b>{d.n}</b> — {after ? 'after the refactor' : 'before: the smell'}</p>
        <div className="pb-card slim"><pre style={mono}>{after ? d.good : d.bad}</pre></div>
        <Btn tone="primary" onClick={() => setAsked(true)}>📥 New requirement: {d.req}</Btn>
        {asked && <p className="pb-note" style={{ color: files ? '#ff8a93' : '#5fe39a' }}>{files ? `${files} existing file${files > 1 ? 's' : ''} must be edited and retested.` : 'No existing code edited — only new code added.'} {after && d.note}</p>}
      </>}
      controls={<Check label="After refactor" checked={after} onChange={setAfter} hint="Toggle to compare the design." />}
      stats={<>
        <Stat label="Files touched (before)" value={d.before} tone="bad" />
        <Stat label="Files touched (after)" value={d.after} tone="ok" />
      </>}
      note="SOLID isn’t about more classes — it’s about making the next change cheap. Apply it where requirements actually change, not everywhere."
    />
  );
}

/* 48 · Dependency injection */
export function DiDemo() {
  const [wire, setWire] = useState('hard');
  const [impl, setImpl] = useState('fake');
  const [down, setDown] = useState(false);
  const [res, setRes] = useState(null);
  const run = () => {
    const real = wire === 'hard' || impl === 'real';
    if (!real) setRes({ ms: 1, ok: true, side: 'none', line: 'FakeGateway.charge() returned "rcpt_test" instantly.' });
    else if (down) setRes({ ms: 3000, ok: false, side: 'none', line: 'StripeGateway: ETIMEDOUT — the test failed for a reason that has nothing to do with your code.' });
    else setRes({ ms: 800, ok: true, side: '💳 a real card was charged', line: 'StripeGateway.charge() hit the live network.' });
  };
  return (
    <Demo
      stage={<>
        <pre style={mono}>{wire === 'hard'
          ? 'class OrderService {\n  gateway = new StripeGateway();   // hard-wired\n}'
          : `class OrderService {\n  constructor(gateway: PaymentGateway) {…}\n}\nnew OrderService(new ${impl === 'fake' ? 'FakeGateway' : 'StripeGateway'}())`}</pre>
        <Btn tone="primary" onClick={run}>▶ Run unit test: place order</Btn>
        {res && <p className="pb-note" style={{ color: res.ok ? '#5fe39a' : '#ff8a93' }}>{res.ok ? '✅ passed' : '❌ failed'} — {res.line}</p>}
      </>}
      controls={<>
        <Seg label="How the service gets its gateway" value={wire} onChange={(v) => { setWire(v); setRes(null); }} options={[{ v: 'hard', l: 'Hard-coded' }, { v: 'inject', l: 'Injected' }]} />
        <Seg label="Injected implementation" value={impl} onChange={(v) => { setImpl(v); setRes(null); }} options={[{ v: 'fake', l: 'Fake (test)' }, { v: 'real', l: 'Stripe (prod)' }]} />
        <Check label="Stripe is down" checked={down} onChange={(v) => { setDown(v); setRes(null); }} />
      </>}
      stats={<>
        <Stat label="Test time" value={res ? `${res.ms >= 1000 ? res.ms / 1000 + ' s' : res.ms + ' ms'}` : '—'} tone={res && res.ms < 50 ? 'ok' : 'warn'} />
        <Stat label="Side effects" value={res ? res.side : '—'} tone={res && res.side !== 'none' ? 'bad' : 'ok'} />
      </>}
      note="Same business code, different wiring. Production injects the real gateway; tests inject a fake. The service never knows — which is exactly what makes it testable and swappable."
    />
  );
}
