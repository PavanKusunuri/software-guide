// Evidence levels used across the booking episode.
// Neither BookMyShow nor redBus has published its booking-path design in material that could be
// opened while researching this lesson, so the architecture here is a REFERENCE DESIGN.
//  documented — official documentation or a regulator, about the technique itself
//  reported   — press coverage, or a search excerpt of a page that could not be opened
//  general    — standard industry practice; not a claim about what any company runs
//  model      — a simplification made for this teaching simulator
export const EVIDENCE = {
  documented: { label: 'Official reference', icon: '✅', hint: 'From official documentation or a regulator, about the technique (not about a company’s internals)' },
  reported: { label: 'Reported', icon: '📰', hint: 'Press coverage, or a search excerpt of a page that could not be opened' },
  general: { label: 'Reference design', icon: '📘', hint: 'Standard industry practice. Not a claim about what BookMyShow or redBus runs' },
  model: { label: 'Teaching model', icon: '🧪', hint: 'Simplified for this simulator' },
};

export const SRC = {
  pgSelect: { label: 'PostgreSQL docs: SELECT, the locking clause (FOR UPDATE, NOWAIT, SKIP LOCKED)', url: 'https://www.postgresql.org/docs/current/sql-select.html' },
  pgLock: { label: 'PostgreSQL docs: explicit locking', url: 'https://www.postgresql.org/docs/current/explicit-locking.html' },
  redisSet: { label: 'Redis docs: SET (NX, PX options)', url: 'https://redis.io/docs/latest/commands/set/' },
  redisLock: { label: 'Redis docs: distributed locks and their failover limits', url: 'https://redis.io/docs/latest/develop/clients/patterns/distributed-locks/' },
  kleppmann: { label: 'Martin Kleppmann: How to do distributed locking (fencing tokens)', url: 'https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html' },
  stripe: { label: 'Stripe API docs: idempotent requests', url: 'https://docs.stripe.com/api/idempotent_requests' },
  razorpay: { label: 'Razorpay docs: webhooks (duplicates, ordering, retries)', url: 'https://razorpay.com/docs/webhooks/' },
  rbi: { label: 'RBI circular (2019): turnaround time for failed transactions', url: 'https://www.rbi.org.in/scripts/NotificationUser.aspx?Id=11693&Mode=0' },
  sre: { label: 'Google SRE book: Handling overload', url: 'https://sre.google/sre-book/handling-overload/' },
  nbc: { label: 'NBC News (Oct 2024): ticketing platform under fire over Coldplay tickets', url: 'https://www.nbcnews.com/news/world/ticketing-platform-fire-scalping-coldplay-tickets-rcna173221' },
  outlook: { label: 'Outlook Money (Sep 2024): Coldplay–BookMyShow ticket sale', url: 'https://www.outlookmoney.com/news/coldplay-bookmyshow-ticket-fiasco-why-are-fans-calling-out-a-foul-play' },
  awsBms: { label: 'AWS blog: BookMyShow’s analytics migration (headline confirmed; body not retrieved)', url: 'https://aws.amazon.com/blogs/big-data/how-bookmyshow-saved-80-in-costs-by-migrating-to-an-aws-modern-data-architecture/' },
  redbus: { label: 'redBus engineering (older post): Data Flows (seen only as a search excerpt)', url: 'https://medium.com/redbus-in/data-flows-redbus-31afcfb5f0a1' },
};

export const ORDER = ['client', 'edge', 'room', 'gateway', 'search', 'seatmap', 'holds', 'booking', 'database', 'payment', 'queue', 'reconcile', 'abuse'];

