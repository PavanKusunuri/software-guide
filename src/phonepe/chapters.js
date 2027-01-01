// Words and numbers for the PhonePe chapters. Evidence levels and sources live in data.js.
// Scenarios load into the simulator: `set` is applied on top of DEFAULT_CONFIG.

// A fleet that stays smooth at 8,000 payments/s in this model (all capacities are teaching numbers).
const FLEET = { tps: 8_000, edge: 12, risk: 7, pay: 14, store: 19, bus: 3, notify: 15, recon: 2 };
const scenario = (set, say) => ({ set: { ...FLEET, ...set }, say });

export const SCENARIOS = {
  healthy: scenario({}, '✅ A healthy fleet at 8,000 payments a second. Now break something.'),
  slowBank: scenario({ slowShare: 30, slowSecs: 25 }, '🐢 One big bank takes 25 seconds. Watch what happens to everyone else, then turn on the circuit breaker.'),
  breaker: scenario({ slowShare: 30, slowSecs: 25, breaker: true }, '🔌 Same slow bank, breaker on. Its customers fail fast; everyone else is fine.'),
  retries: scenario({ retryPct: 40, idem: false }, '👆 Four in ten payments are sent twice and idempotency is off. Look at the duplicate debits.'),
  polling: scenario({ reads: 30 }, '👀 Every app is polling hard. Turn on “Push result to app” and watch the reads fall.'),
  festival: scenario({ tps: 20_000 }, '🎆 Festival traffic on an average-day fleet. Follow the bottleneck as you fix it.'),
  dcLoss: scenario({ edge: 6, risk: 4, pay: 7, store: 10, bus: 2, notify: 8, recon: 1 }, '🌩️ One of two sites is gone: half of every tier. Did you have the headroom?'),
  pileUp: scenario({ slowShare: 30, slowSecs: 25, pay: 40, recon: 1 }, '⏳ Thousands of payments a second are now pending and one worker is checking them.'),
  eventLag: scenario({ bus: 1, notify: 5 }, '📨 Brokers and notification workers are short: money moves, shops hear late.'),
};

export const PROBLEM = {
  id: 'pp-problem',
  eyebrow: '💼 Chapter 1 · The business problem · PhonePe',
  title: 'Move money, exactly once, while others are slow',
  lead: 'Paying looks like one tap. Behind it are two banks, a national switch, a fraud check and a shopkeeper waiting to hear it, and the app controls only some of them.',
  playgroundId: 'pp-playground',
  note: 'This is a **reference design built next to what PhonePe has published**, along with rules from the RBI and NPCI. Internal details are often not public. Claims are tagged, and every capacity inside the simulator is a teaching number.',
  headlines: [
    { value: '8,000+', label: 'transactions a second at peak, stated in PhonePe’s 2024 post on its transaction store', level: 'documented', src: 'tstore1' },
    { value: '~100 billion', label: 'events a day carried through Kafka (2023)', level: 'documented', src: 'kafka' },
    { value: '2 billion+', label: 'scheduled callbacks a day run by its job scheduler, Clockwork (2024)', level: 'documented', src: 'clockwork' },
    { value: '4.7 crore+', label: 'merchants registered on PhonePe as of September 2025 (from the draft IPO filing)', level: 'reported', src: 'ipo' },
  ],
  story: [
    'The money is not in the app. For a UPI payment, **PhonePe authenticates and orchestrates**, while the balance changes at your bank and at the payee’s bank, connected by a switch run by NPCI. So the success of your payment depends on systems PhonePe does not run and cannot scale.',
    'That creates the central problem: **“I don’t know” is a real answer**. If a bank does not reply in time, the money may or may not have moved. Showing “failed” invites the customer to pay twice. Showing “success” could send a shopkeeper’s goods out of the door unpaid. The only honest state is **pending**, and something must then go and find out.',
    'One payment also causes much more than one request: the payment itself, a fraud check, several records, status polls while you stare at the screen, a history entry, an alert to you, a callback to the shop. **Reads outnumber payments many times over**, and festival days and sales push all of them at once.',
    'Finally, the rules shape the design. Payment data must be **stored in India** (RBI, 2018), failed debits must be **reversed within deadlines** (RBI rules, first set in 2019), and NPCI limits how often participants may call the switch. Fees matter too: UPI payments have largely been free for merchants. A 0.4% charge on some merchant payments above ₹2,000, due in October 2026, was postponed with no new date as of 22 December 2026 (reported). Each payment has to be **very cheap to process**.',
  ],
  actors: {
    title: 'Who is involved, and who holds the money',
    level: 'general',
    height: 200,
    label: 'The payer uses PhonePe, which talks to the NPCI switch, which asks the payer’s bank to debit and the payee’s bank to credit; PhonePe confirms to the merchant',
    nodes: [
      ['payer', 80, 50, '🧍 Payer', 'wants proof', 'user'],
      ['app', 290, 50, '📲 PhonePe', 'authenticates', 'hot'],
      ['npci', 500, 50, '🔀 NPCI switch', 'routes', 'new'],
      ['bank', 684, 50, '🏦 Payer’s bank', 'debits', 'data'],
      ['shop', 290, 155, '🏪 Merchant', 'needs to hear it', 'user'],
      ['sbank', 684, 155, '🏦 Payee’s bank', 'credits', 'data'],
    ],
    edges: [['payer', 'app', 'pay'], ['app', 'npci'], ['npci', 'bank', 'debit'], ['npci', 'sbank', 'credit'], ['app', 'shop', 'confirm']],
    note: 'PhonePe is a **third-party app provider**: an app on top of UPI, not the bank holding your money. It also sits under a market rule: NPCI’s **30% cap** on one app’s share of UPI volume had a deadline of 31 December 2026. On that day NPCI moved it to **31 December 2027** (reported).',
    src: ['fraud', 'upiApi', 'marketCap'],
  },
  must: [
    'Pay a person or a shop by QR code, phone number or UPI ID',
    'Show the outcome quickly and truthfully',
    'Never debit twice for one intended payment',
    'Tell the merchant: in their app, on a speaker, or to their server',
    'Keep a searchable history of everything',
    'Handle refunds, reversals and disputes',
  ],
  be: [
    '**Correct before fast**: a wrong answer about money is worse than a slow one',
    '**Available at peak**, including when one large bank is down',
    '**Isolated**: one slow partner must not sink the others',
    '**Auditable**: every change of state is recorded and can be explained',
    '**Compliant**: data kept in India, reversal deadlines met',
    '**Cheap**: the fee per payment is small or zero, so the cost must be too',
  ],
};

