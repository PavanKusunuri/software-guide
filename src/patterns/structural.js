/* Structural patterns: how objects are composed into larger structures */
export const STRUCTURAL = [
  {
    id: 'adapter', cat: 'structural', icon: '🔌', title: 'Adapter',
    tagline: 'Make an incompatible interface fit the one you expect.',
    smell: 'You have a useful class or API, but its shape does not match what your code expects.',
    analogy: 'A travel plug adapter: your laptop charger is unchanged, the wall socket is unchanged; the adapter sits between them.',
    problem: "Your app talks to a `PaymentGateway` interface with `charge(amount)`. A new provider's SDK offers `createPaymentIntent({ cents, currency })`. You can't edit the SDK and don't want its shape leaking everywhere.",
    idea: [
      "An **Adapter** wraps one object and **translates calls** from the interface your code wants into the interface the wrapped object has. Your code stays unaware of the foreign API.",
      "This is the pattern for **integrating third-party services, legacy systems and SDKs**: write one adapter per provider and the rest of the app depends on your own stable interface. Swapping providers becomes a one-file change.",
      "Adapter changes the *interface* but not the behaviour. If you're adding behaviour (logging, caching) use Decorator; if you're simplifying a whole subsystem, use Facade; if you're controlling access, use Proxy.",
    ],
    parts: [{ t: 'Target', d: 'The interface your code expects.' }, { t: 'Adaptee', d: 'The existing class/SDK with the wrong shape.' }, { t: 'Adapter', d: 'Implements Target, delegates to Adaptee, translating arguments and results.' }],
    use: ['Integrating third-party SDKs or legacy code behind your own interface.', 'You may switch providers later (payments, email, storage).', 'Normalising several similar APIs into one.'],
    avoid: ['You control both sides: just change one to match.', 'The mismatch is huge, so you may really need a Facade or a rewrite.', 'Adapters pile up around a bad abstraction.'],
    code: { title: 'Payment SDK adapter', lang: 'js', src: `// What our app expects:
// gateway.charge({ amountUsd, customerId }) -> { ok, id }

class StripeAdapter {
  constructor(stripe) { this.stripe = stripe; }
  async charge({ amountUsd, customerId }) {
    const intent = await this.stripe.paymentIntents.create({
      amount: Math.round(amountUsd * 100),      // dollars -> cents
      currency: 'usd',
      customer: customerId,
      confirm: true,
    });
    return { ok: intent.status === 'succeeded', id: intent.id };
  }
}

class PaypalAdapter {
  constructor(paypal) { this.paypal = paypal; }
  async charge({ amountUsd, customerId }) {
    const r = await this.paypal.orders.capture({ value: amountUsd.toFixed(2), payer: customerId });
    return { ok: r.state === 'COMPLETED', id: r.txn };
  }
}

// Checkout code never changes when we swap providers:
async function checkout(gateway, cart) {
  return gateway.charge({ amountUsd: cart.total, customerId: cart.userId });
}` },
    real: 'ORMs adapting many SQL dialects, `Array.from` adapting iterables, Passport.js strategies, AWS SDK v2→v3 compatibility shims, hexagonal-architecture "ports and adapters".',
    related: ['facade', 'decorator', 'proxy', 'bridge'],
  },
  {
    id: 'bridge', cat: 'structural', icon: '🌉', title: 'Bridge',
    tagline: 'Split an abstraction from its implementation so both can vary.',
    smell: 'Subclasses multiply along two dimensions (shape × colour, report × format, alert × channel).',
    analogy: 'A TV remote and a TV. Any remote works with any TV brand, because both sides agree on a small interface.',
    problem: "You have `Alert` types (Info, Critical) and channels (Email, SMS, Slack). Subclassing gives `CriticalSmsAlert`, `InfoSlackAlert`... 2×3 = 6 classes. Add one channel and you add one class per alert type.",
    idea: [
      "A **Bridge** puts the two independent dimensions in **separate hierarchies** and connects them with **composition**: `Alert` *has a* `Channel`. Now Alert types and Channels vary on their own, so N + M classes instead of N × M.",
      "It looks like Adapter structurally, but the intent differs: Adapter fixes a mismatch *after the fact*; Bridge is a **design decision up front** to keep abstraction and implementation independent.",
      "A good signal: you find yourself naming classes with two adjectives. Replace inheritance with a field that holds the other dimension.",
    ],
    parts: [{ t: 'Abstraction', d: 'High-level concept (Alert) that holds a reference to an implementor.' }, { t: 'Implementor', d: 'Interface for the low-level side (Channel.send).' }, { t: 'Concrete implementors', d: 'Email, SMS, Slack, each swappable.' }],
    use: ['Two orthogonal dimensions of variation.', 'You want to switch the implementation at runtime.', 'Avoiding a class explosion from inheritance.'],
    avoid: ['Only one dimension varies: plain Strategy or inheritance is enough.', 'The split is speculative and adds indirection with no second implementation.'],
    code: { title: 'Alerts × channels', lang: 'js', src: `// Implementation side
const email = { send: (to, text) => console.log('EMAIL', to, text) };
const sms   = { send: (to, text) => console.log('SMS  ', to, text) };
const slack = { send: (to, text) => console.log('SLACK', to, text) };

// Abstraction side: each alert type HAS a channel
class Alert {
  constructor(channel) { this.channel = channel; }
  notify(to, msg) { this.channel.send(to, this.format(msg)); }
}
class InfoAlert extends Alert     { format(m) { return 'ℹ️ ' + m; } }
class CriticalAlert extends Alert { format(m) { return '🚨 PAGE: ' + m.toUpperCase(); } }

new CriticalAlert(sms).notify('+1555', 'db down');
new InfoAlert(slack).notify('#ops', 'deploy done');
// 2 alert types + 3 channels = 5 classes, not 6, and the gap widens as you grow.` },
    real: 'JDBC (one API, many drivers), logging frameworks (logger vs appenders), graphics APIs (shape vs renderer), cross-platform UI libraries.',
    related: ['adapter', 'strategy', 'abstract-factory'],
  },
  {
    id: 'composite', cat: 'structural', icon: '🌳', title: 'Composite',
    tagline: 'Treat a single item and a group of items the same way.',
    smell: 'You have a tree (folders/files, menus, org charts) and keep writing "if leaf ... else loop children".',
    analogy: 'Files and folders. You can ask either for its size; a folder just adds up its contents.',
    problem: "An e-commerce cart contains products and bundles; bundles contain products and other bundles. To compute the price you'd need recursive special cases everywhere.",
    idea: [
      "A **Composite** gives leaves and containers the **same interface**. A container holds children of that same interface and implements each operation by **delegating to its children**.",
      "Callers write `item.price()` without caring whether `item` is one product or a whole nested bundle. Recursion is hidden inside the structure.",
      "Use it whenever the data is naturally **a tree with uniform operations**: UI component trees, file systems, expression trees, permission groups, org hierarchies.",
    ],
    parts: [{ t: 'Component', d: 'Common interface (price(), render()).' }, { t: 'Leaf', d: 'A simple item with real behaviour.' }, { t: 'Composite', d: 'A container whose operations aggregate its children.' }],
    use: ['Part-whole hierarchies (trees) with uniform operations.', 'Clients should ignore the difference between one and many.', 'UI trees, menus, file systems, ASTs, permission groups.'],
    avoid: ['The structure is flat, so a plain array is fine.', 'Leaves and containers need very different operations (the shared interface gets awkward).', 'Deep trees with expensive recursive calls (cache results).'],
    code: { title: 'Cart with nested bundles', lang: 'js', src: `class Product {
  constructor(name, price) { this.name = name; this.p = price; }
  price() { return this.p; }
}
class Bundle {
  constructor(name, items = [], discount = 0) { this.name = name; this.items = items; this.discount = discount; }
  add(item) { this.items.push(item); return this; }
  price() {
    const total = this.items.reduce((sum, i) => sum + i.price(), 0);   // same call on leaf or bundle
    return total * (1 - this.discount);
  }
}

const gamingSetup = new Bundle('Gaming setup', [
  new Product('Mouse', 40),
  new Product('Keyboard', 80),
  new Bundle('Audio', [new Product('Headset', 90), new Product('Mic', 60)], 0.1),
], 0.05);

console.log(gamingSetup.price());   // recursion handled inside` },
    real: 'The DOM and React component trees, file systems, Unity scene graphs, GraphQL query ASTs, nested comments.',
    related: ['decorator', 'iterator', 'visitor'],
  },
  {
    id: 'decorator', cat: 'structural', icon: '🎁', title: 'Decorator',
    tagline: 'Add behaviour by wrapping, without changing the original.',
    smell: 'You want to bolt on logging, caching, retries or auth, in any combination, without subclass explosions.',
    analogy: 'Gift wrapping: the gift is unchanged; each layer (paper, ribbon, bow) adds something and can be stacked.',
    problem: "You have a `fetchUser` function. Some call sites need caching, some need retries, some need logging, some need all three. Subclassing for every combination is impossible.",
    idea: [
      "A **Decorator** wraps an object (or function) that has the **same interface**, adds behaviour before/after delegating, and returns the same kind of thing. Because the result looks identical, you can **stack** decorators in any order.",
      "It's **composition over inheritance**: instead of `CachedLoggedRetryingClient`, you write `withCache(withRetry(withLogging(client)))`. Each concern lives in one small, testable wrapper.",
      "Decorator is *everywhere*: Express/Koa middleware, Python `@decorators`, TypeScript decorators, higher-order components in React, HTTP client interceptors. Order matters (cache outside retry, or inside?), so think about it.",
    ],
    parts: [{ t: 'Component', d: 'The shared interface (a function or class).' }, { t: 'Concrete component', d: 'The real thing being wrapped.' }, { t: 'Decorator', d: 'Same interface, holds the wrapped one, adds behaviour around the call.' }],
    use: ['Cross-cutting concerns: logging, caching, auth, retries, metrics, timing.', 'You need combinations decided at runtime.', 'You cannot or should not modify the original.'],
    avoid: ['Order-dependent stacks nobody can reason about: document the order.', 'The wrapper changes the interface (then it is an Adapter).', 'A long chain makes stack traces and debugging painful.'],
    code: { title: 'Function decorators', lang: 'js', src: `const withLogging = (fn, name) => async (...args) => {
  const t0 = performance.now();
  try { return await fn(...args); }
  finally { console.log(name + ' took ' + (performance.now() - t0).toFixed(0) + 'ms'); }
};

const withRetry = (fn, tries = 3) => async (...args) => {
  for (let i = 1; ; i++) {
    try { return await fn(...args); }
    catch (e) { if (i >= tries) throw e; }
  }
};

const withCache = (fn) => {
  const cache = new Map();
  return async (key) => {
    if (!cache.has(key)) cache.set(key, await fn(key));
    return cache.get(key);
  };
};

// Compose: cache outermost, so a hit skips retries and logging entirely
const getUser = withCache(withRetry(withLogging(fetchUser, 'fetchUser')));` },
    real: 'Express/Koa middleware, Java `BufferedReader(new FileReader())`, React higher-order components, Axios interceptors, Python `@lru_cache`.',
    related: ['proxy', 'adapter', 'chain-of-responsibility', 'strategy'],
  },
  {
    id: 'facade', cat: 'structural', icon: '🚪', title: 'Facade',
    tagline: 'One simple front door to a complicated subsystem.',
    smell: 'Callers must orchestrate 5 classes in the right order just to do one common thing.',
    analogy: 'A hotel concierge. You say "dinner for two at 8"; they deal with the restaurant, taxi and calendar.',
    problem: "Placing an order requires calling inventory, pricing, payment, shipping and email services in the correct order, with the right error handling. Three controllers copy-pasted that dance, slightly differently.",
    idea: [
      "A **Facade** is a class or module offering a **small, high-level API** over a complex subsystem. It doesn't hide the subsystem (advanced users can still use it), it just provides the easy path for the 90% case.",
      "It reduces **coupling**: clients depend on one simple object rather than many internals, so you can refactor the internals freely. It also gives you **one place** to put orchestration and error handling.",
      "Facade ≠ Adapter. Adapter makes *one* interface match another; Facade makes *many* things easier to use. API gateways and BFFs (backend-for-frontend) are Facades at architectural scale.",
    ],
    parts: [{ t: 'Facade', d: 'Simple methods (placeOrder, refund).' }, { t: 'Subsystem classes', d: 'Inventory, Pricing, Payment, Shipping, Email.' }, { t: 'Client', d: 'Talks only to the facade for common tasks.' }],
    use: ['A complex library or subsystem with a common usage path.', 'You want to cut coupling between layers.', 'Wrapping messy legacy code behind a clean API.'],
    avoid: ['The facade becomes a "god object" that does everything.', 'It hides capabilities clients actually need: expose an escape hatch.', 'It only forwards one call: pointless indirection.'],
    code: { title: 'Order facade', lang: 'js', src: `class OrderFacade {
  constructor({ inventory, pricing, payments, shipping, mailer }) {
    Object.assign(this, { inventory, pricing, payments, shipping, mailer });
  }

  async placeOrder(user, cart) {
    await this.inventory.reserve(cart.items);                 // 1
    const total = await this.pricing.total(cart, user);       // 2
    try {
      const payment = await this.payments.charge(user, total);// 3
      const label = await this.shipping.createLabel(user, cart); // 4
      await this.mailer.sendReceipt(user, { total, label });  // 5
      return { ok: true, payment, label };
    } catch (err) {
      await this.inventory.release(cart.items);               // consistent cleanup
      throw err;
    }
  }
}

// Controllers now just do:  await orders.placeOrder(user, cart);` },
    real: 'jQuery (`$()` over messy DOM APIs), API gateways / BFFs, AWS SDK high-level clients, `fetch` over XHR, Spring service layers.',
    related: ['adapter', 'mediator', 'singleton'],
  },
  {
    id: 'flyweight', cat: 'structural', icon: '🪶', title: 'Flyweight',
    tagline: 'Share common data between many objects to save memory.',
    smell: 'You have hundreds of thousands of similar objects, and most of their fields are identical.',
    analogy: 'A print shop keeps one metal stamp per letter, not one per occurrence. A book reuses the same "e" stamp 50,000 times.',
    problem: "A map editor renders a million trees. Each `Tree` object stores its 3D mesh and texture (2 MB) plus x, y and size. 1M × 2 MB = 2 TB of RAM.",
    idea: [
      "A **Flyweight** splits object state into **intrinsic** (shared, immutable: the mesh and texture) and **extrinsic** (unique per use: x, y, size). The shared part lives in a small number of flyweight objects, usually fetched from a **factory/cache**; the unique part is passed in or stored cheaply.",
      "The result: a million trees reference five tree *types*. Memory drops by orders of magnitude.",
      "Flyweights must be **immutable**, since many users share them. You see the idea in string interning, icon caches, glyph caches in text editors, and tile maps in games. It's an optimisation, so use it after measuring.",
    ],
    parts: [{ t: 'Flyweight', d: 'Immutable shared object holding intrinsic state.' }, { t: 'Flyweight factory', d: 'Cache that returns the same flyweight for the same key.' }, { t: 'Context', d: 'The per-item data (position, size) kept outside or in a light wrapper.' }],
    use: ['Huge numbers of similar objects causing memory pressure.', 'Most state can be made immutable and shared.', 'Games, text rendering, maps, large UIs, caches of parsed values.'],
    avoid: ['Memory is not actually a problem: this adds complexity.', 'Shared state must change per object (breaks the pattern).', 'Premature optimisation: profile first.'],
    code: { title: 'Shared tree types', lang: 'js', src: `// Flyweight factory: one TreeType per (name, texture)
const types = new Map();
function treeType(name, texture) {
  const key = name + '|' + texture;
  if (!types.has(key)) types.set(key, Object.freeze({ name, texture, mesh: loadMesh(name) })); // heavy, once
  return types.get(key);
}

// Light per-tree object: only extrinsic state + a pointer to the shared type
class Tree {
  constructor(x, y, size, type) { this.x = x; this.y = y; this.size = size; this.type = type; }
  draw(ctx) { ctx.drawMesh(this.type.mesh, this.x, this.y, this.size); }
}

const forest = [];
for (let i = 0; i < 1_000_000; i++) {
  forest.push(new Tree(rand(), rand(), rand(1, 3), treeType('oak', 'oak.png')));
}
// 1M small Tree objects, ONE shared mesh.` },
    real: 'String interning in Java/Python, browser glyph/icon caches, React element reuse, game tile/particle systems, Lucene term dictionaries.',
    related: ['prototype', 'object-pool', 'singleton'],
  },
  {
    id: 'proxy', cat: 'structural', icon: '🕵️', title: 'Proxy',
    tagline: 'A stand-in that controls access to the real object.',
    smell: 'You need lazy loading, access control, caching, remote calls or logging around an object, transparently.',
    analogy: 'A receptionist. You talk to them like you would the boss, but they decide who gets through, take messages and keep the schedule.',
    problem: "Loading a full-resolution image or a 50 MB report is slow, and not every user is allowed to open it. You want callers to treat it like a normal object while the heavy work and permission checks happen behind the scenes.",
    idea: [
      "A **Proxy** has the **same interface** as the real object and sits in front of it. It decides **if, when and how** to forward the call. Common kinds: **virtual** (lazy load), **protection** (auth), **caching**, **remote** (hides the network), and **logging/metrics**.",
      "Callers can't tell the difference, which lets you add control without touching either side. JavaScript has native support: the built-in `Proxy` object intercepts property reads/writes.",
      "How is it different from Decorator? Structure is the same; the intent differs. Decorator **adds features** you stack; Proxy **controls access** to one specific object and often manages its lifecycle.",
    ],
    parts: [{ t: 'Subject', d: 'The shared interface.' }, { t: 'Real subject', d: 'The actual (possibly heavy or remote) object.' }, { t: 'Proxy', d: 'Implements the interface and guards/defers/caches calls to the real subject.' }],
    use: ['Lazy loading expensive objects.', 'Access control and permission checks.', 'Transparent caching, rate limiting or remote-call stubs (RPC clients, ORMs).'],
    avoid: ['The indirection hides latency: remote proxies that look local mislead people.', 'Simple direct calls are enough.', 'Heavy use of dynamic proxies complicates debugging.'],
    code: { title: 'Lazy + protection proxy', lang: 'js', src: `class Report {                      // real subject: expensive
  constructor(id) { this.id = id; this.data = loadHugeFile(id); }  // slow!
  read() { return this.data; }
}

class ReportProxy {                 // same interface: read()
  #real = null;
  constructor(id, user) { this.id = id; this.user = user; }
  read() {
    if (!this.user.can('reports:read')) throw new Error('403 Forbidden');  // protection
    this.#real ??= new Report(this.id);                                   // lazy: load on first use
    return this.#real.read();
  }
}

// Built-in Proxy: validation with zero changes to the target
const settings = new Proxy({}, {
  set(t, k, v) { if (k === 'port' && !(v > 0 && v < 65536)) throw new RangeError('bad port'); t[k] = v; return true; },
});` },
    real: 'JS `Proxy` (Vue 3 reactivity), Hibernate lazy-loaded entities, gRPC/REST client stubs, Nginx/Envoy as reverse proxies, CDN edge caches.',
    related: ['decorator', 'adapter', 'facade'],
  },
];
