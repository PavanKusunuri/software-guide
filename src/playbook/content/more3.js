export const MORE3 = [
  {
    id: 'rest-apis', n: 41, cat: 'design', icon: '🌐', title: 'REST APIs',
    tagline: 'Nouns in the URL, verbs in the method, outcomes in the status code.',
    problem: "Your team has `/getUser`, `/createNewUser`, `/user/delete?id=4` and an endpoint that returns 200 with `{\"error\": true}`. Every client guesses how things work, retries are unsafe, and caches can't help.",
    idea: [
      "**REST** models your system as **resources** (nouns: `/users/42`, `/orders/7/items`) that clients manipulate with a small, uniform set of **HTTP methods**. `GET` reads, `POST` creates, `PUT` replaces, `PATCH` partially updates, `DELETE` removes. The server is **stateless**: each request carries everything needed to process it (lesson 03), which is what lets load balancers (lesson 02) and caches (lesson 05) work.",
      "Method semantics matter for reliability. **Safe** methods (`GET`) change nothing, so they can be cached and prefetched. **Idempotent** methods (`GET`, `PUT`, `DELETE`) can be repeated with the same effect, so clients can retry them (lesson 16). `POST` is neither, so retries need an idempotency key (lesson 25). Status codes carry the outcome: `201` created, `204` no content, `400` bad input, `401` not authenticated, `403` not allowed, `404` missing, `409` conflict, `429` slow down, `5xx` our fault.",
      "Good APIs also **paginate** lists (lesson 13), **version** deliberately (`/v1/…` or headers), return consistent error bodies, and never break existing clients. REST isn't the only style — gRPC and GraphQL suit other needs — but it's the common language of the web.",
    ],
    steps: [
      { t: 'Name the resources', d: 'Plural nouns: /users, /users/42, /users/42/orders.' },
      { t: 'Map actions to methods', d: 'Create = POST, read = GET, replace = PUT, remove = DELETE.' },
      { t: 'Return honest status codes', d: '2xx success, 4xx the caller erred, 5xx the server did.' },
      { t: 'Stay stateless and evolvable', d: 'Auth on every call; add fields, never silently change meaning.' },
    ],
    tryIt: ['Send `GET /users/1` repeatedly: nothing changes (safe).', 'Tick “Send each request twice”, then `POST /users`: two users appear — not idempotent!', 'Do the same with `PUT /users/1` and `DELETE /users/1` and compare.', 'Delete user 1, then `GET` it: watch the 404.'],
    terms: [{ t: 'Idempotent', d: 'Repeating the call leaves the system in the same state as calling it once.' }, { t: 'Safe method', d: 'Read-only: GET and HEAD must not change state.' }, { t: 'Resource', d: 'A thing identified by a URL, such as /orders/7.' }],
    use: ['Public and internal HTTP APIs consumed by many clients.', 'CRUD-style domains where resources map cleanly to tables.', 'Anything benefiting from HTTP caching and tooling.'],
    watch: ['Verbs in URLs (/deleteUser) and 200-with-error responses.', 'Making POST retryable without idempotency keys.', 'Breaking changes without versioning.'],
    code: { title: 'Express: resource routes with proper status codes', lang: 'js', src: `app.get('/users/:id', async (req, res) => {
  const user = await db.users.find(req.params.id);
  return user ? res.json(user) : res.status(404).json({ error: 'not_found' });
});

app.post('/users', async (req, res) => {
  const user = await db.users.create(req.body);        // not idempotent
  res.status(201).location('/users/' + user.id).json(user);
});

app.put('/users/:id', async (req, res) => {              // idempotent: same body, same result
  const user = await db.users.replace(req.params.id, req.body);
  res.json(user);
});

app.delete('/users/:id', async (req, res) => {           // idempotent: gone is gone
  await db.users.remove(req.params.id);
  res.status(204).end();
});` },
    real: 'Stripe, GitHub and Twilio expose resource-oriented HTTP APIs; Roy Fielding defined REST in his 2000 dissertation, and Stripe popularised idempotency keys for safe POST retries.',
    quiz: { q: 'A mobile client times out on `PUT /users/7` and wants to retry. Is that safe?', options: ['No, never retry writes', 'Yes — PUT is idempotent, so the repeat has the same effect', 'Only if you switch it to POST', 'Only with GraphQL'], answer: 1, why: 'PUT replaces the resource with the same representation, so applying it twice equals applying it once.' },
  },
  {
    id: 'microservices', n: 42, cat: 'architecture', icon: '🧩', title: 'Microservices architecture',
    tagline: 'Split one big deployable into small independently owned services.',
    problem: "Your monolith has 200 engineers. A one-line fix needs a full regression suite, release trains take two weeks, search traffic forces you to scale the whole app, and one memory leak in recommendations takes checkout down.",
    idea: [
      "A **microservices** architecture splits the application into small services, each owning one business capability (Catalog, Cart, Payments) and **its own data**. Each is built, deployed and scaled independently, talks to others over the network (REST, gRPC, events) and can use the technology that suits it. Teams map to services, so they release without coordinating.",
      "The wins: **independent scaling** (scale only hot services), **fault isolation** (bulkheads, lesson 26), **team autonomy**, and **faster, safer deploys**. The costs are real: network calls replace function calls (latency, timeouts, partial failure), data consistency becomes a distributed problem (sagas, lesson 32), and you now need service discovery, API gateways (22), tracing (28), CI/CD for dozens of pipelines and strong observability.",
      "Don't start here. A well-structured **modular monolith** is often the right first step; split along **bounded contexts** once team size or scaling needs justify the operational tax. Avoid a *distributed monolith*: services that must deploy together or share a database get the cost of both worlds.",
    ],
    steps: [
      { t: 'Find the seams', d: 'Split by business capability / bounded context, not by technical layer.' },
      { t: 'Give each service its data', d: 'No shared tables; share through APIs and events.' },
      { t: 'Communicate over the network', d: 'Sync (REST/gRPC) for queries, async events for reactions.' },
      { t: 'Automate everything', d: 'Per-service CI/CD, monitoring, tracing and scaling.' },
    ],
    tryIt: ['Raise search traffic to ×8 in monolith mode: the whole app multiplies.', 'Switch to microservices: only Search scales.', 'Tick “Search crashes (memory leak)” in each mode.', 'Compare relative cost and what stays available.'],
    terms: [{ t: 'Bounded context', d: 'A boundary inside which a model and its language are consistent.' }, { t: 'Distributed monolith', d: 'Services so coupled they can only deploy together.' }, { t: 'Database per service', d: 'Each service privately owns its data store.' }],
    use: ['Large organisations with many autonomous teams.', 'Parts of the system with very different scaling profiles.', 'Mixed technology needs or regulatory isolation.'],
    watch: ['Premature splitting multiplies complexity for small teams.', 'Chatty calls and shared databases erase the benefits.', 'Distributed transactions and debugging are hard.'],
    code: { title: 'docker-compose: independent services, own datastores', lang: 'yaml', src: `services:
  catalog:   { build: ./catalog,   ports: ["8001:8000"], environment: { DB_URL: postgres://catalog-db/app } }
  cart:      { build: ./cart,      ports: ["8002:8000"], environment: { REDIS_URL: redis://cart-cache } }
  payments:  { build: ./payments,  ports: ["8003:8000"], environment: { DB_URL: postgres://pay-db/app } }
  gateway:   { build: ./gateway,   ports: ["80:8080"],   depends_on: [catalog, cart, payments] }
  catalog-db: { image: postgres:16 }
  pay-db:     { image: postgres:16 }
  cart-cache: { image: redis:7 }` },
    real: 'Amazon and Netflix famously moved from monoliths to hundreds of services; Shopify, Basecamp and Segment later publicised retreating to a modular monolith (or consolidating) when the overhead outweighed the benefit.',
    quiz: { q: 'Which is the clearest sign you have a “distributed monolith”?', options: ['Many small repos', 'Services share a database and must be deployed together', 'You use Kubernetes', 'Services communicate via events'], answer: 1, why: 'Shared data and lock-step deploys mean services are not independent, so you pay microservice costs without the benefits.' },
  },
  {
    id: 'authn-authz', n: 43, cat: 'architecture', icon: '🔐', title: 'Authentication & authorization',
    tagline: 'Who are you? And what are you allowed to do?',
    problem: "Anyone who guesses `/admin/refund?order=991` can refund it. Another bug lets a logged-in customer view *someone else's* invoice by changing the ID. Both are the same mistake: treating “logged in” as “allowed”.",
    idea: [
      "**Authentication (AuthN)** proves *who* the caller is: a password, passkey, one-time code or a signed token (lesson 38). **Authorization (AuthZ)** decides *what that identity may do*. They are separate checks, and authorization must run on **every request, on the server**, close to the data. Failing authentication returns `401`; being authenticated but forbidden returns `403`.",
      "Common models: **RBAC** (roles such as `admin`, `support`, each holding permissions), **ABAC / policy-based** (rules over attributes: *“a user may edit a document if they own it and it is not locked”*) and **ACLs / relationship-based** (Google Zanzibar style: *“Alice is an editor of this folder”*). Always apply **least privilege**, and beware **IDOR** (insecure direct object reference): checking the role but not the *ownership* of the specific resource is the number-one real-world authorization bug.",
      "Keep sessions safe: hash passwords with a slow algorithm (argon2/bcrypt), use MFA, keep tokens short-lived, rotate refresh tokens, protect cookies (`HttpOnly`, `Secure`, `SameSite`) and log security-relevant events. Centralise policy so it is not re-implemented, subtly differently, in every endpoint.",
    ],
    steps: [
      { t: 'Authenticate', d: 'Verify credentials or a token; establish an identity.' },
      { t: 'Load permissions', d: 'Roles, scopes or relationships for that identity.' },
      { t: 'Authorize the action on the resource', d: 'Role allows it? And does this user own/can access *this* object?' },
      { t: 'Respond and audit', d: '401 / 403 / 200 — and log the decision.' },
    ],
    tryIt: ['Browse as “Anonymous” and press each action: 401 vs 200.', 'Switch to Alice (user) and try “Delete any user”: 403.', 'Tick “Target is someone else’s data”: Alice can no longer edit it, even though her role allows editing.', 'Admin can do all four — note the least-privilege risk.'],
    terms: [{ t: 'RBAC', d: 'Permissions granted via roles.' }, { t: 'IDOR', d: 'Accessing an object by ID without an ownership check.' }, { t: 'Least privilege', d: 'Grant the minimum access required.' }],
    use: ['Every endpoint that touches non-public data.', 'Multi-tenant SaaS needing per-tenant isolation.', 'Admin tools and sensitive operations.'],
    watch: ['Checking the role but not resource ownership (IDOR).', 'Authorizing only in the UI; the API stays open.', 'Confusing 401 and 403 or leaking existence via error messages.'],
    code: { title: 'Authorization middleware: role AND ownership', lang: 'js', src: `const can = (user, action, resource) => {
  if (!user) return false;
  if (user.role === 'admin') return true;
  if (action === 'invoice:read') return resource.ownerId === user.id;   // ownership check!
  if (action === 'profile:edit') return resource.id === user.id;
  return false;
};

app.get('/invoices/:id', authenticate, async (req, res) => {
  const invoice = await db.invoices.find(req.params.id);
  if (!invoice) return res.sendStatus(404);
  if (!can(req.user, 'invoice:read', invoice)) return res.sendStatus(403);
  res.json(invoice);
});` },
    real: 'OWASP ranks Broken Access Control #1 in its Top 10; Google’s Zanzibar powers authorization across Drive and YouTube, and open-source descendants (SpiceDB, OpenFGA) bring relationship-based access control to everyone.',
    quiz: { q: 'A logged-in user changes `/invoices/123` to `/invoices/124` and sees another customer’s invoice. What is missing?', options: ['Stronger password hashing', 'An authorization (ownership) check on the resource', 'A bigger server', 'HTTPS'], answer: 1, why: 'Authentication succeeded; the server never verified this user may access this particular invoice (an IDOR).' },
  },
  {
    id: 'consistent-hashing', n: 44, cat: 'scale', icon: '💍', title: 'Consistent hashing',
    tagline: 'Add or remove a node and only a small slice of keys moves.',
    problem: "You spread cache keys over 4 servers with `hash(key) % 4`. Add a fifth and `% 5` remaps nearly every key — the whole cache goes cold and the database is flattened. Sharding has the same problem.",
    idea: [
      "**Consistent hashing** places both **nodes and keys on a circular hash space (the ring)**. A key belongs to the first node found clockwise from its position. When a node joins, it takes over only the keys between itself and its predecessor; when one leaves, only its keys move to the next node. On average just **K/N keys** relocate, instead of nearly all.",
      "Plain rings can be lopsided, because few random points give uneven arcs. **Virtual nodes** fix that: each physical server owns many points (say 100–200) on the ring, smoothing the load and letting you weight bigger machines. Replication is easy too: store each key on the next *R* distinct nodes clockwise.",
      "It underpins distributed caches (memcached clients), Dynamo-style databases (Cassandra, DynamoDB, Riak), CDNs and load balancers wanting stickiness. Related: *rendezvous hashing* and *jump hash* solve the same problem differently.",
    ],
    steps: [
      { t: 'Hash nodes onto a ring', d: 'Each server (and its virtual nodes) gets positions 0…2³²-1.' },
      { t: 'Hash the key', d: 'Same hash function, same ring.' },
      { t: 'Walk clockwise', d: 'The first node you meet owns the key.' },
      { t: 'Membership changes', d: 'Only the neighbouring arc is reassigned.' },
    ],
    tryIt: ['Press “Add node”: compare % moved for modulo vs ring.', 'Press “Remove node” a couple of times.', 'Set virtual nodes to 1, then 100 and watch the load balance (max/avg) improve.', 'Keep adding nodes: the ring moves ≈ 1/N of keys each time.'],
    terms: [{ t: 'Ring', d: 'A circular hash space where the end wraps to the start.' }, { t: 'Virtual node', d: 'One of many ring points owned by a physical node.' }, { t: 'Rebalancing', d: 'Moving data when membership changes.' }],
    use: ['Distributed caches and sharded stores that scale elastically.', 'Sticky routing and load balancing.', 'Peer-to-peer and Dynamo-style databases.'],
    watch: ['Too few virtual nodes give hot spots.', 'A hot *key* is still hot — hashing doesn’t fix skew.', 'Moved keys still need data migration.'],
    code: { title: 'A tiny consistent-hash ring with virtual nodes', lang: 'js', src: `class Ring {
  constructor(vnodes = 100) { this.vnodes = vnodes; this.points = []; }   // sorted [{h, node}]
  add(node)    { for (let i = 0; i < this.vnodes; i++) this.points.push({ h: hash(node + '#' + i), node });
                 this.points.sort((a, b) => a.h - b.h); }
  remove(node) { this.points = this.points.filter((p) => p.node !== node); }
  get(key) {
    const h = hash(key);
    // first point clockwise from h (binary search in real code), wrap to the start
    return (this.points.find((p) => p.h >= h) ?? this.points[0]).node;
  }
}` },
    real: 'Amazon’s Dynamo paper (2007) popularised it; Cassandra, Riak, Akamai’s CDN and many memcached clients use it, and Discord uses consistent hashing to route guilds to servers.',
    quiz: { q: 'With `hash(key) % N` you go from 9 to 10 servers. Roughly what fraction of keys move?', options: ['About 10%', 'About 50%', 'About 90%', 'None'], answer: 2, why: 'Changing the modulus remaps most keys. Consistent hashing would move only about 1/10 of them.' },
  },
  {
    id: 'thread-pooling', n: 45, cat: 'scale', icon: '🧵', title: 'Thread pooling',
    tagline: 'Reuse a bounded set of workers instead of spawning one per task.',
    problem: "Your server starts a new thread for every request. At 50 requests per second it's fine; at 5,000, thousands of threads thrash the CPU with context switches, eat memory for stacks, and the process dies of out-of-memory.",
    idea: [
      "A **thread pool** keeps a fixed (or bounded) number of worker threads alive and feeds them tasks from a **queue**. Creating threads is expensive (stack memory, OS scheduling) and unbounded concurrency is dangerous: too many runnable threads means more time spent **context switching** than doing work. A pool caps concurrency, reuses threads and gives you a natural place to apply back-pressure (lesson 57).",
      "Sizing depends on the work. **CPU-bound** tasks: about *cores (+1)* threads — more won't help. **I/O-bound** tasks spend most time waiting, so use more: roughly `cores × (1 + wait/compute)`. Always **bound the queue** and choose a rejection policy (block the caller, drop, run on the caller). Keep separate pools per dependency so a slow one can't starve the rest (bulkheads, lesson 26).",
      "Event-loop runtimes (Node.js, Nginx) and async I/O or virtual threads (Go goroutines, Java 21) reduce the need for huge thread counts — but pools remain everywhere: web servers, database drivers, `ExecutorService`, worker processes.",
    ],
    steps: [
      { t: 'Create workers once', d: 'N threads start at boot and wait for work.' },
      { t: 'Submit tasks to a queue', d: 'Requests enqueue instead of spawning threads.' },
      { t: 'Workers pull and run', d: 'A free worker takes the next task; busy ones keep going.' },
      { t: 'Bound and reject', d: 'A full queue triggers a rejection policy, protecting the process.' },
    ],
    tryIt: ['Mode “Pool of 8”, tasks 0.5 s, rate 40/s: watch queue and rejects.', 'Switch to “Thread per request” at the same load.', 'Raise the rate to 120/s: unbounded threads thrash and then crash.', 'Try pool sizes 2, 8, 32 — more isn’t always better.'],
    terms: [{ t: 'Context switch', d: 'The CPU swapping between threads, which costs time.' }, { t: 'Work queue', d: 'Buffer of tasks waiting for a free worker.' }, { t: 'Rejection policy', d: 'What to do when the queue is full.' }],
    use: ['Servers handling many short tasks.', 'Isolating slow dependencies with dedicated pools.', 'Limiting parallelism to protect a downstream system.'],
    watch: ['Unbounded queues hide overload until memory runs out.', 'Pools too small cause latency; too large cause thrashing.', 'Blocking calls inside event-loop or small pools can deadlock them.'],
    code: { title: 'Java: bounded pool with a rejection policy', lang: 'java', src: `ExecutorService pool = new ThreadPoolExecutor(
    8, 8,                                   // core / max threads
    0L, TimeUnit.MILLISECONDS,
    new ArrayBlockingQueue<>(200),          // BOUNDED queue
    new ThreadPoolExecutor.CallerRunsPolicy() // back-pressure: caller does the work
);
pool.submit(() -> handle(request));` },
    real: 'Tomcat defaults to ~200 request threads, Netty/Node keep few event-loop threads and offload blocking work to pools, and Java 21’s virtual threads make “thread per task” cheap again.',
    quiz: { q: 'Why bound the work queue of a thread pool?', options: ['To make tasks run faster', 'So overload is rejected early instead of silently exhausting memory', 'Queues are illegal when unbounded', 'To use more threads'], answer: 1, why: 'An unbounded queue just converts overload into growing latency and eventually out-of-memory.' },
  },
  {
    id: 'design-patterns', n: 46, cat: 'design', icon: '🧰', title: 'Design patterns',
    tagline: 'Named, reusable solutions to problems that keep coming back.',
    problem: "Three teams each invented their own way to swap payment providers, notify listeners and add logging to calls. Code reviews devolve into arguments because nobody shares vocabulary for what they built.",
    idea: [
      "**Design patterns** are proven, named solutions to recurring design problems, popularised by the “Gang of Four”. They are a shared vocabulary: saying “use a Strategy here” conveys a structure in three words. They fall into **creational** (how objects are made: Factory, Builder, Singleton), **structural** (how they're composed: Adapter, Decorator, Facade, Proxy) and **behavioural** (how they interact: Strategy, Observer, Command, State) patterns.",
      "Backend favourites: **Strategy** (swap algorithms at runtime — payment providers, pricing rules), **Observer** (publish events to listeners — the in-process version of pub/sub, lesson 67), **Decorator** (wrap behaviour — logging, caching, retries, auth middleware), **Adapter** (wrap a third-party API behind your interface), **Factory** (create the right implementation) and **Repository** (hide persistence).",
      "Patterns are tools, not goals. Reach for one when you feel the pain (a growing `if/else` on type, copy-pasted wrappers); don't pre-apply them. Over-engineered pattern soup is worse than a simple function. Many patterns shrink to a function or a closure in modern languages.",
    ],
    steps: [
      { t: 'Spot the recurring pain', d: 'Branching on type, tangled notifications, duplicated wrappers.' },
      { t: 'Recall the pattern', d: 'Strategy, Observer, Decorator, Adapter...' },
      { t: 'Apply the smallest version', d: 'Often an interface plus a map, or a higher-order function.' },
      { t: 'Name it in code and docs', d: 'So the next reader recognises it instantly.' },
    ],
    tryIt: ['**Strategy:** switch the shipping strategy and re-quote the same cart.', '**Observer:** subscribe/unsubscribe listeners, then publish an event.', '**Decorator:** stack Logging, Cache and Retry around one call.', 'Notice the caller never changed in any of them.'],
    terms: [{ t: 'Strategy', d: 'Interchangeable algorithms behind one interface.' }, { t: 'Observer', d: 'Subjects notify subscribers without knowing who they are.' }, { t: 'Decorator', d: 'Wrap an object to add behaviour while keeping its interface.' }],
    use: ['Provider-swappable integrations (payments, email, storage).', 'Cross-cutting concerns like caching and retries.', 'Event hooks and plugin systems.'],
    watch: ['Pattern-itis: abstraction without a real need.', 'Singletons as hidden global state hurt testing.', 'Misapplied patterns make code harder to read.'],
    code: { title: 'Strategy + Decorator in a few lines', lang: 'js', src: `// Strategy: interchangeable pricing rules
const pricing = {
  standard: (cart) => cart.total,
  member:   (cart) => cart.total * 0.9,
  blackFri: (cart) => cart.total * 0.7,
};
const price = (cart, kind) => pricing[kind](cart);

// Decorator: add behaviour without changing the function
const withLogging = (fn) => async (...a) => { console.time(fn.name); try { return await fn(...a); } finally { console.timeEnd(fn.name); } };
const withRetry   = (fn, n = 3) => async (...a) => { for (let i = 0; ; i++) { try { return await fn(...a); } catch (e) { if (i >= n) throw e; } } };
const getUser = withLogging(withRetry(fetchUser));` },
    real: 'The 1994 book *Design Patterns* named 23 of them; Express/Koa middleware is a Decorator chain, Spring’s AOP and Python decorators are the same idea, and every pub/sub client is an Observer.',
    quiz: { q: 'You have a long `if (provider === "stripe") … else if (provider === "paypal") …` block. Which pattern fits?', options: ['Singleton', 'Strategy', 'Observer', 'Facade'], answer: 1, why: 'Strategy replaces branching on type with interchangeable implementations behind one interface.' },
  },
  {
    id: 'solid', n: 47, cat: 'design', icon: '🧱', title: 'SOLID principles',
    tagline: 'Five habits that keep code easy to change.',
    problem: "Adding one new discount type means editing six files, breaking two unrelated tests and redeploying the whole billing module. Every “small” change is scary because everything knows about everything.",
    idea: [
      "**SOLID** is five object-oriented design guidelines for code that stays flexible as it grows. **S — Single Responsibility:** a module has one reason to change. **O — Open/Closed:** extend behaviour by adding code, not editing tested code. **L — Liskov Substitution:** a subtype must be usable anywhere its parent is, without surprises. **I — Interface Segregation:** many small, focused interfaces beat one fat one. **D — Dependency Inversion:** depend on abstractions, not concrete details (lesson 48).",
      "They all push toward the same goal: **low coupling, high cohesion**. A class that parses, validates, saves and emails (SRP violation) changes whenever any of those do. A big `switch` on type (OCP violation) must be opened for every new case. A `Penguin` inheriting `fly()` (LSP violation) breaks callers that trust birds to fly.",
      "They are heuristics, not laws. Applied dogmatically they produce needless interfaces; applied with judgement — at the boundaries that actually change — they make systems cheaper to evolve and far easier to test. Many apply equally to functions and modules, not just classes.",
    ],
    steps: [
      { t: 'Find what changes together', d: 'Group code by reason to change (SRP).' },
      { t: 'Put variation behind an interface', d: 'New behaviour = new implementation (OCP, DIP).' },
      { t: 'Keep subtypes honest', d: 'Substitutable without surprising callers (LSP).' },
      { t: 'Slim the interfaces', d: 'Clients depend only on what they use (ISP).' },
    ],
    tryIt: ['Pick each letter and read the smell vs the fix.', 'Toggle “After refactor” and compare the code.', 'Press “Add a new requirement” and watch how many existing files must change.', 'Count: before vs after for every principle.'],
    terms: [{ t: 'Cohesion', d: 'How strongly the things in a module belong together.' }, { t: 'Coupling', d: 'How much modules depend on each other’s details.' }, { t: 'Abstraction', d: 'An interface that hides implementation detail.' }],
    use: ['Code that changes often (pricing rules, integrations).', 'Libraries and shared modules with many consumers.', 'Designing for testability.'],
    watch: ['Over-abstracting code that never changes.', 'Inheritance used for reuse instead of substitutability.', 'Interface-per-class boilerplate with one implementation.'],
    code: { title: 'Open/Closed: add a discount without editing existing code', lang: 'ts', src: `interface Discount { applies(cart: Cart): boolean; apply(total: number): number }

class Member implements Discount { applies = (c: Cart) => c.isMember; apply = (t: number) => t * 0.9; }
class Bulk   implements Discount { applies = (c: Cart) => c.items > 10; apply = (t: number) => t * 0.95; }
// NEW requirement: just add a class and register it. checkout() is untouched.
class Coupon implements Discount { applies = (c: Cart) => !!c.coupon;  apply = (t: number) => t - 5; }

const checkout = (cart: Cart, rules: Discount[]) =>
  rules.filter((r) => r.applies(cart)).reduce((t, r) => r.apply(t), cart.total);` },
    real: 'Robert C. Martin collected the principles in the early 2000s; frameworks like Spring and ASP.NET Core are built around Dependency Inversion, and plugin architectures (VS Code extensions, ESLint rules) are Open/Closed in action.',
    quiz: { q: 'Which principle says to add a new payment type by adding a class instead of editing a giant `switch`?', options: ['Single Responsibility', 'Open/Closed', 'Interface Segregation', 'Liskov Substitution'], answer: 1, why: 'Open/Closed: software entities should be open for extension but closed for modification.' },
  },
  {
    id: 'dependency-injection', n: 48, cat: 'design', icon: '💉', title: 'Dependency injection',
    tagline: "Don't build your collaborators — be handed them.",
    problem: "`OrderService` does `new StripeGateway()` inside its constructor. Unit tests now charge real cards, take 800 ms, fail when Stripe is down, and switching providers means editing the service.",
    idea: [
      "**Dependency Injection (DI)** means a component receives the things it depends on (database, payment gateway, clock, logger) from the outside instead of creating them itself. It is the practical form of the *Dependency Inversion* principle (lesson 47): `OrderService` depends on a `PaymentGateway` **interface**, and the wiring code decides whether that is Stripe, PayPal or an in-memory fake.",
      "The simplest form is **constructor injection**: pass dependencies as constructor (or function) parameters. A **composition root** — one place near `main()` — builds the object graph. An **IoC container** (Spring, .NET’s built-in DI, NestJS, Guice, Dagger) can automate that wiring and manage lifetimes (singleton, per-request, transient). You don't need a framework: manual injection is often clearest.",
      "Benefits: **testability** (inject fakes — fast, deterministic), **flexibility** (swap implementations per environment), and **explicit dependencies** visible in the constructor. Watch for the *service locator* anti-pattern (reaching into a global registry), long constructors that signal a class doing too much, and over-using containers for trivial apps.",
    ],
    steps: [
      { t: 'Define an abstraction', d: 'An interface for what the component needs (PaymentGateway).' },
      { t: 'Accept it, don’t create it', d: 'Constructor or function parameter.' },
      { t: 'Wire at the edge', d: 'A composition root picks real or fake implementations.' },
      { t: 'Test with fakes', d: 'Inject an in-memory implementation; no network, no flakiness.' },
    ],
    tryIt: ['Choose “Hard-coded dependency” and run the unit test.', 'Switch to “Injected” with the Fake gateway: instant and deterministic.', 'Inject the Real gateway in “Production” and see the same code charge for real.', 'Toggle “Stripe is down” — only the hard-coded version breaks tests.'],
    terms: [{ t: 'Composition root', d: 'The one place where the object graph is assembled.' }, { t: 'IoC container', d: 'A framework that builds and injects dependencies for you.' }, { t: 'Test double', d: 'A fake, stub or mock standing in for a real dependency.' }],
    use: ['Anything with external side effects: DB, HTTP, email, time.', 'Services that need different behaviour per environment.', 'Code you want to unit-test quickly.'],
    watch: ['Service locators hide dependencies.', 'Constructors with 10 parameters: split the class.', 'Container magic can make wiring hard to trace.'],
    code: { title: 'Constructor injection (no framework needed)', lang: 'ts', src: `interface PaymentGateway { charge(cents: number, token: string): Promise<string> }

class OrderService {
  constructor(private readonly pay: PaymentGateway, private readonly clock: () => Date) {}
  async place(cents: number, token: string) {
    const receipt = await this.pay.charge(cents, token);
    return { receipt, at: this.clock() };
  }
}

// composition root
const prod = new OrderService(new StripeGateway(process.env.STRIPE_KEY!), () => new Date());

// test
const fake: PaymentGateway = { charge: async () => 'rcpt_test' };
const svc = new OrderService(fake, () => new Date('2025-01-01'));
expect(await svc.place(500, 'tok')).toEqual({ receipt: 'rcpt_test', at: new Date('2025-01-01') });` },
    real: 'Spring (Java), ASP.NET Core, NestJS, Angular and Dagger/Hilt (Android) are built around DI; in Go and Node, passing dependencies as function/struct parameters is the idiomatic equivalent.',
    quiz: { q: 'The main reason `OrderService` should receive its `PaymentGateway` instead of calling `new StripeGateway()`:', options: ['Constructors are slow', 'It can be swapped or faked without changing the service, making it testable', 'Stripe forbids `new`', 'It reduces memory'], answer: 1, why: 'Injecting an abstraction decouples the service from a concrete provider, enabling fakes in tests and easy swaps.' },
  },
];
