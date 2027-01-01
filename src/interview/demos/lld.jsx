import { useState } from 'react';
import { Demo, Seg, Btn, Stat, Slider, Log } from '../../playbook/ui.jsx';
import { Say, Pre, Scroll, Box, Chips, StepBar } from './kit.jsx';
import { KINDS, SPOTS, pickSpot, fee, lru, route, travel, balances, settle, rawDebts } from '../logic/lld.js';

/* 08 · SOLID */
const SOLID = {
  S: { name: 'Single Responsibility', ask: 'Marketing wants a new layout for the PDF invoice.', before: 'class Invoice {\n  total() { /* tax rules */ }\n  toPdf() { /* layout */ }\n  email() { /* SMTP */ }\n}', after: 'class Invoice        { total() {} }\nclass InvoicePdf     { render(invoice) {} }\nclass InvoiceMailer  { send(invoice) {} }', b: ['Invoice.js ✏️ (tax and email must be retested too)'], a: ['InvoicePdf.js ✏️'], why: 'The layout is now alone in its class. A mistake there cannot break tax or email.' },
  O: { name: 'Open/Closed', ask: 'Add a student discount.', before: "function price(total, type) {\n  if (type === 'vip') return total * 0.8;\n  else if (type === 'sale') return total * 0.9;\n  // …and one more else-if each month\n}", after: 'const discounts = { vip, sale };\n// student.js is a new file:\nexport const student = {\n  apply: (total) => total * 0.85,\n};', b: ['price.js ✏️', 'every test of price.js 🔁'], a: ['student.js ➕', 'discounts.js ✏️ (one line to register it)'], why: 'The working discounts are never opened, so they cannot be broken.' },
  L: { name: 'Liskov Substitution', ask: 'Add a penguin to the bird park.', before: "class Bird { fly() { … } }\nclass Penguin extends Bird {\n  fly() { throw new Error('cannot fly'); }\n}\nbirds.forEach((b) => b.fly());   // 💥", after: 'class Bird { eat() { … } }\nclass Swallow extends Bird { fly() { … } }\nclass Penguin extends Bird { swim() { … } }\n\nflyers.forEach((f) => f.fly());  // only real flyers', b: ['Penguin.js ➕', 'every place that calls fly() ✏️ (needs a check)'], a: ['Penguin.js ➕'], why: 'Nothing promises something it cannot do, so no caller needs a special case.' },
  I: { name: 'Interface Segregation', ask: 'The robot worker should be able to work, but it never eats.', before: 'interface Worker {\n  work(): void;\n  eat(): void;\n}\nclass Robot implements Worker {\n  work() { … }\n  eat() { /* nothing?! */ }\n}', after: 'interface Workable { work(): void; }\ninterface Eater    { eat(): void; }\n\nclass Robot implements Workable { work() { … } }\nclass Human implements Workable, Eater { … }', b: ['Robot.ts ➕ with a fake eat()', 'the lunch planner ✏️ (must skip robots)'], a: ['Robot.ts ➕'], why: 'The robot depends only on what it uses, and the lunch planner only ever sees eaters.' },
  D: { name: 'Dependency Inversion', ask: 'Write a test for placing an order, without a real database.', before: 'class OrderService {\n  constructor() {\n    this.db = new MySqlDatabase();\n  }\n  place(order) { this.db.save(order); }\n}', after: 'class OrderService {\n  constructor(store) { this.store = store; }\n  place(order) { this.store.save(order); }\n}\n\n// production:  new OrderService(new MySqlStore())\n// test:        new OrderService({ save: () => {} })', b: ['a running MySQL for every test 🐢', 'or a rewrite of OrderService.js ✏️'], a: ['OrderService.test.js ➕'], why: 'The service needs “something that can save”. Who that is gets decided outside.' },
};
export function SolidDemo() {
  const [k, setK] = useState('S');
  const [show, setShow] = useState(false);
  const x = SOLID[k];
  return (
    <Demo
      stage={<>
        <Seg label="Letter" value={k} onChange={(v) => { setK(v); setShow(false); }} options={Object.keys(SOLID).map((v) => ({ v, l: `${v} · ${SOLID[v].name}` }))} />
        <Say tone="warn">{`**Change request:** ${x.ask} What will you have to touch in each version?`}</Say>
        <div className="iv-tables"><Pre label="✘ Before">{x.before}</Pre><Pre label="✔ After">{x.after}</Pre></div>
        {!show ? <div className="pb-row"><Btn tone="primary" onClick={() => setShow(true)}>Show what has to change</Btn></div> : <>
          <div className="iv-two"><Box title="Before" tone="bad"><ul className="iv-ticks">{x.b.map((f) => <li key={f}>{f}</li>)}</ul></Box><Box title="After" tone="ok"><ul className="iv-ticks">{x.a.map((f) => <li key={f}>{f}</li>)}</ul></Box></div>
          <Say tone="ok">{x.why}</Say>
        </>}
      </>}
    />
  );
}

