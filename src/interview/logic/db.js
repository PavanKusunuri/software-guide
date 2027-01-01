/* Pure logic behind the database demos */

/** Money transfer. Returns the log and the balances found after recovery. */
export function transfer({ tx, check, wal, crash, amount }) {
  const start = { alice: 500, bob: 200 };
  const log = [];
  let b = { ...start };
  const done = (ok, text) => ({ balances: b, log, ok, text, total: b.alice + b.bob });
  if (tx) log.push({ t: 'BEGIN' });
  if (check && b.alice - amount < 0) {
    log.push({ t: `UPDATE alice − ${amount}: CHECK (balance >= 0) failed`, tone: 'bad' });
    if (tx) log.push({ t: 'ROLLBACK', tone: 'ok' });
    return done(true, 'The rule was enforced: the transfer is refused and nothing changed. That is **Consistency**.');
  }
  b = { ...b, alice: b.alice - amount };
  log.push({ t: `UPDATE alice − ${amount} → ${b.alice}` });
  if (crash === 'mid') {
    log.push({ t: '⚡ The server loses power', tone: 'bad' });
    if (tx) {
      b = { ...start };
      log.push({ t: 'Restart: no COMMIT found, so the half-done work is undone', tone: 'ok' });
      return done(true, 'All or nothing: the debit was rolled back. That is **Atomicity**.');
    }
    log.push({ t: 'Restart: the debit was saved on its own, the credit never ran', tone: 'bad' });
    return done(false, `₹${amount} has vanished. Without a transaction, each write stands alone. You lost **Atomicity**.`);
  }
  b = { ...b, bob: b.bob + amount };
  log.push({ t: `UPDATE bob + ${amount} → ${b.bob}` });
  if (tx) log.push({ t: wal ? 'COMMIT: log flushed to disk, then “OK”' : 'COMMIT: “OK” is sent before the log reaches the disk', tone: wal ? 'ok' : 'warn' });
  if (crash === 'after') {
    log.push({ t: '⚡ The server loses power', tone: 'bad' });
    if (!wal) {
      b = { ...start };
      log.push({ t: 'Restart: the change was only in memory and is gone', tone: 'bad' });
      return done(false, 'The money adds up, but the user was told “done” and the transfer no longer exists. You lost **Durability**.');
    }
    log.push({ t: 'Restart: the change is replayed from the log', tone: 'ok' });
    if (b.alice >= 0) return done(true, 'The transfer survived the crash, because the log was on disk first. That is **Durability**.');
  }
  if (b.alice < 0) return done(false, 'Alice’s balance is negative. Nothing crashed, but a rule you never declared was broken. You lost **Consistency**.');
  return done(true, 'Everything worked, and the total is unchanged.');
}

/** Which anomalies can happen? engine → level → anomaly → boolean */
export const LEVELS = [
  { v: 'ru', l: 'Read uncommitted' }, { v: 'rc', l: 'Read committed' }, { v: 'rr', l: 'Repeatable read' }, { v: 'ser', l: 'Serializable' },
];
export const ANOMALIES = [
  { v: 'dirty', l: 'Dirty read' }, { v: 'nonrep', l: 'Non-repeatable read' }, { v: 'phantom', l: 'Phantom' }, { v: 'skew', l: 'Write skew' },
];
const T = (dirty, nonrep, phantom, skew) => ({ dirty, nonrep, phantom, skew });
export const ENGINES = {
  std: { l: 'SQL standard', ru: T(1, 1, 1, 1), rc: T(0, 1, 1, 1), rr: T(0, 0, 1, 1), ser: T(0, 0, 0, 0) },
  pg: { l: 'PostgreSQL', ru: T(0, 1, 1, 1), rc: T(0, 1, 1, 1), rr: T(0, 0, 0, 1), ser: T(0, 0, 0, 0) },
  my: { l: 'MySQL InnoDB', ru: T(1, 1, 1, 1), rc: T(0, 1, 1, 1), rr: T(0, 0, 0, 1), ser: T(0, 0, 0, 0) },
};
export function timeline(anomaly, possible) {
  const p = !!possible;
  if (anomaly === 'dirty') return [
    { who: 2, t: 'BEGIN; UPDATE price: 500 → 650  (not committed)' },
    { who: 1, t: 'SELECT price', r: p ? '650' : '500', bad: p },
    { who: 2, t: 'ROLLBACK  (the price was never 650)' },
    { who: 1, t: p ? 'Charges the customer 650' : 'Charges the customer 500', bad: p },
  ];
  if (anomaly === 'nonrep') return [
    { who: 1, t: 'BEGIN; SELECT price', r: '500' },
    { who: 2, t: 'UPDATE price: 500 → 650; COMMIT' },
    { who: 1, t: 'SELECT price  (same row, same transaction)', r: p ? '650' : '500', bad: p },
    { who: 1, t: p ? 'Showed 500, charges 650' : 'Shows 500, charges 500', bad: p },
  ];
  if (anomaly === 'phantom') return [
    { who: 1, t: 'BEGIN; SELECT count(*) WHERE class = 7', r: '9' },
    { who: 2, t: 'INSERT a booking for class 7; COMMIT' },
    { who: 1, t: 'SELECT count(*) WHERE class = 7  (again)', r: p ? '10' : '9', bad: p },
    { who: 1, t: p ? 'A row appeared out of nowhere' : 'Sees one steady picture', bad: p },
  ];
  return [
    { who: 1, t: 'BEGIN; count doctors on call', r: '2' },
    { who: 2, t: 'BEGIN; count doctors on call', r: '2' },
    { who: 1, t: 'Two are on call, so I can go: on_call = false; COMMIT' },
    { who: 2, t: p ? 'Two are on call, so I can go: on_call = false; COMMIT' : 'on_call = false → ERROR 40001 or lock conflict: retry, sees only 1, stays', bad: p },
    { who: 0, t: p ? 'Nobody is on call' : 'One doctor is still on call', bad: p },
  ];
}

