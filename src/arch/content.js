/* score order: simplicity, scalability, testability, team autonomy (1–5, rough rules of thumb) */
export const SCORE_LABELS = ['Simplicity', 'Scalability', 'Testability', 'Team autonomy'];

export const ARCHS = [
  {
    id: 'layered', icon: '🥞', name: 'Layered Architecture', short: 'Layered', color: '#4cc9f0',
    tagline: 'Stack the code by responsibility; each layer talks only to the one below.',
    analogy: 'A restaurant: the waiter takes the order, the chef cooks, the storekeeper fetches ingredients. The waiter never raids the storeroom.',
    why: [
      '**Everyone already understands it.** New developers know where a change belongs on day one.',
      '**Clear separation of concerns:** UI, business rules and data access do not tangle.',
      '**Cheap to start:** one codebase, one deployment, no network between layers.',
      '**Layers are not tiers.** Layers divide the code; **tiers** are parts that run separately. In the classic **3-tier** setup the browser or app is one, the server with these layers the second and the database the third; 2-tier means the client talks to the database directly.',
    ],
    avoid: [
      'Parts of the system need to scale or deploy separately.',
      'Simple requests become layers of pass-through code.',
      'Business logic tends to end up depending on the database design.',
    ],
    when: ['CRUD-heavy business apps', 'Small teams', 'Unclear requirements, need to ship', 'Internal tools'],
    examples: [
      { name: 'TCP/IP network stack', badge: 'general', why: 'Application, transport, internet and link layers each solve one problem, so Wi-Fi can replace cable without your browser changing.' },
      { name: '“THE” operating system (Dijkstra, 1968)', badge: 'documented', why: 'Built in strict levels so each level could be reasoned about and tested using only the ones beneath it.', url: 'https://en.wikipedia.org/wiki/THE_multiprogramming_system' },
      { name: 'Typical Spring Boot / .NET business apps', badge: 'general', why: 'Controller → service → repository is the default shape: predictable, well supported by frameworks and easy to staff.' },
    ],
    score: [5, 2, 3, 2],
    tree: `src/
├── presentation/   OrderController
├── business/       OrderService, PricingRules
├── persistence/    OrderRepository
└── database/       migrations, schema.sql`,
  },
  {
    id: 'mvc', icon: '🔺', name: 'Model–View–Controller (MVC)', short: 'MVC', color: '#b57bff',
    tagline: 'Separate what the data is, how it looks and how input is handled.',
    analogy: 'A TV: the remote (controller) changes the channel state (model), and the screen (view) shows it.',
    why: [
      '**UI changes stay out of business rules**, so redesigns are low-risk.',
      '**One model, many views:** HTML, mobile and JSON can share the same rules.',
      '**Mature frameworks** give routing, templates and data access by convention.',
    ],
    avoid: [
      'Controllers or models easily grow into “fat” god classes.',
      'Highly interactive front ends often fit component or state-store patterns better.',
      'It organises the UI layer; it does not by itself structure a large domain.',
    ],
    when: ['Server-rendered web apps', 'Admin panels and CRUD products', 'Rapid MVPs', 'Teams with designers and developers'],
    examples: [
      { name: 'Ruby on Rails apps (e.g. GitHub, Shopify, Basecamp)', badge: 'general', why: 'Rails is built around MVC conventions, so small teams build product features quickly without debating project structure.', url: 'https://guides.rubyonrails.org/getting_started.html' },
      { name: 'Django apps (e.g. Instagram)', badge: 'general', why: 'Django’s “Model–Template–View” is the same split under different names, with an admin UI generated from the models.' },
      { name: 'ASP.NET Core MVC and Spring MVC sites', badge: 'general', why: 'Enterprise web apps pick it for testable controllers and a clean line between server logic and page markup.' },
    ],
    score: [4, 3, 3, 2],
    tree: `app/
├── models/        post.rb        # data + rules
├── views/         posts/show.erb # presentation
└── controllers/   posts_controller.rb  # input`,
  },
  {
    id: 'microservices', icon: '🧩', name: 'Microservices Architecture', short: 'Microservices', color: '#f5c542',
    tagline: 'Small, independently deployable services, each owning one capability and its data.',
    analogy: 'A food court instead of one giant kitchen: each stall has its own staff, and one closing does not close the others.',
    why: [
      '**Independent deployment:** many teams ship without waiting for each other.',
      '**Targeted scaling:** add capacity only to the hot service.',
      '**Fault isolation**, if you design timeouts, fallbacks and bulkheads.',
      '**Technology freedom** per service when it really pays off.',
    ],
    avoid: [
      'A small team or a new product whose boundaries are still unclear. Start with a modular monolith.',
      'No automation for CI/CD, monitoring and tracing.',
      'Workflows that need strong transactions across many parts.',
    ],
    when: ['Many teams', 'Clear domain boundaries', 'Very uneven load', 'Strong DevOps maturity'],
    examples: [
      { name: 'Netflix', badge: 'general', why: 'Moved from a monolith to hundreds of services on the cloud so one failure would not stop streaming and teams could release independently.' },
      { name: 'Amazon', badge: 'general', why: 'Small “two-pizza” teams own services with APIs, which removed coordination bottlenecks as the company grew.' },
      { name: 'Uber', badge: 'general', why: 'Split by domain (trips, pricing, payments) to scale teams and traffic; later grouped services into domains to tame the sprawl.', url: 'https://www.uber.com/blog/microservice-architecture/' },
    ],
    score: [1, 5, 3, 5],
    tree: `services/
├── users/      api + users_db
├── catalog/    api + catalog_db
├── orders/     api + orders_db
└── payments/   api + payments_db
gateway/        routing, auth, rate limits`,
  },
  {
    id: 'event-driven', icon: '⚡', name: 'Event-Driven Architecture', short: 'Event-Driven', color: '#3ddc84',
    tagline: 'Components announce what happened; others react when they are ready.',
    analogy: 'A radio broadcast: the station transmits once and does not care how many radios are tuned in.',
    why: [
      '**Loose coupling:** add consumers without touching the producer.',
      '**Responsive:** the user is not kept waiting for slow follow-up work.',
      '**Absorbs spikes:** the broker buffers while consumers catch up.',
      '**Replayable history**, when the broker keeps the log.',
    ],
    avoid: [
      'The caller needs an answer right now (use a request/response call).',
      'You cannot tolerate eventual consistency.',
      'Debugging flows that hop across many consumers needs good tracing; duplicates need idempotent handlers.',
    ],
    when: ['One action triggers many reactions', 'Bursty traffic', 'Data streams and notifications', 'Integrating independent systems'],
    examples: [
      { name: 'LinkedIn (creators of Apache Kafka)', badge: 'documented', why: 'Uses Kafka for activity-stream data and operational metrics, powering products such as the news feed: one log that many systems consume at their own pace.', url: 'https://kafka.apache.org/powered-by/' },
      { name: 'Uber', badge: 'general', why: 'Trip and location events feed pricing, fraud detection and analytics independently and in near real time.' },
      { name: 'E-commerce order pipelines', badge: 'general', why: '“OrderPlaced” drives email, inventory, shipping and analytics without checkout waiting on any of them.' },
    ],
    score: [2, 5, 3, 4],
    tree: `checkout/     publishes  OrderPlaced
email/        subscribes OrderPlaced
inventory/    subscribes OrderPlaced
analytics/    subscribes OrderPlaced
contracts/    event schemas (versioned)`,
  },
  {
    id: 'clean', icon: '🎯', name: 'Clean Architecture', short: 'Clean', color: '#ff6fae',
    tagline: 'Concentric circles with business rules in the centre and dependencies pointing inward.',
    analogy: 'A planet’s core and crust: the surface can be reshaped without moving the core.',
    why: [
      '**Business rules outlive frameworks** and databases.',
      '**Excellent testability:** the core runs without a web server or database.',
      '**Delay big decisions:** pick or change infrastructure later.',
      '**Each use case is explicit**, so the code reads like a list of what the system does.',
    ],
    avoid: [
      'Simple CRUD apps: the interfaces and mapping cost more than they save.',
      'Short-lived prototypes.',
      'Teams that have not agreed on what belongs in which circle.',
    ],
    when: ['Long-lived products', 'Rich business rules', 'High test requirements', 'Infrastructure likely to change'],
    examples: [
      { name: 'Egnyte (Life Sciences service)', badge: 'documented', why: 'Built an MVP inside their platform that they expected to extract later; Clean Architecture let them replace the infrastructure while keeping behaviour.', url: 'https://www.egnyte.com/blog/post/how-to-introduce-a-new-service-efficiency-using-clean-architecture' },
      { name: 'Jason Taylor’s .NET CleanArchitecture template', badge: 'documented', why: 'A widely used open-source starting point for enterprise apps that want domain and application layers free of infrastructure.', url: 'https://github.com/jasontaylordev/CleanArchitecture' },
      { name: 'Banking, insurance and healthcare back ends', badge: 'general', why: 'Rules are complex, audited and live for many years, so they are worth protecting from framework churn.' },
    ],
    score: [2, 3, 5, 3],
    tree: `src/
├── domain/          entities (no imports from outside)
├── application/     use cases + interfaces
├── adapters/        controllers, presenters, repos
└── infrastructure/  web framework, DB, drivers`,
  },
  {
    id: 'hexagonal', icon: '⬡', name: 'Hexagonal Architecture (Ports & Adapters)', short: 'Hexagonal', color: '#7aa2ff',
    tagline: 'A domain core that talks to the outside world only through ports, with swappable adapters.',
    analogy: 'A laptop’s USB ports: any device that fits the port works, and the laptop does not care about the brand.',
    why: [
      '**Swap technology** by writing a new adapter, not by editing rules.',
      '**Test without infrastructure** using in-memory adapters.',
      '**Many entry points** (REST, CLI, queue) share one core.',
      '**Third-party APIs stay at the edge**, so their quirks do not leak inward.',
    ],
    avoid: [
      'The app is a thin layer over a database.',
      'There will only ever be one input and one data source.',
      'The extra interfaces and data mapping would slow a small team.',
    ],
    when: ['Many integrations', 'Data sources in flux', 'Migrating a legacy system', 'Domain-driven design'],
    examples: [
      { name: 'Netflix studio tooling', badge: 'documented', why: 'Data for new apps was spread across a monolith and newer services. Ports let them change data sources without disturbing business logic.', url: 'https://netflixtechblog.com/ready-for-changes-with-hexagonal-architecture-b315ec967749' },
      { name: 'AWS Lambda services (AWS guidance)', badge: 'documented', why: 'AWS recommends the pattern so domain code can be tested away from cloud services and survives changes to them.', url: 'https://docs.aws.amazon.com/prescriptive-guidance/latest/hexagonal-architectures/adapt-to-change.html' },
      { name: 'Payment and integration services', badge: 'general', why: 'Providers get added and replaced often; each one becomes an adapter behind the same port.' },
    ],
    score: [2, 3, 5, 3],
    tree: `src/
├── domain/             Order, PlaceOrder
├── ports/              OrderRepo, Payments (interfaces)
└── adapters/
    ├── in/             rest/, cli/, queue/
    └── out/            postgres/, stripe/, in_memory/`,
  },
  {
    id: 'serverless', icon: '☁️', name: 'Serverless Architecture', short: 'Serverless', color: '#9d8cff',
    tagline: 'Functions that run only when triggered, on infrastructure the provider manages.',
    analogy: 'A taxi instead of owning a car: pay per ride, no parking or maintenance.',
    why: [
      '**No servers to patch or size:** the provider handles it.',
      '**Automatic scaling**, from zero to large bursts.',
      '**Pay per use**, which is very cheap for spiky or low traffic.',
      '**Fast to ship** with managed databases, queues and auth.',
    ],
    avoid: [
      'Steady high-volume workloads, where always-on servers can be much cheaper.',
      'Very latency-sensitive paths that cannot absorb cold starts.',
      'Long-running jobs, heavy local state, or a need to avoid vendor lock-in.',
    ],
    when: ['Spiky or unpredictable traffic', 'Event-triggered jobs', 'Small ops capacity', 'Glue code and scheduled tasks'],
    examples: [
      { name: 'LEGO.com', badge: 'documented', why: 'After a Black Friday 2017 outage around a backend tax system, they moved step by step to serverless to cope with sharp seasonal peaks.', url: 'https://d1.awsstatic.com/events/reinvent/2020/How_LEGO.com_accelerates_innovation_with_Serverless_SVS302.pdf' },
      { name: 'Coca-Cola Freestyle “Mobile Pour”', badge: 'documented', why: 'Built on AWS Lambda and API Gateway to launch touchless pouring quickly during the pandemic and scale across many machines.', url: 'https://aws.amazon.com/solutions/case-studies/coca-cola-freestyle-marketing' },
      { name: 'Counter-example: Prime Video quality monitoring', badge: 'documented', why: 'A high-volume pipeline moved away from serverless orchestration into a single service and reported over 90% lower cost. Fit matters.', url: 'https://www.infoq.com/news/2023/05/prime-ec2-ecs-saves-costs/' },
    ],
    score: [4, 5, 3, 4],
    tree: `functions/
├── placeOrder/     trigger: HTTP POST /orders
├── resizeImage/    trigger: file uploaded
└── nightlyReport/  trigger: cron 02:00
serverless.yml      functions, triggers, permissions`,
  },
  {
    id: 'microkernel', icon: '🔌', name: 'Microkernel (Plug-in) Architecture', short: 'Microkernel', color: '#ff8a5b',
    tagline: 'A minimal core plus plug-ins that add everything else.',
    analogy: 'A power drill: one motor (core), many bits (plug-ins) you swap for each job.',
    why: [
      '**Extensible by design**, including by third parties.',
      '**Core stays small and stable**; features evolve separately.',
      '**Customise per customer** by choosing plug-ins instead of forking code.',
      '**Isolation** when plug-ins run in their own process.',
    ],
    avoid: [
      'You cannot define a stable extension API yet.',
      'Features are deeply interdependent.',
      'Crossing the plug-in boundary would hurt performance in hot paths.',
    ],
    when: ['Editors, IDEs and browsers', 'Products with a marketplace', 'Per-client rule variations', 'Operating systems'],
    examples: [
      { name: 'Visual Studio Code', badge: 'documented', why: 'Language and tool support ship as extensions that run in a separate extension host, keeping the editor responsive.', url: 'https://code.visualstudio.com/api/advanced-topics/extension-host' },
      { name: 'Eclipse IDE', badge: 'general', why: 'Almost every feature is a plug-in on a small runtime, so one platform serves Java, C++ and many other tools.' },
      { name: 'QNX and MINIX 3 operating systems', badge: 'general', why: 'The original “microkernel” idea: drivers and file systems run outside a tiny kernel, so a faulty driver need not crash the machine.' },
    ],
    score: [3, 2, 4, 4],
    tree: `core/
├── plugin_registry
├── extension_points     # the public contract
└── event_bus
plugins/
├── git/       manifest.json + code
└── python/    manifest.json + code`,
  },
  {
    id: 'cqrs', icon: '↔️', name: 'CQRS (Command Query Responsibility Segregation)', short: 'CQRS', color: '#ff7a59',
    tagline: 'One model for changing data, a different one for reading it.',
    analogy: 'A library: returns are processed at one desk, while the searchable catalogue is a separate copy built for finding things.',
    why: [
      '**Each side optimised:** rules on writes, pre-built views on reads.',
      '**Scale reads and writes independently.**',
      '**New screens, new views** without reshaping the write database.',
      '**Pairs well with event sourcing** (optional, not required).',
    ],
    avoid: [
      'Ordinary CRUD: it doubles the moving parts.',
      'Users must always read their own writes instantly and you cannot work around the lag.',
      'Apply it to the parts that need it, rarely to the whole system.',
    ],
    when: ['Reads far outnumber writes', 'Complex business rules on writes', 'Many different read shapes', 'Collaborative or audited domains'],
    examples: [
      { name: 'Netflix Tudum (fan site)', badge: 'documented', why: 'Editorial writes are separated from page reads, which are served from a read-optimised copy; they later swapped the Kafka-based read path for an in-memory store to cut preview delay.', url: 'https://www.infoq.com/news/2025/08/netflix-tudum-cqrs-raw-hollow' },
      { name: 'Social timelines', badge: 'general', why: 'CQRS-style: posting writes one record, while precomputed feeds make the very frequent reads fast.' },
      { name: 'Order and booking systems', badge: 'general', why: 'Strict validation on writes, plus separate views for customer history, dashboards and search.' },
    ],
    score: [1, 5, 4, 3],
    tree: `orders/
├── commands/     PlaceOrder, CancelOrder
├── domain/       rules  →  write DB
├── projections/  events →  read views
└── queries/      GetMyOrders  ←  read DB`,
  },
  {
    id: 'client-server', icon: '🖥️', name: 'Client–Server Architecture', short: 'Client–Server', color: '#4cc9f0',
    tagline: 'Many clients request; a central server owns the logic and data.',
    analogy: 'A bank counter: customers ask, the teller checks and updates the one official ledger.',
    why: [
      '**One source of truth** for data and rules.',
      '**Central security:** authenticate and validate in one place.',
      '**Easy updates:** change the server and every client benefits.',
      '**Thin clients** can run on modest devices.',
    ],
    avoid: [
      'The app must work fully offline.',
      'A single server with no redundancy cannot meet your uptime needs.',
      'Peer-to-peer is a better fit, such as sharing large files directly between users.',
    ],
    when: ['Shared data between users', 'Web and mobile apps', 'Security and auditing', 'Multiplayer games'],
    examples: [
      { name: 'The World Wide Web', badge: 'general', why: 'Browsers (clients) request pages from web servers over HTTP, so one site serves every kind of device.' },
      { name: 'Email (SMTP / IMAP)', badge: 'general', why: 'Mail lives on servers, so you can read the same inbox from any client.' },
      { name: 'Multiplayer games such as Valorant', badge: 'documented', why: 'The server is authoritative over game state, which keeps players consistent and makes cheating much harder.', url: 'https://technology.riotgames.com/news/peeking-valorants-netcode' },
      { name: 'PostgreSQL and MySQL', badge: 'general', why: 'Applications connect as clients to one database server that enforces integrity and permissions.' },
    ],
    score: [5, 2, 3, 2],
    tree: `client/    UI, input, local cache
server/    API, auth, business rules
database/  shared data (only the server talks to it)`,
  },
];

export const PICK = [
  { need: 'Ship a CRUD app quickly with a small team', pick: ['layered', 'mvc'] },
  { need: 'Users share data and rules must be enforced centrally', pick: ['client-server'] },
  { need: 'Many teams that must release independently', pick: ['microservices'] },
  { need: 'One action should trigger many background reactions', pick: ['event-driven'] },
  { need: 'Complex business rules that must outlive frameworks', pick: ['clean', 'hexagonal'] },
  { need: 'Lots of external integrations that get replaced', pick: ['hexagonal'] },
  { need: 'Spiky traffic and no wish to run servers', pick: ['serverless'] },
  { need: 'Third parties (or each customer) add features', pick: ['microkernel'] },
  { need: 'Heavy reads that look nothing like the writes', pick: ['cqrs'] },
];
