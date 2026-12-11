export const BATCH3 = [
  {
    id: 'proximity-search', cat: 'apps', icon: '📍', title: 'Proximity search (Yelp / nearby)', tagline: 'Find the places closest to a user, fast, on a map that never stops changing.',
    freq: 'Common', level: 'SDE-2 to Senior', minutes: 45,
    prompt: 'Design a service like Yelp or "restaurants near me". Given a location and radius, return nearby businesses ranked by distance or rating. Owners can add and update businesses.',
    req: {
      functional: ['Search businesses within a radius of a point', 'Filter by category and rating', 'Add, update and delete a business', 'View business details and reviews'],
      nonfunctional: ['Search latency < 200 ms at the 99th percentile', 'Read-heavy: searches vastly outnumber updates', 'Highly available; new businesses may take minutes to appear', 'Scale to hundreds of millions of businesses and users'],
      out: ['Review ranking and spam detection', 'Turn-by-turn routing'],
    },
    estimate: {
      assume: ['200M businesses, 100M daily active users', '5 searches per user per day', 'Business record ~1 KB; index entry ~64 bytes'],
      rows: [
        ['Search QPS', '~5.8K/s avg, ~17K/s peak', '100M × 5 ÷ 86,400'],
        ['Business storage', '~200 GB', '200M × 1 KB'],
        ['Geo-index size', '~13 GB', '200M × 64 B: fits in memory'],
        ['Updates', 'Low (a few per second)', 'Businesses change rarely'],
      ],
      takeaway: 'The whole **geo-index fits in memory**, so the problem is a good **spatial index** and keeping **many read replicas** of it. Writes are rare and can be eventually consistent.',
    },
    api: [
      { m: 'GET', p: '/v1/search?lat=&lng=&radius=5000&category=&page=', d: 'Returns businesses with distance, rating and a cursor. Radius is capped (for example 50 km).' },
      { m: 'POST', p: '/v1/businesses', d: 'Creates a business with name, location and category (owner only).' },
      { m: 'GET', p: '/v1/businesses/{id}', d: 'Full details, served from cache with a long TTL.' },
    ],
    data: [
      { name: 'businesses', store: 'SQL or document DB, sharded by business id', fields: 'id, name, lat, lng, category, rating, geohash', why: 'Source of truth; queried by id for details.' },
      { name: 'geo index', store: 'In-memory geohash map / quadtree on search nodes', fields: 'geohash cell → [business ids with lat/lng]', why: 'Turns "within radius" into a handful of cell lookups plus a distance filter.' },
    ],
    arch: {
      intro: 'Separate the write path (rarely used, updates the source of truth) from the read path (search nodes holding an in-memory geo-index, rebuilt or updated from the database).',
      tiers: [
        { n: 'Clients', nodes: [['client', 'Mobile / web']] },
        { n: 'Edge', nodes: [['lb', 'Load balancer / gateway']] },
        { n: 'Services', nodes: [['search', 'Search service', 'geo-index in memory'], ['biz', 'Business service']] },
        { n: 'Data', nodes: [['cache', 'Details cache'], ['db', 'Business DB', 'primary + replicas'], ['idx', 'Geo-index snapshots']] },
        { n: 'Async', nodes: [['cdc', 'Change stream'], ['build', 'Index updater']] },
      ],
      paths: [
        { name: 'Search nearby', steps: [
          { nodes: ['client', 'lb', 'search'], text: 'The client sends its coordinates and a 2 km radius to a search node.' },
          { nodes: ['search'], text: 'The node converts the location to a **geohash cell** and gathers that cell plus its 8 **neighbours**, because the radius can cross cell borders.' },
          { nodes: ['search'], text: 'It filters the candidates by **exact distance** (haversine), then by category and rating, and sorts.' },
          { nodes: ['search', 'cache'], text: 'It **hydrates** the top results with details from the cache and returns a page.' },
        ] },
        { name: 'Update a business', steps: [
          { nodes: ['client', 'biz', 'db'], text: 'An owner adds a restaurant. The business service writes to the **database**.' },
          { nodes: ['db', 'cdc', 'build'], text: 'A change stream feeds the **index updater**, which updates the geo-index entries.' },
          { nodes: ['build', 'search'], text: 'Search nodes pick up the delta or a fresh snapshot, so the new place appears within minutes (eventual consistency).' },
        ] },
      ],
    },
    deep: [
      { t: 'Spatial indexing options', body: ['A plain index on latitude and longitude is poor: a range on one column still scans a huge band. Use a structure that maps 2D space into searchable cells.'], options: [
        ['Geohash', 'Simple strings; prefix = region; works in any DB/KV', 'Fixed grid: uneven density; edge effects need neighbour cells'],
        ['Quadtree', 'Adapts to density: subdivides crowded areas', 'In-memory structure; needs rebuild/maintenance'],
        ['S2 / H3 cells', 'Good geometry on a sphere, hierarchical', 'Library dependency, more complex'],
        ['R-tree (PostGIS)', 'Native DB support, exact spatial queries', 'Harder to scale out horizontally'],
      ], pick: '**Geohash** (or H3) in a key-value or in-memory index: easy to shard and cache. A **quadtree** when density varies wildly (dense cities vs empty land).' },
      { t: 'The geohash radius query', body: ['A geohash precision maps to a cell size (for example 6 characters ≈ 1.2 km × 0.6 km). Choose the precision whose cell is about the search radius, fetch the **cell and its 8 neighbours**, then compute the true distance for each candidate and discard those outside the radius.', 'For a sparse area with few results, **widen the radius** by dropping to a shorter prefix and repeat.'] },
      { t: 'Scaling reads and sharding', body: ['The index is small (about 13 GB) so every search node can hold **all of it** and scale by adding replicas. If it ever outgrows memory, shard by geohash prefix, but beware hot cities: use dynamic or consistent-hash sharding and replicate dense cells.'] },
      { t: 'Freshness and caching', body: ['Business details change rarely: cache them with a long TTL and invalidate on update. The geo-index is rebuilt in the background (for example every few minutes) or patched from the change stream. It is acceptable for a new restaurant to take minutes to show up.'] },
    ],
    failures: [
      ['Index replica falls behind', 'Missing new places', 'Alert on index version lag; fall back to DB geo query for owners'],
      ['Dense city cell overload', 'Slow queries in Manhattan', 'Finer precision in dense cells, cap results per cell, quadtree subdivision'],
      ['Cache stampede on a viral place', 'DB spike', 'Single-flight refill, TTL jitter'],
      ['Region outage', 'Search unavailable there', 'Multi-region replicas of the index; DNS failover'],
    ],
    tradeoffs: [
      ['In-memory geo-index', 'Database spatial query per request', 'Latency and throughput at 17K QPS'],
      ['Eventual consistency for new places', 'Immediate visibility', 'Searches vastly outnumber updates'],
      ['Geohash', 'Quadtree', 'Easier to shard and store in standard systems'],
      ['Replicate the whole index', 'Shard the index', 'It fits in memory; sharding adds complexity'],
    ],
    evolve: [
      ['Small', 'PostGIS or a B-tree on (geohash) with `LIKE \'9q8y%\'`.'],
      ['Larger', 'Dedicated search service with an in-memory index and read replicas; DB for details.'],
      ['Global', 'Regional indexes, H3 cells, ranking service combining distance, rating and personalisation.'],
    ],
    answer: [
      'Search is **read-heavy** (~17K QPS peak) and the **spatial index fits in memory** (~13 GB), so I serve it from replicated in-memory search nodes and keep the database as the source of truth.',
      'I index businesses by **geohash**. For a query I compute the cell for the user\'s position at a precision matching the radius, fetch that cell and its **8 neighbours**, filter candidates by **exact distance**, then category and rating, and hydrate top results from a cache. If there are too few results I widen the radius.',
      'Updates are rare: they go to the database and flow through a change stream to rebuild or patch the index, so new places appear within minutes. For dense areas I use finer cells or a quadtree and cap results per cell.',
    ],
    mistakes: ['A plain B-tree index on lat and lng', 'Forgetting the neighbouring cells at cell borders', 'Using geohash distance instead of true distance for the final filter', 'Sharding the index by geohash and creating hot spots'],
    followups: [
      { q: 'Why query the 8 neighbouring cells?', hint: 'Two nearby points can fall in adjacent cells with different prefixes; searching only your own cell would miss them.' },
      { q: 'How does a quadtree differ from a geohash grid?', hint: 'A quadtree splits a cell into four only when it holds too many points, so dense areas get finer cells automatically.' },
      { q: 'How do you rank results?', hint: 'A score combining distance, rating, review count, popularity and personalisation; compute on the top candidates only.' },
      { q: 'How would you support "open now"?', hint: 'Store opening hours per business and filter after geo retrieval, taking the business\'s timezone into account.' },
    ],
    quiz: { q: 'Why does a geohash radius search also query the neighbouring cells?', options: ['To increase the result count artificially', 'Points near a cell border can belong to an adjacent cell with a different prefix', 'Geohash cells are always 3×3', 'To balance load across servers'], answer: 1, why: 'A cell is a fixed grid square. A nearby business just across the border is in a different cell, so you must check the neighbours and then filter by exact distance.' },
    canvas: { needs: [['lb', 'Spread search traffic'], ['app', 'Search and business services'], ['geo', 'A spatial index (geohash / quadtree) in memory'], ['sqldb', 'Source of truth for businesses'], ['replica', 'Read replicas of the index and database'], ['cache', 'Business details are read-heavy and change rarely']], good: ['client', 'cdn', 'gateway', 'stream', 'worker', 'search', 'nosql', 'shard', 'monitor'] },
    related: [['playbook', 'geospatial', 'Geospatial indexing'], ['systems', 'uber', 'System design: Uber'], ['playbook', 'search', 'Search']],
  },

  {
    id: 'leaderboard', cat: 'apps', icon: '🏆', title: 'Real-time leaderboard', tagline: 'Rank millions of players and show top-N and "my rank" instantly.',
    freq: 'Common', level: 'SDE-2', minutes: 35,
    prompt: 'Design a real-time leaderboard for a game with millions of players. Show the top 100, a player\'s own rank and the players around them, updating as scores change.',
    req: {
      functional: ['Update a player\'s score', 'Get the top N players', 'Get a player\'s rank and nearby players', 'Daily, weekly and all-time boards'],
      nonfunctional: ['Updates reflected within about a second', 'Rank lookups in milliseconds', 'Scales to tens of millions of players and thousands of updates per second', 'Correct under concurrent updates'],
      out: ['Anti-cheat', 'Matchmaking'],
    },
    estimate: {
      assume: ['25M monthly players, 5M daily active', 'Average 30 score updates per active player per day', 'Peak 5× average'],
      rows: [
        ['Update QPS', '~1.7K/s avg, ~8.7K/s peak', '5M × 30 ÷ 86,400, × 5'],
        ['Read QPS', 'Similar order (top-N views, own rank)', 'Cache top-N'],
        ['Memory for 25M players', '~2 GB per board', '25M × ~80 B in a sorted structure'],
        ['Boards', 'A few (daily, weekly, all-time, per region)', 'Each is its own sorted set'],
      ],
      takeaway: 'A **Redis sorted set** does exactly this: O(log N) updates and rank queries in memory. The design is mostly about **sharding when one set is too big or hot**, and about **correct period boards**.',
    },
    api: [
      { m: 'POST', p: '/v1/scores', d: 'Body `{ playerId, delta | score, boardId }`. Applies the change atomically.' },
      { m: 'GET', p: '/v1/boards/{id}/top?n=100', d: 'Top N with scores; heavily cached for a second or two.' },
      { m: 'GET', p: '/v1/boards/{id}/players/{playerId}', d: 'Rank, score and neighbours (for example ±5).' },
    ],
    data: [
      { name: 'Board (sorted set)', store: 'Redis sorted set', fields: 'member = playerId, score = points', why: '`ZADD`/`ZINCRBY` update, `ZREVRANK` rank, `ZREVRANGE` top-N all in O(log N).' },
      { name: 'Score history', store: 'SQL / event log', fields: 'player_id, board, delta, ts', why: 'Durable record to rebuild boards after a failure and for audits.' },
      { name: 'Player profile', store: 'KV cache + DB', fields: 'player_id, name, avatar', why: 'Joined at read time for display.' },
    ],
    arch: {
      intro: 'Game servers publish score events. A leaderboard service applies them to in-memory sorted sets and writes them durably to a log; reads come from the sorted set with a short-lived cache for the top N.',
      tiers: [
        { n: 'Clients', nodes: [['game', 'Game servers / clients']] },
        { n: 'Service', nodes: [['lb', 'Load balancer'], ['lbs', 'Leaderboard service']] },
        { n: 'In-memory', nodes: [['redis', 'Redis sorted sets', 'one per board / shard'], ['topc', 'Top-N cache']] },
        { n: 'Durable', nodes: [['log', 'Score event log'], ['db', 'Database']] },
        { n: 'Async', nodes: [['roll', 'Period roll-over job', 'daily / weekly']] },
      ],
      paths: [
        { name: 'Update a score', steps: [
          { nodes: ['game', 'lb', 'lbs'], text: 'A match ends and the game server posts the player\'s score change.' },
          { nodes: ['lbs', 'log'], text: 'The service appends an event to the **durable log** first (so boards can be rebuilt).' },
          { nodes: ['lbs', 'redis'], text: 'It applies `ZINCRBY board playerId delta` to the daily, weekly and all-time sets. Each is **O(log N)** and atomic.' },
        ] },
        { name: 'Read rank and top 100', steps: [
          { nodes: ['game', 'lbs', 'topc'], text: 'The top-100 request is served from a cache refreshed every second, since everyone asks for the same list.' },
          { nodes: ['lbs', 'redis'], text: '"My rank" runs `ZREVRANK` and `ZREVRANGE` around that rank for the neighbours: milliseconds even with 25M members.' },
          { nodes: ['lbs', 'db'], text: 'Display names and avatars are joined from the profile cache.' },
        ] },
      ],
    },
    deep: [
      { t: 'Why a sorted set', body: ['A sorted set keeps members ordered by score using a skip list (plus a hash for member lookup). Updating a score and finding a rank are both **O(log N)**; the top N is a range read. A SQL `ORDER BY score DESC` with `COUNT(*) WHERE score > x` for rank would scan or sort millions of rows per request.'] },
      { t: 'When one sorted set is too big or too hot', body: ['A single Redis node handles ~100K ops/s and ~25M members comfortably. Beyond that, **shard by score range** (rank = sum of members above in higher shards) or shard by player id with **scatter-gather** for the global top-N (take top N from each shard and merge).', 'For huge games, return an **approximate rank** for lower ranks (for example percentile buckets) and exact ranks only near the top.'] },
      { t: 'Period boards and tie-breaking', body: ['Daily and weekly boards are separate sets with a **key per period** (`board:daily:2026-12-11`) and a TTL, so rolling over is just a new key. Ties: encode a secondary key in the score (for example `score × 1e6 + (max_ts − ts)`) so earlier achievers rank higher deterministically.'] },
      { t: 'Durability and recovery', body: ['Redis can lose data on failure, so treat it as a **derived view**. Persist events to a log or database and rebuild boards by replay. Use replicas and AOF persistence to shorten recovery.'] },
    ],
    failures: [
      ['Redis primary fails', 'Board unavailable or stale', 'Replica promotion; rebuild from the event log if needed'],
      ['Hot board during an event', 'Single node saturated', 'Shard by player id with scatter-gather top-N; cache top-N'],
      ['Duplicate score events', 'Inflated scores', 'Idempotency key per match result'],
      ['Clock-based rollover errors', 'Wrong daily board', 'Use a single time source and explicit period ids'],
    ],
    tradeoffs: [
      ['Redis sorted set', 'SQL ranking queries', 'O(log N) rank and top-N in memory'],
      ['Cache top-N for 1 second', 'Always fresh', 'Millions request the identical list'],
      ['Approximate rank for low ranks', 'Exact rank for everyone', 'Cost and nobody needs exact rank 4,812,331'],
      ['Event log as source of truth', 'Redis as source of truth', 'Rebuild after loss'],
    ],
    evolve: [
      ['Start', 'SQL table with an index on score; fine for thousands of players.'],
      ['Growth', 'Redis sorted sets, event log, cached top-N.'],
      ['Massive', 'Sharded sorted sets, scatter-gather, percentile buckets, regional boards.'],
    ],
    answer: [
      'I would use a **Redis sorted set** per board, with the player id as the member and the score as the value. `ZINCRBY` updates a score, `ZREVRANK` returns the rank, and `ZREVRANGE` returns the top N or the neighbours around a player, all in **O(log N)** in memory.',
      'Score changes are first appended to a **durable event log** (idempotent per match) so boards can be rebuilt, then applied to the daily, weekly and all-time sets. The top-100 list is cached for about a second because everyone requests the same list.',
      'If a set becomes too big or hot I shard by player id and merge top-N with scatter-gather, and use approximate ranks for low positions. Period boards are keyed by date with a TTL; ties break deterministically with a timestamp component.',
    ],
    mistakes: ['Computing rank with SQL COUNT on every request', 'Treating Redis as the only copy of the scores', 'Ignoring ties', 'Updating scores non-atomically'],
    followups: [
      { q: 'How do you find a player\'s rank among friends only?', hint: 'Fetch friends\' scores (batch ZSCORE) and sort, or maintain a per-user friends sorted set if the friend count is small.' },
      { q: 'How would you handle 100M players?', hint: 'Shard by score range or player id, approximate rank via histograms of score buckets, exact detail only near the top.' },
      { q: 'How do you reset the daily board at midnight across timezones?', hint: 'Use period ids computed from one agreed timezone (or per-region boards) so rollover is just starting a new key.' },
      { q: 'How would you prevent cheaters from posting fake scores?', hint: 'Server-authoritative scoring from trusted game servers with signed events, plus anomaly detection on the event log.' },
    ],
    quiz: { q: 'Which operation gives the best "what is my rank among 25 million players" performance?', options: ['SELECT COUNT(*) WHERE score > mine on an unindexed table', 'A sorted-set rank query such as ZREVRANK (O(log N))', 'Sorting all players in the application', 'Scanning the event log'], answer: 1, why: 'A skip-list-based sorted set maintains order incrementally, so rank is a logarithmic lookup instead of a scan or sort.' },
    canvas: { needs: [['lb', 'Entry for game servers and clients'], ['app', 'Leaderboard service'], ['cache', 'Redis sorted sets for ranked reads and updates'], ['stream', 'Durable event log to rebuild boards'], ['sqldb', 'Player profiles and score history'], ['monitor', 'Latency and replication health']], good: ['client', 'gateway', 'queue', 'worker', 'replica', 'shard', 'nosql', 'cdn', 'sched'] },
    related: [['playbook', 'redis-cache', 'Redis cache'], ['playbook', 'idempotency', 'Idempotency keys'], ['playbook', 'sharding', 'Sharding']],
  },

  {
    id: 'file-sync', cat: 'apps', icon: '☁️', title: 'File storage and sync (Dropbox / Drive)', tagline: 'Upload, store and sync large files across devices efficiently and safely.',
    freq: 'Common', level: 'Senior', minutes: 45,
    prompt: 'Design a cloud file storage and sync service like Dropbox or Google Drive. Users upload files from many devices, and changes sync to their other devices. Support sharing and versioning.',
    req: {
      functional: ['Upload and download files of any size (up to several GB)', 'Sync changes across a user\'s devices automatically', 'Share files and folders with permissions', 'Keep version history and allow restore'],
      nonfunctional: ['Highly reliable and durable (never lose a file: 11 nines target)', 'Efficient: do not re-upload an entire large file for a small edit', 'Sync within seconds for online devices', 'Strong consistency for metadata (no duplicate or lost files)'],
      out: ['Real-time collaborative editing', 'Full-text search over contents'],
    },
    estimate: {
      assume: ['50M users, 10M daily active, 10 GB stored per user on average', 'Average file 1 MB, 500M files uploaded per day aggregate changes', 'Chunk size 4 MB'],
      rows: [
        ['Total storage', '~500 PB', '50M × 10 GB (before dedupe/replication)'],
        ['Chunk count', '~125 billion', '500 PB ÷ 4 MB'],
        ['Upload rate', '~5.8K files/s avg', '500M ÷ 86,400'],
        ['Metadata', '~50 TB', 'Billions of file and chunk-list records'],
      ],
      takeaway: 'Two very different stores: **huge immutable chunks in object storage**, and **small but strongly consistent metadata** in a database. **Chunking + hashing** unlocks resumable uploads, delta sync and deduplication.',
    },
    api: [
      { m: 'POST', p: '/v1/files/upload-session', d: 'Body `{ path, size, chunkHashes[] }`. Server replies which chunks it already has; client uploads only missing chunks to pre-signed URLs.' },
      { m: 'PUT', p: '/v1/files/{id}/commit', d: 'Finalises a new version atomically once all chunks exist.' },
      { m: 'GET', p: '/v1/changes?cursor=', d: 'Long-poll or stream of metadata changes since the cursor; how devices learn about updates.' },
      { m: 'POST', p: '/v1/shares', d: 'Share a file or folder with a user or link and permission level.' },
    ],
    data: [
      { name: 'File metadata', store: 'Sharded SQL (strong consistency)', fields: 'file_id, user_id, path, version, chunk_list[hashes], size, modified_at', why: 'Needs transactions: a version commit and a namespace change must be atomic.' },
      { name: 'Chunk index', store: 'KV by content hash', fields: 'hash → storage location, refcount', why: 'Content-addressed: identical chunks are stored once (dedupe).' },
      { name: 'Chunks', store: 'Object storage', fields: 'hash → bytes (compressed, encrypted)', why: 'Cheap, durable, immutable blobs replicated across zones.' },
      { name: 'Change log', store: 'Per-user append-only log', fields: 'user_id, seq, file_id, op, version', why: 'Devices sync by reading changes after their last cursor.' },
    ],
    arch: {
      intro: 'Clients split files into chunks and hash them. Metadata servers decide which chunks are new; the client uploads chunks directly to object storage, then commits a new file version. A notification service tells other devices to pull changes.',
      tiers: [
        { n: 'Devices', nodes: [['dev', 'Desktop / mobile client', 'chunker, local DB, watcher'], ['dev2', 'Other device']] },
        { n: 'Edge', nodes: [['lb', 'Load balancer / API gateway']] },
        { n: 'Services', nodes: [['meta', 'Metadata service'], ['block', 'Block (chunk) service'], ['notify', 'Notification service', 'long-poll / websocket']] },
        { n: 'Data', nodes: [['mdb', 'Metadata DB', 'sharded SQL'], ['obj', 'Object storage', 'chunks'], ['cidx', 'Chunk index']] },
        { n: 'Async', nodes: [['q', 'Message queue'], ['gc', 'Garbage collector', 'unreferenced chunks']] },
      ],
      paths: [
        { name: 'Upload and sync', steps: [
          { nodes: ['dev'], text: 'The client detects a changed file, splits it into **4 MB chunks** and computes a **hash** of each.' },
          { nodes: ['dev', 'lb', 'meta', 'cidx'], text: 'It sends the chunk hashes. The server answers which chunks are **not yet stored** (so a small edit uploads one chunk, not the file).' },
          { nodes: ['dev', 'obj'], text: 'The client uploads only the missing chunks straight to **object storage** with pre-signed URLs, in parallel and resumable.' },
          { nodes: ['dev', 'meta', 'mdb'], text: 'It **commits** the version: a transaction writes the new chunk list and appends to the user\'s change log.' },
          { nodes: ['meta', 'q', 'notify', 'dev2'], text: 'An event notifies the user\'s other devices, which fetch the change list and download only chunks they lack.' },
        ] },
        { name: 'Conflict', steps: [
          { nodes: ['dev', 'dev2', 'meta'], text: 'Both devices edit the same file offline from version 5.' },
          { nodes: ['meta', 'mdb'], text: 'The first commit becomes version 6. The second commit is based on version 5, so the server detects the **conflict** (version check).' },
          { nodes: ['meta', 'dev2'], text: 'The server keeps both: the second becomes a **conflicted copy** ("file (Alice\'s conflicted copy)") so no data is lost.' },
        ] },
      ],
    },
    deep: [
      { t: 'Chunking, hashing and deduplication', body: ['Splitting files into chunks lets you upload in parallel, **resume** after a failure, and sync a small change by sending only the affected chunks. Hash each chunk (for example SHA-256). If the hash already exists in the chunk index, **skip the upload**: the same data from any user is stored once.', 'Fixed-size chunks are simple, but inserting a byte at the start shifts every chunk. **Content-defined chunking** (rolling hash) finds boundaries from the data itself so most chunks survive an insertion.'] },
      { t: 'Metadata vs block storage', body: ['Chunks are immutable and content-addressed, so they cache and replicate trivially in object storage. Metadata (the namespace, versions, chunk lists, permissions) needs **strong consistency** and transactions: use a sharded relational database partitioned by user or account.', 'Never store file bytes in the metadata database.'] },
      { t: 'Sync protocol and notifications', body: ['Each user has a monotonically increasing **change cursor**. A device keeps its last cursor and asks "what changed since N?". To avoid constant polling, devices keep a **long-poll or WebSocket** connection to a notification service that says "changes available". The device then pulls a small list and downloads chunks.', 'On start-up or after offline periods, the device reconciles its local file database with the server list.'] },
      { t: 'Versions, deletion and garbage collection', body: ['A version is just a list of chunk hashes, so keeping history is cheap. Deletion marks files deleted and moves them to a trash; when no file version references a chunk (**reference count zero** for a grace period) a garbage collector deletes it from object storage.', 'Encrypt chunks at rest, and for sharing check permissions on every metadata request.'] },
    ],
    failures: [
      ['Upload interrupted', 'Partial upload', 'Chunks are independent and resumable; commit only when all present'],
      ['Chunk corruption', 'Bad file on download', 'Verify hash on read; repair from replicas'],
      ['Metadata shard unavailable', 'Users on it cannot sync', 'Replicas and automatic failover; clients retry with backoff'],
      ['Accidental delete', 'User data loss', 'Soft delete trash, version history, delayed GC'],
    ],
    tradeoffs: [
      ['Chunk + dedupe', 'Whole-file storage', 'Saves bandwidth and storage; adds metadata and GC complexity'],
      ['Strong consistency for metadata', 'Eventual', 'Prevents duplicate or lost files and bad conflicts'],
      ['Conflicted copies', 'Last write wins', 'Never silently lose a user\'s edit'],
      ['Direct upload to object store', 'Upload through app servers', 'Offloads bandwidth from your servers'],
    ],
    evolve: [
      ['Simple', 'Store whole files in object storage, metadata in a SQL table, poll for changes.'],
      ['Efficient', 'Chunking, dedupe, resumable uploads, change cursors with long-poll.'],
      ['Global', 'Content-defined chunking, regional storage, cold-tier archiving, per-team namespaces.'],
    ],
    answer: [
      'I split the problem into **metadata** and **blocks**. Files are cut into ~4 MB **chunks**, each identified by its **content hash**. Chunks are immutable and live in **object storage**; metadata (path, version, ordered chunk-hash list, permissions) lives in a **sharded SQL database** for strong consistency.',
      'To upload, the client sends chunk hashes; the server says which are missing; the client uploads only those directly to object storage in parallel (resumable), then **commits** a new version in a transaction and appends to the user\'s **change log**. A **notification service** (long-poll or WebSocket) tells other devices, which pull changes since their cursor and fetch only missing chunks.',
      'Concurrent edits are detected with a **version check** and kept as conflicted copies. Deleted data goes to trash, and a garbage collector removes chunks whose reference count reaches zero after a grace period. Durability comes from replicated object storage and hash verification.',
    ],
    mistakes: ['Re-uploading the whole file for a small edit', 'Putting file bytes in the metadata database', 'Last-write-wins on conflicts', 'No plan for garbage collection of unreferenced chunks'],
    followups: [
      { q: 'How would you implement sharing by link?', hint: 'A random unguessable token mapped to a file and permission, checked on every access, with optional expiry and revocation.' },
      { q: 'How do you handle very large files?', hint: 'Chunks make size irrelevant: parallel multipart upload, resume per chunk, and streaming download with range requests.' },
      { q: 'How do you make downloads fast globally?', hint: 'Serve chunks via a CDN with signed URLs; for popular shared files caching helps most.' },
      { q: 'How does cross-user deduplication affect privacy?', hint: 'It can reveal that someone else already has a file (side channel). Mitigate with per-user keys, or only dedupe within an account or after proof of possession.' },
    ],
    quiz: { q: 'A user changes one paragraph in a 2 GB file. What lets the sync client upload only a small amount of data?', options: ['Compressing the file harder', 'Splitting the file into hashed chunks and uploading only the chunks whose hash is new', 'Uploading at night', 'Increasing the chunk size to 2 GB'], answer: 1, why: 'Chunks are content-addressed. Unchanged chunks already exist on the server, so only the modified chunk or two are uploaded.' },
    canvas: { needs: [['lb', 'Entry point for clients'], ['app', 'Metadata and block services'], ['blob', 'Immutable chunks belong in object storage'], ['sqldb', 'Strongly consistent metadata (namespace, versions)'], ['queue', 'Change events fan out to notifications and GC'], ['ws', 'Long-lived connections to notify other devices'], ['cdn', 'Fast downloads of shared files']], good: ['client', 'gateway', 'cache', 'nosql', 'worker', 'shard', 'replica', 'search', 'monitor'] },
    related: [['systems', 'dropbox', 'System design: Dropbox'], ['systems', 'gdrive', 'System design: Google Drive'], ['aws', 's3', 'Amazon S3']],
  },

  {
    id: 'collaborative-docs', cat: 'apps', icon: '📝', title: 'Collaborative document editing', tagline: 'Let many people edit the same document at once and always converge.',
    freq: 'Moderate', level: 'Senior to Staff', minutes: 45,
    prompt: 'Design a real-time collaborative editor like Google Docs. Multiple users edit the same document simultaneously, see each other\'s changes within a fraction of a second, and the document always converges to the same result.',
    req: {
      functional: ['Multiple users edit one document concurrently', 'Changes appear to others in near real time', 'Show collaborators\' cursors and presence', 'Offline edits merge when reconnecting', 'Version history'],
      nonfunctional: ['Edit latency < 200 ms for collaborators', 'Convergence: every client ends with the identical document', 'No lost edits', 'Scale to millions of documents; typically < 100 concurrent editors per doc'],
      out: ['Rich formatting details', 'Comments and suggestions workflow'],
    },
    estimate: {
      assume: ['10M daily active users, 100K documents being actively edited at any moment', 'Each active editor sends ~2 operations per second while typing', 'Operation ~100 bytes; average 3 editors per active doc'],
      rows: [
        ['Concurrent connections', '~300K', '100K docs × 3 editors'],
        ['Operation rate', '~600K ops/s', '300K × 2'],
        ['Bandwidth', '~60 MB/s in, ~120 MB/s out', 'Each op relayed to ~2 other editors'],
        ['Per-document state', '~100 KB – a few MB', 'Document + recent operation log'],
      ],
      takeaway: 'Load is spread over many small documents, so the key idea is to **pin each active document to one server (or actor)** that sequences operations. The hard part is **merging concurrent edits correctly**, with OT or CRDTs.',
    },
    api: [
      { m: 'GET', p: 'wss://…/docs/{id}/connect?version=', d: 'WebSocket per client. Messages: `op` (an edit with a base version), `ack`, `presence`, and `snapshot`.' },
      { m: 'GET', p: '/v1/docs/{id}/history', d: 'Version list and diffs, built from periodic snapshots plus the operation log.' },
    ],
    data: [
      { name: 'Operation log', store: 'Append-only log per document', fields: 'doc_id, version, op, author, ts', why: 'Source of truth for the document history; replaying it reproduces any version.' },
      { name: 'Snapshots', store: 'Object storage / DB', fields: 'doc_id, version, content', why: 'Periodic checkpoints so loading does not replay millions of ops.' },
      { name: 'Presence', store: 'Redis (ephemeral)', fields: 'doc_id → user, cursor, colour, last_seen', why: 'Short-lived; losing it is harmless.' },
    ],
    arch: {
      intro: 'Clients keep a WebSocket to a collaboration server that owns the document session. The server orders operations, transforms or merges them, persists them and broadcasts the result to everyone.',
      tiers: [
        { n: 'Clients', nodes: [['c1', 'Editor A'], ['c2', 'Editor B']] },
        { n: 'Edge', nodes: [['gw', 'WebSocket gateway', 'sticky routing by doc id']] },
        { n: 'Collaboration', nodes: [['sess', 'Document session server', 'orders and merges ops']] },
        { n: 'Storage', nodes: [['oplog', 'Operation log'], ['snap', 'Snapshots'], ['pres', 'Presence store']] },
        { n: 'Async', nodes: [['hist', 'Snapshot / history worker']] },
      ],
      paths: [
        { name: 'Two people type', steps: [
          { nodes: ['c1', 'c2'], text: 'Alice inserts "X" at position 3 while Bob concurrently deletes the character at position 1. Each applies their own edit **locally and instantly**.' },
          { nodes: ['c1', 'gw', 'sess'], text: 'Both send operations tagged with the **version they were based on** to the session server that owns this document.' },
          { nodes: ['sess'], text: 'The server **orders** them. For the later operation it **transforms** it against the earlier one (OT) so its position still means the same thing: Bob\'s delete shifts index 3 to 2 for Alice.' },
          { nodes: ['sess', 'oplog'], text: 'The transformed operations are appended to the **operation log** with new version numbers.' },
          { nodes: ['sess', 'c1', 'c2'], text: 'The server **acks** the sender and broadcasts the transformed op to others. Everyone applies the same ordered ops and the documents **converge**.' },
        ] },
        { name: 'Reconnect after offline', steps: [
          { nodes: ['c2', 'gw'], text: 'Bob reconnects with the last server version he saw and a list of unsent local edits.' },
          { nodes: ['gw', 'sess', 'oplog'], text: 'The server sends operations since that version, and transforms Bob\'s pending edits over them (or merges the CRDT state).' },
          { nodes: ['sess', 'c2'], text: 'Bob\'s client rebases and both sides converge.' },
        ] },
      ],
    },
    deep: [
      { t: 'Operational Transformation vs CRDTs', body: ['Both guarantee convergence under concurrent edits but work differently.'], options: [
        ['Operational Transformation (OT)', 'Compact operations, mature (Google Docs); central server orders ops', 'Transform functions are hard to get right; needs a central sequencer'],
        ['CRDT (for example sequence CRDTs)', 'No central ordering; works peer-to-peer and offline; merges are automatic', 'Metadata grows per character; garbage collection is needed; harder to reason about'],
      ], pick: 'With a central server, **OT** is proven and compact. For offline-first or peer-to-peer, **CRDTs** (such as Yjs or Automerge style) are the modern choice. Name the trade-off, not just the acronym.' },
      { t: 'Routing: one owner per document', body: ['Concurrent edits on one document need a single sequencer. Route all connections for a document to the **same session server** (consistent hashing on doc id, with a registry for failover). Different documents are independent, so this scales horizontally.', 'If the owner dies, another server loads the latest snapshot plus the tail of the operation log and clients reconnect.'] },
      { t: 'Persistence, snapshots and history', body: ['Append every operation to a durable log before broadcasting. Every N operations or minutes, write a **snapshot** and trim old log segments into history. Loading a document = latest snapshot + replay the tail. Version history and "restore" are built from snapshots and logs.'] },
      { t: 'Presence, cursors and permissions', body: ['Cursors and selections are ephemeral: keep them in memory or Redis, broadcast at a throttled rate and never persist them. Enforce permissions (view, comment, edit) when the WebSocket connects and on every operation.'] },
    ],
    failures: [
      ['Session server crashes', 'Editing pauses', 'Clients retry; new owner loads snapshot + log; local edits are kept and rebased'],
      ['Network partition for a client', 'Divergent local state', 'Client queues ops, rebases on reconnect (OT/CRDT merge)'],
      ['Huge document or paste', 'Large op blocks others', 'Chunk big ops, limit size, backpressure'],
      ['Log corruption', 'History loss', 'Replicated log, periodic verified snapshots'],
    ],
    tradeoffs: [
      ['Central sequencing per document', 'Fully peer-to-peer', 'Simple ordering and permissions; scales because documents are independent'],
      ['Optimistic local apply', 'Wait for the server', 'Typing must feel instant'],
      ['OT (or CRDT) merge', 'Locking regions', 'Locks block collaboration'],
      ['Snapshots + log', 'Full copy per edit', 'Storage efficient with fast loads'],
    ],
    evolve: [
      ['Simple', 'Autosave whole document; last save wins (loses edits).'],
      ['Real-time', 'WebSocket sessions, OT with a server sequencer, operation log and snapshots.'],
      ['Offline and scale', 'CRDT-based clients, regional session servers, tiered history storage.'],
    ],
    answer: [
      'Clients edit **optimistically**: a keystroke applies locally at once and is sent as an **operation tagged with its base version** over a WebSocket. All connections for one document are routed to a single **session server**, which acts as the sequencer.',
      'The server orders concurrent operations and **transforms** later ones against earlier ones (OT), so intent is preserved and every client converges to the same text; the alternative is a **CRDT**, which merges without a central order and suits offline-first. Operations are appended to a **durable log**, acked to the sender and broadcast to the others.',
      'To load a document we take the latest **snapshot** plus the log tail. If a session server fails, another loads that state and clients reconnect and rebase pending edits. Cursors and presence are ephemeral and throttled, and permissions are checked on connect and per operation.',
    ],
    mistakes: ['Last-write-wins on the whole document', 'Locking paragraphs', 'Sending the full document on every keystroke', 'Not explaining how concurrent inserts at the same position are resolved'],
    followups: [
      { q: 'What happens when two users insert at the same position simultaneously?', hint: 'OT transforms one against the other and breaks ties deterministically (for example by user id); a CRDT assigns each character a unique ordered identifier so both inserts survive in a consistent order.' },
      { q: 'How would you scale a document with 10,000 viewers and 5 editors?', hint: 'Editors connect to the session server; viewers get a read-only fan-out tier (pub/sub or CDN of snapshots plus streamed ops).' },
      { q: 'How do you implement undo?', hint: 'Per-user undo creates an inverse operation transformed against everything since, so it undoes only your own changes.' },
      { q: 'How do you keep the log from growing forever?', hint: 'Periodic snapshots, then compact or archive old segments; keep enough history for the retention policy.' },
    ],
    quiz: { q: 'Why does a collaborative editor apply a keystroke locally before the server confirms it?', options: ['To avoid using the network', 'Typing must feel instant; the server later orders and reconciles it with others\' edits', 'Servers cannot process text', 'It is required by WebSockets'], answer: 1, why: 'Optimistic local application hides network latency. The merge algorithm (OT or CRDT) reconciles concurrent edits so all clients converge.' },
    canvas: { needs: [['ws', 'Persistent bidirectional connections to clients'], ['lb', 'Routes each document to the same session server'], ['app', 'Document session servers that sequence and merge operations'], ['stream', 'Append-only operation log per document'], ['blob', 'Snapshots and version history'], ['cache', 'Ephemeral presence and cursors']], good: ['client', 'gateway', 'coord', 'sqldb', 'nosql', 'worker', 'queue', 'cdn', 'monitor'] },
    related: [['playbook', 'crdt-offline', 'CRDTs and offline-first'], ['playbook', 'realtime', 'WebSockets and real-time'], ['playbook', 'clocks', 'Clocks and ordering']],
  },

  {
    id: 'metrics-monitoring', cat: 'core', icon: '📈', title: 'Metrics and monitoring system', tagline: 'Collect, store and alert on time-series from thousands of servers.',
    freq: 'Common', level: 'Senior', minutes: 45,
    prompt: 'Design a metrics collection and monitoring system like Prometheus or Datadog. It ingests time-series from many services, stores them efficiently, supports dashboards and queries, and fires alerts.',
    req: {
      functional: ['Collect metrics (counters, gauges, histograms) from services', 'Store and query time-series with labels', 'Dashboards and ad-hoc queries over time ranges', 'Alert rules with notifications'],
      nonfunctional: ['Very high write throughput; reads are comparatively rare', 'Low alerting latency (about a minute)', 'Reliable: the monitoring system must outlive what it monitors', 'Cost-efficient long-term retention via downsampling'],
      out: ['Log aggregation and distributed tracing (mention as related pillars)', 'Anomaly detection ML'],
    },
    estimate: {
      assume: ['100,000 servers, each emitting 100 metrics every 10 seconds', 'Each data point ~16 bytes uncompressed, ~1.5 bytes after time-series compression', 'Raw retention 15 days, downsampled 2 years'],
      rows: [
        ['Ingest rate', '~1M points/s', '100K × 100 ÷ 10'],
        ['Raw per day', '~1.4 TB uncompressed, ~130 GB compressed', '1M × 86,400 × 16 B ; × 1.5 B'],
        ['15 days raw', '~2 TB compressed', '130 GB × 15'],
        ['Active series', '~10M', '100K × 100'],
      ],
      takeaway: 'This is a **write-heavy time-series** problem. Key ideas: **batching and a purpose-built time-series store** with compression, **sharding by series**, **downsampling** for retention, and making the **alert path** independent of the query path.',
    },
    api: [
      { m: 'POST', p: '/v1/write', d: 'Batch of `(metric, labels, timestamp, value)` points, compressed. Also a pull model where the server scrapes `/metrics` endpoints.' },
      { m: 'GET', p: '/v1/query?expr=rate(http_requests_total[5m])&start=&end=&step=', d: 'Evaluates an expression over a time range and returns series.' },
      { m: 'PUT', p: '/v1/alert-rules/{id}', d: 'Defines an alert: expression, threshold, duration, severity, routing.' },
    ],
    data: [
      { name: 'Time-series blocks', store: 'Time-series DB (LSM / columnar chunks)', fields: 'series id (metric+labels) → [(timestamp, value)] compressed', why: 'Delta-of-delta and XOR encoding shrink points to ~1–2 bytes; data is immutable per time block.' },
      { name: 'Series index', store: 'Inverted index', fields: 'label=value → series ids', why: 'Lets queries like `{service="api", region="eu"}` find series quickly.' },
      { name: 'Rules & dashboards', store: 'SQL', fields: 'rule/dashboard definitions, owners', why: 'Small, relational configuration data.' },
    ],
    arch: {
      intro: 'Agents or scrapers collect metrics and send them through a buffering layer to a sharded time-series store. A separate rule evaluator reads recent data to fire alerts; a query layer serves dashboards and a downsampler produces long-term rollups.',
      tiers: [
        { n: 'Sources', nodes: [['svc', 'Services + agents', 'expose or push metrics']] },
        { n: 'Collection', nodes: [['coll', 'Collectors / scrapers'], ['kafka', 'Ingest queue', 'buffer and decouple']] },
        { n: 'Storage', nodes: [['tsdb', 'Sharded time-series DB'], ['idx', 'Series index'], ['cold', 'Long-term store', 'downsampled']] },
        { n: 'Query', nodes: [['qry', 'Query service', 'fan-out and merge'], ['dash', 'Dashboards']] },
        { n: 'Alerting', nodes: [['rules', 'Rule evaluator'], ['am', 'Alert manager', 'dedupe, group, route'], ['notify', 'Pager / chat / email']] },
      ],
      paths: [
        { name: 'Ingest and alert', steps: [
          { nodes: ['svc', 'coll'], text: 'Collectors scrape or receive batches of points from thousands of hosts every 10 seconds.' },
          { nodes: ['coll', 'kafka'], text: 'Points are written to a **durable ingest queue** so a slow or restarting database does not lose data.' },
          { nodes: ['kafka', 'tsdb'], text: 'Consumers write to the **time-series DB**, sharded by hash of the series id, batching and compressing.' },
          { nodes: ['rules', 'tsdb'], text: 'The rule evaluator runs alert queries every minute against **recent in-memory data**.' },
          { nodes: ['rules', 'am', 'notify'], text: 'A firing alert goes to the **alert manager**, which de-duplicates, groups related alerts and pages the right on-call person.' },
        ] },
        { name: 'Dashboard query', steps: [
          { nodes: ['dash', 'qry'], text: 'A dashboard requests CPU for the last 24 hours with a 1-minute step.' },
          { nodes: ['qry', 'idx'], text: 'The query layer resolves the label selector to series ids using the **inverted index**.' },
          { nodes: ['qry', 'tsdb', 'cold'], text: 'It fans out to the shards (and the downsampled store for old ranges), merges and returns points.' },
        ] },
      ],
    },
    deep: [
      { t: 'Pull vs push collection', body: ['**Pull** (scraping, Prometheus style): the server decides when and what to scrape, health of a target is implicit (scrape failed = down) and it is easy to reason about. **Push** (agents send to you): works for short-lived jobs and across firewalls but needs rate limiting and authentication.'], options: [
        ['Pull', 'Central control, built-in liveness', 'Needs service discovery; short jobs may be missed'],
        ['Push', 'Works for batch jobs and NAT', 'Easier to overload; unclear when a source is silent vs down'],
      ], pick: 'Pull for long-running services plus a push gateway (or agent) for short-lived jobs.' },
      { t: 'Time-series storage and compression', body: ['Points in a series are timestamps and values that change slowly. **Delta-of-delta encoding** for timestamps and **XOR encoding** for floating-point values shrink a point to about 1–2 bytes. Write to an in-memory head block plus a write-ahead log, then flush immutable time blocks. Shard by series id so a series always lives together.'] },
      { t: 'Cardinality: the silent killer', body: ['Each unique label combination is a separate series. Putting a user id or request id into a label can create millions of series and exhaust memory and the index. Enforce **cardinality limits** per metric and reject or drop offending labels; keep high-cardinality detail in logs or traces instead.'] },
      { t: 'Retention, downsampling and alerting independence', body: ['Keep full resolution for about 15 days, then **downsample** (5-minute, 1-hour averages, max and counts) for years. Evaluate alerts against recent data and make the **alerting path independent** of dashboards: if the query layer is overloaded, alerts must still fire. Monitor the monitoring system itself with a separate, simple watchdog.'] },
    ],
    failures: [
      ['Ingest spike or DB slowness', 'Data loss or lag', 'Buffer in a durable queue, backpressure, scale consumers'],
      ['Cardinality explosion', 'Memory exhaustion, slow queries', 'Per-metric series limits, label validation, alert on series growth'],
      ['Alerting depends on the broken system', 'No page when it matters', 'Independent evaluator and heartbeat ("dead man\'s switch") alert'],
      ['Alert storm', 'On-call overwhelmed', 'Grouping, dedupe, inhibition rules, severity routing'],
    ],
    tradeoffs: [
      ['Purpose-built time-series store', 'General SQL database', 'Compression and ingest throughput are orders of magnitude better'],
      ['Downsampling old data', 'Keep everything at full resolution', 'Cost, with little value lost for long-range questions'],
      ['Eventual (seconds-late) data', 'Strict real time', 'Lower cost; one-minute alert latency is fine'],
      ['Separate alert path', 'Alerts via the query service', 'Reliability when the system is under stress'],
    ],
    evolve: [
      ['Small', 'One Prometheus-style server scraping everything.'],
      ['Growth', 'Sharded or federated servers, remote storage, a central query layer.'],
      ['Large', 'Ingest queue, multi-tenant clusters, tiered storage with downsampling, cardinality governance.'],
    ],
    answer: [
      'About **1M data points per second** from 100K hosts means a **write-heavy time-series** workload. I collect by **pulling** from services (plus a push path for short jobs) through collectors into a **durable ingest queue**, which buffers spikes.',
      'Consumers write to a **sharded time-series database** keyed by series id, using in-memory head blocks and a write-ahead log, then immutable compressed blocks (delta-of-delta and XOR encoding give ~1.5 bytes per point). An **inverted index** over labels resolves queries. Old data is **downsampled** into a cheaper long-term store.',
      'Alerting is a **separate rule evaluator** over recent data feeding an **alert manager** that groups and routes pages, independent from the dashboard query path. I enforce **cardinality limits** and monitor the monitoring system itself with a heartbeat alert.',
    ],
    mistakes: ['Using a relational database for raw time-series at this scale', 'Unbounded label cardinality', 'Making alerting depend on the dashboard path', 'No downsampling plan'],
    followups: [
      { q: 'How do histograms and percentiles work across many servers?', hint: 'Collect histogram buckets (counters) per server and sum buckets across servers, then compute percentiles from the merged histogram; averaging per-server percentiles is wrong.' },
      { q: 'How do you avoid a flapping alert?', hint: 'Require the condition to hold for a duration (`for: 5m`), add hysteresis, and group and de-duplicate notifications.' },
      { q: 'How do you query across shards efficiently?', hint: 'Fan-out to relevant shards in parallel, push aggregation down to shards, and merge partial results; cache dashboard queries.' },
      { q: 'What would you do about high-cardinality data like per-user latency?', hint: 'Not metrics: use logs or traces with sampling, or aggregate into bounded buckets before emitting.' },
    ],
    quiz: { q: 'Why is putting a user id in a metric label dangerous?', options: ['Labels cannot contain numbers', 'Each unique label combination is a new series, so millions of users create millions of series and overwhelm memory and the index', 'It makes the metric read-only', 'It slows down the network only'], answer: 1, why: 'Cardinality = number of unique label combinations. Unbounded labels explode the series count, which is the most common way monitoring systems fall over.' },
    canvas: { needs: [['queue', 'Durable ingest buffer decouples collection from storage'], ['worker', 'Collectors and consumers write batches'], ['nosql', 'Time-series storage sharded by series'], ['shard', 'Partition series across storage nodes'], ['batch', 'Downsampling and rollups for long-term retention'], ['notify', 'Alerts reach on-call people'], ['monitor', 'Rule evaluation and the system watching itself']], good: ['client', 'app', 'lb', 'gateway', 'stream', 'blob', 'cache', 'replica', 'sqldb', 'sched', 'search'] },
    related: [['playbook', 'observability', 'Observability'], ['playbook', 'time-series', 'Time-series databases'], ['playbook', 'monitoring', 'Monitoring and alerts']],
  },
];
