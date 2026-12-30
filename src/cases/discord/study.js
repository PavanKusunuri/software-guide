import { fmt, lat, ms, pct, tier, tone } from '../../casekit/sim.js';

const src = {
  trillions: { label: 'Discord: how Discord stores trillions of messages (2023)', url: 'https://discord.com/blog/how-discord-stores-trillions-of-messages' },
  billions: { label: 'Discord: how Discord stores billions of messages (2017)', url: 'https://discord.com/blog/how-discord-stores-billions-of-messages' },
  max: { label: 'Discord: Maxjourney, a million online users in one server', url: 'https://discord.com/blog/maxjourney-pushing-discords-limits-with-a-million-plus-online-users-in-a-single-server' },
  voice: { label: 'Discord: behind the scenes of the 25 March 2026 voice outage', url: 'https://discord.com/blog/behind-the-scenes-of-the-3-25-26-voice-outage' },
  mau: { label: 'Neowin: Discord as it weighs going public (2026)', url: 'https://www.neowin.net/news/discord-users-may-see-more-monetization-as-company-weighs-going-public/' },
};

const parts = {
  users: {
    icon: '🎮', title: 'People chatting', real: 'desktop, phone, browser and console', level: 'documented', src: ['voice'],
    what: 'Each device keeps one connection open all day. Messages, typing, who is online and who joined a voice channel all arrive through it.', why: 'Chat must be pushed. Asking the server “anything new?” every second would be slow and wasteful.', scale: 'Count open connections as well as messages. An idle user still costs memory.', tradeoff: 'When a server restarts, all its users come back at the same moment.',
  },
  gateway: {
    icon: '🔌', title: 'Gateway', real: 'Elixir servers that hold the WebSocket connections', level: 'documented', src: ['voice'],
    what: 'Keeps the open connections and passes messages between each device and its session.', why: 'Holding a million quiet connections is a different job from running business logic.', scale: 'Add servers. Each holds as many connections as its memory allows.', tradeoff: 'A mass reconnect costs far more than steady traffic, because each session has to load everything again.',
  },
  guild: {
    icon: '🏠', title: 'Guild process', real: 'one Elixir process for each Discord server', level: 'documented', src: ['max'],
    what: 'The single place that knows who is in a server, and decides who must hear about each event.', why: 'One owner means one clear order of events, with no locks.', scale: 'It cannot be split easily. Instead you take work away from it.', tradeoff: 'One process uses one CPU core, so a giant community can fill it.',
  },
  relays: {
    icon: '📡', title: 'Relays', real: 'up to 15,000 connected sessions each', level: 'documented', src: ['max'],
    what: 'Helpers that sit between a big guild and its members. The guild tells each relay once, and the relay tells its members.', why: 'They spread the fan-out over many CPU cores.', scale: 'Add relays as a community grows.', tradeoff: 'Relays need their own copy of some member data. At first they copied everything, which used huge amounts of memory.',
  },
  data: {
    icon: '🦀', title: 'Data services', real: 'written in Rust, between the API and the database', level: 'documented', src: ['trillions'],
    what: 'If many people ask for the same row at the same time, it asks the database once and shares the answer.', why: 'A ping to a big server makes thousands of people open the same channel in the same second.', scale: 'Requests are routed by channel, so all requests for one channel reach the same instance and can be merged.', tradeoff: 'One more network hop, and one more service to run.',
  },
  db: {
    icon: '🗄️', title: 'Message database', real: 'ScyllaDB, 72 nodes after the 2022 move from 177 Cassandra nodes', level: 'documented', src: ['trillions'],
    what: 'Stores every message. Messages in the same channel and time window are kept together.', why: 'Opening a channel means “give me the latest messages here”, so they should sit side by side.', scale: 'Add nodes. Each channel and time window lives on three of them.', tradeoff: 'A very popular channel is still only on three nodes: a hot partition.',
  },
};

