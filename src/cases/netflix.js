/* Netflix case study chapters (see src/components/CaseChapters.jsx for the shape).
   Evidence: "reported" = widely published public knowledge, not re-verified here; "general" = standard practice;
   "model" = a simplification used by the simulator. */
const BASE = { viewers: 300_000, api: 60, cache: 12, db: 30, cdn: 15 };

export const NETFLIX = {
  key: 'nf',
  accent: '#e50914',
  playgroundId: 'playground',
  more: [['ck-problem', '🔢 Real numbers'], ['ck-lab', '🌍 Region lab'], ['ck-publish', '🎞️ Publishing'], ['ck-delivery', '📡 Delivery'], ['ck-state', '🗄️ Data labs'], ['ck-parts', '🧩 Under the hood'], ['ck-story', '🕰️ Real timeline'], ['ck-failures', '🧯 Real outages'], ['ck-maths', '🧮 Maths'], ['ck-quiz', '🎯 Quiz']],

  problem: {
    title: 'Play a video for hundreds of millions of people',
    intro: 'Two very different jobs hide behind one Play button: a small, smart conversation (who are you, what can you watch) and a huge, dumb firehose (the video bytes).',
    promises: [
      { icon: '▶️', t: 'Starts fast', d: 'Viewers give up if the picture takes more than a few seconds to appear.' },
      { icon: '📺', t: 'Never stops to buffer', d: 'Quality should drop gracefully on a bad network rather than freezing the picture.' },
      { icon: '🧭', t: 'Feels personal', d: 'Rows, artwork and search must load instantly and differ for every household.' },
      { icon: '🌍', t: 'Works everywhere', d: 'TVs, phones, browsers and consoles on every kind of network, all at the same time.' },
    ],
    numbers: [
      { big: '2 Mbps', label: 'average stream per viewer in this simulator', level: 'model' },
      { big: '0.02', label: 'browse/search requests per second per viewer', level: 'model' },
      { big: '200 Gbps', label: 'what one CDN appliance can push in the model', level: 'model' },
      { big: 'Hundreds of millions', label: 'of members around the world', level: 'reported' },
    ],
    note: 'Real figures change every year. The simulator uses round numbers so that cause and effect are easy to see.',
  },

  story: [
    { icon: '🏠', title: 'One server', load: 'A few thousand viewers', level: 'general', broke: 'Everything (website, video files, database) runs on one machine. Fine for a demo, but one busy evening makes the picture stutter and any crash takes the whole service down.', fix: 'Nothing yet. This is the right design at this size.', cost: 'Cheap and simple, but it is a single point of failure and has a hard ceiling.' },
    { icon: '⚖️', title: 'Add servers behind a load balancer', load: 'Tens of thousands', level: 'general', broke: 'One API server is saturated by browsing and search requests.', fix: 'Run several identical, stateless API servers behind a load balancer so any of them can answer any request.', cost: 'You now need health checks and deployment tooling, and sessions can no longer live in one server\'s memory.' },
    { icon: '🚀', title: 'Cache the hot data', load: 'Hundreds of thousands', level: 'general', broke: 'The database melts: millions of people ask for the same popular titles and artwork.', fix: 'Put an in-memory cache (Netflix uses an EVCache layer built on memcached) in front of the database so most reads never reach it.', cost: 'Cached data can be slightly stale, and a cold or lost cache sends a stampede to the database.' },
    { icon: '🌍', title: 'Move the video to a CDN', load: 'Millions', level: 'reported', broke: 'Video bytes dwarf everything else. Serving them from a central origin saturates the network and makes far-away viewers buffer.', fix: 'Copy titles to servers close to viewers. Netflix built its own CDN, Open Connect, and places appliances inside internet providers\' networks, filling them during quiet hours.', cost: 'You must predict what to pre-position, and run hardware in hundreds of places you do not own.' },
    { icon: '☁️', title: 'Split the control plane from the data plane', load: 'Global', level: 'reported', broke: 'Running your own data centres for the "who are you and what can you watch" work limits how fast you can grow, and a single data-centre failure is an outage.', fix: 'The small, smart control plane (sign-in, browse, play requests) runs on the cloud across several regions. The data plane (video bytes) flows from the CDN straight to the viewer.', cost: 'Dozens of services must now find each other and fail gracefully, which is why timeouts, circuit breakers and chaos testing became part of the culture.' },
  ],

  choices: [
    { icon: '🎞️', need: 'Delivering video', pick: 'A purpose-built CDN (Open Connect)', why: 'Video is a huge, predictable, read-only workload, which is ideal for caches placed inside the access network.', instead: ['Generic third-party CDN', 'Central origin only'], trade: 'You build and operate hardware and relationships with providers worldwide.', level: 'reported' },
    { icon: '📶', need: 'Bad networks', pick: 'Adaptive bitrate streaming', why: 'Each title is encoded into a ladder of resolutions and bitrates in small chunks. The player picks the best rung every few seconds.', instead: ['One fixed-quality file', 'Download first, then play'], trade: 'Every title is stored many times and encoding costs real compute.', level: 'general' },
    { icon: '🧠', need: 'Hot reads', pick: 'In-memory caching in front of the data stores', why: 'Browse pages are read thousands of times for every write, so serving them from memory removes most of the database load.', instead: ['Bigger database', 'No cache'], trade: 'Stale data and a thundering herd when the cache is cold.', level: 'reported' },
    { icon: '🗄️', need: 'Huge, always-on data', pick: 'Distributed NoSQL stores such as Cassandra', why: 'Viewing history and similar data must stay writable in several regions at once, with no single primary to fail.', instead: ['One big relational database', 'Manual sharding'], trade: 'Weaker consistency and less flexible queries.', level: 'reported' },
    { icon: '🛡️', need: 'Calling many services', pick: 'Timeouts, fallbacks and circuit breakers', why: 'A single page makes calls to many services. If one is slow, callers must give up quickly and show something simpler instead of piling up.', instead: ['Wait until it answers', 'Retry without limits'], trade: 'More code paths to build and test, including the degraded ones.', level: 'reported' },
    { icon: '💥', need: 'Proving resilience', pick: 'Chaos engineering (Chaos Monkey and friends)', why: 'Randomly killing instances in production makes sure redundancy is real and that engineers design for failure from day one.', instead: ['Hope', 'Occasional disaster drills only'], trade: 'Requires a culture and tooling that tolerate controlled breakage.', level: 'reported' },
  ],

  stores: [
    { data: 'Account, billing, catalogue metadata', store: 'Relational and key-value stores', why: 'Strong rules and structured queries matter more than raw volume.', level: 'general' },
    { data: 'Viewing history, bookmarks ("resume at 31:20")', store: 'Wide-column NoSQL, replicated across regions', why: 'Enormous write volume, simple lookups by member, must keep working if a region fails.', level: 'reported' },
    { data: 'Home-page rows, artwork URLs, recommendations', store: 'In-memory cache fed by offline computation', why: 'Computed ahead of time, then read very often with very low latency.', level: 'reported' },
    { data: 'Video files and their encodings', store: 'Object storage, then copied out to CDN appliances', why: 'Written once, read millions of times, so the bytes should sit next to viewers.', level: 'general' },
    { data: 'Logs, plays and quality events', store: 'Streaming pipeline into a data lake', why: 'Used for analytics, A/B tests and recommendations rather than live requests.', level: 'general' },
  ],

  drills: [
    { id: 'nocdn', icon: '📡', title: 'Launch night with no CDN', story: 'A big premiere starts and every viewer streams straight from the origin.', watch: 'Video success collapses while the API stays healthy. Two different paths fail differently.', set: { viewers: 300_000, api: 60, cache: 12, db: 30, cdn: 0 }, lesson: 'The origin cannot push that many gigabits. Video needs capacity near viewers, not a bigger central server.', fix: { label: 'Add CDN capacity', set: { viewers: 300_000, api: 60, cache: 12, db: 30, cdn: 15 }, lesson: 'With appliances serving most bytes, the origin only handles the small share of cache misses.' } },
    { id: 'edge', icon: '📉', title: 'The edge runs out of room', story: 'Two million people press play. The CDN is a little too small for the crowd.', watch: 'The CDN becomes the bottleneck and viewers start to buffer, even though everything else is healthy.', set: { viewers: 2_000_000, api: 150, cache: 25, db: 10, cdn: 18 }, lesson: 'A system is only as fast as its most loaded part. Spare capacity elsewhere does not help.', fix: { label: 'Provision more edge', set: { viewers: 2_000_000, api: 150, cache: 25, db: 10, cdn: 25 }, lesson: 'Headroom at the edge, planned before the premiere, is what keeps the picture smooth.' } },
    { id: 'coldcache', icon: '🧊', title: 'The cache is too small', story: 'Traffic is huge but the cache layer is tiny, so almost every browse request reaches the database.', watch: 'Database load explodes and the success rate falls.', set: { viewers: 2_000_000, api: 150, cache: 1, db: 5, cdn: 60 }, lesson: 'The database was sized assuming the cache absorbs most reads. Remove the cache and the assumption breaks.', fix: { label: 'Add cache nodes', set: { viewers: 2_000_000, api: 150, cache: 25, db: 5, cdn: 60 }, lesson: 'A well-sized cache lets a small database serve a huge audience.' } },
    { id: 'api', icon: '🧯', title: 'Too few API servers', story: 'A traffic spike arrives while only two API servers are running.', watch: 'Requests are dropped at the API tier and the success rate falls to a third.', set: { viewers: 300_000, api: 2, cache: 8, db: 10, cdn: 15 }, lesson: 'Stateless servers are easy to add. The risk is not adding them in time.', fix: { label: 'Scale the API tier', set: BASE, lesson: 'This is what auto scaling is for: add servers when load rises, remove them when it falls.' } },
  ],

  failures: [
    { part: 'One API server dies', see: 'Nothing, or one retried request', guard: 'Many stateless servers behind a load balancer with health checks', back: 'The load balancer stops routing to it and a replacement starts.' },
    { part: 'A downstream service is slow', see: 'A simpler page, such as rows without personalisation', guard: 'Timeouts, circuit breakers and fallbacks', back: 'The breaker closes again once the service recovers.' },
    { part: 'Cache nodes are lost', see: 'Slower pages for a while', guard: 'Replicated cache and a database sized for the cold case', back: 'The cache refills as requests arrive.' },
    { part: 'A CDN appliance fails', see: 'Nothing: the player switches to another source', guard: 'Several appliances per site, and the player can fall back to other servers', back: 'The steering service stops sending clients to it.' },
    { part: 'A cloud region goes down', see: 'A short blip while traffic moves', guard: 'Several regions run at once; traffic can be shifted away from one', back: 'Regional failover and, later, a controlled return.' },
  ],

  incident: {
    title: 'Christmas Eve 2012',
    story: 'A failure in a regional load-balancing service of the cloud provider Netflix used at the time left some members unable to stream on one of the busiest nights of the year. Netflix published a post-mortem and described the lessons in its engineering blog.',
    lesson: 'A dependency you do not control can fail even if your own servers are fine. Netflix\'s answer was to run in more than one region and to rehearse moving traffic between them, which is why regional failover drills are practised today.',
  },

  cost: {
    intro: 'Video is by far the biggest bill. These are the levers, in rough order of importance.',
    levers: [
      { icon: '🌍', t: 'Serve from inside ISP networks', d: 'Each byte delivered from a nearby appliance avoids paying to haul it across the internet.', saves: 'Most of the delivery bill, and the origin shrinks to a trickle.', trade: 'Hardware to buy, ship and operate in many places.' },
      { icon: '🗜️', t: 'Encode smarter', d: 'Tailor the encoding ladder to each title (a cartoon compresses far better than a car chase) instead of using one ladder for all.', saves: 'A large share of bandwidth for the same picture quality.', trade: 'More encoding compute, up front.' },
      { icon: '🌙', t: 'Fill caches at quiet hours', d: 'Copy new and popular titles to appliances overnight, when the network is idle, instead of in the evening peak.', saves: 'Peak transit capacity.', trade: 'Needs good predictions of what people will watch.' },
      { icon: '📈', t: 'Auto scale the API tier', d: 'Follow the daily curve instead of running peak capacity all day.', saves: 'A large share of compute off-peak.', trade: 'Needs fast, trustworthy scaling and warm-up time.' },
      { icon: '🧠', t: 'Cache aggressively', d: 'Every read answered from memory is a database query you did not pay for.', saves: 'Database nodes, which are the costly ones.', trade: 'Stale data and cache-stampede risk.' },
      { icon: '🧮', t: 'Reserve the steady base', d: 'Commit to the baseline you always use at a discount, and rent the spikes on demand.', saves: 'A meaningful share of cloud cost.', trade: 'Locks you in if usage drops.' },
    ],
    note: 'The simulator shows hourly cost for the servers you choose. Try cutting a tier: the bill falls, then the success rate does.',
  },

  design: [
    { t: 'Clarify what must be true', d: 'Start fast, no buffering, personal home page, works on every device. Ask what happens if recommendations are down (answer: show a default row).' },
    { t: 'Estimate the load', d: 'Concurrent viewers x bitrate gives the bandwidth. Concurrent viewers x requests gives API traffic. The first dwarfs the second, so design the video path first.' },
    { t: 'Separate the two paths', d: 'Control plane (small, smart, cloud) and data plane (huge, simple, CDN). Treat them as different systems with different failure modes.' },
    { t: 'Choose where data lives', d: 'Cache for hot reads, replicated NoSQL for history, object storage for video. Say why each fits its access pattern.' },
    { t: 'Plan for failure', d: 'Timeouts, fallbacks, several regions, CDN failover. Describe what the user sees when each piece breaks.' },
    { t: 'Talk about cost and trade-offs', d: 'Where the money goes (delivery) and what you would give up to save it (quality, freshness, simplicity).' },
  ],

  sourcesNote: 'These chapters summarise public knowledge from memory and were not re-verified against the originals. Check the primary sources before quoting a figure or a date.',
  sources: [
    { name: 'Netflix Technology Blog', url: 'https://netflixtechblog.com/' },
    { name: 'Netflix Open Connect', url: 'https://openconnect.netflix.com/' },
  ],
};
