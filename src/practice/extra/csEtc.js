export default {
  behavioral: {
    star: [
      ['Which part of STAR should get the most time?', ['Situation', 'Action (what you did) and Result', 'Task', 'All equal'], 1, 'Interviewers assess your behaviour and impact, so keep context short.'],
      ['Which phrasing is strongest?', ['We handled it', 'I proposed X, built Y and cut latency 40%', 'The team did well', 'It was fine'], 1, 'Use "I" for your own actions and quantify results.'],
    ],
    'story-bank': [
      ['Why prepare 5–7 versatile stories?', ['To memorise scripts', 'Each can be adapted to several question themes', 'Companies ask the same question', 'To fill time'], 1, 'Map stories to themes like conflict, failure and leadership.'],
      ['A good story has…', ['Only success', 'Stakes, your specific actions, a measurable outcome and a lesson', 'Many names', 'Jargon'], 1, 'Depth beats breadth.'],
    ],
    conflict: [
      ['Best way to describe a disagreement with a teammate?', ['Blame them', 'Show you sought to understand, used data and committed to the outcome', 'Say it never happens', 'Say you won'], 1, 'Interviewers look for empathy and resolution.'],
      ['What if the decision went against you?', ['Complain', 'Disagree and commit, then support the decision', 'Quit', 'Ignore it'], 1, 'Shows maturity.'],
    ],
    failure: [
      ['What makes a failure story credible?', ['A fake weakness', 'A real mistake, ownership, what you changed afterwards', 'Blaming others', 'No detail'], 1, 'Ownership and learning are the point.'],
      ['Which should you avoid?', ['A resolved real error', 'Humble-brags like "I work too hard"', 'Metrics', 'Lessons'], 1, 'Evasive answers reduce trust.'],
    ],
    leadership: [
      ['Leadership without authority is shown by…', ['Titles', 'Influencing through clarity, data and helping others succeed', 'Escalating', 'Doing it all yourself'], 1, 'Impact through others.'],
      ['Which is a strong leadership signal?', ['Taking credit', 'Mentoring, unblocking and raising the team\'s bar', 'Working alone', 'Avoiding conflict'], 1, 'Multiplier behaviour.'],
    ],
    ambiguity: [
      ['Facing an unclear project, first you should…', ['Wait for instructions', 'Clarify goals and constraints, then make assumptions explicit and iterate', 'Build everything', 'Escalate'], 1, 'Show structured progress under uncertainty.'],
      ['Why state assumptions aloud?', ['Filler', 'They can be checked and corrected cheaply', 'Rules', 'Politeness'], 1, 'Reduces rework.'],
    ],
    'amazon-principles': [
      ['"Customer Obsession" stories should show…', ['Internal politics', 'Working backwards from customer needs and outcomes', 'Cost cutting', 'Speed only'], 1, 'Tie action to customer impact.'],
      ['"Ownership" means…', ['Doing only your job', 'Acting beyond your scope for long-term results and not saying "that is not my job"', 'Hoarding work', 'Avoiding risks'], 1, 'Own outcomes end to end.'],
    ],
    'questions-to-ask': [
      ['Which question shows insight?', ['What is the salary?', 'How do you measure success for this role in 6 months?', 'Do you have a gym?', 'Can I leave early?'], 1, 'Ask about impact, team and challenges.'],
      ['Why prepare questions?', ['Required', 'It signals interest and lets you evaluate the team', 'To end quickly', 'To argue'], 1, 'Interviews are two-way.'],
    ],
  },
  cs: {
    'process-thread': [
      ['Threads in one process share…', ['Nothing', 'Heap memory and open files; each has its own stack', 'Stacks', 'Registers'], 1, 'Sharing makes threads cheap but needs synchronisation.'],
      ['A process crash usually affects…', ['Other processes', 'Only that process (isolated address space)', 'The kernel', 'The disk'], 1, 'A thread crash can take down the whole process.'],
    ],
    deadlock: [
      ['Which is NOT a Coffman condition for deadlock?', ['Mutual exclusion', 'Preemption', 'Hold and wait', 'Circular wait'], 1, 'No preemption is required; preemption breaks deadlock.'],
      ['Lock ordering prevents deadlock by removing…', ['Mutual exclusion', 'Circular wait', 'Hold and wait', 'All locks'], 1, 'A global order means cycles cannot form.'],
    ],
    memory: [
      ['What does virtual memory give each process?', ['Physical addresses', 'Its own address space, mapped to physical pages', 'More RAM', 'Faster disk'], 1, 'Isolation and the ability to swap.'],
      ['A page fault means…', ['Crash always', 'The page is not in RAM and must be loaded or allocated', 'Disk full', 'Bad pointer always'], 1, 'The OS handles it transparently when valid.'],
    ],
    'scheduling-io': [
      ['Why does blocking I/O waste a thread?', ['It does not', 'The thread sleeps while holding resources and cannot run other work', 'It uses CPU', 'It is faster'], 1, 'Async I/O multiplexes many operations.'],
      ['epoll/kqueue let a server…', ['Encrypt', 'Watch many sockets efficiently with one thread', 'Cache', 'Fork'], 1, 'The basis of event-driven servers.'],
    ],
    'filesystem-io': [
      ['Why can fsync be slow but necessary?', ['Cosmetic', 'It forces data to stable storage for durability', 'It compresses', 'It encrypts'], 1, 'Without it, a crash can lose acknowledged writes.'],
      ['Sequential I/O vs random I/O on disk?', ['Same', 'Sequential is much faster, so logs append sequentially', 'Random is faster', 'Depends on colour'], 1, 'Databases use append-only logs for this reason.'],
    ],
    'url-to-page': [
      ['What happens first when you type a URL?', ['TLS', 'DNS resolution (after cache checks)', 'HTML parse', 'CSS'], 1, 'Then TCP, TLS, HTTP, render.'],
      ['Which step can be skipped on repeat visits?', ['Nothing', 'DNS and sometimes the whole request via caches', 'TCP always', 'Rendering'], 1, 'Browser, OS and HTTP caches.'],
    ],
    'tcp-udp': [
      ['Why does DNS usually use UDP?', ['Reliability', 'Small queries, low overhead, with retries on loss', 'Encryption', 'Ordering'], 1, 'A single round trip is enough.'],
      ['TCP provides…', ['No guarantees', 'Reliable, ordered byte streams with congestion control', 'Lower latency always', 'Broadcasts'], 1, 'At the cost of handshakes and head-of-line blocking.'],
    ],
    'http-evolution': [
      ['What problem does HTTP/2 multiplexing solve?', ['TLS', 'Many requests sharing one connection without HTTP/1.1 queuing', 'DNS', 'Cookies'], 1, 'But TCP head-of-line blocking remains until HTTP/3.'],
      ['Keep-alive helps by…', ['Encrypting', 'Reusing a connection for multiple requests', 'Caching', 'Compressing'], 1, 'Avoids repeated handshakes.'],
    ],
    tls: [
      ['In the TLS handshake the server proves identity with…', ['A password', 'A certificate chaining to a trusted CA', 'A cookie', 'An IP'], 1, 'The client verifies the chain and hostname.'],
      ['Why use symmetric keys after the handshake?', ['Law', 'They are much faster than asymmetric crypto for bulk data', 'Smaller', 'Required by HTTP'], 1, 'Asymmetric crypto sets up the shared key.'],
    ],
    dns: [
      ['What is the typical resolution chain?', ['Client → root only', 'Stub resolver → recursive resolver → root → TLD → authoritative', 'Client → CDN', 'Client → DB'], 1, 'Each answer is cached according to TTL.'],
      ['Why can DNS changes take time to propagate?', ['Magic', 'Caches honour the old TTL', 'Slow servers', 'Firewalls'], 1, 'Lower TTL before changes.'],
    ],
    'load-balancing-l4-l7': [
      ['An L4 load balancer routes by…', ['URL path', 'IP and port (TCP/UDP)', 'Cookie', 'Header'], 1, 'Faster, but cannot inspect HTTP.'],
      ['Need path-based routing and TLS termination? Use…', ['L4', 'L7', 'DNS only', 'NAT'], 1, 'L7 understands HTTP.'],
    ],
    'websockets-sse': [
      ['Server-Sent Events are…', ['Bidirectional', 'One-way server to client over HTTP with auto-reconnect', 'UDP', 'Binary only'], 1, 'Simpler than WebSockets for feeds.'],
      ['Choose WebSockets when…', ['Only server pushes', 'You need low-latency two-way messaging', 'Static files', 'Batch'], 1, 'Chat, games, collaboration.'],
    ],
    'btree-index': [
      ['Why are B-trees good for disk?', ['Binary', 'High fan-out keeps the tree shallow, so few page reads per lookup', 'Compression', 'No sorting'], 1, 'Each node is a disk page.'],
      ['Range queries on a B-tree are efficient because…', ['Hashing', 'Keys are sorted and leaves are linked', 'Random layout', 'Caching'], 1, 'Scan leaves in order.'],
    ],
    'lsm-vs-btree': [
      ['LSM trees favour…', ['Read-heavy random updates', 'Write-heavy workloads via sequential appends and compaction', 'Transactions only', 'Small data'], 1, 'Writes go to a memtable then sorted files.'],
      ['The cost of LSM trees is…', ['Slow writes', 'Read amplification and compaction overhead', 'No durability', 'No sorting'], 1, 'Bloom filters reduce read cost.'],
    ],
    'transactions-acid': [
      ['Which ACID property protects against a crash after commit?', ['Atomicity', 'Durability', 'Isolation', 'Consistency'], 1, 'The WAL is flushed before commit returns.'],
      ['A transfer debits A but crashes before crediting B. Atomicity ensures…', ['Money lost', 'The debit is rolled back', 'Double credit', 'Nothing'], 1, 'All or nothing.'],
    ],
    'query-planning': [
      ['What does EXPLAIN show?', ['Results', 'The chosen execution plan: scans, joins, index use and estimated cost', 'Locks', 'Users'], 1, 'Use it to find full scans.'],
      ['Stale table statistics can cause…', ['Nothing', 'The planner to choose a bad plan', 'Deadlocks', 'Crashes'], 1, 'Run ANALYZE.'],
    ],
    normalisation: [
      ['Normalisation primarily reduces…', ['Joins', 'Redundancy and update anomalies', 'Indexes', 'Security'], 1, 'One fact stored in one place.'],
      ['When might you denormalise?', ['Always', 'To avoid costly joins for read-heavy access, accepting duplication', 'Never', 'For writes only'], 1, 'A deliberate trade-off.'],
    ],
    'replication-consistency': [
      ['Synchronous replication trades…', ['Safety for speed', 'Write latency for no data loss on failover', 'Nothing', 'Reads for writes'], 1, 'The commit waits for a replica.'],
      ['Reading from an async replica can show…', ['Fresh data always', 'Stale data due to lag', 'Errors always', 'Deleted indexes'], 1, 'Use primary for read-your-writes.'],
    ],
    'race-conditions': [
      ['What fixes a check-then-act race on a counter?', ['Sleep', 'An atomic operation or lock', 'More threads', 'Logging'], 1, 'Make the read-modify-write indivisible.'],
      ['Which is a data race?', ['Two threads reading', 'Two threads accessing the same memory, one writing, without synchronisation', 'Two processes', 'Sequential writes'], 1, 'Behaviour is undefined without ordering.'],
    ],
    'locks-memory-model': [
      ['Why can another thread see a stale value without synchronisation?', ['Never', 'CPU caches and reordering lack happens-before guarantees', 'Disk', 'Network'], 1, 'Locks and volatile provide visibility.'],
      ['Mutex vs spinlock?', ['Same', 'Spinlock busy-waits (short waits); mutex sleeps the thread', 'Mutex busy-waits', 'Spinlock sleeps'], 1, 'Spin only for very short critical sections.'],
    ],
    'distributed-locks': [
      ['Why can a lease-based lock still fail?', ['It cannot', 'A paused client may act after its lease expired', 'Redis is slow', 'TTL too long'], 1, 'Use fencing tokens at the resource.'],
      ['A fencing token is…', ['A password', 'A monotonically increasing number the resource uses to reject stale holders', 'A hash', 'A timeout'], 1, 'Older tokens are refused.'],
    ],
    'async-patterns': [
      ['Event loop vs threads?', ['Same', 'One thread handles many I/O tasks without blocking; threads run in parallel', 'Threads cannot block', 'Loops are slower always'], 1, 'Choose by workload: I/O vs CPU.'],
      ['What goes wrong with unbounded concurrency?', ['Nothing', 'Resource exhaustion; use a limit or queue', 'Faster', 'Ordering'], 1, 'Apply backpressure.'],
    ],
    'rest-design': [
      ['Which URL follows REST naming?', ['/getUser?id=1', '/users/1', '/doUser', '/user_get'], 1, 'Nouns for resources, verbs via HTTP methods.'],
      ['Correct status for a created resource?', ['200', '201 Created', '204', '302'], 1, 'Return Location of the new resource.'],
    ],
    'api-idempotency-auth': [
      ['Which method should be safe and idempotent?', ['POST', 'GET', 'PATCH', 'DELETE only'], 1, 'GET must not change state.'],
      ['401 vs 403?', ['Same', '401 not authenticated; 403 authenticated but not allowed', '401 forbidden', '403 unknown user'], 1, 'Use them precisely.'],
    ],
    'api-pagination-caching': [
      ['An ETag allows…', ['Encryption', 'Conditional requests: 304 Not Modified when unchanged', 'Pagination', 'Compression'], 1, 'Saves bandwidth.'],
      ['Cache-Control: private means…', ['Public caches may store', 'Only the user\'s browser may cache it', 'Never cache', 'Encrypted'], 1, 'Personalised responses must not sit in shared caches.'],
    ],
  },
  frontend: {
    'frontend-design-framework': [
      ['A good first step in a frontend system design interview?', ['Pick a framework', 'Clarify requirements, users, devices and performance targets', 'Draw components', 'Write code'], 1, 'Requirements drive architecture.'],
      ['Which is part of the framework (RADIO)?', ['Rendering approach, API design, data model, optimisations', 'Only CSS', 'Only tests', 'Only deployment'], 0, 'Cover architecture, data, interface and optimisation.'],
    ],
    'rendering-pipeline': [
      ['Order of the browser rendering pipeline?', ['Paint, layout, DOM', 'DOM/CSSOM → render tree → layout → paint → composite', 'Layout, DOM, paint', 'Composite, DOM'], 1, 'Changes trigger parts of the pipeline.'],
      ['Which causes layout (reflow)?', ['Changing opacity', 'Changing an element\'s width', 'Changing transform', 'Changing colour'], 1, 'Geometry changes recompute layout.'],
    ],
    'react-rendering': [
      ['When does a React component re-render?', ['Never', 'When its state, props or parent changes', 'Every second', 'On scroll'], 1, 'Memoisation can skip unnecessary renders.'],
      ['What are keys in lists for?', ['Style', 'Stable identity so React reconciles items correctly', 'Security', 'Sorting'], 1, 'Use stable IDs, not indexes, for dynamic lists.'],
    ],
    'frontend-state-data': [
      ['Server state (fetched data) is best managed with…', ['Local component state only', 'A data-fetching/cache layer handling loading, errors and invalidation', 'Cookies', 'Globals'], 1, 'Tools like React Query model this.'],
      ['Why avoid putting everything in global state?', ['Speed', 'Unnecessary coupling and re-renders; keep state close to where it is used', 'Syntax', 'Security'], 1, 'Lift state only as far as needed.'],
    ],
    'web-performance': [
      ['What does LCP measure?', ['Input delay', 'When the largest content element becomes visible', 'Layout shift', 'Bundle size'], 1, 'A core loading metric.'],
      ['A quick win for a slow initial load?', ['More JS', 'Code-split, compress and cache assets, lazy-load below-the-fold', 'Bigger images', 'Inline everything'], 1, 'Ship less on the critical path.'],
    ],
    'design-news-feed-ui': [
      ['Efficient rendering of thousands of feed items uses…', ['Render all', 'Virtualised lists rendering only visible items', 'Pagination only', 'Tables'], 1, 'Windowing keeps the DOM small.'],
      ['Infinite scroll should trigger loading with…', ['Scroll polling', 'IntersectionObserver on a sentinel', 'Timers', 'Redirects'], 1, 'Efficient and accessible.'],
    ],
    accessibility: [
      ['Which element should you use for a clickable action?', ['div with onClick', 'button', 'span', 'p'], 1, 'Native elements bring keyboard and screen-reader support.'],
      ['Why provide alt text on images?', ['SEO only', 'Screen readers describe the image to users who cannot see it', 'Speed', 'Style'], 1, 'Decorative images get empty alt.'],
    ],
    'frontend-security': [
      ['Storing tokens in localStorage risks…', ['Nothing', 'Theft via XSS since scripts can read it', 'CSRF only', 'Slowness'], 1, 'HttpOnly cookies avoid script access.'],
      ['Why avoid dangerouslySetInnerHTML with user content?', ['Speed', 'It can inject scripts (XSS) unless sanitised', 'Style', 'SEO'], 1, 'Sanitise or render as text.'],
    ],
    'browser-storage-offline': [
      ['A service worker enables…', ['Faster CPU', 'Offline support and custom caching via a network proxy in the browser', 'Cookies', 'DNS'], 1, 'Control fetch behaviour.'],
      ['Stale-while-revalidate means…', ['Never update', 'Serve cached content immediately and refresh it in the background', 'Always network', 'Delete cache'], 1, 'Fast and eventually fresh.'],
    ],
  },
  career: {
    'agile-scrum': [
      ['Who orders the product backlog in Scrum?', ['The Scrum Master', 'The developers', 'The Product Owner', 'The line manager'], 2, 'The Product Owner decides what is most valuable. The developers decide how much fits into a sprint.'],
      ['Which project suits Waterfall best?', ['A new consumer app with unknown demand', 'A fixed-scope project with legal requirements and expensive late changes', 'A web shop with weekly experiments', 'A support team with daily requests'], 1, 'Waterfall works when requirements are stable. The others need quick feedback or a continuous flow.'],
    ],
    'resume-deep-dive': [
      ['Best way to describe a project on a resume?', ['List technologies', 'Action plus measurable result, e.g. cut p95 latency from 800ms to 200ms', 'Responsibilities only', 'Adjectives'], 1, 'Be ready to defend every line.'],
      ['Interviewers pick a project to probe because…', ['Boredom', 'It reveals depth, trade-offs and your real contribution', 'Rules', 'Time'], 1, 'Know the why behind decisions.'],
    ],
    'interview-loop': [
      ['What is typically evaluated across the loop?', ['Only coding', 'Problem solving, design, communication and behaviour, often in separate rounds', 'Resume only', 'Luck'], 1, 'Each round feeds a hiring decision.'],
      ['After a bad round you should…', ['Give up', 'Reset and treat the next round independently', 'Argue', 'Skip'], 1, 'Rounds are usually scored independently.'],
    ],
    'offer-negotiation': [
      ['When should you discuss compensation expectations?', ['In the first minute always', 'Defer until you have an offer if possible, then negotiate with data', 'Never', 'By email only'], 1, 'Leverage is highest with an offer.'],
      ['Which is part of total compensation?', ['Base only', 'Base, bonus, equity, benefits and sign-on', 'Title', 'Commute'], 1, 'Compare the whole package.'],
    ],
    'study-strategy': [
      ['Which study method is most effective?', ['Rereading', 'Active recall and spaced repetition with practice problems', 'Highlighting', 'Passive videos'], 1, 'Retrieval strengthens memory.'],
      ['Mock interviews help because…', ['Fun', 'They practise communicating under pressure and reveal gaps', 'Required', 'Free'], 1, 'Speaking is a separate skill.'],
    ],
  },
  foundations: {
    'bloom-filter': [
      ['What happens as you add far more items than a Bloom filter was sized for?', ['Nothing', 'The false-positive rate rises', 'It deletes items', 'It becomes exact'], 1, 'Size for the expected count and error rate.'],
      ['A good use of a Bloom filter in a database?', ['Storing values', 'Skipping disk reads for keys that definitely are not present', 'Sorting', 'Encrypting'], 1, 'LSM trees use them per file.'],
    ],
    'count-min-hll': [
      ['HyperLogLog estimates…', ['Frequency of items', 'The number of distinct elements using tiny memory', 'Medians', 'Order'], 1, 'Cardinality with ~1% error.'],
      ['Count-Min Sketch errors are…', ['Under-counts', 'Over-counts only (never under)', 'Random', 'Zero'], 1, 'Collisions add to counters.'],
    ],
    'batch-vs-stream': [
      ['Stream processing is best when…', ['Results can wait a day', 'You need results within seconds of events arriving', 'Data is tiny', 'No ordering'], 1, 'Batch suits large periodic jobs.'],
      ['Lambda architecture combines…', ['Two languages', 'A batch layer and a speed layer', 'Two clouds', 'Two databases'], 1, 'Kappa uses streaming only.'],
    ],
    'object-storage': [
      ['Object storage is a good fit for…', ['Low-latency random updates', 'Large immutable blobs like images and backups', 'Transactions', 'Joins'], 1, 'Cheap, durable and scalable.'],
      ['How is an object updated?', ['In place', 'By writing a new version of the whole object', 'By appending a byte', 'By locking'], 1, 'Objects are immutable.'],
    ],
    'containers-k8s': [
      ['A container differs from a VM because…', ['It has its own kernel', 'It shares the host kernel and isolates processes with namespaces and cgroups', 'It is slower', 'It cannot network'], 1, 'Lightweight and fast to start.'],
      ['Kubernetes restarts a crashed pod because…', ['Magic', 'A controller reconciles actual state to desired state', 'Cron', 'Docker'], 1, 'Declarative reconciliation.'],
    ],
    'acid-vs-base': [
      ['BASE stands for…', ['Basically Available, Soft state, Eventual consistency', 'Binary And Secure Encryption', 'Backup And Store Everything', 'Balanced Atomic Storage Engine'], 0, 'It trades strict consistency for availability.'],
      ['Which workload needs ACID?', ['Page view counters', 'Bank transfers', 'Activity feeds', 'Recommendations'], 1, 'Invariants must hold.'],
    ],
    'consensus-crdt': [
      ['Consensus protocols such as Raft exist to…', ['Encrypt data', 'Make nodes agree on a single sequence of values despite failures', 'Cache', 'Shard'], 1, 'They need a majority.'],
      ['CRDTs vs consensus?', ['Same', 'CRDTs converge without coordination but allow only mergeable operations', 'CRDTs need leaders', 'Consensus is async only'], 1, 'Choose by consistency needs.'],
    ],
  },
};
