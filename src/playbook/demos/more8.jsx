import { useRef, useState } from 'react';
import { Demo, Slider, Seg, Check, Btn, Stat, Meter, Log, useTick, sum } from '../ui.jsx';

const mono = { margin: 0, fontSize: 12, lineHeight: 1.5, whiteSpace: 'pre-wrap', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', color: '#cdd3e1' };

/* 81 · Microservices */
const SVC = [{ n: 'Catalog', base: 30 }, { n: 'Search', base: 20 }, { n: 'Cart', base: 25 }, { n: 'Payments', base: 15 }];
export function MicroDemo() {
  const [arch, setArch] = useState('mono');
  const [x, setX] = useState(1);
  const [crash, setCrash] = useState(false);
  const load = SVC.map((s) => (s.n === 'Search' ? s.base * x : s.base));
  const need = load.map((l) => Math.ceil(l / 25));
  const monoInst = Math.max(...need);
  // every service runs at least two instances so that one can fail
  const inst = arch === 'mono' ? need.map(() => monoInst) : need.map((k) => Math.max(2, k));
  const cost = arch === 'mono' ? monoInst * 4 : sum(inst) * 1.25;
  const up = crash ? (arch === 'mono' ? 0 : 3) : 4;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">{arch === 'mono' ? <>One deployable contains every feature. To add Search capacity you must clone <b>everything</b>.</> : <>Each feature is its own service with at least two instances of its own. Scale only what is hot.</>}</p>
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

/* 82 · AuthN & AuthZ */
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

/* 83 · Thread pooling */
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
      note="For CPU-bound work like this, threads beyond about one per core only add context-switch overhead and memory (work that waits on I/O can use more). The crash point here is illustrative. A bounded pool + bounded queue keeps work flowing and fails fast when overloaded."
    />
  );
}

/* 84 · Design patterns */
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

/* 85 · SOLID */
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

/* 86 · Dependency injection */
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

/* 87 · ACID */
export function AcidDemo() {
  const [bal, setBal] = useState({ a: 100, b: 50 });
  const [amt, setAmt] = useState(30);
  const [crash, setCrash] = useState('none');
  const [tx, setTx] = useState(true);
  const [rule, setRule] = useState(true);
  const [msg, setMsg] = useState(null);
  const transfer = () => {
    if (rule && bal.a - amt < 0) { setMsg({ tone: 'warn', t: `Consistency: CHECK (balance ≥ 0) failed — transaction rejected, nothing changed.` }); return; }
    if (crash === 'mid') {
      if (tx) setMsg({ tone: 'ok', t: '💥 Crash after the debit, before the credit — recovery ROLLS BACK the debit (atomicity). Nothing changed.' });
      else { setBal({ a: bal.a - amt, b: bal.b }); setMsg({ tone: 'bad', t: `💥 Crash after the debit, before the credit. $${amt} has vanished.` }); }
      return;
    }
    setBal({ a: bal.a - amt, b: bal.b + amt });
    setMsg({ tone: 'ok', t: `Committed: Alice → Bob $${amt}. Both updates became durable together.` });
  };
  const total = bal.a + bal.b;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Transfer money from <b>Alice</b> to <b>Bob</b>. Total money in the bank must always be $150.</p>
        <div className="pb-two">
          <div className="pb-card slim"><b>👩 Alice</b><span style={{ fontSize: 26, fontWeight: 800 }}>${bal.a}</span></div>
          <div className="pb-card slim"><b>👨 Bob</b><span style={{ fontSize: 26, fontWeight: 800 }}>${bal.b}</span></div>
        </div>
        <div className="pb-row"><Btn tone="primary" onClick={transfer}>Transfer ${amt}</Btn><Btn small onClick={() => { setBal({ a: 100, b: 50 }); setMsg(null); }}>↺ Reset</Btn></div>
        {msg && <p className="pb-note" style={{ color: msg.tone === 'ok' ? '#5fe39a' : msg.tone === 'warn' ? '#f5c542' : '#ff8a93' }}>{msg.t}</p>}
      </>}
      controls={<>
        <Slider label="Amount" value={amt} min={10} max={150} step={10} onChange={setAmt} fmt={(v) => `$${v}`} />
        <Seg label="Failure injection" value={crash} onChange={setCrash} options={[{ v: 'none', l: 'None' }, { v: 'mid', l: 'Crash mid-transfer' }]} />
        <Check label="Wrap in a transaction" checked={tx} onChange={setTx} hint="BEGIN … COMMIT (atomicity)." />
        <Check label="Enforce CHECK balance ≥ 0" checked={rule} onChange={setRule} hint="Consistency constraint." />
      </>}
      stats={<>
        <Stat label="Total money" value={`$${total}`} tone={total === 150 ? 'ok' : 'bad'} sub="invariant: $150" />
        <Stat label="Alice ≥ 0" value={bal.a >= 0 ? 'yes' : 'NO'} tone={bal.a >= 0 ? 'ok' : 'bad'} />
      </>}
      note="Atomicity (all-or-nothing) and consistency (constraints) are visible here. Isolation and durability are covered in lessons 88 and 94."
    />
  );
}

