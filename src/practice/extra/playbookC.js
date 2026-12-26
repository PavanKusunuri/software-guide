/* Extra questions for content/gaps.js: id -> [[question, options, index of the answer, why]]. */
export default {
  'tail-latency': [
    ['When should the second copy of a hedged request be sent?', ['Together with the first one, always', 'After about the p95 time has passed without an answer', 'Only after the first one returned an error', 'After the user pressed reload'], 1, 'Waiting for the p95 time means only about 5% of the calls are doubled, while the slowest ones still get a second chance.'],
    ['Three servers report a p99 of 100, 120 and 500 ms. How do you get the p99 of the whole service?', ['Take the average of the three', 'Take the largest one', 'Merge the histograms and calculate it again', 'Add them up'], 2, 'Percentiles cannot be averaged, because the servers may have handled very different numbers of requests. Add up the histogram buckets first.'],
  ],
  'availability-math': [
    ['About how much downtime per year does 99.99% allow?', ['About 5 minutes', 'About 53 minutes', 'About 9 hours', 'About 3.7 days'], 1, 'A year has about 525,600 minutes; 0.01% of that is 53 minutes. Three nines are ten times as much, almost 9 hours.'],
    ['A chain has a part with 99% and three parts with 99.99%. What helps most?', ['Improve all parts a little', 'A second copy of the 99% part', 'A second copy of a 99.99% part', 'A faster load balancer'], 1, 'The 99% part causes nearly all of the downtime. Two independent copies bring it to about 99.99%.'],
  ],
  quorum: [
    ['With N = 3 and W = 3, what happens when one machine is down?', ['Writes fail until it is back', 'Writes continue, reads fail', 'Nothing changes', 'Reads return old data'], 0, 'A write needs all three confirmations, and only two machines can answer. That is the price of reading from any single copy.'],
    ['What does a sloppy quorum give up?', ['Speed', 'Availability during failures', 'The guarantee that reads and writes overlap', 'The ability to store three copies'], 2, 'Substitute machines may take the write. A later read asks the normal machines and may not meet it.'],
  ],
  'merkle-trees': [
    ['A Merkle tree has 1,000,000 blocks. How many levels must you follow to find one bad block?', ['About 20', 'About 1,000', 'About 500,000', '1,000,000'], 0, 'Each level halves the search: log₂ of a million is about 20.'],
    ['What do you need to prove that one block belongs to a tree whose root is known?', ['All of the blocks', 'The hashes beside the path to the root', 'Only the size of the block', 'The private key of the author'], 1, 'With the block and the neighbouring hash on each level you can calculate the root yourself and compare it.'],
  ],
  'cache-policies': [
    ['A nightly export reads every product once and ruins your LRU cache. What helps?', ['A longer TTL', 'LFU, or letting the export bypass the cache', 'Write-through', 'A bigger database'], 1, 'The export makes a million items “recently used”. Counting use, or not caching the export at all, keeps the real favourites.'],
    ['Redis is full and uses its default setting `noeviction`. What happens to new writes?', ['The oldest key is deleted', 'They return an error', 'They are written to disk', 'They wait until memory is free'], 1, 'By default nothing is evicted, so commands that need more memory fail. For a pure cache choose a policy such as `allkeys-lru`.'],
  ],
  'storage-types': [
    ['Which storage suits the data files of a PostgreSQL server?', ['Object storage', 'Block storage', 'A CDN', 'A message queue'], 1, 'A database changes small parts of files in place, all the time and with low delay. Object storage only replaces whole objects.'],
    ['Three copies use 3 TB per TB of data. How much does erasure coding with 6 + 3 use?', ['0.5 TB', '1.5 TB', '2 TB', '9 TB'], 1, 'Nine pieces, each a sixth of the data: 9/6 = 1.5. It survives any three failures, one more than three copies do.'],
  ],
  'stream-windows': [
    ['Which time should decide the window of an order made in a tunnel and sent two minutes later?', ['The time it reached the server', 'The time the order was made', 'The time the window closed', 'The time of the last checkpoint'], 1, 'The order belongs to the minute in which it happened. Arrival time would move it into the wrong bar.'],
    ['One of ten sources sends nothing for an hour, and the job publishes no results. Why?', ['The other nine are too fast', 'The watermark waits for the slowest source', 'The windows are too small', 'The checkpoints are too large'], 1, 'The job cannot know whether old events are still coming from the silent source. Mark idle sources so that they are ignored.'],
  ],
  mapreduce: [
    ['What does a combiner do?', ['It joins two tables', 'It adds up results on the mapper before they cross the network', 'It restarts failed mappers', 'It sorts the final output'], 1, 'Each mapper sends one pair per word instead of thousands, which shrinks the expensive shuffle.'],
    ['One of 100 mappers crashes near the end. What is repeated?', ['The complete job', 'Only the piece of input it was working on', 'All mappers, but no reducers', 'Nothing, its data is lost'], 1, 'Pieces are independent, so the framework gives just this piece to another machine.'],
  ],
  'service-discovery': [
    ['What is the best order when an instance is shut down on purpose?', ['Stop at once, then leave the registry', 'Leave the registry, finish open requests, then stop', 'Finish all requests for ever', 'Just stop, the time limit does the rest'], 1, 'First no new requests arrive, then the running ones end cleanly. That avoids errors with each release.'],
    ['In Kubernetes, what does the DNS name of a Service normally lead to?', ['The address of one fixed pod', 'A stable virtual address that spreads connections to healthy pods', 'The address of the database', 'A list of all machines in the cluster'], 1, 'Pods come and go, but the Service keeps its address and name.'],
  ],
  'strangler-fig': [
    ['What is the first technical step of the strangler fig method?', ['Rewrite the database', 'Put a proxy in front that can route each request to the old or new system', 'Switch off the old system', 'Split the code into 20 services'], 1, 'With the proxy in place you can move one route at a time and move it back if something goes wrong.'],
    ['Which rule keeps a monolith modular?', ['Every class gets its own file', 'Modules use each other only through public interfaces and own their tables', 'All modules share one big utility package', 'Each module runs in its own container'], 1, 'Without the rule about tables, every module quietly depends on every other module.'],
  ],
  'vector-search': [
    ['You switch to a better embedding model. What must you do?', ['Nothing, vectors are compatible', 'Calculate the vectors of all items again', 'Only calculate new items with it', 'Increase the search width'], 1, 'Each model has its own space. Distances between vectors of different models mean nothing.'],
    ['Customers search for the product number “AX-4471” and find similar products, but not this one. What helps?', ['A higher search width', 'Hybrid search: combine keywords and vectors', 'Longer vectors', 'A second vector index'], 1, 'Embeddings describe meaning, and a product number has none. A keyword index finds exact strings.'],
  ],
  'llm-serving': [
    ['What usually limits how many users fit on one GPU?', ['The number of processor cores', 'Memory for the KV cache', 'The size of the hard disk', 'The number of open connections'], 1, 'The weights take a fixed part of the memory. The rest is shared by the growing caches of the running requests.'],
    ['A good signal for adding another GPU server is…', ['CPU use of the gateway', 'Queue length and used cache memory', 'The number of registered users', 'Free disk space'], 1, 'The CPU is nearly idle while the GPU is overloaded. The queue shows directly that people are waiting.'],
  ],
  recommendations: [
    ['What is training-serving skew?', ['The model is too large for the server', 'Features are calculated differently in training and in the live system', 'Users come from different countries', 'The ranking takes too long'], 1, 'The model learned with other values than it now receives, so good offline results do not carry over.'],
    ['Which source of candidates still works for a brand-new item?', ['“People like you bought this”', 'Similarity of its description or picture', 'Its number of purchases', 'Ratings by friends'], 1, 'Nobody has interacted with it yet, but its content is already known.'],
  ],
};
