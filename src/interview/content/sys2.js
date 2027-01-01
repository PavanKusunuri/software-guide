/* Interview Prep 27–30 · System design questions (part 2) */
export const SYS2 = [
  {
    id: 'web-crawler', n: 27, cat: 'sys', icon: '🕷️', title: 'Design a web crawler',
    tagline: 'Visit a billion pages without knocking anybody over or going in circles.',
    asked: ['Design a crawler for a search engine.', 'How do you avoid visiting the same page twice?', 'How do you avoid overloading a website?'],
    short: 'A crawler is a loop: take a URL from the **frontier**, download it, save it, extract its links, and add the **new** ones back. The difficulty is in the rules around the loop: **politeness** (one queue per host with a pause between requests, and respect for `robots.txt`), **deduplication** of both URLs and content, **priority** for important pages, and limits that stop endless **traps**.',
    idea: [
      "At heart this is a graph search. Pages are nodes, links are edges, and you walk breadth-first from some starting pages. Say that first, and then say why the simple version fails: the graph is enormous, it changes while you walk, and it belongs to other people.",
      "**Politeness is the special part.** A page on `shop.com` links to 500 other pages on `shop.com`. A plain queue would now send 500 requests to one server in a second, which looks like an attack and gets you blocked. So the **frontier** is not one queue but *many*: one per host, each with a “not before” time. Workers only take from hosts whose pause is over. Read `robots.txt` once per host, cache it, and obey it.",
      "**Have we seen this URL?** First bring it into a standard form (**canonicalise**): lower-case the host, remove `#section`, sort the parameters, drop tracking ones such as `utm_source`. Then check it against the set of seen URLs. Ten billion URLs at 100 bytes each are 1 TB, too much for one machine’s memory. A **Bloom filter** with about 10 bits per URL needs only 12.5 GB and is wrong about 1% of the time, which here means skipping the odd page. That is acceptable.",
      "**Have we seen this content?** Mirrors and printer-friendly versions have different URLs but the same text. Compare a hash of the cleaned text for exact copies, and a **SimHash** for near copies: similar texts get similar fingerprints.",
      "**Traps** are sites that never end: a calendar with a “next month” link goes on until the year 9999. You cannot recognise every trap, so set **limits**: a maximum depth, a maximum number of pages per host, a maximum URL length, and lower priority for hosts whose pages all look the same.",
      "**Refresh.** A news front page changes every few minutes, and an old PDF never. Remember how often each page has changed and come back accordingly. `If-Modified-Since` and `ETag` let the server answer “304, nothing new” without sending the page again.",
    ],
    terms: [
      { t: 'Frontier', d: 'All known URLs not visited yet, with priorities and timing.' },
      { t: 'robots.txt', d: 'A file in which a site says what crawlers may fetch.' },
      { t: 'Canonical URL', d: 'One agreed way to write an address.' },
      { t: 'SimHash', d: 'A fingerprint that stays similar when the text is similar.' },
    ],
    example: {
      title: 'The numbers: 1 billion pages per month',
      table: {
        head: ['Question', 'Calculation', 'Result'],
        rows: [
          ['Pages per second', '1 B ÷ 30 days ÷ 86,400', '≈ 400'],
          ['Bandwidth', '400 × 500 KB', '200 MB/s = 1.6 Gbit/s'],
          ['Storage per month', '1 B × 100 KB compressed', '100 TB'],
          ['Connections open at once', '400 per second × 2 s each', '≈ 800: easy with async I/O'],
          ['Hosts needed at 1 request/s each', '400 ÷ 1', 'at least 400 hosts active at any time'],
        ],
      },
      outro: 'The surprise: the limit is not your hardware but **politeness**. You must always have hundreds of different hosts to work on.',
    },
    stepsTitle: 'The loop',
    steps: [
      { t: 'Pick', d: 'Take the best URL from a host whose pause is over.' },
      { t: 'Check', d: '`robots.txt` rules and your own limits.' },
      { t: 'Fetch', d: 'With a timeout, a size limit and an honest `User-Agent`.' },
      { t: 'Store', d: 'Save the page to object storage; skip it if the content is a duplicate.' },
      { t: 'Extract', d: 'Find the links and bring them into canonical form.' },
      { t: 'Filter & add', d: 'Drop seen URLs, give the rest a priority, add them to the host’s queue.' },
    ],
    tryIt: ['Crawl with politeness off and watch how many requests `shop.com` gets in a single tick.', 'Turn “Remember seen URLs” off and run 20 ticks. How many downloads were repeats?', 'Turn the depth limit off and watch the calendar trap grow.'],
    code: { title: 'A polite frontier', lang: 'js', src: `const TRACKING = /^(utm_|fbclid|gclid)/;

function canonical(raw, base) {
  const u = new URL(raw, base);                 // also lower-cases the host
  if (!/^https?:$/.test(u.protocol)) return null;
  u.hash = '';
  for (const k of [...u.searchParams.keys()]) if (TRACKING.test(k)) u.searchParams.delete(k);
  u.searchParams.sort();
  return u.href;
}

class Frontier {
  hosts = new Map();                            // host -> { queue, readyAt }
  seen = new Set();                             // a Bloom filter at large scale
  constructor({ delayMs = 1000, maxPerHost = 10_000 } = {}) {
    Object.assign(this, { delayMs, maxPerHost });
  }
  add(raw, base) {
    const url = canonical(raw, base);
    if (!url || this.seen.has(url)) return false;
    const { host } = new URL(url);
    const h = this.hosts.get(host) ?? { queue: [], readyAt: 0, total: 0 };
    if (h.total >= this.maxPerHost) return false;       // trap protection
    this.seen.add(url);
    h.queue.push(url); h.total += 1;
    this.hosts.set(host, h);
    return true;
  }
  next(now = Date.now()) {
    for (const h of this.hosts.values()) {              // at scale: a heap by readyAt
      if (h.queue.length && h.readyAt <= now) {
        h.readyAt = now + this.delayMs;                 // this host now gets a rest
        return h.queue.shift();
      }
    }
    return null;                                        // everyone is resting: wait
  }
}

const f = new Frontier();
f.add('https://Shop.com/a?utm_source=x&b=2&a=1#top');
console.log(f.add('https://shop.com/a?a=1&b=2'));       // false: the same page
console.log(f.next(0), f.next(0));                      // the URL, then null (resting)` },
    strong: ['Brings up **politeness** early. It is what makes this question special.', 'Separates duplicate URLs from duplicate content.', 'Uses a Bloom filter and knows which kind of mistake it makes.', 'Plans for traps with limits rather than clever detection.'],
    mistakes: ['One global queue with hundreds of workers pulling from it.', 'Forgetting DNS: at 400 pages per second it needs its own cache.', 'Ignoring pages that only appear after JavaScript runs. Say that rendering costs far more, and do it only for selected pages.'],
    follow: [
      { q: 'How do you spread this over 50 machines?', a: 'Give each **host** to one machine, using consistent hashing on the host name. That machine alone enforces politeness, without coordination. Links to other hosts are sent to their owner in batches.' },
      { q: 'What if a machine dies?', a: 'Save the frontier to disk or a durable queue often. Another machine takes over those hosts from the last save. A few pages may be fetched twice, which is harmless.' },
      { q: 'How do you decide what to crawl first?', a: 'Combine signals: how many good pages link to it (PageRank-like), how often it changes, how deep it is in the site. Have several priority queues and choose from the higher ones more often, but never *only* from them, or the rest starves.' },
    ],
    quiz: { q: 'Your crawler has 200 workers and a site complains about a flood of requests. What is the right fix?', options: ['Use fewer workers', 'One queue per host with a minimum delay', 'A faster parser', 'Change the User-Agent'], answer: 1, why: 'The problem is the rate *per host*. Separate host queues keep all 200 workers busy on different sites while each site sees a gentle pace.' },
  },
  {
    id: 'file-sync', n: 28, cat: 'sys', icon: '🗂️', title: 'Design Dropbox (file sync)',
    tagline: 'Change one sentence in a 1 GB file, and upload only that piece.',
    asked: ['Design Dropbox or Google Drive.', 'How do you avoid uploading the whole file again after a small change?', 'Two people edit the same file offline. What happens?'],
    short: 'Cut files into **chunks** of about 4 MB and name each chunk by the **hash** of its content. A file is then only a **list of hashes**. To sync, compare the lists and transfer the missing chunks. The same chunk is stored once, no matter how many files contain it. Keep **metadata** in a relational database and **chunks** in object storage. When edits conflict, keep **both** copies.',
    idea: [
      "The simple version uploads the whole file on every save. Edit one line of a 1 GB presentation and you send 1 GB, again and again, possibly from a phone. Everything good about this design follows from avoiding that.",
      "**Chunking.** Split the file into pieces and calculate a **SHA-256** hash of each. The hash is the chunk’s name. Two chunks with the same hash have the same content, so storage needs only one. When you save, the client compares the new list of hashes with the old one and uploads only what the server does not have.",
      "**Two worlds.** *Metadata* is small, structured and must be right: names, folders, versions, sharing. That needs transactions, so use a relational database. *Chunks* are huge, never change and are looked up by name, which is perfect for object storage such as S3. The client uploads chunks **directly** to storage with a short-lived signed URL, so your servers never carry the heavy traffic.",
      "**Order matters.** Upload the chunks first, then save the new file version in one transaction. If the connection drops halfway, some unused chunks are left over (cleaned up later), but nobody ever sees a broken file. The other way round, other devices would be told about a file whose content does not exist yet.",
      "**Telling other devices.** Each change gets a growing number per account. A device remembers the last number it saw and asks “what is new since 1042?”. An open connection (long poll or WebSocket) only says “something changed”, and the device then asks. This survives being offline for a week, because missing a signal loses nothing.",
      "**Conflicts.** Each save says which version it was based on. If you edited version 5 while someone else already saved version 6, the server refuses. Merging unknown binary files is not possible in general, so keep both: `report (Maya’s conflicted copy).docx`. It is not pretty, but **never lose the user’s work** is the right priority.",
      "**A subtle trap: fixed-size chunks.** Insert one byte at the beginning and every chunk boundary shifts, so *every* hash changes. **Content-defined chunking** cuts where the content itself matches a pattern, so the boundaries move along with the text and only the edited chunk changes. Try it in the demo.",
    ],
    terms: [
      { t: 'Chunk', d: 'A piece of a file, stored under the hash of its content.' },
      { t: 'Content-addressed', d: 'The name is calculated from the content, so equal content has one name.' },
      { t: 'Deduplication', d: 'Store equal pieces only once.' },
      { t: 'Cursor', d: 'The number of the last change a device has seen.' },
    ],
    example: {
      title: 'A 1 GB file, 4 MB chunks, one slide changed',
      table: {
        head: ['Approach', 'Upload', 'At 20 Mbit/s'],
        rows: [
          ['Whole file', '1 GB', '≈ 7 minutes'],
          ['Chunks (1 of 250 changed)', '4 MB + a list of 250 hashes (≈ 8 KB)', '≈ 2 seconds'],
          ['A colleague saves the same file in their account', 'only the list of hashes', 'instant'],
        ],
      },
      outro: 'A hash is 32 bytes, so 250 of them are 8,000 bytes. Small lists that describe large data are a pattern worth remembering. Git works the same way.',
    },
    tryIt: ['Change a word in the middle. How many chunks are uploaded with each method?', 'Now add one word at the very **beginning** with fixed-size chunks.', 'Switch to content-defined chunks and do the same.'],
    code: { title: 'Upload only what is missing', lang: 'js', src: `import { createHash } from 'node:crypto';
const SIZE = 4 * 1024 * 1024;
const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

function split(buffer, size = SIZE) {
  const chunks = [];
  for (let i = 0; i < buffer.length; i += size) {
    const data = buffer.subarray(i, i + size);
    chunks.push({ hash: sha256(data), data });
  }
  return chunks;
}

async function save({ path, buffer, baseVersion }, api) {
  const chunks = split(buffer);
  const hashes = chunks.map((c) => c.hash);

  // 1. Which pieces does the server not have yet?
  const missing = new Set(await api.missing(hashes));

  // 2. Upload them straight to object storage (each hash once)
  const unique = new Map(chunks.map((c) => [c.hash, c.data]));
  await Promise.all([...missing].map((h) => api.upload(h, unique.get(h))));

  // 3. Only now make the new version visible, if nobody was faster
  const res = await api.commit({ path, hashes, baseVersion });
  if (res.status === 'conflict') {
    await api.commit({ path: path + ' (conflicted copy)', hashes, baseVersion: 0 });
  }
  return { uploaded: missing.size, total: hashes.length };
}` },
    strong: ['Separates metadata from file content within the first few minutes.', 'Explains **why** chunks are uploaded before metadata.', 'Chooses “keep both copies” for conflicts and says why.', 'Mentions signed URLs, so the servers stay out of the data path.'],
    mistakes: ['Storing files inside the database.', 'Trusting a push message as the only way to hear about changes. Messages get lost; cursors do not.', 'Promising to merge any file automatically.'],
    follow: [
      { q: 'What is the privacy problem with deduplicating across users?', a: 'If the server answers “I already have this chunk”, you learn that *someone* has that file. An attacker could test for a particular document. Deduplicate only **within** an account, or always let the client upload and remove duplicates quietly on the server.' },
      { q: 'How do you delete a chunk that many files share?', a: 'Keep a reference count per chunk, or regularly run a mark and sweep: mark every hash used by any version, and delete unmarked chunks older than some safe period. The waiting period protects chunks that were just uploaded but not committed yet.' },
      { q: 'How would you store old versions cheaply?', a: 'They come almost free: a version is just another list of hashes, and unchanged chunks are shared. Limit history to, say, 30 days, and move rarely used chunks to cheaper storage.' },
    ],
    quiz: { q: 'Why upload the chunks before saving the metadata?', options: ['It is faster', 'So other devices never see a file whose content is missing', 'To save storage', 'Because hashes need the metadata'], answer: 1, why: 'If the upload breaks off, the old version stays valid. The new version appears only when all of its pieces exist.' },
  },
  {
    id: 'kv-store', n: 29, cat: 'sys', icon: '🗝️', title: 'Design a key-value store',
    tagline: 'Build a small Cassandra: how data reaches the disk, and how it survives losing a machine.',
    asked: ['Design a distributed key-value store.', 'How would you make writes very fast?', 'What does `R + W > N` mean?'],
    short: 'On **one machine**, use an **LSM tree**: append each write to a log, keep it in a sorted table in memory, and flush that to disk as a sorted file. Writes are quick because nothing is changed in place. **Across machines**, place keys with consistent hashing and keep **N copies**. Wait for **W** of them when writing and ask **R** when reading. If **R + W > N**, every read overlaps with the latest write.',
    idea: [
      "Split the question in two and say so: first **one node** (how do bytes reach the disk?), then **many nodes** (how do we find keys and survive failures?). It gives the conversation a clear shape.",
      "**Writing on one node.** Disks love writing one thing after another and hate jumping about. So: (1) append the write to a **log**, for safety after a crash; (2) put it in the **memtable**, a sorted structure in memory; (3) reply “done”. When the memtable is full, write it to disk as one **sorted file** (an SSTable) that is never changed again.",
      "**Reading on one node.** The newest value may be in the memtable or in any file, so look from newest to oldest and stop at the first hit. That could mean many files. Two tricks help: a **Bloom filter** per file says “definitely not in here” without touching the disk, and **compaction** merges files in the background and throws away old values.",
      "**Deleting** is surprising. You cannot remove a key from a file that never changes, so you write a **tombstone**: “this key is deleted”. Without it, a read would find the older value in an older file and the key would come back from the dead. Tombstones disappear during compaction.",
      "So an **LSM tree** makes writes cheap and reads a bit more expensive. A **B-tree**, as used in PostgreSQL and MySQL, updates pages in place: reads need only one short path, while writes jump around. That is the trade-off to state: LSM for many writes, B-tree for many reads.",
      "**Many nodes.** Consistent hashing chooses N = 3 nodes for each key. With W = 2 and R = 2, any two nodes you read from must include at least one of the two that took the write, because 2 + 2 > 3. One node can be down, and everything still works. Choose W = 1, R = 1 for speed, accepting old values sometimes.",
      "**When copies differ.** Someone must decide which value is newer. **Last write wins** uses timestamps: simple, but clocks are never perfectly equal, so a write can silently vanish. **Version vectors** notice that two writes happened independently and hand both to the application. Differences are repaired when reading (**read repair**) and in the background by comparing **Merkle trees**: hashes of hashes that find the differing range without sending all the data.",
    ],
    terms: [
      { t: 'Memtable', d: 'The sorted table in memory that receives new writes.' },
      { t: 'SSTable', d: 'A sorted file on disk that is never changed.' },
      { t: 'Compaction', d: 'Merging files and dropping outdated values.' },
      { t: 'Tombstone', d: 'A marker that says “this key was deleted”.' },
    ],
    example: {
      title: 'Choosing R and W with N = 3 copies',
      table: {
        head: ['Setting', 'R + W > N?', 'You get', 'Good for'],
        rows: [
          ['W = 2, R = 2', '4 > 3 ✅', 'Reads overlap the latest write; one node may fail', 'The sensible default'],
          ['W = 3, R = 1', '4 > 3 ✅', 'Very fast reads, but one dead node blocks **writes**', 'Data that rarely changes'],
          ['W = 1, R = 1', '2 < 3 ❌', 'Fastest, but reads may be old', 'Counters, activity feeds'],
          ['W = 1, R = 3', '4 > 3 ✅', 'Fast writes, but one dead node blocks **reads**', 'Logs you seldom read'],
        ],
      },
      outro: 'The quorum part has its own simulator in the Scaling Playbook, lesson 23 (CAP theorem). The demo below covers the part inside one node.',
    },
    tryIt: ['Write `a`, `b`, `c` and `d`, and watch the memtable being flushed to a file.', 'Write `a` again a few times, then read it. Which copy wins?', 'Delete `a` and read it. Then look for the tombstone.', 'Read a key that does not exist, with and without Bloom filters. Then compact.'],
    code: { title: 'The heart of an LSM tree', lang: 'js', src: `const TOMBSTONE = Symbol('deleted');

class LsmStore {
  memtable = new Map();
  files = [];                                  // newest first, each one sorted and frozen
  constructor({ limit = 4, log = [] } = {}) { this.limit = limit; this.log = log; }

  put(key, value) {
    this.log.push([key, value]);               // 1. durable first (append-only)
    this.memtable.set(key, value);             // 2. then memory
    if (this.memtable.size >= this.limit) this.flush();
  }
  delete(key) { this.put(key, TOMBSTONE); }

  flush() {
    const sorted = [...this.memtable].sort(([a], [b]) => (a < b ? -1 : 1));
    this.files.unshift(new Map(sorted));
    this.memtable.clear();
    this.log.length = 0;                       // its content is safely in a file now
  }
  get(key) {
    for (const table of [this.memtable, ...this.files]) {
      if (table.has(key)) {                    // in real life: ask the Bloom filter first
        const v = table.get(key);
        return v === TOMBSTONE ? undefined : v;
      }
    }
    return undefined;
  }
  compact() {
    const merged = new Map();
    for (const f of [...this.files].reverse()) for (const [k, v] of f) merged.set(k, v);
    for (const [k, v] of merged) if (v === TOMBSTONE) merged.delete(k);
    this.files = [new Map([...merged].sort(([a], [b]) => (a < b ? -1 : 1)))];
  }
}

const db = new LsmStore({ limit: 2 });
db.put('a', 1); db.put('b', 2); db.put('a', 9); db.delete('b');
console.log(db.get('a'), db.get('b'), db.files.length);   // 9 undefined 2
db.compact();
console.log(db.files.length, db.files[0].size);           // 1 1` },
    strong: ['Handles one node first, then many.', 'Explains LSM against B-tree with the kind of workload.', 'Brings up **tombstones** unprompted.', 'Calculates R + W for a concrete failure: “if one node is down…”.'],
    mistakes: ['Jumping to replication with no idea how data is stored.', 'Believing `R + W > N` gives perfect, linearizable consistency. Concurrent writes and failed partial writes still cause odd results.', 'Dropping tombstones too early. A node that was offline brings the deleted key back.'],
    follow: [
      { q: 'A node is down for an hour. What happens to its writes?', a: '**Hinted handoff**: another node keeps the writes with a note, “belongs to node C”, and delivers them when C returns. If C is away longer than the hints are kept, a full repair with Merkle trees closes the gap.' },
      { q: 'How do nodes learn that another node is dead?', a: '**Gossip**: every second each node tells a few random others what it knows. News spreads to everyone in a few rounds, with no central server. Nodes are *suspected* first and declared dead later, so a short pause does not start a huge data move.' },
      { q: 'Why not use a B-tree for everything?', a: 'For reads and range scans, B-trees are great. But each small random write may rewrite a whole page (and log it), which wears out SSDs and limits write speed. LSM turns many small random writes into a few large sequential ones, and pays with compaction work in the background.' },
    ],
    quiz: { q: 'N = 3, W = 1, R = 1. You write a value and read it straight away. What may happen?', options: ['You always get the new value', 'You may get the old value', 'The read fails', 'The write is lost'], answer: 1, why: '1 + 1 is not greater than 3. The read can go to a copy that has not received the write yet.' },
  },
  {
    id: 'collab-editing', n: 30, cat: 'sys', icon: '✍️', title: 'Design Google Docs (collaborative editing)',
    tagline: 'Two people type at the same moment. Both must end up with the same text.',
    asked: ['Design a collaborative editor like Google Docs.', 'What happens when two people edit the same sentence at once?', 'OT or CRDT?'],
    short: 'Send **operations** (“insert X at position 5”), not whole documents. Apply your own edits at once so typing feels instant, and send them to the server over a **WebSocket**. Because positions shift when others type, edits must be adjusted: **Operational Transformation** changes the position, and **CRDTs** give every character a permanent id, so there is nothing to adjust. Save an operation log plus regular **snapshots**.',
    idea: [
      "Why not save the whole document? Because the last save wins: Maya fixes a typo, Sam adds a paragraph, and whoever saves second erases the other’s work. Locking the document is safe, but then it is no longer collaborative. So we exchange **small operations** instead.",
      "**The core problem.** The text is `CAT`. At the same moment, Maya inserts `S` at the end, position 3, giving `CATS`, and Sam inserts `X` at the front, position 0, giving `XCAT`. Now each receives the other’s operation. Sam applies “insert S at 3” to `XCAT` and gets `XCAST`. Maya applies “insert X at 0” and gets `XCATS`. **The two screens now differ**, and they will never agree again.",
      "**Operational Transformation (OT)** fixes the operation before applying it. Sam has already inserted one character *before* position 3, so Maya’s operation must become “insert S at **4**”. Now both show `XCATS`. The rule for two inserts: if the other one happened earlier in the text, move one to the right. Ties need a fixed rule, such as the lower user id goes first.",
      "**With a central server, OT is manageable.** The server puts all operations in one order and numbers them. A client says “this is based on version 41”. If the server is already at 43, it transforms the operation against 42 and 43, applies it, and sends it to everyone. Google Docs works this way.",
      "**CRDTs** take another path. Instead of positions, every character gets a **unique, permanent id**, and an insert says “put this *after character 7f3*”. That stays true no matter what others do, so operations can arrive in any order and everyone still ends up with the same text. That is ideal for working offline or without a server. The price is extra data per character, and deleted characters must be remembered. Libraries such as Yjs and Automerge have made this practical.",
      "**The rest is a normal system.** One document’s users should be connected to the same server, so route by document id. Append every operation to a log, and save a **snapshot** every few hundred operations, so that opening a document loads the snapshot plus the last few edits. Cursors and “Sam is typing” are **presence**: send them often, never store them, and do not worry about losing some.",
    ],
    terms: [
      { t: 'Operation', d: 'A small change: insert or delete, at a place.' },
      { t: 'Convergence', d: 'Once everyone has all operations, everyone sees the same text.' },
      { t: 'CRDT', d: 'Conflict-free replicated data type: merging in any order gives the same result.' },
      { t: 'Presence', d: 'Short-lived information: who is here, and where their cursor is.' },
    ],
    example: {
      title: 'OT or CRDT?',
      table: {
        head: ['', 'OT', 'CRDT'],
        rows: [
          ['How it finds the place', 'Position, adjusted when needed', 'Permanent id of the neighbouring character'],
          ['Needs a central server', 'In practice, yes', 'No'],
          ['Long time offline', 'Difficult', 'Natural'],
          ['Extra data', 'Little', 'More (ids, deleted characters)'],
          ['Hard part', 'Correct rules for every pair of operations', 'Keeping the data small'],
          ['Examples', 'Google Docs', 'Yjs, Automerge, Apple Notes'],
        ],
      },
      outro: 'A safe recommendation: always online with a server → OT or a CRDT both work. Offline-first → CRDT. And in both cases, **use a proven library** rather than writing your own.',
    },
    tryIt: ['With transformation off, let both insert at different places and deliver the operations. Compare the two screens.', 'Turn transformation on and repeat.', 'Let both insert at the **same** position. Which rule decides the order?'],
    code: { title: 'Transforming two concurrent operations', lang: 'js', src: `const apply = (text, op) => (op.type === 'insert'
  ? text.slice(0, op.pos) + op.ch + text.slice(op.pos)
  : op.type === 'delete' ? text.slice(0, op.pos) + text.slice(op.pos + 1)
    : text);                                            // 'noop'

// Rewrite "op" so that it means the same after "other" has been applied
function transform(op, other) {
  const moved = { ...op };
  if (op.type === 'noop' || other.type === 'noop') return moved;

  if (other.type === 'insert') {
    const otherIsFirst = other.pos < op.pos
      || (other.pos === op.pos && (op.type === 'delete' || other.user < op.user));
    if (otherIsFirst) moved.pos += 1;
  } else if (other.pos < op.pos) {
    moved.pos -= 1;
  } else if (other.pos === op.pos && op.type === 'delete') {
    moved.type = 'noop';                                // both deleted the same character
  }
  return moved;
}

const maya = { type: 'insert', pos: 3, ch: 'S', user: 1 };
const sam  = { type: 'insert', pos: 0, ch: 'X', user: 2 };

const mayaSees = apply(apply('CAT', maya), transform(sam, maya));
const samSees  = apply(apply('CAT', sam), transform(maya, sam));
console.log(mayaSees, samSees);                         // XCATS XCATS` },
    strong: ['Shows the problem with a **tiny example** such as `CAT` before naming any algorithm.', 'Applies edits locally first, so that typing feels instant.', 'Uses snapshots plus a log, and explains how a document is opened.', 'Treats cursors differently from text.'],
    mistakes: ['“Use WebSockets” as the complete answer. That is transport, not conflict handling.', 'Locking paragraphs. It only makes the problem smaller, and it annoys people.', 'Offering to write a CRDT from scratch in production.'],
    follow: [
      { q: 'How does undo work with several people?', a: 'Undo must reverse **your own** last operation, not the last one in the document. So create the inverse of your operation, transform it against everything that came after, and send it as a normal new operation.' },
      { q: '5,000 people open the same document. What breaks?', a: 'Sending every keystroke and cursor to everyone: 50 typists × 5,000 viewers. Let most people be **viewers** who get updates in batches once a second through a fan-out layer, limit the number of live editors, and show only a few cursors.' },
      { q: 'How do you show version history?', a: 'You already have it: snapshots plus the operation log. To show an old version, load the nearest snapshot before it and apply operations up to that moment. Merge very old operations into snapshots to save space.' },
    ],
    quiz: { q: 'The text is `HELLO`. You insert `!` at position 5. At the same moment someone inserts `>` at position 0. What should your operation become on their screen?', options: ['Insert at 5', 'Insert at 6', 'Insert at 4', 'It is dropped'], answer: 1, why: 'One character was added before your position, so everything to its right, including your insert, moves by one.' },
  },
];
