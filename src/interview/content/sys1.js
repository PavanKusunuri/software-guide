/* Interview Prep 22–26 · System design questions (part 1) */
export const SYS1 = [
  {
    id: 'sd-method', n: 22, cat: 'sys', icon: '🧮', title: 'The method & capacity estimation',
    tagline: 'How to spend 45 minutes, and how to do the maths without a calculator.',
    asked: ['Design Twitter. (And then silence.)', 'How many servers would you need?', 'How much storage will this take in five years?'],
    short: 'Follow a fixed order: **requirements → numbers → API and data → high-level diagram → deep dive → bottlenecks**. For the numbers: daily users × actions per user ÷ 86,400 gives average requests per second; multiply by 2 to 5 for the peak. Storage is items per day × size × days × copies. Round hard. You want to know whether it is 100 or 100,000, not whether it is 1,157 or 1,203.',
    idea: [
      "The interviewer says “Design Twitter” and goes quiet on purpose. They want to see whether you can create structure from nothing. Having a **fixed order** is your safety net: you always know what to do next, and the interviewer can follow you.",
      "**Requirements first.** Functional: what must it *do*? Pick three features and say what you leave out. Non-functional: how big, how fast, how reliable, and **what may be slightly out of date**? That last question decides half of the design. A like count can be 10 seconds old; a bank balance cannot.",
      "**Then numbers**, because they change the design. At 50 requests per second, one server and one database are enough, and saying so is a *strong* answer. At 50,000 you need caches, replicas and partitions. Without numbers you cannot tell which world you are in.",
      "The maths is easier than it looks. A day has 86,400 seconds: **call it 100,000**. So 1 million requests per day is about 10 per second, 100 million is about 1,000, and 1 billion is about 10,000. (The exact figure is some 16% higher, which does not matter.) Then multiply by 2 to 5 for the busiest hour.",
      "**Read/write ratio** is the next number to ask for. Social apps read perhaps 100 times for every write, so you cache and precompute. A metrics system writes far more than it reads, so you batch and append. Same size, opposite design.",
      "**Say the trade-off every time you choose.** “I will use a queue here. That makes the page fast, and the cost is that the email may be a few seconds late, which is fine for this.” That sentence pattern, *choice, benefit, cost, why it is acceptable*, is the clearest sign of seniority in the whole interview.",
    ],
    terms: [
      { t: 'DAU', d: 'Daily active users.' },
      { t: 'QPS', d: 'Queries (requests) per second.' },
      { t: 'Peak factor', d: 'How much busier the top hour is than the average: usually 2 to 5.' },
      { t: 'p99', d: 'The latency that 99% of requests beat. Averages hide the pain.' },
    ],
    example: {
      title: 'Photo app: 10 million daily users, each uploads 0.2 photos and views 50 per day',
      table: {
        head: ['Question', 'Calculation', 'Answer'],
        rows: [
          ['Uploads per second', '2 M ÷ 100,000', '≈ 20, peak ≈ 60'],
          ['Views per second', '500 M ÷ 100,000', '≈ 5,000, peak ≈ 15,000'],
          ['Read : write', '500 M : 2 M', '250 : 1 → **cache hard**'],
          ['New storage per day', '2 M × 1 MB', '2 TB'],
          ['Five years, 3 copies', '2 TB × 1,825 × 3', '≈ 11 PB → **object storage**, not a database'],
          ['Download at peak', '15,000 × 200 KB', '≈ 3 GB/s → **needs a CDN**'],
        ],
      },
      outro: 'Look at the last column. Every number leads to a **decision**. An estimate that changes nothing was not worth doing.',
    },
    stepsTitle: 'The 45 minutes',
    steps: [
      { t: 'Requirements (5 min)', d: 'Three features, scale, latency, what may be stale. Write them down.' },
      { t: 'Numbers (5 min)', d: 'Requests per second, storage, bandwidth, read/write ratio.' },
      { t: 'API & data (5 min)', d: 'Three or four endpoints. Main tables, and the key you look them up by.' },
      { t: 'Big picture (10 min)', d: 'Client → load balancer → service → cache → database. Walk one request through it.' },
      { t: 'Deep dive (15 min)', d: 'The hard part of *this* problem: the feed, the counter, the matching.' },
      { t: 'Break it (5 min)', d: 'What fails first at 10×? What happens when X dies? What would you monitor?' },
    ],
    tryIt: ['Enter the photo app from the example and compare the results.', 'Drop it to 50,000 daily users. Which boxes disappear from the design?', 'Change the read/write balance and watch the advice change.'],
    code: { title: 'Numbers worth remembering', lang: 'text', src: `TIME                                 POWERS OF TEN
1 day      ~ 100,000 seconds         1 thousand   KB
1 million requests/day  ~ 10/s       1 million    MB
100 million/day         ~ 1,000/s    1 billion    GB
1 billion/day           ~ 10,000/s   1 trillion   TB  ->  next is PB

LATENCY (rough orders of magnitude)
Read from memory                100 ns
Read from SSD                   100 us      1,000x memory
Round trip in one data centre   0.5 ms
Simple indexed database query   1 - 5 ms
Round trip, other continent     150 ms

TYPICAL SIZES
A short text post with metadata   ~ 1 KB
A compressed photo                200 KB - 2 MB
A minute of HD video              ~ 50 MB

ONE ORDINARY MACHINE, AS A STARTING GUESS (then measure!)
App server            ~ 1,000 requests/s
PostgreSQL            several thousand simple queries/s
Redis                 ~ 100,000 operations/s` },
    strong: ['Asks what may be **stale** and how much data loss is acceptable.', 'Rounds aggressively and says so.', 'Starts simple, then scales only the part the numbers show is under pressure.', 'Checks in: “Does this match what you had in mind? Shall I go deeper on the feed?”'],
    mistakes: ['Drawing Kafka and 12 microservices in the first two minutes.', 'Calculating to three decimal places.', 'Talking for 20 minutes without checking in with the interviewer.'],
    follow: [
      { q: 'I do not know any realistic numbers. What do I do?', a: 'Ask, or state an assumption: “I will assume 10 million daily users, tell me if that is far off.” Interviewers care that your *method* is sound and that you use the result.' },
      { q: 'How do I estimate the number of servers?', a: 'Peak requests per second ÷ what one server can handle, then run each at about 60% so you have room, and add spare capacity so you can lose one data centre. 15,000 ÷ 1,000 = 15, ÷ 0.6 = 25 servers, spread over three zones.' },
      { q: 'How much should be cached?', a: 'A common starting guess is that 20% of items receive 80% of the traffic. Cache that 20% of one day’s data, measure the hit ratio, and adjust.' },
    ],
    quiz: { q: 'An app gets 200 million requests per day. Roughly what is the average rate?', options: ['About 200 per second', 'About 2,000 per second', 'About 20,000 per second', 'About 200,000 per second'], answer: 1, why: '200,000,000 ÷ 100,000 = 2,000 per second on average. Plan for a peak of roughly 4,000 to 10,000.' },
  },
  {
    id: 'url-shortener', n: 23, cat: 'sys', icon: '✂️', title: 'Design a URL shortener',
    tagline: 'A small question with everything in it: unique ids, caching, scale and abuse.',
    asked: ['Design TinyURL or Bitly.', 'How do you generate the short code?', 'Would you use a 301 or a 302 redirect?'],
    short: 'Two operations: create a code for a long URL, and redirect a code to its URL. Generate the code by taking a **unique number and writing it in base 62** (0–9, a–z, A–Z): seven characters give 3.5 trillion codes. Store code → URL in a key-value style table. Reads outnumber writes by perhaps 100 to 1, so put a **cache and CDN** in front. Use **302** if you want to count clicks.',
    idea: [
      "**How long must the code be?** Each position has 62 options. Six characters give 62⁶ ≈ 57 billion, seven give ≈ 3.5 trillion. At 100 million new links a month, seven characters last almost 3,000 years. So: seven.",
      "**How do you create it?** Option 1: **hash the URL** and keep the first 7 characters. Simple, but different URLs can collide, so you must check and retry. Option 2: **random code**, with a unique constraint and a retry if it is taken. Option 3: a **counter in base 62**: 125 becomes `21`. It never collides, because numbers are unique.",
      "A single counter is a bottleneck and a single point of failure, so hand out **ranges**. Server A takes 1–1,000, server B takes 1,001–2,000. Each uses its range from memory and only asks again when it runs out. If a server dies, the rest of its range is lost, and nobody minds: there are 3.5 trillion.",
      "Counters have one weakness: codes are **guessable**. If yours is `21`, then `22` is somebody else’s. Shuffle the number before encoding it, with a reversible scramble, or use random codes. Either way, treat a short link as public, never as a password.",
      "**301 or 302?** A 301 is permanent: browsers remember it and never ask again. Fast and cheap for you, but you cannot count clicks or change the target. A 302 is temporary: every click comes through you. If analytics is a feature, choose 302. Interviewers ask this to see whether you link a technical detail to a *product* requirement.",
      "**Reads dominate and the data never changes**, which is the dream case for caching. Popular links live in Redis or at the CDN edge, and the database sees only the rare ones. Count clicks **asynchronously**: put an event on a queue and add them up later, so the redirect stays fast.",
    ],
    terms: [
      { t: 'Base 62', d: 'Writing numbers with 62 symbols instead of 10, so they get shorter.' },
      { t: 'Collision', d: 'Two different URLs get the same code.' },
      { t: 'Key range', d: 'A block of numbers reserved for one server.' },
      { t: '301 / 302', d: 'Permanent / temporary redirect.' },
    ],
    example: {
      title: 'Encoding the number 125 in base 62, alphabet 0–9 a–z A–Z',
      table: {
        head: ['Step', 'Divide', 'Remainder', 'Symbol'],
        rows: [
          ['1', '125 ÷ 62 = 2', '1', '`1`'],
          ['2', '2 ÷ 62 = 0', '2', '`2`'],
          ['Read from bottom to top', '', '', '**`21`**'],
        ],
      },
      outro: 'Check: 2 × 62 + 1 = 125. And number 1,000,000 becomes `4c92`, just four characters.',
    },
    stepsTitle: 'The design, request by request',
    steps: [
      { t: 'Numbers', d: '100 M new links per month ≈ 40 per second. 100 : 1 reads ≈ 4,000 per second. 500 bytes × 1.2 B per year ≈ 600 GB per year.' },
      { t: 'API', d: '`POST /links {url}` → `{code}`. `GET /{code}` → redirect.' },
      { t: 'Create', d: 'Validate the URL, take the next number from the range, encode it, save it.' },
      { t: 'Redirect', d: 'Look in the cache, otherwise the database, then reply 302. Unknown code: 404.' },
      { t: 'Analytics', d: 'Send a click event to a queue; a worker adds up counts per hour.' },
      { t: 'Grow', d: 'Partition by code. Nothing is ever joined, so this is easy.' },
    ],
    tryIt: ['Shorten a few links. Why do neighbouring codes look alike?', 'Turn on scrambling and compare.', 'Slide the code length down to 4. How soon do you run out?', 'With random codes at length 5, how likely is a collision after a million links?'],
    code: { title: 'Base 62, with a counter that hands out ranges', lang: 'js', src: `const ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';

function encode(n) {
  if (n === 0) return '0';
  let out = '';
  while (n > 0) { out = ALPHABET[n % 62] + out; n = Math.floor(n / 62); }
  return out;
}
const decode = (code) => [...code].reduce((n, ch) => n * 62 + ALPHABET.indexOf(ch), 0);

// Each server reserves 1,000 numbers at a time: one small write per 1,000 links
class IdRange {
  constructor(reserve, size = 1000) { Object.assign(this, { reserve, size, next: 0, end: 0 }); }
  async take() {
    if (this.next >= this.end) {
      // In the real world: UPDATE counters SET value = value + 1000 RETURNING value
      this.end = await this.reserve(this.size);
      this.next = this.end - this.size;
    }
    return this.next++;
  }
}

console.log(encode(125), encode(1_000_000), decode('4c92'));   // 21 4c92 1000000` },
    strong: ['Works out the code length instead of guessing “7”.', 'Compares at least two ways to make codes, including how they fail.', 'Ties 301 / 302 to the analytics requirement.', 'Raises **abuse**: phishing links, rate limits, a blocklist.'],
    mistakes: ['Using an auto-increment id from one database and not noticing the bottleneck.', 'Confusing encoding with encryption. Base 62 hides nothing.', 'Counting clicks with a synchronous `UPDATE` on every redirect.'],
    follow: [
      { q: 'The same long URL is submitted twice. Same code or a new one?', a: 'Ask! For analytics per campaign you want **different** codes. To save space you could return the old code, which needs an index on a hash of the URL. “New code each time” is simpler and usually right.' },
      { q: 'How do custom names like `/summer-sale` work?', a: 'The same table, with a unique constraint on the code. Insert and report “already taken” on conflict. Keep them from clashing with generated codes, for instance by requiring a different length, and reserve words such as `admin` and `login`.' },
      { q: 'How do links expire?', a: 'Store `expires_at`, check it when reading, and reply 410 Gone. Clean up in the background, or use the database’s own TTL feature. Do not reuse codes: old links in old emails would suddenly lead somewhere new.' },
    ],
    quiz: { q: 'Marketing wants to know how many times each link was clicked. Which redirect do you use?', options: ['301, because it is permanent', '302, so each click reaches your server', '200 with JavaScript', '404'], answer: 1, why: 'Browsers cache a 301 and go straight to the target next time, so you would miss repeat clicks.' },
  },
  {
    id: 'consistent-hashing', n: 24, cat: 'sys', icon: '💍', title: 'Consistent hashing',
    tagline: 'Add a server without moving almost everything you own.',
    asked: ['How do you spread keys across many cache servers?', 'What happens when you add a server with `hash(key) % N`?', 'What are virtual nodes for?'],
    short: 'With `hash(key) % N`, changing N moves almost **every** key. Consistent hashing places servers and keys on a **ring**; a key belongs to the next server clockwise. Adding a server takes over only the keys just before it, about **1/N** of them. **Virtual nodes** place each server at many points on the ring, so the load is even and a dead server’s work is shared by everybody.',
    idea: [
      "You have 4 cache servers and choose one with `hash(key) % 4`. It is simple and spreads well. Then you add a fifth. Now it is `% 5`, and a key stays where it was only if both remainders agree, which is about 1 key in 5. The other **80%** are suddenly looked up on the wrong server. Every one is a cache miss, and they all land on your database at once. This is how adding capacity causes an outage.",
      "Consistent hashing removes N from the formula. Picture a clock face. Hash each **server** to a point on the edge. Hash each **key** to a point as well. To find a key’s server, walk clockwise until you meet one.",
      "Now add a server. It lands somewhere on the edge and takes over only the keys between it and the server before it. Every other key keeps its owner. Remove a server, and only *its* keys move, on to the next one clockwise. On average 1/N of the keys move, which is the least you could hope for.",
      "The simple version has two flaws. With only a few servers, the gaps are uneven, so one might own half of the ring. And when a server dies, *all* its load falls on a single neighbour, which may then die as well: a **cascading failure**.",
      "**Virtual nodes** fix both. Put each server on the ring 100 to 200 times under different names: `A#1`, `A#2` and so on. Now each owns many small slices, the sizes even out, and a dead server’s slices go to many different neighbours. Bonus: a machine with twice the memory gets twice the virtual nodes.",
      "What it does **not** solve is a **hot key**. One celebrity’s profile is a single key on a single server, however good your hash is. Keep copies of that key on several servers, or cache it in the application for a second or two.",
    ],
    terms: [
      { t: 'Hash ring', d: 'The output range of the hash, bent into a circle.' },
      { t: 'Virtual node', d: 'One of many positions of the same physical server.' },
      { t: 'Rebalancing', d: 'Moving data when the set of servers changes.' },
      { t: 'Hot key', d: 'One key with so much traffic that it overloads its server.' },
    ],
    example: {
      title: 'Going from 4 to 5 servers with 1 million cached keys',
      table: {
        head: ['Method', 'Keys that move', 'What the database feels'],
        rows: [
          ['`hash % N`', '≈ 800,000 (80%)', 'A flood: possible outage'],
          ['Consistent hashing', '≈ 200,000 (20%)', 'A bump'],
          ['The theoretical minimum', '200,000', 'The new server has to get its share from somewhere'],
        ],
      },
      outro: 'Used by Cassandra and DynamoDB to place data, by many cache clients, and by load balancers that want the same user to reach the same server.',
    },
    tryIt: ['Set virtual nodes to 1. How unfair is the split?', 'Raise it to 50 and compare the busiest server with the average.', 'Add a server, and compare keys moved on the ring with `% N`.', 'Remove a server with 1 virtual node, then with 50. Who picks up its keys?'],
    code: { title: 'A hash ring in 30 lines', lang: 'js', src: `import { createHash } from 'node:crypto';
const hash = (s) => createHash('md5').update(s).digest().readUInt32BE(0);

class HashRing {
  #ring = [];                                   // sorted: [{ point, server }]
  constructor(vnodes = 150) { this.vnodes = vnodes; }

  add(server) {
    for (let i = 0; i < this.vnodes; i += 1) {
      this.#ring.push({ point: hash(server + '#' + i), server });
    }
    this.#ring.sort((a, b) => a.point - b.point);
  }
  remove(server) { this.#ring = this.#ring.filter((n) => n.server !== server); }

  get(key) {
    if (!this.#ring.length) return null;
    const h = hash(key);
    let lo = 0, hi = this.#ring.length;         // first point >= h
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (this.#ring[mid].point < h) lo = mid + 1; else hi = mid;
    }
    return this.#ring[lo % this.#ring.length].server;   // past the end: wrap around
  }
}

const ring = new HashRing();
['A', 'B', 'C', 'D'].forEach((s) => ring.add(s));
const keys = Array.from({ length: 10_000 }, (_, i) => 'user:' + i);
const before = keys.map((k) => ring.get(k));
ring.add('E');
const moved = keys.filter((k, i) => ring.get(k) !== before[i]).length;
console.log((moved / keys.length * 100).toFixed(0) + '% moved');   // around 20%` },
    strong: ['Begins with the **80%** problem, because it explains why the idea exists.', 'Introduces virtual nodes before being asked.', 'Uses binary search to find the server.', 'Says clearly that hot keys need a different solution.'],
    mistakes: ['“Only K/N keys move” without being able to say why.', 'Thinking the ring *copies* data. It only says **where** data belongs; moving and replicating it is separate work.', 'Forgetting to wrap around after the last point.'],
    follow: [
      { q: 'How does replication work on the ring?', a: 'Store the key on the next **three different physical** servers clockwise. Skip virtual nodes of a server you already have, or you would have “three copies” on one machine. Ideally choose different racks or zones as well.' },
      { q: 'Are there alternatives?', a: 'Yes. Redis Cluster uses a fixed set of 16,384 **hash slots** and a table of who owns which slot, which makes moves explicit. **Rendezvous hashing** scores every server for a key and takes the highest: no ring, and very little code. **Jump hash** is tiny and even, but servers can only be added or removed at the end.' },
      { q: 'How do all clients know the current ring?', a: 'Keep the server list in something like ZooKeeper or etcd and let clients watch it, spread it by gossip as Cassandra does, or hide it behind a proxy. For a short time clients may disagree, so a cache must be able to handle a miss calmly.' },
    ],
    quiz: { q: 'You go from 9 to 10 servers using consistent hashing with virtual nodes. Roughly how many keys move?', options: ['About 90%', 'About 50%', 'About 10%', 'None'], answer: 2, why: 'The new server takes its fair share, 1/10 of the keys, and nothing else moves. With `% N` it would have been about 90%.' },
  },
  {
    id: 'notifications', n: 25, cat: 'sys', icon: '🔔', title: 'Design a notification system',
    tagline: 'Push, SMS and email: reliably, once, and not at 3 in the morning.',
    asked: ['Design a system that sends push, email and SMS.', 'How do you avoid sending the same notification twice?', 'What if the SMS provider is down?'],
    short: 'Services publish an **event**. A notification service checks **preferences**, removes **duplicates**, fills in a **template** and puts one message per channel on a **queue**. Separate workers for push, email and SMS call the providers, **retry** with backoff, and move hopeless cases to a **dead-letter queue**. Separate queues mean that slow email never delays a login code.',
    idea: [
      "The simple version calls the email provider straight from the checkout code. Then the provider slows down, and your *checkout* becomes slow because of a receipt. So the first decision is **asynchronous**: save the order, publish “order placed”, and reply to the user. Everything else happens afterwards.",
      "**Before sending, ask four questions.** Does the user want this (preferences)? Did we already send it (duplicates)? Is this a good moment (quiet hours, in *their* time zone)? Have we sent too much today (frequency limit)? Put this in **one** place. If every team does it alone, users get chaos.",
      "**One queue per channel, and per priority.** A marketing campaign puts 5 million emails in the queue. If login codes share that queue, nobody can log in for an hour. Keep critical messages in their own queue with their own workers. This is the **bulkhead** idea, and it is the insight interviewers hope to hear.",
      "**Duplicates will happen.** Queues normally promise *at least once* delivery: a worker sends the SMS, then crashes before confirming, and another worker gets the same message. So give each notification a stable id, such as `order-991:shipped:sms`, and record it before sending. “Exactly once” is not possible when an outside provider is involved. Aim for *at least once, with duplicates removed as well as you can*, and say so.",
      "**Providers fail.** Retry temporary errors (timeouts, 503, 429) with growing, randomised delays. Do not retry permanent ones (invalid number, app uninstalled): instead, mark that device as dead. After several attempts, move the message to a **dead-letter queue** and alert someone. For critical messages, have a second provider ready.",
      "**Sent is not delivered.** The provider saying “accepted” only means it will try. The real result comes later through a **webhook**: delivered, bounced, opened. Store the status, because support will ask “did the customer get it?”, and because sending to dead addresses damages your sender reputation.",
    ],
    terms: [
      { t: 'Fan-out', d: 'One event becomes many messages, by channel and by person.' },
      { t: 'Dead-letter queue', d: 'Where messages go after too many failures, for a person to look at.' },
      { t: 'APNs / FCM', d: 'Apple’s and Google’s push services. All phone push goes through them.' },
      { t: 'Idempotency key', d: 'A stable id that lets you recognise a repeat.' },
    ],
    example: {
      title: '“Order shipped” for Maya: what happens to each channel',
      table: {
        head: ['Channel', 'Check', 'Result'],
        rows: [
          ['Push', 'Allowed, 14:00 her time', 'Sent; FCM accepts it; delivered'],
          ['Email', 'Allowed', 'Provider times out → retry in about 2 s → sent'],
          ['SMS', 'She turned SMS off for deliveries', 'Skipped, and the reason is saved'],
          ['The event arrives a second time', 'Key `order-991:shipped:push` already exists', 'Ignored'],
        ],
      },
      outro: 'Always save **why** something was not sent. It answers most support questions.',
    },
    stepsTitle: 'The pipeline',
    steps: [
      { t: 'Event', d: 'The order service publishes `order.shipped` and forgets about it.' },
      { t: 'Decide', d: 'Preferences, duplicates, quiet hours, limits.' },
      { t: 'Render', d: 'Template + language + data → final text.' },
      { t: 'Queue', d: 'One queue per channel and priority.' },
      { t: 'Send', d: 'Workers call the provider, respecting its rate limit. Retry or dead-letter.' },
      { t: 'Track', d: 'Webhooks update the status: delivered, bounced, opened.' },
    ],
    tryIt: ['Send the event with everything healthy, then press send again. What stops the duplicate?', 'Take the email provider down. Does push still go out?', 'Turn off SMS in the preferences and find the saved reason.', 'Start the marketing campaign with a shared queue. How late does the login code arrive?'],
    code: { title: 'A worker that is safe to run twice', lang: 'js', src: `const TEMPORARY = new Set([408, 429, 500, 502, 503, 504]);
const MAX_ATTEMPTS = 5;

// job = { key: 'order-991:shipped:sms', to, body, attempt }
async function handle(job, { store, provider, queue }) {
  // Atomic "insert if absent" with an expiry. Only one worker can claim the key.
  const claimed = await store.claim(job.key, { ttlSeconds: 60 });
  if (!claimed) return 'duplicate';

  const res = await provider.send({ to: job.to, body: job.body, idempotencyKey: job.key });

  if (res.ok) { await store.markSent(job.key, res.id); return 'sent'; }

  await store.release(job.key);                       // let a retry claim it again
  if (!TEMPORARY.has(res.status)) {
    await store.markFailed(job.key, res.status);      // bad number: never retry
    return 'rejected';
  }
  if (job.attempt >= MAX_ATTEMPTS) { await queue.deadLetter(job); return 'dead-letter'; }

  const delay = Math.random() * 1000 * 2 ** job.attempt;   // exponential backoff + jitter
  await queue.later({ ...job, attempt: job.attempt + 1 }, delay);
  return 'retry';
}` },
    strong: ['Separates **deciding** from **sending**.', 'Gives urgent messages their own queue, and explains the marketing campaign problem.', 'Is honest that exactly-once is impossible with outside providers.', 'Tells temporary errors from permanent ones.'],
    mistakes: ['Calling the provider inside the user’s request.', 'Retrying “invalid phone number” five times.', 'Forgetting preferences, unsubscribe links and time zones. They are legal requirements in many countries.'],
    follow: [
      { q: 'A star with 50 million followers posts. How do you notify everyone?', a: 'Do not build 50 million messages at once. Split the followers into chunks of, say, 1,000, queue the *chunks*, and let workers expand them. Spread it over a few minutes, and send to recently active users first. APNs and FCM limits set the pace.' },
      { q: 'How would you show notifications inside the app, with an unread count?', a: 'Store them per user, newest first (`user_id`, `created_at`). Keep an unread counter in Redis or calculate it since the last time they opened the list. Push live updates through a WebSocket or SSE, and load the list normally when the app opens.' },
      { q: 'How do you combine “5 people liked your photo” into one?', a: 'Wait before sending. The first like starts a timer for that photo; more likes within the window only raise the count; when the timer ends, send one message. The trade-off is a small delay, so never do this for security alerts.' },
    ],
    quiz: { q: 'A 5-million-email campaign is being sent, and login codes arrive 40 minutes late. What is the best fix?', options: ['More retries', 'A separate high-priority queue with its own workers', 'Send login codes twice', 'A longer expiry for the codes'], answer: 1, why: 'The codes are waiting behind the campaign. Isolation keeps one kind of traffic from starving another.' },
  },
  {
    id: 'typeahead', n: 26, cat: 'sys', icon: '🔎', title: 'Design search autocomplete',
    tagline: 'Useful suggestions after every keystroke, in under 100 milliseconds.',
    asked: ['Design Google’s search suggestions.', 'Which data structure would you use?', 'How do you keep suggestions fresh?'],
    short: 'Store popular searches in a **trie** (prefix tree), and save the **top 5 suggestions in every node**, so a lookup walks a few letters and reads the answer. Build it **offline** from search logs, and swap in the new version regularly. The browser waits for a short pause in typing (**debounce**) and caches results; a CDN caches the popular prefixes.',
    idea: [
      "Autocomplete has a tough budget. People type a letter every 150 to 300 ms, so suggestions later than about **100 ms** feel broken. And each search causes several requests, one per letter, so the traffic is many times that of the search itself. Everything has to be prepared **in advance**.",
      "A **trie** stores words letter by letter. “car”, “card” and “care” share the path c → a → r. To find everything starting with “car”, walk three steps. Everything below that point matches. It takes as many steps as there are letters, no matter if you store a thousand words or a billion.",
      "But collecting *everything* below “c” means visiting millions of nodes to find the best five. The fix is the central trick of this question: **store the top 5 in each node** when building the trie. Now a lookup is a few steps and one read. You trade memory and build time for speed, which is right because reads are constant and updates can be slow.",
      "**Where does the ranking come from?** Count searches in the logs, give recent ones more weight, and rebuild every hour or every day. Do not update the trie on every search: it would be constantly rewriting the busiest nodes, and nobody sees the difference between 1,000,000 and 1,000,001. For breaking news, run a small separate list of **trending** searches from the last few minutes and merge it in.",
      "**Reduce the requests before they reach you.** Debounce: wait until the user pauses for 100 ms or so. Cache in the browser: pressing backspace should cost nothing. And cache at the CDN: single letters and common prefixes are the same for everybody and cover a huge share of traffic.",
      "**Details that impress.** Results can arrive out of order: the answer for “ca” may come after the one for “car”. Cancel the older request or ignore it. And you need a **blocklist**, because suggestions are *your* words on the screen, and harmful or private ones will end up in the newspaper.",
    ],
    terms: [
      { t: 'Trie', d: 'A tree in which each step is one letter; shared beginnings are stored once.' },
      { t: 'Debounce', d: 'Wait for a pause in typing before sending a request.' },
      { t: 'Prefix', d: 'The beginning of a word: what has been typed so far.' },
      { t: 'Precompute', d: 'Do the work earlier, so that reading is only a lookup.' },
    ],
    example: {
      title: 'How much traffic, and where it stops',
      intro: 'Assume 100 million searches per day, with about 6 letters typed before the user picks a suggestion.',
      table: {
        head: ['Stage', 'Requests per second (average)', 'Why'],
        rows: [
          ['Every keystroke', '≈ 6,000', '100 M × 6 ÷ 100,000'],
          ['After debouncing', '≈ 3,000', 'Fast typists send about half'],
          ['After the browser cache', '≈ 2,400', 'Backspace and repeats are free'],
          ['After the CDN', '≈ 700', 'Short prefixes are the same for everyone'],
        ],
      },
      outro: 'The share saved at each stage is an assumption. Say so, and say that you would measure it. The point is the order: **the cheapest request is the one that is never sent**.',
    },
    tryIt: ['Type `ca`, and compare the nodes visited with and without the stored top 5.', 'Type one letter only. Why is that the *worst* case without precomputing?', 'Press “Breaking news” and watch a new search climb.'],
    code: { title: 'Trie with the top K stored in every node', lang: 'js', src: `class Node { children = new Map(); top = []; }

class Autocomplete {
  root = new Node();
  constructor(counts, k = 5) {
    // Insert in order of popularity: the first K to pass through a node are its top K
    const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    for (const [phrase] of sorted) {
      let node = this.root;
      for (const ch of phrase) {
        if (!node.children.has(ch)) node.children.set(ch, new Node());
        node = node.children.get(ch);
        if (node.top.length < k) node.top.push(phrase);
      }
    }
  }
  suggest(prefix) {
    let node = this.root;
    for (const ch of prefix.toLowerCase()) {
      node = node.children.get(ch);
      if (!node) return [];
    }
    return node.top;                       // no searching: it is already there
  }
}

const ac = new Autocomplete({ car: 90, card: 40, care: 70, cat: 95, dog: 60 }, 3);
console.log(ac.suggest('ca'), ac.suggest('card'));
// [ 'cat', 'car', 'care' ] [ 'card' ]

// Browser side: debounce, and drop answers that arrive too late
let timer, controller;
function onType(text, show) {
  clearTimeout(timer);
  timer = setTimeout(async () => {
    controller?.abort();
    controller = new AbortController();
    try {
      const res = await fetch('/suggest?q=' + encodeURIComponent(text), { signal: controller.signal });
      show(await res.json());
    } catch (e) { if (e.name !== 'AbortError') throw e; }
  }, 100);
}` },
    strong: ['Starts with the latency budget, because it drives every decision.', 'Stores the top K per node and explains the trade-off.', 'Separates the slow **build** path from the fast **read** path.', 'Mentions the blocklist and out-of-order replies.'],
    mistakes: ['`SELECT … WHERE q LIKE \'%car%\'` on every keystroke.', 'Updating the trie live for each search.', 'Describing a trie perfectly and forgetting the browser, CDN and ranking.'],
    follow: [
      { q: 'The trie no longer fits on one machine. Now what?', a: 'Partition it by prefix. Splitting by first letter is uneven, since “s” is far larger than “x”, so use measured ranges such as `a–am`, `an–b`. Keep several copies of each part, because this is read-only data that is easy to copy.' },
      { q: 'How would you personalise suggestions?', a: 'Fetch the global top 20 and the user’s own recent searches, then merge and re-rank them. Keep the personal part small and separate, so that the global part can still be cached for everyone.' },
      { q: 'How do you handle typos?', a: 'A plain trie cannot. Options: allow one wrong letter while walking the tree (a fuzzy match by edit distance), or learn corrections from logs: people who typed “amazn” then typed “amazon”. Search engines such as Elasticsearch offer both.' },
    ],
    quiz: { q: 'Why store the top 5 suggestions inside each trie node?', options: ['It saves memory', 'So that a lookup does not visit everything below the prefix', 'It makes updates faster', 'It fixes typos'], answer: 1, why: 'For a short prefix, the part below can hold millions of phrases. Precomputing costs memory, but each read becomes a short walk plus one lookup.' },
  },
];
