import { fmt, lat, ms, pct, tier, tone } from '../../casekit/sim.js';

const src = {
  icc: { label: 'ICC: 65.2 million peak, India v England semi-final (2026)', url: 'https://www.icc-cricket.com/media-releases/icc-men-s-t20-world-cup-2026-sets-new-global-streaming-record-on-jiohotstar-during-india-england-semi-final' },
  final: { label: 'Outlook India: ICC confirms 72.5 million for the final (2026)', url: 'https://www.outlookindia.com/sports/cricket/t20-world-cup-2026-shatters-digital-viewership-records-icc-ceo-sanjog-gupta-comments' },
  tc: { label: 'TechCrunch: 59 million concurrent, World Cup final (2023)', url: 'https://techcrunch.com/2023/11/19/india-and-australia-world-cup-final-shatters-streaming-records-on-hotstar' },
  bbg: { label: 'ByteByteGo: how Hotstar scaled for 60 million, drawn from Hotstar’s engineering posts (2025)', url: 'https://blog.bytebytego.com/p/how-disney-hotstar-now-jiohotstar' },
  reinvent: { label: 'Classmethod: notes from Hotstar’s re:Invent talk CMY302 (2019)', url: 'https://dev.classmethod.jp/articles/reinvent-2019-cmy302/' },
  ipl: { label: 'AWS Media blog: 18.6 million at the IPL final (2019)', url: 'https://aws.amazon.com/blogs/media/in-the-news-hotstar-sets-new-global-record-for-live-viewership' },
};

const parts = {
  users: {
    icon: '🏏', title: 'Cricket fans', real: 'phones first, then TVs and browsers', level: 'reported', src: ['reinvent'],
    what: 'Tens of millions of people watching the same ball at the same second. They pull a video stream and also ask small questions all the time: the score, the commentary, “am I still allowed to watch?”.',
    why: 'Live sport is the hardest load there is. On Netflix, viewers are spread over thousands of titles and all day. Here everybody wants the same thing at once, and they arrive and leave together.',
    scale: 'You cannot slow fans down, but you can decide how often their app asks questions.',
    tradeoff: 'Every feature on the match screen is multiplied by the size of the crowd.',
  },
  gateway: {
    icon: '🛂', title: 'Edge API gateway', real: 'CDN nodes that also check tokens and apply rate limits', level: 'reported', src: ['bbg'],
    what: 'The first computer an API request meets. It checks the security token, applies rate limits and either answers from its own cache or passes the request on.',
    why: 'Stopping bad or repeated requests at the edge is far cheaper than letting them travel to the data centre.',
    scale: 'Add edge capacity, or give each request less work to do. Hotstar moved cacheable calls to their own domain with lighter rules.',
    tradeoff: 'Every extra security or routing rule costs processing time on every single request.',
  },
  services: {
    icon: '🧩', title: 'Backend services', real: '800+ microservices on Kubernetes', level: 'reported', src: ['bbg'],
    what: 'The programs behind playback, scorecards, chat, profiles, payments and recommendations.',
    why: 'Separate services let the team switch one feature off without touching the video.',
    scale: 'More nodes, but added in steps. Past about 400 nodes the Kubernetes control plane started to throttle, so they grew by 100 to 300 nodes at a time.',
    tradeoff: 'Hundreds of services need shared rules for routing, limits and failover, or every team solves them differently.',
  },
  cache: {
    icon: '⚡', title: 'In-memory cache', real: 'standard practice; the exact product is not covered in these sources', level: 'general', src: [],
    what: 'Keeps recent answers in memory so services do not ask the database the same thing again.',
    why: 'In a live match nearly everyone asks for the same few items, so a cache is unusually effective.',
    scale: 'Add nodes. Copy the hottest keys to several nodes so that one machine does not get the whole crowd.',
    tradeoff: 'A few seconds of staleness. That is fine for “watch next”, but not for whether a payment went through.',
  },
  db: {
    icon: '🗄️', title: 'Databases', real: 'a mix of managed and self-hosted systems', level: 'reported', src: ['bbg'],
    what: 'The permanent record of accounts, subscriptions and watch history.',
    why: 'Someone who paid five minutes before the toss must be let in, even if a cache was lost.',
    scale: 'Shield it with the cache first, then split the data across nodes.',
    tradeoff: 'It is the slowest layer to grow, so it must never see the full crowd.',
  },
  cdn: {
    icon: '🌍', title: 'Video CDN', real: 'content delivery networks near viewers', level: 'reported', src: ['bbg', 'reinvent'],
    what: 'Servers around the country that hand out the video, a few seconds at a time.',
    why: 'One stream copied to millions of screens is the perfect job for a cache close to the viewer.',
    scale: 'Add capacity, or send fewer bits. At this size the limit can be the country’s networks, not your servers.',
    tradeoff: 'Lowering the picture quality for everyone protects the stream, but people with big TVs notice.',
  },
  origin: {
    icon: '🎥', title: 'Live encoder and origin', real: 'the match feed cut into short segments at several qualities', level: 'general', src: [],
    what: 'Takes the broadcast signal, encodes it at several bitrates and publishes a new segment every few seconds.',
    why: 'Phones on weak mobile data need a different version from TVs on fibre.',
    scale: 'It does not grow with viewers, because the CDN fetches each segment only a few times. It does need a live spare.',
    tradeoff: 'Shorter segments mean less delay behind the stadium, but more requests and a smaller safety buffer.',
  },
};

