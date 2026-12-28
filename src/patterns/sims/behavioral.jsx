import { useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Btn, Check, Demo, Log, Seg, Stat } from '../../playbook/ui.jsx';
import { Board, Line, PatternSwitch, Pop, useFx } from './kit.jsx';

/* ---------- Strategy: a route planner ---------- */
const MODES = {
  car: { icon: '🚗', name: 'Drive', d: 'M8,78 C25,78 22,30 45,30 S70,60 92,22', km: 12, min: (r) => (r ? 48 : 18), cost: 6, co2: 2.1 },
  bus: { icon: '🚌', name: 'Bus', d: 'M8,78 L34,78 L34,52 L66,52 L66,22 L92,22', km: 14, min: (r) => (r ? 34 : 29), cost: 2, co2: 0.8 },
  bike: { icon: '🚲', name: 'Cycle', d: 'M8,78 C30,95 50,80 58,60 S80,45 92,22', km: 10, min: () => 38, cost: 0, co2: 0 },
  walk: { icon: '🚶', name: 'Walk', d: 'M8,78 L92,22', km: 8, min: () => 98, cost: 0, co2: 0 },
};
export function StrategySim() {
  const [mode, setMode] = useState('car');
  const [rush, setRush] = useState(false);
  const [auto, setAuto] = useState('off');
  const best = (by) => Object.keys(MODES).reduce((a, b) => (by(MODES[b]) < by(MODES[a]) ? b : a));
  const cur = auto === 'fast' ? best((m) => m.min(rush)) : auto === 'cheap' ? best((m) => m.cost * 1000 + m.min(rush)) : mode;
  const m = MODES[cur];
  return (
    <Demo
      stage={<>
        <div className="px-map">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {[20, 40, 60, 80].map((v) => <g key={v} className="grid"><path d={`M0,${v}H100`} /><path d={`M${v},0V100`} /></g>)}
            {Object.entries(MODES).map(([k, x]) => <path key={k} d={x.d} className="alt" />)}
            <motion.path key={cur + rush} d={m.d} className={`route ${rush && cur === 'car' ? 'jam' : ''}`} initial={{ clipPath: 'inset(-20% 100% -20% -20%)' }} animate={{ clipPath: 'inset(-20% -20% -20% -20%)' }} transition={{ duration: 1 }} />
          </svg>
          <span style={{ left: '8%', top: '78%' }}>🏠</span><span style={{ left: '92%', top: '22%' }}>✈️</span>
          <Pop k={cur} className="px-mapcard">{m.icon}<b>{m.min(rush)} min</b><small>{m.km} km · {m.cost ? `$${m.cost}` : 'free'}</small></Pop>
        </div>
        <Line>planner.setStrategy({cur});  planner.route(home, airport)</Line>
      </>}
      controls={<>
        <Seg label="Swap the strategy" value={cur} onChange={(v) => { setAuto('off'); setMode(v); }} options={Object.entries(MODES).map(([v, x]) => ({ v, l: `${x.icon} ${x.name}` }))} />
        <Seg label="Or let the app choose" value={auto} onChange={setAuto} options={[{ v: 'off', l: 'I choose' }, { v: 'fast', l: '⚡ Fastest' }, { v: 'cheap', l: '💰 Cheapest' }]} />
        <Check label="Rush hour 🚦" checked={rush} onChange={setRush} hint="With “Fastest” on, watch the strategy change by itself." />
      </>}
      stats={Object.entries(MODES).map(([k, x]) => <Stat key={k} label={`${x.icon} ${x.name}`} value={`${x.min(rush)} min`} tone={k === cur ? 'ok' : ''} sub={`${x.cost ? `$${x.cost}` : 'free'} · ${x.co2} kg CO₂`} />)}
      note="The planner never changes. It only ever calls route(), whichever strategy is plugged in."
    />
  );
}

