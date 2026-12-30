/* Lessons 11–13: keeping data. */
import { N } from '../../aws/content/helpers.js';

const SCAN = `SELECT * FROM users WHERE email = 'gus@x.com';

-- EXPLAIN ANALYZE says (shortened):
Seq Scan on users  (rows=1)
  Filter: (email = 'gus@x.com')
  Rows Removed by Filter: 999999`;

const INDEXED = `CREATE INDEX users_email_idx ON users (email);
SELECT * FROM users WHERE email = 'gus@x.com';

-- EXPLAIN ANALYZE says (shortened):
Index Scan using users_email_idx on users  (rows=1)
  Index Cond: (email = 'gus@x.com')`;

const NO_TX = `UPDATE accounts SET balance = balance - 100 WHERE id = 'ann';
-- 💥 the server crashes here
UPDATE accounts SET balance = balance + 100 WHERE id = 'bo';`;

const TX = `BEGIN;
  UPDATE accounts SET balance = balance - 100 WHERE id = 'ann';
  -- 💥 crash here? nothing has been committed
  UPDATE accounts SET balance = balance + 100 WHERE id = 'bo';
COMMIT;`;

const PRICE = `async function getPrice(id) {
  const cached = await cache.get('price:' + id);
  if (cached !== null) return Number(cached);

  const price = await db.price(id);
  await cache.set('price:' + id, price, { ttl: 60 });
  return price;
}

async function setPrice(id, price) {
  await db.updatePrice(id, price);
  await cache.del('price:' + id);
}`;

const REQUESTS = () => [N('r1', 0, 0, '📨', 'Request 1', ''), N('r2', 0, 1, '📨', 'Request 2', ''), N('r3', 0, 2, '📨', 'Request 3', '')];