const BIT = 2.5e-6; // Tbps per viewer
const sim = {
  title: 'Keep the match live', lead: 'Grow the crowd, then let a wicket fall.', first: 'gateway', latencyLimit: 450, baseCost: 60, statusSub: 'What a fan sees right now',
  status: { smooth: ['Live and smooth', '▶'], degraded: ['Stuttering', '⏳'], down: ['Fans locked out', '⚠'] },
  load: { icon: '👥', label: 'Fans watching now', min: 1e6, max: 1e8, start: 5e6, chips: [5e6, 2.5e7, 6e7, 1e8] },
  parts: {
    gateway: { icon: '🛂', label: 'Edge gateway', cap: 200e3, unit: 'req/s', cost: 8, min: 1, max: 160, start: 5, levers: ['split', 'slow'], hot: 'The edge gateway checks every request in full. Give it less to do, or add nodes.' },
    services: { icon: '🧩', label: 'Services', cap: 10e3, unit: 'req/s', cost: 3, min: 1, max: 400, start: 45, levers: ['split', 'slow', 'panic'], hot: 'Backend services are swamped. Most of these calls ask for the same scorecard, so answer them at the edge.' },
    cache: { icon: '⚡', label: 'Cache nodes', cap: 200e3, unit: 'reads/s', cost: 2, min: 1, max: 120, start: 8, levers: ['split'], hot: 'The cache is full and reads are leaking through to the database.' },
    db: { icon: '🗄️', label: 'Database', cap: 15e3, unit: 'q/s', cost: 5, min: 1, max: 80, start: 10, levers: ['split'], hot: 'The database is seeing too much of the crowd.' },
    cdn: { icon: '🌍', label: 'Video CDN', cap: 1, unit: 'Tbps', cost: 12, min: 1, max: 400, start: 22, levers: ['saver'], hot: 'There is more video than the network can carry. Add capacity, or trim the top bitrate.' },
  },
  nodes: {
    users: { x: 82, y: 250, w: 136, h: 84, icon: '🏏', label: 'Fans' }, gateway: { x: 310, y: 340, w: 188, h: 104 }, services: { x: 555, y: 340, w: 180, h: 104 },
    cache: { x: 850, y: 268, w: 186, h: 104 }, db: { x: 850, y: 412, w: 186, h: 104 }, cdn: { x: 430, y: 95, w: 200, h: 104 }, origin: { x: 850, y: 95, w: 186, h: 80, icon: '🎥', label: 'Live origin' },
  },
  edges: [
    { from: 'users', to: 'gateway', color: '#4cc9f0', label: 'scores, tokens', dx: -34, dy: 34 }, { from: 'gateway', to: 'services', color: '#4cc9f0' }, { from: 'services', to: 'cache', color: '#b57bff' },
    { from: 'services', to: 'db', color: '#ff9e3d', label: 'misses', dy: 20 }, { from: 'users', to: 'cdn', color: '#ff5fa2', label: 'live video', dy: -20 }, { from: 'cdn', to: 'origin', color: '#f5c542', label: 'new segments' },
  ],
  toggles: [
    { key: 'split', label: 'Serve cacheable calls separately', hint: 'Scorecards get a light, cached path at the edge' },
    { key: 'slow', label: 'Refresh less often', hint: 'Apps ask half as often' },
    { key: 'saver', label: 'Trim the top bitrate', hint: '2.5 → 1.6 Mbps on average' },
    { key: 'panic', label: 'Core features only', hint: 'Recommendations and personalisation off' },
  ],
  events: [
    { key: 'wicket', icon: '🏏', label: 'The star batter is out', text: 'Millions press Back at once. The home page takes three times the normal requests.' },
    { key: 'zone', icon: '🔌', label: 'Lose a third of servers', text: 'One of three data-centre zones goes dark. The rest must carry its load.' },
  ],
  missions: [
    { id: 'h1', title: 'League night', load: 2.5e7, text: '25M fans, smooth.', win: 'That is the size of Hotstar’s 2019 record.' },
    { id: 'h2', title: 'World Cup final', load: 6e7, budget: 3600, text: '60M fans for under $3,600/hr.', win: 'You used the design switches instead of only buying servers.' },
    { id: 'h3', title: 'The wicket', load: 7e7, event: 'wicket', text: '70M fans. Stay smooth while the wicket falls.', win: 'You had the capacity ready before the crowd moved. That is the whole trick.' },
  ],
  flow(c, ev) {
    const alive = ev === 'zone' ? 2 / 3 : 1;
    const rps = c.load * (c.slow ? 0.05 : 0.1) * (ev === 'wicket' ? 3 : 1);
    const gateway = tier(rps * (c.split ? 0.4 : 1), c.gateway * alive, 200e3);
    const passed = rps * gateway.pass;
    const inward = passed * (c.split ? 0.22 : 0.6) * (c.panic ? 0.5 : 1);
    const services = tier(inward, c.services * alive, 10e3);
    const reads = services.served * 3;
    const cache = tier(reads, c.cache * alive, 200e3);
    const db = tier(cache.served * 0.04 + (reads - cache.served), c.db * alive, 15e3);
    const tbps = c.load * (c.saver ? BIT * 0.64 : BIT);
    const cdn = tier(tbps, c.cdn * alive, 1);
    const apiOk = gateway.pass * services.pass * (1 - (1 - db.pass) * 0.3);
    const latency = lat(12, gateway.u) + lat(35, services.u) + lat(3, cache.u) + lat(10, db.u);
    const ok = Math.min(apiOk, cdn.pass);
    return {
      tiers: { gateway, services, cache, db, cdn }, ok, latency,
      edges: { 'users-gateway': [rps, 1 - gateway.pass], 'gateway-services': [inward, 1 - services.pass], 'services-cache': [reads, 1 - cache.pass], 'services-db': [db.load, 1 - db.pass], 'users-cdn': [tbps * 1000, 1 - cdn.pass], 'cdn-origin': [40] },
      detail: { users: `${fmt(c.load)} watching`, origin: '1 feed, 6 qualities' },
      stats: [
        { label: 'Video delivered', value: pct(cdn.pass), color: tone(1 - cdn.pass, 0.01, 0.1) }, { label: 'App requests OK', value: pct(apiOk), color: tone(1 - apiOk, 0.01, 0.1) },
        { label: 'Response', value: ms(latency), color: tone(latency, 200, 450) }, { label: 'App requests', value: `${fmt(rps)}/s` }, { label: 'Video traffic', value: `${fmt(tbps)} Tbps`, sub: c.panic ? 'core features only' : 'all features on' },
      ],
    };
  },
};

