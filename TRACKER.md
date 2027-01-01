# Playbook Tracker (single source of truth)

> Read THIS file first. Do not scan `src/` to find out what exists.
> Update it in the same commit as any lesson change. Last updated: 2026-12-31 (lessons 138-148, architecture explanations).

## Beginner layer (`src/basics/`) — added 2026-12-30
- For engineers without a computer science background. Plan, coverage and gaps: `docs/PLAIN-ENGLISH-PLAN.md`.
- Start Here (`basics`, param `t`, 19 lessons), "In plain words" blocks (`plain/*.js`, one file per section) and a tappable glossary (`glossary.js`).
- When adding a lesson to a covered section, add its entry in `plain/`. Checks: `src/__tests__/basics.test.js`.

## Full-Stack Skills (`fullstack` section) — added 2026-12-29
- 5 framework-neutral lessons in `src/fullstack/` (content.js, demos.jsx, logic.js, fullstack.css), rendered by `learn/Shell.jsx`: ORM basics, unit testing, UI component testing, coverage, where to deploy.
- N+1, locking, migrations, mocks, the test pyramid, Docker and CI/CD already have pages, so lessons link to them (`related`) instead of repeating them.
- Checks: `src/__tests__/fullstack.test.js` (lesson shape, links, and the claims each simulator makes).

## Labs (`src/labs/`) — added 2026-12-28

- Simulators attached to pages that already existed; no new sections. Pure logic is in `csLogic.js`, `designLogic.js`, `lldLogic.js`; styles in `labs.css` (`lbc-` CS, `lbd-` design, `lbo-` OOD, `lbi-` interview).
- Core CS (through `lessons/widgets.jsx`): race conditions, deadlock, page replacement + garbage collection, scheduling + event loop, TCP, LSM.
- Design Problems (`PROBLEM_LABS` in `design.jsx`): collaborative-docs, web-crawler, typeahead, notification-system, file-sync, job-scheduler.
- Machine Coding (`LLD_LABS` in `lld.jsx`): lru-cache, parking-lot, elevator, rate-limiter-lld, splitwise, vending-machine.
- Java versions: `src/lld/java/*`, shown by `JavaCode.jsx`. Compile and test them with `bash src/lld/java/run-tests.sh`.
- Interview Prep: new "Sample interview" tab (`interview/Sample.jsx`, text in `interview/sample.js`). Story bank: live checks in `lessons/storyChecks.js`.
- Checks: `src/__tests__/labs.test.js`.

## Interview gaps (`src/lessons/gapFill/`) — added 2027-01-01

- Found by comparing about 100 interview points with the site. New lessons: 5 on Java (group `java` in Core CS), 3 interview rounds in Career (debugging and code review, take-home, AI tools), and `llm-basics` in Foundations (group `ai`).
- New simulators on existing pages: `process-thread`, `tcp-udp` (TCP next to UDP), `normalisation`, `resume-deep-dive`. New follow-ups: `normalisation`, `http-evolution`, `lld/elevator`.
- `logic.js` is pure and held to the lessons by `gapFill.test.js`; `labs.jsx` draws it. The Java programs are checked by `node scripts/verify-java-lessons.mjs`.

## JavaScript coding rounds (`jsprep`) — added 2026-12-26

- 7 new lessons, 49 in total: strings/arrays, bitwise, and a sixth group "Coding problems" in `src/jsprep/content/dsa.js` (sliding window, heaps, intervals, graphs, DP).
- Fixed: the `deepEqual` sample now handles cycles, Dates, Maps and Sets.
- Check outputs with `node scripts/verify-jsprep.mjs` (93 checks).
- The Java/JVM questions are in Core CS, group “Java essentials” (`src/lessons/gapFill/java.js`).

