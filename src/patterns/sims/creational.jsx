import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Btn, Check, Demo, Log, Meter, Seg, Slider, Stat, useTick } from '../../playbook/ui.jsx';
import { Board, Line, PatternSwitch, Pop, useFx } from './kit.jsx';

/* ---------- Singleton: modules asking for a database pool ---------- */
const MODULES = [['cart', '🛒', 'Cart'], ['user', '👤', 'Users'], ['order', '📦', 'Orders'], ['mail', '📧', 'Email'], ['stats', '📈', 'Stats'], ['search', '🔎', 'Search']];
export function SingletonSim() {
  const fx = useFx();
  const [on, setOn] = useState(false);
  const [asked, setAsked] = useState([]); // module ids that got a pool
  const LIMIT = 40;
  const pools = on ? Math.min(1, asked.length) : asked.length;
  const used = pools * 10;
  const flip = (v) => { fx.reset(); setOn(v); setAsked([]); };
  const ask = (id) => fx.run(async () => {
    if (asked.includes(id)) { fx.say(`${id} already holds its pool.`); return; }
    const m = MODULES.find((x) => x[0] === id);
    const first = asked.length === 0;
    await fx.fly(id, 'pool', { label: on ? 'getPool()' : 'new Pool()' });
    if (!on || first) await fx.fly('pool', 'db', { label: 'opens 10', tone: 'warn' });
    if (!on && used + 10 > LIMIT) { fx.say(`${m[2]} crashed: the database refused more connections.`, 'bad'); setAsked((a) => [...a, id]); return; }
    if (on) await fx.fly('pool', id, { icon: '🏊', label: first ? 'created' : 'same one', tone: 'ok' });
    setAsked((a) => [...a, id]);
    fx.say(on ? (first ? `${m[2]} asked first, so the pool was created.` : `${m[2]} got the same pool. Nothing new was opened.`) : `${m[2]} built pool number ${asked.length + 1}.`, on ? 'ok' : 'warn');
  });
  const nodes = Object.fromEntries(MODULES.map(([id, icon, label], i) => {
    const rank = asked.indexOf(id);
    const dead = !on && rank >= LIMIT / 10;
    return [id, { x: 14 + (i % 2) * 22, y: 18 + Math.floor(i / 2) * 32, icon: dead ? '💥' : icon, label, sub: rank < 0 ? 'tap me' : dead ? 'crashed' : on ? 'shared pool' : `pool #${rank + 1}`, s: rank < 0 ? '' : dead ? 'bad' : 'ok' }];
  }));
  nodes.pool = { x: 63, y: 50, icon: '🏊', label: on ? 'The one pool' : 'Pools', sub: `${pools} created`, badge: pools || null, s: pools > 4 ? 'bad' : pools ? 'hot' : '', fixed: true };
  nodes.db = { x: 88, y: 50, icon: '🗄️', label: 'Database', sub: `${Math.min(used, LIMIT)} / ${LIMIT}`, s: used > LIMIT ? 'bad' : used === LIMIT ? 'warn' : 'ok', fixed: true };
  return (
    <Demo
      stage={<>
        <PatternSwitch on={on} onChange={flip} name="Singleton" />
        <Board nodes={nodes} links={[...asked.map((a) => [a, 'pool', on ? 'ok' : 'warn']), ['pool', 'db', used > LIMIT ? 'bad' : '']]} flights={fx.flights} onNode={ask} disabled={fx.busy} h={330} />
        <Meter label="Database connections" right={`${Math.min(used, LIMIT)} of ${LIMIT}`} value={Math.min(used, LIMIT)} max={LIMIT} />
      </>}
      controls={<>
        <Btn tone="primary" disabled={fx.busy} onClick={() => { const next = MODULES.find(([id]) => !asked.includes(id)); if (next) ask(next[0]); else flip(on); }}>{asked.length === MODULES.length ? '↺ Start again' : 'Load the next module'}</Btn>
        <Log items={fx.log} max={5} />
      </>}
      stats={<>
        <Stat label="Pools created" value={pools} tone={pools > 4 ? 'bad' : pools > 1 ? 'warn' : 'ok'} />
        <Stat label="Connections open" value={Math.min(used, LIMIT)} sub={used > LIMIT ? `${used} wanted, ${LIMIT} allowed` : undefined} tone={used > LIMIT ? 'bad' : used === LIMIT ? 'warn' : 'ok'} />
        <Stat label="Modules crashed" value={on ? 0 : Math.max(0, asked.length - LIMIT / 10)} tone={!on && asked.length > 4 ? 'bad' : 'ok'} />
      </>}
    />
  );
}

