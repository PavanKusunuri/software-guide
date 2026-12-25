export const MORE9 = [
  {
    id: 'rest-apis', n: 99, cat: 'architecture', icon: '🔗', title: 'REST APIs',
    tagline: 'Nouns in the URL, verbs in the HTTP method, the outcome in the status code.',
    problem: "A mobile app, a website and a partner all need your orders. Without a shared convention every endpoint is a surprise — /getOrder, /order/delete?id=3, /doTheThing — and a flaky network turns \"create order\" into two orders. You need a boring, predictable contract that any client, cache or proxy can understand.",
    idea: [
      "**REST** models your system as **resources** (nouns) addressed by URLs — `/orders`, `/orders/42` — and uses the standard HTTP **verbs** as the only actions: `GET` read, `POST` create, `PUT` replace, `PATCH` change part, `DELETE` remove. The server answers with a **status code** (2xx worked, 3xx look elsewhere or use your cache, 4xx you made a mistake, 5xx we did) and a representation, usually JSON.",
      "**Stateless**: every request carries everything needed to serve it (token, ids, body); the server remembers nothing between calls. That is exactly why you can put ten identical servers behind a load balancer (lesson 2) and any of them can answer. Statelessness also makes REST **cacheable**: `GET` responses can carry `Cache-Control` and an `ETag`, and the client later asks \"has it changed?\" with `If-None-Match` — a `304 Not Modified` sends no body at all.",
      "**Safe and idempotent methods matter.** `GET` is *safe* (no side effects). `GET`, `PUT` and `DELETE` are *idempotent*: repeating them leaves the same end state, so a client can retry after a timeout. `POST` is not — a retry can create a duplicate — so protect it with an `Idempotency-Key` header (lesson 25). Version the API (`/v1/`), paginate lists (lesson 13) and return consistent error bodies.",
    ],
    steps: [
      { t: 'Name the resource', d: 'A noun and an id: /orders/42. Collections are plural.' },
      { t: 'Pick the verb', d: 'GET reads, POST creates, PUT/PATCH update, DELETE removes.' },
      { t: 'Server checks and acts', d: 'Authenticate, validate input, then read or change data.' },
      { t: 'Answer with a status code', d: '200/201/204 on success, 4xx for client mistakes, 5xx for server faults.' },
    ],
    tryIt: ['Choose GET, then switch “What goes wrong” through 401, 404 and 500 and compare who is at fault.', 'Choose GET + ETag: the response is a 304 with no body, so the cached copy is reused.', 'Choose POST and tick “Client retries after a timeout”: a duplicate order appears.', 'Repeat with PUT or DELETE: the end state is identical, so retrying is safe.'],
    terms: [{ t: 'Resource', d: 'A thing the API exposes, identified by a URL such as /orders/42.' }, { t: 'Idempotent', d: 'Doing it many times has the same effect as doing it once.' }, { t: 'ETag', d: 'A version fingerprint of a response, used for conditional requests and caching.' }],
    use: ['Public and partner APIs that many different clients consume.', 'CRUD-style back ends for web and mobile apps.', 'Anything that benefits from HTTP caching and standard tooling.'],
    watch: ['Verbs in URLs (/deleteOrder) instead of HTTP methods.', 'Returning 200 with an error message inside the body.', 'Retrying POST blindly and creating duplicates.'],
    code: { title: 'A tiny REST resource with correct status codes', lang: 'js', src: `app.get('/orders/:id', auth, async (req, res) => {
  const order = await db.orders.find(req.params.id);
  if (!order) return res.status(404).json({ error: 'not_found' });
  res.set('ETag', order.version).json(order);          // 200 + cache validator
});

app.post('/orders', auth, async (req, res) => {
  const err = validate(req.body);
  if (err) return res.status(422).json({ error: err }); // client mistake
  const order = await db.orders.create(req.body);
  res.status(201).location('/orders/' + order.id).json(order);
});

app.delete('/orders/:id', auth, async (req, res) => {
  await db.orders.remove(req.params.id);                // safe to repeat
  res.status(204).end();
});` },
    real: 'Stripe, GitHub, Twilio and most cloud provider APIs are RESTful over HTTP and JSON. Stripe documents idempotency keys for POST; GitHub uses ETags and conditional requests to save rate limit.',
    quiz: { q: 'A client times out after POST /orders and sends the same request again. What may happen?', options: ['A second order may be created, unless there is an idempotency key', 'Nothing, because the first request was cancelled by the timeout', 'Nothing, because identical POST requests are treated as one'], answer: 0, why: 'POST is not idempotent. Without an Idempotency-Key (or a natural unique constraint) the retry creates a second resource.', notes: ['', 'The client stopped waiting, but the server may have finished the work.', 'HTTP does not do that. POST is not idempotent.'] },
  },
  {
    id: 'distributed-locks', n: 100, cat: 'reliability', icon: '🔒', title: 'Distributed locking',
    tagline: 'A lock that survives crashes needs a lease, and a lease needs a fencing token.',
    problem: "Two instances of your service both wake up for the same nightly job, or two workers both update one account balance. In-process locks (lesson 90) only protect one machine. You need mutual exclusion across machines — but machines crash, networks stall and garbage collectors pause for seconds, so a naive \"lock = a key in Redis\" can silently let two workers in at once.",
    idea: [
      "A **distributed lock** lives in a shared service (Redis, ZooKeeper, etcd, a database row). To acquire, a worker does an atomic *set-if-absent*: `SET lock:job owner-id NX PX 10000`. Only one caller wins; the others wait or give up. On finish the owner releases it — only if it is still the owner, so it never deletes someone else's lock.",
      "Because a holder can crash while holding the lock, every lock needs a **lease (TTL)**: it expires automatically. But now a new danger appears. A worker can **pause** (GC, VM freeze, slow disk) for longer than the lease, the lock expires, a second worker acquires it, and when the first worker wakes up it *still believes it holds the lock* and writes. Two writers, corrupted data — and no timing assumption can fully prevent it.",
      "The fix is a **fencing token**: the lock service hands out a number that increases on every grant (33, 34, 35…). The worker sends the token with each write, and the *storage* rejects any token lower than the highest it has seen. The stale worker's write (token 33) is refused after 34 has written. Where possible, prefer to avoid locks altogether: a conditional write (compare-and-set, lesson 91) or a unique constraint gives the same safety with no lease to get wrong.",
    ],
    steps: [
      { t: 'Acquire atomically', d: 'SET key NX PX ttl — only one worker gets it, with a token.' },
      { t: 'Do the work within the lease', d: 'Keep it short; renew the lease if needed.' },
      { t: 'Write with the token', d: 'Storage checks the fencing token is the newest it has seen.' },
      { t: 'Release safely', d: 'Delete only if you still own it; otherwise let it expire.' },
    ],
    tryIt: ['Scenario “No lock”: both workers read 100 and one update is lost.', 'Scenario “Lock”: B is refused until A releases — the balance ends at 120.', 'Scenario “Worker pauses”: the lease expires and B takes over. With fencing OFF, the late write from A corrupts the data.', 'Switch fencing ON and replay: the storage rejects token 33 because it has already seen 34.'],
    terms: [{ t: 'Lease', d: 'A lock with an expiry, so a crashed holder cannot block everyone forever.' }, { t: 'Fencing token', d: 'A monotonically increasing number checked by the resource to reject stale holders.' }, { t: 'Mutual exclusion', d: 'At most one holder performs the critical section at a time.' }],
    use: ['Leader-only jobs: cron, schedulers, migrations.', 'Protecting a non-idempotent external action (sending a payout).', 'Coordinating exclusive access to a shared file or resource.'],
    watch: ['Assuming the lock is still held after a long pause.', 'Releasing with a plain DEL and removing another worker’s lock.', 'Using a lock where a conditional write or unique key would do.'],
    code: { title: 'Acquire with a lease; write with a fencing token', lang: 'js', src: `// acquire: atomic set-if-absent with expiry (10 s), returns a fencing token
const token = await lockService.acquire('job:nightly', { owner: me, ttlMs: 10_000 });
if (!token) return;                         // someone else holds it

try {
  const balance = await storage.read('acct:7');
  // the storage rejects the write if it has already seen a newer token
  await storage.write('acct:7', balance + 10, { fencingToken: token });
} finally {
  await lockService.releaseIfOwner('job:nightly', me);   // never delete blindly
}` },
    real: 'ZooKeeper and etcd expose sequential versions that work as fencing tokens; Redis-based locks (SET NX PX, Redlock) are popular but need fencing for strict safety, as Martin Kleppmann’s analysis popularised. Google’s Chubby lock service uses leases and sequencers.',
    quiz: { q: 'Worker A pauses past its lease, B acquires the lock, then A wakes and writes. What protects the data?', options: ['A fencing token checked by the storage', 'A longer lease, so A has more time', 'A checking the lock again just before it writes'], answer: 0, why: 'Timing assumptions cannot be trusted. The storage must reject the stale token, which only a fencing token allows.', notes: ['', 'A pause can always last longer than the lease.', 'A can pause again between that check and the write.'] },
  },
  {
    id: 'cdc', n: 101, cat: 'architecture', icon: '📡', title: 'Change Data Capture (CDC)',
    tagline: 'Read the database’s own log and turn every committed change into an event.',
    problem: "Your orders table changes, and the search index, the cache and the analytics warehouse must all follow. If the application writes to each of them it will eventually crash between the writes and they drift apart for good. Polling the table for changes is slow, misses deletes and hammers the database.",
    idea: [
      "**Change Data Capture** reads the database's **write-ahead log** (lesson 94) — the ordered record of every committed insert, update and delete the database already keeps for crash recovery. A **connector** (Debezium is the best known) tails that log and turns each row change into an event `{op, before, after}` published to a broker like Kafka. The application only writes to its own database.",
      "Because the log is the source of truth, CDC captures **every** committed change, **in commit order**, including deletes and changes made by other tools, with almost no extra load on the tables. The connector remembers its **log offset**; if it crashes it resumes from the saved position and replays, so changes are **at-least-once** — consumers must be idempotent (lesson 25) — but never lost.",
      "CDC is how you keep **derived data** in sync without dual writes: a search index, a cache invalidation stream (lesson 102), a data lake, another service's read model (CQRS, lesson 24). It pairs with the **transactional outbox** (lesson 49): write the event to an outbox table in the same transaction, and let CDC ship it. Trade-offs: replication lag, schema changes flowing downstream, and operating the connector.",
    ],
    steps: [
      { t: 'App commits to the database', d: 'Normal transaction, nothing extra in the app.' },
      { t: 'The change lands in the WAL', d: 'The log already records every committed row change.' },
      { t: 'Connector tails the log', d: 'It reads from its saved offset and emits change events.' },
      { t: 'Consumers update derived data', d: 'Search, cache and warehouse apply the events idempotently.' },
    ],
    tryIt: ['Mode “Dual write”: the app crashes between the two writes and the search index never learns about the order.', 'Switch to “CDC” and play: the index is updated from the log, with no app code.', 'Tick “Connector crashes mid-way”: it restarts from its saved offset and nothing is lost.', 'Notice the event can arrive twice after a replay — the sink must be idempotent.'],
    terms: [{ t: 'WAL / binlog', d: 'The database’s ordered log of committed changes.' }, { t: 'Log offset', d: 'The connector’s bookmark: where it has read up to.' }, { t: 'Derived data', d: 'Copies like search indexes and caches built from the source of truth.' }],
    use: ['Syncing a search index or cache from the primary database.', 'Streaming OLTP changes into a warehouse or data lake.', 'Microservices publishing events without dual writes (with an outbox).'],
    watch: ['Consumers that are not idempotent seeing replays.', 'Schema changes breaking downstream consumers.', 'Unbounded WAL retention when a connector is stopped.'],
    code: { title: 'What a CDC change event looks like', lang: 'json', src: `{
  "source": { "db": "shop", "table": "orders", "lsn": 1041 },
  "op": "u",                                  // c = create, u = update, d = delete
  "before": { "id": 7, "status": "PLACED" },
  "after":  { "id": 7, "status": "PAID"   },
  "ts_ms": 1734355200000
}
// A consumer applies it idempotently:  UPSERT search_index SET status='PAID' WHERE id=7` },
    real: 'Debezium streams MySQL binlog, Postgres logical replication and MongoDB oplog into Kafka. AWS DMS and DynamoDB Streams, Google Datastream and Postgres logical decoding provide the same idea as managed services.',
    quiz: { q: 'Why is reading the database log better than the app writing to both the database and a search index?', options: ['A crash cannot leave one of the two writes missing', 'Changes appear in the index before they are committed', 'Each change is delivered to the index exactly once'], answer: 0, why: 'The log is written atomically with the commit, so every committed change is captured in order; two separate writes can be interrupted between them.', notes: ['', 'Only committed changes are published, so the index is slightly behind.', 'Usually it is at least once, so the consumer must handle repeats.'] },
  },
  {
    id: 'cache-invalidation', n: 102, cat: 'scale', icon: '🧹', title: 'Cache invalidation',
    tagline: 'There are only two hard things: naming, off-by-one — and knowing when cached data is stale.',
    problem: "You cached the product price to save the database. Marketing changes the price, but customers keep seeing the old one — or worse, the new price shows for some users and the old for others, and nobody can reproduce it. A cache that is never wrong is just the database; a cache that is sometimes wrong needs a plan for *when* it stops being wrong.",
    idea: [
      "Four common strategies. **TTL (expiry)**: every entry dies after N seconds — simplest, but data can be stale until then. **Cache-aside + delete on write**: the app updates the database, then *deletes* the cached key so the next read repopulates it — fresh, and it is the most popular pattern. **Write-through**: writes go through the cache to the database so the cache is updated at once — consistent reads, slower writes. **Write-behind**: update the cache and flush to the database later — fastest, but risks losing data.",
      "**Delete, don't update.** Updating the cache in place from two concurrent writers can store the older value last. Deleting is idempotent and lets the next reader rebuild from the truth. Even so there is a classic **race**: a reader misses and reads the *old* value from the database, a writer updates the database and deletes the key, and *then* the slow reader stores its stale value. The cache now holds old data until something expires it.",
      "So always combine strategies: **delete on write for freshness, plus a TTL as a safety net** so any stray stale entry heals itself. For many caches or services, publish invalidations from the database log (CDC, lesson 101). Version keys (`product:7:v12`) avoid races entirely. Also protect the hot-key rebuild from a stampede (lesson 46).",
    ],
    steps: [
      { t: 'Read: check the cache', d: 'Hit returns instantly, miss loads from the database.' },
      { t: 'Populate on a miss', d: 'Store the loaded value with a TTL.' },
      { t: 'Write: change the database', d: 'The database is always the source of truth.' },
      { t: 'Invalidate', d: 'Delete (or update) the cached key so readers stop seeing old data.' },
    ],
    tryIt: ['Strategy “TTL only”: the reader keeps seeing the old price until the key expires.', '“Delete on write”: the next read repopulates a fresh price straight away.', '“Write-through”: the cache is updated in the same step as the database.', '“Race”: a slow reader re-caches the old price after the delete. Tick “TTL safety net” and watch it self-heal.'],
    terms: [{ t: 'TTL', d: 'Time to live: how long an entry may be served before it expires.' }, { t: 'Cache-aside', d: 'The app, not the cache, loads data on a miss and fills the cache.' }, { t: 'Write-through', d: 'Writes pass through the cache so it is always updated with the database.' }],
    use: ['Product, profile and config data that changes rarely but is read constantly.', 'Delete-on-write with a TTL for most web back ends.', 'Versioned keys or CDC for multi-service invalidation.'],
    watch: ['Updating the cache in place from concurrent writers.', 'No TTL at all, so one missed invalidation is stale forever.', 'Invalidating before the database commit.'],
    code: { title: 'Cache-aside with delete-on-write and a TTL safety net', lang: 'js', src: `async function getPrice(id) {
  const hit = await cache.get('price:' + id);
  if (hit != null) return hit;
  const row = await db.query('SELECT price FROM products WHERE id = ?', id);
  await cache.set('price:' + id, row.price, { ttl: 60 });   // TTL = safety net
  return row.price;
}

async function setPrice(id, price) {
  await db.query('UPDATE products SET price = ? WHERE id = ?', price, id);
  await cache.del('price:' + id);        // after the commit; next read repopulates
}` },
    real: 'Facebook’s memcache paper (Scaling Memcache at Facebook) uses delete-on-write with leases to avoid the stale-set race. Redis, Memcached and CDNs all rely on TTLs plus explicit purge APIs.',
    quiz: { q: 'A slow reader stores an old value in the cache just after a writer deleted the key. What is the best safety net?', options: ['A TTL, so the stale entry expires', 'Deleting the key before the database write instead', 'Writing the new value to the cache instead of deleting it'], answer: 0, why: 'Races cannot be eliminated entirely; a TTL bounds how long any stale entry can survive.', notes: ['', 'That makes it worse: a reader can load the old value again before the write.', 'The slow reader can still overwrite it with the old value.'] },
  },
  {
    id: 'backoff-jitter', n: 103, cat: 'reliability', icon: '🎲', title: 'Exponential backoff with jitter',
    tagline: 'Wait longer after each failure — and add randomness so clients don’t come back together.',
    problem: "A service blips for a few seconds and 300 clients all fail at once. Every client retries after exactly one second. The recovering service receives 300 requests in the same instant, fails again, and they all retry together again. Your retries have turned a short outage into a self-inflicted attack: a **thundering herd**.",
    idea: [
      "**Exponential backoff** spaces retries further apart each time: wait base × 2ⁿ (0.5 s, 1 s, 2 s, 4 s … up to a maximum). That reduces pressure on a struggling service as the outage drags on. But backoff alone has a flaw: clients that failed together still retry **at the same moments** — just fewer, bigger waves.",
      "**Jitter** adds randomness to the wait so retries spread out. With **full jitter** each client waits a random time between 0 and the exponential cap: `sleep = random(0, min(cap, base × 2ⁿ))`. The synchronised spikes flatten into a smoother stream the service can absorb: the peak load drops, far fewer calls are wasted on rejections, and clients finish much sooner than with plain exponential backoff. AWS's analysis of this exact problem found full jitter completes the same work with far fewer calls.",
      "Rules that make retries safe: retry only **transient** errors (timeouts, 429, 503), not 4xx mistakes; cap attempts and total time; honour `Retry-After`; make the operation **idempotent** (lesson 25); and combine with a **circuit breaker** (lesson 17) and a retry budget so retries never multiply load across layers.",
    ],
    steps: [
      { t: 'Request fails (transient)', d: 'Timeout, 503 or 429 — worth retrying.' },
      { t: 'Compute the cap', d: 'min(maxDelay, base × 2^attempt).' },
      { t: 'Add jitter', d: 'Sleep a random time between 0 and that cap.' },
      { t: 'Retry, up to a limit', d: 'Stop after N attempts or a total deadline and surface the error.' },
    ],
    tryIt: ['Press Play with “Fixed 1 s”: the whole herd returns together, with a peak many times capacity and most requests rejected.', 'Switch to “Exponential”: the herd now retreats in synchronised waves; capacity sits idle in between and many clients are still waiting after 40 s.', 'Switch to “Exp. + jitter”: the same clients spread out, the peak load drops, far fewer calls are wasted and everyone gets through.', 'Raise the client count or lower the capacity and compare “peak load” and “total calls” across the three strategies.'],
    terms: [{ t: 'Thundering herd', d: 'Many clients acting at the same instant and overwhelming a service.' }, { t: 'Jitter', d: 'Deliberate randomness added to delays to break synchronisation.' }, { t: 'Retry budget', d: 'A cap on the fraction of traffic that may be retries.' }],
    use: ['Any client of a remote service: SDKs, HTTP clients, queue consumers.', 'Reconnect logic for WebSockets and database pools.', 'Cron fleets that all start on the hour.'],
    watch: ['Retrying non-idempotent calls without a key.', 'Retries at every layer multiplying load (3 × 3 × 3 = 27).', 'No maximum delay or attempt limit.'],
    code: { title: 'Full-jitter exponential backoff', lang: 'js', src: `async function withRetry(fn, { retries = 5, base = 200, cap = 10_000 } = {}) {
  for (let attempt = 0; ; attempt += 1) {
    try { return await fn(); }
    catch (err) {
      if (attempt >= retries || !isTransient(err)) throw err;
      const ceiling = Math.min(cap, base * 2 ** attempt);   // exponential
      const wait = Math.random() * ceiling;                  // full jitter
      await new Promise((r) => setTimeout(r, wait));
    }
  }
}` },
    real: 'AWS SDKs, gRPC, Google Cloud client libraries and Kafka clients implement exponential backoff with jitter by default. The AWS Architecture Blog post “Exponential Backoff and Jitter” popularised the full-jitter variant.',
    quiz: { q: 'Why add jitter to exponential backoff?', options: ['To stop clients that failed together from retrying together', 'To make sure each client waits longer than the last time', 'To let the most important requests retry first'], answer: 0, why: 'Without randomness, clients that failed together keep retrying at the same instants. Jitter spreads their retries out.', notes: ['', 'The exponential part does that. Jitter makes the wait random.', 'Jitter is random. It knows nothing about priority.'] },
  },
];