## React Machine Coding (`reactbuild` section) — added 2026-12-25
- 15 lessons in `src/reactbuild/` (content.js, demos.jsx, logic.js, vanillaTodo.js, rb.css), same lesson shape as React Deep Dive and rendered by `reactdive/LessonSection.jsx`.
- Covers the frontend machine-coding round: search multi-select, tag input, multi-step form, API data table, six requests with one failing, Kanban rollback, file explorer, toasts, virtual DOM diff, four React bugs, JSX/events/default props, 10,000-seat map with expiring holds, live cursors, changing a Button used by 12 apps, plain-DOM to-do.
- Added with it: GraphQL `graphql-shop-schema` and `graphql-apollo-client`, TypeScript `js-to-ts`, Behavioural `explain-non-technical` and `unrealistic-expectations`.
- Checks: `src/__tests__/reactbuild.test.js` (lesson shape and the pure logic).

## System-design comparison (December 2026)
- Seven public collections compared topic by topic: **`SYSTEM-DESIGN-COVERAGE.md`** (207 topics: 104 already here, 23 extended, 80 added, 0 open).
- That file is generated. Edit `scripts/system-design-topics.mjs`, then run `node scripts/audit-system-design.mjs`; a test fails if it is out of date or a page is missing.
- Done: [x] 13 Playbook lessons (119-131) · [x] 20 Design Problems (`src/problems/data8-11.js`, now 49) · [x] 5 Machine Coding problems (`src/lld/dataD.js`, now 26) · [x] 13 table sheets (`src/interview/cheatTables.js`, shown after the 11 card sheets) · [x] Library (`src/library/`, section `library`, param `b`: 19 landmark systems, articles, blogs, books).
- Second pass (same day): every row was checked against the **text** of the linked page, not only the list. Added 6 lessons (132-137), 12 Design Problems (`data12.js`, `data13.js`, now 61: chat, payments, CDN, ad serving, live comments, whiteboard, API gateway, logs, LLM gateway, model evaluation, GPU scheduler, code completion), 3 table sheets (now 16), a Paxos page in the Library (now 20 systems), and fuller text where a topic was only mentioned. A row must point to a page that teaches the topic, not one that names it.
- Library links were requested on 2026-12-26. 99 of the 208 articles are on sites that refuse automated requests; they are marked "not checked".
- Practice questions for new problems: `src/practice/extra/designLld2.js` (2 each; it also has those the 7 "surge" problems lacked) and `designLld3.js` for problems 50-61.

## State
- Branch: `main` only. Lessons done: **148** (n=1..148). Next lesson number: **149**.
- Build: `npx vite build` passes. Counts shown in `src/App.jsx` (tag) and `src/components/Hero.jsx` (text).
- Quizzes: the shared `Quiz` (`playbook/Playbook.jsx`) shuffles options. All Playbook, AWS, Security and Git & CI/CD quizzes have believable wrong options plus `notes` explaining each; new ones must too. `src/__tests__/quiz.test.js` checks the format.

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
| 81-90 | more7.js | more8.jsx |
| 91-98 | more8.js | more9.jsx |
| 99-103 | more9.js | more10.jsx |
| 104-110 | extra.js | extra.jsx (+ xkit.jsx, extra.css) |
| 111 | apiStyles.js | apiStyles.jsx |
| 112-118 | optimization.js | see `demos/index.js` |
| 119-131 | gaps.js (follow-ups in `followups6.js`, longer answers in `deeper/e.js`) | gaps1-3.jsx, pure logic in gapModels.js |
| 132-137 | gaps2.js (`followups7.js`, `deeper/f.js`, questions in `practice/extra/playbookD.js`) | gaps4.jsx, pure logic in gapModels2.js |
| 138-147 | more10.js (`followups8.js`, `deeper/g.js`, questions in `practice/extra/playbookE.js`) | more11.jsx, pure logic in models11.js |
| 148 | more11.js (`followups9.js`, `deeper/h.js`, questions in `practice/extra/playbookF.js`) | more12.jsx, pure logic in models12.js |

Animated sequence-diagram player used by the newest demos: `src/playbook/seq.jsx` (`<SeqPlayer actors frames />`, play/pause/step, per-actor state cards; CSS `.pq-*` in `playbook.css`). `demos/anim.jsx` holds animated replacements (registered in `demos/index.js`, they override the older static demos) for two-phase-commit, locking, race-conditions, cache-stampede, delivery-semantics and consistent-hashing; the old numeric simulations are kept below the animation as an `extra`. `demos/anim2.jsx` does the same for 12 more (wal, mvcc, isolation-levels, acid, deadlocks, event-sourcing, outbox-cdc, n-plus-one, pub-sub, eventual-consistency, cap-theorem, tracing). Follow-up questions for 99-103: `src/playbook/followups4.js`.

