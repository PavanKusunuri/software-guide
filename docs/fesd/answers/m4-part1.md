# Session 7: Networking topics 1–10

Status: drafted. WebFetch is not available in this session, so every source was opened with the web-fetch agent, as in S3 to S6. The agent returned verbatim quotes from each page, and the quotes below come from those reports. Where the agent removed backticks, emphasis or link markup, the source list says so. Where a tail summary from the fetch tool said NOT FOUND for text that the verbatim part of the page contained, the verbatim text was used. Unverified claims are tagged in the text.

Real-world examples: verified for topics 1, 3, 4, 7, 8 and 9. Topics 2, 5, 6 and 10 say "No public example verified yet." No extra search was run in this session, so only pages that were opened are used.

Sources that could not be reached: none. Every URL in this session returned HTTP 200. Gaps are listed in Source gaps.

---

## 1. REST vs GraphQL

**Plain explanation.** REST treats an API as resources. Roy Fielding's dissertation says: "The key abstraction of information in REST is a resource." It defines the term broadly: "Any information that can be named can be a resource:". GraphQL lets the client choose the fields it wants. Its Learn page describes queries as a way to "request exactly the data you need". GraphQL is served from one address: "GraphQL APIs are exposed at a single endpoint, typically ending with /graphql". So the choice is between resource URLs and one endpoint where the client picks the fields.

**Say it to the interviewer.** "REST gives each resource its own address, which suits URL-based caching. GraphQL sends one query to one endpoint and gets back the fields it asked for. I'd use GraphQL when many clients need different slices of nested data. For a small API with a few clients, REST is usually enough, and it is easier to cache."

**Real-world example.** Meta's engineering blog explains the mobile work behind GraphQL. It says: "Back in 2012, we began an effort to rebuild Facebook’s native mobile applications." It adds: "GraphQL was our opportunity to rethink mobile app data-fetching from the perspective of product designers and developers." Source: [Engineering at Meta, GraphQL: A data query language](https://engineering.fb.com/2015/09/14/core-data/graphql-a-data-query-language/).

**Trade-offs.**
- Gain: the client asks for exactly the fields it needs, as the GraphQL Learn page puts it: "request exactly the data you need".
- Cost: caching is harder. The Caching page says: "In GraphQL, there’s no URL-like primitive that provides this globally unique identifier for a given object." Defining a globally unique ID field "can facilitate various types of caching".
- Cost: query cost control. The Learn page lists "best practices for query limits, input validation, introspection control and more" under its security lesson. The specific depth or complexity rules are NEEDS SOURCE, because the best-practices page does not describe them.