/* ---------- Observer: a video channel ---------- */
const FANS = [['ada', '👩‍🦰', 'Ada'], ['bob', '👨', 'Bob'], ['cy', '🧑‍🦱', 'Cy'], ['dee', '👵', 'Dee'], ['eli', '🧔', 'Eli']];
export function ObserverSim() {
  const fx = useFx();
  const [subs, setSubs] = useState(['ada', 'cy']);
  const [inbox, setInbox] = useState({});
  const [bug, setBug] = useState(false);
  const [vid, setVid] = useState(1);
  const toggle = (id) => fx.run(async () => {
    const has = subs.includes(id);
    const name = FANS.find((f) => f[0] === id)[2];
    await fx.fly(id, 'ch', { icon: has ? '🔕' : '🔔', label: has ? 'unsubscribe' : 'subscribe', tone: has ? 'warn' : 'ok', dur: 500 });
    setSubs(has ? subs.filter((s) => s !== id) : [...subs, id]);
    fx.say(has ? `${name} left. The channel code did not change.` : `${name} is on the list now.`);
  });
  const upload = () => fx.run(async () => {
    fx.say(`🎬 Video ${vid} uploaded: notify() loops over ${subs.length} subscriber${subs.length === 1 ? '' : 's'}`);
    setVid(vid + 1);
    await Promise.all(subs.map((id, i) => fx.fly('ch', id, { icon: '🎬', label: `#${vid}`, tone: bug && i === 0 ? 'bad' : 'ok', dur: 700 + i * 90 })));
    setInbox((x) => { const n = { ...x }; subs.forEach((id, i) => { if (!(bug && i === 0)) n[id] = (n[id] ?? 0) + 1; }); return n; });
    if (bug && subs[0]) fx.say(`${FANS.find((f) => f[0] === subs[0])[2]}’s phone crashed. The error was caught, so everyone else still got it.`, 'bad');
  });
  return (
    <Demo
      stage={<Board h={390} flights={fx.flights} disabled={fx.busy} onNode={toggle} links={subs.map((s) => ['ch', s, 'ok'])} nodes={{
        ch: { x: 50, y: 17, icon: '📺', label: 'Your channel', sub: `${subs.length} subscribers`, s: 'hot', fixed: true },
        ...Object.fromEntries(FANS.map(([id, icon, label], i) => [id, { x: [14, 32, 50, 68, 86][i], y: i % 2 ? 84 : 55, icon, label, sub: subs.includes(id) ? '🔔 on' : 'tap to join', s: subs.includes(id) ? 'ok' : '', badge: inbox[id] ?? null }])),
      }} />}
      controls={<>
        <Btn tone="primary" disabled={fx.busy} onClick={upload}>🎬 Upload a video</Btn>
        <Check label="First subscriber’s phone is broken" checked={bug} onChange={setBug} hint="Does it stop the others?" />
        <Log items={fx.log} max={5} />
      </>}
      stats={<>
        <Stat label="Subscribers" value={subs.length} />
        <Stat label="Lines changed in Channel" value="0" tone="ok" sub="however many join or leave" />
        <Stat label="Notifications delivered" value={Object.values(inbox).reduce((a, b) => a + b, 0)} />
      </>}
      note="Tap people to subscribe or unsubscribe them, then upload."
    />
  );
}

/* ---------- Command: a pixel painter with real undo and replay ---------- */
const PAINTS = ['#ff4d5e', '#f5c542', '#3ddc84', '#4cc9f0', '#b57bff'];
const BLANK = Array(64).fill('');
export function CommandSim() {
  const fx = useFx();
  const [px, setPx] = useState(BLANK);
  const [done, setDone] = useState([]);
  const [undone, setUndone] = useState([]);
  const [paint, setPaint] = useState(PAINTS[0]);
  const [last, setLast] = useState('');
  // A command stores what it needs to run and to reverse itself.
  const apply = (cells, c, key) => cells.map((v, i) => (c.cells.includes(i) ? c[key][c.cells.indexOf(i)] : v));
  const run = (cells, label) => {
    const c = { cells, to: cells.map(() => paint), from: cells.map((i) => px[i]), label, color: paint };
    setPx(apply(px, c, 'to')); setDone([...done, c]); setUndone([]); setLast(`history.run(new ${label})`);
  };
  const undo = () => { const c = done[done.length - 1]; if (!c) return; setPx(apply(px, c, 'from')); setDone(done.slice(0, -1)); setUndone([...undone, c]); setLast(`undo → ${c.label}`); };
  const redo = () => { const c = undone[undone.length - 1]; if (!c) return; setPx(apply(px, c, 'to')); setUndone(undone.slice(0, -1)); setDone([...done, c]); setLast(`redo → ${c.label}`); };
  const replay = () => fx.run(async () => {
    let cells = BLANK;
    setPx(cells);
    for (const c of done) { await fx.wait(260); cells = apply(cells, c, 'to'); setPx(cells); setLast(`replay → ${c.label}`); }
  });
  const cell = (i) => run([i], `Dot(${i % 8}, ${Math.floor(i / 8)})`);
  return (
    <Demo
      stage={<>
        <div className="px-two">
          <div className="px-canvas" role="group" aria-label="Drawing">{px.map((c, i) => <button key={i} disabled={fx.busy} aria-label={`Paint cell ${i + 1}`} onClick={() => cell(i)} style={{ background: c || undefined }} />)}</div>
          <div className="px-stack">
            <small>History: newest on top</small>
            <AnimatePresence initial={false}>
              {[...undone].slice(0, 3).map((c, i) => <motion.div layout key={`u${i}`} className="undone" initial={{ opacity: 0 }} animate={{ opacity: 0.45 }} exit={{ opacity: 0 }}><i style={{ background: c.color }} />{c.label}</motion.div>)}
              {[...done].map((c, i) => ({ c, i })).reverse().slice(0, 7).map(({ c, i }) => <motion.div layout key={`d${i}`} initial={{ x: 40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 40, opacity: 0 }}><i style={{ background: c.color }} />{c.label}</motion.div>)}
            </AnimatePresence>
            {!done.length && !undone.length && <p>Paint something</p>}
          </div>
        </div>
        <Line>{last || 'history is empty'}</Line>
      </>}
      controls={<>
        <div className="px-paints">{PAINTS.map((c) => <button key={c} className={paint === c ? 'on' : ''} style={{ background: c }} aria-label={`Colour ${c}`} aria-pressed={paint === c} onClick={() => setPaint(c)} />)}</div>
        <div className="pb-row">
          <Btn small disabled={fx.busy} onClick={() => run([0, 1, 2, 3, 4, 5, 6, 7].map((i) => 24 + i), 'Row(3)')}>▬ Row</Btn>
          <Btn small disabled={fx.busy} onClick={() => run([18, 21, 41, 42, 43, 44, 34, 37], 'Smile()')}>🙂 Smile</Btn>
        </div>
        <div className="pb-row"><Btn disabled={fx.busy || !done.length} onClick={undo}>↩ Undo</Btn><Btn disabled={fx.busy || !undone.length} onClick={redo}>↪ Redo</Btn></div>
        <Btn tone="primary" disabled={fx.busy || !done.length} onClick={replay}>▶ Replay everything</Btn>
      </>}
      stats={<><Stat label="Can undo" value={done.length} /><Stat label="Can redo" value={undone.length} /></>}
      note="A smile paints eight cells but undoes in one step, because the whole action is one object."
    />
  );
}

