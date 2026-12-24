# Session 17: Observability topics 1–10

Status: drafted. WebFetch is not available in this session, so every source was opened with curl through the session proxy. The text of each page was checked by a script, and every quote below was found word for word in the page text of a source listed for the same topic (curly quotes and apostrophes were normalised before the check). Where a claim could not be tied to an opened page, it is tagged NEEDS SOURCE.

Real-world examples: none was verified for topics 1 to 10, so each one says "No public example verified yet." No example was invented.

Sources that could not be reached or used: web.dev/articles/ab-testing-best-practices returned HTTP 404. docs.growthbook.io/app/guardrails and docs.growthbook.io/kb/experiments/sample-ratio-mismatch returned HTTP 404 (their text is not used). posthog.com/docs/product-analytics/cohorts returned HTTP 404. amplitude.com/docs/get-started/data-planning-playbook returned HTTP 404, so amplitude.com/docs/data/data-planning-playbook was used.

Gaps are listed in Source gaps.

---

## 1. Error Tracking

**Plain explanation.** Error tracking means catching failures in real users' browsers and sending them to a service that groups them, so you see one issue with a count instead of thousands of separate messages. The browser gives you two global hooks. MDN says of the error event: "This event is only generated for script errors thrown synchronously, such as during initial loading or within event handlers." For promises, MDN says: "If a promise was rejected (including an uncaught throw within an async function) and no rejection handlers were attached, an unhandledrejection event is fired instead." For rendering errors in React, the React docs say: "If you define componentDidCatch, React will call it when some child component (including distant children) throws an error during rendering." A tracker then groups repeats. Sentry's grouping page says: "Events with the same fingerprint are grouped together into an issue."

**Say it to the interviewer.** "I hook three places: the window error event for plain script errors, unhandledrejection for promises that nobody caught, and an error boundary around the React tree for render errors. Each report carries the release, a user identifier that does not expose personal data, and breadcrumbs, so I can tell which deploy broke what and what the user did just before. The tracker groups repeats into one issue, so the team sees counts and trends instead of a flood of messages."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: repeats become one issue. Sentry: "Sentry fingerprints error events based on information like stacktrace, exception, and message."
- Gain: context from before the failure. Sentry: "Sentry uses breadcrumbs to create a trail of events that happened prior to an issue."
- Gain: errors can be tied to a deploy. Sentry says that with release information you can "Determine issues and regressions introduced in a new release".
- Cost: an error boundary does not see everything. The React docs say: "Error boundaries do not catch errors for: Event handlers (learn more) Server side rendering Errors thrown in the error boundary itself (rather than its children) Asynchronous code (e.g. setTimeout or requestAnimationFrame callbacks)".
- Cost: some promise rejections are hidden from the page. MDN: "Because this event can leak data, Promise rejections that originate from a cross-origin script won't fire this event."
- The tip's advice to include an anonymised user is only partly covered. Sentry says: "If you do not wish to use the default PII behavior, you can also choose to identify users in a more controlled manner, using our user identity context." No opened page says to anonymise the identifier. NEEDS SOURCE.

