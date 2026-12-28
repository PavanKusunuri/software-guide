/* Interview follow-ups for the lessons in content/gaps.js; longer explanations in deeper/e.js. */
export const FU6 = {
  'tail-latency': [
    ['Why not simply report the average response time?', 'A few very slow requests barely move the average, and nobody experiences the average. Percentiles show what the unlucky users see.'],
    ['When is a hedged request a bad idea?', 'When the call changes data and is not idempotent, or when the service is slow because it is overloaded: the copy adds even more load.'],
    ['Each of your 50 services meets its p99 target, yet the page is slow. Why?', 'The page waits for the slowest of 50 calls. The chance that at least one of them is in its slow 1% is about 40%.'],
  ],
  'availability-math': [
    ['How do you promise 99.99% when a supplier only offers 99.9%?', 'Make sure that you do not need the supplier for every request: cache, queue, or use a second supplier that can take over.'],
    ['Why do two copies at 99% rarely give the full 99.99%?', 'Because the calculation assumes independent failures. A shared network, power supply, configuration or release breaks both at once.'],
    ['Active-active or active-passive?', 'Active-active uses all machines and fails over quickly, but data must be shared. Active-passive is simpler, but the standby must be tested and the switch takes time.'],
  ],
  quorum: [
    ['Is W + R > N enough for strong consistency?', 'Not entirely. It makes reads meet the latest finished write, but writes that are still running, clock-based conflict rules and sloppy quorums leave gaps.'],
    ['When would you choose W = 1?', 'When speed and availability matter more than fresh or safe data, for example for metrics, logs or “last seen” times.'],
    ['How do you use quorums across several regions?', 'Use a local quorum in the user’s region for speed, and let the other regions catch up in the background.'],
  ],
  'merkle-trees': [
    ['Why not simply compare one big checksum of everything?', 'It tells you that something differs, but not where. You would have to copy everything. The tree leads you to the damaged block.'],
    ['How do you keep the tree up to date when data changes?', 'Recalculate the hash of the changed block and its parents up to the root: about 20 hashes for a million blocks.'],
    ['Checksum, hash or signature: what is the difference?', 'A checksum finds accidents, a cryptographic hash also finds deliberate changes if you know the right hash, and a signature proves who made it.'],
  ],
  'cache-policies': [
    ['LRU or LFU?', 'LRU adapts quickly to new trends and is simple. LFU protects permanent favourites against one-time scans. Many modern caches combine both.'],
    ['How do you reduce the risk of write-behind?', 'Write the change to a durable log or a replicated cache first, keep the batches short, and never use it for data you cannot lose.'],
    ['What do you check when the hit rate suddenly drops?', 'Evictions (memory too small), a new access pattern such as a crawler, many keys expiring together, or a release that changed the key format.'],
  ],
  'storage-types': [
    ['Why not store uploaded files in the database?', 'They make backups, replication and memory use grow quickly, and the database is the most expensive storage you have. Keep the file in object storage and its key in the database.'],
    ['When is replication better than erasure coding?', 'For small or hot data: copies are quick to read and to repair, and changes are simple. Erasure coding suits large, rarely changed files.'],
    ['Is RAID a backup?', 'No. It protects against a broken disk, but not against deleting a file, a software bug, ransomware or a fire.'],
  ],
  'stream-windows': [
    ['What do you do with an event that arrives after its window has closed?', 'Drop it and count the drops, publish a corrected result, or store it separately and let a nightly batch job repair the numbers.'],
    ['Tumbling, sliding or session window?', 'Tumbling for reports per minute or hour, sliding for “the last five minutes”, session for a visit that ends after a pause.'],
    ['How does a stream job continue after a crash without counting twice?', 'It saves its counts together with its position in the log. After a restart it loads both and reads on from exactly there.'],
  ],
  mapreduce: [
    ['How do you repair a skewed join or group?', 'Treat the giant key separately, add a random suffix to spread it (salting), or send the small table to every machine so that no shuffle is needed.'],
    ['Why is Spark usually faster than classic MapReduce?', 'It keeps results in memory between steps and plans the whole chain at once, while MapReduce writes to disk after every step.'],
    ['Batch or stream?', 'Batch when hours are acceptable: cheaper, simpler and easy to repeat. Stream when somebody acts on the result within seconds.'],
  ],
  'service-discovery': [
    ['Client-side or server-side discovery?', 'Client-side saves a network hop and allows clever balancing, but each language needs the code. Server-side keeps clients simple and is the default in Kubernetes.'],
    ['Why not use plain DNS?', 'It works for stable addresses, but answers are cached, often longer than you want, and plain DNS knows nothing about health or load.'],
    ['Should the registry prefer consistency or availability?', 'Mostly availability: a slightly old list is still useful, while no list at all stops everything.'],
  ],
  'strangler-fig': [
    ['When is a complete rewrite acceptable?', 'When the system is small enough to replace in weeks, or when its technology can no longer run. Even then switch gradually.'],
    ['How do you check that the new piece behaves like the old one?', 'Send a copy of real requests to both, answer from the old one, and compare the results. This is called shadow traffic.'],
    ['How do you keep borders inside a monolith from dissolving?', 'Let the build fail when a module uses another one’s internals, give each module its own database schema, and name an owner for each.'],
  ],
  'vector-search': [
    ['When do you need a special vector database?', 'Later than most people think. Up to some millions of vectors an extension such as pgvector in your normal database is usually enough.'],
    ['How do you combine a vector search with filters such as “in stock”?', 'Use an index that checks the filter while it walks the graph. Filtering afterwards can leave too few results.'],
    ['How do you measure whether the search is good?', 'Two numbers: recall compared with an exact search, and usefulness judged by people or clicks. The index only affects the first.'],
  ],
  'llm-serving': [
    ['Why is it better to limit tokens than requests?', 'One request may need 50 tokens and another 100,000. Only tokens reflect the cost.'],
    ['How do you lower the time to the first token?', 'Shorter prompts, a cache for repeated beginnings, spare capacity so that nobody queues, and processing long prompts in pieces.'],
    ['Your own GPUs or an API?', 'An API for small or irregular load. Your own machines for steady high load, special models or strict rules about data.'],
  ],
  recommendations: [
    ['How do you handle a new user?', 'Show what is popular in their country and language, ask for a few interests, and react to the first clicks within the same session.'],
    ['Offline the new model is better, but in the A/B test it is not. Why?', 'The old data only contains what the old model showed, or the live features differ from those used in training.'],
    ['How do you stop the feed from becoming one-sided?', 'Limit similar items when re-ranking, reserve a share for exploration, and measure long-term satisfaction as well as clicks.'],
  ],
};
