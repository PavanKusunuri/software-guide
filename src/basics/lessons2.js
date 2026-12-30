/* Start Here, lessons 11–19: storing data, running many machines, organising and protecting code. */

export const PART2 = [
  {
    id: 'databases', group: 'store', icon: '🗄️', short: 'Databases',
    title: 'Databases: tables, keys and queries',
    q: 'What the database does for you, and why there is more than one kind.',
    like: 'A filing office. Each drawer is a table, each folder a row, and the card catalogue that tells you where to look is an index.',
    sections: [
      { h: 'Tables', p: [
        'A **relational** database stores **tables**: rows and named columns. The **schema** is the declared shape. Each row has a **primary key**, its unique id. A **foreign key** is a column holding the id of a row in another table.',
        'You ask questions in **SQL**. A **JOIN** combines rows from two tables that share a value.',
      ], code: { title: 'Two tables and one question', lang: 'sql', src: `CREATE TABLE users  (id serial PRIMARY KEY, email text UNIQUE);
CREATE TABLE orders (id serial PRIMARY KEY,
                     user_id int REFERENCES users(id),  -- foreign key
                     total numeric);

-- "What did ann@x.com spend?"
SELECT SUM(o.total)
FROM users u JOIN orders o ON o.user_id = u.id
WHERE u.email = 'ann@x.com';` } },
      { h: 'Indexes', p: [
        'Without help, the database reads every row to answer `WHERE email = ...`. An **index** is a sorted shortcut on a column. Reads get fast; every write gets a little slower, because the index must be updated too.',
      ] },
      { h: 'Other kinds', list: [
        ['Key-value', 'Give a key, get a value. Simple and very fast (Redis, DynamoDB).'],
        ['Document', 'Stores whole JSON-like documents (MongoDB).'],
        ['Object storage', 'Whole files: images, videos, backups (S3).'],
      ] },
      { h: 'Connections', p: [
        'Opening a database connection is relatively slow and each one uses memory on the database. So apps keep a **connection pool**: a few open connections that requests borrow and return.',
      ] },
    ],
    seen: 'Migrations, your ORM, and the "too many connections" error.',
    remember: ['Primary key identifies, foreign key points.', 'Indexes speed reads and slow writes.', 'Pick the database by the questions you will ask.'],
    quiz: { q: 'What is the price of adding an index?', options: ['Reads get slower', 'Writes do extra work and it uses space', 'The table loses its primary key', 'SQL stops working'], answer: 1, why: 'Every insert, update or delete must also keep the index in order.' },
    next: [{ ep: 'playbook', t: 'indexes', label: 'Playbook: Indexes' }, { ep: 'playbook', t: 'replication', label: 'Playbook: Replication' }, { ep: 'aws', t: 'rds', label: 'AWS: RDS' }],
  },
  {
    id: 'transactions', group: 'store', icon: '🔁', short: 'Transactions',
    title: 'Transactions: all or nothing',
    q: 'How money does not vanish when the server crashes halfway.',
    like: 'Swapping at a market: you hand over cash and receive the goods together, or the deal is off and you both keep what you had.',
    sections: [
      { h: 'The problem', p: [
        'Moving 100 from Ann to Bo takes two changes: subtract from Ann, add to Bo. If the program dies between them, the money disappears.',
      ] },
      { h: 'The fix', p: [
        'Wrap both in a **transaction**. At **commit**, both are saved. If anything fails, a **rollback** puts everything back.',
      ], code: { title: 'A money transfer', lang: 'sql', src: `BEGIN;
  UPDATE accounts SET balance = balance - 100 WHERE id = 'ann';
  UPDATE accounts SET balance = balance + 100 WHERE id = 'bo';
COMMIT;   -- or ROLLBACK; and neither change happens` } },
      { h: 'ACID', list: [
        ['Atomic', 'All of it happens, or none of it.'],
        ['Consistent', 'The database\'s rules (no negative balance, unique email) hold before and after.'],
        ['Isolated', 'Transactions running at the same time do not see each other\'s half-finished work. How strictly depends on a setting called the isolation level.'],
        ['Durable', 'Once committed, it survives a crash.'],
      ] },
      { h: 'Where it stops working', p: [
        'A transaction covers **one database**. It cannot un-send an email or roll back another company\'s payment service. When work spans several systems you need other tools: the **saga** (each step has an undo step) and the **outbox** (save the message with the data, send it afterwards).',
      ] },
    ],
    steps: [
      ['BEGIN', 'Start a group of changes.'],
      ['Subtract from Ann', 'Visible only inside this transaction for now.'],
      ['Crash?', 'If the server dies here, the database throws the half-done work away.'],
      ['Add to Bo', 'Both changes are now ready.'],
      ['COMMIT', 'Both become permanent and visible to everyone, at once.'],
    ],
    seen: '`db.transaction(async (tx) => { ... })` in most ORMs.',
    remember: ['Commit saves all; rollback saves none.', 'Transactions stop at the edge of one database.', 'Across systems, plan the undo yourself.'],
    quiz: { q: 'You charge a card through an outside service, then your database insert fails. Will a database rollback refund the card?', options: ['Yes, rollback undoes everything', 'No: you must call the payment service to refund', 'Only with an index', 'Only if the card is new'], answer: 1, why: 'The database can only undo its own changes. The outside effect needs its own compensating action.' },
    next: [{ ep: 'playbook', t: 'saga', label: 'Playbook: Saga' }, { ep: 'playbook', t: 'idempotency', label: 'Playbook: Idempotency keys' }, { ep: 'patterns', p: 'unit-of-work', label: 'Pattern: Unit of Work' }],
  },
  {
    id: 'state', group: 'store', icon: '🧠', short: 'State and caching',
    title: 'State, statelessness and caching',
    q: 'Who remembers what, and what happens when a copy goes out of date.',
    like: 'A call centre. If only one agent remembers your case, you must reach that agent. If it is written in a shared file, any agent can help. A sticky note on their desk is a cache.',
    sections: [
      { h: 'State', p: [
        '**State** is anything remembered between requests: who is logged in, what is in the cart, a counter.',
        'A server is **stateful** if it keeps that in its own memory. It is **stateless** if it keeps nothing and reads what it needs from the request or a shared store. Stateless servers can be added, removed or restarted freely.',
        'State does not disappear. It moves to a database or cache that every server can reach. What the server remembers about one visitor is that visitor\'s **session**.',
      ] },
      { h: 'Caching', p: [
        'A **cache** is a fast copy of something slow to get. Found there: a **hit**. Not there: a **miss**, so you fetch the original and keep a copy.',
        'The **source of truth** is the original. A copy can be **stale** (out of date). Two tools fix that: a **TTL** (the copy expires after a while) or **invalidation** (delete it when the original changes).',
      ], code: { title: 'The most common caching recipe', lang: 'js', src: `async function getUser(id) {
  const hit = await cache.get('user:' + id);
  if (hit) return JSON.parse(hit);               // fast path

  const user = await db.users.findById(id);      // source of truth
  await cache.set('user:' + id, JSON.stringify(user), { ttl: 60 });
  return user;                                   // may be up to 60 s old later
}` } },
      { h: 'The limit', p: [
        'Caches are small, so old entries get thrown out (**eviction**). And never make the cache the only home of something you cannot afford to lose.',
      ] },
    ],
    seen: 'The browser cache, "clear your cache and try again", Redis, a CDN.',
    remember: ['Stateless servers are interchangeable.', 'A cache is a copy and can be stale.', 'Decide how stale is acceptable.'],
    quiz: { q: 'Users are randomly logged out after you add a second server. Why?', options: ['Sessions live in one server\'s memory, and requests reach the other', 'DNS is too fast', 'The cache has a TTL of zero', 'HTTP cannot use two servers'], answer: 0, why: 'Move sessions to a shared store, or into a signed token, so either server can recognise the user.' },
    next: [{ ep: 'playbook', t: 'multiple-servers', label: 'Playbook: Stateless design' }, { ep: 'playbook', t: 'redis-cache', label: 'Playbook: Redis cache' }, { ep: 'aws', t: 'elasticache', label: 'AWS: ElastiCache' }],
  },
  {
    id: 'scaling', group: 'many', icon: '📶', short: 'Growing a system',
    title: 'Growing a system: the basic moves',
    q: 'When traffic grows, there are only a handful of things you can do.',
    like: 'A busy shop can get a faster cashier, open more tills, keep popular items by the door, or ask people to queue.',
    sections: [
      { h: 'The moves', list: [
        ['Bigger machine (scale up)', 'Easy, but there is a largest size, and one machine can still die.'],
        ['More machines (scale out)', 'Needs a **load balancer** in front to share requests, and servers that are stateless.'],
        ['Do less work', 'Cache answers. Serve files from a **CDN** near the user.'],
        ['Do it later', 'Put slow work (emails, video processing) in a **queue**, and answer the user immediately.'],
        ['Split the data', 'When one database is full, divide it into **shards**.'],
        ['Say no', 'Limit how often one caller may ask (**rate limiting**), to protect everyone else.'],
      ] },
      { h: 'Single points of failure', p: [
        'Any part with only one copy can take the whole system down: a **single point of failure**. The cure is **redundancy**, meaning spares.',
      ] },
      { h: 'The order to try things', p: [
        'Measure, find the bottleneck, fix that one thing, repeat. The database is usually the hardest part to scale, so most moves above exist to protect it.',
      ] },
    ],
    seen: 'Autoscaling groups, `replicas: 3` in a deployment file, background job workers.',
    remember: ['Up is simple, out is flexible.', 'Caching and queues reduce the work at the busy moment.', 'One copy of anything is a risk.'],
    quiz: { q: 'Sending a receipt email makes checkout take 4 seconds. Which move fits best?', options: ['Shard the database', 'Put the email in a queue and answer at once', 'Buy a bigger disk', 'Add DNS records'], answer: 1, why: 'The user does not need to wait for the email. A background worker can send it.' },
    next: [{ ep: 'playbook', t: 'vertical-horizontal', label: 'Playbook: Vertical vs horizontal' }, { ep: 'playbook', t: 'load-balancer', label: 'Playbook: Load balancer' }, { ep: 'netflix', label: 'Case study: Netflix' }],
  },
  {
    id: 'distributed', group: 'many', icon: '🕸️', short: 'Things fail halfway',
    title: 'Many machines: things fail halfway',
    q: 'The ideas behind retries, copies, queues and "eventually consistent".',
    like: 'Working with a colleague by post. A letter can be lost, late or arrive twice. No reply does not tell you whether they did the job.',
    sections: [
      { h: 'The new problem', p: [
        'Inside one program, calling a function either works or throws. Across a network there is a third outcome: **you do not know**. The request may be lost, the reply may be lost, or the other side may just be slow.',
      ] },
      { h: 'Timeouts, retries, idempotency', p: [
        'Set a **timeout** so you never wait forever. Then you may **retry**. But if the first try actually succeeded, a retry does it twice: two charges, two orders.',
        'An operation is **idempotent** when repeating it has no extra effect. "Set the address to X" is. "Add 10 to the balance" is not, unless each request carries a unique key and the server ignores repeats.',
        'Retry with growing, slightly random delays (**backoff and jitter**). Otherwise thousands of clients retry together and flatten a struggling server.',
      ] },
      { h: 'Copies and agreement', p: [
        'To survive a dead machine, keep **replicas**: live copies elsewhere. Copying takes time, so a copy can lag. If copies are allowed to disagree briefly, that is **eventual consistency**.',
        'When machines cannot reach each other (a network **partition**), you choose: refuse to answer, or answer with possibly old data. That is the **CAP theorem**.',
        'Where only one machine may be in charge, they vote. A **quorum** is a majority, such as 2 of 3.',
      ] },
    ],
    steps: [
      ['Send', 'Your service asks the payment service to charge 20.'],
      ['It works', 'The card is charged.'],
      ['The reply is lost', 'Your side times out. Did it happen? You cannot tell.'],
      ['Retry with the same key', 'You send the request again with the same idempotency key.'],
      ['No double charge', 'The payment service recognises the key and returns the first result.'],
    ],
    seen: 'A double-submitted form, a "processing" payment, an email received twice.',
    remember: ['No reply does not mean it failed.', 'Make repeats harmless before you retry.', 'Copies take time to catch up.'],
    quiz: { q: 'A request to create an order times out. What is safe?', options: ['Assume it failed and create a new order', 'Retry with the same idempotency key', 'Assume it worked', 'Restart the server'], answer: 1, why: 'The key lets the server recognise a repeat and avoid creating a second order.' },
    next: [{ ep: 'playbook', t: 'timeouts-retries', label: 'Playbook: Timeouts and retries' }, { ep: 'playbook', t: 'cap-theorem', label: 'Playbook: CAP theorem' }, { ep: 'whatsapp', label: 'Case study: WhatsApp' }],
  },
  {
    id: 'cloud', group: 'many', icon: '☁️', short: 'Cloud and containers',
    title: 'Cloud, containers and deploying',
    q: 'Where your code actually runs, and the words on the console.',
    like: 'Renting instead of building. A virtual machine is a rented flat, a container is a packed suitcase that fits in any room, and serverless is a taxi: you pay per ride and own no car.',
    sections: [
      { h: 'Three ways to run code', list: [
        ['Virtual machine (VM)', 'A pretend computer of your own inside a provider\'s big one. You manage the operating system.'],
        ['Container', 'Your app plus everything it needs, packed into an **image**. Starts in seconds and runs the same everywhere. Kubernetes and ECS run many of them for you.'],
        ['Serverless function', 'You upload code. It runs when something happens, and you pay per use. A first call after idle time may be slower: a **cold start**.'],
      ] },
      { h: 'Where', p: [
        'A **region** is a geographic area (for example, Ireland or Mumbai). Inside it are several **availability zones**: separate buildings with their own power. Running in two zones survives one building failing.',
      ] },
      { h: 'Getting code there', p: [
        '**Deploying** is putting a new version live. **CI/CD** is automation that tests and ships each change. A **rollback** returns to the previous version. A **canary** release gives the new version to a few users first.',
        'Settings and secrets are passed in from outside as **environment variables** or from a secret store, not written into the code.',
        '**Infrastructure as code** means describing your servers and networks in files, so they can be reviewed and recreated.',
      ], code: { title: 'A container image, described', lang: 'dockerfile', src: `FROM node:20-slim        # start from a ready-made base
WORKDIR /app
COPY package*.json ./
RUN npm ci               # install dependencies
COPY . .
CMD ["node", "server.js"]` } },
    ],
    seen: 'A Dockerfile, a CI pipeline, the region picker in a cloud console.',
    remember: ['VM, container and function trade control for convenience.', 'Zones are for surviving failure; regions are also for being near users.', 'Always be able to roll back.'],
    quiz: { q: 'Why run copies in two availability zones?', options: ['To double the price', 'So one data-centre failure does not take you offline', 'To avoid TLS', 'To remove the database'], answer: 1, why: 'Zones are built to fail independently.' },
    next: [{ ep: 'aws', t: 'ecs', label: 'AWS: ECS' }, { ep: 'aws', t: 'lambda', label: 'AWS: Lambda' }, { ep: 'playbook', t: 'deployments', label: 'Playbook: Blue-green and canary' }],
  },
  {
    id: 'code-design', group: 'code', icon: '🧱', short: 'Classes and interfaces',
    title: 'Classes, interfaces and composition',
    q: 'The vocabulary design patterns are written in.',
    like: 'A wall socket. Any appliance with the right plug works. The socket is the interface; the appliance can be swapped without rewiring the house.',
    sections: [
      { h: 'The words', list: [
        ['Class and object', 'A class is a blueprint. An object (or instance) is one thing made from it, with its own data.'],
        ['Interface', 'A promise: "anything here has a `send(message)` method". It says what, not how.'],
        ['Inheritance', 'A child class reuses a parent\'s code and may override parts of it. It ties the two tightly.'],
        ['Composition', 'An object holds another object and asks it to do part of the job. Easier to swap.'],
        ['Dependency', 'Something your code needs, such as a database client.'],
      ] },
      { h: 'Why it matters', p: [
        '**Coupling** is how much one piece relies on the details of another. High coupling means one change breaks many files. Most patterns are ways to lower it.',
        'The key move: depend on the interface, and receive the real thing from outside. This is **dependency injection**.',
      ], code: { title: 'Depend on a promise, not a product', lang: 'js', src: `// Coupled: Checkout can only ever send real email
class Checkout { notify = new SmtpEmailer(); }

// Loose: anything with send() will do
class Checkout {
  constructor(notifier) { this.notifier = notifier; }   // handed in
  done(order) { this.notifier.send('Order ' + order.id); }
}

new Checkout(new SmtpEmailer());
new Checkout({ send: (m) => console.log(m) });          // a fake, for tests` } },
      { h: 'No classes in your language?', p: [
        'The same ideas work with functions and modules. Passing a function as an argument is often the whole pattern.',
      ] },
    ],
    seen: 'Mocking in tests, plug-ins, passing a callback to `sort()`.',
    remember: ['An interface says what, not how.', 'Prefer composition to inheritance.', 'Hand dependencies in from outside.'],
    quiz: { q: 'What makes the second Checkout easier to test?', options: ['It has more lines', 'A fake notifier can be handed in', 'It uses inheritance', 'It has no methods'], answer: 1, why: 'It depends only on "something with send()", so a test can supply a harmless stand-in.' },
    next: [{ ep: 'patterns', p: 'strategy', label: 'Pattern: Strategy' }, { ep: 'patterns', p: 'dependency-injection', label: 'Pattern: Dependency Injection' }, { ep: 'arch', a: 'hexagonal', label: 'Architecture: Hexagonal' }],
  },
  {
    id: 'layers', group: 'code', icon: '🏛️', short: 'Architecture words',
    title: 'The words architects use',
    q: 'Business logic, layers, monoliths and services, in everyday terms.',
    like: 'A restaurant again: the dining room takes orders, the kitchen follows recipes, the storeroom keeps ingredients. Recipes should not change because you bought new chairs.',
    sections: [
      { h: 'Three kinds of code', list: [
        ['Interface to the outside', 'Screens, HTTP handlers, command-line tools.'],
        ['Business logic (the domain)', 'Your actual rules: how a discount works, when an order may be cancelled. The valuable part.'],
        ['Data access and integrations', 'Database queries, calls to payment or email providers.'],
      ] },
      { h: 'Why separate them', p: [
        'Mixed together, you cannot test a price rule without a web server and a database. Separated, you can change the screen or the database and leave the rules alone. Architecture styles differ mainly in **which part is allowed to know about which**.',
      ] },
      { h: 'One program or many', p: [
        'A **monolith** is one program deployed as a unit. A **modular monolith** is one program with firm internal walls. **Microservices** are separate programs, each deployed on its own and usually owning its own data.',
        'Splitting lets teams move independently, but turns function calls into network calls, with all the failures that brings.',
        'Services can **call** each other and wait, or announce an **event** ("order placed") that others react to later.',
      ] },
    ],
    demo: 'sorter',
    seen: 'Folders named `controllers`, `services` and `repositories`.',
    remember: ['Keep business rules away from delivery details.', 'A monolith is a fine start.', 'Every network boundary adds ways to fail.'],
    quiz: { q: 'Which of these is business logic?', options: ['The CSS of the checkout button', 'The rule that orders over 50 ship free', 'The database password', 'The HTTP status code library'], answer: 1, why: 'It is a rule of the business that would be true whatever screen or database you used.' },
    next: [{ ep: 'arch', a: 'layered', label: 'Architecture: Layered' }, { ep: 'arch', a: 'microservices', label: 'Architecture: Microservices' }, { ep: 'patterns', p: 'repository', label: 'Pattern: Repository' }],
  },
  {
    id: 'encryption', group: 'code', icon: '🔑', short: 'Keys and identity',
    title: 'Secrets, keys and proving who you are',
    q: 'Encryption, signatures, tokens and login, before the security lessons.',
    like: 'A letter box anyone can post into but only you can open (public and private key). A wax seal proves who sent a letter and that nobody opened it (signature).',
    sections: [
      { h: 'Three things people confuse', list: [
        ['Encoding', 'Changes the format. No secret involved, so no protection. Base64 is encoding.'],
        ['Hashing', 'A one-way fingerprint. You can compare it, not reverse it.'],
        ['Encryption', 'Scrambles data with a key. With the right key you get it back.'],
      ] },
      { h: 'One key or two', p: [
        '**Symmetric** encryption uses the same key to lock and unlock. Fast, but both sides must already share it.',
        '**Asymmetric** encryption uses a pair. Give out the **public** key; keep the **private** one. This lets strangers talk securely, which is how HTTPS starts.',
        'Used the other way round, the private key makes a **signature** that anyone can check with the public key. A **certificate** is a signed statement that a public key belongs to a website.',
      ] },
      { h: 'Who are you, and what may you do', p: [
        '**Authentication** proves who you are (password, phone code). **Authorisation** decides what you may do. Many breaches are apps that check the first and forget the second.',
        'After login you get a **token** or session id to show on each request, like a wristband at an event. Anyone who steals it is treated as you.',
      ] },
    ],
    seen: 'The padlock in the address bar, SSH keys, "Sign in with Google", API keys in a `.env` file.',
    remember: ['Base64 is not security.', 'Never share a private key or commit a secret.', 'Check permission on every request, on the server.'],
    quiz: { q: 'A config file stores a password as Base64. Is it protected?', options: ['Yes, it is unreadable', 'No: anyone can decode it instantly', 'Yes, if the file is small', 'Only on Linux'], answer: 1, why: 'Encoding has no key. It is a change of format.' },
    next: [{ ep: 'security', t: 'hashing-encryption', label: 'Security: Hashing and encryption' }, { ep: 'security', t: 'jwt-security', label: 'Security: JWT' }, { ep: 'aws', t: 'iam', label: 'AWS: IAM' }],
  },
];
