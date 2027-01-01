import { useState } from 'react';
import { Demo, Seg, Check, Btn, Stat, Slider, Meter, Log, fmtMs } from '../../playbook/ui.jsx';
import { Say, Pre, StepBar, Scroll, Box } from './kit.jsx';
import { transfer, LEVELS, ANOMALIES, ENGINES, timeline, buy, CUSTOMERS, ORDERS, join, windowed, grouped, NEEDS, choose } from '../logic/db.js';

/* 01 · ACID */
export function AcidDemo() {
  const [o, setO] = useState({ tx: false, check: true, wal: true, crash: 'mid', amount: 100 });
  const [res, setRes] = useState(null);
  const up = (k) => (v) => { setO((s) => ({ ...s, [k]: v })); setRes(null); };
  const b = res ? res.balances : { alice: 500, bob: 200 };
  return (
    <Demo
      stage={<>
        <div className="iv-two">
          <Box title="👩 Alice" tone={b.alice < 0 ? 'bad' : ''}><strong className="iv-big">₹{b.alice}</strong></Box>
          <Box title="👨 Bob"><strong className="iv-big">₹{b.bob}</strong></Box>
        </div>
        <div className="pb-row"><Btn tone="primary" onClick={() => setRes(transfer(o))}>▶ Transfer ₹{o.amount}</Btn><Btn onClick={() => setRes(null)}>Reset</Btn></div>
        <Log items={(res?.log || []).map((l, i) => ({ id: i, text: `${i + 1}. ${l.t}`, tone: l.tone }))} max={9} />
        {res && <Say tone={res.ok ? 'ok' : 'bad'}>{res.text}</Say>}
      </>}
      controls={<>
        <Check label="Use a transaction" checked={o.tx} onChange={up('tx')} hint="BEGIN … COMMIT" />
        <Check label="CHECK (balance >= 0)" checked={o.check} onChange={up('check')} hint="A rule the database enforces" />
        <Check label="Flush the log before saying OK" checked={o.wal} onChange={up('wal')} hint="Write-ahead log on disk" />
        <Seg label="Crash" value={o.crash} onChange={up('crash')} options={[{ v: 'none', l: 'None' }, { v: 'mid', l: 'After debit' }, { v: 'after', l: 'After COMMIT' }]} />
        <Slider label="Amount" value={o.amount} min={100} max={700} step={100} fmt={(v) => `₹${v}`} onChange={up('amount')} />
      </>}
      stats={<>
        <Stat label="Total money" value={`₹${b.alice + b.bob}`} tone={b.alice + b.bob === 700 ? 'ok' : 'bad'} sub="should always be ₹700" />
        <Stat label="Promise kept?" value={!res ? '—' : res.ok ? 'Yes' : 'No'} tone={!res ? '' : res.ok ? 'ok' : 'bad'} />
      </>}
    />
  );
}

/* 02 · Isolation levels */
export function IsolationDemo() {
  const [eng, setEng] = useState('std');
  const [lvl, setLvl] = useState('ru');
  const [an, setAn] = useState('dirty');
  const [i, setI] = useState(0);
  const set = (f) => (v) => { f(v); setI(0); };
  const possible = ENGINES[eng][lvl][an];
  const steps = timeline(an, possible);
  return (
    <Demo
      stage={<>
        <Seg label="What could go wrong?" value={an} onChange={set(setAn)} options={ANOMALIES} />
        <div className="iv-lanes" role="list">
          <b>{an === 'skew' ? '👩‍⚕️ Doctor A' : '🧾 Transaction 1'}</b><b>{an === 'skew' ? '👨‍⚕️ Doctor B' : '✏️ Transaction 2'}</b>
          {steps.slice(0, i).map((s, k) => (
            <div key={k} role="listitem" className={`iv-ev w${s.who} ${s.bad ? 'bad' : ''}`}><small>{k + 1}</small><span>{s.t}</span>{s.r && <em>→ {s.r}</em>}</div>
          ))}
          {i === 0 && <p className="pb-hintline iv-span">Press Step to play the two transactions.</p>}
        </div>
        <StepBar i={i} n={steps.length} set={setI} />
        {i === steps.length && <Say tone={possible ? 'bad' : 'ok'}>{possible ? `This level allows it: **${ANOMALIES.find((a) => a.v === an).l.toLowerCase()}**.` : 'Prevented at this level.'}</Say>}
      </>}
      controls={<>
        <Seg label="Engine" value={eng} onChange={set(setEng)} options={Object.entries(ENGINES).map(([v, e]) => ({ v, l: e.l }))} />
        <Seg label="Isolation level" value={lvl} onChange={set(setLvl)} options={LEVELS} />
        <h4 className="pb-h4">This level allows</h4>
        <ul className="iv-ticks">{ANOMALIES.map((a) => <li key={a.v} className={ENGINES[eng][lvl][a.v] ? 'bad' : 'ok'}>{ENGINES[eng][lvl][a.v] ? '⚠️' : '✅'} {a.l}</li>)}</ul>
      </>}
      note="PostgreSQL has no real “read uncommitted”: it behaves like read committed. MySQL’s repeatable read gives plain SELECTs a stable snapshot, but mixing them with locking reads or updates can still show newer rows."
    />
  );
}

