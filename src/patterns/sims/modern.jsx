import { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Btn, Check, Demo, Log, Meter, Seg, Stat } from '../../playbook/ui.jsx';
import { Board, Line, PatternSwitch, Pop, useFx } from './kit.jsx';

/* ---------- Dependency Injection: plug parts into a service ---------- */
const SLOTS = {
  payments: { icon: '💳', real: ['Stripe', 900, 'charged a real $99'], fake: ['Fake payments', 1, 'pretended to charge'] },
  orders: { icon: '🗄️', real: ['Postgres', 350, 'wrote a real row'], fake: ['In-memory list', 1, 'kept it in memory'] },
  mailer: { icon: '📧', real: ['Email service', 600, 'emailed a real customer'], fake: ['Fake inbox', 1, 'noted the email'] },
};
export function DiSim() {
  const fx = useFx();
  const [plug, setPlug] = useState({ payments: 'real', orders: 'real', mailer: 'real' });
  const [net, setNet] = useState(true);
  const [res, setRes] = useState(null);
  const [st, setSt] = useState({});
  const set = (p) => { fx.reset(); setPlug(p); setRes(null); setSt({}); };
  const runTest = () => fx.run(async () => {
    setRes(null); setSt({});
    let ms = 1; let real = 0;
    for (const [k, s] of Object.entries(SLOTS)) {
      const isReal = plug[k] === 'real';
      const [name, t, did] = s[plug[k]];
      await fx.fly('svc', k, { label: isReal ? 'network call' : 'call', tone: isReal ? 'warn' : 'ok', dur: isReal ? 900 : 260 });
      if (isReal && !net) { setSt((x) => ({ ...x, [k]: 'bad' })); fx.say(`${name}: no internet. The test fails, though the code is fine.`, 'bad'); setRes({ ok: false, ms: 5000, real }); return; }
      ms += t; if (isReal) real += 1;
      setSt((x) => ({ ...x, [k]: isReal ? 'warn' : 'ok' }));
      fx.say(`${s.icon} ${name} ${did}`, isReal ? 'warn' : 'ok');
    }
    setRes({ ok: true, ms, real });
  });
  const all = (v) => set({ payments: v, orders: v, mailer: v });
  return (
    <Demo
      stage={<>
        <Board h={300} flights={fx.flights} disabled={fx.busy} onNode={(id) => set({ ...plug, [id]: plug[id] === 'real' ? 'fake' : 'real' })}
          links={Object.keys(SLOTS).map((k) => ['svc', k, plug[k] === 'fake' ? 'ok' : 'warn'])}
          nodes={{
            svc: { x: 50, y: 24, icon: '📦', label: 'OrderService', sub: 'never edited', s: res ? (res.ok ? 'ok' : 'bad') : 'hot', fixed: true },
            ...Object.fromEntries(Object.entries(SLOTS).map(([k, s], i) => [k, { x: 17 + i * 33, y: 76, icon: plug[k] === 'real' ? s.icon : '🎭', label: s[plug[k]][0], sub: 'tap to swap', s: st[k] ?? '' }])),
          }} />
        <Line>new OrderService({'{'} {Object.keys(SLOTS).map((k) => `${k}: ${plug[k]}`).join(', ')} {'}'})</Line>
      </>}
      controls={<>
        <div className="pb-row"><Btn small onClick={() => all('real')}>🏭 Production parts</Btn><Btn small onClick={() => all('fake')}>🎭 Test fakes</Btn></div>
        <Check label="Internet is working" checked={net} onChange={(v) => { setNet(v); setRes(null); setSt({}); }} />
        <Btn tone="primary" disabled={fx.busy} onClick={runTest}>🧪 Run the unit test</Btn>
        <Log items={fx.log} max={4} />
      </>}
      stats={<>
        <Stat label="Test result" value={!res ? '…' : res.ok ? 'passed ✓' : 'failed ✕'} tone={!res ? '' : res.ok ? 'ok' : 'bad'} />
        <Stat label="Time" value={!res ? '…' : `${res.ms} ms`} tone={!res ? '' : res.ms > 100 ? 'warn' : 'ok'} />
        <Stat label="Real-world side effects" value={!res ? '…' : res.real} tone={!res ? '' : res.real ? 'bad' : 'ok'} sub={res?.real ? 'a test did that!' : ''} />
      </>}
    />
  );
}