export const STORY = {
  id: 'pp-story',
  eyebrow: '🕰️ Chapter 2 · Scaling story',
  title: 'From sharded MySQL to a consolidated transaction store',
  lead: 'Five snapshots from PhonePe’s own engineering posts. Each is dated: the system today will differ.',
  stages: [
    {
      id: 'shard', label: '2019 · Shard early', title: 'Designed to be split from the start', level: 'documented', height: 200,
      nodes: [['a', 90, 100, '🧩 Services', 'payments, etc.', 'hot'], ['l', 310, 100, 'Sharding library', 'picks the shard', 'work'], ['s1', 560, 40, 'MySQL shard 1', 'some users', 'data'], ['s2', 560, 100, 'MySQL shard 2', 'some users', 'data'], ['s3', 560, 160, 'MySQL shard 3', 'some users', 'data']],
      edges: [['a', 'l'], ['l', 's1'], ['l', 's2'], ['l', 's3']],
      text: [
        'PhonePe’s 2019 account of its journey says it built for horizontal scale from day one, using the **Z-axis of the Scale Cube**: run many copies of the same system, each responsible for a slice of the data chosen by a key.',
        'A common **sharding library for MySQL** meant every team split data the same way instead of inventing its own. The same post reports more than 150 million users and 10 million transactions a day at the time.',
      ],
      lesson: 'Pick the shard key before you need it. Changing it later is one of the hardest migrations there is.',
      src: ['journey'],
    },
    {
      id: 'edge', label: '2019 · One front door', title: 'An edge that contains slow partners', level: 'documented', height: 130,
      nodes: [['c', 80, 60, '📱 Apps', 'and merchants', 'user'], ['n', 270, 60, 'NGINX + Traefik', 'ingress', 'plain'], ['e', 470, 60, 'Edge service', 'bulkheads, breakers', 'hot'], ['s', 680, 60, 'Microservices', 'discovered by Ranger', 'work']],
      edges: [['c', 'n'], ['n', 'e'], ['e', 's']],
      text: [
        'The 2019 edge post describes AnyCast traffic reaching NGINX, then Traefik, then a Dropwizard edge application. Its Revolver library gives each exposed endpoint its own **bulkhead** (a limited pool of capacity) and **circuit breaker**.',
        'Slow calls can be answered through a **mailbox**: the edge accepts the request, replies later, and the app long-polls or gets a callback. Services found each other with Ranger, and ran on Marathon and Mesos.',
      ],
      lesson: 'When you depend on slow partners, isolation matters more than raw capacity.',
      src: ['edge'],
    },
    {
      id: 'events', label: '2023 · Events', title: 'A hundred billion events, without blocking payments', level: 'documented', height: 130,
      nodes: [['p', 70, 60, '🧩 Producers', 'services', 'hot'], ['l', 225, 60, 'Client library', 'buffers on disk', 'new'], ['i', 380, 60, 'Ingestion', 'service', 'work'], ['w', 535, 60, 'Write cluster', 'Kafka', 'data'], ['r', 690, 60, 'Read cluster', 'consumers', 'data']],
      edges: [['p', 'l'], ['l', 'i'], ['i', 'w'], ['w', 'r']],
      text: [
        'By 2023 PhonePe reported about **100 billion events a day**. Producers do not write to Kafka directly: a client library first buffers events on local disk, then sends them to an ingestion service. If Kafka is unhappy, the producer keeps working and catches up later.',
        'It runs **separate Kafka clusters for writing and reading**, so a heavy consumer replaying a day of data cannot slow the producers. The post also reports adding disks per broker and attributing cost to each team.',
      ],
      lesson: 'Separate the path that accepts data from the paths that reread it.',
      src: ['kafka'],
    },
    {
      id: 'tstore', label: '2024 · One record', title: 'TStore: one place that knows every payment', level: 'documented', height: 230,
      nodes: [
        ['s', 80, 60, '🧩 Services', 'send updates', 'hot'], ['k', 270, 60, 'Kafka', 'write-ahead log', 'work'], ['h', 470, 60, 'HBase', 'source of truth', 'data'], ['n', 670, 60, 'Notifications', 'after both', 'new'],
        ['q', 270, 175, 'RabbitMQ', 'sideline + DLX', 'plain'], ['f', 470, 175, 'Feed service', 'history reads', 'new'], ['e', 670, 175, 'Elasticsearch', 'search', 'data'],
      ],
      edges: [['s', 'k'], ['k', 'h'], ['h', 'n'], ['s', 'q', 'if Kafka fails', 'dashed'], ['h', 'f'], ['f', 'e']],
      text: [
        'A payment is touched by many services, and the app should not have to ask all of them. In PhonePe’s 2024 design, updates (encoded with Avro) are written to **Kafka as a write-ahead log**, then to **HBase**, the source of truth, and only then are notifications published.',
        'Reads go through a separate Feed Service with time-ordered index tables, and Elasticsearch for search. If Kafka degrades, messages are parked in RabbitMQ. Two clusters are active at once, with HBase replicating both ways; a client keeps related updates on one cluster, and failover is a manual action.',
      ],
      lesson: 'Write once in one authoritative place, then build the views that each screen needs.',
      note: 'Stated figures: over 8,000 transactions a second at peak, about 45,000 ingestion requests a second under 10 ms, and about 100,000 real-time reads a second under 20 ms.',
      src: ['tstore1', 'tstore2'],
    },
    {
      id: 'push', label: '2026 · Push', title: 'Tell the app, so it stops asking', level: 'documented', height: 130,
      nodes: [['a', 90, 60, '📱 App', 'waiting', 'user'], ['b', 310, 60, 'Bolt', 'persistent sockets', 'new'], ['t', 540, 60, 'Transaction store', 'state changed', 'data']],
      edges: [['t', 'b'], ['b', 'a', 'go fetch'], ['a', 't', 'fetch', 'dashed']],
      text: [
        'While a payment is in progress the app polls for its state. PhonePe’s Bolt post describes **telling the app to fetch a transaction’s state** when it changes, and delaying polls for apps connected to Bolt, whose main transport is WebSockets. It reports about 40% faster completion at the 90th percentile.',
        'Note what is sent: not the answer, only a nudge to fetch it. The app still reads from the source of truth, and if the nudge is lost, the next poll finds the result anyway.',
      ],
      lesson: 'Push to make it fast; keep pull to make it correct.',
      src: ['bolt'],
    },
  ],
  pains: [
    {
      icon: '🗂️', title: 'One database cannot take the writes', level: 'documented',
      pain: 'A single MySQL primary has a ceiling on writes, connections and size.',
      fix: 'Shard by key with a shared library, so each shard is an ordinary database.',
      price: 'Queries and transactions that span shards become your problem, and rebalancing takes care.',
      src: ['journey'],
    },
    {
      icon: '🐢', title: 'Slow partners freeze everything', level: 'documented',
      pain: 'Requests waiting on one slow bank hold threads and connections that every other payment also needs.',
      fix: 'Bulkheads and circuit breakers around each endpoint, and asynchronous responses for slow calls.',
      price: 'Every client has to handle “not finished yet”, and some customers of the failing bank are refused quickly.',
      run: 'slowBank', src: ['edge'],
    },
    {
      icon: '⏲️', title: 'Timers forgotten on restart', level: 'documented',
      pain: '“Check this again in 30 seconds” held in a process’s memory disappears when that process does.',
      fix: 'A durable scheduler, Clockwork: jobs in HBase, scanned when due, delivered through RabbitMQ with retries.',
      price: 'Callbacks can be late or repeated, so every receiver must be idempotent.',
      src: ['clockwork'],
    },
    {
      icon: '🔁', title: 'Polling swamps the backend', level: 'documented',
      pain: 'Millions of apps asking “done yet?” create far more load than the payments themselves.',
      fix: 'Nudge connected apps to fetch when the state changes, and poll less often.',
      price: 'Millions of held-open connections to run, and a fallback path you still have to keep.',
      run: 'polling', src: ['bolt'],
    },
    {
      icon: '🐘', title: 'Heavy readers slow the writers', level: 'documented',
      pain: 'Consumers replaying large amounts of data compete for the same brokers that accept new events.',
      fix: 'Separate Kafka clusters for writing and for reading.',
      price: 'More clusters to operate, and a short delay while data is copied across.',
      src: ['kafka'],
    },
    {
      icon: '🧯', title: 'The message bus has a bad day', level: 'documented',
      pain: 'If the log is unavailable, a naive service either blocks payments or loses events.',
      fix: 'Buffer on local disk in the client library; in TStore, RabbitMQ holds pending messages until Kafka recovers.',
      price: 'Events arrive late and out of order, so consumers must cope.',
      run: 'eventLag', src: ['kafka', 'tstore2'],
    },
  ],
};