/* ---------- State: a food order ---------- */
const FLOW = {
  placed: { icon: '📝', x: 14, y: 26, go: { accept: 'cooking', cancel: 'cancelled' }, tip: 'Free to cancel' },
  cooking: { icon: '👨‍🍳', x: 50, y: 26, go: { pickup: 'riding' }, tip: 'Too late to cancel' },
  riding: { icon: '🛵', x: 86, y: 26, go: { deliver: 'delivered' }, tip: 'You can follow the courier' },
  delivered: { icon: '🏠', x: 86, y: 78, go: { rate: 'rated' }, tip: 'Enjoy' },
  rated: { icon: '⭐', x: 50, y: 78, go: {}, tip: 'All done' },
  cancelled: { icon: '❌', x: 14, y: 78, go: {}, tip: 'Money returned' },
};
const ACTIONS = [['accept', '✅ Accept'], ['pickup', '🥡 Pick up'], ['deliver', '🚪 Deliver'], ['cancel', '✕ Cancel'], ['rate', '⭐ Rate']];
export function StateSim() {
  const fx = useFx();
  const [s, setS] = useState('placed');
  const [no, setNo] = useState(0);
  const act = (a) => fx.run(async () => {
    const next = FLOW[s].go[a];
    if (!next) { setNo((n) => n + 1); fx.say(`✋ Cannot "${a}" while the order is ${s}`, 'bad'); return; }
    await fx.fly(s, next, { icon: '🍔', label: a, tone: a === 'cancel' ? 'bad' : 'ok' });
    setS(next);
    fx.say(`${s} → ${next}`, 'ok');
  });
  const links = Object.entries(FLOW).flatMap(([k, v]) => Object.values(v.go).map((t) => [k, t, k === s ? 'ok' : '']));
  return (
    <Demo
      stage={<>
        <Board h={290} flights={fx.flights} links={links} nodes={Object.fromEntries(Object.entries(FLOW).map(([k, v]) => [k, { ...v, label: k, sub: k === s ? 'you are here' : '', s: k === s ? (k === 'cancelled' ? 'bad' : 'hot') : '' }]))} />
        <div className="px-actions">{ACTIONS.map(([a, l]) => <button key={a} className={FLOW[s].go[a] ? 'can' : ''} disabled={fx.busy} onClick={() => act(a)}>{l}</button>)}</div>
        <Line>transitions[&quot;{s}&quot;] = {JSON.stringify(FLOW[s].go)}</Line>
      </>}
      controls={<>
        <Pop k={s} className="px-tip"><span>{FLOW[s].icon}</span><b>{s}</b><small>{FLOW[s].tip}</small></Pop>
        <Log items={fx.log} max={5} />
        <Btn small onClick={() => { fx.reset(); setS('placed'); setNo(0); }}>↺ New order</Btn>
      </>}
      stats={<><Stat label="Moves allowed now" value={Object.keys(FLOW[s].go).length} /><Stat label="Bad moves refused" value={no} tone={no ? 'warn' : ''} /><Stat label="if / else in the code" value="0" tone="ok" /></>}
      note="Every button is always there. Press one that does not glow, and the current state refuses it."
    />
  );
}

