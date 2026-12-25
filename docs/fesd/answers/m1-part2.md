# Session 2: Rendering topics 11–20

Status: drafted. Sources were fetched on 2026-12-21. Pages were read with `curl` and the quotes were checked against the page text, because the WebFetch tool is not available in this session. Lines marked NEEDS SOURCE have no verified support yet.

---

## 11. Reflow and Repaint

**Plain explanation.** Reflow (also called layout) works out the size and position of elements. Repaint fills in their pixels. A reflow is more costly, and it can spread to other elements that depend on the changed one. Changing a colour usually needs only a repaint.

**Say it to the interviewer.** "A reflow happens when the browser has to recalculate sizes and positions, and it is the expensive part. I avoid changing layout properties in animations, and I batch DOM changes so the browser lays out once instead of many times. For a simple colour change I expect only a repaint."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: fewer layout passes means smoother scrolling and animation.
- Cost: you must know which properties trigger layout, and that list depends on the browser.
- Generic example: a script that sets an element's width, reads its height, and repeats in a loop makes the browser recalculate layout on every pass.

**Likely follow-ups.**
1. *What counts as a reflow?* MDN defines it as: "Reflow is any subsequent size and position determination of any part of the page or the entire document." Source: [MDN, How browsers work](https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/How_browsers_work).
2. *Why can an image cause a reflow after it loads?* MDN explains: "Since we didn't declare the image dimensions, there will be a reflow once the dimensions are known." Declaring width and height up front avoids that second layout. Same source.
3. *How do I keep the layout cost low during animation?* MDN says that "everything occurring on the main thread, including calculating styles and reflow and paint, must take the browser less than 16" milliseconds to keep scrolling and animation smooth. Same source. The next topics cover which properties to avoid.

---

## 12. Virtual DOM

**Plain explanation.** A virtual DOM keeps a lightweight copy of the UI in memory. When state changes, the framework builds a new copy, compares it with the old one, and applies only the differences to the real DOM.

**Say it to the interviewer.** "The virtual DOM lets me describe the UI as a function of state, and the framework works out the minimal DOM updates. It is a pattern, not a single library feature, so I judge it by the update cost in the profiler rather than by the name."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: developers write declarative UI, and the framework decides how to update the DOM.
- Cost: an extra copy of the tree in memory, and comparison work on every update. Some frameworks skip the comparison with compiler or signal approaches (from the topic tip, not yet verified).

**Likely follow-ups.**
1. *What is the virtual DOM?* Vue's guide says: "The virtual DOM (VDOM) is a programming concept where an ideal, or 'virtual', representation of a UI is kept in memory and synced with the 'real' DOM." Source: [Vue, Rendering Mechanism](https://vuejs.org/guide/extras/rendering-mechanism.html).
2. *Is it a React invention?* The same page says: "The concept was pioneered by React, and has been adopted in many other frameworks with different implementations, including Vue." Same source.
3. *Is there one standard implementation?* The same page says: "Virtual DOM is more of a pattern than a specific technology, so there is no one canonical implementation." Same source.

---

## 13. Reconciliation

**Plain explanation.** Reconciliation is the step where the framework decides what to keep and what to change. It matches the new output with the old output, and it keeps component state when a component stays in the same place in the tree.

**Say it to the interviewer.** "Reconciliation decides whether React reuses a component or mounts a new one. The position in the tree and the component type matter, and for lists the key decides identity. Stable keys keep state and avoid wasted work."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: updates touch only what changed, and state survives re-renders.
- Cost: wrong keys or unstable positions cause state loss or remounts, which can be hard to spot.

