export const SCALE = [
  {
    id: 'vertical-horizontal', n: 1, icon: '↕️', title: 'Vertical vs Horizontal scaling',
    tagline: 'Make one server bigger, or add more servers?',
    analogy: 'A busy sandwich shop. You can give your one cook a bigger, faster kitchen, or you can hire more cooks. A bigger kitchen is simple, but kitchens only get so big, and if that cook is ill you are closed.',
    plain: [
      'A server is a computer that answers your app. When too many people ask at once, it cannot keep up.',
      '“Vertical” means swapping it for a stronger computer. “Horizontal” means adding more computers that do the same job.',
      'Stronger is easier. More takes extra work to set up, but then one broken computer need not stop everything.',
    ],
    problem: "Your app runs on one server. Traffic doubles and CPU sits at 100%. You have exactly two moves — and once you're at real scale they behave very differently.",
    idea: [
      "**Vertical scaling (scale up)** means giving one machine more CPU, RAM or faster disks. It is the easiest fix: no code changes and no distributed-systems problems. But it has three ceilings: the biggest machine that exists, a price that grows faster than the capacity you get, and the fact that one machine is still a **single point of failure** (SPOF).",
      "**Horizontal scaling (scale out)** means running many identical copies of the app behind a load balancer. Capacity grows roughly linearly, you can lose a machine without an outage, and there is no hard cap. The price: your app must behave correctly when consecutive requests land on different machines (lessons 02–03), and shared data gets harder to manage.",
      "A practical rule: scale up first while it is cheap and simple (it buys months), design your app to be stateless so scaling out is possible when you need it, and keep your **database** vertical for longer than feels natural — it is the hardest layer to spread out.",
    ],
    steps: [
      { t: 'Measure', d: 'Find the real bottleneck: CPU, memory, disk I/O, network or the database. Scaling the wrong thing wastes money.' },
      { t: 'Scale up if it is cheap', d: 'A bigger instance is often a 5-minute change. Great while you are far from the biggest size.' },
      { t: 'Make the app stateless', d: 'Move sessions, uploads and caches out of the server so any copy can serve any request.' },
      { t: 'Scale out behind a load balancer', d: 'Add instances, remove single points of failure, and automate it (lesson 04).' },
    ],
    tryIt: ['Drag traffic to 4,000 rps. Which side runs out first?', 'Press “Kill a server” on each side. Which one survives?', 'Pick tier “Max”, then raise traffic past 5,000 rps — that is the ceiling of scaling up.'],
    terms: [
      { t: 'SPOF', d: 'Single point of failure: one component whose failure takes the whole system down.' },
      { t: 'rps', d: 'Requests per second — the usual unit of load.' },
      { t: 'Stateless', d: 'A server that keeps no per-user data between requests (see lesson 03).' },
    ],
    use: ['Vertical: early-stage products, databases, legacy apps that cannot run as multiple copies.', 'Horizontal: web and API tiers, anything stateless, anything that needs high availability.'],
    watch: ['Resizing a VM usually means a reboot — plan the downtime.', 'Scaling out a stateful app without fixing the state first causes weird bugs.', 'More servers means more to deploy, monitor and pay for. Automate early.'],
    code: { title: 'Kubernetes: scale out vs scale up', lang: 'yaml', src: `# Horizontal: more pods
spec:
  replicas: 6

# Vertical: bigger pods
resources:
  requests: { cpu: "2", memory: 4Gi }
  limits:   { cpu: "4", memory: 8Gi }` },
    real: 'Stack Overflow is well known for serving huge traffic from a small number of powerful servers, while Netflix runs thousands of small instances. Both are valid — the right answer depends on the workload.',
    quiz: { q: 'Your stateless API is at 90% CPU on its single server. What is the main long-term weakness of “just buy a bigger machine”?', options: ['It requires rewriting the application', 'It is still a single point of failure and has a hard size ceiling', 'Bigger machines are always slower', 'Vertical scaling cannot be undone'], answer: 1, why: 'Scaling up is quick, but one box can still fail, and eventually there is no bigger box to buy. Scaling out removes both limits.' },
  },
  {
    id: 'load-balancer', n: 2, icon: '🚦', title: 'Load balancer',
    tagline: 'One front door, many identical servers.',
    analogy: 'The person at the head of a bank queue who says “counter 3 is free”. You join one queue and never choose a counter yourself.',
    plain: [
      'With several servers, something has to decide which one handles each request. That is the load balancer.',
      'Your app talks to one address and never needs to know how many servers are behind it.',
      'It keeps checking that each server is working, and stops sending people to a broken one.',
    ],
    problem: "You added three servers, but clients only know one address. Something must accept every request, decide which server handles it, and stop sending traffic to servers that are sick.",
    idea: [
      "A **load balancer (LB)** sits between clients and your servers. Clients talk to one stable address; the LB forwards each request to a healthy backend and returns the response. That single idea unlocks horizontal scaling, zero-downtime deploys (drain one server at a time) and resilience to crashes.",
      "**Layer 4** balancers work on IP/port — very fast, but blind to content. **Layer 7** balancers understand HTTP, so they can route `/api` and `/images` to different pools, terminate TLS, add headers and retry safely. Most web apps use L7.",
      "The algorithm matters. **Round robin** is simple but ignores how busy each server is. **Least connections** adapts to uneven request cost. **IP hash** keeps a client on one server. **Weighted** variants favour bigger machines. And the LB itself must not become a SPOF: use a managed one (ALB, GCLB) or run them in pairs.",
    ],
    steps: [
      { t: 'Client connects to the LB address', d: 'DNS points your domain at the load balancer, not at an individual server.' },
      { t: 'LB picks a backend', d: 'Using the algorithm you chose, among servers currently marked healthy.' },
      { t: 'Request is forwarded', d: 'The LB proxies the request, the server answers, the LB relays the response.' },
      { t: 'Health checks keep the pool honest', d: 'Failed servers are taken out of rotation and re-added when they recover (lesson 15).' },
    ],
    tryIt: ['Set traffic to 40 req/s with Round robin. Now tick “Make S3 slow” — watch S3 pile up.', 'Switch to Least connections. Where did the extra work go?', 'Try IP hash: one busy client keeps hammering the same server.'],
    terms: [
      { t: 'L4 / L7', d: 'Transport layer (TCP) vs application layer (HTTP) load balancing.' },
      { t: 'Sticky session', d: 'Routing a user to the same backend every time (cookie or IP hash).' },
      { t: 'TLS termination', d: 'The LB decrypts HTTPS so backends speak plain, faster HTTP.' },
    ],
    use: ['Any time you run more than one copy of a service.', 'To roll out new versions gradually (canary) or drain servers for maintenance.', 'To centralise TLS certificates, compression and request limits.'],
    watch: ['Round robin plus uneven request cost = hot servers. Prefer least-connections for long or variable requests.', 'The LB is a bottleneck and a SPOF unless it is itself redundant.', 'Sticky sessions hide state problems and unbalance load (lesson 03).'],
    code: { title: 'nginx upstream pool', lang: 'nginx', src: `upstream api {
    least_conn;                         # pick the least busy server
    server 10.0.1.11:8080 weight=2;     # bigger machine gets 2x share
    server 10.0.1.12:8080;
    server 10.0.1.13:8080 backup;       # only used if the others fail
}

server {
    listen 80;
    location / { proxy_pass http://api; }
}` },
    real: 'Cloud providers sell this as a service: AWS ALB/NLB, Google Cloud Load Balancing, Azure Application Gateway. Software options include NGINX, HAProxy and Envoy.',
    quiz: { q: 'Requests vary wildly in cost (some take 10 ms, some 5 s). Which algorithm copes best?', options: ['Round robin', 'Random', 'Least connections', 'Always the first server'], answer: 2, why: 'Least connections routes to whoever has the fewest in-flight requests, so slow requests do not pile onto one unlucky server.' },
  },
  {
    id: 'multiple-servers', n: 3, icon: '🧱', title: 'Multiple servers (stateless design)',
    tagline: 'Many servers only work if none of them remember you.',
    analogy: 'A call centre. If your story is only in one agent’s head, you must reach that same agent again. If it is written in a shared customer file, any agent can help you.',
    plain: [
      'With many servers, your next click may land on a different one from your last click.',
      'If one server keeps your login or cart in its own memory, the others know nothing about it.',
      'So servers keep nothing personal to themselves. They put it in a shared place that all of them can read. This is called being “stateless”.',
    ],
    problem: "You scale to three servers and suddenly users get logged out at random and carts empty themselves. Each server kept the session in its own memory, and the load balancer sent the next click to a server that has never met that user.",
    idea: [
      "A server is **stateless** when any request can be handled by any server: everything it needs arrives with the request or lives in a shared store. Stateless servers are interchangeable, so you can add, remove or replace them freely — that is what makes horizontal scaling and autoscaling safe.",
      "So audit your app for *local state*: login sessions, uploaded files on local disk, in-memory counters, scheduled jobs that would now run three times. Move **sessions** to Redis (or a signed token in a cookie/JWT), **files** to object storage like S3, **config** to environment or a config service, and use a lock or a single scheduler for jobs.",
      "**Sticky sessions** (the LB pins you to one server) are a tempting shortcut, but if that server dies or is replaced, the sessions die with it, and load becomes uneven. Treat them as a stop-gap, not a design.",
    ],
    steps: [
      { t: 'Find local state', d: 'Search for in-memory sessions, local file writes, global variables used as caches or counters, and cron jobs.' },
      { t: 'Externalise it', d: 'Sessions → Redis. Files → S3. Jobs → a queue or a single scheduler (lesson 08).' },
      { t: 'Keep local caches optional', d: 'A per-server cache is fine for speed, but never the only copy of something important.' },
      { t: 'Prove it', d: 'Kill a random server during traffic. If nobody notices, you are stateless.' },
    ],
    tryIt: ['Mode 1: Log in, then press “Add to cart” 3–4 times. See the 401s?', 'Mode 2 (sticky): log in, add items, then crash the server holding the session.', 'Mode 3 (shared store): repeat — what changes?'],
    terms: [
      { t: 'Session', d: 'Server-side record of who you are between requests, identified by a cookie.' },
      { t: 'JWT', d: 'A signed token carrying the user identity, so servers need no session lookup (but is harder to revoke).' },
      { t: '12-factor app', d: 'A set of guidelines (stateless processes, config in env, logs as streams) for cloud-friendly apps.' },
    ],
    use: ['Any app that will run more than one instance, including every autoscaled service.', 'Zero-downtime deploys: you can replace instances one at a time.'],
    watch: ['Local disk is not durable or shared — never store uploads there.', 'In-memory rate limits and counters are per-server, so the real limit becomes N× larger.', 'A shared session store is now critical infrastructure — make it redundant.'],
    code: { title: 'Express sessions in Redis instead of memory', lang: 'js', src: `import session from 'express-session';
import { RedisStore } from 'connect-redis';

app.use(session({
  store: new RedisStore({ client: redis }),   // shared by every server
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, secure: true, maxAge: 24 * 3600 * 1000 },
}));` },
    real: 'The “Twelve-Factor App” methodology (Heroku, 2011) made stateless processes a baseline rule for cloud apps, and Kubernetes assumes it: pods are disposable by design.',
    quiz: { q: 'You use sticky sessions with sessions held in server memory. What is the biggest weakness?', options: ['Cookies stop working', 'If that server dies or is replaced, its users lose their sessions', 'HTTPS stops working', 'The load balancer cannot do health checks'], answer: 1, why: 'The state lives on one machine. Losing the machine loses the sessions — and your autoscaler or deploys will do exactly that regularly.' },
  },
  {
    id: 'auto-scaling', n: 4, icon: '📈', title: 'Auto scaling',
    tagline: 'Let the fleet grow and shrink with demand.',
    analogy: 'A supermarket opens more checkout lanes when queues grow and closes them when the shop is quiet.',
    plain: [
      'Busy hours and quiet hours need very different numbers of servers.',
      'Auto scaling watches how busy the servers are, then adds or removes them by itself.',
      'A new server can take minutes to get ready, so before a sale you know about, you add servers early.',
    ],
    problem: "Traffic at lunchtime is ten times that at 3 a.m. A fleet sized for peak wastes money all night; one sized for average falls over at noon. Humans can't resize it fast enough.",
    idea: [
      "An **autoscaler** watches a metric (CPU, requests per instance, queue depth) and adds or removes instances to keep it near a **target** — for example “keep average CPU around 60%”. You set a **minimum** (always-on floor), a **maximum** (cost safety cap) and cool-downs so it doesn't flap.",
      "The catch is **lag**. The metric must cross the threshold, the scaler must notice, a new instance must provision and boot, and your app must warm up. That can take minutes — so a sudden spike can still drop requests before help arrives. Counter-measures: keep **headroom** (a lower target), scale **out fast and in slowly**, use **scheduled** scaling before known events, and use faster-booting containers.",
      "Pick the right signal: CPU for compute-bound web servers, requests-per-target for APIs, **queue depth** for workers. And remember that scaling your app 10× can crush whatever is *behind* it — the database, connection limits, third-party APIs.",
    ],
    steps: [
      { t: 'Observe', d: 'The autoscaler reads a metric every 15–60 seconds.' },
      { t: 'Decide', d: 'desired = ceil(current load ÷ (capacity per instance × target utilisation)), clamped to min/max.' },
      { t: 'Launch', d: 'New instances boot, pass health checks (lesson 15) and join the load balancer.' },
      { t: 'Cool down & scale in', d: 'When load falls, it removes instances gradually so a brief dip doesn’t cause thrashing.' },
    ],
    tryIt: ['Choose “Flash sale spike”, boot time 8: see requests dropped while servers start.', 'Lower the target to 40% — the dropped % falls but cost rises.', 'Compare against a fixed fleet: where does it fail, and where does it waste money?'],
    terms: [
      { t: 'Target tracking', d: 'Policy that adds/removes instances to hold a metric (e.g. 60% CPU) near a value.' },
      { t: 'Cool-down', d: 'Minimum time between scaling actions to avoid flapping.' },
      { t: 'Warm-up', d: 'Time a fresh instance needs before it can take full load (JIT, caches, connections).' },
    ],
    use: ['Spiky or daily-cycle traffic.', 'Cost control: pay for what runs.', 'Self-healing: an unhealthy instance is simply replaced.'],
    watch: ['Reactive scaling cannot fully protect against instant spikes — pre-scale for launches and sales.', 'Set a sane max, or a bug (or attack) can scale you into a giant bill.', 'Scaling the web tier without scaling DB connections just moves the bottleneck.'],
    code: { title: 'Kubernetes HorizontalPodAutoscaler', lang: 'yaml', src: `apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata: { name: api }
spec:
  scaleTargetRef: { apiVersion: apps/v1, kind: Deployment, name: api }
  minReplicas: 3
  maxReplicas: 30
  metrics:
    - type: Resource
      resource:
        name: cpu
        target: { type: Utilization, averageUtilization: 60 }
  behavior:
    scaleDown:
      stabilizationWindowSeconds: 300   # scale in slowly` },
    real: 'AWS Auto Scaling Groups, Google Managed Instance Groups and the Kubernetes HPA/KEDA all implement this loop. Streaming and ticketing platforms also pre-scale ahead of announced events.',
    quiz: { q: 'A flash sale starts at exactly 12:00 and new instances take 3 minutes to become ready. What is the best approach?', options: ['Rely on CPU-based autoscaling alone', 'Scale out on a schedule before 12:00 and keep headroom', 'Set the maximum to 1', 'Disable health checks so instances join faster'], answer: 1, why: 'Reactive scaling always lags the traffic. For predictable events, add capacity ahead of time and let autoscaling handle the remainder.' },
  },
  {
    id: 'cdn', n: 5, icon: '🌍', title: 'CDN',
    tagline: 'Serve content from a server near the user.',
    analogy: 'Buying milk at the corner shop. The dairy is far away, but the shop near you keeps some, so you do not travel to the dairy each time.',
    plain: [
      'Data takes time to travel, so a server on the other side of the world can feel slow.',
      'A CDN (content delivery network) keeps copies of files, such as pictures and videos, on computers near users.',
      'The first person in an area usually waits for the long trip. The people after them get the nearby copy.',
    ],
    problem: "Light in fibre covers roughly 200,000 km per second. A user in Tokyo reaching a server in Virginia pays ~200 ms round trip *before your code even runs* — for every image, script and video chunk. And your origin pays the bandwidth bill for each byte.",
    idea: [
      "A **Content Delivery Network (CDN)** is a global fleet of cache servers (**edges** or **PoPs**). Users are routed to the nearest one. On a **cache hit** the edge answers immediately from a few ms away. On a **miss** it fetches the file from your **origin**, stores it according to your `Cache-Control` headers, and serves the next user from cache.",
      "Benefits: lower latency, far less origin load and bandwidth, protection from traffic floods (the edge absorbs them), and TLS terminated close to the user. CDNs are ideal for static assets, images, video and downloads — and even for public API responses with short TTLs.",
      "The hard part is **freshness**. A long TTL gives a great hit ratio but stale content. The best practice is **fingerprinted filenames** (`app.3f9c1.js`): cache them for a year, and ship a new name when content changes. For HTML or APIs, use short TTLs or revalidation, and never cache per-user private data in a shared cache.",
    ],
    steps: [
      { t: 'DNS routes you to the nearest edge', d: 'Using anycast or geo-DNS, so “nearest” is network-wise, not just geographic.' },
      { t: 'Edge checks its cache', d: 'Hit → respond in a few ms. Miss → continue.' },
      { t: 'Edge pulls from origin', d: 'Often through a regional “shield” cache so the origin sees one request, not hundreds.' },
      { t: 'Edge stores and serves', d: 'Respecting TTL. Later users in the region get hits.' },
    ],
    tryIt: ['Click Tokyo twice with logo.png. Compare the first (MISS) and second (HIT).', 'Click “100 random users” and read the origin-load %.', 'Switch to /api/me: why can’t the CDN help?', 'Set TTL to 5 s and notice how fast entries expire.'],
    terms: [
      { t: 'Origin', d: 'Your real server (or object store) that holds the master copy.' },
      { t: 'TTL', d: 'Time-to-live: how long a cached copy may be reused without checking again.' },
      { t: 'Purge / invalidate', d: 'Telling the CDN to drop cached copies immediately.' },
    ],
    use: ['Static assets (JS, CSS, images, fonts), video and large downloads.', 'Globally distributed users.', 'Absorbing traffic spikes and DDoS.'],
    watch: ['Caching personalised responses can leak one user’s data to another — use `private`/`no-store` and mind `Vary`.', 'Purges are slow and costly at scale; prefer versioned URLs.', 'A low hit ratio means a CDN just adds a hop — check the dashboards.'],
    code: { title: 'Cache-Control recipes', lang: 'http', src: `# Fingerprinted asset (app.3f9c1.js): cache for a year, never revalidate
Cache-Control: public, max-age=31536000, immutable

# HTML shell: always revalidate so deploys show up immediately
Cache-Control: no-cache

# Personalised API response: never store in shared caches
Cache-Control: private, no-store

# Public API data that can be a little stale
Cache-Control: public, max-age=30, stale-while-revalidate=300` },
    real: 'Netflix places its own Open Connect cache boxes inside ISP networks; most sites use Cloudflare, Fastly, Akamai or CloudFront.',
    quiz: { q: 'You deployed a new logo but users still see the old one. What is the most robust long-term fix?', options: ['Ask users to hard-refresh', 'Purge the CDN after every deploy', 'Use versioned/fingerprinted file names so a change means a new URL', 'Set TTL to 0 for everything'], answer: 2, why: 'A new URL is a new cache entry everywhere — instantly and with no purge. You can then cache assets “forever” safely.' },
  },
  {
    id: 'redis-cache', n: 6, icon: '⚡', title: 'Redis cache',
    tagline: 'Remember expensive answers in memory.',
    analogy: 'A sticky note on your desk with the answers people ask for most, so you do not walk to the filing cabinet every time.',
    plain: [
      'Many people ask for the same thing. Looking it up in the database each time repeats slow work.',
      'A cache keeps recent answers in fast memory. Redis is a popular program that does this.',
      'The catch: when the real data changes, the note can be out of date, so you throw it away or give it an expiry time.',
    ],
    problem: "Your product page runs six SQL queries and burns 40 ms of database time. Yet 90% of views are for 1% of products. You are recomputing the same answers thousands of times per second, and the database is the bottleneck.",
    idea: [
      "**Redis** is an in-memory data store: reads take about a millisecond, and a single node serves tens of thousands of operations per second. Put it in front of the database and let it remember the answers to your most common questions.",
      "The standard pattern is **cache-aside**: the app asks Redis first; on a **hit** it returns immediately; on a **miss** it queries the database, stores the result in Redis with a **TTL**, and returns it. Because traffic is skewed, even a small cache gives a high **hit ratio** and removes most load from the database.",
      "The price is **consistency**. After you update the database, the cache may hold the old value. Mitigate by deleting the key on writes, using short TTLs, and accepting small staleness where it's harmless. Watch for the **cache stampede**: a hot key expires and thousands of requests miss at once — use jittered TTLs, request coalescing or locks. And design so the app still works (more slowly) if the cache is down.",
    ],
    steps: [
      { t: 'Read', d: 'GET key from Redis.' },
      { t: 'Hit → return', d: 'About 1 ms. The database never hears about it.' },
      { t: 'Miss → load and fill', d: 'Query the DB, SET the key with a TTL, return the data.' },
      { t: 'Write → invalidate', d: 'On update, write the DB then DEL the key (or update it) so readers don’t see old data for long.' },
    ],
    tryIt: ['Set capacity to 0, then 4, then 10 — watch the hit ratio and DB queries/sec.', 'Raise the popularity skew: a tiny cache becomes very effective.', 'Click a tile, press “Update in DB”, then read it again: STALE. Press Invalidate and read again.', 'Press “Flush cache” and watch the hit ratio crash — a cold start.'],
    terms: [
      { t: 'Hit ratio', d: 'Share of reads answered from cache. 90% means the DB sees 1 in 10 reads.' },
      { t: 'Eviction (LRU)', d: 'When full, drop the Least Recently Used entries to make room.' },
      { t: 'Cache stampede', d: 'Many requests miss the same hot key simultaneously and all hit the database.' },
    ],
    use: ['Read-heavy data that changes rarely: product pages, profiles, config, permissions.', 'Results of expensive computations or aggregations.', 'Rate limits, sessions, leaderboards (Redis data structures shine here).'],
    watch: ['“There are only two hard things: cache invalidation and naming things.” Decide your staleness budget up front.', 'Never treat the cache as the source of truth unless you configure persistence deliberately.', 'Cold starts and flushes can overload the database — warm caches or add jitter.'],
    code: { title: 'Cache-aside with TTL jitter', lang: 'js', src: `async function getProduct(id) {
  const key = 'product:' + id;
  const cached = await redis.get(key);
  if (cached) return JSON.parse(cached);              // hit

  const { rows } = await db.query('SELECT * FROM products WHERE id = $1', [id]);
  const ttl = 300 + Math.floor(Math.random() * 60);   // jitter avoids synchronized expiry
  await redis.set(key, JSON.stringify(rows[0]), 'EX', ttl);
  return rows[0];
}

async function updateProduct(id, patch) {
  await db.query('UPDATE products SET ... WHERE id = $1', [id]);
  await redis.del('product:' + id);                   // invalidate on write
}` },
    real: 'Twitter, GitHub, Instagram and countless others use Redis or Memcached as a read-through layer; Netflix built EVCache on Memcached for the same purpose.',
    quiz: { q: 'A very popular key expires and 5,000 simultaneous requests all miss and hit the database. What is this called?', options: ['Cache poisoning', 'Cache stampede (thundering herd)', 'Write-through failure', 'Cache eviction'], answer: 1, why: 'Fix it with jittered TTLs, locks so only one request rebuilds the value, or by refreshing hot keys before they expire.' },
  },
  {
    id: 'rate-limiting', n: 7, icon: '🛑', title: 'Rate limiting',
    tagline: 'Protect yourself from clients that ask too much.',
    analogy: 'A doorman who lets only a few people in each minute, so that one huge group cannot fill the room and shut everyone else out.',
    plain: [
      'One person or program can send thousands of requests and crowd out everyone else.',
      'Rate limiting sets a maximum, for example 5 login attempts a minute.',
      'Extra requests are quickly turned away with a “slow down, try again later” reply.',
    ],
    problem: "One buggy script — or one attacker — sends 10,000 requests per second to your login endpoint. Without limits they hog capacity from everyone else, brute-force passwords or run up your cloud bill.",
    idea: [
      "**Rate limiting** caps how many requests a client may make in a period. Over the limit, you reject quickly with **HTTP 429 Too Many Requests** and a `Retry-After` header, so well-behaved clients back off and abusive ones can't take your system down.",
      "Common algorithms: **Fixed window** (count per clock window — simple, but a client can send a full allowance at the end of one window and another at the start of the next, nearly doubling the limit). **Sliding window** (counts the last N seconds — accurate but uses more memory). **Token bucket** (tokens refill at a steady rate; each request spends one — allows short bursts while capping the average; the most widely used). **Leaky bucket** smooths output to a constant rate.",
      "Decide **who** you limit (API key, user ID, IP — beware shared IPs behind NAT) and **where** (edge or gateway first, then per-service). With many servers the counters must be shared, typically in Redis with atomic operations. Use different limits per endpoint: login and password reset deserve stricter ones.",
    ],
    steps: [
      { t: 'Identify the client', d: 'API key, user ID or IP address becomes the bucket key.' },
      { t: 'Check the counter or bucket', d: 'Atomically in Redis (INCR/EXPIRE or a Lua script) so concurrent servers agree.' },
      { t: 'Allow or reject', d: 'Within limit → proceed. Over → 429 + Retry-After.' },
      { t: 'Tell the client', d: 'Return X-RateLimit-* headers so SDKs can pace themselves.' },
    ],
    tryIt: ['Fixed window + “Edge attack”: look at “Peak burst accepted”.', 'Switch to Sliding window and repeat — the loophole closes.', 'Token bucket: click “Burst ×10”, then wait. Tokens refill gradually.', 'Try the Bot client: most of its traffic is rejected cheaply.'],
    terms: [
      { t: '429', d: 'The HTTP status meaning “slow down”.' },
      { t: 'Burst', d: 'A short spike above the average rate.' },
      { t: 'Throttling vs limiting', d: 'Limiting rejects; throttling delays/queues. Both protect capacity.' },
    ],
    use: ['Public and partner APIs, login/OTP endpoints, search, expensive reports.', 'Fairness between tenants in a multi-tenant system.', 'First line of defence against scraping and brute force.'],
    watch: ['Limiting by IP punishes offices and mobile carriers sharing an address.', 'Per-server in-memory counters give an N× larger effective limit.', 'Rate limiting is not a full DDoS defence — pair it with a CDN/WAF.'],
    code: { title: 'Fixed-window limiter with Redis', lang: 'js', src: `async function allow(userId, limit = 100, windowSec = 60) {
  const bucket = Math.floor(Date.now() / 1000 / windowSec);
  const key = 'rl:' + userId + ':' + bucket;
  const count = await redis.incr(key);              // atomic across all servers
  if (count === 1) await redis.expire(key, windowSec);
  return count <= limit;
}

app.use(async (req, res, next) => {
  if (await allow(req.user?.id ?? req.ip)) return next();
  res.set('Retry-After', '30').status(429).json({ error: 'rate_limited' });
});` },
    real: 'Stripe, GitHub, Twitter/X and Cloudflare all publish rate limits, return 429s and document back-off behaviour.',
    quiz: { q: 'Which algorithm lets clients burst briefly while still enforcing a long-run average rate?', options: ['Fixed window', 'Token bucket', 'No limit', 'Random rejection'], answer: 1, why: 'A token bucket can save up tokens (burst size = bucket capacity) and refills at a constant rate, which caps the average.' },
  },
  {
    id: 'queues', n: 8, icon: '📬', title: 'Queue + background jobs',
    tagline: "Don't make users wait for slow work.",
    analogy: 'Ordering coffee. You pay, get a number and step aside while it is made. The till does not wait for your coffee before serving the next person.',
    plain: [
      'Some jobs are slow, such as sending an email or shrinking a photo. Making the user wait for them is annoying.',
      'The server adds the job to a to-do list (the queue) and replies straight away.',
      'Other programs, called workers, take jobs from the list and try again if one fails.',
    ],
    problem: "Sign-up sends a welcome email, resizes an avatar and calls a CRM — four seconds. If the email provider is down, sign-up fails. And a marketing blast adds 50,000 sign-ups in a minute: your web servers choke.",
    idea: [
      "Split the work. The web request does the **essential** part (save the user) and drops a message on a **queue** describing the rest. Separate **worker** processes pull messages and do the slow or unreliable work in the background. The user gets an instant response.",
      "Queues give you **load levelling** (bursts pile up in the queue instead of overwhelming servers), **isolation** (a failing email provider doesn't break sign-up), **independent scaling** (add workers by queue depth) and **retries**.",
      "Rules of the road: most queues deliver **at-least-once**, so a job can run twice — make jobs **idempotent**. Retry with backoff, and after N failures move the message to a **dead-letter queue** for humans. Monitor queue depth and age of the oldest message. Don't queue work the user needs to see right now.",
    ],
    steps: [
      { t: 'Producer enqueues', d: 'The web request stores a small message (job type + IDs) and returns 202/201 immediately.' },
      { t: 'Queue stores durably', d: 'SQS, RabbitMQ, Redis-backed libraries, etc. hold the message until someone takes it.' },
      { t: 'Worker processes and acknowledges', d: 'If it crashes before the ack, the job reappears and is retried.' },
      { t: 'Failures retry, then dead-letter', d: 'Exponential backoff; poison jobs end up in the DLQ instead of looping forever.' },
    ],
    tryIt: ['Switch between Synchronous and Queue to see what the user waits for.', 'Set arrivals above worker capacity — watch the queue grow without bound; then add workers.', 'Enqueue a poison job: 3 retries, then dead-letter.', 'Crash a busy worker — the job comes back.'],
    terms: [
      { t: 'Idempotent', d: 'Safe to run more than once with the same result (e.g. “set status = sent”, not “send an email”).' },
      { t: 'Dead-letter queue', d: 'Holding area for messages that keep failing.' },
      { t: 'Backpressure', d: 'Signals (or limits) that stop producers when consumers can’t keep up.' },
    ],
    use: ['Emails, notifications, image/video processing, report generation, webhooks, billing runs.', 'Absorbing spikes (flash sales, imports).', 'Calling slow or flaky third-party APIs.'],
    watch: ['At-least-once means duplicates — use idempotency keys.', 'A growing queue is an alert-worthy symptom: you’re behind.', 'Ordering is usually not guaranteed (unless you choose FIFO/partitions).'],
    code: { title: 'BullMQ producer and worker', lang: 'js', src: `// web request (producer)
await emailQueue.add('welcome', { userId }, {
  attempts: 5,
  backoff: { type: 'exponential', delay: 2000 },
});
res.status(201).json({ ok: true });            // returns immediately

// separate process (worker)
new Worker('email', async (job) => {
  await sendWelcomeEmail(job.data.userId);     // must be safe to run twice
}, { connection: redis, concurrency: 10 });` },
    real: 'Shopify, GitHub and Uber run huge fleets of background workers (Sidekiq, Resque, Kafka consumers). SQS and RabbitMQ are common managed/OSS choices.',
    quiz: { q: 'A worker crashes after sending the email but before acknowledging the job, so the job runs again. What design property saves you from sending two emails?', options: ['Idempotent jobs', 'A bigger queue', 'Synchronous calls', 'Round-robin workers'], answer: 0, why: 'With at-least-once delivery duplicates are normal. Record that the email was sent (idempotency key) so the second run becomes a no-op.' },
  },
];
