import { N } from '../../aws/content/helpers.js';

export const STRUCTURAL_SCENES = {
  adapter: {
    without: {
      nodes: [N('c', 0, 1, '🛒', 'Checkout', 'charge($49.99)'), N('s', 3, 1, '💳', 'Stripe SDK', 'wants cents')],
      steps: [
        { say: 'Checkout speaks one language: charge, in dollars.', set: { c: 'hot' }, go: [['c', 's', 'charge({ amountUsd })', 'info']] },
        { say: 'The SDK has no charge(). It wants paymentIntents.create, in cents.', go: [['c', 's', 'not a function', 'block']], set: { s: 'bad', c: 'bad' } },
        { say: 'So checkout gets rewritten around Stripe. The next provider means rewriting it again.', set: { c: { s: 'warn', sub: 'full of Stripe code' }, s: '' } },
      ],
    },
    with: {
      nodes: [N('c', 0, 1, '🛒', 'Checkout', 'charge($49.99)'), N('a', 1.5, 1, '🔌', 'StripeAdapter', 'translates'), N('s', 3, 1, '💳', 'Stripe SDK', 'wants cents')],
      steps: [
        { say: 'Checkout makes the call it always makes.', code: 'return gateway.charge', go: [['c', 'a', '$49.99', 'info']], set: { a: 'hot' } },
        { say: 'The adapter translates it: dollars become cents, and names change to what Stripe expects.', code: ['amount: Math.round', 2], go: [['a', 's', '4999 usd', 'warn']], set: { s: 'hot' } },
        { say: 'Stripe answers in its own shape. The adapter translates that back too.', code: "return { ok: intent.status", go: [['s', 'a', 'succeeded', 'warn', 0], ['a', 'c', 'ok: true', 'ok', 1]], set: { c: 'ok', s: 'ok', a: 'ok' } },
        { say: 'Switching to PayPal means plugging in another adapter. Checkout never notices.', code: ['class PaypalAdapter', 3], go: [['c', 'a', '$49.99', 'info', 0], ['a', 's', '"49.99"', 'warn', 1]], set: { a: { s: 'hot', label: 'PaypalAdapter' }, s: { s: 'ok', icon: '🅿️', label: 'PayPal SDK', sub: 'wants a string' } } },
      ],
    },
  },
  bridge: {
    without: {
      nodes: [N('ie', 0, 0, 'ℹ️', 'InfoEmail', ''), N('is', 1, 0, 'ℹ️', 'InfoSms', ''), N('il', 2, 0, 'ℹ️', 'InfoSlack', ''), N('ce', 0, 1, '🚨', 'CriticalEmail', ''), N('cs', 1, 1, '🚨', 'CriticalSms', ''), N('cl', 2, 1, '🚨', 'CriticalSlack', ''), N('iw', 3, 0, 'ℹ️', 'InfoWhatsApp', '', { hidden: true }), N('cw', 3, 1, '🚨', 'CriticalWhatsApp', '', { hidden: true }), N('we', 0, 2, '⚠️', 'WarnEmail', '', { hidden: true }), N('ws', 1, 2, '⚠️', 'WarnSms', '', { hidden: true }), N('wl', 2, 2, '⚠️', 'WarnSlack', '', { hidden: true }), N('ww', 3, 2, '⚠️', 'WarnWhatsApp', '', { hidden: true })],
      steps: [
        { say: 'Two alert types and three channels, joined by inheritance: six classes.' },
        { say: 'Add one channel, WhatsApp, and you must write a class for every alert type.', show: ['iw', 'cw'], set: { iw: 'warn', cw: 'warn' } },
        { say: 'Add one alert type and you write four more. The grid keeps multiplying.', show: ['we', 'ws', 'wl', 'ww'], set: { we: 'bad', ws: 'bad', wl: 'bad', ww: 'bad' } },
      ],
    },
    with: {
      nodes: [N('i', 0, 0, 'ℹ️', 'InfoAlert', ''), N('c', 0, 2, '🚨', 'CriticalAlert', ''), N('b', 1.5, 1, '🌉', 'channel.send', 'the bridge'), N('e', 3, 0, '📧', 'Email', ''), N('s', 3, 1, '📱', 'SMS', ''), N('l', 3, 2, '💬', 'Slack', '')],
      steps: [
        { say: 'Split the two ideas apart. Alerts on one side, channels on the other.', code: 'constructor(channel)', set: { b: 'hot' } },
        { say: 'A critical alert holds a channel and simply calls send().', code: 'new CriticalAlert(sms)', go: [['c', 'b', 'DB DOWN', 'bad', 0], ['b', 's', 'send()', 'warn', 1]], set: { s: 'ok', c: 'ok' } },
        { say: 'Any alert works with any channel, even one chosen while the app is running.', code: 'new InfoAlert(slack)', go: [['i', 'b', 'deploy done', 'info', 0], ['b', 'l', 'send()', 'ok', 1]], set: { i: 'ok', l: 'ok' } },
        { say: 'Two plus three pieces instead of two times three. A new channel is one more piece.', code: '// 2 alert types', set: { e: 'ok', b: 'ok' } },
      ],
    },
  },
  composite: {
    without: {
      nodes: [N('t', 0, 1, '🧾', 'getTotal()', 'if… else if…'), N('m', 1, 0, '🖱️', 'Mouse', '$40'), N('b', 0.95, 2, '📦', 'Audio bundle', 'no price!'), N('h', 3, 1, '🎧', 'Headset', '$90'), N('i', 3, 2, '🎤', 'Mic', '$60')],
      steps: [
        { say: 'The total starts easily: a product has a price.', go: [['t', 'm', 'price?', 'info', 0], ['m', 't', '$40', 'ok', 1]], set: { m: 'ok' } },
        { say: 'A bundle has no price of its own, so the code needs a special case.', go: [['t', 'b', 'price?', 'warn', 0], ['b', 't', 'undefined', 'bad', 1]], set: { b: 'warn', t: 'warn' } },
        { say: 'Then a loop, then another loop for bundles inside bundles, copied everywhere a total is shown.', go: [['t', 'h', 'loop', 'bad'], ['t', 'i', 'loop', 'bad']], set: { t: { s: 'bad', sub: 'nested loops' } } },
      ],
    },
    with: {
      nodes: [N('t', 0, 1, '🧾', 'Checkout', 'price()'), N('s', 1, 1, '🎮', 'Gaming setup', 'bundle −5%'), N('m', 2, 0, '🖱️', 'Mouse', '$40'), N('k', 2, 1, '⌨️', 'Keyboard', '$80'), N('a', 2, 2, '📦', 'Audio', 'bundle −10%'), N('h', 3, 1, '🎧', 'Headset', '$90'), N('i', 3, 2, '🎤', 'Mic', '$60')],
      steps: [
        { say: 'Checkout asks one question of one object: price()?', code: 'console.log(gamingSetup.price())', go: [['t', 's', 'price()', 'info']], set: { s: 'hot' } },
        { say: 'The bundle passes the same question to each child, whatever kind of thing it is.', code: 'const total = this.items.reduce', go: [['s', 'm', 'price()', 'info'], ['s', 'k', 'price()', 'info'], ['s', 'a', 'price()', 'info']], set: { a: 'hot' } },
        { say: 'Audio is a bundle too, so it asks its own children, then applies its discount.', code: 'return total * (1 - this.discount)', go: [['h', 'a', '$90', 'ok', 0], ['i', 'a', '$60', 'ok', 0]], set: { a: { s: 'ok', sub: '$135' }, h: 'ok', i: 'ok' } },
        { say: 'Answers roll back up the tree. Checkout never knew how deep it was.', code: 'return total * (1 - this.discount)', go: [['m', 's', '$40', 'ok', 0], ['k', 's', '$80', 'ok', 0], ['a', 's', '$135', 'ok', 0], ['s', 't', '$242.25', 'ok', 1]], set: { s: { s: 'ok', sub: '$242.25' }, t: 'ok', m: 'ok', k: 'ok' } },
      ],
    },
  },
  decorator: {
    without: {
      nodes: [N('b', 1.5, 0, '📡', 'fetchUser', 'the real work'), N('a', 0, 1, '📝', 'Logged', ''), N('c', 1, 1, '🔁', 'Retrying', ''), N('d', 2, 1, '💾', 'Cached', ''), N('e', 0, 2, '🤯', 'LoggedRetrying', '', { hidden: true }), N('f', 1, 2, '🤯', 'LoggedCached', '', { hidden: true }), N('g', 2, 2, '🤯', 'RetryingCached', '', { hidden: true }), N('h', 3, 2, '🤯', 'AllThree', '', { hidden: true })],
      steps: [
        { say: 'You want logging, retries and caching. One subclass for each looks fine.', go: [['b', 'a', '', 'info'], ['b', 'c', '', 'info'], ['b', 'd', '', 'info']] },
        { say: 'But callers want them in combination, and each combination is another class.', show: ['e', 'f', 'g', 'h'], set: { e: 'warn', f: 'warn', g: 'warn', h: 'warn' } },
        { say: 'Three features already need seven classes. A fourth feature makes it fifteen.', set: { e: 'bad', f: 'bad', g: 'bad', h: 'bad' } },
      ],
    },
    with: {
      nodes: [N('u', 0, 1, '🧑‍💻', 'Caller', 'getUser(7)'), N('c', 1, 1, '💾', 'withCache', 'empty'), N('r', 2, 0, '🔁', 'withRetry', ''), N('l', 2, 2, '📝', 'withLogging', ''), N('f', 3, 1, '📡', 'fetchUser', 'unchanged')],
      steps: [
        { say: 'Each wrapper adds one thing and looks exactly like the function inside it.', code: 'const getUser = withCache', set: { c: 'hot', r: 'hot', l: 'hot' } },
        { say: 'The first call passes through every layer to the real function.', code: 'cache.set(key, await fn(key))', go: [['u', 'c', '7', 'info', 0], ['c', 'r', 'miss', 'warn', 1], ['r', 'l', 'try 1', 'info', 2], ['l', 'f', 'log + call', 'info', 3]], set: { c: '', r: '', l: '', f: 'hot' } },
        { say: 'The network blips. The retry layer quietly tries again.', code: 'catch (e) { if (i >= tries)', go: [['f', 'l', 'error', 'bad', 0], ['l', 'r', 'error', 'bad', 1], ['r', 'l', 'try 2', 'warn', 2], ['l', 'f', 'call', 'ok', 3]], set: { r: 'warn' } },
        { say: 'The next call is answered by the cache. The other layers never wake up.', code: 'return cache.get(key)', go: [['u', 'c', '7', 'info', 0], ['c', 'u', 'hit ⚡', 'ok', 1]], set: { c: { s: 'ok', sub: 'has user 7' }, r: 'dim', l: 'dim', f: 'dim', u: 'ok' } },
      ],
    },
  },
  facade: {
    without: {
      nodes: [N('w', 0, 0, '🌐', 'Web page', ''), N('m', 0, 2, '📱', 'Mobile app', ''), N('i', 2, 0, '📦', 'Inventory', ''), N('p', 3, 0, '🏷️', 'Pricing', ''), N('y', 2, 1, '💳', 'Payments', ''), N('s', 3, 1, '🚚', 'Shipping', ''), N('e', 2, 2, '📧', 'Email', '')],
      steps: [
        { say: 'To place one order, the web page must call five services in the right order.', go: [['w', 'i', '1', 'info', 0], ['w', 'p', '2', 'info', 1], ['w', 'y', '3', 'info', 2], ['w', 's', '4', 'info', 3], ['w', 'e', '5', 'info', 4]] },
        { say: 'The mobile team copies the steps, but charges the card before reserving stock.', go: [['m', 'y', '1 charge', 'warn', 0], ['m', 'i', '2 reserve', 'block', 1]], set: { m: 'warn' } },
        { say: 'The item was sold out. The customer has paid for something that does not exist.', set: { m: { s: 'bad', sub: 'angry customer' }, i: { s: 'bad', sub: 'sold out' }, y: 'warn' } },
      ],
    },
    with: {
      nodes: [N('w', 0, 0, '🌐', 'Web page', ''), N('m', 0, 2, '📱', 'Mobile app', ''), N('f', 1.1, 1, '🚪', 'OrderFacade', 'placeOrder()'), N('i', 2, 0, '📦', 'Inventory', ''), N('p', 3, 0, '🏷️', 'Pricing', ''), N('y', 3, 1, '💳', 'Payments', ''), N('s', 3, 2, '🚚', 'Shipping', ''), N('e', 2, 2, '📧', 'Email', '')],
      steps: [
        { say: 'Both clients make one simple call.', code: 'Controllers now just do', go: [['w', 'f', 'placeOrder', 'info'], ['m', 'f', 'placeOrder', 'info']], set: { f: 'hot' } },
        { say: 'The facade knows the right order: reserve stock and price it first.', code: ['await this.inventory.reserve', 2], go: [['f', 'i', '1', 'ok', 0], ['f', 'p', '2', 'ok', 1]], set: { i: 'ok', p: 'ok' } },
        { say: 'Then charge, ship and email.', code: ['const payment = await', 3], go: [['f', 'y', '3', 'ok', 0], ['f', 's', '4', 'ok', 1], ['f', 'e', '5', 'ok', 2]], set: { y: 'ok', s: 'ok', e: 'ok' } },
        { say: 'If payment fails, the clean-up lives in one place, so every client gets it for free.', code: ['} catch (err) {', 3], go: [['y', 'f', 'declined', 'bad', 0], ['f', 'i', 'release', 'warn', 1]], set: { y: 'bad', i: { s: 'warn', sub: 'stock returned' }, s: '', e: '' } },
      ],
    },
  },
  flyweight: {
    without: {
      nodes: [N('t1', 0, 0, '🌳', 'Tree 1', 'mesh 2 MB'), N('t2', 0, 1, '🌳', 'Tree 2', 'mesh 2 MB'), N('t3', 0, 2, '🌳', 'Tree 3', 'mesh 2 MB'), N('r', 2.4, 1, '🧠', 'Memory', '6 MB')],
      steps: [
        { say: 'Every tree object carries its own copy of the 2 MB oak mesh.', go: [['t1', 'r', '2 MB', 'warn', 0], ['t2', 'r', '+2 MB', 'warn', 1], ['t3', 'r', '+2 MB', 'warn', 2]], set: { r: 'warn' } },
        { say: 'Those copies are byte-for-byte identical.', set: { t1: 'hot', t2: 'hot', t3: 'hot' } },
        { say: 'A million trees would need 2 TB of memory.', set: { r: { s: 'bad', sub: '2 TB needed' }, t1: '', t2: '', t3: { icon: '🌲', label: '…1,000,000', sub: 'mesh 2 MB' } } },
      ],
    },
    with: {
      nodes: [N('t1', 0, 0, '📍', 'Tree 1', 'x, y, size'), N('t2', 0, 1, '📍', 'Tree 2', 'x, y, size'), N('t3', 0, 2, '📍', 'Tree 3', 'x, y, size'), N('f', 1.5, 1, '🏭', 'treeType()', 'cache is empty'), N('o', 3, 1, '🌳', 'Oak type', '2 MB, shared', { hidden: true })],
      steps: [
        { say: 'The first oak asks for its type. It is not cached, so the mesh is loaded once.', code: 'if (!types.has(key))', show: ['o'], go: [['t1', 'f', 'oak?', 'info', 0], ['f', 'o', 'load', 'warn', 1]], set: { f: { s: 'hot', sub: 'oak cached' } } },
        { say: 'Every other oak gets a pointer to the same shared object.', code: 'return types.get(key)', go: [['t2', 'f', 'oak?', 'info', 0], ['t3', 'f', 'oak?', 'info', 0], ['f', 'o', 'same one', 'ok', 1]], set: { o: 'ok', f: 'ok' } },
        { say: 'A tree keeps only what is unique to it: where it stands and how big it is.', code: 'constructor(x, y, size, type)', set: { t1: 'hot', t2: 'hot', t3: 'hot' } },
        { say: 'A million trees now need one mesh plus a few megabytes of positions.', code: '// 1M small Tree objects', set: { t1: 'ok', t2: 'ok', t3: { s: 'ok', label: '…1,000,000' }, o: { s: 'ok', sub: '2 MB in total' } } },
      ],
    },
  },
  proxy: {
    without: {
      nodes: [N('a', 0, 0, '👩‍💼', 'Manager', ''), N('g', 0, 2, '🕶️', 'Visitor', ''), N('r', 2.8, 1, '📊', 'Report', '50 MB')],
      steps: [
        { say: 'Opening the screen loads the whole 50 MB report, even if nobody reads it.', go: [['r', 'a', '50 MB', 'warn']], set: { a: { s: 'warn', sub: 'waiting…' } } },
        { say: 'Nothing stands in front of it, so a visitor can open it too.', go: [['g', 'r', 'read()', 'info', 0], ['r', 'g', 'secret data', 'bad', 1]], set: { r: 'bad', g: { s: 'bad', sub: 'sees everything' } } },
        { say: 'You could add checks to every caller, but it only takes one that forgets.' },
      ],
    },
    with: {
      nodes: [N('a', 0, 0, '👩‍💼', 'Manager', ''), N('g', 0, 2, '🕶️', 'Visitor', ''), N('p', 1.5, 1, '🕵️', 'ReportProxy', 'same read()'), N('r', 3, 1, '📊', 'Report', 'not loaded', { s: 'off' })],
      steps: [
        { say: 'Callers get a proxy. It looks like the report but is tiny and instant to create.', code: 'constructor(id, user)', set: { p: 'hot' } },
        { say: 'A visitor calls read(). The proxy checks first and says no.', code: "if (!this.user.can('reports:read'))", go: [['g', 'p', 'read()', 'info', 0], ['p', 'g', '403', 'block', 1]], set: { g: 'bad' } },
        { say: 'The manager is allowed. Only now is the heavy report loaded.', code: 'this.#real ??= new Report', go: [['a', 'p', 'read()', 'info', 0], ['p', 'r', 'load', 'warn', 1], ['p', 'a', 'report', 'ok', 2]], set: { r: { s: 'ok', sub: 'loaded once' }, a: 'ok' } },
        { say: 'The next read reuses it. Neither the caller nor the report had to change.', code: 'return this.#real.read()', go: [['a', 'p', 'read()', 'info', 0], ['p', 'a', 'instant ⚡', 'ok', 1]], set: { p: 'ok' } },
      ],
    },
  },
};