JavaScript sections (separate from playbook numbering): `src/js/` — `content/core1-3.js` (20 core lessons, section `js`), `content/es1-2.js` (14 ES lessons, section `jses`), `scenes.js` + `Trace.jsx` (step-through player), `Labs.jsx` (interactive labs), `demos.jsx` (demo id map), `JsGuide.jsx`. Registered in `nav/routes.js`, `nav/searchIndex.js`, `components/Home.jsx`, lazy page in `App.jsx`.

Real-Time Questions (section `realtime`, 200 situational questions for a 7-year full-stack candidate): `src/realtime/` (`content/{production,design,frontend,backend,story}.js` = first 24, `more1.js` + `more2.js` = second batch, `react3.js` + `node3.js` = third batch, `js4.js` + `web4.js` + `aws4.js` + `data4.js` + `ops4.js` = fourth batch (46: JavaScript, React/Node/API security, AWS, databases, DevOps/design), `ts5.js` + `py5.js` + `system5.js` = fifth batch (24: TypeScript, Python, system design), `data6.js` + `aws6.js` + `devops6.js` = sixth batch (24: databases, AWS, DevOps), `js7.js` + `react7.js` + `node7.js` = seventh batch (24: JavaScript, React, Node.js), `ts8.js` + `py8.js` + `system8.js` = eighth batch (24: TypeScript, Python, system design), "In simple words" text is required: in `plain.js` for batches 1-3, inline as `plain` from batch 4 on, numbered in `content/index.js`; `deeper.js` = extra follow-ups for the system design, production and database questions and extra explanation blocks for system design; `deeper-{js,frontend,backend,node,python,aws,devops,design}.js` = extra follow-ups for all other questions (`deeper-js.js` also has TypeScript, `deeper-design.js` also behavioural); both appended by id in `content/index.js`, one id in one file only, and every question needs at least 5 follow-ups (tested); `RealTime.jsx` = study and timed mock mode, `realtime.css`). Deep link `/realtime/<id>`.

Frontend Scenario Questions (section `feqa`, 15 questions from a real 2026 list, 5 follow-ups each): `src/feqa/` (`content/part1-3.js` = 5 questions per file, numbered in `content/index.js`; `demos/{render,runtime,delivery}.jsx` = one simulator per id, mapped in `demos/index.js`; `demos/kit.jsx` = shared helpers; `FeQa.jsx`, `feqa.css` with prefix `fq-`). Checked by `src/__tests__/feqa.test.js`. Deep link `/feqa/<id>` or `/feqa/<n>`.

Interview Prep (study plan, answer framework, estimation toolkit): `src/interview/` (`plan.js` = curriculum of lesson ids, so keep ids valid when renaming lessons). Roadmap: `ROADMAP.md`.

Python & backend (70 lessons, step-through tracer demos) is SPLIT into one section per technology: `python`, `django`, `drf`, `fastapi`, `pytest`, `restapi`, `graphql`, `docker`, `cicd`. Lessons live in `src/devstack/` (`py.js` + `py2.js` = Python, n=1-5 and 31-36; `django2.js` = Django n=37-43; `fastapi.js` + `fastapi2.js` + `fastapi3.js` = FastAPI n=44-65 (22 lessons in learning order: first app, params, Pydantic, Pydantic advanced, forms/files, errors, async, Depends, routers, settings, middleware/CORS, auth, database, async DB, pagination, OpenAPI, testing, realtime, background jobs, rate limit/cache, observability, production; order is by `n`); `apiLabs.js` = REST API hands-on lessons n=66-74, each with an interactive lab: pure logic in `apiSim.js` (unit-tested in `apiSim.test.js`), React labs in `ApiLabs.jsx` (`API_LABS` maps lesson id -> lab; `DevStack.jsx` renders it in place of the step-through when present), styles in `apiLabs.css`; next free `n` for any devstack lesson is 75; `django.js`, `fastapi.js`, `infra.js`, `api.js` -> `content.js`); each lesson's `cat` decides its section (`DEV_EP` maps cat -> section id). `DevStack.jsx` exports one page per section plus the `/devstack` hub. To add a lesson, append it to the right file with the right `cat`; to add a new technology, add a `DEV_CATS` entry, a `DEV_EP`/`DEV_ORDER` entry, a SECTIONS entry in `nav/routes.js` and a page export in `DevStack.jsx`.
Home page = `TRACKS` array in `components/Home.jsx` (technology groups; add every new section there). Menu = `GROUPS` in `nav/routes.js`; Atlas bar menu = `public/atlas/sitebar.js`.
JS Array & String Methods (section `jsmethods`): `src/jsmethods/` — `methods.js` (31 methods, frame data), `JsMethods.jsx` (player), `jsmethods.css`. Deep link `?ep=jsmethods&t=array-map` / `string-split`. Registered in `nav/routes.js` and `nav/searchIndex.js`.

