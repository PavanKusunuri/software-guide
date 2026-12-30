import { fmt, lat, pct, tier, tone } from '../../casekit/sim.js';

const src = {
  one: { label: 'Swiggy: The Swiggy Delivery Challenge, part one', url: 'https://bytes.swiggy.com/the-swiggy-delivery-challenge-part-one-6a2abb4f82f6' },
  two: { label: 'Swiggy: The Swiggy Delivery Challenge, part two', url: 'https://bytes.swiggy.com/the-swiggy-delivery-challenge-part-two-f095930816e3' },
  serve1: { label: 'Swiggy: designing the serviceability platform, part 1', url: 'https://bytes.swiggy.com/designing-the-serviceability-platform-at-swiggy-for-high-scale-part-1-751a631f0379' },
  serve2: { label: 'Swiggy: designing the serviceability platform, part 2', url: 'https://bytes.swiggy.com/designing-the-serviceability-platform-at-swiggy-for-high-scale-part-2-ab20365fbc23' },
  logistics: { label: 'Swiggy: re-architecting Swiggy’s logistics systems', url: 'https://bytes.swiggy.com/re-architecting-swiggys-logistics-systems-ddf301a29fa0' },
  eta: { label: 'Swiggy: when is my order coming? Part II', url: 'https://bytes.swiggy.com/how-ml-powers-when-is-my-order-coming-part-ii-eae83575e3a9' },
  cdc: { label: 'Swiggy: architecture of the CDC system', url: 'https://bytes.swiggy.com/architecture-of-cdc-system-a975a081691f' },
  dsp: { label: 'Swiggy engineer on Akka.io: 2x latency improvement in the ML platform', url: 'https://akka.io/blog/2x-latency-improvement-in-swiggy-ml-and-ai-platform' },
  match: { label: 'IIT Delhi and Swiggy: batching and matching for food delivery (2020)', url: 'https://arxiv.org/pdf/2008.12905' },
  letter: { label: 'Swiggy: shareholder letter, April–June 2026', url: 'https://www.swiggy.com/corporate/wp-content/uploads/2026/07/Q1-FY2027-Shareholder-letter.pdf' },
  agm: { label: 'Swiggy: annual meeting transcript, August 2026', url: 'https://www.swiggy.com/corporate/wp-content/uploads/2026/08/Swiggy-Limited-AGM-August-18-2026_Final.pdf' },
  kafka: { label: 'Confluent: how Swiggy meets the demands of data-driven delivery', url: 'https://www.confluent.io/customers/swiggy/' },
  nye: { label: 'Business Standard: 9,500 orders per minute on New Year’s Eve (2022)', url: 'https://business-standard.com/article/companies/swiggy-receives-9-500-orders-per-minute-on-new-year-s-eve-122010100773_1.html' },
  war: { label: 'Swiggy: inside the New Year’s Eve war room (2022)', url: 'https://blog.swiggy.com/life-at-swiggy/heres-how-swiggy-setup-a-war-room-for-nye/' },
  down: { label: 'The Quint: Zomato and Swiggy see nationwide outage (April 2022)', url: 'https://www.thequint.com/tech-and-auto/tech-news/food-delivery-apps-zomato-swiggy-see-nationwide-outage-due-to-tech-glithces' },
};

