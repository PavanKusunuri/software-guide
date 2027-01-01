/* Pure logic of the gapFill simulators, so that tests can hold them to what the lessons say. */

/* ---------- Java HashMap (Java 8 and later) ---------- */
export const javaHash = (s) => { let h = 0; for (let i = 0; i < s.length; i += 1) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; };
const spread = (h) => h ^ (h >>> 16);
export const bucketOf = (hash, cap) => spread(hash) & (cap - 1);
export const emptyMap = { cap: 16, entries: [], msg: null };
/* An entry keeps the hash it had when it was put in, exactly like HashMap.Node. */
export function mapPut(m, key, constant) {
  const hash = constant ? 1 : javaHash(key); const b = bucketOf(hash, m.cap);
  const old = m.entries.find((e) => e.hash === hash && e.key === key);
  if (old) return { ...m, msg: { tone: '', text: `“${key}” was already there: same hash, and \`equals\` says yes. Only the value is replaced.` } };
  const same = m.entries.filter((e) => bucketOf(e.hash, m.cap) === b).length;
  let next = { ...m, entries: [...m.entries, { key, hash, stored: key }] };
  let text = same ? `“${key}” goes to bucket ${b}, which already holds ${same}. That is a **collision**: both stay.` : `“${key}” goes to the empty bucket ${b}.`;
  if (next.entries.length > next.cap * 0.75) { next = { ...next, cap: next.cap * 2 }; text += ` More than 75% full, so the map **grows to ${next.cap} buckets** and spreads everything again.`; }
  return { ...next, msg: { tone: same ? 'warn' : 'ok', text } };
}
export function mapGet(m, key, constant) {
  const hash = constant ? 1 : javaHash(key); const b = bucketOf(hash, m.cap); let steps = 0;
  for (const e of m.entries.filter((x) => bucketOf(x.hash, m.cap) === b)) { steps += 1; if (e.hash === hash && e.key === key) return { found: true, b, steps }; }
  return { found: false, b, steps };
}
/* Changes a field of a key object that is already inside the map. */
export const mapMutate = (m, from, to) => ({ ...m, entries: m.entries.map((e) => (e.key === from ? { ...e, key: to } : e)) });

/* ---------- threads or processes ---------- */
export function workers({ kind, n, cores, io }) {
  const need = io ? 0.1 : 1; const busy = Math.min(cores, n * need);
  return { speed: busy / need, cpu: busy / cores, mem: kind === 'thread' ? 40 + n * 2 : n * 40 };
}

/* ---------- TCP or UDP, one packet every `gap` ms ---------- */
export function packets(lost, rtt, n = 8, gap = 20) {
  const one = rtt / 2;
  const rows = Array.from({ length: n }, (_, i) => ({ n: i + 1, sent: i * gap, lost: lost.includes(i + 1) }));
  const arrive = rows.map((p) => {
    if (!p.lost) return p.sent + one;
    const later = rows.filter((q) => q.n > p.n && !q.lost);          // three duplicate ACKs start a fast retransmit
    return (later.length >= 3 ? later[2].sent + rtt : p.sent + rtt + 200) + one;
  });
  let max = 0;
  return rows.map((p, i) => { max = Math.max(max, arrive[i]); return { ...p, arrive: arrive[i], tcp: max, udp: p.lost ? null : p.sent + one }; });
}

/* ---------- normal forms: the same three orders in four designs ---------- */
const T = (name, head, rows) => ({ name, head, rows });
const CUST = T('customers', ['customer', 'city'], [['Maya', 'Delhi'], ['Sam', 'Goa']]);
const ITEMS = T('order_items', ['order', 'product', 'qty'], [['101', 'Pen', '2'], ['101', 'Book', '1'], ['102', 'Lamp', '1'], ['103', 'Pen', '5']]);
const PROD = T('products', ['product', 'price'], [['Pen', '10'], ['Book', '90'], ['Lamp', '400']]);
export const FORMS = [
  { l: 'One table', say: 'Several values share one cell: `Pen 10 ×2, Book 90 ×1`. You cannot sum, search or protect them. This is not even 1NF.', tables: [T('orders', ['order', 'customer', 'city', 'items'], [['101', 'Maya', 'Delhi', 'Pen 10 ×2, Book 90 ×1'], ['102', 'Maya', 'Delhi', 'Lamp 400 ×1'], ['103', 'Sam', 'Goa', 'Pen 10 ×5']])] },
  { l: '1NF', say: '**One value in each cell.** The key is now (order, product). But customer, city and price are repeated on many rows.', tables: [T('order_items', ['order', 'product', 'qty', 'price', 'customer', 'city'], [['101', 'Pen', '2', '10', 'Maya', 'Delhi'], ['101', 'Book', '1', '90', 'Maya', 'Delhi'], ['102', 'Lamp', '1', '400', 'Maya', 'Delhi'], ['103', 'Pen', '5', '10', 'Sam', 'Goa']])] },
  { l: '2NF', say: '**Every column depends on the whole key.** The price depends only on the product, and the customer only on the order, so both move out. The city still depends on the customer, not on the order.', tables: [T('orders', ['order', 'customer', 'city'], [['101', 'Maya', 'Delhi'], ['102', 'Maya', 'Delhi'], ['103', 'Sam', 'Goa']]), ITEMS, PROD] },
  { l: '3NF', say: '**Columns depend on nothing but the key.** The city moves to the customer. Every fact now has one place.', tables: [CUST, T('orders', ['order', 'customer'], [['101', 'Maya'], ['102', 'Maya'], ['103', 'Sam']]), ITEMS, PROD] },
];
export const count = (f, v) => f.tables.reduce((a, t) => a + t.rows.filter((r) => r.includes(v)).length, 0);
/* Delete order 102. Is the price of the lamp still known anywhere? */
export const withoutOrder = (f, id) => f.tables.map((t) => ({ ...t, rows: t.head[0] === 'order' ? t.rows.filter((r) => r[0] !== id) : t.rows }));
export const knowsPrice = (tables, price) => tables.some((t) => t.rows.some((r) => r.some((c) => c.includes(price))));

