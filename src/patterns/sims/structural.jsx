import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Btn, Check, Demo, Log, Meter, Seg, Slider, Stat, fmtN } from '../../playbook/ui.jsx';
import { Board, Line, PatternSwitch, Pop, useFx, usd } from './kit.jsx';

/* ---------- Adapter: one checkout, three payment SDKs ---------- */
const PROVIDERS = {
  stripe: { icon: '💳', name: 'Stripe', method: 'paymentIntents.create', shape: (a) => `{ amount: ${Math.round(a * 100)}, currency: "usd" }`, back: '{ status: "succeeded", id: "pi_81" }', short: (a) => `${Math.round(a * 100)}¢` },
  paypal: { icon: '🅿️', name: 'PayPal', method: 'orders.capture', shape: (a) => `{ value: "${a.toFixed(2)}", payer: "c_7" }`, back: '{ state: "COMPLETED", txn: "9XY" }', short: (a) => `"${a.toFixed(2)}"` },
  legacy: { icon: '🏦', name: 'Old bank', method: 'SEND_PAYMENT', shape: (a) => `<pay><amt>${Math.round(a * 100)}</amt></pay>`, back: 'RC=00;REF=5521', short: () => '<xml/>' },
};
export function AdapterSim() {
  const fx = useFx();
  const [who, setWho] = useState('stripe');
  const [on, setOn] = useState(true);
  const [amt, setAmt] = useState(49.99);
  const [wire, setWire] = useState(null);
  const p = PROVIDERS[who];
  const pay = () => fx.run(async () => {
    setWire({ a: `gateway.charge({ amountUsd: ${amt.toFixed(2)} })` });
    if (!on) {
      await fx.fly('shop', 'sdk', { label: 'charge()' });
      setWire((w) => ({ ...w, b: `TypeError: ${who}.charge is not a function`, bad: true }));
      fx.say(`${p.name} has no method called charge().`, 'bad');
      return;
    }
    await fx.fly('shop', 'ad', { label: usd(amt) });
    await fx.wait(300);
    setWire((w) => ({ ...w, b: `${who}.${p.method}(${p.shape(amt)})` }));
    await fx.fly('ad', 'sdk', { label: p.short(amt), tone: 'warn' });
    await fx.wait(300);
    setWire((w) => ({ ...w, c: p.back }));
    await fx.fly('sdk', 'ad', { label: 'raw reply', tone: 'warn' });
    await fx.fly('ad', 'shop', { label: 'ok: true', tone: 'ok' });
    setWire((w) => ({ ...w, d: '{ ok: true, id: "…" }' }));
    fx.say(`Paid ${usd(amt)} with ${p.name}.`, 'ok');
  });
  const clear = (f) => (v) => { fx.reset(); setWire(null); f(v); };
  return (
    <Demo
      stage={<>
        <PatternSwitch on={on} onChange={clear(setOn)} name="Adapter" />
        <Board h={210} flights={fx.flights} links={on ? [['shop', 'ad', 'ok'], ['ad', 'sdk', 'warn']] : [['shop', 'sdk', wire?.bad ? 'bad' : '']]} nodes={{
          shop: { x: 14, y: 50, icon: '🛒', label: 'Checkout', sub: 'charge()', s: wire?.d ? 'ok' : wire?.bad ? 'bad' : '' },
          ...(on ? { ad: { x: 50, y: 50, icon: '🔌', label: `${p.name}`, sub: 'adapter', s: fx.busy ? 'hot' : '' } } : {}),
          sdk: { x: 86, y: 50, icon: p.icon, label: `${p.name} SDK`, sub: 'fixed API' },
        }} />
        <div className="px-wire">
          <div><small>Checkout says</small><code>{wire?.a ?? '…'}</code></div>
          <div className={wire?.bad ? 'bad' : ''}><small>{on ? 'Adapter sends' : 'Result'}</small><code>{wire?.b ?? '…'}</code></div>
          {on && <div><small>{p.name} replies</small><code>{wire?.c ?? '…'}</code></div>}
          {on && <div className="ok"><small>Checkout receives</small><code>{wire?.d ?? '…'}</code></div>}
        </div>
      </>}
      controls={<>
        <Seg label="Payment provider" value={who} onChange={clear(setWho)} options={Object.entries(PROVIDERS).map(([v, x]) => ({ v, l: `${x.icon} ${x.name}` }))} />
        <Slider label="Amount" value={amt} min={0.99} max={199.99} step={1} onChange={clear(setAmt)} fmt={usd} />
        <Btn tone="primary" disabled={fx.busy} onClick={pay}>Pay {usd(amt)}</Btn>
        <Log items={fx.log} max={3} />
      </>}
      note="Change the provider and pay again. The first and last lines never change: that is all checkout ever sees."
    />
  );
}

