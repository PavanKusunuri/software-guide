/* Modern & architectural patterns you meet daily in application code */
export const MODERN = [
  {
    id: 'dependency-injection', cat: 'modern', icon: '💉', title: 'Dependency Injection',
    tagline: 'Hand an object its collaborators instead of letting it build them.',
    smell: 'Classes call `new Database()` or import a global inside, and you cannot test them without the real thing.',
    analogy: 'A chef is handed ingredients and tools. They don\'t grow the wheat or forge the knife; a different kitchen can supply different ones.',
    problem: "`OrderService` creates its own `StripeClient` and `PostgresRepo` inside the constructor. To unit test it you'd have to hit Stripe and a real database. Swapping providers means editing the class.",
    idea: [
      "**Dependency Injection (DI)** means an object receives its dependencies **from the outside** (constructor, function parameter, or setter) instead of creating or locating them. The object depends on an *interface*, not a concrete class.",
      "Benefits: **testability** (pass fakes), **flexibility** (swap implementations by config), and **clear dependencies** (visible in the constructor). Wiring happens in one place, the *composition root*, at app startup.",
      "You don't need a framework. Constructor parameters are DI. **DI containers** (Spring, NestJS, Awilix, .NET) automate wiring and manage lifetimes (singleton / per-request / transient). Avoid the **Service Locator** anti-pattern, where classes pull dependencies from a global registry, because that hides dependencies again.",
    ],
    parts: [{ t: 'Dependency', d: 'A collaborator the class needs (payments, repo, clock).' }, { t: 'Injector / composition root', d: 'The one place that builds and wires objects.' }, { t: 'Consumer', d: 'Declares what it needs, never builds it.' }],
    use: ['Almost always: it is the default way to structure application code.', 'You want fast unit tests with fakes.', 'You need to switch implementations per environment.'],
    avoid: ['Tiny scripts where wiring is more code than the logic.', 'A container with magic auto-wiring nobody understands: prefer explicit.', 'Service-locator style `container.get()` calls scattered through the code.'],
    code: { title: 'Constructor injection + test fake', lang: 'js', src: `class OrderService {
  constructor({ payments, orders, clock, mailer }) {      // dependencies are explicit
    Object.assign(this, { payments, orders, clock, mailer });
  }
  async place(user, cart) {
    const charge = await this.payments.charge(user.id, cart.total);
    const order = await this.orders.save({ userId: user.id, chargeId: charge.id, at: this.clock.now() });
    await this.mailer.send(user.email, 'Order ' + order.id + ' confirmed');
    return order;
  }
}

// Composition root: production wiring
const service = new OrderService({
  payments: new StripePayments(process.env.STRIPE_KEY),
  orders: new PgOrderRepo(pool),
  clock: { now: () => new Date() },
  mailer: new SesMailer(),
});

// Unit test: no network, no database, deterministic time
const sent = [];
const testService = new OrderService({
  payments: { charge: async () => ({ id: 'ch_1' }) },
  orders:   { save: async (o) => ({ id: 7, ...o }) },
  clock:    { now: () => new Date('2026-01-01') },
  mailer:   { send: async (to, msg) => sent.push([to, msg]) },
});` },
    real: 'Spring, NestJS, Angular, ASP.NET Core, Dagger, Python FastAPI `Depends`, and plain constructor injection in Go and Rust.',
    related: ['singleton', 'factory-method', 'strategy', 'repository'],
  },
  {
    id: 'repository', cat: 'modern', icon: '🗃️', title: 'Repository',
    tagline: 'Hide data storage behind a collection-like interface.',
    smell: 'SQL or ORM calls are scattered through business logic, and swapping the database means rewriting everything.',
    analogy: 'A librarian. You ask for "books by Orwell"; you don\'t care how the shelves are organised or whether the catalogue is paper or digital.',
    problem: "Controllers contain `db.query('SELECT * FROM users WHERE ...')` and ORM chains. Business rules mingle with SQL, tests need a live database, and moving part of the data to another store is a rewrite.",
    idea: [
      "A **Repository** presents a domain-oriented, **collection-like API** (`findById`, `save`, `findActiveByEmail`) and hides persistence details. The business layer depends on the repository *interface*; one implementation talks to Postgres, another is an in-memory fake for tests.",
      "It isolates queries in **one place**, makes business code **database-agnostic**, and supports unit tests with in-memory fakes. It pairs naturally with DI and Unit of Work.",
      "Don't make it a thin pass-through over an ORM that already is a repository (some ORMs provide this), and don't create one 'generic repository' that leaks query details. Expose intention-revealing methods (`findOverdueInvoices`), not `query(sql)`.",
    ],
    parts: [{ t: 'Repository interface', d: 'Domain-friendly methods (get, add, find…).' }, { t: 'Implementations', d: 'Postgres, Mongo, in-memory.' }, { t: 'Domain entities', d: 'Plain objects returned instead of raw rows.' }],
    use: ['Non-trivial business logic that should not know about SQL.', 'You want in-memory fakes for fast tests.', 'Multiple data sources or a likely storage migration.'],
    avoid: ['Simple CRUD apps where the ORM is already enough.', 'A generic `Repository<T>` with `query(anything)`: it leaks.', 'Using it as a place for business rules.'],
    code: { title: 'Repository with in-memory twin', lang: 'js', src: `// Contract the domain relies on
//   get(id), add(user), findByEmail(email), listInactiveSince(date)

class PgUserRepo {
  constructor(pool) { this.pool = pool; }
  async get(id) {
    const { rows } = await this.pool.query('SELECT * FROM users WHERE id = $1', [id]);
    return rows[0] && toUser(rows[0]);
  }
  async add(u) { await this.pool.query('INSERT INTO users(id,email,last_seen) VALUES ($1,$2,$3)', [u.id, u.email, u.lastSeen]); }
  async findByEmail(email) {
    const { rows } = await this.pool.query('SELECT * FROM users WHERE email = $1', [email]);
    return rows[0] && toUser(rows[0]);
  }
  async listInactiveSince(date) {
    const { rows } = await this.pool.query('SELECT * FROM users WHERE last_seen < $1', [date]);
    return rows.map(toUser);
  }
}

class InMemoryUserRepo {                 // same contract, perfect for tests
  #m = new Map();
  async get(id) { return this.#m.get(id); }
  async add(u) { this.#m.set(u.id, u); }
  async findByEmail(e) { return [...this.#m.values()].find((u) => u.email === e); }
  async listInactiveSince(d) { return [...this.#m.values()].filter((u) => u.lastSeen < d); }
}` },
    real: 'Spring Data repositories, Django/Rails managers (partly), DDD-style persistence layers, the data-access layer in clean/hexagonal architecture.',
    related: ['unit-of-work', 'dependency-injection', 'specification', 'adapter'],
  },
  {
    id: 'unit-of-work', cat: 'modern', icon: '📦', title: 'Unit of Work',
    tagline: 'Collect changes and commit them together, atomically.',
    smell: 'One business operation updates several objects or tables, and a failure halfway leaves a mess.',
    analogy: 'A shopping basket. You add and remove things freely, and only at the till do all changes become real in one payment.',
    problem: "Transferring money updates two accounts and writes a ledger entry. If you save each immediately and the second save fails, money disappears.",
    idea: [
      "A **Unit of Work** tracks the objects changed during one business operation and, at the end, **writes them all in a single transaction** (commit), or discards them all (rollback). It also keeps an *identity map* so the same row loads as the same object.",
      "It gives you **atomicity** at the domain level, fewer round trips (batched writes), and a clear transaction boundary, usually one per request or command.",
      "Most ORMs already implement it (Hibernate Session, SQLAlchemy Session, Entity Framework DbContext, Prisma `$transaction`). Understanding it explains behaviours like *\"nothing is saved until commit/flush\"*. Keep units **short**: long-lived ones hold locks and stale data.",
    ],
    parts: [{ t: 'Unit of Work', d: 'Tracks new / changed / removed objects.' }, { t: 'commit()', d: 'Writes everything in one transaction.' }, { t: 'rollback()', d: 'Discards all pending changes on error.' }],
    use: ['An operation spans several writes that must succeed or fail together.', 'You want batched writes and one clear transaction boundary.', 'You\'re using repositories and need a shared transaction.'],
    avoid: ['Single-row writes: the database transaction already covers it.', 'Long-lived units held open across user think-time.', 'Cross-service operations: a database transaction can\'t span services; use a Saga.'],
    code: { title: 'Transaction scope helper', lang: 'js', src: `async function withUnitOfWork(pool, work) {
  const client = await pool.connect();
  const pending = [];                          // changes collected, not yet written
  const uow = {
    save:   (sql, params) => pending.push([sql, params]),
    client,                                    // for reads inside the same transaction
  };
  try {
    await client.query('BEGIN');
    const result = await work(uow);
    for (const [sql, params] of pending) await client.query(sql, params);   // flush
    await client.query('COMMIT');
    return result;
  } catch (e) {
    await client.query('ROLLBACK');            // all or nothing
    throw e;
  } finally {
    client.release();
  }
}

await withUnitOfWork(pool, async (uow) => {
  uow.save('UPDATE accounts SET bal = bal - $1 WHERE id = $2', [100, 'A']);
  uow.save('UPDATE accounts SET bal = bal + $1 WHERE id = $2', [100, 'B']);
  uow.save('INSERT INTO ledger(from_id,to_id,amount) VALUES ($1,$2,$3)', ['A', 'B', 100]);
});` },
    real: 'Hibernate Session, SQLAlchemy Session, Entity Framework DbContext.SaveChanges, Django `transaction.atomic`, Prisma interactive transactions.',
    related: ['repository', 'command'],
  },
  {
    id: 'null-object', cat: 'modern', icon: '🫥', title: 'Null Object',
    tagline: 'Use a do-nothing object instead of null checks.',
    smell: '`if (logger) logger.log(...)` and `user?.name ?? "Guest"` checks repeat everywhere.',
    analogy: 'A "no-op" light switch cover. Flipping it is safe and does nothing, so you needn\'t check whether it is connected.',
    problem: "A function takes an optional `logger` and the code is peppered with `if (logger) ...`. Forget one check and it crashes with *\"Cannot read properties of null\"*, the famous billion-dollar mistake.",
    idea: [
      "A **Null Object** implements the same interface as the real thing but **does nothing** (or returns safe defaults). Callers use it like any other object, so the conditionals disappear.",
      "Common forms: a `NullLogger`, a `GuestUser` with default permissions, an `EmptyCart`, a no-op analytics tracker for local dev or when a user opted out.",
      "Be careful not to hide real errors: a missing *required* object should fail loudly, not silently do nothing. Use Null Object for **optional collaborators** where \"do nothing\" is a legitimate behaviour.",
    ],
    parts: [{ t: 'Interface', d: 'What callers use (log, track, can).' }, { t: 'Real object', d: 'Does the actual work.' }, { t: 'Null object', d: 'Same interface, safe no-op behaviour.' }],
    use: ['Optional collaborators (logging, metrics, analytics, caching).', 'Default/anonymous entities (guest user, empty cart).', 'You want to remove repeated null checks.'],
    avoid: ['A missing value is an *error* that should be noticed.', 'Callers need to tell "absent" from "present": return an explicit result type instead.', 'It masks bugs such as a misconfigured dependency.'],
    code: { title: 'No-op logger and guest user', lang: 'js', src: `const consoleLogger = { info: (m) => console.log(m), error: (m) => console.error(m) };
const nullLogger    = { info() {}, error() {} };                  // safe to call, does nothing

function makeService({ logger = nullLogger } = {}) {
  return { run() { logger.info('starting'); /* no if (logger) needed */ } };
}
makeService().run();                          // silent
makeService({ logger: consoleLogger }).run(); // logs

const guest = { id: null, name: 'Guest', can: () => false, plan: 'free' };
function currentUser(session) { return session?.user ?? guest; }

// Everywhere else: no null checks
if (currentUser(session).can('export')) showExportButton();` },
    real: 'Python `logging.NullHandler`, Java `Collections.emptyList()`, Optional/Maybe types, no-op tracers in OpenTelemetry, guest/anonymous principals.',
    related: ['strategy', 'proxy', 'state'],
  },
  {
    id: 'specification', cat: 'modern', icon: '📏', title: 'Specification',
    tagline: 'Combine small business rules like building blocks.',
    smell: 'Eligibility or filter conditions are long boolean expressions duplicated in several places.',
    analogy: 'Lego rules for a club: "over 18" AND ("member" OR "guest of member") AND NOT "banned". Each rule is a brick you can reuse and recombine.',
    problem: "'Eligible for premium discount' is `user.age >= 18 && user.orders > 5 && !user.banned && (user.vip || user.spend > 500)`, copy-pasted into checkout, email campaigns and reports. When the rule changes, one copy gets missed.",
    idea: [
      "A **Specification** is a small object or function that answers **\"does this item satisfy the rule?\"** (`isSatisfiedBy(item)`). Specifications combine with `and`, `or` and `not`, so complex rules are built from named, testable pieces.",
      "Rules get **names and one definition**, so `isPremiumEligible` is reused everywhere. Specs can also be translated into **database queries**, so the same rule filters in memory or in SQL.",
      "It overlaps with Interpreter (rule trees) and Strategy (swappable logic). Use it in domains with real rule complexity such as pricing, eligibility, compliance and search filters.",
    ],
    parts: [{ t: 'Specification', d: 'isSatisfiedBy(candidate) → boolean.' }, { t: 'Combinators', d: 'and / or / not to compose rules.' }, { t: 'Consumers', d: 'Repositories, services, UI filters that accept a spec.' }],
    use: ['Reusable business rules (eligibility, validation, filtering).', 'Rules that combine in many ways.', 'You want to unit test each rule on its own.'],
    avoid: ['A single simple condition: just write the `if`.', 'You only ever use the rule once.', 'Over-engineering: a handful of well-named functions may be plenty.'],
    code: { title: 'Composable rules', lang: 'js', src: `const spec = (fn) => {
  const s = (x) => fn(x);
  s.and = (o) => spec((x) => s(x) && o(x));
  s.or  = (o) => spec((x) => s(x) || o(x));
  s.not = ()  => spec((x) => !s(x));
  return s;
};

const isAdult      = spec((u) => u.age >= 18);
const isLoyal      = spec((u) => u.orders > 5);
const isBanned     = spec((u) => u.banned);
const isBigSpender = spec((u) => u.spend > 500);
const isVip        = spec((u) => u.vip);

const premiumEligible = isAdult.and(isLoyal).and(isBanned.not()).and(isVip.or(isBigSpender));

users.filter(premiumEligible);                    // campaign list
if (premiumEligible(currentUser)) applyDiscount();   // checkout: same single definition` },
    real: 'DDD eligibility checks, Spring Data `Specification`, JPA Criteria API, rules engines, search-filter builders, AWS IAM condition logic.',
    related: ['interpreter', 'strategy', 'repository', 'composite'],
  },
  {
    id: 'pubsub', cat: 'modern', icon: '📣', title: 'Publish–Subscribe',
    tagline: 'Observer through a broker: publishers and subscribers never meet.',
    smell: 'Different services or modules must react to events but should not know about each other.',
    analogy: 'A radio station. It broadcasts on a frequency; anyone tuned in hears it, and the station doesn\'t know who is listening.',
    problem: "`Orders` calls `Email`, `Analytics`, `Inventory` and `Loyalty` directly. Every new consumer means changing Orders, and if Analytics is slow, order placement is slow too.",
    idea: [
      "In **Pub/Sub**, publishers send messages to **topics** on a **broker**; subscribers register interest in topics. There is **no direct link** between them, so they can be developed, deployed and scaled independently, even in different languages.",
      "Unlike classic Observer (in-process, subject holds listeners), Pub/Sub adds a **middleman**: it can buffer, persist, retry, fan-out, filter, and deliver asynchronously across the network (Kafka, RabbitMQ, SNS/SQS, Redis, Google Pub/Sub).",
      "Things to design for: **at-least-once delivery** (make consumers idempotent), **ordering** (usually only per key/partition), **schema evolution**, **poison messages** (dead-letter queues) and **observability** since flow is implicit. The Playbook lessons on Queues, Event-driven architecture and Idempotency go deeper.",
    ],
    parts: [{ t: 'Publisher', d: 'Emits events to a topic; ignorant of listeners.' }, { t: 'Broker', d: 'Routes, stores and delivers messages.' }, { t: 'Subscriber', d: 'Handles messages it cares about, independently.' }],
    use: ['Fan-out to many independent consumers.', 'Decoupling services and absorbing traffic spikes.', 'Event-driven architectures, audit trails, notifications.'],
    avoid: ['You need an immediate answer: use request/response.', 'Strict global ordering or exactly-once semantics without extra work.', 'Small monoliths where a function call is simpler.'],
    code: { title: 'In-memory broker (concept)', lang: 'js', src: `class Broker {
  #subs = new Map();                              // topic -> Set<handler>
  subscribe(topic, handler) {
    (this.#subs.get(topic) ?? this.#subs.set(topic, new Set()).get(topic)).add(handler);
    return () => this.#subs.get(topic).delete(handler);
  }
  publish(topic, event) {
    // async + isolated: a slow or failing subscriber never blocks the publisher
    for (const h of this.#subs.get(topic) ?? []) queueMicrotask(() => h(event).catch(console.error));
  }
}

const bus = new Broker();
bus.subscribe('order.placed', async (e) => sendReceipt(e));
bus.subscribe('order.placed', async (e) => reserveStock(e));
bus.subscribe('order.placed', async (e) => addLoyaltyPoints(e));

bus.publish('order.placed', { id: 'o-42', userId: 7, total: 99 });
// Orders knows about NONE of the three. Adding a fourth subscriber changes nothing upstream.` },
    real: 'Kafka, RabbitMQ, AWS SNS/SQS/EventBridge, Google Pub/Sub, Redis Pub/Sub, GraphQL subscriptions, WebSocket rooms, browser `postMessage`/`BroadcastChannel`.',
    related: ['observer', 'mediator', 'command'],
  },
  {
    id: 'mvc', cat: 'modern', icon: '🎛️', title: 'MVC / MVVM',
    tagline: 'Separate data, presentation and input handling.',
    smell: 'HTML, SQL and business rules live in the same file; changing the UI risks breaking the logic.',
    analogy: 'A restaurant: the kitchen (model) makes food, the waiter (controller) takes orders and fetches dishes, the plate and table setting (view) is what the guest sees.',
    problem: "A page handler fetches rows, applies discount rules and builds HTML strings in one 600-line function. Designers can't change markup safely, and none of it can be tested without a browser and a database.",
    idea: [
      "**MVC** splits an app into **Model** (data and business rules), **View** (what the user sees) and **Controller** (receives input, calls the model, chooses the view). Each can change, and be tested, independently.",
      "**MVVM** (Vue, Angular, SwiftUI, WPF) adds a **ViewModel**: view-ready state and commands, bound to the view with **data binding**, so the view updates automatically. React's one-way data flow plus state/stores is a close cousin (**Flux/Redux**: action → reducer → store → view).",
      "The common thread is **separation of concerns**: keep business rules out of the UI and the UI out of business rules. On the backend, the same thinking appears as layered, hexagonal and clean architecture (controllers → services → repositories).",
    ],
    parts: [{ t: 'Model', d: 'Data + rules; knows nothing about the UI.' }, { t: 'View', d: 'Renders state; contains no business logic.' }, { t: 'Controller / ViewModel', d: 'Translates user actions to model operations and state to view data.' }],
    use: ['Any app with a UI or request/response layer: web, mobile, desktop.', 'Teams where designers/front-end and back-end work separately.', 'You want testable logic without rendering anything.'],
    avoid: ['"Fat controllers" and "anemic models": logic dumped in the wrong layer.', 'Over-layering a tiny app.', 'Two-way bindings everywhere make data flow hard to follow.'],
    code: { title: 'Minimal MVC (Express-style)', lang: 'js', src: `// MODEL: rules + data access, no HTTP, no HTML
const OrderModel = {
  async totalFor(userId, items) {
    const user = await users.get(userId);
    const sub = items.reduce((s, i) => s + i.price * i.qty, 0);
    return user.vip ? sub * 0.9 : sub;                 // business rule lives here
  },
};

// VIEW: pure presentation (escape anything a user could have typed)
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const orderView = ({ total, items }) =>
  '<h1>Order</h1><ul>' + items.map((i) => '<li>' + esc(i.name) + ' x ' + i.qty + '</li>').join('') + '</ul><b>' + total.toFixed(2) + '</b>';

// CONTROLLER: glue
app.post('/orders/preview', async (req, res) => {
  const { userId, items } = req.body;                 // input
  const total = await OrderModel.totalFor(userId, items);   // ask the model
  res.send(orderView({ total, items }));              // choose the view
});` },
    real: 'Rails, Django (MTV), Spring MVC, ASP.NET MVC, Angular/Vue (MVVM), SwiftUI (MVVM), Redux/Flux in React apps.',
    related: ['observer', 'mediator', 'repository', 'facade'],
  },
  {
    id: 'lazy-loading', cat: 'modern', icon: '😴', title: 'Lazy Initialization',
    tagline: 'Don\'t do expensive work until the moment you need it.',
    smell: 'Startup is slow because everything is loaded up front, but most of it is rarely used.',
    analogy: 'A chef who preps an ingredient only when an order needs it, instead of chopping every vegetable at opening time.',
    problem: "Your CLI loads a 40 MB ML model, three SDKs and a config parser on startup, even for `--help`, which takes 2 seconds to print a line.",
    idea: [
      "**Lazy initialization** delays creating or computing something **until first use**, then **caches** it. Variants: lazy properties, lazy modules (`import()`), lazy images/lists in UIs, ORM lazy-loaded relations, memoised function results.",
      "It improves **startup time** and avoids wasted work for unused paths. Combined with caching it becomes **memoization**, and is closely related to a virtual **Proxy**.",
      "Costs: the first caller pays latency, failures surface **later and in odd places**, and in concurrent code two callers can initialise at once (cache the *promise*, not the value). ORM lazy loading famously causes the **N+1 query** problem. Know when to load eagerly.",
    ],
    parts: [{ t: 'Trigger', d: 'First access that needs the value.' }, { t: 'Cache', d: 'Store the result so later calls are free.' }, { t: 'Guard', d: 'Prevent double initialisation under concurrency.' }],
    use: ['Expensive objects that are often unused (models, SDK clients, big modules).', 'Faster startup for CLIs, serverless cold starts and page loads.', 'Large lists/images: load as they scroll into view.'],
    avoid: ['The value is always needed: eager load is simpler and predictable.', 'Latency spikes on first use are unacceptable (warm up on startup).', 'ORM relations loaded in a loop (N+1).'],
    code: { title: 'Lazy, concurrency-safe init', lang: 'js', src: `// Cache the PROMISE so concurrent first callers share one initialisation
let modelPromise;
export function getModel() {
  modelPromise ??= loadModelFromDisk().catch((e) => { modelPromise = undefined; throw e; }); // retry after failure
  return modelPromise;
}

// Lazy module loading: heavy code only when the feature is used
button.onclick = async () => {
  const { renderChart } = await import('./heavy-chart-lib.js');   // downloaded on demand
  renderChart(data);
};

// Lazy property
class Report {
  get summary() {
    const value = expensiveSummary(this.rows);
    Object.defineProperty(this, 'summary', { value });            // compute once, then fixed
    return value;
  }
}` },
    real: 'Dynamic `import()` / React.lazy, Hibernate lazy associations, Kotlin `by lazy`, Python `functools.cached_property`, image `loading="lazy"`, AWS Lambda cold-start tuning.',
    related: ['proxy', 'singleton', 'flyweight'],
  },
];
