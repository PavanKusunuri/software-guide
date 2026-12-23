export const OPTIMIZATION = [
  {
    id: 'api-latency', n: 41, icon: '🚀', title: 'API response time',
    tagline: 'Find where the milliseconds go before you optimise anything.',
    problem: "“The API is slow.” The team adds Redis, doubles the servers and rewrites a loop. It is still slow, because 80% of the time was one unindexed query that nobody measured.",
    idea: [
      "A response time is a **sum of parts**: network, waiting for a free worker or database connection, your code, database queries, calls to other services and sending the payload. Optimising helps only as much as that part weighs, so **measure first** with tracing (lesson 29) or even a `Server-Timing` header.",
      "Look at **percentiles**, not averages. **p50** is the typical request; **p99** is the slowest 1 in 100. An average of 80 ms can hide a p99 of 3 s, and a page that makes 20 API calls hits at least one p99 call about 18% of the time.",
      "Set a **latency budget** (for example p95 under 300 ms), find the biggest slice, fix it, measure again. The usual order of wins: fix queries (indexes, N+1), stop doing slow work on the request path, run independent calls in parallel, cache, shrink the payload, and only then add hardware.",
    ],
    steps: [
      { t: 'Measure', d: 'Record p50, p95 and p99 per endpoint, in production.' },
      { t: 'Break down', d: 'Trace one slow request and list the time spent in each part.' },
      { t: 'Fix the biggest slice', d: 'One change at a time, so you know what worked.' },
      { t: 'Guard it', d: 'Alert on the budget and load-test before release (lessons 18 and 19).' },
    ],
    tryIt: ['Turn on only “Compress the response”: how much did you gain?', 'Now turn on only “Add the missing index”. Compare.', 'Get the total under 200 ms with as few fixes as you can.'],
    terms: [
      { t: 'p95 / p99', d: '95% (or 99%) of requests are faster than this number.' },
      { t: 'Latency budget', d: 'The agreed maximum time for a request, split between its parts.' },
      { t: 'Bottleneck', d: 'The part that dominates the total. Speeding up anything else barely helps.' },
    ],
    use: ['Before any performance work.', 'When you design a new endpoint that users wait on.'],
    watch: ['Averages hide the slow tail.', 'A fast laptop with 100 rows says nothing about production with 10 million.', 'Do not optimise an endpoint nobody calls.'],
    code: { title: 'Show the breakdown in the browser dev tools', lang: 'js', src: `app.get('/orders/:id', async (req, res) => {
  const t0 = performance.now();
  const order = await db.getOrder(req.params.id);
  const t1 = performance.now();
  const shipping = await shippingApi.status(order.id);
  const t2 = performance.now();

  res.set('Server-Timing',
    \`db;dur=\${(t1 - t0).toFixed(1)}, shipping;dur=\${(t2 - t1).toFixed(1)}\`);
  res.json({ ...order, shipping });
});` },
    real: 'APM tools such as Datadog, New Relic and OpenTelemetry backends show this breakdown per request and the percentiles per endpoint.',
    quiz: { q: 'A request takes 900 ms: 700 ms in one database query, 100 ms in code, 100 ms sending JSON. What should you do first?', options: ['Compress the response', 'Add more API servers', 'Fix the query', 'Rewrite the code in a faster language'], answer: 2, why: 'The query is most of the total. Everything else together can save at most 200 ms.' },
  },
  {
    id: 'n-plus-one', n: 42, icon: '🔁', title: 'N+1 queries + batching',
    tagline: 'One query for the list, then one more for every row.',
    problem: "A page lists 50 orders with each customer’s name. Each query takes 2 ms, so it looks fine, yet the endpoint sends 51 of them one after another. With 500 orders it sends 501.",
    idea: [
      "The **N+1 problem**: one query loads N rows, then the code runs one more query **per row** to fetch related data. The cost is mostly the **round trips**, so each query looks fast in the database log while the request is slow.",
      "Fix it by asking once: a **JOIN**, or a second **batch** query with `WHERE id IN (...)`. ORMs call this *eager loading*. GraphQL servers commonly use a **DataLoader** that collects the ids requested in one tick and fetches them together.",
      "Batching applies beyond the database: offer bulk endpoints, use Redis `MGET` or pipelining, and insert many rows in one statement. While there, select only the columns you need instead of `SELECT *`.",
    ],
    steps: [
      { t: 'Spot it', d: 'Log the number of queries per request; it grows with the page size.' },
      { t: 'Collect ids', d: 'Gather the foreign keys from the first result.' },
      { t: 'Fetch once', d: 'One IN query or a JOIN.' },
      { t: 'Stitch', d: 'Match the rows in memory using a map.' },
    ],
    tryIt: ['Raise the row count to 500 in “One per row”.', 'Switch to “Batch” and watch the query count.', 'Increase the round-trip time: which strategy suffers?'],
    terms: [
      { t: 'Round trip', d: 'Send a query, wait for the answer. Paid once per query.' },
      { t: 'Eager loading', d: 'Telling the ORM to fetch related rows up front.' },
      { t: 'DataLoader', d: 'A helper that batches and de-duplicates lookups within one request.' },
    ],
    use: ['Any list that shows related data.', 'GraphQL resolvers and ORM-heavy code.'],
    watch: ['ORM lazy loading hides the loop.', 'A huge JOIN can duplicate data; two queries may be better.', 'Cap the size of IN lists and pages (lesson 13).'],
    code: { title: 'From N+1 to two queries', lang: 'js', src: `// N+1: one query per order
for (const o of orders) {
  o.customer = await db.query('SELECT id, name FROM customers WHERE id = $1', [o.customerId]);
}

// Batched: one query for all of them
const ids = [...new Set(orders.map((o) => o.customerId))];
const { rows } = await db.query('SELECT id, name FROM customers WHERE id = ANY($1)', [ids]);
const byId = new Map(rows.map((c) => [c.id, c]));
orders.forEach((o) => { o.customer = byId.get(o.customerId); });` },
    real: 'Rails `includes`, Django `select_related` / `prefetch_related` and Prisma `include` all exist to avoid this.',
    quiz: { q: 'An endpoint runs 1 query for 100 posts, then 1 query per post for its author. How many queries, and what is the fix?', options: ['100; add more servers', '101; batch the authors into one query', '2; nothing to fix', '101; add a bigger connection pool'], answer: 1, why: '1 + 100 = 101. Loading all authors with one IN query brings it to 2.' },
  },
  {
    id: 'parallel-async', n: 43, icon: '🔀', title: 'Parallel calls + background work',
    tagline: 'Don’t wait in a line, and don’t make the user wait for chores.',
    problem: "Checkout calls user, stock and price services one after another, then sends a receipt email and updates analytics before answering. The user waits for all five.",
    idea: [
      "Calls that do not depend on each other should run **in parallel**. The wait becomes the **slowest** call instead of the **sum** of all of them.",
      "Work the user does not need in the response (emails, thumbnails, analytics, webhooks) belongs in a **background job**. Save what matters, put a message on a queue (lesson 08) and reply. Long tasks can return `202 Accepted` with a status URL.",
      "Parallel is not free: it uses more connections at once, and the slowest dependency still sets the pace. Give every call a **timeout** (lesson 16) and decide what you return if an optional one fails.",
    ],
    steps: [
      { t: 'Map dependencies', d: 'Which calls need another call’s result?' },
      { t: 'Run the rest together', d: 'Promise.all, goroutines or CompletableFuture.' },
      { t: 'Defer chores', d: 'Queue anything the response does not contain.' },
      { t: 'Bound it', d: 'Timeouts, a concurrency limit and fallbacks.' },
    ],
    tryIt: ['Switch on “Parallel” only and read the total.', 'Now also move email and analytics to a queue.', 'Make the price service slow: which fix no longer helps with it?'],
    terms: [
      { t: 'Fan-out', d: 'One request calling several services at once.' },
      { t: 'Critical path', d: 'The chain of work the response actually has to wait for.' },
      { t: 'Fire and forget', d: 'Starting work without tracking it. It is lost if the process dies; prefer a durable queue.' },
    ],
    use: ['Pages that combine several data sources.', 'Side effects after a write.'],
    watch: ['Unbounded parallelism can exhaust a connection pool (lesson 11).', 'Background jobs may run twice, so make them idempotent (lesson 25).', 'Calls in one database transaction cannot simply be parallelised.'],
    code: { title: 'Parallel reads, queued side effects', lang: 'js', src: `const [user, stock, price] = await Promise.all([
  users.get(userId),
  inventory.check(sku),
  pricing.quote(sku),
]);

const order = await db.createOrder({ user, sku, price });
await queue.publish('order.created', { orderId: order.id }); // email, analytics
res.status(201).json(order);` },
    real: 'Job systems such as Sidekiq, Celery and BullMQ, and queues such as SQS, take slow side effects off the request path.',
    quiz: { q: 'Three independent calls take 100, 200 and 300 ms. Roughly how long if run in parallel?', options: ['600 ms', '300 ms', '200 ms', '100 ms'], answer: 1, why: 'You wait only for the slowest one.' },
  },
  {
    id: 'compression', n: 44, icon: '🗜️', title: 'Smaller responses',
    tagline: 'Send fewer bytes over fewer new connections.',
    problem: "The list endpoint returns 2 MB of JSON with 40 fields per item, of which the mobile app shows 4. On a slow network users stare at a spinner while your server logs say 30 ms.",
    idea: [
      "Send less: **paginate** (lesson 13), return only the fields the client needs, and drop nulls and nested objects nobody reads.",
      "Compress text with **gzip** or **Brotli**. JSON repeats its keys, so it often shrinks by 70–90%. Images and video are already compressed, so skip them, and skip very small responses where the overhead is not worth it.",
      "Reuse connections. **Keep-alive** avoids a new TCP and TLS handshake per request, and **HTTP/2** or **HTTP/3** run many requests over one connection. Binary formats such as Protocol Buffers (gRPC) help for heavy service-to-service traffic.",
    ],
    steps: [
      { t: 'Weigh it', d: 'Check the response size in the network tab.' },
      { t: 'Trim', d: 'Page it and select fields.' },
      { t: 'Compress', d: 'The client sends Accept-Encoding; the server or proxy encodes.' },
      { t: 'Reuse', d: 'Keep connections open on both client and server.' },
    ],
    tryIt: ['On slow 3G-like bandwidth, toggle compression.', 'Trim the fields too and compare.', 'Go to fast fibre: does size still matter as much?'],
    terms: [
      { t: 'Content-Encoding', d: 'The header saying how the body was compressed.' },
      { t: 'Over-fetching', d: 'Returning far more data than the client uses.' },
      { t: 'Keep-alive', d: 'Reusing one connection for many requests.' },
    ],
    use: ['JSON, HTML, CSS and JavaScript above about 1 KB.', 'Mobile and cross-region clients.'],
    watch: ['Compression costs CPU; use a moderate level for dynamic responses.', 'Compressing secrets together with attacker-controlled text can leak them (BREACH).', 'Do it once, at the proxy or CDN if you have one.'],
    code: { title: 'Compression and field selection', lang: 'js', src: `import compression from 'compression';
app.use(compression({ threshold: 1024 }));   // skip tiny responses

const ALLOWED = ['id', 'name', 'price', 'thumb'];
app.get('/products', async (req, res) => {
  const asked = String(req.query.fields ?? '').split(',').filter((f) => ALLOWED.includes(f));
  const rows = await db.products({ columns: asked.length ? asked : ALLOWED, limit: 20 });
  res.json(rows);
});` },
    real: 'Nginx, Cloudflare and other CDNs can compress for you; gRPC uses HTTP/2 and Protocol Buffers by default.',
    quiz: { q: 'Which response benefits most from gzip or Brotli?', options: ['A JPEG photo', 'A 500 KB JSON list', 'An MP4 video', 'A 100-byte status reply'], answer: 1, why: 'Large repetitive text compresses very well. Media is already compressed and tiny replies gain nothing.' },
  },
  {
    id: 'http-caching', n: 45, icon: '🏷️', title: 'HTTP caching + ETags',
    tagline: 'The fastest request is the one that never reaches you.',
    problem: "Every app launch downloads the same category list, which changes twice a week. Your server builds and sends it millions of times.",
    idea: [
      "`Cache-Control` tells browsers and CDNs how long a response stays fresh. `max-age=60` means reuse it for a minute without asking. `private` keeps per-user data out of shared caches; `no-store` forbids saving it.",
      "After it goes stale, the client can **revalidate**: it sends the `ETag` it has in `If-None-Match`. If nothing changed you reply **304 Not Modified** with no body. You save bandwidth, and also server work if you can compare versions without rebuilding the response.",
      "`stale-while-revalidate` serves the old copy instantly and refreshes it in the background. For caches on your side of the network, see Redis (lesson 06) and CDNs (lesson 05).",
    ],
    steps: [
      { t: 'Classify', d: 'Public or per-user? How stale may it be?' },
      { t: 'Set headers', d: 'Cache-Control plus an ETag or version.' },
      { t: 'Reuse', d: 'While fresh, no request is sent at all.' },
      { t: 'Revalidate', d: 'When stale, a matching ETag gets a small 304.' },
    ],
    tryIt: ['Request twice with max-age 0: what comes back the second time?', 'Set max-age 30 and request again within 30 s.', 'Change the data while it is still fresh: what does the client see?'],
    terms: [
      { t: 'ETag', d: 'A version tag for one representation of a resource.' },
      { t: '304', d: '“Your copy is still good” with an empty body.' },
      { t: 'Freshness', d: 'How long a cached copy may be used without asking.' },
    ],
    use: ['Catalogues, config, profiles, reference data.', 'Static files with a hash in the name: cache for a year.'],
    watch: ['Never let a shared cache store private data.', 'Long max-age cannot be recalled from browsers.', 'Get Vary right, or one user’s variant is served to another.'],
    code: { title: 'ETag from a row version', lang: 'js', src: `app.get('/categories', async (req, res) => {
  const version = await db.categoriesVersion();      // cheap lookup
  const etag = \`"cat-\${version}"\`;
  res.set({ ETag: etag, 'Cache-Control': 'public, max-age=60, stale-while-revalidate=300' });

  if (req.get('If-None-Match') === etag) return res.status(304).end();
  res.json(await db.categories());                   // expensive part skipped on 304
});` },
    real: 'The GitHub REST API returns ETags, and authorised conditional requests answered with 304 do not count against its primary rate limit.',
    quiz: { q: 'The client sends If-None-Match with the current ETag. What should the server return?', options: ['200 with the full body', '304 with no body', '404', '500'], answer: 1, why: 'The client’s copy is current, so there is nothing to send.' },
  },
  {
    id: 'cache-stampede', n: 46, icon: '🐘', title: 'Cache stampede',
    tagline: 'One popular key expires and everyone hits the database at once.',
    problem: "The home-page cache entry expires. In the 500 ms it takes to rebuild it, a thousand requests all see a miss and all run the same heavy query. The database falls over.",
    idea: [
      "A **stampede** (or thundering herd) happens when many requests miss the same key together. The more popular the key and the slower the rebuild, the worse it is.",
      "**Single-flight** (request coalescing): the first miss rebuilds, the others wait for that result. Across many servers you need a short **lock** in the shared cache.",
      "**Serve stale while revalidating**: keep the old value a while longer and let one worker refresh it, so nobody waits. Also add **random jitter** to expiry times so keys do not all expire together, and pre-warm the hottest ones.",
    ],
    steps: [
      { t: 'Miss', d: 'The popular key is expired.' },
      { t: 'Elect one', d: 'A lock or in-process promise picks the rebuilder.' },
      { t: 'Others wait or take stale', d: 'No duplicate queries.' },
      { t: 'Store', d: 'Write the new value with a jittered TTL.' },
    ],
    tryIt: ['With no protection, raise traffic to 5,000 requests per second.', 'Switch to single-flight: how many queries now?', 'Switch to stale-while-revalidate and look at the waiting requests.'],
    terms: [
      { t: 'TTL jitter', d: 'A random extra on the expiry time.' },
      { t: 'Single-flight', d: 'Only one identical piece of work runs at a time.' },
      { t: 'Soft TTL', d: 'After it, refresh; keep serving the old value until the hard TTL.' },
    ],
    use: ['Hot keys that are expensive to rebuild.', 'After deploys or cache restarts.'],
    watch: ['A lock needs an expiry, or a crashed rebuilder blocks everyone.', 'Stale data must be acceptable for that endpoint.', 'Single-flight in memory only protects one server.'],
    code: { title: 'Single-flight inside one process', lang: 'js', src: `const inFlight = new Map();

async function getCached(key, load, ttl = 60) {
  const hit = await cache.get(key);
  if (hit !== null) return JSON.parse(hit);

  if (!inFlight.has(key)) {
    inFlight.set(key, load()
      .then(async (v) => {
        const jitter = Math.floor(Math.random() * ttl * 0.1);
        await cache.set(key, JSON.stringify(v), { EX: ttl + jitter });
        return v;
      })
      .finally(() => inFlight.delete(key)));
  }
  return inFlight.get(key);
}` },
    real: 'Go ships a `singleflight` package, and Nginx has `proxy_cache_lock` and `proxy_cache_use_stale` for the same problem.',
    quiz: { q: 'What does request coalescing do on a cache miss?', options: ['Sends every request to the database', 'Lets one request rebuild while the rest share its result', 'Deletes the key', 'Adds more cache servers'], answer: 1, why: 'Identical concurrent work is done once.' },
  },
  {
    id: 'node-performance', n: 47, icon: '🟢', title: 'Node.js optimization',
    tagline: 'Never block the event loop.',
    problem: "One endpoint builds a large report in plain JavaScript for 300 ms. While it runs, every other request on that process, even a tiny health check, has to wait.",
    idea: [
      "Node runs your JavaScript on **one thread**, the event loop. It is excellent at waiting for I/O, but any long synchronous work stalls everyone. Avoid `readFileSync`, the `*Sync` crypto calls and huge `JSON.parse` in request handlers.",
      "Move CPU-heavy work to **worker threads** or a job queue. Use **all the cores** by running one process per core (cluster, PM2 or several containers). File system, DNS lookup, some crypto and zlib share a small **libuv thread pool** (4 by default, set with `UV_THREADPOOL_SIZE`).",
      "Then the everyday wins: `await` independent calls with `Promise.all`, **stream** large files and result sets instead of loading them into memory, reuse database and HTTP connections, log with an asynchronous logger such as **pino**, and set `NODE_ENV=production`.",
    ],
    steps: [
      { t: 'Watch the loop', d: 'Measure event loop delay; a high value means something blocks.' },
      { t: 'Profile', d: 'Use `node --cpu-prof` or a flame graph to find the hot function.' },
      { t: 'Offload', d: 'Worker threads or a queue for CPU work.' },
      { t: 'Scale across cores', d: 'One process per core, all of them stateless.' },
    ],
    tryIt: ['Keep the work on the main thread and raise it to 500 ms: what does a tiny request wait?', 'Raise heavy requests per second until the loop cannot keep up.', 'Switch to worker threads.'],
    terms: [
      { t: 'Event loop', d: 'The single thread that runs your callbacks one at a time.' },
      { t: 'Worker thread', d: 'A separate JavaScript thread for CPU-heavy tasks.' },
      { t: 'Backpressure', d: 'A stream slowing the producer when the consumer cannot keep up.' },
    ],
    use: ['Express, Fastify and NestJS APIs.', 'I/O-heavy services with many concurrent requests.'],
    watch: ['`async` does not make CPU work non-blocking.', 'Start workers once and reuse them in a pool; starting one per request is costly.', 'In-memory caches and sessions are not shared between processes.'],
    code: { title: 'Measure loop delay, offload CPU work', lang: 'js', src: `import { monitorEventLoopDelay } from 'node:perf_hooks';
import Piscina from 'piscina';            // worker thread pool

const loop = monitorEventLoopDelay();
loop.enable();
setInterval(() => {
  console.log('loop delay p99 ms', loop.percentile(99) / 1e6);
  loop.reset();
}, 10_000);

const pool = new Piscina({ filename: new URL('./report.worker.js', import.meta.url).href });
app.get('/report/:id', async (req, res) => {
  res.json(await pool.run({ id: req.params.id }));   // loop stays free
});` },
    real: 'Piscina is a widely used worker pool, and Fastify speeds up JSON output when you declare a response schema.',
    quiz: { q: 'A handler runs a 400 ms synchronous loop inside an async function. What happens?', options: ['Other requests continue because it is async', 'Other requests on that process wait', 'Node starts a new thread automatically', 'Only the database waits'], answer: 1, why: 'Synchronous code holds the event loop whether or not the function is marked async.' },
  },
  {
    id: 'django-performance', n: 48, icon: '🎸', title: 'Django optimization',
    tagline: 'Most slow Django pages are too many queries.',
    problem: "A list of 50 posts shows each author, tags and comment count. The view looks like five lines of Python and quietly runs 151 queries.",
    idea: [
      "The ORM loads related objects **lazily**. Use `select_related` for foreign keys (a JOIN), `prefetch_related` for many-to-many and reverse relations (one extra query), and `annotate(Count(...))` instead of counting in a loop. In Django REST Framework, set these on the view’s queryset, or nested serializers will cause N+1.",
      "Ask for less: `values()` or `only()` for a few columns, `exists()` to test for rows, `bulk_create` and `bulk_update` for many writes, `iterator()` for large exports, and add indexes in `Meta.indexes`.",
      "Around the ORM: reuse connections with `CONN_MAX_AGE` or a pool, cache with the built-in Redis backend (`cache_page` or the low-level API), send slow jobs to **Celery**, and in production run `DEBUG = False` behind Gunicorn or an ASGI server with several workers.",
    ],
    steps: [
      { t: 'Count queries', d: 'django-debug-toolbar or `assertNumQueries` in tests.' },
      { t: 'Preload relations', d: 'select_related and prefetch_related.' },
      { t: 'Trim and index', d: 'Fetch needed columns; check slow queries with `explain()`.' },
      { t: 'Cache and defer', d: 'Cache hot reads; queue slow side effects.' },
    ],
    tryIt: ['With everything off and 50 posts, count the queries.', 'Turn the three fixes on one at a time.', 'Raise the posts to 200: which setup stays flat?'],
    terms: [
      { t: 'Lazy QuerySet', d: 'The query runs only when the data is used.' },
      { t: 'select_related', d: 'Fetch a foreign-key object in the same query with a JOIN.' },
      { t: 'prefetch_related', d: 'Fetch many related rows in a second query and join in Python.' },
    ],
    use: ['Django views, templates, admin and DRF serializers.', 'Any page that lists related data.'],
    watch: ['`filter()` on a prefetched relation queries again; use `Prefetch(...)`.', '`cache_page` on per-user pages can serve the wrong person’s data if set up carelessly.', 'Long `CONN_MAX_AGE` with many workers can exhaust database connections.'],
    code: { title: 'One view, two queries instead of 151', lang: 'python', src: `def post_list(request):
    posts = (Post.objects
             .select_related('author')              # JOIN
             .prefetch_related('tags')              # 1 extra query
             .annotate(comment_count=Count('comments'))
             .order_by('-created_at')[:50])
    return render(request, 'posts.html', {'posts': posts})

# settings.py
DATABASES['default']['CONN_MAX_AGE'] = 60
CACHES = {'default': {
    'BACKEND': 'django.core.cache.backends.redis.RedisCache',
    'LOCATION': 'redis://127.0.0.1:6379',
}}` },
    real: '`select_related`, `prefetch_related` and the Redis cache backend ship with Django itself.',
    quiz: { q: 'You show each book’s author (a ForeignKey) in a list. What removes the N+1?', options: ['prefetch_related only', 'select_related("author")', 'DEBUG = False', 'More Gunicorn workers'], answer: 1, why: 'A foreign key can be joined into the first query.' },
  },
  {
    id: 'fastapi-performance', n: 49, icon: '⚡', title: 'FastAPI optimization',
    tagline: '`async def` is only fast if nothing inside it blocks.',
    problem: "An `async def` endpoint calls a normal, blocking database library. Under load the requests run one after another, and the service is slower than if it had never used async.",
    idea: [
      "With `async def`, the code runs on the **event loop**: use async libraries (`httpx.AsyncClient`, `asyncpg`, async SQLAlchemy) and `await` them. With plain `def`, FastAPI runs the function in a **thread pool** (40 threads by default), which is the right choice for blocking libraries.",
      "Create clients and connection pools **once** at startup with `lifespan`, not on every request. Run independent calls with `asyncio.gather`. Select and paginate in the query; a response model then keeps extra fields out of the reply.",
      "Use `BackgroundTasks` for small follow-ups and a real queue (Celery, ARQ) for heavy or must-not-lose work. Run several worker processes to use all cores, install `uvicorn[standard]` for the faster loop and parser, and add `GZipMiddleware` for large JSON.",
    ],
    steps: [
      { t: 'Choose def or async def', d: 'Based on whether the libraries can be awaited.' },
      { t: 'Share pools', d: 'Open them at startup, close them at shutdown.' },
      { t: 'Fan out', d: 'gather independent calls, with timeouts.' },
      { t: 'Add workers', d: 'Size them by cores, then load-test.' },
    ],
    tryIt: ['Choose “async + blocking” with 100 concurrent requests.', 'Switch to plain def and see the thread pool limit.', 'Switch to async + await.'],
    terms: [
      { t: 'ASGI', d: 'The async interface between Python web apps and servers such as Uvicorn.' },
      { t: 'Thread pool', d: 'Threads that run blocking functions so the loop stays free.' },
      { t: 'Lifespan', d: 'Code that runs once at startup and shutdown.' },
    ],
    use: ['I/O-heavy APIs and services that call several others.', 'Model-serving front ends, with the heavy inference in separate workers.'],
    watch: ['`time.sleep` or `requests.get` inside `async def` stalls every request.', 'More threads or workers also need more database connections.', 'CPU-heavy work needs processes or a queue, not async.'],
    code: { title: 'Shared pools and parallel calls', lang: 'python', src: `@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.http = httpx.AsyncClient(timeout=2.0)
    app.state.db = await asyncpg.create_pool(DSN, max_size=10)
    yield
    await app.state.http.aclose()
    await app.state.db.close()

app = FastAPI(lifespan=lifespan)

@app.get('/users/{uid}')
async def profile(uid: int, request: Request):
    s = request.app.state
    user, orders = await asyncio.gather(
        s.db.fetchrow('SELECT id, name FROM users WHERE id = $1', uid),
        s.http.get(f'{ORDERS_URL}/users/{uid}/orders'),
    )
    if user is None:
        raise HTTPException(404)
    return {'name': user['name'], 'orders': orders.json()}

# run: uvicorn main:app --workers 4` },
    real: 'The FastAPI documentation explains the difference between `def` and `async def` path operations in its concurrency guide.',
    quiz: { q: 'You must use a blocking database library. How should you declare the endpoint?', options: ['async def and call it directly', 'def, so it runs in the thread pool', 'async def with time.sleep', 'It cannot be used'], answer: 1, why: 'A plain def keeps the blocking call off the event loop.' },
  },
];
