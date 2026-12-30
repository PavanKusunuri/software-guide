/* Lesson 18, "The words architects use": one small shop, followed through every idea. */
import { N, Z } from '../../aws/content/helpers.js';

const MIXED = `app.post('/orders', async (req, res) => {
  const { items, userId } = req.body;
  if (!items?.length) return res.status(400).send('Your cart is empty');

  let total = 0;
  for (const item of items) {
    const found = await db.query('SELECT price FROM products WHERE id = $1', [item.id]);
    total += found.rows[0].price * item.qty;
  }
  if (total < 50) total += 5;                 // the shipping rule

  await db.query('INSERT INTO orders (user_id, total) VALUES ($1, $2)', [userId, total]);
  await payments.charge(userId, total);
  await mailer.send(userId, 'Thanks for your order');
  res.status(201).json({ total });
});`;

const LAYERED = `// controller: speaks HTTP, knows no rules
app.post('/orders', async (req, res) => {
  const order = await orderService.place(req.userId, req.body.items);
  res.status(201).json({ total: order.total });
});

// service: the rules. No HTTP, no SQL.
class OrderService {
  constructor(repo, payments, mailer) { Object.assign(this, { repo, payments, mailer }); }
  async place(userId, items) {
    if (!items?.length) throw new EmptyCart();
    let total = sum(items, await this.repo.prices(items));
    if (total < 50) total += 5;               // the shipping rule
    const order = await this.repo.savePending(userId, total);
    await this.payments.charge(userId, total);
    await this.repo.markPaid(order.id);
    await this.mailer.orderPlaced(userId);
    return { total };
  }
}

// repository: the only place that writes SQL
class OrderRepository {
  prices(items) { /* SELECT id, price FROM products WHERE id = ANY($1) */ }
  savePending(userId, total) { /* INSERT INTO orders ... */ }
  markPaid(orderId) { /* UPDATE orders SET status = 'paid' ... */ }
}`;