/* ---------- Bridge: any remote, any device ---------- */
const REMOTES = { basic: { icon: '🎛️', name: 'Basic', btn: ['⏻', 'vol +'] }, smart: { icon: '📱', name: 'Phone app', btn: ['⏻', 'vol +', 'mute'] }, voice: { icon: '🎙️', name: 'Voice', btn: ['⏻', 'vol +', 'mute', 'max!'] } };
const DEVICES = { tv: { icon: '📺', name: 'TV' }, radio: { icon: '📻', name: 'Radio' }, speaker: { icon: '🔊', name: 'Speaker' }, projector: { icon: '📽️', name: 'Projector' } };
export function BridgeSim() {
  const fx = useFx();
  const [r, setR] = useState('basic');
  const [d, setD] = useState('tv');
  const [dev, setDev] = useState({});
  const [nr, setNr] = useState(3);
  const [nd, setNd] = useState(4);
  const cur = dev[d] ?? { on: false, vol: 20 };
  const press = (b) => fx.run(async () => {
    await fx.fly('r', 'd', { label: b === '⏻' ? 'setPower()' : 'setVolume()', dur: 450 });
    setDev((all) => {
      const c = all[d] ?? { on: false, vol: 20 };
      const n = b === '⏻' ? { ...c, on: !c.on } : b === 'vol +' ? { ...c, vol: Math.min(100, c.vol + 20) } : { ...c, vol: b === 'mute' ? 0 : 100 };
      return { ...all, [d]: n };
    });
  });
  return (
    <Demo
      stage={<>
        <Board h={220} flights={fx.flights} links={[['r', 'd', 'ok']]} nodes={{
          r: { x: 20, y: 50, icon: REMOTES[r].icon, label: `${REMOTES[r].name} remote`, sub: 'abstraction' },
          d: { x: 80, y: 50, icon: DEVICES[d].icon, label: DEVICES[d].name, sub: cur.on ? `ON · volume ${cur.vol}` : 'off', s: cur.on ? 'ok' : 'dim' },
        }} />
        <div className="pb-row" style={{ justifyContent: 'center' }}>{REMOTES[r].btn.map((b) => <Btn key={b} disabled={fx.busy || (b !== '⏻' && !cur.on)} onClick={() => press(b)}>{b}</Btn>)}</div>
        <Meter label={`${DEVICES[d].name} volume`} right={cur.on ? cur.vol : 'off'} value={cur.on ? cur.vol : 0} max={100} tone="ok" />
      </>}
      controls={<>
        <Seg label="Pick a remote" value={r} onChange={setR} options={Object.entries(REMOTES).map(([v, x]) => ({ v, l: `${x.icon} ${x.name}` }))} />
        <Seg label="Pick a device" value={d} onChange={setD} options={Object.entries(DEVICES).map(([v, x]) => ({ v, l: `${x.icon} ${x.name}` }))} />
        <Slider label="Kinds of remote" value={nr} min={1} max={10} onChange={setNr} />
        <Slider label="Kinds of device" value={nd} min={1} max={10} onChange={setNd} />
      </>}
      stats={<>
        <Stat label="Classes with inheritance" value={nr * nd} tone={nr * nd > nr + nd ? 'bad' : ''} sub={`${nr} × ${nd}: TvBasicRemote…`} />
        <Stat label="Classes with a bridge" value={nr + nd} tone="ok" sub={`${nr} + ${nd}`} />
      </>}
      note="Every remote works with every device. Drag the sliders to see why multiplying classes gets out of hand."
    />
  );
}