export default {
  id: 'hotstar', name: 'JioHotstar', accent: '#3d7bff', lab: '⏱️ Spike lab', src, parts, sim,
  problem: {
    eyebrow: '📺 Live cricket at national scale', title: 'Sixty million people, one ball',
    lead: 'Netflix can place tonight’s film near you while you sleep. A live match does not exist yet, so nothing can be prepared in advance except the machines.',
    needs: ['Show the same live picture to tens of millions of people within seconds of the stadium.', 'Let a crowd in just before the toss: sign-in, payment and entitlement checks all peak together.', 'Survive sudden swings when a wicket falls, rain stops play or a favourite walks in.', 'Work on cheap phones and patchy mobile data.'],
    hard: ['Traffic can grow faster than new servers can start.', 'When fans leave the video they land on the home page, which costs far more server work than watching does.', 'At this size you compete with yourself: for the CDN’s capacity, the cloud’s spare machines and the country’s bandwidth.', 'There is no second chance. Fifteen minutes to fix a problem is fifteen minutes of cricket lost.'],
  },
  numbers: [
    { value: '72.5M', label: 'peak concurrent viewers, T20 World Cup final, March 2026. Some Indian press reported about ten times more; the ICC’s figure is used here.', level: 'reported', src: ['final'] },
    { value: '65.2M', label: 'peak three days earlier in the India v England semi-final', level: 'documented', src: ['icc'] },
    { value: '59M', label: 'peak for the 2023 World Cup final', level: 'reported', src: ['tc'] },
    { value: '25.3M', label: 'peak on 10 July 2019, a world record at the time', level: 'reported', src: ['reinvent'] },
    { value: '800+', label: 'microservices behind the app', level: 'reported', src: ['bbg'] },
    { value: '100–300', label: 'servers added per step, so that the cluster manager can keep up', level: 'reported', src: ['bbg'] },
    { value: '200+ → 1', label: 'separate load balancers replaced by one shared proxy layer', level: 'reported', src: ['bbg'] },
    { value: '50%', label: 'of one network gateway’s bandwidth already used at a tenth of match load, found in testing', level: 'reported', src: ['bbg'] },
  ],
  evolution: {
    title: 'From 10 million to 70 million', lead: 'Each record broke a different assumption.',
    steps: [
      { when: 'May 2019', title: '18.6 million: scale before the match, not during it', text: 'Hotstar set a streaming record at the IPL final. Its engineers argued that ordinary autoscaling is wrong for this load: by the time a server is ready, the wave has already hit.', lesson: 'Reactive scaling only works when demand grows more slowly than servers start.', level: 'documented', src: ['ipl'] },
      { when: 'July 2019', title: '25.3 million, with game days', text: 'The team rehearsed with a load-testing system called Hulk and with chaos experiments. They scaled on request count and concurrent viewers instead of CPU, and had switches ready to turn off recommendations and personalisation.', lesson: 'Decide which features to drop while you are calm, and give each one a switch.', level: 'reported', src: ['reinvent'] },
      { when: 'Early 2023', title: 'Not all requests are equal', text: 'Before a free-on-mobile World Cup, engineers studied the ten busiest APIs. They split cacheable calls (scores, highlights) from personal ones, gave the cacheable ones a lighter path, and slowed down how often some features refresh.', lesson: 'Removing work beats adding servers.', level: 'reported', src: ['bbg'] },
      { when: '2023', title: 'New foundations for 50 million and more', text: 'Two self-managed Kubernetes clusters topped out near 25 million viewers. Hotstar moved to managed clusters grouped into logical “data centres”, with one shared Envoy proxy layer in front.', lesson: 'Limits hide in the plumbing: ports, IP addresses and load balancers run out too.', level: 'reported', src: ['bbg'] },
      { when: 'March 2026', title: '72.5 million', text: 'The T20 World Cup semi-final peaked at 65.2 million and the final at 72.5 million, according to the ICC.', lesson: 'The peak keeps moving, so plan for the next one and not the last one.', level: 'reported', src: ['icc', 'final'] },
    ],
  },
  choices: [
    { q: 'How do you add servers for a match?', picked: 'Provision ahead of the crowd, in steps, from forecasts and concurrent viewers.', instead: 'Waiting for CPU to climb and then autoscaling.', why: 'Machines take minutes to become useful. A toss or a wicket takes seconds.', cost: 'You pay for idle servers before every match, and need good forecasts.', level: 'reported', src: ['reinvent'] },
    { q: 'What happens when it is still too much?', picked: 'Turn off recommendations and personalisation, keep video and payments.', instead: 'Treating every feature as equally important.', why: 'Nobody complains about missing suggestions during a super over.', cost: 'Every feature needs an off switch and a sensible fallback, tested regularly.', level: 'reported', src: ['reinvent'] },
    { q: 'How do you protect the edge?', picked: 'A separate domain for cacheable calls, with lighter security rules.', instead: 'One set of rules for everything.', why: 'The scorecard is the same for everyone and holds no secrets.', cost: 'Someone must classify each API correctly. Caching a personal response by mistake would leak data.', level: 'reported', src: ['bbg'] },
    { q: 'Who runs the Kubernetes control plane?', picked: 'A managed service (Amazon EKS).', instead: 'Self-managed clusters.', why: 'The control plane was the fragile part at high load, and it is not what makes Hotstar special.', cost: 'Less control, and you live within the provider’s limits.', level: 'reported', src: ['bbg'] },
  ],
  data: {
    title: 'Two kinds of question', lead: 'The most useful split in this system is not between tables. It is between answers everyone shares and answers only you should see.',
    rows: [
      { what: 'Live score, match summary', store: 'Edge cache', key: 'match_id', stale: 'Fine for a few seconds', level: 'reported' },
      { what: 'Video segments', store: 'CDN', key: 'match_id / quality / segment', stale: 'Impossible: each segment never changes', level: 'general' },
      { what: 'Session and entitlement', store: 'Cache backed by a database', key: 'user_id', stale: 'A new payment must show quickly', level: 'general' },
      { what: 'Watch history', store: 'Database, written later', key: 'user_id, time', stale: 'Nobody notices', level: 'general' },
    ],
    codeTitle: 'Two paths for two kinds of request', codeLevel: 'model', code: 'GET cache.example.com/match/42/score\n  Cache-Control: public, max-age=5\n  -> one answer shared by everybody\n\nGET api.example.com/me/entitlement?match=42\n  Authorization: Bearer <token>\n  Cache-Control: private, no-store\n  -> checked for this user, every time',
    notes: ['With a five-second lifetime, one edge server asks the backend for the score at most once every five seconds, however many fans it serves.', '“public” and “private” are the important words. A shared cache must never store the second response.', 'The addresses here are made up for the example.'], src: ['bbg'],
  },
  failures: {
    title: 'Near misses found before match day', lead: 'Hotstar has not published a full post-mortem in the sources used here. These problems were found by testing and measuring, which is the cheaper way to learn.',
    items: [
      { when: 'Before 2023', title: 'One gateway doing half the work', level: 'reported', src: ['bbg'], chain: ['Traffic logs showed one cluster using half of its network gateway’s bandwidth.', 'The platform was only at about 10% of the expected match load.', 'All outbound traffic from a zone passed through a single gateway.', 'The fix was one gateway per subnet instead of one per zone.'], lesson: 'Test at a fraction of the load, multiply, and see what passes 100% first.' },
      { when: 'Before 2023', title: 'The cluster manager gets tired', level: 'reported', src: ['bbg'], chain: ['Clusters behaved well up to about 400 nodes.', 'Beyond that, the Kubernetes API server began to throttle.', 'New capacity arrived late, though nothing crashed.', 'Scaling in steps of 100 to 300 nodes removed the problem.'], lesson: 'The system that adds servers has a capacity limit of its own.' },
      { when: 'Every match', title: 'The home page wave', level: 'general', src: [], chain: ['The favourite batter is out.', 'Millions stop watching and press Back within seconds.', 'Video traffic drops, but home page requests jump.', 'The home page is personal, so it is hard to cache.'], lesson: 'Fewer viewers can mean more server load. Watch requests, not only viewers.' },
    ],
  },
  estimate: {
    lead: 'Change the assumptions and see which number becomes frightening first.',
    inputs: [
      { key: 'v', label: 'Fans at the peak', min: 1e6, max: 1e8, step: 1e6, start: 6e7, show: fmt }, { key: 'b', label: 'Average video quality', min: 0.5, max: 8, step: 0.1, start: 2.5, show: (x) => `${x} Mbps` },
      { key: 'p', label: 'Each app asks a question every', min: 2, max: 60, step: 1, start: 10, show: (x) => `${x} s` }, { key: 'h', label: 'Answered at the edge', min: 0, max: 99, step: 1, start: 80, show: (x) => `${x}%` },
    ],
    rows: (v) => [
      { label: 'Video traffic', how: 'fans × quality', value: `${fmt((v.v * v.b) / 1e6)} Tbps` }, { label: 'Data sent in one hour', how: 'traffic × 3,600 ÷ 8', value: `${fmt((v.v * v.b * 450) / 1e9)} PB` },
      { label: 'App requests', how: 'fans ÷ interval', value: `${fmt(v.v / v.p)}/s` }, { label: 'Reaching your servers', how: 'requests × (1 − edge share)', value: `${fmt((v.v / v.p) * (1 - v.h / 100))}/s` },
    ],
    takeaway: 'Halving how often the app asks removes as much load as doubling your fleet, and it costs nothing.',
  },
  traces: [
    { label: '▶ Join the match', steps: [
      { title: 'Tap the match', node: 'users', level: 'general', text: 'The app needs two things: permission to watch, and the address of the video.' },
      { title: 'Edge check', node: 'gateway', level: 'reported', text: 'The nearest CDN node verifies the token and applies rate limits before anything reaches the data centre.' },
      { title: 'Are you allowed in?', node: 'services', level: 'general', text: 'A service checks the subscription and returns a playlist address.' },
      { title: 'Video from nearby', node: 'cdn', level: 'general', text: 'The player asks the CDN for a new segment every few seconds, choosing a quality that suits the connection.' },
      { title: 'One fetch for many', node: 'origin', level: 'general', text: 'The CDN fetches each new segment once per location, then copies it to everyone there.' },
    ] },
    { label: '🏏 A wicket falls', steps: [
      { title: 'Everyone moves', node: 'users', level: 'general', text: 'Millions leave the video in the same few seconds and land on the home page.' },
      { title: 'Shared answers stop here', node: 'gateway', level: 'reported', text: 'Scores and highlights come from the cacheable path and never travel further.' },
      { title: 'Personal rows are dropped', node: 'services', level: 'reported', text: 'If services are too busy, personalisation is switched off and everyone gets the same page, which can be cached.' },
      { title: 'The database stays calm', node: 'db', level: 'general', text: 'Because of the layers in front, it sees a small part of the wave.' },
    ] },
  ],
  glossary: [
    ['🌊', 'Thundering herd', 'A huge number of clients doing the same thing in the same moment.'], ['📈', 'Concurrency', 'People watching at the same instant. It sizes the system; total viewers do not.'], ['🧯', 'Graceful degradation', 'Switching off the nice extras so the essential part keeps working.'],
    ['🪜', 'Pre-scaling', 'Adding servers before the load arrives, using a forecast.'], ['🎞️', 'Segment', 'A few seconds of video in one file. Live video is a stream of them.'], ['🎚️', 'Adaptive bitrate', 'The player switches quality as the connection changes.'],
  ],
  quiz: [
    { q: 'Video traffic falls by a third just after a wicket. Why might the backend still fall over?', options: ['The CDN stops caching', 'Fans land on the home page, which needs more server work', 'Video segments get longer', 'The encoder has to restart'], answer: 1, why: 'Watching is mostly CDN traffic. The home page is personal, so it reaches your servers.' },
    { q: 'New servers need 4 minutes. The crowd doubles in 2. What helps most?', options: ['A lower CPU threshold for autoscaling', 'Capacity in place before the match', 'A bigger database', 'Shorter segments'], answer: 1, why: 'No threshold can make a 4-minute start fit into 2 minutes. The capacity must already be there.' },
    { q: 'Which response is safe to keep in a shared edge cache?', options: ['Is this user subscribed?', 'The user’s profile', 'The current score', 'The user’s payment status'], answer: 2, why: 'The score is the same for everyone. The others belong to one person.' },
    { q: 'You must drop one feature during the final over. Which one?', options: ['Entitlement checks', 'Video playback', 'Payments', 'Recommendations'], answer: 3, why: 'Hotstar’s 2019 talk describes this order: keep video and payments, drop recommendations and personalisation.' },
  ],
  notPublic: ['Server counts, CDN contracts and what a match costs to stream.', 'Exact peak request rates for the 2026 tournament.', 'Which databases and caches sit behind each service today.'],
  assumptions: ['All capacities and prices per server.', '2.5 Mbps per viewer, one app request every 10 seconds, 80% of requests cacheable.', 'A wicket triples app requests. The effect is real; the size is a guess.'],
};
