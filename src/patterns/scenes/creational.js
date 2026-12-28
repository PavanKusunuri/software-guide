import { N } from '../../aws/content/helpers.js';

/* Storyboards: the pattern's own code example acted out, first without it, then with it.
   `code` names a line of the lesson's snippet (a unique fragment of it), or [fragment, lineCount]. */
export const CREATIONAL_SCENES = {
  singleton: {
    without: {
      nodes: [N('a', 0, 0, '🛒', 'Cart module', ''), N('b', 0, 1, '👤', 'User module', ''), N('c', 0, 2, '📦', 'Order module', ''), N('p1', 1.6, 0, '🏊', 'new Pool()', '10 connections', { hidden: true }), N('p2', 1.6, 1, '🏊', 'new Pool()', '10 connections', { hidden: true }), N('p3', 1.6, 2, '🏊', 'new Pool()', '10 connections', { hidden: true }), N('db', 3, 1, '🗄️', 'Postgres', 'limit: 25')],
      steps: [
        { say: 'Three modules need the database. Each one builds its own connection pool.', show: ['p1', 'p2', 'p3'], go: [['a', 'p1', 'new', 'warn'], ['b', 'p2', 'new', 'warn'], ['c', 'p3', 'new', 'warn']] },
        { say: 'Every pool opens 10 connections. The database allows 25.', go: [['p1', 'db', '10', 'ok', 0], ['p2', 'db', '+10', 'warn', 1], ['p3', 'db', '+10', 'block', 2]], set: { db: 'hot' } },
        { say: 'The third pool is refused, and orders fail. The real app has 40 modules.', set: { db: { s: 'bad', sub: 'too many clients' }, c: { s: 'bad', sub: 'crashed' }, p3: 'bad' } },
      ],
    },
    with: {
      nodes: [N('a', 0, 0, '🛒', 'Cart module', ''), N('b', 0, 1, '👤', 'User module', ''), N('c', 0, 2, '📦', 'Order module', ''), N('p', 1.6, 1, '🏊', 'The one pool', 'not created yet', { s: 'off' }), N('db', 3, 1, '🗄️', 'Postgres', 'limit: 25')],
      steps: [
        { say: 'The first module asks for the pool. It does not exist yet, so it is created once.', code: 'export const pool', go: [['a', 'p', 'get()', 'info', 0], ['p', 'db', 'opens 10', 'ok', 1]], set: { p: { s: 'hot', sub: '10 connections' } } },
        { say: 'The next modules ask too. They get the very same object back.', code: "import { pool }", go: [['b', 'p', 'get()', 'info', 0], ['p', 'b', 'same one', 'ok', 1], ['c', 'p', 'get()', 'info', 1], ['p', 'c', 'same one', 'ok', 2]], set: { p: 'ok' } },
        { say: 'However many modules you add, the database sees 10 connections.', code: 'Config.get() === Config.get()', go: [['p', 'db', 'still 10', 'ok']], set: { db: { s: 'ok', sub: '10 of 25 used' }, a: 'ok', b: 'ok', c: 'ok' } },
      ],
    },
  },
  'factory-method': {
    without: {
      nodes: [N('o', 0, 0, '📦', 'Orders', 'if / else if'), N('l', 0, 1, '🔑', 'Login', 'if / else if'), N('b', 0, 2, '💳', 'Billing', 'if / else if'), N('e', 2, 0, '📧', 'EmailSender', ''), N('s', 2, 1, '📱', 'SmsSender', ''), N('k', 2, 2, '💬', 'SlackSender', 'new!', { hidden: true })],
      steps: [
        { say: 'Three features each decide which sender class to build, with the same if/else.', go: [['o', 'e', 'new', 'warn'], ['l', 's', 'new', 'warn'], ['b', 'e', 'new', 'warn']] },
        { say: 'Now the team wants Slack. Every copy of the if/else must be edited.', show: ['k'], go: [['o', 'k', 'edit', 'bad', 0], ['l', 'k', 'edit', 'bad', 1], ['b', 'k', 'edit', 'bad', 2]], set: { o: 'warn', l: 'warn', b: 'warn' } },
        { say: 'Someone forgets Billing. Slack users never get their invoices.', set: { o: 'ok', l: 'ok', b: { s: 'bad', sub: 'forgotten' } } },
      ],
    },
    with: {
      nodes: [N('o', 0, 0, '📦', 'Orders', ''), N('l', 0, 1, '🔑', 'Login', ''), N('b', 0, 2, '💳', 'Billing', ''), N('f', 1.5, 1, '🏭', 'createSender', 'one registry'), N('e', 3, 0, '📧', 'EmailSender', ''), N('s', 3, 1, '📱', 'SmsSender', ''), N('k', 3, 2, '💬', 'SlackSender', 'new!', { hidden: true })],
      steps: [
        { say: 'Orders only says what it needs: a sender for "email".', code: 'createSender(user.preferredChannel)', go: [['o', 'f', '"email"', 'info']], set: { f: 'hot' } },
        { say: 'The factory looks up the registry, builds the right class and hands it back.', code: ['const make = registry[channel];', 3], go: [['f', 'e', 'new', 'warn', 0], ['f', 'o', 'a Sender', 'ok', 1]], set: { e: 'ok', o: 'ok' } },
        { say: 'Adding Slack is one new class and one registry line.', code: 'slack: () =>', show: ['k'], go: [['f', 'k', '+1 line', 'ok']], set: { k: 'ok', f: 'hot' } },
        { say: 'Every caller can use Slack at once, and none of them changed.', code: 'createSender(user.preferredChannel)', go: [['l', 'f', '"slack"', 'info', 0], ['b', 'f', '"slack"', 'info', 0], ['f', 'k', 'new', 'ok', 1]], set: { l: 'ok', b: 'ok', f: 'ok' } },
      ],
    },
  },
  'abstract-factory': {
    without: {
      nodes: [N('app', 0, 1, '🧑‍💻', 'App code', 'picks by hand'), N('s3', 1.6, 0, '🪣', 'S3 storage', 'AWS'), N('gcs', 1.6, 2, '🗂️', 'GCS storage', 'Google'), N('ps', 3, 0, '📨', 'Pub/Sub queue', 'Google'), N('sqs', 3, 2, '📮', 'SQS queue', 'AWS')],
      steps: [
        { say: 'The app creates each cloud client separately. First, storage from AWS.', go: [['app', 's3', 'new', 'info']], set: { s3: 'ok' } },
        { say: 'Someone then picks a Google queue. It compiles without a warning.', go: [['app', 'ps', 'new', 'warn']], set: { ps: 'warn' } },
        { say: 'In production the AWS file event never reaches the Google queue. The families do not match.', go: [['s3', 'ps', 'event', 'block']], set: { s3: 'bad', ps: { s: 'bad', sub: 'wrong family' } } },
      ],
    },
    with: {
      nodes: [N('app', 0, 1, '🧑‍💻', 'App code', 'storage() queue()'), N('f', 1.4, 1, '🟧', 'AWS factory', ''), N('st', 3, 0, '🪣', 'S3 storage', 'AWS'), N('q', 3, 2, '📮', 'SQS queue', 'AWS')],
      steps: [
        { say: 'You choose the family once, in one place.', code: 'const cloud =', go: [['app', 'f', 'CLOUD=aws', 'info']], set: { f: 'hot' } },
        { say: 'Everything that factory makes belongs to the same family.', code: ['const aws = {', 4], go: [['f', 'st', 'storage()', 'ok', 0], ['f', 'q', 'queue()', 'ok', 1]], set: { st: 'ok', q: 'ok', f: 'ok' } },
        { say: 'Moving to Google? Swap the factory.', code: ['const gcp = {', 4], go: [['app', 'f', 'CLOUD=gcp', 'warn']], set: { f: { s: 'hot', icon: '🟦', label: 'GCP factory' }, st: { s: 'dim' }, q: { s: 'dim' } } },
        { say: 'The whole family changes together, and the app code stays the same.', code: ["cloud.storage().put", 2], go: [['f', 'st', 'storage()', 'ok', 0], ['f', 'q', 'queue()', 'ok', 1]], set: { st: { s: 'ok', icon: '🗂️', label: 'GCS storage', sub: 'Google' }, q: { s: 'ok', icon: '📨', label: 'Pub/Sub queue', sub: 'Google' }, app: 'ok', f: 'ok' } },
      ],
    },
  },
  builder: {
    without: {
      nodes: [N('dev', 0, 1, '🧑‍💻', 'You', ''), N('c', 1.5, 1, '😵', 'new Request(', '8 arguments'), N('r', 3, 1, '📄', 'Request', '')],
      steps: [
        { say: 'You call a constructor with eight values. Two are null, and one is just "true".', go: [['dev', 'c', "url, 'POST', null…", 'warn']], set: { c: 'warn' } },
        { say: 'Two values are swapped by accident. Nothing complains.', go: [['c', 'r', 'built anyway', 'warn']], set: { r: { s: 'warn', sub: 'timeout = true?' } } },
        { say: 'The mistake shows up later, in production, far from the line that caused it.', set: { r: { s: 'bad', sub: 'hangs forever' }, dev: 'bad' } },
      ],
    },
    with: {
      nodes: [N('dev', 0, 1, '🧑‍💻', 'You', ''), N('b', 1.5, 1, '🧱', 'Builder', 'empty'), N('r', 3, 1, '📄', 'Request', '', { hidden: true })],
      steps: [
        { say: 'Start with an empty builder and name each part as you add it.', code: [".url('https", 2], go: [['dev', 'b', '.url()', 'info', 0], ['dev', 'b', '.method("POST")', 'info', 1]], set: { b: { s: 'hot', sub: 'url ✓ method ✓' } } },
        { say: 'Add only the parts you need. Everything else keeps a sensible default.', code: ['.json({', 2], go: [['dev', 'b', '.json(body)', 'info']], set: { b: { s: 'hot', sub: 'url method body ✓' } } },
        { say: 'build() checks the rules in one place, before anything is created.', code: 'if (!this.#r.url)', set: { b: { s: 'warn', sub: 'checking…' } } },
        { say: 'You get a finished object that cannot be changed by accident.', code: 'return Object.freeze', show: ['r'], go: [['b', 'r', '.build()', 'ok']], set: { b: 'ok', r: { s: 'ok', sub: 'valid + frozen ❄️' } } },
      ],
    },
  },
  prototype: {
    without: {
      nodes: [N('d', 0, 1, '💾', 'Disk', 'slow'), N('a', 1.6, 0, '📊', 'Dashboard A', '', { hidden: true }), N('b', 1.6, 1, '📊', 'Dashboard B', '', { hidden: true }), N('c', 1.6, 2, '📊', 'Dashboard C', '', { hidden: true }), N('u', 3, 1, '🙍', 'User', 'waiting')],
      steps: [
        { say: 'Each new dashboard is built from zero: load, parse, configure.', show: ['a'], go: [['d', 'a', 'load all', 'warn']], set: { a: { sub: '300 ms' } } },
        { say: 'The next two repeat exactly the same slow work.', show: ['b', 'c'], go: [['d', 'b', 'load all', 'warn', 0], ['d', 'c', 'load all', 'warn', 1]], set: { b: { sub: '300 ms' }, c: { sub: '300 ms' }, d: 'hot' } },
        { say: 'Almost every byte was identical, and the user still waited for all of it.', set: { u: { s: 'bad', sub: '900 ms' }, d: 'bad' } },
      ],
    },
    with: {
      nodes: [N('p', 0, 1, '🧬', 'Template', 'loaded once'), N('a', 1.8, 0, '📊', 'Checkout', '', { hidden: true }), N('b', 1.8, 2, '📊', 'Search', '', { hidden: true }), N('u', 3, 1, '🙋', 'User', '')],
      steps: [
        { say: 'One dashboard is set up properly. This is the prototype.', code: ['const defaultDashboard', 5], set: { p: 'hot' } },
        { say: 'Clone it, then change only what differs: the title.', code: "title: 'Checkout'", show: ['a'], go: [['p', 'a', 'clone()', 'ok']], set: { a: { s: 'ok', sub: '1 widget' }, p: '' } },
        { say: 'Clone again. Copying takes a moment, because nothing is reloaded.', code: "title: 'Search'", show: ['b'], go: [['p', 'b', 'clone()', 'ok'], ['b', 'u', 'instant', 'ok', 1]], set: { b: { s: 'ok', sub: '1 widget' }, u: 'ok' } },
        { say: 'A deep copy keeps clones apart: a widget added to Checkout does not appear in Search.', code: ['a.widgets.push', 2], set: { a: { s: 'hot', sub: '2 widgets' }, b: { s: 'ok', sub: 'still 1 widget' } } },
      ],
    },
  },
  'object-pool': {
    without: {
      nodes: [N('r1', 0, 0, '🧍', 'Request 1', ''), N('r2', 0, 1, '🧍', 'Request 2', ''), N('r3', 0, 2, '🧍', 'Request 3', ''), N('n', 1.6, 1, '🔨', 'connect()', '30 ms each'), N('db', 3, 1, '🗄️', 'Postgres', '')],
      steps: [
        { say: 'Request 1 opens a new connection, runs a 2 ms query, then throws the connection away.', go: [['r1', 'n', 'connect', 'warn', 0], ['n', 'db', 'handshake', 'warn', 1]], set: { n: 'warn' } },
        { say: 'Requests 2 and 3 pay the same 30 ms again.', go: [['r2', 'n', 'connect', 'warn', 0], ['r3', 'n', 'connect', 'warn', 0], ['n', 'db', 'handshake ×2', 'warn', 1]] },
        { say: 'With thousands of users, the database spends its time on handshakes and runs out of slots.', set: { db: { s: 'bad', sub: 'out of slots' }, n: 'bad' } },
      ],
    },
    with: {
      nodes: [N('r1', 0, 0, '🧍', 'Request 1', ''), N('r2', 0, 1, '🧍', 'Request 2', ''), N('r3', 0, 2, '🧍', 'Request 3', ''), N('p', 1.6, 1, '🏊', 'Pool', '2 ready'), N('db', 3, 1, '🗄️', 'Postgres', '2 connections')],
      steps: [
        { say: 'Two connections are open and waiting. Two requests borrow them at once.', code: 'if (this.#idle.length)', go: [['p', 'r1', 'borrow', 'ok'], ['p', 'r2', 'borrow', 'ok']], set: { p: { s: 'hot', sub: '0 ready' }, r1: 'ok', r2: 'ok' } },
        { say: 'Request 3 finds the pool empty, so it waits in line for a moment.', code: 'return new Promise((resolve)', go: [['r3', 'p', 'waiting…', 'warn']], set: { r3: { s: 'warn', sub: 'in line' } } },
        { say: 'Request 1 finishes and gives its connection back.', code: ['const next = this.#waiters.shift();', 2], go: [['r1', 'p', 'release', 'info', 0], ['p', 'r3', 'your turn', 'ok', 1]], set: { r1: { s: 'dim', sub: 'done' }, r3: { s: 'ok', sub: '' } } },
        { say: 'Three requests, two connections, no handshakes. finally makes sure each one is returned.', code: 'try { return await fn(obj); }', go: [['p', 'db', 'reused', 'ok']], set: { db: 'ok', p: { s: 'ok', sub: 'reused' } } },
      ],
    },
  },
};
