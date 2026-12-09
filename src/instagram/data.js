// Evidence levels used across the Instagram episode.
//  documented — Instagram's or Meta's own slides, engineering posts or papers, opened while researching
//  reported   — press, a third-party summary, or a search excerpt of a page that could not be opened
//  general    — standard practice (the "system design video" answer); not a claim about Instagram
//  model      — a simplification made for this teaching simulator
export const EVIDENCE = {
  documented: { label: 'Instagram / Meta', icon: '✅', hint: 'From Instagram’s or Meta’s own slides, posts or papers (often years old)' },
  reported: { label: 'Reported', icon: '📰', hint: 'Press, a third-party summary, or an excerpt of a page that could not be opened' },
  general: { label: 'Reference design', icon: '📘', hint: 'Standard practice. Not a claim about what Instagram runs' },
  model: { label: 'Teaching model', icon: '🧪', hint: 'Simplified for this simulator' },
};

export const SRC = {
  qcon: { label: 'Lisa Guo (Instagram): Scaling Instagram Infrastructure, QCon SF 2016 slides', url: 'https://qconsf.com/sf2016/system/files/presentation-slides/scaling_instagram_infrastructure_-_qcon_sf_2016.pdf' },
  hs2011: { label: 'High Scalability (2011): summary of Instagram’s “What Powers Instagram” post', url: 'https://highscalability.com/instagram-architecture-14-million-users-terabytes-of-photos/' },
  ids: { label: 'Instagram Engineering: Sharding & IDs at Instagram (could not be opened; seen as excerpts)', url: 'https://instagram-engineering.com/sharding-ids-at-instagram-1cf5a71e5a5c' },
  multidc: { label: 'Instagram Engineering: Instagration Pt. 2, multiple data centres (seen as excerpts)', url: 'https://instagram-engineering.com/instagration-pt-2-scaling-our-infrastructure-to-multiple-data-centers-5745cbad7834' },
  migrate: { label: 'Data Center Knowledge: Instagram moves from AWS into Facebook data centres', url: 'https://www.datacenterknowledge.com/cloud/instagram-migrates-from-amazon-s-cloud-into-facebook-data-centers' },
  herd: { label: 'Instagram Engineering: Thundering Herds & Promises (seen as excerpts)', url: 'https://instagram-engineering.com/thundering-herds-promises-82191c8af57d' },
  rocks: { label: 'The New Stack: Instagram’s RocksDB storage engine for Cassandra', url: 'https://thenewstack.io/instagram-supercharges-cassandra-pluggable-rocksdb-storage-engine/' },
  tao: { label: 'USENIX ATC 2013: TAO, Facebook’s data store for the social graph', url: 'https://www.usenix.org/conference/atc13/technical-sessions/presentation/bronson' },
  explore: { label: 'Meta Engineering (2023): Scaling the Instagram Explore recommendations system', url: 'https://engineering.fb.com/2023/08/09/ml-applications/scaling-instagram-explore-recommendations-system/' },
  models: { label: 'Meta Engineering (2025): Journey to 1000 models', url: 'https://engineering.fb.com/2025/05/21/production-engineering/journey-to-1000-models-scaling-instagrams-recommendation-system/' },
  video: { label: 'Meta Engineering (2022): Instagram video processing, 94% encoding reduction', url: 'https://engineering.fb.com/2022/11/04/video-engineering/instagram-video-processing-encoding-reduction/' },
  f4: { label: 'USENIX OSDI 2014: f4, Facebook’s warm BLOB storage system', url: 'https://www.usenix.org/conference/osdi14/technical-sessions/presentation/muralidhar' },
  outage: { label: 'Meta Engineering (2021): More details about the October 4 outage', url: 'https://engineering.fb.com/2021/10/05/networking-traffic/outage-details/' },
  mau: { label: 'TechCrunch (Sep 2025): Instagram reaches 3 billion monthly users', url: 'https://techcrunch.com/2025/09/24/instagram-now-has-3-billion-monthly-active-users-will-test-features-to-help-users-control-their-feeds' },
};

// ---------- chapter 1 ----------
export const MILESTONES = [
  { when: '2011', big: '14M', what: 'users, run by 3 engineers', level: 'reported', src: 'hs2011' },
  { when: '2013', big: '20B', what: 'photos stored, 200M monthly users', level: 'reported', src: 'multidc' },
  { when: '2016', big: '300M', what: 'daily users · 95M uploads and 4.2B likes a day', level: 'documented', src: 'qcon' },
  { when: '2025', big: '3B', what: 'monthly users', level: 'reported', src: 'mau' },
];

export const PROMISES = [
  { icon: '⚡', title: 'The feed opens fast', text: 'People open the app dozens of times a day. A slow first screen loses them.' },
  { icon: '🖼️', title: 'A photo is never lost', text: 'A like count may lag a few seconds. A missing wedding photo is unforgivable.' },
  { icon: '🕒', title: 'Posts show up soon', text: 'Followers should see a post within seconds. Not instantly, but not tomorrow.' },
  { icon: '📶', title: 'Works on bad networks', text: 'Several sizes of every photo and video, served from somewhere nearby.' },
  { icon: '💰', title: 'Free to use', text: 'Ads pay the bill, so the cost of serving one user has to stay tiny.' },
];

