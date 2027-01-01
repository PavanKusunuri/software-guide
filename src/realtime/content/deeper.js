/* The second layer of the system design, production and database questions: what an interviewer
   asks after the first answers went well. Keyed by question id, appended in content/index.js */

export const MORE_DEEP = {
  'cricbuzz-live-score': [
    { t: 'Data model and URLs', d: 'Two tables are enough to start: `balls` (match, over, ball, runs, event), which is only added to, and `matches` with the current state. The public URLs are `/live/{match}.json`, `/scorecard/{match}.json` and `/commentary/{match}/{page}.json`. All are read-only and the same for every user.' },
    { t: 'Corrections and order', d: 'Scorers make mistakes and umpires review decisions. So every snapshot carries a version number that only grows. With many CDN servers, a phone can receive an older copy after a newer one, and it ignores any version lower than the one it already shows.' },
  ],
  'large-file-upload': [
    { t: 'The API in three calls', d: '`POST /uploads` (name, size, type) returns an upload ID. `POST /uploads/{id}/parts` returns signed URLs for a few parts at a time, so they can be short-lived. `POST /uploads/{id}/complete` sends each part number with its `ETag`. The bucket’s CORS rule must expose the `ETag` header, or the browser cannot read it.' },
    { t: 'The row that tracks it', d: 'One row per upload: user, storage key, size and state (`uploading`, `scanning`, `processing`, `ready`, `rejected`). Only `ready` videos are visible. A job removes rows that have been `uploading` for days.' },
  ],
  'when-to-shard': [
    { t: 'How a request finds its shard', d: 'A small routing table: customer → logical shard → server. Every service reads it through one library and caches it. It is tiny but critical, so it needs a replica, backups and a version number, so that everyone sees when a customer has moved.' },
    { t: 'What you give up', d: 'Across shards there are no joins, no foreign keys and no simple transaction. A value that must be unique everywhere, such as a login email, needs its own lookup table. A schema change runs on every shard, and the code must work while only some of them have it.' },
  ],
  'kafka-consumer-lag': [
    { t: 'Offsets and repeats', d: 'The consumer saves how far it has got. Commit **after** the work: a crash then repeats some messages but loses none. So processing must be safe to repeat, for example with a unique event ID saved in the same transaction as the change.' },
    { t: 'Lag against retention', d: 'Kafka deletes messages after a set time or size, whether you have read them or not. Two hours of lag with seven days of retention is unpleasant. A lag close to the retention means data loss is near, so alert long before that.' },
  ],
  'ten-times-traffic': [
    { t: 'Count the connections', d: 'More application instances also mean more database connections. 50 instances with a pool of 20 want 1,000, and PostgreSQL allows 100 by default. Size the pools from what the database can take, and put a pooler such as PgBouncer in between.' },
    { t: 'Thresholds with owners', d: 'Agree beforehand on a few numbers: error rate and slowest 5% at checkout, database CPU and connections, queue length, payment errors. Each one has a limit, an action and a person, so nobody invents a plan while the programme is on air.' },
  ],
  'trip-booking-saga': [
    { t: 'Do not lose the next step', d: 'Saving the state and sending the next command are two writes. Put the command into an **outbox** table in the same transaction as the state, and let a worker send it. A crash can then send it twice, which the idempotency key handles, but it is never forgotten.' },
    { t: 'Others see the half-done trip', d: 'A saga has no isolation. Another process can see a reserved flight that will be cancelled a moment later. Mark such records as `pending`, so that emails, reports and the user’s trip list do not treat them as final.' },
  ],
  'notify-million-users': [
    { t: 'What you store', d: '`campaigns` (text, audience, status) and `deliveries` (campaign, user, status), with a unique key on campaign and user. That is 5 million rows per campaign, so partition the table by time and drop old partitions.' },
    { t: 'One shared speed limit', d: 'All workers take from the same rate limiter, for example a token bucket in Redis. With a limit per worker, doubling the workers doubles the send rate, and the push service starts refusing you.' },
  ],
  'celebrity-post-fanout': [
    { t: 'What a feed stores', d: 'Only IDs and times, and the newest few hundred per user. The post itself is stored once and cached. 10 million active users × 500 entries × 16 bytes is about 80 GB, before the overhead of the store.' },
    { t: 'Cut the fan-out into jobs', d: 'One post becomes many jobs of a few thousand followers each. Progress is saved, a retry repeats only one block, and posts from small accounts can run between the blocks instead of waiting behind them.' },
  ],
  'hot-like-counter': [
    { t: 'Can the truth table take it?', d: '50,000 new rows per second is also a real load. They do not wait for one lock, but one database may still not keep up. Then likes go into a queue and are inserted in batches, or the table is split over several databases by video.' },
    { t: 'What the user sees', d: 'Show their own like at once, before the server has answered. Their heart must be right, and the total may be a few seconds behind. If the request fails, undo it on the screen.' },
  ],
  'noisy-neighbour': [
    { t: 'Limits at the API', d: 'A token bucket per customer in a shared store allows a short burst and then a steady rate, and answers `429` with `Retry-After`. Limit by cost and not only by count, because one export can cost as much as a thousand normal requests.' },
    { t: 'Their own connections', d: 'Give imports a small connection pool of their own. However badly an import behaves, it can only use those, and a click from another customer still finds a free connection.' },
  ],
  'search-index-out-of-sync': [
    { t: 'Watching the worker', d: 'The worker marks each outbox row as done only after indexing it. If it dies, it repeats some rows, which is harmless here. The age of the oldest unfinished row shows how far the search is behind, so alert on that.' },
    { t: 'More than one table', d: 'A search document often holds the brand and category names too. A change in one of those tables must create work for every product that uses it, or the search never hears about it.' },
  ],
  'region-goes-down': [
    { t: 'What must already exist there', d: 'The second region is built from the same infrastructure code as the first, and has copies of container images, secrets and certificates, and enough quota for your size. A region set up by hand a year ago will not match any more.' },
    { t: 'Data outside the database', d: 'Files, queues, caches, search indexes and scheduled jobs. For each one, decide: copy it, rebuild it, or accept the loss. A billing job that runs in both regions at once can charge every customer twice.' },
  ],
  'paid-after-hold-expired': [
    { t: 'One clock', d: 'Compare times with the database’s `now()`, never with the clock of an application server or a phone. Two servers that differ by a few seconds would give two different answers about the same hold.' },
    { t: 'Three messengers, one update', d: 'The bank’s answer can arrive by redirect, by webhook and through your own status check, in any order and more than once. All three run the same conditional update, so only the first has an effect.' },
  ],
  'delete-my-data': [
    { t: 'Queues, logs and caches', d: 'Personal data also sits in queues, event logs, caches and search indexes. Short lifetimes solve most of it. A log that keeps events for ever is the hard case: put only IDs into events, and keep the personal details in a store you can delete from.' },
    { t: 'Check who is asking', d: 'Confirm that the person is who they say, or the deletion button becomes a way to destroy somebody else’s account. Before the step that cannot be undone, confirm once more, and write to them when it is done.' },
  ],
  'dashboard-on-production-db': [
    { t: 'Getting the data out', d: 'To fill a separate store, either copy changed rows every few minutes using an `updated_at` column, or read the database log (change data capture). The first is simple but never sees deleted rows. The second sees everything, and is one more system to run.' },
    { t: 'Prove the numbers', d: 'For the first days, compare the summary table with the orders table every night, and keep a smaller check running after that. A wrong number that raises no error is worse than a slow one.' },
  ],

  /* ---------- Second batch ---------- */
  'events-out-of-order': [
    { t: 'Duplicates come with it', d: 'The queue can also deliver the same event twice. The version check covers the state: the second copy is not newer, so nothing changes. Every side effect needs its own guard, as `shipped_at` is for the parcel.' },
    { t: 'Watch what you throw away', d: 'Count the events that are too old, and the gaps. A sudden rise often means a change in the number of partitions, a retry queue being replayed or a new consumer that does not keep the order.' },
  ],
  'one-page-twelve-services': [
    { t: 'Retries make it worse', d: 'Twelve calls with three attempts each can turn one slow moment into a flood. Retry at one level only, inside the same time budget, and not at all for the optional parts.' },
    { t: 'Set the goal for the page first', d: 'Start from what the customer needs, for example 99.9% of pages with name and price. From that follows how good the few required services must be, and that the others need no such promise.' },
  ],
  'lock-expired-two-workers': [
    { t: 'The number must never go back', d: 'A counter kept only in Redis can lose its latest value in a failover, and then an old number is handed out again. Keep the counter next to the data it protects, in the same database.' },
    { t: 'Leftover files', d: 'The worker that loses leaves its file behind. Delete files with a lower number than the published one a day later, so that nothing is removed while it is still being written.' },
  ],
  'data-must-stay-in-eu': [
    { t: 'Who owns the provider', d: 'Some customers also worry that a US company can be ordered to hand over data, wherever it is stored. That is a legal question and not a technical one. Raise it early with legal advice.' },
    { t: 'Two systems to run', d: 'Every release, database change, alert and on-call duty now exists twice. Create the second region from code, and count the running cost before sales agrees a price.' },
  ],
  'offline-edits-conflict': [
    { t: 'Photos travel separately', d: 'Upload large files on their own, in parts that can be resumed, each with an ID made on the tablet. The order only refers to the ID, so a broken upload does not hold back the hours and notes.' },
    { t: 'Show what is not yet safe', d: 'The technician should see “3 changes not yet sent”. Never remove the local copy before the server has confirmed, and warn before logging out or reinstalling.' },
  ],
  'how-many-servers': [
    { t: 'Bytes coming in', d: 'A terabyte of photos a day is about 12 MB per second on average, and several times that at the peak. Let the app upload straight to object storage, so that those bytes never pass through your servers.' },
    { t: 'Give a range', d: 'Show a low, an expected and a high case, with the assumption that changes between them. The management then sees that the bill depends far more on photo size than on the number of servers.' },
  ],
  'webhooks-to-customers': [
    { t: 'The arithmetic of one slow customer', d: 'With 100 workers and 30 seconds per call, about three events per second for that customer are enough to keep every worker busy. With a limit of five calls at a time, that customer can never hold more than five.' },
    { t: 'Tell receivers to answer first', d: 'They should store the message and return 2xx at once, and do the work afterwards. A receiver that creates invoices before answering will run into your time limit and get the same message again.' },
  ],
  'ai-feature-slow-expensive': [
    { t: 'Do not pay for unread words', d: 'When the user closes the page, cancel the call to the provider. Set a maximum length for the answer too: it limits both the waiting and the bill.' },
    { t: 'Keep the model replaceable', d: 'One small interface in your code: question and passages in, answer out. Then another provider or a newer model is a setting, and your 100 questions tell you whether it is good enough.' },
  ],
};

