/* Longer explanations, lesson id -> { q: one per follow-up question, t: one per term }, in the same order as the lesson. */
export default {
  'thread-pooling': {
    q: [
      "A thread needs about 1 MB for its stack, so 10,000 of them reserve around 10 GB, and the processor is busier with switching than with working. A pool is like a restaurant with ten cooks: orders wait briefly, but the kitchen keeps running. An overflowing queue must have a limit as well.",
      "Example: 8 cores, and a task calculates for 10 ms and waits 90 ms for the database. Formula: cores × (1 + wait/compute) = 8 × 10 = 80 threads. That is only a start: if the database allows 20 connections, 60 of them just wait. So measure with real load.",
      "Example: 10 threads each carry out an order, and each waits for a sub-task that is in the *same* queue. All 10 wait, nobody is free for the sub-tasks, and the program stands still without an error. Use a separate pool for sub-tasks, or do not wait inside a task at all.",
    ],
    t: [
      "It takes only a few microseconds, but afterwards the processor caches contain the wrong data. With thousands of active threads this becomes a noticeable part of the time.",
      "In Java `newFixedThreadPool` uses a queue with no limit, so overload appears as memory running out hours later. Always set a size and decide what happens at the limit.",
      "Options are an error, discarding the oldest, or letting the caller do the work itself, which slows the caller down and so gives you natural backpressure.",
    ],
  },
  'design-patterns': {
    q: [
      "Tell it with your own code: 'we have three payment providers behind one interface (Strategy), and a factory chooses by country'. That convinces more than a list. Many are hidden in tools you know: Express middleware is Chain of Responsibility, `addEventListener` is Observer, and a React higher-order component is a Decorator.",
      "Example: a `UserFactoryProvider` with an interface that has exactly one implementation. Everybody must open four files to understand one line. A rule of thumb is to wait for the third case: one is a function, two is an `if`, and three is a pattern worth having.",
      "Example Strategy: the customer chooses shipping by post or courier, and the two know nothing of each other. Example State: an order in 'paid' may be shipped, and doing so moves it to 'shipped', where cancelling is no longer allowed. The code looks alike, but the intention differs.",
    ],
    t: [
      "In JavaScript it is often just a function in an object: `const price = { standard: fn1, vip: fn2 }[type]`. New cases are added without touching the existing ones.",
      "Do not forget to unsubscribe, or the subscriber stays in memory for ever, one of the most frequent leaks. The order of notification should not matter.",
      "Example: `withCache(withRetry(fetchUser))`. Each layer does one thing and can be combined freely. With too many of them, error messages become hard to follow.",
    ],
  },
  solid: {
    q: [
      "Before: `if (type === 'card') ... else if (type === 'paypal')` in five places, and each new method risks breaking the old ones. After: each payment method is a class with `pay()`, and a new one is a new file. It only pays off where new cases really keep coming.",
      "The function `r.setWidth(5); r.setHeight(4)` expects an area of 20. With a Square it gets 16, because setting the height also changes the width. Another sign is a subclass that throws 'not supported'. Then the inheritance is wrong, so use composition or a smaller interface.",
      "Taken too far, you get 40 files for a simple form. Ask for each principle what it would prevent here. In a script that runs once: nothing. In a payment module that ten people have been changing for years: a lot. Say this in the interview, since judgement is what they are looking for.",
    ],
    t: [
      "A test: can you describe the class in one sentence without 'and'? A class `Utils` with date, email and price functions has almost none at all.",
      "You notice it when a small change forces edits in ten files. It never reaches zero; the aim is to depend on stable things and not on details.",
      "A good one lets you forget what is behind it. A wrong one is more expensive than a repeated piece of code, so do not create it too early.",
    ],
  },
  'dependency-injection': {
    q: [
      "Example: `class Orders { constructor(private mail: Mailer) {} }`. In production it receives a real one, and in the test one that only notes what would have been sent. If the class called `new SmtpMailer()` itself, every test would send emails or need complicated tricks to prevent it.",
      "With the constructor, an object is complete as soon as it exists, and a missing part is noticed immediately and not at the first call at night. It also makes a problem visible: a constructor with nine parameters says that the class does too much. Setters suit things with a sensible default.",
      "`startApp(new Orders(new SmtpMailer(config)))` is already dependency injection, in one line. With 20 classes you can write this by hand in one file. With 300 a container saves work but moves errors from compile time to start-up, and the connections become harder to follow.",
    ],
    t: [
      "Usually `main.ts`. Only here does the code say *which* mailer is used; all other files know only that there is one. Tests have their own.",
      "Examples are Spring, NestJS and Angular. Watch the lifetime of the objects: a shared one must not store anything about a single user or request.",
      "A stub gives fixed answers, a mock checks that it was called, a fake really works but simply, such as a repository with a `Map` behind it.",
    ],
  },
  acid: {
    q: [
      "Example: a report adds up all accounts while somebody transfers 500. Without isolation it may count the money after it left one account and before it reached the other, so 500 are missing. Most databases do not give you the strictest level by default, so know which one yours uses.",
      "Writing a short note at the end of one file is much faster than changing twenty pages in various places. After a power cut the database reads the notes and completes what was missing. With `synchronous_commit = off` PostgreSQL does not wait: faster, but the last fraction of a second may be lost.",
      "The same word for two things is a popular trap. ACID: 'balance never below zero' still holds after the transaction, which depends partly on the rules *you* declared. CAP: a read on server B sees what was just written on server A. A single server fulfils the second trivially.",
    ],
    t: [
      "Transferring money consists of two updates. If the power fails between them, the first is undone, so no money vanishes on the way. It says nothing about simultaneous access by others.",
      "It covers crashes and power cuts but not a burnt-out disk. For that you need a second copy, and for a mistaken `DELETE` a real backup.",
      "It applies to everybody: the app, scripts and people with an SQL console. A rule that exists only in the code will be broken by one of them.",
    ],
  },
  'isolation-levels': {
    q: [
      "The names are misleading, because the same level behaves differently in each product. PostgreSQL's Repeatable Read cancels the second transaction if two change the same row, while MySQL lets it through under certain conditions. So never rely on the name, but look it up or test it with two consoles.",
      "Both transactions work with a consistent picture from their start and change *different* rows, so the database sees no conflict. Example: two bookings for one meeting room each check 'is it free?' and each insert their own row. Cures are Serializable, a lock on the room, or an exclusion constraint.",
      "PostgreSQL notices dangerous patterns and cancels one of the transactions with error 40001. Your code must then repeat the *whole* transaction, including the reads. Do not switch everything to it: use it for the few operations with rules over several rows, and measure how often it cancels.",
    ],
    t: [
      "Example: you see a payment of 100 that is cancelled a second later, and have already shipped the goods. PostgreSQL never allows this, whatever level you set.",
      "You count 10 open orders, somebody adds one, and you count 11 within the same transaction. The rows you read first have not changed; a new one has appeared.",
      "It is hard to find, because each transaction on its own is correct. Look for the pattern 'check a condition over several rows, then write one of them'.",
    ],
  },
  deadlocks: {
    q: [
      "MySQL finds it immediately and cancels the one with less work. PostgreSQL waits one second before looking. The application gets an error (40P01 in PostgreSQL, 1213 in MySQL) and must repeat the entire transaction and not only the last statement. Two or three attempts with a short random pause are enough.",
      "Example: transfer from A to B and at the same time from B to A. If each first locks 'its' account, both wait. If all lock the smaller id first, it cannot happen. A missing index is a hidden cause: an `UPDATE` without one may lock far more rows than it changes.",
      "Example: function A takes the lock and calls B, which takes the same lock again. With a simple mutex the thread waits for itself for ever. A reentrant lock counts how often it was taken. In databases there is a relative: two transactions read a row with shared locks and both want to change it.",
    ],
    t: [
      "The search costs time with thousands of waiting transactions, so some large systems switch it off and rely on a short waiting time limit.",
      "MySQL picks the one that changed the fewest rows; PostgreSQL usually cancels the one that ran the check. Either way, the code should try again.",
      "It must hold in *all* places of the program, including scripts. Write it down as a rule, such as 'customers before orders, and smaller id first'.",
    ],
  },
  'race-conditions': {
    q: [
      "In time order: A checks 'is the email free?' yes. B checks: yes. A inserts. B inserts. Two accounts. There are only milliseconds between, so no test finds it, but double clicks and retries do. Keep the check for a friendly message, and let the unique constraint decide.",
      "A `mutex` in Node protects only this process. With four containers there are four independent locks, and two requests on different ones run at the same time. So let the thing all of them share decide: the database, with a constraint, an atomic update or a row lock.",
      "Not 'read 10, calculate 9, write 9', but `UPDATE items SET qty = qty - 1 WHERE id = 7 AND qty > 0`. The database does this in one step. If no row was changed, it was sold out. In Redis `INCR` and `SET NX` work the same way. This is often simpler than any lock.",
    ],
    t: [
      "Two people edit the same wiki page, the second saves last, and the first one's text is gone. Nobody gets an error, which is what makes it so nasty.",
      "It is hidden in harmless code: 'if the file does not exist, create it', 'if there is money, pay out'. Between the *if* and the action the world can change.",
      "Look for a version of your operation that the database already offers, such as `ON CONFLICT DO UPDATE`, before you build a lock of your own.",
    ],
  },
  locking: {
    q: [
      "Optimistic is a library without reservations: take the book, and at the exit it is checked whether somebody was faster. Pessimistic is locking the room while you work. In SQL the first is `UPDATE ... WHERE id = 7 AND version = 3`; if 0 rows change, somebody was faster.",
      "Example: a person edits a customer record for ten minutes. You cannot hold a database lock for that long, above all if they go to lunch. With a version number they learn when saving that a colleague changed it. With *much* competition, such as concert tickets, constant repetition is worse than waiting.",
      "Take care with details: rows are locked, so if no row matches, nothing is locked either, and two may insert at once. `NOWAIT` gives an error instead of waiting, and `SKIP LOCKED` takes the next free one, ideal for a job queue in a table. Keep the transaction short, with no HTTP call inside.",
    ],
    t: [
      "Every write must raise it, also those in scripts, or the protection has a gap. A time stamp is less suitable, since two changes can have the same one.",
      "The client sends back the version it has seen. If it is out of date, it receives 412, loads the new state and can show the user the difference.",
      "Others can normally still read the rows, only not change them. If it waits too long, `lock_timeout` ends it with an error rather than a hanging page.",
    ],
  },
  'eventual-consistency': {
    q: [
      "Example: you write a comment, the page reloads from another copy, and it is missing. You write it again, and now it is there twice. So show your own changes immediately, or read them from the main copy. Other people do not notice a delay of a second at all.",
      "*Read repair*: while reading from three copies, one is found to be old and is corrected on the spot. *Hinted handoff*: if a node is down, a neighbour keeps the message for it. *Anti-entropy*: a background job compares everything. The three complement each other, because rarely read data would never be repaired by the first.",
      "The last seat in a plane: two copies both say 'one free', and both sell it. Such limits need one place that decides. A practical middle way is to accept both and correct later, with an apology and a voucher, which airlines in fact do. That is a business decision and not a technical one.",
    ],
    t: [
      "It says nothing about *when*. Measure the real delay and show it on a dashboard, since 'usually 50 ms' can become ten minutes when something is stuck.",
      "It needs no decision about who wins, since both changes are kept. It suits counters, sets and texts, but not rules such as 'never below zero'.",
      "The cheapest way is reading from the main copy for a few seconds after a write. It applies to the person who wrote, not to everybody.",
    ],
  },
  'dead-letter-queue': {
    q: [
      "Store the reason with it: error text, number of attempts, time, and version of the program. Without this you have a pile of messages and nobody knows why they are there. Distinguish two cases: broken content fails always, so it can go there immediately; a network error deserves several attempts.",
      "Example: 300 messages because a new field was missing. Do not send them all back at once, but first ten, to see if the correction works. Check that repeating is harmless, as some may have been half processed. For very old ones ask whether they still make sense, such as a reminder for yesterday.",
      "One message with a broken date: the worker takes it, crashes, it returns to the queue, and the next worker crashes. All capacity goes into this one message, and thousands of good ones wait behind. After five attempts it must leave, so that the others can continue.",
    ],
    t: [
      "Typical causes are invalid JSON, a reference to something deleted, or a bug with one special case. It has nothing to do with bad luck, so waiting never helps.",
      "AWS and others offer a button for it. Do it at a limited speed, or the returned messages overload the service that has just recovered.",
      "It is worst in queues with strict order, where nothing may overtake. There, setting aside only the affected key and letting other customers continue is a good solution.",
    ],
  },
  wal: {
    q: [
      "Example: a transaction changes five pages, and the power fails after two. Without a log the file is half new and half old, and nobody can tell. With it the database reads the log at the start and completes the five, or undoes the two if there was no commit.",
      "Changing 20 rows means 20 places on the disk, but only one short text at the end of the log. In addition, several transactions that finish together share one flush to disk, which is called *group commit*. The pages themselves are written later, in peace and in a good order.",
      "Rare checkpoints mean less writing in normal operation, but a longer restart after a crash. Frequent ones are the opposite. If you see regular pauses every few minutes, they may be the cause: enlarge the log (`max_wal_size` in PostgreSQL) and spread the writing over a longer time.",
    ],
    t: [
      "A normal `write` only reaches the operating system's memory. This is the slow part of every commit, about a millisecond or less on an SSD and 10 ms on a hard disk.",
      "Everything before this point is safely in the data files, so older parts of the log can be deleted or reused if nobody else needs them.",
      "First everything in the log is repeated, and then what belongs to unfinished transactions is taken back. PostgreSQL needs no undo, since it keeps old row versions in the table.",
    ],
  },
  mvcc: {
    q: [
      "Like a printed newspaper: you read yesterday's edition calmly while the editors write today's. A report may run for ten minutes and see one consistent state, while customers continue to buy. Two *writers* of the same row still have to wait for each other, so locks do not disappear completely.",
      "In PostgreSQL this is `VACUUM`, normally automatic. The most frequent obstacle is a transaction that somebody left open: as long as it exists, no version since then may be removed. So set `idle_in_transaction_session_timeout`, and look for old transactions in `pg_stat_activity`.",
      "Example: a table with 1 million rows, all of which are updated every hour. If the clean-up does not keep up, the file is soon ten times as large, and every scan reads mostly rubbish. Tune the automatic vacuum for this table. Compacting completely needs `VACUUM FULL`, which locks it, or `pg_repack`.",
    ],
    t: [
      "At Read Committed each statement gets a new one, at Repeatable Read the entire transaction uses the first. This explains most differences between the two levels.",
      "You can look at them: `SELECT xmin, xmax, * FROM t`. An update writes a new row and marks the old one, so it costs about as much as delete plus insert.",
      "It makes the space usable again for new rows but usually does not make the file smaller. It also renews the statistics for the planner if combined with `ANALYZE`.",
    ],
  },
  'n-plus-one': {
    q: [
      "It hides because each single query takes 1 ms, so the slow query log stays empty. The typical sign is a page whose time grows with the number of entries. Write a test that loads a list of 10 and then of 50, and fails if the number of queries is different.",
      "Example: 50 orders with customers. Join: one query, good for 'one customer per order'. `IN`: `SELECT * FROM customers WHERE id IN (...)`, two queries, better if there are many children, because a join would repeat the order each time. A loop with `await` inside is almost always the place to look.",
      "Loading orders with customer, address, items, products and reviews, although the page shows only number and date, is the opposite mistake. Two joins to several children also multiply: 10 items × 5 payments are 50 rows. So decide for each page what it needs, and do not set it globally in the model.",
    ],
    t: [
      "An innocent `order.customer.name` in a template triggers a query. Many ORMs can forbid this or issue a warning, which is worth switching on during development.",
      "The names differ: `include` in Prisma, `select_related` in Django, `JOIN FETCH` in Hibernate. The effect is one or two queries, regardless of the number of rows.",
      "Create a new one for each request. A shared one would show changes too late, and could deliver one user's data to another user.",
    ],
  },
  'pub-sub': {
    q: [
      "Example: 'order paid' interests invoice, warehouse and statistics, so all three need their copy: pub/sub. 'Create this PDF' should be done by exactly one of five workers: a queue. Often you combine them: one topic, and for each interested service its own queue, in which its workers share the work.",
      "Example: the statistics service is down for an hour. In a log such as Kafka it simply continues where it stopped. In Redis pub/sub the messages of that hour are gone, because nothing is stored. So ask first whether a receiver may miss something, and monitor how far each one is behind.",
      "'Address changed' may arrive before 'customer created' if they take different ways. Use the customer's id as the key, so that everything about one customer stays in order. Add a version number to each event, and let the receiver ignore anything older than what it already knows.",
    ],
    t: [
      "Choose names by business meaning, such as `orders.paid`, and not by receiver. The sender should not know who listens, otherwise the independence is lost.",
      "Each has its own position, its own errors and its own dead-letter queue, so that a failing receiver does not disturb the others in any way.",
      "Two services with the same group name by mistake share the messages, and each sees only half of them, a classic error that is hard to find.",
    ],
  },
  'delivery-semantics': {
    q: [
      "Compare letters. At most once: throw it in the box and forget it. At least once: send it again until a confirmation comes, so two may arrive. Exactly once over a network does not exist, because a lost confirmation looks like a lost letter. So choose the second and recognise duplicates.",
      "In one transaction: insert the message id into `processed`, and make the change. If the id already exists, stop. Both happen together or not at all. For effects outside, such as an email or a payment, this does not work, so pass the id on to the provider, who recognises repetition.",
      "Example: read message 5, commit, crash: 5 is lost. Read 5, process, crash, no commit: 5 comes again. Kafka clients commit automatically at intervals, which can mean either, so switch it off for important data and commit yourself after the work is finished.",
    ],
    t: [
      "Send it only when the result is safely stored. If it is sent on arrival, a crash one second later means that the work is lost without a trace.",
      "The id must come from the sender and stay the same on repetition. If you create it on receipt, every copy gets a new one, and nothing is recognised.",
      "Two armies want to attack together and send messengers who might be caught. However many confirmations they send, neither can be completely sure that the last arrived.",
    ],
  },
  'rest-apis': {
    q: [
      "Example `{ name, email }`: `PUT` with only `name` deletes the email, because the entire resource is replaced. `PATCH` with `name` leaves it. For PATCH decide how to delete a field: with JSON Merge Patch, `null` means delete, and a missing field means unchanged. Document this clearly for your users.",
      "At a hotel: 401 is having no key card, 403 is having one that does not open this door. The client reacts differently: on 401 it renews the login, on 403 it shows a message. If even the existence of an object is secret, answer 404, as GitHub does with private repositories.",
      "Example: the phone sends a payment and the connection breaks before the answer. It repeats with the same key `9f3c`, and the server finds it and returns the stored answer without charging again. Keep keys for at least a day, and refuse the same key with different content.",
    ],
    t: [
      "Use nouns in the plural and let the method say what happens: `DELETE /orders/42` and not `/deleteOrder?id=42`. Actions such as cancelling may be `POST /orders/42/cancel`.",
      "This allows clients, proxies and browsers to repeat a request after a network error without asking anybody, which happens more often than you think.",
      "With `If-None-Match` you save transfer (304 without content), and with `If-Match` you prevent overwriting somebody else's change (412). One header serves two purposes.",
    ],
  },
  'distributed-locks': {
    q: [
      "Choose the time carefully: too short, and it ends while the work is still going on; too long, and after a crash everybody waits. A usual way is 30 seconds with renewal every 10. When releasing, check that the lock is still *yours*, or you may delete somebody else's.",
      "In time order: A gets number 33 and pauses for a minute. The lock expires, and B gets 34 and writes. A wakes up and writes with 33. The storage has already seen 34 and refuses. Without the number, A would overwrite B's work, and no lock service could prevent it.",
      "Example: 'only one may book seat 12A' needs no lock but `UNIQUE (flight, seat)`. 'Only one worker takes this job' is `SELECT ... FOR UPDATE SKIP LOCKED`. These are simpler, and the database cleans up by itself after a crash. Use a separate lock only if no shared database is involved.",
    ],
    t: [
      "The holder must renew it and stop working if that fails. Because pauses are possible at any time, the lease alone is no guarantee for correctness.",
      "ZooKeeper and etcd provide such numbers, but plain Redis locks do not. Think about whether your storage can check them at all before you rely on this.",
      "First ask what happens if two do it anyway. If it is only wasted work, a simple Redis lock is enough; if money is lost, you need more.",
    ],
  },
  cdc: {
    q: [
      "With polling you ask every minute `WHERE updated_at > ?`. A deleted row does not appear, two changes within a minute look like one, and a script that forgets `updated_at` is invisible. Polling is still fine for a small table and an hourly export, since it needs no additional system.",
      "Changes contain the primary key and the complete new state, so writing 'set row 7 to this' twice does no harm. It is different for counters: 'plus one' would count twice. So store the position in the log with the target data, and ignore everything that is not newer.",
      "Without the outbox, CDC publishes raw table rows, and every renamed column breaks others. With it, you decide on a proper event such as `OrderPlaced`, and CDC is only the postman. So the event is certain to go out if and only if the order was saved.",
    ],
    t: [
      "Replicas read the same log, so for the database your connector looks like one more replica. If it stops, the log is kept for it and can fill the disk, so set an alert.",
      "It is stored safely, so a restart continues at the right place. If it is lost, a complete new copy of the tables is needed, which takes long.",
      "You may delete and rebuild it at any time, and it never receives changes directly. As soon as somebody edits the copy, you have two truths.",
    ],
  },
  'cache-invalidation': {
    q: [
      "Two requests set the price to 10 and then to 12. The database ends with 12, but if the cache writes arrive in reverse order, the cache keeps 10. If both only delete, the next reader loads 12. Delete *after* the database commit, or a reader may bring the old value back.",
      "Example: a view counter with 5,000 clicks per second is a good case for write-behind: count in Redis and save the total every ten seconds. If Redis crashes, ten seconds of views are missing, and nobody minds. For an order that would be unacceptable, so take write-through or cache-aside.",
      "Somewhere there is always a path that was forgotten: a script, an admin tool, a second service. Without a TTL the wrong value stays for ever, and somebody has to notice it. With 10 minutes the error heals by itself. So choose it as 'how long could I live with a wrong value?'.",
    ],
    t: [
      "Add a small random part so that thousands of keys do not expire together. In Redis, `SET` without `EX` removes an existing expiry, a popular surprise.",
      "If the cache fails, the app still works, only more slowly. The first request after each expiry pays the full price, which matters for expensive queries.",
      "Reads are then almost always hits. The disadvantage is that you also store things nobody reads, so combine it with a TTL to clear them out.",
    ],
  },
  'backoff-jitter': {
    q: [
      "At 12:00:00 a service fails, and 5,000 clients get an error. All wait one second, all return at 12:00:01, all fail, then at 12:00:03 and 12:00:07. Between these moments the service is idle, and at them it is overloaded. Randomness turns the waves into an even flow.",
      "Example with base 1 s and cap 30 s: attempt 3 waits somewhere between 0 and 8 seconds. That some wait almost nothing looks wrong but is intended, as an even spread over the interval is what counts. AWS compared several variants and found that this one causes the least total work.",
      "Do not repeat 400, 401, 403 or 404, since the same request gives the same answer. 500 is unclear: perhaps a passing problem, perhaps a bug. With a 429, use the `Retry-After` header rather than your own calculation. And after a timeout, remember that the work may already be done.",
    ],
    t: [
      "It also happens without any error: jobs that all start at 00:00, or caches that expire together. Even a push notification to everybody has this effect.",
      "Use it for retries, scheduled jobs, cache times and reconnecting after a deployment. It costs one line of code and prevents a whole class of failures.",
      "Example: at most 10% additional calls. If a service is really down, retries then add 10% load and not 200%, and it has a chance to recover.",
    ],
  },
  'query-optimization': {
    q: [
      "Remember `loops`: a step showing 0.05 ms with 40,000 loops costs 2 seconds in total. Then look for `Rows Removed by Filter`, which means the wrong rows were read first. Add `BUFFERS` to see whether the time went into reading from disk or from memory.",
      "Example: `WHERE status = 'done'` matches 90% of rows, so reading the whole table is cheaper. To test, run `SET enable_seqscan = off` in your own session and compare the two times. If the index plan really is slower, the planner was right. Never leave that setting on in production.",
      "A nested loop is perfect for 20 orders and terrible for 2 million. Run `EXPLAIN ANALYZE` with that customer's id and not with a random one. Usual cures are an index that matches the filter and the sort together, for example `(customer_id, created_at DESC)`, plus a `LIMIT` with cursor pagination.",
    ],
    t: [
      "`WHERE YEAR(created_at) = 2026` is not, because the function hides the column. `created_at >= '2026-01-01' AND created_at < '2027-01-01'` gives the same result and can use the index.",
      "The database then answers from the index alone and never opens the table. It is a good reason to avoid `SELECT *`, which no index can cover.",
      "If they are old, the planner expects 10 rows, gets a million, and chooses a bad plan. After large imports run `ANALYZE` before you begin to rewrite the query.",
    ],
  },
  constraints: {
    q: [
      "Example: deleting a user cascades to orders, then to payments, and the accounting records are gone without a warning. A large cascade also runs in one transaction and holds locks for a long time. For customers, many teams use a soft delete and remove or anonymise the data later in small batches.",
      "In PostgreSQL the first step needs only a short lock, and the second checks old rows while the table stays usable. Clean up bad rows before validating. For uniqueness, build the index with `CREATE UNIQUE INDEX CONCURRENTLY` and then attach it as the constraint. Set a `lock_timeout` for each step.",
      "Scripts, admin consoles, a second service and next year's code all bypass today's validation. Keep both: check early in the app for a good message, and catch the database error (code 23505 for a unique violation in PostgreSQL) to answer 409 when two requests arrive together.",
    ],
    t: [
      "Without it, orders remain whose customer no longer exists, and joins silently lose them. The database checks it for every writer, including scripts and other services.",
      "`RESTRICT` refuses, `CASCADE` deletes the children too, `SET NULL` only cuts the link. Be careful with cascade, since one deleted row can take thousands of others along.",
      "Example: `UNIQUE (email) WHERE deleted_at IS NULL`. So a deleted account does not block the address, while two active accounts with the same one remain impossible.",
    ],
  },
  partitioning: {
    q: [
      "Partitioning makes maintenance and time-based queries easier but adds no write capacity, because the same machine does all the work. Joins and transactions still work normally. So try it first, and shard only when one server's CPU, disk or memory is truly full. Large systems often use both: shards that are partitioned by month.",
      "Example: orders are partitioned by month, but the app looks them up by `customer_id`. Every lookup now searches the index of all 36 parts and not just one. A well-indexed table with tens of millions of rows is usually fine as it is. Fast removal of old data is the strongest reason to start.",
      "During the copy, keep both tables in step with a trigger or by writing twice, and compare row counts before the swap. Create future partitions automatically, for example with `pg_partman`, and set an alert. A classic failure is an insert error on the first day of a month because nobody created the new part.",
    ],
    t: [
      "It works only if the query filters by the partition key. Without the date in the `WHERE`, all 36 monthly parts are searched, which is slower than one table.",
      "Usually a date, since queries and deletion both go by time. In many databases it must also be part of every unique key, which often comes as a surprise.",
      "Removing a month takes a moment, while `DELETE` over 50 million rows takes hours, fills the log and leaves the space to be cleaned up afterwards.",
    ],
  },
  'reverse-proxy': {
    q: [
      "Example: nginx in front of your app is a reverse proxy, and visitors do not know which server answered. A company proxy that all employees' browsers must use is a forward proxy, and the website does not see which employee is asking. A quick test is to ask who installed it: the website's owner or the user's side.",
      "For 502 check whether the process is running, crashed or listens on another port. Occasional ones often mean that the app closes idle connections earlier than the proxy does. For 504, find what is slow, such as a query or an external call. Raising the timeout only hides that, so begin with the proxy's error log.",
      "Without this, rate limiting by address blocks all users at once, and redirects go to `http://`. Set the trusted proxy explicitly, such as `trust proxy` in Express, because a client can send `X-Forwarded-For` itself. For streaming and server-sent events, switch off response buffering, or messages arrive late in one large block.",
    ],
    t: [
      "Certificates are kept and renewed in one place, and the app speaks plain HTTP. It must read `X-Forwarded-Proto` to know that the user came through HTTPS.",
      "It protects the app from slow clients: the proxy waits patiently for a phone with bad reception, and your worker is busy only for the few milliseconds it needs.",
      "If the proxy reports 502, the upstream refused or broke the connection; with 504 it answered too late. So look in the app's log and not in the proxy.",
    ],
  },
  'workers-scheduling': {
    q: [
      "Example: a job holds the full user, the user changes their email, and ten minutes later the message goes to the old address. Ids also keep the queue small and personal data out of it. Remember that a deployment can happen in between, so new worker code must still understand jobs created by the old version.",
      "Example: to email 500,000 users, one job creates 500 jobs with 1,000 users each. If one fails, only that part is repeated. During a deployment, a worker should stop taking new jobs, finish or save the current one, and then exit. Put long jobs in their own queue so that they do not block password emails.",
      "A job that never started writes no error, so ordinary error alerts stay silent. Teams have found out about failed backups months later this way. Record the last success, the duration and the number of items handled. Zero invoices on a normal weekday is also a failure, even though the job ended without an error.",
    ],
    t: [
      "If a worker dies in the middle of a job, the lease runs out and another takes over. Long jobs must renew it regularly, or two workers do the same thing.",
      "Example: `0 8 * * 1-5` is weekdays at 8:00. Always check the time zone, since servers usually run in UTC, and avoid 2:30 at night because of the clock change.",
      "Example: the server was off for three hours. Should an hourly job run three times, once or not at all? For a report once is right, for billing perhaps all three.",
    ],
  },
  'webhook-verification': {
    q: [
      "In Express, use `express.raw({ type: 'application/json' })` on this route, before any general JSON parser. This is the most frequent reason why verification fails although the secret is right. Only after the check has passed should you parse the body. An invalid signature gets a 400 or 401, and nothing is saved or processed.",
      "Events signed before the change may still be retried hours or days later, so keep the overlap longer than the provider's retry period, unless the secret was leaked. After a leak, end the old one quickly and fetch missed events through the provider's API. Log which secret matched, so you can see when the old one is no longer used.",
      "Providers add new addresses, and then real events are rejected without anyone noticing. Behind a proxy you may also check the wrong address, or one that the client wrote into a header. The signature proves both who sent the message and that nobody changed it, wherever it came from, so that is the check you cannot skip.",
    ],
    t: [
      "Both sides know a secret and calculate the hash over the body. Use the raw, unchanged bytes, because parsing and writing the JSON again changes spaces and the result.",
      "The signature is genuine, so checking it is not enough. Refuse messages whose signed time is older than about five minutes, and remember the ids you have processed.",
      "A normal comparison stops at the first wrong character, and the time reveals how many were right. Use `crypto.timingSafeEqual` in Node or `hmac.compare_digest` in Python.",
    ],
  },
  'webhook-retries': {
    q: [
      "Example: `subscription.cancelled` arrives, and then a delayed `subscription.updated` switches the customer back to active. Store the version of the last change and ignore anything older. If there is no version, treat the event as a hint that something changed, and ask the API for the present state before you save.",
      "If you answer first and save later, a crash in between loses the event for good, because the sender believes it was delivered. If you do all the work first, you may exceed the time limit and receive it again. Saving with a unique index on the event id takes a few milliseconds and removes duplicates at the same time.",
      "Retries are limited, so do not assume that everything will come. List all objects changed since the last event you processed, and repair the differences. Many teams run this comparison every night anyway, since it also finds events lost through bugs. Process the backlog at a limited speed, or the returning service is overloaded again.",
    ],
    t: [
      "So the receiver must expect the same event twice and recognise it by its id. The order is not guaranteed either: 'paid' may arrive before 'created'.",
      "The sender cannot distinguish this from a real failure, so it sends again. Answer quickly, within a few seconds, and do the actual work afterwards in the background.",
      "Useful after a bug on the receiver's side. Offer a button and a filter by time, and keep the same event id so that duplicates are still recognised.",
    ],
  },
  'api-styles': {
    q: [
      "Example: a page that shows a price list gains nothing. With HTTP it can be cached at the edge, repeated safely and tested with `curl`. With WebSockets every server must remember its connections, and each deployment cuts them. For updates in one direction only, server-sent events are simpler.",
      "Two browsers behind home routers do not know each other's addresses, so a server must introduce them. In roughly 10–20% of cases no direct path is possible, and a relay carries everything, which costs bandwidth. In a call with ten people, each would have to send nine streams, so a server distributes them.",
    ],
    t: [
      "Messages are often a third of the size of JSON and faster to read for machines. In return you need the schema file and a tool to look at them.",
      "How they are exchanged is not prescribed, so most apps use a WebSocket. Once the direct connection exists, this channel is hardly needed any more.",
      "STUN is cheap, since it answers one short question. TURN is expensive, since the entire video passes through it, so estimate its share before you plan costs.",
    ],
  },
  'api-latency': {
    q: [
      "Ask since when, for whom, and how often. Then divide the time: waiting for a connection, queries, other services, own code, transfer. If 700 of 900 ms are one query, begin there. Afterwards measure again with the same load, because the next bottleneck is often a different one from what you expected.",
      "Compare ten slow traces with ten normal ones and look for what differs, such as one server, one customer or one time of day. If the slow ones wait before the query even starts, the connection pool is full. If they come at regular intervals, suspect a scheduled job. The average will not show you any of this.",
      "A distant user needs several round trips of perhaps 200 ms before the first byte arrives, and then downloads 2 MB on a slow connection. Requests may also wait in the proxy before your timer starts. Measure in real browsers, and compare with the time at the load balancer to see which side the delay is on.",
    ],
    t: [
      "If a page makes 20 calls, one of them is slower than the p95 in about two thirds of all page views. So the slow tail concerns nearly everybody.",
      "Example with 300 ms: network 50, login check 20, database 150, the rest 80. Without such a division every team believes that its own 200 ms are fine.",
      "If the database takes 800 of 1,000 ms, making the JSON output twice as fast saves perhaps 10 ms. So always measure before you begin to improve.",
    ],
  },
  'parallel-async': {
    q: [
      "In JavaScript `Promise.all` rejects at the first error, while the other calls continue running unnoticed. `Promise.allSettled` gives you every result, so you can show the page without recommendations. Pass an `AbortSignal` to stop work that nobody needs any more. Decide which data is optional together with the product team, before an incident.",
      "With 5,000 ids, `Promise.all(ids.map(load))` starts 5,000 calls immediately, empties the connection pool and may trigger the other side's rate limit. A library such as `p-limit` keeps ten running. Better still is one request for many ids, if the API offers it. Multiply by your number of servers when choosing the limit.",
      "Example: check stock and charge the card in the request, but send the receipt and update statistics afterwards. A queue also brings new states to show, such as 'being processed', and failures after the user has left. If the work takes 20 ms and rarely fails, moving it to the background adds complexity without a benefit.",
    ],
    t: [
      "The answer is as slow as the slowest of them, so with ten calls you meet a slow one often. Set a time limit for each, and answer without the optional parts.",
      "If B needs the result of A, the two add up; C, which needs neither, can run beside them. Only shortening this chain makes the answer faster.",
      "Typical for emails after an order. It works in every test and loses messages at each deployment, because the process is ended while they are still being sent.",
    ],
  },
  compression: {
    q: [
      "Brotli at its highest level takes far too long for each request but is ideal during the build, since the file is compressed once and served a million times. For dynamic JSON use a middle level, about 4 or 5, or gzip at 6. The browser announces what it supports, so the server can offer both and choose.",
      "JPEG and MP4 are already compressed, so you spend CPU and gain nothing. Below about 1 KB the saving disappears within one network packet. The BREACH attack guesses a secret from the size of compressed answers, so do not reflect user input beside a CSRF token. Between services in one data centre, CPU may be worth more than bandwidth.",
      "Example: 500 items with 40 fields become 20 items with 6 fields, which is already over 99% less, and the database, server and phone all do less work too. Compression helps only during transfer; the phone must still parse the full 2 MB. Offer `?fields=` or a separate list view, and load details when somebody opens an item.",
    ],
    t: [
      "Usual values are `gzip`, `br` (Brotli) and `zstd`. The browser says in `Accept-Encoding` what it understands. Add `Vary: Accept-Encoding`, so that caches do not mix the versions.",
      "Compression hides it but does not solve it: the database still reads the 40 columns, and the phone still has to unpack and process them. So send less first.",
      "It saves the handshakes, often 50–100 ms for distant users. Set the server's waiting time longer than the load balancer's, or you get occasional 502 errors.",
    ],
  },
  'http-caching': {
    q: [
      "For an account page with bank details use `no-store`. For HTML that names your hashed files use `no-cache`: the browser asks each time and mostly gets a tiny 304. The names mislead many people, who write `no-cache` and believe that nothing is saved. Add `private` when a browser may keep it but a CDN may not.",
      "Example: `app.9f3c.js` becomes `app.71be.js`, and the HTML, which is checked every time, refers to the new one. Set `max-age=31536000, immutable` on the hashed files. Keep the old files online for some days, because users with an open tab still request them, and deleting them at once gives broken pages after each release.",
      "Without `Vary: Accept-Language`, the first visitor's Hindi page could be served to everybody. Be careful with headers that have many values: `Vary: User-Agent` or `Vary: Cookie` creates thousands of copies, and hardly anything is ever found in the cache. It is often clearer to put the difference into the URL, such as `/hi/products`.",
    ],
    t: [
      "Usually a hash of the content. The browser sends it back as `If-None-Match`, and if nothing has changed, only a short answer without content is returned.",
      "It saves the transfer but not the round trip, and often not the database query either. For files that never change, a long `max-age` is better, as nothing is asked at all.",
      "Set by `max-age` in seconds. `no-cache` does not mean 'do not store' but 'ask every time before using it'; what you want for private data is `no-store`.",
    ],
  },
  'node-performance': {
    q: [
      "`monitorEventLoopDelay` tells you *that* it is blocked, and `node --cpu-prof` or a flame graph shows *where*. Typical finds are `JSON.parse` on several megabytes, a slow regular expression, synchronous crypto and sorting huge lists. If all endpoints become slow together while the CPU is at 100% on one core, blocking is the likely cause.",
      "If each request is light but there are many, run one process per core or several containers. If a single request calculates for 500 ms, more processes only make blocking rarer, so move the calculation to a worker. Workers can share memory with `SharedArrayBuffer`, while processes are isolated, so that a crash affects only one of them.",
      "The usual suspects are a `Map` used as a cache without a limit, event listeners added per request and never removed, and timers that hold on to large objects. First make sure it is a leak: memory that rises and then falls after garbage collection is normal. Restarting every night hides it but buys you time for the search.",
    ],
    t: [
      "If one callback calculates for 500 ms, all other users wait for 500 ms. Measure this delay with `monitorEventLoopDelay` and set an alarm above about 50 ms.",
      "Useful for images, PDFs or large calculations. Starting one takes some milliseconds and memory, so keep a pool, for example with `piscina`. For database access it brings nothing.",
      "In Node `write()` returns `false`, and you wait for `drain`. `pipeline()` does this for you. Without it, a large download to a slow client fills the memory.",
    ],
  },
  'django-performance': {
    q: [
      "For 50 books with one author each, a join adds a few columns to 50 rows. For 50 posts with 20 tags each, a join would give 1,000 rows and repeat every post 20 times, so Django fetches the tags separately with `IN` and matches them in Python. You can combine both: `prefetch_related('comments__author')` follows a chain.",
      "Test with several objects, because one row hides the problem: load a list of 3 and then of 10, and the number of queries must stay the same. In Django REST Framework look at nested serializers and `SerializerMethodField`, which often run a query per object. In production, a trace with 150 nearly identical queries is the clear sign.",
      "Example: a page that asks three external APIs can wait for all of them together with `asyncio.gather`. You need an ASGI server for the full benefit. The ORM has async methods such as `aget()`, but they still use threads underneath, and transactions need synchronous code. For normal database pages, fixing the queries brings far more.",
    ],
    t: [
      "Practical, since you can add filters step by step, but `if qs:` followed by a loop and `len(qs)` can cause surprises. `qs.exists()` and `qs.count()` are cheaper for simple questions.",
      "Suitable for 'one' relations, such as the customer of an order. Without it, a loop over 100 orders with `order.customer.name` makes 101 queries instead of one.",
      "Suitable for 'many' relations, such as the items of an order. A later `.filter()` on them runs a new query again, so use a `Prefetch` object for filtered ones.",
    ],
  },
  'fastapi-performance': {
    q: [
      "A blocking call within `async def` stops *all* requests of that process, whereas in `def` it occupies one of 40 threads. So when in doubt, `def` is the safer choice. If a single blocking call sits in an otherwise async function, move it out with `await run_in_threadpool(func)`. Dependencies follow the same rule.",
      "Every worker is a separate process with its own memory and its own pool: 8 workers with 10 connections each on 5 servers can open 400. In Kubernetes one worker per container is common, and you add containers. More workers help with CPU use, while an app that mostly waits is served well by async code in a few.",
      "The task runs in the same process after the response, so a restart or deployment ends it without a trace, and there are no retries by default. A heavy one also slows down other requests. Writing an audit note is fine. Charging a card, sending an invoice or converting a video belongs in a queue that stores the job.",
    ],
    t: [
      "With its predecessor WSGI, each worker thread handles one request at a time. With ASGI one worker can wait for hundreds of answers at once, and WebSockets become possible as well.",
      "Functions with a plain `def` run there automatically, 40 at a time by default. A blocking call within `async def`, such as `requests.get`, stops everybody, a very frequent mistake.",
      "Create the database pool and HTTP clients here once, and close them at the end. Creating them in every request wastes 20–50 ms each time.",
    ],
  },
};
