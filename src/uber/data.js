// Evidence levels used across the Uber episode.
//  documented — published by Uber (engineering blog, paper, filing or product page)
//  reported   — someone else's write-up of an Uber talk, or a page seen only as a search excerpt
//  general    — textbook design, as taught in system-design walkthroughs; not a claim about Uber
//  model      — a simplification made for this teaching simulator
export const EVIDENCE = {
  documented: { label: 'Uber published', icon: '✅', hint: 'From Uber’s own engineering blog, papers, filings or product pages. Check the year: designs change' },
  reported: { label: 'Reported', icon: '📰', hint: 'A third party’s notes on an Uber talk, or a page seen only as a search excerpt' },
  general: { label: 'Textbook design', icon: '📘', hint: 'Standard system-design practice. Not a claim about what Uber runs' },
  model: { label: 'Teaching model', icon: '🧪', hint: 'Simplified for this simulator' },
};

export const SRC = {
  soa: { label: 'Uber blog (2015): Service-Oriented Architecture, scaling the codebase', url: 'https://www.uber.com/blog/service-oriented-architecture/' },
  pg: { label: 'Uber blog (2016): Why we switched from Postgres to MySQL', url: 'https://www.uber.com/blog/postgres-to-mysql-migration/' },
  schemaless: { label: 'Uber blog (2016): Designing Schemaless', url: 'https://www.uber.com/blog/schemaless-part-one-mysql-datastore/' },
  talk: { label: 'High Scalability (2015): notes on Matt Ranney’s talk about Uber’s real-time platform', url: 'https://highscalability.com/how-uber-scales-their-real-time-market-platform/' },
  h3: { label: 'Uber blog (2018): H3, the hexagonal spatial index', url: 'https://www.uber.com/blog/h3/' },
  matching: { label: 'Uber: how matching works', url: 'https://www.uber.com/us/en/marketplace/matching/' },
  push: { label: 'Uber blog (2020): the real-time push platform', url: 'https://www.uber.com/blog/real-time-push-platform/' },
  grpc: { label: 'Uber blog (2022): next-gen push platform on gRPC (seen as search excerpts)', url: 'https://www.uber.com/blog/ubers-next-gen-push-platform-on-grpc/' },
  doma: { label: 'Uber blog (2020): Domain-Oriented Microservice Architecture', url: 'https://www.uber.com/blog/microservice-architecture/' },
  rearch: { label: 'Uber blog (2021): re-architecting the Fulfillment Platform', url: 'https://www.uber.com/blog/fulfillment-platform-rearchitecture/' },
  spanner: { label: 'Uber blog (2021): building the Fulfillment Platform on Spanner', url: 'https://www.uber.com/blog/building-ubers-fulfillment-platform/' },
  eta: { label: 'Uber blog (2022): DeepETA, how Uber predicts arrival times', url: 'https://www.uber.com/blog/deepeta-how-uber-predicts-arrival-times/' },
  cache: { label: 'Uber blog (2024): 40M+ reads per second with an integrated cache', url: 'https://www.uber.com/blog/how-uber-serves-over-40-million-reads-per-second-using-an-integrated-cache/' },
  kafka: { label: 'Paper (SIGMOD 2021): Real-time Data Infrastructure at Uber', url: 'https://arxiv.org/abs/2104.00087' },
  ufa: { label: 'Paper (2026): Uber’s Failover Architecture', url: 'https://arxiv.org/abs/2603.07345' },
  arm: { label: 'Uber blog (2025): adopting Arm at scale', url: 'https://www.uber.com/blog/adopting-arm-at-scale-bootstrapping-infrastructure/' },
  mobile: { label: 'Uber blog: failover handling in the mobile networking stack, 2020 (seen as a search excerpt)', url: 'https://www.uber.com/blog/eng-failover-handling/' },
  q4: { label: 'Uber results for Q4 2025, SEC filing (seen as a search excerpt)', url: 'https://www.sec.gov/Archives/edgar/data/1543151/000154315126000011/uberq425earningspressrelea.htm' },
  q3: { label: 'Uber results for Q3 2026 (press release)', url: 'https://www.nasdaq.com/press-release/uber-announces-results-third-quarter-2026-2026-11-04' },
};

export const ORDER = ['apps', 'gateway', 'push', 'location', 'match', 'eta', 'trip', 'db', 'kafka', 'pricing', 'pay'];

