/* Extra authored questions: id -> [[question, [4 options], answerIndex, why], ...] */
export default {
  'vertical-horizontal': [
    ['Which is the main limit of scaling vertically?', ['It needs code changes', 'A single machine has a ceiling and is a single point of failure', 'It cannot use more RAM', 'It always costs less'], 1, 'Bigger boxes get exponentially pricier and top out; one box failing takes everything down.'],
    ['What must be true of an app tier before you can scale it horizontally?', ['It must be written in Go', 'Instances must be interchangeable, so session state lives outside them', 'It must use a relational database', 'It must run on one region'], 1, 'If state lives in server memory, requests must stick to one box. Stateless instances can be added freely.'],
  ],
  'load-balancer': [
    ['Which algorithm suits requests of very different durations?', ['Round robin', 'Least connections', 'Random with a fixed seed', 'IP hash'], 1, 'Least connections adapts to slow requests by sending new work to the least busy server.'],
    ['What does a Layer 7 load balancer do that a Layer 4 one cannot?', ['Route by URL path or header', 'Forward TCP packets', 'Use health checks', 'Terminate nothing'], 0, 'L7 reads the HTTP request, so it can route /api and /static differently.'],
  ],
  'multiple-servers': [
    ['A user logs in on server A and the next request hits server B and asks them to log in again. What is the likely cause?', ['The database is down', 'Sessions are stored in server A memory', 'TLS is misconfigured', 'The CDN is stale'], 1, 'In-memory sessions are not shared. Use a shared store (Redis) or signed tokens.'],
    ['Why run at least two instances behind a load balancer even at low traffic?', ['To make benchmarks faster', 'So a single instance failure or deploy does not cause downtime', 'Because load balancers need two', 'To double the database capacity'], 1, 'Redundancy gives availability and allows rolling deploys.'],
  ],
  'auto-scaling': [
    ['Why is scaling on CPU alone often a poor signal for a queue worker?', ['CPU is not measurable', 'Backlog and age of the oldest message reflect demand more directly', 'Workers never use CPU', 'Queues cannot scale'], 1, 'Queue depth or message age measures unmet work; CPU may stay low while the backlog grows.'],
    ['What is a cooldown period for?', ['To save money on logs', 'To stop rapid scale-in/scale-out flapping', 'To warm the cache', 'To rotate secrets'], 1, 'Without it, metrics noise causes instances to be added and removed repeatedly.'],
  ],
  cdn: [
    ['Which content is the best candidate for long CDN caching?', ['Personalised dashboards', 'Versioned static assets like app.3f9a.js', 'Payment API responses', 'Login responses'], 1, 'Hashed file names never change content, so they can be cached for a year.'],
    ['How do you ship a new version of a CDN-cached asset immediately?', ['Wait for the TTL', 'Change the file name (cache busting) or purge', 'Restart the origin', 'Lower the DNS TTL'], 1, 'A new URL is a new cache key; purge is the manual alternative.'],
  ],
  'redis-cache': [
    ['In cache-aside, who loads data into the cache on a miss?', ['The cache itself', 'The application', 'The database', 'The load balancer'], 1, 'The app checks the cache, falls back to the DB, then writes the result into the cache.'],
    ['What is the main risk of a very long TTL?', ['Memory never used', 'Serving stale data', 'Slower reads', 'Key collisions'], 1, 'Longer TTL means higher hit rate but a larger staleness window.'],
  ],
  'rate-limiting': [
    ['Where should a public API enforce rate limits first?', ['Inside each database query', 'At the edge or gateway, before expensive work', 'Only in the client app', 'After business logic'], 1, 'Reject early so abusive traffic never reaches costly resources.'],
    ['Which response tells a client when to retry?', ['HTTP 500 with a body', 'HTTP 429 with a Retry-After header', 'HTTP 200 with an error code', 'HTTP 301'], 1, '429 Too Many Requests plus Retry-After is the standard signal.'],
  ],
  queues: [
    ['What is the main benefit of putting a queue between a web request and slow work?', ['Lower storage cost', 'The request returns fast and the work absorbs bursts', 'It guarantees exactly-once', 'It removes the need for retries'], 1, 'Queues decouple producer and consumer speed and smooth spikes.'],
    ['A consumer crashes mid-job. What makes the job safe to re-deliver?', ['Making the handler idempotent', 'Deleting the queue', 'Increasing the TTL', 'Using bigger messages'], 0, 'At-least-once delivery means duplicates happen; handlers must tolerate them.'],
  ],
  indexes: [
    ['What is the cost of adding many indexes to a table?', ['Slower reads', 'Slower writes and more storage', 'Weaker consistency', 'No cost'], 1, 'Every insert/update must also maintain each index.'],
    ['A query uses WHERE LOWER(email) = ?. Why might a plain index on email not help?', ['Indexes ignore text', 'The function on the column prevents using the index', 'Email is too long', 'Indexes only work on numbers'], 1, 'Wrapping the column in a function defeats the index unless you index the expression.'],
  ],
  'connection-pooling': [
    ['Why is opening a new DB connection per request expensive?', ['It uses encryption only', 'TCP/TLS/auth setup costs time and the DB has a connection limit', 'It disables caching', 'It locks tables'], 1, 'Setup latency and per-connection server memory add up; pooling reuses them.'],
    ['What symptom suggests the pool is too small?', ['Requests wait to acquire a connection while the DB is idle', 'The DB CPU is at 100%', 'Disk is full', 'DNS fails'], 0, 'Waiting on the pool with an idle database means demand exceeds pool size.'],
  ],
  replication: [
    ['What is replication lag?', ['Time to start a replica', 'Delay before a write on the primary becomes visible on a replica', 'Query planning time', 'Backup duration'], 1, 'Async replicas trail the primary; reads from them can be stale.'],
    ['Which read should NOT go to an async replica?', ['A public product listing', 'Reading your own just-saved profile edit', 'A trending list', 'A blog post'], 1, 'Read-your-writes needs the primary or a session-pinned/caught-up replica.'],
  ],
  sharding: [
    ['What makes a bad shard key?', ['High cardinality', 'A value where one key (a celebrity user) receives most traffic', 'An evenly distributed id', 'A hashed user id'], 1, 'Hot keys overload one shard while others idle.'],
    ['What becomes hard after sharding?', ['Single-row lookups by key', 'Cross-shard joins and transactions', 'Adding disks', 'Backups of one shard'], 1, 'Operations spanning shards need application logic or distributed transactions.'],
  ],
  pagination: [
    ['Why does OFFSET 1000000 get slow?', ['The DB must scan and discard a million rows first', 'Offsets are not supported', 'It locks the table', 'It disables indexes'], 0, 'Deep offsets read and throw away rows. Keyset (cursor) pagination avoids it.'],
    ['What does keyset pagination use to fetch the next page?', ['A page number', 'The last seen sort key, e.g. WHERE id < ?', 'A random token', 'The row count'], 1, 'It seeks directly using an index on the last key from the previous page.'],
  ],
  'backup-failover': [
    ['Which statement about backups is most accurate?', ['A backup is proven only when a restore has been tested', 'Backups never fail', 'Replication replaces backups', 'Backups need no monitoring'], 0, 'Untested backups are hope. Replicas also copy accidental deletes, so they are not backups.'],
    ['What does RPO measure?', ['How long recovery takes', 'How much data loss, in time, is acceptable', 'Number of replicas', 'Server uptime'], 1, 'Recovery Point Objective is the maximum tolerated data loss window; RTO is recovery time.'],
  ],
  'health-checks': [
    ['What should a readiness check report?', ['That the process exists', 'That the instance can serve traffic right now (deps warmed, not draining)', 'The CPU count', 'The build number'], 1, 'Readiness gates traffic; liveness only says restart me if I am wedged.'],
    ['Why can a health check that calls the database cause an outage?', ['It makes DNS slower', 'A DB blip marks every instance unhealthy at once and removes all capacity', 'It encrypts too much', 'It uses extra disk'], 1, 'Deep checks on shared dependencies can cause correlated failure.'],
  ],
  'timeouts-retries': [
    ['Why add jitter to retry backoff?', ['To shorten delays', 'To stop clients retrying in synchronized waves', 'To skip failures', 'To raise priority'], 1, 'Randomization spreads load so recovery is not hit by a thundering herd.'],
    ['Which calls are safe to retry automatically?', ['Any POST', 'Idempotent operations or ones with idempotency keys', 'Only deletes', 'None'], 1, 'Retrying a non-idempotent call can duplicate effects such as double charges.'],
  ],
  'circuit-breaker': [
    ['What does an open circuit breaker do?', ['Retries faster', 'Fails calls fast without hitting the unhealthy dependency', 'Restarts the service', 'Doubles timeouts'], 1, 'It sheds load from a failing dependency and gives it room to recover.'],
    ['What is the purpose of the half-open state?', ['Permanent block', 'Probe with a few requests to see if the dependency recovered', 'Log rotation', 'Warm caches'], 1, 'A small trial decides whether to close the circuit or open it again.'],
  ],
  monitoring: [
    ['Which are the four golden signals?', ['CPU, RAM, disk, network', 'Latency, traffic, errors, saturation', 'Logs, metrics, traces, events', 'Uptime, cost, users, bugs'], 1, 'Google SRE: latency, traffic, errors, saturation.'],
    ['Why alert on symptoms (error rate) rather than causes (CPU high)?', ['Causes never matter', 'Symptoms reflect user pain and cut noisy, non-actionable pages', 'CPU cannot be measured', 'It is cheaper'], 1, 'Page on user impact; use cause metrics for diagnosis.'],
  ],
  'load-testing': [
    ['Why look at p99 latency rather than the average?', ['Averages are faster to compute', 'Averages hide the slow tail that real users hit', 'p99 is always lower', 'Averages are illegal'], 1, 'A few very slow requests barely move the mean but ruin experience.'],
    ['What is coordinated omission?', ['Load generator pausing when the server stalls, hiding the true delay', 'Skipping tests', 'Testing two services', 'Merging logs'], 0, 'If the tool waits for slow replies before sending more, it under-reports latency.'],
  ],
  'graceful-degradation': [
    ['Recommendations service is down. What is graceful degradation?', ['Show an error page', 'Show the page with a generic or cached list instead', 'Take down checkout too', 'Retry forever'], 1, 'Non-critical features fail soft so the core journey keeps working.'],
    ['What should be decided in advance for degradation?', ['Which features are essential vs optional', 'The logo colour', 'Team names', 'Commit style'], 0, 'Tiering features lets you shed optional ones under stress.'],
  ],
  dns: [
    ['Why is lowering DNS TTL before a migration useful?', ['It speeds up DNS servers', 'Clients pick up the new address sooner', 'It encrypts queries', 'It removes caching'], 1, 'Short TTL shrinks how long old answers stay cached.'],
    ['Which record maps a name to another name?', ['A', 'CNAME', 'MX', 'TXT'], 1, 'CNAME is an alias to another hostname.'],
  ],
  'api-gateway': [
    ['Which concern is a natural fit for an API gateway?', ['Business rules for pricing', 'Authentication, rate limiting and routing', 'Database indexing', 'UI rendering'], 1, 'Cross-cutting edge concerns belong at the gateway.'],
    ['What is the danger of putting business logic in the gateway?', ['It becomes a coupled bottleneck every team must change', 'It is too fast', 'It breaks DNS', 'It removes auth'], 0, 'A smart gateway turns into a distributed monolith choke point.'],
  ],
  'cap-theorem': [
    ['During a network partition, a CP system will…', ['Accept all writes on both sides', 'Refuse some requests to stay consistent', 'Ignore the partition', 'Lose data silently'], 1, 'CP chooses consistency over availability when partitioned.'],
    ['Is a single-node database subject to CAP trade-offs?', ['Yes, always', 'Partitions are not possible inside one node, so the trade-off does not apply in the same way', 'Only for NoSQL', 'Only with replicas disabled'], 1, 'CAP is about partitions between nodes.'],
  ],
  cqrs: [
    ['What does CQRS separate?', ['Frontend and backend', 'The write model (commands) from the read model (queries)', 'Dev and prod', 'Two databases always'], 1, 'Different shapes for writing and reading let each be optimised.'],
    ['What new problem does CQRS with a separate read store introduce?', ['No reads', 'Eventual consistency between write and read sides', 'No commands', 'More SQL'], 1, 'Read models are updated asynchronously and can lag.'],
  ],
  idempotency: [
    ['How does an idempotency key protect a payment API?', ['It encrypts the card', 'Repeated requests with the same key return the first result instead of charging again', 'It speeds up payments', 'It logs the user in'], 1, 'The server stores the outcome by key and replays it.'],
    ['Which HTTP method is idempotent by definition?', ['POST', 'PUT', 'PATCH always', 'CONNECT'], 1, 'PUT sets state to a value; repeating it leaves the same result.'],
  ],
  bulkheads: [
    ['What does a bulkhead protect against?', ['Typos', 'One slow dependency exhausting shared threads or connections for everything', 'Disk errors', 'DNS loss'], 1, 'Isolated pools confine the blast radius.'],
    ['Which implements a bulkhead?', ['One global thread pool', 'Separate connection pools per downstream service', 'A single queue', 'More retries'], 1, 'Per-dependency pools stop one failure from consuming all capacity.'],
  ],
  deployments: [
    ['What is a canary release?', ['Deploying to everyone at once', 'Sending a small share of traffic to the new version and watching metrics', 'A rollback', 'A database backup'], 1, 'It limits risk by exposing a few users first.'],
    ['Why is blue-green rollback fast?', ['It rebuilds the app', 'The old environment is still running; you switch traffic back', 'It restores backups', 'It uses canaries'], 1, 'Traffic is flipped between two full environments.'],
  ],
  tracing: [
    ['What links spans across services in a distributed trace?', ['A shared trace ID propagated in headers', 'The server clock', 'The log level', 'The database'], 0, 'Context propagation (e.g. traceparent) stitches spans together.'],
    ['Why sample traces?', ['Traces are illegal at scale', 'Recording every request is costly; sampling keeps cost bounded', 'Sampling makes them accurate', 'To hide errors'], 1, 'Head or tail sampling balances cost with visibility.'],
  ],
  'event-driven': [
    ['What is a key benefit of event-driven integration?', ['Simpler debugging', 'Producers do not need to know their consumers', 'Strong consistency', 'No schema needed'], 1, 'Loose coupling: new consumers can subscribe without changing the producer.'],
    ['What is a downside?', ['Harder to trace end-to-end flow and reason about ordering', 'It needs HTTP', 'Cannot scale', 'No retries'], 0, 'Asynchronous flows are harder to follow and debug.'],
  ],
  'multi-region': [
    ['Why is active-active multi-region hard for writes?', ['Networks are free', 'Conflicting concurrent writes in different regions must be resolved', 'Regions share a disk', 'DNS blocks it'], 1, 'Cross-region latency and conflicts require careful design.'],
    ['What is the typical reason to add a second region?', ['Prettier dashboards', 'Survive a regional outage and reduce latency for distant users', 'Smaller bills', 'Fewer deploys'], 1, 'Resilience and locality.'],
  ],
  'service-mesh': [
    ['What does a sidecar proxy in a mesh handle?', ['Business logic', 'mTLS, retries and telemetry between services', 'Database storage', 'Static files'], 1, 'The mesh moves networking concerns out of app code.'],
    ['What is a cost of adopting a service mesh?', ['Operational complexity and extra latency/resources', 'No observability', 'Loss of TLS', 'Fewer services'], 0, 'It adds moving parts and proxies on every hop.'],
  ],
  saga: [
    ['How does a saga handle a failure in step 3 of 5?', ['Rolls back with a DB transaction', 'Runs compensating actions for the completed steps', 'Ignores it', 'Restarts from step 1 forever'], 1, 'Each step has an undo (e.g. refund) executed in reverse.'],
    ['Why must saga steps and compensations be idempotent?', ['For style', 'Messages can be redelivered and compensation may be retried', 'To avoid queues', 'To skip logging'], 1, 'At-least-once delivery means repeats happen.'],
  ],
  'leader-election': [
    ['What problem does leader election prevent?', ['Slow DNS', 'Two nodes both acting as the single writer (split brain)', 'Large logs', 'Cold caches'], 1, 'Only one node should perform exclusive duties at a time.'],
    ['What makes a lease-based leader safe?', ['It never expires', 'Expiry plus fencing tokens so a stale leader cannot write', 'Many leaders', 'Manual failover'], 1, 'A paused old leader must be rejected by the resource.'],
  ],
  'bloom-filters': [
    ['A Bloom filter says "not present". What is true?', ['Might be a false negative', 'The item is definitely not in the set', 'Probably present', 'Unknown'], 1, 'Bloom filters have no false negatives, only false positives.'],
    ['What can you NOT do with a basic Bloom filter?', ['Add items', 'Delete items', 'Test membership', 'Merge by OR'], 1, 'Standard filters cannot remove items; counting variants can.'],
  ],
};
