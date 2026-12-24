/* Longer explanations, lesson id -> { q: one per follow-up question, t: one per term }, in the same order as the lesson. */
export default {
  'vertical-horizontal': {
    q: [
      "Example: a database at 80% CPU on 8 cores. Moving to 32 cores takes one short restart and no code change, while sharding takes months. Do the simple thing first and use the time you gain to plan the harder one.",
      "Test it by running two copies behind a load balancer and switching one off. Do users stay logged in, and are their uploads still there? Also look for scheduled jobs, which now run twice, and for in-memory counters such as rate limits.",
      "Example: the peak is 3,000 requests per second and one instance handles 400 at an acceptable p95. That is 8 instances, plus 2 so that you can lose one during a deployment. Measure again after big releases, because the 400 changes.",
    ],
    t: [
      "To find them, point at each box in your diagram and ask what happens if it disappears. Common hidden ones are the load balancer, a single NAT gateway and the DNS provider.",
      "Always name the peak and not the daily average: 10 million requests a day is about 115 per second on average, but often three to five times that in the evening.",
      "Because every copy is identical, any of them can answer the next click, and one can be added or removed at any time without a user noticing.",
    ],
  },
  'load-balancer': {
    q: [
      "Example: most requests take 20 ms, but report downloads take 20 s. Round robin keeps handing new work to a server that is already stuck with five reports. Least connections notices and sends it elsewhere. Also weight servers by size if they are not identical.",
      "With a floating IP, the standby takes over the address within seconds when it stops hearing heartbeats. Cloud load balancers do this for you across several zones, so in an interview say that you would use a managed one and explain what it does behind the scenes.",
      "Example: during a sale you add ten servers, but existing users stay pinned to the old three, which remain overloaded. When one of those dies, its users are logged out. They are acceptable as a temporary step for an old app, or for protocols that need several requests on one server.",
    ],
    t: [
      "L4 sees only addresses and ports, so it is very fast and works for any protocol. L7 reads the request, so it can route `/api` and `/images` to different services.",
      "It hides a design problem, because the server is keeping something in memory. If that server is replaced, everything it remembered about those users is lost.",
      "Certificates then live in one place, and the load balancer can read the URL. Where rules demand it, traffic is encrypted again between the load balancer and the servers.",
    ],
  },
  'multiple-servers': {
    q: [
      "A typical report is 'I am logged out at random': the login lives in the memory of server A, and every second request lands on B. The cures are sessions in Redis, uploads in object storage, shared caches, and one scheduler rather than one per server.",
      "Example: four instances each send the daily email, so customers get four. A lock with the *date* in its key (`report:2026-05-01`) lets only the first one continue. Still make the job idempotent, because the lock holder can crash halfway and the job will run again.",
      "The steps are: start the new instance, wait until its readiness check passes, send it traffic, stop sending new requests to an old one, let it finish, then stop it. Old and new run side by side for a while, so database changes must work with both.",
    ],
    t: [
      "The cookie holds only a random id, and the data sits in Redis or a database. Deleting that record logs the user out immediately, which is its big advantage over a token.",
      "Anyone can read its content, because it is signed and not encrypted. Keep its life short, around 15 minutes, and use a refresh token to get the next one.",
      "Written by Heroku engineers in 2011, it is still a useful checklist: could you start this app on a fresh machine with only environment variables and get the same behaviour?",
    ],
  },
  'auto-scaling': {
    q: [
      "Example: a worker that waits for an external API uses 5% CPU while 50,000 messages pile up, so scaling on CPU does nothing. Scaling on messages per worker reacts at once. A good metric falls when you add instances; if it does not, the bottleneck is somewhere else.",
      "Add up the delays: a minute for the metric, a minute to decide, two minutes to boot and warm up. A push notification to a million people peaks in 30 seconds. So schedule extra capacity before known events, and use caching or a queue to survive the first minutes.",
      "Flapping looks like this: 80% CPU, add two servers, 35%, remove two, 80% again. Adding quickly and removing slowly breaks the cycle, for example out after one minute and in after fifteen. A higher minimum number of instances is also a perfectly good fix.",
    ],
    t: [
      "It works like a thermostat: at 90% CPU with four servers and a target of 60%, it calculates that six are needed. This is the best default policy to start with.",
      "Without it, the policy looks at the metric before the last change has had any effect, and adds servers again and again. Typical values are one to five minutes.",
      "If traffic arrives too early, the new server is slow, looks unhealthy and may be killed. Slow start on the load balancer raises its share of requests gradually.",
    ],
  },
  cdn: {
    q: [
      "Split the page instead of giving up. The product description is the same for everyone and can be cached for an hour, while the basket icon is loaded separately. For news or scores even a TTL of one or two seconds helps, because the origin then sees one request per second per edge, whatever the traffic.",
      "With `app.9f3c2.js` a new version has a new name, so no cache can hold an old one, and you can cache it for a year. Only the HTML that names the files needs a short life. A purge does not reach copies already in people's browsers, which is why it is only the second choice.",
      "Without it, a popular file that expires is requested by 300 edge locations at the same time, so your server gets 300 requests. With a shield they all ask one middle cache, which asks you once. It costs a little extra latency on a miss.",
    ],
    t: [
      "Protect it so that nobody can reach it directly, for example by allowing only the CDN's requests. Otherwise attackers can go around the CDN and hit your server at full strength.",
      "Long for files whose name changes with their content, short for pages that change. It is set with `Cache-Control: max-age` for browsers and `s-maxage` for shared caches.",
      "Useful in emergencies, such as a wrong price or a legal request. With surrogate keys you can purge everything related to product 7 in one call, wherever it appears.",
    ],
  },
  'redis-cache': {
    q: [
      "With cache-aside, a product that nobody views never uses memory, but the first visitor after a change waits for the database. With write-through that first read is fast too. Many systems combine them: write to the database, delete the key, and let the next read fill it.",
      "The arithmetic is the danger: at a 95% hit rate the database normally sees 5% of the reads, so losing the cache means twenty times the load. Keep the cache timeout near 50–100 ms so requests do not hang, and test this failure in staging before it happens for real.",
      "Ask the business how wrong the value may be: a like count can be five minutes old, a stock level only a few seconds, a permission hardly at all. Then write `300 + random(0, 60)`, so that a thousand keys filled together do not all expire in the same second.",
    ],
    t: [
      "Going from 90% to 95% sounds small but halves the database load. Watch it on a dashboard, because a sudden fall usually means a changed key or a shorter TTL.",
      "In Redis you choose this with `maxmemory-policy`. The default, `noeviction`, refuses writes when memory is full, which surprises teams who use Redis purely as a cache.",
      "It hurts most when the query is slow, as each waiting request starts the same expensive work. Let one request rebuild the value and give the others the old one.",
    ],
  },
  'rate-limiting': {
    q: [
      "Example: the gateway stops anyone above 1,000 requests a minute, which removes crude abuse cheaply. The login service adds its own rule of five attempts per account, because only it knows what an account is. Decide beforehand what happens if Redis is down: usually let traffic through, except for logins.",
      "A good answer looks like `429`, `Retry-After: 30`, and a short JSON message naming the limit. Clients should wait that long plus a little random time. If you return 500 instead, monitoring raises false alarms and many clients retry immediately, which makes things worse.",
      "If each of ten servers counts alone, the real limit is ten times what you intended. With one shared counter, the check and the increase must happen in a single step, or two servers can both read 99 and both allow number 100. That is why a Lua script is used.",
    ],
    t: [
      "The client did nothing invalid, so the same request will work later. Send `Retry-After` with it, and do not count these responses as errors in your own reliability numbers.",
      "Real users are bursty: opening an app fires twenty requests at once and then nothing. A good limiter allows this while still holding the average, as a token bucket does.",
      "Choose rejecting for public APIs, where a quick clear answer is best, and delaying for background jobs, where nobody is waiting and finishing later is perfectly fine.",
    ],
  },
  queues: {
    q: [
      "Follow the worst case: a worker charges the card and crashes before confirming the message. The queue delivers it again and the customer pays twice. Store processed message ids in a table with a unique key, in the same transaction as the work, or pass the id to the payment provider.",
      "Example: five attempts after 1, 2, 4, 8 and 16 seconds. If all fail, the message is probably broken and not unlucky, so move it aside where it no longer blocks others. Alert when that queue is not empty, fix the bug, and send the messages back.",
      "Watch the age of the oldest message, and not only the number waiting. Adding workers helps if the work is slow in the worker itself. If they are all waiting for the same database, more workers make it worse, so look at processing time first.",
    ],
    t: [
      "The trick is to describe the target state and not the change: 'set balance to 90' can run twice safely, while 'subtract 10' cannot unless you remember what was already done.",
      "It is a hospital for messages and not a bin. Without an alarm and somebody responsible, orders or emails sit there for weeks before a customer complains.",
      "If producers create 1,000 jobs a second and workers finish 800, no queue is big enough. Slow the producers down, reject work, or add capacity before memory runs out.",
    ],
  },
  indexes: {
    q: [
      "A table with eight indexes needs nine writes for every insert, each in a different place on disk. Look at your most frequent and slowest queries, index for those, and check every few months which indexes are never used. An unused one costs you on every write and gives nothing back.",
      "Think of a phone book sorted by surname, then first name. Finding 'Sharma' is easy, and so is 'Sharma, Asha', but finding everybody called Asha means reading the whole book. Put columns compared with `=` first and the range or sort column last.",
      "Do not stop at 'an index is used'. If the plan reads 400,000 entries to return 20, the index is the wrong one. Compare rows examined with rows returned. PostgreSQL shows unused indexes in `pg_stat_user_indexes`, where `idx_scan` stays at zero.",
    ],
    t: [
      "Three or four levels are enough for hundreds of millions of rows, so a lookup is a handful of page reads. Because it is sorted, it also serves ranges and `ORDER BY`.",
      "Searching for one email out of a million is ideal. Searching for `status = 'done'`, which matches 90% of rows, is not, and the database will rightly read the whole table.",
      "This saves a jump to the table for every match, which is often most of the time. The price is a larger index and slower writes, so do it for hot queries only.",
    ],
  },
  'connection-pooling': {
    q: [
      "Opening one PostgreSQL connection costs network handshakes, a login and a new process of several megabytes, around 20–50 ms, often more than the query itself. At 500 requests per second the database spends its time greeting clients, reaches its limit, and refuses everyone, including your admin tool.",
      "Example: a database with 8 cores works best with about 20 active queries. With 10 app instances that means only 2–4 connections each. A larger pool does not make queries faster, it only moves the waiting line from your app into the database, where it does more harm.",
      "The symptom is strange: everything works for hours, then all requests hang with no error. An error path skipped the release, and one by one the connections vanished. Use the library's helper that releases automatically, and set a waiting timeout so you get a clear message.",
    ],
    t: [
      "Count everything that connects: app instances times pool size, background workers, migrations, and old plus new versions running together during a deployment. Raising it costs memory for each connection.",
      "Example: 200 queries per second at 10 ms each means 200 × 0.01 = 2 connections busy on average. It is a quick way to check whether a pool size is sensible.",
      "Essential with serverless functions, where thousands of instances would each open their own connection. In transaction mode, avoid session features such as `SET` or advisory locks held between transactions.",
    ],
  },
  replication: {
    q: [
      "Example: a user saves a new address, the page reloads from a follower that is two seconds behind, and the old address appears. They save again, confused. Send a user's own reads to the leader for a few seconds after a write, and always read money and stock from the leader.",
      "A common middle way is semi-synchronous: at least one follower must confirm, and the others follow later. You then lose nothing if the leader dies, and one slow follower does not stop writes. Choose sync within a region, where it costs a millisecond, and async between continents.",
      "The dangerous part is deciding that the leader is really dead and not just slow. If you promote too early, two leaders accept writes. So wait for a majority to agree, switch the old one off first, and practise the whole process, because an untested failover usually fails.",
    ],
    t: [
      "Set an alert, for example above ten seconds. Usual causes are one huge update, a long query on the follower, or a follower with weaker hardware than the leader.",
      "It normally takes from a few seconds to two minutes. Applications must drop their old connections and reconnect, which is the step that teams most often forget to test.",
      "Order number 1001 then exists twice for different customers, and merging them is days of manual work. A majority vote plus fencing the old primary prevents it.",
    ],
  },
  sharding: {
    q: [
      "Try candidates against real queries. In a chat app, `message_id` spreads well, but loading one conversation asks every shard. `created_at` sends all new writes to one shard. `conversation_id` spreads well *and* keeps a conversation together, so it wins. Changing the key later means moving all data.",
      "Even simple things become hard: 'the ten newest orders of all customers' must ask every shard and merge the answers, and a unique email can no longer be guaranteed by one index. So try an index, a bigger machine, read replicas and archiving first. Sharding comes last.",
      "Example: sharding by date makes 'last week' one quick query, but today's shard takes all the writes. Hashing the user id spreads writes perfectly, but 'all users who joined in May' asks every shard. Choose by which of the two problems your main query has.",
    ],
    t: [
      "It should appear in nearly every query, never change for a row, and have many different values. Country or status are poor choices, user or tenant id usually good ones.",
      "A celebrity or one huge customer can cause it even with a perfect hash. Cures are a cache in front, splitting that key into parts, or its own shard.",
      "With plain `hash % N`, going from four to five servers moves about 80% of the keys. On a ring only around 20% move, just the share of the new server.",
    ],
  },
  pagination: {
    q: [
      "Page 5,000 with OFFSET reads and throws away 100,000 rows to show 20. A cursor says 'continue after this row' and jumps there through the index, so every page is equally fast. The price is that users cannot jump to page 7, which hardly matters for feeds and APIs.",
      "Somebody will call `?limit=1000000`, by accident or on purpose, and one such request can fill the memory of your server. Set a default such as 20 and a maximum such as 100. Offer a separate export job for those who really need everything.",
      "If ten orders share the same second and the page ends in the middle of them, `created_at < last` skips the rest and `<=` repeats some. With `(created_at, id) < (last_time, last_id)` the position is exact. Create the index on both columns in the same order.",
    ],
    t: [
      "In SQL it is `WHERE (created_at, id) < (?, ?) ORDER BY created_at DESC, id DESC LIMIT 20`. New rows at the top do not shift the following pages.",
      "Without it the database may return equal rows in a different order each time, so an item can appear on two pages or on none. The primary key is the usual choice.",
      "Encode the sort values and perhaps a hash of the filters. Validate it like any input, because encoding is not protection and anyone can decode and change it.",
    ],
  },
  'backup-failover': {
    q: [
      "At 14:32 somebody runs `DELETE FROM customers` without a condition. The replica obeys at 14:32:01. Replication protects you from broken *hardware*, backups from broken *decisions*. Keep backups in another account, protected from deletion, so that the same mistake or stolen password cannot reach them.",
      "Restores fail for boring reasons: a missing encryption key, a backup that has been empty since March, or a tool version that no longer fits. So restore automatically every month, run a few checks such as counting rows, and record how long it took. That time is your real RTO.",
      "Example: backups at midnight and a failure at 18:00 means 18 hours lost, which is your RPO in practice. If restoring takes four hours, that is your RTO. A shop might need one minute and fifteen minutes, so it needs continuous log shipping and a standby and not nightly backups.",
    ],
    t: [
      "Ask the business for both numbers *per system*, with their price attached. An internal wiki can be down for a day, while payments cannot be down for ten minutes.",
      "This is what saves you after a wrong `DELETE`: choose the second before it happened. It needs the logs stored continuously, separate from the database server itself.",
      "Ways to do it are switching the machine off, revoking its access to storage, or changing passwords. Without it the old primary may wake up and continue to take orders.",
    ],
  },
  'health-checks': {
    q: [
      "Example: an app needs 40 seconds to warm up. Without a readiness check it receives traffic at once and users see errors. If you use liveness for this instead, it is restarted after 30 seconds, again and again, and never becomes ready. So the two need different endpoints.",
      "The classic incident: `/health` runs a query on the database. The database is slow for 20 seconds, all servers report ill together, and the load balancer removes them all. A small slowdown has become a complete failure, although many pages would still have worked.",
      "For readiness: is the process started, configuration loaded, and the event loop responsive? Answer within a few milliseconds. Watch dependencies with alerts rather than with this check. Never do heavy work in it, because it is called every few seconds by every load balancer node.",
    ],
    t: [
      "Mixing them up causes most trouble: a liveness check that looks at the database restarts healthy servers during a database problem, and makes recovery slower.",
      "Require, for example, three failures before removal and two successes before return. A single slow answer should never take a server out of service.",
      "Allow about 30–60 seconds for a normal web app. The app must cooperate by handling the `SIGTERM` signal and not exiting at once in the middle of a request.",
    ],
  },
  'timeouts-retries': {
    q: [
      "Example: a service fails for one second and 5,000 clients get an error. All wait exactly one second and return together, and it fails again. With `random(0, base * 2^attempt)` they are spread over the interval and the service can recover. Limit the number of attempts too.",
      "The difficult case is a timeout, because you do not know whether the work was done. `GET /orders` can simply be repeated. `POST /payments` could charge twice, so send a key that lets the server recognise the repetition. Never retry a 400, since the same request will fail again.",
      "Example: the browser waits 10 s, the gateway 8, the service 5 and the database 3. If it were the other way round, the user would be gone while the database still worked on the answer. Passing a deadline ('finish before 12:00:05') is better than fixed numbers.",
    ],
    t: [
      "It matters because a lost answer looks exactly like a lost request. Only when repetition is harmless can a client safely try again without knowing which of the two happened.",
      "A usual pattern is about 1, 2, 4 and 8 seconds, each multiplied by a random number, with a maximum such as 30 seconds and a limited number of attempts.",
      "Three layers with three attempts each make up to 27 calls at the bottom. Retry in one layer only, and stop altogether when most calls are already failing.",
    ],
  },
  'circuit-breaker': {
    q: [
      "With numbers: if half of the last 20 calls fail, it opens for 30 seconds and calls are refused at once. Then it lets three test calls through. If they succeed it closes, and if one fails it opens again. Raise an alert when it opens, or nobody notices.",
      "Ask what the user really needs. If recommendations fail, show bestsellers. If the exchange rate service fails, use the rate from an hour ago and say so. If payment fails, there is no substitute, so tell the user clearly and keep their basket.",
      "They work together: a retry handles a single lost packet, and the breaker handles a service that is really down. Put the retry *inside* the breaker, so that repeated failures are counted. Retries without a breaker keep hitting a service exactly when it needs a rest.",
    ],
    t: [
      "Waiting 30 seconds for an error is worse than getting it in a millisecond, because every waiting request occupies a thread, a connection and some memory of your own server.",
      "The name comes from ships, where a hole floods one compartment and not the whole vessel. Give reports 5 connections and checkout 20, so that slow reports cannot block payments.",
      "It often begins with something unimportant. A slow recommendation service holds all the threads, and then the checkout fails too, although it never needed recommendations.",
    ],
  },
  monitoring: {
    q: [
      "For a web shop: p95 latency of the checkout, requests per second, the share of 5xx answers, and how full the connection pool is. The first three show what users feel, and the last warns you before it breaks. Add one business number, such as orders per minute.",
      "Go through last month's alerts and ask: did somebody have to do something? If not, delete the alert or turn it into a daily report. 'CPU at 80%' wakes people for nothing, while '2% of checkouts fail for five minutes' is worth getting up for.",
      "Example: 95 requests take 50 ms and 5 take 4 seconds. The average of about 250 ms describes nobody. The p99 shows the four seconds. And a page that makes 50 calls will meet a slow one almost every time, so the tail is not rare at all.",
    ],
    t: [
      "99.9% a month allows about 43 minutes of failure. Write it down together with the product team, because it decides when you stop building features and repair things.",
      "Never average percentiles from several servers, because the result has no meaning. Combine the histograms first and calculate the percentile from the total.",
      "It is dangerous because the real alert looks like the twenty false ones before it. Each alert needs a reason to act now and a short note on what to check first.",
    ],
  },
  'load-testing': {
    q: [
      "Raise the load in steps, such as 100, 200, 400 users, and hold each for a few minutes. Draw latency against load: it stays flat and then rises steeply. That point is your capacity. Look at which resource is full there, since that is what to fix next.",
      "With 100 rows every query is fast, even without an index, because everything fits in memory. With 50 million rows the same query takes seconds. Copy the size and distribution of production and replace personal data with invented values. Use many different ids, or you only measure the cache.",
      "A memory leak shows up only in the soak test after perhaps six hours. A stress test answers what happens *beyond* the limit: does the service reject politely and recover, or does it stay broken after the load is gone? The second behaviour is the more alarming result.",
    ],
    t: [
      "A hundred of them are not a hundred requests per second: with one second of thinking time and fast answers, each creates about one request per second.",
      "Plan to run at about 60–70% of it, so that a failing server or a sudden peak does not push the others over the edge.",
      "In the closed model a slow server receives fewer requests, which hides the problem. For public websites use the open model, for example `constant-arrival-rate` in k6.",
    ],
  },
  'graceful-degradation': {
    q: [
      "More examples: a news site under extreme load switches off comments and shows cached pages. A video service lowers quality rather than stopping. A search that cannot personalise returns the general ranking. In each case the user can still do the thing they came for.",
      "Draw a list with three levels: must always work (login, checkout), should work (search filters), nice to have (recommendations, 'others are viewing'). Give each its own resources and time limits, and decide in a calm hour which level is switched off first, not during the incident.",
      "Changing a flag takes seconds, whereas a new deployment takes ten minutes under stress. Test each switch regularly, because one that has never been used may not work. Make sure the flag service itself can fail: the app must keep the last known values.",
    ],
    t: [
      "It must be simpler than the original and must not depend on the same broken thing. A fallback that calls the same database fails together with it.",
      "Serving 80% of users well is better than serving everybody badly. Reject early, before doing work, and start with bots and background jobs before paying customers.",
      "Write down who may use it and what users will then see. After the incident, switch it back on step by step and not for everybody at once.",
    ],
  },
  dns: {
    q: [
      "The name server sees the address of the *resolver*, not of the user. Somebody in Delhi using a resolver in Singapore may be sent to Singapore. An extension called EDNS Client Subnet passes on part of the user's address and improves this, but not all resolvers send it.",
      "Example: the TTL is 300 seconds. After you change the record, some users reach the dead server for five minutes, and some programs keep the old address until restart. So lower the TTL before a planned move, and use a load balancer or anycast where seconds matter.",
      "If one location fails, it stops advertising the address and the internet routes around it within seconds, without any DNS change. It is ideal for short exchanges such as DNS itself and for CDNs. Long TCP connections can break if the route changes in the middle.",
    ],
    t: [
      "Long values such as a day reduce lookups and hide short failures of your DNS provider. Short ones such as 60 seconds let you change quickly. Many use about five minutes.",
      "Examples are your provider's server, 1.1.1.1 and 8.8.8.8. It asks the root, then `.com`, then the name server of the domain, and remembers each answer.",
      "This also spreads attacks: traffic from a botnet around the world lands at many locations and not at a single one, so each has to absorb only a part.",
    ],
  },
  'api-gateway': {
    q: [
      "A test: would the rule still make sense if the product were completely different? Checking a token yes, calculating a discount no. If business rules move into the gateway, every team must change the same component, and it becomes a bottleneck for people as well as traffic.",
      "Also think about bad configuration, because one wrong route breaks every service at once. Release its configuration step by step like code. Keep its dependencies few: if it must call an authentication service for every request, that service has become a single point of failure too.",
      "Example: a request from a phone passes the gateway, which checks the user and the limits. When the order service then calls the payment service, the mesh encrypts the call and checks *which service* is asking. Small systems need only the gateway; a mesh pays off with many services.",
    ],
    t: [
      "A phone wants one small answer for a screen, while the web page shows much more. Each team shapes its own, and neither has to combine six calls itself.",
      "Typical work here is encryption, blocking attacks, caching and limits, because anything rejected at this point costs your own servers nothing at all.",
      "It gives encryption, retries and metrics between services without changing their code. The price is an extra step for each call and one more system to operate.",
    ],
  },
  'cap-theorem': {
    q: [
      "Example: the cable between two data centres is cut. A bank says 'try again later' and refuses withdrawals, choosing consistency. A shopping basket accepts changes on both sides and merges them afterwards, choosing availability. You can make this choice per feature and not only once for the whole system.",
      "In normal operation, waiting for a copy in another region costs perhaps 100 ms on every write. Do you pay that for safety, or answer immediately and copy later? You meet this question every day, whereas partitions are rare, so PACELC describes real systems better.",
      "Such labels are simplified, because most databases are adjustable. In Cassandra you choose per query: `QUORUM` for reading and writing gives you strong behaviour, `ONE` gives speed. DynamoDB offers strongly consistent reads as an option. Mentioning this shows more understanding than reciting the list.",
    ],
    t: [
      "Usually this takes milliseconds, but nobody guarantees how long. It is fine for likes and view counts and wrong for the last ticket or an account balance.",
      "Two majorities always share at least one node, so a read by majority sees the newest write by majority. With five nodes that is three, and two may fail.",
      "Example: a counter where every node keeps its own number and the total is the sum. Two people can add offline, and nothing is lost when they meet again.",
    ],
  },
  cqrs: {
    q: [
      "A sign that you need it: writing an order has strict rules and touches five tables, while the dashboard reads a completely different shape a thousand times more often. If your forms and lists show the same fields as your tables, CQRS doubles your code for nothing.",
      "Example: a user adds a comment, the page reloads, and it is missing for 300 ms. Solutions are showing the new item directly in the browser, reading the user's own data from the write side, or waiting until the read side has reached that version.",
      "An event may arrive twice or late, so store the number of the last event processed and ignore older ones. The great advantage: if a read model is wrong, delete it and build it again from the events. Plan how long that takes, because with a billion events it can be days.",
    ],
    t: [
      "You can have several from the same events: one table for the order list, a search index and a daily total, each in the shape that its screen needs.",
      "People often confuse it with CQRS. You can use either one without the other; they are only often combined, because events are a natural way to update read models.",
      "Without it, a crash between saving and publishing leaves an order that nobody hears about. With it, both are saved together or not at all.",
    ],
  },
  idempotency: {
    q: [
      "The client creates the key *once per intention*, when the user clicks Pay, and sends the same one with each repetition. Save the key and the payment in one transaction. Also store a hash of the request, so that the same key with a different amount is refused as a mistake.",
      "Example: an impatient double click. Both arrive within 5 ms, both check 'does the key exist?', and both see nothing. Only a unique index decides safely. The second should get 409 or wait for the result of the first, and must never start its own payment.",
      "DELETE sent twice leaves the same state, although the second answer may be 404. PUT sets a complete value, so repeating it changes nothing. PATCH depends on the content: 'status = paid' is safe, 'add 1' is not. This is about the effect on the server and not about equal answers.",
    ],
    t: [
      "Pressing the button for the third floor five times takes you to the third floor once. Networks lose answers, so clients must repeat, and this makes repeating safe.",
      "The alternative is at-most-once, where messages can be lost. Most systems prefer duplicates, because you can recognise a duplicate but never something that has disappeared.",
      "You need a stable id for each message and a place to remember those already seen. Keep them longer than the longest possible delay, often a day to a week.",
    ],
  },
  bulkheads: {
    q: [
      "Example: 200 threads serve everything. The image service becomes slow and each call waits 30 seconds. After a short time all 200 threads are waiting for images, and even the login no longer answers. With a limit of 20 threads for images, 180 remain for everything else.",
      "The simplest form is a semaphore: 'at most 20 calls to this service at the same time, and the rest are refused at once'. In Node there are libraries such as `p-limit`. A stronger form is separate deployments, for example own servers for large customers. Check the limits with real load.",
      "Compare a house: the bulkhead is the fire door that keeps the fire in one room, and the breaker is the fuse that cuts the power. The first limits damage from the first second, while the second needs some failures before it reacts. So they complement each other.",
    ],
    t: [
      "Keeping it small is often cheaper than preventing every failure. Divide users into independent groups, so that a mistake affects 5% of them and not everybody.",
      "Typical case: one customer imports five million rows and everybody else's pages become slow. Limits per customer, or separate queues, keep the effect with the one who causes it.",
      "It means accepting less so that the accepted work still finishes. A full compartment should say no at once instead of building a long queue in front.",
    ],
  },
  deployments: {
    q: [
      "With a serious bug, blue-green shows it to all users, but one switch back ends it within seconds. A canary shows it to 5% for ten minutes and stops automatically. A canary needs enough traffic, because 5% of 20 requests an hour is one request and proves nothing.",
      "Code can go back in a minute, but a deleted column cannot. So never remove something in the same release that stops using it. First add the new, then write both, copy old data, switch reading, and delete the old a week later. Each of these steps can be undone.",
      "Compare it with a group of the *old* version that is the same size and started at the same time, not with the entire fleet, whose caches are warm. Look at each important action separately, because a broken checkout can hide behind a good total error rate.",
    ],
    t: [
      "Miners took the bird along because it reacted to gas before people did. Choose the first users consciously: colleagues first, then 1%, 10%, 50% and everybody.",
      "It separates *deploying* from *releasing*: the code is live but invisible, and you switch it on for some users later. Remove it after the rollout, or they pile up.",
      "Because old and new code run at the same time during a rollout, the database must suit both. Skipping the middle step is the most frequent cause of failed rollbacks.",
    ],
  },
  tracing: {
    q: [
      "In practice the header is `traceparent`, a W3C standard, and OpenTelemetry adds it automatically for HTTP and many databases. It usually breaks at queues and background jobs, because nobody copied the id into the message. Then the trace ends in the middle, just where it becomes interesting.",
      "At 10,000 requests per second, storing each trace can cost more than the service itself. Head sampling decides at the start, so the one failing request is probably not kept. Tail sampling waits for the end and keeps all errors and slow ones, but needs a component that collects first.",
      "Example: the alert says that p95 of the checkout rose to 3 s (metric). A trace shows 2.6 s in the call to the tax service. Its log with the same trace id says 'connection pool exhausted'. The shared id is what turns three tools into one investigation.",
    ],
    t: [
      "It has a name, a start, a duration and attributes such as the order id. Spans sit inside each other, so a trace looks like a staircase or a waterfall.",
      "It needs one common standard across all languages and teams. A single service that does not pass it on cuts the trace into two halves that nobody can connect.",
      "A usual choice is every error, every slow request, and 1% of the rest. Remember this when counting: the number of stored traces is not the number of requests.",
    ],
  },
  'event-driven': {
    q: [
      "The name shows it: past tense for a fact, imperative for a request. A command has one receiver and may be refused, while an event has any number and cannot be refused, because it has already happened. 'SendWelcomeEmail' as an event is a sign of a hidden command.",
      "When a customer asks 'where is my confirmation?', there is no single place with the entire story. So give every event the id of the original request, monitor how far each consumer is behind, and draw the flows. For two services, a direct call is often the better choice.",
      "You do not know all readers, so treat an event like a public API. Adding an optional field is harmless. Renaming `amount` or changing it from euros to cents breaks somebody silently. For a real change, publish `OrderPlaced.v2` beside the old one until nobody reads v1.",
    ],
    t: [
      "Unlike a queue, reading does not remove anything, so several teams can read the same events independently, and a new one can begin with last month's.",
      "Because it is stored, a restarted consumer continues at the right place. Setting it back lets you process old events again, for example after repairing a bug.",
      "Example: reserve stock, charge the card, book delivery. If delivery fails, refund and release the stock. There is no rollback across services, only new actions that correct.",
    ],
  },
  'multi-region': {
    q: [
      "With active-passive you pay for a second region that mostly waits, and the switch takes minutes, but there is only one place that writes. With active-active every user is served nearby and a failure is hardly noticed, but two people can change the same record in two places at once.",
      "The home region is the most practical solution: an Indian user's data is always written in Mumbai, wherever they travel. It avoids conflicts nearly completely. Only truly global things, such as unique usernames, need a slower, globally agreed store, and those are written rarely.",
      "The speed of light sets the limit: Mumbai to Virginia and back takes about 200 ms, so one synchronous write to both is noticeable. Every deployment, test and alarm also exists twice. Most companies are better served by several zones in one region plus good backups elsewhere.",
    ],
    t: [
      "They are close enough for synchronous copies, about a millisecond apart, but have separate power and network. This protects against most real failures at a fraction of the cost.",
      "Store it with the account and let the edge route requests there. Moving a user to another region is then a planned step and not something that happens by accident.",
      "It follows from a cut connection and not from a crash: both sides are healthy and each thinks the other is dead. A third location with a vote decides.",
    ],
  },
  'service-mesh': {
    q: [
      "The app still calls `http://payments`, but the call is quietly redirected to the proxy beside it, which encrypts it, chooses a healthy copy, repeats on failure and counts it. So forty services in five languages get the same behaviour. Be careful that app and proxy do not both retry.",
      "Each call passes two additional proxies, roughly one to three milliseconds, and each pod needs extra memory. With 500 pods that becomes many machines. Newer designs without sidecars, such as Istio's ambient mode, reduce this. Below about ten services it is seldom worth it.",
      "If all your services use one language, a well-made shared library does the job with less effort. With several languages you would write and maintain it several times, and updating it means deploying every service. A mesh is updated centrally, without touching the apps.",
    ],
    t: [
      "Like the sidecar of a motorcycle, it goes wherever the app goes: same machine, same life, started and stopped together. Log collectors often use the same pattern.",
      "Normal HTTPS proves only the server. Here the payment service also knows that the caller really is the order service, and can refuse all others.",
      "The proxies, called the data plane, carry the traffic. If this part fails, they continue with their last configuration, so running traffic is not interrupted.",
    ],
  },
  saga: {
    q: [
      "With three steps, events alone are fine. With eight steps and several ways to fail, nobody can say any more where order 42 stands, and a coordinator with a visible state is worth it. The danger there is that business rules from all services gradually collect in the coordinator.",
      "It is a new action and not an eraser: the customer sees a charge and a refund on the statement. Some things cannot be undone, such as a sent email or a shipped parcel. Put those steps at the end, when nothing more can fail.",
      "Example: the refund call fails because the payment provider is down. Store the saga's state in a database, so that another process continues after a restart, and repeat with growing pauses for hours. After that it goes into a list which a person works through every day.",
    ],
    t: [
      "For every step, write down its opposite before you build it. If you cannot name one, that step belongs at the end or needs a person to check it.",
      "It stores what is done and what comes next, so it can continue after a crash. Tools such as Temporal or AWS Step Functions provide this ready-made.",
      "All participants first promise and then complete. If the coordinator disappears in between, everybody waits with locked rows, which is unacceptable between independent services.",
    ],
  },
  'leader-election': {
    q: [
      "Example: a garbage collection pause stops the leader for 20 seconds. Its lease ends and another takes over. Then the first one wakes up, does not know that time has passed, and writes. If each term has a rising number and storage refuses the older one, no damage occurs.",
      "Do not write it yourself: the simple version works in tests and fails on the day of a network problem. In Kubernetes the built-in `Lease` object is enough. If you only have PostgreSQL, a row with 'holder' and 'expires at', changed by one atomic update, is a sensible solution.",
      "With five nodes the majority is three, so two may fail. With six it is four, and still only two may fail: the sixth costs money and improves nothing. Three nodes are normal and five are for important systems. Put them in different zones.",
    ],
    t: [
      "Renew at about a third of its duration, for example every 5 seconds for 15. Shorter means faster takeover, but also more false alarms after a brief pause.",
      "Every election raises it by one. A message with an older number comes from a leader that has been replaced, so it is ignored without any discussion.",
      "The resource itself must check the number, since the old leader does not know that it has been replaced. A lock alone, without this check, is not safe.",
    ],
  },
  'bloom-filters': {
    q: [
      "Picture a row of light switches, all off. Each item turns on three. To check an item, look at its three switches: if one is off, it was never added. If all are on, it was probably added, but three *other* items may have turned them on.",
      "Example: a database has 20 files on disk and a key is in none of them. Without filters it opens all 20. With a filter for each, held in memory, it can skip about 99% of them. At 1% error it needs only about 10 bits per item, whatever the item's size.",
      "Turning off a switch could also remove other items that share it, and then the filter would wrongly say 'never seen'. Often it is easiest to build a new one from the real data every night. A new one is also needed when far more items were added than planned.",
    ],
    t: [
      "You choose the rate through the size, for example 1% with 10 bits per item. The cost of an error is only one unnecessary lookup and not a wrong answer.",
      "Each position holds a small number instead of a single bit, commonly 4 bits, so it needs about four times the memory of the ordinary version.",
      "It stores a short fingerprint in one of two possible places, moving others if needed. When it is nearly full, adding a new item can fail.",
    ],
  },
};