export const COMPONENTS = {
  client: {
    icon: '📱',
    title: 'App & seat map (client)',
    diagramIds: ['users'],
    real: 'Mobile apps and web',
    what: 'Draws the seat layout, lets the buyer pick seats, shows the hold countdown and hands off to payment. It is a viewer of the truth, never the owner of it.',
    how: {
      level: 'general',
      text: 'The layout (rows, aisles, categories) almost never changes and is downloaded once. Only availability changes, so the client refreshes a small status list by polling or a live connection. It generates one idempotency key per checkout and re-sends it on every retry.',
    },
    why: 'A seat map that is a few seconds old is fine for choosing; it is not fine for deciding who owns a seat. That decision is always made on the server.',
    scale: 'Send availability as a compact bitmap and only the changes since the last version. Poll more slowly when the tab is in the background.',
    tradeoff: 'Fresher maps mean fewer “seat already taken” surprises but far more traffic.',
    notPublic: [],
    sources: ['stripe'],
  },
  edge: {
    icon: '🌐',
    title: 'CDN / edge cache',
    diagramIds: ['cdn'],
    real: 'Content delivery network',
    what: 'Serves posters, trailers, event pages, seat layouts and popular listings from locations near the buyer.',
    how: {
      level: 'general',
      text: 'Anything identical for every visitor is cacheable. Live availability, prices tied to a user and checkout calls are not. For a big sale the event page and the waiting-room page are pre-warmed at the edge, so the first wave does not reach application servers at all.',
    },
    why: 'Browsing outnumbers buying by a wide margin. Every browse request answered at the edge is capacity left for checkout.',
    scale: 'The CDN provider scales it. Your job is a high hit ratio: long cache times for static data, explicit purge when a show is cancelled.',
    tradeoff: 'Cached listings can show a show as available moments after it sold out.',
    notPublic: ['Which CDNs and cache rules BookMyShow or redBus use.'],
    sources: [],
  },
  room: {
    icon: '🚪',
    title: 'Virtual waiting room',
    diagramIds: ['room'],
    real: 'Admission control in front of the booking flow',
    what: 'A queue page that lets buyers into seat selection at a rate the system can actually serve. Everyone else waits outside with a position and an estimate.',
    how: {
      level: 'general',
      text: 'Admitted visitors get a signed, short-lived token that the booking APIs require. Many designs shuffle everyone who arrived before the sale opened, then serve later arrivals first-come-first-served, so refreshing early gains nothing. Reporting on the 2024 Coldplay sale describes BookMyShow using a virtual line and limiting purchases to four tickets per person.',
    },
    why: 'A single concert’s inventory lives on one shard. No amount of horizontal scaling splits it, so the only lever is how many buyers hit it per second. Rejecting early and cheaply is better than failing late.',
    scale: 'The queue itself must be almost free per visitor: static page, light polling, token check at the edge.',
    tradeoff: 'People hate queues, and an opaque one looks unfair. Admit too slowly and seats sit unsold; too quickly and you are back to the stampede.',
    notPublic: ['The admission algorithm and admit rate used in any specific real sale.'],
    sources: ['nbc', 'sre'],
  },
  gateway: {
    icon: '⚙️',
    title: 'API gateway',
    diagramIds: ['api'],
    real: 'Stateless entry tier behind a load balancer',
    what: 'The front door for every app request: authentication, rate limits, routing to the right service, and shedding load when things get tight.',
    how: {
      level: 'general',
      text: 'Servers keep no session state, so any of them can take any request. Under overload, drop the least important work first: recommendations and reviews before seat maps, seat maps before payment confirmations. Google’s SRE book describes serving degraded responses and rejecting low-criticality requests first.',
    },
    why: 'One place to enforce per-user limits and to protect everything behind it.',
    scale: 'Add servers. Scale ahead of a known sale: autoscaling reacts too slowly for a spike that arrives in seconds.',
    tradeoff: 'Every request pays one extra hop, and a bad gateway rule can break the whole product at once.',
    notPublic: [],
    sources: ['sre'],
  },
  search: {
    icon: '🔎',
    title: 'Search & discovery',
    diagramIds: ['search'],
    real: 'Search index fed from the catalogue',
    what: 'Answers “movies near me tonight” or “buses from Hyderabad to Visakhapatnam on Friday”, with filters and sorting.',
    how: {
      level: 'general',
      text: 'The booking database is a poor search engine, so catalogue changes are streamed into a separate search index. Availability shown in results is an approximate count (“filling fast”), refreshed asynchronously; the exact answer comes only from the seat map and the hold.',
    },
    why: 'Separating read-heavy search from write-critical booking means a search spike cannot slow a payment.',
    scale: 'Replicas for read traffic, shards for data size. Partition by city or route.',
    tradeoff: 'Eventually consistent: a result can say 3 seats left when there are none.',
    notPublic: ['The search engines either company uses on the live product.'],
    sources: [],
  },
  seatmap: {
    icon: '🪑',
    title: 'Seat-map cache',
    diagramIds: ['cache'],
    real: 'In-memory view of availability',
    what: 'A fast copy of each show’s or trip’s seat status, so thousands of people staring at the same hall do not query the database.',
    how: {
      level: 'general',
      text: 'Keep one small structure per show (for example two bits per seat: free, held, sold). Update it from hold events and from database change events. A search excerpt of an older redBus engineering post says much of their inventory was held in Redis, with operator inventory written to Cassandra; that page could not be opened and the design may have changed since.',
    },
    why: 'Seat maps are refreshed far more often than seats are bought.',
    scale: 'Replicate the hottest shows across cache nodes: unlike holds, reads can be spread.',
    tradeoff: 'It lags reality by a little. The UI must treat a failed hold as normal and redraw.',
    notPublic: ['Current caching design at either company.'],
    sources: ['redbus'],
  },
  holds: {
    icon: '⏱️',
    title: 'Seat-hold store',
    diagramIds: ['lock'],
    real: 'Atomic, expiring keys (e.g. Redis)',
    what: 'The referee. It gives exactly one buyer a temporary claim on a seat and takes it back automatically if they do not finish paying.',
    how: {
      level: 'documented',
      text: 'Redis’s SET command with NX creates a key only if it does not exist, and PX gives it an expiry, in one atomic step. Store a random token as the value and change or delete the key only if the token still matches (a short Lua script). For several seats, one script checks all and sets all or none; keys share a hash tag such as {show42} so they live on one node. Redis’s own docs warn that with asynchronous replication a failover can lose a lock, which is why this design also has the database enforce uniqueness.',
    },
    why: 'Buyers need minutes to pay. A database transaction must not stay open that long, so the claim is stored as data with an expiry.',
    scale: 'Shard by show or trip. Different shows spread out; one very hot show does not.',
    tradeoff: 'Fast but not the source of truth. Choose the hold time carefully: too short fails slow payments, too long locks seats away from real buyers.',
    notPublic: ['Whether BookMyShow or redBus hold seats this way, and for how long.'],
    sources: ['redisSet', 'redisLock', 'kleppmann'],
  },
  booking: {
    icon: '🧾',
    title: 'Booking service',
    diagramIds: ['svc'],
    real: 'The state machine of a purchase',
    what: 'Owns the lifecycle of every booking: pending, confirmed, failed, expired, cancelled, refunding. It is the only component allowed to turn a hold into a sale.',
    how: {
      level: 'general',
      text: 'Every transition is a conditional update (“confirm only if still PENDING and unexpired”), so retries and out-of-order messages are harmless. Each checkout carries an idempotency key; a retry gets the saved answer instead of a second action, which is the behaviour Stripe documents for its API. Bus aggregators have an extra step: block the seat with the operator, take payment, then confirm with the operator.',
    },
    why: 'Money and inventory must move together across systems that cannot share one transaction. An explicit state machine makes every half-finished case recoverable.',
    scale: 'Stateless instances; all state is in the database and hold store.',
    tradeoff: 'More states and more compensating actions (a saga) than a single transaction, in exchange for surviving partial failure.',
    notPublic: ['Either company’s internal service boundaries.'],
    sources: ['stripe'],
  },
  database: {
    icon: '🗄️',
    title: 'Booking database',
    diagramIds: ['db'],
    real: 'Relational database, sharded by show / trip',
    what: 'The source of truth for who owns which seat. If the cache, the hold store and the database disagree, the database wins.',
    how: {
      level: 'documented',
      text: 'A unique key on (show_id, seat_id) in the sold-seat table makes a second sale impossible, whatever went wrong upstream. PostgreSQL also documents SELECT … FOR UPDATE, which makes other transactions wait for the row, with NOWAIT (fail immediately) and SKIP LOCKED (skip busy rows) variants. Writes are sharded by show or trip so one booking never spans shards.',
    },
    why: 'Double booking is the one bug customers do not forgive. A constraint enforced by the database cannot be skipped by a code path that forgot to check.',
    scale: 'Shard for writes, add read replicas for history and reporting. Move old shows to an archive.',
    tradeoff: 'Strong consistency for seats costs availability during failover: briefly refusing to sell is better than selling twice.',
    notPublic: ['The database engines, schema and sharding behind either company’s bookings today.'],
    sources: ['pgSelect', 'pgLock'],
  },
  payment: {
    icon: '💳',
    title: 'Payment integration',
    diagramIds: ['pay'],
    real: 'External payment gateways (UPI, cards, netbanking, wallets)',
    what: 'The slowest and least predictable part: it is not yours, it can take minutes, and it can succeed after you have given up on it.',
    how: {
      level: 'documented',
      text: 'Trust the gateway’s signed server-to-server webhook, not the buyer’s browser. Razorpay documents at-least-once delivery, retries with back-off for 24 hours, possible out-of-order events and a unique event id to detect duplicates. For UPI payments to a merchant where the account is debited but the merchant gets no confirmation, RBI’s 2019 circular requires auto-reversal within T+5 days, with ₹100 per day compensation beyond that (check for later amendments).',
    },
    why: 'Payment is where seats and money can drift apart, so every outcome needs a defined next step: confirm, release or refund.',
    scale: 'Use more than one gateway and route around a failing one. Respect each provider’s rate limit with a queue or the waiting room.',
    tradeoff: 'Multiple gateways improve success and capacity but multiply reconciliation work.',
    notPublic: ['Which gateways, limits and routing rules either company uses.'],
    sources: ['razorpay', 'rbi', 'stripe'],
  },
  queue: {
    icon: '📨',
    title: 'Event queue & ticket workers',
    diagramIds: ['queue', 'worker'],
    real: 'Outbox → message queue → workers',
    what: 'Everything that may happen a few seconds later: e-ticket and QR code, SMS and email, loyalty points, analytics, updating search and seat maps.',
    how: {
      level: 'general',
      text: 'The booking transaction writes an “outbox” row along with the booking. A relay publishes it to a queue, and workers consume it with retries. Workers must be idempotent because a message can be delivered twice. On analytics, an AWS blog headlines BookMyShow’s migration to an AWS data architecture; that is about reporting data, not the booking path.',
    },
    why: 'Sending an SMS must never decide whether a booking succeeds. The queue turns an overload or outage into delay instead of failure.',
    scale: 'Add consumers and partitions. Watch queue age, not just length.',
    tradeoff: 'The ticket may arrive a little after the money leaves, so the app should show the confirmed booking immediately.',
    notPublic: ['The messaging systems on either company’s booking path.'],
    sources: ['awsBms'],
  },
  reconcile: {
    icon: '🧹',
    title: 'Expiry & reconciliation jobs',
    diagramIds: [],
    real: 'Background sweepers and settlement checks',
    what: 'The janitors: expire stale pending bookings, chase payments with no webhook, refund orphaned money and compare your records with the gateway’s and the bus operator’s.',
    how: {
      level: 'general',
      text: 'A sweeper picks expired PENDING rows (SKIP LOCKED lets several sweepers share the work without colliding). For each payment with an unknown outcome it asks the gateway rather than guessing. A daily job matches settlements to bookings and raises anything unmatched.',
    },
    why: 'Messages get lost. Without a second path that checks the truth, a lost webhook means a charged customer with no ticket.',
    scale: 'Index on expiry time, work in small batches, run per shard.',
    tradeoff: 'Reconciliation is eventually right, not instantly right: customer support still needs a view of bookings in limbo.',
    notPublic: [],
    sources: ['pgSelect', 'rbi'],
  },
  abuse: {
    icon: '🤖',
    title: 'Bot & scalping defence',
    diagramIds: [],
    real: 'Rate limits, purchase caps, verification',
    what: 'Keeps scripts from grabbing the inventory before people can, and from holding seats they never intend to pay for.',
    how: {
      level: 'reported',
      text: 'After the 2024 Coldplay sale, news reports covered large-scale resale at inflated prices; BookMyShow said it was not associated with resale platforms, that tickets were limited to four per person, and that it had filed a police complaint. Common technical measures: per-account and per-payment-instrument caps, device and behaviour checks, a limit on simultaneous holds, and ID-bound or non-transferable tickets.',
    },
    why: 'A hold costs the attacker nothing. Without limits, a bot can make an entire hall look sold out.',
    scale: 'Score requests at the edge; keep expensive checks for suspicious traffic.',
    tradeoff: 'Every extra check adds friction for honest buyers, and determined scalpers adapt.',
    notPublic: ['The actual anti-bot rules (publishing them would help the bots).'],
    sources: ['nbc', 'outlook'],
  },
};

