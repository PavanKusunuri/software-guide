import { N } from '../../aws/content/helpers.js';

export const MODERN_SCENES = {
  'dependency-injection': {
    without: {
      nodes: [N('t', 0, 1, '🧪', 'Unit test', ''), N('o', 1.5, 1, '📦', 'OrderService', 'builds its own'), N('s', 3, 0, '💳', 'Real Stripe', ''), N('d', 3, 2, '🗄️', 'Real Postgres', '')],
      steps: [
        { say: 'OrderService creates its own Stripe client and database inside.', go: [['o', 's', 'new', 'warn'], ['o', 'd', 'new', 'warn']], set: { o: 'warn' } },
        { say: 'A simple test now charges a real card and writes to a real database.', go: [['t', 'o', 'place()', 'info', 0], ['o', 's', '$99 charged', 'bad', 1], ['o', 'd', 'INSERT', 'bad', 1]], set: { s: 'bad', d: 'bad' } },
        { say: 'It is slow, it breaks without internet, and it costs money.', set: { t: { s: 'bad', sub: '3 s, flaky' } } },
      ],
    },
    with: {
      nodes: [N('w', 1.5, 0, '🧰', 'Startup code', 'wires everything'), N('o', 1.5, 1.6, '📦', 'OrderService', 'asks, never builds'), N('p', 0, 1.6, '💳', 'StripePayments', ''), N('d', 3, 1.6, '🗄️', 'PgOrderRepo', '')],
      steps: [
        { say: 'OrderService lists what it needs in its constructor, and builds none of it.', code: 'constructor({ payments, orders', set: { o: 'hot' } },
        { say: 'One place at startup creates the real parts and hands them over.', code: ['const service = new OrderService({', 6], go: [['p', 'o', 'inject', 'ok', 0], ['d', 'o', 'inject', 'ok', 0], ['w', 'o', 'wire', 'info', 1]], set: { p: 'ok', d: 'ok', w: 'hot' } },
        { say: 'A test hands over simple fakes. The service cannot tell the difference.', code: ["payments: { charge: async () => ({ id: 'ch_1' })", 2], go: [['p', 'o', 'inject', 'ok'], ['d', 'o', 'inject', 'ok']], set: { w: { label: 'Unit test', icon: '🧪', sub: '' }, p: { s: 'ok', icon: '🎭', label: 'Fake payments' }, d: { s: 'ok', icon: '🎭', label: 'Fake orders' } } },
        { say: 'It runs in milliseconds, needs no network, and gives the same result every time.', code: 'const testService = new OrderService', set: { w: { s: 'ok', sub: '3 ms ✓' }, o: 'ok' } },
      ],
    },
  },
  repository: {
    without: {
      nodes: [N('a', 0, 0, '👤', 'Profile page', 'SELECT…'), N('b', 0, 1, '💳', 'Billing', 'SELECT…'), N('c', 0, 2, '📧', 'Newsletter', 'SELECT…'), N('d', 2.8, 1, '🐘', 'Postgres', 'users table')],
      steps: [
        { say: 'Every feature writes its own SQL against the users table.', go: [['a', 'd', 'SELECT', 'warn'], ['b', 'd', 'SELECT', 'warn'], ['c', 'd', 'SELECT', 'warn']] },
        { say: 'A column is renamed from last_seen to seen_at.', set: { d: { s: 'warn', sub: 'column renamed' } } },
        { say: 'Queries break all over the app, and you have to hunt for each one.', go: [['a', 'd', 'error', 'block'], ['b', 'd', 'error', 'block'], ['c', 'd', 'error', 'block']], set: { a: 'bad', b: 'bad', c: 'bad' } },
      ],
    },
    with: {
      nodes: [N('a', 0, 0, '👤', 'Profile page', ''), N('b', 0, 1, '💳', 'Billing', ''), N('c', 0, 2, '📧', 'Newsletter', ''), N('r', 1.5, 1, '🗃️', 'UserRepo', 'get · add · find'), N('d', 3, 1, '🐘', 'Postgres', 'users table')],
      steps: [
        { say: 'Features ask in plain words: find the user with this email.', code: ['async findByEmail(email) {', 4], go: [['b', 'r', 'findByEmail()', 'info']], set: { r: 'hot' } },
        { say: 'Only the repository knows SQL. It returns a normal user object.', code: "SELECT * FROM users WHERE email", go: [['r', 'd', 'SELECT', 'warn', 0], ['d', 'r', 'row', 'warn', 1], ['r', 'b', 'User', 'ok', 2]], set: { d: 'hot', b: 'ok' } },
        { say: 'If a column is renamed, you fix this one file.', code: ['async listInactiveSince(date) {', 4], go: [['c', 'r', 'listInactive()', 'info', 0], ['r', 'd', 'SELECT', 'ok', 1]], set: { r: 'ok', d: 'ok', c: 'ok', a: 'ok' } },
        { say: 'In tests, an in-memory twin with the same methods takes its place.', code: ['class InMemoryUserRepo', 3], go: [['a', 'r', 'get(7)', 'info', 0], ['r', 'd', 'Map.get', 'ok', 1]], set: { d: { s: 'hot', icon: '🧠', label: 'In-memory Map', sub: 'no database' } } },
      ],
    },
  },
  'unit-of-work': {
    without: {
      nodes: [N('t', 0, 1, '🏦', 'Transfer $100', ''), N('a', 1.7, 0, '👩', 'Account A', '$500'), N('b', 1.7, 2, '👨', 'Account B', '$200'), N('l', 3, 1, '📒', 'Ledger', 'no entry')],
      steps: [
        { say: 'The transfer saves each change straight away. First, $100 leaves account A.', go: [['t', 'a', '−$100', 'ok']], set: { a: { s: 'ok', sub: '$400' } } },
        { say: 'Then the server crashes before the next line runs.', go: [['t', 'b', '+$100', 'block']], set: { t: { s: 'bad', sub: 'crashed 💥' } } },
        { say: '$100 has vanished. A lost it, B never got it, and nothing was recorded.', set: { a: 'bad', b: 'bad', l: 'bad' } },
      ],
    },
    with: {
      nodes: [N('t', 0, 1, '🏦', 'Transfer $100', ''), N('u', 1.3, 1, '📦', 'Unit of Work', '0 pending'), N('a', 3, 0, '👩', 'Account A', '$500'), N('b', 3, 1, '👨', 'Account B', '$200'), N('l', 3, 2, '📒', 'Ledger', 'no entry')],
      steps: [
        { say: 'Changes are collected on a list first. Nothing has been written yet.', code: ["uow.save('UPDATE accounts SET bal = bal - $1", 3], go: [['t', 'u', 'A −$100', 'info', 0], ['t', 'u', 'B +$100', 'info', 1]], set: { u: { s: 'hot', sub: '3 pending' } } },
        { say: 'At the end they are written together, inside one transaction.', code: 'for (const [sql, params] of pending)', go: [['u', 'a', '−$100', 'warn'], ['u', 'b', '+$100', 'warn'], ['u', 'l', 'entry', 'warn']], set: { a: 'warn', b: 'warn', l: 'warn' } },
        { say: 'COMMIT makes all three real at the same moment.', code: "await client.query('COMMIT');", go: [['u', 'a', 'commit', 'ok'], ['u', 'b', 'commit', 'ok'], ['u', 'l', 'commit', 'ok']], set: { a: { s: 'ok', sub: '$400' }, b: { s: 'ok', sub: '$300' }, l: { s: 'ok', sub: 'A→B $100' }, u: { s: 'ok', sub: 'done' } } },
        { say: 'Had anything failed, ROLLBACK would put it all back. No half-finished transfers.', code: "await client.query('ROLLBACK');", go: [['u', 'a', 'undo', 'warn'], ['u', 'b', 'undo', 'warn'], ['u', 'l', 'undo', 'warn']], set: { u: { s: 'warn', sub: 'rolled back' }, a: { s: '', sub: '$500' }, b: { s: '', sub: '$200' }, l: { s: '', sub: 'no entry' } } },
      ],
    },
  },
  'null-object': {
    without: {
      nodes: [N('c', 0, 1, '🧑‍💻', 'Page code', ''), N('u', 1.8, 1, '🫥', 'user', 'null'), N('p', 3, 1, '🖥️', 'Page', '')],
      steps: [
        { say: 'Nobody is logged in, so user is null.', set: { u: { s: 'off' } } },
        { say: 'One place forgot the "if (user)" check and calls user.can().', go: [['c', 'u', '.can("export")', 'block']], set: { u: 'bad' } },
        { say: 'Cannot read properties of null. The whole page goes blank.', set: { p: { s: 'bad', sub: 'white screen' }, c: 'bad' } },
      ],
    },
    with: {
      nodes: [N('c', 0, 1, '🧑‍💻', 'Page code', 'no if needed'), N('g', 1.8, 0, '👤', 'guest', 'can() → false'), N('u', 1.8, 2, '👩', 'Ada', 'can() → true'), N('p', 3, 1, '🖥️', 'Page', '')],
      steps: [
        { say: 'If there is no session, a guest object is returned instead of null.', code: 'function currentUser', set: { g: 'hot', u: 'dim' } },
        { say: 'The page asks its question as usual. The guest calmly answers no.', code: "if (currentUser(session).can('export'))", go: [['c', 'g', 'can("export")', 'info', 0], ['g', 'c', 'false', 'ok', 1], ['c', 'p', 'no button', 'ok', 2]], set: { g: 'ok', p: { s: 'ok', sub: 'works fine' } } },
        { say: 'When Ada logs in, the very same line gets a real answer.', code: "if (currentUser(session).can('export'))", go: [['c', 'u', 'can("export")', 'info', 0], ['u', 'c', 'true', 'ok', 1], ['c', 'p', 'show button', 'ok', 2]], set: { u: 'ok', g: 'dim', p: { s: 'ok', sub: '+ export button' } } },
        { say: 'The same trick silences optional helpers, such as a logger that does nothing.', code: 'const nullLogger', set: { g: { s: 'hot', icon: '🔇', label: 'nullLogger', sub: 'info() {}' }, u: { s: 'dim' } } },
      ],
    },
  },
  specification: {
    without: {
      nodes: [N('c', 0, 0, '🛒', 'Checkout', 'age && orders…'), N('e', 0, 1, '📧', 'Campaign', 'age && orders…'), N('r', 0, 2, '📈', 'Report', 'age && orders…'), N('u', 2.7, 1, '👩', 'Ada', '6 orders')],
      steps: [
        { say: 'The same long "is this customer premium?" condition is pasted in three places.', set: { c: 'warn', e: 'warn', r: 'warn' } },
        { say: 'The rule changes from 5 orders to 10. Two copies are updated.', set: { c: { s: 'ok', sub: 'orders > 10' }, e: { s: 'ok', sub: 'orders > 10' }, r: { s: 'bad', sub: 'orders > 5' } } },
        { say: 'Checkout says no, the report says yes. Which one is right?', go: [['c', 'u', 'not premium', 'bad'], ['r', 'u', 'premium!', 'ok']], set: { u: 'warn' } },
      ],
    },
    with: {
      nodes: [N('a', 0, 0, '🎂', 'isAdult', ''), N('l', 1, 0, '🔁', 'isLoyal', ''), N('b', 2, 0, '🚫', 'isBanned', ''), N('v', 3, 0, '⭐', 'isVip', ''), N('p', 1.5, 1, '📏', 'premiumEligible', ''), N('c', 0.5, 2, '🛒', 'Checkout', ''), N('e', 2.5, 2, '📧', 'Campaign', '')],
      steps: [
        { say: 'Each small rule gets a name and can be tested by itself.', code: ["const isAdult      = spec", 3], set: { a: 'hot', l: 'hot', b: 'hot', v: 'hot' } },
        { say: 'Snap them together with and, or and not.', code: 'const premiumEligible =', go: [['a', 'p', 'and', 'info'], ['l', 'p', 'and', 'info'], ['b', 'p', 'not', 'warn'], ['v', 'p', 'or', 'info']], set: { p: 'hot', a: '', l: '', b: '', v: '' } },
        { say: 'One definition now serves checkout and the email campaign.', code: ['users.filter(premiumEligible)', 2], go: [['p', 'c', 'one user', 'ok'], ['p', 'e', 'a list', 'ok']], set: { c: 'ok', e: 'ok', p: 'ok' } },
        { say: 'Change a rule once, and every place that uses it agrees.', code: 'const isLoyal      = spec', go: [['l', 'p', '> 10', 'warn', 0], ['p', 'c', 'updated', 'ok', 1], ['p', 'e', 'updated', 'ok', 1]], set: { l: { s: 'hot', sub: 'orders > 10' } } },
      ],
    },
  },
  pubsub: {
    without: {
      nodes: [N('o', 0, 1, '🛒', 'Orders', ''), N('e', 2.8, 0, '📧', 'Email', ''), N('s', 2.8, 1, '📦', 'Stock', ''), N('a', 2.8, 2, '📈', 'Analytics', '')],
      steps: [
        { say: 'Orders calls each service directly and waits for every reply.', go: [['o', 'e', 'call', 'info', 0], ['o', 's', 'call', 'info', 1], ['o', 'a', 'call', 'info', 2]] },
        { say: 'Analytics is slow today, so placing an order is slow too.', go: [['o', 'a', 'waiting 8 s', 'warn']], set: { a: { s: 'warn', sub: 'overloaded' }, o: { s: 'warn', sub: 'waiting…' } } },
        { say: 'It goes down completely. Now nobody can place an order because of a chart.', go: [['o', 'a', 'timeout', 'block']], set: { a: 'bad', o: { s: 'bad', sub: 'orders failing' } } },
      ],
    },
    with: {
      nodes: [N('o', 0, 1, '🛒', 'Orders', ''), N('b', 1.4, 1, '📣', 'Broker', 'order.placed'), N('e', 3, 0, '📧', 'Email', ''), N('s', 3, 1, '📦', 'Stock', ''), N('a', 3, 2, '📈', 'Analytics', '')],
      steps: [
        { say: 'Services subscribe to a topic. Orders has no idea who they are.', code: ["bus.subscribe('order.placed', async (e) => sendReceipt", 3], go: [['e', 'b', 'subscribe', 'info'], ['s', 'b', 'subscribe', 'info'], ['a', 'b', 'subscribe', 'info']], set: { b: 'hot' } },
        { say: 'Orders publishes one message and moves on straight away.', code: "bus.publish('order.placed'", go: [['o', 'b', 'order o-42', 'ok']], set: { o: { s: 'ok', sub: 'done in 2 ms' } } },
        { say: 'The broker delivers a copy to each subscriber.', code: 'queueMicrotask(() => h(event)', go: [['b', 'e', 'o-42', 'ok'], ['b', 's', 'o-42', 'ok'], ['b', 'a', 'o-42', 'ok']], set: { e: 'ok', s: 'ok', a: 'ok' } },
        { say: 'With a stored queue such as Kafka or SQS, a service that is down catches up later.', code: '// async + isolated', go: [['b', 'e', 'o-43', 'ok'], ['b', 's', 'o-43', 'ok'], ['b', 'a', 'kept safe', 'block']], set: { a: { s: 'off', sub: 'back soon' }, b: { s: 'hot', sub: '1 waiting' } } },
      ],
    },
  },
  mvc: {
    without: {
      nodes: [N('u', 0, 1, '🧑', 'User', ''), N('p', 1.6, 1, '🍝', 'orders page', 'HTML + SQL + rules'), N('d', 3, 1, '🗄️', 'Database', '')],
      steps: [
        { say: 'One file reads input, runs SQL, applies discounts and prints HTML.', go: [['u', 'p', 'click', 'info', 0], ['p', 'd', 'SQL', 'warn', 1], ['p', 'u', 'HTML', 'ok', 2]], set: { p: 'warn' } },
        { say: 'A designer moves a heading and deletes a line of the discount rule by mistake.', set: { p: { s: 'bad', sub: 'discount gone' } } },
        { say: 'Nobody could test the rule alone, so customers find the bug.', go: [['p', 'u', 'wrong price', 'bad']], set: { u: 'bad' } },
      ],
    },
    with: {
      nodes: [N('u', 0, 1, '🧑', 'User', ''), N('c', 1.4, 0, '🎛️', 'Controller', 'takes input'), N('m', 3, 1, '🧠', 'Model', 'data + rules'), N('v', 1.4, 2, '🖼️', 'View', 'draws')],
      steps: [
        { say: 'The controller receives the click. It decides nothing about prices or looks.', code: "app.post('/orders/preview'", go: [['u', 'c', 'click', 'info']], set: { c: 'hot' } },
        { say: 'It asks the model, which holds the data and the business rules.', code: 'return user.vip ? sub * 0.9', go: [['c', 'm', 'totalFor()', 'info']], set: { m: 'hot', c: '' } },
        { say: 'The result goes to the view, which only turns it into something to look at.', code: ['const orderView =', 2], go: [['m', 'v', '$90', 'ok', 0], ['v', 'u', 'HTML', 'ok', 1]], set: { v: 'hot', m: '' } },
        { say: 'Designers change the view, developers test the model, and neither breaks the other.', code: 'res.send(orderView(', set: { c: 'ok', m: 'ok', v: 'ok', u: 'ok' } },
      ],
    },
  },
  'lazy-loading': {
    without: {
      nodes: [N('u', 0, 1, '🧑', 'User', 'runs --help'), N('a', 1.4, 1, '📦', 'App start', ''), N('m', 3, 0, '🧠', 'ML model', '40 MB'), N('s', 3, 1, '🧰', '3 SDKs', ''), N('c', 3, 2, '📈', 'Chart library', '')],
      steps: [
        { say: 'Someone just wants to see the help text.', go: [['u', 'a', '--help', 'info']], set: { a: 'hot' } },
        { say: 'The app loads everything first, in case it is needed.', go: [['a', 'm', 'load', 'warn', 0], ['a', 's', 'load', 'warn', 1], ['a', 'c', 'load', 'warn', 2]], set: { m: 'warn', s: 'warn', c: 'warn' } },
        { say: 'Two seconds later one line of text appears. None of the rest was used.', go: [['a', 'u', 'help text', 'bad']], set: { u: { s: 'bad', sub: 'waited 2 s' }, m: 'dim', s: 'dim', c: 'dim' } },
      ],
    },
    with: {
      nodes: [N('u', 0, 0, '🧑', 'User', ''), N('u2', 0, 2, '🧑‍🦱', 'User 2', ''), N('g', 1.5, 1, '😴', 'getModel()', 'nothing loaded'), N('m', 3, 1, '🧠', 'ML model', '40 MB', { s: 'off' })],
      steps: [
        { say: 'The app starts instantly, because the model is only a promise to load it later.', code: 'let modelPromise;', set: { u: { s: 'ok', sub: 'started ⚡' } } },
        { say: 'The first real use triggers the load.', code: 'modelPromise ??= loadModelFromDisk()', go: [['u', 'g', 'getModel()', 'info', 0], ['g', 'm', 'load', 'warn', 1]], set: { g: { s: 'hot', sub: 'loading…' }, m: 'warn', u: { s: '', sub: '' } } },
        { say: 'A second caller arrives meanwhile. It shares the same load and does not start another.', code: '// Cache the PROMISE', go: [['u2', 'g', 'getModel()', 'info', 0], ['g', 'u2', 'same promise', 'warn', 1]], set: { u2: 'warn' } },
        { say: 'Loaded once, ready for everyone, and free from then on.', code: 'return modelPromise;', go: [['m', 'g', 'ready', 'ok', 0], ['g', 'u', 'model', 'ok', 1], ['g', 'u2', 'model', 'ok', 1]], set: { m: 'ok', g: { s: 'ok', sub: 'cached' }, u: 'ok', u2: 'ok' } },
      ],
    },
  },
};
