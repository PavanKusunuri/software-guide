export const BE_CATS = {
  http: { label: 'HTTP & APIs', icon: '🔌', color: '#4cc9f0', blurb: 'The contract between client and server, and how to design it well.' },
  data: { label: 'SQL & data', icon: '🗄️', color: '#3ddc84', blurb: 'Queries, transactions, schema design and choosing a store.' },
  delivery: { label: 'Delivery & systems', icon: '📦', color: '#ff7a59', blurb: 'Git, containers, CI/CD, networking and concurrency basics.' },
};

export const BACKEND = [
  {
    id: 'http-essentials', n: 1, cat: 'http', icon: '📡', title: 'HTTP essentials',
    tagline: 'Methods, status codes, headers and why idempotency matters.',
    problem: 'Every backend interview starts here. Misusing status codes or methods signals shaky fundamentals, and idempotency underpins safe retries.',
    idea: [
      '**Methods**: `GET` read (safe, idempotent, cacheable), `POST` create/non-idempotent action, `PUT` replace (idempotent), `PATCH` partial update, `DELETE` remove (idempotent). **Safe** means no state change; **idempotent** means repeating it has the same effect as once.',
      '**Status classes**: 2xx success (`200`, `201 Created`, `204 No Content`), 3xx redirect (`301`, `302`, `304 Not Modified`), 4xx client error (`400` bad input, `401` not authenticated, `403` not allowed, `404`, `409` conflict, `422` validation, `429` rate-limited), 5xx server error (`500`, `502`, `503`, `504`).',
      'Key headers: `Content-Type`, `Accept`, `Authorization`, `Cache-Control`, `ETag`, `Set-Cookie`, `Location`, `Retry-After`. **HTTP/1.1** has keep-alive but head-of-line blocking; **HTTP/2** multiplexes streams over one connection; **HTTP/3** runs over QUIC (UDP) to avoid TCP-level blocking. HTTPS is HTTP over TLS.',
    ],
    terms: [
      { t: 'Idempotent', d: 'Same request repeated = same resulting state.' },
      { t: 'Stateless', d: 'Each request carries everything needed; the server keeps no session between requests.' },
      { t: 'Content negotiation', d: 'Client and server agree on format via `Accept` / `Content-Type`.' },
    ],
    say: ['401 = who are you? 403 = I know you, not allowed.', 'PUT replaces, PATCH modifies, both idempotent in intent.', 'POST needs an idempotency key to be safely retried.'],
    watch: ['Returning 200 with an error body.', 'Using GET for actions that change state.', 'Confusing 401 and 403.'],
    code: { title: 'Request and response', lang: 'http', src: `POST /v1/orders HTTP/1.1
Host: api.example.com
Authorization: Bearer eyJhbGciOi…
Content-Type: application/json
Idempotency-Key: 7d1c-91f0

{"items":[{"sku":"A12","qty":2}]}

HTTP/1.1 201 Created
Location: /v1/orders/9021
Content-Type: application/json
Cache-Control: no-store

{"id":9021,"status":"pending"}` },
    drill: [
      { q: '401 vs 403?', a: '`401 Unauthorized` means authentication is missing or invalid (the server does not know who you are). `403 Forbidden` means you are authenticated but not permitted to do this.' },
      { q: 'PUT vs PATCH vs POST?', a: 'POST creates or triggers an action (not idempotent). PUT replaces the whole resource at a known URL (idempotent). PATCH applies a partial change (idempotent if expressed as set-to-value).' },
      { q: 'What did HTTP/2 improve?', a: 'Multiplexing many requests over one connection, header compression (HPACK) and server push (rarely used). It removes HTTP-level head-of-line blocking, though TCP-level blocking remains until HTTP/3.' },
    ],
    quiz: { q: 'A client retries a timed-out `POST /payments`. Which protects against a double charge?', options: ['Using HTTP/2', 'An idempotency key stored by the server', 'Changing it to GET', 'Increasing the timeout'], answer: 1, why: 'The server recognises the repeated key and returns the original result instead of charging again.' },
  },
  {
    id: 'rest-design', n: 2, cat: 'http', icon: '🧱', title: 'REST API design',
    tagline: 'Resources, consistent errors, pagination and versioning.',
    problem: '"Design the API for X" is a common round on its own. Clean resource modelling and sensible defaults matter more than REST purity.',
    idea: [
      'Model **nouns**, not verbs: `GET /users/42/orders`, `POST /orders`, `DELETE /orders/9`. Use plural collections, nest only one level, and put filters in the query string (`?status=open&sort=-created`). Return the right status codes and a **consistent error shape** (`{code, message, details, requestId}`).',
      '**Pagination**: offset (`?page=3&limit=20`) is simple but slow and unstable on big or changing data; **cursor/keyset** (`?after=abc`) is stable and fast. Always cap `limit`. **Versioning**: path (`/v1`) or header; prefer additive, backward-compatible changes and deprecate with notice.',
      'Cross-cutting: authentication (OAuth2/JWT), rate limits with `429` + `Retry-After`, idempotency keys for POST, `ETag`/conditional requests for caching and concurrency (`If-Match`), input validation, request IDs for tracing, and OpenAPI documentation. HATEOAS is rarely used in practice.',
    ],
    terms: [
      { t: 'Resource', d: 'A thing with an identity and a URL.' },
      { t: 'Cursor pagination', d: 'Page by an opaque pointer to the last item rather than a numeric offset.' },
      { t: 'OpenAPI', d: 'Machine-readable API description used for docs, SDKs and validation.' },
    ],
    say: ['Nouns in URLs, verbs in methods.', 'Cursor pagination for large or changing lists.', 'Version and never break clients silently.'],
    watch: ['Verbs in paths (`/getUser`).', 'Unbounded list endpoints.', 'Leaking internal errors and stack traces.'],
    code: { title: 'Express route with validation & errors', lang: 'js', src: `app.get('/v1/orders', auth, async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 20, 100);          // cap it
  const after = req.query.after ? decodeCursor(req.query.after) : null;
  const rows = await db.query(
    \`SELECT * FROM orders WHERE user_id = $1 AND ($2::bigint IS NULL OR id < $2)
     ORDER BY id DESC LIMIT $3\`, [req.user.id, after, limit + 1]);
  const hasMore = rows.length > limit;
  res.json({ data: rows.slice(0, limit), next: hasMore ? encodeCursor(rows[limit - 1].id) : null });
});

app.use((err, req, res, next) => {          // one consistent error shape
  res.status(err.status || 500).json({ error: { code: err.code || 'internal', message: err.expose ? err.message : 'Something went wrong', requestId: req.id } });
});` },
    drill: [
      { q: 'Offset vs cursor pagination?', a: 'Offset (`OFFSET 10000`) forces the DB to skip rows (slow) and shifts when rows are inserted. Cursor/keyset uses `WHERE id < last_id ORDER BY id LIMIT n`, which is index-friendly and stable.' },
      { q: 'How do you version an API without breaking clients?', a: 'Prefer additive changes (new optional fields). For breaking changes introduce `/v2` (or a header), run both for a deprecation window, communicate with `Sunset` headers/docs and monitor usage of old versions.' },
      { q: 'How do you design an API for a long-running job?', a: 'Return `202 Accepted` with a job resource (`/jobs/123`) the client polls (or a webhook/WebSocket). The job exposes status and result URL; consider idempotency keys and retries.' },
    ],
    quiz: { q: 'Best URL to fetch the orders of user 42?', options: ['GET /getOrders?user=42', 'GET /users/42/orders', 'POST /users/42/getOrders', 'GET /orders/user/get/42'], answer: 1, why: 'Resource-oriented, uses the method for the verb, and reads naturally.' },
  },
  {
    id: 'graphql-grpc', n: 3, cat: 'http', icon: '🕸️', title: 'REST vs GraphQL vs gRPC',
    tagline: 'Same job, different trade-offs. Pick by who calls and what they need.',
    problem: 'Interviewers want a reasoned choice, not a favourite. Know what each solves and what it costs.',
    idea: [
      '**REST**: simple, cacheable by URL/CDN, universal tooling. Downsides: over-fetching/under-fetching and many round trips for UI screens. **GraphQL**: one endpoint, the client asks for exactly the fields it needs in a typed query — great for varied clients (web/mobile) and BFF layers. Costs: harder HTTP caching, N+1 resolver problems (fix with DataLoader batching), query-cost/depth limits needed, more server complexity.',
      '**gRPC**: Protocol Buffers over HTTP/2, strongly typed contracts, streaming, small and fast — ideal for **internal service-to-service** calls. Browsers need a proxy (gRPC-Web). Use **WebSockets/SSE** for server push and real-time.',
      'Common answer: REST (or GraphQL) at the edge for clients, gRPC between internal services, events (Kafka) for async workflows.',
    ],
    terms: [
      { t: 'DataLoader', d: 'Batches and caches per-request lookups to avoid N+1 in GraphQL resolvers.' },
      { t: 'Protobuf', d: 'Compact binary schema-based serialisation used by gRPC.' },
      { t: 'BFF', d: 'Backend-for-frontend: an API tailored to one client type.' },
    ],
    say: ['REST for public/cacheable APIs, GraphQL for flexible client queries, gRPC internally.', 'GraphQL needs depth/cost limits.', 'Protobuf = smaller, faster, typed.'],
    watch: ['GraphQL "solves" N+1 only if you batch resolvers.', 'Exposing an unbounded GraphQL schema publicly.', 'Choosing gRPC for browser-facing APIs without a gateway.'],
    code: { title: 'One query, exactly the fields needed', lang: 'graphql', src: `query ProfileScreen($id: ID!) {
  user(id: $id) {
    name
    avatarUrl
    orders(first: 3) { id total status }
    followers { totalCount }
  }
}

# gRPC contract (protobuf)
service OrderService {
  rpc GetOrder (GetOrderRequest) returns (Order);
  rpc StreamUpdates (OrderFilter) returns (stream OrderEvent);
}` },
    drill: [
      { q: 'When would you pick GraphQL over REST?', a: 'When multiple clients need different shapes of related data, screens would otherwise need many REST calls, and you can afford the complexity (caching, query limits). For simple CRUD or public cacheable APIs REST is easier.' },
      { q: 'What is the N+1 problem in GraphQL and the fix?', a: 'A list field’s per-item resolver hits the database once per row. Use DataLoader to batch all ids requested in one tick into a single query and cache per request.' },
      { q: 'Why is gRPC popular between microservices?', a: 'Binary Protobuf is compact and fast, HTTP/2 gives multiplexing and streaming, and generated typed clients enforce contracts across languages.' },
    ],
    quiz: { q: 'Mobile and web clients each need different subsets of the same data. Which fits best?', options: ['gRPC to the browser', 'GraphQL', 'SOAP', 'FTP'], answer: 1, why: 'Clients choose their own fields, avoiding over-fetching and extra endpoints.' },
  },
  {
    id: 'node-concurrency', n: 4, cat: 'http', icon: '🟩', title: 'Node.js backend & concurrency model',
    tagline: 'Non-blocking I/O on one thread — great for I/O, bad for CPU.',
    problem: 'Full-stack roles often use Node. You must explain why it scales for I/O, what blocks it and how to use multiple cores.',
    idea: [
      'Node runs JS on a single thread with an **event loop** and delegates I/O to the OS and a libuv thread pool. Thousands of concurrent connections cost little because waiting on a database costs no thread. **CPU-heavy work** (image processing, big JSON parsing, crypto loops) blocks every other request.',
      'Scale across cores with the **cluster** module or running multiple processes behind a load balancer/PM2/containers, and offload CPU work to **worker threads** or a job queue. Share nothing between processes; keep state in Redis/DB.',
      'Production hygiene: handle `unhandledRejection`, validate input, use streams for large files (constant memory), set timeouts, graceful shutdown (stop accepting, finish in-flight, close pools), structured logging and health endpoints.',
    ],
    terms: [
      { t: 'libuv', d: 'The C library giving Node its event loop and thread pool.' },
      { t: 'Streams', d: 'Process data in chunks with backpressure instead of loading it all.' },
      { t: 'Worker thread', d: 'A separate JS thread for CPU-bound tasks.' },
    ],
    say: ['Node is great for I/O-bound, bad for CPU-bound unless offloaded.', 'Run one process per core.', 'Stream large payloads.'],
    watch: ['Synchronous `fs`/crypto calls in request handlers.', 'Memory leaks from unbounded caches or listeners.', 'Not handling SIGTERM during deploys.'],
    code: { title: 'Streaming and graceful shutdown', lang: 'js', src: `import { createReadStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';

app.get('/export.csv', async (req, res) => {
  res.type('text/csv');
  await pipeline(createReadStream('/data/big.csv'), res);   // constant memory + backpressure
});

const server = app.listen(3000);
process.on('SIGTERM', () => {
  server.close(async () => { await db.end(); process.exit(0); });   // finish in-flight requests first
  setTimeout(() => process.exit(1), 10_000).unref();                // hard stop if stuck
});` },
    drill: [
      { q: 'How can Node handle 10,000 concurrent connections on one thread?', a: 'Connections mostly wait on I/O; the event loop registers interest with the OS (epoll/kqueue) and runs callbacks when data is ready, so no thread per connection is needed. CPU work must stay short.' },
      { q: 'How do you use all CPU cores?', a: 'Run multiple Node processes (cluster, PM2, one container per core) behind a load balancer, and use worker threads or a queue for CPU-heavy tasks. Keep processes stateless.' },
      { q: 'How do you avoid loading a 2 GB file into memory?', a: 'Use streams with `pipeline`, which move chunks with backpressure so memory stays bounded.' },
    ],
    quiz: { q: 'A `/report` endpoint runs a 3-second CPU loop. What happens to other requests on that process?', options: ['They run in parallel', 'They are blocked until it finishes', 'Node spawns a thread automatically', 'Only requests to /report wait'], answer: 1, why: 'The single JS thread is busy; offload CPU-bound work to workers or a queue.' },
  },
  {
    id: 'testing-pyramid', n: 5, cat: 'http', icon: '🧪', title: 'Backend testing strategy',
    tagline: 'Fast unit tests, realistic integration tests, a few end-to-end checks.',
    problem: 'Interviewers ask how you ensure quality: what to test, how to isolate dependencies and how to keep the suite fast and trustworthy.',
    idea: [
      '**Unit tests** cover pure logic quickly with no I/O. **Integration tests** exercise a service with a real database (Testcontainers/docker) and HTTP layer — they catch most real bugs (SQL, serialisation, config). **Contract tests** (Pact) verify service-to-service agreements. **End-to-end** tests cover a few critical user journeys; they are slow and brittle, so keep them few.',
      'Use **test doubles** deliberately: stub (canned answers), mock (verify calls), fake (in-memory implementation). Prefer fakes/real dependencies at boundaries you own; mock only external services you cannot run. Keep tests deterministic: inject clocks and random sources, isolate data per test, avoid shared state.',
      'TDD: write a failing test, make it pass, refactor. Coverage is a signal, not a goal; mutation testing shows whether tests actually detect changes. Add performance (k6) and security (SAST/dependency scans) checks in CI.',
    ],
    terms: [
      { t: 'Test pyramid', d: 'Many fast unit tests, fewer integration, fewest E2E.' },
      { t: 'Flaky test', d: 'Passes and fails without code changes; erodes trust, fix or delete.' },
      { t: 'Contract test', d: 'Checks that provider and consumer agree on an API.' },
    ],
    say: ['Test behaviour at boundaries, not private methods.', 'Real DB in integration tests.', 'Inject time and randomness.'],
    watch: ['Mock-heavy tests that pass while production fails.', 'Tests that depend on execution order.', 'Chasing 100% coverage.'],
    code: { title: 'Integration test against a real database', lang: 'js', src: `import { PostgreSqlContainer } from '@testcontainers/postgresql';
let db, app;
beforeAll(async () => {
  const pg = await new PostgreSqlContainer().start();
  db = await connect(pg.getConnectionUri());
  await migrate(db);
  app = buildApp({ db, clock: () => new Date('2025-01-01T00:00:00Z') });   // injected clock
});

test('creating an order is idempotent', async () => {
  const body = { items: [{ sku: 'A12', qty: 1 }] };
  const a = await request(app).post('/orders').set('Idempotency-Key', 'k1').send(body);
  const b = await request(app).post('/orders').set('Idempotency-Key', 'k1').send(body);
  expect(b.body.id).toBe(a.body.id);
  expect(await db.count('orders')).toBe(1);
});` },
    drill: [
      { q: 'Mock vs stub vs fake?', a: 'A stub returns canned data. A mock records and verifies interactions. A fake is a working lightweight implementation (in-memory repo). Prefer fakes/real dependencies; over-mocking couples tests to implementation.' },
      { q: 'How do you test code that depends on time or randomness?', a: 'Inject a clock/ID generator interface (or use fake timers) so tests control the values and results are deterministic.' },
      { q: 'What do you do about a flaky test?', a: 'Find the cause (shared state, timing, ordering, external service), fix it; quarantine only temporarily with a ticket. Never let flaky tests become ignored.' },
    ],
    quiz: { q: 'Which gives the most confidence that your SQL queries really work?', options: ['A unit test with a mocked repository', 'An integration test against a real database', 'Code review only', 'Snapshot tests'], answer: 1, why: 'Mocks cannot reveal syntax, constraint or index/behaviour problems in real queries.' },
  },
  {
    id: 'sql-fundamentals', n: 6, cat: 'data', icon: '🧮', title: 'SQL: joins, grouping & window functions',
    tagline: 'The queries you will be asked to write on a whiteboard.',
    problem: 'Nearly every full-stack interview includes a SQL exercise: join two tables, find the top-N per group, spot duplicates.',
    idea: [
      '**Joins**: `INNER` keeps matches only; `LEFT` keeps all left rows (nulls for no match — use it to find "users with no orders" via `WHERE o.id IS NULL`); `RIGHT`/`FULL` are rarer; `CROSS` is the Cartesian product. Logical order of execution: `FROM/JOIN → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT`. `WHERE` filters rows, `HAVING` filters groups.',
      '**Aggregates** (`COUNT`, `SUM`, `AVG`) collapse rows per group. **Window functions** compute across related rows **without collapsing**: `ROW_NUMBER()`, `RANK()`, `DENSE_RANK()`, `LAG/LEAD`, running totals via `SUM() OVER (ORDER BY …)`. "Top N per group" = `ROW_NUMBER() OVER (PARTITION BY g ORDER BY x DESC)` then filter in an outer query. CTEs (`WITH`) make queries readable.',
      'Watch **NULL**: `NULL = NULL` is unknown; use `IS NULL`, and `COUNT(col)` ignores nulls while `COUNT(*)` does not. `UNION` removes duplicates, `UNION ALL` is faster. Check the plan with `EXPLAIN (ANALYZE)` and index the columns used to join and filter.',
    ],
    terms: [
      { t: 'CTE', d: 'Named temporary result set defined with `WITH`.' },
      { t: 'Window', d: 'The set of rows a window function looks at for each row.' },
      { t: 'Anti-join', d: 'Rows with no match in another table (LEFT JOIN … IS NULL or NOT EXISTS).' },
    ],
    say: ['WHERE before grouping, HAVING after.', 'ROW_NUMBER over PARTITION for top-N per group.', 'LEFT JOIN + IS NULL finds the missing ones.'],
    watch: ['Filtering the right table of a LEFT JOIN in WHERE turns it into an inner join (put it in ON).', '`NOT IN` with NULLs returns nothing; use `NOT EXISTS`.', '`SELECT *` in production queries.'],
    code: { title: 'Top 3 orders per customer + customers with none', lang: 'sql', src: `-- top 3 largest orders per customer
SELECT *
FROM (
  SELECT o.*,
         ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY total DESC) AS rn
  FROM orders o
) t
WHERE rn <= 3;

-- customers who never ordered
SELECT c.id, c.name
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id
WHERE o.id IS NULL;

-- monthly revenue with a running total
SELECT date_trunc('month', created_at) AS month,
       SUM(total) AS revenue,
       SUM(SUM(total)) OVER (ORDER BY date_trunc('month', created_at)) AS running
FROM orders GROUP BY 1 ORDER BY 1;` },
    drill: [
      { q: 'WHERE vs HAVING?', a: '`WHERE` filters individual rows before grouping; `HAVING` filters groups after aggregation (e.g. `HAVING COUNT(*) > 5`).' },
      { q: 'Find the second-highest salary.', a: '`SELECT DISTINCT salary FROM emp ORDER BY salary DESC OFFSET 1 LIMIT 1`, or `DENSE_RANK() OVER (ORDER BY salary DESC)` and select rank 2 — which handles ties properly.' },
      { q: 'Why can `NOT IN (subquery)` give wrong results?', a: 'If the subquery returns any NULL, `x NOT IN (…, NULL)` is never true (it is unknown), so no rows match. `NOT EXISTS` avoids this.' },
    ],
    quiz: { q: 'You need the latest order per customer while keeping other order columns. Best approach?', options: ['GROUP BY customer_id with MAX(*)', 'ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY created_at DESC) = 1', 'DISTINCT customer_id', 'ORDER BY then LIMIT 1'], answer: 1, why: 'A window function keeps whole rows while ranking within each customer.' },
  },
  {
    id: 'transactions-isolation', n: 7, cat: 'data', icon: '🔐', title: 'Transactions, ACID & isolation',
    tagline: 'What exactly can go wrong when two people touch the same rows.',
    problem: 'Payments, inventory and bookings all depend on this. "Explain isolation levels" separates people who used a database from people who understand one.',
    idea: [
      '**ACID**: **A**tomicity (all or nothing), **C**onsistency (constraints stay true), **I**solation (concurrent transactions do not trample each other), **D**urability (committed data survives crashes, via the write-ahead log).',
      'Isolation levels trade safety for throughput: **READ UNCOMMITTED** allows dirty reads; **READ COMMITTED** (Postgres/Oracle default) prevents them but allows non-repeatable reads; **REPEATABLE READ** (MySQL InnoDB default) gives a stable snapshot; **SERIALIZABLE** behaves as if transactions ran one at a time (the database may abort one — you must retry). Implementations differ: Postgres uses MVCC snapshots, so readers do not block writers.',
      'Practical tools: `SELECT … FOR UPDATE` (pessimistic row lock), **optimistic concurrency** (a `version` column: `UPDATE … WHERE id=? AND version=?` and check rows affected), unique constraints, atomic updates (`SET stock = stock - 1 WHERE stock > 0`), and consistent lock ordering to avoid **deadlocks**. Keep transactions short.',
    ],
    terms: [
      { t: 'MVCC', d: 'Multi-version concurrency control: readers see a snapshot while writers create new row versions.' },
      { t: 'Deadlock', d: 'Two transactions each waiting for the lock the other holds; the DB aborts one.' },
      { t: 'Lost update', d: 'Two read-modify-write cycles overwrite each other.' },
    ],
    tryIt: ['Pick “Dirty read” and move the slider from READ UNCOMMITTED to READ COMMITTED.', 'Try “Write skew”: only SERIALIZABLE prevents it.', 'Notice which anomalies each level allows.'],
    say: ['Higher isolation = more safety, more contention or retries.', 'Use atomic updates or locks for read-modify-write.', 'Retry serialization failures.'],
    watch: ['Long transactions holding locks.', 'Assuming REPEATABLE READ blocks write skew.', 'Doing network calls inside a transaction.'],
    code: { title: 'Prevent overselling', lang: 'sql', src: `-- 1) atomic conditional update (no race, no explicit lock)
UPDATE inventory SET stock = stock - 1 WHERE sku = 'A12' AND stock > 0;   -- check rows affected = 1

-- 2) pessimistic lock
BEGIN;
SELECT stock FROM inventory WHERE sku = 'A12' FOR UPDATE;   -- others wait here
UPDATE inventory SET stock = stock - 1 WHERE sku = 'A12';
COMMIT;

-- 3) optimistic concurrency
UPDATE accounts SET balance = 50, version = version + 1 WHERE id = 1 AND version = 7;   -- 0 rows → someone else won; retry` },
    drill: [
      { q: 'Explain the four isolation levels and the anomalies they allow.', a: 'READ UNCOMMITTED: dirty reads. READ COMMITTED: no dirty reads, but non-repeatable reads and phantoms. REPEATABLE READ: stable reads of rows already read (phantoms possible in the standard; snapshot DBs block most). SERIALIZABLE: as if sequential, no anomalies but retries/blocking.' },
      { q: 'How do you prevent two users buying the last item?', a: 'Use an atomic conditional update (`stock = stock - 1 WHERE stock > 0`), `SELECT … FOR UPDATE`, or optimistic versioning with retry; a unique/check constraint is a good last line of defence.' },
      { q: 'What causes a deadlock and how do you reduce them?', a: 'Two transactions lock the same rows in opposite order. Acquire locks in a consistent order, keep transactions short, and retry on deadlock errors.' },
    ],
    quiz: { q: 'Two transactions each check that at least one doctor remains on call, then each takes a different doctor off call. Which level prevents the broken rule?', options: ['READ COMMITTED', 'REPEATABLE READ (snapshot)', 'SERIALIZABLE', 'READ UNCOMMITTED'], answer: 2, why: 'This is write skew; only serializable isolation (or explicit locking) detects it.' },
  },
  {
    id: 'n-plus-one', n: 8, cat: 'data', icon: '🐌', title: 'ORMs, N+1 & query performance',
    tagline: 'One query per row is why a fast query makes a slow page.',
    problem: '"The endpoint takes 3 seconds; how do you debug it?" almost always ends at N+1, a missing index or SELECT *.',
    idea: [
      '**N+1**: you load N parents with 1 query, then touch a relation on each, firing N more queries. Fix by **eager loading** (`JOIN`, `include`/`select_related`), **batching** (`WHERE id IN (…)`), or DataLoader. Detect it by logging query counts per request.',
      'Method for slow queries: measure (APM, slow query log), then `EXPLAIN ANALYZE`. Look for sequential scans on big tables, missing or unused indexes (a function on the column or a leading wildcard `LIKE \'%x\'` prevents index use), wrong join order, big sorts, and returning too many columns/rows. Add composite indexes in the order **equality columns first, then range/sort**.',
      '**ORM vs raw SQL**: ORMs speed up CRUD and migrations but hide queries; drop to SQL for reports and hot paths. Use connection pooling (PgBouncer), pagination, caching (Redis) and read replicas — in that order of effort.',
    ],
    terms: [
      { t: 'Eager vs lazy loading', d: 'Fetching relations up front vs on first access.' },
      { t: 'Covering index', d: 'An index containing every column a query needs, avoiding table lookups.' },
      { t: 'Seq scan', d: 'Reading the whole table; fine for small tables, a red flag for large ones.' },
    ],
    tryIt: ['Set N to 100 with the N+1 strategy and 5 ms round trip.', 'Switch to JOIN or Batch IN: the query count collapses.', 'Raise the round-trip time to see why cross-region databases make N+1 worse.'],
    say: ['Count queries per request.', 'Eager-load or batch relations.', 'EXPLAIN ANALYZE before adding indexes.'],
    watch: ['Indexes on every column slow writes.', 'OFFSET pagination on deep pages.', 'Functions on indexed columns in WHERE.'],
    code: { title: 'Spot and fix N+1 (Prisma-style)', lang: 'js', src: `// ❌ 1 + N queries
const posts = await prisma.post.findMany({ take: 50 });
for (const p of posts) p.author = await prisma.user.findUnique({ where: { id: p.authorId } });

// ✅ 1 query with a JOIN
const posts2 = await prisma.post.findMany({ take: 50, include: { author: true } });

-- and the SQL side
EXPLAIN (ANALYZE, BUFFERS)
SELECT * FROM orders WHERE customer_id = 42 AND status = 'open' ORDER BY created_at DESC LIMIT 20;
-- add: CREATE INDEX ON orders (customer_id, status, created_at DESC);` },
    drill: [
      { q: 'How do you find why an endpoint is slow?', a: 'Reproduce, trace the request (APM/OpenTelemetry) to see where time goes; if it is the DB, check the number of queries (N+1) and `EXPLAIN ANALYZE` the heavy ones; then fix indexes/queries, add caching or pagination, and re-measure.' },
      { q: 'Composite index column order?', a: 'Put equality filters first, then range or sort columns, and match the query’s leftmost-prefix usage. `(customer_id, status, created_at)` serves filters on customer, customer+status, and ordering by time.' },
      { q: 'Why might an index not be used?', a: 'A function or cast on the column, a leading-wildcard LIKE, low selectivity (planner prefers a scan), stale statistics, or a mismatched composite order.' },
    ],
    quiz: { q: 'A page lists 50 posts with their authors using 51 queries. This is…', options: ['Normal ORM behaviour', 'The N+1 problem', 'A deadlock', 'A phantom read'], answer: 1, why: 'One query for posts plus one per post for authors; use a join or batch.' },
  },
  {
    id: 'schema-design', n: 9, cat: 'data', icon: '📐', title: 'Schema design & normalisation',
    tagline: 'Model the data once, constrain it hard, denormalise only on purpose.',
    problem: '"Design the schema for an e-commerce / library / booking app" is a standard exercise; interviewers look at keys, relationships and constraints.',
    idea: [
      '**Normalisation** removes redundancy: 1NF (atomic values), 2NF (no partial dependency on part of a key), 3NF (no transitive dependency — every non-key column depends on "the key, the whole key and nothing but the key"). Benefit: no update anomalies. **Denormalise** deliberately for read speed (e.g. store `order_total`, counters) and keep it consistent.',
      'Relationships: one-to-many via a foreign key on the "many" side; many-to-many via a **join table** (`student_course`) with a composite primary key; one-to-one is a unique FK. Use **constraints** (`NOT NULL`, `UNIQUE`, `CHECK`, `FOREIGN KEY … ON DELETE`) so the database enforces truth, not just app code.',
      'Practicalities: surrogate keys (`bigint` identity or UUIDv7) vs natural keys; store money as integers (minor units) or `numeric`, never floats; timestamps in UTC (`timestamptz`); soft delete (`deleted_at`) trades simplicity for query complexity; use migrations (expand → migrate → contract) so deploys are zero-downtime.',
    ],
    terms: [
      { t: 'Foreign key', d: 'A column that must match a primary key in another table.' },
      { t: 'Join table', d: 'Resolves many-to-many into two one-to-many links.' },
      { t: 'Denormalisation', d: 'Intentional redundancy for performance.' },
    ],
    say: ['Normalise first, denormalise with a reason.', 'Constraints in the DB.', 'Money as integers, time in UTC.'],
    watch: ['Storing comma-separated lists in a column.', 'Floats for currency.', 'Dropping or renaming a column in one deploy.'],
    code: { title: 'Orders schema', lang: 'sql', src: `CREATE TABLE customers (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email      text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE products (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name         text NOT NULL,
  price_cents  integer NOT NULL CHECK (price_cents >= 0)
);
CREATE TABLE orders (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  customer_id bigint NOT NULL REFERENCES customers(id),
  status      text NOT NULL CHECK (status IN ('pending','paid','shipped','cancelled')),
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE order_items (               -- many-to-many with attributes
  order_id    bigint REFERENCES orders(id) ON DELETE CASCADE,
  product_id  bigint REFERENCES products(id),
  qty         integer NOT NULL CHECK (qty > 0),
  unit_cents  integer NOT NULL,          -- snapshot of the price at purchase time
  PRIMARY KEY (order_id, product_id)
);
CREATE INDEX ON orders (customer_id, created_at DESC);` },
    drill: [
      { q: 'Why store `unit_cents` on the order item instead of reading the product price?', a: 'Prices change. The order must record what the customer actually paid, so we deliberately copy (snapshot) the value — a justified denormalisation.' },
      { q: 'How do you model many-to-many?', a: 'A join table holding both foreign keys (often with a composite primary key) and any relationship attributes such as quantity or role.' },
      { q: 'How do you rename a column with zero downtime?', a: 'Expand/contract: add the new column, write to both, backfill, switch reads, then stop writing the old and drop it in a later release.' },
    ],
    quiz: { q: 'What is the right way to store prices?', options: ['float', 'integer cents or a decimal/numeric type', 'varchar', 'double'], answer: 1, why: 'Binary floating-point cannot represent most decimal fractions exactly.' },
  },
  {
    id: 'sql-vs-nosql', n: 10, cat: 'data', icon: '⚖️', title: 'SQL vs NoSQL: choosing a store',
    tagline: 'Pick by access pattern and consistency needs, not by hype.',
    problem: '"Why MongoDB / Cassandra / Redis here?" is asked in every design discussion. A good answer names the data shape, queries and guarantees.',
    idea: [
      '**Relational** (Postgres, MySQL): strong schema, joins, transactions — the safe default for most apps. **Document** (MongoDB): flexible nested data read as a unit (catalogues, profiles). **Key-value** (Redis, DynamoDB): O(1) lookups by key — cache, sessions, counters. **Wide-column** (Cassandra): huge write throughput, time-series/event data, tunable consistency, queries designed around the partition key. **Graph** (Neo4j): relationship traversals. **Search** (Elasticsearch): full-text. **Columnar/warehouse** (BigQuery, Snowflake): analytics.',
      'Ask: What are the access patterns? Do I need multi-row transactions or joins? How big and how fast will writes grow? What consistency can I tolerate (CAP/PACELC)? Do I need ad-hoc queries? NoSQL usually means **modelling around your queries** and giving up joins and some transactions in exchange for horizontal scale.',
      'Modern Postgres (JSONB, full-text, extensions) covers a lot; **polyglot persistence** (right store per job, kept in sync via events) is common at scale but adds operational cost.',
    ],
    terms: [
      { t: 'CAP', d: 'Under a network partition choose consistency or availability.' },
      { t: 'Partition key', d: 'Decides which node stores a row; chosen to spread load evenly.' },
      { t: 'Eventual consistency', d: 'Replicas converge over time; reads may be briefly stale.' },
    ],
    say: ['Start with Postgres unless access patterns say otherwise.', 'NoSQL = design around queries.', 'Different stores for different jobs.'],
    watch: ['Choosing NoSQL because "it scales" without needing the scale.', 'Hot partitions from a bad key.', 'Using Redis as the only copy of important data.'],
    code: { title: 'Same data, two models', lang: 'js', src: `// relational: normalised, joined at read time
// users(id, name) 1—* orders(id, user_id, total)
SELECT u.name, o.id, o.total FROM users u JOIN orders o ON o.user_id = u.id WHERE u.id = 42;

// document: embedded, read as one unit
{
  "_id": 42, "name": "Ada",
  "recentOrders": [ { "id": 9021, "total": 1999 }, { "id": 9020, "total": 540 } ]
}

// DynamoDB-style key design around the query "orders by user, newest first"
// PK = USER#42     SK = ORDER#2025-06-01T10:15:00Z#9021` },
    drill: [
      { q: 'When would you not use a relational database?', a: 'When data is naturally key-addressed at extreme scale (sessions, counters), when write volume or size needs horizontal partitioning with simple queries (time-series, logs), or for specialised workloads (search, graph, analytics).' },
      { q: 'What is eventual consistency?', a: 'After a write, replicas may return old values for a short time but will converge if no new writes occur. It improves availability and latency; use read-your-writes or quorum reads where needed.' },
      { q: 'How do you choose a partition key?', a: 'High cardinality, evenly distributed access, and aligned with the main query. Avoid keys like date or country that create hot partitions.' },
    ],
    quiz: { q: 'A banking ledger needs multi-row transactions and strict consistency. Best fit?', options: ['Relational database', 'Plain key-value cache', 'Search index', 'A CDN'], answer: 0, why: 'ACID transactions and constraints are exactly what relational databases provide.' },
  },
  {
    id: 'git-workflow', n: 11, cat: 'delivery', icon: '🌿', title: 'Git & team workflow',
    tagline: 'Branches, rebase vs merge, and recovering from mistakes.',
    problem: 'Everyone uses Git; interviews probe whether you can untangle history, resolve conflicts and keep a clean, reviewable flow.',
    idea: [
      'Git stores **snapshots** as commits in a DAG; branches are movable pointers. **Merge** joins histories with a merge commit (preserves true history). **Rebase** replays your commits on a new base for a linear history — never rebase commits others already pulled. `git pull --rebase` keeps local work on top of the remote.',
      'Workflows: **trunk-based** (short-lived branches, feature flags, merge to main daily — best with strong CI) vs **GitFlow** (long-lived develop/release branches — heavier). Good pull requests are small, focused and tested; use conventional commit messages and review for correctness, not style (let linters do that).',
      'Recovery: `git reflog` finds lost commits, `git reset` moves the branch (`--soft/--mixed/--hard`), `git revert` creates an undo commit safe for shared branches, `git stash` shelves changes, `git bisect` finds the commit that introduced a bug, `git cherry-pick` copies a commit, `git restore` discards file changes.',
    ],
    terms: [
      { t: 'HEAD', d: 'The commit your working tree is based on.' },
      { t: 'Fast-forward', d: 'Moving a branch pointer without a merge commit.' },
      { t: 'Squash', d: 'Combining several commits into one.' },
    ],
    say: ['Rebase local work, merge shared work.', 'Revert on shared branches, reset on private ones.', 'reflog saves you.'],
    watch: ['Force-pushing to shared branches.', 'Huge PRs nobody can review.', 'Committing secrets (rotate them; deleting the commit is not enough).'],
    code: { title: 'Everyday and rescue commands', lang: 'bash', src: `git switch -c feature/search           # new branch
git add -p && git commit -m "feat(search): add fuzzy matching"
git fetch origin && git rebase origin/main   # replay my commits on the latest main
git push --force-with-lease                  # safer than --force on my own branch

git revert 3f2a1c                            # undo a commit on a shared branch (new commit)
git reflog                                   # find where HEAD was before a bad reset
git reset --hard HEAD@{2}                    # go back
git bisect start HEAD v1.4.0                 # binary-search for the commit that broke it` },
    drill: [
      { q: 'Merge vs rebase?', a: 'Merge preserves history with a merge commit and is safe on shared branches. Rebase rewrites your commits onto a new base for a linear history; use it on private branches only.' },
      { q: 'You committed a secret and pushed. What now?', a: 'Treat it as compromised: rotate/revoke the secret immediately, then remove it from history if needed (filter-repo) and add secret scanning/pre-commit hooks. Deleting the file in a new commit is not enough.' },
      { q: 'How do you undo a commit that is already on main?', a: '`git revert <sha>` creates a new commit that reverses it without rewriting shared history.' },
    ],
    quiz: { q: 'Which is safest to undo a bad commit already pushed to a shared branch?', options: ['git reset --hard + force push', 'git revert', 'git rebase -i and force push', 'Delete the repo'], answer: 1, why: '`revert` adds a new commit and keeps everyone’s history intact.' },
  },
  {
    id: 'docker-basics', n: 12, cat: 'delivery', icon: '🐳', title: 'Docker & containers',
    tagline: 'Package the app and its dependencies; run it the same everywhere.',
    problem: 'Containers are the default deployment unit. You should explain images, layers, and how to write a small, secure Dockerfile.',
    idea: [
      'A **container** is an isolated process using Linux **namespaces** (isolated view of processes, network, filesystem) and **cgroups** (resource limits) on the shared host kernel — lighter than a VM, which virtualises hardware and runs its own OS. An **image** is a read-only, layered template; layers are cached, so order Dockerfile steps from least to most frequently changing (copy `package.json` and install deps before copying source).',
      'Best practices: small base images (alpine/distroless), **multi-stage builds** (build in one stage, ship only the runtime), run as a **non-root user**, pin versions, one process per container, configuration through environment variables, logs to stdout, a `.dockerignore`, and a `HEALTHCHECK`. **Volumes** persist data beyond the container’s life; **docker compose** wires multi-container local stacks.',
      '**Kubernetes** orchestrates containers: Pods, Deployments (rolling updates), Services (stable networking), Ingress, ConfigMaps/Secrets, HPA autoscaling and liveness/readiness probes.',
    ],
    terms: [
      { t: 'Image vs container', d: 'Image = blueprint; container = running instance.' },
      { t: 'Layer cache', d: 'Unchanged steps are reused, making rebuilds fast.' },
      { t: 'Registry', d: 'Server storing images (Docker Hub, ECR, GHCR).' },
    ],
    say: ['Containers share the kernel; VMs do not.', 'Order layers for caching.', 'Multi-stage + non-root.'],
    watch: ['Running as root.', 'Secrets baked into image layers.', 'Using the `latest` tag in production.'],
    code: { title: 'Multi-stage Node Dockerfile', lang: 'dockerfile', src: `# ---- build stage
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci                      # cached until package files change
COPY . .
RUN npm run build

# ---- runtime stage (small, no dev tools)
FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/dist ./dist
COPY --from=build /app/package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
USER node                       # not root
EXPOSE 3000
HEALTHCHECK CMD wget -qO- http://localhost:3000/healthz || exit 1
CMD ["node", "dist/server.js"]` },
    drill: [
      { q: 'Container vs virtual machine?', a: 'A VM virtualises hardware and runs a full guest OS (strong isolation, heavy, slow start). A container isolates a process using kernel namespaces/cgroups and shares the host kernel (light, fast, weaker isolation).' },
      { q: 'Why copy package.json before the source?', a: 'Docker caches layers. If only source changed, the dependency-install layer is reused, making builds much faster.' },
      { q: 'How do you keep secrets out of images?', a: 'Never `COPY` or `ENV` them in at build time. Inject at runtime via the orchestrator’s secrets/env or a secret manager, and use build secrets (`--mount=type=secret`) when needed during builds.' },
    ],
    quiz: { q: 'What makes a multi-stage build valuable?', options: ['Faster CPU', 'The final image ships only runtime artifacts, so it is smaller and safer', 'It removes the need for a registry', 'It runs several apps in one container'], answer: 1, why: 'Build tools and sources stay in the discarded stage.' },
  },
  {
    id: 'ci-cd', n: 13, cat: 'delivery', icon: '🚦', title: 'CI/CD & safe releases',
    tagline: 'Automate build → test → deploy, and make rollbacks boring.',
    problem: 'Interviewers ask how code reaches production and how you limit the blast radius of a bad release.',
    idea: [
      '**Continuous Integration**: every push builds and runs lint, type checks, unit/integration tests and security scans; merging requires green checks. **Continuous Delivery** keeps main always releasable; **Continuous Deployment** ships every green change automatically. Typical pipeline: checkout → install (cache) → lint/test → build artifact/image → scan → push to registry → deploy to staging → smoke tests → production.',
      'Release strategies: **rolling** (replace instances gradually), **blue-green** (switch traffic between two full environments; instant rollback), **canary** (send 1–5% of traffic, watch metrics, then ramp), and **feature flags** (decouple deploy from release; kill switch). Pair them with automated rollback on error-rate/latency alarms.',
      'Good practice: build once, promote the same artifact across environments; keep config out of the build; infrastructure as code (Terraform), database migrations that are backward compatible; protect main with reviews; track DORA metrics (deploy frequency, lead time, change failure rate, time to restore).',
    ],
    terms: [
      { t: 'Artifact', d: 'The built output (image, bundle) promoted unchanged through environments.' },
      { t: 'Canary', d: 'Small-percentage release used to detect problems early.' },
      { t: 'IaC', d: 'Infrastructure defined and versioned as code.' },
    ],
    say: ['Build once, deploy many.', 'Canary + flags limit blast radius.', 'Rollback must be one command.'],
    watch: ['Different builds per environment.', 'Slow flaky pipelines nobody trusts.', 'Migrations that break the previous version.'],
    code: { title: 'GitHub Actions pipeline', lang: 'yaml', src: `name: ci
on: { push: { branches: [main] }, pull_request: {} }
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 20, cache: npm }
      - run: npm ci
      - run: npm run lint && npm run typecheck
      - run: npm test -- --coverage
      - run: npm run build
  deploy:
    needs: test
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    environment: production         # approvals + secrets scoped here
    steps:
      - run: ./scripts/deploy.sh --canary 5   # then ramp if error rate stays flat` },
    drill: [
      { q: 'Blue-green vs canary?', a: 'Blue-green runs two full environments and flips all traffic at once (fast rollback, double capacity). Canary routes a small share of real traffic to the new version first and ramps gradually, catching issues with limited impact.' },
      { q: 'How do you do a database migration without downtime?', a: 'Make changes backward compatible (expand/contract): add nullable columns or tables first, deploy code that works with both, backfill, then remove old structures in a later release.' },
      { q: 'How do you decide a release is bad and roll back?', a: 'Compare SLO metrics (error rate, latency, saturation, business KPIs) between canary and baseline with automated alarms; revert traffic or flag instantly, then investigate.' },
    ],
    quiz: { q: 'You want to ship code but expose it to users later. Which tool?', options: ['A longer pipeline', 'Feature flags', 'Bigger servers', 'Squash merges'], answer: 1, why: 'Flags decouple deployment from release and give an instant kill switch.' },
  },
  {
    id: 'network-journey', n: 14, cat: 'delivery', icon: '🌍', title: 'Networking: DNS, TCP, TLS',
    tagline: 'Latency is round trips. Count them.',
    problem: '"What happens when you hit a URL?" and "why is the first request slow?" test whether you understand the layers under HTTP.',
    idea: [
      '**DNS** turns a name into an IP (resolver → root → TLD → authoritative; cached with TTLs). **TCP** gives a reliable ordered byte stream via a 3-way handshake (SYN, SYN-ACK, ACK), retransmission and congestion control. **UDP** is connectionless and lossy-but-fast (DNS, video, QUIC). **TLS** adds encryption and server authentication: certificate verification and key exchange; TLS 1.3 needs 1 round trip (0-RTT on resume), 1.2 needs 2.',
      'Layers: application (HTTP, DNS) → transport (TCP/UDP) → network (IP) → link (Ethernet/Wi-Fi). A **load balancer** at L4 forwards TCP/UDP; at L7 it understands HTTP (routing by path/header, TLS termination). NAT, firewalls/security groups and ports (80, 443, 22, 5432) are everyday vocabulary.',
      'Performance: reuse connections (keep-alive, HTTP/2 multiplexing), put content closer with CDNs, use HTTP/3 to avoid TCP head-of-line blocking and merge handshakes, and keep DNS TTLs sensible. Tools: `dig`, `curl -v`, `traceroute`, `tcpdump`, browser Network tab.',
    ],
    terms: [
      { t: 'RTT', d: 'Round-trip time between two hosts; the unit of network latency.' },
      { t: 'TLS termination', d: 'Decrypting HTTPS at a proxy/LB so backends see plain HTTP.' },
      { t: 'TTL', d: 'How long a DNS answer may be cached.' },
    ],
    tryIt: ['Set RTT to 150 ms (cross-continent) and count the round trips before the first byte.', 'Switch TLS 1.2 → 1.3, then enable HTTP/3.', 'Turn on connection reuse to see why keep-alive matters.'],
    say: ['DNS → TCP → TLS → HTTP.', 'Each handshake step costs a round trip.', 'CDN lowers RTT; keep-alive removes handshakes.'],
    watch: ['Very low DNS TTLs make every request depend on DNS.', 'Certificate expiry outages.', 'Confusing L4 and L7 load balancing.'],
    code: { title: 'Debugging with curl', lang: 'bash', src: `curl -o /dev/null -s -w "dns:%{time_namelookup}s tcp:%{time_connect}s tls:%{time_appconnect}s ttfb:%{time_starttransfer}s total:%{time_total}s\\n" https://example.com
# dns:0.021s tcp:0.052s tls:0.131s ttfb:0.205s total:0.210s

dig +short example.com A                 # resolved addresses
dig example.com +trace                   # follow root → TLD → authoritative
curl -v --http2 https://example.com      # see the ALPN, TLS and headers` },
    drill: [
      { q: 'Describe the TCP three-way handshake.', a: 'Client sends SYN, server replies SYN-ACK, client sends ACK. Both sides now agree on initial sequence numbers and the connection is established; data can flow with acknowledgements and retransmission.' },
      { q: 'TCP vs UDP?', a: 'TCP is connection-oriented, reliable, ordered and congestion-controlled but slower to start. UDP is connectionless with no delivery guarantees — lower latency, used for DNS, streaming, games and as the base of QUIC.' },
      { q: 'What does a CDN do for latency?', a: 'It caches content at edge locations near users, shortening the RTT for every handshake and request, and offloads traffic from the origin.' },
    ],
    quiz: { q: 'Which change removes the DNS, TCP and TLS cost for repeated requests to the same host?', options: ['A bigger server', 'Connection reuse (keep-alive / HTTP/2)', 'Using GET instead of POST', 'Gzip'], answer: 1, why: 'An already-open connection skips all setup round trips.' },
  },
  {
    id: 'concurrency-os', n: 15, cat: 'delivery', icon: '🧵', title: 'Processes, threads & race conditions',
    tagline: 'The OS basics behind every "why is it flaky under load" bug.',
    problem: 'Concurrency questions appear in both coding and design rounds: race conditions, deadlocks, locks, and how languages model parallelism.',
    idea: [
      'A **process** has its own memory space; **threads** share a process’s memory (cheaper to create, but need synchronisation). The OS **schedules** threads onto cores and **context switches** between them. Concurrency is dealing with many things at once; parallelism is doing many at once (multiple cores). Models: threads + locks (Java), event loop (Node), goroutines + channels (Go), async/await, actors.',
      'A **race condition** occurs when the result depends on timing — classic `count++` is read-modify-write, so two threads can lose an update. Fixes: **mutex/lock**, atomic operations, immutable data, message passing, or an external atomic (DB `UPDATE … SET n = n + 1`, Redis `INCR`). A **deadlock** needs mutual exclusion, hold-and-wait, no preemption and circular wait; break one (lock ordering, timeouts, try-lock). **Starvation** and **livelock** are related hazards.',
      'Memory: stack (per thread, function frames) vs heap (shared, garbage-collected or manually managed); virtual memory and paging; a memory leak is growth you cannot reclaim. Good habits: minimise shared mutable state, keep critical sections tiny, and prefer higher-level constructs (queues, thread pools, semaphores).',
    ],
    terms: [
      { t: 'Mutex', d: 'Lock allowing one thread in a critical section at a time.' },
      { t: 'Semaphore', d: 'Counter allowing up to N concurrent holders.' },
      { t: 'Thread pool', d: 'Reusable workers that bound concurrency.' },
    ],
    say: ['Shared mutable state needs synchronisation.', 'Lock in a consistent order to avoid deadlock.', 'Prefer message passing or atomics.'],
    watch: ['Holding a lock while doing I/O.', 'Assuming `i++` is atomic.', 'Check-then-act without a lock (TOCTOU).'],
    code: { title: 'A race and its fix (Go)', lang: 'go', src: `var n int
var wg sync.WaitGroup
for i := 0; i < 1000; i++ {
    wg.Add(1)
    go func() { defer wg.Done(); n++ }()          // ❌ data race: lost updates
}
wg.Wait()

var mu sync.Mutex
var atomicN atomic.Int64
for i := 0; i < 1000; i++ {
    wg.Add(1)
    go func() {
        defer wg.Done()
        mu.Lock(); n++; mu.Unlock()               // ✅ mutex
        atomicN.Add(1)                            // ✅ or an atomic
    }()
}
wg.Wait()` },
    drill: [
      { q: 'Process vs thread?', a: 'Processes have isolated memory and communicate via IPC; threads within a process share memory, are cheaper to create and switch, and need synchronisation to avoid races.' },
      { q: 'What are the conditions for deadlock?', a: 'Mutual exclusion, hold-and-wait, no preemption and circular wait. Break any one — typically with consistent lock ordering or lock timeouts.' },
      { q: 'Two servers must not run the same cron job twice. How?', a: 'Use a distributed lock/lease (Redis `SET NX PX`, etcd/ZooKeeper) or a DB row lock with a unique job key so only one instance acquires the right to run; make the job idempotent anyway.' },
    ],
    quiz: { q: 'Why can two threads both executing `count++` lose an update?', options: ['The CPU is slow', 'It is a read-modify-write sequence that can interleave', 'Integers overflow', 'The compiler removes it'], answer: 1, why: 'Both read the same value, both add one, both write the same result.' },
  },
];