/* 88 · Isolation levels */
const LEVELS = [{ v: 0, l: 'Read Uncommitted' }, { v: 1, l: 'Read Committed' }, { v: 2, l: 'Repeatable Read' }, { v: 3, l: 'Serializable' }];
export function IsolationDemo() {
  const [lv, setLv] = useState(1);
  const rows = [
    { name: 'Dirty read', how: 'T2 sets balance 100→70 (uncommitted) then rolls back. T1 reads.', a: 100, b: lv === 0 ? 70 : 100, bad: lv === 0, why: lv === 0 ? 'T1 saw 70 — a value that never officially existed.' : 'T1 only sees committed data.' },
    { name: 'Non-repeatable read', how: 'T1 reads balance. T2 commits 100→70. T1 reads again.', a: 100, b: lv <= 1 ? 70 : 100, bad: lv <= 1, why: lv <= 1 ? 'Same row, two different answers in one transaction.' : 'T1 keeps reading from its snapshot.' },
    { name: 'Phantom read', how: 'T1 counts orders > $50. T2 inserts one and commits. T1 counts again.', a: 2, b: lv <= 2 ? 3 : 2, bad: lv <= 2, why: lv <= 2 ? 'A new row appeared (classic definition; some engines prevent it at this level).' : 'Serializable prevents even new matching rows.' },
  ];
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Choose a level; see what T1 observes while T2 runs concurrently.</p>
        <table className="pb-table">
          <thead><tr><th>Anomaly</th><th>T1 first read</th><th>T1 second read</th><th>Result</th></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.name}><td><b>{r.name}</b><br /><small className="pb-dim">{r.how}</small></td><td>{r.a}</td><td style={{ color: r.bad ? '#ff8a93' : '#5fe39a', fontWeight: 700 }}>{r.b}</td>
              <td><span className={`pb-badge ${r.bad ? 'bad' : 'ok'}`}>{r.bad ? 'ALLOWED ⚠' : 'prevented ✓'}</span><br /><small className="pb-dim">{r.why}</small></td></tr>
          ))}</tbody>
        </table>
      </>}
      controls={<Seg label="Isolation level" value={lv} onChange={setLv} options={LEVELS} />}
      stats={<>
        <Stat label="Anomalies allowed" value={rows.filter((r) => r.bad).length} tone={rows.some((r) => r.bad) ? 'warn' : 'ok'} sub="of 3 shown" />
        <Stat label="Concurrency" value={['highest', 'high', 'medium', 'lowest'][lv]} tone={lv < 2 ? 'ok' : 'warn'} />
      </>}
      note="Stronger isolation = fewer surprises but more blocking or aborted transactions. Pick the weakest level that keeps your invariants safe."
    />
  );
}