// ---------- chapter 2 ----------
export const STAGES = [
  {
    id: 'box', label: '① One box', level: 'general', src: [], scenario: 'dayOne',
    title: 'The first version: everything on one machine',
    text: 'The usual starting point: web server, application, database and photo files together. It is cheap, simple to debug and enough to find out whether anyone wants the product. Every part is a single point of failure.',
    lesson: 'Do not build for 100 million users before you have 100. Do know which part will break first.',
    view: [980, 190],
    nodes: [
      { id: 'phone', x: 120, y: 95, w: 150, h: 70, icon: '📱', title: 'Phones', sub: 'upload + browse' },
      { id: 'box', x: 520, y: 95, w: 360, h: 130, icon: '🖥️', title: 'One server', sub: 'web + app + database', sub2: '+ photos on its own disk', tone: 'warn' },
    ],
    edges: [['phone', 'box']],
  },
  {
    id: 'y2011', label: '② 2011: 14M users', level: 'reported', src: ['hs2011'], scenario: 'era2011',
    title: 'Managed cloud, boring parts, three engineers',
    text: 'On Amazon: an Elastic Load Balancer with 3 nginx servers behind it, 25+ Django application servers, PostgreSQL on 12 primaries with 12 replicas in another zone (PgBouncer pooling connections), 6 memcached nodes, Redis for the main feed, activity feed and sessions, about 200 Gearman workers for background tasks, photos in S3 and delivered by CloudFront.',
    lesson: 'Small teams survive growth by using proven pieces they do not have to operate in detail.',
    view: [980, 400],
    nodes: [
      { id: 'phone', x: 80, y: 200, w: 120, h: 66, icon: '📱', title: 'Phones' },
      { id: 'cdn', x: 270, y: 50, w: 170, h: 66, icon: '🌐', title: 'CloudFront', sub: 'photo CDN' },
      { id: 's3', x: 520, y: 50, w: 170, h: 66, icon: '🪣', title: 'Amazon S3', sub: 'photos' },
      { id: 'lb', x: 270, y: 200, w: 170, h: 66, icon: '🚦', title: 'ELB + 3 nginx' },
      { id: 'app', x: 520, y: 200, w: 170, h: 76, icon: '🐍', title: 'Django ×25+', sub: 'gunicorn' },
      { id: 'mc', x: 780, y: 50, w: 180, h: 66, icon: '⚡', title: 'memcached ×6' },
      { id: 'redis', x: 780, y: 150, w: 180, h: 66, icon: '🟥', title: 'Redis', sub: 'feeds, sessions' },
      { id: 'pg', x: 780, y: 260, w: 180, h: 76, icon: '🐘', title: 'PostgreSQL', sub: '12 primary + 12 replica' },
      { id: 'q', x: 520, y: 340, w: 170, h: 66, icon: '📨', title: 'Gearman', sub: '~200 workers' },
      { id: 'push', x: 270, y: 340, w: 170, h: 66, icon: '🔔', title: 'Push alerts' },
    ],
    edges: [['phone', 'cdn'], ['cdn', 's3'], ['phone', 'lb'], ['lb', 'app'], ['app', 's3'], ['app', 'mc'], ['app', 'redis'], ['app', 'pg'], ['app', 'q'], ['q', 'push']],
  },
  {
    id: 'y2016', label: '③ 2016: many regions', level: 'documented', src: ['qcon', 'migrate'], scenario: 'era2016',
    title: 'Inside Facebook’s data centres, a full stack per region',
    text: 'After moving off AWS (2013–2014), each data centre runs Django, memcache, RabbitMQ with Celery, a PostgreSQL copy and Cassandra nodes. PostgreSQL has one primary and replicas in every region: reads are local, writes travel to the primary. Cassandra is masterless and holds feeds, stories and activity.',
    lesson: 'Storage must agree across regions. Compute can simply follow the traffic.',
    view: [980, 400],
    nodes: [
      { id: 'a1', x: 220, y: 40, w: 200, h: 60, icon: '🐍', title: 'Django', sub: 'region A' },
      { id: 'a2', x: 220, y: 130, w: 200, h: 60, icon: '⚡', title: 'memcache', sub: 'region A' },
      { id: 'a3', x: 220, y: 220, w: 200, h: 60, icon: '🐘', title: 'PostgreSQL primary', tone: 'good' },
      { id: 'a4', x: 220, y: 310, w: 200, h: 60, icon: '📚', title: 'Cassandra' },
      { id: 'qa', x: 60, y: 130, w: 100, h: 76, icon: '📨', title: 'Celery', sub: 'RabbitMQ' },
      { id: 'b1', x: 760, y: 40, w: 200, h: 60, icon: '🐍', title: 'Django', sub: 'region B' },
      { id: 'b2', x: 760, y: 130, w: 200, h: 60, icon: '⚡', title: 'memcache', sub: 'region B' },
      { id: 'b3', x: 760, y: 220, w: 200, h: 60, icon: '🐘', title: 'PostgreSQL replica' },
      { id: 'b4', x: 760, y: 310, w: 200, h: 60, icon: '📚', title: 'Cassandra' },
      { id: 'qb', x: 920, y: 130, w: 100, h: 76, icon: '📨', title: 'Celery', sub: 'RabbitMQ' },
    ],
    edges: [['a1', 'a2'], ['a2', 'a3'], ['a1', 'qa'], ['b1', 'b2'], ['b2', 'b3'], ['b1', 'qb'], ['a3', 'b3', 'replication →'], ['a4', 'b4', 'replicates both ways']],
  },
];

