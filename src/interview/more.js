/* Close relatives of the four classics */
export const MORE_Q = [
  {
    id: 'api-slow', cat: 'incident', icon: '🐌', title: 'An API that was fast is suddenly slow. How do you find out why?',
    aka: ['p99 latency doubled overnight.', 'Users complain the app is slow.', 'How do you do performance debugging?'],
    tests: 'Whether you **measure before you optimise**, and can narrow a vague complaint down to one slow step.',
    short: 'I look at **p95 and p99**, not the average, and find **when** it started and **which endpoints** are slow. One endpoint points to a query or a code change; everything slow points to something shared, like the database or CPU. Then I open a **trace** of a slow request to see where the time goes, fix that one step, and measure again.',
    steps: [
      { t: 'Put a number on it', d: 'p50, p95 and p99 before and after. An average hides the 1 in 100 users who wait ten seconds.' },
      { t: 'Find the pattern', d: 'One endpoint or all? One customer or all? One instance or all? Did it jump at a certain time, or grow slowly with the data?' },
      { t: 'Open a trace', d: 'See how the time splits between your code, the database, the cache and other services. Fix the largest block first.' },
      { t: 'Check waiting, not only work', d: 'Low CPU with high latency usually means requests are **waiting**: for a connection, a lock, a thread or a partner.' },
      { t: 'Fix and prove it', d: 'Make one change at a time and compare the same percentile. Add an alert on it.' },
    ],
    clues: [
      ['One endpoint, grows with data', 'Missing index, or one query per row (N+1)', '`EXPLAIN`, count queries per request'],
      ['Everything is slow, CPU is high', 'Overload or an expensive new code path', 'CPU profile, traffic graph'],
      ['Everything is slow, CPU is low', 'Waiting on a pool, a lock or a partner', 'Pool wait time, active locks, traces'],
      ['Slow after a cache restart', 'Cold cache, so the database takes all reads', 'Cache hit rate'],
    ],
    code: { title: 'Find the query, then see why (PostgreSQL 13+)', lang: 'sql', src: `-- Which queries use the most total time?
-- (needs the pg_stat_statements extension)
SELECT calls, round(mean_exec_time) AS avg_ms, round(total_exec_time) AS total_ms, query
FROM pg_stat_statements
ORDER BY total_exec_time DESC
LIMIT 10;

-- Why is this one slow? "Seq Scan" on a big table is the usual clue.
-- ANALYZE really runs the query, so be careful with writes.
EXPLAIN (ANALYZE, BUFFERS)
SELECT * FROM orders WHERE customer_id = 42 ORDER BY created_at DESC LIMIT 20;

-- Build the index without blocking writes
CREATE INDEX CONCURRENTLY idx_orders_customer_created
  ON orders (customer_id, created_at DESC);` },
    weak: '"I would add Redis caching and more servers."',
    weakWhy: 'Those are fixes for a cause you have not found. If the database is the limit, more servers make it worse.',
    strong: '"Only the order history endpoint is slow: p95 went from 200 ms to 3 seconds, and it is worse for large customers. The trace shows 101 queries for one page, an N+1 added in last week\'s release. I replace it with one join, p95 returns to normal, and I add a test that fails if that page runs more than five queries."',
    follow: [
      { q: 'When is caching the right fix?', a: 'When the same answer is read often, changes rarely and can be slightly old. First fix a bad query, because a cache only hides it until the next miss.' },
      { q: 'What if the slow part is a third party?', a: 'Set a short timeout, add a circuit breaker, cache the last good answer, or move the call to a background job if the user does not need it immediately.' },
    ],
    drill: {
      intro: 'p95 latency rose from 180 ms to 2.4 s today. CPU on every app server is 15%.',
      turns: [
        { s: 'What does low CPU with high latency suggest?', o: [
          { t: 'The servers need more CPU', w: 'They are using only 15% of what they have.' },
          { t: 'Requests are waiting for something', good: true, w: 'Right. The time is spent in a queue or on a slow dependency, not on work.' },
          { t: 'The monitoring is broken', w: 'Possible, but this is a very normal pattern. Check the simple explanation first.' } ] },
        { s: 'A trace shows 2.2 s of "waiting for a database connection". Queries themselves take 10 ms.', o: [
          { t: 'Raise the pool size from 10 to 1,000', w: 'You would move the queue into the database, which handles 1,000 connections badly.' },
          { t: 'Add an index', w: 'Queries already take 10 ms. They are not the slow part.' },
          { t: 'Find out who is holding connections for so long', good: true, w: 'Right. New code opens a transaction, then calls an email API before committing, so each connection is held for seconds.' } ] },
        { s: 'What is the fix?', o: [
          { t: 'Send the email after the commit, through a queue', good: true, w: 'Right. Connections go back to the pool in milliseconds, and a slow email provider can no longer slow your API.' },
          { t: 'Restart the app every hour', w: 'The pool would fill up again within minutes.' },
          { t: 'Remove the transaction', w: 'That risks half-saved data. The transaction is fine; the slow call inside it is not.' } ] },
      ],
    },
    links: [['pb', 'tracing'], ['pb', 'indexes'], ['pb', 'connection-pooling'], ['pb', 'redis-cache']],
  },
  {
    id: 'db-cpu', cat: 'incident', icon: '🗄️', title: 'The database is at 100% CPU. What now?',
    aka: ['The database is overloaded in peak hours.', 'Queries are piling up.', 'Would you just upgrade the instance?'],
    tests: 'Whether you can relieve pressure safely on the one component you **cannot casually restart**.',
    short: 'I look at **what is running right now** and which query uses the most time. If one bad query or job is the cause, I cancel that one and turn off the feature that sends it. Then I fix it properly, usually with an index or a better query. If the load is real growth, I use a cache, read replicas or a bigger instance. I avoid restarting, because the memory cache is lost and it comes back slower.',
    steps: [
      { t: 'See what is running', d: 'List active queries by age. Look for many copies of the same query, or one that has run for ten minutes.' },
      { t: 'Take the pressure off', d: 'Cancel the bad query, pause reports and batch jobs, turn off the feature, or limit traffic to that endpoint.' },
      { t: 'Find what changed', d: 'A new release, a data import, a missing index, a cache that emptied, or old statistics that made the planner choose a bad plan.' },
      { t: 'Fix the cause', d: 'Add the index, rewrite the query, or fetch fewer rows. One index can remove most of the load.' },
      { t: 'Then talk about scaling', d: 'Cache hot reads, move reports to a replica, scale up. Sharding is the last step, not the first.' },
    ],
    code: { title: 'Look, then act carefully (PostgreSQL)', lang: 'sql', src: `-- What is running, and for how long?
SELECT pid, now() - query_start AS running_for, state, wait_event_type, left(query, 80) AS query
FROM pg_stat_activity
WHERE state <> 'idle' AND pid <> pg_backend_pid()
ORDER BY query_start;

-- Step 1: cancel only the query, the connection stays open
SELECT pg_cancel_backend(12345);

-- Step 2: only if that fails, close the whole connection
SELECT pg_terminate_backend(12345);

-- Prevent it: stop runaway queries from the app user
ALTER ROLE app_user SET statement_timeout = '5s';` },
    weak: '"I would restart the database or move to a bigger instance."',
    weakWhy: 'A restart causes an outage and starts with a cold cache. A bigger machine runs the same bad query at a higher price.',
    strong: '"I see 80 copies of the same search query, each reading the whole products table. It started with today\'s release, so I turn the new filter off with its feature flag and CPU drops to 30%. I create the index concurrently, check the plan, and turn the filter back on for 5% of users first."',
    follow: [
      { q: 'Do read replicas solve it?', a: 'Only for reads, and the data can be slightly behind. They do not help if writes are the problem, and a bad query is still bad on a replica.' },
      { q: 'Why not index every column?', a: 'Every index must be updated on each write and uses memory and disk. Index what your real queries filter and sort by.' },
    ],
    drill: {
      intro: 'CPU on the main database has been at 100% for five minutes. The app is timing out.',
      turns: [
        { s: 'First step?', o: [
          { t: 'Restart the database', w: 'A full outage, a cold cache, and the same queries come straight back.' },
          { t: 'List the active queries, oldest first', good: true, w: 'Right. One analytics export has been running for 14 minutes, using several workers.' },
          { t: 'Start sharding', w: 'That is a project of months. You need relief in minutes.' } ] },
        { s: 'The export was started by a colleague from an admin page. What now?', o: [
          { t: 'Cancel that query and tell the colleague', good: true, w: 'Right. It only reads data, so cancelling is safe, and telling them stops them from clicking the button again.' },
          { t: 'Wait for it to finish', w: 'Nobody knows how long it needs, and customers are timing out now.' },
          { t: 'Kill all connections', w: 'That also breaks every customer request in progress.' } ] },
        { s: 'How do you stop it from happening next week?', o: [
          { t: 'Ask people not to use the export', w: 'Somebody will forget, or somebody new will join.' },
          { t: 'Buy a database twice the size', w: 'The export will simply use both halves.' },
          { t: 'Run exports on a read replica with a time limit', good: true, w: 'Right. Reports can no longer compete with customers.' } ] },
      ],
    },
    links: [['pb', 'indexes'], ['pb', 'replication'], ['pb', 'redis-cache'], ['pb', 'feature-flags']],
  },
  {
    id: 'charged-twice', cat: 'design', icon: '💳', title: 'A customer was charged twice. How did it happen, and how do you prevent it?',
    aka: ['The user clicked Pay two times.', 'How do you make an API safe to retry?', 'A webhook arrived twice.'],
    tests: 'Whether you know that networks **lose replies**, so retries are normal, and that the server must make them safe.',
    short: 'Usually the first payment worked but the **reply was lost**, so the app or the user tried again. First I help the customer: confirm with the payment provider and refund. Then I prevent it with an **idempotency key**: the client sends the same key with every retry, a **unique constraint** lets only the first one through, and later ones get the saved result.',
    steps: [
      { t: 'Help the customer first', d: 'Check the provider\'s records, refund the extra charge and tell the customer. Then search for others with the same problem.' },
      { t: 'Find where it doubled', d: 'A double click, a client retry, a load balancer retry, a queue message delivered twice, or a webhook sent twice.' },
      { t: 'Add an idempotency key', d: 'The client creates one key **per purchase**, not per click, and sends it on every retry.' },
      { t: 'Let the database decide', d: 'Use a unique constraint. "Check if it exists, then insert" fails when two requests check at the same moment.' },
      { t: 'Pass the key on', d: 'Send the same key to the payment provider too, so a crash between your database and theirs is also safe.' },
      { t: 'Reconcile daily', d: 'Compare your payments with the provider\'s report. It catches whatever the code missed.' },
    ],
    code: { title: 'One key, one charge', lang: 'js', src: `// payments has: UNIQUE (customer_id, idempotency_key)
async function pay({ customerId, key, orderId, amount }) {
  const { rowCount } = await db.query(
    \`INSERT INTO payments (customer_id, idempotency_key, order_id, amount, status)
     VALUES ($1, $2, $3, $4, 'pending')
     ON CONFLICT (customer_id, idempotency_key) DO NOTHING\`,
    [customerId, key, orderId, amount],
  );

  if (rowCount === 0) {
    // A retry: return the first attempt's result, even if it is still pending
    const { rows } = await db.query(
      'SELECT * FROM payments WHERE customer_id = $1 AND idempotency_key = $2',
      [customerId, key],
    );
    return rows[0];
  }

  // The provider gets a stable key as well. If we crash here, a background
  // job finds old "pending" rows and asks the provider what happened.
  const charge = await provider.charge({ amount, idempotencyKey: \`\${customerId}:\${key}\` });
  const { rows } = await db.query(
    \`UPDATE payments SET status = $3, provider_id = $4
     WHERE customer_id = $1 AND idempotency_key = $2 RETURNING *\`,
    [customerId, key, charge.status, charge.id],
  );
  return rows[0];
}` },
    weak: '"I would disable the Pay button after the first click."',
    weakWhy: 'Good for the user interface, but it does nothing for lost replies, page refreshes, queue redelivery or duplicate webhooks.',
    strong: '"The logs show two charges eight seconds apart for one order. The first timed out in our app but succeeded at the provider, and our retry made a second. I refund it, then find 14 more cases with a query. The fix is an idempotency key created with the order, a unique constraint, and the same key sent to the provider. A daily reconciliation job confirms it stays at zero."',
    follow: [
      { q: 'A payment timed out. Did it succeed?', a: 'You cannot know from the timeout. Keep it as pending and ask the provider, or retry with the same key. Never mark it as failed and charge again with a new key.' },
      { q: 'How do you handle duplicate webhooks?', a: 'Verify the signature, store the event ID with a unique constraint, and skip events you have already seen. Reply quickly and do slow work in the background.' },
    ],
    links: [['pb', 'idempotency'], ['pb', 'timeouts-retries'], ['pb', 'saga'], ['pb', 'queues']],
  },
  {
    id: 'traffic-spike', cat: 'design', icon: '📈', title: 'You expect 10 times more traffic next week. How do you prepare?',
    aka: ['We are going on TV tomorrow.', 'How do you prepare for a big sale?', 'How would you scale this system?'],
    tests: 'Whether you find the **first bottleneck** with data, and plan what happens when you are still wrong.',
    short: 'I ask what "10 times" means: which pages, reads or writes, and for how long. I **load test** the real user journey to find what breaks first. Then I take the cheap wins: CDN and cache for reads, a queue for slow writes, and **capacity added in advance**, because autoscaling is too slow for a sudden spike. Finally I plan to fail well: rate limits, features I can switch off, and a waiting room.',
    steps: [
      { t: 'Turn it into numbers', d: 'Today 200 requests per second at peak, so plan for 2,000 plus a margin. Which endpoints? How many are reads?' },
      { t: 'Load test the journey', d: 'Browse, search, add to cart, pay, with realistic data. Raise the load until something breaks. That is your first bottleneck.' },
      { t: 'Serve less from the origin', d: 'Put static files and public pages on the CDN and cache popular reads. The cheapest request is the one you never handle.' },
      { t: 'Smooth out the writes', d: 'Accept the order fast, then send emails, invoices and analytics through a queue.' },
      { t: 'Scale before the event', d: 'Raise the minimum number of instances, check cloud quotas, and warn partners such as the payment provider.' },
      { t: 'Prepare to degrade', d: 'Decide what to switch off first, such as recommendations or reviews. Keep checkout alive to the end.' },
      { t: 'Freeze and watch', d: 'Stop risky releases, share one dashboard, name who is on call, and practise the rollback.' },
    ],
    weak: '"I would use Kubernetes with autoscaling and microservices."',
    weakWhy: 'A redesign one week before the event adds risk. More app servers also do not help if the database is the limit.',
    strong: '"I test at twice today\'s peak and keep going. At five times, the database runs out of connections, while the app servers are at 40%. So I cache the product pages for 60 seconds, which removes most reads, add a connection pooler, and run the test again to 12 times. I put a waiting room in front of checkout in case we are still wrong."',
    follow: [
      { q: 'Why is autoscaling not enough?', a: 'New instances often need a minute or more to start and warm up, and a TV spike arrives in seconds. It also cannot scale your database or your partners.' },
      { q: 'What if you have only one day?', a: 'CDN caching, a larger database instance, a higher minimum instance count, a rate limit and a simple static fallback page. No new architecture.' },
    ],
    drill: {
      intro: 'Your shop will be shown on TV in seven days. Marketing expects 10 times the traffic.',
      turns: [
        { s: 'What do you do first?', o: [
          { t: 'Split the app into microservices', w: 'Seven days before the event is the worst time for a rewrite.' },
          { t: 'Multiply every server by 10', w: 'Expensive, and the database or a partner may still be the limit. You would find out live on TV.' },
          { t: 'Load test the main user journey', good: true, w: 'Right. It shows that at four times normal traffic, the product page exhausts the database.' } ] },
        { s: 'Product pages are the same for everyone and change a few times a day.', o: [
          { t: 'Cache them on the CDN for 60 seconds', good: true, w: 'Right. The origin now handles about one request per page per minute from each CDN location, not thousands.' },
          { t: 'Add ten read replicas', w: 'It could work, but it costs much more than not asking the database at all.' },
          { t: 'Rewrite the page in a faster language', w: 'The database is the limit, not the language.' } ] },
        { s: 'The test now passes at 12 times. What else do you need?', o: [
          { t: 'Nothing, the test passed', w: 'Real users do things your test did not. Marketing may also be wrong about 10 times.' },
          { t: 'A plan for being wrong: rate limits, switches for optional features, a waiting room', good: true, w: 'Right. If 30 times arrives, some users wait, but the shop still sells.' },
          { t: 'Release the new checkout on the same day', w: 'Never add a risky change to your busiest day.' } ] },
      ],
    },
    links: [['pb', 'load-testing'], ['pb', 'cdn'], ['pb', 'auto-scaling'], ['pb', 'queues'], ['pb', 'graceful-degradation']],
  },
  {
    id: 'your-mistake', cat: 'people', icon: '🙈', title: 'Tell me about a mistake you made in production.',
    aka: ['When did you break something?', 'Tell me about a failure.', 'What is your biggest professional regret?'],
    tests: 'Honesty and ownership. Everybody has broken something. They want to know if you **said so quickly** and fixed the process.',
    short: 'Choose a **real** mistake with real impact. Say "I" clearly, explain how you noticed and **who you told**, how you fixed it, and which safeguard now makes the same mistake hard to repeat. Spend more time on the recovery than on the error.',
    steps: [
      { t: 'Say it plainly', d: '"I ran a migration that locked the orders table for four minutes." No excuses and no blaming others.' },
      { t: 'Show the first minutes', d: 'You raised your hand early, even though it was uncomfortable. This is what they most want to hear.' },
      { t: 'Explain the recovery', d: 'What you did to limit the damage, and how you checked that it was really over.' },
      { t: 'Change the system', d: 'A lock timeout, a review step, a test. "I am more careful now" is not a safeguard.' },
    ],
    weak: '"My mistake is that I work too hard." Or: "The tester missed a bug and it went live."',
    weakWhy: 'The first avoids the question. The second blames a colleague. Both suggest you would hide the next problem.',
    strong: '"I added an index without the concurrent option, and it blocked writes to our orders table. I saw the errors within a minute, posted in the incident channel that it was my change, and cancelled it. Orders failed for about four minutes. Then I added a lock timeout to our migration tool and a check in CI that rejects that kind of statement. It has since caught two more, one of them mine."',
    strongNote: 'This is an example of the shape. Use a true story of your own.',
    follow: [
      { q: 'What did your manager say?', a: 'Answer honestly and calmly. A good line is that the discussion was about the process, not about you.' },
      { q: 'What kind of mistake should I not pick?', a: 'Avoid ones about dishonesty, ignoring a security rule, or a mistake you repeated. Also leave out confidential customer details.' },
    ],
    star: true,
    links: [['pb', 'deployments'], ['pb', 'feature-flags']],
  },
  {
    id: 'disagreement', cat: 'people', icon: '🤝', title: 'What do you do when you disagree with a teammate or your lead?',
    aka: ['Tell me about a conflict at work.', 'Your lead chose a design you think is wrong.', 'How do you handle code review arguments?'],
    tests: 'Whether you can argue about the **idea** and not the person, and still support a decision that went against you.',
    short: 'I first make sure I **understand their reason**, because they may know something I do not. Then I move the discussion from opinion to **evidence**: a small test, numbers, or the cost if we are wrong. If it is easy to undo, I go with their choice and move on. If it is hard to undo, I write my concern down clearly. Once decided, I support it fully.',
    steps: [
      { t: 'Understand first', d: 'Repeat their argument back until they say "yes, exactly". Many conflicts end here.' },
      { t: 'Agree on the goal', d: '"We both want to release by Friday without losing data." Now you are on the same side of the table.' },
      { t: 'Bring evidence', d: 'A two-hour prototype or a load test settles more than two hours of debate.' },
      { t: 'Weigh the cost of being wrong', d: 'Easy to undo: decide fast. Hard to undo, such as a data model or public API: slow down and ask a third person.' },
      { t: 'Decide and commit', d: 'Support the choice in public and in your work. No "I told you so" later.' },
    ],
    weak: '"I never have conflicts." Or: "I explained why I was right until they agreed."',
    weakWhy: 'The first is not believable. The second shows that you listen only to win.',
    strong: '"My lead wanted MongoDB and I preferred PostgreSQL. I asked why and learned that he worried about schema changes slowing us down. I built the same feature in both in one afternoon, using a JSON column in PostgreSQL. That answered his concern, and we chose PostgreSQL. On another project it went the other way: he picked a library I did not like, it was easy to replace, so I just helped make it work."',
    strongNote: 'This is an example of the shape. Pick a case where you also changed your mind about something.',
    follow: [
      { q: 'What if you are sure the decision is dangerous?', a: 'For security, data loss or legal risk, say it clearly and in writing, propose an alternative, and escalate openly. Tell your lead that you are doing it.' },
      { q: 'What if you were wrong?', a: 'Say so, quickly. "You were right about this one" builds more trust than winning.' },
    ],
    star: true,
    links: [],
  },
];
