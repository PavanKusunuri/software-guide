# Playbook Tracker (single source of truth)

> Read THIS file first. Do not scan `src/` to find out what exists.
> Update it in the same commit as any lesson change. Last updated: 2026-12-09.

## State
- Branch: `main` only. Lessons done: **50** (n=1..50). Next lesson number: **51**.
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

## Backlog (pick next batch from here, 10 at a time; mirror in `NEXT_UP`)
Two-phase commit & distributed locks · Kafka internals & log compaction · Gossip protocols · Rate-limit algorithms in depth · Data lakes & stream processing · Multi-tenancy · Edge computing & serverless · HTTP/2, HTTP/3 & QUIC · Event sourcing · LLM & RAG system design · Secrets management · Disaster recovery (RPO/RTO) · SQL vs NoSQL · Clocks & ordering · Observability (logs/metrics/traces)

Case studies (separate menu, not playbook): Uber, YouTube/Twitch, Twitter/X, Stripe, Dropbox, Ticketmaster.

## Batch log
- 41-50 · main · transactions, consistent hashing, Raft, SLOs, OWASP, stampede, migrations, feed fan-out, outbox, backpressure · build ok, demos smoke-tested