// ---------- chapter 3 ----------
export const PAINS = [
  {
    id: 'shard', icon: '🐘', title: 'One database stops being enough', level: 'reported', src: ['ids', 'hs2011'],
    pain: 'Photos, likes and follows grow faster than any single machine’s disk and write capacity.',
    before: ['every write', 'one PostgreSQL'], after: ['user id', 'logical shard', 'one of many servers'],
    fix: 'Split rows into many logical shards (PostgreSQL schemas) mapped onto fewer physical servers, and mint IDs that carry the shard number.',
    cost: 'Queries across shards, joins and global uniqueness become your problem.',
  },
  {
    id: 'count', icon: '❤️', title: 'Counting likes is too slow', level: 'documented', src: ['qcon'],
    pain: 'SELECT count(*) over the likes of a popular post takes hundreds of milliseconds.',
    before: ['show a post', 'count(*) rows', '100s of ms'], after: ['show a post', 'read one counter', '10s of µs'],
    fix: 'Keep the count in its own row and update it when someone likes: a denormalised counter.',
    cost: 'Two things to write per like, and a counter that can drift and needs repair.',
  },
  {
    id: 'herd', icon: '🐃', title: 'Everyone misses the cache at once', level: 'documented', src: ['qcon', 'herd'], scenario: 'herd',
    pain: 'A popular counter is invalidated and every web server rushes to the database for the same value.',
    before: ['cache miss ×1000', 'database ×1000'], after: ['cache miss ×1000', '1 gets a lease', 'others wait or use stale'],
    fix: 'Memcache leases: one request refills the key. Instagram later described caching a “promise” so concurrent callers share one computation.',
    cost: 'Some requests see slightly old data, and a lease needs a timeout in case its holder dies.',
  },
  {
    id: 'inval', icon: '🌍', title: 'Two regions, two caches', level: 'documented', src: ['qcon'], scenario: 'era2016',
    pain: 'A comment written in one region leaves a stale cached value in another. Calling a remote cache is far too slow.',
    before: ['write in A', 'cache in B still old'], after: ['write in A', 'replicates to B', 'B invalidates its cache'],
    fix: 'Let the database replication stream drive cache invalidation inside each region.',
    cost: 'No global consistency: different regions can briefly disagree.',
  },
  {
    id: 'cpu', icon: '🔥', title: 'Servers grow faster than users', level: 'documented', src: ['qcon'],
    pain: 'Every new feature quietly adds CPU instructions per request, and Python is not cheap.',
    before: ['new features', 'more CPU per request', 'more servers'], after: ['measure per endpoint', 'profile', 'fix or rewrite in C'],
    fix: '“Don’t count the servers, make the servers count”: count CPU instructions, profile continuously, move hot stable functions to Cython/C++, save memory per process.',
    cost: 'A permanent engineering programme, not a one-off project.',
  },
  {
    id: 'starve', icon: '⏳', title: 'One slow service stalls everything', level: 'documented', src: ['qcon'],
    pain: 'With synchronous workers, a slow dependency ties up every process and the whole app degrades.',
    before: ['request', 'wait for stories', 'then feed', 'then suggestions'], after: ['request', 'call all three at once', 'answer'],
    fix: 'Asynchronous IO, so independent calls run concurrently and a worker is not parked while waiting.',
    cost: 'Harder code, and timeouts must be chosen for each dependency.',
  },
  {
    id: 'celeb', icon: '⭐', title: 'A celebrity posts', level: 'general', src: [], scenario: 'celebPush',
    pain: 'If every follower’s feed is written at post time, one account with tens of millions of followers floods the queue.',
    before: ['1 post', '90M feed writes', 'everyone waits'], after: ['1 post', 'stored once', 'merged in when followers open the app'],
    fix: 'Hybrid fan-out: push ordinary accounts, pull the very large ones at read time. This is the classic interview answer; Instagram has not published its current rule.',
    cost: 'Two code paths, and slightly more work on every feed load.',
  },
];