**Likely follow-ups.**
1. *Why is caching harder with GraphQL?* The Caching page says: "In GraphQL, there’s no URL-like primitive that provides this globally unique identifier for a given object." Source: [GraphQL, Caching](https://graphql.org/learn/caching/).
2. *Does GraphQL use one address, or many as in REST?* The Serving over HTTP page says: "GraphQL APIs are exposed at a single endpoint, typically ending with /graphql". The backticks around /graphql were removed. Source: [GraphQL, Serving over HTTP](https://graphql.org/learn/serving-over-http/).
3. *How do you stop clients from sending expensive queries?* The Learn page names this as a lesson: "Protect your GraphQL API with best practices for query limits, input validation, introspection control and more." Source: [GraphQL, Learn](https://graphql.org/learn/). The lesson names the topic. It does not set out a depth or complexity rule.

**Sources**
- https://graphql.org/learn/ (opened; title "Learn | GraphQL"; "request exactly the data you need" is from the Lesson 3 blurb; the Lesson 12 blurb is quoted in follow-up 3; the wording "query language" was not found, so it is not used)
- https://graphql.org/learn/serving-over-http/ (opened; title "Serving over HTTP | GraphQL"; quoted from the Recap section, backticks removed)
- https://graphql.org/learn/caching/ (opened; title "Caching | GraphQL")
- https://graphql.org/learn/best-practices/ (opened; title "GraphQL Best Practices | GraphQL"; no depth or complexity sentence, so nothing quoted)
- https://engineering.fb.com/2015/09/14/core-data/graphql-a-data-query-language/ (opened; title "GraphQL: A data query language - Engineering at Meta")
- https://www.ics.uci.edu/~fielding/pubs/dissertation/rest_arch_style.htm (opened; title "Fielding Dissertation: CHAPTER 5: Representational State Transfer (REST)"; the definition is quoted up to its colon, where the first clause ends)

---

## 2. HTTP Caching

**Plain explanation.** The HTTP cache keeps a copy of a response and reuses it. MDN's caching guide says: "The HTTP cache stores a response associated with a request and reuses the stored response for subsequent requests." Cache-Control headers set the rules. MDN says: "The max-age=N response directive indicates that the response remains fresh until N seconds after the response is generated." For `no-cache`, MDN says: "no-cache allows caches to store a response but requires them to revalidate it before reuse." For `immutable`, it says: "The immutable response directive indicates that the response will not be updated while it's fresh." The `no-store` directive is different: "The no-store response directive indicates that any caches of any kind (private or shared) should not store this response."

**Say it to the interviewer.** "I give hashed build files a long `max-age` with `immutable`, because a new build gets new file names (NEEDS SOURCE: the reason for hashed file names is not in any opened page). HTML uses `no-cache`, so the browser checks for a new release before it reuses a copy. I use `no-store` for sensitive data. If a response depends on a request header, `Vary` makes the cache store each variant separately."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: a stored response is reused without asking the origin again. MDN: "The HTTP cache stores a response associated with a request and reuses the stored response for subsequent requests."
- Gain: `immutable` is safe for hashed files, because MDN says the response "will not be updated while it's fresh."
- Cost: a wrong directive serves stale data. MDN on `no-cache`: "If you want caches to always check for content updates while reusing stored content, no-cache is the directive to use."
- Cost: `Vary` splits the cache. MDN: "Including a Vary header ensures that responses are separately cached based on the headers listed in the Vary field."
- Cost: when to use `no-store` is advice from the tip. MDN says what `no-store` does, not when to use it, so the advice is NEEDS SOURCE.

**Likely follow-ups.**
1. *Does `no-cache` stop the browser from caching the response?* No. MDN says: "no-cache allows caches to store a response but requires them to revalidate it before reuse." Source: [MDN, Cache-Control header](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control).
2. *What does `no-store` do?* MDN says: "The no-store response directive indicates that any caches of any kind (private or shared) should not store this response." Source: [MDN, Cache-Control header](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control).
3. *What does `Vary` do?* MDN says: "Including a Vary header ensures that responses are separately cached based on the headers listed in the Vary field." Source: [MDN, Vary header](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Vary).

**Sources**
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching (opened; title "HTTP caching - HTTP | MDN"; about half the page read verbatim; the quote is from the verbatim part)
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control (opened; title "Cache-Control header - HTTP | MDN"; the quotes are from the verbatim text, where the fetch summary had said NOT FOUND)
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Vary (opened; title "Vary header - HTTP | MDN"; full page read)
- https://www.rfc-editor.org/rfc/rfc9111 (opened; title "RFC 9111: HTTP Caching | RFC Editor"; about 36% read verbatim; section 5.2 was not reached, so it is not cited)

---

## 3. ETags

**Plain explanation.** An ETag is a validator: a short tag that identifies one version of a resource. MDN says: "The HTTP ETag (entity tag) response header is an identifier for a specific version of a resource." The browser sends the tag back in `If-None-Match`. If the copy on the server has not changed, the server can answer without sending the body again. MDN's 304 page says a 304 "indicates that there is no need to retransmit the requested resources." The response "must not contain a body". The sentence goes on to list the headers the 200 response would have sent.

**Say it to the interviewer.** "The server sends an ETag with the response. The browser sends it back in `If-None-Match`. If nothing changed, the server answers 304 with no body, so the bytes are not sent again. The request still goes out, so for data that must always be checked, I combine the ETag with `no-cache`."

**Real-world example.** GitHub's REST API documentation covers conditional requests. It says: "Most endpoints return an etag header, and many endpoints return a last-modified header." It also says: "If the response has not changed, you will receive a 304 Not Modified response." And: "A conditional request only saves you time and rate limit if the endpoint returns 304 Not Modified." Source: [GitHub Docs, Best practices for using the REST API](https://docs.github.com/en/rest/using-the-rest-api/best-practices-for-using-the-rest-api). This is GitHub's own public API documentation.

**Trade-offs.**
- Gain: an unchanged resource needs no body. GitHub: "A conditional request only saves you time and rate limit if the endpoint returns 304 Not Modified."
- Cost: a strong validator can be expensive to make. MDN: "Strong validators are ideal for comparisons but can be very difficult to generate efficiently."
- Cost: the request is still made. For data that must stay checked, MDN says: "If you want caches to always check for content updates while reusing stored content, no-cache is the directive to use."

**Likely follow-ups.**
1. *How is an ETag different from Last-Modified?* The Last-Modified page says the header "contains a date and time when the origin server believes the resource was last modified." The ETag page says it "is an identifier for a specific version of a resource." Sources: [MDN, Last-Modified header](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Last-Modified) and [MDN, ETag header](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/ETag).
2. *What does the server send when the copy has not changed?* MDN's 304 page says a 304 "indicates that there is no need to retransmit the requested resources." Source: [MDN, 304 Not Modified](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/304).
3. *What is the difference between weak and strong ETags?* The ETag page says: "Weak ETags are easy to generate, but are far less useful for comparisons." It also says: "Strong validators are ideal for comparisons but can be very difficult to generate efficiently." Source: [MDN, ETag header](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/ETag).

**Sources**
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/ETag (opened; title "ETag header - HTTP | MDN"; the weak and strong sentences are from the verbatim text)
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/If-None-Match (opened; title "If-None-Match header - HTTP | MDN"; opened, not quoted: the sentence about the 304 is longer than the agent's quote)
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/304 (opened; title "304 Not Modified - HTTP | MDN"; the "no need to retransmit" and "must not contain a body" text is from the verbatim part)
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Last-Modified (opened; title "Last-Modified header - HTTP | MDN")
- https://docs.github.com/en/rest/using-the-rest-api/best-practices-for-using-the-rest-api (opened; title "Best practices for using the REST API"; the three sentences are from the "Use conditional requests" section)
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control (opened in this session for topic 2; the `no-cache` sentence is used here)

---

## 4. Pagination

**Plain explanation.** Pagination splits a long list into pages. Offset pagination asks for a page by its position, while cursor pagination passes a marker for the last item the client has seen. Stripe says: "Stripe’s list API methods use cursor-based pagination through the starting_after and ending_before parameters." Stripe's response also says whether more items exist: "Whether or not there are more elements available after this set." For offset, PostgreSQL says: "The rows skipped by an OFFSET clause still have to be computed inside the server; therefore a large OFFSET might be inefficient."

**Say it to the interviewer.** "For a feed, I use cursor pagination. The client sends the cursor of the last item it has, and the server returns the items after it. Offset is simpler, but on a big table the server still computes every row it skips. I return a `nextCursor`, and I keep the page size bounded."

**Real-world example.** Stripe's public API documentation describes its list endpoints: "Stripe’s list API methods use cursor-based pagination through the starting_after and ending_before parameters." Source: [Stripe Docs, Pagination](https://docs.stripe.com/api/pagination). This is Stripe's own production API, described in its official docs.

**Trade-offs.**
- Gain: the client can stop when told there is nothing more. Stripe describes the flag as: "Whether or not there are more elements available after this set."
- Gain: page size is set by the client, within limits. GitHub: "If an endpoint supports the per_page query parameter, you can control how many results are returned on a page." And: "For most endpoints, the maximum value of per_page is 100."
- Cost: offset paging can repeat or skip items when rows change between requests, and cursors avoid that. This is the tip's claim and is NEEDS SOURCE.
- Cost: a cursor does not allow a jump to page N. This is NEEDS SOURCE, because no page opened here says it.

**Likely follow-ups.**
1. *Why is offset paging slow on large tables?* PostgreSQL says: "The rows skipped by an OFFSET clause still have to be computed inside the server; therefore a large OFFSET might be inefficient." Source: [PostgreSQL, 7.6. LIMIT and OFFSET](https://www.postgresql.org/docs/current/queries-limit.html).
2. *How does a client find the next page?* GitHub says: "You can use the link header from the response to request additional pages of data." Source: [GitHub Docs, Using pagination in the REST API](https://docs.github.com/en/rest/using-the-rest-api/using-pagination-in-the-rest-api).
3. *What does a cursor API look like?* Stripe documents the page size: "This specifies a limit on the number of objects to return, ranging between 1 and 100." Source: [Stripe Docs, Pagination](https://docs.stripe.com/api/pagination).

**Sources**
- https://docs.stripe.com/api/pagination (opened; title "Pagination"; the cursor, has_more and limit sentences are from the verbatim text)
- https://docs.github.com/en/rest/using-the-rest-api/using-pagination-in-the-rest-api (opened; title "Using pagination in the REST API"; the Link header and per_page sentences are quoted with backticks removed)
- https://www.postgresql.org/docs/current/queries-limit.html (opened; title "7.6. LIMIT and OFFSET"; served under the "current" path, which showed the PostgreSQL 19 docs; the sentence is quoted in full, joined at its semicolon as the page has it)

---

## 5. Infinite Scroll

**Plain explanation.** Infinite scroll loads the next items when the user gets near the end of a list. The usual tool is IntersectionObserver. MDN says the callback is "executed whenever a particular element enters or exits an intersection with another element (or the viewport)". The callback runs on the main thread: "Be aware that your callback is executed on the main thread." Scroll position is restored through history: scrollRestoration "allows web applications to explicitly set default scroll restoration behavior on history navigation".

**Say it to the interviewer.** "I put a sentinel element at the end of the list and watch it with IntersectionObserver. When the sentinel comes into view, I request the next page with the cursor from the last page. I also show a 'Load more' button, which helps keyboard users (NEEDS SOURCE: the accessibility reason is not from an opened page). When the user goes back, I restore the scroll position."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: loading happens without a click. The callback runs as the element enters or exits the viewport, per MDN.
- Cost: the callback runs on the main thread, so heavy work in it slows scrolling. MDN: "Be aware that your callback is executed on the main thread."
- Cost: a user who reaches the footer may never get there if the list keeps loading. The tip's footer escape is NEEDS SOURCE.
- Cost: long lists need virtualization to stay fast. This is the tip's advice and is NEEDS SOURCE.

**Likely follow-ups.**
1. *How does the code know the sentinel is visible?* MDN says the callback is "executed whenever a particular element enters or exits an intersection with another element (or the viewport)". Source: [MDN, Intersection Observer API](https://developer.mozilla.org/en-US/docs/Web/API/Intersection_Observer_API).
2. *Does the observer callback run off the main thread?* No. MDN says: "Be aware that your callback is executed on the main thread." Source: [MDN, Intersection Observer API](https://developer.mozilla.org/en-US/docs/Web/API/Intersection_Observer_API).
3. *How do I keep the scroll position when the user goes back?* MDN says scrollRestoration "allows web applications to explicitly set default scroll restoration behavior on history navigation". With the value "manual", MDN says: "The location on the page is not restored. The user will have to scroll to the location manually." Source: [MDN, History: scrollRestoration property](https://developer.mozilla.org/en-US/docs/Web/API/History/scrollRestoration).

**Sources**
- https://developer.mozilla.org/en-US/docs/Web/API/Intersection_Observer_API (opened; title "Intersection Observer API - Web APIs | MDN"; read to about 39,917 of 55,113 characters verbatim; the "asynchronously" wording for the callback was not found in that part, so it is not used)
- https://developer.mozilla.org/en-US/docs/Web/API/History/scrollRestoration (opened; title "History: scrollRestoration property - Web APIs | MDN"; full page read)

---

## 6. Polling

**Plain explanation.** Polling asks the server for updates on a timer. The Page Visibility API tells the page when it is hidden. MDN says: "Returns true if the page is in a state considered to be hidden to the user, and false otherwise." The browser also sends a visibilitychange event: "Fired when the content of a tab has become visible or has been hidden." Timers in background tabs may be slowed, which is NEEDS SOURCE for the exact wording, because the sentence was not checked verbatim on the Page Visibility page.

**Say it to the interviewer.** "I poll on an interval. I listen for visibilitychange and pause polling when the tab is hidden, then fetch right away when it becomes visible again. I poll with backoff when nothing changes (NEEDS SOURCE: no opened page covers backoff for polling). If updates are frequent, I move to a push channel."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: polling needs only ordinary request endpoints and no open connection (NEEDS SOURCE: no opened page makes this point).
- Cost: a timer can run more often than planned. MDN's setInterval page says: "Browsers may enforce even more stringent minimum values for the interval under some circumstances." The sentence continues, and it is quoted here as a fragment.
- Cost: updates can be late by up to one interval. This follows from how polling works and does not need a source.

**Likely follow-ups.**
1. *How do I know when the tab is hidden?* MDN says the page is hidden when it is "considered to be hidden to the user". Source: [MDN, Page Visibility API](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API).
2. *Can the browser change my polling interval?* MDN's setInterval page says: "Browsers may enforce even more stringent minimum values for the interval under some circumstances." Source: [MDN, Window: setInterval() method](https://developer.mozilla.org/en-US/docs/Web/API/Window/setInterval).
3. *What if the server must push updates instead?* MDN says: "This is a one-way connection, so you can't send events from a client to a server." That describes server-to-browser push. Source: [MDN, Using server-sent events](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events).

**Sources**
- https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API (opened; title "Page Visibility API - Web APIs | MDN"; full page read; the visibilitychange event sentence is from the Events section)
- https://developer.mozilla.org/en-US/docs/Web/API/Window/setInterval (opened; title "Window: setInterval() method - Web APIs | MDN"; full page read; no background-tab sentence on this page)
- https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events (opened; title "Using server-sent events - Web APIs | MDN")

---

## 7. WebSockets

**Plain explanation.** A WebSocket is a connection that stays open, so either side can send at any time. RFC 6455 says: "This is a two-way communication channel where each side can, independently from the other, send data at will." The browser's WebSocket object covers the API: "The WebSocket object provides the API for creating and managing a WebSocket connection to a server, as well as for sending and receiving data on the connection."

**Say it to the interviewer.** "For live, two-way traffic such as chat or shared editing, I use WebSocket. The connection stays open, so each side can send without a new request. Figma uses this pattern for its editor. I plan for drops, since a connection can close, and the client needs to reconnect."

**Real-world example.** Figma's engineering blog describes its multiplayer design: "We use a client/server architecture where Figma clients are web pages that talk with a cluster of servers over WebSockets." It adds: "From that point on, updates to that document in both directions are synced over the WebSocket connection." Source: [Figma Blog, How Figma’s multiplayer technology works](https://www.figma.com/blog/how-figmas-multiplayer-technology-works/). The post is dated October 16, 2019, so it describes Figma's design at that time.

**Trade-offs.**
- Gain: two-way traffic on one connection. RFC 6455 gives the protocol definition quoted above.
- Cost: the connection can drop, so the client needs reconnect logic. The backoff and resume details are NEEDS SOURCE, and so are heartbeat (Ping and Pong) details, because RFC 6455 section 5.5 was not read verbatim.
- Cost: a load balancer has to handle long-lived connections. The tip's point about sticky or stateless design is NEEDS SOURCE.

**Likely follow-ups.**
1. *Is a WebSocket really two-way?* RFC 6455 says: "This is a two-way communication channel where each side can, independently from the other, send data at will." Source: [RFC 6455, The WebSocket Protocol](https://www.rfc-editor.org/rfc/rfc6455).
2. *How is a WebSocket different from SSE?* MDN says of SSE: "This is a one-way connection, so you can't send events from a client to a server." Source: [MDN, Using server-sent events](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events).
3. *What does the browser's WebSocket API cover?* MDN says: "The WebSocket object provides the API for creating and managing a WebSocket connection to a server, as well as for sending and receiving data on the connection." Source: [MDN, WebSocket](https://developer.mozilla.org/en-US/docs/Web/API/WebSocket).

**Sources**
- https://developer.mozilla.org/en-US/docs/Web/API/WebSocket (opened; title "WebSocket - Web APIs | MDN"; the word "two-way" was not on the page, so that claim is sourced to RFC 6455; the sentence used is quoted in full)
- https://www.rfc-editor.org/rfc/rfc6455 (opened; title "RFC 6455: The WebSocket Protocol | RFC Editor"; read to about 79,906 of 184,570 characters; section 1.2 quoted; section 5.5 was not read)
- https://www.figma.com/blog/how-figmas-multiplayer-technology-works/ (opened; title "How Figma’s multiplayer technology works | Figma Blog")
- https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events (opened in this session; cross-reference in follow-up 2)

---

## 8. Server-Sent Events

**Plain explanation.** Server-sent events (SSE) is a stream from the server to the browser over plain HTTP. MDN says: "This is a one-way connection, so you can't send events from a client to a server." The browser reads the stream with `EventSource`. If the connection closes, MDN says: "By default, if the connection between the client and server closes, the connection is restarted." The HTML standard defines the `Last-Event-ID` header: "The Last-Event-ID HTTP request header reports an EventSource object's last event ID string to the server when the user agent is to reestablish the connection."

**Say it to the interviewer.** "For one-way updates such as notifications or streamed text, I use SSE. It runs over plain HTTP, and the browser reconnects by itself. Each event can carry an ID, and the browser sends the last one back when it reconnects, so the stream can resume. Because it is one-way, I use WebSocket when the client must send often."

**Real-world example.** Wikimedia documents its public EventStreams service as built on SSE: "EventStreams is a web service that exposes continuous streams of structured event data. It does so over HTTP using chunked transfer encoding following the Server-Sent Events protocol (SSE)." Source: [Wikitech, EventStreams HTTP Service](https://wikitech.wikimedia.org/wiki/Event_Platform/EventStreams). This is the organisation's own documentation of a production service.

**Trade-offs.**
- Gain: plain HTTP, and the browser reconnects after a drop. MDN: "By default, if the connection between the client and server closes, the connection is restarted."
- Gain: a client can resume from the last event. The HTML standard describes the `Last-Event-ID` header quoted above.
- Cost: the stream is one-way. MDN: "This is a one-way connection, so you can't send events from a client to a server."
- Cost: browsers limit open connections on HTTP/1.1. MDN says: "When not used over HTTP/2, SSE suffers from a limitation to the maximum number of open connections". The number of connections is NEEDS SOURCE, because the page's sentence was not read in full.

**Likely follow-ups.**
1. *What happens when the connection drops?* MDN says: "By default, if the connection between the client and server closes, the connection is restarted." Source: [MDN, Using server-sent events](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events).
2. *How does the client resume where it left off?* The HTML standard says: "The Last-Event-ID HTTP request header reports an EventSource object's last event ID string to the server when the user agent is to reestablish the connection." Source: [WHATWG HTML Standard, Server-sent events](https://html.spec.whatwg.org/multipage/server-sent-events.html).
3. *Why does HTTP/1.1 limit SSE?* MDN says: "When not used over HTTP/2, SSE suffers from a limitation to the maximum number of open connections". The sentence continues, and it is quoted as a fragment. Source: [MDN, Using server-sent events](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events).

**Sources**
- https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events (opened; title "Using server-sent events - Web APIs | MDN"; the Last-Event-ID request header is not on this page, so the header is sourced to the HTML standard)
- https://developer.mozilla.org/en-US/docs/Web/API/EventSource (opened; title "EventSource - Web APIs | MDN"; the reconnect sentence is not on this page, so it is sourced to the Using SSE page)
- https://html.spec.whatwg.org/multipage/server-sent-events.html (opened; title "HTML Standard"; section 9.2.4 "The Last-Event-ID header"; the defining sentence is quoted in full as the verbatim report gave it, with code formatting removed)
- https://wikitech.wikimedia.org/wiki/Event_Platform/EventStreams (opened; title "Event Platform/EventStreams HTTP Service - Wikitech"; the two sentences are quoted in full and in order)

---

## 9. Retries and Backoff

**Plain explanation.** A retry sends a failed request again after a wait. MDN says the 429 status means: "The HTTP 429 Too Many Requests client error response status code indicates the client has sent too many requests in a given amount of time." The Retry-After header tells the client how long to wait: "The HTTP Retry-After response header indicates how long the user agent should wait before making a follow-up request." Retries should avoid methods whose repeat changes things. MDN's methods page says the table categorises methods by "safety, cacheability, and idempotency". The use of exponential backoff with random jitter is NEEDS SOURCE, because no opened page covers the term.

**Say it to the interviewer.** "I retry errors that might pass, such as network failures and 429. For a 429 I wait as long as Retry-After says. I cap the number of attempts. I don't retry a POST by default, because MDN says POST is the method "often causing a change in state or side effects on the server"."

**Real-world example.** Google's SRE book describes client-side throttling with a retry budget: "First, we implement a per-request retry budget of up to three attempts." It also says: "A request will only be retried as long as this ratio is below 10%." The ratio is defined earlier on the page. Source: [Google SRE, Handling Overload](https://sre.google/sre-book/handling-overload/). This is an engineering book from Google describing its practice, not a single app.

**Trade-offs.**
- Gain: transient failures can recover without the user doing anything. MDN on 429: "In a 429 Too Many Requests response, this indicates how long to wait before making a new request."
- Cost: retries add load and can make an overload worse. The SRE book caps retries with a budget, as quoted above.
- Cost: retrying a non-idempotent request can repeat its effect. Idempotency keys are the tip's fix, and they are NEEDS SOURCE.
- Cost: jitter and exponential growth are the tip's advice, and the AWS article that covers them could not be read, so they are NEEDS SOURCE.

**Likely follow-ups.**
1. *What does `Retry-After` tell the client?* MDN says: "The HTTP Retry-After response header indicates how long the user agent should wait before making a follow-up request." Source: [MDN, Retry-After header](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Retry-After).
2. *Which requests are safe to repeat?* Requests that are idempotent: sending them twice has the same intended effect as sending them once. MDN says: "All safe methods are idempotent, as well as PUT and DELETE. The POST and PATCH methods are not guaranteed to be idempotent." It adds: "A client can safely retry a request that uses an idempotent method". Source: [MDN, Idempotent](https://developer.mozilla.org/en-US/docs/Glossary/Idempotent).
3. *How many retries does Google's SRE guidance allow?* The page says: "First, we implement a per-request retry budget of up to three attempts." Source: [Google SRE, Handling Overload](https://sre.google/sre-book/handling-overload/).

**Sources**
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/429 (opened; title "429 Too Many Requests - HTTP | MDN")
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Retry-After (opened; title "Retry-After header - HTTP | MDN")
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods (opened; title "HTTP request methods - HTTP | MDN"; the idempotent definition is not on this page)
- https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/ (opened; title "Exponential Backoff and Jitter | AWS Architecture Blog"; the article body was not retrieved, so nothing is quoted)
- https://sre.google/sre-book/handling-overload/ (opened; title "Google SRE: Load Balancing with Client Side Throttling"; H1 "Handling Overload"; the term "exponential backoff" is not on this page)
- https://developer.mozilla.org/en-US/docs/Glossary/Idempotent (opened; title "Idempotent - Glossary | MDN")

---

## 10. Request Deduping

**Plain explanation.** Request deduping merges identical requests that are in flight at the same time, so one network request answers every caller. SWR's API page describes the option as: "dedupingInterval = 2000: dedupe requests with the same key in this time span in milliseconds". The key is what makes two requests the same. The window is the time span in milliseconds.

**Say it to the interviewer.** "Several components can ask for the same data. A query library keyed by the request makes one call and shares the result. For my own fetch calls, I keep a map of in-flight requests keyed by URL, so a second caller gets the same promise (NEEDS SOURCE: the map pattern is not in any opened page)."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: fewer duplicate requests. SWR dedupes "requests with the same key", so one request serves every component that shares the key.
- Cost: the key decides what counts as the same request. A key that leaves out a parameter can return the wrong data (NEEDS SOURCE: no opened page covers this failure).
- Cost: TanStack Query dedupes by key, as the tip says, but the TanStack Important Defaults page does not use the word. The claim is NEEDS SOURCE.

**Likely follow-ups.**
1. *What counts as the same request?* SWR says: "dedupe requests with the same key in this time span in milliseconds". Source: [SWR, API](https://swr.vercel.app/docs/api).
2. *How long does a dedupe window last?* SWR gives the default as "dedupingInterval = 2000", in milliseconds. Source: [SWR, API](https://swr.vercel.app/docs/api).
3. *Does Apollo dedupe by default?* Yes, unless you turn it off with the `queryDeduplication` option. Apollo says: "If false, Apollo Client sends every created query to the server, even if a completely identical query (identical in terms of query string, variable values, and operationName) is already in flight." Source: [Apollo Client, ApolloClient](https://www.apollographql.com/docs/react/api/core/ApolloClient).

**Sources**
- https://swr.vercel.app/docs/api (opened; title "API"; no H1 on the page; the dedupingInterval line is quoted with code formatting and the list bullet removed)
- https://www.apollographql.com/docs/react/api/core/ApolloClient (opened; H1 "class ApolloClient"; only the opening clause of the queryDeduplication sentence is quoted; the sentence continues and was not read verbatim)
- https://tanstack.com/query/latest/docs/framework/react/guides/important-defaults (opened; H1 "Important Defaults"; no "dedupe", "deduplicate" or "deduplication" text found, so nothing is quoted)

---

## Source gaps

- **RFC 9111** (https://www.rfc-editor.org/rfc/rfc9111): about 36% read verbatim. Section 5.2 was not reached, so the file does not cite it for any claim.
- **MDN Caching guide** (https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching): about half read verbatim. The cited sentence is in the verbatim part.
- **MDN HTTP request methods** (https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods): the idempotent definition is not on the page, and the linked glossary page was not fetched.
- **GraphQL Learn** (https://graphql.org/learn/): about 78% read verbatim. The wording "query language" was not in the verbatim part, so it is not used.
- **GraphQL Best Practices** (https://graphql.org/learn/best-practices/): no sentence on depth or complexity limits.
- **MDN Intersection Observer API**: read to about 39,917 of 55,113 characters. The word "asynchronously" for the callback was not found in the verbatim part. The main-thread sentence is verified.
- **MDN Page Visibility API**: the agent's cross-reference about timer throttling in background tabs was not checked verbatim on this page, so it is not quoted.
- **MDN setInterval**: no sentence on background or inactive tabs.
- **MDN Using server-sent events**: the Last-Event-ID request header is not on the page. The HTTP/1.1 connection-limit sentence is only partly quoted, and the number of connections is not in a verbatim sentence.
- **MDN EventSource**: the reconnect sentence is not on this page. The reconnect sentence is sourced to the Using SSE page.
- **RFC 6455**: read to about 79,906 of 184,570 characters. Section 1.2 was read. Section 5.5 (Ping and Pong) was not read verbatim.
- **MDN WebSocket**: the word "two-way" is not on the page. The two-way claim is sourced to RFC 6455.
- **AWS Architecture Blog, Exponential Backoff and Jitter**: the article body was not retrieved. Nothing is quoted from it.
- **Google SRE, Handling Overload**: the phrase "exponential backoff" is not on the page. Only the retry-budget sentences are quoted.
- **TanStack Query, Important Defaults**: no word for deduplication is on the page.
- **Apollo Client, ApolloClient**: the queryDeduplication sentence is longer than what was read. Only the opening clause is quoted. The default is not stated in the quote.
- **Tail summaries**: for the MDN Cache-Control, ETag, If-None-Match, 304, HTTP request methods and Intersection Observer pages, the fetch tool's summary said NOT FOUND for text the verbatim part contained. The verbatim text was used, and the summary was not.
- **Unreachable hosts**: none. All requested pages returned HTTP 200.
- **Hosts not used**: lodash.com, developer.chrome.com, webpack.js.org and medium.com.

## NEEDS SOURCE count

The count is the grep result for the marker over the whole file. The grep returns 23 matching lines. One of those is the heading of this section, so 22 lines are unverified claims or gaps in the topic text. By topic: 1 has 1, 2 has 2, 3 has 0, 4 has 2, 5 has 3, 6 has 3, 7 has 2, 8 has 1, 9 has 4 and 10 has 4. That totals 22.
