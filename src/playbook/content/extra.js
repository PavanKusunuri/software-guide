export const EXTRA = [
  {
    id: 'query-optimization', n: 104, cat: 'database', icon: '🔬', title: 'Query optimisation & EXPLAIN ANALYZE',
    tagline: 'Stop guessing why a query is slow — ask the database what it actually did.',
    problem: "A query that took 2 ms with 10,000 users now takes 9 seconds with 100 million. Someone adds an index — nothing changes. Someone else rewrites the SQL — it gets slower. Without looking at the execution plan everyone is guessing.",
    idea: [
      "The database **planner** turns SQL into an execution plan: scan types (**Seq Scan**, **Index Scan**, **Index Only Scan**), join algorithms (nested loop, hash, merge) and orderings. `EXPLAIN` shows the *estimated* plan; **`EXPLAIN ANALYZE`** actually runs it and reports real rows, loops and timings.",
      "What to look for: **Seq Scans on big tables**, a huge *Rows Removed by Filter*, estimates far from actual rows (stale statistics — run `ANALYZE`), sorts spilling to disk, and nested loops over large sets.",
      "Typical fixes: add the right **index** (composite, partial, covering); write **sargable** predicates — don’t wrap the indexed column in a function (`LOWER(email)`), avoid leading wildcards (`LIKE '%x'`) and implicit casts; select only needed columns; add `LIMIT`; paginate by key not offset; and measure again.",
    ],
    steps: [
      { t: 'Capture the slow query', d: 'From logs, APM or pg_stat_statements.' },
      { t: 'EXPLAIN ANALYZE', d: 'Read the plan: scan type, rows, time.' },
      { t: 'Change one thing', d: 'Index, rewrite, or refresh statistics.' },
      { t: 'Re-measure', d: 'Confirm with real numbers.' },
    ],
    tryIt: ['Start with LOWER() and an index: still a Seq Scan — the function hides the index.', 'Tick the expression index and watch it flip to Index Scan.', 'Switch to LIKE ‘%x’: no B-tree can help.', 'Untick SELECT * with an exact lookup for an Index Only Scan, then scale to 100M rows.'],
    terms: [{ t: 'Sargable', d: '“Search-ARGument-able”: a predicate an index can use.' }, { t: 'Covering index', d: 'Contains every column the query needs.' }, { t: 'Statistics', d: 'Row-count estimates the planner relies on.' }],
    use: ['Before adding any index, read the plan.', 'Turn on slow-query logging (e.g. > 100 ms).', 'Re-run ANALYZE after bulk loads.'],
    watch: ['EXPLAIN ANALYZE really executes — wrap writes in a transaction you roll back.', 'Small tables legitimately use Seq Scans.', 'Indexes slow writes and cost memory.'],
    code: { title: 'Reading a plan (Postgres)', lang: 'sql', src: `EXPLAIN (ANALYZE, BUFFERS)
SELECT email FROM users WHERE lower(email) = 'ann@x.io';
--  Seq Scan on users  (actual time=412.1..412.1 rows=1 loops=1)
--    Filter: (lower(email) = 'ann@x.io')
--    Rows Removed by Filter: 999999
--  Execution Time: 412.3 ms

CREATE INDEX CONCURRENTLY users_lower_email_idx ON users (lower(email));
--  Index Scan using users_lower_email_idx … Execution Time: 0.05 ms` },
    real: 'Postgres, MySQL 8 (`EXPLAIN ANALYZE`), SQL Server (execution plans) and Oracle all expose plans. Tools like pgMustard and explain.depesz.com visualise them.',
    quiz: { q: 'WHERE LOWER(email) = ? is a Seq Scan even though email is indexed. What’s the best fix?', options: ['Index LOWER(email), or store emails in lower case', 'Rebuild the existing index on email', 'Add a second index on (email, id)'], answer: 0, why: 'The function hides the plain index. An expression index (or normalised data) makes the predicate sargable.', notes: ['', 'A fresh index still holds the original values, not the lower-case ones.', 'It also starts with the plain email, so LOWER(email) cannot use it for a lookup.'] },
  },
  {
    id: 'constraints', n: 105, cat: 'database', icon: '🧷', title: 'Foreign key & unique constraints',
    tagline: 'Let the database refuse invalid data — your last, race-proof line of defence.',
    problem: "A bug deletes a user but not their orders, leaving 1,300 orphan orders that crash the invoice report. Separately, two sign-ups with the same email race through your “check if exists” code — now password reset emails the wrong person.",
    idea: [
      "A **foreign key** says `orders.user_id` must reference an existing `users.id`. It blocks orphan rows and decides what happens on delete: **RESTRICT** (refuse), **CASCADE** (delete dependants too — powerful, dangerous), **SET NULL** or **SET DEFAULT**.",
      "A **unique constraint** (backed by a unique index) guarantees no two rows share a value. It is the only *race-proof* way to enforce uniqueness: an application-level “SELECT then INSERT” has a race window (lesson 90) while the constraint is checked atomically inside the database. Catch the violation and turn it into a friendly “already taken”.",
      "Other constraints — `NOT NULL`, `CHECK (price >= 0)`, composite uniques, partial uniques (`UNIQUE … WHERE deleted_at IS NULL`) — make illegal states unrepresentable. Costs: small write overhead and the need to index the FK column (databases don’t always do it for you), plus awkwardness in sharded systems where FKs can’t span shards.",
    ],
    steps: [
      { t: 'Declare', d: 'REFERENCES users(id) ON DELETE RESTRICT; UNIQUE (email).' },
      { t: 'Insert / update', d: 'The DB checks the rule inside the statement.' },
      { t: 'Violation', d: 'Statement fails with a specific error code.' },
      { t: 'Handle', d: 'Map the error to a clear user message or a retry.' },
    ],
    tryIt: ['With FK on, try “Order for user 99”: rejected. Untick FK: an orphan appears.', 'Choose ON DELETE CASCADE then delete user 1: orders vanish too.', 'SET NULL keeps orders but loses ownership.', 'Sign up ann@x.io again with UNIQUE on/off.'],
    terms: [{ t: 'Referential integrity', d: 'Every reference points at something that exists.' }, { t: 'ON DELETE', d: 'Policy for children when the parent is removed.' }, { t: 'Partial unique index', d: 'Uniqueness only over rows matching a condition.' }],
    use: ['Always for core relational data (orders → users).', 'UNIQUE for emails, usernames, idempotency keys, external ids.', 'Add CHECK constraints for simple business rules.'],
    watch: ['CASCADE can delete far more than you expect.', 'Index FK columns to avoid slow deletes and lock contention.', 'Bulk imports may need constraints deferred.'],
    code: { title: 'Constraints in SQL', lang: 'sql', src: `CREATE TABLE users  (id bigserial PRIMARY KEY, email text NOT NULL UNIQUE);
CREATE TABLE orders (
  id       bigserial PRIMARY KEY,
  user_id  bigint NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  total    numeric NOT NULL CHECK (total >= 0)
);
CREATE INDEX ON orders (user_id);            -- FK columns need their own index

-- in app code, handle the violation:
-- catch (e) { if (e.code === '23505') return res.status(409).send('Email already registered'); }` },
    real: 'Unique usernames, idempotency keys and one-booking-per-seat rules are typically enforced by a database constraint, not by an application check alone.',
    quiz: { q: 'Why is a UNIQUE constraint better than “SELECT to check, then INSERT”?', options: ['The check is atomic, so two requests cannot both pass', 'It checks sooner, so it finishes before the other request', 'It locks the whole table, so inserts run one at a time'], answer: 0, why: 'Two requests can both pass the SELECT before either inserts. The constraint is enforced atomically by the database.', notes: ['', 'Speed only makes the gap smaller. The constraint removes it.', 'Only inserts with the same key wait for each other.'] },
  },
  {
    id: 'partitioning', n: 106, cat: 'database', icon: '🗂️', title: 'Table partitioning',
    tagline: 'Split one huge table into smaller physical pieces — on the same server.',
    problem: "Your `orders` table has 3 billion rows. Queries for “last week” scan far too much, indexes no longer fit in RAM, and deleting rows older than two years locks the table and bloats it for days.",
    idea: [
      "**Partitioning** divides one logical table into many physical partitions by a **partition key**. Strategies: **range** (by date — the most common for time-series), **hash** (by user id, spreading evenly), **list** (by region/tenant).",
      "The planner performs **partition pruning**: if the query filters on the partition key, it reads only the matching partitions and ignores the rest. Each partition has smaller indexes that fit in memory, vacuum/maintenance runs per partition, and **retention is trivial**: `DROP`/detach an old partition instantly instead of `DELETE`-ing millions of rows.",
      "It is **not sharding**: all partitions live on one database server (sharding spreads data across servers, lesson 12). Choose a key that appears in most queries’ `WHERE`; a query without it scans every partition (slower than a single table!). The primary key usually must include the partition key.",
    ],
    steps: [
      { t: 'Choose a key', d: 'The column most queries filter on.' },
      { t: 'Create partitions', d: 'One per month / hash bucket / region.' },
      { t: 'Prune', d: 'Planner touches only relevant partitions.' },
      { t: 'Roll', d: 'Create next month’s partition, drop the oldest.' },
    ],
    tryIt: ['Range + filter by “a month”: 1 of 12 partitions read.', 'Switch the filter to “a user”: all 12 are scanned — wrong key!', 'Try Hash with “a user” and List with “a region”.', 'Compare the two archive buttons: dropping the partition vs DELETE.'],
    terms: [{ t: 'Partition pruning', d: 'Skipping partitions that can’t match the filter.' }, { t: 'Partition key', d: 'Column deciding which partition a row lives in.' }, { t: 'Detach / drop', d: 'Remove a partition as a metadata operation.' }],
    use: ['Time-series, logs, events, orders with retention policies.', 'Multi-tenant tables by tenant id.', 'Very large tables where indexes outgrow memory.'],
    watch: ['Queries missing the partition key scan everything.', 'Too many tiny partitions slow planning.', 'Unique constraints must include the partition key.'],
    code: { title: 'Range partitions by month (Postgres)', lang: 'sql', src: `CREATE TABLE orders (
  id bigserial, user_id bigint, created_at timestamptz NOT NULL, total numeric,
  PRIMARY KEY (id, created_at)
) PARTITION BY RANGE (created_at);

CREATE TABLE orders_2024_01 PARTITION OF orders
  FOR VALUES FROM ('2024-01-01') TO ('2024-02-01');

-- retention in milliseconds, not hours:
ALTER TABLE orders DETACH PARTITION orders_2024_01;  DROP TABLE orders_2024_01;` },
    real: 'Postgres declarative partitioning, MySQL partitions and BigQuery date-partitioned tables all follow this idea. (Kafka and Cassandra also say “partition”, but there it means spreading data across servers.) pg_partman automates partition creation.',
    quiz: { q: 'What’s the biggest operational win of range-partitioning a log table by month?', options: ['Old data goes by dropping a partition, not by deleting rows', 'Every query becomes faster, whatever it filters on', 'Writes are spread over several servers'], answer: 0, why: 'Dropping a partition is a near-instant metadata operation; deleting millions of rows is slow and bloats the table.', notes: ['', 'Only queries that filter on the month can skip partitions.', 'That is sharding. Partitions normally stay in one database.'] },
  },
  {
    id: 'reverse-proxy', n: 107, cat: 'scale', icon: '🛡️', title: 'Reverse proxies',
    tagline: 'A server in front of your servers that handles the messy internet for them.',
    problem: "Your app servers speak a slow, heavyweight framework. Phones on bad connections keep workers busy for seconds trickling bytes. Static images eat CPU. Each server terminates its own TLS. One bad client can tie up all 10 workers.",
    idea: [
      "A **reverse proxy** (nginx, HAProxy, Envoy, Caddy, Traefik, CloudFront) accepts client connections and forwards them to backend servers. Clients only ever see the proxy. (A *forward* proxy does the opposite: it sits in front of clients.)",
      "What it buys you: **TLS termination** (certs in one place), **caching** of static/semi-static responses, **compression**, **connection pooling & keep-alive** to the backend, **request buffering / slow-client protection** (the proxy absorbs slow readers so app workers are freed immediately), **routing** by host/path, **load balancing** and health checks, **rate limiting**, and **security** (hide backends, filter bad requests, WAF).",
      "It’s a building block under load balancers (lesson 2), API gateways (22) and CDNs (5) — they are specialised reverse proxies. The proxy becomes a critical path component, so run several, keep config in version control, and watch for it becoming a bottleneck or single point of failure.",
    ],
    steps: [
      { t: 'Client connects', d: 'To the proxy, over TLS.' },
      { t: 'Proxy decides', d: 'Serve from cache, or route to a backend.' },
      { t: 'Backend responds fast', d: 'On a quick internal link.' },
      { t: 'Proxy delivers', d: 'Buffers and trickles to slow clients itself.' },
    ],
    tryIt: ['Turn the proxy off with 25% slow clients: workers get pinned and requests are rejected.', 'Turn it on with buffering: the slow clients no longer hold workers.', 'Toggle static caching and watch the share served “by the proxy alone”.', 'Double the traffic to see how much headroom you gained.'],
    terms: [{ t: 'TLS termination', d: 'Decrypting HTTPS at the proxy.' }, { t: 'Request buffering', d: 'Reading a full request/response before passing it on.' }, { t: 'Upstream', d: 'The backend servers behind the proxy.' }],
    use: ['Always in front of app servers.', 'To serve static files and cache at the edge.', 'To route /api, /images, /admin to different services.'],
    watch: ['Preserve client IPs (X-Forwarded-For) for logs and rate limiting.', 'Misconfigured timeouts cause mysterious 502/504s.', 'Don’t cache personalised responses by accident.'],
    code: { title: 'nginx reverse proxy with caching', lang: 'nginx', src: `proxy_cache_path /var/cache/nginx keys_zone=static:50m max_size=2g inactive=1h;

server {
  listen 443 ssl;                              # TLS terminated here
  http2 on;
  ssl_certificate     /etc/nginx/tls/fullchain.pem;
  ssl_certificate_key /etc/nginx/tls/privkey.pem;
  proxy_http_version 1.1;                      # these two lines let the
  proxy_set_header Connection "";              # backend keep-alive work
  location /static/ { proxy_cache static; proxy_cache_valid 200 1h; proxy_pass http://app; }
  location /api/    { proxy_pass http://app; proxy_buffering on;      # absorbs slow clients
                      proxy_set_header Connection "";
                      proxy_set_header X-Forwarded-For $remote_addr; }
}
upstream app { server 10.0.0.11:3000; server 10.0.0.12:3000; keepalive 64; }` },
    real: 'nginx and HAProxy front a large share of the web; Cloudflare and CloudFront are global reverse proxies; Envoy powers service meshes.',
    quiz: { q: 'How does a reverse proxy protect app workers from slow clients?', options: ['It buffers the response, so the worker is free at once', 'It closes connections that are slower than a set speed', 'It sends each slow client to its own worker'], answer: 0, why: 'The backend hands the response to the proxy at LAN speed; the proxy then drip-feeds the slow client without occupying a worker.', notes: ['', 'Slow clients still get their response. The proxy waits for them.', 'Then slow clients would still occupy workers.'] },
  },
  {
    id: 'workers-scheduling', n: 108, cat: 'scale', icon: '⏰', title: 'Background workers & job scheduling',
    tagline: 'Do slow work off the request path — and make sure scheduled jobs run exactly once.',
    problem: "Sending 5,000 emails inside the HTTP request makes the page time out. And after you scale to three app servers, the nightly “send invoices” cron suddenly runs three times — every customer is billed three times at 2 a.m.",
    idea: [
      "**Background workers** pull jobs from a queue (Sidekiq, Celery, BullMQ, SQS consumers) and run them outside the request: emails, image/video processing, reports, webhooks. Scale them independently, give them retries with backoff, timeouts, and a DLQ (lesson 93). Make jobs **idempotent** because they’re delivered at least once.",
      "**Job scheduling** triggers work by time: cron expressions, delayed jobs, recurring tasks. The trap: if every app instance runs its own in-process scheduler, a job fires **N times**. Run the scheduler as a **single dedicated process**, or let all instances try but acquire a **distributed lock / lease** (Redis `SET NX PX`, DB row lock, etcd) so exactly one wins, with another ready to take over if it dies (leader election, lesson 33).",
      "Also design for **overlap** (skip if the previous run is still going), **missed runs** (catch-up policy after downtime), **time zones/DST**, **observability** (last run, duration, failures) and keep the scheduler thin: it should only *enqueue* work for the workers.",
    ],
    steps: [
      { t: 'Tick', d: 'The schedule says “now”.' },
      { t: 'Win the lock', d: 'One instance acquires the lease.' },
      { t: 'Enqueue', d: 'Publish jobs for workers.' },
      { t: 'Workers execute', d: 'Retries, timeouts, metrics.' },
    ],
    tryIt: ['3 instances, no lock: duplicate runs appear every tick.', 'Tick “Distributed lock”: exactly one run per slot.', 'Set duration longer than the interval: overlapping copies — tick “Skip if previous run still going”.', 'Crash instance 1 with 1 instance (missed runs) vs 3 instances + lock (others take over).'],
    terms: [{ t: 'Lease', d: 'A lock that expires automatically.' }, { t: 'Cron', d: 'Time-based schedule expression.' }, { t: 'Misfire policy', d: 'What to do about runs missed during downtime.' }],
    use: ['Emails, thumbnails, exports, billing runs, cleanup.', 'Recurring reports and syncs.', 'Anything slower than ~200 ms that the user doesn’t need to wait for.'],
    watch: ['Duplicate scheduler instances cause duplicate side effects.', 'A job that outlives its lock’s TTL can run twice.', 'Timezone changes (DST) skip or repeat runs.'],
    code: { title: 'Run a job once across instances (Redis lock, Node.js)', lang: 'js', src: `cron.schedule('0 2 * * *', async () => {          // every instance fires this
  const slot = new Date().toISOString().slice(0, 13);   // one lock per hour slot
  const got = await redis.set(\`lock:invoices:\${slot}\`, NODE_ID, 'NX', 'EX', 3600);
  if (!got) return;                                     // someone else won — skip
  await queue.add('send-invoices', { slot });           // enqueue; workers do the real work
});` },
    real: 'Kubernetes CronJobs, AWS EventBridge Scheduler, Quartz clustered mode, Sidekiq-Cron and Celery beat (single instance!) address exactly this.',
    quiz: { q: 'You deploy 3 instances, each with an in-process cron for “send invoices”. What happens by default?', options: ['It runs three times', 'It runs once, on the instance that started first', 'It runs once, because the scheduler removes duplicates'], answer: 0, why: 'Each instance has its own scheduler, so the job fires on all three unless you elect a leader or use a distributed lock.', notes: ['', 'The instances do not know about each other. You must add a leader or a lock.', 'An in-process scheduler sees only its own process.'] },
  },
  {
    id: 'webhook-verification', n: 109, cat: 'architecture', icon: '✍️', title: 'Webhook verification',
    tagline: 'Your webhook URL is public. Prove each request really came from the provider.',
    problem: "Your endpoint `/webhooks/payments` marks orders as paid when it receives “payment.succeeded”. An attacker finds the URL, sends a hand-crafted request, and gets $1,000 of goods for free. Or they replay a real event captured last week.",
    idea: [
      "Webhooks are **inbound HTTP calls from another service**. Anyone on the internet can call your URL, so you must authenticate them. The standard: the provider computes an **HMAC** (e.g. HMAC-SHA256) over the **raw request body** (plus a timestamp) using a **shared secret**, and sends it in a header. You recompute and compare with a **constant-time** comparison. A forged or edited payload produces a different signature.",
      "Signing the body alone doesn’t stop **replay** — an attacker can resend a genuine signed request. So include a **timestamp** in the signed data and reject anything older than a few minutes, and **de-duplicate by event id** so repeated deliveries are processed once (lesson 25). Also: use HTTPS, rotate secrets, verify **before** parsing/acting, keep the secret out of code, and optionally allow-list the provider’s IP ranges as a *second* layer (never the only one).",
      "Some providers sign with asymmetric keys (a public key you verify with) — the principle is identical. Never trust the “source” of a webhook by its payload alone: when the amount matters, **re-fetch the object from the provider’s API** using your API key.",
    ],
    steps: [
      { t: 'Provider signs', d: 'HMAC(secret, timestamp + body) in a header.' },
      { t: 'You receive raw body', d: 'Don’t re-serialise JSON before verifying.' },
      { t: 'Recompute & compare', d: 'Constant-time compare; check timestamp.' },
      { t: 'Dedupe & process', d: 'Ignore already-seen event ids.' },
    ],
    tryIt: ['Send real events: they’re accepted.', 'Click “Attacker forges”: rejected. Untick “Verify signature”: the attack succeeds.', 'Edit the amount: with verification on the signature no longer matches.', 'Replay a captured event: caught by the timestamp window or event-id de-duplication.'],
    terms: [{ t: 'HMAC', d: 'Keyed hash proving integrity and authenticity.' }, { t: 'Replay attack', d: 'Resending a valid captured message.' }, { t: 'Constant-time compare', d: 'Equality check that doesn’t leak timing.' }],
    use: ['Every webhook receiver — payments, Git hosts, messaging, SaaS.', 'Any callback from a third party that triggers money or data changes.', 'Your own outgoing webhooks: sign them too.'],
    watch: ['Parsing then re-stringifying JSON changes the bytes and breaks the signature.', 'Never log the secret or full auth headers.', 'Respond 2xx quickly and do the work asynchronously.'],
    code: { title: 'Verifying a signed webhook (Node.js / Express)', lang: 'js', src: `app.post('/webhooks/payments', express.raw({ type: 'application/json' }), async (req, res) => {
  const ts = req.header('X-Timestamp');
  const sig = req.header('X-Signature');
  const expected = crypto.createHmac('sha256', process.env.WEBHOOK_SECRET)
    .update(\`\${ts}.\${req.body}\`).digest('hex');           // raw body, not re-serialised

  const a = Buffer.from(sig || ''), b = Buffer.from(expected);
  const ok = a.length === b.length && crypto.timingSafeEqual(a, b); // lengths must match
  if (!ok) return res.status(401).end();
  if (Math.abs(Date.now() / 1000 - Number(ts)) > 300) return res.status(400).end(); // replay window

  await queue.add('handle-webhook', JSON.parse(req.body));    // saved first; de-dupe by event id
  res.status(200).end();
});` },
    real: 'Stripe (Stripe-Signature), GitHub (X-Hub-Signature-256), Slack (X-Slack-Signature + timestamp) and Shopify all sign webhooks with HMAC-SHA256.',
    quiz: { q: 'Which combination best protects a webhook endpoint?', options: ['HMAC signature, timestamp check and event-id de-duplication', 'HTTPS, a secret URL path and an allow-list of sender IPs', 'An HMAC signature on every request, checked in constant time'], answer: 0, why: 'The signature proves origin and integrity, the timestamp stops replay of old events, and event-id de-duplication makes processing safe.', notes: ['', 'Nothing proves the content is genuine, and repeats are not detected.', 'Good, but an old signed request could be sent again.'] },
  },
  {
    id: 'webhook-retries', n: 110, cat: 'architecture', icon: '📮', title: 'Webhook delivery & retries',
    tagline: 'The sender can’t know you got it — so it retries, and you must cope with duplicates.',
    problem: "Your server was down for 20 minutes during a deploy. Dozens of “payment.succeeded” webhooks failed. Some providers never retry; others retry so aggressively they knock your recovering server back over. And when a retry arrives for an event you *did* process, you ship the order twice.",
    idea: [
      "Delivery is **at-least-once**. A sender treats any non-2xx or timeout as failure and **retries on a schedule** — typically exponential backoff with jitter (e.g. 1 min, 5 min, 30 min, 2 h… for up to ~3 days) — then marks the delivery failed and may **disable** the endpoint. The tricky case is the **lost ack**: you processed the event, but the 200 never reached the sender, so it resends → a duplicate.",
      "As a **receiver**: return **2xx quickly** (save the raw event to a queue/table, then process asynchronously); be **idempotent** (store processed `event.id`s, or make operations naturally idempotent); tolerate **out-of-order** delivery (use event timestamps/versions or re-fetch current state); and monitor failures and provide a **replay** tool.",
      "As a **sender**: sign payloads, include a unique event id, use backoff + jitter, cap attempts and total time, expose delivery logs and manual resend, circuit-break unhealthy endpoints (lesson 17) and rate-limit per endpoint so a recovering consumer isn’t crushed.",
    ],
    steps: [
      { t: 'First attempt', d: 'POST the event to the endpoint.' },
      { t: 'Failure or timeout', d: 'Non-2xx, or no response.' },
      { t: 'Retry with backoff', d: 'Wait longer each time, with jitter.' },
      { t: 'Give up / alert', d: 'Mark failed; surface in a dashboard.' },
    ],
    tryIt: ['With “No retries” and the outage on, events during 12–32 s are lost.', 'Switch to Exponential: retries ride out the outage — but watch duplicates appear.', 'Raise “Response lost in transit”: more events are processed twice.', 'Tick “Receiver de-duplicates by event id”: duplicate processing falls to zero.'],
    terms: [{ t: 'At-least-once', d: 'May deliver more than once, never silently drops.' }, { t: 'Lost ack', d: 'Processed, but the success response was lost.' }, { t: 'Replay', d: 'Manually resending past events.' }],
    use: ['Payments, shipping, CI, chat and SaaS integrations.', 'Accept → enqueue → 200, then process.', 'Event-id tables with a unique constraint.'],
    watch: ['Slow handlers cause timeouts and therefore duplicates.', 'Don’t depend on delivery order.', 'Endpoints that stay down get auto-disabled by providers.'],
    code: { title: 'Fast ack + idempotent processing (Node.js)', lang: 'js', src: `app.post('/webhooks', express.raw({ type: 'application/json' }), async (req, res) => {
  // verify the signature first (lesson 109)
  const evt = JSON.parse(req.body);
  // The table is also the work queue, so saving and queueing cannot come apart
  await db.none(
    'INSERT INTO webhook_events (id, payload) VALUES ($1, $2) ON CONFLICT (id) DO NOTHING',
    [evt.id, evt]);
  res.status(200).end();                                     // ack within a second
});
// A worker picks up rows where processed_at IS NULL (FOR UPDATE SKIP LOCKED),
// does the work, and sets processed_at in the same transaction.` },
    real: 'Stripe retries for up to 3 days with exponential backoff; Shopify and Slack publish their own retry schedules and can switch off a chronically failing endpoint. GitHub does not retry automatically: you redeliver failed events yourself.',
    quiz: { q: 'Why can a webhook be delivered twice even if your server processed it successfully?', options: ['Your 200 response may be lost, so the sender retries', 'Your server returned 200 before it finished the work', 'TCP can deliver the same request to your app twice'], answer: 0, why: 'The sender can’t tell “processed but ack lost” from “never received”, so it retries — your handler must be idempotent.', notes: ['', 'The sender saw a 200, so it has no reason to retry.', 'TCP removes duplicate packets. The repeat comes from the sender.'] },
  },
];
