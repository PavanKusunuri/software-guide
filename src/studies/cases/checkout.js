// Case study: charge the buyer exactly once. Pure data + pure simulation (no React).

function run(scenario, on) {
  const s = { charges: 0, orders: 0, ledger: 0, shipments: 0 };
  const steps = [];
  const say = (from, to, text, kind = 'ok') => steps.push({ from, to, text, kind, state: { ...s } });

  if (scenario === 'double') {
    say('buyer', 'api', 'Taps “Pay ₹2,499”');
    say('buyer', 'api', 'Taps again, the button looked stuck', 'warn');
    s.orders = 1; say('api', 'db', on.idem ? 'INSERT order with idempotency key K1' : 'INSERT order #1');
    if (on.idem) say('db', 'api', 'Second request: key K1 already exists, return the first result', 'guard');
    else if (on.unique) say('db', 'api', 'Second insert breaks UNIQUE(cart_id): rejected', 'guard');
    else { s.orders = 2; say('api', 'db', 'INSERT order #2 for the same cart', 'bad'); }
    s.charges = 1; say('api', 'psp', 'Charge ₹2,499');
    if (!on.idem && !on.unique) { s.charges = 2; say('api', 'psp', 'Charge ₹2,499 again', 'bad'); }
    s.ledger = s.charges; s.shipments = s.orders;
    say('api', 'buyer', 'Payment successful');
  }

  if (scenario === 'timeout') {
    s.orders = 1; say('api', 'db', 'Save order as PENDING');
    s.charges = 1; say('api', 'psp', on.idem ? 'Charge ₹2,499, key K1' : 'Charge ₹2,499');
    say('psp', 'api', 'Reply lost: the network times out. Charged or not? Unknown.', 'warn');
    if (on.reconcile) say('api', 'psp', 'Ask first: “what happened to order 77?” → already charged', 'guard');
    else {
      say('api', 'psp', on.idem ? 'Retry with the same key K1' : 'Retry: charge ₹2,499', on.idem ? 'ok' : 'bad');
      if (on.idem) say('psp', 'api', 'Key K1 seen: here is the original charge, nothing new taken', 'guard');
      else s.charges = 2;
    }
    s.ledger = s.charges; s.shipments = 1;
    say('api', 'db', 'Mark order PAID');
  }

  if (scenario === 'crash') {
    if (on.reconcile) { s.orders = 1; say('api', 'db', 'Save order as PENDING before calling the gateway'); }
    s.charges = 1; say('api', 'psp', 'Charge ₹2,499');
    say('api', 'api', 'Server crashes before it can write the result', 'bad');
    if (on.reconcile) {
      say('worker', 'db', 'Sweeper: which orders are still PENDING?', 'guard');
      say('worker', 'psp', 'Status of that order? → charged', 'guard');
      s.ledger = 1; s.shipments = 1; say('worker', 'db', 'Mark PAID and ship', 'guard');
    } else say('db', 'buyer', 'No record of any order. Money is gone, nothing arrives.', 'bad');
  }

  if (scenario === 'webhook') {
    s.orders = 1; s.charges = 1; say('api', 'psp', 'Charge ₹2,499');
    s.ledger = 1; s.shipments = 1; say('psp', 'api', 'Webhook evt_9: payment captured');
    say('psp', 'api', 'Webhook evt_9 again (your 200 reply was slow)', 'warn');
    if (on.unique) say('api', 'db', 'INSERT evt_9 violates UNIQUE(event_id): ignore it', 'guard');
    else { s.ledger = 2; s.shipments = 2; say('api', 'db', 'Books the money and ships a second time', 'bad'); }
  }

  if (scenario === 'publish') {
    s.orders = 1; s.charges = 1; say('api', 'psp', 'Charge ₹2,499');
    s.ledger = 1; say('api', 'db', on.outbox ? 'One transaction: mark PAID + write “ship it” into outbox' : 'Mark order PAID');
    say('api', 'api', 'Crash before the message reaches the queue', 'bad');
    if (on.outbox) {
      say('worker', 'db', 'Relay reads unsent outbox rows', 'guard');
      s.shipments = 1; say('worker', 'queue', 'Publishes “ship order 77”', 'guard');
    } else say('queue', 'buyer', 'No message was ever sent. Paid, never shipped.', 'bad');
  }

  if (scenario === 'redeliver') {
    s.orders = 1; s.charges = 1; s.ledger = 1; say('api', 'queue', 'Publish “ship order 77”');
    say('queue', 'worker', 'Deliver message m1');
    s.shipments = 1; say('worker', 'db', on.dedupe ? 'Record m1 as done + create shipment, together' : 'Create shipment');
    say('worker', 'queue', 'Worker dies before acknowledging', 'warn');
    say('queue', 'worker', 'Deliver message m1 again', 'warn');
    if (on.dedupe) say('worker', 'db', 'm1 already done: just acknowledge', 'guard');
    else { s.shipments = 2; say('worker', 'db', 'Creates a second shipment', 'bad'); }
  }

  const ok = s.charges === 1 && s.orders === 1 && s.ledger === 1 && s.shipments === 1;
  return { steps, ok };
}