// ---------- chapter 4 ----------
export const CHOICES = [
  { icon: '🐍', pick: 'Python + Django', level: 'documented', src: ['qcon'], why: 'One large application that many engineers can change quickly: features ship from the main branch behind flags.', give: 'CPU efficiency. It has to be won back with profiling and compiled hot spots.', alt: 'Java or Go services from the start' },
  { icon: '🐘', pick: 'PostgreSQL for users, media, follows', level: 'documented', src: ['qcon'], why: 'Relational data with constraints: one primary per shard decides the truth, replicas serve reads.', give: 'Writes go through one primary, and in another region they pay the distance.', alt: 'MySQL, or a graph store' },
  { icon: '📚', pick: 'Cassandra for feeds, stories, activity', level: 'documented', src: ['qcon', 'rocks'], why: 'Masterless, low-latency writes, ready for several data centres, tunable consistency. Later, a RocksDB storage engine was built to cut tail latency (reported).', give: 'No joins, and data is eventually consistent.', alt: 'Redis lists (used for feeds in 2011, reported)' },
  { icon: '⚡', pick: 'memcache in every region', level: 'documented', src: ['qcon'], why: 'Millions of reads and writes a second that never reach the database.', give: 'Invalidation and cold-cache storms become real engineering problems.', alt: 'Read replicas only' },
  { icon: '📨', pick: 'RabbitMQ + Celery', level: 'documented', src: ['qcon'], why: 'Slow work leaves the request path: the user gets an answer, workers do the rest. Gearman did this job in 2011 (reported).', give: 'Work is delayed under load, and tasks must be safe to run twice.', alt: 'A log such as Kafka' },
  { icon: '🌐', pick: 'CDN for every photo and video', level: 'reported', src: ['hs2011'], why: 'Bytes travel a short distance and your own servers see only the misses. CloudFront did this in 2011.', give: 'Purging a deleted photo everywhere takes care.', alt: 'Serve from your own origin' },
  { icon: '🕸️', pick: 'Moving to TAO for the social graph', level: 'documented', src: ['qcon', 'tao'], why: 'The 2016 slides introduce Facebook’s TAO under “end of Postgres”: product engineers define relationships and the service handles caching.', give: 'Less control over queries. How far the move went is not in the slides.', alt: 'Keep sharding PostgreSQL by hand' },
];

// ---------- chapter 5 ----------
export const STORES = [
  { data: 'Accounts, posts, follows', store: 'PostgreSQL (sharded)', consistency: 'Strong on the primary', why: 'Truth that other data is rebuilt from', level: 'documented' },
  { data: 'Home feeds, stories, activity, logs', store: 'Cassandra', consistency: 'Eventual, tunable', why: 'Huge write volume, read by one key', level: 'documented' },
  { data: 'Hot objects and counters', store: 'memcache', consistency: 'May be briefly stale', why: 'Spare the database', level: 'documented' },
  { data: 'Photo and video files', store: 'Object / BLOB storage', consistency: 'Written once, never edited', why: 'Cheap, durable, served by CDN', level: 'general' },
  { data: 'Social graph at scale', store: 'TAO', consistency: 'Eventual, read-optimised', why: 'Caching built in', level: 'documented' },
  { data: 'Search and Explore candidates', store: 'Search and vector indexes', consistency: 'Rebuilt from the truth', why: 'Different query shape', level: 'documented' },
];

// ---------- chapter 7 ----------
export const DRILLS = [
  { id: 'primaryDies', icon: '🐘', title: 'A database primary dies', watch: 'Writes fail briefly, reads continue, then a replica takes over.' },
  { id: 'noReplica', icon: '🕳️', title: '…and there is no replica', watch: 'The same failure, but it never heals by itself.' },
  { id: 'herd', icon: '🐃', title: 'A third of the cache vanishes', watch: 'A thundering herd. Turn on leases and run it again.' },
  { id: 'workers', icon: '📤', title: 'Most fan-out workers crash', watch: 'No errors at all, but new posts arrive later and later.' },
  { id: 'celebPush', icon: '⭐', title: 'A celebrity posts (push)', watch: 'One job delays everyone. Compare with the next drill.' },
  { id: 'celebHybrid', icon: '✨', title: 'The same post (hybrid)', watch: 'Nothing queues.' },
  { id: 'ranker', icon: '🧠', title: 'Ranking goes down', watch: 'Graceful degradation: newest-first instead of an error.' },
  { id: 'region1', icon: '🌑', title: 'Region outage, one region', watch: 'Only cached images survive.' },
  { id: 'region3', icon: '🌗', title: 'Region outage, three regions', watch: 'A short write failure, then recovery.' },
  { id: 'dns', icon: '📵', title: 'DNS disappears', watch: 'All green, nobody can connect.' },
];