/* ---------- Factory Method: a notification centre ---------- */
const CHANNELS = {
  email: { icon: '📧', cls: 'EmailSender', out: 'Subject: Your order shipped' },
  sms: { icon: '📱', cls: 'SmsSender', out: 'Your order shipped. Reply STOP to opt out' },
  push: { icon: '🔔', cls: 'PushSender', out: 'Tap to track your order' },
  slack: { icon: '💬', cls: 'SlackSender', out: '#orders: order shipped :tada:' },
};
const CALLERS = ['Orders', 'Login', 'Billing', 'Support', 'Returns'];
export function FactorySim() {
  const fx = useFx();
  const [on, setOn] = useState(true);
  const [ch, setCh] = useState('email');
  const [slack, setSlack] = useState(false);
  const [made, setMade] = useState(null);
  const has = (c) => c !== 'slack' || slack;
  const send = () => fx.run(async () => {
    setMade(null);
    await fx.fly('app', 'factory', { label: `"${ch}"` });
    if (!has(ch)) { fx.say(`Unknown channel: ${ch}. Register it first.`, 'bad'); return; }
    await fx.wait(250);
    await fx.fly('factory', 'obj', { icon: '🛠️', label: `new ${CHANNELS[ch].cls}`, tone: 'warn' });
    setMade(ch);
    await fx.fly('obj', 'user', { icon: CHANNELS[ch].icon, label: 'send()', tone: 'ok' });
    fx.say(`${CHANNELS[ch].icon} ${CHANNELS[ch].out}`, 'ok');
  });
  return (
    <Demo
      stage={<>
        <Board h={250} flights={fx.flights} links={[['app', 'factory'], ['factory', 'obj'], ['obj', 'user']]} nodes={{
          app: { x: 12, y: 50, icon: '🛒', label: 'Your app', sub: 'send it!' },
          factory: { x: 38, y: 50, icon: '🏭', label: 'Factory', sub: `${slack ? 4 : 3} types`, s: fx.busy ? 'hot' : '' },
          obj: { x: 64, y: 50, icon: made ? CHANNELS[made].icon : '📦', label: made ? CHANNELS[made].cls : 'some Sender', sub: made ? 'has send()' : 'not made yet', s: made ? 'ok' : 'dim' },
          user: { x: 89, y: 50, icon: '🙂', label: 'Customer', s: made ? 'ok' : '' },
        }} />
        <Line>createSender(&quot;{ch}&quot;).send(user, &quot;Your order shipped&quot;)</Line>
        <Log items={fx.log} max={3} />
      </>}
      controls={<>
        <Seg label="Customer prefers" value={ch} onChange={setCh} options={Object.entries(CHANNELS).map(([v, c]) => ({ v, l: `${c.icon} ${v}` }))} />
        <Btn tone="primary" disabled={fx.busy} onClick={send}>Send notification</Btn>
        <Check label="Add Slack to the product" checked={slack} onChange={(v) => { setSlack(v); setMade(null); }} hint="Watch how many files you must touch below." />
        <PatternSwitch on={on} onChange={setOn} name="factory" />
      </>}
      stats={CALLERS.map((c) => <Stat key={c} label={`${c}.js`} value={slack && !on ? '✏️ edit' : '✓ same'} tone={slack && !on ? 'bad' : 'ok'} />)}
      note={slack ? (on ? 'With a factory, Slack costs one new class and one registry line. All five callers stay as they were.' : 'Without a factory, every caller has its own if/else, so all five files must change.') : 'Tick “Add Slack” to see what a new type costs.'}
    />
  );
}

