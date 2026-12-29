export default {
  problems: {
    'url-shortener': [
      ['Why is a counter plus base62 encoding preferred over hashing the URL for short codes?', ['Hashes are slower', 'No collisions to resolve and codes are short and unique by construction', 'Base62 is encrypted', 'Counters need no storage'], 1, 'Hash truncation collides; a unique counter does not. Use ranges per server to avoid a hot counter.'],
      ['Which HTTP status is best for a redirect that analytics must keep seeing?', ['301 permanent', '302/307 temporary', '200', '404'], 1, 'Browsers cache 301s, so later clicks never reach you.'],
    ],
    'rate-limiter': [
      ['Where should a distributed rate limiter keep its counters?', ['In each server\'s memory', 'In a shared fast store such as Redis, updated atomically', 'In the client', 'In logs'], 1, 'Per-server counters multiply the allowed rate by the number of servers.'],
      ['What should the limiter do if its store is down?', ['Always block', 'Decide explicitly (usually fail open) and alert', 'Crash', 'Ignore'], 1, 'Pick fail-open or fail-closed on purpose per endpoint.'],
    ],
    'news-feed': [
      ['Hybrid fan-out means…', ['Push for everyone', 'Push to normal users\' followers and pull celebrity posts at read time', 'Pull only', 'Sharded push'], 1, 'It avoids millions of writes per celebrity post.'],
      ['What belongs in the cached feed list?', ['Full post bodies', 'Post IDs, hydrated from a post cache at read time', 'Images', 'User passwords'], 1, 'Small lists are cheap to update; hydrate on read.'],
    ],
    'notification-system': [
      ['How do you stop a retry from sending a push twice?', ['Do not retry', 'Deduplicate by a notification ID', 'Increase timeout', 'Send SMS'], 1, 'Check the ID before sending and record after.'],
      ['Why separate queues per channel?', ['Style', 'Different providers have different rate limits and failures', 'Legal', 'Storage'], 1, 'One slow provider must not block the others.'],
    ],
    typeahead: [
      ['Which structure serves prefix suggestions quickly?', ['Hash map of full words', 'A trie (or prefix index) with top-k per node', 'Linked list', 'Bloom filter'], 1, 'Pre-store top suggestions per prefix.'],
      ['How are suggestions typically updated?', ['In real time for every keystroke', 'Offline aggregation of query logs, refreshed periodically', 'By hand', 'Never'], 1, 'Updating online per query is too costly.'],
    ],
    'web-crawler': [
      ['What is the politeness requirement?', ['Crawl as fast as possible', 'Respect robots.txt and limit per-host request rate', 'Skip DNS', 'Use one thread'], 1, 'Avoid overloading sites and being blocked.'],
      ['How do you avoid re-crawling the same URL?', ['Ignore', 'Normalise URLs and keep a seen-set (e.g. Bloom filter)', 'Sort URLs', 'Use cookies'], 1, 'Dedupe at scale needs a compact structure.'],
    ],
    'distributed-cache': [
      ['Why use consistent hashing for cache nodes?', ['Encrypt keys', 'Adding or removing a node moves only a small share of keys', 'Faster hashing', 'Smaller keys'], 1, 'Avoids a mass cache miss on topology change.'],
      ['What eviction policy fits most caches?', ['FIFO only', 'LRU or LFU depending on access pattern', 'Random always', 'None'], 1, 'Evict the least valuable entries when memory is full.'],
    ],
    'kv-store': [
      ['With N=3, W=2, R=2, reads see the latest write because…', ['Luck', 'R + W > N makes read and write quorums overlap', 'Clocks', 'Hashing'], 1, 'At least one replica in the read set has the latest value.'],
      ['What resolves conflicting versions across replicas?', ['Nothing', 'Vector clocks or last-write-wins with a defined policy', 'Locks only', 'Sorting'], 1, 'The policy depends on the data semantics.'],
    ],
    'message-queue': [
      ['How does a queue achieve durability?', ['Memory only', 'Append messages to a replicated log before acknowledging', 'Logging errors', 'Retries only'], 1, 'Persist and replicate before the producer sees success.'],
      ['When does a message get redelivered?', ['Never', 'If the consumer does not acknowledge within the visibility timeout', 'On success', 'Every minute'], 1, 'Ack after processing, not before.'],
    ],
    'id-generator': [
      ['What does a Snowflake-style ID include?', ['Random bytes only', 'Timestamp, machine ID and sequence', 'A hash of content', 'A UUID string'], 1, 'Time-ordered, unique, 64-bit, no central coordinator.'],
      ['Why are time-ordered IDs good as primary keys?', ['Prettier', 'Inserts append to the end of the index, improving locality', 'Smaller', 'Random access'], 1, 'Random UUIDs scatter inserts across the B-tree.'],
    ],
    'proximity-search': [
      ['Why not run WHERE distance < r over every row?', ['SQL cannot', 'It scans everything; spatial indexes narrow candidates first', 'Floats', 'Locking'], 1, 'Use geohash/quadtree to prune.'],
      ['A point is near a geohash cell border. What must you do?', ['Ignore', 'Also search neighbouring cells', 'Use a longer hash only', 'Fail'], 1, 'Nearby points can fall in adjacent cells.'],
    ],
    leaderboard: [
      ['Which Redis structure suits a leaderboard?', ['List', 'Sorted set (ZADD, ZREVRANGE, ZRANK)', 'Hash', 'Set'], 1, 'Scores are ordered with O(log n) updates.'],
      ['How do you scale a global leaderboard beyond one node?', ['Impossible', 'Shard by score range or user and merge top-k', 'Random', 'Cache only'], 1, 'Merge partial top-k lists.'],
    ],
    'file-sync': [
      ['Why split files into chunks for sync?', ['Style', 'Upload only the changed chunks and dedupe identical ones', 'Encrypt', 'Rename'], 1, 'Content-hash chunks enable delta sync.'],
      ['What happens when two devices edit the same file offline?', ['Last one wins silently', 'Detect via versions and create a conflict copy or merge', 'Delete both', 'Block'], 1, 'Never lose data silently.'],
    ],
    'collaborative-docs': [
      ['Operational transformation and CRDTs both aim to…', ['Compress text', 'Converge all replicas despite concurrent edits', 'Encrypt', 'Lock the doc'], 1, 'Edits commute or are transformed.'],
      ['Why use WebSockets for collaborative editing?', ['Cheaper', 'Low-latency bidirectional updates', 'Caching', 'SEO'], 1, 'Edits and cursors must be pushed instantly.'],
    ],
    'metrics-monitoring': [
      ['Why use a time-series database for metrics?', ['SQL is banned', 'Optimised for append-heavy writes and time-range aggregation', 'Joins', 'Transactions'], 1, 'Also supports downsampling and retention.'],
      ['Pull vs push collection?', ['No difference', 'Pull scrapes targets; push suits short-lived jobs', 'Push is always better', 'Pull needs agents'], 1, 'Both are valid with trade-offs.'],
    ],
    'job-scheduler': [
      ['How do you prevent two workers running the same job?', ['Hope', 'Lease/lock with expiry or an atomic claim', 'Random delay', 'More workers'], 1, 'Claim atomically in the store.'],
      ['A worker dies mid-job. What recovers it?', ['Nothing', 'The lease expires and another worker retries (idempotent jobs)', 'Manual restart', 'Alert only'], 1, 'Jobs must be safe to re-run.'],
    ],
    'ad-click-aggregation': [
      ['Why is exactly-once counting hard?', ['Not hard', 'Duplicate and late events arrive; need dedup and event-time windows', 'Disk', 'DNS'], 1, 'Use event IDs and watermarks.'],
      ['What do tumbling windows compute?', ['Per-event values', 'Aggregates over fixed, non-overlapping time buckets', 'Sessions', 'Joins'], 1, 'E.g. clicks per minute.'],
    ],
    'hotel-reservation': [
      ['How do you prevent double booking of the last room?', ['Hope', 'Transaction with a unique constraint or row lock on inventory', 'Cache', 'Retry'], 1, 'The database must arbitrate.'],
      ['What is a hold (reservation timeout) for?', ['Marketing', 'Temporarily reserve inventory while payment completes, then release', 'Reports', 'Search'], 1, 'Expire holds to free stock.'],
    ],
    'ecommerce-checkout': [
      ['Why use an idempotency key on payment?', ['Speed', 'A retried request does not charge twice', 'Tax', 'Logs'], 1, 'Network timeouts cause duplicate submissions.'],
      ['Order, payment and inventory span services. Which pattern fits?', ['Single DB transaction across all', 'A saga with compensations', 'Shared memory', 'Cron'], 1, 'Each step has a compensating action.'],
    ],
    'food-delivery': [
      ['What matching signal is central to assigning couriers?', ['Alphabetical', 'Proximity and availability, often with batching', 'Random', 'Age'], 1, 'Use geospatial index plus ETA.'],
      ['Why stream driver location through a message bus?', ['Style', 'Decouple high-rate updates from consumers like ETA and tracking', 'Cost', 'Legal'], 1, 'Many consumers need the same updates.'],
    ],
    'video-conferencing': [
      ['Why use an SFU rather than full mesh for large calls?', ['Prettier', 'Each client sends one stream and the server forwards, saving upstream bandwidth', 'Encryption', 'DNS'], 1, 'Mesh needs N-1 uploads per client.'],
      ['Which transport is typical for real-time media?', ['TCP', 'UDP via WebRTC (SRTP)', 'FTP', 'SMTP'], 1, 'Late packets are useless, so retransmitting is not worth the delay.'],
    ],
    'stock-exchange': [
      ['What ensures fairness in an order book?', ['Random matching', 'Price-time priority matching in a deterministic engine', 'Highest bidder always', 'Manual review'], 1, 'Better price first, then earliest.'],
      ['Why is the matching engine often single-threaded per symbol?', ['Laziness', 'Deterministic ordering and no lock contention', 'Cost', 'Legacy'], 1, 'Sequencing gives replayable, fair results.'],
    ],
  },
  lld: {
    'parking-lot': [
      ['Where should pricing logic live?', ['Inside Spot', 'In a separate strategy so rules can change independently', 'In the main method', 'In Vehicle'], 1, 'Open/closed and easy tests.'],
      ['How to prevent two cars taking the same spot concurrently?', ['Hope', 'Make allocation atomic (lock or compare-and-set)', 'Bigger lot', 'Retry'], 1, 'Shared state needs synchronisation.'],
    ],
    elevator: [
      ['Which model suits elevator behaviour?', ['Boolean flags', 'A state machine (idle, moving up/down, doors open)', 'A single loop', 'Random'], 1, 'Explicit states avoid illegal transitions.'],
      ['The scheduling policy should be…', ['Hard-coded', 'A swappable strategy (e.g. SCAN, nearest car)', 'In the UI', 'Random'], 1, 'Policies change; keep them behind an interface.'],
    ],
    'tic-tac-toe': [
      ['How can you check a win in O(1) per move?', ['Scan the board', 'Maintain row, column and diagonal counters', 'Recursion', 'Sort'], 1, 'Update counts on each move.'],
      ['Where does the "whose turn" rule belong?', ['UI', 'The Game, which rejects out-of-turn or occupied moves', 'Board cell', 'Player name'], 1, 'The game owns rules.'],
    ],
    chess: [
      ['How should piece movement be modelled?', ['One giant switch', 'Polymorphism: each piece type implements its own move rule', 'Strings', 'Arrays only'], 1, 'Subclasses or strategies per piece.'],
      ['Why validate that a move does not leave your own king in check?', ['Cosmetic', 'It is a rule of the game and filters otherwise legal moves', 'Speed', 'Scoring'], 1, 'Pseudo-legal moves must be filtered.'],
    ],
    bookmyshow: [
      ['How do you stop two users booking one seat?', ['Trust UI', 'Atomically lock/hold the seat with expiry and confirm on payment', 'Cache', 'Sort'], 1, 'Check-and-set in the store.'],
      ['What happens if payment never completes?', ['Seat stays blocked forever', 'The hold expires and the seat is released', 'Refund', 'Nothing'], 1, 'Time-boxed holds.'],
    ],
    splitwise: [
      ['How do you simplify debts among many people?', ['Keep all edges', 'Compute net balances and match debtors to creditors', 'Random', 'Sort names'], 1, 'Fewer transactions settle everyone.'],
      ['Why store money as integer minor units (paise/cents)?', ['Smaller', 'Avoid floating-point rounding errors', 'Fast', 'Legal'], 1, 'Splits must add up exactly.'],
    ],
    'vending-machine': [
      ['Which pattern fits vending machine behaviour?', ['Singleton', 'State pattern (idle, has money, dispensing)', 'Visitor', 'Builder'], 1, 'Behaviour varies by state.'],
      ['Insert coin in the dispensing state should…', ['Accept', 'Be rejected or queued as defined by that state', 'Crash', 'Reset'], 1, 'Each state defines valid actions.'],
    ],
    atm: [
      ['Which pattern suits dispensing notes with limited denominations?', ['Chain of responsibility over denominations', 'Singleton', 'Observer', 'Proxy'], 0, 'Each handler gives its largest fitting notes then passes on.'],
      ['Why make withdrawal atomic?', ['Style', 'Balance check and debit must not interleave with other operations', 'UI', 'Logs'], 1, 'Prevent overdraft races.'],
    ],
    logger: [
      ['Where do log destinations (console, file) fit?', ['Hard-coded', 'Behind an appender/sink interface so they are pluggable', 'In Logger', 'In config only'], 1, 'Open/closed for new sinks.'],
      ['Why does a level filter matter?', ['Prettier', 'Avoid cost and noise of low-priority messages in production', 'Legal', 'Ordering'], 1, 'Check the level before formatting.'],
    ],
    'lru-cache': [
      ['Which gives O(1) for get and put?', ['Array scan', 'Hash map + doubly linked list', 'Heap', 'Tree'], 1, 'List tracks recency, map finds nodes.'],
      ['When capacity is exceeded you evict…', ['The newest', 'The least recently used item (list tail)', 'Random', 'The largest'], 1, 'Definition of LRU.'],
    ],
    'rate-limiter-lld': [
      ['Token bucket refill is best computed…', ['By a timer thread per user', 'Lazily from elapsed time on each request', 'Never', 'Daily'], 1, 'No background work needed.'],
      ['Which design keeps algorithms swappable?', ['If/else chain', 'A RateLimiter interface with token-bucket and window implementations', 'Global variable', 'Inheritance of User'], 1, 'Strategy pattern.'],
    ],
    'file-system': [
      ['Which pattern models files and directories uniformly?', ['Composite', 'Singleton', 'Factory', 'Decorator'], 0, 'Directories contain nodes that may be files or directories.'],
      ['Computing a directory size is naturally…', ['Iterative only', 'Recursive over children', 'Impossible', 'Constant time always'], 1, 'Sum child sizes.'],
    ],
    pubsub: [
      ['A slow subscriber should not…', ['Receive messages', 'Block the publisher or other subscribers', 'Unsubscribe', 'Be logged'], 1, 'Isolate delivery per subscriber.'],
      ['What does unsubscribing during dispatch risk?', ['Nothing', 'Mutating the list while iterating; iterate over a copy', 'Deadlock only', 'Memory only'], 1, 'Snapshot subscribers before dispatch.'],
    ],
    'bounded-queue': [
      ['When the queue is full a producer should…', ['Drop silently', 'Wait (or be rejected) until space is available', 'Crash', 'Grow forever'], 1, 'Bounded queues create backpressure.'],
      ['Why use a loop rather than if when waiting on a condition?', ['Style', 'Guard against spurious wake-ups and races', 'Speed', 'Memory'], 1, 'Re-check the condition after waking.'],
    ],
    'concurrency-limiter': [
      ['A limiter with max 3 should…', ['Run all', 'Start at most 3 tasks, starting the next as one finishes', 'Run serially', 'Drop extras'], 1, 'Queue waiting tasks.'],
      ['The slot must be released…', ['Only on success', 'In a finally path so failures free it too', 'Never', 'After a delay'], 1, 'Otherwise errors leak capacity.'],
    ],
    'async-mutex': [
      ['What does an async mutex guarantee?', ['Parallel runs', 'Critical sections run one at a time even across awaits', 'Speed', 'Ordering of I/O'], 1, 'JS is single-threaded but interleaves at await.'],
      ['Lock release should happen…', ['Never', 'In finally so exceptions release the lock', 'On timeout only', 'By GC'], 1, 'A leaked lock deadlocks everyone.'],
    ],
    srp: [
      ['Which class has too many responsibilities?', ['Invoice that calculates, prints and emails', 'Money value object', 'Logger interface', 'Pure function'], 0, 'Multiple reasons to change.'],
      ['The usual fix is to…', ['Add comments', 'Extract each responsibility into its own collaborator', 'Make it static', 'Add flags'], 1, 'Compose small focused classes.'],
    ],
    ocp: [
      ['Adding a new payment type should require…', ['Editing a big switch', 'Adding a new implementation of an interface', 'Renaming', 'Rewriting'], 1, 'Extend without modifying.'],
      ['A growing if/else on type is a smell for…', ['Nothing', 'Polymorphism or strategy', 'Globals', 'Threads'], 1, 'Replace conditional with polymorphism.'],
    ],
    lsp: [
      ['A subclass throws for an inherited method. This violates…', ['SRP', 'Liskov substitution', 'DIP', 'ISP'], 1, 'Subtypes must be usable wherever the base is.'],
      ['Square extends Rectangle breaks LSP because…', ['Squares are bigger', 'Setting width independently changes expected behaviour', 'Naming', 'Memory'], 1, 'Behavioural contracts differ.'],
    ],
    isp: [
      ['A Robot class forced to implement eat() violates…', ['SRP', 'Interface segregation', 'OCP', 'LSP'], 1, 'Clients should not depend on methods they do not use.'],
      ['The fix is to…', ['Throw errors', 'Split into smaller role interfaces', 'Add flags', 'Remove tests'], 1, 'Many specific interfaces beat one fat one.'],
    ],
    dip: [
      ['High-level modules should depend on…', ['Concrete classes', 'Abstractions', 'Databases', 'Frameworks'], 1, 'Both sides depend on an interface.'],
      ['Benefit for testing?', ['None', 'Inject fakes instead of real databases or clocks', 'Faster build', 'Smaller code'], 1, 'Dependencies are replaceable.'],
    ],
  },
};