Code Lab (sections `jsall`, `pymethods`, `pytypes`, `oop`; one lazy chunk, `src/codelab/`): complete JS Array/String/Object methods (118), Python list/str/dict/tuple/set methods (149), Python data types (22 topics) and OOP (18 topics, JS + Python side by side). Data in `src/codelab/data/*.js`, registry `catalog.js`. Every snippet runs in the browser (JS in a Web Worker, Python via Pyodide from jsDelivr). Sample outputs and animation snapshots in `generated.json` are produced by running every snippet in real Node and CPython: after editing any example run `node scripts/gen-codelab.mjs` and commit the result (it fails if a snippet throws). Deep link: `/pymethods/list?m=append`. The older `jsmethods` section (31 methods) is kept as is; `jsall` supersedes it.

Dev Fundamentals (`src/learn/`, 163 lessons, sections `dev-css` ... `dev-mongo`): one file per track plus deep dives in `more/{sql,next,react,node,js,mongo}.js`; each deep dive names the lesson it follows with `after`, and `tracks.js` inserts and numbers it. Labs: `labs.jsx`, `labs2.jsx`, `labs3.jsx` (HTML & CSS) (`lesson.lab` = key). Interview answers = short `a` in the lesson + a second paragraph in `more/answers/<track>.js` (lesson id -> one text per question, same order).

AWS Visual Guide (`src/aws/`, 46 topics): base topics in `content/*.js`, added ones in `content/extraNetwork.js` + `extraDesign.js` (placed by `after`), in-depth text/code/interview Q&A for the original 30 in `content/deep.js`, labs in `labs.jsx` (`topic.lab` = key). `content/deepParts.js` and `deepAnswers.js` hold the longer explanation for each "Words to know" entry and interview answer (topic id -> one text per item, same order). `neutral: true` = compares two good options (no red side); `modeLabels` renames the two tabs.

Longer explanations for the Playbook live in `src/playbook/deeper/{a,b,c,d}.js` and for Core CS and Frontend in `src/lessons/deeperCs.js` and `deeperFrontend.js` (lesson id -> `{ q: [per follow-up], t: [per term] }`, same order as the lesson). A new Playbook, Core CS or Frontend lesson needs an entry there, and its questions in `followups5.js` (Playbook, at least 2 per lesson).

Checks: `node scripts/validate-topics.mjs` (schema and minimum answer length: no one-line answers; run after any content change) and `node scripts/audit-topics.mjs` (coverage of the 254 "Concepts to master" topics; results in `COVERAGE.md`).

React Deep Dive (section `react`, 10 lessons, real components with render counters): `src/reactdive/` (`content.js`, `demos.jsx`, `ReactDive.jsx`, `rd.css`; reuses `interviewqa/qa.css`). Registered in `nav/routes.js` (Learn group), `nav/searchIndex.js`, `App.jsx`, Home Start-here.

JS & Node Interview Labs (same lesson format as React Deep Dive, shared page component `src/reactdive/LessonSection.jsx`): `src/jslab/` (6 lessons: this, closure loop, equality, copy, Promise combinators, debounce/throttle; section `jslab`) and `src/nodelab/` (5 lessons: execution order, blocking + Worker, streams, rate limiting, caching; section `nodelab`). Each has `content.js`, `demos.jsx`, page wrapper, css. To add a lesson: append to `content.js`, add its demo to the `*_DEMOS` map.