/* ---------- Abstract Factory: matching UI kits ---------- */
const KITS = {
  ios: { name: '🍎 iPhone', button: { background: '#0a84ff', borderRadius: 99, color: '#fff' }, card: { background: '#f2f2f7', color: '#111', borderRadius: 20 }, sw: { on: '#34c759', r: 99 }, ok: 'Continue', font: 'system-ui' },
  material: { name: '🤖 Android', button: { background: '#d0bcff', borderRadius: 12, color: '#381e72' }, card: { background: '#2b2930', color: '#e6e0e9', borderRadius: 28 }, sw: { on: '#d0bcff', r: 99 }, ok: 'CONTINUE', font: 'Roboto, sans-serif' },
  retro: { name: '👾 Retro', button: { background: '#c0c0c0', borderRadius: 0, color: '#000', border: '3px outset #fff' }, card: { background: '#008080', color: '#fff', borderRadius: 0, border: '3px outset #ddd' }, sw: { on: '#000080', r: 0 }, ok: '[ OK ]', font: 'monospace' },
};
export function AbstractFactorySim() {
  const [on, setOn] = useState(true);
  const [kit, setKit] = useState('ios');
  const [mix, setMix] = useState({ card: 'ios', sw: 'retro', button: 'material' });
  const [flip, setFlip] = useState(true);
  const use = on ? { card: kit, sw: kit, button: kit } : mix;
  const clash = new Set(Object.values(use)).size;
  const { card, sw, button } = { card: KITS[use.card], sw: KITS[use.sw], button: KITS[use.button] };
  const opts = Object.entries(KITS).map(([v, k]) => ({ v, l: k.name }));
  return (
    <Demo
      stage={<>
        <PatternSwitch on={on} onChange={setOn} name="one factory" off="Pick each part by hand" />
        <div className="px-phone-wrap">
          <Pop k={JSON.stringify(use)} className="px-uikit">
            <div className="px-uicard" style={{ ...card.card, fontFamily: card.font }}>
              <b>Turn on notifications?</b>
              <p>We will tell you when your order ships.</p>
              <div className="px-uirow">
                <span>Allow</span>
                <button className="px-uiswitch" aria-label="Demo switch" aria-pressed={flip} onClick={() => setFlip(!flip)} style={{ borderRadius: sw.sw.r, background: flip ? sw.sw.on : '#888' }}><i style={{ borderRadius: sw.sw.r, left: flip ? 24 : 3 }} /></button>
              </div>
              <button className="px-uibtn" style={{ ...button.button, fontFamily: button.font }}>{button.ok}</button>
            </div>
          </Pop>
        </div>
        <Line tone={clash > 1 ? 'bad' : 'ok'}>{on ? `const ui = ${kit}Factory;  ui.card()  ui.switch()  ui.button()` : `${use.card}Card()  ${use.sw}Switch()  ${use.button}Button()`}</Line>
      </>}
      controls={on
        ? <Seg label="Choose the factory" value={kit} onChange={setKit} options={opts} />
        : <>{[['card', 'Card from'], ['sw', 'Switch from'], ['button', 'Button from']].map(([k, l]) => <Seg key={k} label={l} value={mix[k]} onChange={(v) => setMix({ ...mix, [k]: v })} options={opts} />)}</>}
      stats={<>
        <Stat label="Choices to get right" value={on ? 1 : 3} tone={on ? 'ok' : 'warn'} />
        <Stat label="Families on screen" value={clash} tone={clash === 1 ? 'ok' : 'bad'} sub={clash === 1 ? 'everything matches' : 'this looks broken'} />
      </>}
      note={on ? 'One choice, and all three parts match. You cannot mix them by accident.' : 'Nothing stops you from mixing families. The code runs, and the result is a mess.'}
    />
  );
}

/* ---------- Builder: a burger, checked at build() ---------- */
const LAYERS = [['patty', '🥩', '#6b3f22', 4], ['cheese', '🧀', '#f5b62c', 1], ['lettuce', '🥬', '#5fb548', 0.5], ['tomato', '🍅', '#e0463c', 0.5], ['bacon', '🥓', '#b4483c', 1.5], ['egg', '🍳', '#fff3cf', 1]];
export function BuilderSim() {
  const [bun, setBun] = useState(false);
  const [parts, setParts] = useState([]);
  const [result, setResult] = useState(null);
  const add = (l) => { if (parts.length < 7) { setParts([...parts, l]); setResult(null); } };
  const price = (bun ? 2 : 0) + parts.reduce((s, p) => s + LAYERS.find((l) => l[0] === p)[3], 0);
  const build = () => {
    if (!bun) setResult({ ok: false, text: 'Error: a burger needs a bun' });
    else if (!parts.some((p) => p === 'patty' || p === 'egg')) setResult({ ok: false, text: 'Error: add a patty or an egg' });
    else setResult({ ok: true, text: `Burger ready, $${price.toFixed(2)}. It is frozen now, so nobody can change it.` });
  };
  const reset = () => { setBun(false); setParts([]); setResult(null); };
  const code = ['new BurgerBuilder()', ...(bun ? ['.bun("sesame")'] : []), ...parts.map((p) => `.add("${p}")`), ...(result ? ['.build()'] : [])];
  return (
    <Demo
      stage={<div className="px-two">
        <div className={`px-burger ${result ? (result.ok ? 'ok' : 'bad') : ''}`} aria-label="Burger so far">
          <AnimatePresence initial={false}>
            {bun && <motion.i key="top" layout className="top" initial={{ y: -80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }} />}
            {parts.map((p, i) => ({ p, i })).reverse().map(({ p, i }) => (
              <motion.i key={`${p}${i}`} layout className={p} style={{ background: LAYERS.find((l) => l[0] === p)[2] }} initial={{ y: -80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 18 }} />
            ))}
            {bun && <motion.i key="bottom" layout className="bottom" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />}
          </AnimatePresence>
          {!bun && !parts.length && <p>An empty plate</p>}
        </div>
        <pre className="px-code">{code.join('\n  ')}</pre>
      </div>}
      controls={<>
        <div className="px-chips">
          <button className={bun ? 'on' : ''} onClick={() => { setBun(!bun); setResult(null); }}>🍞 bun $2</button>
          {LAYERS.map(([id, icon, , c]) => <button key={id} onClick={() => add(id)}>{icon} {id} ${c}</button>)}
        </div>
        <Btn tone="primary" onClick={build} disabled={result?.ok}>.build()</Btn>
        <Btn small onClick={reset}>↺ New burger</Btn>
      </>}
      stats={<>
        <Stat label="Steps called" value={parts.length + (bun ? 1 : 0)} />
        <Stat label="Price so far" value={`$${price.toFixed(2)}`} />
        <Stat label="Result" value={!result ? 'not built' : result.ok ? 'valid ✓' : 'rejected ✕'} tone={!result ? '' : result.ok ? 'ok' : 'bad'} sub={result?.text} />
      </>}
    />
  );
}