const databases = {
  watch: [
    {
      title: 'One query, without and with an index',
      intro: 'A table of a million users. Find Gus by email.',
      modes: [
        {
          id: 'without', label: '🐌 Full scan', code: { title: 'query.sql', lang: 'sql', src: SCAN },
          scene: {
            nodes: [N('q', 0, 1, '🔎', 'Query', 'gus@x.com'), N('a', 1, 1, '📄', 'Rows 1–250k', ''), N('b', 2, 1, '📄', 'Next 250k', ''), N('c', 3, 1, '📄', 'Next 250k', ''), N('d', 3, 2, '📄', 'Last 250k', '')],
            steps: [
              { say: 'With no index the database has no idea where Gus is. It starts at the first row.', go: [['q', 'a', 'read', 'warn']], set: { a: 'hot' }, hl: [1] },
              { say: 'Then the next block, and the next, checking every email.', go: [['a', 'b', 'read', 'warn', 0], ['b', 'c', 'read', 'warn', 1]], set: { a: 'dim', b: 'dim', c: 'hot' }, hl: [4] },
              { say: 'It cannot even stop at the first match, because another row might match too.', go: [['c', 'd', 'read', 'warn']], set: { c: 'dim', d: 'hot' }, hl: [5] },
              { say: 'One row wanted, a million read. Ten times the data means ten times as slow.', set: { d: { s: 'warn', sub: 'Gus was here' } }, hl: [6] },
            ],
          },
        },
        {
          id: 'with', label: '⚡ With an index', code: { title: 'query.sql', lang: 'sql', src: INDEXED },
          scene: {
            nodes: [N('q', 0, 1, '🔎', 'Query', 'gus@x.com'), N('t', 1, 1, '🌳', 'Index: top', 'a to z'), N('l', 2, 1, '🍃', 'G branch', 'sorted emails'), N('r', 3, 1, '📄', 'Gus’s row', '')],
            steps: [
              { say: 'The index is a sorted tree of emails kept beside the table. Start at its top.', go: [['q', 't', 'gus?', 'info']], set: { t: 'hot' }, hl: [1, 2] },
              { say: '"gus" falls in the g branch. Everything else is skipped.', go: [['t', 'l', 'into g', 'info']], set: { t: 'ok', l: 'hot' }, hl: [5] },
              { say: 'The entry says exactly where the row is.', go: [['l', 'r', 'go there', 'ok']], set: { l: 'ok', r: 'ok' }, hl: [6] },
              { say: 'A handful of reads instead of a million. Writes pay for it: every insert must update the index too.', hl: [1] },
            ],
          },
        },
      ],
    },
    {
      title: 'Why apps keep a connection pool',
      modes: [
        {
          id: 'without', label: '🔌 New every time',
          scene: {
            nodes: [...REQUESTS(), N('db', 3, 1, '🗄️', 'Database', '')],
            steps: [
              { say: 'Each request opens its own connection: network handshake, sign-in, memory on the database.', go: [['r1', 'db', 'open', 'warn'], ['r2', 'db', 'open', 'warn'], ['r3', 'db', 'open', 'warn']], set: { db: { s: 'warn', sub: 'setting up' } } },
              { say: 'It runs one short query, then throws the connection away. Set-up can cost more than the query.', go: [['r1', 'db', 'query', 'info'], ['r2', 'db', 'query', 'info'], ['r3', 'db', 'query', 'info']] },
              { say: 'In a traffic spike thousands try at once, and the database answers "too many connections".', set: { db: { s: 'bad', sub: 'too many' }, r1: 'bad', r2: 'bad', r3: 'bad' } },
            ],
          },
        },
        {
          id: 'with', label: '♻️ Pool',
          scene: {
            nodes: [...REQUESTS(), N('p', 1.5, 1, '🎱', 'Pool', '2 connections'), N('db', 3, 1, '🗄️', 'Database', '')],
            steps: [
              { say: 'At start-up the app opens a few connections and keeps them.', go: [['p', 'db', 'open ×2', 'ok']], set: { p: 'ok' } },
              { say: 'A request borrows one, runs its query and hands it back.', go: [['r1', 'p', 'borrow', 'info', 0], ['p', 'db', 'query', 'info', 1], ['db', 'p', 'rows', 'ok', 2]] },
              { say: 'With both connections busy, a third request waits a moment instead of opening another.', go: [['r1', 'p', 'using', 'ok'], ['r2', 'p', 'using', 'ok'], ['r3', 'p', 'waits', 'warn']], set: { p: { s: 'hot', sub: 'both busy' }, r3: 'warn' } },
              { say: 'The database sees a small, steady number of connections however busy the app gets.', set: { p: { s: 'ok', sub: '2 connections' }, r3: '', db: 'ok' } },
            ],
          },
        },
      ],
    },
  ],
  more: [
    {
      h: 'Design tables so each fact lives once',
      code: {
        title: 'The same data, two designs', lang: 'text', src: `orders (poor: the email is copied into every order)
id | user_email  | total
 1 | ann@x.com   |   40
 2 | ann@x.com   |   15     <- she changes email: fix every row, miss one

users                     orders (better: one fact, one place)
id | email                id | user_id | total
 7 | ann@x.com             1 |    7    |   40
                           2 |    7    |   15`,
      },
      after: ['This is **normalisation**. Copying data on purpose for speed (denormalising) is fine once you know what keeps the copies in step.'],
    },
    {
      h: 'Which database for which need',
      table: {
        head: ['You need to…', 'Reach for', 'For example'],
        rows: [
          ['Join data, enforce rules, move money', 'Relational', 'PostgreSQL, MySQL'],
          ['Fetch one thing by key, very fast', 'Key-value', 'Redis, DynamoDB'],
          ['Store records whose shape varies', 'Document', 'MongoDB'],
          ['Search text and rank results', 'Search engine', 'OpenSearch, Elasticsearch'],
          ['Keep files', 'Object storage', 'S3'],
        ],
      },
      after: ['If unsure, start relational. It covers the most ground, and you can add the others for the jobs it does badly.'],
    },
    {
      h: 'The N+1 problem',
      code: {
        title: 'Fifty orders and their customers', lang: 'js', src: `// 1 query for the orders, then 1 more for each: 51 round trips
const orders = await db.query('SELECT * FROM orders LIMIT 50');
for (const o of orders) {
  o.user = await db.query('SELECT * FROM users WHERE id = $1', [o.user_id]);
}

// one round trip
await db.query(\`SELECT o.*, u.email
                FROM orders o JOIN users u ON u.id = o.user_id
                LIMIT 50\`);`,
      },
    },
  ],
  mistakes: [
    ['Building SQL by gluing strings', 'Input such as `\' OR 1=1 --` becomes part of the command (SQL injection). Pass values as parameters (`$1`, `?`).'],
    ['Indexing every column', 'Each index slows writes and takes space. Index what your queries actually filter, join and sort on.'],
    ['Listing without a `LIMIT`', 'Fine with ten rows, fatal with ten million. Page through results.'],
  ],
  asked: [
    ['When would you add an index, and when not?', 'Add one for a column that frequent queries filter, join or sort on, where it picks out a small share of rows. Skip it on tiny tables, on columns with few distinct values used alone, and where heavy writes matter more than those reads. Check with `EXPLAIN`.'],
    ['SQL or NoSQL?', 'Ask what queries you need. Relational gives joins, constraints and transactions across rows. A key-value or document store trades some of that for easy spreading over many machines and simple access by key. It is a choice per job, not a side to join.'],
    ['Primary key, foreign key and unique constraint?', 'A **primary key** identifies a row. A **foreign key** says this value must exist in another table. A **unique** constraint forbids duplicates, and is the reliable way to stop two sign-ups with one email.'],
  ],
  checks: [
    { q: 'There is an index on `(last_name, first_name)`. Which filter can use it well?', options: ['`first_name = ?`', '`last_name = ?`', '`upper(first_name) = ?`', 'None of them'], answer: 1, why: 'It is sorted by last name first, like a phone book. Knowing only the first name does not tell you where to look.' },
  ],
};

