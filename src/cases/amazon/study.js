import { fmt, lat, ms, pct, tier, tone } from '../../casekit/sim.js';

const src = {
  results: { label: 'Amazon: fourth quarter 2025 results', url: 'https://ir.aboutamazon.com/news-release/news-release-details/2026/Amazon-com-Announces-Fourth-Quarter-Results/default.aspx' },
  prime: { label: 'AWS News Blog: all the numbers, Prime Day 2026', url: 'https://aws.amazon.com/blogs/aws/all-the-numbers-amazon-prime-day-2026-powered-by-aws/' },
  dynamo: { label: 'Dynamo: Amazon’s Highly Available Key-value Store (SOSP 2007)', url: 'https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf' },
  oracle: { label: 'AWS News Blog: Amazon’s consumer business turns off its final Oracle database (2019)', url: 'https://aws.amazon.com/blogs/aws/migration-complete-amazons-consumer-business-just-turned-off-its-final-oracle-database' },
  outage: { label: 'AWS: summary of the DynamoDB disruption in us-east-1 (October 2025)', url: 'https://aws.amazon.com/message/101925/' },
  retries: { label: 'Amazon Builders’ Library: timeouts, retries and backoff with jitter', url: 'https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/' },
};

const parts = {
  users: {
    icon: '🛒', title: 'Shoppers', real: 'apps, browsers and voice', level: 'general', src: [],
    what: 'Mostly people who look and do not buy. Browsing makes a lot of reads. Buying makes a few writes that must be exactly right.',
    why: 'The two kinds of traffic need opposite designs, and keeping them apart is the main idea of this system.', scale: 'Sales create sharp peaks at a time you chose yourself, which at least lets you prepare.', tradeoff: 'Tuning for browsing speed and tuning for correct orders pull in different directions.',
  },
  web: {
    icon: '🖥️', title: 'Page servers', real: 'pages assembled from many internal services', level: 'documented', src: ['dynamo'],
    what: 'Build a page by asking many smaller services: price, stock, reviews, delivery date, recommendations.',
    why: 'Each team can improve its own part. The 2007 Dynamo paper already describes Amazon as hundreds of cooperating services.', scale: 'They hold no state, so add copies.', tradeoff: 'One slow service can slow down the whole page, which is why Amazon set targets for the slowest 0.1% of requests and not the average.',
  },
  catalog: {
    icon: '⚡', title: 'Catalogue cache', real: 'ElastiCache peaked at 2.1 trillion requests in one minute on Prime Day 2026', level: 'documented', src: ['prime'],
    what: 'Copies of product pages, prices and reviews held in memory.', why: 'Popular products are read thousands of times for each change.', scale: 'Add nodes and keep extra copies of the hottest products.', tradeoff: 'A price can be a few seconds old on the page, so it is checked again at checkout.',
  },
  cart: {
    icon: '🧺', title: 'Cart store', real: 'Dynamo in 2007; its managed descendant is DynamoDB', level: 'documented', src: ['dynamo'],
    what: 'A key-value store that keeps every shopping cart on several machines.', why: 'Amazon decided that “Add to cart” must always work, even while machines or networks are failing.', scale: 'Consistent hashing spreads carts over all nodes, so adding a node moves only a small share of the data.', tradeoff: 'Two copies of a cart can disagree for a moment. The store merges them, and now and then a deleted item comes back.',
  },
  queue: {
    icon: '📨', title: 'Order queue', real: 'SQS peaked at 213 million messages a second on Prime Day 2026', level: 'documented', src: ['prime'],
    what: 'A durable waiting line between “order placed” and all the work that follows.', why: 'Taking the order must be quick. Charging the card, picking and shipping can take their time.', scale: 'Queues soak up a burst and let the workers catch up.', tradeoff: 'The shopper gets “order received” first and “confirmed” later. If it fails in between, you must tell them and undo it.',
  },
  workers: {
    icon: '👷', title: 'Order workers', real: 'payment, stock and shipping steps', level: 'general', src: [],
    what: 'Take one order at a time from the queue: reserve stock, charge the card, tell the warehouse.', why: 'Each step can fail alone and be retried alone.', scale: 'Add workers while the queue is long.', tradeoff: 'A message can be delivered twice, so every step must be safe to repeat.',
  },
  inventory: {
    icon: '📦', title: 'Stock partitions', real: 'the design here is a teaching example', level: 'general', src: [],
    what: 'Counts how many of each item are left. Each item’s counter lives on one partition.', why: 'You must never sell the same last item twice, so this part is strict.', scale: 'More partitions help when the load is spread over many items.', tradeoff: 'One famous item still lives on one partition. Adding servers does nothing for it unless you split its stock into several counters.',
  },
};

