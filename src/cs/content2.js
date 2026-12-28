/* Networking and database internals */
export const NET = [
  {
    id: 'tcp', n: 8, cat: 'net', icon: '🤝', title: 'TCP: reliable delivery over a bad network',
    tagline: 'Handshake, acknowledge, slow down, speed up.',
    problem: "The internet loses packets, repeats them and delivers them out of order. Your file download must still arrive perfect, and a million downloads sharing a cable must not drown each other.",
    idea: [
      "**TCP** gives you a reliable, ordered stream of bytes. It starts with a **three-way handshake** (SYN, SYN-ACK, ACK) costing one round trip. TLS 1.3 adds one more. Each byte has a sequence number, the receiver **acknowledges** what arrived, and missing pieces are sent again.",
      "Two separate limits control speed. **Flow control** protects the *receiver*: it advertises how much buffer space it has left. **Congestion control** protects the *network*: the sender keeps a **congestion window**, starting at about 10 packets and doubling each round trip (**slow start**) until loss or delay tells it to back off.",
      "This is why distance matters more than bandwidth for small transfers. A 90 KB response needs three round trips after the handshake: 10 packets, then 20, then 40. At 200 ms per round trip that is over half a second even on a very fast line. It is also why **reusing connections** and a nearby **CDN** help so much.",
      "**UDP** has none of this: send and hope. It is right when late data is worthless (voice, games), when a request is tiny (DNS), or as a base for something smarter (QUIC).",
    ],
    steps: [
      { t: 'Handshake', d: 'SYN → SYN-ACK → ACK. One round trip.' },
      { t: 'Slow start', d: 'The window doubles every round trip.' },
      { t: 'Congestion avoidance', d: 'Then grows slowly, one packet per round trip.' },
      { t: 'Loss', d: 'Resend the missing packet and cut the window.' },
      { t: 'Close', d: 'FIN and ACK in both directions, then TIME_WAIT.' },
    ],
    tryIt: ['Send 100 KB at 20 ms and at 200 ms round trip. Compare the times.', 'Now raise the bandwidth ten times. Does it help?', 'Add a loss at round 6 and look at the window.', 'Tick “connection already open” and see the saving.'],
    terms: [{ t: 'RTT', d: 'Round-trip time: there and back.' }, { t: 'cwnd', d: 'Congestion window: data allowed in flight.' }, { t: 'Head-of-line blocking', d: 'Later data waits because earlier data is missing.' }, { t: 'TIME_WAIT', d: 'The closing side waits so old packets cannot confuse a new connection.' }],
    use: ['Flow control protects the receiver; congestion control protects the network.', 'Keep connections open and reuse them.', 'Throughput can never exceed window ÷ round-trip time.', 'Move the server closer to the user before buying bandwidth.'],
    watch: ['TCP is a stream, not messages. One `send` can arrive as two `recv` calls, so you need your own framing.', 'Many short connections use up local ports in TIME_WAIT.', 'A dead peer is not noticed by itself. Use timeouts or keepalive.'],
    code: { title: 'Framing messages on a TCP stream', lang: 'js', src: `// TCP may split or join your writes. Prefix each message with its length.
function frame(obj) {
  const body = Buffer.from(JSON.stringify(obj));
  const head = Buffer.alloc(4);
  head.writeUInt32BE(body.length);
  return Buffer.concat([head, body]);
}

function reader(onMessage) {
  let buf = Buffer.alloc(0);
  return (chunk) => {
    buf = Buffer.concat([buf, chunk]);
    while (buf.length >= 4) {
      const len = buf.readUInt32BE(0);
      if (len > 1_000_000) throw new Error('message too large'); // never trust the peer
      if (buf.length < 4 + len) return;                          // wait for the rest
      onMessage(JSON.parse(buf.subarray(4, 4 + len)));
      buf = buf.subarray(4 + len);
    }
  };
}
socket.on('data', reader(handle));` },
    real: 'Most Linux servers use the CUBIC congestion algorithm by default. Google developed BBR, which estimates bandwidth and delay instead of waiting for loss, and uses it for its own services.',
    asked: [
      { q: 'What happens when you type a URL and press Enter?', a: 'Check caches, then DNS turns the name into an IP. Open TCP (one round trip) and TLS (one more with TLS 1.3), or QUIC, which joins the two. Send the HTTP request. It usually reaches a CDN or load balancer, then an app server, a cache and a database. The browser parses the HTML, requests CSS, scripts and images, builds the page and paints it. Then offer to go deeper in one area.' },
      { q: 'TCP or UDP for a multiplayer game?', a: 'UDP for positions: a late one is useless and the next arrives in 50 ms, while TCP would hold back new data to wait for old. Use a reliable channel (TCP, or reliability added over UDP) for chat, purchases and results.' },
      { q: 'Why three steps in the handshake and not two?', a: 'Both sides must confirm the other received their starting sequence number. With two, the server would not know its reply arrived, and an old duplicate SYN could open a ghost connection.' },
    ],
    quiz: { q: 'A user in Sydney loads a 60 KB page from a server in Virginia. What helps most?', options: ['A nearby edge server that shortens the round trip', 'A line with 10 times the bandwidth', 'A larger server', 'Using bigger packets'], answer: 0, why: 'A small page is limited by round trips (handshake plus slow start), not by bandwidth.' },
  },
  {
    id: 'http-versions', n: 9, cat: 'net', icon: '🌐', title: 'HTTP/1.1, HTTP/2 and HTTP/3',
    tagline: 'The same requests over smarter pipes.',
    problem: "A page needs 60 files. With HTTP/1.1 a connection carries one request at a time and browsers open about six per site, so the other files queue. On a train with a weak signal it is worse: one lost packet stops everything.",
    idea: [
      "**HTTP/1.1** sends one request at a time per connection. Browsers work around it with about six parallel connections. **HTTP/2** splits messages into **frames** and mixes many **streams** in one connection, so 60 requests can start together. It also compresses repeated headers.",
      "HTTP/2 still runs on TCP, which promises order for the *whole* connection. If one packet is lost, **every stream waits**, even those whose data arrived. This is **head-of-line blocking**, moved down one layer.",
      "**HTTP/3** runs on **QUIC**, built on UDP. Each stream has its own order, so a loss delays only the stream it belongs to. QUIC joins transport and TLS setup into one round trip, zero for a repeat visit, and a connection survives moving from Wi-Fi to mobile because it is identified by an ID rather than by IP addresses.",
    ],
    steps: [
      { t: 'Connect', d: 'TCP + TLS 1.3: two round trips. QUIC: one.' },
      { t: 'Request', d: 'One at a time per connection, or all together.' },
      { t: 'Lose a packet', d: 'TCP stops everything; QUIC stops one stream.' },
      { t: 'Discover HTTP/3', d: 'The server advertises it with an Alt-Svc header or in DNS.' },
    ],
    tryIt: ['Compare the three with 24 files and no loss.', 'Lose a packet and see which streams stop.', 'Set the round trip to 300 ms: which gains the most?', 'Use only 4 files. Does the version still matter?'],
    terms: [{ t: 'Multiplexing', d: 'Many requests sharing one connection.' }, { t: 'QUIC', d: 'A secure transport over UDP with independent streams.' }, { t: '0-RTT', d: 'Sending data in the first packet on a repeat visit.' }],
    use: ['HTTP/2 and 3 help most with many small files and long distances.', 'gRPC uses HTTP/2 streams.', 'Terminate HTTP/3 at the CDN and keep HTTP/1.1 or 2 inside your network.', 'Know idempotent methods: GET, PUT and DELETE can be retried safely, POST cannot without a key.'],
    watch: ['0-RTT data can be replayed by an attacker, so allow it only for safe requests.', 'Splitting assets over many domains, an HTTP/1.1 trick, hurts with HTTP/2.', 'Load balancing HTTP/2 by connection puts all streams on one server. Balance per request.'],
    code: { title: 'Enable it, then check it', lang: 'nginx', src: `server {
  listen 443 ssl;
  listen 443 quic reuseport;        # UDP 443: open it in the firewall too
  http2 on;
  http3 on;
  ssl_protocols TLSv1.2 TLSv1.3;    # HTTP/3 needs TLS 1.3

  # tell browsers that HTTP/3 is available
  add_header Alt-Svc 'h3=":443"; ma=86400' always;
}

# curl -sI --http2 https://example.com -o /dev/null -w '%{http_version}\\n'
# curl -sI --http3 https://example.com -o /dev/null -w '%{http_version}\\n'` },
    real: 'Google built QUIC and the IETF standardised it in 2021, followed by HTTP/3 in 2022. All major browsers and large CDNs support it.',
    asked: [
      { q: 'HTTP/2 removed head-of-line blocking. True?', a: 'Only at the HTTP layer. Requests no longer wait for each other, but TCP still delivers bytes in order, so one lost packet stalls all streams. HTTP/3 fixes it in the transport.' },
      { q: 'WebSocket, server-sent events or long polling?', a: 'Server-sent events for one-way updates such as a score feed: plain HTTP with automatic reconnect. WebSocket for two-way, frequent messages such as chat or games. Long polling as a fallback when neither gets through.' },
    ],
    quiz: { q: 'One packet is lost while 20 images download over a single HTTP/2 connection. What waits?', options: ['Only the affected image', 'Nothing', 'Half the images', 'All 20, until the packet is resent'], answer: 3, why: 'TCP cannot hand over later bytes before the missing ones. With HTTP/3 only one stream would wait.' },
  },
];

