# FESD interview answers: three samples

Format for every topic: **Plain explanation**, **Say it to the interviewer**, **Real-world example**, **Trade-offs**, **Likely follow-ups**.

---

## 1. CSR vs SSR (Rendering)

**Plain explanation.** Client-side rendering (CSR) sends the browser a mostly empty HTML shell and a JavaScript bundle. The browser runs the JavaScript and builds the page. Server-side rendering (SSR) builds the HTML on the server for each request, so the user sees real content before the JavaScript loads. Both still need JavaScript to become interactive.

**Say it to the interviewer.** "I'd pick based on what the user needs first. Behind a login, like a dashboard, CSR is simpler and cheaper to run, because nothing needs to be indexed and the data is per user. For public pages where first paint and SEO matter, I'd use SSR, or SSR with caching, so the content arrives in the first response. I'd measure first contentful paint and time to interactive before and after to confirm the choice."

**Real-world example.** Netflix's 2018 web performance case study reported that keeping server-rendered HTML but removing the client-side React code cut its time to interactive by about half, because the browser no longer had to download and run that framework before the page became usable. That is a good example of splitting the work between server and client. Logged-in tools such as analytics dashboards are the common CSR case, since their content is private and personalised.

**Trade-offs.**
- CSR: cheap hosting (static files on a CDN), slow first paint on slow devices, weak SEO without extra work.
- SSR: fast first paint and good SEO, but every request costs server CPU, TTFB rises, and you must handle hydration mismatches.
- A hybrid (SSG or ISR for public pages, CSR for the app area) is often the right answer.

**Likely follow-ups.**
1. What is hydration, and why can it hurt? It attaches event handlers to HTML the server already sent. A large bundle makes the page look ready but unresponsive for a while.
2. How do you cache SSR pages? Use a CDN with `Cache-Control` and `stale-while-revalidate`, or cache per user segment only when the page has no private data.
3. Where does SSG or ISR fit? Pages that change rarely get built once or regenerated in the background, which gives static speed with a bounded staleness window.

---

## 2. INP (Performance)

**Plain explanation.** Interaction to Next Paint (INP) measures how long the page takes to show a visible response after a user clicks, taps or types. It records the slowest typical interaction during a visit, ignoring rare outliers. Google made it a Core Web Vital in 2024, replacing First Input Delay (FID). FID only measured the delay before the first handler ran, while INP covers the whole path to the next frame.

**Say it to the interviewer.** "INP is about responsiveness across the whole visit. The usual cause is a long task on the main thread, so I'd first find the interaction that is slow with the Performance panel or real-user data. Then I'd break the work into smaller pieces, move heavy computation to a worker, and avoid re-rendering large trees on every keystroke. I'd defer non-urgent updates and verify the change in field data, not only in the lab."

**Real-world example.** A product listing page with a filter sidebar is a typical case. Ticking one filter re-renders a list of a few thousand items and recalculates prices on the main thread, so the checkbox appears to freeze. Virtualising the list, memoising the row components and marking the list update as non-urgent usually brings INP back under the 200 ms "good" threshold.

**Trade-offs.**
- Yielding to the main thread often adds overhead and more code paths to test.
- Memoisation helps only when props are stable. It also adds memory and comparison cost.
- Moving work to a worker removes it from the main thread but adds serialisation cost and message latency.

**Likely follow-ups.**
1. What is a good INP value? Under 200 ms at the 75th percentile of page loads.
2. Why does INP use the worst interaction and not the average? Users notice the one slow action. A single slow click on a checkout form matters more than many fast ones.
3. How is INP different from TBT? Total Blocking Time is a lab proxy. INP is measured from real users, across the whole visit.

---

## 3. Optimistic Updates (State)

**Plain explanation.** An optimistic update changes the UI immediately, as if the server had already accepted the action. The app then sends the request. If it succeeds, nothing else happens. If it fails, the app rolls the UI back to the saved previous state and shows an error. The user gets instant feedback, and the server stays the source of truth.

**Say it to the interviewer.** "I'd use an optimistic update where the action is very likely to succeed and the user expects instant feedback, such as a like or a reorder. Before I change the UI, I'd snapshot the current state. If the request fails, I'd restore the snapshot and tell the user. When the response returns, I'd reconcile with the server's copy, because the server may have changed the data too. I'd avoid this for payments or anything where a visible but reversed change would be harmful."

**Real-world example.** Like buttons on social feeds work this way: the heart fills at once, and the count changes before the network call finishes. If the call fails, the heart returns to its previous state. Drag-and-drop reordering in task boards follows the same pattern.

**Trade-offs.**
- Feels instant, but a rollback can confuse users if it happens after they have moved on.
- Needs careful handling of concurrent edits, such as two rapid toggles that return out of order.
- Adds code for snapshots and rollback, so you need tests for failure paths.

**Likely follow-ups.**
1. How do you handle two rapid updates? Queue mutations per item, or send the latest intent and reconcile with the server's response. Ignore stale responses by comparing versions.
2. What about the server returning a different value? Replace the optimistic value with the server value when the response arrives. Do not keep your guess.
3. How does TanStack Query support this? Its `onMutate` hook saves a snapshot and applies the change, `onError` rolls it back, and `onSettled` refetches to reconcile.