export const COMPONENTS = {
  apps: {
    icon: '📱', title: 'Rider & driver apps', diagramIds: ['users'], real: 'The two sides of the marketplace',
    what: 'The rider asks for a trip and watches the car approach. The driver app streams its position, receives offers and reports each step of the trip.',
    how: { level: 'reported', text: 'In a 2015 talk, driver apps sent a location update every 4 seconds. The same talk described the dispatch system sending an encrypted “state digest” down to driver phones, so a new data centre could ask the phones what trips were in progress.' },
    why: 'The phone is the sensor of the whole system. Where drivers are exists first on their phones.',
    scale: 'Send smaller and rarer updates when little is changing, and back off with jitter when reconnecting so a million phones do not return in the same second.',
    tradeoff: 'Frequent updates give a fresh map but cost battery, mobile data and server capacity.',
    notPublic: ['The current update interval and how it adapts.'], sources: ['talk'],
  },
  gateway: {
    icon: '🚪', title: 'API gateway', diagramIds: ['gateway'], real: 'Stateless front door',
    what: 'Authenticates each call, applies rate limits and routes it to the right service.',
    how: { level: 'general', text: 'Servers keep no session state, so a load balancer can send any request to any of them and simply stop using one that fails its health check.' },
    why: 'One place to protect everything behind it.',
    scale: 'Add servers behind the load balancer.',
    tradeoff: 'An extra hop on every call, and a bad rule here breaks everything at once.',
    notPublic: [], sources: [],
  },
  push: {
    icon: '📡', title: 'Push platform', diagramIds: ['push'], real: 'RAMEN: a long-lived connection to every app',
    what: 'Sends ride offers, driver positions and trip changes to phones the moment they happen.',
    how: { level: 'documented', text: 'Uber wrote that at one point 80% of requests to its API gateway were apps polling. It built RAMEN, first on Server-Sent Events, with priorities, expiry times and de-duplication. The 2020 post reports more than 1.5M concurrent connections and over 250,000 messages per second; later work moved to gRPC streaming.' },
    why: 'Polling wastes battery and capacity, and an offer that waits for the next poll is already late.',
    scale: 'Add connection servers. They are not stateless: a failed server drops its connections and those phones must reconnect somewhere else.',
    tradeoff: 'Millions of open connections to manage, plus acknowledgements and retries for lossy mobile networks.',
    notPublic: ['Current connection counts and server sizes.'], sources: ['push', 'grpc'],
  },
  location: {
    icon: '📍', title: 'Location & geospatial index', diagramIds: ['location'], real: 'Where every available driver is right now',
    what: 'Takes the stream of driver positions and answers one question fast: who is near this point?',
    how: { level: 'documented', text: 'Uber open-sourced H3, a grid of hexagons with 16 resolutions, and describes using it to optimise pricing and dispatch. The 2015 talk described an earlier design using Google’s S2 cells, with a goal of a million location writes per second. Textbook answers usually say geohash or a quadtree.' },
    why: 'Comparing a rider with every driver on Earth is impossible. A grid turns “who is near?” into looking up a few cells.',
    scale: 'Split by cell, so each server owns part of the map. A very busy cell needs smaller cells, not more servers.',
    tradeoff: 'Positions are kept in memory and are a few seconds old. Losing them is acceptable because the next update replaces them.',
    notPublic: ['How the live index is stored, replicated and sharded today.'], sources: ['h3', 'talk'],
  },
  match: {
    icon: '🤝', title: 'Matching (dispatch)', diagramIds: ['match'], real: 'Called DISCO in the 2015 talk',
    what: 'Picks which driver gets which request, sends the offer and tries again if it is declined or times out.',
    how: { level: 'documented', text: 'Uber says it does not simply give each rider the closest driver: it waits a few seconds, evaluates nearby riders and drivers together as a batch, and pairs them to reduce average waiting. The 2015 talk described separate supply and demand services feeding a dispatcher written mostly in Node.js, using a gossip-based hash ring called Ringpop.' },
    why: 'The best choice for one rider can be a bad choice for the next one. Looking at several at once does better.',
    scale: 'Partition by area, so each server handles one part of a city.',
    tradeoff: 'Batching adds a short delay to every request in exchange for shorter pickups overall.',
    notPublic: ['The matching algorithm, its batch window and its weighting.'], sources: ['matching', 'talk'],
  },
  eta: {
    icon: '🗺️', title: 'ETA & routing', diagramIds: ['eta'], real: 'Routing engine plus a learned correction',
    what: 'Estimates how long a driver needs to reach the rider and how long the trip will take.',
    how: { level: 'documented', text: 'A routing engine computes the time along the best road path using map and traffic data. A model called DeepETA then predicts the error of that estimate. Uber says it is its highest-traffic model and must answer within a few milliseconds.' },
    why: 'The closest driver in a straight line may be across a river.',
    scale: 'Mostly CPU. Add servers, and cache common road segments.',
    tradeoff: 'If routing is unavailable, a rough straight-line estimate keeps matching alive with worse choices.',
    notPublic: ['The fallback Uber actually uses when routing fails.'], sources: ['eta'],
  },
  trip: {
    icon: '🧾', title: 'Trip / fulfillment service', diagramIds: ['trip'], real: 'The state machine of a trip',
    what: 'Owns each trip from requested to completed, and the rule that one driver is not given two trips by accident.',
    how: { level: 'documented', text: 'Uber’s 2021 posts describe the older design (stateful services using Ringpop, with Cassandra and Redis) trading consistency for availability, and the rebuild: statecharts to model entities, transactions in Google Cloud Spanner, and a saga where one transaction is not enough.' },
    why: 'A trip involves several records (rider, driver, trip, offer) that must change together.',
    scale: 'Add instances once the state lives in the database.',
    tradeoff: 'Stronger consistency costs latency and money compared with best-effort writes.',
    notPublic: ['How services are divided today.'], sources: ['rearch', 'spanner'],
  },
  db: {
    icon: '🗄️', title: 'Trip database', diagramIds: ['db'], real: 'Postgres → Schemaless on MySQL; Spanner for fulfillment',
    what: 'The durable record of trips. If anything else disagrees with it, it wins.',
    how: { level: 'documented', text: 'Early Uber used Postgres. In 2014 trip growth was filling it, and Uber built Schemaless, an append-only store on sharded MySQL, later followed by Docstore. The 2021 Fulfillment rebuild chose Google Cloud Spanner for multi-row transactions.' },
    why: 'Money, safety and legal records depend on it.',
    scale: 'Shard for writes, keep copies of each shard for failure, cache for reads.',
    tradeoff: 'Every copy and every cross-shard guarantee adds cost and latency.',
    notPublic: ['Which data lives in which store today, and shard counts.'], sources: ['pg', 'schemaless', 'cache', 'spanner'],
  },
  kafka: {
    icon: '📨', title: 'Event log & stream processing', diagramIds: ['kafka'], real: 'Kafka, with Flink and Pinot',
    what: 'A durable stream of what happened: positions, trip changes, app events. Many systems read it without slowing the ride.',
    how: { level: 'documented', text: 'A 2021 paper reports trillions of messages and petabytes of data a day through Kafka, with Flink for stream processing and Pinot for low-latency analytics. For the surge pipeline it says freshness and availability were preferred over data consistency.' },
    why: 'The ride path should not wait for analytics, fraud checks or reporting.',
    scale: 'Add brokers and partitions. Watch consumer lag.',
    tradeoff: 'Consumers are always a little behind, and may see an event twice.',
    notPublic: [], sources: ['kafka'],
  },
  pricing: {
    icon: '📈', title: 'Dynamic (surge) pricing', diagramIds: ['pricing'], real: 'Supply and demand per hexagon',
    what: 'Raises the price where demand outruns drivers, so some riders wait and more drivers come.',
    how: { level: 'documented', text: 'Uber’s H3 post says surge is calculated by measuring supply and demand in hexagons in each city.' },
    why: 'Without it, a shortage turns into endless “no cars available”.',
    scale: 'Compute from the event stream per cell, independently per region.',
    tradeoff: 'It balances the market and is unpopular with riders. Stale inputs give wrong prices.',
    notPublic: ['The pricing formula.'], sources: ['h3', 'kafka'],
  },
  pay: {
    icon: '💳', title: 'Payments', diagramIds: ['pay'], real: 'Charged after the trip',
    what: 'Charges the rider, pays the driver and handles retries and disputes.',
    how: { level: 'general', text: 'The finished trip emits a charge job with an idempotency key. Workers call the payment provider and retry safely until it succeeds, so a provider outage delays money without stopping rides.' },
    why: 'A slow card network must never keep someone standing on the pavement.',
    scale: 'Add workers and use more than one provider.',
    tradeoff: 'Collecting later means some charges will fail after the ride has been given.',
    notPublic: ['Uber’s providers, retry rules and risk checks.'], sources: [],
  },
};

