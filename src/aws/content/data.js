import { N, Z, docs } from './helpers.js';

export const DATA = [
  {
    id: 'rds', cat: 'data', icon: '🗄️', name: 'RDS', full: 'Relational Database Service',
    tagline: 'A managed SQL database: AWS does the chores.',
    why: 'Running your own database means patching, backups and 3 a.m. failovers. RDS automates them so you can focus on your data.',
    analogy: 'Renting a serviced apartment: you live in it, someone else fixes the plumbing.',
    without: {
      nodes: [N('app', 0, 1, '🖥️', 'App', ''), N('db', 1.8, 1, '🗄️', 'DB on a server', 'you manage it'), N('you', 1.8, 0, '🧑‍🔧', 'You', 'patch + back up'), N('disk', 3, 1, '💾', 'Backups', 'last: 3 weeks ago')],
      steps: [
        { say: 'You install a database on a server. Patches, upgrades and backups are now your job.', go: [['app', 'db', 'SQL', 'info'], ['you', 'db', 'patching…', 'warn']] },
        { say: 'Busy weeks pass. The backup script silently stops working.', go: [['db', 'disk', 'backup', 'block']], set: { disk: 'warn' } },
        { say: 'The server fails. The app is down until you rebuild the database by hand.', go: [['app', 'db', 'SQL', 'block']], set: { db: { s: 'bad', sub: 'dead' }, app: 'bad', you: { s: 'hot', sub: 'woken at 3 a.m.' } } },
        { say: 'You restore the old backup and lose three weeks of orders.', go: [['disk', 'db', 'old data', 'bad']], set: { disk: { s: 'bad', sub: '3 weeks lost' } } },
      ],
    },
    with: {
      zones: [Z(1.8, 0, 1.8, 0, 'Zone A', 'az', { px: 82, bottom: 44 }), Z(1.8, 2, 1.8, 2, 'Zone B', 'az', { px: 82 })],
      nodes: [N('app', 0, 1, '🖥️', 'App', 'one DB address'), N('p', 1.8, 0, '🗄️', 'Primary', 'RDS'), N('s', 1.8, 2, '🗄️', 'Standby', 'Multi-AZ'), N('bk', 3, 0, '💾', 'Backups', 'automated'), N('rr', 3, 1, '📖', 'Read replica', 'for reports')],
      steps: [
        { say: 'Your app writes to the primary. With Multi-AZ, every write is also copied to a standby in another zone.', go: [['app', 'p', 'write', 'info', 0], ['p', 's', 'sync copy', 'key', 1]], set: { p: 'ok', s: 'ok' } },
        { say: 'RDS takes automated backups, so you can restore to a point in time within your retention window.', go: [['p', 'bk', 'backup', 'ok']], set: { bk: 'ok' } },
        { say: 'Heavy reads can go to a read replica. It is updated asynchronously, so it may lag a little.', go: [['p', 'rr', 'async copy', 'key', 0], ['app', 'rr', 'report', 'info', 1]], set: { rr: 'ok' } },
        { say: 'The primary fails. RDS promotes the standby, typically within 60 to 120 seconds.', set: { p: { s: 'bad', sub: 'failed' }, s: { s: 'hot', sub: 'now primary' } } },
        { say: 'The database address stays the same. The app reconnects and carries on.', go: [['app', 's', 'write ✓', 'ok']], set: { s: 'ok' } },
      ],
    },
    parts: [
      { t: 'Engine', d: 'PostgreSQL, MySQL, MariaDB, Oracle, SQL Server or Db2. Aurora is AWS’s own MySQL/PostgreSQL-compatible engine.' },
      { t: 'Multi-AZ', d: 'A standby in another zone for automatic failover. This is for availability.' },
      { t: 'Read replica', d: 'A copy that serves reads. This is for scaling.' },
      { t: 'Automated backups', d: 'Retention up to 35 days with point-in-time restore.' },
    ],
    use: ['Data with relationships, joins and transactions.', 'Existing apps that expect a SQL database.'],
    skip: [{ when: 'Huge or spiky traffic that only looks items up by a key', instead: 'Use DynamoDB', to: 'dynamodb' }, { when: 'You are storing images, videos or other large files', instead: 'Use S3', to: 's3' }, { when: 'You need full control of the database server itself', instead: 'Run the database on EC2', to: 'ec2' }],
    watch: ['The standby in a Multi-AZ instance deployment does not serve reads.', 'Your app must reconnect after a failover.', 'Schema design, indexes and slow queries are still yours.'],
    quiz: { q: 'Which RDS feature is mainly for surviving a server or zone failure?', options: ['Multi-AZ', 'Read replicas', 'Automated backups'], answer: 0, why: 'Multi-AZ keeps a synchronous standby and fails over to it; read replicas are for read scaling.', notes: ['', 'Mainly for read scaling. Copies can lag, and you usually promote one yourself.', 'They protect against data loss, but restoring takes much longer than a failover.'] },
    docs: docs('AmazonRDS/latest/UserGuide/Welcome.html'),
  },
  {
    id: 'dynamodb', cat: 'data', icon: '⚡', name: 'DynamoDB', full: 'Serverless NoSQL database',
    tagline: 'A key-value database that stays fast as it grows.',
    why: 'A single database server eventually hits a ceiling. DynamoDB spreads data across many partitions for you, with no servers to manage.',
    analogy: 'A huge wall of numbered lockers: give the number, and you go straight to the right one.',
    without: {
      nodes: [N('u', 0, 1, '👥', 'Shoppers', 'flash sale'), N('app', 1.2, 1, '🖥️', 'App', ''), N('db', 2.8, 1, '🗄️', 'One DB server', 'fixed size')],
      steps: [
        { say: 'Carts and sessions go to one database server. Normal traffic is fine.', go: [['u', 'app', '', 'info', 0], ['app', 'db', 'get cart', 'ok', 1]] },
        { say: 'A flash sale multiplies traffic. Requests start to queue.', go: [['u', 'app', 'sale!', 'warn', 0], ['app', 'db', '1000s more', 'warn', 1]], set: { u: 'hot', db: { s: 'hot', sub: 'CPU 100%' } } },
        { say: 'The server hits its ceiling and requests time out. A bigger one means planning and a switch-over.', go: [['app', 'db', 'timeout', 'block']], set: { db: { s: 'bad', sub: 'maxed out' }, app: 'bad' } },
      ],
    },
    with: {
      zones: [Z(2.8, 0, 2.8, 2, 'one table', 'vpc', { px: 82 })],
      nodes: [N('u', 0, 1, '👥', 'Shoppers', 'flash sale'), N('app', 1.2, 1, '🖥️', 'App', ''), N('p1', 2.8, 0, '🧩', 'Partition 1', ''), N('p2', 2.8, 1, '🧩', 'Partition 2', ''), N('p3', 2.8, 2, '🧩', 'Partition 3', '', { hidden: true })],
      steps: [
        { say: 'Every item has a partition key. DynamoDB uses it to go straight to the partition that holds the item.', go: [['u', 'app', '', 'info', 0], ['app', 'p1', 'user#17', 'ok', 1]], set: { p1: 'ok' } },
        { say: 'Different keys live on different partitions, so the work is shared.', go: [['app', 'p1', 'user#17', 'ok'], ['app', 'p2', 'user#42', 'ok']], set: { p2: 'ok' } },
        { say: 'Traffic surges. DynamoDB adds capacity and partitions behind the scenes, with no downtime.', go: [['u', 'app', 'sale!', 'warn', 0], ['app', 'p3', 'user#88', 'ok', 1]], show: ['p3'], set: { u: 'hot', p3: { s: 'hot', sub: 'added for you' } } },
        { say: 'Responses stay in single-digit milliseconds. You never touched a server.', go: [['app', 'p1', '', 'ok'], ['app', 'p2', 'fast ✓', 'ok'], ['app', 'p3', '', 'ok']], set: { p3: 'ok', app: 'ok' } },
      ],
    },
    parts: [
      { t: 'Table and item', d: 'A table holds items (like rows). One item can be up to 400 KB.' },
      { t: 'Partition and sort key', d: 'The partition key places the item; an optional sort key orders items that share it.' },
      { t: 'Secondary index', d: 'Lets you query by a different key.' },
      { t: 'Capacity mode', d: 'On-demand pays per request; provisioned sets throughput in advance.' },
    ],
    use: ['Known access patterns: carts, sessions, profiles, game state, IoT.', 'Serverless apps with spiky traffic.'],
    skip: [{ when: 'You need joins or flexible reports', instead: 'Use RDS', to: 'rds' }, { when: 'You do not yet know how you will look the data up', instead: 'Start with RDS; SQL lets you ask new questions later', to: 'rds' }, { when: 'You are storing large files', instead: 'Put them in S3 and keep only their names in the table', to: 's3' }],
    watch: ['Design the keys around your queries first; there are no joins.', 'A `Scan` reads the whole table. Prefer `Query`.', 'A single very popular key can become a hot spot.'],
    quiz: { q: 'What decides where DynamoDB stores an item?', options: ['Its partition key', 'Its sort key', 'The order in which items are written'], answer: 0, why: 'The partition key is hashed to choose the partition, which is why a well-spread key matters.', notes: ['', 'It orders items that share a partition key. It does not choose the partition.', 'Items are placed by a hash of the partition key, not by time.'] },
    docs: docs('amazondynamodb/latest/developerguide/Introduction.html'),
  },
  {
    id: 'elasticache', cat: 'data', icon: '🚀', name: 'ElastiCache', full: 'Managed in-memory cache', added: true,
    tagline: 'Keeps hot data in memory so the database can rest.',
    why: 'Asking the database the same question thousands of times wastes it. A cache answers repeats from memory.',
    analogy: 'Keeping the book you use daily on your desk instead of walking to the library each time.',
    without: {
      nodes: [N('u', 0, 1, '👥', '10,000 users', 'same home page'), N('app', 1.3, 1, '🖥️', 'App', ''), N('db', 2.8, 1, '🗄️', 'Database', 'reads disk')],
      steps: [
        { say: 'Every page view runs the same "top products" query.', go: [['u', 'app', 'view', 'info', 0], ['app', 'db', 'same query', 'warn', 1]] },
        { say: 'Thousands of identical queries pile up.', go: [['u', 'app', 'view', 'warn', 0], ['app', 'db', 'same query', 'warn', 1]], set: { db: { s: 'hot', sub: 'busy repeating' } } },
        { say: 'The database slows down, and so does everything that needs it.', go: [['app', 'db', 'waiting…', 'bad']], set: { db: { s: 'bad', sub: 'overloaded' }, app: 'bad' } },
      ],
    },
    with: {
      nodes: [N('u', 0, 1, '👥', '10,000 users', 'same home page'), N('app', 1.3, 1, '🖥️', 'App', ''), N('cache', 2.8, 0, '🚀', 'ElastiCache', 'empty'), N('db', 2.8, 2, '🗄️', 'Database', '')],
      steps: [
        { say: 'First request: the app checks the cache and finds nothing (a miss).', go: [['u', 'app', 'view', 'info', 0], ['app', 'cache', 'got it?', 'warn', 1]], set: { cache: { sub: 'miss' } } },
        { say: 'It reads the database once, then saves the result in the cache with an expiry time.', go: [['app', 'db', 'query', 'info', 0], ['app', 'cache', 'save, TTL', 'key', 1]], set: { cache: { s: 'ok', sub: 'top products' } } },
        { say: 'Every following request is answered from memory.', go: [['u', 'app', 'view', 'info', 0], ['app', 'cache', 'hit ⚡', 'ok', 1]], set: { cache: { s: 'hot', sub: 'serving hits' } } },
        { say: 'The database now has room for the work only it can do.', set: { db: { s: 'ok', sub: 'relaxed' }, cache: 'ok' } },
      ],
    },
    parts: [
      { t: 'Engines', d: 'Valkey, Memcached and Redis OSS.' },
      { t: 'Cache hit / miss', d: 'Found in the cache, or not.' },
      { t: 'TTL', d: 'How long a value lives before it expires.' },
      { t: 'Cache-aside', d: 'The app checks the cache first and fills it on a miss.' },
    ],
    use: ['Read-heavy data that is asked for again and again.', 'Sessions, leaderboards, rate-limit counters.'],
    skip: [{ when: 'Your database is not busy and pages are already fast', instead: 'Skip the cache; it is one more thing to keep correct' }, { when: 'A value must be exactly up to date, such as a balance at payment time', instead: 'Read it from the database', to: 'rds' }, { when: 'You need the main home for your records', instead: 'Use RDS or DynamoDB', to: 'rds' }],
    watch: ['Cached data can be stale; pick TTLs and invalidation on purpose.', 'The app should still work if the cache is empty.', 'Do not treat a cache as your only copy of important data.'],
    quiz: { q: 'On a cache miss in cache-aside, what does the app do?', options: ['Reads the database, then fills the cache', 'Waits while the cache loads the row itself', 'Reads the database and leaves the cache alone'], answer: 0, why: 'The miss fills the cache so the next request is a hit.', notes: ['', 'That is read-through. In cache-aside, the app does the work.', 'Then every later request would miss too.'] },
    docs: docs('AmazonElastiCache/latest/dg/WhatIs.html'),
  },
];
