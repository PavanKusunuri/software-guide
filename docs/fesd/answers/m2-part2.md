# Session 4: Performance topics 11–20

Status: drafted. WebFetch is not available in this session, so every source was opened with the web-fetch agent, as in S3. The agent returned verbatim quotes from each page, and the quotes below come from those reports. Real-world examples were searched with WebSearch and the candidate pages were opened before use. Lines marked NEEDS SOURCE have no verified support yet.

Sources that could not be reached: lodash.com (DNS failure, so the debounce definition is NEEDS SOURCE), developer.chrome.com (DNS failure, so the Lighthouse overview page was not read), and medium.com (not opened, so the Insider Engineering post is not used).

Real-world examples: one verified example, Fotocasa, is used for topic 20. The other nine topics say "No public example verified yet." Search results that were only snippets, benchmarks, tutorials or individual blog posts were not used as examples.

---

## 11. Bundle Analysis

**Plain explanation.** Bundle analysis draws a picture of what is inside your JavaScript bundles, with the size of each module. It shows which dependencies are large or duplicated, so you can replace them or import less. Moment.js is a common example. Its own README now says it is "a legacy project, now in maintenance mode," so new projects should choose something else.

**Say it to the interviewer.** "I run a bundle visualiser in CI and watch the size of each chunk. When something grows without a reason, I open the treemap, find the module, and replace it or import only the part I use. Tree shaking only works with ES modules, so I check that the library supports it."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: size regressions are visible, and the treemap shows the cause, not just the total.
- Cost: the tool shows what is in the bundle, not what runs on load. (NEEDS SOURCE for the claim about load-time behaviour.) Running it in CI adds a step to keep up to date.

