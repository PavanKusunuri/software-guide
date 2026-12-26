// Case study: a flash sale that never oversells.

const UNITS = 3;

function run(scenario, on) {
  const s = { sold: 0, stock: UNITS, dbHits: 0, held: 0 };
  const steps = [];
  const say = (from, to, text, kind = 'ok') => steps.push({ from, to, text, kind, state: { ...s } });
  const sell = () => { s.sold += 1; s.stock -= 1; };
  let target = UNITS;

  if (scenario === 'rush' || scenario === 'failover') {
    const buyers = 6;
    let redisLeft = UNITS;
    if (scenario === 'failover') {
      for (let i = 0; i < 2; i++) { if (on.gate) redisLeft -= 1; s.dbHits += 1; sell(); }
      say('buyers', 'db', '2 of 3 units sell normally');
      redisLeft = UNITS;
      say('redis', 'redis', on.gate ? 'Redis fails over and the replica is behind: counter jumps back to 3' : 'A cache node restarts mid-sale', 'warn');
    }
    say('buyers', 'api', `${buyers} buyers press “Buy” in the same instant`);
    if (!on.gate && !on.atomic) say('api', 'db', `All ${buyers} read “stock = ${s.stock}”. All decide to buy.`, 'warn');
    const seen = s.stock;
    for (let i = 1; i <= buyers; i++) {
      if (on.gate) {
        if (redisLeft <= 0) { say('redis', 'buyers', `Buyer ${i}: counter is 0 → sold out, in 1 ms`, 'guard'); continue; }
        redisLeft -= 1;
        say('api', 'redis', `Buyer ${i}: DECR → ${redisLeft} left, may continue`, 'guard');
      }
      s.dbHits += 1;
      if (on.atomic) {
        if (s.stock > 0) { sell(); say('api', 'db', `Buyer ${i}: UPDATE … WHERE stock > 0 → 1 row, sold`); }
        else say('db', 'buyers', `Buyer ${i}: 0 rows changed → sold out`, 'guard');
      } else if (on.gate || i <= buyers) {
        const oversold = s.sold >= UNITS;
        sell();
        say('api', 'db', `Buyer ${i}: writes the order (it read ${seen} earlier)`, oversold ? 'bad' : 'ok');
      }
    }
  }

  if (scenario === 'retry') {
    target = 1;
    say('buyers', 'api', 'Asha taps “Buy” (limit: one per customer)');
    s.dbHits = 1; sell(); say('api', 'db', on.idem ? 'Reserve 1 unit under key asha:sale1' : 'Reserve 1 unit');
    say('api', 'buyers', 'Reply lost on a weak network', 'warn');
    say('buyers', 'api', 'The app retries automatically', 'warn');
    if (on.idem) say('db', 'buyers', 'Key asha:sale1 exists: return the same reservation', 'guard');
    else { s.dbHits = 2; sell(); say('api', 'db', 'Reserves a second unit for Asha', 'bad'); }
  }

  if (scenario === 'abandon') {
    target = UNITS;
    for (let i = 0; i < UNITS; i++) { s.stock -= 1; s.held += 1; }
    s.dbHits = UNITS; say('buyers', 'db', 'All 3 units are reserved');
    s.held -= 2; s.sold = 2; say('buyers', 'pay', 'Two buyers pay');
    say('buyers', 'pay', 'The third closes the app at the payment screen', 'warn');
    say('buyers', 'api', 'Ravi is waiting and told “sold out”');
    if (on.expiry) {
      s.held = 0; s.stock = 1; say('db', 'db', 'Reservation expires after 5 minutes: unit returns to stock', 'guard');
      s.stock = 0; s.sold = 3; say('buyers', 'pay', 'Ravi buys it', 'guard');
    } else say('db', 'buyers', 'The unit is locked forever. You sold 2 of 3.', 'bad');
  }

  return { steps, ok: s.sold === target };
}