export const CHOICES = {
  id: 'pp-choices',
  eyebrow: '🧰 Chapter 3 · Tech choices',
  title: 'What was picked, and what it cost',
  lead: 'Most of these are open-source workhorses. The interest is in which job each one is given.',
  choices: [
    {
      icon: '🐘', pick: 'HBase', level: 'documented', job: 'The source of truth for transaction records and scheduled jobs.',
      why: 'Scales writes across many nodes, keeps rows sorted by key (ideal for newest-first history) and replicates between sites.',
      give: 'No joins or secondary indexes for free, and real operational skill is needed.',
      alt: 'Cassandra, ScyllaDB, DynamoDB, or a distributed SQL database.', src: ['tstore1', 'clockwork'],
    },
    {
      icon: '📨', pick: 'Kafka', level: 'documented', job: 'Write-ahead log and event backbone.',
      why: 'Very high write throughput, ordered partitions, and consumers can replay.',
      give: 'Ordering only within a partition, and large clusters are a system of their own to run.',
      alt: 'Pulsar, or a managed stream such as Kinesis.', src: ['kafka', 'tstore2'],
    },
    {
      icon: '🐇', pick: 'RabbitMQ', level: 'documented', job: 'Work queues for callbacks, and a sideline when Kafka struggles.',
      why: 'Per-message acknowledgement, retries and dead-letter exchanges suit “do this one task”.',
      give: 'Messages are gone once consumed, and it is not built for replaying history.',
      alt: 'Amazon SQS, or a queue built on the database.', src: ['tstore2', 'clockwork'],
    },
    {
      icon: '🔎', pick: 'Elasticsearch', level: 'documented', job: 'Search and aggregation over transactions.',
      why: 'Users and support staff filter by many fields, which a key-ordered store cannot do cheaply.',
      give: 'A second copy that lags the truth and must be kept in step.',
      alt: 'OpenSearch, or extra index tables for the few queries you really need.', src: ['tstore1'],
    },
    {
      icon: '⚡', pick: 'Aerospike', level: 'reported', job: 'Sub-millisecond reads on the payment path.',
      why: 'A vendor write-up of a PhonePe talk reports about half a million queries a second across three sites.',
      give: 'Another datastore to run, and multi-site writes need conflict handling.',
      alt: 'Redis, or DynamoDB with an in-memory cache.', src: ['aerospike'],
    },
    {
      icon: '🚪', pick: 'Dropwizard + Revolver', level: 'documented', job: 'The edge service and its isolation features.',
      why: 'A Java service framework plus bulkheads, breakers and a request mailbox in one place.',
      give: 'A custom layer the company must maintain.',
      alt: 'An off-the-shelf gateway such as Envoy, with a service mesh.', src: ['edge'],
    },
    {
      icon: '🦓', pick: 'ZooKeeper', level: 'documented', job: 'Agreement on who owns what: discovery, partition leaders.',
      why: 'Proven coordination so two schedulers do not run the same partition, and clients can find healthy clusters.',
      give: 'A sensitive dependency: if coordination is unhealthy, many things are.',
      alt: 'etcd or Consul.', src: ['tstore2', 'clockwork'],
    },
    {
      icon: '📦', pick: 'Drove', level: 'documented', job: 'Run containers across machines.',
      why: 'PhonePe publishes it as an open-source orchestrator, built to its own needs.',
      give: 'A much smaller ecosystem than the industry standard.',
      alt: 'Kubernetes.', src: ['drove'],
    },
    {
      icon: '⏰', pick: 'Clockwork', level: 'documented', job: 'Durable delayed callbacks for any service.',
      why: 'One reliable scheduler instead of every team writing timers and retry loops.',
      give: 'Precision: a job runs close to its time, not exactly on it.',
      alt: 'A delay queue, Temporal, or a polled jobs table for smaller systems.', src: ['clockwork'],
    },
  ],
};

