export const BATCH2 = [
  {
    id: 'web-crawler', cat: 'apps', icon: '🕷️', title: 'Web crawler', tagline: 'Fetch billions of pages politely, without loops or duplicates.',
    freq: 'Common', level: 'SDE-2 to Senior', minutes: 45,
    prompt: 'Design a web crawler that discovers and downloads pages across the internet to feed a search engine. It must be scalable, polite to websites, and avoid crawling the same content repeatedly.',
    req: {
      functional: ['Start from seed URLs and discover new links', 'Download and store page content', 'Avoid re-crawling duplicates and handle redirects', 'Recrawl pages periodically based on how often they change'],
      nonfunctional: ['Scalable to billions of pages per month', '**Polite**: respect robots.txt and per-site rate limits', 'Robust against traps (infinite calendars), slow servers and malformed HTML', 'Extensible to new content types'],
      out: ['Indexing and ranking', 'Rendering heavy JavaScript pages (mention headless browsers as an extension)'],
    },
    estimate: {
      assume: ['1 billion pages per month to crawl', 'Average page ~500 KB including HTML; store compressed HTML only (~100 KB)', 'Retain 5 years of crawled snapshots'],
      rows: [
        ['Fetch rate', '~385 pages/s', '1B ÷ (30 × 86,400)'],
        ['Download bandwidth', '~190 MB/s ≈ 1.5 Gbps', '385 × 500 KB'],
        ['Storage per month', '~100 TB', '1B × 100 KB compressed'],
        ['5-year storage', '~6 PB', '100 TB × 60'],
        ['URL frontier', '~10s of billions of URLs', 'Many more discovered links than fetched pages'],
      ],
      takeaway: 'Bandwidth and storage are large but straightforward. The real design problems are the **URL frontier** (what to crawl next, politely and prioritised), **deduplication** and **spider traps**.',
    },
    api: [
      { m: 'POST', p: 'internal: seed(urls[])', d: 'Operators add seed URLs and per-domain policies; the crawler is a pipeline, not a public API.' },
      { m: 'GET', p: 'internal: fetchBatch(workerId) → urls[]', d: 'Workers pull batches of URLs from the frontier, already filtered for politeness.' },
    ],
    data: [
      { name: 'URL frontier', store: 'Distributed queues + priority store', fields: 'url, priority, host, next_fetch_at, depth', why: 'Needs priority ordering and per-host scheduling, more than a plain FIFO queue.' },
      { name: 'Seen-URL set', store: 'Bloom filter + persistent KV', fields: 'url_hash → last_crawled, content_hash', why: 'Billions of membership checks per day; a Bloom filter answers "definitely new" cheaply.' },
      { name: 'Content store', store: 'Object storage', fields: 'content_hash → compressed HTML, headers', why: 'Large immutable blobs; metadata separately in a KV store.' },
    ],
    arch: {
      intro: 'A pipeline of stages connected by queues: the frontier decides what to fetch, fetchers download, parsers extract links and content, and filters feed new URLs back to the frontier.',
      tiers: [
        { n: 'Control', nodes: [['seeds', 'Seed URLs / recrawl scheduler']] },
        { n: 'Frontier', nodes: [['prio', 'Priority queues'], ['polite', 'Per-host politeness queues'], ['robots', 'robots.txt cache']] },
        { n: 'Fetch', nodes: [['dns', 'DNS resolver cache'], ['fetch', 'Fetcher workers']] },
        { n: 'Process', nodes: [['parse', 'Parser / link extractor'], ['dedupe', 'Content dedupe', 'hash / simhash'], ['seen', 'URL seen filter', 'Bloom + KV']] },
        { n: 'Storage', nodes: [['blob', 'Object store', 'pages'], ['meta', 'Metadata DB']] },
      ],
      paths: [
        { name: 'Crawl one page', steps: [
          { nodes: ['seeds', 'prio'], text: 'URLs enter the frontier with a **priority** (importance, freshness need).' },
          { nodes: ['prio', 'polite'], text: 'A router assigns each URL to the queue for its **host**. Each host queue releases at most one URL per interval (for example one per second) to stay polite.' },
          { nodes: ['polite', 'robots', 'fetch'], text: 'A fetcher checks the cached **robots.txt**, resolves DNS from a local cache and downloads the page with timeouts and a size limit.' },
          { nodes: ['fetch', 'parse'], text: 'The parser extracts text and outgoing links and normalises URLs (lowercase host, remove fragments, resolve relative links).' },
          { nodes: ['parse', 'dedupe', 'blob'], text: 'A content hash detects duplicates; new content is stored in object storage with its metadata.' },
          { nodes: ['parse', 'seen', 'prio'], text: 'Each extracted link is tested against the **seen filter**; unseen links are added to the frontier.' },
        ] },
      ],
    },
    deep: [
      { t: 'The URL frontier: priority and politeness', body: ['The frontier has two jobs. **Prioritisation**: important or fast-changing pages should be fetched sooner (use signals like site authority, past change frequency). **Politeness**: never hammer one host.', 'A common structure is front queues for priority feeding back queues, one per host, where a worker owns a set of hosts and enforces a per-host delay. This guarantees at most one in-flight request per host.'] },
      { t: 'Deduplicating URLs and content', body: ['**URL dedupe**: normalise first, then check a Bloom filter (no false negatives, so "not seen" is trustworthy; a false positive only means skipping a few pages) backed by a persistent store.', '**Content dedupe**: many URLs serve the same content. Hash the content for exact duplicates and use **simhash** for near-duplicates.'] },
      { t: 'Spider traps and bad hosts', body: ['Infinite calendars, session ids in URLs and generated paths can trap a crawler. Defences: maximum depth and URL length, per-host page caps, a cap on repeated path patterns, and treating query parameters carefully.', 'Time out slow servers, limit response size, and back off hosts that return errors. Keep per-host health metrics.'] },
      { t: 'Freshness and recrawling', body: ['Recrawl frequency should adapt: record whether a page changed since the last visit (ETag, Last-Modified or content hash) and shorten or lengthen its interval accordingly. News front pages may be crawled every few minutes, archive pages yearly.'] },
    ],
    failures: [
      ['Fetcher crashes mid-batch', 'URLs lost or stuck', 'Leases with timeouts: unacknowledged URLs return to the queue'],
      ['A site blocks or bans us', 'Wasted fetches', 'Honour robots.txt and rate limits, descriptive user-agent, adaptive backoff'],
      ['Frontier grows without bound', 'Storage and scheduling pressure', 'Depth and per-host caps, prioritise, drop low-value URLs'],
      ['DNS becomes the bottleneck', 'Slow fetch rate', 'Local caching resolver, batch resolution'],
    ],
    tradeoffs: [
      ['BFS with priorities', 'Pure DFS or pure BFS', 'Breadth favours important pages; priorities handle freshness'],
      ['Bloom filter for seen URLs', 'Exact set in memory', 'Tens of billions of URLs do not fit as exact keys; tiny false-positive cost'],
      ['Distributed workers owning hosts', 'Any worker fetches any URL', 'Makes politeness trivial and local'],
      ['Store compressed HTML only', 'Store rendered pages', 'Cost and simplicity; rendering is a separate extension'],
    ],
    evolve: [
      ['Prototype', 'A single process with an in-memory queue and a set of seen URLs.'],
      ['Distributed', 'Frontier in a queue service, workers per host group, Bloom filter plus KV, object storage.'],
      ['Web scale', 'Priority learning from change history, geo-distributed fetchers near sites, headless rendering tier, duplicate clustering.'],
    ],
    answer: [
      'The crawler is a **pipeline with a smart frontier**. About 385 pages per second means roughly 1.5 Gbps of download and ~100 TB of compressed pages a month, so storage goes to object storage.',
      'The **frontier** takes URLs with priorities and routes them into **per-host queues** so each host is hit at most once per interval, and it consults a cached **robots.txt**. Fetchers download with timeouts and size limits, the parser normalises links, and new URLs pass a **Bloom filter** before re-entering the frontier. A content hash and **simhash** remove duplicate pages.',
      'To stay robust I cap depth and per-host counts against spider traps, lease URLs to workers so crashes lose nothing, and adapt recrawl intervals to how often each page changes.',
    ],
    mistakes: ['Ignoring politeness and robots.txt', 'Using a single global FIFO queue', 'No URL normalisation, so the same page is crawled many times', 'Forgetting spider traps'],
    followups: [
      { q: 'How would you crawl JavaScript-rendered pages?', hint: 'A separate, more expensive tier with headless browsers used only for hosts that need it, since rendering is 10 to 100× the cost of a plain fetch.' },
      { q: 'How do you decide recrawl frequency?', hint: 'Track change history per URL, use conditional requests (ETag, If-Modified-Since), and shorten the interval after a change, lengthen it after no change.' },
      { q: 'How do you partition the frontier across machines?', hint: 'Hash the hostname so one machine owns all URLs for a host, keeping politeness local and avoiding cross-machine coordination.' },
      { q: 'What if the Bloom filter gives a false positive?', hint: 'A new page is skipped; acceptable at low rates (tune size), and periodic recrawls of the parent page will rediscover it.' },
    ],
    quiz: { q: 'Why partition the crawl frontier by hostname?', options: ['It makes DNS faster', 'One worker owns each host, so per-host politeness delays can be enforced locally without coordination', 'It reduces storage', 'Hosts are the only thing that can be hashed'], answer: 1, why: 'If a single worker handles all URLs for a host, it can guarantee a minimum delay between requests to that host without cross-node locking.' },
    canvas: { needs: [['queue', 'The frontier: queues of URLs to fetch with priorities and per-host scheduling'], ['worker', 'Fetcher and parser workers that scale horizontally'], ['blob', 'Compressed page content is large and immutable'], ['nosql', 'URL metadata and seen-URL state at huge scale'], ['cache', 'robots.txt and DNS caches reduce repeated lookups'], ['sched', 'Recrawl scheduling by change frequency']], good: ['client', 'lb', 'app', 'coord', 'stream', 'batch', 'monitor', 'sqldb', 'search'] },
    related: [['playbook', 'bloom-filters', 'Bloom filters'], ['playbook', 'queues', 'Queues'], ['playbook', 'consistent-hashing', 'Consistent hashing']],
  },

  {
    id: 'distributed-cache', cat: 'core', icon: '🧠', title: 'Distributed cache', tagline: 'A sharded in-memory cache with eviction, replication and failover.',
    freq: 'Common', level: 'Senior', minutes: 45,
    prompt: 'Design a distributed in-memory cache like Redis or Memcached that many services use. It must be fast, scale horizontally, and survive node failures.',
    req: {
      functional: ['get, set (with TTL) and delete by key', 'Eviction when memory is full', 'Scale by adding nodes', 'Optional: atomic operations such as increment'],
      nonfunctional: ['Sub-millisecond reads at hundreds of thousands of ops per second per node', 'Highly available; a node failure must not cause an outage', 'Elastic: adding or removing nodes moves little data', 'Predictable memory use'],
      out: ['Persistence guarantees (state it is a cache, not the source of truth)', 'Complex data structures and transactions'],
    },
    estimate: {
      assume: ['2 million ops/s across the cluster', '1 TB of cached data', 'Average value 1 KB; nodes have 64 GB of RAM'],
      rows: [
        ['Nodes for capacity', '~20', '1 TB ÷ ~50 GB usable per 64 GB node'],
        ['Nodes for throughput', '~20 at 100K ops/s each', '2M ÷ 100K'],
        ['Replicas', '1 replica each, total ~40 nodes', 'For failover and read scaling'],
        ['Network per node', '~100 MB/s', '100K ops × 1 KB'],
      ],
      takeaway: 'Capacity and throughput both point to **tens of nodes**. The design questions are **how keys map to nodes** (consistent hashing), **what happens on failure** (replication, failover) and **how memory is reclaimed** (eviction).',
    },
    api: [
      { m: 'GET', p: 'get(key) → value | miss', d: 'Routed to the node that owns the key. Misses are normal and cheap.' },
      { m: 'PUT', p: 'set(key, value, ttlSeconds)', d: 'Overwrites; TTL gives automatic expiry.' },
      { m: 'DELETE', p: 'delete(key)', d: 'Explicit invalidation by the application.' },
    ],
    data: [
      { name: 'Hash table in RAM', store: 'Per node memory', fields: 'key → value, ttl, last_access, size', why: 'O(1) lookup. Metadata (access order, expiry) supports eviction.' },
      { name: 'Cluster map', store: 'Coordination service or gossip', fields: 'hash ring: node → key ranges (virtual nodes), health', why: 'Clients and nodes must agree which node owns a key; changes rarely.' },
    ],
    arch: {
      intro: 'Clients (or a thin proxy) hash the key to find the owning node on a consistent-hash ring. Each primary has a replica that is promoted on failure. A coordination layer tracks membership.',
      tiers: [
        { n: 'Clients', nodes: [['app', 'Application servers', 'cache client library']] },
        { n: 'Routing', nodes: [['proxy', 'Cache proxy / smart client', 'hash ring']] },
        { n: 'Cache nodes', nodes: [['n1', 'Primary A'], ['n2', 'Primary B'], ['n3', 'Primary C'], ['r1', 'Replica A'], ['r2', 'Replica B'], ['r3', 'Replica C']] },
        { n: 'Control plane', nodes: [['coord', 'Membership / config', 'failure detection'], ['mon', 'Metrics']] },
      ],
      paths: [
        { name: 'Read a key', steps: [
          { nodes: ['app', 'proxy'], text: 'The client hashes `user:42` and finds the owning node on the **consistent-hash ring** (using virtual nodes for even spread).' },
          { nodes: ['proxy', 'n2'], text: 'The request goes straight to **Primary B**. A hit returns from memory in well under a millisecond.' },
          { nodes: ['app'], text: 'On a miss the application loads from the database and writes the value back with a TTL (**cache-aside**).' },
        ] },
        { name: 'Node failure', steps: [
          { nodes: ['coord', 'n2'], text: 'Heartbeats from Primary B stop. The coordination layer marks it **suspect, then failed** after a timeout.' },
          { nodes: ['coord', 'r2'], text: '**Replica B is promoted** to primary and the cluster map is updated.' },
          { nodes: ['proxy', 'r2'], text: 'Clients refresh the map and route requests for those keys to the new primary. A new replica is created in the background.' },
        ] },
      ],
    },
    deep: [
      { t: 'Partitioning with consistent hashing', body: ['Simple `hash(key) % N` remaps almost every key when N changes, causing a mass cache miss. **Consistent hashing** places nodes (as many virtual points each) on a ring; a key belongs to the next node clockwise. Adding a node moves only about 1/N of the keys.', '**Virtual nodes** smooth out uneven distribution and let you weight bigger machines.'] },
      { t: 'Eviction and expiry', body: ['When memory is full something must go. **LRU** evicts the least recently used (good default); **LFU** keeps frequently used items and resists scans; **TTL** expiry removes stale data. Implement LRU with a hash map plus doubly linked list for O(1), or an approximate sampled LRU to save memory.', 'Expire lazily on access and with a background sweeper that samples keys.'] },
      { t: 'Replication and availability', body: ['Asynchronous primary-replica replication is the norm: writes ack quickly, and a failover may lose the last few writes, which is acceptable for a cache because the source of truth is elsewhere.', 'Replicas also serve reads for hot keys. Avoid split brain by using a quorum in the coordination service to decide who is primary.'] },
      { t: 'Hot keys and the thundering herd', body: ['One extremely hot key can overload a single node. Mitigate with a **local in-process cache** in front of the cluster, replicating hot keys under suffixed names across nodes, or random read-from-replica.', 'When a popular key expires, thousands of requests hit the database at once. Use **request coalescing** (single flight), probabilistic early refresh, or a short lock.'] },
    ],
    failures: [
      ['Node dies', 'Its key range misses until promotion', 'Replica promotion; clients fall back to the database; limit blast radius with many small nodes'],
      ['Network partition', 'Two primaries (split brain)', 'Quorum-based leader decision; fence old primary'],
      ['Mass expiry at the same time', 'Database overload', 'Add random jitter to TTLs'],
      ['Memory fragmentation or full', 'Evictions spike, hit rate falls', 'Monitor hit rate and memory, right-size, tune eviction policy'],
    ],
    tradeoffs: [
      ['Async replication', 'Sync replication', 'Speed matters, and losing a few cache writes is harmless'],
      ['Consistent hashing', 'Modulo hashing', 'Cluster changes must not flush the whole cache'],
      ['Client-side routing', 'Central proxy', 'One fewer network hop; proxy is simpler for clients'],
      ['LRU', 'LFU', 'Simple and good for typical recency-skewed workloads; LFU for scan-heavy ones'],
    ],
    evolve: [
      ['Single node', 'One Redis with a replica; fine for a surprising amount of traffic.'],
      ['Cluster', 'Hash-slot sharding, replicas, client library that follows the cluster map.'],
      ['Multi-region', 'Regional clusters with independent caches; invalidation events over a stream for cross-region consistency.'],
    ],
    answer: [
      'A cache is a **distributed hash table in memory**. I shard keys over nodes using **consistent hashing with virtual nodes**, so adding or removing a node moves only about 1/N of the keys instead of flushing everything.',
      'Each shard has an **asynchronously replicated replica**; a coordination service detects failures with heartbeats, promotes the replica and updates the cluster map that clients use for routing. Memory is bounded by **LRU eviction** plus **TTL** expiry with jitter.',
      'I would protect the database with **single-flight** refills, a small local cache for hot keys, and monitoring on hit rate, evictions, memory and latency. It is explicitly a cache: it can lose data, and the application always knows how to reload.',
    ],
    mistakes: ['Using modulo hashing for the shard mapping', 'Treating the cache as the source of truth', 'Giving every key the same TTL, causing synchronised expiry', 'Ignoring hot keys'],
    followups: [
      { q: 'How do you keep the cache consistent with the database?', hint: 'Invalidate (delete) on write rather than update, use short TTLs as a safety net, and for critical data publish change events that evict entries.' },
      { q: 'Write-through, write-back or cache-aside: which and why?', hint: 'Cache-aside by default for simplicity and resilience; write-through if reads must see fresh data; write-back only when losing writes is tolerable.' },
      { q: 'How do you rebalance when adding a node?', hint: 'The new node takes over some ring ranges; during migration, reads for moved keys may miss and refill from the database, or keys are copied in the background.' },
      { q: 'How would you implement LRU in O(1)?', hint: 'A hash map from key to a node in a doubly linked list; move to front on access, evict from the tail.' },
    ],
    quiz: { q: 'What is the main advantage of consistent hashing for a cache cluster?', options: ['It encrypts keys', 'Adding or removing a node remaps only a small fraction of keys', 'It makes every key live on every node', 'It removes the need for replicas'], answer: 1, why: 'With modulo hashing, changing N remaps almost everything and empties the cache. Consistent hashing limits movement to roughly 1/N of keys.' },
    canvas: { needs: [['cache', 'The cache nodes themselves hold hot data in memory'], ['shard', 'Keys partitioned across nodes (consistent hashing)'], ['replica', 'Replicas allow failover and read scaling'], ['coord', 'Membership, failure detection and cluster map'], ['monitor', 'Hit rate, evictions and memory drive operations'], ['app', 'Application servers use the cache client']], good: ['lb', 'gateway', 'client', 'sqldb', 'nosql', 'stream'] },
    related: [['playbook', 'consistent-hashing', 'Consistent hashing'], ['playbook', 'cache-stampede', 'Cache stampede'], ['playbook', 'redis-cache', 'Redis cache']],
  },

  {
    id: 'kv-store', cat: 'core', icon: '🗝️', title: 'Key-value store', tagline: 'A Dynamo-style store that stays available and scales by adding nodes.',
    freq: 'Common', level: 'Senior', minutes: 45,
    prompt: 'Design a distributed, durable key-value store (like DynamoDB or Cassandra) that offers high availability and horizontal scalability, with tunable consistency.',
    req: {
      functional: ['put(key, value) and get(key)', 'Values up to ~1 MB', 'Automatic partitioning and replication', 'Tunable consistency per request'],
      nonfunctional: ['Highly available for reads and writes, even during failures', 'Single-digit millisecond latency at the 99th percentile', 'Scale to petabytes by adding nodes with no downtime', 'Durable: acknowledged writes survive node loss'],
      out: ['Secondary indexes and joins', 'Multi-key transactions'],
    },
    estimate: {
      assume: ['100K reads/s and 50K writes/s', '10 billion keys, 1 KB average = 10 TB', 'Replication factor 3, nodes hold ~2 TB each'],
      rows: [
        ['Replicated storage', '30 TB', '10 TB × 3'],
        ['Nodes for storage', '~20', '30 TB ÷ 2 TB with headroom'],
        ['Ops per node', '~17K/s', '(100K reads × 2 replicas + 50K writes × 3 replicas) ÷ 20 nodes'],
        ['Quorum config', 'N=3, R=2, W=2', 'R + W > N gives overlap'],
      ],
      takeaway: 'Data volume forces **partitioning**; failures force **replication**; availability forces **leaderless writes with tunable quorums** and background repair of divergent replicas.',
    },
    api: [
      { m: 'PUT', p: 'put(key, value, consistency=QUORUM)', d: 'Returns success after W replicas acknowledge. Optionally carries a version context for conflict handling.' },
      { m: 'GET', p: 'get(key, consistency=QUORUM)', d: 'Reads R replicas, returns the newest value (or siblings to be reconciled).' },
    ],
    data: [
      { name: 'Partition (key range)', store: 'LSM tree on local disk', fields: 'key → value, version / timestamp, tombstone flag', why: 'Write-optimised: append to a commit log and memtable, flush sorted files, compact in the background.' },
      { name: 'Ring + membership', store: 'Gossip-replicated metadata', fields: 'node → tokens, status, heartbeat', why: 'No single master: every node learns the topology by gossip.' },
    ],
    arch: {
      intro: 'Any node can coordinate a request. The key hashes to a position on the ring; the coordinator sends the operation to the N replicas that own that range and waits for a quorum.',
      tiers: [
        { n: 'Client', nodes: [['client', 'Client library']] },
        { n: 'Coordinator', nodes: [['coord', 'Any node acts as coordinator']] },
        { n: 'Replicas (N=3)', nodes: [['a', 'Replica A'], ['b', 'Replica B'], ['c', 'Replica C']] },
        { n: 'Per node storage', nodes: [['log', 'Commit log'], ['mem', 'Memtable'], ['sst', 'SSTables + compaction']] },
        { n: 'Background', nodes: [['gossip', 'Gossip membership'], ['repair', 'Anti-entropy / read repair'], ['hint', 'Hinted handoff']] },
      ],
      paths: [
        { name: 'Write (W=2)', steps: [
          { nodes: ['client', 'coord'], text: 'The client sends `put` to any node, which becomes the **coordinator** and hashes the key to find its three replicas.' },
          { nodes: ['coord', 'a', 'b', 'c'], text: 'The coordinator forwards the write to **all three replicas** in parallel.' },
          { nodes: ['a', 'log', 'mem'], text: 'Each replica appends to its **commit log** (durability) and updates the **memtable** (fast reads). Later the memtable flushes to an immutable SSTable.' },
          { nodes: ['coord', 'client'], text: 'As soon as **2 of 3** acknowledge (W=2), the coordinator replies success. The third catches up asynchronously.' },
        ] },
        { name: 'Replica down', steps: [
          { nodes: ['coord', 'c'], text: 'Replica C is unreachable. With W=2 the write still succeeds on A and B.' },
          { nodes: ['coord', 'hint'], text: 'The coordinator stores a **hint** for C (hinted handoff) and replays it when C returns.' },
          { nodes: ['repair'], text: 'Anti-entropy using **Merkle trees** later compares replicas and fixes any remaining differences; reads also repair stale replicas (**read repair**).' },
        ] },
      ],
    },
    deep: [
      { t: 'Partitioning and replication', body: ['Use **consistent hashing** with virtual nodes so data and load spread evenly and the cluster grows without mass movement. Each key is stored on the next N distinct nodes clockwise (the preference list), ideally in different racks or zones.'] },
      { t: 'Tunable consistency with quorums', body: ['With N replicas, a write waits for W acks and a read asks R replicas. If **R + W > N**, read and write sets overlap so a read sees the latest acknowledged write. W=1 gives fast, available writes; R=W=QUORUM is the common balanced setting; W=N gives durability at the cost of availability.', 'This is the **CAP trade-off made configurable**: lower R/W for availability and speed, higher for consistency.'] },
      { t: 'Conflicts and versioning', body: ['Concurrent writes to different replicas can diverge. **Last-write-wins** with timestamps is simple but can silently drop updates and depends on clocks. **Vector clocks** detect concurrent versions so the application (or a CRDT merge) can reconcile them.'], options: [
        ['Last-write-wins (timestamps)', 'Simple, no client logic', 'Clock skew can lose writes'],
        ['Vector clocks + app merge', 'No lost updates', 'Client complexity, sibling versions'],
        ['CRDTs', 'Automatic convergent merge', 'Limited to suitable data types'],
      ], pick: 'LWW for most data where overwriting is acceptable; vector clocks or CRDTs for data like shopping carts where losing an add is unacceptable.' },
      { t: 'Storage engine and repair', body: ['An **LSM tree** turns random writes into sequential ones: append to a commit log, update an in-memory table, flush to sorted files and merge them by compaction. Reads may check several files, so Bloom filters skip files that cannot contain the key.', 'Deletes write **tombstones** that are removed after a grace period so that a lagging replica does not resurrect deleted data.'] },
    ],
    failures: [
      ['Node failure', 'Reduced replicas for its ranges', 'Quorums tolerate it; hinted handoff and repair restore replication; rebuild from peers'],
      ['Network partition', 'Clients on both sides may write', 'Tunable consistency; sloppy quorums for availability; reconcile on heal'],
      ['Clock skew with LWW', 'Newer write loses', 'Use hybrid logical clocks or vector clocks for critical data'],
      ['Compaction storms', 'Latency spikes', 'Throttle compaction, schedule off peak, size-tiered vs leveled strategy'],
    ],
    tradeoffs: [
      ['Leaderless replication', 'Single-leader', 'No failover pause and writes accepted anywhere'],
      ['Eventual consistency by default', 'Strong consistency', 'Availability and latency; offer quorum when needed'],
      ['LSM tree', 'B-tree', 'Write-heavy workload and sequential disk IO'],
      ['Gossip', 'Central metadata server', 'Removes a single point of failure'],
    ],
    evolve: [
      ['Single node', 'Hash table with a write-ahead log and periodic snapshot.'],
      ['Replicated', 'Primary-replica with failover; reads scale, writes do not.'],
      ['Dynamo-style', 'Sharded leaderless cluster with quorums, repair and multi-datacentre replication.'],
    ],
    answer: [
      'I would build a **Dynamo-style leaderless store**. Keys are placed on a **consistent-hash ring with virtual nodes** and replicated to the next **N=3** distinct nodes.',
      'Any node can coordinate a request. A write goes to all replicas and succeeds after **W acks**; a read asks **R** replicas. With **R+W>N** reads see the latest acknowledged write, and lowering them trades consistency for latency and availability. Each replica writes to a **commit log and memtable**, flushing to SSTables and compacting in the background (an LSM tree).',
      'Failures are handled by **hinted handoff**, **read repair** and **Merkle-tree anti-entropy**; membership spreads by **gossip**. Concurrent updates are detected with **vector clocks** or resolved with last-write-wins where acceptable. Scaling is by adding nodes, which take over ring ranges.',
    ],
    mistakes: ['Saying "use a master" without discussing its failure', 'Ignoring replica divergence', 'Forgetting the commit log (data loss on crash)', 'Not explaining what R, W and N mean'],
    followups: [
      { q: 'What happens during a network partition?', hint: 'Both sides may accept writes under low W (AP); with strict quorums the minority side refuses. Divergent versions are reconciled via vector clocks or LWW after healing.' },
      { q: 'How do you add a node without downtime?', hint: 'It claims ring tokens, streams the data for its ranges from current owners, then starts serving; the old owners drop that data afterwards.' },
      { q: 'How would you support range queries?', hint: 'Hash partitioning scatters ranges; use a composite key (partition key + sorted clustering key) so a range within one partition is a sequential read.' },
      { q: 'How do you detect failed nodes without a master?', hint: 'Gossip with heartbeat counters and a failure detector (for example phi accrual) that marks a node suspect before declaring it down.' },
    ],
    quiz: { q: 'With N=3 replicas, which setting guarantees a read sees the latest acknowledged write?', options: ['R=1, W=1', 'R=2, W=2', 'R=1, W=2', 'R=3, W=0'], answer: 1, why: 'R + W > N (2 + 2 > 3) means the read set and write set must overlap in at least one replica that has the latest write. R=1,W=2 gives 3, which is not greater than 3.' },
    canvas: { needs: [['shard', 'Data partitioned across many nodes'], ['replica', 'Each partition replicated for durability and availability'], ['nosql', 'The store itself: LSM-based key-value nodes'], ['coord', 'Membership, ring metadata and failure detection (gossip)'], ['monitor', 'Compaction, latency and repair health'], ['lb', 'Entry point to any coordinator node']], good: ['client', 'app', 'gateway', 'cache', 'blob', 'queue', 'worker'] },
    related: [['playbook', 'cap-theorem', 'CAP theorem'], ['playbook', 'consistent-hashing', 'Consistent hashing'], ['playbook', 'gossip', 'Gossip protocols'], ['playbook', 'clocks', 'Clocks and ordering']],
  },

  {
    id: 'message-queue', cat: 'core', icon: '📮', title: 'Distributed message queue', tagline: 'A durable, partitioned log that decouples producers and consumers.',
    freq: 'Common', level: 'Senior', minutes: 45,
    prompt: 'Design a distributed message queue like Kafka or SQS: producers publish messages, consumers read them reliably, at high throughput, with configurable ordering and delivery guarantees.',
    req: {
      functional: ['Producers publish messages to topics', 'Consumers subscribe and read messages', 'Consumer groups share work; independent groups each see all messages', 'Retention: keep messages for a configurable time so they can be replayed'],
      nonfunctional: ['High throughput (millions of messages per second cluster-wide)', 'Durable: acknowledged messages survive broker failure', 'Ordering within a partition', 'At-least-once delivery by default; exactly-once as an option'],
      out: ['Message transformation and stream processing', 'Schema registry (mention as an add-on)'],
    },
    estimate: {
      assume: ['1M messages/s peak at 1 KB each', '7 days of retention, replication factor 3', 'Brokers handle ~100 MB/s each'],
      rows: [
        ['Ingress', '~1 GB/s', '1M × 1 KB'],
        ['Storage for retention', '~600 TB raw, ~1.8 PB replicated', '1 GB/s × 86,400 × 7, × 3'],
        ['Brokers for throughput', '~30 (with replication traffic)', '1 GB/s × 3 ÷ 100 MB/s'],
        ['Partitions', '~1,000+ per topic family', 'Parallelism = consumers; each ~1–10 MB/s'],
      ],
      takeaway: 'Throughput comes from **sequential disk writes, batching and partitioning**. Durability comes from **replication of an append-only log**. Ordering is per partition, not global.',
    },
    api: [
      { m: 'POST', p: 'produce(topic, key, value, acks)', d: '`acks=all` waits for all in-sync replicas. The key chooses the partition so related events stay ordered.' },
      { m: 'GET', p: 'poll(group, topic, maxBytes) → messages', d: 'Consumers pull from their assigned partitions starting at their committed offset.' },
      { m: 'POST', p: 'commit(group, topic, partition, offset)', d: 'Records progress; on restart the consumer resumes here.' },
    ],
    data: [
      { name: 'Partition log', store: 'Append-only segment files on broker disk', fields: 'offset → message (key, value, timestamp)', why: 'Sequential writes are fast; reads are sequential scans from an offset; old segments are deleted by retention.' },
      { name: 'Consumer offsets', store: 'Internal replicated topic', fields: '(group, topic, partition) → offset', why: 'Durable progress tracking, so the broker stays simple and stateless about consumers.' },
      { name: 'Cluster metadata', store: 'Consensus-based controller', fields: 'topic → partitions → leader and replicas, ISR set', why: 'Needs a consistent view of who leads each partition.' },
    ],
    arch: {
      intro: 'Each topic is split into partitions; each partition is an ordered log with one leader broker and follower replicas. Producers write to the leader; consumers in a group split the partitions among themselves.',
      tiers: [
        { n: 'Producers', nodes: [['prod', 'Producers', 'batch, compress']] },
        { n: 'Brokers', nodes: [['b1', 'Broker 1', 'leader P0'], ['b2', 'Broker 2', 'leader P1, follower P0'], ['b3', 'Broker 3', 'follower P0, P1']] },
        { n: 'Metadata', nodes: [['ctl', 'Controller quorum', 'leaders, ISR, offsets topic']] },
        { n: 'Consumers', nodes: [['g1', 'Consumer group A'], ['g2', 'Consumer group B']] },
      ],
      paths: [
        { name: 'Publish and consume', steps: [
          { nodes: ['prod', 'b1'], text: 'The producer hashes the message key to pick **partition P0**, batches several messages and sends them to the partition **leader**.' },
          { nodes: ['b1', 'b2', 'b3'], text: 'The leader appends to its log and **followers replicate**. With `acks=all` the leader replies once every **in-sync replica** has the data.' },
          { nodes: ['g1', 'b1'], text: 'A consumer in **group A** that owns P0 polls from its last committed offset and receives messages in order.' },
          { nodes: ['g1', 'ctl'], text: 'After processing it **commits the offset**. If it crashes, another member resumes from the committed offset, so a few messages may be processed twice (at-least-once).' },
          { nodes: ['g2', 'b1'], text: '**Group B** reads the same partition independently with its own offset, enabling fan-out and replay.' },
        ] },
        { name: 'Leader failure', steps: [
          { nodes: ['b1', 'ctl'], text: 'Broker 1 stops sending heartbeats. The controller detects the failure.' },
          { nodes: ['ctl', 'b2'], text: 'It elects a new leader for P0 from the **in-sync replica set** (here Broker 2), so no acknowledged message is lost.' },
          { nodes: ['prod', 'g1', 'b2'], text: 'Producers and consumers refresh metadata and continue with the new leader.' },
        ] },
      ],
    },
    deep: [
      { t: 'Why an append-only log is fast', body: ['Appending to the end of a file is sequential IO, which is orders of magnitude faster than random writes, and the OS page cache serves recent reads from memory. Brokers batch and compress messages and use zero-copy transfer from disk to network. This is why a modest cluster can sustain hundreds of MB per second per broker.'] },
      { t: 'Partitions, ordering and consumer groups', body: ['Order is guaranteed **only within a partition**. Choose the key (for example user id) so events that must stay ordered share a partition. Parallelism equals the number of partitions: a group cannot usefully have more active consumers than partitions.', 'Adding partitions later changes the key-to-partition mapping, so plan the count generously.'] },
      { t: 'Delivery semantics', body: ['**At-most-once**: commit the offset before processing; a crash loses messages. **At-least-once**: process, then commit; a crash causes redelivery, so consumers must be **idempotent**. **Exactly-once** end to end needs idempotent producers plus transactions that atomically write output and commit offsets, and only holds within the system boundaries.'], options: [
        ['At-most-once', 'No duplicates', 'Can lose messages'],
        ['At-least-once', 'No loss', 'Duplicates; needs idempotent consumers'],
        ['Exactly-once (transactional)', 'No loss, no duplicates inside the system', 'Complexity and throughput cost; external side effects still need idempotency'],
      ], pick: 'At-least-once with idempotent consumers is the pragmatic default.' },
      { t: 'Replication and durability', body: ['Each partition keeps an **in-sync replica (ISR)** set. A message is *committed* when all ISR members have it. Setting `min.insync.replicas=2` with `acks=all` means a write fails rather than being acknowledged with only one copy.', 'Unclean leader election (choosing an out-of-sync replica) improves availability but can lose data; leave it off for important topics.'] },
    ],
    failures: [
      ['Broker disk full', 'Partitions on it stop accepting writes', 'Retention limits, monitoring, rebalance partitions, add brokers'],
      ['Slow consumer', 'Lag grows; retention may delete unread data', 'Alert on lag, scale consumers up to partition count, fix processing cost'],
      ['Poison message', 'Consumer crash loop on one message', 'Retry limit then dead-letter topic'],
      ['Rebalance storms', 'Consumption pauses repeatedly', 'Static membership, tuned session timeouts, cooperative rebalancing'],
    ],
    tradeoffs: [
      ['Log with consumer offsets', 'Queue that deletes on ack', 'Replay, many independent consumers and simple broker'],
      ['Partition-level ordering', 'Global ordering', 'Global order would serialise everything onto one node'],
      ['Pull consumers', 'Push', 'Consumers control their rate and batching (natural backpressure)'],
      ['Async batching', 'Per-message sends', 'Throughput over a few ms of added latency'],
    ],
    evolve: [
      ['Simple', 'A single-node queue backed by a table or Redis list; fine for modest background jobs.'],
      ['Scalable', 'Partitioned replicated log, consumer groups, retention.'],
      ['Platform', 'Multi-datacentre mirroring, schema registry, tiered storage to object storage, quotas per tenant.'],
    ],
    answer: [
      'I model the queue as a **partitioned, replicated, append-only log**. Topics are split into partitions; each partition has a **leader** and follower replicas, and messages are appended to segment files on disk, which gives high throughput through sequential IO, batching and page-cache reads.',
      'Producers choose a partition by key so related messages stay **ordered**; with `acks=all` a write is acknowledged after the in-sync replicas have it. Consumers in a **group** each own some partitions, **pull** messages from their committed offset and commit after processing, giving **at-least-once** delivery with idempotent handlers. Different groups read independently, which enables fan-out and replay within the retention window.',
      'A controller quorum tracks leaders and the ISR and elects a new leader from it on failure. I watch consumer lag, disk usage and under-replicated partitions, and use a dead-letter topic for poison messages.',
    ],
    mistakes: ['Promising global ordering', 'Not explaining how consumers recover after a crash', 'Forgetting idempotency with at-least-once delivery', 'Setting too few partitions to scale later'],
    followups: [
      { q: 'How do you scale consumers?', hint: 'Add consumers to the group up to the partition count; beyond that, increase partitions (accepting remapping of keys).' },
      { q: 'How would you guarantee a message is not lost?', hint: 'Replication factor 3, acks=all, min in-sync replicas 2, idempotent producer retries, and consumers commit only after processing.' },
      { q: 'How do you implement delayed or scheduled messages?', hint: 'A delay store (time-bucketed topics or a sorted set) with a scheduler that moves due messages onto the real topic.' },
      { q: 'Queue vs log: when would you pick a classic queue?', hint: 'When you need per-message routing, priorities, or work-queue semantics where each message is consumed once and then deleted, and replay is not needed.' },
    ],
    quiz: { q: 'A consumer processes a message and then crashes before committing its offset. What happens on restart?', options: ['The message is lost', 'The message is delivered again (at-least-once), so handlers should be idempotent', 'The broker deletes the topic', 'The producer resends it automatically as a new message'], answer: 1, why: 'The committed offset still points before that message, so the next consumer re-reads it. Idempotent processing makes redelivery harmless.' },
    canvas: { needs: [['queue', 'The partitioned broker cluster'], ['shard', 'Topics split into partitions for parallelism'], ['replica', 'Leader/follower replication for durability'], ['coord', 'Controller and metadata consensus'], ['worker', 'Consumer groups process messages'], ['monitor', 'Lag, under-replicated partitions and disk alerts'], ['stream', 'The append-only log abstraction']], good: ['client', 'app', 'blob', 'lb', 'gateway'] },
    related: [['playbook', 'kafka-internals', 'Kafka internals'], ['playbook', 'delivery-semantics', 'Delivery semantics'], ['playbook', 'dead-letter-queue', 'Dead-letter queues']],
  },

  {
    id: 'id-generator', cat: 'core', icon: '🆔', title: 'Unique ID generator', tagline: 'Generate unique, roughly time-ordered 64-bit IDs across many servers.',
    freq: 'Common', level: 'SDE-2', minutes: 30,
    prompt: 'Design a service that generates globally unique IDs for a distributed system. IDs should be 64-bit, roughly sortable by time, and generated at very high rates without coordination on every call.',
    req: {
      functional: ['Generate unique IDs', 'IDs fit in 64 bits and are numeric', 'IDs are roughly ordered by creation time', 'Support thousands of IDs per second per node'],
      nonfunctional: ['No single point of failure', 'No coordination between nodes on the hot path', 'Latency in microseconds, or local generation', 'Tolerates server clock imperfections'],
      out: ['Cryptographic unpredictability (IDs are not secrets)', 'Strict global ordering'],
    },
    estimate: {
      assume: ['10,000 ID requests per second cluster-wide, peak 100,000', 'Needs to last 69+ years', 'Up to 1,024 generator nodes'],
      rows: [
        ['Bits for time', '41 bits ≈ 69 years of milliseconds', '2^41 ms'],
        ['Bits for machine id', '10 bits = 1,024 nodes', 'Datacentre + worker'],
        ['Bits for sequence', '12 bits = 4,096 IDs per ms per node', 'About 4 million per second per node'],
        ['Total', '1 + 41 + 10 + 12 = 64 bits', 'Sign bit stays 0'],
      ],
      takeaway: 'Capacity is huge compared with demand. The real questions are **how nodes get unique worker ids**, and **what happens if the clock moves backwards**.',
    },
    api: [
      { m: 'GET', p: 'nextId() → int64', d: 'Usually an in-process library call (no network). A service wrapper offers `GET /v1/id` for non-library clients.' },
    ],
    data: [
      { name: 'Worker id registry', store: 'Coordination service (etcd / ZooKeeper)', fields: 'worker_id → node, lease expiry', why: 'Each node must hold a unique id; a lease prevents two live nodes sharing one.' },
      { name: 'Last timestamp', store: 'In memory (optionally persisted)', fields: 'last_ms, sequence', why: 'Needed to detect clock regressions and restart safely.' },
    ],
    arch: {
      intro: 'Each node generates IDs locally by packing a timestamp, its worker id and a per-millisecond sequence into 64 bits. Coordination is needed only once, at startup, to claim a worker id.',
      tiers: [
        { n: 'Callers', nodes: [['svc', 'Application services', 'embedded library']] },
        { n: 'Generator nodes', nodes: [['g1', 'Generator, worker 17'], ['g2', 'Generator, worker 18']] },
        { n: 'Coordination (startup only)', nodes: [['reg', 'etcd / ZooKeeper', 'worker id leases']] },
        { n: 'Time', nodes: [['ntp', 'NTP / time source']] },
      ],
      paths: [
        { name: 'Generate an ID', steps: [
          { nodes: ['svc', 'g1'], text: 'The service asks the local generator (or a nearby generator node) for an ID. **No network coordination happens here.**' },
          { nodes: ['g1', 'ntp'], text: 'The generator reads the current **millisecond timestamp** relative to a custom epoch.' },
          { nodes: ['g1'], text: 'If this is the same millisecond as the last ID, it increments the **12-bit sequence**; if the sequence overflows, it waits for the next millisecond. Otherwise the sequence resets to 0.' },
          { nodes: ['g1', 'svc'], text: 'It composes `timestamp << 22 | workerId << 12 | sequence` and returns it. Unique because no two nodes share a worker id.' },
        ] },
        { name: 'Node start-up', steps: [
          { nodes: ['g2', 'reg'], text: 'A new generator **acquires a lease** for an unused worker id from the registry.' },
          { nodes: ['g2', 'ntp'], text: 'It checks that its clock is not behind the last persisted timestamp before accepting requests.' },
        ] },
      ],
    },
    deep: [
      { t: 'Comparing approaches', body: ['Interviewers expect a comparison before you settle on Snowflake.'], options: [
        ['UUID v4 (random 128-bit)', 'No coordination at all', '128 bits, not time-ordered, poor index locality'],
        ['UUID v7 / ULID', 'Time-ordered, no coordination', '128 bits; larger indexes than 64-bit'],
        ['DB auto-increment', 'Simple, strictly increasing', 'Single point of failure and bottleneck; leaks volume'],
        ['Ticket server (two DBs, odd/even)', 'Simple, 64-bit', 'Central dependency; hard to scale beyond a few'],
        ['Snowflake-style', '64-bit, time-sortable, local generation', 'Needs worker ids and sane clocks'],
      ], pick: 'Snowflake-style 64-bit IDs when you need compact, sortable IDs; UUIDv7 when 128 bits and zero coordination are acceptable.' },
      { t: 'Bit layout', body: ['`0 | 41 bits timestamp (ms since custom epoch) | 5 bits datacentre | 5 bits machine | 12 bits sequence`. The timestamp in the high bits makes IDs sort by time, which keeps database inserts append-like and index friendly.', 'Choose a recent custom epoch (not 1970) to maximise the 69-year range.'] },
      { t: 'Clock problems', body: ['If NTP steps the clock **backwards**, the generator could repeat a timestamp and produce duplicates. Detect `now < last`; for small regressions wait until the clock catches up, for large ones refuse and alert (or use a logical clock that never goes backwards).', 'Persist the last timestamp on shutdown, and have a restarting node wait out any gap, to avoid duplicates after a crash.'] },
      { t: 'Worker id assignment', body: ['Manual configuration is error-prone. Use a lease from a coordination service so only one live node holds each id; if a node dies, the lease expires and the id can be reused after a safety delay longer than clock uncertainty.'] },
    ],
    failures: [
      ['Clock moves backwards', 'Duplicate or out-of-order IDs', 'Detect, wait or fail; monotonic clock source; alerts'],
      ['Two nodes share a worker id', 'Duplicate IDs', 'Leases with fencing; unique id enforcement in registry'],
      ['Sequence exhaustion in a millisecond', 'Burst exceeds 4,096 IDs', 'Wait for next millisecond; add more nodes'],
      ['Coordination service down', 'New nodes cannot start', 'Existing nodes keep working; ids cached locally'],
    ],
    tradeoffs: [
      ['Snowflake 64-bit', 'UUID 128-bit', 'Half the index size and sortable, at the price of clock dependence'],
      ['Local generation', 'Central ID service', 'No network hop and no bottleneck'],
      ['Roughly sorted by time', 'Strictly sorted', 'Strict order would require coordination across nodes'],
      ['Wait on clock regression', 'Fail fast', 'Short regressions are common; waiting hides them safely'],
    ],
    evolve: [
      ['Start', 'Database auto-increment or UUIDs.'],
      ['Growth', 'Embedded Snowflake library with worker ids from config or leases.'],
      ['Scale', 'Per-datacentre registry, monitoring of clock drift, UUIDv7 for services that do not need 64 bits.'],
    ],
    answer: [
      'For globally unique, time-sortable IDs without coordination per call I use a **Snowflake-style 64-bit ID**: 41 bits of millisecond timestamp, 10 bits of worker id, 12 bits of per-millisecond sequence.',
      'Each generator holds a unique **worker id** obtained once from a coordination service with a lease, then generates locally: read the time, increment the sequence within the same millisecond (waiting for the next one if it overflows), and pack the fields. That yields about 4 million IDs per second per node.',
      'The main risks are the **clock going backwards** (detect, wait or refuse, and monitor NTP) and duplicate worker ids (leases and fencing). If 128 bits and zero coordination are acceptable, UUID v7 is simpler.',
    ],
    mistakes: ['Using auto-increment on one database as the only generator', 'Ignoring clock skew and regressions', 'Claiming strict global ordering', 'Using random UUIDs as clustered primary keys without discussing index locality'],
    followups: [
      { q: 'Why are time-ordered IDs good for database indexes?', hint: 'New rows land at the end of the B-tree, so inserts are sequential and pages stay full; random IDs cause page splits and cache misses.' },
      { q: 'What if you need IDs in multiple regions?', hint: 'The datacentre bits keep regions disjoint; no cross-region coordination is needed.' },
      { q: 'How would you make IDs unguessable?', hint: 'Do not rely on Snowflake for secrecy; use random tokens (128 bits) for anything security-sensitive, or encrypt or shuffle the ID for public exposure.' },
      { q: 'How many IDs per second per node?', hint: '4,096 per millisecond means about 4.1 million per second.' },
    ],
    quiz: { q: 'In a Snowflake-style ID, what guarantees two different nodes never produce the same ID in the same millisecond?', options: ['The sequence number alone', 'The unique worker id bits embedded in the ID', 'The random number generator', 'The database'], answer: 1, why: 'Each node has a distinct worker id. Even with identical timestamp and sequence values, the worker id bits differ.' },
    canvas: { needs: [['idgen', 'The generator embedded in services or run as a small cluster'], ['coord', 'Leases for unique worker ids'], ['monitor', 'Clock drift and sequence-exhaustion alerts'], ['app', 'Callers that need IDs']], good: ['lb', 'client', 'gateway', 'cache', 'sqldb', 'nosql'] },
    related: [['playbook', 'clocks', 'Clocks and ordering'], ['playbook', 'leader-election', 'Leader election'], ['playbook', 'sharding', 'Sharding']],
  },
];