/* ---------- Composite: a cart with bundles inside bundles ---------- */
const CART = { id: 'setup', name: 'Gaming setup', icon: '🎮', off: 0.05, kids: [{ id: 'mouse', name: 'Mouse', icon: '🖱️', price: 40 }, { id: 'keys', name: 'Keyboard', icon: '⌨️', price: 80 }, { id: 'audio', name: 'Audio bundle', icon: '📦', off: 0.1, kids: [{ id: 'head', name: 'Headset', icon: '🎧', price: 90 }, { id: 'mic', name: 'Mic', icon: '🎤', price: 60 }] }] };
export function CompositeSim() {
  const fx = useFx();
  const [gone, setGone] = useState([]);
  const [shown, setShown] = useState({});
  const [hot, setHot] = useState(null);
  const price = (n) => (gone.includes(n.id) ? 0 : n.kids ? n.kids.reduce((s, k) => s + price(k), 0) * (1 - n.off) : n.price);
  const ask = (root) => fx.run(async () => {
    setShown({});
    const visit = async (n) => {
      if (gone.includes(n.id)) return;
      setHot(n.id);
      await fx.wait(380);
      for (const k of n.kids ?? []) await visit(k);
      setHot(n.id);
      setShown((s) => ({ ...s, [n.id]: price(n) }));
      await fx.wait(320);
    };
    await visit(root);
    setHot(null);
    fx.say(`${root.name}.price() = ${usd(price(root))}`, 'ok');
  });
  const toggle = (id) => { fx.reset(); setHot(null); setShown({}); setGone((g) => (g.includes(id) ? g.filter((x) => x !== id) : [...g, id])); };
  const row = (n) => (
    <li key={n.id}>
      <div className={`px-treerow ${hot === n.id ? 'hot' : ''} ${gone.includes(n.id) ? 'gone' : ''}`}>
        <span>{n.icon}</span><b>{n.name}</b><small>{n.kids ? `bundle −${n.off * 100}%` : `$${n.price}`}</small>
        {shown[n.id] != null && <Pop k={shown[n.id]} className="px-price">{usd(shown[n.id])}</Pop>}
        <button onClick={() => ask(n)} disabled={fx.busy || gone.includes(n.id)}>price()</button>
        <button onClick={() => toggle(n.id)} aria-label={gone.includes(n.id) ? `Put ${n.name} back` : `Remove ${n.name}`}>{gone.includes(n.id) ? '＋' : '✕'}</button>
      </div>
      {n.kids && <ul>{n.kids.map(row)}</ul>}
    </li>
  );
  return (
    <Demo
      stage={<ul className="px-tree">{row(CART)}</ul>}
      controls={<>
        <Btn tone="primary" disabled={fx.busy || gone.includes('setup')} onClick={() => ask(CART)}>What does it all cost?</Btn>
        <Log items={fx.log} max={5} />
      </>}
      stats={<>
        <Stat label="Total" value={shown.setup != null ? usd(shown.setup) : '?'} tone={shown.setup != null ? 'ok' : ''} />
        <Stat label="Code needed to ask" value="item.price()" sub="same for a mouse or a whole bundle" />
      </>}
      note="Press price() on a single product, then on a bundle. The question is the same, and the bundle asks its own children."
    />
  );
}

