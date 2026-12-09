# Playbook Tracker (single source of truth)

> Read THIS file first. Do not scan `src/` to find out what exists.
> Update it in the same commit as any lesson change. Last updated: 2026-12-09 (batch 2).

## State
- Branch: `main` only. Lessons done: **80** (n=1..80). Next lesson number: **81**.
- Build: `npx vite build` passes. Counts shown in `src/App.jsx` (tag) and `src/components/Hero.jsx` (text).

## File map (where each batch lives)
| n | Content file (`src/playbook/content/`) | Demo file (`src/playbook/demos/`) |
|---|---|---|
| 1-8 | scale.js | scale1.jsx, scale2.jsx |
| 9-14 | database.js | db1.jsx, db2.jsx |
| 15-20 | reliability.js | rel1.jsx, rel2.jsx |
| 21-30 | more.js | more1.jsx, more2.jsx |
| 31-40 | more2.js | more3.jsx |
| 41-50 | more3.js | more4.jsx |
| 51-60 | more4.js | more5.jsx |
| 61-70 | more5.js | more6.jsx |
| 71-80 | more6.js | more7.jsx |

Wiring per new batch (4 edits): `content/index.js` (import + spread + NEXT_UP), `demos/index.js` (import + map ids), counts in App.jsx / Hero.jsx, this file.

## Lessons
| n | id | cat | title | status |
|---|----|-----|-------|--------|
| 31-40 | service-mesh, saga, leader-election, bloom-filters, realtime, search, feature-flags, oauth-jwt, chaos, finops | mixed | previous batch | done |
| 41 | transactions | database | Transactions & isolation levels | done |
| 42 | consistent-hashing | database | Consistent hashing | done |
| 43 | raft | architecture | Consensus & Raft | done |
| 44 | slo | reliability | SLIs, SLOs & error budgets | done |
| 45 | owasp | architecture | OWASP Top 10 essentials | done |
| 46 | cache-stampede | scale | Cache stampede & invalidation | done |
| 47 | zero-downtime-migrations | database | Zero-downtime migrations | done |
| 48 | feed-fanout | architecture | News feed fan-out | done |
| 49 | outbox-cdc | architecture | Transactional outbox & CDC | done |
| 50 | backpressure | reliability | Backpressure & load shedding | done |
| 51 | two-phase-commit | architecture | Two-phase commit & distributed locks | done |
| 52 | kafka-internals | architecture | Kafka internals & log compaction | done |
| 53 | gossip | architecture | Gossip protocols | done |
| 54 | rate-limit-algos | scale | Rate-limit algorithms in depth | done |
| 55 | data-lakes | database | Data lakes, warehouses & stream processing | done |
| 56 | multi-tenancy | architecture | Multi-tenancy | done |
| 57 | edge-serverless | scale | Edge computing & serverless | done |
| 58 | http-quic | scale | HTTP/2, HTTP/3 & QUIC | done |
| 59 | event-sourcing | architecture | Event sourcing | done |
| 60 | llm-rag | architecture | LLM & RAG system design | done |
| 61 | secrets | architecture | Secrets management | done |
| 62 | disaster-recovery | reliability | Disaster recovery: RPO & RTO | done |
| 63 | sql-vs-nosql | database | SQL vs NoSQL: choosing a store | done |
| 64 | clocks | architecture | Clocks & ordering | done |
| 65 | observability | reliability | Observability: logs, metrics & traces | done |
| 66 | crdt-offline | architecture | CRDTs & offline-first | done |
| 67 | kubernetes-internals | scale | Kubernetes internals | done |
| 68 | api-design | architecture | API design: REST, GraphQL & gRPC | done |
| 69 | zero-trust | architecture | Zero trust & mTLS | done |
| 70 | ml-serving | scale | ML model serving | done |
| 71 | schema-evolution | architecture | Schema evolution & compatibility | done |
| 72 | search-ranking | database | Search relevance & ranking | done |
| 73 | time-series | database | Time-series databases | done |
| 74 | graph-databases | database | Graph databases | done |
| 75 | payment-ledger | architecture | Payment systems & ledgers | done |
| 76 | notifications | architecture | Notification systems | done |
| 77 | geospatial | database | Geospatial indexing | done |
| 78 | video-streaming | scale | Video streaming pipelines | done |
| 79 | platform-iac | reliability | Platform engineering & IaC | done |
| 80 | data-privacy | architecture | Data privacy & GDPR engineering | done |

## Backlog (pick next batch from here, 10 at a time; mirror in `NEXT_UP`)
Bulk import/export · Mobile app architecture · WebRTC & peer-to-peer · Message ordering & exactly-once · Database internals (B-trees, LSM) · Caching at CPU/OS level · API rate plans & monetisation · Blockchain basics · Capacity planning · Service discovery · Distributed file systems · Workflow engines

Case studies (separate menu, not playbook): Uber, YouTube/Twitch, Twitter/X, Stripe, Dropbox, Ticketmaster.

## Batch log
- 41-50 · main · transactions, consistent hashing, Raft, SLOs, OWASP, stampede, migrations, feed fan-out, outbox, backpressure · build ok, demos smoke-tested
- 51-60 · main · 2PC/locks, Kafka, gossip, rate-limit algos, data lakes, multi-tenancy, edge/serverless, HTTP/QUIC, event sourcing, LLM/RAG · build ok, demos smoke-tested
- 61-70 · main · secrets, DR, SQL vs NoSQL, clocks, observability, CRDTs, Kubernetes, API design, zero trust, ML serving · build ok, demos smoke-tested
- 71-80 · main · schema evolution, search ranking, time-series, graph DBs, payments/ledger, notifications, geospatial, video streaming, platform/IaC, data privacy · build ok, demos smoke-tested
