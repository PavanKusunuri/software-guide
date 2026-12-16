export const EXTRA2 = [
  {
    id: 'partitioning', n: 50, cat: 'database', icon: '🗂️', title: 'Table partitioning',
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
    tryIt: ['Range + filter by “a month”: 1 of 12 partitions read.', 'Switch the filter to “a user”: all 12 are scanned — wrong key!', 'Try Hash with “a user” and List with “a region”.', 'Compare the two archive buttons: DROP PARTITION vs DELETE.'],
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
    real: 'Postgres declarative partitioning, MySQL partitions, BigQuery date-partitioned tables, and Kafka/Cassandra partitions all follow the same idea. pg_partman automates partition creation.',
    quiz: { q: 'What’s the biggest operational win of range-partitioning a log table by month?', options: ['Writes become atomic', 'Old data is removed by dropping a partition instead of deleting rows', 'It removes the need for indexes', 'It spreads data across servers'], answer: 1, why: 'Dropping a partition is a near-instant metadata operation; deleting millions of rows is slow and bloats the table.' },
  },
  {
    id: 'cache-stampede', n: 51, cat: 'scale', icon: '🐘', title: 'Cache stampede',
    tagline: 'A popular cache entry expires and a thousand requests rebuild it at once.',
    problem: "Your homepage data is cached for 60 seconds and costs 800 ms of database work to build. At minute 12:00:00 it expires — and 900 requests arrive in that same second. All 900 miss, all 900 hit the database, the database melts, and the cache never gets repopulated.",
    idea: [
      "A **cache stampede** (a.k.a. thundering herd or dog-piling) occurs when many requests simultaneously miss the same key and all go to the origin. It’s especially vicious when many keys share the **same TTL** and expire together, or after a cache restart/flush (a *cold start*).",
      "Defences: **jittered TTLs** (add ±10–30% randomness so keys don’t expire in lock-step); **single-flight / request coalescing** (the first miss takes a lock and rebuilds while the rest wait or share the result); **stale-while-revalidate** (serve the expired value instantly while one background refresh runs); **early/probabilistic refresh** (refresh a little *before* expiry); and **cache warming** before launch or after a deploy.",
      "Combine with protecting the origin: rate-limit rebuilds, set timeouts, and keep a short **negative cache** for “not found”. Always size the database for a *miss storm*, not just average load.",
    ],
    steps: [
      { t: 'Hot key expires', d: 'TTL hits zero.' },
      { t: 'Burst of misses', d: 'Every concurrent request sees an empty cache.' },
      { t: 'Origin overload', d: 'All go to the database; rebuilds slow down.' },
      { t: 'Mitigate', d: 'Jitter, single-flight or serve-stale.' },
    ],
    tryIt: ['Mitigation “None”: watch the spike when the 20 keys expire together.', 'Choose TTL jitter: the spike spreads into small bumps.', 'Single-flight: database load stays tiny; some requests wait.', 'Hit “Flush the cache” under each mode and compare.'],
    terms: [{ t: 'Single-flight', d: 'Only one caller recomputes; others reuse its result.' }, { t: 'Stale-while-revalidate', d: 'Serve the old value while refreshing in the background.' }, { t: 'Jitter', d: 'Random variation added to timings.' }],
    use: ['Any very hot key or expensive-to-compute value.', 'After cache flushes, failovers and deploys.', 'Together with CDN `stale-while-revalidate` headers.'],
    watch: ['A lock that never releases blocks everyone — give it a timeout.', 'Serving stale is only OK if staleness is acceptable.', 'Don’t set one TTL for millions of keys written at once.'],
    code: { title: 'Single-flight + jittered TTL (Node.js)', lang: 'js', src: `const inflight = new Map();
async function getCached(key, build, ttl = 60) {
  const hit = await redis.get(key);
  if (hit) return JSON.parse(hit);
  if (inflight.has(key)) return inflight.get(key);          // 👈 share the one rebuild
  const p = (async () => {
    const value = await build();
    const jitter = 1 + (Math.random() - 0.5) * 0.3;         // ±15% TTL
    await redis.set(key, JSON.stringify(value), 'EX', Math.round(ttl * jitter));
    return value;
  })().finally(() => inflight.delete(key));
  inflight.set(key, p);
  return p;
}` },
    real: 'Facebook’s “leases” in Memcache, Cloudflare/Fastly `stale-while-revalidate`, and Go’s `singleflight` package were all built to stop stampedes.',
    quiz: { q: 'Which technique avoids many keys expiring at the exact same second?', options: ['A longer TTL', 'Adding random jitter to each TTL', 'Disabling the cache', 'Bigger database'], answer: 1, why: 'Jitter spreads expirations over a window, so rebuilds arrive gradually instead of as a single spike.' },
  },
  {
    id: 'distributed-caching', n: 52, cat: 'scale', icon: '💍', title: 'Distributed caching & consistent hashing',
    tagline: 'Spread a cache over many nodes — and add or remove nodes without losing everything.',
    problem: "One Redis node can’t hold your 400 GB working set. You shard keys across 4 nodes with `hash(key) % 4`. When you add a fifth node, `% 5` changes the owner of nearly every key. The whole cache goes cold at once, and the database takes a stampede.",
    idea: [
      "A **distributed cache** partitions keys over several nodes so capacity and throughput scale horizontally. The client (or a proxy) must pick the node for each key deterministically.",
      "**Modulo hashing** (`hash % N`) is simple but brittle: changing N remaps ~**(N−1)/N** of all keys. **Consistent hashing** places nodes and keys on a **ring**; each key belongs to the first node clockwise. Adding or removing a node only moves the keys in one arc — about **1/N** of the data. **Virtual nodes** (each server appears at many points) even out the load and let you weight stronger machines.",
      "Add **replication** (store each key on the next K nodes clockwise) for resilience, and expect a cache to be lossy: nodes can vanish. Redis Cluster uses 16,384 fixed *hash slots* — a related idea; Memcached clients and Dynamo-style stores use rings.",
    ],
    steps: [
      { t: 'Hash nodes', d: 'Place each node (and virtual nodes) on the ring.' },
      { t: 'Hash the key', d: 'Find the key’s position on the ring.' },
      { t: 'Walk clockwise', d: 'First node reached owns the key.' },
      { t: 'Topology change', d: 'Only keys in the affected arc move.' },
    ],
    tryIt: ['Add a node and compare “moved” counts for the ring vs hash % N.', 'Drop virtual nodes to 1: the load imbalance gets ugly.', 'Raise virtual nodes to 100 for an even spread.', 'Remove a node and see its keys scatter to neighbours.'],
    terms: [{ t: 'Hash ring', d: 'A circular hash space.' }, { t: 'Virtual node', d: 'Many ring positions per physical server.' }, { t: 'Hash slot', d: 'Redis Cluster’s fixed 16,384 buckets.' }],
    use: ['Memcached/Redis client-side sharding.', 'CDN, load balancers with sticky routing, sharded databases.', 'Any “which node owns this key” problem with changing membership.'],
    watch: ['Moved keys are cache misses — warm gradually.', 'Hot keys still overload one node; replicate or split them.', 'Use a good hash function (not Java’s String.hashCode).'],
    code: { title: 'A tiny consistent-hash ring (Node.js)', lang: 'js', src: `const crypto = require('crypto');
const h = (s) => parseInt(crypto.createHash('md5').update(s).digest('hex').slice(0, 8), 16);

class Ring {
  constructor(nodes, vnodes = 100) {
    this.points = [];
    for (const n of nodes) for (let v = 0; v < vnodes; v++) this.points.push({ n, p: h(n + '#' + v) });
    this.points.sort((a, b) => a.p - b.p);
  }
  get(key) {
    const k = h(key);
    return (this.points.find((x) => x.p >= k) ?? this.points[0]).n;   // first clockwise
  }
}` },
    real: 'Amazon Dynamo, Cassandra, Riak and Akamai’s original CDN used consistent hashing; Memcached clients (ketama) and Envoy’s ring-hash load balancer do too.',
    quiz: { q: 'You grow a 4-node cache to 5 nodes. Roughly what fraction of keys move with consistent hashing?', options: ['About 80%', 'About 20% (1/N)', 'Exactly 0%', '100%'], answer: 1, why: 'The new node takes over one arc of the ring — about 1/5 of the keys — instead of reshuffling nearly everything like hash % N.' },
  },
  {
    id: 'reverse-proxy', n: 53, cat: 'scale', icon: '🛡️', title: 'Reverse proxies',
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
  listen 443 ssl http2;                        # TLS terminated here
  location /static/ { proxy_cache static; proxy_cache_valid 200 1h; proxy_pass http://app; }
  location /api/    { proxy_pass http://app; proxy_buffering on;      # absorbs slow clients
                      proxy_set_header X-Forwarded-For $remote_addr; }
}
upstream app { server 10.0.0.11:3000; server 10.0.0.12:3000; keepalive 64; }` },
    real: 'nginx and HAProxy front a large share of the web; Cloudflare and CloudFront are global reverse proxies; Envoy powers service meshes.',
    quiz: { q: 'How does a reverse proxy protect app workers from slow clients?', options: ['It makes clients faster', 'It buffers the response so the worker is freed immediately', 'It deletes slow requests', 'It encrypts the data'], answer: 1, why: 'The backend hands the response to the proxy at LAN speed; the proxy then drip-feeds the slow client without occupying a worker.' },
  },
  {
    id: 'dead-letter-queues', n: 54, cat: 'reliability', icon: '🪦', title: 'Dead letter queues',
    tagline: 'A parking lot for messages that can never be processed — so they don’t block the rest.',
    problem: "One malformed message crashes the consumer every time. The queue redelivers it forever. The worker spends all its time retrying that single message and every healthy message behind it waits. Hours later the queue has a million items.",
    idea: [
      "Queues deliver **at least once**: if a consumer fails or times out, the message is redelivered. A **poison message** fails *every* time (bad data, a bug, a deleted dependency). Without a limit it loops forever, wasting capacity and causing head-of-line blocking.",
      "A **dead-letter queue (DLQ)** is a separate queue where the broker moves a message after **N failed attempts** (`maxReceiveCount` in SQS, `x-dead-letter-exchange` in RabbitMQ). Healthy traffic keeps flowing; the poison messages wait for humans.",
      "Operate it properly: **alert on DLQ depth**, keep the original payload plus error context (stack trace, attempt count, timestamps), set a **retention** longer than your on-call response time, and build a **redrive** path to replay messages after the bug is fixed. Distinguish *transient* failures (retry with backoff) from *permanent* ones (send to the DLQ immediately).",
    ],
    steps: [
      { t: 'Deliver', d: 'Consumer receives the message.' },
      { t: 'Fail & retry', d: 'Redelivered up to maxReceiveCount.' },
      { t: 'Dead-letter', d: 'Broker moves it to the DLQ.' },
      { t: 'Inspect & redrive', d: 'Fix the cause, then replay.' },
    ],
    tryIt: ['Turn the DLQ off with 10% poison at 4/s: the queue depth grows without bound.', 'Turn it on with max attempts 3: the queue stays bounded and poison collects in the DLQ.', 'Press “Fix the bug & redrive” to reprocess the dead letters.', 'Raise max attempts to 10: more wasted work before parking.'],
    terms: [{ t: 'Poison message', d: 'A message that fails every time it’s processed.' }, { t: 'maxReceiveCount', d: 'Attempts before dead-lettering.' }, { t: 'Redrive', d: 'Moving DLQ messages back for reprocessing.' }],
    use: ['Every queue consumer in production.', 'Webhook and event processing pipelines.', 'Alongside idempotent handlers (lesson 25).'],
    watch: ['An unmonitored DLQ is a silent data-loss black hole.', 'Don’t dead-letter on transient outages — back off and retry.', 'Redriving without the fix just refills the DLQ.'],
    code: { title: 'SQS queue with a DLQ (AWS CDK)', lang: 'js', src: `const dlq = new sqs.Queue(this, 'OrdersDLQ', { retentionPeriod: Duration.days(14) });

const queue = new sqs.Queue(this, 'Orders', {
  visibilityTimeout: Duration.seconds(60),
  deadLetterQueue: { queue: dlq, maxReceiveCount: 5 },   // after 5 failed receives → DLQ
});

new cloudwatch.Alarm(this, 'DlqNotEmpty', {
  metric: dlq.metricApproximateNumberOfMessagesVisible(),
  threshold: 1, evaluationPeriods: 1,                    // page someone
});` },
    real: 'AWS SQS/SNS, Azure Service Bus, RabbitMQ, Kafka (via retry/dead-letter topics) and Google Pub/Sub all support dead-lettering.',
    quiz: { q: 'What problem does a DLQ primarily solve?', options: ['Slow producers', 'Poison messages blocking and endlessly retrying in the main queue', 'Network latency', 'Message encryption'], answer: 1, why: 'After a bounded number of attempts the bad message is set aside so healthy messages can continue.' },
  },
  {
    id: 'workers-scheduling', n: 55, cat: 'scale', icon: '⏰', title: 'Background workers & job scheduling',
    tagline: 'Do slow work off the request path — and make sure scheduled jobs run exactly once.',
    problem: "Sending 5,000 emails inside the HTTP request makes the page time out. And after you scale to three app servers, the nightly “send invoices” cron suddenly runs three times — every customer is billed three times at 2 a.m.",
    idea: [
      "**Background workers** pull jobs from a queue (Sidekiq, Celery, BullMQ, SQS consumers) and run them outside the request: emails, image/video processing, reports, webhooks. Scale them independently, give them retries with backoff, timeouts, and a DLQ (lesson 54). Make jobs **idempotent** because they’re delivered at least once.",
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
    quiz: { q: 'You deploy 3 instances, each with an in-process cron for “send invoices”. What happens by default?', options: ['It runs once', 'It runs three times', 'It never runs', 'The cron fails to start'], answer: 1, why: 'Each instance has its own scheduler, so the job fires on all three unless you elect a leader or use a distributed lock.' },
  },
  {
    id: 'webhook-verification', n: 56, cat: 'architecture', icon: '✍️', title: 'Webhook verification',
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
    code: { title: 'Verifying a signed webhook (Node.js / Express)', lang: 'js', src: `app.post('/webhooks/payments', express.raw({ type: 'application/json' }), (req, res) => {
  const ts = req.header('X-Timestamp');
  const sig = req.header('X-Signature');
  const expected = crypto.createHmac('sha256', process.env.WEBHOOK_SECRET)
    .update(\`\${ts}.\${req.body}\`).digest('hex');           // raw body, not re-serialised

  const ok = sig && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
  if (!ok) return res.status(401).end();
  if (Math.abs(Date.now() / 1000 - Number(ts)) > 300) return res.status(400).end(); // replay window

  queue.add('handle-webhook', JSON.parse(req.body));          // process async, de-dupe by event id
  res.status(200).end();
});` },
    real: 'Stripe (Stripe-Signature), GitHub (X-Hub-Signature-256), Slack (X-Slack-Signature + timestamp) and Shopify all sign webhooks with HMAC-SHA256.',
    quiz: { q: 'Which combination best protects a webhook endpoint?', options: ['A secret URL path only', 'HMAC signature + timestamp check + event-id de-duplication', 'Checking the User-Agent header', 'Allowing only POST'], answer: 1, why: 'The signature proves origin and integrity, the timestamp stops replay of old events, and event-id de-duplication makes processing safe.' },
  },
  {
    id: 'webhook-retries', n: 57, cat: 'architecture', icon: '📮', title: 'Webhook delivery & retries',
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
    code: { title: 'Fast ack + idempotent processing (Node.js)', lang: 'js', src: `app.post('/webhooks', async (req, res) => {
  const evt = JSON.parse(req.body);
  try {
    await db.none('INSERT INTO webhook_events (id, payload) VALUES ($1, $2)', [evt.id, evt]);
  } catch (e) {
    if (e.code === '23505') return res.status(200).end();   // duplicate id → already have it
    throw e;
  }
  queue.add('process-webhook', { id: evt.id });             // heavy work happens later
  res.status(200).end();                                     // ack within a second
});` },
    real: 'Stripe retries for up to 3 days with exponential backoff; GitHub, Shopify, Twilio and Slack each publish their own retry schedules and disable chronically failing endpoints.',
    quiz: { q: 'Why can a webhook be delivered twice even if your server processed it successfully?', options: ['The provider is buggy', 'The 200 response may be lost, so the sender retries', 'Webhooks always send twice', 'HTTP sends each request twice'], answer: 1, why: 'The sender can’t tell “processed but ack lost” from “never received”, so it retries — your handler must be idempotent.' },
  },
  {
    id: 'eventual-consistency', n: 58, cat: 'database', icon: '⏳', title: 'Eventual consistency & quorums',
    tagline: 'Replicas agree — eventually. You choose how stale a read may be.',
    problem: "You update your profile photo and refresh — the old one is still there. A second later it’s fine. Your product team calls it a bug; your database team calls it a feature that lets the app survive a data-centre failure and respond in 5 ms.",
    idea: [
      "In a replicated system, a write is applied on some replicas first and **propagated** to the others asynchronously. Until it arrives, different replicas return **different answers**. **Eventual consistency** promises only this: *if no new writes occur, all replicas will converge*. It buys availability and low latency (CAP, lesson 23).",
      "**Quorums** let you tune the trade-off. With **N** replicas, writing to **W** and reading from **R**: if **R + W > N**, every read set overlaps every write set, so a read always includes at least one replica with the latest acknowledged value. If **R + W ≤ N**, reads can be stale. (W=R=1 is fastest; W=N makes writes slow but reads cheap; R=N the reverse.)",
      "Practical patterns: **read-your-writes** (route a user to the replica they just wrote, or read from the primary for N seconds), **monotonic reads** (stick a session to one replica), **version vectors / last-write-wins / CRDTs** to resolve concurrent writes, **anti-entropy & read repair** to converge, and design UX that hides lag (optimistic UI, “saving…”). Use strong consistency for money and inventory; eventual for likes, feeds and counters.",
    ],
    steps: [
      { t: 'Write', d: 'Applied on W replicas, then acknowledged.' },
      { t: 'Propagate', d: 'Other replicas catch up after a delay.' },
      { t: 'Read', d: 'Ask R replicas, take the newest version.' },
      { t: 'Converge', d: 'Anti-entropy brings everyone level.' },
    ],
    tryIt: ['W=1, R=1: you’ll see stale reads (R+W ≤ N).', 'Raise R to 3: stale reads disappear (R+W > N).', 'Or raise W to 3 and drop R to 1: also consistent.', 'Increase the replication delay with W=1, R=1: stale percentage grows.'],
    terms: [{ t: 'Quorum', d: 'A majority-style overlap of read and write sets (R+W > N).' }, { t: 'Read repair', d: 'Fix stale replicas when a read notices a mismatch.' }, { t: 'CRDT', d: 'Data type that merges concurrent updates automatically.' }],
    use: ['Social feeds, likes, view counts, caches, DNS.', 'Multi-region apps that must stay writable.', 'Tune per-request in Cassandra/DynamoDB (ONE / QUORUM / ALL).'],
    watch: ['Never use eventual consistency for balances or stock without safeguards.', 'Users may see time go backwards without monotonic reads.', 'Concurrent writes need a conflict-resolution rule.'],
    code: { title: 'Per-request consistency (Cassandra / DynamoDB)', lang: 'js', src: `// Cassandra: choose consistency level per query
await client.execute('SELECT * FROM profiles WHERE id = ?', [id], { consistency: types.consistencies.localQuorum });

// DynamoDB: eventually consistent by default; opt in to strong reads
await ddb.get({ TableName: 'profiles', Key: { id }, ConsistentRead: true }).promise();` },
    real: 'Amazon Dynamo (the 2007 paper), Cassandra, DynamoDB, Riak, DNS, and CDN caches are eventually consistent; Spanner and CockroachDB pay latency to offer strong consistency globally.',
    quiz: { q: 'With N=3 replicas, which setting guarantees a read sees the latest acknowledged write?', options: ['R=1, W=1', 'R=2, W=2', 'R=1, W=2', 'R=0, W=3'], answer: 1, why: 'R + W = 4 > N = 3, so every read set overlaps every write set at least one replica.' },
  },
  {
    id: 'distributed-transactions', n: 59, cat: 'architecture', icon: '🤝', title: 'Distributed transactions: 2PC vs saga',
    tagline: 'Getting several independent databases to agree: all commit, or all don’t.',
    problem: "Placing an order touches the Orders, Payment and Inventory databases. Payment succeeds, then Inventory is out of stock. There’s no single `ROLLBACK` that reaches across three databases — you’ve charged the customer for goods you can’t ship.",
    idea: [
      "**Two-phase commit (2PC)** coordinates a true atomic commit. Phase 1 — **prepare**: the coordinator asks each participant “can you commit?”; each durably records its promise, **holds its locks** and votes YES/NO. Phase 2 — **commit/abort**: if everyone voted YES the coordinator tells all to commit, otherwise to abort. You get atomicity and strong isolation across databases (XA transactions, Spanner, distributed SQL).",
      "The cost: **locks held across network round trips**, higher latency, reduced availability, and the **blocking problem** — if the coordinator crashes after participants voted YES they are *in doubt* and can’t proceed until it recovers. It also needs every participant to support the protocol (many NoSQL stores and external APIs don’t).",
      "**Sagas** (lesson 32) trade atomicity for availability: each service commits its own local transaction, and if a later step fails earlier steps are undone by **compensating transactions** (refund, cancel). There are no cross-service locks, but others can briefly observe intermediate states (weaker isolation), and compensations must themselves be idempotent and retryable. Choose 2PC inside one trusted data platform needing strict atomicity; sagas across independent microservices; and often the best answer is to **avoid the distributed transaction** by redesigning boundaries so one service owns the data.",
    ],
    steps: [
      { t: 'Prepare / vote', d: '2PC: participants lock and promise; Saga: step 1 commits locally.' },
      { t: 'Decide', d: '2PC: commit only if all YES; Saga: continue or compensate.' },
      { t: 'Finish', d: 'Release locks (2PC) or finish/undo steps (saga).' },
      { t: 'Recover', d: '2PC needs the coordinator’s log; sagas resume from theirs.' },
    ],
    tryIt: ['2PC, no failure: prepare, all YES, commit.', '“Inventory fails”: 2PC aborts everyone; Saga runs refunds and cancels.', '2PC + “Coordinator crash”: participants are stuck in doubt, locks held.', 'Switch to Saga + crash: it resumes from the log with no locks.'],
    terms: [{ t: 'Coordinator', d: 'Drives the commit protocol.' }, { t: 'In doubt', d: 'Voted YES but doesn’t know the outcome yet.' }, { t: 'Compensating action', d: 'Business-level undo (refund, cancel).' }],
    use: ['2PC: strong atomicity inside one platform (XA, Spanner, Citus).', 'Sagas: microservice workflows — orders, bookings, onboarding.', 'Outbox pattern + events as a lighter alternative.'],
    watch: ['2PC availability is the product of every participant’s availability.', 'Compensations can fail too — design for retries.', 'Sagas expose intermediate states to readers.'],
    code: { title: 'Orchestrated saga with compensation (Node.js)', lang: 'js', src: `async function placeOrder(cmd) {
  const done = [];
  try {
    const order = await orders.create(cmd);    done.push(() => orders.cancel(order.id));
    const pay   = await payments.charge(cmd);  done.push(() => payments.refund(pay.id));
    await inventory.reserve(cmd);              // may throw OutOfStock
    return order;
  } catch (err) {
    for (const undo of done.reverse()) await retry(undo);   // compensate, newest first
    throw err;
  }
}` },
    real: 'XA/JTA and database 2PC are used in banking cores; Google Spanner uses 2PC over Paxos groups; Uber’s Cadence/Temporal and AWS Step Functions orchestrate sagas.',
    quiz: { q: 'What is the main danger of two-phase commit?', options: ['It’s eventually consistent', 'Participants can block, holding locks, if the coordinator crashes after they vote YES', 'It needs no logs', 'It can’t abort'], answer: 1, why: 'After voting YES a participant is “in doubt” and must wait for the coordinator’s decision while its locks stay held.' },
  },
];