/* ---------- Template Method: two drinks, one recipe ---------- */
const RECIPE = [['boil', '🔥', 'Boil water', false], ['brew', '🫖', 'brew()', true], ['pour', '🥤', 'Pour in cup', false], ['extras', '🍯', 'addExtras()', true]];
const DRINKS = {
  tea: { icon: '🍵', name: 'Tea', brew: 'Steep the leaves', extras: 'Add lemon' },
  coffee: { icon: '☕', name: 'Coffee', brew: 'Drip through filter', extras: 'Add milk' },
  cocoa: { icon: '🍫', name: 'Cocoa', brew: 'Stir in the cocoa', extras: 'Add marshmallows' },
};
export function TemplateSim() {
  const fx = useFx();
  const [at, setAt] = useState(-1);
  const [hook, setHook] = useState(true);
  const [filter, setFilter] = useState(false);
  const make = () => fx.run(async () => {
    for (let i = 0; i < 4; i++) { setAt(i); await fx.wait(950); }
    setAt(4);
  });
  const shared = filter ? 'Boil filtered water' : 'Boil water';
  return (
    <Demo
      stage={<div className="px-recipes">
        <div className="head"><span>class Drink</span>{RECIPE.map(([id, icon, l, v]) => <b key={id} className={v ? 'open' : ''}>{icon} {l}<small>{v ? 'filled in by each drink' : 'shared by all'}</small></b>)}</div>
        {Object.entries(DRINKS).map(([k, d]) => (
          <div key={k}>
            <span>{d.icon} {d.name}</span>
            {RECIPE.map(([id, , l, v], i) => {
              const skip = id === 'extras' && k === 'tea' && !hook;
              return <motion.div key={id} className={`${v ? 'open' : ''} ${at === i ? 'now' : at > i ? 'done' : ''} ${skip ? 'skip' : ''}`} animate={{ scale: at === i ? 1.05 : 1 }}>{id === 'boil' ? shared : v ? (skip ? 'nothing (hook)' : d[id]) : l}</motion.div>;
            })}
          </div>
        ))}
      </div>}
      controls={<>
        <Btn tone="primary" disabled={fx.busy} onClick={make}>{at === 4 ? '↻ Make them again' : '▶ make()'}</Btn>
        <Check label="Change a shared step: filtered water" checked={filter} onChange={setFilter} hint="One edit in the base class." />
        <Check label="Tea takes extras" checked={hook} onChange={setHook} hint="A hook: a drink may skip this step." />
      </>}
      stats={<>
        <Stat label="Order of steps" value="fixed" tone="ok" sub="no drink can pour before boiling" />
        <Stat label="Edits for filtered water" value={filter ? 1 : 0} tone={filter ? 'ok' : ''} sub="without the pattern: 3" />
        <Stat label="Now" value={at < 0 ? 'ready' : at === 4 ? '🍵 ☕ 🍫 done' : RECIPE[at][2]} />
      </>}
    />
  );
}

/* ---------- Chain of Responsibility: airport security for requests ---------- */
const GATES = {
  log: { icon: '📝', name: 'Logger', test: () => null },
  rate: { icon: '🚦', name: 'Rate limit', test: (r) => (r.spam ? [429, 'too many requests'] : null) },
  auth: { icon: '🔑', name: 'Login', test: (r) => (r.user ? null : [401, 'please log in']) },
  valid: { icon: '📋', name: 'Validate', test: (r) => (r.body ? null : [400, 'broken body']) },
};
export function ChainSim() {
  const fx = useFx();
  const [order, setOrder] = useState(['log', 'rate', 'auth', 'valid']);
  const [off, setOff] = useState([]);
  const [req, setReq] = useState({ user: false, spam: false, body: true });
  const [state, setState] = useState({});
  const [res, setRes] = useState(null);
  const chain = order.filter((g) => !off.includes(g));
  const send = () => fx.run(async () => {
    setState({}); setRes(null);
    let at = 'req';
    for (const g of chain) {
      await fx.fly(at, g, { icon: '📨', label: at === 'req' ? 'GET /me' : 'next()', dur: 450 });
      const fail = GATES[g].test(req);
      setState((s) => ({ ...s, [g]: fail ? 'bad' : 'ok' }));
      if (fail) { setRes(fail); fx.say(`${GATES[g].icon} ${GATES[g].name} stopped it: ${fail[0]} ${fail[1]}`, 'bad'); return; }
      at = g;
    }
    await fx.fly(at, 'app', { icon: '📨', label: 'next()', dur: 450 });
    setState((s) => ({ ...s, app: 'ok' }));
    const leak = !req.user;
    setRes([200, leak ? 'private data sent to a stranger!' : 'hello Ada']);
    fx.say(leak ? '😱 200: nobody checked the login!' : '🎯 200: the handler answered', leak ? 'bad' : 'ok');
  });
  const nodes = { req: { x: 14, y: 24, icon: '📨', label: 'Request', sub: req.user ? 'Ada' : 'anonymous' }, app: { x: 86, y: 76, icon: '🎯', label: 'Handler', s: state.app ?? '' } };
  order.forEach((g, i) => { nodes[g] = { x: [50, 86, 14, 50][i], y: i < 2 ? 24 : 76, icon: GATES[g].icon, label: GATES[g].name, sub: off.includes(g) ? 'removed' : '', s: off.includes(g) ? 'dim' : state[g] ?? '' }; });
  const path = ['req', ...chain, 'app'];
  return (
    <Demo
      stage={<>
        <Board h={260} nodes={nodes} flights={fx.flights} links={path.slice(1).map((b, i) => [path[i], b, state[b] ?? ''])} />
        {res && <Pop k={res.join()} className={`px-res ${res[0] === 200 && req.user ? 'ok' : 'bad'}`}><b>{res[0]}</b>{res[1]}</Pop>}
        <Line>app = compose([{[...chain.map((g) => GATES[g].name.toLowerCase().replace(' ', '_')), 'handler'].join(', ')}])</Line>
      </>}
      controls={<>
        <Check label="Logged in as Ada" checked={req.user} onChange={(v) => setReq({ ...req, user: v })} />
        <Check label="Sending 1,000 requests a second" checked={req.spam} onChange={(v) => setReq({ ...req, spam: v })} />
        <Check label="Body is valid" checked={req.body} onChange={(v) => setReq({ ...req, body: v })} />
        <Btn tone="primary" disabled={fx.busy} onClick={send}>Send request</Btn>
        <div className="px-chips"><small>Tap a link to remove it from the chain</small>{order.map((g) => <button key={g} className={off.includes(g) ? '' : 'on'} disabled={fx.busy} onClick={() => { setState({}); setRes(null); setOff((o) => (o.includes(g) ? o.filter((x) => x !== g) : [...o, g])); }}>{GATES[g].icon} {GATES[g].name}</button>)}</div>
        <Btn small disabled={fx.busy} onClick={() => { setState({}); setRes(null); setOrder(([a, ...r]) => [...r, a]); }}>⇄ Change the order</Btn>
      </>}
      extra={<Log items={fx.log} max={3} />}
    />
  );
}