// What happens when a server of each tier dies. Shown next to the server rack.
export const FAILURES = {
  gateway: { kind: 'Stateless', during: 'Requests sent to the dead server fail until health checks remove it.', after: 'The survivors split its traffic. Fine if they have headroom, an outage if they do not.' },
  push: { kind: 'Holds connections', during: 'Phones connected to it hear nothing: no offers, no moving car. They notice missed heartbeats and reconnect.', after: 'Their connections now sit on the other servers, which need room for them.' },
  location: { kind: 'In memory, split by area', during: 'Its part of the map is empty. Riders there see no cars until drivers send their next update.', after: 'The new owner refills from live updates. Nothing needs restoring from disk.' },
  match: { kind: 'Split by area', during: 'Requests in its area are lost until another server takes the area over.', after: 'Other servers own more map. A hot area still lands on one of them.' },
  eta: { kind: 'Replaceable helper', during: 'Matching switches to straight-line estimates. Rides continue, pickups get worse.', after: 'With enough survivors, good ETAs return.' },
  trip: { kind: 'Stateless', during: 'In-flight steps fail and the app retries with the same idempotency key.', after: 'Any instance can continue a trip because the state is in the database.' },
  db: { kind: 'Stateful', during: 'Writes for that shard fail until a standby is promoted.', after: 'With a standby: back to normal. Without one: those trips stay unreachable until the server returns.' },
  kafka: { kind: 'Replicated log', during: 'A new partition leader is elected. Rides are not affected.', after: 'Surviving brokers carry the load. If they cannot, analytics and surge fall behind.' },
  pay: { kind: 'Asynchronous', during: 'Nothing the rider can see. Charges wait in the queue.', after: 'If capacity is short the backlog grows, then drains when workers return.' },
};