const one = {
  title: 'Follow one order through the code',
  intro: 'The same feature written twice. Press play, or step through it, and watch which lines run.',
  modes: [
    {
      id: 'without', label: '🍝 All in one handler', code: { title: 'routes.js', lang: 'js', src: MIXED },
      scene: {
        nodes: [N('u', 0, 1, '🧑', 'Browser', 'the customer'), N('h', 1.5, 1, '🍝', 'One handler', 'does every job'), N('db', 3, 0, '🗄️', 'Database', 'PostgreSQL'), N('pay', 3, 1, '💳', 'Payments', 'outside company'), N('mail', 3, 2, '✉️', 'Email', 'outside company')],
        steps: [
          { say: 'A request arrives. One function receives it and will do every job itself.', go: [['u', 'h', 'POST /orders', 'info']], set: { h: 'hot' }, hl: [[1, 3]] },
          { say: 'It fetches prices with SQL, written right in the middle of the web code.', go: [['h', 'db', 'SELECT price', 'info']], hl: [[5, 9]] },
          { say: 'The shipping rule, the part the business really cares about, is one line buried between SQL and HTTP.', set: { h: { s: 'warn', sub: 'rule buried here' } }, hl: [10] },
          { say: 'Then it saves, charges and emails, all from the same place.', go: [['h', 'db', 'INSERT', 'info', 0], ['h', 'pay', 'charge', 'info', 1], ['h', 'mail', 'email', 'info', 2]], hl: [[12, 14]] },
          { say: 'To test “under 50 pays shipping” you now need a web server, a database, a payment account and a mail server.', set: { h: { s: 'bad', sub: 'hard to test' }, db: 'warn', pay: 'warn', mail: 'warn' }, hl: [10] },
        ],
      },
    },
    {
      id: 'with', label: '🍰 Split into layers', code: { title: 'controller.js · service.js · repository.js', lang: 'js', src: LAYERED },
      scene: {
        nodes: [N('u', 0, 0, '🧑', 'Browser', 'the customer'), N('c', 1, 0, '🚪', 'Controller', 'speaks HTTP'), N('s', 2, 0, '🧠', 'OrderService', 'the rules'), N('r', 3, 0, '📒', 'Repository', 'writes SQL'), N('db', 3, 2, '🗄️', 'Database', 'PostgreSQL'), N('pay', 2, 2, '💳', 'Payments', 'outside company'), N('mail', 1, 2, '✉️', 'Email', 'outside company')],
        steps: [
          { say: 'The same request now reaches a controller. Its only job is HTTP: read the request, send the reply.', go: [['u', 'c', 'POST', 'info']], set: { c: 'hot' }, hl: [[1, 5]] },
          { say: 'It hands plain values to the service. No request object and no status codes travel any deeper.', go: [['c', 's', 'items', 'info']], set: { c: 'ok', s: 'hot' }, hl: [3] },
          { say: 'The service asks the repository for prices. It cannot tell whether they come from PostgreSQL, a file or a test.', go: [['s', 'r', 'prices?', 'info', 0], ['r', 'db', 'SELECT', 'info', 1]], set: { r: 'hot' }, hl: [12, 24] },
          { say: 'The shipping rule sits alone, in code with no SQL and no HTTP. This is the business logic.', set: { r: 'ok', s: { s: 'hot', sub: 'applies shipping' } }, hl: [13] },
          { say: 'It saves a pending order, charges, marks it paid and sends the email, each through a helper it was handed.', go: [['s', 'r', 'save', 'info', 0], ['s', 'pay', 'charge', 'info', 1], ['s', 'mail', 'email', 'info', 2]], hl: [[14, 17]] },
          { say: 'To test the rule, hand the service fakes. No server, no database, no money, and the test runs in milliseconds.', set: { s: 'ok', r: { label: 'Fake repo', sub: 'a list in memory', icon: '🧪', s: 'ok' }, pay: { label: 'Fake payments', sub: 'charges nobody', icon: '🧪', s: 'ok' }, mail: { label: 'Fake email', sub: 'sends nothing', icon: '🧪', s: 'ok' }, db: 'off', c: 'dim', u: 'dim' }, hl: [9, 13] },
        ],
      },
    },
  ],
};

const two = {
  title: 'The day something changes',
  intro: 'Architecture is about how far a change spreads. Here are two changes every shop makes sooner or later.',
  modes: [
    {
      id: 'without', label: '😖 Rules copied around',
      scene: {
        nodes: [N('w', 0, 0, '🖥️', 'Website', ''), N('m', 0, 2, '📱', 'Mobile app', ''), N('a', 1.5, 0, '🍝', 'Web handler', 'rule + SQL'), N('b', 1.5, 2, '🍝', 'Mobile handler', 'rule copy + SQL'), N('db', 3, 1, '🗄️', 'MySQL', 'database')],
        steps: [
          { say: 'The website and the app each have their own handler, each with its own copy of the shipping rule and its own SQL.', go: [['w', 'a', 'order', 'info'], ['m', 'b', 'order', 'info'], ['a', 'db', 'SQL', 'info', 1], ['b', 'db', 'SQL', 'info', 1]] },
          { say: 'Marketing says: free shipping from 30, not 50. Someone updates the web copy and forgets the other one.', set: { a: { s: 'ok', sub: 'free from 30' }, b: { s: 'bad', sub: 'still 50' }, m: 'bad' } },
          { say: 'The same basket now costs different amounts on the web and on the phone. Customers notice before you do.', go: [['b', 'm', 'pay shipping', 'bad']] },
          { say: 'Later you move to PostgreSQL. Every handler has to be opened and retested, because SQL is everywhere.', set: { db: { label: 'PostgreSQL', s: 'warn' }, a: { s: 'warn', sub: 'rewrite' }, b: { s: 'warn', sub: 'rewrite' } } },
        ],
      },
    },
    {
      id: 'with', label: '✅ One home for each job',
      scene: {
        nodes: [N('w', 0, 0, '🖥️', 'Website', ''), N('m', 0, 2, '📱', 'Mobile app', ''), N('a', 1, 0, '🚪', 'Web controller', 'HTTP only'), N('b', 1, 2, '🚪', 'Mobile API', 'HTTP only'), N('s', 2, 1, '🧠', 'OrderService', 'free from 50'), N('r', 3, 1, '📒', 'Repository', 'all the SQL'), N('db', 3, 2, '🗄️', 'MySQL', 'database')],
        steps: [
          { say: 'Both front doors call the same service. The rule exists in exactly one place.', go: [['w', 'a', 'order', 'info', 0], ['a', 's', 'place', 'info', 1], ['m', 'b', 'order', 'info', 0], ['b', 's', 'place', 'info', 1]] },
          { say: 'Free shipping from 30: one line changes, and web and mobile agree at once.', set: { s: { s: 'ok', sub: 'free from 30' } }, go: [['s', 'a', 'free ✓', 'ok'], ['s', 'b', 'free ✓', 'ok']] },
          { say: 'Move to PostgreSQL: only the repository is rewritten. The rules and both front doors never notice.', set: { db: { label: 'PostgreSQL', s: 'ok' }, r: { s: 'warn', sub: 'rewritten' } }, go: [['s', 'r', 'save', 'info', 0], ['r', 'db', 'new SQL', 'ok', 1]] },
          { say: 'That is the whole point: decide in advance how far a change is allowed to spread.', set: { r: 'ok', a: 'ok', b: 'ok' } },
        ],
      },
    },
  ],
};