/* ---------- Prototype: spawning zombies ---------- */
const COLORS = ['#3ddc84', '#4cc9f0', '#f5c542', '#ff6fae', '#b57bff'];
export function PrototypeSim() {
  const fx = useFx();
  const [mode, setMode] = useState('deep');
  const [items, setItems] = useState([{ id: 0, hat: '🎩' }]);
  const [shared, setShared] = useState('🎩'); // hat box that shallow clones point to
  const [ms, setMs] = useState(0);
  const next = useRef(1);
  const spawn = (n) => fx.run(async () => {
    for (let i = 0; i < n; i++) {
      await fx.wait(mode === 'new' ? 700 : 60);
      const id = next.current++;
      const copy = (proto) => ({ id, hat: mode === 'shallow' ? null : mode === 'deep' ? proto.hat : '🎩' }); // null = shares the hat box
      setItems((a) => (a.length < 15 ? [...a, copy(a[0])] : a));
      setMs((t) => t + (mode === 'new' ? 700 : 2));
    }
  });
  const change = (id) => {
    const hat = ['🧢', '👑', '⛑️', '🎓'][Math.floor(Math.random() * 4)];
    if (mode === 'shallow') {
      setShared(hat);
      fx.say('You changed one zombie, and every shallow copy changed too!', 'bad');
    } else {
      setItems((a) => a.map((x) => (x.id === id ? { ...x, hat } : x)));
      fx.say('Only that zombie changed. The others keep their own hats.', 'ok');
    }
  };
  const pick = (m) => { fx.reset(); setMode(m); setItems([{ id: 0, hat: m === 'shallow' ? null : '🎩' }]); setShared('🎩'); setMs(0); };
  return (
    <Demo
      stage={<>
        <div className="px-field">
          <AnimatePresence>
            {items.map((z, i) => (
              <motion.button key={z.id} className="px-zombie" onClick={() => change(z.id)} aria-label={`Zombie ${i + 1}, change its hat`} style={{ '--z': COLORS[i % COLORS.length] }}
                initial={{ opacity: 0, scale: 0.2 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 16 }}>
                <span>{z.hat ?? shared}</span>🧟{i === 0 && <small>original</small>}
              </motion.button>
            ))}
          </AnimatePresence>
        </div>
        <Line>{mode === 'new' ? 'new Zombie(loadMesh(), loadTextures(), loadAI())' : mode === 'deep' ? 'structuredClone(zombie)' : '{ ...zombie }   // the hat box is shared!'}</Line>
        <Log items={fx.log} max={2} />
      </>}
      controls={<>
        <Seg label="How to make another" value={mode} onChange={pick} options={[{ v: 'new', l: 'From scratch' }, { v: 'deep', l: 'Deep clone' }, { v: 'shallow', l: 'Shallow clone' }]} />
        <Btn tone="primary" disabled={fx.busy || items.length >= 15} onClick={() => spawn(5)}>🧟 Spawn 5 zombies</Btn>
        <Btn small onClick={() => pick(mode)}>↺ Clear</Btn>
      </>}
      stats={<>
        <Stat label="Zombies" value={items.length} />
        <Stat label="Simulated load time" value={ms >= 1000 ? `${(ms / 1000).toFixed(1)} s` : `${ms} ms`} tone={ms > 1000 ? 'bad' : 'ok'} />
        <Stat label="Safe to edit one?" value={mode === 'shallow' ? 'No' : 'Yes'} tone={mode === 'shallow' ? 'bad' : 'ok'} />
      </>}
      note="Tap any zombie to change its hat. With shallow clones, watch what happens to the others."
    />
  );
}