export const TRACES = {
  location: {
    label: '📍 A driver moves',
    steps: [
      { nodes: ['users', 'gateway'], edges: ['ub-api'], level: 'reported', title: 'The phone reports its position', text: 'Every few seconds (4 s in the 2015 talk) the driver app sends latitude, longitude and status.' },
      { nodes: ['gateway', 'location'], edges: ['ub-loc'], level: 'documented', title: 'Position becomes a cell', text: 'The point is converted to a grid cell id (Uber’s public grid is H3 hexagons), and the driver is filed under that cell.' },
      { nodes: ['location', 'kafka'], edges: ['ub-lk'], level: 'general', title: 'Keep a copy of the stream', text: 'The same update is appended to the event log for pricing, ETA training and trip records. The live index only keeps the latest point.' },
    ],
  },
  request: {
    label: '🚗 Request a ride',
    steps: [
      { nodes: ['users', 'gateway', 'match'], edges: ['ub-api', 'ub-req'], level: 'general', title: '“Pick me up here”', text: 'The request is authenticated at the gateway and routed to the matching server that owns this part of the map.' },
      { nodes: ['match', 'location'], edges: ['ub-near'], level: 'general', title: 'Who is nearby?', text: 'Matching asks for drivers in the rider’s cell, then in the ring of cells around it, until it has enough candidates.' },
      { nodes: ['match', 'eta'], edges: ['ub-eta'], level: 'documented', title: 'Who gets there soonest?', text: 'Road-network ETAs, corrected by a model, rank the candidates. Straight-line distance is not enough.' },
      { nodes: ['match', 'pricing'], edges: ['ub-price'], level: 'documented', title: 'What does it cost right now?', text: 'Supply and demand in the surrounding hexagons set the surge level.' },
      { nodes: ['match', 'push', 'users'], edges: ['ub-offer', 'ub-stream'], level: 'documented', title: 'Offer pushed to the driver', text: 'The offer travels over the open push connection with a short expiry. If it is declined or expires, the next candidate gets it.' },
    ],
  },
  trip: {
    label: '🧾 Trip to payment',
    steps: [
      { nodes: ['match', 'trip', 'db'], edges: ['ub-trip', 'ub-db'], level: 'documented', title: 'Accept, atomically', text: 'Trip, driver and offer change together or not at all, so one driver cannot be on two trips.' },
      { nodes: ['trip', 'db'], edges: ['ub-db'], level: 'general', title: 'Each step is a state change', text: 'Arriving, on trip, completed. Retries are harmless because a transition that already happened is ignored.' },
      { nodes: ['trip', 'pay'], edges: ['ub-pay'], level: 'general', title: 'Charge after the ride', text: 'A charge job with an idempotency key is queued. The rider does not wait for the card network.' },
      { nodes: ['trip', 'kafka'], edges: ['ub-events'], level: 'documented', title: 'Everyone else reads the log', text: 'Analytics, pricing and fraud consume the trip events without touching the ride path.' },
    ],
  },
};

