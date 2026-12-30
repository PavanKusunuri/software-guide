export const MORE6 = [
  {
    id: 'schema-evolution', n: 71, cat: 'architecture', icon: '🧬', title: 'Schema evolution & compatibility',
    tagline: 'Change your data formats while old and new code keep talking.',
    problem: "A service adds a required field to its event. Consumers that have not been upgraded crash on every message, and the queue fills with poison events.",
    idea: [
      "In a distributed system producers and consumers deploy at different times, so old and new versions always coexist. **Backward compatible**: new code can read old data. **Forward compatible**: old code can read new data. **Full** compatibility means both, which is the goal for events, APIs and stored files.",
      "Safe changes: **add optional fields** with defaults, ignore unknown fields (the \"tolerant reader\"), and widen types carefully. Unsafe: removing a field that readers require, renaming a field in a name-based format such as JSON, changing a type, making an optional field required or reusing a field number or name with a new meaning. Formats like **Protobuf** and **Avro** make this explicit with field ids and schemas.",
      "Enforce it with a **schema registry** that rejects incompatible changes in CI, add a **version** or schema id to every message, and when you must break compatibility publish a **new topic or API version** and migrate consumers (like the expand/contract flow in lesson 47). Plan deprecation windows and monitor who still uses the old version.",
    ],
    steps: [
      { t: 'Choose a format', d: 'Protobuf, Avro or versioned JSON.' },
      { t: 'Change additively', d: 'New optional fields with defaults.' },
      { t: 'Check in CI', d: 'Registry rejects breaking changes.' },
      { t: 'Deprecate slowly', d: 'Dual-publish, migrate, then remove.' },
    ],
    tryIt: ['Add an optional field: both old and new readers work.', 'Rename a field and watch old consumers break.', 'Make an optional field required and see old data fail.', 'Turn on the registry check to block the bad change.'],
    terms: [{ t: 'Backward compatible', d: 'New readers accept old data.' }, { t: 'Forward compatible', d: 'Old readers accept new data.' }, { t: 'Schema registry', d: 'A service that stores schemas and checks compatibility.' }],
    use: ['Event streams and message queues.', 'Public and internal APIs.', 'Files and caches that outlive deployments.'],
    watch: ['Renames break name-based formats such as JSON.', 'Never reuse field numbers or names.', 'Consumers must ignore unknown fields.'],
    code: { title: 'Compatible evolution in Protobuf', lang: 'proto', src: `syntax = "proto3";

message OrderPlaced {
  string order_id   = 1;
  int64  amount_cents = 2;
  string currency   = 3;
  // v2: added later. Old readers ignore it; new readers see "" for old messages.
  string coupon_code = 4;
  // v3: a field was removed: reserve it so nobody reuses the number or name
  reserved 5;
  reserved "legacy_flag";
}
// CI: buf breaking --against '.git#branch=main'   (fails the build on incompatible changes)` },
    real: 'Confluent Schema Registry enforces compatibility for Kafka; Google evolves Protobuf messages across thousands of services; Stripe versions its API by date to avoid breaking clients.',
    quiz: { q: 'Which change is safe for old consumers?', options: ['Adding an optional field with a default', 'Renaming a field but keeping its type', 'Removing a required field that looks unused'], answer: 0, why: 'Old readers simply ignore a field they do not know, and new readers can default it when absent.', notes: ['', 'Old consumers look for the old name and find nothing.', 'Old readers that require it will fail to read the record.'] },
  },
  {
    id: 'search-ranking', n: 72, cat: 'database', icon: '🎯', title: 'Search relevance & ranking',
    tagline: 'Finding documents is easy; putting the best one first is the craft.',
    problem: "A search for \"red running shoes\" returns a red sock in first place because it repeats the word \"red\" ten times, while the best-selling shoe is on page three.",
    idea: [
      "After the inverted index finds candidates (lesson 36), **ranking** orders them. The classic signal is **TF-IDF / BM25**: a term counts more when it is frequent in the document (with diminishing returns and length normalisation) and rare across the corpus. Field **boosts** make a title match worth more than a body match.",
      "Modern search blends many signals: text score, **freshness**, **popularity** (sales, clicks), personalisation, price and stock, and **semantic** similarity from embeddings (lesson 60). **Hybrid search** combines keyword and vector scores, and a second-stage **reranker** (often a machine-learned model) reorders the top few hundred results.",
      "Quality is measured, not guessed: build a set of queries with judged results, track **precision@k**, **recall** and **NDCG**, and run online **A/B tests** (lesson 37) on click-through and conversion. Handle typos (fuzzy matching), synonyms, stemming and autocomplete, and watch latency, since ranking happens on every keystroke.",
    ],
    steps: [
      { t: 'Retrieve candidates', d: 'Inverted index and/or vector search.' },
      { t: 'Score', d: 'BM25 plus field boosts and signals.' },
      { t: 'Rerank', d: 'Learned model on the top results.' },
      { t: 'Measure', d: 'Offline metrics and live A/B tests.' },
    ],
    tryIt: ['Set the title boost to 0 (text score only) and spot the red sock at the top.', 'Raise the title boost.', 'Add popularity as a signal and watch bestsellers rise.', 'Add freshness and see a new item move up.'],
    terms: [{ t: 'BM25', d: 'A term-frequency ranking function with length normalisation.' }, { t: 'NDCG', d: 'A metric that rewards putting relevant results near the top.' }, { t: 'Reranker', d: 'A second model that reorders top candidates.' }],
    use: ['E-commerce and marketplace search.', 'Documentation and support search.', 'Feeds and recommendations.'],
    watch: ['Over-weighting popularity buries new items.', 'Unmeasured tweaks hurt other queries.', 'Rerankers add latency.'],
    code: { title: 'Weighted ranking: a title match counts 3x (Elasticsearch function_score)', lang: 'json', src: `{
  "query": { "function_score": {
    "query": { "multi_match": {
      "query": "red running shoes",
      "fields": ["title^3", "brand^2", "description"],
      "fuzziness": "AUTO" } },
    "functions": [
      { "field_value_factor": { "field": "sales_30d", "modifier": "log2p", "factor": 0.4, "missing": 0 } },
      { "gauss": { "published_at": { "origin": "now", "scale": "60d", "decay": 0.7 } } }
    ],
    "score_mode": "multiply", "boost_mode": "multiply"
  } }
}` },
    real: 'Elasticsearch, Solr and OpenSearch use BM25 by default; Amazon and Google rerank with learned models; Algolia and Typesense package typo tolerance and ranking rules.',
    quiz: { q: 'What does BM25 mainly reward?', options: ['Terms frequent in this document but rare overall', 'Documents that repeat a common word most often', 'Documents whose meaning is closest to the query'], answer: 0, why: 'Rare terms carry more information, and saturation plus length normalisation stop keyword stuffing.', notes: ['', 'Common words carry little weight, and extra repeats count less and less.', 'That is semantic (vector) search. BM25 matches words.'] },
  },
  {
    id: 'time-series', n: 73, cat: 'database', icon: '📈', title: 'Time-series databases',
    tagline: 'Store a billion data points per day and still query them in milliseconds.',
    problem: "10,000 sensors report every second. A general-purpose table balloons to billions of rows, indexes crawl, and the dashboard that asks for \"average per minute over the last week\" times out.",
    idea: [
      "Time-series data is **append-mostly**, ordered by time and queried by **time range** and **aggregation**. Time-series databases (TimescaleDB, InfluxDB, Prometheus, ClickHouse) partition data into **time chunks**, so a recent-data query touches few chunks and old chunks can be dropped cheaply.",
      "They use **columnar compression** (timestamps and values compress extremely well, often 10-20×), efficient **delta encoding**, and **continuous aggregates**: pre-computed rollups (per minute, hour, day) so dashboards read small tables. Apply **retention** and **downsampling**: keep raw data for 7 days, 1-minute averages for 90 days, hourly forever.",
      "The main hazard is **cardinality**: every unique combination of tags (lesson 65) is a separate series, so a tag like user id explodes storage and slows queries. Batch writes, buffer through a queue (lesson 8) and handle late and out-of-order points. Tag by host, region and service, not by unbounded ids.",
    ],
    steps: [
      { t: 'Ingest in batches', d: 'Append points with a timestamp and tags.' },
      { t: 'Chunk by time', d: 'Partitions make range queries cheap.' },
      { t: 'Roll up', d: 'Continuous aggregates for dashboards.' },
      { t: 'Expire', d: 'Downsample and drop old raw data.' },
    ],
    tryIt: ['Query a week of raw data and note the rows scanned.', 'Query the 1-minute rollup instead.', 'Shorten raw retention and see storage fall.', 'Add a high-cardinality tag and watch series explode.'],
    terms: [{ t: 'Hypertable / chunk', d: 'A table split automatically into time partitions.' }, { t: 'Downsampling', d: 'Replacing fine-grained data with coarser aggregates.' }, { t: 'Cardinality', d: 'The number of distinct series.' }],
    use: ['Metrics and monitoring.', 'IoT and sensor data.', 'Financial ticks and usage analytics.'],
    watch: ['High-cardinality tags.', 'Late and out-of-order data.', 'Forgetting retention policies.'],
    code: { title: 'TimescaleDB: chunks, rollups and retention', lang: 'sql', src: `CREATE TABLE readings (ts timestamptz NOT NULL, sensor_id int, temp double precision);
SELECT create_hypertable('readings', 'ts', chunk_time_interval => INTERVAL '1 day');

CREATE MATERIALIZED VIEW readings_1m WITH (timescaledb.continuous) AS
SELECT time_bucket('1 minute', ts) AS minute, sensor_id, avg(temp) AS avg_temp, max(temp) AS max_temp
FROM readings GROUP BY minute, sensor_id;

SELECT add_continuous_aggregate_policy('readings_1m',
  start_offset => INTERVAL '2 hours', end_offset => INTERVAL '1 minute', schedule_interval => INTERVAL '1 minute');
SELECT add_retention_policy('readings', INTERVAL '7 days');       -- raw data expires; rollup stays
ALTER TABLE readings SET (timescaledb.compress, timescaledb.compress_segmentby = 'sensor_id');
SELECT add_compression_policy('readings', INTERVAL '1 day');      -- columnar compression of old chunks` },
    real: 'Prometheus is the common choice for Kubernetes metrics; InfluxDB and TimescaleDB serve IoT; Uber open-sourced M3, and ClickHouse powers many analytics dashboards.',
    quiz: { q: 'Why do dashboards read continuous aggregates instead of raw points?', options: ['Pre-computed rollups mean far fewer rows to scan', 'Raw points are deleted as soon as they are aggregated', 'Rollups are more accurate than raw points'], answer: 0, why: 'A per-minute rollup is a tiny fraction of the raw rows, so wide time-range queries stay fast.', notes: ['', 'Deleting raw data is a separate retention rule.', 'Rollups lose detail, for example short spikes.'] },
  },
  {
    id: 'graph-databases', n: 74, cat: 'database', icon: '🕸️', title: 'Graph databases',
    tagline: 'When the relationships are the question, not the rows.',
    problem: "\"Friends of friends who like the same band and live in my city.\" In SQL this becomes a chain of self-joins that gets much slower with each hop, and nobody can read the query.",
    idea: [
      "A **graph database** stores **nodes** (entities), **edges** (relationships) and **properties** on both. The key idea in native graph databases is **index-free adjacency**: each node points directly to its neighbours, so following a relationship costs about the same whether the graph has a thousand nodes or a billion. A traversal costs in proportion to the part of the graph it touches, not the total size, though it still grows quickly with each hop because neighbours multiply.",
      "Queries express **patterns**: Cypher's `(a:Person)-[:FOLLOWS]->(b)-[:LIKES]->(band)`. Typical uses: **social networks**, **recommendations** (people who bought X also bought Y), **fraud rings** (shared devices, cards, addresses), **knowledge graphs**, access-control hierarchies and routing.",
      "Limits: graphs are awkward for bulk aggregations and tabular reports, and **sharding** a highly connected graph is hard because edges cross partitions. Beware **supernodes** (a celebrity with millions of edges). Many teams keep SQL as the source of truth and project a graph for relationship queries (lesson 49), or use a graph layer inside an existing database.",
    ],
    steps: [
      { t: 'Model entities', d: 'Nodes with labels and properties.' },
      { t: 'Connect them', d: 'Typed, directed edges.' },
      { t: 'Match a pattern', d: 'Describe the shape you want.' },
      { t: 'Traverse', d: 'Follow pointers hop by hop.' },
    ],
    tryIt: ['Find friends-of-friends with 1, 2, 3 hops.', 'Compare join cost to traversal cost as hops grow.', 'Untick the index on the edges table and watch the join work jump.', 'Say what one friend with a million followers would do to the traversal.'],
    terms: [{ t: 'Index-free adjacency', d: 'Nodes hold direct references to neighbours.' }, { t: 'Traversal', d: 'Walking edges from node to node.' }, { t: 'Supernode', d: 'A node with an enormous number of edges.' }],
    use: ['Recommendations and social graphs.', 'Fraud and identity-link detection.', 'Knowledge graphs and dependency analysis.'],
    watch: ['Supernodes cause slow traversals.', 'Poor fit for heavy aggregation.', 'Partitioning connected data is hard.'],
    code: { title: 'Friends-of-friends recommendation (Cypher)', lang: 'cypher', src: `// People you may know: 2 hops away, not already connected, ranked by mutual friends
MATCH (me:Person {id: $userId})-[:FOLLOWS]->(friend)-[:FOLLOWS]->(candidate:Person)
WHERE candidate <> me AND NOT (me)-[:FOLLOWS]->(candidate)
RETURN candidate.id AS id, candidate.name AS suggestion, count(DISTINCT friend) AS mutuals
ORDER BY mutuals DESC
LIMIT 10;

// Fraud ring: accounts sharing a device with a flagged account
MATCH (bad:Account {flagged: true})-[:USES]->(d:Device)<-[:USES]-(other:Account)
RETURN other.id, collect(DISTINCT d.id) AS sharedDevices;` },
    real: 'Neo4j popularised the model; LinkedIn, Meta and Pinterest rely on graph stores for social features; banks use graph analysis to uncover fraud rings; Amazon Neptune offers it managed.',
    quiz: { q: 'Why do graph databases handle multi-hop queries well?', options: ['Each node links directly to its neighbours, so a hop is cheap', 'Every possible path is pre-computed when data is written', 'Joins run in memory, so table size does not matter'], answer: 0, why: 'Traversal cost depends on the neighbours visited, not on the total size of tables being joined.', notes: ['', 'There are far too many paths to store. They are walked at query time.', 'A graph database follows links instead of joining tables.'] },
  },
  {
    id: 'payment-ledger', n: 75, cat: 'architecture', icon: '💳', title: 'Payment systems & ledgers',
    tagline: 'Money must add up, always, even when everything fails.',
    problem: "A customer is charged twice because the app retried a timed-out call. A refund fails halfway. At month end the books are off by $4,312 and nobody can explain where it went.",
    idea: [
      "Treat money as **immutable double-entry records**. A **ledger** is an append-only list of entries where every transaction has equal **debits and credits** that sum to zero, so money is never created or destroyed, only moved between accounts. Balances are derived by summing entries (lesson 59), never overwritten. Store amounts as **integers in minor units** (cents), never floats, with a currency code.",
      "Payments cross unreliable networks, so every call needs an **idempotency key** (lesson 25) and a state machine (`created → authorised → captured → settled / failed / refunded`). Use the **outbox** (lesson 49) to publish events reliably, **sagas** (lesson 32) for multi-step flows, and run **reconciliation** jobs that compare your ledger with the payment processor's and bank statements to find mismatches.",
      "Add **audit logs**, strict access control, **PCI DSS** scope reduction (let the processor tokenise card numbers so you never store them), fraud checks and clear handling of timeouts: an unknown result must be **queried**, not blindly retried or assumed failed. Corrections are new reversing entries, never edits.",
    ],
    steps: [
      { t: 'Create with an idempotency key', d: 'Safe to retry the same request.' },
      { t: 'Authorise and capture', d: 'Explicit states with legal transitions.' },
      { t: 'Post ledger entries', d: 'Balanced debits and credits, atomically.' },
      { t: 'Reconcile', d: 'Daily comparison with the processor and bank.' },
    ],
    tryIt: ['Retry a timed-out charge without an idempotency key: double charge.', 'Add the key and retry again.', 'With atomic posting on, check that debit and credit are both there.', 'Turn atomic posting off, send a charge and see the books stop balancing.'],
    terms: [{ t: 'Double-entry', d: 'Every transaction records equal debits and credits.' }, { t: 'Reconciliation', d: 'Comparing your records against external ones.' }, { t: 'Tokenisation', d: 'Replacing card numbers with safe references.' }],
    use: ['Payments and wallets.', 'Marketplaces and payouts.', 'Any system that tracks balances.'],
    watch: ['Floats for money.', 'Retrying without idempotency.', 'Editing history instead of reversing.'],
    code: { title: 'Atomic double-entry posting (SQL + idempotency)', lang: 'sql', src: `-- one statement, so the transfer and its entries are saved together or not at all
WITH t AS (
  INSERT INTO transfers (id, idempotency_key, amount_cents, currency)
  VALUES (gen_random_uuid(), 'req-7f3a', 2500, 'USD')
  ON CONFLICT (idempotency_key) DO NOTHING          -- a retried request gets no row back...
  RETURNING id, amount_cents
)
INSERT INTO ledger_entries (transfer_id, account_id, direction, amount_cents)
SELECT t.id, e.account_id, e.direction, t.amount_cents      -- ...so it posts no entries either
FROM t, (VALUES ('cust:42', 'debit'), ('merchant:9', 'credit')) AS e(account_id, direction);

-- monitor: this must always return no rows (every transfer nets to zero)
SELECT transfer_id FROM ledger_entries
GROUP BY transfer_id HAVING SUM(CASE direction WHEN 'credit' THEN amount_cents ELSE -amount_cents END) <> 0;` },
    real: 'Stripe, Square and Adyen expose idempotency keys; Modern Treasury and Formance sell ledger infrastructure; Uber and Airbnb have published ledger redesigns to make money movement auditable.',
    quiz: { q: 'Why store money as integers in minor units?', options: ['Floating-point rounding makes totals drift', 'Integers use less space than decimals', 'Decimal types cannot be indexed'], answer: 0, why: 'Binary floats cannot represent many decimal amounts exactly, so cents as integers keep sums exact.', notes: ['', 'The space saved is tiny. Correct sums are the reason.', 'They can be indexed, and exact decimals are also safe for money.'] },
  },
  {
    id: 'notifications', n: 76, cat: 'architecture', icon: '🔔', title: 'Notification systems',
    tagline: 'Deliver the right message once, on the right channel, at the right time.',
    problem: "A flash sale triggers 5 million push notifications, some users get the same alert three times, others get it at 3 a.m., the email provider throttles you, and unsubscribed users still receive messages.",
    idea: [
      "A notification service sits behind a queue (lesson 8). Producers publish an **event** (\"order shipped\"); the service resolves **who** (user preferences, locale, quiet hours, unsubscribes), **what** (templates per channel) and **how** (push, email, SMS, in-app), then hands off to **provider workers**: APNs/FCM for push, SES/SendGrid for email, Twilio for SMS. Separate queues per channel and priority keep OTP codes from waiting behind marketing blasts.",
      "Delivery is **at least once**, so use an **idempotency key per user and notification** (lesson 25) for **deduplication**. Provide **retries with backoff** (lesson 16), a **dead-letter queue**, provider **failover**, per-provider **rate limits** (lesson 54) and **batching** for fan-out (lesson 48). Track the lifecycle: queued, sent, delivered, opened, failed, with webhooks from providers.",
      "Respect users: **preferences and consent**, frequency caps, digests, time-zone aware scheduling, and legal requirements (unsubscribe links, GDPR/TCPA). Treat transactional messages (receipts, security) as higher priority than promotional ones, and monitor deliverability, bounces and complaint rates, since a poor sender reputation sends everything to spam.",
    ],
    steps: [
      { t: 'Receive event', d: 'Published once from the producing service.' },
      { t: 'Decide', d: 'Preferences, caps, quiet hours, dedupe.' },
      { t: 'Render and enqueue', d: 'Template per channel, priority queue.' },
      { t: 'Send and track', d: 'Provider call, retries, delivery receipts.' },
    ],
    tryIt: ['Send a blast with one shared queue: OTPs are delayed.', 'Split priority queues and resend.', 'Retry a failed send without dedupe: duplicates.', 'Turn on quiet hours and preferences: the night sends stop.'],
    terms: [{ t: 'Dead-letter queue', d: 'Where messages go after repeated failures.' }, { t: 'Deliverability', d: 'The share of messages that reach the inbox.' }, { t: 'Frequency cap', d: 'A limit on messages per user per period.' }],
    use: ['Transactional alerts and OTPs.', 'Marketing and lifecycle campaigns.', 'In-app inboxes and digests.'],
    watch: ['Shared queues let bulk traffic block critical messages.', 'Duplicates on retries.', 'Ignoring unsubscribes is illegal and damages reputation.'],
    code: { title: 'Priority queues with dedupe (BullMQ)', lang: 'js', src: `const critical = new Queue('notify-critical');   // OTP, security alerts
const bulk     = new Queue('notify-bulk');       // marketing

export async function notify(userId, type, payload) {
  const prefs = await prefsFor(userId);
  const urgent = ['otp', 'security'].includes(type);
  if (!urgent && !prefs.allows(type)) return;                    // unsubscribed: drop it
  if (!urgent && inQuietHours(prefs)) return defer(userId, type, payload);
  const channel = prefs.channelFor(type);                        // push | email | sms
  const q = urgent ? critical : bulk;
  await q.add(channel, { userId, type, payload }, {
    jobId: \`\${userId}|\${type}|\${payload.eventId}\`,              // same event => same job, while it is kept
    attempts: 5, backoff: { type: 'exponential', delay: 2000 },
    removeOnFail: false,                                         // keep for the dead-letter review
  });
}` },
    real: 'Airbnb, Uber and LinkedIn run dedicated notification platforms; Firebase Cloud Messaging and APNs deliver push; Courier, Knock and OneSignal productise routing and preferences.',
    quiz: { q: 'Why separate critical and bulk notification queues?', options: ['So an OTP does not wait behind a marketing blast', 'So each message is delivered exactly once', 'So bulk messages can be sent in strict order'], answer: 0, why: 'Head-of-line blocking would delay urgent messages while millions of low-priority items drain.', notes: ['', 'Separate queues do not remove duplicates. You need idempotency for that.', 'Order is not the goal. Bulk messages rarely need one.'] },
  },
  {
    id: 'geospatial', n: 77, cat: 'database', icon: '📍', title: 'Geospatial indexing',
    tagline: 'Find the nearest driver among millions without checking every one.',
    problem: "A rider opens the app and you must find drivers within 2 km. Computing the distance to all 2 million drivers on every request takes seconds and melts the database.",
    idea: [
      "Spatial indexes turn \"nearby\" into a cheap lookup. A **geohash** encodes latitude and longitude into a string where a shared prefix means the same rectangular cell; nearby points usually share prefixes, so a prefix query finds candidates. **Google S2** and **Uber H3** divide the globe into hierarchical cells (squares and hexagons) with fairly even sizes and easy neighbour lookup.",
      "Alternative structures: **quadtrees** (recursively split dense areas), **R-trees** (bounding rectangles, used by PostGIS) and **k-d trees**. The usual query is: find the cell of the point, search it **and its neighbours** (edge effects!), then compute exact distances with the **haversine** formula on the small candidate set and sort.",
      "Moving objects need **high write rates**: keep live positions in memory (Redis GEO commands) and shard by cell. Choose the **cell size** to match the search radius, handle **hot cells** (a stadium after a game), and remember the poles and the date line. Hexagons give uniform neighbour distance, which suits surge pricing and heatmaps.",
    ],
    steps: [
      { t: 'Encode the location', d: 'Point → cell id (geohash, S2, H3).' },
      { t: 'Index by cell', d: 'Map cell → entities.' },
      { t: 'Query neighbours', d: 'Cell plus surrounding cells.' },
      { t: 'Refine', d: 'Exact distance filter and sort.' },
    ],
    tryIt: ['Search all drivers without an index and count distance checks.', 'Turn on the grid index and compare.', 'Make the cell larger and see more candidates.', 'Untick the 8 neighbouring cells and see why they must be searched.'],
    terms: [{ t: 'Geohash', d: 'A string encoding of a lat/lng cell; shared prefix = nearby.' }, { t: 'H3', d: 'Uber’s hexagonal hierarchical grid.' }, { t: 'Haversine', d: 'Great-circle distance between two coordinates.' }],
    use: ['Ride-hailing and delivery matching.', 'Store locators and maps.', 'Geofencing and surge pricing.'],
    watch: ['Searching only one cell misses points across the edge.', 'Hot cells overload a shard.', 'Cell size must match the query radius.'],
    code: { title: 'Nearby search with Redis GEO and a grid fallback', lang: 'js', src: `// Live driver positions in Redis (sorted set under the hood, geohash scores)
await redis.geoadd('drivers', lng, lat, driverId);

const near = await redis.geosearch(
  'drivers', 'FROMLONLAT', riderLng, riderLat,
  'BYRADIUS', 2, 'km', 'ASC', 'COUNT', 20, 'WITHDIST');          // nearest 20 within 2 km

// Do-it-yourself grid. Own cell + 8 neighbours only guarantees a radius of one cell width,
// so size cells to the radius: 0.03 degrees is about 3.3 km north-south (less east-west).
const cell = (lat, lng, s = 0.03) => [Math.floor(lat / s), Math.floor(lng / s)];
export function candidates(lat, lng, grid, s = 0.03) {
  const [cy, cx] = cell(lat, lng, s), out = [];
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++)   // own cell + 8 neighbours
    out.push(...(grid.get(\`\${cy + dy}:\${cx + dx}\`) ?? []));
  return out;                                                      // then filter by haversine
}` },
    real: 'Uber built H3 for dispatch and pricing; Google S2 underlies Maps and Foursquare; MongoDB and PostGIS ship geospatial indexes; Redis GEO powers many lightweight matchers.',
    quiz: { q: 'Why search neighbouring cells as well as the point’s own cell?', options: ['Nearby points can lie just across a cell border', 'Each point is stored in several cells, so all must be read', 'One cell is too small to hold enough results'], answer: 0, why: 'A point near an edge may be closer to entities in the adjacent cell than to those in its own.', notes: ['', 'A point is stored in exactly one cell at a given precision.', 'You can pick a bigger cell, but its borders cause the same problem.'] },
  },
  {
    id: 'video-streaming', n: 78, cat: 'scale', icon: '🎬', title: 'Video streaming pipelines',
    tagline: 'From an uploaded file to smooth playback on a bad connection.',
    problem: "A creator uploads a 4K file. Viewers on fibre want 4K, viewers on a train want a small stream, TVs want one codec and phones another, and playback must never stall.",
    idea: [
      "The pipeline: **upload** (chunked and resumable, directly to object storage), **transcode** into a **ladder** of resolutions and bitrates (240p…4K) and codecs (H.264, VP9, AV1) using parallel workers pulling from a queue (lesson 8), then **package** into small **segments** (2-6 s) with a **manifest** (HLS or MPEG-DASH).",
      "Playback uses **adaptive bitrate streaming (ABR)**: the player downloads the manifest and measures its throughput and buffer; it switches between ladder rungs segment by segment, trading quality for continuity. Segments are plain HTTP files, so a **CDN** (lesson 5) caches them close to viewers; popular titles are pre-positioned on edge boxes (Netflix Open Connect).",
      "Splitting the file into independent **chunks** lets transcoding parallelise and failed chunks retry alone (idempotent jobs). Add **DRM** and signed URLs for protected content, thumbnails, captions, and per-title encoding to save bandwidth. **Live** streaming adds low-latency protocols (LL-HLS, WebRTC) and trades latency for stability.",
    ],
    steps: [
      { t: 'Upload', d: 'Resumable chunks into object storage.' },
      { t: 'Transcode', d: 'Parallel jobs build the bitrate ladder.' },
      { t: 'Package and cache', d: 'Segments and manifest on the CDN.' },
      { t: 'Adapt', d: 'Player picks a rung per segment.' },
    ],
    tryIt: ['Throttle bandwidth and watch the player drop quality.', 'Disable adaptive bitrate: buffering appears.', 'Add transcode workers and watch processing time shrink.', 'Raise the average bandwidth and watch the player climb the quality ladder.'],
    terms: [{ t: 'ABR', d: 'Adaptive bitrate: switching quality to match bandwidth.' }, { t: 'Manifest', d: 'The playlist listing available renditions and segments.' }, { t: 'Transcoding', d: 'Converting video to other sizes and codecs.' }],
    use: ['VOD platforms and lessons.', 'Social video.', 'Live broadcasts and events.'],
    watch: ['Transcoding is CPU-heavy and costly.', 'Storing every rendition of every video adds up.', 'Long segments delay startup and live latency.'],
    code: { title: 'Bitrate ladder with ffmpeg and an HLS master playlist', lang: 'bash', src: `# One input -> three renditions, 4 second segments
ffmpeg -i input.mp4 \\
  -filter_complex "[0:v]split=3[a][b][c];[a]scale=-2:1080[v1];[b]scale=-2:720[v2];[c]scale=-2:360[v3]" \\
  -map "[v1]" -c:v:0 libx264 -b:v:0 5000k -map "[v2]" -c:v:1 libx264 -b:v:1 2800k -map "[v3]" -c:v:2 libx264 -b:v:2 800k \\
  -map a:0 -map a:0 -map a:0 -c:a aac \\
  -force_key_frames "expr:gte(t,n_forced*4)" -f hls -hls_time 4 -hls_playlist_type vod \\
  -var_stream_map "v:0,a:0 v:1,a:1 v:2,a:2" -master_pl_name master.m3u8 out_%v/index.m3u8

# master.m3u8 lists each rung; the player switches between them per segment
# #EXT-X-STREAM-INF:BANDWIDTH=5000000,RESOLUTION=1920x1080` },
    real: 'Netflix encodes per title and serves from Open Connect appliances; YouTube transcodes into many formats at upload; Twitch uses low-latency HLS for live.',
    quiz: { q: 'What lets a player keep playing smoothly as bandwidth changes?', options: ['Adaptive bitrate: choosing the quality again for each segment', 'Buffering much more video before playback starts', 'Choosing the best quality once, when playback starts'], answer: 0, why: 'The player measures throughput and requests lower or higher quality segments as conditions change.', notes: ['', 'That delays the start, and a long slowdown still empties the buffer.', 'Bandwidth changes later, so a single choice soon becomes wrong.'] },
  },
  {
    id: 'platform-iac', n: 79, cat: 'reliability', icon: '🧱', title: 'Platform engineering & Infrastructure as Code',
    tagline: 'Make the safe way the easy way, and put infrastructure in version control.',
    problem: "Production was built by hand-clicking in a console two years ago. No one can recreate it, staging differs from prod in ways nobody remembers, and every team invents its own deploy pipeline.",
    idea: [
      "**Infrastructure as Code** (Terraform, Pulumi, CloudFormation) describes servers, networks and databases in files stored in Git. Changes go through **review**, **plan** (a preview of the diff) and **apply**, giving repeatability, an audit trail, a way back to an earlier version (though not to deleted data) and the ability to rebuild an environment (lesson 62). Keep **state** safe (remote, locked), avoid **drift** (manual changes) by detecting and reconciling it, and split code into reusable **modules**.",
      "**GitOps** extends the idea: Git is the source of truth and a controller (Argo CD, Flux) continuously reconciles the cluster to it, the same control loop as Kubernetes (lesson 67). Add **policy as code** (OPA) so unsafe changes, like public buckets, fail in CI before they exist.",
      "**Platform engineering** builds an **internal developer platform**: self-service \"golden paths\" (templates for a new service with CI/CD, observability and security built in) so product teams ship quickly without becoming infrastructure experts. Treat the platform as a product with users, documentation and feedback, and measure it with deployment frequency, lead time and failure rate (DORA metrics).",
    ],
    steps: [
      { t: 'Describe', d: 'Infrastructure in code, in Git.' },
      { t: 'Plan and review', d: 'See the diff before it happens.' },
      { t: 'Apply and reconcile', d: 'Pipelines or GitOps controllers.' },
      { t: 'Offer golden paths', d: 'Self-service templates for teams.' },
    ],
    tryIt: ['Make a manual change and watch drift appear.', 'Rebuild the environment under each operating model.', 'Apply a policy that blocks a public bucket.', 'Switch to GitOps, make a manual change and watch it get reverted.'],
    terms: [{ t: 'Drift', d: 'Real infrastructure differing from its code.' }, { t: 'GitOps', d: 'Git as the single source of truth, applied by a controller.' }, { t: 'Golden path', d: 'A supported, easy default way to build and ship.' }],
    use: ['Reproducible environments.', 'Faster, safer team onboarding.', 'Compliance and audit.'],
    watch: ['Unprotected state files hold secrets.', 'Big-bang modules are hard to change.', 'A platform nobody wants is shelfware.'],
    code: { title: 'A reusable module and a policy guard (Terraform + OPA)', lang: 'hcl', src: `module "orders_db" {
  source         = "git::https://git.example.com/platform/modules//postgres?ref=v2.3.0"
  name           = "orders"
  instance_class = "db.r6g.large"
  multi_az       = true
  backup_days    = 14
  tags           = { team = "orders", env = "prod", cost-center = "1234" }   # lesson 40
}

# policy/deny_public_buckets.rego  (runs in CI against \`terraform show -json plan\`)
# package terraform
# deny contains msg if {
#   some r in input.resource_changes
#   r.type == "aws_s3_bucket_public_access_block"
#   r.change.after.block_public_acls == false
#   msg := sprintf("%s allows public ACLs", [r.address])
# }` },
    real: 'HashiCorp Terraform and Pulumi dominate IaC; Argo CD and Flux power GitOps; Spotify’s Backstage and similar portals deliver golden paths; the DORA research links these practices to delivery performance.',
    quiz: { q: 'What problem does GitOps controller reconciliation solve?', options: ['Drift between declared and actual state', 'Merge conflicts between two infrastructure changes', 'Bugs in the declared configuration'], answer: 0, why: 'The controller continuously compares Git with the cluster and corrects any manual divergence.', notes: ['', 'Git and code review deal with those before the controller sees them.', 'The controller applies what Git says, including the mistakes.'] },
  },
  {
    id: 'data-privacy', n: 80, cat: 'architecture', icon: '🛡️', title: 'Data privacy & GDPR engineering',
    tagline: 'Design systems that can find, export and truly delete a person’s data.',
    problem: "A user asks you to delete their account. Their data lives in the main database, three caches, a search index, analytics, backups and logs, and nobody knows every place it is stored.",
    idea: [
      "Privacy regulations (GDPR, CCPA) give people rights to **access**, **export**, **correct** and **erase** their data, and require **purpose limitation**, **data minimisation** and a lawful basis for processing, such as **consent**. Engineering turns these into design: know your **data map** (what personal data is where), collect only what you need, set **retention** limits, and record **consent** with timestamps and purpose.",
      "Techniques: **encrypt** personal data and separate identifiers from content, use **pseudonymisation** (replace identity with a token held in one vault), **tokenise** sensitive fields, and enable **crypto-shredding**: encrypt each user's data with its own key and delete the key to render every copy, including backups, unreadable. Propagate deletes through events (lesson 49) to caches, search, warehouses and processors, with an audit trail.",
      "Keep personal data out of **logs and traces** (lesson 65), restrict access by role, store data in the right **region** (data residency), and run **privacy reviews** for new features. Plan a **breach** response (GDPR gives 72 hours to notify the regulator). Privacy by design is far cheaper than retrofitting it.",
    ],
    steps: [
      { t: 'Map the data', d: 'Where each personal field is stored and why.' },
      { t: 'Minimise and protect', d: 'Collect less; encrypt and pseudonymise.' },
      { t: 'Honour requests', d: 'Export and erase across every store.' },
      { t: 'Prove it', d: 'Audit logs and retention jobs.' },
    ],
    tryIt: ['Delete a user and see which stores still hold data.', 'Turn on event-driven erasure propagation.', 'Enable per-user keys and crypto-shred the backups.', 'Untick “Personal data written to logs” and delete again: the logs come clean.'],
    terms: [{ t: 'Pseudonymisation', d: 'Replacing identifiers with tokens, keeping the mapping separate.' }, { t: 'Crypto-shredding', d: 'Deleting an encryption key to destroy all copies of data.' }, { t: 'Data minimisation', d: 'Collecting only what is necessary.' }],
    use: ['Any product with EU or California users.', 'Healthcare and finance.', 'B2B customers with compliance reviews.'],
    watch: ['Backups, logs and analytics often forgotten.', 'Third-party processors hold copies too.', 'Consent must be specific and revocable.'],
    code: { title: 'Per-user key and erasure event (Node.js)', lang: 'js', src: `// Encrypt personal fields with a per-user data key wrapped by the KMS
export async function saveProfile(userId, profile) {
  const key = await keyFor(userId);                          // generated once, stored wrapped in KMS
  await db.profiles.upsert({ userId, blob: encrypt(JSON.stringify(profile), key) });
}

export async function eraseUser(userId) {
  await db.users.markErased(userId);                         // stop all processing immediately
  await outbox.publish('user.erased', { userId });           // caches, search, warehouse consume this
  await keys.delete(userId);                                 // crypto-shred: the wrapped data key, backups of it too
  audit.log({ action: 'erasure', userId: hash(userId), at: new Date() });   // a hashed id is still personal data: restrict this log
}` },
    real: 'GDPR fines can reach 4% of global annual turnover, and Meta was fined €1.2 billion in 2023; platforms such as OneTrust and Ketch, and the open-source Fides, help manage consent and requests.',
    quiz: { q: 'How does crypto-shredding delete data held in backups?', options: ['It deletes the encryption key, so no copy can be read', 'It overwrites the user\'s rows in each backup file', 'It encrypts the backups again with a new key'], answer: 0, why: 'Without the per-user key the ciphertext in every copy is unrecoverable.', notes: ['', 'Rewriting old backups is slow and risky. This technique avoids it.', 'Whoever has the new key could still read the data.'] },
  },
];
