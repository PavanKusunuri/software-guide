/* Real-time questions: production situations.
   Shape: q (as the interviewer asks it) → testing → say (spoken answer) → deep (full explanation)
   → optional flow / table / code → weak vs strong → follow-ups. */
export const PRODUCTION = [
  {
    id: 'production-breakdown', icon: '🚨', short: 'Production is down',
    q: 'Production is down right now and customers are complaining. What do you do?',
    testing: 'Whether you **restore service first and investigate second**. I also want to hear that you communicate, and that you have been on a real call at 2 a.m. rather than read about one.',
    say: "My first goal is to get users working again, not to find the root cause. I confirm the impact on the dashboard: who is affected, since when, and what is failing. Then I ask one question, *what changed?* If a deploy, a feature flag or a config change lines up with the start time, I roll it back straight away. While that runs, I post a short update in the incident channel so nobody has to chase me. Once error rates are back to normal and I have watched them for a while, I look for the root cause using logs and traces, fix it properly through the normal pipeline, and write a blameless post-mortem with action items so the same thing cannot hurt us twice.",
    deep: [
      { t: '1. Confirm and size it (first 2–5 minutes)', d: 'Look at error rate, latency and traffic. Is it everyone or one region? All endpoints or only checkout? This decides the severity and who gets woken up. If it is serious, one person becomes the **incident lead** who coordinates, and somebody else does the typing.' },
      { t: '2. Communicate early', d: 'Post something like: “Checkout is failing for about 30% of users since 14:05. We are rolling back the 14:00 release. Next update in 15 minutes.” A fixed next-update time stops managers and support from interrupting the people fixing it.' },
      { t: '3. Mitigate with the fastest safe lever', d: 'Roll back the release, turn off the feature flag, fail over to the replica, add capacity, or switch off a non-critical feature that is dragging the rest down. **You do not need to understand the bug to roll it back.** The exception is a release that ran a database migration: check that the old code still works with the new schema before you roll back.' },
      { t: '4. Keep the evidence', d: 'Before restarting everything, save what a restart destroys: a heap or thread dump, the logs, a list of running database queries. If possible, take one bad instance out of the load balancer and keep it alive to inspect.' },
      { t: '5. Find the root cause', d: 'Start with the timeline, then follow one failing request end to end using its trace ID. Test one theory at a time. Changing three things at once may fix it, but you will not know why.' },
      { t: '6. Make it hard to repeat', d: 'The post-mortem asks why the *system* allowed it, not who did it. Good action items are concrete, with an owner and a date: “alert when pool usage is above 80%”, “canary release for the payment service”. “Be more careful” is not an action item.' },
    ],
    flow: ['Alert fires', 'Confirm impact', 'Tell people', 'Roll back / mitigate', 'Verify recovery', 'Root cause', 'Post-mortem'],
    weak: '“I check the logs, find the bug, fix it and deploy.” Customers stay down for as long as your debugging takes, and you are pushing untested code under pressure.',
    strong: 'You separate **mitigation** from the **fix**, mention communication without being asked, and finish with prevention.',
    follow: [
      { q: 'You rolled back, but it is still broken. Now what?', a: 'Then the release was probably not the cause, so I stop looking there. I check what else changes without a deploy: a third-party API, an expired certificate or secret, a full disk, a traffic spike, a scheduled job, or data that grew past a limit. I compare a healthy request with a failing one and see at which hop they differ.' },
      { q: 'Would you ever hotfix directly in production?', a: 'Only when no rollback exists and the damage is growing, for example wrong prices being charged. Even then a second person reviews it, it goes through the pipeline, and the same change is merged to the main branch immediately so the next deploy does not undo it.' },
      { q: 'How do you measure whether you are good at this?', a: 'Time to detect and time to recover, plus how often incidents repeat. If customers tell us before our alerts do, monitoring is the first thing to fix.' },
    ],
  },
  {
    id: 'api-suddenly-slow', icon: '🐌', short: 'API got slow, no deploy',
    q: 'An API that always took 200 ms now takes 5 seconds. Nobody deployed anything. How do you find out why?',
    testing: 'Whether you **narrow down with data** or start guessing. “I will add an index” before measuring is the trap.',
    say: "No deploy does not mean nothing changed. Data grows, traffic changes and dependencies slow down. First I check whether it is slow for everyone or just some requests, by comparing the median with the 95th and 99th percentile. Then I open one slow trace and see where the five seconds go: our code, the database, an external call, or waiting for a connection. That tells me which path to take. If it is the database, I look at the actual query plan. If it is a dependency, I add a timeout and a fallback. If it is waiting, some pool is exhausted and I find out who is holding it.",
    deep: [
      { t: 'Split the time first', d: 'A request spends its time in four places: **queueing** (waiting for a thread or a connection), **computing**, **database** and **network calls**. A trace shows the split in one picture. Without tracing, log the duration around each step.' },
      { t: 'Database: the plan may have flipped', d: 'As a table grows or its statistics go stale, the query planner can switch from an index scan to a full table scan. Nothing was deployed, yet the query is 50 times slower. `EXPLAIN (ANALYZE, BUFFERS)` shows it: look for a sequential scan on a big table, or an estimated row count far away from the real one. Also check for blocked queries waiting on a lock.' },
      { t: 'Waiting: the pool is exhausted', d: 'CPU is low, the database is calm, and requests are still slow. That usually means they are standing in line for a connection. The typical cause is code holding a database connection while it calls a slow external API. Making the pool bigger hides the problem and moves the load to the database.' },
      { t: 'Dependency: somebody else is slow', d: 'If a partner API went from 100 ms to 5 s, so did you. Set a timeout shorter than your own response target, and use a circuit breaker so you fail quickly instead of piling up.' },
      { t: 'Traffic: same count, different shape', d: 'One big customer with 50,000 orders, a bot reading page 900 of a list, or a cache that was flushed. Break latency down **by customer and by endpoint** before you conclude the whole API is slow.' },
    ],
    table: { head: ['What you see', 'Most likely cause', 'Next step'], rows: [
      ['Median fine, p99 terrible', 'A few heavy users, locks, cold cache', 'Group slow requests by user, tenant and parameters'],
      ['Everything slow, CPU low', 'Waiting on a pool or a dependency', 'Check pool wait time and outgoing call latency'],
      ['Everything slow, CPU 100%', 'Hot code, or too much traffic', 'Take a CPU profile, compare the request rate'],
      ['Database CPU 100%', 'Bad query plan or missing index', 'Top queries by *total* time, then `EXPLAIN`'],
    ] },
    code: { title: 'PostgreSQL: which queries cost the most, and who is blocked?', lang: 'sql', src: `-- 1. Total time matters more than the slowest single query
--    (needs the pg_stat_statements extension)
SELECT calls, round(mean_exec_time) AS avg_ms,
       round(total_exec_time) AS total_ms, query
FROM   pg_stat_statements
ORDER  BY total_exec_time DESC
LIMIT  10;

-- 2. Who is waiting for a lock, and who is holding it?
SELECT pid, pg_blocking_pids(pid) AS blocked_by, state, query
FROM   pg_stat_activity
WHERE  cardinality(pg_blocking_pids(pid)) > 0;` },
    weak: '“I will add caching and more servers.” More servers open more connections to a database that is already struggling, so it can get worse.',
    strong: 'You name the measurement **before** the fix, and you know that low CPU with high latency means waiting.',
    follow: [
      { q: 'The query is fast in your SQL client but slow from the app. Why?', a: 'The app may use different parameter values, a cached generic plan, or run the query hundreds of times (the N+1 problem). It may also be waiting for a connection before the query even starts. I capture the exact query and parameters from the app and run `EXPLAIN ANALYZE` with those.' },
      { q: 'What stops you from adding an index to every column?', a: 'Every index must be updated on each insert and on many updates, so writes slow down, and it takes disk and memory. I add indexes for queries that really run often, and I remove unused ones.' },
    ],
  },
  {
    id: 'memory-leak', icon: '🫗', short: 'Pods restart every few hours',
    q: 'Your Node.js service is killed for using too much memory every six hours, then restarts and works again. How do you handle it?',
    testing: 'Whether you can debug something that is not visible in the logs, and whether you know the difference between a **leak** and simply **needing more memory**.',
    say: "I look at the memory graph first. If it climbs in a straight line and never comes back down after garbage collection, it is a leak. If it jumps suddenly, it is one large request or job. For a leak, I take two or three heap snapshots some time apart under steady traffic and compare them: whatever keeps growing is the suspect, and the retainer path shows who is still holding it. In Node it is nearly always one of a few things: a Map used as a cache with no limit, event listeners added on every request, timers that are never cleared, or closures holding on to request objects. Meanwhile I make sure restarts are graceful so users do not notice.",
    deep: [
      { t: 'What a leak really is', d: 'JavaScript frees memory nobody can reach any more. So a leak is not “forgotten” memory. It is memory **something still points to**, even though you no longer need it. The fix is always the same: find the reference and drop it.' },
      { t: 'Buy time without hiding it', d: 'Run at least two instances, handle `SIGTERM` so requests in progress finish, and alert on memory growth. Scheduled restarts are fine for tonight, but write down that they are a bandage, or they will still be there in two years.' },
      { t: 'Find it with snapshots', d: 'Take one after warm-up, one after load, and one after more load. In Chrome DevTools use the **Comparison** view and sort by size difference. Taking a snapshot pauses the process and needs a lot of extra memory, so do it on an instance removed from the load balancer.' },
      { t: 'If the heap is flat but memory still climbs', d: 'Then it is outside the JavaScript heap: Buffers, a native module such as an image library, or memory fragmentation. Compare `heapUsed`, `external` and `rss` from `process.memoryUsage()` to tell which.' },
    ],
    code: { title: 'The most common leak, and the fix', lang: 'js', src: `// LEAK: grows forever, one entry per user, never removed
const cache = new Map();
async function getUser(id) {
  if (!cache.has(id)) cache.set(id, await db.loadUser(id));
  return cache.get(id);
}

// FIX: a cache needs a size limit AND an expiry
import { LRUCache } from 'lru-cache';
const users = new LRUCache({ max: 5_000, ttl: 60_000 });

async function getUserFixed(id) {
  let user = users.get(id);
  if (!user) {
    user = await db.loadUser(id);
    users.set(id, user);
  }
  return user;
}` },
    weak: '“I will increase the memory limit.” With a leak, that turns a crash every 6 hours into a crash every 12 hours.',
    strong: 'You read the **shape of the graph** first, then compare snapshots, and you can name the usual suspects.',
    follow: [
      { q: 'And how does a memory leak happen in React?', a: 'An effect starts something and never stops it: a subscription, an interval, a window event listener or a WebSocket. The fix is to return a cleanup function from `useEffect`. In a single-page app the tab may stay open all day, so small leaks add up.' },
      { q: 'How do you stop it from coming back?', a: 'A load test that runs for an hour and checks that memory settles, plus an alert on the growth rate rather than only on the limit.' },
    ],
  },
  {
    id: 'charged-twice', icon: '💳', short: 'Customer charged twice',
    q: 'A customer clicked “Pay” once, the page hung, they clicked again and got charged twice. How do you fix it, and how do you prevent it?',
    testing: 'Do you understand that in a distributed system a **timeout does not mean failure**? This is the question that shows whether you have worked with money.',
    say: "First, the customer: refund the duplicate and check whether others were affected. Then the design. Disabling the button helps the user experience, but it is not protection, because the network, the browser or a proxy can also retry. The real fix is an idempotency key. The client creates one unique ID per payment *attempt* and sends the same ID on every retry. The server stores that ID with a unique constraint before it charges, so the second request finds the first and returns the same result. I also pass the key on to the payment provider, and I run a reconciliation job that compares our records with theirs, because a timeout leaves us not knowing what happened.",
    deep: [
      { t: 'Why it happens', d: 'The request reached the server and the bank took the money, but the *response* got lost. From the browser, “it failed” and “it worked but I did not hear back” look the same. Any retry is dangerous unless the operation is safe to repeat.' },
      { t: 'Let the database decide', d: '“Check if it exists, then insert” has a gap: two requests can both check, both see nothing, and both charge. A **unique constraint** has no gap. Both try to insert and exactly one wins.' },
      { t: 'Record the intent before calling the bank', d: 'Save the payment as `PENDING`, call the provider, then update to `SUCCESS` or `FAILED`. If the server crashes in between, a `PENDING` row is left as evidence. Without it, money has moved and you have no record.' },
      { t: 'A timeout means “unknown”', d: 'Never mark a timed-out payment as failed. Keep it `PENDING` and find out the truth through the provider’s webhook or status API. Show the user “We are confirming your payment”, not “Payment failed, try again”.' },
      { t: 'Reconcile daily', d: 'Compare your records with the provider’s settlement report. Every serious payment system does this, because sooner or later something slips through every other layer.' },
    ],
    flow: ['Client creates key', 'Insert PENDING (unique key)', 'Charge with same key', 'Save result', 'Webhook confirms', 'Daily reconciliation'],
    code: { title: 'Idempotent payment endpoint', lang: 'js', src: `app.post('/payments', async (req, res) => {
  const key = req.get('Idempotency-Key');
  if (!key) return res.status(400).json({ error: 'Idempotency-Key required' });

  // The price comes from OUR order, never from the browser
  const order = await orders.findForUser(req.body.orderId, req.user.id);
  if (!order) return res.sendStatus(404);

  // UNIQUE (user_id, idem_key): only one request can win this insert
  const { rowCount } = await db.query(
    \`INSERT INTO payments (user_id, idem_key, order_id, amount, status)
     VALUES ($1, $2, $3, $4, 'PENDING')
     ON CONFLICT (user_id, idem_key) DO NOTHING\`,
    [req.user.id, key, order.id, order.total]);

  if (rowCount === 0) {                       // a retry: return what we already know
    return res.json(await findPayment(req.user.id, key));
  }

  try {
    const charge = await provider.charge({ amount: order.total, idempotencyKey: key });
    return res.json(await markPayment(req.user.id, key, charge.status));
  } catch (err) {
    // A clear "no" from the bank is a result. (How you detect it depends on the provider)
    if (err.declined) return res.status(402).json(await markPayment(req.user.id, key, 'FAILED'));
    // A timeout is NOT a failure. Leave it PENDING; webhook or reconciliation decides.
    return res.status(202).json({ status: 'PENDING' });
  }
});` },
    weak: '“I will disable the button after the first click.” It is a good touch, but a refresh, a second tab or a network retry goes straight past it.',
    strong: 'You say “unique constraint”, “timeout means unknown” and “reconciliation” without being led there.',
    follow: [
      { q: 'What if the user opens two tabs, so there are two different keys?', a: 'The key protects one attempt. The *order* needs its own rule: only one successful or pending payment per order, enforced with a partial unique index on `order_id`. The second tab then gets “This order is already being paid”.' },
      { q: 'How long do you keep the keys?', a: 'Longer than any client could still retry. 24 hours is common for the quick lookup, while the payment row itself stays forever for audit.' },
    ],
  },
  {
    id: 'zero-downtime-migration', icon: '🚚', short: 'Change a 100M-row table live',
    q: 'You must rename a column on a table with 100 million rows, and the site cannot go down. How?',
    testing: 'Whether you know that during a deploy **old and new code run at the same time**, and that one careless `ALTER TABLE` can lock everything.',
    say: "I would not rename it in one step. The rename itself is quick, but the moment it happens every server still running the old code breaks. I use expand and contract. I add the new column, deploy code that writes to both, copy the old data across in small batches, check that both match, switch reads to the new column, stop writing the old one, and only drop it a release or two later. Each step is deployable on its own and can be rolled back. It is slower, but at no point is there a moment where it all has to go right.",
    deep: [
      { t: 'The rule', d: 'The database must always work with **both** the current version of the code and the previous one. During a rolling deploy both are live, and you may have to roll back.' },
      { t: 'Expand', d: 'Add the new nullable column. In PostgreSQL this only changes metadata, so it is fast. It still needs a brief exclusive lock, and if a long query is running, your `ALTER` waits **and every query behind it waits too**. Set a `lock_timeout` so it gives up quickly and you can retry.' },
      { t: 'Migrate in batches', d: 'One `UPDATE` over 100M rows means one huge transaction, lots of bloat and replicas falling behind. Update a few thousand rows at a time, commit, pause, continue. Make the script safe to stop and restart.' },
      { t: 'Verify, then switch', d: 'Count the rows where old and new differ. It must be zero before reads move over. Put the switch behind a feature flag so going back takes seconds.' },
      { t: 'Contract', d: 'Drop the old column only when no running version, report or script touches it. This is the only step you cannot undo, so it is the last and the least hurried.' },
    ],
    flow: ['Add new column', 'Write to both', 'Backfill in batches', 'Verify equal', 'Read from new', 'Stop writing old', 'Drop old'],
    code: { title: 'PostgreSQL: the safe version of each step', lang: 'sql', src: `SET lock_timeout = '3s';                      -- fail fast instead of blocking the site
ALTER TABLE users ADD COLUMN phone_number text;

-- Backfill by primary-key range, one small transaction per batch
UPDATE users
SET    phone_number = phone
WHERE  id > :last_id AND id <= :last_id + 5000
AND    phone_number IS DISTINCT FROM phone;

-- Build the index without blocking writes (cannot run inside a transaction)
CREATE INDEX CONCURRENTLY idx_users_phone_number ON users (phone_number);

-- Must return 0 before you switch reads
SELECT count(*) FROM users WHERE phone_number IS DISTINCT FROM phone;` },
    weak: '“I will run the migration at night.” There may be no quiet hour, and if it fails at 3 a.m. you are half migrated and tired.',
    strong: 'You name **expand and contract**, mention locks and batches, and keep every step reversible.',
    follow: [
      { q: 'Is a rename really worth all this?', a: 'Often no, and I would say so. If it is only cosmetic, I map the name in the ORM and leave the column alone. I use the full process when the type or the meaning changes.' },
      { q: 'How do you add a NOT NULL constraint safely?', a: 'Add a `CHECK (col IS NOT NULL) NOT VALID`, which is instant and applies to new rows. Then run `VALIDATE CONSTRAINT`, which scans the table without blocking writes. After that `SET NOT NULL` can use the check and skip its own full scan (PostgreSQL 12 and later).' },
    ],
  },
];