const nodes = [
  { id: 'users', icon: '🛒', label: 'Buyers', x: 80, y: 200 },
  { id: 'lb', icon: '🚦', label: 'Load balancer', x: 250, y: 200 },
  { id: 'api', icon: '🖥️', label: 'Checkout API', x: 440, y: 200 },
  { id: 'db', icon: '🗄️', label: 'Orders DB', x: 650, y: 330 },
  { id: 'replica', icon: '📖', label: 'Read replica', x: 860, y: 330 },
  { id: 'cache', icon: '⚡', label: 'Idempotency cache', x: 650, y: 200 },
  { id: 'queue', icon: '📬', label: 'Queue', x: 440, y: 350 },
  { id: 'worker', icon: '🔧', label: 'Workers + sweeper', x: 250, y: 350 },
  { id: 'psp', icon: '💳', label: 'Payment gateway', x: 650, y: 70 },
];
const edges = [
  ['users', 'lb'], ['lb', 'api'], ['users', 'api', ['lb']], ['api', 'db'], ['api', 'psp'], ['api', 'cache'],
  ['api', 'queue'], ['queue', 'worker'], ['db', 'replica'], ['worker', 'psp'],
];

export default {
  id: 'checkout', icon: '💳', name: 'Charge Once', accent: '#2ecc71',
  tag: 'Payments that never double-charge',
  headline: 'One buyer, one tap, one charge. Even when everything retries.',
  story: 'A shop’s festival sale. Phones drop signal, buyers tap twice, gateways time out, servers die halfway. Your job: the money moves once and the parcel ships once.',
  facts: [['Peak checkouts', '5,000 / s'], ['Money rule', 'Never charge twice'], ['Order rule', 'Paid means shipped']],
  nodes, edges,
  grow: {
    start: ['users', 'api', 'db', 'psp'],
    stages: [
      { hot: 'db', traffic: '50 checkouts/s', title: 'Buyers report being charged twice', symptom: 'Support is flooded. Logs show the same cart submitted twice, 300 ms apart.',
        options: [
          { name: 'Idempotency key + unique constraint', right: true, why: 'The client sends one key per purchase; the database refuses a second row with it. No new server needed: a correctness bug is fixed with a rule, not with hardware.' },
          { name: 'Disable the button after a click', why: 'Good manners, not a guarantee. App retries, proxies and a second device still send duplicates.' },
          { name: 'Add more API servers', why: 'Duplicates are not caused by load. More servers would process both copies even faster.' },
        ] },
      { hot: 'api', traffic: '500 checkouts/s', title: 'API CPU pinned at 100%', symptom: 'Requests queue up and time out. The database is relaxed at 20% CPU.',
        add: ['lb'], options: [
          { name: 'Load balancer + more API servers', right: true, why: 'The API keeps no state, so it scales sideways. This also removes a single point of failure.' },
          { name: 'Shard the database', why: 'The database is idle. Sharding is the most expensive change you can make and solves nothing here.' },
          { name: 'Add a cache', why: 'Checkout is mostly writes and gateway calls. A cache cannot absorb those.' },
        ] },
      { hot: 'api', traffic: '1,200 checkouts/s', title: 'Confirmation emails slow every payment', symptom: 'Checkout waits for email, invoice and warehouse calls. p99 is 6 s.',
        add: ['queue', 'worker'], options: [
          { name: 'Queue + background workers', right: true, why: 'The buyer only needs “payment confirmed”. Everything else can happen seconds later and be retried on failure.' },
          { name: 'Bigger API machines', why: 'The time is spent waiting on other services, not computing. A bigger CPU waits just as long.' },
          { name: 'Cache the email service', why: 'Sending an email is an action. There is nothing to cache.' },
        ] },
      { hot: 'queue', traffic: '2,500 checkouts/s', title: 'Some paid orders never ship', symptom: 'A deploy killed servers between “mark paid” and “publish message”.',
        add: [], options: [
          { name: 'Transactional outbox + sweeper', right: true, why: 'Write the message into the same database transaction as the order, then relay it. Either both exist or neither.' },
          { name: 'Publish to the queue first', why: 'Now you can ship orders whose database write failed. The two writes are still not atomic.' },
          { name: 'A second queue for safety', why: 'Two places to lose a message instead of one.' },
        ] },
      { hot: 'db', traffic: '4,000 checkouts/s', title: '“My orders” pages starve checkout', symptom: 'Order-history reads eat database connections during the sale.',
        add: ['replica'], options: [
          { name: 'Read replica for history pages', right: true, why: 'History may be a second stale. Payment decisions still read the primary.' },
          { name: 'Read payment status from the replica', why: 'Replication lag would show “unpaid” for a paid order and invite a second payment.' },
          { name: 'Shard by user', why: 'Possible later, but reads alone do not justify the complexity yet.' },
        ] },
      { hot: 'db', traffic: '5,000 checkouts/s', title: 'Duplicate checks hammer the primary', symptom: 'Retry storms mean many requests only ask “did I already do this?”.',
        add: ['cache'], options: [
          { name: 'Cache idempotency results (DB still decides)', right: true, why: 'Repeat requests are answered in about a millisecond. If the cache is wiped, the unique constraint still protects the money.' },
          { name: 'Keep idempotency keys only in the cache', why: 'A restart or eviction forgets the keys, and retries charge again.' },
          { name: 'Reject all retries', why: 'A buyer whose reply was lost could never learn that they paid.' },
        ] },
    ],
  },
  once: {
    actors: [['buyer', '🛒 Buyer'], ['api', '🖥️ API'], ['db', '🗄️ DB'], ['psp', '💳 Gateway'], ['queue', '📬 Queue'], ['worker', '🔧 Worker']],
    scenarios: [['double', 'Double tap'], ['timeout', 'Gateway timeout'], ['crash', 'Crash after charge'], ['webhook', 'Webhook twice'], ['publish', 'Lost message'], ['redeliver', 'Redelivery']],
    guards: [
      ['idem', 'Idempotency key', 'Same key on every retry, to your API and the gateway'],
      ['unique', 'Unique constraints', 'One order per cart, one row per webhook event'],
      ['reconcile', 'PENDING + reconcile', 'Record intent first, ask the gateway when unsure'],
      ['outbox', 'Transactional outbox', 'Order and message saved together'],
      ['dedupe', 'Idempotent consumer', 'Workers remember what they finished'],
    ],
    counters: [['charges', 'Times charged'], ['orders', 'Orders'], ['ledger', 'Ledger entries'], ['shipments', 'Shipments']],
    target: { charges: 1, orders: 1, ledger: 1, shipments: 1 },
    lesson: 'Networks cannot deliver a message exactly once. You get exactly-once effects by retrying freely (at-least-once) and making every step safe to repeat.',
    run,
  },
  surge: {
    unit: 'requests/s', max: 40000, start: 2000, sloMs: 400,
    flows: [
      { id: 'pay', label: 'checkouts', share: 0.25, path: ['lb', 'api', 'cache', 'db', 'queue', 'worker'] },
      { id: 'read', label: 'order pages', share: 0.75, path: ['lb', 'api', 'replica', 'db'] },
    ],
    nodes: [
      { id: 'lb', cap: 50000, cost: 5, ms: 2, max: 2 },
      { id: 'api', cap: 1500, cost: 2, ms: 30, required: true, max: 40 },
      { id: 'cache', cap: 40000, cost: 3, ms: 1, max: 4, absorb: { pay: 0.3 } },
      { id: 'replica', cap: 6000, cost: 4, ms: 8, max: 8, absorb: { read: 0.95 } },
      { id: 'db', cap: 3000, cost: 12, ms: 12, required: true, max: 3 },
      { id: 'queue', cap: 20000, cost: 3, ms: 3, max: 3 },
      { id: 'worker', cap: 600, cost: 1, ms: 20, max: 20, buffer: true },
    ],
  },
  decide: [
    ['Load balancer', 'One server is near its limit, or one crash takes you down.', 'You have one instance with lots of headroom.', 'Sessions live in server memory.'],
    ['Queue', 'Work can finish after you reply (email, invoice, warehouse).', 'The user needs the answer right now.', 'Consumers are not idempotent.'],
    ['Read replica', 'Reads dominate and may be slightly stale.', 'The read decides money or stock.', 'You ignore replication lag.'],
    ['Cache', 'The same answer is asked for again and again.', 'It would be the only copy of something important.', 'It is wiped and nothing behind it enforces the rule.'],
    ['Shard', 'Writes exceed what one primary can do, after tuning.', 'You can still scale up, cache or add replicas.', 'A transaction needs rows on two shards.'],
  ],
};
