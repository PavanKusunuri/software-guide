const s = (t, d) => ({ t, d });

export const STORAGE = [
  {
    id: 'sql-nosql', n: 48, cat: 'database', icon: '🗂️', title: 'SQL vs NoSQL: choosing a database',
    tagline: 'Five families of databases, and the question that picks between them.',
    problem: "“NoSQL scales, SQL doesn’t.” So the team puts orders, stock and payments in a document database. A year later they are writing joins and transactions by hand in application code, and getting them wrong.",
    idea: [
      "**Relational (SQL)** databases store rows in tables with a fixed schema, and offer joins and **transactions**. You can ask questions you did not plan for. They are the right default, and a single modern server handles thousands of transactions per second.",
      "**NoSQL** is a group of specialists. **Key-value** stores (Redis, DynamoDB) look things up by one key, very fast. **Document** stores (MongoDB) keep a whole nested object together. **Wide-column** stores (Cassandra, Bigtable) swallow huge write volumes across many machines. **Graph** databases (Neo4j) follow relationships many steps deep. **Time-series** databases (InfluxDB, TimescaleDB) store measurements over time and compress them well.",
      "The real question is: **do you know your queries in advance?** NoSQL stores are fast because you shape the data around a few known queries. If new questions keep appearing, or several records must change together, use SQL. Many systems use more than one kind (**polyglot persistence**), but each extra database is one more thing to run, back up and keep in sync.",
    ],
    steps: [
      s('Write down the queries', 'The exact reads and writes, with their frequency.'),
      s('Mark what must be atomic', 'Money and stock need transactions.'),
      s('Check the size', 'Does it fit on one big machine for the next few years?'),
      s('Choose the simplest fit', 'Start with SQL. Add a specialist when a measured need appears.'),
    ],
    tryIt: ['Answer the questions for a shop: the relational family wins clearly.', 'Untick both boxes, then choose “one known key” and “millions per second”: key-value and wide-column take over.', 'With the boxes still unticked, choose “relationships many steps deep”: the graph database wins.', 'Now tick “several records must change together” and see who falls back.'],
    terms: [s('Schema', 'The agreed shape of the data. SQL checks it when you write; many NoSQL stores leave it to your code.'), s('BASE', 'Basically Available, Soft state, Eventual consistency: the relaxed counterpart of ACID.'), s('Polyglot persistence', 'Using several databases, each for what it does best.')],
    use: ['SQL: business data, reports, anything with money.', 'Key-value: sessions, carts, caches. Document: product catalogues, profiles.', 'Wide-column: messages, events, sensor data at huge scale.'],
    watch: ['“Schemaless” only means the schema is hidden in your code.', 'In key-based stores, one unplanned query may need a full scan.', 'Some NoSQL databases do offer transactions, usually with limits. Read them carefully.'],
    code: { title: 'The same data, modelled two ways', lang: 'text', src: `-- SQL: normalised. Any question is possible.
SELECT o.id, sum(i.qty * i.price)
FROM orders o JOIN order_items i ON i.order_id = o.id
WHERE o.user_id = 42 GROUP BY o.id;

# DynamoDB: shaped for ONE question, "orders of a user, newest first"
PK = USER#42      SK = ORDER#2026-03-01#981
{ total: 59.90, items: [ { sku: 'A1', qty: 2 }, ... ] }
# Query PK = USER#42, ScanIndexForward = false, Limit = 20
# "Who bought sku A1?" now needs another index or a full scan.` },
    real: 'Discord wrote publicly about moving its messages from MongoDB to Cassandra, and later to ScyllaDB, because its access pattern was simple and the volume enormous. Most companies never reach that point.',
    quiz: { q: 'You are building billing for a small online shop. Which database is the sensible first choice?', options: ['Cassandra, to be ready for scale', 'A graph database', 'A relational database such as PostgreSQL', 'Redis only'], answer: 2, why: 'Billing needs transactions, joins and unexpected reports, and the data easily fits on one server.' },
  },
  {
    id: 'normalization', n: 49, cat: 'database', icon: '🧹', title: 'Normalisation & denormalisation',
    tagline: 'Store each fact once. Then break the rule on purpose, where reads hurt.',
    problem: "The customer’s address is copied into every order row. They move house, you update 3 of 40 rows, and now nobody knows which address is right.",
    idea: [
      "**Normalising** means storing each fact in exactly **one** place and pointing to it with a key. It prevents three classic problems: changing a fact in some rows but not others (**update anomaly**), being unable to store a customer who has no orders (**insert anomaly**), and losing the customer when you delete their last order (**delete anomaly**).",
      "The **normal forms** are a checklist. First: one value per cell. Second: every column depends on the **whole** key. Third: columns depend on **nothing but** the key. Third normal form is a good target for everyday systems.",
      "Then **denormalise deliberately**: copy or pre-compute data so a very frequent read avoids joins. Examples are a `comment_count` column, a **materialised view** (a stored query result) or a search document. You trade slower, more complicated writes for fast reads, and you need a clear plan for keeping the copies correct. Watch out for the **N+1 problem** too: fetching a list and then running one query per item.",
    ],
    steps: [
      s('Normalise first', 'Give each kind of thing its own table and its own key.'),
      s('Measure', 'Find the read that is both frequent and slow.'),
      s('Try cheaper fixes', 'An index, a better query, or a cache.'),
      s('Copy on purpose', 'Name the single source of truth, and automate the update of every copy.'),
    ],
    tryIt: ['In the flat table press “Asha moves house”, updating only one row: the data now contradicts itself.', 'Do the same in the normalised design: one row changes and everything is right.', 'Raise the reads per write to 100 and compare the work: the pre-computed copy wins.', 'Set reads per write to 1: now the copy costs more than it saves.'],
    terms: [s('Third normal form', 'Every column depends on the key, the whole key, and nothing but the key.'), s('Materialised view', 'A query result saved like a table and refreshed when needed.'), s('Anomaly', 'A contradiction or loss caused by storing the same fact twice.')],
    use: ['Normalise systems that take writes: orders, users, payments.', 'Denormalise read-heavy pages, feeds, reports and search.'],
    watch: ['Keep historical facts as copies on purpose: an invoice must show the address at that time.', 'Counters updated by many users at once become a hot row.', 'An ORM can hide N+1 queries. Log the number of queries per request.'],
    code: { title: 'One fact, one place, plus a controlled copy', lang: 'sql', src: `CREATE TABLE customers (id bigint PRIMARY KEY, name text, city text);
CREATE TABLE orders (
  id bigint PRIMARY KEY,
  customer_id bigint REFERENCES customers(id),
  total numeric, created_at timestamptz
);

-- Denormalised on purpose, for the dashboard
CREATE MATERIALIZED VIEW sales_by_city AS
  SELECT c.city, date_trunc('day', o.created_at) AS day, sum(o.total) AS total
  FROM orders o JOIN customers c ON c.id = o.customer_id
  GROUP BY 1, 2;
CREATE UNIQUE INDEX ON sales_by_city (city, day);

REFRESH MATERIALIZED VIEW CONCURRENTLY sales_by_city;  -- e.g. every 5 minutes` },
    real: 'Data warehouses go the other way on purpose: a “star schema” with wide, repeated descriptions is easier and faster to analyse, because the data is loaded once and rarely edited.',
    quiz: { q: 'When is denormalising a good idea?', options: ['Always, joins are bad', 'When a frequent, measured read is too slow and you can keep the copy correct', 'When you do not know the queries yet', 'When you want to save disk space'], answer: 1, why: 'It is a trade: faster reads for harder writes and possible contradictions. Only pay for it where you measured the need.' },
  },
  {
    id: 'isolation', n: 50, cat: 'database', icon: '🧪', title: 'ACID & isolation levels',
    tagline: 'What happens when two transactions touch the same data at once.',
    problem: "Two people withdraw money at the same second. Both transactions read a balance of 100, both check that 100 is enough, and both pay out 80. Your bank just gave away 60, and both transactions “succeeded”.",
    idea: [
      "**ACID** is what a transaction promises. **Atomic**: all of it or nothing. **Consistent**: your rules stay true. **Isolated**: simultaneous transactions do not disturb each other. **Durable**: once confirmed, it survives a crash.",
      "Perfect isolation is expensive, so databases offer **levels**. **Read committed** hides unfinished work, but the same query can return different answers a moment later. **Repeatable read / snapshot** gives you one frozen view of the data. **Serializable** guarantees a result as if transactions had run one after another.",
      "The bugs that are left have names. **Dirty read**: seeing data that is later rolled back. **Lost update**: two read-change-write cycles, and one overwrites the other. **Write skew**: two transactions each check a rule and each change a **different** row, so together they break it. The usual default is read committed, which allows the last two. Protect important operations with an **atomic update**, `SELECT … FOR UPDATE`, or serializable plus a retry.",
    ],
    steps: [
      s('Find read-then-write code', 'Any “check, then change” is a suspect.'),
      s('Prefer one atomic statement', '`UPDATE … SET balance = balance - 80 WHERE balance >= 80`.'),
      s('Otherwise lock or go serializable', '`SELECT … FOR UPDATE`, or the serializable level.'),
      s('Always be ready to retry', 'Strict levels abort one transaction on conflict. Run it again.'),
    ],
    tryIt: ['Lost update with Read committed: step through and see one withdrawal disappear.', 'Repeat it with “FOR UPDATE”: the second transaction waits and then sees the truth.', 'Write skew (two doctors on call) with Snapshot: both leave, and nobody is on call.', 'Now use Serializable: one transaction is aborted and must retry.'],
    terms: [s('MVCC', 'Multi-version concurrency control: readers see an older version instead of waiting for writers.'), s('Lost update', 'One change silently overwrites another.'), s('Write skew', 'Two separate changes that are fine alone but break a rule together.')],
    use: ['Read committed: most ordinary pages.', 'Snapshot: reports that must be consistent with themselves.', 'Serializable or explicit locks: money, stock, bookings.'],
    watch: ['The same name means different things: PostgreSQL’s and MySQL’s “repeatable read” do not behave the same.', 'Long transactions hold locks and block clean-up.', 'Never keep a transaction open while calling another service.'],
    code: { title: 'Three safe ways to withdraw', lang: 'sql', src: `-- 1. One atomic statement (best when it is possible)
UPDATE accounts SET balance = balance - 80
WHERE id = 1 AND balance >= 80;          -- 0 rows changed = not enough money

-- 2. Lock the row first
BEGIN;
SELECT balance FROM accounts WHERE id = 1 FOR UPDATE;   -- others wait here
UPDATE accounts SET balance = balance - 80 WHERE id = 1;
COMMIT;

-- 3. Let the database detect conflicts
BEGIN ISOLATION LEVEL SERIALIZABLE;
-- ... read, check, write ...
COMMIT;   -- may fail with SQLSTATE 40001: simply run it again` },
    real: 'PostgreSQL, Oracle and SQL Server default to read committed, MySQL’s InnoDB to repeatable read. Many teams have never checked which one they use.',
    quiz: { q: 'Two transactions each read “2 doctors on call” and each remove a different doctor. Now nobody is on call. What is this?', options: ['A dirty read', 'A lost update', 'Write skew', 'A deadlock'], answer: 2, why: 'They changed different rows, so nothing was overwritten, but the rule across both rows was broken. Serializable isolation, or locking both rows, prevents it.' },
  },
  {
    id: 'storage-engines', n: 51, cat: 'database', icon: '⚙️', title: 'Storage engines: WAL, B-tree & LSM',
    tagline: 'How a database keeps your data on disk, and why some love writes.',
    problem: "You pull the plug in the middle of a write. Is your data gone? And why does one database accept 100,000 inserts per second while another, on the same disk, is stuck at 5,000?",
    idea: [
      "First, safety. Before changing its real files, a database appends the change to a **write-ahead log (WAL)** and forces it to disk. Appending is fast. After a crash it replays the log, so nothing that was confirmed is lost. Replication and backups reuse the same log.",
      "A **B-tree** keeps data sorted in fixed-size **pages** and changes them in place. A read walks three or four levels and is done, which makes reads fast and predictable. But a small write may rewrite a whole page somewhere random on the disk. PostgreSQL, MySQL and SQLite work like this.",
      "An **LSM tree** never changes data in place. Writes go to a sorted table in memory (**memtable**). When it is full, it is written to disk as one sorted, unchangeable file (**SSTable**). Writing is sequential and very fast. The price: a read may check several files (**Bloom filters** skip most of them), and a background job, **compaction**, must keep merging files and removing old versions. Cassandra, RocksDB and Bigtable work like this.",
    ],
    steps: [
      s('Append to the log', 'Sequential and forced to disk. Now the write is safe.'),
      s('Update memory', 'A B-tree page in the cache, or the LSM memtable.'),
      s('Write to disk later', 'Changed pages (B-tree) or a new SSTable (LSM).'),
      s('Clean up', 'Checkpoints shorten the log; compaction merges the files.'),
    ],
    tryIt: ['LSM: write keys until the memtable (4 entries) is flushed to an SSTable.', 'Write the same key several times, then read it: the newest version wins, the old ones still take up space.', 'Press Compact: old versions disappear and reads check fewer files.', 'Press Crash after a few writes: the log rebuilds the lost memtable.'],
    terms: [s('WAL', 'Write-ahead log: write the plan down before doing it.'), s('Compaction', 'Merging sorted files and dropping outdated versions.'), s('Write amplification', 'How many bytes hit the disk for each byte you wrote.')],
    use: ['B-tree: mixed workloads, many reads, transactions.', 'LSM: heavy writes such as logs, metrics, messages and events.'],
    watch: ['Compaction competes with your traffic for disk and CPU. Keep spare capacity.', 'In an LSM a delete is a write too (a **tombstone**). Deleting a lot can slow reads down.', 'Turning off “sync to disk” makes benchmarks look great and loses data in a crash.'],
    code: { title: 'A tiny LSM tree', lang: 'js', src: `class LSM {
  mem = new Map(); files = [];            // files[0] is the newest
  put(k, v) {
    wal.append({ k, v });                 // 1. durable
    this.mem.set(k, v);                   // 2. fast
    if (this.mem.size >= LIMIT) this.flush();
  }
  flush() {                               // sorted and never changed again
    this.files.unshift(new Map([...this.mem].sort()));
    this.mem.clear(); wal.truncate();
  }
  get(k) {                                // newest first
    for (const t of [this.mem, ...this.files]) if (t.has(k)) return t.get(k);
  }
  compact() {                             // oldest first, so newer values win
    const merged = new Map([...this.files].reverse().flatMap((f) => [...f]));
    this.files = [new Map([...merged].sort())];
  }
}` },
    real: 'RocksDB (from Meta, based on Google’s LevelDB) is an LSM engine embedded in many other systems, including Kafka Streams and CockroachDB’s early versions.',
    quiz: { q: 'Why are writes so fast in an LSM tree?', options: ['It skips the disk completely', 'It appends sequentially and sorts in memory instead of changing pages in place', 'It compresses everything', 'It has no indexes'], answer: 1, why: 'A log append plus an in-memory update is all a write has to wait for. The sorting and merging happens later, in big sequential batches.' },
  },
  {
    id: 'cache-policies', n: 52, cat: 'database', icon: '♻️', title: 'Cache write policies & eviction',
    tagline: 'When to update the cache, and what to throw away when it is full.',
    problem: "Your cache works. Then two questions appear: a user changes data, so who updates the cache, and when? And memory is full, so which item goes? The wrong answers give you stale data, lost data, or a cache that never hits.",
    idea: [
      "**Cache-aside** (lesson 6) fills the cache when someone reads. On a write there are three more choices. **Write-through**: write to the cache and the database together. Reads are fresh, writes are slower. **Write-behind** (write-back): write to the cache, and save to the database a little later in batches. Very fast, but **a crash loses the unsaved writes**. **Write-around**: write only to the database and let the cache catch up on the next read. Good for data that is rarely read again.",
      "**Refresh-ahead** renews popular items shortly **before** they expire, so nobody has to wait for a miss.",
      "**Eviction** decides what to drop. **LRU** removes what has not been used for the longest time, and is a solid default. **LFU** removes what is used least often, which protects long-term favourites when a big one-time scan sweeps through. **FIFO** simply removes the oldest. A **TTL** is a different thing: it limits how **old** data may get, whether or not memory is full.",
    ],
    steps: [
      s('Choose the staleness you accept', 'Seconds for a price, minutes for a profile picture.'),
      s('Pick a write policy', 'Can you afford to lose the last second of writes?'),
      s('Pick an eviction policy', 'Start with LRU. Consider LFU if scans pollute the cache.'),
      s('Watch it', 'Hit rate, evictions per second and memory.'),
    ],
    tryIt: ['Write-behind: write twice, then press “Cache crashes” before the save: those writes are lost.', 'Write-through: do the same and nothing is lost, but every write takes longer.', 'Compare hit rates on “Favourites + a big scan”: LFU keeps the favourites, LRU loses them.', 'Switch to “Trends change”: now LRU adapts faster than LFU.'],
    terms: [s('Write-behind', 'Save to the database later, in batches. Fast but risky.'), s('LRU / LFU', 'Drop the least recently used, or the least frequently used.'), s('TTL', 'Time to live: how long an entry may be used.')],
    use: ['Write-through: settings and profiles that are read right after a change.', 'Write-behind: counters, analytics, “last seen”.', 'Write-around: logs and archives.'],
    watch: ['Write-behind is wrong for money.', 'Delete the cache key after a write rather than updating it: two writers can otherwise leave an old value behind.', 'Redis does not evict by default (`noeviction`): when full, it returns errors on writes.'],
    code: { title: 'Policies in code and in Redis', lang: 'js', src: `// write-through: the slowest store decides the speed
async function saveProfile(u) {
  await db.save(u);
  await redis.set('u:' + u.id, JSON.stringify(u), 'EX', 3600);
}

// write-behind: collect view counts, save once per second
const pending = new Map();
const addView = (id) => pending.set(id, (pending.get(id) ?? 0) + 1);
setInterval(async () => {
  const batch = [...pending]; pending.clear();
  if (batch.length) await db.addViews(batch);   // a crash loses up to 1 s
}, 1000);

// redis.conf
// maxmemory 4gb
// maxmemory-policy allkeys-lfu     # or allkeys-lru` },
    real: 'Your computer’s processor uses the same ideas: most CPU caches are write-back, and pick lines to evict with an approximation of LRU.',
    quiz: { q: 'You count video views and may lose one second of counts in a crash. Which policy gives the least load on the database?', options: ['Write-through', 'Write-behind with batches', 'Write-around', 'No cache'], answer: 1, why: 'Thousands of small increments become one batched write per second. The small possible loss is acceptable for view counts, but not for payments.' },
  },
  {
    id: 'consistent-hashing', n: 53, cat: 'database', icon: '⭕', title: 'Consistent hashing',
    tagline: 'Add a server without moving all the data.',
    problem: "You spread keys over 4 cache servers with `hash(key) % 4`. You add a fifth. Now `% 5` gives a different answer for about 80% of the keys. The cache is suddenly empty and the database melts.",
    idea: [
      "Picture a **ring** of numbers, like a clock. Hash every **server** to a position on it. Hash every **key** to a position too. A key belongs to the **first server clockwise** from it.",
      "Now add a server: it only takes over the keys between itself and the server before it. Remove one: only its keys move to the next. On average just **1/N of the keys** move instead of nearly all.",
      "With one position per server the slices are very uneven. So each server gets many positions, called **virtual nodes** (often 100 or more). The load evens out, a stronger machine can simply get more of them, and when a server dies its keys spread over **all** the others instead of crushing one neighbour. To store copies, keep walking clockwise to the next different servers.",
    ],
    steps: [
      s('Place the servers', 'Hash each name many times to get its virtual nodes.'),
      s('Place the key', 'With the same hash function.'),
      s('Walk clockwise', 'The first server you meet owns the key. In code: a binary search.'),
      s('Change servers', 'Only neighbouring slices move.'),
    ],
    tryIt: ['One virtual node per server: look how unfair the slices are.', 'Raise the virtual nodes to 100: the load evens out.', 'Add a server and compare “keys moved” for the ring and for hash % N.', 'Remove a server with 1 virtual node, then with 100: who receives its keys?'],
    terms: [s('Hash ring', 'The circle of hash values that servers and keys share.'), s('Virtual node', 'One of many positions of the same server.'), s('Rebalancing', 'Moving data after servers were added or removed.')],
    use: ['Distributed caches and key-value stores.', 'Load balancing where the same user should reach the same server.', 'Sharding when the number of shards changes.'],
    watch: ['It spreads keys, not traffic: one celebrity key still overloads one server.', 'All clients need the same list of servers, or they disagree about owners.', 'Alternatives exist: a fixed number of slots (Redis Cluster has 16,384), jump hash and rendezvous hashing.'],
    code: { title: 'A hash ring', lang: 'js', src: `class Ring {
  constructor(servers, vnodes = 100) {
    this.points = servers
      .flatMap((s) => Array.from({ length: vnodes }, (_, i) => [hash(s + '#' + i), s]))
      .sort((a, b) => a[0] - b[0]);
  }
  owner(key) {
    const h = hash(key);
    let lo = 0, hi = this.points.length;
    while (lo < hi) {                       // first point >= h
      const mid = (lo + hi) >> 1;
      if (this.points[mid][0] < h) lo = mid + 1; else hi = mid;
    }
    return this.points[lo % this.points.length][1];   // wrap around
  }
}` },
    real: 'Consistent hashing was published in 1997 (Karger and others) for web caches, and Amazon’s Dynamo paper made it famous. Cassandra uses it with virtual nodes.',
    quiz: { q: 'You have 10 servers on a well-balanced hash ring and add one more. Roughly how many keys move?', options: ['Almost all', 'About half', 'About 9%', 'None'], answer: 2, why: 'The new server takes its fair share, 1 of 11, which is about 9%. With hash % N about 91% would move.' },
  },
  {
    id: 'geo-index', n: 54, cat: 'database', icon: '📍', title: 'Geohash & quadtree',
    tagline: 'Find “what is near me?” without checking the whole planet.',
    problem: "“Show cafés within 1 km.” Your table has latitude and longitude, both indexed. The database can use one index to get a thin strip around the whole Earth, then checks millions of rows by hand.",
    idea: [
      "Normal indexes sort in **one** dimension; places have **two**. The trick is to turn an area into a single value. **Geohash** splits the map in halves again and again, and writes the choices as a short text. Places that share a **prefix** are in the same box: `tdr1` is a box about 39 km wide, `tdr1v9` about 1 km. Now “nearby” is a simple prefix search.",
      "The catch: two neighbours can sit on **opposite sides of a border** and have completely different codes. So always search your box **and its 8 neighbours**, then calculate the exact distances.",
      "A **quadtree** adapts to the data. Start with one square; when it holds too many points, split it into four. Busy cities get tiny squares, oceans stay one big one. It is great in memory, but more work to update. Other systems use **S2** (Google) or hexagons, **H3** (Uber). PostGIS uses an **R-tree** style index, which also handles shapes.",
    ],
    steps: [
      s('Choose a precision', 'A box about as large as the search radius.'),
      s('Store the code', 'Next to each place, with a normal index.'),
      s('Look up 9 boxes', 'Your own and the 8 around it.'),
      s('Filter and sort', 'Calculate the exact distance for the few candidates.'),
    ],
    tryIt: ['Click on the map near the border of a box with “neighbours” off: some close places are missed.', 'Turn the neighbours on: nothing is missed any more.', 'Switch to the quadtree: squares are small only where places are crowded.', 'Compare “places checked” with a full scan.'],
    terms: [s('Geohash', 'A short text code for a box on the map.'), s('Quadtree', 'A tree in which each square splits into four.'), s('H3 / S2', 'Grid systems based on hexagons, and on a cube around the sphere.')],
    use: ['Nearby search: shops, drivers, friends.', 'Grouping events by area: surge pricing, heat maps.', 'Sharding by location.'],
    watch: ['Forgetting the neighbouring boxes is the classic bug.', 'City boxes are crowded: add a limit or a finer precision there.', 'Moving objects (drivers) change boxes all the time. Keep them in memory, not in a disk index.'],
    code: { title: 'Three practical options', lang: 'text', src: `# Redis: geo index in memory
GEOADD drivers 77.5946 12.9716 driver:17
GEOSEARCH drivers FROMLONLAT 77.60 12.97 BYRADIUS 2 km ASC COUNT 10 WITHDIST

-- Geohash in any SQL database (6 characters = about 1.2 x 0.6 km)
SELECT * FROM places
WHERE geohash6 IN ('tdr1v9', 'tdr1vc', 'tdr1v8' /* ...and 6 more */)
  AND category = 'cafe';

-- PostGIS: exact and flexible
CREATE INDEX ON places USING gist (geog);
SELECT name FROM places
WHERE ST_DWithin(geog, ST_MakePoint(77.60, 12.97)::geography, 1000);` },
    real: 'Redis geo commands store a 52-bit geohash as the score of a sorted set. Uber published H3 as open source, and the Uber case study in this guide lets you play with hexagons.',
    quiz: { q: 'You search only the geohash box the user stands in. What goes wrong?', options: ['Nothing', 'Places just across the border of the box are missed', 'You get places from another country', 'The index is not used'], answer: 1, why: 'A café 20 metres away can be in the next box. Search the 8 neighbours too, then filter by real distance.' },
  },
  {
    id: 'storage-types', n: 55, cat: 'database', icon: '🗃️', title: 'Block, file & object storage',
    tagline: 'Three ways to store bytes, and how to survive broken disks.',
    problem: "Users upload photos. You save them on the app server’s disk. Then you add a second server, and half of the photos are “missing”. Later a disk dies, and those photos really are gone.",
    idea: [
      "**Block storage** is a raw disk attached to one machine (AWS EBS). Fast, and it can change small parts in place: right for databases. **File storage** is a shared folder over the network (NFS, EFS). Convenient when several machines need the same files. **Object storage** (S3) keeps whole files under a key, reached over HTTP. It is nearly unlimited, cheap and extremely durable, but you replace whole objects instead of editing them.",
      "The usual pattern: **files go to object storage, facts about them go to the database**, and a CDN delivers them. Let the browser upload directly to the object store with a short-lived **pre-signed URL**, so big files never pass through your servers.",
      "Disks fail all the time, so data is spread. **Three copies** are simple and fast to repair, but use 3× the space. **Erasure coding** cuts data into *k* pieces and adds *m* calculated parity pieces; **any k** of them can rebuild everything. With 10 + 4 you survive 4 lost disks using only 1.4× the space. **RAID** applies the same ideas inside one machine: RAID 1 mirrors, RAID 5 and 6 use parity.",
    ],
    steps: [
      s('Ask for an upload URL', 'Your API checks permission and signs a URL that is valid for minutes.'),
      s('Upload directly', 'The browser sends the file straight to the object store.'),
      s('Save the details', 'Owner, key, size and type go into the database.'),
      s('Deliver via the CDN', 'Cached close to the user.'),
    ],
    tryIt: ['3 copies: break two disks and the data survives; break the third and it is lost.', 'Erasure coding 6 + 3: break any three disks and it can still be rebuilt.', 'Compare the disk space used per 1 TB of data.', 'RAID 5: it survives one broken disk, not two.'],
    terms: [s('Durability', 'The chance that your data still exists next year. Not the same as being reachable now.'), s('Erasure coding', 'Parity pieces that can rebuild missing ones.'), s('Pre-signed URL', 'A temporary link that allows one upload or download.')],
    use: ['Block: databases and virtual machine disks.', 'File: shared folders for older applications.', 'Object: images, video, backups, logs, data lakes.'],
    watch: ['RAID and replication are not backups: a deleted file is deleted everywhere.', 'Object stores charge per request too. Millions of tiny files get expensive.', 'Never leave a bucket public by accident.'],
    code: { title: 'Direct upload with a pre-signed URL', lang: 'js', src: `import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

app.post('/uploads', requireLogin, async (req, res) => {
  const key = \`photos/\${req.user.id}/\${crypto.randomUUID()}.jpg\`;
  const url = await getSignedUrl(
    new S3Client({}),
    new PutObjectCommand({ Bucket: 'app-uploads', Key: key, ContentType: 'image/jpeg' }),
    { expiresIn: 300 },                       // five minutes
  );
  await db.photos.insert({ key, owner: req.user.id, status: 'pending' });
  res.json({ url, key });                     // the browser PUTs the file here
});` },
    real: 'HDFS, the Hadoop file system, keeps three copies by default and supports erasure coding since version 3. Large object stores use erasure coding for most of their data because of the space it saves.',
    quiz: { q: 'With 10 data pieces and 4 parity pieces, how many disks can fail before data is lost?', options: ['1', '4', '10', '14'], answer: 1, why: 'Any 10 of the 14 pieces are enough, so 4 may be missing. The cost is only 14/10 = 1.4× the space.' },
  },
  {
    id: 'online-migrations', n: 56, cat: 'database', icon: '🚚', title: 'Zero-downtime migrations',
    tagline: 'Change the database while people are using it.',
    problem: "You rename a column and deploy. For five minutes, half of your servers run old code that asks for a column which no longer exists. Every request there fails, and rolling back is just as broken.",
    idea: [
      "During any deploy, **old and new code run at the same time**. So every database change must work with **both** versions. The method is called **expand and contract**: first add the new thing, then move over, and only then remove the old one. One risky step becomes several boring ones, and each can be undone.",
      "For moving data: **write to both** places, **copy** the old rows in small batches (backfill), **compare** the two, **switch the reads**, and finally stop writing the old one. The same recipe moves you to a different database or a new service.",
      "Also watch for **locks**. A harmless-looking `ALTER TABLE` can wait behind a long query, and then everybody else waits behind it. Set a short `lock_timeout`, build indexes with `CONCURRENTLY`, and update millions of rows in batches of a few thousand.",
    ],
    steps: [
      s('Expand', 'Add the new column or table. It is optional, so old code is not affected.'),
      s('Write both, then backfill', 'New code fills both; a job copies the old rows in small batches.'),
      s('Switch reads', 'After checking that both sides match. Use a feature flag.'),
      s('Contract', 'Days later, when nothing uses the old column, remove it.'),
    ],
    tryIt: ['Press “Rename in one step”: errors, because old servers still ask for the old name.', 'Do the safe plan step by step and watch the errors stay at 0.', 'Skip the backfill and switch the reads: old users have empty names.', 'Try to drop the old column too early.'],
    terms: [s('Expand and contract', 'Add, move, remove. Also called parallel change.'), s('Backfill', 'Filling the new structure with existing data.'), s('Dual write', 'Writing to the old and the new place during the move.')],
    use: ['Every schema change on a live system.', 'Splitting a service out of a monolith.', 'Moving to another database.'],
    watch: ['One giant UPDATE locks rows and floods the replicas. Use batches.', 'Dual writes to two different systems can disagree. Compare them, or use change data capture.', 'Write down when the old column will be removed, or it will stay forever.'],
    code: { title: 'full_name → display_name, safely', lang: 'sql', src: `-- Deploy 1: expand (instant, old code does not notice)
SET lock_timeout = '2s';
ALTER TABLE users ADD COLUMN display_name text;

-- Deploy 2: the app writes both columns. Then backfill in batches:
UPDATE users SET display_name = full_name
WHERE id IN (SELECT id FROM users WHERE display_name IS NULL LIMIT 5000);
-- repeat until 0 rows, with a short pause in between

-- Verify
SELECT count(*) FROM users WHERE display_name IS DISTINCT FROM full_name;

-- Deploy 3: read display_name.  Deploy 4: stop writing full_name.
-- Days later: contract
ALTER TABLE users DROP COLUMN full_name;` },
    real: 'GitHub’s gh-ost and Percona’s pt-online-schema-change automate this for MySQL: they build a copy of the table, keep it in sync and swap it in at the end.',
    quiz: { q: 'What is the first step when renaming a column on a live system?', options: ['Rename it at night', 'Drop the old column', 'Add the new column next to the old one', 'Stop all servers'], answer: 2, why: 'Adding an optional column breaks nobody. Old and new code can both run while you write to both, copy the data and switch over.' },
  },
];