export const DATA = {
  id: 'pp-data',
  eyebrow: '🗄️ Chapter 4 · Data',
  title: 'One record of the truth, many ways to read it',
  lead: 'A payment is written by several services and read in several shapes. Keep one authoritative copy and derive the rest.',
  intro: [
    'Money data is different from most data: **it is never simply overwritten**. A payment moves forward through states, each change is worth keeping, and someone may ask about it years later.',
    'It is also read in very different ways: **by ID** (is this payment done?), **by user, newest first** (my history), **by arbitrary filters** (find the ₹500 I paid in March) and **in bulk** (reconciliation). No single layout serves all four well, so the design keeps one source of truth and builds an index or copy for each way of reading.',
  ],
  inventory: {
    head: ['Data', 'Looked up by', 'Where it lives', 'Freshness needed', 'Evidence'],
    rows: [
      ['Payment record and its states', 'transaction ID', 'HBase (TStore)', 'Immediate', 'documented'],
      ['History feed', 'user, newest first', 'Index tables in HBase', 'Seconds', 'documented'],
      ['Search and aggregates', 'any field', 'Elasticsearch', 'Seconds or more', 'documented'],
      ['Request identity (idempotency)', 'merchant and order ID', 'Internal store not public', 'Immediate', 'general'],
      ['Risk aggregates', 'user, device, payee', 'Yoda knowledge store', 'Near real time', 'documented'],
      ['Hot lookups', 'key', 'Aerospike', 'Milliseconds', 'reported'],
      ['Scheduled jobs', 'partition and due time', 'HBase (Clockwork)', 'Due time', 'documented'],
      ['Events', 'topic and partition', 'Kafka', 'Seconds', 'documented'],
      ['Payment chat messages', 'conversation', 'HBase (Bullhorn)', 'Seconds', 'documented'],
      ['Reconciliation files and audit trail', 'date and bank', 'Object storage and a warehouse', 'Next day', 'general'],
      ['Account balance', 'account', 'At the bank', 'Always ask the bank', 'documented'],
    ],
  },
  stores: [
    {
      icon: '📒', title: 'The transaction record', level: 'documented',
      text: [
        'Each service updates **its own part** of the record, such as the payment or the fulfilment of a recharge. The store merges them into one view, so a screen makes one read instead of calling many services.',
        'Writes go to a log first, so a change can be replayed later if needed. Replaying is only safe if applying the same update twice gives the same result.',
      ],
      code: `-- a teaching sketch of the idea, not PhonePe's schema
transaction      row key: transaction_id
  state          : PENDING | COMPLETED | ERRORED
  payment        : amount, payer, payee, bank reference
  fulfilment     : recharge or bill status
  updated_at

history_index    row key: user_id + (MAX_TIME - time) + transaction_id
                 -- reversed time sorts newest first`,
      src: ['tstore1', 'tstore2'],
    },
    {
      icon: '🔎', title: 'Indexes are extra copies', level: 'documented',
      text: [
        'HBase finds rows by key quickly, and by anything else slowly. So the history screen reads an **index table** whose key is built for that question, and free-form search goes to Elasticsearch.',
        'These copies are **eventually consistent**: a new payment can take a moment to appear in search. That is acceptable for a list, and never acceptable as the basis for deciding whether money moved.',
      ],
      src: ['tstore1'],
    },
    {
      icon: '🔁', title: 'The request-identity table', level: 'general',
      text: [
        'The client creates an ID **before** the first attempt. The server claims that ID with a unique constraint; only the winner runs the payment, and everyone else receives the stored result.',
        'The claim must be atomic. “Read, and if absent, write” lets two simultaneous requests both pass the read.',
      ],
      code: `INSERT INTO idempotency (merchant_id, order_id, payment_id)
VALUES ($1, $2, $3)
ON CONFLICT (merchant_id, order_id) DO NOTHING;
-- 1 row inserted : go ahead and pay
-- 0 rows         : return the payment already linked to this key`,
      src: ['uat'],
    },
    {
      icon: '⏰', title: 'The job table', level: 'documented',
      text: [
        'A scheduler is a table of things to do later. Clockwork stores jobs in HBase, acknowledges the caller immediately, and scanners pick up whatever is due and push it to RabbitMQ.',
        'Partitions are assigned by an elected leader so that two scanners do not take the same jobs. A callback can be given an expiry, so a stale one is never sent, and a client that has just recovered can be shielded from a flood of them.',
      ],
      code: `-- a sketch of the idea
job        row key: partition + due_time + job_id
           value  : callback URL, payload, retry policy

scanner    for each partition I own:
             read rows with due_time <= now
             publish them to the queue`,
      src: ['clockwork'],
    },
  ],
};