Static Atlases (`public/*-atlas/`) are linked from the `TRACKS` array in `components/Home.jsx` and the menu `links`. README.md explains navigation.

Scenario case studies (`/checkout`, `/flashsale`, `/rail`, `/livematch`): `src/studies/` (one data + pure-logic file per study in `cases/`, shared chapters `Grow`, `Once`, `Surge`, `Decide`; capacity model `surge.js`; tests in `src/__tests__/studies.test.js`). To add one: new file in `cases/`, list it in `index.js`, add its section and `CASE_IDS` entry in `nav/routes.js`.

Company case studies on the shared kit (`/hotstar`, `/amazon`, `/spotify`, `/discord`, `/dropbox`, `/chatgpt`, `/swiggy`, `/zerodha`, `/dream11`, `/aadhaar`): `src/casekit/` (`sim.js` = pure helpers, `Playground.jsx`, `Chapters.jsx`, `CaseStudy.jsx`, `casekit.css` with prefix `ck-`) + one folder per study in `src/cases/<id>/` (`study.js` = all data and the `flow()` model, `Lab.jsx` = its own experiment, `index.jsx`). Every fact has an evidence level and a source key. To add one: copy a folder, add its section and `CASE_IDS` entry in `nav/routes.js`, a line in `pages.jsx`, a row in `src/cases/list.js` (comparison page `/casestudies`) and its import in `src/__tests__/casekit.test.js`, which checks that the start is healthy and every mission can be won. Netflix also shows sourced numbers, dated events and a region lab from `src/cases/netflix/`, plus (2026-12-31) request journeys on its simulator (`trace.js`, `Trace.jsx`), publishing, delivery and data labs (pure logic in `models.js`) and an "Under the hood" chapter (`parts.js`). Checks: `src/__tests__/netflixLabs.test.js`.

