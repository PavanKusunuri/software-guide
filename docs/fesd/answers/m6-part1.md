# Session 11: Caching topics 1–10

Status: drafted. WebFetch is not available in this session, so every source was opened with curl through the session proxy. The text of each page was checked by a script, and every quote below was found word for word in the page text. Before the check, backticks, curly quotes and dashes were normalised, and line breaks and spacing were ignored. Where a claim could not be tied to an opened page, it is tagged NEEDS SOURCE.

Real-world examples: verified for topics 2 (Twitter Lite), 7 (Google's Publisher Tag team) and 10 (JD.ID). Topics 1, 3, 4, 5, 6, 8 and 9 say "No public example verified yet." No example was invented.

Sources that could not be reached or were not used: web.dev/case-studies/starbucks returned HTTP 404 and was not used. developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API/Caching_and_offline_support returned HTTP 404 and was not used. The Lighthouse overview on developer.chrome.com opened, but it has no text about PWA testing, so it is not used for that claim. github.com was not used: the idb README was read from raw.githubusercontent.com.

Gaps and corrections to the topic tip are listed in Source gaps.

---

## 1. Browser Cache

**Plain explanation.** The browser keeps a copy of each response, keyed by URL, and decides from the `Cache-Control` header whether to reuse it. MDN says: "The criterion for determining when a response is fresh and when it is stale is age." While the copy is fresh, the browser does not ask the server: web.dev says it "can immediately use the value in the HTTP Cache, without having to make a network request to your web server at all." Hashed filenames with a long `max-age` are the usual foundation for this. NEEDS SOURCE: the tip says to check the Network tab for "disk cache" and "memory cache" labels, and no opened page gives those DevTools labels.

**Say it to the interviewer.** "The browser stores each response under its URL and uses the copy while it is fresh, with no request at all. Freshness comes from Cache-Control, usually max-age. For files whose name changes with their content, I set a long max-age. For the HTML that loads those files, I use no-cache, so the browser checks for a new version before it reuses the page."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: a fresh hit skips the network. web.dev: "it can immediately use the value in the HTTP Cache, without having to make a network request to your web server at all."
- Gain: a stale copy can sometimes be reused after a cheap check. web.dev: "If the fingerprint is still the same, then the resource hasn't changed and the browser can skip the download."
- Cost: a changed file is not seen until the copy goes stale, and you cannot force the browser to drop it without a new URL. web.dev: "You can't, at least not without changing the URL of the resource."
- Cost: using no-store widely costs the back/forward cache. MDN: "However, it's not recommended to grant no-store liberally, because you lose many advantages that HTTP and browsers have, including the browser's back/forward cache."

**Likely follow-ups.**
1. *How long does the browser reuse a response?* MDN: "The criterion for determining when a response is fresh and when it is stale is age." And: "As long as the stored response remains fresh, it will be used to fulfill client requests." Source: [MDN, HTTP caching](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching).
2. *What happens when a stored response goes stale?* MDN: "Stale responses are not immediately discarded. HTTP has a mechanism to transform a stale response into a fresh one by asking the origin server. This is called validation, or sometimes, revalidation." Source: [MDN, HTTP caching](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching).
3. *What is the difference between no-cache and no-store?* MDN: "The no-cache directive does not prevent the storing of responses but instead prevents the reuse of responses without revalidation." And: "If you don't want a response stored in any cache, use no-store." Source: [MDN, HTTP caching](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching).

**Sources**
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching (opened; title "HTTP caching - HTTP | MDN")
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control (opened; title "Cache-Control header - HTTP | MDN")
- https://web.dev/articles/http-cache (opened; title "Prevent unnecessary network requests with the HTTP Cache | Articles | web.dev")

---

## 2. Service Workers

**Plain explanation.** A service worker is a script that the browser runs apart from the page. MDN says: "A service worker functions like a proxy server, allowing you to modify requests and responses replacing them with items from its own cache." That is how it serves cached data when the network is down. MDN adds that service workers "will also allow access to push notifications and background sync APIs." They run only on secure pages: "Service workers are only available in secure contexts: this means that their document is served over HTTPS". A new install goes through a lifecycle. web.dev: "The install event is your chance to cache everything you need before being able to control clients."

**Say it to the interviewer.** "A service worker is a proxy in the browser. It sits between the page and the network, so I can answer from a cache when the network fails. It needs HTTPS. At install I cache the app shell and the files it needs first. A new version waits until no page is still using the old one, so I plan the rollout, and I do not assume that a refresh will update users."

**Real-world example.** Twitter Lite, in a web.dev case study. The page says: "Repeat visits are nearly instant thanks to service worker caching of current views, feed updates, notifications, messages and settings." It also says Twitter adopted service workers in steps, "starting with a custom offline page presented whenever a network connection wasn't available." The figures on the page are the case study's own reported results.

**Trade-offs.**
- Gain: offline pages and fast repeat visits, as the Twitter Lite case study describes.
- Cost: a new version waits. web.dev: "Once successfully installed, the updated worker will wait until the existing worker is controlling zero clients."
- Cost: service workers need HTTPS. MDN: "Service workers are only available in secure contexts: this means that their document is served over HTTPS".
- The tip warns that users can get stuck on old versions. The waiting rule above supports that warning. The word "stuck" is the tip's, not the page's.

**Likely follow-ups.**
1. *Where can a service worker run?* MDN: "Service workers are only available in secure contexts: this means that their document is served over HTTPS, although browsers also treat http://localhost as a secure context, to facilitate local development." Source: [MDN, Service Worker API](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API).
2. *Why does a refresh not update the service worker?* web.dev: "Even if you only have one tab open to the demo, refreshing the page isn't enough to let the new version take over." Source: [web.dev, The service worker lifecycle](https://web.dev/articles/service-worker-lifecycle).
3. *What does a service worker do with a request?* MDN: "A service worker functions like a proxy server, allowing you to modify requests and responses replacing them with items from its own cache." Source: [MDN, Using Service Workers](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API/Using_Service_Workers).

**Sources**
- https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API (opened; title "Service Worker API - Web APIs | MDN")
- https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API/Using_Service_Workers (opened; title "Using Service Workers - Web APIs | MDN")
- https://web.dev/articles/service-worker-lifecycle (opened; title "The service worker lifecycle | Articles | web.dev")
- https://web.dev/case-studies/twitter (opened; title "Twitter Lite PWA Significantly Increases Engagement and Reduces Data Usage | web.dev")

---

## 3. Cache API

**Plain explanation.** The Cache API stores pairs of Request and Response objects that your script manages. MDN: "The Cache interface provides a persistent storage mechanism for Request / Response object pairs". Nothing removes entries automatically. MDN: "Items in a Cache do not get updated unless explicitly requested; they don't expire unless deleted." MDN also says the script is responsible for its own cleanup: "You are also responsible for periodically purging cache entries." The Cache interface is not limited to service workers: MDN says "Note that the Cache interface is exposed to windowed scopes as well as workers."

**Say it to the interviewer.** "The Cache API is a store my code controls. I open a named cache for each release, put request and response pairs in it, and match requests against it. Entries do not expire on their own, so when the new service worker activates I delete the old named caches. The browser can clear the storage under pressure, so the app must be able to fetch what it needs again."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: the script decides what is stored and when it is served. MDN: "You are responsible for implementing how your script (e.g., in a ServiceWorker) handles Cache updates."
- Cost: cleanup is manual. MDN: "You are also responsible for periodically purging cache entries."
- Cost: the browser can delete the data. MDN: "The browser does its best to manage disk space, but it may delete the Cache storage for an origin."
- Cost: each origin has a hard storage limit. MDN: "Each browser has a hard limit on the amount of cache storage that a given origin can use."
- The tip says the Cache API is used mainly from service workers. MDN's note above says the same interface is also exposed to page scopes, so the tip's "mainly" is a narrower claim than the source.
- NEEDS SOURCE: the tip says the Cache API is "not HTTP cache". No opened page compares the two.

**Likely follow-ups.**
1. *Does the Cache API expire entries?* MDN: "Items in a Cache do not get updated unless explicitly requested; they don't expire unless deleted." Source: [MDN, Cache](https://developer.mozilla.org/en-US/docs/Web/API/Cache).
2. *How do I remove old caches when I release a new version?* web.dev: "In the demo above, I maintain a list of caches that I expect to be there, and in the activate event I get rid of any others, which removes the old static-v1 cache." Source: [web.dev, The service worker lifecycle](https://web.dev/articles/service-worker-lifecycle).
3. *What happens when the browser runs short of space?* MDN: "The browser does its best to manage disk space, but it may delete the Cache storage for an origin." Source: [MDN, Cache](https://developer.mozilla.org/en-US/docs/Web/API/Cache).

**Sources**
- https://developer.mozilla.org/en-US/docs/Web/API/Cache (opened; title "Cache - Web APIs | MDN")
- https://developer.mozilla.org/en-US/docs/Web/API/CacheStorage (opened; title "CacheStorage - Web APIs | MDN")
- https://web.dev/articles/service-worker-lifecycle (opened; title "The service worker lifecycle | Articles | web.dev")

---

## 4. IndexedDB

**Plain explanation.** MDN says: "IndexedDB is a low-level API for client-side storage of significant amounts of structured data, including files/blobs." It is transactional. Its calls are asynchronous: "Operations performed using IndexedDB are done asynchronously, so as not to block applications." The schema is tied to a version number: "The second parameter to the open method is the version of the database." Only one place can change the structure: "As indicated previously, onupgradeneeded is the only place where you can alter the structure of the database."

**Say it to the interviewer.** "I use IndexedDB when the data is too large or too structured for localStorage, such as offline records or files. Its calls are asynchronous, so the UI stays responsive. I version the schema and change its structure only in the upgrade handler. For everyday code I use a small wrapper such as idb, which its README describes as mostly mirroring the IndexedDB API with small usability improvements."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: large structured data that does not block the page. MDN: "Operations performed using IndexedDB are done asynchronously, so as not to block applications."
- Gain: a wrapper makes the API easier to use. The idb README: "mostly mirrors the IndexedDB API, but with small improvements that make a big difference to usability."
- Cost: a schema change needs a higher version and upgrade code. MDN: "As indicated previously, onupgradeneeded is the only place where you can alter the structure of the database."
- Cost: the API is low-level, so the code is more involved than localStorage. MDN calls it "a low-level API".
- NEEDS SOURCE: the tip says the raw API is "clunky". The idb README supports the usability point, but not that wording.

**Likely follow-ups.**
1. *What kind of data fits IndexedDB?* MDN: "IndexedDB is a low-level API for client-side storage of significant amounts of structured data, including files/blobs." Source: [MDN, IndexedDB API](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API).
2. *How do I change the database schema?* MDN: "As indicated previously, onupgradeneeded is the only place where you can alter the structure of the database." Source: [MDN, Using IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB).
3. *Does IndexedDB block the page?* MDN: "Operations performed using IndexedDB are done asynchronously, so as not to block applications." Source: [MDN, IndexedDB API](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API).

**Sources**
- https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API (opened; title "IndexedDB API - Web APIs | MDN")
- https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB (opened; title "Using IndexedDB - Web APIs | MDN")
- https://raw.githubusercontent.com/jakearchibald/idb/main/README.md (opened; the README of jakearchibald/idb, titled "IndexedDB with usability.")

---

## 5. LocalStorage

**Plain explanation.** localStorage is a per-origin key-value store for strings that stays after the browser closes. MDN: "localStorage is similar to sessionStorage, except that while localStorage data has no expiration time, sessionStorage data gets cleared when the page session ends". It holds strings only: "Storage only supports storing and retrieving strings." Every tab on the same origin shares it: "For localStorage, the storage space is shared between all tabs with the same origin." Its calls are synchronous: "Both sessionStorage and localStorage in Web Storage are synchronous in nature."

**Say it to the interviewer.** "localStorage holds small string values per origin, across visits and across tabs. Its calls are synchronous, so I keep reads and writes small and rare. I do not store tokens or sensitive data in it, because a single cross-site scripting bug can read everything there. Larger or structured data goes to IndexedDB."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: a simple API that keeps data across visits. MDN quote above (no expiration time).
- Cost: calls block the page. MDN: "the operations are performed synchronously, blocking the execution of other JavaScript code until the operation is completed".
- Cost: MDN points larger data to asynchronous storage: "Asynchronous alternatives, such as IndexedDB, may be more suitable for scenarios where performance is a concern or when dealing with larger datasets."
- Cost: security. OWASP: "A single Cross Site Scripting can be used to steal all the data in these objects, so again it's recommended not to store sensitive information in local storage." OWASP also says it is "appropriate to use local storage where access to the data is not assuming authentication or authorization", which fits the tip's small preferences.
- NEEDS SOURCE: the tip gives "~5 MB". MDN's quotas page says "Browsers can store up to 5 MiB of local storage, and 5 MiB of session storage per origin", but the same paragraph also says Web Storage "is limited to 10 MiB of data maximum on all browsers". The two figures conflict, so the exact limit is NEEDS SOURCE.

**Likely follow-ups.**
1. *Is localStorage shared between tabs?* MDN: "For localStorage, the storage space is shared between all tabs with the same origin." Source: [MDN, Using the Web Storage API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API/Using_the_Web_Storage_API).
2. *Does localStorage block the page?* MDN: "Both sessionStorage and localStorage in Web Storage are synchronous in nature." Source: [MDN, Web Storage API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API).
3. *Is it safe to keep a token in localStorage?* OWASP: "so again it's recommended not to store sensitive information in local storage." Source: [OWASP, HTML5 Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html).

**Sources**
- https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API (opened; title "Web Storage API - Web APIs | MDN")
- https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API/Using_the_Web_Storage_API (opened; title "Using the Web Storage API - Web APIs | MDN")
- https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage (opened; title "Window: localStorage property - Web APIs | MDN")
- https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria (opened; title "Storage quotas and eviction criteria - Web APIs | MDN")
- https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html (opened; title "HTML5 Security - OWASP Cheat Sheet Series")

---

## 6. SessionStorage

**Plain explanation.** sessionStorage works like localStorage but is scoped to a tab. MDN: "sessionStorage is partitioned by browser tabs and by origin." It is removed with the tab: "Closing the browser tab destroys all sessionStorage data associated with that tab." Iframes from the same origin in the same tab share it: "For sessionStorage, the storage space is only shared within the tab, among all iframes from the same origin." A tab opened from a page starts with a copy, but the two are separate: "If the page has an opener, the sessionStorage is initially a copy of the opener's sessionStorage object. However, they are still separate and changes to one do not affect the other."

**Say it to the interviewer.** "sessionStorage holds state for one tab. It survives reloads in that tab and is gone when the tab closes. I use it for a multi-step form or other state that belongs to one session. It is not shared between tabs, so state that every tab must see belongs in localStorage or on the server."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: less data is kept, and it goes away with the tab. OWASP: "Use the object sessionStorage instead of localStorage if persistent storage is not needed."
- Gain: a tab's data is isolated from other tabs. MDN: "sessionStorage is partitioned by browser tabs and by origin."
- Cost: data is lost on tab close. MDN: "Closing the browser tab destroys all sessionStorage data associated with that tab."
- Cost: the copy made from an opener is a snapshot, not a live share. MDN: "However, they are still separate and changes to one do not affect the other."
- NEEDS SOURCE: the tip's use case "wizard drafts" is advice. No opened page names this use.

**Likely follow-ups.**
1. *How long does sessionStorage last?* MDN: "Closing the browser tab destroys all sessionStorage data associated with that tab." Source: [MDN, Web Storage API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API).
2. *Is sessionStorage shared between tabs?* MDN: "For sessionStorage, the storage space is only shared within the tab, among all iframes from the same origin." Source: [MDN, Using the Web Storage API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API/Using_the_Web_Storage_API).
3. *When should I pick sessionStorage over localStorage?* OWASP: "Use the object sessionStorage instead of localStorage if persistent storage is not needed." Source: [OWASP, HTML5 Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html).

**Sources**
- https://developer.mozilla.org/en-US/docs/Web/API/Window/sessionStorage (opened; title "Window: sessionStorage property - Web APIs | MDN")
- https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API (opened; title "Web Storage API - Web APIs | MDN")
- https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API/Using_the_Web_Storage_API (opened; title "Using the Web Storage API - Web APIs | MDN")
- https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html (opened; title "HTML5 Security - OWASP Cheat Sheet Series")

---

## 7. Stale-While-Revalidate

**Plain explanation.** RFC 5861 defines the extension. It "allows a cache to immediately return a stale response while it revalidates it in the background, thereby hiding latency (both in the network and on the server) from clients." The stale period has a limit: "caches MAY serve the response in which it appears after it becomes stale, up to the indicated number of seconds." MDN gives an example: "After 7 days it becomes stale, but the cache is allowed to reuse it for any requests that are made in the following day (86400s), provided that they revalidate the response in the background." Data libraries use the same idea. The SWR docs say it is "Named for stale-while-revalidate, the cache strategy from HTTP RFC 5861: serve cached data first, revalidate behind it, then update."

**Say it to the interviewer.** "For data where a slightly old value is fine, such as a feed, I return the cached copy at once and refresh it in the background. The stale window has a set limit, so the copy never gets arbitrarily old. The refreshed copy serves later requests. I do not use this for checkout or account balances, where a stale value is a real error."

**Real-world example.** Google's Publisher Tag (GPT) team, in a web.dev case study. The GPT script is "given a short time to live (TTL) of 15 minutes", and in 2016 the team set "cache-control: private, max-age=900, stale-while-revalidate=3600" on its response. The case study says: "By implementing a stale-while-revalidate HTTP header for GPT, the GPT team was able to improve the speed and performance of Google display ads for its publisher partners." It reports a "0.5% increase in revenue" for the group with the feature enabled, from Google's internal data for June to July 2019.

**Trade-offs.**
- Gain: the screen does not wait for the refresh. The GPT page says the header "helps developers balance between immediacy" and "ensuring updates to the cached content are used in the future."
- Cost: a user can see data up to the stale limit. RFC 5861: "up to the indicated number of seconds."
- Cost: the refresh does not help the current request. GPT: "a revalidation request will be made in the background to populate the cache with a fresh value for future use."
- Cost: after the stale window ends, the next request waits. MDN: "If no request happened during that period, the cache became stale and the next request will revalidate normally."
- NEEDS SOURCE: the tip's advice that this is "the best default for non-critical data" and must not be used for checkout or balances is not in an opened page. JD.ID's case study is a related choice: "JD.ID uses this strategy for the shopping cart and settlement page because those pages require very high data accuracy."

**Likely follow-ups.**
1. *What does stale-while-revalidate do?* RFC 5861: "allows a cache to immediately return a stale response while it revalidates it in the background, thereby hiding latency (both in the network and on the server) from clients." Source: [RFC 5861](https://www.rfc-editor.org/rfc/rfc5861.html).
2. *How long can a stale copy be used?* MDN: "After 7 days it becomes stale, but the cache is allowed to reuse it for any requests that are made in the following day (86400s), provided that they revalidate the response in the background." Source: [MDN, Cache-Control header](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control).
3. *Is it right for every kind of data?* web.dev: "Check out the new stale-while-revalidate directive if some degree of staleness is acceptable in your Cache-Control policy." Source: [web.dev, Prevent unnecessary network requests with the HTTP Cache](https://web.dev/articles/http-cache).

**Sources**
- https://www.rfc-editor.org/rfc/rfc5861.html (opened; title "RFC 5861: HTTP Cache-Control Extensions for Stale Content")
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control (opened; title "Cache-Control header - HTTP | MDN")
- https://web.dev/articles/http-cache (opened; title "Prevent unnecessary network requests with the HTTP Cache | Articles | web.dev")
- https://web.dev/case-studies/ads-case-study-stale-while-revalidate (opened; title "How Google improved ads performance with stale-while-revalidate | web.dev")
- https://web.dev/case-studies/jdid (opened; title "JD.ID improves their mobile conversion rate by 53% with caching strategies, installation, and push notifications | web.dev")
- https://swr.vercel.app/ (opened; title "SWR: React Hooks for Data Fetching - Vercel")

---

## 8. CDN Caching

**Plain explanation.** A CDN is a set of servers spread across many locations. MDN: "These servers store duplicate copies of data so that servers can fulfill data requests based on which servers are closest to the respective end-users." A CDN is a shared cache. RFC 9111 defines it: "A "shared cache" is a cache that stores responses for reuse by more than one user". The `s-maxage` directive applies only to shared caches: "The s-maxage directive is ignored by private caches, and overrides the value specified by the max-age directive or the Expires header for shared caches, if they are present." The `Vary` header keeps variants apart: "Including a Vary header ensures that responses are separately cached based on the headers listed in the Vary field."

**Say it to the interviewer.** "A CDN is a shared cache. I set s-maxage for it and keep max-age for the browser, so the CDN can hold a copy longer than the browser does. I add Vary for any request header that changes the response, so one user's variant is not served to another. I also need a way to purge a path or tag when content changes."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: servers closer to users cut distance. MDN: "Most CDNs have servers all over the globe, so CDN servers may be geographically nearer to your users than your own servers. Geographical distance affects latency proportionally."
- Cost: without Vary, the wrong variant can be served. MDN: "Including a Vary header ensures that responses are separately cached based on the headers listed in the Vary field."
- Cost: a third-party CDN can add connections. MDN: "Contrary to popular belief, CDN may actually reduce performance. By establishing connection with a third-party website, the user's browser has to go through more rounds of DNS lookup, content negotiation, and so on."
- Cost: responses to requests with an Authorization header must not go into a shared cache by default. MDN: "Responses for requests with Authorization header fields must not be stored in a shared cache".
- NEEDS SOURCE: the tip says to know "how to purge by tag or path". No opened page covers purge features.
- NEEDS SOURCE: the tip says CDNs cache "sometimes dynamic responses". The MDN glossary describes copies of data, not dynamic responses.

**Likely follow-ups.**
1. *Why use s-maxage instead of max-age for a CDN?* MDN: "The s-maxage directive is ignored by private caches, and overrides the value specified by the max-age directive or the Expires header for shared caches, if they are present." Source: [MDN, Cache-Control header](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control).
2. *What counts as a shared cache?* RFC 9111: "A "shared cache" is a cache that stores responses for reuse by more than one user". Source: [RFC 9111, HTTP Caching](https://www.rfc-editor.org/rfc/rfc9111.html).
3. *Why does Vary matter on a CDN?* MDN: "Including a Vary header ensures that responses are separately cached based on the headers listed in the Vary field." Source: [MDN, Vary header](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Vary).

**Sources**
- https://developer.mozilla.org/en-US/docs/Glossary/CDN (opened; title "CDN - Glossary | MDN")
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control (opened; title "Cache-Control header - HTTP | MDN")
- https://www.rfc-editor.org/rfc/rfc9111.html (opened; title "RFC 9111: HTTP Caching")
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Vary (opened; title "Vary header - HTTP | MDN")

---

## 9. Cache Busting

**Plain explanation.** Cache busting changes a file's URL when its content changes, so the browser never reuses the old copy. web.dev: "Typically, you do this by embedding a fingerprint of the file, or a version number, in its filename". Because the URL changes, the file can be cached for a long time. web.dev: "When responding to requests for URLs that contain "fingerprint" or versioning information, and whose contents are never meant to change, add Cache-Control: max-age=31536000 to your responses." MDN describes the same pattern: "When you update the library or edit the picture, new content should have a new URL, and caches aren't reused. That is called the "cache busting" pattern."

**Say it to the interviewer.** "Each build gives static files a hash in the name, such as app.3f9a1c.js. Those files get a one-year max-age with immutable, so the browser does not revalidate them. The HTML that references them is not cached for long, so a new deploy is picked up on the next load. A changed file gets a new name, so the old one never gets served for the new content."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: long caching with quick updates. web.dev: "You change the URL of the resource and force the user to download the new response whenever its content changes."
- Gain: no revalidation on reload for static files. MDN: "it's not necessary to revalidate those kinds of static resources even when a user reloads the browser, because they're never modified."
- Cost: the build must produce hashed names. web.dev: "Build tools like webpack can automate the process of assigning hash fingerprints to your asset URLs."
- Cost: immutable is not honoured everywhere. web.dev: "though it will be ignored in some browsers".

**Likely follow-ups.**
1. *Why does the file name change?* web.dev: "Typically, you do this by embedding a fingerprint of the file, or a version number, in its filename". Source: [web.dev, Prevent unnecessary network requests with the HTTP Cache](https://web.dev/articles/http-cache).
2. *Why should the HTML not be cached for long?* MDN: "Use a no-cache to make sure that the HTML response itself is not cached." Source: [MDN, Cache-Control header](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control).
3. *What does immutable add?* MDN: "The immutable response directive indicates that the response will not be updated while it's fresh." Source: [MDN, Cache-Control header](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control).

**Sources**
- https://web.dev/articles/http-cache (opened; title "Prevent unnecessary network requests with the HTTP Cache | Articles | web.dev")
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control (opened; title "Cache-Control header - HTTP | MDN")

---

## 10. PWA Basics

**Plain explanation.** A PWA is a web app that the browser can install. MDN: "For a web app to be a PWA it must be installable, and for it to be installable it must include a manifest." Chrome's install criteria (web.dev) require HTTPS and a manifest with icons: "Be served over HTTPS." and "icons - must include a 192px and a 512px icon". The tip lists a service worker as part of a PWA, but MDN says it is not needed for installability: "While not a requirement for a PWA to be installable, many PWAs use service workers to provide an offline experience." So the manifest and HTTPS make the app installable, and a service worker supplies offline support.

**Say it to the interviewer.** "A PWA is an installable web app. Chrome needs HTTPS, a manifest with a name, start URL, display mode and 192px and 512px icons, and enough user engagement before it shows the install prompt. Offline support is a separate feature, which a service worker provides, along with an offline page for when the network is missing."

**Real-world example.** JD.ID, in a web.dev case study. The page reports that "mCVR for users who installed the JD.ID PWA improved 200%". It also reports an overall mobile conversion rate rise of 53%. The same case study covers caching, installation and push notifications together, so the figures do not isolate installation alone. The team "used Workbox" for its caching strategies.

**Trade-offs.**
- Gain: an installed app appears on the device with its own icon. MDN: "Once installed, a PWA appears to users on their device with its own icon on the homescreen".
- Gain: the JD.ID case study reports a higher conversion rate for installed users (see the real-world example).
- Cost: installation needs HTTPS and a manifest. web.dev: "Be served over HTTPS."
- Cost: the install prompt waits for engagement. web.dev: "The user needs to have spent at least 30 seconds viewing the page, at any time."
- Correction to the tip: the criteria require 192px and 512px icons, not icons "for all sizes".
- NEEDS SOURCE: the tip says to test with Lighthouse. The Lighthouse overview page opened does not describe PWA checks.

**Likely follow-ups.**
1. *What makes a site installable?* MDN: "For a web app to be a PWA it must be installable, and for it to be installable it must include a manifest." Source: [MDN, Making PWAs installable](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable).
2. *Does a PWA need a service worker?* MDN: "While not a requirement for a PWA to be installable, many PWAs use service workers to provide an offline experience." Source: [MDN, Making PWAs installable](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable).
3. *Which icon sizes does the manifest need?* web.dev: "icons - must include a 192px and a 512px icon" Source: [web.dev, What does it take to be installable?](https://web.dev/articles/install-criteria).

**Sources**
- https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps (opened; title "Progressive web apps | MDN")
- https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable (opened; title "Making PWAs installable - Progressive web apps | MDN")
- https://web.dev/articles/install-criteria (opened; title "What does it take to be installable? | web.dev")
- https://web.dev/case-studies/jdid (opened; title "JD.ID improves their mobile conversion rate by 53% with caching strategies, installation, and push notifications | web.dev")

---

## Source gaps

- Storage size: MDN's quotas page gives both 5 MiB and 10 MiB for Web Storage. The tip's "~5 MB" is not settled, so the exact limit is NEEDS SOURCE in topic 5.
- PWA definition: the tip lists a service worker as a requirement. MDN and the Chrome install criteria do not. Topic 10 follows the sources.
- Cache API: the tip says it is "used mainly from service workers". MDN says the interface is also exposed to page scopes. Topic 3 follows MDN.
- Not verified: the DevTools cache labels (topic 1), "not HTTP cache" (topic 3), the wrapper wording "clunky" (topic 4), the sessionStorage use cases (topic 6), the SWR default and checkout advice (topic 7), purge by tag or path and "dynamic responses" (topic 8), and the Lighthouse test (topic 10).
- Unreachable or not used: web.dev/case-studies/starbucks (404), and the MDN Caching_and_offline_support page (404).
