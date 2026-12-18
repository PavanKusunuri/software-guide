import { createContext, memo, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Demo, Seg, Check, Btn, Stat } from '../playbook/ui.jsx';
import './rd.css';

/* All demos use REAL React components. The "renders" badge on each box counts how many times React
   actually called that component, so what you see is what React really does. */

function useRenderCount() {
  const r = useRef(0);
  r.current += 1;
  return r.current;
}

function Box({ title, n, hint, tone = '', children }) {
  return (
    <div className={`rd-box ${tone}`}>
      <div className="rd-box-head"><b>{title}</b><span className="rd-badge" key={n}>renders {n}</span></div>
      {hint && <small>{hint}</small>}
      {children}
    </div>
  );
}

/* small external log that re-renders only its own view */
function makeLog() {
  let items = []; const subs = new Set();
  return {
    push(t) { items = [...items, t].slice(-12); subs.forEach((f) => f()); },
    clear() { items = []; subs.forEach((f) => f()); },
    subscribe(f) { subs.add(f); return () => subs.delete(f); },
    get: () => items,
  };
}
function LogView({ log, empty = 'Nothing yet' }) {
  const items = useSyncExternalStore(log.subscribe, log.get, log.get);
  return (
    <ol className="rd-log" aria-live="polite">
      {items.length === 0 && <li className="mute">{empty}</li>}
      {items.map((t, i) => <li key={i} className={t.startsWith('cleanup') ? 'clean' : t.startsWith('effect') ? 'eff' : ''}>{t}</li>)}
    </ol>
  );
}

/* ───────────────────────── 1 · useState ───────────────────────── */
export function UseStateDemo() {
  const [count, setCount] = useState(0);
  const [seen, setSeen] = useState(null);
  const n = useRenderCount();
  const wrong = () => { setCount(count + 1); setCount(count + 1); setCount(count + 1); setSeen(`count inside the handler: ${count} (the old snapshot)`); };
  const right = () => { setCount((c) => c + 1); setCount((c) => c + 1); setCount((c) => c + 1); setSeen(`count inside the handler: ${count} (still the old snapshot)`); };
  return (
    <Demo
      stage={<>
        <div className="rd-big" aria-live="polite">{count}</div>
        <div className="rd-actions">
          <Btn onClick={wrong}>Add 3 (wrong): setCount(count + 1) ×3</Btn>
          <Btn tone="primary" onClick={right}>Add 3 (updater): setCount(c =&gt; c + 1) ×3</Btn>
          <Btn onClick={() => { setCount(0); setSeen(null); }}>Reset</Btn>
        </div>
        <p className="rd-note">{seen || 'Press a button. Each one calls the setter three times.'}</p>
      </>}
      stats={<><Stat label="count" value={count} /><Stat label="Component renders" value={n} sub="one click = one render (batching)" /></>}
    />
  );
}

/* ───────────────────────── 2 · keys ───────────────────────── */
const SEED = ['Apples', 'Bananas', 'Cherries'];
function KeyRow({ name, onMount }) {
  useState(() => { onMount(); return 0; });
  return <label className="rd-keyrow"><b>{name}</b><input placeholder={`type a note for ${name}`} /></label>;
}
export function KeysDemo() {
  const [mode, setMode] = useState('index');
  const [items, setItems] = useState(() => SEED.map((name, i) => ({ id: i + 1, name })));
  const [gen, setGen] = useState(0);
  const mounts = useRef(0);
  const nextId = useRef(4);
  const add = () => { const id = nextId.current; nextId.current += 1; setItems((l) => [{ id, name: `New item ${id - 3}` }, ...l]); };
  const reset = () => { mounts.current = 0; nextId.current = 4; setItems(SEED.map((name, i) => ({ id: i + 1, name }))); setGen((g) => g + 1); };
  const onMount = useCallback(() => { mounts.current += 1; }, []);
  const m = mounts.current;
  return (
    <Demo
      stage={<>
        <div className="rd-list" key={`${gen}-${mode}`}>
          {items.map((it, i) => <KeyRow key={mode === 'index' ? i : it.id} name={it.name} onMount={onMount} />)}
        </div>
        <p className="rd-note">1) Type a note in each row. 2) Press <b>Add item at top</b>. With index keys, your notes stay in place while the items move.</p>
      </>}
      controls={<>
        <Seg label="key =" value={mode} onChange={(v) => { mounts.current = 0; setMode(v); }} options={[{ v: 'index', l: 'index (bad)' }, { v: 'id', l: 'item.id (good)' }]} />
        <div className="rd-actions"><Btn tone="primary" onClick={add}>Add item at top</Btn><Btn onClick={reset}>Reset</Btn></div>
      </>}
      stats={<><Stat label="Rows" value={items.length} /><Stat label="Rows mounted so far" value={m} sub="new DOM nodes + state" /></>}
    />
  );
}