export const TRACES = {
  browse: {
    label: '🔎 Search & open seat map',
    steps: [
      { nodes: ['users', 'cdn'], edges: ['bk-cdn'], level: 'general', title: 'Static content comes from the edge', text: 'Posters, event pages and the hall layout are the same for everyone, so a CDN serves them without touching your servers.' },
      { nodes: ['users', 'room', 'api', 'search'], edges: ['bk-room', 'bk-api', 'bk-search'], level: 'general', title: 'Search runs on its own index', text: '“Shows near me tonight” or “Hyderabad → Visakhapatnam, Friday” is answered by a search index, not the booking database.' },
      { nodes: ['api', 'cache'], edges: ['bk-cache'], level: 'general', title: 'Seat map from memory', text: 'Availability is read from a cached view and refreshed every few seconds. It may be slightly stale, and that is acceptable here.' },
    ],
  },
  hold: {
    label: '⏱️ Hold seats',
    steps: [
      { nodes: ['users', 'api'], edges: ['bk-room', 'bk-api'], level: 'general', title: '“I want C4 and C5”', text: 'The app sends the seat ids with an idempotency key, so a retried request cannot create a second hold.' },
      { nodes: ['api', 'lock'], edges: ['bk-lock'], level: 'documented', title: 'Atomic claim with an expiry', text: 'One script checks every requested seat and sets them all with an expiry, or none. Exactly one rival can succeed; the others get “seat taken” in about a millisecond.' },
      { nodes: ['lock', 'svc', 'db'], edges: ['bk-svc', 'bk-db'], level: 'general', title: 'Record a pending booking', text: 'A PENDING row with an expiry time is saved before any money moves. The buyer sees a countdown.' },
    ],
  },
  pay: {
    label: '💳 Pay & confirm',
    steps: [
      { nodes: ['svc', 'pay'], edges: ['bk-pay'], level: 'general', title: 'Create a payment order', text: 'The booking id goes with the order. The buyer pays in their UPI app or on the bank page.' },
      { nodes: ['pay', 'svc'], edges: ['bk-pay'], level: 'documented', title: 'The gateway calls you back', text: 'A signed webhook reports the result. It can arrive twice or out of order, so the handler checks the signature and the event id.' },
      { nodes: ['svc', 'db'], edges: ['bk-db'], level: 'general', title: 'Confirm in one transaction', text: 'Mark CONFIRMED only if still PENDING, insert sold-seat rows under a unique key, and write an outbox event, all or nothing.' },
      { nodes: ['db', 'cache'], edges: ['bk-cdc'], level: 'general', title: 'Seat map catches up', text: 'The change flows to the cached seat maps so other buyers see the seats as sold.' },
    ],
  },
  ticket: {
    label: '🎫 Deliver the ticket',
    steps: [
      { nodes: ['db', 'queue'], edges: ['bk-queue'], level: 'general', title: 'Outbox to queue', text: 'A relay reads the outbox row written with the booking and publishes it. The event cannot be lost between the two.' },
      { nodes: ['queue', 'worker'], edges: ['bk-work'], level: 'general', title: 'Workers generate the ticket', text: 'QR code, PDF, email and SMS are produced off the request path, with retries.' },
      { nodes: ['worker', 'users'], edges: ['bk-ticket'], level: 'general', title: 'Ticket arrives', text: 'If workers are behind, the ticket is late but the booking is already confirmed and visible in the app.' },
    ],
  },
  flash: {
    label: '🔥 Flash sale',
    steps: [
      { nodes: ['users', 'cdn'], edges: ['bk-cdn'], level: 'general', title: 'The crowd arrives before the sale', text: 'The event page and countdown come from the edge, so the early rush costs almost nothing.' },
      { nodes: ['users', 'room'], edges: ['bk-room'], level: 'general', title: 'Everyone enters the waiting room', text: 'Visitors get a position. The page polls cheaply; no seat map or booking call is possible without an admission token.' },
      { nodes: ['room', 'api'], edges: ['bk-api'], level: 'general', title: 'Admit at a safe rate', text: 'Tokens are released as fast as the hot show can really be served, and stop once inventory is exhausted.' },
      { nodes: ['api', 'lock'], edges: ['bk-lock'], level: 'general', title: 'Normal booking, calm system', text: 'Admitted buyers see an ordinary, responsive seat map and hold flow. The rest are told honestly that tickets are running out.' },
    ],
  },
  cancel: {
    label: '↩️ Cancel & refund',
    steps: [
      { nodes: ['users', 'api', 'svc'], edges: ['bk-room', 'bk-api', 'bk-lock', 'bk-svc'], level: 'general', title: 'Request cancellation', text: 'The booking service applies the policy for that show or bus operator (cut-off time, fee).' },
      { nodes: ['svc', 'db'], edges: ['bk-db'], level: 'general', title: 'Free the seat', text: 'In one transaction: mark CANCELLED, delete the sold-seat row and write a “refund” outbox event.' },
      { nodes: ['svc', 'pay'], edges: ['bk-pay'], level: 'documented', title: 'Refund exactly once', text: 'The refund request carries an idempotency key, so retrying after a timeout cannot pay out twice.' },
      { nodes: ['db', 'cache'], edges: ['bk-cdc'], level: 'general', title: 'Seat is back on sale', text: 'The SOLD marker is cleared and the seat map refreshes.' },
    ],
  },
};