const transactions = {
  watch: [
    {
      title: 'The crash in the middle',
      intro: 'Move 100 from Ann to Bo, and pull the plug half-way.',
      modes: [
        {
          id: 'without', label: '💥 No transaction', code: { title: 'transfer.sql', lang: 'sql', src: NO_TX },
          scene: {
            nodes: [N('a', 0, 1, '🖥️', 'Your app', ''), N('db', 1.5, 1, '🗄️', 'Database', ''), N('ann', 3, 0, '👩', 'Ann', '500'), N('bo', 3, 2, '🧔', 'Bo', '200')],
            steps: [
              { say: 'The first statement runs, and is saved at once.', go: [['a', 'db', '−100 Ann', 'info', 0], ['db', 'ann', 'saved', 'ok', 1]], set: { ann: { sub: '400' } }, hl: [1] },
              { say: 'The server crashes before the second statement.', set: { a: { s: 'bad', sub: 'crashed' } }, hl: [2] },
              { say: 'Bo never receives it. 100 has vanished, and nothing in the database knows anything is wrong.', set: { ann: 'warn', bo: { s: 'bad', sub: 'still 200' } }, hl: [3] },
            ],
          },
        },
        {
          id: 'with', label: '🔁 Transaction', code: { title: 'transfer.sql', lang: 'sql', src: TX },
          scene: {
            nodes: [N('a', 0, 1, '🖥️', 'Your app', ''), N('db', 1.5, 1, '🗄️', 'Database', ''), N('ann', 3, 0, '👩', 'Ann', '500'), N('bo', 3, 2, '🧔', 'Bo', '200')],
            steps: [
              { say: 'BEGIN: changes from here on are provisional.', go: [['a', 'db', 'BEGIN', 'info']], hl: [1] },
              { say: 'Inside this transaction Ann has 400. Everyone else still sees 500.', go: [['a', 'db', '−100', 'info']], set: { ann: { s: 'warn', sub: '400, not final' } }, hl: [2] },
              { say: 'If the server dies now, the database throws the unfinished work away. Ann still has 500.', set: { a: { s: 'bad', sub: 'crashed' }, ann: { s: 'ok', sub: '500' } }, hl: [3] },
              { say: 'The app restarts and runs it all again. Both changes are made, still provisionally.', go: [['a', 'db', '+100 too', 'info']], set: { a: { s: '', sub: 'restarted' }, ann: { s: 'warn', sub: '400, not final' }, bo: { s: 'warn', sub: '300, not final' } }, hl: [2, 4] },
              { say: 'COMMIT: both become real, and visible to everyone, at the same instant.', go: [['a', 'db', 'COMMIT', 'ok', 0], ['db', 'ann', 'saved', 'ok', 1], ['db', 'bo', 'saved', 'ok', 1]], set: { ann: { s: 'ok', sub: '400' }, bo: { s: 'ok', sub: '300' } }, hl: [5] },
            ],
          },
        },
      ],
    },
  ],
  more: [
    {
      h: 'Isolation levels: what can still go wrong',
      table: {
        head: ['Level', 'You are protected from', 'What can still happen'],
        rows: [
          ['Read committed (PostgreSQL’s default)', 'Seeing uncommitted data', 'A row changes between two of your reads.'],
          ['Repeatable read (MySQL’s default)', 'The above, and rows changing under your reads', 'Two transactions decide from the same old picture and both act (write skew).'],
          ['Serializable', 'Behaves as if one ran at a time', 'Some are cancelled with an error; retry them.'],
        ],
      },
      after: ['The classic **lost update**: two requests read a stock of 5 and both write 4. A transaction alone may not stop it. Use an atomic `UPDATE … SET stock = stock - 1`, or lock the row with `SELECT … FOR UPDATE`.'],
    },
    {
      h: 'In application code: one connection, start to finish',
      code: {
        title: 'node-postgres', lang: 'js', src: `const client = await pool.connect();   // one connection for the whole transaction
try {
  await client.query('BEGIN');
  await client.query('UPDATE accounts SET balance = balance - $1 WHERE id = $2', [100, 'ann']);
  await client.query('UPDATE accounts SET balance = balance + $1 WHERE id = $2', [100, 'bo']);
  await client.query('COMMIT');
} catch (error) {
  await client.query('ROLLBACK');
  throw error;
} finally {
  client.release();
}`,
      },
      after: ['Calling `pool.query(\'BEGIN\')` is a common bug: each call may use a different connection, so there is no transaction at all.'],
    },
    {
      h: 'Keep the outside world outside',
      code: {
        title: 'The outbox', lang: 'sql', src: `BEGIN;
  INSERT INTO orders (id, user_id, total) VALUES (981, 7, 40);
  INSERT INTO outbox (event, order_id)    VALUES ('order_placed', 981);
COMMIT;
-- a separate worker reads the outbox and sends the email, retrying until it works`,
      },
      after: ['The order and the note to send an email are saved together or not at all. The email may be sent late, or rarely twice, but never for an order that does not exist.'],
    },
  ],
  mistakes: [
    ['Calling a slow service inside a transaction', 'Rows stay locked while you wait for someone else’s server.'],
    ['Believing a transaction prevents every race', 'It depends on the isolation level. Know yours.'],
    ['Not handling a cancelled transaction', 'Deadlocks and serialisation failures are normal under load. Catch them and retry the whole transaction.'],
  ],
  asked: [
    ['Explain ACID with a money transfer.', '**Atomic**: both the debit and the credit happen, or neither. **Consistent**: rules such as "no negative balance" still hold afterwards. **Isolated**: nobody sees the money gone from one and not yet in the other. **Durable**: once committed it survives a crash.'],
    ['How do you send an email only if the order was saved?', 'Write the order and an "email to send" row in the same transaction (the outbox). A worker sends it afterwards and marks it done, retrying on failure.'],
    ['What if the work spans two services?', 'No single transaction covers both. Use a saga: local transactions in order, each with a compensating action to undo it if a later step fails.'],
  ],
  checks: [
    { q: 'At read committed, two transactions both read `stock = 1`, then both write `stock = 0`. Did the transactions prevent the double sale?', options: ['Yes, transactions stop all races', 'No: use an atomic update or a row lock', 'Only on MySQL', 'Only with an index'], answer: 1, why: 'Each read was of committed data, which is all this level promises.' },
  ],
};