export const FAILURES = [
  { part: 'One app server', see: 'Nothing, if there is spare room', guard: 'Stateless servers behind health checks', back: 'Load balancer stops sending; replace it' },
  { part: 'Database primary', see: 'Likes and posts fail on that shard for a short while', guard: 'Replicas, automatic promotion', back: 'Promote; writes not yet replicated can be lost' },
  { part: 'Cache node', see: 'Slower pages, database spikes', guard: 'Spread keys with consistent hashing; leases', back: 'Keys refill as they are read' },
  { part: 'Feed-store node', see: 'Usually nothing', guard: 'Three copies of every row, no leader', back: 'Node rejoins and repairs' },
  { part: 'Queue or workers', see: 'New posts and notifications arrive late', guard: 'Durable queue, retries, idempotent tasks', back: 'Drain the backlog' },
  { part: 'Ranking service', see: 'Feed in a plainer order', guard: 'Timeout, then fall back', back: 'Switch back when healthy' },
  { part: 'CDN location', see: 'Slightly slower images', guard: 'Route to the next location', back: 'Origin absorbs extra misses' },
  { part: 'Whole region', see: 'Brief write errors, higher latency', guard: 'Spare capacity and replicas elsewhere', back: 'Shift traffic, promote, later fail back' },
];

export const OUTAGE_CHAIN = {
  view: [980, 110],
  nodes: [
    { id: 'a', x: 95, y: 55, w: 160, h: 80, icon: '⌨️', title: 'A command', sub: 'to check capacity' },
    { id: 'b', x: 295, y: 55, w: 180, h: 80, icon: '🧵', title: 'Backbone cut', sub: 'audit tool bug', tone: 'bad' },
    { id: 'c', x: 495, y: 55, w: 160, h: 80, icon: '📡', title: 'DNS sites', sub: 'withdraw BGP routes', tone: 'bad' },
    { id: 'd', x: 685, y: 55, w: 160, h: 80, icon: '📵', title: 'Names vanish', sub: 'healthy but unreachable', tone: 'bad' },
    { id: 'e', x: 880, y: 55, w: 170, h: 80, icon: '🚪', title: 'Slow recovery', sub: 'tools down, go on site', tone: 'warn' },
  ],
  edges: [['a', 'b'], ['b', 'c'], ['c', 'd'], ['d', 'e']],
};

// ---------- diagram journeys ----------
export const TRACES = {
  post: {
    label: '📤 Post a photo',
    steps: [
      { title: 'Upload arrives', text: 'The phone sends the file through a load balancer to any app server. It carries a client-made ID so a retry cannot create a second post.', nodes: ['users', 'lb', 'api'], edges: ['ig-lb', 'ig-api'], level: 'general' },
      { title: 'Save the facts', text: 'A row for the post is written to the primary of the author’s shard. Its ID already encodes time and shard.', nodes: ['api', 'cache', 'db'], edges: ['ig-cache', 'ig-db'], level: 'reported' },
      { title: 'Answer now, work later', text: 'The server queues tasks and replies. The user is not kept waiting for resizing or delivery.', nodes: ['api', 'queue'], edges: ['ig-queue'], level: 'documented' },
      { title: 'Make renditions', text: 'Workers create the sizes and video formats and store them. Video gets one encode that can also be repackaged for adaptive streaming.', nodes: ['queue', 'media', 'store'], edges: ['ig-media', 'ig-render'], level: 'documented' },
      { title: 'Deliver to followers', text: 'Fan-out workers insert the post ID into each follower’s feed list (not for the very largest accounts in a hybrid design).', nodes: ['queue', 'fan', 'feed'], edges: ['ig-fan', 'ig-insert'], level: 'general' },
    ],
  },
  feed: {
    label: '🏠 Open the feed',
    steps: [
      { title: 'Ask for the home feed', text: 'The request reaches a nearby region.', nodes: ['users', 'lb', 'api'], edges: ['ig-lb', 'ig-api'], level: 'general' },
      { title: 'Fetch candidates', text: 'Read the ready-made list of post IDs from the feed store, and pull recent posts from the huge accounts this person follows.', nodes: ['api', 'feed'], edges: ['ig-feed'], level: 'general' },
      { title: 'Rank them', text: 'Models predict what this person will engage with. Instagram describes a funnel: cheap models narrow many candidates, heavier ones order the best.', nodes: ['api', 'ranker'], edges: ['ig-rank'], level: 'documented' },
      { title: 'Fill in the details', text: 'Captions, authors and counts come from memcache, with misses going to the database.', nodes: ['api', 'cache', 'db'], edges: ['ig-cache', 'ig-db'], level: 'documented' },
      { title: 'Load the pictures', text: 'The response holds image addresses. The phone fetches them from the CDN, not from app servers.', nodes: ['users', 'cdn'], edges: ['ig-cdn'], level: 'general' },
    ],
  },
  like: {
    label: '❤️ Like a post',
    steps: [
      { title: 'Tap the heart', text: 'The app turns the heart red at once and sends the request.', nodes: ['users', 'lb', 'api'], edges: ['ig-lb', 'ig-api'], level: 'general' },
      { title: 'Write like and counter', text: 'The like row is written and the post’s counter is updated, so reading the count stays cheap.', nodes: ['api', 'cache', 'db'], edges: ['ig-cache', 'ig-db'], level: 'documented' },
      { title: 'Refresh the caches', text: 'The cached value is invalidated. In other regions, replication triggers the same invalidation.', nodes: ['db', 'cache'], edges: ['ig-db'], level: 'documented' },
      { title: 'Notify the author', text: 'A queued task sends the notification. If it is a few seconds late, nothing breaks.', nodes: ['api', 'queue'], edges: ['ig-queue'], level: 'general' },
    ],
  },
  image: {
    label: '🖼️ A photo cache miss',
    steps: [
      { title: 'Ask the edge', text: 'The phone requests an image from a nearby CDN location.', nodes: ['users', 'cdn'], edges: ['ig-cdn'], level: 'general' },
      { title: 'Miss', text: 'That location does not have it, so it asks your origin.', nodes: ['cdn', 'origin'], edges: ['ig-origin'], level: 'general' },
      { title: 'Read from storage', text: 'The origin reads the stored file. Meta has described Haystack for hot files and f4 for older, less-read ones.', nodes: ['origin', 'store'], edges: ['ig-store'], level: 'documented' },
      { title: 'Keep a copy', text: 'The edge caches it, so the next viewer nearby is served without touching your servers.', nodes: ['cdn', 'users'], edges: ['ig-cdn'], level: 'general' },
    ],
  },
};