export const PUBLIC_FACTS = [
  {
    icon: '🎸',
    title: 'The 2024 Coldplay sale (BookMyShow)',
    level: 'reported',
    text: 'Sales opened on 22 September 2024. News reports say the website and app crashed around the opening, fans were placed in a virtual line with hundreds of thousands ahead of them, and a third Mumbai show was added the same day. BookMyShow described a “brief delay” and said tickets were limited to four per person. Reports differ on the venue’s capacity.',
    sources: ['nbc', 'outlook'],
  },
  {
    icon: '📊',
    title: 'BookMyShow analytics on AWS',
    level: 'reported',
    text: 'An AWS blog headlines an 80% cost saving from moving BookMyShow to an AWS data architecture. Search excerpts describe an analytics platform (data lake, warehouse, dashboards). Only the headline could be retrieved directly, and it says nothing verified about how seats are booked.',
    sources: ['awsBms'],
  },
  {
    icon: '🚌',
    title: 'redBus data flows (older)',
    level: 'reported',
    text: 'A search excerpt of a redBus engineering post says operator inventory was written to Cassandra and much of it served from Redis. The page itself could not be opened, it is several years old, and the current stack may be different.',
    sources: ['redbus'],
  },
];

export const NOT_PUBLIC = [
  'How either company holds a seat during payment, and for how long.',
  'The database, schema and sharding behind bookings today.',
  'Traffic volumes, server counts and per-component capacity.',
  'Waiting-room admission rules and anti-bot logic.',
];