const sim = {
  title: 'Run the big sale', lead: 'Bring in shoppers, then launch a lightning deal.', first: 'cart', latencyLimit: 400, baseCost: 30, statusSub: 'What a shopper sees right now',
  status: { smooth: ['Shopping smoothly', '🛍️'], degraded: ['Slow checkout', '⏳'], down: ['Orders failing', '⚠'] },
  load: { icon: '🛒', label: 'Shoppers online', min: 1e4, max: 2e7, start: 1e5, chips: [1e5, 1e6, 5e6, 2e7] },
  parts: {
    web: { icon: '🖥️', label: 'Page servers', cap: 5000, unit: 'pages/s', cost: 1.5, min: 1, max: 1500, start: 6, levers: ['lite'], hot: 'Page servers are busy building pages. Add copies, or build simpler pages.' },
    catalog: { icon: '⚡', label: 'Catalogue', cap: 100e3, unit: 'reads/s', cost: 2, min: 1, max: 500, start: 2, levers: ['lite'], hot: 'The catalogue cache is full. Pages wait for product data.' },
    cart: { icon: '🧺', label: 'Cart store', cap: 10e3, unit: 'ops/s', cost: 3, min: 3, max: 200, start: 3, hot: 'The cart store is overloaded and “Add to cart” starts to fail, which costs real sales. Add nodes.' },
    workers: { icon: '👷', label: 'Workers', cap: 100, unit: 'orders/s', cost: 1, min: 1, max: 400, start: 2, levers: ['queue'], hot: 'Orders arrive faster than workers can finish them. A queue lets shoppers go while the workers catch up.' },
    inventory: { icon: '📦', label: 'Stock', cap: 400, unit: 'orders/s', cost: 4, min: 1, max: 100, start: 1, hot: 'Stock counters are the bottleneck. Add partitions.' },
  },
  nodes: {
    users: { x: 82, y: 240, w: 136, h: 84, icon: '🛒', label: 'Shoppers' }, web: { x: 310, y: 240, w: 190, h: 104 }, catalog: { x: 590, y: 85, w: 190, h: 104 }, cart: { x: 590, y: 240, w: 190, h: 104 },
    queue: { x: 500, y: 405, w: 150, h: 76, icon: '📨', label: 'Queue' }, workers: { x: 750, y: 405, w: 176, h: 104 }, inventory: { x: 880, y: 240, w: 176, h: 104 },
  },
  edges: [
    { from: 'users', to: 'web', color: '#4cc9f0' }, { from: 'web', to: 'catalog', color: '#b57bff', label: 'browse', dy: -22 }, { from: 'web', to: 'cart', color: '#ff9e3d', label: 'add to cart' },
    { from: 'web', to: 'queue', color: '#2ecc71', label: 'place order', dx: -36, dy: 24 }, { from: 'queue', to: 'workers', color: '#2ecc71' }, { from: 'workers', to: 'inventory', color: '#f5c542', label: 'reserve', dx: 34 },
  ],
  toggles: [
    { key: 'queue', label: 'Queue orders', hint: 'Accept first, finish the work a moment later' }, { key: 'splitStock', label: 'Split hot stock counters', hint: 'One item’s stock is shared over ten counters' }, { key: 'lite', label: 'Simpler pages when busy', hint: 'Hide recommendations; 40% fewer calls' },
  ],
  events: [
    { key: 'deal', icon: '⚡', label: 'Lightning deal goes live', text: 'Everyone wants one item. Orders jump, and nearly all of the extra ones hit the same stock counter.' },
    { key: 'zone', icon: '🔌', label: 'Lose a data centre', text: 'A third of the servers vanish. Carts must still accept items.' },
  ],
  missions: [
    { id: 'a1', title: 'A busy Sunday', load: 1e6, budget: 175, text: '1M shoppers for under $175/hr.', win: 'Browsing is cheap once the cache does the reading.' },
    { id: 'a2', title: 'Lightning deal', load: 2e6, event: 'deal', text: '2M shoppers. Stay smooth through a deal.', win: 'You found the hot key. More servers alone would never have fixed it.' },
    { id: 'a3', title: 'Prime Day', load: 1.5e7, budget: 2100, text: '15M shoppers for under $2,100/hr.', win: 'Simple pages under pressure pay for themselves.' },
  ],
  flow(c, ev) {
    const alive = ev === 'zone' ? 2 / 3 : 1;
    const pages = c.load * 0.2;
    const calls = c.lite ? 0.6 : 1;
    const web = tier(pages * calls, c.web * alive, 5000);
    const catalog = tier(web.served * 5, c.catalog * alive, 100e3);
    const cart = tier(c.load * 0.03 * web.pass, c.cart * alive, 10e3);
    const base = c.load * 0.0005 * web.pass;
    const hot = ev === 'deal' ? c.load * 0.001 * web.pass : 0;
    const orders = base + hot;
    const workers = tier(orders, c.workers * alive, 100);
    const even = tier(orders, c.inventory * alive, 400);
    // The deal's item lives on one partition (or up to 64 counters once it is split).
    const hotCap = 400 * (c.splitStock ? Math.min(64, c.inventory * alive) : 1);
    const hotU = hot / hotCap;
    const isHot = hot > 0 && hotU > even.u;
    const inventory = isHot ? {
      ...even, u: hotU, pass: Math.min(1, 1 / hotU), unscalable: !c.splitStock, levers: ['splitStock'],
      why: c.splitStock ? 'The deal is now spread over many counters, but there are not enough partitions to hold them.' : 'Every buyer wants the same item, so every order hits the same counter. More partitions will not help. Split the stock.',
    } : even;
    const orderPass = Math.min(workers.pass, inventory.pass);
    const orderOk = web.pass * (c.queue && ev !== null ? 1 : c.queue ? Math.max(orderPass, 0.95) : orderPass);
    const backlog = c.queue && orderPass < 1;
    const cartOk = web.pass * cart.pass;
    const browseOk = web.pass * (0.4 + 0.6 * catalog.pass);
    const latency = lat(25, web.u) + lat(4, catalog.u) + lat(8, cart.u) + (c.queue ? 5 : lat(15, workers.u) + lat(10, inventory.u));
    const lost = (c.load * 0.03 * (1 - cartOk) + orders * (1 - orderOk)) * 60;
    return {
      tiers: { web, catalog, cart, workers, inventory: { ...inventory } }, ok: Math.min(orderOk, cartOk, browseOk), latency, degraded: backlog && !ev,
      note: backlog ? 'Orders are accepted but the queue is growing. That is fine for a short burst, not for a whole day.' : undefined,
      edges: { 'users-web': [pages, 1 - web.pass], 'web-catalog': [catalog.load, 1 - catalog.pass], 'web-cart': [cart.load, 1 - cart.pass], 'web-queue': [orders, 1 - orderOk], 'queue-workers': [orders, c.queue ? 0 : 1 - workers.pass], 'workers-inventory': [orders, c.queue ? 0 : 1 - inventory.pass] },
      detail: { users: `${fmt(c.load)} online`, queue: c.queue ? (backlog ? 'filling up' : 'on, short') : 'OFF: orders wait' },
      stats: [
        { label: 'Orders accepted', value: pct(orderOk), color: tone(1 - orderOk, 0.01, 0.1), sub: backlog ? 'confirmed late' : 'confirmed at once' }, { label: 'Cart writes OK', value: pct(cartOk), color: tone(1 - cartOk, 0.01, 0.1) },
        { label: 'Response', value: ms(latency), color: tone(latency, 200, 400) }, { label: 'Orders', value: `${fmt(orders)}/s` }, { label: 'Lost clicks', value: `${fmt(lost)}/min`, color: tone(lost, 1, 1000) },
      ],
    };
  },
};

