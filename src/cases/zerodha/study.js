import { fmt, lat, ms, pct, tier, tone } from '../../casekit/sim.js';

const src = {
  hello: { label: 'Zerodha Tech: Hello, World! (2020)', url: 'https://zerodha.tech/blog/hello-world/' },
  sense: { label: 'Zerodha Tech: scaling with common sense', url: 'https://zerodha.tech/blog/scaling-with-common-sense/' },
  future: { label: 'Zerodha Tech: being future ready with common sense', url: 'https://zerodha.tech/blog/being-future-ready-with-common-sense/' },
  journey: { label: 'Zerodha: from your phone to the exchange, the journey of an order', url: 'https://tradingqna.com/t/from-your-phone-to-the-exchange-journey-of-an-order/194608' },
  infra: { label: 'Zerodha: infrastructure upgrades (2024)', url: 'https://zerodha.com/z-connect/business-updates/zerodhas-infrastructure-upgrades' },
  pg: { label: 'Zerodha Tech: working with PostgreSQL', url: 'https://zerodha.tech/blog/working-with-postgresql/' },
  pdf: { label: 'Zerodha Tech: 1.5+ million PDFs in 25 minutes', url: 'https://zerodha.tech/blog/1-5-million-pdfs-in-25-minutes/' },
  mortem: { label: 'Zerodha: today’s technical issues, a post-mortem', url: 'https://zerodha.com/z-connect/general/todays-technical-issues-postmortem' },
  rca: { label: 'Zerodha: report to the exchange on 3 October 2022', url: 'https://zerodha.com/z-connect/wp-content/uploads/2022/10/RCA-dated-03-10-2022.pdf' },
  sorry: { label: 'Zerodha: an apology for two tech issues (December 2023)', url: 'https://zerodha.com/z-connect/general/an-apology-for-the-two-consecutive-tech-issues-in-the-last-two-months' },
};

const parts = {
  users: {
    icon: '📱', title: 'Traders', real: 'more than a million online at any moment in market hours', level: 'documented', src: ['future'],
    what: 'They watch prices, check their positions and place orders. Most of the time they look, and only sometimes they trade.', why: 'The market opens at 9:15 for everybody, so everybody arrives at 9:15.', scale: 'Treat looking and trading as two different systems.', tradeoff: 'On a day when the market falls, people who never trade also log in to look.',
  },
  ticker: {
    icon: '📈', title: 'Ticker', real: 'one Go program that holds hundreds of thousands of WebSocket connections', level: 'documented', src: ['sense', 'future'],
    what: 'Pushes live prices to every open app.', why: 'Prices change many times a second. Asking for them again and again would cost far more than being told.', scale: 'Prices are the same for everyone, so add copies and split the users among them.', tradeoff: 'Every byte is multiplied by millions of messages a second, so messages must be very small.',
  },
  feed: {
    icon: '📡', title: 'Market data', real: 'the stream of prices from the exchanges', level: 'general', src: [],
    what: 'Every trade and every price change, as the exchange publishes it.', why: 'It is the source for the ticker and the charts.', scale: 'It arrives once and is copied many times inside.', tradeoff: 'An old price is worse than no price, so late updates are dropped.',
  },
  api: {
    icon: '🚪', title: 'Kite servers', real: 'written in Go, on AWS, growing and shrinking with the traffic', level: 'documented', src: ['hello', 'infra'],
    what: 'Answer every request from the app: positions, holdings, order lists and new orders.', why: 'They do almost no work of their own. They fetch ready-made bytes and pass them on.', scale: 'They hold no state, so you can add copies.', tradeoff: 'New servers need time to start. The opening bell does not wait.',
  },
  cache: {
    icon: '⚡', title: 'Redis', real: 'everything you see on Kite comes from here', level: 'documented', src: ['sense'],
    what: 'Holds today’s orders, positions and portfolio for each user, already in the form that the app needs.', why: 'One lookup in memory, and no calculation while the user waits.', scale: 'A trading platform mostly needs only today’s data. Millions of users fit in a few hundred gigabytes.', tradeoff: 'Another program must keep it filled. If that program stops, users see old numbers.',
  },
  db: {
    icon: '🐘', title: 'PostgreSQL and ClickHouse', real: 'hundreds of billions of rows, run by Zerodha itself', level: 'documented', src: ['pg', 'infra'],
    what: 'Keeps the permanent record: every trade, ledger entry and holding.', why: 'Tax reports and regulators need years of history.', scale: 'Older financial years live on smaller servers, because few people ask for them.', tradeoff: 'It must never be on the path of a busy trading screen.',
  },
  oms: {
    icon: '🗂️', title: 'Order system', real: 'OmneNest, a product from another company, in 8 separate installations', level: 'documented', src: ['infra', 'journey'],
    what: 'Records the order, checks that you have the money, and sends it to the exchange. Each installation is a “silo” with its own users.', why: 'The law requires risk checks before an order leaves the broker.', scale: 'Build another complete silo, and give it some of the customers.', tradeoff: 'You cannot fix the inside of a product you do not own. You can only limit how many people it hurts.',
  },
  lines: {
    icon: '🔌', title: 'Leased lines', real: '44 private lines to the exchanges in 2024, up from 14 before Covid', level: 'documented', src: ['infra', 'journey'],
    what: 'Private cables from Zerodha’s racks to the exchanges.', why: 'Orders do not travel over the public internet on this last step.', scale: 'They are sold by messages per second, and not by bandwidth. One for 5,000 a second costs about ₹2.5 crore with its backup.', tradeoff: 'It is a real cable. Sometimes a road crew digs it up.',
  },
  exchange: {
    icon: '🏛️', title: 'The exchange', real: 'NSE, BSE and MCX', level: 'documented', src: ['journey'],
    what: 'Matches buyers with sellers: best price first, and first come, first served at the same price.', why: 'Only the exchange can say that a trade happened.', scale: 'It is not yours to scale.', tradeoff: 'If it stops, every broker stops.',
  },
};

