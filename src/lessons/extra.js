/* Lessons added to the Frontend and Core CS sections: topics the original lessons did not cover. */
const L = (o) => ({ level: 'Mid to senior', minutes: 12, terms: [], mistakes: [], related: [], ...o });

export const FRONTEND_EXTRA = [
  L({
    "id": "css-layout",
    "cat": "fsd",
    "icon": "📐",
    "title": "CSS layout: box model, flexbox and grid",
    "tagline": "Know the cascade, centre things confidently, and pick flex or grid on purpose.",
    "intro": "\"Centre a div\", \"explain specificity\" and \"flex vs grid\" are classic live exercises, and layout bugs are where many frontends lose time.",
    "points": [
      {
        "t": "Box model and positioning",
        "d": "**Box model**: content + padding + border + margin. `box-sizing: border-box` makes `width` include padding and border (set it globally). Vertical margins between siblings can **collapse**. `position`: static (default), relative (offset, keeps space), absolute (relative to nearest positioned ancestor), fixed (viewport), sticky (relative until a threshold)."
      },
      {
        "t": "Cascade and specificity",
        "d": "**Cascade & specificity**: origin and importance, then specificity (inline > id > class/attribute/pseudo-class > element), then source order. Avoid `!important` and deep selectors; use a naming scheme (BEM) or CSS modules/utility classes. Custom properties (`--x`) give theming."
      },
      {
        "t": "Flexbox, grid and responsive design",
        "d": "**Flexbox** is one-dimensional (a row or a column): great for components, navbars and centring. **Grid** is two-dimensional: great for page layouts and card galleries (`repeat(auto-fit, minmax(240px, 1fr))`). Use **media/container queries** and relative units (`rem`, `%`, `clamp()`) for responsive design, mobile-first."
      }
    ],
    "example": {
      "title": "Centering + responsive grid",
      "code": {
        "lang": "css",
        "src": "*, *::before, *::after { box-sizing: border-box; }\n\n.center { display: grid; place-items: center; min-height: 100dvh; }   /* centre anything */\n\n.cards {\n  display: grid;\n  gap: 1rem;\n  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));        /* responsive, no media query */\n}\n.title { font-size: clamp(1.25rem, 2vw + 1rem, 2.25rem); }            /* fluid type */\n\n@media (min-width: 768px) { .sidebar { display: block; } }             /* mobile-first enhancement */"
      }
    },
    "widget": "flexbox",
    "widgetTitle": "Flexbox playground (real CSS)",
    "terms": [
      [
        "Specificity",
        "Weight of a selector; higher wins regardless of order."
      ],
      [
        "Stacking context",
        "A scope for `z-index`; created by position+z-index, opacity, transform, etc."
      ],
      [
        "Mobile-first",
        "Base styles for small screens, then `min-width` queries to enhance."
      ]
    ],
    "mistakes": [
      "`z-index` fights caused by stacking contexts.",
      "Using fixed pixel widths for responsive layouts.",
      "Percent heights without a defined parent height."
    ],
    "followups": [
      {
        "q": "How do you centre a div horizontally and vertically?",
        "hint": "Easiest: on the parent `display: grid; place-items: center;` (or flex with `justify-content` and `align-items` set to center). For absolutely positioned: `inset: 0; margin: auto` with a fixed size."
      },
      {
        "q": "Explain CSS specificity.",
        "hint": "A selector scores by type: inline styles, then ids, then classes/attributes/pseudo-classes, then elements. Higher specificity wins; equal specificity goes to the later rule. `!important` overrides it, so avoid it."
      },
      {
        "q": "Flexbox or Grid?",
        "hint": "Flexbox when laying items out along a single axis and letting content size drive it (nav, toolbar, a card’s internals). Grid when you need rows and columns together or want the layout to define sizes (page shell, galleries)."
      }
    ],
    "quiz": {
      "q": "You need a responsive card gallery that wraps with a minimum card width of 240 px. Best tool?",
      "options": [
        "float: left",
        "CSS Grid with repeat(auto-fit, minmax(240px, 1fr))",
        "table layout",
        "Absolute positioning"
      ],
      "answer": 1,
      "why": "Auto-fit with minmax makes the number of columns adapt without media queries."
    },
    "related": [
      [
        "frontend",
        "rendering-pipeline",
        "The browser rendering pipeline"
      ],
      [
        "frontend",
        "accessibility",
        "Accessibility essentials"
      ]
    ]
  }),
  L({
    "id": "react-hooks",
    "cat": "fsd",
    "icon": "🪝",
    "title": "React hooks and effects",
    "tagline": "useEffect is for syncing with the outside world, not for deriving data.",
    "intro": "Stale closures, missing dependencies and infinite loops are the favourite hook bugs. Interviewers ask you to fix one live.",
    "points": [
      {
        "t": "The hooks toolkit",
        "d": "`useState` holds state; `useRef` holds a mutable value that does **not** trigger renders (DOM nodes, timers, previous values); `useMemo`/`useCallback` cache a value or function between renders; `useReducer` centralises complex transitions; `useContext` reads shared values."
      },
      {
        "t": "Effects: synchronise, clean up, list every dependency",
        "d": "`useEffect` runs **after** commit to synchronise with something external (subscriptions, timers, network, document title). It re-runs when a dependency changes, and its **cleanup** runs before the next effect and on unmount. Every reactive value you read inside must be listed — otherwise you get a stale closure."
      },
      {
        "t": "You often do not need an effect",
        "d": "You often do not need an effect: derive values during render, handle user actions in event handlers, and use a data library (React Query, SWR) rather than hand-rolling fetch effects. Rules of Hooks: call them at the top level, in the same order, only in components or custom hooks."
      }
    ],
    "example": {
      "title": "Fetch effect without races",
      "code": {
        "lang": "jsx",
        "src": "function useUser(id) {\n  const [state, setState] = useState({ loading: true, user: null, error: null });\n  useEffect(() => {\n    const ctrl = new AbortController();\n    setState({ loading: true, user: null, error: null });\n    fetch(`/api/users/${id}`, { signal: ctrl.signal })\n      .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })\n      .then((user) => setState({ loading: false, user, error: null }))\n      .catch((error) => { if (error.name !== 'AbortError') setState({ loading: false, user: null, error }); });\n    return () => ctrl.abort();      // id changed or unmounted: ignore the old response\n  }, [id]);\n  return state;\n}"
      }
    },
    "terms": [
      [
        "Stale closure",
        "An effect or callback capturing an old render’s value because it was missing from deps."
      ],
      [
        "Cleanup",
        "Function returned from an effect to undo it (unsubscribe, clear timer, abort)."
      ],
      [
        "Custom hook",
        "A function named `useX` that composes hooks to share logic."
      ]
    ],
    "mistakes": [
      "Fetching in an effect without handling race conditions or aborts.",
      "Putting objects/functions created each render in deps (infinite loop).",
      "Setting state derived from props in an effect."
    ],
    "followups": [
      {
        "q": "Explain the dependency array.",
        "hint": "It lists values from the component scope that the effect reads. React re-runs the effect when any changed (by `Object.is`). `[]` means once after mount; omitting it means after every render. Missing deps cause stale values."
      },
      {
        "q": "A counter in `setInterval` inside an effect with `[]` always shows 0. Why?",
        "hint": "The callback closed over the first render’s `count`. Fix with the functional update `setCount(c => c + 1)` or include `count` in deps and re-create the interval."
      },
      {
        "q": "`useMemo` vs `useCallback` vs `useRef`?",
        "hint": "`useMemo` caches a computed value, `useCallback` caches a function identity (same as `useMemo(() => fn)`), `useRef` stores a mutable box that persists without causing re-renders. Memo hooks are optimisations, not guarantees."
      }
    ],
    "quiz": {
      "q": "Which belongs in `useEffect`?",
      "options": [
        "Computing a filtered list from props",
        "Subscribing to a WebSocket and unsubscribing on cleanup",
        "Formatting a date for display",
        "Calculating a total from state"
      ],
      "answer": 1,
      "why": "Subscriptions synchronise with an external system and need cleanup; the others should be computed during render."
    },
    "related": [
      [
        "frontend",
        "react-rendering",
        "React rendering, state and re-renders"
      ],
      [
        "frontend",
        "frontend-state-data",
        "State management and data fetching"
      ]
    ]
  }),
  L({
    "id": "typescript-testing",
    "cat": "fsd",
    "icon": "🧪",
    "title": "TypeScript and frontend testing",
    "tagline": "Types catch shape bugs; tests catch behaviour bugs. Use both.",
    "intro": "Most teams use TypeScript and Jest/Vitest + Testing Library. Expect to read types fluently and explain what you would test and why.",
    "points": [
      {
        "t": "TypeScript essentials",
        "d": "**TypeScript** adds static types that disappear at runtime. Know: `interface` vs `type`, unions and narrowing, generics, `unknown` vs `any` (prefer `unknown`), `readonly`, utility types (`Partial`, `Pick`, `Omit`, `Record`), and discriminated unions for state machines. Types do not validate runtime data — validate API responses with a schema library (zod)."
      },
      {
        "t": "The testing trophy",
        "d": "**Testing Trophy**: mostly integration tests that render components and interact like a user (React Testing Library: query by role/label, `userEvent`), some unit tests for pure logic, a few end-to-end tests (Playwright/Cypress) for critical flows, and static checks (TypeScript, ESLint) at the base. Test **behaviour**, not implementation details (do not assert on state or CSS class names)."
      },
      {
        "t": "Keeping tests reliable",
        "d": "Mock the network boundary (MSW) rather than your own modules, keep tests deterministic (fake timers, no real clocks or random), and treat flaky tests as bugs."
      }
    ],
    "example": {
      "title": "Discriminated union + RTL test",
      "code": {
        "lang": "tsx",
        "src": "type Remote<T> =\n  | { status: 'loading' }\n  | { status: 'error'; message: string }\n  | { status: 'ok'; data: T };\n\nfunction render(r: Remote<User[]>) {\n  switch (r.status) {                       // TS narrows r in each case\n    case 'loading': return <Spinner />;\n    case 'error':   return <p role=\"alert\">{r.message}</p>;\n    case 'ok':      return <UserList users={r.data} />;\n  }\n}\n\ntest('shows an error when the API fails', async () => {\n  server.use(http.get('/api/users', () => new HttpResponse(null, { status: 500 })));\n  render(<Users />);\n  expect(await screen.findByRole('alert')).toHaveTextContent(/something went wrong/i);\n});"
      }
    },
    "terms": [
      [
        "Discriminated union",
        "A union with a literal `kind`/`status` field that lets TS narrow the type."
      ],
      [
        "Generic",
        "A type parameter that makes a function or type reusable and still type-safe."
      ],
      [
        "MSW",
        "Mock Service Worker: intercepts network calls at the boundary."
      ]
    ],
    "mistakes": [
      "Casting with `as` to silence the compiler.",
      "Snapshot tests of large trees nobody reviews.",
      "Testing implementation details so refactors break tests."
    ],
    "followups": [
      {
        "q": "`interface` vs `type`?",
        "hint": "Both describe shapes. Interfaces can be extended/merged and suit object contracts and classes; `type` handles unions, intersections, mapped and conditional types. On plain objects they are largely interchangeable — be consistent."
      },
      {
        "q": "Why `unknown` instead of `any`?",
        "hint": "`any` turns off checking. `unknown` forces you to narrow (typeof, instanceof, schema parse) before use, so unsafe operations are caught at compile time."
      },
      {
        "q": "What do you test in a React component?",
        "hint": "Observable behaviour: what renders for given props/state, what happens on user events, loading/error/empty states and accessibility — using roles and labels, with the network mocked. Not internal state or implementation structure."
      }
    ],
    "quiz": {
      "q": "Your API response is typed `User[]` but the server sometimes returns `null`. What catches this?",
      "options": [
        "TypeScript at compile time",
        "Runtime validation (e.g. zod) at the boundary",
        "ESLint",
        "Nothing can"
      ],
      "answer": 1,
      "why": "Types are erased at runtime; validate untrusted data where it enters your app."
    },
    "related": [
      [
        "frontend",
        "accessibility",
        "Accessibility essentials"
      ]
    ]
  }),
];