export const INFRA = {
  id: 'pp-infra',
  eyebrow: '🌍 Chapter 5 · Infrastructure',
  title: 'Layers, from the phone to two data centres and beyond',
  lead: 'Pick a layer to see what runs there, how it grows and how it fails.',
  layers: [
    {
      icon: '📱', name: 'App and device', short: 'Where the PIN is entered', level: 'general',
      runs: 'The PhonePe app, device and SIM binding, and NPCI’s PIN-entry component.',
      scale: 'Each user brings their own device. The server cost is what the app asks for.',
      fail: 'A dropped network mid-payment. The app must ask for the status, not pay again.',
      metric: 'Share of payments the user retries.', src: ['npci'],
    },
    {
      icon: '🚪', name: 'Edge', short: 'One front door', level: 'documented',
      runs: 'AnyCast ingress, NGINX, Traefik and a Dropwizard edge service with isolation features (2019).',
      scale: 'Stateless: add nodes. Status and history reads dominate its load.',
      fail: 'A breaker or bulkhead refuses work for one failing endpoint and keeps the rest flowing.',
      metric: 'Error rate and latency per dependency, not only overall.', src: ['edge'],
    },
    {
      icon: '⚙️', name: 'Services', short: 'Checkout, payments and more', level: 'documented',
      runs: 'The services that validate, orchestrate and move a payment through its states, in containers.',
      scale: 'By payments per second and by how long each waits on a bank.',
      fail: 'Another instance takes over, because the state lives in the store, not in the process.',
      metric: 'Payments in flight. It rises before anything else when a partner slows.', src: ['tstore1', 'drove'],
    },
    {
      icon: '🛡️', name: 'Risk', short: 'Decides before money moves', level: 'documented',
      runs: 'The Kratos evaluation engine, backed by Yoda, a knowledge store that turns incoming data into real-time aggregates.',
      scale: 'One evaluation per payment inside a strict time budget, so aggregates are precomputed.',
      fail: 'A policy question: refuse, or allow with limits. PhonePe’s choice is not public.',
      metric: 'Decision latency and fraud rate against false declines.', src: ['fraud'],
    },
    {
      icon: '🗄️', name: 'Data stores', short: 'Truth, indexes and hot data', level: 'documented',
      runs: 'HBase, Elasticsearch, Aerospike and RabbitMQ.',
      scale: 'Add nodes; choose row keys so load spreads evenly.',
      fail: 'Replicas take over. A hot row or uneven key shows up as one slow node.',
      metric: 'Write latency and the busiest node compared with the average.', src: ['tstore1', 'aerospike'],
    },
    {
      icon: '📨', name: 'Event pipeline', short: 'Everything after the money', level: 'documented',
      runs: 'Disk-buffering client library, ingestion service, write and read Kafka clusters.',
      scale: 'Partitions and brokers, plus more consumers.',
      fail: 'Payments continue; receipts, analytics and alerts are late.',
      metric: 'Consumer lag.', src: ['kafka'],
    },
    {
      icon: '🌏', name: 'Data centres', short: 'All inside India', level: 'documented',
      runs: 'TStore describes two active-active clusters (2024). A 2025 vendor write-up describes three sites: Mumbai, Bangalore and a hybrid one.',
      scale: 'Every site takes traffic, and each needs headroom to absorb another.',
      fail: 'Traffic moves to the surviving sites. For TStore this is a deliberate, manual step.',
      metric: 'Spare capacity per site and replication lag.', src: ['tstore2', 'aerospike', 'storage'],
    },
    {
      icon: '🏦', name: 'Switch and banks', short: 'Not yours to scale', level: 'reported',
      runs: 'NPCI’s UPI switch and the banks’ own systems.',
      scale: 'You cannot. You can only send less, and only what is useful.',
      fail: 'Payments to or from that bank go pending or fail, whatever you do.',
      metric: 'Success rate per bank, watched continuously.', src: ['upiApi', 'timelines'],
    },
  ],
  facts: [
    { title: 'Little’s law sets the fleet', level: 'model', text: 'In flight = payments per second × seconds each waits. 8,000 a second at 1 second is 8,000 open payments. At 15 seconds it is 120,000, with the same traffic.', src: [] },
    { title: 'Deploying your own orchestrator', level: 'documented', text: 'Drove’s documentation says that one cluster stretched across several data centres is untested.', src: ['drove'] },
    { title: 'Data stays in India', level: 'documented', text: 'The RBI requires payment system data to be stored only in India, so redundancy means several Indian locations, not a foreign region.', src: ['storage'] },
  ],
};

