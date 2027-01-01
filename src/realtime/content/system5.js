/* Real-time questions, fifth batch: system design as situations.
   "Design X from zero" lives in the Design Problems section; here an existing system gets into trouble. */
export const SYSTEM5 = [
  {
    id: 'celebrity-post-fanout', icon: '🌟', short: 'A star posts, and the feed stands still',
    q: 'In your social app, posts normally appear in followers’ feeds within a second. When a star with 40 million followers posts, everyone’s posts are delayed by 20 minutes. Why, and how do you change the design?',
    testing: 'Whether you know the two ways to build a feed, and combine them, since **a few users break the average**.',
    say: "It sounds as if we write every post into the feed of each follower. That is a good design for normal users: with 200 followers, it is 200 small writes, and reading the feed is very fast. With 40 million followers, it is 40 million writes for one post. They fill the queue, and all other posts wait behind them. So I treat the two groups differently. Normal users: write into the feeds as before. Very large accounts: save the post only once, and mix it in when a follower opens their feed. Each user follows only a handful of such stars, so that costs little. As first aid, the large jobs get their own queue, so that they no longer block everyone else.",
    plain: 'The postman puts a letter into every letterbox. For a birthday invitation to 20 people, that is perfect. If someone wants to inform 40 million, you do not send every postman out for days. You hang up a poster in the square, and whoever passes by looks at it.',
    deep: [
      { t: 'Writing ahead (fan-out on write)', d: 'The feed is ready, and reading is one simple access. The price: writes = number of followers, also for people who have not opened the app for a year.' },
      { t: 'Collecting when reading (fan-out on read)', d: 'A post is written once. But when opening the feed, you have to query everybody the user follows and sort the result.' },
      { t: 'The mixture', d: 'Set a limit, for example 100,000 followers. Below it, write ahead. Above it, collect when reading. The newest posts of the stars are in the cache anyway, because everybody wants them.' },
      { t: 'Skip the inactive', d: 'If someone has not been here for 30 days, do not write into their feed. Build it when they return. In many apps this saves more than half of the writes.' },
      { t: 'Calculate', d: '40 million writes at 100,000 per second are almost 7 minutes, if nothing else is happening. If normal posts already use most of that, it becomes 20 minutes and more.' },
    ],
    table: { head: ['', 'Write ahead', 'Collect when reading'], rows: [
      ['Posting', 'Expensive with many followers', 'One write'],
      ['Opening the feed', 'Very fast', 'Slower, many sources'],
      ['Good for', 'Normal accounts', 'Stars and inactive readers'],
    ] },
    code: { title: 'Merge both parts when reading', lang: 'js', src: `const LIMIT = 50;

export async function readFeed(userId, before = Date.now()) {
  const [prepared, stars] = await Promise.all([
    feedStore.newest(userId, { before, limit: LIMIT }),   // written ahead
    follows.largeAccounts(userId),                         // usually fewer than 20
  ]);
  const starPosts = await Promise.all(
    stars.map((id) => postCache.newestBy(id, { before, limit: LIMIT })));

  const seen = new Set();                                  // an account can cross the limit
  return [...prepared, ...starPosts.flat()]
    .sort((a, b) => b.createdAt - a.createdAt)
    .filter((p) => !seen.has(p.id) && seen.add(p.id))
    .slice(0, LIMIT);
}` },
    weak: '“We need more workers.” With ten times as many, you are ten times faster at doing unnecessary work. And the next star has 100 million.',
    strong: 'You calculate the writes, see that **the average hides the extreme case**, and combine both ways.',
    follow: [
      { q: 'The star deletes the post. What happens now?', a: 'For large accounts it is easy, as there is only one copy. For normal ones, I do not search through all feeds. The feed stores only the ID, the post is loaded when displaying, and deleted ones are left out. The clean-up follows later.' },
      { q: 'An account grows from 99,000 to 101,000 followers. Does anything break?', a: 'Old posts are in the feeds, new ones are collected when reading. In between, a post may come from both sources, so I remove duplicates by ID. I also make the change only in one direction, so that it does not jump back and forth at the limit.' },
    ],
  },
  {
    id: 'hot-like-counter', icon: '❤️‍🔥', short: 'One viral video, one locked row',
    q: 'A video goes viral: 50,000 likes per second. The database slows down, although all other videos are quiet. The code runs UPDATE videos SET likes = likes + 1. What now?',
    testing: 'Whether you recognise a **hot row**, and ask how exact a number really has to be.',
    say: "All 50,000 updates want the same row, and only one can change it at a time. The others wait and hold their connections, and so it affects the whole application. A bigger machine does not help, because it is a queue at a single point. I separate two things. *Who* liked it is important: that is a row for each user and video, with a unique key, and these rows do not get in each other’s way. *How many* likes there are is only a display. Nobody notices whether it says 1,204,331 or 1,204,900. So I count in Redis or collect in the workers, and write one update per second into the database: plus 50,000, once. If the counter gets lost, I can calculate it again from the rows.",
    plain: 'At a concert, 50,000 people want to draw a line on *one* sheet of paper with *one* pen. Give each entrance its own sheet instead, and add them up every minute. The total is a minute old, and nobody waits.',
    deep: [
      { t: 'Truth and display', d: 'The table `likes (user_id, video_id)` is the truth: it prevents double likes and knows whether *you* have liked it. The number is a derived value.' },
      { t: 'Combine writes', d: 'Redis `INCR` can do 100,000 and more per second on one key. A worker reads the sum each second and writes *one* update.' },
      { t: 'Or divide it', d: 'Instead of one row, 50 rows per video, each like picks one at random. Reading adds them up. It works without Redis, but reading is more expensive.' },
      { t: 'Reading is just as hot', d: 'Millions see this number. Put it in the CDN or cache for a few seconds, so that they do not all ask.' },
      { t: 'If Redis fails', d: 'You lose at most the last second of the *display*. A nightly job corrects the numbers from the truth.' },
    ],
    flow: ['Like → row in likes', 'INCR in Redis', 'Every second: GETDEL', 'One UPDATE + n', 'Nightly: count again'],
    code: { title: 'Count quickly, write rarely', lang: 'js', src: `export async function like(userId, videoId) {
  // The truth: each user at most once. These rows do not block each other
  const { rowCount } = await db.query(
    'INSERT INTO likes (user_id, video_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
    [userId, videoId]);
  if (rowCount === 0) return;                       // had already liked it
  await redis.multi()
    .incr(\`likes:pending:\${videoId}\`)
    .sadd('likes:dirty', videoId)
    .exec();
}

// Runs every second in one worker
export async function flush() {
  const ids = await redis.spop('likes:dirty', 500);
  for (const id of ids) {
    const n = Number(await redis.getdel(\`likes:pending:\${id}\`));   // read and reset in one step
    if (n) await db.query('UPDATE videos SET likes = likes + $1 WHERE id = $2', [n, id]);
  }
}` },
    weak: '“SELECT count(*) FROM likes each time.” With millions of likes, that is even more expensive, and it happens with every view.',
    strong: 'You separate the **truth from the display**, and put the exactness where it is needed.',
    follow: [
      { q: 'Would you do the same with the stock of a product?', a: 'No. There the number is a decision: if it is wrong, I sell something I do not have. There I accept the waiting, or divide the stock into several portions, so that not everyone wants the same row. “About right” is only allowed if a mistake costs nothing.' },
      { q: 'In your code, the process dies between GETDEL and UPDATE. What happens?', a: 'These likes are missing from the displayed number, but not from the truth. The nightly job corrects it. If that were not enough, I would first rename the key and delete it only after the update. But then a crash could count twice. One of the two always remains without a shared transaction.' },
    ],
  },
  {
    id: 'noisy-neighbour', icon: '🔊', short: 'One big customer slows all the others',
    q: 'In your SaaS product, a large customer imports 3 million rows. During this time, all the other customers complain about slowness. How do you protect them?',
    testing: 'Whether you think about **fairness** in shared systems, and do not immediately build a database for each customer.',
    say: "Everybody shares the same resources: workers, database, connection pool. And whoever asks for the most gets the most. That is not evil, only unfair. First aid: slow down this import. Then I build in fairness at every shared place. At the API, a limit per customer and not just in total. For background jobs, not one long queue, but taking turns: each customer gets, say, at most five workers at once. In the database, a time limit per query, and large imports in small blocks with pauses. And I measure everything by customer, because without that number I would not even know who it is. If one customer is permanently very large, they get their own database, and pay for it.",
    plain: 'An all-you-can-eat buffet with one queue. A coach with 60 people arrives, and the couple behind them waits for an hour. The solution is not a separate restaurant for everyone, but a second queue, and a rule: at most five people from one group at the buffet at the same time.',
    deep: [
      { t: 'Fair queues', d: 'One queue per customer, and the workers go round. Or simpler: a maximum number of running jobs per customer. SQS offers “fair queues” for this, using a `MessageGroupId`.' },
      { t: 'Separate fast from slow', d: 'Imports and exports get their own workers and, if possible, their own database replica. An import may take longer. A click may not.' },
      { t: 'Visible per customer', d: 'Requests, database time and jobs per customer. Mostly, 1% of the customers cause half of the load. This list is also valuable for sales.' },
      { t: 'Levels of separation', d: 'All in one database (cheap), large ones in their own (mixed), each their own (expensive, but strict). Most products end up with the middle way.' },
      { t: 'Talk to the customer', d: 'A progress bar, “your import will take about 40 minutes”, turns a problem into a normal process.' },
    ],
    table: { head: ['Shared place', 'What happens', 'Protection'], rows: [
      ['API', 'One client sends thousands of requests', 'Limit per customer, 429'],
      ['Queue', '3 million jobs are in front of yours', 'Maximum per customer, taking turns'],
      ['Database', 'Long queries and locks', 'Time limit, small blocks, replica'],
      ['Cache', 'Their data pushes yours out', 'Quota or a separate cache'],
    ] },
    code: { title: 'At most five jobs per customer at a time', lang: 'sql', src: `-- Worker takes the next job, but skips customers who already have 5 running.
-- SKIP LOCKED: two workers never take the same job.
UPDATE jobs SET status = 'running', started_at = now()
WHERE id = (
  SELECT j.id FROM jobs j
  WHERE j.status = 'waiting'
    AND (SELECT count(*) FROM jobs r
         WHERE r.tenant_id = j.tenant_id AND r.status = 'running') < 5
  ORDER BY j.created_at
  LIMIT 1
  FOR UPDATE SKIP LOCKED
)
RETURNING id, tenant_id, payload;` },
    weak: '“We scale up during the import.” The import then simply takes the new capacity as well, and you pay for it.',
    strong: 'You find **every shared place**, limit it per customer, and see separation as the last step.',
    follow: [
      { q: 'Is the limit of five in your SQL exact?', a: 'Not completely. Two workers can count at the same moment and both see four. Then there are six. As protection against overload, that is fine. If it had to be exact, I would lock a row per customer first.' },
      { q: 'The big customer brings 40% of the revenue and wants more speed. What do you offer?', a: 'Their own workers and their own database, with a price that covers it. Technically it is a good moment, because they stop disturbing others. But I keep the same code and the same version for everyone, or we will soon maintain two products.' },
    ],
  },
  {
    id: 'search-index-out-of-sync', icon: '🔎', short: 'The search finds deleted products',
    q: 'Your shop stores products in PostgreSQL and searches in Elasticsearch. Customers find products that no longer exist, and new ones are missing. The code writes to both, one after the other. What is wrong with that?',
    testing: 'Whether you recognise the **dual write problem**. It is behind very many “sometimes the data is wrong” bugs.',
    say: "Two systems, two writes, no shared transaction. If the second one fails, or the process dies in between, they differ, and nobody ever notices. Also, two changes to the same product can arrive in a different order in the search, and then the old one wins for ever. So I make PostgreSQL the only truth. The application writes only there. The search is a copy that follows: either through an outbox table in the same transaction, or by reading the database log with change data capture. The copy is then a second behind, but it does not lose anything. I also send a version, so that old changes cannot overwrite newer ones. And I can rebuild the index completely, because I will need that sooner or later.",
    plain: 'You keep a diary and tell your sister everything by phone as well. If she does not answer, her version has a gap. Better: only you write the diary, and she reads along from where she stopped last time. If she is on holiday for a week, she simply continues reading.',
    deep: [
      { t: 'Why try/catch does not help', d: 'If Elasticsearch fails, you could undo the database change. But what if undoing fails, or the answer came too late and it was saved after all? Every repair has the same gap again.' },
      { t: 'Outbox or CDC', d: '**Outbox**: you write an event into a table in the same transaction. Easy to understand, needs code. **CDC**, for example Debezium: reads the database log. Also catches changes made by hand, but is one more system to run.' },
      { t: 'The order', d: 'Elasticsearch accepts an external version: older numbers are rejected. Without this, a slow worker can bring back yesterday.' },
      { t: 'Do not trust the search blindly', d: 'The search returns IDs, and price and availability come from the database. Then a deleted product may take up a place in the results, but nobody can buy it.' },
      { t: 'Compare and rebuild', d: 'Every night, compare numbers and samples. For a rebuild, fill a new index beside the old one, and switch over with an alias, without downtime.' },
    ],
    flow: ['Write to PostgreSQL + outbox', 'Commit', 'Worker reads the outbox', 'Index with version', 'Nightly comparison'],
    code: { title: 'Only the newest version wins', lang: 'js', src: `// The version is increased in the same transaction as the product
export async function saveProduct(p) {
  await db.transaction(async (tx) => {
    const { rows } = await tx.query(
      \`UPDATE products SET name = $2, deleted = $3, version = version + 1
       WHERE id = $1 RETURNING version\`, [p.id, p.name, p.deleted ?? false]);
    if (!rows.length) throw new Error('product not found');
    await tx.query('INSERT INTO outbox (product_id) VALUES ($1)', [p.id]);
  });
}

// Worker: reads the CURRENT state, so repeating it is harmless
export async function indexProduct(id) {
  const { rows: [p] } = await db.query('SELECT * FROM products WHERE id = $1', [id]);
  const target = { index: 'products', id, version: p.version, version_type: 'external' };
  try {
    if (p.deleted) await search.delete(target);
    else await search.index({ ...target, document: { name: p.name } });
  } catch (e) {
    // 409: the search already has something newer. 404: it was already deleted
    if (e.statusCode !== 409 && e.statusCode !== 404) throw e;   // everything else: try again
  }
}` },
    weak: '“Every hour, a job copies everything again.” The mistakes then live for only an hour, but with millions of products the job soon takes longer than that.',
    strong: '**One truth, one copy that follows**, protection against the wrong order, and a way to rebuild.',
    follow: [
      { q: 'An editor saves a product and does not find it in the search right away. They think it is broken. What do you do?', a: 'After saving, I show the product directly from the database and not from the search. In the admin area I say “visible in the search within a few seconds”. It is mostly a question of expectation, not of technology.' },
      { q: 'Could you search in PostgreSQL instead and save yourself all this?', a: 'Often yes, and I would ask that first. The built-in full-text search with a trigram index is enough for tens of thousands of products. Elasticsearch is worth it for typing errors, synonyms, facets and good ranking on large amounts of data.' },
    ],
  },
  {
    id: 'region-goes-down', icon: '🗺️', short: 'An entire cloud region fails',
    q: 'Your cloud region is down for six hours, and your product with it. The managing director says: “This must never happen again. Make us run in two regions.” What do you answer?',
    testing: 'Whether you translate a wish into **two numbers and a price**, before drawing an architecture.',
    say: "I would first ask two questions: how long may we be down, and how much data may we lose? Those are called RTO and RPO. “Never” and “nothing” are possible, but may triple the cost and make every feature slower to build. Then I show steps with prices. Backups in a second region: cheap, back in several hours. A small copy that is always running, with a replicated database: some minutes, moderate cost. Both regions fully active: seconds, but then two places write, and we have to solve conflicts. For most companies, the middle step is right. And whichever we choose, we have to practise it. A plan that nobody has tried is only a wish. I also check whether something in our own region would have been needed to switch over.",
    plain: 'After a power cut, the boss wants “never again without power”. You can keep candles, buy a generator that starts after a minute, or build a second house with its own power station. All three are sensible, depending on whether you run a bakery or an operating theatre.',
    deep: [
      { t: 'RTO and RPO', d: '**RTO**: how long until we are working again? **RPO**: how many minutes of data may be missing? The business has to decide both, because both cost money.' },
      { t: 'The database is the hard part', d: 'You can start servers anywhere. Data between regions is copied with a delay, so a sudden change loses the last seconds. Waiting for the other region with each write costs 50 to 150 ms.' },
      { t: 'Who throws the switch?', d: 'Automatically, a short network problem can lead to **both** regions believing they are in charge. So many teams let a person decide, but everything after that runs by itself.' },
      { t: 'The hidden dependencies', d: 'Login service, DNS administration, container images, secrets, and the pipeline. If they are all in the failed region, your second one cannot start.' },
      { t: 'Practise', d: 'Twice a year, really switch over, with a stopwatch. The first time something always goes wrong, and that is exactly the point.' },
    ],
    table: { head: ['Step', 'Back in', 'Data loss', 'Extra cost'], rows: [
      ['Backup in a second region', 'Hours', 'Up to the last backup', 'Small'],
      ['Pilot light: only the database runs', '10–60 minutes', 'Seconds', 'Moderate'],
      ['Warm standby: everything runs, small', 'Minutes', 'Seconds', 'Higher'],
      ['Active in both regions', 'Seconds', 'Almost none, but conflicts', 'Double or more, plus complexity'],
    ] },
    weak: '“Then we deploy everything to two regions.” And where is the database that both write to? That is where the question begins.',
    strong: 'You ask for **RTO and RPO**, offer steps with prices, and insist on practising.',
    follow: [
      { q: 'Are several availability zones not enough?', a: 'For most failures, yes: a power cut or a broken data centre. They are close together, so the database can copy synchronously. Whole regions fail rarely. So I do the zones properly first, before I even talk about a second region.' },
      { q: 'After six hours, the old region comes back. What now?', a: 'Do not simply switch back. The old database may contain writes that the new one never received. I first set it up as a copy of the new one, compare what is missing, and switch back in peace on a quiet day. Going back is often riskier than the failover.' },
    ],
  },
  {
    id: 'paid-after-hold-expired', icon: '💺', short: 'Paid, but the seat is already gone',
    q: 'Your ticket shop holds a seat for 10 minutes. A customer pays at the very last moment, and the bank answers 30 seconds later. In the meantime, someone else has bought the seat. How do you prevent this?',
    testing: 'Whether you think about **time across system borders**. Every single step looks correct here.',
    say: "The seat and the payment have two different clocks. When the payment begins, the hold may no longer simply run out. So I use states: *free*, *held*, *payment running*, *sold*. When the customer clicks “pay”, I check in one step that the hold is still valid, and change it to “payment running”, with its own longer time limit. From then on, nobody else can take the seat. The bank’s limit must be shorter than mine. If the bank refuses, the seat becomes free again. If the answer never comes, a job asks the bank about the result before it releases anything. And if it goes wrong in spite of everything, I refund automatically and offer the customer an alternative, before they have to complain.",
    plain: 'You reserve a table until eight. At 7:59 you come through the door, but the waiter gives the table away at eight sharp, while you are hanging up your coat. A good waiter puts up a sign as soon as you are in the building: “guest has arrived”.',
    deep: [
      { t: 'A state machine instead of a time stamp', d: '`held_until < now()` alone cannot express that somebody is paying at this moment. With clear states, you can write down for each one what may happen next.' },
      { t: 'Authorise first, collect later', d: 'With cards, you can first only reserve the amount. If the seat is gone, you release it, and nothing is ever charged. Not every payment method can do this.' },
      { t: 'Change with a condition', d: '`UPDATE … WHERE status = \'held\' AND held_by = me AND held_until > now()`. If zero rows were changed, it was too late, and the payment does not even start.' },
      { t: 'The missing answer', d: 'A timeout does not mean “refused”. Ask for the status with your own payment number. Only when it is certain that no money flowed is the seat released.' },
      { t: 'The display', d: 'The countdown on the page comes from the server and shows a little less than the truth, for example 9:30 instead of 10:00. That avoids most of these cases.' },
    ],
    flow: ['free', 'held (10 min)', 'payment running (own limit)', 'sold, or free again'],
    code: { title: 'Three transitions, each with a condition', lang: 'sql', src: `-- 1. Hold: free seats, or those whose hold has run out
UPDATE seats SET status = 'held', held_by = $2, held_until = now() + interval '10 minutes'
WHERE id = $1
  AND (status = 'free' OR (status = 'held' AND held_until < now()))
RETURNING id;

-- 2. The click on "pay": from now on, the hold cannot run out any more
UPDATE seats SET status = 'paying', payment_id = $3, paying_since = now()
WHERE id = $1 AND status = 'held' AND held_by = $2 AND held_until > now()
RETURNING id;                       -- no row: do not start the payment

-- 3. The bank says yes. Can arrive twice: the second time changes nothing
UPDATE seats SET status = 'sold'
WHERE id = $1 AND status = 'paying' AND payment_id = $2
RETURNING id;

-- Job: payments without an answer. Ask the bank first, then release
SELECT id, payment_id FROM seats
WHERE status = 'paying' AND paying_since < now() - interval '5 minutes';` },
    weak: '“I increase the hold to 20 minutes.” The gap stays the same, only at minute 20. And seats are blocked for longer.',
    strong: 'You give “payment running” **its own state**, handle the missing answer, and have a plan for the remaining case.',
    follow: [
      { q: 'Someone starts paying and closes the tab. Is the seat blocked for ever?', a: 'No, the job finds it after five minutes, asks the bank, cancels the open payment and releases the seat. Important: cancel first, then release. Otherwise the customer confirms in their banking app after all, and we are back at the start.' },
      { q: 'Bots hold all the seats for 10 minutes without buying. What do you do?', a: 'A limit per account and card, holds only after login, a waiting room at the start of sales, and shorter holds when demand is high. I also measure how many holds become purchases. A real fan is far above a bot.' },
    ],
  },
  {
    id: 'delete-my-data', icon: '🧽', short: '“Delete all my data”, in 14 systems',
    q: 'A customer requests the deletion of all their personal data under the GDPR. Your company has 14 services, a data warehouse, logs, backups and a newsletter provider. How do you build this?',
    testing: 'Whether you see deletion as a **process with proof**, and know that not everything may be deleted.',
    say: "The hardest part is knowing where the data is. So I begin with a list: which service stores which personal data, and for how long. Then I build one central process. It checks the person’s identity, creates a deletion request, and tells all services with an event. Each one deletes and reports back. The process knows who has not answered, repeats it, and raises an alarm before the legal period of about a month ends. Some things have to stay: invoices, for example, for several years by tax law. They are locked and separated from the rest. I cannot remove single people from backups, so I keep a list of deleted IDs, which is applied after every restore. And I would discuss the details with our data protection officer, not decide them alone.",
    plain: 'You move out and want your name to disappear everywhere: letterbox, phone book, clubs, bank. Nobody has one big switch. You need a list, call everyone, tick them off, and call again if someone does not answer. And the tax office will still keep your file.',
    deep: [
      { t: 'The orchestrator', d: 'One row per request and service: open, done, failed. This is also your **proof** to the authority that you did it, without storing the deleted data itself.' },
      { t: 'Delete or make anonymous', d: 'Statistics may often stay if nobody can be recognised any more. But replacing the name with a number is not enough: if there is still a table that resolves the number, it is still personal data.' },
      { t: 'Backups', d: 'The usual way: backups expire after a fixed time, for example 35 days, and after a restore, the deletion list runs before the system goes online.' },
      { t: 'Destroying the key', d: 'If each customer’s data is encrypted with its own key, you only need to destroy the key. It is then unreadable everywhere, including in backups and event logs. It has to be planned in from the start.' },
      { t: 'The best data is none', d: 'Logs without email addresses, short storage times, copying nothing “just in case”. This saves more work than any deletion system.' },
    ],
    flow: ['Check identity', 'Create request', 'Event to all services', 'Each reports back', 'Chase the missing ones', 'Confirm to the customer'],
    table: { head: ['Place', 'What to do'], rows: [
      ['14 services', 'Delete, report back, safe to repeat'],
      ['Invoices', 'Keep as long as the law requires, access locked'],
      ['Data warehouse', 'Delete or make truly anonymous'],
      ['Logs', 'No personal data in them, short lifetime'],
      ['Backups', 'Let them expire, apply the deletion list after a restore'],
      ['External providers', 'Delete through their API, keep the confirmation'],
    ] },
    weak: '“DELETE FROM users WHERE id = 42.” That leaves 13 services, the warehouse, the logs and the newsletter. And perhaps you have deleted invoices that you must keep.',
    strong: 'A list of the places, **a process that chases and proves**, and you know the exceptions and your own limits.',
    follow: [
      { q: 'One service has been down for two days. What happens to the request?', a: 'It stays open. The event waits in the queue, and the orchestrator repeats it daily. After a week, a person is informed. For the customer it is finished only when *all* of them have reported back.' },
      { q: 'How do you check that nothing was forgotten?', a: 'With a test customer who uses every function, is deleted, and whose email address I then search for in all systems. This runs regularly, because every new service can add a new place. And a new service may only go live once it is on the list.' },
    ],
  },
  {
    id: 'dashboard-on-production-db', icon: '📊', short: 'The dashboard slows down the shop',
    q: 'The management dashboard calculates revenue live from the orders table. With 300 million rows it takes 90 seconds, and the shop gets slower during that time. What do you suggest?',
    testing: 'Whether you know that **many small accesses and a few huge ones** need different systems, and suggest the cheapest sufficient step.',
    say: "Two kinds of work are fighting here. The shop reads and writes single orders, very often and very fast. The dashboard reads millions of rows for one number. One database is rarely good at both at once. First aid: move the dashboard to a read replica. The shop is then protected, but the dashboard is still slow. Next I ask how fresh the numbers have to be. If “ten minutes old” is enough, and it nearly always is, I calculate daily totals in advance in a small table. The dashboard then reads 365 rows instead of 300 million. Only when many different questions come up, from many departments, do I bring in a column database such as ClickHouse, BigQuery or Redshift, and copy the data over.",
    plain: 'In a supermarket, someone wants to know how much was sold this year, and for that goes through every single receipt, standing at the till. Better: every evening the cashier writes the daily total in a book. For the year, you add up 365 numbers, in the back office.',
    deep: [
      { t: 'Row or column', d: 'PostgreSQL stores an order together: ideal for “show order 42”. A column database stores all amounts together: ideal for “sum of all amounts”, often 100 times faster and much smaller.' },
      { t: 'Totals in advance', d: 'A table with date, country and revenue. It is updated for the last few days only, because old days hardly change. But returns do change them, so do not leave the past completely untouched.' },
      { t: 'The replica has its own trap', d: 'A query of 90 seconds can hold up replication, or be cancelled with “conflict with recovery”. Use a separate replica for reports, not the one that takes over in a failure.' },
      { t: 'Agree on the numbers', d: 'Revenue with or without tax, by order date or payment date, in which time zone? Write it down in one place. Otherwise two dashboards show two truths, and trust is gone.' },
    ],
    table: { head: ['Step', 'Effort', 'Good for'], rows: [
      ['Read replica', 'Hours', 'Protecting the shop immediately'],
      ['Table with daily totals', 'Days', 'Known questions, a few minutes old'],
      ['Column database', 'Weeks, permanent operation', 'Many new questions, huge data'],
    ] },
    code: { title: 'Daily totals, recalculated for the last days', lang: 'sql', src: `CREATE TABLE daily_revenue (
  day      date    NOT NULL,
  country  text    NOT NULL,
  orders   integer NOT NULL,
  cents    bigint  NOT NULL,
  PRIMARY KEY (day, country)
);

-- Every 10 minutes: the last 3 days again, so late payments are included.
-- Safe to repeat, because it replaces instead of adding.
INSERT INTO daily_revenue (day, country, orders, cents)
SELECT (paid_at AT TIME ZONE 'Asia/Kolkata')::date, country, count(*), sum(amount_cents)
FROM orders
-- ::timestamp matters: a plain date would start the window at the wrong hour,
-- and a part of a day would overwrite the full total
WHERE paid_at >= ((now() AT TIME ZONE 'Asia/Kolkata')::date - 3)::timestamp AT TIME ZONE 'Asia/Kolkata'
GROUP BY 1, 2
ON CONFLICT (day, country) DO UPDATE
SET orders = EXCLUDED.orders, cents = EXCLUDED.cents;

-- The dashboard now reads a few hundred rows
SELECT day, sum(cents) / 100.0 AS revenue
FROM daily_revenue WHERE day >= current_date - 365 GROUP BY day ORDER BY day;` },
    weak: '“We cache the dashboard for an hour.” It is then slow only once an hour, but the shop still stutters exactly then.',
    strong: 'You separate **the two kinds of work**, ask how fresh the numbers must be, and grow step by step.',
    follow: [
      { q: 'A refund arrives for an order from last month. Is your table right?', a: 'Not if it only recalculates three days. I note the affected days in a small list when something changes, and recalculate exactly those. Or I book refunds on the day they happen, as accounting usually does. This has to be agreed.' },
      { q: 'Management now wants “live to the second”. What do you say?', a: 'I ask which decision depends on it. Mostly there is none, and one minute is enough. If there really is one, for example during a sale, I count this one number separately as a stream of events and leave the rest as it is.' },
    ],
  },
];