/* ---------- Repository: same question, different storage ---------- */
const USERS = [{ id: 1, name: 'Ada', email: 'ada@x.io', days: 2 }, { id: 2, name: 'Bob', email: 'bob@x.io', days: 90 }, { id: 3, name: 'Cy', email: 'cy@x.io', days: 45 }];
const ASKS = { get: ['get(2)', (u) => u.id === 2], email: ['findByEmail("ada@x.io")', (u) => u.email === 'ada@x.io'], idle: ['listInactiveSince(30 days)', (u) => u.days > 30] };
const STORES = {
  pg: { icon: '🐘', name: 'Postgres', ms: 12, q: { get: 'SELECT * FROM users WHERE id = 2', email: "SELECT * FROM users WHERE email = 'ada@x.io'", idle: "SELECT * FROM users WHERE last_seen < now() - interval '30 days'" } },
  mongo: { icon: '🍃', name: 'MongoDB', ms: 9, q: { get: 'users.findOne({ _id: 2 })', email: 'users.findOne({ email: "ada@x.io" })', idle: 'users.find({ lastSeen: { $lt: cutoff } })' } },
  mem: { icon: '🧠', name: 'In-memory', ms: 0, q: { get: 'map.get(2)', email: '[...map.values()].find(u => u.email === e)', idle: '[...map.values()].filter(u => u.lastSeen < d)' } },
};
export function RepositorySim() {
  const fx = useFx();
  const [store, setStore] = useState('pg');
  const [ask, setAsk] = useState('get');
  const [out, setOut] = useState(null);
  const s = STORES[store];
  const go = () => fx.run(async () => {
    setOut(null);
    await fx.fly('app', 'repo', { label: ASKS[ask][0].split('(')[0], tone: 'info' });
    await fx.fly('repo', 'db', { label: store === 'pg' ? 'SQL' : store === 'mongo' ? 'query' : 'lookup', tone: 'warn' });
    await fx.fly('db', 'repo', { label: 'raw rows', tone: 'warn' });
    await fx.fly('repo', 'app', { label: 'User objects', tone: 'ok' });
    setOut(USERS.filter(ASKS[ask][1]));
  });
  return (
    <Demo
      stage={<>
        <Board h={210} flights={fx.flights} links={[['app', 'repo'], ['repo', 'db']]} nodes={{ app: { x: 14, y: 50, icon: '🧑‍💻', label: 'Your feature', sub: 'plain words' }, repo: { x: 50, y: 50, icon: '🗃️', label: 'UserRepo', sub: 'translates', s: fx.busy ? 'hot' : '' }, db: { x: 86, y: 50, icon: s.icon, label: s.name, sub: s.ms ? `${s.ms} ms` : 'instant' } }} />
        <div className="px-wire">
          <div className="ok"><small>Your code (never changes)</small><code>users.{ASKS[ask][0]}</code></div>
          <div><small>What the repository runs</small><Pop k={store + ask}><code>{s.q[ask]}</code></Pop></div>
        </div>
        <div className="px-people">{out ? out.map((u) => <Pop k={u.name + store} key={u.id} className="card">👤 <b>{u.name}</b><small>{u.email} · seen {u.days} days ago</small></Pop>) : <small className="px-hint">Results appear here</small>}</div>
      </>}
      controls={<>
        <Seg label="Ask for" value={ask} onChange={(v) => { setAsk(v); setOut(null); }} options={[{ v: 'get', l: 'User 2' }, { v: 'email', l: 'By email' }, { v: 'idle', l: 'Inactive users' }]} />
        <Seg label="Swap the storage" value={store} onChange={(v) => { setStore(v); setOut(null); }} options={Object.entries(STORES).map(([v, x]) => ({ v, l: `${x.icon} ${x.name}` }))} />
        <Btn tone="primary" disabled={fx.busy} onClick={go}>Ask the repository</Btn>
      </>}
      note="Swap the storage and ask again. The green line and the answers stay the same."
    />
  );
}