const sim = {
  title: 'Survive 9:15 in the morning', lead: 'Millions look, thousands trade, and everybody comes at the same minute.', first: 'oms', latencyLimit: 300, baseCost: 30, statusSub: 'What a trader feels',
  status: { smooth: ['Orders go straight through', '📈'], degraded: ['Orders are waiting', '⏳'], down: ['Trading is stuck', '⚠'] },
  load: { icon: '📱', label: 'Traders online', min: 1e5, max: 4e6, start: 3e5, chips: [3e5, 1e6, 2e6, 4e6] },
  parts: {
    ticker: { icon: '📈', label: 'Tickers', cap: 1e6, unit: 'prices/s', cost: 0.8, min: 1, max: 150, start: 5, hot: 'Prices are arriving late on people’s screens. Add ticker servers.' },
    api: { icon: '🚪', label: 'Kite servers', cap: 30e3, unit: 'req/s', cost: 1, min: 1, max: 200, start: 4, levers: ['etag'], hot: 'The Kite servers are full. Add more, or answer “nothing changed” when that is true.' },
    cache: { icon: '⚡', label: 'Redis', cap: 100e3, unit: 'reads/s', cost: 1.2, min: 1, max: 60, start: 1, hot: 'Redis is at its limit. Add instances.' },
    db: { icon: '🐘', label: 'Database', cap: 5e3, unit: 'q/s', cost: 5, min: 1, max: 60, start: 4, levers: ['hot'], hot: 'Screens are reading from the database. Put ready-made answers in memory.' },
    oms: { icon: '🗂️', label: 'Order silos', more: 'Add silos', cap: 800, unit: 'orders/s', cost: 25, min: 1, max: 40, start: 2, levers: ['calm', 'filter'], hot: 'The order systems have a queue. People see “pending” and tap again.' },
    lines: { icon: '🔌', label: 'Exchange lines', more: 'Add lines', cap: 500, unit: 'orders/s', cost: 12, min: 2, max: 70, start: 3, levers: ['filter'], hot: 'The lines to the exchange are full. Order more, but remember that they take weeks to arrive.' },
  },
  nodes: {
    users: { x: 82, y: 250, w: 136, h: 84, icon: '📱', label: 'Traders' }, ticker: { x: 400, y: 80, w: 184, h: 104 }, feed: { x: 885, y: 80, w: 158, h: 76, icon: '📡', label: 'Market data' },
    api: { x: 330, y: 245, w: 180, h: 104 }, cache: { x: 625, y: 245, w: 176, h: 104 }, db: { x: 885, y: 245, w: 176, h: 104 }, oms: { x: 400, y: 412, w: 184, h: 104 }, lines: { x: 660, y: 412, w: 184, h: 104, label: 'Leased lines' }, exchange: { x: 890, y: 412, w: 152, h: 76, icon: '🏛️', label: 'Exchange' },
  },
  edges: [
    { from: 'feed', to: 'ticker', color: '#2ecc71', label: 'prices' }, { from: 'ticker', to: 'users', color: '#2ecc71', label: 'live prices', dy: -20 }, { from: 'users', to: 'api', color: '#4cc9f0' }, { from: 'api', to: 'cache', color: '#4cc9f0', label: 'look' },
    { from: 'cache', to: 'db', color: '#f5c542', label: 'misses' }, { from: 'api', to: 'oms', color: '#ff9e3d', label: 'trade', dx: 34 }, { from: 'oms', to: 'lines', color: '#ff9e3d' }, { from: 'lines', to: 'exchange', color: '#ff9e3d' },
  ],
  toggles: [
    { key: 'hot', label: 'Ready-made answers in Redis', hint: 'Screens never read from the database' }, { key: 'etag', label: 'Skip unchanged answers', hint: 'ETag and 304: say “nothing changed” and send no data' },
    { key: 'filter', label: 'Quick check in front', hint: 'Refuse impossible orders before the order system' }, { key: 'calm', label: 'Clear status, no double taps', hint: 'Waiting users cannot send the order again' },
  ],
  events: [
    { key: 'bell', icon: '🔔', label: 'The opening bell', text: '9:15. Four times the orders and three times the page views, within seconds.' }, { key: 'dig', icon: '🚧', label: 'A road crew cuts cables', text: 'A third of the lines to the exchange go dead.' },
  ],
  missions: [
    { id: 'z1', title: 'Quiet Tuesday', load: 1e6, budget: 178, text: '1M traders online for under $178/hr.', win: 'Looking is nearly free when the answers are ready.' },
    { id: 'z2', title: 'Opening bell', load: 1e6, event: 'bell', budget: 650, text: '1M traders at 9:15, under $650/hr.', win: 'No queue, so nobody tapped twice.' },
    { id: 'z3', title: 'Cables and a big day', load: 2e6, event: 'dig', budget: 520, text: '2M traders while a third of the lines are dead, under $520/hr.', win: 'You had spare lines before you needed them. That is the only time you can buy them.' },
  ],
  flow(c, ev) {
    const bell = ev === 'bell';
    const prices = c.load * 8; // about 8 price updates a second for each open app
    const ticker = tier(prices, c.ticker, 1e6);
    const look = c.load * 0.2 * (bell ? 3 : 1);
    const first = c.load * 0.0012 * (bell ? 4 : 1);
    const api = tier(look * (c.etag ? 0.6 : 1) + first, c.api, 30e3); // a 304 costs much less than a full answer
    const reads = look * api.pass;
    const cache = tier(reads, c.cache, 100e3);
    const misses = cache.served * (c.hot ? 0.01 : 0.15);
    const db = tier(misses, c.db, 5e3);
    const ordersIn = first * api.pass;
    const good = ordersIn * (c.filter ? 0.85 : 1); // 15% can be refused early
    const liveLines = Math.max(1, Math.round(c.lines * (ev === 'dig' ? 2 / 3 : 1)));
    const lineCap = liveLines * 500;
    const calmPass = Math.min(1, (c.oms * 800) / good, lineCap / good);
    // A visible queue makes people send the order again, which makes the queue longer.
    const sent = good * (c.calm ? 1 : 1 + (1 - calmPass) * 3);
    const oms = tier(sent, c.oms, 800);
    const lines = tier(oms.served, c.lines, lineCap / c.lines);
    const trade = Math.min(1, oms.pass * lines.pass);
    const show = Math.min(ticker.pass, api.pass * cache.pass * (1 - (misses / Math.max(1, cache.served)) * (1 - db.pass)));
    const latency = lat(10, api.u) + lat(25, oms.u) + lat(8, lines.u) + lat(3, cache.u) + (c.hot ? 0 : lat(12, db.u));
    const wait = oms.pass * lines.pass < 1 ? 'queue' : ms(latency);
    return {
      tiers: { ticker, api, cache, db, oms, lines }, ok: Math.min(trade * api.pass, show), latency,
      note: !c.calm && calmPass < 1 ? `Snowball: people see “pending” and tap again. ${fmt(sent - good)} extra orders a second.` : undefined,
      edges: { 'feed-ticker': [prices / 1000], 'ticker-users': [prices / 10, 1 - ticker.pass], 'users-api': [look + first, 1 - api.pass], 'api-cache': [reads, 1 - cache.pass], 'cache-db': [misses, 1 - db.pass], 'api-oms': [sent, 1 - oms.pass], 'oms-lines': [oms.served, 1 - lines.pass], 'lines-exchange': [lines.served] },
      detail: { users: `${fmt(c.load)} online`, feed: 'same for everyone', exchange: `${fmt(lines.served)} orders/s`, lines: ev === 'dig' ? `${liveLines} of ${c.lines} working` : `${fmt(oms.served)} / ${fmt(lineCap)}` },
      stats: [
        { label: 'Orders reaching the exchange', value: pct(trade), color: tone(1 - trade, 0.01, 0.1) }, { label: 'Screens up to date', value: pct(show), color: tone(1 - show, 0.01, 0.1) }, { label: 'Order delay', value: wait, color: wait === 'queue' ? '#ff3b4e' : tone(latency, 120, 300) },
        { label: 'People looking', value: `${fmt(look)}/s` }, { label: 'Orders', value: `${fmt(sent)}/s`, sub: sent > good * 1.01 ? 'with repeats' : undefined }, { label: 'Hurt if one silo fails', value: pct(1 / c.oms), color: tone(1 / c.oms, 0.15, 0.4) },
      ],
    };
  },
};

