/* Real-time questions, fourth batch: databases and caching. */
export const DATA4 = [
  {
    id: 'db-cpu-100', icon: '🌡️', short: 'The database is at 100% CPU',
    q: 'PostgreSQL has been at 100% CPU for ten minutes, and the application is timing out. What do you do, in which order?',
    testing: 'Whether you can relieve the one component you **cannot simply restart**, without making it worse.',
    say: "First I look at what is running right now, in `pg_stat_activity`, with the oldest queries on top. Either I see one monster, such as a report, or many copies of the same query. A single report I cancel with `pg_cancel_backend`, after a quick look at what it is. If it is many copies, a feature is responsible, and I turn it off or limit it. When the pressure is gone, I look for the cause: a new query without an index, an empty cache, or old statistics that led to a bad plan. I avoid a restart, because it is a full outage, the cache in memory is lost, and the same queries come back at once.",
    plain: 'The kitchen is overloaded. You could throw everyone out and start again, but then the ovens are cold and the same guests are back. Better look at the orders: is it one wedding cake, or forty people ordering the same slow dish? Take that one off the menu for today.',
    deep: [
      { t: 'Cancel or terminate', d: '`pg_cancel_backend` ends only the query. `pg_terminate_backend` closes the connection. Always try the first one first. With a long write, the rollback may take time as well.' },
      { t: 'CPU high or everything waiting', d: 'If many rows show `wait_event_type = Lock`, the problem is a **blocker**, not computing power. `pg_blocking_pids(pid)` shows who it is.' },
      { t: 'Find the most expensive query', d: '`pg_stat_statements`, sorted by *total* time. A 5 ms query that runs 20,000 times per second is worse than a 10-second report once a day.' },
      { t: 'Then protect yourself', d: 'A `statement_timeout` for the application user, reports on a read replica, and an alert at 70%, not at 100%.' },
    ],
    code: { title: 'Look first, then act', lang: 'sql', src: `-- What is running, for how long, and what is it waiting for?
SELECT pid, now() - query_start AS runtime, state, wait_event_type,
       pg_blocking_pids(pid) AS blocked_by, left(query, 80) AS query
FROM pg_stat_activity
WHERE state <> 'idle' AND pid <> pg_backend_pid()
ORDER BY query_start;

SELECT pg_cancel_backend(4711);          -- only this query

-- Which queries cost the most in total? (extension pg_stat_statements)
SELECT calls, round(total_exec_time) AS total_ms, round(mean_exec_time::numeric, 2) AS avg_ms,
       left(query, 80) AS query
FROM pg_stat_statements ORDER BY total_exec_time DESC LIMIT 10;

-- So that it cannot happen again
ALTER ROLE app_user SET statement_timeout = '5s';` },
    weak: '“I choose a larger instance.” The change takes minutes with a short outage, and a query without an index will fill that one too.',
    strong: 'You **relieve first, with the smallest step**, tell CPU from locks, and end with a protection.',
    follow: [
      { q: 'A new index would help. Can you create it now, under full load?', a: 'With `CREATE INDEX CONCURRENTLY` it does not block writes, but it reads the whole table and adds load. So I first turn off the query that causes the trouble, and then build the index in peace.' },
      { q: 'Traffic has really doubled. What now?', a: 'Then, in this order: cache frequent reads, improve the most expensive queries, move reads to a replica, choose a larger machine. Dividing the data comes last, because it makes everything else harder.' },
    ],
  },
  {
    id: 'index-not-used', icon: '🗂️', short: 'There is an index, but it is slow anyway',
    q: 'A query filters by email, and there is an index on email. It still takes 3 seconds. Give me the possible reasons.',
    testing: 'Whether you read the **query plan** and know how an index is built, instead of adding a second one.',
    say: "I start with EXPLAIN ANALYZE to see what really happens. If it says Seq Scan, the index is not being used, and there are a few typical reasons. The query changes the column, for example `lower(email)`, but the index contains the original. The search starts with a wildcard, `LIKE '%gmail.com'`. The types do not match. Or the column is second in a combined index, and I do not filter by the first one. Sometimes the database is right: if half of the table matches, reading everything is faster. And sometimes the statistics are old, then ANALYZE helps. So the plan tells me which of these it is.",
    plain: 'A phone book is sorted by surname. Searching for “Miller” takes seconds. Searching for “everyone whose name *ends* in -er” or “everyone called Anna” means reading the whole book, although it is perfectly sorted.',
    deep: [
      { t: 'A function on the column', d: '`WHERE lower(email) = …` needs an index on `lower(email)`. `WHERE date(created_at) = …` is better written as a range: from midnight to midnight.' },
      { t: 'Order in a combined index', d: 'An index on `(customer_id, created_at)` helps for customer, and for customer with date. It hardly helps for the date alone. Put equality first, then the range.' },
      { t: 'Few different values', d: 'With `status = \'active\'` for 90% of rows, the index is useless. A **partial index** only for the rare case is small and fast.' },
      { t: 'Estimate and reality', d: 'If the plan expects 10 rows and gets 500,000, the choice was made with wrong numbers. Run `ANALYZE`, and look at this difference first in every plan.' },
      { t: 'Index used, still slow', d: 'Then perhaps it finds 200,000 rows and fetches each from the table. A covering index with `INCLUDE` or a smaller result helps.' },
    ],
    code: { title: 'Read the plan, then build the right index', lang: 'sql', src: `EXPLAIN (ANALYZE, BUFFERS)
SELECT id, name FROM users WHERE lower(email) = 'asha@example.com';
-- Seq Scan on users ... rows=1 ... Rows Removed by Filter: 4999999

-- The index must contain what the query asks for
CREATE INDEX CONCURRENTLY users_email_lower ON users (lower(email));

-- Not: WHERE date(created_at) = '2026-05-01'
SELECT count(*) FROM orders
WHERE created_at >= '2026-05-01' AND created_at < '2026-05-02';

-- Only the few open orders, not the millions of finished ones
CREATE INDEX CONCURRENTLY orders_open ON orders (created_at) WHERE status = 'open';` },
    weak: '“I add another index.” Every index makes writes slower and uses memory. And if the reason is `lower()`, a second one on the same column changes nothing.',
    strong: 'You let the **plan** decide, and can explain why the database sometimes ignores an index on purpose.',
    follow: [
      { q: 'Fast on your machine, slow in production. Why?', a: 'With 1,000 rows, everything is fast. The database also chooses different plans for small tables. I test with a realistic amount of data, or look at the plan in production, on a replica if possible.' },
      { q: 'How do you find indexes that nobody needs?', a: '`pg_stat_user_indexes` shows how often each was used. If `idx_scan` is zero over several weeks, including the end of a month, and it does not enforce uniqueness, I delete it. I also check the replicas, because they count separately.' },
    ],
  },
  {
    id: 'db-deadlock', icon: '🔐', short: '“Deadlock detected” in the logs',
    q: 'A few times a day, transfers between accounts fail with “deadlock detected”. Explain how that happens and how you prevent it.',
    testing: 'Whether you can explain the **circle of waiting**, and know that the solution is an order, not a longer timeout.',
    say: "Two transactions each hold something that the other needs. Asha sends money to Ben and locks her account first, then wants Ben’s. At the same moment Ben sends money to Asha and has already locked his. Both wait for each other for ever. The database notices the circle and cancels one. The solution is a fixed order: I always lock the account with the smaller ID first, no matter who is sending. Then the second one waits right at the start, and no circle can form. In addition, I keep transactions short, never call another service inside one, and repeat a transaction that was cancelled, because the database has undone it completely.",
    plain: 'Two people meet in the kitchen. One holds the knife and wants the board, the other holds the board and wants the knife. Both wait politely, for ever. With the house rule “knife first, then board”, the second person has nothing in their hands yet and simply waits.',
    deep: [
      { t: 'Deadlock or just waiting', d: 'If B waits for A and A finishes at some point, that is a normal lock. A deadlock is a **circle** that never ends by itself.' },
      { t: 'The database helps', d: 'PostgreSQL checks after one second and ends one transaction with error `40P01`. In MySQL it is error 1213. Nothing is half done.' },
      { t: 'Where they hide', d: 'In `UPDATE … WHERE id IN (…)` on many rows, since each query may take another order. In foreign keys, which lock the parent row. And in a missing index in MySQL, where many more rows are locked.' },
      { t: 'Repeat correctly', d: 'Always repeat the **whole** transaction from the beginning, two or three times with a small random delay. And do no external action inside it, such as sending an email.' },
    ],
    flow: ['A locks account 1', 'B locks account 2', 'A waits for 2', 'B waits for 1', 'Circle: one is cancelled'],
    code: { title: 'Always lock in the same order', lang: 'js', src: `async function transfer(from, to, cents) {
  if (from === to || !Number.isInteger(cents) || cents <= 0) throw new Error('invalid transfer');
  return db.transaction(async (tx) => {
    // ORDER BY id: everyone takes the smaller account first
    const { rows } = await tx.query(
      'SELECT id, balance FROM accounts WHERE id = ANY($1) ORDER BY id FOR UPDATE', [[from, to]]);
    if (rows.length !== 2) throw new Error('account not found');
    if (Number(rows.find((r) => Number(r.id) === from).balance) < cents) throw new Error('not enough money');

    await tx.query('UPDATE accounts SET balance = balance - $1 WHERE id = $2', [cents, from]);
    await tx.query('UPDATE accounts SET balance = balance + $1 WHERE id = $2', [cents, to]);
  });
}

async function withRetry(fn, tries = 3) {
  for (let i = 1; ; i++) {
    try { return await fn(); } catch (e) {
      if (e.code !== '40P01' || i === tries) throw e;            // only deadlocks
      await new Promise((r) => setTimeout(r, Math.random() * 50 * i));
    }
  }
}` },
    weak: '“I increase the lock timeout.” They would then wait longer for something that never comes.',
    strong: 'You draw the circle, solve it with a **fixed order**, and repeat the whole transaction as a safety net.',
    follow: [
      { q: 'How do you find out which two queries were involved?', a: 'PostgreSQL writes both into the server log: which process waited for what, and the statements. With `log_lock_waits` turned on, I also see long waiting that did not become a deadlock.' },
      { q: 'Could you do it without SELECT … FOR UPDATE?', a: 'For one account, yes: `UPDATE … SET balance = balance - 100 WHERE id = 1 AND balance >= 100`, and check whether a row was changed. With two accounts, the order still matters, because each UPDATE locks its row until the end.' },
    ],
  },
  {
    id: 'read-replica-stale', icon: '🕰️', short: 'Saved, but the old value is still shown',
    q: 'Since you added a read replica, users save their profile and then see the old data. After a refresh it is correct. What is going on?',
    testing: 'Whether you know **replication lag**, and can solve it where it hurts instead of sending all reads back to the main database.',
    say: "The write goes to the primary, the next read goes to a replica, and the replica is a moment behind. Usually only milliseconds, but the page reloads faster than that. For most data nobody notices. The problem is only the user who has just changed something themselves: they expect to see their own change. So I solve exactly that. The simplest thing is to return the new data directly in the response to the save, and use it. Or, after a write, I send this user’s reads to the primary for a few seconds. And I never use a replica for decisions such as “is there enough money”, because an old value there causes real damage.",
    plain: 'You change your address at the head office. The branch gets the update by post. If you walk straight over to the branch, they still have the old one. They are not wrong, only later. So keep your receipt with the new address, or ask at the head office today.',
    deep: [
      { t: 'Why it is behind', d: 'With asynchronous replication, the primary does not wait. This keeps writes fast. Large updates, long queries on the replica or a weak machine turn milliseconds into minutes.' },
      { t: '“Read your own writes”', d: 'That is the name of the guarantee you need. Not everybody has to see everything at once, but each user has to see their own changes.' },
      { t: 'Three ways', d: 'Return the saved data. Send this user to the primary for a few seconds. Or remember the position in the log and wait until the replica has reached it.' },
      { t: 'What never belongs on a replica', d: 'Balances, stock, permissions, and any read whose result you then write back.' },
      { t: 'Watch it', d: 'Measure the lag and alert at, for example, 5 seconds. If a replica is too far behind, take it out until it has caught up.' },
    ],
    code: { title: 'After a write: this user reads from the primary', lang: 'js', src: `const STICKY_MS = 5_000;      // clearly longer than the usual lag

// In a signed cookie, so that it also works with several servers
export function markWrite(res) {
  res.cookie('wrote_at', Date.now(), { maxAge: STICKY_MS, httpOnly: true, secure: true, signed: true });
}

export function readDb(req) {
  const wroteAt = Number(req.signedCookies.wrote_at || 0);
  return Date.now() - wroteAt < STICKY_MS ? primary : replica;
}

app.put('/profile', async (req, res) => {
  const { rows } = await primary.query(
    'UPDATE users SET name = $1 WHERE id = $2 RETURNING id, name', [req.body.name, req.user.id]);
  markWrite(res);
  res.json(rows[0]);          // the client can use this at once and needs no second read
});` },
    weak: '“I wait one second before I reload.” It feels slow, and on a bad day the lag is three seconds.',
    strong: 'You name the guarantee, solve it **only for the user who wrote**, and know which reads belong on the primary.',
    follow: [
      { q: 'Why not replicate synchronously?', a: 'Then each write waits for the replica, and if it fails, writing may stop altogether. I would use it to avoid losing data in a failover, with one of several replicas, and not to solve a display problem.' },
      { q: 'The primary fails, and the replica takes over. Is anything lost?', a: 'Possibly the last moments that had not been copied yet. The business has to know how much loss is acceptable. If the answer is “none”, we need synchronous replication for that and accept slower writes.' },
    ],
  },
  {
    id: 'n-plus-one', icon: '🪜', short: '101 queries for one page',
    q: 'A list with 100 orders takes 2 seconds. Every single query in the log takes only 5 ms or less. Where does the time go?',
    testing: 'Whether you look at the **number** of queries and not just at the slowest one.',
    say: "That smells of N+1. The code loads 100 orders with one query, and then loads the customer for each order separately. So 101 queries. Each is fast, but each also travels to the database and back, and they run one after the other. An ORM does this quietly: `order.customer` in a loop looks like a simple property. I count the queries per request, and one number is enough to prove it. The solution is to load everything with one join, or with a second query using `WHERE id IN (…)`. And I add a test that fails if this page needs more than, say, five queries, because this mistake always comes back.",
    plain: 'You need 100 things from the supermarket and drive there 100 times, each time for one thing. Every single trip is quick. A faster car does not help much. A shopping list does.',
    deep: [
      { t: 'Why nobody notices it', d: 'With 5 test rows it is 6 queries. And a log that only shows “slow” queries stays empty, because none of them is slow.' },
      { t: 'Join or second query', d: 'A join is good for one-to-one: order and customer. For one-to-many, such as order lines, it multiplies the rows. Then a second query with `IN` is better.' },
      { t: 'In the ORM', d: 'Prisma: `include`. TypeORM: `relations`. Django: `select_related` and `prefetch_related`. Hibernate: `JOIN FETCH` or entity graphs.' },
      { t: 'In GraphQL', d: 'Each field has its own resolver, so N+1 happens almost automatically. **DataLoader** collects all IDs of one moment and loads them together.' },
      { t: 'Also between services', d: '100 HTTP calls to the customer service are the same mistake, only 10 times slower. There you need an endpoint that accepts a list of IDs.' },
    ],
    code: { title: 'From 101 queries to 2', lang: 'js', src: `// 1 + 100 queries, one after the other
const orders = await db.query('SELECT * FROM orders ORDER BY id DESC LIMIT 100');
for (const o of orders) {
  o.customer = (await db.query('SELECT * FROM customers WHERE id = $1', [o.customer_id]))[0];
}

// 2 queries, no matter how long the list is
async function withCustomers(orders) {
  const ids = [...new Set(orders.map((o) => o.customer_id))];
  const customers = await db.query('SELECT id, name FROM customers WHERE id = ANY($1)', [ids]);
  const byId = new Map(customers.map((c) => [c.id, c]));
  return orders.map((o) => ({ ...o, customer: byId.get(o.customer_id) }));
}` },
    weak: '“I cache the customers in Redis.” Then you have 100 trips to Redis instead of 100 trips to the database.',
    strong: 'You **count the queries**, can explain when a join is wrong, and prevent it with a test.',
    follow: [
      { q: 'Could you simply run the 100 queries in parallel?', a: 'It is faster for one user, but it takes the whole connection pool for a single page. With 20 users at once, everyone waits. Fewer queries is the better direction.' },
      { q: 'The IN list has 50,000 IDs. Is that still good?', a: 'No, but the real question is why a page needs 50,000 orders. I would add pagination. For an export I work in blocks of, say, 1,000, or let the database do the join and read the result as a stream.' },
    ],
  },
  {
    id: 'stale-cache-price', icon: '🏷️', short: 'The cache shows the old price',
    q: 'The price was changed an hour ago, but some customers still see the old one, and some orders were even placed at the old price. What went wrong, and how do you design it properly?',
    testing: 'Whether you know that a cache is a **copy that may be old**, and where an old value is not acceptable.',
    say: "Two mistakes. The smaller one: the cache was not cleared when the price changed. The bigger one: checkout trusted a cached price. For display, an old price for a minute is acceptable. For charging, never. So checkout always reads the price from the database, and if it has changed, the customer is asked again. For the display, I delete the cache entry right after the database change, and also give every entry a short lifetime, as a safety net in case the deletion is lost. And I list all layers, because it may be in Redis, in the CDN and in the browser, and I can no longer reach the browser once it has been told to keep something for an hour.",
    plain: 'You photograph the price list so you do not have to walk to it every time. That is practical, but the photo does not change when the list does. You can use the photo to browse. At the till, the real list counts.',
    deep: [
      { t: 'Change the database first, then delete', d: 'The other way round, another request can load the *old* value into the cache between the two steps, and there it stays.' },
      { t: 'Delete instead of overwrite', d: 'If two changes happen at once, the older value might be written last. Deleting is simpler: the next read fetches the correct value.' },
      { t: 'A lifetime for every entry', d: 'The deletion can fail, someone changes the database by hand, or an import forgets the cache. A lifetime of 60 seconds limits every such mistake to 60 seconds.' },
      { t: 'All layers', d: 'Browser, CDN, Redis, memory of each server. In the browser use `no-cache`, so that it asks each time. In the CDN use a short time or delete by tag.' },
    ],
    flow: ['Price changed in the DB', 'Delete Redis key', 'Purge the CDN tag', 'Next read refills', 'Checkout always reads the DB'],
    code: { title: 'For display from the cache, for money from the database', lang: 'js', src: `export async function getProduct(id) {                    // display
  const hit = await redis.get(\`product:\${id}\`);
  if (hit) return JSON.parse(hit);
  const product = await db.one('SELECT id, name, price_cents FROM products WHERE id = $1', [id]);
  await redis.set(\`product:\${id}\`, JSON.stringify(product), 'EX', 60);
  return product;
}

export async function setPrice(id, cents) {               // change
  await db.query('UPDATE products SET price_cents = $1 WHERE id = $2', [cents, id]);
  await redis.del(\`product:\${id}\`);                       // after the commit
}

export async function placeOrder(tx, { productId, seenPrice }) {   // money
  const { price_cents } = await tx.one('SELECT price_cents FROM products WHERE id = $1', [productId]);
  if (price_cents !== seenPrice) throw new Conflict('The price has changed. Please confirm.');
  return tx.one('INSERT INTO orders (product_id, price_cents) VALUES ($1, $2) RETURNING id',
    [productId, price_cents]);
}` },
    weak: '“I clear the whole cache when something changes.” Then all requests hit the database at once, with every small change.',
    strong: 'You first ask **where an old value does harm**, and never let the cache decide about money.',
    follow: [
      { q: 'Even with “write, then delete”, an old value can remain. When?', a: 'A reader misses the cache and reads the old value from the database. Before it writes this to the cache, somebody changes the price and deletes the key. Then the reader writes the old value. It is rare, and the lifetime limits it. If that is not enough, I store a version and accept only newer ones.' },
      { q: 'What do you do about the orders at the old price?', a: 'That is not for me to decide alone. I give the business a list with the number and the difference in money. Usually the customer keeps the price they saw. Technically, I make sure that every order stores its own price and not only the product ID.' },
    ],
  },
];
