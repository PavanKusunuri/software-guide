export default {
  reqs: {
    fn: [
      '**Browse** a personalised catalogue.',
      '**Press play** and start watching within a couple of seconds.',
      '**Keep playing** through network changes, on thousands of device types.',
      '**Resume anywhere**: remember position and profiles across devices.',
    ],
    nfn: [
      '**Video delivery must be separate from the application**: it is the bulk of the traffic.',
      '**Failure of one backend service must not stop playback.**',
      '**Evening peaks** are enormous and predictable.',
      '**Cost of bandwidth** is a major concern, shared with internet providers.',
    ],
    est: {
      title: 'Peak streaming bandwidth (worked example)',
      note: 'Assumptions are invented for practice. They are not Netflix figures.',
      rows: [
        ['Concurrent streams at peak', '10 million', 'Assumption.'],
        ['Average bitrate', '5 Mbps', 'Assumption: a mix of HD and lower qualities.'],
        ['Peak bandwidth', '10M × 5 Mbps = 50 Tbps', 'Cannot come from a few data centres. The video must be near viewers.'],
        ['Catalogue size', 'thousands of titles', 'Small compared with the audience, so **popular content is highly cacheable**.'],
        ['Fraction that must reach the origin', 'as close to 0% as possible', 'Every byte served at the edge is a byte not crossing the internet’s backbone.'],
        ['API calls vs video bytes', 'API: kilobytes · video: gigabytes', 'Treat them as two different systems: a **control plane** and a **data plane**.'],
      ],
    },
  },

  components: [
    { icon: '📺', n: 'Client apps', what: 'Apps for TVs, phones, browsers and consoles. Each runs a player.', why: 'The player picks quality and recovers from errors; there are thousands of device models to support.', build: 'Use a shared playback core plus device-specific wrappers. Report **start-up time, rebuffering and errors** back to the server so you can tune.', scale: 'Devices differ in codecs and memory, so the server often needs per-device decisions (which formats to offer).' },
    { icon: '🚪', n: 'API gateway (edge service)', what: 'The single entry for client requests. Netflix open-sourced one named **Zuul**.', why: 'Handles authentication, routing, throttling and dynamic filters in one place, so the many backend services stay simple.', build: 'Run stateless gateway instances behind a load balancer. Route by path to backend services, add timeouts, and attach request IDs for tracing.', scale: 'Because every request passes through it, it must be non-blocking and highly available. Use canary releases for its own changes.' },
    { icon: '🧭', n: 'Service discovery (registry)', what: 'A directory of which instances of each service are running and where. Netflix’s open-source one is **Eureka**.', why: 'In the cloud, instances come and go constantly, so you cannot hard-code addresses.', build: 'Each instance registers on start and sends heartbeats. Callers look up healthy instances and cache the list locally.', scale: 'Reports describe Eureka as favouring availability over strict consistency: a slightly stale list is better than no list.' },
    { icon: '🧱', n: 'Microservices', what: 'Many small services, each owning one job: accounts, catalogue, recommendations, playback authorisation, billing.', why: 'Teams ship independently and each service scales on its own. A failure is limited to one capability.', build: 'Split by **business capability**, not by technical layer. Give each service its own data store and a clear API. Start with fewer, bigger services and divide when a boundary proves real.', scale: 'Many network calls mean many ways to fail. You need timeouts, retries with backoff, tracing and strong monitoring from day one.' },
    { icon: '🛡️', n: 'Resilience layer: circuit breaker, fallback, bulkhead', what: 'Code around every remote call that limits the damage of a slow or failing dependency. Netflix’s **Hystrix** popularised it (now in maintenance mode; newer libraries replace it).', why: 'One slow service can tie up every thread of its callers and cascade into an outage.', build: 'Wrap calls with a **timeout**; open the **circuit breaker** after repeated failures so calls fail fast; return a **fallback** (generic recommendations instead of personalised); isolate resources with **bulkheads** so one dependency cannot starve the rest.', scale: 'Test failure on purpose. Netflix is known for chaos engineering: deliberately killing instances in production to prove the system tolerates it.' },
    { icon: '⚡', n: 'Distributed cache (EVCache)', what: 'An in-memory cache shared by many service instances. Netflix’s open-source one, **EVCache**, is built on memcached.', why: 'Reading from memory takes microseconds; the database takes milliseconds and has limited capacity.', build: 'Cache read-heavy, rarely changing data (profiles, catalogue metadata, personalised rows). Replicate across zones so losing one does not empty the cache.', scale: 'Beware the **thundering herd**: when a popular key expires, thousands of requests hit the database at once. Use jittered expiry and request coalescing.' },
    { icon: '🗄️', n: 'Databases', what: 'Durable stores for accounts, viewing history and similar data.', why: 'Caches are temporary; this is the source of truth.', build: 'Pick the store per use case. Netflix has described using Cassandra for large-scale, highly available data. Replicate across zones or regions.', scale: 'Design for failure of a whole zone. Choose consistency per feature: viewing history can be eventually consistent; billing cannot.' },
    { icon: '🎞️', n: 'Encoding pipeline', what: 'Converts each studio master into many renditions and formats for different devices and networks.', why: 'A 4K TV on fibre and a phone on a weak network need very different files.', build: 'Run encoding as parallel jobs on elastic compute, producing a ladder of resolutions and bitrates and several codecs. Check quality automatically before publishing.', scale: 'Encoding is done once, ahead of time, so you can afford slow, high-quality settings: a very different trade-off from live streaming.' },
    { icon: '🧠', n: 'Playback service and steering', what: 'When you press play it checks your right to watch and returns **which servers to stream from**.', why: 'It connects the cloud control plane to the nearest, healthiest video cache.', build: 'Verify subscription and licence, choose a rendition set suited to the device, then return an ordered list of cache URLs ranked by proximity, health and load. The client falls back down the list.', scale: 'It is on the critical path of every play, so keep it fast, cached and extremely reliable.' },
    { icon: '🌍', n: 'Open Connect: CDN appliances in ISP networks', what: 'Netflix’s own content delivery network. Single-purpose **appliances** are placed inside internet providers’ networks (or at exchange points) and serve video directly.', why: 'Streaming from inside the viewer’s own ISP avoids long, congested paths and cuts transit costs for both sides.', build: 'Each appliance stores a slice of the catalogue on disks and flash and serves it over HTTP. Netflix says appliances are provided free to qualifying partners.', scale: 'Capacity is added by installing more appliances where demand is. When one is unhealthy, steering sends clients elsewhere.' },
    { icon: '📦', n: 'Fill pipeline (proactive caching)', what: 'The process that copies popular titles to the appliances ahead of demand.', why: 'It moves the bulk of the bytes at quiet hours instead of during the evening peak.', build: 'Netflix documentation describes **push fills** during a window agreed with the ISP, timed to its off-peak hours, based on forecasts of what members will watch. Content is pre-positioned, not fetched on first request.', scale: 'Prediction is possible because a viewing catalogue is small and tastes are fairly predictable. Occasional out-of-cycle fills handle new releases and fixes.' },
    { icon: '📈', n: 'Observability and experimentation', what: 'Metrics, logs, traces and A/B testing.', why: 'With hundreds of services, you cannot debug by guessing.', build: 'Propagate a trace ID through every call, record the same key metrics for every service (rate, errors, latency), and gate new features behind experiments.', scale: 'Alert on **customer-visible** signals (play start failures) rather than only on machine metrics.' },
  ],

  concepts: [
    { t: 'Control plane vs data plane', body: 'The **control plane** decides things: login, catalogue, “can this user play this title, and from where?”. It is small data, runs in the cloud, and is rich in logic. The **data plane** moves the heavy bytes: the video, served from caches near viewers. Keeping them separate means a control-plane problem does not stop an in-progress stream, and the video path can be optimised purely for throughput.' },
    { t: 'CDN and cache hit ratio', body: 'A **content delivery network** stores copies of content close to users. A **hit** is served locally; a **miss** goes upstream. For video, hit ratio is everything, because misses use expensive long-distance bandwidth.' },
    { t: 'Proactive vs reactive caching', body: '**Reactive** caches fetch on the first request (a miss), then keep it. **Proactive** caching copies content before anyone asks, using predictions. For a limited catalogue with predictable demand, proactive fills at off-peak hours avoid peak-time transfers.' },
    { t: 'Caching layers', body: 'Caches are nested: the **device** (buffered segments), the **edge appliance** (video), and **in-memory service caches** (metadata and personalised rows). Each layer removes load from the one behind it. The question for each is: what is its **key**, its **lifetime**, and what happens on a miss?' },
    { t: 'Thundering herd and stampede', body: 'When a hot cache entry expires, many requests simultaneously miss and hammer the backend. Defences: **jitter** in expiry times, **request coalescing** (one request refills, others wait), and serving **stale** data while refreshing.' },
    { t: 'Circuit breaker', body: 'Like an electrical breaker: after too many failures the circuit **opens** and calls fail immediately (or use a fallback), giving the sick service time to recover. After a pause it lets a few calls through (**half-open**); if they succeed, it closes.' },
    { t: 'Graceful degradation and fallbacks', body: 'If personalised recommendations fail, show popular titles. If one row fails, show the others. A degraded page is far better than an error. Decide the fallback for every dependency **in advance**.' },
    { t: 'Service discovery', body: 'Because instances change constantly, callers query a registry for the live list and balance among them, often on the client side. The list may be slightly stale, so callers must handle a dead address by retrying elsewhere.' },
    { t: 'Microservice boundaries', body: 'A good boundary is a business capability that one team can own end to end, with its own data. Bad boundaries cause chatty calls and shared databases. Fewer, larger services are fine until a reason to split appears.' },
    { t: 'Chaos engineering', body: 'Deliberately injecting failure (killing instances, adding latency) in a controlled way to **prove** that fallbacks and redundancy work, instead of discovering the gaps during a real outage.' },
  ],

  code: [
    {
      title: 'Play request and response (sketch)', lang: 'HTTP',
      src: `POST /v1/playback/start   { titleId, deviceCaps: ["h264","av1"], profileId }
-> 200 {
     manifestPath: "/title/81234/manifest",
     renditions:  ["1080p","720p","480p"],
     licenceUrl:  "https://...",
     streamingHosts: [                 // ranked by proximity, health, load
       "https://edge-1.isp-a.example/...",
       "https://edge-2.isp-a.example/...",
       "https://regional.example/..."  // fallback
     ]
   }`,
    },
    {
      title: 'Circuit breaker with fallback (pseudocode)', lang: 'pseudocode',
      src: `function getRecommendations(user):
    if breaker.isOpen():
        return POPULAR_TITLES                  # fallback, instant
    try:
        result = call(recsService, user, timeout = 150ms)
        breaker.recordSuccess()
        return result
    except Timeout, Error:
        breaker.recordFailure()                # opens after N failures in a window
        return POPULAR_TITLES`,
    },
    {
      title: 'Cache read with jittered expiry (pseudocode)', lang: 'pseudocode',
      src: `function get(key):
    v = cache.get(key)
    if v: return v
    with singleFlight(key):                    # only one caller refills
        v = db.read(key)
        ttl = BASE_TTL + random(0, BASE_TTL * 0.2)   # jitter avoids synchronised expiry
        cache.set(key, v, ttl)
    return v`,
    },
  ],

  build: [
    { h: 'A monolith plus a CDN', t: 'One web app, one database, video files on object storage behind a commercial CDN. This is a perfectly good start.' },
    { h: 'Encode into a ladder', t: 'Add an encoding pipeline that produces several renditions and an adaptive-streaming manifest. Players now adapt to the network.' },
    { h: 'Separate control and data planes', t: 'Keep the application and APIs apart from video delivery. The play call returns a list of video-serving hosts, so the video path can be scaled and replaced on its own.' },
    { h: 'Split into services behind a gateway', t: 'Carve out services by capability (accounts, catalogue, playback, recommendations). Add a gateway and a service registry.' },
    { h: 'Add resilience to every call', t: 'Timeouts, retries with backoff and jitter, circuit breakers and fallbacks. Then add a **bulkhead** per dependency.' },
    { h: 'Add caches in layers', t: 'An in-memory distributed cache for metadata, with jittered expiry and request coalescing. Measure hit ratio.' },
    { h: 'Build your own edge when volume justifies it', t: 'At very high traffic, place caches in or near ISP networks and fill them proactively off-peak. Most teams should use a CDN provider and stop there.' },
    { h: 'Test failure on purpose', t: 'Run game days and controlled fault injection. A fallback you have never exercised probably does not work.' },
  ],

  mistakes: [
    '**Serving video from application servers.** Keep bytes and logic apart.',
    '**Calling a dependency with no timeout.** One slow call can freeze a whole fleet.',
    '**Adding microservices too early.** Distributed systems cost a lot; split only when you must.',
    '**Everything expires at once.** Synchronised expiry causes cache stampedes.',
    '**Untested fallbacks.** They are code like any other and break silently.',
  ],

  lab: 'netflix',
};