export default {
  id: 'zerodha', name: 'Zerodha', accent: '#4c8bf5', lab: '📖 Order book lab', src, parts, sim,
  problem: {
    eyebrow: '📈 Stock trading', title: 'Everybody arrives at 9:15', lead: 'A video that starts five seconds late is annoying. An order that arrives five seconds late can cost real money. And the whole country logs in at the same minute.',
    needs: ['Show live prices and correct positions to everyone.', 'Check the money and risk for each order, then send it to the exchange quickly.', 'Never lose an order, and never send it twice.', 'After the market closes, calculate and send millions of legal documents before morning.'],
    hard: ['Traffic can grow ten times within ten seconds.', 'The core order system belongs to another company.', 'The last step runs on physical cables that take weeks to order.', 'Everybody can see your downtime, and they lose money during it.'],
  },
  numbers: [
    { value: '1M+', label: 'people online at any moment in market hours', level: 'documented', src: ['future'] }, { value: '~16M/s', label: 'price updates sent to users, in 2020', level: 'documented', src: ['hello'] },
    { value: '100,000s/s', label: 'requests at peak hours', level: 'documented', src: ['hello'] }, { value: '30', label: 'people in the tech team in 2020, at what was by then India’s largest broker', level: 'documented', src: ['hello'] },
    { value: '1 → 8', label: 'separate order systems, before Covid and in July 2024 (two of the eight were still in testing)', level: 'documented', src: ['infra'] }, { value: '14 → 44', label: 'leased lines to the exchanges in the same years', level: 'documented', src: ['infra'] },
    { value: '20 → 4 TB', label: 'after moving old financial records from PostgreSQL to ClickHouse', level: 'documented', src: ['infra'] }, { value: '8 h → 25 min', label: 'to create, sign and email 1.5 million PDFs every night', level: 'documented', src: ['infra', 'pdf'] },
  ],
  evolution: {
    title: 'A small team that keeps replacing its own work', lead: 'Kite was rewritten several times. The simple ideas stayed.',
    steps: [
      { when: '2013', title: 'Scripts for boring work', text: 'The tech team starts with a few people and automates office tasks in Python. Building a trading platform is not even an idea yet.', lesson: 'Learn the business before you design for it.', level: 'documented', src: ['future', 'hello'] },
      { when: '2015', title: 'Kite, in Python', text: 'The first version hides the vendor’s confusing order system behind one clean API. It launches with barely a thousand people online.', lesson: 'Put your own clean interface in front of anything you do not control. You will be glad later.', level: 'documented', src: ['future'] },
      { when: '2017', title: 'Rewritten in Go', text: 'After using up every easy improvement in Python, the team rewrites the backend. The ticker, already in Go, is rewritten about five times over the years.', lesson: 'Improve the program first. Buy more servers second.', level: 'documented', src: ['future', 'sense'] },
      { when: '2020–2024', title: 'Silos', text: 'Covid brings a flood of new investors. The single order system becomes eight independent ones in Mumbai and Chennai. Each customer belongs to one of them.', lesson: 'If one box cannot grow, use many boxes. When one breaks, the others keep working.', level: 'documented', src: ['infra', 'journey'] },
      { when: '2023–2024', title: 'Faster nights', text: 'Over 20 TB of old records move to ClickHouse. The nightly documents move from one huge server to many short-lived workers.', lesson: 'Work that splits into independent pieces is the best work to spread over many machines.', level: 'documented', src: ['infra', 'pdf'] },
    ],
  },
  choices: [
    { q: 'Where do the numbers on the screen come from?', picked: 'Redis: ready-made answers, written there by another program.', instead: 'Asking the database for each screen.', why: 'A read is one lookup and a copy of bytes. Nothing is calculated.', cost: 'Two copies of the truth, and a program that must keep them equal.', level: 'documented', src: ['sense'] },
    { q: 'How do you grow a system you cannot change?', picked: 'Several complete, independent silos.', instead: 'One bigger order system.', why: 'A problem in one silo hurts only its own customers.', cost: 'More racks, more cables and more to look after. A silo cannot easily borrow space from another.', level: 'documented', src: ['infra', 'rca'] },
    { q: 'Which database?', picked: 'PostgreSQL with sensible tables, for a very long time.', instead: 'A distributed database from the beginning.', why: 'Well indexed and split by month, it held hundreds of billions of rows.', cost: 'Splitting it over servers by financial year was work the team did itself.', level: 'documented', src: ['sense', 'pg'] },
    { q: 'Buy services or run them yourself?', picked: 'Run open-source software yourself.', instead: 'Managed cloud services.', why: 'Low cost, and the team understands and controls each part.', cost: 'When it breaks at 9:15, it is yours to fix.', level: 'documented', src: ['hello', 'future'] },
  ],
  data: {
    title: 'Hot today, cold tomorrow', lead: 'During the day only today matters. That one fact makes the fast part small enough to keep in memory.',
    rows: [
      { what: 'Orders and positions today', store: 'Redis, not saved to disk', key: 'user_id', stale: 'Refreshed when something changes', level: 'documented' }, { what: 'ETags', store: 'Redis', key: 'user_id, page', stale: 'Deleted when the data changes', level: 'documented' }, { what: 'Trades and ledger', store: 'PostgreSQL, then ClickHouse', key: 'user, by month', stale: 'Permanent, almost never changes', level: 'documented' },
      { what: 'Price history for charts', store: 'ClickHouse', key: 'stock, time', stale: 'Permanent', level: 'documented' }, { what: 'Events between systems', store: 'Kafka', key: 'by topic', stale: 'Seconds', level: 'documented' },
    ],
    codeTitle: 'Reading your orders, the cheap way', codeLevel: 'general',
    code: 'func Orders(w, r) {\n  tag := redis.HGet("etag:"+user, "orders")\n  if r.Header("If-None-Match") == tag {\n    w.WriteHeader(304)        // nothing changed, send nothing\n    return\n  }\n  body := redis.Get("orders:" + user)  // ready-made JSON\n  w.Header("ETag", tag)\n  w.Write(body)               // copy bytes, no calculation\n}',
    notes: ['The JSON is created when an order changes, not when somebody looks.', 'If the app already has the newest answer, the reply is a few bytes. Zerodha says this saves terabytes every month.', 'When an order changes, its tag is deleted, so the next look gets the full answer.'], src: ['sense', 'infra', 'pg', 'hello'],
  },
  failures: {
    title: 'What went wrong, in their own words', lead: 'Zerodha publishes its reports. Three of them each teach something different.',
    items: [
      { when: 'A morning at 9:14', title: 'The snowball at the opening', level: 'documented', src: ['mortem'], chain: ['The order system loses its connection just as the market opens.', 'Hundreds of thousands of orders wait, marked “validation pending”.', 'Worried customers place the same orders again.', 'The queue now grows faster than anyone can empty it.', 'Over 90% of the load was already handled by Zerodha’s own systems. The last 10% stopped everything.'], lesson: 'A slow system with worried users makes its own extra traffic. Say clearly what happened to the first order.' },
      { when: '3 October 2022', title: 'The reboot before the bell', level: 'documented', src: ['rca'], chain: ['A planned restart damages an old operating system that is no longer supported.', 'At 8:50 the team moves to another server.', 'The new one does not work until the exchange IDs are switched too.', 'Some customers cannot place orders from 9:00 to 9:31.', 'The others are in different silos and notice nothing.'], lesson: 'Test the spare before you need it, including the settings nobody remembers.' },
      { when: '4 December 2023', title: 'The database that was too accurate', level: 'documented', src: ['sorry'], chain: ['At the weekend, a routine update makes the “where is this IP address?” database more precise.', 'On Monday, many users seem to log in from a new place, and get a warning email.', 'Confused, they reset their passwords, all at once.', 'The login system struggles, and about 10% of active users have trouble for about 30 minutes.'], lesson: 'Changing data can break a system just like changing code. Release both slowly.' },
    ],
  },
  estimate: {
    lead: 'Plan the opening minute. Orders per day look small until you see when they arrive.',
    inputs: [
      { key: 'o', label: 'Orders in a day', min: 1e6, max: 5e7, step: 1e6, start: 1.5e7, show: fmt }, { key: 'x', label: 'Opening peak, compared with the average', min: 1, max: 20, step: 1, start: 10, show: (n) => `${n}×` },
      { key: 's', label: 'Orders one silo can take', min: 200, max: 3000, step: 100, start: 800, show: (n) => `${fmt(n)}/s` }, { key: 'l', label: 'Messages one line can carry', min: 500, max: 5000, step: 500, start: 5000, show: (n) => `${fmt(n)}/s` },
    ],
    rows: (v) => {
      const avg = v.o / 22500;
      const peak = avg * v.x;
      return [
        { label: 'Average rate', how: 'orders ÷ 22,500 seconds (9:15 to 15:30)', value: `${fmt(avg)}/s` }, { label: 'At the opening', how: 'average × peak', value: `${fmt(peak)}/s` },
        { label: 'Silos', how: 'peak ÷ silo size ÷ 0.6, plus one spare', value: fmt(Math.ceil(peak / v.s / 0.6) + 1) }, { label: 'Lines', how: 'peak ÷ line size ÷ 0.6, then two of each', value: fmt(Math.ceil(peak / v.l / 0.6) * 2) },
      ];
    },
    takeaway: 'You pay for the peak all day long. That is the price of a service that is judged by its worst minute.',
  },
  traces: [
    { label: '🛒 Buy 10 shares', steps: [
      { title: 'Tap Buy', node: 'users', level: 'documented', text: 'At login you were connected to your silo, so the path of your order is already known.' }, { title: 'Into the cloud', node: 'api', level: 'documented', text: 'Cloudflare filters attacks, a load balancer picks a server, and the order goes over a private line to a data centre in Mumbai or Chennai.' },
      { title: 'Three checks', node: 'oms', level: 'documented', text: 'A quick check refuses impossible orders. Then the order system gives yours an ID, and the risk system checks your money.' }, { title: 'The last cable', node: 'lines', level: 'documented', text: 'A leased line carries it to the exchange. A second line from another company is ready to take over.' },
      { title: 'Matched', node: 'exchange', level: 'documented', text: 'The exchange gives it its own ID and looks for a seller. OPEN means that it arrived. COMPLETE means that you own the shares.' },
    ] },
    { label: '👀 Look at your positions', steps: [
      { title: 'Open the page', node: 'users', level: 'documented', text: 'The app asks for your positions, and says which version it already has.' }, { title: 'Anything new?', node: 'api', level: 'documented', text: 'If nothing has changed, the server answers 304 with no data, and you are done.' },
      { title: 'One lookup', node: 'cache', level: 'documented', text: 'Otherwise it copies the ready-made answer out of Redis.' }, { title: 'Prices keep moving', node: 'ticker', level: 'documented', text: 'Your profit changes with the live price stream, without asking again.' },
    ] },
  ],
  glossary: [
    ['🗂️', 'OMS', 'Order management system. It records each order and follows it until it is done.'], ['🛡️', 'RMS', 'Risk management system. It checks that you can afford the order.'], ['🏚️', 'Silo', 'A complete, separate copy of a system that serves only some of the users. Also called a cell.'],
    ['📖', 'Order book', 'The list of all waiting buy and sell orders for one share.'], ['🏷️', 'ETag', 'A label for one version of an answer. If the label is the same, the answer need not be sent again.'], ['⛄', 'Retry storm', 'Users or programs trying again so often that they keep the system down.'], ['📈', 'Tick', 'One price update.'],
  ],
  quiz: [
    { q: 'You have 8 silos and one fails completely. How many customers are affected?', options: ['All of them', 'About one in eight', 'Half', 'Nobody'], answer: 1, why: 'Each customer belongs to one silo. That is what silos are for: a smaller blast radius.' },
    { q: 'Orders show “pending” and customers keep sending them again. What helps most in that minute?', options: ['Show the first order clearly and block repeats', 'Send an email', 'Make the button bigger', 'Restart the exchange'], answer: 0, why: 'The repeats are now most of the traffic. Remove them and the queue can empty.' },
    { q: 'Why can Zerodha keep everything users see in memory?', options: ['Memory is free', 'A trading screen mostly needs only today’s data', 'There are few users', 'Prices never change'], answer: 1, why: 'History goes to PostgreSQL and ClickHouse. The hot part is only a few hundred gigabytes.' },
    { q: 'A page is asked for 100,000 times a second and has usually not changed. What is the cheapest good answer?', options: ['The full page', 'A compressed page', '304 Not Modified', 'An error'], answer: 2, why: 'The app keeps its copy and the server sends a few bytes.' },
  ],
  notPublic: ['How many orders each silo can really take.', 'The highest number of orders in one second.', 'What the vendor’s order system does inside.'],
  assumptions: ['Every capacity and price per server, silo and line. Real lines are larger: Zerodha describes one with 5,000 messages a second.', 'Each open app gets 8 prices and asks for 0.2 pages a second.', 'At the bell: 4 times the orders and 3 times the page views.', '15% of orders can be refused by the quick check, and each stuck order causes up to three more.'],
};
