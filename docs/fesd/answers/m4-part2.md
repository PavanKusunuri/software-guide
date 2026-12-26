# Session 8: Networking topics 11–20

Status: drafted. WebFetch is not available in this session, so every source was opened with curl through the session proxy. The text of each page was checked by a script, and every quote below was found word for word in the page text (backticks, curly quotes and dashes were normalised before the check). Where a claim could not be tied to an opened page, it is tagged NEEDS SOURCE.

Real-world examples: verified for topics 13, 15, 18, 19 and 20. Topics 11, 12, 14, 16 and 17 say "No public example verified yet." No example was invented.

Sources that could not be reached: developer.chrome.com was not used. github.com/facebook/dataloader returned HTTP 403, so the DataLoader README was read from its raw file on raw.githubusercontent.com. web.dev/articles/http2 returned HTTP 404 and was not used. The MDN glossary page for domain sharding was used in place of a web.dev page, because no web.dev page on that topic was found.

Gaps are listed in Source gaps.

---

## 11. Request Cancellation

**Plain explanation.** A request that has been started can be aborted. MDN's AbortController page says: "Aborts an asynchronous operation before it has completed. This is able to abort fetch requests, consumption of any response bodies, and streams." The fetch guide shows the pattern: "To make a request cancelable, create an AbortController, and assign its AbortSignal to the request's signal property." An old response that arrives late can then be stopped before it reaches the screen.

**Say it to the interviewer.** "When the user types a new search, I abort the previous fetch with its AbortController, so an old, slow response cannot land after the new one. A cancelled fetch rejects with AbortError, and I ignore that error because I cancelled on purpose. Cancelling stops my side of the request. It does not undo anything the server has already done."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: a cancelled request has a clear, catchable error. MDN: "The fetch() call will reject the promise with an AbortError exception."
- Gain: cancellation also covers the body. MDN: "If the request is aborted after the fetch() call has been fulfilled but before the response body has been read, then attempting to read the response body will reject with an AbortError exception."
- Cost: cancelling does not undo server-side work. NEEDS SOURCE: the tip says this, but no opened page states what the server does when the client aborts.
- Cost: the code must cancel at the right time, on unmount and on new input. NEEDS SOURCE: this is advice from the tip, not from an opened page.

**Likely follow-ups.**
1. *How do I make a fetch cancelable?* The fetch guide says: "To make a request cancelable, create an AbortController, and assign its AbortSignal to the request's signal property." Source: [MDN, Using the Fetch API](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch).
2. *What error does a cancelled fetch throw?* The fetch guide says: "The fetch() call will reject the promise with an AbortError exception." Source: [MDN, Using the Fetch API](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch).
3. *What if the response has already arrived?* The fetch guide says: "If the request is aborted after the fetch() call has been fulfilled but before the response body has been read, then attempting to read the response body will reject with an AbortError exception." Source: [MDN, Using the Fetch API](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch).

**Sources**
- https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch (opened; title "Using the Fetch API - Web APIs | MDN"; quotes are from the "Canceling a request" section and the Checking response status section)
- https://developer.mozilla.org/en-US/docs/Web/API/AbortController (opened; title "AbortController - Web APIs | MDN"; the definition of abort() is quoted)

---

## 12. Batching Requests

**Plain explanation.** Batching combines many small loads into one call. The DataLoader README describes the mechanism: "DataLoader will coalesce all individual loads which occur within a single frame of execution (a single tick of the event loop) and then call your batch function with all requested keys." The same README says: "Batching is not an advanced feature, it's DataLoader's primary feature."

**Say it to the interviewer.** "I collect the ids that one render needs during a single tick, send one bulk request, and give each caller its own result. If one item fails, I return an error for that item only, so the other items still succeed. A loader is usually created per request, so users never share a cache."

**Real-world example.** No public example verified yet. The DataLoader README says the library is "often used when implementing a graphql-js service", but it does not name a production app, so it is not used as an example.