export const ASSUMPTIONS = [
  { name: 'Requests per API server', value: '2,000 /s', level: 'model', note: 'Teaching number.' },
  { name: 'Searches per search node', value: '3,000 /s', level: 'model', note: 'Teaching number.' },
  { name: 'Seat-map reads per cache node', value: '50,000 /s', level: 'model', note: 'Teaching number. Overflow falls through to the database.' },
  { name: 'Hold operations per hold shard', value: '25,000 /s', level: 'model', note: 'Teaching number for multi-seat scripts.' },
  { name: 'Bookings per service instance', value: '500 /s', level: 'model', note: 'Teaching number.' },
  { name: 'Write transactions per database shard', value: '1,500 /s', level: 'model', note: 'Teaching number.' },
  { name: 'Payments per gateway integration', value: '300 /s', level: 'model', note: 'Stands in for a provider rate limit.' },
  { name: 'Tickets per worker', value: '400 /s', level: 'model', note: 'Teaching number.' },
  { name: 'Browse calls per user', value: '0.1 /s · 80% answered at the CDN', level: 'model', note: 'Teaching number.' },
  { name: 'Users on a seat map', value: '15%, refreshing every 4 s', level: 'model', note: 'With a waiting room, only admitted buyers (about 120 s each).' },
  { name: 'Seats per booking', value: '2.5 average', level: 'model', note: 'Teaching number.' },
  { name: 'Writes per successful booking', value: '3', level: 'model', note: 'Pending row, confirmation, outbox.' },
  { name: '“Seat taken” rate', value: '5% normal · up to 97% on the hot show', level: 'model', note: 'Grows with attempts per seat over a 60 s window.' },
  { name: 'Hold time shown in the labs', value: '8 minutes', level: 'model', note: 'A design choice. Real hold windows vary and are not published here.' },
  { name: 'Race-lab timings', value: '40 ms read→write · 1 ms in-memory claim', level: 'model', note: 'Illustrative, to make the interleaving visible.' },
];

