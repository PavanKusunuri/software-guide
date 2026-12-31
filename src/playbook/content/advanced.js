export const ADVANCED = [
  {
    id: 'consistent-hashing', n: 41, cat: 'scale', icon: '⭕', title: 'Consistent hashing',
    tagline: 'Add or remove a server and move only a small share of the keys.',
    problem: "You run 10 cache servers and pick one with `hash(key) % 10`. You add an 11th, and about **91% of keys** now point to a different server. Each of those is a miss, and the database receives all that traffic at once.",
    idea: [
      "Put both **servers and keys on a circle** of hash values, the **ring**. A key belongs to the first server you meet walking clockwise from the key’s position. A new server takes over only the stretch just before it, so keys elsewhere do not move. A removed server hands its keys to whoever comes next. On average only about **1 in N** keys moves.",
      "With one point per server the stretches are very uneven: one server may own several times as much as another. So each server is placed at **many points**, called **virtual nodes**. The stretches average out, a failed server’s load is spread across many others instead of dumped on one neighbour, and a bigger machine can simply get more points.",
      "To keep copies, carry on clockwise and store the key on the next **two or three different machines**. Related designs solve the same problem: a fixed number of **hash slots** that are assigned to nodes, or **rendezvous hashing**. Note what none of them do: they balance the **number of keys**, not the traffic. One very popular key still lands on one server.",
    ],
    steps: [
      { t: 'Place the servers', d: 'Hash each server’s name several times and mark those points on the ring.' },
      { t: 'Place the key', d: 'Hash the key with the same function.' },
      { t: 'Walk clockwise', d: 'The first server point you meet names the owner.' },
      { t: 'Change membership', d: 'Only keys on the affected stretches move. Copy them before reads are sent there, or accept misses if it is a cache.' },
    ],
    tryIt: [
      'With **1 virtual node** per server, look at how uneven the shares are.',
      'Raise it to **100** and watch the shares even out.',
      'Add a server and compare keys moved by the ring with keys moved by `%`.',
      'Remove a server and see who inherits its keys, with 1 and with 100 virtual nodes.',
    ],
    terms: [
      { t: 'Hash ring', d: 'The hash range bent into a circle, so the end joins the start.' },
      { t: 'Virtual node', d: 'One of several points on the ring that belong to the same server.' },
      { t: 'Rebalancing', d: 'Moving data after servers are added or removed.' },
    ],
    use: ['Distributed caches.', 'Partitioned databases and object stores.', 'Sending the same user or chat room to the same server.'],
    watch: [
      'A **hot key** still overloads one server; copy it or split it.',
      'All clients must agree on the server list and hash function, or they look in different places.',
      'Moving data takes time: plan how reads find keys while it is in progress.',
    ],
    code: { title: 'A ring with virtual nodes', lang: 'js', src: `import { createHash } from 'node:crypto';
const hash = (s) => createHash('md5').update(s).digest().readUInt32BE(0);

export class Ring {
  constructor(vnodes = 160) { this.vnodes = vnodes; this.points = []; } // sorted by hash

  add(node) {
    for (let v = 0; v < this.vnodes; v++) this.points.push({ h: hash(node + '#' + v), node });
    this.points.sort((a, b) => a.h - b.h);
  }

  remove(node) { this.points = this.points.filter((p) => p.node !== node); }

  get(key) {
    const h = hash(key);
    let lo = 0, hi = this.points.length;        // binary search: first point at or after h
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (this.points[mid].h < h) lo = mid + 1; else hi = mid;
    }
    return this.points[lo % this.points.length]?.node;   // past the top, wrap to the start
  }
}` },
    real: 'Amazon’s **Dynamo** paper used consistent hashing with virtual nodes, and **Cassandra**’s token ring follows the same idea. **Redis Cluster** takes a related route: 16,384 fixed hash slots that are moved between nodes.',
    quiz: { q: 'A cache of 4 servers uses `hash(key) % 4`. You add a fifth. About what share of keys now maps to a different server?', options: ['5%', '20%', '50%', '80%'], answer: 3, why: 'A key stays only when `h % 4` equals `h % 5`, which happens for 4 in every 20 values. A ring would move about 20%.' },
  },
  {
    id: 'two-phase-commit', n: 42, cat: 'database', icon: '🔐', title: 'Two-phase commit & distributed locks',
    tagline: 'Getting several machines to agree, and only one of them to act.',
    problem: "Money leaves an account in one database and must arrive in another; if one commits and the other fails, it vanishes. Separately, two copies of the nightly billing job start at once and **charge everyone twice**.",
    idea: [
      "**Two-phase commit (2PC)** gets several databases to all commit or all roll back. A **coordinator** first asks each participant to **prepare**: do the work, keep the locks, and promise it can still commit even after a crash. If every vote is yes, the coordinator records the decision and tells them all to commit. One no, and they all abort.",
      "The catch: a participant that voted yes **may not decide on its own**. If the coordinator dies between the two phases, participants are left **in doubt**, holding locks until it returns. So 2PC is blocking and adds round trips. Distributed databases use it with the coordinator itself replicated; between microservices, teams usually prefer **sagas** (lesson 32).",
      "A **distributed lock** lets one process at a time do a job. It is usually a **lease** that expires, so a dead holder cannot block everyone. But a holder can **freeze** (a long garbage-collection pause, a stalled network) past the expiry, another takes over, and then both act. The fix is a **fencing token**: each grant carries a higher number, and the storage being written **rejects anything older** than it has already seen.",
    ],
    steps: [
      { t: 'Prepare', d: 'The coordinator asks every participant to do the work and hold on.' },
      { t: 'Vote', d: 'Each writes its promise to disk and answers yes, or answers no.' },
      { t: 'Decide', d: 'The coordinator writes commit or abort to its own log. This is the point of no return.' },
      { t: 'Finish', d: 'Everyone commits or aborts and releases its locks.' },
    ],
    tryIt: [
      'Run a transaction with everyone healthy, then make one participant vote no.',
      '**Crash the coordinator** after the votes and watch the locks stay held.',
      'In the lock tab, pause worker A past its 30 s lease with fencing off.',
      'Turn fencing on and run the same pause again.',
    ],
    terms: [
      { t: 'Coordinator', d: 'The process that collects votes and records the decision.' },
      { t: 'Lease', d: 'A lock that expires by itself after a set time.' },
      { t: 'Fencing token', d: 'A number that only goes up, issued with each lock grant.' },
    ],
    use: [
      'Atomic changes inside one distributed database, or across databases that support it, with few reliable participants.',
      'A lease for “only one worker should run this”: schedulers and leader roles.',
      'Often neither: a unique constraint, a conditional update or an idempotency key solves many cases.',
    ],
    watch: [
      'A dead coordinator leaves locks held until someone recovers it.',
      'Lock expiry does not stop the old holder from writing.',
      'Checking “do I still hold the lock?” before writing is not enough: the pause can come right after the check.',
    ],
    code: { title: 'Two-phase commit and a fenced write', lang: 'sql', src: `-- two-phase commit in PostgreSQL (needs max_prepared_transactions > 0)
BEGIN;
UPDATE accounts SET balance = balance - 500 WHERE id = 1;
PREPARE TRANSACTION 'transfer-81';   -- a durable promise; locks stay held

-- only after every participant has prepared:
COMMIT PREPARED 'transfer-81';       -- or: ROLLBACK PREPARED 'transfer-81'

-- fencing: the data itself refuses a stale lock holder.
-- :token is the increasing number handed out with the lease
UPDATE jobs
   SET result = :result, fence = :token
 WHERE id = :job_id
   AND fence <= :token;              -- 0 rows: someone newer holds the lock` },
    real: 'Google’s **Chubby** lock service issues “sequencers” for exactly this reason, and **Spanner** runs two-phase commit across replicated groups so that one dead machine does not leave transactions stuck.',
    quiz: { q: 'A worker takes a 30 s lock, freezes for 45 s, then writes. Another worker already holds the lock. What reliably stops the stale write?', options: ['A much longer timeout', 'The worker checking its clock before writing', 'The storage rejecting writes that carry an older fencing token', 'Retrying the lock request'], answer: 2, why: 'Any check inside the frozen worker can be overtaken by another pause. Only the thing being written can refuse it.' },
  },
  {
    id: 'kafka-internals', n: 43, cat: 'architecture', icon: '🪵', title: 'Kafka internals & log compaction',
    tagline: 'A partitioned, replicated, append-only log, and what follows from that.',
    problem: "Your queue deletes each message once handled. A new service wants last week’s events, a bug means yesterday must be processed again, and adding workers has scrambled the order of updates.",
    idea: [
      "A **topic** is split into **partitions**, each an append-only file of records numbered by **offset**. The record’s **key** chooses the partition, so all events for one order stay together and **in order**. Order is promised within a partition, not across a topic. Reading does not delete: each **consumer group** remembers its own offset, so many services read independently and any of them can rewind.",
      "Each partition has a **leader** and follower copies on other brokers. Followers that are keeping up form the **in-sync replicas**. With `acks=all` the leader confirms only once all of them have the record; with 3 copies and `min.insync.replicas=2`, you can lose a broker without losing confirmed data. Within a group, each partition goes to **one** consumer, so the partition count caps how far you can scale out.",
      "Old records are normally deleted by **age or size**. **Log compaction** instead keeps at least the **latest value for every key**, so a new service can rebuild current state, such as every user’s address. A record with an empty value, a **tombstone**, deletes the key and is itself cleared later. It is fast because it mostly appends to disk in order, batches and compresses records, and leans on the operating system’s file cache.",
    ],
    steps: [
      { t: 'Append', d: 'A producer sends a keyed record to the leader of one partition.' },
      { t: 'Replicate', d: 'Followers copy it. It becomes visible to consumers once the in-sync copies have it.' },
      { t: 'Read', d: 'A consumer pulls records from its current offset, in batches.' },
      { t: 'Commit the offset', d: 'After doing the work it saves the next position, so a restart resumes there.' },
    ],
    tryIt: [
      'Produce several events for one order: same partition, in order.',
      'Add a fourth consumer to three partitions and see it sit idle.',
      'Let lag build up, consume it, then **rewind** and read it all again.',
      'Update a key a few times and **compact**; then delete it and compact twice.',
    ],
    terms: [
      { t: 'Offset', d: 'A record’s position number within its partition.' },
      { t: 'Consumer group', d: 'Consumers that share the partitions of a topic between them.' },
      { t: 'Consumer lag', d: 'How far behind the newest record a group is. The first thing to alert on.' },
    ],
    use: ['Event streams that several services read independently.', 'Absorbing bursts in front of slower systems.', 'Rebuilding state, reprocessing and shipping database changes.'],
    watch: [
      'Adding partitions later changes which partition a key goes to, breaking per-key order across the change.',
      'One very busy key overloads one partition.',
      'Commit before processing and a crash loses messages; commit after and you may repeat them, so make consumers idempotent.',
    ],
    code: { title: 'Produce by key, commit after the work', lang: 'python', src: `from confluent_kafka import Producer, Consumer

p = Producer({'bootstrap.servers': 'kafka:9092', 'acks': 'all', 'enable.idempotence': True})
# same key, same partition: events for one order stay in order
p.produce('orders', key='order-91', value='{"status": "PAID"}')
p.flush()

c = Consumer({'bootstrap.servers': 'kafka:9092', 'group.id': 'email-service',
              'auto.offset.reset': 'earliest', 'enable.auto.commit': False})
c.subscribe(['orders'])
while True:
    msg = c.poll(1.0)
    if msg is None or msg.error():
        continue
    handle(msg.key(), msg.value())     # must tolerate seeing a record twice
    c.commit(message=msg)              # commit only after the work is done

# a compacted topic keeps the latest value for each key:
#   kafka-topics.sh --bootstrap-server kafka:9092 --create --topic user-profile \\
#     --partitions 6 --replication-factor 3 \\
#     --config cleanup.policy=compact --config min.insync.replicas=2` },
    real: 'Kafka was built at **LinkedIn**. It stores its own consumer offsets in a compacted topic, and since version 4.0 it manages cluster metadata itself, without ZooKeeper.',
    quiz: { q: 'A topic has 6 partitions and your consumer group has 8 consumers. What happens?', options: ['Every record is read 8 times', 'Two consumers sit idle', 'Kafka creates 2 more partitions', 'Records are split among all 8'], answer: 1, why: 'Within a group a partition belongs to one consumer, so at most 6 can be busy.' },
  },
  {
    id: 'gossip', n: 44, cat: 'architecture', icon: '🗣️', title: 'Gossip protocols',
    tagline: 'Spread news through a large cluster with no one in charge.',
    problem: "500 servers need to know which of them are alive. If each pings every other, that is about **250,000 messages per round**. A central monitor is a bottleneck, and when it dies everyone is blind.",
    idea: [
      "In a **gossip** protocol each node, every second or so, picks **a few others at random** and shares what it knows. They do the same. Like a rumour, the number who know **multiplies each round**, so news reaches everyone in a number of rounds that grows only with the **logarithm** of the cluster size: about ten rounds for a thousand nodes with a couple of peers per round. Each node’s own traffic stays small however big the cluster gets.",
      "It is very hard to break: the same news travels by many paths, so lost messages and dead nodes hardly matter. A common use is **failure detection**, as in the **SWIM** protocol: ping a random node; if it is silent, ask a few others to try; if still silent, mark it **suspect**, and only later **dead**, giving it time to deny the rumour.",
      "The price is that nodes **disagree for a while**. Facts carry version numbers so newer beats older. Gossip tells everyone eventually; it does **not** make them agree on one answer at one moment. For decisions that need that, such as who holds a lock, use a consensus system (lesson 33).",
    ],
    steps: [
      { t: 'Pick peers', d: 'Choose a few nodes at random.' },
      { t: 'Exchange', d: 'Send what you know (push), ask what they know (pull), or both.' },
      { t: 'Merge', d: 'For each fact keep the newer version.' },
      { t: 'Repeat', d: 'Carry on at a steady pace; nobody has to track who has heard.' },
    ],
    tryIt: [
      'Start a rumour with fanout 1, then with fanout 3, and compare rounds.',
      'Drop 50% of messages: it still gets there.',
      'Crash a quarter of the nodes and try again.',
      'Switch to push-pull and watch the last stragglers catch up faster.',
    ],
    terms: [
      { t: 'Fanout', d: 'How many peers a node contacts in one round.' },
      { t: 'Anti-entropy', d: 'Comparing state with a peer and repairing the differences.' },
      { t: 'Suspect', d: 'Not heard from, but not yet declared dead.' },
    ],
    use: ['Membership and failure detection in large clusters.', 'Spreading configuration or load figures that may be slightly stale.', 'Systems that must not depend on one coordinator.'],
    watch: [
      'Views differ for a few seconds; design for that.',
      'A slow node can be declared dead, then return: handle the flapping.',
      'It is not a substitute for consensus.',
    ],
    code: { title: 'The core of a gossip loop', lang: 'js', src: `const peers = new Map();            // id -> { version, heardAt, status }

setInterval(() => {
  peers.get(MY_ID).version += 1;    // heartbeat: "I was alive at version N"
  for (const id of pickRandom(others(), 3)) {
    send(id, [...peers]);           // real systems send only recent changes
  }
}, 1000);

onMessage((view) => {
  for (const [id, theirs] of view) {
    const mine = peers.get(id);
    if (!mine || theirs.version > mine.version) {
      peers.set(id, { version: theirs.version, heardAt: Date.now(), status: 'alive' });
    }
  }
});

setInterval(() => {                 // nothing newer for a while?
  for (const [id, p] of peers) {
    const quiet = Date.now() - p.heardAt;
    if (id !== MY_ID && quiet > 10_000) p.status = quiet > 30_000 ? 'dead' : 'suspect';
  }
}, 1000);` },
    real: '**Cassandra** nodes gossip about cluster state every second, HashiCorp’s **Consul** and **Nomad** use a SWIM-based library called memberlist, and **Redis Cluster** has a gossip bus between its nodes.',
    quiz: { q: 'Why does gossip keep working when messages are lost?', options: ['A leader resends everything', 'The same news reaches each node by many random paths over later rounds', 'Every node writes a log to disk first', 'It uses two-phase commit'], answer: 1, why: 'Nothing depends on any single message: there are many other chances to hear it.' },
  },
  {
    id: 'rate-limit-algorithms', n: 45, cat: 'scale', icon: '🚦', title: 'Rate-limit algorithms in depth',
    tagline: 'Four ways to count, and what each one really allows.',
    problem: "Your limit is “100 requests a minute”. A client sends 100 at 12:00:59 and 100 more at 12:01:00. Your counter accepted both: **200 requests in one second**. The algorithm you choose decides what the limit actually means.",
    idea: [
      "Lesson 7 showed why to limit. **Fixed window** counts requests per clock minute and resets on the boundary: one number per client, but up to **twice the limit** around a boundary. **Sliding log** stores the time of every accepted request and counts those in the last 60 seconds: exact, but memory grows with the limit.",
      "**Sliding window counter** keeps this window’s count and the previous one, and weights the previous by how much of it still overlaps: `previous × (1 − elapsed) + current`. Two numbers, close to exact. **Token bucket**: tokens drip in at a steady rate up to a maximum, and each request spends one. It permits a **burst** up to the bucket’s size, then settles to the refill rate.",
      "**Leaky bucket** puts requests in a queue that drains at a fixed rate: the output is perfectly smooth, bursts wait, and a full queue rejects. With many servers, the counters must be **shared and updated atomically** (for example a Redis script), or each server must get only its share of the limit. Answer refusals with **429** and a `Retry-After` header.",
    ],
    steps: [
      { t: 'Identify the caller', d: 'API key, user, or IP address as a last resort.' },
      { t: 'Read their state', d: 'A counter, a list of times, or a token balance.' },
      { t: 'Decide and update', d: 'In one atomic step, so two requests cannot both take the last slot.' },
      { t: 'Respond', d: 'Serve it, or return 429 and say when to try again.' },
    ],
    tryIt: [
      'Run **boundary burst** with the fixed window and count what gets through in 10 seconds.',
      'Run the same traffic through the sliding log and sliding counter.',
      'With **burst then steady**, see how a token bucket behaves.',
      'Pick leaky bucket and compare when requests arrive with when they are processed.',
    ],
    terms: [
      { t: 'Burst', d: 'Many requests in a very short time.' },
      { t: 'Refill rate', d: 'Tokens added per second: the long-run limit.' },
      { t: '429 Too Many Requests', d: 'The HTTP status for “slow down”.' },
    ],
    use: [
      '**Token bucket** for public APIs that should tolerate short bursts.',
      '**Sliding counter** for cheap, fairly accurate quotas.',
      '**Leaky bucket** in front of something that needs a steady flow.',
    ],
    watch: [
      'Counters kept per server multiply the limit by the number of servers.',
      'Read-then-write without atomicity lets simultaneous requests through.',
      'Limiting by IP punishes everyone behind a shared address.',
    ],
    code: { title: 'Token bucket in Redis, atomic', lang: 'lua', src: `-- KEYS[1] = bucket key    ARGV: capacity, tokens added per second
local cap, rate = tonumber(ARGV[1]), tonumber(ARGV[2])
local t = redis.call('TIME')                     -- one clock for all app servers
local now = tonumber(t[1]) + tonumber(t[2]) / 1e6

local s = redis.call('HMGET', KEYS[1], 'tokens', 'at')
local tokens = tonumber(s[1]) or cap
local at = tonumber(s[2]) or now

tokens = math.min(cap, tokens + (now - at) * rate)   -- refill for the time passed
local allowed = 0
if tokens >= 1 then
  tokens = tokens - 1
  allowed = 1
end

redis.call('HSET', KEYS[1], 'tokens', tokens, 'at', now)
redis.call('EXPIRE', KEYS[1], math.ceil(cap / rate) + 1)  -- idle buckets vanish
return allowed                                   -- the whole script runs atomically` },
    real: '**Stripe** has described using a token bucket for its API limits, NGINX’s `limit_req` is a leaky bucket, and **Cloudflare** has written about using the sliding window counter at very large scale.',
    quiz: { q: 'The limit is 100 a minute with a fixed window. What is the most that can get through in about one second?', options: ['100', '101', '200', 'No maximum'], answer: 2, why: '100 just before the boundary and 100 just after it are counted in different windows.' },
  },
  {
    id: 'zero-downtime-migrations', n: 46, cat: 'database', icon: '🧬', title: 'Zero-downtime database migrations',
    tagline: 'Change a live schema while old and new code are both running.',
    problem: "You rename `users.name` to `full_name` and deploy. While old and new servers run side by side (and again if you roll back), one of them asks for a column that **does not exist**.",
    idea: [
      "Schema and code cannot change at the same instant, so **every step must work with both** the old and the new code. The pattern is **expand, migrate, contract**: add the new thing beside the old; move data and traffic over; remove the old only when nothing uses it.",
      "For a rename: add a nullable column; deploy code that **writes both**; **backfill** old rows in small batches; check they match; switch **reads** to the new column; stop writing the old one; drop it a release or two later. Each step ships on its own. You can step back easily until you stop writing the old column; after that it falls out of date.",
      "Watch the **locks**. In PostgreSQL many `ALTER TABLE` forms need an exclusive lock. Even a quick one must **queue behind a long query**, and everything arriving after it queues too, so set `lock_timeout` and retry. Build indexes with `CREATE INDEX CONCURRENTLY`. Changing a column’s type often rewrites the table: add a new column instead. For MySQL, tools such as gh-ost copy a table in the background.",
    ],
    steps: [
      { t: 'Expand', d: 'Add the new column or table. Nothing reads it yet.' },
      { t: 'Write both, then backfill', d: 'New changes reach both places; a batch job copies the old rows.' },
      { t: 'Switch reads', d: 'Once checks pass, read from the new place.' },
      { t: 'Contract', d: 'Stop writing the old, and later drop it.' },
    ],
    tryIt: [
      'Try the **big-bang rename** and watch requests fail during the rollout.',
      'Do expand and contract in the numbered order.',
      'Backfill **before** dual writes and find the rows that are missed.',
      'Drop the old column too early.',
    ],
    terms: [
      { t: 'Expand and contract', d: 'Add first, remove last, never both in one release.' },
      { t: 'Backfill', d: 'Filling the new place from existing data.' },
      { t: 'Dual write', d: 'Writing each change to the old and new place.' },
    ],
    use: ['Any schema change to a system that cannot stop.', 'Renames, type changes and splitting tables.', 'Moving data to a different database.'],
    watch: [
      'One giant `UPDATE` holds locks, bloats the table and makes replicas lag.',
      'Do not drop the old column in the release that stops using it.',
      'Reports, jobs and data pipelines may read the old column too.',
    ],
    code: { title: 'Renaming a column safely (PostgreSQL)', lang: 'sql', src: `-- 1. expand: quick, no table rewrite
SET lock_timeout = '2s';          -- give up rather than block everyone; retry later
ALTER TABLE users ADD COLUMN full_name text;

-- 2. first deploy code that writes BOTH columns, then backfill in batches
UPDATE users SET full_name = name
 WHERE id IN (SELECT id FROM users
               WHERE full_name IS NULL AND name IS NOT NULL
               LIMIT 5000);       -- repeat, with pauses, until 0 rows

-- 3. verify, then deploy code that reads full_name
SELECT count(*) FROM users WHERE full_name IS DISTINCT FROM name;   -- expect 0

-- 4. index without blocking writes (not inside a transaction)
CREATE INDEX CONCURRENTLY idx_users_full_name ON users (full_name);

-- 5. a release or two after nothing touches the old column
ALTER TABLE users DROP COLUMN name;` },
    real: '**GitHub** built gh-ost to change large MySQL tables without locking them, and **Stripe** has described moving hundreds of millions of records by writing to both places, switching reads, then switching writes and removing the old data.',
    quiz: { q: 'Which order is safe?', options: ['Backfill, then start writing both columns', 'Start writing both columns, then backfill', 'Drop the old column, then backfill', 'Switch reads, then add the column'], answer: 1, why: 'Rows written after a backfill but before dual writes began would be left empty.' },
  },
  {
    id: 'stream-processing', n: 47, cat: 'database', icon: '🌊', title: 'Data lakes & stream processing',
    tagline: 'Answer questions about years of history, and about the last five minutes.',
    problem: "Analytics queries on the production database slow down checkout. Last year’s events were deleted to save space. And the “orders in the last five minutes” dashboard is fed by a job that runs **once a night**.",
    idea: [
      "A **data lake** keeps raw data cheaply in object storage, in **columnar** files such as Parquet, organised by date. Separate query engines read it on demand, so production is left alone. A **warehouse** holds cleaned, modelled tables for fast SQL. **Table formats** such as Iceberg, Delta Lake and Hudi add transactions and schema changes to lake files.",
      "**Batch** processing works through a finished pile, such as yesterday. **Stream** processing handles events as they arrive and keeps running totals in **windows**: fixed (tumbling), overlapping (sliding) or ended by a quiet gap (session). But events arrive **late and out of order**: a phone was offline. So separate **event time**, when it happened, from **processing time**, when you saw it.",
      "A **watermark** is the processor’s working guess that everything up to time T has arrived. When it passes a window’s end, the result is published. Waiting longer gives **more complete but later** answers. Events that arrive after that are **late**: drop them, divert them, or issue a correction. Recovering correctly after a crash needs saved checkpoints, and outputs that tolerate repeats.",
    ],
    steps: [
      { t: 'Capture', d: 'Application events and database changes flow into a stream.' },
      { t: 'Keep the raw data', d: 'Write it to object storage, partitioned by date, so it can be reprocessed.' },
      { t: 'Process', d: 'Streaming for fresh figures, batch for full recalculation.' },
      { t: 'Serve', d: 'Put results where dashboards and applications can read them quickly.' },
    ],
    tryIt: [
      'Set the allowed delay to **0 s** and see which events miss their minute.',
      'Raise it: the counts improve and results arrive later.',
      'Switch to **processing time** and see events counted in the wrong minute.',
    ],
    terms: [
      { t: 'Event time', d: 'When the thing actually happened.' },
      { t: 'Watermark', d: '“I believe I have seen everything up to here.”' },
      { t: 'Columnar format', d: 'Stores each column together, so a query reads only what it needs.' },
    ],
    use: ['Analytics and machine learning over long history.', 'Live metrics, fraud signals and recommendations.', 'Recomputing results when the logic changes.'],
    watch: [
      'A lake with no catalogue, owners or schemas becomes a swamp.',
      'Millions of tiny files make queries slow; compact them.',
      'Streaming is harder to run than batch: use it when minutes matter.',
    ],
    code: { title: 'Count orders per minute by when they happened (Flink SQL)', lang: 'sql', src: `CREATE TABLE orders (
  order_id   STRING,
  amount     DECIMAL(10, 2),
  created_at TIMESTAMP(3),
  -- tolerate events up to 10 seconds out of order
  WATERMARK FOR created_at AS created_at - INTERVAL '10' SECOND
) WITH (
  'connector' = 'kafka', 'topic' = 'orders', 'format' = 'json',
  'properties.bootstrap.servers' = 'kafka:9092',
  'properties.group.id' = 'dashboard',
  'scan.startup.mode' = 'earliest-offset'
);

-- one row per minute; events arriving after their window has closed are dropped
SELECT window_start, COUNT(*) AS orders, SUM(amount) AS revenue
FROM TABLE(TUMBLE(TABLE orders, DESCRIPTOR(created_at), INTERVAL '1' MINUTE))
GROUP BY window_start, window_end;` },
    real: 'Keeping raw events in object storage and querying them with engines such as Spark or Trino is common practice. **Netflix** created the Iceberg table format and **Uber** created Hudi.',
    quiz: { q: 'An order placed at 12:00:50 reaches the system at 12:01:20. With one-minute event-time windows, where is it counted?', options: ['In the 12:01 window', 'In the 12:00 window if that is still open; otherwise it is late', 'It is always dropped', 'In both windows'], answer: 1, why: 'Event time decides the window. The watermark decides whether that window is still accepting events.' },
  },
  {
    id: 'multi-tenancy', n: 48, cat: 'architecture', icon: '🏢', title: 'Multi-tenancy',
    tagline: 'Serve many customers from one system without letting them see or slow each other.',
    problem: "Your product serves 300 companies from shared servers. One starts a huge export and everyone else times out. Then a missing `WHERE` clause shows one company **another company’s invoices**.",
    idea: [
      "A **tenant** is a customer organisation sharing your system. Isolation is a range: **pool** (shared tables with a `tenant_id` column), **bridge** (one database, a schema per tenant), **silo** (a database or a whole copy per tenant). Pool is cheapest and simplest to operate; silo isolates best and costs most. Many products pool small tenants and give large or regulated ones their own.",
      "Do not rely on every developer remembering to filter. Take the tenant from the **signed-in session**, never from a field the user can edit, and enforce it **below the application**, for example with PostgreSQL **row-level security**. Carry `tenant_id` into indexes, cache keys, file paths and queue messages, because each is another place data can cross over.",
      "The **noisy neighbour** is one tenant whose load hurts the rest. Give each tenant rate limits, quotas and caps on concurrency and query time, and **measure per tenant**. A small directory that records where each tenant lives lets you move a big one to its own shard without changing code.",
    ],
    steps: [
      { t: 'Identify', d: 'Work out the tenant from the login token or subdomain.' },
      { t: 'Scope', d: 'Set it once per request and let the data layer enforce it.' },
      { t: 'Limit', d: 'Apply that tenant’s quota before doing expensive work.' },
      { t: 'Measure and move', d: 'Track usage and cost per tenant; relocate the outliers.' },
    ],
    tryIt: [
      'Turn up tenant C’s load and watch A’s latency in the pool.',
      'Add **per-tenant limits** and watch A recover.',
      '**Forget the filter**, then turn on row-level security.',
      'Compare cost and migration effort of pool, bridge and silo.',
    ],
    terms: [
      { t: 'Tenant', d: 'One customer organisation and all its users.' },
      { t: 'Noisy neighbour', d: 'A tenant using so much that others suffer.' },
      { t: 'Row-level security', d: 'The database itself filters which rows a query may see.' },
    ],
    use: ['Software sold as a service to many organisations.', 'Internal platforms shared by many teams.'],
    watch: [
      'Cache keys without a tenant ID leak data as surely as a bad query.',
      'Background jobs and admin tools often skip the tenant context.',
      'A schema or database per tenant means every migration runs hundreds of times.',
    ],
    code: { title: 'Row-level security in PostgreSQL', lang: 'sql', src: `-- connect as an ordinary role: superusers skip these policies
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices FORCE ROW LEVEL SECURITY;     -- apply to the table owner too

CREATE POLICY tenant_only ON invoices
  USING      (tenant_id = current_setting('app.tenant_id')::uuid)
  WITH CHECK (tenant_id = current_setting('app.tenant_id')::uuid);

CREATE INDEX ON invoices (tenant_id, created_at DESC);

-- for each request, inside one transaction (safe with a connection pool)
BEGIN;
SELECT set_config('app.tenant_id', $1, true);      -- true: forgotten at commit
SELECT * FROM invoices ORDER BY created_at DESC LIMIT 20;   -- no WHERE needed
COMMIT;` },
    real: '**Salesforce** keeps many customers in shared tables keyed by an organisation ID, **Shopify** splits shops into separate “pods”, and AWS’s guidance for software-as-a-service uses the names silo, pool and bridge.',
    quiz: { q: 'Where is the safest place to enforce that tenants see only their own rows?', options: ['In the front end', 'In each query, by team convention', 'Taken from the session and enforced by the database or data layer', 'A tenant_id read from the URL'], answer: 2, why: 'It cannot be forgotten in one query, and users cannot choose it.' },
  },
  {
    id: 'edge-serverless', n: 49, cat: 'scale', icon: '🌍', title: 'Edge computing & serverless',
    tagline: 'Run small pieces of code close to users, and know when that helps.',
    problem: "A user in Sydney waits about 200 ms for every round trip to your server in Virginia. You move the code to an edge location in Sydney, and the page gets **slower**, because each request now makes five database calls back to Virginia.",
    idea: [
      "Distance costs time: light in fibre covers roughly 200 km per millisecond, so 16,000 km there and back is at least **160 ms**, and real routes are longer. A CDN (lesson 5) already serves files from nearby. **Edge functions** run your code there too: redirects, checking a signed token, A/B assignment, rewriting headers, turning away bad traffic before it travels.",
      "The code moved; **the data did not**. If one request makes N database queries one after another, running far from the database pays N long round trips. Running beside the database pays one long trip to the user plus N tiny ones. Put computation **near whatever it talks to most**, and use the edge for work that needs no data, or only cached or replicated data.",
      "Many edge platforms run lightweight **isolates** instead of containers, so they start in milliseconds but limit CPU time, memory and libraries. Regional serverless functions are more capable, with **cold starts** ranging from under 100 ms to over a second. Either way, state lives elsewhere, and edge key-value stores are often **eventually consistent**.",
    ],
    steps: [
      { t: 'Arrive nearby', d: 'Network routing sends the user to the closest location.' },
      { t: 'Run at the edge', d: 'Check, redirect, rewrite or answer from cache.' },
      { t: 'Call the origin only if needed', d: 'One trip for anything that needs the source of truth.' },
      { t: 'Cache what is shared', d: 'Keep reusable responses close to the next user.' },
    ],
    tryIt: [
      'With **0 queries**, compare edge and origin for a user in Sydney.',
      'Raise the queries to 5 and watch the edge lose.',
      'Turn on **data replicated to the edge**.',
      'Move the user to New York and see how little the edge matters nearby.',
    ],
    terms: [
      { t: 'Origin', d: 'Your main servers, where the source of truth lives.' },
      { t: 'Isolate', d: 'A lightweight sandbox; many share one process.' },
      { t: 'Data gravity', d: 'Code tends to belong where its data is.' },
    ],
    use: ['Redirects, token checks and feature or A/B decisions.', 'Caching and personalising at the door.', 'Blocking bots and limiting abusive traffic early.'],
    watch: [
      'Chatty database calls from the edge.',
      'Tight CPU, memory and library limits.',
      'Edge storage may show stale values for a while.',
    ],
    code: { title: 'A worker that does only edge-shaped work', lang: 'js', src: `export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // needs no data: answer right here
    if (url.pathname === '/') {
      const country = (request.cf?.country ?? 'US').toLowerCase();
      return Response.redirect(url.origin + '/' + country + '/', 302);
    }

    // shared by everyone: cache it near the user
    if (request.method === 'GET' && url.pathname.startsWith('/catalog/')) {
      let res = await caches.default.match(request);
      if (!res) {
        const fromOrigin = await fetch(request);           // one long trip
        if (!fromOrigin.ok) return fromOrigin;             // do not cache errors
        res = new Response(fromOrigin.body, fromOrigin);
        res.headers.set('Cache-Control', 'public, max-age=60');
        ctx.waitUntil(caches.default.put(request, res.clone()));
      }
      return res;
    }

    return fetch(request);   // chatty work stays beside the database
  },
};` },
    real: '**Cloudflare Workers**, **Fastly Compute** and AWS’s **CloudFront Functions** and **Lambda@Edge** all run code at edge locations.',
    quiz: { q: 'A request needs 6 database queries, one after another, and the database is in one region. Where should that code run?', options: ['At the edge nearest the user', 'In the same region as the database', 'In the user’s browser', 'One query at each of six edge locations'], answer: 1, why: 'Then only one long round trip is paid, between the user and the region.' },
  },
  {
    id: 'slo-error-budgets', n: 50, cat: 'reliability', icon: '🎯', title: 'SLOs, SLIs & error budgets',
    tagline: 'Decide how reliable is reliable enough, then act on it.',
    problem: "Product wants features, operations wants fewer changes, and “the site should be up” settles nothing. Pages fire for high CPU that no user notices, while **2% of checkouts fail** unnoticed for a day.",
    idea: [
      "An **SLI** measures what users experience, usually as **good events ÷ all events**: requests that succeeded, or that answered within 300 ms. An **SLO** is the target for that over a window, such as **99.9% over 30 days**. An **SLA** is a contract with penalties, and should be looser than your SLO.",
      "The **error budget** is what the target leaves over. At 99.9% with 10 million requests a month, **10,000 may fail**; as total outage, that is about **43 minutes**. While budget remains, ship. When it is gone, pause risky releases and work on reliability. Agreed in advance, this replaces arguments. Aiming for 100% is a mistake: each extra nine costs far more, and users cannot tell through their own networks.",
      "Alert on **burn rate**: how many times faster than “exactly using it all up” you are spending. A rate of 1 lasts the whole window. A rate of **14.4** uses 2% of a month’s budget in one hour: wake someone. A slow leak deserves a ticket. Checking a short window alongside the long one stops the alarm quickly once the problem is fixed.",
    ],
    steps: [
      { t: 'Choose the journey', d: 'Pick what users care about, such as paying or signing in.' },
      { t: 'Measure it', d: 'Count good and total events as close to the user as you can.' },
      { t: 'Set the target', d: 'Start from current performance and what users need.' },
      { t: 'Act on the budget', d: 'Alert on fast burn and change release pace as it runs out.' },
    ],
    tryIt: [
      'Compare the budget at 99%, 99.9% and 99.99%.',
      'Run a short severe incident: watch the burn rate and the page.',
      'Set a small constant error rate and see what a slow leak does.',
      'Spend the whole budget and read the policy.',
    ],
    terms: [
      { t: 'SLI', d: 'The measurement, as a ratio of good to total.' },
      { t: 'Error budget', d: 'The failures you are allowed in the window.' },
      { t: 'Burn rate', d: 'Speed of spending compared with the sustainable speed.' },
    ],
    use: ['Any service with users: one or two SLOs per important journey.', 'Deciding release pace and reliability work with evidence.'],
    watch: [
      'Dozens of SLOs that nobody reads.',
      'Averages hide pain: count the share of requests under a time limit instead.',
      'An SLO that never changes a decision is only a chart.',
    ],
    code: { title: 'A fast-burn alert (Prometheus)', lang: 'yaml', src: `groups:
  - name: checkout-slo          # target: 99.9% success over 30 days
    rules:
      - record: job:errors:ratio_rate5m
        expr: |
          sum by (job) (rate(http_requests_total{job="checkout",code=~"5.."}[5m]))
            / sum by (job) (rate(http_requests_total{job="checkout"}[5m]))

      - record: job:errors:ratio_rate1h
        expr: |
          sum by (job) (rate(http_requests_total{job="checkout",code=~"5.."}[1h]))
            / sum by (job) (rate(http_requests_total{job="checkout"}[1h]))

      - alert: CheckoutBurningBudgetFast
        # 14.4x burn spends 2% of the month's budget in one hour
        expr: |
          job:errors:ratio_rate1h > 14.4 * 0.001
          and job:errors:ratio_rate5m > 14.4 * 0.001
        labels: { severity: page }` },
    real: 'Google’s **Site Reliability Engineering** books popularised error budgets and burn-rate alerting, and many monitoring products now support them directly.',
    quiz: { q: 'The SLO is 99.9% over 30 days and the error rate is now 1%. What is the burn rate?', options: ['1', '10', '99', '0.1'], answer: 1, why: '1% errors against a 0.1% budget is ten times the sustainable speed: a month’s budget lasts three days.' },
  },
];