/* 03 · Locking strategies */
const STRAT = [{ v: 'none', l: 'No protection' }, { v: 'pess', l: 'Pessimistic' }, { v: 'opt', l: 'Optimistic' }, { v: 'atomic', l: 'Atomic update' }];
const STRAT_TEXT = {
  none: 'Everyone read stock = 30, everyone wrote 29. Every buyer got a confirmation, but the stock fell by only one.',
  pess: 'Correct. Each buyer waits for the lock, does the work once, and passes it on. The last one waits for everybody.',
  opt: 'Correct, but in each round only one save succeeds. Everyone else did their work for nothing and starts again.',
  atomic: 'Correct and quick. The row is locked only for the tiny moment of the UPDATE itself.',
};
export function LockDemo() {
  const [s, setS] = useState('none');
  const [n, setN] = useState(5);
  const r = buy(s, n);
  const right = 30 - n;
  return (
    <Demo
      stage={<>
        <Seg label="How is the stock protected?" value={s} onChange={setS} options={STRAT} />
        <div className="iv-two">
          <Box title="Items sold"><strong className="iv-big">{r.sold}</strong></Box>
          <Box title="Stock in the database" tone={r.left === right ? 'ok' : 'bad'}><strong className="iv-big">{r.left}</strong><small>should be 30 − {n} = {right}</small></Box>
        </div>
        <Say tone={r.left === right ? 'ok' : 'bad'}>{STRAT_TEXT[s]}</Say>
        <Scroll><table className="pb-table">
          <thead><tr><th>Strategy</th><th>Stock</th><th>Attempts</th><th>Wasted</th><th>Last buyer waits</th></tr></thead>
          <tbody>{STRAT.map((x) => { const q = buy(x.v, n); return <tr key={x.v} className={x.v === s ? 'on' : ''}><td>{x.l}</td><td className={q.left === right ? 'ok' : 'bad'}>{q.left}</td><td>{q.attempts}</td><td>{q.attempts - n}</td><td>{fmtMs(q.last)}</td></tr>; })}</tbody>
        </table></Scroll>
      </>}
      controls={<Slider label="Buyers at the same moment" value={n} min={1} max={30} onChange={setN} hint="All want the same item. Stock starts at 30." />}
      note="Model: 20 ms of work per attempt, 1 ms for the atomic UPDATE, and all buyers start together, which is the worst case for optimistic locking. When conflicts are rare, optimistic wastes almost nothing."
    />
  );
}

