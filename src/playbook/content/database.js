export const DATABASE = [
  {
    id: 'indexes', n: 9, icon: '🔎', title: 'Indexes',
    tagline: "A sorted shortcut so the database doesn't read every row.",
    problem: "`WHERE email = ?` was instant with 1,000 users. At 10 million it takes seconds and your database CPU looks like a wall. The database is reading every single row just to find one.",
    idea: [
      "An **index** is a separate, sorted structure — usually a **B-tree** — that maps column values to the location of rows. Instead of scanning the whole table (O(n)), the database walks a tree three or four levels deep (O(log n)). Ten million rows or ten billion: still a handful of page reads.",
      "Indexes are not free. Every `INSERT`/`UPDATE`/`DELETE` must also maintain each index, and indexes use disk and memory. So index what you **filter, join and sort on**, not everything. A **composite index** on `(country, city)` follows the **leftmost-prefix rule**: it helps `WHERE country = ?` and `country = ? AND city = ?`, but it cannot seek straight to `WHERE city = ?` alone. (Newer engines such as PostgreSQL 18 and MySQL 8 can sometimes “skip scan” when the first column has few distinct values.)",
      "An index can exist and still go unused. Queries must be **sargable**: wrapping the column in a function (`LOWER(email)`), a leading wildcard (`LIKE '%x'`), or a type mismatch hides the sorted order from the planner (unless you index the expression itself). Low-selectivity columns (e.g. a boolean) rarely benefit. Always check the plan with `EXPLAIN ANALYZE`.",
    ],
    steps: [
      { t: 'Find the slow query', d: 'Use slow-query logs or pg_stat_statements; measure, don’t guess.' },
      { t: 'Read the plan', d: 'EXPLAIN ANALYZE: “Seq Scan” over a big table with a selective filter is the classic red flag. It really runs the query, so take care with writes.' },
      { t: 'Create the matching index', d: 'Column order matters: equality columns first, then range/sort columns.' },
      { t: 'Verify and watch the cost', d: 'Confirm the plan changed; keep an eye on write latency and index size.' },
    ],
    tryIt: ['Pick “email =” with 10M rows: note the time, then tick the email index.', 'Pick “LOWER(email)” with the index on — why is it still slow?', 'Pick “ORDER BY” and add the created index: a sort disappears.', 'Tick all three indexes and look at the INSERT cost stat.'],
    terms: [
      { t: 'B-tree', d: 'Balanced sorted tree; the default index type in most databases.' },
      { t: 'Selectivity', d: 'How few rows a filter matches. Highly selective = great index candidate.' },
      { t: 'Covering index', d: 'An index containing every column the query needs, so the table isn’t touched at all.' },
    ],
    use: ['Columns in WHERE, JOIN ON, and ORDER BY of frequent queries.', 'Foreign keys (not always indexed automatically).', 'Unique constraints (emails, usernames).'],
    watch: ['Too many indexes slow writes and bloat storage.', 'Functions or implicit casts on indexed columns disable them.', 'Creating an index on a huge live table can lock it — use CONCURRENTLY (Postgres) or online DDL.'],
    code: { title: 'PostgreSQL: create and verify an index', lang: 'sql', src: `-- Composite index for: WHERE user_id = ? ORDER BY created_at DESC
CREATE INDEX CONCURRENTLY idx_orders_user_created
  ON orders (user_id, created_at DESC);

EXPLAIN ANALYZE
SELECT * FROM orders
WHERE user_id = 42
ORDER BY created_at DESC
LIMIT 20;
-- Want: "Index Scan using idx_orders_user_created"
-- Red flag: "Seq Scan on orders"` },
    real: 'Missing indexes are one of the most common causes of production slowdowns; a one-line index can turn a scan of millions of rows into a few page reads.',
    quiz: { q: 'You have an index on (country, city). Which query can NOT use it efficiently?', options: ['WHERE city = \'Pune\'', 'WHERE country = \'IN\' AND city = \'Pune\'', 'WHERE country = \'IN\' ORDER BY city'], answer: 0, why: 'The index is sorted by country first. Without a country condition, the database cannot jump to a position — the leftmost-prefix rule.', notes: ['', 'This uses both columns of the index, which is the best case.', 'Rows for one country are already sorted by city, so the index helps twice.'] },
  },
  {
    id: 'connection-pooling', n: 10, icon: '🔌', title: 'Connection pooling',
    tagline: 'Reuse expensive database connections.',
    problem: "Opening a database connection costs a TCP + TLS + authentication handshake (tens of ms) and a process or thread on the server (a few MB in Postgres). A busy API that opens one per request wastes time and slams into `max_connections`, producing “too many connections” errors.",
    idea: [
      "A **connection pool** keeps a set of connections open. A request **borrows** one, runs its queries and **returns** it. You pay the handshake once, and the database sees a small, stable number of connections no matter how spiky the traffic.",
      "**Sizing is counter-intuitive**: a database can only do real work on about as many queries at once as it has CPU cores and disks. Dozens of connections per app instance is usually too many. A decent starting point, per app instance, is `queries per second × average query time` (Little’s Law), plus headroom: 500 queries/s × 0.02 s = 10 busy connections. Then load-test.",
      "The number that really matters is the **total**: instances × pool size must fit under the database’s `max_connections` (minus admin and replication needs). With many instances or serverless functions, put a pooler such as **PgBouncer** or **RDS Proxy** between apps and the database. Always release connections (in `finally`), set an acquire timeout, and watch for leaks.",
    ],
    steps: [
      { t: 'App starts, pool opens N connections', d: 'Or lazily up to a max, keeping some idle.' },
      { t: 'Request borrows a connection', d: 'If none is free it waits (up to a timeout) in the pool’s queue.' },
      { t: 'Query runs, connection is returned', d: 'It goes back to the pool, still open and authenticated.' },
      { t: 'Idle/broken connections are recycled', d: 'Health checks and max-lifetime settings keep the pool fresh.' },
    ],
    tryIt: ['“New connection per request” with traffic 250: see errors and higher latency.', 'Switch to Pool (size 10, 2 instances): the errors vanish.', 'Set instances to 8 and pool size to 10: 80 connections > 40 allowed — refused.', 'Shrink the pool to 2 at high traffic: requests queue and time out.'],
    terms: [
      { t: 'max_connections', d: 'The database’s hard limit on simultaneous client connections.' },
      { t: 'Little’s Law', d: 'Average concurrency = arrival rate × average time in system.' },
      { t: 'PgBouncer', d: 'Lightweight Postgres connection pooler that multiplexes many clients onto few server connections.' },
    ],
    use: ['Essentially every app that talks to a database.', 'Serverless / many-instance deployments (via an external pooler).'],
    watch: ['A leaked connection (never released) slowly starves the pool.', 'Autoscaling multiplies the pool: 50 pods × 20 = 1,000 connections.', 'Transaction-pooling modes break session features such as SET, LISTEN and session advisory locks. Prepared statements need PgBouncer 1.21+ with max_prepared_statements set.'],
    code: { title: 'node-postgres pool', lang: 'js', src: `import { Pool } from 'pg';

const pool = new Pool({
  max: 10,                        // per app instance: instances x 10 must fit the DB
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 2_000, // fail fast instead of queueing forever
});

// Simple queries borrow and return automatically
export const query = (text, params) => pool.query(text, params);

// Manual checkout: ALWAYS release
const client = await pool.connect();
try {
  await client.query('BEGIN');
  /* ...work... */
  await client.query('COMMIT');
} catch (e) { await client.query('ROLLBACK'); throw e; }
finally { client.release(); }` },
    real: 'The HikariCP project’s “About Pool Sizing” page famously shows that a small pool outperforms a huge one. Postgres users commonly deploy PgBouncer in front of the database.',
    quiz: { q: '20 app instances each have a pool of 20 connections. The database allows 100. What happens?', options: ['Demand is up to 400, so many connections fail', 'Each pool shrinks automatically to share the 100', 'Extra connections wait inside the database until one is free'], answer: 0, why: 'Total demand (400) exceeds the limit (100). Reduce per-instance pools or add a pooler such as PgBouncer.', notes: ['', 'Pools do not know about each other. Each one opens up to its own limit.', 'The database refuses connections over its limit. Waiting needs a pooler such as PgBouncer.'] },
  },
  {
    id: 'replication', n: 11, icon: '🪞', title: 'Database replication',
    tagline: 'Keep copies of your data on several machines.',
    problem: "One database server is both your single point of failure and your read-capacity ceiling. Ninety percent of your traffic is reads, yet they all compete with writes on one machine. And if its disk dies, so does the business.",
    idea: [
      "In **primary–replica** (leader–follower) replication, all writes go to the **primary**; it streams its change log (WAL/binlog) to one or more **replicas**, which apply it and serve **reads**. You gain read scalability, a standby ready for **failover**, and somewhere to run analytics and backups without hurting production.",
      "**Asynchronous** replication acknowledges a write as soon as the primary has it — fast, but replicas lag and an unreplicated write can be lost if the primary dies. **Synchronous** replication waits for at least one replica to have the change — an acknowledged write survives losing the primary, but every write pays the network round trip and stalls if no synchronous replica answers. **Semi-synchronous** (MySQL) waits for one replica to receive it, not apply it, and by default falls back to asynchronous after a timeout.",
      "The classic gotchas: **replication lag** causes stale reads (“I saved my profile but I see the old one”). Fix it with *read-your-writes*: after a write, read from the primary for a few seconds. And at **failover**, you must promote the freshest replica and **fence** the old primary so two nodes never both accept writes (split-brain). Replication scales reads, not writes — for that you need sharding (lesson 12).",
    ],
    steps: [
      { t: 'Write hits the primary', d: 'It is committed locally and appended to the replication log.' },
      { t: 'Log ships to replicas', d: 'Over the network; replicas replay it in order.' },
      { t: 'Reads are spread across replicas', d: 'Via a proxy, driver-level routing or separate connection strings.' },
      { t: 'On primary failure, promote', d: 'Detect, choose the most up-to-date replica, fence the old one, redirect traffic.' },
    ],
    tryIt: ['Write, then read from R1 at once → stale. Wait for lag and read again.', 'Switch to Synchronous: notice the slower acknowledgement, but zero loss.', 'Async + high lag: Write twice, then crash the primary — how many writes were lost?', 'Add a third replica and watch the read capacity.'],
    terms: [
      { t: 'Replication lag', d: 'How far behind a replica is (seconds, or bytes of log).' },
      { t: 'Failover', d: 'Promoting a replica to primary after the primary fails.' },
      { t: 'Split-brain', d: 'Two nodes both believing they are primary — leads to divergent data.' },
    ],
    use: ['Read-heavy workloads.', 'High availability with automatic failover.', 'Reporting/analytics and backups from a replica.'],
    watch: ['Stale reads after writes — design for read-your-writes.', 'Async failover can lose the most recent acknowledged writes.', 'Replication copies mistakes too — it is not a backup (lesson 14).'],
    code: { title: 'Routing reads and writes in the app', lang: 'js', src: `const primary = new Pool({ host: 'db-primary.internal' });
const replica = new Pool({ host: 'db-replica.internal' });

export async function getUser(id, { justWrote = false } = {}) {
  // read-your-writes: right after a write, replicas may be behind
  const db = justWrote ? primary : replica;
  const { rows } = await db.query('SELECT * FROM users WHERE id = $1', [id]);
  return rows[0];
}

export const saveUser = (u) =>
  primary.query('UPDATE users SET name = $2 WHERE id = $1', [u.id, u.name]);` },
    real: 'Amazon RDS/Aurora, Google Cloud SQL and most managed databases offer read replicas and automatic failover; MySQL’s binlog and Postgres’ streaming replication work as described here.',
    quiz: { q: 'A user updates their profile and the page immediately shows the old data. What is the most likely cause and fix?', options: ['The read hit a lagging replica; read from the primary after a write', 'The write failed; retry it until the page is right', 'The replica needs an index; add one on the user ID'], answer: 0, why: 'Replicas apply changes slightly later. Read-your-writes routing (primary or sticky for a few seconds) hides the lag.', notes: ['', 'The write succeeded on the primary. The new value will appear once the replica catches up.', 'An index makes the read faster, but the replica would still return old data.'] },
  },
  {
    id: 'sharding', n: 12, icon: '🧩', title: 'Sharding',
    tagline: "Split your data across machines when one can't hold it.",
    problem: "Replication copies *all* the data to every node, and every write still funnels through one primary. Eventually a single machine can't store the data or handle the write volume — no matter how big it is or how many replicas it has.",
    idea: [
      "**Sharding** (horizontal partitioning) splits a table across several independent databases. Each **shard** owns a slice of the rows — say a subset of users. Both storage and write throughput now scale with the number of shards.",
      "Everything hinges on the **shard key** (e.g. `user_id`, `tenant_id`). A good key has high cardinality, spreads load evenly, and appears in your most common queries so each query touches **one** shard. **Range** sharding keeps neighbours together but creates hot spots (new data piles on the newest shard). **Hash** sharding spreads evenly, but `hash % N` reshuffles almost every key when N changes. **Consistent hashing** moves only about 1/N of the keys when you add a node.",
      "The costs are real: cross-shard joins and transactions are hard or impossible, a **hot key** (a celebrity user) can still melt one shard, rebalancing is delicate, and operations get more complex. So shard late: first try indexes, caching, read replicas, archiving old data and a bigger machine. Many databases (Cassandra, DynamoDB, MongoDB, Vitess, Citus) do the routing for you.",
    ],
    steps: [
      { t: 'Choose a shard key', d: 'Based on your access pattern: “everything about one user/tenant lives together.”' },
      { t: 'Map key → shard', d: 'Range table, hash function, or consistent-hash ring (plus a lookup service).' },
      { t: 'Route each query', d: 'A router or the client library sends it to the owning shard; cross-shard queries fan out and merge.' },
      { t: 'Rebalance when adding shards', d: 'Move a slice of data to new nodes with minimal disruption.' },
    ],
    tryIt: ['Range + “Recent users are most active”: one shard takes most traffic.', 'Switch to Hash mod N, press “Add a shard” and note the % moved.', 'Do the same with Consistent hashing — compare the numbers.', 'Tick “celebrity account”: no strategy saves you from one hot key.'],
    terms: [
      { t: 'Shard key', d: 'The column that decides which shard owns a row.' },
      { t: 'Hot shard / hot key', d: 'A shard (or single key) receiving disproportionate traffic.' },
      { t: 'Consistent hashing', d: 'Placing keys and nodes on a hash ring so adding/removing a node moves few keys.' },
    ],
    use: ['Data or write volume that no single node can handle.', 'Multi-tenant SaaS (shard by tenant).', 'Geographic data residency (shard by region).'],
    watch: ['Pick the key carefully — changing it later means migrating everything.', 'Avoid designs that need cross-shard transactions or joins on the hot path.', 'Sharding is a last resort: it multiplies operational complexity.'],
    code: { title: 'Naive hash routing (and why it hurts later)', lang: 'js', src: `const shards = [db0, db1, db2, db3];

function shardFor(userId) {
  const h = murmur3(String(userId));     // any good hash
  return shards[h % shards.length];      // ⚠ going from 4 to 5 shards remaps ~80% of keys
}

const db = shardFor(order.userId);
await db.query('INSERT INTO orders (user_id, total) VALUES ($1, $2)', [order.userId, order.total]);

// Better: a consistent-hash ring, or let the database (Vitess, Citus,
// Cassandra, DynamoDB) own the placement.` },
    real: 'Instagram sharded Postgres by user; Pinterest and Slack have both written about sharding MySQL; Discord spreads messages over ScyllaDB nodes by channel; Cassandra and DynamoDB are sharded by design.',
    quiz: { q: 'With shard = hash(id) % N, you grow from 4 to 5 shards. Roughly what fraction of keys must move?', options: ['About 80%', 'About 20%', 'About 50%'], answer: 0, why: 'A key stays only if hash % 4 equals hash % 5, which is true for about 1 in 5 keys. So ~80% relocate — the reason consistent hashing exists.', notes: ['', 'That is close to what consistent hashing achieves. Plain modulo moves far more.', 'Only about 1 key in 5 has the same remainder for both 4 and 5, so far more than half move.'] },
  },
  {
    id: 'pagination', n: 13, icon: '📄', title: 'Pagination + limits',
    tagline: 'Never return unbounded data.',
    problem: "`GET /orders` returns every order. Fine in testing — then a customer with two million rows arrives: memory blows up, the response is 800 MB and the mobile client freezes. One unbounded query can take down a service.",
    idea: [
      "**Always enforce a limit on the server** (`limit = min(requested, 100)`). Never trust the client to ask for a sensible size. Then return data in pages.",
      "**Offset pagination** (`LIMIT 20 OFFSET 40000`) is simple and supports “jump to page 2,001”, but the database must walk past and discard every skipped row, so cost grows with depth. And if rows are inserted or deleted while the user pages, items **repeat or vanish**. **Keyset (cursor) pagination** says “give me 20 rows after *this* one” (`WHERE id < :last_id`), which uses the index to start exactly there: fast at any depth and stable under changes. The trade-off: no random page jumps, and you need a unique, indexed sort key (add `id` as a tie-breaker).",
      "Return an opaque `next_cursor` and a `has_more` flag. Avoid running `COUNT(*)` on huge tables for every request (cap it: “10,000+”). Apply limits beyond page size, too: maximum body size, export range, query timeout.",
    ],
    steps: [
      { t: 'Server caps the page size', d: 'Default 20–50, maximum 100–1000 depending on payload size.' },
      { t: 'Query uses a stable sort', d: 'ORDER BY created_at DESC, id DESC — the tie-breaker guarantees a total order.' },
      { t: 'Fetch limit + 1 rows', d: 'The extra row tells you whether another page exists.' },
      { t: 'Return a cursor', d: 'Encode the last row’s sort values; the client sends it back for the next page.' },
    ],
    tryIt: ['Drag “How deep the user scrolls” and compare the OFFSET and keyset lines.', 'In ②: Load next page, press “New post arrives”, Load next page — only OFFSET repeats an item.', 'Raise the table size: OFFSET gets worse, keyset does not.', 'Look at the “No LIMIT” stat: that’s the payload you would ship.'],
    terms: [
      { t: 'Keyset / cursor', d: 'Pagination anchored on the last seen sort value instead of a row count.' },
      { t: 'Tie-breaker', d: 'An extra unique column (id) so the sort order is deterministic.' },
      { t: 'Opaque cursor', d: 'A token (often base64) clients must not parse, so you can change the internals.' },
    ],
    use: ['Every list endpoint — no exceptions.', 'Keyset for feeds, timelines, logs, exports and anything that scrolls deep.', 'Offset for small admin tables or numbered-page UIs.'],
    watch: ['OFFSET on millions of rows is a classic slow-query source.', 'Sorting by a non-unique column without a tie-breaker skips/duplicates rows.', 'COUNT(*) for “page 1 of N” can cost more than the page itself.'],
    code: { title: 'Keyset pagination query', lang: 'sql', src: `-- Index: (created_at DESC, id DESC)
SELECT id, created_at, title
FROM posts
WHERE (created_at, id) < ($1, $2)      -- cursor from the previous page
ORDER BY created_at DESC, id DESC
LIMIT 21;                               -- limit + 1 to detect "has more"

-- API response:
-- { "items": [ ...20 rows ], "next_cursor": "eyJ0IjoiMjAyNS...", "has_more": true }` },
    real: 'Stripe, Slack, GitHub (GraphQL connections) and Twitter/X all use cursor-based pagination for their lists.',
    quiz: { q: 'Users scroll an infinite feed where new posts arrive constantly. Which approach avoids duplicates and stays fast?', options: ['Keyset (cursor) pagination', 'OFFSET / LIMIT', 'OFFSET with an index on the date'], answer: 0, why: 'A cursor anchors to a specific row, so inserts above it do not shift the next page, and the index makes the lookup cheap at any depth.', notes: ['', 'New posts push rows down, so users see repeats. Deep pages also get slower.', 'Sorting is faster, but the database still skips every earlier row, and repeats remain.'] },
  },
  {
    id: 'backup-failover', n: 14, icon: '💾', title: 'Backup + failover',
    tagline: 'Plan for the day the data is gone.',
    problem: "Disks fail, regions go dark, and engineers run `DELETE` without a `WHERE`. The question isn't *whether* you will lose a database, but how much data you can afford to lose and how long you can be down.",
    idea: [
      "Two numbers define your plan. **RPO** (Recovery Point Objective): how much recent data you can afford to lose — “5 minutes”. **RTO** (Recovery Time Objective): how long you can be down — “30 minutes”. Everything else is a cost/benefit trade-off against those targets.",
      "**Backups** protect against corruption, mistakes and disasters. Combine periodic full snapshots with continuous log archiving (WAL) for **point-in-time recovery (PITR)** — you can rewind to 14:02, just before the bad `DROP TABLE`. Follow **3-2-1**: three copies, two media, one off-site (another region/account), with immutable copies to survive ransomware.",
      "**Failover** (hot standby + automatic promotion) protects against hardware and zone failures with seconds to a couple of minutes of downtime. But **replication is not a backup**: a standby faithfully copies your mistakes within a second. Real systems use both. Finally: **a backup you have never restored is only a hope.** Rehearse restores, time them and write the runbook.",
    ],
    steps: [
      { t: 'Set RPO and RTO', d: 'Ask the business what an hour of lost data or downtime really costs.' },
      { t: 'Automate backups + log archiving', d: 'Daily base backup, continuous WAL to another region, retention policy, encryption.' },
      { t: 'Add a standby for fast failover', d: 'Synchronous or async replica with health checks and fencing.' },
      { t: 'Rehearse restores', d: 'Restore to a scratch environment regularly; measure time and verify the data.' },
    ],
    tryIt: ['Hardware dies at 14:30 — compare the four strategies.', 'Switch to Human error: see why a hot standby alone is catastrophic.', 'Drag DB size to 5,000 GB: restore time explodes for backup-only strategies.', 'Untick “We rehearse restores” and watch RTO jump.'],
    terms: [
      { t: 'RPO / RTO', d: 'Maximum tolerable data loss / downtime.' },
      { t: 'PITR', d: 'Point-in-time recovery: restore a base backup then replay logs up to a chosen moment.' },
      { t: 'Fencing', d: 'Ensuring the old primary can no longer accept writes after failover.' },
    ],
    use: ['Every production database, without exception.', 'Tighter RPO/RTO → more automation and cost (standby, cross-region replicas).'],
    watch: ['Backups stored in the same account/region as the database share its fate.', 'Restoring a multi-TB database can take many hours — measure it.', 'Backups can silently fail or be incomplete — alert on backup age and test them.'],
    code: { title: 'PostgreSQL: continuous archiving and point-in-time restore', lang: 'conf', src: `# postgresql.conf — ship every WAL segment off the machine
archive_mode = on
archive_command = 'aws s3 cp %p s3://prod-db-wal/%f'

# Nightly base backup (cron):  pg_basebackup -D /backup/base -Ft -z

# To restore to just before the mistake: unpack the base backup into an empty
# data directory, set the two lines below, create an empty file named
# recovery.signal there, then start Postgres (12 or later).
restore_command = 'aws s3 cp s3://prod-db-wal/%f %p'
recovery_target_time = '2026-03-14 14:02:00'` },
    real: 'In 2017 GitLab lost hours of production data and found that several of its backup methods had silently not been working — a famous argument for testing restores.',
    quiz: { q: 'You run a hot standby. An engineer accidentally drops a critical table. Does the standby save you?', options: ['No, the drop was replicated; you need point-in-time recovery', 'Yes, fail over before the standby notices', 'Yes, if replication is synchronous'], answer: 0, why: 'Replication applies every change, including mistakes, within a second. PITR from backups lets you rewind to just before the error.', notes: ['', 'Changes replicate within about a second. Nobody reacts that fast.', 'Synchronous replication copies the mistake even more reliably.'] },
  },
];