export const FAILURE = {
  id: 'pp-failures',
  eyebrow: '🧯 Chapter 6 · Failure handling',
  title: 'A timeout is not a “no”',
  lead: 'Most of payment reliability is about what to do when you do not know what happened.',
  playgroundId: 'pp-playground',
  drills: [
    { icon: '🐢', title: 'A big bank crawls', run: 'slowBank', impact: 'Waiting payments use up capacity, and many go pending.', defence: 'Time limits, a breaker per bank, and honest pending states.',
      fix: { label: 'Open the breaker', set: { breaker: true }, say: '🔌 Breaker open. That bank’s customers are refused at once, and everyone else is fine.' } },
    { icon: '👆', title: 'Everyone taps again', run: 'retries', impact: 'Without idempotency, people are charged twice.', defence: 'One ID per intended payment, claimed atomically.',
      fix: { label: 'Turn on idempotency', set: { idem: true }, say: '🩹 The same ID now gets the same answer. No more double debits.' } },
    { icon: '🎆', title: 'Festival peak', run: 'festival', impact: 'Every tier runs short at once.', defence: 'Capacity planned and load-tested ahead, autoscaling where safe, non-essential work deferred.',
      fix: { label: 'Scale every tier', set: { edge: 30, risk: 18, pay: 35, store: 48, bus: 8, notify: 38, recon: 5 }, say: '🩹 Every tier grew together. One small tier would still set the ceiling.' } },
    { icon: '🌩️', title: 'Lose a data centre', run: 'dcLoss', impact: 'Half the capacity disappears.', defence: 'Active-active with enough headroom in what is left.',
      fix: { label: 'Restore the headroom', set: SCENARIOS.healthy.set, say: '🩹 The remaining site can carry the full load, because the spare capacity was there in advance.' } },
    { icon: '⏳', title: 'Pending pile-up', run: 'pileUp', impact: 'Customers wait far longer to learn what happened.', defence: 'Enough status-check capacity, back-off, and priority for the newest payments.',
      fix: { label: 'Add checkers, open the breaker', set: { breaker: true, recon: 4 }, say: '🩹 Fewer payments go pending, and there are enough workers to check the rest.' } },
    { icon: '📨', title: 'Shops hear late', run: 'eventLag', impact: 'Money moves, but the shopkeeper does not hear for a while.', defence: 'Enough brokers and notification workers, and a status check as the fallback.',
      fix: { label: 'Add brokers and workers', set: { bus: FLEET.bus, notify: FLEET.notify }, say: '🩹 Confirmations keep up again.' } },
  ],
  table: [
    ['A bank is slow or down', 'Pending or failed, for that bank only', 'Breaker per bank, time limits', 'Status checks, then reversal if needed'],
    ['A debit without a credit', 'Money seems to have left the account', 'Reconciliation and reversal deadlines', 'Automatic reversal once the failure is confirmed'],
    ['A partner bank', 'Payments fail to start for some users', 'More than one partner bank, with the switch-over rehearsed', 'Traffic moves to another partner'],
    ['A response is lost', 'A spinner, then the user taps again', 'Idempotency key', 'The same ID returns the same result'],
    ['A payment instance dies', 'Ideally nothing', 'Stateless services, spare instances', 'Others continue from the stored state'],
    ['A transaction-store node', 'Status or history is slow', 'Replication, a log in front', 'Another node takes over; replay the log'],
    ['The event pipeline', 'Late receipts and alerts', 'Disk buffering, RabbitMQ sideline', 'Drain the backlog'],
    ['A webhook to the shop', 'The shop is unsure', 'Order Status API', 'The merchant polls with back-off'],
    ['A data centre', 'A burst of errors', 'Another active site with headroom', 'Fail over, a manual step in TStore'],
  ],
  rules: [
    'A timeout means **unknown**, never failed.',
    'Give every payment an ID **before** the first attempt and reuse it on every retry.',
    'Move state only **forwards**, with a compare-and-set, so a late message cannot undo a final result.',
    'Isolate each dependency and **stop calling** one that is failing.',
    'Space out status checks. **Asking harder** makes an outage worse.',
    'Never rely on push alone. Keep a slower path that always reaches the truth.',
  ],
  incidents: [
    {
      icon: '🏦', when: 'March 2020 · PhonePe', title: 'The partner bank is frozen', level: 'documented',
      text: [
        'On 5 March 2020 the RBI placed **Yes Bank**, then PhonePe’s UPI banking partner, under a moratorium. PhonePe was out for **nearly 24 hours** and came back with **ICICI Bank** as its new UPI partner.',
      ],
      lesson: 'A single partner is a single point of failure, however good your own code is. Have a second one connected and rehearsed.',
      src: ['yesbank'],
    },
    {
      icon: '🇮🇳', when: '12 April 2025 · network-wide UPI', title: 'Status checks flood the switch', level: 'reported',
      text: [
        'Press reports of NPCI’s account say UPI success fell to about **50% for nearly two hours** and about 80% for the following three, between 11:40 am and 4:40 pm.',
        'NPCI said some payment service provider banks were repeatedly calling the **Check Transaction** API, including for transactions from previous days, without waiting for responses, and told them to stop. The report called it the third disruption of this kind in one week.',
      ],
      lesson: 'The code that handles uncertainty can cause the next outage. Recovery traffic needs limits as much as new traffic does.',
      src: ['outage2025'],
    },
    {
      icon: '🚦', when: 'From August 2025', title: 'Limits on how often you may ask', level: 'reported',
      text: [
        'NPCI then set limits, as reported: a balance can be checked **50 times per app per day**, and banks may send at most **3 status checks for a transaction within 2 hours**, at least 90 seconds apart.',
        'These are limits on calls to the switch by banks. They are separate from the schedule PhonePe gives merchants for asking PhonePe about an order.',
      ],
      lesson: 'On a shared dependency, your retry policy is part of everyone’s availability.',
      src: ['limits'],
    },
  ],
  closing: 'The 2020 outage was PhonePe’s own. The other two were network-wide, and every UPI app had to live through them. No detailed PhonePe postmortem was found. Check NPCI’s circulars for the rules in force today.',
};

