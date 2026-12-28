/* Extra depth for every pattern, kept apart from the main definitions:
   vs      – the look-alike patterns people mix it up with, and the deciding difference
   mistake – the most common way it goes wrong in real code
   py      – how Python's own features change (or replace) the pattern */
export const DEEPER = {
  singleton: {
    vs: [
      { with: 'dependency-injection', d: 'Singleton makes the class enforce "only one" and be reachable globally. DI just *passes in* one shared object. Same runtime result, but DI keeps it replaceable in tests.' },
      { with: 'object-pool', d: 'A singleton is exactly one object. A pool is several interchangeable objects handed out and returned.' },
    ],
    mistake: 'Storing per-request data (the current user, a request id) on a singleton. It is shared by every request, so one user\'s data leaks into another\'s.',
    py: 'A module-level object is already a singleton, so a class with `__new__` tricks is almost never needed. Use `functools.lru_cache` for lazy creation.',
  },
  'factory-method': {
    vs: [
      { with: 'abstract-factory', d: 'Factory Method creates **one** product. Abstract Factory creates a **matching family** of products.' },
      { with: 'builder', d: 'A factory picks *which* class to make. A builder controls *how a complex one is assembled* step by step.' },
    ],
    mistake: 'A factory that returns objects with different method names, so callers still need `if (type === ...)` checks. Every product must honour the same interface.',
    py: 'Classes are first-class values, so a dict of `name -> class` (as shown) is usually the whole pattern. `@classmethod` constructors like `User.from_json(...)` are factory methods too.',
  },
  'abstract-factory': {
    vs: [
      { with: 'factory-method', d: 'If you only ever need one product type, a single factory is enough. Reach for Abstract Factory when products must **stay consistent with each other**.' },
    ],
    mistake: 'Adding a new product type (say a cache client) means editing every factory. If new product types arrive often, a plain registry per type is easier to maintain.',
    py: 'Duck typing means the families need no shared base class. A dict of constructors per provider, or a small dataclass of factories, is enough.',
  },
  builder: {
    vs: [
      { with: 'factory-method', d: 'A factory decides *which* object. A builder decides *how to configure one*, often over many optional steps.' },
      { with: 'prototype', d: 'Prototype starts from a finished object and tweaks a copy. Builder starts from nothing and accumulates settings.' },
    ],
    mistake: 'Letting `build()` return a half-valid object. Validate required fields inside `build()` so invalid objects cannot exist.',
    py: 'Keyword arguments with defaults, plus a frozen `@dataclass`, replace most builders. Keep a real builder for multi-step assembly or when validation spans several fields.',
  },
  prototype: {
    vs: [
      { with: 'factory-method', d: 'A factory builds from scratch. A prototype **copies an existing configured object**, which is cheaper when setup is expensive.' },
    ],
    mistake: 'Shallow-copying an object that holds lists or dicts. The clone and the original then share and mutate the same inner data.',
    py: '`copy.deepcopy` is the built-in prototype. Define `__deepcopy__` when an object holds things that should not be copied (open files, locks, connections).',
  },
  'object-pool': {
    vs: [
      { with: 'flyweight', d: 'A pool lends out objects **one user at a time** and takes them back. A flyweight is shared by many users **at once** and is never changed.' },
      { with: 'singleton', d: 'A pool manages a bounded set of resources, not just one.' },
    ],
    mistake: 'Returning a connection to the pool while it is mid-transaction or still has a cursor open. The next borrower inherits that dirty state, so always reset on release.',
    py: 'Reach for the library pool first: `psycopg_pool`, SQLAlchemy\'s engine pool, `concurrent.futures.ThreadPoolExecutor`. A hand-rolled `asyncio` pool is for learning or unusual resources.',
  },
  adapter: {
    vs: [
      { with: 'facade', d: 'An adapter makes **one** incompatible interface match the one you expect. A facade gives a **simpler** interface to a whole subsystem.' },
      { with: 'bridge', d: 'An adapter fixes a mismatch *after the fact*. A bridge is designed up front so abstraction and implementation vary independently.' },
    ],
    mistake: 'Leaking vendor types through the adapter (returning Stripe\'s error or response object). Convert everything to **your own** types at the boundary.',
    py: '`typing.Protocol` lets you name the interface you expect without forcing the vendor class to inherit from anything.',
  },
  bridge: {
    vs: [
      { with: 'adapter', d: 'Bridge is a deliberate design choice made early. Adapter is a retrofit to glue two things that already exist.' },
      { with: 'strategy', d: 'Structurally almost identical. Strategy swaps an *algorithm* inside one class. Bridge splits a whole class hierarchy in two so each side can grow.' },
    ],
    mistake: 'Introducing a bridge when only one dimension varies. With one alert type and three channels you just need Strategy.',
    py: 'Composition comes naturally: pass the implementation object into `__init__`. Skip abstract base classes unless you want enforced contracts.',
  },
  composite: {
    vs: [
      { with: 'decorator', d: 'Both rely on recursive composition. A composite **holds many children** and combines them. A decorator **wraps exactly one** and adds behaviour.' },
      { with: 'visitor', d: 'Composite builds the tree. Visitor adds new operations over a finished tree.' },
    ],
    mistake: 'Putting `add()` and `remove()` on the leaf interface, so leaves throw "not supported". Keep child management only on the group class.',
    py: 'Give leaves and groups the same method name (`price()`), and duck typing does the rest. `sum(i.price() for i in items)` keeps recursion short.',
  },
  decorator: {
    vs: [
      { with: 'proxy', d: 'Both wrap an object with the same interface. A decorator **adds behaviour** the caller asked for. A proxy **controls access** (lazy, remote, permissions).' },
      { with: 'chain-of-responsibility', d: 'Decorators always pass through and add something. A chain link may **stop** the request.' },
    ],
    mistake: 'Getting the wrapping order wrong. `retry(cache(fn))` retries a cache lookup, while `cache(retry(fn))` caches the retried result. Order changes behaviour.',
    py: 'The `@decorator` syntax is this pattern built into the language. Always use `functools.wraps` so the wrapped function keeps its name and docstring.',
  },
  facade: {
    vs: [
      { with: 'adapter', d: 'A facade **simplifies** many classes into one entry point. An adapter **translates** one interface into another.' },
      { with: 'mediator', d: 'A facade is a one-way front door, and the subsystem does not know it exists. A mediator is a two-way hub that the components talk *through*.' },
    ],
    mistake: 'The facade slowly collects business rules until it becomes a god object. It should only **coordinate** calls, and the rules belong in the classes behind it.',
    py: 'Often just a module exposing a few functions, or a package `__init__.py` that re-exports a clean public API.',
  },
  flyweight: {
    vs: [
      { with: 'object-pool', d: 'Flyweights are shared and never change. Pooled objects are borrowed exclusively and returned.' },
      { with: 'prototype', d: 'Prototype copies to get a separate object. Flyweight deliberately **avoids** copies.' },
    ],
    mistake: 'Putting mutable fields in the shared part. One caller changes it and every user of that flyweight sees the change.',
    py: '`__slots__` on the light objects, `sys.intern` for repeated strings, and `lru_cache` as the flyweight factory give most of the saving.',
  },
  proxy: {
    vs: [
      { with: 'decorator', d: 'A proxy usually **creates or locates** the real object itself and controls when it is used. A decorator is **handed** the object and adds a feature.' },
      { with: 'adapter', d: 'A proxy keeps the **same** interface. An adapter changes it.' },
    ],
    mistake: 'A proxy that quietly swallows errors or retries a non-idempotent call. Be explicit about what the proxy is allowed to do on the caller\'s behalf.',
    py: '`__getattr__` forwards everything you do not override, and `__setattr__` intercepts writes. `unittest.mock` objects are proxies in practice.',
  },
  strategy: {
    vs: [
      { with: 'state', d: 'Same shape, different intent. With **Strategy the caller chooses** the algorithm. With **State the object switches itself** as its status changes.' },
      { with: 'template-method', d: 'Strategy swaps the whole algorithm using composition. Template Method fixes the skeleton and lets subclasses fill in steps.' },
    ],
    mistake: 'Making a Strategy class for every trivial rule. If it is one small expression, a function or lambda is the strategy.',
    py: 'Functions are objects, so pass a function. Use `Callable[[Order], float]` as the type. Reserve classes for strategies that need their own state.',
  },
  observer: {
    vs: [
      { with: 'pubsub', d: 'In Observer the subject **knows its observers** directly. In Pub/Sub a broker sits between and neither side knows the other.' },
      { with: 'mediator', d: 'Observer is one-to-many notification. A mediator centralises many-to-many coordination rules.' },
    ],
    mistake: 'Forgetting to unsubscribe. Long-lived subjects keep short-lived listeners alive (a memory leak) and still call them after they are dead.',
    py: 'Use `weakref.WeakSet` or `WeakMethod` so listeners can be garbage-collected. For one-off needs, `asyncio.Event` or `blinker` signals already exist.',
  },
  command: {
    vs: [
      { with: 'strategy', d: 'A strategy is *how* to do something now. A command is a **request packaged as an object** that can be stored, queued, logged and undone.' },
      { with: 'memento', d: 'Undo with commands replays the **inverse operation**. Undo with mementos **restores a saved snapshot**. Commands cost less memory, mementos are simpler for complex state.' },
    ],
    mistake: 'Writing `undo()` that is not an exact inverse (side effects, deletes with no stored data). Test that `execute()` then `undo()` returns the original state.',
    py: 'A `functools.partial` or a plain closure is a lightweight command. Use a class when you need `undo()` or want to serialise the command to a queue.',
  },
  state: {
    vs: [
      { with: 'strategy', d: 'Strategy is chosen **from outside** and stays put. State changes **from inside** as events happen.' },
    ],
    mistake: 'Scattering `if (status === ...)` checks outside the state machine, so the rules live in two places. Route every change through one `dispatch()`.',
    py: 'A transition dict plus `enum.Enum` states is clear for small machines. Libraries like `transitions` help once guards and callbacks appear.',
  },
  'template-method': {
    vs: [
      { with: 'strategy', d: 'Template Method uses **inheritance** and fixes the order of steps. Strategy uses **composition** and swaps the whole algorithm, so it is easier to test and combine.' },
    ],
    mistake: 'Subclasses that must call `super()` at exactly the right moment. If order matters, expose small hook methods instead of overridable big ones.',
    py: 'Mark required steps with `@abstractmethod`. Consider passing functions into one `run(read, parse, save)` instead of subclassing.',
  },
  'chain-of-responsibility': {
    vs: [
      { with: 'decorator', d: 'A chain handler may **decide to stop** the request. A decorator always forwards to the object it wraps.' },
      { with: 'command', d: 'Commands are the *requests*. A chain is a way of *routing* one request through handlers.' },
    ],
    mistake: 'Order bugs: rate-limiting after authentication lets unauthenticated users burn server time. Write the order down and test it.',
    py: 'WSGI/ASGI middleware, Django middleware and Flask `before_request` hooks are all this pattern. Calling `next` twice is a classic bug, so guard it.',
  },
  iterator: {
    vs: [
      { with: 'visitor', d: 'An iterator **walks** the structure and hands items to you. A visitor **runs an operation** on each kind of node.' },
    ],
    mistake: 'Loading a whole paged API into a list "to iterate it". Use a generator so pages are fetched only as far as the caller actually reads.',
    py: 'The `__iter__`/`__next__` protocol is built in, and `yield` writes iterators for you. `itertools` (chain, islice, groupby) composes them.',
  },
  mediator: {
    vs: [
      { with: 'observer', d: 'Observers react to one subject. A mediator holds the **rules for how many peers interact**, such as who may message whom.' },
      { with: 'facade', d: 'A mediator is used **by** the components it coordinates. A facade is used **by clients** in front of a subsystem.' },
    ],
    mistake: 'The mediator becomes the new tangle: one file that knows everything. Split it by feature once it grows past a few hundred lines.',
    py: 'GUI frameworks (Tkinter variables, Qt signals) and message routers play this role. A plain class holding references is often enough.',
  },
  memento: {
    vs: [
      { with: 'command', d: 'A memento stores **state**. A command stores **an action**. Pick by what is cheaper to keep and easier to restore.' },
    ],
    mistake: 'Snapshotting huge objects on every keystroke. Cap the history, store diffs, or snapshot on meaningful boundaries.',
    py: 'A frozen `@dataclass` makes a perfect memento, and `copy.deepcopy` snapshots anything. `deque(maxlen=n)` caps history for free.',
  },
  visitor: {
    vs: [
      { with: 'iterator', d: 'An iterator yields items. A visitor performs a **different operation per node type** without editing those node classes.' },
      { with: 'composite', d: 'Composite defines the tree. Visitor is how you add new behaviour over that tree later.' },
    ],
    mistake: 'Using Visitor when you add new **node types** often. Every visitor must then change. It pays off only when the node types are stable and operations keep growing.',
    py: '`functools.singledispatch` (or `match` with class patterns on 3.10+) dispatches on node type, so you usually skip `accept()` entirely.',
  },
  interpreter: {
    vs: [
      { with: 'specification', d: 'Specification composes yes/no business rules in code. Interpreter parses a rule **language** (text or JSON) into a tree of those rules.' },
    ],
    mistake: 'Using `eval()` on user-written rules. Build rules from a fixed set of safe operators, as shown, so users can never run arbitrary code.',
    py: 'Use `ast.literal_eval` for plain data, and a library such as `lark` or `pyparsing` when a real grammar is needed. Never `eval` untrusted text.',
  },
  'dependency-injection': {
    vs: [
      { with: 'singleton', d: 'DI says *where dependencies come from* (passed in). Singleton says *how many instances exist*. They combine well: a DI container can hand out one shared instance.' },
      { with: 'factory-method', d: 'A factory creates objects on demand inside your code. DI delivers ready-made ones to your constructor.' },
    ],
    mistake: 'Service Locator in disguise: classes reaching into a global container (`container.get(X)`) instead of declaring what they need in the constructor.',
    py: 'You rarely need a framework. Constructor arguments plus one `main()` that wires everything is a complete DI setup. FastAPI\'s `Depends` is DI for request handlers.',
  },
  repository: {
    vs: [
      { with: 'unit-of-work', d: 'A repository **loads and saves one kind of thing**. A unit of work **groups several saves into one transaction**. They are usually used together.' },
    ],
    mistake: 'A generic `find(query)` that leaks SQL or ORM details through the repository. Expose intent-revealing methods like `list_inactive_since(date)`.',
    py: 'Define the contract with `typing.Protocol` and write an in-memory twin for tests. SQLAlchemy sessions already act as a repository and unit of work.',
  },
  'unit-of-work': {
    vs: [
      { with: 'repository', d: 'The unit of work owns the transaction boundary. Repositories do the individual reads and writes inside it.' },
    ],
    mistake: 'Holding the transaction open across a network call (payment API, email). Slow external calls inside a transaction hold locks and exhaust the pool.',
    py: 'A context manager (`with`) is the natural shape. `sqlite3`, `psycopg` and SQLAlchemy connections already commit or roll back on exit.',
  },
  'null-object': {
    vs: [
      { with: 'proxy', d: 'A proxy forwards to a real object. A null object stands in for "nothing" and deliberately does nothing.' },
    ],
    mistake: 'Hiding real failures. A null logger is fine, but a null **payment gateway** that silently "succeeds" turns a configuration bug into lost money.',
    py: '`logging.NullHandler` and `unittest.mock.Mock` are built-in null objects. For optional values, a sensible default beats scattering `if x is None`.',
  },
  specification: {
    vs: [
      { with: 'strategy', d: 'A strategy *does* something. A specification only answers **"does this satisfy the rule?"** and can be combined with and/or/not.' },
      { with: 'interpreter', d: 'Both compose rules. Specification is plain code, Interpreter adds a language that users can write.' },
    ],
    mistake: 'Rules with hidden side effects or database calls. A specification should be a pure function of its input so it is safe to reuse and test.',
    py: 'Operator overloading (`__and__`, `__or__`, `__invert__`) makes rules read like the business sentence. Django\'s `Q` objects work this way.',
  },
  pubsub: {
    vs: [
      { with: 'observer', d: 'Observer has direct references. Pub/Sub adds a broker so publisher and subscribers **never know each other**, even across processes.' },
    ],
    mistake: 'Assuming exactly-once, in-order delivery. Real brokers deliver at-least-once, so subscribers must be **idempotent** and tolerate duplicates.',
    py: 'In process, a small broker or `blinker`. Across services, Redis Pub/Sub, RabbitMQ, Kafka or cloud queues carry the same idea over the network.',
  },
  mvc: {
    vs: [
      { with: 'mediator', d: 'The controller coordinates between model and view much like a mediator, but MVC is a whole-application layout, not a single object.' },
    ],
    mistake: 'Fat controllers: business rules and queries pile up in route handlers. Keep controllers thin and push rules into the model or service layer.',
    py: 'Django calls it MTV (Model, Template, View) and Flask/FastAPI leave the layout to you. The separation matters more than the names.',
  },
  'lazy-loading': {
    vs: [
      { with: 'proxy', d: 'Lazy loading is the *goal* (defer the cost). A virtual proxy is one way to achieve it by standing in until first use.' },
      { with: 'singleton', d: 'Lazily creating the one shared instance is a common pairing, but lazy loading applies to any costly value.' },
    ],
    mistake: 'The first user pays the whole cost, and concurrent first users can initialise twice. Guard with a lock or a shared promise, and warm it up at startup if latency matters.',
    py: '`functools.cached_property`, `functools.cache`, and imports inside functions cover most needs. Module `__getattr__` can lazy-load submodules.',
  },
};
