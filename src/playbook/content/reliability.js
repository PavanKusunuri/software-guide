export const RELIABILITY = [
  {
    id: 'health-checks', n: 15, icon: '🩺', title: 'Health checks',
    tagline: 'Let the system notice sick servers by itself.',
    problem: "A server's process is alive but wedged: it accepts connections and never replies. The load balancer keeps sending it a quarter of your traffic. Users see timeouts, and nobody is paged because “the server is up”.",
    idea: [
      "**Active health checks**: the load balancer (or orchestrator) calls an endpoint such as `/healthz` every few seconds. After **K consecutive failures** the server is removed from rotation; after **M successes** it is added back. Detection time ≈ `interval × K`. **Passive checks** (outlier detection) also watch real traffic for errors and eject misbehaving instances.",
      "In Kubernetes there are different questions with different consequences. **Liveness**: “is this process stuck? restart it.” **Readiness**: “can you take traffic right now?” — failing it only removes the pod from the load balancer. **Startup**: “still booting, be patient.” Gating new servers behind readiness stops users from hitting a cold instance.",
      "Design checks carefully. A **shallow** check (process answers) is safe. A **deep** check that calls the database can turn a brief DB blip into a **fleet-wide outage** — every server reports unhealthy and the load balancer has nowhere to send traffic, or liveness restarts every pod at once. Keep liveness local and cheap; put a dependency in readiness only if this instance truly can’t work without it, remembering that a shared one fails readiness everywhere at once; and support **graceful shutdown** (fail readiness, finish in-flight requests, then exit).",
    ],
    steps: [
      { t: 'Probe', d: 'Each interval the LB calls /healthz or /ready with a short timeout.' },
      { t: 'Count', d: 'Consecutive failures reach the threshold → mark unhealthy.' },
      { t: 'Eject', d: 'Stop routing new requests; let in-flight ones finish.' },
      { t: 'Recover', d: 'Keep probing; after enough successes, re-add the server.' },
    ],
    tryIt: ['Crash Server 2 with the default 4 s × 3: count failed requests until it is removed.', 'Set interval 1 s and threshold 2 — detection is much faster.', 'Launch a new server with readiness gating OFF: it receives traffic while still warming up.', 'Use 🧊 hang: the process is “up” but not answering — only a real probe catches it.'],
    terms: [
      { t: 'Liveness vs readiness', d: 'Restart me if stuck vs. don’t send me traffic right now.' },
      { t: 'Flapping', d: 'A server repeatedly flipping between healthy and unhealthy because thresholds are too tight.' },
      { t: 'Draining', d: 'Letting in-flight requests finish before a server is stopped.' },
    ],
    use: ['Every load-balanced service and every container orchestrator.', 'Rolling deploys: new instances join only when ready.'],
    watch: ['Dependency-checking liveness probes can cause restart storms during a dependency outage.', 'Too aggressive thresholds eject healthy-but-busy servers, shrinking capacity when you need it most.', 'A health endpoint that always returns 200 is useless; one that is too heavy becomes load itself.'],
    code: { title: 'Kubernetes probes + endpoints', lang: 'yaml', src: `livenessProbe:               # "restart me if I'm wedged" — keep it local and cheap
  httpGet: { path: /healthz, port: 8080 }
  periodSeconds: 10
  failureThreshold: 3
readinessProbe:              # "route traffic to me only when I can serve it"
  httpGet: { path: /ready, port: 8080 }
  periodSeconds: 5
  failureThreshold: 2
startupProbe:                # "I'm still booting — be patient"
  httpGet: { path: /healthz, port: 8080 }
  failureThreshold: 30
  periodSeconds: 2

# app:
#   GET /healthz -> 200 if the process can answer at all
#   GET /ready   -> 200 only after caches are warm & migrations done` },
    real: 'AWS ELB/ALB target-group health checks, Kubernetes probes and Envoy outlier detection all implement the loop shown in the demo.',
    quiz: { q: 'Your database has a 30 s outage. Your /healthz endpoint queries the database and Kubernetes restarts any pod whose liveness probe fails. What goes wrong?', options: ['All pods restart at once, making a short outage a full one', 'Pods are only removed from the load balancer until the database is back', 'Nothing, because restarting gives each pod a fresh connection'], answer: 0, why: 'Liveness should reflect only whether this process is stuck. A downstream failure is not fixed by restarting you — and the restart storm makes recovery slower.', notes: ['', 'That is what a readiness probe does. A failed liveness probe restarts the pod.', 'The database is still down after the restart, and the restarts slow recovery.'] },
  },
  {
    id: 'timeouts-retries', n: 16, icon: '⏱️', title: 'Timeouts + retries',
    tagline: "Never wait forever, and don't retry carelessly.",
    problem: "A downstream call that never returns holds a thread, then a whole thread pool, then your entire service. And the obvious fix — retry immediately — turns a small blip into a **retry storm** that keeps the dependency down.",
    idea: [
      "**Timeouts everywhere.** Every network call needs a connect timeout and a read timeout, plus an overall **deadline** for the user’s request. Set them from real latency data (a bit above p99), and make outer timeouts larger than the sum of inner ones so layers don’t give up before their dependencies finish. Many default clients have *no* timeout at all — that is a bug waiting to happen.",
      "**Retries** rescue transient failures (a dropped packet, a restarting pod), but they multiply load exactly when the dependency is weakest. Retry only **idempotent** operations (or use idempotency keys for POSTs) and only for **transient** errors (timeouts, 429, 502, 503, 504) — not for other 4xx errors. Cap attempts (2–3), use **exponential backoff with jitter** so clients spread out instead of re-synchronising, and consider a retry **budget** (e.g. no more than 10% extra requests).",
      "Retry at **one layer**. If a client calls A, A calls B and B calls C, and each caller retries 3 times, one request to a failing C becomes 4×4×4 = 64 calls. Also respect `Retry-After`, and combine retries with a circuit breaker (lesson 17) so you stop hammering a dead service.",
    ],
    steps: [
      { t: 'Set a timeout', d: 'The call is abandoned after N ms; the resources are freed.' },
      { t: 'Classify the failure', d: 'Transient and idempotent? Retry. Other client errors or unsafe operations? Don’t.' },
      { t: 'Back off with jitter', d: 'Wait random(0, base × 2^attempt) so retries from many clients spread out.' },
      { t: 'Give up cleanly', d: 'After the cap, fail fast, fall back (lesson 20) or queue the work (lesson 08).' },
    ],
    tryIt: ['Healthy service, retries 2: how many requests succeed vs retries 0?', 'Hung service: set timeout 3000 ms — what does the caller wait? Then shorten it.', 'Look at chart ②: retries 5 + “None” puts the service far over capacity.', 'Switch to Exp. + jitter and watch the load flatten.'],
    terms: [
      { t: 'Idempotent', d: 'Doing it twice has the same effect as once (GET, PUT, DELETE; POST only with an idempotency key).' },
      { t: 'Backoff + jitter', d: 'Increasing, randomised waits between attempts.' },
      { t: 'Retry storm', d: 'Retries amplify load on a struggling service, preventing its recovery.' },
    ],
    use: ['Every remote call: HTTP, gRPC, database, cache, queue.', 'Idempotent reads and safe writes.'],
    watch: ['Retrying non-idempotent calls can double-charge a customer.', 'Nested retries multiply exponentially.', 'Timeouts too short cause false failures; too long exhausts threads.'],
    code: { title: 'Retry with per-attempt timeout and full jitter', lang: 'js', src: `async function callWithRetry(fn, { retries = 2, base = 200, cap = 5000 } = {}) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn(AbortSignal.timeout(1000));        // per-attempt timeout
    } catch (err) {
      if (attempt >= retries || !isRetryable(err)) throw err;
      const delay = Math.random() * Math.min(cap, base * 2 ** attempt); // full jitter
      await new Promise((r) => setTimeout(r, delay));
    }
  }
}

const isRetryable = (e) =>
  e.name === 'TimeoutError' || [429, 502, 503, 504].includes(e.status);` },
    real: 'The AWS Builders’ Library article “Timeouts, retries and backoff with jitter” and Google’s SRE book both describe these practices and the dangers of retry amplification.',
    quiz: { q: 'The client calls A, A calls B, and B calls C. Each caller makes up to 4 attempts. C is down. At most how many calls hit C for one user request?', options: ['64', '12', '16'], answer: 0, why: 'Attempts multiply across layers: 4 × 4 × 4 = 64. Retry at one layer only, with a budget.', notes: ['', 'That adds the callers (4 + 4 + 4). Retries multiply.', 'That counts only A and B. The client retries too, so it is 4 × 4 × 4.'] },
  },
  {
    id: 'circuit-breaker', n: 17, icon: '🔌', title: 'Circuit breaker',
    tagline: "Stop calling a service that's obviously broken.",
    problem: "The payment provider is failing and each call takes 5 seconds to time out. Your threads pile up waiting, your service gets slow, then *your* callers’ threads pile up… One sick dependency cascades into a total outage.",
    idea: [
      "A **circuit breaker** wraps calls to a dependency and tracks their outcomes in a sliding window. While **CLOSED**, calls flow normally. When failures (or slow calls) exceed a threshold, it trips to **OPEN**: calls now fail *instantly* without touching the dependency. That protects your threads and gives the dependency room to recover.",
      "After a cool-down the breaker goes **HALF-OPEN** and lets a few probe calls through. If they succeed, it closes and traffic resumes; if they fail, it opens again. While open you can return a **fallback**: cached data, a default, or “we’ll process this shortly” by queueing the work.",
      "Breakers work best alongside the other tools: **timeouts** define what counts as slow, **retries** usually wrap the breaker (so every attempt is counted, and retrying stops once it is open), and **bulkheads** give each dependency its own pool so one can’t starve the rest. Use one breaker per dependency, require a minimum call volume before tripping, and alert when a breaker opens.",
    ],
    steps: [
      { t: 'Closed: observe', d: 'Record success/failure/slow results of recent calls.' },
      { t: 'Trip: open', d: 'Failure rate ≥ threshold (with enough volume) → reject calls immediately.' },
      { t: 'Wait', d: 'A cool-down period (e.g. 10–30 s) so the dependency can recover.' },
      { t: 'Half-open: probe', d: 'Allow a trial call; success → closed, failure → open again.' },
    ],
    tryIt: ['Disable the breaker, press “Kill it”: watch the thread pool exhaust.', 'Enable it and repeat: after a few failures the breaker opens and calls become ⚡.', 'Press “Heal it”: see HALF-OPEN then CLOSED.', 'Make it trip-happy (threshold 2) vs lax (10) and compare.'],
    terms: [
      { t: 'Fail fast', d: 'Returning an error immediately instead of waiting for a doomed call.' },
      { t: 'Bulkhead', d: 'Isolating resources (thread pools, connections) per dependency so a failure stays contained.' },
      { t: 'Cascading failure', d: 'One component’s failure overloading and breaking the components that depend on it.' },
    ],
    use: ['Calls to third-party APIs, payment providers, other microservices, anything over a network.', 'Together with fallbacks (lesson 20).'],
    watch: ['Thresholds too sensitive cause needless trips; too lax defeat the purpose.', 'Low-traffic paths need a minimum-volume rule or one failure opens the circuit.', 'A silently open breaker means a degraded product — alert on state changes.'],
    code: { title: 'opossum (Node.js) circuit breaker', lang: 'js', src: `import CircuitBreaker from 'opossum';

const breaker = new CircuitBreaker(callPaymentApi, {
  timeout: 2000,                  // slower than 2 s counts as a failure
  errorThresholdPercentage: 50,   // open when >= 50% fail...
  volumeThreshold: 10,            // ...among at least 10 recent calls
  resetTimeout: 10_000,           // after 10 s go half-open and probe
});

breaker.fallback(() => ({ status: 'pending', note: 'We will retry your payment shortly' }));
breaker.on('open', () => metrics.increment('payments.breaker.open'));

const result = await breaker.fire(order);` },
    real: 'Popularised by Netflix’s Hystrix and Michael Nygard’s book “Release It!”. Today: Resilience4j (Java), Polly (.NET), opossum (Node), and Envoy/Istio outlier detection.',
    quiz: { q: 'What does an OPEN circuit breaker do with new calls?', options: ['Fails them at once without calling the dependency', 'Lets a few through to test the dependency', 'Lets them all through and counts failures'], answer: 0, why: 'Open means “don’t even try” — saving your resources and the dependency’s capacity — until the cool-down ends and a probe succeeds.', notes: ['', 'That is the half-open state, after the cool-down.', 'That is the closed state, which is normal operation.'] },
  },
  {
    id: 'monitoring', n: 18, icon: '📊', title: 'Monitoring + alerts',
    tagline: "You can't fix what you can't see.",
    problem: "At 3 a.m. checkout starts failing. The first you hear about it is a customer tweet at 9 a.m. Or the opposite: your phone buzzes 40 times a night for things that fix themselves — so you mute it, and miss the real outage.",
    idea: [
      "**Observability** has three pillars: **metrics** (numbers over time — cheap, great for alerts), **logs** (detailed events), and **traces** (one request’s path across services). Start with Google SRE’s **four golden signals**: **latency** (use p95/p99, not averages), **traffic**, **errors**, and **saturation** (how full the resource is: CPU, memory, disk, queue depth).",
      "Alerts exist to wake a human for something that is **urgent, actionable and user-affecting**. Alert on **symptoms** (“checkout error rate > 5% for 3 minutes”) rather than every possible cause (“CPU > 70%”). Use a duration (`for: 3m`) to ignore blips; add **saturation** alerts for early warning (memory at 85% *before* the crash); link a **runbook** in every alert.",
      "The balance is the hard part. Too sensitive and you get **alert fatigue** — people stop trusting the pager. Too lax and customers find outages before you do. Mature teams define **SLOs** (e.g. 99.9% of requests succeed) and alert on error-budget **burn rate**. Route urgent pages to on-call and everything else to tickets or dashboards.",
    ],
    steps: [
      { t: 'Instrument', d: 'Expose request rate, error rate, latency histograms and resource usage from every service.' },
      { t: 'Collect and graph', d: 'Prometheus/Grafana, Datadog, CloudWatch… one overview dashboard per service.' },
      { t: 'Define alerts', d: 'Symptom-based, with thresholds, durations, severity and a runbook link.' },
      { t: 'Review', d: 'After every incident ask: did we detect it fast? Any noisy alerts to delete or tune?' },
    ],
    tryIt: ['Pick “Memory leak”, press “Too lax” then “Warn on memory”: compare detection time.', '“Bad deploy” + “Too twitchy”: how many false alarms before the incident?', 'Use “Slow database” with the Latency metric at 500 ms.', 'Drag the duration slider: how does it trade speed for noise?'],
    terms: [
      { t: 'SLO', d: 'Service Level Objective: target such as “99.9% of requests succeed”.' },
      { t: 'p95 / p99', d: 'The latency under which 95% / 99% of requests complete. Averages hide the slow tail.' },
      { t: 'Alert fatigue', d: 'Responders ignoring alerts because too many are false or unactionable.' },
    ],
    use: ['Every production service from day one — start with the four golden signals.', 'Before launches and migrations, add specific dashboards.'],
    watch: ['Alert on averages and you’ll miss tail latency pain.', 'No runbook = every alert becomes a research project at 3 a.m.', 'Monitoring only the happy path: add synthetic checks that behave like users.'],
    code: { title: 'Prometheus alert rule', lang: 'yaml', src: `groups:
  - name: checkout
    rules:
      - alert: CheckoutHighErrorRate
        expr: |
          sum(rate(http_requests_total{service="checkout",status=~"5.."}[5m]))
            / sum(rate(http_requests_total{service="checkout"}[5m])) > 0.05
        for: 3m                       # ignore blips
        labels: { severity: page }
        annotations:
          summary: "Checkout 5xx rate > 5% for 3 minutes"
          runbook: "https://wiki.example.com/runbooks/checkout-errors"` },
    real: 'The Google SRE book popularised golden signals, SLOs and symptom-based alerting. Tools: Prometheus + Grafana, Datadog, New Relic, Honeycomb, OpenTelemetry for instrumentation.',
    quiz: { q: 'Which is the best candidate for a page that wakes someone at night?', options: ['Checkout errors above 5% for 3 minutes', 'CPU above 70% for 1 minute', 'Disk is 60% full and slowly growing'], answer: 0, why: 'It is a symptom customers feel, it is sustained (not a blip), and someone can act on it. High CPU alone may be perfectly fine.', notes: ['', 'High CPU may be healthy and nobody is hurt yet. Put it on a dashboard.', 'It needs action this week, not tonight. Create a ticket.'] },
  },
  {
    id: 'load-testing', n: 19, icon: '🔥', title: 'Load test (k6)',
    tagline: "Break it on purpose, before your users do.",
    problem: "Launch day is Friday. Everything felt fast in staging with five users. Nobody knows whether it will survive five thousand — and finding out live is the most expensive way to learn.",
    idea: [
      "A **load test** simulates many users hitting your system while you measure latency, errors and throughput. **k6** lets you describe the test as JavaScript: stages that ramp **virtual users (VUs)** up and down, a scenario function each VU loops through, a **think time** (`sleep`) like a real person, and **thresholds** that turn results into pass/fail.",
      "Different questions need different tests: **Smoke** (does the script work?), **Load** (expected peak), **Stress** (keep increasing to find the breaking point), **Spike** (sudden surge), and **Soak** (hours at steady load to expose memory leaks and slow resource exhaustion).",
      "The key finding is the **knee**: latency stays flat while the system has spare capacity, then climbs steeply as queues form. Your safe operating limit is somewhere *before* that bend. While testing, watch server-side metrics (CPU, DB connections, queue depth) to find **which** component saturates first — fix one bottleneck, then re-test. Use realistic data and traffic mix, test in a production-like environment (never someone else’s system), and run key tests in CI.",
    ],
    steps: [
      { t: 'Define success', d: 'Thresholds like p95 < 500 ms and errors < 1%.' },
      { t: 'Write the scenario', d: 'Realistic requests, auth, data variety, think time.' },
      { t: 'Ramp load and observe', d: 'Client metrics (k6) plus server metrics (APM, DB, queues).' },
      { t: 'Find, fix, repeat', d: 'Identify the first bottleneck, fix it, re-run and compare.' },
    ],
    tryIt: ['Run a “Load” test with 2 servers and 150 VUs, then try 400.', 'Switch to “Stress”: find the knee marker on the latency chart.', 'Add servers until the thresholds pass.', 'Tick “Slow database query” and re-run: the knee moves left.'],
    terms: [
      { t: 'VU', d: 'Virtual user: a simulated client looping through your script.' },
      { t: 'Knee', d: 'The load level where latency stops being flat and rises sharply.' },
      { t: 'Open vs closed model', d: 'Closed: fixed users who wait for responses. Open: requests arrive at a fixed rate regardless (more like the internet).' },
    ],
    use: ['Before launches, sales, migrations and major releases.', 'Regularly in CI/CD to catch performance regressions.', 'When sizing a fleet or validating autoscaling.'],
    watch: ['A test client that’s too small becomes the bottleneck itself.', 'Ramping VUs (as below) is a closed model: when the server slows, the test sends less. To hold a fixed request rate, use k6’s arrival-rate executors.', 'Unrealistic data (always the same cached user) gives flattering results.', 'Averages hide problems — always look at p95/p99.'],
    code: { title: 'k6 script with thresholds', lang: 'js', src: `import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '1m', target: 100 },   // ramp up
    { duration: '3m', target: 100 },   // hold
    { duration: '30s', target: 0 },    // ramp down
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'],  // 95% under 500 ms
    http_req_failed:   ['rate<0.01'],  // < 1% errors
  },
};

export default function () {
  const res = http.get('https://staging.example.com/products');
  check(res, { 'status is 200': (r) => r.status === 200 });
  sleep(1);                            // think time
}` },
    real: 'k6 (Grafana Labs), Gatling, Locust and JMeter are common tools. Companies such as Netflix also run chaos and load experiments in production under tight controls.',
    quiz: { q: 'Latency is steady at ~100 ms up to 400 users but jumps to 2 s at 450. What is happening?', options: ['The system is saturated and queues are forming', 'The system scales linearly and needs no action', 'The cache is cold and needs to warm up'], answer: 0, why: 'Near capacity, even small extra load builds queues and latency grows non-linearly. Stay safely below that point.', notes: ['', 'Linear scaling would show steady latency. A sudden jump means a limit was reached.', 'A cold cache is slow at the start of a test, not from a certain number of users.'] },
  },
  {
    id: 'graceful-degradation', n: 20, icon: '🪂', title: 'Graceful degradation',
    tagline: 'When parts fail, keep the important parts working.',
    problem: "The recommendations service is down. Your product page calls it synchronously, so the whole page returns a 500. Customers can’t buy anything because a *nice-to-have* widget broke.",
    idea: [
      "Not every feature is equally important. **Classify** them: *critical* (browse, pay), *important* (inventory, reviews), *nice-to-have* (recommendations, avatars). Then design each non-critical feature with a **fallback** so its failure costs a little quality instead of the whole product: cached data, a static default list, hide the widget, show “availability confirmed at checkout”, switch to read-only mode, or accept the action and process it later.",
      "Under **overload**, do **load shedding**: reject or skip low-priority work early (cheaply) so critical requests keep their capacity. Returning a fast 503 with `Retry-After` is kinder than letting every request time out slowly. Pair it with **bulkheads** (separate pools per feature), tight timeouts on optional calls, and **feature flags / kill switches** to turn off expensive features instantly.",
      "Make degradation **visible and tested**: tell users honestly (“Recommendations are temporarily unavailable”), and rehearse failures with game days or chaos experiments. A fallback you’ve never exercised often fails when needed.",
    ],
    steps: [
      { t: 'Rank features by criticality', d: 'P0 = revenue/core function, P1 = important, P2 = nice-to-have.' },
      { t: 'Isolate optional calls', d: 'Tight timeout, run in parallel, never let them block the critical path.' },
      { t: 'Define a fallback for each', d: 'Cache, default, hide, defer, or degrade quality.' },
      { t: 'Shed load by priority', d: 'When overloaded, drop P2 first, then P1; protect P0.' },
    ],
    tryIt: ['All-or-nothing: untick Recommendations — the whole page dies.', 'Switch to Degrade gracefully and repeat.', 'Break Checkout too: customers can’t buy, but the page still works.', 'Raise traffic to 200%: see which features are shed to protect checkout.'],
    terms: [
      { t: 'Fallback', d: 'A cheaper alternative result used when the real one is unavailable.' },
      { t: 'Load shedding', d: 'Deliberately rejecting some requests so others can succeed.' },
      { t: 'Kill switch', d: 'A flag to disable a feature instantly without deploying.' },
    ],
    use: ['Every user-facing product with multiple dependencies.', 'High-traffic events where demand may exceed capacity.'],
    watch: ['Fallbacks that hit the same failing dependency aren’t fallbacks.', 'Stale cached data can mislead (prices!) — label it or restrict to safe content.', 'Untested degradation paths rot; exercise them regularly.'],
    code: { title: 'Optional dependencies with fallbacks', lang: 'js', src: `async function renderProductPage(id) {
  const product = await catalog.get(id);            // critical: errors propagate

  const [recs, reviews] = await Promise.allSettled([
    withTimeout(recsService.forProduct(id), 300),   // optional: tight timeout
    withTimeout(reviewsService.summary(id), 300),
  ]);

  return {
    product,
    recommendations: recs.status === 'fulfilled' ? recs.value : POPULAR_ITEMS, // fallback
    reviews:         reviews.status === 'fulfilled' ? reviews.value : null,     // hide section
  };
}` },
    real: 'Netflix has described falling back to non-personalised content when personalisation is unavailable, and large retailers commonly switch off non-essential features during peak events to protect checkout.',
    quiz: { q: 'Which is an example of graceful degradation?', options: ['Showing a cached “Popular now” list when recommendations are down', 'Retrying the recommendation service until it answers', 'Showing an error page that says which service failed'], answer: 0, why: 'The page keeps working with slightly lower quality instead of failing completely.', notes: ['', 'The user waits, and the retries add load to a service that is already failing.', 'That is honest, but the whole page is lost because of an optional feature.'] },
  },
];
