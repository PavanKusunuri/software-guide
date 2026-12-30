/* Node.js Interview Labs: interview questions with a live simulator or real timing demo for each. */

export const NL_CATS = {
  runtime: { id: 'runtime', label: 'Runtime', icon: '⚙️', color: '#3ddc84', blurb: 'The event loop, blocking, and streams: how Node handles many things on one thread.' },
  backend: { id: 'backend', label: 'Backend patterns', icon: '🏗️', color: '#4cc9f0', blurb: 'Rate limiting and caching: the two design questions that follow every Node interview.' },
};

export const NL_LESSONS = [
  {
    id: 'node-order', n: 1, cat: 'runtime', icon: '🔢', title: 'Order of execution: sync, nextTick, promises, timers, setImmediate',
    tagline: 'Synchronous code first, then process.nextTick, then promise callbacks, then the event loop phases.',
    question: 'What is the output order of console.log, process.nextTick, Promise.then, setTimeout and setImmediate in Node?',
    say: "“Node runs all the synchronous code first. When the call stack is empty it drains process.nextTick callbacks, then the promise microtask queue. Only then does the event loop start its phases: timers run setTimeout and setInterval callbacks, the poll phase handles I/O, and the check phase runs setImmediate. So the order is sync, nextTick, promises, then timers and immediates. From the main script, setTimeout 0 versus setImmediate depends on process timing, but inside an I/O callback setImmediate always runs first, because the check phase comes right after poll.”",
    why: [
      "The **most common Node question**. Interviewers give you 5 lines and ask for the order.",
      "It tests whether you know the **microtask queues** are separate from the **event loop phases**.",
    ],
    idea: [
      "Node runs your script on **one thread**. First the whole **synchronous** script runs to the end.",
      "Then **between** every step of the event loop Node empties two **microtask** queues: first `process.nextTick`, then **promise** callbacks (`.then`, `await`). A nextTick callback can starve everything else if it keeps scheduling nextTick.",
      "Then the loop runs phases in order: **timers** (setTimeout/setInterval), pending callbacks, **poll** (I/O), **check** (setImmediate), close callbacks. Each phase runs its queue, and microtasks run between callbacks.",
    ],
    terms: [
      { t: 'process.nextTick', d: 'Runs right after the current operation, before promise callbacks.' },
      { t: 'Microtask queue', d: 'Promise callbacks (`.then`, `await`). Drained after nextTick, before the next phase.' },
      { t: 'Timers phase', d: 'Runs expired setTimeout and setInterval callbacks.' },
      { t: 'Check phase', d: 'Runs setImmediate callbacks, right after the poll (I/O) phase.' },
    ],
    steps: [
      { t: 'Run the script', d: 'All synchronous code, top to bottom.' },
      { t: 'Drain nextTick', d: 'Every process.nextTick callback, including ones added while draining.' },
      { t: 'Drain promises', d: 'Every promise microtask (`.then`, code after `await`).' },
      { t: 'Event loop phases', d: 'timers, poll (I/O), check (setImmediate), close. Microtasks drain again after each callback.' },
    ],
    use: [
      'Use **`setImmediate`** to run something after the current I/O callbacks without blocking them.',
      'Use **promises/async-await** for normal async flow; avoid `nextTick` unless you must run before I/O.',
      'Remember it when **debugging "why did this run first?"**: check which queue the callback sits in.',
    ],
    watch: [
      'A recursive **`process.nextTick`** starves the event loop: I/O and timers never get a turn.',
      '`setTimeout(fn, 0)` is really **at least 1 ms**. Its order against `setImmediate` from the main script is **not guaranteed**.',
      'Browsers have no `nextTick` or `setImmediate`: this ordering is **Node-specific**.',
    ],
    code: { title: 'Predict the output', lang: 'js', src: `console.log("1 sync");
setTimeout(() => console.log("5 timeout"), 0);
setImmediate(() => console.log("6 immediate"));
Promise.resolve().then(() => console.log("4 promise"));
process.nextTick(() => console.log("3 nextTick"));
console.log("2 sync");
// 1 sync, 2 sync, 3 nextTick, 4 promise, then 5 timeout / 6 immediate

// inside an I/O callback: setImmediate always beats setTimeout
fs.readFile(__filename, () => {
  setTimeout(() => console.log("timeout"), 0);
  setImmediate(() => console.log("immediate"));   // always first here
});` },
    followUps: [
      { q: 'Why does setImmediate beat setTimeout inside an I/O callback?', a: 'You are in the **poll** phase. The next phase is **check** (setImmediate). Timers only run when the loop comes back around, so the immediate goes first, every time.' },
      { q: 'nextTick versus promise: which is first?', a: '`process.nextTick` always runs **before** promise callbacks in the same turn (in CommonJS and ESM after the first tick).' },
      { q: 'What does await do in this model?', a: 'Code after `await` is a **promise microtask**: it runs after the current synchronous code and after any nextTick callbacks.' },
    ],
    tryIt: [
      'Tick which calls are in the script and read the computed **output order**.',
      'Switch **called from** to the I/O callback and watch **setImmediate** move ahead of **setTimeout**.',
      'Turn everything on and read the **why** under each line.',
    ],
    quiz: {
      q: 'Order of: Promise.then, process.nextTick, synchronous console.log?',
      options: ['then, nextTick, log', 'nextTick, then, log', 'log, nextTick, then', 'log, then, nextTick'],
      answer: 2,
      why: 'Synchronous code runs first, then the nextTick queue, then the promise microtask queue.',
    },
  },

  {
    id: 'node-blocking', n: 2, cat: 'runtime', icon: '🧱', title: 'Blocking the event loop (and worker threads)',
    tagline: 'One slow synchronous loop freezes every request. Heavy CPU work belongs on another thread.',
    question: 'Node is single-threaded: how does it handle many requests? What happens if a request does heavy CPU work?',
    say: "“Node runs your JavaScript on one thread, but I/O such as network, files and databases is handed to the operating system and libuv, so the thread is free while waiting. That is how one process serves thousands of connections. The weak spot is CPU-heavy synchronous code, like a huge loop, JSON parsing of a giant payload or image processing. While it runs, the event loop cannot handle any other request, so latency spikes for everyone. The fixes are to move CPU work to worker threads or a separate service or queue, split the work into chunks, or use child processes and the cluster module to use all cores.”",
    why: [
      "It checks you understand **why Node is fast** (non-blocking I/O) and **where it is not** (CPU work).",
      "It leads to **architecture questions**: worker threads, queues, cluster, when to pick another language.",
    ],
    idea: [
      "There is **one** thread running your JavaScript and the event loop. It can only do one thing at a time, but I/O is **asynchronous**: it starts the operation and moves on.",
      "A synchronous CPU task (`for` loop with 1e9 iterations, `JSON.parse` of 200 MB, `bcrypt` sync) **keeps the thread busy**. Nothing else runs: no requests, no timers, no health checks.",
      "**Worker threads** run JavaScript in separate threads with their own event loop and communicate by messages. The main thread stays free. The browser equivalent is a **Web Worker**, which is what this demo uses.",
    ],
    terms: [
      { t: 'Event loop', d: 'The loop that picks the next callback to run on the single JavaScript thread.' },
      { t: 'libuv', d: 'The C library that does async I/O and has a thread pool for some tasks (fs, dns, crypto).' },
      { t: 'Worker thread', d: 'A separate thread with its own JavaScript engine, for CPU-heavy work.' },
      { t: 'Cluster', d: 'Several Node processes sharing one port, one per CPU core.' },
    ],
    steps: [
      { t: 'Request arrives', d: 'The event loop picks up the callback and runs your handler.' },
      { t: 'Handler does async I/O', d: 'The query starts; the loop is free to handle other requests meanwhile.' },
      { t: 'Handler does heavy sync work', d: 'The thread is blocked. All other requests wait in the queue.' },
      { t: 'Move it off the thread', d: 'Send it to a worker, a queue or another service, and reply when it finishes.' },
    ],
    use: [
      '**Worker threads** for CPU work: image resize, PDF generation, encryption, big parsing.',
      '**Message queues** (BullMQ, SQS) with separate worker processes for long jobs.',
      '**Cluster / PM2 / containers** to use every core for many requests.',
      '**Chunk** unavoidable loops with `setImmediate` between chunks.',
    ],
    watch: [
      'Never use **`*Sync` methods** (`readFileSync`, `pbkdf2Sync`) inside request handlers.',
      'A **regex with catastrophic backtracking** blocks the loop too (ReDoS).',
      'Worker threads **do not share** normal objects: data is copied through messages.',
    ],
    code: { title: 'Move CPU work to a worker thread', lang: 'js', src: `// main.js
const { Worker } = require("node:worker_threads");

app.get("/report", (req, res) => {
  const worker = new Worker("./heavy.js", { workerData: { n: 1e9 } });
  worker.once("message", (result) => res.json({ result }));
  worker.once("error", (err) => res.status(500).json({ error: err.message }));
});

// heavy.js
const { parentPort, workerData } = require("node:worker_threads");
let sum = 0;
for (let i = 0; i < workerData.n; i++) sum += i;
parentPort.postMessage(sum);` },
    followUps: [
      { q: 'Is Node really single-threaded?', a: 'Your JavaScript runs on one thread, but Node uses **libuv\'s thread pool** (4 threads by default) for file system, DNS and crypto work, and the OS for network I/O.' },
      { q: 'Worker threads or cluster?', a: '**Cluster** (processes) scales **many requests** across cores. **Worker threads** speed up **one CPU-heavy task**. Use both if needed.' },
      { q: 'How do you detect a blocked event loop?', a: 'Measure **event loop lag** (`perf_hooks.monitorEventLoopDelay`) and watch p99 latency. This demo measures the same thing as the longest gap between ticks.' },
    ],
    tryIt: [
      'Watch the **tick counter**: it ticks every 50 ms. Press **Run heavy loop on the main thread** and see it freeze.',
      'Note the **longest gap between ticks**. It is the length of the block.',
      'Press **Run the same loop in a Worker**: the ticks keep going and the gap stays small.',
    ],
    quiz: {
      q: 'A request handler runs a 3 second synchronous loop. What happens to other requests?',
      options: ['They run in parallel on other threads', 'They wait until the loop ends', 'They are dropped', 'Node automatically moves the loop to a worker'],
      answer: 1,
      why: 'JavaScript runs on one thread. While the loop holds it, the event loop cannot start any other callback.',
    },
  },

  {
    id: 'node-streams', n: 3, cat: 'runtime', icon: '🚰', title: 'Streams and backpressure',
    tagline: 'Process data in chunks so memory stays flat, and slow down the producer when the consumer cannot keep up.',
    question: 'What are streams in Node.js? What is backpressure and why does it matter?',
    say: "“A stream processes data piece by piece instead of loading it all into memory, so I can read a 5 GB file or proxy a download with a small, constant amount of memory. There are readable, writable, duplex and transform streams, and I connect them with pipe or pipeline. Backpressure is what happens when the producer is faster than the consumer: data piles up in an internal buffer. Streams signal this with the highWaterMark limit and write() returning false, and the producer should pause until the drain event. pipeline handles that automatically, and it also cleans up on errors.”",
    why: [
      "Common for **file upload / download, proxy and ETL** questions: *how would you handle a 2 GB file?*",
      "Backpressure shows you understand **memory and flow control**, not only syntax.",
    ],
    idea: [
      "Without streams, `fs.readFile` loads the **whole file** into memory, which does not scale. A stream gives you **chunks** (default 64 KB for files).",
      "When a fast **readable** feeds a slow **writable** (a slow disk, a slow client), chunks accumulate in the buffer. Each stream has a **highWaterMark**: when the buffer is full `write()` returns `false` and says *stop sending*.",
      "`readable.pipe(writable)` and `stream.pipeline()` pause the source when the destination is full and resume on `drain`. **Ignoring it** makes memory grow until the process dies.",
    ],
    terms: [
      { t: 'Chunk', d: 'A piece of data flowing through the stream (a Buffer or string).' },
      { t: 'highWaterMark', d: 'The buffer size at which a stream asks the producer to pause.' },
      { t: 'Backpressure', d: 'Signal from a slow consumer telling the producer to slow down or pause.' },
      { t: 'pipeline', d: 'Connects streams, handles backpressure and destroys all of them on error.' },
    ],
    steps: [
      { t: 'Producer reads a chunk', d: 'For example from a file or an upload.' },
      { t: 'Consumer is slower', d: 'The chunk waits in the writable\'s buffer.' },
      { t: 'Buffer reaches highWaterMark', d: '`write()` returns false: stop producing.' },
      { t: 'Drain', d: 'The consumer empties the buffer, emits `drain`, and the producer resumes.' },
    ],
    use: [
      '**Large files**: `fs.createReadStream(...).pipe(res)` instead of `readFile`.',
      '**Transforms**: gzip, CSV parsing, line-by-line processing with `pipeline`.',
      'Use **`stream/promises` pipeline** with async/await for clean error handling.',
    ],
    watch: [
      '**`.pipe()` does not forward errors**: use `pipeline` so streams are destroyed on failure.',
      'Manual `write()` in a loop **without checking the return value** is the classic memory leak.',
      'Streams of **objects** need `objectMode`, and highWaterMark then counts objects, not bytes.',
    ],
    code: { title: 'pipeline gives you backpressure and cleanup', lang: 'js', src: `const { pipeline } = require("node:stream/promises");
const fs = require("node:fs");
const zlib = require("node:zlib");

await pipeline(
  fs.createReadStream("big.log"),
  zlib.createGzip(),                       // transform stream
  fs.createWriteStream("big.log.gz")
);                                           // backpressure and errors handled

// manual: respect write()'s return value
function writeAll(out, chunks) {
  let i = 0;
  (function next() {
    while (i < chunks.length) {
      if (!out.write(chunks[i++])) return out.once("drain", next);   // pause until drain
    }
    out.end();
  })();
}` },
    followUps: [
      { q: 'readFile versus createReadStream?', a: '`readFile` loads the **whole file** into memory first. A stream reads **chunks**, so memory stays small and the first bytes can be sent immediately.' },
      { q: 'What are the four stream types?', a: '**Readable** (source), **Writable** (destination), **Duplex** (both, such as a socket) and **Transform** (a duplex that changes data, such as gzip).' },
      { q: 'Why is pipeline better than pipe?', a: '`pipe` does not propagate errors or clean up the other streams. `pipeline` forwards errors, destroys every stream and supports promises.' },
    ],
    tryIt: [
      'Set the producer faster than the consumer with **backpressure off**: the buffer grows without limit.',
      'Turn **backpressure on**: the producer pauses at the high-water mark and the buffer stays bounded.',
      'Change **highWaterMark** to see how large the buffer is allowed to grow.',
    ],
    quiz: {
      q: 'write() returns false. What should the producer do?',
      options: ['Keep writing, Node queues everything', 'Stop writing until the drain event', 'Call end() immediately', 'Restart the stream'],
      answer: 1,
      why: 'false means the buffer is full. Continue only after drain, or memory grows without limit. pipeline does this for you.',
    },
  },

  {
    id: 'node-rate-limit', n: 4, cat: 'backend', icon: '🚦', title: 'Rate limiting: fixed window, sliding window, token bucket',
    tagline: 'Allow N requests per period. The algorithm decides how bursts and window edges behave.',
    question: 'How would you implement a rate limiter for an API? What algorithms are there?',
    say: "“I would limit per client, usually by user id or API key, falling back to IP. The simplest is a fixed window counter: allow N requests per minute and reset the count each minute. It is cheap but allows a double burst across the window boundary. A sliding window log or counter fixes that by looking at the last N seconds. A token bucket holds up to a maximum number of tokens that refill at a steady rate; each request spends one, which allows short bursts but enforces an average rate. In production the counters live in Redis so that all servers share them, and I return 429 Too Many Requests with a Retry-After header.”",
    why: [
      "A **very common backend design question**, and a coding exercise too.",
      "The strong answer compares **algorithms and trade-offs** and mentions **distributed state (Redis)**.",
    ],
    idea: [
      "**Fixed window:** count requests in the current minute. Simple and O(1), but 5 requests at 0:59 and 5 more at 1:00 means 10 in two seconds, double the limit.",
      "**Sliding window (log):** store request times; allow if fewer than N in the last window. Accurate but uses more memory. The counter variant approximates it with two windows.",
      "**Token bucket:** a bucket of capacity N refills at a constant rate. A request needs a token. It allows **bursts** up to capacity and a steady average. Leaky bucket is the same idea that smooths output.",
    ],
    terms: [
      { t: 'Fixed window', d: 'Count per calendar window. Cheap, but allows a 2x burst at the boundary.' },
      { t: 'Sliding window', d: 'Count requests in the last N seconds, measured from now.' },
      { t: 'Token bucket', d: 'Tokens refill at a steady rate; each request spends one.' },
      { t: '429 + Retry-After', d: 'The HTTP response telling the client it is limited and when to retry.' },
    ],
    steps: [
      { t: 'Identify the client', d: 'API key, user id, or IP address.' },
      { t: 'Load that client\'s state', d: 'Counter, timestamps or bucket, from Redis.' },
      { t: 'Decide', d: 'Allow and update the state, or reject.' },
      { t: 'Respond', d: 'Pass the request on, or send 429 with Retry-After and rate-limit headers.' },
    ],
    use: [
      '**Token bucket** for general APIs: allows bursts, simple, widely used.',
      '**Sliding window** when strict fairness matters (login attempts, SMS sending).',
      '**Redis** (`INCR` + `EXPIRE`, or a Lua script) so the limit is shared across instances.',
      'Return **`X-RateLimit-Remaining`** and **`Retry-After`** headers.',
    ],
    watch: [
      'An **in-memory counter** per server lets a client get N requests per server.',
      'Limit by **IP only** and users behind one office or NAT block each other.',
      '**Race conditions** between read and write: use atomic Redis operations.',
    ],
    code: { title: 'Token bucket in a few lines', lang: 'js', src: `class TokenBucket {
  constructor(capacity, refillPerSec) {
    this.capacity = capacity;
    this.refillPerSec = refillPerSec;
    this.tokens = capacity;
    this.last = Date.now();
  }
  allow() {
    const now = Date.now();
    this.tokens = Math.min(this.capacity, this.tokens + ((now - this.last) / 1000) * this.refillPerSec);
    this.last = now;
    if (this.tokens >= 1) { this.tokens -= 1; return true; }
    return false;
  }
}

const buckets = new Map();   // one per API key (use Redis in production)
app.use((req, res, next) => {
  const b = buckets.get(req.key) || buckets.set(req.key, new TokenBucket(5, 1)).get(req.key);
  b.allow() ? next() : res.status(429).set("Retry-After", "1").send("Too Many Requests");
});` },
    followUps: [
      { q: 'How do you rate limit across several servers?', a: 'Keep the counters in **Redis** with atomic operations (`INCR` with a TTL, or a Lua script for sliding windows or token buckets) so every server sees the same state.' },
      { q: 'Token bucket versus leaky bucket?', a: 'Token bucket **allows bursts** up to capacity. Leaky bucket **smooths** traffic to a constant outflow rate by queueing.' },
      { q: 'What status code do you return?', a: '**429 Too Many Requests**, with `Retry-After` and optionally `X-RateLimit-Limit` / `Remaining` headers.' },
    ],
    tryIt: [
      'Press **Burst x5 at the end of a window** then **x5 at the start of the next**. Fixed window allows all 10.',
      'Compare **sliding window** and **token bucket** on the same traffic.',
      'Use **+1 s / +5 s** to move time forward and watch counters reset and tokens refill.',
    ],
    quiz: {
      q: 'Limit: 5 requests per 10 s. A client sends 5 at second 9 and 5 at second 11. Which algorithm allows all 10?',
      options: ['Sliding window', 'Fixed window', 'Token bucket with capacity 5', 'None'],
      answer: 1,
      why: 'A fixed window resets at second 10, so both bursts fall in different windows. Sliding window and token bucket would reject the second burst.',
    },
  },

  {
    id: 'node-cache', n: 5, cat: 'backend', icon: '🧊', title: 'Caching: cache-aside, TTL and stale data',
    tagline: 'Check the cache first, fall back to the database, store the result with an expiry.',
    question: 'How would you add caching (for example Redis) to a Node API? How do you handle stale data?',
    say: "“I use the cache-aside pattern. On a read the app checks Redis first; on a hit it returns immediately, on a miss it reads the database, stores the result in Redis with a TTL, and returns it. On a write I update the database and then delete or update the cache key. The TTL is the safety net that guarantees stale data eventually expires. The trade-off is freshness versus load: a longer TTL means a higher hit ratio and fewer database queries but older data, so I choose it per kind of data. I also watch for cache stampedes, where many requests miss at once, and for penetration by keys that do not exist.”",
    why: [
      "Every Node backend interview has a **performance** question, and caching is the first answer.",
      "The **stale data** follow-up tests whether you know the trade-offs.",
    ],
    idea: [
      "**Cache-aside (lazy loading):** the application owns the logic. Read: cache, then DB on miss, then fill the cache. Write: update DB, then **invalidate** the key.",
      "A **TTL** (time to live) removes a key after N seconds. Short TTL: fresher but more DB load. Long TTL: fast but stale. Explicit **invalidation** on writes gives freshness without a tiny TTL.",
      "Typical problems: **stampede** (many misses at the same time, fix with locking or request coalescing), **penetration** (requests for keys that never exist, fix with negative caching or a Bloom filter) and **inconsistency** between cache and DB.",
    ],
    terms: [
      { t: 'Cache hit / miss', d: 'Found in cache (fast) or not found (go to the database).' },
      { t: 'TTL', d: 'Time to live: how long a cached value stays valid.' },
      { t: 'Invalidation', d: 'Deleting or updating cached data when the source changes.' },
      { t: 'Cache stampede', d: 'Many requests miss at once and all hit the database together.' },
    ],
    steps: [
      { t: 'Request arrives', d: 'Build the cache key, for example `product:42`.' },
      { t: 'Check the cache', d: 'Hit: return it. Miss: continue.' },
      { t: 'Read the database', d: 'Slow path. Then `SET key value EX ttl` in the cache.' },
      { t: 'On write', d: 'Update the database, then `DEL key` so the next read refills it.' },
    ],
    use: [
      'Cache **read-heavy, slow-to-compute, rarely changing** data: product pages, config, user profiles.',
      'Set a **TTL on everything** and add **jitter** so keys do not all expire together.',
      '**Invalidate on write** for data that must be fresh.',
      'Track the **hit ratio**: a low one means the cache is not helping.',
    ],
    watch: [
      'Cache **after** the database commit, or a failed transaction leaves wrong data cached.',
      'Do not cache **personalised or private** data under a shared key.',
      '**Stampedes** on a hot key expiring: use a lock, or refresh in the background.',
    ],
    code: { title: 'Cache-aside with Redis', lang: 'js', src: `async function getProduct(id) {
  const key = "product:" + id;
  const cached = await redis.get(key);
  if (cached) return JSON.parse(cached);              // hit

  const product = await db.products.findById(id);     // miss: slow path
  if (product) await redis.set(key, JSON.stringify(product), "EX", 60);   // TTL 60 s
  return product;
}

async function updateProduct(id, data) {
  const product = await db.products.update(id, data);
  await redis.del("product:" + id);                   // invalidate on write
  return product;
}` },
    followUps: [
      { q: 'Cache-aside, write-through and write-back?', a: '**Cache-aside:** app manages the cache. **Write-through:** every write goes to cache and DB together. **Write-back:** write to the cache first and flush to the DB later (fast, but risk of loss).' },
      { q: 'What is a cache stampede and how do you stop it?', a: 'A hot key expires and hundreds of requests all miss and query the database at once. Use a **lock / single-flight**, early refresh, or random TTL jitter.' },
      { q: 'How do you choose a TTL?', a: 'By how long the data can be stale without harm: seconds for prices and stock, minutes for listings, hours for rarely changing content. Add invalidation on writes for correctness.' },
    ],
    tryIt: [
      'Press **Read product** repeatedly: the first is a **miss** (slow), the next are **hits** (fast).',
      'Press **Update price in DB** with **invalidate on write off**: the cache keeps serving the **old** price until the TTL ends.',
      'Turn **invalidate on write** on and update again: the next read is fresh.',
    ],
    quiz: {
      q: 'In cache-aside, what should happen to the cached key when the database row is updated?',
      options: ['Nothing, TTL will handle it always', 'It is deleted (or updated) so the next read refills it', 'The whole cache is flushed', 'The client must refresh the page'],
      answer: 1,
      why: 'Invalidating on write keeps data fresh. The TTL is only a safety net in case an invalidation is missed.',
    },
  },
];