/* ---------- a chat fills the context window ---------- */
export const TURN = 600; export const SYSTEM = 1000; export const QUESTION = 100; export const SUMMARY = 400; export const KEEP = 4;
/* Input tokens of turn t (1, 2, 3 …). Each earlier turn added one question and one answer. */
export function inputTokens(t, docs, strategy) {
  const before = t - 1;
  const history = strategy === 'all' || before <= KEEP ? before * TURN : KEEP * TURN + (strategy === 'summary' ? SUMMARY : 0);
  return SYSTEM + docs + history + QUESTION;
}
export const chatTotal = (turns, docs, strategy) => Array.from({ length: turns }, (_, i) => inputTokens(i + 1, docs, strategy)).reduce((a, b) => a + b, 0);

/* ---------- code review ---------- */
export const DIFF = [
  "app.get('/orders/:id', async (req, res) => {",
  '  const order = await db.one(',
  '    `SELECT * FROM orders WHERE id = ${req.params.id}`);',
  '  const itms = [];',
  '  for (const id of order.itemIds) {',
  "    itms.push(await db.one('SELECT * FROM items WHERE id = $1', [id]));",
  '  }',
  '  let total = 0;',
  '  for (let i = 0; i <= itms.length; i++) {',
  '    total += itms[i].price * itms[i].qty;',
  '  }',
  '  res.json({ order, itms, total });',
  '});',
];
export const LEVELS = { must: 'Must fix', should: 'Should fix', nit: 'Small remark' };
/* `lines` are 1-based. A finding can be reported from any of its lines. */
export const FINDINGS = [
  { id: 'sqli', level: 'must', lines: [3], t: 'SQL injection', d: 'The id from the URL becomes part of the SQL text. Use a parameter: `WHERE id = $1`.' },
  { id: 'owner', level: 'must', lines: [1, 2], t: 'No owner check', d: 'Any user can read any order by changing the number in the URL. Also compare `order.user_id` with the logged-in user.' },
  { id: 'off', level: 'must', lines: [9, 10], t: 'One step too far', d: '`i <= itms.length` reads one element after the last. It is `undefined`, so every request crashes. Use `<`, or `for … of`.' },
  { id: 'n1', level: 'should', lines: [5, 6], t: 'A query in a loop', d: 'An order with 50 items makes 50 queries, one after another. Load them together: `WHERE id = ANY($1)`.' },
  { id: 'name', level: 'nit', lines: [4], t: 'Unclear name', d: '`itms` saves one letter. Call it `items`.' },
];
export const findingAt = (line) => FINDINGS.find((f) => f.lines.includes(line));

/* ---------- questions about your own project ---------- */
export const ALWAYS = ['What was your own part?', 'What was the hardest decision, and what did it cost?', 'What breaks first with ten times more users?', 'How did you know that it worked?', 'What would you do differently today?'];
export const TECH = [
  { id: 'sql', l: 'A relational database', q: ['Draw the main tables. Why this way?', 'Which index did you add, and for which query?', 'Where do you need a transaction?'], to: ['cs', 'normalisation', 'Schema design'] },
  { id: 'nosql', l: 'A NoSQL database', q: ['Which access pattern made you choose it?', 'What is the partition key, and can it become hot?', 'What did you give up?'], to: ['playbook', 'sql-vs-nosql', 'SQL vs NoSQL'] },
  { id: 'cache', l: 'A cache such as Redis', q: ['How does old data get out of it?', 'What happens when the cache is down?', 'Did you try an index first?'], to: ['playbook', 'cache-policies', 'Cache policies'] },
  { id: 'queue', l: 'A queue or background jobs', q: ['What if a job runs twice?', 'What if a job fails every time?', 'How do you notice that the queue is growing?'], to: ['playbook', 'queues', 'Queues'] },
  { id: 'micro', l: 'Microservices', q: ['Why not one application?', 'How does data stay consistent between services?', 'What happens when one service is slow?'], to: ['playbook', 'circuit-breaker', 'Circuit breaker'] },
  { id: 'pay', l: 'Payments or orders', q: ['The user clicks twice. What happens?', 'The payment works, then your server crashes. What now?'], to: ['cs', 'tx-money-transfer', 'Transfer money correctly'] },
  { id: 'live', l: 'Live updates', q: ['How does a message reach a user on another server?', 'What does a client miss while it is offline?'], to: ['cs', 'websockets-sse', 'WebSocket, SSE and polling'] },
  { id: 'react', l: 'React', q: ['Where does the state live, and why there?', 'Which page was slow, and how did you find the reason?'], to: ['frontend', 'react-rendering', 'React rendering'] },
  { id: 'k8s', l: 'Docker or Kubernetes', q: ['What happens to running requests during a deployment?', 'How did you choose the memory limit?'], to: ['foundations', 'containers-k8s', 'Docker and Kubernetes'] },
  { id: 'ai', l: 'A feature with a language model', q: ['How do you measure whether the answers are good?', 'What stops a user from giving it new instructions?', 'What does one request cost?'], to: ['foundations', 'llm-basics', 'Language models'] },
];
