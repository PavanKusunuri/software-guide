/* Longer explanations for Core CS, lesson id -> { q: one per follow-up question, t: one per term }, in the same order as the lesson. */
export default {
  'process-thread': {
    q: [
      "The price is memory: every process has its own copy of many things, so 50 tabs need gigabytes. The gain is that a hostile page cannot read the banking page beside it, and the task manager can end a single frozen tab. It is the usual trade between safety and resources.",
      "A cook with three pots on the stove is concurrent: he switches between them. Three cooks with one pot each are parallel. Node runs JavaScript concurrently on one core, which suits waiting for networks. Compressing a video needs parallelism, since there is no waiting to make use of.",
    ],
    t: [
      "It takes a few microseconds directly, and more afterwards, because the processor's caches first have to fill again. Thousands of active threads therefore make a program slower.",
      "Because processes cannot see each other's memory, everything must be sent or explicitly shared. Shared memory is the fastest way, but you need locks again, as with threads.",
      "It starts with a few kilobytes of stack instead of about a megabyte, so a program can have a hundred thousand. Java has offered them as virtual threads since version 21.",
    ],
  },
  deadlock: {
    q: [
      "So a deadlock in a database is not a catastrophe but an error with a code (40P01 in PostgreSQL, 1213 in MySQL). Repeat the *whole* transaction after a short random pause, since the data read before may have changed. If it happens often, look at the order in which rows are locked.",
      "Example: `save()` takes the lock and calls `validate()`, which takes the same lock. The thread waits for itself for ever. A reentrant lock solves it by counting how often the owner has taken it. Better still is one public function with the lock and an internal one without it.",
    ],
    t: [
      "If all take the smaller account number first, no circle can arise. The rule must apply everywhere in the program, so write it down beside the locks.",
      "After giving up, release everything you already hold and wait a random time. If both retry at once in the same rhythm, you have a livelock instead.",
      "A missing index makes it more likely, since an update then locks many more rows than it changes. Short transactions with a fixed order prevent most of them.",
    ],
  },
  memory: {
    q: [
      "Each call stores its variables and return address on the stack, which is usually 1–8 MB. A recursion without an end fills it within milliseconds. In JavaScript you get 'Maximum call stack size exceeded' after about 10,000 calls. Repair the end condition, or use a loop with your own list on the heap.",
      "The operating system keeps recently used file pages in free memory anyway. Kafka writes there and lets the system bring them to disk, so readers who are nearly up to date never touch the disk. After a restart of Kafka the cache is still warm, which would not be so with its own memory.",
    ],
    t: [
      "Without it, every memory access would need several more to translate the address. Large pages (2 MB in place of 4 KB) mean fewer entries, which helps large databases.",
      "You recognise it when the disk is very busy, the processor hardly works and everything reacts slowly. Many servers switch swap off, so that a process fails clearly instead.",
      "It chooses by a score, so the victim is often your database, as the largest one. In containers the limit applies per container, and you see exit code 137.",
      "Redis uses this for its snapshots: the child process writes the state to disk while the parent continues. With many changes meanwhile, memory use can almost double.",
    ],
  },
  'scheduling-io': {
    q: [
      "Example: one request sorts a million rows for 800 ms. During that time 500 other users wait, even those who only need a tiny answer, and the health check fails as well. Divide the work into pieces, move it to a worker thread, or let the database do the sorting.",
      "Example: resizing images uses a full core for 300 ms each, so eight threads on eight cores give eight times the throughput, while an event loop would do one after another. Conversely, 10,000 open chats would need 10,000 threads, although nearly all are waiting. Real servers combine both: a loop plus a small pool.",
    ],
    t: [
      "The older `select` checks the entire list each time. epoll reports only those that are ready, so the cost depends on activity and not on the number of connections.",
      "The name comes from 1999, when a thread for each connection was usual and servers collapsed long before. Today a single server can hold a million mostly quiet connections.",
      "Adding more tasks at once helps here, since they wait side by side. A typical web request is of this kind: 2 ms of computing, 50 ms waiting for the database.",
      "Examples are encryption, compression and image processing. With 8 cores and 100 such tasks at once, each is simply slower; use as many workers as there are cores.",
    ],
  },
  'filesystem-io': {
    q: [
      "In numbers: a hard disk manages about 150 MB/s in sequence, but only around 100 random accesses per second, which with 4 KB each is less than half a megabyte. That is a factor of several hundred. With SSDs the difference is smaller but remains. Therefore logs, Kafka and LSM databases only append at the end.",
      "`always` waits for the disk at every command: safest, but slow. `everysec` flushes once per second in the background. `no` leaves it to the operating system, which may take 30 seconds. For a cache the middle is more than enough. If each order counts, put it in a database with a real transaction.",
    ],
    t: [
      "After a crash the log is read again and what is missing is completed. Changing the data itself can then wait and be done in a favourable order.",
      "If 50 transactions finish in the same millisecond, one flush to disk is enough for all. So throughput rises under load, although each flush takes the same time.",
      "A random read takes about 0.1 ms on an SSD and about 10 ms on a hard disk, a hundred times longer. Hard disks remain sensible for cheap, rarely used archives.",
    ],
  },
  'url-to-page': {
    q: [
      "With numbers: a user in Sydney and a server in Frankfurt are about 280 ms apart. TCP, TLS and the request need three round trips, so 840 ms pass before the first byte. With an edge in Sydney, 10 ms away, it is about 30 ms. Even uncached pages gain, as the edge keeps a warm connection to the origin.",
      "In round trips: HTTP/2 needs one for TCP and one for TLS 1.3 before the request. HTTP/3 does both in one, and returning visitors can send the request immediately. On a phone with 100 ms latency this is noticeable. Changing from Wi-Fi to mobile does not break the connection either.",
    ],
    t: [
      "Your browser, the operating system and the resolver each keep it. Lower it to about a minute a day before a move, and raise it again afterwards.",
      "It is limited by the speed of light: Europe to the US east coast is about 90 ms. More bandwidth does not improve it, only shorter distances or fewer trips.",
      "It is sent unencrypted, so an observer sees which website you visit, though not the page. Encrypted Client Hello closes this gap but is not yet used everywhere.",
      "It saves the handshakes for every further file. The server should keep it open for longer than the load balancer in front, otherwise occasional 502 errors appear.",
    ],
  },
  'tcp-udp': {
    q: [
      "TCP would hold back the newest picture until the lost old one has arrived again, so the call freezes and is then late. With UDP the app simply continues; you hear a tiny click. Protocols such as RTP add numbers and times so that the receiver can sort the packets and fill gaps.",
      "The attacker sends 'I want to talk' a million times and never answers the reply. The server reserves memory for each and has no room for real visitors. With SYN cookies it stores nothing: it hides the information in its reply and calculates it back only when a real answer comes.",
    ],
    t: [
      "The receiver announces how much space it has left, called the window. If your program reads slowly, it shrinks to zero and the sender must stop.",
      "TCP begins cautiously and increases until packets are lost. So a new connection is slow at first, one more reason to reuse connections. BBR is a newer method that measures the delay.",
      "If a tunnel such as a VPN makes it smaller, large packets may vanish while small ones pass. The typical sign: login works, but large pages hang.",
      "Nagle's method saves packets, but together with delayed confirmations it can add up to 40 ms per message. Switch it off for games, chats and database protocols.",
    ],
  },
  'http-evolution': {
    q: [
      "HTTP/2 divides the connection into streams, but TCP below knows nothing of them and only sees one row of bytes. If a packet with part of a picture is lost, the finished script behind it also waits. HTTP/3 replaces TCP, so that only the affected stream has to wait for its packet.",
      "The server sent files without being asked and could not know that the browser already had them in its cache, so it wasted bandwidth. With `103 Early Hints` the server says 'you will need these' while it still prepares the page, and the browser decides itself what is really missing.",
    ],
    t: [
      "In HTTP/1.1 one connection handles one request at a time, so browsers open about six. In HTTP/2, 80 small files travel side by side in a single one.",
      "Headers such as cookies are nearly the same in every request. After the first time only a short number is sent, often a few bytes in place of a kilobyte.",
      "It was meant to get around the limit of six connections per host. Today each additional domain costs a DNS lookup and a handshake without giving anything back.",
    ],
  },
  tls: {
    q: [
      "Example of the usual design: the load balancer decrypts, checks for attacks and routes by URL, and inside the private network it goes on in plain text. Banks and health services often must encrypt this part too. If nobody except the server may read the content, pass it through at layer 4.",
      "Revocation works badly: many browsers ignore it if the list cannot be reached. So the industry chooses short lives: Let's Encrypt gives 90 days, and the permitted maximum is being reduced in steps to 47 days by 2029. That makes automatic renewal a must and no longer a convenience.",
    ],
    t: [
      "A new temporary key is agreed for each connection and thrown away afterwards. In TLS 1.3 it is compulsory, so somebody recording today gains nothing by stealing the key tomorrow.",
      "Your device trusts a list of about 150 root authorities. If one is deceived, it could issue a certificate for your domain; public logs (Certificate Transparency) make that visible.",
      "Without it, the first call over `http://` can be intercepted. Begin with a short time, because you cannot take it back quickly if one subdomain does not support HTTPS.",
      "One address can so serve thousands of websites. Without a matching name, the server delivers its default certificate, and the browser shows a warning about the wrong name.",
    ],
  },
  dns: {
    q: [
      "Plan: on Monday lower the TTL from a day to 60 seconds. On Wednesday the old value has expired everywhere, so switch. Watch the traffic on the *old* server until it is nearly zero, which can take days because of programs that never ask again. Only then switch it off, and raise the TTL.",
      "Famous examples: Facebook vanished from the internet for six hours in 2021, since its name servers became unreachable, and even the engineers' tools and door badges depended on them. So use two providers for important domains, test changes on an unimportant name first, and keep access that works without DNS.",
    ],
    t: [
      "You enter them at your domain seller. If an answer here is right and wrong elsewhere, it is a cache, so compare with `dig @ns1.example.com shop.com`.",
      "Usually it belongs to your internet provider, or it is 1.1.1.1 or 8.8.8.8. It asks the root servers, then those of `.com`, then those of the domain.",
      "The address 8.8.8.8 exists in hundreds of places. If one fails, routing sends users to the next within seconds, with no change to any DNS record.",
      "This explains a common annoyance: you asked for a new name *before* creating it, and now it 'does not exist' for some minutes. The time is in the SOA record.",
    ],
  },
  'load-balancing-l4-l7': {
    q: [
      "An L7 proxy decrypts and reads each request, so it reaches its limit much earlier. One L4 balancer only passes packets on and can serve millions of connections, distributing them to twenty L7 proxies. If one of these fails, L4 removes it. Large companies such as Google and Meta are built this way.",
      "Only the proxy has a public address; the app servers cannot be reached from outside at all. It can limit the size and rate of requests, block known attacks and always use current TLS. But it does not check whether *this* user may see *this* order, which remains the task of the app.",
    ],
    t: [
      "It is needed when a server keeps data in memory. After adding servers the load remains uneven, and if one dies its users are logged out, so prefer shared storage.",
      "Demand several failures in a row before removing a server, so that one slow answer does no harm. Do not check shared dependencies in it, or all fail together.",
      "Do not trust it blindly, because the client can send it as well. Only count the entries added by your own proxies, reading from the right.",
      "It runs beside each copy of the service and takes over encryption, repetition and measurement. The app only talks to `localhost` and needs no change for it.",
    ],
  },
  'websockets-sse': {
    q: [
      "Example: 200,000 users on 10 servers. A message to a group with members on 6 of them is published once, and each server delivers it to its own. A deployment cuts 20,000 connections at once, so let clients wait a random time before reconnecting. Memory and open files are the limit, not the processor.",
      "SSE has this built in: the browser sends the header `Last-Event-ID` on its own. With WebSockets you write it yourself: number the messages in each conversation and ask for 'everything after 812'. After a long absence, load the current state once rather than thousands of individual messages.",
    ],
    t: [
      "If one client has a bad connection, its messages collect in the server's memory. Set a limit and then drop old updates or cut the connection.",
      "About every 30 seconds is common. It is also needed because proxies close quiet connections, often after 60 seconds, without either side being told about it.",
      "A message in a group of 5,000 means 5,000 deliveries. So the number of messages *sent out* determines the load and not the number written.",
    ],
  },
  'btree-index': {
    q: [
      "In numbers: a page holds several hundred keys. With 300 per page, three levels reach 27 million rows and four about 8 billion. The upper levels are always in memory, so a search costs one or two real disk accesses. A binary tree would need over 30 steps for the same amount.",
      "Example: 90% of all orders are 'done'. Searching for them through the index means jumping to the table millions of times in random order, while reading the entire table goes in one sweep. For 'failed', 0.1% of rows, the same index is excellent. Old statistics can also mislead the planner.",
    ],
    t: [
      "The database answers from the index alone, which is often ten times faster with many matches. In PostgreSQL you add columns with `INCLUDE`, and the plan shows 'Index Only Scan'.",
      "An email is unique and ideal. A yes/no column helps only if you look for the rare value, and then a partial index over just those rows is even better.",
      "Random UUIDs as a key hit pages everywhere and split them constantly. Values that grow, such as UUIDv7, always go to the end, so pages stay full and close together.",
      "Compare the estimated with the real number of rows (`EXPLAIN ANALYZE`). If they differ by a factor of a hundred, the plan is based on wrong assumptions.",
    ],
  },
  'lsm-vs-btree': {
    q: [
      "Example: 100,000 sensor values per second. A B-tree would change pages all over the disk, while an LSM store collects them in memory and writes one sorted file in one go. You pay later through compaction, which uses disk and processor in the background, and through reads that may have to look in several files.",
      "Example: 20 files, and the key is in none of them. Without filters all 20 are searched. With filters in memory, about 10 bits per key at 1% error, on average not even one is opened. They do not help with range searches, because they can only answer 'is exactly this key in here?'.",
    ],
    t: [
      "Every write also goes into a log on disk, so nothing is lost in a crash. When it is full, it is written out as a file and a new one begins.",
      "Because it never changes, it can be read without locks, cached and copied easily. A new value for the same key simply stands in a newer file.",
      "If it cannot keep up with the writing, the number of files grows and reads become slower and slower. So always leave some disk and processor capacity free for it.",
      "It may be removed only after all copies have seen it, otherwise the deleted value returns. Many deletions make reading slow, as a queue in Cassandra shows painfully.",
    ],
  },
  'transactions-acid': {
    q: [
      "Go from simple to complicated: if the new value can be calculated in SQL, one atomic update is enough. If the app must calculate, lock the row. If a person thinks about it for minutes, use a version number. Serializable is for rules across many rows, and requires that your code repeats cancelled transactions.",
      "The doctors example: the rule is 'at least one on call'. Both read '2 on call' and each signs off *themselves*, so they write different rows. Snapshot isolation only notices when both change the *same* row. Lock all rows you read with `FOR UPDATE`, or use the Serializable level.",
    ],
    t: [
      "Example: both read 10 and write 9, although two were sold. No error appears, and the difference is noticed only at the next stocktaking weeks later.",
      "The same happens with room bookings and spending limits. Look for the pattern 'check over several rows, then write one'; each transaction seen alone is entirely correct.",
      "Others wait until your COMMIT, so keep it short. `SKIP LOCKED` turns it into a simple job queue, in which every worker receives different rows.",
      "`UPDATE ... SET version = 4 WHERE id = 7 AND version = 3`. If no row was changed, somebody was faster: load again and let the user decide.",
    ],
  },
  'query-planning': {
    q: [
      "Begin with 'since when, and for whom?'. Since the deployment: compare the query. Only for one large customer: skewed data. Suddenly for all, with nothing changed: the statistics or the plan. If it is only *waiting*, look at locks, because a fast query behind a blocked row looks just as slow.",
      "Example: a report of 5 seconds, once a day, does no harm. A query of 20 ms, 500 times per second, takes ten seconds of database time *every second*. The second is the one to improve, although it never appears in the slow query log. So sort `pg_stat_statements` by total time.",
    ],
    t: [
      "The planner needs it to estimate how many rows a filter leaves. For columns that depend on each other, such as city and postcode, the estimate is often far off.",
      "Very good for large amounts without a suitable index. If the table does not fit in memory it goes to disk and slows down; for a few rows a nested loop is better.",
      "`WHERE LOWER(email) = ?` hides the column. Either write the condition differently or create an index on exactly this expression, which then works like a normal one.",
      "It saves planning but can hurt: a plan made for a small customer is then used for a huge one. PostgreSQL decides after five executions whether to keep a general plan.",
    ],
  },
  normalisation: {
    q: [
      "Good example: the number of comments on a post, shown in every list. Store it in the post and change it in the same transaction as the comment, and let a nightly job check it. The price in an order is something else: that is the price *at that time*, its own fact, and no copy.",
      "With numbers, anybody can see from `/orders/1042` how many orders you have, and two databases cannot create numbers independently. Random UUIDs spread new rows over the entire index, which slows down inserting into large tables. UUIDv7 begins with the time, so new ones are always added at the end.",
    ],
    t: [
      "Without it, orphans appear sooner or later. Create an index on the referencing column too, since PostgreSQL does not do so, and deleting a customer otherwise searches the entire table.",
      "An email address looks like a natural key, until somebody changes it and all references must follow. Keep the natural value too, with its own unique constraint.",
      "Example: in the middle `sales` with amounts, around it `date`, `shop` and `product`. Questions like 'turnover per shop and month' are then simple and quick joins.",
      "Every query must then remember `deleted_at IS NULL`, and unique constraints need a condition. For privacy requests it is not enough, because the data is still there.",
    ],
  },
  'replication-consistency': {
    q: [
      "The simple way: for five seconds after saving, read from the leader. The exact way: remember the log position of your write and choose a replica that has reached it. Take care with several devices: somebody who writes on the phone and looks on the laptop has a different session.",
      "Example: the cable between two sites is cut. Either one side refuses to write (consistent, but not available) or both continue and differ (available, but not consistent). On all other days this question does not arise. Then the choice is between speed and consistency, which PACELC describes.",
    ],
    t: [
      "Normally milliseconds, but a large update can turn it into minutes. Measure it, set an alarm, and take replicas that are too far behind out of service.",
      "Both take orders, and afterwards they cannot be merged automatically. A majority vote prevents it, because at most one side can have more than half of the votes.",
      "'Choose two of three' is misleading, since cables do break and you cannot choose that away. So the real decision concerns only the behaviour *during* the interruption.",
      "The old leader wakes up after a pause and wants to write with number 7, but storage has already seen 8 and refuses. The storage itself must do this check.",
    ],
  },
  'race-conditions': {
    q: [
      "In development there is one process, so the lock works perfectly. In production there are eight containers with eight independent locks. The error appears rarely and only under load. Rule: the check must happen where all of them meet, usually the database, best through a unique constraint or one atomic statement.",
      "Example: editing a profile, with a conflict perhaps once a month: optimistic. The last 50 tickets for a concert, with 10,000 people: with optimistic locking, thousands would fail and try again, so it is better to form an orderly line with a lock or a queue. The rate of conflict decides.",
    ],
    t: [
      "Keep it as short as possible: calculate beforehand, take the lock, change, release. A network call inside makes all others wait for a foreign server.",
      "Processors have it as one instruction, and lock-free data structures are built on it. In SQL the equivalent is `UPDATE ... WHERE id = 7 AND version = 3`.",
      "The check happens when saving. Nobody waits, but the loser must do the work again, so it becomes expensive when many want the same thing.",
      "Safe and easy to understand, but others wait, and two locks in a different order can block each other. Always set a maximum waiting time for it.",
    ],
  },
  'locks-memory-model': {
    q: [
      "Example: one lock for a map with a million entries makes all threads queue up. Divide it into 64 parts, each with its own lock, and most no longer meet; Java's `ConcurrentHashMap` follows this idea. Measure first where the waiting occurs, since a finer division also means more chances for deadlocks.",
      "A race needs two things: shared data *and* somebody who changes it. If you remove the second, reading is always safe. Example: a configuration object is not changed but replaced by a new one, and readers have either the old or the new, never a mixture. The cost is some additional memory.",
    ],
    t: [
      "Without it a thread may see an old value for ever, since processors and compilers reorder operations. Releasing a lock and then taking it creates this guarantee, as does `volatile` in Java.",
      "Example: two counters side by side, each used by one thread. They share a 64-byte line, which jumps between the cores. Placing them further apart can make it several times faster.",
      "It saves the switch to another thread if the wait lasts only nanoseconds. For longer it burns a whole core for nothing, and with a single core it is senseless.",
      "It counts how often its owner took it and is free only after the same number of releases. Practical, but it can hide that the responsibilities in the code are unclear.",
    ],
  },
  'distributed-locks': {
    q: [
      "Test question: what happens if two do it at once? A report is calculated twice: annoying, so Redis is fine. Money is transferred twice: not acceptable. Redis may lose the lock when the leader fails before copying it, and a paused holder does not notice that its time is up.",
      "The waiting time is random, so mostly one node starts first and wins. The term number rises with each election, and messages with an older number are ignored, which disarms a returning old leader. In addition, only a node whose log contains all confirmed entries can win.",
    ],
    t: [
      "Example: 30 seconds, renewed every 10. If renewal fails, the holder must stop *by itself*, before the time is up, because others will take over afterwards.",
      "The lock service gives out 33, then 34. If 33 arrives at the storage after 34, it is refused. Without this check no lock with an expiry is really safe.",
      "Do not write it yourself, but use what exists; in Kubernetes there is a ready-made `Lease` object. Fewer decisions by a leader also mean less trouble when it changes.",
      "It asks five independent servers and needs three. Critics point out that it relies on clocks and offers no fencing token, so do not use it where correctness matters.",
    ],
  },
  'async-patterns': {
    q: [
      "3 × 3 × 3 = 27. A service that can only just cope receives 27 times the load at the worst moment. So repeat at a single place, usually the one nearest to the failing service, and let the others pass the error on. A budget, 'at most 10% extra calls', protects additionally.",
      "Example: p99 is 200 ms, so set about 400 ms, and not the 30 seconds that many libraries use by default. If your own caller waits for only 1 second, two attempts fit. Passing on a deadline ('finish before 12:00:01') prevents the lowest service from working for somebody who has long gone.",
    ],
    t: [
      "Instead of exactly 4 seconds, wait a random time between 0 and 4. The clients then spread out, and the recovering service receives an even flow in place of waves.",
      "It keeps a service down, even after the original cause has long been repaired. A circuit breaker and a limited number of retries end this vicious circle.",
      "Refuse early, before work has been done, and begin with the unimportant, such as background tasks. Serving 80% well is better than letting everybody wait.",
      "Example: at most 10 connections for reports, 40 for the checkout. If reports hang, customers can still pay. It is named after the watertight compartments of ships.",
    ],
  },
  'rest-design': {
    q: [
      "The client creates the key when the user clicks, and uses the same one for every repetition. Save the key together with the result in one transaction, with a unique index against two at once. The same key with a different amount is a mistake by the client, so refuse it with 422.",
      "The best version is none at all: new optional fields break nobody, as long as clients ignore unknown ones. If you must break something, run both, measure who still uses the old one, write to these users, and switch it off on an announced date. `/v2/` in the path is the most visible.",
    ],
    t: [
      "It concerns the effect and not the answer: the second `DELETE` may return 404, and the state is still the same. This lets clients repeat safely after a timeout.",
      "Example: an order contains `\"cancel\": \"/orders/42/cancel\"` only as long as cancelling is possible. The idea is elegant, but hardly any client really follows such links.",
      "`PUT` with only the name deletes the email, `PATCH` with only the name leaves it. This confusion is one of the more frequent causes of lost data.",
      "With `If-None-Match` the server can answer 304 and save the transfer. With `If-Match` it refuses to overwrite a change that you have not yet seen (412).",
    ],
  },
  'api-idempotency-auth': {
    q: [
      "Example: a double click sends the same key twice within 10 ms. The first has created the entry 'in progress', and the second finds it. If it started its own payment, all would be in vain. Give the entry an expiry as well, in case the first crashes and never finishes.",
      "Example: an employee leaves at 10:00. With a session you delete one row, and the next click fails. With a JWT, access remains until it expires, so keep it to about 15 minutes. For a normal website with one backend, sessions are the simpler and better choice; JWTs suit many independent services.",
    ],
    t: [
      "Being logged in is not enough: also check ownership, best directly in the query with `AND owner_id = ?`. Test it by opening the links of user A as user B.",
      "Example: `orders:read` may look and not change. Give each integration only what it needs, so that a stolen token causes as little damage as possible.",
      "Calculate it over the raw bytes and not over JSON that has been parsed and written again. Compare in constant time, so that the duration reveals nothing.",
      "The signature is right, because the message is genuine. So sign the time as well, refuse anything older than five minutes, and remember the ids already processed.",
    ],
  },
  'api-pagination-caching': {
    q: [
      "Why not simply wait? Proxies and browsers give up after 30–60 seconds, a deployment ends the process, and with a repetition everything starts again. With a job the user can close the page and receive an email. The signed link should expire after an hour or so, since it works without a login.",
      "Example: today it contains only an id, next year a date and an id. If clients had built `?after=812` themselves, all would break. Put the filters inside or check them, because a cursor from a search for 'red' makes no sense in one for 'blue'. Encoding is not protection, so validate it.",
    ],
    t: [
      "Usually it is base64 text with the last sort values. The client has only two tasks: store it and send it back unchanged with the next request.",
      "It saves the transfer but not the round trip. The server often still has to do the work of finding out whether something has changed at all.",
      "A list of 50 leads to 51 requests, which is particularly painful on a phone. Offer `?include=author`, or a way to load many ids at once.",
      "Send with it a link where the state can be asked for, and say how often to ask. The client must also learn about a failure and not only about success.",
    ],
  },
  'rest-graphql-grpc': {
    q: [
      "Example: the start page of an app shows profile, orders and messages. With REST that is three calls on a slow mobile network, with GraphQL one. But every request is a POST with a different body, so ordinary caching stops working, and a deeply nested query can overload you unless you limit its cost.",
      "50 posts mean one query for the posts and 50 for the authors. The dataloader waits until the current step is finished, has collected all ids by then, and asks once. Two rules: the results must be in the same order as the ids, and every request needs its own loader.",
      "A typical message is a third of the size of JSON. If a field is renamed, the build fails and not the customer. The disadvantages: browsers cannot use it directly, you cannot simply read it with `curl`, and long-lived connections need a load balancer that distributes individual calls.",
    ],
    t: [
      "It was built at Facebook and exists for many languages. It is useful outside GraphQL too, wherever many small loading operations arise at the same moment.",
      "Fields are recognised by their number, so never reuse one. New fields are harmless, as older programs simply skip numbers that they do not know.",
      "The phone needs little data, the web page a lot. Each team looks after its own, so nobody has to agree on one general answer that suits nobody.",
    ],
  },
  'sql-vs-nosql': {
    q: [
      "For everything else, begin with SQL: a single good PostgreSQL server manages thousands of queries per second and terabytes. You also keep the freedom to ask new questions later. In the interview name the concrete reason, such as '200,000 writes per second, always by device id', and not 'NoSQL scales better'.",
      "Example: you change your profile picture, and a friend still sees the old one for two seconds. That disturbs nobody. With the last concert ticket or the account balance it does. So decide for each kind of data. Many databases let you choose strictly or quickly for each individual query.",
      "Example: chat messages by `conversation_id`: spread well, and one conversation lies together. By date: today's partition receives all writes. By country: India is a hundred times larger than Malta. If one value is still too hot, add a number to the key and read all parts together.",
    ],
    t: [
      "As cables do fail sometimes, the choice is only *how* the system behaves then: refuse (a bank) or continue and correct later (a shopping basket).",
      "It should appear in nearly every query, otherwise all nodes must be asked. Changing it later means copying all data, so test it beforehand with real queries.",
      "Usually this takes milliseconds, but nobody guarantees it. Show users their own changes immediately, and most of them will never notice that it exists.",
    ],
  },
  'testing-services': {
    q: [
      "Example with an email service. Stub: `send()` always returns 'ok'. Mock: the test checks that `send` was called with this address. Fake: it stores the mails in a list you can look at. With too many mocks a test breaks at every rebuilding, although the behaviour is still right.",
      "Example: 'a voucher is valid for 30 days'. If the code calls `Date.now()` itself, the test would have to wait. With a passed-in clock you set the 30th and then the 31st day. `vi.useFakeTimers()` does the same. Always test the borders, as well as the change to summer time.",
      "Do not simply repeat it until it is green: a test that fails in 1 of 20 runs often shows a real race condition that customers meet too. Run it 100 times in a loop to find the cause. Typical ones are fixed waiting times, tests that depend on their order, and shared data.",
    ],
    t: [
      "The reason is cost: a unit test takes a millisecond, one through the browser ten seconds and breaks more easily. So test rules below and only the main paths above.",
      "If people get used to 'just run it again', they also ignore the real failures. Set it aside with a ticket and a date, or delete it honestly.",
      "The consumer writes down what it needs, and the provider checks this in its own build. So you notice a broken interface without starting both services together.",
    ],
  },
};
