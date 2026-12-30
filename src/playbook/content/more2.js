export const MORE2 = [
  {
    id: 'service-mesh', n: 31, cat: 'architecture', icon: '🕸️', title: 'Service mesh',
    tagline: 'Move networking concerns out of your code and into the platform.',
    problem: "With 40 microservices in 4 languages, every team re-implements retries, timeouts, TLS and metrics — differently. One forgets, and a flaky dependency cascades.",
    idea: [
      "A **service mesh** puts a small proxy (a **sidecar**, usually Envoy) next to every service instance. All inbound and outbound traffic flows through it. The proxies form the **data plane**; a **control plane** (Istio, Linkerd, Consul) pushes configuration to them.",
      "Because the proxy sees every call, it can provide **mutual TLS** (encrypted, authenticated service-to-service traffic), **retries and timeouts**, **circuit breaking**, **load balancing**, **traffic shifting** (canaries, lesson 27), **observability** (golden metrics and traces, lesson 28) and **policy** (who may call whom) — uniformly, without touching application code.",
      "It isn't free: extra hop latency, CPU/RAM per pod, new failure modes and real operational complexity. A mesh pays off with many services and strong security/observability needs; for a handful of services, a shared library or API gateway (lesson 22) is simpler. Gateway = north-south traffic (into the cluster); mesh = east-west (between services).",
    ],
    steps: [
      { t: 'Inject sidecars', d: 'Each pod gets a proxy automatically.' },
      { t: 'Intercept traffic', d: 'The app calls the service as usual; the proxy intercepts and forwards it.' },
      { t: 'Apply policy', d: 'mTLS, retries, timeouts, routing from the control plane.' },
      { t: 'Emit telemetry', d: 'Latency, errors and traces for every hop.' },
    ],
    tryIt: ['Send 300 requests with the mesh off at 30% failure.', 'Turn the mesh on and resend: retries lift success.', 'Note attempts per request — retries add load.', 'Raise failure to 80% and see where retries stop helping.'],
    terms: [{ t: 'Sidecar', d: 'A helper container deployed alongside the app.' }, { t: 'mTLS', d: 'Both sides present certificates, so each proves its identity.' }, { t: 'Control plane', d: 'Central brain that configures the proxies.' }],
    use: ['Many services needing zero-trust encryption.', 'Uniform retries/timeouts and traffic shifting.', 'Consistent observability across languages.'],
    watch: ['Retries can multiply load during an outage (retry storms).', 'Resource overhead per pod.', 'Debugging gets harder with an extra layer.'],
    code: { title: 'Istio: retries, timeout and canary split', lang: 'yaml', src: `apiVersion: networking.istio.io/v1
kind: VirtualService
metadata: { name: payments }
spec:
  hosts: [payments]
  http:
    - timeout: 2s
      retries: { attempts: 3, perTryTimeout: 500ms, retryOn: "5xx,connect-failure" }
      route:
        - destination: { host: payments, subset: v1 }   # subsets come from a DestinationRule
          weight: 95
        - destination: { host: payments, subset: v2 }
          weight: 5` },
    real: 'Lyft built Envoy; Google, IBM and Lyft launched Istio; Linkerd is a lightweight CNCF alternative. Newer “ambient” modes drop sidecars to cut overhead.',
    quiz: { q: 'What does a mesh’s sidecar do that app code would otherwise do?', options: ['Retries, mTLS, timeouts and telemetry for service calls', 'Scaling pods up and down with traffic', 'Routing public traffic and issuing API keys'], answer: 0, why: 'Cross-cutting network behaviour is handled once by the proxy instead of in every service.', notes: ['', 'That is the job of an autoscaler. The sidecar handles network calls.', 'That is an API gateway, at the edge. A mesh handles traffic between services.'] },
  },
  {
    id: 'saga', n: 32, cat: 'architecture', icon: '🎭', title: 'Saga pattern',
    tagline: 'Distributed transactions without distributed locks.',
    problem: "Booking a trip touches Orders, Payments and Inventory — three services, three databases. You can't wrap them in one ACID transaction. Payment succeeds, then stock fails. Now what?",
    idea: [
      "A **saga** breaks a business transaction into a sequence of **local transactions**, one per service. Each commits immediately. If a step fails, the saga runs **compensating transactions** for the steps already done, in reverse: refund the payment, release the stock, cancel the order.",
      "Two coordination styles: **choreography** — services react to each other’s events (lesson 29); no central owner but the flow is hard to see. **Orchestration** — a coordinator (Temporal, AWS Step Functions, a state machine) tells each service what to do next, tracks state and triggers compensation; easier to understand and test.",
      "Sagas give up **isolation**: others can see intermediate state (an order that is paid but not yet shipped). Compensations aren't true rollbacks — you can't un-send an email, so design semantic undo (“send a cancellation”). Steps and compensations must be **idempotent** (lesson 25) and retried until they succeed; persist saga state so a crash resumes mid-flight. Order steps so the hardest-to-undo action comes last.",
    ],
    steps: [
      { t: 'Run step 1 locally', d: 'Commit it and move on.' },
      { t: 'Continue forward', d: 'Each service does its own transaction.' },
      { t: 'Failure!', d: 'A step cannot complete.' },
      { t: 'Compensate backwards', d: 'Undo earlier steps via explicit reverse actions.' },
    ],
    tryIt: ['Fail at Stock with compensation on: watch the undo.', 'Switch compensation off: customer charged, nothing shipped.', 'Fail at Shipping, then at Payment, and compare.', 'Which step would you put last, and why?'],
    terms: [{ t: 'Compensating action', d: 'A new operation that semantically reverses an earlier one.' }, { t: 'Orchestrator', d: 'Central coordinator of the saga.' }, { t: '2PC', d: 'Two-phase commit: strong but blocking, rarely used across services.' }],
    use: ['Multi-service business workflows (orders, bookings, onboarding).', 'Long-running processes.', 'Systems where distributed locks are unacceptable.'],
    watch: ['Intermediate states are visible to users and other services.', 'Compensation can itself fail — retry and alert.', 'Choreography flows get tangled as they grow.'],
    code: { title: 'Orchestrated saga (Temporal-style)', lang: 'js', src: `async function bookTrip(order) {
  const undo = [];
  try {
    // Register each undo BEFORE its step: after a timeout the step may have happened.
    // So every undo must be harmless if it did not.
    undo.push(() => cancelOrder(order.id));   await createOrder(order);
    undo.push(() => refundCard(order.id));    await chargeCard(order);
    undo.push(() => releaseStock(order.id));  await reserveStock(order);
    await shipParcel(order);
  } catch (err) {
    for (const compensate of undo.reverse()) await retry(compensate); // idempotent, retried
    throw err;
  }
}` },
    real: 'Uber’s Cadence, its successor-in-spirit Temporal, Netflix Conductor and AWS Step Functions orchestrate sagas for payments, rides and provisioning.',
    quiz: { q: 'A saga’s payment succeeded but stock reservation failed. What happens?', options: ['A compensating action refunds the payment', 'Both services roll back in one shared transaction', 'The payment step is retried until stock is available'], answer: 0, why: 'There is no global rollback; the saga executes an explicit compensation (refund) for each completed step.', notes: ['', 'A saga exists because there is no shared transaction. Each step has already committed.', 'Payment already succeeded, so retrying it could charge the customer again.'] },
  },
  {
    id: 'leader-election', n: 33, cat: 'reliability', icon: '👑', title: 'Leader election',
    tagline: 'Exactly one boss at a time — even when nodes die.',
    problem: "Some jobs must run on only one node at a time: the cron scheduler, the primary DB writer, the shard owner. Two bosses corrupt data; no boss means nothing runs.",
    idea: [
      "In **leader election** a group of nodes agrees on a single **leader**. The leader holds a time-limited **lease** and renews it with heartbeats. If it crashes or is cut off, the lease expires, followers start an election, and a new leader takes over — automatically.",
      "The crucial safeguard is the **quorum**: a candidate needs votes from a **majority** (3 of 5). Two disjoint majorities can't exist, so at most one leader per term. In a network partition, the minority side can't elect anyone, so it refuses to act rather than creating a rival leader (**split brain**). Each election increments a **term / epoch** number; stale leaders are rejected because followers see a newer term (a **fencing token**).",
      "You rarely implement this yourself. Use **Raft/Paxos-based** stores — etcd, ZooKeeper, Consul — or a database/cloud lock with a lease (e.g. Kubernetes Lease objects) and let your service campaign for it. Always use fencing tokens for the resource the leader writes to, because an old leader that paused (GC, VM stall) may still *believe* it’s in charge.",
    ],
    steps: [
      { t: 'Heartbeats', d: 'The leader renews its lease periodically.' },
      { t: 'Timeout', d: 'Followers notice missed heartbeats.' },
      { t: 'Campaign', d: 'A follower bumps the term and asks for votes.' },
      { t: 'Majority wins', d: 'The new leader starts; stale leaders are fenced off.' },
    ],
    tryIt: ['Kill the leader: a new one is elected after a short gap.', 'Crash 3 nodes: no quorum, no leader (safe).', 'Enable partition with quorum on: only the majority side leads.', 'Turn quorum off during a partition: split brain.'],
    terms: [{ t: 'Lease', d: 'Leadership that expires unless renewed.' }, { t: 'Term / epoch', d: 'Monotonic election counter.' }, { t: 'Fencing token', d: 'Number a resource uses to reject writes from old leaders.' }],
    use: ['Primary selection for databases and caches.', 'Singleton schedulers and consumers.', 'Shard/partition ownership.'],
    watch: ['Never let a leader act on a lease it can’t prove it still holds.', 'Clock skew and long GC pauses break naive leases.', 'Prefer a proven consensus system over a DIY algorithm.'],
    code: { title: 'Campaigning with an etcd lease (Node.js)', lang: 'js', src: `const election = client.election('scheduler', 10);  // its lease expires 10 s after renewals stop
const campaign = election.campaign(NODE_ID);

campaign.on('elected', async () => {
  console.log('I am the leader — run the singleton job');
  // the library renews the lease; if it is lost, 'error' fires and we must stop work
});
campaign.on('error', () => stopSingletonJob());` },
    real: 'Kubernetes controllers use leader election via Lease objects; Kafka uses a controller election; Raft powers etcd and Consul.',
    quiz: { q: 'Why does leader election require a majority vote?', options: ['Two majorities cannot exist at once, so there is one leader', 'A majority proves the leader has the fastest network', 'A majority means every node has the latest data'], answer: 0, why: 'Any two majorities overlap, so only one candidate can win a term — the basis for avoiding split brain.', notes: ['', 'Votes say nothing about speed.', 'A minority can still be behind. A majority is enough to be safe.'] },
  },
  {
    id: 'bloom-filters', n: 34, cat: 'database', icon: '🌸', title: 'Bloom filters',
    tagline: 'Tiny memory, instant “definitely not here”.',
    problem: "Your cache misses go to the database, and 90% of lookups are for IDs that don't exist at all (typos, scrapers). Every one still costs a disk read.",
    idea: [
      "A **Bloom filter** is a bit array of size *m* plus *k* hash functions. To **add** an item, hash it *k* times and set those bits to 1. To **check** an item, hash it and look at the same bits: if **any bit is 0 → definitely not present**; if all are 1 → **probably present**.",
      "It can give **false positives** (bits set by other items) but **never false negatives**, uses a few bits per item regardless of item size, and answers in O(k). The false-positive rate is about (1 − e^(−kn/m))^k: more bits per item lower it; ~10 bits per item with 7 hashes gives ~1%.",
      "Use it as a cheap **gatekeeper** before expensive lookups: skip DB/disk reads for guaranteed misses (LSM-tree databases like Cassandra and RocksDB do this per SSTable), prevent cache penetration, dedupe crawled URLs, check leaked-password lists. Limits: you can't delete (use **counting** or **cuckoo** filters) and it must be sized in advance — the filter degrades if you overfill it.",
    ],
    steps: [
      { t: 'Size it', d: 'Choose bits m and hashes k from expected items and tolerable error.' },
      { t: 'Add', d: 'Set k bits per item.' },
      { t: 'Check', d: 'Any zero bit → not present; all ones → maybe.' },
      { t: 'Act', d: 'On “maybe”, do the real lookup; on “no”, skip it.' },
    ],
    tryIt: ['Add words, then check one you added.', 'Check something unseen — usually “definitely not”.', 'Press +20 items with few bits and test 2000 unseen words.', 'Raise bits or hashes and compare the measured rate.'],
    terms: [{ t: 'False positive', d: 'Says present when it is not.' }, { t: 'Counting Bloom filter', d: 'Uses counters so you can delete.' }, { t: 'Cuckoo filter', d: 'Alternative supporting deletion with good locality.' }],
    use: ['Skipping disk/DB lookups for missing keys.', 'Cache-penetration protection.', 'Crawler deduplication; password breach checks.'],
    watch: ['Never use it where a false positive is unacceptable on its own.', 'Cannot remove items.', 'Under-sizing silently raises the error rate.'],
    code: { title: 'Guard a lookup with a Bloom filter', lang: 'js', src: `import { BloomFilter } from 'bloom-filters';
const filter = BloomFilter.create(1_000_000, 0.01);   // 1M items, 1% false positives
(await db.allIds()).forEach((id) => filter.add(String(id)));
// Also add every new id when it is created (on every server), or it reads as missing.

async function getUser(id) {
  if (!filter.has(String(id))) return null; // definitely missing: no cache, no DB hit
  return cache.get(id) ?? db.findUser(id); // "maybe": do the real work
}` },
    real: 'Bigtable, Cassandra, RocksDB and HBase use Bloom filters to avoid disk seeks; Chrome used one for malicious-URL checks; Medium used them to avoid recommending already-read posts.',
    quiz: { q: 'A Bloom filter says “not present”. What does that mean?', options: ['Definitely not present', 'Probably not present', 'Not present, unless the filter is full'], answer: 0, why: 'A zero bit proves the item was never added — no false negatives.', notes: ['', '“Probably” is for the other answer: “present” can be wrong, “not present” cannot.', 'A full filter gives more false “present” answers, never a false “not present”.'] },
  },
  {
    id: 'realtime', n: 35, cat: 'scale', icon: '🔌', title: 'WebSockets & real-time',
    tagline: 'Push updates to users instead of asking over and over.',
    problem: "Chat messages, live scores and delivery tracking should appear instantly. Refreshing every few seconds is either laggy or hammers your servers with “anything new?” requests.",
    idea: [
      "HTTP is request-response: the server can't speak first. Options to fake or achieve real-time: **short polling** (ask every N s — simple, wasteful), **long polling** (server holds the request until data arrives), **Server-Sent Events** (one-way stream over HTTP, auto-reconnect), and **WebSockets** (one persistent, full-duplex connection after an HTTP upgrade handshake).",
      "WebSockets give low latency and cheap messages, but connections are **stateful**. At scale you must handle: **sticky/long-lived connections** at the load balancer, **heartbeats** to detect dead peers, **reconnect with backoff and resume** (last-event-id), and **fan-out across servers** — a message for user A must reach whichever server holds A’s socket, usually via a **pub/sub backplane** (Redis, Kafka, NATS).",
      "Capacity planning changes: a server may hold 50k–1M idle sockets, so memory and file descriptors matter more than CPU. Authenticate during the handshake, rate-limit messages, and degrade gracefully (fall back to polling). Choose the simplest tool: SSE for one-way feeds, WebSockets for chat/games/collaboration.",
    ],
    steps: [
      { t: 'Upgrade', d: 'Client opens HTTP, asks to upgrade to WebSocket.' },
      { t: 'Hold the socket', d: 'The server keeps the connection and records which user owns it.' },
      { t: 'Publish', d: 'An event is published to the backplane.' },
      { t: 'Push', d: 'The server holding that user’s socket sends it instantly.' },
    ],
    tryIt: ['Short polling every 5 s: note delay and empty replies.', 'Lower the interval to 1 s: delay falls, wasted requests rise.', 'Switch to WebSocket: near-zero delay.', 'Think: what breaks when the server restarts?'],
    terms: [{ t: 'Full-duplex', d: 'Both sides can send at any time.' }, { t: 'Backplane', d: 'Shared pub/sub that routes messages between servers.' }, { t: 'Heartbeat', d: 'Periodic ping to detect dead connections.' }],
    use: ['Chat, notifications, collaborative editing.', 'Live dashboards, tickers, multiplayer games.', 'Delivery/ride tracking.'],
    watch: ['Connection storms after a deploy — reconnect with jitter.', 'Per-connection memory limits capacity.', 'Messages can be lost on disconnect — design resume/replay.'],
    code: { title: 'WebSocket server with Redis fan-out (ws + ioredis)', lang: 'js', src: `const sockets = new Map();                         // userId -> socket on THIS server
wss.on('connection', (ws, req) => { const uid = authenticate(req); sockets.set(uid, ws); ws.on('close', () => { if (sockets.get(uid) === ws) sockets.delete(uid); }); });

sub.subscribe('events');                            // every server listens
sub.on('message', (_, raw) => {
  const { to, payload } = JSON.parse(raw);
  sockets.get(to)?.send(JSON.stringify(payload));   // only the owning server delivers
});
// any service: pub.publish('events', JSON.stringify({ to: 42, payload: { text: 'hi' } }))` },
    real: 'Slack, Discord and WhatsApp Web hold millions of live connections; stock tickers and Figma-style editors use WebSockets, while many dashboards use SSE.',
    quiz: { q: 'Your chat runs on 10 servers. User A’s socket is on server 3; a message arrives at server 7. What routes it?', options: ['A pub/sub layer delivers it to server 3', 'The load balancer forwards it to server 3', 'Sticky sessions send it to server 3'], answer: 0, why: 'Sockets are tied to a specific server; a shared pub/sub layer lets any server publish and the right one deliver.', notes: ['', 'It routes client connections. It does not pass messages between servers.', 'They keep a client on its server, but the message came from another user on server 7.'] },
  },
  {
    id: 'search', n: 36, cat: 'database', icon: '🔎', title: 'Search & inverted indexes',
    tagline: 'How “find all documents containing…” stays fast at any size.',
    problem: "`WHERE description LIKE '%fast car%'` scans every row and can't use a B-tree index. It also can't rank, stem (“cars” → “car”) or tolerate typos. It collapses at a million rows.",
    idea: [
      "Search engines flip the data structure. A normal (forward) index maps document → words. An **inverted index** maps **word → list of documents** containing it (a **posting list**). To answer “fast car” you look up two lists and **intersect** them — touching only matching entries, not the whole corpus.",
      "Before indexing, text goes through **analysis**: lowercasing, tokenisation, stop-word removal, **stemming/lemmatisation**, synonyms. Results are then **ranked** by relevance — TF-IDF or **BM25**: rare words count more, repeats count more but with diminishing returns, and a match in a short field counts for more than in a long one — plus optional boosts (recency, popularity). Extras: prefix/autocomplete, fuzzy matching (edit distance), facets and filters.",
      "At scale, an index is split into **shards** (lesson 12) with **replicas** (lesson 11); queries fan out and results merge. Engines like **Elasticsearch/OpenSearch, Solr, Lucene, Typesense, Meilisearch** do this. Treat search as a **derived, eventually consistent read model** (lesson 24): your database stays the source of truth and a pipeline (CDC/events) keeps the index updated — don't use it as your primary store.",
    ],
    steps: [
      { t: 'Analyse', d: 'Normalise text into tokens.' },
      { t: 'Index', d: 'Append doc id to each token’s posting list.' },
      { t: 'Query', d: 'Analyse the query; fetch posting lists.' },
      { t: 'Intersect & rank', d: 'Combine lists, score with BM25, return top-k.' },
    ],
    tryIt: ['Search “fast car” with AND: two lists intersected.', 'Switch to OR: more results.', 'Try a term that appears nowhere.', 'Compare docs scanned vs postings touched.'],
    terms: [{ t: 'Posting list', d: 'Sorted list of doc ids for a term.' }, { t: 'BM25', d: 'Standard relevance scoring function.' }, { t: 'Stemming', d: 'Reducing words to their root form.' }],
    use: ['Product, site and log search.', 'Autocomplete and faceted filtering.', 'Anything needing relevance ranking or typo tolerance.'],
    watch: ['Index lags the source of truth (eventual consistency).', 'Mapping/analyzer changes often require a full reindex.', 'Don’t treat it as a primary database.'],
    code: { title: 'Elasticsearch query: relevance + filter', lang: 'js', src: `await es.search({
  index: 'products',
  query: {
    bool: {
      must:   [{ match: { description: { query: 'fast car', fuzziness: 'AUTO' } } }], // BM25-ranked, typo tolerant
      filter: [{ term: { in_stock: true } }, { range: { price: { lte: 500 } } }],     // cheap, cacheable
    },
  },
  size: 10,
});` },
    real: 'Lucene powers Elasticsearch, Solr and OpenSearch; Wikipedia, Netflix and Uber use them for site, catalogue and log search. Postgres full-text search suffices for modest needs.',
    quiz: { q: 'What does an inverted index store?', options: ['Word → documents that contain it', 'Document → words that it contains', 'Document → a relevance score'], answer: 0, why: 'Mapping each term to its posting list lets a query jump straight to matching documents.', notes: ['', 'That is a forward index. To search, you would have to scan every document.', 'Scores depend on the query, so they are calculated at search time.'] },
  },
  {
    id: 'feature-flags', n: 37, cat: 'reliability', icon: '🚩', title: 'Feature flags',
    tagline: 'Separate “deployed” from “released”.',
    problem: "A big feature is half-finished but the branch is two weeks old and full of merge conflicts. When you finally ship it, it breaks for everyone and rollback means a full redeploy.",
    idea: [
      "A **feature flag** is a runtime conditional — `if (flags.newCheckout(user))` — controlled outside the code. You merge and deploy unfinished work **dark** (off), then turn it on for **internal users → beta customers → 1% → 10% → 100%**. Deploy becomes a non-event; release becomes a business decision.",
      "Key capabilities: **percentage rollouts** using a stable hash of the user id (so each user gets a consistent experience), **targeting** by segment, region, plan or device, **kill switches** that disable a misbehaving feature in seconds with no deploy, **A/B experiments**, and **permission/entitlement** toggles. Types: release flags (short-lived), ops flags (long-lived kill switches), experiment flags, permission flags.",
      "Discipline is essential: flags are **technical debt**. Give each an owner and expiry, remove them after rollout, avoid nesting flags, test both branches, evaluate **locally from cached rules** (fast and safe if the flag service is down), and default to a safe value on failure. Tools: LaunchDarkly, Unleash, Flagsmith, OpenFeature, or a simple config table.",
    ],
    steps: [
      { t: 'Wrap the change', d: 'Code both paths behind a flag; ship it off.' },
      { t: 'Enable for insiders', d: 'Dogfood in production.' },
      { t: 'Ramp up', d: 'Increase percentage while watching error metrics.' },
      { t: 'Clean up', d: 'Delete the flag and old code path.' },
    ],
    tryIt: ['Set rollout to 10% with the bug on: few users erroring.', 'Raise to 100%: everyone hits the bug.', 'Press the kill switch: instant recovery.', 'Turn on “beta testers always” to see targeting.'],
    terms: [{ t: 'Dark launch', d: 'Deploy code that isn’t yet visible to users.' }, { t: 'Kill switch', d: 'Flag that disables a feature instantly.' }, { t: 'Sticky bucketing', d: 'Hashing the user id so assignment doesn’t flip.' }],
    use: ['Gradual rollouts and canaries (lesson 27).', 'Trunk-based development.', 'Emergency off-switches for risky dependencies.'],
    watch: ['Stale flags rot — set expiry dates.', 'Combinatorial explosion of flag states.', 'Evaluate flags without a network call on the hot path.'],
    code: { title: 'Deterministic percentage rollout', lang: 'js', src: `import crypto from 'node:crypto';

function bucket(userId, flag) {                     // stable 0..99 per user per flag
  const h = crypto.createHash('sha1').update(\`\${flag}:\${userId}\`).digest().readUInt32BE(0);
  return h % 100;
}
function isEnabled(flag, user) {
  const rule = rules[flag];                         // cached locally, refreshed in background
  if (!rule || rule.killed) return false;           // safe default
  if (rule.betaUsers?.includes(user.id)) return true;
  return bucket(user.id, flag) < rule.percent;
}` },
    real: 'Facebook (Gatekeeper), Netflix and Google ship with flags and dark launches daily; OpenFeature is a vendor-neutral standard.',
    quiz: { q: 'A newly released feature is failing in production. Fastest safe mitigation with flags?', options: ['Turn the flag off', 'Roll back to the previous build', 'Reduce the rollout to 50%'], answer: 0, why: 'A kill switch disables the feature at runtime within seconds, with no build or deploy.', notes: ['', 'It works, but takes minutes and also removes every other change in that build.', 'Half of your users would still have the broken feature.'] },
  },
  {
    id: 'oauth-jwt', n: 38, cat: 'architecture', icon: '🪪', title: 'OAuth 2.0 & JWT',
    tagline: 'Let apps act for users without ever seeing their password.',
    problem: "A third-party app wants to read a user’s calendar. Sharing the password is insane. And once you have many services, calling the session database on every request doesn’t scale.",
    idea: [
      "**OAuth 2.0** is a delegation framework: the user authorises an app to access specific resources (**scopes**) on their behalf, and the app receives a **token** rather than credentials. The recommended web/mobile flow is **Authorization Code + PKCE**: redirect to the auth server, user logs in and consents, the app gets a one-time **code**, and exchanges it on a back channel for an **access token** (short-lived) and **refresh token** (long-lived, rotated). **OpenID Connect (OIDC)** adds an ID token saying *who* the user is — that’s “Sign in with Google”.",
      "A **JWT** is a common access-token format: `header.payload.signature`, each Base64URL-encoded. The payload holds **claims** (`sub`, `exp`, `aud`, `iss`, `scope`). Because it's **signed** (HS256 with a shared secret, or RS256/ES256 with a private key and public JWKS), any service can verify it **locally** without calling the auth server — ideal for microservices (lesson 22). Prefer the private/public key pair there: with a shared secret, every service that can verify a token can also forge one.",
      "Pitfalls: a JWT is signed, **not encrypted** — don't put secrets in it. It can't be revoked before expiry, so keep access tokens **short (5–15 min)** and rotate refresh tokens. Always verify signature, `exp`, `aud` and `iss`; reject `alg: none`; store tokens safely (HttpOnly cookies beat localStorage because scripts cannot read them, but cookies then need CSRF protection); and use **opaque tokens + introspection** when instant revocation matters. Don’t roll your own auth — use a proven provider/library.",
    ],
    steps: [
      { t: 'Authorize', d: 'App redirects the user to the auth server with scopes and a PKCE challenge.' },
      { t: 'Consent & code', d: 'User logs in; the app receives a short-lived code.' },
      { t: 'Token exchange', d: 'App swaps the code (+ verifier) for tokens.' },
      { t: 'Call the API', d: 'Bearer token; the API verifies signature and claims locally.' },
    ],
    tryIt: ['Click Next step through the flow.', 'Tick “Attacker edits payload”: signature check fails.', 'Change the role issued and see the signature change.', 'Slide the lifetime up and watch the risk stat.'],
    terms: [{ t: 'Scope', d: 'A specific permission the token grants.' }, { t: 'PKCE', d: 'Proof key that stops stolen auth codes being redeemed.' }, { t: 'JWKS', d: 'Published public keys used to verify signatures.' }],
    use: ['Third-party access and “Sign in with…”.', 'Stateless auth between microservices.', 'Mobile and single-page apps.'],
    watch: ['Never accept unsigned tokens (`alg: none`) or skip `aud`/`iss` checks.', 'Long-lived JWTs can’t be revoked.', 'Avoid the deprecated implicit flow.'],
    code: { title: 'Verify a JWT in Express (jose)', lang: 'js', src: `import { createRemoteJWKSet, jwtVerify } from 'jose';
const JWKS = createRemoteJWKSet(new URL('https://auth.example.com/.well-known/jwks.json'));

export async function requireAuth(req, res, next) {
  try {
    const token = (req.get('authorization') || '').replace('Bearer ', '');
    const { payload } = await jwtVerify(token, JWKS, { issuer: 'https://auth.example.com', audience: 'orders-api' });
    if (!payload.scope?.split(' ').includes('orders:read')) return res.sendStatus(403);
    req.user = payload; next();
  } catch { res.sendStatus(401); }
}` },
    real: 'Google, GitHub, Okta, Auth0 and Keycloak all implement OAuth 2.0/OIDC; AWS Cognito and Firebase Auth issue JWTs.',
    quiz: { q: 'Can a client read the contents of a signed (JWS) JWT?', options: ['Yes, it is only encoded and signed, so keep secrets out', 'No, it is encrypted with the server’s key', 'Only if the client has the public key'], answer: 0, why: 'The signature guarantees integrity, not secrecy. Anyone can decode the payload.', notes: ['', 'A signature is not encryption. You can decode the payload with one line of code.', 'The public key is for checking the signature. Reading needs no key at all.'] },
  },
  {
    id: 'chaos', n: 39, cat: 'reliability', icon: '🐒', title: 'Chaos engineering',
    tagline: 'Break things on purpose, before they break on their own.',
    problem: "You added retries, fallbacks and circuit breakers — but have they ever actually been exercised? Untested failure handling usually fails the first time it’s needed, at 3 a.m.",
    idea: [
      "**Chaos engineering** is disciplined experimentation: inject realistic failures into a system and observe whether it keeps meeting its goals. The method: define **steady state** (a business metric like checkout success rate), form a **hypothesis** (“we survive losing one cache node”), **inject** the fault with a limited **blast radius**, **observe** the metric, then **fix** what you learn and automate it.",
      "Typical faults: kill instances or pods, add latency, drop packets, exhaust CPU/disk, fail a dependency, expire certificates, black-hole a whole availability zone or region (lesson 30), corrupt DNS (lesson 21). It validates the earlier reliability lessons — timeouts, circuit breakers, bulkheads, health checks, failover, graceful degradation — under real conditions.",
      "Run safely: start in **staging**, get stakeholder buy-in, have an **abort button** and good monitoring (lessons 18, 28), begin with small blast radius, avoid peak times at first, and graduate to production — where the real behaviour is. **Game days** (planned failure drills with the on-call team) build human response skills too. It is not random vandalism; every experiment has a hypothesis and a rollback.",
    ],
    steps: [
      { t: 'Define steady state', d: 'Pick a metric reflecting user experience.' },
      { t: 'Hypothesise', d: 'State what should happen under a specific failure.' },
      { t: 'Inject fault', d: 'Small blast radius, abort plan ready.' },
      { t: 'Learn & fix', d: 'Falsified hypothesis = a bug found cheaply.' },
    ],
    tryIt: ['Kill the Database with no fallback: checkout fails.', 'Enable the cache fallback and retry the experiment.', 'Kill Recs with and without “optional”.', 'Kill the API: no hypothesis survives a SPOF.'],
    terms: [{ t: 'Blast radius', d: 'The amount of the system an experiment can affect.' }, { t: 'Game day', d: 'A scheduled drill simulating an incident.' }, { t: 'Steady state', d: 'Normal, measurable system behaviour.' }],
    use: ['Validating failover, retries and degradation.', 'Training on-call engineers.', 'Gaining confidence before big launches.'],
    watch: ['Never experiment without monitoring and an abort switch.', 'Don’t start in production with a large blast radius.', 'Fix findings — an unfixed result is just an outage waiting.'],
    code: { title: 'AWS FIS experiment template (kill 20% of instances)', lang: 'json', src: `{
  "description": "Terminate 20% of web instances; abort if checkout success < 98%",
  "roleArn": "arn:aws:iam::123456789012:role/fis-experiments",
  "targets": { "web": { "resourceType": "aws:ec2:instance", "selectionMode": "PERCENT(20)",
                        "resourceTags": { "role": "web" } } },
  "actions": { "kill": { "actionId": "aws:ec2:terminate-instances", "targets": { "Instances": "web" } } },
  "stopConditions": [ { "source": "aws:cloudwatch:alarm", "value": "arn:aws:cloudwatch:...:checkout-success-low" } ]
}` },
    real: 'Netflix created Chaos Monkey and the Simian Army; Amazon, Google and Microsoft run regular game days; Gremlin, Litmus and AWS FIS productise it.',
    quiz: { q: 'What turns a random failure into a chaos experiment?', options: ['A metric, a hypothesis, a small scope and a way to stop', 'Running it in production without telling the team', 'A tool that breaks things at random'], answer: 0, why: 'The scientific method — measurable hypothesis and controlled scope — is what makes it engineering, not vandalism.', notes: ['', 'That is an incident. Experiments are announced and controlled.', 'Random failure with nothing to measure teaches you very little.'] },
  },
  {
    id: 'finops', n: 40, cat: 'architecture', icon: '💸', title: 'Cost optimisation (FinOps)',
    tagline: 'Scalable is not the same as affordable.',
    problem: "Traffic doubled and the cloud bill tripled. Finance asks which feature costs what, and nobody can answer. Half the servers are idle most of the day.",
    idea: [
      "Every architectural decision has a **price**: compute, storage, network egress, managed-service fees, observability data. **FinOps** treats cost as a first-class metric alongside latency and availability: measure it, attribute it, and optimise it continuously. Track **unit economics** — cost per request, per user or per order — instead of only the monthly total, so growth that is profitable looks different from growth that is wasteful.",
      "The big levers: **right-size** instances (many sit at 10–30% utilisation); **autoscale** to demand instead of provisioning for peak (lesson 4); **commit** to reserved instances/savings plans for the steady baseline; use **spot/preemptible** capacity for fault-tolerant work (batch, queues — lesson 8); **cache and CDN** to cut compute and egress (lessons 5–6); **tier storage** (hot → infrequent → archive) with lifecycle rules; and control **data transfer** — cross-AZ/region traffic and NAT gateways are classic surprises. Delete orphaned volumes, snapshots and idle load balancers.",
      "Culture matters as much as tools: **tag** everything by team/service/environment, show teams their own cost (showback/chargeback), set **budgets and anomaly alerts**, and review regularly. And weigh engineering time: a $200/month saving isn't worth a week of work; a 40% cut on a $200k bill is. Avoid sacrificing reliability or developer productivity for pennies.",
    ],
    steps: [
      { t: 'Measure', d: 'Tag resources; break cost down by service and environment.' },
      { t: 'Eliminate waste', d: 'Idle, over-provisioned and orphaned resources.' },
      { t: 'Optimise rates', d: 'Reservations, savings plans, spot.' },
      { t: 'Design for cost', d: 'Caching, tiering, efficient data flows; review continuously.' },
    ],
    tryIt: ['Raise peak traffic and see which slice dominates.', 'Switch compute from on-demand to reserved to spot mix.', 'Tick autoscale: fewer instances paid for.', 'Add CDN and storage tiering; compare the unit cost.'],
    terms: [{ t: 'Unit economics', d: 'Cost per request/user/order.' }, { t: 'Savings plan', d: 'Discount in exchange for a usage commitment.' }, { t: 'Egress', d: 'Data leaving the cloud/region — often expensive.' }],
    use: ['Any system with a growing cloud bill.', 'Capacity planning and architecture reviews.', 'Pricing and margin analysis.'],
    watch: ['Over-optimising can hurt reliability (spot for stateful work).', 'Hidden costs: data transfer, logging, managed-service premiums.', 'Savings need ownership — tag and assign.'],
    code: { title: 'Cost guardrails: lifecycle rule and budget alert (Terraform)', lang: 'hcl', src: `resource "aws_s3_bucket_lifecycle_configuration" "logs" {
  bucket = aws_s3_bucket.logs.id
  rule {
    id     = "tier-and-expire"
    status = "Enabled"
    filter {}                       # every object
    transition {
      days          = 30
      storage_class = "STANDARD_IA"
    }
    transition {
      days          = 90
      storage_class = "GLACIER"
    }
    expiration { days = 365 }
  }
}
resource "aws_budgets_budget" "team_api" {
  name         = "api-monthly"
  budget_type  = "COST"
  limit_amount = "5000"
  limit_unit   = "USD"
  time_unit    = "MONTHLY"
  notification {
    comparison_operator        = "GREATER_THAN"
    threshold                  = 80
    threshold_type             = "PERCENTAGE"
    notification_type          = "ACTUAL"
    subscriber_email_addresses = ["team@example.com"]
  }
}` },
    real: 'The FinOps Foundation codifies the practice; a Prime Video team cut the cost of one monitoring service by about 90% by consolidating a distributed pipeline, a reminder to question architecture fashion.',
    quiz: { q: 'Which metric best shows whether growth is healthy for your cloud spend?', options: ['Cost per request or per customer', 'Total monthly bill', 'Average CPU utilisation'], answer: 0, why: 'A rising bill can be fine if unit cost is falling; unit economics separates efficient growth from waste.', notes: ['', 'It rises with growth, so it cannot tell healthy growth from waste.', 'It helps you size servers, but does not link cost to business value.'] },
  },
];
