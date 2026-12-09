/* Creational patterns: how objects get created */
export const CREATIONAL = [
  {
    id: 'singleton', cat: 'creational', icon: '1️⃣', title: 'Singleton',
    tagline: 'Exactly one instance, reachable from anywhere.',
    smell: 'Two copies of this object would break things (config, connection pool, logger).',
    analogy: 'A country has one government. Everyone asks the same one; nobody builds a second.',
    problem: "Your app opens a database connection pool. If every module does `new Pool()`, you end up with 40 pools fighting over the database's connection limit.",
    idea: [
      "A **Singleton** guarantees a class has **one instance** and gives a global access point to it. The class hides its constructor and hands out the same object every time.",
      "In modern code, you rarely write the classic version. A **module-level constant** (`export const pool = createPool()`) is a singleton in JavaScript, because modules load once. In frameworks, a **DI container** with *singleton scope* gives you the same effect while keeping things testable (see Dependency Injection).",
      "The danger is that Singleton is **global state in disguise**. Code that reaches for `Config.getInstance()` hides its dependencies, and tests can't swap it for a fake. Use it for things that are truly one-per-process, and pass them in rather than reaching out for them.",
    ],
    parts: [{ t: 'Private constructor', d: 'Stops outsiders creating more instances.' }, { t: 'Static accessor', d: 'Creates the instance on first call, returns it after.' }, { t: 'Shared state', d: 'Whatever the one instance holds (pool, config, cache).' }],
    use: ['Connection pools, loggers, config, metrics registries: one per process.', 'A resource that is expensive or unsafe to duplicate.', 'You can still inject it (DI singleton scope) so tests can replace it.'],
    avoid: ['You just want convenient global access: pass the object in instead.', 'You need per-request or per-tenant state: it will leak between users.', 'In multi-threaded languages without proper locking: you can get two instances.'],
    code: { title: 'Singleton via module scope', lang: 'js', src: `// db.js: the module is evaluated once, so this IS a singleton
import { Pool } from 'pg';

export const pool = new Pool({ max: 10, connectionString: process.env.DATABASE_URL });

// anywhere else:
import { pool } from './db.js';
const { rows } = await pool.query('SELECT 1');

// Classic form (when you need lazy creation):
class Config {
  static #instance;
  static get() {
    return (Config.#instance ??= new Config());
  }
  #values = { region: 'eu-west-1' };
  get(key) { return this.#values[key]; }
}
Config.get() === Config.get(); // true` },
    real: 'Node module caching, Spring beans (default scope is singleton), Python module-level objects, `Runtime.getRuntime()` in Java.',
    related: ['dependency-injection', 'factory-method', 'object-pool'],
  },
  {
    id: 'factory-method', cat: 'creational', icon: '🏭', title: 'Factory Method',
    tagline: 'Let one function decide which concrete class to create.',
    smell: 'You have `if (type === ...) new X() else new Y()` scattered across the code.',
    analogy: 'You order "a coffee" at a counter. The staff decide whether that means an espresso machine or a filter pot.',
    problem: "A notification service does `if (channel === 'email') new EmailSender() else if (channel === 'sms') new SmsSender()...` in five different places. Adding Slack means editing all five.",
    idea: [
      "A **Factory Method** is a function (or overridable method) whose job is to **create and return an object** of some common interface. Callers say *what* they need and never name the concrete class.",
      "This moves the `if/switch` into **one place**. Adding a new type means one new class and one new entry, and callers don't change (Open/Closed Principle).",
      "The textbook version uses inheritance: a base class defines `createX()` and subclasses override it. In JS/TS, a plain function or a lookup map is usually enough, and that's fine. The idea is the same: **separate 'which class' from 'how it is used'**.",
    ],
    parts: [{ t: 'Product', d: 'The common interface (Sender with send()).' }, { t: 'Concrete products', d: 'EmailSender, SmsSender, SlackSender.' }, { t: 'Creator / factory', d: 'The function that picks and builds the right one.' }],
    use: ['The exact type is only known at runtime (config, user input, feature flag).', 'You want to add new variants without touching callers.', 'Construction needs setup that callers should not repeat.'],
    avoid: ['There is one implementation and no variation coming: a plain constructor is fine.', 'The factory grows into a giant switch used everywhere: use a registry map.', 'You wrap `new X()` in a factory just "in case".'],
    code: { title: 'Factory with a registry', lang: 'js', src: `class EmailSender { send(to, msg) { console.log('email', to, msg); } }
class SmsSender   { send(to, msg) { console.log('sms',   to, msg); } }
class SlackSender { send(to, msg) { console.log('slack', to, msg); } }

const registry = {
  email: () => new EmailSender(),
  sms:   () => new SmsSender(),
  slack: () => new SlackSender(),
};

export function createSender(channel) {
  const make = registry[channel];
  if (!make) throw new Error('Unknown channel: ' + channel);
  return make();
}

// Caller never names a concrete class:
createSender(user.preferredChannel).send(user.id, 'Your order shipped');` },
    real: 'React.createElement, `Calendar.getInstance()` in Java, Node `http.createServer`, payment-provider selection (Stripe vs PayPal) in checkout code.',
    related: ['abstract-factory', 'strategy', 'builder'],
  },
  {
    id: 'abstract-factory', cat: 'creational', icon: '🏗️', title: 'Abstract Factory',
    tagline: 'Create whole families of matching objects.',
    smell: 'Several objects must come from the same "family" and must not be mixed (Windows vs Mac widgets, AWS vs GCP clients).',
    analogy: 'A furniture showroom: pick "Modern" and you get a matching sofa, table and lamp. You never end up with a Victorian lamp on a modern table.',
    problem: "Your app supports AWS and GCP. It needs a storage client, a queue client and a secrets client. Mixing S3 with Google Pub/Sub would compile but be nonsense.",
    idea: [
      "An **Abstract Factory** is a factory of factories: one object that knows how to create **a set of related products**. You choose the family once (`new AwsFactory()`) and everything it produces is guaranteed to be compatible.",
      "Callers depend only on the abstract interfaces (`storage()`, `queue()`), so you can swap the entire family by swapping the factory, which is great for cloud providers, UI themes, database dialects, or test doubles.",
      "It's heavier than Factory Method. Reach for it only when you really have **multiple products that must stay consistent**; if you only create one kind of thing, a Factory Method is enough.",
    ],
    parts: [{ t: 'Abstract factory', d: 'Interface with one create method per product.' }, { t: 'Concrete factories', d: 'One per family (AWS, GCP, Local).' }, { t: 'Products', d: 'Storage, Queue, Secrets, each with per-family variants.' }],
    use: ['Multiple related objects must be used together.', 'You need to swap an entire environment (cloud, theme, test stack).', 'You want to enforce consistency by construction.'],
    avoid: ['Only one product type varies: use Factory Method.', 'New product types are added often: every factory must change.', 'There are only two lines of variation, so a simple config object does the job.'],
    code: { title: 'Cloud-agnostic factory', lang: 'js', src: `const aws = {
  storage: () => ({ put: (k, v) => console.log('S3 put', k) }),
  queue:   () => ({ send: (m) => console.log('SQS send', m) }),
};
const gcp = {
  storage: () => ({ put: (k, v) => console.log('GCS put', k) }),
  queue:   () => ({ send: (m) => console.log('PubSub publish', m) }),
};
const local = {   // great for tests
  storage: () => new Map(),
  queue:   () => ({ send: () => {} }),
};

const cloud = { aws, gcp, local }[process.env.CLOUD ?? 'local'];

// App code is provider-agnostic and always consistent:
cloud.storage().put('report.pdf', bytes);
cloud.queue().send({ type: 'report.ready' });` },
    real: 'Cross-platform UI toolkits (Qt, Java Swing look-and-feel), ORMs that emit per-database SQL dialects, Terraform/cloud SDK abstractions.',
    related: ['factory-method', 'dependency-injection', 'bridge'],
  },
  {
    id: 'builder', cat: 'creational', icon: '🧱', title: 'Builder',
    tagline: 'Construct complex objects step by step, readably.',
    smell: 'Your constructor has 8 parameters, half of them optional, and nobody remembers the order.',
    analogy: 'Ordering a burger: bun, patty, cheese? bacon? sauce? You specify step by step and the kitchen assembles it at the end.',
    problem: "`new HttpRequest(url, 'POST', null, null, headers, 5000, true, false)`. Which `null` is the body? What does `true` mean? Mistakes are silent.",
    idea: [
      "A **Builder** separates *describing* an object from *constructing* it. You call named, chainable steps (`.method('POST').header(...).timeout(5000)`) and finish with `.build()`, which validates and produces the final object.",
      "Benefits: **readable call sites**, optional parts are truly optional, you can **validate once** at `build()`, and the final object can be **immutable**. The same builder can also produce different representations.",
      "In JavaScript, an **options object** (`new Req({ url, method, timeout })`) often replaces the classic Builder. Use a full Builder when construction has *steps with rules* (SQL query builders, test data, request pipelines) or when you want a fluent API.",
    ],
    parts: [{ t: 'Builder', d: 'Holds partial state, exposes chainable steps.' }, { t: 'build()', d: 'Validates and returns the finished (often immutable) product.' }, { t: 'Director (optional)', d: 'A recipe that calls the steps in a standard order.' }],
    use: ['Many optional parameters or multi-step construction.', 'You want immutable results with validation at the end.', 'Fluent DSLs: query builders, HTTP clients, test fixtures.'],
    avoid: ['The object has 2-3 simple fields: use a constructor or an options object.', 'Builder and product drift apart, so you maintain every field twice.', 'Forgetting `build()` yields a half-made object (return the builder type carefully).'],
    code: { title: 'Fluent request builder', lang: 'js', src: `class RequestBuilder {
  #r = { method: 'GET', headers: {}, timeout: 3000 };
  url(u)            { this.#r.url = u; return this; }
  method(m)         { this.#r.method = m; return this; }
  header(k, v)      { this.#r.headers[k] = v; return this; }
  json(body)        { this.#r.body = JSON.stringify(body); return this.header('Content-Type', 'application/json'); }
  timeout(ms)       { this.#r.timeout = ms; return this; }
  build() {
    if (!this.#r.url) throw new Error('url is required');
    return Object.freeze({ ...this.#r });
  }
}

const req = new RequestBuilder()
  .url('https://api.shop.io/orders')
  .method('POST')
  .json({ sku: 'A-1', qty: 2 })
  .timeout(5000)
  .build();` },
    real: 'Knex / Prisma / SQLAlchemy query builders, Java `StringBuilder` and Lombok `@Builder`, Kubernetes manifests via helm/kustomize, test-data builders.',
    related: ['factory-method', 'prototype', 'composite'],
  },
  {
    id: 'prototype', cat: 'creational', icon: '🧬', title: 'Prototype',
    tagline: 'Create new objects by cloning an existing one.',
    smell: 'Building an object from scratch is expensive or fiddly, but copying a configured one is easy.',
    analogy: 'Photocopying a filled-in form and changing two fields, instead of retyping everything.',
    problem: "A game spawns 500 enemies, each needing a heavy mesh, textures and AI config loaded from disk. Loading each from scratch would take seconds.",
    idea: [
      "A **Prototype** is a pre-configured object you **clone** to get new ones. The clone starts with the same state and you tweak what differs. The object itself knows how to copy itself (`clone()`).",
      "The critical detail is **shallow vs deep copy**. A shallow copy shares nested objects, so changing one clone's array silently changes the others. Use a deep copy (`structuredClone`) for nested data.",
      "JavaScript is built on this idea: `Object.create(proto)` and the prototype chain. Day to day you meet it as **template objects**: default configs, document templates, 'duplicate this' buttons, and copy-on-write snapshots.",
    ],
    parts: [{ t: 'Prototype', d: 'The configured object that can clone itself.' }, { t: 'clone()', d: 'Returns an independent copy (deep where needed).' }, { t: 'Registry (optional)', d: 'Named prototypes: "admin-user", "guest-user".' }],
    use: ['Creation is costly (parsing, network, heavy init) but copying is cheap.', 'Many objects differ only slightly from a template.', 'You want "duplicate" features (copy a dashboard, a workflow, a row).'],
    avoid: ['Objects hold sockets, file handles or closures that cannot be cloned.', 'Circular references make deep copying tricky.', 'A shallow copy accidentally shares mutable state.'],
    code: { title: 'Clone a template safely', lang: 'js', src: `const defaultDashboard = {
  title: 'Untitled',
  widgets: [{ type: 'chart', metric: 'latency' }],
  filters: { range: '24h' },
};

function duplicate(dashboard, overrides = {}) {
  return { ...structuredClone(dashboard), ...overrides };   // deep copy, then tweak
}

const a = duplicate(defaultDashboard, { title: 'Checkout' });
const b = duplicate(defaultDashboard, { title: 'Search' });

a.widgets.push({ type: 'table', metric: 'errors' });
console.log(b.widgets.length); // 1, because b is independent

// Shallow copy trap: { ...defaultDashboard }.widgets is the SAME array.` },
    real: 'JavaScript prototype chain, `structuredClone`, Git branches (cheap copies of a repo state), Docker image layers, spreadsheet "duplicate sheet".',
    related: ['builder', 'memento', 'flyweight'],
  },
  {
    id: 'object-pool', cat: 'creational', icon: '🏊', title: 'Object Pool',
    tagline: 'Reuse expensive objects instead of creating and destroying them.',
    smell: 'Creating the object costs milliseconds (connections, threads, buffers) and you create thousands.',
    analogy: 'A bike-share station. You borrow a bike, ride, return it; nobody manufactures a new bike per trip.',
    problem: "Opening a fresh TCP + TLS + auth connection to Postgres per request costs ~30 ms and exhausts server limits at high load.",
    idea: [
      "An **Object Pool** keeps a set of ready-to-use objects. Clients **acquire** one, use it, and **release** it back. The pool creates new ones up to a limit and makes extra callers wait.",
      "It's the pattern behind **connection pools**, **thread pools**, HTTP keep-alive agents and buffer pools. It trades memory for speed and caps resource usage (see the Connection Pooling lesson in the Playbook).",
      "The risks: **leaks** (forgetting to release starves the pool), **dirty state** (reset objects before reuse) and **sizing** (too small = queueing, too big = overload downstream). Always release in a `finally` block.",
    ],
    parts: [{ t: 'Pool', d: 'Holds idle objects, enforces a max size.' }, { t: 'acquire()', d: 'Hands out an idle one, or creates/waits.' }, { t: 'release()', d: 'Resets the object and returns it to the pool.' }],
    use: ['Objects are expensive to create (DB/HTTP connections, threads, GPU buffers).', 'You must cap concurrency against a limited resource.', 'High churn of short-lived uses.'],
    avoid: ['Objects are cheap: pooling adds complexity for nothing (modern GCs are good).', 'You cannot reliably reset state between uses.', 'Long-held objects: one slow user can starve everyone.'],
    code: { title: 'Tiny async pool', lang: 'js', src: `class Pool {
  #idle = []; #waiters = []; #count = 0;
  constructor(create, max = 5) { this.create = create; this.max = max; }

  async acquire() {
    if (this.#idle.length) return this.#idle.pop();
    if (this.#count < this.max) { this.#count++; return this.create(); }
    return new Promise((resolve) => this.#waiters.push(resolve));   // wait for a release
  }
  release(obj) {
    const next = this.#waiters.shift();
    next ? next(obj) : this.#idle.push(obj);
  }
  async use(fn) {                       // safe helper: always releases
    const obj = await this.acquire();
    try { return await fn(obj); } finally { this.release(obj); }
  }
}

const db = new Pool(() => connect(), 10);
const user = await db.use((c) => c.query('SELECT * FROM users WHERE id = $1', [7]));` },
    real: 'pgbouncer / HikariCP / pg Pool, thread pools (Java Executors, Node worker pools), HTTP agent keep-alive, game-engine particle pools.',
    related: ['singleton', 'flyweight', 'proxy'],
  },
];
