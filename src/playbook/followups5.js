/* Interview follow-ups for the lessons in content/extra.js and optimization.js; longer explanations in deeper/d.js. */
export const FU5 = {
  'query-optimization': [
    ["How do you read an EXPLAIN ANALYZE output?", "Start at the most indented steps, compare estimated with actual rows, and find the step that adds the most time."],
    ["Why might the database ignore your new index?", "The filter matches too many rows, the condition hides the column, the statistics are old, or the table is simply small."],
    ["A query is fast for most customers and slow for one. Why?", "Skewed data: that customer has far more rows, so a plan that suits the others is wrong for them."],
  ],
  constraints: [
    ["Should you use ON DELETE CASCADE?", "For parts that cannot exist alone, such as order items. Use RESTRICT for anything valuable, such as invoices."],
    ["How do you add a constraint to a huge live table?", "Foreign key or CHECK: add it as NOT VALID, then run VALIDATE CONSTRAINT. UNIQUE: build the index CONCURRENTLY, then attach it."],
    ["If the app validates input, why add constraints too?", "The app gives friendly messages, but only the database sees every writer and can stop two requests racing."],
  ],
  partitioning: [
    ["Partitioning vs sharding?", "Partitions are pieces of one table on one server. Shards are spread over several servers."],
    ["When should you not partition?", "When the table still fits comfortably, or when most queries do not filter by the partition key."],
    ["How do you move a live table to partitions?", "Create a partitioned table beside it, copy every new change to it (a trigger works), backfill old rows in batches, check, then swap names."],
  ],
  'reverse-proxy': [
    ["Reverse proxy vs forward proxy?", "A reverse proxy stands in front of servers and hides them. A forward proxy stands in front of clients and acts for them."],
    ["How do you investigate a 502 or a 504?", "502 means a bad or broken answer from the app. 504 means the app did not answer in time."],
    ["What changes for the app once it sits behind a proxy?", "Every request seems to come from the proxy, so the app must read forwarded headers, and only from proxies it trusts."],
  ],
  'workers-scheduling': [
    ["What do you put in a job's payload?", "Small, stable ids and not whole objects. The worker loads the current data when it runs."],
    ["How do you handle a job that runs for an hour?", "Split it into small jobs, save progress, and renew its lease while it works."],
    ["How do you notice that a scheduled job did not run?", "Watch for the missing success. The job reports when it finishes, and an alert fires if no report arrives in time."],
  ],
  'webhook-verification': [
    ["Why must you verify the raw request body?", "The signature covers exact bytes. Parsing JSON and writing it again changes spaces or key order, so the hash differs."],
    ["How do you rotate a webhook secret without losing events?", "Accept two secrets for a while: check the new one first, then the old one, and remove the old one later."],
    ["Is an IP allow-list enough?", "No. Addresses change and can be shared, and the list does not prove that the content is unchanged. Use it only in addition."],
  ],
  'webhook-retries': [
    ["How do you handle events that arrive out of order?", "Do not rely on arrival order. Compare a version or time from the event, or fetch the current state from the provider."],
    ["What should the endpoint do before it returns 200?", "Check the signature, save the event durably, and nothing more. The real work happens afterwards in a worker."],
    ["Your endpoint was down for a day. How do you recover?", "Let the retries arrive, replay failed deliveries from the provider, and compare your data with its API."],
  ],
  'api-latency': [
    ["An endpoint is slow. What do you do first?", "Measure where the time goes with a trace, for the slow requests in particular, before changing anything."],
    ["The p50 is fine but the p99 is terrible. What are typical causes?", "Something only some requests meet: large customers, cache misses, waiting for locks or connections, garbage collection, cold starts."],
    ["Server logs say 30 ms, but users wait two seconds. Why?", "The log covers only your code. Network, handshakes, queueing, download and the browser's own work come on top."],
  ],
  'parallel-async': [
    ["What happens if one of the parallel calls fails?", "It depends on the call. A required one fails the request, an optional one gets a default. Set a timeout for each."],
    ["How do you limit parallelism?", "Allow only a fixed number at once, for example ten, with a small pool or a semaphore, and not all at the same time."],
    ["When should work stay in the request and not go to a queue?", "When the user needs the result to continue, or must learn at once that it failed."],
  ],
  compression: [
    ["gzip or Brotli?", "Brotli is usually smaller for text and best for files compressed in advance. gzip is quick and works everywhere."],
    ["When should you not compress?", "For images, video and archives, for very small responses, and where secrets are mixed with text an attacker controls."],
    ["How do you shrink a 2 MB JSON response?", "Send less first: paginate, choose fields, drop unused nesting. Compress afterwards."],
  ],
  'http-caching': [
    ["no-cache vs no-store?", "no-cache may store the response but must ask before each reuse. no-store must not save it at all."],
    ["How do you release a new version of a file cached for a year?", "Give it a new name containing a hash of its content. The old copy no longer matters."],
    ["What does the Vary header do?", "It lists request headers that change the response, so the cache stores a separate copy for each value."],
  ],
  'node-performance': [
    ["How do you find out what blocks the event loop?", "Measure event loop delay, then take a CPU profile under load and look for the widest synchronous functions."],
    ["Worker threads vs cluster?", "Worker threads take CPU-heavy tasks off the event loop in one process. Cluster runs several processes to serve more requests."],
    ["Memory keeps growing. How do you find the leak?", "Take two heap snapshots some time apart under load, compare them, and see what keeps the growing objects alive."],
  ],
  'django-performance': [
    ["select_related vs prefetch_related?", "select_related uses a JOIN for single related objects. prefetch_related runs a second query for collections."],
    ["How do you find and prevent N+1 queries?", "Use Django Debug Toolbar to see them, and assertNumQueries in tests to stop them coming back."],
    ["When do async views help in Django?", "When a view mostly waits for other services. They do not make database queries or calculations faster."],
  ],
  'fastapi-performance': [
    ["async def or def: how do you choose?", "async def only if everything slow inside is awaited. For blocking libraries use plain def, which runs in a thread pool."],
    ["How many Uvicorn workers do you run?", "About one per CPU core as a start, then load test. Count memory and database connections for each worker."],
    ["BackgroundTasks or a real queue?", "BackgroundTasks suits small jobs you can afford to lose. Use Celery or ARQ when a job must finish or takes long."],
  ],
};
