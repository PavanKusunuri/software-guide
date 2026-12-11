# ScaleLab Roadmap: becoming the #1 interview-prep site (non-DSA)

**Goal:** the best place to prepare for software interviews other than DSA. DSA lives on a separate site; link the two later.

**How to use this file (for Claude, every session):**
1. Read this file first, then the **Session log** at the bottom.
2. Pick the next unchecked item in the lowest-numbered phase unless the user names one.
3. When work lands, tick the box, add a line to the Session log (date, what was done, what's next), and commit this file with the work.
4. If scope changes, edit this file rather than keeping the plan in chat.

Status legend: `[ ]` todo · `[~]` in progress · `[x]` done

---

## Baseline (as of 2026-12-11)

React + Vite + framer-motion single-page app, deployed on Vercel. Routing is `?ep=<section>&t=<topic>`. Progress is stored in localStorage per section.

| Section | Location | Size |
|---|---|---|
| Scaling Playbook | `src/playbook/` | 40 lessons, 1 MCQ each |
| Architectures | `src/arch/` | 10 animated styles |
| AWS Visual Guide | `src/aws/` | 30 services |
| Design Patterns | `src/patterns/` | 32 patterns with code |
| Cyber Security | `src/security/` | 20 lessons |
| Case Studies | `src/{netflix,whatsapp,phonepe,booking,uber,youtube,instagram}` | 7 simulators |

Strength: animated, interactive explanation. Weakness: it teaches understanding but doesn't yet train people to pass interviews.

---

## Phase 1: Interview front door and toolkit (quick wins, reuses existing content)

- [x] **1.1 Interview Mode landing.** (done: `src/interview/`, curriculum in `plan.js`) New menu section. Visitor picks role (backend / frontend / full-stack / data), level (SDE-1 / SDE-2 / Senior / Staff) and timeline (1 week / 4 weeks / 8 weeks). Output is a day-by-day plan linking to existing lessons, with per-day checkboxes. Persist choice and progress in localStorage.
- [x] **1.2 System-design interview framework page.** Requirements, estimation, API, data model, high-level design, deep dive, trade-offs. Time budget per step, list of clarifying questions, what interviewers score, common mistakes.
- [x] **1.3 Back-of-envelope toolkit.** Latency numbers table, powers of two, interactive QPS / storage / bandwidth / server-count calculator, worked examples.
- [ ] **1.4 Trade-off cheat sheets.** SQL vs NoSQL, Kafka vs RabbitMQ vs SQS, Redis vs Memcached, REST vs GraphQL vs gRPC, "which database for which job", polling vs long-poll vs SSE vs WebSocket.
- [ ] **1.5 Wire a "likely follow-up questions" block into every existing lesson** (start with the Playbook): 3–5 follow-ups plus a one-line strong-answer hint.

## Phase 2: Classic system-design problems (same walkthrough format as existing case studies)

Target 15–20. Each needs requirements, estimates, API, schema, high-level diagram, deep dives, failure modes, trade-offs and an "interview answer" summary.

- [ ] URL shortener
- [ ] Rate limiter
- [ ] News feed / Twitter timeline
- [ ] Notification system
- [ ] Typeahead / autocomplete
- [ ] Web crawler
- [ ] Distributed cache
- [ ] Key-value store
- [ ] Distributed message queue
- [ ] Unique ID generator (Snowflake-style)
- [ ] Dropbox / Google Drive
- [ ] Google Docs (collaborative editing, CRDT/OT)
- [ ] Proximity search (Yelp / Maps)
- [ ] Ad-click aggregation
- [ ] Metrics and monitoring system
- [ ] Job scheduler
- [ ] Leaderboard
- [ ] Hotel / Airbnb reservation
- [ ] E-commerce checkout
- [ ] Food delivery
- [ ] Zoom / video conferencing
- [ ] Stock exchange / order matching

## Phase 3: Missing interview rounds

- [ ] **3.1 Low-Level Design / machine coding.** 12–15 problems with class diagram, runnable code and tests, linked to existing patterns: parking lot, elevator, LRU cache, Splitwise, vending machine, tic-tac-toe, BookMyShow LLD, rate limiter code, logger, file system, chess, ATM.
- [ ] **3.2 SOLID and OOP fundamentals** with before/after refactors.
- [ ] **3.3 Behavioral and leadership.** STAR method, story-bank builder, Amazon-style principles, conflict, failure, ambiguity, prompts with sample strong answers.
- [ ] **3.4 Core CS fundamentals.** OS (processes, threads, memory, scheduling, deadlocks), networking (TCP, TLS, HTTP/1.1–3, DNS, what happens when you type a URL), DBMS internals.
- [ ] **3.5 SQL and transactions.** Joins, window functions, indexing puzzles, ACID, isolation levels with animated anomalies (dirty read, phantom, write skew).
- [ ] **3.6 Concurrency.** Races, locks, async, thread pools, producer-consumer, with interactive demos.
- [ ] **3.7 API design.** Resource modelling, versioning, pagination, idempotency, error shapes, auth.
- [ ] **3.8 Frontend system design and JS/React interview prep.**
- [ ] **3.9 Resume and project deep-dive guide.** Plus offer, negotiation and process.

## Phase 4: Missing system-design foundations

- [ ] Transactions, ACID vs BASE, isolation levels (overlaps 3.5)
- [ ] Storage engines: LSM tree vs B-tree
- [ ] Consensus: Paxos / Raft walkthrough; 2PC vs saga
- [ ] CRDTs and vector clocks
- [ ] Probabilistic structures: HyperLogLog, count-min sketch
- [ ] Batch vs stream processing (MapReduce, Kafka Streams, Flink)
- [ ] Object storage and time-series databases
- [ ] Geospatial indexing: geohash, quadtree, S2
- [ ] Forward vs reverse proxy; Docker and Kubernetes basics

## Phase 5: Active-recall practice engine (the biggest differentiator)

- [ ] **5.1 Question bank.** 8–10 questions per lesson (MCQ, multi-select, short answer), tagged by topic and difficulty.
- [ ] **5.2 Flashcards with spaced repetition** (localStorage first).
- [ ] **5.3 "Explain it" prompts** with a revealable rubric and model answer.
- [ ] **5.4 "Spot the flaw" design drills.**
- [ ] **5.5 Timed mock mode** (random problem, countdown, self-score against rubric).
- [ ] **5.6 AI mock interviewer.** Claude API behind a Vercel serverless function; asks follow-ups, pushes back, grades against a rubric. Needs: API key in Vercel env vars, rate limiting, abuse protection, cost cap. Use the `claude-api` skill.
- [ ] **5.7 Design-your-own-architecture canvas** that checks your answer against the reference.
- [ ] **5.8 Readiness score** per topic and overall, with weak-area detection and "study next".

## Phase 6: Growth, SEO and platform

- [ ] **6.1 Real URL paths** (`/system-design/url-shortener`) instead of query params; per-page `<title>`, description, Open Graph and canonical.
- [ ] **6.2 Pre-render or static-generate** all lessons so they are indexable (evaluate Vite SSG, Astro islands or Next.js).
- [ ] **6.3 `sitemap.xml`, `robots.txt`, structured data.**
- [ ] **6.4 Global search** across all sections.
- [ ] **6.5 Accounts and synced progress** (evaluate lightweight auth plus a small DB).
- [ ] **6.6 Analytics** (privacy-friendly) to find drop-off points.
- [ ] **6.7 Printable / PDF cheat sheets; offline PWA; mobile reading polish.**
- [ ] **6.8 Trust.** "Last verified" date and source for real-company claims; author/about page.
- [ ] **6.9 Link-up with the DSA site** (shared nav, shared readiness score, shared accounts).

---

## Suggested order

1. Phase 1 (1.1 and 1.2 and 1.3 first)
2. Phase 2 (URL shortener, rate limiter, news feed first)
3. Phase 6.1–6.3 early, because SEO takes months to compound
4. Phase 3.1 (LLD) and 3.3 (behavioral)
5. Phase 5, with 5.1 and 5.2 before 5.6
6. Remaining Phase 3, Phase 4 and Phase 6

## Conventions to follow when adding content

- Each section lives in its own folder under `src/` with its own CSS; register it in `MENU` and `ALL` in `src/App.jsx`.
- Lesson content is plain JS data (`id`, `title`, `tagline`, `problem`, `idea`, `steps`, `code`, `real`, `quiz`, ...); inline formatting uses `**bold**`, `` `code` ``, `*italic*` via the `rich()` helper in `src/playbook/Playbook.jsx`.
- Progress keys follow `scalelab.<section>.done` in localStorage; wrap storage access in try/catch.
- Run `npm run build` before committing.
- Keep the footer disclaimer accurate when adding new real-company content.

---

## Session log

| Date | Done | Next |
|---|---|---|
| 2026-12-11 | Analysis completed and this roadmap created. No code changed. | Start Phase 1: items 1.1, 1.2, 1.3. |
| 2026-12-11 | Phase 1 items 1.1-1.3 shipped: new `Interview Prep` section (`src/interview/`) with study-plan builder (role x level x timeline, 80-stop curriculum in `plan.js`, per-stop checkboxes, deep links into lessons), 7-step answer framework with pacing timer and self-scorecard, and estimation toolkit (capacity calculator with 5 presets, latency table, powers of two, nines, rules of thumb). It is now the default landing section. Verified with `npm run build` and a Playwright pass at 1280 and 390 px (no console errors, no overflow). | 1.4 trade-off cheat sheets, then 1.5 follow-up questions per lesson; then Phase 2 (URL shortener, rate limiter, news feed). |