/* 04 · Joins */
const JT = [{ v: 'inner', l: 'INNER' }, { v: 'left', l: 'LEFT' }, { v: 'right', l: 'RIGHT' }, { v: 'full', l: 'FULL' }, { v: 'cross', l: 'CROSS' }, { v: 'anti', l: 'Customers with no orders' }];
export function JoinDemo() {
  const [t, setT] = useState('inner');
  const [f, setF] = useState('none');
  const canFilter = t === 'left';
  const rows = join(t, canFilter ? f : 'none');
  const kw = { inner: 'INNER JOIN', left: 'LEFT JOIN', right: 'RIGHT JOIN', full: 'FULL JOIN', cross: 'CROSS JOIN', anti: 'LEFT JOIN' }[t];
  const sql = `SELECT c.name, o.id, o.amount\n  FROM customers c\n  ${kw} orders o${t === 'cross' ? '' : ' ON o.customer_id = c.id'}${canFilter && f === 'on' ? ' AND o.amount > 300' : ''}${t === 'anti' ? '\n WHERE o.id IS NULL' : canFilter && f === 'where' ? '\n WHERE o.amount > 300' : ''};`;
  const usedC = new Set(rows.map((r) => r.c?.id)); const usedO = new Set(rows.map((r) => r.o?.id));
  const nul = <i className="iv-null">NULL</i>;
  return (
    <Demo
      stage={<>
        <Seg label="Join" value={t} onChange={setT} options={JT} />
        <div className="iv-tables">
          <Box title="customers"><Scroll><table className="pb-table"><thead><tr><th>id</th><th>name</th></tr></thead><tbody>{CUSTOMERS.map((c) => <tr key={c.id} className={usedC.has(c.id) ? '' : 'iv-off'}><td>{c.id}</td><td>{c.name}</td></tr>)}</tbody></table></Scroll></Box>
          <Box title="orders"><Scroll><table className="pb-table"><thead><tr><th>id</th><th>customer_id</th><th>amount</th></tr></thead><tbody>{ORDERS.map((o) => <tr key={o.id} className={usedO.has(o.id) ? '' : 'iv-off'}><td>{o.id}</td><td>{o.cid ?? nul}</td><td>{o.amount}</td></tr>)}</tbody></table></Scroll></Box>
        </div>
        <Pre label="SQL">{sql}</Pre>
        <Box title={`Result: ${rows.length} row${rows.length === 1 ? '' : 's'}`} tone="ok">
          <Scroll><table className="pb-table"><thead><tr><th>name</th><th>order id</th><th>amount</th></tr></thead><tbody>{rows.map((r, i) => <tr key={i}><td>{r.c?.name ?? nul}</td><td>{r.o?.id ?? nul}</td><td>{r.o?.amount ?? nul}</td></tr>)}</tbody></table></Scroll>
        </Box>
      </>}
      controls={<>
        <Seg label="Filter amount > 300 (LEFT only)" value={canFilter ? f : 'none'} onChange={(v) => { setT('left'); setF(v); }} options={[{ v: 'none', l: 'No filter' }, { v: 'on', l: 'In ON' }, { v: 'where', l: 'In WHERE' }]} />
        <p className="pb-hintline">Faded rows do not appear in the result.</p>
        {canFilter && f === 'where' && <Say tone="bad">Chen is gone. `NULL &gt; 300` is not true, so this is now an INNER JOIN.</Say>}
        {canFilter && f === 'on' && <Say tone="ok">Chen stays. The filter only limits which orders can match.</Say>}
      </>}
    />
  );
}