export const COST = {
  id: 'pp-cost',
  eyebrow: '💰 Chapter 7 · Cost',
  title: 'When the fee is near zero, paise matter',
  lead: 'Change the usage and pull the levers. Prices are invented round numbers; the proportions are the lesson.',
  defaults: { pay: 360, reads: 8, kb: 6, months: 12, events: 10 },
  inputs: [
    ['pay', 'Payments per day', 50, 1000, 10, (v) => `${v}M`],
    ['reads', 'Status and history reads per payment', 1, 30, 1],
    ['kb', 'Stored per payment (assumed)', 1, 30, 1, (v) => `${v} KB`],
    ['months', 'Months of history kept on fast storage', 3, 84, 3],
    ['events', 'Events per payment', 2, 40, 1],
  ],
  levers: [
    ['push', 'Push instead of polling', 'Reads per payment fall to about 40%.', 'Persistent connections to run.'],
    ['tier', 'Move old history to cheaper storage', 'Only three months stay on fast disks.', 'Old records are slower to fetch.'],
    ['autoscale', 'Shrink stateless tiers overnight', 'Request and fraud tiers cost about a third less.', 'Capacity must be back before the morning surge.'],
    ['trim', 'Trim low-value events', 'Half as many events to carry and store.', 'Less detail when debugging or analysing.'],
  ],
  assumptions: 'Assumed: ₹250 per million requests served, ₹4 per GB-month on fast storage and ₹0.80 on cheap storage, three copies at each of two sites (fast) or three in total (cheap), ₹100 per million events, ₹900 per million fraud checks, two alerts per payment at ₹300 per million.',
  takeaways: [
    '**Reads are a large line.** The cheapest request is the one the app does not need to make.',
    '**History grows every month** even when traffic does not. Tiering is how the storage line stops climbing.',
    '**Fraud checks are not a lever here.** Saving on them would cost far more in losses.',
    '**Divide by payments.** A bill in crores means little until you know the paise per payment and what that payment earns.',
  ],
};

/* Monthly bill in rupees for this model. */
export function costModel(v, on) {
  const payments = v.pay * 1e6 * 30;
  const reads = v.reads * (on.push ? 0.4 : 1);
  const requests = payments * (2 + reads);
  const serving = (requests / 1e6) * 250 * (on.autoscale ? 0.65 : 1);
  const newGB = (payments * v.kb) / 1e6; // GB of new records per month
  const hot = on.tier ? Math.min(3, v.months) : v.months;
  const storage = newGB * hot * 3 * 2 * 4 + newGB * (v.months - hot) * 3 * 0.8;
  const events = ((payments * v.events * (on.trim ? 0.5 : 1)) / 1e6) * 100;
  const risk = (payments / 1e6) * 900 * (on.autoscale ? 0.65 : 1);
  const alerts = ((payments * 2) / 1e6) * 300;
  const lines = [['Serving requests', serving], ['History storage', storage], ['Event pipeline', events], ['Fraud checks', risk], ['Alerts to phones', alerts]];
  const total = lines.reduce((n, [, a]) => n + a, 0);
  return {
    lines,
    facts: [[`${((total / payments) * 100).toFixed(2)} paise`, 'cost per payment'], [`${Math.round((v.pay * 1e6) / 86400).toLocaleString('en-IN')}/s`, 'payments on average']],
  };
}