const MODULES = () => [N('u', 0, 0, '🧑', 'Customer', ''), N('o', 1, 0, '🛒', 'Orders', ''), N('p', 2, 0, '💳', 'Payments', ''), N('e', 3, 0, '✉️', 'Email', '')];

const three = {
  title: 'One program, or many?',
  intro: 'The same three features, deployed three ways.',
  modes: [
    {
      id: 'map', label: '🧱 Monolith',
      scene: {
        zones: [Z(1, 0, 3, 0, 'One program · one deploy', 'vpc')],
        nodes: [...MODULES(), N('db', 2, 2, '🗄️', 'One database', 'all the tables')],
        steps: [
          { say: 'Orders, payments and email are folders inside one program, sharing one database.', go: [['u', 'o', 'buy', 'info', 0], ['o', 'db', 'SQL', 'info', 1]] },
          { say: 'They talk by calling functions: it takes nanoseconds and cannot get lost on the way.', go: [['o', 'p', 'call', 'ok', 0], ['p', 'e', 'call', 'ok', 1]] },
          { say: 'But they share one fate. A memory leak in the email code crashes the process, and checkout goes down with it.', set: { e: { s: 'bad', sub: 'memory leak' }, o: 'bad', p: 'bad' } },
          { say: 'Run several copies behind a load balancer and a monolith scales a long way. “Monolith” does not mean “one server”.', set: { e: { s: 'ok', sub: '' }, o: 'ok', p: 'ok', db: 'ok' } },
        ],
      },
    },
    {
      id: 'with', label: '🚪 Modular monolith',
      scene: {
        zones: [Z(1, 0, 1, 2, 'Orders', 'private'), Z(2, 0, 2, 2, 'Payments', 'private'), Z(3, 0, 3, 2, 'Email', 'private')],
        nodes: [...MODULES(), N('od', 1, 2, '📋', 'orders table', ''), N('pd', 2, 2, '📋', 'payments table', ''), N('ed', 3, 2, '📋', 'emails table', '')],
        steps: [
          { say: 'Still one program and one deploy, but each module has a small public door and keeps the rest private.', go: [['u', 'o', 'buy', 'info', 0], ['o', 'od', 'own data', 'ok', 1]] },
          { say: 'Orders wants money taken. It calls the Payments door, `charge()`, and cannot see how it works.', go: [['o', 'p', 'charge()', 'ok', 0], ['p', 'pd', 'save', 'ok', 1]] },
          { say: 'Reading another module’s table is forbidden. That shortcut is how modules quietly become glued together.', go: [['o', 'pd', 'SELECT', 'block']] },
          { say: 'Most teams should aim here: clear walls, one thing to deploy, and a module can be moved out later if it must.', set: { o: 'ok', p: 'ok', e: 'ok' } },
        ],
      },
    },
    {
      id: 'key', label: '🛰️ Microservices',
      scene: {
        zones: [Z(1, 0, 1, 2, 'Service 1', 'public'), Z(2, 0, 2, 2, 'Service 2', 'public'), Z(3, 0, 3, 2, 'Service 3', 'public')],
        nodes: [...MODULES(), N('od', 1, 2, '🗄️', 'Orders DB', ''), N('pd', 2, 2, '🗄️', 'Payments DB', ''), N('ed', 3, 2, '🗄️', 'Email DB', '')],
        steps: [
          { say: 'Each part is now its own program, with its own database, deployed whenever its team likes.', go: [['u', 'o', 'buy', 'info', 0], ['o', 'od', 'save', 'ok', 1]] },
          { say: 'The function call became a network call. It takes milliseconds, and it can be slow, lost or answered twice.', go: [['o', 'p', 'HTTPS', 'warn', 0], ['p', 'pd', 'save', 'info', 1]] },
          { say: 'Email is down. Orders and payments carry on, but only because checkout was designed not to wait for it.', set: { e: { s: 'bad', sub: 'down' }, ed: 'dim', o: 'ok', p: 'ok' } },
          { say: 'The bill: three deploy pipelines, three databases, no single transaction, and tracing to follow one request.', set: { e: { s: 'warn', sub: '' }, ed: 'warn', od: 'warn', pd: 'warn', o: 'warn', p: 'warn' } },
        ],
      },
    },
  ],
};