/* 09 · Parking lot */
const SIZE = ['', 'small', 'medium', 'large'];
const hm = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
export function ParkingDemo() {
  const [rule, setRule] = useState('first');
  const [st, setSt] = useState({ spots: SPOTS, now: 540, log: [], away: 0, earned: 0 });
  const add = (s, text, tone) => [{ id: `${s.log.length}-${text}`, text: `${hm(s.now)} ${text}`, tone }, ...s.log];
  const park = (kind) => setSt((s) => {
    const spot = pickSpot(s.spots, KINDS[kind].size, rule);
    if (!spot) return { ...s, away: s.away + 1, log: add(s, `${KINDS[kind].l}: no spot is big enough. Turned away.`, 'bad') };
    return { ...s, spots: s.spots.map((x) => (x.id === spot.id ? { ...x, v: kind, at: s.now } : x)), log: add(s, `${KINDS[kind].l} → ${spot.id} (${SIZE[spot.size]})`, spot.size > KINDS[kind].size ? 'warn' : 'ok') };
  });
  const leave = (spot) => setSt((s) => {
    const mins = s.now - spot.at; const f = fee(mins);
    return { ...s, earned: s.earned + f, spots: s.spots.map((x) => (x.id === spot.id ? { ...x, v: null } : x)), log: add(s, `${KINDS[spot.v].l} leaves ${spot.id} after ${mins} min and pays ₹${f}`, 'ok') };
  });
  const wasted = st.spots.filter((s) => s.v).reduce((a, s) => a + s.size - KINDS[s.v].size, 0);
  return (
    <Demo
      stage={<>
        <div className="iv-spots">{st.spots.map((s) => s.v
          ? <button key={s.id} className="iv-spot full" onClick={() => leave(s)} title="Leave"><small>{s.id} · {SIZE[s.size]}</small><span>{KINDS[s.v].icon}</span><small>since {hm(s.at)}</small></button>
          : <div key={s.id} className="iv-spot"><small>{s.id}</small><small>{SIZE[s.size]}</small></div>)}</div>
        <div className="pb-row">{Object.entries(KINDS).map(([v, k]) => <Btn key={v} tone="primary" onClick={() => park(v)}>{k.icon} Park a {k.l.toLowerCase()}</Btn>)}</div>
        <Log items={st.log} max={5} />
      </>}
      controls={<>
        <Seg label="SpotPicker strategy" value={rule} onChange={setRule} options={[{ v: 'first', l: 'First free spot' }, { v: 'fit', l: 'Smallest that fits' }]} />
        <div className="pb-col"><Btn onClick={() => setSt((s) => ({ ...s, now: s.now + 130 }))}>⏩ Clock + 130 min ({hm(st.now)})</Btn><Btn onClick={() => setSt({ spots: SPOTS, now: 540, log: [], away: 0, earned: 0 })}>Reset</Btn></div>
        <p className="pb-hintline">Click a parked vehicle to let it leave. ₹20 for the first hour, then ₹10 per started hour.</p>
      </>}
      stats={<><Stat label="Turned away" value={st.away} tone={st.away ? 'bad' : 'ok'} /><Stat label="Space wasted" value={wasted} sub="sizes larger than needed" tone={wasted ? 'warn' : 'ok'} /><Stat label="Earned" value={`₹${st.earned}`} /></>}
      note="Swapping the strategy changed the behaviour without touching ParkingLot, Spot or Ticket. That is the sentence to say in the interview."
    />
  );
}