/* ---------- Unit of Work: a transfer that can crash ---------- */
export function UnitOfWorkSim() {
  const fx = useFx();
  const [on, setOn] = useState(false);
  const [crash, setCrash] = useState('2');
  const [acc, setAcc] = useState({ a: 500, b: 200, log: 0 });
  const [pend, setPend] = useState([]);
  const [st, setSt] = useState({});
  const total = acc.a + acc.b;
  const reset = (v = on) => { fx.reset(); setOn(v); setAcc({ a: 500, b: 200, log: 0 }); setPend([]); setSt({}); };
  const OPS = [['a', 'Ada −$100', (x) => ({ ...x, a: x.a - 100 })], ['b', 'Bob +$100', (x) => ({ ...x, b: x.b + 100 })], ['l', 'Ledger entry', (x) => ({ ...x, log: x.log + 1 })]];
  const transfer = () => fx.run(async () => {
    setSt({}); setPend([]);
    if (acc.a < 100) { fx.say('Ada has no money left. Press reset.', 'warn'); return; }
    if (on) {
      for (const [, l] of OPS) { await fx.fly('t', 'uow', { label: l, dur: 420 }); setPend((p) => [...p, l]); }
      fx.say('3 changes collected. Nothing is saved yet.');
      for (let i = 0; i < 3; i++) {
        if (crash === String(i + 1)) { setSt((s) => ({ ...s, t: 'bad' })); fx.say(`💥 Crash at write ${i + 1}. ROLLBACK: every change is undone.`, 'warn'); await fx.wait(500); setSt({ a: 'warn', b: 'warn', l: 'warn' }); setPend([]); await fx.wait(600); setSt({}); return; }
        await fx.fly('uow', OPS[i][0], { label: 'write', tone: 'warn', dur: 420 });
        setSt((s) => ({ ...s, [OPS[i][0]]: 'warn' }));
      }
      setAcc((x) => OPS.reduce((y, o) => o[2](y), x)); setPend([]); setSt({ a: 'ok', b: 'ok', l: 'ok' }); fx.say('✅ COMMIT: all three became real together.', 'ok');
      return;
    }
    for (let i = 0; i < 3; i++) {
      if (crash === String(i + 1)) { setSt((s) => ({ ...s, t: 'bad' })); fx.say(`💥 Crash before write ${i + 1}. What was already saved stays saved.`, 'bad'); return; }
      await fx.fly('t', OPS[i][0], { label: OPS[i][1] });
      setAcc(OPS[i][2]); setSt((s) => ({ ...s, [OPS[i][0]]: 'ok' }));
    }
    fx.say('✅ It worked, this time.', 'ok');
  });
  return (
    <Demo
      stage={<>
        <PatternSwitch on={on} onChange={reset} name="Unit of Work" off="Save as you go" />
        <Board h={320} flights={fx.flights} links={['a', 'b', 'l'].map((k) => [on ? 'uow' : 't', k, st[k] ?? '']).concat(on ? [['t', 'uow']] : [])} nodes={{
          t: { x: 12, y: 50, icon: st.t ? '💥' : '🏦', label: 'Transfer', sub: 'Ada → Bob $100', s: st.t ?? '' },
          ...(on ? { uow: { x: 45, y: 50, icon: '📦', label: 'Unit of Work', sub: `${pend.length} pending`, s: pend.length ? 'hot' : '' } } : {}),
          a: { x: 84, y: 17, icon: '👩', label: 'Ada', sub: `$${acc.a}`, s: st.a ?? '' }, b: { x: 84, y: 50, icon: '👨', label: 'Bob', sub: `$${acc.b}`, s: st.b ?? '' }, l: { x: 84, y: 83, icon: '📒', label: 'Ledger', sub: `${acc.log} entries`, s: st.l ?? '' },
        }} />
      </>}
      controls={<>
        <Seg label="Crash the server…" value={crash} onChange={setCrash} options={[{ v: '0', l: 'Never' }, { v: '1', l: 'At write 1' }, { v: '2', l: 'At write 2' }, { v: '3', l: 'At write 3' }]} />
        <Btn tone="primary" disabled={fx.busy} onClick={transfer}>💸 Transfer $100</Btn>
        <Btn small onClick={() => reset()}>↺ Reset</Btn>
        <Log items={fx.log} max={4} />
      </>}
      stats={<>
        <Stat label="Money in the bank" value={`$${total}`} tone={total === 700 ? 'ok' : 'bad'} sub={total === 700 ? 'nothing lost' : `$${700 - total} vanished!`} />
        <Stat label="Books match" value={(500 - acc.a) / 100 === acc.log ? 'Yes' : 'No'} tone={(500 - acc.a) / 100 === acc.log ? 'ok' : 'bad'} />
      </>}
    />
  );
}