const four = {
  title: 'Call and wait, or announce an event?',
  intro: 'After an order, several other things must happen. How they are told decides what the customer feels.',
  modes: [
    {
      id: 'without', label: '📞 Direct calls',
      scene: {
        nodes: [N('u', 0, 1, '🧑', 'Customer', 'watching a spinner'), N('o', 1, 1, '🛒', 'Orders', ''), N('e', 2.5, 0, '✉️', 'Email', '300 ms'), N('s', 2.5, 1, '📦', 'Warehouse', '200 ms'), N('a', 2.5, 2, '📊', 'Analytics', '500 ms')],
        steps: [
          { say: 'Orders calls each service in turn and waits for every answer.', go: [['u', 'o', 'buy', 'info', 0], ['o', 'e', 'send', 'info', 1], ['o', 's', 'pack', 'info', 2], ['o', 'a', 'record', 'info', 3]] },
          { say: 'The customer waits through all of it. The times add up: about a full second before “Thank you”.', set: { o: { s: 'warn', sub: 'waiting 1,000 ms' }, u: 'warn' } },
          { say: 'Email is down, so the whole order fails, although the money and the warehouse were fine.', set: { e: { s: 'bad', sub: 'down' }, o: 'bad', u: 'bad' }, go: [['o', 'e', 'send', 'block']] },
        ],
      },
    },
    {
      id: 'with', label: '📣 Publish an event',
      scene: {
        nodes: [N('u', 0, 1, '🧑', 'Customer', ''), N('o', 1, 1, '🛒', 'Orders', ''), N('b', 2, 1, '📮', 'Broker', 'holds messages'), N('e', 3, 0, '✉️', 'Email', ''), N('s', 3, 1, '📦', 'Warehouse', ''), N('a', 3, 2, '📊', 'Analytics', '')],
        steps: [
          { say: 'Orders saves the order, announces “order placed” and answers the customer at once.', go: [['u', 'o', 'buy', 'info', 0], ['o', 'b', 'event', 'key', 1], ['o', 'u', 'done ✓', 'ok', 2]], set: { u: 'ok' } },
          { say: 'The broker gives a copy to everyone who subscribed. Orders does not even know who they are.', go: [['b', 'e', 'copy', 'key'], ['b', 's', 'copy', 'key'], ['b', 'a', 'copy', 'key']] },
          { say: 'Email goes down. Its messages wait in the broker, and customers keep ordering.', set: { e: { s: 'bad', sub: 'down' }, b: { s: 'warn', sub: '3 waiting' } } },
          { say: 'Email returns and catches up. The price of events: things happen a little later, and a message can arrive twice.', set: { e: { s: 'ok', sub: 'catching up' }, b: { s: 'ok', sub: 'holds messages' } }, go: [['b', 'e', 'redeliver', 'ok']] },
        ],
      },
    },
  ],
};