**Likely follow-ups.**
1. *Why do I need both an error handler and an unhandledrejection handler?* MDN says the error event is "only generated for script errors thrown synchronously, such as during initial loading or within event handlers." A rejected promise with no handler goes elsewhere: "If a promise was rejected (including an uncaught throw within an async function) and no rejection handlers were attached, an unhandledrejection event is fired instead." Source: [MDN, Window error event](https://developer.mozilla.org/en-US/docs/Web/API/Window/error_event) and [MDN, Window unhandledrejection event](https://developer.mozilla.org/en-US/docs/Web/API/Window/unhandledrejection_event).
2. *Does an error boundary catch every error in a React app?* No. The React docs say: "Error boundaries do not catch errors for: Event handlers (learn more) Server side rendering Errors thrown in the error boundary itself (rather than its children) Asynchronous code (e.g. setTimeout or requestAnimationFrame callbacks)". Source: [React, Component](https://react.dev/reference/react/Component).
3. *How does a tracker turn thousands of reports into one issue?* Sentry says: "A fingerprint is a way to uniquely identify an event, and all events have one." and "Events with the same fingerprint are grouped together into an issue." Source: [Sentry, Issue Grouping](https://docs.sentry.io/concepts/data-management/event-grouping/).

**Sources**
- https://developer.mozilla.org/en-US/docs/Web/API/Window/error_event (opened; title "Window: error event - Web APIs | MDN")
- https://developer.mozilla.org/en-US/docs/Web/API/Window/unhandledrejection_event (opened; title "Window: unhandledrejection event - Web APIs | MDN")
- https://react.dev/reference/react/Component (opened; title "Component – React")
- https://docs.sentry.io/concepts/data-management/event-grouping/ (opened; title "Issue Grouping | Sentry Docs")
- https://docs.sentry.io/platforms/javascript/enriching-events/breadcrumbs/ (opened; title "Breadcrumbs | Sentry for JavaScript")
- https://docs.sentry.io/platforms/javascript/configuration/releases/ (opened; title "Releases & Health | Sentry for JavaScript")
- https://docs.sentry.io/platforms/javascript/data-management/sensitive-data/ (opened; title "Scrubbing Sensitive Data | Sentry for JavaScript")

---

## 2. Sentry

**Plain explanation.** Sentry is a hosted platform that receives errors and performance data from an SDK in your app. Its JavaScript docs describe the error part as "Sentry's core error monitoring product that automatically reports errors, uncaught exceptions, and crashes." You tell it which version is running: "A release is a version of your code that is deployed to an environment." Production code is minified, so you also upload source maps: "To enable readable stack traces in your Sentry errors, you need to upload your source maps to Sentry."

**Say it to the interviewer.** "I initialise the SDK with a release and an environment, upload source maps from CI so the stack traces are readable, sample traces so the bill stays under control, scrub personal data before events leave the browser, and filter known noise such as browser extension errors. Then I check that the release in the error matches the release I uploaded the maps for."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: environments separate production from staging. Sentry: "Environments tell you where an error occurred, whether that's in your production system, your staging server, or elsewhere."
- Gain: volume control. Sentry: "To send a representative sample of your errors to Sentry, set the sampleRate option in your SDK configuration to a number between 0 (0% of errors sent) and 1 (100% of errors sent)."
- Cost: sampling hides detail. Sentry: "In addition, setting an SDK sample rate limits visibility into the source of events." and "Changing the error sample rate requires re-deployment."
- Gain: data can be stripped before it is sent. Sentry: "Because it's called immediately before the event is sent to the server, this is your last chance to decide not to send data or to edit it."
- Cost: scrubbing in the SDK needs a release to change. Sentry: "Different SDKs have different capabilities, and configuration changes require a redeployment of your application."
- Gain: noise filters exist. Sentry: "You can use our pre-defined inbound filters (e.g. filtering known browser extensions), as well as add your own message-based filters."
- The risk that a filter also hides a real error is NEEDS SOURCE. No opened page states it.
- The cost of Sentry's plans and quotas is NEEDS SOURCE. No pricing page was opened.

**Likely follow-ups.**
1. *What does the release tag give me?* Sentry says: "When you give Sentry information about your releases, you can: Determine issues and regressions introduced in a new release Predict which commit caused an issue and who is likely responsible". It also says: "Therefore, it's important to set the release name when building and deploying your application." Source: [Sentry, Releases and Health](https://docs.sentry.io/platforms/javascript/configuration/releases/).
2. *Why upload source maps from CI?* Sentry says: "To enable readable stack traces in your Sentry errors, you need to upload your source maps to Sentry." It also says: "Note: Source maps are only generated and uploaded during production builds." Source: [Sentry, Source Maps](https://docs.sentry.io/platforms/javascript/sourcemaps/).
3. *How do I keep personal data out of Sentry?* Sentry says: "As with any third-party service it's important to understand what data is being sent to Sentry, and where relevant ensure sensitive data either never reaches the Sentry servers, or at the very least it doesn’t get stored." Source: [Sentry, Scrubbing Sensitive Data](https://docs.sentry.io/platforms/javascript/data-management/sensitive-data/).

**Sources**
- https://docs.sentry.io/platforms/javascript/ (opened; title "Browser JavaScript | Sentry for JavaScript")
- https://docs.sentry.io/platforms/javascript/configuration/releases/ (opened; title "Releases & Health | Sentry for JavaScript")
- https://docs.sentry.io/platforms/javascript/sourcemaps/ (opened; title "Source Maps | Sentry for JavaScript")
- https://docs.sentry.io/platforms/javascript/sampling/ (opened; title "Sampling | Sentry for JavaScript")
- https://docs.sentry.io/platforms/javascript/data-management/sensitive-data/ (opened; title "Scrubbing Sensitive Data | Sentry for JavaScript")
- https://docs.sentry.io/platforms/javascript/configuration/filtering/ (opened; title "Filtering | Sentry for JavaScript")
- https://docs.sentry.io/platforms/javascript/configuration/environments/ (opened; redirects to the Options page, title "Options | Sentry for JavaScript")

---

## 3. Frontend Logging

**Plain explanation.** Frontend logging means writing log records in the browser and sending them to a backend. OpenTelemetry defines a log like this: "A log is a timestamped text record, either structured (recommended) or unstructured, with optional metadata." To join a browser log with what the server did, both sides need a shared identifier. The W3C Trace Context standard exists for that: "traceparent describes the position of the incoming request in its trace graph in a portable, fixed-length format." Sending is the hard part, because the page may close. MDN says `sendBeacon()` "asynchronously sends an HTTP POST request containing a small amount of data to a web server."

**Say it to the interviewer.** "I log structured records with a level and a correlation ID, and I ship them in the background. I never put tokens, passwords or personal data in a log line. For the final send I use the visibilitychange event, going to hidden, and sendBeacon, because unload is not reliable. The ID I attach is the trace or request ID the backend already uses, so I can follow one request from the browser to the server."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: structured logs are easier to query. OpenTelemetry: "A log is a timestamped text record, either structured (recommended) or unstructured, with optional metadata."
- Gain: one ID joins browser and backend. W3C: "Traces that are collected by different tracing vendors cannot be correlated as there is no shared unique identifier." That is the problem a shared header solves.
- Cost: a beacon is small. MDN: "The total size of queued data is limited to 64 KiB (65,536 bytes)."
- Cost: logs can leak data. OWASP: "The following should usually not be recorded directly in the logs, but instead should be removed, masked, sanitized, hashed, or encrypted: Application source code Session identification values".
- Correction to the tip: it says to use sendBeacon on unload. web.dev says: "This can be problematic, however, since both the beforeunload and unload events are not reliable (especially on mobile) and their use is not recommended (since they can prevent a page from being eligible for the Back-Forward Cache)." The sources point to visibilitychange instead.
- Sampling noisy logs is NEEDS SOURCE. No opened page covers it.
- Sending logs in batches is NEEDS SOURCE. No opened page describes batching.
- OpenTelemetry's logs page has a status table, and the row for JavaScript reads "Development" (not stable) at the time it was opened.

**Likely follow-ups.**
1. *Why sendBeacon instead of a normal request when the page closes?* MDN says: "In this situation the browser may be about to unload the page, and in that case the browser may choose not to send asynchronous XMLHttpRequest requests." When you need more control, MDN says: "For use cases that need the ability to send requests with methods other than POST, or to change any request properties, or that need access to the server response, instead use the fetch() method with keepalive set to true." Source: [MDN, Navigator sendBeacon](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/sendBeacon).
2. *Which event should trigger the last send?* MDN says: "Transitioning to hidden is the last event that's reliably observable by the page, so developers should treat it as the likely end of the user's session (for example, for sending analytics data)." Source: [MDN, visibilitychange event](https://developer.mozilla.org/en-US/docs/Web/API/Document/visibilitychange_event) and [web.dev, Best practices for measuring Web Vitals in the field](https://web.dev/articles/vitals-field-measurement-best-practices).
3. *How do I join a browser log with a backend trace?* OpenTelemetry says: "OpenTelemetry automatically correlates your logs and traces." The W3C standard defines the header both sides read: "traceparent describes the position of the incoming request in its trace graph in a portable, fixed-length format." Source: [OpenTelemetry, Logs](https://opentelemetry.io/docs/concepts/signals/logs/) and [W3C, Trace Context](https://www.w3.org/TR/trace-context/).

**Sources**
- https://opentelemetry.io/docs/concepts/signals/logs/ (opened; title "Logs | OpenTelemetry")
- https://www.w3.org/TR/trace-context/ (opened; title "Trace Context")
- https://developer.mozilla.org/en-US/docs/Web/API/Navigator/sendBeacon (opened; title "Navigator: sendBeacon() method - Web APIs | MDN")
- https://developer.mozilla.org/en-US/docs/Web/API/Document/visibilitychange_event (opened; title "Document: visibilitychange event - Web APIs | MDN")
- https://web.dev/articles/vitals-field-measurement-best-practices (opened; title "Best practices for measuring Web Vitals in the field | Articles | web.dev")
- https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html (opened; title "Logging - OWASP Cheat Sheet Series")

---

## 4. RUM Analytics

**Plain explanation.** Real User Monitoring (RUM) measures how pages perform for actual visitors. web.dev defines the two ways to measure: "In the lab: using tools to simulate a page load in a consistent, controlled environment In the field: on real users actually loading and interacting with the page". RUM is the field side. web.dev explains why it matters: "Without field data, it's impossible to know for sure whether the changes you're making to your site are actually achieving their desired results." The browser exposes timing through the Performance API, for example one navigation entry per page and one resource entry per file.

**Say it to the interviewer.** "I collect Web Vitals and navigation and resource timings from real visitors, then report the 75th percentile, split by device type, network and release. A lab run on my laptop tells me about a controlled setup, while field data shows the devices and networks people really have, so I use lab data to catch regressions before release and RUM to see what users experience."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: it reflects real conditions. web.dev: "Because field data is based on real-user visits, it reflects the actual devices, network conditions, and geographic locations of your users."
- Gain: the percentile is the agreed target. web.dev: "To ensure you're hitting the recommended target for these metrics for most of your users, a good threshold to measure is the 75th percentile of page loads, segmented across mobile and desktop devices."
- Cost: averages mislead. web.dev: "Averages are problematic because they don't represent any single user's session." and "Whenever possible, rely on percentiles instead of averages."
- Cost: lab and field data can disagree. web.dev: "The problem is that sometimes the data reported by lab tools can be quite a bit different from the data reported by field tools!"
- Segmenting by geography and by release is NEEDS SOURCE. The opened pages name device and network segments, but not release.
- The privacy and cost impact of collecting data from every visitor is NEEDS SOURCE. No opened page covers it.

**Likely follow-ups.**
1. *Why report the 75th percentile and not the average?* web.dev says: "Whenever possible, rely on percentiles instead of averages." For Interaction to Next Paint it says: "The 75th percentile of all page views is then reported as usual, which further removes outliers to give a value that the vast majority of users experience or better." Source: [web.dev, Best practices for measuring Web Vitals in the field](https://web.dev/articles/vitals-field-measurement-best-practices) and [web.dev, Interaction to Next Paint](https://web.dev/articles/inp).
2. *Do I still need lab tests if I have RUM?* Yes. web.dev says: "Before features are released in production, it's impossible to measure their performance characteristics on real users, so testing them in the lab before the feature is released is the best way to prevent performance regressions." Source: [web.dev, User-centric performance metrics](https://web.dev/articles/user-centric-performance-metrics).
3. *What browser APIs give me the timings?* MDN says: "Every resource on a document will be represented by a PerformanceResourceTiming entry (extending the PerformanceEntry interface)". For the page itself: "Only the current document is included, so usually there is only one PerformanceNavigationTiming object to observe." Source: [MDN, Resource timing](https://developer.mozilla.org/en-US/docs/Web/API/Performance_API/Resource_timing) and [MDN, Navigation timing](https://developer.mozilla.org/en-US/docs/Web/API/Performance_API/Navigation_timing).

**Sources**
- https://web.dev/articles/user-centric-performance-metrics (opened; title "User-centric performance metrics | Articles | web.dev")
- https://web.dev/articles/vitals (opened; title "Web Vitals | Articles | web.dev")
- https://web.dev/articles/vitals-field-measurement-best-practices (opened; title "Best practices for measuring Web Vitals in the field | Articles | web.dev")
- https://web.dev/articles/lab-and-field-data-differences (opened; title "Why lab and field data can be different (and what to do about it) | Articles | web.dev")
- https://web.dev/articles/inp (opened; title "Interaction to Next Paint (INP) | web.dev")
- https://developer.mozilla.org/en-US/docs/Web/API/Performance_API/Resource_timing (opened; title "Resource timing - Web APIs | MDN")
- https://developer.mozilla.org/en-US/docs/Web/API/Performance_API/Navigation_timing (opened; title "Navigation timing - Web APIs | MDN")

---

## 5. Session Replay

**Plain explanation.** Session replay rebuilds what a user saw so you can watch it after the fact. Sentry describes it as: "Session Replay gives you video-like reproductions of real user sessions so you can see exactly what a user did before, during, and after a bug or performance issue." It is not a video. The open-source rrweb library says its record package "builds on an initial snapshot to record all HTML state changes (mutations) and user interactions as the user browses the web page." The player then rebuilds the page from those events.

**Say it to the interviewer.** "Replay records page changes and interactions, not pixels, and plays them back later. Because it can capture what people type, I treat privacy as the first requirement: mask text and inputs by default, block sensitive elements, sample sessions, respect consent, and attach each replay to the error it belongs to. I would test the masking before turning it on in production."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: you see the steps before a failure. Sentry: "Errors, traces, network requests, and console logs are all connected to the replay timeline so you can correlate what happened in the UI with what happened under the hood."
- Cost: privacy risk if masking is wrong. Sentry: "Before enabling Session Replay in production, verify your masking configuration to ensure no sensitive data is captured."
- Gain: sensible defaults exist. Sentry: the SDK will "block all media elements (img, svg, video, object, picture, embed, map, audio) on the client, before it is sent to the server." Individual elements can be excluded: "It's also possible to add the following CSS classes to specific DOM elements to prevent recording their contents: sentry-block, sentry-ignore, and sentry-mask."
- Cost: guidance for inputs. OWASP says to treat form fields carefully: "Mask their values or exclude the fields when recording session replays".
- Consent: OWASP's logging guidance lists "Information a user has opted out of collection, or not consented to" among things that should not be recorded. That page is about logs. Whether a given replay product needs consent in a given country is NEEDS SOURCE.
- The performance cost of recording the page is NEEDS SOURCE. No opened page measures it.
- Sentry's setup page gives default sample rates: 0.1 for ordinary sessions and 1 for sessions that contain an error. These are Sentry's defaults, not a rule.

**Likely follow-ups.**
1. *How is a replay built if it is not a video?* rrweb says: "The snapshot is used to convert the DOM and its state into a serializable data structure with a unique identifier; the rebuilding feature is to rebuild the snapshot into corresponding DOM." MDN describes the browser feature for watching the page: "The MutationObserver interface provides the ability to watch for changes being made to the DOM tree." This answer does not claim that every product uses MutationObserver. Source: [rrweb README](https://raw.githubusercontent.com/rrweb-io/rrweb/master/README.md) and [MDN, MutationObserver](https://developer.mozilla.org/en-US/docs/Web/API/MutationObserver).
2. *What is masked by default?* Sentry says: "Before enabling Session Replay in production, verify your masking configuration to ensure no sensitive data is captured." and "Our default settings aggressively mask potentially sensitive data, but if you modify these settings or update UI frameworks or system SDKs, you must thoroughly test your application." Source: [Sentry, Session Replay privacy](https://docs.sentry.io/platforms/javascript/session-replay/privacy/).
3. *Why sample replays?* Sentry's setup page lets you set a rate for ordinary sessions and a separate rate for sessions with an error: "Add Replay Integration Add replayIntegration() to your initialization and configure the sample rates." Source: [Sentry, Set Up Session Replay](https://docs.sentry.io/platforms/javascript/session-replay/).

**Sources**
- https://docs.sentry.io/product/explore/session-replay/ (opened; redirects to the product page, title "Session Replay | Sentry Docs")
- https://docs.sentry.io/platforms/javascript/session-replay/privacy/ (opened; title "Privacy | Sentry for JavaScript")
- https://docs.sentry.io/platforms/javascript/session-replay/ (opened; title "Set Up Session Replay | Sentry for JavaScript")
- https://raw.githubusercontent.com/rrweb-io/rrweb/master/README.md (opened; raw README of the rrweb repository)
- https://developer.mozilla.org/en-US/docs/Web/API/MutationObserver (opened; title "MutationObserver - Web APIs | MDN")
- https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html (opened; title "Logging - OWASP Cheat Sheet Series")

---

## 6. Performance Monitoring

**Plain explanation.** Performance monitoring tracks speed over time and across releases, not just once. web.dev gives the target to track for Core Web Vitals: "a good threshold to measure is the 75th percentile of page loads, segmented across mobile and desktop devices". It also gives a number for responsiveness: "An INP below or at 200 milliseconds means a page has good responsiveness." MDN says the long task interface "provides information about tasks that occupy the UI thread for 50 milliseconds or more." To find where time goes between the browser and the server, you use traces. OpenTelemetry says: "Traces give us the big picture of what happens when a request is made to an application."

**Say it to the interviewer.** "I watch p75 and p95 of the vitals, long tasks and API latency per release, and I alert when a deploy moves them. I compare before and after each deploy so a regression is tied to a change. For a slow click I use a trace that starts in the browser and continues in the backend, so I can see which side is slow."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: percentiles show what most users get. web.dev: "Whenever possible, rely on percentiles instead of averages."
- Gain: traces connect the frontend and the backend. Sentry: "Sentry captures distributed traces consisting of transactions and spans, which measure individual services and individual operations within those services, respectively."
- Cost: tracing every request adds load. Sentry: "Capturing a single trace involves minimal overhead, but capturing traces for every page load or every API request may add an undesirable load to your system."
- Cost: sampling loses data. Sentry: "Choose a sampling rate with the goal of finding a balance between performance and volume concerns with data accuracy."
- Comparing before and after each deploy, and alerting on regressions, is NEEDS SOURCE. The opened pages do not describe that workflow.
- Tracking bundle size over releases is NEEDS SOURCE. No opened page covers it.
- API latency as a monitored metric is NEEDS SOURCE for the same reason, apart from the trace pages above.

**Likely follow-ups.**
1. *Why p75?* web.dev says: "To ensure you're hitting the recommended target for these metrics for most of your users, a good threshold to measure is the 75th percentile of page loads, segmented across mobile and desktop devices." Source: [web.dev, Web Vitals](https://web.dev/articles/vitals).
2. *What is a long task and why track it?* MDN says: "The PerformanceLongTaskTiming interface provides information about tasks that occupy the UI thread for 50 milliseconds or more." and "Long tasks that block the main thread for 50ms or more cause, among other issues: Delayed Time to interactive (TTI)." Source: [MDN, PerformanceLongTaskTiming](https://developer.mozilla.org/en-US/docs/Web/API/PerformanceLongTaskTiming).
3. *How does a trace follow a click from the browser to the backend?* Sentry says: "Sentry captures distributed traces consisting of transactions and spans, which measure individual services and individual operations within those services, respectively." The W3C standard defines the header that carries the trace between services: "traceparent describes the position of the incoming request in its trace graph in a portable, fixed-length format." Source: [Sentry, Set Up Tracing](https://docs.sentry.io/platforms/javascript/tracing/) and [W3C, Trace Context](https://www.w3.org/TR/trace-context/).

**Sources**
- https://web.dev/articles/vitals (opened; title "Web Vitals | Articles | web.dev")
- https://web.dev/articles/inp (opened; title "Interaction to Next Paint (INP) | web.dev")
- https://web.dev/articles/vitals-field-measurement-best-practices (opened; title "Best practices for measuring Web Vitals in the field | Articles | web.dev")
- https://developer.mozilla.org/en-US/docs/Web/API/PerformanceLongTaskTiming (opened; title "PerformanceLongTaskTiming - Web APIs | MDN")
- https://opentelemetry.io/docs/concepts/signals/traces/ (opened; title "Traces | OpenTelemetry")
- https://docs.sentry.io/platforms/javascript/tracing/ (opened; title "Set Up Tracing | Sentry for JavaScript")
- https://docs.sentry.io/platforms/javascript/sampling/ (opened; title "Sampling | Sentry for JavaScript")
- https://www.w3.org/TR/trace-context/ (opened; title "Trace Context")

---

## 7. Product Analytics

**Plain explanation.** Product analytics records what people do in your product so you can answer questions about adoption and drop-off. PostHog says: "Use the events you capture to explore adoption, conversion, and retention with trends, funnels, paths, stickiness, and lifecycle insights." A funnel shows where people leave a flow. PostHog: "Funnels enable you to visualize your flows and understand where the friction points are so that you can improve them." Retention shows who comes back. Mixpanel describes cohorts: "group users into cohorts by what they did or who they are." The names of events and their properties should be planned first. Amplitude says: "A taxonomy defines which events and properties you track, what you name them, and how they fit together."

**Say it to the interviewer.** "Before I add any tracking, I write a tracking plan: the business question, the event names, and the properties each event carries. I track outcomes such as completing a purchase, not every click, and I check them in funnels and retention. I keep personal data out of event properties and I respect the user's consent choice."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: a plan keeps data consistent. Amplitude: "A solid taxonomy keeps analyses consistent, prevents data gaps, and avoids costly schema rework later."
- Gain: planning starts from goals. Amplitude: "Build one in three steps: define your business objectives, break down key metrics, then optimize the resulting events and properties."
- Gain: autocapture gives data early. PostHog: "Pageviews, clicks, and form submissions captured for you, so you have data before you instrument."
- Cost: autocapture records clicks, not outcomes. That is why the plan matters. The statement that clicks are a weak measure of success is the author's own advice. NEEDS SOURCE.
- Cost: retention and funnels depend on correct identity. PostHog: "Link anonymous and logged-in activity to one person so funnels and retention count real users."
- Privacy and consent requirements for analytics are NEEDS SOURCE. No opened page covers them.

**Likely follow-ups.**
1. *What is a funnel and what do I learn from it?* PostHog says: "Funnels enable you to visualize your flows and understand where the friction points are so that you can improve them." It lists, among other things: "Where people are getting stuck during your flow". Source: [PostHog, Funnels](https://posthog.com/docs/product-analytics/funnels).
2. *What is retention for?* PostHog says: "Retention insights are also a vital tool for evaluating whether you've achieved product-market fit." Source: [PostHog, Retention](https://posthog.com/docs/product-analytics/retention).
3. *Why write a tracking plan first?* Amplitude says: "A solid taxonomy keeps analyses consistent, prevents data gaps, and avoids costly schema rework later." Source: [Amplitude, Plan your taxonomy](https://amplitude.com/docs/data/data-planning-playbook).

**Sources**
- https://posthog.com/docs/product-analytics (opened; title "Product analytics - Docs - PostHog")
- https://posthog.com/docs/product-analytics/funnels (opened; title "Funnels - Docs - PostHog")
- https://posthog.com/docs/product-analytics/retention (opened; title "Retention - Docs - PostHog")
- https://docs.mixpanel.com/docs/what-is-mixpanel (opened; title "What is Mixpanel? - Mixpanel")
- https://amplitude.com/docs/data/data-planning-playbook (opened; title "Plan your taxonomy | Amplitude Docs")

---

## 8. A/B Testing

**Plain explanation.** An A/B test splits users at random between variants and compares a metric. The main trap is stopping when the numbers look good. Evan Miller writes: "If you run A/B tests on your website and regularly check ongoing experiments for significant results, you might be falling prey to what statisticians call repeated significance testing errors." The reason: "However, the significance calculation makes a critical assumption that you have probably violated without even realizing it: that the sample size was fixed in advance." So the sample size and the metric are chosen before the test starts.

**Say it to the interviewer.** "I define the success metric and the sample size before launch and I do not stop early because a result looks significant. Each user keeps the same variant, and I watch guardrail metrics such as error rate and page load time, so a win on one number does not hide damage elsewhere. For a page-level change I assign the variant on the server or at the edge, so the page does not flash from one version to the other."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: a fixed plan keeps the result honest. Miller: "that the sample size was fixed in advance."
- Gain: guardrails catch side effects. GrowthBook: "Guardrail Metrics help ensure an experiment isn’t inadvertently hurting core metrics like error rate or page load time".
- Gain: data thresholds stop early conclusions. GrowthBook: "Minimum Data Thresholds so you aren’t drawing conclusions too early (e.g. when it’s 5 vs 2 conversions)".
- Gain: tools exist for peeking. GrowthBook: "you can enable sequential testing to mitigate concerns with peeking."
- Gain: users can keep their variant. GrowthBook: "Sticky bucketing ensures users continue to see the same variation when you make changes to a running experiment."
- Cost: the test needs enough traffic and time. This is the author's own point. NEEDS SOURCE.
- Flicker and the claim that server or edge assignment avoids it are NEEDS SOURCE. The web.dev A/B testing page returned HTTP 404 and the GrowthBook pages opened do not state it.

**Likely follow-ups.**
1. *What is wrong with checking the results every day?* Miller says: "If you run A/B tests on your website and regularly check ongoing experiments for significant results, you might be falling prey to what statisticians call repeated significance testing errors." Source: [Evan Miller, How Not To Run an A/B Test](https://www.evanmiller.org/how-not-to-run-an-ab-test.html).
2. *Can I peek safely?* GrowthBook says its engine can reduce the problem: "you can reduce variance (via CUPED) and you can enable sequential testing to mitigate concerns with peeking." Source: [GrowthBook, Statistics Overview](https://docs.growthbook.io/statistics/overview).
3. *What is a guardrail metric?* GrowthBook says: "Guardrail Metrics help ensure an experiment isn’t inadvertently hurting core metrics like error rate or page load time". Source: [GrowthBook, Statistics Overview](https://docs.growthbook.io/statistics/overview).

**Sources**
- https://www.evanmiller.org/how-not-to-run-an-ab-test.html (opened; title "How Not To Run an A/B Test – Evan Miller")
- https://docs.growthbook.io/statistics/overview (opened; title "GrowthBook's Statistics - GrowthBook Documentation")
- https://docs.growthbook.io/app/sticky-bucketing (opened; title "Sticky Bucketing - GrowthBook Documentation")

---

## 9. Unit Tests

**Plain explanation.** A unit test checks a small piece of code on its own, and it runs fast. Martin Fowler writes: "Firstly there is a notion that unit tests are low-level, focusing on a small part of the software system." The Practical Test Pyramid article says: "Your unit tests make sure that a certain unit (your subject under test) of your codebase works as intended." and advises: "Write lots of small and fast unit tests." In frontend projects the usual tools are Vitest and Jest. The Vitest docs say: "Given Jest's massive adoption, Vitest provides a compatible API that allows you to use it as a drop-in replacement in most projects."

**Say it to the interviewer.** "I unit test pure logic: formatting, validation, reducers and helpers, with edge cases. I test what the function returns for given inputs, not which internal calls it makes, so a refactor does not break the tests. I move logic out of components into plain functions so it is easy to test."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: broad coverage that is fast. The pyramid article: "They should ensure that all your non-trivial code paths are tested (including happy path and edge cases)."
- Cost: tests tied to the implementation. The same article: "At the same time they shouldn't be tied to your implementation too closely." and "Test for observable behaviour instead."
- Cost: the urge to test private code is a signal. The article: "If you ever find yourself in a situation where you really really need to test a private method you should take a step back and ask yourself why."
- Cost: the word "unit" is loosely used. Fowler says: "Despite the variations, there are some common elements."
- The tip's claim that logic extracted from components is the easiest to test is NEEDS SOURCE. The pyramid article is about general unit tests, not component extraction.
- A comparison of speed between Vitest and Jest is not made here. Vitest's own page says only that "Some ports have seen test running an order of magnitude faster."

**Likely follow-ups.**
1. *What is a unit?* Fowler says: "Firstly there is a notion that unit tests are low-level, focusing on a small part of the software system." and "Secondly unit tests are usually written these days by the programmers themselves using their regular tools". He also says: "Like most software development terminology, however, it's very ill-defined, and I see confusion can often occur when people think that it's more tightly defined than it actually is." Source: [Martin Fowler, Unit Test](https://martinfowler.com/bliki/UnitTest.html).
2. *How do I stop unit tests from breaking on every refactor?* The pyramid article says: "Don't reflect your internal code structure within your unit tests. Test for observable behaviour instead." Source: [Martin Fowler, The Practical Test Pyramid](https://martinfowler.com/articles/practical-test-pyramid.html).
3. *Vitest or Jest?* The Vitest docs say: "Existing options like Jest were created in a different context." and "Given Jest's massive adoption, Vitest provides a compatible API that allows you to use it as a drop-in replacement in most projects." Jest's own getting-started page says: "Jest is not supported by Vite due to incompatibilities with the Vite plugin system." Source: [Vitest, Why Vitest](https://vitest.dev/guide/why) and [Jest, Getting Started](https://jestjs.io/docs/getting-started).

**Sources**
- https://martinfowler.com/bliki/UnitTest.html (opened; title "Unit Test")
- https://martinfowler.com/articles/practical-test-pyramid.html (opened; title "The Practical Test Pyramid")
- https://vitest.dev/guide/why (opened; title "Why Vitest | Guide | Vitest")
- https://jestjs.io/docs/getting-started (opened; title "Getting Started · Jest")

---

## 10. Component Tests

**Plain explanation.** A component test renders a component and interacts with it the way a user would, then checks what is visible. The Testing Library principles say: "It should be generally useful for testing the application components in the way the user would use it." For React, the docs add: "So rather than dealing with instances of rendered React components, your tests will work with actual DOM nodes." Storybook offers the same idea inside stories: "You then use a play function to simulate user behavior like clicks, typing, and submitting a form and then assert on the end result."

**Say it to the interviewer.** "I render the component, find elements by role and label the way a user or screen reader would, click and type, and assert on what is on screen. I mock the network at the request level, for example with Mock Service Worker, rather than mocking my own modules. I avoid checking state or internal method calls, because those change when I refactor."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: tests resemble real use. Testing Library: "Based on the Guiding Principles, your test should resemble how users interact with your code (component, page, etc.) as much as possible."
- Gain: role queries also check accessibility. Testing Library: "getByRole: This can be used to query every element that is exposed in the accessibility tree." and "There's not much you can't get with this (if you can't, it's possible your UI is inaccessible)."
- Gain: the network can be mocked without patching fetch. MSW: "MSW uses the Service Worker API to intercept actual production requests on the network level."
- Cost: a simulated environment is not a real browser. Testing Library: "We are making some trade-offs here because we're using a computer and often a simulated browser environment".
- Cost: a render test proves little. Storybook: "A render test is a simple version of an interaction test that only tests the ability of a component to render successfully in a given state."
- The advice to avoid testing internals is covered by the Testing Library principle that utilities "should not encourage dealing with component instances." The cost of maintaining mock handlers is NEEDS SOURCE.

**Likely follow-ups.**
1. *Which query should I use first?* Testing Library says: "With this in mind, we recommend this order of priority: Queries Accessible to Everyone Queries that reflect the experience of visual/mouse users as well as those that use assistive technology." It also says getByRole "should be your top preference for just about everything." Source: [Testing Library, About Queries](https://testing-library.com/docs/queries/about).
2. *Why mock at the network level?* MSW says: "Instead of patching fetch and meddling with your application's integrity, MSW bets on the platform, utilizing the standard browser API to implement a revolutionary request interception logic." Source: [Mock Service Worker, Introduction](https://mswjs.io/docs/).
3. *What is a Storybook interaction test?* Storybook says: "You can simulate user behavior and assert on functional aspects like DOM structure or function calls using the play function." Source: [Storybook, Interaction tests](https://storybook.js.org/docs/writing-tests/interaction-testing).

**Sources**
- https://testing-library.com/docs/guiding-principles/ (opened; title "Guiding Principles | Testing Library")
- https://testing-library.com/docs/queries/about (opened; title "About Queries | Testing Library")
- https://testing-library.com/docs/react-testing-library/intro/ (opened; title "React Testing Library | Testing Library")
- https://mswjs.io/docs/ (opened; title "Introduction - Mock Service Worker")
- https://storybook.js.org/docs/writing-tests/interaction-testing (opened; title "Interaction tests | Storybook docs")

---

## Source gaps

- web.dev/articles/ab-testing-best-practices returned HTTP 404. docs.growthbook.io/app/guardrails and docs.growthbook.io/kb/experiments/sample-ratio-mismatch returned HTTP 404. posthog.com/docs/product-analytics/cohorts returned HTTP 404. amplitude.com/docs/get-started/data-planning-playbook returned HTTP 404 and its replacement page was used.
- Not verified, all tagged NEEDS SOURCE: anonymising the user in error reports (topic 1); a filter hiding real errors, Sentry plan cost (topic 2); sampling noisy logs, batching log sends (topic 3); segmenting RUM by release or geography, privacy and cost of RUM (topic 4); legal consent for replay, performance cost of replay (topic 5); before and after deploy comparison, bundle size tracking, API latency tracking (topic 6); clicks as a weak measure, consent for analytics (topic 7); test duration and traffic needs, flicker and server or edge assignment (topic 8); extracted logic being easiest to test (topic 9); cost of maintaining mock handlers (topic 10).
- No real-world example was verified for any of topics 1 to 10. Each says "No public example verified yet."
- Some pages carry a "Last updated" date in the future relative to common knowledge (for example Sentry pages dated late 2026). They were quoted as served on the day they were opened.

**NEEDS SOURCE count:** 18 claim lines in the topic bodies (topic 1: 1, 2: 2, 3: 2, 4: 2, 5: 2, 6: 3, 7: 2, 8: 2, 9: 1, 10: 1). The grep count over the whole file is 21, which also includes the status line and the Source gaps lines.
