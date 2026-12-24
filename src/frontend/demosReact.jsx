import { createContext, memo, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Demo, Slider, Seg, Check, Btn, Stat, Log } from '../playbook/ui.jsx';

/* Counts how often the component calling it has rendered. */
const useRenders = () => { const r = useRef(0); r.current += 1; return r.current; };
const Count = ({ name, n, note }) => <div className="fe-comp"><b>{name}</b><span key={n} className="fe-flash">rendered {n}×</span>{note && <small>{note}</small>}</div>;

/* 09 · Keys: uncontrolled inputs keep real DOM state */
const START = [{ id: 1, t: 'Milk' }, { id: 2, t: 'Bread' }, { id: 3, t: 'Eggs' }];
const MORE = ['Tea', 'Rice', 'Salt', 'Oil', 'Jam'];
export function KeysDemo() {
  const [mode, setMode] = useState('index');
  const [items, setItems] = useState(START);
  const [round, setRound] = useState(0);
  const next = useRef(4);
  const reset = () => { setItems(START); setRound((r) => r + 1); };
  const add = () => { const id = next.current++; setItems((x) => [{ id, t: MORE[id % MORE.length] }, ...x]); };
  return (
    <Demo
      stage={<ul className="fe-rows" key={`${mode}${round}`}>{items.map((x, i) => (
        <li key={mode === 'index' ? i : x.id}><b>{x.t}</b><input className="pb-input" aria-label={`Note for ${x.t}`} placeholder={`note for ${x.t}`} /></li>
      ))}</ul>}
      controls={<>
        <Seg label="Key" value={mode} onChange={(v) => { setMode(v); reset(); }} options={[{ v: 'index', l: 'index' }, { v: 'id', l: 'item.id' }]} />
        <Btn tone="primary" onClick={add} disabled={items.length > 7}>Add item on top</Btn>
        <Btn onClick={() => setItems((x) => x.slice(1))} disabled={!items.length}>Remove first item</Btn>
        <Btn onClick={reset}>Reset</Btn>
      </>}
      note={mode === 'index' ? 'With index keys, React changes the labels but leaves each input in its old position.' : 'With id keys, React moves the whole row, including what you typed.'}
    />
  );
}

/* 10 · Batching and snapshots: real useState */
export function StateDemo() {
  const [count, setCount] = useState(0);
  const [upd, setUpd] = useState(false);
  const renders = useRenders();
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const plain3 = () => { setCount(count + 1); setCount(count + 1); setCount(count + 1); };
  const upd3 = () => { setCount((c) => c + 1); setCount((c) => c + 1); setCount((c) => c + 1); };
  const later = () => timers.current.push(setTimeout(() => (upd ? setCount((c) => c + 1) : setCount(count + 1)), 1000));
  return (
    <Demo
      stage={<>
        <div className="fe-big">{count}</div>
        <div className="pb-row"><Btn onClick={plain3}>3 × setCount(count + 1)</Btn><Btn tone="primary" onClick={upd3}>3 × setCount(c =&gt; c + 1)</Btn></div>
        <div className="pb-row"><Btn onClick={later}>+1 after 1 s</Btn><Btn small onClick={() => setCount(0)}>Set to 0</Btn></div>
      </>}
      controls={<Check label="Delayed button uses the updater" checked={upd} onChange={setUpd} hint="Click the delayed button 3 times quickly, with this off and then on." />}
      stats={<><Stat label="count" value={count} /><Stat label="Renders of this demo" value={renders} sub="three set calls = one render" /></>}
      note="With the plain version, each delayed click remembers the count from the render in which you clicked."
    />
  );
}

