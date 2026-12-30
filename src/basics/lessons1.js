/* Start Here, lessons 01–10: how programs talk, what a computer does, and shapes of data.
   Written for working engineers who never studied computer science. */

export const PART1 = [
  {
    id: 'request-journey', group: 'talk', icon: '🧭', short: 'A web request',
    title: 'What happens when you open a web page',
    q: 'The journey every request takes, and the words for each stop.',
    like: 'Posting a letter. You look up the address, walk to the right door, agree how you will talk, ask for something and get a reply.',
    sections: [
      { h: 'Two roles', p: [
        'The **client** asks. The **server** answers. Your browser or phone app is a client. A program waiting for requests on another machine is a server.',
        '"Server" means both the program and the machine it runs on. One program can be both: your API is a server to the browser and a client to the database.',
      ] },
      { h: 'The address', p: [
        'Machines find each other by **IP address**, a number such as `93.184.216.34`. People remember names such as `shop.com`. **DNS** is the lookup that turns the name into the number.',
        'One machine can run many programs, so each listens on a numbered **port**. Web traffic normally uses port 443. Postgres uses 5432. "Connection refused" usually means nothing is listening on that port.',
      ] },
      { h: 'The conversation', p: [
        'First the two sides open a **TCP** connection. TCP numbers every piece of data and resends anything lost, so your bytes arrive complete and in order.',
        'Then **TLS** encrypts the connection, so people in between cannot read it. Finally **HTTP** carries the actual question and answer over it.',
        'A **firewall** decides which of these connections are allowed at all. A **proxy** is a middleman that receives a request and passes it on.',
      ] },
    ],
    steps: [
      ['Look up the name', 'The browser asks DNS: what is the IP address of shop.com?'],
      ['Connect', 'It opens a TCP connection to that address on port 443. This takes one round trip.'],
      ['Secure it', 'A TLS handshake checks the site\'s certificate and agrees on an encryption key.'],
      ['Ask', 'It sends an HTTP request: GET /products.'],
      ['Work', 'The server runs your code, which may ask a database or another service.'],
      ['Answer', 'The server replies with a status code (200) and the content. The browser draws it.'],
    ],
    seen: 'The "Network" tab in browser developer tools shows these stages for each request: DNS lookup, initial connection, SSL, waiting, download.',
    remember: ['Client asks, server answers.', 'DNS finds the address, the port picks the program.', 'TCP delivers, TLS protects, HTTP carries the question.'],
    quiz: { q: 'Your app says "connection refused" to port 5432. What is the most likely cause?', options: ['DNS is encrypted', 'Nothing is listening on that port (or the database is down)', 'The HTTP status code is wrong', 'TLS is too slow'], answer: 1, why: 'A refused connection means the machine was reached, but no program accepted a connection on that port.' },
    next: [{ ep: 'playbook', t: 'dns', label: 'Playbook: DNS & GeoDNS' }, { ep: 'aws', t: 'vpc', label: 'AWS: VPC' }, { ep: 'security', t: 'https-tls', label: 'Security: HTTPS and TLS' }],
  },
  {
    id: 'http-apis', group: 'talk', icon: '💬', short: 'HTTP and APIs',
    title: 'HTTP, APIs and JSON',
    q: 'You call APIs every day. Here is what each part is doing.',
    like: 'A restaurant order slip. It says what you want to do (order, change, cancel), which item, some notes, and the details. The kitchen replies "done", "no such dish" or "we made a mistake".',
    sections: [
      { h: 'What an API is', p: [
        'An **API** is the menu of things one program lets another program ask for. Each item on the menu is an **endpoint**: a URL plus a method.',
        'The **method** says the intent. `GET` reads, `POST` creates, `PUT` replaces, `PATCH` changes part, `DELETE` removes. This URL-plus-method style is called **REST**.',
      ], code: { title: 'One request and its response', lang: 'http', src: `POST /api/orders HTTP/1.1
Host: shop.com
Authorization: Bearer eyJhbGciOi...     <- header: who is asking
Content-Type: application/json          <- header: what follows

{ "item": "book", "qty": 2 }            <- body (the payload)

HTTP/1.1 201 Created                    <- status code
{ "orderId": 981 }` } },
      { h: 'Status codes come in families', p: [
        '**2xx** it worked. **3xx** look somewhere else. **4xx** the caller made a mistake (401 not signed in, 403 not allowed, 404 not found, 429 slow down). **5xx** the server failed.',
        'The difference matters: retrying a 503 often works later. Retrying a 400 will fail forever.',
      ] },
      { h: 'Remembering who you are', p: [
        'HTTP forgets you after every reply. To stay logged in, the browser sends proof each time, usually a **cookie** (a small note the server asked it to keep) or a **token** in a header.',
      ] },
      { h: 'Waiting for news', p: [
        'With HTTP the client always speaks first. For live updates you can **poll** (ask again and again), open a **WebSocket** (a line that stays open both ways), or give the other system a **webhook** (a URL of yours for it to call).',
      ] },
    ],
    seen: 'Every `fetch()` or `axios` call you have written. Turning your object into JSON text for the trip is called **serialisation**.',
    remember: ['An endpoint is a method plus a URL.', '4xx is the caller\'s fault, 5xx is the server\'s.', 'HTTP remembers nothing by itself.'],
    quiz: { q: 'A payment API returns 503. A form API returns 400. Which is worth retrying unchanged?', options: ['Both', 'Only the 400', 'Only the 503', 'Neither, ever'], answer: 2, why: '503 means the server could not serve you right now. 400 means your request itself is wrong, so the same request will be rejected again.' },
    next: [{ ep: 'playbook', t: 'api-gateway', label: 'Playbook: API gateway' }, { ep: 'playbook', t: 'realtime', label: 'Playbook: WebSockets' }, { ep: 'security', t: 'cors', label: 'Security: CORS' }],
  },
  {
    id: 'networks', group: 'talk', icon: '🕸️', short: 'Networks',
    title: 'Networks: addresses, packets and connections',
    q: 'How bytes get from one machine to another, and the words people use for each part.',
    like: 'Sending a long letter as numbered postcards. Each carries the address. The receiver puts them in order and asks again for any that went missing.',
    sections: [
      { h: 'Packets', p: [
        'Data does not travel as one piece. It is cut into small **packets**, each labelled with where it came from and where it is going. **Routers** pass each packet one step closer.',
        'Packets can be lost, delayed or arrive out of order. Something has to cope with that.',
      ] },
      { h: 'Two ways to send', list: [
        ['TCP', 'Sets up a connection first, numbers everything, and resends what is lost. Used for web pages, APIs and databases.'],
        ['UDP', 'Just sends, with no receipts. Used when late data is useless, such as a live call or a game.'],
      ] },
      { h: 'Addresses', p: [
        'An **IP address** picks the machine. A **port** picks the program on it. A group of neighbouring addresses is a **subnet**, often written like `10.0.5.0/24`.',
        'Machines inside a company or home use **private addresses** and share one public address to reach the internet. That swapping of addresses is called **NAT**.',
      ] },
      { h: 'Distance costs time', p: [
        'The time for a message to go there and back is the **round trip**. Opening a connection and securing it takes several, which is why programs reuse connections.',
      ] },
    ],
    steps: [
      ['Say hello', 'The client sends "can we talk?", the server answers, and the client confirms. This is the TCP handshake.'],
      ['Send', 'The data is cut into numbered packets.'],
      ['Confirm', 'The receiver reports what has arrived.'],
      ['Resend', 'Anything missing is sent again.'],
      ['Say goodbye', 'Each side closes its half of the connection.'],
    ],
    seen: '"Connection timed out" (no answer at all), "connection refused" (nothing listening), `localhost`, port numbers in your config files.',
    remember: ['IP finds the machine, the port finds the program.', 'TCP is reliable and ordered; UDP is quick and unchecked.', 'Refused is a fast "no"; a timeout is silence.'],
    quiz: { q: 'A live video call loses a few packets. Why not wait for them to be sent again?', options: ['Video cannot be cut into packets', 'By the time they arrive the moment has passed', 'UDP forbids calls', 'Routers delete video'], answer: 1, why: 'Stale picture or sound is worthless. It is better to skip it and keep up, which is why live media tends to use UDP.' },
    next: [{ ep: 'cs', t: 'tcp-udp', label: 'Core CS: TCP vs UDP' }, { ep: 'cs', t: 'network-layers', label: 'Core CS: network layers' }, { ep: 'aws', t: 'vpc', label: 'AWS: VPC' }],
  },
  {
    id: 'hardware', group: 'machine', icon: '🖥️', short: 'CPU, memory, disk',
    title: 'CPU, memory, disk and network',
    q: 'The four things a server runs out of, and why some are thousands of times slower.',
    like: 'A cook. The CPU is the cook\'s hands. Memory is the counter: instant to reach but small. Disk is the storeroom down the hall. The network is ordering from another city.',
    sections: [
      { h: 'The four resources', list: [
        ['CPU', 'Does the calculating. Runs out when you do heavy work: resizing images, encrypting, huge loops.'],
        ['Memory (RAM)', 'Holds what programs are using right now. Fast, limited, and emptied on restart. Runs out when you load too much at once.'],
        ['Disk', 'Keeps data permanently. Much bigger than memory, much slower.'],
        ['Network', 'Carries data between machines. Limited by distance (delay) and by bandwidth (how much fits per second).'],
      ] },
      { h: 'Why the gaps matter', p: [
        'Reading from memory is roughly a thousand times faster than reading from a fast disk (SSD), and crossing an ocean is slower again by a similar factor. Try the ladder below.',
        'Much of system design follows from this: keep hot data in memory (caching), avoid unnecessary trips to disk (indexes), and put data near users (CDN).',
      ] },
      { h: 'CPU-bound or I/O-bound?', p: [
        'Work is **CPU-bound** when the processor is the limit. It is **I/O-bound** when it mostly waits for a disk, database or other service. Most web APIs are I/O-bound: adding CPU does not help them much.',
      ] },
    ],
    demo: 'ladder',
    seen: '"Out of memory" crashes, a disk filling up with logs, a slow query that reads from disk, a page that is slow only for users far away.',
    remember: ['Memory is fast and temporary; disk is slow and permanent.', 'Distance costs time that no bigger server can remove.', 'Find which resource is full before buying more.'],
    quiz: { q: 'Your API spends 95% of each request waiting for the database. What will a faster CPU do?', options: ['Make it much faster', 'Very little: the work is I/O-bound', 'Fix the database', 'Reduce network distance'], answer: 1, why: 'The CPU is idle while waiting. Speed up the query, cache the answer, or move closer to the data.' },
    next: [{ ep: 'playbook', t: 'redis-cache', label: 'Playbook: Redis cache' }, { ep: 'playbook', t: 'cdn', label: 'Playbook: CDN' }, { ep: 'aws', t: 'ec2', label: 'AWS: EC2' }],
  },
  {
    id: 'operating-system', group: 'machine', icon: '⚙️', short: 'The operating system',
    title: 'The operating system: who runs your program',
    q: 'Processes, the kernel and files: the layer between your code and the machine.',
    like: 'A building manager. Tenants do not wire their own electricity or share keys. They ask the manager, who keeps everyone separate and takes turns where there is only one of something.',
    sections: [
      { h: 'What it does', p: [
        'The **operating system** (Linux, Windows, macOS) shares one machine between many programs. Its core is the **kernel**, the only part allowed to touch the hardware.',
        'When your code reads a file or sends data, it asks the kernel. That request is a **system call**.',
      ] },
      { h: 'Processes and threads', p: [
        'A running program is a **process**. Each gets its own memory, so one crashing does not corrupt another. Inside a process, one or more **threads** do the work.',
        'There are usually more threads than processor cores. The **scheduler** lets each run for a moment, then switches. Each switch costs a little.',
      ] },
      { h: 'Memory and files', p: [
        'Each process sees what looks like its own memory. The system maps it onto real memory, and can spill onto disk when memory is short, which is very slow.',
        'Open files and network connections are handed to your program as small numbers. Run out of them and new connections fail.',
      ] },
    ],
    steps: [
      ['Start', 'The system creates a process and loads your program into its memory.'],
      ['Run', 'The scheduler gives its threads turns on the processor.'],
      ['Ask', 'The program needs a file, so it makes a system call.'],
      ['Wait', 'While the disk works, the processor runs something else.'],
      ['Finish', 'The process exits and the system takes back its memory and open files.'],
    ],
    seen: 'Task Manager or `top`, `Ctrl+C`, "too many open files", a container killed for using too much memory.',
    remember: ['A process is a running program with its own memory.', 'Only the kernel touches hardware; you ask it.', 'Waiting programs cost little processor time but still hold memory.'],
    quiz: { q: 'One program crashes. Why do the others usually keep running?', options: ['They are restarted automatically', 'Each process has its own separate memory', 'The crash is stored on disk', 'Only one program ever runs at a time'], answer: 1, why: 'The operating system keeps each process in its own memory, so one cannot damage another.' },
    next: [{ ep: 'cs', t: 'process-thread', label: 'Core CS: processes vs threads' }, { ep: 'cs', t: 'syscalls', label: 'Core CS: system calls' }, { ep: 'cs', t: 'memory', label: 'Core CS: virtual memory' }],
  },
  {
    id: 'measuring', group: 'machine', icon: '⏱️', short: 'Latency and throughput',
    title: 'Latency, throughput and p99',
    q: 'How engineers say "fast", "busy" and "reliable" with numbers.',
    like: 'A coffee shop. Latency is how long you wait for your cup. Throughput is how many cups the shop serves per hour. The bottleneck is the single coffee machine.',
    sections: [
      { h: 'Two different kinds of "fast"', p: [
        '**Latency** is the time one request takes, in milliseconds. **Throughput** is how many requests finish per second (**rps**).',
        'They are separate. Ten slow cashiers have high throughput and high latency. As a system nears its limit, requests queue up, and latency climbs sharply.',
      ] },
      { h: 'Why averages mislead', p: [
        'If 99 requests take 100 ms and one takes 10 seconds, the average is about 200 ms, which describes nobody. So we use **percentiles**.',
        '**p50** is the middle request. **p99** means 99% were at least this fast and 1% were slower. One page often makes dozens of requests, so many users hit that slowest 1%.',
      ] },
      { h: 'Availability in "nines"', p: [
        '**Availability** is the share of time you are up. 99% allows about 3.7 days of downtime a year. 99.9% allows about 9 hours. 99.99% allows about 53 minutes. Each extra nine costs much more.',
        'An **SLO** is the target you choose. A **bottleneck** is the one part that limits everything: improving anything else changes nothing.',
      ] },
    ],
    demo: 'percentiles',
    seen: 'Monitoring dashboards showing p95 and p99, and a status page claiming "99.95% uptime".',
    remember: ['Latency is per request; throughput is per second.', 'Look at p99, not just the average.', 'Fix the bottleneck first.'],
    quiz: { q: 'Average latency is 120 ms but users complain the site is slow. What should you check?', options: ['The p95 and p99 latency', 'The number of developers', 'The average again', 'The disk size'], answer: 0, why: 'A good average can hide a slow tail. Percentiles show what the unlucky requests experience.' },
    next: [{ ep: 'playbook', t: 'monitoring', label: 'Playbook: Monitoring' }, { ep: 'playbook', t: 'load-testing', label: 'Playbook: Load testing' }, { ep: 'netflix', label: 'Case study: Netflix' }],
  },
  {
    id: 'concurrency', group: 'machine', icon: '🧵', short: 'Doing many things',
    title: 'Processes, threads and doing many things at once',
    q: 'How one server handles thousands of users, and the bugs that come with it.',
    like: 'A kitchen. A process is a whole kitchen with its own ingredients. Threads are cooks sharing that kitchen. Two cooks reaching for the last egg is a race condition.',
    sections: [
      { h: 'Process and thread', p: [
        'A **process** is a running program with its own private memory. A **thread** is one line of work inside it. Threads in the same process share memory, which is handy and risky.',
      ] },
      { h: 'Async: one worker, many waits', p: [
        'Most of a web request is waiting. **Asynchronous** code starts a database call, goes off to serve someone else, and comes back when the answer arrives. Node.js does this with a single **event loop**.',
        'The catch: one long calculation on that loop makes everyone wait.',
      ] },
      { h: 'Race conditions and locks', p: [
        'A **race condition** happens when two workers read the same value, both change it, and one change overwrites the other. It may only show up under heavy traffic.',
        'A **lock** lets only one worker in at a time. An **atomic** operation does the read and write as one unsplittable step. If two workers each hold a lock the other needs, both wait forever: a **deadlock**.',
        'With several servers, a lock in one server\'s memory protects nothing. The lock or atomic step must live somewhere shared, such as the database.',
      ], code: { title: 'The classic bug and its fix', lang: 'js', src: `// Broken: two requests can both read 1 and both sell the last ticket
const t = await db.get('SELECT stock FROM tickets WHERE id = 7');
if (t.stock > 0) await db.run('UPDATE tickets SET stock = stock - 1 WHERE id = 7');

// Fixed: the database checks and changes in one atomic step
const r = await db.run(
  'UPDATE tickets SET stock = stock - 1 WHERE id = 7 AND stock > 0'
);
if (r.rowCount === 0) throw new Error('Sold out');` } },
    ],
    demo: 'race',
    seen: '`await` in your code. A double-booked seat. A counter that is slightly wrong only in production.',
    remember: ['Threads share memory; processes do not.', 'Async is about not wasting time while waiting.', '"Read, then write" is a race unless something makes it one step.'],
    quiz: { q: 'Two servers each use an in-memory lock before selling a ticket. Can the last ticket be sold twice?', options: ['No, a lock is a lock', 'Yes: each server has its own lock and cannot see the other', 'Only with TypeScript', 'Only if DNS fails'], answer: 1, why: 'Memory is private to a process. The protection has to be in something both servers share.' },
    next: [{ ep: 'booking', label: 'Case study: Ticket booking' }, { ep: 'playbook', t: 'connection-pooling', label: 'Playbook: Connection pooling' }, { ep: 'patterns', p: 'object-pool', label: 'Pattern: Object Pool' }],
  },
  {
    id: 'data-structures', group: 'data', icon: '🗃️', short: 'Lists, maps, trees',
    title: 'Lists, hash tables, trees and queues',
    q: 'Four ways to arrange data. Choosing one decides what is fast.',
    like: 'Finding a book: a random pile, a numbered locker, a library sorted by shelf, or a line at the returns desk.',
    sections: [
      { h: 'The four you will meet everywhere', list: [
        ['List / array', 'Items in order. Adding at the end is quick. Finding one by its contents means checking them one by one.'],
        ['Hash table (map, dictionary)', 'Give a key, jump straight to the value. Very fast lookups, but no useful ordering: "all names from A to C" is not possible.'],
        ['Tree', 'Items branch from a root. In a sorted tree, each step throws away most of what is left, so a million items need only a few steps. Keeps order.'],
        ['Queue and stack', 'A queue serves the oldest first (a shop line). A stack serves the newest first (a pile of plates, or undo).'],
      ] },
      { h: 'Where they hide', p: [
        'A database index is usually a **B-tree**: a wide, shallow sorted tree. Redis and caches behave like hash tables. A message broker is a queue. A file system, a web page and your source code are trees.',
        'A plain sorted list, like the index at the back of a book, that maps each word to the pages containing it is an **inverted index**. It is how search engines work.',
      ], code: { title: 'You already use these', lang: 'js', src: `const list  = ['ann', 'bo', 'cy'];          // array: ordered
const byId  = new Map([[7, 'ann']]);        // hash table: instant by key
const jobs  = []; jobs.push('a'); jobs.shift();   // queue: oldest first
const undo  = []; undo.push('a'); undo.pop();     // stack: newest first
const menu  = { name: 'root', children: [] };     // tree: branches` } },
    ],
    seen: '`Array`, `Map`, `Set` and nested objects. Choosing `Map` instead of `array.find` is choosing a data structure.',
    remember: ['Hash table: exact lookups.', 'Sorted tree: lookups and ranges.', 'Queue: fair order.'],
    quiz: { q: 'You need "all orders between 1 March and 7 March" quickly. Which structure suits an index?', options: ['A hash table', 'A sorted tree', 'A stack', 'An unsorted list'], answer: 1, why: 'A sorted tree can jump to 1 March and walk forward. A hash table has no order to walk.' },
    next: [{ ep: 'playbook', t: 'indexes', label: 'Playbook: Indexes' }, { ep: 'playbook', t: 'queues', label: 'Playbook: Queues' }, { ep: 'patterns', p: 'composite', label: 'Pattern: Composite' }],
  },
  {
    id: 'big-o', group: 'data', icon: '📈', short: 'Big-O',
    title: 'Big-O: how cost grows',
    q: 'The shorthand behind O(1), O(log n) and O(n), without the maths.',
    like: 'Finding a friend\'s number. Reading every entry takes longer the bigger the phone book. Opening at the middle and halving again barely notices the size.',
    sections: [
      { h: 'The question it answers', p: [
        'Big-O does not measure seconds. It asks: **if the data grows ten times, what happens to the work?** `n` just means "the number of items".',
      ] },
      { h: 'The ones you need', list: [
        ['O(1), constant', 'Same work however big the data is. Looking up a key in a hash table.'],
        ['O(log n), logarithmic', 'Work grows very slowly. A thousand items: about 10 steps. A billion: about 30. Searching a sorted tree.'],
        ['O(n), linear', 'Ten times the data, ten times the work. Reading every row.'],
        ['O(n log n)', 'A bit worse than linear. A good sort.'],
        ['O(n²), quadratic', 'Ten times the data, a hundred times the work. A loop inside a loop over the same data.'],
      ] },
      { h: 'Why it bites in production', p: [
        'On your laptop with 100 rows, every approach is instant. With 10 million rows, the gap between O(n) and O(log n) is the gap between seconds and well under a millisecond.',
      ], code: { title: 'A hidden O(n²) and its fix', lang: 'js', src: `// For every order, scan every user: orders × users steps
orders.map((o) => ({ ...o, user: users.find((u) => u.id === o.userId) }));

// Build a lookup once, then each order is one step
const byId = new Map(users.map((u) => [u.id, u]));
orders.map((o) => ({ ...o, user: byId.get(o.userId) }));` } },
    ],
    demo: 'bigo',
    seen: 'A page that was fine at launch and crawls a year later. The "N+1 query" problem, where a loop sends one database query per item.',
    remember: ['Big-O is about growth, not speed today.', 'log n is nearly free.', 'A loop inside a loop is the usual trap.'],
    quiz: { q: 'A lookup is O(log n). Data grows from 1,000 to 1,000,000 items. Roughly what happens to the steps?', options: ['1,000 times more', 'About double (10 → 20)', 'No change at all', 'A million steps'], answer: 1, why: 'Each step halves what is left: about 10 halvings reach 1,000 and about 20 reach a million.' },
    next: [{ ep: 'playbook', t: 'indexes', label: 'Playbook: Indexes' }, { ep: 'playbook', t: 'bloom-filters', label: 'Playbook: Bloom filters' }, { ep: 'playbook', t: 'search', label: 'Playbook: Search' }],
  },
  {
    id: 'hashing', group: 'data', icon: '#️⃣', short: 'Hashing',
    title: 'Hashing: turning anything into a number',
    q: 'One small idea behind caches, sharding, passwords and load balancing.',
    like: 'A coat check that works out your hook number from your name. No list to search: the same name always gives the same hook.',
    sections: [
      { h: 'What a hash function does', p: [
        'A **hash function** takes any input and returns a fixed-size number. The same input always gives the same output. A tiny change in input gives a completely different output.',
        'Two different inputs can give the same result. That is a **collision**, and every design that uses hashing has to cope with it.',
      ] },
      { h: 'Picking a bucket with %', p: [
        '`%` gives the remainder after division. `hash(userId) % 4` is always 0, 1, 2 or 3, so it picks one of four servers, and picks the same one every time.',
        'The problem: change 4 to 5 and most users suddenly map somewhere else. **Consistent hashing** is a cleverer arrangement where only about a fifth move. Try it below.',
      ] },
      { h: 'Two different jobs', p: [
        '**Fast** hashes (used above) spread data around. **Secure** hashes (SHA-256) make fingerprints that cannot be reversed or forged. Passwords need a third kind: deliberately **slow** ones (bcrypt, Argon2), so guessing is expensive.',
      ] },
    ],
    demo: 'buckets',
    seen: 'Git commit ids, `main.4f3a9c.js` file names after a build, ETags, stored password hashes.',
    remember: ['Same input, same number.', 'You cannot work backwards from a secure hash.', 'Plain % reshuffles almost everything when the count changes.'],
    quiz: { q: 'Why is `hash(key) % N` painful when you add a cache server?', options: ['Hashes become reversible', 'Most keys now map to a different server, so the cache is suddenly cold', 'It stops being a number', 'Nothing changes'], answer: 1, why: 'The remainder changes for most keys when N changes. Consistent hashing limits how many move.' },
    next: [{ ep: 'playbook', t: 'sharding', label: 'Playbook: Sharding' }, { ep: 'security', t: 'password-hashing', label: 'Security: Password hashing' }, { ep: 'playbook', t: 'bloom-filters', label: 'Playbook: Bloom filters' }],
  },
];