/* ---------- Iterator: a feed that fetches itself ---------- */
const POSTS = ['🌅 Sunrise', '🐶 New puppy', '🍜 Ramen', '🏔️ Hike', '🎸 Gig', '🎂 Birthday', '🚲 Ride', '🌊 Beach', '📚 Book', '🍕 Pizza', '🎨 Mural', '🐱 Cat'];
export function IteratorSim() {
  const fx = useFx();
  const it = useRef(null);
  const [seen, setSeen] = useState([]);
  const [pages, setPages] = useState(0);
  const [end, setEnd] = useState(false);
  function* feed() { for (let p = 0; p < 4; p++) { setPages(p + 1); fx.say(`☁️ Page ${p + 1} fetched (3 posts)`, 'warn'); yield* POSTS.slice(p * 3, p * 3 + 3); } }
  const next = async () => {
    it.current ??= feed();
    const { value, done } = it.current.next();
    if (done) { setEnd(true); fx.say('next() → { done: true }'); return false; }
    setSeen((s) => [...s, value]);
    fx.say(`next() → ${value}`, 'ok');
    await fx.wait(420);
    return true;
  };
  const until = (word) => fx.run(async () => {
    for (let i = seen.length; i < POSTS.length; i++) {
      if (!(await next())) return;
      if (POSTS[i].includes(word)) { fx.say(`Found ${word}: break. The remaining pages stay on the server.`, 'ok'); return; }
    }
  });
  const reset = () => { fx.reset(); it.current = null; setSeen([]); setPages(0); setEnd(false); };
  return (
    <Demo
      stage={<div className="px-two">
        <div className="px-feedphone"><AnimatePresence initial={false}>{[...seen].reverse().slice(0, 5).map((p) => <motion.div layout key={p} initial={{ opacity: 0, y: -40, scale: 0.8 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }}><span>{p.split(' ')[0]}</span>{p.slice(p.indexOf(' ') + 1)}</motion.div>)}</AnimatePresence>{!seen.length && <p>Press next()</p>}</div>
        <div className="px-pages"><small>On the server</small>{[0, 1, 2, 3].map((p) => <div key={p} className={p < pages ? 'got' : ''}><b>Page {p + 1}</b>{POSTS.slice(p * 3, p * 3 + 3).map((x, i) => <i key={x} className={p * 3 + i < seen.length ? 'read' : ''}>{x.split(' ')[0]}</i>)}<em>{p < pages ? 'fetched' : 'not asked for'}</em></div>)}</div>
      </div>}
      controls={<>
        <Btn tone="primary" disabled={fx.busy || end} onClick={() => fx.run(next)}>next()</Btn>
        <Btn disabled={fx.busy || end || seen.length > 5} onClick={() => until('Birthday')}>Loop until 🎂, then break</Btn>
        <Btn small onClick={reset}>↺ Start over</Btn>
        <Log items={fx.log} max={5} />
      </>}
      stats={<><Stat label="Posts read" value={seen.length} /><Stat label="Pages fetched" value={`${pages} of 4`} tone={pages && pages < 4 ? 'ok' : ''} /><Stat label="Your loop knows about pages" value="No" tone="ok" /></>}
    />
  );
}