export const GLOSSARY = [
  { term: 'Inventory', icon: '🪑', text: 'The things that can be sold exactly once: a seat for a show, or a seat for a leg of a bus trip.' },
  { term: 'Double booking', icon: '👯', text: 'Two confirmed tickets for the same inventory. The failure this whole design exists to prevent.' },
  { term: 'Race condition', icon: '🏁', text: 'A bug whose outcome depends on who gets there first, such as two requests both reading “available”.' },
  { term: 'Pessimistic locking', icon: '🔒', text: 'Lock the row first, then decide. Others wait. Safe and simple, expensive under contention.' },
  { term: 'Optimistic locking', icon: '🤞', text: 'Do not lock. Write only if nothing changed since you looked, and handle the “someone beat you” case.' },
  { term: 'TTL (time to live)', icon: '⏳', text: 'An expiry attached to data. The hold removes itself even if every server forgets about it.' },
  { term: 'Idempotency', icon: '🔁', text: 'Doing the same request twice has the effect of doing it once. Essential with retries and webhooks.' },
  { term: 'Webhook', icon: '🪝', text: 'The payment gateway calling your server to report a result. At-least-once, so expect repeats.' },
  { term: 'Saga', icon: '🧵', text: 'A long business action split into steps, each with a compensating step (release, refund) if a later one fails.' },
  { term: 'Transactional outbox', icon: '📤', text: 'Write the event into the same database transaction as the change, and publish it afterwards.' },
  { term: 'Hot key / hot partition', icon: '🔥', text: 'One item so popular that its single shard is overwhelmed while the others idle.' },
  { term: 'Admission control', icon: '🚪', text: 'Letting in only as much work as can be finished, and making the rest wait or fail fast.' },
  { term: 'Fencing token', icon: '🎟️', text: 'An ever-increasing number issued with a lock, so storage can reject a stale holder that woke up late.' },
  { term: 'Reconciliation', icon: '🧮', text: 'Comparing your records with the gateway’s or operator’s and fixing whatever does not match.' },
];

