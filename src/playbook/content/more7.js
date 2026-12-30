export const MORE7 = [
  {
    id: 'microservices', n: 81, cat: 'architecture', icon: '🧩', title: 'Microservices architecture',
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
  # trust = no password: for local development only
  catalog-db: { image: postgres:16, environment: { POSTGRES_DB: app, POSTGRES_HOST_AUTH_METHOD: trust } }
  pay-db:     { image: postgres:16, environment: { POSTGRES_DB: app, POSTGRES_HOST_AUTH_METHOD: trust } }
  cart-cache: { image: redis:7 }` },
    real: 'Amazon and Netflix famously moved from monoliths to hundreds of services; Segment later merged more than 140 services back into one when the overhead outweighed the benefit, and Shopify chose a modular monolith instead of microservices.',
    quiz: { q: 'Which is the clearest sign you have a “distributed monolith”?', options: ['Services share a database and must be deployed together', 'Services are written in different languages', 'Services send each other events through a broker'], answer: 0, why: 'Shared data and lock-step deploys mean services are not independent, so you pay microservice costs without the benefits.', notes: ['', 'That is allowed, and often a sign that they are independent.', 'Events usually reduce coupling between services.'] },
  },
  {
    id: 'authn-authz', n: 82, cat: 'architecture', icon: '🔐', title: 'Authentication & authorization',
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
    tryIt: ['Browse as “Anonymous” and press each action: 401 vs 200.', 'Switch to Alice (user) and try “Delete any user”: 403.', 'Tick “Target is someone else’s data”: Alice can no longer edit it, even though her role allows editing.', 'Admin can do all of them — note the least-privilege risk.'],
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
    quiz: { q: 'A logged-in user changes `/invoices/123` to `/invoices/124` and sees another customer’s invoice. What is missing?', options: ['An ownership check on the invoice', 'A stronger login, such as two-factor authentication', 'Random ids instead of numbers in the URL'], answer: 0, why: 'Authentication succeeded; the server never verified this user may access this particular invoice (an IDOR).', notes: ['', 'The user is really who they say they are. The login worked.', 'Harder to guess, but anyone who gets a link can still open the invoice.'] },
  },
  {
    id: 'thread-pooling', n: 83, cat: 'scale', icon: '🧵', title: 'Thread pooling',
    tagline: 'Reuse a bounded set of workers instead of spawning one per task.',
    problem: "Your server starts a new thread for every request. At 50 requests per second it's fine; at 5,000, thousands of threads thrash the CPU with context switches, eat memory for stacks, and the process dies of out-of-memory.",
    idea: [
      "A **thread pool** keeps a fixed (or bounded) number of worker threads alive and feeds them tasks from a **queue**. Creating threads is expensive (stack memory, OS scheduling) and unbounded concurrency is dangerous: too many runnable threads means more time spent **context switching** than doing work. A pool caps concurrency, reuses threads and gives you a natural place to apply back-pressure (lesson 50).",
      "Sizing depends on the work. **CPU-bound** tasks: about *cores (+1)* threads — more won't help. **I/O-bound** tasks spend most time waiting, so use more: roughly `cores × (1 + wait/compute)`. Always **bound the queue** and choose a rejection policy (block the caller, drop, run on the caller). Keep separate pools per dependency so a slow one can't starve the rest (bulkheads, lesson 26).",
      "Event-loop runtimes (Node.js, Nginx) and async I/O or virtual threads (Go goroutines, Java 21) reduce the need for huge thread counts — but pools remain everywhere: web servers, database drivers, `ExecutorService`, worker processes.",
    ],
    steps: [
      { t: 'Create workers once', d: 'N threads start at boot and wait for work.' },
      { t: 'Submit tasks to a queue', d: 'Requests enqueue instead of spawning threads.' },
      { t: 'Workers pull and run', d: 'A free worker takes the next task; busy ones keep going.' },
      { t: 'Bound and reject', d: 'A full queue triggers a rejection policy, protecting the process.' },
    ],
    tryIt: ['Thread pool of size 8, task CPU time 0.50 s, arrival rate 40/s: watch queue and rejects.', 'Switch to “Thread per request” at the same load.', 'Raise the rate to 120/s: unbounded threads thrash and then crash.', 'Try pool sizes 2, 8, 32 — more isn’t always better.'],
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
    quiz: { q: 'Why bound the work queue of a thread pool?', options: ['So overload is rejected early instead of filling memory', 'So each task gets a thread sooner', 'So tasks finish in the order they arrived'], answer: 0, why: 'An unbounded queue just converts overload into growing latency and eventually out-of-memory.', notes: ['', 'A bound does not add threads. Tasks that are accepted still wait.', 'A queue may start tasks in order, bounded or not, but they can finish in any order.'] },
  },
  {
    id: 'design-patterns', n: 84, cat: 'architecture', icon: '🧰', title: 'Design patterns',
    tagline: 'Named, reusable solutions to problems that keep coming back.',
    problem: "Three teams each invented their own way to swap payment providers, notify listeners and add logging to calls. Code reviews devolve into arguments because nobody shares vocabulary for what they built.",
    idea: [
      "**Design patterns** are proven, named solutions to recurring design problems, popularised by the “Gang of Four”. They are a shared vocabulary: saying “use a Strategy here” conveys a structure in three words. They fall into **creational** (how objects are made: Factory, Builder, Singleton), **structural** (how they're composed: Adapter, Decorator, Facade, Proxy) and **behavioural** (how they interact: Strategy, Observer, Command, State) patterns.",
      "Backend favourites: **Strategy** (swap algorithms at runtime — payment providers, pricing rules), **Observer** (publish events to listeners — the in-process version of pub/sub, lesson 97), **Decorator** (wrap behaviour — logging, caching, retries, auth middleware), **Adapter** (wrap a third-party API behind your interface), **Factory** (create the right implementation) and **Repository** (hide persistence).",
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
const withLogging = (fn, name) => async (...a) => { const t = Date.now(); try { return await fn(...a); } finally { console.log(name, Date.now() - t, 'ms'); } };
const withRetry   = (fn, n = 3) => async (...a) => { for (let i = 0; ; i++) { try { return await fn(...a); } catch (e) { if (i >= n) throw e; } } };
const getUser = withLogging(withRetry(fetchUser), 'getUser');` },
    real: 'The 1994 book *Design Patterns* named 23 of them; Koa middleware wraps the next handler much like a Decorator, Spring’s AOP and Python decorators are the same idea, and every pub/sub client is an Observer.',
    quiz: { q: 'You have a long `if (provider === "stripe") … else if (provider === "paypal") …` block. Which pattern fits?', options: ['Strategy', 'Factory Method, so each provider is created in one place', 'Observer, so each provider reacts to the payment'], answer: 0, why: 'Strategy replaces branching on type with interchangeable implementations behind one interface.', notes: ['', 'A factory helps you create the object, but the varying behaviour still needs a common interface.', 'Observer notifies many listeners. Here exactly one provider must do the work.'] },
  },
  {
    id: 'solid', n: 85, cat: 'architecture', icon: '🧱', title: 'SOLID principles',
    tagline: 'Five habits that keep code easy to change.',
    problem: "Adding one new discount type means editing six files, breaking two unrelated tests and redeploying the whole billing module. Every “small” change is scary because everything knows about everything.",
    idea: [
      "**SOLID** is five object-oriented design guidelines for code that stays flexible as it grows. **S — Single Responsibility:** a module has one reason to change. **O — Open/Closed:** extend behaviour by adding code, not editing tested code. **L — Liskov Substitution:** a subtype must be usable anywhere its parent is, without surprises. **I — Interface Segregation:** many small, focused interfaces beat one fat one. **D — Dependency Inversion:** depend on abstractions, not concrete details (lesson 86).",
      "They all push toward the same goal: **low coupling, high cohesion**. A class that parses, validates, saves and emails (SRP violation) changes whenever any of those do. A big `switch` on type (OCP violation) must be opened for every new case. A `Penguin` inheriting `fly()` (LSP violation) breaks callers that trust birds to fly.",
      "They are heuristics, not laws. Applied dogmatically they produce needless interfaces; applied with judgement — at the boundaries that actually change — they make systems cheaper to evolve and far easier to test. Many apply equally to functions and modules, not just classes.",
    ],
    steps: [
      { t: 'Find what changes together', d: 'Group code by reason to change (SRP).' },
      { t: 'Put variation behind an interface', d: 'New behaviour = new implementation (OCP, DIP).' },
      { t: 'Keep subtypes honest', d: 'Substitutable without surprising callers (LSP).' },
      { t: 'Slim the interfaces', d: 'Clients depend only on what they use (ISP).' },
    ],
    tryIt: ['Pick each letter and read the smell vs the fix.', 'Toggle “After refactor” and compare the code.', 'Press the “New requirement” button and watch how many existing files must change.', 'Count: before vs after for every principle.'],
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
    quiz: { q: 'Which principle says to add a new payment type by adding a class instead of editing a giant `switch`?', options: ['Open/Closed', 'Single Responsibility', 'Liskov Substitution'], answer: 0, why: 'Open/Closed: software entities should be open for extension but closed for modification.', notes: ['', 'It says a class should have one reason to change. It is not about adding new types.', 'It says a subtype must work wherever its parent does. That is about correct subtypes.'] },
  },
  {
    id: 'dependency-injection', n: 86, cat: 'architecture', icon: '💉', title: 'Dependency injection',
    tagline: "Don't build your collaborators — be handed them.",
    problem: "`OrderService` does `new StripeGateway()` inside its constructor. Unit tests now charge real cards, take 800 ms, fail when Stripe is down, and switching providers means editing the service.",
    idea: [
      "**Dependency Injection (DI)** means a component receives the things it depends on (database, payment gateway, clock, logger) from the outside instead of creating them itself. It is the practical form of the *Dependency Inversion* principle (lesson 85): `OrderService` depends on a `PaymentGateway` **interface**, and the wiring code decides whether that is Stripe, PayPal or an in-memory fake.",
      "The simplest form is **constructor injection**: pass dependencies as constructor (or function) parameters. A **composition root** — one place near `main()` — builds the object graph. An **IoC container** (Spring, .NET’s built-in DI, NestJS, Guice, Dagger) can automate that wiring and manage lifetimes (singleton, per-request, transient). You don't need a framework: manual injection is often clearest.",
      "Benefits: **testability** (inject fakes — fast, deterministic), **flexibility** (swap implementations per environment), and **explicit dependencies** visible in the constructor. Watch for the *service locator* anti-pattern (reaching into a global registry), long constructors that signal a class doing too much, and over-using containers for trivial apps.",
    ],
    steps: [
      { t: 'Define an abstraction', d: 'An interface for what the component needs (PaymentGateway).' },
      { t: 'Accept it, don’t create it', d: 'Constructor or function parameter.' },
      { t: 'Wire at the edge', d: 'A composition root picks real or fake implementations.' },
      { t: 'Test with fakes', d: 'Inject an in-memory implementation; no network, no flakiness.' },
    ],
    tryIt: ['Choose “Hard-coded” and run the unit test.', 'Switch to “Injected” with the Fake gateway: instant and deterministic.', 'Inject “Stripe (prod)” and see the same code charge for real.', 'Toggle “Stripe is down” — only the wiring that calls the real Stripe fails.'],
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
    quiz: { q: 'The main reason `OrderService` should receive its `PaymentGateway` instead of calling `new StripeGateway()`:', options: ['A fake or another provider can be used without changing the service', 'The gateway is created only once, so it uses less memory', 'The service no longer depends on any payment code'], answer: 0, why: 'Injecting an abstraction decouples the service from a concrete provider, enabling fakes in tests and easy swaps.', notes: ['', 'That is about object lifetime. You can inject a new object every time.', 'It still depends on the gateway interface, but not on one provider.'] },
  },
  {
    id: 'acid', n: 87, cat: 'database', icon: '🧪', title: 'ACID properties',
    tagline: 'The four promises a transaction makes about your data.',
    problem: "A transfer debits Alice, then the server crashes before crediting Bob. $30 has vanished. Or two requests overdraw an account. Or a committed order disappears after a power cut.",
    idea: [
      "A **transaction** groups several operations into one logical unit, and **ACID** describes the guarantees a good database gives it. **Atomicity:** all of it happens or none of it does — a crash mid-way rolls back the partial work. **Consistency:** a transaction moves the database from one valid state to another, never violating constraints (balance ≥ 0, foreign keys, uniqueness). **Isolation:** concurrent transactions don't see each other's half-finished work (lesson 88). **Durability:** once committed, data survives crashes and power loss (via the write-ahead log, lesson 94).",
      "Relational databases (PostgreSQL, MySQL/InnoDB, SQL Server, Oracle) provide ACID within a single node. Across services or shards you lose the free lunch — that's why 2PC (lesson 51) and sagas (lesson 32) exist. Many NoSQL systems relax some properties for scale (BASE: basically available, soft state, eventually consistent), though most now offer limited transactions.",
      "In practice: wrap related writes in `BEGIN … COMMIT`, keep transactions **short** (long ones hold locks and bloat MVCC history), let constraints enforce invariants, and handle serialization failures by retrying.",
    ],
    steps: [
      { t: 'BEGIN', d: 'Start a transaction; changes are provisional.' },
      { t: 'Do the work', d: 'Debit, credit, insert rows — checked against constraints.' },
      { t: 'COMMIT or ROLLBACK', d: 'Make everything permanent, or undo everything.' },
      { t: 'Recover after a crash', d: 'The log restores committed work and discards unfinished work.' },
    ],
    tryIt: ['Transfer $30 with “Wrap in a transaction” on and a crash mid-transfer: nothing is lost.', 'Turn the transaction off and repeat: money disappears.', 'Transfer $150 (more than Alice has): the consistency rule rejects it.', 'Watch the “Total money” invariant.'],
    terms: [{ t: 'Atomicity', d: 'All-or-nothing execution.' }, { t: 'Durability', d: 'Committed data survives crashes.' }, { t: 'Constraint', d: 'A rule the database enforces (CHECK, FK, UNIQUE).' }],
    use: ['Money movement, inventory, bookings.', 'Any multi-row invariant that must never break.', 'Order + line items + stock updates.'],
    watch: ['Long transactions block others and bloat storage.', 'ACID stops at the database boundary: API calls aren’t rolled back.', 'Isolation level changes what “isolated” really means.'],
    code: { title: 'SQL: atomic transfer with a constraint', lang: 'sql', src: `ALTER TABLE accounts ADD CONSTRAINT non_negative CHECK (balance >= 0);

BEGIN;
  UPDATE accounts SET balance = balance - 30 WHERE id = 'alice';
  UPDATE accounts SET balance = balance + 30 WHERE id = 'bob';
COMMIT;      -- both updates become durable together
-- crash before COMMIT?  -> both are undone on recovery
-- Alice has only $20?   -> the CHECK fails and the whole transaction aborts` },
    real: 'The acronym was coined by Haerder and Reuter in 1983; PostgreSQL, MySQL InnoDB and Oracle implement it with write-ahead logging, while Google Spanner and CockroachDB extend ACID across distributed nodes.',
    quiz: { q: 'The server crashes after the debit but before the credit. Which property guarantees the debit is undone?', options: ['Atomicity', 'Isolation', 'Durability'], answer: 0, why: 'Atomicity: a transaction is all-or-nothing, so partial work is rolled back on failure.', notes: ['', 'Isolation is about transactions running at the same time.', 'Durability protects work that has committed. This transaction never did.'] },
  },
  {
    id: 'isolation-levels', n: 88, cat: 'database', icon: '🪟', title: 'Transaction isolation levels',
    tagline: 'Pick how much concurrent transactions can see of each other.',
    problem: "A report reads Alice's balance twice in one transaction and gets $100 then $70. Another counts 5 orders, then 6 a moment later. Fully isolating transactions is slow, so databases let you choose — and the default may not protect you.",
    idea: [
      "**Isolation** controls what one transaction can observe of others running at the same time. Weaker isolation permits *anomalies*: **dirty read** (seeing uncommitted data that may be rolled back), **non-repeatable read** (a row changes between two reads in the same transaction) and **phantom read** (a repeated query returns new rows). The SQL standard defines four levels, each forbidding more.",
      "**Read Uncommitted** allows all three (though PostgreSQL treats it as Read Committed). **Read Committed** (default in PostgreSQL and Oracle) prevents dirty reads. **Repeatable Read** (MySQL InnoDB default) also prevents non-repeatable reads, and, in practice, PostgreSQL's snapshot version blocks phantoms too. **Serializable** behaves as if transactions ran one after another, preventing everything including *write skew* — at the cost of more aborts or blocking.",
      "Choose the **weakest level that keeps your invariants safe**. Use Read Committed for most CRUD, Repeatable Read/snapshot for consistent reports, and Serializable (with retry logic) for tricky invariants such as “at least one doctor on call”. Remember the trade-off: stronger isolation = less concurrency.",
    ],
    steps: [
      { t: 'Choose a level', d: 'Per transaction or as the database default.' },
      { t: 'Reads follow its rules', d: 'Dirty? Snapshot per statement? Snapshot per transaction?' },
      { t: 'Conflicts are detected', d: 'Blocking on locks or aborting with a serialization error.' },
      { t: 'Retry on failure', d: 'Serialization failures are normal at high isolation.' },
    ],
    tryIt: ['Pick Read Uncommitted and read the “Dirty read” row: T1 sees a value that never existed.', 'Move to Read Committed: that’s gone, but “Non-repeatable read” appears.', 'Repeatable Read fixes it; “Phantom” may remain on classic implementations.', 'Serializable shows ✓ everywhere.'],
    terms: [{ t: 'Dirty read', d: 'Reading data another transaction hasn’t committed.' }, { t: 'Phantom read', d: 'The same query returns a different set of rows.' }, { t: 'Write skew', d: 'Two transactions each read overlapping data and write different rows, breaking an invariant.' }],
    use: ['Read Committed: most OLTP workloads.', 'Repeatable Read / snapshot: consistent reports.', 'Serializable: strict invariants, with retries.'],
    watch: ['Defaults differ between databases.', 'Higher levels increase aborts and blocking.', 'Assuming “transaction” means “fully isolated”.'],
    code: { title: 'PostgreSQL: choose the level per transaction', lang: 'sql', src: `BEGIN ISOLATION LEVEL REPEATABLE READ;
  SELECT SUM(balance) FROM accounts;        -- consistent snapshot for the whole report
  SELECT COUNT(*) FROM orders;              -- same snapshot, no surprises
COMMIT;

BEGIN ISOLATION LEVEL SERIALIZABLE;
  -- ... on-call doctor logic ...
COMMIT;   -- may fail with SQLSTATE 40001: catch it and RETRY the whole transaction` },
    real: 'PostgreSQL implements Serializable Snapshot Isolation (SSI); Oracle’s “serializable” is actually snapshot isolation and still allows write skew; MySQL InnoDB defaults to Repeatable Read, while most others default to Read Committed.',
    quiz: { q: 'Within one transaction you run the same `SELECT` twice and see a different value because another transaction committed in between. Which anomaly is that?', options: ['Non-repeatable read', 'Dirty read', 'Phantom read'], answer: 0, why: 'A committed change to an already-read row between two reads is a non-repeatable read; Repeatable Read or higher prevents it.', notes: ['', 'That is reading data another transaction has not committed yet.', 'That is when new rows appear in a repeated query. Here an existing value changed.'] },
  },
  {
    id: 'deadlocks', n: 89, cat: 'database', icon: '🔒', title: 'Database deadlocks',
    tagline: 'Two transactions each hold what the other needs — and both wait forever.',
    problem: "Transaction 1 updates account A then B. Transaction 2, at the same moment, updates B then A. Each locks one row and waits for the other. Neither can proceed and your API requests hang until something is killed.",
    idea: [
      "A **deadlock** is a cycle of transactions each waiting for a lock held by the next. All four conditions must hold: mutual exclusion, hold-and-wait, no preemption and **circular wait**. Databases detect them — building a *wait-for graph* and aborting one **victim** with an error (PostgreSQL `40P01`, MySQL 1213) — or fall back on **lock timeouts**.",
      "Prevention beats detection. **Acquire locks in a consistent global order** (always lower account ID first) so a cycle can't form. Keep transactions **short**, touch as few rows as possible, avoid user interaction inside a transaction, index the columns you filter on (to avoid locking whole ranges), and use `SELECT … FOR UPDATE` deliberately (lesson 91). Prefer smaller isolation levels where safe.",
      "Deadlocks will still occasionally happen under load, so make the transaction **retryable**: catch the deadlock error and rerun the whole unit of work (with a small jittered backoff). Monitor deadlock counts and log the competing statements — they're a design smell that usually points at inconsistent lock order.",
    ],
    steps: [
      { t: 'T1 locks A', d: 'It now holds an exclusive lock on row A.' },
      { t: 'T2 locks B', d: 'T2 holds B.' },
      { t: 'Each wants the other’s row', d: 'T1 waits for B, T2 waits for A — a cycle.' },
      { t: 'The database breaks the tie', d: 'It aborts a victim; the survivor continues. Victim retries.' },
    ],
    tryIt: ['Opposite order + detector OFF: step through and see both hang.', 'Turn the detector ON: one transaction is rolled back.', 'Switch to “Both: A→B”: no deadlock ever.', 'Notice the rule: consistent order removes the cycle.'],
    terms: [{ t: 'Wait-for graph', d: 'Edges from a waiting transaction to the one it waits on; a cycle means deadlock.' }, { t: 'Victim', d: 'The transaction aborted to break a deadlock.' }, { t: 'Lock ordering', d: 'Always acquiring locks in the same global order.' }],
    use: ['Any code that updates multiple rows/tables in one transaction.', 'Transfers and inventory moves between two entities.', 'Batch jobs competing with online traffic.'],
    watch: ['Retrying only the failed statement instead of the whole transaction.', 'Long transactions widening the deadlock window.', 'Missing indexes causing gap/range locks.'],
    code: { title: 'Lock in a stable order, and retry on deadlock', lang: 'js', src: `async function transfer(from, to, amount) {
  const [first, second] = from < to ? [from, to] : [to, from];     // consistent order
  for (let attempt = 0; ; attempt++) {
    try {
      return await db.tx(async (t) => {
        await t.query('SELECT 1 FROM accounts WHERE id = $1 FOR UPDATE', [first]);
        await t.query('SELECT 1 FROM accounts WHERE id = $1 FOR UPDATE', [second]);
        await t.query('UPDATE accounts SET balance = balance - $1 WHERE id = $2', [amount, from]);
        await t.query('UPDATE accounts SET balance = balance + $1 WHERE id = $2', [amount, to]);
      });
    } catch (e) {
      if (e.code !== '40P01' || attempt >= 3) throw e;                // deadlock detected
      await sleep(Math.random() * 50 * 2 ** attempt);                  // jittered backoff
    }
  }
}` },
    real: 'PostgreSQL checks for deadlocks after `deadlock_timeout` (1 s by default); MySQL InnoDB detects them immediately and rolls back the cheapest transaction. `SHOW ENGINE INNODB STATUS` prints the latest deadlock.',
    quiz: { q: 'The most effective way to prevent most deadlocks between multi-row updates is to:', options: ['Always lock rows in the same order', 'Raise the isolation level to Serializable', 'Set a longer lock timeout'], answer: 0, why: 'A consistent lock order makes a circular wait impossible, removing the cycle at the heart of every deadlock.', notes: ['', 'Stricter levels usually cause more blocking or aborted transactions, not fewer.', 'Each transaction waits for the other, so waiting longer does not help.'] },
  },
  {
    id: 'race-conditions', n: 90, cat: 'reliability', icon: '🏁', title: 'Race conditions',
    tagline: 'When the result depends on who finishes first.',
    problem: "Two users like the same post at the same instant. Each request reads `likes = 10`, adds one and writes `11`. Two likes happened; the counter says one. At scale you lose thousands of updates and never see an error.",
    idea: [
      "A **race condition** occurs when correctness depends on the timing or interleaving of concurrent operations. The classic form is **read-modify-write** (a lost update): `read → compute → write` isn't atomic, so another actor can slip in between. Others are **check-then-act** (“if seat free, book it” — two bookings), and **TOCTOU** (time-of-check to time-of-use) bugs in files and permissions.",
      "Races are non-deterministic: they pass your tests and fail in production under load. Fixes remove the gap: **atomic operations** (`UPDATE … SET likes = likes + 1`, Redis `INCR`), **locks** (pessimistic, lesson 91), **optimistic concurrency** (version column + retry), **unique constraints** that let the database arbitrate, **transactions with the right isolation** (lesson 88), single-writer designs (a queue or actor per entity) and idempotent operations (lesson 25).",
      "Don't try to solve with `sleep()` or in-process mutexes when you have multiple servers — a lock in one process doesn't protect another. The source of truth (the database) must enforce the rule.",
    ],
    steps: [
      { t: 'Two requests read the same value', d: 'Both see likes = 10.' },
      { t: 'Each computes locally', d: 'Both decide the new value is 11.' },
      { t: 'Both write', d: 'The last write wins; one increment is lost.' },
      { t: 'Make it atomic', d: 'Push the arithmetic into one indivisible operation.' },
    ],
    tryIt: ['Run 1,000 likes with 1 client: exact.', 'Raise concurrency to 20 in the non-atomic mode: updates vanish.', 'Increase latency: more overlap, more loss.', 'Tick “Atomic increment”: lost = 0 at any concurrency.'],
    terms: [{ t: 'Lost update', d: 'A write overwritten by another based on stale data.' }, { t: 'Check-then-act', d: 'A decision based on state that may already be stale.' }, { t: 'Atomic operation', d: 'An indivisible step no other actor can interleave with.' }],
    use: ['Counters, balances, stock levels, seat/slot reservation.', 'Anything read-modify-write across requests.', 'Unique usernames and one-time tokens.'],
    watch: ['In-process locks don’t span multiple servers.', 'Races hide until real concurrency arrives.', '“It works on my machine” single-threaded testing.'],
    code: { title: 'Race vs. atomic update', lang: 'sql', src: `-- RACY: read-modify-write in the application
--   likes = SELECT likes FROM posts WHERE id = 7;   -- both read 10
--   UPDATE posts SET likes = <likes + 1> ...;       -- both write 11

-- SAFE: one atomic statement, the database serialises row access
UPDATE posts SET likes = likes + 1 WHERE id = 7;

-- Check-then-act made safe by a constraint instead of an IF:
CREATE UNIQUE INDEX one_booking_per_seat ON bookings (show_id, seat_no);
INSERT INTO bookings (show_id, seat_no, user_id) VALUES (3, 'A12', 42);  -- second insert fails` },
    real: 'The Therac-25 radiation overdoses involved a race condition; ticketing sites, flash sales and banking ledgers regularly hit lost-update bugs, which is why Redis `INCR` and SQL `UPDATE … SET x = x + 1` exist.',
    quiz: { q: 'Two servers each run `if (stock > 0) { stock--; }` against the DB. What fixes the oversell?', options: ['A single `UPDATE … SET stock = stock - 1 WHERE stock > 0`', 'A mutex around the check inside each server process', 'Reading the stock again just before the write'], answer: 0, why: 'The check and the decrement must be a single atomic step in the shared data store; per-process locks can’t coordinate across servers.', notes: ['', 'Each process has its own mutex, so two servers do not block each other.', 'The gap is smaller but still there. Another server can write in between.'] },
  },
];
