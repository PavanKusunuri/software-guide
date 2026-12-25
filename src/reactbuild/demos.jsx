import { Component, createContext, memo, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { Demo, Seg, Check, Btn, Stat } from '../playbook/ui.jsx';
import { addTags, moveCard, rollbackCard, insertNode, removeNode, visibleRows, h, diff, seatStatus, holdSeat, releaseSeat, expireHolds, buySeat, visibleRange, throttle, applyCursor, prunePresence, impact } from './logic.js';
import { mountTodo } from './vanillaTodo.js';
import '../reactdive/rd.css';
import './rb.css';

/* Every demo is a working answer to its lesson's question. The "servers" are timers, so nothing leaves the browser. */

function useDebounce(value, ms) {
  const [d, setD] = useState(value);
  useEffect(() => { const t = setTimeout(() => setD(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return d;
}

/* timers that are cancelled when the demo goes away */
function useTimers() {
  const ids = useRef(new Set());
  useEffect(() => { const s = ids.current; return () => s.forEach(clearTimeout); }, []);
  return useCallback((fn, ms) => {
    const id = setTimeout(() => { ids.current.delete(id); fn(); }, ms);
    ids.current.add(id);
    return id;
  }, []);
}

function EventLog({ items, empty = 'Nothing yet' }) {
  return (
    <ol className="rd-log" aria-live="polite">
      {items.length === 0 && <li className="mute">{empty}</li>}
      {items.map((t, i) => <li key={i}>{t}</li>)}
    </ol>
  );
}

/* ───────────────────────── 1 · search multi-select ───────────────────────── */
const SKILLS = ['React', 'Redux', 'React Query', 'React Router', 'Remix', 'Relay', 'RxJS', 'Rollup', 'TypeScript', 'Tailwind', 'Testing Library', 'Vite', 'Vitest', 'Vue', 'Webpack', 'Next.js', 'Node.js', 'GraphQL', 'Jest', 'Playwright', 'CSS Modules', 'Sass', 'Storybook', 'Zustand'];
const matches = (q) => SKILLS.filter((s) => s.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 8);
/* short queries are slow on purpose, so an older request can finish after a newer one */
const lag = (q) => Math.max(150, 1600 - q.length * 450);

export function SearchMultiSelectDemo() {
  const [query, setQuery] = useState('');
  const [result, setResult] = useState({ q: '', items: matches('') });
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [picked, setPicked] = useState([]);
  const [guard, setGuard] = useState(true);
  const [log, setLog] = useState([]);
  const guardRef = useRef(guard);
  guardRef.current = guard;
  const latest = useRef('');
  const later = useTimers();
  const pending = useRef(null);

  const request = useCallback((q) => {
    latest.current = q;
    setLoading(true);
    setLog((l) => [...l, `→ search "${q}" (will take ${lag(q)} ms)`].slice(-8));
    later(() => {
      const stale = q !== latest.current;
      if (stale && guardRef.current) { setLog((l) => [...l, `✕ reply for "${q}" ignored: it is stale`].slice(-8)); return; }
      setLog((l) => [...l, `← reply for "${q}"${stale ? ' shown, although it is STALE' : ''}`].slice(-8));
      setResult({ q, items: matches(q) });
      setActive(0);
      setLoading(false);
    }, lag(q));
  }, [later]);

  const type = (value) => {
    setQuery(value); setOpen(true);
    clearTimeout(pending.current);
    pending.current = later(() => request(value), 250);
  };

  const toggle = (s) => setPicked((p) => (p.includes(s) ? p.filter((x) => x !== s) : [...p, s]));
  const items = result.items;
  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (!open) setOpen(true); else setActive((i) => Math.min(i + 1, items.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => Math.max(i - 1, 0)); }
    else if (e.key === 'Enter' && open && items[active]) { e.preventDefault(); toggle(items[active]); }
    else if (e.key === 'Escape') setOpen(false);
    else if (e.key === 'Backspace' && query === '') setPicked((p) => p.slice(0, -1));
  };

  const race = () => {
    clearTimeout(pending.current);
    setQuery('rea'); setOpen(true); setLog([]);
    request('r');
    later(() => request('rea'), 200);
  };

  return (
    <Demo
      stage={<>
        <label className="rb-label" htmlFor="rb-skill">Skills</label>
        <div className="rb-combo">
          <div className="rb-chips">
            {picked.map((s) => <span key={s} className="rb-chip">{s}<button type="button" aria-label={`Remove ${s}`} onClick={() => toggle(s)}>×</button></span>)}
            <input id="rb-skill" role="combobox" aria-expanded={open} aria-controls="rb-list" aria-autocomplete="list"
              aria-activedescendant={open && items[active] ? `rb-opt-${active}` : undefined}
              value={query} placeholder="Type to search…" autoComplete="off"
              onChange={(e) => type(e.target.value)}
              onFocus={() => setOpen(true)} onBlur={() => setOpen(false)} onKeyDown={onKeyDown} />
          </div>
          {open && (
            <ul id="rb-list" role="listbox" aria-multiselectable="true" aria-label="Skills" className="rb-list">
              {items.map((s, i) => (
                <li key={s} id={`rb-opt-${i}`} role="option" aria-selected={picked.includes(s)} className={i === active ? 'on' : ''}
                  onMouseDown={(e) => e.preventDefault()} onMouseEnter={() => setActive(i)} onClick={() => toggle(s)}>
                  <span>{s}</span>{picked.includes(s) && <em>✓</em>}
                </li>
              ))}
              {items.length === 0 && <li className="mute" role="presentation">No results for “{result.q}”</li>}
            </ul>
          )}
        </div>
        <p className="rd-note" aria-live="polite">{loading ? 'Searching…' : result.q ? `Showing results for “${result.q}”` : 'Showing all skills'}</p>
        <div className="rd-actions">
          <Btn tone="primary" onClick={race}>Reproduce the race: search “r”, then “rea”</Btn>
        </div>
        <EventLog items={log} empty="No requests yet" />
      </>}
      controls={<Check label="Ignore stale replies" checked={guard} onChange={setGuard} hint="Off: any reply is shown, in whatever order it arrives" />}
      stats={<>
        <Stat label="Selected" value={picked.length} />
        <Stat label="Results shown for" value={result.q ? `“${result.q}”` : 'everything'} />
      </>}
    />
  );
}

/* ───────────────────────── 2 · tag input ───────────────────────── */
export function TagInputDemo() {
  const [tags, setTags] = useState(['react']);
  const [draft, setDraft] = useState('');
  const [msg, setMsg] = useState('');

  const commit = (raw) => {
    const r = addTags(tags, raw, 6);
    setTags(r.tags); setDraft(''); setMsg(r.rejected.join('. '));
  };
  const remove = (t) => { setTags((x) => x.filter((y) => y !== t)); setMsg(`Removed ${t}`); };

  return (
    <Demo
      stage={<form onSubmit={(e) => e.preventDefault()}>
        <label className="rb-label" htmlFor="rb-tags">Tags ({tags.length} of 6)</label>
        <div className="rb-combo">
          <div className="rb-chips">
            {tags.map((t) => <span key={t} className="rb-chip">{t}<button type="button" aria-label={`Remove ${t}`} onClick={() => remove(t)}>×</button></span>)}
            <input id="rb-tags" value={draft} placeholder="Add a tag…" autoComplete="off"
              onChange={(e) => setDraft(e.target.value)}
              onBlur={() => draft.trim() && commit(draft)}
              onPaste={(e) => {
                const text = e.clipboardData.getData('text');
                if (!text.includes(',')) return;
                e.preventDefault(); commit(draft + text);
              }}
              onKeyDown={(e) => {
                if (e.nativeEvent.isComposing) return;
                if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); commit(draft); }
                else if (e.key === 'Backspace' && draft === '' && tags.length) remove(tags[tags.length - 1]);
              }} />
          </div>
        </div>
        <p className="rd-note" aria-live="polite">{msg || 'Enter or comma adds. Backspace on an empty box removes. Leaving the box adds the draft.'}</p>
        <div className="rd-actions"><Btn onClick={() => { setTags(['react']); setDraft(''); setMsg(''); }}>Reset</Btn></div>
      </form>}
    />
  );
}

/* ───────────────────────── 3 · multi-step form ───────────────────────── */
const DRAFT = 'scalelab.reactbuild.wizard';
const EMPTY = { email: '', password: '', name: '', plan: 'free' };
const RULES = [
  (v) => ({ ...(!/^\S+@\S+\.\S+$/.test(v.email) && { email: 'Enter a valid email address' }), ...(v.password.length < 8 && { password: 'Use at least 8 characters' }) }),
  (v) => ({ ...(!v.name.trim() && { name: 'Enter your name' }) }),
  () => ({}),
];
const readDraft = () => { try { const d = JSON.parse(sessionStorage.getItem(DRAFT)); return d ? { step: d.step, values: { ...EMPTY, ...d.values } } : null; } catch { return null; } };

function Wizard() {
  const [saved] = useState(readDraft);
  const [values, setValues] = useState(saved?.values ?? EMPTY);
  const [step, setStep] = useState(() => (saved && !saved.values.password ? 0 : saved?.step ?? 0));
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle');
  const form = useRef(null);
  const later = useTimers();

  useEffect(() => {
    const { password: _password, ...safe } = values; // the password is never written to storage
    try { sessionStorage.setItem(DRAFT, JSON.stringify({ step, values: safe })); } catch { /* storage may be blocked */ }
  }, [values, step]);

  useEffect(() => { form.current?.querySelector('[aria-invalid="true"]')?.focus(); }, [errors]);

  const set = (k) => (e) => setValues((v) => ({ ...v, [k]: e.target.value }));
  const submit = (e) => {
    e.preventDefault();
    const found = RULES[step](values);
    setErrors(found);
    if (Object.keys(found).length) return;
    if (step < 2) { setStep(step + 1); return; }
    setStatus('sending');
    later(() => setStatus('done'), 900);
  };

  const field = (k, label, type = 'text') => (
    <div className="rb-field" key={k}>
      <label htmlFor={`rb-w-${k}`}>{label}</label>
      <input id={`rb-w-${k}`} className="rd-input" type={type} value={values[k]} onChange={set(k)} autoComplete="off"
        aria-invalid={Boolean(errors[k])} aria-describedby={errors[k] ? `rb-w-${k}-err` : undefined} />
      {errors[k] && <small id={`rb-w-${k}-err`} className="rb-err">{errors[k]}</small>}
    </div>
  );

  if (status === 'done') {
    return (
      <div>
        <p className="rd-ok">Account created for {values.email} on the {values.plan} plan.</p>
        <div className="rd-actions"><Btn onClick={() => { setValues(EMPTY); setStep(0); setStatus('idle'); }}>Start again</Btn></div>
      </div>
    );
  }
  return (
    <form ref={form} onSubmit={submit} noValidate>
      <span className="rd-sub">Step {step + 1} of 3 · {['Account', 'Profile', 'Review'][step]}</span>
      {step === 0 && <>{field('email', 'Email', 'email')}{field('password', 'Password (8 or more)', 'password')}</>}
      {step === 1 && <>
        {field('name', 'Full name')}
        <div className="rb-field">
          <label htmlFor="rb-w-plan">Plan</label>
          <select id="rb-w-plan" className="rd-input" value={values.plan} onChange={set('plan')}><option value="free">Free</option><option value="pro">Pro</option></select>
        </div>
      </>}
      {step === 2 && <ul className="rd-cart">
        <li><span>Email</span><b>{values.email}</b></li>
        <li><span>Name</span><b>{values.name}</b></li>
        <li><span>Plan</span><b>{values.plan}</b></li>
      </ul>}
      <div className="rd-actions">
        {step > 0 && <button type="button" className="pb-btn" onClick={() => { setErrors({}); setStep(step - 1); }}>Back</button>}
        <button type="submit" className="pb-btn primary" disabled={status === 'sending'}>{step < 2 ? 'Next' : status === 'sending' ? 'Creating…' : 'Create account'}</button>
      </div>
    </form>
  );
}

export function MultiStepFormDemo() {
  const [run, setRun] = useState(0);
  return (
    <Demo
      stage={<>
        <Wizard key={run} />
        <div className="rd-actions"><Btn onClick={() => setRun((n) => n + 1)}>Simulate reload (remount the form)</Btn></div>
        <p className="rd-note">The draft is kept in sessionStorage without the password.</p>
      </>}
    />
  );
}

/* ───────────────────────── 4 · data table ───────────────────────── */
const NAMES = ['Aarav', 'Bianca', 'Chen', 'Divya', 'Emeka', 'Farah', 'Goran', 'Hana', 'Ivan', 'Jaya', 'Kofi', 'Lena', 'Mateo', 'Nisha', 'Omar', 'Priya', 'Quinn', 'Rahul', 'Sofia', 'Tariq', 'Uma', 'Viktor', 'Wen', 'Ximena', 'Yusuf', 'Zara', 'Anika', 'Bruno'];
const USERS = NAMES.map((name, i) => ({ id: i + 1, name, role: ['Engineer', 'Designer', 'Manager'][i % 3], orders: (i * 37) % 101 }));
const PAGE = 6;
function fakeUsers({ q, sort, dir, page }) {
  const found = USERS.filter((u) => `${u.name} ${u.role}`.toLowerCase().includes(q.trim().toLowerCase()));
  found.sort((a, b) => (typeof a[sort] === 'number' ? a[sort] - b[sort] : a[sort].localeCompare(b[sort])) * (dir === 'asc' ? 1 : -1));
  return { rows: found.slice((page - 1) * PAGE, page * PAGE), total: found.length };
}

export function DataTableDemo() {
  const [query, setQuery] = useState({ q: '', sort: 'name', dir: 'asc', page: 1 });
  const [text, setText] = useState('');
  const [state, setState] = useState({ rows: [], total: 0, status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [failNext, setFailNext] = useState(false);
  const [requests, setRequests] = useState(0);
  const fail = useRef(false);
  fail.current = failNext;
  const q = useDebounce(text, 250);

  useEffect(() => { setQuery((old) => (old.q === q ? old : { ...old, q, page: 1 })); }, [q]);

  useEffect(() => {
    let stale = false;
    setState((s) => ({ ...s, status: 'loading' }));
    const t = setTimeout(() => {
      if (stale) return;
      setRequests((n) => n + 1);
      if (fail.current) { setFailNext(false); setState((s) => ({ ...s, status: 'error' })); return; }
      setState({ ...fakeUsers(query), status: 'done' });
    }, 450);
    return () => { stale = true; clearTimeout(t); };
  }, [query, attempt]);

  const sortBy = (sort) => setQuery((old) => ({ ...old, sort, page: 1, dir: old.sort === sort && old.dir === 'asc' ? 'desc' : 'asc' }));
  const pages = Math.max(1, Math.ceil(state.total / PAGE));
  const col = (key, label) => (
    <th aria-sort={query.sort === key ? (query.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
      <button type="button" onClick={() => sortBy(key)}>{label} {query.sort === key ? (query.dir === 'asc' ? '▲' : '▼') : ''}</button>
    </th>
  );

  return (
    <Demo
      stage={<>
        <input className="rd-input rb-wide" type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Search name or role" aria-label="Search users" />
        {state.status === 'error' ? (
          <div className="rb-error" role="alert"><b>Could not load users (500).</b><Btn small onClick={() => setAttempt((n) => n + 1)}>Retry</Btn></div>
        ) : (
          <div className="rb-scroll">
            <table className={`rb-table ${state.status === 'loading' ? 'busy' : ''}`} aria-busy={state.status === 'loading'}>
              <thead><tr>{col('name', 'Name')}{col('role', 'Role')}{col('orders', 'Orders')}</tr></thead>
              <tbody>
                {state.rows.map((u) => <tr key={u.id}><td>{u.name}</td><td>{u.role}</td><td>{u.orders}</td></tr>)}
                {state.rows.length === 0 && <tr><td colSpan={3} className="mute">{state.status === 'loading' ? 'Loading…' : 'No users match your search'}</td></tr>}
              </tbody>
            </table>
          </div>
        )}
        <div className="rd-actions">
          <Btn small disabled={query.page <= 1} onClick={() => setQuery((o) => ({ ...o, page: o.page - 1 }))}>← Previous</Btn>
          <span className="rd-pill">Page {query.page} of {pages}</span>
          <Btn small disabled={query.page >= pages} onClick={() => setQuery((o) => ({ ...o, page: o.page + 1 }))}>Next →</Btn>
        </div>
      </>}
      controls={<Check label="Fail the next request" checked={failNext} onChange={setFailNext} hint="Simulates a 500 from the server" />}
      stats={<>
        <Stat label="Matching users" value={state.total} />
        <Stat label="Replies received" value={requests} />
      </>}
    />
  );
}

/* ───────────────────────── 5 · partial failures ───────────────────────── */
const WIDGETS = [['profile', 'Profile', 300], ['orders', 'Orders', 900], ['wallet', 'Wallet', 500], ['offers', 'Offers', 1500], ['alerts', 'Alerts', 700], ['recs', 'Recommended', 2200]];

export function PartialFailuresDemo() {
  const [mode, setMode] = useState('all');
  const [broken, setBroken] = useState({ offers: true });
  const [cards, setCards] = useState({});
  const run = useRef(0);
  const later = useTimers();
  const brokenRef = useRef(broken);
  brokenRef.current = broken;

  const request = (id, ms) => new Promise((resolve, reject) => later(() => (brokenRef.current[id] ? reject(new Error(id)) : resolve()), ms));
  const loadOne = (id, ms, round) => {
    setCards((c) => ({ ...c, [id]: 'loading' }));
    request(id, ms).then(
      () => { if (round === run.current) setCards((c) => ({ ...c, [id]: 'ok' })); },
      () => { if (round === run.current) setCards((c) => ({ ...c, [id]: 'error' })); },
    );
  };
  const load = () => {
    const round = ++run.current;
    if (mode === 'each') { WIDGETS.forEach(([id, , ms]) => loadOne(id, ms, round)); return; }
    const all = (status) => setCards(Object.fromEntries(WIDGETS.map(([id]) => [id, status])));
    all('loading');
    Promise.all(WIDGETS.map(([id, , ms]) => request(id, ms))).then(
      () => { if (round === run.current) all('ok'); },
      () => { if (round === run.current) all('error'); },
    );
  };

  return (
    <Demo
      stage={<>
        <div className="rd-grid3">
          {WIDGETS.map(([id, name, ms]) => (
            <div key={id} className={`rd-box rb-card ${cards[id] || ''}`}>
              <b>{name}</b>
              <small>{cards[id] === 'ok' ? `✅ loaded in ${ms} ms` : cards[id] === 'loading' ? 'Loading…' : cards[id] === 'error' ? (mode === 'all' ? '❌ lost with the rest' : '❌ failed') : 'not loaded'}</small>
              {cards[id] === 'error' && mode === 'each' && <Btn small onClick={() => loadOne(id, ms, run.current)}>Retry</Btn>}
            </div>
          ))}
        </div>
        <div className="rd-actions"><Btn tone="primary" onClick={load}>Load the dashboard</Btn></div>
      </>}
      controls={<>
        <Seg label="How is it loaded?" value={mode} onChange={(v) => { run.current += 1; setCards({}); setMode(v); }} options={[{ v: 'all', l: 'one Promise.all' }, { v: 'each', l: 'one state per widget' }]} />
        <span className="rd-sub">Which endpoints fail?</span>
        {WIDGETS.map(([id, name]) => <Check key={id} label={name} checked={Boolean(broken[id])} onChange={(v) => setBroken((b) => ({ ...b, [id]: v }))} />)}
      </>}
      stats={<>
        <Stat label="Widgets showing data" value={`${Object.values(cards).filter((s) => s === 'ok').length} / ${WIDGETS.length}`} />
      </>}
    />
  );
}

/* ───────────────────────── 6 · kanban ───────────────────────── */
const COLS = [['todo', 'To do'], ['doing', 'Doing'], ['done', 'Done']];
const START = [
  { id: 'pay', title: 'Payment bug', col: 'todo', v: 0, bad: true },
  { id: 'nav', title: 'New navbar', col: 'todo', v: 0 },
  { id: 'docs', title: 'Write docs', col: 'doing', v: 0 },
  { id: 'ci', title: 'Speed up CI', col: 'doing', v: 0 },
];

export function KanbanDemo() {
  const [cards, setCards] = useState(START);
  const [mode, setMode] = useState('card');
  const [log, setLog] = useState([]);
  const [over, setOver] = useState(null);
  const later = useTimers();
  const generation = useRef(0);
  const say = (t) => setLog((l) => [...l, t].slice(-7));

  const move = (id, to) => {
    const card = cards.find((c) => c.id === id);
    if (!card || card.col === to) return;
    const snapshot = cards;
    const version = card.v + 1;
    const round = generation.current;
    setCards((cs) => moveCard(cs, id, to));
    say(`→ saving "${card.title}" to ${to}…`);
    later(() => {
      if (round !== generation.current) return;
      if (!card.bad) { say(`✓ "${card.title}" saved`); return; }
      say(`✕ server rejected "${card.title}"`);
      setCards((cs) => (mode === 'board' ? snapshot : rollbackCard(cs, id, card.col, version)));
    }, card.bad ? 3000 : 400);
  };

  return (
    <Demo
      stage={<>
        <div className="rb-board">
          {COLS.map(([col, name], i) => (
            <section key={col} className={`rb-col ${over === col ? 'over' : ''}`} aria-label={name}
              onDragOver={(e) => { e.preventDefault(); setOver(col); }} onDragLeave={() => setOver(null)}
              onDrop={(e) => { e.preventDefault(); setOver(null); move(e.dataTransfer.getData('text/plain'), col); }}>
              <h5>{name}</h5>
              <ul>
                {cards.filter((c) => c.col === col).map((c) => (
                  <li key={c.id} draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', c.id)} className={c.bad ? 'bad' : ''}>
                    <span>{c.title}{c.bad && <small>server rejects</small>}</span>
                    <div>
                      <button type="button" disabled={i === 0} aria-label={`Move ${c.title} left`} onClick={() => move(c.id, COLS[i - 1][0])}>←</button>
                      <button type="button" disabled={i === COLS.length - 1} aria-label={`Move ${c.title} right`} onClick={() => move(c.id, COLS[i + 1][0])}>→</button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        <EventLog items={log} empty="Drag a card, or use its arrows" />
        <div className="rd-actions"><Btn onClick={() => { generation.current += 1; setCards(START); setLog([]); }}>Reset board</Btn></div>
      </>}
      controls={<Seg label="On failure, restore" value={mode} onChange={setMode} options={[{ v: 'board', l: 'whole board snapshot' }, { v: 'card', l: 'only that card' }]} />}
    />
  );
}

/* ───────────────────────── 7 · file explorer ───────────────────────── */
const TREE = [
  { id: 'src', name: 'src', children: [
    { id: 'components', name: 'components', children: [{ id: 'btn', name: 'Button.jsx' }, { id: 'modal', name: 'Modal.jsx' }] },
    { id: 'app', name: 'App.jsx' },
    { id: 'main', name: 'main.jsx' },
  ] },
  { id: 'public', name: 'public', children: [{ id: 'icon', name: 'favicon.svg' }] },
  { id: 'pkg', name: 'package.json' },
  { id: 'readme', name: 'README.md' },
];

export function FileExplorerDemo() {
  const [tree, setTree] = useState(TREE);
  const [open, setOpen] = useState(() => new Set(['src']));
  const [selected, setSelected] = useState('src');
  const [name, setName] = useState('');
  const [msg, setMsg] = useState('');
  const count = useRef(0);
  const refs = useRef({});
  const rows = visibleRows(tree, open);
  const current = rows.find((r) => r.node.id === selected) ?? rows[0];

  const toggle = (id, force) => setOpen((o) => {
    const next = new Set(o);
    if (force ?? !next.has(id)) next.add(id); else next.delete(id);
    return next;
  });
  const focus = (id) => { setSelected(id); refs.current[id]?.focus(); };
  const remove = () => {
    if (!current) return;
    const i = rows.indexOf(current);
    const next = removeNode(tree, current.node.id);
    const left = visibleRows(next, open);
    setTree(next);
    setMsg(`Deleted ${current.node.name}`);
    const neighbour = left[Math.min(i, left.length - 1)]?.node.id;
    setSelected(neighbour);
    requestAnimationFrame(() => refs.current[neighbour]?.focus());
  };
  const add = (folder) => {
    const clean = name.trim();
    if (!clean) { setMsg('Type a name first'); return; }
    const parentId = !current ? null : current.node.children ? current.node.id : current.parent;
    const siblings = parentId === null ? tree : rows.find((r) => r.node.id === parentId).node.children;
    if (siblings.some((s) => s.name === clean)) { setMsg(`${clean} already exists there`); return; }
    const id = `new-${++count.current}`;
    setTree(insertNode(tree, parentId, folder ? { id, name: clean, children: [] } : { id, name: clean }));
    if (parentId !== null) toggle(parentId, true);
    setSelected(id); setName(''); setMsg(`Added ${clean}`);
  };

  const onKeyDown = (e) => {
    if (!current) return;
    const i = rows.indexOf(current);
    const { node, parent } = current;
    if (e.key === 'ArrowDown') { e.preventDefault(); if (rows[i + 1]) focus(rows[i + 1].node.id); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (rows[i - 1]) focus(rows[i - 1].node.id); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); if (!node.children) return; if (!open.has(node.id)) toggle(node.id, true); else if (node.children.length) focus(rows[i + 1].node.id); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); if (node.children && open.has(node.id)) toggle(node.id, false); else if (parent) focus(parent); }
    else if (e.key === 'Delete') { e.preventDefault(); remove(); }
  };

  return (
    <Demo
      stage={<>
        <ul className="rb-tree" role="tree" aria-label="Project files" onKeyDown={onKeyDown}>
          {rows.map(({ node, depth }) => (
            <li key={node.id} role="none">
              <button type="button" role="treeitem" aria-level={depth + 1} aria-selected={node.id === current.node.id}
                aria-expanded={node.children ? open.has(node.id) : undefined}
                tabIndex={node.id === current.node.id ? 0 : -1} ref={(el) => { refs.current[node.id] = el; }}
                style={{ paddingLeft: 10 + depth * 18 }}
                onClick={() => { setSelected(node.id); if (node.children) toggle(node.id); }}>
                {node.children ? (open.has(node.id) ? '📂' : '📁') : '📄'} {node.name}
              </button>
            </li>
          ))}
        </ul>
        {rows.length === 0 && <p className="rd-note">The folder is empty.</p>}
        <div className="rd-actions">
          <input className="rd-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="name" aria-label="New file or folder name" />
          <Btn small onClick={() => add(false)}>New file</Btn>
          <Btn small onClick={() => add(true)}>New folder</Btn>
          <Btn small tone="danger" disabled={!current} onClick={remove}>Delete</Btn>
          <Btn small onClick={() => { setTree(TREE); setOpen(new Set(['src'])); setSelected('src'); setMsg(''); }}>Reset</Btn>
        </div>
        <p className="rd-note" aria-live="polite">{msg || 'New items go into the selected folder. Keys: ↑ ↓ → ← Enter Delete.'}</p>
      </>}
    />
  );
}

/* ───────────────────────── 8 · toasts ───────────────────────── */
const MAX_TOASTS = 3;
function Toast({ toast, dismiss }) {
  const [paused, setPaused] = useState(false);
  const left = useRef(toast.duration);
  useEffect(() => {
    if (paused || !toast.duration) return undefined;
    const start = Date.now();
    const t = setTimeout(() => dismiss(toast.id), left.current);
    return () => { clearTimeout(t); left.current -= Date.now() - start; };
  }, [paused, toast.id, toast.duration, dismiss]);
  return (
    <div className={`rb-toast ${toast.type}`} role={toast.type === 'error' ? 'alert' : undefined}
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      <span>{toast.text}{paused && toast.duration > 0 && <em> · paused</em>}</span>
      <button type="button" aria-label={`Dismiss: ${toast.text}`} onClick={() => dismiss(toast.id)}>×</button>
    </div>
  );
}

export function ToastStackDemo() {
  const [toasts, setToasts] = useState([]);
  const next = useRef(0);
  const dismiss = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const push = (type, text, duration) => { const id = ++next.current; setToasts((t) => [...t, { id, type, text: `${text} #${id}`, duration }]); };
  return (
    <Demo
      stage={<>
        <div className="rd-actions">
          <Btn onClick={() => push('success', 'Saved', 4000)}>Success</Btn>
          <Btn onClick={() => push('info', 'Syncing', 6000)}>Info</Btn>
          <Btn tone="danger" onClick={() => push('error', 'Upload failed', 0)}>Error (stays)</Btn>
          <Btn onClick={() => setToasts([])}>Clear all</Btn>
        </div>
        <div className="rb-toasts" aria-live="polite">
          {toasts.slice(0, MAX_TOASTS).map((t) => <Toast key={t.id} toast={t} dismiss={dismiss} />)}
        </div>
      </>}
      stats={<>
        <Stat label="Showing" value={Math.min(toasts.length, MAX_TOASTS)} />
        <Stat label="Waiting in the queue" value={Math.max(0, toasts.length - MAX_TOASTS)} />
      </>}
    />
  );
}

/* ───────────────────────── 9 · virtual DOM ───────────────────────── */
const li = (text, key) => h('li', key === undefined ? null : { key }, text);
const list = (keyed, ...names) => h('ul', null, ...names.map((n) => li(n, keyed ? n : undefined)));
const SCENES = {
  text: { label: 'Change some text', prev: list(true, 'Tea', 'Rice'), next: h('ul', null, li('Green tea', 'Tea'), li('Rice', 'Rice')) },
  attr: { label: 'Change attributes', prev: h('button', { class: 'idle', disabled: 'true' }, 'Pay'), next: h('button', { class: 'ready' }, 'Pay') },
  nokey: { label: 'Insert at top, no keys', prev: list(false, 'Tea', 'Rice', 'Dal'), next: list(false, 'Salt', 'Tea', 'Rice', 'Dal') },
  keyed: { label: 'Insert at top, with keys', prev: list(true, 'Tea', 'Rice', 'Dal'), next: list(true, 'Salt', 'Tea', 'Rice', 'Dal') },
  reorder: { label: 'Reorder and remove', prev: list(true, 'Tea', 'Rice', 'Dal'), next: list(true, 'Dal', 'Tea') },
  tag: { label: 'Change the tag', prev: h('div', null, h('span', null, 'Hi')), next: h('section', null, h('span', null, 'Hi')) },
};
const show = (node, depth = 0) => {
  const pad = '  '.repeat(depth);
  if (typeof node === 'string') return `${pad}${node}`;
  const attrs = Object.entries(node.props).map(([k, v]) => ` ${k}="${v}"`).join('');
  return `${pad}<${node.type}${attrs}>\n${node.children.map((c) => show(c, depth + 1)).join('\n')}\n${pad}</${node.type}>`;
};

export function VirtualDomDemo() {
  const [id, setId] = useState('nokey');
  const scene = SCENES[id];
  const ops = useMemo(() => diff(scene.prev, scene.next), [scene]);
  return (
    <Demo
      stage={<>
        <div className="rd-two">
          <div><span className="rd-sub">Before</span><pre className="rb-pre">{show(scene.prev)}</pre></div>
          <div><span className="rd-sub">After</span><pre className="rb-pre">{show(scene.next)}</pre></div>
        </div>
        <span className="rd-sub">DOM operations found by diff()</span>
        <ul className="rb-ops" aria-live="polite">
          {ops.map((o, i) => <li key={i}><b className={o.op.toLowerCase()}>{o.op}</b><span>{o.text}</span><small>{o.path}</small></li>)}
        </ul>
      </>}
      controls={<Seg label="Change" value={id} onChange={setId} options={Object.entries(SCENES).map(([v, s]) => ({ v, l: s.label }))} />}
      stats={<Stat label="Operations" value={ops.length} />}
    />
  );
}

/* ───────────────────────── 10 · four bugs ───────────────────────── */
function KeyBug() {
  const [saves, setSaves] = useState(0);
  return (
    <>
      <div className="rb-field"><label htmlFor="rb-bad">key = user + save count (bug)</label><input id="rb-bad" key={`asha-${saves}`} className="rd-input" defaultValue="Asha" /></div>
      <div className="rb-field"><label htmlFor="rb-good">key = user id (fixed)</label><input id="rb-good" key="asha" className="rd-input" defaultValue="Asha" /></div>
      <div className="rd-actions"><Btn tone="primary" onClick={() => setSaves((n) => n + 1)}>Save</Btn><span className="rd-pill">saves: {saves}</span></div>
      <p className="rd-note">Edit both boxes, then press Save. The first one is a new component with a new key, so your text is gone.</p>
    </>
  );
}

class Boundary extends Component {
  constructor(props) { super(props); this.state = { error: null }; }
  static getDerivedStateFromError(error) { return { error }; }
  render() {
    if (this.state.error) return <div className="rb-error" role="alert"><b>Boundary caught: {this.state.error.message}</b><Btn small onClick={() => this.setState({ error: null })}>Try again</Btn></div>;
    return this.props.children;
  }
}
function Risky({ note }) {
  const [explode, setExplode] = useState(false);
  if (explode) throw new Error('thrown during render');
  return (
    <div className="rd-actions">
      <Btn onClick={() => {
        /* thrown outside React's render, exactly like a real handler error; we listen for it on window */
        const seen = (e) => { note(`window.onerror got: ${e.message}. The boundary saw nothing.`); e.preventDefault(); };
        window.addEventListener('error', seen, { once: true });
        setTimeout(() => { throw new Error('thrown from a click'); }, 0);
      }}>Throw from a click</Btn>
      <Btn tone="danger" onClick={() => setExplode(true)}>Throw during render</Btn>
    </div>
  );
}
function BoundaryBug() {
  const [log, setLog] = useState([]);
  const note = useCallback((t) => setLog((l) => [...l, t].slice(-4)), []);
  return (<><Boundary><Risky note={note} /></Boundary><EventLog items={log} empty="No uncaught errors yet" /></>);
}

const UserCtx = createContext(null);
const Consumer = memo(function Consumer({ name }) {
  const { user } = useContext(UserCtx);
  const renders = useRef(0);
  renders.current += 1;
  return <div className="rd-box"><div className="rd-box-head"><b>{name}</b><span className="rd-badge" key={renders.current}>renders {renders.current}</span></div><small>{user}</small></div>;
});
function ContextBug() {
  const [memoised, setMemoised] = useState(false);
  const [clicks, setClicks] = useState(0);
  const stable = useMemo(() => ({ user: 'Asha' }), []);
  return (
    <>
      <Check label="useMemo the context value" checked={memoised} onChange={setMemoised} />
      <UserCtx.Provider value={memoised ? stable : { user: 'Asha' }}>
        <div className="rd-grid3"><Consumer name="<Header />" /><Consumer name="<Sidebar />" /><Consumer name="<Footer />" /></div>
      </UserCtx.Provider>
      <div className="rd-actions"><Btn tone="primary" onClick={() => setClicks((n) => n + 1)}>Unrelated state change</Btn><span className="rd-pill">clicks: {clicks}</span></div>
    </>
  );
}

const SERVER_TIME = '09:00:00';
function ClockBad() { return <time>{typeof window === 'undefined' ? SERVER_TIME : new Date().toISOString().slice(11, 23)}</time>; }
function ClockGood() {
  const [now, setNow] = useState(SERVER_TIME);
  useEffect(() => { setNow(new Date().toISOString().slice(11, 23)); }, []);
  return <time>{now}</time>;
}
function HydrationBug() {
  const host = useRef(null);
  const root = useRef(null);
  const [log, setLog] = useState([]);
  const stop = () => { const r = root.current; root.current = null; if (r) setTimeout(() => r.unmount(), 0); };
  useEffect(() => stop, []);
  const hydrate = (Clock) => {
    stop();
    setLog([`Server sent: <time>${SERVER_TIME}</time>`]);
    const box = document.createElement('div');
    box.innerHTML = `<time>${SERVER_TIME}</time>`;
    host.current.replaceChildren(box);
    let mismatched = false;
    root.current = hydrateRoot(box, <Clock />, { onRecoverableError: () => { if (!mismatched) { mismatched = true; setLog((l) => [...l, 'React: hydration failed, the text did not match. It re-rendered on the client.']); } } });
    setTimeout(() => { if (!mismatched) setLog((l) => [...l, 'Hydrated cleanly, then updated in an effect.']); }, 300);
  };
  return (
    <>
      <div className="rd-actions">
        <Btn tone="danger" onClick={() => hydrate(ClockBad)}>Hydrate: time read during render</Btn>
        <Btn tone="primary" onClick={() => hydrate(ClockGood)}>Hydrate: time read in an effect</Btn>
      </div>
      <div ref={host} className="rb-host" />
      <EventLog items={log} empty="Pick one to hydrate some server HTML" />
    </>
  );
}

const BUGS = { key: KeyBug, boundary: BoundaryBug, context: ContextBug, hydration: HydrationBug };
export function ReactBugsDemo() {
  const [tab, setTab] = useState('key');
  const Bug = BUGS[tab];
  return (
    <Demo
      stage={<Bug key={tab} />}
      controls={<Seg label="Bug" value={tab} onChange={setTab} options={[{ v: 'key', l: 'key' }, { v: 'boundary', l: 'boundary' }, { v: 'context', l: 'context' }, { v: 'hydration', l: 'hydration' }]} />}
    />
  );
}

/* ───────────────────────── 11 · basics ───────────────────────── */
function Tag({ tone = 'gray (the default)' }) {
  return <span className="rd-pill">tone = {tone === null ? 'null' : tone === '' ? '"" (empty string)' : String(tone)}</span>;
}
const PASSED = { omitted: ['<Tag />', {}], undef: ['<Tag tone={undefined} />', { tone: undefined }], nul: ['<Tag tone={null} />', { tone: null }], empty: ['<Tag tone="" />', { tone: '' }], red: ['<Tag tone="red" />', { tone: 'red' }] };

export function ReactBasicsDemo() {
  const [passed, setPassed] = useState('omitted');
  const [stop, setStop] = useState(false);
  const [log, setLog] = useState([]);
  const [count, setCount] = useState(0);
  const say = (t) => setLog((l) => [...l, t].slice(-6));
  const [code, props] = PASSED[passed];
  return (
    <Demo
      stage={<>
        <span className="rd-sub">Default props</span>
        <div className="rd-actions"><code>{code}</code> <span>shows</span> <Tag {...props} /></div>

        <span className="rd-sub">Events bubble through parents</span>
        <div className="rb-bubble" onClick={(e) => say(`card onClick (target: ${e.target.tagName.toLowerCase()})`)}>
          <span>Card (click me)</span>
          <Btn small onClick={(e) => { if (stop) e.stopPropagation(); say('button onClick'); }}>Remove</Btn>
        </div>
        <Check label="stopPropagation() in the button" checked={stop} onChange={setStop} />
        <EventLog items={log} empty="Click the card or the button" />

        <span className="rd-sub">Conditional rendering: {count} items</span>
        <div className="rd-actions">
          <Btn small onClick={() => setCount((c) => Math.max(0, c - 1))} disabled={count === 0}>−</Btn>
          <Btn small onClick={() => setCount((c) => c + 1)}>+</Btn>
        </div>
        <ul className="rd-cart">
          <li><code>{'{count && <Badge />}'}</code><span>renders: {count && <span className="rd-pill">badge</span>}</span></li>
          <li><code>{'{count > 0 && <Badge />}'}</code><span>renders: {count > 0 && <span className="rd-pill">badge</span>}</span></li>
        </ul>
      </>}
      controls={<Seg label="What is passed to Tag?" value={passed} onChange={setPassed} options={[{ v: 'omitted', l: 'nothing' }, { v: 'undef', l: 'undefined' }, { v: 'nul', l: 'null' }, { v: 'empty', l: 'empty string' }, { v: 'red', l: '"red"' }]} />}
    />
  );
}

/* ───────────────────────── 12 · seat map ───────────────────────── */
const SEATS = 100; // rows and columns
const CELL = 30;
const VIEW_H = 270;
const TTL = 12000;
const seatName = (id) => { const [r, c] = id.split('-').map(Number); return `row ${r + 1} seat ${c + 1}`; };
const startWorld = () => {
  const sold = new Set();
  for (let r = 0; r < SEATS; r++) for (let c = 0; c < SEATS; c++) if ((r * 7 + c * 13) % 11 === 0) sold.add(`${r}-${c}`);
  return { holds: {}, sold };
};

export function SeatMapDemo() {
  const world = useRef(null);
  if (!world.current) world.current = startWorld();
  const [, setVersion] = useState(0);
  const [now, setNow] = useState(0);
  const [pending, setPending] = useState(null);
  const [rival, setRival] = useState(false);
  const [msg, setMsg] = useState('Pick a free seat. It is held for 12 seconds.');
  const [scroll, setScroll] = useState({ x: 0, y: 0, w: 600 });
  const [at, setAt] = useState([0, 1]);
  const box = useRef(null);
  const wantFocus = useRef(false);
  const later = useTimers();
  const commit = useCallback((next) => { world.current = next; setVersion((v) => v + 1); }, []);
  const mine = Object.keys(world.current.holds).filter((id) => seatStatus(world.current, id, 'me', now) === 'mine');

  /* the "server": expires holds, and other people hold seats near what you are looking at */
  const view = useRef(scroll);
  view.current = scroll;
  useEffect(() => {
    const tick = setInterval(() => {
      const t = Date.now();
      let w = expireHolds(world.current, t);
      const gone = Object.entries(world.current.holds).filter(([id, hd]) => hd.by === 'me' && !w.holds[id]);
      if (gone.length) setMsg(`Your hold on ${gone.map(([id]) => seatName(id)).join(', ')} expired. It is free again.`);
      const r = Math.floor(view.current.y / CELL) + Math.floor(Math.random() * 9);
      const c = Math.floor(view.current.x / CELL) + Math.floor(Math.random() * 18);
      if (r < SEATS && c < SEATS) w = holdSeat(w, `${r}-${c}`, 'other', t, 6000).world;
      setNow(t);
      commit(w);
    }, 500);
    setNow(Date.now());
    return () => clearInterval(tick);
  }, [commit]);

  useEffect(() => {
    const el = box.current;
    if (el) setScroll((s) => ({ ...s, w: el.clientWidth }));
  }, []);
  useEffect(() => {
    if (!wantFocus.current) return;
    wantFocus.current = false;
    box.current?.querySelector(`[data-seat="${at[0]}-${at[1]}"]`)?.focus();
  });

  const pick = (id) => {
    const status = seatStatus(world.current, id, 'me', Date.now());
    if (status === 'mine') { commit(releaseSeat(world.current, id, 'me')); setMsg(`Released ${seatName(id)}.`); return; }
    if (status !== 'free') { setMsg(`${seatName(id)} is ${status}.`); return; }
    if (pending) return;
    if (mine.length >= 4) { setMsg('You can hold 4 seats at most.'); return; }
    setPending(id);
    setMsg(`Asking the server for ${seatName(id)}…`);
    later(() => {
      const t = Date.now();
      let w = world.current;
      if (rival) w = holdSeat(w, id, 'other', t, 6000).world;
      const r = holdSeat(w, id, 'me', t, TTL);
      commit(r.world);
      setNow(t);
      setPending(null);
      setMsg(r.ok ? `The server holds ${seatName(id)} for you.` : `409: someone else took ${seatName(id)} first.`);
    }, 400);
  };

  const pay = () => {
    let w = world.current;
    let bought = 0;
    for (const id of mine) { const r = buySeat(w, id, 'me', Date.now()); w = r.world; if (r.ok) bought += 1; }
    commit(w);
    setMsg(`Paid for ${bought} seat${bought === 1 ? '' : 's'}.`);
  };

  const onKeyDown = (e) => {
    const move = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
    if (!move) return;
    e.preventDefault();
    const r = Math.min(SEATS - 1, Math.max(0, at[0] + move[0]));
    const c = Math.min(SEATS - 1, Math.max(0, at[1] + move[1]));
    const el = box.current;
    if (r * CELL < el.scrollTop) el.scrollTop = r * CELL;
    if ((r + 1) * CELL > el.scrollTop + el.clientHeight) el.scrollTop = (r + 1) * CELL - el.clientHeight;
    if (c * CELL < el.scrollLeft) el.scrollLeft = c * CELL;
    if ((c + 1) * CELL > el.scrollLeft + el.clientWidth) el.scrollLeft = (c + 1) * CELL - el.clientWidth;
    wantFocus.current = true;
    setScroll((s) => ({ ...s, x: el.scrollLeft, y: el.scrollTop }));
    setAt([r, c]);
  };

  const [r0, r1] = visibleRange(scroll.y, VIEW_H, CELL, SEATS);
  const [c0, c1] = visibleRange(scroll.x, scroll.w, CELL, SEATS);
  const range = (a, b) => Array.from({ length: b - a }, (_, i) => a + i);
  const tabRow = at[0] >= r0 && at[0] < r1 ? at[0] : r0;
  const tabCol = at[1] >= c0 && at[1] < c1 ? at[1] : c0;
  const left = mine.length ? Math.max(0, Math.ceil((Math.min(...mine.map((id) => world.current.holds[id].until)) - now) / 1000)) : null;
  const MARK = { free: '', sold: '×', held: '…', mine: '✓' };

  return (
    <Demo
      stage={<>
        <div ref={box} className="rb-seats" role="grid" aria-label="Seat map" aria-rowcount={SEATS} aria-colcount={SEATS} onKeyDown={onKeyDown}
          onScroll={(e) => setScroll({ x: e.currentTarget.scrollLeft, y: e.currentTarget.scrollTop, w: e.currentTarget.clientWidth })}>
          <div style={{ width: SEATS * CELL, height: SEATS * CELL, position: 'relative' }}>
            {range(r0, r1).map((r) => (
              <div key={r} role="row" aria-rowindex={r + 1}>
                {range(c0, c1).map((c) => {
                  const id = `${r}-${c}`;
                  const status = pending === id ? 'pending' : seatStatus(world.current, id, 'me', now);
                  return (
                    <button key={c} type="button" role="gridcell" aria-colindex={c + 1} data-seat={id} className={`rb-seat ${status}`}
                      aria-label={`${seatName(id)}, ${status}`} tabIndex={r === tabRow && c === tabCol ? 0 : -1}
                      style={{ top: r * CELL, left: c * CELL }} onClick={() => { setAt([r, c]); pick(id); }}>
                      {MARK[status]}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
        <p className="rd-note" aria-live="polite">{msg}</p>
        <div className="rd-actions">
          <Btn tone="primary" disabled={!mine.length} onClick={pay}>Pay for {mine.length} seat{mine.length === 1 ? '' : 's'}</Btn>
          {left !== null && <span className="rd-pill">first hold ends in {left} s</span>}
        </div>
      </>}
      controls={<Check label="A rival is faster" checked={rival} onChange={setRival} hint="Someone takes the seat just before your request arrives" />}
      stats={<>
        <Stat label="Seats in the venue" value="10,000" />
        <Stat label="Seats in the DOM" value={(r1 - r0) * (c1 - c0)} />
      </>}
    />
  );
}

/* ───────────────────────── 13 · live cursors ───────────────────────── */
const YOU = { w: 100, h: 160 };

export function LiveCursorsDemo() {
  const [rate, setRate] = useState('50');
  const [smooth, setSmooth] = useState(true);
  const [units, setUnits] = useState('relative');
  const [local, setLocal] = useState({ x: 0.5, y: 0.5 });
  const [peers, setPeers] = useState({});
  const [sent, setSent] = useState(0);
  const [moves, setMoves] = useState(0);
  const [connected, setConnected] = useState(true);
  const area = useRef(null);
  const seq = useRef(0);
  const later = useTimers();
  const live = useRef(connected);
  live.current = connected;
  const last = useRef(local);
  last.current = local;

  const send = useMemo(() => throttle((pos) => {
    if (!live.current) return;
    const msg = { id: 'you', seq: ++seq.current, ...pos };
    setSent((n) => n + 1);
    later(() => setPeers((p) => applyCursor(p, msg, Date.now())), 120); // network delay
  }, Number(rate)), [rate, later]);
  useEffect(() => () => send.cancel(), [send]);

  /* heartbeat while connected, and the other side drops whoever goes quiet */
  useEffect(() => {
    const beat = setInterval(() => {
      if (live.current) later(() => setPeers((p) => (p.you ? { ...p, you: { ...p.you, seen: Date.now() } } : p)), 120);
      setPeers((p) => prunePresence(p, Date.now(), 2500));
    }, 500);
    return () => clearInterval(beat);
  }, [later]);

  const moveTo = (x, y) => {
    const box = area.current.getBoundingClientRect();
    const pos = { x: Math.min(1, Math.max(0, x)), y: Math.min(1, Math.max(0, y)) };
    setLocal(pos);
    setMoves((n) => n + 1);
    send({ ...pos, px: pos.x * box.width, py: pos.y * box.height });
  };
  const onMove = (e) => {
    const box = area.current.getBoundingClientRect();
    moveTo((e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height);
  };
  const onKeyDown = (e) => {
    const step = { ArrowUp: [0, -0.08], ArrowDown: [0, 0.08], ArrowLeft: [-0.08, 0], ArrowRight: [0.08, 0] }[e.key];
    if (!step) return;
    e.preventDefault();
    moveTo(last.current.x + step[0], last.current.y + step[1]);
  };
  const you = peers.you;

  return (
    <Demo
      stage={<>
        <div className="rb-screens">
          <div>
            <span className="rd-sub">Your screen</span>
            <div ref={area} className="rb-screen" style={{ height: YOU.h, width: `${YOU.w}%` }} tabIndex={0} role="application" aria-label="Your screen: move the pointer or use arrow keys" onPointerMove={onMove} onKeyDown={onKeyDown}>
              <span className="rb-target" />
              <span className={`rb-cursor me ${local.x > 0.85 ? 'flip' : ''}`} style={{ left: `${local.x * 100}%`, top: `${local.y * 100}%` }}>▲<em>you</em></span>
            </div>
          </div>
          <div>
            <span className="rd-sub">Asha’s smaller screen</span>
            <div className="rb-screen small">
              <span className="rb-target" />
              {you && <span className={`rb-cursor peer ${smooth ? 'smooth' : ''} ${you.x > 0.85 ? 'flip' : ''}`} style={units === 'relative' ? { left: `${you.x * 100}%`, top: `${you.y * 100}%` } : { left: you.px, top: you.py }}>▲<em>you</em></span>}
            </div>
          </div>
        </div>
        <div className="rd-actions">
          <Btn tone={connected ? 'danger' : 'primary'} onClick={() => setConnected((c) => !c)}>{connected ? 'Close my tab (no goodbye)' : 'Reconnect'}</Btn>
          <span className="rd-pill">{you ? 'Asha sees you' : 'Asha sees nobody'}</span>
        </div>
      </>}
      controls={<>
        <Seg label="Send at most every" value={rate} onChange={setRate} options={[{ v: '0', l: 'move' }, { v: '50', l: '50 ms' }, { v: '250', l: '250 ms' }]} />
        <Seg label="Coordinates" value={units} onChange={setUnits} options={[{ v: 'relative', l: 'relative' }, { v: 'pixels', l: 'pixels' }]} />
        <Check label="Smooth between updates" checked={smooth} onChange={setSmooth} />
      </>}
      stats={<>
        <Stat label="Pointer moves" value={moves} />
        <Stat label="Messages sent" value={sent} />
      </>}
    />
  );
}

/* ───────────────────────── 14 · shared button ───────────────────────── */
const APPS = ['Checkout', 'Search', 'Admin', 'Seller', 'Support', 'Mobile web', 'Marketing', 'Billing', 'Analytics', 'Onboarding', 'Careers', 'Docs']
  .map((name, i) => ({ name, usesType: i % 3 === 0, usesLink: i % 4 === 1, setsSize: i % 2 === 0 }));
const STATUS = { ok: ['✓', 'fine'], warns: ['⚠', 'works, warns'], broken: ['✕', 'broken'], changed: ['👀', 'looks different'], old: ['⏸', 'still on 1.x'] };

export function SharedButtonDemo() {
  const [change, setChange] = useState('rename');
  const [approach, setApproach] = useState('edit');
  const results = APPS.map((app) => ({ app, is: impact(app, change, approach) }));
  const count = (k) => results.filter((r) => r.is === k).length;
  return (
    <Demo
      stage={<div className="rd-grid3">
        {results.map(({ app, is }) => (
          <div key={app.name} className={`rd-box rb-app ${is}`}>
            <b>{app.name}</b>
            <small>{STATUS[is][0]} {STATUS[is][1]}</small>
          </div>
        ))}
      </div>}
      controls={<>
        <Seg label="The change" value={change} onChange={setChange} options={[{ v: 'add', l: 'add a prop' }, { v: 'rename', l: 'rename a prop' }, { v: 'remove', l: 'remove a variant' }, { v: 'default', l: 'change the default size' }]} />
        <Seg label="How you ship it" value={approach} onChange={setApproach} options={[{ v: 'edit', l: 'change it in place' }, { v: 'compat', l: 'keep both and warn' }, { v: 'major', l: 'new major version' }]} />
      </>}
      stats={<>
        <Stat label="Broken or changed" value={count('broken') + count('changed')} />
        <Stat label="Must migrate later" value={approach === 'major' ? results.length : count('warns')} />
      </>}
    />
  );
}

/* ───────────────────────── 15 · plain DOM ───────────────────────── */
export function VanillaDomDemo() {
  const root = useRef(null);
  useEffect(() => mountTodo(root.current), []);
  return <Demo stage={<div ref={root} className="rb-todo" />} note="Everything inside this box is plain JavaScript: one listener on the list, one on the filters, one on the form." />;
}

export const RB_DEMOS = {
  'search-multiselect': SearchMultiSelectDemo,
  'tag-input': TagInputDemo,
  'multi-step-form': MultiStepFormDemo,
  'data-table': DataTableDemo,
  'partial-failures': PartialFailuresDemo,
  kanban: KanbanDemo,
  'file-explorer': FileExplorerDemo,
  'toast-stack': ToastStackDemo,
  'virtual-dom': VirtualDomDemo,
  'react-bugs': ReactBugsDemo,
  'react-basics': ReactBasicsDemo,
  'seat-map': SeatMapDemo,
  'live-cursors': LiveCursorsDemo,
  'shared-button': SharedButtonDemo,
  'vanilla-dom': VanillaDomDemo,
};
