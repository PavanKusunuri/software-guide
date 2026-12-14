export default {
  realtime: [
    ['Which transport gives a persistent two-way channel to a browser?', ['Polling', 'WebSocket', 'SMTP', 'FTP'], 1, 'WebSockets keep one connection open for server push and client sends.'],
    ['What is the main scaling challenge of millions of WebSocket connections?', ['They are stateless', 'Each is long-lived state pinned to a server, so routing and fan-out need a pub/sub layer', 'They cannot use TLS', 'They need no memory'], 1, 'Servers hold connection state; messages must be routed to the right node.'],
  ],
  search: [
    ['What data structure makes full-text search fast?', ['B-tree on the raw text', 'An inverted index from term to documents', 'A hash of the whole document', 'A linked list'], 1, 'The inverted index maps each term to the documents containing it.'],
    ['Why not use LIKE \'%word%\' on a big table?', ['It is not valid SQL', 'It cannot use a normal index and scans every row', 'It returns too few rows', 'It locks tables'], 1, 'A leading wildcard defeats B-tree indexes.'],
  ],
  'feature-flags': [
    ['What is a kill switch?', ['A deploy script', 'A flag that quickly turns a risky feature off without a deploy', 'A firewall', 'A DB command'], 1, 'It decouples release from deploy and enables instant mitigation.'],
    ['What is the long-term risk of flags?', ['They are slow', 'Stale flags pile up as dead branches and untested combinations', 'They need Kubernetes', 'They break DNS'], 1, 'Remove flags after rollout.'],
  ],
  'oauth-jwt': [
    ['Why should a JWT access token be short-lived?', ['It saves bytes', 'It cannot be easily revoked, so a short life limits damage if stolen', 'It enables caching', 'It is required by HTTP'], 1, 'Stateless tokens are valid until expiry; use refresh tokens for longevity.'],
    ['What does the "signature" of a JWT guarantee?', ['Confidentiality of the payload', 'Integrity: the contents were not changed', 'That the user is human', 'Encryption in transit'], 1, 'The payload is only base64 encoded; the signature prevents tampering, not reading.'],
  ],
  chaos: [
    ['What should you define before a chaos experiment?', ['A steady-state hypothesis', 'A new logo', 'The deploy date only', 'Nothing'], 0, 'State what normal looks like so you can tell if the experiment broke it.'],
    ['Where should chaos experiments start?', ['Production, all regions at once', 'A small blast radius with an abort condition', 'Only on laptops forever', 'During an incident'], 1, 'Start small and be ready to stop.'],
  ],
  finops: [
    ['Which is typically the cheapest way to cover steady, predictable load?', ['On-demand only', 'Committed/reserved capacity', 'Spot for databases', 'Oversized instances'], 1, 'Commitments discount baseline usage; burst on on-demand.'],
    ['Why tag cloud resources?', ['To rename them', 'To attribute cost to teams and find waste', 'To speed up networking', 'To encrypt disks'], 1, 'You cannot optimise what you cannot attribute.'],
  ],
  transactions: [
    ['What does atomicity guarantee?', ['All statements in a transaction apply or none do', 'Queries are fast', 'Data is cached', 'Rows never conflict'], 0, 'Partial failure rolls back.'],
    ['Why keep transactions short?', ['SQL requires it', 'Long ones hold locks and block others', 'They use more disk', 'They cannot nest'], 1, 'Locks and old row versions are held until commit.'],
  ],
  'consistent-hashing': [
    ['What problem does consistent hashing solve over hash(key) % N?', ['Slower lookups', 'Adding or removing a node remaps almost every key', 'Wrong hashes', 'Memory use'], 1, 'Only about 1/N of keys move when topology changes.'],
    ['What are virtual nodes for?', ['Encryption', 'Even out load by giving each server many points on the ring', 'Backups', 'DNS'], 1, 'They smooth uneven distribution.'],
  ],
  raft: [
    ['How many of 5 Raft nodes must acknowledge a write to commit it?', ['1', '3', '5', '4'], 1, 'A majority (quorum) of the cluster must persist the entry.'],
    ['What happens when a Raft leader fails?', ['The cluster stops forever', 'Followers time out and elect a new leader with a higher term', 'The oldest node wins', 'Writes go to all nodes'], 1, 'Election uses randomized timeouts and terms.'],
  ],
  slo: [
    ['What is an error budget?', ['Money for bugs', 'The allowed unreliability implied by the SLO (1 - target)', 'Number of engineers', 'Log retention'], 1, 'A 99.9% SLO leaves 0.1% to spend on change and failures.'],
    ['An SLI is…', ['A contract with penalties', 'A measured indicator such as the success ratio of requests', 'A runbook', 'A dashboard color'], 1, 'The SLI is the measurement; the SLO is the target; the SLA is the contract.'],
  ],
  owasp: [
    ['Which defends against SQL injection?', ['Escaping HTML', 'Parameterised queries', 'Longer passwords', 'Bigger servers'], 1, 'Bind parameters keep data separate from SQL code.'],
    ['What is broken access control?', ['A weak hash', 'Users can reach data or actions they should not, e.g. by changing an ID in a URL', 'A slow API', 'A broken UI'], 1, 'The top OWASP risk: enforce authorisation on the server for every object.'],
  ],
  'cache-stampede': [
    ['What triggers a cache stampede?', ['A hot key expiring while many requests arrive', 'Too many small keys', 'A slow disk', 'HTTPS'], 0, 'All requests miss at once and hit the database together.'],
    ['Which mitigation lets only one request rebuild the value?', ['Single-flight / lock on rebuild', 'Shorter TTL', 'More replicas', 'Random keys'], 0, 'Others wait or serve slightly stale data.'],
  ],
  'zero-downtime-migrations': [
    ['Safest way to rename a column with zero downtime?', ['ALTER ... RENAME during peak', 'Expand: add the new column, dual-write, backfill, switch reads, then contract', 'Drop and recreate', 'Stop the app'], 1, 'Expand/contract keeps old and new code working at each step.'],
    ['Why is adding a NOT NULL column with a default risky on large tables in some engines?', ['It is forbidden', 'It may rewrite the table and hold a lock', 'It deletes data', 'It disables indexes'], 1, 'Check your database version; some versions make it metadata-only.'],
  ],
  'feed-fanout': [
    ['Fan-out on write means…', ['Computing the feed when read', 'Pushing a post into each follower\'s feed when it is created', 'Deleting old posts', 'Sharding users'], 1, 'Fast reads, expensive writes for users with many followers.'],
    ['Why do celebrities break pure fan-out on write?', ['They post less', 'One post triggers millions of writes', 'They have no followers', 'Caches fail'], 1, 'Hybrid: pull celebrity posts at read time.'],
  ],
  'outbox-cdc': [
    ['What problem does the outbox pattern solve?', ['Slow reads', 'Atomically updating the DB and publishing an event (dual write)', 'DNS lookup', 'Large payloads'], 1, 'The event is written in the same transaction, then relayed.'],
    ['How does CDC help the outbox?', ['It compresses events', 'It streams committed rows from the DB log to the broker', 'It encrypts rows', 'It locks tables'], 1, 'Change data capture reads the WAL without polling.'],
  ],
  backpressure: [
    ['What is backpressure?', ['Faster consumers', 'A signal for producers to slow down when consumers cannot keep up', 'Disk errors', 'Query caching'], 1, 'Without it, queues grow unbounded and memory blows up.'],
    ['Which is a form of backpressure?', ['Unbounded queue', 'Bounded queue that rejects or blocks when full', 'Infinite retries', 'More logging'], 1, 'Limits turn overload into explicit rejection.'],
  ],
  'two-phase-commit': [
    ['What is the main weakness of 2PC?', ['It is eventually consistent', 'If the coordinator fails after prepare, participants can block holding locks', 'It uses UDP', 'It needs no logs'], 1, 'It is a blocking protocol.'],
    ['In phase 1 each participant…', ['Commits', 'Votes whether it can commit and promises to if asked', 'Rolls back always', 'Elects a leader'], 1, 'Prepare = promise; phase 2 = commit or abort.'],
  ],
  'kafka-internals': [
    ['How does Kafka guarantee ordering?', ['Globally across a topic', 'Within a partition', 'Not at all', 'Per consumer'], 1, 'Ordering is per partition, so key by entity.'],
    ['What does a consumer group give you?', ['Duplicate delivery to all members', 'Partitions divided among members for parallel processing', 'Exactly-once automatically', 'Encryption'], 1, 'Each partition is read by one member of the group.'],
  ],
  gossip: [
    ['What does a gossip protocol spread?', ['Large files', 'Membership and state information through random peer exchange', 'User passwords', 'Backups'], 1, 'Each node periodically shares state with a few random peers.'],
    ['Why is gossip popular for big clusters?', ['Strong consistency', 'Scalable, fault tolerant and needs no central coordinator', 'Zero latency', 'Low CPU always'], 1, 'Information converges quickly with bounded per-node load.'],
  ],
  'rate-limit-algos': [
    ['Which algorithm allows short bursts up to a limit?', ['Fixed window counter', 'Token bucket', 'Leaky bucket only', 'Sliding log'], 1, 'Tokens accumulate up to the bucket size and are spent per request.'],
    ['What is the fixed window flaw?', ['Slow', 'A burst across the window boundary can allow 2x the limit', 'Needs locks', 'Uses too little memory'], 1, 'Sliding window variants fix it.'],
  ],
  'data-lakes': [
    ['What is "schema on read"?', ['Validating at write time', 'Applying structure when the data is queried', 'Dropping schemas', 'Row-level security'], 1, 'Raw data lands first and is interpreted later.'],
    ['Why use columnar formats like Parquet?', ['Better for row updates', 'Scans only needed columns and compresses well for analytics', 'Human readable', 'Faster transactions'], 1, 'Analytics touch few columns across many rows.'],
  ],
  'multi-tenancy': [
    ['What is the "noisy neighbour" problem?', ['Loud servers', 'One tenant consuming shared resources and degrading others', 'DNS conflicts', 'Too many logs'], 1, 'Quotas and isolation address it.'],
    ['Biggest advantage of database-per-tenant?', ['Cheapest', 'Strong isolation and easy per-tenant restore, at higher cost', 'Simplest schema changes', 'Fewer connections'], 1, 'The trade-off is operational overhead at many tenants.'],
  ],
  'edge-serverless': [
    ['What is a cold start?', ['A frozen database', 'Latency to initialise a new function instance on first invoke', 'A cache miss', 'A restart loop'], 1, 'It matters for latency-sensitive paths.'],
    ['Edge functions are best for…', ['Heavy batch jobs', 'Lightweight logic near users such as redirects, auth checks and A/B routing', 'Long-running ML training', 'Large DB transactions'], 1, 'Short, stateless work benefits from proximity.'],
  ],
  'http-quic': [
    ['What does HTTP/3 change at the transport?', ['Uses TCP', 'Runs over QUIC on UDP, avoiding TCP head-of-line blocking', 'Removes TLS', 'Uses FTP'], 1, 'Streams are independent so one lost packet does not stall all.'],
    ['What does HTTP/2 multiplexing allow?', ['Many requests over one connection', 'Unencrypted pages', 'Sharding domains', 'Only one request at a time'], 0, 'It reduces connection overhead versus HTTP/1.1.'],
  ],
  'event-sourcing': [
    ['What is the source of truth in event sourcing?', ['The current-state table', 'The append-only log of events', 'A cache', 'The UI'], 1, 'State is derived by replaying events.'],
    ['What do snapshots do?', ['Delete events', 'Speed up rebuilding state by starting from a saved point', 'Encrypt events', 'Reorder events'], 1, 'Replaying from zero gets slow for long histories.'],
  ],
  'llm-rag': [
    ['What does RAG do?', ['Trains a model from scratch', 'Retrieves relevant documents and supplies them in the prompt to ground the answer', 'Caches embeddings only', 'Compresses prompts'], 1, 'It adds fresh, private knowledge without retraining.'],
    ['A common cause of poor RAG answers is…', ['Too many GPUs', 'Poor chunking or retrieval returning irrelevant context', 'Short prompts', 'HTTPS'], 1, 'Garbage context in, garbage answer out.'],
  ],
  secrets: [
    ['Where should API keys NOT live?', ['A secrets manager', 'Source control', 'Injected environment at runtime', 'A vault'], 1, 'Committed secrets are effectively leaked, even if deleted later.'],
    ['What is the benefit of short-lived credentials?', ['Smaller files', 'A leak has a limited window and rotation is routine', 'Faster API', 'No auth needed'], 1, 'Dynamic secrets limit blast radius.'],
  ],
  'disaster-recovery': [
    ['Which DR strategy has the lowest recovery time and highest cost?', ['Backup and restore', 'Pilot light', 'Warm standby', 'Active-active'], 3, 'Running full capacity in multiple places recovers almost instantly but costs most.'],
    ['How often should you test a DR plan?', ['Never', 'Regularly, with real failover drills', 'Only after an outage', 'Once at launch'], 1, 'Untested plans fail when needed.'],
  ],
  'sql-vs-nosql': [
    ['When is a relational database the natural default?', ['Data with relationships and need for transactions and ad-hoc queries', 'Only huge blobs', 'Key lookups at planetary scale only', 'Never'], 0, 'Start relational unless access patterns demand otherwise.'],
    ['What do you give up with many NoSQL stores?', ['Horizontal scale', 'Flexible joins and often multi-row transactions', 'Speed', 'Replication'], 1, 'You model data around queries instead.'],
  ],
  clocks: [
    ['Why is wall-clock time unreliable for ordering events across machines?', ['Clocks are perfect', 'Clocks drift and skew between nodes', 'Time zones', 'Leap years only'], 1, 'Use logical or hybrid clocks for causality.'],
    ['What do Lamport clocks give you?', ['Real time', 'A consistent ordering consistent with causality', 'Synchronisation', 'Encryption'], 1, 'If A happened before B then L(A) < L(B).'],
  ],
  observability: [
    ['Which question needs traces more than metrics?', ['Is CPU high?', 'Which service in this request path added the latency?', 'How many requests per second?', 'Is disk full?'], 1, 'Traces follow one request across services.'],
    ['What is high cardinality in metrics?', ['Many distinct label values that blow up storage and cost', 'Big numbers', 'Fast metrics', 'Many alerts'], 0, 'Avoid user IDs as metric labels.'],
  ],
  'crdt-offline': [
    ['What property lets CRDTs merge without coordination?', ['Locks', 'Merge is commutative, associative and idempotent', 'A central server', 'Timestamps only'], 1, 'Replicas converge regardless of order or duplicates.'],
    ['Where are CRDTs useful?', ['Collaborative editing and offline-first apps', 'Bank ledgers needing strict balances', 'Password hashing', 'DNS'], 0, 'They trade some semantics for availability.'],
  ],
  'kubernetes-internals': [
    ['What does the control loop in Kubernetes do?', ['Runs containers directly', 'Continuously drives actual state toward the declared desired state', 'Stores images', 'Routes DNS only'], 1, 'Controllers reconcile differences.'],
    ['What is etcd\'s role?', ['Container runtime', 'Consistent key-value store holding cluster state', 'Ingress', 'Scheduler'], 1, 'The API server persists cluster state in etcd.'],
  ],
  'api-design': [
    ['Which is the best way to evolve an API without breaking clients?', ['Change fields in place', 'Add fields compatibly and version for breaking changes', 'Rename silently', 'Delete unused endpoints'], 1, 'Additive changes are safe; breaking ones need versioning.'],
    ['Why use cursor-based pagination in a public API?', ['Looks nicer', 'Stable results as data changes and good performance', 'Required by REST', 'Smaller JSON'], 1, 'Offsets shift when rows are inserted.'],
  ],
  'zero-trust': [
    ['Zero trust means…', ['Trust the internal network', 'Authenticate and authorise every request regardless of network location', 'No passwords', 'No logs'], 1, 'Never trust, always verify.'],
    ['Which supports zero trust between services?', ['Shared network = trusted', 'mTLS with per-service identity', 'Open ports', 'Shared admin key'], 1, 'Workload identity and least privilege.'],
  ],
  'ml-serving': [
    ['Why batch inference requests?', ['Simpler code', 'Higher GPU throughput at some added latency', 'Better accuracy', 'Less memory'], 1, 'Batching amortises overhead.'],
    ['What is training-serving skew?', ['GPU mismatch', 'Features computed differently in training and production, degrading accuracy', 'Slow training', 'Duplicated models'], 1, 'Use a shared feature pipeline/store.'],
  ],
  'schema-evolution': [
    ['A backward compatible schema change means…', ['Old data cannot be read', 'New readers can read data written with the old schema', 'Nothing changes', 'Writers must upgrade first'], 1, 'Define which direction(s) you guarantee.'],
    ['Which change is generally safe in Avro/Protobuf?', ['Reusing a field number for a new meaning', 'Adding an optional field with a default', 'Changing a field type', 'Removing a required field'], 1, 'Never reuse tags or change types.'],
  ],
  'search-ranking': [
    ['What does TF-IDF reward?', ['Common words', 'Terms frequent in a document but rare across the corpus', 'Long documents', 'Recent documents only'], 1, 'Rare terms are more discriminative.'],
    ['Why combine relevance with signals like clicks and freshness?', ['Text match alone ignores usefulness and recency', 'It is easier', 'Search needs no ranking', 'To cut storage'], 0, 'Learning-to-rank blends many features.'],
  ],
  'time-series': [
    ['Why do time-series databases downsample old data?', ['Save space and speed long-range queries', 'Add data', 'Break queries', 'Encrypt'], 0, 'Recent data keeps full resolution; older is rolled up.'],
    ['What is the typical write pattern?', ['Random updates', 'Append-only, mostly recent timestamps', 'Large deletes', 'Row locks'], 1, 'Storage engines optimise for appends.'],
  ],
  'graph-databases': [
    ['When does a graph database beat SQL joins?', ['Simple lookups', 'Deep multi-hop relationship traversals', 'Bulk aggregates', 'Key-value caching'], 1, 'Traversals follow pointers instead of costly repeated joins.'],
    ['Which is a graph-shaped problem?', ['Friends of friends recommendations', 'Daily sales totals', 'Image storage', 'Log retention'], 0, 'Relationship depth is the core.'],
  ],
  'payment-ledger': [
    ['Why use double-entry bookkeeping in a ledger?', ['Looks professional', 'Every movement has equal debit and credit so errors are detectable', 'Saves storage', 'Faster reads'], 1, 'Sum of all entries must be zero.'],
    ['Why is the ledger append-only?', ['Cheaper', 'Corrections are new entries, keeping an auditable history', 'Simpler SQL', 'Fewer indexes'], 1, 'Never update or delete financial records.'],
  ],
  notifications: [
    ['How do you avoid spamming users with duplicates?', ['Send twice to be safe', 'Dedupe with idempotency keys and per-user rate/preferences', 'Ignore failures', 'Use one channel'], 1, 'Respect preferences and throttle.'],
    ['Why use a queue per channel (push, email, SMS)?', ['Looks tidy', 'Providers have different speeds and limits; isolate their failures', 'Needed by law', 'To skip retries'], 1, 'Bulkheads for third-party providers.'],
  ],
  geospatial: [
    ['What does a geohash do?', ['Encrypts locations', 'Encodes a lat/lng area into a string where shared prefixes mean nearness', 'Finds routes', 'Measures speed'], 1, 'It lets you use ordinary indexes for proximity.'],
    ['Why is a naive "distance < 5km" scan slow?', ['Distances are hard', 'It computes distance against every row; spatial indexes prune candidates', 'Needs GPS', 'Uses floats'], 1, 'Use quadtrees, geohash or R-trees.'],
  ],
  'video-streaming': [
    ['What is adaptive bitrate streaming?', ['Fixed quality always', 'The player switches between quality renditions based on network speed', 'Download first', 'Only audio'], 1, 'Video is encoded in multiple bitrates in small segments.'],
    ['Why split video into short segments?', ['To hide content', 'Enable CDN caching, seeking and quality switching', 'Compression only', 'Fewer files'], 1, 'HLS/DASH use segments and manifests.'],
  ],
  'platform-iac': [
    ['Main benefit of infrastructure as code?', ['Faster typing', 'Reviewable, repeatable, versioned infrastructure', 'No cloud needed', 'No state'], 1, 'Same code gives the same environment.'],
    ['What is configuration drift?', ['A deploy', 'Live infrastructure diverging from what code declares', 'A cache', 'A DNS change'], 1, 'Plan/apply and drift detection catch it.'],
  ],
  'data-privacy': [
    ['What does data minimisation mean?', ['Compress data', 'Collect and keep only what you need for a stated purpose', 'Delete backups', 'Encrypt everything twice'], 1, 'Less data means less risk.'],
    ['How can you honour a right-to-erasure request in backups and logs?', ['Ignore', 'Design for deletion: crypto-shredding, retention limits and propagation to derived stores', 'Delete one table', 'Email the user'], 1, 'Erasure must reach copies, caches and analytics.'],
  ],
  microservices: [
    ['What is a sign you split into microservices too early?', ['Independent deploys', 'Every change needs coordinated releases across services', 'Small teams', 'Clear boundaries'], 1, 'That is a distributed monolith.'],
    ['What should define a service boundary?', ['Database table count', 'A business capability with its own data', 'Developer count', 'Language'], 1, 'Align to domains, not layers.'],
  ],
  'authn-authz': [
    ['Authentication vs authorisation?', ['Same thing', 'Who you are vs what you are allowed to do', 'What you can do vs who you are', 'Encryption vs hashing'], 1, 'Authn proves identity; authz decides permissions.'],
    ['Why check authorisation on the server for each request?', ['Clients cannot be trusted; hidden UI buttons are not security', 'It is faster', 'Browsers require it', 'To save tokens'], 0, 'Enforce at the resource.'],
  ],
  'thread-pooling': [
    ['Why cap the size of a thread pool?', ['Threads are free', 'Unbounded threads exhaust memory and thrash the CPU', 'To slow requests', 'Required by OS'], 1, 'Bounded pools with queues apply backpressure.'],
    ['An I/O-heavy workload usually wants…', ['Pool size equal to cores only', 'More threads than cores, or async I/O', 'One thread', 'No pool'], 1, 'Threads spend time waiting, so concurrency can exceed core count.'],
  ],
  'design-patterns': [
    ['Strategy pattern lets you…', ['Create one instance', 'Swap algorithms behind a common interface at runtime', 'Observe events', 'Wrap objects only'], 1, 'Encapsulate interchangeable behaviours.'],
    ['What is the risk of overusing patterns?', ['Faster code', 'Needless indirection and complexity', 'No tests', 'Lower memory'], 1, 'Use a pattern when the problem appears.'],
  ],
  solid: [
    ['Open/closed principle states…', ['Classes are open for modification', 'Extend behaviour without modifying existing code', 'Interfaces must be big', 'Avoid inheritance'], 1, 'Add new implementations rather than editing core logic.'],
    ['Which violates the single responsibility principle?', ['A class that parses, validates, saves and emails', 'A small value object', 'An interface with one method', 'A pure function'], 0, 'More than one reason to change.'],
  ],
  'dependency-injection': [
    ['Main benefit of dependency injection?', ['Faster code', 'Easy substitution of dependencies, e.g. fakes in tests', 'Fewer classes', 'Global state'], 1, 'Dependencies come from outside, decoupling construction.'],
    ['Which is constructor injection?', ['Class creates its own DB client with new', 'Class receives its DB client as a constructor parameter', 'Class reads a global', 'Class calls a static factory'], 1, 'Explicit dependencies.'],
  ],
  acid: [
    ['What does durability mean?', ['Fast commits', 'Committed data survives crashes', 'No conflicts', 'Rollback works'], 1, 'Implemented via WAL and fsync.'],
    ['Which property prevents a transaction from violating constraints?', ['Isolation', 'Consistency', 'Durability', 'Latency'], 1, 'Transactions move the DB between valid states.'],
  ],
  'isolation-levels': [
    ['Which anomaly does READ COMMITTED still allow?', ['Dirty reads', 'Non-repeatable reads', 'Lost durability', 'Syntax errors'], 1, 'The same query may return different data within a transaction.'],
    ['What does SERIALIZABLE guarantee?', ['Fastest speed', 'Outcome equals some serial order of transactions', 'No locks', 'No deadlocks'], 1, 'Strongest isolation, highest cost.'],
  ],
  deadlocks: [
    ['How do you avoid most deadlocks?', ['More threads', 'Acquire locks in a consistent global order', 'Longer timeouts', 'Bigger pools'], 1, 'Circular wait is broken by ordering.'],
    ['What does a database do on deadlock?', ['Hangs forever', 'Detects it and aborts one transaction as the victim', 'Restarts the server', 'Ignores it'], 1, 'Applications should retry the aborted transaction.'],
  ],
  'race-conditions': [
    ['Two requests read balance 100 and each withdraw 80. What is this?', ['Deadlock', 'Lost update from a race condition', 'Cache stampede', 'Retry storm'], 1, 'Use atomic updates, row locks or optimistic versioning.'],
    ['Which fix works across multiple app servers?', ['A language mutex in one process', 'A database constraint or atomic UPDATE ... WHERE', 'More RAM', 'Sleep'], 1, 'In-process locks do not span processes.'],
  ],
  locking: [
    ['When is optimistic locking a good fit?', ['Heavy write contention on the same row', 'Rare conflicts, where you detect with a version column', 'Never', 'Only NoSQL'], 1, 'It avoids holding locks but retries on conflict.'],
    ['What does SELECT ... FOR UPDATE do?', ['Reads faster', 'Locks selected rows until the transaction ends', 'Updates all rows', 'Drops indexes'], 1, 'Pessimistic locking.'],
  ],
  'eventual-consistency': [
    ['Eventual consistency means…', ['Data is always stale', 'Replicas converge if no new updates arrive', 'Writes are lost', 'Reads are slow'], 1, 'There is a window where readers can see old values.'],
    ['Which user experience is OK with eventual consistency?', ['Account balance transfer', 'Like counts on a post', 'Seat reservation', 'Password change'], 1, 'Tolerance depends on the business invariant.'],
  ],
  'dead-letter-queue': [
    ['What goes to a DLQ?', ['All messages', 'Messages that repeatedly fail processing', 'Successful ones', 'Metrics'], 1, 'Park poison messages so the main flow continues.'],
    ['What should you do with a DLQ?', ['Ignore it', 'Alert on depth and have a replay/fix process', 'Delete it nightly', 'Increase TTL only'], 1, 'Unattended DLQs hide data loss.'],
  ],
  wal: [
    ['Why write to a log before changing data pages?', ['Caching', 'Crash recovery can replay committed changes', 'Smaller files', 'Compression'], 1, 'Sequential log writes are durable and cheap.'],
    ['What else uses the WAL?', ['Replication and point-in-time recovery', 'DNS', 'TLS', 'CSS'], 0, 'Replicas replay the same log.'],
  ],
  mvcc: [
    ['What does MVCC let readers do?', ['Block writers', 'Read a consistent snapshot without blocking writers', 'Skip transactions', 'Avoid indexes'], 1, 'Multiple row versions coexist.'],
    ['What cleans up old row versions in PostgreSQL?', ['Compaction by hand', 'VACUUM', 'Replication', 'The client'], 1, 'Dead tuples accumulate until vacuumed.'],
  ],
  'n-plus-one': [
    ['What is the N+1 query problem?', ['One slow query', 'One query for a list then one more per item', 'N indexes', 'N servers'], 1, 'It multiplies round trips; fix with joins, batching or eager loading.'],
    ['How can you detect it?', ['Looking at UI', 'Query counts per request in logs/APM', 'CPU graphs only', 'DNS logs'], 1, 'Many near-identical queries in one request.'],
  ],
  'pub-sub': [
    ['How does pub/sub differ from a work queue?', ['No difference', 'Each subscriber gets a copy, vs one consumer taking each job', 'Pub/sub is synchronous', 'Queues broadcast'], 1, 'Fan-out vs competing consumers.'],
    ['A new subscriber joins. What may it miss on a simple pub/sub?', ['Future messages', 'Messages published before it subscribed', 'Nothing', 'Its own messages'], 1, 'Durable logs like Kafka allow replay.'],
  ],
  'delivery-semantics': [
    ['Which delivery guarantee is typical and requires idempotent consumers?', ['At-most-once', 'At-least-once', 'Exactly-once physically', 'Never'], 1, 'Retries cause duplicates.'],
    ['How is "exactly-once" usually achieved in practice?', ['By magic', 'At-least-once delivery plus idempotent or transactional processing', 'Disabling retries', 'Single thread'], 1, 'Effectively-once via deduplication.'],
  ],
};