/* ---------- Decorator: layers around a network call ---------- */
const WRAPS = { cache: ['💾', 'Cache', '#4cc9f0'], retry: ['🔁', 'Retry', '#f5c542'], log: ['📝', 'Log', '#b57bff'] };
export function DecoratorSim() {
  const fx = useFx();
  const [layers, setLayers] = useState(['cache', 'retry', 'log']); // outermost first
  const [flaky, setFlaky] = useState(true);
  const [cache, setCache] = useState(false);
  const [lit, setLit] = useState(null);
  const [calls, setCalls] = useState(0);
  const [tone, setTone] = useState('');
  const change = (l) => { fx.reset(); setLayers(l); setCache(false); setLit(null); setTone(''); };
  const call = () => fx.run(async () => {
    setTone('');
    let fails = flaky ? 1 : 0; // the first real network call fails
    const step = async (id) => { setLit(id); await fx.wait(420); };
    const enter = async (i) => {
      if (i === layers.length) {
        await step('core');
        setCalls((c) => c + 1);
        if (fails > 0) { fails -= 1; fx.say('📡 fetchUser: network error', 'bad'); return false; }
        fx.say('📡 fetchUser: got Ada', 'ok');
        return true;
      }
      const l = layers[i];
      await step(l);
      if (l === 'cache') {
        if (cache) { fx.say('💾 Cache: hit! Nothing below is called.', 'ok'); return true; }
        fx.say('💾 Cache: miss, asking the next layer');
        const ok = await enter(i + 1);
        if (ok) setCache(true);
        return ok;
      }
      if (l === 'retry') {
        for (let t = 1; t <= 3; t++) { if (await enter(i + 1)) return true; await step(l); fx.say(`🔁 Retry: attempt ${t} failed${t < 3 ? ', trying again' : ', giving up'}`, 'warn'); }
        return false;
      }
      fx.say('📝 Log: call started');
      const ok = await enter(i + 1);
      fx.say(`📝 Log: call ${ok ? 'finished' : 'failed'}`, ok ? '' : 'warn');
      return ok;
    };
    const ok = await enter(0);
    setLit(null);
    setTone(ok ? 'ok' : 'bad');
    fx.say(ok ? '✅ The caller gets a user' : '❌ The caller gets an error', ok ? 'ok' : 'bad');
  });
  const rings = layers.reduceRight((inner, id) => (
    <motion.div key={id} layout className={`px-ring ${lit === id ? 'lit' : ''}`} style={{ '--rc': WRAPS[id][2] }}>
      <small>{WRAPS[id][0]} {WRAPS[id][1]}{id === 'cache' && cache ? ' · has Ada' : ''}</small>{inner}
    </motion.div>
  ), <div className={`px-core ${lit === 'core' ? 'lit' : ''}`}>📡<b>fetchUser</b><small>never edited</small></div>);
  return (
    <Demo
      stage={<>
        <div className={`px-onion ${tone}`}>{rings}</div>
        <Line>getUser = {layers.map((l) => `with${WRAPS[l][1]}(`).join('')}fetchUser{')'.repeat(layers.length)}</Line>
      </>}
      controls={<>
        <div className="px-layers">
          <small>Layers, outermost first</small>
          {Object.keys(WRAPS).map((id) => {
            const i = layers.indexOf(id);
            return (
              <div key={id} style={{ order: i < 0 ? 9 : i }}>
                <Check label={`${WRAPS[id][0]} ${WRAPS[id][1]}`} checked={i >= 0} onChange={(v) => change(v ? [...layers, id] : layers.filter((x) => x !== id))} />
                {i > 0 && <Btn small title={`Move ${WRAPS[id][1]} outwards`} onClick={() => { const l = [...layers]; [l[i - 1], l[i]] = [l[i], l[i - 1]]; change(l); }}>↑</Btn>}
              </div>
            );
          })}
        </div>
        <Check label="Shaky network" checked={flaky} onChange={setFlaky} hint="The first try of each call fails." />
        <Btn tone="primary" disabled={fx.busy} onClick={call}>getUser(7)</Btn>
      </>}
      stats={<>
        <Stat label="Real network calls" value={calls} />
        <Stat label="Last result" value={tone === 'ok' ? 'user ✓' : tone ? 'error ✕' : '…'} tone={tone} />
      </>}
      extra={<Log items={fx.log} max={7} />}
    />
  );
}