/* ---------- Null Object: a page with and without a user ---------- */
export function NullObjectSim() {
  const [login, setLogin] = useState(false);
  const [on, setOn] = useState(false);
  const user = login ? { name: 'Ada', pic: '👩‍🦰', plan: 'Pro', can: true } : on ? { name: 'Guest', pic: '👤', plan: 'Free', can: false } : null;
  const parts = ['user.name', 'user.avatar', 'user.can("export")', 'user.plan'];
  return (
    <Demo
      stage={<>
        <PatternSwitch on={on} onChange={setOn} name="Null Object" off="user can be null" />
        <Pop k={`${login}${on}`} className={`px-page ${user ? '' : 'crashed'}`}>
          <div className="bar"><i /><i /><i /><span>shop.example</span></div>
          {user ? <div className="body">
            <div className="who"><span>{user.pic}</span><div><b>Hello, {user.name}</b><small>{user.plan} plan</small></div></div>
            <div className="cards"><i>🧥</i><i>👟</i><i>🎒</i></div>
            <button disabled={!user.can}>{user.can ? '📤 Export my orders' : '🔒 Log in to export'}</button>
          </div> : <div className="body"><b className="big">💥</b><b>This page crashed</b><code>TypeError: Cannot read properties of null (reading &apos;name&apos;)</code></div>}
        </Pop>
      </>}
      controls={<>
        <Check label="Ada is logged in" checked={login} onChange={setLogin} />
        <p className="px-hint">currentUser() returns</p>
        <Line tone={user ? 'ok' : 'bad'}>{login ? 'Ada' : on ? 'guest' : 'null'}</Line>
        <p className="px-hint">Each of these lines needs its own check if user can be null:</p>
        {parts.map((p) => <code key={p} className="px-line">{on ? p : `if (user) ${p}`}</code>)}
      </>}
      stats={<>
        <Stat label="Page" value={user ? 'works ✓' : 'crashed ✕'} tone={user ? 'ok' : 'bad'} />
        <Stat label="Null checks to remember" value={on ? 0 : parts.length} tone={on ? 'ok' : 'warn'} />
      </>}
      note={on ? 'Guest answers the same questions as Ada, just with safe answers.' : login ? 'Fine for now. Log Ada out.' : 'One forgotten check is enough. Switch the pattern on.'}
    />
  );
}

/* ---------- Specification: snap rules together ---------- */
const FLATS = [{ n: 'Loft', i: '🏙️', price: 1400, rooms: 1, pets: false, garden: false }, { n: 'Cottage', i: '🏡', price: 950, rooms: 3, pets: true, garden: true }, { n: 'Studio', i: '🏢', price: 600, rooms: 1, pets: true, garden: false }, { n: 'Townhouse', i: '🏘️', price: 1250, rooms: 4, pets: false, garden: true }, { n: 'Cabin', i: '🛖', price: 700, rooms: 2, pets: true, garden: true }, { n: 'Penthouse', i: '🌇', price: 2600, rooms: 3, pets: true, garden: false }];
const SPECS = { cheap: ['💰 cheap', 'under $1,000', (f) => f.price < 1000], big: ['🛏️ big', '3+ rooms', (f) => f.rooms >= 3], pets: ['🐶 pets', 'pets allowed', (f) => f.pets], garden: ['🌿 garden', 'has a garden', (f) => f.garden] };
const spec = (fn, text) => ({ ok: fn, text, and: (o) => spec((x) => fn(x) && o.ok(x), `${text}.and(${o.text})`), or: (o) => spec((x) => fn(x) || o.ok(x), `${text}.or(${o.text})`), not: () => spec((x) => !fn(x), `${text}.not()`) });
export function SpecificationSim() {
  const [rules, setRules] = useState([{ k: 'cheap', join: 'and', not: false }, { k: 'pets', join: 'and', not: false }]);
  const one = (r) => { const s = spec(SPECS[r.k][2], r.k); return r.not ? s.not() : s; };
  const rule = rules.length ? rules.slice(1).reduce((acc, r) => acc[r.join](one(r)), one(rules[0])) : null;
  const edit = (i, patch) => setRules(rules.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const hits = FLATS.filter((f) => !rule || rule.ok(f));
  return (
    <Demo
      stage={<>
        <div className="px-bricks">
          <AnimatePresence initial={false}>
            {rules.map((r, i) => (
              <motion.div key={r.k} layout initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0, scale: 0.6 }}>
                {i > 0 && <button className={`join ${r.join}`} title="Switch between and / or" onClick={() => edit(i, { join: r.join === 'and' ? 'or' : 'and' })}>{r.join.toUpperCase()}</button>}
                <span className={r.not ? 'not' : ''}><button title="Turn this rule around" aria-pressed={r.not} onClick={() => edit(i, { not: !r.not })}>NOT</button><b>{SPECS[r.k][0]}</b><small>{SPECS[r.k][1]}</small><button aria-label={`Remove ${r.k}`} onClick={() => setRules(rules.filter((_, j) => j !== i))}>✕</button></span>
              </motion.div>
            ))}
          </AnimatePresence>
          {!rules.length && <p className="px-hint">No rules, so every home matches.</p>}
        </div>
        <Line>{rule ? `flats.filter(${rule.text})` : 'flats'}</Line>
        <div className="px-flats">{FLATS.map((f) => { const ok = hits.includes(f); return <motion.div key={f.n} className={ok ? 'ok' : 'no'} animate={{ opacity: ok ? 1 : 0.35, scale: ok ? 1 : 0.94 }}><span>{f.i}</span><b>{f.n}</b><small>${f.price} · {f.rooms} room{f.rooms > 1 ? 's' : ''}</small><em>{f.pets ? '🐶' : ''}{f.garden ? '🌿' : ''}{ok ? ' ✓' : ''}</em></motion.div>; })}</div>
      </>}
      controls={<>
        <div className="px-chips"><small>Add a rule</small>{Object.entries(SPECS).map(([k, [l]]) => <button key={k} disabled={rules.some((r) => r.k === k)} onClick={() => setRules([...rules, { k, join: 'and', not: false }])}>＋ {l}</button>)}</div>
        <p className="px-hint">Tap AND to make it OR. Tap NOT to turn a rule around. Rules join from left to right.</p>
      </>}
      stats={<><Stat label="Homes found" value={`${hits.length} of ${FLATS.length}`} tone={hits.length ? 'ok' : 'bad'} /><Stat label="Small rules used" value={rules.length} sub="each one can be tested alone" /></>}
    />
  );
}

