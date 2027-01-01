/* Lessons 1–3: how programs talk. */
import { N } from '../../aws/content/helpers.js';

const CURL = `$ curl -v https://shop.com/products
* Host shop.com:443 was resolved.
* IPv4: 93.184.216.34
*   Trying 93.184.216.34:443...
* TLSv1.3 (OUT), TLS handshake, Client hello
* TLSv1.3 (IN), TLS handshake, Certificate
* SSL connection using TLSv1.3
> GET /products HTTP/2
> Host: shop.com
< HTTP/2 200
< content-type: text/html
< cache-control: max-age=60`;

const HANDLER = `app.post('/api/orders', async (req, res) => {
  const user = await userFrom(req.headers.authorization);
  if (!user) return res.status(401).json({ error: 'sign in first' });

  const { item, qty } = req.body;
  if (!item || !(qty > 0)) return res.status(400).json({ error: 'bad input' });

  const order = await orders.create(user.id, item, qty);
  if (!order) return res.status(409).json({ error: 'sold out' });

  res.status(201).json({ orderId: order.id });
});   // the error handler turns anything unexpected into a 500`;

const requestJourney = {
  watch: [
    {
      title: 'One request, from Enter to page',
      intro: 'The lines under the picture are what the `curl -v` tool prints (shortened), so you can try this yourself.',
      modes: [
        {
          id: 'map', label: '🐢 First visit', code: { title: 'Terminal', lang: 'bash', src: CURL },
          scene: {
            nodes: [N('u', 0, 1, '🧑‍💻', 'Your browser', 'the client'), N('dns', 1.5, 0, '📖', 'DNS', 'names to numbers'), N('s', 2, 1, '🖥️', 'Web server', '93.184.216.34'), N('db', 3, 1, '🗄️', 'Database', '')],
            steps: [
              { say: 'You press Enter. The browser needs a number, not a name, so it asks DNS: where is shop.com?', go: [['u', 'dns', 'shop.com?', 'info']], hl: [1] },
              { say: 'DNS answers with an IP address. The answer is remembered for a while.', go: [['dns', 'u', '93.184.216.34', 'ok']], set: { dns: 'ok' }, hl: [2, 3] },
              { say: 'TCP handshake: SYN, SYN-ACK, then your ACK. Hello, hello back, agreed: a full round trip before a single byte of your request.', go: [['u', 's', 'SYN', 'info', 0], ['s', 'u', 'SYN-ACK', 'info', 1]], hl: [4] },
              { say: 'TLS handshake: the server proves it is shop.com with a certificate, and both sides agree a secret key.', go: [['u', 's', 'ACK + hello', 'key', 0], ['s', 'u', 'certificate', 'key', 1]], set: { s: { sub: '🔒 encrypted' } }, hl: [[5, 7]] },
              { say: 'Only now is the actual question asked.', go: [['u', 's', 'GET /products', 'info']], set: { s: 'hot' }, hl: [8, 9] },
              { say: 'The server runs your code, and your code asks the database.', go: [['s', 'db', 'SELECT', 'info', 0], ['db', 's', 'rows', 'ok', 1]] },
              { say: '200 and the HTML come back. The browser reads it and asks for the styles, scripts and images it names.', go: [['s', 'u', '200 + HTML', 'ok']], set: { s: 'ok', u: 'ok' }, hl: [[10, 12]] },
            ],
          },
        },
        {
          id: 'with', label: '⚡ A moment later',
          scene: {
            nodes: [N('u', 0, 1, '🧑‍💻', 'Your browser', 'has a memory'), N('dns', 1.5, 0, '📖', 'DNS', ''), N('cdn', 1.5, 2, '🌍', 'CDN nearby', 'copies of files'), N('s', 2, 1, '🖥️', 'Web server', ''), N('db', 3, 1, '🗄️', 'Database', '')],
            steps: [
              { say: 'The browser still remembers the address, so DNS is skipped.', set: { dns: { s: 'off', sub: 'not asked' } } },
              { say: 'The connection from a moment ago is still open: no TCP or TLS handshake.', go: [['u', 's', 'GET /cart', 'ok', 0], ['s', 'u', '200', 'ok', 1]] },
              { say: 'Images and scripts come from a CDN close to you, or straight from the browser’s own cache.', go: [['u', 'cdn', 'logo.png', 'info', 0], ['cdn', 'u', 'nearby', 'ok', 1]], set: { cdn: 'ok' } },
              { say: 'Same site, a fraction of the waiting. Most speed work is about skipping steps.', set: { u: 'ok' } },
            ],
          },
        },
      ],
    },
  ],
  more: [
    {
      h: 'Where the time goes, and what shortens it',
      table: {
        head: ['Step', 'What it costs', 'What shortens it'],
        rows: [
          ['DNS lookup', 'Nothing when cached, tens of ms otherwise', 'Browser and resolver caches'],
          ['TCP connect', 'One round trip', 'Reusing connections; a server nearby'],
          ['TLS handshake', 'One more round trip (TLS 1.3)', 'Resuming a session; HTTP/3 merges it with connecting'],
          ['Server work', 'Your code and its queries', 'Indexes, caching, fewer calls in a row'],
          ['Download', 'Size ÷ speed of the link', 'Compression, smaller images, a CDN'],
          ['Drawing the page', 'The visitor’s processor', 'Less JavaScript; load hidden parts later'],
        ],
      },
      after: ['Why distance matters: a round trip from London to Sydney is about 250 ms. A new connection needs three of them (TCP, TLS, then the request), so roughly **750 ms pass before the first byte arrives**, however fast your server is.'],
    },
    {
      h: 'The error message tells you which step failed',
      table: {
        head: ['You see', 'Step', 'It means'],
        rows: [
          ['`ENOTFOUND`, `NXDOMAIN`', 'DNS', 'The name has no address: a typo, or a missing record.'],
          ['`ECONNREFUSED`', 'TCP', 'The machine answered, but nothing is listening on that port.'],
          ['`ETIMEDOUT`', 'TCP', 'Silence: a firewall, a wrong address, or the machine is down.'],
          ['Certificate warning', 'TLS', 'Expired, for another name, or signed by someone untrusted.'],
          ['`404`', 'HTTP', 'The server is fine; it has nothing at that path.'],
          ['`500`', 'Your code', 'It threw an error. Read the server logs.'],
          ['`502 Bad Gateway`', 'Proxy', 'The proxy got no usable answer from your app.'],
          ['`504 Gateway Timeout`', 'Proxy', 'Your app was too slow to answer.'],
        ],
      },
    },
  ],
  mistakes: [
    ['Expecting a DNS change to apply at once', 'Old answers stay cached until their TTL runs out. Lower the TTL a day before a planned move.'],
    ['Opening a new connection for every call', 'Each one pays the TCP and TLS round trips again. Use a client that keeps connections alive.'],
    ['Reading every failure as "the server is down"', 'Refused, timed out and 500 point at three different places. Read which one you got.'],
  ],
  asked: [
    ['What happens when you type a URL and press Enter?', 'DNS turns the name into an IP address; TCP connects to port 443; TLS checks the certificate and sets up encryption; the browser sends an HTTP request; the server (usually behind a load balancer) runs code and queries data; the response comes back and the browser draws it, fetching the other files it names. Then say where caching skips steps.'],
    ['What is the difference between 502 and 504?', 'Both come from a proxy or load balancer in front of the app. **502**: the app answered with something broken or closed the connection. **504**: the app did not answer in time.'],
    ['What does HTTP/2 improve?', 'Many requests share one connection at the same time instead of queueing, and headers are compressed. HTTP/3 goes further by running over QUIC, so one lost packet no longer stalls every request.'],
  ],
  checks: [
    { q: 'Visitors far away say the first load is slow, yet your server answers in 20 ms. What helps most?', options: ['A bigger server', 'Serving from places near them, such as a CDN', 'A shorter domain name', 'More database indexes'], answer: 1, why: 'The time is spent crossing the world several times. Only shortening the trip, or making fewer trips, removes it.' },
  ],
};

