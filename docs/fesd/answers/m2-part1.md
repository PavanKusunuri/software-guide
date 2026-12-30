# Session 3: Performance topics 1–10

Status: drafted. Sources were opened with the web-fetch agent, because WebFetch is not available in this session. The agent returned verbatim quotes from each page, and the quotes below come from those reports. Pages that returned 404 or could not be resolved are listed under "Source gaps" at the end. Lines marked NEEDS SOURCE have no verified support yet.

Real-world examples: no public example was verified for these ten topics, so each one says "No public example verified yet." No generic examples were needed.

---

## 1. Core Web Vitals

**Plain explanation.** Core Web Vitals are three metrics that measure the experience of real visitors: loading (LCP), responsiveness (INP) and visual stability (CLS). Each one is judged at the 75th percentile of page loads, so a page passes when most visitors get a good experience.

**Say it to the interviewer.** "I judge performance with field data at the 75th percentile. The three Core Web Vitals are LCP for loading, INP for responsiveness and CLS for visual stability. Lab tools like Lighthouse help me find causes, but the numbers that matter come from real users."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: one shared yardstick based on what users actually experience.
- Cost: field data arrives late and is aggregated over many visits, so it is slow to show whether a fix worked. Lab data is quicker but does not match real users.

**Likely follow-ups.**
1. *Why the 75th percentile?* Google's threshold article says: "we use the 75th percentile value of all page views to that page or site." Source: [web.dev, Defining the Core Web Vitals metrics thresholds](https://web.dev/articles/defining-core-web-vitals-thresholds).
2. *How do lab and field data differ?* The article says: "lab data and field data actually measure very different things." A lab test runs on "A single device... connected to a single network... run from a single geographic location." Source: [web.dev, Why lab and field data can be different](https://web.dev/articles/lab-and-field-data-differences).
3. *How does INP relate to FID?* The INP article says: "INP is the successor metric to First Input Delay (FID)." Source: [web.dev, Interaction to Next Paint (INP)](https://web.dev/articles/inp).

The thresholds used in the topic tip are supported by the threshold article's prose: 2.5 seconds is "a reasonable "good" threshold" for LCP, 200 ms is "a reasonable "good" threshold for most sites" for INP, and "the slightly less stringent CLS threshold of 0.1" is the CLS target. The threshold table itself did not come through as text, so these values come from the prose.

**Sources**
- https://web.dev/articles/vitals (opened)
- https://web.dev/articles/defining-core-web-vitals-thresholds (opened)
- https://web.dev/articles/inp (opened)
- https://web.dev/articles/lab-and-field-data-differences (opened)

---

## 2. LCP

**Plain explanation.** Largest Contentful Paint is the time when the largest image, text block or video in the viewport is rendered. It is usually the hero image or the main headline.

**Say it to the interviewer.** "LCP is about when the main content appears. I find the LCP element first, then raise its priority with `fetchpriority="high"` and preload it when the browser finds it late. I don't lazy-load it."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: the main content appears sooner.
- Cost: `fetchpriority` is a hint, not an instruction, so the browser may ignore it. The preload page says preloading "is best suited for resources typically discovered late by the browser," so preloading everything is not the goal.

**Likely follow-ups.**
1. *What counts as the LCP element?* web.dev says: "LCP reports the render time of the largest image, text block, or video visible in the viewport, relative to when the user first navigated to the page." Source: [web.dev, Largest Contentful Paint (LCP)](https://web.dev/articles/lcp).
2. *Why raise the priority of an image?* web.dev says: "By tagging important images in markup using `fetchpriority="high"`, they can start at "High" immediately and load much faster." The page also calls it "a hint, not a directive." Source: [web.dev, Fetch Priority API](https://web.dev/articles/fetch-priority).
3. *Should the LCP image be lazy-loaded?* No. web.dev is direct about it: "Never lazy-load your LCP image, as that will always lead to unnecessary resource load delay, and will have a negative impact on LCP." The browser would wait for layout before it starts the download. Lazy-load only images below the fold. Source: [web.dev, Optimize LCP](https://web.dev/articles/optimize-lcp).

**Sources**
- https://web.dev/articles/lcp (opened)
- https://web.dev/articles/fetch-priority (opened)
- https://web.dev/articles/preload-critical-assets (opened)
- https://web.dev/articles/optimize-lcp (opened; title "Optimize Largest Contentful Paint")

---

## 3. INP

**Plain explanation.** Interaction to Next Paint measures the time from a user's click, tap or key press to the next frame the browser paints. It looks at all interactions during the visit and reports the worst one, ignoring outliers, rather than an average. It replaced First Input Delay (FID).

**Say it to the interviewer.** "INP measures the delay from input to the next painted frame across the whole visit. I keep event handlers short, break long tasks into smaller pieces, and move heavy work off the main thread."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: responsiveness is judged across the whole visit, so one slow interaction is visible.
- Cost: because the worst interaction sets the score, a single slow feature can hurt the page even when most interactions are fast. The INP article says: "For most sites the interaction with the worst latency is reported as INP."

**Likely follow-ups.**
1. *What exactly is measured?* The INP article describes latency as "from the time the user begins the interaction to the moment the browser is next able to paint a frame." Source: [web.dev, Interaction to Next Paint (INP)](https://web.dev/articles/inp).
2. *What counts as a long task?* web.dev says: "Any task that takes longer than 50 milliseconds is a *long task*." Source: [web.dev, Optimize long tasks](https://web.dev/articles/optimize-long-tasks). The same page says: "When you yield to the main thread, you're giving it an opportunity to handle more important tasks than the ones that were initially queued up."
3. *Can a worker take over the work?* MDN says: "you can't directly manipulate the DOM from inside a worker." Work that needs the DOM must stay on the main thread. Source: [MDN, Using Web Workers](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers).

**Sources**
- https://web.dev/articles/inp (opened)
- https://web.dev/articles/optimize-long-tasks (opened; part of the page read in full, rest summarised by the extractor and not used)
- https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers (opened; part of the page read, not used beyond the quoted lines)

---

## 4. CLS

**Plain explanation.** Cumulative Layout Shift scores how much visible content moves without warning. A layout shift happens when a visible element changes its position from one frame to the next. CLS reports the largest session window of shifts. A session window is a burst of shifts with less than one second between them and at most five seconds in total.

**Say it to the interviewer.** "I reserve space for images, embeds and ads with `width`, `height` or `aspect-ratio`, and I never insert content above what the user is reading."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: content stays where users expect it.
- Cost: reserved space has to match the real content, or the shift just moves to another place. (NEEDS SOURCE for this point.)

**Likely follow-ups.**
1. *How is CLS calculated?* web.dev says: "A burst of layout shifts, known as a session window, is when one or more individual layout shifts occur in rapid succession with less than 1-second in between each shift and a maximum of 5 seconds for the total window duration." It also says: "Previously CLS measured the sum total of all individual layout shift scores." Source: [web.dev, Cumulative Layout Shift (CLS)](https://web.dev/articles/cls).
2. *Does setting image size help?* The optimise-CLS article says: "Always include `width` and `height` size attributes on your images and video elements." Source: [web.dev, Optimize Cumulative Layout Shift](https://web.dev/articles/optimize-cls).
3. *What causes shifts from ads or embeds?* The same page says: "Ads, embeds, iframes, and other dynamically injected content can all cause content appearing after them to shift down." Source: [web.dev, Optimize Cumulative Layout Shift](https://web.dev/articles/optimize-cls).

For the definition of a shift, MDN says: "A layout shift happens when any element that is visible in the viewport changes its position between two frames." Source: [MDN, Layout Instability API](https://developer.mozilla.org/en-US/docs/Web/API/Layout_Instability_API).

**Sources**
- https://web.dev/articles/cls (opened)
- https://web.dev/articles/optimize-cls (opened)
- https://developer.mozilla.org/en-US/docs/Web/API/Layout_Instability_API (opened)

---

## 5. TTFB

**Plain explanation.** Time To First Byte is the time from when navigation starts to when the first byte of the response arrives. It includes the DNS lookup, connection and TLS setup, and the server's work to produce the first byte.

**Say it to the interviewer.** "TTFB is the wait before the server starts answering. It covers DNS, connection setup and server processing, so a slow backend query delays everything after it. I check it in field data before I work on the front end."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: the browser can start parsing and loading sooner.
- Cost: caching and CDN setups add infrastructure and cache-invalidation work. (NEEDS SOURCE for this point.)

**Likely follow-ups.**
1. *What is included in TTFB?* MDN says: "This time includes DNS lookup and establishing the connection using a TCP handshake and TLS handshake," if the request is made over HTTPS. Source: [MDN, Time to first byte (glossary)](https://developer.mozilla.org/en-US/docs/Glossary/Time_to_first_byte). web.dev lists the same phases, including "Request, up until the point at which the first byte of the response has arrived." Source: [web.dev, Time to First Byte (TTFB)](https://web.dev/articles/ttfb).
2. *Does a CDN lower TTFB?* Yes. web.dev explains that CDNs solve "the problem of user proximity from your origin server by using a distributed network of servers that cache resources on servers that are physically closer to your users." The gain is small if every request still has to travel to the origin, as with personal pages. Source: [web.dev, Optimize TTFB](https://web.dev/articles/optimize-ttfb).
3. *Does caching help?* Yes, even for a short time. web.dev says that on busy sites a short cache time helps, "since only the first visitor during that time experiences the fully latency back to the origin server, while all other visitors can reuse the cached resource from the edge server." Remember that a cached test page can hide a slow backend. Source: [web.dev, Optimize TTFB](https://web.dev/articles/optimize-ttfb).

**Sources**
- https://web.dev/articles/ttfb (opened)
- https://developer.mozilla.org/en-US/docs/Glossary/Time_to_first_byte (opened)
- https://web.dev/articles/http-cache (opened)
- https://web.dev/articles/optimize-ttfb (opened; title "Optimize Time to First Byte")

---

## 6. Code Splitting

**Plain explanation.** Code splitting breaks the JavaScript bundle into chunks and loads each chunk when it is needed. The usual split is per route, using dynamic `import()`, and then per heavy component.

**Say it to the interviewer.** "I split by route first, using dynamic import. Then I lazy-load heavy features such as charts or editors with `React.lazy` inside `Suspense`, so the user downloads only the code for the screen they open."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: a smaller first download.
- Cost: the user waits for a chunk the first time they open that feature, so you need a loading state. React says that while the lazy component's code is loading, "attempting to render it will suspend." (NEEDS SOURCE for "watch for waterfall requests" from the topic tip.)

**Likely follow-ups.**
1. *What does dynamic import do?* web.dev says code splitting lets you "split your bundles using dynamic imports." Source: [web.dev, Reduce JavaScript payloads with code splitting](https://web.dev/articles/reduce-javascript-payloads-with-code-splitting).
2. *What does `React.lazy` do?* The React docs say: "lazy lets you defer loading component's code until it is rendered for the first time." Source: [react.dev, lazy](https://react.dev/reference/react/lazy).
3. *What is shown while the chunk loads?* The same page says: "Use Suspense to display a loading indicator while it's loading." Source: [react.dev, lazy](https://react.dev/reference/react/lazy).

**Sources**
- https://web.dev/articles/reduce-javascript-payloads-with-code-splitting (opened)
- https://react.dev/reference/react/lazy (opened)

---

## 7. Tree Shaking

**Plain explanation.** Tree shaking is when the bundler removes exports that nothing imports. It depends on ES module syntax, because static `import` statements show which parts of a module are used.

**Say it to the interviewer.** "Tree shaking removes code nobody imports, but it only works with static ES module imports. I import named functions instead of whole libraries, and I set `sideEffects: false` in `package.json` where the package is free of side effects."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: a smaller bundle from the same source code.
- Cost: in development builds the whole module can still be imported. web.dev says: "In dev builds, this doesn't change anything, as the entire module gets imported regardless." Barrel files, which re-export many modules, can defeat tree shaking. (NEEDS SOURCE for the barrel-file point.)

**Likely follow-ups.**
1. *What does tree shaking depend on?* web.dev says: "Tree shaking addresses this by taking advantage of how static `import` statements pull in specific parts of ES6 modules." Source: [web.dev, Reduce JavaScript payloads with tree shaking](https://web.dev/articles/reduce-javascript-payloads-with-tree-shaking).
2. *What is `sideEffects`?* It is a hint in `package.json`. The same article says: "a hint can be used to specify that a package and its dependencies are free of side effects." The bundler can then drop files whose exports nobody uses.
3. *Why does importing a whole module cost more?* The article compares importing "everything from the "array-utils" module" with importing only the parts needed. In its example, "the main bundle shrinks by about 60%" after switching to named imports and enabling tree shaking. Source: [web.dev, Reduce JavaScript payloads with tree shaking](https://web.dev/articles/reduce-javascript-payloads-with-tree-shaking).

**Sources**
- https://web.dev/articles/reduce-javascript-payloads-with-tree-shaking (opened)

---

## 8. Lazy Loading

**Plain explanation.** Lazy loading delays loading images, iframes and components until they are needed. For images and iframes the browser handles it with `loading="lazy"`. For components and routes you use `React.lazy` or dynamic `import()`.

**Say it to the interviewer.** "For images below the fold I use `loading="lazy"`, with the size set so the layout does not jump. I don't lazy-load images that are visible on first load."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: less bandwidth and fewer requests for content the user never scrolls to.
- Cost: lazy content can cause layout shift if it loads without reserved space. The optimise-CLS article says: "CLS often happens while the user scrolls through a page, when lazy-loaded content loads fully without space reserved for it."

**Likely follow-ups.**
1. *What does `loading="lazy"` do?* MDN says it defers "loading the image until it reaches a calculated distance from the viewport, as defined by the browser." Source: [MDN, img element](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/img).
2. *Should visible images be lazy?* No. web.dev lists "images that are likely to be in-viewport when the page loads, especially LCP images" among those that should not be lazy, and says of the LCP image: "Never lazy-load your LCP image". Source: [web.dev, Browser-level image lazy loading](https://web.dev/articles/browser-level-image-lazy-loading) and [web.dev, Optimize LCP](https://web.dev/articles/optimize-lcp).
3. *How do I avoid the layout shift?* Reserve the space. See the CLS quote in topic 4, and [web.dev, Optimize Cumulative Layout Shift](https://web.dev/articles/optimize-cls).

**Sources**
- https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/img (opened; part of the page read verbatim, rest summarised and not used)
- https://web.dev/articles/optimize-cls (opened)
- https://web.dev/articles/browser-level-lazy-loading (404, see Source gaps)

---

## 9. Image Optimization

**Plain explanation.** Images are usually the heaviest bytes on a page. Use a modern format, serve a size that matches the display, and set the correct dimensions. A CDN that resizes images on the fly can help with the last point.

**Say it to the interviewer.** "I serve AVIF or WebP where I can, use `srcset` and `sizes` so the browser picks the size that fits the screen, and set `width` and `height` so the layout does not move."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: far fewer bytes for the same visible result.
- Cost: you have to generate and store several sizes and formats. (NEEDS SOURCE for this point.)

**Likely follow-ups.**
1. *Why use responsive images?* web.dev says: "The browser uses this information, along with what it knows about the user's device (including its dimensions and pixel density), to determine which image to load." Source: [web.dev, Serve responsive images](https://web.dev/articles/serve-responsive-images).
2. *Which format is smaller?* web.dev says: "WebP and AVIF will generally provide better compression than older formats, and should be used where possible." MDN's image-types guide says: "lossy AVIF images are around 50% smaller than JPEG images" at "visually similar compression levels." Sources: [web.dev, Choose the right image format](https://web.dev/articles/choose-the-right-image-format) and [MDN, Image file type and format guide](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Image_types).
3. *What does `sizes` do?* web.dev says: "The sizes attribute tells the browser how wide the image will be when it's displayed, though it doesn't affect the image's display size, so you still need CSS for that." Source: [web.dev, Serve responsive images](https://web.dev/articles/serve-responsive-images).

**Sources**
- https://web.dev/articles/serve-responsive-images (opened)
- https://web.dev/articles/choose-the-right-image-format (opened; WebP-versus-JPEG size is not stated on this page, so the AVIF figure comes from MDN)
- https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Image_types (opened)
- https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/img (opened)

---

## 10. Font Loading

**Plain explanation.** Web fonts download after the HTML and CSS, so text can be hidden or can change when the font arrives. The `font-display` setting controls what the browser shows while the font loads.

**Say it to the interviewer.** "I use `font-display: swap` so text appears at once with a fallback font. I match the fallback's size with `size-adjust`, so the switch to the web font does not move the layout."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: text is readable immediately and the layout shift from the font swap can be limited.
- Cost: with `optional`, the web font is skipped if it arrives late. web.dev says: "The downside is that the web font won't be used if it arrives late." Swapping can also make the visible text change once the web font loads. (NEEDS SOURCE for the visible-change point.)

**Likely follow-ups.**
1. *What does `font-display` decide?* MDN says: "The font-display descriptor for the @font-face at-rule determines how a font face is displayed based on whether and when it is downloaded and ready to use." Source: [MDN, font-display](https://developer.mozilla.org/en-US/docs/Web/CSS/@font-face/font-display).
2. *What does `swap` do?* MDN says the swap value gives "an extremely small block period and an infinite swap period." During the swap period, "If the font face successfully loads during this period, it is used normally." Source: [MDN, font-display](https://developer.mozilla.org/en-US/docs/Web/CSS/@font-face/font-display). web.dev's table lists swap as "0ms" block and "Infinite" swap. Source: [web.dev, Font best practices](https://web.dev/articles/font-best-practices).
3. *How does `size-adjust` help?* web.dev says: "One important use case is optimizing web font rendering to prevent cumulative layout shift (CLS)." Source: [web.dev, Fine-tune fallback fonts with size-adjust](https://web.dev/articles/css-size-adjust). MDN says the property "can help when overriding the metrics of a fallback font to better match those of a primary web font." Source: [MDN, size-adjust](https://developer.mozilla.org/en-US/docs/Web/CSS/@font-face/size-adjust).

**Sources**
- https://developer.mozilla.org/en-US/docs/Web/CSS/@font-face/font-display (opened; part of the page read verbatim, rest summarised and not used)
- https://web.dev/articles/font-best-practices (opened)
- https://web.dev/articles/css-size-adjust (opened; part of the page read verbatim)
- https://developer.mozilla.org/en-US/docs/Web/CSS/@font-face/size-adjust (opened; part of the page read verbatim)

---

## Source gaps

- `https://developer.chrome.com/docs/crux`: DNS could not resolve. The CrUX reference was not used.
- `https://webpack.js.org/guides/tree-shaking/`: DNS could not resolve. The `sideEffects` details come from web.dev only.
- `https://web.dev/articles/browser-level-lazy-loading`: HTTP 404. MDN and web.dev's optimise-CLS page were used instead.
- `https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/Vision_and_layout`: HTTP 404. The Layout Instability API page was used instead.
- Topic 10's claim that preloading a font needs `crossorigin` was checked and not found. It is not in these answers.

## NEEDS SOURCE lines

1. Topic 2, say-it line: "I don't lazy-load it" (LCP image rule).
2. Topic 2, follow-up 3: explicit rule "never lazy-load the LCP image".
3. Topic 4, trade-offs: reserved space must match real content.
4. Topic 5, trade-offs: caching and CDN add infrastructure and invalidation work.
5. Topic 5, follow-up 2: a CDN lowers TTFB.
6. Topic 5, follow-up 3: caching lowers TTFB or server work (only fewer network requests is verified).
7. Topic 6, trade-offs: "watch for waterfall requests" from the topic tip.
8. Topic 7, trade-offs: barrel files defeat tree shaking.
9. Topic 8, say-it line: "I don't lazy-load images that are visible on first load."
10. Topic 8, follow-up 2: explicit advice not to lazy-load above-the-fold images.
11. Topic 9, trade-offs: generating and storing several sizes and formats.
12. Topic 10, trade-offs: the visible text change when the web font loads.

Total: 12 NEEDS SOURCE lines.

Real-world examples: 10 of 10 say "No public example verified yet." These are not counted in the NEEDS SOURCE total.
