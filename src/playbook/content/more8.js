export const MORE8 = [
  {
    id: 'locking', n: 91, cat: 'database', icon: '🔐', title: 'Optimistic vs pessimistic locking',
    tagline: 'Assume conflicts are rare and verify — or assume they’re common and lock.',
    problem: "Two editors open the same product, change different fields and both hit Save. The last save silently erases the first edit. You need a rule for who wins — without freezing the whole table.",
    idea: [
      "**Pessimistic locking** assumes conflicts are likely: lock the row *before* working (`SELECT … FOR UPDATE`). Others wait until you commit. No lost updates and no retries — but it holds locks (hurting concurrency, risking deadlocks, lesson 89) even when nobody would have conflicted, and a user who goes to lunch with a row locked is a disaster.",
      "**Optimistic locking** assumes conflicts are rare: read freely, and at write time check nothing changed — usually a **version** (or `updated_at`) column: `UPDATE … SET …, version = version + 1 WHERE id = ? AND version = ?`. If 0 rows are updated, someone else won: re-read and retry (or show the user a conflict). It holds no locks, scales well under low contention and works over stateless HTTP (the version is the `ETag` / `If-Match` header).",
      "**Choose by contention.** Low contention, long think-time, web forms → optimistic. High contention on a hot row (inventory, counters, ledger), short critical section → pessimistic or an atomic update. Under heavy contention optimistic retries burn CPU and starve (livelock), so cap retries.",
    ],
    steps: [
      { t: 'Read the row (and its version)', d: 'Pessimistic: lock it now. Optimistic: remember version = 7.' },
      { t: 'Compute the change', d: 'Locally, taking as long as needed.' },
      { t: 'Write with a guard', d: 'Optimistic: WHERE version = 7. Pessimistic: you already hold the lock.' },
      { t: 'Handle conflict', d: 'Optimistic: 0 rows updated → retry/merge. Pessimistic: waited already.' },
    ],
    tryIt: ['Strategy “None”, contention 40%: lost updates appear.', 'Switch to Optimistic: no loss, but see the retries.', 'Pessimistic: no loss, no retries, but everyone queues.', 'Slide contention 5% → 90% and watch which wins on time per update.'],
    terms: [{ t: 'Version column', d: 'A counter incremented on each update to detect concurrent changes.' }, { t: 'ETag / If-Match', d: 'HTTP headers carrying the version for optimistic concurrency.' }, { t: 'SELECT FOR UPDATE', d: 'Locks selected rows until commit.' }],
    use: ['Optimistic: web forms, document edits, low-contention rows.', 'Pessimistic: hot rows, financial postings, short critical sections.', 'ETags for HTTP resource updates.'],
    watch: ['Optimistic retry storms under contention.', 'Pessimistic locks held across user think-time or network calls.', 'Forgetting to check the affected-row count.'],
    code: { title: 'Optimistic (version check) vs pessimistic (FOR UPDATE)', lang: 'sql', src: `-- OPTIMISTIC: no locks; detect the conflict at write time
UPDATE products
   SET price = 19.99, version = version + 1
 WHERE id = 7 AND version = 3;          -- 0 rows affected? someone else saved first -> retry

-- PESSIMISTIC: lock first, then change
BEGIN;
  SELECT price FROM products WHERE id = 7 FOR UPDATE;   -- others block here
  UPDATE products SET price = 19.99 WHERE id = 7;
COMMIT;` },
    real: 'JPA/Hibernate’s `@Version`, Rails’ `lock_version`, DynamoDB conditional writes and HTTP `If-Match` are optimistic; MySQL/PostgreSQL `SELECT … FOR UPDATE` and SQL Server `UPDLOCK` are pessimistic.',
    quiz: { q: 'A hot inventory row is updated by hundreds of concurrent checkouts. Which approach usually behaves better?', options: ['Pessimistic locking or an atomic conditional update', 'Optimistic locking that retries until it succeeds', 'Optimistic locking with a timestamp instead of a version number'], answer: 0, why: 'With high contention optimistic attempts collide and retry repeatedly; serialising access (or an atomic update) wastes less work.', notes: ['', 'Under heavy contention most attempts fail and retry, which wastes work.', 'Conflicts are detected the same way, so there are just as many retries.'] },
  },
  {
    id: 'eventual-consistency', n: 92, cat: 'database', icon: '⏳', title: 'Eventual consistency',
    tagline: 'Replicas may disagree for a while — design so they converge.',
    problem: "A user adds milk on their phone and eggs on their laptop while the two replicas can't talk. When they reconnect, “last write wins” silently throws away one of the items. Strong consistency across the globe would have blocked both writes.",
    idea: [
      "**Eventual consistency** guarantees that if no new updates arrive, all replicas will *eventually* converge to the same value. It's the price of availability and low latency across regions (CAP, lesson 23): writes are accepted locally and replicated asynchronously, so readers may see **stale** data for a short while. DynamoDB, Cassandra, S3 (formerly), DNS and most caches work this way.",
      "The hard part is **conflicts**: concurrent writes to different replicas. Options: **last-write-wins** (simple, but loses data and depends on clocks), **version vectors** with application-level merge, and **CRDTs** (conflict-free replicated data types — counters, sets, maps — designed so that merges are commutative and always converge, used in collaborative editors and Riak). Also **anti-entropy** (periodic sync, Merkle trees) and **read repair** push replicas together.",
      "Design for it: show optimistic UI, offer **read-your-writes** or monotonic-read guarantees for the user's own session, use idempotent updates, and reserve strong consistency (quorums, consensus) for the few things that need it — balances, inventory counts, uniqueness.",
    ],
    steps: [
      { t: 'Write locally, acknowledge fast', d: 'Any replica accepts the update.' },
      { t: 'Replicate asynchronously', d: 'Changes propagate in the background (gossip, logs).' },
      { t: 'Detect conflicts', d: 'Concurrent edits to the same data are noticed on sync.' },
      { t: 'Merge deterministically', d: 'LWW, application merge, or a CRDT so all replicas converge.' },
    ],
    tryIt: ['Add “milk” on Phone and “eggs” on Laptop while offline.', 'Press “Sync” with Last-write-wins: one item is lost.', 'Reset, choose “Merge (CRDT set)”, repeat: both items survive.', 'Notice the replicas disagree until you sync.'],
    terms: [{ t: 'Convergence', d: 'All replicas reach the same state eventually.' }, { t: 'CRDT', d: 'A data type whose merge is commutative, associative and idempotent.' }, { t: 'Read-your-writes', d: 'A client always sees its own earlier writes.' }],
    use: ['Geo-distributed, always-on data (carts, feeds, presence).', 'Offline-first and collaborative apps.', 'Caches, DNS, search indexes.'],
    watch: ['LWW silently discarding concurrent updates.', 'Stale reads surprising users right after they write.', 'Clock skew when using timestamps for ordering.'],
    code: { title: 'A grow-only set CRDT merges by union', lang: 'js', src: `// G-Set: add-only set. merge = union, which is commutative, associative, idempotent
class GSet {
  constructor(items = []) { this.items = new Set(items); }
  add(x)        { this.items.add(x); }
  merge(other)  { return new GSet([...this.items, ...other.items]); }
}

const phone  = new GSet(); phone.add('milk');
const laptop = new GSet(); laptop.add('eggs');
// any sync order, any number of times -> same result on both sides
const merged = phone.merge(laptop);       // { milk, eggs }` },
    real: 'Amazon’s Dynamo shopping cart merged conflicting carts (and occasionally resurrected deleted items); Figma, Apple Notes and Riak use CRDT-style techniques, and DynamoDB offers per-request strongly consistent reads.',
    quiz: { q: 'Two replicas accept different updates concurrently while partitioned. Which strategy keeps both users’ changes?', options: ['A CRDT or an application-level merge', 'Last-write-wins, using timestamps', 'Read repair on the next read'], answer: 0, why: 'LWW discards one side; deterministic merging (e.g., set union) preserves both.', notes: ['', 'One of the two changes is silently thrown away.', 'It copies the winning version to stale replicas. It does not combine two versions.'] },
  },
  {
    id: 'dead-letter-queue', n: 93, cat: 'reliability', icon: '☠️', title: 'Dead letter queue (DLQ)',
    tagline: 'A parking lot for messages that keep failing.',
    problem: "One malformed message crashes its consumer every time. The broker redelivers it forever, it sits at the head of the queue and blocks everything behind it. This *poison message* has stopped your whole pipeline.",
    idea: [
      "A **dead letter queue** is a separate queue where messages go after they fail processing too many times (the **max receive / retry count**) or expire. Instead of looping forever and blocking healthy traffic, the poison message is set aside, along with its failure metadata, for inspection and repair. SQS, RabbitMQ, Kafka (as a dead-letter *topic*), Azure Service Bus and Pub/Sub all support the pattern.",
      "Handle failures in layers: **retry transient errors** with backoff (lesson 16), route **non-retryable errors** (bad schema, validation) straight to the DLQ, and keep consumers **idempotent** (lesson 25) because retries redeliver. Operationally, a DLQ needs **ownership**: alert when its depth is above zero, include the error reason and original headers, and provide a **redrive** tool to replay messages after the bug is fixed.",
      "A DLQ is not a trash can. Messages sitting unattended mean lost orders or emails. Set retention longer than the main queue, monitor age and depth, and treat each arrival as a bug report.",
    ],
    steps: [
      { t: 'Consumer fails', d: 'The message isn’t acknowledged and becomes visible again.' },
      { t: 'Count attempts', d: 'The broker tracks how many times it was received.' },
      { t: 'Exceed the limit', d: 'After N failures it moves to the dead-letter queue.' },
      { t: 'Inspect and redrive', d: 'Fix the bug, then replay messages to the main queue.' },
    ],
    tryIt: ['Run with the DLQ off: a poison message stalls the whole queue.', 'Turn the DLQ on with max attempts 3: the queue keeps flowing.', 'Press “Fix the bug & redrive” to replay the dead letters.', 'Raise max attempts and see how much time is wasted retrying a hopeless message.'],
    terms: [{ t: 'Poison message', d: 'A message that always fails to process.' }, { t: 'Redrive', d: 'Moving messages from the DLQ back to the source queue.' }, { t: 'Head-of-line blocking', d: 'A stuck item at the front delays everything behind it.' }],
    use: ['Any queue or stream consumer in production.', 'Webhook and event processing with unreliable payloads.', 'Workflows needing human review of failures.'],
    watch: ['Unmonitored DLQs silently losing work.', 'Retrying non-retryable errors wastes capacity.', 'Replaying into a still-broken consumer creates loops.'],
    code: { title: 'SQS: redrive policy to a dead-letter queue (Terraform)', lang: 'hcl', src: `resource "aws_sqs_queue" "orders_dlq" {
  name                      = "orders-dlq"
  message_retention_seconds = 1209600          # keep 14 days for investigation
}
resource "aws_sqs_queue" "orders" {
  name                       = "orders"
  visibility_timeout_seconds = 60
  redrive_policy = jsonencode({
    deadLetterTargetArn = aws_sqs_queue.orders_dlq.arn
    maxReceiveCount     = 5                    # after 5 failed receives -> DLQ
  })
}
resource "aws_cloudwatch_metric_alarm" "dlq_not_empty" {
  alarm_name          = "orders-dlq-not-empty"
  namespace           = "AWS/SQS"
  metric_name         = "ApproximateNumberOfMessagesVisible"
  dimensions          = { QueueName = "orders-dlq" }
  statistic           = "Maximum"
  period              = 60
  evaluation_periods  = 1
  threshold           = 0
  comparison_operator = "GreaterThanThreshold"
}` },
    real: 'AWS SQS and SNS, RabbitMQ (dead-letter exchanges), Azure Service Bus and Google Pub/Sub provide native DLQs; Uber’s Kafka platform popularised retry + dead-letter topics to avoid blocking partitions.',
    quiz: { q: 'What is the main purpose of a dead letter queue?', options: ['To move aside messages that keep failing', 'To keep a copy of every message for auditing', 'To retry failed messages faster than the main queue'], answer: 0, why: 'It parks poison messages for inspection and later redrive, preventing endless retries and head-of-line blocking.', notes: ['', 'Successful messages never go there. Use a log or an archive for that.', 'Messages arrive after their retries have run out. They wait there for someone to look.'] },
  },
  {
    id: 'wal', n: 94, cat: 'database', icon: '🪵', title: 'Write-ahead logging (WAL)',
    tagline: 'Log the change first; apply it later — that’s how databases survive crashes.',
    problem: "Updating a table means changing scattered pages on disk. Flushing each page on every commit is slow, and a crash halfway through a multi-page change leaves the database corrupt. How do you get durability *and* speed?",
    idea: [
      "**Write-ahead logging** has one rule: **a change must be written to the log on durable storage before the data pages are modified on disk.** The log is **sequential append-only** — much faster than random page writes — and on `COMMIT` the database only needs to `fsync` the log. The modified pages stay in memory (the buffer pool) and are written lazily in the background.",
      "On a crash, **recovery** replays the log: **redo** committed changes whose pages never reached disk and **undo** (or ignore) work from transactions that never committed (this is the ARIES family of algorithms). **Checkpoints** periodically flush dirty pages and record a point from which recovery can start, letting old log segments be recycled. This is how **atomicity and durability** (lesson 87) are implemented.",
      "The same log powers more than recovery: **replication** (ship WAL to replicas — lesson 11), **point-in-time recovery** (base backup + archived WAL — lesson 14) and **CDC** (lesson 49). Append-only logs also underlie Kafka, LSM-tree stores and event sourcing (lesson 59).",
    ],
    steps: [
      { t: 'Append to the log', d: 'Record the change sequentially.' },
      { t: 'fsync on commit', d: 'The commit is acknowledged only once the log is durable.' },
      { t: 'Apply to pages lazily', d: 'Memory pages are flushed later (checkpoint).' },
      { t: 'Replay after a crash', d: 'Redo committed, ignore uncommitted, resume.' },
    ],
    tryIt: ['With WAL off: write some keys, then “Crash”: unflushed writes vanish.', 'Turn WAL on, write keys, crash, recover: nothing acknowledged is lost.', 'Press “Checkpoint” to flush pages and shorten the log.', 'Watch how many records recovery must replay.'],
    terms: [{ t: 'fsync', d: 'Forces buffered data to physical storage.' }, { t: 'Checkpoint', d: 'Flush dirty pages and mark a recovery start point.' }, { t: 'Redo / undo', d: 'Reapply committed work / roll back uncommitted work.' }],
    use: ['Understanding durability trade-offs (synchronous_commit).', 'Replication and point-in-time recovery.', 'Designing storage engines and queues.'],
    watch: ['Disabling fsync trades safety for speed.', 'Huge WAL from long transactions or idle replication slots.', 'Slow log disks throttle every commit.'],
    code: { title: 'PostgreSQL WAL settings that matter', lang: 'sql', src: `-- durability knob: wait for the WAL flush before acknowledging COMMIT
SHOW synchronous_commit;            -- on (default). 'off' = faster, a crash may lose the last fraction of a second of commits

-- how often to checkpoint (flush dirty pages, bound recovery time)
ALTER SYSTEM SET checkpoint_timeout = '5min';
ALTER SYSTEM SET max_wal_size = '4GB';

-- physical/streaming replication is just shipping WAL to replicas
ALTER SYSTEM SET wal_level = 'replica';
-- wal_level needs a restart; the two settings above need SELECT pg_reload_conf();
SELECT pg_current_wal_lsn();        -- the current position in the log` },
    real: 'Every serious database (PostgreSQL, MySQL redo log, SQLite WAL mode, Oracle, SQL Server) uses WAL; ARIES (IBM, 1992) is the classic recovery algorithm, and Kafka is essentially a distributed commit log.',
    quiz: { q: 'Why must the log be written to disk before the data pages are changed?', options: ['So a crash can be repaired from the log', 'So other transactions can read the new values sooner', 'So data pages never have to be written'], answer: 0, why: 'If a page changes without a log record, recovery has no way to know what to redo or undo.', notes: ['', 'Visibility does not depend on the log. Recovery does.', 'They are still written, just later and in batches.'] },
  },
  {
    id: 'mvcc', n: 95, cat: 'database', icon: '🎞️', title: 'MVCC (multi-version concurrency control)',
    tagline: 'Readers don’t block writers: each transaction sees its own snapshot.',
    problem: "A long report query reads millions of rows while orders keep being updated. With plain locking either the report blocks all writes, or writes block the report. Neither is acceptable for a busy system.",
    idea: [
      "**MVCC** keeps **multiple versions** of each row. A write doesn't overwrite in place; it creates a **new version** stamped with the writer's transaction ID, leaving the old one for transactions that started earlier. Reads come from a **snapshot** of what was committed when it was taken: at the start of each statement in Read Committed (PostgreSQL’s default), or once per transaction in Repeatable Read. So **readers never block writers and writers never block readers** — only writer-vs-writer conflicts on the same row need to wait.",
      "In PostgreSQL each row version has `xmin` (the creating transaction) and `xmax` (the deleting/updating one); visibility is decided by comparing them against the snapshot. Old versions that no active snapshot can see are *dead* and must be reclaimed — by **VACUUM** in PostgreSQL, or **purge** of the undo log in MySQL/InnoDB and Oracle. Long-running transactions pin old versions, causing **bloat**.",
      "MVCC is how Repeatable Read / snapshot isolation (lesson 88) is implemented cheaply, and why consistent backups and analytics queries can run beside OLTP traffic. Trade-offs: extra storage, vacuum/purge overhead, and **write skew** possible under snapshot isolation unless you use Serializable.",
    ],
    steps: [
      { t: 'Begin → take a snapshot', d: 'Remember which transactions are committed right now.' },
      { t: 'Write creates a new version', d: 'The old version remains for older snapshots.' },
      { t: 'Reads pick the visible version', d: 'Newest version committed before my snapshot.' },
      { t: 'Vacuum dead versions', d: 'Reclaim versions no snapshot can see.' },
    ],
    tryIt: ['Start a reader, then run two writer updates: the reader still sees the old value.', 'Start a new reader: it sees the latest.', 'Press Vacuum: dead versions held by the old reader can’t be removed — bloat.', 'Tick “Locking instead of MVCC”: the writer now blocks while a reader is open.'],
    terms: [{ t: 'Snapshot', d: 'A consistent view of committed data at a point in time.' }, { t: 'xmin / xmax', d: 'PostgreSQL’s creating and expiring transaction IDs per row version.' }, { t: 'Vacuum', d: 'Cleanup of row versions invisible to everyone.' }],
    use: ['Mixed OLTP + reporting workloads.', 'Understanding why long transactions hurt.', 'Consistent backups and exports.'],
    watch: ['Long-running transactions cause table bloat.', 'Snapshot isolation allows write skew.', 'Heavy update workloads need autovacuum tuning.'],
    code: { title: 'PostgreSQL: peeking at row versions', lang: 'sql', src: `-- hidden system columns show which transaction created / expired each version
SELECT xmin, xmax, id, balance FROM accounts WHERE id = 1;

-- session A (reader)                      -- session B (writer)
BEGIN ISOLATION LEVEL REPEATABLE READ;
SELECT balance FROM accounts WHERE id=1;    -- 100
                                            UPDATE accounts SET balance = 70 WHERE id=1; COMMIT;
SELECT balance FROM accounts WHERE id=1;    -- still 100: A reads its snapshot, nobody blocked
COMMIT;

-- find dead tuples waiting for cleanup
SELECT relname, n_dead_tup FROM pg_stat_user_tables ORDER BY n_dead_tup DESC LIMIT 5;
VACUUM (VERBOSE) accounts;` },
    real: 'PostgreSQL, Oracle, MySQL InnoDB, CockroachDB and Spanner all use MVCC; Uber famously cited PostgreSQL’s write amplification (new tuple per update) in its move to MySQL.',
    quiz: { q: 'In an MVCC database, a long report transaction is running while rows are updated. What is the effect on writers?', options: ['They continue and create new row versions', 'They wait until the report has finished', 'They continue, and the report sees their changes'], answer: 0, why: 'MVCC lets readers use old versions while writers create new ones, so neither blocks the other.', notes: ['', 'That happens with plain read locks. Avoiding it is the main benefit of MVCC.', 'The report keeps reading its own snapshot.'] },
  },
  {
    id: 'n-plus-one', n: 96, cat: 'database', icon: '🐌', title: 'The N+1 query problem',
    tagline: 'One query for the list, then one more for every item.',
    problem: "A page lists 50 posts with their authors. The ORM runs 1 query for the posts and then 50 separate queries for each author. It's fast on your laptop with 5 rows and painfully slow in production with a network hop per query.",
    idea: [
      "The **N+1 problem** occurs when code fetches a list (1 query) and then, in a loop, triggers a query per row for related data (N queries). Each query pays a **network round trip** plus planning/parsing overhead, so latency scales linearly with the list size and hammers the database with chatty traffic. ORMs with **lazy loading** (Hibernate, ActiveRecord, Django, Sequelize) hide it behind innocent property access: `post.author.name`.",
      "Fixes: **JOIN / eager loading** (`JOIN FETCH`, `includes`, `select_related`) to fetch everything in one query; **batching** with `WHERE id IN (…)` (two queries total); or a **DataLoader** that collects the keys requested in one tick and issues a single batched query (essential in GraphQL resolvers). Choose join for small to-one relations, batching for large or to-many ones (to avoid row explosion).",
      "Detect it by counting queries per request in tests (assert a maximum), enabling slow-query and query-count logs, using APM traces that show repeated identical statements (lesson 28), or tools like Bullet (Rails) and `django-debug-toolbar`. Also paginate (lesson 13) so N stays bounded.",
    ],
    steps: [
      { t: 'Spot the loop', d: 'A query or lazy-load inside a loop over results.' },
      { t: 'Count the queries', d: 'Log queries per request; 1 + N is the signature.' },
      { t: 'Batch or join', d: 'IN (…), JOIN FETCH or a DataLoader.' },
      { t: 'Guard with tests', d: 'Assert maximum query counts for hot endpoints.' },
    ],
    tryIt: ['Strategy “N+1” with 50 posts: count the queries and total time.', 'Switch to “JOIN” then “Batch IN”: 1–2 queries.', 'Raise posts to 200 and the per-query latency to 5 ms.', 'See how the gap grows with list size and network latency.'],
    terms: [{ t: 'Lazy loading', d: 'Related data is fetched on first access.' }, { t: 'Eager loading', d: 'Related data is fetched up front with the parent.' }, { t: 'DataLoader', d: 'Batches and caches loads within a single tick.' }],
    use: ['Any list view with related entities.', 'GraphQL resolvers and ORMs.', 'APIs returning nested resources.'],
    watch: ['Joining several to-many relations multiplies rows.', 'Over-fetching columns you don’t need.', 'Hidden lazy loads in templates and serializers.'],
    code: { title: 'Fix N+1: batch with IN, or JOIN', lang: 'js', src: `// N+1 (bad): 1 + N queries
const posts = await db.query('SELECT * FROM posts LIMIT 50');
for (const p of posts) p.author = await db.query('SELECT * FROM users WHERE id = $1', [p.author_id]);

// Batched (good): 2 queries
const authorIds = [...new Set(posts.map((p) => p.author_id))];
const authors = await db.query('SELECT * FROM users WHERE id = ANY($1)', [authorIds]);
const byId = new Map(authors.map((a) => [a.id, a]));
posts.forEach((p) => { p.author = byId.get(p.author_id); });

// or one JOIN
// SELECT p.*, u.name AS author_name FROM posts p JOIN users u ON u.id = p.author_id LIMIT 50;` },
    real: 'Rails’ `includes`/Bullet, Django’s `select_related`/`prefetch_related`, Hibernate’s `JOIN FETCH`, and Facebook’s DataLoader for GraphQL exist specifically to eliminate N+1 queries.',
    quiz: { q: 'A list endpoint returns 100 rows and issues 101 queries. The quickest typical fix is to:', options: ['Load the related rows in bulk with a JOIN or one `IN (…)` query', 'Add an index on the foreign key', 'Run the 100 queries in parallel'], answer: 0, why: 'Replacing N per-row queries with one batched or joined query removes N network round trips.', notes: ['', 'Each query gets faster, but there are still 101 round trips.', 'The database still does 100 queries, and you use many connections at once.'] },
  },
  {
    id: 'pub-sub', n: 97, cat: 'architecture', icon: '📣', title: 'Publish–subscribe pattern',
    tagline: 'Publishers announce; any number of subscribers listen — without knowing each other.',
    problem: "When an order is placed, Orders calls Email, Inventory, Analytics, Fraud and Loyalty directly. Adding a sixth consumer means changing and redeploying Orders, and if Loyalty is slow, order placement is slow too.",
    idea: [
      "In **publish–subscribe** a producer publishes messages to a **topic** (or channel) on a broker; every **subscription** to that topic receives its own copy. Publishers don't know who listens, and subscribers don't know who published. This **decouples** services in time, space and implementation: add a new subscriber with zero changes to the publisher, and a slow subscriber doesn't slow the producer.",
      "Contrast with a **work queue** (lesson 8) where each message goes to **one** of several competing consumers for load sharing. Real systems combine both: a topic fans out to several *subscriptions* (one per service), and each subscription is a queue shared by that service's instances — Kafka **consumer groups**, SNS→SQS fan-out, Google Pub/Sub, RabbitMQ topic exchanges.",
      "Mind the details: delivery guarantees (lesson 98), ordering (usually per key/partition only), **schema contracts** for events, **idempotent consumers**, replay/retention (Kafka keeps messages; Redis pub/sub does not), and the loss of the call stack — a failure in a subscriber is no longer visible to the publisher, so you need monitoring, DLQs (lesson 93) and tracing (lesson 28).",
    ],
    steps: [
      { t: 'Publish to a topic', d: 'The producer emits “OrderPlaced” once.' },
      { t: 'Broker fans out', d: 'Each subscription gets a copy.' },
      { t: 'Consumers process independently', d: 'At their own pace, with their own retries.' },
      { t: 'Evolve freely', d: 'Subscribers come and go; the publisher is unchanged.' },
    ],
    tryIt: ['Publish 3 events in “Pub/Sub fan-out”: every subscriber gets all 3.', 'Switch to “Work queue”: the same events are split among workers.', 'Press “Add Fraud subscriber” and publish: no publisher change needed.', 'Take a subscriber offline, publish, bring it back: it catches up from its backlog.'],
    terms: [{ t: 'Topic', d: 'A named stream that publishers write to.' }, { t: 'Subscription', d: 'A consumer’s own view/cursor on a topic.' }, { t: 'Consumer group', d: 'Instances sharing one subscription’s work.' }],
    use: ['Notifying many services about one business event.', 'Integrating teams without tight coupling.', 'Activity feeds, notifications, analytics pipelines.'],
    watch: ['Hidden coupling via event schemas.', 'No ordering guarantee across partitions.', 'Redis pub/sub drops messages for offline subscribers.'],
    code: { title: 'Fan-out with Kafka consumer groups', lang: 'js', src: `// Publisher: knows nothing about consumers
await producer.send({ topic: 'orders.placed', messages: [{ key: String(order.id), value: JSON.stringify(order) }] });

// Each service uses its OWN groupId => each gets every message
const email = kafka.consumer({ groupId: 'email-service' });
const loyalty = kafka.consumer({ groupId: 'loyalty-service' });   // add later, no publisher change
for (const c of [email, loyalty]) {
  await c.connect();
  await c.subscribe({ topic: 'orders.placed' });
  await c.run({ eachMessage: async ({ message }) => handle(JSON.parse(message.value)) });
}
// Instances sharing the same groupId SPLIT the work (competing consumers).` },
    real: 'Google Cloud Pub/Sub, AWS SNS + SQS, Apache Kafka, RabbitMQ and NATS provide the pattern; in-process event emitters and browser DOM events are the same idea at small scale.',
    quiz: { q: 'You add a new service that must react to every order. In pub/sub, what changes in the publisher?', options: ['Nothing: the new service subscribes to the topic', 'It adds the new service to its list of receivers', 'It publishes each order to a second topic'], answer: 0, why: 'Pub/sub decouples producers from consumers; a new subscription simply starts receiving the topic’s messages.', notes: ['', 'The broker keeps the subscriptions. The publisher does not know who listens.', 'Many subscribers can read the same topic.'] },
  },
  {
    id: 'delivery-semantics', n: 98, cat: 'architecture', icon: '✉️', title: 'Message delivery semantics',
    tagline: 'At-most-once, at-least-once, exactly-once — what each really promises.',
    problem: "A payment message was sent. The acknowledgement got lost. Should the producer resend and risk charging twice, or give up and risk never charging? The network can't tell you whether the first attempt arrived.",
    idea: [
      "Over an unreliable network a sender can't distinguish “message lost” from “ack lost”, so systems pick a guarantee. **At-most-once:** send once, never retry — messages may be **lost**, never duplicated (fire-and-forget, metrics, UDP). **At-least-once:** retry until acknowledged — never lost, but may be **duplicated** (the default in SQS, RabbitMQ, Kafka consumers with manual commits). **Exactly-once delivery** is impossible in general (two generals problem).",
      "What *is* achievable is **exactly-once processing (effects)**: at-least-once delivery + an **idempotent consumer** (lesson 25) that deduplicates by a message ID or applies naturally idempotent updates. Kafka's “exactly-once semantics” combines idempotent producers, transactions and atomic offset commits within Kafka; once you touch an external side effect (an email, a card charge) you still need idempotency keys.",
      "Be deliberate about **when to acknowledge**: ack *after* processing (at-least-once, safe) rather than before (at-most-once). Pair with the outbox (lesson 49) on the producer side, DLQs (lesson 93) for poison messages and ordering keys when sequence matters. Default to **at-least-once + idempotency**.",
    ],
    steps: [
      { t: 'Producer sends', d: 'The message may be lost on the way.' },
      { t: 'Consumer processes', d: 'Then acknowledges (or the ack is lost).' },
      { t: 'Retry policy decides', d: 'None → at-most-once. Retry → at-least-once.' },
      { t: 'Deduplicate', d: 'Idempotent handling turns duplicates into one effect.' },
    ],
    tryIt: ['At-most-once with 20% loss: messages vanish.', 'At-least-once: nothing lost, but duplicates appear.', 'Compare the “At-least-once + idempotent consumer” row: duplicates have no extra effect.', 'Raise the loss rate and compare the three columns.'],
    terms: [{ t: 'Ack', d: 'Acknowledgement that a message was processed.' }, { t: 'Deduplication', d: 'Ignoring a message whose ID was already handled.' }, { t: 'Two generals problem', d: 'Why certainty over an unreliable channel is impossible.' }],
    use: ['Choosing queue/stream consumer settings.', 'Payments, orders and anything with side effects.', 'Metrics/logging (at-most-once is fine).'],
    watch: ['Acking before processing loses messages on crash.', 'Assuming “exactly-once” covers external side effects.', 'Dedup stores growing without bounds (use TTL).'],
    code: { title: 'At-least-once consumer with idempotent processing', lang: 'js', src: `await consumer.run({
  autoCommit: false,
  eachMessage: async ({ topic, partition, message }) => {
    const id = message.headers.eventId.toString();
    await db.tx(async (t) => {
      const fresh = await t.result('INSERT INTO processed(id) VALUES($1) ON CONFLICT DO NOTHING', [id]);
      if (fresh.rowCount === 0) return;                 // duplicate: already handled, skip
      await applyBusinessLogic(t, JSON.parse(message.value));   // effect + dedupe record commit together
    });
    await consumer.commitOffsets([{ topic, partition, offset: String(Number(message.offset) + 1) }]); // ack AFTER success
  },
});` },
    real: 'AWS SQS standard queues are at-least-once (FIFO queues dedupe within a window); Kafka offers idempotent producers and transactions; Stripe’s idempotency keys make payment retries safe.',
    quiz: { q: 'Which combination gives exactly-once *effects* on an unreliable network?', options: ['At-least-once delivery plus an idempotent consumer', 'At-most-once delivery plus a fast consumer', 'At-least-once delivery plus acknowledging before processing'], answer: 0, why: 'Retries guarantee delivery; deduplication ensures duplicates don’t repeat the side effect.', notes: ['', 'A lost message is never sent again, so its effect may never happen.', 'If the consumer crashes after the acknowledgement, the message is lost.'] },
  },
];
