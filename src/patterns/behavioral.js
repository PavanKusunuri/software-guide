/* Behavioral patterns: how objects communicate and share responsibility */
export const BEHAVIORAL = [
  {
    id: 'strategy', cat: 'behavioral', icon: '♟️', title: 'Strategy',
    tagline: 'Swap algorithms at runtime behind one interface.',
    smell: 'A big if/else or switch chooses between ways of doing the same job (pricing, sorting, routing, compression).',
    analogy: 'Getting to the airport: car, train or taxi. Same goal, interchangeable approaches; you pick based on the situation.',
    problem: "Shipping cost depends on the carrier: flat rate, by weight, by distance, free over $50. A `calculateShipping` function with a 120-line switch grows with every new rule, and testing one branch means navigating them all.",
    idea: [
      "**Strategy** defines a family of algorithms, puts each behind the **same interface**, and lets the caller (the *context*) pick one. The context just calls `strategy.run(input)`.",
      "Adding a new algorithm means writing one small class or function; the context and other strategies are untouched (Open/Closed). Each strategy is **easy to test in isolation**, and you can switch at runtime (by config, user plan, A/B flag).",
      "In languages with first-class functions, a strategy is simply **a function you pass in**: `items.sort(compareFn)` is Strategy. Don't build a class hierarchy where a function will do.",
    ],
    parts: [{ t: 'Strategy', d: 'The interface (a function signature is enough).' }, { t: 'Concrete strategies', d: 'FlatRate, ByWeight, FreeOver50.' }, { t: 'Context', d: 'Holds a strategy and delegates to it.' }],
    use: ['Several interchangeable algorithms for one task.', 'A conditional picks behaviour and keeps growing.', 'You want to choose or change behaviour at runtime (pricing tiers, auth methods, retry policies).'],
    avoid: ['Only two stable branches: an `if` is simpler.', 'The strategies need lots of context-internal state: the interface gets leaky.', 'Callers must know which strategy to pick, which just moves the complexity.'],
    code: { title: 'Pluggable shipping rules', lang: 'js', src: `const shipping = {
  flat:     (order) => 5,
  byWeight: (order) => 2 + order.kg * 1.5,
  express:  (order) => 15 + order.kg * 2,
  freeOver: (limit) => (order) => (order.total >= limit ? 0 : 5),   // strategy factory
};

function checkout(order, strategy) {
  const fee = strategy(order);
  return { ...order, fee, grand: order.total + fee };
}

checkout({ total: 80, kg: 3 }, shipping.freeOver(50));   // fee 0
checkout({ total: 20, kg: 3 }, shipping.byWeight);       // fee 6.5

// Choose at runtime:
const strategy = user.isPrime ? shipping.freeOver(0) : shipping.byWeight;` },
    real: '`Array.sort(compareFn)`, Passport.js auth strategies, compression algorithms (gzip/brotli), payment routing, load-balancing algorithms (round-robin, least-conn).',
    related: ['state', 'template-method', 'factory-method', 'decorator'],
  },
  {
    id: 'observer', cat: 'behavioral', icon: '📡', title: 'Observer',
    tagline: 'Notify many listeners when something changes.',
    smell: 'When X changes, A, B and C must react, and X should not know about A, B or C.',
    analogy: 'A newsletter. The publisher sends one issue; subscribers come and go without the publisher knowing who they are.',
    problem: "When an order is placed you must send an email, update analytics, reserve stock and notify the warehouse. Putting all of that inside `placeOrder` couples it to every downstream concern.",
    idea: [
      "**Observer** lets a **subject** keep a list of **observers** and notify them automatically whenever its state changes or an event happens. Observers subscribe and unsubscribe at runtime. The subject just says *\"something happened\"*.",
      "It **decouples** the thing that changes from the things that react. Adding a new reaction means subscribing, not editing the publisher. This is the basis of **events**, **reactive UIs**, `EventEmitter`, DOM `addEventListener`, and RxJS.",
      "Watch for: **memory leaks** (forgot to unsubscribe), **unexpected order**, **cascading updates** (observer changes the subject), and errors in one listener breaking others. At service scale, the same idea becomes **Pub/Sub** with a broker (see Event-driven architecture lesson).",
    ],
    parts: [{ t: 'Subject / Observable', d: 'Keeps listeners, calls them on change.' }, { t: 'Observer / Listener', d: 'A callback or object with update(data).' }, { t: 'subscribe / unsubscribe', d: 'Attach and detach at runtime.' }],
    use: ['One-to-many notifications with loose coupling.', 'UI state → views, model changes, domain events.', 'Plugin / hook systems.'],
    avoid: ['The flow is hard to follow: too many hidden reactions make debugging a nightmare.', 'You need guaranteed delivery or ordering across processes: use a real message broker.', 'Forgetting to unsubscribe: leaks.'],
    code: { title: 'Tiny typed emitter', lang: 'js', src: `class Emitter {
  #handlers = new Map();
  on(event, fn) {
    (this.#handlers.get(event) ?? this.#handlers.set(event, new Set()).get(event)).add(fn);
    return () => this.#handlers.get(event).delete(fn);       // returns "unsubscribe"
  }
  emit(event, data) {
    for (const fn of this.#handlers.get(event) ?? []) {
      try { fn(data); } catch (e) { console.error('listener failed', e); }   // one bad listener won't break others
    }
  }
}

const orders = new Emitter();
orders.on('placed', (o) => sendReceipt(o));
orders.on('placed', (o) => analytics.track('order', o));
const stop = orders.on('placed', (o) => warehouse.notify(o));

orders.emit('placed', { id: 42, total: 99 });   // all three react
stop();                                           // unsubscribe when done` },
    real: 'DOM events, Node `EventEmitter`, Redux/Zustand subscriptions, RxJS observables, Vue/MobX reactivity, webhooks.',
    related: ['mediator', 'pubsub', 'command'],
  },
  {
    id: 'command', cat: 'behavioral', icon: '📝', title: 'Command',
    tagline: 'Turn an action into an object you can queue, log or undo.',
    smell: 'You need undo/redo, job queues, macros, or to schedule and replay actions.',
    analogy: 'A restaurant order ticket. The waiter writes the request on paper; the kitchen can queue it, reorder it or cancel it later.',
    problem: "A text editor needs undo/redo. Calling `editor.insert('x')` directly leaves no record of *what* happened or how to reverse it.",
    idea: [
      "A **Command** packages a request (what to do + its parameters) into an **object** with an `execute()` method, often an `undo()` too. Because actions are now data, you can **store, queue, log, retry, serialise and reverse** them.",
      "This unlocks **undo/redo stacks**, **job queues** (a queued job is a serialised command), **macros**, **transactions**, and **audit logs**. It also decouples *who triggers* an action (a button, a shortcut) from *who performs* it.",
      "CQRS commands and event sourcing are the same idea at system level. Keep commands small, with explicit inputs; make `undo` precise (store the previous value, don't try to compute the reverse).",
    ],
    parts: [{ t: 'Command', d: 'Interface with execute() and optionally undo().' }, { t: 'Receiver', d: 'The object that does the real work (the document).' }, { t: 'Invoker', d: 'Triggers and stores commands (history, queue, button).' }],
    use: ['Undo/redo and history.', 'Queued, scheduled or retried work (jobs, tasks).', 'Auditable or replayable operations.'],
    avoid: ["A simple callback does the job, so you don't need ceremony.", 'Commands carry hidden dependencies and cannot be serialised.', 'Undo is impossible (sent an email): model it as a compensating action instead.'],
    code: { title: 'Undo / redo history', lang: 'js', src: `class InsertText {
  constructor(doc, pos, text) { Object.assign(this, { doc, pos, text }); }
  execute() { this.doc.text = this.doc.text.slice(0, this.pos) + this.text + this.doc.text.slice(this.pos); }
  undo()    { this.doc.text = this.doc.text.slice(0, this.pos) + this.doc.text.slice(this.pos + this.text.length); }
}

class History {
  #done = []; #undone = [];
  run(cmd)  { cmd.execute(); this.#done.push(cmd); this.#undone.length = 0; }
  undo()    { const c = this.#done.pop();   if (c) { c.undo();    this.#undone.push(c); } }
  redo()    { const c = this.#undone.pop(); if (c) { c.execute(); this.#done.push(c); } }
}

const doc = { text: 'Hello' }, h = new History();
h.run(new InsertText(doc, 5, ' world'));   // "Hello world"
h.undo();                                    // "Hello"
h.redo();                                    // "Hello world"` },
    real: 'Editor undo stacks, Redux actions, Sidekiq/BullMQ jobs, database write-ahead logs, Git commits, CQRS command handlers.',
    related: ['memento', 'chain-of-responsibility', 'pubsub'],
  },
  {
    id: 'state', cat: 'behavioral', icon: '🚦', title: 'State',
    tagline: 'Let an object change its behaviour when its state changes.',
    smell: 'Methods are full of `if (status === ...)` checks and illegal transitions slip through.',
    analogy: 'A traffic light or a vending machine: the same button press does different things depending on the current state.',
    problem: "An `Order` can be draft, paid, shipped, delivered or cancelled. `cancel()` is allowed in some states, forbidden in others, and refunds only if paid. The `if` ladders are repeated in every method.",
    idea: [
      "The **State** pattern models each state as its own object (or a table row) that defines **what actions are valid and what happens next**. The context delegates to its current state, and states trigger transitions.",
      "Illegal transitions are **impossible by construction** (a shipped order has no `cancel` in its state). Behaviour per state lives in one place, so adding a state doesn't touch the rest.",
      "In practice a lightweight **finite state machine** (a transitions table) is often clearer than classes. Libraries like XState help for complex flows (checkout, onboarding, media players).",
    ],
    parts: [{ t: 'Context', d: 'The object with a current state (Order).' }, { t: 'State', d: 'Defines allowed actions and next states.' }, { t: 'Transitions', d: 'Rules like paid + ship → shipped.' }],
    use: ['Behaviour depends on a lifecycle (orders, tickets, payments, connections).', 'Many `if (status)` branches repeated across methods.', 'You need to forbid invalid transitions.'],
    avoid: ['Two or three simple states: a status field plus a guard is fine.', 'States share most behaviour: a class per state is overkill.', 'Hidden transitions scattered across the code.'],
    code: { title: 'Order as a state machine', lang: 'js', src: `const transitions = {
  draft:     { pay: 'paid',    cancel: 'cancelled' },
  paid:      { ship: 'shipped', cancel: 'cancelled' },   // cancel from paid triggers refund elsewhere
  shipped:   { deliver: 'delivered' },
  delivered: {},
  cancelled: {},
};

class Order {
  state = 'draft';
  dispatch(action) {
    const next = transitions[this.state][action];
    if (!next) throw new Error('Cannot "' + action + '" while ' + this.state);
    console.log(this.state + ' --' + action + '--> ' + next);
    this.state = next;
    return this;
  }
}

new Order().dispatch('pay').dispatch('ship');   // OK
new Order().dispatch('ship');                    // throws: can't ship a draft` },
    real: 'TCP connection states, payment/order workflows, media players (playing/paused/buffering), XState, game character AI.',
    related: ['strategy', 'command'],
  },
  {
    id: 'template-method', cat: 'behavioral', icon: '📋', title: 'Template Method',
    tagline: 'Fix the skeleton of an algorithm; let subclasses fill in steps.',
    smell: 'Several classes follow the same sequence of steps, and differ only in one or two of them.',
    analogy: 'A recipe format: preheat, prepare, cook, serve. Every dish follows it, and only "prepare" and "cook" differ.',
    problem: "Importers for CSV, JSON and XML all do: open file → parse → validate → save → report. Each copy-pasted the whole flow and changed the parse step, so a bug fix in 'save' needs three edits.",
    idea: [
      "A **Template Method** defines the algorithm's **skeleton in a base class** (`run()` calls step1, step2, step3) while some steps are **abstract or overridable hooks** that subclasses implement.",
      "The invariant parts live in one place; only the variation is written per subclass. The base class controls the flow (*\"Hollywood principle\": don't call us, we'll call you*).",
      "It uses inheritance, so it's less flexible than Strategy (which uses composition). Prefer Strategy when you want to swap behaviour at runtime or the variations are independent; use Template Method for **stable pipelines with a few varying steps**, like frameworks and lifecycle hooks.",
    ],
    parts: [{ t: 'Template method', d: 'Base-class method calling steps in a fixed order.' }, { t: 'Abstract steps', d: 'Must be implemented by subclasses (parse).' }, { t: 'Hooks', d: 'Optional steps with default behaviour (beforeSave).' }],
    use: ['A fixed workflow with a few customisable steps.', 'Removing duplicated flow across similar classes.', 'Frameworks and lifecycle hooks (setUp/tearDown, componentDidMount).'],
    avoid: ['Variations are independent of each other: Strategy composes better.', 'Deep inheritance trees, which are fragile.', 'Subclasses need to override almost every step.'],
    code: { title: 'Importer skeleton', lang: 'js', src: `class Importer {
  async run(file) {                       // the template: order is fixed
    const raw    = await this.read(file);
    const rows   = this.parse(raw);       // varies
    const valid  = rows.filter((r) => this.validate(r));
    await this.save(valid);
    this.report(rows.length, valid.length);
  }
  async read(file) { return fs.promises.readFile(file, 'utf8'); }
  parse()          { throw new Error('subclass must implement parse()'); }
  validate(row)    { return row.email?.includes('@'); }          // hook with default
  async save(rows) { await db.insertMany('users', rows); }
  report(n, ok)    { console.log(ok + '/' + n + ' rows imported'); }
}

class CsvImporter  extends Importer { parse(t) { return csvToObjects(t); } }
class JsonImporter extends Importer { parse(t) { return JSON.parse(t); } }
class XmlImporter  extends Importer {
  parse(t) { return xmlToObjects(t); }
  validate(r) { return super.validate(r) && r.country; }      // extend a hook
}` },
    real: 'JUnit setUp/test/tearDown, React class lifecycle, Django class-based views, Express-style framework hooks, build tools with before/after phases.',
    related: ['strategy', 'factory-method', 'chain-of-responsibility'],
  },
  {
    id: 'chain-of-responsibility', cat: 'behavioral', icon: '⛓️', title: 'Chain of Responsibility',
    tagline: 'Pass a request along handlers until one deals with it.',
    smell: 'A request goes through several checks or processing steps, any of which may stop or modify it.',
    analogy: 'Customer support tiers: level 1 tries, escalates to level 2, then a manager. Each decides whether to handle or pass on.',
    problem: "Incoming HTTP requests need logging, auth, rate-limiting, body parsing, validation, then the real handler. Writing this as one giant function is unreadable and impossible to reorder or reuse.",
    idea: [
      "In a **Chain of Responsibility**, handlers are linked in order. Each gets the request and either **handles it**, **stops it** (short-circuit), or **calls the next** handler, optionally before and after.",
      "Each handler has **one job** and the chain is assembled by configuration, so you can add, remove or reorder steps without touching the others. This is exactly the **middleware pipeline** in Express, Koa, ASP.NET and Django.",
      "Pitfalls: a request can fall off the end unhandled, order matters (auth before parsing sensitive bodies?), and debugging requires visibility of which link ran. Add logging or tracing to the chain.",
    ],
    parts: [{ t: 'Handler', d: 'Interface: handle(request, next).' }, { t: 'Concrete handlers', d: 'Auth, rate limit, validation, business logic.' }, { t: 'Chain', d: 'The ordered list wired together.' }],
    use: ['Request pipelines and middleware.', 'Multiple possible handlers, decided at runtime.', 'Validation chains, approval workflows, event bubbling.'],
    avoid: ['Only one handler ever applies: just call it.', 'Every step depends heavily on the others: a plain function may be clearer.', 'Hard-to-debug flows without tracing.'],
    code: { title: 'Middleware chain', lang: 'js', src: `function compose(middlewares) {
  return (ctx) => {
    let i = -1;
    const dispatch = (n) => {
      if (n <= i) throw new Error('next() called twice');
      i = n;
      const fn = middlewares[n];
      return fn ? fn(ctx, () => dispatch(n + 1)) : Promise.resolve();
    };
    return dispatch(0);
  };
}

const logger   = async (ctx, next) => { console.log(ctx.method, ctx.path); await next(); console.log('->', ctx.status); };
const auth     = async (ctx, next) => { if (!ctx.user) { ctx.status = 401; return; } await next(); };   // short-circuit
const rateLimit= async (ctx, next) => { if (tooMany(ctx.ip)) { ctx.status = 429; return; } await next(); };
const handler  = async (ctx)       => { ctx.status = 200; ctx.body = 'hello ' + ctx.user.name; };

const app = compose([logger, rateLimit, auth, handler]);
await app({ method: 'GET', path: '/me', ip: '1.2.3.4', user: { name: 'Ada' } });` },
    real: 'Express/Koa/Fastify middleware, Servlet filters, DOM event bubbling, logging handler chains, approval workflows.',
    related: ['decorator', 'command', 'observer'],
  },
  {
    id: 'iterator', cat: 'behavioral', icon: '🔁', title: 'Iterator',
    tagline: 'Walk through a collection without exposing how it is stored.',
    smell: 'Callers know whether data is an array, tree, page of an API or a stream, and loop differently each time.',
    analogy: 'A TV remote\'s "next channel" button. You don\'t need to know how channels are stored; you just keep pressing next.',
    problem: "You want to loop over all users, but they're served in pages of 100 by a REST API. Every caller re-implements the page-fetch loop and cursor handling.",
    idea: [
      "An **Iterator** provides a standard way to access elements **one at a time** (`next()`, `done`) while hiding the structure behind it: array, tree, linked list, database cursor or paged API.",
      "Most languages build it in: JS has the **iterator protocol** (`Symbol.iterator`), **generators** (`function*`) and **async iterators** (`for await`). Generators make custom iterators almost trivial.",
      "The big wins: **lazy evaluation** (compute or fetch on demand, so infinite or huge sequences are fine), a **uniform interface** for any collection, and several independent traversals at once.",
    ],
    parts: [{ t: 'Iterator', d: 'Has next() and a done flag.' }, { t: 'Iterable / Aggregate', d: 'Creates an iterator ([Symbol.iterator]).' }, { t: 'Client', d: 'Uses for…of without knowing the structure.' }],
    use: ['Traversing trees, graphs, linked structures or paged data uniformly.', 'Lazy or infinite sequences, streaming large data.', 'Multiple independent traversals.'],
    avoid: ['A plain array and `map/filter` are enough.', 'Mutating the collection while iterating: bugs.', 'Very simple needs: don\'t hand-roll what the language provides.'],
    code: { title: 'Async generator over a paged API', lang: 'js', src: `async function* allUsers(api) {
  let cursor = null;
  do {
    const page = await api.get('/users', { cursor, limit: 100 });
    yield* page.items;                    // hand out one user at a time
    cursor = page.nextCursor;
  } while (cursor);
}

// Caller has no idea about pages or cursors, and stops early at will:
for await (const user of allUsers(api)) {
  if (user.plan === 'enterprise') { console.log(user.email); break; }   // later pages never fetched
}

// Tree traversal with a sync generator:
function* walk(node) { yield node.value; for (const c of node.children ?? []) yield* walk(c); }
console.log([...walk(tree)]);` },
    real: 'JS `for…of`, generators, Java `Iterator`, Python iterators, database cursors, `fs.createReadStream` async iteration, Stripe SDK auto-pagination.',
    related: ['composite', 'visitor', 'command'],
  },
  {
    id: 'mediator', cat: 'behavioral', icon: '🧑‍⚖️', title: 'Mediator',
    tagline: 'Centralise how many objects talk to each other.',
    smell: 'Objects reference each other in a tangle; changing one breaks several others.',
    analogy: 'An air-traffic controller. Planes don\'t talk to each other directly; all communication goes through the tower.',
    problem: "A chat room has users who each hold references to every other user and call them directly. Add features (mute, rooms, moderation) and every user class must change. Everyone knows everyone: N² links.",
    idea: [
      "A **Mediator** is a central object that **coordinates communication** between components. Components only know the mediator, never each other, turning a mesh of N² dependencies into N links to the hub.",
      "It makes components **reusable and simpler**, since they just say *\"I did X\"* to the mediator. Coordination logic lives in one place and is easy to change.",
      "The risk is the mediator becoming a **god object**. Related: Observer lets anyone subscribe to a subject; Mediator centralises the *rules* of who talks to whom. Message buses, event brokers, and UI form controllers are everyday mediators.",
    ],
    parts: [{ t: 'Mediator', d: 'Knows all the colleagues and routes messages.' }, { t: 'Colleagues', d: 'Components that talk only to the mediator.' }, { t: 'Rules', d: 'Coordination logic (who hears what, when).' }],
    use: ['Many components with complex interactions (forms, dialogs, chat, workflows).', 'You want to reuse components independently.', 'Interaction rules change often and belong in one place.'],
    avoid: ['The mediator swallows all logic and grows huge.', 'Two objects talk directly: a mediator is overkill.', 'Hidden control flow that makes behaviour hard to trace.'],
    code: { title: 'Chat room mediator', lang: 'js', src: `class ChatRoom {                             // the mediator
  #users = new Map(); #muted = new Set();
  join(user)  { this.#users.set(user.name, user); user.room = this; this.broadcast('system', user.name + ' joined'); }
  mute(name)  { this.#muted.add(name); }
  broadcast(from, text) {
    if (this.#muted.has(from)) return;       // rule lives in ONE place
    for (const [name, u] of this.#users) if (name !== from) u.receive(from, text);
  }
  direct(from, to, text) { this.#users.get(to)?.receive(from + ' (private)', text); }
}

class User {                                 // knows only the room
  constructor(name) { this.name = name; }
  say(text) { this.room.broadcast(this.name, text); }
  receive(from, text) { console.log('[' + this.name + '] ' + from + ': ' + text); }
}

const room = new ChatRoom();
const ada = new User('Ada'), bob = new User('Bob');
room.join(ada); room.join(bob);
ada.say('hi all');` },
    real: 'Redux store, message buses, MVC controllers, dialog/form coordinators, chat servers, and brokers like Kafka at system scale.',
    related: ['observer', 'facade', 'pubsub'],
  },
  {
    id: 'memento', cat: 'behavioral', icon: '📸', title: 'Memento',
    tagline: 'Save and restore an object\'s state without breaking encapsulation.',
    smell: 'You need snapshots, checkpoints, drafts, or "restore previous version".',
    analogy: 'A video-game save point. You can load it later and be exactly where you were, without the game exposing its internals.',
    problem: "A drawing app wants 'revert to earlier version'. The editor has private fields; outside code shouldn't poke around in them to copy state, and copying everything for each keystroke is wasteful.",
    idea: [
      "A **Memento** is an **opaque snapshot** of an object's internal state. The *originator* creates it (`save()`) and can restore from it (`restore(m)`). A *caretaker* stores the mementos but never looks inside.",
      "This gives you **undo, checkpoints, drafts and time-travel** while keeping the object's internals private. With immutable data you can just keep old versions cheaply (structural sharing, as Redux/Immer do).",
      "Differences from Command: Command stores *actions* and reverses them; Memento stores *states* and restores them. They often work together (a command saves a memento before executing). Mind memory: snapshots of big state add up, so cap history or store diffs.",
    ],
    parts: [{ t: 'Originator', d: 'Creates a snapshot, restores from one.' }, { t: 'Memento', d: 'Immutable snapshot, opaque to others.' }, { t: 'Caretaker', d: 'Keeps the history (stack) of mementos.' }],
    use: ['Undo/redo via snapshots, drafts, "revert to saved".', 'Checkpoints before risky operations (migrations, bulk edits).', 'Time-travel debugging.'],
    avoid: ['State is huge and snapshots are expensive: store diffs or use immutable sharing.', 'The object holds non-copyable resources (sockets).', 'You need to reverse an *action* precisely: Command with undo may be lighter.'],
    code: { title: 'Editor with snapshots', lang: 'js', src: `class Editor {
  #text = ''; #cursor = 0;
  type(s) { this.#text += s; this.#cursor = this.#text.length; }
  get text() { return this.#text; }
  save()        { return Object.freeze({ text: this.#text, cursor: this.#cursor }); }  // memento
  restore(m)    { this.#text = m.text; this.#cursor = m.cursor; }
}

class Versions {                                 // caretaker: never inspects mementos
  #stack = [];
  push(m)  { this.#stack.push(m); if (this.#stack.length > 50) this.#stack.shift(); }   // cap memory
  pop()    { return this.#stack.pop(); }
}

const ed = new Editor(), history = new Versions();
history.push(ed.save());  ed.type('Hello');
history.push(ed.save());  ed.type(' world');
ed.restore(history.pop());
console.log(ed.text);   // "Hello"` },
    real: 'Editor/Photoshop history, database snapshots and restore points, VM snapshots, Redux DevTools time travel, Git commits (immutable snapshots).',
    related: ['command', 'prototype', 'state'],
  },
  {
    id: 'visitor', cat: 'behavioral', icon: '🧳', title: 'Visitor',
    tagline: 'Add new operations to a structure without changing its classes.',
    smell: 'You keep adding operations (print, evaluate, export, validate) to a stable family of node types.',
    analogy: 'A tax inspector visiting different kinds of businesses (shop, factory, farm). Each business "accepts" the visitor; the inspector knows what to do for each type.',
    problem: "An expression tree has `Number`, `Add`, `Multiply` nodes. You need to evaluate it, pretty-print it, and optimise it. Adding each operation as a method to every node class bloats them and mixes unrelated concerns.",
    idea: [
      "**Visitor** moves operations **out of the data classes** into separate *visitor* objects. Each node has an `accept(visitor)` method that calls the visitor's method for its own type (**double dispatch**). Adding a new operation = a new visitor; the node classes stay untouched.",
      "It is a good fit when the **set of node types is stable** but the **operations keep growing**: compilers (AST passes), document exporters, schema validators, linters.",
      "The trade-off is the opposite of subclassing: adding a *new node type* requires updating every visitor. In modern languages with pattern matching or discriminated unions (TypeScript, Rust, Kotlin), a `switch` on node type gives the same benefit with less ceremony.",
    ],
    parts: [{ t: 'Element', d: 'Node type with accept(visitor).' }, { t: 'Visitor', d: 'One method per element type (visitNumber, visitAdd…).' }, { t: 'Concrete visitors', d: 'Evaluate, Print, Optimise…' }],
    use: ['Stable object structure (AST, document tree) with many operations.', 'You want to keep operations separate from the data classes.', 'Compilers, linters, serialisers, report generators.'],
    avoid: ['Element types change often: every visitor must change.', 'A simple `switch`/pattern match on a tagged union does the job.', 'It needs access to private internals of elements.'],
    code: { title: 'Expression tree visitors', lang: 'js', src: `class Num { constructor(v) { this.v = v; }            accept(vis) { return vis.num(this); } }
class Add { constructor(l, r) { this.l = l; this.r = r; } accept(vis) { return vis.add(this); } }
class Mul { constructor(l, r) { this.l = l; this.r = r; } accept(vis) { return vis.mul(this); } }

const evaluate = {
  num: (n) => n.v,
  add: (n) => n.l.accept(evaluate) + n.r.accept(evaluate),
  mul: (n) => n.l.accept(evaluate) * n.r.accept(evaluate),
};
const print = {
  num: (n) => String(n.v),
  add: (n) => '(' + n.l.accept(print) + ' + ' + n.r.accept(print) + ')',
  mul: (n) => n.l.accept(print) + ' * ' + n.r.accept(print),
};

const tree = new Mul(new Add(new Num(2), new Num(3)), new Num(4));
tree.accept(print);      // "(2 + 3) * 4"
tree.accept(evaluate);   // 20
// New operation (e.g. optimise)? Write one new object. No node class changes.` },
    real: 'Babel/ESLint/TypeScript AST visitors, Java `FileVisitor`, compilers\' semantic passes, Markdown renderers, Protobuf/JSON-schema tooling.',
    related: ['composite', 'iterator', 'interpreter'],
  },
  {
    id: 'interpreter', cat: 'behavioral', icon: '🔤', title: 'Interpreter',
    tagline: 'Define a small language and an engine that evaluates it.',
    smell: 'Users need to express rules or queries (filters, formulas, routing rules) that you can\'t hard-code.',
    analogy: 'A musician reading sheet music: a defined notation (grammar), and an interpreter who turns symbols into sound.',
    problem: "Marketing wants to define audiences like `country = 'US' AND age > 30 OR vip`. Hard-coding every combination is impossible, and letting them write raw SQL or code is dangerous.",
    idea: [
      "The **Interpreter** pattern represents sentences of a small **grammar** as a **tree of expression objects**, each with an `evaluate(context)` method. Composite structure + recursive evaluation = an interpreter.",
      "You'd normally have a parser (text → tree) and the tree evaluator. For real languages use a **parser generator** or library; the hand-rolled version is for **small, focused DSLs**: rule engines, search filters, feature-flag targeting, template expressions, permission policies.",
      "Keep the language **tiny and safe**, since no arbitrary code execution. Performance is limited by tree walking; compile hot rules to functions or bytecode if needed.",
    ],
    parts: [{ t: 'Abstract expression', d: 'Interface with evaluate(ctx).' }, { t: 'Terminal expressions', d: 'Leaves: field comparisons, literals.' }, { t: 'Non-terminals', d: 'AND, OR, NOT that combine sub-expressions.' }],
    use: ['A simple rule or query language for end users or config.', 'Targeting rules, filters, routing, validation, permissions.', 'You can keep the grammar small.'],
    avoid: ['The grammar is large: use a real parser/language tooling.', 'Rules fit a few config flags.', 'Performance critical: tree-walking is slow for hot paths.'],
    code: { title: 'Audience rule engine', lang: 'js', src: `const eq  = (field, value) => (ctx) => ctx[field] === value;
const gt  = (field, n)     => (ctx) => ctx[field] > n;
const and = (...rules)     => (ctx) => rules.every((r) => r(ctx));
const or  = (...rules)     => (ctx) => rules.some((r) => r(ctx));
const not = (rule)         => (ctx) => !rule(ctx);

// country = 'US' AND (age > 30 OR vip)
const audience = and(eq('country', 'US'), or(gt('age', 30), eq('vip', true)));

audience({ country: 'US', age: 25, vip: true });   // true
audience({ country: 'FR', age: 40, vip: false });  // false

// Rules can be stored as JSON and rebuilt into functions: safe, no eval().
const spec = { and: [{ eq: ['country', 'US'] }, { gt: ['age', 30] }] };` },
    real: 'SQL engines, regex, feature-flag targeting rules, Elasticsearch query DSL, cron expressions, AWS IAM policy evaluation, spreadsheet formulas.',
    related: ['composite', 'visitor', 'specification'],
  },
];