const nodes = [
  { id: 'users', icon: '🧑‍🤝‍🧑', label: 'Shoppers', x: 80, y: 200 },
  { id: 'cdn', icon: '🌍', label: 'CDN', x: 250, y: 70 },
  { id: 'room', icon: '🚪', label: 'Waiting room', x: 250, y: 200 },
  { id: 'api', icon: '🖥️', label: 'Sale API', x: 440, y: 200 },
  { id: 'gate', icon: '🧮', label: 'Stock counter', x: 650, y: 100 },
  { id: 'queue', icon: '📬', label: 'Order queue', x: 650, y: 290 },
  { id: 'db', icon: '🗄️', label: 'Inventory DB', x: 870, y: 290 },
  { id: 'replica', icon: '📖', label: 'Read replica', x: 870, y: 130 },
];
const edges = [['users', 'cdn'], ['users', 'room'], ['room', 'api'], ['users', 'api', ['room']], ['api', 'gate'], ['api', 'queue'], ['queue', 'db'], ['api', 'db'], ['db', 'replica']];

export default {
  id: 'flashsale', icon: '⚡', name: 'Flash Sale', accent: '#f5c542',
  tag: '1,000 phones, 2 million buyers',
  headline: '2,000,000 shoppers. 1,000 phones. Sell 1,000, not 1,001.',
  story: 'The sale opens at noon. Traffic goes from quiet to enormous in one second, and almost everyone will be disappointed. Disappoint them quickly and cheaply, and never sell what you do not have.',
  facts: [['Opening spike', '200k req/s'], ['Stock', '1,000 units'], ['Stock rule', 'Never below zero']],
  nodes, edges,
  grow: {
    start: ['users', 'api', 'db'],
    stages: [
      { hot: 'db', traffic: 'Test sale: 200 buyers', title: '1,040 orders for 1,000 phones', symptom: 'The code reads stock, checks it is above zero, then writes.',
        options: [
          { name: 'Atomic conditional update', right: true, why: 'UPDATE … SET stock = stock - 1 WHERE stock > 0 checks and writes in one step. Fix correctness before you scale.' },
          { name: 'Cache the stock number', why: 'A cached number is older than the truth, so it oversells even more.' },
          { name: 'Add API servers', why: 'More servers means more requests racing on the same read.' },
        ] },
      { hot: 'api', traffic: '20k req/s', title: 'The product page takes the site down', symptom: 'Images, price and description are fetched from your servers for every refresh.',
        add: ['cdn'], options: [
          { name: 'CDN for the static page', right: true, why: 'Identical for everyone, so serve it from the edge. Most of the spike never reaches you.' },
          { name: 'Read replica', why: 'You would still spend an API server and a query to return the same bytes each time.' },
          { name: 'Shard the database', why: 'One product lives on one shard anyway.' },
        ] },
      { hot: 'db', traffic: '80k req/s', title: 'Database drowning in losing requests', symptom: '999 of every 1,000 buyers will fail, but each one still locks the same row.',
        add: ['gate'], options: [
          { name: 'Atomic counter in Redis in front', right: true, why: 'DECR answers “sold out” in about a millisecond. Only about as many requests as there is stock reach the database, which still has the final say.' },
          { name: 'Read replicas', why: 'The contention is on writing one row. Replicas do not take writes.' },
          { name: 'Make Redis the only record of stock', why: 'A failover can lose recent writes. Money and stock need a durable record.' },
        ] },
      { hot: 'api', traffic: '120k req/s', title: 'Winners overwhelm order creation', symptom: 'Each winning request creates an order, reserves payment and calls the warehouse inline.',
        add: ['queue'], options: [
          { name: 'Queue the winners', right: true, why: 'Accept instantly, process at the speed the database likes. A queue turns a spike into a flat line.' },
          { name: 'Longer request timeouts', why: 'Connections pile up and the whole tier stalls.' },
          { name: 'A bigger database', why: 'You pay all year for a ten-minute spike.' },
        ] },
      { hot: 'api', traffic: '200k req/s', title: 'API servers melt at second zero', symptom: 'Autoscaling needs minutes; the spike arrives in one second.',
        add: ['room'], options: [
          { name: 'Waiting room + pre-scaled servers', right: true, why: 'Let people in at a rate you have tested. Queueing is kinder than errors, and you scale before noon, not during.' },
          { name: 'Trust autoscaling', why: 'New servers are ready after the sale is over.' },
          { name: 'Retry harder in the app', why: 'Retries multiply the load exactly when you can least afford it.' },
        ] },
      { hot: 'db', traffic: 'After the sale', title: 'Order tracking slows the next sale’s setup', symptom: 'Millions refresh “where is my phone?”.',
        add: ['replica'], options: [
          { name: 'Read replica for tracking', right: true, why: 'Tracking tolerates a small delay, and the primary is left for writes.' },
          { name: 'Decrement stock on the replica', why: 'Replicas are read-only copies and lag behind.' },
          { name: 'Keep the waiting room on forever', why: 'You would punish normal traffic for a one-off spike.' },
        ] },
    ],
  },
  once: {
    actors: [['buyers', '🧑 Buyers'], ['api', '🖥️ API'], ['redis', '🧮 Redis'], ['db', '🗄️ DB'], ['pay', '💳 Payment']],
    scenarios: [['rush', 'Same-instant rush'], ['failover', 'Redis failover'], ['retry', 'Lost reply'], ['abandon', 'Abandoned checkout']],
    guards: [
      ['atomic', 'Atomic DB update', 'WHERE stock > 0'],
      ['gate', 'Redis counter', 'Turns losers away early'],
      ['idem', 'Idempotency key', 'One reservation per buyer'],
      ['expiry', 'Reservation expiry', 'Unpaid units come back'],
    ],
    counters: [['sold', 'Units sold'], ['stock', 'Stock left'], ['held', 'Reserved'], ['dbHits', 'DB writes tried']],
    target: null,
    lesson: 'The fast counter protects capacity. The database condition protects correctness. You want both, and you must know which one you can lose.',
    run,
  },
  surge: {
    unit: 'requests/s', max: 200000, start: 5000, sloMs: 500,
    flows: [
      { id: 'page', label: 'page views', share: 0.8, path: ['cdn', 'room', 'api', 'replica', 'db'] },
      { id: 'buy', label: 'buy taps', share: 0.2, path: ['room', 'api', 'gate', 'queue', 'db'] },
    ],
    nodes: [
      { id: 'cdn', cap: 400000, cost: 8, ms: 3, max: 2, absorb: { page: 0.95 } },
      { id: 'room', cap: 40000, cost: 4, ms: 5, max: 3, buffer: true },
      { id: 'api', cap: 3000, cost: 2, ms: 25, required: true, max: 40 },
      { id: 'gate', cap: 100000, cost: 3, ms: 1, max: 3, absorb: { buy: 0.98 } },
      { id: 'queue', cap: 2000, cost: 3, ms: 4, max: 5, buffer: true },
      { id: 'replica', cap: 8000, cost: 4, ms: 8, max: 6, absorb: { page: 0.95 } },
      { id: 'db', cap: 3000, cost: 12, ms: 12, required: true, max: 3 },
    ],
  },
  decide: [
    ['CDN', 'Everyone downloads the same bytes.', 'The response differs per user.', 'You cache live stock as if it were static.'],
    ['Waiting room', 'Demand far exceeds what you can serve, for a short time.', 'Normal traffic that you can simply scale for.', 'The queue page itself hits your database.'],
    ['Redis counter', 'One hot number is being fought over.', 'Contention is low; a conditional update is enough.', 'It is your only record of stock.'],
    ['Order queue', 'Writes arrive in bursts but can finish later.', 'The buyer must know the final answer in this request.', 'The backlog has no limit and no alert.'],
    ['Reservation expiry', 'Something scarce is held while a human pays.', 'Payment is instant and atomic with the sale.', 'A late payment is not checked against the expiry.'],
  ],
};
