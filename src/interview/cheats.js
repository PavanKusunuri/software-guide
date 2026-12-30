/* Trade-off cheat sheets. Each option: name, tagline, pick (use when), avoid (avoid when), watch (watch out).
   `say` is the one-liner to give in an interview. `learn` links to lessons: [ep, id, label]. */
export const SHEETS = [
  { id: 'sql-nosql', icon: '🗄️', title: 'SQL vs NoSQL', intro: 'Start from the access pattern and the consistency you need, not from fashion.',
    say: 'I would start with a relational database because we need transactions and flexible queries, and only move hot, simple-access data to a key-value store when the numbers force it.',
    options: [
      { name: 'Relational (Postgres, MySQL)', tag: 'Structured data, joins, transactions', pick: ['Money, orders, inventory: multi-row ACID transactions', 'Many different queries over the same data (joins, filters, reports)', 'Data fits on one primary plus read replicas'], avoid: ['One table must take millions of writes per second', 'Schema changes constantly and joins are never needed'], watch: ['Sharding by hand is painful', 'Write throughput scales mostly vertically'] },
      { name: 'NoSQL (key-value, document, wide-column)', tag: 'Scale-out, simple access patterns', pick: ['Known access patterns, mostly lookups by key', 'Horizontal scale and high write volume', 'Flexible or nested documents'], avoid: ['You need ad-hoc queries or many joins', 'You need cross-item transactions everywhere'], watch: ['Design tables around queries up front', 'Eventual consistency by default in many stores', 'Hot partitions if the key is skewed'] },
    ], learn: [['playbook', 'sql-vs-nosql', 'SQL vs NoSQL'], ['playbook', 'acid', 'ACID'], ['playbook', 'sharding', 'Sharding']] },

  { id: 'db-jobs', icon: '🧰', title: 'Which database for which job', intro: 'One system rarely fits every job; real designs mix a few specialised stores.',
    say: 'The system of record is relational; I add a cache for hot reads, a search index for text, and object storage for blobs, each fed from the source of truth.',
    options: [
      { name: 'Relational', tag: 'System of record', pick: ['Accounts, orders, payments, anything needing integrity'], avoid: ['Blob storage', 'Full-text relevance ranking at scale'], watch: ['Index design and connection pooling'] },
      { name: 'Key-value / in-memory (Redis, DynamoDB)', tag: 'Fast lookups', pick: ['Sessions, caches, counters, rate limits, leaderboards'], avoid: ['Complex queries', 'Data larger than memory (for in-memory stores)'], watch: ['Persistence and eviction settings'] },
      { name: 'Document (MongoDB)', tag: 'Flexible records', pick: ['Catalogues and content with varying fields read as a whole'], avoid: ['Heavy multi-document transactions and joins'], watch: ['Unbounded document growth'] },
      { name: 'Wide-column (Cassandra, Bigtable)', tag: 'Huge write volume', pick: ['Time-ordered writes at massive scale: messages, events, feeds'], avoid: ['Ad-hoc queries, strong consistency everywhere'], watch: ['Partition key design, tombstones'] },
      { name: 'Search (Elasticsearch, OpenSearch)', tag: 'Text and relevance', pick: ['Search boxes, filters, facets, log search'], avoid: ['Primary source of truth'], watch: ['Indexing lag, reindexing cost'] },
      { name: 'Time-series (Prometheus, Timescale)', tag: 'Metrics over time', pick: ['Monitoring data, sensor readings, downsampling'], avoid: ['General transactional workloads'], watch: ['Cardinality explosions'] },
      { name: 'Graph (Neo4j)', tag: 'Relationships are the query', pick: ['Social links, recommendations, fraud rings, multi-hop paths'], avoid: ['Simple lookups or bulk analytics'], watch: ['Scaling out is harder'] },
      { name: 'Object storage (S3)', tag: 'Blobs', pick: ['Images, video, backups, data-lake files'], avoid: ['Low-latency small random reads/updates'], watch: ['Store metadata elsewhere; serve through a CDN'] },
    ], learn: [['playbook', 'time-series', 'Time series'], ['playbook', 'graph-databases', 'Graph databases'], ['aws', 's3', 'S3']] },

  { id: 'queues', icon: '📬', title: 'Kafka vs RabbitMQ vs SQS', intro: 'A queue hands each job to one worker; a log lets many consumers read and replay.',
    say: 'For background jobs I would use a managed queue like SQS; if several services need the same event stream with replay and ordering per key, I would use a Kafka-style log.',
    options: [
      { name: 'Kafka (distributed log)', tag: 'Event streaming, replay', pick: ['Many independent consumers of the same events', 'Ordering per key (partition) and high throughput', 'Replay and reprocessing history'], avoid: ['Simple task queue with per-message routing or priorities', 'Tiny team that does not want to operate a cluster'], watch: ['Partition count limits consumer parallelism', 'Consumers must be idempotent (at-least-once)'] },
      { name: 'RabbitMQ (broker)', tag: 'Flexible routing', pick: ['Complex routing, priorities, request/reply', 'Moderate throughput with rich delivery rules'], avoid: ['Very high-volume streaming with replay'], watch: ['Messages are removed once acknowledged', 'Queue backlog consumes memory/disk'] },
      { name: 'SQS (managed queue)', tag: 'Zero-ops job queue', pick: ['Decoupling services and background work on AWS', 'You want nothing to operate'], avoid: ['Strict global ordering at high scale', 'Multiple consumers needing the same message (use SNS fan-out)'], watch: ['Standard queues are at-least-once and unordered', 'Visibility timeout and dead-letter queues'] },
    ], learn: [['playbook', 'queues', 'Queues'], ['playbook', 'kafka-internals', 'Kafka internals'], ['playbook', 'delivery-semantics', 'Delivery semantics'], ['aws', 'sqs', 'SQS']] },

  { id: 'cache-tech', icon: '⚡', title: 'Redis vs Memcached', intro: 'Both are in-memory caches. The question is whether you need more than get/set.',
    say: 'Redis by default because the data structures and optional persistence give us room to grow; Memcached only if we need a very simple, multi-threaded string cache.',
    options: [
      { name: 'Redis', tag: 'Cache plus data structures', pick: ['Lists, sets, sorted sets, counters, pub/sub, streams', 'Optional persistence and replication, locks, rate limiting', 'Leaderboards and sessions'], avoid: ['You only need a trivial cache and want the simplest operations'], watch: ['Mostly single-threaded per shard', 'Memory is the limit; set an eviction policy'] },
      { name: 'Memcached', tag: 'Simple, multi-threaded', pick: ['Plain key-to-blob caching across many cores', 'Very predictable memory behaviour'], avoid: ['Persistence, replication, rich types'], watch: ['No persistence: a restart is a cold cache', 'Sharding is done in the client'] },
    ], learn: [['playbook', 'redis-cache', 'Redis cache'], ['playbook', 'cache-stampede', 'Cache stampede'], ['aws', 'elasticache', 'ElastiCache']] },

  { id: 'cache-strategy', icon: '🧠', title: 'Caching strategies', intro: 'Where the cache sits and who writes to it decides your consistency and failure behaviour.',
    say: 'Cache-aside with a TTL: simple, resilient if the cache dies, and I accept slightly stale reads; I would invalidate on writes for the hottest keys.',
    options: [
      { name: 'Cache-aside (lazy loading)', tag: 'App manages the cache', pick: ['Read-heavy data; the default choice', 'The system must keep working if the cache is down'], avoid: ['Stale data is unacceptable and writes are frequent'], watch: ['First request is a miss', 'Race: stale value written back after an update'] },
      { name: 'Read-through', tag: 'Cache loads for you', pick: ['A library or proxy hides the loading logic'], avoid: ['You need custom load logic per call site'], watch: ['Cache becomes a hard dependency'] },
      { name: 'Write-through', tag: 'Write cache and DB together', pick: ['Reads must see fresh data', 'Read-after-write is common'], avoid: ['Write-heavy data that is rarely read'], watch: ['Slower writes', 'Caches data that may never be read'] },
      { name: 'Refresh-ahead', tag: 'Renew before it expires', pick: ['Popular keys where a miss is slow', 'Traffic you can predict'], avoid: ['Many keys that are rarely read again'], watch: ['Wasted reloads of data nobody asks for'] },
      { name: 'Write-back (write-behind)', tag: 'Write cache, flush later', pick: ['Very high write rates that can be batched', 'Counters and non-critical data'], avoid: ['Anything where data loss is unacceptable'], watch: ['Cache crash before flush loses writes'] },
    ], learn: [['playbook', 'redis-cache', 'Redis cache'], ['playbook', 'cache-stampede', 'Cache stampede']] },

  { id: 'api', icon: '🔌', title: 'REST vs GraphQL vs gRPC', intro: 'Pick by who calls the API: the public, many front-ends, or your own services.',
    say: 'REST for the public API, gRPC between internal services where latency matters, and GraphQL only if many client types need very different shapes of the same data.',
    options: [
      { name: 'REST', tag: 'Resources over HTTP', pick: ['Public and partner APIs', 'Easy caching with HTTP semantics', 'Simple tooling and broad support'], avoid: ['Clients that need many round trips to assemble one screen'], watch: ['Over- and under-fetching', 'Versioning strategy'] },
      { name: 'GraphQL', tag: 'Client chooses the fields', pick: ['Many client types (web, mobile) with different needs', 'Aggregating several backends behind one endpoint'], avoid: ['Simple CRUD', 'When HTTP caching is important'], watch: ['N+1 queries; add batching', 'Query cost limits and auth per field'] },
      { name: 'gRPC', tag: 'Binary RPC with a schema', pick: ['Service-to-service calls needing low latency', 'Streaming; strongly-typed contracts across languages'], avoid: ['Public browser-facing APIs without a proxy'], watch: ['Harder to debug by eye', 'Load balancing of long-lived connections'] },
    ], learn: [['playbook', 'api-design', 'API design'], ['playbook', 'n-plus-one', 'N+1 queries'], ['playbook', 'http-quic', 'HTTP/2 and HTTP/3']] },

  { id: 'realtime', icon: '📡', title: 'Polling vs long-polling vs SSE vs WebSocket', intro: 'How does the server tell the client something new happened?',
    say: 'Server-sent events if updates flow one way, WebSockets for true two-way chat or games, and plain polling when updates are rare and a few seconds of delay is fine.',
    options: [
      { name: 'Short polling', tag: 'Ask every N seconds', pick: ['Updates are infrequent and delay is acceptable', 'Simplest possible implementation'], avoid: ['Many clients and fast updates'], watch: ['Wasted requests; load grows with clients'] },
      { name: 'Long polling', tag: 'Hold the request open', pick: ['You need near-real-time but only plain HTTP is available'], avoid: ['Very large numbers of idle clients'], watch: ['Reconnect storms; proxy timeouts'] },
      { name: 'Server-sent events (SSE)', tag: 'One-way push', pick: ['Live feeds, notifications, progress bars (server to client)'], avoid: ['Client must also send frequent messages on the same channel'], watch: ['Per-origin connection limits on HTTP/1.1'] },
      { name: 'WebSocket', tag: 'Two-way persistent', pick: ['Chat, collaborative editing, multiplayer, trading screens'], avoid: ['Simple occasional updates'], watch: ['Stateful connections need fan-out (pub/sub) and sticky routing', 'Heartbeats and reconnection logic'] },
    ], learn: [['playbook', 'realtime', 'WebSockets and real-time'], ['playbook', 'pub-sub', 'Pub/sub']] },

  { id: 'lb', icon: '⚖️', title: 'Load balancing choices', intro: 'Layer and algorithm are separate decisions.',
    say: 'A layer-7 load balancer with least-connections for APIs, and consistent hashing when requests must stick to a cache or shard.',
    options: [
      { name: 'Layer 4 (TCP/UDP)', tag: 'Fast, content-blind', pick: ['Raw throughput, non-HTTP protocols, TLS passthrough'], avoid: ['Routing by path, header or cookie'], watch: ['No request-level visibility'] },
      { name: 'Layer 7 (HTTP)', tag: 'Smart routing', pick: ['Path or host routing, TLS termination, retries, auth'], avoid: ['Extreme throughput where every microsecond counts'], watch: ['More CPU per request; it can become a bottleneck'] },
      { name: 'Round robin / weighted', tag: 'Even spread', pick: ['Similar servers and similar request cost'], avoid: ['Requests with very uneven cost'], watch: ['Ignores current load'] },
      { name: 'Least connections', tag: 'Send to the idlest', pick: ['Long or uneven requests'], avoid: ['Stateless, uniform, tiny requests (little gain)'], watch: ['Needs connection tracking'] },
      { name: 'Hash / consistent hashing', tag: 'Same key, same server', pick: ['Cache affinity, sharded backends, sticky sessions'], avoid: ['Pure stateless services'], watch: ['Hot keys; use virtual nodes'] },
    ], learn: [['playbook', 'load-balancer', 'Load balancer'], ['playbook', 'consistent-hashing', 'Consistent hashing'], ['aws', 'alb', 'ALB']] },

  { id: 'replication', icon: '🧬', title: 'Replication and consistency', intro: 'Every replica you add is a trade between freshness, speed and availability.',
    say: 'Single-leader with asynchronous replicas for reads, accepting small lag; synchronous replication only for data where losing a write on failover is unacceptable.',
    options: [
      { name: 'Single leader, async replicas', tag: 'The common default', pick: ['Read scaling and simple failover'], avoid: ['Reads must always see the latest write'], watch: ['Replication lag; stale reads; lost writes on failover'] },
      { name: 'Synchronous replication', tag: 'No acknowledged write is lost', pick: ['Financial or critical data'], avoid: ['Cross-region links with high latency'], watch: ['Slower writes; one slow replica stalls writes'] },
      { name: 'Multi-leader', tag: 'Writes in several places', pick: ['Multi-region writes, offline-capable clients'], avoid: ['Data with strict uniqueness or invariants'], watch: ['Conflict resolution is your problem'] },
      { name: 'Leaderless (quorum)', tag: 'Dynamo-style', pick: ['High availability and tunable consistency (R + W > N)'], avoid: ['Strong transactional guarantees'], watch: ['Read repair, hinted handoff, sloppy quorums'] },
    ], learn: [['playbook', 'replication', 'Replication'], ['playbook', 'cap-theorem', 'CAP theorem'], ['playbook', 'eventual-consistency', 'Eventual consistency']] },

  { id: 'sharding', icon: '🧩', title: 'Sharding strategies', intro: 'Choose the shard key from the main query and watch for hot spots.',
    say: 'Hash-based sharding on the user id for even spread, with consistent hashing so adding shards moves little data; I would avoid range sharding on a timestamp.',
    options: [
      { name: 'Range-based', tag: 'Contiguous key ranges', pick: ['Range scans (dates, alphabetical)'], avoid: ['Monotonic keys like timestamps or auto-increment'], watch: ['Hot shard on the newest range'] },
      { name: 'Hash-based', tag: 'Even distribution', pick: ['Point lookups and even load'], avoid: ['Range queries across shards'], watch: ['Resharding moves a lot of data (use consistent hashing)'] },
      { name: 'Directory / lookup', tag: 'A map decides', pick: ['Flexible placement, moving tenants individually'], avoid: ['You cannot afford a lookup hop or a single point of failure'], watch: ['The directory must be highly available and cached'] },
      { name: 'By function (federation)', tag: 'One database per area: users, orders, products', pick: ['A first step before real sharding; teams with separate areas'], avoid: ['One table alone is too large', 'Most queries join several areas'], watch: ['Joins and transactions across areas move into your code'] },
      { name: 'Geographic', tag: 'By region', pick: ['Data residency and low latency per region'], avoid: ['Users who move often or cross-region queries'], watch: ['Uneven regional load'] },
    ], learn: [['playbook', 'sharding', 'Sharding'], ['playbook', 'consistent-hashing', 'Consistent hashing']] },

  { id: 'arch-style', icon: '🏗️', title: 'Monolith vs microservices vs serverless', intro: 'Boundaries are expensive. Add them when team or scale pressure justifies the cost.',
    say: 'A modular monolith until team size or independent scaling demands a split, then extract the first service along a clear business boundary with its own data.',
    options: [
      { name: 'Monolith (modular)', tag: 'One deployable', pick: ['Small and mid-size teams, early product, simple operations'], avoid: ['Many teams blocked on each other, parts need very different scaling'], watch: ['Keep module boundaries clean or it becomes a ball of mud'] },
      { name: 'Microservices', tag: 'Independent services', pick: ['Large orgs, independent deploys and scaling per part'], avoid: ['Small team, unclear domain boundaries'], watch: ['Network failures, distributed transactions, observability, versioning'] },
      { name: 'SOA with a service bus (ESB)', tag: 'The older relative', pick: ['Connecting many existing systems of a large company'], avoid: ['New products: the central bus becomes a bottleneck that every team waits for'], watch: ['Business rules collect in the bus; microservices keep them in the services and the pipes simple'] },
      { name: 'Serverless (functions)', tag: 'Pay per use', pick: ['Spiky or low-volume event-driven work'], avoid: ['Steady high load (can cost more), latency-critical paths with cold starts'], watch: ['Time limits, cold starts, vendor lock-in'] },
    ], learn: [['playbook', 'microservices', 'Microservices'], ['arch', 'microservices', 'Microservices style'], ['arch', 'serverless', 'Serverless style']] },
];