Navigation/home: `src/nav/` (routes.js = menu structure, searchIndex.js = global search, Navbar, SectionBar, SearchPalette, NavContext, nav.css) + `components/Home.jsx`, `Footer.jsx`. New sections: add to `nav/routes.js` SECTIONS/GROUPS; search auto-indexes content.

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
| 81 | microservices | architecture | Microservices architecture | done |
| 82 | authn-authz | architecture | Authentication & authorization | done |
| 83 | thread-pooling | scale | Thread pooling | done |
| 84 | design-patterns | architecture | Design patterns | done |
| 85 | solid | architecture | SOLID principles | done |
| 86 | dependency-injection | architecture | Dependency injection | done |
| 87 | acid | database | ACID properties | done |
| 88 | isolation-levels | database | Transaction isolation levels | done |
| 89 | deadlocks | database | Database deadlocks | done |
| 90 | race-conditions | reliability | Race conditions | done |
| 91 | locking | database | Optimistic vs pessimistic locking | done |
| 92 | eventual-consistency | database | Eventual consistency | done |
| 93 | dead-letter-queue | reliability | Dead letter queue (DLQ) | done |
| 94 | wal | database | Write-ahead logging (WAL) | done |
| 95 | mvcc | database | MVCC | done |
| 96 | n-plus-one | database | The N+1 query problem | done |
| 97 | pub-sub | architecture | Publish-subscribe pattern | done |
| 98 | delivery-semantics | architecture | Message delivery semantics | done |
| 99 | rest-apis | architecture | REST APIs | done |
| 100 | distributed-locks | reliability | Distributed locking (leases, fencing tokens) | done |
| 101 | cdc | architecture | Change Data Capture | done |
| 102 | cache-invalidation | scale | Cache invalidation | done |
| 103 | backoff-jitter | reliability | Exponential backoff with jitter | done |
| 104 | query-optimization | database | Query optimisation & EXPLAIN ANALYZE | done |
| 105 | constraints | database | Foreign key & unique constraints | done |
| 106 | partitioning | database | Table partitioning | done |
| 107 | reverse-proxy | scale | Reverse proxies | done |
| 108 | workers-scheduling | scale | Background workers & job scheduling | done |
| 109 | webhook-verification | architecture | Webhook verification (HMAC, replay) | done |
| 110 | webhook-retries | architecture | Webhook delivery & retries | done |
| 111 | api-styles | architecture | API communication styles | done |
| 112-118 | api-latency, parallel-async, compression, http-caching, node-performance, django-performance, fastapi-performance | optimization | faster backend APIs | done |
| 119 | tail-latency | scale | Tail latency & hedged requests | done |
| 120 | availability-math | reliability | Availability maths: series & parallel | done |
| 121 | quorum | database | Quorums: N, W and R | done |
| 122 | merkle-trees | database | Checksums & Merkle trees | done |
| 123 | cache-policies | scale | Cache write policies & eviction | done |
| 124 | storage-types | database | Block, file & object storage, RAID & erasure coding | done |
| 125 | stream-windows | architecture | Stream windows, late events & watermarks | done |
| 126 | mapreduce | architecture | MapReduce, Spark & data skew | done |
| 127 | service-discovery | architecture | Service discovery & registries | done |
| 128 | strangler-fig | architecture | Modular monolith & the strangler fig | done |
| 129 | vector-search | architecture | Vector search & HNSW | done |
| 130 | llm-serving | architecture | Serving LLMs: batching & the KV cache | done |
| 131 | recommendations | architecture | Recommendation systems | done |
| 132 | latency-throughput | scale | Performance, scalability, latency & throughput | done |
| 133 | ip-addresses | architecture | IP addresses, ports & subnets | done |
| 134 | containers-vms | architecture | Virtual machines, containers & functions | done |
| 135 | failure-detection | reliability | Heartbeats & failure detection | done |
| 136 | materialized-views | database | Materialised views & precomputed results | done |
| 137 | distributed-training | architecture | Training on many machines | done |
| 138 | bulk-import-export | architecture | Bulk import & export | done |
| 139 | mobile-architecture | architecture | Mobile app architecture | done |
| 140 | webrtc | architecture | WebRTC & peer-to-peer | done |
| 141 | message-ordering | architecture | Message ordering & partitioning | done |
| 142 | storage-engines | database | Database internals: B-trees & LSM | done |
| 143 | cpu-os-caching | scale | Caching at the CPU & OS level | done |
| 144 | api-plans | architecture | API rate plans & monetisation | done |
| 145 | safe-rollouts | reliability | Disaster-proof deploys | done |
| 146 | blockchain-basics | architecture | Blockchain basics | done |
| 147 | capacity-planning | scale | Capacity planning | done |
| 148 | workflow-engines | architecture | Workflow engines | done |

## Backlog (pick next batch from here, 10 at a time; mirror in `NEXT_UP`)
Empty. `NEXT_UP` is `[]`, which hides the "coming next" box; add topics to both before the next batch.

Case studies (separate menu, not playbook): Uber, YouTube/Twitch, Twitter/X, Stripe, Dropbox, Ticketmaster.

Shipped interactive case labs: Incident Lab (`src/incidents`, 19 on-call scenarios) and Defense Lab (`src/defense`, 17 live attacks with a tool picker). Both are registered in `src/nav/routes.js` (SECTIONS + CASE_IDS) and `PAGES` in `App.jsx`.