export const MORE_FOLLOW = {
  /* ---------- System design ---------- */
  'cricbuzz-live-score': [
    { q: 'A fan sees 142, then 141, then 142 again. Why, and how do you stop it?', a: 'Two CDN servers hold copies of a different age, and the phone reached one and then the other. I put a version number in the file, and the app ignores any answer with a lower number than it already has. A real correction by the scorer gets a **higher** version, so it still arrives.' },
    { q: 'The CDN provider itself has a problem in the middle of the match. What then?', a: 'I must not fail over to my own servers: millions of requests per second would hit an origin built for a few hundred. I keep a second CDN ready and switch to it through DNS or the app’s configuration. The app also waits longer, with a random delay, when it sees errors.' },
    { q: 'The scorer’s console loses its network for a minute. How do you make sure no ball is counted twice?', a: 'The console saves each ball with its own ID and sends them in order when the network is back. The server has a unique key on that ID, so sending one again changes nothing. Meanwhile fans see the last score with the time it was updated.' },
  ],
  'large-file-upload': [
    { q: 'The phone is on a very slow connection. Are 10 MB parts still right?', a: 'Maybe not. At 1 Mbit per second, one part takes about 80 seconds, and a break near the end loses all of it. I can choose the part size per upload, but not below 5 MiB in S3, and send fewer parts at once. If that is still too large, I need a protocol that can resume inside a part, such as tus.' },
    { q: 'The “upload finished” event arrives twice, or never. What happens to processing?', a: 'Storage events can be repeated or late, so the worker changes the state from `uploading` to `scanning` with a condition, and only the one that changed the row continues. For a lost event, a job looks for finished objects whose row has not moved.' },
    { q: 'Somebody uploads 5 GB again and again to raise your bill. How do you stop it?', a: 'Uploads need a login and a quota per user: open uploads and total bytes. I count the announced size when I sign, and correct it when the upload completes. A lifecycle rule removes unfinished parts, and I alert on storage growth per user.' },
  ],
  'when-to-shard': [
    { q: 'A user belongs to two workspaces on different shards. Where does the user live?', a: 'A user is not owned by one customer, so users stay in a small shared database with login and billing. The shards hold only the membership and the user ID. A page that needs names loads them by ID from the shared store and caches them. That is a price of this shard key.' },
    { q: 'You move one customer to another shard while they are working. How do you avoid losing a write?', a: 'I copy their rows while they keep working, and then keep sending the new changes across. When the copy is almost level, I stop writes for this one customer for a few seconds, wait for the last change, switch the routing table and allow writes again. The old shard must refuse that customer afterwards, in case somebody still has the old route cached.' },
    { q: 'How would you know that your shard key was a bad choice?', a: 'One shard is much busier than the others, many queries have to ask every shard, or transactions keep crossing shards. I watch load and size per shard. Changing the key later means moving all the data again, so before choosing I test it against the real query log.' },
  ],
  'kafka-consumer-lag': [
    { q: 'You increase from 6 to 24 partitions. What happens to the messages already waiting?', a: 'They do not move. The 6 old partitions still hold the whole backlog, so at most 6 consumers work on it. A key can now go to a new partition, so a new “shipped” may be handled before an old “paid” that is still waiting. If order matters, I clear the backlog first, or switch to a new topic.' },
    { q: 'The “paid” event of an order goes to the dead-letter topic, and “shipped” arrives next. Is that all right?', a: 'Not if order matters. I remember that this order is blocked and send its later events to the dead-letter topic as well, while other orders continue. After the fix, I replay them in their original order.' },
    { q: 'Can you promise that every order is processed exactly once?', a: 'Kafka transactions give that from one Kafka topic to another. They do not cover my database or an email provider. So I aim for at least once plus safe repetition: the event ID has a unique constraint in the same database transaction as the change. For emails and payments, I send an idempotency key if the provider accepts one.' },
  ],
  'ten-times-traffic': [
    { q: 'The load test shows the database is the limit, and you cannot make it bigger in time. What can you do?', a: 'Send it less work. Cache product reads, move reads that may be a second old to a replica, and delay every write that is not the order itself, such as tracking. If orders alone are still too many, a waiting room lets in only as many buyers per minute as the test showed we can serve.' },
    { q: 'How does your waiting room decide who gets in, and what stops people skipping it?', a: 'Each visitor gets a signed token with a place in the line, and a fixed number are let in per minute. Checkout accepts only requests with a valid, short-lived admission token, so calling the API directly does not help. Several CDNs sell this ready-made, and I would not build it in a week.' },
    { q: 'There are 500 items in stock and 5,000 people press “buy” in one minute. How do you not oversell?', a: 'The database decides in one step: `UPDATE products SET stock = stock - 1 WHERE id = $1 AND stock > 0`. If no row changes, it is sold out. Cached pages may still say “available” as long as this last check is strict. All buyers hit one row, so I keep the transaction very short, with no payment call inside it.' },
  ],
  'trip-booking-saga': [
    { q: 'The card authorisation expires before the hotel confirms. What then?', a: 'An authorisation only lasts for a limited time, so the saga has its own deadline that is much shorter. If a step does not answer in time, I check its status, then either finish or undo. If collecting the money fails at the end, that is a failed step too: I undo the rest, or give the customer a short time to pay another way.' },
    { q: 'Two workers pick up the same unfinished trip. How do you stop them?', a: 'The state row has a version. A worker claims the trip with `UPDATE … WHERE id = $1 AND version = $2`, and only the winner continues. The claim expires, so a dead worker does not block the trip for ever. A slow worker may still be alive, so every outside call keeps the same idempotency key.' },
    { q: 'The airline’s API has no idempotency key. Can you still retry safely?', a: 'Not blindly. If they store my own booking reference, I look it up before trying again. If they offer neither, software cannot settle a timeout: the trip goes to “unknown”, a person checks it, and I tell the business that this partner carries that risk.' },
  ],
  'notify-million-users': [
    { q: 'The push service refuses part of a block with “too many requests”. In your code, what happens to those users?', a: 'They are already claimed, so running the job again would skip them. That is a gap in the short version. I would keep a status per delivery, claimed, sent or failed, set it from the result, wait as long as the service asks, and send only the failed ones again.' },
    { q: 'You press stop after two minutes. How many people still get the message?', a: 'At about 4,200 per second, around 500,000 already have it, and that cannot be taken back. Blocks already being sent will also finish. So for a risky text I send to 1% first, wait a few minutes, and only then send to everyone.' },
    { q: 'A user is in three campaigns today. How do you stop them getting three messages?', a: 'A cap that is checked when the delivery is claimed, for example one advertising message per user per day, enforced with a unique key on user and day. Campaigns have a priority, so the most important one goes first. Messages such as login codes are not counted.' },
  ],
  'celebrity-post-fanout': [
    { q: 'The user scrolls to page 5. How does paging work when the feed has two sources?', a: 'With a cursor, not a page number: the time **and ID** of the last post shown. Each source returns items older than that, I merge them and cut to the page size. New posts at the top then do not shift the pages. The code above pages by time only, so two posts from the same moment could be skipped.' },
    { q: 'The star’s newest posts are read by millions at once. What is your new hot spot?', a: 'One cache key that every follower’s feed reads. I keep a copy in the memory of each application server for a second or two. Then the shared cache sees one read per server per second, however many followers there are.' },
    { q: 'Someone follows or unfollows an account. What changes in their feed?', a: 'For a large account it happens by itself, because posts are collected when reading. For a normal one, a background job adds their recent posts. After unfollowing, I filter against the current follow list when reading, and clean the stored feed later. The same filter handles blocking, where a delay is not acceptable.' },
  ],
  'hot-like-counter': [
    { q: 'A user likes and unlikes ten times in a second. Is your count still right?', a: 'Yes, if the counter only moves when a row really changed: plus one only if the insert added a row, minus one only if the delete removed one. The plus and minus then add up correctly. I also limit how often one user can toggle.' },
    { q: 'Your nightly job counts rows to repair the number. Does that work with billions of likes?', a: 'Not by counting everything every night. I recount only videos that changed that day, on a replica. The repair must also take into account the likes still waiting in Redis, or they are counted twice.' },
    { q: 'One Redis key gets 50,000 writes per second. Why does Redis Cluster not help, and what do you do?', a: 'A cluster spreads **keys** over servers, and one key lives on one of them. One server can usually take this. If it cannot, I split the counter into ten keys, such as `likes:42:0` to `likes:42:9`, pick one at random for each like, and add them up when saving.' },
  ],
  'noisy-neighbour': [
    { q: 'The import runs as one transaction. What does that do to everyone else?', a: 'It holds its row locks until the end, stops vacuum from removing newer dead rows, and a failure at 99% throws everything away. So I import in blocks of a few thousand rows, each committed, with a saved position to continue from. If the customer needs all or nothing, I load into a staging table first and move it over in one quick step.' },
    { q: 'At three in the morning, how do you find out **which** customer is causing the load?', a: 'Only if I prepared for it: every request, job and query carries the customer ID, in logs, traces and as a comment in the SQL. Then one dashboard shows time per customer. Without that, I can only look at the running queries and read the IDs in them.' },
    { q: 'The limit is five workers per customer. At night only one customer has work and 45 workers are idle. Is that right?', a: 'It is safe but wasteful. I can let a customer borrow idle workers and fall back to five as soon as others have jobs waiting. That works with short jobs, because workers come free quickly. With hour-long jobs I keep the hard limit, or the next customer waits behind them.' },
  ],
  'search-index-out-of-sync': [
    { q: 'You rename a brand that appears on 10,000 products. With your version number, does the search update?', a: 'Not if only the brand row changes. The product version stays the same, Elasticsearch answers `409`, and the code treats that as “already newer”. So I raise the version of every affected product and add outbox rows for them, in blocks. Otherwise the search keeps the old name.' },
    { q: 'You rebuild the index while the shop keeps changing. How do you not lose the changes?', a: 'The worker writes every change to both the old and the new index, while a job copies all products into the new one. The version stops an old copy from overwriting a newer change. Deletes need care, because Elasticsearch remembers a deleted version only for about a minute by default, so I keep blocks small and compare again before I switch the alias.' },
    { q: 'Can two outbox workers run at the same time?', a: 'Here, yes. Each claims rows with `FOR UPDATE SKIP LOCKED`, and if both handle the same product, the older version is rejected. That works because the worker reads the current row. If the events carried the changes themselves, I would have to keep their order per product.' },
  ],
  'region-goes-down': [
    { q: 'The database has failed over, but users still get errors 20 minutes later. Why?', a: 'Something still points to the old place: a cached DNS answer, a connection pool holding dead connections, or a service with the old address in its settings. I set short DNS lifetimes **before** any incident, use timeouts so that pools drop dead connections, and change the database address in one place only.' },
    { q: 'Replication was asynchronous, and customers paid in the last five seconds. What now?', a: 'Those rows may be missing although the money was taken. The payment provider still has the records, so a reconciliation job compares and recreates them. I keep the old database untouched until the difference is worked out. If losing a paid order is not acceptable, orders need synchronous copies, and each write pays for it in time.' },
    { q: 'The director asks: what does this cost per year, and is it worth it?', a: 'I put both sides in money. The cost is the second environment, data transfer and above all engineering time for drills and upkeep. The benefit is how often a region fails for hours, times what an hour costs us. If the cost is many times the expected loss, I say so, and propose backups in a second region with a tested restore.' },
  ],
  'paid-after-hold-expired': [
    { q: 'The bank says yes, but your “sold” update changes no row. What does your code do?', a: 'That must not pass silently. I read the seat. If it is already sold with this payment, it is a repeat and fine. If the seat is no longer ours, I release the authorisation or refund, record it and tell the customer. The code above stops at the update, so I would add that branch.' },
    { q: 'The bank confirms after six minutes, but your job runs at five. How do you not release a paid seat?', a: 'The job releases a seat only after the bank says the payment is cancelled or expired, never just because time has passed. If I can, I give the bank a shorter time limit than my own. If the bank cannot be reached, the seat stays in “paying” and a person is alerted. A seat held too long is cheaper than a seat sold twice.' },
    { q: 'A customer buys four seats together. How do you make sure they get all four or none?', a: 'All four change in one transaction. I lock them first with `SELECT … ORDER BY id FOR UPDATE`, so that two groups who share seats queue up instead of deadlocking. Then I update them, and if fewer than four rows change, I roll back.' },
  ],
  'delete-my-data': [
    { q: 'An old event still in a queue writes the customer’s data again after you deleted it. How do you stop that?', a: 'Each service keeps a list of deleted IDs and ignores or strips events for them. The ID must say nothing personal by itself. The list is kept at least as long as an old message can still be replayed.' },
    { q: 'The customer wrote reviews and forum posts. Do you delete them too?', a: 'That is a legal and product decision, not mine alone. Often the text stays and the name and link to the account are removed. But a post can contain personal data itself, such as a phone number, and then removing the name is not enough. I ask the data protection officer and make both possible.' },
    { q: 'How do you prove that the data is gone, without keeping the data?', a: 'The request record holds the internal ID, the date, and for each system the date it confirmed. No name and no email. Together with the list of systems and the regular test with a fake customer, it shows that the process works.' },
  ],
  'dashboard-on-production-db': [
    { q: 'Two runs of your ten-minute job overlap. Can the numbers go wrong?', a: 'Running it twice is harmless, because it replaces totals. But a slow older run can finish last and write older totals over newer ones. I let only one run at a time with `pg_try_advisory_lock`, and alert if the last successful run is older than half an hour.' },
    { q: 'Even this job becomes too heavy for the main database. Where does it go?', a: 'First I check it has an index on `paid_at`, so it reads only a few days. If it still hurts, it reads from the reporting replica. A replica is read-only, so the job writes the result to the primary, or better to a separate reporting database.' },
    { q: 'The dashboard must now filter by any mix of country, product and customer. Does your table still work?', a: 'Only for columns that are in it, and each new one multiplies the rows. Distinct customers are worse: you cannot add daily counts together, because the same person appears on many days. When the questions become free-form, it is time for a column database.' },
  ],

  /* ---------- Production situations ---------- */
  'production-breakdown': [
    { q: 'Two teams released something in the last hour. Which one do you roll back?', a: 'I compare when the errors began with the time of each change, and see in the traces which service fails first. If it is still unclear and the damage is serious, I roll back both, the safer one first. Rolling back a harmless change costs little.' },
    { q: 'You are the only one awake, and the problem is in a system you do not know. What do you do?', a: 'I page the owner early, because waking somebody costs less than an hour of outage. Until they arrive, I follow the runbook, use only steps that can be undone, such as a flag or a rollback, and write down everything with the time.' },
    { q: 'The error rate is back to normal. Is the incident over?', a: 'Not yet. I check what it left behind: half-finished orders, messages still in queues, jobs that did not run, customers charged without an order. It is over when that list is repaired or has an owner, and the people I informed have heard it.' },
  ],
  'api-suddenly-slow': [
    { q: 'The trace shows a four-second gap with nothing in it. What is hiding there?', a: 'Time that nothing measures: waiting for a connection from the pool, a blocked event loop, a garbage collection pause, or a queue before my code starts. I check event loop delay and pool waiting time, and compare the time at the load balancer with the time inside the service.' },
    { q: 'The median is fine and only 1% of requests take five seconds. Is that worth fixing?', a: 'It depends on who the 1% are. If it is the largest customers or the checkout, yes. And a page that makes 50 calls meets the slow 1% about 40% of the time. So I find what those requests share before deciding.' },
    { q: 'You add a one-second timeout to the slow partner. What new problems do you create?', a: 'Calls that would have succeeded now count as failed, and for a write the partner may still carry it out. So a timeout on a write means “unknown”, and I need an idempotency key or a status check. I set the value from their real response times and decide what the user sees.' },
  ],
  'memory-leak': [
    { q: 'The leak happens only in production. How do you get a heap snapshot safely?', a: 'I take one instance out of the load balancer and call `v8.writeHeapSnapshot()`. It blocks the process and can need about twice the heap in memory, so the instance needs room or it is killed while saving. The file contains user data, so I handle it like a database dump.' },
    { q: 'You give Node a bigger heap with `--max-old-space-size`. Does that solve it?', a: 'It only moves the crash later. It helps if the service really needs more memory and then levels off, or if I need a few more hours for the fix. The limit must stay well below the container’s limit, because Buffers and the stack live outside the heap.' },
    { q: 'The snapshot shows thousands of objects waiting on promises that never settle. How does that happen?', a: 'Something waits for an answer that never comes, such as a request without a timeout. While an open socket or a listener can still call the callback, everything that waiting code uses stays alive. I put a timeout on every outside call, for example `AbortSignal.timeout`.' },
  ],
  'charged-twice': [
    { q: 'The second request arrives while the first is still talking to the bank. What does it get?', a: 'It loses the insert and reads a row that is still `PENDING`. It must not charge, and must not report failure. It answers “pending”, and the page asks for the status until the first request or the webhook sets the result.' },
    { q: 'The same key arrives again, but for a different order. What do you return?', a: 'Not the old result. That is a bug in the client, or an attack. I compare the order ID saved with the key, and answer `422` if it differs. The code above does not check this yet.' },
    { q: 'The provider’s webhook says “paid”, but you have no such payment. How can that happen, and what do you do?', a: 'Perhaps the database was restored to an earlier point, or another environment or system uses the same provider account. Because I save before charging, it should not happen in normal work. So I keep the event, raise an alert and reconcile before I create an order or refund.' },
  ],
  'zero-downtime-migration': [
    { q: 'While the backfill runs, users keep changing data. Can the new column end up with an old value?', a: 'Not if every writer sets both columns, and that version is fully rolled out **before** the backfill starts. Each batch locks its rows and copies the value that is there at that moment. If a script or another service also writes, I add a trigger that copies the value until the move is finished.' },
    { q: 'The backfill has run for two days and the replicas are ten minutes behind. What do you change?', a: 'The script watches the lag and pauses above a limit, with smaller blocks and a short sleep between them. It saves its position, so I can stop it at any time. I also check that autovacuum keeps up, because every updated row leaves an old version.' },
    { q: 'Now you must change the primary key from integer to bigint. Is it the same method?', a: 'The same idea, with much more work, because every column that refers to it must change too. I add new columns, keep them filled with triggers, backfill, build the unique index concurrently, and swap the constraints and the sequence in one short transaction. I practise on a copy first, and start long before the numbers run out.' },
  ],
  'deleted-production-data': [
    { q: 'The delete happened at 10:00 and you notice at 16:00. What about the six hours of new data?', a: 'Rewinding the whole database would throw them away. So I restore a copy to 09:59, take only the deleted rows from it and insert them into the live database. Some may clash with what users created since, and I settle those with the business.' },
    { q: 'How long does your restore take, and how do you know?', a: 'I only know if I have done it. A large database can take hours to copy and replay, so a regular restore test measures it. If that is longer than the business accepts, I change the design: snapshots, more frequent base backups, or a replica that applies changes with a delay.' },
    { q: 'The delete cascaded to other tables. How do you know what else is gone?', a: 'I look for foreign keys with `ON DELETE CASCADE` and for delete triggers, then compare row counts per table between the restored copy and the live database. Effects outside it count too: removed files, sent emails and published events are not in the backup.' },
  ],
  'config-change-outage': [
    { q: 'The bad change passes every stage of the rollout, and then fails at two in the morning. How?', a: 'The checks saw only what happened in those few minutes. A change can depend on time or load: a scheduled job, a certificate date, the morning peak, or a limit that fills slowly. Important changes wait longer between stages, and every change is marked on the dashboards so it is found quickly.' },
    { q: 'The new config has a valid format, but sets the pool size to 1. What protects you?', a: 'Validation must check sensible ranges, not only the format: a minimum, a maximum and a warning for a large jump. What it misses, the staged rollout catches. One server with a pool of 1 shows errors within minutes, while the others keep working.' },
    { q: 'The config service itself goes down. What happens to your servers?', a: 'Running servers keep the last good copy in memory. The danger is a server that restarts or a new one from autoscaling. If it cannot start without the config service, I cannot replace anything. So each keeps a copy on disk or in the image and can start from it.' },
  ],
  'retry-storm': [
    { q: 'Somebody uses your `callWithRetry` for a POST that creates an order. Is that safe?', a: 'No. A timeout or a `502` does not mean the order was not created, so a retry can create two. A write is retried only if the server accepts an idempotency key and every attempt sends the same one. A comment in the code protects nobody, so I would make the function demand the key for POST.' },
    { q: 'The service is healthy again, with a queue of two-minute-old requests. Should it work through them?', a: 'Often not. Many of those users have given up, so the work is wasted while new users wait. I drop requests whose deadline has passed, and pass the remaining time along with each call. Work that must not be lost, such as orders, belongs in a durable queue.' },
    { q: 'How do you limit retries across 50 instances of a client?', a: 'Each instance keeps its own retry budget, as a share of its own requests. The total then stays at about that share without any coordination. Only a strict quota from a partner needs a shared limiter.' },
  ],
  'cache-stampede': [
    { q: 'The cache is completely empty and the query takes half a second. What does your code do at 2,000 requests per second?', a: 'One gets the lock. The others wait 100 to 200 ms, find nothing and load it themselves, so most of the stampede still happens. The code protects an expiring value well, but not an empty cache. For that, they wait in a loop with a time limit, each server merges identical requests, or I fill hot keys before traffic arrives.' },
    { q: 'The lock lives five seconds and the rebuild takes eight. What goes wrong?', a: 'A second request gets the lock while the first is still working, so two rebuild at once. For a read that is wasteful but not wrong. I set the lock longer than the slowest rebuild I have measured. Where two at once would do harm, a lock with an expiry is not enough.' },
    { q: 'When the data changes you delete the key. Does serving stale values still protect the database then?', a: 'No, deleting removes the old value too, so a very hot key can stampede at that moment. For those keys I do not delete. I mark the value as no longer fresh, or one job rebuilds it and overwrites it.' },
  ],
  'works-in-staging': [
    { q: 'It fails for one request in twenty, and all instances have the same version and config. Where next?', a: 'I look for what the failing requests share: a user type, an instance, a database replica, a network zone or a size of data. I group the errors by every field I log until one stands out. If none does, I log the missing field and wait for the next failure.' },
    { q: 'A partner says your request never arrived. How do you find out who is right?', a: 'I log time, request ID, destination address and result for the exact failing call, and follow it: my service, the proxy, the NAT gateway and its flow logs. A common cause is that production leaves from an IP address the partner has not allowed.' },
    { q: 'What do you change so that this kind of bug cannot reach users again?', a: 'It depends on what differed. A missing setting: check all required settings at start-up. Different permissions: create them from the same code everywhere. Different data: test with generated or masked data of realistic size. And a smoke test in production before all traffic arrives.' },
  ],

  /* ---------- Databases and caching ---------- */
  'db-cpu-100': [
    { q: 'You run `pg_cancel_backend` and nothing seems to change. Why?', a: 'My user may not have the right to signal that process. The query may be in a step that cannot stop at once. Or the application starts the same query again immediately, which the new `pid` and start time show. The next step is `pg_terminate_backend`, or stopping the source.' },
    { q: 'You cannot even connect to the database to look. What now?', a: 'All connections may be in use. PostgreSQL keeps a few reserved for superusers, so I connect with such an account. To stop the flood I act one level up: switch off the feature, scale down the application, or pause the pooler. Afterwards I limit the pools so the application can never take every connection.' },
    { q: 'Nothing was deployed, and the plan was fine yesterday. What do you check?', a: 'Data changes even when code does not: stale statistics after a large import, a table that grew past the point where another plan is chosen, many dead rows, or a long open transaction that blocks vacuum. I compare estimated and real rows in `EXPLAIN ANALYZE`, and check `last_autoanalyze` in `pg_stat_user_tables`.' },
  ],
  'index-not-used': [
    { q: 'The plan now says Index Only Scan, but `Heap Fetches: 900000`. What does that tell you?', a: 'It still visits the table for most rows, because the visibility map is not up to date. Vacuum maintains that map, so I check when the table was last vacuumed and what is holding vacuum back. After a vacuum the same plan can be much faster.' },
    { q: "You have a partial index `WHERE status = 'open'`, and the query says `status = $1`. Is it used?", a: "Not reliably. In a general plan PostgreSQL does not know that the value will be `'open'`, so it cannot use the partial index. With a plan made for that value it can. For this case I write the constant into the query." },
    { q: 'An index makes this read fast. When would you still not add it?', a: 'When the table is written far more often than this query runs, when an existing index already does nearly the job, or when it is a rare report that can run on a replica. Every index slows writes and uses memory. On a column that changes often, it also prevents the cheap in-page updates called HOT.' },
  ],
  'db-deadlock': [
    { q: 'You lock accounts in ID order and still get deadlocks. Where can they come from?', a: 'Another code path takes the same rows in a different order, such as a batch job or an admin script. Or foreign keys, where inserting a child row locks the parent. Or two statements that each update many rows. The server log names both statements, so I start there.' },
    { q: 'You repeat a failed transfer. Can the money move twice?', a: 'Not after a deadlock, because the database rolled everything back. It can if the connection breaks during `COMMIT`: then I do not know whether it happened. So each transfer has its own ID with a unique constraint, written in the same transaction, and a repeat fails on the duplicate.' },
    { q: 'One account, the company’s own, receives every payment. What happens at 500 transfers per second?', a: 'They all queue for that one row, because its lock is held until commit. A fixed order prevents deadlocks, not waiting. For that account I add a ledger row per payment and calculate the balance in the background, or split it into several sub-accounts.' },
  ],
  'read-replica-stale': [
    { q: 'The user saves on the laptop and looks on the phone. Does your cookie help?', a: 'No, the phone does not have it. I would store the time of the last write per user in a shared place, such as Redis with a short expiry, and route by that.' },
    { q: 'The lag grows to 30 seconds and your window is five. What happens?', a: 'Users see old data again. So I do not trust a fixed number: I measure the lag, and a replica above the limit gets no reads. If all are behind, reads go to the primary, which must have room for that, or it is the next outage.' },
    { q: 'How would you wait until a replica has caught up with one particular write?', a: 'After the commit I read the primary’s position with `pg_current_wal_lsn()` and keep it with the session. Before reading, I compare it with `pg_last_wal_replay_lsn()` on the replica, and use the primary if the replica is behind. It is exact but costs a query, so I do it only where it matters.' },
  ],
  'n-plus-one': [
    { q: 'You replaced it with one big join, and the page became slower. How?', a: 'Joining two one-to-many tables multiplies the rows: 100 orders with 20 lines and 3 payments each is 6,000 rows, mostly repeated data. So I load each one-to-many relation with its own `IN` query, and join only the one-to-one ones.' },
    { q: 'You use DataLoader. Why must it be created per request?', a: 'It also remembers what it loaded. A shared one could give one user’s data to another without a permission check, keep old values and grow without end. Created per request, it collects the IDs of that request and is then thrown away.' },
    { q: 'How would you catch this in a test without guessing a maximum number of queries?', a: 'I call the endpoint once with 3 records and once with 30, and expect the same number of queries. That fails exactly when a query sits inside a loop. In production, a trace with many identical short spans shows the same thing.' },
  ],
  'stale-cache-price': [
    { q: 'The price changes between the order and the payment. Which price is charged?', a: 'The one stored on the order. I write the price into the order when I check it, and the payment uses that amount. A later change does not touch existing orders. If the business wants such a quote to expire, the order gets a time limit.' },
    { q: 'Redis is down when the price changes, so the delete fails. What happens?', a: 'The database has the new price, and the cache may keep the old one until its lifetime ends. Checkout is safe because it reads the database. If even that is too long for display, I write an outbox row with the change, and a worker deletes the key until it succeeds.' },
    { q: 'In your `placeOrder`, can the price change between the SELECT and the INSERT?', a: 'Yes, another transaction can commit a new price in that moment. The order still records the price that was read and that the customer saw. If the rule is that it must be current at commit, I read with `FOR SHARE`, which makes a price change wait until the order is done.' },
  ],
  'table-bloat-vacuum': [
    { q: 'You start `pg_repack` on this table at noon. What can go wrong?', a: 'It builds a second copy of the table and indexes, so it needs free disk for the live data, and adds write load and replica lag. It takes a strong lock briefly at the start and end, and waiting for that behind a long query can block everyone. It also needs a primary key or a suitable unique index.' },
    { q: 'Autovacuum runs all the time on this table and never finishes. Why?', a: 'It is slowed down on purpose to protect the disk, so I can raise `autovacuum_vacuum_cost_limit` for this table and give autovacuum more memory. It is also cancelled when a command such as `ALTER TABLE` needs a strong lock, so frequent schema changes can keep restarting it.' },
    { q: 'You delete 90% of the rows. Is the table 90% smaller afterwards?', a: 'No. A normal vacuum marks the space as reusable, and returns it to the disk only for empty pages at the very end of the file. The indexes stay large too. To shrink it I rewrite the table, or, if data expires regularly, partition it and drop old partitions.' },
  ],
  'write-skew-last-admin': [
    { q: 'Your UPDATE already has the count inside it. Why do you still need the lock?', a: 'Because two such statements can run at the same moment. Each counts two admins, and they update different rows, so neither waits. A condition inside one statement protects you when both change the **same** row. The lock on the company row is what puts these two in a line.' },
    { q: 'Would your lock also work under Repeatable Read?', a: 'No. In Read Committed, the statement after the lock takes a fresh view and counts one admin. In Repeatable Read, the view is fixed when the first statement starts, before the waiting. The company row was only locked, not changed, so there is no error, and both removals succeed.' },
    { q: 'Somebody adds a second way to lose an admin: deleting the user account. Is the rule still safe?', a: 'Only if that path takes the same lock. A rule in application code is as strong as the path that forgets it. So every path goes through one function, or the database enforces it with a trigger that locks the company row before counting.' },
  ],
  'uuid-slow-inserts': [
    { q: 'Where in the index do the new v7 keys go, next to 800 million random ones?', a: 'Not to the end. A v7 value starts with the time, which at present begins with `01`, so they all go into one narrow place near the start of the index. That is still good: the pages around that place stay in memory, which is what matters.' },
    { q: 'Several servers create v7 IDs. Are they strictly in order?', a: 'No. They follow each machine’s clock, to the millisecond, and clocks differ a little. Within one millisecond, the order depends on the library. That is fine for the index. It is not proof of which event came first, and for that I use a value from the database.' },
    { q: 'Why not simply buy more memory so that the whole index fits?', a: 'It can be the right first step, and it is quick. But with 800 million rows the primary key index alone is tens of gigabytes, every foreign key index adds more, and it keeps growing. So I would buy time that way and still change the key for new rows.' },
  ],
  'slow-for-one-customer': [
    { q: '`ANALYZE` fixes it today, and next week it is slow again. What do you do?', a: 'The sample is too small or the data is uneven, so the estimate flips. I can raise the statistics target for that column, let autoanalyze run more often, or create extended statistics for columns that depend on each other. An index that fits the query is more stable, because there is less to guess.' },
    { q: 'The new index fixed this customer, but another query became slower. How?', a: 'The planner has a new choice and may take it where it is worse, and writes cost a little more. So I compare the top queries in `pg_stat_statements` before and after, not only the one I fixed. I add one index at a time, so that I know which to remove.' },
    { q: 'One customer has 40% of all rows. No single plan suits everybody. What then?', a: 'I stop expecting one query to serve both. Their pages can use a summary table or a shorter time range, or their data gets its own partition. With prepared statements, I make sure the plan is made for the value. If they keep growing, their own database is a business conversation.' },
  ],
  'delete-500-million-rows': [
    { q: 'Your batch delete gets slower with every block. Why?', a: 'Each block searches from the oldest date again, and first has to step over entries of rows that are deleted but not yet vacuumed. I remember the last date and ID and continue from there, and make sure vacuum keeps up.' },
    { q: 'You detach an old partition in production, and the whole site hangs. Why?', a: 'A plain `DETACH PARTITION` needs an exclusive lock on the parent table. A long query holds it up, and everything that comes after my command queues behind it. I use `DETACH PARTITION … CONCURRENTLY` (PostgreSQL 14 and later, outside a transaction, and with no default partition), or set a `lock_timeout` and try again.' },
    { q: 'A row arrives for a month that has no partition yet. What happens?', a: 'The insert fails, and the event is lost unless the caller tries again. So a job creates partitions months ahead, and I alert if the newest one is too close. A default partition would catch strays, but then adding partitions has to check it, and concurrent detach is no longer possible.' },
  ],
  'redis-memory-full': [
    { q: 'After splitting, the session Redis fails over to its replica. Are all sessions still there?', a: 'Not necessarily. Redis replication is asynchronous, so the last writes before the failure can be lost, and some users log in again. For sessions that is usually acceptable. For jobs it is not, which is one more reason to keep important jobs in a database or a real queue.' },
    { q: 'How do you move the important jobs out of Redis without losing those in flight?', a: 'New jobs go to the new queue, while the old workers drain the old one, including delayed and retrying jobs. I remove the old code only when it is empty. Jobs must be safe to repeat, because during the move one may run twice.' },
    { q: 'Memory is at 95% right now and you cannot add more. What do you do safely?', a: 'I find what is large with `--bigkeys` and `MEMORY USAGE`, never with `KEYS`. I delete only what can be rebuilt, such as page cache, with `SCAN` and `UNLINK`, which frees memory in the background. I stop whatever writes so much, and do not switch to a policy that could throw out sessions.' },
  ],
  'revenue-times-three': [
    { q: 'Product prices change over time. Which price goes into last year’s report?', a: 'The price at the time of the order, stored on the order line. Joining the products table for the current price would change last year’s revenue with every price change. If the line does not store it, that is the first thing to fix.' },
    { q: 'Your corrected query is slow on 50 million orders, although the report is only for last month. Why?', a: 'The two summaries group **all** items and payments before the join throws most of them away. I put the date filter inside each of them, by joining to the filtered orders there, and index `order_id` in both tables. `EXPLAIN ANALYZE` shows how many rows each step reads.' },
    { q: 'Finance says your total differs a little from the payment provider’s. Where do you look?', a: 'At the definitions first: tax, refunds, currency, failed payments, and which date and time zone count. A payment at 23:30 can fall on a different day for each side. Then I compare day by day, and then order by order. I change nothing until I can explain it.' },
  ],
  'who-changed-the-price': [
    { q: 'The application can insert into the history, so it can also insert false rows. Can you stop that?', a: 'Yes. I make the trigger function `SECURITY DEFINER`, owned by a separate role with a fixed `search_path`, and give the application only `SELECT` on the history. Then the only way to add a row is to change a product.' },
    { q: 'A database administrator changes a price and deletes the history row. What stops that?', a: 'Nothing inside the same database stops its owner. I limit who has those rights, record their actions with an extension such as pgAudit, and copy the history to a store that cannot be changed, such as object storage with a retention lock.' },
    { q: 'A bulk import changes 100,000 prices. What does your trigger cost?', a: 'One more insert per row, with two copies of the row as JSON, so the import writes several times more. I store only the changed columns, skip unchanged rows with a `WHEN (OLD.* IS DISTINCT FROM NEW.*)` condition on a separate update trigger, and record an import ID so that the batch can be found and undone.' },
  ],

  /* ---------- System design, second batch ---------- */
  'events-out-of-order': [
    { q: 'The cancellation arrives after the parcel has left. What does your code do?', a: 'It only records it, and that is not enough. “Cancelled” with `shipped_at` already set is a business case: stop the parcel at the carrier if that still works, otherwise arrange the return and the refund. I would have the upsert return `shipped_at` too and open a task when it is set.' },
    { q: 'How does the order service make sure two changes never get the same version?', a: 'The number lives on the order row. Every change does `version = version + 1` in the same statement as the change, and writes the event with that number to an outbox table in the same transaction. The row lock makes two writers take turns.' },
    { q: 'A new service replays a year of events into an empty table. What goes wrong?', a: 'The versions sort themselves out, but the side effects happen again: old paid orders are shipped or emailed a second time. So a replay only fills the state, with side effects switched off until it has caught up, and `shipped_at` is filled from what really happened.' },
  ],
  'one-page-twelve-services': [
    { q: 'An optional service hangs for an hour. What do users and your team notice?', a: 'Users see the page without that part, but every page waits 300 ms for it first. A circuit breaker stops asking after repeated failures and returns the fallback at once. And the team has to see it: I count fallbacks per part and alert on the rate, or reviews can be missing for a week.' },
    { q: 'May you multiply the twelve figures like that?', a: 'Only if the failures are independent. Twelve services on one database, one network or one release system fail together, so reality can be better on normal days and much worse on a bad one. I use the sum to find the size of the problem, and then measure the page itself.' },
    { q: 'Does your 800 ms budget also apply to the optional calls?', a: 'Not directly. They have their own shorter limit, which is fine while it stays under the budget, but nothing would stop someone raising it above 800. I would combine both with `AbortSignal.any`. And a required call only stops if the client really passes the signal on to `fetch`.' },
  ],
  'lock-expired-two-workers': [
    { q: 'A Redis lock already stores a random value. Why not use that as the token?', a: 'A random value only says whose lock it is. It has no order, so the storage cannot tell which of two is older. A fencing token has to grow with every new lock, from a counter that never goes back.' },
    { q: 'Worker A publishes, and only then does B take the job and publish too. Is anything wrong?', a: 'The data is fine: B’s file simply replaces A’s, though the work was done twice. The trouble is what happens after publishing. If A’s invoices have already been emailed, B may send them again, so sending needs its own once-only mark per customer.' },
    { q: 'How would you notice that the lock often runs out while a worker is still busy?', a: 'I measure how long the job takes and compare that with the limit. When releasing, the worker also checks whether the lock is still its own, and I count the times it is not. A job that slowly grows towards 30 seconds shows up there before it breaks a file.' },
  ],
  'data-must-stay-in-eu': [
    { q: 'The management wants one revenue report across all customers. Are totals always safe to send out?', a: 'Not always. A total over one small customer, or over three people, can point straight back to them. I set a minimum group size, send only agreed figures, and have changes to the list reviewed, so nobody adds an email column to the report next year.' },
    { q: 'Your engineers outside the EU must debug a problem there. What do they get?', a: 'Logs and traces without personal content, and test data that looks similar. If they really need the record, access is requested, approved, limited to a few hours and logged, or a colleague in the EU looks at it. The EU system has its own credentials.' },
    { q: 'How would you show the customer that nothing leaves?', a: 'With a list of every system that touches their data and its region, cloud rules that forbid creating resources outside the EU, limits on outgoing network traffic, and logs of every access. An auditor can check these, which is better than trusting a sentence in a contract.' },
  ],
  'offline-edits-conflict': [
    { q: 'Two tablets synchronise the same order at the same moment. Is your `merge` function enough?', a: 'No. Both could read the same server version, and the second write would drop the first one’s changes. The server has to lock the order row while merging, or save “only if the version is still 7” and merge again when that fails.' },
    { q: 'One technician deletes a note that the other tablet still has. What does your merge do?', a: 'It brings the note back, because it only ever adds. A deletion has to be recorded as a change of its own, a “deleted” mark with the note’s ID, and the merge has to apply it.' },
    { q: 'After a week offline, where does `base` come from?', a: 'The tablet keeps each order as it was downloaded, next to the edited copy, and sends the changes together with that starting point. Only when the server has confirmed does it replace the base. Without it, every difference looks like a conflict.' },
  ],
  'how-many-servers': [
    { q: 'You took five times the average as the peak. When is that badly wrong?', a: 'When everyone comes at once: a ticket sale, a push message to all users, the start of a match. Then I size from that event. Two million people opening the app within five minutes is nearly 7,000 a second before they have clicked anything else.' },
    { q: 'How big is the database after a year?', a: '3.7 billion rows of, say, 200 bytes are about 750 GB, and with indexes easily double that. One large database can still hold it, but backups, restores and schema changes get slow, so I would split the big table by month from the start.' },
    { q: 'Traffic turns out ten times your estimate. What breaks first?', a: 'Usually not the servers, which I can add quickly, but the database: connections and writes. So I check how many connections 120 servers would open, put a pool in between, send reads to a cache, and put writes that may wait into a queue.' },
  ],
  'webhooks-to-customers': [
    { q: 'Your signature covers the time and the body, but not the `webhook-id`. Does that matter?', a: 'Yes, a little. The receiver uses that ID to drop duplicates, so a copy of a recent message sent again with a new ID would pass both checks. I would sign ID, time and body together, as the Standard Webhooks specification does, or put the ID inside the body.' },
    { q: 'How should the receiver drop duplicates so that it really works?', a: 'Store the ID under a unique key in the same transaction as their own change, answer 2xx, and treat a repeat as success. If the ID is only remembered in memory, a restart or a second server forgets it.' },
    { q: 'With 5,000 customers and shared workers, how do you limit one customer in practice?', a: 'A counter or a small queue per customer. A worker takes a message only if fewer than, say, five calls to that customer are running, and otherwise moves on to the next. A single shared queue with only a total number of workers cannot do that.' },
  ],
  'ai-feature-slow-expensive': [
    { q: 'You cache answers to frequent questions. What can go wrong?', a: 'Someone gets an answer meant for another person, or an old one after the help page changed. So the key includes what the user is allowed to see, the language and the version of the pages, and anything with personal data is not cached at all.' },
    { q: 'The answer is streaming, and the provider fails halfway. What does the user see?', a: 'Half an answer, so I mark it clearly as incomplete, offer to try again and show the search results below. I do not save or cache the half answer. Retrying silently would make the text jump while someone is reading it.' },
    { q: 'How do you know the assistant helps at all?', a: 'Not from the number of chats. I look at whether people still open a support ticket afterwards, how often they mark an answer as wrong and how often it says “I do not know”, and compare with the plain search. If it does not beat the search, it is not worth its price.' },
  ],
};