const httpApis = {
  watch: [
    {
      title: 'One endpoint, five different answers',
      intro: 'The same `POST /api/orders`. Watch which line decides the status code.',
      modes: [
        {
          id: 'map', label: '🧾 Status codes', code: { title: 'orders.js', lang: 'js', src: HANDLER },
          scene: {
            nodes: [N('a', 0, 1, '📱', 'Your app', 'the client'), N('api', 1.5, 1, '🖥️', 'Orders API', ''), N('db', 3, 1, '🗄️', 'Database', '')],
            steps: [
              { say: '201 Created: signed in, input valid, item in stock. The reply carries the new order’s id.', go: [['a', 'api', 'POST', 'info', 0], ['api', 'db', 'insert', 'info', 1], ['api', 'a', '201 + id', 'ok', 2]], set: { api: 'ok' }, hl: [8, 11] },
              { say: '401 Unauthorized: no valid token. It is refused before anything else happens.', go: [['a', 'api', 'no token', 'warn', 0], ['api', 'a', '401', 'bad', 1]], set: { api: 'warn' }, hl: [2, 3] },
              { say: '400 Bad Request: the quantity is missing. Sending the same thing again will fail again.', go: [['a', 'api', 'no qty', 'warn', 0], ['api', 'a', '400', 'bad', 1]], hl: [5, 6] },
              { say: '409 Conflict: the request is fine, but the current state says no. The last one is sold.', go: [['a', 'api', 'POST', 'info', 0], ['api', 'db', 'stock?', 'info', 1], ['api', 'a', '409', 'warn', 2]], hl: [8, 9] },
              { say: '500 or 503: the server itself failed. The caller did nothing wrong, and trying later may work.', go: [['api', 'db', 'insert', 'block', 0], ['api', 'a', '500', 'bad', 1]], set: { db: 'bad', api: 'bad' }, hl: [12] },
            ],
          },
        },
      ],
    },
    {
      title: 'How does the app hear about news?',
      intro: 'HTTP lets only the client start a conversation. There are three common ways round that.',
      modes: [
        {
          id: 'without', label: '🔁 Polling',
          scene: {
            nodes: [N('a', 0, 1, '📱', 'Your app', 'waiting for food'), N('s', 2.5, 1, '🖥️', 'Server', '')],
            steps: [
              { say: 'The app asks: is my order ready? No.', go: [['a', 's', 'ready?', 'info', 0], ['s', 'a', 'no', 'warn', 1]] },
              { say: 'Three seconds later it asks again. Still no.', go: [['a', 's', 'ready?', 'info', 0], ['s', 'a', 'no', 'warn', 1]] },
              { say: 'Thousands of users doing this is a lot of work to deliver no news.', set: { s: { s: 'warn', sub: 'mostly saying no' } } },
              { say: 'At last: yes. It may have been ready for almost three seconds already.', go: [['a', 's', 'ready?', 'info', 0], ['s', 'a', 'yes!', 'ok', 1]], set: { a: 'ok' } },
            ],
          },
        },
        {
          id: 'with', label: '🔌 WebSocket',
          scene: {
            nodes: [N('a', 0, 1, '📱', 'Your app', 'waiting for food'), N('s', 2.5, 1, '🖥️', 'Server', '')],
            steps: [
              { say: 'The app opens one connection and asks to keep it open.', go: [['a', 's', 'upgrade', 'info', 0], ['s', 'a', '101 open', 'ok', 1]] },
              { say: 'While nothing happens, nothing is sent.', set: { s: { sub: 'line held open' } } },
              { say: 'The moment the kitchen finishes, the server pushes the news down the open line.', go: [['s', 'a', 'ready!', 'ok']], set: { a: 'ok', s: 'ok' } },
              { say: 'The price: every waiting user holds a connection, and a dropped one must be reopened.', set: { s: { s: 'warn', sub: '1 line per user' } } },
            ],
          },
        },
        {
          id: 'map', label: '🪝 Webhook',
          scene: {
            nodes: [N('me', 0, 1, '🖥️', 'Your server', ''), N('p', 2.5, 1, '🏦', 'Payment firm', '')],
            steps: [
              { say: 'This one is server to server. You give the other company a URL of yours.', go: [['me', 'p', 'call /hook', 'info']] },
              { say: 'Minutes later the bank confirms, and they call your URL.', go: [['p', 'me', 'POST /hook', 'key']] },
              { say: 'Answer 200 quickly. If you do not, they send it again, so handling a repeat must be safe.', go: [['me', 'p', '200 OK', 'ok']] },
              { say: 'Anyone who finds the URL can call it, so check the signature on every webhook.', set: { me: { s: 'hot', sub: 'checks signature' } } },
            ],
          },
        },
      ],
    },
  ],
  more: [
    {
      h: 'What each method promises',
      table: {
        head: ['Method', 'Means', 'Safe to send twice?'],
        rows: [
          ['`GET`', 'Read', 'Yes: it must change nothing.'],
          ['`POST`', 'Create, or do something', 'No: two calls can make two orders.'],
          ['`PUT`', 'Replace the whole thing', 'Yes: the result is the same.'],
          ['`PATCH`', 'Change part of it', 'Depends: "set name" yes, "add 10" no.'],
          ['`DELETE`', 'Remove', 'Yes: gone stays gone.'],
        ],
      },
    },
    {
      h: 'Designing the URLs',
      code: {
        title: 'Nouns in the URL, the verb in the method', lang: 'http', src: `GET    /users/7/orders              ann's orders
GET    /orders/981                  one order
POST   /orders                      create one
PATCH  /orders/981                  change part of it
DELETE /orders/981                  cancel it
GET    /orders?status=paid&limit=20&after=981    filter and page

Avoid:  POST /getUserOrders        GET /deleteOrder?id=981`,
      },
      after: ['A `GET` that changes data is dangerous: browsers, crawlers and chat link previews fetch URLs without anyone clicking.'],
    },
  ],
  mistakes: [
    ['Answering `200` with `{ "error": ... }`', 'Caches, monitoring and retry logic all read the status code. Send the code that matches what happened.'],
    ['No timeout on calls you make', 'One slow service then ties up your requests until you fall over too.'],
    ['Secrets in the URL', 'URLs are written into server logs, proxy logs and browser history. Put tokens in a header.'],
  ],
  asked: [
    ['PUT or PATCH?', '`PUT` sends the complete new version and replaces what was there. `PATCH` sends only what changes. Repeating a `PUT` is harmless; repeating a `PATCH` is harmless only if the change sets a value rather than adds to it.'],
    ['How do you make a `POST` safe to retry?', 'The client creates a unique **idempotency key** and sends it in a header. The server stores the key with the result, and answers a repeat with that saved result instead of doing the work again.'],
    ['401 or 403?', '**401**: I do not know who you are, so sign in. **403**: I know who you are, and you may not do this.'],
    ['How do you change an API without breaking callers?', 'Add fields freely, never rename or remove them in place. For a breaking change offer a new version (`/v2` or a header), keep the old one while callers move, and tell them when it ends.'],
  ],
  checks: [
    { q: 'A signed-in customer asks for another customer’s order. Which status fits?', options: ['200', '401', '403', '500'], answer: 2, why: 'They are signed in (so not 401) but not allowed. Some APIs answer 404 instead, so as not to reveal that the order exists.' },
  ],
};