/* 11 · Race: a real effect with fake latency */
export function EffectDemo() {
  const [clean, setClean] = useState(false);
  const [query, setQuery] = useState('');
  const [shown, setShown] = useState('');
  const [log, setLog] = useState([]);
  const n = useRef(0); const typing = useRef(); const pending = useRef([]);
  const add = (text, tone) => setLog((l) => [{ id: n.current++, text, tone }, ...l]);
  useEffect(() => {
    if (!query) return undefined;
    let old = false;
    const ms = query === 'r' ? 1800 : 500;
    add(`→ request “${query}” (${ms} ms)`);
    const id = setTimeout(() => {
      if (old && clean) { add(`✓ “${query}” arrived late and was ignored`, 'ok'); return; }
      setShown(query); add(`← showing results for “${query}”`, old ? 'bad' : '');
    }, ms);
    pending.current.push(id);
    return () => { old = true; };
  }, [query]); // eslint-disable-line react-hooks/exhaustive-deps
  const stop = () => { clearTimeout(typing.current); pending.current.forEach(clearTimeout); pending.current = []; setQuery(''); setShown(''); setLog([]); };
  useEffect(() => () => { clearTimeout(typing.current); pending.current.forEach(clearTimeout); }, []);
  const run = () => { stop(); setTimeout(() => setQuery('r'), 0); typing.current = setTimeout(() => setQuery('react'), 400); };
  const wrong = shown && query && shown !== query;
  return (
    <Demo
      stage={<>
        <div className="fe-console"><small>Search box</small><code>{query || '…'}</code></div>
        <div className={`fe-console ${wrong ? 'bad' : shown ? 'ok' : ''}`} aria-live="polite"><small>Results on screen</small><code>{shown ? `results for “${shown}”` : '…'}</code></div>
        <Log items={log} />
      </>}
      controls={<>
        <Check label="Ignore old responses in cleanup" checked={clean} onChange={(v) => { stop(); setClean(v); }} />
        <Btn tone="primary" onClick={run}>Type “r”, then “react”</Btn>
      </>}
      note={wrong && !clean ? 'Wrong results. The slow answer for “r” came last and replaced the newer one.' : 'The request for “r” is slower than the one for “react”, so it arrives last.'}
    />
  );
}

/* 12 · memo: real components, real counters */
function ChildBody({ fn }) { const n = useRenders(); return <button className="fe-plain" onClick={fn}><Count name="<Child onSelect />" n={n} /></button>; }
const PlainChild = (p) => ChildBody(p);
const MemoChild = memo(ChildBody);
function MemoParent({ useM, useC }) {
  const [, tick] = useState(0);
  const n = useRenders();
  const stable = useCallback(() => {}, []);
  const Child = useM ? MemoChild : PlainChild;
  return (
    <div className="fe-tree">
      <Count name="<Parent />" n={n} />
      <Child fn={useC ? stable : () => {}} />
      <Btn tone="primary" onClick={() => tick((t) => t + 1)}>Render parent</Btn>
    </div>
  );
}
export function MemoDemo() {
  const [m, setM] = useState(false); const [c, setC] = useState(false);
  return (
    <Demo
      stage={<MemoParent key={`${m}${c}`} useM={m} useC={c} />}
      controls={<><Check label="Child wrapped in memo" checked={m} onChange={setM} /><Check label="onSelect wrapped in useCallback" checked={c} onChange={setC} /></>}
      note={m && c ? 'Props are the same by reference, so the child is skipped.' : m ? 'memo is on, but onSelect is a new function each time, so the check always fails.' : c ? 'The function is stable, but nothing checks it. The child renders with its parent anyway.' : 'By default, a child renders whenever its parent does.'}
    />
  );
}