/* ---------- Mediator: control tower ---------- */
const PLANES = [['a', '🛩️', 'Red 1'], ['b', '✈️', 'Blue 2'], ['c', '🛫', 'Gold 3'], ['d', '🚁', 'Heli 4']];
export function MediatorSim() {
  const fx = useFx();
  const [on, setOn] = useState(true);
  const [st, setSt] = useState({});
  const [msgs, setMsgs] = useState(0);
  const [crash, setCrash] = useState(false);
  const reset = (v = on) => { fx.reset(); setOn(v); setSt({}); setMsgs(0); setCrash(false); };
  const landAll = () => fx.run(async () => {
    setSt({}); setMsgs(0); setCrash(false);
    if (on) {
      await Promise.all(PLANES.map(([id]) => fx.fly(id, 'tower', { label: 'land?', dur: 700 })));
      setMsgs(4);
      for (const [id, , name] of PLANES) {
        setSt((s) => ({ ...s, [id]: 'warn' }));
        await fx.fly('tower', id, { label: 'go', tone: 'ok', dur: 450 });
        setMsgs((m) => m + 1);
        await fx.fly(id, 'run', { icon: '🛬', tone: 'ok', dur: 550 });
        setSt((s) => ({ ...s, [id]: 'ok' }));
        fx.say(`🗼 ${name} landed. Runway is free again.`, 'ok');
      }
      return;
    }
    const pairs = PLANES.flatMap(([a]) => PLANES.filter(([b]) => b !== a).map(([b]) => [a, b]));
    await Promise.all(pairs.map(([a, b]) => fx.fly(a, b, { label: 'me first?', tone: 'warn', dur: 900 })));
    setMsgs(pairs.length);
    fx.say('Everyone asked everyone. Two planes both heard “ok”.', 'warn');
    await Promise.all([fx.fly('a', 'run', { icon: '🛬', tone: 'bad' }), fx.fly('b', 'run', { icon: '🛬', tone: 'bad' })]);
    setCrash(true); setSt({ a: 'bad', b: 'bad' });
    fx.say('💥 Two planes on one runway!', 'bad');
  });
  const pos = { a: [12, 20], b: [88, 20], c: [12, 62], d: [88, 62] };
  const links = on ? PLANES.map(([id]) => [id, 'tower', st[id] ?? '']) : PLANES.flatMap(([a], i) => PLANES.slice(i + 1).map(([b]) => [a, b, 'warn']));
  return (
    <Demo
      stage={<>
        <PatternSwitch on={on} onChange={reset} name="a tower" off="Planes talk directly" />
        <Board h={320} flights={fx.flights} links={links} nodes={{
          ...Object.fromEntries(PLANES.map(([id, icon, label]) => [id, { x: pos[id][0], y: pos[id][1], icon, label, sub: st[id] === 'ok' ? 'landed' : 'in the air', s: st[id] ?? '' }])),
          ...(on ? { tower: { x: 50, y: 32, icon: '🗼', label: 'Tower', sub: 'one at a time', s: 'hot' } } : {}),
          run: { x: 50, y: 84, icon: crash ? '💥' : '🛬', label: 'Runway', s: crash ? 'bad' : '' },
        }} />
      </>}
      controls={<>
        <Btn tone="primary" disabled={fx.busy} onClick={landAll}>📻 Everybody wants to land</Btn>
        <Log items={fx.log} max={5} />
      </>}
      stats={<><Stat label="Links between objects" value={on ? 4 : 6} tone={on ? 'ok' : 'warn'} sub={on ? 'one per plane' : 'n × (n − 1) / 2'} /><Stat label="Messages sent" value={msgs} /><Stat label="With 50 planes" value={on ? '50 links' : '1,225 links'} tone={on ? 'ok' : 'bad'} /></>}
    />
  );
}