const networks = {
  watch: [
    {
      title: 'A packet goes missing',
      intro: 'The same loss, handled two ways.',
      modes: [
        {
          id: 'with', label: '📦 TCP',
          scene: {
            nodes: [N('a', 0, 1, '💻', 'Sender', ''), N('r', 1.5, 1, '📡', 'Router', ''), N('b', 3, 1, '🖥️', 'Receiver', 'waiting')],
            steps: [
              { say: 'The message is cut into three numbered packets. Number 1 arrives.', go: [['a', 'r', '1', 'info', 0], ['r', 'b', '1', 'info', 1]], set: { b: { sub: 'has 1' } } },
              { say: 'A busy router drops number 2.', go: [['a', 'r', '2', 'block']], set: { r: { s: 'warn', sub: 'queue full' } } },
              { say: 'Number 3 arrives. The receiver sees the gap and says it is still waiting for 2.', go: [['a', 'r', '3', 'info', 0], ['r', 'b', '3', 'info', 1], ['b', 'r', 'need 2', 'warn', 2], ['r', 'a', 'need 2', 'warn', 3]], set: { r: { s: '', sub: '' }, b: { sub: 'has 1 and 3' } } },
              { say: 'The sender sends 2 again. Only now does the program receive 1, 2, 3, in order.', go: [['a', 'r', '2', 'ok', 0], ['r', 'b', '2', 'ok', 1]], set: { b: { s: 'ok', sub: '1 2 3 ✓' } } },
            ],
          },
        },
        {
          id: 'map', label: '📡 UDP',
          scene: {
            nodes: [N('a', 0, 1, '🎙️', 'Caller', ''), N('r', 1.5, 1, '📡', 'Router', ''), N('b', 3, 1, '🎧', 'Listener', '')],
            steps: [
              { say: 'A live call sends sound in small packets and asks for no receipts.', go: [['a', 'r', '1', 'info', 0], ['r', 'b', '1', 'info', 1]] },
              { say: 'Packet 2 is lost.', go: [['a', 'r', '2', 'block']] },
              { say: 'Nobody asks for it again. Packet 3 plays on time.', go: [['a', 'r', '3', 'info', 0], ['r', 'b', '3', 'info', 1]], set: { b: { s: 'ok', sub: 'a tiny click' } } },
              { say: 'Waiting for packet 2 would have frozen the call. For live sound, late is worse than lost.' },
            ],
          },
        },
      ],
    },
    {
      title: 'Why a server never sees your laptop’s address',
      intro: 'Network address translation (NAT), as your home router does it.',
      modes: [
        {
          id: 'map', label: '🏠 NAT',
          scene: {
            nodes: [N('l', 0, 0, '💻', 'Laptop', '192.168.0.5'), N('p', 0, 2, '📱', 'Phone', '192.168.0.9'), N('r', 1.5, 1, '📡', 'Home router', '203.0.113.7'), N('s', 3, 1, '🖥️', 'shop.com', '93.184.216.34')],
            steps: [
              { say: 'Both devices have private addresses that mean something only inside your home.', set: { l: 'hot', p: 'hot' } },
              { say: 'The laptop sends a request. The router swaps in its own public address and notes who asked.', go: [['l', 'r', 'from .0.5', 'info', 0], ['r', 's', 'from .113.7', 'info', 1]], set: { l: '', p: '', r: { sub: 'note: laptop' } } },
              { say: 'The reply comes to the router, which checks its note and passes it to the laptop.', go: [['s', 'r', 'reply', 'ok', 0], ['r', 'l', 'to laptop', 'ok', 1]], set: { l: 'ok' } },
              { say: 'A stranger cannot start a conversation with your laptop: the router has no note for them.', go: [['s', 'r', 'unasked', 'block']], set: { l: '' } },
            ],
          },
        },
      ],
    },
  ],
  more: [
    {
      h: 'TCP, UDP and QUIC',
      table: {
        head: ['', 'TCP', 'UDP', 'QUIC'],
        rows: [
          ['Set-up', 'Handshake first', 'None', 'One handshake, encryption included'],
          ['Lost data', 'Resent, kept in order', 'Gone', 'Resent, stream by stream'],
          ['Used for', 'HTTP/1.1, HTTP/2, databases', 'DNS lookups, calls, games', 'HTTP/3 (it runs on top of UDP)'],
        ],
      },
    },
    {
      h: 'Reading an address like `10.0.5.0/24`',
      p: ['The number after the slash says how many bits are fixed. What is left is yours to hand out.'],
      table: {
        head: ['Written', 'Addresses', 'Example range'],
        rows: [
          ['`/32`', '1', 'one exact machine'],
          ['`/24`', '256', '10.0.5.0 to 10.0.5.255'],
          ['`/16`', '65,536', '10.0.0.0 to 10.0.255.255'],
          ['`/8`', 'about 16.7 million', '10.0.0.0 to 10.255.255.255'],
        ],
      },
      after: ['Private ranges are `10.0.0.0/8`, `172.16.0.0/12` and `192.168.0.0/16`. `127.0.0.1`, or `localhost`, always means "this machine itself".'],
    },
    {
      h: 'Commands that show where it breaks',
      code: {
        title: 'Try them', lang: 'bash', src: `dig shop.com +short          # does the name resolve, and to what?
ping 93.184.216.34           # is the machine reachable? (many block ping)
nc -vz db.internal 5432      # is anything listening on that port?
curl -v https://shop.com     # where does an HTTP request stop?
traceroute shop.com          # which routers are in between?
ss -ltnp                     # (Linux) what is listening on this machine?`,
      },
    },
  ],
  mistakes: [
    ['Listening on `127.0.0.1` inside a container', 'Only the container itself can reach it. Listen on `0.0.0.0` to accept connections from outside.'],
    ['Using `localhost` to reach your database from a container', 'There, localhost is the container. Use the database’s service name or address.'],
    ['Deciding a machine is down because ping fails', 'Many networks block ping. Test the port you actually need.'],
  ],
  asked: [
    ['TCP or UDP: how do you choose?', 'TCP when every byte must arrive, in order (web pages, APIs, databases, files). UDP when fresh data matters more than complete data (voice, video calls, games), or for tiny one-off questions such as DNS.'],
    ['Connection refused or connection timed out: what is the difference?', '**Refused**: something answered "no", so the machine is reachable and nothing is listening on the port. **Timed out**: no answer at all, so suspect a firewall, a wrong address or a dead machine.'],
    ['How can one server hold thousands of connections on port 443?', 'A connection is identified by four things: client address, client port, server address and server port. Each client differs in the first two.'],
  ],
  checks: [
    { q: 'What does `10.0.5.0/24` describe?', options: ['24 machines', 'The 256 addresses from 10.0.5.0 to 10.0.5.255', 'Port 24 on one machine', 'A public website'], answer: 1, why: '24 of the 32 bits are fixed, leaving 8 bits, which is 256 addresses.' },
  ],
};

export default { 'request-journey': requestJourney, 'http-apis': httpApis, networks };