const sim = {
  title: 'Keep the chat instant', lead: 'Grow the crowd, then grow one giant community inside it.', first: 'relays', latencyLimit: 300, baseCost: 20, statusSub: 'What a member notices right now',
  status: { smooth: ['Messages are instant', '💬'], degraded: ['Messages are lagging', '⏳'], down: ['Not delivering', '⚠'] },
  load: { icon: '🎮', label: 'People online', min: 1e5, max: 3e7, start: 5e5, chips: [5e5, 2e6, 1e7, 3e7] },
  knobs: [{ key: 'big', icon: '🏟️', label: 'Online in the biggest server', min: 5000, max: 2e6, step: 5000, start: 1e4, hint: 'One community, one guild process' }],
  parts: {
    gateway: { icon: '🔌', label: 'Gateways', cap: 50e3, unit: 'sockets', cost: 0.8, min: 1, max: 1200, start: 18, hot: 'The gateways have no room for more connections. Add servers.' },
    relays: { icon: '📡', label: 'Relays', cap: 15e3, unit: 'sessions', cost: 0.5, min: 0, max: 250, start: 0, levers: ['passive'], hot: 'The biggest server has more live members than its guild process and relays can serve.' },
    data: { icon: '🦀', label: 'Data services', cap: 40e3, unit: 'req/s', cost: 1.5, min: 1, max: 120, start: 2, hot: 'The data services are full. Add instances.' },
    db: { icon: '🗄️', label: 'Database', cap: 5e3, unit: 'q/s', cost: 4, min: 3, max: 200, start: 6, levers: ['coalesce'], hot: 'The message database is overloaded. Add nodes, or merge identical reads.' },
  },
  nodes: {
    users: { x: 82, y: 250, w: 136, h: 84, icon: '🎮', label: 'Members' }, gateway: { x: 310, y: 250, w: 184, h: 104 }, guild: { x: 540, y: 95, w: 160, h: 80, icon: '🏠', label: 'Guild' }, relays: { x: 830, y: 95, w: 180, h: 104 },
    data: { x: 580, y: 390, w: 190, h: 104 }, db: { x: 860, y: 390, w: 180, h: 104 },
  },
  edges: [
    { from: 'users', to: 'gateway', color: '#4cc9f0' }, { from: 'gateway', to: 'guild', color: '#8b95ff', label: 'new message', dx: -30, dy: -16 }, { from: 'guild', to: 'relays', color: '#2ecc71', label: 'fan-out' },
    { from: 'gateway', to: 'data', color: '#ff9e3d', label: 'open channel', dx: -34, dy: 26 }, { from: 'data', to: 'db', color: '#ff9e3d' },
  ],
  toggles: [
    { key: 'coalesce', label: 'Merge identical reads', hint: 'Many people, same question, one database query' }, { key: 'passive', label: 'Passive connections', hint: 'Send details only to people looking at the server; about 90% are not' },
  ],
  events: [
    { key: 'ping', icon: '📣', label: '@everyone in the big server', text: 'Everybody in the biggest server opens the same channel within seconds.' }, { key: 'reconnect', icon: '🔁', label: '17% of sessions drop', text: 'As in March 2026, one in six users has to connect and load everything again.' },
  ],
  missions: [
    { id: 'd1', title: 'Friday night', load: 5e6, budget: 260, text: '5M online for under $260/hr.', win: 'Mostly idle connections, and a database that is hardly bothered.' },
    { id: 'd2', title: 'A million in one room', load: 1e7, set: { big: 1e6 }, budget: 520, text: 'A server with 1M online, under $520/hr.', win: 'You built what Discord’s Maxjourney project built: relays and passive connections.' },
    { id: 'd3', title: '@everyone', load: 1e7, set: { big: 5e5 }, event: 'ping', text: 'Ping 500K people. Do not melt the database.', win: 'Half a million questions became one query.' },
  ],
  flow(c, ev) {
    const re = ev === 'reconnect';
    const gateway = tier(c.load * (re ? 1.17 : 1), c.gateway, 50e3);
    const big = Math.min(c.big, c.load);
    const live = c.passive ? big * 0.1 : big;
    const relays = tier(live, c.relays + 1, 15e3); // the guild process itself can serve one relay's worth
    const opens = c.load * 0.02 * gateway.pass * (re ? 2.5 : 1);
    const hot = ev === 'ping' ? big * 0.2 : 0; // the crowd opens the channel over about five seconds
    const data = tier(opens + hot, c.data, 40e3);
    const even = opens * (c.coalesce ? 0.6 : 1) * data.pass;
    const hotQ = c.coalesce ? Math.min(hot, 50) : hot * data.pass;
    const all = tier(even + hotQ, c.db, 5e3);
    const hotU = hotQ / (3 * 5e3) + all.u * 0.3;
    const isHot = hotQ > 1000 && hotU > all.u;
    const db = isHot ? { ...all, u: hotU, pass: Math.min(1, 1 / hotU), unscalable: true, why: 'A hot partition. All these reads are for one channel, and it lives on only three nodes. More nodes will not help. Merge the identical reads.' } : all;
    const msgs = c.load * 0.01;
    const deliver = gateway.pass * Math.min(1, relays.pass);
    const readOk = data.pass * db.pass;
    const latency = lat(15, gateway.u) + lat(20, relays.u) + (lat(8, data.u) + lat(12, db.u)) * 0.8;
    const share = Math.min(1, big / c.load);
    // Trouble in the biggest server is felt by its members; database trouble is felt by everyone.
    const ok = Math.min(gateway.pass * (1 - (1 - relays.pass) * Math.max(share, 0.15)), readOk);
    return {
      tiers: { gateway, relays, data, db }, ok, latency,
      edges: { 'users-gateway': [c.load, 1 - gateway.pass], 'gateway-guild': [msgs], 'guild-relays': [live, 1 - relays.pass], 'gateway-data': [opens + hot, 1 - data.pass], 'data-db': [even + hotQ, 1 - db.pass] },
      detail: { users: `${fmt(c.load)} online`, guild: `${fmt(big)} members on`, relays: c.relays ? `${fmt(live)} / ${fmt(relays.total)}` : 'none: guild alone' },
      stats: [
        { label: 'Delivered in big server', value: pct(deliver), color: tone(1 - deliver, 0.01, 0.1) }, { label: 'Channels opening', value: pct(readOk), color: tone(1 - readOk, 0.01, 0.1) }, { label: 'Message delay', value: ms(latency), color: tone(latency, 150, 300) },
        { label: 'Reads asked', value: `${fmt(opens + hot)}/s` }, { label: 'Database queries', value: `${fmt(even + hotQ)}/s`, sub: hot > 0 ? `${fmt(hot)}/s for one channel` : undefined },
      ],
    };
  },
};