/* ---------- Memento: a tiny dungeon with save points ---------- */
const START = { x: 0, y: 4, hp: 3, gold: 0, taken: [] };
const TRAPS = ['2,3', '3,1', '1,1', '4,3'];
const COINS = ['1,3', '3,3', '2,1', '4,0', '0,1'];
export function MementoSim() {
  const [g, setG] = useState(START);
  const [saves, setSaves] = useState([]);
  const [msg, setMsg] = useState('Collect the coins. Some tiles hide traps.');
  const dead = g.hp <= 0;
  const move = (dx, dy) => {
    if (dead) return;
    const x = Math.min(4, Math.max(0, g.x + dx)); const y = Math.min(4, Math.max(0, g.y + dy)); const k = `${x},${y}`;
    if (x === g.x && y === g.y) return;
    const n = { ...g, x, y };
    if (!g.taken.includes(k) && COINS.includes(k)) { n.gold += 10; n.taken = [...g.taken, k]; setMsg('🪙 +10 gold'); } else if (TRAPS.includes(k)) { n.hp -= 1; setMsg(n.hp <= 0 ? '💀 You lost. Load a save!' : '🔥 A trap! −1 heart'); } else setMsg('…');
    setG(n);
  };
  const keys = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
  return (
    <Demo
      stage={<div className="px-two">
        <div className={`px-dungeon ${dead ? 'dead' : ''}`} tabIndex={0} role="application" aria-label="Dungeon. Use arrow keys to move." onKeyDown={(e) => { if (keys[e.key]) { e.preventDefault(); move(...keys[e.key]); } }}>
          {Array.from({ length: 25 }, (_, i) => { const k = `${i % 5},${Math.floor(i / 5)}`; return <i key={k}>{COINS.includes(k) && !g.taken.includes(k) ? '🪙' : ''}</i>; })}
          <motion.span animate={{ left: `${g.x * 20}%`, top: `${g.y * 20}%` }} transition={{ type: 'spring', stiffness: 350, damping: 26 }}>{dead ? '💀' : '🧙'}</motion.span>
        </div>
        <div className="px-saves"><small>Caretaker: sealed snapshots</small><AnimatePresence initial={false}>{saves.map((s) => <motion.button layout key={s.id} initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }} onClick={() => { setG(s.memento); setMsg(`Loaded save ${s.id}. Everything is back.`); }}>📸 Save {s.id}<em>load</em></motion.button>)}</AnimatePresence>{!saves.length && <p>No saves yet</p>}</div>
      </div>}
      controls={<>
        <div className="px-dpad"><Btn onClick={() => move(0, -1)} disabled={dead} title="Up">↑</Btn><Btn onClick={() => move(-1, 0)} disabled={dead} title="Left">←</Btn><Btn onClick={() => move(0, 1)} disabled={dead} title="Down">↓</Btn><Btn onClick={() => move(1, 0)} disabled={dead} title="Right">→</Btn></div>
        <Btn tone="primary" disabled={dead} onClick={() => { setSaves([{ id: (saves[0]?.id ?? 0) + 1, memento: Object.freeze({ ...g }) }, ...saves].slice(0, 4)); setMsg('📸 Saved: position, hearts and gold.'); }}>📸 save()</Btn>
        <Btn small onClick={() => { setG(START); setSaves([]); setMsg('New game.'); }}>↺ New game</Btn>
      </>}
      stats={<><Stat label="Hearts" value={'❤️'.repeat(Math.max(0, g.hp)) || '💀'} tone={g.hp < 2 ? 'bad' : ''} /><Stat label="Gold" value={`🪙 ${g.gold}`} /><Stat label="What happened" value={<span className="px-small">{msg}</span>} /></>}
      note="Save, walk into a trap, then load. The save list never knows what is inside a snapshot."
    />
  );
}

/* ---------- Visitor: one document, many exporters ---------- */
const BLOCKS = [{ t: 'heading', icon: '🔠', text: 'Trip to Japan' }, { t: 'text', icon: '📝', text: 'We landed in Tokyo at dawn.' }, { t: 'image', icon: '🖼️', text: 'fuji.jpg' }, { t: 'text', icon: '📝', text: 'Then we ate ramen.' }];
const VISITORS = {
  html: { icon: '🌐', name: 'HTML', heading: (b) => `<h1>${b.text}</h1>`, text: (b) => `<p>${b.text}</p>`, image: (b) => `<img src="${b.text}">` },
  md: { icon: '⬇️', name: 'Markdown', heading: (b) => `# ${b.text}`, text: (b) => b.text, image: (b) => `![](${b.text})` },
  words: { icon: '🔢', name: 'Word count', heading: (b) => `${b.text.split(' ').length} words`, text: (b) => `${b.text.split(' ').length} words`, image: () => '0 words' },
  voice: { icon: '🗣️', name: 'Read aloud', heading: (b) => `“Chapter: ${b.text}”`, text: (b) => `“${b.text}”`, image: (b) => `“There is a picture, ${b.text}”` },
};
export function VisitorSim() {
  const fx = useFx();
  const [v, setV] = useState('html');
  const [at, setAt] = useState(-1);
  const [out, setOut] = useState([]);
  const vis = VISITORS[v];
  const go = (id = v) => { fx.reset(); setV(id); setOut([]); setAt(-1); fx.run(async () => { for (let i = 0; i < BLOCKS.length; i++) { setAt(i); await fx.wait(550); setOut((o) => [...o, VISITORS[id][BLOCKS[i].t](BLOCKS[i])]); await fx.wait(300); } setAt(-1); }); };
  const total = v === 'words' && out.length === 4 ? out.reduce((s, x) => s + parseInt(x, 10), 0) : null;
  return (
    <Demo
      stage={<>
        <div className="px-visit">
          {BLOCKS.map((b, i) => (
            <div key={i} className={at === i ? 'now' : ''}>
              <span className="who">{at === i && <motion.i layoutId="visitor" transition={{ type: 'spring', stiffness: 260, damping: 24 }}>{vis.icon}</motion.i>}</span>
              <div className="block"><small>{b.icon} {b.t}</small>{b.text}</div>
              <span className="arrow">→</span>
              <code>{out[i] != null ? <Pop k={`${v}${i}`}>{out[i]}</Pop> : '…'}</code>
            </div>
          ))}
        </div>
        <Line>{at >= 0 ? `${BLOCKS[at].t}.accept(${v})  →  ${v}.${BLOCKS[at].t}(this)` : `for (const block of doc) block.accept(${v})`}</Line>
      </>}
      controls={<>
        <Seg label="Send a visitor" value={v} onChange={go} options={Object.entries(VISITORS).map(([k, x]) => ({ v: k, l: `${x.icon} ${x.name}` }))} />
        <Btn tone="primary" disabled={fx.busy} onClick={() => go()}>▶ Visit the document</Btn>
      </>}
      stats={<><Stat label="Operations" value={4} /><Stat label="Lines changed in the blocks" value="0" tone="ok" />{total != null && <Stat label="Total words" value={total} />}</>}
      note="Four jobs, one document. The heading, text and image blocks have only accept(). All the export code lives in the visitors."
    />
  );
}