// ---------- field guide ----------
export const ORDER = ['client', 'cdn', 'storage', 'lb', 'app', 'cache', 'db', 'graph', 'feedstore', 'queue', 'media', 'fanout', 'ranking', 'region'];

export const COMPONENTS = {
  client: {
    icon: '📱', title: 'Mobile app', diagramIds: ['users'], real: 'iOS, Android and web',
    what: 'Captures, edits and uploads media, draws the feed and reacts to taps before the server has answered.',
    how: { level: 'general', text: 'Resize and compress before uploading, upload in resumable chunks, and give each post a client-made ID so retries are harmless. Show a like immediately and correct it if the request fails.' },
    why: 'Mobile networks are slow and unreliable. The app must hide that.', scale: 'Work done on the phone is work your servers do not do.', tradeoff: 'Old app versions stay in use for years, so APIs must stay compatible.',
    notPublic: [], sources: [],
  },
  cdn: {
    icon: '🌐', title: 'Content delivery network', diagramIds: ['cdn'], real: 'CloudFront in 2011; Meta’s own edge later',
    what: 'Caches photos and video close to viewers.',
    how: { level: 'reported', text: 'In 2011 Instagram stored photos in Amazon S3 and served them through CloudFront. After the move into Facebook’s data centres it used Facebook’s infrastructure. Files never change, so they can be cached for a long time under a unique address.' },
    why: 'Images and video are almost all of the bytes. Serving them from far away is slow and expensive.', scale: 'More locations and a higher hit ratio.', tradeoff: 'Deleting something means purging copies, and private media needs signed, expiring addresses.',
    notPublic: ['Current CDN hit ratios and edge capacity for Instagram.'], sources: ['hs2011', 'migrate'],
  },
  storage: {
    icon: '🪣', title: 'Media storage', diagramIds: ['origin', 'store'], real: 'S3 in 2011; Haystack and f4 at Facebook',
    what: 'Keeps every original and rendition durably, and hands them to the CDN on a miss.',
    how: { level: 'documented', text: 'Facebook’s Haystack paper era stored each hot file with an effective replication of 3.6. The f4 system moved less-read (“warm”) files to erasure coding at 2.8 or 2.1, with the same ability to survive failures.' },
    why: 'Storage only grows. How many physical bytes each logical byte costs decides the bill.', scale: 'Add storage nodes; move ageing files to cheaper encodings.', tradeoff: 'Erasure coding saves disk but makes reads during a failure slower and more complex.',
    notPublic: ['Which storage tiering Instagram’s own photos use today. The f4 paper is about Facebook’s files.'], sources: ['f4', 'hs2011'],
  },
  lb: {
    icon: '🚦', title: 'DNS and load balancing', diagramIds: ['lb'], real: 'ELB + nginx in 2011',
    what: 'Finds the nearest healthy front door and spreads requests across app servers.',
    how: { level: 'reported', text: 'In 2011 Amazon’s Elastic Load Balancer sat in front of 3 nginx instances that could be swapped in and out. DNS decides which site a user reaches at all.' },
    why: 'It is what makes “one server died” invisible.', scale: 'Several layers: DNS, then network balancers, then application balancers.', tradeoff: 'It sits in front of everything, so its own failure or a bad rule affects everyone.',
    notPublic: [], sources: ['hs2011', 'outage'],
  },
  app: {
    icon: '🐍', title: 'Application servers', diagramIds: ['api'], real: 'Django (Python), stateless',
    what: 'Authentication, business rules, assembling responses. Most of the product lives here.',
    how: { level: 'documented', text: 'Django in every data centre. The 2016 talk describes continuous releases (about 40–50 rollouts a day) from one main branch with features behind configuration flags, canaries and load tests, plus per-endpoint CPU measurement.' },
    why: 'Keeping no state on a server means any of them can serve anyone, and you can add or remove them freely.', scale: 'Add servers, and make each request cheaper.', tradeoff: 'One large codebase ships fast but a bad change reaches everything.',
    notPublic: ['Current server counts and the split between the Django monolith and other services.'], sources: ['qcon'],
  },
  cache: {
    icon: '⚡', title: 'memcache', diagramIds: ['cache'], real: 'One cache fleet per region',
    what: 'Holds hot objects and counters in memory.',
    how: { level: 'documented', text: 'The 2016 slides report millions of reads and writes per second, sensitivity to network conditions, no cross-region operations, invalidation driven by database replication, and lease-get / lease-set to stop stampedes.' },
    why: 'Reads vastly outnumber writes.', scale: 'Add nodes; keys spread by hashing. Very hot keys need copies on several nodes.', tradeoff: 'Data can be briefly stale, and an empty cache can sink the database.',
    notPublic: ['Fleet size and current hit ratio.'], sources: ['qcon', 'herd'],
  },
  db: {
    icon: '🐘', title: 'PostgreSQL shards', diagramIds: ['db'], real: 'One primary, replicas per region',
    what: 'The source of truth for accounts, posts, comments, likes and follows.',
    how: { level: 'documented', text: 'One primary takes writes; replicas in each region serve local reads. Reportedly the data is split into thousands of logical shards, and each ID packs 41 bits of time, 13 bits of shard and a 10-bit sequence, so IDs sort by time and name their shard.' },
    why: 'Constraints such as “one like per user per post” need one place that decides.', scale: 'Move logical shards onto more servers; add replicas for reads.', tradeoff: 'A primary failure pauses writes for that shard, and asynchronous replicas can lose the last moments.',
    notPublic: ['Shard counts and failover times today.'], sources: ['qcon', 'ids', 'hs2011'],
  },
  graph: {
    icon: '🕸️', title: 'Social graph store (TAO)', diagramIds: [], real: 'Facebook’s graph-aware cache over a database',
    what: 'Stores objects and the connections between them: follows, likes, comments.',
    how: { level: 'documented', text: 'TAO is a read-optimised, geographically distributed store that favours availability over strong consistency. Instagram’s 2016 slides show it as the direction for self-service data access.' },
    why: 'So product engineers stop hand-writing caching and sharding for every feature.', scale: 'Handled inside the service.', tradeoff: 'A smaller query model than SQL.',
    notPublic: ['How much of Instagram’s data lives in TAO versus PostgreSQL today.'], sources: ['tao', 'qcon'],
  },
  feedstore: {
    icon: '📚', title: 'Feed store', diagramIds: ['feed'], real: 'Cassandra',
    what: 'One list per user of post IDs ready to show, plus stories and activity.',
    how: { level: 'documented', text: 'Feeds, stories, activity and logs are in Cassandra: masterless, asynchronous, built for several data centres, with a tunable trade-off between latency and consistency. A RocksDB storage engine for it reportedly cut p99 read latency from 60 ms to 20 ms on one cluster.' },
    why: 'Reading one prepared list is far cheaper than assembling it from hundreds of accounts.', scale: 'Add nodes; data rebalances.', tradeoff: 'Extra copies of every post ID, and eventual consistency.',
    notPublic: ['The current feed storage design and list length.'], sources: ['qcon', 'rocks'],
  },
  queue: {
    icon: '📨', title: 'Task queue', diagramIds: ['queue'], real: 'RabbitMQ brokers, Celery workers',
    what: 'Holds work to be done after the user already has an answer.',
    how: { level: 'documented', text: 'RabbitMQ and Celery appear in each data centre’s stack. Tasks should be idempotent (safe to run twice), because delivery is at least once.' },
    why: 'It turns a spike into a short delay instead of errors.', scale: 'More brokers and queues; separate queues so a slow task type cannot block an urgent one.', tradeoff: 'Delay is now possible, and someone has to watch the backlog.',
    notPublic: ['Queue layout, throughput and retry rules.'], sources: ['qcon'],
  },
  media: {
    icon: '🎞️', title: 'Media processing', diagramIds: ['media'], real: 'Transcoding workers',
    what: 'Turns one upload into the many versions different phones and networks need.',
    how: { level: 'documented', text: 'Meta reported that more than 80% of video compute went on basic encodings. Repackaging the progressive encode into an adaptive-streaming layout, instead of encoding again, cut the cost of those basic ABR versions by 94% (0.36 s instead of 86.17 s of CPU for one test video).' },
    why: 'Video is the most expensive thing to process.', scale: 'More workers; encode popular videos harder and rare ones lightly.', tradeoff: 'The repackaged files compress less well; the saved compute funded better encodes for the videos people actually watch.',
    notPublic: ['Today’s codec ladder and worker fleet.'], sources: ['video'],
  },
  fanout: {
    icon: '📤', title: 'Fan-out', diagramIds: ['fan'], real: 'Workers that fill follower feeds',
    what: 'Copies a new post’s ID into the feeds of the people who follow the author.',
    how: { level: 'general', text: 'Push for ordinary accounts, pull at read time for very large ones, and skip followers who have not opened the app in a long time.' },
    why: 'It moves work from the frequent action (reading) to the rare one (posting).', scale: 'More workers, batched inserts.', tradeoff: 'Write amplification: one post becomes hundreds of writes.',
    notPublic: ['Whether and where Instagram draws a “celebrity” line today. No official description was found.'], sources: [],
  },
  ranking: {
    icon: '🧠', title: 'Ranking and recommendations', diagramIds: ['ranker'], real: 'Multi-stage ML funnel',
    what: 'Chooses and orders what you see in the feed, Stories, Reels and Explore.',
    how: { level: 'documented', text: 'Explore is described as retrieval, first-stage ranking, second-stage ranking and final reranking, with two-tower retrieval whose embeddings can be cached, and precomputation off-peak. In 2025 Meta said Instagram runs over 1,000 ML models.' },
    why: 'There is far more content than anyone can see.', scale: 'Narrow candidates cheaply before spending on the expensive model.', tradeoff: 'Costly and complex. Needs a fallback when it is slow.',
    notPublic: ['Model sizes, hardware and request volume.'], sources: ['explore', 'models'],
  },
  region: {
    icon: '🗺️', title: 'Multiple regions', diagramIds: [], real: 'A full serving stack per data centre',
    what: 'Keeps the app running, and close to users, when a data centre is lost.',
    how: { level: 'documented', text: 'Stateless compute follows the traffic. Storage is replicated: PostgreSQL with one primary and replicas elsewhere, Cassandra in all regions without a leader, caches kept local.' },
    why: 'Capacity, reliability and being ready for a regional failure were the stated goals.', scale: 'Add regions, and keep enough headroom to lose one.', tradeoff: 'You pay for spare capacity and live with replication delay.',
    notPublic: ['Region list, traffic split and recovery time objectives.'], sources: ['qcon', 'multidc'],
  },
};