## Batch log
- 148 · main · workflow engines, the last topic on the backlog; the empty "coming next" box is now hidden · `more11.test.js` · lint, tests, build + prerender, browser check
- 138-147 · main · the ten topics that were listed as "coming next"; each has a simulator, plain-words intro, study-plan stop and extra questions · `more10.test.js` holds the simulators to the lessons’ claims · lint, tests, build + prerender, browser check in both themes and widths
- Architecture styles · main · how it works, words to know, a request walkthrough and a quiz for all 10 (`src/arch/explain.js`)
- Core interview rounds (no DSA) · claude/nifty-goodall-y1le27 · **Core CS** +24 (`src/lessons/csMore/`: `os.js`, `net.js`, `conc.js`, `tx.js`; new group `tx`; subnet and thread-pool simulators in `labs.jsx`, pure logic in `logic.js`). These lessons carry the longer answers inline (`more`), not in `deeperCs.js`. **SQL Course** 17-25 (`content3.js`, group `interview`; seed tables `employees`, `logins`, `signups`, plus product 13 so that "never ordered" has an answer). **Machine Coding** 27-32 (`dataE.js`) and 3 method lessons (`method.js`, rendered by the shared `Lesson`), Java for four of them. **Behavioural** +11 (`src/lessons/behavioralMore/`: `asked.js`, `company.js` with `sources`, `questions.js` + `QuestionDrill.jsx`). Extra questions in `src/practice/extra/coreRounds.js`; the SQL Course now feeds the Practice Hub. · checks: `node scripts/verify-java-lessons.mjs` (compiles and runs the Java in the lessons), `sh src/lld/java/run-tests.sh`, `sql.test.js` (every SQL Course query), `rounds.test.js`, `csMore.test.js`; transaction claims tried on PostgreSQL 16; every new page opened at 1280 and 390 px
- Cyber Security animations · main · unprotected vs protected storyboard for all 20 lessons (`src/security/scenes1.js`, `scenes2.js`, played by `aws/Scene.jsx`) + 8 live simulations (`src/security/sims/`, registered in `sims/index.js`; the OWASP siege sits inside its demo) · lint, tests, build + prerender, every step viewed on desktop and phone
- 132-137 + Design Problems 50-61 + 3 table sheets + Paxos page · main · second, stricter pass of the system-design comparison · lint, tests, build + prerender, browser check
- 119-131 + 20 Design Problems (30-49) + 5 Machine Coding problems + 13 table sheets + Library section · claude/zen-edison-nyajmv · gaps found by comparing seven public system-design collections with this guide (see `SYSTEM-DESIGN-COVERAGE.md`) · `gaps.test.js` holds the simulators to the lessons' claims, `designProblems.test.js` checks every design problem and runs every machine-coding solution · lint, tests, build + prerender, browser at 1280 and 390 px ok
- 111 · a feature branch · one comparison lesson: REST, GraphQL, gRPC, webhooks, SSE, WebSockets, WebRTC and when to use each · lint, tests, build ok, demo smoke-tested
- 104-110 · main · gap-fill from a 59-topic audit: EXPLAIN ANALYZE, FK/unique constraints, partitioning, reverse proxy, workers & scheduling, webhook verification, webhook retries (other topics already existed as 87-103) · build ok, demos smoke-tested
- 41-50 · main · transactions, consistent hashing, Raft, SLOs, OWASP, stampede, migrations, feed fan-out, outbox, backpressure · build ok, demos smoke-tested
- 51-60 · main · 2PC/locks, Kafka, gossip, rate-limit algos, data lakes, multi-tenancy, edge/serverless, HTTP/QUIC, event sourcing, LLM/RAG · build ok, demos smoke-tested
- 61-70 · main · secrets, DR, SQL vs NoSQL, clocks, observability, CRDTs, Kubernetes, API design, zero trust, ML serving · build ok, demos smoke-tested
- 71-80 · main · schema evolution, search ranking, time-series, graph DBs, payments/ledger, notifications, geospatial, video streaming, platform/IaC, data privacy · build ok, demos smoke-tested
- 81-98 · branch ccr-3366fd0e-8f0oji (rebased on main) · deep dives: microservices, authZ, thread pools, patterns/SOLID/DI, ACID, isolation, deadlocks, races, locking, eventual consistency, DLQ, WAL, MVCC, N+1, pub/sub, delivery semantics · 18 lessons (two files, 10+8); build ok, demos smoke-tested. Skipped as already covered by main: REST, consistent hashing, backpressure, 2PC/locks, event sourcing, outbox, CDC, cache invalidation/stampede.
- 99-103 · main · dedicated animated lessons for topics that were only bundled inside others (REST inside API design, distributed locks inside 2PC, CDC inside outbox, cache invalidation inside stampede, jitter inside retries) plus animated replacements for six static demos (2PC, locking, race conditions, stampede, delivery semantics, consistent-hash ring) · lint, tests, build + prerender ok; every demo played in a browser smoke test.
- animate pass 2 · main · 12 more static demos got animated SeqPlayer walkthroughs (`demos/anim2.jsx`), original simulations kept below · lint, build + prerender ok; every option of every demo stepped in a browser.
