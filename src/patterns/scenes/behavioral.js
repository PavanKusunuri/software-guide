import { N } from '../../aws/content/helpers.js';

export const BEHAVIORAL_SCENES = {
  strategy: {
    without: {
      nodes: [N('o', 0, 1, '🛒', 'Order', '3 kg, $20'), N('s', 1.6, 1, '🍝', 'shippingCost()', '120-line switch'), N('r', 3, 1, '💵', 'Fee', '')],
      steps: [
        { say: 'One function holds every shipping rule in a long switch.', go: [['o', 's', 'which case?', 'info', 0], ['s', 'r', '$6.50', 'ok', 1]], set: { s: 'warn' } },
        { say: 'Marketing asks for free shipping over $50. You edit the same function again.', set: { s: { s: 'warn', sub: '140 lines now' } } },
        { say: 'The new case breaks an old one, and express orders are charged nothing.', go: [['s', 'r', '$0 ?!', 'bad']], set: { s: 'bad', r: 'bad' } },
      ],
    },
    with: {
      nodes: [N('o', 0, 1, '🛒', 'Order', '3 kg, $20'), N('c', 1.4, 1, '🧮', 'checkout()', 'holds a strategy'), N('w', 3, 0, '⚖️', 'byWeight', '2 + kg × 1.5'), N('f', 3, 1, '🎁', 'freeOver(50)', ''), N('e', 3, 2, '🚀', 'express', '15 + kg × 2')],
      steps: [
        { say: 'Each rule is its own small function. They all take an order and return a fee.', code: ['flat:     (order)', 4], set: { w: 'hot', f: 'hot', e: 'hot' } },
        { say: 'Checkout is handed one of them and just calls it.', code: 'const fee = strategy(order);', go: [['o', 'c', 'order', 'info', 0], ['c', 'w', 'strategy(order)', 'info', 1], ['w', 'c', '$6.50', 'ok', 2]], set: { w: 'ok', f: 'dim', e: 'dim' } },
        { say: 'Hand it another one and the behaviour changes. Checkout itself is not touched.', code: 'shipping.freeOver(50));', go: [['c', 'f', 'strategy(order)', 'info', 0], ['f', 'c', '$0', 'ok', 1]], set: { o: { sub: '3 kg, $80' }, f: 'ok', w: 'dim' } },
        { say: 'The choice can be made live, for example from the customer’s plan.', code: 'const strategy = user.isPrime', set: { c: 'ok', w: 'ok', e: 'ok' } },
      ],
    },
  },
  observer: {
    without: {
      nodes: [N('o', 0, 1, '🛒', 'placeOrder()', 'knows everyone'), N('m', 2.6, 0, '📧', 'Email', ''), N('a', 2.6, 1, '📈', 'Analytics', ''), N('w', 2.6, 2, '🏬', 'Warehouse', '')],
      steps: [
        { say: 'Placing an order calls email, then analytics, then the warehouse, by name.', go: [['o', 'm', '1', 'info', 0], ['o', 'a', '2', 'info', 1], ['o', 'w', '3', 'info', 2]] },
        { say: 'Analytics is down. The code stops there, and the warehouse never hears about the order.', go: [['o', 'm', '1', 'ok', 0], ['o', 'a', '2 error', 'block', 1]], set: { a: 'bad', w: { s: 'dim', sub: 'never told' } } },
        { say: 'Every new reaction means editing placeOrder() again.', set: { o: { s: 'bad', sub: 'edited again' } } },
      ],
    },
    with: {
      nodes: [N('o', 0, 1, '📡', 'orders', 'emits "placed"'), N('m', 2.6, 0, '📧', 'Email', ''), N('a', 2.6, 1, '📈', 'Analytics', ''), N('w', 2.6, 2, '🏬', 'Warehouse', '')],
      steps: [
        { say: 'Whoever is interested signs up. The subject just keeps a list.', code: ["orders.on('placed', (o) => sendReceipt(o));", 3], go: [['m', 'o', 'on()', 'info'], ['a', 'o', 'on()', 'info'], ['w', 'o', 'on()', 'info']], set: { o: { sub: '3 listeners' } } },
        { say: 'An order is placed. The subject announces it once, and everyone reacts.', code: "orders.emit('placed'", go: [['o', 'm', 'placed!', 'ok'], ['o', 'a', 'placed!', 'ok'], ['o', 'w', 'placed!', 'ok']], set: { o: 'hot', m: 'ok', a: 'ok', w: 'ok' } },
        { say: 'If one listener fails, the error is caught and the others still run.', code: 'try { fn(data); }', go: [['o', 'm', 'placed!', 'ok'], ['o', 'a', 'placed!', 'bad'], ['o', 'w', 'placed!', 'ok']], set: { a: { s: 'bad', sub: 'error, logged' } } },
        { say: 'The warehouse unsubscribes. The subject did not need any change.', code: 'stop();', go: [['w', 'o', 'stop()', 'warn']], set: { w: 'dim', o: { s: 'ok', sub: '2 listeners' }, a: { s: 'ok', sub: '' } } },
      ],
    },
  },
  command: {
    without: {
      nodes: [N('u', 0, 1, '⌨️', 'You', 'typing'), N('d', 2.6, 1, '📄', 'Document', '"Hello"')],
      steps: [
        { say: 'Each key press changes the document directly.', go: [['u', 'd', 'insert " world"', 'info']], set: { d: { s: 'hot', sub: '"Hello world"' } } },
        { say: 'You press Ctrl+Z.', go: [['u', 'd', 'undo?', 'block']], set: { d: 'warn' } },
        { say: 'Nothing recorded what was done, so nothing can be undone.', set: { u: { s: 'bad', sub: 'work lost' }, d: '' } },
      ],
    },
    with: {
      nodes: [N('u', 0, 1, '⌨️', 'You', ''), N('h', 1.5, 1, '📚', 'History', 'empty'), N('c', 1.5, 0, '📝', 'InsertText', '" world" at 5', { hidden: true }), N('d', 3, 1, '📄', 'Document', '"Hello"')],
      steps: [
        { say: 'Typing creates a small object that describes the action.', code: 'h.run(new InsertText', show: ['c'], go: [['u', 'h', 'run(cmd)', 'info']], set: { c: 'hot' } },
        { say: 'History executes it and keeps it on a stack.', code: 'run(cmd)  { cmd.execute()', go: [['h', 'd', 'execute()', 'ok']], set: { d: { s: 'ok', sub: '"Hello world"' }, h: { sub: '1 done' }, c: '' } },
        { say: 'Undo takes the last command and asks it to reverse itself.', code: 'undo()    { const c', go: [['u', 'h', 'Ctrl+Z', 'info', 0], ['h', 'd', 'undo()', 'warn', 1]], set: { d: { s: 'warn', sub: '"Hello"' }, h: { sub: '1 to redo' } } },
        { say: 'Redo simply executes it again. Commands can also be queued, logged or replayed.', code: 'redo()    { const c', go: [['u', 'h', 'redo', 'info', 0], ['h', 'd', 'execute()', 'ok', 1]], set: { d: { s: 'ok', sub: '"Hello world"' }, h: { s: 'ok', sub: '1 done' } } },
      ],
    },
  },
  state: {
    without: {
      nodes: [N('o', 0, 1, '📦', 'Order', 'paid? shipped?'), N('c', 1.7, 0, '🍝', 'cancel()', 'if if if else'), N('s', 1.7, 1, '🍝', 'ship()', 'if if if else'), N('r', 1.7, 2, '🍝', 'refund()', 'if if if else'), N('x', 3, 1, '🐞', 'Bug', '', { hidden: true })],
      steps: [
        { say: 'Every method starts by checking the same flags to find out where the order is.', go: [['o', 'c', 'paid?', 'warn'], ['o', 's', 'paid?', 'warn'], ['o', 'r', 'paid?', 'warn']] },
        { say: 'You add a "delivered" status and update two of the three methods.', set: { c: 'ok', s: 'ok', r: 'warn' } },
        { say: 'Now an order can be delivered and cancelled at once.', show: ['x'], go: [['r', 'x', '', 'bad']], set: { r: 'bad', x: { s: 'bad', sub: 'impossible state' } } },
      ],
    },
    with: {
      nodes: [N('d', 0, 0, '📝', 'draft', ''), N('p', 1, 0, '💳', 'paid', ''), N('s', 2, 0, '🚚', 'shipped', ''), N('v', 3, 0, '🏠', 'delivered', ''), N('c', 1, 2, '❌', 'cancelled', '')],
      steps: [
        { say: 'The order is always in exactly one state. It starts as a draft.', code: "state = 'draft';", set: { d: 'hot' } },
        { say: 'pay is allowed here, so the order moves to paid.', code: "draft:     { pay:", go: [['d', 'p', 'pay', 'ok']], set: { d: '', p: 'hot' } },
        { say: 'ship moves it on. Now only deliver is possible.', code: ["paid:      { ship:", 2], go: [['p', 's', 'ship', 'ok']], set: { p: '', s: 'hot' } },
        { say: 'Someone tries to cancel. The shipped state has no such move, so it is refused.', code: 'if (!next) throw', go: [['s', 'c', 'cancel', 'block']], set: { s: 'warn', c: 'dim' } },
        { say: 'All the rules fit in one table that anybody can read.', code: ['const transitions = {', 7], go: [['s', 'v', 'deliver', 'ok']], set: { s: '', v: 'ok' } },
      ],
    },
  },
  'template-method': {
    without: {
      nodes: [N('c1', 0, 0, '📊', 'CSV importer', ''), N('c2', 1, 0, '📖', 'read', ''), N('c3', 2, 0, '🔧', 'parse CSV', ''), N('c4', 3, 0, '💾', 'save', 'copy 1'), N('j1', 0, 1, '🗒️', 'JSON importer', ''), N('j2', 1, 1, '📖', 'read', ''), N('j3', 2, 1, '🔧', 'parse JSON', ''), N('j4', 3, 1, '💾', 'save', 'copy 2'), N('x1', 0, 2, '🧾', 'XML importer', ''), N('x2', 1, 2, '📖', 'read', ''), N('x3', 2, 2, '🔧', 'parse XML', ''), N('x4', 3, 2, '💾', 'save', 'copy 3')],
      steps: [
        { say: 'Three importers do the same job. Only the parse step is really different.', set: { c3: 'hot', j3: 'hot', x3: 'hot' } },
        { say: 'A bug turns up in save. It was copied into all three.', set: { c4: 'bad', j4: 'bad', x4: 'bad', c3: '', j3: '', x3: '' } },
        { say: 'You fix two and miss the third.', set: { c4: { s: 'ok', sub: 'fixed' }, j4: { s: 'ok', sub: 'fixed' }, x4: { s: 'bad', sub: 'still broken' } } },
      ],
    },
    with: {
      nodes: [N('r', 0, 1, '📖', 'read()', 'shared'), N('p', 1, 1, '🧩', 'parse()', 'you fill this in', { s: 'off' }), N('v', 2, 1, '✅', 'validate()', 'has a default'), N('s', 3, 1, '💾', 'save()', 'shared'), N('c', 0, 2, '📊', 'CsvImporter', ''), N('j', 1, 2, '🗒️', 'JsonImporter', ''), N('x', 2, 2, '🧾', 'XmlImporter', '')],
      steps: [
        { say: 'The base class fixes the order of the steps, once.', code: ['async run(file) {', 7], go: [['r', 'p', '', 'info', 0], ['p', 'v', '', 'info', 1], ['v', 's', '', 'info', 2]], set: { p: '' } },
        { say: 'Each importer fills in only the step that differs.', code: ['class CsvImporter  extends', 2], go: [['c', 'p', 'CSV', 'ok', 0], ['j', 'p', 'JSON', 'ok', 1], ['x', 'p', 'XML', 'ok', 2]], set: { p: 'hot' } },
        { say: 'A step with a default is a hook. XML adds one extra check to it.', code: 'validate(r) { return super', go: [['x', 'v', '+ country', 'warn']], set: { v: 'hot', p: '' } },
        { say: 'Fix save once and every importer is fixed.', code: 'async save(rows)', set: { s: { s: 'ok', sub: 'fixed for all' }, c: 'ok', j: 'ok', x: 'ok', v: '' } },
      ],
    },
  },
  'chain-of-responsibility': {
    without: {
      nodes: [N('q', 0, 1, '📨', 'Request', ''), N('h', 1.7, 1, '🍝', 'handleRequest()', '600 lines'), N('r', 3, 1, '🌐', 'Response', '')],
      steps: [
        { say: 'One huge function logs, limits, checks login, parses and answers.', go: [['q', 'h', 'GET /me', 'info', 0], ['h', 'r', '200', 'ok', 1]], set: { h: 'warn' } },
        { say: 'Another route needs the same checks, so the block is copied.', set: { h: { s: 'warn', sub: '×12 copies' } } },
        { say: 'One copy lost its login check. Private data is now public.', go: [['q', 'h', 'no login', 'warn', 0], ['h', 'r', '200 + data', 'bad', 1]], set: { h: 'bad', r: { s: 'bad', sub: 'data leak' } } },
      ],
    },
    with: {
      nodes: [N('q', 0, 0, '📨', 'Request', 'no login'), N('l', 0, 1, '📝', 'logger', ''), N('t', 1, 1, '🚦', 'rateLimit', ''), N('a', 2, 1, '🔑', 'auth', ''), N('h', 3, 1, '🎯', 'handler', '')],
      steps: [
        { say: 'Each check is its own small handler, and they are linked in order.', code: 'const app = compose', set: { l: 'hot', t: 'hot', a: 'hot', h: 'hot' } },
        { say: 'A handler does its bit, then calls next() to pass the request on.', code: 'const logger   =', go: [['q', 'l', 'GET /me', 'info', 0], ['l', 't', 'next()', 'ok', 1], ['t', 'a', 'next()', 'ok', 2]], set: { l: 'ok', t: 'ok', a: '', h: '' } },
        { say: 'Not logged in? auth answers 401 and simply does not call next().', code: 'if (!ctx.user)', go: [['a', 'h', '401', 'block']], set: { a: 'bad', h: 'dim' } },
        { say: 'A signed-in request goes all the way to the handler.', code: 'const handler  =', go: [['q', 'l', 'Ada', 'info', 0], ['l', 't', 'next()', 'ok', 1], ['t', 'a', 'next()', 'ok', 2], ['a', 'h', 'next()', 'ok', 3]], set: { q: { sub: 'logged in ✓' }, a: 'ok', h: { s: 'ok', sub: '200 OK' } } },
      ],
    },
  },
  iterator: {
    without: {
      nodes: [N('c', 0, 1, '🧑‍💻', 'Your loop', 'cursor? limit?'), N('a', 1.6, 1, '☁️', 'Users API', '100 per page'), N('p1', 3, 0, '📄', 'Page 1', ''), N('p2', 3, 1, '📄', 'Page 2', ''), N('p3', 3, 2, '📄', 'Page 3', '')],
      steps: [
        { say: 'The API returns users in pages, so your code must track cursors itself.', go: [['c', 'a', 'cursor = null', 'warn', 0], ['a', 'p1', '', 'info', 1]], set: { p1: 'ok' } },
        { say: 'Every caller writes the same paging loop again.', go: [['c', 'a', 'cursor = p2', 'warn', 0], ['a', 'p2', '', 'info', 1]], set: { p2: 'ok', c: 'warn' } },
        { say: 'One of them forgets the last page, and nobody notices for months.', set: { p3: { s: 'bad', sub: 'never read' }, c: 'bad' } },
      ],
    },
    with: {
      nodes: [N('c', 0, 1, '🧑‍💻', 'for await…of', 'one at a time'), N('i', 1.5, 1, '🔁', 'allUsers()', 'the iterator'), N('p1', 3, 0, '📄', 'Page 1', ''), N('p2', 3, 1, '📄', 'Page 2', ''), N('p3', 3, 2, '📄', 'Page 3', '')],
      steps: [
        { say: 'You ask for the next user. That is all you ever do.', code: 'for await (const user', go: [['c', 'i', 'next()', 'info', 0], ['i', 'p1', 'fetch', 'warn', 1], ['i', 'c', 'Ada', 'ok', 2]], set: { p1: 'ok', i: 'hot' } },
        { say: 'More users come from the page already in memory.', code: 'yield* page.items;', go: [['c', 'i', 'next()', 'info', 0], ['i', 'c', 'Bob', 'ok', 1]], set: { i: 'ok' } },
        { say: 'When a page runs out, the iterator quietly fetches the next one.', code: 'cursor = page.nextCursor;', go: [['c', 'i', 'next()', 'info', 0], ['i', 'p2', 'fetch', 'warn', 1], ['i', 'c', 'Cy', 'ok', 2]], set: { p2: 'ok', p1: 'dim' } },
        { say: 'Found who you need? Stop. Page 3 is never fetched.', code: "if (user.plan === 'enterprise')", go: [['c', 'i', 'break', 'warn']], set: { p3: { s: 'dim', sub: 'not needed' }, c: 'ok' } },
      ],
    },
  },
  mediator: {
    without: {
      nodes: [N('a', 0.6, 0, '👩', 'Ada', 'knows 3 people'), N('b', 2.6, 0, '👨', 'Bob', 'knows 3 people'), N('c', 0.6, 2, '🧑', 'Cy', 'knows 3 people'), N('d', 2.6, 2, '👵', 'Dee', 'knows 3 people')],
      steps: [
        { say: 'In this chat everyone holds a direct link to everyone else.', go: [['a', 'b', '', 'info'], ['a', 'c', '', 'info'], ['a', 'd', '', 'info'], ['b', 'c', '', 'info'], ['b', 'd', '', 'info'], ['c', 'd', '', 'info']] },
        { say: 'Bob should be muted, so each person has to remember to ignore him.', go: [['b', 'a', 'spam', 'block'], ['b', 'c', 'spam', 'block'], ['b', 'd', 'spam', 'bad']], set: { b: 'warn', d: { s: 'bad', sub: 'forgot the rule' } } },
        { say: 'Four people need 6 links. Fifty people need 1,225.', set: { a: 'bad', b: 'bad', c: 'bad', d: 'bad' } },
      ],
    },
    with: {
      nodes: [N('a', 0, 0, '👩', 'Ada', ''), N('b', 3, 0, '👨', 'Bob', ''), N('c', 0, 2, '🧑', 'Cy', ''), N('d', 3, 2, '👵', 'Dee', ''), N('r', 1.5, 1, '💬', 'ChatRoom', 'the mediator')],
      steps: [
        { say: 'Everybody knows only the room.', code: 'say(text) { this.room.broadcast', go: [['a', 'r', 'hi all', 'info']], set: { r: 'hot' } },
        { say: 'The room passes the message to everyone else.', code: 'for (const [name, u] of this.#users)', go: [['r', 'b', 'hi all', 'ok'], ['r', 'c', 'hi all', 'ok'], ['r', 'd', 'hi all', 'ok']], set: { b: 'ok', c: 'ok', d: 'ok' } },
        { say: 'Muting Bob is one rule in one place.', code: 'if (this.#muted.has(from)) return;', go: [['b', 'r', 'spam', 'block']], set: { b: { s: 'bad', sub: 'muted' }, c: '', d: '' } },
        { say: 'A private message is a new feature of the room. The people do not change.', code: 'direct(from, to, text)', go: [['a', 'r', 'to Dee', 'info', 0], ['r', 'd', 'psst…', 'ok', 1]], set: { d: 'ok', r: 'ok' } },
      ],
    },
  },
  memento: {
    without: {
      nodes: [N('b', 0, 1, '💾', 'Backup code', ''), N('e', 1.6, 1, '✏️', 'Editor', 'private fields'), N('u', 3, 1, '🧑', 'You', '')],
      steps: [
        { say: 'To save a version, outside code reaches into the editor’s private fields.', go: [['b', 'e', '#text? #cursor?', 'block']], set: { e: 'warn' } },
        { say: 'So the fields are made public. Soon other code changes them as well.', go: [['b', 'e', 'text = ""', 'bad']], set: { e: { s: 'bad', sub: 'now public' } } },
        { say: 'Restoring brings back the text but forgets the cursor.', go: [['e', 'u', 'half restored', 'bad']], set: { u: 'bad' } },
      ],
    },
    with: {
      nodes: [N('e', 0, 1, '✏️', 'Editor', '""'), N('m', 1.5, 0, '📸', 'Snapshot', 'sealed', { hidden: true }), N('v', 3, 1, '🗄️', 'Versions', 'empty')],
      steps: [
        { say: 'The editor takes its own snapshot, because only it knows what matters.', code: 'save()        { return Object.freeze', show: ['m'], go: [['e', 'm', 'save()', 'info']], set: { e: { s: 'hot', sub: '"Hello"' }, m: 'hot' } },
        { say: 'Versions stores it without ever looking inside.', code: 'push(m)  { this.#stack.push(m)', go: [['m', 'v', 'push', 'ok']], set: { v: { s: 'ok', sub: '1 snapshot' }, m: '' } },
        { say: 'You type more, and regret it.', code: "ed.type(' world')", set: { e: { s: 'warn', sub: '"Hello world"' } } },
        { say: 'Hand the snapshot back, and the editor restores everything by itself.', code: 'restore(m)    {', go: [['v', 'm', 'pop', 'info', 0], ['m', 'e', 'restore()', 'ok', 1]], set: { e: { s: 'ok', sub: '"Hello"' }, v: { s: '', sub: 'empty' } } },
      ],
    },
  },
  visitor: {
    without: {
      nodes: [N('n', 0.4, 0, '🔢', 'Num', 'evaluate()'), N('a', 1.6, 0, '➕', 'Add', 'evaluate()'), N('m', 2.8, 0, '✖️', 'Mul', 'evaluate()'), N('p', 0.4, 2, '🖨️', '+ print()', '', { hidden: true }), N('o', 1.6, 2, '⚡', '+ optimise()', '', { hidden: true }), N('x', 2.8, 2, '📤', '+ export()', '', { hidden: true })],
      steps: [
        { say: 'Each node type knows how to evaluate itself. So far, so good.', set: { n: 'ok', a: 'ok', m: 'ok' } },
        { say: 'Printing is needed next. All three classes must be opened and edited.', show: ['p'], go: [['p', 'n', 'edit', 'warn'], ['p', 'a', 'edit', 'warn'], ['p', 'm', 'edit', 'warn']], set: { n: 'warn', a: 'warn', m: 'warn' } },
        { say: 'Every new operation touches every class, and they fill up with unrelated code.', show: ['o', 'x'], go: [['o', 'n', '', 'bad'], ['o', 'a', '', 'bad'], ['o', 'm', '', 'bad'], ['x', 'n', '', 'bad'], ['x', 'a', '', 'bad'], ['x', 'm', '', 'bad']], set: { n: { s: 'bad', sub: '4 jobs' }, a: { s: 'bad', sub: '4 jobs' }, m: { s: 'bad', sub: '4 jobs' } } },
      ],
    },
    with: {
      nodes: [N('v', 0, 0, '🧳', 'evaluate', 'the visitor'), N('m', 1.8, 0, '✖️', 'Mul', ''), N('a', 1.2, 1, '➕', 'Add', ''), N('n4', 2.6, 1, '4️⃣', 'Num', '4'), N('n2', 0.7, 2, '2️⃣', 'Num', '2'), N('n3', 1.7, 2, '3️⃣', 'Num', '3')],
      steps: [
        { say: 'A visitor arrives at the top of the tree. The node says "I am a Mul" and lets it in.', code: 'accept(vis) { return vis.mul(this); }', go: [['v', 'm', 'accept', 'info']], set: { v: 'hot', m: 'hot' } },
        { say: 'It walks to the children. Each one calls the visitor method made for its own type.', code: ['const evaluate = {', 5], go: [['m', 'a', 'accept', 'info', 0], ['m', 'n4', 'accept', 'info', 0], ['a', 'n2', '', 'info', 1], ['a', 'n3', '', 'info', 1]], set: { m: '', a: 'hot' } },
        { say: 'Results flow back up: 2 + 3 is 5, and 5 × 4 is 20.', code: 'tree.accept(evaluate);', go: [['n2', 'a', '2', 'ok', 0], ['n3', 'a', '3', 'ok', 0], ['a', 'm', '5', 'ok', 1], ['n4', 'm', '4', 'ok', 1]], set: { a: { s: 'ok', sub: '= 5' }, m: { s: 'ok', sub: '= 20' } } },
        { say: 'Need printing? Send a different visitor through the same tree. No node changes.', code: ['const print = {', 5], go: [['v', 'm', 'accept', 'info']], set: { v: { s: 'hot', icon: '🖨️', label: 'print' }, m: { s: 'ok', sub: '(2 + 3) * 4' }, a: { s: 'ok', sub: '(2 + 3)' } } },
      ],
    },
  },
  interpreter: {
    without: {
      nodes: [N('m', 0, 1, '👩‍💼', 'Marketing', 'has a new rule'), N('d', 1.6, 1, '🧑‍💻', 'Developer', ''), N('p', 3, 1, '🚀', 'Deploy', '')],
      steps: [
        { say: 'Marketing wants "US customers over 30, or VIPs". They write a ticket.', go: [['m', 'd', 'ticket', 'info']], set: { d: 'warn' } },
        { say: 'A developer hard-codes it, and it ships days later.', go: [['d', 'p', 'if (…)', 'warn']], set: { p: { s: 'warn', sub: '3 days later' } } },
        { say: 'By then the rule has changed. Another ticket.', go: [['m', 'd', 'ticket #2', 'bad']], set: { m: { s: 'bad', sub: 'rule changed' }, d: 'bad' } },
      ],
    },
    with: {
      nodes: [N('u', 0, 0, '🧑', 'Customer', 'US, 25, VIP'), N('and', 1.6, 0, '🔗', 'AND', ''), N('c', 0.9, 1, '🌎', "country = 'US'", ''), N('or', 2.4, 1, '🔀', 'OR', ''), N('g', 1.8, 2, '🎂', 'age > 30', ''), N('v', 3, 2, '⭐', 'vip = true', '')],
      steps: [
        { say: 'The rule becomes a tree of tiny expressions. Each one can answer yes or no.', code: 'const audience = and(', set: { and: 'hot', or: 'hot' } },
        { say: 'A customer is handed to the top, and the question flows down to the leaves.', code: 'audience({ country: \'US\'', go: [['u', 'and', 'match?', 'info', 0], ['and', 'c', '', 'info', 1], ['and', 'or', '', 'info', 1], ['or', 'g', '', 'info', 2], ['or', 'v', '', 'info', 2]] },
        { say: 'Leaves answer: from the US, yes. Over 30, no. VIP, yes.', code: ['const eq  =', 2], go: [['c', 'and', 'yes', 'ok', 0], ['g', 'or', 'no', 'bad', 0], ['v', 'or', 'yes', 'ok', 0], ['or', 'and', 'yes', 'ok', 1]], set: { c: 'ok', g: 'bad', v: 'ok', or: 'ok' } },
        { say: 'Yes AND yes means they are in. Rules can be stored as data, so changing one needs no deploy.', code: 'const spec = {', go: [['and', 'u', 'in the audience', 'ok']], set: { and: 'ok', u: 'ok' } },
      ],
    },
  },
};