/* 13 · Context: real providers */
const One = createContext(null); const UserC = createContext(''); const CartC = createContext(0);
const HeaderOne = memo(() => { const { user } = useContext(One); return <Count name="<Header />" n={useRenders()} note={`reads user: ${user}`} />; });
const CartOne = memo(() => { const { cart } = useContext(One); return <Count name="<Cart />" n={useRenders()} note={`reads cart: ${cart}`} />; });
const HeaderSplit = memo(() => { const user = useContext(UserC); return <Count name="<Header />" n={useRenders()} note={`reads user: ${user}`} />; });
const CartSplit = memo(() => { const cart = useContext(CartC); return <Count name="<Cart />" n={useRenders()} note={`reads cart: ${cart}`} />; });
const Footer = memo(() => <Count name="<Footer />" n={useRenders()} note="reads no context" />);
function Shop({ split }) {
  const [cart, setCart] = useState(0);
  const user = 'Asha';
  const value = useMemo(() => ({ user, cart }), [cart]);
  const btn = <Btn tone="primary" onClick={() => setCart((c) => c + 1)}>Add to cart</Btn>;
  return split
    ? <UserC.Provider value={user}><CartC.Provider value={cart}><div className="fe-tree three"><HeaderSplit /><CartSplit /><Footer />{btn}</div></CartC.Provider></UserC.Provider>
    : <One.Provider value={value}><div className="fe-tree three"><HeaderOne /><CartOne /><Footer />{btn}</div></One.Provider>;
}
export function ContextDemo() {
  const [split, setSplit] = useState(false);
  return (
    <Demo
      stage={<Shop key={String(split)} split={split} />}
      controls={<Seg label="Context" value={split} onChange={setSplit} options={[{ v: false, l: 'One big' }, { v: true, l: 'Split' }]} />}
      note={split ? 'Header reads only the user context, so cart changes do not reach it.' : 'Header needs only the user, but it renders on each cart change because the shared value changed.'}
    />
  );
}

/* 14 · Hook slots */
export function HooksDemo() {
  const [top, setTop] = useState(false);
  const [renders, setRenders] = useState([true]);
  const names = (loggedIn) => (loggedIn || top ? ["useState('') → draft", "useState('dark') → theme", 'useState(0) → count'] : ["useState('dark') → theme", 'useState(0) → count']);
  const slots = ["''", "'dark'", '0'];
  const logged = renders[renders.length - 1];
  const calls = names(logged);
  const broken = !logged && !top;
  return (
    <Demo
      stage={<>
        <pre className="fe-pre">{top ? "const [draft] = useState('');\nconst [theme] = useState('dark');\nconst [count] = useState(0);\nif (loggedIn) { /* use draft here */ }" : "if (loggedIn) {\n  const [draft] = useState('');   // ✘\n}\nconst [theme] = useState('dark');\nconst [count] = useState(0);"}</pre>
        <table className="fe-table"><thead><tr><th>Slot</th><th>React stored</th><th>This render asks for</th></tr></thead>
          <tbody>{slots.map((s, i) => { const want = calls[i]; const good = want && want.includes(`(${s})`); return <tr key={s} className={good ? '' : 'bad'}><td>{i + 1}</td><td><code>{s}</code></td><td><code>{want || 'nothing!'}</code></td></tr>; })}</tbody></table>
      </>}
      controls={<>
        <Check label="Move the hook to the top level" checked={top} onChange={(v) => { setTop(v); setRenders([true]); }} />
        <Btn tone="primary" onClick={() => setRenders((r) => [...r, !r[r.length - 1]])}>{logged ? 'Log out and render' : 'Log in and render'}</Btn>
      </>}
      note={broken ? 'theme would read the slot that belongs to draft. React stops with an error instead of mixing them up.' : 'Every call lines up with its slot.'}
    />
  );
}

