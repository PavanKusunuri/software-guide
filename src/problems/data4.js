export const BATCH4 = [
  {
    id: 'job-scheduler', cat: 'core', icon: '⏰', title: 'Distributed job scheduler', tagline: 'Run millions of scheduled and delayed jobs on time, exactly once as far as possible.',
    freq: 'Common', level: 'Senior', minutes: 45,
    prompt: 'Design a distributed job scheduler (like cron at scale, or Airflow/Quartz as a service). Users register one-off and recurring jobs; the system runs them on time on a fleet of workers and survives node failures.',
    req: {
      functional: ['Schedule a job once or with a cron expression', 'Execute jobs on workers with retries and timeouts', 'Cancel, pause and view job status and history', 'Optional dependencies between jobs'],
      nonfunctional: ['Jobs start within a second or two of their scheduled time', 'No job is lost; each runs at least once (aim for effectively once)', 'Scales to tens of millions of jobs and thousands of runs per second', 'No single point of failure'],
      out: ['Workflow DAG engines with complex branching', 'The business logic of the jobs themselves'],
    },
    estimate: {
      assume: ['20M scheduled jobs defined, 100M executions per day', 'Burst: many jobs fire at the top of the minute or hour (cron effect)', 'Record per job ~1 KB, run history 200 B'],
      rows: [
        ['Average executions', '~1.2K/s', '100M ÷ 86,400'],
        ['Top-of-hour burst', '~20K/s for several seconds', 'Jobs clustered at :00'],
        ['Job definitions', '~20 GB', '20M × 1 KB'],
        ['History per day', '~20 GB', '100M × 200 B'],
      ],
      takeaway: 'Not a storage problem. The difficulty is **finding due jobs efficiently**, **not running them twice**, and **absorbing the top-of-the-minute burst** while surviving scheduler and worker crashes.',
    },
    api: [
      { m: 'POST', p: '/v1/jobs', d: 'Body `{ name, schedule (cron or runAt), payload, retryPolicy, timeoutSec, idempotencyKey }`. Returns `201 { jobId }`.' },
      { m: 'DELETE', p: '/v1/jobs/{id}', d: 'Cancels future runs. `POST /v1/jobs/{id}/pause` and `/resume` likewise.' },
      { m: 'GET', p: '/v1/jobs/{id}/runs', d: 'Execution history with status, attempts and duration.' },
    ],
    data: [
      { name: 'jobs', store: 'Sharded DB', fields: 'job_id, schedule, payload, next_run_at, status, owner, version', why: 'Source of truth. `next_run_at` is indexed so due jobs are found with a range scan.' },
      { name: 'runs', store: 'Wide-column / DB', fields: 'run_id, job_id, scheduled_for, started_at, status, attempt, worker', why: 'Append-heavy history, needed for retries and auditing.' },
      { name: 'Ready queue', store: 'Message queue', fields: 'run_id + payload', why: 'Decouples "decide it is due" from "execute it" and distributes work to workers.' },
    ],
    arch: {
      intro: 'Scheduler nodes each own a slice of the job table, poll for jobs whose `next_run_at` is due, atomically claim them and publish a run to a queue. Workers pull runs, execute, and report back.',
      tiers: [
        { n: 'API', nodes: [['api', 'Job API']] },
        { n: 'Storage', nodes: [['db', 'Job store', 'sharded; index on next_run_at'], ['hist', 'Run history']] },
        { n: 'Scheduling', nodes: [['s1', 'Scheduler node 1', 'owns shards 0–7'], ['s2', 'Scheduler node 2', 'owns shards 8–15'], ['coord', 'Coordination', 'leases / leader election']] },
        { n: 'Dispatch', nodes: [['q', 'Ready queue'], ['dlq', 'Dead-letter queue']] },
        { n: 'Execution', nodes: [['w', 'Worker fleet', 'autoscaled']] },
      ],
      paths: [
        { name: 'A job fires', steps: [
          { nodes: ['api', 'db'], text: 'A user registers `0 * * * *`. The API stores the job with `next_run_at` set to the next hour.' },
          { nodes: ['s1', 'db'], text: 'Scheduler 1, owning that shard, polls every second for jobs with `next_run_at <= now`.' },
          { nodes: ['s1', 'db'], text: 'It **claims** each job with a conditional update (compare-and-set on `version`) that also advances `next_run_at` to the next occurrence. Only one scheduler can win the claim.' },
          { nodes: ['s1', 'q'], text: 'It publishes a run message to the **ready queue**.' },
          { nodes: ['q', 'w', 'hist'], text: 'A worker takes the message, marks the run started, executes with a timeout, and records the result.' },
        ] },
        { name: 'Worker crashes', steps: [
          { nodes: ['w', 'q'], text: 'A worker takes a run but dies mid-execution. The queue message was never acknowledged.' },
          { nodes: ['q', 'w'], text: 'After the **visibility timeout** the message becomes visible again and another worker runs it (at-least-once).' },
          { nodes: ['w', 'dlq'], text: 'After the maximum attempts the run goes to the **dead-letter queue** and an alert fires. Jobs must be idempotent.' },
        ] },
      ],
    },
    deep: [
      { t: 'Finding due jobs efficiently', body: ['Scanning 20M jobs every second is impossible. Index `next_run_at` and query a small window: `WHERE next_run_at <= now AND shard = ? LIMIT 1000`. Alternatives are an in-memory **timing wheel or priority queue** per scheduler loaded from the DB, or a **sorted set** (score = run time) polled with a range query.', 'Partition jobs by hash of `job_id` into many shards and have each scheduler own some shards, so polling scales linearly.'] },
      { t: 'Avoiding double execution', body: ['Two scheduler nodes must not both fire the same occurrence. Use an **atomic claim**: update `next_run_at` and `version` in one conditional write, and only the winner publishes. For shard ownership use **leases** from a coordination service with fencing tokens so a paused (zombie) scheduler cannot act after its lease expires.', 'Even so, queues and retries are at-least-once, so tell users to make jobs **idempotent**; give each run a stable `run_id` they can dedupe on.'] },
      { t: 'The top-of-the-minute burst', body: ['Many cron jobs fire at `:00`. Smooth the burst by jittering optionally-flexible jobs, buffering in the queue and autoscaling workers on queue depth. Keep scheduler work minimal (claim and enqueue), because executing happens elsewhere.', 'Guard against misfire after downtime: policy per job to **skip, run once, or catch up** missed occurrences.'] },
      { t: 'Retries, timeouts and long jobs', body: ['Per-job retry policy with exponential backoff and jitter. Enforce execution timeouts; for long jobs have workers **heartbeat** to extend their lease so a slow but healthy job is not reassigned. Report a stuck run (no heartbeat) as failed and retry.'] },
    ],
    failures: [
      ['Scheduler node dies', 'Its shards are not polled', 'Lease expires, another node takes the shards; polling window catches up (misfire policy)'],
      ['Duplicate fire', 'Job runs twice', 'Atomic claim + run id + idempotent jobs'],
      ['Queue backlog', 'Late jobs', 'Autoscale workers, priorities, alert on scheduling delay'],
      ['Poison job', 'Retries forever', 'Max attempts then DLQ and owner notification'],
    ],
    tradeoffs: [
      ['Polling the DB by time window', 'One timer per job', 'Simple, robust and scales with shards'],
      ['At-least-once + idempotent jobs', 'Exactly-once', 'True exactly-once is not achievable across arbitrary workers'],
      ['Queue between scheduler and workers', 'Scheduler runs jobs', 'Isolation, backpressure and independent scaling'],
      ['Leases with fencing', 'A single global leader', 'No bottleneck; failover without split brain'],
    ],
    evolve: [
      ['Single node', 'A cron daemon or a library with a database lock.'],
      ['Distributed', 'Sharded job table, lease-based scheduler ownership, queue and worker pool.'],
      ['Platform', 'Multi-tenant quotas, priorities, DAG dependencies, per-region scheduling.'],
    ],
    answer: [
      'I would store jobs in a **sharded database** with an index on `next_run_at`. Each **scheduler node** owns some shards via **leases** and polls every second for due jobs. For each due job it makes an **atomic conditional update** that advances `next_run_at` to the next cron occurrence; only the winner publishes a run to a **ready queue**.',
      '**Workers** pull runs, execute with a timeout and heartbeat, and write results to history. If a worker dies, the unacknowledged message reappears and another worker retries, so delivery is **at-least-once** and jobs should be **idempotent**, with a stable run id to dedupe. After the maximum attempts, runs go to a **dead-letter queue**.',
      'To handle the top-of-the-minute burst I buffer in the queue and autoscale workers on queue depth, and I define a **misfire policy** (skip, run once or catch up) for downtime. Fencing tokens prevent a zombie scheduler from acting after losing its lease.',
    ],
    mistakes: ['One in-memory timer per job in one process', 'No story for a scheduler crash or duplicate fire', 'Running the job inside the scheduler', 'Forgetting a misfire policy'],
    followups: [
      { q: 'How do you support job dependencies (B after A)?', hint: 'Model a DAG: store dependencies, mark B runnable only when all parents succeeded, usually by a controller reacting to completion events.' },
      { q: 'How do you scale the polling?', hint: 'More shards and more scheduler nodes; poll only a small near-future window; use a time-bucketed index or in-memory timing wheel.' },
      { q: 'How would you do delayed one-off jobs at huge scale?', hint: 'Time-bucketed storage (one partition per minute) and a worker that loads the next bucket; or a delay queue feature in the broker.' },
      { q: 'Exactly-once execution: possible?', hint: 'Not generally. You get effectively-once by combining at-least-once delivery with idempotent handlers or transactional outputs.' },
    ],
    quiz: { q: 'Two scheduler nodes both see a job is due. What prevents the job from being scheduled twice?', options: ['Hoping their clocks differ', 'An atomic conditional update (claim) that only one node can win', 'Running only one scheduler ever', 'Sleeping a random time'], answer: 1, why: 'A compare-and-set on version while advancing next_run_at means exactly one scheduler succeeds in claiming that occurrence.' },
    canvas: { needs: [['app', 'Job API and scheduler nodes'], ['sqldb', 'Durable job definitions with a next_run_at index'], ['shard', 'Partition jobs so schedulers scale linearly'], ['coord', 'Leases and fencing for shard ownership'], ['queue', 'Ready queue between scheduler and workers'], ['worker', 'Worker fleet executes jobs'], ['monitor', 'Scheduling delay and DLQ alerts']], good: ['client', 'gateway', 'lb', 'nosql', 'sched', 'cache', 'notify', 'replica', 'stream'] },
    related: [['playbook', 'leader-election', 'Leader election'], ['playbook', 'queues', 'Queues'], ['playbook', 'idempotency', 'Idempotency keys']],
  },

  {
    id: 'ad-click-aggregation', cat: 'money', icon: '🖱️', title: 'Ad click aggregation', tagline: 'Count billions of clicks accurately, in near real time, for billing and dashboards.',
    freq: 'Moderate', level: 'Senior', minutes: 45,
    prompt: 'Design a system that aggregates ad clicks. Advertisers see clicks per ad per minute (and up-to-the-minute dashboards), and the numbers are used for billing, so they must be accurate.',
    req: {
      functional: ['Ingest click events from ad servers', 'Aggregate clicks per ad and time window (minute, hour, day)', 'Query the number of clicks for an ad over a time range', 'Filter by dimensions such as country or campaign'],
      nonfunctional: ['Accuracy matters: duplicates and loss are unacceptable (billing)', 'Dashboards updated within a minute', 'Handle late and out-of-order events', 'Scale to 1B clicks per day with spikes'],
      out: ['Fraud ML models (mention as an input)', 'Ad serving and auctions'],
    },
    estimate: {
      assume: ['1 billion clicks per day, peak 5× average', 'Event ~100 bytes', '2M distinct ads, retain raw 30 days, aggregates 2 years'],
      rows: [
        ['Average QPS', '~11.5K/s', '1B ÷ 86,400'],
        ['Peak QPS', '~58K/s', '5× average'],
        ['Raw per day', '~100 GB', '1B × 100 B'],
        ['Aggregate rows per day', '~2.9B max (minute × ad), far fewer in practice', '1,440 minutes × 2M ads upper bound'],
      ],
      takeaway: 'It is a **stream-aggregation** problem with an **accuracy** requirement. The architecture centres on a **durable log**, **stream processing with windows**, **deduplication**, and a **batch reconciliation** layer to guarantee correct billing.',
    },
    api: [
      { m: 'POST', p: 'internal: click event {clickId, adId, ts, userHash, country}', d: 'Ad servers publish click events to the ingest log with a unique `clickId`.' },
      { m: 'GET', p: '/v1/ads/{adId}/clicks?from=&to=&granularity=minute&country=', d: 'Reads pre-aggregated counts from the OLAP store.' },
    ],
    data: [
      { name: 'Raw click log', store: 'Durable log + object storage (Parquet)', fields: 'click_id, ad_id, ts, user_hash, country, ip', why: 'Immutable source of truth; allows replay and reconciliation.' },
      { name: 'Aggregates', store: 'OLAP / time-series store (columnar)', fields: '(ad_id, minute, country) → click_count, unique_users', why: 'Fast range queries and group-bys on pre-aggregated data.' },
      { name: 'Dedupe state', store: 'Stream processor state / Redis with TTL', fields: 'click_id → seen', why: 'Remove duplicates that arrive from retries.' },
    ],
    arch: {
      intro: 'Clicks flow into a partitioned log. A stream processor deduplicates, aggregates in event-time windows and writes results to an analytics store. A nightly batch job recomputes from raw data to catch anything the stream missed.',
      tiers: [
        { n: 'Sources', nodes: [['ads', 'Ad servers / click redirectors']] },
        { n: 'Ingest', nodes: [['log', 'Partitioned log', 'partition by ad id']] },
        { n: 'Stream path', nodes: [['dedupe', 'Dedupe'], ['agg', 'Windowed aggregation', 'event time, watermarks'], ['olap', 'OLAP store']] },
        { n: 'Batch path', nodes: [['lake', 'Raw event storage'], ['batch', 'Reconciliation job']] },
        { n: 'Serving', nodes: [['qs', 'Query service'], ['bill', 'Billing system']] },
      ],
      paths: [
        { name: 'Click to dashboard', steps: [
          { nodes: ['ads', 'log'], text: 'A click hits the redirect service, which publishes `{clickId, adId, ts, …}` to the **log**, partitioned by ad id so one ad is processed together.' },
          { nodes: ['log', 'lake'], text: 'In parallel the raw events are archived to **object storage** for replay and reconciliation.' },
          { nodes: ['log', 'dedupe'], text: 'The stream job drops events whose `clickId` was already seen within the dedupe window.' },
          { nodes: ['dedupe', 'agg'], text: 'It counts clicks in **1-minute event-time tumbling windows**. A **watermark** waits a bit for late events before closing a window.' },
          { nodes: ['agg', 'olap', 'qs'], text: 'Window results are upserted to the OLAP store; dashboards query it with sub-second latency.' },
        ] },
        { name: 'Reconciliation', steps: [
          { nodes: ['lake', 'batch'], text: 'Each night a batch job recomputes exact counts from the **raw events** (deduped), including events that arrived very late.' },
          { nodes: ['batch', 'olap', 'bill'], text: 'It overwrites the stream-produced aggregates for that day. **Billing uses the reconciled numbers.**' },
        ] },
      ],
    },
    deep: [
      { t: 'Event time, windows and late data', body: ['Aggregate by when the click **happened** (event time), not when it arrived (processing time), otherwise delays distort counts. Use **tumbling windows** (fixed, non-overlapping minutes). A **watermark** says "I assume no events older than T minus X will arrive"; windows close after it. Events later than the allowed lateness are sent to a side output and corrected by the batch job.'] },
      { t: 'Accuracy: duplicates and exactly-once', body: ['Duplicates come from client retries and at-least-once delivery. Dedupe on `clickId` with a bounded-time state (a few minutes to hours) and make the **sink idempotent**: writing a window result keyed by `(ad, window)` overwrites rather than adds.', 'Stream systems offer exactly-once state semantics through checkpointing; combined with an idempotent upsert sink you get effectively exactly-once results.'] },
      { t: 'Lambda vs Kappa', body: ['**Lambda** runs a fast approximate stream path plus an exact batch path and reconciles. **Kappa** uses only streaming and reprocesses by replaying the log when logic changes.'], options: [
        ['Lambda', 'Exact batch results for billing; stream for freshness', 'Two code paths to maintain'],
        ['Kappa', 'One code path; replay the log to fix bugs', 'Reprocessing large history through streaming can be slow and expensive'],
      ], pick: 'For billing, keep a **batch reconciliation** over raw data even if the main path is streaming; accuracy beats elegance.' },
      { t: 'Hot ads and partitioning', body: ['A viral ad creates a hot partition. Pre-aggregate locally in the stream workers (**partial counts**) and merge them, or split a hot key across sub-partitions with a salt and combine. Choose the OLAP store for fast range scans and group-by on dimensions, and keep dimension cardinality bounded.'] },
    ],
    failures: [
      ['Stream job crashes', 'Counts delayed', 'Checkpoints and replay from the log offsets; no data lost'],
      ['Late events beyond the watermark', 'Window already emitted', 'Side output plus batch reconciliation'],
      ['Duplicate click events', 'Overbilling', 'Dedupe on click id and idempotent upserts'],
      ['Hot partition', 'Lag for one advertiser', 'Salting, local pre-aggregation'],
    ],
    tradeoffs: [
      ['Stream + batch reconciliation', 'Stream only', 'Billing demands exactness; the batch path is the safety net'],
      ['Event time windows', 'Processing time', 'Correctness under delays and out-of-order arrival'],
      ['Idempotent upserts', 'Increment counters', 'Safe under retries and replays'],
      ['Columnar OLAP store', 'Row store', 'Aggregation queries scan few columns across many rows'],
    ],
    evolve: [
      ['Start', 'Insert each click into SQL and `GROUP BY` at query time.'],
      ['Growth', 'Log + micro-batch aggregation into rollup tables.'],
      ['Scale', 'Streaming with windows, OLAP store, nightly reconciliation, fraud filtering stage.'],
    ],
    answer: [
      'Clicks are published to a **partitioned durable log** keyed by ad id and also archived raw to object storage. A **stream processor** deduplicates by `clickId`, aggregates in **one-minute event-time windows** with a watermark for late data, and **upserts** results into an **OLAP store** that dashboards query.',
      'Because the numbers drive billing, I add a **batch reconciliation** job that recomputes exact counts from raw events each night, overwriting the streaming aggregates; billing reads the reconciled data. Idempotent upserts and checkpointed state make retries and replays safe.',
      'Hot ads are handled by local pre-aggregation or key salting. I would monitor consumer lag, the late-event rate and a periodic comparison between the stream and batch results to detect drift.',
    ],
    mistakes: ['Counting by arrival time', 'Incrementing counters non-idempotently', 'No reconciliation for billing data', 'One hot partition per big advertiser'],
    followups: [
      { q: 'How do you count unique users per ad at this scale?', hint: 'Approximate with HyperLogLog sketches per window (mergeable across windows and shards), accepting about 1–2% error; use exact counts only when billing requires it.' },
      { q: 'How would you detect click fraud?', hint: 'A rules and ML stage between ingest and aggregation: rate per IP/device, bot signatures, impossible patterns; flagged clicks are marked, not deleted.' },
      { q: 'What if the stream processor needs a bug fix to its logic?', hint: 'Fix, then replay from the log (or recompute from raw data) into a new aggregate table and switch over.' },
      { q: 'How do you query the last 5 minutes and last 2 years in one dashboard?', hint: 'Roll up by granularity: minute data for recent ranges, hourly and daily rollups for older ones, chosen by the query service.' },
    ],
    quiz: { q: 'Why aggregate by event time instead of processing time?', options: ['Event time is faster', 'Delayed or out-of-order events would otherwise land in the wrong window and distort counts', 'Processing time is not available', 'It reduces storage'], answer: 1, why: 'A click that happened at 10:01 but arrived at 10:07 belongs in the 10:01 window. Event time with watermarks keeps counts correct.' },
    canvas: { needs: [['stream', 'Durable partitioned log for ingest and replay'], ['batch', 'Stream processing plus batch reconciliation for exact counts'], ['blob', 'Raw events archived for replay'], ['nosql', 'OLAP / aggregate store for fast range queries'], ['app', 'Click redirector and query service'], ['monitor', 'Lag and drift between stream and batch results']], good: ['client', 'lb', 'gateway', 'queue', 'worker', 'cache', 'sqldb', 'shard', 'replica', 'sched'] },
    related: [['playbook', 'kafka-internals', 'Kafka internals'], ['playbook', 'data-lakes', 'Data lakes and stream processing'], ['playbook', 'idempotency', 'Idempotency keys']],
  },

  {
    id: 'hotel-reservation', cat: 'money', icon: '🏨', title: 'Hotel / Airbnb reservation', tagline: 'Sell each room-night once, even when thousands try to book at the same time.',
    freq: 'Common', level: 'SDE-2 to Senior', minutes: 45,
    prompt: 'Design a hotel reservation system. Users search hotels by location and dates, view availability and book rooms. The system must never double-book a room.',
    req: {
      functional: ['Search hotels by location, dates and guests', 'View room availability and prices', 'Reserve and pay for a room; cancel a reservation', 'Hotel staff manage inventory and rates'],
      nonfunctional: ['No double-booking (strong consistency for inventory)', 'Search is read-heavy and fast; may be slightly stale', 'Handle concurrent requests for the last room', 'Highly available search; booking can briefly degrade'],
      out: ['Reviews and recommendations', 'Dynamic pricing algorithms'],
    },
    estimate: {
      assume: ['5,000 hotels, 1M rooms; 1M reservations per day', 'Search to booking ratio about 100:1', 'Peak 5× average'],
      rows: [
        ['Booking TPS', '~12/s avg, ~60/s peak', '1M ÷ 86,400, × 5'],
        ['Search QPS', '~1.2K/s avg, ~6K/s peak', '100× booking'],
        ['Inventory rows', '~365M per year', '1M rooms × 365 days (room type per date)'],
        ['Storage', 'Small (tens of GB)', 'Inventory rows ~100 B'],
      ],
      takeaway: 'Booking volume is **small enough for a relational database with transactions**. The challenge is **correctness under contention** (the last room) and **payment/hold flow**, not raw scale. Search can use a separate, cached read model.',
    },
    api: [
      { m: 'GET', p: '/v1/hotels?lat=&lng=&checkIn=&checkOut=&guests=', d: 'Search results with availability and price; served from a search/cache layer.' },
      { m: 'POST', p: '/v1/reservations', d: 'Body `{ hotelId, roomTypeId, checkIn, checkOut, guests }` with an `Idempotency-Key` header. Creates a PENDING reservation holding inventory; returns `201 { reservationId, expiresAt }`.' },
      { m: 'POST', p: '/v1/reservations/{id}/confirm', d: 'After successful payment, flips PENDING to CONFIRMED. `DELETE` cancels and releases inventory.' },
    ],
    data: [
      { name: 'room_inventory', store: 'Relational DB (ACID)', fields: 'hotel_id, room_type_id, date, total_rooms, reserved_rooms, PRIMARY KEY (hotel, type, date)', why: 'One row per room type per night. The constraint `reserved <= total` is the double-booking guard.' },
      { name: 'reservations', store: 'Relational DB', fields: 'id, user_id, hotel_id, room_type_id, check_in, check_out, status, idempotency_key, expires_at', why: 'Status machine: PENDING → CONFIRMED | EXPIRED | CANCELLED.' },
      { name: 'search index', store: 'Search / cache', fields: 'hotel → location, amenities, cached availability and price', why: 'Fast filtering and geo; updated from inventory changes asynchronously.' },
    ],
    arch: {
      intro: 'Search reads from a denormalised search service and cache. Booking goes through a reservation service that uses database transactions on the inventory table, with a short hold while payment completes.',
      tiers: [
        { n: 'Clients', nodes: [['client', 'Web / mobile']] },
        { n: 'Edge', nodes: [['gw', 'API gateway']] },
        { n: 'Services', nodes: [['search', 'Search service'], ['res', 'Reservation service'], ['pay', 'Payment service'], ['hotel', 'Hotel / inventory management']] },
        { n: 'Data', nodes: [['idx', 'Search index + cache'], ['db', 'Reservation DB', 'primary + replicas, ACID']] },
        { n: 'Async', nodes: [['bus', 'Event bus'], ['exp', 'Hold expiry worker']] },
      ],
      paths: [
        { name: 'Book the last room', steps: [
          { nodes: ['client', 'gw', 'res'], text: 'Two users click "Book" for the last room on the same night. Each request carries an **Idempotency-Key**.' },
          { nodes: ['res', 'db'], text: 'The service starts a transaction and runs `UPDATE room_inventory SET reserved = reserved + 1 WHERE … AND reserved < total` for each night (or `SELECT … FOR UPDATE` first).' },
          { nodes: ['db'], text: 'The database serialises the two updates: the first succeeds; the second affects **0 rows**, so the service returns "sold out". **No double booking.**' },
          { nodes: ['res', 'db'], text: 'The winner\'s reservation is stored as **PENDING with an expiry** (for example 10 minutes) in the same transaction.' },
          { nodes: ['client', 'pay', 'res'], text: 'The user pays. On success, the reservation becomes **CONFIRMED**.' },
        ] },
        { name: 'Abandoned checkout', steps: [
          { nodes: ['exp', 'db'], text: 'A background worker finds PENDING reservations past `expires_at`.' },
          { nodes: ['exp', 'db', 'bus'], text: 'It marks them EXPIRED, decrements `reserved_rooms` and publishes an event so the search index shows the room as available again.' },
        ] },
      ],
    },
    deep: [
      { t: 'Preventing double booking', body: ['Rely on the database as the arbiter. Pick one of these and justify it.'], options: [
        ['Conditional UPDATE (`reserved < total`)', 'Atomic, one statement, no explicit lock handling', 'Must handle multi-night bookings in one transaction'],
        ['Pessimistic lock (`SELECT … FOR UPDATE`)', 'Simple reasoning; serialises contenders', 'Holds locks; contention on hot inventory; risk of deadlocks (lock in a fixed order)'],
        ['Optimistic locking (version column)', 'No locks held; good with low contention', 'Retries under high contention on the same row'],
        ['Unique constraint per room-night', 'Strongest guard for individual rooms', 'Needs a row per physical room'],
      ], pick: 'A **conditional UPDATE inside a transaction**, locking rows in a consistent date order to avoid deadlocks, plus a unique idempotency key on the reservation.' },
      { t: 'Holds, payment and the saga', body: ['A reservation is not final until payment succeeds. Create it as **PENDING with an expiry**, charge the card, then confirm. If payment fails or times out, release the inventory. This is a small **saga**: reserve, pay, confirm, with compensating actions (release, refund).', 'Use the idempotency key so a double-clicked button or a retried request cannot create two reservations or two charges.'] },
      { t: 'Search vs booking consistency', body: ['Search can be eventually consistent: it shows cached availability, and the booking step is the authoritative check. If a user sees a room that has just sold out, booking fails gracefully with a clear message. Update the search index from inventory change events within seconds.', 'Cache hotel details and prices aggressively; they change rarely.'] },
      { t: 'Overbooking and scaling', body: ['Hotels often **overbook** deliberately to offset cancellations: model it as `total_rooms` plus an allowed overbooking percentage. Scale the database by sharding on `hotel_id` (bookings never span hotels) and use read replicas for reads that tolerate slight staleness.'] },
    ],
    failures: [
      ['Payment succeeds but confirm fails', 'Charged without reservation', 'Idempotent confirm with retries; reconciliation job compares payments and reservations'],
      ['Abandoned holds block inventory', 'Rooms look sold out', 'Expiry worker and short holds'],
      ['Hot hotel at peak sale', 'Row contention', 'Short transactions, shard by hotel, queue booking requests for flash sales'],
      ['Search shows stale availability', 'Failed bookings', 'Booking re-checks; fast index updates from events'],
    ],
    tradeoffs: [
      ['Relational DB with transactions', 'NoSQL', 'Correctness matters and TPS is modest'],
      ['PENDING hold with expiry', 'Charge first, reserve later', 'Prevents selling an unavailable room and reduces refunds'],
      ['Eventually consistent search', 'Strongly consistent search', 'Searches vastly outnumber bookings'],
      ['Shard by hotel', 'Shard by user', 'Bookings contend per hotel, not per user'],
    ],
    evolve: [
      ['Start', 'One Postgres: inventory table, reservations table, transactions.'],
      ['Growth', 'Read replicas, search service with cache, hold expiry worker.'],
      ['Scale', 'Shard by hotel, regional deployments, event-driven index updates, overbooking and rate management service.'],
    ],
    answer: [
      'There are two different loads: **search** (about 6K QPS at peak, tolerant of staleness) and **booking** (about 60 TPS, requires strict correctness). I split them. Search uses a **denormalised search index with a cache**, fed by inventory events.',
      'For booking I store inventory as **one row per room type per night** in a relational database. A reservation runs in a **transaction** that does `UPDATE … SET reserved = reserved + 1 WHERE reserved < total` for each night, locking in date order; the second of two concurrent requests updates zero rows and is told the room is sold out. The reservation is created as **PENDING with an expiry**, the user pays, and it becomes **CONFIRMED**; an **expiry worker** releases abandoned holds.',
      'An **idempotency key** protects against double submits and duplicate charges, and a reconciliation job compares payments to reservations. I would shard by hotel when one database is no longer enough.',
    ],
    mistakes: ['Check-then-insert without a transaction or constraint', 'Charging before holding inventory', 'No expiry for pending holds', 'Making search strongly consistent and slow'],
    followups: [
      { q: 'How do you handle a flash sale where 100K people want 100 rooms?', hint: 'Put a virtual waiting room or queue in front of booking, admit users at the rate the database can handle, and keep transactions short.' },
      { q: 'How would you model cancellations and refunds?', hint: 'A state machine with allowed transitions, policy-based refund calculation, and compensating transactions that release inventory and trigger a refund idempotently.' },
      { q: 'What if the payment provider times out?', hint: 'Keep the reservation PENDING, query the provider with the idempotency key to learn the outcome, and let the expiry worker or reconciliation resolve unknowns.' },
      { q: 'How do you support multi-room or multi-night bookings atomically?', hint: 'One transaction updating all the needed inventory rows in a consistent order; if any row lacks capacity, roll the whole thing back.' },
    ],
    quiz: { q: 'Two users book the last room at the same instant. What guarantees only one succeeds?', options: ['Faster servers', 'An atomic conditional update (or lock) in a database transaction on the inventory row', 'Showing a loading spinner', 'Caching availability'], answer: 1, why: 'The database serialises concurrent updates to the same row. The conditional `reserved < total` fails for the second one, so no double booking.' },
    canvas: { needs: [['gateway', 'Authentication and routing for booking and search'], ['app', 'Search, reservation, payment and inventory services'], ['sqldb', 'ACID database for inventory and reservations'], ['cache', 'Cache hotel details and availability for search'], ['search', 'Search index for location and filters'], ['queue', 'Events keep search in sync and drive hold expiry'], ['worker', 'Expiry worker releases abandoned holds']], good: ['client', 'lb', 'cdn', 'replica', 'shard', 'monitor', 'notify', 'geo', 'sched', 'lock'] },
    related: [['systems', 'redbus', 'System design: redBus'], ['playbook', 'locking', 'Optimistic vs pessimistic locking'], ['playbook', 'saga', 'Saga pattern'], ['playbook', 'idempotency', 'Idempotency keys']],
  },

  {
    id: 'ecommerce-checkout', cat: 'money', icon: '🛒', title: 'E-commerce checkout and orders', tagline: 'Turn a cart into a paid order without overselling or double-charging.',
    freq: 'Common', level: 'Senior', minutes: 45,
    prompt: 'Design the checkout and order system for an e-commerce site. Handle cart, inventory reservation, payment and order creation reliably, including flash sales and partial failures across services.',
    req: {
      functional: ['Cart: add, remove, view items', 'Checkout: validate prices, reserve stock, take payment, create an order', 'Order status tracking and cancellation', 'Idempotent, safe retries'],
      nonfunctional: ['Never oversell inventory or charge twice', 'Survive partial failures between services (payment, inventory, shipping)', 'Handle flash-sale spikes (100× normal)', 'Order history is durable'],
      out: ['Catalogue search and recommendations', 'Warehouse and last-mile logistics'],
    },
    estimate: {
      assume: ['10M orders per day normal; flash-sale peak 50K checkout attempts per second for a few minutes', 'Order record ~5 KB', 'Cart reads far outnumber orders'],
      rows: [
        ['Average orders', '~115/s', '10M ÷ 86,400'],
        ['Flash-sale checkout', '~50K/s attempts, a few hundred succeed per hot SKU', 'Demand ≫ stock'],
        ['Order storage', '~50 GB/day', '10M × 5 KB'],
        ['Inventory writes on hot SKU', 'Thousands per second on one row', 'The contention hotspot'],
      ],
      takeaway: 'The core is a **distributed transaction across services**: use a **saga with compensations**, **idempotent** steps and an **outbox**. For flash sales, **protect inventory** with an atomic counter and a queue so most of the 50K/s is rejected cheaply.',
    },
    api: [
      { m: 'POST', p: '/v1/checkout', d: 'Header `Idempotency-Key`. Body `{ cartId, addressId, paymentMethodId }`. Returns `202 { orderId, status: PENDING }` and the final state arrives by polling or event.' },
      { m: 'GET', p: '/v1/orders/{id}', d: 'Order status: PENDING, PAID, CONFIRMED, SHIPPED, CANCELLED, FAILED.' },
      { m: 'POST', p: '/v1/orders/{id}/cancel', d: 'Triggers compensations: release stock, refund.' },
    ],
    data: [
      { name: 'cart', store: 'Redis / KV with TTL', fields: 'user_id → items[{sku, qty}], updated_at', why: 'Hot, ephemeral and rewritten often; no need for relational guarantees.' },
      { name: 'inventory', store: 'SQL + Redis counter for hot SKUs', fields: 'sku, available, reserved', why: 'Authoritative stock; atomic decrement prevents overselling.' },
      { name: 'orders', store: 'Sharded SQL by user_id', fields: 'order_id, user_id, items, total, status, idempotency_key, version', why: 'Durable, transactional order state machine.' },
      { name: 'outbox', store: 'Same DB as orders', fields: 'event_id, type, payload, published', why: 'Guarantees an event is emitted if and only if the order change committed.' },
    ],
    arch: {
      intro: 'An order service coordinates a saga: reserve inventory, charge payment, confirm the order. Each step is idempotent and has a compensating action. State changes are published through a transactional outbox.',
      tiers: [
        { n: 'Clients', nodes: [['client', 'Web / mobile']] },
        { n: 'Edge', nodes: [['gw', 'API gateway', 'auth, rate limit'], ['wait', 'Waiting room', 'flash sales']] },
        { n: 'Services', nodes: [['cart', 'Cart service'], ['order', 'Order service', 'saga orchestrator'], ['inv', 'Inventory service'], ['pay', 'Payment service']] },
        { n: 'Data', nodes: [['redis', 'Redis', 'carts, stock counters'], ['odb', 'Orders DB + outbox'], ['idb', 'Inventory DB']] },
        { n: 'Async', nodes: [['bus', 'Event bus'], ['ship', 'Fulfilment / notifications']] },
      ],
      paths: [
        { name: 'Successful checkout', steps: [
          { nodes: ['client', 'gw', 'order'], text: 'The client submits checkout with an **Idempotency-Key**. The order service creates an order in **PENDING** (a retry with the same key returns the same order).' },
          { nodes: ['order', 'inv'], text: '**Step 1: reserve stock.** The inventory service atomically decrements `available` and records a reservation with an expiry. If out of stock the order fails here, cheaply.' },
          { nodes: ['order', 'pay'], text: '**Step 2: charge payment** using the order id as the provider idempotency key, so a retry never double-charges.' },
          { nodes: ['order', 'odb'], text: '**Step 3: confirm.** The order moves to CONFIRMED and an event is written to the **outbox** in the same transaction.' },
          { nodes: ['odb', 'bus', 'ship'], text: 'A relay publishes the event; fulfilment and notification services react asynchronously.' },
        ] },
        { name: 'Payment fails', steps: [
          { nodes: ['order', 'pay'], text: 'The payment is declined or times out.' },
          { nodes: ['order', 'inv'], text: 'The saga runs the **compensation**: release the stock reservation. Reservations also auto-expire if the saga itself crashes.' },
          { nodes: ['order', 'client'], text: 'The order becomes FAILED with a reason; the cart is preserved so the user can retry.' },
        ] },
      ],
    },
    deep: [
      { t: 'Saga with compensations instead of a distributed transaction', body: ['Two-phase commit across inventory, payment and orders is slow and couples the services. A **saga** is a sequence of local transactions, each with a **compensating action** that undoes it semantically (release stock, refund payment).', '**Orchestration** (the order service tells each step what to do) is easier to reason about and monitor than **choreography** (services react to each other\'s events) for a checkout flow with a clear sequence.'] },
      { t: 'Idempotency everywhere', body: ['Networks retry. Each step must be safe to repeat: the checkout endpoint dedupes by Idempotency-Key; inventory reservations are keyed by order id; payment calls use the order id as the provider\'s idempotency key. Store step results so a restarted orchestrator resumes instead of redoing.'] },
      { t: 'Overselling and flash sales', body: ['Decrement stock with an **atomic conditional update** (`UPDATE … SET available = available - 1 WHERE sku = ? AND available > 0`) or a Redis `DECR`. For a hot SKU, keep the counter in Redis and reconcile to the DB asynchronously.', 'Put a **waiting room / queue** in front of checkout so the system admits only as many users as it can process, and return "sold out" quickly for the rest. Reserve with a short expiry so abandoned carts return stock.'] },
      { t: 'Outbox and reliable events', body: ['Writing to the DB and publishing to a broker are two operations: one can succeed while the other fails. With a **transactional outbox**, the event is inserted in the same transaction as the order change and a relay (or CDC) publishes it later, giving at-least-once delivery; consumers dedupe by event id.'] },
    ],
    failures: [
      ['Orchestrator crashes mid-saga', 'Stock reserved, order stuck', 'Persist saga state; resume on restart; reservation expiry as a safety net'],
      ['Payment succeeds but response lost', 'Charged, order not confirmed', 'Query payment status by idempotency key; reconciliation job'],
      ['Flash-sale stampede', 'Database overload', 'Waiting room, Redis stock counters, rate limits, queue'],
      ['Duplicate event processing', 'Double shipments', 'Idempotent consumers by event id'],
    ],
    tradeoffs: [
      ['Saga + compensation', '2PC', 'Availability and loose coupling over atomicity'],
      ['Orchestration', 'Choreography', 'A visible, testable flow for a critical path'],
      ['Reserve stock before payment', 'Pay first', 'Avoids charging for items you cannot ship; costs holds on abandoned carts'],
      ['Eventual consistency for fulfilment', 'Synchronous fulfilment', 'Warehouse systems are slow and independent'],
    ],
    evolve: [
      ['Monolith', 'One database transaction: decrement stock, create order, charge. Simple and correct while one DB suffices.'],
      ['Split', 'Separate services with a saga, outbox and idempotency keys.'],
      ['Scale', 'Redis stock counters, waiting room, regional inventory, CQRS read models for order history.'],
    ],
    answer: [
      'Checkout is a **multi-service workflow**, so I model it as an **orchestrated saga** run by the order service: create a PENDING order, **reserve stock**, **charge payment**, **confirm**. Each step is a local transaction with a compensation: release stock or refund.',
      'Everything is **idempotent**: the client sends an **Idempotency-Key**, inventory reservations are keyed by order id, and the payment provider receives the order id as its idempotency key. State changes are published via a **transactional outbox**, so events are emitted exactly when the order changes commit, and consumers dedupe by event id.',
      'To avoid overselling, stock is decremented with an **atomic conditional update**, with a Redis counter for hot SKUs. For flash sales I add a **waiting room** and short reservation expiries. A reconciliation job compares payments, orders and inventory to catch anything the saga missed.',
    ],
    mistakes: ['One distributed transaction across all services', 'Check-then-decrement stock without atomicity', 'Charging without an idempotency key', 'Publishing events outside the order transaction (dual write)'],
    followups: [
      { q: 'How do you keep the cart price consistent with the catalogue?', hint: 'Re-validate prices server-side at checkout and show a clear message if they changed; never trust client prices.' },
      { q: 'How would you design order history for fast reads?', hint: 'CQRS: a denormalised read model (by user and time) updated from order events, separate from the transactional order store.' },
      { q: 'What happens if the compensation fails (refund call fails)?', hint: 'Retry with backoff, keep the saga in a "compensating" state, alert and reconcile; compensations must also be idempotent.' },
      { q: 'How do you reserve stock for carts without blocking sales?', hint: 'Do not hold stock in carts; reserve at checkout start with a short expiry (for example 10 to 15 minutes).' },
    ],
    quiz: { q: 'Why use a transactional outbox when creating an order?', options: ['To make the database faster', 'To guarantee the event is published if and only if the order change was committed, avoiding the dual-write problem', 'To avoid using a message broker', 'To encrypt events'], answer: 1, why: 'Writing to the DB and a broker are separate operations. The outbox stores the event in the same DB transaction and a relay publishes it afterwards.' },
    canvas: { needs: [['gateway', 'Auth and rate limiting at the edge'], ['app', 'Cart, order, inventory and payment services'], ['sqldb', 'Transactional orders and inventory'], ['cache', 'Carts and hot-SKU stock counters'], ['queue', 'Events decouple fulfilment and notifications'], ['worker', 'Saga steps, outbox relay and expiry'], ['ratelimit', 'Protect checkout during flash sales']], good: ['client', 'lb', 'cdn', 'replica', 'shard', 'nosql', 'notify', 'monitor', 'search', 'stream', 'coord'] },
    related: [['systems', 'amazon', 'System design: Amazon'], ['playbook', 'saga', 'Saga pattern'], ['playbook', 'outbox-cdc', 'Transactional outbox'], ['playbook', 'idempotency', 'Idempotency keys']],
  },
];