/* ---------- Pub/Sub: topics, and a consumer that goes offline ---------- */
const CONS = { kitchen: ['👨‍🍳', 'Kitchen', ['order']], courier: ['🛵', 'Courier', ['order']], stats: ['📈', 'Analytics', ['order', 'review']] };
const TOPICS = { order: ['🍔', 'order.placed'], review: ['⭐', 'review.added'] };
export function PubSubSim() {
  const fx = useFx();
  const [off, setOff] = useState([]);
  const [queue, setQueue] = useState({}); // messages the broker keeps for offline consumers
  const [got, setGot] = useState({});
  const [n, setN] = useState(1);
  const publish = (topic) => fx.run(async () => {
    const [icon, name] = TOPICS[topic];
    setN(n + 1);
    await fx.fly('shop', 'broker', { icon, label: `#${n}`, dur: 450 });
    fx.say(`Published ${name} #${n}. The shop is already done.`, 'ok');
    await Promise.all(Object.entries(CONS).filter(([, c]) => c[2].includes(topic)).map(async ([id, c]) => {
      if (off.includes(id)) { setQueue((q) => ({ ...q, [id]: [...(q[id] ?? []), icon] })); fx.say(`${c[1]} is offline. Message #${n} waits in its queue.`, 'warn'); return; }
      await fx.fly('broker', id, { icon, label: `#${n}`, tone: 'ok' });
      setGot((g) => ({ ...g, [id]: (g[id] ?? 0) + 1 }));
    }));
  });
  const flip = (id) => fx.run(async () => {
    if (!off.includes(id)) { setOff([...off, id]); fx.say(`🔌 ${CONS[id][1]} went offline.`, 'warn'); return; }
    setOff(off.filter((x) => x !== id));
    const wait = queue[id] ?? [];
    fx.say(`${CONS[id][1]} is back${wait.length ? ` and catches up on ${wait.length}` : ''}.`, 'ok');
    for (let i = 0; i < wait.length; i++) { await fx.fly('broker', id, { icon: wait[i], tone: 'ok', dur: 320 }); setQueue((q) => ({ ...q, [id]: q[id].slice(1) })); setGot((g) => ({ ...g, [id]: (g[id] ?? 0) + 1 })); }
  });
  const waiting = Object.values(queue).reduce((s, q) => s + q.length, 0);
  return (
    <Demo
      stage={<>
        <Board h={320} flights={fx.flights} disabled={fx.busy} onNode={flip} links={[['shop', 'broker', 'ok'], ...Object.keys(CONS).map((id) => ['broker', id, off.includes(id) ? 'bad' : 'ok'])]} nodes={{
          shop: { x: 12, y: 50, icon: '🍔', label: 'Food app', sub: 'publisher', fixed: true }, broker: { x: 47, y: 50, icon: '📣', label: 'Broker', sub: waiting ? `${waiting} waiting` : '2 topics', badge: waiting || null, s: waiting ? 'warn' : 'hot', fixed: true },
          ...Object.fromEntries(Object.entries(CONS).map(([id, [icon, label]], i) => [id, { x: 85, y: 17 + i * 33, icon: off.includes(id) ? '😴' : icon, label, sub: off.includes(id) ? 'offline' : `${got[id] ?? 0} received`, s: off.includes(id) ? 'dim' : 'ok' }])),
        }} />
        <div className="px-lanes">{Object.entries(CONS).map(([id, c]) => <div key={id}><small>{c[1]} queue</small><span>{(queue[id] ?? []).map((m, i) => <motion.i key={i} initial={{ scale: 0 }} animate={{ scale: 1 }}>{m}</motion.i>)}{!(queue[id] ?? []).length && <em>empty</em>}</span></div>)}</div>
      </>}
      controls={<>
        <Btn tone="primary" disabled={fx.busy} onClick={() => publish('order')}>🍔 Publish order.placed</Btn>
        <Btn disabled={fx.busy} onClick={() => publish('review')}>⭐ Publish review.added</Btn>
        <Log items={fx.log} max={5} />
      </>}
      stats={<><Stat label="Published" value={n - 1} /><Stat label="Waiting safely" value={waiting} tone={waiting ? 'warn' : 'ok'} /><Stat label="Messages lost" value="0" tone="ok" sub="the broker stores them" /></>}
      note="Tap a service on the right to take it offline. Publish a few orders, then bring it back. Only Analytics follows both topics."
    />
  );
}