/* ---------- Facade: movie night at home ---------- */
const GEAR = [['lights', '💡', 'Dim lights'], ['blinds', '🪟', 'Close blinds'], ['tv', '📺', 'TV on'], ['sound', '🔊', 'Speakers on'], ['app', '🍿', 'Start film']];
export function FacadeSim() {
  const fx = useFx();
  const [on, setOn] = useState(false);
  const [done, setDone] = useState([]);
  const [taps, setTaps] = useState(0);
  const reset = () => { fx.reset(); setDone([]); setTaps(0); };
  const tap = (id) => {
    setTaps((t) => t + 1);
    if (id === 'app' && !done.includes('tv')) { fx.say('The film started, but the TV is off. Wrong order!', 'bad'); return; }
    if (id === 'sound' && !done.includes('tv')) { fx.say('The speakers find no TV to connect to. Wrong order!', 'bad'); return; }
    if (!done.includes(id)) { setDone([...done, id]); fx.say(`${GEAR.find((g) => g[0] === id)[2]}: done`, 'ok'); }
  };
  const night = () => fx.run(async () => {
    setDone([]);
    setTaps((t) => t + 1);
    await fx.fly('you', 'facade', { label: 'watchMovie()' });
    for (const [id, icon, l] of GEAR) { await fx.fly('facade', id, { icon, tone: 'ok', dur: 380 }); setDone((d) => [...d, id]); fx.say(`${l}: done`, 'ok'); }
  });
  const all = done.length === GEAR.length;
  const nodes = {
    you: { x: 12, y: 50, icon: '🛋️', label: 'You', sub: all ? 'enjoying it' : 'want a film', s: all ? 'ok' : '', fixed: true },
    ...(on ? { facade: { x: 42, y: 50, icon: '🚪', label: 'Movie night', sub: 'one button', s: 'hot' } } : {}),
    ...Object.fromEntries(GEAR.map(([id, icon, label], i) => [id, { x: on ? 83 : 70, y: 11 + i * 19.5, icon, label, s: done.includes(id) ? 'ok' : '', fixed: on }])),
  };
  return (
    <Demo
      stage={<>
        <PatternSwitch on={on} onChange={(v) => { reset(); setOn(v); }} name="Facade" off="Do it yourself" />
        <div className={`px-cinema ${done.includes('lights') ? 'dark' : ''}`}>
          <Board h={390} nodes={nodes} flights={fx.flights} disabled={fx.busy} onNode={(id) => (on ? id === 'facade' && night() : tap(id))}
            links={GEAR.map(([id]) => [on ? 'facade' : 'you', id, done.includes(id) ? 'ok' : '']).concat(on ? [['you', 'facade', 'ok']] : [])} />
        </div>
      </>}
      controls={<>
        {on ? <Btn tone="primary" disabled={fx.busy} onClick={night}>🍿 watchMovie()</Btn> : <p className="px-hint">Tap each device yourself. There is a right order, and nobody told you what it is.</p>}
        <Btn small onClick={reset}>↺ Reset</Btn>
        <Log items={fx.log} max={5} />
      </>}
      stats={<>
        <Stat label="Your taps" value={taps} tone={taps > 5 ? 'warn' : ''} />
        <Stat label="Ready" value={`${done.length} / ${GEAR.length}`} tone={all ? 'ok' : ''} />
        <Stat label="Things you must know" value={on ? 1 : GEAR.length} tone={on ? 'ok' : 'warn'} />
      </>}
    />
  );
}

/* ---------- Flyweight: a forest and its memory ---------- */
const KINDS = ['🌲', '🌳', '🌴', '🌵', '🍁'];
export function FlyweightSim() {
  const [exp, setExp] = useState(3);
  const [kinds, setKinds] = useState(3);
  const [on, setOn] = useState(false);
  const n = Math.round(10 ** exp);
  const trees = useMemo(() => Array.from({ length: 260 }, (_, i) => ({ x: (i * 61.8 + (i % 7) * 3) % 98, y: 12 + ((i * 37.7) % 82), s: 13 + ((i * 7) % 14) })), []);
  const mb = on ? kinds * 2 + (n * 32) / 1e6 : n * 2 + (n * 32) / 1e6;
  const fmt = (v) => (v >= 1e6 ? `${(v / 1e6).toFixed(1)} TB` : v >= 1000 ? `${(v / 1000).toFixed(1)} GB` : `${v < 10 ? v.toFixed(2) : v.toFixed(0)} MB`);
  const crash = mb > 16000;
  const seen = Math.min(trees.length, Math.max(4, Math.round(exp * 43)));
  return (
    <Demo
      stage={<>
        <PatternSwitch on={on} onChange={setOn} name="Flyweight" off="Every tree has its own mesh" />
        <div className={`px-forest ${crash ? 'crash' : ''}`} role="img" aria-label={`${fmtN(n)} trees using ${fmt(mb)}`}>
          {trees.slice(0, seen).map((t, i) => <span key={i} style={{ left: `${t.x}%`, top: `${t.y}%`, fontSize: t.s, zIndex: Math.round(t.y) }}>{KINDS[i % kinds]}</span>)}
          {crash && <Pop k="crash" className="px-crash">💥 Out of memory<small>This machine has 16 GB</small></Pop>}
        </div>
        <div className="px-shared"><small>{on ? 'Stored once and shared:' : 'Stored in every single tree:'}</small>{KINDS.slice(0, kinds).map((k) => <span key={k}>{k} 2 MB{on ? '' : ` × ${fmtN(n / kinds)}`}</span>)}</div>
        <Meter label="Memory used" right={`${fmt(mb)} of 16 GB`} value={Math.max(mb, 40)} max={16000} />
      </>}
      controls={<>
        <Slider label="Trees in the forest" value={exp} min={1} max={6} step={0.25} onChange={setExp} fmt={() => fmtN(n)} />
        <Slider label="Kinds of tree" value={kinds} min={1} max={5} onChange={setKinds} />
        <p className="px-hint">The picture shows a sample. The memory figure counts every tree.</p>
      </>}
      stats={<>
        <Stat label="Mesh copies" value={on ? kinds : fmtN(n)} tone={on ? 'ok' : n > 5000 ? 'bad' : ''} />
        <Stat label="Unique data per tree" value="32 bytes" sub="x, y, size, pointer" />
        <Stat label="Memory" value={fmt(mb)} tone={crash ? 'bad' : mb > 8000 ? 'warn' : 'ok'} />
      </>}
    />
  );
}