/* 05 · GROUP BY and windows */
const FN = [{ v: 'group', l: 'GROUP BY' }, { v: 'row', l: 'ROW_NUMBER' }, { v: 'rank', l: 'RANK' }, { v: 'dense', l: 'DENSE_RANK' }, { v: 'run', l: 'Running total' }];
const FNSQL = { row: 'ROW_NUMBER()', rank: 'RANK()', dense: 'DENSE_RANK()' };
export function WindowDemo() {
  const [fn, setFn] = useState('group');
  const [top, setTop] = useState(4);
  const ranked = ['row', 'rank', 'dense'].includes(fn);
  const all = fn === 'group' ? [] : windowed(fn);
  const keep = (r) => !ranked || r.value <= top;
  const eng = all.filter((r) => keep(r) && r.dept === 'Engineering');
  const sql = fn === 'group'
    ? 'SELECT department, COUNT(*) AS people,\n       AVG(salary) AS avg, MAX(salary) AS max\n  FROM employees\n GROUP BY department;'
    : ranked ? `WITH r AS (\n  SELECT *, ${FNSQL[fn]} OVER (\n    PARTITION BY department ORDER BY salary DESC) AS pos\n  FROM employees)\nSELECT * FROM r WHERE pos <= ${top};`
      : 'SELECT *, SUM(salary) OVER (\n    PARTITION BY department ORDER BY salary DESC\n    ROWS UNBOUNDED PRECEDING) AS running\n  FROM employees;';
  return (
    <Demo
      stage={<>
        <Seg label="Function" value={fn} onChange={setFn} options={FN} />
        <Pre label="SQL">{sql}</Pre>
        <Scroll>
          {fn === 'group'
            ? <table className="pb-table"><thead><tr><th>department</th><th>people</th><th>avg</th><th>max</th></tr></thead><tbody>{grouped().map((g) => <tr key={g.dept}><td>{g.dept}</td><td>{g.people}</td><td>{g.avg}</td><td>{g.max}</td></tr>)}</tbody></table>
            : <table className="pb-table"><thead><tr><th>department</th><th>name</th><th>salary</th><th>{ranked ? 'pos' : 'running'}</th></tr></thead><tbody>{all.map((r) => <tr key={r.name} className={keep(r) ? '' : 'iv-off'}><td>{r.dept}</td><td>{r.name}</td><td>{r.salary}</td><td><b>{r.value}</b></td></tr>)}</tbody></table>}
        </Scroll>
      </>}
      controls={<>
        <Slider label="Keep the top" value={top} min={1} max={4} onChange={setTop} disabled={!ranked} hint="per department" />
        {fn === 'group' && <Say>7 rows became 2. You know the highest salary, but no longer **who** earns it.</Say>}
        {ranked && <Say tone={fn === 'dense' ? 'ok' : ''}>{`Engineering returns ${eng.length}: ${eng.map((r) => r.name).join(', ') || 'nobody'}.${fn === 'row' && top === 2 ? ' Lea earns the same as Om but was cut.' : ''}${fn === 'rank' && top === 3 ? ' Nobody has rank 3: after two people on 2 comes 4.' : ''}`}</Say>}
        {fn === 'run' && <Say>Each row adds its own salary to the rows above it, starting again for each department.</Say>}
      </>}
    />
  );
}

