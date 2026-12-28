/* Real-time questions, second batch: production, design. `real` = a publicly documented incident, checked against the company's own write-up. */
export const PRODUCTION2 = [
  {
    id: 'deleted-production-data', icon: '🗑️', short: 'Production data was deleted',
    q: 'Someone ran a command on the wrong server and deleted production data. You are on call. What now?',
    testing: 'Whether you stay calm and **stop the loss before you start repairing**. And whether you have ever really restored a backup, instead of only knowing that one exists.',
    say: "First I stop more damage: cancel the command, and stop writes to that database, because every new write makes the recovery harder. Then I find out exactly what is missing and since when. I do not restore over the live database. I restore the backup to a *separate* server, go forward to the moment just before the delete, check the data there, and then copy back only what was lost. While that runs, I tell the business what is gone, what we expect to recover and when the next update comes. Afterwards I do not ask who typed it. I ask why one command on one machine was enough to do this, and when we last tested a restore.",
    deep: [
      { t: 'Why you do not restore over production', d: 'If the backup turns out to be old or broken, you have now destroyed the remaining good data as well. With a separate server you can look, compare and choose. The original stays as it is until you are sure.' },
      { t: 'Backup and point-in-time recovery', d: 'A nightly backup alone can lose up to 24 hours. **Point-in-time recovery** keeps a full copy *and* the log of every change after it. You load the copy, replay the log, and stop at 14:04:59 if the delete happened at 14:05:00.' },
      { t: 'A replica is not a backup', d: 'A replica copies everything the main database does, including your `DELETE`, usually within a second. It protects you when a machine dies. It does not protect you from a mistake.' },
      { t: 'Two numbers the business must decide', d: '**RPO:** how much data may we lose? (“At most 5 minutes.”) **RTO:** how long may we be down? (“At most 1 hour.”) These decide how much you spend on backups. Without them, “we have backups” means nothing.' },
      { t: 'Make the mistake hard to repeat', d: 'No personal write access to production by default. Different prompt colours for production and staging. Scripts that show how many rows will be affected and ask for confirmation. And a restore test every month that runs automatically and **alerts when it did not run**.' },
    ],
    flow: ['Stop writes', 'Measure the loss', 'Restore to a NEW server', 'Replay to just before', 'Verify', 'Copy back what is missing', 'Fix the process'],
    real: 'GitLab, January 2017. During a late-night replication problem, an engineer wiped the data directory on the primary database instead of the secondary. About 300 GB was gone before the command was stopped. Then the backups failed them: the `pg_dump` job had been failing because of a version mismatch, and the warning emails were being rejected, so nobody knew. They recovered from a snapshot that happened to have been taken about six hours earlier, and lost the database changes made after it.',
    weak: '“I restore the last backup.” From when? Onto what? And has anybody ever tried that backup? Three questions, and the plan falls apart.',
    strong: 'Stop writes, **restore beside and not over**, know RPO and RTO, and say that an untested backup is only a hope.',
    follow: [
      { q: 'How would you protect against this in the application itself?', a: 'For important records I use a soft delete: a `deleted_at` column, with a job that removes the rows for good after 30 days. Undo then takes seconds. The price is that every query must ignore deleted rows, and personal data must still be truly erased when the law requires it.' },
      { q: 'You deleted rows with the wrong WHERE, but have not committed. Now what?', a: '`ROLLBACK`, and nothing happened. That is why I run manual changes inside a transaction: `BEGIN`, run it, look at the row count, and only then `COMMIT`. I also run the same condition as a `SELECT` first.' },
    ],
  },
  {
    id: 'config-change-outage', icon: '🧨', short: 'Small config change, total outage',
    q: 'A one-line configuration change passed review and all tests, and still took down every server within seconds. How is that possible, and how do you prevent it?',
    testing: 'Whether you treat **configuration like code**. Most teams release code carefully and then push config, feature flags and rules to everybody at once.',
    say: "It is possible because tests check whether the change is *correct*, not whether it is *safe at full scale*. The line may be valid and still use all the CPU, or meet real data that the tests did not have. The outage was total because the change went everywhere at the same time. So the main protection is a staged rollout: one server first, then 1 percent, then 10, with an automatic check of errors, CPU and latency between the steps, and an automatic stop. The second protection is a kill switch that works even when our own systems are down. And the service itself should survive bad config: if the new file is invalid, keep running with the last good one.",
    deep: [
      { t: 'Blast radius', d: 'Every change will be wrong sometimes. The question is **how many people notice**. If one server out of 200 gets it first, half a percent of requests are affected and the rollout stops. The same mistake sent everywhere is front-page news.' },
      { t: 'Why config is more dangerous than code', d: 'Code is built, tested, and released slowly. Config is often live within seconds, on purpose, so that you can react fast. Speed is good for turning something *off*. It is dangerous for turning something new *on*.' },
      { t: 'Keep the last good version', d: 'When the service loads new config, it checks it first: is the format right, are the values in a sensible range? If not, it logs an alarm and continues with the old one. It must not crash on start-up because of a bad file, or it cannot even be restarted.' },
      { t: 'The way out must not depend on what is broken', d: 'If your login system is down, can you still log in to the tool that rolls back? Practise the emergency path twice a year. A path nobody has used for two years does not work at the moment you need it.' },
      { t: 'A regex can take down a server', d: 'Some patterns can match the same text in a huge number of ways. If the text does *not* match in the end, the engine tries them all. This is **catastrophic backtracking**. In Node it is worse, because one thread serves everybody.' },
    ],
    code: { title: 'One innocent-looking regex, and how to defend against it', lang: 'js', src: `// "One or more digits, repeated": the inner + and the outer * overlap,
// so there are exponentially many ways to split the same digits.
const bad = /^(\\d+)*$/;
bad.test('1'.repeat(27) + 'x');   // blocks the thread; each extra digit doubles the time

const good = /^\\d*$/;             // same meaning, only one way to match: instant

// Config: check first, keep the last good version, never crash
let active = DEFAULTS;
function applyConfig(raw) {
  const next = ConfigSchema.safeParse(raw);        // zod
  if (!next.success) {
    log.error({ issues: next.error.issues }, 'bad config ignored, keeping the last good one');
    return;
  }
  active = next.data;
}` },
    real: 'Cloudflare, 2 July 2019. A firewall rule with a badly written regular expression used all the CPU on their web servers worldwide, for 27 minutes. The rule had been approved and had passed the tests, but the tests did not measure CPU, and this kind of rule was allowed to go out globally without stages. Engineers also struggled to reach their own internal tools, because those ran behind the network that was down.',
    weak: '“We need more tests and a second reviewer.” In a case like this both were there. The missing part was a slow rollout.',
    strong: 'You talk about **blast radius**, staged rollout with an automatic stop, last good config, and a kill switch that has been practised.',
    follow: [
      { q: 'A security fix must go out immediately. Do you still stage it?', a: 'Yes, only faster: minutes instead of hours, for example 1 percent for two minutes and then everyone. Skipping all stages is a separate emergency path that somebody must choose deliberately, not the default.' },
      { q: 'How do you roll back a feature flag safely?', a: 'Turning it off must be tested just like turning it on. The risk is data that was written in the new format while the flag was on. The old code has to be able to read it, or the rollback causes the second outage.' },
    ],
  },
  {
    id: 'retry-storm', icon: '🌪️', short: 'Service cannot recover: retry storm',
    q: 'A backend service was down for two minutes. It is healthy again, but every time it comes up it falls over immediately. Why?',
    testing: 'Whether you understand that **retries can turn a small problem into a big one**. Almost every team adds retries. Few think about what they do under overload.',
    say: "It is probably being killed by its own clients. While it was down, every client kept retrying, and now all the waiting requests arrive at once, on top of the normal traffic. It starts, gets several times its usual load, and falls over again. To recover, I reduce the traffic: limit it at the load balancer and let it back in step by step, 10 percent, 25 percent, and so on. To prevent it, I retry only a few times, wait longer after each attempt, and add a random delay so the clients do not all come back in the same second. And I retry in one layer only, because retries at several layers multiply.",
    deep: [
      { t: 'How retries multiply', d: 'Five services call each other in a chain, and each tries three times. One click can become 3 × 3 × 3 × 3 × 3 = **243** calls to the database at the bottom. The system attacks itself exactly when it is weakest.' },
      { t: 'Exponential backoff', d: 'Wait 200 ms, then 400, then 800, with an upper limit. Each failed attempt gives the service more room to breathe.' },
      { t: 'Jitter: the part people forget', d: 'If 10,000 clients failed at the same moment, they all wait exactly 200 ms and return at the same moment. A **random** delay spreads them over time. It costs one line of code.' },
      { t: 'Know what to retry', d: 'Retry on timeouts, 503, and 429 (respect `Retry-After`). Do not retry a 400 or 403, since the answer will be the same. Retry a *write* only if it is idempotent, or you may charge a customer twice.' },
      { t: 'Protect the server as well', d: '**Load shedding:** when the queue is full, answer 503 immediately. It sounds unfriendly, but answering 70 percent of the users well is better than answering everybody after their browser has already given up.' },
      { t: 'A retry budget', d: 'Allow retries only up to, say, 10 percent of normal requests. For single errors nothing changes. In a real outage, retries stop almost completely, and that is what you want.' },
    ],
    code: { title: 'Retry done properly', lang: 'js', src: `const RETRYABLE = new Set([429, 502, 503, 504]);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Use only for calls that are safe to repeat
async function callWithRetry(url, { attempts = 3, timeoutMs = 2000 } = {}) {
  for (let i = 1; ; i++) {
    let res, error;
    try {
      res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
      if (!RETRYABLE.has(res.status)) return res;     // success, or a 4xx we must not repeat
    } catch (e) { error = e; }                         // timeout or network error

    if (i === attempts) {
      if (error) throw error;
      return res;
    }
    // "Full jitter": anywhere between 0 and the growing limit
    const limit = Math.min(5000, 200 * 2 ** (i - 1));
    const asked = Number(res?.headers.get('retry-after')) * 1000 || 0;
    await sleep(asked + Math.random() * limit);
  }
}` },
    weak: '“I add more servers.” The new servers get flooded as soon as they start, and they open even more connections to the same database.',
    strong: 'You recognise that the **clients** are the load, let traffic back gradually, and mention jitter and retrying in one layer only.',
    follow: [
      { q: 'What does a circuit breaker add to this?', a: 'After many failures it stops calling for a while and fails immediately. Then it sends one test request, and if that works, traffic flows again. It protects both sides: the sick service gets a rest, and the caller does not hold threads while waiting for timeouts.' },
      { q: 'Which timeout do you choose?', a: 'I start from measurements. If 99.9 percent of the calls finish in 300 ms, something slightly above that is sensible. The inner timeout must be shorter than the outer one, or the caller gives up while the work continues for nobody.' },
    ],
  },
  {
    id: 'cache-stampede', icon: '🐘', short: 'Cache expired, database died',
    q: 'Your home page is cached for 10 minutes. Every 10 minutes, the database jumps to 100% CPU for a few seconds. What is happening?',
    testing: 'Whether you know the **cache stampede**. Adding a cache is easy. Knowing what happens in the second when it is empty is the senior part.',
    say: "The cache entry expires, and in that moment every request finds it empty. They all run the same expensive query together. Say the query takes half a second and we get 2,000 requests per second: that is about 1,000 identical queries before the first one has finished. The fix is that only one request rebuilds the value, and the others wait briefly or get the old value. I would serve the slightly old data and refresh in the background. I also add a bit of randomness to expiry times, so thousands of keys do not expire in the same second.",
    deep: [
      { t: 'Fix 1: serve stale, refresh behind', d: 'Store two times: “fresh until” and “usable until”. After the first one, users still get the old value immediately, and *one* request refreshes it. Nobody waits. For a home page that is a minute old, no user will ever notice.' },
      { t: 'Fix 2: one worker rebuilds', d: 'The first request takes a short lock in Redis (`SET key value NX PX 5000`). It rebuilds the value, and the others use the old one or wait a moment. The lock **must have an expiry**, or a crashed worker blocks everybody.' },
      { t: 'Fix 3: do not expire together', d: 'If you fill the cache at start-up with 10,000 products for exactly 600 seconds, they all disappear in the same second. Use 600 plus a random 0 to 60.' },
      { t: 'Fix 4: do not wait for a user', d: 'For the few very hot keys, a small job refreshes them every five minutes. Then they never expire while someone is looking.' },
      { t: 'Related: asking for things that do not exist', d: 'A bot requests product IDs that are not in the database. Nothing is found, so nothing is cached, and every request reaches the database. Cache the “not found” as well, for a short time.' },
    ],
    code: { title: 'Serve stale, and let one request refresh', lang: 'js', src: `async function cached(key, freshSec, staleSec, load) {
  const hit = JSON.parse(await redis.get(key) ?? 'null');
  if (hit && Date.now() < hit.freshUntil) return hit.value;       // the normal case

  // Only one request in the whole cluster gets the lock. It expires by itself.
  const gotLock = await redis.set('lock:' + key, '1', 'PX', 5000, 'NX');

  if (hit) {
    if (gotLock) refresh().catch(log.error);   // in the background
    return hit.value;                          // everybody gets an answer right away
  }
  if (!gotLock) {                              // nothing cached at all: wait, look again
    await sleep(100 + Math.random() * 100);
    const second = JSON.parse(await redis.get(key) ?? 'null');
    if (second) return second.value;           // otherwise fall through and load it ourselves
  }
  return refresh();

  async function refresh() {
    const value = await load();
    const ttl = freshSec + staleSec + Math.floor(Math.random() * 60);   // jitter
    await redis.set(key, JSON.stringify({ value, freshUntil: Date.now() + freshSec * 1000 }), 'EX', ttl);
    return value;
  }
}` },
    weak: '“I will increase the cache time to one hour.” Now it happens once an hour, and your data is older. The peak is as high as before.',
    strong: 'You explain the empty moment **with numbers**, serve the old value, let one request rebuild, and spread the expiry times.',
    follow: [
      { q: 'Redis restarts and the entire cache is empty. What then?', a: 'This is the same problem for all keys at once. I limit how many requests may go to the database at the same time, fill the most important keys first, and let traffic in gradually. If the site cannot survive a cold cache at all, the cache is no longer an optimisation. It is a critical system, and needs a replica.' },
      { q: 'When data changes, do you update the cache or delete it?', a: 'Normally I delete it after the database commit, and the next read fills it. If two updates write to the cache in the wrong order, the old value can win and stay. Deleting has a smaller risk, and the expiry time cleans up whatever is left.' },
    ],
  },
];

