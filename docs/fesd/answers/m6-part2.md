# Session 12: Caching topics 11–20

Status: drafted. WebFetch is not available in this session, so every source was opened with curl through the session proxy. A script checked each quoted sentence against the text of the page it is cited from (curly quotes, dashes and whitespace were normalised before the check). Claims that could not be tied to an opened page are flagged NEEDS SOURCE in the topic text.

When this file was written, session 11 (topics 1–10) was not marked done in the tracker, and the user asked for session 12 to go ahead anyway. Session 11 has since been marked done on this branch.

Real-world examples: verified for topics 11, 18 and 19. Topics 12 to 17 and 20 say "No public example verified yet." No example was invented.

Pages that could not be used: web.dev/articles/app-shell returned HTTP 404, so the app shell claims use the web.dev PWA architecture lesson that the Google developers app-shell URL redirects to. developer.chrome.com/docs/workbox/precaching-files returned HTTP 404; the Workbox precaching module at developer.chrome.com/docs/workbox/modules/workbox-precaching/ was used instead. inkandswitch.com/local-first is a meta refresh to /essay/local-first, so the essay URL was opened directly. MDN's browser compatibility tables are not in the page text, so support claims rest on the MDN page prose only.

---

## 11. Offline First

**Plain explanation.** Offline first means the app is built for a network that may be missing. It reads and writes data on the device and syncs with the server when it can. The Ink & Switch essay calls this local-first software, "since it prioritizes the use of local storage (the disk built into your computer) and local networks (such as your home WiFi) over servers in remote datacenters". The reason is the device itself: "Personal mobile devices move through areas of varying network availability". The Offline First community puts the problem the same way: "We live in a disconnected & battery powered world".

**Say it to the interviewer.** "The screen reads from the local store, so typing and tapping never wait on the network. Writes land in the local store first, and a background sync sends them to the server and brings back what other devices changed. The hard parts are conflicts when two devices change the same record, and migrating the local data format when the app updates." (NEEDS SOURCE: the migration claim is from the topic tip, not from an opened page.)

**Real-world example.** Google Docs offline mode, as described in Google's Help Center. The page is titled "Work on Google Docs, Sheets, & Slides offline", and it says "You must be connected to the internet" before offline access is turned on. The page describes the feature only. It does not explain how sync works, so this example shows that the product works offline, not how it is built.

**Trade-offs.**
- Gain: no waiting on input. The essay says local-first software "has the potential to respond near-instantaneously to user input, never needing to show you a spinner while you wait".
- Gain: the app keeps working on a weak connection. MDN: "Without network connectivity, most websites are just unusable".
- Cost: conflicts. The essay says: "If several people edit the same file at the same time, conflicts may arise".
- Cost: migrations on the device. NEEDS SOURCE: the tip names this; no opened page covers it.
- Cost: the server is not the only copy, so the server cannot be the single place that decides what is true. NEEDS SOURCE: this is the topic tip's framing ("the server as a replica"); the opened essay does not use this wording.