export const DB = [
  {
    id: 'btree-lsm', n: 10, cat: 'db', icon: '🌳', title: 'B+ trees vs LSM trees',
    tagline: 'The choice behind PostgreSQL and Cassandra.',
    problem: "One database is quick at reading and slows down under heavy writes. Another swallows a million writes per second and is slower to look things up. Both claim to be fast. The difference is how they arrange data on disk.",
    idea: [
      "A **B+ tree** keeps sorted keys in pages of 4 to 16 KB. Each page points to hundreds of children, so **3 or 4 levels cover billions of rows**, and the upper levels stay in memory. Leaves are linked, so ranges are quick. Updating a row changes its page **in place**, which means random writes and rewriting a whole page for a few bytes.",
      "An **LSM tree** never updates in place. Writes go to a log and a sorted in-memory table (**memtable**). When full, it is written to disk in one go as an immutable sorted file (**SSTable**). Writing is sequential and fast. A read may have to check several files, newest first, so each has a **Bloom filter** that says “definitely not here”.",
      "In the background, **compaction** merges files, keeping the newest version of each key and discarding deleted ones. You cannot have everything: there is a trade between **write, read and space amplification**. B+ trees suit reads and mixed work. LSM trees suit heavy writes.",
    ],
    steps: [
      { t: 'Write', d: 'Append to the log, insert into the memtable.' },
      { t: 'Flush', d: 'Memtable full: write one sorted file.' },
      { t: 'Read', d: 'Memtable, then files from newest to oldest, skipping by Bloom filter.' },
      { t: 'Compact', d: 'Merge files, drop old versions and deletion markers.' },
    ],
    tryIt: ['Write keys until a few files exist, then look up a key.', 'Look up a missing key with Bloom filters off, then on.', 'Update one key many times and see how often it is stored.', 'Compact, and look at files and stored entries.'],
    terms: [{ t: 'SSTable', d: 'A sorted, immutable file on disk.' }, { t: 'Tombstone', d: 'A marker meaning “this key was deleted”.' }, { t: 'Write amplification', d: 'Bytes written to disk per byte you asked to write.' }, { t: 'Clustered index', d: 'The table itself is stored in primary-key order, as in InnoDB.' }],
    use: ['B+ tree: PostgreSQL, MySQL (InnoDB), SQLite, Oracle.', 'LSM: Cassandra, RocksDB, LevelDB, ScyllaDB, HBase.', 'Range scans work well in both, because both are sorted.', 'Random UUID keys scatter inserts over a B+ tree. Time-ordered IDs such as UUIDv7 keep them together.'],
    watch: ['Compaction competes for disk and can cause latency spikes.', 'A delete in an LSM tree uses *more* space until compaction.', 'Hash indexes are quick for exact matches and useless for ranges.'],
    code: { title: 'The core of an LSM tree', lang: 'js', src: `class LSM {
  constructor(limit = 1000) { this.mem = new Map(); this.files = []; this.limit = limit; }

  put(k, v) {
    wal.append(k, v);                       // survive a crash first
    this.mem.set(k, v);
    if (this.mem.size >= this.limit) this.flush();
  }
  delete(k) { this.put(k, TOMBSTONE); }     // deleting is also a write

  flush() {
    const rows = [...this.mem].sort(([a], [b]) => (a < b ? -1 : 1));
    this.files.unshift({ rows, bloom: new Bloom(rows.map(([k]) => k)) }); // newest first
    this.mem = new Map();
  }
  get(k) {
    if (this.mem.has(k)) return live(this.mem.get(k));
    for (const f of this.files) {
      if (!f.bloom.mightContain(k)) continue;   // skips most files without disk access
      const hit = binarySearch(f.rows, k);
      if (hit) return live(hit[1]);             // the newest version wins
    }
    return undefined;
  }
}
const live = (v) => (v === TOMBSTONE ? undefined : v);` },
    real: 'Meta built RocksDB from Google’s LevelDB and moved a main MySQL store to it (MyRocks), reporting about half the storage of InnoDB. Discord stores its messages in ScyllaDB, an LSM database.',
    asked: [
      { q: 'Why a B+ tree and not a binary search tree on disk?', a: 'A billion rows in a balanced binary tree is about 30 levels, so up to 30 disk reads. A B+ tree node fills a page with hundreds of keys, so it takes 3 or 4, and the top levels are cached.' },
      { q: 'Which would you pick for sensor data, 500,000 writes per second?', a: 'An LSM-based store partitioned by device and time bucket. Writes are appends, reads are recent ranges for one device, and old data can expire by dropping whole files instead of deleting rows.' },
    ],
    quiz: { q: 'What is a Bloom filter for in an LSM tree?', options: ['Sorting keys', 'Avoiding reads of files that cannot contain the key', 'Compressing values', 'Recovering after a crash'], answer: 1, why: 'A lookup may have many files to check. The filter rules most of them out from memory.' },
  },
  {
    id: 'isolation-levels', n: 11, cat: 'db', icon: '🫧', title: 'Transactions & isolation levels',
    tagline: 'What another transaction is allowed to see.',
    problem: "Two doctors are on call and the rule says at least one must stay. Both open the app, both see “2 on call”, and both sign off in the same second. Each transaction was correct by itself. The hospital now has nobody.",
    idea: [
      "**ACID**: *atomicity* (all or nothing), *consistency* (your rules hold), *isolation* (concurrent transactions do not disturb each other) and *durability* (committed means it survives a crash). Isolation is the one you can tune, because perfect isolation costs speed.",
      "**Read committed** never shows uncommitted data, but two reads in one transaction can differ. **Repeatable read** keeps what you have read stable. **Serializable** behaves as if transactions ran one after another. Each level prevents more **anomalies**: dirty reads, non-repeatable reads, phantoms, lost updates, write skew.",
      "Most databases implement this with **MVCC**: each update creates a new row version, and each transaction reads from a **snapshot**. So **readers do not block writers**. PostgreSQL’s repeatable read is snapshot isolation. It prevents more than the standard asks, but still allows **write skew**, the doctors’ problem.",
      "Practical tools: an atomic `UPDATE … SET n = n - 1 WHERE n > 0`, `SELECT … FOR UPDATE`, a version column, a unique constraint, or serializable with retries.",
    ],
    steps: [
      { t: 'BEGIN', d: 'The transaction starts.' },
      { t: 'Take a snapshot', d: 'Per statement at read committed, per transaction at repeatable read.' },
      { t: 'Write', d: 'New row versions, with locks on the rows you change.' },
      { t: 'COMMIT', d: 'Others can see it. Or an error asks you to retry.' },
    ],
    tryIt: ['Go through the anomalies at read committed.', 'Raise the level until each one disappears.', 'Find the one that only serializable prevents.', 'For each anomaly read the cheaper fix that avoids raising the level.'],
    terms: [{ t: 'MVCC', d: 'Keeping several versions of a row so readers see a stable snapshot.' }, { t: 'Phantom', d: 'New rows appear when you repeat a query.' }, { t: 'Write skew', d: 'Two transactions read the same facts, change different rows and together break a rule.' }, { t: 'Lost update', d: 'Two read-modify-write cycles and one result vanishes.' }],
    use: ['PostgreSQL and Oracle default to read committed; MySQL (InnoDB) defaults to repeatable read.', 'Keep transactions short, with no network calls inside.', 'Serializable needs a retry loop.', 'Constraints are the strongest guard, because no code can forget them.'],
    watch: ['Believing ACID alone prevents lost updates at the default level.', 'Assuming that a level name means the same in every database.', 'Long transactions stop old versions from being cleaned up.'],
    code: { title: 'Four ways to sell the last ticket once', lang: 'sql', src: `-- 1. Atomic update: usually the best. Check that 1 row was updated.
UPDATE events SET seats = seats - 1 WHERE id = 7 AND seats > 0;

-- 2. Pessimistic: lock the row, then decide
BEGIN;
SELECT seats FROM events WHERE id = 7 FOR UPDATE;
UPDATE events SET seats = seats - 1 WHERE id = 7;
COMMIT;

-- 3. Optimistic: works when conflicts are rare; 0 rows means retry
UPDATE events SET seats = 41, version = 13 WHERE id = 7 AND version = 12;

-- 4. Serializable: the database finds the conflict; retry on SQLSTATE 40001
BEGIN ISOLATION LEVEL SERIALIZABLE;
SELECT count(*) FROM doctors WHERE on_call;
UPDATE doctors SET on_call = false WHERE name = 'Asha';
COMMIT;` },
    real: 'In 2014 the bitcoin exchange Flexcoin closed after attackers sent thousands of simultaneous transfers and overdrew accounts through a race in the balance check. CockroachDB makes serializable the default for this reason.',
    asked: [
      { q: 'Optimistic or pessimistic locking?', a: 'Optimistic when conflicts are rare: no waiting, just a version check and a retry. Pessimistic when conflicts are common or retries are expensive, such as a popular concert seat. Under heavy conflict, optimistic wastes most of its work.' },
      { q: 'What is the difference between a non-repeatable read and a phantom?', a: 'Non-repeatable: a row I already read changed or vanished. Phantom: my query with a condition returns additional rows that somebody inserted.' },
      { q: 'What does the C in ACID mean, and is it the C in CAP?', a: 'In ACID it means that a transaction moves the data from one valid state to another, respecting constraints. In CAP it means every read sees the latest write across replicas. They are different ideas that share a letter.' },
    ],
    quiz: { q: 'Under snapshot isolation two doctors both go off call, each updating their own row. Why is it allowed?', options: ['They wrote different rows, so there is no write conflict', 'The rows were dirty', 'The snapshot was too old', 'The database has a bug'], answer: 0, why: 'Snapshot isolation only detects two transactions writing the same row. This is write skew; use serializable or lock the rows you read.' },
  },
  {
    id: 'wal-recovery', n: 12, cat: 'db', icon: '📜', title: 'Write-ahead log & crash recovery',
    tagline: 'Write down what you will do before you do it.',
    problem: "A transfer changes two pages: minus 100 here, plus 100 there. The power fails after the first page reaches the disk. When the machine restarts, 100 rupees no longer exist.",
    idea: [
      "A database changes pages in memory and writes them to disk later. To survive a crash it follows one rule, the **write-ahead log (WAL)**: a description of each change must reach the disk **before** the changed page does, and before the client hears “committed”.",
      "It is also faster. The log is **appended in sequence**, while pages are scattered. One `fsync` of the log can confirm many transactions together (**group commit**), and the pages follow at leisure.",
      "After a crash, recovery **redoes** changes that are in the log but not in the pages, and **discards or undoes** transactions that never committed. A **checkpoint** writes all changed pages so that recovery can start from there and not from the beginning.",
      "The same log powers much more: **replication** sends it to followers, **point-in-time recovery** replays it to a chosen second, and **change data capture** turns it into events.",
    ],
    steps: [
      { t: 'Change in memory', d: 'The page is now “dirty”.' },
      { t: 'Append to the log', d: 'What changed, and a commit record.' },
      { t: 'fsync', d: 'Really on disk. Now tell the client “committed”.' },
      { t: 'Checkpoint', d: 'Write the pages later, in bulk.' },
      { t: 'Recover', d: 'Redo committed work, drop the rest.' },
    ],
    tryIt: ['Without the log, crash after one page was written.', 'Turn the log on and crash at the same point.', 'Crash before the commit record: the transfer must vanish completely.', 'Turn off fsync and crash just after “committed”.'],
    terms: [{ t: 'fsync', d: 'Force data from OS buffers to the physical disk.' }, { t: 'Dirty page', d: 'Changed in memory, not yet on disk.' }, { t: 'Checkpoint', d: 'The point before which everything is safely in the pages.' }],
    use: ['Log first, pages later.', 'Durability is only as good as the `fsync`.', 'Replication and change data capture reuse the log.', 'Any program can use the idea: write to a temporary file, fsync, then rename.'],
    watch: ['`synchronous_commit = off` in PostgreSQL is quicker and may lose the last moments of commits.', 'One machine’s disk is still one disk. Durability also needs replicas and backups.', 'An abandoned replication slot keeps log files until the disk is full.'],
    code: { title: 'A tiny WAL with recovery', lang: 'js', src: `import { openSync, writeSync, fsyncSync, readFileSync, existsSync } from 'node:fs';

class Store {
  constructor(path) {
    this.data = new Map();
    if (existsSync(path)) this.recover(path);
    this.fd = openSync(path, 'a');
  }
  commit(changes) {                                  // { key: value, ... }
    writeSync(this.fd, JSON.stringify(changes) + '\\n');
    fsyncSync(this.fd);                              // the durable moment
    for (const [k, v] of Object.entries(changes)) this.data.set(k, v);
  }
  recover(path) {
    for (const line of readFileSync(path, 'utf8').split('\\n')) {
      try {
        const changes = JSON.parse(line);            // a half-written last line fails here
        for (const [k, v] of Object.entries(changes)) this.data.set(k, v);
      } catch { break; }                             // torn write: never committed
    }
  }
}
// One line per transaction means all of it or none of it.
// Real systems add checksums, checkpoints and truncate a torn tail.` },
    real: 'In 2018 PostgreSQL developers found that on Linux a failed fsync could be reported once and then forgotten. The fix was to crash on purpose and recover from the log. SQLite, used in almost every phone, offers the same WAL design.',
    asked: [
      { q: 'If data is written twice, why is a WAL faster?', a: 'The commit only needs one sequential append, which can be shared by many transactions. The random page writes happen later and in bulk, and a page changed 50 times is written once.' },
      { q: 'How do you undo a mistaken DELETE from an hour ago?', a: 'Point-in-time recovery: restore the last base backup on a new server, replay the log until just before the statement, then copy the rows back. It only works if the logs are archived, so I would test it regularly.' },
    ],
    quiz: { q: 'When may the database tell the client “committed”?', options: ['When the change is in memory', 'When the changed pages are on disk', 'When the log with the commit record is safely on disk', 'After the next checkpoint'], answer: 2, why: 'From the log it can rebuild the pages after any crash, so waiting for the pages is unnecessary.' },
  },
];
