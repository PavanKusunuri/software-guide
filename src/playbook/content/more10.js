/* Lessons 138-147: the topics that were listed as "coming next". Numbers in the text are teaching examples. */
const q = (question, options, answer, why, notes) => ({ q: question, options, answer, why, notes });

export const MORE10 = [
  {
    id: 'bulk-import-export', n: 138, cat: 'architecture', icon: '📦', title: 'Bulk import & export',
    tagline: 'Moving a million rows without timing out, duplicating them or losing track.',
    problem: 'A customer uploads a 500,000-row CSV. The web request runs for ten minutes, the load balancer gives up after sixty seconds, and the user clicks Upload again. Now two copies of the import are running and nobody knows which rows are in.',
    idea: [
      'Do not do the work **inside the request**. Accept the file, store it, create a **job** with an id and answer at once. A background worker does the work, and the client asks for the status or is told when it is done.',
      'Process the file in **chunks** and **record how far you got**. After a crash the worker continues from the last finished chunk. A chunk may run twice, so writing it must be safe to repeat: use an **upsert** on a key that identifies the record.',
      'Expect **bad rows**. Check each row, load the good ones and give the user a file of the rejected ones with a reason for each, not just “import failed”. Exports mirror this: a job **streams** rows into a file and returns a short-lived download link.',
    ],
    steps: [
      { t: 'Accept', d: 'Upload to file storage, create the job, return its id.' },
      { t: 'Validate', d: 'Read as a stream; check the header, types and limits.' },
      { t: 'Apply in chunks', d: 'Upsert a few thousand rows per transaction and save the position.' },
      { t: 'Report', d: 'Counts of created, updated and rejected, plus an error file.' },
    ],
    tryIt: [
      'Raise the chunk size: fewer round trips, but more is redone after a crash.',
      'Turn checkpoints off and see what one crash costs.',
      'Add workers: the job finishes sooner, until the database is the limit.',
      'Turn checkpoints and upsert both off: the repeated rows become duplicates.',
    ],
    terms: [
      { t: 'Job', d: 'A record of long-running work, with a status and progress the client can ask about.' },
      { t: 'Checkpoint', d: 'The saved position of the last finished chunk, so a restart continues there.' },
      { t: 'Staging table', d: 'A temporary table that receives raw rows so they can be checked before going live.' },
    ],
    use: ['Customer data imports and moves from another product.', 'Reports and “download my data” features.', 'Nightly feeds exchanged with partners.'],
    watch: [
      'Loading the whole file into memory: one large upload crashes the worker.',
      'One transaction for the whole file holds locks for the entire run and loses everything on one bad row.',
      'A cell starting with `=` in an exported CSV can run as a formula when opened. Escape it.',
    ],
    code: { title: 'A resumable import: chunks, checkpoint and upsert', lang: 'js', src: `// \`rows\` is a stream, so the file is never all in memory. \`db\` is your database client.
async function runImport(job, rows, db, size = 1000) {
  let batch = [];
  let line = 0;

  for await (const row of rows) {
    line += 1;
    if (line <= job.doneLines) continue;          // finished before a crash

    batch.push(row);
    if (batch.length === size) {
      await apply(job, batch, line, db);
      batch = [];
    }
  }
  if (batch.length) await apply(job, batch, line, db);
}

async function apply(job, batch, line, db) {
  const good = batch.filter((r) => r.email.includes('@'));
  const bad = batch.filter((r) => !r.email.includes('@'));

  await db.transaction(async (tx) => {
    await tx.upsert('contacts', good, { key: 'email' });
    await tx.insert('import_errors', bad.map((row) => ({ job: job.id, row, reason: 'bad email' })));
    await tx.update('jobs', job.id, { doneLines: line });   // saved with the data, or not at all
  });
}` },
    real: 'Salesforce’s Bulk API 2.0 follows this shape: you create a job, upload a CSV, mark the upload complete, wait for the job to finish and then download the successful and the failed records separately.',
    quiz: q(
      'A worker crashes, and part of an import is processed a second time. What stops duplicate records?',
      ['A longer request timeout', 'An upsert on a key that identifies the record', 'A bigger chunk size', 'Uploading the file twice and comparing'], 1,
      'An upsert on such a key gives the same result however many times it runs.',
      ['The work is in a background job, so the request timeout plays no part.', '', 'Bigger chunks only mean that more rows are repeated.', 'Comparing two copies of the file says nothing about what is already in the database.'],
    ),
  },
  {
    id: 'mobile-architecture', n: 139, cat: 'architecture', icon: '📱', title: 'Mobile app architecture',
    tagline: 'An app that copes with a bad network, old versions and a small battery.',
    problem: 'Your app shows a spinner after every tap. In a lift it shows an error and loses what the user typed. And a bug you fixed last week is still happening, because many people have not updated.',
    idea: [
      'Split the app into a **UI layer** that only draws state, and a **data layer** that owns it. State flows down to the screen and events flow up, in one direction, so a screen cannot quietly keep a second copy of the truth.',
      'For anything that must work offline, make the **local database the source of truth**. The screen reads from it, so changes appear at once. A **sync** step sends waiting changes (the **outbox**) to the server and pulls down changes made elsewhere.',
      'Unlike a web site, you **cannot update everyone at once**. Old versions keep calling your API for months. Keep the API backwards compatible, switch risky features off remotely with flags, and keep a way to ask very old versions to upgrade.',
    ],
    steps: [
      { t: 'Save locally', d: 'Write to the device database and show it immediately.' },
      { t: 'Queue', d: 'Add the change to an outbox with a unique id.' },
      { t: 'Sync', d: 'When the network returns, send in order and retry with back-off.' },
      { t: 'Reconcile', d: 'Apply the server’s answer and other devices’ changes; resolve conflicts.' },
    ],
    tryIt: [
      'Stay offline and add notes: they appear at once and wait in the outbox.',
      'Go online and sync: the server receives them in order.',
      'Tick “lose the reply”, sync, then sync again with and without operation ids.',
      'Switch to “server first” while offline: nothing can be added at all.',
    ],
    terms: [
      { t: 'Source of truth', d: 'The one place that owns a piece of data. Everything else is a view of it.' },
      { t: 'Outbox', d: 'A stored list of changes that still have to reach the server.' },
      { t: 'Unidirectional data flow', d: 'State goes down to the screen, events go up to whatever owns the state.' },
    ],
    use: ['Chat, notes, forms filled in on site and shopping carts.', 'Any app used on trains, in basements or on weak networks.', 'Apps where several screens show the same data.'],
    watch: [
      'Never put secrets in the app: anyone can unpack it.',
      'Frequent polling drains the battery. Use push messages to wake the app.',
      'The operating system can end your app at any moment, so save as you go.',
    ],
    code: { title: 'Local first: show at once, send when possible', lang: 'js', src: `// The screen reads from \`store\`. The outbox is sent when the network allows.
function addNote(store, text) {
  const note = { id: crypto.randomUUID(), text, pending: true };
  store.notes.push(note);                       // on screen at once, even offline
  store.outbox.push({ opId: note.id, type: 'add', note });
}

async function sync(store, api) {
  while (store.outbox.length) {
    const op = store.outbox[0];
    // The server remembers opId, so sending it again adds nothing twice.
    const saved = await api.send(op);           // throws when offline: op stays queued
    store.outbox.shift();
    const note = store.notes.find((n) => n.id === op.opId);
    Object.assign(note, saved, { pending: false });
  }
}` },
    real: 'Google’s Android architecture guide recommends a UI layer and a data layer, one source of truth for each kind of data and one-way data flow. In offline-first apps that source of truth is usually a local database.',
    quiz: q(
      'You change the shape of an API response to fix a bug. Why can this break users?',
      ['Phones keep DNS records forever', 'Old app versions are still installed and expect the old shape', 'App stores block server changes', 'Mobile networks remove new fields'], 1,
      'You do not decide when people update, so the server has to keep serving older clients.',
      ['DNS records expire, and they have nothing to do with the shape of a response.', '', 'A store reviews the app, not your server.', 'With HTTPS the network carries the bytes unchanged.'],
    ),
  },
  {
    id: 'webrtc', n: 140, cat: 'architecture', icon: '🎥', title: 'WebRTC & peer-to-peer',
    tagline: 'Video and audio between devices, and what to do when a direct path is impossible.',
    problem: 'A three-person video call is smooth. With ten people, laptops overheat and video freezes, because every laptop is uploading its camera nine times. And two people behind company firewalls cannot connect at all.',
    idea: [
      '**WebRTC** lets browsers and apps send encrypted audio, video and data with low delay. To connect, the two sides first swap connection details through **your own server**. This is **signalling**, and WebRTC leaves its design to you.',
      'Most devices sit behind a **NAT**. A **STUN** server tells a device its public address so a direct path can be tried. When a firewall blocks that, a **TURN** server **relays** the media. Trying the options and keeping one that works is called **ICE**.',
      'For groups, a **mesh** makes every device upload to every other. An **SFU** server receives each stream once and forwards copies. An **MCU** decodes all streams and mixes them into one, which saves bandwidth but costs much more server work.',
    ],
    steps: [
      { t: 'Signal', d: 'Exchange offer, answer and candidates through your server.' },
      { t: 'Gather paths', d: 'Local, public (from STUN) and relay (from TURN) addresses.' },
      { t: 'Connect', d: 'ICE tests the pairs and keeps a working one.' },
      { t: 'Send media', d: 'Encrypted streams, with quality that follows the network.' },
    ],
    tryIt: [
      'In a mesh, add people and watch each device’s upload grow.',
      'Switch to SFU: upload stays at one stream.',
      'Switch to MCU: download drops to one stream, and the server does the work.',
      'Turn on the strict firewall: that person’s media goes through your relay.',
    ],
    terms: [
      { t: 'Signalling', d: 'The exchange, through your server, of what is needed to set up a connection.' },
      { t: 'TURN', d: 'A relay server used when no direct path between two devices works.' },
      { t: 'SFU', d: 'Selective forwarding unit: a server that passes streams on without mixing them.' },
    ],
    use: ['Video calls, voice rooms and screen sharing.', 'Remote control and live collaboration that need very low delay.', 'Sending files straight from one user to another.'],
    watch: [
      'Always provide TURN: some users cannot connect without it.',
      'Relayed media is on your bandwidth bill.',
      'A direct connection shows each side the other’s IP address. Relay everything if that matters.',
    ],
    code: { title: 'The caller’s side in a browser', lang: 'js', src: `// \`signal\` is your own WebSocket to the other person. \`video\` is a <video> element.
const pc = new RTCPeerConnection({
  iceServers: [
    { urls: 'stun:stun.example.com:3478' },
    { urls: 'turn:turn.example.com:3478', username: 'temp-user', credential: 'short-lived' },
  ],
});
pc.onicecandidate = (e) => e.candidate && signal.send({ candidate: e.candidate });
pc.ontrack = (e) => { video.srcObject = e.streams[0]; };

signal.onMessage = async (msg) => {
  if (msg.answer) await pc.setRemoteDescription(msg.answer);
  if (msg.candidate) await pc.addIceCandidate(msg.candidate);
};

const media = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
media.getTracks().forEach((track) => pc.addTrack(track, media));

await pc.setLocalDescription(await pc.createOffer());
signal.send({ offer: pc.localDescription });` },
    real: 'Discord has described its voice service as a signalling component plus a selective forwarding unit (SFU): each person in a call connects to the server, which forwards the media, instead of everyone connecting to everyone.',
    quiz: q(
      'Ten people join a call built as a mesh. What limits it first?',
      ['The signalling server’s processor', 'Each device has to encode and upload its video nine times', 'The STUN server’s bandwidth', 'The number of encryption keys'], 1,
      'In a mesh every device sends to every other one, so upload and processing grow with the group.',
      ['Signalling is a few small messages at the start.', '', 'STUN only answers “what is my address?”; no media passes through it.', 'Keys are tiny and cheap to create.'],
    ),
  },
  {
    id: 'message-ordering', n: 141, cat: 'architecture', icon: '🔢', title: 'Message ordering & partitioning',
    tagline: 'Keeping related messages in order without putting everything in one line.',
    problem: '“Order cancelled” is processed before “order created”. The cancel finds nothing, the create then goes through, and a cancelled order is shipped. The queue was fast, but two workers took the two messages at once.',
    idea: [
      'One queue read by **one** consumer keeps order, and can go no faster than that consumer. Real systems only need order **among messages about the same thing**: one order, one account, one chat.',
      'So split the stream into **partitions** and choose a **key**. Messages with the same key go to the same partition, which one consumer reads in order. Different keys run in parallel. Kafka partitions and Amazon SQS message groups work on this idea.',
      'Order can still break: a **retry** sent to the back of the line, a consumer that hands work to several threads, two producers, or a change in the number of partitions. A **sequence number** per key lets the consumer spot old and missing messages.',
    ],
    steps: [
      { t: 'Name the unit', d: 'What must be in order? Usually one entity id.' },
      { t: 'Key by it', d: 'The same key always goes to the same partition.' },
      { t: 'Process in turn', d: 'One message at a time in each partition.' },
      { t: 'Defend', d: 'Check sequence numbers; drop old ones, hold back early ones.' },
    ],
    tryIt: [
      'Choose a random key: events of one order are spread out and overtake each other.',
      'Key by order id: order is kept and all partitions still work.',
      'Key by shop, with one big shop: one partition does most of the work.',
      'Let a failed message retry later instead of blocking, and watch the order break.',
    ],
    terms: [
      { t: 'Partition key', d: 'The value that decides which partition a message goes to.' },
      { t: 'Sequence number', d: 'A counter per entity that shows the order in which things happened.' },
      { t: 'Head-of-line blocking', d: 'One stuck message holding up everything behind it.' },
    ],
    use: ['Changes of state for orders, payments and accounts.', 'Messages inside one chat.', 'Replaying database changes into another system.'],
    watch: [
      'Order across everything means one partition and one consumer: the slowest design.',
      'A hot key fills one partition while the others sit idle.',
      'Adding partitions moves keys, so old and new messages of a key can be handled out of order.',
    ],
    code: { title: 'Apply events in order, however they arrive', lang: 'js', src: `// In production, keep \`next\` in the database, updated together with the data.
const state = new Map();                        // orderId -> { next, waiting }

function handle(event, apply) {
  const s = state.get(event.orderId) ?? { next: 1, waiting: new Map() };
  state.set(event.orderId, s);

  if (event.seq < s.next) return;               // old or repeated: ignore it
  s.waiting.set(event.seq, event);              // early: hold it until the gap fills

  while (s.waiting.has(s.next)) {
    apply(s.waiting.get(s.next));
    s.waiting.delete(s.next);
    s.next += 1;
  }
}` },
    real: 'Amazon SQS FIFO queues keep order within a message group id and can process different groups in parallel. Apache Kafka promises order within a partition, not across a whole topic.',
    quiz: q(
      'You need each account’s events in order, and high throughput. What do you do?',
      ['Use one partition for the whole topic', 'Partition by account id', 'Partition at random and sort at the end of the day', 'Add more consumers to one ordinary queue'], 1,
      'Each account stays in one ordered partition, and different accounts run in parallel.',
      ['The order is right, but only one consumer can work.', '', 'By then the actions have already been carried out in the wrong order.', 'Consumers sharing a queue take messages at the same time and finish in any order.'],
    ),
  },
  {
    id: 'storage-engines', n: 142, cat: 'database', icon: '🧱', title: 'Database internals: B-trees & LSM',
    tagline: 'Why one database is quick to read and another quick to write.',
    problem: 'A metrics service writes 100,000 tiny rows a second. The database that served the product well now spends its time rewriting pages all over the disk, although each write is only a few dozen bytes.',
    idea: [
      'Databases read and write disks in **pages**, often 8 or 16 KB. A **B-tree** keeps keys sorted in a tree of pages only a few levels deep. A lookup reads one page per level, and an update changes the page where the row lives. PostgreSQL and MySQL indexes work like this.',
      'An **LSM tree** does not update in place. A write goes to a **log** and to a sorted table in memory, the **memtable**. When that is full it is written out as a sorted file, an **SSTable**. Background **compaction** merges files and drops old versions. RocksDB and Cassandra work like this.',
      'Each design pays somewhere. **Write amplification** is bytes written to disk for each byte you asked to write. **Read amplification** is how many places a lookup must check. **Space amplification** is the extra disk held. **Bloom filters** let an LSM skip files that cannot hold a key.',
    ],
    steps: [
      { t: 'Write', d: 'Log first, for safety; then the page (B-tree) or the memtable (LSM).' },
      { t: 'Flush', d: 'Changed pages, or a whole sorted file, reach the disk later.' },
      { t: 'Read', d: 'Walk down the tree, or check the memtable and then files, newest first.' },
      { t: 'Clean up', d: 'Split and vacuum pages, or compact files.' },
    ],
    tryIt: [
      'Add rows: the B-tree gains a level only rarely.',
      'Make rows small: the B-tree rewrites a whole page for very little data.',
      'Switch compaction from leveled to tiered: fewer rewrites, more files to check.',
      'Turn the Bloom filters off and see what a lookup costs.',
    ],
    terms: [
      { t: 'Page', d: 'The fixed-size block in which a database reads and writes the disk.' },
      { t: 'Compaction', d: 'Merging sorted files and discarding values that have been replaced.' },
      { t: 'Write amplification', d: 'Bytes written to disk divided by bytes of data changed.' },
    ],
    use: ['B-tree: ordinary applications with many reads and updates by key.', 'LSM: very high write rates, such as events, metrics and messages.', 'Explaining sudden slow periods and unexpected disk use.'],
    watch: [
      'Compaction that cannot keep up slows reads and then stalls writes.',
      'Random primary keys scatter B-tree inserts and split many pages.',
      'A delete in an LSM writes a marker (a tombstone); space returns only after compaction.',
    ],
    code: { title: 'A tiny LSM store', lang: 'python', src: `# memtable, sorted files, newest value wins, compaction
memtable, files = {}, []          # files: oldest first
LIMIT = 3

def put(key, value):
    memtable[key] = value         # a real store appends to a log first
    if len(memtable) >= LIMIT:
        files.append(dict(sorted(memtable.items())))
        memtable.clear()

def get(key):
    if key in memtable:
        return memtable[key]
    for f in reversed(files):     # newest file first
        if key in f:
            return f[key]

def compact():
    merged = {}
    for f in files:               # later files overwrite earlier ones
        merged.update(f)
    files[:] = [dict(sorted(merged.items()))]

for i in range(10):
    put(f"user{i % 4}", i)

print(len(files), get("user2"))   # 3 6
compact()
print(len(files), get("user2"))   # 1 6` },
    real: 'MySQL’s InnoDB stores each table as a B-tree ordered by its primary key, in 16 KB pages by default. RocksDB, which is built into many other systems, is an LSM tree with configurable compaction.',
    quiz: q(
      'Why does an LSM tree cope well with a flood of small writes?',
      ['It never writes to disk', 'It gathers writes in memory and then writes large sorted files in one pass', 'It keeps no log', 'It updates each row where it already is'], 1,
      'Many small changes become a few large sequential writes.',
      ['It writes a log at once and sorted files later.', '', 'The log is what makes keeping writes in memory safe.', 'Updating in place is what a B-tree does.'],
    ),
  },
  {
    id: 'cpu-os-caching', n: 143, cat: 'scale', icon: '🧮', title: 'Caching at the CPU & OS level',
    tagline: 'The caches under your code, and why the same loop can be ten times slower.',
    problem: 'Two loops add up the same numbers. One walks an array in order, the other jumps around it. Both are “O(n)”, yet one takes many times longer.',
    idea: [
      'Main memory is far slower than the processor, so the CPU keeps small fast copies: the **L1**, **L2** and **L3** caches. It loads memory in **cache lines**, often 64 bytes, so reading one number brings its neighbours with it.',
      'Code is fast when it touches memory **close together** and **in order**. Arrays beat linked structures, and a **working set** that fits in cache beats a bigger one. When two cores keep writing different values in the same line, they take it from each other: **false sharing**.',
      'The operating system does the same for disks. File data stays in spare memory, the **page cache**, so a second read is fast. A write usually returns once the data is in memory; only **fsync** waits for the disk. Databases and queues are designed around this.',
    ],
    steps: [
      { t: 'L1', d: 'The smallest and fastest cache, one per core.' },
      { t: 'L2 and L3', d: 'Bigger and slower. L3 is usually shared between cores.' },
      { t: 'Memory', d: 'A whole line is fetched and kept for next time.' },
      { t: 'Disk', d: 'Only when the page cache does not have the data.' },
    ],
    tryIt: [
      'Grow the data past each cache size and watch the cost step up.',
      'Switch between in-order and random access on large data.',
      'Turn on two threads writing neighbouring counters.',
      'Put the counters on separate lines and the cost disappears.',
    ],
    terms: [
      { t: 'Cache line', d: 'The smallest block moved between memory and cache, often 64 bytes.' },
      { t: 'Working set', d: 'The data a program is actively using over a short period.' },
      { t: 'Page cache', d: 'File data that the operating system keeps in otherwise free memory.' },
    ],
    use: ['Hot loops in parsers, encoders, games and data engines.', 'Sizing database memory: does the working set fit?', 'Explaining why a service is slow just after a restart: the caches are cold.'],
    watch: [
      'Measure with a profiler before reorganising code.',
      'A write that has not been fsynced can be lost in a power cut.',
      'Timing a second run may measure the page cache and not the disk.',
    ],
    code: { title: 'Same work, different order (run with node)', lang: 'js', src: `const n = 16_000_000;
const data = new Int32Array(n).fill(1);
const order = new Int32Array(n).map((_, i) => i);

function run(label) {
  let sum = 0;
  const start = performance.now();
  for (let i = 0; i < n; i++) sum += data[order[i]];
  console.log(label, sum, Math.round(performance.now() - start), 'ms');
}

run('in order');
for (let i = n - 1; i > 0; i--) {             // shuffle the visiting order
  const j = Math.floor(Math.random() * (i + 1));
  [order[i], order[j]] = [order[j], order[i]];
}
run('shuffled');                              // same sum, several times slower` },
    real: 'Apache Kafka’s design relies on the operating system’s page cache: it appends to files in order and lets the OS keep recent data in memory, instead of building a large cache of its own.',
    quiz: q(
      'Your program writes to a file and the call returns. The power fails a moment later. Is the data safe?',
      ['Yes: a write returns only after the disk has it', 'Not necessarily: it may still be only in memory until fsync', 'Yes: the L3 cache keeps it', 'Only if the file is small'], 1,
      'Normally the operating system accepts the data into memory and writes it to disk later.',
      ['By default a write returns as soon as the data is in the page cache.', '', 'CPU caches lose their content without power.', 'Size does not decide when data is flushed.'],
    ),
  },
  {
    id: 'api-plans', n: 144, cat: 'architecture', icon: '💳', title: 'API rate plans & monetisation',
    tagline: 'Selling an API: limits, metering and a bill the customer can check.',
    problem: 'Your free API becomes popular. One customer sends half of all traffic and pays nothing, a faulty script runs all night, and when you start charging, a retried request is billed twice.',
    idea: [
      'There are two different limits. A **rate limit** protects the service (“20 requests a second”). A **quota** is what was bought (“1 million a month”). A **plan** combines them with the features that are allowed and a price.',
      'Charging by use needs a **metering** pipeline: record each billable event with a **unique id**, store it safely, and add events up per customer and period. A repeat is recognised by its id, so a retry is not billed twice.',
      'Be **open** about it. Say how much is left in response headers, warn before the limit, and state what happens beyond it: refuse with **429**, or allow it and charge **overage**. Let customers see the same numbers you bill from.',
    ],
    steps: [
      { t: 'Identify', d: 'The API key tells you the customer and plan.' },
      { t: 'Check', d: 'Rate limit first, then quota.' },
      { t: 'Serve and record', d: 'Write a usage event with a unique id.' },
      { t: 'Bill', d: 'Add up the events, apply the price, show the invoice lines.' },
    ],
    tryIt: [
      'Raise monthly usage past the free quota and see requests refused.',
      'Switch to a paid plan and compare the bill and the refusals.',
      'Add retries and turn de-duplication off: the customer is over-billed.',
      'Find the usage at which the bigger plan becomes cheaper.',
    ],
    terms: [
      { t: 'Quota', d: 'The amount a customer may use in a period, such as a month.' },
      { t: 'Metering', d: 'Recording who used how much, reliably enough to charge for it.' },
      { t: 'Overage', d: 'Use beyond the included amount, charged per extra unit.' },
    ],
    use: ['Public and partner APIs.', 'Products priced by use: messages sent, tokens or compute time.', 'Internal platforms that need to share costs between teams.'],
    watch: [
      'Do not bill from ordinary logs, which may be sampled or lost.',
      'Unlimited overage can produce a shocking bill. Offer caps and alerts.',
      'Decide whether failed requests count, and write it down.',
    ],
    code: { title: 'Count each billable event once, then price the month', lang: 'python', src: `PLAN = {"base": 49.0, "included": 1_000_000, "per_extra_1000": 0.10}

seen = set()       # in production: a unique constraint on event_id
usage = {}         # customer -> units

def record(event_id, customer, units=1):
    if event_id in seen:
        return False                      # a retry: already counted
    seen.add(event_id)
    usage[customer] = usage.get(customer, 0) + units
    return True

def invoice(customer):
    extra = max(0, usage.get(customer, 0) - PLAN["included"])
    return round(PLAN["base"] + extra / 1000 * PLAN["per_extra_1000"], 2)

record("evt-1", "acme", 1_200_000)
record("evt-1", "acme", 1_200_000)        # the same event, sent again
print(invoice("acme"))                    # 69.0` },
    real: 'Stripe’s usage-based billing takes meter events that can carry a unique identifier, so a repeated event is rejected as a duplicate. GitHub’s REST API reports the remaining allowance in the `x-ratelimit-remaining` response header.',
    quiz: q(
      'A customer’s request times out and their code retries it. How do you avoid charging twice?',
      ['Never bill a request that was retried', 'Give each billable action a unique id and count each id once', 'Lower the rate limit', 'Bill from the load balancer’s access log'], 1,
      'Both attempts carry the same id, so the second one is recognised and not counted.',
      ['From outside you often cannot tell which requests are retries.', '', 'A lower limit does not recognise a repeat.', 'The log records the two attempts as two separate requests.'],
    ),
  },
  {
    id: 'safe-rollouts', n: 145, cat: 'reliability', icon: '🧯', title: 'Disaster-proof deploys',
    tagline: 'Making sure one bad change cannot take everything down at once.',
    problem: 'A tiny configuration change passes review and reaches every server in seconds. All of them crash. Undoing it is slow, because the tool that pushes changes runs on the servers that are down.',
    idea: [
      'Treat **every change** as a deploy: code, configuration, feature flags, data files and certificates. A “harmless” configuration push often skips the safety steps that code goes through.',
      'Release in **waves**: a few machines first (a **canary**), then a larger group, then the rest, one **cell** or region at a time. Wait between waves and compare error rates automatically. How much a change can hurt is its **blast radius**.',
      'Plan the **way back** before going out. Rollback should be automatic and must not depend on the thing that broke. Keep changes compatible with the previous version and keep a kill switch. Some failures, such as a crash at start-up, cannot be undone remotely.',
    ],
    steps: [
      { t: 'Check', d: 'Validate and test the exact files that will be shipped.' },
      { t: 'Canary', d: 'A small, separate group; wait long enough to see harm.' },
      { t: 'Widen in waves', d: 'Stop automatically when health signals get worse.' },
      { t: 'Roll back', d: 'Return to the last good version, then investigate.' },
    ],
    tryIt: [
      'Push everything at once with a bad change and count the broken machines.',
      'Release in waves: the damage stays small.',
      'Make the wait shorter than the time the fault takes to show: the canary misses it.',
      'Choose “crashes on start”: rollback can no longer reach the machines.',
    ],
    terms: [
      { t: 'Canary', d: 'The first small group that receives a change, watched before anyone else does.' },
      { t: 'Blast radius', d: 'How many users or machines a single failure can affect.' },
      { t: 'Bake time', d: 'How long a wave is watched before the next one starts.' },
    ],
    use: ['Every production change, including urgent ones.', 'Apps, agents and device software that you cannot easily reach again.', 'Shared platforms where one change affects every team.'],
    watch: [
      'Emergency pushes that skip the waves are a common start of large outages.',
      'A canary with too little traffic shows nothing.',
      'A database change that the old code cannot read blocks rollback.',
    ],
    code: { title: 'Widen only while the new version stays healthy', lang: 'js', src: `const WAVES = [0.01, 0.1, 0.5, 1];

async function rollout(release, { deploy, errorRate, sleep, rollback }) {
  for (const share of WAVES) {
    await deploy(release, share);
    await sleep(15 * 60_000);                    // bake: give problems time to show

    const now = await errorRate(release);
    const before = await errorRate('previous');
    if (now > before * 1.5 + 0.001) {
      await rollback();
      return \`stopped at \${share * 100}%\`;
    }
  }
  return 'released';
}` },
    real: 'On 19 July 2024 a faulty CrowdStrike content update crashed millions of Windows machines, many of which had to be repaired by hand. The company’s review then committed to releasing such updates in stages, starting with a canary group.',
    quiz: q(
      'Why should a change to a configuration file be rolled out in stages, like code?',
      ['Configuration files are larger than code', 'A bad value can break every server just as badly', 'Stages make configuration load faster', 'Configuration can never be rolled back'], 1,
      'A server does not care whether it was broken by a line of code or a line of settings.',
      ['Size is not the risk.', '', 'Stages are about safety, not speed.', 'It usually can be; stages limit the damage before you need to.'],
    ),
  },
  {
    id: 'blockchain-basics', n: 146, cat: 'architecture', icon: '⛓️', title: 'Blockchain basics',
    tagline: 'A shared ledger that many parties can check and no single one controls.',
    problem: 'Several companies that do not fully trust each other need one record of who owns what. Whoever runs the database could change it, and nobody wants to give that power to one of the others.',
    idea: [
      'A **blockchain** is a list of records grouped into **blocks**. Each block stores the **hash** of the one before, so changing an old record changes its block’s hash and breaks every link after it. Each transaction is **signed** with its owner’s private key.',
      'Many computers keep a copy and have to **agree** on the next block. **Proof of work** makes adding a block cost computing power, as in Bitcoin. **Proof of stake** makes validators lock up money that they lose if they cheat, as in Ethereum since 2022.',
      'The price is high: it is **slow**, costly, often public and hard to change. Recent blocks can still be replaced, so you wait for more blocks or for **finality**. If one trusted party can run a database with an audit log, that is usually the better answer.',
    ],
    steps: [
      { t: 'Sign', d: 'The owner signs a transaction and broadcasts it.' },
      { t: 'Collect', d: 'A block producer gathers valid transactions.' },
      { t: 'Agree', d: 'The network accepts the block by its consensus rule.' },
      { t: 'Confirm', d: 'Each later block makes it harder to undo.' },
    ],
    tryIt: [
      'Change an amount in an old block and watch the links break.',
      'Count how many blocks would have to be redone to hide it.',
      'Wait for more confirmations: the chance of a reversal falls fast.',
      'Give the attacker half the power and see confirmations stop helping.',
    ],
    terms: [
      { t: 'Hash link', d: 'The fingerprint of the previous block, stored inside the next one.' },
      { t: 'Consensus', d: 'The rule by which computers that do not trust each other agree on one history.' },
      { t: 'Finality', d: 'The point after which a recorded transaction will not be reversed.' },
    ],
    use: ['Transfers of digital assets between parties with no shared operator.', 'Public, checkable proof that something existed at a certain time.', 'Rarely inside one company: an ordinary database is better there.'],
    watch: [
      'A signed record is not necessarily a true one: wrong input is stored faithfully.',
      'Losing a private key usually means losing what it controls.',
      'Published data cannot easily be erased, which clashes with privacy law.',
    ],
    code: { title: 'A hash chain that notices tampering', lang: 'python', src: `import hashlib, json

def block_hash(block):
    body = {k: block[k] for k in ("prev", "txs")}
    return hashlib.sha256(json.dumps(body, sort_keys=True).encode()).hexdigest()

def add(chain, txs):
    prev = chain[-1]["hash"] if chain else "0" * 64
    block = {"prev": prev, "txs": txs}
    block["hash"] = block_hash(block)
    chain.append(block)

def first_bad_block(chain):
    prev = "0" * 64
    for i, b in enumerate(chain):
        if b["prev"] != prev or b["hash"] != block_hash(b):
            return i
        prev = b["hash"]

chain = []
for tx in ["alice->bob:5", "bob->cara:2", "cara->dev:1"]:
    add(chain, [tx])
print(first_bad_block(chain))        # None

chain[1]["txs"] = ["bob->cara:200"]
print(first_bad_block(chain))        # 1` },
    real: 'Bitcoin uses proof of work and aims for one block about every ten minutes. Ethereum switched to proof of stake in September 2022; it now has a slot every 12 seconds, and ethereum.org puts the cut in energy use at about 99.95%.',
    quiz: q(
      'Someone edits a transaction in an old block of their own copy. Why does the network reject it?',
      ['The file is read-only', 'The block’s hash changes, so the later blocks no longer link to it', 'Every member has to approve edits by hand', 'Old transactions are encrypted'], 1,
      'Each block names the hash of the one before, so a changed block no longer fits the chain.',
      ['Anyone can edit their own copy.', '', 'Agreement follows program rules, not people clicking approve.', 'On public chains they are readable; the hashes are what protect them.'],
    ),
  },
  {
    id: 'capacity-planning', n: 147, cat: 'scale', icon: '📐', title: 'Capacity planning',
    tagline: 'Having enough machines before you need them, without paying for twice as many.',
    problem: 'Traffic grows 10% a month. On the day of a big sale the database hits its limit. A bigger one takes two weeks to prepare and test, and you noticed two hours before.',
    idea: [
      'Start from **demand**: today’s **peak** (not the average), expected growth and known events such as a launch or a sale. Growth from normal use is **organic**; a new feature or a huge customer that makes the numbers jump is **inorganic**.',
      'Then find **what one unit can do** by load testing: requests per second per server, at a delay you accept. Look at each resource separately: processor, memory, connections, disk, network and limits set by others. The first to run out decides.',
      'Add **headroom** and **spares**: run at perhaps 60 to 70% at peak and survive the loss of machines or a zone (**N+1**, **N+2**). Order early enough for the **lead time**, and compare the forecast with what really happened.',
    ],
    steps: [
      { t: 'Measure', d: 'Peak load, and the capacity of one unit.' },
      { t: 'Forecast', d: 'Growth plus known events.' },
      { t: 'Size', d: 'Units for the peak at target use, plus spares.' },
      { t: 'Review', d: 'Act before the run-out date comes closer than the lead time.' },
    ],
    tryIt: [
      'Raise the growth rate and watch the run-out date come closer.',
      'Plan at 90% busy: fewer servers, and no room for error.',
      'Add a sale multiplier to see the peak that really matters.',
      'Make the lead time longer and see when you have to order.',
    ],
    terms: [
      { t: 'Headroom', d: 'Capacity deliberately left unused, to absorb bursts and failures.' },
      { t: 'Lead time', d: 'How long it takes from deciding to add capacity until it is working.' },
      { t: 'N+2', d: 'Two spare units beyond what the load needs.' },
    ],
    use: ['Before launches, sales and seasonal peaks.', 'Budgeting for the next quarter.', 'Anything with a hard limit: databases, queues and cloud provider quotas.'],
    watch: [
      'Autoscaling cannot help with what does not scale, such as a single database.',
      'A daily average can hide a peak several times higher.',
      'A straight trend line misses launches and sudden popularity.',
    ],
    code: { title: 'How many servers, and for how long are they enough?', lang: 'python', src: `import math

def servers_needed(peak_rps, per_server_rps, target=0.65, spares=2):
    return math.ceil(peak_rps / (per_server_rps * target)) + spares

def months_until_full(peak_rps, growth, servers, per_server_rps, target=0.65, spares=2):
    usable = (servers - spares) * per_server_rps * target
    if peak_rps >= usable:
        return 0
    return math.log(usable / peak_rps) / math.log(1 + growth)

print(servers_needed(4000, 500))                              # 15
print(round(months_until_full(4000, 0.10, 20, 500), 1))       # 4.0` },
    real: 'Google’s SRE guidance starts capacity planning from a demand forecast that covers organic and inorganic growth, checks real capacity with load tests, and provisions enough to survive a planned and an unplanned outage at once (“N+2”).',
    quiz: q(
      'Average load is 1,000 requests per second and the daily peak is 4,000. What do you size for?',
      ['1,000, the average', '4,000, plus headroom and spares', 'Exactly 4,000', '2,500, halfway'], 1,
      'The system has to work at the busiest moment, even with a machine missing.',
      ['It would fail every day at the peak.', '', 'That leaves no room for a failed machine or a busier day.', 'It is still far below the real peak.'],
    ),
  },
];