const parts = {
  users: {
    icon: '🍽️', title: 'Hungry customers', real: '27.5 million people a month across Swiggy’s services', level: 'documented', src: ['letter'],
    what: 'They open the app, look at restaurants nearby, order, and then watch a small bike move on a map.', why: 'Everyone gets hungry at the same two times of day, so lunch and dinner set the size of the system.', scale: 'Plan for the dinner peak and not for the daily average.', tradeoff: 'Between the peaks, a lot of what you built sits idle.',
  },
  listing: {
    icon: '📍', title: 'Serviceability', real: 'must answer within 200 ms for 99 of 100 requests', level: 'documented', src: ['serve1', 'serve2'],
    what: 'Answers one question for every restaurant nearby: can we deliver from there to you, now, in a reasonable time?', why: 'A restaurant list is useless if the food cannot reach you. If this service is down, nobody can start an order.', scale: 'Keep an index of areas in memory, and check only the restaurants close to the customer.', tradeoff: 'The index and the cached distances can be a little out of date.',
  },
  orders: {
    icon: '🧾', title: 'Order service', real: 'DynamoDB and MySQL are the main transactional databases', level: 'documented', src: ['cdc'],
    what: 'Keeps the truth about each order: placed, accepted, cooking, picked up, delivered.', why: 'Money, the restaurant, the rider and the customer all depend on this one record.', scale: 'Orders do not depend on each other, so they spread easily over many machines by order ID.', tradeoff: 'Every order is changed many times, so there are far more writes than orders.',
  },
  kitchens: {
    icon: '👩‍🍳', title: 'Restaurants', real: 'about 266,000 active each month', level: 'documented', src: ['letter'],
    what: 'They accept the order and cook it. How long that takes depends on the dishes, how many there are, and how busy the kitchen is.', why: 'It is the part of the journey that Swiggy cannot control, only predict.', scale: 'You cannot add a kitchen when it is busy. You can stop sending it orders.', tradeoff: 'A wrong guess about cooking time wastes a rider or cools the food.',
  },
  assign: {
    icon: '🧩', title: 'Dispatch', real: 'runs city by city, and must finish within one minute', level: 'documented', src: ['dsp'],
    what: 'Every so often it takes all waiting orders and all free riders in a city and finds the best way to pair them.', why: 'Giving each order to the nearest rider, one at a time, is quick but leaves bad pairs for the orders that come next.', scale: 'Split the work by city. Orders in Pune never need riders in Delhi.', tradeoff: 'Waiting to collect more orders gives better pairs, but every order waits a little longer.',
  },
  predict: {
    icon: '🔮', title: 'Predictions', real: 'more than 5,000 a second for one model, 71 ms at the 99th percentile', level: 'documented', src: ['dsp', 'serve2'],
    what: 'For each possible pair of order and rider, it guesses the travel and cooking times.', why: 'Dispatch can only choose well if its guesses are good.', scale: 'Score pairs in small batches, and fetch the facts about a rider once for the whole batch.', tradeoff: 'If it is slow, dispatch is slow. So there are simple averages to fall back on.',
  },
  gps: {
    icon: '🛰️', title: 'Rider locations', real: 'phones send regular GPS points, called pings', level: 'documented', src: ['eta'],
    what: 'Collects the position of every rider. Dispatch uses it to find who is near, and the customer’s map uses it to show the bike.', why: 'A rider who was close two minutes ago may be far away now.', scale: 'Keep only the newest position in memory, and split by rider.', tradeoff: 'More pings mean a smoother map, but also more traffic and an emptier battery.',
  },
  riders: {
    icon: '🛵', title: 'Riders', real: 'about 648,000 delivery partners active in a month', level: 'documented', src: ['letter', 'match'],
    what: 'People who ride to the restaurant, wait, collect the food and take it to the door.', why: 'This is the real capacity of the system. No amount of servers can deliver a biryani.', scale: 'Waste less of each rider’s time: less waiting at restaurants, and two orders in one trip when they fit.', tradeoff: 'A rider can carry only a few orders, and each extra one makes the first customer wait.',
  },
};

