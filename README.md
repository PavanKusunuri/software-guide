# ScaleLab — interactive interview prep

Live site: https://scalelab-chi.vercel.app (deployed from the `main` branch only).

## Where to start

Open the home page: **Pick a technology** groups everything by what you want to learn (React, JavaScript, Node.js, Python & backend, Cloud & DevOps, Databases, System design). Atlases are marked with an **ATLAS** tag. The top menu is grouped the same way.

| I want to prepare for… | Open |
|---|---|
| React | React Deep Dive `/react` (10 lessons: useState, keys, useEffect, useRef, Context, useReducer, Redux vs Zustand, useMemo, useCallback, performance; live demos with render counters), React Machine Coding `/reactbuild` (15 build tasks with working components: search multi-select, tag input, multi-step form, data table, partial failures, Kanban, file explorer, toasts, virtual DOM diff, common React bugs, JSX/events/default props, 10,000-seat map, live cursors, shared Button, plain-DOM to-do), plus `/react-atlas/` (10 labs, 41 flip cards) |
| Node.js | Node.js Interview Labs `/nodelab` (execution order, blocking and Workers, streams, rate limiting, caching), `/node-atlas/` (7 labs, 36 flip cards), plus the Node.js Visual Guide at `/node` |
| AWS | `/aws-atlas/` (11 labs, 43 flip cards), plus the AWS Visual Guide at `/aws` |
| DynamoDB | `/dynamodb-atlas/` (8 labs, 35 flip cards) |
| JavaScript | JavaScript Interview Labs `/jslab` (real code running: this, closures, equality, copying, Promise combinators, debounce), JavaScript Deep Dive `/js`, JavaScript Interviews `/jsprep` (49 lessons including live-coding utilities and coding problems, output puzzles, question bank), Array & String Methods `/jsmethods` |
| Senior situational questions | Real-Time Questions `/realtime` (176 questions in 13 topics: production, design, system design, JavaScript, TypeScript, React, Node.js, Python, APIs and security, databases, AWS, DevOps, your project; timed mock mode) |
| Frontend scenario questions | Frontend Scenario Questions `/feqa` (15 questions asked in 2026: 100k rows, memory leaks, migrations, A/B tests, real-time updates; an animated simulator and five follow-ups each) |
| Real interview questions | Interview Q&A `/qa` (project walkthrough, Lambda vs cron, Context, Redux, event loop, closures, promises, useEffect, unique characters) |
| Full-stack basics, any framework | Full-Stack Skills `/fullstack` (5 lessons: what an ORM does, unit testing, testing UI components, coverage, where to deploy; a simulator each) |
| Core interview rounds (no DSA) | Behavioural `/behavioral` (21 lessons, company preparation, a spoken drill), Machine Coding `/lld` (3 method lessons, 32 problems you can run), SQL Course `/sqlcourse` (25 lessons, 9 of them interview patterns), Core CS `/cs` (52 lessons: operating systems, networking, transactions, concurrency in Java), then repeat with the Practice Hub `/practice` |
| A study plan | Interview Prep `/interview` |
| System design | Scaling Playbook `/playbook`, Design Problems `/problems` (61 full walkthroughs), System Designs `/systems`, Library `/library` (20 landmark systems and a checked reading list). Topic coverage: `SYSTEM-DESIGN-COVERAGE.md` |

There is no Python Atlas. Python & backend has one page per technology: `/python`, `/django`, `/drf`, `/fastapi`, `/pytest`, `/restapi`, `/graphql`, `/docker`, `/cicd`. `/devstack` lists them all.

The top menu groups everything as **Learn**, **Cloud & DevOps**, **Interview** and so on. Press `Ctrl/Cmd+K` to search every lesson.

## Layout of the code

- `src/pages.jsx`: page map (`ep` id → section, each one its own download). `src/App.jsx` is the shell around it.
- `src/nav/routes.js`: sections, menu groups and URL rules. `src/nav/buildIndex.js` works out search and the counts at build time (served by `scripts/site-data-plugin.mjs`). New CSS files go in `src/stylesheets.js`.
- `src/components/Home.jsx`: home page, including the technology tracks.
- `src/<section>/`: one folder per guide (`playbook`, `js`, `jsprep`, `node`, `interviewqa`, `interview`, …).
- `public/<name>-atlas/index.html`: the standalone Atlas pages (plain HTML, no build step).

## Develop

```bash
npm install
npm run dev        # local site
npm test           # vitest
node scripts/verify-java-lessons.mjs && sh src/lld/java/run-tests.sh   # Java examples (JDK 21+)
npm run build      # vite build + prerender
```

## Deploy

Push to `main`. CI runs build, lint and tests, and Vercel deploys `main` to production. Other branches only create preview deployments, so work directly on `main`. See `WORKING-RULES.md`, `TRACKER.md` and `ROADMAP.md` for the working rules.
