export const MORE5 = [
  {
    id: 'secrets', n: 61, cat: 'architecture', icon: '🗝️', title: 'Secrets management',
    tagline: 'Keep passwords and keys out of code, logs and screenshots.',
    problem: "A developer commits a database password to Git. Bots find it within minutes, and rotating it means redeploying every service that copied it into a config file.",
    idea: [
      "A **secret** is any credential: passwords, API keys, tokens, private keys. Never store them in source code, container images or plain environment files. Keep them in a **secrets manager** (HashiCorp Vault, AWS Secrets Manager, GCP Secret Manager) that encrypts at rest, controls access with **least-privilege policies** and writes an **audit log** of every read.",
      "Applications fetch secrets at startup or on demand using their **workload identity** (an IAM role or Kubernetes service account), so no bootstrap password is needed. Better still, use **dynamic secrets**: Vault creates a database user valid for one hour, so a leak expires by itself. Support **rotation** without downtime by accepting the old and new value during an overlap.",
      "Add layers: **envelope encryption** (a KMS master key wraps per-record data keys), secret scanning in CI and pre-commit hooks, redaction in logs, and short-lived tokens everywhere. If a secret leaks, **assume compromise**: rotate first, investigate second.",
    ],
    steps: [
      { t: 'Store centrally', d: 'Encrypted, versioned, access-controlled.' },
      { t: 'Authenticate by identity', d: 'The workload proves who it is; no shared password.' },
      { t: 'Fetch and cache briefly', d: 'In memory only, never written to disk or logs.' },
      { t: 'Rotate and audit', d: 'Short lifetimes, overlap windows, read logs.' },
    ],
    tryIt: ['Commit a secret to the repo and see how fast it is found.', 'Move it to a manager and compare exposure.', 'Switch to dynamic secrets and shorten the lifetime.', 'Leak a secret and compare time-to-safe for static vs dynamic.'],
    terms: [{ t: 'Dynamic secret', d: 'A credential created on demand with a short life.' }, { t: 'Envelope encryption', d: 'Encrypting data with a data key that a master key protects.' }, { t: 'Rotation', d: 'Replacing a credential on a schedule or after exposure.' }],
    use: ['Database and API credentials.', 'TLS private keys and signing keys.', 'Third-party tokens.'],
    watch: ['Secrets in logs, crash dumps and error pages.', 'Rotation that needs a redeploy is rotation nobody does.', 'Broad read policies defeat the purpose.'],
    code: { title: 'Read a secret by workload identity (AWS, Node.js)', lang: 'js', src: `import { SecretsManagerClient, GetSecretValueCommand } from '@aws-sdk/client-secrets-manager';

const sm = new SecretsManagerClient({});          // credentials come from the pod/task IAM role
let cache;                                        // in memory only, re-read after 5 minutes

export async function dbPassword() {
  if (cache && Date.now() - cache.at < 5 * 60_000) return cache.value;
  const out = await sm.send(new GetSecretValueCommand({ SecretId: 'prod/orders/db' }));
  cache = { value: JSON.parse(out.SecretString).password, at: Date.now() };
  return cache.value;                             // never log this
}` },
    real: 'Vault popularised dynamic secrets; GitHub scans pushes for known token formats; the 2022 CircleCI incident showed why every exposed secret must be rotated at once.',
    quiz: { q: 'Why are dynamic, short-lived secrets safer than static ones?', options: ['A leaked credential soon stops working', 'They are encrypted, so a leaked one cannot be read', 'They are shared by all services, so there are fewer to leak'], answer: 0, why: 'The exposure window is bounded by the lifetime, so a leak stops being useful quickly.', notes: ['', 'The app needs the plain value, so a leak still exposes something usable.', 'Dynamic secrets are usually issued per client, not shared.'] },
  },
  {
    id: 'disaster-recovery', n: 62, cat: 'reliability', icon: '🌪️', title: 'Disaster recovery: RPO & RTO',
    tagline: 'Decide how much data you can lose and how long you can be down.',
    problem: "A region goes offline, or someone runs `DROP TABLE` in production. The business asks two questions: how much data did we lose, and when will we be back? Nobody has an answer.",
    idea: [
      "**RPO** (recovery point objective) is the maximum acceptable **data loss**, measured in time: an RPO of 5 minutes means you may lose the last 5 minutes. **RTO** (recovery time objective) is the maximum acceptable **downtime**. Smaller numbers cost far more, so set them per system from business impact, not from habit.",
      "Four common strategies, cheapest to most expensive: **backup and restore** (RPO hours, RTO hours), **pilot light** (core data replicated, servers off), **warm standby** (scaled-down copy running), and **active-active** multi-region (lesson 30; RPO and RTO near zero). Backups protect against deletion and corruption; replication protects against hardware and region loss, but replicates mistakes too.",
      "A plan you have never run is a hope. Automate the infrastructure (lesson 79 style IaC), keep **immutable, off-account backups**, test restores on a schedule, run **game days** (lesson 39), and write a **runbook**. Measure real RTO during exercises, not the one on the slide.",
    ],
    steps: [
      { t: 'Classify systems', d: 'Business impact sets the RPO and RTO.' },
      { t: 'Pick a strategy', d: 'Backup, pilot light, warm standby or active-active.' },
      { t: 'Automate recovery', d: 'Infrastructure as code and scripted failover.' },
      { t: 'Test regularly', d: 'Restore drills and game days; record real numbers.' },
    ],
    tryIt: ['Choose RPO 1 hour and RTO 4 hours: see the cheapest fit.', 'Tighten both to minutes and watch cost jump.', 'Trigger a regional disaster and read the outcome per strategy.', 'Simulate a bad deploy that deletes data: which strategies help?'],
    terms: [{ t: 'RPO', d: 'Maximum tolerable data loss, as time.' }, { t: 'RTO', d: 'Maximum tolerable downtime.' }, { t: 'Runbook', d: 'Step-by-step recovery instructions.' }],
    use: ['Setting targets with the business.', 'Choosing backup and replication tiers.', 'Compliance and audit evidence.'],
    watch: ['Untested backups often fail to restore.', 'Replication copies corruption and deletes.', 'Dependencies (DNS, auth) can block recovery.'],
    code: { title: 'Cross-region backup with immutability (Terraform)', lang: 'hcl', src: `resource "aws_backup_vault" "dr" {
  name     = "orders-dr"
  provider = aws.eu_west_1                       # different region from production
}
resource "aws_backup_vault_lock_configuration" "dr" {
  provider            = aws.eu_west_1
  backup_vault_name   = aws_backup_vault.dr.name
  min_retention_days  = 30                       # no backup can be deleted before this
  changeable_for_days = 3                        # compliance mode: permanent after 3 days, even for root
}
resource "aws_backup_plan" "orders" {
  name = "orders"
  rule {
    rule_name         = "hourly"                 # the shortest schedule; use PITR for minutes
    target_vault_name = aws_backup_vault.prod.name
    schedule          = "cron(0 * * * ? *)"
    copy_action { destination_vault_arn = aws_backup_vault.dr.arn }
  }
}` },
    real: 'AWS documents the four DR strategies; GitLab’s 2017 database deletion found that five backup methods had silently failed, which is why restore tests matter.',
    quiz: { q: 'What does an RPO of 15 minutes mean?', options: ['You may lose up to 15 minutes of data', 'The service must be back within 15 minutes', 'A backup must finish within 15 minutes'], answer: 0, why: 'RPO measures acceptable data loss as a time window before the failure.', notes: ['', 'That is the RTO, the recovery time objective.', 'What matters is how old the newest copy is, not how long it takes to make.'] },
  },
  {
    id: 'sql-vs-nosql', n: 63, cat: 'database', icon: '⚖️', title: 'SQL vs NoSQL: choosing a store',
    tagline: 'Pick the data model that fits the access pattern, not the trend.',
    problem: "A team picks a document database because it is \"web scale\", then spends a year hand-writing joins and fighting inconsistent data. Another forces everything into SQL and cannot handle a firehose of sensor readings.",
    idea: [
      "**Relational (SQL)** databases give a schema enforced on write, flexible **joins**, constraints and strong **ACID transactions** (lesson 41). They are the right default for most business data, and Postgres scales a long way with indexes (lesson 9), replicas (lesson 11) and sharding when needed.",
      "NoSQL is a family, each optimised for one access pattern. **Key-value** (Redis, DynamoDB): fastest lookups by key. **Document** (MongoDB): nested, self-contained records with varied shape. **Wide-column** (Cassandra): huge write volume, queries designed up front. **Graph** (Neo4j): relationships and traversals. **Time-series** (Timescale, InfluxDB): metrics and sensor data. **Search** (Elasticsearch, lesson 36) for text relevance.",
      "Decide by questions: what are the **access patterns**, how much **consistency** do you need (lesson 23), how big will it be, and how will you query it tomorrow? NoSQL often means **denormalising** and designing around queries; you give up ad-hoc joins. Many systems use **polyglot persistence**: SQL as the source of truth, with Redis, search and analytics stores fed from it (lesson 49).",
    ],
    steps: [
      { t: 'List access patterns', d: 'Reads, writes, joins, scale.' },
      { t: 'Pick consistency needs', d: 'Transactions or eventual is fine?' },
      { t: 'Match the model', d: 'Relational, key-value, document, wide-column, graph.' },
      { t: 'Combine', d: 'One source of truth, specialised copies.' },
    ],
    tryIt: ['Choose a workload and see the recommended stores.', 'Raise write volume and watch SQL fit weaken.', 'Require multi-row transactions and see NoSQL options shrink.', 'Add relationship-heavy queries and note the graph fit.'],
    terms: [{ t: 'Denormalisation', d: 'Duplicating data so a query needs no join.' }, { t: 'Polyglot persistence', d: 'Using several database types, each for its strength.' }, { t: 'Access pattern', d: 'How data will be read and written.' }],
    use: ['Choosing a database for a new service.', 'Splitting workloads across stores.', 'Migration planning.'],
    watch: ['Choosing for hype, not requirements.', 'Too many databases multiplies operational cost.', 'Schemaless still has a schema; it just lives in code.'],
    code: { title: 'Same data, two shapes (SQL vs DynamoDB)', lang: 'js', src: `// SQL: normalised, join at read time, transactional
// SELECT o.id, o.total, c.name FROM orders o JOIN customers c ON c.id = o.customer_id WHERE o.id = $1;

// DynamoDB: designed around the query "get an order and its items" in ONE read
await ddb.put({ TableName: 'shop', Item: {
  pk: 'ORDER#1001', sk: 'META',  total: 59.9, customerName: 'Asha',     // duplicated on purpose
}});
await ddb.put({ TableName: 'shop', Item: { pk: 'ORDER#1001', sk: 'ITEM#1', sku: 'tee-m', qty: 2 } });
const order = await ddb.query({ TableName: 'shop', KeyConditionExpression: 'pk = :p',
  ExpressionAttributeValues: { ':p': 'ORDER#1001' } });                // one partition, one round trip` },
    real: 'Amazon runs DynamoDB for shopping-cart scale while Postgres still backs countless business systems; Discord moved messages from MongoDB to Cassandra and later ScyllaDB as access patterns grew.',
    quiz: { q: 'What should drive the choice between SQL and NoSQL?', options: ['Access patterns, consistency needs and scale', 'Data size: SQL for small data, NoSQL for big data', 'Whether the data has relationships, since NoSQL cannot store them'], answer: 0, why: 'Each model optimises for specific query shapes and consistency trade-offs.', notes: ['', 'Relational databases handle terabytes well. Size alone does not decide it.', 'NoSQL can store them by embedding or by reference. How you query them matters more.'] },
  },
  {
    id: 'clocks', n: 64, cat: 'architecture', icon: '⏱️', title: 'Clocks & ordering',
    tagline: 'In a distributed system, "which happened first?" has no easy answer.',
    problem: "Two servers each save an edit. Server B's clock runs 80 ms ahead, so its older edit looks newer and overwrites the real latest change. Using wall-clock time lost data.",
    idea: [
      "Physical clocks **drift** and jump (NTP corrections, leap seconds), so timestamps from different machines cannot be compared safely. What usually matters is **causality**: did A influence B? That is captured by **logical clocks**.",
      "A **Lamport clock** is a counter: increment on each event, and on receiving a message set it to max(local, received) + 1. It orders events consistently with causality but cannot tell concurrent events apart. **Vector clocks** keep one counter per node, so you can tell \"A happened before B\" from \"A and B are concurrent\" (a conflict to resolve). **Hybrid logical clocks** combine wall time and a counter, giving readable, monotonic timestamps (CockroachDB).",
      "Google **Spanner** takes the opposite route: **TrueTime** exposes clock uncertainty and waits it out before committing, achieving global ordering. For most systems: never rely on wall-clock **last-write-wins** for important data, use monotonic clocks for durations, version rows (lesson 41), and use sequence numbers or consensus (lesson 43) when order must be exact.",
    ],
    steps: [
      { t: 'Event happens', d: 'Increment the local counter.' },
      { t: 'Send a message', d: 'Attach the clock value.' },
      { t: 'Receive', d: 'Merge: take max, then advance.' },
      { t: 'Compare', d: 'Before, after or concurrent?' },
    ],
    tryIt: ['Skew server B\'s clock and watch last-write-wins pick the wrong edit.', 'Switch to vector clocks: the real conflict is detected.', 'Switch to a single sequencer and see every replica agree on one order.', 'Remove skew and see wall clocks agree again.'],
    terms: [{ t: 'Happens-before', d: 'A causal relationship between events.' }, { t: 'Vector clock', d: 'A per-node counter vector that detects concurrency.' }, { t: 'Clock skew', d: 'Difference between two machines\' clocks.' }],
    use: ['Conflict detection in replicated stores.', 'Ordering events and logs.', 'Cache and version validation.'],
    watch: ['Wall-clock last-write-wins silently loses data.', 'Use monotonic clocks to measure elapsed time.', 'Vector clocks grow with node count.'],
    code: { title: 'Lamport and vector clocks (JS)', lang: 'js', src: `// Lamport: one counter
let L = 0;
const tick = () => ++L;                                  // local event
const send = () => ({ ts: ++L });                        // attach to the message
const recv = (msg) => { L = Math.max(L, msg.ts) + 1; };  // merge on receive

// Vector clock: one counter per node
const vc = (n) => Object.fromEntries(Array.from({ length: n }, (_, i) => [i, 0]));
export const bump = (v, i) => ({ ...v, [i]: v[i] + 1 });
export const merge = (a, b, i) => bump(Object.fromEntries(Object.keys(a).map((k) => [k, Math.max(a[k], b[k])])), i);
export function compare(a, b) {                          // 'before' | 'after' | 'equal' | 'concurrent'
  const keys = Object.keys(a);
  const le = keys.every((k) => a[k] <= b[k]), ge = keys.every((k) => a[k] >= b[k]);
  return le && ge ? 'equal' : le ? 'before' : ge ? 'after' : 'concurrent';
}` },
    real: 'Amazon Dynamo used vector clocks; Cassandra’s last-write-wins relies on timestamps, a known data-loss risk; Spanner uses atomic clocks and GPS; CockroachDB uses hybrid logical clocks.',
    quiz: { q: 'What can a vector clock detect that a Lamport clock cannot?', options: ['That two events were concurrent', 'Which of two events happened first in real time', 'That a message between two nodes was lost'], answer: 0, why: 'Per-node counters reveal when neither event causally precedes the other.', notes: ['', 'No logical clock measures real time.', 'Neither clock tracks delivery. Lost messages need sequence numbers or acknowledgements.'] },
  },
  {
    id: 'observability', n: 65, cat: 'reliability', icon: '🔭', title: 'Observability: logs, metrics & traces',
    tagline: 'Ask new questions about a running system without shipping new code.',
    problem: "Checkout is slow for some users. CPU graphs look fine, logs show thousands of lines, and nobody can tell which service, customer or deploy is responsible.",
    idea: [
      "**Monitoring** (lesson 18) answers known questions with alerts. **Observability** lets you explore unknown ones from the data a system emits, built on three signals. **Metrics** are cheap numeric time series (rates, errors, latency percentiles) for dashboards and alerts. **Logs** are detailed event records, best as **structured JSON** with a request id. **Traces** (lesson 28) follow one request across services.",
      "Their power is in **correlation**: the trace id appears in every log line and links to the metric spike. Use **high-cardinality** attributes (user id, build version, tenant) on events so you can slice by anything, but keep metric labels low-cardinality, since every distinct label combination creates a new time series and a cost explosion.",
      "Instrument with **OpenTelemetry** (vendor-neutral), define **SLOs** (lesson 44) to decide what deserves an alert, **sample** traces (keep errors and slow ones), set **retention** and budgets, and scrub personal data. Aim for the **golden signals**: latency, traffic, errors and saturation.",
    ],
    steps: [
      { t: 'Instrument', d: 'Emit metrics, structured logs and spans.' },
      { t: 'Correlate', d: 'Share trace and request ids across all three.' },
      { t: 'Alert on symptoms', d: 'SLO burn and user-facing errors.' },
      { t: 'Investigate', d: 'Slice by version, region, tenant to find the cause.' },
    ],
    tryIt: ['Spot the problem with only a CPU metric.', 'Add logs, then traces, and watch the culprit appear.', 'Raise label cardinality and see metric cost explode.', 'Lower trace sampling and decide which requests you still need to keep.'],
    terms: [{ t: 'Cardinality', d: 'The number of distinct values a label or field can take.' }, { t: 'Golden signals', d: 'Latency, traffic, errors, saturation.' }, { t: 'Sampling', d: 'Keeping only a subset of traces to control cost.' }],
    use: ['Debugging production incidents.', 'Capacity and performance work.', 'Release verification.'],
    watch: ['High-cardinality metric labels are expensive.', 'Unstructured logs are hard to query.', 'Collecting everything forever is unaffordable.'],
    code: { title: 'Structured log with trace correlation (Node.js, pino)', lang: 'js', src: `import pino from 'pino';
import { trace } from '@opentelemetry/api';
const log = pino();

export function requestLogger(req, res, next) {
  const start = process.hrtime.bigint();
  const span = trace.getActiveSpan()?.spanContext();   // read while the request context is active
  res.on('finish', () => {
    log.info({
      msg: 'request', method: req.method, route: req.route?.path, status: res.statusCode,
      ms: Number(process.hrtime.bigint() - start) / 1e6,
      traceId: span?.traceId, userId: req.user?.id, build: process.env.GIT_SHA,   // slice by anything
    });
  });
  next();
}` },
    real: 'Honeycomb popularised the term for event-based debugging; OpenTelemetry is the CNCF standard; Grafana, Datadog and Prometheus cover the metrics side.',
    quiz: { q: 'Why keep metric labels low-cardinality?', options: ['Each unique label combination becomes its own time series', 'Long label values make every scrape slower to parse', 'Metrics with many labels cannot be aggregated later'], answer: 0, why: 'Series count multiplies with label values, so unbounded labels like user id explode storage and queries.', notes: ['', 'Length is a small cost. The number of different values is the problem.', 'They can be summed over any label. The cost is storing all the series.'] },
  },
  {
    id: 'crdt-offline', n: 66, cat: 'architecture', icon: '📴', title: 'CRDTs & offline-first',
    tagline: 'Let people edit offline and merge without a central referee.',
    problem: "Two people edit the same shared list on a plane and on a train. When both reconnect, last-write-wins throws away one person's work, and a server round trip for every keystroke feels sluggish.",
    idea: [
      "**Offline-first** apps keep a local copy, apply changes immediately (**optimistic UI**), queue them, and **sync** when a connection returns. The hard part is **conflicts**: concurrent edits to the same data on different devices.",
      "A **CRDT** (conflict-free replicated data type) is built so replicas can merge in any order and always converge, with no coordination. A **G-counter** keeps one count per replica and merges with max; a **PN-counter** adds decrements; an **OR-Set** handles add/remove; sequence CRDTs (RGA, Yjs, Automerge) power collaborative text. Merge must be **commutative, associative and idempotent**.",
      "Alternatives: **operational transformation** (Google Docs) uses a server to order operations; **last-write-wins** is simplest but lossy (lesson 64). CRDTs trade extra metadata and memory (tombstones) for availability, matching AP choices in CAP (lesson 23). Sync should use version vectors or deltas, retry with idempotency (lesson 25), and give users visible status.",
    ],
    steps: [
      { t: 'Write locally', d: 'Instant, works with no network.' },
      { t: 'Queue operations', d: 'Stored durably on the device.' },
      { t: 'Exchange state', d: 'Peers or server send deltas.' },
      { t: 'Merge deterministically', d: 'All replicas converge to the same result.' },
    ],
    tryIt: ['Go offline on both devices and add items.', 'Reconnect with last-write-wins: one edit is lost.', 'Switch to a CRDT set: both edits survive.', 'Watch the G-counter: each phone counts its own edits and the total is their sum.'],
    terms: [{ t: 'CRDT', d: 'A data type whose replicas always merge to the same state.' }, { t: 'Optimistic UI', d: 'Showing the result before the server confirms.' }, { t: 'Tombstone', d: 'A marker for a deleted item so deletes merge correctly.' }],
    use: ['Collaborative editors.', 'Mobile apps with poor connectivity.', 'Multi-region active-active data.'],
    watch: ['Metadata and tombstones grow over time.', 'Not every business rule is mergeable.', 'Users need clear sync and conflict feedback.'],
    code: { title: 'G-counter and OR-set merge (JS)', lang: 'js', src: `// G-counter: each replica only increments its own slot
export const inc = (c, id) => ({ ...c, [id]: (c[id] ?? 0) + 1 });
export const merge = (a, b) => Object.fromEntries(
  [...new Set([...Object.keys(a), ...Object.keys(b)])].map((k) => [k, Math.max(a[k] ?? 0, b[k] ?? 0)]));
export const value = (c) => Object.values(c).reduce((s, n) => s + n, 0);

// OR-set: add wins over a concurrent remove of an older tag
export const add = (s, x, tag) => ({ ...s, adds: [...s.adds, [x, tag]] });
export const remove = (s, x) => ({ ...s, removed: [...s.removed, ...s.adds.filter(([v]) => v === x).map(([, t]) => t)] });
export const items = (s) => [...new Set(s.adds.filter(([, t]) => !s.removed.includes(t)).map(([v]) => v))];
export const mergeSet = (a, b) => ({
  adds: [...new Map([...a.adds, ...b.adds].map(([v, tag]) => [tag, [v, tag]])).values()],   // tags are unique
  removed: [...new Set([...a.removed, ...b.removed])],
});` },
    real: 'Figma borrows ideas from CRDTs, with a server that decides the order; Yjs and Automerge power collaborative editors; Riak and Redis Enterprise offer CRDT data types; Apple Notes syncs offline edits similarly.',
    quiz: { q: 'What property lets CRDT replicas merge in any order and still agree?', options: ['Merging is commutative, associative and idempotent', 'Every update carries a synchronised timestamp', 'One replica is chosen to decide the final order'], answer: 0, why: 'Those algebraic properties make the result independent of message order and duplicates.', notes: ['', 'CRDTs do not need clocks that agree, and offline devices cannot guarantee that.', 'Then replicas could not merge on their own while offline.'] },
  },
  {
    id: 'kubernetes-internals', n: 67, cat: 'scale', icon: '☸️', title: 'Kubernetes internals',
    tagline: 'A control loop that keeps reality matching what you declared.',
    problem: "You tell Kubernetes you want 5 replicas. A node dies and replicas vanish, yet minutes later 5 are running again. Nobody ran a command. How?",
    idea: [
      "Kubernetes is built on **declarative state and control loops**. You submit desired state (a Deployment with 5 replicas) to the **API server**, which stores it in **etcd** (a Raft-backed store, lesson 43). **Controllers** continuously compare *desired* with *actual* and act to reduce the difference: the ReplicaSet controller creates missing pods.",
      "The **scheduler** assigns unscheduled pods to nodes by filtering (resources, taints, affinity) and scoring. On each node, the **kubelet** starts containers through the runtime, runs probes (lesson 15) and reports status; **kube-proxy** or the CNI programs networking so a **Service** gives a set of pods one stable virtual IP and spreads traffic across them (lesson 2).",
      "Everything talks to the API server, and everything is **eventually consistent**: watches stream changes, controllers retry. This pattern lets you extend the platform with **operators** and CRDs: encode operational knowledge as a controller. Autoscalers (lesson 4) are controllers too. Set **resource requests and limits**, spread pods across zones, and use PodDisruptionBudgets so upgrades stay safe.",
    ],
    steps: [
      { t: 'Declare', d: 'Submit desired state to the API server.' },
      { t: 'Persist', d: 'etcd stores it durably.' },
      { t: 'Schedule', d: 'Scheduler picks a node for each pod.' },
      { t: 'Reconcile forever', d: 'Controllers repair any drift.' },
    ],
    tryIt: ['Set 5 replicas and kill a node.', 'Watch the controller recreate the missing pods.', 'Fail two nodes and watch every pod move to the last one.', 'Bring a node back: running pods are not moved to it.'],
    terms: [{ t: 'Controller', d: 'A loop that drives actual state toward desired state.' }, { t: 'Scheduler', d: 'Chooses a node for each pod.' }, { t: 'Operator', d: 'A custom controller encoding operational knowledge.' }],
    use: ['Running containerised services at scale.', 'Self-healing and rolling updates.', 'Platform engineering with custom resources.'],
    watch: ['Missing resource requests cause noisy neighbours.', 'Control plane outages block changes, not running pods.', 'Complexity: use managed offerings where possible.'],
    code: { title: 'A Deployment with spread and safe rollouts', lang: 'yaml', src: `apiVersion: apps/v1
kind: Deployment
metadata: { name: api }
spec:
  replicas: 5                                     # desired state; controllers enforce it
  strategy: { rollingUpdate: { maxUnavailable: 1, maxSurge: 1 } }
  selector: { matchLabels: { app: api } }
  template:
    metadata: { labels: { app: api } }
    spec:
      topologySpreadConstraints:
        - { maxSkew: 1, topologyKey: topology.kubernetes.io/zone, whenUnsatisfiable: ScheduleAnyway, labelSelector: { matchLabels: { app: api } } }
      containers:
        - name: api
          image: registry.example.com/api:1.8.2
          resources: { requests: { cpu: 250m, memory: 256Mi }, limits: { memory: 512Mi } }
          readinessProbe: { httpGet: { path: /ready, port: 8080 } }` },
    real: 'Born from Google’s Borg; the CNCF project runs on every major cloud; operators manage databases like Postgres and Kafka on top of it.',
    quiz: { q: 'What brings 5 replicas back after a node fails?', options: ['A controller comparing desired and actual state', 'The kubelet on the failed node restarting the pods', 'The Service sending traffic to new endpoints'], answer: 0, why: 'The ReplicaSet controller sees fewer pods than desired and creates new ones, which the scheduler places.', notes: ['', 'The kubelet restarts containers on its own node, but that node is down.', 'A Service only routes to pods that exist. It never creates any.'] },
  },
  {
    id: 'api-design', n: 68, cat: 'architecture', icon: '🔌', title: 'API design: REST, GraphQL & gRPC',
    tagline: 'Choose the contract style that fits who calls it.',
    problem: "A mobile app calls 7 REST endpoints to draw one screen, over-fetching fields it never shows. Meanwhile internal services need fast, strictly typed calls, and partners need a stable public contract.",
    idea: [
      "**REST** models resources over HTTP verbs and status codes; it is cacheable (lesson 115), simple and universal, ideal for public APIs. Design well: nouns, plural resources, correct status codes, **pagination** (lesson 13), **idempotency keys** (lesson 25), **versioning** and consistent errors. Weakness: fixed response shapes cause **over- and under-fetching**.",
      "**GraphQL** has one endpoint where the client asks for exactly the fields it needs across related objects: great for varied clients like mobile and web. Costs: harder HTTP caching, the **N+1 query** problem (fix with batching, DataLoader), and the need for **query depth/cost limits** (lesson 54) to prevent abusive queries.",
      "**gRPC** uses **Protocol Buffers** over HTTP/2 (lesson 58): compact binary, strict schemas, code generation and streaming, ideal for **service-to-service** traffic. Poor fit for browsers without a proxy. Whatever the style: evolve contracts **backwards-compatibly** (add fields, never repurpose), document with OpenAPI or schemas, and treat the API as a product.",
    ],
    steps: [
      { t: 'Know the consumer', d: 'Public partner, own frontend, or internal service?' },
      { t: 'Pick the style', d: 'REST, GraphQL or gRPC.' },
      { t: 'Define the contract', d: 'Schema first; generate docs and clients.' },
      { t: 'Evolve safely', d: 'Additive changes, deprecation windows.' },
    ],
    tryIt: ['Render a screen with REST and count requests and bytes.', 'Switch to GraphQL and compare payload.', 'Try gRPC for service calls and compare size.', 'Raise the number of fields and see over-fetching grow.'],
    terms: [{ t: 'Over-fetching', d: 'Receiving more data than the client needs.' }, { t: 'N+1 problem', d: 'One query for a list plus one per item.' }, { t: 'Protobuf', d: 'A compact binary schema-based serialisation format.' }],
    use: ['Public APIs: REST.', 'Diverse frontends: GraphQL.', 'Microservice calls: gRPC.'],
    watch: ['Breaking changes without versioning.', 'GraphQL without cost limits.', 'Chatty APIs over slow networks.'],
    code: { title: 'One screen, three styles', lang: 'js', src: `// REST: several round trips, fixed shapes
const user = await get('/users/42');            // includes 30 fields
const orders = await get('/users/42/orders?limit=5');
const items = await Promise.all(orders.map((o) => get('/orders/' + o.id + '/items')));   // N+1 on the client

// GraphQL: one request, exactly the fields the screen needs
const { data } = await gql(\`{
  user(id: 42) { name orders(first: 5) { id total items { name qty } } }
}\`);

// gRPC (proto): strict, compact, generated clients
// service Orders { rpc GetUserOrders (UserRef) returns (stream Order); }` },
    real: 'Stripe and GitHub expose REST; GitHub also offers GraphQL; Netflix and Square use gRPC internally, and it grew out of Google’s own internal RPC system; Facebook created GraphQL for its mobile apps.',
    quiz: { q: 'Which style best suits fast internal service-to-service calls?', options: ['gRPC with Protobuf', 'REST with JSON over HTTP/1.1', 'GraphQL with one shared schema'], answer: 0, why: 'Binary schemas, HTTP/2 multiplexing and code generation make gRPC compact and quick between services.', notes: ['', 'It works everywhere, but text payloads and HTTP/1.1 make it slower.', 'It suits clients that need flexible queries. Parsing and resolving them adds overhead.'] },
  },
  {
    id: 'zero-trust', n: 69, cat: 'architecture', icon: '🛂', title: 'Zero trust & mTLS',
    tagline: 'Never trust the network; verify every caller, every time.',
    problem: "Your firewall guards the perimeter, but one phished laptop or compromised pod now sits inside. From there it can call every internal service freely, because \"internal\" meant \"trusted\".",
    idea: [
      "**Zero trust** assumes the network is hostile: no request is trusted because of where it comes from. Every call is **authenticated** (who are you?), **authorised** (may you do this?) and **encrypted**, with least privilege and continuous verification, using device, identity and context signals.",
      "For services, the building block is **mutual TLS (mTLS)**: both sides present certificates, so each proves its identity and the channel is encrypted. Certificates are **short-lived** and issued automatically by an internal CA, often through a service mesh (lesson 31) using standards like **SPIFFE** identities. Users get SSO with MFA and short-lived tokens (lesson 38); engineers reach systems via an identity-aware proxy instead of a VPN.",
      "Add **authorisation policies**: payments may be called only by checkout, not by the image service. Combine with **network segmentation**, logging every decision, and assuming breach (limit blast radius, lesson 26). It is a journey: start with identity everywhere, then tighten policies gradually.",
    ],
    steps: [
      { t: 'Issue identities', d: 'Short-lived certificates per workload.' },
      { t: 'Authenticate both ways', d: 'mTLS on every connection.' },
      { t: 'Authorise per request', d: 'Policy: who may call what.' },
      { t: 'Monitor and revoke', d: 'Log decisions; rotate or revoke fast.' },
    ],
    tryIt: ['Compromise a pod in a perimeter-only network and see how far it reaches.', 'Turn on mTLS alone: the hijacked pod still has a valid certificate, so it still reaches everything.', 'Add an authorisation policy and limit the reach.', 'Shorten certificate lifetime and compare exposure.'],
    terms: [{ t: 'mTLS', d: 'TLS where client and server both prove identity.' }, { t: 'SPIFFE', d: 'A standard for workload identities.' }, { t: 'Blast radius', d: 'How much a single compromise can affect.' }],
    use: ['Microservices and service meshes.', 'Remote workforce access.', 'Regulated environments.'],
    watch: ['Certificate expiry outages without automation.', 'Policies too broad to matter.', 'Complexity; roll out gradually.'],
    code: { title: 'Require mTLS and restrict callers (Istio)', lang: 'yaml', src: `apiVersion: security.istio.io/v1
kind: PeerAuthentication
metadata: { name: default, namespace: payments }
spec: { mtls: { mode: STRICT } }                       # plaintext connections are rejected
---
apiVersion: security.istio.io/v1
kind: AuthorizationPolicy
metadata: { name: payments-callers, namespace: payments }
spec:
  selector: { matchLabels: { app: payments } }
  action: ALLOW
  rules:
    - from: [{ source: { principals: ["cluster.local/ns/checkout/sa/checkout"] } }]
      to:   [{ operation: { methods: ["POST"], paths: ["/charge"] } }]` },
    real: 'Google’s BeyondCorp pioneered zero trust for employees; SPIFFE/SPIRE and service meshes bring it to workloads; a 2022 US government strategy (OMB M-22-09) set zero-trust goals for federal agencies.',
    quiz: { q: 'What does mTLS add beyond ordinary TLS?', options: ['The client proves its identity with a certificate too', 'The traffic is encrypted in both directions', 'The server certificate is checked on every request'], answer: 0, why: 'Normal TLS authenticates only the server; mTLS proves the caller’s identity too.', notes: ['', 'Ordinary TLS already encrypts both directions.', 'Ordinary TLS already checks the server, once per connection.'] },
  },
  {
    id: 'ml-serving', n: 70, cat: 'scale', icon: '🤖', title: 'ML model serving',
    tagline: 'Turn a trained model into a fast, reliable, affordable service.',
    problem: "A model scores 98% in a notebook but takes 900 ms per prediction on a CPU, falls over at 200 requests a second, and silently gets worse as user behaviour changes.",
    idea: [
      "Serving is mostly systems work. Choose **online inference** (a low-latency API per request) or **batch inference** (precompute scores nightly; cheaper, but stale). Speed levers: **GPUs** or specialised chips, **quantisation** and smaller or **distilled** models, compiled runtimes (ONNX, TensorRT), and **dynamic batching**, which groups concurrent requests so the accelerator stays busy at the cost of a few milliseconds' wait.",
      "Scale it like any service: stateless replicas behind a load balancer (lesson 3), **autoscaling** on queue depth or GPU utilisation (lesson 4, with slow cold starts for big models, lesson 57), **caching** repeated inputs (lesson 6), **timeouts and fallbacks** to a simple heuristic when the model is slow (lesson 20), and **canary** new model versions with shadow traffic (lesson 27).",
      "Models decay: **data drift** and **concept drift** reduce accuracy. Monitor input distributions, prediction quality and business metrics, keep a **feature store** so training and serving compute features identically (avoiding training-serving skew), version models and data, and make rollback one click. Large language models add token streaming and cost per token (lesson 60).",
    ],
    steps: [
      { t: 'Package', d: 'Versioned model, runtime and dependencies.' },
      { t: 'Serve', d: 'Online API or batch job; batch requests dynamically.' },
      { t: 'Scale and protect', d: 'Autoscale, cache, timeout, fall back.' },
      { t: 'Monitor drift', d: 'Track inputs and accuracy; retrain; roll back safely.' },
    ],
    tryIt: ['Run without batching and note the low capacity.', 'Enable dynamic batching: throughput climbs, latency rises slightly.', 'Raise the max wait: latency climbs while capacity stays the same.', 'Add a cache and a fallback and watch p95 and timeouts improve.'],
    terms: [{ t: 'Dynamic batching', d: 'Grouping concurrent requests into one model call.' }, { t: 'Quantisation', d: 'Using lower-precision numbers for speed and size.' }, { t: 'Feature store', d: 'Shared, consistent feature computation for training and serving.' }],
    use: ['Recommendations and ranking.', 'Fraud and risk scoring.', 'Vision, speech and language features.'],
    watch: ['Training-serving skew.', 'Cold starts for large models.', 'Unmonitored drift quietly hurts users.'],
    code: { title: 'Dynamic batching with a fallback (Node.js)', lang: 'js', src: `const MAX_BATCH = 16, MAX_WAIT_MS = 8;
let queue = [], timer = null;

export function predict(features) {
  return new Promise((resolve, reject) => {
    queue.push({ features, resolve, reject });
    if (queue.length >= MAX_BATCH) flush();
    else timer ??= setTimeout(flush, MAX_WAIT_MS);             // small wait to fill the batch
  });
}
async function flush() {
  clearTimeout(timer); timer = null;
  const batch = queue.splice(0, MAX_BATCH);
  try {
    const scores = await withTimeout(model.run(batch.map((b) => b.features)), 150);   // one GPU call
    batch.forEach((b, i) => b.resolve(scores[i]));
  } catch {
    batch.forEach((b) => b.resolve(heuristicScore(b.features)));   // graceful degradation
  }
}` },
    real: 'NVIDIA Triton, TorchServe and TensorFlow Serving implement dynamic batching; Netflix and Uber run feature stores; Spotify and Meta retrain recommendation models continuously to fight drift.',
    quiz: { q: 'What does dynamic batching trade for higher throughput?', options: ['A few milliseconds of waiting per request', 'A little accuracy, because inputs are averaged together', 'Extra GPUs, because each batch needs its own device'], answer: 0, why: 'Requests wait briefly to be grouped, keeping the accelerator busy at slightly higher per-request latency.', notes: ['', 'Inputs in a batch are computed side by side, not mixed.', 'Batching uses one device better. It does not need more.'] },
  },
];