const state = {
  watch: [
    {
      title: 'The user who keeps being logged out',
      modes: [
        {
          id: 'without', label: '🧠 Kept in memory',
          scene: {
            nodes: [N('u', 0, 1, '👩', 'Ann', ''), N('lb', 1, 1, '⚖️', 'Load balancer', ''), N('a', 2, 0, '🖥️', 'Server 1', ''), N('b', 2, 2, '🖥️', 'Server 2', '')],
            steps: [
              { say: 'Ann logs in. Server 1 remembers her in its own memory.', go: [['u', 'lb', 'log in', 'info', 0], ['lb', 'a', 'log in', 'info', 1]], set: { a: { s: 'ok', sub: 'knows Ann' } } },
              { say: 'Her next click is sent to Server 2.', go: [['u', 'lb', 'my cart', 'info', 0], ['lb', 'b', 'my cart', 'info', 1]], set: { b: 'hot' } },
              { say: 'Server 2 has never heard of her: "please log in".', go: [['b', 'lb', 'who?', 'bad', 0], ['lb', 'u', 'log in', 'bad', 1]], set: { b: { s: 'bad', sub: 'no session' }, u: 'bad' } },
              { say: 'And when Server 1 restarts for a deploy, everyone it remembered is logged out.', set: { a: { s: 'bad', sub: 'restarted, empty' } } },
            ],
          },
        },
        {
          id: 'with', label: '🗄️ Shared store',
          scene: {
            nodes: [N('u', 0, 1, '👩', 'Ann', ''), N('lb', 1, 1, '⚖️', 'Load balancer', ''), N('a', 2, 0, '🖥️', 'Server 1', ''), N('b', 2, 2, '🖥️', 'Server 2', ''), N('s', 3, 1, '🗄️', 'Session store', 'shared')],
            steps: [
              { say: 'Server 1 checks her password and writes the session to a store both servers share.', go: [['u', 'lb', 'log in', 'info', 0], ['lb', 'a', 'log in', 'info', 1], ['a', 's', 'save', 'ok', 2]], set: { s: 'ok' } },
              { say: 'The next click reaches Server 2, which looks the session up.', go: [['u', 'lb', 'my cart', 'info', 0], ['lb', 'b', 'my cart', 'info', 1], ['b', 's', 'who?', 'info', 2], ['s', 'b', 'Ann', 'ok', 3]], set: { b: 'ok' } },
              { say: 'Server 1 can restart, be replaced or be joined by ten more. Nothing is lost.', set: { a: { s: 'off', sub: 'redeploying' } } },
              { say: 'The state did not vanish. It moved somewhere built to keep it, which must now be reliable.', set: { s: 'hot', a: { s: '', sub: '' } } },
            ],
          },
        },
      ],
    },
    {
      title: 'Cache: miss, hit, stale',
      modes: [
        {
          id: 'map', label: '🏷️ A price', code: { title: 'price.js', lang: 'js', src: PRICE },
          scene: {
            nodes: [N('a', 0.5, 1, '🖥️', 'App', ''), N('c', 2.5, 0, '⚡', 'Cache', 'empty'), N('db', 2.5, 2, '🗄️', 'Database', 'price: 10')],
            steps: [
              { say: 'First request: the cache has nothing. A miss.', go: [['a', 'c', 'get', 'info', 0], ['c', 'a', 'nothing', 'warn', 1]], hl: [2] },
              { say: 'So ask the database, and keep a copy for 60 seconds.', go: [['a', 'db', 'select', 'info', 0], ['db', 'a', '10', 'ok', 1], ['a', 'c', 'set 10', 'ok', 2]], set: { c: { s: 'ok', sub: 'price: 10' } }, hl: [5, 6] },
              { say: 'Next request: a hit. The database is not touched.', go: [['a', 'c', 'get', 'info', 0], ['c', 'a', '10', 'ok', 1]], set: { db: 'dim' }, hl: [2, 3] },
              { say: 'The price changes to 12. The copy still says 10: it is stale.', go: [['a', 'db', 'update 12', 'info']], set: { db: { s: 'ok', sub: 'price: 12' }, c: { s: 'bad', sub: 'still 10' } }, hl: [11] },
              { say: 'So delete the copy when the original changes. The next read misses and fetches 12.', go: [['a', 'c', 'delete', 'warn']], set: { c: { s: '', sub: 'empty' } }, hl: [12] },
            ],
          },
        },
      ],
    },
  ],
  more: [
    {
      h: 'Ways to keep a cache in step',
      table: {
        head: ['Strategy', 'How it works', 'Watch out for'],
        rows: [
          ['Cache-aside', 'Read the cache; on a miss read the database and fill it', 'Delete on change, or readers see old data.'],
          ['Write-through', 'Write cache and database together', 'Slower writes; caches things nobody reads.'],
          ['Write-behind', 'Write the cache, save to the database later', 'Data is lost if the cache dies first.'],
          ['Expiry only', 'Copies simply run out after their TTL', 'Stale for up to that long.'],
        ],
      },
      after: ['A **stampede** happens when a popular entry expires and a thousand requests miss at once, all hitting the database. Let one request rebuild it while the others wait or get the old value, and vary TTLs a little so they do not all expire together.'],
    },
    {
      h: 'Two ways to keep people logged in',
      table: {
        head: ['', 'Session id in a cookie', 'Signed token (such as a JWT)'],
        rows: [
          ['The server stores', 'A session record', 'Nothing'],
          ['On each request', 'Looks the record up', 'Checks the signature and expiry'],
          ['Logging someone out now', 'Delete the record', 'Hard before expiry, so keep lifetimes short'],
        ],
      },
    },
  ],
  mistakes: [
    ['Caching one person’s data under a shared key', 'The next person is served it. Put the user id in the key, or do not cache it.'],
    ['A cache entry with no expiry', 'One missed deletion and the wrong value stays for ever.'],
    ['Saving uploads to the server’s own disk', 'The next request may reach a server that does not have the file. Use object storage.'],
  ],
  asked: [
    ['What makes a service stateless, and why want it?', 'It keeps nothing between requests in its own memory or disk that another copy would need. Then any copy can serve any request, so you can add, remove and redeploy freely.'],
    ['How do you invalidate a cache?', 'Delete the entry when the source changes, keep a TTL as a safety net, and decide how stale each kind of data may be. A price at checkout: not at all. A follower count: a minute is fine.'],
    ['What is a cache stampede?', 'Many requests missing the same expired entry at once and all going to the database. Prevent it with a single rebuild lock, serving the old value while refreshing, and slightly random TTLs.'],
  ],
  checks: [
    { q: 'You cache the reply of `/me` under the key `profile`. What goes wrong?', options: ['Nothing', 'One user is shown another user’s profile', 'The TTL stops working', 'The database fills up'], answer: 1, why: 'The key says nothing about who asked, so the first person’s profile is served to everyone.' },
  ],
};

export default { databases, transactions, state };
