/* Real-time questions, third batch: Node.js in production. */
export const NODE3 = [
  {
    id: 'graceful-shutdown', icon: '🛬', short: 'Errors during every deploy',
    q: 'With each deployment, a few users get errors for some seconds, even though we have several instances. What is going wrong in our Node service?',
    testing: 'Whether you know what happens to a Node process **between “please stop” and “dead”**. Most services simply let requests die there.',
    say: "The old instance is stopped while it is still answering requests. In Kubernetes, the process gets a SIGTERM and by default has 30 seconds to finish. If we do not handle this signal, Node ends at once and cuts off every running request. So on SIGTERM I do three things in order: first keep working for a few seconds, because the load balancer needs a moment to notice that we are leaving. Then stop accepting new connections and finish the running requests. Then close the database connections and exit. With a time limit, so that one hanging request does not block everything. And I make sure that the signal really reaches Node, because if the container starts with `npm start`, it often does not.",
    deep: [
      { t: 'The surprising part: wait first', d: 'Kubernetes sends SIGTERM and removes the pod from the list of addresses **at the same time**. For a short while, new requests still arrive. If you close the door immediately, they get “connection refused”. So continue for about 5 seconds, and only then close it.' },
      { t: 'What server.close() does', d: 'It accepts no new connections and waits for the open ones. Browsers and load balancers keep connections open for reuse, and in old Node versions these could block the shutdown. Since Node 19, idle ones are closed automatically. In Node 18, call `server.closeIdleConnections()` as well.' },
      { t: 'The signal does not arrive', d: 'With `CMD npm start`, npm or a shell is the main process, and the signal may not be passed on to Node. Then nothing happens for 30 seconds, followed by a hard kill. Use `CMD ["node", "server.js"]`.' },
      { t: 'Not only HTTP', d: 'Queue workers: take no new job and finish the current one. WebSockets: tell the clients to reconnect, with a random delay. Timers: stop them. Logs and traces: send what is still in memory.' },
      { t: 'The other half: starting', d: 'The new instance must receive traffic only when it is ready, with the database connected and configuration loaded. That is what the **readiness** check is for. Without it, the errors move from stopping to starting.' },
    ],
    flow: ['SIGTERM', 'Keep serving ~5 s', 'Stop new connections', 'Finish running requests', 'Close DB and queue', 'Exit 0'],
    code: { title: 'A clean shutdown', lang: 'js', src: `import { setTimeout as sleep } from 'node:timers/promises';
const server = app.listen(3000);
let stopping = false;

async function shutdown(signal) {
  if (stopping) return;                       // the signal can come twice
  stopping = true;
  log.info({ signal }, 'shutting down');

  // Safety net: must be shorter than the 30 s Kubernetes gives us
  setTimeout(() => { log.error('shutdown took too long'); process.exit(1); }, 25_000).unref();

  await sleep(5_000);                          // the load balancer is still sending requests
  await new Promise((done) => server.close(done));   // finish what is running
  await worker.close();                        // finish the current job, take no new one
  await pool.end();                            // the database comes last: requests needed it
  process.exit(0);
}

process.on('SIGTERM', () => shutdown('SIGTERM'));   // Kubernetes, Docker
process.on('SIGINT',  () => shutdown('SIGINT'));    // Ctrl+C` },
    weak: '“We deploy at night, when there are few users.” Then few users get errors. And you cannot fix anything during the day.',
    strong: 'You know the order **wait, close, finish, disconnect**, and check that the signal arrives at all.',
    follow: [
      { q: 'A request takes 10 minutes, for example an export. What now?', a: 'It should not be an HTTP request at all. I put it into a queue as a job that saves its progress. If the worker is stopped, another one continues or starts it again. No shutdown period is long enough for work like that.' },
      { q: 'Liveness and readiness: what is the difference?', a: 'Readiness asks: “May I send you traffic?” If not, the pod only gets no requests. Liveness asks: “Are you stuck?” If yes, it is restarted. Never check the database in the liveness check, or a short database problem restarts all pods at once.' },
    ],
  },
  {
    id: 'random-502', icon: '🎲', short: 'Random 502 behind the load balancer',
    q: 'Behind our AWS load balancer, about one request in ten thousand gets a 502. There is nothing in the Node logs. How do you find the reason?',
    testing: 'Whether you can work out a problem **between** two systems. The missing log entry is the most important clue.',
    say: "If there is nothing in our logs, the request probably never reached our code. So I look at the connection between the load balancer and Node. The classic reason is the keep-alive timeout. The load balancer reuses connections and keeps them for 60 seconds by default. Node closes an unused connection after 5 seconds, in all versions before 27. Sometimes the load balancer sends a request at the very moment Node is closing the connection, and then the user gets a 502. The fix is one line: Node has to wait *longer* than the load balancer, for example 65 seconds. Then it is always the load balancer that closes, and it knows about it.",
    deep: [
      { t: 'Why connections are reused', d: 'Opening a new connection costs time. So the load balancer keeps it open after the answer and uses it for the next request. Both sides have their own limit for how long they keep an unused one.' },
      { t: 'The race', d: 'Node decides after 5 seconds: “not used, I am closing it.” At the same millisecond, the load balancer sends a request on this connection. It arrives at a closed door. The load balancer cannot know whether Node had already started on it, so it reports a 502.' },
      { t: 'Why it is so rare', d: 'It needs a pause of almost exactly 5 seconds on one connection. With much traffic there are no pauses, with little traffic few requests. Therefore it happens most often in quiet hours, which confuses everyone.' },
      { t: 'The rule', d: 'The side that **sends** the requests should be the one that closes. So the timeouts must get longer from the outside to the inside: load balancer 60 seconds, Node 65 seconds.' },
      { t: 'How to prove it', d: 'In the load balancer’s access log, look at the 502 entries: there is no status from the target, only from the load balancer itself. Then change the timeout and watch the number for a few days. If it goes to zero, that was it.' },
    ],
    table: { head: ['Code', 'What it says', 'Where to look'], rows: [
      ['500', 'Your code received it and failed', 'Application logs'],
      ['502', 'The connection to your app was closed or the answer was invalid', 'Crashes, keep-alive timeouts, restarts'],
      ['503', 'No healthy instance is available', 'Health checks, number of instances'],
      ['504', 'Your app did not answer in time', 'Slow queries, blocked event loop, exhausted pool'],
    ] },
    code: { title: 'The fix', lang: 'js', src: `const server = app.listen(3000);

// Load balancer idle timeout: 60 s (the AWS ALB default).
// Node's default is 5 s up to version 26, and 65 s from version 27.
// Set it yourself, so that it does not depend on the version:
server.keepAliveTimeout = 65_000;` },
    weak: '“I add a retry in the frontend.” It hides the problem, and with a POST you may create an order twice.',
    strong: 'You use the **missing log** as a clue, know the two timeouts, and can say why the inner one has to be longer.',
    follow: [
      { q: 'What if there were many 502s at once instead of a few?', a: 'Then I would think of a crash first: the process ends, all its connections break, and it starts again. I look at the number of restarts, the memory limit and the last lines before the restart. Rare and evenly spread points to timeouts. Many at once points to crashes or deployments.' },
      { q: 'Can the same thing happen when Node calls another service?', a: 'Yes, the other way round. If my HTTP agent reuses a connection that the other server is just closing, I get `ECONNRESET`. There I keep unused connections for a shorter time than the other side does, and repeat requests that are safe to repeat.' },
    ],
  },
  {
    id: 'unhandled-rejection', icon: '💣', short: 'One bad request kills the server',
    q: 'A single request with a missing field crashes our entire Express server, and all other users lose their connection. How can one request do that, and how should error handling look?',
    testing: 'Whether you know how errors travel in **async code**, and the difference between an expected error and a real bug.',
    say: "Probably an async route handler throws an error and nobody catches it. In Express 4, an error in an async function does not reach the error handler. It becomes an unhandled rejection, and since version 15 Node ends the whole process in that case. Express 5 passes such errors on automatically, so updating solves a large part. In Express 4, I need a small wrapper. Beyond that, I separate two kinds of errors. Expected ones, such as invalid input or not found, get a clear 4xx answer. Everything else is a bug: the user gets a neutral 500 with a request ID, and we get the details in the log. For anything that still slips through, I log it and restart cleanly. I do not just continue.",
    deep: [
      { t: 'Why try/catch sometimes misses it', d: '`try { save() } catch {}` without `await` catches nothing. The function returns a promise, the `try` block is finished, and the error comes later when nobody is listening. The same is true for errors in `setTimeout` and in events.' },
      { t: 'Expected or bug?', d: '**Expected:** wrong input, no permission, payment refused. This is normal, handle it and continue. **Bug:** `undefined is not a function`. The program is in a state you did not plan. Do not handle both in the same way.' },
      { t: 'Why not simply continue?', d: 'You could catch `uncaughtException` and go on. But perhaps a transaction is half finished or a connection was never returned. The Node documentation says clearly that it is not safe to continue. Log it, stop cleanly, and let the platform start a new process.' },
      { t: 'One place for errors', d: 'Routes only throw. One error handler at the end decides on the status code, the text and the log level. Then every answer looks the same, and nobody accidentally sends a stack trace with SQL to the user.' },
      { t: 'Check the input at the door', d: 'The missing field should have been a 400 before your logic even started. With a schema for each route, a large part of these bugs disappears.' },
    ],
    code: { title: 'One place for all errors', lang: 'js', src: `class AppError extends Error {               // expected: the user may read the message
  constructor(status, code, message) { super(message); this.status = status; this.code = code; }
}

// Express 4 only: pass rejected promises on. Express 5 does this by itself.
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

app.get('/orders/:id', wrap(async (req, res) => {
  const order = await orders.findForUser(req.params.id, req.user.id);
  if (!order) throw new AppError(404, 'ORDER_NOT_FOUND', 'We could not find this order.');
  res.json(order);
}));

// Last middleware, always with FOUR parameters: that is how Express recognises it
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);     // the answer has already started
  const expected = err instanceof AppError;
  log[expected ? 'warn' : 'error']({ err, requestId: req.id }, 'request failed');
  res.status(expected ? err.status : 500).json({
    code: expected ? err.code : 'INTERNAL_ERROR',
    message: expected ? err.message : 'Something went wrong. Please try again.',
    requestId: req.id,
  });
});

// Safety net: something slipped through. Log it and leave, do not carry on.
process.on('uncaughtException', (err) => {   // unhandled rejections arrive here too
  log.fatal({ err }, 'unexpected error, restarting');
  process.exit(1);
});` },
    weak: '“I add `process.on("uncaughtException", () => {})` so it does not crash.” Now it does not crash. It is broken and keeps running, and you see nothing.',
    strong: 'You know why the error was lost (**async in Express 4**), separate expected errors from bugs, and restart after unknown ones.',
    follow: [
      { q: 'Restarting ends all other running requests too. Is that not bad?', a: 'It is the smaller evil, and there are several instances. I can improve it: stop accepting new requests, give the running ones a few seconds, then exit. But it must not become the normal case. If it happens every day, the bug has to be fixed.' },
      { q: 'Promise.all or Promise.allSettled?', a: '`Promise.all` fails as soon as one fails. The others continue running, but you do not get their results. I use it if I need everything. `allSettled` waits for all and tells me about each one. I use it for a dashboard where one missing box is not a problem.' },
    ],
  },
  {
    id: 'big-export-streams', icon: '🌊', short: 'CSV export crashes the server',
    q: 'The CSV export works with 1,000 orders. With 2 million orders, the Node process runs out of memory. How do you build it properly?',
    testing: 'Whether you have understood **streams and backpressure**, one of Node’s greatest strengths, or have only heard the words.',
    say: "At the moment we load all 2 million rows into memory, build one huge string and then send it. Instead, I let the data flow through: read a few hundred rows from the database, turn them into CSV, send them, and take the next ones. Then memory stays about the same for a thousand rows or ten million. The important detail is backpressure. If the user has a slow connection, we have to read more slowly from the database as well, or the data piles up in memory again. `pipeline` from Node does that for me, and it cleans up if the user cancels the download. But if the export takes several minutes, I would run it as a background job, save the file to S3, and send a link.",
    deep: [
      { t: 'What backpressure is', d: 'The database delivers 50 MB per second, the user’s phone accepts 1 MB. Without a brake, 49 MB per second pile up in your memory. With backpressure, the slow side says “wait”, and this goes all the way back to the database.' },
      { t: 'Why pipeline and not pipe', d: 'With `a.pipe(b).pipe(c)` errors are not passed on, and if the user cancels, the database query may stay open. After some of these, no connection is left. `pipeline` closes **everything** as soon as one part ends or fails.' },
      { t: 'The error in the middle', d: 'After the first bytes, the status 200 has already been sent, and you cannot make a 500 out of it. `pipeline` breaks the connection, so the browser shows a failed download. That is right: a file that is incomplete and looks complete would be much worse.' },
      { t: 'Consider the database too', d: 'A long query holds a connection the whole time. Use a cursor, read from a replica, and limit how many exports run at once. Otherwise ten exports block the pool for everyone.' },
      { t: 'The small CSV traps', d: 'Commas, quotation marks and line breaks in a value need quoting. And a value that starts with `=`, `+`, `-` or `@` can be executed as a formula in Excel. If the values come from users, make them harmless.' },
    ],
    code: { title: 'Constant memory, however many rows', lang: 'js', src: `import { pipeline } from 'node:stream/promises';
import { Transform } from 'node:stream';
import QueryStream from 'pg-query-stream';

const cell = (value) => {
  let s = String(value ?? '');
  const isNumber = /^-?\\d+(\\.\\d+)?$/.test(s);                        // -12.50 is harmless
  if (!isNumber && /^[=+\\-@\\t\\r]/.test(s)) s = "'" + s;             // no formulas in Excel
  return /[",\\r\\n]/.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s;
};

app.get('/orders.csv', async (req, res) => {
  const client = await replicaPool.connect();
  try {
    const rows = client.query(new QueryStream(
      'SELECT id, customer, total FROM orders WHERE shop_id = $1 ORDER BY id',
      [req.user.shopId], { batchSize: 500 }));

    const toCsv = new Transform({
      writableObjectMode: true,
      transform(row, _enc, done) { done(null, [row.id, row.customer, row.total].map(cell).join(',') + '\\n'); },
    });

    res.attachment('orders.csv');
    res.write('id,customer,total\\n');
    await pipeline(rows, toCsv, res);          // slows down with the user, cleans up on cancel
  } catch (err) {
    if (err.code !== 'ERR_STREAM_PREMATURE_CLOSE') log.error({ err }, 'export failed');
    if (!res.headersSent) res.sendStatus(500);
  } finally {
    client.release();                          // always, or the pool runs empty
  }
});` },
    weak: '“I set `--max-old-space-size` to 8 GB.” Then it works for one export. Two users at the same time, and it crashes again.',
    strong: 'Data **flows through instead of being collected**, you explain backpressure with an example, and suggest a background job for long exports.',
    follow: [
      { q: 'And the other way: a user uploads a CSV with 2 million rows?', a: 'The same idea backwards. Save the file directly to S3, then a worker reads it as a stream, checks every row, and writes in batches of about 1,000. Wrong rows go into an error file that the user can download, instead of stopping everything because of row 14.' },
      { q: 'How do you notice that memory is the problem?', a: 'The graph rises steeply during the export, then the process ends with “JavaScript heap out of memory”, or in Kubernetes with exit code 137. To test it, I run an export with real amounts of data and a small memory limit.' },
    ],
  },
  {
    id: 'pool-exhausted', icon: '🚰', short: 'Database pool runs empty',
    q: 'After some hours, every request in our Node API hangs, although CPU and database are almost idle. After a restart, everything is fine for a few hours. What do you suspect?',
    testing: 'Whether you recognise **a leak of connections**, not of memory. And whether you can write a transaction that returns its connection in every case.',
    say: "Almost idle, but everything hangs: that means the requests are waiting for something. My first suspect is the database pool. Somewhere, a connection is taken and not returned, probably only when an error occurs, because then the line with `release` is skipped. The pool has 10 connections by default. Each error costs one, and after the tenth nobody gets one any more. To confirm it, I look at the pool's numbers: total 10, idle 0, waiting growing. And in PostgreSQL I see connections with the state “idle in transaction”. The fix is `release` in a `finally` block. Better still is one helper function for transactions, so nobody has to remember it. And a timeout, so that requests fail quickly instead of hanging.",
    deep: [
      { t: 'What a pool is', d: 'Opening a database connection is expensive. So you keep ten open and lend them out. A request takes one, uses it, and brings it back. If one is not brought back, it is lost until the restart.' },
      { t: 'Why it takes hours', d: 'Only the *error path* has the bug. If it happens three times a day, the tenth one is gone after three days. This is why such bugs never appear in a test.' },
      { t: 'The default setting makes it worse', d: 'In `pg`, there is no limit for how long you wait for a free connection. So the request waits **forever**, without an error and without a log. Set `connectionTimeoutMillis`, and the problem becomes visible after a few seconds.' },
      { t: 'The second common mistake', d: 'A transaction with `pool.query("BEGIN")`, then `pool.query("UPDATE…")`. Every call can get a *different* connection. Then `BEGIN` is on one and `UPDATE` on another, and you have no transaction at all. In a transaction, always use the same client.' },
      { t: 'Do not call others while holding one', d: 'If you call a payment service inside the transaction and it takes 10 seconds, the connection is blocked for 10 seconds. With 10 connections, you can then handle one request per second. Do the call before or after.' },
    ],
    code: { title: 'A helper that cannot forget', lang: 'js', src: `const pool = new Pool({
  max: 10,
  connectionTimeoutMillis: 3_000,       // fail after 3 s instead of hanging forever
  statement_timeout: 10_000,
  idle_in_transaction_session_timeout: 15_000,   // PostgreSQL ends forgotten transactions
});

// BUG: if the second query fails, release() is never reached
const client = await pool.connect();
await client.query('BEGIN');
await client.query('UPDATE accounts SET balance = balance - 100 WHERE id = 1');   // throws
await client.query('COMMIT');
client.release();

// FIX: one helper, used everywhere
export async function transaction(work) {
  const client = await pool.connect();
  let broken;
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK').catch((e) => { broken = e; });
    throw err;
  } finally {
    client.release(broken);             // a broken connection is thrown away, not reused
  }
}

// Watch it: "waiting" should be 0 nearly all the time
setInterval(() => metrics.gauge('db_waiting', pool.waitingCount), 5_000).unref();` },
    weak: '“I increase the pool to 100.” Then it takes ten times as long until it hangs. And 5 instances with 100 each are more than PostgreSQL allows by default (100).',
    strong: 'You conclude from “**idle but hanging**” that something is waiting, know the error path as the cause, and set a timeout.',
    follow: [
      { q: 'How large should the pool be?', a: 'Smaller than most people think. 10 connections with queries of 5 ms can do about 2,000 queries per second. I calculate from the other side: what the database allows, divided by the number of instances, with a reserve for deployments, when old and new ones run at the same time.' },
      { q: 'We have 200 instances. Now what?', a: 'Then even 5 connections each are too many. I put PgBouncer in between. Many clients share a few real connections, and each one is assigned only for the length of a transaction. I then have to avoid things that are tied to one session, such as session-level advisory locks.' },
    ],
  },
  {
    id: 'websocket-scaling', icon: '📡', short: 'Chat breaks with two servers',
    q: 'Our chat works perfectly with one Node server. With a second one, half of the messages do not arrive. Why, and how do you scale it?',
    testing: 'Whether you see that the server **has a memory**. This is the point where “just add more servers” stops working.',
    say: "Each server knows only its own connections. If Asha is connected to server 1 and Ravi to server 2, server 1 looks for Ravi in its list, does not find him, and the message is lost. The servers need to talk to each other. The usual way is Redis Pub/Sub: server 1 publishes the message, all servers receive it, and server 2 delivers it to Ravi. With Socket.IO, there is a ready adapter for that. But one thing is important to me: Redis Pub/Sub forgets. If Ravi is in a tunnel at this moment, the message is gone. So I save each message in the database *first* and then send it. When Ravi comes back, his app says which message it saw last and gets the rest.",
    deep: [
      { t: 'State in memory', d: 'The list of connections, who is online, in which room: everything in the memory of one process. That is fine with one server. With two, each one knows half of the truth.' },
      { t: 'Save first, then send', d: 'WebSocket is the quick way, the database is the truth. If the delivery fails, nothing is lost, only later. Do it the other way round, and messages can disappear that the sender believes to be sent.' },
      { t: 'Catching up', d: 'Each message in a room gets an increasing number. When reconnecting, the client says “I have up to 1,482”. The server sends 1,483 and later. The client also notices gaps and duplicates this way.' },
      { t: 'Sticky sessions', d: 'Socket.IO may start with normal HTTP requests that belong together and must reach the *same* server, otherwise there is an error 400. So the load balancer needs sticky sessions. If you only allow WebSockets, that is not necessary, because one connection stays with one server anyway.' },
      { t: 'When a server restarts', d: '20,000 clients lose the connection and all return in the same second. That can bring down the next server. The clients have to wait a random time and longer after each attempt.' },
      { t: 'Dead connections', d: 'If a phone loses its network, the server is not told. It believes for minutes that Ravi is online. A regular ping, with a disconnect if no answer comes, keeps the list honest.' },
    ],
    flow: ['Asha sends', 'Server 1 saves in DB (no. 1483)', 'Publish to Redis', 'All servers receive it', 'Server 2 has Ravi', 'Deliver', 'Offline? Catches up later'],
    code: { title: 'Socket.IO across several servers', lang: 'js', src: `import { createAdapter } from '@socket.io/redis-adapter';
const pub = createClient({ url: process.env.REDIS_URL });
const sub = pub.duplicate();
await Promise.all([pub.connect(), sub.connect()]);

const io = new Server(httpServer, {
  adapter: createAdapter(pub, sub),       // io.to(room) now reaches ALL servers
  transports: ['websocket'],              // no long polling = no sticky sessions needed
});

io.on('connection', (socket) => {
  socket.on('join', async ({ roomId, lastSeen }, reply) => {
    if (!await isMember(socket.data.userId, roomId)) return reply({ error: 'forbidden' });
    await socket.join(roomId);                                   // join first, so nothing is missed
    reply({ missed: await db.messagesAfter(roomId, lastSeen) }); // then catch up
  });

  socket.on('send', async ({ roomId, id, text }, reply) => {
    if (!await isMember(socket.data.userId, roomId)) return reply({ error: 'forbidden' });
    // id comes from the client: sending it again does not create a second message
    const message = await db.saveMessage({ id, roomId, text, userId: socket.data.userId });
    io.to(roomId).emit('message', message);
    reply({ ok: true, seq: message.seq });                       // "saved": show one tick
  });
});` },
    weak: '“I use sticky sessions.” They keep Asha on server 1 and Ravi on server 2. The two still cannot talk to each other.',
    strong: 'You explain **who knows whom**, connect the servers, save before sending, and have an answer for people who were offline.',
    follow: [
      { q: 'Do you always need WebSockets?', a: 'No. If only the server sends, such as notifications or a progress bar, Server-Sent Events are simpler: normal HTTP, and the browser reconnects by itself. If an update every 30 seconds is enough, simple polling is the best choice. I use WebSockets when both sides send often.' },
      { q: 'How do you show who is online?', a: 'In Redis, with an expiry time: “user 5 is online”, valid for 60 seconds, renewed with every ping. If a server crashes, the entries expire by themselves. If I only deleted them on disconnect, users would stay online forever after a crash.' },
    ],
  },
  {
    id: 'request-tracing-logs', icon: '🔦', short: 'Find one user’s failed request',
    q: 'A customer writes: “At 14:05 my order failed.” Our logs have two million lines per hour, and they all say “Error saving order”. How do you find this request, and what do you change so it is easier next time?',
    testing: 'Whether you write logs for **the person who has to search in them at night**. That person is usually yourself.',
    say: "Today I would search by time, user and endpoint, and hope there is something useful. To make it easy next time, each request gets an ID right at the beginning. This ID is in every log line, goes along to every other service, and is shown to the user in the error message. The customer then writes “error, ID 7f3a”, and I have everything in one search. In Node, I use `AsyncLocalStorage` for that, so I do not have to pass the ID through every function. And I write logs as JSON with fields, not as sentences, so I can filter: all errors of this customer, from this version, that took longer than two seconds.",
    deep: [
      { t: 'Why the ID is not trivial in Node', d: 'Node handles many requests in one thread, mixed together. A global variable `currentRequestId` would be overwritten by the next request after the first `await`. `AsyncLocalStorage` gives each request its own small memory that stays with it through all async calls.' },
      { t: 'Fields, not sentences', d: '`"Order 17 failed for user 5"` can only be searched as text. `{ "msg": "order failed", "orderId": 17, "userId": 5, "ms": 2300 }` can be filtered, counted and shown in a graph.' },
      { t: 'What does not belong in a log', d: 'Passwords, tokens, card numbers, complete request bodies with personal data. Logs are kept for a long time and read by many people. Configure the logger to remove such fields **automatically**.' },
      { t: 'One line at the end of each request', d: 'Method, route, status, duration, user, version. This single line answers most questions. Ten lines of “entering function” cost money and hide the important one.' },
      { t: 'Logs, metrics, traces', d: '**Metrics** say *that* something is wrong (error rate 5 percent). **Traces** say *where* (the payment service takes 3 seconds). **Logs** say *why* (card declined, code 51). With the same ID you can jump from one to the next. OpenTelemetry is the common standard for this.' },
    ],
    code: { title: 'An ID in every line, without passing it on', lang: 'js', src: `import { AsyncLocalStorage } from 'node:async_hooks';
import { randomUUID } from 'node:crypto';
import pino from 'pino';

const context = new AsyncLocalStorage();

export const log = pino({
  // Added to every line automatically. The copy matters: pino writes into this object
  mixin: () => ({ ...context.getStore() }),
  redact: ['password', 'token', '*.password', '*.token', 'headers.authorization'],
});

app.use((req, res, next) => {
  const incoming = req.get('x-request-id');              // from another service of ours
  const requestId = /^[\\w-]{8,64}$/.test(incoming ?? '') ? incoming : randomUUID();
  const start = performance.now();
  res.set('x-request-id', requestId);

  res.on('finish', () => log.info({
    requestId, method: req.method, route: req.route?.path, status: res.statusCode,
    ms: Math.round(performance.now() - start), userId: req.user?.id,
  }, 'request done'));

  context.run({ requestId }, next);                      // everything after this knows the ID
});

// Deep inside, three files further down. Nobody passed an ID to this function:
async function saveOrder(order) {
  log.info({ orderId: order.id }, 'saving order');       // contains requestId
}` },
    weak: '“I add more `console.log`.” Two million lines become four million. The problem was not too few lines, but that they do not belong together.',
    strong: 'An **ID per request** that the customer also sees, logs with fields, and no secrets in them.',
    follow: [
      { q: 'Our logs cost more than our servers. What do you do?', a: 'I look at which lines are the most frequent. Often three messages make up most of it. Successful requests I keep only partly, for example 5 percent, and errors always. Debug lines are off in production, but I can turn them on for one user for a limited time.' },
      { q: 'How do you pass the ID on through a queue?', a: 'I put it into the message as a field. The worker starts its own context with it. Then I see in one search the click, the API call, and the email that was sent two minutes later.' },
    ],
  },
  {
    id: 'node-framework-choice', icon: '🏛️', short: 'Express, Fastify or NestJS?',
    q: 'You are starting a new Node backend. Express, Fastify or NestJS? And how do you structure the code so that it is still good in three years?',
    testing: 'Whether you see that **the structure matters more than the framework**. And whether you can choose for a team, not only for yourself.',
    say: "It depends mainly on the team. If many developers with different backgrounds work on it for years, I choose NestJS, because it gives a structure and everyone finds their way. For a small team or a small service, I choose Fastify: it is lean, checks input with a schema, and handles async errors well. Express is the best known and still completely fine, especially if a project already uses it. But in most projects the framework is not what makes it slow. The database is. More important is how I separate the code: the route deals with HTTP, the service contains the business rules and knows nothing about HTTP, and one layer talks to the database. Then I can test the rules without a server, and could even replace the framework.",
    deep: [
      { t: 'What NestJS costs', d: 'Decorators, modules, dependency injection: a new developer needs some weeks. For a service with five routes that is too much. For a system with 200 routes and 15 developers, it saves discussions about where things belong.' },
      { t: 'Benchmarks', d: '“Fastify is several times faster” is measured with an empty answer. If your route waits 20 ms for the database, the difference between 0.05 and 0.1 ms for the framework does not matter. Do not decide by that number alone.' },
      { t: 'Three layers are enough', d: '**Route:** reads the request, checks the input, sends the answer. **Service:** the rules, such as “an order can be cancelled only before shipping”. **Repository:** the queries. The rule is: the service never sees `req` or `res`.' },
      { t: 'Folders by topic', d: '`orders/`, `payments/`, `users/`, each with its route, service and tests. Not `controllers/` with 60 files. If you work on orders, everything is in one place. And if you want to move payments out later, it is one folder.' },
      { t: 'Check configuration at the start', d: 'If `DATABASE_URL` is missing, the program should stop immediately with a clear message, and not fail with the first customer. A small schema for the environment variables does that.' },
    ],
    table: { head: ['', 'Express', 'Fastify', 'NestJS'], rows: [
      ['What it is', 'Minimal, you decide everything', 'Lean, with schemas and plugins', 'Complete framework with fixed structure'],
      ['Checking input', 'Add it yourself', 'Built in with JSON Schema', 'Built in through pipes'],
      ['Async errors', 'Automatic from version 5', 'Automatic', 'Automatic'],
      ['Good for', 'Existing projects, everyone knows it', 'New small and medium services', 'Large systems, many developers'],
      ['The price', 'Every project looks different', 'Fewer ready-made examples', 'More to learn, more code around it'],
    ] },
    code: { title: 'The service knows nothing about HTTP', lang: 'js', src: `// orders/order.service.js - only rules. No req, no res, no SQL.
export const makeOrderService = ({ orders, payments, clock }) => ({
  async cancel(orderId, userId) {
    const order = await orders.findForUser(orderId, userId);
    if (!order) throw new NotFound('order');
    if (order.shippedAt) throw new Conflict('ALREADY_SHIPPED');
    await payments.refund(order.paymentId, { idempotencyKey: 'cancel-' + order.id });
    return orders.markCancelled(order.id, clock.now());
  },
});

// orders/order.routes.js - only HTTP
app.post('/orders/:id/cancel', async (req) => orderService.cancel(req.params.id, req.user.id));

// orders/order.service.test.js - no server, no database, runs in milliseconds
test('a shipped order cannot be cancelled', async () => {
  const service = makeOrderService({
    orders: { findForUser: async () => ({ id: 1, shippedAt: new Date() }) },
  });
  await expect(service.cancel(1, 5)).rejects.toThrow('ALREADY_SHIPPED');
});` },
    weak: '“Fastify, because it is the fastest.” Your application waits for the database 95 percent of the time. You have chosen by the remaining 5.',
    strong: 'You ask about **team and lifetime**, name the price of each option, and spend more words on the structure than on the framework.',
    follow: [
      { q: 'We have an old Express app with SQL directly in the routes. Do you rewrite it?', a: 'No. With each change, I move the part I am working on into a service, and write a test for it first. After half a year, the parts that change often are clean. The parts nobody touches may stay as they are.' },
      { q: 'Prisma, or writing SQL yourself?', a: 'An ORM is good for the many simple queries, and the types prevent mistakes. For complicated reports I write SQL. The important thing is to look at the queries it creates, because an innocent loop can turn into hundreds of queries.' },
    ],
  },
];