const sim = {
  title: 'Get dinner delivered', lead: 'The servers are the easy part. Watch the riders.', first: 'riders', latencyLimit: 400, baseCost: 20, statusSub: 'What a hungry customer sees',
  status: { smooth: ['Dinner is on its way', '🛵'], degraded: ['Food is arriving late', '⏳'], down: ['Orders are not moving', '⚠'] },
  load: { icon: '🍽️', label: 'Orders per minute', min: 200, max: 12000, start: 1000, chips: [1000, 2200, 5000, 9500] },
  parts: {
    listing: { icon: '📍', label: 'Serviceability', cap: 2e6, unit: 'checks/s', cost: 1.5, min: 1, max: 150, start: 1, levers: ['geo'], hot: 'The app cannot work out which restaurants reach each customer, so lists load slowly.' },
    orders: { icon: '🧾', label: 'Order service', cap: 400, unit: 'updates/s', cost: 2, min: 1, max: 60, start: 1, hot: 'Order updates are waiting. Add order servers.' },
    predict: { icon: '🔮', label: 'Predictions', cap: 2500, unit: 'pairs/s', cost: 3, min: 1, max: 60, start: 1, hot: 'The prediction service is too busy, so dispatch works with rough averages and wastes riders.' },
    gps: { icon: '🛰️', label: 'Location servers', cap: 20e3, unit: 'pings/s', cost: 0.8, min: 1, max: 60, start: 1, hot: 'Rider locations are being lost, so dispatch uses old positions.' },
    riders: { icon: '🛵', label: 'Riders (thousands)', more: 'Bring more riders (thousands)', cap: 32, unit: 'orders/min', cost: 1000, min: 5, max: 900, start: 55, levers: ['jit', 'batch', 'shrink'], hot: 'There are not enough riders. Orders wait for somebody to take them.' },
  },
  nodes: {
    users: { x: 82, y: 245, w: 136, h: 84, icon: '🍽️', label: 'Customers' }, listing: { x: 320, y: 95, w: 190, h: 104 }, orders: { x: 320, y: 390, w: 184, h: 104 }, kitchens: { x: 585, y: 410, w: 158, h: 76, icon: '👩‍🍳', label: 'Restaurants' },
    assign: { x: 585, y: 250, w: 158, h: 80, icon: '🧩', label: 'Dispatch' }, predict: { x: 585, y: 90, w: 180, h: 104 }, gps: { x: 875, y: 95, w: 190, h: 104, label: 'Locations' }, riders: { x: 875, y: 330, w: 194, h: 104, label: 'Riders' },
  },
  edges: [
    { from: 'users', to: 'listing', color: '#4cc9f0', label: 'browse', dx: -34 }, { from: 'users', to: 'orders', color: '#ff9e3d', label: 'order', dx: -30, dy: 10 }, { from: 'orders', to: 'kitchens', color: '#f5c542', label: 'cook' },
    { from: 'orders', to: 'assign', color: '#ff9e3d' }, { from: 'assign', to: 'predict', color: '#b57bff', label: 'score pairs', dx: 44 }, { from: 'assign', to: 'riders', color: '#2ecc71', label: 'offer trip', dy: -16 },
    { from: 'riders', to: 'gps', color: '#4cc9f0', label: 'location', dx: 40 }, { from: 'gps', to: 'predict', color: '#4cc9f0' },
  ],
  toggles: [
    { key: 'geo', label: 'Index areas in memory', hint: 'Check only the restaurants near the customer' }, { key: 'jit', label: 'Send the rider just in time', hint: 'Arrive when the food is ready, and not before' },
    { key: 'batch', label: 'Two orders in one trip', hint: 'When restaurants and homes are close together' }, { key: 'shrink', label: 'Shrink the area under stress', hint: 'Hide far restaurants while riders are short' },
  ],
  events: [
    { key: 'rain', icon: '🌧️', label: 'Heavy rain at dinner time', text: 'More people order, riders go slower, and some of them go home.' }, { key: 'kitchens', icon: '🔥', label: 'Kitchens fall behind', text: 'Every restaurant needs 12 more minutes. Riders stand and wait.' },
  ],
  missions: [
    { id: 'sw1', title: 'A normal minute', load: 2200, budget: 78e3, text: '2,200 orders a minute, about the yearly average, for under $78K/hr.', win: 'You saved rider time, which is worth far more than server time.' },
    { id: 'sw2', title: 'Rain at eight', load: 3000, event: 'rain', budget: 175e3, text: '3,000 orders a minute in the rain, under $175K/hr.', win: 'Less waiting, fuller trips and shorter rides: that is all a storm leaves you.' },
    { id: 'sw3', title: 'New Year’s Eve', load: 9500, budget: 410e3, text: '9,500 orders a minute, a real record, under $410K/hr.', win: 'You delivered the last night of 2021.' },
  ],
  flow(c, ev) {
    const rain = ev === 'rain';
    const slow = ev === 'kitchens' ? 12 : 0;
    const want = c.load * (rain ? 1.3 : 1);
    const checks = ((want * 12) / 60) * 2000 * (c.geo ? 0.15 : 1); // 12 visits per order, 2,000 restaurants each
    const listing = tier(checks, c.listing, 2e6);
    const placed = want * listing.pass;
    const orders = tier((placed * 8) / 60, c.orders, 400);
    const open = placed * orders.pass;
    const pings = c.riders * 200; // 1,000 riders, one ping every 5 seconds
    const gps = tier(pings, c.gps, 20e3);
    const pairs = (open / 60) * 60;
    const predict = tier(pairs, c.predict, 2500);
    // Poor predictions or old locations never stop dispatch. They make it waste rider time.
    const waste = 1 + (1 - predict.pass) * 0.35 + (1 - gps.pass) * 0.35;
    const speed = rain ? 1.35 : 1;
    const first = 8 * speed;
    const last = (c.shrink ? 10 : 14) * speed;
    const wait = c.jit ? 3 + slow * 0.2 : 9 + slow;
    const trip = ((first + wait + last) * waste) / (c.batch ? 1.3 : 1); // rider minutes per order
    const online = rain ? 0.85 : 1;
    const riders = tier(open, c.riders, (1000 / trip) * online);
    const find = lat(1.5, riders.u) + (riders.u > 1 ? (riders.u - 1) * 60 : 0);
    const prep = 15 + slow;
    const door = Math.max(find + first, prep) + last * (c.batch ? 1.15 : 1);
    const app = lat(45, listing.u) + lat(30, orders.u);
    const late = door > 45;
    return {
      tiers: { listing, orders, predict, gps, riders }, ok: listing.pass * orders.pass * riders.pass, latency: app, degraded: late,
      note: late ? 'The app is fine, but dinner takes more than 45 minutes. Customers judge the whole journey, and not only the software.' : predict.pass < 1 ? 'Dispatch still works on simple averages, but it is wasting rider time.' : undefined,
      edges: { 'users-listing': [checks / 1000, 1 - listing.pass], 'users-orders': [placed, 1 - orders.pass], 'orders-kitchens': [open], 'orders-assign': [open], 'assign-predict': [pairs, 1 - predict.pass], 'assign-riders': [open, 1 - riders.pass], 'riders-gps': [pings, 1 - gps.pass], 'gps-predict': [gps.served] },
      detail: { users: `${fmt(want)} orders/min`, kitchens: `${Math.round(prep)} min to cook`, assign: riders.pass < 1 ? 'orders waiting' : 'all matched', riders: `${fmt(open)} / ${fmt(riders.total)} per min` },
      stats: [
        { label: 'Orders delivered', value: pct(listing.pass * orders.pass * riders.pass), color: tone(1 - listing.pass * orders.pass * riders.pass, 0.01, 0.1) }, { label: 'Order to door', value: `${Math.round(door)} min`, color: tone(door, 38, 45) }, { label: 'Rider time per order', value: `${trip.toFixed(1)} min`, color: tone(trip, 22, 32) },
        { label: 'Waiting at restaurants', value: `${wait.toFixed(0)} min`, color: tone(wait, 4, 10) }, { label: 'Pairs scored', value: `${fmt(predict.served)}/s` }, { label: 'Far restaurants', value: c.shrink ? 'hidden' : 'shown', sub: c.shrink ? 'fewer choices, lost sales' : undefined },
      ],
    };
  },
};

