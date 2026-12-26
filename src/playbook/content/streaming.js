const s = (t, d) => ({ t, d });

export const STREAMING = [
  {
    id: 'kafka-log', n: 67, cat: 'streaming', icon: '🪵', title: 'Inside Kafka: the partitioned log',
    tagline: 'Not a queue. A diary that many readers follow at their own speed.',
    problem: "Billing, search and analytics all need every order event. With a classic queue the first reader removes the message, so the others get nothing. And when analytics had a bug last week, the old messages are long gone.",
    idea: [
      "Kafka is an **append-only log**. Producers add records at the end; records **stay** for days or weeks, read or not. Each reader just remembers its position, the **offset**. So any number of readers can follow independently, and one can go back and read last week again (**replay**).",
      "A topic is split into **partitions** so that many machines share the work. The record’s **key** decides the partition: the same key always goes to the same one, and **order is guaranteed only inside a partition**. Use the order ID as the key and the events of one order stay in order.",
      "Readers form a **consumer group**. Each partition is read by exactly **one** member, so the number of partitions is the **maximum useful parallelism**: with 6 partitions, a 7th consumer is idle. If a member dies, its partitions move to the others (a **rebalance**). **Lag**, the distance between the end of the log and your offset, is the number to watch. With **log compaction** Kafka keeps only the latest record per key, turning the log into a table you can rebuild.",
    ],
    steps: [
      s('Produce', 'hash(key) picks the partition; the record goes to its end.'),
      s('Replicate', 'Followers copy it. With `acks=all` the producer waits for them.'),
      s('Consume', 'Each member reads its partitions in batches, in order.'),
      s('Commit the offset', 'After processing. Next time, continue from there.'),
    ],
    tryIt: ['Send events for one key only: they all land in one partition, in order.', 'Set 3 partitions and 5 consumers: two consumers do nothing.', 'Make the consumers slow and watch the lag grow. Then add consumers.', 'Press “Replay from the start”: old events are processed again.'],
    terms: [s('Offset', 'A reader’s position in a partition.'), s('Consumer group', 'A team that shares the partitions.'), s('Compaction', 'Keep only the newest record for each key.')],
    use: ['Several teams need the same events.', 'High volume: clicks, logs, sensor data.', 'Feeding stream processing and keeping other databases in sync.'],
    watch: ['Adding partitions later changes which partition a key goes to and breaks the order.', 'One very busy key makes one hot partition that you cannot split.', 'For simple background jobs with retries and priorities, a queue such as SQS or RabbitMQ is easier.'],
    code: { title: 'Producer and consumer', lang: 'js', src: `await producer.send({
  topic: 'orders',
  acks: -1,                                  // wait for all in-sync replicas
  messages: [{ key: order.id, value: JSON.stringify(order) }],
});                                          // same key = same partition = in order

await consumer.subscribe({ topic: 'orders', fromBeginning: false });
await consumer.run({
  autoCommit: false,
  eachMessage: async ({ topic, partition, message }) => {
    await handle(JSON.parse(message.value));                 // must be idempotent
    await consumer.commitOffsets([{                          // only afterwards
      topic, partition, offset: String(Number(message.offset) + 1) }]);
  },
});` },
    real: 'Kafka was created at LinkedIn and described in a 2011 paper. Its speed comes from simple habits: writing sequentially, sending in batches and letting the operating system cache the files.',
    quiz: { q: 'A topic has 4 partitions and your group has 6 consumers. How many are working?', options: ['6', '4', '1', '10'], answer: 1, why: 'A partition is read by only one member of a group. Two consumers wait as spares. For more parallelism you need more partitions.' },
  },
  {
    id: 'delivery-semantics', n: 68, cat: 'streaming', icon: '📨', title: 'At-most, at-least & exactly once',
    tagline: 'Was the message lost, or handled twice? Pick your problem.',
    problem: "Your worker charges the customer, then crashes before saying “done”. The queue sends the message again. The customer pays twice.",
    idea: [
      "Between “doing the work” and “confirming it” there is always a gap where a crash can happen. Confirm **first** and you may **lose** the message (**at most once**). Do the work **first** and you may **repeat** it (**at least once**). Over an unreliable network there is no third option for the delivery itself.",
      "What people call **exactly once** means that the *effect* happens once: at-least-once delivery **plus** a receiver that recognises repeats. Store the message ID in the **same transaction** as the result; if the ID is already there, skip it. Kafka offers exactly-once inside Kafka, by committing the output and the offsets together. As soon as you send an e-mail or call a bank, you need idempotency keys (lesson 25).",
      "Also plan for the message that **always fails** (a **poison pill**). Without a limit it is retried for ever and blocks everything behind it. After a few attempts, move it to a **dead-letter queue**, raise an alert, fix the bug and send it again.",
    ],
    steps: [
      s('Work first, confirm later', 'At least once is the sensible default.'),
      s('Recognise repeats', 'A unique key per message, saved with the result.'),
      s('Retry with growing pauses', 'Most errors are temporary.'),
      s('Give up properly', 'After N attempts: dead-letter queue and an alert.'),
    ],
    tryIt: ['“Confirm first” with crashes: some orders are never charged.', '“Work first”: nobody is forgotten, but some pay twice.', 'Turn on “Remember message IDs”: everybody pays exactly once.', 'Add a poison message without a dead-letter queue: everything stops behind it.'],
    terms: [s('Acknowledgement', 'The receiver’s “done, you may delete it”.'), s('Deduplication', 'Recognising and skipping repeats.'), s('Dead-letter queue', 'A parking place for messages that keep failing.')],
    use: ['At most once: live metrics and positions, where the next one comes soon.', 'At least once + deduplication: orders, payments, e-mails.'],
    watch: ['“Exactly once” in an advert usually ends at the system’s own border.', 'If the ID and the result are saved separately, the gap is back.', 'Nobody looks into the dead-letter queue unless an alert tells them to.'],
    code: { title: 'An idempotent consumer', lang: 'js', src: `async function handle(msg) {
  await db.transaction(async (tx) => {
    const first = await tx.query(
      'INSERT INTO processed (message_id) VALUES ($1) ON CONFLICT DO NOTHING',
      [msg.id]);
    if (first.rowCount === 0) return;            // seen before: skip
    await tx.query(
      'UPDATE wallets SET balance = balance - $1 WHERE user_id = $2',
      [msg.amount, msg.userId]);
  });                                            // ID and effect: together or not at all
  await msg.ack();                               // a crash here is harmless now
}

// For outside services, pass the same ID on:
await stripe.paymentIntents.create(params, { idempotencyKey: msg.id });` },
    real: 'Amazon SQS standard queues promise at-least-once delivery and say clearly that a message may occasionally arrive more than once.',
    quiz: { q: 'What turns at-least-once delivery into an exactly-once effect?', options: ['A faster network', 'More retries', 'A receiver that recognises and skips repeated messages', 'Confirming before the work'], answer: 2, why: 'Delivery may repeat, but if repeats change nothing, the effect happens once. Save the message ID in the same transaction as the result.' },
  },
  {
    id: 'backpressure', n: 69, cat: 'streaming', icon: '🚰', title: 'Backpressure & load shedding',
    tagline: 'When too much comes in, slowing down beats falling over.',
    problem: "Requests arrive at 1,200 per second and you can handle 1,000. You put them into an unlimited queue “to be safe”. After ten minutes each request waits two minutes, everybody has left, and you work hard on answers nobody will read. Then the memory is full.",
    idea: [
      "A queue absorbs a **short burst**. It cannot fix a **lasting overload**: if more comes in than goes out, any queue grows for ever, and so does the waiting time. So every queue needs a **limit**, and you must decide what happens when it is full.",
      "**Backpressure** tells the sender to slow down: block, let the consumer **pull** at its own speed, or answer `429` / `503` with `Retry-After`. TCP does this by itself with its receive window. It is ideal when you control the sender.",
      "**Load shedding** rejects work early and cheaply when the sender will not slow down. Reject the **least important** first: background jobs before searches, searches before payments. Drop requests whose user has already given up (**deadlines**). Serving 1,000 out of 1,200 people well is much better than serving nobody.",
    ],
    steps: [
      s('Limit every queue', 'And every pool, buffer and number of parallel requests.'),
      s('Measure waiting time', 'The age of the oldest item says more than the length.'),
      s('Push back or drop', 'Early, before expensive work has started.'),
      s('Add capacity', 'Auto scaling helps after minutes. Until then, protect yourself.'),
    ],
    tryIt: ['Unlimited queue with 1,300 per second: after half a minute the useful answers drop to zero.', 'Limit the queue: the waiting time stays short and most users are served.', 'Turn on priorities: payments get through while background jobs are dropped.', 'Return to 800 per second: how long does each design need to recover?'],
    terms: [s('Backpressure', 'A signal to the sender: slow down.'), s('Load shedding', 'Rejecting some work to save the rest.'), s('Goodput', 'Useful answers per second. Not the same as throughput.')],
    use: ['APIs at the limit of their capacity.', 'Stream pipelines and importers.', 'Sale days and sudden popularity.'],
    watch: ['Clients that retry at once make the overload worse. Use pauses that grow, plus randomness.', 'Rejecting must be cheap: decide before touching the database.', 'Health checks are not to be dropped, or healthy servers get removed.'],
    code: { title: 'Limit, prioritise, reject early', lang: 'js', src: `const MAX = 200;                    // requests in progress at once
let active = 0;

app.use((req, res, next) => {
  const cheap = req.path.startsWith('/recommendations');
  const limit = cheap ? MAX * 0.7 : MAX;         // unimportant work stops first
  const late  = Number(req.get('x-deadline') ?? Infinity) < Date.now();
  if (late || active >= limit) {
    return res.set('Retry-After', '2').status(503).end();   // costs almost nothing
  }
  active += 1;
  res.on('close', () => { active -= 1; });
  next();
});

// Streams: Node pauses the reader when the writer is full
await pipeline(createReadStream('big.csv'), parser, slowDatabaseWriter);` },
    real: 'Google’s SRE book has a whole chapter on overload and describes giving each request a level of importance, so that less critical traffic is dropped first.',
    quiz: { q: 'More requests arrive than you can handle, and this will last for an hour. What does a longer queue do?', options: ['It solves the problem', 'It makes everybody wait longer, and still overflows', 'It speeds up the servers', 'It reduces the traffic'], answer: 1, why: 'A queue only moves work to later. With lasting overload, “later” never comes. Limit the queue and drop or slow down the rest.' },
  },
  {
    id: 'outbox-cdc', n: 70, cat: 'streaming', icon: '📤', title: 'Outbox & change data capture',
    tagline: 'Save to the database and publish an event, without losing either.',
    problem: "Your code saves the order, then publishes “order created”. It crashes in between. The order exists, but the warehouse never hears of it. Swap the two lines, and the warehouse ships an order that does not exist.",
    idea: [
      "Writing to two systems without a shared transaction is the **dual-write problem**. Whatever the order, a crash between them leaves the two in disagreement, and nobody gets an error message.",
      "The **transactional outbox** uses the one transaction you do have. In the **same** database transaction, save the order **and** insert the event into an `outbox` table. Both happen or neither. A separate **relay** reads the table, publishes to the broker and marks the row as sent. It may publish twice after a crash, so consumers must recognise repeats.",
      "**Change data capture (CDC)** goes one step further: it reads the database’s own **write-ahead log** and turns every change into an event. No polling, little load, and nothing is missed, not even changes made by hand. Tools like **Debezium** do this. It keeps search indexes, caches and warehouses in sync. CDC works well with an outbox: capture only that table and your internal columns stay private.",
    ],
    steps: [
      s('One transaction, two inserts', 'The order and its event.'),
      s('The relay picks it up', 'By polling, or by reading the log (CDC).'),
      s('Publish', 'The message ID is the outbox row’s ID.'),
      s('Mark as sent', 'And delete old rows regularly.'),
    ],
    tryIt: ['“Save, then publish” with a crash in between: an order without an event.', '“Publish, then save” with a crash: an event without an order.', 'With the outbox: crash whenever you like, the counts always match in the end.', 'Crash the relay after publishing: the event arrives twice, which is why consumers must recognise repeats.'],
    terms: [s('Dual write', 'Changing two systems without a common transaction.'), s('Outbox', 'A table for events that are waiting to be sent.'), s('CDC', 'Reading a database’s log as a stream of events.')],
    use: ['Microservices that save data and announce it.', 'Keeping Elasticsearch, caches and warehouses up to date.', 'Moving to a new database without downtime.'],
    watch: ['The outbox table grows quickly. Clean it up.', 'A CDC reader that stops makes PostgreSQL keep its log files until the disk is full. Monitor the replication slot.', 'Raw CDC events expose your table structure to other teams.'],
    code: { title: 'Outbox with a polling relay', lang: 'js', src: `// The request: a single transaction
await db.transaction(async (tx) => {
  const { id } = await tx.one('INSERT INTO orders (...) VALUES (...) RETURNING id');
  await tx.none(\`INSERT INTO outbox (topic, key, payload)
                 VALUES ('orders', $1, $2)\`, [id, { type: 'OrderCreated', id }]);
});

// The relay: a separate process, several copies may run
async function relay() {
  await db.transaction(async (tx) => {
    const rows = await tx.any(\`SELECT * FROM outbox WHERE sent_at IS NULL
      ORDER BY id LIMIT 100 FOR UPDATE SKIP LOCKED\`);
    for (const r of rows) await broker.publish(r.topic, r.key, r.payload, { id: r.id });
    if (rows.length) await tx.none(
      'UPDATE outbox SET sent_at = now() WHERE id = ANY($1)', [rows.map((r) => r.id)]);
  });
}` },
    real: 'Debezium is an open-source CDC platform that reads the logs of PostgreSQL, MySQL, MongoDB and others and usually writes to Kafka. It has built-in support for the outbox pattern.',
    quiz: { q: 'Why does the outbox pattern never lose an event?', options: ['The broker is very reliable', 'The event is saved in the same transaction as the business data', 'It sends every event three times', 'It uses two-phase commit'], answer: 1, why: 'If the order exists, the event row exists too. The relay can try again as often as needed until it is published.' },
  },
  {
    id: 'stream-processing', n: 71, cat: 'streaming', icon: '🌊', title: 'Stream processing: windows & watermarks',
    tagline: 'Calculate while the data flows, even when it arrives late.',
    problem: "“How many orders per minute, right now?” Phones lose their connection and send events minutes later. If you count when events **arrive**, the tunnel on the train line shows up in your business numbers.",
    idea: [
      "A stream never ends, so you cannot wait for “all” the data. You cut it into **windows**. **Tumbling**: fixed blocks, 12:00 to 12:01, 12:01 to 12:02. **Sliding** (hopping): the last 5 minutes, recalculated each minute. **Session**: a user’s activity until a pause of, say, 30 minutes.",
      "Every event has two times: **event time**, when it happened, and **processing time**, when you saw it. Correct results use event time. But then: when is a window **finished**? A **watermark** is the system’s estimate that “I have probably seen everything up to 12:01”. When it passes the end of the window, the result is published.",
      "A longer wait gives more complete results that come later. A shorter one is fast but misses late events. You can also publish an early result and **correct** it, or send very late events to a separate place. The processor keeps **state** (the running counts) and saves **checkpoints** so it can continue after a crash.",
    ],
    steps: [
      s('Read the event time', 'From the event, never from the server’s clock.'),
      s('Put it into its window', 'Per key: per shop, per user.'),
      s('Move the watermark', 'Newest event time minus the wait you allow.'),
      s('Publish and clean up', 'Then decide what happens to later arrivals.'),
    ],
    tryIt: ['Count by processing time with many late events: the bars are wrong.', 'Switch to event time with a wait of 0: late events are dropped.', 'Raise the wait until nothing is lost, and see the cost: results come later.', 'Turn on corrections: fast first results, right in the end.'],
    terms: [s('Event time', 'When it really happened.'), s('Watermark', '“I do not expect anything older than this.”'), s('Checkpoint', 'A saved copy of the state, for restarting.')],
    use: ['Live dashboards, fraud detection, alerts.', 'Counting ad clicks for billing.', 'Updating recommendations while people browse.'],
    watch: ['One silent source can stop the watermark, and with it all results.', 'State grows with the number of keys. Set a time limit.', 'If a report once per hour is enough, a simple batch job is far easier.'],
    code: { title: 'Orders per minute with Flink SQL', lang: 'sql', src: `CREATE TABLE orders (
  shop_id  STRING,
  amount   DECIMAL(10, 2),
  ts       TIMESTAMP(3),
  WATERMARK FOR ts AS ts - INTERVAL '30' SECOND   -- wait 30 s for late events
) WITH ('connector' = 'kafka', 'topic' = 'orders', 'format' = 'json'
        /* ... */);

SELECT shop_id, window_start, count(*) AS orders, sum(amount) AS revenue
FROM TABLE(TUMBLE(TABLE orders, DESCRIPTOR(ts), INTERVAL '1' MINUTE))
GROUP BY shop_id, window_start, window_end;` },
    real: 'Google’s “Dataflow Model” paper (2015) shaped these ideas, which you now find in Apache Beam, Flink and Spark Structured Streaming.',
    quiz: { q: 'What does a longer watermark delay give you?', options: ['Faster and more complete results', 'More complete results, but later', 'Less memory use', 'Exactly-once delivery'], answer: 1, why: 'You wait longer for stragglers, so fewer are missed, but each result is published later and more windows stay in memory.' },
  },
  {
    id: 'mapreduce', n: 72, cat: 'streaming', icon: '🧺', title: 'Batch processing: MapReduce & Spark',
    tagline: 'A job too big for one machine: split it, sort it, combine it.',
    problem: "You have 10 TB of logs and want to count visits per page. One machine reading 200 MB per second needs 14 hours, and starts from zero if it crashes at hour 13.",
    idea: [
      "**MapReduce** splits a job into three parts. **Map**: many machines each read a piece of the data and output `(key, value)` pairs, like `(/home, 1)`. **Shuffle**: pairs with the same key travel to the same machine. **Reduce**: that machine combines them: `(/home, 5321)`. You write two small functions; the framework does the rest, including restarting pieces that fail.",
      "Two rules make it fast. **Move the code to the data**, because the program is small and the data is huge. And shrink the **shuffle**, the expensive network part: add up locally first (a **combiner**).",
      "**Spark** follows the same idea but keeps data in **memory** between steps and plans the whole chain at once, so repeated work is much faster. The typical enemy is **skew**: one key with half of all the data makes one machine work for hours while the others wait. **Batch versus stream**: batch is simpler, cheaper and easy to repeat; streams are fresh. The **lambda** architecture ran both in parallel; the **kappa** architecture keeps only the stream and replays the log.",
    ],
    steps: [
      s('Split', 'Cut the input into blocks of, for example, 128 MB.'),
      s('Map', 'Each worker handles its block and adds up locally.'),
      s('Shuffle', 'hash(key) decides which reducer gets it.'),
      s('Reduce', 'Combine the values and write the output files.'),
    ],
    tryIt: ['Run the word count with 3 mappers and follow a word through the steps.', 'Turn on the combiner and compare the pairs sent over the network.', 'Kill a mapper: only its piece is repeated.', 'Use the skewed text: one reducer gets most of the work.'],
    terms: [s('Shuffle', 'Moving pairs so that equal keys meet.'), s('Combiner', 'A small local reduce before the network.'), s('Skew', 'One key has far more data than the others.')],
    use: ['Nightly reports, training data, search indexes.', 'Large corrections: “recalculate everything since January”.', 'Any job where hours are acceptable.'],
    watch: ['Outputs should be written to a new place and swapped in at the end, so a repeat is harmless.', 'Thousands of tiny files are slow. Merge them.', 'If the data fits on one machine, use one machine. DuckDB on a laptop beats many clusters.'],
    code: { title: 'Word count, twice', lang: 'python', src: `# The idea, in plain Python
def map_fn(line):
    for word in line.split():
        yield word, 1

def reduce_fn(word, counts):
    return word, sum(counts)

# The same with Spark, on a cluster
(spark.read.json("s3://logs/2026/*/")
   .where("status = 200")
   .groupBy("page")                      # this causes the shuffle
   .count()                              # partial sums first, automatically
   .write.mode("overwrite")
   .parquet("s3://reports/page_views/"))` },
    real: 'Google published MapReduce in 2004, Hadoop brought it to everybody, and today most people write SQL or Spark while the same map, shuffle and reduce steps happen underneath.',
    quiz: { q: 'Your Spark job has 200 tasks. 199 finish in a minute, one runs for two hours. What is the likely cause?', options: ['Too little disk space', 'Skew: one key has most of the data', 'The network is down', 'Too many machines'], answer: 1, why: 'All records with the same key go to one task. Handle the giant key separately, or add a random suffix (salting) and combine in a second step.' },
  },
  {
    id: 'sketches', n: 73, cat: 'streaming', icon: '🎲', title: 'HyperLogLog, Count-Min & Top-K',
    tagline: 'Count billions with a few kilobytes, if “almost right” is enough.',
    problem: "“How many different people visited today?” To count exactly you must remember every visitor ID: gigabytes per page, per day. And “what are the 10 most played songs right now?” needs a counter for each of 100 million songs.",
    idea: [
      "**Sketches** are tiny data structures that give an **approximate** answer with a known error. You trade 1 or 2% accuracy for a thousand times less memory. And two sketches can be **merged**, so every server can count on its own and you combine them later.",
      "**HyperLogLog** counts **different** things. Hash each ID and look at the leading zeros. A hash that begins with 10 zeros appears about once in 1,000 IDs, so seeing one suggests about 1,000 different visitors. By averaging many small counters, Redis needs only **12 KB** for billions of visitors with an error of about 0.8%.",
      "**Count-Min Sketch** answers “**how often** did I see X?” It is a small table with several rows. Each item adds 1 to one cell per row; the answer is the **smallest** of its cells. It may count **too high** because of collisions, never too low. Add a small **heap** and you have the **Top-K** list: the heavy hitters stand out clearly.",
    ],
    steps: [
      s('Hash the item', 'The hash spreads everything evenly.'),
      s('Update a few cells', 'Fixed memory, however much data comes.'),
      s('Merge', 'HLL: take the maximum. Count-Min: add.'),
      s('Answer with an error range', '“About 1.02 million, ± 1%”.'),
    ],
    tryIt: ['Add 100,000 visitors to HyperLogLog and compare the estimate with the truth.', 'Add the same visitors again: the estimate does not move.', 'Make the Count-Min table very small: rare items are counted far too high.', 'Make it wider: the top songs are right with very little memory.'],
    terms: [s('Cardinality', 'The number of different things.'), s('Heavy hitter', 'An item that appears unusually often.'), s('Mergeable', 'Partial results can be combined without losing accuracy.')],
    use: ['Unique visitors, unique search terms.', 'Trending topics, top products, finding attackers by IP.', 'Database query planners, which estimate how many different values a column has.'],
    watch: ['Not for bills or votes.', 'You cannot list the members or remove a single one from a HyperLogLog.', 'For “trending now” use one sketch per minute and merge the latest ones; otherwise old hits stay on top for ever.'],
    code: { title: 'Ready to use in Redis', lang: 'bash', src: `# Unique visitors, 12 KB at most per key
PFADD visitors:2026-03-01 user:17 user:42 user:17
PFCOUNT visitors:2026-03-01                      # 2
PFMERGE visitors:march visitors:2026-03-01 visitors:2026-03-02

# Top-K (Redis 8, or the RedisBloom module)
TOPK.RESERVE songs 10 2000 7 0.92
TOPK.ADD songs "song:981" "song:12" "song:981"
TOPK.LIST songs WITHCOUNT

# Count-Min Sketch: 0.1% error, 99% certainty
CMS.INITBYPROB plays 0.001 0.01
CMS.INCRBY plays "song:981" 1` },
    real: 'BigQuery, Snowflake and others offer approximate distinct counts (`APPROX_COUNT_DISTINCT`) based on HyperLogLog-like sketches, because an exact count over billions of rows is slow and expensive.',
    quiz: { q: 'A Count-Min Sketch says that a song was played 500 times. What do you know?', options: ['Exactly 500', 'At least 500', 'At most 500', 'Nothing'], answer: 2, why: 'Collisions can only add to a cell. The estimate is never too low, so the true number is 500 or less.' },
  },
  {
    id: 'olap', n: 74, cat: 'streaming', icon: '🏢', title: 'OLTP vs OLAP: warehouses & columns',
    tagline: 'Why reports belong in a different kind of database.',
    problem: "The finance team runs “revenue per country for two years” on the live database. It reads 200 million rows. Checkout becomes slow for everyone, every Monday at nine.",
    idea: [
      "There are two kinds of work. **OLTP** (transactions): many tiny operations, such as “show order 981” or “reduce the stock by 1”. **OLAP** (analysis): few huge questions that read millions of rows but only a **few columns**. One database is rarely good at both.",
      "The difference is the layout on disk. A **row store** keeps all the fields of one order together. A **column store** keeps all the amounts together, all the countries together, and so on. A report on 2 of 50 columns then reads only those 2. And similar values next to each other **compress** extremely well, often 5 to 10 times. The disadvantage: changing single rows is slow.",
      "So you copy data from the live databases to a **warehouse** (BigQuery, Snowflake, Redshift, ClickHouse). Today it is usually **ELT**: load the raw data, then transform it with SQL. A **data lake** keeps raw files cheaply in object storage (Parquet). A **lakehouse** (Iceberg, Delta Lake) adds tables, transactions and versions to those files.",
    ],
    steps: [
      s('Take the data out gently', 'From a replica or through change data capture.'),
      s('Load it in columns', 'Warehouse tables or Parquet files, split by date.'),
      s('Shape it for questions', 'One table of facts (sales), with descriptions around it.'),
      s('Ask', 'Dashboards and reports never touch the live database.'),
    ],
    tryIt: ['Row store, report on 1 column: nearly everything that is read is wasted.', 'Switch to the column store: only the needed column is read.', 'Now “Show one whole order”: here the row store wins.', 'Turn on compression and compare the bytes.'],
    terms: [s('OLTP / OLAP', 'Running the business / understanding the business.'), s('Parquet', 'A widely used column file format.'), s('Star schema', 'A central table of events, surrounded by tables that describe them.')],
    use: ['Warehouse: company reports and dashboards.', 'ClickHouse, Druid or Pinot: fast analysis inside a product, on fresh data.', 'Lake: cheap storage for raw data and machine learning.'],
    watch: ['Many warehouses charge for the data they read. `SELECT *` costs real money.', 'A lake without a catalogue and owners becomes a swamp.', 'Before you buy anything: a read replica and a few summary tables may be enough.'],
    code: { title: 'Row file against column file', lang: 'sql', src: `-- DuckDB, on your own laptop
COPY (SELECT * FROM read_csv('orders.csv'))
  TO 'orders.parquet' (FORMAT parquet, COMPRESSION zstd);

-- Reads only two columns, and skips blocks outside the dates
SELECT country, sum(amount) AS revenue
FROM 'orders.parquet'
WHERE created_at >= DATE '2025-01-01'
GROUP BY country ORDER BY revenue DESC;

-- BigQuery: divide by day and sort by country, so less is read (and paid for)
CREATE TABLE shop.orders
PARTITION BY DATE(created_at) CLUSTER BY country AS
SELECT * FROM raw.orders;` },
    real: 'Google’s Dremel paper (2010) showed how to search trillions of rows in seconds with columns and thousands of machines. BigQuery is its public descendant, and Parquet took over its storage ideas.',
    quiz: { q: 'Why is a column store fast for “total revenue per country”?', options: ['It has more indexes', 'It reads only the two columns it needs, and they compress well', 'It keeps everything in memory', 'It has no joins'], answer: 1, why: 'A row store must read whole orders with all their fields. The column store ignores the other 48 columns completely.' },
  },
  {
    id: 'event-sourcing', n: 75, cat: 'streaming', icon: '🧾', title: 'Event sourcing',
    tagline: 'Do not store the balance. Store everything that happened.',
    problem: "The balance is 340, and the customer says it should be 540. Your table shows only the latest value. How did it get there? Nobody can say.",
    idea: [
      "Normally you save the **current state** and overwrite the past. With **event sourcing** you save the **facts**: “opened”, “deposited 500”, “withdrew 160”. Facts are never changed or deleted. The current state is **calculated** by replaying them. A bank statement works exactly like this.",
      "This gives you a perfect history, the ability to ask **“what did it look like on 3 March?”**, and new views of old data: write a new calculation and replay everything. Mistakes are corrected with a **new** event, not by editing.",
      "Replaying thousands of events for each read would be slow, so you save a **snapshot** now and then and replay only what came after. For lists and searches you keep **projections**, ready-made tables built from the events (this is CQRS, lesson 24). The price is real: more code, eventually consistent views, and events that live for ever, so their format must remain readable for years. Use it for the few parts where history **is** the business.",
    ],
    steps: [
      s('Check the rule', 'Replay the account: is there enough money?'),
      s('Append the event', 'Only if nobody else has added one meanwhile (expected version).'),
      s('Update the projections', 'Balances, lists, search. Rebuildable at any time.'),
      s('Save a snapshot', 'For example after every 100 events.'),
    ],
    tryIt: ['Deposit and withdraw a few times, then drag the time slider back.', 'Press “New question”: a report nobody planned, answered from old events.', 'Correct a mistake: a new event is added, and the old one stays.', 'Turn on snapshots and compare how many events are replayed.'],
    terms: [s('Event', 'A fact in the past tense: OrderShipped.'), s('Projection', 'A view calculated from the events.'), s('Snapshot', 'A saved state, so you need not start from zero.')],
    use: ['Accounts, wallets, stock, insurance claims.', 'Where auditors ask “who changed what, and when?”', 'Undo, and going back in time.'],
    watch: ['Do not use it for the whole application. Most screens are simple CRUD.', 'Privacy laws require deletion. Keep personal data outside, or encrypt it per person and throw away the key.', 'Never change the meaning of an old event. Create a new version.'],
    code: { title: 'State is a reduce over events', lang: 'js', src: `const apply = (state, e) => {
  switch (e.type) {
    case 'Deposited': return { ...state, balance: state.balance + e.amount };
    case 'Withdrawn': return { ...state, balance: state.balance - e.amount };
    default: return state;                       // unknown events are ignored
  }
};

async function withdraw(id, amount) {
  const snap   = await store.latestSnapshot(id) ?? { version: 0, balance: 0 };
  const events = await store.eventsAfter(id, snap.version);
  const state  = events.reduce(apply, snap);
  if (state.balance < amount) throw new Error('Not enough money');
  // fails if somebody else appended in the meantime: read again and retry
  await store.append(id, { type: 'Withdrawn', amount },
                     { expectedVersion: snap.version + events.length });
}` },
    real: 'Accountants have worked this way for centuries: a ledger is never erased, mistakes are corrected with another entry. Git also stores history and calculates your current files from it.',
    quiz: { q: 'A wrong deposit of 100 was recorded. How do you fix it in an event-sourced system?', options: ['Delete the event', 'Edit the amount to 0', 'Add a new correcting event of −100', 'Restore a backup'], answer: 2, why: 'Events are facts and stay unchanged. The correction is a fact too, and the history shows both.' },
  },
];