export default {
  id: 'discord', name: 'Discord', accent: '#5865f2', lab: '📡 Fan-out lab', src, parts, sim,
  problem: {
    eyebrow: '💬 Real-time chat at scale', title: 'One message, a million screens', lead: 'WhatsApp delivers most messages to a few people. On Discord a single message can go to a community with a million people online, and every one of them expects it instantly.',
    needs: ['Push every message, reaction and status change to the right people right away.', 'Keep the full history of every channel, forever, and open it quickly.', 'Let communities grow from five friends to millions of members with no switch to a “large” product.', 'Carry voice and video alongside the chat.'],
    hard: ['In a big server, more people means more messages and more receivers for each. Work grows with the square of the size.', 'One ping sends a crowd to the same channel, so the same few database nodes.', 'Everybody holds an open connection, so any restart causes a rush of reconnects.', 'Permissions differ per channel, so each event has to be checked before it is sent.'],
  },
  numbers: [
    { value: '200M+', label: 'monthly users, as disclosed by the company', level: 'reported', src: ['mau'] }, { value: 'Trillions', label: 'of stored messages', level: 'documented', src: ['trillions'] },
    { value: '177 → 72', label: 'database nodes after moving from Cassandra to ScyllaDB', level: 'documented', src: ['trillions'] }, { value: '15 ms', label: 'p99 for loading old messages after the move; it was 40–125 ms before', level: 'documented', src: ['trillions'] },
    { value: '3.2M/s', label: 'messages copied at the peak of the migration, planned at nine days', level: 'documented', src: ['trillions'] }, { value: '~2M', label: 'people online at once in a single server is the size they are approaching', level: 'documented', src: ['max'] },
    { value: '~90%', label: 'of connections to big servers are from people not looking at them', level: 'documented', src: ['max'] }, { value: '25,000+', label: 'media servers for voice and video calls', level: 'documented', src: ['voice'] },
  ],
  evolution: {
    title: 'Three databases for one kind of data', lead: 'A message is a small, simple thing. Storing trillions of them is not.',
    steps: [
      { when: '2015', title: 'MongoDB, on purpose', text: 'The first version took less than two months and kept everything in one MongoDB replica set. By November, at 100 million messages, the data and its index no longer fitted in memory and response times became unpredictable.', lesson: 'Start simple, but know in advance how you will leave.', level: 'documented', src: ['billions'] },
      { when: '2017', title: 'Cassandra, with 12 nodes', text: 'Messages were grouped by channel and by a time bucket of about ten days, which kept each group under 100 MB. New data was written to both databases until the team trusted the new one.', lesson: 'Choose the storage key from the question you ask most: “the latest messages in this channel”.', level: 'documented', src: ['billions'] },
      { when: 'Early 2022', title: 'Cassandra, with 177 nodes and tired engineers', text: 'Popular channels overloaded the nodes that held them, and slowed everything else. Memory clean-up pauses caused sudden delays. The on-call team was paged often.', lesson: 'A database can hold all your data and still be the wrong one to live with.', level: 'documented', src: ['trillions'] },
      { when: 'May 2022', title: 'ScyllaDB, after fixing the traffic first', text: 'Before moving, Discord built Rust services that merge identical reads. It then rewrote the migration tool, and the estimate dropped from three months to nine days.', lesson: 'A new database does not cure a hot spot. Fix the pattern as well.', level: 'documented', src: ['trillions'] },
      { when: '2023 onwards', title: 'A million people in one server', text: 'Midjourney’s community passed ten million members, with over a million online. Relays and passive connections took work away from the one process that runs it.', lesson: 'When you cannot make something faster, find work it does not need to do.', level: 'documented', src: ['max'] },
    ],
  },
  choices: [
    { q: 'Who decides the order of messages?', picked: 'One process per server owns that server.', instead: 'Several machines sharing the work through locks.', why: 'One owner is easy to reason about, and some jobs need the full picture.', cost: 'A giant community is limited by one CPU core, so work must be moved out.', level: 'documented', src: ['max'] },
    { q: 'What about people who are not looking?', picked: 'Send them only the basics until they open the server.', instead: 'Sending everything to everyone.', why: 'About 90% of connections to big servers are idle, so most of the work was for nothing.', cost: 'Opening a server needs a quick catch-up.', level: 'documented', src: ['max'] },
    { q: 'How do you protect the database from a crowd?', picked: 'Merge identical requests in a service in front of it.', instead: 'Letting each request run its own query.', why: 'The first request does the work and the others wait a few milliseconds for the same answer.', cost: 'All requests for a channel must go to the same instance, so routing matters.', level: 'documented', src: ['trillions'] },
    { q: 'Why leave Cassandra?', picked: 'ScyllaDB: the same data model, written in C++.', instead: 'Tuning Cassandra for longer.', why: 'No garbage collector, so no sudden pauses, and better isolation between workloads.', cost: 'A migration of trillions of rows, and waiting for a missing feature (fast reverse queries).', level: 'documented', src: ['trillions'] },
  ],
  data: {
    title: 'The key is the design', lead: 'Almost every chat question is “show me the newest messages in this channel”. The table is built for that one question.',
    rows: [
      { what: 'Messages', store: 'ScyllaDB', key: '(channel_id, bucket), message_id', stale: 'Quorum reads and writes keep it current', level: 'documented' }, { what: 'Who is online', store: 'Memory, inside processes', key: 'guild_id, user_id', stale: 'A few seconds is fine', level: 'documented' },
      { what: 'Sessions', store: 'Memory, one process per device', key: 'session_id', stale: 'If lost, the app reconnects', level: 'documented' }, { what: 'Member list of a guild', store: 'Shared memory plus recent changes', key: 'guild_id', stale: 'Changes are applied on read', level: 'documented' },
    ],
    codeTitle: 'A simplified message table', codeLevel: 'documented', code: 'CREATE TABLE messages (\n  channel_id bigint,\n  bucket     int,     -- about 10 days\n  message_id bigint,  -- time is inside the ID\n  author_id  bigint,\n  content    text,\n  PRIMARY KEY ((channel_id, bucket), message_id)\n) WITH CLUSTERING ORDER BY (message_id DESC);',
    notes: ['The part in double brackets decides which nodes hold the row. All messages of one channel and time bucket stay together.', 'The bucket stops an old, busy channel from growing into one enormous group.', 'message_id is a Snowflake: the time is built into it, so sorting by ID is sorting by time.'], src: ['billions', 'trillions'],
  },
  failures: {
    title: 'When a small change travels far', lead: 'The 2026 outage is an excellent study in how one failure becomes another.',
    items: [
      { when: '25 March 2026', title: 'Voice goes quiet for three hours', level: 'documented', src: ['voice'], chain: ['A routine change reduced the number of session servers.', 'They stopped before handing over their work, and 17% of all sessions vanished.', 'Users reconnected at once and gateways in one zone ran out of memory.', 'Voice services tried to contact thousands of media servers at the same time.', 'One internal process handled every new connection, and its inbox grew faster than it could read.', 'Restarting only brought the flood back, until rate limits and twice the servers helped.'], lesson: 'You can add supply or reduce demand. In a recovery you often need both.' },
      { when: 'Around 2017', title: 'The channel with one message', level: 'documented', src: ['billions'], chain: ['Someone deleted millions of messages and left just one.', 'Cassandra keeps a marker for every deleted row.', 'Opening the channel meant reading millions of markers.', 'The database froze, again and again.', 'Keeping markers for two days instead of ten, and skipping empty buckets, fixed it.'], lesson: 'In some databases, deleted data still costs you when you read.' },
      { when: 'Before 2022', title: 'The hot partition', level: 'documented', src: ['trillions'], chain: ['A big server gets an announcement.', 'Thousands open the same channel.', 'The three nodes holding it slow down.', 'Every other query on those nodes slows down too.'], lesson: 'One popular item can hurt people who have nothing to do with it.' },
    ],
  },
  estimate: {
    lead: 'See why large communities are a different problem and not just a bigger one.',
    inputs: [
      { key: 'n', label: 'People online in one server', min: 100, max: 1e6, step: 100, start: 1e5, show: fmt }, { key: 'm', label: 'Messages per person per hour', min: 0.1, max: 20, step: 0.1, start: 1, show: (x) => x.toFixed(1) },
      { key: 'a', label: 'Actually looking at the server', min: 1, max: 100, step: 1, start: 10, show: (x) => `${x}%` }, { key: 'r', label: 'Sessions one relay can serve', min: 1000, max: 30000, step: 1000, start: 15000, show: fmt },
    ],
    rows: (v) => {
      const sent = (v.n * v.m) / 3600;
      return [
        { label: 'Messages sent', how: 'people × messages ÷ 3,600', value: `${fmt(sent)}/s` }, { label: 'Deliveries, if everyone gets everything', how: 'messages × people', value: `${fmt(sent * v.n)}/s` },
        { label: 'Deliveries to people who are looking', how: '× share looking', value: `${fmt((sent * v.n * v.a) / 100)}/s` }, { label: 'Relays needed', how: 'live sessions ÷ relay size', value: fmt(Math.ceil((v.n * v.a) / 100 / v.r)) },
      ];
    },
    takeaway: 'Double the people and deliveries grow four times, because there are twice as many messages and twice as many readers.',
  },
  traces: [
    { label: '💬 Send a message', steps: [
      { title: 'Press Enter', node: 'users', level: 'general', text: 'Your app sends the message to Discord’s servers.' }, { title: 'Save it', node: 'db', level: 'documented', text: 'It is stored under its channel and time bucket on three nodes, and counts as saved when most of them confirm.' }, { title: 'Tell the owner', node: 'guild', level: 'documented', text: 'The guild process works out which sessions should hear about it.' },
      { title: 'Spread the work', node: 'relays', level: 'documented', text: 'In a big server, relays check permissions and send it on, each for up to 15,000 sessions.' }, { title: 'Down the open connection', node: 'gateway', level: 'documented', text: 'Each session pushes the message through its gateway to the device.' },
    ] },
    { label: '📣 After an @everyone', steps: [
      { title: 'Everyone opens the channel', node: 'users', level: 'documented', text: 'Thousands of phones ask for the same recent messages in the same second.' }, { title: 'Same channel, same instance', node: 'data', level: 'documented', text: 'Requests are routed by channel ID, so they all meet in one data service.' },
      { title: 'One question', node: 'db', level: 'documented', text: 'The first request starts a query. The others subscribe to its result, so the database is asked once.' }, { title: 'Many answers', node: 'gateway', level: 'documented', text: 'The same result goes back to everyone who was waiting.' },
    ] },
  ],
  glossary: [
    ['📡', 'Fan-out', 'Copying one event to many receivers.'], ['🔥', 'Hot partition', 'A slice of data so popular that the few nodes holding it are overloaded.'], ['🤝', 'Request coalescing', 'Several identical requests share one piece of work and one answer.'],
    ['❄️', 'Snowflake ID', 'A unique number with the creation time inside, so newer things have larger IDs.'], ['🪦', 'Tombstone', 'A marker that says “this was deleted”, kept so that every copy learns about it.'], ['🐘', 'Thundering herd', 'Many clients waking up and asking at the same time, often after an outage.'],
  ],
  quiz: [
    { q: 'A server grows from 10,000 to 100,000 people online. If everyone chats as before and sees everything, deliveries grow about:', options: ['10 times', '20 times', '100 times', '1,000 times'], answer: 2, why: 'Ten times more messages, each going to ten times more people.' },
    { q: 'One channel is overloading three database nodes out of 70. What helps?', options: ['Add 30 nodes', 'Merge identical reads before the database', 'A longer timeout', 'More gateways'], answer: 1, why: 'The channel lives on three nodes however many you own. Reduce the number of queries.' },
    { q: 'Why does the key include a time bucket?', options: ['To sort messages', 'To stop one busy channel from growing into one huge group', 'To encrypt messages', 'To make IDs unique'], answer: 1, why: 'Without it, a channel’s whole history would be a single partition that keeps growing.' },
    { q: 'After an outage, all users reconnect at once and knock the service over again. What do you do first?', options: ['Restart everything again', 'Limit how fast users are let back in', 'Delete old messages', 'Turn off monitoring'], answer: 1, why: 'Discord’s full restarts in 2026 failed until lower rate limits and extra servers reduced the flood on each machine.' },
  ],
  notPublic: ['Total number of servers and what Discord spends on them.', 'How many people are online at the peak today.', 'How message search and abuse detection work inside.'],
  assumptions: ['All capacities and prices per server, except the 15,000 sessions per relay.', 'Each person opens a channel every 50 seconds. After a ping, 20% of members open the channel each second.', 'Merging reads saves 40% on normal traffic.'],
};
