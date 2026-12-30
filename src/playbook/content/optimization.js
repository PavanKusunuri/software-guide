export const OPTIMIZATION = [
  {
    id: 'api-latency', n: 112, icon: '🚀', title: 'API response time',
    tagline: 'Find where the milliseconds go before you optimise anything.',
    problem: "“The API is slow.” The team adds Redis, doubles the servers and rewrites a loop. It is still slow, because 80% of the time was one unindexed query that nobody measured.",
    idea: [
      "A response time is a **sum of parts**: network, waiting for a free worker or database connection, your code, database queries, calls to other services and sending the payload. Optimising helps only as much as that part weighs, so **measure first** with tracing (lesson 28) or even a `Server-Timing` header.",
      "Look at **percentiles**, not averages. **p50** is the typical request; **p99** is the slowest 1 in 100. An average of 80 ms can hide a p99 of 3 s, and a page that makes 20 API calls hits at least one p99 call about 18% of the time (if the calls are independent: 1 − 0.99²⁰).",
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
    quiz: { q: 'A request takes 900 ms: 700 ms in one database query, 100 ms in code, 100 ms sending JSON. What should you do first?', options: ['Fix the query', 'Run the code in a worker thread', 'Add more API servers'], answer: 0, why: 'The query is most of the total. Everything else together can save at most 200 ms.', notes: ['', 'The code takes 100 ms, so you save at most that.', 'That helps with many requests. One request would still take 900 ms.'] },
  },
  {
    id: 'parallel-async', n: 113, icon: '🔀', title: 'Parallel calls + background work',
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
    watch: ['Unbounded parallelism can exhaust a connection pool (lesson 10).', 'Background jobs may run twice, so make them idempotent (lesson 25).', 'Calls in one database transaction cannot simply be parallelised.'],
    code: { title: 'Parallel reads, queued side effects', lang: 'js', src: `const [user, stock, price] = await Promise.all([
  users.get(userId),
  inventory.check(sku),
  pricing.quote(sku),
]);

const order = await db.createOrder({ user, sku, price });
// email, analytics. A crash right here loses the event: see the outbox, lesson 49
await queue.publish('order.created', { orderId: order.id });
res.status(201).json(order);` },
    real: 'Job systems such as Sidekiq, Celery and BullMQ, and queues such as SQS, take slow side effects off the request path.',
    quiz: { q: 'Three independent calls take 100, 200 and 300 ms. Roughly how long if run in parallel?', options: ['300 ms', '600 ms', '200 ms'], answer: 0, why: 'You wait only for the slowest one.', notes: ['', 'That is the time when they run one after another.', 'That is the average. You still have to wait for the slowest one.'] },
  },
  {
    id: 'compression', n: 114, icon: '🗜️', title: 'Smaller responses',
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
    quiz: { q: 'Which response benefits most from gzip or Brotli?', options: ['A 500 KB JSON list', 'A 2 MB JPEG photo', 'A 100-byte JSON status reply'], answer: 0, why: 'Large repetitive text compresses very well. Media is already compressed and tiny replies gain nothing.', notes: ['', 'JPEG is already compressed, so gzip saves almost nothing.', 'The compression overhead can make it bigger, and it fits in one packet anyway.'] },
  },
  {
    id: 'http-caching', n: 115, icon: '🏷️', title: 'HTTP caching + ETags',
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
    quiz: { q: 'The client sends If-None-Match with the current ETag. What should the server return?', options: ['304 with no body', '200 with the full body, so the client can compare', '204 with no body'], answer: 0, why: 'The client’s copy is current, so there is nothing to send.', notes: ['', 'The server has already compared the ETags. Sending the body wastes bandwidth.', '204 means there is no content. 304 tells the client to use its copy.'] },
  },
  {
    id: 'node-performance', n: 116, icon: '🟢', title: 'Node.js optimization',
    tagline: 'Never block the event loop.',
    problem: "One endpoint builds a large report in plain JavaScript for 300 ms. While it runs, every other request on that process, even a tiny health check, has to wait.",
    idea: [
      "Node runs your JavaScript on **one thread**, the event loop. It is excellent at waiting for I/O, but any long synchronous work stalls everyone. Avoid `readFileSync`, the `*Sync` crypto calls and huge `JSON.parse` in request handlers.",
      "Move CPU-heavy work to **worker threads** or a job queue. Use **all the cores** by running one process per core (cluster, PM2 or several containers). File system, DNS lookup, some crypto and zlib share a small **libuv thread pool** (4 by default, set with `UV_THREADPOOL_SIZE`).",
      "Then the everyday wins: `await` independent calls with `Promise.all`, **stream** large files and result sets instead of loading them into memory, reuse database and HTTP connections, log with a low-overhead logger such as **pino**, and set `NODE_ENV=production`.",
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
    quiz: { q: 'A handler runs a 400 ms synchronous loop inside an async function. What happens?', options: ['Every other request on that process waits', 'Other requests continue, because async moves the loop off the main thread', 'Other requests continue, because the loop pauses at each iteration'], answer: 0, why: 'Synchronous code holds the event loop whether or not the function is marked async.', notes: ['', 'async does not create a thread. The code runs on the event loop.', 'Only an await gives control back. A plain loop never pauses.'] },
  },
  {
    id: 'django-performance', n: 117, icon: '🎸', title: 'Django optimization',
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
    quiz: { q: 'You show each book’s author (a ForeignKey) in a list. What removes the N+1?', options: ['select_related("author")', 'prefetch_related("book_set") on the authors', 'only("title", "author") on the books'], answer: 0, why: 'A foreign key can be joined into the first query.', notes: ['', 'That goes from authors to books. This list starts from books.', 'It limits the columns, but each author\'s name still needs its own query.'] },
  },
  {
    id: 'fastapi-performance', n: 118, icon: '⚡', title: 'FastAPI optimization',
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
    quiz: { q: 'You must use a blocking database library. How should you declare the endpoint?', options: ['def, so it runs in the thread pool', 'async def, calling the library directly', 'async def, with await in front of the library call'], answer: 0, why: 'A plain def keeps the blocking call off the event loop.', notes: ['', 'The blocking call stops the event loop, so all other requests wait.', 'You cannot await a normal function, and the call blocks before await matters.'] },
  },
];
