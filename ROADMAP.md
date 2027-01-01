# ScaleLab Roadmap: becoming the #1 interview-prep site (non-DSA)

**Goal:** the best place to prepare for software interviews other than DSA. DSA lives on a separate site; link the two later.

**How to use this file (for every working session):**
1. Read this file first, then the **Session log** at the bottom.
2. Pick the next unchecked item in the lowest-numbered phase unless the user names one.
3. When work lands, tick the box, add a line to the Session log (date, what was done, what's next), and commit this file with the work.
4. If scope changes, edit this file rather than keeping the plan in chat.

Status legend: `[ ]` todo · `[~]` in progress · `[x]` done · `[-]` dropped

---

## Update after merging `main` (2026-12-11)

`main` grew a lot in parallel: Playbook is now **98 lessons**, plus new sections **System Designs** (Twitter, Discord, Dropbox, Amazon, Razorpay, Google Drive, Spotify, redBus and the 7 case studies re-done as designs), **JavaScript Interviews**, **JS Deep Dive / ES versions**, **SQL Lab**, **Node.js**, **Git & CI/CD**, a mega-menu with global search (`src/nav/`). Items below marked `[x]`/`[~]` with "(exists on main)" were found already covered; they still need interview framing (follow-ups, rubric) rather than new teaching content. `src/interview/plan.js` only references the original ~80 topics; folding the new lessons in is item 1.1b.

## Baseline (before the merge, 2026-12-11)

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
- [x] **1.1b Refresh the curriculum** in `src/interview/plan.js` with the lessons added on main (Playbook 41-98, System Designs, JS interviews, SQL Lab) and add a JS/frontend track.
- [x] **1.4 Trade-off cheat sheets.** (11 sheets in `src/interview/cheats.js`, new tab) SQL vs NoSQL, Kafka vs RabbitMQ vs SQS, Redis vs Memcached, REST vs GraphQL vs gRPC, "which database for which job", polling vs long-poll vs SSE vs WebSocket.
- [x] **1.5 Wire a "likely follow-up questions" block into every existing lesson** (start with the Playbook): 3–5 follow-ups plus a one-line strong-answer hint. Shipped: 3 follow-ups with hints for each of the 98 Playbook lessons (`src/playbook/followups*.js`, merged in `content/index.js`, rendered in `Playbook.jsx`).

## Phase 2: Classic system-design problems (same walkthrough format as existing case studies)

Target 15–20. Each needs requirements, estimates, API, schema, high-level diagram, deep dives, failure modes, trade-offs and an "interview answer" summary.

- [x] URL shortener (`src/problems/`)
- [x] Rate limiter (`src/problems/`)
- [x] News feed / Twitter timeline (`src/problems/`)
- [x] Notification system (`src/problems/`)
- [x] Typeahead / autocomplete (`src/problems/`)
- [x] Web crawler (`src/problems/`)
- [x] Distributed cache (`src/problems/`)
- [x] Key-value store (`src/problems/`)
- [x] Distributed message queue (`src/problems/`)
- [x] Unique ID generator (`src/problems/`)
- [x] Dropbox / Google Drive (`src/problems/`)
- [x] Google Docs (`src/problems/`)
- [x] Proximity search (`src/problems/`)
- [x] Ad-click aggregation (`src/problems/`)
- [x] Metrics and monitoring system (`src/problems/`)
- [x] Job scheduler (`src/problems/`)
- [x] Leaderboard (`src/problems/`)
- [x] Hotel / Airbnb reservation (`src/problems/`)
- [x] E-commerce checkout (`src/problems/`)
- [x] Food delivery (`src/problems/`)
- [x] Zoom / video conferencing (`src/problems/`)
- [x] Stock exchange / order matching (`src/problems/`)

## Phase 3: Missing interview rounds

- [x] **3.1 Low-Level Design / machine coding.** 12–15 problems with class diagram, runnable code and tests, linked to existing patterns: parking lot, elevator, LRU cache, Splitwise, vending machine, tic-tac-toe, BookMyShow LLD, rate limiter code, logger, file system, chess, ATM.
- [x] **3.2 SOLID and OOP fundamentals** with before/after refactors.
- [x] **3.3 Behavioral and leadership.** STAR method, story-bank builder, Amazon-style principles, conflict, failure, ambiguity, prompts with sample strong answers. Shipped as `Behavioural Interviews` (`src/lessons/`, 8 lessons incl. a localStorage story bank).
- [x] **3.4 Core CS fundamentals.** OS (processes, threads, memory, scheduling, deadlocks), networking (TCP, TLS, HTTP/1.1–3, DNS, what happens when you type a URL), DBMS internals. Shipped as `Core CS & APIs` (25 lessons: OS 5, networking 7, DB internals 6, concurrency 4, API design 3).
- [x] **3.5 SQL and transactions.** (exists on main: SQL Lab, Playbook `acid`, `isolation-levels`, `mvcc`, `locking`; remaining: interview question set) Joins, window functions, indexing puzzles, ACID, isolation levels with animated anomalies (dirty read, phantom, write skew). Interview-level DB internals added in Core CS (`btree-index`, `transactions-acid`, `query-planning`, `normalisation`, `replication-consistency`). Window-function drills remain in SQL Lab on main.
- [x] **3.6 Concurrency.** (Playbook `race-conditions`, `deadlocks`, `thread-pooling` exist; remaining: producer-consumer, async interview set) Races, locks, async, thread pools, producer-consumer, with interactive demos. Added races, locks/memory model, distributed locks, async resilience (Core CS) and 3 runnable async problems (Machine Coding).
- [x] **3.7 API design.** (Playbook `api-design` exists; remaining: interview set) Resource modelling, versioning, pagination, idempotency, error shapes, auth. Added REST checklist, idempotency/auth/rate limits and pagination/caching lessons (Core CS, API group).
- [x] **3.8 Frontend system design and JS/React interview prep.** (JS Interviews section exists on main; remaining: frontend system design, React) Shipped as `Frontend Interviews` (9 lessons: RADIO framework, rendering pipeline, React, state, performance, news-feed UI, a11y, security, offline).
- [x] **3.9 Resume and project deep-dive guide.** Plus offer, negotiation and process. Shipped as `Career & Offers` (resume/project deep dive, interview loop, negotiation, study strategy).

## Phase 4: Missing system-design foundations

- [x] Transactions, ACID, isolation levels (exists on main); [x] ACID vs BASE comparison page (`foundations`)
- [x] Storage engines: LSM tree vs B-tree (`cs`: `lsm-vs-btree`)
- [x] Consensus: Raft, 2PC, saga (exist on main)
- [x] CRDTs and clocks (exist on main: `crdt-offline`, `clocks`)
- [x] Probabilistic structures: Bloom filter calculator, count-min sketch demo, HyperLogLog (`foundations`)
- [x] Batch vs stream processing (`foundations`: `batch-vs-stream`)
- [x] Object storage and time-series databases (`foundations`: `object-storage`; `time-series` exists)
- [x] Geospatial indexing (`geospatial` exists on main)
- [x] Forward vs reverse proxy (`cs`: `load-balancing-l4-l7`); Docker and Kubernetes basics (`foundations`: `containers-k8s`)

## Phase 5: Active-recall practice engine (the biggest differentiator)

- [~] **5.1 Question bank.** About 720 multiple-choice questions: every one of the 214 lessons now has 3 (its own quiz plus 2 authored extras per lesson in `src/practice/extra/`), alongside 1,228 recall cards. The 8-10 per lesson target is not met; adding entries to those files grows the drill automatically.
- [x] **5.2 Flashcards with spaced repetition** (localStorage first). Leitner boxes (1/3/7/21 days) over the 1,228 cards, stored in localStorage.
- [x] **5.3 "Explain it" prompts** with a revealable rubric and model answer. 120 prompts (98 Playbook lessons plus 22 design problems) with model answer and self-score rubric.
- [x] **5.4 "Spot the flaw" design drills.** 12 flawed designs with real flaws mixed with decoys and explanations (`practice/flaws.js`).
- [x] **5.5 Timed mock mode** (random problem, countdown, self-score against rubric). Countdown, phase hints, rubric generated from each problem, saved history.
- [-] **5.6 AI mock interviewer.** Dropped from scope. The Practice Hub stays fully client-side, with no backend, API keys or third-party AI service.
- [x] **5.7 Design-your-own-architecture canvas** that checks your answer against the reference. Palette of 26 blocks graded against each problem's `canvas` data.
- [x] **5.8 Readiness score** per topic and overall, with weak-area detection and "study next". Per-section score (completion + drill accuracy), weak lessons and "study next".

## Phase 6: Growth, SEO and platform

- [x] **6.1 Real URL paths** (`/system-design/url-shortener`) instead of query params; per-page `<title>`, description, Open Graph and canonical. Canonical URLs are paths (`/playbook/load-balancer`, `/practice/drill`); old `?ep=` links still work and are rewritten on load. Per-page title, description, canonical and Open Graph update live; `vercel.json` has the SPA rewrite.
- [x] **6.2 Pre-render all lessons.** `scripts/prerender.mjs` server-renders every page's real lesson content (React `renderToString`) into static HTML after `vite build`: 425 of 425 pages, with title, description, canonical, Open Graph and JSON-LD. The browser then takes over as before.
- [x] **6.3 `sitemap.xml`, `robots.txt`, structured data.** `sitemap.xml` and `robots.txt` are generated at build time. They need the production host: Vercel provides it automatically (`VERCEL_PROJECT_PRODUCTION_URL`); set `SITE_URL` for a custom domain.
- [x] **6.4 Global search** across all sections (exists on main: Ctrl/Cmd+K).
- [~] **6.5 Accounts and synced progress** (evaluate lightweight auth plus a small DB). No accounts or cross-device login (needs an auth backend and database, a product decision). Built instead: **Progress & Sync** page with export/import sync codes and file backup, merge or replace, plus reset.
- [~] **6.6 Analytics** (privacy-friendly) to find drop-off points. `@vercel/analytics` (cookieless, honours Do Not Track) is wired in. Turn on Web Analytics in the Vercel project to start collecting.
- [x] **6.7 Printable / PDF cheat sheets; offline PWA; mobile reading polish.** Printable **Cheat Sheets** page and print stylesheet for every page, installable PWA (manifest, icons, service worker with offline reading), phone layouts checked at 390 px.
- [~] **6.8 Trust.** "Last verified" date and source for real-company claims; author/about page. Added About & Accuracy page, evidence/last-reviewed note in the footer and a corrections link. `src/config.js` holds the author name/bio and repo URL; they are empty until you fill them in, and the UI hides them.
- [~] **6.9 Link-up with the DSA site** (shared nav, shared readiness score, shared accounts). `SITE.dsaUrl` in `src/config.js` adds a DSA link to the footer and About page once set. Shared accounts/readiness score need the other site to exist.

---

## Suggested order

1. Phase 1 (1.1 and 1.2 and 1.3 first)
2. Phase 2 (URL shortener, rate limiter, news feed first)
3. Phase 6.1–6.3 early, because SEO takes months to compound
4. Phase 3.1 (LLD) and 3.3 (behavioral)
5. Phase 5, with 5.1 and 5.2 first
6. Remaining Phase 3, Phase 4 and Phase 6

## Conventions to follow when adding content

- Each section lives in its own folder under `src/` with its own CSS; register it in `SECTIONS`/`GROUPS` in `src/nav/routes.js`, the page map in `src/pages.jsx`, its CSS in `src/stylesheets.js`, and (for lesson-style content) `src/nav/buildIndex.js`. Navigate with `useNav().go(ep, item)` / `<Link>`.
- Lesson content is plain JS data (`id`, `title`, `tagline`, `problem`, `idea`, `steps`, `code`, `real`, `quiz`, ...); inline formatting uses `**bold**`, `` `code` ``, `*italic*` via the `rich()` helper in `src/playbook/Playbook.jsx`.
- Progress keys follow `scalelab.<section>.done` in localStorage; wrap storage access in try/catch.
- Repo rules in `WORKING-RULES.md`/`TRACKER.md` apply (work on `main`, update TRACKER for playbook lessons).
- Run `npm run build` before committing.
- Keep the footer disclaimer accurate when adding new real-company content.

---

## Session log

| Date | Done | Next |
|---|---|---|
| 2026-12-11 | Analysis completed and this roadmap created. No code changed. | Start Phase 1: items 1.1, 1.2, 1.3. |
| 2026-12-11 | Phase 1 items 1.1-1.3 shipped: new `Interview Prep` section (`src/interview/`) with study-plan builder (role x level x timeline, 80-stop curriculum in `plan.js`, per-stop checkboxes, deep links into lessons), 7-step answer framework with pacing timer and self-scorecard, and estimation toolkit (capacity calculator with 5 presets, latency table, powers of two, nines, rules of thumb). It is now the default landing section. Verified with `npm run build` and a Playwright pass at 1280 and 390 px (no console errors, no overflow). | 1.4 trade-off cheat sheets, then 1.5 follow-up questions per lesson; then Phase 2 (URL shortener, rate limiter, news feed). |
| 2026-12-11 | Merged `main` into the work branch (nav rewrite, many new sections); registered Interview Prep in `nav/routes.js` (own menu group) and `App.jsx` page map; reconciled this roadmap with content that already exists on main. Pushed to `main`. | 1.1b refresh curriculum with new lessons, 1.4 trade-off cheat sheets, 1.5 follow-up questions. |
| 2026-12-11 | 1.1b: curriculum now 164 topics (Playbook 41-98, System Designs, JS Interviews, SQL Lab folded into `plan.js`); added a "study time per day" picker (1/2/3/5 h) so plans fit the budget, prioritising topics at the target level. 1.4: new **Trade-off cheat sheets** tab with 11 sheets (SQL vs NoSQL, which DB for which job, Kafka/RabbitMQ/SQS, Redis vs Memcached, caching strategies, REST/GraphQL/gRPC, real-time options, load balancing, replication, sharding, monolith/microservices/serverless), each with pick/avoid/watch-out cards, a "say it like this" line and lesson links. Build + Playwright checked at 1280 and 390 px. Known gap: frontend track is thin at Senior+ (about 15 h); needs React/frontend system-design content (3.8). | 1.5 follow-up questions per lesson, then Phase 2 walkthroughs (URL shortener, rate limiter first). |
| 2026-12-11 | Phase 2 done: new **Design Problems** section (`src/problems/`) with 22 full walkthroughs (requirements, estimates, API, data model, step-through architecture diagram with request flows, deep dives, failure modes, trade-offs, scaling evolution, 3-minute answer, follow-ups, quiz, plus `canvas` grading data for item 5.7). Registered in nav, search and home. Verified all 22 render at 1280 and 390 px. | Phase 3: LLD engine (3.1, 3.2), then 3.3-3.9, Phase 4, Phase 5, Phase 6. |
| 2026-12-11 | Phase 3.1 + 3.2 done: new **Machine Coding** section (`src/lld/`, param `k`, in the Code menu group) with 21 problems: 6 OOD (parking lot, elevator, tic-tac-toe, chess, seat booking, Splitwise), 3 patterns (vending machine, ATM, logger), 4 libraries (LRU cache, rate limiter, file system, pub/sub), 3 async concurrency (bounded queue, concurrency limiter, mutex/semaphore) and 5 SOLID before/after refactors. Each has requirements, questions to ask, class cards, decisions, runnable solution plus tests in an in-browser Web Worker sandbox (editable, with timeout), follow-ups, mistakes and a quiz. All 21 solutions pass their tests in Node and in the browser (Playwright, 1280 and 390 px, no console errors or overflow). | 3.3 behavioral, 3.4 core CS, 3.5-3.9, then Phases 4-6. |
| 2026-12-11 | Phases 3.3-3.9 and Phase 4 done: shared data-driven `src/lessons/` engine (`LessonSection`, widgets) and five new sections: **Behavioural Interviews** (8), **Core CS & APIs** (25), **Frontend Interviews** (9), **Career & Offers** (4), **Data & Infra Foundations** (7). Interactive widgets: story bank (saved in browser), Bloom-filter sizing calculator, count-min sketch demo. All 53 lessons verified at 1280 and 390 px (no console errors, no overflow); fixed a mobile grid overflow in the shared Shell. Registered in nav, search and home. | 1.5 follow-ups for the Playbook, then Phase 5 (practice hub) and Phase 6 (SEO, PWA, trust). |
| 2026-12-11 | Study-plan curriculum extended to 243 stops: Design Problems, Machine Coding, Behavioural, Core CS, Frontend, Career and Foundations are now scheduled in generated plans (all ids validated; verified plan -> lesson navigation). | 1.5 follow-ups for the Playbook, then Phase 5 and 6. |
| 2026-12-11 | Item 1.5 done: 294 follow-up questions with hints (3 per Playbook lesson), rendered as a reveal list above each quick check. Verified at 1280 and 390 px. | Phase 5 practice engine, then Phase 6. |
| 2026-12-11 | Phase 5 shipped as the **Practice Hub** (`src/practice/`, in the Interview Prep menu): Readiness, Question drill, Flashcards (spaced repetition), Explain it, Spot the flaw, Timed mock, Architecture canvas. All tabs exercised in Playwright at 1280 and 390 px (no overflow). Honest gap: 5.1 authored question volume. | Phase 6: SEO/prerender/sitemap, PWA, analytics, trust pages. |
| 2026-12-11 | Phase 6 shipped: path URLs with legacy redirect, per-page meta, build-time prerender of 425 pages, sitemap, robots, JSON-LD, Progress & Sync, Cheat Sheets with print CSS, PWA/offline, analytics, About page, config for DSA link and author. Verified in Playwright at 1280 and 390 px (URL migration, deep links, back button, sync round trip, service worker, no overflow or console errors). | Fill `src/config.js`; enable Vercel Web Analytics; optional: author more quiz questions (5.1), SSR the lesson bodies (6.2). |
| 2026-12-11 | Closed the two partial items: 6.2 now server-renders the lesson body of all 425 pages; 5.1 grew by 196 authored questions. Also fixed nine sections that still read/wrote the old `?ep=` query, so `/practice/drill`, `/playbook/redis-cache` etc. now select the right item on load and in-page navigation updates the path. Verified by loading two pages per section (deep links show the right lesson), plus the earlier checks. | Remaining `[~]`: 5.1 volume, 6.5 needs a backend, 6.6 needs analytics enabled, 6.8/6.9 need `src/config.js` filled in. |
| 2026-12-11 | Added 310 authored questions (2 per lesson) to every remaining section: Security, JS interviews, Design Problems, Machine Coding, Behavioural, Core CS, Frontend, Career, Foundations. Validated shape and ids (0 bad, 0 missing); drill still runs in the browser. | Optional: more questions per lesson. |
| 2026-12-16 | Case studies: 7 new Design Problems in a "Traffic surges & booking" group (Tatkal booking, flash-sale crash, Cricbuzz-style live scores, redBus/AbhiBus booking, Uber, Netflix, YouTube; now 29) and 4 new Incident Lab scenarios (10 AM booking rush, big sale meltdown, final-over stampede, bus seat ghost locks; now 19). Lint, tests, build (520 pages) and browser checks pass. | Redirects from old /fe-core, /be-core, /toolkit URLs. |
| 2026-12-23 | Coverage audit of the seven "Concepts to master" lists (254 topics, `COVERAGE.md`). Added 26 Dev Fundamentals lessons (SQL 10, Next.js 9, React 4, Node 3), 16 AWS topics, in-depth text + code + interview Q&A for the original 30 AWS topics, and 14 labs. Fixed light-theme contrast of lab switches and AWS zones. New checks: `scripts/audit-topics.mjs`, `scripts/validate-topics.mjs`. Lint, tests, build (864 pages) and browser checks at 1280 and 390 px pass. | Re-run the audit when a new topic list arrives. |
| 2026-12-24 | No more one-line answers: every interview answer in Dev Fundamentals (all 8 tracks) and the AWS guide, and every AWS "Words to know" definition, now has a second paragraph with the reasoning, an example or the likely follow-up. `scripts/validate-topics.mjs` fails if an answer is under 45 words or a definition under 30. | Apply the same minimum to other sections when they are next edited. |
| 2026-12-24 | Same minimum applied to the Playbook (118 lessons) and Core CS (28): every follow-up answer is at least 45 words and every vocabulary definition at least 30, enforced by `scripts/validate-topics.mjs`. | Behavioural, Frontend, Career and Foundations still have short hints. |
| 2026-12-24 | Interview questions (3 each) added to the 14 Playbook lessons that had none; the validator now requires at least 2 per lesson. | Behavioural, Frontend, Career and Foundations still have short hints. |
| 2026-12-24 | Same minimum applied to Frontend Interviews (12 lessons): follow-up answers 45+ words, definitions 30+. | Behavioural, Career and Foundations still have short hints; Frontend System Design (`fesd`) not reviewed. |
| 2026-12-25 | Visible errors fixed. Frontend System Design no longer shows research notes: `scripts/fesd-public.mjs` strips them when `answers.js` is built (they stay in `docs/fesd`), a test blocks them, and 18 follow-ups without an answer now have a sourced one. `/jsmethods/...` links open the right method and the address bar follows the choice. Facts updated: Lambda limit 30 minutes (since November 2026), OWASP Top 10 2025, Next 16 `updateTag`/`revalidateTag`, company examples in sharding and microservices. | 138 Frontend System Design topics have no real-world example; the section is hidden until one is found. |
| 2026-12-25 | Loading speed: each section is now its own download (`src/pages.jsx`) instead of one 2.7 MB script. On a simulated 1.6 Mbps connection pages are usable in 1.5 to 4.6 s, down from 14.6 s. The search index, counts and titles are worked out at build time (`scripts/site-data-plugin.mjs`, `src/nav/buildIndex.js`); shared lesson parts live in `src/playbook/kit.jsx`; stylesheet order is fixed in `src/stylesheets.js`. Missing `/assets` files now return 404 instead of the home page. | Practice (795 KB) and Playbook (604 KB) are still the heaviest: split them by lesson if needed. |
| 2026-12-25 | Topics missing from a real list of about 190 interview questions: new **HTML & CSS** track (10 lessons, 6 live labs); React class components, `connect` + Redux Persist, Thunk vs Saga, React Router; Axios vs Fetch, webpack; `package.json` and nodemon, Express + SQLite; MongoDB date ranges and `findOne`; JS Interviews: merge and sort polyfill, 2D arrays, BFS vs DFS; Career: Agile, Scrum, Waterfall, tickets. | Add `dev-*` tracks to the study plan. |
| 2026-12-26 | Compared the guide with seven public system-design collections (190 topics, `SYSTEM-DESIGN-COVERAGE.md`). Added 13 Playbook lessons with simulators, 20 Design Problems (now 49, with a "Search, news & AI" group), 5 Machine Coding problems, 13 table-style trade-off sheets and a **Library** section. Tests now check every design problem's links and run every machine-coding solution. | Confirm by hand the library links marked "not checked". |
| 2026-12-26 | Second pass over the system-design comparison, checking the text of each linked page. Added 6 Playbook lessons (now 137), 12 Design Problems (now 61), 3 table sheets, a Paxos page, and fuller text where a topic was only mentioned. `SYSTEM-DESIGN-COVERAGE.md` now has 207 topics. | Confirm by hand the library links marked "not checked". |
| 2026-12-28 | Labs added to existing pages: 6 Core CS simulators, 6 Design Problem labs, 6 Machine Coding simulators, tested Java versions of 7 problems, a line-by-line sample interview and live checks in the story bank. | Behavioural, Career and Foundations still have short hints. |
| 2026-12-29 | Core interview rounds without DSA: 24 Core CS lessons (operating systems, networking, Java concurrency, transactions), 9 SQL interview patterns, 6 low-level designs plus 3 method lessons, 11 Behavioural lessons with preparation for Google, Microsoft, banks and consultancies, and a spoken question drill. All in the study plan and the Practice Hub. | The first 10 Behavioural lessons, Career and Foundations still have short hints. Company facts for Wells Fargo and the Deloitte case come from search summaries: read the pages by hand. |
| 2027-01-01 | Compared the site with about 100 interview points (no DSA) and filled the gaps: 5 Java lessons with tested programs, code-review, take-home and AI-tool questions, LLM basics, 7 simulators, more follow-ups (`src/lessons/gapFill/`). | Python or Go essentials in the same shape, if wanted. |