/* 06 · Normalization */
const FORMS = {
  raw: { l: 'One big table', tables: [{ name: 'orders', head: ['order', 'customer', 'city', 'items'], rows: [['101', 'Maya', 'Delhi', 'Pen ₹10 ×2, Book ₹90 ×1'], ['102', 'Maya', 'Delhi', 'Lamp ₹400 ×1'], ['103', 'Sam', 'Goa', 'Pen ₹10 ×5']] }], city: 2, lost: 'We no longer know that a Lamp exists or what it costs.', say: 'Several values in one cell: not even 1NF.' },
  n1: { l: '1NF', tables: [{ name: 'order_lines (key: order + product)', head: ['order', 'product', 'qty', 'price', 'customer', 'city'], rows: [['101', 'Pen', '2', '10', 'Maya', 'Delhi'], ['101', 'Book', '1', '90', 'Maya', 'Delhi'], ['102', 'Lamp', '1', '400', 'Maya', 'Delhi'], ['103', 'Pen', '5', '10', 'Sam', 'Goa']] }], city: 3, lost: 'We no longer know that a Lamp exists or what it costs.', say: 'One value per cell. But now everything is repeated even more.' },
  n2: { l: '2NF', tables: [{ name: 'order_items', head: ['order', 'product', 'qty', 'price paid'], rows: [['101', 'Pen', '2', '10'], ['101', 'Book', '1', '90'], ['102', 'Lamp', '1', '400'], ['103', 'Pen', '5', '10']] }, { name: 'products', head: ['product', 'price today'], rows: [['Pen', '10'], ['Book', '90'], ['Lamp', '400']] }, { name: 'orders', head: ['order', 'customer', 'city'], rows: [['101', 'Maya', 'Delhi'], ['102', 'Maya', 'Delhi'], ['103', 'Sam', 'Goa']] }], city: 2, lost: '', say: 'Products have their own table. The city still depends on the customer, not on the order.' },
  n3: { l: '3NF', tables: [{ name: 'customers', head: ['customer', 'city'], rows: [['Maya', 'Delhi'], ['Sam', 'Goa']] }, { name: 'orders', head: ['order', 'customer'], rows: [['101', 'Maya'], ['102', 'Maya'], ['103', 'Sam']] }, { name: 'order_items', head: ['order', 'product', 'qty', 'price paid'], rows: [['101', 'Pen', '2', '10'], ['101', 'Book', '1', '90'], ['102', 'Lamp', '1', '400'], ['103', 'Pen', '5', '10']] }, { name: 'products', head: ['product', 'price today'], rows: [['Pen', '10'], ['Book', '90'], ['Lamp', '400']] }], city: 1, lost: '', say: 'Every fact is stored exactly once.' },
};
export function NormalDemo() {
  const [f, setF] = useState('raw');
  const [act, setAct] = useState(null);
  const F = FORMS[f];
  const cell = (row, c) => (act === 'move' && c === 'Delhi' ? <mark className="iv-mark">Pune</mark> : c);
  const gone = (row, head) => act === 'del' && head[0] === 'order' && row[0] === '102';
  return (
    <Demo
      stage={<>
        <Seg label="Design" value={f} onChange={(v) => { setF(v); setAct(null); }} options={Object.entries(FORMS).map(([v, x]) => ({ v, l: x.l }))} />
        <Say>{F.say}</Say>
        <div className="iv-tables">{F.tables.map((t) => (
          <Box key={t.name} title={t.name}><Scroll><table className="pb-table"><thead><tr>{t.head.map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{t.rows.map((r, i) => <tr key={i} className={gone(r, t.head) ? 'iv-gone' : ''}>{r.map((c, j) => <td key={j}>{cell(r, c)}</td>)}</tr>)}</tbody></table></Scroll></Box>
        ))}</div>
        {act === 'move' && <Say tone={F.city === 1 ? 'ok' : 'bad'}>{F.city === 1 ? 'One row changed. It cannot contradict itself.' : `${F.city} rows must change. Miss one, and Maya lives in two cities: an **update anomaly**.`}</Say>}
        {act === 'del' && <Say tone={F.lost ? 'bad' : 'ok'}>{F.lost ? `${F.lost} That is a **delete anomaly**.` : 'The order is gone. The Lamp is still in `products`.'}</Say>}
      </>}
      controls={<div className="pb-col">
        <Btn tone="primary" onClick={() => setAct('move')}>🏠 Maya moves to Pune</Btn>
        <Btn tone="danger" onClick={() => setAct('del')}>🗑️ Delete order 102</Btn>
        <Btn onClick={() => setAct(null)}>Reset</Btn>
      </div>}
      stats={<><Stat label="Tables" value={F.tables.length} /><Stat label="Rows to change when Maya moves" value={F.city} tone={F.city === 1 ? 'ok' : 'bad'} /><Stat label="Joins to show one full order" value={F.tables.length - 1} sub="the price of being tidy" /></>}
    />
  );
}

/* 07 · Choosing a database */
export function ChooseDbDemo() {
  const [on, setOn] = useState({ tx: true });
  const r = choose(on);
  const conflict = (on.write && (on.adhoc || on.tx));
  const top = r.filter((x) => x.score === r[0].score);
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Ranking for the needs you ticked. It is a way to practise reasoning, not a rule.</p>
        {r.map((x) => <Meter key={x.v} label={<><b>{x.l}</b> <small>{x.eg}</small></>} right={x.score > 0 ? `+${x.score}` : x.score} value={Math.max(0, x.score)} max={12} tone={x.score === r[0].score ? 'ok' : x.score > 0 ? 'info' : 'bad'} />)}
        <Say tone={conflict ? 'warn' : 'ok'}>{conflict
          ? 'These needs pull in different directions: huge writes favour giving up transactions and flexible queries. Say that aloud. A common answer is **two stores**: a relational one for the truth, and a write-optimised one for the flood of events.'
          : `Start with **${top.map((x) => x.l).join(' or ')}**${top[0].v === 'rel' ? ', the sensible default.' : ', and be ready to say what you give up.'}`}</Say>
      </>}
      controls={NEEDS.map((n) => <Check key={n.v} label={n.l} checked={!!on[n.v]} onChange={(v) => setOn((s) => ({ ...s, [n.v]: v }))} />)}
    />
  );
}