/* 15 · Virtual list: real DOM, real timing */
const ROWS = 4000; const RH = 32; const H = 256;
function BigList({ virtual, onCount }) {
  const [top, setTop] = useState(0);
  const box = useRef(null);
  const from = virtual ? Math.max(0, Math.floor(top / RH) - 3) : 0;
  const to = virtual ? Math.min(ROWS, Math.ceil((top + H) / RH) + 3) : ROWS;
  useLayoutEffect(() => { onCount(box.current.querySelectorAll('*').length); }, [from, to, onCount]);
  const rows = [];
  for (let i = from; i < to; i += 1) rows.push(<div key={i} className="fe-vrow" style={{ top: i * RH, height: RH }}><b>#{i + 1}</b><span>Customer {i + 1}</span><em>₹{((i * 137) % 9000) + 100}</em></div>);
  return <div className="fe-vbox" ref={box} tabIndex={0} role="region" aria-label="Customer list" style={{ height: H }} onScroll={virtual ? (e) => setTop(e.currentTarget.scrollTop) : undefined}><div style={{ height: ROWS * RH, position: 'relative' }}>{rows}</div></div>;
}
export function VirtualDemo() {
  const [mode, setMode] = useState('');
  const [els, setEls] = useState(0); const [ms, setMs] = useState({});
  const t0 = useRef(0);
  const show = (m) => { t0.current = performance.now(); setMode(m); };
  useLayoutEffect(() => {
    if (!mode) return;
    void document.body.offsetHeight; // include layout in the measurement
    const d = performance.now() - t0.current;
    setMs((x) => ({ ...x, [mode]: d }));
  }, [mode]);
  const f = (v) => (v == null ? '—' : `${v < 10 ? v.toFixed(1) : Math.round(v)} ms`);
  return (
    <Demo
      stage={mode ? <BigList key={mode} virtual={mode === 'virtual'} onCount={setEls} /> : <p className="fe-empty">Choose how to render {ROWS.toLocaleString('en-US')} rows.</p>}
      controls={<><Btn onClick={() => show('all')} disabled={mode === 'all'}>Render all rows</Btn><Btn tone="primary" onClick={() => show('virtual')} disabled={mode === 'virtual'}>Render visible rows</Btn></>}
      stats={<><Stat label="Elements in the list" value={els.toLocaleString('en-US')} tone={els > 1000 ? 'bad' : els ? 'ok' : ''} /><Stat label="All rows" value={f(ms.all)} tone="warn" sub="measured on your device" /><Stat label="Visible rows only" value={f(ms.virtual)} tone="ok" sub="measured on your device" /></>}
      note="The scrollbar looks the same because an empty box keeps the full height."
    />
  );
}

/* 16 · CSR vs SSR vs SSG vs streaming (simple model) */
export function ssrModel(net) {
  const js = net * 4; const db = 300;
  return [
    { n: 'CSR', shell: null, seen: net + js + net + db, works: net + js + net + db },
    { n: 'SSR', shell: null, seen: net + db, works: net + db + js },
    { n: 'SSG', shell: null, seen: net, works: net + js },
    { n: 'Streaming + Server Components', shell: net, seen: net + db, works: Math.max(net + db, net + js * 0.4) },
  ];
}
export function SsrDemo() {
  const [net, setNet] = useState(150);
  const rows = ssrModel(net); const max = Math.max(...rows.map((r) => r.works));
  const s = (v) => `${(v / 1000).toFixed(1)} s`;
  return (
    <Demo
      stage={<div className="fe-ssr">{rows.map((r) => (
        <div key={r.n}><b>{r.n}</b>
          <div className="track"><i className="blank" style={{ width: `${((r.shell ?? r.seen) / max) * 100}%` }} />{r.shell != null && <i className="shell" style={{ width: `${((r.seen - r.shell) / max) * 100}%` }} />}<i className="seen" style={{ width: `${((r.works - r.seen) / max) * 100}%` }} /></div>
          <small>content at <b>{s(r.seen)}</b> · interactive at <b>{s(r.works)}</b></small></div>
      ))}<p className="pb-legend"><span><i className="blank" />blank</span><span><i className="shell" />layout and placeholders</span><span><i className="seen" />visible, not interactive</span></p></div>}
      controls={<Slider label="Network delay" value={net} min={30} max={600} step={10} onChange={setNet} fmt={(v) => `${v} ms`} hint="30 = office wifi, 600 = weak mobile signal" />}
      note="A simplified model: 300 ms of data work, and JavaScript that takes four network delays to load and run. Measure your own pages for real numbers."
    />
  );
}