export default {
  watch: [one, two, three, four],
  more: [
    {
      h: 'The one rule behind every architecture style',
      p: [
        'Draw an arrow from a file to each thing it imports. An architecture is a rule about **which way those arrows may point**. The business rules change for business reasons; web frameworks and databases change for technical reasons. Keep the arrows so that a technical change does not force you to edit a rule.',
        'The test below is only possible because `OrderService` imports nothing about the web or the database. It receives helpers that look right and does not care what they really are.',
      ],
      code: { title: 'Testing a business rule with no server and no database', lang: 'js', src: `test('a 40 basket pays 5 shipping', async () => {
  let charged;
  const repo     = { prices: async () => ({ book: 40 }), savePending: async () => ({ id: 1 }), markPaid: async () => {} };
  const payments = { charge: async (user, amount) => { charged = amount; } };
  const mailer   = { orderPlaced: async () => {} };

  const service = new OrderService(repo, payments, mailer);
  await service.place('ann', [{ id: 'book', qty: 1 }]);

  expect(charged).toBe(45);
});` },
      after: ['Handing the helpers in from outside is **dependency injection**. An interface the rules define for something they need ("give me prices") is a **port**; the class that does it with a real database is an **adapter**. Those two words are all there is to hexagonal architecture.'],
    },
    {
      h: 'The styles you will hear named',
      table: {
        head: ['Style', 'Who may know about whom', 'Fits when'],
        rows: [
          ['Layered', 'Each layer calls only the one below: controller → service → repository.', 'Most web apps. The easiest to explain to a new teammate.'],
          ['Hexagonal (ports and adapters)', 'The rules know nothing outside. They declare ports; adapters plug into them.', 'Many ways in and out (web, queue, CLI), or rules that need heavy testing.'],
          ['Clean / onion', 'Rings, with the rules in the centre. Imports point inwards only.', 'A large, long-lived domain with a team that will keep the discipline.'],
          ['MVC', 'Splits the screen side into model (data), view (what you see) and controller (what you did).', 'Server-rendered frameworks such as Rails, Django or Laravel.'],
        ],
      },
    },
    {
      h: 'Monolith, modular monolith, microservices',
      table: {
        head: ['', 'Monolith', 'Modular monolith', 'Microservices'],
        rows: [
          ['Deploy', 'One unit', 'One unit', 'Each service alone'],
          ['Parts talk by', 'Function calls', 'Function calls through public doors', 'Network calls or events'],
          ['Data', 'Shared tables', 'One database, each table has one owner', 'A database per service'],
          ['All or nothing', 'One transaction', 'One transaction', 'No shared transaction: you write the undo steps'],
          ['A part crashes', 'Everything stops', 'Everything stops', 'Others can carry on, if designed to'],
          ['Choose it when', 'Small team, product still changing', 'Growing team, boundaries getting clear', 'Teams block each other’s releases, or parts need very different scaling'],
        ],
      },
      after: ['A useful order: start with a monolith, draw module walls as you learn what the parts really are, and move a module out only when you can name the problem it solves.'],
    },
    {
      h: 'The rest of the vocabulary, with the same shop',
      list: [
        ['Domain', 'The subject your software is about. Here: products, baskets, orders, refunds, shipping.'],
        ['Entity', 'A thing with an identity that lasts. Order #981 is still order #981 after its status changes.'],
        ['Value object', 'A thing that is only its value. "20 EUR" equals any other "20 EUR".'],
        ['DTO', 'A plain bag of fields for crossing a boundary: the JSON you send to the app, without your internal columns.'],
        ['Controller', 'The front door. Turns `POST /orders` into a call to `orderService.place()`.'],
        ['Service', 'Carries out one job of the business: place an order, issue a refund.'],
        ['Repository', 'Looks like a collection of orders; hides the SQL.'],
        ['Middleware', 'Steps every request passes before your handler: logging, sign-in check, rate limit.'],
        ['Coupling', 'How much one part relies on the insides of another. `Orders` reading the `payments` table is high coupling.'],
        ['Cohesion', 'How well the things in one module belong together. A `utils` folder has almost none.'],
        ['Bounded context', 'A part of the business with its own meaning of the words. "Product" means a description to the catalogue and a weight and shelf to the warehouse.'],
        ['API gateway', 'One public address in front of many services; it sends `/orders` to one and `/users` to another.'],
        ['Event', 'A fact in the past tense: `OrderPlaced`. A command such as `ChargeCard` asks for something to happen.'],
        ['Eventual consistency', 'The warehouse learns about the order a moment after the customer does. Both agree shortly.'],
      ],
    },
  ],
  mistakes: [
    ['Business rules in the controller', 'It works until a second caller appears: a mobile API, a nightly job, an admin tool. Then the rule gets copied, and the copies drift apart.'],
    ['Layers that only pass things along', 'If `getUser` in the service just calls `getUser` in the repository, the extra layer earns nothing for that call. Add structure where there are rules.'],
    ['Microservices that share a database', 'No one can change a table without asking every team. You pay for the network and get none of the independence.'],
    ['A "distributed monolith"', 'Services that must be released together, or call each other five deep to answer one request. It fails like many programs and changes like one.'],
    ['Splitting before you understand the domain', 'Moving a wrong boundary between folders is a refactor. Moving it between services and databases is a migration project.'],
  ],
  asked: [
    ['Where would you put validation?', 'In two places, for two reasons. The controller checks **shape** (is `qty` a positive number?) and rejects junk early. The domain checks **rules** (can this customer order this much?), so they hold no matter which door the request came through.'],
    ['Monolith or microservices for a new product?', 'A modular monolith. The boundaries are not known yet and the team is small. I would move a module out when there is a concrete reason: a team blocked by shared releases, or one part that needs very different scaling or reliability.'],
    ['What is the difference between layered and hexagonal?', 'In layered code the business layer depends on the data layer. In hexagonal code that arrow is turned round: the domain declares the interface it needs and the database code implements it, so the domain depends on nothing outside.'],
    ['Two services must change their data together. How?', 'There is no shared transaction. Use a **saga**: a series of local transactions, each with an undo step, and an **outbox** so the event is published if, and only if, the local change was saved. First ask whether the two really should be one service.'],
  ],
  checks: [
    { q: 'Your `OrderService` reads `req.headers` to find the user. What is the problem?', options: ['Headers are too slow to read', 'The rules now depend on HTTP, so a queue worker or test cannot call them', 'Services may not know users exist', 'Nothing: it saves a parameter'], answer: 1, why: 'Pass `userId` in as a plain value. Only the controller should know a request had headers.' },
    { q: 'Two "separate" services both write to the `orders` table. What have you lost?', options: ['The ability to use SQL', 'Independence: neither can change the table safely alone', 'All network calls', 'Nothing, sharing is recommended'], answer: 1, why: 'A shared table is a hidden contract between teams. Give it one owner and let the other ask.' },
  ],
};