export const REQUIREMENTS = {
  functional: [
    'Search shows, events or bus trips by city, route and date',
    'View a live seat map with prices and categories',
    'Hold selected seats for a few minutes while paying',
    'Pay, receive a ticket, see booking history',
    'Cancel and refund according to policy',
    'Let cinemas, organisers and bus operators publish inventory',
  ],
  nonFunctional: [
    'A seat is never confirmed to two buyers (strong consistency on inventory)',
    'Browsing stays up even when booking is degraded',
    'A “seat taken” answer is fast and cheap',
    'Survive spikes of 100× normal traffic on a single event',
    'No money is lost: every debit ends in a ticket or a refund',
    'Fair access during sales, with bot resistance',
  ],
};

export const SCHEMA = [
  {
    title: 'Tables (PostgreSQL-style)',
    note: 'One database shard holds everything for a given show, so a booking never needs a cross-shard transaction.',
    code: `CREATE TABLE show (
  id          BIGINT PRIMARY KEY,
  venue_id    BIGINT NOT NULL,
  title_id    BIGINT NOT NULL,
  starts_at   TIMESTAMPTZ NOT NULL
);

CREATE TABLE booking (
  id               UUID PRIMARY KEY,
  show_id          BIGINT NOT NULL REFERENCES show(id),
  user_id          BIGINT NOT NULL,
  status           TEXT NOT NULL,   -- PENDING, CONFIRMED, FAILED,
                                    -- EXPIRED, CANCELLED, REFUNDING
  seat_ids         TEXT[] NOT NULL,
  amount_paise     BIGINT NOT NULL, -- money as integers, never floats
  expires_at       TIMESTAMPTZ NOT NULL,
  idempotency_key  TEXT NOT NULL,
  UNIQUE (user_id, idempotency_key)
);
CREATE INDEX ON booking (expires_at) WHERE status = 'PENDING';

-- One row per SOLD seat. This key is the last line of defence.
CREATE TABLE sold_seat (
  show_id     BIGINT NOT NULL,
  seat_id     TEXT   NOT NULL,
  booking_id  UUID   NOT NULL REFERENCES booking(id),
  PRIMARY KEY (show_id, seat_id)
);

CREATE TABLE payment_event (event_id TEXT PRIMARY KEY, received_at TIMESTAMPTZ);
CREATE TABLE outbox (id BIGSERIAL PRIMARY KEY, topic TEXT, payload JSONB, sent_at TIMESTAMPTZ);`,
  },
  {
    title: 'Confirming a payment',
    note: 'Run by the webhook handler after verifying the signature. Any step that matches nothing means: roll back, then refund or ignore.',
    code: `BEGIN;

-- seen this webhook before?  0 rows inserted → stop, reply 200
INSERT INTO payment_event VALUES (:event_id, now())
  ON CONFLICT DO NOTHING;

-- still ours to confirm?  0 rows updated → too late, refund
UPDATE booking SET status = 'CONFIRMED'
 WHERE id = :booking_id AND status = 'PENDING' AND expires_at > now();

-- primary-key violation → someone else owns a seat, roll back and refund
INSERT INTO sold_seat (show_id, seat_id, booking_id)
SELECT show_id, unnest(seat_ids), id FROM booking WHERE id = :booking_id;

INSERT INTO outbox (topic, payload)
VALUES ('booking.confirmed', jsonb_build_object('id', :booking_id));

COMMIT;`,
  },
  {
    title: 'Holding several seats, all or nothing (Redis Lua)',
    note: 'A script runs atomically. The {show42} hash tag keeps one show’s keys on one node, which is also why a hot show cannot be split.',
    code: `-- KEYS: seat:{show42}:C4, seat:{show42}:C5 ...
-- ARGV: 1 = buyer's random token, 2 = hold time in ms
for _, key in ipairs(KEYS) do
  if redis.call('exists', key) == 1 then
    return 0                       -- held or SOLD by someone else
  end
end
for _, key in ipairs(KEYS) do
  redis.call('set', key, ARGV[1], 'PX', ARGV[2])
end
return 1`,
  },
  {
    title: 'Expiring abandoned bookings',
    note: 'SKIP LOCKED lets several sweepers share the queue of expired rows without waiting on each other.',
    code: `UPDATE booking SET status = 'EXPIRED'
 WHERE id IN (
   SELECT id FROM booking
    WHERE status = 'PENDING' AND expires_at < now()
    ORDER BY expires_at
    LIMIT 500
    FOR UPDATE SKIP LOCKED
 );`,
  },
];