export const CS_EXTRA = [
  L({
    "id": "rest-graphql-grpc",
    "cat": "api",
    "icon": "🕸️",
    "title": "REST vs GraphQL vs gRPC",
    "tagline": "Same job, different trade-offs. Pick by who calls and what they need.",
    "intro": "Interviewers want a reasoned choice, not a favourite. Know what each solves and what it costs.",
    "points": [
      {
        "t": "REST and GraphQL",
        "d": "**REST**: simple, cacheable by URL/CDN, universal tooling. Downsides: over-fetching/under-fetching and many round trips for UI screens. **GraphQL**: one endpoint, the client asks for exactly the fields it needs in a typed query — great for varied clients (web/mobile) and BFF layers. Costs: harder HTTP caching, N+1 resolver problems (fix with DataLoader batching), query-cost/depth limits needed, more server complexity."
      },
      {
        "t": "gRPC and real-time options",
        "d": "**gRPC**: Protocol Buffers over HTTP/2, strongly typed contracts, streaming, small and fast — ideal for **internal service-to-service** calls. Browsers need a proxy (gRPC-Web). Use **WebSockets/SSE** for server push and real-time."
      },
      {
        "t": "A common architecture",
        "d": "Common answer: REST (or GraphQL) at the edge for clients, gRPC between internal services, events (Kafka) for async workflows."
      }
    ],
    "example": {
      "title": "One query, exactly the fields needed",
      "code": {
        "lang": "graphql",
        "src": "query ProfileScreen($id: ID!) {\n  user(id: $id) {\n    name\n    avatarUrl\n    orders(first: 3) { id total status }\n    followers { totalCount }\n  }\n}\n\n# gRPC contract (protobuf)\nservice OrderService {\n  rpc GetOrder (GetOrderRequest) returns (Order);\n  rpc StreamUpdates (OrderFilter) returns (stream OrderEvent);\n}"
      }
    },
    "terms": [
      [
        "DataLoader",
        "Batches and caches per-request lookups to avoid N+1 in GraphQL resolvers."
      ],
      [
        "Protobuf",
        "Compact binary schema-based serialisation used by gRPC."
      ],
      [
        "BFF",
        "Backend-for-frontend: an API tailored to one client type."
      ]
    ],
    "mistakes": [
      "GraphQL \"solves\" N+1 only if you batch resolvers.",
      "Exposing an unbounded GraphQL schema publicly.",
      "Choosing gRPC for browser-facing APIs without a gateway."
    ],
    "followups": [
      {
        "q": "When would you pick GraphQL over REST?",
        "hint": "When multiple clients need different shapes of related data, screens would otherwise need many REST calls, and you can afford the complexity (caching, query limits). For simple CRUD or public cacheable APIs REST is easier."
      },
      {
        "q": "What is the N+1 problem in GraphQL and the fix?",
        "hint": "A list field’s per-item resolver hits the database once per row. Use DataLoader to batch all ids requested in one tick into a single query and cache per request."
      },
      {
        "q": "Why is gRPC popular between microservices?",
        "hint": "Binary Protobuf is compact and fast, HTTP/2 gives multiplexing and streaming, and generated typed clients enforce contracts across languages."
      }
    ],
    "quiz": {
      "q": "Mobile and web clients each need different subsets of the same data. Which fits best?",
      "options": [
        "gRPC to the browser",
        "GraphQL",
        "SOAP",
        "FTP"
      ],
      "answer": 1,
      "why": "Clients choose their own fields, avoiding over-fetching and extra endpoints."
    },
    "related": [
      [
        "cs",
        "rest-design",
        "REST API design checklist"
      ],
      [
        "cs",
        "api-pagination-caching",
        "Pagination, caching and bulk operations"
      ]
    ]
  }),
  L({
    "id": "sql-vs-nosql",
    "cat": "db",
    "icon": "⚖️",
    "title": "SQL vs NoSQL: choosing a store",
    "tagline": "Pick by access pattern and consistency needs, not by hype.",
    "intro": "\"Why MongoDB / Cassandra / Redis here?\" is asked in every design discussion. A good answer names the data shape, queries and guarantees.",
    "points": [
      {
        "t": "The store families",
        "d": "**Relational** (Postgres, MySQL): strong schema, joins, transactions — the safe default for most apps. **Document** (MongoDB): flexible nested data read as a unit (catalogues, profiles). **Key-value** (Redis, DynamoDB): O(1) lookups by key — cache, sessions, counters. **Wide-column** (Cassandra): huge write throughput, time-series/event data, tunable consistency, queries designed around the partition key. **Graph** (Neo4j): relationship traversals. **Search** (Elasticsearch): full-text. **Columnar/warehouse** (BigQuery, Snowflake): analytics."
      },
      {
        "t": "How to choose",
        "d": "Ask: What are the access patterns? Do I need multi-row transactions or joins? How big and how fast will writes grow? What consistency can I tolerate (CAP/PACELC)? Do I need ad-hoc queries? NoSQL usually means **modelling around your queries** and giving up joins and some transactions in exchange for horizontal scale."
      },
      {
        "t": "Polyglot persistence",
        "d": "Modern Postgres (JSONB, full-text, extensions) covers a lot; **polyglot persistence** (right store per job, kept in sync via events) is common at scale but adds operational cost."
      }
    ],
    "example": {
      "title": "Same data, two models",
      "code": {
        "lang": "js",
        "src": "// relational: normalised, joined at read time\n// users(id, name) 1—* orders(id, user_id, total)\nSELECT u.name, o.id, o.total FROM users u JOIN orders o ON o.user_id = u.id WHERE u.id = 42;\n\n// document: embedded, read as one unit\n{\n  \"_id\": 42, \"name\": \"Ada\",\n  \"recentOrders\": [ { \"id\": 9021, \"total\": 1999 }, { \"id\": 9020, \"total\": 540 } ]\n}\n\n// DynamoDB-style key design around the query \"orders by user, newest first\"\n// PK = USER#42     SK = ORDER#2025-06-01T10:15:00Z#9021"
      }
    },
    "terms": [
      [
        "CAP",
        "Under a network partition choose consistency or availability."
      ],
      [
        "Partition key",
        "Decides which node stores a row; chosen to spread load evenly."
      ],
      [
        "Eventual consistency",
        "Replicas converge over time; reads may be briefly stale."
      ]
    ],
    "mistakes": [
      "Choosing NoSQL because \"it scales\" without needing the scale.",
      "Hot partitions from a bad key.",
      "Using Redis as the only copy of important data."
    ],
    "followups": [
      {
        "q": "When would you not use a relational database?",
        "hint": "When data is naturally key-addressed at extreme scale (sessions, counters), when write volume or size needs horizontal partitioning with simple queries (time-series, logs), or for specialised workloads (search, graph, analytics)."
      },
      {
        "q": "What is eventual consistency?",
        "hint": "After a write, replicas may return old values for a short time but will converge if no new writes occur. It improves availability and latency; use read-your-writes or quorum reads where needed."
      },
      {
        "q": "How do you choose a partition key?",
        "hint": "High cardinality, evenly distributed access, and aligned with the main query. Avoid keys like date or country that create hot partitions."
      }
    ],
    "quiz": {
      "q": "A banking ledger needs multi-row transactions and strict consistency. Best fit?",
      "options": [
        "Relational database",
        "Plain key-value cache",
        "Search index",
        "A CDN"
      ],
      "answer": 0,
      "why": "ACID transactions and constraints are exactly what relational databases provide."
    },
    "related": [
      [
        "foundations",
        "acid-vs-base",
        "ACID vs BASE and CAP/PACELC"
      ],
      [
        "cs",
        "transactions-acid",
        "ACID and isolation levels"
      ]
    ]
  }),
  L({
    "id": "testing-services",
    "cat": "api",
    "icon": "🧪",
    "title": "Testing services: pyramid, doubles and contract tests",
    "tagline": "Fast unit tests, realistic integration tests, a few end-to-end checks.",
    "intro": "Interviewers ask how you ensure quality: what to test, how to isolate dependencies and how to keep the suite fast and trustworthy.",
    "points": [
      {
        "t": "The layers",
        "d": "**Unit tests** cover pure logic quickly with no I/O. **Integration tests** exercise a service with a real database (Testcontainers/docker) and HTTP layer — they catch most real bugs (SQL, serialisation, config). **Contract tests** (Pact) verify service-to-service agreements. **End-to-end** tests cover a few critical user journeys; they are slow and brittle, so keep them few."
      },
      {
        "t": "Test doubles and determinism",
        "d": "Use **test doubles** deliberately: stub (canned answers), mock (verify calls), fake (in-memory implementation). Prefer fakes/real dependencies at boundaries you own; mock only external services you cannot run. Keep tests deterministic: inject clocks and random sources, isolate data per test, avoid shared state."
      },
      {
        "t": "TDD, coverage and CI",
        "d": "TDD: write a failing test, make it pass, refactor. Coverage is a signal, not a goal; mutation testing shows whether tests actually detect changes. Add performance (k6) and security (SAST/dependency scans) checks in CI."
      }
    ],
    "example": {
      "title": "Integration test against a real database",
      "code": {
        "lang": "js",
        "src": "import { PostgreSqlContainer } from '@testcontainers/postgresql';\nlet db, app;\nbeforeAll(async () => {\n  const pg = await new PostgreSqlContainer().start();\n  db = await connect(pg.getConnectionUri());\n  await migrate(db);\n  app = buildApp({ db, clock: () => new Date('2025-01-01T00:00:00Z') });   // injected clock\n});\n\ntest('creating an order is idempotent', async () => {\n  const body = { items: [{ sku: 'A12', qty: 1 }] };\n  const a = await request(app).post('/orders').set('Idempotency-Key', 'k1').send(body);\n  const b = await request(app).post('/orders').set('Idempotency-Key', 'k1').send(body);\n  expect(b.body.id).toBe(a.body.id);\n  expect(await db.count('orders')).toBe(1);\n});"
      }
    },
    "terms": [
      [
        "Test pyramid",
        "Many fast unit tests, fewer integration, fewest E2E."
      ],
      [
        "Flaky test",
        "Passes and fails without code changes; erodes trust, fix or delete."
      ],
      [
        "Contract test",
        "Checks that provider and consumer agree on an API."
      ]
    ],
    "mistakes": [
      "Mock-heavy tests that pass while production fails.",
      "Tests that depend on execution order.",
      "Chasing 100% coverage."
    ],
    "followups": [
      {
        "q": "Mock vs stub vs fake?",
        "hint": "A stub returns canned data. A mock records and verifies interactions. A fake is a working lightweight implementation (in-memory repo). Prefer fakes/real dependencies; over-mocking couples tests to implementation."
      },
      {
        "q": "How do you test code that depends on time or randomness?",
        "hint": "Inject a clock/ID generator interface (or use fake timers) so tests control the values and results are deterministic."
      },
      {
        "q": "What do you do about a flaky test?",
        "hint": "Find the cause (shared state, timing, ordering, external service), fix it; quarantine only temporarily with a ticket. Never let flaky tests become ignored."
      }
    ],
    "quiz": {
      "q": "Which gives the most confidence that your SQL queries really work?",
      "options": [
        "A unit test with a mocked repository",
        "An integration test against a real database",
        "Code review only",
        "Snapshot tests"
      ],
      "answer": 1,
      "why": "Mocks cannot reveal syntax, constraint or index/behaviour problems in real queries."
    },
    "related": [
      [
        "cs",
        "rest-design",
        "REST API design checklist"
      ]
    ]
  }),
];