/* ───────────────────────── 3 · useEffect ───────────────────────── */
function EffectBox({ mode, query, tick, log }) {
  const n = useRenderCount();
  const deps = mode === 'query' ? [query] : mode === 'once' ? [] : undefined;
  useEffect(() => {
    log.push(`effect: fetch results for "${query}"`);
    return () => log.push(`cleanup: cancel request for "${query}"`);
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps -- deps shape is set by the demo mode; the component remounts when it changes
  return <Box title="<SearchResults />" n={n} hint={`props: query="${query}", parent renders=${tick}`} />;
}

export function UseEffectDemo() {
  const [mode, setMode] = useState('query');
  const [query, setQuery] = useState('react');
  const [tick, setTick] = useState(0);
  const log = useRef(null);
  if (!log.current) log.current = makeLog();
  const lg = log.current;
  return (
    <Demo
      stage={<>
        <label className="rd-keyrow"><b>query</b><input value={query} onChange={(e) => setQuery(e.target.value)} /></label>
        <EffectBox key={mode} mode={mode} query={query} tick={tick} log={lg} />
        <div className="rd-actions"><Btn onClick={() => setTick((t) => t + 1)}>Re-render the parent</Btn><Btn onClick={() => lg.clear()}>Clear log</Btn></div>
        <LogView log={lg} empty="Type in the box or change the dependency mode" />
      </>}
      controls={<Seg label="dependency array" value={mode} onChange={setMode} options={[{ v: 'query', l: '[query]' }, { v: 'once', l: '[]' }, { v: 'none', l: 'no array' }]} />}
      note={mode === 'query' ? 'Runs after mount and whenever query changes. Cleanup runs first each time.' : mode === 'once' ? 'Runs once. Changing the query does nothing, so the "results" would go stale.' : 'Runs after EVERY render, including ones caused by the button below.'}
    />
  );
}

/* ───────────────────────── 4 · useRef ───────────────────────── */
export function UseRefDemo() {
  const [stateN, setStateN] = useState(0);
  const refN = useRef(0);
  const input = useRef(null);
  const [, force] = useState(0);
  const n = useRenderCount();
  return (
    <Demo
      stage={<>
        <div className="rd-two">
          <div className="rd-box"><div className="rd-box-head"><b>useState value</b></div><div className="rd-big sm">{stateN}</div><small>Changing it re-renders and updates the screen.</small></div>
          <div className="rd-box"><div className="rd-box-head"><b>useRef value</b></div><div className="rd-big sm">{refN.current}</div><small>Changing it does not re-render, so this number can be stale.</small></div>
        </div>
        <div className="rd-actions">
          <Btn tone="primary" onClick={() => setStateN((v) => v + 1)}>Bump state</Btn>
          <Btn onClick={() => { refN.current += 1; }}>Bump ref</Btn>
          <Btn onClick={() => force((v) => v + 1)}>Show ref value (forces a render)</Btn>
        </div>
        <div className="rd-actions"><input ref={input} className="rd-input" placeholder="a DOM ref points at this input" /><Btn onClick={() => input.current?.focus()}>Focus it with the ref</Btn></div>
      </>}
      stats={<><Stat label="Component renders" value={n} /><Stat label="state" value={stateN} /><Stat label="ref.current (real value)" value={refN.current} tone="ok" /></>}
    />
  );
}

/* ───────────────────────── 5 · Context ───────────────────────── */
const BigCtx = createContext(null);
const ThemeCtx = createContext('light');
const CountCtx = createContext(0);

function Consumer({ title, ctx, pick, hint }) {
  const v = pick(useContext(ctx));
  const n = useRenderCount();
  return <Box title={title} n={n} hint={hint}><div className="rd-val">{String(v)}</div></Box>;
}
function ContextTree({ mode }) {
  const big = mode === 'one';
  const id = (x) => x;
  return (
    <div className="rd-grid3">
      <Consumer title="<ThemeBadge />" hint="reads theme" ctx={big ? BigCtx : ThemeCtx} pick={big ? (v) => v.theme : id} />
      <Consumer title="<Footer />" hint="reads theme" ctx={big ? BigCtx : ThemeCtx} pick={big ? (v) => v.theme : id} />
      <Consumer title="<CounterView />" hint="reads count" ctx={big ? BigCtx : CountCtx} pick={big ? (v) => v.count : id} />
    </div>
  );
}
export function ContextDemo() {
  const [mode, setMode] = useState('one');
  const [theme, setTheme] = useState('light');
  const [count, setCount] = useState(0);
  const tree = useMemo(() => <ContextTree mode={mode} />, [mode]);
  const bigValue = useMemo(() => ({ theme, count }), [theme, count]);
  return (
    <Demo
      stage={mode === 'one'
        ? <BigCtx.Provider key="one" value={bigValue}>{tree}</BigCtx.Provider>
        : <ThemeCtx.Provider key="split" value={theme}><CountCtx.Provider value={count}>{tree}</CountCtx.Provider></ThemeCtx.Provider>}
      controls={<>
        <Seg label="How is it provided?" value={mode} onChange={setMode} options={[{ v: 'one', l: 'One big context' }, { v: 'split', l: 'Split contexts' }]} />
        <div className="rd-actions"><Btn tone="primary" onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}>Change theme</Btn><Btn onClick={() => setCount((c) => c + 1)}>Increment counter</Btn></div>
      </>}
      note={mode === 'one' ? 'One context holds { theme, count }. Any change re-renders every consumer, even ones that ignore the changed field.' : 'Two contexts. Only the consumers of the context that changed re-render.'}
    />
  );
}

/* ───────────────────────── 6 · useReducer ───────────────────────── */
function cartReducer(state, a) {
  switch (a.type) {
    case 'added': return state.find((i) => i.id === a.id) ? state.map((i) => (i.id === a.id ? { ...i, qty: i.qty + 1 } : i)) : [...state, { id: a.id, name: a.name, qty: 1 }];
    case 'removed': return state.filter((i) => i.id !== a.id);
    case 'cleared': return [];
    default: return state;
  }
}
const CATALOG = [{ id: 1, name: 'Keyboard' }, { id: 2, name: 'Mouse' }, { id: 3, name: 'Monitor' }];
export function ReducerDemo() {
  const [cart, setCart] = useState([]);
  const [actions, setActions] = useState([]);
  const [rebuilt, setRebuilt] = useState(null);
  const dispatch = (a) => { setCart((s) => cartReducer(s, a)); setActions((l) => [...l, a]); setRebuilt(null); };
  const label = (a) => `dispatch({ type: '${a.type}'${a.name ? `, name: '${a.name}'` : ''}${a.id && !a.name ? `, id: ${a.id}` : ''} })`;
  const replay = () => setRebuilt(actions.reduce(cartReducer, []));
  const total = cart.reduce((s, i) => s + i.qty, 0);
  return (
    <Demo
      stage={<>
        <div className="rd-actions">{CATALOG.map((p) => <Btn key={p.id} onClick={() => dispatch({ type: 'added', id: p.id, name: p.name })}>+ {p.name}</Btn>)}<Btn onClick={() => dispatch({ type: 'cleared' })}>Clear</Btn></div>
        <ul className="rd-cart">{cart.length === 0 && <li className="mute">Cart is empty</li>}{cart.map((i) => <li key={i.id}><span>{i.name} × {i.qty}</span><Btn small onClick={() => dispatch({ type: 'removed', id: i.id })}>Remove</Btn></li>)}</ul>
        <b className="rd-sub">Action log (the only way state changes)</b>
        <ol className="rd-log">{actions.length === 0 && <li className="mute">No actions yet</li>}{actions.slice(-8).map((a, i) => <li key={i} className="eff">{label(a)}</li>)}</ol>
        <div className="rd-actions"><Btn tone="primary" onClick={replay} disabled={!actions.length}>Replay the log from empty</Btn>{rebuilt && <span className="rd-ok">Rebuilt: {rebuilt.map((i) => `${i.name}×${i.qty}`).join(', ') || 'empty'} {JSON.stringify(rebuilt) === JSON.stringify(cart) ? '✓ identical to the cart' : '✗ differs'}</span>}</div>
      </>}
      stats={<><Stat label="Actions dispatched" value={actions.length} /><Stat label="Items in cart" value={total} /></>}
    />
  );
}

/* ───────────────────────── 7 · Redux / Zustand / Context ───────────────────────── */
const INITIAL = { count: 0, name: 'Asha', theme: 'light' };
function makeStore() {
  let state = INITIAL; const subs = new Set();
  return { get: () => state, set(p) { state = { ...state, ...p(state) }; subs.forEach((f) => f()); }, subscribe(f) { subs.add(f); return () => subs.delete(f); } };
}
const StoreCtx = createContext(null);
const AppStateCtx = createContext(INITIAL);
function useSelector(store, sel) { return useSyncExternalStore(store.subscribe, () => sel(store.get()), () => sel(store.get())); }

function SliceView({ title, field, mode }) {
  const store = useContext(StoreCtx);
  const ctxState = useContext(AppStateCtx);
  const sel = (s) => s[field];
  const v = mode === 'store' ? useSelector(store, sel) : sel(ctxState); // eslint-disable-line react-hooks/rules-of-hooks -- mode never changes for a mounted tree (the key changes)
  const n = useRenderCount();
  return <Box title={title} n={n} hint={`reads ${field} only`}><div className="rd-val">{String(v)}</div></Box>;
}
function StoreTree({ mode }) {
  return (
    <div className="rd-grid3">
      <SliceView title="<Counter />" field="count" mode={mode} />
      <SliceView title="<UserName />" field="name" mode={mode} />
      <SliceView title="<ThemeIcon />" field="theme" mode={mode} />
    </div>
  );
}
const advise = (size, freq, server) => {
  if (server) return { pick: 'React Query / SWR for the server data', why: 'Caching, refetching and loading states are already solved there. Keep only real client state in useState/Context/a store.' };
  if (size === 'small' && freq === 'rare') return { pick: 'useState + lift state up, Context for theme or user', why: 'No library needed. Adding Redux here is extra code with no benefit.' };
  if (size === 'small') return { pick: 'Zustand, or colocate the state', why: 'Frequent updates make Context re-render too much. Zustand gives selectors with almost no boilerplate.' };
  if (freq === 'rare') return { pick: 'Context + useReducer', why: 'State is shared widely but changes rarely, so the Context re-render cost does not matter.' };
  return { pick: 'Redux Toolkit (or Zustand with discipline)', why: 'Large, busy, widely shared state wants selectors, devtools, middleware and a strict update flow.' };
};
export function StoreDemo() {
  const [mode, setMode] = useState('context');
  const [gen, setGen] = useState(0);
  const store = useMemo(() => makeStore(), [gen]); // eslint-disable-line react-hooks/exhaustive-deps -- rebuilt on purpose when gen changes
  const [ctxState, setCtxState] = useState(INITIAL);
  const [size, setSize] = useState('large');
  const [freq, setFreq] = useState('often');
  const [server, setServer] = useState(false);
  const tree = useMemo(() => <StoreTree mode={mode} />, [mode, gen]); // eslint-disable-line react-hooks/exhaustive-deps
  const update = (fn) => { if (mode === 'store') store.set(fn); else setCtxState((s) => ({ ...s, ...fn(s) })); };
  const reset = () => { setCtxState(INITIAL); setGen((g) => g + 1); };
  const a = advise(size, freq, server);
  return (
    <Demo
      stage={<>
        <StoreCtx.Provider value={store}><AppStateCtx.Provider value={ctxState}><div key={`${mode}-${gen}`}>{tree}</div></AppStateCtx.Provider></StoreCtx.Provider>
        <div className="rd-actions">
          <Btn tone="primary" onClick={() => update((s) => ({ count: s.count + 1 }))}>+1 to count</Btn>
          <Btn onClick={() => update((s) => ({ name: s.name === 'Asha' ? 'Ravi' : 'Asha' }))}>Change name</Btn>
          <Btn onClick={() => update((s) => ({ theme: s.theme === 'light' ? 'dark' : 'light' }))}>Toggle theme</Btn>
          <Btn onClick={reset}>Reset</Btn>
        </div>
      </>}
      controls={<>
        <Seg label="Where does the state live?" value={mode} onChange={(m) => { setMode(m); reset(); }} options={[{ v: 'context', l: 'Context (one value)' }, { v: 'store', l: 'Store + selectors' }]} />
        <b className="rd-sub">Which one should I use?</b>
        <Seg label="App size" value={size} onChange={setSize} options={[{ v: 'small', l: 'Small' }, { v: 'large', l: 'Large' }]} />
        <Seg label="Updates to shared state" value={freq} onChange={setFreq} options={[{ v: 'rare', l: 'Rare' }, { v: 'often', l: 'Frequent' }]} />
        <Check label="The data comes from an API" checked={server} onChange={setServer} />
      </>}
      note={`Recommendation: ${a.pick}. ${a.why}`}
    />
  );
}

/* ───────────────────────── 8 · useMemo ───────────────────────── */
const PRODUCTS = Array.from({ length: 5000 }, (_, i) => ({ id: i, name: `${['Red', 'Blue', 'Green', 'Black', 'White'][i % 5]} ${['shirt', 'shoe', 'hat', 'bag', 'watch', 'lamp', 'desk'][i % 7]} ${i}` }));
export function UseMemoDemo() {
  const [query, setQuery] = useState('shirt');
  const [tick, setTick] = useState(0);
  const [memo, setMemo] = useState(true);
  const calcs = useRef(0);
  const ms = useRef(0);
  const visible = useMemo(() => {
    const t = performance.now();
    calcs.current += 1;
    const out = PRODUCTS.filter((p) => p.name.toLowerCase().includes(query.toLowerCase()));
    ms.current = performance.now() - t;
    return out;
  // eslint-disable-next-line react-hooks/exhaustive-deps -- with memo off, tick is a dependency so the work repeats on every render
  }, [query, memo ? 0 : tick]);
  const n = useRenderCount();
  return (
    <Demo
      stage={<>
        <label className="rd-keyrow"><b>filter</b><input value={query} onChange={(e) => setQuery(e.target.value)} /></label>
        <div className="rd-actions"><Btn tone="primary" onClick={() => setTick((t) => t + 1)}>Unrelated re-render (parent state: {tick})</Btn></div>
        <p className="rd-note">Showing {visible.length.toLocaleString()} of {PRODUCTS.length.toLocaleString()} products. {visible.slice(0, 3).map((p) => p.name).join(', ')}…</p>
      </>}
      controls={<Check label="Wrap the filter in useMemo" checked={memo} onChange={setMemo} hint="dependencies: [query]" />}
      stats={<><Stat label="Component renders" value={n} /><Stat label="Calculations run" value={calcs.current} tone={memo ? 'ok' : 'bad'} /><Stat label="Last calc" value={`${ms.current.toFixed(1)} ms`} /></>}
    />
  );
}

/* ───────────────────────── 9 · React.memo + useCallback ───────────────────────── */
function PlainRow({ id, onSelect }) {
  const n = useRenderCount();
  return <button className="rd-rowbtn" onClick={() => onSelect(id)}><b>Row {id}</b><span className="rd-badge" key={n}>renders {n}</span></button>;
}
const MemoRow = memo(PlainRow);
export function MemoCallbackDemo() {
  const [useMemoRow, setMemoRow] = useState(false);
  const [useCb, setUseCb] = useState(false);
  const [selected, setSelected] = useState(null);
  const [tick, setTick] = useState(0);
  const stable = useCallback((id) => setSelected(id), []);
  const unstable = (id) => setSelected(id);
  const Row = useMemoRow ? MemoRow : PlainRow;
  return (
    <Demo
      stage={<>
        <div className="rd-actions"><Btn tone="primary" onClick={() => setTick((t) => t + 1)}>Unrelated parent re-render ({tick})</Btn><span className="rd-pill">selected: {selected ?? 'none'}</span></div>
        <div className="rd-rows" key={`${useMemoRow}`}>{[1, 2, 3, 4, 5].map((id) => <Row key={id} id={id} onSelect={useCb ? stable : unstable} />)}</div>
      </>}
      controls={<>
        <Check label="Wrap the row in React.memo" checked={useMemoRow} onChange={setMemoRow} />
        <Check label="Pass the handler through useCallback" checked={useCb} onChange={setUseCb} />
      </>}
      note={!useMemoRow ? 'Without React.memo a child always re-renders with its parent.' : !useCb ? 'memo is on, but the handler is a new function each render, so memo sees a changed prop and re-renders anyway.' : 'memo + a stable handler: rows skip rendering when only unrelated parent state changes.'}
    />
  );
}

/* ───────────────────────── 10 · performance ───────────────────────── */
function PanelInner({ name }) {
  const n = useRenderCount();
  return <Box title={`<${name} />`} n={n} hint="pretend this is expensive" />;
}
const MemoPanel = memo(PanelInner);
const NAMES = ['Chart', 'DataTable', 'Sidebar'];
function SearchBox() {
  const [text, setText] = useState('');
  return <label className="rd-keyrow"><b>search</b><input value={text} onChange={(e) => setText(e.target.value)} placeholder="type here" /></label>;
}
function PageParent({ memoPanels }) {
  const [text, setText] = useState('');
  const P = memoPanels ? MemoPanel : PanelInner;
  return (<>
    <label className="rd-keyrow"><b>search</b><input value={text} onChange={(e) => setText(e.target.value)} placeholder="type here" /></label>
    <div className="rd-grid3">{NAMES.map((nm) => <P key={nm} name={nm} />)}</div>
  </>);
}
function PageColocated() {
  const panels = useMemo(() => <div className="rd-grid3">{NAMES.map((nm) => <PanelInner key={nm} name={nm} />)}</div>, []);
  return (<><SearchBox />{panels}</>);
}
export function PerformanceDemo() {
  const [mode, setMode] = useState('parent');
  const [memoPanels, setMemoPanels] = useState(false);
  return (
    <Demo
      stage={mode === 'parent' ? <PageParent key={`p${memoPanels}`} memoPanels={memoPanels} /> : <PageColocated key="c" />}
      controls={<>
        <Seg label="Where does the typing state live?" value={mode} onChange={setMode} options={[{ v: 'parent', l: 'In the page (parent)' }, { v: 'colocated', l: 'Colocated in SearchBox' }]} />
        {mode === 'parent' && <Check label="Memoise the panels (React.memo)" checked={memoPanels} onChange={setMemoPanels} />}
      </>}
      note={mode === 'parent' ? (memoPanels ? 'memo fixes it, but you had to add code and keep props stable.' : 'Every keystroke changes the parent state, so every panel re-renders.') : 'The state moved into the component that uses it. The panels never re-render and no memoisation was needed.'}
    />
  );
}

export const RD_DEMOS = {
  usestate: UseStateDemo,
  'how-react-renders': KeysDemo,
  useeffect: UseEffectDemo,
  useref: UseRefDemo,
  context: ContextDemo,
  usereducer: ReducerDemo,
  'redux-zustand': StoreDemo,
  usememo: UseMemoDemo,
  usecallback: MemoCallbackDemo,
  'react-performance': PerformanceDemo,
};