export const APIS = [
  { method: 'GET', path: '/v1/search?city=&q=&date=', note: 'Cached, eventually consistent.', codes: '200' },
  { method: 'GET', path: '/v1/shows/{showId}/seats?since={version}', note: 'Layout is static; this returns only availability changes.', codes: '200 · 304' },
  { method: 'POST', path: '/v1/shows/{showId}/holds', note: 'Body: seat ids. Needs an Idempotency-Key (and a queue token during sales).', codes: '201 held · 409 seat taken · 429 wait' },
  { method: 'POST', path: '/v1/bookings', note: 'Body: hold id. Creates PENDING booking and a payment order.', codes: '201 · 410 hold expired' },
  { method: 'POST', path: '/v1/webhooks/payments', note: 'Called by the gateway. Verify the signature, de-duplicate by event id.', codes: '200 (even for repeats)' },
  { method: 'GET', path: '/v1/bookings/{id}', note: 'What the app polls after payment. Never trust the redirect alone.', codes: '200' },
  { method: 'POST', path: '/v1/bookings/{id}/cancel', note: 'Applies the show’s or operator’s policy, then refunds.', codes: '200 · 409 too late' },
];

export const COMPARE = [
  { what: 'What is sold', movie: 'A seat for one show', bus: 'A seat for a stretch of one trip' },
  { what: 'Uniqueness rule', movie: 'PRIMARY KEY (show_id, seat_id)', bus: 'PRIMARY KEY (trip_id, seat_no, leg_no), one row per leg' },
  { what: 'Search', movie: 'City → title → venue → show time', bus: 'From → to → date, with boarding and dropping points' },
  { what: 'Who owns supply', movie: 'Cinemas and event organisers', bus: 'Many bus operators, who may also sell the same seats elsewhere' },
  { what: 'Hardest problem', movie: 'One blockbuster or concert gets nearly all the traffic', bus: 'Keeping inventory in step with each operator’s system' },
  { what: 'Traffic shape', movie: 'Violent spikes at release and sale times', bus: 'Spread over many trips, peaking before holidays' },
  { what: 'Extra rules', movie: 'Seat categories, no single-seat gaps, snacks', bus: 'Berth types, who may sit beside whom, live tracking' },
];