export default {
  id: 'swiggy', name: 'Swiggy', accent: '#fc8019', lab: '🧩 Dispatch lab', src, parts, sim,
  problem: {
    eyebrow: '🛵 Food delivery', title: 'The last mile is a person on a bike', lead: 'An order is a tiny record. Moving a hot meal across a busy city in half an hour needs a restaurant, a rider and a customer to agree on time, and none of them is under your control.',
    needs: ['Show only restaurants that can really deliver to this address now.', 'Take the order and the payment, and never lose either.', 'Choose a rider so that food and rider are ready at the same moment.', 'Promise a time before the order, then keep the promise.'],
    hard: ['Demand comes in two short peaks a day, and rain makes it worse.', 'Cooking time is a guess.', 'Pairing orders with riders is a problem with no fast perfect answer, and a new answer is needed every minute or so.', 'Capacity is people. You cannot start 10,000 more riders with a script.'],
  },
  numbers: [
    { value: '1.14B', label: 'orders in the year to March 2026', level: 'documented', src: ['agm'] }, { value: '27.5M', label: 'monthly customers in April–June 2026, all services', level: 'documented', src: ['letter'] },
    { value: '648K', label: 'delivery partners active in a month, April–June 2026', level: 'documented', src: ['letter'] }, { value: '9,500', label: 'food orders a minute at the New Year’s Eve peak in 2021', level: 'reported', src: ['nye'] },
    { value: '~200M', label: '“can we deliver?” checks a minute that Swiggy designed for', level: 'documented', src: ['serve1'] }, { value: '1 minute', label: 'for a whole city’s assignment round, start to finish', level: 'documented', src: ['dsp'] },
    { value: '144 → 71 ms', label: 'for a batch of 30 predictions (99th percentile), after scoring in small groups', level: 'documented', src: ['dsp'] }, { value: '1,171', label: 'dark stores for quick grocery delivery, in 131 cities', level: 'documented', src: ['letter'] },
  ],
  evolution: {
    title: 'From finding a rider to planning a city', lead: 'Each step uses the same riders better.',
    steps: [
      { when: '2014', title: 'Restaurants without their own riders', text: 'Swiggy starts in Bengaluru. Many restaurants had no delivery staff, so Swiggy provided the riders and not only the menu.', lesson: 'Owning the hard part of the journey can be the product.', level: 'general', src: [] },
      { when: '2019', title: 'Delivery time as a formula', text: 'Engineers describe the journey in four parts. A rider is found and travels while the food is cooking, so only the longer of those two matters. The ride to the customer comes after.', lesson: 'Find what happens in parallel. Making the shorter side faster gains nothing.', level: 'documented', src: ['one'] },
      { when: '2020', title: 'Matching instead of “nearest rider”', text: 'Researchers and Swiggy test a method on real city data. It collects orders for about three minutes, groups the ones that fit, and pairs all of them with riders at once. In these tests, delivery time was about 30% shorter than with earlier strategies.', lesson: 'A short wait can buy a much better decision.', level: 'documented', src: ['match'] },
      { when: 'About 2021', title: 'Jobs, legs, trips and tasks', text: 'The logistics system is rebuilt around events. A trip is a list of tasks such as “collect” and “drop”, and trips can be merged. The same platform can then carry food, groceries and parcels.', lesson: 'Name the general thing (a trip), and the next product costs less to build.', level: 'documented', src: ['logistics'] },
      { when: '31 December 2022', title: 'A war room for one night', text: 'More than 400 employees sit together at headquarters on the busiest evening of the year, behind more than 300,000 delivery partners. Planning started 40 days earlier.', lesson: 'For a peak you know about, prepare people as well as servers.', level: 'documented', src: ['war'] },
      { when: '2026', title: 'Many speeds at once', text: 'Restaurant food had reached about 680 cities by 2024. By mid-2026, groceries also leave from 1,171 dark stores in 131 cities, each with only a small area around it.', lesson: 'A faster promise shrinks the area you can serve, so you need more places to start from.', level: 'documented', src: ['letter', 'kafka'] },
    ],
  },
  choices: [
    { q: 'When do you choose a rider?', picked: 'In rounds: collect orders briefly, then match them all together.', instead: 'Giving each order to the nearest free rider at once.', why: 'The nearest rider for one order may be the only good rider for the next.', cost: 'Every order waits for its round, and the round must finish in time.', level: 'documented', src: ['dsp', 'match'] },
    { q: 'When does the rider set off?', picked: 'Just in time, so that they arrive when the food is ready.', instead: 'Immediately.', why: 'A rider standing in a restaurant is capacity thrown away.', cost: 'If the food is ready early, or the rider says no, the plan falls apart and food gets cold.', level: 'documented', src: ['two'] },
    { q: 'How many orders in one trip?', picked: 'A few, when places and times are close.', instead: 'One order for each rider.', why: 'Swiggy wrote that putting orders together could double what the same fleet can do.', cost: 'The first customer’s food travels further.', level: 'documented', src: ['two', 'match'] },
    { q: 'What if there are too few riders?', picked: 'Each area has stress levels. Under stress, long trips are not offered.', instead: 'Accepting everything and being late.', why: 'A short trip frees a rider sooner, so more people get dinner.', cost: 'Some customers see fewer restaurants, and some sales are lost.', level: 'documented', src: ['serve2'] },
  ],
  data: {
    title: 'Different data, different patience', lead: 'An order must be exact. A rider’s position only has to be recent.',
    rows: [
      { what: 'Orders', store: 'DynamoDB or MySQL', key: 'order_id', stale: 'Never: it involves money', level: 'documented' }, { what: 'Area index', store: 'Memory, by GeoHash', key: 'square on the map', stale: 'Minutes are fine', level: 'documented' },
      { what: 'Facts for predictions', store: 'Redis', key: 'rider or restaurant ID', stale: 'Minutes are fine', level: 'documented' }, { what: 'Rider positions', store: 'Memory, newest only', key: 'rider_id', stale: 'Seconds', level: 'general' }, { what: 'Events between services', store: 'Kafka', key: 'order_id', stale: 'Seconds', level: 'documented' },
    ],
    codeTitle: 'Order to door, as a formula', codeLevel: 'documented',
    code: 'delivery_time =\n  max(\n    assignment_delay + first_mile,  // find a rider, ride there\n    prep_time                       // cook the food\n  )\n  + last_mile                       // ride to the customer',
    notes: ['max() is there because the kitchen and the rider work at the same time.', 'If cooking takes 25 minutes and the rider needs 10, a closer rider does not help at all.', 'Just-in-time dispatch tries to make both sides of max() equal.'], src: ['one', 'cdc', 'dsp', 'serve2', 'kafka'],
  },
  failures: {
    title: 'When dinner does not arrive', lead: 'Some of these are software problems. The hardest one is not.',
    items: [
      { when: '6 April 2022', title: 'Two rivals go down together', level: 'reported', src: ['down'], chain: ['Swiggy and Zomato both stop working for many users.', 'It happens at the same time, across India.', 'Both come back after about half an hour.', 'Neither published a detailed cause.'], lesson: 'When two competitors fail at once, suspect something they share. You depend on more companies than the ones on your diagram.' },
      { when: 'Any rainy evening', title: 'The stress spiral', level: 'model', src: [], chain: ['Rain brings more orders and slower roads.', 'Orders wait longer for a rider.', 'Riders arrive to a queue at the restaurant.', 'Late customers call and cancel, and the cooked food is wasted.', 'Hiding far restaurants makes trips shorter, and riders come free again.'], lesson: 'When capacity cannot grow, reduce the work. Do it early, before the queue is long.' },
      { when: 'Design case', title: 'The predictions stop', level: 'documented', src: ['serve2'], chain: ['The machine-learning platform is slow or cannot be reached.', 'The caller waits only a short time.', 'It uses a simple statistical guess made from recent orders.', 'Lists still load, with slightly worse time estimates.'], lesson: 'Clever parts need a simple substitute. A rough answer now beats a perfect answer too late.' },
    ],
  },
  estimate: {
    lead: 'How many riders does a dinner peak need? Change the waiting time and see how valuable one minute is.',
    inputs: [
      { key: 'o', label: 'Orders per minute', min: 200, max: 12000, step: 100, start: 9500, show: fmt }, { key: 't', label: 'Riding time per order', min: 10, max: 40, step: 1, start: 22, show: (x) => `${x} min` },
      { key: 'w', label: 'Waiting at the restaurant', min: 0, max: 20, step: 1, start: 9, show: (x) => `${x} min` }, { key: 'b', label: 'Orders per trip, on average', min: 1, max: 2, step: 0.05, start: 1, show: (x) => x.toFixed(2) },
    ],
    rows: (v) => {
      const each = (v.t + v.w) / v.b;
      return [
        { label: 'Rider time for one order', how: '(riding + waiting) ÷ orders per trip', value: `${each.toFixed(1)} min` }, { label: 'Riders busy at the peak', how: 'orders per minute × rider minutes', value: fmt(v.o * each) },
        { label: 'Riders to have online', how: '÷ 0.8, because nobody is busy every second', value: fmt((v.o * each) / 0.8) }, { label: 'Riders saved by one minute less waiting', how: 'orders per minute ÷ orders per trip ÷ 0.8', value: fmt(v.o / v.b / 0.8) },
      ];
    },
    takeaway: 'This is Little’s law: work in progress = arrival rate × time each one takes. It works for riders, for servers and for queues in shops.',
  },
  traces: [
    { label: '🍛 Order a biryani', steps: [
      { title: 'Who can reach me?', node: 'listing', level: 'documented', text: 'Your location is turned into a map square. The service checks distance, area stress and expected time for restaurants nearby.' }, { title: 'Place the order', node: 'orders', level: 'general', text: 'The order and the payment are saved before anything else happens.' }, { title: 'Start cooking', node: 'kitchens', level: 'documented', text: 'The restaurant accepts. A model estimates the cooking time from the dishes and how busy the kitchen is.' },
      { title: 'Score the pairs', node: 'predict', level: 'documented', text: 'In the next round, your order is scored against available riders in the area.' }, { title: 'Pick the best plan', node: 'assign', level: 'documented', text: 'Dispatch chooses the best pairs for the whole city and not just for you.' }, { title: 'Ride', node: 'riders', level: 'documented', text: 'The rider gets a trip: collect here, drop there. Maybe another order joins it.' },
    ] },
    { label: '🗺️ Watch the bike move', steps: [
      { title: 'The phone reports', node: 'riders', level: 'documented', text: 'The rider’s app sends GPS points as it moves.' }, { title: 'Clean the signal', node: 'gps', level: 'documented', text: 'Points that jump too far are ignored. Speed comes from the distance between good points.' },
      { title: 'Guess the arrival again', node: 'predict', level: 'documented', text: 'Each part of the journey has its own model: before assignment, first mile, waiting and last mile. The guess is refreshed at regular intervals.' }, { title: 'Move the bike', node: 'users', level: 'general', text: 'Your map shows the new position and the new time.' },
    ] },
  ],
  glossary: [
    ['🥡', 'First mile', 'The rider’s trip to the restaurant.'], ['🏠', 'Last mile', 'The trip from the restaurant to your door.'], ['🧩', 'Matching', 'Choosing pairs so that the total cost of all pairs is as small as possible.'],
    ['📦', 'Batching', 'Carrying several orders in one trip. In computing: doing several small jobs together.'], ['🗺️', 'GeoHash', 'A short text code for a square on the map. Nearby places usually start with the same letters.'], ['📏', 'Little’s law', 'How many are in progress = how fast they arrive × how long each one takes.'], ['🏪', 'Dark store', 'A small warehouse for quick delivery, closed to shoppers.'],
  ],
  quiz: [
    { q: 'Cooking takes 25 minutes. The rider needs 3 minutes to be found and 7 to arrive. You make finding a rider twice as fast. How much sooner does the food arrive?', options: ['1.5 minutes', '3 minutes', 'Not at all', '7 minutes'], answer: 2, why: 'The kitchen is the longer side. The rider would only wait longer.' },
    { q: '3,000 orders arrive each minute and each one uses 30 rider minutes. How many riders are busy?', options: ['3,000', '9,000', '30,000', '90,000'], answer: 3, why: 'Little’s law: 3,000 × 30 = 90,000. Save one minute on each and 3,000 riders are free.' },
    { q: 'The prediction service times out. What should dispatch do?', options: ['Wait until it answers', 'Use simple averages from recent orders', 'Cancel the orders', 'Send every order to the nearest rider in India'], answer: 1, why: 'A rough estimate keeps food moving. Only the quality of the choice drops for a while.' },
    { q: 'Why collect orders for a short time before giving them to riders?', options: ['To save database writes', 'More orders to compare means better pairs', 'Riders prefer it', 'To give kitchens more time'], answer: 1, why: 'With several orders and riders you can minimise the total, and also find orders that fit in one trip.' },
  ],
  notPublic: ['The real rules that decide pay, area limits and stress levels.', 'How many servers Swiggy runs and what they cost.', 'Current versions of these systems. Several engineering posts are around five years old.'],
  assumptions: ['Every capacity and price, including $1 an hour for each rider, which is a round number and not Swiggy’s pay.', 'Twelve app visits for each order, eight updates for each order and one GPS point every five seconds.', 'Riding, waiting and cooking minutes, and a 30% gain from carrying orders together.', 'In rain: 30% more orders, 35% slower rides and 15% fewer riders.', 'Swiggy’s own engineering blog (bytes.swiggy.com) could not be opened while this page was written. Facts linked to it come from search excerpts of those posts, so check the original before you quote them.'],
};
