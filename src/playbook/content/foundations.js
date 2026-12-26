const s = (t, d) => ({ t, d });

export const FOUNDATIONS = [
  {
    id: 'estimation', n: 41, cat: 'foundations', icon: '🧮', title: 'Back-of-the-envelope estimation',
    tagline: 'Two minutes of arithmetic that decide the whole design.',
    problem: "Someone says “design it for 50 million users”. Is that one server or a thousand? Do you need sharding, or is a single Postgres fine? Without rough numbers you are guessing, and you will build something ten times too big or ten times too small.",
    idea: [
      "Start from **daily active users** and turn them into **requests per second**. A day has 86,400 seconds, so round it to **100,000**. One million actions a day is about **10 per second**; one billion is about **10,000 per second**. Then multiply by a **peak factor** (2 to 5), because nobody uses your app evenly at 4 a.m.",
      "From requests per second, everything else follows. **Storage** = writes per day × size × days kept × copies. **Bandwidth** = requests per second × size. **Cache** = a rough 20% of the data read in one day, because a small part of the data gets most of the reads.",
      "Precision is worthless here. You only want the **order of magnitude**, because that is what changes the design: 100 requests per second is one machine, 10,000 needs a fleet and a cache, 1,000,000 needs sharding and a serious edge layer. Say your assumptions out loud and round hard.",
    ],
    steps: [
      s('Write down assumptions', 'Users per day, actions per user, read to write ratio, size of one item.'),
      s('Average to peak', 'Actions per day ÷ 100,000, then × 2 to 5 for the peak.'),
      s('Storage and bandwidth', 'Multiply by size, by days kept and by the number of copies.'),
      s('Turn numbers into decisions', 'Does one database fit? Is a cache needed? How many servers?'),
    ],
    tryIt: ['Set 1M users with 1 write each per day: only about 12 writes per second. One database is plenty.', 'Now set 200M users and a read ratio of 100: look at the peak reads and the verdict.', 'Change the item size from 1 KB to 1 MB (a photo): reads per second stay the same but storage explodes.', 'Compare 1 year and 5 years of retention.'],
    terms: [s('DAU', 'Daily active users. The usual starting number.'), s('QPS / RPS', 'Queries or requests per second.'), s('Powers of two', '2¹⁰ ≈ thousand (KB), 2²⁰ ≈ million (MB), 2³⁰ ≈ billion (GB), 2⁴⁰ ≈ trillion (TB).')],
    use: ['At the start of any design discussion or interview.', 'Before choosing a database or an instance size.', 'As a sanity check on a cloud bill.'],
    watch: ['Sizing for the average instead of the peak.', 'Mixing up bits and bytes: networks are sold in bits, storage in bytes (8× difference).', 'Forgetting replicas, indexes and backups, which easily triple the raw storage.'],
    code: { title: 'The whole estimate in a few lines', lang: 'js', src: `const DAY = 100_000;              // 86,400, rounded for mental maths

const dau = 50e6, writesPerUser = 2, readRatio = 50, bytes = 1_000;

const writeQps = (dau * writesPerUser) / DAY;       // 1,000 / s
const readQps  = writeQps * readRatio;              // 50,000 / s
const peakRead = readQps * 3;                       // 150,000 / s

const perDay  = dau * writesPerUser * bytes;        // 100 GB / day
const fiveYr  = perDay * 365 * 5 * 3;               // ~550 TB with 3 copies
const cache   = perDay * readRatio * 0.2;           // upper bound for hot data

// Decision: reads need a cache and replicas; storage needs sharding.` },
    real: 'Jeff Dean’s talks at Google made this habit famous: estimate several designs on paper, then build only the one whose numbers work.',
    quiz: { q: 'Your app gets 200 million writes per day. Roughly how many writes per second is that on average?', options: ['About 200', 'About 2,000', 'About 20,000', 'About 200,000'], answer: 1, why: '200,000,000 ÷ 100,000 seconds ≈ 2,000 per second. At a 3× peak you should plan for about 6,000.' },
  },
  {
    id: 'latency', n: 42, cat: 'foundations', icon: '🐢', title: 'Latency numbers & the slow tail',
    tagline: 'Know what is fast, what is slow, and why the slowest 1% hits everyone.',
    problem: "Each of your services answers in 10 ms “99% of the time”. Yet your home page, which calls 60 of them, feels slow to almost half of your visitors. The averages look great and the users are unhappy.",
    idea: [
      "Computers have a **speed ladder**. Reading from memory takes about 100 nanoseconds. Reading from an SSD takes roughly a thousand times longer. A round trip across the world is another thousand times slower again. Good designs keep the hot path on the fast steps and avoid **network round trips**, especially between continents.",
      "**Latency** is how long one request takes. **Throughput** is how many you finish per second. They are different: a bigger highway carries more cars, but each car still drives at the same speed. Batching often improves throughput while making individual latency worse.",
      "Never describe latency with an average. Use **percentiles**: p50 is the typical user, **p99** is the slowest 1 in 100. When one page calls many services in parallel, it waits for the **slowest** one. With 100 parallel calls that are each slow 1% of the time, **63% of pages** are slow. Tricks that help: fewer calls, strict timeouts, and **hedged requests**, which send a second copy if the first has not answered quickly.",
    ],
    steps: [
      s('Measure percentiles', 'Record histograms and look at p50, p95 and p99, never only the mean.'),
      s('Count the round trips', 'Each cross-region hop costs tens to hundreds of milliseconds and no code can remove it.'),
      s('Reduce the fan-out', 'Batch calls, cache results, or prepare the answer in advance.'),
      s('Cut the tail', 'Timeouts, hedged requests and returning partial results.'),
    ],
    tryIt: ['Set the fan-out to 1, then 100, with 1% slow calls: 1% of pages become 63%.', 'Turn on hedged requests and watch the slow pages almost vanish.', 'On the ladder, compare memory with a cross-continent round trip in “human time”.'],
    terms: [s('p99', '99% of requests are faster than this value.'), s('Fan-out', 'How many calls one request triggers.'), s('Hedged request', 'A backup copy of a request, sent after a short wait. Use the first answer that arrives.')],
    use: ['Setting latency targets.', 'Deciding what to cache and where to place servers.', 'Explaining why a page with many calls is slow.'],
    watch: ['Averages hide the tail completely.', 'You cannot average percentiles from several servers; merge the histograms instead.', 'Hedging adds load. Only hedge after about the p95 time, and only for operations that are safe to repeat.'],
    code: { title: 'A hedged request', lang: 'js', src: `// Send a backup only if the first copy is slower than usual (its p95).
async function hedged(call, p95ms) {
  const first = call();
  const timer = new Promise((r) => setTimeout(r, p95ms, 'slow'));
  if ((await Promise.race([first.then(() => 'ok'), timer])) === 'ok') return first;
  return Promise.any([first, call()]);   // whichever answers first wins
}

// About 5% extra traffic buys a much shorter tail.
const user = await hedged(() => fetchUser(42), 20);` },
    real: 'Google’s paper “The Tail at Scale” (Dean and Barroso, 2013) describes this fan-out effect and hedged requests. The ladder below uses rounded, commonly quoted values: real hardware varies, the ratios are what matter.',
    quiz: { q: 'A page makes 100 parallel calls. Each call is slow 1% of the time. What share of pages is slow?', options: ['1%', '10%', 'About 63%', '100%'], answer: 2, why: 'The page is fast only if all 100 calls are fast: 0.99¹⁰⁰ ≈ 37%. So about 63% of pages wait for at least one slow call.' },
  },
  {
    id: 'availability-math', n: 43, cat: 'foundations', icon: '➗', title: 'Availability in nines',
    tagline: 'How reliable is a chain of parts? Usually less than you hope.',
    problem: "Your load balancer, app, cache and database are each “99.9% available”. Management promises customers 99.9%. But a request needs all four at the same time, and the promise is already broken on paper.",
    idea: [
      "**Availability** is the share of time a system works. People count it in **nines**: 99.9% (“three nines”) allows about **8.8 hours** of downtime per year; 99.99% allows about **53 minutes**; 99.999% only about **5 minutes**. Each extra nine is roughly ten times harder.",
      "Parts **in series** (all of them are needed) **multiply**: four parts at 99.9% give 0.999⁴ = **99.6%**, about 35 hours per year. Every dependency you add makes the whole weaker.",
      "Parts **in parallel** (any one is enough) multiply their **failures**: two copies at 99% each give 1 − 0.01 × 0.01 = **99.99%**. This is why redundancy is so powerful. **Active-active** means all copies serve traffic; **active-passive** means a standby waits and takes over. But the maths assumes copies fail **independently**. Two copies in the same rack, with the same bad deploy, fail together.",
    ],
    steps: [
      s('List what each request needs', 'Every required part is in series.'),
      s('Multiply the series', 'Find the weakest link. Improving the others hardly helps.'),
      s('Add copies to weak links', 'In different zones, with automatic failover.'),
      s('Remove hard dependencies', 'If a part can fail without breaking the page, it no longer counts in the chain.'),
    ],
    tryIt: ['All parts at 99.9% with one copy each: the total is only about 99.6%.', 'Give the database two copies: see how much the total improves.', 'Drop the cache to 99% and compare one copy with two.', 'Raise “failures that hit all copies”: extra copies stop helping.'],
    terms: [s('Series', 'All parts are needed. Availabilities multiply.'), s('Parallel', 'One working copy is enough. Failure chances multiply.'), s('Fault tolerance', 'Users notice nothing when a part fails. Stronger, and more expensive, than high availability.')],
    use: ['Checking whether a promised uptime is even possible.', 'Finding the one part that deserves a second copy.'],
    watch: ['Correlated failures: a bad config push takes out every copy at once.', 'Failover itself takes time and can fail. Test it.', 'Planned maintenance counts as downtime for your users too.'],
    code: { title: 'Series and parallel', lang: 'js', src: `const series   = (...a) => a.reduce((x, y) => x * y, 1);
const parallel = (a, copies) => 1 - (1 - a) ** copies;

const total = series(
  parallel(0.999, 2),   // load balancer pair
  parallel(0.999, 3),   // app servers
  parallel(0.999, 2),   // database + standby
);
const downtimeHours = (1 - total) * 365 * 24;` },
    real: 'Amazon S3 is designed for 99.999999999% durability but offers a much lower availability target. Not losing data and being reachable right now are two different promises.',
    quiz: { q: 'A request needs an app (99.9%) and a database (99.9%). What is the best possible availability?', options: ['99.9%', 'About 99.8%', '99.99%', '99.95%'], answer: 1, why: 'They are in series, so multiply: 0.999 × 0.999 ≈ 0.998. A chain is always weaker than its weakest link.' },
  },
  {
    id: 'slo', n: 44, cat: 'foundations', icon: '🎯', title: 'SLA, SLO, SLI & error budgets',
    tagline: 'Decide how reliable is reliable enough, then spend the rest on shipping.',
    problem: "Developers want to release daily. Operations want no changes at all, because changes cause outages. Both are right, and every release becomes an argument.",
    idea: [
      "An **SLI** (indicator) is a measurement: “the share of requests that succeeded in under 300 ms”. An **SLO** (objective) is your internal target for it: “99.9% over 30 days”. An **SLA** (agreement) is a contract with customers, with a penalty if you miss it. Keep the SLA **looser** than the SLO, so you get a warning before you owe money.",
      "The clever part is the **error budget**: 100% minus the SLO. With 99.9% you may fail 0.1% of requests, about **43 minutes per 30 days**. If budget is left, ship fast and take risks. If it is used up, stop features and fix reliability. The argument becomes arithmetic.",
      "Alert on the **burn rate**, which is how fast you spend the budget. Burn rate 1 uses it up exactly at the end of the month. Burn rate 14 uses it up in about two days, so somebody should be woken up. A slow burn only needs a ticket.",
    ],
    steps: [
      s('Pick SLIs users feel', 'Success rate, speed, freshness. Not CPU usage.'),
      s('Set an SLO with the business', 'Not 100%: it is impossible, and nobody would notice the difference.'),
      s('Track the budget', 'Show the remaining budget on a dashboard everybody sees.'),
      s('Act on it', 'Agree in advance what happens when the budget is gone.'),
    ],
    tryIt: ['SLO 99.9% with 0.05% errors: half the budget is used by the end of the month. Healthy.', 'Raise the errors to 2%: the budget is gone in a day and a half, and the pager rings.', 'Raise the SLO to 99.99% with the same errors and see what one extra nine costs.'],
    terms: [s('SLI', 'What you measure.'), s('SLO', 'The target you set yourself.'), s('SLA', 'The promise to customers, with consequences.')],
    use: ['Any service that other people depend on.', 'Ending arguments about speed versus stability.', 'Making alerts meaningful.'],
    watch: ['Too many SLOs: two or three per service are enough.', 'Targets copied from others instead of from what your users need.', 'An error budget without agreed consequences is just a chart.'],
    code: { title: 'Burn-rate alerts (Prometheus style)', lang: 'yaml', src: `# SLO: 99.9% of requests succeed over 30 days  → budget = 0.001
groups:
- name: checkout-slo
  rules:
  - alert: FastBurn            # 2% of the monthly budget gone in 1 hour
    expr: job:errors:ratio_rate1h > (14.4 * 0.001)
    labels: { severity: page }
  - alert: SlowBurn            # on track to miss the month
    expr: job:errors:ratio_rate3d > (1 * 0.001)
    labels: { severity: ticket }` },
    real: 'The idea comes from Google’s Site Reliability Engineering books, which are free to read online. The 14.4 burn-rate threshold above is the example from their workbook.',
    quiz: { q: 'Your 30-day error budget is already used up on day 12. What should happen?', options: ['Lower the SLO quietly', 'Nothing, it resets next month', 'Pause risky releases and work on reliability', 'Refund every customer'], answer: 2, why: 'That is the deal behind an error budget: while it lasts, ship freely; when it is gone, reliability comes first.' },
  },
  {
    id: 'tcp-udp-http', n: 45, cat: 'foundations', icon: '📦', title: 'TCP, UDP & HTTP/1.1, 2, 3',
    tagline: 'What really happens on the wire, and why HTTP keeps changing.',
    problem: "Your site is quick on office Wi-Fi and painful on a train. The server is fine. The difference is round trips and lost packets, and how the protocol reacts to them.",
    idea: [
      "Network courses teach seven **OSI layers**; in practice you need three. **Network** (IP) delivers packets to an address. **Transport** (TCP or UDP) delivers them to a program. **Application** (HTTP, DNS) gives them meaning.",
      "**TCP** makes a connection first (a handshake, one round trip), then guarantees that bytes arrive complete and in order, resending what is lost. **UDP** just sends: no handshake, no order, no guarantee. That suits calls, games and DNS, where a late packet is useless anyway.",
      "**HTTP/1.1** handles one request at a time per connection, so browsers open about six. **HTTP/2** sends many requests over one TCP connection. That is great, until one packet is lost: TCP holds back **everything** behind it (**head-of-line blocking**). **HTTP/3** runs on **QUIC**, built on UDP: each request is its own stream, so a lost packet delays only that one. It also joins the connection and encryption handshakes, which saves a round trip.",
    ],
    steps: [
      s('Look up the name', 'DNS turns the host name into an IP address.'),
      s('Connect and encrypt', 'TCP + TLS 1.3 takes two round trips. QUIC takes one.'),
      s('Request and response', 'Sending starts slowly and speeds up while no packets are lost.'),
      s('Recover from loss', 'TCP waits for the missing piece. QUIC lets other streams continue.'),
    ],
    tryIt: ['0% loss, 24 files: HTTP/1.1 needs several waves; HTTP/2 and 3 share one connection.', 'Set the loss to 5% and compare HTTP/2 with HTTP/3: in HTTP/2 many files wait for one lost packet.', 'Raise the round trip to 200 ms (another continent): everything is slower, however fast the server is.'],
    terms: [s('RTT', 'Round-trip time: there and back again.'), s('Head-of-line blocking', 'One stuck item holds up everything behind it.'), s('Multiplexing', 'Many requests at the same time over one connection.')],
    use: ['TCP: web, databases, files, anything that must be complete.', 'UDP: voice, video calls, games, DNS.', 'HTTP/2 and 3 at your CDN or load balancer, often just a switch.'],
    watch: ['Some company networks block UDP, so HTTP/3 must be able to fall back to HTTP/2.', 'Splitting files over many domains helped HTTP/1.1 but hurts HTTP/2.', 'Reuse connections: a new handshake for each call is a very common hidden cost.'],
    code: { title: 'See the round trips yourself', lang: 'bash', src: `# Where does the time go?
curl -so /dev/null https://example.com -w '
dns      %{time_namelookup}s
tcp      %{time_connect}s
tls      %{time_appconnect}s
1st byte %{time_starttransfer}s
total    %{time_total}s
protocol HTTP/%{http_version}\\n'

# nginx: switch on HTTP/2 and HTTP/3
# listen 443 ssl;  listen 443 quic reuseport;  http2 on;
# add_header Alt-Svc 'h3=":443"; ma=86400';` },
    real: 'HTTP/3 was published as RFC 9114 in 2022 and grew out of Google’s QUIC experiments. Large CDNs and all the major browsers support it.',
    quiz: { q: 'Why can HTTP/3 be faster than HTTP/2 on a bad mobile network?', options: ['It compresses images better', 'A lost packet only delays its own stream', 'It never loses packets', 'It skips encryption'], answer: 1, why: 'HTTP/2 shares one TCP connection, which delivers strictly in order. QUIC streams are independent, so the other files keep arriving.' },
  },
  {
    id: 'proxies', n: 46, cat: 'foundations', icon: '🕶️', title: 'Proxies: forward, reverse, L4 & L7',
    tagline: 'The middlemen in front of clients, and in front of servers.',
    problem: "Your app server handles TLS, serves images, compresses pages and is directly visible on the internet. It is busy with everything except your business logic, and you cannot replace it without users noticing.",
    idea: [
      "A **proxy** is a program in the middle that passes requests on. A **forward proxy** stands in front of **clients** and acts for them: a company filter, or a VPN. The website sees the proxy, not the person. A **reverse proxy** stands in front of **servers** and acts for them. The visitor sees one address and has no idea what is behind it.",
      "Nearly every website uses a reverse proxy such as nginx, HAProxy, Envoy or a CDN. It does the shared chores once: **TLS**, compression, caching, rate limits and sending traffic to healthy servers. It is useful even with **one** server.",
      "The **layer** says how much it understands. A **Layer 4** proxy sees only IP addresses and ports. It forwards connections blindly, which is very fast and works for any protocol. A **Layer 7** proxy reads the HTTP request, so it can send `/api` and `/images` to different places, look at cookies, cache and retry. It costs more CPU, and must decrypt the traffic first.",
    ],
    steps: [
      s('The client connects', 'It reaches the public address of the proxy.'),
      s('The proxy decides', 'L4: by address and port. L7: by host, path, headers or cookies.'),
      s('It forwards to a server', 'Usually over a connection that is already open.'),
      s('The answer returns', 'It may be compressed or cached on the way back.'),
    ],
    tryIt: ['Layer 4, then send each request type: every server gets everything, whatever the path.', 'Switch to Layer 7: images, API calls and pages go to their own servers.', 'With Layer 7, send /logo.png twice: the second answer comes from the cache.', 'Try the forward proxy: now it is the client that is hidden.'],
    terms: [s('TLS termination', 'Decrypting at the proxy, so servers behind it do not have to.'), s('X-Forwarded-For', 'The header that carries the real client address. Trust it only from your own proxy.'), s('Upstream', 'The server behind the proxy.')],
    use: ['Reverse proxy: in front of practically every web app.', 'L4: databases, game servers, huge traffic with simple rules.', 'L7: routing by path, gradual releases, caching.'],
    watch: ['The proxy can become the single point of failure. Run at least two.', 'Behind a proxy your app sees the proxy’s IP. Logs and rate limits need the forwarded one.', 'WebSockets and long uploads need longer timeouts.'],
    code: { title: 'nginx as a reverse proxy', lang: 'nginx', src: `upstream api { server 10.0.1.10:3000; server 10.0.1.11:3000; keepalive 32; }

server {
  listen 443 ssl;                       # TLS ends here
  http2 on;
  gzip on;

  location /images/ { root /var/www; expires 30d; }

  location /api/ {
    proxy_pass http://api;
    proxy_http_version 1.1;
    proxy_set_header Connection "";     # reuse upstream connections
    proxy_set_header X-Forwarded-For $remote_addr;
    proxy_next_upstream error timeout;  # try the other server
  }
}` },
    real: 'Big sites use both layers: a fast L4 balancer (Meta’s Katran is an open-source example) spreads connections over many L7 proxies, which then route by URL.',
    quiz: { q: 'You want /checkout to go to the new servers and all other pages to the old ones. What do you need?', options: ['A forward proxy', 'A Layer 4 load balancer', 'A Layer 7 reverse proxy', 'A bigger server'], answer: 2, why: 'Only a Layer 7 proxy can read the URL path. Layer 4 sees just IP addresses and ports.' },
  },
  {
    id: 'api-styles', n: 47, cat: 'foundations', icon: '🔀', title: 'REST vs GraphQL vs gRPC',
    tagline: 'Three ways for programs to talk. Pick by who is calling.',
    problem: "Your mobile screen shows a user, their posts and the comment counts. With your REST API that is twelve calls, most of the data is thrown away, and on a slow phone network it takes seconds.",
    idea: [
      "**REST** models your system as **resources** with URLs and standard verbs: `GET /users/42`. Everybody knows it, browsers and CDNs can cache it, and any tool can call it. The weak spots are **over-fetching** (you get 30 fields and need 3) and **under-fetching** (you need several calls for one screen).",
      "**GraphQL** has one endpoint, and the **client says exactly what it wants**, however deeply nested, and gets it in one trip. Wonderful for apps with many different screens. The cost moves to the server: caching is harder, one query can become hundreds of database reads (**N+1**), and you must limit how expensive a query may be.",
      "**gRPC** calls a remote function as if it were local. Messages are **binary** (Protocol Buffers) with a strict schema, sent over HTTP/2, with streaming in both directions. It is small, fast and typed, so it is ideal **between your own services**. Browsers cannot speak it directly, and you cannot read the traffic by eye.",
    ],
    steps: [
      s('Ask who calls it', 'The public, your own apps, or your own services?'),
      s('Design the contract first', 'OpenAPI, a GraphQL schema or .proto files.'),
      s('Plan for change', 'Only add optional fields. Never reuse or rename old ones.'),
      s('Protect it', 'Pagination, timeouts, limits, and idempotency for writes.'),
    ],
    tryIt: ['10 posts over REST: count the calls and the wasted bytes.', 'Switch to GraphQL: one call and no waste.', 'Set the round trip to 1 ms (inside a data centre): now the number of calls hardly matters, and gRPC wins on size.', 'Turn on “REST with a tailored endpoint”: a small BFF fixes the problem without GraphQL.'],
    terms: [s('Over-fetching', 'Receiving fields you never use.'), s('N+1', 'One query for a list, then one more for every item in it.'), s('Protocol Buffers', 'A compact binary format generated from a typed schema.')],
    use: ['REST: public APIs and simple CRUD. The safe default.', 'GraphQL: many clients that need different shapes of the same data.', 'gRPC: service to service, low latency, streaming.'],
    watch: ['REST: verbs in URLs, and always answering 200 even for errors.', 'GraphQL: unlimited query depth is an open door for overload.', 'gRPC: long-lived connections defeat simple L4 load balancing; use an L7 balancer or client-side balancing.'],
    code: { title: 'The same question, three ways', lang: 'text', src: `# REST: several resources, several calls
GET /users/42
GET /users/42/posts?limit=10
GET /posts/981/comments/count        # ... once per post

# GraphQL: one call, exact fields
POST /graphql
{ user(id: 42) { name  posts(first: 10) { title  commentCount } } }

# gRPC: a typed function
service Profiles { rpc GetProfile(ProfileRequest) returns (Profile); }
message ProfileRequest { int64 user_id = 1;  int32 posts = 2; }` },
    real: 'A common mix: REST for partners, GraphQL for the company’s own apps, gRPC between services. Facebook created GraphQL for its mobile apps, and gRPC came out of Google’s internal RPC system.',
    quiz: { q: 'Two of your own backend services exchange millions of small messages per minute. Which fits best?', options: ['gRPC', 'GraphQL', 'REST with XML', 'A shared spreadsheet'], answer: 0, why: 'Both ends are yours, so a strict schema is easy, and small binary messages over one HTTP/2 connection are very efficient.' },
  },
];
