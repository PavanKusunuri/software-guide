/* Topics found missing when the guide was compared with seven public system-design guides (see SYSTEM-DESIGN-COVERAGE.md).
   Simulators: demos/gaps1-3.jsx. Follow-ups and longer answers: followups6.js and deeper/e.js. */
export const GAPS = [
  {
    id: 'tail-latency', n: 119, cat: 'scale', icon: '🐢', title: 'Tail latency & hedged requests',
    tagline: 'Why the slowest 1% of calls ends up hurting almost everyone.',
    problem: 'Each of your services answers in 10 ms “99% of the time”. Yet your home page, which calls 60 of them, feels slow to almost half of your visitors. The averages look great and the users are unhappy.',
    idea: [
      'Computers have a **speed ladder**. Reading from memory takes about 100 nanoseconds. Reading from an SSD takes roughly a thousand times longer. A round trip across the world is another thousand times slower again. Good designs keep the hot path on the fast steps and avoid **network round trips**, especially between continents.',
      '**Latency** is how long one request takes. **Throughput** is how many you finish per second. They are different: a bigger highway carries more cars, but each car still drives at the same speed. Batching often improves throughput while making individual latency worse.',
      'Never describe latency with an average. Use **percentiles**: p50 is the typical user, **p99** is the slowest 1 in 100. When one page calls many services in parallel, it waits for the **slowest** one. With 100 parallel calls that are each slow 1% of the time, **63% of pages** are slow. Tricks that help: fewer calls, strict timeouts, and **hedged requests**, which send a second copy if the first has not answered quickly.',
    ],
    steps: [
      { t: 'Measure percentiles', d: 'Record histograms and look at p50, p95 and p99, never only the mean.' },
      { t: 'Count the round trips', d: 'Each cross-region hop costs tens to hundreds of milliseconds and no code can remove it.' },
      { t: 'Reduce the fan-out', d: 'Batch calls, cache results, or prepare the answer in advance.' },
      { t: 'Cut the tail', d: 'Timeouts, hedged requests and returning partial results.' },
    ],
    tryIt: [
      'Set the fan-out to 1, then 100, with 1% slow calls: 1% of pages become 63%.',
      'Turn on hedged requests and watch the slow pages almost vanish.',
      'On the ladder, compare memory with a cross-continent round trip in “human time”.',
    ],
    terms: [
      { t: 'p99', d: '99% of requests are faster than this value.' },
      { t: 'Fan-out', d: 'How many calls one request triggers.' },
      { t: 'Hedged request', d: 'A backup copy of a request, sent after a short wait. Use the first answer that arrives.' },
    ],
    use: [
      'Setting latency targets.',
      'Deciding what to cache and where to place servers.',
      'Explaining why a page with many calls is slow.',
    ],
    watch: [
      'Averages hide the tail completely.',
      'You cannot average percentiles from several servers; merge the histograms instead.',
      'Hedging adds load. Only hedge after about the p95 time, and only for operations that are safe to repeat.',
    ],
    code: { title: 'A hedged request', lang: 'js', src: `// Send a backup only if the first copy is slower than usual (its p95).
async function hedged(call, p95ms) {
  const first = call();
  const timer = new Promise((r) => setTimeout(r, p95ms, 'slow'));
  if ((await Promise.race([first.then(() => 'ok'), timer])) === 'ok') return first;
  return Promise.any([first, call()]);   // whichever answers first wins
}

// About 5% extra traffic buys a much shorter tail.
const user = await hedged(() => fetchUser(42), 20);` },
    real: 'Google’s paper “The Tail at Scale” (Dean and Barroso, 2013) describes this fan-out effect and hedged requests. The ladder in the simulator uses rounded, commonly quoted values: real hardware varies, the ratios are what matter.',
    quiz: {
      q: 'A page makes 100 parallel calls. Each call is slow 1% of the time. What share of pages is slow?',
      options: ['1%', 'About 10%', 'About 63%', '100%'], answer: 2,
      why: 'The page is fast only if all 100 calls are fast: 0.99¹⁰⁰ ≈ 37%. So about 63% of pages wait for at least one slow call.',
      notes: [
        'That is the chance for a single call. The page has to wait for a hundred of them.',
        'It feels right, but the chances do not simply add up to a small number: 100 calls × 1% is already one slow call per page on average.',
        '',
        'Some pages are lucky and get 100 fast calls. That happens in 37% of cases.',
      ],
    },
  },
  {
    id: 'availability-math', n: 120, cat: 'reliability', icon: '➗', title: 'Availability maths: series & parallel',
    tagline: 'How reliable is a chain of parts? Usually less than you hope.',
    problem: 'Your load balancer, app, cache and database are each “99.9% available”. Management promises customers 99.9%. But a request needs all four at the same time, and the promise is already broken on paper.',
    idea: [
      '**Availability** is the share of time a system works. People count it in **nines**: 99.9% (“three nines”) allows about **8.8 hours** of downtime per year; 99.99% allows about **53 minutes**; 99.999% only about **5 minutes**. Each extra nine is roughly ten times harder.',
      'Parts **in series** (all of them are needed) **multiply**: four parts at 99.9% give 0.999⁴ = **99.6%**, about 35 hours per year. Every dependency you add makes the whole weaker.',
      'Parts **in parallel** (any one is enough) multiply their **failures**: two copies at 99% each give 1 − 0.01 × 0.01 = **99.99%**. This is why redundancy is so powerful. **Active-active** means all copies serve traffic; **active-passive** means a standby waits and takes over. But the maths assumes copies fail **independently**. Two copies in the same rack, with the same bad deploy, fail together.',
    ],
    steps: [
      { t: 'List what each request needs', d: 'Every required part is in series.' },
      { t: 'Multiply the series', d: 'Find the weakest link. Improving the others hardly helps.' },
      { t: 'Add copies to weak links', d: 'In different zones, with automatic failover.' },
      { t: 'Remove hard dependencies', d: 'If a part can fail without breaking the page, it no longer counts in the chain.' },
    ],
    tryIt: [
      'All parts at 99.9% with one copy each: the total is only about 99.6%.',
      'Give the database two copies: see how much the total improves.',
      'Drop the cache to 99% and compare one copy with two.',
      'Raise “failures that hit all copies”: extra copies stop helping.',
    ],
    terms: [
      { t: 'Series', d: 'All parts are needed. Availabilities multiply.' },
      { t: 'Parallel', d: 'One working copy is enough. Failure chances multiply.' },
      { t: 'Fault tolerance', d: 'Users notice nothing when a part fails. Stronger, and more expensive, than high availability.' },
    ],
    use: [
      'Checking whether a promised uptime is even possible.',
      'Finding the one part that deserves a second copy.',
    ],
    watch: [
      'Correlated failures: a bad config push takes out every copy at once.',
      'Failover itself takes time and can fail. Test it.',
      'Planned maintenance counts as downtime for your users too.',
    ],
    code: { title: 'Series and parallel', lang: 'js', src: `const series   = (...a) => a.reduce((x, y) => x * y, 1);
const parallel = (a, copies) => 1 - (1 - a) ** copies;

const total = series(
  parallel(0.999, 2),   // load balancer pair
  parallel(0.999, 3),   // app servers
  parallel(0.999, 2),   // database + standby
);
const downtimeHours = (1 - total) * 365 * 24;` },
    real: 'Amazon S3 is designed for 99.999999999% durability but offers a much lower availability target. Not losing data and being reachable right now are two different promises.',
    quiz: {
      q: 'A request needs an app (99.9%) and a database (99.9%). What is the best possible availability?',
      options: ['99.9%, the value of the weaker part', 'About 99.8%', '99.99%, because there are two parts', 'About 99.95%, the average'], answer: 1,
      why: 'They are in series, so multiply: 0.999 × 0.999 ≈ 0.998. A chain is always weaker than its weakest link.',
      notes: [
        'The weaker part sets an upper limit, but the other one also fails now and then, at other moments.',
        '',
        'Two parts only help if either of them is enough. Here both are needed.',
        'Averages play no role: a request fails whenever one of the two is down.',
      ],
    },
  },
  {
    id: 'quorum', n: 121, cat: 'database', icon: '🗳️', title: 'Quorums: N, W and R',
    tagline: 'How many copies must answer before you believe them?',
    problem: 'You keep 3 copies of each item. If a write must reach all three, one dead machine stops all writing. If it only needs one, a read from another copy may miss it. How many is right?',
    idea: [
      'Call the number of copies **N**, the confirmations needed for a write **W**, and the copies asked by a read **R**. If **W + R > N**, the two groups must **overlap** in at least one machine, so a read always meets the newest write. The classic choice is N = 3, W = 2, R = 2: one machine may be down and everything still works.',
      'You can shift the balance. W = 1 gives very fast writes but may read old data. W = N with R = 1 gives fast reads, but a single dead machine blocks all writes.',
      'Copies that missed a write must catch up. **Read repair**: when a read finds an old copy, it fixes it. **Hinted handoff**: another machine keeps the write for a dead one and delivers it later. **Anti-entropy**: copies compare themselves in the background with Merkle trees (lesson 122). Some systems also accept a **sloppy quorum**, in which substitutes count. That is more available, but the overlap guarantee is gone.',
    ],
    steps: [
      { t: 'Write', d: 'Send it to all N copies and wait for the first W confirmations.' },
      { t: 'Read', d: 'Ask R copies. Each answer carries a version.' },
      { t: 'Take the newest', d: 'Return the highest version.' },
      { t: 'Repair', d: 'Send the new value to the copies that were behind.' },
    ],
    tryIt: [
      'N = 3, W = 2, R = 2: write, then read. You always get the newest version.',
      'Set W = 1 and R = 1, write and read a few times: sometimes the value is old.',
      'Break one machine: with W = 2 it still works; with W = 3 writing stops.',
      'Turn the machine back on, read with R = 3, and see read repair fix it.',
    ],
    terms: [
      { t: 'Quorum', d: 'The minimum number of copies that must agree.' },
      { t: 'Read repair', d: 'Fixing old copies while reading.' },
      { t: 'Hinted handoff', d: 'Holding a write for a machine that is down.' },
    ],
    use: [
      'Databases without a leader: Cassandra, Riak, Dynamo-style stores.',
      'Choosing consistency per query (`ONE`, `QUORUM`, `ALL`).',
      'Majority voting in Raft and ZooKeeper.',
    ],
    watch: [
      'Two clients writing at the same moment still conflict. You need versions or “last write wins”.',
      'W + R > N alone does not give perfect linearizability.',
      'Use an odd N: 4 copies tolerate no more failures than 3 with majorities.',
    ],
    code: { title: 'Consistency per query in Cassandra', lang: 'sql', src: `CREATE KEYSPACE shop WITH replication =
  {'class': 'NetworkTopologyStrategy', 'eu': 3, 'us': 3};

CONSISTENCY LOCAL_QUORUM;      -- 2 of 3, in the local region only
INSERT INTO shop.carts (user_id, items) VALUES (42, ['A1']);

CONSISTENCY LOCAL_QUORUM;      -- 2 + 2 > 3: a read in the same region sees it
SELECT items FROM shop.carts WHERE user_id = 42;

CONSISTENCY ONE;               -- faster, may be old: fine for "last seen"
SELECT last_seen FROM shop.users WHERE id = 42;` },
    real: 'Amazon’s Dynamo paper (2007) used N = 3, R = 2, W = 2 as a common configuration, and introduced many engineers to sloppy quorums and hinted handoff.',
    quiz: {
      q: 'With N = 5, which setting guarantees that a read sees the latest confirmed write?',
      options: ['W = 2, R = 2', 'W = 1, R = 4', 'W = 3, R = 3', 'W = 2, R = 3'], answer: 2,
      why: 'You need W + R > N. 3 + 3 = 6 > 5. The other options add up to 5 or less, so the groups may miss each other.',
      notes: [
        '2 + 2 = 4, which is not more than 5. The two groups can miss each other completely.',
        '1 + 4 = 5 is exactly N, not more. The one machine that has the write may be the one you did not ask.',
        '',
        '2 + 3 = 5 is exactly N. There is one unlucky combination in which no machine is in both groups.',
      ],
    },
  },
  {
    id: 'merkle-trees', n: 122, cat: 'database', icon: '🌳', title: 'Checksums & Merkle trees',
    tagline: 'Find the one difference in a terabyte by comparing a few hashes.',
    problem: 'Two replicas should hold the same billion rows. Do they? Sending everything over the network to compare takes days. And how would you notice that a disk silently flipped one bit last month?',
    idea: [
      'A **checksum** or hash is a short fingerprint of data. Store it with the data, recalculate it when reading, and compare. If they differ, the data is damaged: fetch a good copy. Disks and networks really do corrupt data at scale, quietly.',
      'A **Merkle tree** is a tree of fingerprints. Split the data into blocks and hash each one. Hash pairs of hashes, and so on, up to a single **root**. If two roots are equal, **all** the data is equal, with one comparison.',
      'If the roots differ, compare the two children and follow only the side that differs. For a million blocks, about **20 levels** lead you straight to the bad one. You then copy only that block. The same tree gives a compact **proof** that a block belongs to a set: you need only the hashes along the path.',
    ],
    steps: [
      { t: 'Hash the blocks', d: 'Each range of rows, or each piece of a file.' },
      { t: 'Hash upwards', d: 'Parent = hash(left + right), until one root remains.' },
      { t: 'Compare the roots', d: 'Equal? Finished.' },
      { t: 'Follow the difference', d: 'Go down only where the hashes differ, then copy that block.' },
    ],
    tryIt: [
      'Change one block in replica B: the hashes on its path to the root turn red.',
      'Press Compare: count the comparisons against the number of blocks.',
      'Damage several neighbours, then several distant blocks: which is cheaper to find?',
      'Press Repair: only the damaged blocks are copied.',
    ],
    terms: [
      { t: 'Checksum', d: 'A short fingerprint that reveals damage.' },
      { t: 'Root hash', d: 'One value that stands for all the data.' },
      { t: 'Anti-entropy', d: 'Comparing and repairing replicas in the background.' },
    ],
    use: [
      'Repairing replicas: Cassandra, Riak and other Dynamo-style stores.',
      'File sync and version control: Git, backup tools.',
      'Proving that a record belongs to a public log: certificate transparency, blockchains.',
    ],
    watch: [
      'CRC32 finds accidents, not attackers. Use SHA-256 or an HMAC against tampering.',
      'Both sides must split the data at the same points.',
      'Building the tree reads all the data. Do it gradually.',
    ],
    code: { title: 'Find different blocks', lang: 'js', src: `const h = (x) => createHash('sha256').update(x).digest('hex');

function build(blocks) {
  let level = blocks.map((b) => ({ hash: h(b) }));
  while (level.length > 1) {
    level = chunk(level, 2).map(([l, r = l]) => ({ hash: h(l.hash + r.hash), l, r }));
  }
  return level[0];
}

function diff(a, b, path = '') {
  if (a.hash === b.hash) return [];              // whole part is equal
  if (!a.l) return [path];                       // found a bad block
  const left = diff(a.l, b.l, path + '0');
  return a.r === a.l ? left                      // odd count: child was paired with itself
    : [...left, ...diff(a.r, b.r, path + '1')];
}` },
    real: 'Git is built on this idea: each commit points to a tree of hashes, so two versions of a huge project can be compared by looking only at the folders whose hash changed.',
    quiz: {
      q: 'Two replicas have equal root hashes. What do you know?',
      options: ['Nothing yet, the blocks must still be compared', 'Only that they have the same number of blocks', 'All of their data is, for practical purposes, identical', 'Only that their newest blocks are equal'], answer: 2,
      why: 'Any difference in any block would change its hash, its parent and finally the root. An accidental collision with a good hash is practically impossible.',
      notes: [
        'The root is calculated from every block below it, so this one comparison already covered them all.',
        'The number of blocks is only part of it. The content of every block goes into the root as well.',
        '',
        'Old and new blocks count equally: a change anywhere travels up to the root.',
      ],
    },
  },
  {
    id: 'cache-policies', n: 123, cat: 'scale', icon: '♻️', title: 'Cache write policies & eviction',
    tagline: 'When to update the cache, and what to throw away when it is full.',
    problem: 'Your cache works. Then two questions appear: a user changes data, so who updates the cache, and when? And memory is full, so which item goes? The wrong answers give you stale data, lost data, or a cache that never hits.',
    idea: [
      '**Cache-aside** (lesson 6) fills the cache when someone reads. On a write there are three more choices. **Write-through**: write to the cache and the database together. Reads are fresh, writes are slower. **Write-behind** (write-back): write to the cache, and save to the database a little later in batches. Very fast, but **a crash loses the unsaved writes**. **Write-around**: write only to the database and let the cache catch up on the next read. Good for data that is rarely read again.',
      '**Refresh-ahead** renews popular items shortly **before** they expire, so nobody has to wait for a miss.',
      '**Eviction** decides what to drop. **LRU** removes what has not been used for the longest time, and is a solid default. **LFU** removes what is used least often, which protects long-term favourites when a big one-time scan sweeps through. **FIFO** simply removes the oldest. A **TTL** is a different thing: it limits how **old** data may get, whether or not memory is full.',
    ],
    steps: [
      { t: 'Choose the staleness you accept', d: 'Seconds for a price, minutes for a profile picture.' },
      { t: 'Pick a write policy', d: 'Can you afford to lose the last second of writes?' },
      { t: 'Pick an eviction policy', d: 'Start with LRU. Consider LFU if scans pollute the cache.' },
      { t: 'Watch it', d: 'Hit rate, evictions per second and memory.' },
    ],
    tryIt: [
      'Write-behind: write twice, then press “Cache crashes” before the save: those writes are lost.',
      'Write-through: do the same and nothing is lost, but every write takes longer.',
      'Compare hit rates on “Favourites + a big scan”: LFU keeps the favourites, LRU loses them.',
      'Switch to “Trends change”: now LRU adapts faster than LFU.',
    ],
    terms: [
      { t: 'Write-behind', d: 'Save to the database later, in batches. Fast but risky.' },
      { t: 'LRU / LFU', d: 'Drop the least recently used, or the least frequently used.' },
      { t: 'TTL', d: 'Time to live: how long an entry may be used.' },
    ],
    use: [
      'Write-through: settings and profiles that are read right after a change.',
      'Write-behind: counters, analytics, “last seen”.',
      'Write-around: logs and archives.',
    ],
    watch: [
      'Write-behind is wrong for money.',
      'With cache-aside, delete the key after a write rather than updating it: two writers can otherwise leave an old value behind.',
      'Redis does not evict by default (`noeviction`): when full, it returns errors on writes.',
    ],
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
// # or allkeys-lru
// maxmemory-policy allkeys-lfu` },
    real: 'Your computer’s processor uses the same ideas: most CPU caches are write-back, and pick lines to evict with an approximation of LRU.',
    quiz: {
      q: 'You count video views and may lose one second of counts in a crash. Which policy gives the least load on the database?',
      options: ['Write-through', 'Write-behind with batches', 'Write-around', 'Cache-aside with a short TTL'], answer: 1,
      why: 'Thousands of small increments become one batched write per second. The small possible loss is acceptable for view counts, but not for payments.',
      notes: [
        'Every single view would still be written to the database at once, so its load stays the same.',
        '',
        'It skips the cache for writes, so the database gets every view directly.',
        'Cache-aside helps with reads. The writes still all go to the database.',
      ],
    },
  },
  {
    id: 'storage-types', n: 124, cat: 'database', icon: '🗃️', title: 'Block, file & object storage, RAID & erasure coding',
    tagline: 'Three ways to store bytes, and how to survive broken disks.',
    problem: 'Users upload photos. You save them on the app server’s disk. Then you add a second server, and half of the photos are “missing”. Later a disk dies, and those photos really are gone.',
    idea: [
      '**Block storage** is a raw disk attached to one machine (AWS EBS). Fast, and it can change small parts in place: right for databases. **File storage** is a shared folder over the network (NFS, EFS). Convenient when several machines need the same files. **Object storage** (S3) keeps whole files under a key, reached over HTTP. It is nearly unlimited, cheap and extremely durable, but you replace whole objects instead of editing them.',
      'The usual pattern: **files go to object storage, facts about them go to the database**, and a CDN delivers them. Let the browser upload directly to the object store with a short-lived **pre-signed URL**, so big files never pass through your servers.',
      'Disks fail all the time, so data is spread. **Three copies** are simple and fast to repair, but use 3× the space. **Erasure coding** cuts data into *k* pieces and adds *m* calculated parity pieces; **any k** of them can rebuild everything. With 10 + 4 you survive 4 lost disks using only 1.4× the space. **RAID** applies the same ideas inside one machine: RAID 1 mirrors, RAID 5 and 6 use parity.',
    ],
    steps: [
      { t: 'Ask for an upload URL', d: 'Your API checks permission and signs a URL that is valid for minutes.' },
      { t: 'Upload directly', d: 'The browser sends the file straight to the object store.' },
      { t: 'Save the details', d: 'Owner, key, size and type go into the database.' },
      { t: 'Deliver via the CDN', d: 'Cached close to the user.' },
    ],
    tryIt: [
      '3 copies: break two disks and the data survives; break the third and it is lost.',
      'Erasure coding 6 + 3: break any three disks and it can still be rebuilt.',
      'Compare the disk space used per 1 TB of data.',
      'RAID 5: it survives one broken disk, not two.',
    ],
    terms: [
      { t: 'Durability', d: 'The chance that your data still exists next year. Not the same as being reachable now.' },
      { t: 'Erasure coding', d: 'Parity pieces that can rebuild missing ones.' },
      { t: 'Pre-signed URL', d: 'A temporary link that allows one upload or download.' },
    ],
    use: [
      'Block: databases and virtual machine disks.',
      'File: shared folders for older applications.',
      'Object: images, video, backups, logs, data lakes.',
    ],
    watch: [
      'RAID and replication are not backups: a deleted file is deleted everywhere.',
      'Object stores charge per request too. Millions of tiny files get expensive.',
      'Never leave a bucket public by accident.',
    ],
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
    quiz: {
      q: 'With 10 data pieces and 4 parity pieces, how many disks can fail before data is lost?',
      options: ['1', '4', '10', '13, as long as one is left'], answer: 1,
      why: 'Any 10 of the 14 pieces are enough, so 4 may be missing. The cost is only 14/10 = 1.4× the space.',
      notes: [
        'One would be the limit with a single parity piece, as in RAID 5. Here there are four.',
        '',
        'Ten is the number of pieces you need, not the number you may lose.',
        'That would be true if every disk held a full copy. Here each disk holds only a tenth.',
      ],
    },
  },
  {
    id: 'stream-windows', n: 125, cat: 'architecture', icon: '🌊', title: 'Stream windows, late events & watermarks',
    tagline: 'Calculate while the data flows, even when it arrives late.',
    problem: '“How many orders per minute, right now?” Phones lose their connection and send events minutes later. If you count when events **arrive**, the tunnel on the train line shows up in your business numbers.',
    idea: [
      'A stream never ends, so you cannot wait for “all” the data. You cut it into **windows**. **Tumbling**: fixed blocks, 12:00 to 12:01, 12:01 to 12:02. **Sliding** (hopping): the last 5 minutes, recalculated each minute. **Session**: a user’s activity until a pause of, say, 30 minutes.',
      'Every event has two times: **event time**, when it happened, and **processing time**, when you saw it. Correct results use event time. But then: when is a window **finished**? A **watermark** is the system’s estimate that “I have probably seen everything up to 12:01”. When it passes the end of the window, the result is published.',
      'A longer wait gives more complete results that come later. A shorter one is fast but misses late events. You can also publish an early result and **correct** it, or send very late events to a separate place. The processor keeps **state** (the running counts) and saves **checkpoints** so it can continue after a crash.',
    ],
    steps: [
      { t: 'Read the event time', d: 'From the event, never from the server’s clock.' },
      { t: 'Put it into its window', d: 'Per key: per shop, per user.' },
      { t: 'Move the watermark', d: 'Newest event time minus the wait you allow.' },
      { t: 'Publish and clean up', d: 'Then decide what happens to later arrivals.' },
    ],
    tryIt: [
      'Count by arrival (processing) time with many late events: the bars are wrong.',
      'Switch to event time with a wait of 0: late events are dropped.',
      'Raise the wait until nothing is lost, and see the cost: results come later.',
      'Turn on corrections: fast first results, right in the end.',
    ],
    terms: [
      { t: 'Event time', d: 'When it really happened.' },
      { t: 'Watermark', d: '“I do not expect anything older than this.”' },
      { t: 'Checkpoint', d: 'A saved copy of the state, for restarting.' },
    ],
    use: [
      'Live dashboards, fraud detection, alerts.',
      'Counting ad clicks for billing.',
      'Updating recommendations while people browse.',
    ],
    watch: [
      'One silent source can stop the watermark, and with it all results.',
      'State grows with the number of keys. Set a time limit.',
      'If a report once per hour is enough, a simple batch job is far easier.',
    ],
    code: { title: 'Orders per minute with Flink SQL', lang: 'sql', src: `CREATE TABLE orders (
  shop_id  STRING,
  amount   DECIMAL(10, 2),
  ts       TIMESTAMP(3),
  WATERMARK FOR ts AS ts - INTERVAL '30' SECOND   -- wait 30 s for late events
) WITH ('connector' = 'kafka', 'topic' = 'orders', 'format' = 'json'
        /* ... */);

SELECT shop_id, window_start, count(*) AS orders, sum(amount) AS revenue
FROM TABLE(TUMBLE(TABLE orders, DESCRIPTOR(ts), INTERVAL '1' MINUTE))
GROUP BY shop_id, window_start, window_end;` },
    real: 'Google’s “Dataflow Model” paper (2015) shaped these ideas, which you now find in Apache Beam, Flink and Spark Structured Streaming.',
    quiz: {
      q: 'What does a longer watermark delay give you?',
      options: ['Results that are both earlier and more complete', 'More complete results, but later', 'Lower memory use', 'Exactly-once delivery'], answer: 1,
      why: 'You wait longer for stragglers, so fewer are missed, but each result is published later and more windows stay in memory.',
      notes: [
        'You cannot have both: waiting for stragglers is exactly what makes the result later.',
        '',
        'The opposite is true: windows stay open longer, so more counts are kept in memory.',
        'Exactly-once is about not counting an event twice after a crash. The watermark is about when a window is finished.',
      ],
    },
  },
  {
    id: 'mapreduce', n: 126, cat: 'architecture', icon: '🧺', title: 'MapReduce, Spark & data skew',
    tagline: 'A job too big for one machine: split it, sort it, combine it.',
    problem: 'You have 10 TB of logs and want to count visits per page. One machine reading 200 MB per second needs 14 hours, and starts from zero if it crashes at hour 13.',
    idea: [
      '**MapReduce** splits a job into three parts. **Map**: many machines each read a piece of the data and output `(key, value)` pairs, like `(/home, 1)`. **Shuffle**: pairs with the same key travel to the same machine. **Reduce**: that machine combines them: `(/home, 5321)`. You write two small functions; the framework does the rest, including restarting pieces that fail.',
      'Two rules make it fast. **Move the code to the data**, because the program is small and the data is huge. And shrink the **shuffle**, the expensive network part: add up locally first (a **combiner**).',
      '**Spark** follows the same idea but keeps data in **memory** between steps and plans the whole chain at once, so repeated work is much faster. The typical enemy is **skew**: one key with half of all the data makes one machine work for hours while the others wait. **Batch versus stream**: batch is simpler, cheaper and easy to repeat; streams are fresh. The **lambda** architecture ran both in parallel; the **kappa** architecture keeps only the stream and replays the log.',
    ],
    steps: [
      { t: 'Split', d: 'Cut the input into blocks of, for example, 128 MB.' },
      { t: 'Map', d: 'Each worker handles its block and adds up locally.' },
      { t: 'Shuffle', d: 'hash(key) decides which reducer gets it.' },
      { t: 'Reduce', d: 'Combine the values and write the output files.' },
    ],
    tryIt: [
      'Run the word count with 3 mappers and follow a word through the steps.',
      'Turn on the combiner and compare the pairs sent over the network.',
      'Kill a mapper: only its piece is repeated.',
      'Use the skewed text: one reducer gets most of the work.',
    ],
    terms: [
      { t: 'Shuffle', d: 'Moving pairs so that equal keys meet.' },
      { t: 'Combiner', d: 'A small local reduce before the network.' },
      { t: 'Skew', d: 'One key has far more data than the others.' },
    ],
    use: [
      'Nightly reports, training data, search indexes.',
      'Large corrections: “recalculate everything since January”.',
      'Any job where hours are acceptable.',
    ],
    watch: [
      'Outputs should be written to a new place and swapped in at the end, so a repeat is harmless.',
      'Thousands of tiny files are slow. Merge them.',
      'If the data fits on one machine, use one machine. DuckDB on a laptop beats many clusters.',
    ],
    code: { title: 'Word count, twice', lang: 'python', src: `# The idea, in plain Python
def map_fn(line):
    for word in line.split():
        yield word, 1

def reduce_fn(word, counts):
    return word, sum(counts)

# The same with Spark, on a cluster
(spark.read.json("s3://logs/2026/*/")
   .where("status = 200")
   .groupBy("page")                      # this causes the shuffle
   .count()                              # partial sums first, automatically
   .write.mode("overwrite")
   .parquet("s3://reports/page_views/"))` },
    real: 'Google published MapReduce in 2004, Hadoop brought it to everybody, and today most people write SQL or Spark while the same map, shuffle and reduce steps happen underneath.',
    quiz: {
      q: 'Your Spark job has 200 tasks. 199 finish in a minute, one runs for two hours. What is the likely cause?',
      options: ['Too little disk space on one machine', 'Skew: one key has most of the data', 'The network is slow', 'Too many machines in the cluster'], answer: 1,
      why: 'All records with the same key go to one task. Handle the giant key separately, or add a random suffix (salting) and combine in a second step.',
      notes: [
        'A full disk usually makes a task fail with an error. This one simply has far more to do.',
        '',
        'A slow network would delay all 200 tasks, not just one.',
        'Extra machines would sit idle, but they would not make a single task run for two hours.',
      ],
    },
  },
  {
    id: 'service-discovery', n: 127, cat: 'architecture', icon: '📇', title: 'Service discovery & registries',
    tagline: 'How services find each other when addresses change every hour.',
    problem: 'The orders service calls payments at `10.0.3.17`. Last night the payments container moved to another machine. The address now belongs to something else, and orders fail until someone edits a configuration file.',
    idea: [
      'Containers and auto scaling give machines **new addresses all the time**. So you need a living phone book: a **service registry**, listing which instances of each service are healthy right now.',
      'Entries get there by **self-registration** (the instance signs up and sends heartbeats) or by the **platform** doing it (Kubernetes knows what it started). Instances that go silent are removed after a time limit.',
      'Two ways to look up. **Client-side**: the caller fetches the list and picks an instance itself. No extra hop, but every language needs the logic. **Server-side**: the caller uses one stable name, and a load balancer or proxy does the choosing. In **Kubernetes** this is built in: the DNS name `payments` leads to a stable virtual address, which spreads the calls to healthy pods.',
    ],
    steps: [
      { t: 'Register', d: 'On start: “payments, 10.0.7.4:8080”.' },
      { t: 'Prove you are alive', d: 'Heartbeats, or health checks by the registry.' },
      { t: 'Look up', d: 'By name; keep the answer for a short time.' },
      { t: 'Sign off', d: 'On shutdown: first leave the list, then finish the open requests.' },
    ],
    tryIt: [
      'Fixed addresses: move an instance and watch the calls fail.',
      'Turn on the registry and move again: calls continue.',
      'Crash an instance: some calls fail until its entry expires. Shorten the time limit.',
      'Compare a Crash with a Move, where the instance signs off first.',
    ],
    terms: [
      { t: 'Registry', d: 'The live list of healthy instances.' },
      { t: 'TTL', d: 'How long an entry is valid without a new heartbeat.' },
      { t: 'Virtual IP', d: 'A stable address in front of changing instances.' },
    ],
    use: [
      'Any system where instances come and go.',
      'Several copies of internal services.',
    ],
    watch: [
      'The registry must be highly available. Clients should keep using their last list if it is down.',
      'DNS answers are cached, sometimes for longer than you asked (old Java versions: for ever).',
      'Removing an instance before it stops accepting traffic avoids errors on every deploy.',
    ],
    code: { title: 'In Kubernetes: a name instead of an address', lang: 'yaml', src: `apiVersion: v1
kind: Service
metadata: { name: payments }        # http://payments from any pod
spec:
  selector: { app: payments }       # every healthy pod with this label
  ports: [{ port: 80, targetPort: 8080 }]
---
# in the Deployment: when may a pod receive traffic?
readinessProbe:
  httpGet: { path: /ready, port: 8080 }
  periodSeconds: 5
lifecycle:
  preStop: { sleep: { seconds: 5 } }  # time to disappear from all lists` },
    real: 'Netflix built Eureka for this in the early AWS days. Today Kubernetes DNS, Consul and AWS Cloud Map are common answers.',
    quiz: {
      q: 'The registry is down for a minute. What should a well-built client do?',
      options: ['Stop all calls until it is back', 'Keep using the last known list', 'Try random addresses', 'Restart itself'], answer: 1,
      why: 'A slightly old list is nearly always right. Stopping would turn a small problem into a complete outage.',
      notes: [
        'That would turn a small problem in the registry into a complete outage of all services.',
        '',
        'Random addresses would mostly reach machines that have nothing to do with the service.',
        'After the restart it would have no list at all, which is worse than a slightly old one.',
      ],
    },
  },
  {
    id: 'strangler-fig', n: 128, cat: 'architecture', icon: '🌿', title: 'Modular monolith & the strangler fig',
    tagline: 'Change a big old system piece by piece while it keeps running.',
    problem: 'The ten-year-old system slows everyone down. The plan sounds simple: rewrite it for a year, then switch over on one weekend. A year later the old system has 200 new features that the new one lacks, nobody dares to switch, and two systems must be maintained.',
    idea: [
      'A **big-bang rewrite** delivers nothing until the very end, and then everything changes at once. The **strangler fig** method is named after a plant that grows around a tree until the tree is no longer needed. You put a **proxy** in front of the old system. At first it passes everything on. Then you build one piece anew, send only that route to the new code, watch it, and go on with the next. **Each step is small and can be undone.**',
      'Not every piece should become a separate service. A **modular monolith** is one program with strict inner borders: modules call each other only through public functions and **never read each other’s tables**. You get clear ownership without network calls. Splitting pays off when **many teams** wait for each other, or when one part needs very different scaling (lesson 81 compares the styles).',
      'The hard part is the **data**. Decide for each table which side owns it. During the move, let one side write and copy the changes to the other, for example with change data capture (lesson 101). If old and new code both write to the same tables, or all services must be released together, you have built a **distributed monolith**: the network costs of microservices without the independence.',
    ],
    steps: [
      { t: 'Put a proxy in front', d: 'It sends every route to the old system. Nothing changes for the users.' },
      { t: 'Choose a small first piece', d: 'Useful, but not critical, with a clear border: invoices as PDF, search, notifications.' },
      { t: 'Move data, then traffic', d: 'Copy the data, compare the answers of both sides, then switch 1%, 10%, 100%.' },
      { t: 'Delete the old code', d: 'Only then is the step finished. Otherwise you keep paying for both.' },
    ],
    tryIt: [
      'Move the routes to the new service one after another, then roll one back.',
      'Move all four: now nothing uses the old system and it can be deleted.',
      'Set one team, then twelve: when do separate services begin to win?',
      'Untick “Each service owns its data” and compare the bars.',
    ],
    terms: [
      { t: 'Strangler fig', d: 'Growing the new system around the old one until the old one can be removed.' },
      { t: 'Modular monolith', d: 'One program, released as a whole, with strict borders inside.' },
      { t: 'Distributed monolith', d: 'Separate services that can only be changed and released together.' },
    ],
    use: [
      'Replacing an old system that must keep running.',
      'Cutting a service out of a monolith when a team needs independence.',
      'Changing the framework or language of a large website route by route.',
    ],
    watch: [
      'Stopping halfway: two systems cost more than either one alone. Plan the removal from the start.',
      'Shared tables. As long as both sides write to them, nothing is really separated.',
      'Starting with the most difficult part. Learn the method on something small.',
    ],
    code: { title: 'nginx as the strangler: one route at a time', lang: 'nginx', src: `upstream old { server monolith:8080; }
upstream new { server invoices:8080; }

# 10% of the users get the new code, always the same people
split_clients "$cookie_uid" $invoices {
  10%  new;
  *    old;
}

server {
  location /invoices { proxy_pass http://$invoices; }  # being moved
  location /search   { proxy_pass http://new; }        # finished
  location /         { proxy_pass http://old; }        # everything else
}` },
    real: 'Shopify has written about keeping its very large main application as a modular monolith with enforced borders. In 2023 a team at Amazon Prime Video described how moving one monitoring tool from many small functions into a single process cut its running cost by 90%. Splitting is a tool, not a goal.',
    quiz: {
      q: 'Your three services must always be released together. What do you have?',
      options: ['A good microservice architecture', 'A distributed monolith', 'A modular monolith', 'A strangler fig that is finished'], answer: 1,
      why: 'You pay for the network and the operations, but you did not gain independence. Merge them, or fix the border between them.',
      notes: [
        'The main benefit of microservices is releasing on your own, and exactly that is missing here.',
        '',
        'That would be one program. Here there are three, with network calls in between.',
        'The move is only finished when the new parts can be released without the old ones.',
      ],
    },
  },
  {
    id: 'vector-search', n: 129, cat: 'architecture', icon: '🧭', title: 'Vector search & HNSW',
    tagline: 'Search by meaning instead of by matching letters.',
    problem: 'A customer searches for “jacket for bad weather”. You sell a “waterproof coat”. Not a single word matches, so your shop says: no results.',
    idea: [
      'An **embedding model** turns text, a picture or a product into a list of numbers, a **vector**, often with several hundred to a few thousand entries. It is trained so that **similar meanings are close together**. Then “find similar things” becomes geometry: find the nearest points, usually by the angle between vectors (**cosine similarity**).',
      'Comparing with every item is exact but slow for millions. **Approximate nearest neighbour (ANN)** indexes accept a small error for an enormous speed-up. **HNSW** is a graph with several layers, like a road network: motorways on top for long jumps, small streets at the bottom for the last metres. You always walk to the neighbour that is closer to the goal. **IVF** instead sorts points into groups and searches only the nearest groups.',
      'The quality measure is **recall**: how many of the true nearest neighbours were found? Searching more points means better recall and more time; you choose with a setting. Vectors use a lot of memory, so they are often **compressed** (quantisation). Pure vector search misses exact things such as product numbers and names, so good systems combine it with keyword search (**hybrid search**) and sort the best results again with a stronger model.',
    ],
    steps: [
      { t: 'Create embeddings', d: 'Once for each item, and again when it changes.' },
      { t: 'Build the index', d: 'HNSW is a good default.' },
      { t: 'Search', d: 'Embed the question with the **same** model, take the nearest 50.' },
      { t: 'Filter and re-rank', d: 'Rights, stock, keywords. Then the best 10.' },
    ],
    tryIt: [
      'Click on the map: compare the exact search with the graph search.',
      'With the smallest search width, press “Random search” several times: now and then a true neighbour (red) is missed.',
      'Raise the width: recall climbs, and so does the number of comparisons.',
      'Compare the comparisons with a full scan.',
    ],
    terms: [
      { t: 'Embedding', d: 'A list of numbers that represents meaning.' },
      { t: 'Recall@k', d: 'The share of the true k nearest that you found.' },
      { t: 'HNSW', d: 'Hierarchical navigable small world: a layered graph for fast search.' },
    ],
    use: [
      'Search by meaning, similar products, similar pictures.',
      'Finding documents for an AI assistant (RAG, lesson 60).',
      'Finding duplicates.',
    ],
    watch: [
      'A new embedding model means calculating **all** vectors again. Old and new cannot be mixed.',
      'Filtering after the search can leave you with no results. Use an index that filters while searching.',
      'Up to a few million vectors, `pgvector` in your normal database is usually enough.',
    ],
    code: { title: 'Vector search in PostgreSQL', lang: 'sql', src: `CREATE EXTENSION vector;
ALTER TABLE products ADD COLUMN embedding vector(1024);

CREATE INDEX ON products USING hnsw (embedding vector_cosine_ops)
  WITH (m = 16, ef_construction = 64);

-- $1 is the embedding of "jacket for bad weather"
SET hnsw.ef_search = 100;                 -- higher = better recall, slower
SELECT id, title, 1 - (embedding <=> $1) AS similarity
FROM products
WHERE in_stock
ORDER BY embedding <=> $1                 -- <=> is the cosine distance
LIMIT 10;` },
    real: 'HNSW comes from a paper by Malkov and Yashunin and is used in pgvector, Elasticsearch, Qdrant, Weaviate and others. FAISS, from Meta, is a popular library with many index types.',
    quiz: {
      q: 'What do you give up with an approximate index such as HNSW?',
      options: ['The guarantee of finding every true nearest neighbour', 'The ability to add new items', 'Searching by meaning', 'The ability to store the original text'], answer: 0,
      why: 'You may miss a few of the best matches. In return you compare hundreds of points instead of millions.',
      notes: [
        '',
        'New items can be added to the graph at any time. Deleting is the harder part.',
        'The meaning is in the vectors. The index only decides how quickly you find the close ones.',
        'The text stays in a normal column or store beside the vector.',
      ],
    },
  },
  {
    id: 'llm-serving', n: 130, cat: 'architecture', icon: '🤖', title: 'Serving LLMs: batching & the KV cache',
    tagline: 'Why GPUs sit idle, and how to answer thousands of people at once.',
    problem: 'You rent a powerful GPU and run a model on it. One user at a time: great. With fifty users everybody waits, although the GPU is mostly idle. The bill arrives anyway.',
    idea: [
      'A model writes one **token** (a piece of a word) at a time. There are two phases. **Prefill**: read the whole prompt, which is heavy calculation and determines the **time to first token**. **Decode**: create token after token. Each step must read all the model’s weights from memory, so here **memory speed** is the limit, and serving one user alone wastes most of the chip.',
      '**Batching** lets many users share each step. Simple batching waits until everybody in the group is finished. **Continuous batching** lets a finished request leave and a new one join **at every step**, which raises the throughput enormously. The **KV cache** remembers what was calculated for earlier tokens, so they need not be processed again. It grows with every token, and it, not the calculation, usually limits how many users fit.',
      'Around this you build an ordinary system: a **gateway** (login, limits measured in **tokens** rather than requests, choice of model, a fallback provider), a queue, **streaming** to the user by SSE, and a cache for repeated prompt beginnings. Scale on queue length and used cache memory, not on CPU. Loading a large model takes minutes, so keep spare capacity.',
    ],
    steps: [
      { t: 'Gateway', d: 'Check the user, the token budget, and the right model.' },
      { t: 'Queue and batch', d: 'The request joins the running batch at the next step.' },
      { t: 'Prefill, then decode', d: 'The first token appears, then the others flow.' },
      { t: 'Stream and count', d: 'Send tokens at once, free the memory, record the usage.' },
    ],
    tryIt: [
      'One at a time: watch how much of the GPU is unused.',
      'Simple batching: short answers wait for the longest one.',
      'Continuous batching: the free places are filled immediately.',
      'Raise the longest answer allowed: the memory for the KV cache runs out and places disappear.',
    ],
    terms: [
      { t: 'Token', d: 'About three quarters of an English word on average.' },
      { t: 'TTFT', d: 'Time to first token: the wait before anything appears.' },
      { t: 'KV cache', d: 'Saved intermediate results for each earlier token.' },
    ],
    use: [
      'Your own chat or assistant product at scale.',
      'Models that must run in your own data centre.',
    ],
    watch: [
      'Calculate first: for small volumes an API is far cheaper than an idle GPU.',
      'A user who closes the window still uses the GPU, unless you stop the generation.',
      'Limits per request are useless when one request can be a thousand times larger than another.',
    ],
    code: { title: 'A gateway with token budgets and streaming', lang: 'js', src: `app.post('/chat', auth, async (req, res) => {
  const { messages, maxTokens = 500 } = req.body;
  const cost = countTokens(messages) + maxTokens;         // reserve the worst case
  if (!(await budget.reserve(req.user.id, cost)))
    return res.status(429).json({ error: 'Token limit reached' });

  const stop = new AbortController();
  res.on('close', () => stop.abort());                    // user left: free the GPU
  res.set('Content-Type', 'text/event-stream');

  let used = 0;
  try {
    for await (const t of generate(messages, { maxTokens, signal: stop.signal })) {
      used += 1;
      res.write(\`data: \${JSON.stringify(t)}\\n\\n\`);       // show it immediately
    }
  } finally {
    await budget.settle(req.user.id, cost, countTokens(messages) + used);
    res.end();
  }
});` },
    real: 'Continuous batching was described in the Orca paper (2022), and vLLM’s PagedAttention (2023) manages the KV cache in small pages like an operating system manages memory. Both ideas are now standard.',
    quiz: {
      q: 'What does continuous batching improve?',
      options: ['The model gives better answers', 'A new request can start as soon as a place is free', 'The model needs less memory for its weights', 'Each user gets tokens faster than when alone'], answer: 1,
      why: 'Answers have very different lengths. Refilling free places at every step keeps the GPU busy and shortens the wait.',
      notes: [
        'The answers stay the same. Only the order in which the GPU works on them changes.',
        '',
        'Weights shrink through quantisation. Batching does not change them.',
        'A single user is served fastest alone. Batching improves the total for everybody.',
      ],
    },
  },
  {
    id: 'recommendations', n: 131, cat: 'architecture', icon: '🎁', title: 'Recommendation systems',
    tagline: 'From a hundred million items to the right ten, in 200 milliseconds.',
    problem: 'You have 100 million videos and a good model that predicts how much a person will like one of them. Scoring all of them takes minutes. The user is waiting now.',
    idea: [
      'The answer is a **funnel**. **Candidate generation** is quick and rough: several simple sources each deliver a few hundred items: “people like you watched”, “similar to your last video”, “popular in your country”. **Ranking** then uses a heavy model with many features, but only for these few hundred. **Re-ranking** applies the last rules: not five videos by the same person, nothing already seen, some fresh items.',
      'Classic methods still work well. **Collaborative filtering**: people who agreed in the past will agree again. **Content-based**: similar items. Many systems use a **two-tower** model that puts users and items into the same vector space, so candidates come from a vector search.',
      'The engineering is as hard as the model. A **feature store** gives training and live system the **same** values; otherwise results look great offline and poor in reality (**training-serving skew**). New users and items have no history (**cold start**): use popularity and descriptions. And there is a **feedback loop**: people can only click on what you show. So always show a small share of unexplored items, and judge changes with an **A/B test** rather than offline numbers.',
    ],
    steps: [
      { t: 'Collect events', d: 'Views, likes, skips, as a stream.' },
      { t: 'Generate candidates', d: 'About 1,000 from several sources.' },
      { t: 'Rank', d: 'A strong model gives each a score.' },
      { t: 'Re-rank and show', d: 'Variety, freshness, rules. Record what was shown.' },
    ],
    tryIt: [
      'Rank everything directly: count the seconds.',
      'Turn on candidate generation: nearly the same quality in milliseconds.',
      'Exploration at 0%: the user sees only one topic, for ever.',
      'Raise the exploration to 10%: the system discovers what this user really loves.',
    ],
    terms: [
      { t: 'Cold start', d: 'Nothing is known about a new user or item.' },
      { t: 'Feature store', d: 'One place for input values, for training and for live use.' },
      { t: 'Exploration', d: 'Showing something uncertain in order to learn.' },
    ],
    use: [
      'Videos, music, products, jobs, news.',
      'Sorting a feed or a page of search results.',
    ],
    watch: [
      'If you optimise only for clicks, you get clickbait. Include satisfaction and long-term use.',
      'Start with “popular in your category”. It is hard to beat and takes a day.',
      'Give people a way to say “not interested”, and respect it.',
    ],
    code: { title: 'The funnel', lang: 'python', src: `def recommend(user, n=10):
    # 1. Candidates: quick and generous (~20 ms, in parallel)
    pool = set()
    pool |= ann_index.search(user_tower(user), k=500)     # vector search
    pool |= similar_items(user.recent[-5:], k=200)
    pool |= popular(user.country, k=100)
    pool -= seen(user)

    # 2. Ranking: slow and exact, but only for ~800 (~50 ms)
    feats  = feature_store.get(user.id, pool)             # same values as in training
    scores = ranker.predict(feats)                        # P(watch), P(like), ...

    # 3. Re-ranking: variety and exploration
    best = diversify(sorted_by(pool, scores), max_per_author=2)
    out  = best[: n - 1] + [explore(user)]
    log_impressions(user, out, scores)                    # needed for training
    return out` },
    real: 'YouTube’s 2016 paper “Deep Neural Networks for YouTube Recommendations” describes this two-stage design of candidate generation and ranking. It is still the standard pattern.',
    quiz: {
      q: 'Why does a recommender split the work into candidates and ranking?',
      options: ['To store the results in two databases', 'The exact model is too slow for millions of items, but fine for a few hundred', 'Because users like to see two lists', 'So that no A/B test is needed'], answer: 1,
      why: 'A quick, rough step reduces millions to hundreds. Then you can afford a careful, expensive model for the rest.',
      notes: [
        'Where the results are stored has nothing to do with the two steps.',
        '',
        'The user sees a single list. The two steps happen behind it.',
        'You still need A/B tests, because offline numbers often do not match real behaviour.',
      ],
    },
  },
];
