# Session 1: Rendering topics 1–10

Status: drafted. Sources were fetched and checked on 2026-12-20/21. Lines marked NEEDS SOURCE have no verified support yet.

---

## 1. CSR vs SSR

**Plain explanation.** Client-side rendering (CSR) builds the page in the browser with JavaScript. Server-side rendering (SSR) builds the HTML on the server for each request, so content is visible before JavaScript runs.

**Say it to the interviewer.** "For a logged-in dashboard I'd use CSR, because the content is private and personal, so search engines don't need it. For a public page where first paint and SEO matter, I'd use SSR or a static approach, and I'd check the trade-off in server cost and time to first byte."

**Real-world example.** Netflix's 2018 case study reported that its logged-out homepage kept server-rendered React but dropped client-side React, and that this cut time to interactive by over 50%. Source: [Netflix web performance case study (Medium, dev-channel)](https://medium.com/dev-channel/a-netflix-web-performance-case-study-c0bcde26a9d9). Jake Archibald's 2017 commentary on the same change: [Netflix functions without client-side React](https://jakearchibald.com/2017/netflix-and-react/).

**Trade-offs.**
- CSR: cheap to host on a CDN, but a slow first paint on slow devices and weak SEO without extra work.
- SSR: fast first paint and crawlable HTML, but every request uses server CPU and time to first byte can rise.

**Likely follow-ups.**
1. *What does "the browser builds the page" mean in CSR?* The server sends a near-empty HTML file and a JavaScript bundle. The browser runs the bundle, which changes the DOM. The official definitions: [web.dev, Rendering on the Web](https://web.dev/articles/rendering-on-the-web). It defines CSR as "rendering an app in a browser, using JavaScript to modify the DOM."
2. *Does SSR remove the need for JavaScript?* No. The page still needs hydration to become interactive. See topic 5.
3. *Is SEO still a problem with CSR?* Google renders JavaScript, but it says: "If the content isn't visible in the rendered HTML, Google won't be able to index it," and recommends server-side or pre-rendering because "not all bots can run JavaScript." Source: [Google, JavaScript SEO basics](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics).

---

## 2. Static Generation (SSG)

**Plain explanation.** SSG creates each HTML page once, at build time. A CDN then serves the files. No server work runs per request.

**Say it to the interviewer.** "I'd use static generation for pages whose content changes rarely, such as docs or marketing pages. It is the cheapest and fastest option. The limit is build time and the number of pages, because every URL needs its own HTML file."

**Real-world example.** NEEDS SOURCE. No verified production example yet.

**Trade-offs.**
- Gain: fastest delivery, cheapest hosting, easy caching.
- Cost: every URL must be generated in advance, so a site with millions of pages or fast-changing data needs ISR or SSR.

**Likely follow-ups.**
1. *What is the main downside?* web.dev says: "One of the downsides to static rendering is that it must generate individual HTML files for every possible URL." Source: [web.dev, Rendering on the Web](https://web.dev/articles/rendering-on-the-web).
2. *How do you update a static page?* Rebuild, or use ISR (topic 3).
3. *Does SSG need a server?* No. The output is files on a CDN. Dynamic parts can still run in the browser.

---

## 3. Incremental Static Regeneration (ISR)

**Plain explanation.** ISR serves a static page and rebuilds it in the background after a time window (`revalidate`) or when an event triggers it. Users get static speed with a known maximum age for the content.

**Say it to the interviewer.** "I'd use ISR when the page should be static but can be a little stale. I'd set the revalidate window to match how old the content may be, and use on-demand revalidation when the CMS changes, so editors see updates at once."

**Real-world example.** NEEDS SOURCE. No verified production example yet. The Next.js caching guide describes the mechanism, but it is not a company case study.

**Trade-offs.**
- Gain: static speed, with content that is refreshed.
- Cost: users can see stale content during the window, and the first request after expiry may be slower.

**Likely follow-ups.**
1. *How does time-based revalidation work?* The Next.js guide says you set `next: { revalidate: 3600 }` on a `fetch`, or set a route-level `revalidate`, and that the lowest value across the layouts and pages of a route sets the frequency for the whole route. Source: [Next.js, Caching (previous model)](https://nextjs.org/docs/app/guides/caching-without-cache-components).
2. *What is on-demand revalidation?* The guide says to tag data with `next.tags`, then call `revalidateTag` in a Server Action or Route Handler after a change. Same source.
3. *What is the risk?* Stale data. Pick the revalidate time based on how wrong a user is allowed to be. The Next.js guide also notes that `revalidate` values must be static numbers, such as `600`, not expressions such as `60 * 10`.

---

## 4. Streaming SSR

**Plain explanation.** The server sends HTML in pieces as each part becomes ready, instead of waiting for the slowest data. A Suspense boundary shows a fallback while its content loads, then the real content streams in.

**Say it to the interviewer.** "Streaming lets the shell and fast sections reach the browser immediately. I'd wrap slow data in Suspense boundaries, so one slow query does not block the whole page. I'd check the effect on first contentful paint and time to first byte."

**Real-world example.** NEEDS SOURCE. No verified production example yet.

**Trade-offs.**
- Gain: earlier first paint, and slow data does not block fast data.
- Cost: more complex error handling, and fallbacks can cause layout shifts if their size differs from the content.

**Likely follow-ups.**
1. *What does Suspense show?* React's docs say Suspense "will automatically switch to `fallback` when `children` suspends, and back to `children` when the data is ready." Source: [React, Suspense](https://react.dev/reference/react/Suspense).
2. *How does streaming relate to Suspense?* The same page says: "React sends [the shell] with the `fallback` first, then streams in each boundary's HTML and swaps out its `fallback` as that content arrives."
3. *Why does it help TTFB?* Only the shell has to be ready before the first byte is sent. Note: the exact timing depends on the framework. Verify the metric on your own app.

---

## 5. Hydration

**Plain explanation.** After server-rendered HTML arrives, JavaScript attaches event handlers and state to the existing DOM. Until that finishes, the page looks ready but does not respond to clicks.

**Say it to the interviewer.** "Hydration is the step where the page becomes interactive. Its cost grows with the amount of JavaScript and the number of components. I'd reduce it by shipping less code, hydrating only what is interactive, and making sure server and client render the same HTML."

**Real-world example.** NEEDS SOURCE. No verified production example yet.

**Trade-offs.**
- Gain: static HTML first, and then interactivity.
- Cost: a long gap where the page looks usable but does not respond, and mismatch bugs.

**Likely follow-ups.**
1. *What is a hydration mismatch?* React's docs say: "`hydrateRoot()` expects the rendered content to be identical with the server-rendered content. You should treat mismatches as bugs and fix them." Source: [React, hydrateRoot](https://react.dev/reference/react-dom/client/hydrateRoot).
2. *What are the typical causes?* The same page warns that in the worst case "event handlers can get attached to the wrong elements." Common causes are dates, random IDs, and browser-only checks. These causes come from the topic's own tip, so treat them as common practice.
3. *Can you avoid hydrating everything?* Yes. See topic 6 (partial hydration).

---

## 6. Partial Hydration

**Plain explanation.** Only the interactive parts of the page are hydrated. Static parts stay plain HTML and never need JavaScript. This reduces the work on the main thread.

**Say it to the interviewer.** "I'd hydrate only the components that need state or events, and delay the rest until they are visible or the browser is idle. That cuts both the bundle and the main-thread work."

**Real-world example.** NEEDS SOURCE. No verified production example yet.

**Trade-offs.**
- Gain: smaller JavaScript, less main-thread work.
- Cost: more architecture decisions, such as which parts are interactive, and the framework may not support it.

**Likely follow-ups.**
1. *What did the web.dev article cover?* It covers partial rehydration and progressive rehydration as separate concepts from full hydration. Source: [web.dev, Rendering on the Web](https://web.dev/articles/rendering-on-the-web).
2. *How do you delay hydration until visible?* Astro's docs describe `client:visible`, which "tells a component to load only once it enters the viewport." Source: [Astro, Islands](https://docs.astro.build/en/concepts/islands/).
3. *How do you measure the gain?* Compare the JavaScript size and the INP (see module 2, topic 3) before and after.

---

## 7. Islands Architecture

**Plain explanation.** The page is mostly static HTML. Small interactive components, called islands, are hydrated separately from each other and from the rest of the page.

**Say it to the interviewer.** "I'd use islands for content-heavy sites with a few interactive widgets, such as a search box or a comments section. Each island loads its own JavaScript, so the rest of the page stays light."

**Real-world example.** NEEDS SOURCE. The Astro docs describe the model, but I have not verified a production site that uses it.

**Trade-offs.**
- Gain: small bundles, and each widget can load independently.
- Cost: islands cannot share state easily, so app-like pages with shared state are a poor fit.

**Likely follow-ups.**
1. *What is an island?* Astro's docs say: "an enhanced UI component on an otherwise static page of HTML." Source: [Astro, Islands](https://docs.astro.build/en/concepts/islands/).
2. *Are islands hydrated independently?* The same page describes a client island as "an interactive JavaScript UI component that is hydrated separately from the rest of the page."
3. *When is it a poor fit?* When many components share state. This follows from the tradeoff above. It is our judgement, not a sourced claim.

---

## 8. React Server Components

**Plain explanation.** Server Components render on the server, before bundling, and send only their output to the client. Their code and libraries are not in the client bundle. They cannot use interactive hooks such as `useState`. Interactive parts are marked with `"use client"`.

**Say it to the interviewer.** "I'd keep data fetching and heavy libraries in server components, and add `"use client"` only at the interactive leaves. That keeps the bundle small and lets components read data directly on the server. Server components cannot use state, so interactivity needs a client component."

**Real-world example.** NEEDS SOURCE. No verified production example yet.

**Trade-offs.**
- Gain: smaller client bundle, and data access on the server.
- Cost: a new mental model, and the boundary between server and client code must be managed.

**Likely follow-ups.**
1. *What does a server component send to the client?* React's docs say: "The client will only see the rendered output," and that "the bundle does not include the expensive libraries needed to render the static content." Source: [React, Server Components](https://react.dev/reference/rsc/server-components).
2. *Can a server component use `useState`?* No. The docs say: "Server Components are not sent to the browser, so they cannot use interactive APIs like `useState`." The same page says to add interactivity by composing them with a client component.
3. *Where does `"use client"` go?* React's docs say it "must be at the very beginning of a file, above any imports or other code (comments are OK)." Source: [React, use client](https://react.dev/reference/rsc/use-client).

---

## 9. Edge Rendering

**Plain explanation.** HTML is rendered on servers close to the user, in the CDN's edge network. This cuts network distance. Edge runtimes are restricted: they run a subset of web and Node APIs, and they have size and time limits.

**Say it to the interviewer.** "I'd use edge rendering for personalisation or geo-based logic that needs a fast response. I'd keep the function small and avoid calls to a distant database, because that removes the benefit."

**Real-world example.** NEEDS SOURCE. No verified production example yet.

**Trade-offs.**
- Gain: low latency for logic near the user.
- Cost: restricted APIs (no file system, no `eval`), size and duration limits, and data calls that go back to a far region.

**Likely follow-ups.**
1. *What can an edge function not do?* Vercel's docs say: "you can't read or write to the filesystem" and "Calling `require` directly is not allowed." Source: [Vercel, Edge runtime](https://vercel.com/docs/functions/runtimes/edge).
2. *What are the limits?* The same page states the code size limit after gzip as 1 MB on Hobby, 2 MB on Pro and 4 MB on Enterprise, and says the response must begin within 25 seconds for streaming. Check the page for current values, since they change.
3. *Why does a far database cancel the benefit?* Each database query adds the round trip to the far region. This is a general networking fact. It is our judgement, not a sourced claim about any product.

---

## 10. Critical Rendering Path

**Plain explanation.** The critical rendering path is the work the browser must do between receiving HTML, CSS and JavaScript and drawing pixels. CSS and the DOM must both be ready before the browser can render, so CSS is render-blocking.

**Say it to the interviewer.** "I'd look at the critical path to find what blocks the first paint. CSS blocks rendering, so I'd inline critical CSS and defer the rest. Then I'd check the order of scripts, because scripts that run early delay parsing."

**Real-world example.** NEEDS SOURCE. No verified production example yet.

**Trade-offs.**
- Gain: faster first paint by removing blocking resources.
- Cost: inlined CSS is harder to cache, and deferred resources can cause a flash of unstyled content.

**Likely follow-ups.**
1. *What does the web.dev article define?* It defines the critical rendering path as "the work between receiving HTML, CSS, and JavaScript and turning them into pixels." Source: [web.dev, Critical Rendering Path](https://web.dev/articles/critical-rendering-path).
2. *Why is CSS render-blocking?* The web.dev subpage says CSS is render-blocking by default, because "the render tree needs both the DOM and the CSSOM." Source: [web.dev, Render-blocking CSS](https://web.dev/articles/critical-rendering-path/render-blocking-css).
3. *Is JavaScript render-blocking too?* NEEDS SOURCE. The page I fetched did not say this, so I have not written an answer for it. Check the subpage "Adding Interactivity with JavaScript" before using it.

---

## Sources used in this session
- https://web.dev/articles/rendering-on-the-web
- https://web.dev/articles/critical-rendering-path
- https://web.dev/articles/critical-rendering-path/render-blocking-css
- https://react.dev/reference/react-dom/client/hydrateRoot
- https://react.dev/reference/react/Suspense
- https://react.dev/reference/rsc/server-components
- https://react.dev/reference/rsc/use-client
- https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics
- https://nextjs.org/docs/app/guides/caching-without-cache-components
- https://vercel.com/docs/functions/runtimes/edge
- https://docs.astro.build/en/concepts/islands/
- https://medium.com/dev-channel/a-netflix-web-performance-case-study-c0bcde26a9d9
- https://jakearchibald.com/2017/netflix-and-react/
