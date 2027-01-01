/* Interview Prep 18–21 · Networking & APIs */
export const NET = [
  {
    id: 'type-url', n: 18, cat: 'net', icon: '⌨️', title: 'What happens when you type a URL?',
    tagline: 'One question that quietly tests DNS, TCP, TLS, HTTP, servers and browsers.',
    asked: ['What happens when you type `https://shop.com` and press Enter?', 'Why is the second visit faster than the first?', 'The page takes 3 seconds. Where would you look?'],
    short: 'The browser checks its caches, asks **DNS** for the IP address, opens a **TCP** connection, agrees on encryption with **TLS**, and sends an **HTTP** request. A CDN or load balancer passes it to a server, which may use a cache and a database, and replies with HTML. The browser parses it, fetches CSS, JavaScript and images, and **renders** the page. Most of the delay is round trips, so most fixes remove round trips.',
    idea: [
      "**1. Parse and check caches.** The browser splits the address into scheme (`https`), host (`shop.com`) and path. If a fresh copy of the page is in its cache, it may not use the network at all. If the site uses HSTS, the browser switches to `https` by itself.",
      "**2. DNS: name → address.** It looks in the browser cache, then the operating system, then asks a **resolver** (from your provider, or 1.1.1.1). If the resolver does not know, it asks the root servers, then the `.com` servers, then the servers for `shop.com`. The answer is kept for its TTL, which is why this normally happens only once.",
      "**3. TCP: a reliable connection.** SYN → SYN-ACK → ACK. That costs one full **round trip** before any useful data. If the server is 100 ms away, that is 100 ms of saying hello.",
      "**4. TLS: a private connection.** The server sends its certificate, and the browser checks who signed it and that the name matches. They agree on a shared key. TLS 1.3 needs one more round trip; TLS 1.2 needed two.",
      "**5. HTTP request.** `GET /` with headers and cookies. It usually meets a **CDN** first, which may answer immediately from a nearby city. Otherwise it goes to a **load balancer**, then to an application server, which checks a cache, perhaps queries a database, and builds the response.",
      "**6. Render.** The browser turns HTML into the **DOM** and CSS into the **CSSOM**, combines them, calculates positions (**layout**) and draws pixels (**paint**). CSS blocks rendering. A plain `<script>` blocks HTML parsing, which is why we use `defer`. Then images and API calls arrive, and the page becomes usable.",
      "You will not have time for everything. Give the overview in one minute, then ask “**which part would you like me to go deeper on?**” A backend interviewer will choose DNS to database, a frontend interviewer will choose rendering.",
    ],
    terms: [
      { t: 'RTT', d: 'Round-trip time: there and back again. Same city ≈ 5 ms, other continent ≈ 150 ms or more.' },
      { t: 'TTFB', d: 'Time to first byte: from starting the request until the reply begins.' },
      { t: 'TTL', d: 'How long a DNS answer or cached file may be reused.' },
      { t: 'Critical path', d: 'The steps that must finish before anything is visible.' },
    ],
    example: {
      title: 'First visit, server 100 ms away (round trip), 40 ms of server work',
      table: {
        head: ['Step', 'Cost', 'Total', 'How to avoid it'],
        rows: [
          ['DNS lookup', '≈ 50 ms', '50 ms', 'Cached after the first time; `dns-prefetch`'],
          ['TCP handshake', '1 round trip', '150 ms', 'Keep the connection open'],
          ['TLS 1.3 handshake', '1 round trip', '250 ms', 'Session resumption'],
          ['Request and reply', '1 round trip + 40 ms', '390 ms', 'CDN near the user, caching'],
        ],
      },
      outro: '390 ms before the **first byte** arrives, and only 40 ms of it is your server’s work. Making the code twice as fast saves 20 ms. A CDN 10 ms away removes about 270 ms, and the server work too if the page is cached there.',
    },
    tryIt: ['Start with everything off and read the total. How much is really server time?', 'Turn on the CDN, and see how *every* round trip gets shorter.', 'Turn on “Connection already open”. This is the second click on the same site.', 'Halve the server time. Compare the gain with what the CDN gave you.'],
    code: { title: 'See every step yourself (terminal)', lang: 'bash', src: `# Who has the address?
dig +short example.com

# Where does the time go? (all values are seconds since the start)
curl -s -o /dev/null https://example.com -w '
dns        %{time_namelookup}
tcp        %{time_connect}
tls        %{time_appconnect}
first byte %{time_starttransfer}
total      %{time_total}
'

# What did the server send back, and may it be cached?
curl -sI https://example.com | grep -iE 'cache-control|age|server|content-type'` },
    strong: ['Gives the **overview first**, then offers to go deeper.', 'Counts **round trips** and uses them to explain slowness.', 'Mentions caches at every level: browser, DNS, CDN, server, database.'],
    mistakes: ['Ten minutes on DNS and never arriving at the server.', 'Forgetting TLS, or putting it before TCP.', 'Stopping when the HTML arrives. Rendering is part of the question.'],
    follow: [
      { q: 'What changes with HTTP/3?', a: 'It runs on **QUIC** over UDP, which does the transport and encryption handshakes together: one round trip instead of two. When you return to a known server it can even send data in the first packet (0-RTT). The browser usually learns that HTTP/3 is available from an `Alt-Svc` header or a DNS record.' },
      { q: 'How does the browser know the certificate is real?', a: 'The certificate is signed by an intermediate authority, which is signed by a **root authority** already stored in the operating system or browser. The browser checks each signature, the dates, and that the name matches.' },
      { q: 'The page is slow only for users in Brazil. Why?', a: 'Probably distance: the same number of round trips, each much longer. Check that the CDN serves them from nearby, that HTML is cached and not only images, and how many connections to other domains the page opens.' },
    ],
    quiz: { q: 'Server work takes 40 ms, but users far away wait 400 ms for the first byte. What helps most?', options: ['Rewriting the server in a faster language', 'Serving from a CDN close to the users', 'A bigger database', 'Minifying the CSS'], answer: 1, why: 'Most of the time is round trips. Moving the endpoint closer makes the TCP, TLS and HTTP round trips all shorter.' },
  },
  {
    id: 'tcp-udp', n: 19, cat: 'net', icon: '📦', title: 'TCP vs UDP',
    tagline: 'Registered post with signatures, or postcards thrown through the letterbox.',
    asked: ['What is the difference between TCP and UDP?', 'Why do video calls use UDP?', 'Explain the three-way handshake.'],
    short: '**TCP** sets up a connection and guarantees that bytes arrive **complete and in order**, resending whatever is lost and slowing down when the network is busy. **UDP** just sends packets: no connection, no order, no guarantee, and little overhead. Use TCP when every byte matters (web pages, files, payments). Use UDP when **late is as bad as lost** (calls, games).',
    idea: [
      "The internet itself promises very little: packets may be lost, duplicated or arrive in the wrong order. TCP builds something dependable on top. UDP hands you the raw network with just a port number and a checksum added.",
      "TCP starts with a **three-way handshake**: “can you hear me?” (SYN), “yes, can you hear me?” (SYN-ACK), “yes” (ACK). Why three? Both sides must prove that they can *send and receive*, and agree on starting sequence numbers. Two messages would leave the server unsure that its reply ever arrived.",
      "Every byte has a **sequence number**. The receiver acknowledges what it has; the sender resends what is not acknowledged. The receiver puts data back in order before your program sees it. That is where the cost is: if packet 3 is lost, packets 4, 5 and 6 sit waiting in memory *even though they have arrived*. This is **head-of-line blocking**.",
      "TCP controls its speed in two ways, and people mix them up. **Flow control** protects the *receiver*: “I only have room for 64 KB”. **Congestion control** protects the *network*: start slowly, speed up while things go well, and back off when packets are lost.",
      "In a video call, a packet that is 300 ms late is worthless, because the conversation has moved on. Waiting for it would freeze the picture. So calls use UDP, skip the gap and hide it. DNS uses UDP because one small question and one small answer do not deserve a handshake.",
      "“UDP is unreliable” does not mean your *application* must be. **QUIC**, which carries HTTP/3, builds reliability, encryption and independent streams on top of UDP. You take the raw network and add exactly the guarantees you want.",
    ],
    terms: [
      { t: 'Sequence number', d: 'The position of each byte, used for order and for finding gaps.' },
      { t: 'ACK', d: 'Acknowledgement: “I have everything up to here.”' },
      { t: 'Flow control', d: 'Do not drown the receiver.' },
      { t: 'Congestion control', d: 'Do not drown the network.' },
    ],
    example: {
      title: 'Which one, and why?',
      table: {
        head: ['Application', 'Protocol', 'Reason'],
        rows: [
          ['Web page over HTTP/1.1 or HTTP/2', 'TCP', 'Half an HTML file is useless'],
          ['Bank transfer, database connection', 'TCP', 'Every byte must arrive, in order'],
          ['Voice or video call', 'UDP', 'A late packet is useless; skip it'],
          ['Player positions in a game', 'UDP', 'The next update replaces the lost one'],
          ['DNS lookup', 'UDP (TCP for large answers)', 'One small question, one small answer'],
          ['HTTP/3', 'UDP, with QUIC on top', 'Reliable, but streams do not block each other'],
          ['Watching Netflix', 'Mostly TCP', 'There is a buffer, so there is time to resend'],
        ],
      },
      outro: 'The last row is a popular trap: *streaming a film* is not the same as a *live call*. A film has seconds of buffer, a call has none.',
    },
    tryIt: ['Click packet 3 to lose it. With TCP, when are 4, 5 and 6 delivered?', 'Switch to UDP with the same loss. What is different for packet 4?', 'Set the delay to 200 ms and compare again. Which would you want for a phone call?'],
    code: { title: 'The difference in code (Node.js)', lang: 'js', src: `import net from 'node:net';
import dgram from 'node:dgram';

// TCP: a connection, then a stream of bytes. Lost data is resent for you.
net.createServer((socket) => {
  socket.on('data', (chunk) => socket.write(chunk));   // echo
}).listen(5000);

const client = net.connect(5000, 'localhost', () => client.write('hello'));
client.on('data', (d) => { console.log('tcp:', d.toString()); client.end(); });

// UDP: no connection. Each message stands alone, and may never arrive.
const server = dgram.createSocket('udp4');
server.on('message', (msg, from) => server.send(msg, from.port, from.address));
server.bind(5001);

const udp = dgram.createSocket('udp4');
udp.on('message', (m) => console.log('udp:', m.toString()));
udp.send('hello', 5001, 'localhost');

// TCP is a STREAM: two writes may arrive as one chunk, or one write as two.
// Send a length first, or use a separator, to know where a message ends.` },
    strong: ['Chooses with the question “**is late data still useful?**”', 'Explains *why* the handshake has three steps.', 'Separates flow control from congestion control.', 'Mentions QUIC, which shows current knowledge.'],
    mistakes: ['“UDP is faster”, without a reason. It avoids the handshake, waiting for lost data and ordering; the wire is the same speed.', 'Saying video *streaming* uses UDP as if it were a fact. Most of it is HTTP.', 'Assuming one `write()` equals one `data` event in TCP.'],
    follow: [
      { q: 'What is TIME_WAIT, and why should I care?', a: 'The side that closes a TCP connection first remembers it for a while, 60 seconds on Linux, so that late packets cannot confuse a new connection. A service opening thousands of short connections can run out of ports. The fix is to **reuse connections** with keep-alive or a pool.' },
      { q: 'What is a SYN flood?', a: 'An attacker sends many SYNs and never finishes the handshake, filling the server’s table of half-open connections. **SYN cookies** solve it: the server stores nothing until the final ACK arrives.' },
      { q: 'How would you make UDP reliable?', a: 'Number the packets, acknowledge them, resend after a timeout, reorder on arrival, and add congestion control. In other words, rebuild much of TCP. In practice, use QUIC rather than writing your own.' },
    ],
    quiz: { q: 'With TCP, packet 3 is lost but 4 and 5 arrive. What does your program see?', options: ['4 and 5 immediately, then 3', 'Nothing after 2 until 3 is resent, then 3, 4, 5', '4 and 5 only', 'An error'], answer: 1, why: 'TCP promises order, so 4 and 5 wait in the receive buffer until the gap is filled: head-of-line blocking.' },
  },
  {
    id: 'http-versions', n: 20, cat: 'net', icon: '🚄', title: 'HTTP/1.1 vs HTTP/2 vs HTTP/3',
    tagline: 'Each version fixed the traffic jam of the one before, and uncovered the next one.',
    asked: ['What did HTTP/2 improve over HTTP/1.1?', 'Why was HTTP/3 needed?', 'What does head-of-line blocking mean?'],
    short: '**HTTP/1.1** handles one request at a time per connection, so browsers open about six. **HTTP/2** mixes many requests on **one** connection (multiplexing) and compresses headers, but one lost TCP packet stalls them all. **HTTP/3** replaces TCP with **QUIC** over UDP: streams are independent, connections start faster, and they survive a change from Wi-Fi to mobile data.',
    idea: [
      "**HTTP/1.1** is a narrow road with one lane: on each connection, the next request must wait for the previous reply. Browsers work around it with about six connections per site. Developers worked around it too, by bundling files, combining icons into one image, and spreading files over several domains.",
      "**HTTP/2** keeps one connection and splits everything into small numbered **frames**. Frames of different responses are mixed, so a big image no longer blocks a small script. It also compresses headers (HPACK), which helps because cookies and headers are repeated on every request. Methods, status codes and URLs are *unchanged*; only the transport is different.",
      "But HTTP/2 moved the problem rather than removing it. TCP sees only one stream of bytes. If **one packet** is lost, TCP holds back *everything* after it, including data for streams that lost nothing. On a good network you never notice. On a poor mobile network, HTTP/2 can be slower than six separate HTTP/1.1 connections.",
      "**HTTP/3** had to change the layer below, and changing TCP in every router and operating system is nearly impossible. So **QUIC** was built on UDP, in user space. Each stream has its own ordering, so a lost packet delays only its own stream. Encryption is built in, and setting up a new connection takes one round trip instead of two.",
      "QUIC connections have an **ID** instead of depending on IP address and port. Leave the house and go from Wi-Fi to 5G: a TCP connection dies, a QUIC connection carries on. The trade-offs: more CPU work than TCP, which has decades of optimisation, and some company networks block UDP, so browsers fall back to HTTP/2.",
    ],
    terms: [
      { t: 'Multiplexing', d: 'Many requests share one connection at the same time.' },
      { t: 'Frame', d: 'A small labelled piece of a message: “part of stream 5”.' },
      { t: 'Head-of-line blocking', d: 'The first in the queue is stuck, so everyone behind is stuck too.' },
      { t: 'HPACK / QPACK', d: 'Header compression in HTTP/2 and HTTP/3.' },
    ],
    example: {
      title: 'The comparison to draw on the whiteboard',
      table: {
        head: ['', 'HTTP/1.1', 'HTTP/2', 'HTTP/3'],
        rows: [
          ['Runs on', 'TCP', 'TCP', 'QUIC (on UDP)'],
          ['Connections per site', 'about 6', '1', '1'],
          ['Requests at once per connection', '1', 'many', 'many'],
          ['Format', 'text', 'binary frames', 'binary frames'],
          ['Handshake (new, TLS 1.3)', '2 round trips', '2 round trips', '1 round trip'],
          ['One lost packet stalls', '1 connection', '**all streams**', '1 stream'],
          ['Wi-Fi → mobile data', 'reconnect', 'reconnect', 'continues'],
        ],
      },
    },
    tryIt: ['Load 30 files with no loss. Count the rounds HTTP/1.1 needs.', 'Turn on “lose one packet” and compare the delayed files for HTTP/2 and HTTP/3.', 'Lower it to 6 files. Does the version still matter?'],
    code: { title: 'Turn on all three (nginx)', lang: 'nginx', src: `server {
  listen 443 ssl;                 # HTTP/1.1 and HTTP/2 over TCP
  listen 443 quic reuseport;      # HTTP/3 over UDP (remember to open UDP 443!)
  http2 on;

  ssl_certificate     /etc/ssl/site.crt;
  ssl_certificate_key /etc/ssl/site.key;
  ssl_protocols       TLSv1.2 TLSv1.3;

  # Tell browsers that HTTP/3 is available, and remember it for a day
  add_header Alt-Svc 'h3=":443"; ma=86400' always;
}

# Check which version you got:
#   curl -sI --http2 https://example.com | head -1     ->  HTTP/2 200` },
    strong: ['Tells it as a story: each version solves the previous bottleneck.', 'Separates HTTP-level blocking (fixed in HTTP/2) from **TCP-level** blocking (fixed in HTTP/3).', 'Notes that the meaning of HTTP did not change.'],
    mistakes: ['Claiming HTTP/2 removed head-of-line blocking completely.', 'Praising server push. Browsers have dropped support; use `preload` or 103 Early Hints.', 'Saying HTTP/3 is unreliable because it uses UDP. QUIC is reliable.'],
    follow: [
      { q: 'Should you still bundle JavaScript with HTTP/2?', a: 'Yes, but less aggressively. Requests are cheap, not free: compression works better on larger files, and a deep chain of imports still costs round trips. Aim for a sensible number of chunks split by route, so that one change does not invalidate everything.' },
      { q: 'Is keep-alive the same as multiplexing?', a: 'No. Keep-alive **reuses** a connection for the next request after the previous one has finished. Multiplexing runs many **at the same time** on one connection.' },
      { q: 'Should services inside a data centre use HTTP/3?', a: 'Usually not. Packet loss is rare there, connections live long, and TCP uses less CPU. HTTP/2, often through gRPC, is the normal choice. HTTP/3 shines for users on unreliable networks.' },
    ],
    quiz: { q: 'On one HTTP/2 connection with 20 streams, a single TCP packet is lost. What happens?', options: ['Only the stream in that packet waits', 'All 20 streams wait for the resend', 'The connection is closed', 'Nothing: HTTP/2 uses UDP'], answer: 1, why: 'TCP delivers one ordered stream of bytes and knows nothing about HTTP/2 streams, so everything after the gap waits.' },
  },
  {
    id: 'api-styles', n: 21, cat: 'net', icon: '🔌', title: 'REST vs gRPC vs GraphQL',
    tagline: 'A public menu, a private hotline, or a buffet with your own plate.',
    asked: ['When would you choose gRPC over REST?', 'What problem does GraphQL solve, and what does it cost?', 'PUT vs PATCH vs POST?'],
    short: '**REST**: resources with URLs and standard HTTP verbs. Simple, easy to cache, works everywhere, and the best default for **public** APIs. **gRPC**: call typed functions using compact binary messages over HTTP/2. Best **between your own services**. **GraphQL**: the client states exactly which fields it wants and gets them in one request. Best when **many different screens** need differently shaped data.',
    idea: [
      "**REST** treats everything as a resource with an address: `/users/7/posts`. The verb says what to do. `GET` reads and must not change anything. `PUT` **replaces** the whole thing, `PATCH` changes part of it, `POST` creates, `DELETE` removes. Because `GET` is safe and has a URL, browsers and CDNs can cache it without extra work.",
      "**Idempotent** is the word to know here: doing it twice gives the same result as once. `GET`, `PUT` and `DELETE` are idempotent, so they are safe to retry. `POST` is not: retry a timed-out `POST /payments` and you may charge twice. That is why payment APIs accept an `Idempotency-Key`.",
      "REST has two everyday annoyances. **Over-fetching**: you want a name and receive forty fields. **Under-fetching**: to build one screen you call `/users/7`, then `/users/7/posts`, then comments for every post. On a phone with 100 ms of delay, each extra round of calls hurts.",
      "**GraphQL** has one endpoint. The client sends a query shaped like the answer it wants and gets exactly that in one round trip. The cost moves to the server: a careless resolver runs one database query per item (the **N+1 problem**, solved by batching with DataLoader), URL-based caching stops working, and you must limit query depth, or a stranger can ask for your whole database.",
      "**gRPC** starts from a contract: a `.proto` file that lists functions and message types. From it you generate client and server code in many languages. Messages are **Protocol Buffers**, binary and small, sent over HTTP/2, with streaming in both directions. The downsides: you cannot read it with your eyes, and browsers need a proxy (gRPC-Web).",
      "They are not enemies. A very common setup is GraphQL or REST **at the edge**, for browsers and partners, and gRPC **inside**, between services.",
    ],
    terms: [
      { t: 'Idempotent', d: 'Repeating it has the same effect as doing it once.' },
      { t: 'N+1 problem', d: 'One query for the list, then one more for every item in it.' },
      { t: 'Protobuf', d: 'Binary format with numbered fields and a schema.' },
      { t: 'BFF', d: 'Backend for frontend: a small API made for one kind of client.' },
    ],
    example: {
      title: 'The same profile screen: user name, last 3 posts, number of comments on each',
      table: {
        head: ['', 'REST', 'GraphQL', 'gRPC'],
        rows: [
          ['Requests', '`GET /users/7`, `GET /users/7/posts`, then 3 × `GET /posts/…/comments`', 'one `POST /graphql`', 'one call to `GetProfile`, if you wrote it'],
          ['Gets only what it needs', 'no', 'yes', 'what the contract says'],
          ['HTTP caching', 'easy', 'needs extra work', 'no'],
          ['Works in a browser', 'yes', 'yes', 'through a proxy'],
          ['Good for', 'public APIs', 'many kinds of clients', 'service to service'],
        ],
      },
      outro: 'A fair point to make: you could also add one REST endpoint for this screen, `GET /profile-screen/7`. That is the **BFF** idea, and it is often the simplest answer.',
    },
    tryIt: ['Select only the user’s name. How many bytes does REST waste?', 'Now select everything. Count the requests and the round trips.', 'Set the delay to 300 ms. Which style feels slowest on a phone?'],
    code: { title: 'One feature, three styles', lang: 'text', src: `# REST: a resource with a URL
GET /users/7/posts?limit=3
200 OK
Cache-Control: max-age=60

# GraphQL: ask for exactly these fields
query {
  user(id: 7) {
    name
    posts(last: 3) { title commentCount }
  }
}

# gRPC: a typed contract, code is generated from it
syntax = "proto3";

service Profiles {
  rpc GetProfile (GetProfileRequest) returns (Profile);
  rpc WatchPosts (GetProfileRequest) returns (stream Post);   // server streaming
}
message GetProfileRequest { int64 user_id = 1; int32 last_posts = 2; }
message Profile { string name = 1; repeated Post posts = 2; }
message Post    { string title = 1; int32 comment_count = 2; }` },
    strong: ['Chooses by **who the client is**: public, many screens, or internal service.', 'Names the cost of each choice, not only the benefit.', 'Gets idempotency right and links it to retries.'],
    mistakes: ['“GraphQL is faster than REST.” It saves round trips; the server may work harder.', 'Returning `200 OK` with `{ "error": … }` in a REST API. Use status codes.', 'Saying `PUT` and `POST` are the same.'],
    follow: [
      { q: 'How do you version an API without breaking clients?', a: 'Prefer changes that only **add**: new optional fields, never rename or remove. When a break is unavoidable, use `/v2/` or a header, run both, measure who still uses v1, and announce a date. In Protobuf, never reuse a field number.' },
      { q: 'Which status codes should I know?', a: '200 OK, 201 created, 204 no content, 301 and 302 redirects, 304 not modified, 400 bad input, 401 not logged in, 403 logged in but not allowed, 404 not found, 409 conflict, 429 too many requests, 500 our bug, 502, 503 and 504 for a broken, overloaded or too-slow upstream.' },
      { q: 'What about WebSockets and server-sent events?', a: 'Those are for when the **server** has to speak first. SSE is one-way, server to client, and simple, which suits notifications and AI text streaming. WebSocket is two-way, which suits chat and games. See Scaling Playbook lesson 35.' },
    ],
    quiz: { q: 'A client times out and wants to retry. Which request is safe to send again without any extra protection?', options: ['`POST /orders`', '`PUT /users/7` with the full object', '`POST /payments`', '`PATCH /counter` with `{ "add": 1 }`'], answer: 1, why: 'PUT replaces the whole resource, so repeating it ends in the same state. The others may create or add twice.' },
  },
];