export const rupees = (n) => (n >= 1e7 ? `₹${(n / 1e7).toFixed(2)} crore` : n >= 1e5 ? `₹${(n / 1e5).toFixed(1)} lakh` : `₹${Math.round(n).toLocaleString('en-IN')}`);

export const DESIGN = {
  id: 'pp-design',
  title: 'The interview answer, and the honest footnotes',
  lead: '“Design a UPI payments app” tests whether you can stay correct when parts of the world do not answer.',
  compare: [
    ['Who moves the money', 'The app holds balances and moves them', 'For UPI, PhonePe authenticates; money moves between banks outside it', 'documented', 'Say this first'],
    ['Consistency', 'One database transaction: debit and credit', 'Two steps at two banks, with a pending state and reversal deadlines', 'documented', 'No transaction spans two banks'],
    ['Datastore', 'One MySQL or Postgres', 'Sharded MySQL early; TStore on HBase for the consolidated record', 'documented', 'Start simple, shard on purpose'],
    ['Messaging', 'Kafka for everything', 'Kafka as log and stream, RabbitMQ for tasks and as a sideline', 'documented', 'Logs and queues are different tools'],
    ['Delivery guarantee', 'Exactly once', 'At least once, with duplicate-safe handlers', 'documented', 'Aim for one effect, not one message'],
    ['Status updates', 'The app polls every second', 'Scheduled polling, plus a push nudge to fetch', 'documented', 'Back off, and push'],
    ['Failover', 'Automatic and instant', 'TStore describes manual failover through admin APIs', 'documented', 'A person can be the safety check'],
    ['Fast lookups', 'Redis', 'Aerospike, per a vendor write-up', 'reported', 'Same role, different tool'],
  ],
  compareNote: 'The middle column summarises the common teaching answer, not any one video. The public record is dated and partial.',
  requirements: {
    must: PROBLEM.must,
    be: [
      '**Latency**: a final answer within 3 seconds for 99% of payments when banks are healthy',
      '**No duplicate debits**: the target is zero, not a percentage',
      '**Availability**: 99.99% for the parts you run',
      '**Peak**: 20,000 payments a second of designed headroom',
      '**Durability**: a state change is stored before anyone is told about it',
    ],
  },
  numbers: [
    ['Payment state', 'Strong, per payment', 'Two readers must not see different final results.'],
    ['Idempotency key', 'Strong, atomic claim', 'Two requests racing must not both execute.'],
    ['History list', 'Eventual, seconds', 'A new row can appear a moment late.'],
    ['Search and reports', 'Eventual', 'Nobody pays anyone because of them.'],
    ['Risk aggregates', 'Near real time', 'Slightly stale is fine; very stale misses fraud.'],
    ['Balances', 'The bank decides', 'Never cache one and act on it.'],
  ],
  schema: [
    {
      title: 'A payment and its history',
      code: `payment        (payment_id PK, payer_id, payee_vpa, amount_paise BIGINT,
                state, version INT, created_at, updated_at)
payment_event  (payment_id, seq, from_state, to_state, source, at,
                PRIMARY KEY (payment_id, seq))          -- append only
idempotency    (client_id, request_key, payment_id,
                PRIMARY KEY (client_id, request_key))
history_index  (user_id, created_at DESC, payment_id)`,
      note: 'Store money as a whole number of paise, never as a floating-point number. The event table is your audit trail.',
    },
    {
      title: 'The one update that matters',
      code: `UPDATE payment
   SET state = 'COMPLETED', version = version + 1, updated_at = now()
 WHERE payment_id = $1
   AND state = 'PENDING'
   AND version = $2;
-- 0 rows updated: someone else already decided. Read it; do not overwrite it.`,
      note: 'A bank callback, a status check and a timeout handler can all try to decide the same payment. Exactly one wins.',
    },
  ],
  apis: [
    ['POST /payments {request_key, payee, amount_paise}', 'Returns a payment ID and state. Repeating the key returns the same payment.'],
    ['GET /payments/{id}', 'PENDING, COMPLETED or FAILED. Poll with back-off.'],
    ['webhook → merchant server', 'Signed. The merchant verifies it, answers 2xx quickly and expects duplicates.'],
    ['GET /orders/{merchantOrderId}/status', 'The merchant’s fallback when no webhook arrives.'],
    ['POST /refunds {refund_id, payment_id, amount_paise}', 'A new money movement with its own states.'],
  ],
  apiNote: 'A reference interface for an interview, not PhonePe’s API. For real integrations use PhonePe’s developer documentation.',
  script: [
    ['Scope it', 'Pay a person or a shop by UPI, show status and history, notify the merchant. Leave cards, wallets and lending out, and **say so**.'],
    ['State the constraint', 'You do not move money. Banks do, through the switch, and you must cope when they do not answer.'],
    ['Estimate', '360 million payments a day is about 4,200 a second on average. PhonePe has published 8,000+ at peak; design for 20,000. At 8 reads per payment that is over 30,000 reads a second on an average day.'],
    ['Happy path', 'Edge → payment service → fraud check → switch → record → notify.'],
    ['Correctness', 'Request keys, a forward-only state machine, compare-and-set, amounts in paise.'],
    ['Unhappy path', 'Timeout → pending → scheduled status checks with back-off → reversal within the RBI deadlines → reconciliation.'],
    ['Isolation', 'Bulkheads and breakers per bank, so one failing partner stays one partner’s problem.'],
    ['Scale and survive', 'Shard by key, separate read paths, queue everything that can wait, run active-active with headroom.'],
  ],
};