/* 10 · LRU */
const fresh = (cap) => ({ cap, order: [], hits: 0, misses: 0, last: 'The cache is empty.', evicted: null });
export function LruDemo() {
  const [s, setS] = useState(fresh(3));
  const run = (ops) => setS((x) => ops.reduce((a, [o, k]) => lru(a, o, k), x));
  const visit = (x, k) => { const a = lru(x, 'get', k); return x.order.includes(k) ? a : { ...lru(a, 'put', k) }; };
  const popular = (x) => ['A', 'B', 'A', 'C', 'B', 'A', 'D', 'A', 'B', 'C', 'A', 'B'].reduce(visit, x);
  const scan = (x) => ['1', '2', '3', '4', '5', '6', '7', '8'].map((n) => `R${n}`).reduce(visit, x);
  const total = s.hits + s.misses;
  return (
    <Demo
      stage={<>
        <div className="iv-chips"><em>head (most recent)</em>{s.order.map((k, i) => <span key={k} className={i === s.order.length - 1 && s.order.length === s.cap ? 'bad' : i === 0 ? 'on' : ''}>{k}</span>)}{Array.from({ length: Math.max(0, s.cap - s.order.length) }, (_, i) => <span key={`e${i}`} className="iv-off">–</span>)}<em>tail (next to leave)</em></div>
        <Say tone={s.evicted ? 'warn' : ''}>{s.last}</Say>
        <div className="pb-row">{['A', 'B', 'C', 'D', 'E'].map((k) => <Btn key={k} small tone="primary" onClick={() => run([['put', k]])}>put {k}</Btn>)}</div>
        <div className="pb-row">{['A', 'B', 'C', 'D', 'E'].map((k) => <Btn key={k} small onClick={() => run([['get', k]])}>get {k}</Btn>)}</div>
      </>}
      controls={<>
        <Slider label="Capacity" value={s.cap} min={2} max={6} onChange={(c) => setS(fresh(c))} hint="Changing it empties the cache." />
        <div className="pb-col"><Btn onClick={() => setS(popular)}>👥 Popular workload</Btn><Btn tone="danger" onClick={() => setS(scan)}>📜 Big scan (8 rows, once)</Btn><Btn onClick={() => setS(fresh(s.cap))}>Reset</Btn></div>
      </>}
      stats={<><Stat label="Hits" value={s.hits} tone="ok" /><Stat label="Misses" value={s.misses} /><Stat label="Hit ratio" value={total ? `${Math.round((s.hits / total) * 100)}%` : '—'} tone={total && s.hits / total > 0.5 ? 'ok' : 'warn'} /></>}
      note="The two workload buttons act like an app: get the key, and on a miss load it and put it in the cache."
    />
  );
}

/* 11 · Elevator */
const ALGO = [{ v: 'fcfs', l: 'First come, first served' }, { v: 'look', l: 'LOOK' }, { v: 'near', l: 'Nearest first' }];
export function ElevatorDemo() {
  const [algo, setAlgo] = useState('look');
  const [start, setStart] = useState(5);
  const [req, setReq] = useState([9, 2, 8, 3]);
  const [i, setI] = useState(0);
  const stops = route(algo, start, req);
  const at = i ? stops[i - 1] : start;
  const dir = i < stops.length ? Math.sign(stops[i] - at) : 0;
  const change = (f) => { setReq(f); setI(0); };
  const starve = () => { const extra = [6, 4, 5].filter((f) => f !== at); setStart(at); change([...new Set([...stops.slice(i), ...extra])]); };
  return (
    <Demo
      stage={<>
        <div className="iv-shaft">{Array.from({ length: 10 }, (_, k) => 10 - k).map((f) => {
          const pos = stops.indexOf(f); const waiting = pos >= i && pos !== -1;
          return <button key={f} className={`iv-floor ${f === at ? 'here' : waiting ? 'req' : ''}`} onClick={() => { if (f !== at && !waiting) { const left = stops.slice(i); setStart(at); change([...left, f]); } }}><b>{f}</b><span>{f === at ? `🛗 ${dir > 0 ? '↑' : dir < 0 ? '↓' : ''}` : ''}</span><small>{waiting ? `stop ${pos - i + 1}` : f === at ? 'the lift is here' : 'click to call'}</small></button>;
        })}</div>
        <StepBar i={i} n={stops.length} set={setI} />
        <Scroll><table className="pb-table"><thead><tr><th>Algorithm</th><th>Order from floor {start}</th><th>Floors travelled</th></tr></thead><tbody>{ALGO.map((a) => { const r = route(a.v, start, req); return <tr key={a.v} className={a.v === algo ? 'on' : ''}><td>{a.l}</td><td>{r.join(' → ') || '—'}</td><td>{travel(start, r)}</td></tr>; })}</tbody></table></Scroll>
      </>}
      controls={<>
        <Seg label="Scheduling" value={algo} onChange={(v) => { setAlgo(v); setI(0); }} options={ALGO} />
        <div className="pb-col">
          <Btn tone="primary" onClick={() => setI((x) => Math.min(stops.length, x + 1))} disabled={i >= stops.length}>Move one stop</Btn>
          <Btn onClick={() => { setStart(5); change([9, 2, 8, 3]); }}>Load the example</Btn>
          <Btn onClick={starve}>👥 Add floors 4, 5 and 6</Btn>
          <Btn onClick={() => { setStart(at); change([]); }}>Clear requests</Btn>
        </div>
        <p className="pb-hintline">To see starvation: call floor 10, choose “Nearest first”, then move one stop and add 4, 5 and 6, again and again.</p>
      </>}
      stats={<><Stat label="Lift is at" value={at} /><Stat label="Still waiting" value={stops.length - i} /><Stat label="Travel, this plan" value={`${travel(start, stops)} floors`} /></>}
    />
  );
}