export const GLOSSARY = [
  { icon: '📤', term: 'Fan-out on write (push)', text: 'Do the delivery work when a post is made. Reads are cheap.' },
  { icon: '📥', term: 'Fan-out on read (pull)', text: 'Assemble the feed when it is opened. Writes are cheap.' },
  { icon: '⭐', term: 'Hybrid fan-out', text: 'Push for most accounts, pull for the few with enormous followings.' },
  { icon: '🧩', term: 'Logical shard', text: 'A small, movable slice of data. Many of them live on each physical server.' },
  { icon: '👑', term: 'Failover', text: 'Promoting a replica to primary when the primary dies.' },
  { icon: '🎟️', term: 'Cache lease', text: 'Permission for one request to refill a missing key.' },
  { icon: '🐃', term: 'Thundering herd', text: 'Many requests doing the same expensive work at the same moment.' },
  { icon: '🔢', term: 'Denormalised counter', text: 'A stored total, updated on write, so reads do not count rows.' },
  { icon: '🔁', term: 'Idempotent task', text: 'Running it twice has the same effect as running it once.' },
  { icon: '🖼️', term: 'Rendition', text: 'One size or format of an uploaded photo or video.' },
  { icon: '🧮', term: 'Erasure coding', text: 'Rebuild lost data from parity pieces instead of full copies.' },
  { icon: '🪂', term: 'Graceful degradation', text: 'Offer something simpler instead of an error.' },
  { icon: '💥', term: 'Blast radius', text: 'How much stops working when one thing fails.' },
  { icon: '1️⃣', term: 'Single point of failure', text: 'A part with no spare. If it dies, the service does.' },
];

