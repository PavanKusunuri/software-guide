# System-design coverage

> Written by `node scripts/audit-system-design.mjs` from `scripts/system-design-topics.mjs`. Do not edit by hand.
> Every place below is checked against the real pages of the site.

**207 of 207 topics covered.** 104 were already here, 23 were extended and 80 were added in December 2026: 19 Playbook lessons, 32 design problems, 5 machine-coding problems, 16 trade-off sheets and the Library (23 pages).

The status compares with the guide as it was before the comparison. "Covered" means that there is a page that teaches it, checked twice: first against the list of topics, then row by row against the text of the linked pages. It does not mean that every article linked in a collection was read.

## Sources

| Key | Collection |
|---|---|
| P | [donnemartin/system-design-primer](https://github.com/donnemartin/system-design-primer) |
| K | [karanpratapsingh/system-design](https://github.com/karanpratapsingh/system-design) |
| A | [binhnguyennus/awesome-scalability](https://github.com/binhnguyennus/awesome-scalability) |
| G | [design-gurus/grokking-system-design](https://github.com/design-gurus/grokking-system-design) |
| C | [checkcheckzz/system-design-interview](https://github.com/checkcheckzz/system-design-interview) |
| M | [madd86/awesome-system-design](https://github.com/madd86/awesome-system-design) |
| E | [kilimchoi/engineering-blogs](https://github.com/kilimchoi/engineering-blogs) |

## Foundations: numbers & networking

| Topic | Found in | Status | Where |
|---|---|---|---|
| Back-of-the-envelope estimation, powers of two | P K G C | already here | Estimation toolkit `/interview/estimate` |
| Latency numbers and tail latency | P A G C | extended | Tail latency & hedged requests `/playbook/tail-latency`<br>Estimation toolkit `/interview/estimate` |
| Performance vs scalability, latency vs throughput, Little’s law | P K A | **added** | Performance, scalability, latency & throughput `/playbook/latency-throughput` |
| IP addresses, public/private, subnets, NAT, reverse DNS | K | extended | IP addresses, ports & subnets `/playbook/ip-addresses`<br>L4 vs L7, proxies and NAT `/cs/load-balancing-l4-l7` |
| Availability in nines, series vs parallel, active-active / active-passive | P K A | **added** | Availability maths: series & parallel `/playbook/availability-math` |
| SLA, SLO, SLI, error budgets | K A | already here | SLIs, SLOs & error budgets `/playbook/slo` |
| OSI model, IP, TCP vs UDP, HTTP/1.1, 2 and 3 | P K | extended | Sheet: The network layers (OSI and TCP/IP) `/interview/cheats?c=osi`<br>TCP vs UDP `/cs/tcp-udp`<br>HTTP/1.1, HTTP/2, HTTP/3 `/cs/http-evolution`<br>HTTP/2, HTTP/3 & QUIC `/playbook/http-quic` |
| Forward proxy, reverse proxy, L4 vs L7 | P K G A | extended | Reverse proxies `/playbook/reverse-proxy`<br>L4 vs L7, proxies and NAT `/cs/load-balancing-l4-l7`<br>Sheet: Load balancer, reverse proxy or API gateway? `/interview/cheats?c=edge` |
| REST vs GraphQL vs gRPC / RPC | P K G M | already here | API communication styles `/playbook/api-styles` |
| DNS | P K A | already here | DNS & GeoDNS `/playbook/dns` |
| Load balancing | P K G A M | already here | Load balancer `/playbook/load-balancer` |
| CDN | P K G A C | already here | CDN `/playbook/cdn` |
| Vertical vs horizontal scaling | P K G A | already here | Vertical vs Horizontal scaling `/playbook/vertical-horizontal` |
| Stateless services | P A | already here | Multiple servers (stateless design) `/playbook/multiple-servers` |
| Auto scaling | A | already here | Auto scaling `/playbook/auto-scaling` |
| Long polling, WebSockets, SSE | K G | already here | WebSockets & real-time `/playbook/realtime` |
| API gateway & BFF | K G A | already here | API gateway `/playbook/api-gateway` |

## Databases & storage

| Topic | Found in | Status | Where |
|---|---|---|---|
| SQL vs NoSQL; key-value, document, wide-column, graph, time-series | P K A G C M | already here | SQL vs NoSQL: choosing a store `/playbook/sql-vs-nosql`<br>Graph databases `/playbook/graph-databases`<br>Time-series databases `/playbook/time-series` |
| Normalisation, denormalisation, N+1 | P K | already here | Normalisation and schema design `/cs/normalisation`<br>The N+1 query problem `/playbook/n-plus-one`<br>ER Modelling, Normalisation & Denormalisation `/dev-sql/normalization` |
| Materialised views and precomputed results | K | **added** | Materialised views & precomputed results `/playbook/materialized-views` |
| ACID vs BASE, transactions, isolation levels | P K A | already here | ACID properties `/playbook/acid`<br>Transaction isolation levels `/playbook/isolation-levels`<br>ACID vs BASE and CAP/PACELC `/foundations/acid-vs-base` |
| Write-ahead log, B-tree vs LSM tree | G | already here | Write-ahead logging (WAL) `/playbook/wal`<br>LSM trees vs B-trees `/cs/lsm-vs-btree`<br>How indexes work: B-trees `/cs/btree-index` |
| Index structures: B-tree, LSM, hash, inverted, dense and sparse | K G | **added** | Sheet: Which index structure? `/interview/cheats?c=index-types` |
| Write-through / write-behind / write-around, refresh-ahead, eviction | P K G | extended | Cache write policies & eviction `/playbook/cache-policies`<br>Sheet: Caching strategies `/interview/cheats?c=cache-strategy` |
| Consistent hashing with virtual nodes | K A G C | already here | Consistent hashing `/playbook/consistent-hashing` |
| Geohashing & quadtrees | K G A | already here | Geospatial indexing `/playbook/geospatial` |
| Object, block, file storage; RAID; erasure coding; HDFS | K A G M | **added** | Block, file & object storage, RAID & erasure coding `/playbook/storage-types` |
| Zero-downtime schema & data migrations | A | already here | Zero-downtime migrations `/playbook/zero-downtime-migrations` |
| Indexes | P K G | already here | Indexes `/playbook/indexes` |
| Replication (primary-replica, sync vs async) | P K G A | already here | Database replication `/playbook/replication` |
| Sharding & federation | P K G A | already here | Sharding `/playbook/sharding`<br>Sheet: Sharding strategies `/interview/cheats?c=sharding` |
| Connection pooling | A | already here | Connection pooling `/playbook/connection-pooling` |
| Cache-aside & distributed caching | P K G A | already here | Redis cache `/playbook/redis-cache` |
| Bloom filters | G | already here | Bloom filters `/playbook/bloom-filters` |
| Search & inverted index | A G | already here | Search & inverted indexes `/playbook/search` |
| Disaster recovery: backup, RTO, RPO | K A | already here | Backup + failover `/playbook/backup-failover` |

## Distributed systems

| Topic | Found in | Status | Where |
|---|---|---|---|
| Consistency patterns (strong, read-your-writes, eventual, weak) & PACELC | P K A G C | extended | Sheet: How fresh must a read be? `/interview/cheats?c=consistency`<br>Replication, lag and consistency models `/cs/replication-consistency`<br>ACID vs BASE and CAP/PACELC `/foundations/acid-vs-base`<br>Eventual consistency `/playbook/eventual-consistency` |
| Quorum, read repair, hinted handoff | G | **added** | Quorums: N, W and R `/playbook/quorum` |
| Lamport & vector clocks | G | already here | Clocks & ordering `/playbook/clocks` |
| Gossip and membership | G | already here | Gossip protocols `/playbook/gossip` |
| Heartbeats, failure detection, split brain | G K P | extended | Heartbeats & failure detection `/playbook/failure-detection`<br>Leader election `/playbook/leader-election` |
| Consensus: Raft & Paxos | A G C | extended | Consensus & Raft `/playbook/raft`<br>Paxos `/library/paxos` |
| Distributed locks, fencing, optimistic vs pessimistic | A G | already here | Distributed locking `/playbook/distributed-locks`<br>Optimistic vs pessimistic locking `/playbook/locking` |
| Two-phase & three-phase commit | K G C | extended | Two-phase commit & distributed locks `/playbook/two-phase-commit`<br>Sheet: Two-phase commit or saga? `/interview/cheats?c=transactions` |
| Unique ID generation (Snowflake) | G C A | already here | Unique ID generator `/problems/id-generator` |
| Real-time collaboration: OT & CRDTs | G C | already here | CRDTs & offline-first `/playbook/crdt-offline`<br>Collaborative document editing `/problems/collaborative-docs` |
| Checksums & Merkle trees | G | **added** | Checksums & Merkle trees `/playbook/merkle-trees` |
| Fallacies of distributed computing | C M | **added** | Sheet: The eight fallacies of distributed computing `/interview/cheats?c=fallacies` |
| CAP theorem | P K A G C M | already here | CAP theorem `/playbook/cap-theorem` |
| Leader election | G | already here | Leader election `/playbook/leader-election` |
| Saga | K G | already here | Saga pattern `/playbook/saga` |
| Idempotency | K G | already here | Idempotency keys `/playbook/idempotency` |

## Messaging & data platforms

| Topic | Found in | Status | Where |
|---|---|---|---|
| Kafka internals: partitions, offsets, consumer groups, compaction | A G C M | already here | Kafka internals & log compaction `/playbook/kafka-internals` |
| Delivery semantics, deduplication, poison pills, DLQ | K A | already here | Message delivery semantics `/playbook/delivery-semantics`<br>Dead letter queue (DLQ) `/playbook/dead-letter-queue` |
| Backpressure, throttling & load shedding | P K G A | already here | Backpressure & load shedding `/playbook/backpressure` |
| Transactional outbox & change data capture | G A | already here | Transactional outbox & CDC `/playbook/outbox-cdc`<br>Change Data Capture (CDC) `/playbook/cdc` |
| Stream processing: windows, watermarks | A G M | **added** | Stream windows, late events & watermarks `/playbook/stream-windows` |
| Batch processing: MapReduce, Spark, shuffle | A G C M | **added** | MapReduce, Spark & data skew `/playbook/mapreduce` |
| Top-K, HyperLogLog, Count-Min Sketch | C A | extended | Count-min sketch and HyperLogLog `/foundations/count-min-hll`<br>Top K / trending (heavy hitters) `/problems/top-k` |
| OLTP vs OLAP, columnar storage, warehouse & lake | A M | already here | Data lakes, warehouses & stream processing `/playbook/data-lakes` |
| Event sourcing | K A G | already here | Event sourcing `/playbook/event-sourcing` |
| Queues, task queues | P K G A | extended | Queue + background jobs `/playbook/queues`<br>Sheet: Message queue features, by name `/interview/cheats?c=queue-features` |
| Queue features: FIFO, delayed delivery, filtering, replay | K | **added** | Sheet: Message queue features, by name `/interview/cheats?c=queue-features` |
| Publish-subscribe | K A | already here | Publish–subscribe pattern `/playbook/pub-sub` |
| Event-driven architecture | K A | already here | Event-driven architecture `/playbook/event-driven` |
| CQRS | K G | already here | CQRS `/playbook/cqrs`<br>CQRS (Command Query Responsibility Segregation) `/arch/cqrs` |

## Architecture & operations

| Topic | Found in | Status | Where |
|---|---|---|---|
| Monolith, modular monolith, microservices, SOA/ESB, strangler fig | P K A G M | extended | Modular monolith & the strangler fig `/playbook/strangler-fig`<br>Microservices architecture `/playbook/microservices`<br>Sheet: Monolith vs microservices vs serverless `/interview/cheats?c=arch-style` |
| Service discovery & registry | P K | **added** | Service discovery & registries `/playbook/service-discovery` |
| VMs, containers, functions, orchestration | K A G M | extended | Virtual machines, containers & functions `/playbook/containers-vms`<br>Docker and Kubernetes basics `/foundations/containers-k8s`<br>Kubernetes internals `/playbook/kubernetes-internals`<br>Image layers & build cache `/docker/docker-layers` |
| Multi-tenancy | A | already here | Multi-tenancy `/playbook/multi-tenancy` |
| Feed fan-out: push vs pull | P K G C | already here | News feed: fan-out on write vs read `/playbook/feed-fanout` |
| Distributed scheduling, cron, workflow orchestration | A G | already here | Background workers & job scheduling `/playbook/workers-scheduling`<br>Distributed job scheduler `/problems/job-scheduler` |
| Twelve-Factor App | A | **added** | Sheet: The Twelve-Factor App `/interview/cheats?c=twelve-factor` |
| N-tier architecture | K | already here | Layered Architecture `/arch/layered` |
| Service mesh | K A | already here | Service mesh `/playbook/service-mesh` |
| Circuit breaker | K G A | already here | Circuit breaker `/playbook/circuit-breaker` |
| Timeouts & retries | A | already here | Timeouts + retries `/playbook/timeouts-retries` |
| Bulkheads | A | already here | Bulkheads `/playbook/bulkheads` |
| Rate limiting | K G A | already here | Rate limiting `/playbook/rate-limiting` |
| Distributed tracing | A | already here | Distributed tracing `/playbook/tracing` |
| Monitoring & alerting | A | already here | Monitoring + alerts `/playbook/monitoring` |
| Chaos & resilience engineering | A | already here | Chaos engineering `/playbook/chaos` |
| CI/CD & progressive delivery | A | already here | Blue-green & canary deploys `/playbook/deployments` |
| Multi-region & global traffic | A | already here | Multi-region design `/playbook/multi-region` |

## Security

| Topic | Found in | Status | Where |
|---|---|---|---|
| OAuth 2.0 & OpenID Connect | K G | already here | OAuth 2.0 & JWT `/playbook/oauth-jwt` |
| Single sign-on & SAML | K | **added** | Sheet: Single sign-on: SAML or OpenID Connect? `/interview/cheats?c=sso-saml` |
| SSL, TLS, mTLS | K | already here | HTTPS and TLS `/security/https-tls` |
| Secure coding practices | P M | already here | OWASP Top 10 `/security/owasp-top-10` |
| Secrets & key management | A | already here | Secrets Management `/security/secrets-management` |

## AI systems

| Topic | Found in | Status | Where |
|---|---|---|---|
| Vector search & HNSW | G | **added** | Vector search & HNSW `/playbook/vector-search` |
| Retrieval-augmented generation | G | extended | LLM & RAG system design `/playbook/llm-rag`<br>Company search with AI answers (RAG) `/problems/enterprise-rag` |
| LLM inference: batching, KV cache, GPU scheduling, gateways | G | **added** | Serving LLMs: batching & the KV cache `/playbook/llm-serving` |
| Recommendation systems & feature serving | A G C | extended | Recommendation systems `/playbook/recommendations`<br>ML model serving `/playbook/ml-serving` |
| Distributed model training | A | **added** | Training on many machines `/playbook/distributed-training` |

## Interview method

| Topic | Found in | Status | Where |
|---|---|---|---|
| Step-by-step interview framework with timings | P K G C | already here | Answer framework `/interview/framework` |
| Requirements: functional vs non-functional | K G C | already here | Answer framework `/interview/framework` |
| Common mistakes; junior, senior and staff expectations | G A | already here | Answer framework `/interview/framework`<br>URL shortener `/problems/url-shortener` |
| Study roadmaps (1 day to 3 months) | P G | already here | Study plan `/interview/plan` |
| Flashcards | P G | already here | Flashcards (spaced repetition) `/practice/cards` |

## “X vs Y” decision guides

| Topic | Found in | Status | Where |
|---|---|---|---|
| SQL vs NoSQL; PostgreSQL vs DynamoDB vs Cassandra vs MongoDB | P K G | already here | Sheet: SQL vs NoSQL `/interview/cheats?c=sql-nosql`<br>Sheet: Which database for which job `/interview/cheats?c=db-jobs` |
| Kafka vs RabbitMQ vs SQS vs Kinesis vs Pub/Sub | G K M | extended | Sheet: Kafka vs RabbitMQ vs SQS `/interview/cheats?c=queues`<br>Sheet: AWS, Google Cloud, Azure: what is it called there? `/interview/cheats?c=clouds` |
| Redis vs Memcached | G P | already here | Sheet: Redis vs Memcached `/interview/cheats?c=cache-tech` |
| REST vs gRPC vs GraphQL | P K G | already here | Sheet: REST vs GraphQL vs gRPC `/interview/cheats?c=api`<br>REST vs GraphQL vs gRPC `/cs/rest-graphql-grpc` |
| WebSockets vs SSE vs long polling | K G | already here | Sheet: Polling vs long-polling vs SSE vs WebSocket `/interview/cheats?c=realtime` |
| API gateway vs load balancer vs reverse proxy; L4 vs L7 | P K G | **added** | Sheet: Load balancer, reverse proxy or API gateway? `/interview/cheats?c=edge` |
| Strong vs eventual consistency | P G | already here | Sheet: Replication and consistency `/interview/cheats?c=replication` |
| Optimistic vs pessimistic locking | G | extended | Sheet: Optimistic or pessimistic locking? `/interview/cheats?c=locking`<br>Optimistic vs pessimistic locking `/playbook/locking` |
| Two-phase commit vs saga | G | **added** | Sheet: Two-phase commit or saga? `/interview/cheats?c=transactions` |
| Sharding strategies | K G | already here | Sheet: Sharding strategies `/interview/cheats?c=sharding` |
| Rate-limiting algorithms | K G | extended | Sheet: Which rate-limiting algorithm? `/interview/cheats?c=rate-limits`<br>Rate-limit algorithms in depth `/playbook/rate-limit-algos` |
| Caching strategies | P K G | extended | Sheet: Caching strategies `/interview/cheats?c=cache-strategy`<br>Cache write policies & eviction `/playbook/cache-policies` |
| Object vs block vs file storage | K G | **added** | Sheet: Object, block or file storage? `/interview/cheats?c=storage` |
| Sessions vs JWT vs OAuth | G | **added** | Sheet: Session, JWT or OAuth? `/interview/cheats?c=auth` |
| Monolith vs microservices | K G | already here | Sheet: Monolith vs microservices vs serverless `/interview/cheats?c=arch-style` |
| Push vs pull feeds | G C | **added** | Sheet: Push or pull for feeds? `/interview/cheats?c=feeds` |
| Batch vs stream | G | extended | Sheet: Batch or stream? `/interview/cheats?c=batch-stream`<br>Batch vs stream processing `/foundations/batch-vs-stream` |
| AWS vs GCP vs Azure service names | G | **added** | Sheet: AWS, Google Cloud, Azure: what is it called there? `/interview/cheats?c=clouds` |

## Design questions

| Topic | Found in | Status | Where |
|---|---|---|---|
| URL shortener / Pastebin | P K G C | already here | URL shortener `/problems/url-shortener` |
| Distributed rate limiter | G | already here | Rate limiter `/problems/rate-limiter` |
| Unique ID generator | G C | already here | Unique ID generator `/problems/id-generator` |
| Key-value store / distributed cache | P G C | already here | Key-value store `/problems/kv-store`<br>Distributed cache `/problems/distributed-cache` |
| Typeahead / autocomplete | G | already here | Typeahead / autocomplete `/problems/typeahead` |
| Notification system | G | already here | Notification system `/problems/notification-system` |
| Web crawler | P G C | already here | Web crawler `/problems/web-crawler` |
| Twitter / news feed & search | P K G C | already here | News feed / home timeline `/problems/news-feed`<br>Twitter: Timeline Architecture `/systems/twitter` |
| Reddit: comments, votes, ranking | G M | **added** | Discussion forum (Reddit-style) `/problems/discussion-forum` |
| Social graph / People You May Know / LinkedIn | P G C | **added** | Social graph and “how you are connected” `/problems/social-graph` |
| Discord | G C | already here | Discord: Realtime Communication `/systems/discord` |
| Live comments (Twitch / YouTube Live) | G C | **added** | Live comments (Twitch / YouTube Live) `/problems/live-comments` |
| Dropbox / file sync | G A C | already here | File storage and sync (Dropbox / Drive) `/problems/file-sync`<br>Dropbox: Distributed Storage `/systems/dropbox` |
| Google Docs | G C | already here | Collaborative document editing `/problems/collaborative-docs` |
| Collaborative whiteboard | G | **added** | Collaborative whiteboard (Miro-style) `/problems/whiteboard` |
| S3 object storage | G A | **added** | Object storage (S3-style) `/problems/object-storage` |
| Payment system & ledger | G A | extended | Payment system `/problems/payment-system`<br>Payment systems & ledgers `/playbook/payment-ledger`<br>Razorpay: Payment Infrastructure `/systems/razorpay` |
| Stock exchange | G | already here | Stock exchange / order matching `/problems/stock-exchange` |
| Flash sale & shopping cart | G A | already here | Big sale day: flash sale system `/problems/flash-sale`<br>E-commerce checkout and orders `/problems/ecommerce-checkout` |
| Hotel / Airbnb reservation | G | already here | Hotel / Airbnb reservation `/problems/hotel-reservation` |
| Food delivery | G A | already here | Food delivery (Swiggy / DoorDash) `/problems/food-delivery` |
| Proximity service (Yelp) | G | already here | Proximity search (Yelp / nearby) `/problems/proximity-search` |
| Google Maps | G | **added** | Maps and navigation (Google Maps-style) `/problems/maps-navigation` |
| Leaderboard | G | already here | Real-time leaderboard `/problems/leaderboard` |
| Likes / view counter | G A | **added** | Likes and view counters `/problems/like-counter` |
| Top-K, trending topics, sales rank | P C | **added** | Top K / trending (heavy hitters) `/problems/top-k` |
| Ad click aggregator | G A | already here | Ad click aggregation `/problems/ad-click-aggregation` |
| Ad serving (Google Ads) | G | **added** | Ad serving system `/problems/ad-serving` |
| Metrics and monitoring | G A | already here | Metrics and monitoring system `/problems/metrics-monitoring` |
| Log collection and search | A | **added** | Log collection and search `/problems/log-aggregation` |
| Distributed message queue | G A | already here | Distributed message queue `/problems/message-queue` |
| Job scheduler, reminders | G A | extended | Distributed job scheduler `/problems/job-scheduler`<br>Calendar (Google Calendar-style) `/problems/calendar` |
| Code deployment & CI/CD | G A | **added** | CI/CD and code deployment system `/problems/code-deployment` |
| Online judge | G | **added** | Online judge (LeetCode-style) `/problems/online-judge` |
| Serverless functions (Lambda) | G | **added** | Serverless functions (AWS Lambda-style) `/problems/serverless-platform` |
| Video calls (Zoom) | G | already here | Video conferencing (Zoom / Meet) `/problems/video-conferencing` |
| Email (Gmail) | G A | **added** | Email service (Gmail-style) `/problems/email-service` |
| Calendar | G | **added** | Calendar (Google Calendar-style) `/problems/calendar` |
| Web search engine | G C | **added** | Web search engine (Google-style) `/problems/web-search` |
| Google News | G | **added** | News aggregator (Google News-style) `/problems/news-aggregator` |
| Personal finance (Mint) | P | **added** | Personal finance app (Mint-style) `/problems/personal-finance` |
| Recommendation system | G C | **added** | Recommendation engine (“For you”) `/problems/recommendation-engine` |
| Multiplayer card game | C | **added** | Online card game or chess `/problems/multiplayer-game` |
| ChatGPT / LLM inference platform | G | **added** | AI chat assistant (ChatGPT-style) `/problems/llm-chat` |
| RAG & semantic search | G | **added** | Company search with AI answers (RAG) `/problems/enterprise-rag` |
| AI agent orchestration | G | **added** | AI agent platform (coding or support agent) `/problems/ai-agent-platform` |
| AI code assistant | G | **added** | AI code completion (Copilot-style) `/problems/code-completion` |
| LLM gateway | G | **added** | LLM gateway `/problems/llm-gateway` |
| Model evaluation pipeline | G | **added** | Model evaluation pipeline `/problems/model-evaluation` |
| GPU cluster scheduler | G | **added** | GPU cluster scheduler `/problems/gpu-scheduler` |
| API gateway (as a design question) | G | **added** | API gateway `/problems/api-gateway-design` |
| Content delivery network (as a design question), push vs pull CDN | P K C | **added** | Content delivery network (CDN) `/problems/cdn-design` |
| Scale to millions of users | P | **added** | From one server to millions of users `/problems/one-to-millions` |
| Netflix | K G | already here | Video streaming service (Netflix-style) `/problems/video-streaming`<br>Netflix: Video Streaming, CDN, Caching & Microservices `/systems/netflix` |
| WhatsApp / chat | K G C | extended | Chat app (WhatsApp / Messenger-style) `/problems/chat-messaging`<br>WhatsApp: Erlang, Realtime Messaging, WebSockets & Reliability `/systems/whatsapp` |
| Uber | K G C | already here | Ride hailing (Uber-style) `/problems/ride-hailing`<br>Uber: Real-Time Marketplace `/systems/uber` |
| YouTube | G C | already here | Video sharing platform (YouTube-style) `/problems/video-sharing`<br>YouTube: Video Delivery at Scale `/systems/youtube` |
| Instagram / photo sharing | G C | already here | Instagram: Feed Generation `/systems/instagram` |
| Ticketmaster | G | already here | redBus: Seat Locking, Concurrency & Distributed Transactions `/systems/redbus`<br>Tatkal-style ticket booking `/problems/tatkal-booking` |

## Object-oriented design questions

| Topic | Found in | Status | Where |
|---|---|---|---|
| Hash map | P | **added** | Hash map from scratch `/lld/hash-map` |
| LRU cache | P | already here | LRU cache `/lld/lru-cache` |
| Call centre | P | **added** | Call center `/lld/call-center` |
| Deck of cards | P | **added** | Deck of cards and Blackjack `/lld/blackjack` |
| Parking lot | P | already here | Parking lot `/lld/parking-lot` |
| Chat server | P | **added** | Chat server (object model) `/lld/chat-server` |
| Circular array | P | **added** | Circular array (ring buffer) `/lld/ring-buffer` |
| OOD interview method | C | already here | Answer framework `/interview/framework`<br>Parking lot `/lld/parking-lot` |
| Design patterns | C | already here | Singleton `/patterns/singleton` |

## Landmark systems (papers)

| Topic | Found in | Status | Where |
|---|---|---|---|
| MapReduce | G C | **added** | MapReduce `/library/mapreduce` |
| GFS | G C | **added** | Google File System `/library/gfs` |
| HDFS | G C | **added** | HDFS `/library/hdfs` |
| Bigtable & HBase | G C | **added** | Bigtable `/library/bigtable` |
| Chubby | G C | **added** | Chubby `/library/chubby` |
| ZooKeeper | G C | **added** | ZooKeeper `/library/zookeeper` |
| Dynamo | G C | **added** | Dynamo `/library/dynamo` |
| DynamoDB | G C | **added** | DynamoDB `/library/dynamodb` |
| Cassandra | G C | **added** | Cassandra `/library/cassandra` |
| Spanner | G C | **added** | Spanner `/library/spanner` |
| Aurora | G C | **added** | Amazon Aurora `/library/aurora` |
| Raft | G C | **added** | Raft `/library/raft` |
| Kafka | G C | **added** | Kafka `/library/kafka` |
| Flink & Storm | G C | **added** | Apache Flink `/library/flink` |
| Memcached at Facebook | G C | **added** | Scaling Memcache at Facebook `/library/memcache` |
| Redis internals | G C | **added** | Redis `/library/redis` |
| Lucene & Elasticsearch | G C | **added** | Lucene `/library/lucene` |
| Borg & Kubernetes | G C | **added** | Borg `/library/borg` |
| HNSW | G C | **added** | HNSW `/library/hnsw` |

## Reading library

| Topic | Found in | Status | Where |
|---|---|---|---|
| Engineering articles by topic | A C | **added** | Engineering articles by topic `/library/articles` |
| Company engineering blogs directory | E P C | **added** | Company engineering blogs `/library/blogs` |
| Books & courses | C M A | **added** | Books, courses & references `/library/books` |

## Left out on purpose

| Topic | Found in | Reason |
|---|---|---|
| Interview guides for 122 companies | G | Reported questions change all the time and cannot be verified here; better read at the source. |
| Listings and comparisons of paid courses | G M | Marketing, not teaching material. |
| Team organisation and hiring | A | Outside system design. |
| Tuning of single languages (GC, JVM, Go, Rust) | A | Language specific. Node.js, Django and FastAPI are covered in the Optimization lessons. |
| Catalogue of tools (REST frameworks, hardware load balancers, Hadoop utilities) | M | Out of date quickly; the trade-off sheets explain how to choose. |
| Personal blogs and blogs about a single product | E | The library lists company engineering blogs only and links to the full collection. |