export default {
  id: 'amazon', name: 'Amazon', accent: '#ff9900', lab: '🗳️ Quorum lab', src, parts, sim,
  problem: {
    eyebrow: '📦 Online shopping at scale', title: 'Always take the item, never sell it twice', lead: 'A shop has two promises that fight each other. The cart must always work. The stock count must always be right. Amazon’s answer was to build them as different systems.',
    needs: ['Show millions of different products quickly, with prices that are close to current.', 'Accept “Add to cart” even while machines are failing.', 'Charge once, ship once and never oversell.', 'Absorb a sale day that is many times bigger than a normal day.'],
    hard: ['A page is built from many services, so its speed is set by the slowest one.', 'Availability and perfect consistency cannot both be guaranteed while the network is broken.', 'In a lightning deal the whole crowd wants one row in one database.', 'An order touches payment, stock and shipping. Any of them can fail half way.'],
  },
  numbers: [
    { value: '$716.9B', label: 'Amazon net sales in 2025, including AWS', level: 'documented', src: ['results'] }, { value: '192M/s', label: 'DynamoDB’s peak requests from Amazon systems on Prime Day 2026', level: 'documented', src: ['prime'] },
    { value: '59T', label: 'DynamoDB requests over the four days of that event', level: 'documented', src: ['prime'] }, { value: '213M/s', label: 'peak messages received by the SQS queue service on Prime Day 2026', level: 'documented', src: ['prime'] },
    { value: '44,000+', label: 'deliberate failure experiments run to prepare for Prime Day 2026', level: 'documented', src: ['prime'] }, { value: '300 ms', label: 'example target in the Dynamo paper, for 99.9% of requests at 500 requests a second', level: 'documented', src: ['dynamo'] },
    { value: '99.94%', label: 'of cart reads saw exactly one version in a 24-hour study, so conflicts were rare', level: 'documented', src: ['dynamo'] }, { value: '7,500', label: 'Oracle databases (75 petabytes) retired by the consumer business', level: 'documented', src: ['oracle'] },
  ],
  evolution: {
    title: 'From one big database to purpose-built stores', lead: 'The shopping cart is the reason a whole family of databases exists.',
    steps: [
      { when: 'Before 2007', title: 'Relational databases for everything', text: 'Many Amazon services only ever looked up one record by its key. A relational database did that job with features they did not use, and it was hard to scale out and keep available.', lesson: 'Look at how data is really read before choosing where to put it.', level: 'documented', src: ['dynamo'] },
      { when: '2007', title: 'The Dynamo paper', text: 'Amazon described a key-value store that always accepts writes, keeps N copies and lets each service tune how many copies must answer. Its cart service had handled tens of millions of requests and over 3 million checkouts in one day.', lesson: 'Decide what must never fail, then accept the weaker promise somewhere else.', level: 'documented', src: ['dynamo'] },
      { when: '2019', title: 'The last Oracle database goes dark', text: 'About 75 petabytes in nearly 7,500 Oracle databases moved to DynamoDB, Aurora, RDS and Redshift. Each team chose the store that suited its work. Amazon reported over 60% lower database cost and 40% lower latency in consumer-facing apps.', lesson: 'Many small moves by many teams beat one giant switch.', level: 'documented', src: ['oracle'] },
      { when: 'October 2025', title: 'A DNS record goes missing', text: 'A hidden race condition left DynamoDB’s regional address empty in Northern Virginia. The database was fine. Nobody could find it.', lesson: 'The systems that manage your system can take it down.', level: 'documented', src: ['outage'] },
      { when: 'June 2026', title: 'Prime Day, rehearsed 44,000 times', text: 'Amazon ran more than 44,000 fault-injection experiments, over six times as many as the year before. DynamoDB peaked at 192 million requests a second.', lesson: 'Break it yourself first, on a day you choose.', level: 'documented', src: ['prime'] },
    ],
  },
  choices: [
    { q: 'What if two copies of a cart disagree?', picked: 'Accept both writes, then merge the carts when they are read.', instead: 'Rejecting the write until all copies agree.', why: 'A refused “Add to cart” is a lost sale. A merged cart is a small surprise.', cost: 'A deleted item can come back. The application has to handle merging.', level: 'documented', src: ['dynamo'] },
    { q: 'How do you measure speed?', picked: 'At the 99.9th percentile.', instead: 'The average.', why: 'The slowest requests often belong to the best customers, because they have the longest histories.', cost: 'The last 0.1% is the most expensive part to improve.', level: 'documented', src: ['dynamo'] },
    { q: 'How do you take an order in a rush?', picked: 'Write it down, put it in a queue, finish the rest in the background.', instead: 'Charging, reserving and shipping while the shopper waits.', why: 'A queue turns a spike into a longer, flatter job.', cost: 'Every step must be safe to run twice, and needs an undo.', level: 'general', src: [] },
    { q: 'What should a client do when a call fails?', picked: 'Retry a few times, waiting longer each time, plus a random delay.', instead: 'Retrying at once.', why: 'Instant retries hit a struggling service with even more traffic. Random delay (jitter) stops clients from retrying in step.', cost: 'Some requests take longer to give up.', level: 'documented', src: ['retries'] },
  ],
  data: {
    title: 'Different promises for different data', lead: 'The question is never “which database is best?” It is “what happens if this is wrong for a second?”.',
    rows: [
      { what: 'Shopping cart', store: 'Key-value store, N copies', key: 'customer_id', stale: 'Merge it later', level: 'documented' }, { what: 'Product page', store: 'Cache in front of a database', key: 'product_id', stale: 'Fine for seconds, checked again at checkout', level: 'general' },
      { what: 'Stock left', store: 'Strict counter, split for hot items', key: 'product_id, counter', stale: 'Not allowed: you would oversell', level: 'general' }, { what: 'Order', store: 'Transactional record', key: 'order_id', stale: 'Not allowed', level: 'general' },
    ],
    codeTitle: 'Reserve stock safely', codeLevel: 'general', code: "UPDATE stock\nSET    left = left - 1\nWHERE  product_id = 'B0EXAMPLE'\n  AND  counter   = 7      -- 1 of 10\n  AND  left > 0;\n\n-- 1 row changed: you got it\n-- 0 rows: try another counter,\n--         then say “sold out”",
    notes: ['The check and the change are one step, so two buyers cannot both take the last item.', 'Splitting the stock over ten counters lets ten updates run side by side.', 'The cost is that “how many are left in total?” now means adding up ten rows.'], src: ['dynamo'],
  },
  failures: {
    title: 'What broke, and what it teaches', lead: 'The first is a public AWS incident report, not a report about the shop. It is here because so many systems, Amazon’s included, lean on DynamoDB.',
    items: [
      { when: '19–20 October 2025', title: 'The address that vanished', level: 'documented', src: ['outage'], chain: ['Two automated workers updated DynamoDB’s DNS records at the same time.', 'A slow one applied an old plan just as the other cleaned it up.', 'The regional address was left with no servers behind it.', 'DynamoDB errors lasted from 11:48 PM to 2:40 AM PDT.', 'New EC2 servers could not be started reliably until 1:50 PM.'], lesson: 'Recovery took far longer than the original fault. Plan for restarting everything at once.' },
      { when: 'Any day', title: 'The retry storm', level: 'documented', src: ['retries'], chain: ['A service becomes slightly slow.', 'Clients time out and send the request again.', 'The service now has more work, so it gets slower.', 'More clients time out, and a slowdown becomes an outage.'], lesson: 'Retries are selfish. Limit them, back off and add jitter.' },
      { when: 'Any sale', title: 'The hot key', level: 'general', src: [], chain: ['One item is on sale to everybody.', 'All its orders update one counter on one partition.', 'That partition is full while the others are idle.', 'Adding partitions changes nothing.'], lesson: 'Check how the load is spread before you add servers.' },
    ],
  },
  estimate: {
    lead: 'Size a sale before it starts.',
    inputs: [
      { key: 's', label: 'Shoppers online', min: 1e5, max: 3e7, step: 1e5, start: 1e7, show: fmt }, { key: 'p', label: 'Each opens a page every', min: 2, max: 30, step: 1, start: 5, show: (x) => `${x} s` },
      { key: 'c', label: 'Internal calls per page', min: 5, max: 150, step: 5, start: 40, show: fmt }, { key: 'o', label: 'Shoppers who buy per hour', min: 0.5, max: 15, step: 0.5, start: 2, show: (x) => `${x}%` },
    ],
    rows: (v) => [
      { label: 'Pages', how: 'shoppers ÷ seconds per page', value: `${fmt(v.s / v.p)}/s` }, { label: 'Internal calls', how: 'pages × calls per page', value: `${fmt((v.s / v.p) * v.c)}/s` },
      { label: 'Orders', how: 'shoppers × buy rate ÷ 3,600', value: `${fmt((v.s * v.o) / 100 / 3600)}/s` }, { label: 'Pages where one call is slower than its 99.9% target', how: '1 − 0.999 to the power of calls', value: pct(1 - 0.999 ** v.c) },
    ],
    takeaway: 'Orders are tiny next to page views, but they are the part that must be perfect. And with many calls per page, a one-in-a-thousand slow call becomes an everyday event.',
  },
  traces: [
    { label: '🧺 Add to cart', steps: [
      { title: 'Tap the button', node: 'users', level: 'general', text: 'The shopper expects this to work every time.' }, { title: 'Pass it on', node: 'web', level: 'general', text: 'Any page server can take the request, because none of them stores the cart.' },
      { title: 'Write to several copies', node: 'cart', level: 'documented', text: 'In Dynamo each item has N copies, commonly three. The write counts as done when W of them answer, commonly two.' }, { title: 'What if one is down?', node: 'cart', level: 'documented', text: 'Another node takes the write along with a hint, and hands it over when the first node returns.' },
    ] },
    { label: '💳 Place an order', steps: [
      { title: 'Check the price again', node: 'web', level: 'general', text: 'The page may show a slightly old price, so checkout reads the current one.' }, { title: 'Save the order', node: 'queue', level: 'general', text: 'Once the order is safely stored in the queue, the shopper gets a “received” message.' },
      { title: 'A worker picks it up', node: 'workers', level: 'general', text: 'It uses the order number as an idempotency key, so a repeated message does not charge twice.' }, { title: 'Reserve one', node: 'inventory', level: 'general', text: 'The counter goes down only if something is left. If a later step fails, the item goes back.' },
    ] },
  ],
  glossary: [
    ['🗳️', 'Quorum', 'Waiting for some of the copies to answer, not all. With N copies, W must confirm a write and R must answer a read.'], ['🔥', 'Hot key', 'One record that gets a huge share of the traffic.'], ['🤝', 'Hinted handoff', 'A healthy node keeps a write for a sick one and delivers it later.'],
    ['🔁', 'Idempotent', 'Safe to do twice. The second time changes nothing.'], ['🐢', 'Tail latency', 'How slow the slowest requests are, for example the worst 1 in 1,000.'], ['🎲', 'Jitter', 'A small random delay that stops many clients from acting in the same instant.'],
  ],
  quiz: [
    { q: 'During a network fault, a cart write reaches only one of three copies. What did Dynamo’s cart prefer?', options: ['Reject it', 'Accept it and reconcile later', 'Lock the cart', 'Send the shopper to another website'], answer: 1, why: 'The paper calls it an “always writeable” store. Losing a cart update was worse than merging two versions.' },
    { q: 'Orders for one deal are failing. Stock partitions are 5% busy on average. What do you do?', options: ['Double the partitions', 'Add page servers', 'Split that item’s stock into several counters', 'Raise the timeout'], answer: 2, why: 'The average hides a hot key. One partition is full and the rest are idle.' },
    { q: 'A page makes 100 calls, and each is slow 1 time in 100. How many pages are slow?', options: ['About 1%', 'About 10%', 'About 63%', 'All of them'], answer: 2, why: '1 − 0.99¹⁰⁰ ≈ 63%. This is why tail latency matters more than the average.' },
    { q: 'Why add random delay to retries?', options: ['It hides errors from users', 'It stops thousands of clients from retrying at the same moment', 'It makes each retry faster', 'It saves battery'], answer: 1, why: 'Without jitter, clients that failed together retry together, again and again.' },
  ],
  notPublic: ['How the shop splits stock counters or handles lightning deals inside.', 'How many orders a second the shop takes at its peak.', 'Which services the store still runs outside DynamoDB, Aurora and the others named by AWS.'],
  assumptions: ['All capacities and prices per server.', 'One page every 5 seconds, 3% cart updates a second, 0.05% orders a second.', 'A deal adds twice the normal order rate, all for one item.'],
};