/* ---------- MVC: one model, three live views ---------- */
export function MvcSim() {
  const fx = useFx();
  const [votes, setVotes] = useState({ pizza: 4, sushi: 6, tacos: 3 });
  const [views, setViews] = useState(['bars', 'table', 'winner']);
  const [hot, setHot] = useState('');
  const ICON = { pizza: '🍕', sushi: '🍣', tacos: '🌮' };
  const total = Object.values(votes).reduce((a, b) => a + b, 0);
  const top = Object.keys(votes).reduce((a, b) => (votes[b] > votes[a] ? b : a));
  const vote = (k, d) => fx.run(async () => {
    setHot('c'); await fx.fly('you', 'c', { icon: '👆', label: 'click', dur: 420 });
    setHot('m'); await fx.fly('c', 'm', { label: `vote("${k}", ${d})`, tone: 'warn', dur: 480 });
    if (votes[k] + d < 0) { fx.say('Model: votes cannot go below zero. That rule lives here.', 'bad'); setHot(''); return; }
    setVotes((v) => ({ ...v, [k]: v[k] + d }));
    setHot('v'); await fx.fly('m', 'v', { label: 'changed!', tone: 'ok', dur: 480 });
    fx.say(`Model changed, and ${views.length} view${views.length === 1 ? '' : 's'} redrew.`, 'ok'); setHot('');
  });
  const on = (v) => views.includes(v);
  return (
    <Demo
      stage={<>
        <Board h={170} flights={fx.flights} links={[['you', 'c'], ['c', 'm'], ['m', 'v']]} nodes={{ you: { x: 11, y: 50, icon: '🙂', label: 'You' }, c: { x: 37, y: 50, icon: '🎛️', label: 'Controller', s: hot === 'c' ? 'hot' : '' }, m: { x: 63, y: 50, icon: '🧠', label: 'Model', sub: `${total} votes`, s: hot === 'm' ? 'hot' : '' }, v: { x: 89, y: 50, icon: '🖼️', label: 'Views', sub: `${views.length} open`, s: hot === 'v' ? 'ok' : '' } }} />
        <div className="px-views">
          {on('bars') && <div><small>View 1: bars</small>{Object.entries(votes).map(([k, n]) => <p key={k}>{ICON[k]}<i><motion.b animate={{ width: `${Math.min(100, (n / Math.max(10, votes[top])) * 100)}%` }} /></i></p>)}</div>}
          {on('table') && <div><small>View 2: table</small><table><tbody>{Object.entries(votes).map(([k, n]) => <tr key={k}><td>{ICON[k]} {k}</td><td>{n}</td><td>{total ? Math.round((n / total) * 100) : 0}%</td></tr>)}</tbody></table></div>}
          {on('winner') && <div className="win"><small>View 3: winner</small><Pop k={top}><span>{ICON[top]}</span><b>{top} leads</b></Pop></div>}
          {!views.length && <p className="px-hint">No views open. The model still works fine.</p>}
        </div>
      </>}
      controls={<>
        {Object.keys(votes).map((k) => <div key={k} className="pb-row"><span className="px-vote">{ICON[k]} {k}</span><Btn small disabled={fx.busy} title={`Vote down ${k}`} onClick={() => vote(k, -1)}>−1</Btn><Btn small disabled={fx.busy} title={`Vote up ${k}`} onClick={() => vote(k, 1)}>+1</Btn></div>)}
        <div className="px-chips"><small>Open or close views</small>{['bars', 'table', 'winner'].map((v) => <button key={v} className={on(v) ? 'on' : ''} onClick={() => setViews(on(v) ? views.filter((x) => x !== v) : [...views, v])}>{v}</button>)}</div>
        <Log items={fx.log} max={3} />
      </>}
      note="Vote and watch every view follow the same model. Close all the views: the data does not care."
    />
  );
}

