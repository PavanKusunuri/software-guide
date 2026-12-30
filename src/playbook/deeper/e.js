/* Longer explanations for content/gaps.js, lesson id -> { q: one per follow-up question, t: one per term }. */
export default {
  'tail-latency': {
    q: [
      'Example: 99 requests take 10 ms and one takes 2 seconds. The average is about 30 ms, which describes nobody: 99 people had 10 ms and one had 2,000. Your heaviest customers send the most requests, so they meet the slow one most often. Look at p50, p95 and p99 side by side.',
      'Example: a database at 95% load answers slowly, all callers send a second copy, and the load rises to 190%. So hedge only after the p95 time has passed, which limits the extra traffic to about 5%, set a hard cap on the share of hedged calls, and cancel the loser.',
      'The calculation is 1 − 0.99⁵⁰ ≈ 39%. Ways out: make fewer calls by combining several into one, load the unimportant boxes later, and set a deadline after which the page is shown without the missing part. Improving one service from p99 to p99.9 only helps if you do it for all of them.',
    ],
    t: [
      'It is not the same as “the slowest request”: 1 in 100 is even slower. With a million requests a day, 10,000 of them each day are slower than your p99.',
      'Every layer multiplies: a page calling 10 services that each call 10 more has a fan-out of 100, although nobody ever wrote “100 calls” in the code.',
      'Google reported in “The Tail at Scale” that this can cut the slowest responses dramatically for a few percent of extra requests. It works because the two copies are rarely slow for the same reason.',
    ],
  },
  'availability-math': {
    q: [
      'Example: a payment provider is down for eight hours per year. If your shop accepts orders anyway, stores them and charges the card later, customers can still buy. The provider moved from “in the chain” to “behind a queue”, and its nines no longer limit yours.',
      'Example: both copies run the same version. The new release has a bug that crashes at midnight, and both crash at midnight. Different zones, staggered releases and separate configuration make failures more independent. In the simulator, 10% shared failures already destroy most of the gain.',
      'Example active-passive: a database standby receives all changes and takes over in 30 seconds. Example active-active: ten web servers behind a load balancer; if one fails, nine continue. Databases are often passive because two writers cause conflicts, while stateless servers are almost always active.',
    ],
    t: [
      'Look for hidden parts: DNS, the login service, the certificate, the feature flag service. If a page cannot load without it, it belongs in the chain and lowers the total.',
      'The switch between the copies is itself a part that can fail. A load balancer that does not notice the dead copy turns “any one is enough” into “half of the requests fail”.',
      'Example: an aircraft engine control runs on several computers at the same time, so one can fail without a pause. High availability accepts a short interruption during the switch, which is enough for most websites.',
    ],
  },
  quorum: {
    q: [
      'Example: a write has reached 1 of 3 machines when two people read. One sees the new value, and the other, a moment later, still sees the old one. For real linearizability you need a consensus protocol such as Raft (lesson 43), or a read that writes the value back before answering.',
      'With W = 1 the write is confirmed as soon as one machine has it. If that machine dies before passing it on, the confirmed write is lost. So choose it for data you could lose, and never for orders or money.',
      'In Cassandra this is called LOCAL_QUORUM: with three copies per region, two local machines must answer, so no request crosses an ocean. The other region may be some hundred milliseconds behind. Compare that with a global quorum, where each write waits for the slowest link.',
    ],
    t: [
      'A majority is the most common one: 2 of 3, 3 of 5. Any two majorities share at least one machine, which is also why Raft and ZooKeeper vote with majorities.',
      'It only repairs data that somebody reads. Rows nobody asks for stay old until a background job compares the copies, for example with Merkle trees (lesson 122).',
      'The note has a time limit, three hours by default in Cassandra. A machine that was away longer needs a full repair, otherwise it can bring back old or deleted data.',
    ],
  },
  'merkle-trees': {
    q: [
      'Example: 1 TB in a million blocks, one of them wrong. One big checksum: “different”, so copy 1 TB. The tree: compare about 41 small hashes, then copy 1 MB. If nothing differs, both methods need exactly one comparison.',
      'In databases with many writes, updating the path each time is still expensive. Cassandra therefore builds the tree only when a repair runs. Amazon’s Dynamo paper describes one tree per key range, so that a new machine does not force every tree to be rebuilt.',
      'CRC32 is a checksum: quick, but anyone can produce a second file with the same value. SHA-256 is a cryptographic hash. An HMAC or a digital signature adds a secret or private key, so an attacker cannot simply replace both the file and its hash.',
    ],
    t: [
      'Example: ZFS and S3 keep one for each block and check it when reading. Network cards do too, but TCP’s own checksum is short and misses some errors in large transfers.',
      'You can publish it or send it over a safe channel. Whoever has it can check any piece of data that arrives from an untrusted source, as BitTorrent version 2 does.',
      'The word comes from physics: entropy is disorder, and copies drift apart by themselves. The job works against that, usually at quiet hours, because reading all data costs disk and network.',
    ],
  },
  'cache-policies': {
    q: [
      'Example: an online shop reads its 1,000 bestsellers all day, and at night a report reads a million products once. LRU throws the bestsellers out, LFU keeps them. The other way round, yesterday’s viral video has a high count and blocks space under pure LFU, so real implementations let counts fade.',
      'Example: a like counter in Redis is saved to the database every five seconds. A crash loses at most five seconds. With an append-only file synced each second it is about one second. If that is still too much, put the events in Kafka and let a consumer update the database.',
      'Go in this order: did the number of evictions rise? Did the number of different keys rise? Was there a release? A classic mistake is adding a user id or a timestamp to the key, after which every request has its own entry and nothing is ever found.',
    ],
    t: [
      'Your operating system does the same with files: a write lands in memory and reaches the disk seconds later. Databases call fsync precisely because they cannot accept that.',
      'Exact LRU needs bookkeeping for every access. Redis therefore looks at a few random keys and drops the oldest among them, which is almost as good and much cheaper.',
      'Expiry and eviction work together: with plenty of memory a wrong value stays until its time is up, so choose the time by asking how long you could live with an old value.',
    ],
  },
  'storage-types': {
    q: [
      'Example: 200 GB of rows and 5 TB of photos in one database means a backup of 5.2 TB each night, although the photos never change. In object storage they are a few times cheaper per GB, reach the user through a CDN, and the backup of the database is finished in minutes.',
      'Example: to repair one lost piece in a 10 + 4 layout you must read ten pieces from ten machines, while with copies you read just one. A change of one byte also means calculating the parity again. Many systems therefore keep new data in three copies and convert it later.',
      'Example: a wrong script deletes a folder. RAID 1 deletes it from both disks within a millisecond. A backup is a separate copy from an earlier time, in another place, with other access rights, and it only counts once you have tested restoring it.',
    ],
    t: [
      'S3 is designed for eleven nines of durability: with ten million objects you would expect to lose one in about 10,000 years. Being reachable has a much lower target.',
      'The calculation is linear algebra (Reed-Solomon codes). You need no original piece in particular: any ten of the fourteen lead to the same result.',
      'The server signs the path, the method and an expiry time with its secret key. The storage service checks the signature, so no login is needed. Anyone who has the link can use it until it expires.',
    ],
  },
  'stream-windows': {
    q: [
      'Example: ad clicks for billing. The live dashboard shows results after ten seconds, a correction follows after an hour, and the invoice uses the nightly batch. Choose per use: a dashboard may be slightly wrong, an invoice may not. Always measure how many events arrive late.',
      'Example fraud rule: “more than five payments within five minutes”. With tumbling windows three payments at 12:04 and three at 12:06 fall into different windows and nobody notices. A sliding window finds them, but each event belongs to several windows, which costs more memory.',
      'Example: position 1,000 and count 57 are saved together. A crash at position 1,200 throws away the work since then, and the job repeats events 1,001 to 1,200 from count 57. Results written to other systems must also be idempotent or part of a transaction, otherwise they appear twice there.',
    ],
    t: [
      'It comes from the device, and device clocks can be wrong. Check for times in the future, otherwise a single phone set to the year 2030 closes all of your windows.',
      'It is an estimate, not a promise. Usually it is “the newest event time I saw, minus the wait”. With several sources the slowest one decides.',
      'Flink, for example, writes its state to object storage at regular intervals. The more often you do it, the less work is repeated after a crash, but the more time saving takes.',
    ],
  },
  mapreduce: {
    q: [
      'Example: 40% of all orders belong to one marketplace account. Salting turns the key “acme” into “acme-0” to “acme-9”, so ten machines share the work, and a second small step adds up the ten partial results. Recent Spark versions can split oversized partitions of a join by themselves.',
      'Example: a machine-learning job reads the same data 20 times. MapReduce loads it from disk 20 times, Spark once. For a single pass over the data the difference is much smaller. If memory is too small, Spark also writes to disk, and the advantage shrinks.',
      'Example: the sales report for the board comes once per day, so use batch; a card payment must be checked before it is approved, so use a stream. Many companies need both and keep all events in a log, from which either can be calculated again.',
    ],
    t: [
      'It is the only step in which every machine talks to every other machine. When a job is slow, look at how much data is shuffled before you look at anything else.',
      'It works for sums, counts, minimum and maximum. For an average, pass on the sum and the count, because the average of averages is wrong when the groups differ in size.',
      'You recognise it at once in the job’s overview: almost all tasks are done, one or two are running for ever. Empty values (`null`) used as a key are a frequent cause.',
    ],
  },
  'service-discovery': {
    q: [
      'Example: gRPC clients keep connections open for a long time. A simple server-side balancer spreads connections and not requests, so one busy client overloads one instance. A client-side list, or a proxy beside each service (a service mesh, lesson 31), spreads the individual requests.',
      'Example: an instance is gone, but a program cached its address for 60 seconds, so requests fail for a minute. Old Java versions even kept it for ever. Use short times to live, check that your client respects them, and combine DNS with a stable virtual address.',
      'Eureka chose availability: during network trouble it keeps showing instances it cannot reach at the moment, and clients retry elsewhere. Consul and ZooKeeper use a majority vote and refuse changes without one. That suits leader election and locks better than a list of addresses.',
    ],
    t: [
      'Examples are Consul, Eureka, etcd behind Kubernetes, and AWS Cloud Map. It usually runs on three or five machines, because everything depends on it.',
      'A short one removes dead instances quickly, but a brief network hiccup then also removes healthy ones. Usual values are 10 to 30 seconds, together with retries on another instance.',
      'In Kubernetes it is the ClusterIP of a Service. No machine owns it: rules on each node translate it to the address of a healthy pod when a connection is opened.',
    ],
  },
  'strangler-fig': {
    q: [
      'Example: a small internal tool with ten screens can be rewritten in a month, so do it. For a shop with 300 screens, count what the old system learned in ten years: special taxes, strange customers, old contracts. Nobody has written this down, and you only discover it when it is missing.',
      'Example: the new price calculation runs beside the old one for two weeks, and each difference is logged. Of 2 million requests 300 differ, all because of a rounding rule nobody knew. For requests that change data, compare without saving, otherwise you create two orders.',
      'Example: a rule in the build says that `billing` may only be imported through `billing/api`. Someone in a hurry who reads the billing table directly gets an error within minutes, not a review comment after weeks. Tools for this exist in most languages, such as ArchUnit for Java.',
    ],
    t: [
      'Martin Fowler gave the method its name in 2004 after seeing the plants in Australia. The routing can live in an API gateway, a reverse proxy, or simply in the old application.',
      'It is a good end point and not only a stage on the way: you keep simple transactions and quick calls, and a well separated module can still be cut out later.',
      'Test it with one question: can this team release on a Tuesday afternoon without asking anybody? If not, the services are separate on paper only.',
    ],
  },
  'vector-search': {
    q: [
      'Calculate the memory first: one million vectors with 1,536 numbers of 4 bytes are about 6 GB, plus the graph. That fits on one server. A separate system also means keeping two stores in step. Reasons to change are hundreds of millions of vectors or a very high number of searches per second.',
      'Example: you take the 50 nearest products, and 48 of them are sold out. The customer sees two. Searching the 500 nearest and filtering then is a simple repair, but slow for rare filters. For a filter that leaves only a few hundred items, skip the index and compare them all.',
      'Example: take 200 real questions, calculate the exact neighbours overnight and compare: 97% recall is fine for most uses. If people are still unhappy although recall is high, the embedding model or the text you put into it is the problem, and a larger search width will not help.',
    ],
    t: [
      'The single numbers have no readable meaning. Only distances do, and only between vectors of the same model. Longer vectors are often better, but need more memory and time.',
      'Example: the exact search finds A, B, C, D and E, the index finds A, B, C, E and X. That is 4 of 5, so recall@5 is 80%. Measure it on your own data.',
      'The upper layers contain few points and long links, so the search crosses the map in a few jumps; the lowest layer contains all points. The price is memory for the links and a slow build.',
    ],
  },
  'llm-serving': {
    q: [
      'Example: a limit of 60 requests per minute stops a harmless script that asks 100 tiny questions, but allows 60 long documents that block the whole GPU. So estimate the tokens on arrival, subtract the real number at the end, and also limit how many requests of one customer run at once.',
      'Example: each request starts with the same 3,000 tokens of instructions. With a prefix cache they are calculated once, and only the user’s own 200 tokens remain. For this to work, put the fixed part first and the changing part, such as the date or the name, at the end.',
      'Compare the price per million tokens with the price of a GPU per hour divided by the tokens it really produces in that hour. A GPU that is busy 10% of the time makes each token ten times as expensive as the brochure says. Do not forget the work of running it at night.',
    ],
    t: [
      'Numbers, code and many languages other than English need more tokens per word. That is why the same text can cost twice as much in another language.',
      'It mostly depends on the queue and on the length of the prompt. The speed afterwards is a second measure, the time between tokens. People read about five words per second.',
      'Without it, each new token would mean calculating the whole text again. A long conversation can need more memory for this than you would expect, up to several gigabytes for a single user.',
    ],
  },
  recommendations: {
    q: [
      'Example: a new user opens a video app. The first ten videos are popular ones from ten different topics. They skip football and watch two about space to the end, and the eleventh is about space. New items have the same problem, so give each a small guaranteed number of views.',
      'Example: in training “purchases in the last 7 days” included purchases made after the click, so the model could look into the future. It is called leakage. Store the feature values at the moment of showing and train with exactly those. A feature store does this for you.',
      'Example rule: no more than two items of the same author and three of the same topic among ten. In the simulator 0% exploration locks the user into football for ever. A real system limits exploration to a few percent, because each random item costs a little enjoyment today.',
    ],
    t: [
      'It exists twice, for users and for items. Descriptions, pictures and the category help with new items, because they are known before the first click.',
      'It has two sides: a large history for training and a quick store such as Redis for live requests. Both are filled by the same code, which is the whole point.',
      'The usual comparison is a restaurant: always eat at your favourite, or try a new one? If you never try, you never learn that the new one is better.',
    ],
  },
};
