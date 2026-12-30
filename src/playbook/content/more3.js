export const MORE3 = [
  {
    id: 'transactions', n: 41, cat: 'database', icon: '🔒', title: 'Transactions & isolation levels',
    tagline: 'Let many writers touch the same rows without corrupting each other.',
    problem: "Two customers buy the last concert ticket at the same instant. Both read “1 left”, both write “0 left”, and you have sold one ticket twice.",
    idea: [
      "A **transaction** groups statements into one unit with **ACID** guarantees: **A**tomic (all or nothing), **C**onsistent (constraints hold), **I**solated (concurrent transactions don't see each other's half-finished work) and **D**urable (committed data survives a crash).",
      "Perfect isolation (**serializable**) is slow, so databases offer weaker **isolation levels**. *Read committed* blocks **dirty reads**. *Repeatable read* also blocks **non-repeatable reads**. *Serializable* also blocks **phantoms**. Whether the **lost update** above is caught below serializable depends on the engine: PostgreSQL’s repeatable read aborts one writer, MySQL’s does not. Most engines use **MVCC** (multi-version concurrency control): plain reads see a snapshot, so they normally do not block writers.",
      "Fixes for the ticket race: an **atomic update** (`UPDATE ... SET stock = stock - 1 WHERE stock > 0`), **pessimistic locking** (`SELECT ... FOR UPDATE`), or **optimistic locking** (a version column; retry if it changed). Keep transactions short — long ones hold locks, bloat MVCC history and cause **deadlocks**, which the DB resolves by aborting one transaction; your code must retry.",
    ],
    steps: [
      { t: 'Begin', d: 'Open a transaction; reads get a snapshot.' },
      { t: 'Read and compute', d: 'Another transaction may be doing the same.' },
      { t: 'Write', d: 'Lock, version-check or use an atomic statement.' },
      { t: 'Commit or retry', d: 'On conflict or deadlock, roll back and try again.' },
    ],
    tryIt: ['Run with the naive read-then-write strategy and count oversold tickets.', 'Switch to an atomic update: oversell drops to zero.', 'Try optimistic locking and watch the retry count climb.', 'Raise concurrency: only read-then-write oversells more.'],
    terms: [{ t: 'MVCC', d: 'Keeping row versions so readers and writers do not block each other.' }, { t: 'Lost update', d: 'Two writers overwrite each other based on the same stale read.' }, { t: 'Deadlock', d: 'Two transactions each wait for a lock the other holds.' }],
    use: ['Payments, inventory and bookings.', 'Any read-modify-write on shared rows.', 'Multi-row invariants such as double-entry ledgers.'],
    watch: ['Default isolation differs per database; check yours.', 'Long transactions hurt everyone.', 'Always retry on serialization failure or deadlock.'],
    code: { title: 'Atomic stock decrement and optimistic locking (SQL)', lang: 'sql', src: `-- 1. Atomic: the check and the write are one statement
UPDATE tickets SET stock = stock - 1
WHERE event_id = 42 AND stock > 0;           -- 0 rows updated => sold out

-- 2. Pessimistic: lock the row until commit
BEGIN;
SELECT stock FROM tickets WHERE event_id = 42 FOR UPDATE;
UPDATE tickets SET stock = stock - 1 WHERE event_id = 42;
COMMIT;

-- 3. Optimistic: succeed only if nobody changed it since we read it
UPDATE tickets SET stock = stock - 1, version = version + 1
WHERE event_id = 42 AND version = 17;        -- 0 rows => reload and retry` },
    real: 'PostgreSQL defaults to read committed and offers true serializable via SSI; MySQL InnoDB defaults to repeatable read; Google Spanner offers external consistency across the globe.',
    quiz: { q: 'Which approach prevents two buyers taking the last ticket without holding a long lock?', options: ['One atomic UPDATE with WHERE stock > 0', 'Read the stock, check it in code, then write stock - 1', 'Wrap the same read and write in a transaction at Read Committed'], answer: 0, why: 'The check and the decrement happen as one atomic operation, so there is no gap for another writer.', notes: ['', 'Both buyers can read 1 before either writes, so both succeed.', 'Read Committed does not lock rows you only read, so the gap is still there.'] },
  },
  {
    id: 'consistent-hashing', n: 42, cat: 'database', icon: '💍', title: 'Consistent hashing',
    tagline: 'Add or remove a node and move only a sliver of the data.',
    problem: "With `hash(key) % N` routing (lesson 12), going from 4 to 5 nodes remaps about 80% of keys. Your cache goes cold and the database behind it drowns.",
    idea: [
      "**Consistent hashing** places both nodes and keys on a circular hash space (a **ring**). A key belongs to the first node found clockwise from its position. Adding a node steals keys only from its neighbour; removing one hands its keys to the next node. On average only **K/N** keys move, not nearly all of them.",
      "Plain rings can be lopsided. The fix is **virtual nodes**: each physical server owns many points (100–256) on the ring, which evens out load and lets stronger machines own more points. For replication, a key is stored on the next **R distinct nodes** clockwise.",
      "Used by Dynamo, Cassandra, Riak, memcached clients and CDNs. A variant, **rendezvous (HRW) hashing**, picks the node with the highest hash(node, key) score and needs no ring. Hot keys still land on one node, so consistent hashing balances keys, not traffic.",
    ],
    steps: [
      { t: 'Hash nodes onto a ring', d: 'Several virtual points per server.' },
      { t: 'Hash the key', d: 'Same function, same ring.' },
      { t: 'Walk clockwise', d: 'First node point you meet owns the key.' },
      { t: 'Resize', d: 'Only keys between the changed point and its predecessor move.' },
    ],
    tryIt: ['Add a node with modulo routing: note the % of keys moved.', 'Switch to a ring with 1 point per node and compare.', 'Raise virtual nodes to 100 and watch balance even out.', 'Lower the node count and watch the load spread over the nodes left.'],
    terms: [{ t: 'Ring', d: 'The circular hash space, wrapping at the top.' }, { t: 'Virtual node', d: 'One of many ring positions owned by a physical server.' }, { t: 'Rebalancing', d: 'Moving data when membership changes.' }],
    use: ['Distributed caches.', 'Sharded and partitioned databases.', 'Load balancing with sticky keys.'],
    watch: ['Too few virtual nodes causes hot spots.', 'Hot keys are not solved by hashing.', 'Moved keys still need a data migration.'],
    code: { title: 'A consistent-hash ring with virtual nodes (JS)', lang: 'js', src: `import { createHash } from 'node:crypto';
const h = (s) => parseInt(createHash('md5').update(s).digest('hex').slice(0, 8), 16);

export class Ring {
  constructor(vnodes = 128) { this.vnodes = vnodes; this.points = []; }   // sorted [hash, node]
  add(node) {
    for (let i = 0; i < this.vnodes; i++) this.points.push([h(node + '#' + i), node]);
    this.points.sort((a, b) => a[0] - b[0]);
  }
  remove(node) { this.points = this.points.filter(([, n]) => n !== node); }
  get(key) {
    const k = h(key);
    let lo = 0, hi = this.points.length;                 // binary search: first point >= k
    while (lo < hi) { const m = (lo + hi) >> 1; this.points[m][0] < k ? (lo = m + 1) : (hi = m); }
    return this.points[lo % this.points.length][1];      // wrap around the ring
  }
}` },
    real: 'Amazon Dynamo and Apache Cassandra partition with it; Discord and Akamai-style CDNs use ring-based routing; Google’s Maglev and “bounded-load” variants fix hot spots.',
    quiz: { q: 'Roughly how many keys move when you add one node to a ring of N nodes?', options: ['About 1/N of them', 'About half of them, because the ring is split again', 'Nearly all of them, because N has changed'], answer: 0, why: 'The new node takes over only the slice between itself and its predecessor, about K/N keys.', notes: ['', 'Only one slice of the ring is split. The other nodes keep their keys.', 'That is what happens with hash(key) % N. Avoiding it is the point of the ring.'] },
  },
  {
    id: 'raft', n: 43, cat: 'architecture', icon: '🛶', title: 'Consensus & Raft',
    tagline: 'Many machines agree on one log, even when some of them die.',
    problem: "Three database replicas must agree on the order of writes. If the leader crashes mid-write, how do the survivors decide what was committed — without two of them each claiming leadership?",
    idea: [
      "**Consensus** lets a cluster agree on a single value or an ordered **log**, tolerating minority failures. **Raft** (and Paxos before it) is the algorithm behind etcd, Consul, CockroachDB and Kafka's KRaft. It needs a **majority quorum**: 3 nodes tolerate 1 failure, 5 tolerate 2.",
      "Raft splits the problem. **Leader election**: nodes start as followers; if one hears no heartbeat for a random timeout it becomes a **candidate**, bumps the **term** and asks for votes; a majority makes it leader (lesson 33). **Log replication**: clients write to the leader, which appends the entry and sends it to followers; once a **majority** has stored it, the entry is **committed** and applied.",
      "Safety rule: a candidate can only win if its log is at least as up to date as a majority's, so committed entries are never lost. A partitioned minority can't commit anything — it chooses **consistency over availability** (CAP, lesson 23). More nodes mean more fault tolerance but slower writes, because the quorum grows.",
    ],
    steps: [
      { t: 'Elect a leader', d: 'Randomised timeouts avoid split votes.' },
      { t: 'Append and replicate', d: 'Leader sends the entry to followers.' },
      { t: 'Commit on majority', d: 'Acknowledged by N/2 + 1 nodes.' },
      { t: 'Survive failure', d: 'New election; the up-to-date node wins.' },
    ],
    tryIt: ['Write with 5 nodes up: it commits.', 'Kill 2 nodes: still commits (3 of 5).', 'Kill a third: no majority, writes stall.', 'Kill the leader and watch a new term begin.'],
    terms: [{ t: 'Quorum', d: 'A majority of nodes, N/2 + 1.' }, { t: 'Term', d: 'A logical election epoch; higher terms win.' }, { t: 'Replicated log', d: 'The ordered list of commands every node applies.' }],
    use: ['Metadata and coordination stores (etcd, ZooKeeper).', 'Strongly consistent databases.', 'Leader election and distributed locks.'],
    watch: ['Needs an odd number of nodes to be efficient.', 'Cross-region quorums add latency to every write.', 'Do not implement it yourself; use a proven library.'],
    code: { title: 'Writing through a Raft-backed store (etcd, Node.js)', lang: 'js', src: `import { Etcd3 } from 'etcd3';
const client = new Etcd3({ hosts: ['etcd-1:2379', 'etcd-2:2379', 'etcd-3:2379'] });

// A write returns only after a majority of etcd nodes have persisted it (Raft commit)
await client.put('config/feature-x').value('on');

// Linearizable read: goes through the leader, so it never returns stale data
const v = await client.get('config/feature-x').string();

// Compare-and-swap built on the replicated log
const { succeeded } = await client.if('config/owner', 'Create', '==', 0)
  .then(client.put('config/owner').value(process.env.POD_NAME)).commit();` },
    real: 'etcd (Kubernetes’ brain), Consul, TiKV, CockroachDB and Kafka’s KRaft all run Raft; Google Chubby and ZooKeeper (ZAB) solve the same problem.',
    quiz: { q: 'In a 5-node Raft cluster, how many nodes can fail while writes still commit?', options: ['2', '1', '3'], answer: 0, why: 'A majority of 5 is 3, so up to 2 nodes can be down and the remaining 3 can still commit.', notes: ['', 'That is the limit for a 3-node cluster.', 'Only 2 nodes would remain. That is not a majority of 5, so nothing can commit.'] },
  },
  {
    id: 'slo', n: 44, cat: 'reliability', icon: '🎯', title: 'SLIs, SLOs & error budgets',
    tagline: 'Decide how reliable is reliable enough — then spend the difference.',
    problem: "Product wants features weekly, ops wants zero risk, and nobody can say what “reliable” means. Every outage becomes an argument.",
    idea: [
      "An **SLI** (service level indicator) is a measurement: the fraction of requests that succeed or finish under 300 ms. An **SLO** (objective) is the target for it: 99.9% over 30 days. An **SLA** is the contractual promise with penalties, usually looser than the SLO.",
      "The gap to 100% is the **error budget**: at 99.9% over 30 days you may be bad for about 43 minutes. While budget remains, ship features and take risks; when it is spent, freeze launches and fix reliability. That turns the dev-vs-ops debate into a shared number. 100% is the wrong target — it is unaffordable, and users' own networks fail more often.",
      "Alert on **burn rate** (how fast the budget is being consumed) instead of raw errors: a fast burn pages someone now, a slow burn opens a ticket. Pick SLIs users feel (availability, latency, freshness), measure at the edge, and keep SLOs few and meaningful.",
    ],
    steps: [
      { t: 'Choose SLIs', d: 'What the user experiences.' },
      { t: 'Set SLOs', d: 'A target and a window.' },
      { t: 'Track the budget', d: 'Allowed bad minutes or requests, and how much is left.' },
      { t: 'Act on burn', d: 'Page on fast burn; freeze risky changes when exhausted.' },
    ],
    tryIt: ['Move the SLO from 99% to 99.99% and watch the budget shrink.', 'Add an incident of 20 minutes and see how much budget is left.', 'Raise the burn rate and note when the page triggers.', 'Compare the budget for a 7-day and a 30-day window.'],
    terms: [{ t: 'SLI', d: 'A measured ratio of good events to total events.' }, { t: 'Error budget', d: '100% minus the SLO: the allowed unreliability.' }, { t: 'Burn rate', d: 'Speed of budget use; 1 means exactly on target.' }],
    use: ['Balancing feature velocity and stability.', 'Alerting that avoids noise.', 'Setting expectations with customers.'],
    watch: ['SLOs too tight make teams ship nothing.', 'Measure from the user\'s side, not the server\'s.', 'An SLO nobody acts on is decoration.'],
    code: { title: 'Multi-window burn-rate alert for a 99.9% SLO (Prometheus)', lang: 'yaml', src: `groups:
  - name: slo-checkout
    rules:
      - alert: CheckoutErrorBudgetFastBurn
        # 14.4x burn over 1h AND 5m => 2% of a 30-day budget gone in an hour
        expr: |
          (sum(rate(http_requests_total{job="checkout",code=~"5.."}[1h])) / sum(rate(http_requests_total{job="checkout"}[1h])) > (14.4 * 0.001))
          and
          (sum(rate(http_requests_total{job="checkout",code=~"5.."}[5m])) / sum(rate(http_requests_total{job="checkout"}[5m])) > (14.4 * 0.001))
        labels: { severity: page }
        annotations: { summary: "Checkout is burning its error budget 14x too fast" }` },
    real: 'Google’s SRE books popularised SLOs and error budgets; Datadog, Nobl9 and Sloth productise them, and many teams freeze releases when the budget runs out.',
    quiz: { q: 'A 99.9% SLO over 30 days allows roughly how much downtime?', options: ['~43 minutes', '~4 minutes', '~7 hours'], answer: 0, why: '0.1% of 30 days is 43.2 minutes — that is the error budget.', notes: ['', 'That is 99.99%, one nine more.', 'That is 99%, one nine less.'] },
  },
  {
    id: 'owasp', n: 45, cat: 'architecture', icon: '🛑', title: 'OWASP Top 10 essentials',
    tagline: 'The handful of mistakes behind most real-world breaches.',
    problem: "A search box, a profile page and an image-fetch feature. Each one looks harmless — and each is a classic way for attackers to read your database, hijack sessions or reach your internal network.",
    idea: [
      "The **OWASP Top 10** ranks the most common web risks. The recurring ones: **Injection** (untrusted input becomes code: SQL, shell), **Broken access control** (changing `/orders/17` to `/orders/18` shows someone else's data — an **IDOR**), **Cryptographic failures** (plaintext, weak hashes), **Security misconfiguration**, **Software supply chain failures** (vulnerable or tampered dependencies) and **Authentication failures**. **SSRF** (the server is tricked into fetching internal URLs such as cloud metadata) had its own entry in 2021; the 2025 edition counts it as broken access control.",
      "Defences are mostly discipline. Use **parameterised queries**, never string concatenation. Check **authorisation on every request on the server**, per object, not just login. **Escape output** (and set a CSP) to stop XSS; use **SameSite cookies** and CSRF tokens. Hash passwords with **argon2/bcrypt**. Allow-list outbound URLs. Keep dependencies patched and secrets out of code.",
      "Think in layers (**defence in depth**): validate input, enforce least privilege, log and alert on anomalies, and assume one layer will fail. Security is a property of the whole system, so add automated scanning (SAST, dependency audit) to CI (lesson 27).",
    ],
    steps: [
      { t: 'Treat input as hostile', d: 'Validate and parameterise.' },
      { t: 'Authorise every object', d: 'Check ownership server-side.' },
      { t: 'Harden defaults', d: 'Headers, least privilege, no debug in prod.' },
      { t: 'Monitor and patch', d: 'Scan dependencies; alert on abuse.' },
    ],
    tryIt: ['Submit the classic `\' OR 1=1 --` login against the vulnerable query.', 'Switch to parameterised queries and retry.', 'Change the order id in the URL with and without an ownership check.', 'Look at the query text: with parameters, what you type never becomes part of the SQL.'],
    terms: [{ t: 'Injection', d: 'Input interpreted as commands rather than data.' }, { t: 'IDOR', d: 'Insecure direct object reference: guessing ids to reach others’ data.' }, { t: 'SSRF', d: 'Tricking the server into making requests for the attacker.' }],
    use: ['Every public-facing endpoint.', 'Code review checklists.', 'Compliance and penetration-test prep.'],
    watch: ['Client-side checks are not security.', 'Verbose errors leak internals.', 'New features reintroduce old bugs; test them.'],
    code: { title: 'Parameterised query plus ownership check (Express + pg)', lang: 'js', src: `app.get('/orders/:id', requireAuth, async (req, res) => {
  // 1. Parameterised: the id is data, never SQL text
  // 2. Ownership in the WHERE clause: user A can never read user B's order (no IDOR)
  const { rows } = await pool.query(
    'SELECT id, total, status FROM orders WHERE id = $1 AND user_id = $2',
    [req.params.id, req.user.id],
  );
  if (!rows.length) return res.sendStatus(404);          // same answer for "missing" and "not yours"
  res.json(rows[0]);
});` },
    real: 'Broken access control is number one in both the 2021 and 2025 OWASP lists, while injection has slipped from first (2017) to third and then fifth; the 2019 Capital One breach was an SSRF reaching cloud metadata credentials.',
    quiz: { q: 'What is the most reliable defence against SQL injection?', options: ['Parameterised queries', 'Escaping quote characters in every input', 'Strict validation in the browser'], answer: 0, why: 'Parameters are sent separately from the SQL text, so input can never change the query structure.', notes: ['', 'Easy to miss one place, and numeric fields can be attacked without any quotes.', 'An attacker can skip the browser and send the request directly.'] },
  },
  {
    id: 'cache-stampede', n: 46, cat: 'scale', icon: '🐘', title: 'Cache stampede & invalidation',
    tagline: 'When one expired key sends a thousand requests to the database.',
    problem: "A hot product page is cached for 60 seconds. The instant it expires, 5,000 concurrent requests all miss, all hit the database and all rebuild the same value. The database falls over.",
    idea: [
      "A **cache stampede** (thundering herd) happens when many requests miss the same key at once. Defences: **request coalescing / single-flight** (one request rebuilds, the others wait for it), a **lock or lease** on rebuild, **TTL jitter** so keys don't expire together, and **stale-while-revalidate** (serve the old value while one worker refreshes in the background).",
      "Related failures: **cache penetration** (requests for keys that never exist bypass the cache every time — cache the “not found” result briefly or use a Bloom filter, lesson 34) and **cache avalanche** (many keys expiring together or the cache dying — add jitter and warm replicas).",
      "**Invalidation** is the hard part: pick TTLs for tolerable staleness, **delete on write** (cache-aside), or publish **change events** to evict keys. Prefer deleting over updating the cache from the write path to avoid race conditions.",
    ],
    steps: [
      { t: 'Key expires', d: 'Many requests miss together.' },
      { t: 'One request wins', d: 'Single-flight or a lock elects a rebuilder.' },
      { t: 'Others wait or get stale', d: 'No duplicate database work.' },
      { t: 'Refill with jitter', d: 'Spread the next expiry.' },
    ],
    tryIt: ['Expire the key with protection off: count database hits.', 'Turn on single-flight and repeat.', 'Enable stale-while-revalidate and watch latency stay flat.', 'Raise concurrency to see the unprotected spike grow.'],
    terms: [{ t: 'Single-flight', d: 'Collapsing concurrent identical requests into one.' }, { t: 'Stale-while-revalidate', d: 'Serve old data while refreshing it asynchronously.' }, { t: 'Negative caching', d: 'Caching “does not exist” answers.' }],
    use: ['Hot keys: home pages, product pages, leaderboards.', 'Expensive computed values.', 'Any cache in front of a database.'],
    watch: ['Locks need timeouts so a crashed rebuilder does not block everyone.', 'Stale data must be acceptable for the use case.', 'Jitter every TTL, not just some.'],
    code: { title: 'Single-flight cache fill with stale fallback (Node.js)', lang: 'js', src: `// Coalesces within ONE server process. With many servers, add a lock in Redis too.
const inflight = new Map();                       // key -> Promise

export async function getCached(key, load, ttl = 60) {
  const hit = await redis.get(key);
  if (hit) return JSON.parse(hit);

  if (!inflight.has(key)) {                       // only the first miss does the work
    inflight.set(key, (async () => {
      try {
        const value = await load();
        const jitter = Math.floor(Math.random() * ttl * 0.2);
        await redis.set(key, JSON.stringify(value), 'EX', ttl + jitter);
        await redis.set(key + ':stale', JSON.stringify(value), 'EX', ttl * 10);
        return value;
      } catch (e) {
        const stale = await redis.get(key + ':stale'); // serve old data rather than fail
        if (stale) return JSON.parse(stale);
        throw e;
      } finally { inflight.delete(key); }
    })());
  }
  return inflight.get(key);                        // everyone else awaits the same promise
}` },
    real: 'Facebook’s memcache paper introduced leases to stop herds; Go’s singleflight package, Varnish “grace mode” and CDN stale-while-revalidate headers are the same idea.',
    quiz: { q: 'Which technique lets only one request rebuild an expired hot key?', options: ['Single-flight / request coalescing', 'Giving every key a longer TTL', 'Adding random jitter to TTLs'], answer: 0, why: 'Concurrent misses share one in-flight rebuild instead of each querying the database.', notes: ['', 'The key still expires in the end, and then every request misses at once.', 'Jitter stops many keys expiring together. It does not limit the misses on one hot key.'] },
  },
  {
    id: 'zero-downtime-migrations', n: 47, cat: 'database', icon: '🚚', title: 'Zero-downtime migrations',
    tagline: 'Change the schema while the application keeps serving traffic.',
    problem: "You need to change a column on a 500-million-row table. Some `ALTER TABLE` operations, such as changing its type, rewrite the table and lock it for many minutes. Even an instant rename breaks things, because old and new app versions run side by side during every deploy.",
    idea: [
      "Safe migrations follow **expand → migrate → contract**. **Expand**: add the new column or table (nullable, no default rewrite) — old code ignores it. **Migrate**: deploy code that **writes to both**, **backfill** old rows in small batches, then switch reads to the new column. **Contract**: once nothing uses the old one, drop it in a later release.",
      "Every step must be compatible with the **previous** and **next** app version, because deploys are rolling (lesson 27). Never rename or drop in one step; avoid operations that take long locks (adding an index → `CREATE INDEX CONCURRENTLY`; adding a constraint → add `NOT VALID`, then validate).",
      "Backfill with small batches and pauses to protect replicas and replication lag (lesson 11). Use tools such as gh-ost or pt-online-schema-change for huge MySQL tables. Keep migrations in version control, run them separately from code deploys, and always have a rollback plan.",
    ],
    steps: [
      { t: 'Expand', d: 'Add the new structure alongside the old.' },
      { t: 'Dual-write + backfill', d: 'New and old stay in sync.' },
      { t: 'Switch reads', d: 'Verify, then flip with a flag.' },
      { t: 'Contract', d: 'Remove the old column in a later release.' },
    ],
    tryIt: ['Run the naive one-step rename and watch requests fail.', 'Run the 4-phase plan and see errors stay at zero.', 'Make the rolling deploy longer: the one-step rename fails more requests. A bigger table in the phased plan still fails none.', 'Say which of the four phases you could still roll back, and why.'],
    terms: [{ t: 'Expand/contract', d: 'Add new, move traffic, then remove old.' }, { t: 'Backfill', d: 'Copying historical data into the new structure.' }, { t: 'Online schema change', d: 'Altering a table without blocking reads or writes.' }],
    use: ['Renaming or splitting columns.', 'Changing data types.', 'Adding constraints and indexes to big tables.'],
    watch: ['Never combine schema change and dependent code in one deploy.', 'Backfills can spike load; throttle them.', 'Remember to actually do the contract step.'],
    code: { title: 'Expand/contract: rename users.fullname to users.name (PostgreSQL)', lang: 'sql', src: `-- Release 1 (expand): additive, instant
ALTER TABLE users ADD COLUMN name text;

-- App now writes BOTH columns; then backfill in small batches
UPDATE users SET name = fullname
WHERE id BETWEEN 1 AND 10000 AND name IS NULL;   -- repeat per range, sleep between

-- Release 2: reads switch to "name" behind a feature flag (lesson 37)
ALTER TABLE users ADD CONSTRAINT name_nn CHECK (name IS NOT NULL) NOT VALID;
ALTER TABLE users VALIDATE CONSTRAINT name_nn;   -- scans without blocking writes

-- Release 3 (contract): first deploy code that no longer reads OR writes fullname, then:
ALTER TABLE users DROP COLUMN fullname;` },
    real: 'GitHub’s gh-ost, Stripe’s online migrations and Shopify’s Ghostferry all exist because large tables cannot be locked; Rails’ strong_migrations gem blocks unsafe changes.',
    quiz: { q: 'Why must a column rename be done in several releases?', options: ['Old and new app versions run side by side during rollout', 'A rename rewrites every row, so it has to be done in batches', 'A rename cannot be rolled back once it has been committed'], answer: 0, why: 'During a rolling deploy both code versions are live, so each schema state must work for both.', notes: ['', 'In most databases a rename only changes metadata and is almost instant.', 'You can rename it back. The problem is the running code that still uses the other name.'] },
  },
  {
    id: 'feed-fanout', n: 48, cat: 'architecture', icon: '📰', title: 'News feed: fan-out on write vs read',
    tagline: 'How a social feed shows your friends’ posts in milliseconds.',
    problem: "A user with 200 followers posts, and a celebrity with 50 million followers posts. Building every follower's feed on demand is too slow; pre-building 50 million feeds on every post is too heavy.",
    idea: [
      "**Fan-out on read (pull)**: store posts once; when you open the app, fetch the latest posts of everyone you follow and merge them. Writes are cheap, reads are expensive — and slow for users who follow many accounts.",
      "**Fan-out on write (push)**: when someone posts, insert the post id into a precomputed **feed list** (a Redis sorted set, lesson 6) for each follower. Reads become a single fast lookup, but one post by a celebrity triggers millions of writes and delays.",
      "The industry answer is **hybrid**: push for normal users, **pull for celebrities** — at read time, merge your precomputed feed with posts from the few huge accounts you follow. Feed lists hold only ids; content is fetched from a cache. Ranking, pagination (lesson 13) and deleting posts add more moving parts, and fan-out jobs run through queues (lesson 8).",
    ],
    steps: [
      { t: 'User posts', d: 'Saved once in the post store.' },
      { t: 'Fan out', d: 'Worker pushes the id to followers’ feeds — unless celebrity.' },
      { t: 'Read', d: 'Fetch the feed list plus celebrity posts.' },
      { t: 'Hydrate and rank', d: 'Load post bodies from cache and order them.' },
    ],
    tryIt: ['Set followers to 200 and compare write and read cost per strategy.', 'Raise followers to 5 million: push write cost explodes.', 'Switch to hybrid and take followers past 100,000.', 'Increase feed reads per user and see pull get expensive.'],
    terms: [{ t: 'Fan-out', d: 'Delivering one event to many recipients.' }, { t: 'Hydration', d: 'Turning ids into full post objects.' }, { t: 'Hybrid model', d: 'Push for most, pull for outliers.' }],
    use: ['Social timelines and activity feeds.', 'Notification inboxes.', 'Any one-to-many delivery.'],
    watch: ['Celebrity writes can swamp the queue.', 'Inactive users: skip pre-building their feeds.', 'Deletes and blocks must propagate to precomputed feeds.'],
    code: { title: 'Hybrid fan-out with a celebrity threshold (Node.js + Redis)', lang: 'js', src: `const CELEB = 100_000;

export async function onPost(post) {
  await db.posts.insert(post);
  const n = await followerCount(post.authorId);
  if (n >= CELEB) return;                              // celebrities are pulled at read time
  for await (const batch of followersBatches(post.authorId, 1000)) {
    const pipe = redis.pipeline();
    for (const uid of batch) {
      pipe.zadd('feed:' + uid, post.ts, post.id);
      pipe.zremrangebyrank('feed:' + uid, 0, -801);    // keep newest 800 ids
    }
    await pipe.exec();                                 // run through a queue worker in production
  }
}

export async function readFeed(uid) {
  const ids = await redis.zrevrange('feed:' + uid, 0, 49);
  const celeb = await recentPostsOf(await followedCelebrities(uid));   // pull side
  return rank(await hydrate([...ids, ...celeb.map((p) => p.id)]));
}` },
    real: 'Twitter used fan-out on write into Redis timelines and handled very large accounts separately; Instagram and Facebook use ranking pipelines on top of similar hybrids.',
    quiz: { q: 'Why do large feeds usually use a hybrid fan-out?', options: ['Pushing a celebrity post to millions of feeds costs too much, so it is pulled', 'Pulling is too slow for everyone, so celebrities are pushed first', 'Pushed feeds cannot be ranked, so a second copy has to be pulled'], answer: 0, why: 'Push is great for most users, but outliers with huge follower counts are cheaper to merge at read time.', notes: ['', 'It is the other way round: celebrity posts are the ones that are pulled.', 'A pushed feed can still be ranked when it is read.'] },
  },
  {
    id: 'outbox-cdc', n: 49, cat: 'architecture', icon: '📤', title: 'Transactional outbox & CDC',
    tagline: 'Save to the database and publish an event — without losing either.',
    problem: "Your service writes an order to the database, then publishes “OrderPlaced” to Kafka. The process crashes in between. The order exists but no one ever hears about it — or, in the other order, the event goes out for an order that never saved.",
    idea: [
      "You can't atomically update a database and a message broker (no shared transaction — lesson 32). The **transactional outbox** fixes this: in the **same local transaction** that writes the order, insert an event row into an **outbox** table. Commit makes both durable together.",
      "A separate **relay** publishes outbox rows to the broker and marks them sent. Either it **polls** the table or, better, uses **change data capture (CDC)** — tools like Debezium read the database's write-ahead log and stream changes with low latency and no extra queries.",
      "Delivery is **at-least-once**: the relay may publish twice after a crash, so consumers must be **idempotent** (lesson 25) — dedupe on the event id. Order is preserved per aggregate if you partition by key. CDC is also how you keep search indexes (lesson 36), caches and warehouses in sync without dual writes.",
    ],
    steps: [
      { t: 'Write business row + outbox row', d: 'One atomic transaction.' },
      { t: 'Relay reads outbox', d: 'Polling or CDC from the WAL.' },
      { t: 'Publish to the broker', d: 'At least once, keyed for ordering.' },
      { t: 'Consumers dedupe', d: 'Idempotent handling by event id.' },
    ],
    tryIt: ['Crash between the DB write and publish with dual-write: an event is lost.', 'Turn on the outbox and repeat: nothing is lost.', 'Enable relay retries and watch duplicates appear.', 'Turn on consumer dedupe: effects happen once.'],
    terms: [{ t: 'Outbox', d: 'A table of events written in the same transaction as the data.' }, { t: 'CDC', d: 'Streaming database changes from its log.' }, { t: 'Dual write', d: 'Writing two systems separately — the bug the outbox avoids.' }],
    use: ['Microservices publishing domain events.', 'Keeping search, cache and analytics in sync.', 'Sagas and event sourcing.'],
    watch: ['Outbox tables need cleanup.', 'Relay lag delays events.', 'Duplicates are normal; design for them.'],
    code: { title: 'Outbox write plus a polling relay (Node.js + pg)', lang: 'js', src: `// 1. Business write and event in ONE transaction
await db.tx(async (t) => {
  const order = await t.one('INSERT INTO orders(user_id,total) VALUES($1,$2) RETURNING id', [uid, total]);
  await t.none('INSERT INTO outbox(id,topic,key,payload) VALUES(gen_random_uuid(),$1,$2,$3)',
    ['orders.placed', String(order.id), JSON.stringify({ orderId: order.id, total })]);
});

// 2. Relay (or let Debezium tail the WAL instead of polling)
// Run one relay if the order of events with the same key matters.
for (;;) {
  await db.tx(async (t) => {                          // row locks last until commit
    const rows = await t.any('SELECT * FROM outbox WHERE sent_at IS NULL ORDER BY created_at LIMIT 100 FOR UPDATE SKIP LOCKED');
    for (const r of rows) {
      await producer.send({ topic: r.topic, messages: [{ key: r.key, value: r.payload, headers: { id: r.id } }] });
      await t.none('UPDATE outbox SET sent_at = now() WHERE id = $1', [r.id]);
    }
  });                                                 // crash before commit => sent again, so dedupe downstream
  await new Promise((done) => setTimeout(done, 500));
}` },
    real: 'Debezium streams MySQL/Postgres changes into Kafka; Uber, Shopify and many banks use outbox patterns for reliable events; DynamoDB Streams offers the same idea natively.',
    quiz: { q: 'Why does the outbox pattern still require idempotent consumers?', options: ['The relay can crash after publishing and publish again', 'The outbox row and the business row can commit separately', 'The relay may publish events that were later rolled back'], answer: 0, why: 'A crash after publish but before marking sent causes a resend, so consumers must tolerate duplicates.', notes: ['', 'They commit in one transaction. That is the guarantee the pattern gives.', 'Rolled-back rows never become visible in the outbox, so they are never sent.'] },
  },
  {
    id: 'backpressure', n: 50, cat: 'reliability', icon: '🚰', title: 'Backpressure & load shedding',
    tagline: 'When work arrives faster than you can finish it, say no early.',
    problem: "Traffic spikes to 3× capacity. Queues grow without bound, latency climbs to minutes, memory runs out and the service crashes — after wasting effort on requests whose users already gave up.",
    idea: [
      "A system is stable only when work arrives more slowly, on average, than it can be finished. Otherwise, **queues grow without limit** (Little's law: latency = queue length ÷ throughput). **Backpressure** pushes the pressure back to producers: bounded queues, blocking or slowing writers, TCP windows, `429` / `503` with `Retry-After`, consumer-driven pull (lesson 8) and reactive streams.",
      "**Load shedding** deliberately drops work to protect the rest: reject the excess immediately, prefer **LIFO** (newest first, because older requests are likely abandoned), drop **low-priority** traffic first and enforce **deadlines** (don't process a request whose timeout has passed — lesson 16). A fast “no” is better than a slow “yes”.",
      "Pair it with **admission control** (limit concurrency per server — bulkheads, lesson 26), **autoscaling** (lesson 4, which is slow, so shedding covers the gap), and **client retries with jitter** so the shed traffic doesn't return as a storm. Monitor queue depth and age, not just CPU.",
    ],
    steps: [
      { t: 'Detect overload', d: 'Queue depth, latency or concurrency crosses a limit.' },
      { t: 'Bound the queue', d: 'Fixed size; never unbounded.' },
      { t: 'Shed or push back', d: 'Reject fast, lowest priority first.' },
      { t: 'Recover', d: 'Scale out; clients back off with jitter.' },
    ],
    tryIt: ['Send 3× capacity with an unbounded queue: latency explodes.', 'Bound the queue and shed the excess: latency stays flat.', 'Switch the policy to LIFO + priority and compare the wait for served requests.', 'Still on LIFO + priority, check that checkout is served when other traffic is shed.'],
    terms: [{ t: 'Backpressure', d: 'A signal that slows producers to match consumers.' }, { t: 'Load shedding', d: 'Intentionally rejecting work to stay healthy.' }, { t: 'Admission control', d: 'Deciding at the door whether to accept work.' }],
    use: ['Spiky public APIs.', 'Queue consumers and stream pipelines.', 'Protecting databases from upstream surges.'],
    watch: ['Unbounded queues hide the problem until the crash.', 'Shedding the wrong traffic hurts revenue; prioritise.', 'Aggressive client retries can undo your protection.'],
    code: { title: 'Bounded concurrency with fast rejection (Express middleware)', lang: 'js', src: `const MAX_INFLIGHT = 200;
let inflight = 0;

export function shed(req, res, next) {
  const critical = req.path.startsWith('/checkout');
  const limit = critical ? MAX_INFLIGHT : MAX_INFLIGHT * 0.7;       // low priority sheds first
  if (inflight >= limit) {
    res.set('Retry-After', '2');
    return res.status(503).json({ error: 'overloaded, retry shortly' });   // fast no
  }
  const deadline = Number(req.get('x-deadline-ms') || 0);
  if (deadline && Date.now() > deadline) return res.sendStatus(504);     // caller already gave up
  inflight++;
  res.on('finish', () => { inflight--; });
  res.on('close', () => { if (!res.writableFinished) inflight--; });
  next();
}` },
    real: 'Google’s SRE book describes client-side throttling and criticality-based shedding; Netflix’s concurrency limits library adapts limits automatically; Envoy and gRPC expose load-shedding hooks.',
    quiz: { q: 'Why is a fast 503 often better than letting requests queue during overload?', options: ['It keeps latency bounded and saves capacity for requests that can still succeed', 'Clients retry a 503 straight away, so the work finishes sooner', 'Queued requests are lost when the server restarts, but rejected ones are not'], answer: 0, why: 'Queued requests become slow and often abandoned; rejecting early preserves capacity for work that can still finish in time.', notes: ['', 'Instant retries add load. Clients should back off before they retry.', 'A rejected request is not saved anywhere. Durability is not the reason.'] },
  },
];