/* ---------- Lazy loading: a photo feed you really scroll ---------- */
const PICS = ['🌅', '🏔️', '🌊', '🏜️', '🌋', '🏝️', '🌌', '🌁', '🏞️', '🌃', '🌇', '🎆'];
export function LazySim() {
  const [on, setOn] = useState(true);
  const [seen, setSeen] = useState(3);
  const box = useRef(null);
  const loaded = on ? seen : PICS.length;
  const MB = 2.5;
  const first = (on ? 3 : PICS.length) * MB * 80; // simulated: 80 ms per MB
  const scroll = (e) => { const el = e.currentTarget; const last = Math.ceil((el.scrollTop + el.clientHeight) / 112); if (last > seen) setSeen(Math.min(PICS.length, last)); };
  const flip = (v) => { setOn(v); setSeen(3); if (box.current) box.current.scrollTop = 0; };
  return (
    <Demo
      stage={<>
        <PatternSwitch on={on} onChange={flip} name="lazy loading" off="Load everything first" />
        <div className="px-two">
          <div className="px-feed" ref={box} onScroll={scroll} tabIndex={0} aria-label="Photo feed, scroll me">
            {PICS.map((p, i) => <div key={p} className={i < loaded ? 'in' : ''}>{i < loaded ? <Pop k={`${on}${p}`}>{p}</Pop> : <span>…</span>}<small>Photo {i + 1}</small></div>)}
          </div>
          <div className="px-net"><small>Downloads</small>{PICS.map((p, i) => <div key={p} className={i < loaded ? 'got' : ''}><span>photo-{i + 1}.jpg</span><i><motion.b initial={false} animate={{ width: i < loaded ? '100%' : '0%' }} transition={{ duration: 0.5 }} /></i></div>)}</div>
        </div>
        <Meter label="Data used" right={`${(loaded * MB).toFixed(1)} of ${PICS.length * MB} MB`} value={loaded} max={PICS.length} tone={on ? 'ok' : 'bad'} />
      </>}
      controls={<>
        <p className="px-hint">👇 Scroll the photo feed and watch what gets downloaded.</p>
        <Btn tone="primary" onClick={() => box.current?.scrollBy({ top: 230, behavior: 'smooth' })}>Scroll down</Btn>
        <Btn small onClick={() => flip(on)}>↺ Open the app again</Btn>
      </>}
      stats={<><Stat label="First screen ready in" value={`${(first / 1000).toFixed(1)} s`} tone={on ? 'ok' : 'bad'} sub="simulated" /><Stat label="Photos loaded" value={`${loaded} of ${PICS.length}`} /><Stat label="Loaded but not needed yet" value={loaded - seen} tone={loaded - seen ? 'warn' : 'ok'} /></>}
      note={on ? 'Each photo is fetched the first time it comes into view, then kept.' : 'All twelve are downloaded before you see the first one, even if you never scroll.'}
    />
  );
}