**Likely follow-ups.**
1. *How does the UI stay fast when the network is slow?* The essay says local-first software "has the potential to respond near-instantaneously to user input, never needing to show you a spinner while you wait". Source: [Ink & Switch, Local-first software](https://www.inkandswitch.com/essay/local-first).
2. *What does a PWA need to work offline?* MDN says the technologies "enable a PWA to: Provide a good user experience even when the device has intermittent network connectivity". Source: [MDN, Offline and background operation](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Offline_and_background_operation).
3. *Where do conflicts come from?* The essay says: "If several people edit the same file at the same time, conflicts may arise". Source: [Ink & Switch, Local-first software](https://www.inkandswitch.com/essay/local-first).

**Sources**
- https://www.inkandswitch.com/essay/local-first (opened; the essay, reached through the meta refresh at /local-first/)
- https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Offline_and_background_operation (opened; "Offline and background operation - Progressive web apps | MDN")
- https://support.google.com/docs/answer/6388102 (opened; Google Help Center, "Work on Google Docs, Sheets, & Slides offline")
- https://offlinefirst.org/ (opened; the Offline First community site)

---

## 12. Background Sync

**Plain explanation.** Background Sync lets a page hand work to its service worker, and the work finishes when the network returns, even if the page has closed. MDN: "Background sync enables the app to ask its service worker to perform a task on its behalf." The MDN Background Synchronization API page describes the flow: "The application frontend just registers a sync request and the service worker gets alerted when the network is present again and handles the sync." The spec gives the reason: web apps "often run in environments with unreliable networks (e.g., mobile phones) and unknown lifetimes (the browser might be killed or the user might navigate away)".

**Say it to the interviewer.** "When the user sends a message while offline, I save it in a local queue and register a sync with a name. When the network returns, the service worker gets a sync event with that name and sends the queue. Where the browser does not support Background Sync, I keep the queue and send it while the app is open, so the user still gets their message. The user sees a pending state until the server confirms it."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: the work can finish after the page closes. MDN's offline guide says background sync "enables the app to ask its service worker to perform a task on its behalf".
- Cost: browser support is limited. MDN says: "This feature is not Baseline because it does not work in some of the most widely-used browsers". A fallback is needed.
- Cost: a sync can be retried, so the request should be safe to repeat. NEEDS SOURCE: the retry behaviour is not in an opened page. For the definition of a safe-to-repeat request, RFC 9110 says: "A request method is considered "idempotent" if the intended effect on the server of multiple identical requests with that method is the same as the effect for a single such request".
- Cost: the topic tip says support is Chromium-centric. NEEDS SOURCE: the opened MDN page says only that the feature does not work in some widely used browsers; it does not name which ones.

**Likely follow-ups.**
1. *How does the page register a sync?* MDN describes SyncManager: "SyncManager.register() Create a new sync registration and return a Promise". Source: [MDN, SyncManager](https://developer.mozilla.org/en-US/docs/Web/API/SyncManager).
2. *What runs when the network returns?* MDN: "The application frontend just registers a sync request and the service worker gets alerted when the network is present again and handles the sync". Source: [MDN, Background Synchronization API](https://developer.mozilla.org/en-US/docs/Web/API/Background_Synchronization_API).
3. *Is it available in every browser?* MDN: "This feature is not Baseline because it does not work in some of the most widely-used browsers". Source: [MDN, Background Synchronization API](https://developer.mozilla.org/en-US/docs/Web/API/Background_Synchronization_API).

**Sources**
- https://developer.mozilla.org/en-US/docs/Web/API/Background_Synchronization_API (opened; "Background Synchronization API - Web APIs | MDN")
- https://developer.mozilla.org/en-US/docs/Web/API/SyncManager (opened; "SyncManager - Web APIs | MDN")
- https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Offline_and_background_operation (opened)
- https://wicg.github.io/background-sync/spec/ (opened; the Background Synchronization specification, "web applications often run in environments with unreliable networks")
- https://www.rfc-editor.org/rfc/rfc9110 (opened; RFC 9110, section on idempotent methods)

---

## 13. Precaching

**Plain explanation.** Precaching downloads a fixed list of files when the service worker installs, so they are ready offline. MDN describes the idea: "When the service worker is installed, it can fetch the resources from the server for the pages it controls (including pages, styles, scripts, and images, for example) and add them to a local cache." Workbox is a library that helps with this: its README calls it "a collection of JavaScript libraries" for Progressive Web Apps. What the Workbox precaching module does, and the term precache manifest, are NEEDS SOURCE: the only page opened for them is on a host that the source rules exclude (see Source gaps).

**Say it to the interviewer.** "At install, the service worker fetches a fixed list of files into a cache, so those files work offline from the first visit. With Workbox I register that list and the library serves the files from the cache. I keep the list short, because install downloads every file on it, and I register precaching before other routes."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: the listed files work offline from the start. The MDN guide quoted above describes this for pages, styles, scripts and images.
- Cost: install downloads every file on the list. This follows from the MDN quote, which says the service worker can "fetch the resources from the server" at install, so a long list makes install slower.
- Cost: the list should stay small to limit install size. NEEDS SOURCE: this is advice from the topic tip; no allowed page states it.
- Cost: the order in which Workbox routes are registered matters, because the first match wins.
- The topic tip says to use a build manifest. NEEDS SOURCE: no allowed page says how the build creates the list.

**Likely follow-ups.**
1. *What does precaching do?* MDN says: "When the service worker is installed, it can fetch the resources from the server for the pages it controls (including pages, styles, scripts, and images, for example) and add them to a local cache." Source: [MDN, Offline and background operation](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Offline_and_background_operation).
2. *What is Workbox?* Its README calls it "a collection of JavaScript libraries" for Progressive Web Apps. Source: [Workbox README](https://raw.githubusercontent.com/GoogleChrome/workbox/master/README.md).
3. *Does the order of route registration matter in Workbox?* Yes. The first match wins. The comment in the Workbox router source says: "If a request matches multiple routes, the earliest registered route will be used to respond to the request." So register precise routes before broad ones. Source: [Workbox, Router.ts on GitHub](https://github.com/GoogleChrome/workbox/blob/v7/packages/workbox-routing/src/Router.ts).

**Sources**
- https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Offline_and_background_operation (opened)
- https://raw.githubusercontent.com/GoogleChrome/workbox/master/README.md (opened; the Workbox README)
- https://github.com/GoogleChrome/workbox/blob/v7/packages/workbox-routing/src/Router.ts (opened; the class comment)

---

## 14. App Shell

**Plain explanation.** The app shell is the frame of the interface, cached so it loads at once. The web.dev PWA architecture lesson describes the model: "where the app shell is cached, then served, and content is loaded on the client side". The shell draws first, and the data arrives after. The same lesson says the model can be combined with streaming: "both app shell and content can be combined in the service worker and streamed to the browser".

**Say it to the interviewer.** "I cache the shell when the service worker installs, so the frame draws with no network. Then the app fetches the screen's data and shows skeleton placeholders while it loads. For a content site, I would cache whole pages instead, because the content is the page."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: the frame draws without waiting for data. The web.dev lesson says the shell "is cached, then served".
- Gain: the shell and the content can be streamed together through the service worker, which the same lesson describes using the Streams API.
- Cost: the data appears after the frame, because "content is loaded on the client side". The user sees placeholders until the data arrives.
- Cost: for content sites, caching whole pages may be better. NEEDS SOURCE: this comes from the topic tip; the opened lesson does not compare the two approaches.
- Cost: skeleton screens reduce the wait. NEEDS SOURCE: the tip says to pair the shell with skeleton screens; no opened page covers skeleton screens.

**Likely follow-ups.**
1. *What is the app shell model?* The lesson says it is a model "where the app shell is cached, then served, and content is loaded on the client side". Source: [web.dev, PWA architecture](https://web.dev/learn/pwa/architecture/).
2. *Can the shell and the content be streamed together?* The lesson says: "both app shell and content can be combined in the service worker and streamed to the browser". Source: [web.dev, PWA architecture](https://web.dev/learn/pwa/architecture/).
3. *How does the shell work offline?* MDN says that when the service worker is installed, it "can fetch the resources from the server for the pages it controls" and "add them to a local cache". Source: [MDN, Offline and background operation](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Offline_and_background_operation).

**Sources**
- https://web.dev/learn/pwa/architecture/ (opened; the PWA architecture lesson, reached from the Google developers app-shell URL, which redirects to it)
- https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Offline_and_background_operation (opened)

---

## 15. Cache Keys

**Plain explanation.** A cache key decides when two requests can share a stored response. For HTTP caches, the URL is the main part of the key, and the Vary header adds request headers to it. MDN says: "Most often, this is used to create a cache key when content negotiation is in use." It also says: "Including a Vary header ensures that responses are separately cached based on the headers listed in the Vary field". Vary "describes the parts of the request message (aside from the method and URL) that influenced the content of the response it occurs in".

**Say it to the interviewer.** "The key includes everything that changes the response, such as language or the signed-in user, and it leaves out parameters that do not change the content. The Vary header must match on every response for a URL, because MDN says: 'The same Vary header value should be used on all responses for a given URL'. Responses that are personal must not go in a shared cache." (NEEDS SOURCE: the shared-cache rule is from the topic tip; the opened MDN page only defines the two cache types.)

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: each variant gets its own entry. MDN says responses are "separately cached based on the headers listed in the Vary field".
- Cost: more variants means fewer cache hits and more storage use. NEEDS SOURCE: this is reasoning from the key design, not from an opened page.
- Cost: a wrong key serves the wrong data. NEEDS SOURCE: the tip says wrong keys cause stale, mixed or leaked data; no opened page makes this claim.
- Cost: caches of personal data can leak data between users. MDN separates the two kinds of cache: "It can be either a shared cache or a private cache". The leak rule itself is NEEDS SOURCE.

**Likely follow-ups.**
1. *What does the Vary header do?* MDN: "The HTTP Vary response header describes the parts of the request message (aside from the method and URL) that influenced the content of the response it occurs in". Source: [MDN, Vary header](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Vary).
2. *How is Vary used for a cache key?* MDN: "Most often, this is used to create a cache key when content negotiation is in use." Source: [MDN, Vary header](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Vary).
3. *Do items in the Cache API refresh by themselves?* MDN: "Items in a Cache do not get updated unless explicitly requested; they don't expire unless deleted". Source: [MDN, Cache](https://developer.mozilla.org/en-US/docs/Web/API/Cache).

**Sources**
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Vary (opened; "Vary header - HTTP | MDN")
- https://developer.mozilla.org/en-US/docs/Web/API/Cache (opened; "Cache - Web APIs | MDN")
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control (opened; for the shared and private cache definitions)

---

## 16. Versioned Assets

**Plain explanation.** Versioning gives each deploy its own file names or cache name, so old and new code never share a name. The service worker lifecycle keeps one version in control at a time. The web.dev lesson says: "This state is called "waiting", and it's how the browser ensures that only one version of your service worker is running at a time". The new version "delays activating until the existing service worker is no longer controlling clients".

**Say it to the interviewer.** "Each build gives its files new hashed names, so a deploy never overwrites a file an open tab is using. The new service worker waits until the old one stops controlling pages, then activates. On activate, I delete old caches. I keep the previous build's files for a while, because a tab that is still open may request them after the deploy." (NEEDS SOURCE: the last point is from the topic tip, not from an opened page.)

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: only one version runs at a time, per the lifecycle lesson's waiting state.
- Cost: users can stay on the old version until their tabs close, because the new version waits. The lesson describes this waiting state.
- Cost: calling skipWaiting makes the new version activate at once. The lesson says: "self.skipWaiting() prevents the waiting, meaning the service worker activates as soon as it's finished installing". The risk of mixed versions in open tabs is NEEDS SOURCE.
- Cost: old caches keep taking storage until they are deleted. The Cache API page says: "Items in a Cache do not get updated unless explicitly requested; they don't expire unless deleted".

**Likely follow-ups.**
1. *Why does the new service worker wait?* The lesson says the waiting state is "how the browser ensures that only one version of your service worker is running at a time". Source: [web.dev, The service worker lifecycle](https://web.dev/articles/service-worker-lifecycle).
2. *How do I activate without waiting?* The lesson says: "self.skipWaiting() prevents the waiting, meaning the service worker activates as soon as it's finished installing". Source: [web.dev, The service worker lifecycle](https://web.dev/articles/service-worker-lifecycle).
3. *Who deletes old caches?* The Cache API page says: "You are responsible for implementing how your script" handles cache updates, and that items "don't expire unless deleted". Source: [MDN, Cache](https://developer.mozilla.org/en-US/docs/Web/API/Cache).

**Sources**
- https://web.dev/articles/service-worker-lifecycle (opened; "The service worker lifecycle | Articles | web.dev")
- https://developer.mozilla.org/en-US/docs/Web/API/Cache (opened)

---

## 17. Storage Quotas

**Plain explanation.** Each origin has a storage quota, and browsers can delete data when space runs short. MDN says the quotas "apply to an entire origin", and that best-effort data "persists as long as the origin is below its quota, the device has enough storage space, and the user doesn't choose to delete the data via their browser's settings". To keep data, an origin can ask for persistent storage: the persist() method "requests permission to use persistent storage".

**Say it to the interviewer.** "I check how much space the origin uses with navigator.storage.estimate(). For data that must stay, I ask for persistent storage, but I treat the answer as a request, because MDN says the browser 'may or may not honor the request'. Writes can fail once the quota is reached, so I catch QuotaExceededError and tell the user what to free up."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: an origin can keep its data in a persistent way. MDN: "an origin can opt-in to store its data in a persistent way", and persist() is the request for it.
- Cost: the request can be refused. MDN: "The browser may or may not honor the request, depending on browser-specific rules".
- Cost: writes fail at the limit. MDN: "Once this limit is reached, browsers throw a QuotaExceededError exception which should be handled by using a try...catch block".
- Cost: the quota is shared by everything on the origin. MDN: the quotas "apply to an entire origin".

**Likely follow-ups.**
1. *How do I see how much space is used?* MDN: the estimate() method "asks the Storage Manager for how much storage the current origin takes up". Source: [MDN, StorageManager.estimate()](https://developer.mozilla.org/en-US/docs/Web/API/StorageManager/estimate).
2. *Will the browser delete my data?* MDN says best-effort data persists "as long as the origin is below its quota, the device has enough storage space, and the user doesn't choose to delete the data via their browser's settings". Source: [MDN, Storage quotas and eviction criteria](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria).
3. *How do I ask to keep data?* MDN: persist() "requests permission to use persistent storage". Source: [MDN, StorageManager.persist()](https://developer.mozilla.org/en-US/docs/Web/API/StorageManager/persist).

**Sources**
- https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria (opened; "Storage quotas and eviction criteria - Web APIs | MDN")
- https://developer.mozilla.org/en-US/docs/Web/API/StorageManager/persist (opened)
- https://developer.mozilla.org/en-US/docs/Web/API/StorageManager/estimate (opened)

---

## 18. Data Sync

**Plain explanation.** Data sync keeps the device copy and the server copy close together. A common pattern asks the server only for changes since the last sync, using a token. Google's Drive API documentation describes it: "To request the page token for the current state of the account", then "Store and use this token in your initial call to changes.list". Later calls to changes.list use the stored token. The same guide says: "To retrieve the list of changes for the currently signed in user, send a GET".

**Say it to the interviewer.** "I keep a cursor from the last sync. On start or focus, I ask the server for changes after that cursor and apply them locally. Then I upload my queued edits. Every write must be safe to repeat, because a retry can send it twice. RFC 9110 defines it this way: 'A request method is considered "idempotent" if the intended effect on the server of multiple identical requests with that method is the same as the effect for a single such request'."

**Real-world example.** Google Drive API, change tracking. Google's documentation describes a change feed with a start page token, quoted above. This is API documentation rather than an account of how the Drive app syncs internally, so it shows the design of the API, not the app's client.

**Trade-offs.**
- Gain: each sync asks only for changes after the cursor. This is the design the Drive guide describes.
- Cost: the cursor must be stored durably, or the client must start over. NEEDS SOURCE: this is reasoning from the design; no opened page says what happens when the token is lost.
- Cost: retries need safe writes. RFC 9110 defines idempotent methods as quoted above, but whether a given write is idempotent depends on the API. The idempotency-key design is NEEDS SOURCE.
- Cost: uploads are batched to cut round trips. NEEDS SOURCE: this is from the topic tip, not an opened page.
- Gain: pulling on start and on focus keeps the data fresh without constant polling. (NEEDS SOURCE: this timing comes from the topic tip.)

**Likely follow-ups.**
1. *What is a page token?* The Drive guide says: "To request the page token for the current state of the account". Source: [Google Drive API, Retrieve changes](https://developers.google.com/workspace/drive/api/guides/manage-changes).
2. *How do I ask only for changes?* The guide says: "To retrieve the list of changes for the currently signed in user, send a GET". Source: [Google Drive API, Retrieve changes](https://developers.google.com/workspace/drive/api/guides/manage-changes).
3. *What does idempotent mean?* RFC 9110: "A request method is considered "idempotent" if the intended effect on the server of multiple identical requests with that method is the same as the effect for a single such request". Source: [RFC 9110, HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110).

**Sources**
- https://developers.google.com/workspace/drive/api/guides/manage-changes (opened; "Retrieve changes | Google Drive | Google for Developers")
- https://www.rfc-editor.org/rfc/rfc9110 (opened; RFC 9110, HTTP Semantics)

---

## 19. Conflict Resolution

**Plain explanation.** A conflict happens when the same data is changed in two places. Figma's engineering post explains the family of answers: "In distributed computing, a conflict-free replicated data type (CRDT) is a data structure that is replicated across multiple computers in a network". Figma says its approach is "inspired by something called CRDTs". Its own rule is simpler: "Figma's multiplayer servers keep track of the latest value that any client has sent for a given property on a given object". Two edits to different properties do not conflict: "two clients changing unrelated properties on the same object won't conflict".

**Say it to the interviewer.** "I choose the strategy by what the data means. Last-write-wins is fine for a simple setting. For shared text, I need a merge, such as a CRDT. For money, I ask the user to choose. Figma keeps the conflict window small by treating each property as its own value, so two people editing different fields never clash." (NEEDS SOURCE: the choice by data type is from the topic tip, not from an opened page.)

**Real-world example.** Figma's multiplayer system, described in Figma's engineering blog post. The post says its servers keep "the latest value that any client has sent for a given property on a given object", and that "a conflict happens when two clients change the same property on the same object, in which case the document will just end up with the last value that was sent to the server". This is Figma's own description of its product, so it is a company claim, not an independent test.

**Trade-offs.**
- Gain: last-write-wins is simple. The result is "the last value that was sent to the server".
- Cost: last-write-wins drops the earlier edit. The same quote shows that the last value sent replaces the earlier one.
- Gain: property-level values make conflicts rare, because "two clients changing unrelated properties on the same object won't conflict".
- Cost: CRDTs are harder to build and run. NEEDS SOURCE: the complexity claim is not in an opened page.
- The Automerge home page says its library "prevents conflicts". This is the library's own claim, not an independent test, and is not used as a guarantee.

**Likely follow-ups.**
1. *What is a CRDT?* Figma's post defines it: "a data structure that is replicated across multiple computers in a network". Source: [Figma, How Figma's multiplayer technology works](https://www.figma.com/blog/how-figmas-multiplayer-technology-works/).
2. *What happens when two people change the same property?* Figma says: "the document will just end up with the last value that was sent to the server". Source: [Figma, How Figma's multiplayer technology works](https://www.figma.com/blog/how-figmas-multiplayer-technology-works/).
3. *Is there a library for local-first merging?* Automerge's home page describes itself as "a local-first sync engine for multiplayer apps that works offline, prevents conflicts, and runs fast". Source: [Automerge](https://automerge.org/).

**Sources**
- https://www.figma.com/blog/how-figmas-multiplayer-technology-works/ (opened; "How Figma's multiplayer technology works")
- https://automerge.org/ (opened; library home page, a vendor claim)
- https://www.inkandswitch.com/essay/local-first (opened; the essay describes CRDTs as "data structures that are multi-user from the ground up while also being fundamentally local and private")

---

## 20. Push Notifications

**Plain explanation.** Web Push lets a service worker receive a message from a server when the site is closed. MDN: "For an app to receive push messages, it has to have an active service worker". The subscription "includes all the information that the application needs to send a push message". The server identifies itself to the push service with VAPID: "An application server can use the Voluntary Application Server Identification (VAPID) method described in this document to voluntarily identify itself to a push service".

**Say it to the interviewer.** "I ask for permission after the user does something that makes the benefit clear, never on page load. Every notification must be useful and time-sensitive, and the user is offered an easy way to opt out. When the browser reports that a subscription has changed, my server refreshes or removes it." (NEEDS SOURCE: the VAPID key setup is from the topic tip, and no opened page states the key requirement.)

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: the app can reach the user when the site is closed. This needs the active service worker from the MDN page.
- Cost: permission can be refused. web.dev says: "Never ask on page load or without user interaction".
- Cost: the user may turn off notifications if they are not useful. MDN: "Every push notification should be useful and time-sensitive, and the user should always be asked for permission before sending the first one, and be offered an easy way to opt out of getting more in the future".
- Cost: subscriptions can expire or be invalidated. MDN describes the pushsubscriptionchange event "when a push subscription has been invalidated, or is about to be invalidated".

**Likely follow-ups.**
1. *Do I need a service worker for push?* MDN: "For an app to receive push messages, it has to have an active service worker". Source: [MDN, Push API](https://developer.mozilla.org/en-US/docs/Web/API/Push_API).
2. *What if a subscription expires?* MDN's Push API page describes the event that fires "when a push subscription has been invalidated, or is about to be invalidated". Source: [MDN, Push API](https://developer.mozilla.org/en-US/docs/Web/API/Push_API).
3. *How does the server identify itself?* RFC 8292: "An application server can use the Voluntary Application Server Identification (VAPID) method described in this document to voluntarily identify itself to a push service". Source: [RFC 8292, VAPID for Web Push](https://www.rfc-editor.org/rfc/rfc8292).

**Sources**
- https://developer.mozilla.org/en-US/docs/Web/API/Push_API (opened; "Push API - Web APIs | MDN")
- https://developer.mozilla.org/en-US/docs/Web/API/Push_API/Best_Practices (opened; "Web Push API Notifications best practices - Web APIs | MDN")
- https://web.dev/articles/permissions-best-practices (opened; "Permissions best practices | Articles | web.dev")
- https://www.rfc-editor.org/rfc/rfc8292 (opened; RFC 8292, VAPID for Web Push)

---

## Source gaps

Each unverified claim is flagged NEEDS SOURCE in the topic text above. Gaps found while checking:
- Offline First: the migration advice and the server-as-replica framing were not found in the opened pages.
- Background Sync: the Chromium-centric support claim from the tip is not in the MDN page prose.
- Precaching: the build-manifest and small-list advice are not in the opened Workbox pages.
- App Shell: the minimal HTML, CSS and JavaScript definition is not in the opened lesson; the web.dev app-shell article URL returned 404.
- Cache Keys: the advice on personal data in shared caches and on tracking parameters is not in the opened MDN pages.
- Versioned Assets: the advice to keep previous chunks, and the risk of skipWaiting, are not in the opened pages.
- Data Sync: pull timing, batching, idempotency keys and the cursor-loss case are not in the opened pages.
- Conflict Resolution: the choice of strategy by data type and the CRDT complexity claim are not in the opened pages.
- Push: the VAPID key requirement is not in the opened pages.
- Correction made in session 19: topic 13 first linked to the Workbox precaching module page on developer.chrome.com, a host that the source rules exclude. Its three follow-ups and four quotes were replaced with the MDN guide and the Workbox README. The claims that only the excluded page supported are now NEEDS SOURCE.