**Trade-offs.**
- Gain: fewer round trips. The README's coalescing sentence above is the mechanism.
- Link brackets were removed from the README quotes in this topic (for example, "[express][]" is written as "express").
- Cost: a whole batch can fail together. The README: "If a batch load fails (that is, a batch function throws or returns a rejected Promise), then the requested values will not be cached."
- Cost: the cache is shared by everyone who uses the loader. The README: "Each DataLoader instance contains a unique memoized cache. Use caution when used in long-lived applications or those which serve many users with different access permissions and consider creating a new instance per web request."
- Partial failure is handled per item. The README: "if a batch function returns an Error instance for an individual value, that Error will be cached to avoid frequently loading the same Error."
- GraphQL batching as an alternative is not sourced. NEEDS SOURCE: the tip names it, and no opened page covers it.

**Likely follow-ups.**
1. *What counts as one batch?* Loads made in the same tick. The README: "DataLoader will coalesce all individual loads which occur within a single frame of execution (a single tick of the event loop) and then call your batch function with all requested keys." Source: [DataLoader README](https://raw.githubusercontent.com/graphql/dataloader/main/README.md).
2. *Why create a loader per request?* The README says: "Typically instances are created per request when used within a web-server like express if different users can see different things." The link brackets are removed. Source: [DataLoader README](https://raw.githubusercontent.com/graphql/dataloader/main/README.md).
3. *What happens when one item in a batch fails?* The README: "if a batch function returns an Error instance for an individual value, that Error will be cached to avoid frequently loading the same Error." Source: [DataLoader README](https://raw.githubusercontent.com/graphql/dataloader/main/README.md).

**Sources**
- https://raw.githubusercontent.com/graphql/dataloader/main/README.md (opened; the README of graphql/dataloader; github.com/facebook/dataloader returned HTTP 403, so the raw file was used)

---

## 13. BFF Pattern

**Plain explanation.** A Backend For Frontend is a server built for one user interface. Sam Newman's pattern page says: "The BFF is tightly coupled to a specific user experience, and will typically be maintained by the same team as the user interface". It also says: "The BFF is tightly focused on a single UI, and just that UI." The BFF sits between the client and the general-purpose services, so the client gets one response shaped for its screen.

**Say it to the interviewer.** "A BFF is a small server that the client team owns. It combines the calls the screen needs and returns one response shaped for that screen. The BFF can evolve at the same speed as the UI. I would keep it to one UI, and I would not let it become a second general backend."

**Real-world example.** SoundCloud, as reported by Sam Newman in 2015. Newman writes: "The other model, which I have seen in use at SoundCloud, uses one BFF per type of user interface." This is Newman's report of a team he saw. It is not a SoundCloud engineering post, so the claim is secondhand.

**Trade-offs.**
- Gain: the team that owns the UI can change the BFF with it. Newman: "They evolve the API of the BFF at the same time as creating the front end."
- Cost: perimeter duties are debated. Newman: "Some people use BFFs to implement generic perimeter concerns, such as authentication/authorisation or request logging. I'm torn about this."
- Cost: more services to run. NEEDS SOURCE: the tip names this cost, and no opened page covers it.
- The claim that a BFF "keeps tokens out of the browser" is NEEDS SOURCE. Newman's page does not say this.
- The claim that a BFF "reduces chattiness" is NEEDS SOURCE.
- The advice to keep the BFF "as thin glue" is NEEDS SOURCE.

**Likely follow-ups.**
1. *Why one BFF per UI and not one for all?* Newman: "The BFF is tightly focused on a single UI, and just that UI." Source: [Sam Newman, Backends For Frontends](https://samnewman.io/patterns/architectural/bff/).
2. *Who should own the BFF?* Newman: "The BFF can help here, especially if it is owned by the team creating the user interface." Source: [Sam Newman, Backends For Frontends](https://samnewman.io/patterns/architectural/bff/).
3. *Should the BFF handle authentication?* Newman: "Some people use BFFs to implement generic perimeter concerns, such as authentication/authorisation or request logging. I'm torn about this." Source: [Sam Newman, Backends For Frontends](https://samnewman.io/patterns/architectural/bff/).

**Sources**
- https://samnewman.io/patterns/architectural/bff/ (opened; title "Sam Newman - Backends For Frontends"; this is Newman's own pattern write-up, written in 2015)

---

## 14. CORS

**Plain explanation.** Browsers stop scripts from reading responses from other origins unless the server allows it. MDN's CORS guide says: "For security reasons, browsers restrict cross-origin HTTP requests initiated from scripts." For some requests, the browser first asks the server. MDN: "CORS also relies on a mechanism by which browsers make a "preflight" request to the server hosting the cross-origin resource, in order to check that the server will permit the actual request."

**Say it to the interviewer.** "CORS is enforced by the browser. The server opts in with Access-Control headers. I allow named origins and never use a wildcard with credentials, because the browser rejects that combination. Requests that change data trigger a preflight, and I cache that preflight with Access-Control-Max-Age to avoid repeating it."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: the preflight result can be cached. MDN on Access-Control-Max-Age: "The HTTP Access-Control-Max-Age response header indicates how long the results of a preflight request (that is, the information contained in the Access-Control-Allow-Methods and Access-Control-Allow-Headers headers) can be cached."
- Cost: the wildcard cannot be used with credentials. MDN on Access-Control-Allow-Origin: "Attempting to use the wildcard with credentials results in an error."
- Cost: the error details are hidden from the script. MDN: "CORS failures result in errors but for security reasons, specifics about the error are not available to JavaScript."
- The statement "CORS is a browser rule, not server security" is partly supported by the first MDN quote above. The part that says CORS is not server security is NEEDS SOURCE.

**Likely follow-ups.**
1. *What is a preflight?* MDN says the browser is required to preflight some requests, "soliciting supported methods from the server with the HTTP OPTIONS request method". Source: [MDN, Cross-Origin Resource Sharing (CORS)](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS).
2. *Can I send credentials with a wildcard origin?* MDN: "Attempting to use the wildcard with credentials results in an error." Source: [MDN, Access-Control-Allow-Origin header](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Access-Control-Allow-Origin).
3. *How long can a preflight be cached?* MDN: "The HTTP Access-Control-Max-Age response header indicates how long the results of a preflight request (that is, the information contained in the Access-Control-Allow-Methods and Access-Control-Allow-Headers headers) can be cached." Source: [MDN, Access-Control-Max-Age header](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Access-Control-Max-Age).

**Sources**
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS (opened; title "Cross-Origin Resource Sharing (CORS) - HTTP | MDN")
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Access-Control-Allow-Origin (opened; title "Access-Control-Allow-Origin header - HTTP | MDN")
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Access-Control-Max-Age (opened; title "Access-Control-Max-Age header - HTTP | MDN")

---

## 15. Handling Rate Limits

**Plain explanation.** A server answers too many requests with 429 Too Many Requests. MDN says this is "commonly called "rate limiting"", and that "A Retry-After header may be included to this response to indicate how long a client should wait before making the request again." GitHub's REST API uses the same idea and documents its own rules, including how long to wait.

**Say it to the interviewer.** "When I get a 429, I read Retry-After and wait that long. If there is no header, I back off, with each wait longer than the last, and stop after a fixed number of tries. I also throttle my own calls, so I do not trigger the limit in the first place."

**Real-world example.** GitHub's REST API documentation. GitHub says: "If the retry-after response header is present, you should not retry your request until after that many seconds has elapsed." It also says: "Otherwise, wait for at least one minute before retrying." This is GitHub's documented rule for its own production API, not a case study. Community reports about GitHub are not used.

**Trade-offs.**
- Gain: a clear retry rule that the server publishes. GitHub: "If your request continues to fail due to a secondary rate limit, wait for an exponentially increasing amount of time between retries, and throw an error after a specific number of retries."
- Cost: the concurrency cap is shared. GitHub: "No more than 100 concurrent requests are allowed. This limit is shared across the REST API and GraphQL API."
- Queueing and throttling client calls is advice from the tip. NEEDS SOURCE: no opened page covers it.
- A friendly message to the user is advice from the tip. NEEDS SOURCE.

**Likely follow-ups.**
1. *What does Retry-After tell the client?* MDN: "A Retry-After header may be included to this response to indicate how long a client should wait before making the request again." Source: [MDN, 429 Too Many Requests](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/429).
2. *What if the response has no reset time?* GitHub's guidance covers the case where the remaining count is not zero, and says: "Otherwise, wait for at least one minute before retrying." The sentence before it is: "If the x-ratelimit-remaining header is 0, you should not retry your request until after the time, in UTC epoch seconds, specified by the x-ratelimit-reset header." Source: [GitHub Docs, Rate limits for the REST API](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api).
3. *Why does the wait grow?* GitHub: "wait for an exponentially increasing amount of time between retries, and throw an error after a specific number of retries." Source: [GitHub Docs, Rate limits for the REST API](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api).

**Sources**
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/429 (opened; title "429 Too Many Requests - HTTP | MDN")
- https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api (opened; title "Rate limits for the REST API - GitHub Docs")

---

## 16. Offline Queue

**Plain explanation.** An offline queue saves changes locally and sends them later. MDN's Background Synchronization page says the API "allows web applications to defer server synchronization work to their service worker to handle at a later time, if the device is offline." The same page adds: "The application frontend just registers a sync request and the service worker gets alerted when the network is present again and handles the sync." Local storage for the queue can be IndexedDB, which MDN describes as "a low-level API for client-side storage of significant amounts of structured data, including files/blobs."

**Say it to the interviewer.** "When the network is down, I save the mutation in IndexedDB and show it as pending. When the connection returns, I replay it. Each replay carries an idempotency key, so a retry cannot create a second order. Background Sync runs the replay in the service worker, but it is not available in every browser, so the queue must also work when the page replays it."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: replay can run in the service worker, without the page open. MDN's sync description above is the source.
- Cost: browser support is limited. MDN: "This feature is not Baseline because it does not work in some of the most widely-used browsers."
- Cost: a retry can repeat a side effect. AWS's Builders' Library says: "A timeout or failure doesn't necessarily mean that side effects haven't happened." Idempotency keys are the fix. Stripe: "When creating or updating an object, use an idempotency key."
- Replay in order is advice. NEEDS SOURCE.
- Conflict handling and showing a pending state are advice from the tip. NEEDS SOURCE.

**Likely follow-ups.**
1. *What is Background Sync?* MDN: "The Background Synchronization API allows web applications to defer server synchronization work to their service worker to handle at a later time, if the device is offline." Source: [MDN, Background Synchronization API](https://developer.mozilla.org/en-US/docs/Web/API/Background_Synchronization_API).
2. *Why do replays need an idempotency key?* Stripe: "When creating or updating an object, use an idempotency key." Stripe also says: "How you create unique keys is up to you, but we suggest using V4 UUIDs, or another random string with enough entropy to avoid collisions." Source: [Stripe, Idempotent requests](https://docs.stripe.com/api/idempotent_requests).
3. *Where should the queue live?* MDN: "IndexedDB is a low-level API for client-side storage of significant amounts of structured data, including files/blobs." Source: [MDN, IndexedDB API](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API).

**Sources**
- https://developer.mozilla.org/en-US/docs/Web/API/Background_Synchronization_API (opened; title "Background Synchronization API - Web APIs | MDN")
- https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API (opened; title "IndexedDB API - Web APIs | MDN")
- https://docs.stripe.com/api/idempotent_requests (opened; title "Idempotent requests | Stripe API Reference")
- https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/ (opened; title "Timeouts, retries, and backoff with jitter | AWS Builder Center"; quoted in the trade-offs)

---

## 17. Error Handling

**Plain explanation.** There are several kinds of failure: the network fails, the server returns an error status, the data fails validation, or the code has a bug. fetch treats only the first as a rejection. MDN's fetch guide says: "The promise returned by fetch() will reject on some errors, such as a network error or a bad scheme. However, if the server responds with an error like 404, then fetch() fulfills with a Response, so we have to check the status before we can read the response body."

**Say it to the interviewer.** "fetch rejects only when no response arrives, so I check response.ok and turn a bad status into a typed error. Rendering crashes are caught by an error boundary, which shows fallback UI in place of the part that crashed. Failures in async code do not reach an error boundary, so I handle them where the request is made."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: an error boundary keeps the rest of the page working. React: an error boundary "lets you display some fallback UI instead of the part that crashed".
- Cost: an error boundary does not catch everything. React lists what it does not catch: "Error boundaries do not catch errors for:" and includes "Asynchronous code (e.g. setTimeout or requestAnimationFrame callbacks)".
- Checking response.ok is the first check. MDN: "The ok read-only property of the Response interface contains a Boolean stating whether the response was successful (status in the range 200-299) or not."
- A typed error shape is advice from the tip. NEEDS SOURCE.
- Logging with a request ID is advice from the tip. NEEDS SOURCE.

**Likely follow-ups.**
1. *Does fetch reject on a 404?* No. MDN: "However, if the server responds with an error like 404, then fetch() fulfills with a Response, so we have to check the status before we can read the response body." Source: [MDN, Using the Fetch API](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch).
2. *What does response.ok check?* MDN: "The ok read-only property of the Response interface contains a Boolean stating whether the response was successful (status in the range 200-299) or not." Source: [MDN, Response: ok property](https://developer.mozilla.org/en-US/docs/Web/API/Response/ok).
3. *Will an error boundary catch a failed request?* React's list of what error boundaries do not catch includes: "Asynchronous code (e.g. setTimeout or requestAnimationFrame callbacks)". A failed fetch is handled where the promise is awaited, not by the boundary. Source: [React, Component reference](https://react.dev/reference/react/Component).

**Sources**
- https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch (opened; title "Using the Fetch API - Web APIs | MDN")
- https://developer.mozilla.org/en-US/docs/Web/API/Response/ok (opened; title "Response: ok property - Web APIs | MDN")
- https://react.dev/reference/react/Component (opened; title "Component - React"; the Error Boundary section)

---

## 18. Timeouts

**Plain explanation.** fetch does not give up on its own in a set time. The fix is an AbortSignal with a time limit. MDN: "The AbortSignal.timeout() static method returns an AbortSignal that will automatically abort after a specified time." MDN also says: "The signal aborts with a TimeoutError DOMException on timeout."

**Say it to the interviewer.** "Every request gets its own time limit with AbortSignal.timeout. If it fires, the UI shows that the request took too long, and the request is treated as a failure. Because a timeout does not prove the server did nothing, I only retry requests that are safe to repeat."

**Real-world example.** Amazon's Builders' Library article "Timeouts, retries, and backoff with jitter". It describes how Amazon uses timeouts, retries and backoff: "How Amazon uses timeouts, retries, and exponential backoff with jitter to handle transient failures". It also says: "In most cases, the client is going to give up on the call anyway, because it has its own timeouts." This is Amazon describing its own practice.

**Trade-offs.**
- Gain: the request ends on a known schedule. MDN: "The timeout is based on active rather than elapsed time", so time spent with the page suspended does not count.
- Cost: a timeout cannot be cancelled. MDN: "AbortSignal.timeout() does not provide a way to cancel its timeout."
- Cost: a timeout is not proof of failure. AWS: "A timeout or failure doesn't necessarily mean that side effects haven't happened."
- The claim that fetch has no default timeout is NEEDS SOURCE. The MDN fetch guide that was opened does not cover this, and no page was found that says it.
- Choosing a timeout per request type and surfacing "taking longer than usual" are advice from the tip. NEEDS SOURCE.

**Likely follow-ups.**
1. *What does AbortSignal.timeout return?* MDN: "The AbortSignal.timeout() static method returns an AbortSignal that will automatically abort after a specified time." Source: [MDN, AbortSignal: timeout() static method](https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/timeout).
2. *Can I cancel a timeout once it is set?* MDN: "AbortSignal.timeout() does not provide a way to cancel its timeout." Source: [MDN, AbortSignal: timeout() static method](https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/timeout).
3. *Can a timed-out request be retried safely?* AWS: "It's not always safe to retry." and "A timeout or failure doesn't necessarily mean that side effects haven't happened." Source: [AWS Builder Center, Timeouts, retries, and backoff with jitter](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/).

**Sources**
- https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/timeout (opened; title "AbortSignal: timeout() static method - Web APIs | MDN")
- https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/ (opened; title "Timeouts, retries, and backoff with jitter | AWS Builder Center")

---

## 19. API Contracts

**Plain explanation.** An API contract is a shared, machine-readable description of requests and responses. The OpenAPI Specification says it "defines a standard, language-agnostic interface to HTTP APIs which allows both humans and computers to discover and understand the capabilities of the service without access to source code". A contract can be checked by code, and the frontend can validate responses against it. Zod is a library for that: "Zod is a TypeScript-first validation library."

**Say it to the interviewer.** "We keep one contract as the source of truth, an OpenAPI document or a GraphQL schema. Typed clients come from it, and responses are checked at the boundary with Zod, so bad data fails early. Contract tests stop a backend change from breaking the UI without anyone noticing."

**Real-world example.** Stripe publishes OpenAPI specifications for its API. Its repository README says the repository holds them, and it links a changelog. The README is at https://raw.githubusercontent.com/stripe/openapi/master/README.md. The example is the repository itself, not an account of how Stripe uses the files internally.

**Trade-offs.**
- Gain: the contract is readable by people and by tools. OpenAPI: "defines a standard, language-agnostic interface to HTTP APIs which allows both humans and computers to discover and understand the capabilities of the service without access to source code".
- Gain: Zod can validate data at runtime. Its introduction says: "Using Zod, you can define schemas you can use to validate data, from a simple string to a complex nested object."
- Cost: a contract can drift from the real service. NEEDS SOURCE: the tip names this risk, and no opened page covers it.
- Generating typed clients from the schema is advice from the tip. NEEDS SOURCE.

**Likely follow-ups.**
1. *What is OpenAPI for?* The specification: "defines a standard, language-agnostic interface to HTTP APIs which allows both humans and computers to discover and understand the capabilities of the service without access to source code". Source: [OpenAPI Specification v3.2.1](https://spec.openapis.org/oas/latest.html).
2. *If the types are checked at build time, why validate at runtime?* Zod's introduction: "Using Zod, you can define schemas you can use to validate data, from a simple string to a complex nested object." Source: [Zod, Introduction](https://zod.dev/).
3. *What are contract tests?* Pact's introduction: "Contract tests assert that inter-application messages conform to a shared understanding that is documented in a contract." Source: [Pact Docs, Introduction](https://docs.pact.io/).

**Sources**
- https://spec.openapis.org/oas/latest.html (opened; title "OpenAPI Specification v3.2.1")
- https://zod.dev/ (opened; title "Intro | Zod")
- https://docs.pact.io/ (opened; title "Introduction | Pact Docs")
- https://raw.githubusercontent.com/stripe/openapi/master/README.md (opened; the README of stripe/openapi)

---

## 20. HTTP/2 and HTTP/3

**Plain explanation.** HTTP/2 sends many requests over one connection. RFC 9113 says: "Multiplexing of requests is achieved by having each HTTP request/response exchange associated with its own stream" (Section 5 of the RFC). HTTP/3 runs over QUIC, which avoids one kind of stall. RFC 9000 says: "One of the benefits of QUIC is avoidance of head-of-line blocking across multiple streams. When a packet loss occurs, only streams with data in that packet are blocked waiting for a retransmission to be received, while other streams can continue making progress."

**Say it to the interviewer.** "HTTP/2 lets many requests share one connection. HTTP/3 runs over QUIC, so one lost packet stalls only its own stream. Because the connection handles parallel requests, I stop splitting assets across several domains, which HTTP/2 makes unnecessary. The CDN usually switches the protocol on."

**Real-world example.** Meta's engineering post "How Facebook is bringing QUIC to billions". Meta writes: "Today, more than 75 percent of our internet traffic uses QUIC and HTTP/3 (we refer to QUIC and HTTP/3 together as QUIC)." It also says: "QUIC and HTTP/3 generally outperform TCP and HTTP/2, which in turn outperform TCP and HTTP/1.1." Source: [Engineering at Meta, How Facebook is bringing QUIC to billions](https://engineering.fb.com/2020/10/21/networking-traffic/how-facebook-is-bringing-quic-to-billions/).

**Trade-offs.**
- Gain: head-of-line blocking is reduced. The RFC 9000 sentence above is the source.
- Cost: domain sharding now hurts. MDN's glossary: "Multiple domains, however, is an anti-pattern, as DNS lookups slow initial load times." It adds: "HTTP2 supports unlimited concurrent requests making domain sharding an obsolete requirement when HTTP/2 is enabled."
- The claim that many small files are fine under HTTP/2 and HTTP/3 is NEEDS SOURCE.
- The claim that the change is made at the CDN with no frontend code changes is NEEDS SOURCE.

**Likely follow-ups.**
1. *What is head-of-line blocking?* RFC 9000: "One of the benefits of QUIC is avoidance of head-of-line blocking across multiple streams." The next sentence says only the streams in a lost packet wait. Source: [RFC 9000, QUIC: A UDP-Based Multiplexed and Secure Transport](https://www.rfc-editor.org/rfc/rfc9000.html).
2. *Why stop domain sharding?* MDN's glossary: "HTTP2 supports unlimited concurrent requests making domain sharding an obsolete requirement when HTTP/2 is enabled." Source: [MDN, Domain sharding (Glossary)](https://developer.mozilla.org/en-US/docs/Glossary/Domain_sharding).
3. *What happens if a server cannot serve HTTP/3?* RFC 9114 defines the error H3_VERSION_FALLBACK: "The requested operation cannot be served over HTTP/3. The peer should retry over HTTP/1.1." Source: [RFC 9114, HTTP/3](https://www.rfc-editor.org/rfc/rfc9114.html).

**Sources**
- https://www.rfc-editor.org/rfc/rfc9113.html (opened; title "RFC 9113: HTTP/2"; the multiplexing sentence is from Section 5)
- https://www.rfc-editor.org/rfc/rfc9000.html (opened; title "RFC 9000: QUIC: A UDP-Based Multiplexed and Secure Transport")
- https://www.rfc-editor.org/rfc/rfc9114.html (opened; title "RFC 9114: HTTP/3"; the H3_VERSION_FALLBACK error code)
- https://developer.mozilla.org/en-US/docs/Glossary/Domain_sharding (opened; title "Domain sharding - Glossary | MDN")
- https://engineering.fb.com/2020/10/21/networking-traffic/how-facebook-is-bringing-quic-to-billions/ (opened; title "How Facebook is bringing QUIC to billions - Engineering at Meta")

---

## Source gaps

- No web.dev page on HTTP/2 domain sharding was found (web.dev/articles/http2 returned HTTP 404). The MDN glossary page is used instead.
- github.com/facebook/dataloader returned HTTP 403. The README was read from the raw file.
- Background Sync: the tip says it "can trigger replays". MDN says the service worker "handles the sync" when the network returns. The tip wording is paraphrased, not quoted.
- Not verified: "fetch has no default timeout", the replay order for offline queues, GraphQL batching, the BFF cost and token claims, and the CORS "not server security" claim. All are tagged NEEDS SOURCE.
- Not verified: whether HTTP/2 and HTTP/3 need frontend code changes, and whether small files are fine. Both are tagged NEEDS SOURCE.
