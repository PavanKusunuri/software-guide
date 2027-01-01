/* Real-time questions: APIs, security and concurrency */
export const BACKEND = [
  {
    id: 'secure-api-rate-limit', icon: '🛡️', short: 'Secure APIs, bots & rate limits',
    q: 'Bots are hammering your login and OTP endpoints. How do you secure your APIs and limit the rate?',
    testing: 'Whether you think in **layers**, and whether you know that limiting by IP address alone is weak in both directions.',
    say: "No single measure is enough, so I work in layers. At the edge, a CDN with a web application firewall absorbs floods and blocks known bad traffic before it costs me anything. At the gateway I check the token and apply a rate limit, stored in Redis so that all servers share the same count. For login I limit by account *and* by IP, because attackers rotate IP addresses, and a whole office can share one. OTP is stricter still: a few per phone number per hour, five attempts per code, and a daily spending limit, since every SMS costs money. Inside the API, every endpoint validates its input and checks that this user may access this record. And I monitor failed logins, because a rising curve shows me an attack early.",
    deep: [
      { t: 'Layer 1: the edge', d: 'CDN, DDoS protection and WAF rules. Make sure the origin accepts traffic **only from the CDN**, or attackers will simply go around it to your server’s IP address.' },
      { t: 'Layer 2: rate limits that fit the endpoint', d: 'Reading products: generous. Login: strict. OTP and password reset: very strict. Reply with **429** and a `Retry-After` header. Choose the key with care: user ID or API key if logged in, otherwise a combination of IP, account and device.' },
      { t: 'Layer 3: is it a bot?', d: 'Do not show a CAPTCHA to everyone. Show an invisible challenge, such as Turnstile or reCAPTCHA, only when something looks wrong: many failures, a new device, no mouse or touch activity. Bots keep improving, so treat this as extra cost for the attacker, not as a wall.' },
      { t: 'Layer 4: authentication and authorisation', d: 'Knowing who you are is not the same as knowing what you may do. The most common serious API bug is `/orders/1002` returning somebody else’s order. **Check ownership on the server, on every request.** Hiding a button in React protects nothing.' },
      { t: 'Layer 5: careful input and output', d: 'Validate with a schema and reject unknown fields, or somebody will send `"role": "admin"`. Use parameterised queries, limit body and page size, and return the same message for “wrong password” and “unknown user”, so nobody can test which emails exist.' },
      { t: 'What if Redis is down?', d: 'Decide this beforehand. For product pages, let requests through (**fail open**), since a missing limit is better than a closed shop. For OTP, refuse or use a small in-memory limit (**fail closed**), because that is where abuse costs money.' },
    ],
    table: { head: ['Algorithm', 'How it works', 'Good and bad'], rows: [
      ['Fixed window', 'Count per minute, reset on the minute', 'Simplest. Allows double the limit around the reset'],
      ['Sliding window', 'Count over the last 60 seconds', 'Fair and precise, a little more memory'],
      ['Token bucket', 'Tokens refill steadily, each request takes one', 'Allows short bursts. My usual default'],
      ['Leaky bucket', 'Requests leave at a constant speed', 'Protects a slow system behind it, adds waiting'],
    ] },
    code: { title: 'Token bucket in Redis (atomic, shared by all servers)', lang: 'js', src: `// Lua runs as one step in Redis, so two servers cannot both take the last token
const SCRIPT = \`
local cap, rate = tonumber(ARGV[1]), tonumber(ARGV[2])   -- burst size, tokens per second
local t = redis.call('TIME')
local now = tonumber(t[1]) + tonumber(t[2]) / 1000000
local b = redis.call('HMGET', KEYS[1], 'tokens', 'ts')
local tokens = tonumber(b[1]) or cap
local ts = tonumber(b[2]) or now
tokens = math.min(cap, tokens + (now - ts) * rate)       -- refill for the time passed
local ok = tokens >= 1
if ok then tokens = tokens - 1 end
redis.call('HSET', KEYS[1], 'tokens', tostring(tokens), 'ts', tostring(now))
redis.call('EXPIRE', KEYS[1], math.ceil(cap / rate) + 1)
return { ok and 1 or 0, ok and 0 or math.ceil((1 - tokens) / rate) }\`;

const limit = ({ name, capacity, perSecond, keyOf }) => async (req, res, next) => {
  const key = 'rl:' + name + ':' + keyOf(req);
  const [allowed, retryAfter] = await redis.eval(SCRIPT, 1, key, capacity, perSecond);
  if (allowed) return next();
  res.set('Retry-After', String(retryAfter)).status(429).json({ error: 'Too many requests' });
};

// Two limits on login: one per account, one per IP
app.post('/login',
  limit({ name: 'login-acct', capacity: 5,  perSecond: 5 / 900,
          keyOf: (r) => String(r.body.email).toLowerCase() }),
  limit({ name: 'login-ip',   capacity: 50, perSecond: 50 / 900, keyOf: (r) => r.ip }),
  login);` },
    weak: '“I use JWT, HTTPS and `express-rate-limit`.” With its default memory store, each server counts alone. With 10 servers the real limit is up to 10 times higher.',
    strong: 'Layers, a **shared counter**, a key per account and IP, ownership checks, and a decision about what happens when Redis fails.',
    follow: [
      { q: 'If you lock an account after 5 failures, can I lock out your CEO?', a: 'Yes, and that is why I do not use a hard lock. I slow attempts down, ask for a challenge or a second factor, and let a device that has logged in successfully before continue under its own limit.' },
      { q: 'Behind a load balancer, every request has the same IP. Why?', a: 'The server sees the IP of the load balancer. The client’s address is in `X-Forwarded-For`, but anyone can fake that header. So I configure exactly how many proxies to trust and take the address those added.' },
      { q: 'How do you secure a public API used by your own mobile app?', a: 'Any secret in the app can be extracted, so an API key only identifies the app and does not protect it. Protection comes from user login, limits per user and app attestation (Play Integrity, App Attest) for sensitive actions.' },
    ],
  },
  {
    id: 'jwt-storage-logout', icon: '🔑', short: 'Where do you keep the JWT?',
    q: 'Where do you store the JWT in the browser? And if a user’s token is stolen, how do you log them out?',
    testing: 'Whether you know that a JWT **cannot simply be cancelled**, and whether you understand XSS and CSRF rather than repeating “localStorage is bad”.',
    say: "I use two tokens. The access token is short-lived, around 10 to 15 minutes, and stays in memory only. The refresh token lives longer and sits in an HttpOnly, Secure, SameSite cookie that JavaScript cannot read. On logout I delete the refresh token on the server, and the access token expires by itself within minutes. If I need an immediate block, for example for a stolen account, I also check a session version in Redis. And I rotate the refresh token on every use. If an old one shows up again later, probably two people have it, so I end the whole session. To be honest, for one web app with one backend, a normal server session in a cookie is simpler, and I would start with that.",
    deep: [
      { t: 'localStorage and XSS', d: 'Any script on the page can read localStorage, including a compromised npm package or an analytics tag. The attacker takes the token and uses it from their own computer. An HttpOnly cookie cannot be read. XSS is still bad, because the script can send requests while the page is open, but it cannot carry the token away.' },
      { t: 'Cookies and CSRF', d: 'Browsers attach cookies automatically, so another site could trigger a request in the user’s name. `SameSite=Lax` or `Strict` blocks most of that. For important actions, add a CSRF token or check the `Origin` header.' },
      { t: 'Why a JWT cannot be cancelled', d: 'The server only checks the signature and the expiry date. It does not look anything up. That is the advantage, and also the reason a stolen token works until it expires. Short lifetimes limit the damage. A blocklist works too, but then you have a lookup on every request, which is what JWT was meant to avoid.' },
      { t: 'Refresh rotation', d: 'Every refresh gives a new refresh token and invalidates the old one. If the thief and the user both use it, the second use is visible, and you revoke the family. Allow a grace period of a few seconds, because two browser tabs can refresh at the same moment. In that window the server gives the old token nothing: it only says “try again”.' },
    ],
    table: { head: ['Storage', 'XSS can steal it', 'CSRF risk', 'My use'], rows: [
      ['localStorage', 'Yes', 'No', 'Not for tokens'],
      ['Memory (a variable)', 'Harder, and gone on refresh', 'No', 'Access token'],
      ['HttpOnly cookie', 'No', 'Yes, so use SameSite', 'Refresh token or session'],
    ] },
    code: { title: 'Refresh with rotation and reuse detection', lang: 'js', src: `app.post('/auth/refresh', async (req, res) => {
  const hash = sha256(req.cookies.refresh ?? '');

  // One atomic step: only one caller can turn an unused token into a used one
  const current = await db.markRefreshUsed(hash);   // UPDATE ... WHERE used_at IS NULL RETURNING *
  if (!current) {
    const old = await db.findRefresh(hash);
    // Used a moment ago: most likely a second tab. Give nothing, but keep the session.
    // The client tries again, and by then the browser has the new cookie
    if (old && Date.now() - old.usedAt < 10_000) return res.sendStatus(409);
    if (old) await db.revokeFamily(old.familyId);   // used again later = probably stolen
    return res.clearCookie('refresh', { path: '/auth' }).sendStatus(401);
  }
  if (current.revoked || current.expiresAt < new Date()) return res.sendStatus(401);

  const next = randomBytes(32).toString('base64url');
  await db.saveRefresh({ hash: sha256(next), familyId: current.familyId, userId: current.userId });

  res.cookie('refresh', next, { httpOnly: true, secure: true, sameSite: 'strict', path: '/auth' });
  res.json({ accessToken: signJwt({ sub: current.userId }, { expiresIn: '10m' }) });
});` },
    weak: '“In localStorage, and on logout I delete it.” That deletes the user’s copy. The thief’s copy still works.',
    strong: 'Short access token, HttpOnly refresh token, **rotation**, and the honesty to say when a plain session is better.',
    follow: [
      { q: 'What do you put inside the JWT?', a: 'The user ID, the expiry, the issuer and audience, perhaps a role. Nothing secret, because a JWT is signed and not encrypted, so anyone can decode it. I also avoid detailed permissions, since a change would not take effect until the token expires.' },
      { q: 'How do several services verify the token?', a: 'The login service signs with a private key, and the others verify with the public key from a JWKS URL. That way, a hacked service cannot create tokens. Each one also checks the issuer, the audience and the allowed algorithm.' },
    ],
  },
  {
    id: 'last-item-concurrency', icon: '🎟️', short: 'Two people buy the last item',
    q: 'One item is left. Two customers press “Buy” in the same millisecond. How do you make sure only one gets it?',
    testing: 'Whether you see the gap between **read** and **write**. A lock in your application code does not help when there are ten servers.',
    say: "The dangerous version reads the stock, sees one, and then writes zero, because two requests can both read one. So I let the database make the decision in a single statement: reduce the stock by one *where the stock is greater than zero*. The database locks that row, so the second request waits, checks the condition again, and updates zero rows. Then I tell that customer it is sold out. I do this in the same transaction as creating the order. If payment takes several minutes, I reserve the item with an expiry time instead of holding a lock while someone looks for their credit card.",
    deep: [
      { t: 'Option 1: atomic update', d: '`UPDATE … SET stock = stock - 1 WHERE id = ? AND stock > 0`. One statement, no gap, no extra tools. This is my first choice for counting things. Add `CHECK (stock >= 0)` as a safety net for the code somebody writes next year.' },
      { t: 'Option 2: pessimistic lock', d: '`SELECT … FOR UPDATE` locks the row while you do more complicated checks. Good if conflicts are frequent and the work is short. Never call an external API while holding the lock. To avoid deadlocks, always lock rows in the same order.' },
      { t: 'Option 3: optimistic lock', d: 'Keep a version number and update only if it has not changed since you read it. Nobody waits, but the loser must retry. Good if conflicts are rare, such as two people editing the same document.' },
      { t: 'Reserving during payment', d: 'Insert a reservation that is valid for 10 minutes. Available means stock minus active reservations. A successful payment turns it into an order. If it expires, the item is free again. This is what ticket sites do when they show a countdown.' },
      { t: 'When 100,000 people want one product', d: 'Now everyone waits for the same row. Put a queue or an atomic Redis counter in front to turn most people away quickly, and let the database make the final decision for the few who get through.' },
    ],
    code: { title: 'Wrong, and right', lang: 'js', src: `// WRONG: both requests read stock = 1 before either one writes
const item = await db.items.find(id);
if (item.stock > 0) {
  await db.items.update(id, { stock: item.stock - 1 });
  await db.orders.create({ userId, itemId: id });       // two orders, one item
}

// RIGHT: the check and the change are one step
await db.transaction(async (tx) => {
  const { rowCount } = await tx.query(
    'UPDATE items SET stock = stock - 1 WHERE id = $1 AND stock > 0', [id]);
  if (rowCount === 0) throw new SoldOutError();          // rolls back, no order
  await tx.query('INSERT INTO orders (user_id, item_id) VALUES ($1, $2)', [userId, id]);
});` },
    weak: '“I use a transaction.” A transaction alone does not fix it. At the default isolation level, both can still read one. You need the condition in the update, or a lock.',
    strong: 'You show the gap, close it in **one statement**, and separate a short lock from a longer reservation.',
    follow: [
      { q: 'Would you use a Redis lock for this?', a: 'Not as the only protection. A lock with an expiry can run out while the holder is paused, and then two people believe they have it. It is fine for reducing duplicate work, but the database constraint has to stay the final authority.' },
      { q: 'How do you test it?', a: 'Set the stock to 1, fire 50 requests with `Promise.all` at a real database, and expect exactly one order and a stock of zero. A mocked database would never show this bug.' },
    ],
  },
  {
    id: 'node-event-loop', icon: '🔁', short: 'How Node handles thousands of users',
    q: 'Node.js is single-threaded. How does it serve thousands of users, and when does that stop working?',
    testing: 'The second half of the question. Many people can describe the event loop. Fewer can say **what blocks it** and what they did about it.',
    say: "Your JavaScript runs on one thread, but most of the time an API is not working, it is waiting: for a database, a file or another service. Node hands that waiting to the operating system and continues with the next request. When the answer arrives, the callback is put in a queue, and the event loop runs it. It is like one waiter serving twenty tables: they take the order, give it to the kitchen and go to the next table. It breaks down when the waiter starts to cook. If one request spends two seconds on calculations, every other user waits for those two seconds. So heavy work goes to a worker thread or a queue, and I run one process per CPU core.",
    deep: [
      { t: 'Not everything is one thread', d: 'Network traffic is handled by the operating system without extra threads. File access, DNS lookups with `dns.lookup`, and some crypto and zlib functions use a small pool of **4 threads** by default. So eight password hashes at the same time will wait for each other, even though they are asynchronous.' },
      { t: 'What blocks the loop', d: 'Parsing or stringifying JSON of many megabytes, the `Sync` functions, a regular expression that backtracks badly on hostile input, sorting a huge array, and creating PDFs or images. Note that `async` does not help: an async function with a long loop blocks just as much.' },
      { t: 'The order inside the loop', d: 'After each callback, Node empties the `process.nextTick` queue, then the promise queue, and then moves on to timers, I/O and `setImmediate`. A function that keeps creating new promises can therefore starve timers and I/O.' },
      { t: 'How to notice it', d: 'Measure **event loop delay**. If it goes from 2 ms to 300 ms, something is blocking. A sign is that even your trivial `/health` endpoint gets slow. A CPU profile then shows the function.' },
    ],
    code: { title: 'Blocking, and two ways out', lang: 'js', src: `// BLOCKS EVERYONE: "async" changes nothing, this is pure CPU work
app.get('/report', async (req, res) => res.send(buildHugePdf(await load(req.query.id))));

// OPTION A: a pool of worker threads, for when the user waits for the result
import Piscina from 'piscina';
const pool = new Piscina({ filename: new URL('./pdf-worker.js', import.meta.url).href });
app.get('/report', async (req, res) => {
  res.type('pdf').send(Buffer.from(await pool.run({ id: req.query.id })));
});

// OPTION B: a queue, for long jobs. Answer now, work later in another process.
app.post('/reports', async (req, res) => {
  const job = await reports.add('pdf', { id: req.body.id });
  res.status(202).json({ jobId: job.id });
});

// WATCH IT: alert when the 99th percentile goes above 100 ms
import { monitorEventLoopDelay } from 'node:perf_hooks';
const h = monitorEventLoopDelay(); h.enable();
setInterval(() => { metrics.gauge('loop_p99_ms', h.percentile(99) / 1e6); h.reset(); }, 10_000);` },
    weak: '“Node is non-blocking and asynchronous.” That is the slogan. It is non-blocking until your code blocks it.',
    strong: 'You explain **waiting versus working**, name real blockers, and know how to measure loop delay.',
    follow: [
      { q: 'Is `Promise.all` running things in parallel?', a: 'The waiting overlaps, so three 100 ms calls take about 100 ms and not 300. The JavaScript itself still runs one piece at a time. And with 10,000 items it will flood your database, so I limit it to perhaps 10 at once.' },
      { q: 'When would you not use Node?', a: 'For services that are mainly calculation, such as video processing or heavy data analysis. Go, Java, Rust or Python with native libraries fit better. I would keep Node for the API and give the heavy part its own service.' },
    ],
  },
];