/* ---------- Interpreter: a real little rule language ---------- */
const PEOPLE = [{ name: 'Ada', icon: '👩‍🦰', country: 'US', age: 25, vip: true }, { name: 'Bob', icon: '👨', country: 'US', age: 42, vip: false }, { name: 'Chloé', icon: '👩', country: 'FR', age: 38, vip: false }, { name: 'Dev', icon: '🧑‍🦱', country: 'IN', age: 29, vip: true }, { name: 'Eve', icon: '👵', country: 'US', age: 19, vip: false }];
function parse(src) {
  const toks = src.match(/\(|\)|'[^']*'|[=><]|[A-Za-z]+|\d+|\S/g) ?? [];
  let i = 0;
  const is = (w) => toks[i]?.toUpperCase() === w;
  const fail = (m) => { throw new Error(m); };
  const atom = () => {
    if (is('NOT')) { i++; const k = atom(); return { op: 'NOT', kids: [k], run: (c) => !k.run(c) }; }
    if (is('(')) { i++; const e = or(); if (!is(')')) fail('missing )'); i++; return e; }
    const f = toks[i++]?.toLowerCase();
    if (!f) fail('the rule ends too early');
    if (!['country', 'age', 'vip'].includes(f)) fail(`unknown word “${f}”`);
    if (f === 'vip') return { op: 'vip', kids: [], run: (c) => c.vip };
    const o = toks[i++];
    if (!['=', '>', '<'].includes(o)) fail(`“${f}” needs =, > or <`);
    const raw = toks[i++] ?? fail(`“${f} ${o}” needs a value`);
    const val = f === 'age' ? Number(raw) : raw.replace(/'/g, '').toUpperCase();
    if (f === 'age' && Number.isNaN(val)) fail('age needs a number');
    return { op: `${f} ${o} ${val}`, kids: [], run: (c) => (o === '=' ? c[f] === val : o === '>' ? c[f] > val : c[f] < val) };
  };
  const chain = (word, sub, how) => () => { const kids = [sub()]; while (is(word)) { i++; kids.push(sub()); } return kids.length === 1 ? kids[0] : { op: word, kids, run: (c) => kids[how]((k) => k.run(c)) }; };
  const and = chain('AND', () => atom(), 'every');
  const or = chain('OR', () => and(), 'some');
  const tree = or();
  if (i < toks.length) fail(`did not expect “${toks[i]}”`);
  return tree;
}
export function InterpreterSim() {
  const [src, setSrc] = useState("country = 'US' AND (age > 30 OR vip)");
  const [who, setWho] = useState(0);
  const { tree, err } = useMemo(() => { try { return { tree: parse(src) }; } catch (e) { return { err: e.message }; } }, [src]);
  const c = PEOPLE[who];
  const draw = (n, k = 0) => <li key={k}><span className={n.run(c) ? 'yes' : 'no'}>{n.op} {n.run(c) ? '✓' : '✕'}</span>{n.kids.length > 0 && <ul>{n.kids.map(draw)}</ul>}</li>;
  const hits = tree ? PEOPLE.filter((p) => tree.run(p)) : [];
  return (
    <Demo
      stage={<>
        <label className="px-rule"><small>Type a rule. It is parsed as you type.</small><input value={src} onChange={(e) => setSrc(e.target.value)} spellCheck={false} aria-invalid={!!err} /></label>
        {err ? <p className="px-err">🤔 {err}</p> : <ul className="px-ast">{draw(tree)}</ul>}
        <div className="px-people">{PEOPLE.map((p, i) => <button key={p.name} className={`${tree && tree.run(p) ? 'in' : ''} ${who === i ? 'on' : ''}`} aria-pressed={who === i} onClick={() => setWho(i)}><span>{p.icon}</span><b>{p.name}</b><small>{p.country} · {p.age}{p.vip ? ' · VIP' : ''}</small></button>)}</div>
      </>}
      controls={<>
        <small className="px-hint">Try one of these</small>
        {["age < 30 AND NOT vip", "country = 'FR' OR country = 'IN'", "NOT (age > 40 OR vip)", 'age > '].map((s) => <Btn key={s} small onClick={() => setSrc(s)}><code>{s}</code></Btn>)}
        <p className="px-hint">Words you can use: <code>country</code> <code>age</code> <code>vip</code> <code>AND</code> <code>OR</code> <code>NOT</code> <code>( )</code></p>
      </>}
      stats={<><Stat label="People matched" value={tree ? `${hits.length} of ${PEOPLE.length}` : '…'} tone={tree ? 'ok' : 'bad'} sub={hits.map((h) => h.name).join(', ')} /><Stat label="Checking" value={`${c.icon} ${c.name}`} sub="tap someone to walk the tree for them" /></>}
    />
  );
}