/* 12 · Splitwise */
const PPL = ['Asha', 'Ben', 'Chen'];
const rs = (p) => `₹${(p / 100).toLocaleString('en-IN', { minimumFractionDigits: p % 100 ? 2 : 0 })}`;
const TRIP = [{ what: 'Hotel', by: 'Asha', total: 90000 }, { what: 'Dinner', by: 'Ben', total: 30000 }, { what: 'Taxi', by: 'Chen', total: 15000 }];
export function SplitDemo() {
  const [ex, setEx] = useState(TRIP);
  const [by, setBy] = useState('Ben');
  const [amt, setAmt] = useState(100);
  const bal = balances(ex, PPL); const pay = settle(bal); const raw = rawDebts(ex, PPL);
  const sum = Object.values(bal).reduce((a, b) => a + b, 0);
  return (
    <Demo
      stage={<>
        <div className="iv-three">{PPL.map((p) => <Box key={p} title={p} tone={bal[p] > 0 ? 'ok' : bal[p] < 0 ? 'bad' : ''}><strong className="iv-big">{bal[p] > 0 ? '+' : bal[p] < 0 ? '−' : ''}{rs(Math.abs(bal[p]))}</strong><small>{bal[p] > 0 ? 'gets back' : bal[p] < 0 ? 'owes' : 'settled'}</small></Box>)}</div>
        <div className="iv-tables">
          <Box title={`Raw debts (${raw.length})`}>{raw.length ? raw.map((d, i) => <small key={i}>{d.from} → {d.to}: {rs(d.amt)}</small>) : <small>none</small>}</Box>
          <Box title={`Simplified (${pay.length})`} tone="ok">{pay.length ? pay.map((d, i) => <span key={i}>{d.from} pays {d.to} <b>{rs(d.amt)}</b></span>) : <small>Everyone is settled.</small>}</Box>
        </div>
        <Chips items={ex.map((e, i) => ({ k: i, t: `${e.what}: ${e.by} paid ${rs(e.total)}` }))} empty="No expenses yet" />
      </>}
      controls={<>
        <Seg label="Who paid?" value={by} onChange={setBy} options={PPL.map((p) => ({ v: p, l: p }))} />
        <Slider label="Amount" value={amt} min={50} max={1000} step={50} fmt={(v) => `₹${v}`} onChange={setAmt} hint="Split equally between all three." />
        <div className="pb-col"><Btn tone="primary" onClick={() => setEx([...ex, { what: 'Expense', by, total: amt * 100 }])} disabled={ex.length >= 12}>Add expense</Btn><Btn onClick={() => setEx(TRIP)}>Load the trip</Btn><Btn onClick={() => setEx([])}>Clear</Btn></div>
      </>}
      stats={<><Stat label="Sum of all balances" value={rs(sum)} tone={sum === 0 ? 'ok' : 'bad'} sub="must always be zero" /><Stat label="Payments saved" value={raw.length - pay.length} tone="ok" /></>}
      note="₹100 split by three is 33.34 + 33.33 + 33.33. Asha is first on the list, so she takes the extra paisa."
    />
  );
}
