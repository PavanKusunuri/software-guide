/* Real-time questions: system design and technology choices */
export const DESIGN = [
  {
    id: 'database-and-stack', icon: '🧰', short: 'Choosing database & stack',
    q: 'We are starting a new application. Which database and tech stack would you choose, and why?',
    testing: 'Whether you **ask questions before you answer**. A candidate who says “MERN” in the first five seconds has told me what they know, not what the project needs.',
    say: "Before I pick anything I would ask four things: what does the data look like and how is it related, what are the most common reads and writes, how much traffic do we honestly expect, and what does the team already know? Without surprises in those answers, my default is PostgreSQL, a Node and TypeScript API, React on the front, Redis when I have something worth caching, and one deployable application rather than microservices. I choose PostgreSQL because most business data is relational, transactions protect me from bad data, and it handles JSON when I need flexibility. I would move away from that default only for a specific reason, like a huge write volume or very simple key lookups at massive scale.",
    deep: [
      { t: 'Start with the access pattern, not the brand', d: 'Write down the five most frequent queries. “Show a customer’s orders with items and payment status” needs joins, so relational. “Fetch a session by ID, a million times a minute” is a key lookup, so a key-value store. The queries choose the database.' },
      { t: 'Ask what happens if the data is wrong', d: 'For money, stock or bookings, wrong data costs more than slow data. That calls for transactions and constraints. For likes and view counts, being a few seconds behind is fine, and that gives you more options.' },
      { t: 'Do the arithmetic', d: '1 million users a day making 20 requests each is 20 million requests. Divided by 86,400 seconds that is about 230 per second on average, and perhaps 1,000 at peak. One well-indexed PostgreSQL server with a replica can normally handle that. Many teams adopt complex systems for traffic they never get.' },
      { t: 'The team is part of the stack', d: 'A technology that five people know beats a slightly better one that nobody can debug at night. Hiring, libraries, hosting cost and maintenance matter as much as benchmarks.' },
      { t: 'Protect the decisions that are hard to reverse', d: 'Changing a UI library is annoying. Changing the main database after two years is a project of its own. Spend your thinking time on the database, the data model and the authentication approach.' },
    ],
    table: { head: ['Your need', 'I would choose', 'Because'], rows: [
      ['Orders, payments, users, reports', 'PostgreSQL / MySQL', 'Relations, transactions, flexible queries'],
      ['Documents with a varying structure, read as a whole', 'MongoDB, or JSONB in PostgreSQL', 'The document is the unit you load and save'],
      ['Huge scale, known key lookups', 'DynamoDB', 'Predictable speed, no servers. But you must know the queries up front'],
      ['Very heavy writes, time-ordered', 'Cassandra / a time-series database', 'Built for appending across many machines'],
      ['Sessions, counters, cache, leaderboards', 'Redis', 'In memory. Normally next to a main database, not instead of it'],
      ['Full-text search with ranking', 'Elasticsearch / OpenSearch', 'A second copy for searching, fed from the main database'],
    ] },
    weak: '“MongoDB, because it is scalable and flexible.” PostgreSQL also scales a long way, and flexible often means the validation has moved into your code.',
    strong: 'You ask, state your **assumptions**, give a default with reasons, and say **what would change your mind**.',
    follow: [
      { q: 'You chose PostgreSQL. It is now the bottleneck. What next?', a: 'In this order: fix the worst queries and indexes, add connection pooling, cache hot reads, add read replicas, then partition large tables. Sharding comes last, because after that joins and transactions across shards become your problem.' },
      { q: 'Why not use several databases from day one?', a: 'Each one needs backups, monitoring, upgrades and someone who understands it, and data must be kept in sync between them. I add a second one when a specific feature needs it.' },
      { q: 'Why TypeScript on the backend and not Java or Go?', a: 'With a React team we share one language, and we can share types and validation. For heavy computation I would choose Go or Java, since long CPU work blocks Node’s event loop. For a typical API that mostly waits for a database, Node is a good fit.' },
    ],
  },
  {
    id: 'cricbuzz-live-score', icon: '🏏', short: 'How Cricbuzz serves live scores',
    q: 'India vs Pakistan, last over. Millions of people are checking the score on Cricbuzz. How does it not crash?',
    testing: 'Whether you notice the key fact: **everybody wants the same small piece of data**. This is a read problem that you solve at the edge, not a big-database problem.',
    say: "I do not know their internal design, so I will explain how I would build it. The important thing is that millions of people read the same score, and it changes only once every 30 to 40 seconds. So one write is shared by millions of reads. A scorer enters the ball, it is saved, and we build one small JSON file for that match. That file sits on a CDN with a cache time of about two seconds. Phones poll it every few seconds, and nearly all requests are answered by a CDN server near the user. Our own servers see perhaps a few hundred requests per second even with ten million fans watching. The database is hardly touched by viewers at all.",
    deep: [
      { t: 'The numbers explain the design', d: '10 million viewers polling every 5 seconds is **2 million requests per second**. No normal backend should take that. Now put a CDN in front with a 2-second cache: if it has 300 locations, each asks our origin about once every 2 seconds. That is roughly **150 requests per second**, however many fans there are.' },
      { t: 'The write path is tiny', d: 'Scorer’s console → score service → database (a permanent record of every ball) → event → a small builder creates the ready-made JSON → pushed to Redis or object storage behind the CDN. Nothing is calculated when a viewer asks. It has already been calculated.' },
      { t: 'Polling or WebSockets?', d: 'Polling a cached URL sounds old-fashioned, but it suits this case. It is stateless, works with every CDN, and a fan sees the ball a few seconds late, which is fine. WebSockets give instant updates but mean holding 10 million open connections, with everyone reconnecting at once if a server dies. I would use push for **notifications** (“WICKET!”) and for features that need instant updates.' },
      { t: 'Split the data by how often it changes', d: 'The live score is tiny and cached for 2 seconds. The full scorecard is cached for longer. Commentary is split into pages, and finished overs never change, so they can be cached for days. A phone that downloads 1 KB instead of 100 KB also saves a lot of bandwidth cost.' },
      { t: 'Protect the origin from a stampede', d: 'When the cached copy expires, thousands of requests arrive together. **Request collapsing** lets one through and makes the rest wait for that answer. `stale-while-revalidate` keeps serving the old score while the new one is fetched. `stale-if-error` keeps showing the last score even if our origin is down.' },
      { t: 'Prepare for the spike', d: 'A wicket makes everybody open the app at once, and autoscaling needs minutes. The match schedule is known, so scale up **before** the toss. Have switches ready to turn off comments, ads or video highlights, so the score survives even if the rest does not.' },
    ],
    flow: ['Scorer enters ball', 'Score service + DB', 'Event', 'Build small JSON', 'Redis / origin', 'CDN (2 s cache)', 'Millions of phones'],
    code: { title: 'The two halves that matter', lang: 'js', src: `// SERVER: one tiny, public, cacheable response. No cookies, no user data.
app.get('/live/:matchId.json', async (req, res) => {
  const snapshot = await redis.get('live:' + req.params.matchId);
  if (!snapshot) return res.sendStatus(404);
  res.set('Cache-Control',
    'public, max-age=1, s-maxage=2, stale-while-revalidate=5, stale-if-error=60');
  res.type('json').send(snapshot);   // already built when the ball was entered
});

// CLIENT: poll with jitter so phones do not all ask in the same instant
let timer;
async function poll() {
  try {
    if (!document.hidden) {
      const res = await fetch('/live/ind-pak.json');
      if (res.ok) render(await res.json());
    }
  } catch { /* keep the last score on screen, try again */ }
  timer = setTimeout(poll, 4000 + Math.random() * 2000);
}
poll();` },
    weak: '“Microservices, Kafka, Kubernetes, sharding and WebSockets.” These are all real tools, but you have not said why this traffic is different from any other traffic.',
    strong: 'You find “same data for everyone”, do the **arithmetic out loud**, and choose the simplest thing that fits.',
    follow: [
      { q: 'The cache is 2 seconds and polling is 5. How late can a user be?', a: 'In the usual worst case about 7 seconds plus the network, and slightly more when a stale copy is served. For scores that is acceptable. For betting or trading it is not, and then I would pay the cost of WebSockets.' },
      { q: 'How would you do personalised things, like “your favourite team”?', a: 'Keep them out of the shared response, or it cannot be cached. The score comes from the CDN for everyone, and a separate, much less frequent call loads personal data. The app combines them on the phone.' },
      { q: 'How is this different from Hotstar streaming the match?', a: 'The idea is the same and the size is different. Video is also cut into small files of a few seconds and served from CDNs, but bandwidth becomes the main limit and cost, instead of the number of requests.' },
    ],
  },
  {
    id: 'lambda-vs-cron', icon: '⏰', short: 'Why Lambda and not cron?',
    q: 'You used AWS Lambda for this scheduled job. Why? Couldn’t a simple cron job do it?',
    testing: 'Whether you chose Lambda for a reason, or because it was fashionable. The honest answer includes **when cron is better**.',
    say: "Cron could do it, and sometimes I would choose it. They are not really the same kind of thing: cron is a *schedule*, Lambda is a *place to run code*. In my case the job runs for a couple of minutes each night, so paying for a server all day to do that made no sense. The bigger reason is reliability. With cron on a server, if that server is down at 2 a.m. the job simply does not run and nobody knows. With EventBridge triggering Lambda, I get retries, logs, metrics and a dead-letter queue, and no server to patch. But if the job ran for 40 minutes, or needed lots of memory all day, Lambda would be the wrong choice because of its 30-minute limit.",
    deep: [
      { t: 'What goes wrong with cron on a server', d: 'The machine is a single point of failure. When you scale to three servers, the job runs **three times**. Output goes to a file nobody reads. The schedule lives in a crontab that is lost when the machine is replaced. All of these can be solved, but you have to build the solution.' },
      { t: 'What Lambda takes away', d: 'Up to 30 minutes per run, cold starts, limited local disk, and database connections that can multiply if many copies run at once. Local debugging is also harder.' },
      { t: 'Lambda is not only for schedules', d: 'Its best use is reacting to **events**: a file lands in S3, a message arrives in a queue. With cron you would check every minute whether something is there: up to a minute late, and mostly checking for nothing.' },
      { t: 'Either way, the job must be safe to run twice', d: 'EventBridge and Lambda deliver *at least once*, so a duplicate run is possible. Cron can overlap too, when yesterday’s run is still going. Record what was already done, for example a unique row per customer per day, so a second run does nothing.' },
    ],
    table: { head: ['Situation', 'Pick'], rows: [
      ['Short job, a few times a day, already on AWS', 'EventBridge Scheduler + Lambda'],
      ['React to an upload or a message', 'Lambda triggered by S3 / SQS'],
      ['Runs longer than 30 minutes, or heavy processing', 'A scheduled container (ECS task) or AWS Batch'],
      ['You already run Kubernetes', 'A Kubernetes CronJob with `concurrencyPolicy: Forbid`'],
      ['One small server, a log clean-up, failure does no harm', 'Plain cron. Simple is good'],
      ['Constant heavy traffic all day', 'Containers. Lambda usually costs more here'],
    ] },
    code: { title: 'A scheduled Lambda that is safe to run twice', lang: 'js', src: `export const handler = async (event) => {
  // Use the SCHEDULED time from the event, not "now": a retry that runs
  // after midnight must still work on the original day.
  const day = event.time.slice(0, 10);

  const customers = await findCustomersDueOn(day);
  for (const c of customers) {
    // Running twice may queue the same job twice, and that is fine:
    // the worker inserts with UNIQUE (customer_id, day), so only one invoice exists.
    await queue.send({ type: 'create-invoice', customerId: c.id, day });
  }
  console.log(JSON.stringify({ job: 'invoices', day, customers: customers.length }));
};
// If this throws, Lambda retries the async event (twice by default),
// then sends it to the dead-letter queue, which has an alarm on it.` },
    weak: '“Lambda is serverless, scalable and cheap.” It says nothing about your job. For constant traffic it is not even cheap.',
    strong: 'You separate **scheduler** from **runtime**, bring up “runs twice”, and name a case where you would choose cron.',
    follow: [
      { q: 'Your job now takes 25 minutes. What do you do?', a: 'First I see if the work can be split. One Lambda lists the customers and puts them in SQS, and many small Lambdas process them in parallel. That is quicker, and one failure affects one customer. If it cannot be split, I run it as a container task on a schedule.' },
      { q: '1,000 Lambdas start and the database falls over. Why?', a: 'Each running copy opens its own connection. I limit the concurrency of the function, put RDS Proxy in between to share connections, and create the client outside the handler so warm runs reuse it.' },
      { q: 'How do you notice that the job did NOT run?', a: 'An error alarm does not help, because nothing ran to fail. The job reports success at the end, and an alarm fires if that signal is missing by, say, 3 a.m.' },
    ],
  },
  {
    id: 'monolith-or-microservices', icon: '🧱', short: 'Monolith or microservices?',
    q: 'Our application is a monolith and releases are painful. Should we move to microservices?',
    testing: 'Whether you ask **what hurts** before you prescribe. I am looking for judgement, not for a fan of either side.',
    say: "I would first ask why releases are painful. If the tests are slow or nobody trusts them, microservices will not fix that, and we will have the same problem in fifteen places. Microservices mainly solve an *organisation* problem: many teams blocking each other in one codebase. The price is network failures, data spread over several databases, and much more to operate. So I would begin by cleaning up the monolith into clear modules and improving the pipeline. If one part truly needs its own release rhythm or its own scaling, I would extract that one part, learn from it, and only then decide about the next.",
    deep: [
      { t: 'What you really pay', d: 'A function call that could not fail becomes a network call that can be slow, fail, or happen twice. A single database transaction becomes a saga with compensation steps. A stack trace becomes a distributed trace. You need good automation and monitoring *before* you start.' },
      { t: 'The modular monolith', d: 'One deployment, but with strict internal borders: the orders module may not read the payments tables, it has to call the payments interface. You get most of the clarity and none of the network. If you extract a module later, the border is already there.' },
      { t: 'Good reasons to extract', d: 'It scales very differently (video processing next to a normal API), it must be isolated for security (card data), it needs another language, or one team wants to release it ten times a day without waiting for the rest.' },
      { t: 'How to extract without a rewrite', d: 'Use the **strangler** approach. Put a router in front, move one feature to the new service, send 1% of the traffic, compare, increase, then delete the old code. The business keeps shipping the whole time. Big-bang rewrites often run late and miss behaviour nobody documented.' },
    ],
    table: { head: ['Pain', 'Real fix'], rows: [
      ['Tests take 50 minutes', 'Parallel tests, fewer slow end-to-end tests'],
      ['Deploys are scary', 'Smaller releases, feature flags, one-click rollback'],
      ['One heavy feature slows everything', 'Move it to a queue and a worker, or extract it'],
      ['Six teams collide in one codebase', 'Module borders first, then services along team lines'],
    ] },
    weak: '“Yes, microservices are more scalable.” You can run twenty copies of a monolith behind a load balancer. That scales too.',
    strong: 'You find the actual pain, offer the **cheaper step first**, and describe extraction as gradual.',
    follow: [
      { q: 'How do you know you cut the services in the wrong place?', a: 'If two services always have to be deployed together, or one user request makes them call each other many times, they are really one service with a network cable in the middle. That is a distributed monolith, and I would merge them.' },
      { q: 'Can two services share one database?', a: 'As a short transition, yes. Long term no, because a column change by one team breaks the other, and you lose the independence you paid for. Each service should own its data and expose it through an API or events.' },
    ],
  },
  {
    id: 'lost-event', icon: '📨', short: 'Saved in DB, event never sent',
    q: 'The order was saved, but the confirmation email and the stock update never happened. The event got lost. How is that possible, and how do you design it properly?',
    testing: 'Whether you know the **dual-write problem**. Many people with several years in microservices have this bug and do not know it.',
    say: "We are writing to two systems, the database and the message broker, and there is no transaction covering both. If the server dies after the database commit and before the publish, the order exists and the event does not. Swapping the order only gives the opposite bug, an event for an order that was never saved. The solution is the outbox pattern. In the *same* database transaction I save the order and a row in an outbox table that describes the event. A separate process reads the outbox and publishes to the broker, and tries again until it succeeds. That guarantees at-least-once delivery, so consumers have to handle duplicates.",
    deep: [
      { t: 'Why a try/catch does not solve it', d: 'A catch block needs a living process. If the pod is killed between the two lines, no code runs at all. During deploys pods are killed all the time, so at scale this “rare” gap shows up regularly.' },
      { t: 'The outbox', d: 'One transaction, two inserts, both or neither. The event is now stored as safely as the order. The publisher can crash and restart as often as it likes, because the unsent rows are still there.' },
      { t: 'Who reads the outbox?', d: 'The simple way is a worker that polls every second. The advanced way is **change data capture** (for example Debezium), which reads the database log and publishes with little delay. I would start with polling.' },
      { t: 'Consumers must accept duplicates', d: 'The publisher may send the event and crash before marking it as sent, so it will be sent again. Each consumer stores the event ID it processed, in the same transaction as its own change, and ignores one it has seen.' },
    ],
    flow: ['Begin transaction', 'Insert order', 'Insert outbox row', 'Commit', 'Relay publishes', 'Consumer de-duplicates'],
    code: { title: 'Transactional outbox', lang: 'js', src: `// 1. Same transaction: both rows exist, or neither does
await db.transaction(async (tx) => {
  const order = await tx.orders.insert({ userId, total });
  await tx.outbox.insert({ id: randomUUID(), type: 'OrderPlaced', payload: order });
});

// 2. Relay: SKIP LOCKED lets several relays run without taking the same rows
async function relay() {
  await db.transaction(async (tx) => {
    const rows = await tx.query(\`
      SELECT * FROM outbox WHERE sent_at IS NULL
      ORDER BY created_at LIMIT 100 FOR UPDATE SKIP LOCKED\`);
    if (!rows.length) return;
    await broker.publish(rows);          // crash after this = sent again. That is OK.
    await tx.query('UPDATE outbox SET sent_at = now() WHERE id = ANY($1)',
                   [rows.map((r) => r.id)]);
  });
}` },
    weak: '“I publish first and then save” or “I add a retry.” Both still have a moment where a crash loses or invents an event.',
    strong: 'You name the dual write, solve it with **one transaction**, and point out that duplicates are the price.',
    follow: [
      { q: 'Does Kafka’s “exactly once” not solve this?', a: 'It covers reading from Kafka, processing, and writing back to Kafka. As soon as the result goes to your own database or an email provider, you are outside that guarantee and need an idempotent consumer.' },
      { q: 'One message always fails and blocks the queue. What do you do?', a: 'Limit the number of attempts, then move it to a dead-letter queue with an alert, so healthy messages continue. After the bug is fixed I replay it from there.' },
    ],
  },
];