export const DESIGN2 = [
  {
    id: 'large-file-upload', icon: '📤', short: 'Uploading 5 GB files',
    q: 'Users need to upload videos of up to 5 GB, often over bad mobile connections. How do you design it?',
    testing: 'Whether you send 5 GB **through your API server**. And whether you think about what happens at 95 percent when the train enters a tunnel.',
    say: "The file should not pass through my API at all. The browser asks my API for permission. The API checks the user, the size and the type, and gives back short-lived signed URLs. The browser then uploads directly to storage such as S3. For large files I use multipart upload: the file is cut into parts of, say, 10 MB, and a few are sent in parallel. If one part fails, only that part is sent again. When the last part is there, the API completes the upload, and an event starts the virus scan and the video processing. Until that has finished, the video has the status “processing” and nobody else can see it.",
    deep: [
      { t: 'What is wrong with going through the API', d: 'One hundred users with 5 GB each means 500 GB going into your server and out again. You pay for bandwidth and memory, connections stay open for an hour, and each deployment interrupts running uploads. Storage services are built for this. Your API is not.' },
      { t: 'What a signed URL is', d: 'A link that says: “whoever has this may put *this one* object here until 14:30”. It is signed with your key, so it cannot be changed. The bucket stays private. But anyone who has the link can use it, so keep the lifetime short.' },
      { t: 'Multipart in numbers', d: 'In S3, each part must be at least 5 MiB (the last one can be smaller), with at most 10,000 parts. A 5 GB file with 10 MB parts is 500 parts. If the connection breaks at part 480, you continue with 480 and not with 1.' },
      { t: 'Resume after a refresh', d: 'Save the upload ID in your database. When the user returns, ask storage which parts it already has, and send only the missing ones. That feature decides whether people with a bad connection can use your product.' },
      { t: 'Do not trust the file', d: 'The name and type come from the user and can be false. Choose your own file name, check the real content after the upload, scan it, and serve it from a separate domain so an uploaded HTML file cannot run as part of your site.' },
      { t: 'Clean up', d: 'Unfinished parts are invisible in the normal file list, and **you still pay for them**. Set a lifecycle rule that deletes incomplete uploads after a few days.' },
    ],
    flow: ['Ask API for permission', 'API checks user, size, type', 'Signed URLs', 'Browser sends parts to storage', 'Complete', 'Event: scan + process', 'Ready'],
    weak: '“I use multer and save the file on the server’s disk.” With two servers, half of the requests will not find the file, and a new deployment deletes it.',
    strong: '**Direct to storage**, parts, resume, checks after the upload, and cleaning up incomplete uploads.',
    follow: [
      { q: 'How do you enforce the 5 GB limit if the file never passes your server?', a: 'I check the announced size before I sign, but a client can lie. A signed POST policy can set an allowed size range that storage enforces itself. With multipart uploads I check the real size when completing the upload and delete the file if it is too large. I also keep a quota per user.' },
      { q: 'How does the user see the progress of the processing?', a: 'The upload progress comes from the browser. For the processing, the worker writes its status to the database, and the page asks every few seconds or gets it through Server-Sent Events. It should also work if the user closes the page, so I send a notification at the end.' },
    ],
  },
  {
    id: 'when-to-shard', icon: '🪓', short: 'When do you shard a database?',
    q: 'Your PostgreSQL database keeps growing and is getting slow. When do you decide to shard, and how would you do it?',
    testing: 'Whether you know everything that comes **before** sharding, and whether you can choose a shard key. The key is the decision you will live with for years.',
    say: "Sharding is my last step, because it makes everything afterwards harder. Before that I fix the slow queries, move old data out, add read replicas, use a bigger machine, and partition the largest tables. I shard when *writes* or maintenance no longer fit on the biggest reasonable machine, since replicas help only with reads. But I plan for it early, because doing it on a database that is already struggling is much worse. The most important decision is the shard key. In a product for companies I choose the customer or workspace ID, because nearly every query is about one customer, so it stays on one shard. Then I create many small logical shards on a few machines, so I can move them later without splitting data again.",
    deep: [
      { t: 'Partitioning and sharding', d: '**Partitioning** cuts one table into pieces *inside the same database*, for example one per month. Joins and transactions still work. **Sharding** spreads the data over *several databases*. Each one is smaller, but joins and transactions across them become your job.' },
      { t: 'How to choose the key', d: 'Three tests. Does almost every query contain it? Is the data spread evenly? Does it never change? `country` fails the second one. `created_at` puts every new row on the same shard. `customer_id` normally passes all three.' },
      { t: 'The giant customer', d: 'One customer may be larger than a thousand others together. Plan for a way to give them their own shard. A lookup table (customer → shard) makes this possible. A pure formula such as `hash % 4` does not.' },
      { t: 'Many logical shards, few machines', d: 'With `hash % 4`, a fifth machine means moving most of the data. If you create 480 logical shards from the start and put them on 32 machines, growing means only moving complete shards to new machines. The data is never split again.' },
      { t: 'Moving without a long outage', d: 'The same idea as for every large migration: write to both, copy the old data, compare, switch reads, then stop the old one. While comparing, read from both and log each difference, but still answer from the old one.' },
    ],
    table: { head: ['Problem', 'Try this first'], rows: [
      ['A few slow queries', 'Indexes, better queries, less data per query'],
      ['Too many reads', 'Cache, read replicas'],
      ['Too many connections', 'A connection pooler such as PgBouncer'],
      ['Huge table with old data', 'Partition by time, archive old partitions'],
      ['One feature writes most of the data', 'Move that feature to its own database'],
      ['Too many writes for the biggest machine', 'Now shard'],
    ] },
    real: 'Notion split its PostgreSQL database into 480 logical shards on 32 physical databases, using the workspace ID as the key. The trigger was not slow queries. The clean-up process of PostgreSQL (VACUUM) could no longer keep up. They chose 480 because it can be divided by many numbers, so they can add machines in small steps. Looking back, they wrote that they should have done it earlier, before the database was under such heavy strain.',
    weak: '“When the table has more than 10 million rows.” PostgreSQL handles far more than that on one machine with good indexes. A row count alone is not a reason.',
    strong: 'You list the cheaper steps, choose the key **from the queries**, and separate logical shards from physical machines.',
    follow: [
      { q: 'How do you do a report over all customers after sharding?', a: 'Not on the shards. I send all changes to a separate analytics database, such as a warehouse, and run reports there. It is a few minutes behind, which is fine for reports, and heavy reports no longer slow down customers.' },
      { q: 'What about unique IDs?', a: 'An auto-increment number per shard gives duplicates. I use UUIDs, preferably version 7, because they are sorted by time and are kinder to the index than random ones.' },
    ],
  },
  {
    id: 'kafka-consumer-lag', icon: '📈', short: 'Kafka consumer lag keeps growing',
    q: 'Orders are processed through Kafka. The consumer is now two hours behind and falling further back. You add more consumers, and nothing changes. Why?',
    testing: 'Whether you know that the number of **partitions** limits how much can run in parallel. It is the first thing everybody runs into with Kafka in production.',
    say: "In a consumer group, each partition is read by exactly one consumer. With 6 partitions, only 6 consumers have work, and the seventh is idle. So adding more did not help. Before I add partitions, I check why processing is slow, because usually each message does something slow, like a database write or an API call one at a time. Batching the writes often makes it many times faster. I also check whether the group keeps rebalancing, or whether one bad message is stuck and being repeated. If I really need more partitions, I remember that this changes which partition a key goes to, so the order for one customer can break during the change.",
    deep: [
      { t: 'What lag means', d: 'Lag is the number of messages that are written but not yet processed. A constant lag is fine. **Growing** lag means that messages arrive faster than you finish them. If you receive 1,000 per second and process 800, you lose 720,000 messages of ground every hour.' },
      { t: 'Ordering is per partition', d: 'Kafka keeps the order only inside one partition. Use the order ID as the key, so “created”, “paid” and “shipped” of one order land in the same partition and stay in order. Different orders can run in parallel, and that is fine.' },
      { t: 'The rebalance trap', d: 'If a consumer takes too long between two polls (`max.poll.interval.ms`, 5 minutes by default), Kafka thinks it is dead and gives its partitions to another. That one starts the same slow batch again, and also takes too long. You see lots of activity and no progress. Fetch fewer messages per poll, or make the processing quicker.' },
      { t: 'The poison message', d: 'One message with broken data fails, is tried again, fails again, and everything behind it in that partition waits. After a few attempts, put it in a **dead-letter topic**, raise an alert, and go on.' },
      { t: 'Catching up', d: 'Know your numbers. With 7 million messages behind, 1,000 per second coming in and 3,000 per second processed, you gain 2,000 per second and need about one hour. Tell the business that. Also check that the database can handle 3,000.' },
    ],
    table: { head: ['What you see', 'Cause', 'Fix'], rows: [
      ['Lag grows on all partitions', 'Processing is too slow overall', 'Batch the writes, then more consumers up to the partition count'],
      ['Lag on one partition only', 'A hot key, or a stuck message', 'Better key, or dead-letter topic'],
      ['Lag jumps, many rebalances', 'Processing longer than the poll limit', 'Smaller batches, less work per message'],
      ['Some consumers are idle', 'More consumers than partitions', 'More partitions, carefully'],
    ] },
    weak: '“I scale the consumers to 50 pods.” With 6 partitions you now pay for 44 pods that do nothing.',
    strong: 'You know the partition limit, look for the **slow step** first, and calculate how long catching up takes.',
    follow: [
      { q: 'Can I process messages in parallel inside one consumer?', a: 'Yes, but carefully. Group them by key and run different keys in parallel, so the order per key remains. And commit only up to the point where *everything* is finished, or a crash will skip messages that were still in progress.' },
      { q: 'When would you choose SQS or RabbitMQ over Kafka?', a: 'If I just need to hand out jobs to workers. There, any number of workers can take from the queue, and each message is retried on its own. I choose Kafka when several systems need to read the same events, when I want to replay history, or when the volume is very high.' },
    ],
  },
];