/* ---------- Proxy: a guarded, lazy, cached report ---------- */
export function ProxySim() {
  const fx = useFx();
  const [user, setUser] = useState('visitor');
  const [on, setOn] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [n, setN] = useState({ loads: 0, blocked: 0, ms: null });
  const reset = (f) => (v) => { fx.reset(); setLoaded(false); setN({ loads: 0, blocked: 0, ms: null }); f?.(v); };
  const read = () => fx.run(async () => {
    const hop = on ? 'proxy' : 'real';
    await fx.fly('u', hop, { label: 'read()' });
    if (on && user === 'visitor') {
      setN((x) => ({ ...x, blocked: x.blocked + 1, ms: 1 }));
      fx.say('🕵️ Proxy: not allowed. The report was never touched.', 'warn');
      await fx.fly('proxy', 'u', { icon: '⛔', label: '403', tone: 'bad' });
      return;
    }
    if (on && loaded) {
      setN((x) => ({ ...x, ms: 1 }));
      fx.say('🕵️ Proxy: already loaded, here you go.', 'ok');
      await fx.fly('proxy', 'u', { icon: '📊', label: 'instant', tone: 'ok', dur: 300 });
      return;
    }
    if (on) await fx.fly('proxy', 'real', { label: 'load it', tone: 'warn' });
    await fx.wait(900);
    setN((x) => ({ ...x, loads: x.loads + 1, ms: 900 }));
    if (on) { setLoaded(true); await fx.fly('real', 'proxy', { icon: '📊', label: '50 MB', tone: 'warn' }); }
    await fx.fly(hop, 'u', { icon: '📊', label: 'report', tone: user === 'visitor' ? 'bad' : 'ok' });
    fx.say(user === 'visitor' ? '😱 A visitor just read the secret report.' : 'The report was loaded from disk (900 ms).', user === 'visitor' ? 'bad' : 'ok');
  });
  return (
    <Demo
      stage={<>
        <PatternSwitch on={on} onChange={reset(setOn)} name="Proxy" />
        <Board h={230} flights={fx.flights} links={on ? [['u', 'proxy'], ['proxy', 'real']] : [['u', 'real', user === 'visitor' ? 'bad' : '']]} nodes={{
          u: { x: 14, y: 50, icon: user === 'manager' ? '👩‍💼' : '🕶️', label: user === 'manager' ? 'Manager' : 'Visitor' },
          ...(on ? { proxy: { x: 50, y: 50, icon: '🕵️', label: 'Proxy', sub: loaded ? 'keeps a copy' : 'same read()', s: loaded ? 'ok' : 'hot' } } : {}),
          real: { x: 86, y: 50, icon: '📊', label: 'Real report', sub: on ? (loaded ? 'loaded once' : 'not loaded') : '50 MB', s: on && !loaded ? 'dim' : '' },
        }} />
        <Line>report.read()  {on ? '// the caller cannot tell it is a proxy' : '// straight to the real thing'}</Line>
      </>}
      controls={<>
        <Seg label="Who is asking?" value={user} onChange={(v) => { fx.reset(); setUser(v); }} options={[{ v: 'visitor', l: '🕶️ Visitor' }, { v: 'manager', l: '👩‍💼 Manager' }]} />
        <Btn tone="primary" disabled={fx.busy} onClick={read}>report.read()</Btn>
        <Btn small onClick={() => reset()()}>↺ Reset</Btn>
        <Log items={fx.log} max={4} />
      </>}
      stats={<>
        <Stat label="Heavy loads" value={n.loads} tone={n.loads > 1 ? 'warn' : ''} />
        <Stat label="Intruders stopped" value={n.blocked} tone={n.blocked ? 'ok' : ''} />
        <Stat label="Last answer took" value={n.ms == null ? '…' : `${n.ms} ms`} tone={n.ms > 100 ? 'warn' : n.ms ? 'ok' : ''} />
      </>}
      note="Read as a visitor, then twice as a manager. Then switch the proxy off and try the same."
    />
  );
}