/** N buyers arrive at the same moment, each buying one item. 20 ms of work per attempt. */
export function buy(strategy, n, stock = 30, work = 20) {
  if (strategy === 'none') return { sold: n, left: stock - 1, attempts: n, last: work };
  if (strategy === 'atomic') return { sold: n, left: stock - n, attempts: n, last: n * 1 };
  if (strategy === 'pess') return { sold: n, left: stock - n, attempts: n, last: n * work };
  // optimistic: in each round exactly one save succeeds and everybody else tries again
  return { sold: n, left: stock - n, attempts: (n * (n + 1)) / 2, last: n * work };
}

/* ---------- joins ---------- */
export const CUSTOMERS = [{ id: 1, name: 'Asha' }, { id: 2, name: 'Ben' }, { id: 3, name: 'Chen' }];
export const ORDERS = [{ id: 101, cid: 1, amount: 250 }, { id: 102, cid: 1, amount: 400 }, { id: 103, cid: 2, amount: 500 }, { id: 104, cid: null, amount: 300 }];
export function join(type, filter = 'none') {
  const on = (c, o) => c.id === o.cid && (filter !== 'on' || o.amount > 300);
  let rows = [];
  if (type === 'cross') CUSTOMERS.forEach((c) => ORDERS.forEach((o) => rows.push({ c, o })));
  else {
    CUSTOMERS.forEach((c) => {
      const m = ORDERS.filter((o) => on(c, o));
      m.forEach((o) => rows.push({ c, o }));
      if (!m.length && ['left', 'full', 'anti'].includes(type)) rows.push({ c, o: null });
    });
    if (type === 'right' || type === 'full') ORDERS.filter((o) => !CUSTOMERS.some((c) => on(c, o))).forEach((o) => rows.push({ c: null, o }));
  }
  if (type === 'anti') rows = rows.filter((r) => !r.o);
  else if (filter === 'where') rows = rows.filter((r) => r.o && r.o.amount > 300);
  return rows;
}

/* ---------- grouping and windows ---------- */
export const STAFF = [
  { name: 'Ira', dept: 'Engineering', salary: 90 }, { name: 'Om', dept: 'Engineering', salary: 80 }, { name: 'Lea', dept: 'Engineering', salary: 80 }, { name: 'Raj', dept: 'Engineering', salary: 70 },
  { name: 'Max', dept: 'Sales', salary: 95 }, { name: 'Zoe', dept: 'Sales', salary: 60 }, { name: 'Kim', dept: 'Sales', salary: 55 },
];
export function windowed(fn) {
  const out = [];
  for (const dept of ['Engineering', 'Sales']) {
    const g = STAFF.filter((s) => s.dept === dept).sort((a, b) => b.salary - a.salary);
    let run = 0;
    g.forEach((s, i) => {
      run += s.salary;
      const value = fn === 'row' ? i + 1
        : fn === 'rank' ? g.findIndex((x) => x.salary === s.salary) + 1
          : fn === 'dense' ? new Set(g.filter((x) => x.salary >= s.salary).map((x) => x.salary)).size
            : run;
      out.push({ ...s, value });
    });
  }
  return out;
}
export const grouped = () => ['Engineering', 'Sales'].map((dept) => {
  const s = STAFF.filter((x) => x.dept === dept).map((x) => x.salary);
  return { dept, people: s.length, avg: s.reduce((a, b) => a + b, 0) / s.length, max: Math.max(...s) };
});

/* ---------- choosing a database ---------- */
export const NEEDS = [
  { v: 'tx', l: 'Transactions across records', s: { rel: 3, doc: 1, wide: -2, kv: -1, graph: 1, search: -3 } },
  { v: 'adhoc', l: 'Questions will change over time', s: { rel: 3, doc: 1, wide: -3, kv: -3, graph: 1, search: 1 } },
  { v: 'write', l: 'Huge write volume', s: { rel: -1, doc: 1, wide: 3, kv: 2, graph: -2, search: -1 } },
  { v: 'key', l: 'Always looked up by key', s: { rel: 1, doc: 1, wide: 2, kv: 3, graph: -1, search: -1 } },
  { v: 'shape', l: 'Every record has different fields', s: { rel: 0, doc: 3, wide: 1, kv: 1, graph: 0, search: 1 } },
  { v: 'hops', l: 'Many-hop relationships (friends of friends)', s: { rel: 0, doc: -1, wide: -3, kv: -3, graph: 4, search: -2 } },
  { v: 'text', l: 'Text search with typos and ranking', s: { rel: 0, doc: 0, wide: -2, kv: -2, graph: -1, search: 4 } },
];
export const STORES = {
  rel: { l: 'Relational', eg: 'PostgreSQL, MySQL' }, doc: { l: 'Document', eg: 'MongoDB' }, wide: { l: 'Wide-column', eg: 'Cassandra, ScyllaDB' },
  kv: { l: 'Key-value', eg: 'Redis, DynamoDB' }, graph: { l: 'Graph', eg: 'Neo4j' }, search: { l: 'Search engine', eg: 'Elasticsearch' },
};
export const choose = (on) => Object.entries(STORES)
  .map(([v, s]) => ({ v, ...s, score: NEEDS.filter((n) => on[n.v]).reduce((a, n) => a + n.s[v], v === 'rel' ? 1 : 0) }))
  .sort((a, b) => b.score - a.score);