/* 89 · Deadlocks */
const TL = {
  opp: [
    { m: 'Start: both transactions begin.', s: [[], null, 'running', [], null, 'running'] },
    { m: 'T1: LOCK row A ✔', s: [['A'], null, 'running', [], null, 'running'] },
    { m: 'T2: LOCK row B ✔', s: [['A'], null, 'running', ['B'], null, 'running'] },
    { m: 'T1: wants B — held by T2, so it waits…', s: [['A'], 'B', 'waiting', ['B'], null, 'running'] },
    { m: 'T2: wants A — held by T1, so it waits… 🔁 CYCLE: T1 → T2 → T1', s: [['A'], 'B', 'waiting', ['B'], 'A', 'waiting'], dead: true },
  ],
  detect: [
    { m: 'DB deadlock detector finds the cycle → aborts T2 (victim), releasing B.', s: [['A'], 'B', 'waiting', [], null, 'aborted'] },
    { m: 'T1: LOCK B ✔ and COMMIT. Locks released.', s: [[], null, 'committed', [], null, 'aborted'] },
    { m: 'T2 retries from the start and succeeds. (Your code must retry!)', s: [[], null, 'committed', [], null, 'committed'] },
  ],
  same: [
    { m: 'Start: both transactions begin.', s: [[], null, 'running', [], null, 'running'] },
    { m: 'T1: LOCK row A ✔ (lower id first)', s: [['A'], null, 'running', [], null, 'running'] },
    { m: 'T2: wants A (lower id first) — waits for T1. No cycle possible.', s: [['A'], null, 'running', [], 'A', 'waiting'] },
    { m: 'T1: LOCK row B ✔', s: [['A', 'B'], null, 'running', [], 'A', 'waiting'] },
    { m: 'T1: COMMIT — releases A and B.', s: [[], null, 'committed', [], 'A', 'running'] },
    { m: 'T2: LOCK A ✔, LOCK B ✔, COMMIT.', s: [[], null, 'committed', [], null, 'committed'] },
  ],
};
export function DeadlockDemo() {
  const [order, setOrder] = useState('opp');
  const [detector, setDetector] = useState(false);
  const [step, setStep] = useState(0);
  const steps = order === 'same' ? TL.same : detector ? [...TL.opp, ...TL.detect] : TL.opp;
  const cur = steps[Math.min(step, steps.length - 1)];
  const [h1, w1, st1, h2, w2, st2] = cur.s;
  const deadlocked = order === 'opp' && !detector && step >= TL.opp.length - 1;
  const card = (name, holds, wait, st) => (
    <div className={`pb-card slim ${st === 'aborted' ? 'danger' : ''}`}><b>{name} <span className={`pb-badge ${st === 'committed' ? 'ok' : st === 'aborted' ? 'bad' : st === 'waiting' ? 'warn' : ''}`}>{st}</span></b>
      <div className="pb-kv"><span>holds</span><b>{holds.length ? holds.map((r) => `🔒${r}`).join(' ') : '—'}</b><span>waiting for</span><b>{wait ? `⏳ ${wait}` : '—'}</b></div></div>
  );
  return (
    <Demo
      stage={<>
        <div className="pb-two">{card('T1', h1, w1, st1)}{card('T2', h2, w2, st2)}</div>
        <p className="pb-note" style={{ color: deadlocked ? '#ff8a93' : undefined }}>{cur.m}{deadlocked && ' ☠️ Both wait forever — requests hang until something intervenes.'}</p>
        <div className="pb-row"><Btn tone="primary" onClick={() => setStep((s) => Math.min(s + 1, steps.length - 1))} disabled={step >= steps.length - 1}>Next step ▶</Btn><Btn small onClick={() => setStep(0)}>↺ Restart</Btn></div>
      </>}
      controls={<>
        <Seg label="Lock order" value={order} onChange={(v) => { setOrder(v); setStep(0); }} options={[{ v: 'opp', l: 'T1: A→B, T2: B→A' }, { v: 'same', l: 'Both: A→B' }]} />
        <Check label="Deadlock detector / lock timeout" checked={detector} onChange={(v) => { setDetector(v); setStep(0); }} disabled={order === 'same'} hint="Aborts a victim to break the cycle." />
      </>}
      stats={<>
        <Stat label="Step" value={`${Math.min(step, steps.length - 1) + 1}/${steps.length}`} />
        <Stat label="State" value={deadlocked ? 'DEADLOCK' : st1 === 'committed' && st2 === 'committed' ? 'done' : 'running'} tone={deadlocked ? 'bad' : 'ok'} />
      </>}
      note="Deadlock needs a cycle. Always lock rows in one global order and the cycle can never form; keep a detector and retry logic as the safety net."
    />
  );
}

/* 90 · Race conditions */
export function RaceDemo() {
  const [clients, setClients] = useState(10);
  const [lat, setLat] = useState(30);
  const [atomic, setAtomic] = useState(false);
  const [res, setRes] = useState(null);
  const run = () => {
    const TOTAL = 1000; const per = Math.ceil(TOTAL / clients); const ev = []; let op = 0;
    for (let c = 0; c < clients && op < TOTAL; c += 1) {
      let t = Math.random() * lat;
      for (let i = 0; i < per && op < TOTAL; i += 1) {
        ev.push({ t, k: 'r', op }); ev.push({ t: t + lat, k: 'w', op });
        t += lat + 0.001 + Math.random() * lat * 0.5; op += 1;
      }
    }
    ev.sort((a, b) => a.t - b.t || (a.k === 'w' ? -1 : 1));
    let counter = 0; const seen = {};
    ev.forEach((e) => { if (e.k === 'r') seen[e.op] = counter; else counter = atomic ? counter + 1 : seen[e.op] + 1; });
    setRes({ final: counter, lost: TOTAL - counter });
  };
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">{clients} clients each “like” a post. Expected final count: <b>1000</b>. Each like = {atomic ? <code>UPDATE … SET likes = likes + 1</code> : <>read <code>likes</code>, add 1 in code, write it back</>}.</p>
        <div className="pb-flow"><span>read likes</span><i>→</i><span>+1 (in app)</span><i>→</i><span>write likes</span></div>
        <Btn tone="primary" onClick={run}>Run 1,000 likes</Btn>
        {res && <Meter value={res.final} max={1000} tone={res.lost ? 'bad' : 'ok'} label="Final counter" right={`${res.final} / 1000`} />}
      </>}
      controls={<>
        <Slider label="Concurrent clients" value={clients} min={1} max={50} onChange={setClients} />
        <Slider label="Read→write latency" value={lat} min={1} max={100} onChange={setLat} fmt={(v) => `${v} ms`} />
        <Check label="Atomic increment" checked={atomic} onChange={setAtomic} hint="One indivisible operation in the database." />
      </>}
      stats={<>
        <Stat label="Final value" value={res ? res.final : '—'} />
        <Stat label="Lost updates" value={res ? res.lost : '—'} tone={res ? (res.lost ? 'bad' : 'ok') : ''} />
      </>}
      note="No error is ever raised — updates silently disappear. More concurrency or a wider read→write gap means more overlap. Make the operation atomic, or let the database arbitrate."
    />
  );
}

