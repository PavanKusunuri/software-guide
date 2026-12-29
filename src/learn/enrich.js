/* Definitions and real-world examples for the lessons written before those fields existed.
   Key: "<track>/<lesson id>". Merged onto each lesson in tracks.js.
   Strings use double quotes; inner quotes are single quotes. */
const E = (definition, title, text) => ({ definition, realWorld: { title, text } });

export const ENRICH = {
  /* ---------------- JavaScript ---------------- */
  "js/execution-context": E(
    "An **execution context** is the environment in which JavaScript code runs: it holds the variables in scope, the value of `this` and a reference to the outer scope. The **call stack** is the LIFO list of contexts currently running.",
    "reading a stack trace",
    "A stack trace in your logs (`at saveOrder → at validate → at checkStock`) is literally the call stack at the moment of the error. Knowing that each function call pushes a context explains 'Maximum call stack size exceeded' in a runaway recursion and why deep recursion needs iteration."),
  "js/hoisting": E(
    "**Hoisting** is the creation phase of an execution context in which declarations are registered before any code runs: `var` and function declarations are available early, while `let`/`const` exist but cannot be read until initialised (the **temporal dead zone**).",
    "a bug that only appears in production",
    "A bundler reorders a file so a function expression assigned with `const handler = ...` is called before its line executes, producing 'Cannot access handler before initialization'. Understanding hoisting lets you spot that instantly and prefer function declarations or ordering for entry points."),
  "js/scope-lexical": E(
    "**Scope** decides where a variable is visible. JavaScript uses **lexical (static) scope**: the scope chain is fixed by where code is *written*, not where it is called. Scopes are global, function and block (`let`/`const`).",
    "the classic loop bug",
    "`for (var i...) setTimeout(() => log(i))` prints the same number everywhere because `var` is function-scoped; `let` gives each iteration its own binding. The same idea decides whether a config value is visible inside a nested callback in your Express handler."),
  "js/closures": E(
    "A **closure** is a function bundled with references to the variables of the scope where it was created, so it keeps access to them even after the outer function has returned.",
    "a rate limiter and private state",
    "`makeLimiter(5)` returns a function that remembers `count` without exposing it. The same mechanism powers React hooks, event handlers that remember their element, memoisation caches and module-private state. It also explains stale-closure bugs in `useEffect`."),
  "js/this-bind": E(
    "**`this`** is a value decided at **call time** by how a function is invoked (method call, plain call, `new`, `call/apply/bind`), except in arrow functions, which inherit `this` lexically.",
    "a lost context in a button handler",
    "`button.addEventListener('click', user.save)` loses `this` and `save` crashes with 'cannot read property id of undefined'. Fixes: `.bind(user)`, an arrow wrapper, or a class property arrow. The same issue appears when passing methods as callbacks to `setTimeout` or array helpers."),
  "js/prototypes": E(
    "**Prototypal inheritance**: every object has an internal link to another object (its prototype). When a property is not found on the object, the engine walks the **prototype chain**. `class` is syntax sugar over this mechanism.",
    "why methods are shared",
    "A thousand `User` instances do not each own a copy of `greet()`: it lives once on `User.prototype`. That is why `Array.prototype.map` exists once for all arrays, why monkey-patching built-ins is dangerous, and how libraries add methods via mixins."),
  "js/event-loop": E(
    "The **event loop** is the runtime mechanism that lets single-threaded JavaScript handle asynchronous work: when the call stack is empty it takes the next task from the queues, running **all microtasks** (promises) before the next **macrotask** (timers, I/O, UI events).",
    "a frozen UI",
    "A 300 ms synchronous JSON parse inside a click handler blocks the stack, so the loop cannot paint or process other clicks. Splitting the work with `setTimeout`, chunks, or a Web Worker keeps the page responsive. Also explains why a `.then` callback always runs before a `setTimeout(0)`."),
  "js/callbacks": E(
    "A **callback** is a function passed to another function to be called later (after I/O, a timer or an event). Nested callbacks form 'callback hell' and make error handling and control flow hard to reason about.",
    "reading a file, then a database, then sending an email",
    "Old Node APIs (`fs.readFile(path, cb)`) used error-first callbacks, and three dependent steps became a pyramid. Promises and async/await flatten it, but callbacks are still the base of event listeners, array methods and many libraries."),
  "js/promises": E(
    "A **Promise** is an object representing the eventual result (or failure) of an async operation, in one of three states: *pending*, *fulfilled* or *rejected*. `.then/.catch/.finally` chain handlers that run as microtasks.",
    "calling three APIs for a dashboard",
    "`Promise.all([user(), orders(), prices()])` runs them in parallel and takes the time of the slowest, not the sum. `Promise.allSettled` shows partial data when one fails, `Promise.race` implements timeouts, and an unhandled rejection can crash a Node process."),
  "js/async-await": E(
    "**`async/await`** is syntax over promises: an `async` function always returns a promise, and `await` pauses *that function* (not the thread) until a promise settles, letting asynchronous code read top to bottom with ordinary `try/catch`.",
    "a checkout flow that is accidentally slow",
    "`for (const id of ids) await fetchItem(id)` runs 50 requests sequentially (50 × 200 ms = 10 s). Collecting the promises and awaiting `Promise.all` makes it ~200 ms. Forgetting `await` inside `try` is the classic cause of 'my catch never runs'."),
  "js/hof-currying": E(
    "A **higher-order function** takes or returns functions (`map`, `filter`, `reduce`). **Currying** turns `f(a, b)` into `f(a)(b)`; **partial application** pre-fills some arguments; **composition** pipes functions together.",
    "building reusable validators and a data pipeline",
    "`const minLength = (n) => (s) => s.length >= n` creates `minLength(8)` once and reuses it across forms. `orders.filter(isPaid).map(toRow).reduce(sum, 0)` replaces a loop with named, testable steps. Redux selectors, middleware and Express middleware compose the same way."),
  "js/delegation": E(
    "**Event delegation** attaches one listener to a common ancestor instead of one per child, relying on **event bubbling** (events travel up from the target) and `event.target` to find which child was hit. **Capturing** is the downward phase before bubbling.",
    "a table with 10,000 rows",
    "One `click` listener on the `<tbody>` handles every row, including rows added later by pagination or infinite scroll, using `e.target.closest('tr[data-id]')`. It saves memory, avoids re-binding after DOM updates and is how React itself attaches events at the root."),
  "js/debounce-memo": E(
    "**Debouncing** delays a function until activity stops for N ms; **throttling** runs it at most once per interval; **memoization** caches the result of a pure function by its arguments.",
    "search-as-you-type",
    "Typing 'javascript' fires 10 keystrokes: debouncing at 300 ms sends one API request instead of ten. Throttling a scroll handler keeps animations smooth; memoising an expensive price calculation avoids recomputing identical inputs on every render."),
  "js/copy": E(
    "A **shallow copy** duplicates only the top level (nested objects are still shared references); a **deep copy** duplicates everything (`structuredClone`). JavaScript assigns objects **by reference**.",
    "a mutation bug in app state",
    "`const next = { ...state }; next.cart.items.push(x)` also changes the old state because `cart` is shared, so React does not re-render and undo/redo breaks. Immutable updates (`{...state, cart: {...state.cart, items: [...items, x]}}`) or `structuredClone` avoid it."),
  "js/memory-gc": E(
    "**Garbage collection** automatically frees memory that is no longer **reachable** from the roots (globals, stack). A **memory leak** is memory that is still reachable but no longer needed.",
    "a leaking single-page app",
    "A component adds a `window.addEventListener('resize', ...)` and never removes it; every navigation leaks one closure and the tab grows to 2 GB. Typical culprits: forgotten timers, listeners, detached DOM nodes, unbounded caches and closures holding big objects. Find them with the DevTools heap snapshot comparison."),
  "js/modules": E(
    "**Modules** split code into files with explicit exports and imports. **ES Modules** (`import/export`) are static, asynchronous and the standard; **CommonJS** (`require/module.exports`) is Node's older, synchronous system.",
    "tree-shaking a utility library",
    "Because ESM imports are static, bundlers drop unused exports: importing `{ debounce }` from a library with 200 helpers ships only `debounce`. Mixing CommonJS and ESM (`require` of an ESM-only package) is a frequent Node upgrade headache."),
  "js/collections": E(
    "**Map** and **Set** are keyed/unique collections with any key type and O(1) average lookup; **WeakMap** and **WeakSet** hold keys *weakly* so entries disappear when the key object is garbage collected.",
    "caching per DOM node and de-duplicating ids",
    "A `WeakMap<Element, Metadata>` attaches data to elements without leaking when they are removed. A `Set` removes duplicate ids in one line, and a `Map` keeps insertion order for an LRU cache, unlike plain objects with their string-only keys."),
  "js/iterators-generators": E(
    "An **iterator** is an object with `next()` returning `{ value, done }`; an **iterable** has `[Symbol.iterator]`. A **generator** (`function*`) is a function that can pause with `yield` and resume, producing values lazily.",
    "paginating an API lazily",
    "`async function* pages(url)` yields one page at a time; `for await (const page of pages(...))` processes millions of records without loading them all. Generators also power custom iteration (`range`), infinite sequences and the original design of redux-saga."),
  "js/errors-strict": E(
    "**Error handling** uses `try/catch/finally`, `throw` of `Error` objects and promise rejection handling. **Strict mode** (`'use strict'`, automatic in modules and classes) turns silent mistakes into errors.",
    "a payment call that fails half-way",
    "Wrap the call in `try/catch`, throw a typed `PaymentError` with the cause, always release resources in `finally`, and log with context. In strict mode, assigning to an undeclared variable throws instead of silently creating a global."),

  /* ---------------- React ---------------- */
  "react/components-props-state": E(
    "A **component** is a function that takes **props** (read-only inputs) and returns UI. **State** is data a component owns that changes over time; changing it triggers a re-render. Data flows **down** via props, events flow **up** via callbacks.",
    "a product card in a catalogue",
    "`<ProductCard product={p} onAdd={add} />` is pure presentation driven by props; the parent owns the cart state. Keeping state as low as possible and lifting it only when siblings need it is the core design skill in React."),
  "react/usestate-batching": E(
    "**`useState`** returns the current value and a setter. React **batches** multiple state updates in the same event into one re-render, and updates are applied to the *next* render, so a `setCount(count + 1)` called twice adds only one unless you use the functional form.",
    "a 'like' button that sometimes misses clicks",
    "`setLikes(likes + 1)` three times in a handler yields +1; `setLikes((n) => n + 1)` yields +3. The functional form is also essential inside async callbacks and intervals to avoid stale values."),
  "react/useeffect": E(
    "**`useEffect`** runs side effects (subscriptions, network, timers, DOM) *after* render, re-running when its **dependencies** change; the returned **cleanup** function runs before the next effect and on unmount.",
    "a live search box",
    "An effect on `[query]` fetches results; the cleanup aborts the previous request (`AbortController`) so a slow response for 'rea' never overwrites the answer for 'react'. A missing dependency causes stale data; an unstable dependency causes an infinite loop."),
  "react/rerender-vdom": E(
    "A component **re-renders** when its state changes, its parent re-renders, or a context it uses changes. React compares the new **virtual DOM** (plain objects describing UI) with the previous one (**reconciliation**) and commits only the differences to the real DOM.",
    "a typing lag in a big form",
    "Every keystroke re-renders the whole 200-field form because state lives at the top. Moving state into the field component, or memoising children, cuts the work. Use the React Profiler to see who rendered and why before optimising."),
  "react/keys-conditional": E(
    "A **key** gives list items a stable identity so React can match, reorder and preserve state correctly. **Conditional rendering** uses `&&`, ternaries or early returns to show different UI by state.",
    "a reorderable to-do list",
    "Using the array index as `key` makes the typed text in an input stay in position when the list is reordered, because React reuses by position. Using the item id makes the input follow its task. Changing a key deliberately is also the way to reset a component's state."),
  "react/fiber": E(
    "**React Fiber** is the reconciliation engine that represents work as a linked tree of units, enabling **interruptible, prioritised rendering** (concurrent features: `useTransition`, `useDeferredValue`, Suspense) instead of one blocking pass.",
    "keeping typing smooth during a heavy filter",
    "Typing in a search box is an urgent update; filtering 20,000 rows is marked as a transition so React can pause it and handle the next keystroke first. The input never freezes even though the list update is expensive."),
  "react/refs-forms": E(
    "**`useRef`** holds a mutable value that persists across renders without causing re-renders (and references DOM nodes). **Controlled** inputs keep their value in React state; **uncontrolled** inputs keep it in the DOM and are read via a ref or `FormData`.",
    "a signup form with focus handling",
    "Validate email and password live with controlled inputs, focus the first invalid field via `ref.current.focus()`, and use an uncontrolled file input for uploads. Libraries such as React Hook Form use uncontrolled inputs to avoid re-rendering on each keystroke."),
  "react/memoization": E(
    "**`React.memo`** skips re-rendering a component when its props are shallow-equal; **`useMemo`** caches a computed value; **`useCallback`** caches a function identity. All depend on stable references and are *optimisations*, not correctness tools.",
    "a dashboard with a heavy chart",
    "A parent re-renders every second for a clock, repainting an expensive chart. Wrapping the chart in `memo` and passing stable props/callbacks stops needless work, verified in the Profiler. Memoising everything adds cost and complexity for no gain."),
  "react/reducer-context": E(
    "**`useReducer`** manages complex state transitions through a pure `(state, action) => newState` function. **Context** passes data deep in the tree without prop drilling, but every consumer re-renders when the value changes.",
    "a theme and a shopping cart",
    "Theme and current user are ideal for Context (rare changes). The cart, with actions like add, remove and apply coupon, is a reducer whose logic is testable without rendering. Split contexts (state vs dispatch) to limit re-renders."),
  "react/custom-hooks": E(
    "A **custom hook** is a function starting with `use` that calls other hooks to package reusable stateful logic. Each component calling it gets its **own isolated state**.",
    "reusing logic across screens",
    "`useDebounce`, `useLocalStorage`, `useOnlineStatus` and `useFetch` are written once and used in dozens of components. Tests target the hook directly, and the UI components stay declarative."),
  "react/state-management": E(
    "**State management** is deciding where state lives: *local* (component), *lifted* (common parent), *global client state* (Redux Toolkit, Zustand, Context) and *server state* (TanStack Query). Use the simplest tool that fits.",
    "an e-commerce app",
    "Form inputs: local. Filters shared by two panels: lifted. Cart and auth: Zustand or Redux Toolkit. Product lists and orders: TanStack Query with caching. Putting server data into Redux by hand is the common over-engineering mistake."),
  "react/tanstack-query": E(
    "**TanStack Query** manages **server state**: it fetches, **caches**, deduplicates, retries, refetches in the background and invalidates data, exposing `isLoading`, `error` and `data` through `useQuery` / `useMutation`.",
    "a product list that feels instant",
    "Navigating back to the list shows cached data immediately and refreshes it silently (stale-while-revalidate). After adding a product, `queryClient.invalidateQueries(['products'])` refetches only what changed; optimistic updates make the UI respond before the server does."),
  "react/composition-hoc": E(
    "**Composition** builds UIs by combining components via `children` and props instead of inheritance. A **higher-order component** is a function that takes a component and returns an enhanced one (`withAuth(Page)`). Hooks have replaced most HOCs.",
    "a reusable Modal and an auth wrapper",
    "`<Modal><OrderForm/></Modal>` works for any content because Modal only provides the shell. `withAuth` or, more modern, a `<RequireAuth>` wrapper redirects unauthenticated users around any page."),
  "react/error-boundaries": E(
    "An **error boundary** is a class component using `getDerivedStateFromError`/`componentDidCatch` that catches errors thrown during rendering of its children and shows a fallback UI instead of crashing the whole app.",
    "a broken chart widget",
    "A malformed API response makes the revenue chart throw. Wrapped in an error boundary, only that card shows 'Something went wrong – retry' and reports to Sentry, while the rest of the dashboard keeps working. Event-handler and async errors need their own try/catch."),
  "react/lazy-suspense": E(
    "**Code splitting** with `React.lazy(() => import(...))` loads a component's code only when it is first rendered; **`<Suspense fallback>`** shows a placeholder while it (or data) loads.",
    "a heavy admin section",
    "The 400 KB admin bundle (rich-text editor, charts) loads only when an admin opens `/admin`, cutting the public site's first load. Route-level splitting is the biggest, simplest win."),
  "react/react-testing": E(
    "**React Testing Library** tests components the way users use them (find by role/label/text, click, type) rather than inspecting internals, usually with Jest or Vitest and mocked network calls (MSW).",
    "protecting a login form",
    "A test types an invalid email, clicks 'Sign in' and asserts the accessible error message, then types valid data and asserts the success callback. Refactors that keep behaviour never break these tests, unlike snapshot or implementation-detail tests."),

  /* ---------------- Node.js ---------------- */
  "node/architecture": E(
    "**Node.js** is a runtime that combines the **V8** JavaScript engine with **libuv** (an event loop and a thread pool for I/O) and C++ bindings, so JavaScript can do non-blocking file, network and timer operations on a single main thread.",
    "an API handling 10,000 connections",
    "Mostly waiting on databases and networks, a single-threaded Node process serves thousands of concurrent requests because waiting costs no thread. CPU-heavy work (image resizing, big JSON, crypto) blocks everyone and belongs in workers or other services."),
  "node/event-loop-phases": E(
    "The Node event loop cycles through **phases**: timers → pending callbacks → poll (I/O) → check (`setImmediate`) → close callbacks; `process.nextTick` and promise microtasks run between phases.",
    "ordering surprises in logs",
    "`setTimeout(0)` vs `setImmediate` inside an I/O callback always runs `setImmediate` first; `nextTick` starves I/O if you recurse on it. Knowing the order helps you debug latency spikes and flaky tests."),
  "node/async-node": E(
    "Node's async model evolved from **error-first callbacks** to **promises** to **async/await**, with `util.promisify`, `fs/promises` and `events.once` bridging old and new APIs.",
    "a file-processing job",
    "Read a CSV, call a pricing API per row with limited concurrency, write results to the DB. Using `Promise.all` on 100,000 rows would open 100,000 sockets; a concurrency limiter (`p-limit`) or streams keeps memory and connections bounded."),
  "node/threads": E(
    "To use multiple CPU cores Node offers **worker threads** (shared-memory threads in one process), the **cluster** module (several processes sharing a port) and **child processes** (spawn/exec other programs).",
    "resizing uploaded photos",
    "Keep the API thread free: push resize jobs to a worker-thread pool (e.g. `piscina`) or a queue consumed by separate processes. Cluster or PM2 runs one process per core; in containers you usually run one process per container and scale containers instead."),
  "node/streams": E(
    "**Streams** process data in chunks instead of loading it all in memory. There are **Readable**, **Writable**, **Duplex** and **Transform** streams, connected with `pipeline()`, and **backpressure** slows the producer when the consumer is slow.",
    "exporting a 2 GB CSV",
    "`db.stream(query).pipe(toCsv).pipe(gzip).pipe(res)` starts the download immediately and uses a few MB of RAM regardless of size, whereas building the whole string in memory crashes the process."),
  "node/events-modules": E(
    "**EventEmitter** implements the publish/subscribe pattern in-process (`on`, `emit`, `once`). Node supports **CommonJS** (`require`) and **ES modules** (`import`, `\"type\": \"module\"`).",
    "decoupling features inside one service",
    "When an order is placed the order module emits `order:placed`; the email, analytics and stock modules subscribe independently. An unhandled `'error'` event crashes the process, and forgotten listeners cause the 'MaxListenersExceeded' memory-leak warning."),
  "node/express": E(
    "**Express** is a minimal web framework built on a **middleware pipeline**: each function receives `(req, res, next)` and either responds or calls `next()`; routers group routes and an error-handling middleware `(err, req, res, next)` catches failures.",
    "a layered API",
    "`helmet → cors → json parser → request logger → auth → router → controller → service → repository`, with a final error handler returning consistent JSON. Order matters: auth before the routes it protects, error handler last."),
  "node/rest-api": E(
    "**REST** models an API as resources with URLs, uses **HTTP methods** semantically (GET safe, PUT/DELETE idempotent, POST creates) and meaningful **status codes**, with pagination, filtering and consistent errors.",
    "an orders endpoint",
    "`POST /orders` returns 201 + `Location`, `GET /orders?status=paid&page=2` is paginated, repeating a PUT is safe, a client mistake returns 4xx with a machine-readable code, and an `Idempotency-Key` header prevents double charging on retries."),
  "node/auth": E(
    "**Authentication** proves identity (password + hashing, OAuth, JWT, sessions); **authorisation** decides permissions (roles, ownership). Passwords are stored with slow salted hashes (Argon2/bcrypt); sessions or short-lived JWTs track login state.",
    "login with access and refresh tokens",
    "Verify the Argon2 hash, issue a 15-minute access JWT and a rotating refresh token in an httpOnly cookie, check roles in middleware and ownership in the service ('can this user edit *this* order?')."),
  "node/errors-shutdown": E(
    "**Error handling** distinguishes operational errors (bad input, timeouts) from programmer bugs, uses a central handler and never swallows exceptions. **Graceful shutdown** stops accepting connections, finishes in-flight work and closes resources on SIGTERM.",
    "a zero-downtime deploy",
    "Kubernetes sends SIGTERM; the server calls `server.close()`, waits for active requests, drains the queue consumer, closes the DB pool and exits 0, so no customer sees a failed request. `uncaughtException` handlers should log and exit, not continue in an unknown state."),
  "node/security-node": E(
    "Node API security covers **validation** of all input, **rate limiting**, **CORS**, security headers (`helmet`), SQL/NoSQL **injection** prevention, **secrets** management, dependency scanning and safe file handling.",
    "hardening a public API",
    "Zod-validate every body, cap payload size, rate-limit `/login`, whitelist CORS origins, use parameterised queries, rotate secrets via a manager and run `npm audit` in CI. One missing check (a regex DoS, a path traversal on download) is enough for a breach."),
  "node/data-layer": E(
    "The **data layer** covers database access (drivers, ORMs, query builders), **connection pooling** (reuse a limited set of connections), **transactions**, **caching** (Redis) and avoiding N+1 queries.",
    "a busy product page",
    "A pool of 10 connections serves hundreds of requests; Redis caches the hot product JSON for 60 s with cache-aside; one query with a join (or `IN` batching) replaces 40 separate lookups; a transaction wraps order + stock updates."),
  "node/queues": E(
    "**Message queues** (BullMQ, RabbitMQ, Kafka, SQS) and **background jobs** move slow or unreliable work out of the request, with retries, backoff, concurrency limits and dead-letter queues.",
    "sending emails and generating invoices",
    "The API enqueues `send-invoice` and responds in 40 ms; a worker retries failures with exponential backoff and parks permanently failing jobs for inspection. Jobs must be idempotent because retries can run twice."),
  "node/realtime": E(
    "**WebSockets** keep a persistent two-way connection; **Socket.IO** adds rooms, acknowledgements, reconnection and fallbacks. Scaling needs a shared adapter (Redis) so events reach clients connected to other instances.",
    "live order tracking and chat",
    "Customers join the room `order:43` and receive `driver.moved` events pushed by the server instead of polling every 2 s; presence and typing indicators ride the same connection."),
  "node/observability": E(
    "**Observability** = **logs** (what happened), **metrics** (how much/how fast) and **traces** (where time went across services), plus alerts. Includes finding **memory leaks** and profiling performance.",
    "a latency spike at 3 a.m.",
    "Structured JSON logs with request ids, a Prometheus p95 latency alert, a trace showing 800 ms in one slow SQL query, and a heap snapshot comparison revealing a cache without eviction."),
  "node/node-testing": E(
    "**Testing** Node services combines **unit tests** (pure logic with mocks), **integration tests** (real DB via containers) and **API tests** with Supertest, using Jest or Vitest and a CI pipeline.",
    "protecting a refactor",
    "Unit-test the price calculator, integration-test the repository against a throwaway Postgres container, and API-test `POST /orders` for 401, 400 and 201. The suite lets you upgrade dependencies with confidence."),
  "node/scaling-lb": E(
    "**Scaling** Node means running **several stateless instances** behind a **load balancer** (round robin, least connections), with shared state in Redis/DB, health checks and autoscaling on CPU or queue depth.",
    "surviving a launch day",
    "nginx or an ALB spreads traffic over 4 instances, removes unhealthy ones via health checks, sessions and rate-limit counters live in Redis, and autoscaling adds instances when CPU passes 70%."),

  /* ---------------- MongoDB ---------------- */
  "mongo/nosql-docs": E(
    "**MongoDB** is a **document database**: data is stored as flexible JSON-like documents (BSON) grouped into **collections** inside a database, rather than rows in fixed tables.",
    "a product catalogue",
    "A shirt and a laptop have different attributes; each product document carries its own fields (size/colour vs RAM/CPU) in one collection, with no empty columns or schema migration for each new category."),
  "mongo/schema-design": E(
    "**Schema design** in MongoDB means modelling for your queries: **embed** data read together (one document), **reference** data that is large, shared or unbounded (separate documents joined with `$lookup`/populate).",
    "blog posts and comments",
    "Post + author summary + latest 5 comments are embedded for a single-read page; the full comment history lives in a separate collection referenced by `postId`, avoiding unbounded array growth and the 16 MB limit."),
  "mongo/crud-queries": E(
    "**CRUD** operations (`insertOne/Many`, `find`, `updateOne/Many`, `deleteOne/Many`) use **query operators** (`$gt`, `$in`, `$and`, `$regex`), **update operators** (`$set`, `$inc`, `$push`) and **projection** to return only needed fields.",
    "a user management screen",
    "`find({ status: 'active', age: { $gte: 18 } }, { name: 1, email: 1 }).sort({ createdAt: -1 }).limit(20)` returns one page with just the needed columns; `$inc` updates a counter atomically."),
  "mongo/validation": E(
    "**Schema validation** (`$jsonSchema`) lets MongoDB enforce required fields, types and ranges on inserts/updates, with `validationLevel` and `validationAction` controlling strictness.",
    "keeping flexible data safe",
    "Even with a flexible schema, the `users` collection requires a valid `email` string and an integer `age` between 0 and 130, so a buggy service cannot insert `age: 'thirty'` and break reports."),
  "mongo/indexing": E(
    "An **index** is a sorted structure (B-tree) on one or more fields that lets MongoDB find documents without scanning the whole collection; **compound indexes** follow the ESR rule (Equality, Sort, Range).",
    "a slow orders query",
    "`find({ userId, status }).sort({ createdAt: -1 })` scanning 10 M documents takes seconds; a compound index on `{ userId: 1, status: 1, createdAt: -1 }` makes it a few milliseconds, verified in `explain('executionStats')`."),
  "mongo/special-indexes": E(
    "Special indexes include **multikey** (arrays), **text** (full-text search), **geospatial** (`2dsphere` for 'near me'), **TTL** (auto-expire documents), **unique**, **partial** and **sparse** indexes.",
    "a food-delivery app",
    "A `2dsphere` index finds restaurants within 3 km; a text index searches menu items; a TTL index deletes expired OTP codes after 5 minutes; a multikey index on `tags` finds all 'vegan' dishes."),
  "mongo/performance": E(
    "**Performance tuning** uses `explain()`, the profiler/slow query log, covered queries, projection, pagination, connection pooling and working-set-in-RAM awareness.",
    "diagnosing a slow endpoint",
    "`explain` shows `COLLSCAN` with 2 M docs examined for 20 returned; adding an index and a projection drops it to 20 examined and cuts payload 10×. Pool size is tuned so the app does not exhaust connections."),
  "mongo/aggregation": E(
    "The **aggregation pipeline** processes documents through ordered stages (`$match`, `$group`, `$project`, `$sort`, `$limit`...) to filter, reshape and summarise data inside the database.",
    "a sales report",
    "`$match` paid orders of 2025 → `$group` by month with `$sum` revenue and `$avg` order value → `$sort`. Putting `$match` first lets it use an index and shrinks the data for every later stage."),
  "mongo/lookup-unwind-facet": E(
    "`$lookup` joins another collection, `$unwind` turns array elements into separate documents, and `$facet` runs several sub-pipelines in parallel on the same input (e.g. results + counts + filters).",
    "a search results page",
    "One query returns the page of products, the total count and the brand/price facets for the sidebar via `$facet`, after `$lookup` has attached category names."),
  "mongo/transactions": E(
    "MongoDB supports **multi-document ACID transactions** (on replica sets and sharded clusters) via sessions: all writes commit or none do. Single-document operations are already atomic.",
    "transferring money between wallets",
    "Debit one wallet, credit another and insert a ledger entry inside `session.withTransaction()`; a failure rolls everything back. Good schema design (embedding) often avoids the need for transactions."),
  "mongo/replication": E(
    "A **replica set** is a group of MongoDB nodes with one **primary** (accepts writes) and **secondaries** that copy its oplog; if the primary fails, the others **elect** a new one automatically.",
    "surviving a server crash",
    "A 3-node replica set across availability zones keeps serving when one node dies: an election takes seconds, the driver reconnects automatically, and secondaries can serve reports (with `secondaryPreferred`)."),
  "mongo/concerns": E(
    "**Write concern** (`w`, `j`) says how many nodes must acknowledge a write; **read concern** (`local`, `majority`, `snapshot`) says how safe the data read must be; **read preference** chooses which node to read from.",
    "choosing safety vs speed",
    "Payments use `w: 'majority'` with `majority` read concern so an acknowledged write can never roll back; page-view counters use `w: 1` for speed; analytics reads go to secondaries."),
  "mongo/sharding": E(
    "**Sharding** splits a collection across multiple servers by a **shard key** (range or hashed) to scale storage and throughput horizontally, with `mongos` routers directing queries.",
    "a fast-growing events collection",
    "A hashed `userId` key spreads writes evenly; a monotonically increasing key like a timestamp would send every insert to one 'hot' shard. A query including the shard key targets one shard; without it, it scatter-gathers."),
  "mongo/change-streams": E(
    "**Change streams** let applications subscribe to real-time changes (insert/update/delete) of a collection or database, built on the oplog, with resume tokens to continue after a disconnect.",
    "keeping search and cache in sync",
    "When an order document changes, a change-stream consumer updates Elasticsearch, invalidates a Redis cache key and pushes a WebSocket notification, with no polling and no dual writes in the API."),
  "mongo/mongoose-odm": E(
    "**Mongoose** is an ODM for Node: **schemas** define fields, types, defaults and validators; **models** provide query and CRUD methods; it adds casting, virtuals, population and hooks on top of the driver.",
    "a typed user model",
    "A `User` schema lowercases and trims `email`, enforces `unique`, defaults `role: 'user'`, and `timestamps: true` adds `createdAt/updatedAt`, giving validated documents without hand-written checks."),
  "mongo/mongoose-middleware": E(
    "**Mongoose middleware (hooks)** run functions before/after operations such as `save`, `find` and `deleteOne`; **populate** replaces referenced ids with documents (an application-level join).",
    "hashing passwords and cascading deletes",
    "A `pre('save')` hook hashes the password only when it changed; a `post('findOneAndDelete')` hook removes the user's sessions; `Order.find().populate('customer', 'name email')` loads customers in one extra query."),
};