**Likely follow-ups.**
1. *How does React decide whether to keep state?* The React docs say: "React keeps track of which state belongs to which component based on their place in the UI tree." Source: [React, Preserving and Resetting State](https://react.dev/learn/preserving-and-resetting-state).
2. *What else affects it?* The same page lists "How keys and types affect whether the state is preserved" as a topic it covers. Same source.
3. *What exactly happens when a key changes?* React throws the old component away and builds a new one. The React docs say of a component that gets a different key that it "will be recreated from scratch, including any state in the tree below it. React will also re-create the DOM elements instead of reusing them." That is useful for resetting a form, and wasteful when a key changes by accident, for example with `Math.random()`. Source: [React, Preserving and Resetting State](https://react.dev/learn/preserving-and-resetting-state).

---

## 14. Layout Thrashing

**Plain explanation.** Layout thrashing happens when code writes a style and then reads a layout value, such as an element's height, inside a loop. Each read forces the browser to recalculate layout, so the work repeats on every pass.

**Say it to the interviewer.** "I group reads first and writes second. Reads can use the last frame's layout, so the browser does one layout pass instead of one per element. In a loop I use `requestAnimationFrame` for writes, and I check the Performance panel for repeated Layout entries."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: far fewer layout passes, which keeps interactions smooth.
- Cost: the code is less direct, because reads and writes must be split into separate phases.

**Likely follow-ups.**
1. *Why do reads after writes cost so much?* web.dev explains: "you should always batch your style reads and do them first (where the browser can use the previous frame's layout values) and then do any writes." Source: [web.dev, Avoid large, complex layouts and layout thrashing](https://web.dev/articles/avoid-large-complex-layouts-and-layout-thrashing).
2. *What is a reflow in this context?* A layout recalculation. See topic 11 and [MDN, How browsers work](https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/How_browsers_work), which says "Subsequent recalculations of layout are called reflows."
3. *Is there a tool that handles this for me?* Yes. FastDOM is a small library that groups the work for you. Its README says it "Eliminates layout thrashing by batching DOM read/write operations". To find the problem first, use the Forced Reflow insight in Chrome DevTools. The basic rule from web.dev still applies: "always batch your style reads and do them first". Source: [FastDOM on GitHub](https://github.com/wilsonpage/fastdom) and [web.dev, Avoid large, complex layouts and layout thrashing](https://web.dev/articles/avoid-large-complex-layouts-and-layout-thrashing).

---

## 15. Paint and Composite

**Plain explanation.** Paint turns each element into pixels on a layer. Compositing stacks those layers on the GPU. If an animation only changes how layers are stacked (for example `transform` or `opacity`), the browser can skip paint and layout and just re-composite.

**Say it to the interviewer.** "I animate `transform` and `opacity`, because they can run on the compositor. I keep the layer count low, since each layer costs memory. I use `will-change` only on elements that are about to animate, and I remove it afterwards."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: smooth animation that does not block the main thread.
- Cost: each promoted layer uses GPU memory, and too many layers slow the page down.

**Likely follow-ups.**
1. *What creates a layer?* MDN says some elements get their own layer, including "any element which has the CSS properties of opacity, a 3D transform, will-change, and a few others." Source: [MDN, How browsers work](https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/How_browsers_work). It also says that "Promoting content into layers on the GPU (instead of the main thread on the CPU) improves paint and repaint performance."
2. *What does `will-change` cost?* MDN says: "Excessive use of will-change will result in excessive memory use and will cause more complex rendering to occur as the browser attempts to prepare for the possible change." Source: [MDN, will-change](https://developer.mozilla.org/en-US/docs/Web/CSS/will-change).
3. *Which properties are compositor-only?* Two: `transform` and `opacity`. web.dev says: "Today there are only two properties for which that is true - transforms and opacity". It adds that the element "should be on its own compositor layer." Source: [web.dev, Stick to compositor-only properties and manage layer count](https://web.dev/articles/stick-to-compositor-only-properties-and-manage-layer-count).

---

## 16. Lazy Rendering

**Plain explanation.** Lazy rendering skips the work for content that is not on screen, such as off-screen sections or collapsed panels. The browser does the work only when the content is needed.

**Say it to the interviewer.** "For long pages I use `content-visibility: auto`, so the browser skips layout and painting for off-screen sections. For heavier components I render them only when an IntersectionObserver says they are near the viewport. I give placeholders a fixed size, so the page does not jump when content arrives."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: faster first render for long pages.
- Cost: skipped content may still be in the DOM, so scroll position and search need care, and the layout must be stable when the content appears.

**Likely follow-ups.**
1. *What does `content-visibility: auto` do?* MDN says it "enables the user agent to skip an element's rendering work (including layout and painting) until it is needed, which makes the initial page load much faster." Source: [MDN, content-visibility](https://developer.mozilla.org/en-US/docs/Web/CSS/content-visibility).
2. *Is off-screen content removed from the page?* No. MDN says: "Off-screen content within a content-visibility: auto property remains in the document object model and the accessibility tree." Same source.
3. *How do I render only when visible?* The Intersection Observer API "lets code register a callback function that is executed whenever a particular element enters or exits an intersection with another element (or the viewport)." Source: [MDN, Intersection Observer API](https://developer.mozilla.org/en-US/docs/Web/API/Intersection_Observer_API).

---

## 17. Pre-rendering

**Plain explanation.** Pre-rendering generates HTML for known pages ahead of time, so crawlers and users get content before any JavaScript runs. It can be done at build time or by taking a snapshot with a headless browser.

**Say it to the interviewer.** "For public pages I'd prefer framework-native static generation or server rendering, because the output is real HTML and stays in sync with the app. A snapshot tool is a retrofit for an old single-page app, and it can drift from real behaviour, so I would test it against the live site."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: content is visible to crawlers and users without waiting for JavaScript.
- Cost: build time grows with the number of pages, and snapshots need regular regeneration.

**Likely follow-ups.**
1. *Is dynamic rendering a good long-term fix?* No. Google's page is titled "Dynamic Rendering as a workaround" and says: "Dynamic rendering was a workaround and not a long-term solution for problems with JavaScript-generated content in search engines." Source: [Google Search Central, Dynamic rendering as a workaround](https://developers.google.com/search/docs/crawling-indexing/javascript/dynamic-rendering).
2. *What does Google recommend instead?* The same page says: "Instead, we recommend that you use server-side rendering." Same source.
3. *Does it help crawlers?* Google's JavaScript SEO guide says: "server-side or pre-rendering is still a great idea because it makes your website faster for users and crawlers, and not all bots can run JavaScript." Source: [Google Search Central, JavaScript SEO basics](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics).

---

## 18. SEO and Rendering

**Plain explanation.** Search engines can run JavaScript, but rendering is slower and less reliable than reading HTML. Content and metadata in the first HTML response are the safest to index.

**Say it to the interviewer.** "I render titles, meta tags, canonical URLs and the main content on the server. I still check that the important content appears without JavaScript, and I use Search Console's URL inspection to see what Google renders."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: content is indexed reliably, and link previews and crawlers see the same content.
- Cost: server rendering adds work per request or per build.

**Likely follow-ups.**
1. *Can Google index JavaScript content?* Google's guide says the page "may stay on this queue for a few seconds, but it can take longer than that." This is the delay that makes JavaScript-only content less reliable. Source: [Google Search Central, JavaScript SEO basics](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics).
2. *What if I cannot set the canonical URL in HTML?* The same guide says: "If you can't set the canonical URL in the HTML, then you can use JavaScript to set the canonical URL and leave it out of the original HTML." Same source. Setting it in the HTML is the safer choice.
3. *Which bots cannot run JavaScript?* Google only says that "not all bots can run JavaScript." A study of crawler traffic published by Vercel in December 2024 gives names: "none of the major AI crawlers currently render JavaScript", including those of OpenAI and Anthropic. It found that Googlebot and AppleBot do render it. If a page must be readable everywhere, put its content in the HTML. Source: [Google, JavaScript SEO basics](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics) and [Vercel, The rise of the AI crawler](https://vercel.com/blog/the-rise-of-the-ai-crawler).

---

## 19. Suspense Boundaries

**Plain explanation.** A Suspense boundary shows a fallback while a child component is not ready, such as while it waits for data or code. The rest of the page can still render. Boundaries mark the regions that load independently.

**Say it to the interviewer.** "I put Suspense boundaries around independent slow regions, not around the whole page. Each region shows its own loading state, and an error boundary handles failures. That keeps the page usable while slow parts load."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: independent regions load and reveal without blocking each other.
- Cost: many small fallbacks can make the page feel busy, and fallback sizes must match the content to avoid layout shifts.

**Likely follow-ups.**
1. *What does a boundary do while a child waits?* React's docs say: "If children suspends while rendering, the Suspense boundary will switch to rendering fallback." Source: [React, Suspense](https://react.dev/reference/react/Suspense).
2. *What is a fallback?* The same page defines it as: "An alternate UI to render in place of the actual UI if it has not finished loading." Same source.
3. *How do I reveal content together or one at a time?* The page lists two usage topics: "Revealing content together at once" and "Revealing nested content as it loads." Same source. Use the nested option for independent regions, and the together option when parts must appear as one unit.

---

## 20. Choosing a Strategy

**Plain explanation.** A rendering strategy is chosen per route, not per app. The choice depends on how often the data changes, whether it is personal, whether it needs search visibility, and how fast the first paint must be.

**Say it to the interviewer.** "I'd decide route by route. Marketing and docs pages can be static. Public pages that need SEO and fresh data can be server-rendered. The logged-in app can be client-rendered with a fast shell. I'd measure first contentful paint and time to interactive to check the choice."

**Real-world example.** NEEDS SOURCE. No verified production example yet.

**Trade-offs.**
- Gain: each route gets the cheapest and fastest option that still meets its needs.
- Cost: several strategies in one project add build, deploy and debugging complexity.

**Likely follow-ups.**
1. *When is server rendering better than static?* web.dev says it is reasonable "to consider server-side rendering or static rendering over a full rehydration." Source: [web.dev, Rendering on the web](https://web.dev/articles/rendering-on-the-web).
2. *What does web.dev say about server-side rendering speed?* It says: "Server-side rendering generally produces a fast FCP." Same source.
3. *How do I choose between SSR and static for a page?* The Next.js docs give one question to ask: "Can I prerender this page ahead of a user's request?" They continue: "If the answer is yes, then you should choose Static Generation." If the content changes on every request or depends on who is asking, use SSR, or a static page that loads the changing part in the browser. Source: [Next.js, Static Site Generation](https://nextjs.org/docs/pages/building-your-application/rendering/static-site-generation).

---

## Sources

- MDN, How browsers work: https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/How_browsers_work (topics 11, 14, 15)
- MDN, will-change: https://developer.mozilla.org/en-US/docs/Web/CSS/will-change (topic 15)
- MDN, content-visibility: https://developer.mozilla.org/en-US/docs/Web/CSS/content-visibility (topic 16)
- MDN, Intersection Observer API: https://developer.mozilla.org/en-US/docs/Web/API/Intersection_Observer_API (topic 16)
- web.dev, Avoid large, complex layouts and layout thrashing: https://web.dev/articles/avoid-large-complex-layouts-and-layout-thrashing (topic 14)
- web.dev, Stick to compositor-only properties and manage layer count: https://web.dev/articles/stick-to-compositor-only-properties-and-manage-layer-count (topic 15)
- web.dev, Rendering on the web: https://web.dev/articles/rendering-on-the-web (topics 17, 20)
- Vue, Rendering Mechanism: https://vuejs.org/guide/extras/rendering-mechanism.html (topic 12)
- React, Preserving and Resetting State: https://react.dev/learn/preserving-and-resetting-state (topic 13)
- React, Suspense: https://react.dev/reference/react/Suspense (topic 19)
- Google Search Central, Dynamic rendering as a workaround: https://developers.google.com/search/docs/crawling-indexing/javascript/dynamic-rendering (topic 17)
- Google Search Central, JavaScript SEO basics: https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics (topics 17, 18)