**Likely follow-ups.**
1. *What does a bundle analyser show?* webpack-bundle-analyzer describes itself as "Webpack plugin and CLI utility that represents bundle content as convenient interactive zoomable treemap," and says "It will create an interactive treemap visualization of the contents of all your bundles." Source: [webpack-bundle-analyzer on GitHub](https://github.com/webpack-contrib/webpack-bundle-analyzer).
2. *How does a tool find the source of a byte?* source-map-explorer says it "determines which file each byte in your minified code came from." Source: [source-map-explorer on GitHub](https://github.com/danvk/source-map-explorer).
3. *Why does tree shaking depend on module format?* web.dev says: "Tree shaking addresses this by taking advantage of how static `import` statements pull in specific parts of ES6 modules," and "Because tree shaking is more difficult to do for CommonJS modules, webpack won't know what to prune." Source: [web.dev, Reduce JavaScript payloads with tree shaking](https://web.dev/articles/reduce-javascript-payloads-with-tree-shaking).

Moment.js status: the moment README says "Moment.js is a legacy project, now in maintenance mode. New features are not being accepted." The page does not recommend a replacement. Source: [moment on GitHub](https://github.com/moment/moment). The tip's suggestion of date-fns or dayjs as replacements is NEEDS SOURCE.

**Sources**
- https://github.com/webpack-contrib/webpack-bundle-analyzer (opened)
- https://github.com/danvk/source-map-explorer (opened)
- https://github.com/btd/rollup-plugin-visualizer (opened; the README says "Visualize and analyze your bundle to quickly see which modules are taking up space." Not used as a follow-up, but it is a second visualiser option.)
- https://github.com/moment/moment (opened)
- https://web.dev/articles/reduce-javascript-payloads-with-tree-shaking (opened)

---

## 12. Prefetch and Preload

**Plain explanation.** `preload` tells the browser to fetch something this page needs soon, earlier than it would find it on its own. `prefetch` hints at something the user will probably need on a later page, and browsers give it a lower priority. `preconnect` opens the connection to another origin early, so the first request to it is faster.

**Say it to the interviewer.** "I preload only the few assets the browser would otherwise find late, such as a hero font or an image the page depends on. Preloading too many assets makes them compete, so none of them gets priority. I use prefetch for the next likely page and preconnect for a third-party origin I know I will call."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: critical resources start earlier.
- Cost: every extra preload competes with the resources that matter most. (NEEDS SOURCE for the claim that unused prefetches waste bandwidth.)

**Likely follow-ups.**
1. *What is preload for?* web.dev says preload means "you are telling the browser that you would like to fetch it sooner than the browser would otherwise discover it." Source: [web.dev, Preload critical assets](https://web.dev/articles/preload-critical-assets).
2. *Why does prefetch get a lower priority?* MDN says prefetch "provides a hint to browsers that the user is likely to need the target resource for future navigations," and "in general browsers will give prefetch resources a lower priority than preload ones." Source: [MDN, rel=prefetch](https://developer.mozilla.org/en-US/docs/Web/HTML/Attributes/rel/prefetch).
3. *Why not preload everything?* web.dev says: "avoid preloading too many resources. If too many resources are prioritized, effectively none of them are." Source: [web.dev, Preload critical assets](https://web.dev/articles/preload-critical-assets) (LCP section).

For preconnect, MDN says it "is a hint to browsers that the user is likely to need resources from the target resource's origin." Source: [MDN, rel=preconnect](https://developer.mozilla.org/en-US/docs/Web/HTML/Attributes/rel/preconnect). The MDN preload page explains the benefit: "the benefits can be seen much more clearly the later resources are discovered and the larger they are." Source: [MDN, rel=preload](https://developer.mozilla.org/en-US/docs/Web/HTML/Attributes/rel/preload).

The tip's rule to prefetch on link hover or viewport entry is NEEDS SOURCE.

**Sources**
- https://web.dev/articles/preload-critical-assets (opened)
- https://developer.mozilla.org/en-US/docs/Web/HTML/Attributes/rel/preload (opened)
- https://developer.mozilla.org/en-US/docs/Web/HTML/Attributes/rel/prefetch (opened)
- https://developer.mozilla.org/en-US/docs/Web/HTML/Attributes/rel/preconnect (opened)

---

## 13. Compression

**Plain explanation.** The server compresses text files such as HTML, CSS, JavaScript and JSON with gzip or Brotli, and the browser decompresses them. Images and video are not compressed this way, because they already use their own formats.

**Say it to the interviewer.** "I turn on Brotli for text at the CDN or server, with gzip as the fallback. I precompress static files at build time, so the server does not compress them on every request. For a middle setting I would use a moderate level, because the top level costs more CPU for a small gain."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: text files are much smaller on the wire. web.dev reports "The savings range from 65% to 86% depending on the file and the algorithm."
- Cost: compression takes CPU, so higher levels are slower. web.dev says "settings in the middle of the range tend to offer the best trade-off between compression ratio and speed." (The tip's claim of "the highest Brotli level" for static files is NEEDS SOURCE.)

**Likely follow-ups.**
1. *Which files should be compressed?* web.dev says: "gzip and Brotli are commonly-used compression algorithms that perform best on text-based assets: CSS, JavaScript, HTML." Source: [web.dev, Reduce network payloads using text compression](https://web.dev/articles/reduce-network-payloads-using-text-compression).
2. *Why precompress?* The same page says: "static compression is possible, which is when the response is compressed ahead of time." Source: same page.
3. *Brotli or gzip?* web.dev says: "Wherever possible, prefer Brotli over gzip." MDN describes br as "A format using the Brotli algorithm structure (defined in RFC 7932)." Sources: [web.dev, text compression](https://web.dev/articles/reduce-network-payloads-using-text-compression) and [MDN, Content-Encoding](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Content-Encoding).

The tip's "15–20%" gain of Brotli over gzip is NEEDS SOURCE. The Brotli project page says only "Brotli is a generic-purpose lossless compression algorithm," so it does not give a figure. Source: [google/brotli on GitHub](https://github.com/google/brotli).

**Sources**
- https://web.dev/articles/reduce-network-payloads-using-text-compression (opened)
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Content-Encoding (opened)
- https://github.com/google/brotli (opened)

---

## 14. Debounce and Throttle

**Plain explanation.** Debounce waits until the user stops for a set time, then runs the function once. It suits search-as-you-type. Throttle runs the function at most once per time window. It suits scroll and resize events. (NEEDS SOURCE: the lodash documentation page could not be reached, so these two definitions are not backed by a source here.)

**Say it to the interviewer.** "For search-as-you-type I debounce, so I send one request after the user pauses, not one per keystroke. For scroll and resize I throttle, or I avoid the scroll handler and use IntersectionObserver. I also mark scroll listeners as passive, so scrolling does not wait for my code."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: fewer function calls and fewer requests.
- Cost: the result arrives after the pause, so the UI can feel slower. (NEEDS SOURCE.) The 200–300 ms debounce delay in the tip is NEEDS SOURCE.

**Likely follow-ups.**
1. *What does passive do?* MDN says: "A passive listener cannot cancel the event, so the browser does not need to wait for it to finish before scrolling." Source: [MDN, addEventListener](https://developer.mozilla.org/en-US/docs/Web/API/EventTarget/addEventListener).
2. *Why use IntersectionObserver instead of a scroll handler?* MDN says the Intersection Observer API "provides a way to asynchronously observe changes in the intersection of a target element with an ancestor element." Source: [MDN, Intersection Observer API](https://developer.mozilla.org/en-US/docs/Web/API/Intersection_Observer_API). Observing an element is different from running a handler on every scroll event, so this is the reason to prefer it for visibility checks.
3. *Is a listener passive by default?* MDN says: "For other events and targets, the default is false." Source: [MDN, addEventListener](https://developer.mozilla.org/en-US/docs/Web/API/EventTarget/addEventListener). So you must set `passive: true` yourself for ordinary scroll listeners.

**Sources**
- https://developer.mozilla.org/en-US/docs/Web/API/EventTarget/addEventListener (opened)
- https://developer.mozilla.org/en-US/docs/Web/API/Intersection_Observer_API (opened)
- https://lodash.com/docs/4.17.15#debounce (NOT OPENED: DNS failure, so no debounce or throttle definition is verified)

---

## 15. Memoization

**Plain explanation.** Memoization keeps the result of a calculation or a component's output, and reuses it when the inputs have not changed. In React this means `useMemo` for values, `useCallback` for functions, and `React.memo` for components.

**Say it to the interviewer.** "I measure first. React says `useMemo` is valuable only in a few cases, and `memo` only helps when a component re-renders often with the same props. I fix the cause first, such as state that is too high up. The React Compiler now does much of this automatically."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: skipped work when inputs stay the same.
- Cost: memoization is not free. The React docs say "memoization is a performance optimization, not a guarantee," so React may still re-render a memoized component. (NEEDS SOURCE for the claim that memoization adds memory and code complexity.)

**Likely follow-ups.**
1. *When does `memo` help?* React says a memoized component is "only valuable when your component re-renders often with the same exact props." Source: [react.dev, memo](https://react.dev/reference/react/memo).
2. *Does `memo` stop every re-render?* React says: "But React may still re-render it: memoization is a performance optimization, not a guarantee." Source: [react.dev, memo](https://react.dev/reference/react/memo).
3. *Does the React Compiler replace `useMemo`?* React says: "React Compiler automatically memoizes values and functions, reducing the need for manual useMemo calls." Source: [react.dev, useMemo](https://react.dev/reference/react/useMemo) and [react.dev, React Compiler](https://react.dev/learn/react-compiler).

The useCallback page supports the most common case for it: "You pass it as a prop to a component wrapped in memo." Source: [react.dev, useCallback](https://react.dev/reference/react/useCallback). The tip's rule to fix state placement and unstable props first is NEEDS SOURCE, although the React docs above support measuring first.

**Sources**
- https://react.dev/reference/react/useMemo (opened)
- https://react.dev/reference/react/memo (opened)
- https://react.dev/reference/react/useCallback (opened)
- https://react.dev/learn/react-compiler (opened)

---

## 16. Virtualized Lists

**Plain explanation.** A virtualised list renders only the rows visible in the viewport, plus a small buffer. The rest of the data is kept in memory but not in the DOM. react-window says it "only renders the rows (and columns) visible within the scroll element's viewport."

**Say it to the interviewer.** "For a long list, I render only what is visible, using react-window or TanStack Virtual. The DOM size stays about the same however long the list is. I keep the overscan small, because too much of it hurts performance."

**Real-world example.** No public example verified yet. (The web.dev react-window article is Google's guidance, not a company production case, so it is not used here as an example.)

**Trade-offs.**
- Gain: the DOM stays small, and scrolling stays fast with thousands of rows.
- Cost: rows need known or measured heights, and focus and accessibility need extra care. (NEEDS SOURCE for the accessibility point and for the ">200 rows" threshold in the tip.)

**Likely follow-ups.**
1. *What is list virtualisation?* web.dev says it "is the concept of only rendering what is visible to the user." Source: [web.dev, Virtualize large lists with react-window](https://web.dev/articles/virtualize-long-lists-react-window).
2. *Why keep the overscan small?* The same page says: "However, overscanning too many entries can affect performance negatively." Source: same page.
3. *Is there a native CSS option?* MDN says the `content-visibility` property "controls whether or not an element renders its contents at all." web.dev says it "enables the user agent to skip an element's rendering work, including layout and painting." Sources: [MDN, content-visibility](https://developer.mozilla.org/en-US/docs/Web/CSS/content-visibility) and [web.dev, content-visibility](https://web.dev/articles/content-visibility). This suits sections of a page more than a fixed-height list with keyboard focus, so virtualised lists are still needed for very long lists.

**Sources**
- https://github.com/bvaughn/react-window (opened)
- https://github.com/TanStack/virtual (opened)
- https://web.dev/articles/virtualize-long-lists-react-window (opened)
- https://developer.mozilla.org/en-US/docs/Web/CSS/content-visibility (opened)
- https://web.dev/articles/content-visibility (opened)

---

## 17. Web Workers

**Plain explanation.** A web worker runs JavaScript on a background thread, so heavy work does not block the page. The worker cannot touch the DOM. The two sides communicate with messages, and MDN says "The magic of workers happens via the postMessage() method and the onmessage event handler."

**Say it to the interviewer.** "I move heavy work such as parsing, search or image processing into a worker, so the UI keeps responding. The worker cannot change the DOM, so it sends back results with `postMessage`. For large binary data I transfer the buffer instead of copying it."

**Real-world example.** No public example verified yet. (A DEV Community post reports an INP gain after moving a script to a worker, but it is an individual's account and not a company case, so it is not used.)

**Trade-offs.**
- Gain: the main thread stays free for input and rendering.
- Cost: data passed between threads is copied by default, and the worker cannot use the DOM. MDN says "The data is copied rather than shared."

**Likely follow-ups.**
1. *Why can't a worker touch the DOM?* MDN says: "For example, you can't directly manipulate the DOM from inside a worker." Source: [MDN, Using Web Workers](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers).
2. *What kind of data can be sent?* MDN says: "The data may be any JavaScript object that can be handled by the structured clone algorithm." Source: [MDN, Worker.postMessage()](https://developer.mozilla.org/en-US/docs/Web/API/Worker/postMessage).
3. *What does a transfer do?* MDN says: "The ownership of these objects is given to the destination side and they are no longer usable on the sending side." The transferable page adds: "Following a transfer, the original object is no longer usable," and "any attempt to read or write the object will throw an exception." Sources: [MDN, Worker.postMessage()](https://developer.mozilla.org/en-US/docs/Web/API/Worker/postMessage) and [MDN, Transferable objects](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Transferable_objects).

For a friendlier API, the Comlink README describes the library as "a tiny library (1.1kB), that removes the mental barrier of thinking about postMessage." Source: [Comlink on GitHub](https://github.com/GoogleChromeLabs/comlink).

**Sources**
- https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers (opened)
- https://developer.mozilla.org/en-US/docs/Web/API/Worker/postMessage (opened)
- https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Transferable_objects (opened)
- https://github.com/GoogleChromeLabs/comlink (opened)
- https://developer.mozilla.org/en-US/docs/Web/API/Transferable (returned 404, not used)

---

## 18. Performance Budgets

**Plain explanation.** A performance budget is a limit on a metric, such as JavaScript size or a timing. web.dev says it is "a set of limits imposed on metrics that affect site performance."

**Say it to the interviewer.** "I set budgets for JavaScript size and key timings, and check them in CI with a tool such as Lighthouse CI or bundlesize. A budget that fails tells us about a regression before users do. The exact limits depend on the product."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: regressions show up early, in one place, on every change.
- Cost: someone has to choose and maintain the limits, and a limit that is too tight produces noise. (NEEDS SOURCE for this claim.)

**Likely follow-ups.**
1. *What is a budget?* web.dev says: "A performance budget is a set of limits imposed on metrics that affect site performance." Source: [web.dev, Performance budgets 101](https://web.dev/articles/performance-budgets-101).
2. *Which tools enforce budgets?* web.dev says: "There are a few open-source tools that can help you add budgeting to your build process." It then names webpack's performance features, bundlesize and Lighthouse CI. Source: same page.
3. *What does Lighthouse CI check?* Its README says: "Set and keep performance budgets on scripts and images," and "Prevent regressions in accessibility, SEO, offline support, and performance best practices." Source: [Lighthouse CI on GitHub](https://github.com/GoogleChrome/lighthouse-ci).

The tip says a budget "fails the build when exceeded." The web.dev page does not say this, and the Lighthouse CI page does not say that a failed assertion fails the job. The claim is NEEDS SOURCE. The example limit "JS ≤ 170 KB gzip" in the tip is NEEDS SOURCE and is only an example.

**Sources**
- https://web.dev/articles/performance-budgets-101 (opened)
- https://github.com/GoogleChrome/lighthouse-ci (opened)

---

## 19. Lighthouse

**Plain explanation.** Lighthouse is an automated lab audit. It loads a page on a simulated device and network and reports performance, accessibility, SEO and best-practice checks. The README says it "analyzes web apps and web pages, collecting modern performance metrics."

**Say it to the interviewer.** "Lighthouse is a lab tool. I use it to find the cause of a problem and to catch regressions in CI. I do not use its score as the success measure, because real users on real devices will differ. For that I use field data."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: a repeatable test that finds causes and catches regressions before they ship.
- Cost: the scores are not the same as real-user experience. The lab page says: "lab data and field data actually measure very different things."

**Likely follow-ups.**
1. *What does Lighthouse measure?* The README says: "Lighthouse analyzes web apps and web pages, collecting modern performance metrics." Source: [Lighthouse on GitHub](https://github.com/GoogleChrome/lighthouse).
2. *What is lab data?* web.dev says: "Lab data is determined by loading a web page in a controlled environment." It also says the lab "is useful when debugging issues or testing features before deploying to production." Source: [web.dev, Why lab and field data can be different](https://web.dev/articles/lab-and-field-data-differences).
3. *Can lab tools measure Core Web Vitals?* web.dev says: "While all of the Core Web Vitals are, first and foremost, field metrics, many of them are also measurable in the lab." It adds: "Only field measurement can accurately capture the complete picture." Source: [web.dev, Core Web Vitals](https://web.dev/articles/vitals).

The tip's statements that Lighthouse applies network and CPU throttling by default, and that scores vary between runs, are NEEDS SOURCE. The fetched text of the Lighthouse README did not include them in verbatim form. The Lighthouse overview page on developer.chrome.com could not be reached (DNS failure), so it is not cited.

**Sources**
- https://github.com/GoogleChrome/lighthouse (opened; the tail of the page was summarised, so the throttling sentence is not used)
- https://web.dev/articles/lab-and-field-data-differences (opened)
- https://web.dev/articles/vitals (opened)
- https://developer.chrome.com/docs/lighthouse/overview (NOT OPENED: DNS failure)

---

## 20. Real User Monitoring

**Plain explanation.** Real user monitoring (RUM) collects performance metrics from real visitors, not from a test lab. The web-vitals library measures the metrics in the browser, and the page sends them to an analytics endpoint. You can then segment them by device, network, country and page.

**Say it to the interviewer.** "I use the web-vitals library in production and send each metric with `navigator.sendBeacon`, so it does not block the page. I read the 75th percentile by device and by page, because that is how Google judges Core Web Vitals. I also look at the slowest groups, not only the average."

**Real-world example.** Fotocasa, the Spanish property site, reported on web.dev how it built a RUM system. The web.dev case study says: "the web-vitals library was used to capture these metrics from real users," and "Fotocasa used Datadog to collect and visualize the data." Its team used the data "identifying the target (the DOM element potentially responsible for an elevated metric value)" to find the elements that drove INP. Source: [web.dev, How improving Fotocasa's INP contributed to 27% growth in key metrics](https://web.dev/case-studies/fotocasa-cwv). Note: the same case study credits a 27% increase in lead ads to the INP work "together with other initiatives," so the 27% is not credited to INP alone.

**Trade-offs.**
- Gain: the numbers come from the users and devices you actually have, and you can see the slow segments.
- Cost: sendBeacon is for small payloads. MDN says it "asynchronously sends an HTTP POST request containing a small amount of data to a web server." Collecting data from users also has privacy and volume costs. (NEEDS SOURCE for the privacy and volume point.)

**Likely follow-ups.**
1. *Why the 75th percentile?* web.dev says: "we use the 75th percentile value of all page views to that page or site." Source: [web.dev, Defining the Core Web Vitals metrics thresholds](https://web.dev/articles/defining-core-web-vitals-thresholds).
2. *Why use sendBeacon?* MDN says it "is intended to be used for sending analytics data to a web server." Source: [MDN, Navigator.sendBeacon()](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/sendBeacon). The web-vitals README says its `sendToAnalytics()` function "uses the `navigator.sendBeacon()` method, which is widely available across browsers." Source: [web-vitals on GitHub](https://github.com/GoogleChrome/web-vitals).
3. *How big is the library?* The web-vitals README says: "The `web-vitals` library is a tiny (~3K, brotli'd), modular library for measuring all the Web Vitals metrics." Source: [web-vitals on GitHub](https://github.com/GoogleChrome/web-vitals).

Why not the 95th percentile? The web.dev threshold page says, when discussing the choice of percentile, that "using a high percentile such as the 95th, it would take just 5 outlier samples" to change the result. That supports the point that high percentiles are sensitive to outliers. It does not say to watch p95 or to focus on the slowest cohorts, so that advice is NEEDS SOURCE.

**Sources**
- https://web.dev/case-studies/fotocasa-cwv (opened)
- https://web.dev/articles/defining-core-web-vitals-thresholds (opened)
- https://web.dev/articles/vitals (opened)
- https://developer.mozilla.org/en-US/docs/Web/API/Navigator/sendBeacon (opened)
- https://github.com/GoogleChrome/web-vitals (opened; the tail was summarised, so only the verbatim usage section is quoted)

---

## Source gaps

- lodash.com (topic 14): DNS failure. The debounce and throttle definitions are NEEDS SOURCE.
- developer.chrome.com (topic 19): DNS failure. The Lighthouse overview page was not read.
- developer.mozilla.org/en-US/docs/Web/API/Transferable (topic 17): 404. The page was replaced by Transferable_objects, which opened.
- medium.com (topic 11): not opened, so the Insider Engineering post is not used.
- Pages with summarised tails: github.com/GoogleChrome/lighthouse (topic 19) and github.com/GoogleChrome/web-vitals (topic 20). Only verbatim quotes are used.
- web.dev performance budgets page (topic 18): does not say budgets fail a build, so that claim is NEEDS SOURCE.

## NEEDS SOURCE count

16 lines in this file carry a NEEDS SOURCE marker on a claim. The count is also recorded in TRACKER.md.
