/* Real-time questions, sixth batch: databases. */
export const DATA6 = [
  {
    id: 'table-bloat-vacuum', icon: '🎈', short: 'A table of 200 GB with 20 GB of data',
    q: 'A PostgreSQL table holds about 20 GB of real data, but takes up 200 GB on disk, and gets slower every week. Nobody has added much data. What is going on?',
    testing: 'Whether you know what an UPDATE really does in PostgreSQL, and who **cleans up afterwards**.',
    say: "In PostgreSQL, an update does not overwrite the row. It writes a new version and leaves the old one behind, because other transactions may still need it. A background process, autovacuum, later marks the old versions as free space. If the table grows without new data, this cleaning is not keeping up or is not allowed to. So I first look for something that blocks it: very often a transaction that has been open for hours, or a forgotten replication slot. As long as that exists, no newer dead row can be removed, in the whole database. Then I set autovacuum to run more often on this one table. The space already lost I get back with `pg_repack`, since `VACUUM FULL` would lock the table completely.",
    plain: 'In this office, nobody corrects a form. They fill in a new one and leave the old one in the folder. A cleaner removes the old ones at night. But someone has written “I am still reading, please touch nothing” on the door and gone on holiday. The folders burst.',
    deep: [
      { t: 'Why old versions exist', d: 'This is called MVCC. Readers see the state from the beginning of their transaction, and never wait for writers. The price is the rubbish that is left behind.' },
      { t: 'What blocks the cleaning', d: 'Transactions with status `idle in transaction`, very long reports, abandoned replication slots and forgotten prepared transactions. Vacuum runs, but reports “dead rows cannot be removed yet”.' },
      { t: 'The default is too slow for large tables', d: 'Autovacuum starts when about 20% of the rows are dead. With 500 million rows, that is 100 million dead ones. For such a table, I set it to 1%.' },
      { t: 'VACUUM or VACUUM FULL', d: 'The normal one makes space reusable *inside* the table and disturbs nobody. `FULL` rewrites the table and gives the space back to the disk, but blocks even reading until it is done.' },
      { t: 'Prevent it', d: 'Set `idle_in_transaction_session_timeout`, update only what has really changed, and do not index columns that change constantly.' },
    ],
    code: { title: 'Find the dead rows, and who protects them', lang: 'sql', src: `-- Which tables have the most dead rows, and when were they last cleaned?
SELECT relname, n_live_tup, n_dead_tup, last_autovacuum
FROM pg_stat_user_tables ORDER BY n_dead_tup DESC LIMIT 10;

-- Who has had a transaction open for a long time?
SELECT pid, usename, state, now() - xact_start AS open_for, left(query, 60) AS last_query
FROM pg_stat_activity
WHERE xact_start < now() - interval '5 minutes' ORDER BY xact_start;

-- Is a forgotten replication slot holding on to old rows?
SELECT slot_name, active, xmin, catalog_xmin FROM pg_replication_slots;

-- Clean this one table earlier: at 1% dead rows instead of 20%
ALTER TABLE orders SET (autovacuum_vacuum_scale_factor = 0.01);

-- Close connections that keep a transaction open without doing anything
ALTER ROLE app SET idle_in_transaction_session_timeout = '30s';` },
    weak: '“I run VACUUM FULL right away.” The table is then locked for a long time, in the middle of the day. And if the old transaction is still open, it does not even help much.',
    strong: 'You explain the old versions, look for **what blocks the cleaning**, and get the space back without a lock.',
    follow: [
      { q: 'How does a transaction stay open for hours by accident?', a: 'Typically, the code opens one, then calls another company’s API and waits. Or an error skips the rollback, and the connection goes back into the pool like that. Or a colleague has typed `BEGIN` in their database tool and gone to lunch.' },
      { q: 'What happens if vacuum never runs?', a: 'It is not only about space. PostgreSQL numbers transactions with 32 bits, and vacuum also “freezes” old rows so that the numbers can be reused. If that is missing for too long, the database refuses new writes to protect the data. There are loud warnings in the log long before.' },
    ],
  },
  {
    id: 'write-skew-last-admin', icon: '👥', short: 'Two admins remove each other',
    q: 'Rule: every company must have at least one admin. The code counts the admins in a transaction, and only then removes one. Nevertheless, there is a company with no admin at all. How is that possible?',
    testing: 'Whether you know that a transaction does **not automatically protect a rule** that covers several rows.',
    say: "Two admins clicked at the same time, each removing the other. Both transactions counted two admins, and both were right at that moment. Then each changed a *different* row. So there was no conflict for the database to notice, and both succeeded. This is called write skew. Under the default level, Read Committed, and even under Repeatable Read, it is allowed. I have two good solutions. Either both have to pass through the same point: I lock the row of the company first with `FOR UPDATE`, and then count. The second waits, counts again, and sees only one admin. Or I use the level Serializable. Then the database notices it by itself and cancels one, but my code has to be able to repeat the transaction.",
    plain: 'Two guards look at the board: “Two on duty.” Each thinks “then I can go home”, and wipes out their own name. Neither did anything wrong, and now the gate is empty. With one key for the board, the second would have to wait and would then read “one on duty”.',
    deep: [
      { t: 'Why FOR UPDATE on the admins can be enough', d: 'If both lock *all* admin rows before counting, they do get in each other’s way. But in other cases there is no row yet that you could lock, such as “no overlapping booking”. So a fixed parent row is the safer habit.' },
      { t: 'The levels', d: '**Read Committed**: each statement sees the newest state. **Repeatable Read**: the whole transaction sees one snapshot. **Serializable**: the result is as if they had run one after the other.' },
      { t: 'Serializable needs repetition', d: 'Error `40001` is not a fault but a request to try again. If only one of several transactions runs as Serializable, it does not protect. All the ones involved have to.' },
      { t: 'Where the pattern appears', d: 'Doctors on duty, overlapping room bookings, an account limit across several accounts, “at most 5 projects in the free plan”.' },
      { t: 'If possible, a constraint', d: 'For time ranges, PostgreSQL has `EXCLUDE` constraints. A rule inside the database also applies to the script that somebody runs by hand at night.' },
    ],
    code: { title: 'One common lock for the rule', lang: 'sql', src: `BEGIN;
-- Everyone who changes admins has to get past this row
SELECT id FROM companies WHERE id = 7 FOR UPDATE;

UPDATE members SET role = 'member'
WHERE company_id = 7 AND user_id = 42 AND role = 'admin'
  AND (SELECT count(*) FROM members
       WHERE company_id = 7 AND role = 'admin') > 1
RETURNING user_id;              -- no row: this was the last admin, show a clear message
COMMIT;

-- The other way: the database notices the conflict itself.
-- One of the two then gets error 40001 and has to be repeated.
BEGIN ISOLATION LEVEL SERIALIZABLE;
SELECT count(*) FROM members WHERE company_id = 7 AND role = 'admin';
UPDATE members SET role = 'member' WHERE company_id = 7 AND user_id = 42;
COMMIT;` },
    weak: '“It is in a transaction, so it is safe.” The transaction guarantees all or nothing. It does not guarantee that nobody else is counting at the same time.',
    strong: 'You play through **both processes step by step**, name write skew, and give both solutions with their price.',
    follow: [
      { q: 'Why do you not use Serializable everywhere?', a: 'You can, and for small systems it is a sensible choice. But under load there are more cancelled transactions, and *every* place needs a clean repetition. Many teams stay with Read Committed and lock deliberately at the few important places.' },
      { q: 'How would you test this?', a: 'With two real connections in the test: A counts, B counts, A changes, B changes, both commit. With a normal test that runs one after the other, the bug never appears. I keep the test, because the lock looks unnecessary to the next person.' },
    ],
  },
  {
    id: 'uuid-slow-inserts', icon: '🎲', short: 'Inserts get slower as the table grows',
    q: 'You use random UUIDs as primary keys. At 10 million rows everything was fast. At 800 million, inserts are slow and the disk is constantly busy. Would you have chosen differently?',
    testing: 'Whether you understand how an index lies **on disk**, and can weigh up the types of IDs calmly.',
    say: "The index of the primary key is sorted. With ascending numbers, a new entry always goes to the end, and this one page is in memory. A random UUID goes to a random place. As long as the whole index fits in memory, nobody notices. When it no longer does, almost every insert first has to read a page from the disk. That is the point we have reached. I would keep UUIDs if clients or several services create IDs, but use version 7: it begins with the time, so new IDs lie next to each other again. PostgreSQL 18 has `uuidv7()` built in, and before that, the application creates them. I can switch without changing old rows, because both have the same type.",
    plain: 'You file letters in a cabinet. By date, you always put the new one at the back, and that drawer stays open. By a random number, you run to a different drawer for each letter. With one cabinet that is fine. With a whole basement, you only run.',
    deep: [
      { t: 'It is about memory', d: 'The rule is not “UUIDs are slow”. It is: random access is slow as soon as the index is larger than the memory. That is why it only shows up late.' },
      { t: 'More to write', d: 'Random pages are touched all over the place. After each checkpoint, PostgreSQL writes the whole page to the log on the first change. So the log grows several times faster, and backups and replicas suffer too.' },
      { t: 'Size', d: '`bigint` has 8 bytes, `uuid` has 16, and a UUID as text has 36. The key is repeated in every foreign key and every index. Never store it as text.' },
      { t: 'What v7 reveals', d: 'The creation time can be read from it. For an order that is no problem. For a password reset link or something similar, use a random token anyway, and never an ID.' },
      { t: 'In MySQL it is worse', d: 'InnoDB stores the whole row sorted by primary key. A random key there scatters not only the index, but the data itself.' },
    ],
    table: { head: ['', 'bigint', 'UUID v4', 'UUID v7'], rows: [
      ['Size', '8 bytes', '16 bytes', '16 bytes'],
      ['New entries', 'At the end', 'Anywhere', 'Almost at the end'],
      ['Created without the database', 'No', 'Yes', 'Yes'],
      ['Reveals', 'How many there are', 'Nothing', 'When it was created'],
      ['Good for', 'Internal tables', 'Values nobody may guess the age of', 'Large tables with distributed creation'],
    ] },
    code: { title: 'Change the default, leave old rows alone', lang: 'sql', src: `-- Is the index still in memory? Compare its size with shared_buffers and the RAM
SELECT pg_size_pretty(pg_relation_size('orders_pkey')) AS index_size,
       current_setting('shared_buffers') AS buffers;

-- PostgreSQL 18 and later. Only new rows get the new version, no migration needed
ALTER TABLE orders ALTER COLUMN id SET DEFAULT uuidv7();` },
    weak: '“UUIDs are bad, always use auto-increment.” Then you can no longer create IDs in the client, and everyone sees from order 1043 how many orders you have.',
    strong: 'You explain it with **sorted index and memory**, and suggest a change that needs no migration.',
    follow: [
      { q: 'You have bigint inside, but do not want customers to see it. What do you do?', a: 'I keep `bigint` as the primary key and for all joins, and add a `public_id` column with a UUID and a unique index for the outside. It costs one more index, but inside everything stays small and fast.' },
      { q: 'An ID that nobody can guess: does that replace the permission check?', a: 'No. IDs appear in logs, links, screenshots and emails. The query must always check whether this order belongs to this user. An ID that is difficult to guess is only a second layer.' },
    ],
  },
  {
    id: 'slow-for-one-customer', icon: '🎯', short: 'Fast for everyone, 30 seconds for one customer',
    q: 'The same query takes 5 milliseconds for almost every customer. For one, it takes 30 seconds. Same code, same index. How do you explain this?',
    testing: 'Whether you know that the database chooses a plan **based on estimates**, and how to check one.',
    say: "The database chooses a new way for each query, based on statistics about the data. With this customer, the choice is wrong. A classic is “the newest 20 orders of this customer”. The database can read along the date index from new to old, and stop as soon as it has found 20. For an active customer, that is brilliant. But if this one has not ordered for two years, it goes through hundreds of millions of rows of others first. So I run `EXPLAIN (ANALYZE, BUFFERS)` with exactly this customer’s ID and compare the estimated with the real number of rows. The fix here is a combined index on customer and date. It fits every customer, so there is nothing left for the database to guess.",
    plain: 'You look for the last 20 letters from one sender, and start at the top of the pile. For someone who writes daily, you are done at once. For someone who last wrote two years ago, you go through the whole pile. A folder for each sender, sorted by date, is equally fast for both.',
    deep: [
      { t: 'The LIMIT trap', d: 'With `ORDER BY … LIMIT 20`, the planner assumes that the matches are evenly spread. If they are all at the far end, its calculation is wrong by a factor of thousands.' },
      { t: 'The opposite case', d: 'One huge customer has 40% of all rows. The index that helps the small ones is then slower than reading the whole table.' },
      { t: 'Prepared statements', d: 'After five runs, PostgreSQL may switch to a general plan that is the same for all values. Then it is suddenly slow only in the application, and fast in your database tool. `plan_cache_mode = force_custom_plan` helps with such a query.' },
      { t: 'Old statistics', d: 'After a large import, the planner still knows the old world. `ANALYZE orders;` takes seconds and sometimes solves the whole problem.' },
      { t: 'Catch it when it happens', d: 'The `auto_explain` extension writes the plan of slow queries to the log, with the real one from production, and not the one you recreate afterwards.' },
    ],
    code: { title: 'Compare the estimate with reality, then fix the index', lang: 'sql', src: `-- Always with the ID of the affected customer, not with your own
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, created_at, total_cents FROM orders
WHERE customer_id = 4711
ORDER BY created_at DESC LIMIT 20;
-- Warning sign: "Rows Removed by Filter: 180000000" on an index scan over created_at

-- One index that finds the customer AND already has the right order
CREATE INDEX CONCURRENTLY orders_customer_created
  ON orders (customer_id, created_at DESC);

ANALYZE orders;` },
    weak: '“I tried it, and for me it was fast.” Yes, with your test customer. The question is only about the one where it is slow.',
    strong: 'You test **with exactly this value**, read estimate against reality, and choose an index that suits everyone.',
    follow: [
      { q: 'Can you force PostgreSQL to use an index?', a: 'Not directly, as there are no built-in hints. For testing I can set `enable_seqscan = off` in my session, to see whether the other plan would really be better. In production I repair the cause: index, statistics or the query itself.' },
      { q: 'Why CONCURRENTLY?', a: 'A normal `CREATE INDEX` blocks all writes on the table until it is ready. With `CONCURRENTLY`, it takes longer but nobody has to wait. If it breaks off, an invalid index is left behind, and I have to delete it and start again. And it cannot run inside a transaction, which many migration tools use by default.' },
    ],
  },
  {
    id: 'delete-500-million-rows', icon: '🪓', short: 'Delete 500 million old rows',
    q: 'The table with log events has 2 billion rows. Everything older than 90 days, about 500 million, has to go. Someone starts one DELETE. After 6 hours they cancel it. What happened, and how do you do it properly?',
    testing: 'Whether you know that deleting is **expensive work**, and that good planning makes it free.',
    say: "One huge DELETE is a single transaction. It writes every deleted row to the log, slows down replicas and prevents cleaning in the entire database. And after the cancellation, all of it was for nothing: nothing is deleted, but the dead work remains. For now, I delete in small blocks, say 10,000 rows, each with its own commit and a short pause. If I stop, what is done stays done. But the real solution is a different design. If data always expires by age, I partition the table by day or month. Then I do not delete rows, I remove a whole partition. That takes milliseconds, regardless of whether it holds a thousand rows or a hundred million, and gives the disk space back at once.",
    plain: 'You have written your diary in one thick book and now want to remove the year 2019. You cross out line by line, for days, and the book does not get thinner. If you had used one booklet per month, you would take twelve booklets from the shelf.',
    deep: [
      { t: 'Small blocks', d: 'Find the IDs with an index, delete them, commit, pause briefly. Watch the delay of the replicas, and pause longer if it grows.' },
      { t: 'Deleting does not free up disk space', d: 'The space is reused inside the table, but the file does not get smaller. If that is the goal, you need `pg_repack` afterwards.' },
      { t: 'If you delete more than you keep', d: 'Copy the rows you need into a new table and swap the names. That is often faster than deleting. New writes in the meantime have to be caught as well.' },
      { t: 'What partitions cost', d: 'The partition key has to be part of every unique key. Queries without a date look into all partitions. And someone has to create new ones in time, for example `pg_partman`.' },
      { t: 'Foreign keys', d: 'If another table refers to this one without an index on the foreign key, each deleted row causes a search through that whole table. This is a frequent reason why a DELETE “hangs”.' },
    ],
    code: { title: 'Now in blocks, later as partitions', lang: 'sql', src: `-- Now: repeat this until it reports "DELETE 0", with a pause in between
DELETE FROM events
WHERE id IN (
  SELECT id FROM events
  WHERE created_at < now() - interval '90 days'
  ORDER BY created_at LIMIT 10000
);

-- Later: one partition per month
CREATE TABLE events_p (
  id         bigint GENERATED ALWAYS AS IDENTITY,
  created_at timestamptz NOT NULL,
  payload    jsonb,
  PRIMARY KEY (id, created_at)          -- the date has to be part of it
) PARTITION BY RANGE (created_at);

CREATE TABLE events_2026_08 PARTITION OF events_p
  FOR VALUES FROM ('2026-08-01') TO ('2026-09-01');
CREATE TABLE events_2026_09 PARTITION OF events_p
  FOR VALUES FROM ('2026-09-01') TO ('2026-10-01');

-- Deleting a whole month: milliseconds
ALTER TABLE events_p DETACH PARTITION events_2026_08;   -- archive it first, if you want
DROP TABLE events_2026_08;` },
    weak: '“I start it on Sunday night, then it does not disturb anyone.” If it is not finished by Monday morning, you have to decide: let it go on, or lose everything.',
    strong: 'Blocks with commits for today, **partitions for the future**, and an eye on the replicas.',
    follow: [
      { q: 'How do you turn a running table with 2 billion rows into a partitioned one?', a: 'I create the partitioned table beside it and let the application write to both. Then I copy the last 90 days in blocks, compare, and switch over. I do not copy the old data at all, as it was supposed to be deleted anyway.' },
      { q: 'Do events like that belong in PostgreSQL at all?', a: 'For a few million a day, gladly, since then there is only one system. For billions that are almost only counted and filtered, a column database is cheaper, or files in S3 with a lifecycle rule that deletes them automatically.' },
    ],
  },
  {
    id: 'redis-memory-full', icon: '🫙', short: 'Redis is full, and everyone is logged out',
    q: 'One Redis holds the page cache, the user sessions and the job queue. After a marketing campaign, thousands of users are suddenly logged out, and some jobs have disappeared. There is no error in the log. What happened?',
    testing: 'Whether you know that a cache is **allowed to forget**, and other data is not.',
    say: "I suspect that the memory was full. Then the setting `maxmemory-policy` decides. With `allkeys-lru`, Redis throws out whatever has not been used for a long time, without an error, because that is what a cache is for. But sessions and jobs are in the same instance, and it does not know that these are important. The campaign filled the page cache and pushed them out. So I confirm it with the counter `evicted_keys`. Then I separate them: one Redis for the cache that may forget, one for sessions and jobs with `noeviction`, which returns an error instead of losing anything silently. And every cache key gets an expiry time. The last question is whether jobs that must not be lost belong in Redis at all.",
    plain: 'One fridge for the whole flat-share, and a rule: if it is full, the oldest thing gets thrown away. That is fine for leftovers. But someone keeps their insulin in it. You do not need a better rule for the fridge. You need a second one.',
    deep: [
      { t: 'The most important policies', d: '`noeviction`: writing fails with an error. `allkeys-lru` / `allkeys-lfu`: throws out what is used least. `volatile-lru`: only keys with an expiry time.' },
      { t: 'Separate databases are not enough', d: 'Redis has numbered databases (`SELECT 1`), but they share the memory and the policy. You need two instances.' },
      { t: 'What takes up the space?', d: '`redis-cli --bigkeys` finds the largest keys. Often it is lists that nobody shortens, or keys with a user or date in the name and without an expiry.' },
      { t: 'Never use KEYS in production', d: 'Redis works through commands one after another. `KEYS *` with 50 million keys stops everything for seconds. `SCAN` does it in small steps.' },
      { t: 'What survives a restart?', d: 'Without persistence, nothing. With RDB snapshots, minutes are missing. With AOF and `everysec`, about one second.' },
    ],
    code: { title: 'Confirm it, then separate by importance', lang: 'bash', src: `# Was something thrown out? Which policy applies?
redis-cli info stats  | grep evicted_keys
redis-cli info memory | grep -E 'used_memory_human|maxmemory_human|maxmemory_policy'

# What needs the space? Works in small steps and does not block
redis-cli --bigkeys

# Instance 1, cache: may forget, needs no backup
redis-server --port 6379 --maxmemory 4gb --maxmemory-policy allkeys-lfu --save '' --daemonize yes

# Instance 2, sessions and jobs: an error is better than silent loss
redis-server --port 6380 --maxmemory 2gb --maxmemory-policy noeviction --appendonly yes --daemonize yes` },
    weak: '“We take the next larger Redis.” Until the next campaign. Your sessions are still in the same bin as the rubbish.',
    strong: 'You ask for each kind of data: **may it disappear?** And you separate by the answer.',
    follow: [
      { q: 'What should happen if the cache Redis fails completely?', a: 'The application must continue, only more slowly: short timeout, catch the error, ask the database. But if everyone does that at once, the database may collapse. So I limit how many requests may go through at the same time, and test it before it happens.' },
      { q: 'With noeviction, writing now fails. Is that better?', a: 'Yes, because it is visible. An alarm at 80% memory warns me in advance, and if it does happen, new logins fail with an error that I see. Silent loss is noticed by customers first, and nobody can reconstruct it.' },
    ],
  },
  {
    id: 'revenue-times-three', icon: '🧮', short: 'The revenue report is three times too high',
    q: 'The report has shown the right revenue for a year. Then someone added the payments and the items to the query with two JOINs. Now the total is much too high. Why, and how do you write it correctly?',
    testing: 'Whether you can see in your mind **how many rows** a JOIN produces. Wrong numbers are worse than slow ones.',
    say: "Each JOIN repeats the order for every match. An order with three items and two payments becomes six rows, and the total is counted six times. SUM does not know that it is the same order. `DISTINCT` in the sum looks like a fix, but is a new mistake: two different orders with the same amount are then counted once. The rule is: summarise first, then join. So I calculate the items per order in one step, the payments per order in a second, and each gives exactly one row per order. Then the JOIN cannot multiply anything. If I only want to know *whether* a payment exists, I use `EXISTS`. And I add a check that compares the total with the simple sum from the orders table.",
    plain: 'You write every guest on a list, once for each dish they ate, and once more for each drink. Then you count the lines and believe that 60 people were there. There were 10. Count the dishes per guest first, and then give each guest exactly one line.',
    deep: [
      { t: 'Think in rows', d: 'Before each JOIN, ask: how many matches can there be for *one* row? If the answer is “several”, every sum over the left table is in danger.' },
      { t: 'It hides well', d: 'With orders that have one item and one payment, everything is right. The error grows with the data. That is why a test with two items and two payments is worth more than one with a thousand simple orders.' },
      { t: 'The opposite mistake', d: 'An `INNER JOIN` drops orders without a payment. Then the total is too *low*. And a condition on the right table in the `WHERE` turns a `LEFT JOIN` into an inner one without anyone noticing.' },
      { t: 'NULL', d: '`sum()` over nothing is `NULL` and not 0, and `100 - NULL` is `NULL`. So use `coalesce(…, 0)`. And `NOT IN` with a `NULL` in the list returns nothing at all.' },
    ],
    code: { title: 'Summarise first, then join', lang: 'sql', src: `-- Wrong: 3 items x 2 payments = the order appears 6 times
SELECT sum(o.total_cents) FROM orders o
JOIN order_items i ON i.order_id = o.id
JOIN payments p    ON p.order_id = o.id;

-- Right: each part has exactly one row per order before it is joined
WITH items AS (
  SELECT order_id, sum(quantity) AS pieces FROM order_items GROUP BY order_id
), paid AS (
  SELECT order_id, sum(amount_cents) AS paid_cents FROM payments GROUP BY order_id
)
SELECT sum(o.total_cents)                                  AS revenue_cents,
       sum(coalesce(i.pieces, 0))                          AS pieces,
       sum(o.total_cents - coalesce(p.paid_cents, 0))      AS still_open_cents
FROM orders o
LEFT JOIN items i ON i.order_id = o.id
LEFT JOIN paid  p ON p.order_id = o.id;` },
    weak: '“I write SUM(DISTINCT total).” Then two customers who both paid 499 count as one. The number is now wrong in the other direction, and looks believable.',
    strong: 'You name the **number of rows per JOIN**, summarise first, and add a check against a simple total.',
    follow: [
      { q: 'How would you have noticed this error earlier?', a: 'With an automatic check that compares the report with `SELECT sum(total_cents) FROM orders` and raises an alarm if there is a difference. For such queries I also write a small test with one order, three items and two payments, where I know the result by heart.' },
      { q: 'Management has made decisions based on the wrong report. What do you do?', a: 'I tell them the same day: since when, how large the error is, and which reports are affected. I send the corrected numbers along. That is unpleasant, but if they find it themselves later, they will never trust a report again.' },
    ],
  },
  {
    id: 'who-changed-the-price', icon: '🕵️', short: 'Who changed this price, and when?',
    q: 'A product costs 4.99 instead of 499. The customer service team asks: who changed this, when, and what was there before? Your table contains only the current value. How do you build it so that you can answer next time?',
    testing: 'Whether you think of **history as part of the data**, and know what each way really records.',
    say: "Today, I can only search in the application log and in backups. For the future I want a history table: which row, old value, new value, who, when. The question is who writes it. If the application does, it knows the reason, but every script and every colleague with database access bypasses it. A trigger in the database catches everything, but knows only the database user, which is the same for the entire application. So I combine them: the trigger writes, and the application tells the database at the start of the transaction who is logged in. The history can only be extended, never changed. And for something like prices or accounts I would go one step further, and store the changes as rows of their own right from the beginning.",
    plain: 'On a whiteboard you see only what is written there now. In a cash book, nobody erases anything: every change is a new line with a date and a signature. If there is an argument about money, you want the cash book.',
    deep: [
      { t: 'An “updated_at” is not enough', d: 'It tells you that something happened, and only the last time. The old value and the person are missing.' },
      { t: 'Who, although everyone uses one database user?', d: '`set_config(\'app.user_id\', \'42\', true)` applies only in this transaction, and the trigger can read it. With a connection pool, `true` is essential, or the next request inherits the name.' },
      { t: 'Protect it', d: 'The application gets only `INSERT` and `SELECT` on the history. Someone who changes a price must not be able to remove the trace.' },
      { t: 'It grows', d: 'Store only the changed fields, partition by month, and decide how long it is kept. And watch out: personal data in the history also has to be deleted on request.' },
      { t: 'If the history is the truth', d: 'For prices: a table with `valid_from`. Then you can also answer “what did it cost on 3 March?” and enter a price for next month. For accounts: bookings instead of a balance.' },
    ],
    code: { title: 'A trigger that knows the user', lang: 'sql', src: `CREATE TABLE product_history (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  product_id bigint      NOT NULL,
  changed_at timestamptz NOT NULL DEFAULT now(),
  changed_by text        NOT NULL,
  old_row    jsonb,
  new_row    jsonb
);

CREATE FUNCTION log_product_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO product_history (product_id, changed_by, old_row, new_row)
  VALUES (
    coalesce(NEW.id, OLD.id),
    -- the logged-in person, or the database user if someone works by hand
    coalesce(nullif(current_setting('app.user_id', true), ''), 'db:' || session_user),
    to_jsonb(OLD), to_jsonb(NEW)
  );
  RETURN NULL;                       -- ignored in an AFTER trigger
END $$;

CREATE TRIGGER product_history_trg
AFTER INSERT OR UPDATE OR DELETE ON products
FOR EACH ROW EXECUTE FUNCTION log_product_change();

-- In the application, at the start of each writing transaction:
BEGIN;
SELECT set_config('app.user_id', '42', true);   -- true: only for this transaction
UPDATE products SET price_cents = 49900 WHERE id = 1;
COMMIT;` },
    weak: '“That is in the logs.” They are deleted after 14 days, and contain “PUT /products/1 200”, but not the old price.',
    strong: 'You separate **who, when, old, new**, catch changes made by hand too, and protect the history itself.',
    follow: [
      { q: 'And how do you prevent the wrong price in the first place?', a: 'With a check: if the price changes by more than 50%, the page asks again or a second person has to confirm. In the database, a `CHECK` that the price is above zero. A history explains a mistake, but it does not prevent one.' },
      { q: 'Is this event sourcing?', a: 'No. Here the current row is the truth, and the history is a by-product. With event sourcing, the events are the truth, and the current state is calculated from them. That is powerful, but it changes the whole application. For “who changed the price”, it would be much too much.' },
    ],
  },
];