export const ASSUMPTIONS = [
  { name: 'Requests per gateway server', value: '6,000 /s', note: 'Teaching number.' },
  { name: 'Open connections per push server', value: '50,000', note: 'Teaching number.' },
  { name: 'Location updates per index server', value: '4,000 /s', note: 'Teaching number.' },
  { name: 'Ride requests per matching server', value: '15 /s', note: 'Teaching number: matching is expensive.' },
  { name: 'ETA calls per routing server', value: '800 /s', note: 'Teaching number.' },
  { name: 'State changes per trip-service instance', value: '70 /s', note: 'Teaching number.' },
  { name: 'Writes per database shard', value: '150 /s', note: 'Deliberately low so sharding matters early.' },
  { name: 'Events per log broker', value: '3,500 /s', note: 'Teaching number.' },
  { name: 'Charges per payment worker', value: '15 /s', note: 'Stands in for a provider limit.' },
  { name: 'Trip length', value: '15 min', note: 'Sets how many trips a driver can absorb.' },
  { name: 'Drivers compared per request', value: '8 batched · 5 nearest', note: 'Each one costs an ETA call.' },
  { name: 'Detection and takeover times', value: '2–8 s · region 12 s', note: 'Real times depend on timeouts and tooling.' },
  { name: 'Server price per month', value: '$200–900', note: 'Round teaching prices, not any cloud’s price list.' },
  { name: 'Surge response', value: 'fewer riders, a few more drivers', note: 'Invented curve, only to show the direction.' },
  { name: 'Latency, time to match, pickup ETA', value: 'formulae', note: 'Show direction and rough size of effects, not measurements.' },
];

export const NOT_PUBLIC = [
  'Current request rates per component, server counts and per-server capacity.',
  'The infrastructure bill, and what any single optimisation saved in money.',
  'The matching algorithm and the surge formula.',
  'How today’s live location index is stored and sharded.',
];

export const GLOSSARY = [
  { term: 'Two-sided marketplace', icon: '⚖️', text: 'A business that must serve buyers and sellers at once. Too few of either and the other leaves.' },
  { term: 'Geospatial index', icon: '🗺️', text: 'A structure that finds things near a point without checking everything.' },
  { term: 'H3 / geohash', icon: '⬡', text: 'Two ways to cut the Earth into named cells: hexagons (H3) or rectangles (geohash).' },
  { term: 'Hot spot', icon: '🔥', text: 'One cell, key or shard that receives far more traffic than its share.' },
  { term: 'Consistent hashing', icon: '💍', text: 'A way to assign keys to servers so that adding or losing one moves only a few keys.' },
  { term: 'Push vs polling', icon: '📡', text: 'The server tells the app when something changes, instead of the app asking again and again.' },
  { term: 'Stateless / stateful', icon: '🧠', text: 'Stateless servers are interchangeable. Stateful ones hold something that must be moved or copied.' },
  { term: 'Failover', icon: '🔁', text: 'Handing work to a standby when the primary dies.' },
  { term: 'Graceful degradation', icon: '🪂', text: 'Losing a feature’s quality instead of losing the product.' },
  { term: 'Saga', icon: '🧵', text: 'A long action split into steps, each with a compensating step if a later one fails.' },
  { term: 'Idempotency', icon: '♻️', text: 'Repeating a request has the same effect as sending it once.' },
  { term: 'Headroom', icon: '📏', text: 'Spare capacity left so that survivors can absorb a failure.' },
];
