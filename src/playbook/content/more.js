export const MORE = [
  {
    id: 'dns', n: 21, cat: 'scale', icon: '🧭', title: 'DNS & GeoDNS',
    tagline: 'The phone book of the internet — and your first traffic router.',
    problem: "Users type `shop.example.com`, but computers need an IP address. Every request starts with that lookup — and if it returns a far-away or dead server, nothing else you built matters.",
    idea: [
      "**DNS** translates names into IP addresses through a chain: your device and browser cache → a **recursive resolver** (your ISP or 8.8.8.8) → the **root** servers → the **TLD** servers (`.com`) → your domain's **authoritative** name server, which holds the real answer. Each answer carries a **TTL** telling resolvers how long they may reuse it, so most lookups never go all the way up the chain.",
      "Because DNS decides *where users go*, it doubles as a traffic router. **GeoDNS** (or latency-based routing) answers differently by user location: Tokyo gets the Asian region's IP, London the European one. Add **health checks** and DNS stops returning IPs of dead regions. Other record types matter too: `A/AAAA` (IPs), `CNAME` (alias), `MX` (mail), `TXT` (verification).",
      "The big trade-off is **TTL**. A long TTL means fewer lookups and resilience if your DNS provider blips, but changes (and failovers) take that long to propagate; a short TTL gives fast failover at the cost of more queries. Lower the TTL *before* a planned migration, not during an outage.",
    ],
    steps: [
      { t: 'Check caches', d: 'Browser, OS and resolver caches answer instantly if the TTL has not expired.' },
      { t: 'Walk the hierarchy', d: 'Resolver asks root → TLD → authoritative server for the record.' },
      { t: 'Authoritative decides', d: 'It may return one fixed IP, or choose by geography, latency, weight or health.' },
      { t: 'Cache and connect', d: 'The answer is cached for its TTL and the client connects to the returned IP.' },
    ],
    tryIt: ['Tokyo + “One fixed IP”: note the connection latency.', 'Switch to GeoDNS and resolve again (flush the cache first).', 'Take Asia down: plain GeoDNS still sends Tokyo there. Add health checks.', 'Resolve, then break the region: the cached answer keeps failing until the TTL expires.'],
    terms: [
      { t: 'TTL', d: 'Time-to-live: how long an answer may be cached.' },
      { t: 'Recursive resolver', d: 'The server that does the lookup legwork on behalf of your device.' },
      { t: 'Anycast', d: 'One IP announced from many locations; the network routes you to the nearest.' },
    ],
    use: ['Global apps: route users to the nearest region.', 'Failover between regions or providers.', 'Blue-green or weighted traffic shifts.'],
    watch: ['Failover is only as fast as your TTL (and some resolvers ignore low TTLs).', 'DNS itself is a SPOF — use a provider with multiple name servers, or two providers.', 'Propagation delays: changes are not instant everywhere.', 'GeoDNS locates your resolver, not you (unless the resolver passes on part of your address, called EDNS Client Subnet), so a distant resolver can send you to the wrong region.'],
    code: { title: 'Route 53 latency record with a health check (Terraform)', lang: 'hcl', src: `resource "aws_route53_record" "api_eu" {
  zone_id         = aws_route53_zone.main.zone_id
  name            = "api.example.com"
  type            = "A"
  ttl             = 30                       # short TTL = faster failover
  records         = [aws_instance.eu.public_ip]
  set_identifier  = "eu-west"
  health_check_id = aws_route53_health_check.eu.id   # skip this record if unhealthy

  latency_routing_policy { region = "eu-west-1" }
}` },
    real: 'Cloudflare, AWS Route 53, NS1 and Google Cloud DNS all offer geo/latency/weighted routing. The 2021 Facebook outage and the 2016 Dyn attack both showed how dependent everything is on DNS.',
    quiz: { q: 'You plan to migrate to a new IP next week. What should you do with the DNS TTL beforehand?', options: ['Lower it a day or two before the change', 'Raise it so resolvers keep a stable answer', 'Lower it at the moment you change the IP'], answer: 0, why: 'Resolvers keep old answers for the old TTL. Lowering it ahead of time means the cut-over (and any rollback) takes minutes, not hours.', notes: ['', 'They would keep the old address for longer, which delays the move.', 'Too late. Resolvers already hold the old answer with the old, long TTL.'] },
  },
  {
    id: 'api-gateway', n: 22, cat: 'scale', icon: '🚪', title: 'API gateway',
    tagline: 'One front door that handles the boring-but-critical stuff once.',
    problem: "You now have ten microservices. Each needs authentication, rate limiting, TLS, logging and CORS — implemented ten times, ten slightly different ways, and clients must know ten addresses.",
    idea: [
      "An **API gateway** is a single entry point in front of your services. Clients call one address; the gateway handles **cross-cutting concerns** once — TLS termination, authentication (validate the JWT/API key), authorisation hints, **rate limiting** (lesson 07), response **caching**, request/response transformation, logging, metrics — then **routes** the request to the right service by path or header.",
      "Beyond that it can **aggregate** calls (one mobile request fans out to three services and merges the result — a Backend-for-Frontend), **version** APIs, run canary routing and shield internal services from the internet. Examples: Kong, NGINX, Envoy, AWS API Gateway, Apigee.",
      "Keep it **thin**. Business logic in the gateway turns it into a bottleneck and a shared point of change. And it's on every request's path, so it must be redundant and fast. Don't confuse it with a **service mesh** (which handles service-to-service traffic inside the cluster).",
    ],
    steps: [
      { t: 'Terminate TLS', d: 'Decrypt once at the edge; internal hops can use mTLS or plain HTTP.' },
      { t: 'Authenticate', d: 'Reject missing/invalid tokens with 401 before any service does work.' },
      { t: 'Limit & cache', d: 'Throttle abusive clients; answer repeat GETs from the gateway cache.' },
      { t: 'Route', d: 'Match path/host/header to an upstream service, load-balance, retry safely.' },
    ],
    tryIt: ['Send “GET /orders (no token)” — stopped at Auth.', 'Untick Authentication and resend it: the backend gets hit.', 'Click “GET /users/1” repeatedly: the cache then rate limit.', 'Watch “Backend calls” stay low thanks to the gateway.'],
    terms: [
      { t: 'BFF', d: 'Backend-for-Frontend: a gateway tailored to one client type (mobile, web).' },
      { t: 'Edge', d: 'The boundary between the public internet and your system.' },
      { t: 'Service mesh', d: 'Sidecar proxies handling east-west (service-to-service) traffic.' },
    ],
    use: ['Microservices exposed to external clients.', 'Public/partner APIs needing keys, quotas and analytics.', 'Centralising security and observability.'],
    watch: ['A fat gateway full of business logic becomes a bottleneck.', 'It is a SPOF unless clustered.', 'Extra hop adds a little latency — keep plugins lean.'],
    code: { title: 'Kong declarative config (gateway as code)', lang: 'yaml', src: `_format_version: "3.0"
services:
  - name: orders
    url: http://orders.internal:8080
    routes:
      - name: orders-route
        paths: [/orders]
    plugins:
      - name: jwt                    # authenticate at the edge
      - name: rate-limiting          # 100 requests/minute per consumer
        config: { minute: 100, policy: redis, redis: { host: redis.internal } }
      - name: proxy-cache
        config: { strategy: memory, response_code: [200], request_method: [GET], cache_ttl: 30 }` },
    real: 'Netflix’s Zuul, Amazon API Gateway, Kong and Envoy-based gateways are widely used; many companies run a BFF per client platform.',
    quiz: { q: 'Which belongs in an API gateway?', options: ['Validating auth tokens and rate limiting', 'Calculating order totals and discounts', 'Storing the product catalogue'], answer: 0, why: 'Cross-cutting, request-level concerns fit the gateway. Business rules belong in services.', notes: ['', 'That is business logic. It belongs in the order service, which owns the rules.', 'Data belongs to a service. A gateway should hold as little state as possible.'] },
  },
  {
    id: 'cap-theorem', n: 23, cat: 'database', icon: '🔺', title: 'CAP theorem',
    tagline: 'When the network breaks, pick: always right, or always answering.',
    problem: "Your data lives on several machines. Someone trips over a cable and two of them can't talk. A user writes to one side and another user reads from the other. What should happen?",
    idea: [
      "The **CAP theorem** says a distributed data store can't simultaneously guarantee all three of: **Consistency** (every read sees the latest write), **Availability** (every request gets a non-error response) and **Partition tolerance** (it keeps working when the network splits nodes apart). Partitions *will* happen on real networks, so the practical choice is **C or A during a partition**.",
      "**CP** systems refuse requests they can't guarantee are correct (e.g. a minority partition stops accepting writes) — banking ledgers, leader-elected stores like etcd, ZooKeeper, HBase. **AP** systems keep answering on both sides and reconcile later, accepting stale or conflicting data — shopping carts, social feeds, Cassandra and other Dynamo-style stores. When the partition heals you need a **conflict resolution** rule: last-write-wins (loses data), vector clocks (which detect the conflict so your application can merge it), or CRDTs (merge safely).",
      "Remember: CAP only describes behaviour **during partitions**. Day to day there's the related **PACELC** trade-off — even without a partition you trade **latency vs consistency**. And it's per-operation, not per-database: you can read a feed with eventual consistency but charge a card with strong consistency.",
    ],
    steps: [
      { t: 'Network splits', d: 'Nodes can’t exchange updates — a partition.' },
      { t: 'CP: protect correctness', d: 'The side without a quorum rejects reads/writes.' },
      { t: 'AP: protect uptime', d: 'Both sides keep serving; data diverges.' },
      { t: 'Heal & reconcile', d: 'AP systems merge diverged data using a conflict rule.' },
    ],
    tryIt: ['CP: cut the network, write on A, then read/write on B.', 'AP: cut the network, write on both sides, then heal — see what is lost.', 'Read A and B during the partition in AP mode: different answers.', 'Compare which mode you would pick for a bank balance vs a “likes” counter.'],
    terms: [
      { t: 'Eventual consistency', d: 'If no new writes occur, all replicas converge… eventually.' },
      { t: 'Quorum', d: 'A majority of nodes (N/2+1) that must agree.' },
      { t: 'CRDT', d: 'Data types designed to merge concurrent updates without conflicts.' },
    ],
    use: ['CP: money, inventory counts, leader election, anything where wrong is worse than down.', 'AP: carts, feeds, presence, telemetry — where stale is OK but down is not.'],
    watch: ['“CA” is not a real option for distributed systems — partitions happen.', 'Last-write-wins silently drops data.', 'Choose per feature; don’t label your entire platform “CP” or “AP”.'],
    code: { title: 'Tunable consistency in Cassandra', lang: 'sql', src: `-- cqlsh commands. Strong-ish: a majority of replicas must answer (CP-leaning).
-- Reads see the latest write only if writes use QUORUM too.
CONSISTENCY QUORUM;
SELECT balance FROM accounts WHERE id = 42;

-- Fast and available: any one replica may answer, may be stale (AP-leaning)
CONSISTENCY ONE;
SELECT likes FROM posts WHERE id = 7;

-- Rule of thumb: R + W > N  ->  reads see the latest write` },
    real: 'Amazon’s Dynamo paper embraced AP for carts (“always accept the add-to-cart”); Google Spanner went the other way, using atomic clocks to offer strong consistency across regions.',
    quiz: { q: 'During a network partition, a system keeps accepting writes on both sides, and later merges them. Which did it choose?', options: ['Availability over consistency (AP)', 'Consistency over availability (CP)', 'Consistency and availability (CA)'], answer: 0, why: 'It stayed available on both sides; the price is temporarily inconsistent data and a reconciliation step.', notes: ['', 'A CP system would refuse writes on one side to avoid conflicts.', 'That is not possible during a partition. You must give up one of them.'] },
  },
  {
    id: 'cqrs', n: 24, cat: 'database', icon: '✂️', title: 'CQRS',
    tagline: 'Use one model to change data and another to read it.',
    problem: "Your orders table is perfectly normalised for writes — but the dashboard needs a 6-table join with aggregates, and it's slow and growing. Tuning it for reads hurts writes, and vice versa.",
    idea: [
      "**CQRS (Command Query Responsibility Segregation)** separates the two jobs. The **command side** validates and stores changes in a model optimised for correctness (often normalised, transactional). The **query side** keeps one or more **read models** — denormalised views shaped exactly like your screens — so reads are a trivial lookup.",
      "The read model is kept up to date by a **projection**: the command side publishes events (“OrderPlaced”) and a consumer updates the view (a table, Elasticsearch index, Redis hash). You can scale, store and even choose different databases for each side independently, and rebuild a read model from the write database, or by replaying events if you keep them all.",
      "The cost is **eventual consistency** (the view lags the write by milliseconds to seconds) and more moving parts. Don't adopt CQRS for simple CRUD apps. Use it where read and write shapes/loads differ sharply — dashboards, search, feeds. Often paired with **event sourcing**, but you don't need both.",
    ],
    steps: [
      { t: 'Command arrives', d: 'Validated and written to the write model in one transaction.' },
      { t: 'Event published', d: 'The change is emitted (outbox/CDC, message broker).' },
      { t: 'Projection updates the read model', d: 'A consumer builds the denormalised view.' },
      { t: 'Queries hit the read model', d: 'Fast, simple, independently scalable.' },
    ],
    tryIt: ['CQRS off: place orders and load the dashboard — cost grows.', 'Turn CQRS on, place an order and instantly load the dashboard (stale).', 'Raise the projection lag to see how stale it gets.', 'Reload after a moment: the view catches up.'],
    terms: [
      { t: 'Projection', d: 'Code that turns events into a read-optimised view.' },
      { t: 'Event sourcing', d: 'Storing changes as an append-only log of events instead of current state.' },
      { t: 'Outbox pattern', d: 'Write the event in the same transaction as the data, then publish it reliably.' },
    ],
    use: ['Heavy, differently-shaped reads (dashboards, search, feeds).', 'Very different scale for reads vs writes.', 'Complex domains with auditing needs.'],
    watch: ['Users may not see their own change immediately — design the UI for it.', 'More infrastructure to run and monitor.', 'Overkill for simple CRUD.'],
    code: { title: 'A projection updating a read model', lang: 'js', src: `// consumer of "OrderPlaced" events
bus.subscribe('OrderPlaced', async (e) => {
  await readDb.query(
    \`INSERT INTO customer_dashboard (customer_id, orders, total_spent)
     VALUES ($1, 1, $2)
     ON CONFLICT (customer_id)
     DO UPDATE SET orders = customer_dashboard.orders + 1,
                   total_spent = customer_dashboard.total_spent + $2\`,
    [e.customerId, e.total]);   // idempotency: dedupe by e.id in real code
});

// query side: one trivial lookup, no joins
const { rows: [row] } = await readDb.query('SELECT * FROM customer_dashboard WHERE customer_id=$1', [id]);` },
    real: 'Popularised by Greg Young and Martin Fowler; widely used with Kafka + Elasticsearch/Redis for search and dashboards.',
    quiz: { q: 'What is the main trade-off of CQRS?', options: ['Reads are eventually consistent, and there is more to run', 'Reads get slower because two models must be joined', 'Writes are lost when the read model is down'], answer: 0, why: 'Reads are fast and scalable, but they trail the write side and you must run/monitor the projection pipeline.', notes: ['', 'Reads get faster. The read model is already shaped for the query.', 'Writes go to the write model. The read model catches up later.'] },
  },
  {
    id: 'idempotency', n: 25, cat: 'reliability', icon: '🔑', title: 'Idempotency keys',
    tagline: 'Make “try again” safe.',
    problem: "A customer taps Pay. The request reaches your server and charges the card, but the response is lost. The app times out and retries. Now the customer has paid twice.",
    idea: [
      "An operation is **idempotent** if doing it once or many times has the same effect. `GET`, `PUT` and `DELETE` are idempotent by design; `POST /charge` is not. Since networks drop responses and clients (and queues) retry, you must make dangerous operations safe to repeat.",
      "The standard solution is an **idempotency key**: the client generates a unique ID (a UUID) per *logical* operation and sends it in a header. The server stores `key → result`. If a request arrives with a key it has seen, it **returns the saved response without redoing the work**. Reuse the same key on retries; use a new one for a new purchase.",
      "Implementation details matter: save the key **atomically** with the side effect (unique constraint, or insert-then-process), handle **concurrent duplicates** (second request waits or gets 409), expire keys after a reasonable window (24 h), and reject a key reused with a different payload. The same idea protects queue consumers (lesson 08) and webhooks.",
    ],
    steps: [
      { t: 'Client creates a key', d: 'One UUID per logical action, kept across retries.' },
      { t: 'Server checks the key', d: 'Not seen → process and store (key, result). Seen → return stored result.' },
      { t: 'Response is lost', d: 'The client retries with the same key.' },
      { t: 'Server replays', d: 'No second charge — the customer gets the original response.' },
    ],
    tryIt: ['Keys off + “network drops the response”: Pay $50 → charged twice.', 'Turn keys on, “New purchase”, and pay again — once.', 'Turn the lossy network off: normal single charge.', 'Think: when should a *new* key be generated?'],
    terms: [
      { t: 'Idempotent', d: 'Repeating it has no extra effect.' },
      { t: 'At-least-once delivery', d: 'Messages may arrive more than once, so consumers must tolerate duplicates.' },
      { t: 'Deduplication', d: 'Detecting and ignoring repeats.' },
    ],
    use: ['Payments, order creation, emails/SMS, any POST with side effects.', 'Webhook and queue consumers.', 'Any API that clients retry.'],
    watch: ['Store the key atomically with the work or a crash can still double-process.', 'Same key + different body should be an error.', 'Don’t make keys predictable or shared between users.'],
    code: { title: 'Idempotent charge endpoint', lang: 'js', src: `app.post('/charge', async (req, res) => {
  const key = req.get('Idempotency-Key');
  if (!key) return res.status(400).json({ error: 'Idempotency-Key required' });

  // unique constraint makes "claim the key" atomic
  const claimed = await db.query(
    'INSERT INTO idempotency (key, status) VALUES ($1, \\'processing\\') ON CONFLICT DO NOTHING RETURNING key', [key]);

  if (!claimed.rowCount) {
    const saved = await db.query('SELECT response FROM idempotency WHERE key=$1', [key]);
    return saved.rows[0].response ? res.json(saved.rows[0].response) : res.status(409).end();
  }
  // Pass the key on to the provider, so a retry after a crash cannot charge twice.
  // A key left 'processing' by a crash must be expired or checked with the provider.
  const result = await chargeCard(req.body, { idempotencyKey: key });
  await db.query('UPDATE idempotency SET response=$2, status=\\'done\\' WHERE key=$1', [key, result]);
  res.json(result);
});` },
    real: 'Stripe popularised the `Idempotency-Key` header; AWS, Square and PayPal offer equivalents. Message brokers’ at-least-once delivery makes it essential in event-driven systems too.',
    quiz: { q: 'A client retries a failed payment request. What should the retry send?', options: ['The same key as the first attempt', 'A new key, because it is a new request', 'No key, because the first attempt failed'], answer: 0, why: 'The same key tells the server “this is the same operation”, so it can return the original result instead of charging again.', notes: ['', 'The server would treat it as a second payment and could charge twice.', 'You do not know that. The payment may have worked and only the reply was lost.'] },
  },
  {
    id: 'bulkheads', n: 26, cat: 'reliability', icon: '🚢', title: 'Bulkheads',
    tagline: 'Wall off failures so one leak does not sink the ship.',
    problem: "The reviews service gets slow. Every request that calls it holds a thread for ten seconds. Soon all your threads are stuck on reviews — and checkout, which doesn't even use reviews, can't get a thread either.",
    idea: [
      "Ships have watertight compartments (**bulkheads**): a hull breach floods one section, not the whole vessel. In software, a bulkhead **partitions resources** — thread pools, connection pools, queues, CPU/memory — so that a problem in one consumer or dependency can only exhaust *its* share.",
      "Common forms: a **separate thread/connection pool per dependency** (with a cap), **semaphore limits** on concurrent calls, **separate deployments or queues** for critical vs. non-critical traffic, per-tenant quotas so one noisy customer can't starve others, and isolating batch jobs from the interactive path. Kubernetes resource limits and separate node pools are bulkheads too.",
      "Bulkheads complement the other tools: **timeouts** bound how long a call can hold a resource, **circuit breakers** stop calling a broken dependency, and bulkheads bound the **blast radius** when those aren't enough. The cost is some under-utilisation — reserved capacity sits idle when its owner is quiet — a price worth paying for the critical path.",
    ],
    steps: [
      { t: 'Identify failure domains', d: 'Which dependencies, tenants or workloads can misbehave independently?' },
      { t: 'Give each its own limit', d: 'Separate pools/queues/quotas sized from real traffic.' },
      { t: 'Fail fast when full', d: 'Reject quickly instead of queueing forever.' },
      { t: 'Monitor saturation per pool', d: 'A full pool is an early warning and a degradation signal.' },
    ],
    tryIt: ['Shared pool, reviews at 4 s: checkout starts failing.', 'Tick Bulkheads: checkout recovers; only reviews suffers.', 'Lower reviews duration to 0.5 s — shared is fine again.', 'Raise traffic until even the bulkhead pools saturate.'],
    terms: [
      { t: 'Blast radius', d: 'How much of the system a single failure can affect.' },
      { t: 'Noisy neighbour', d: 'A tenant/workload consuming shared resources and hurting others.' },
      { t: 'Load shedding', d: 'Rejecting work to protect the rest (lesson 20).' },
    ],
    use: ['Services calling several downstreams of differing reliability.', 'Multi-tenant systems.', 'Separating revenue-critical paths from reporting/batch work.'],
    watch: ['Pool sizes need tuning; too small wastes capacity, too big defeats the isolation.', 'More pools = more config to maintain.', 'Isolation must extend to the shared parts too (the same DB can still be a single choke point).'],
    code: { title: 'Per-dependency limits (resilience4j style, Java)', lang: 'java', src: `// A separate bounded pool for each dependency
BulkheadConfig reviews  = BulkheadConfig.custom().maxConcurrentCalls(6).maxWaitDuration(Duration.ZERO).build();
BulkheadConfig checkout = BulkheadConfig.custom().maxConcurrentCalls(20).build();

Bulkhead reviewsBulkhead = Bulkhead.of("reviews", reviews);

// If 6 review calls are already in flight, the 7th fails FAST (BulkheadFullException)
Supplier<Reviews> guarded = Bulkhead.decorateSupplier(reviewsBulkhead, () -> reviewsClient.fetch(id));
Reviews result = Try.ofSupplier(guarded).recover(e -> Reviews.EMPTY).get();   // degrade gracefully` },
    real: 'Netflix’s Hystrix popularised per-dependency thread pools; Kubernetes namespaces, quotas and priority classes apply the same idea at infrastructure level.',
    quiz: { q: 'One slow dependency exhausts your shared thread pool and unrelated features fail. Which pattern limits this blast radius?', options: ['Separate pools for each dependency', 'One larger shared pool', 'More retries for the slow calls'], answer: 0, why: 'Giving each dependency a capped pool confines the damage to that dependency’s own share.', notes: ['', 'It delays the problem. The slow dependency will fill the larger pool as well.', 'Retries hold even more threads, so the pool runs out sooner.'] },
  },
  {
    id: 'deployments', n: 27, cat: 'reliability', icon: '🐤', title: 'Blue-green & canary deploys',
    tagline: 'Ship new code without betting the whole business on it.',
    problem: "You deploy a release to every server at once. It has a subtle bug. By the time anyone notices, every user has hit it — and rolling back means another slow deployment.",
    idea: [
      "**Blue-green**: run two full environments. *Blue* serves production; deploy the new version to idle *Green*, test it, then **flip the router** to Green in one step. Rollback is just flipping back — near-instant. The cost: double the infrastructure during the switch, and the database must work with both versions (backward-compatible migrations).",
      "**Canary**: send a small slice of real traffic (1–5%) to the new version, watch error rate and latency against the old one, and **ramp up** (5 → 25 → 50 → 100%) only while it looks healthy. A bug harms a few users, and automation can roll back by itself. **Rolling** updates replace instances gradually; **feature flags** decouple deploying code from releasing a feature.",
      "Whatever you choose, make rollback boring: automate it, keep the previous version warm, make schema changes in **expand → migrate → contract** steps, and gate each stage on real metrics (lesson 18).",
    ],
    steps: [
      { t: 'Deploy beside the old version', d: 'New instances start without taking traffic.' },
      { t: 'Shift a little traffic', d: 'Blue-green flips all at once; canary starts at a small percentage.' },
      { t: 'Compare metrics', d: 'Errors, latency, saturation of new vs old.' },
      { t: 'Promote or roll back', d: 'Healthy → continue; unhealthy → revert automatically.' },
    ],
    tryIt: ['Big-bang with the bug: press Deploy, then Roll back — count the damage.', 'Blue-green: same bug, instant rollback.', 'Canary with the bug: it aborts itself at 5%.', 'Untick the bug and watch a canary promote to 100%.'],
    terms: [
      { t: 'Canary', d: 'Early small-scale exposure to detect problems (from the miner’s canary).' },
      { t: 'Feature flag', d: 'A runtime switch to enable/disable code paths without deploying.' },
      { t: 'Expand/contract', d: 'Add new schema first, migrate, then remove the old — so both versions work.' },
    ],
    use: ['Blue-green: fast, simple cut-overs; major releases.', 'Canary: high-traffic services where small bugs get expensive.', 'Flags: gradual feature rollouts and kill switches.'],
    watch: ['Incompatible database migrations break both strategies.', 'A canary needs enough traffic and good metrics to be meaningful.', 'Long-lived dual environments drift — automate their creation.'],
    code: { title: 'Argo Rollouts canary strategy', lang: 'yaml', src: `apiVersion: argoproj.io/v1alpha1
kind: Rollout
spec:
  strategy:
    canary:
      steps:
        - setWeight: 5
        - pause: { duration: 5m }          # watch metrics
        - analysis:
            templates: [{ templateName: error-rate-under-3pct }]   # auto-abort if it fails
        - setWeight: 25
        - pause: { duration: 10m }
        - setWeight: 50
        - setWeight: 100` },
    real: 'Netflix’s Spinnaker, Google’s Borg rollouts and Flagger/Argo Rollouts on Kubernetes automate canary analysis; blue-green is a standard AWS CodeDeploy and Elastic Beanstalk strategy.',
    quiz: { q: 'Which strategy exposes a new version to only a small share of users first and can abort automatically?', options: ['Canary release', 'Blue-green deployment', 'Rolling update'], answer: 0, why: 'A canary limits the blast radius and uses live metrics as the gate for each ramp-up step.', notes: ['', 'It switches all users at once. The strength is a fast switch back.', 'It replaces servers step by step, but the goal is no downtime, not judging a small group by metrics.'] },
  },
  {
    id: 'tracing', n: 28, cat: 'reliability', icon: '🧵', title: 'Distributed tracing',
    tagline: 'Follow one request across every service it touches.',
    problem: "A checkout takes 3 seconds. It crosses five services, each of which says “my part was fast”. Logs are scattered across machines and nobody can say where the time went.",
    idea: [
      "A **trace** is the end-to-end story of one request. It's made of **spans** — one per unit of work (an HTTP handler, a DB query, an outgoing call) — each with a start time, duration, parent and attributes. All spans share a **trace ID**, passed between services in a header (the W3C `traceparent` standard), so a backend can reassemble them into a **waterfall**.",
      "The waterfall instantly answers questions metrics and logs can't: which service is slowest, whether calls are sequential when they could be parallel, whether a loop is issuing **N+1** queries, and where retries hide. Combined with metrics (what's wrong) and logs (the details), traces (where) complete **observability** (lesson 18).",
      "Practicalities: use **OpenTelemetry** to instrument once and export anywhere; propagate context through every hop including queues; **sample** (e.g. keep 1–10% plus all errors and slow traces) because tracing every request is expensive; add useful attributes (user tier, region) but never secrets or PII.",
    ],
    steps: [
      { t: 'Start a trace', d: 'The first service generates a trace ID and root span.' },
      { t: 'Propagate context', d: 'Each outgoing call carries `traceparent`; the callee creates child spans.' },
      { t: 'Export spans', d: 'Collectors batch and ship them to Jaeger, Tempo, Zipkin, Datadog…' },
      { t: 'Analyse', d: 'View the waterfall, find the critical path, compare slow vs fast traces.' },
    ],
    tryIt: ['“Slow DB query”: one orange bar dominates.', '“N+1 queries”: a comb of tiny repeated spans.', '“Payment retry”: a red failed attempt then success.', 'Click spans for details; send another request for variation.'],
    terms: [
      { t: 'Span', d: 'A timed operation inside a trace.' },
      { t: 'Context propagation', d: 'Passing trace IDs along with each call.' },
      { t: 'Sampling', d: 'Recording only a subset of traces to control cost.' },
    ],
    use: ['Microservices where requests cross many hops.', 'Chasing tail-latency and N+1 problems.', 'Understanding dependencies you didn’t build.'],
    watch: ['Missing propagation at one hop breaks the trace in two.', 'Unsampled tracing of 100% traffic can be costly.', 'Don’t put personal data in span attributes.'],
    code: { title: 'OpenTelemetry in Node.js', lang: 'js', src: `// tracing.js: this must load before the libraries it instruments
import { NodeSDK } from '@opentelemetry/sdk-node';
import { trace } from '@opentelemetry/api';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';

new NodeSDK({
  traceExporter: new OTLPTraceExporter({ url: 'http://otel-collector:4318/v1/traces' }),
  instrumentations: [getNodeAutoInstrumentations()],   // HTTP, Express, pg, redis…
}).start();

// custom span around business logic; spans created inside nest under it
const tracer = trace.getTracer('checkout');
await tracer.startActiveSpan('reserve-stock', { attributes: { sku } }, async (span) => {
  try { await reserve(sku); } finally { span.end(); }
});` },
    real: 'Google’s Dapper paper started it; Zipkin, Jaeger, Grafana Tempo and OpenTelemetry are the open-source staples.',
    quiz: { q: 'How do separate services know their spans belong to the same request?', options: ['A trace ID is passed along in request headers', 'Each service matches spans by timestamp', 'Each service logs the user ID'], answer: 0, why: 'The trace ID (e.g. in the traceparent header) travels with every call so spans can be stitched into one trace.', notes: ['', 'Many requests overlap in time and clocks differ, so this cannot work reliably.', 'One user can have many requests at once. It is useful for search, not for joining spans.'] },
  },
  {
    id: 'event-driven', n: 29, cat: 'architecture', icon: '📡', title: 'Event-driven architecture',
    tagline: 'Announce what happened; let others react in their own time.',
    problem: "Placing an order calls email, inventory, analytics and loyalty one by one. It takes over a second, and if analytics is down, nobody can order. Every new feature means editing the order service again.",
    idea: [
      "In **event-driven architecture** services communicate by publishing **events** — facts that happened, like `OrderPlaced` — to a **broker** (Kafka, RabbitMQ, SNS/SQS, Pub/Sub). Interested services **subscribe** and react independently. The producer doesn't know who's listening, so you can add consumers without touching it (**loose coupling**).",
      "It gives you **resilience** (a down consumer falls behind and catches up from the retained log — no lost work, as long as it returns within the retention period), **scalability** (consumers scale separately and absorb bursts), and **fast writes** (publish and return). Patterns include pub/sub fan-out, event streaming/replay, sagas for multi-step workflows, and event sourcing.",
      "Trade-offs: **eventual consistency**, harder debugging (follow flows with tracing, lesson 28), duplicate/out-of-order delivery (consumers must be **idempotent**, lesson 25), schema evolution (version your events), and the broker becomes critical infrastructure. Use commands/direct calls when the caller truly needs an immediate answer; use events for notifications and reactions.",
    ],
    steps: [
      { t: 'Something happens', d: 'The order service saves the order.' },
      { t: 'Publish an event', d: '`OrderPlaced {id, customer, total}` goes to a topic (ideally via the outbox pattern).' },
      { t: 'Broker stores and fans out', d: 'Each subscriber has its own position (offset) in the log.' },
      { t: 'Consumers react', d: 'At their own pace; failures retry; slow ones simply lag.' },
    ],
    tryIt: ['Events mode: burst 10 orders — customer wait stays tiny; Analytics lags behind.', 'Take Email down, place orders, then bring it back: it catches up.', 'Switch to Direct calls: customer wait is the sum of all calls.', 'In Direct mode take any service down: orders fail.'],
    terms: [
      { t: 'Topic / stream', d: 'A named, ordered log of events.' },
      { t: 'Consumer offset', d: 'A consumer’s bookmark of how far it has read.' },
      { t: 'Saga', d: 'A multi-step business transaction coordinated by events with compensating actions.' },
    ],
    use: ['Notifications and side effects triggered by a core action.', 'Decoupling teams/services; analytics and audit pipelines.', 'Absorbing bursty or unreliable downstream work.'],
    watch: ['Debugging async flows is harder — use trace IDs and good logging.', 'Ordering and duplicates are your problem; design for them.', 'Don’t make everything async: user-facing reads often need immediate answers.'],
    code: { title: 'Publishing and consuming with Kafka (kafkajs)', lang: 'js', src: `// producer (order service)
await producer.send({
  topic: 'orders',
  messages: [{ key: String(order.customerId), value: JSON.stringify({ type: 'OrderPlaced', id: order.id, total: order.total }) }],
});

// consumer (email service) — its own consumer group = its own offset
await consumer.subscribe({ topic: 'orders' });
await consumer.run({
  eachMessage: async ({ message }) => {
    const e = JSON.parse(message.value.toString());
    if (await alreadyProcessed(e.id)) return;      // idempotent
    await sendConfirmationEmail(e);
  },
});` },
    real: 'Uber, LinkedIn (Kafka’s birthplace), Netflix and most large e-commerce platforms run event backbones for order, payment and analytics flows.',
    quiz: { q: 'A consumer is down for ten minutes while events keep arriving. In an event-driven system with a retained log, what happens?', options: ['It continues from its offset and works through the backlog', 'It starts from new events; the old ones are gone', 'The producer pauses until the consumer returns'], answer: 0, why: 'The broker keeps the events; the consumer catches up when it returns — independent of the producer and other consumers.', notes: ['', 'That happens with fire-and-forget pub/sub, not with a retained log.', 'The producer does not know or wait for its consumers. That is the point.'] },
  },
  {
    id: 'multi-region', n: 30, cat: 'architecture', icon: '🌐', title: 'Multi-region design',
    tagline: 'Survive losing an entire data centre region — and be closer to users.',
    problem: "Your whole product runs in one cloud region. A bad network change there takes you offline for hours, and users on the other side of the world suffer 200 ms on every request.",
    idea: [
      "**Multi-region** means running your system in more than one geographic region for **resilience** (a regional outage isn't your outage), **latency** (users are served nearby) and sometimes **compliance** (data residency). The core decision is how the regions relate.",
      "**Active-passive**: one primary region serves traffic; a warm standby replicates data and takes over on failure — simpler, but failover takes minutes (RTO) and async replication may lose recent writes (RPO). **Active-active**: every region serves users and writes locally — best latency and availability, but you must solve **write conflicts**, global uniqueness, replication lag and a much higher cost. A middle path is **read replicas** in each region with writes going to one home region, or sharding users by **home region**.",
      "Prerequisites: stateless services, GeoDNS or global load balancing (lesson 21), replicated data (lessons 11–12, 23), and — critically — **rehearsed failover**. Many outages come from untested failover paths and hidden single-region dependencies (a global config store, an auth service, DNS). Most teams should first harden a single region across availability zones, and go multi-region only when requirements justify the complexity.",
    ],
    steps: [
      { t: 'Choose the model', d: 'Single region, active-passive or active-active — driven by your RTO/RPO and budget.' },
      { t: 'Route users', d: 'GeoDNS / global LB sends users to the nearest healthy region.' },
      { t: 'Replicate data', d: 'Async or sync between regions; decide conflict rules for active-active.' },
      { t: 'Practise failover', d: 'Game days: really shut a region down and measure recovery.' },
    ],
    tryIt: ['Single region: take US-East down — everyone is out.', 'Active-passive: US down → EU promoted (users keep working, slower).', 'Active-active: take down any one region — traffic reroutes.', 'Compare relative cost and latency across modes.'],
    terms: [
      { t: 'Availability zone (AZ)', d: 'Isolated data centre within a region; spread across several first.' },
      { t: 'Home region', d: 'The region that owns a user’s data for writes.' },
      { t: 'Split-brain', d: 'Two regions both believing they are primary.' },
    ],
    use: ['Systems needing very high availability or global low latency.', 'Data-residency laws (EU/GDPR, India, etc.).', 'Disaster recovery requirements beyond one region.'],
    watch: ['Hidden single-region dependencies defeat the design.', 'Active-active write conflicts and cross-region latency for strong consistency.', 'Cost and operational complexity multiply — don’t over-build.'],
    code: { title: 'Global routing with health-checked failover (Terraform sketch)', lang: 'hcl', src: `# Primary / secondary failover records (active-passive)
resource "aws_route53_record" "primary" {
  zone_id         = aws_route53_zone.main.zone_id
  name            = "api.example.com"
  type            = "A"
  set_identifier  = "us-east"
  health_check_id = aws_route53_health_check.us_east.id

  failover_routing_policy { type = "PRIMARY" }

  alias {
    name                   = aws_lb.us_east.dns_name
    zone_id                = aws_lb.us_east.zone_id
    evaluate_target_health = true
  }
}

resource "aws_route53_record" "secondary" {
  zone_id        = aws_route53_zone.main.zone_id
  name           = "api.example.com"
  type           = "A"
  set_identifier = "eu-west"

  failover_routing_policy { type = "SECONDARY" }

  alias {
    name                   = aws_lb.eu_west.dns_name
    zone_id                = aws_lb.eu_west.zone_id
    evaluate_target_health = true
  }
}` },
    real: 'Netflix evacuates entire AWS regions routinely using traffic-shifting tooling; DynamoDB Global Tables, Cosmos DB and Spanner provide multi-region data replication as a service.',
    quiz: { q: 'What is the main drawback of active-active compared with active-passive?', options: ['Conflicting writes, and more cost and complexity', 'Higher latency for most users', 'A slower failover when a region is lost'], answer: 0, why: 'Every region accepts writes, so concurrent updates can conflict and you pay to run (and keep consistent) full stacks everywhere.', notes: ['', 'Latency improves, because users reach a nearby region.', 'Failover is faster, because the other region already serves traffic.'] },
  },
];