export const ASSUMPTIONS = [
  { name: 'Likes and uploads per daily user', value: '14 and 0.32 a day', note: 'Derived from the 2016 slides: 4.2B likes and 95M uploads for 300M users', level: 'documented' },
  { name: 'Other behaviour per daily user', value: '20 feed loads · 200 images · 30 other calls', note: 'Chosen for the model', level: 'model' },
  { name: 'Peak traffic', value: '2 × daily average', note: 'Chosen for the model', level: 'model' },
  { name: 'App server / cache node', value: '1,000 req/s · 100,000 ops/s', note: 'Round numbers, not measurements', level: 'model' },
  { name: 'Database shard', value: '5,000 writes/s primary · 8,000 reads/s per copy', note: 'Round numbers; real limits depend on hardware and queries', level: 'model' },
  { name: 'Feed store / ranking / queue', value: '25,000 ops/s · 500 feeds/s · 20,000 jobs/s', note: 'Per server, assumed', level: 'model' },
  { name: 'Media / fan-out worker', value: '10 uploads/s · 5,000 inserts/s', note: 'Assumed', level: 'model' },
  { name: 'Cache and CDN hit ratios', value: '98% · 95% when warm', note: 'Assumed', level: 'model' },
  { name: 'Failover, cache refill, replacement', value: '30 s · 60 s · 60 s', note: 'One tick of the simulator is 5 simulated seconds', level: 'model' },
  { name: 'Share of follower deliveries from huge accounts', value: '40%', note: 'What hybrid fan-out avoids pushing', level: 'model' },
  { name: 'Prices', value: '$0.30–$2.50 per server-hour · CDN $0.004/GB', note: 'Invented for comparison. Not any provider’s or Meta’s cost', level: 'model' },
];