/* ---------- Object Pool: a bike station ---------- */
export function PoolSim() {
  const [size, setSize] = useState(4);
  const [rate, setRate] = useState(3);
  const [leak, setLeak] = useState(false);
  const [play, setPlay] = useState(true);
  const [st, setSt] = useState({ riders: [], queue: 0, served: 0, lost: 0, t: 0 });
  useTick(() => setSt((s) => {
    const t = s.t + 1;
    let { queue, served, lost } = s;
    const back = s.riders.filter((r) => r.until <= t && !r.leaked);
    let riders = s.riders.filter((r) => r.until > t || r.leaked);
    served += back.length;
    if (t % Math.max(1, 7 - rate) === 0) queue += 1;
    while (queue > 0 && riders.length + lost < size) {
      queue -= 1;
      if (leak && Math.random() < 0.25) lost += 1;
      else riders = [...riders, { id: `${t}-${riders.length}`, until: t + 6 + Math.floor(Math.random() * 5) }];
    }
    return { riders, queue: Math.min(queue, 30), served, lost, t };
  }), 400, play);
  const reset = () => setSt({ riders: [], queue: 0, served: 0, lost: 0, t: 0 });
  useEffect(() => { setSt((s) => ({ ...s, riders: s.riders.slice(0, size), lost: Math.min(s.lost, size) })); }, [size]);
  const idle = Math.max(0, size - st.riders.length - st.lost);
  return (
    <Demo
      stage={<div className="px-pool">
        <div><small>🧍 Waiting in line ({st.queue})</small><div className="px-queue">{Array.from({ length: Math.min(st.queue, 14) }, (_, i) => <motion.span key={i} initial={{ scale: 0 }} animate={{ scale: 1 }}>🧍</motion.span>)}{!st.queue && <i>nobody</i>}</div></div>
        <div><small>🚏 Station: {size} dock{size === 1 ? "" : "s"}</small>
          <div className="px-docks">{Array.from({ length: size }, (_, i) => {
            const s = i < idle ? 'idle' : i < idle + st.riders.length ? 'out' : 'lost';
            return <motion.span key={i} className={s} animate={{ scale: s === 'idle' ? 1 : 0.92 }}>{s === 'idle' ? '🚲' : s === 'out' ? '·' : '❌'}<em>{s === 'idle' ? 'ready' : s === 'out' ? 'in use' : 'lost'}</em></motion.span>;
          })}</div></div>
        <div><small>🚴 Riding now ({st.riders.length})</small><div className="px-road"><AnimatePresence>{st.riders.map((r) => <motion.span key={r.id} initial={{ x: -30, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 40, opacity: 0 }}>🚴</motion.span>)}</AnimatePresence></div></div>
      </div>}
      controls={<>
        <Slider label="Bikes in the pool" value={size} min={1} max={10} onChange={setSize} />
        <Slider label="How busy is it?" value={rate} min={1} max={6} onChange={setRate} fmt={(v) => ['quiet', 'calm', 'normal', 'busy', 'very busy', 'rush hour'][v - 1]} />
        <Check label="Some riders never return the bike" checked={leak} onChange={setLeak} hint="A leak: release() is not called." />
        <div className="pb-row"><Btn small onClick={() => setPlay(!play)}>{play ? '⏸ Pause' : '▶ Play'}</Btn><Btn small onClick={reset}>↺ Reset</Btn></div>
      </>}
      stats={<>
        <Stat label="Rides finished" value={st.served} tone="ok" />
        <Stat label="Bikes bought" value={size} sub={`instead of ${st.served + st.riders.length}`} />
        <Stat label="Waiting" value={st.queue} tone={st.queue > 5 ? 'bad' : st.queue ? 'warn' : 'ok'} />
        <Stat label="Lost bikes" value={st.lost} tone={st.lost ? 'bad' : 'ok'} sub={st.lost >= size ? 'station is dead!' : ''} />
      </>}
    />
  );
}
