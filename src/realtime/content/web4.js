/* Real-time questions, fourth batch: React, Node.js and API security. */
export const REACT4 = [
  {
    id: 'effect-infinite-requests', icon: '♾️', short: 'The page sends requests endlessly',
    q: 'After a small change, one React page sends the same API request hundreds of times per minute. How do you find the cause?',
    testing: 'Whether you understand how React **compares dependencies**, and whether you fix the reason instead of silencing the linter.',
    say: "This is nearly always an effect that causes its own next run. The effect loads data and sets state. That renders the component again. If a dependency is new in every render, the effect runs again, and so on. The usual culprit is an object, array or function created during render: `{ page: 1 }` has the same content but is a new object each time, and React compares with `Object.is`. I check the dependencies of the effect and find the one that changes. Then I use simple values such as `page` as the dependency, or move the object into the effect. I do not just remove it from the list, because then I would get old data.",
    plain: 'You ask your neighbour to ring your bell whenever there is a *new* letter. Every evening somebody puts the same letter into a new envelope. Your neighbour looks only at the envelope, and rings every time.',
    deep: [
      { t: 'The circle', d: 'Render → effect → set state → render. It stops only if the dependencies are the same as before.' },
      { t: 'Same content, different object', d: '`{} === {}` is false. The same applies to arrays and to functions written inside the component.' },
      { t: 'Three good fixes', d: 'Use simple values as dependencies. Create the object **inside** the effect. Or move it outside the component if it never changes. `useMemo` works too, but is usually the last choice.' },
      { t: 'No dependency list at all', d: 'Then the effect runs after every render. An empty list `[]` means once after mounting. These two are easy to confuse.' },
      { t: 'Why a data library helps', d: 'TanStack Query compares the *content* of its keys, removes duplicate requests and handles caching. Most effects that load data can simply go.' },
    ],
    code: { title: 'The loop and the fix', lang: 'jsx', src: `// Loops: "filters" is a new object in every render
function OrdersBroken({ status, page }) {
  const [orders, setOrders] = useState([]);
  const filters = { status, page };
  useEffect(() => {
    fetchOrders(filters).then(setOrders);
  }, [filters]);
  return <List rows={orders} />;
}

// Runs only when status or page really changes
function Orders({ status, page }) {
  const [orders, setOrders] = useState([]);
  useEffect(() => {
    const ctrl = new AbortController();
    fetchOrders({ status, page }, ctrl.signal)
      .then(setOrders)
      .catch((e) => { if (e.name !== 'AbortError') reportError(e); });
    return () => ctrl.abort();
  }, [status, page]);
  return <List rows={orders} />;
}` },
    weak: '“I delete the dependency, then it stops.” The loop is gone, but now the page shows old data when the filter changes.',
    strong: 'You draw the circle, find **which dependency is new each time**, and keep the list honest.',
    follow: [
      { q: 'How do you find the changing dependency in a large component?', a: 'I log each dependency and compare it with the last render using `Object.is`, or use the React Profiler, which can record why a component rendered. The ESLint rule for hooks often warns about it already.' },
      { q: 'How do you protect the backend from such a mistake?', a: 'With rate limits per user, and an alert when requests per active user rise suddenly after a release. A canary release would show it with 1% of the users.' },
    ],
  },
  {
    id: 'index-as-key', icon: '🏷️', short: 'Deleting a row deletes the wrong text',
    q: 'In a list with input fields, a user deletes the second row. The row disappears, but the text they typed ends up next to the wrong product. Why?',
    testing: 'Whether you know that `key` is the **identity** of an element. It is not only there to remove a warning.',
    say: "The list uses the index as key. React uses the key to decide which element is which between two renders. If I delete row two, row three becomes number two. For React, it looks as if the last row had disappeared and the others had only received new props. So it keeps the inputs, together with what was typed, in their old positions, and the texts no longer match. The fix is a stable ID from the data. If a new row has no ID yet, I create one when the row is added, never during render, because then every render would throw all inputs away.",
    plain: 'In a cloakroom, coats hang on numbered hooks. If you take one away and move the *numbers* but not the coats, everyone gets someone else’s coat. A name tag on each coat stays correct, no matter how you move it.',
    deep: [
      { t: 'What the key controls', d: 'Same key and same type: React keeps the element, its state and its DOM node. New key: it builds everything again.' },
      { t: 'When you notice it', d: 'Only when rows have their own state: typed text, focus, an open menu, an animation. Pure text looks fine, which is why the bug stays hidden for so long.' },
      { t: 'When the index is all right', d: 'If the list never changes its order, nothing is inserted or deleted, and rows have no state.' },
      { t: 'Using the key on purpose', d: '`<ProfileForm key={userId} />` gives a completely fresh form for each user. This is cleaner than an effect that resets every field.' },
    ],
    code: { title: 'Give a new row its ID once', lang: 'jsx', src: `function Rows() {
  const [rows, setRows] = useState([]);
  const add = () => setRows((r) => [...r, { id: crypto.randomUUID(), name: '' }]);
  const remove = (id) => setRows((r) => r.filter((x) => x.id !== id));

  return (
    <>
      {rows.map((row) => (            // not (row, index) with key={index}
        <div key={row.id}>
          <input aria-label="Name" />
          <button onClick={() => remove(row.id)}>Delete</button>
        </div>
      ))}
      <button onClick={add}>Add row</button>
    </>
  );
}` },
    weak: '“I use Math.random() as key.” Then every key is new in every render, and the user loses the focus after each letter.',
    strong: 'You explain the key as **identity**, and know when the index is harmless.',
    follow: [
      { q: 'The API gives you duplicates with the same ID. What now?', a: 'React warns and may duplicate or skip rows. I look for the reason, often a join in the query or two pages that overlap. If they are really different rows, I combine fields into a unique key.' },
      { q: 'Does a good key also make the list faster?', a: 'Yes, when inserting or sorting. React moves the existing DOM nodes instead of changing the content of each row. With an insert at the top of 1,000 rows, you can feel the difference.' },
    ],
  },
  {
    id: 'hydration-mismatch', icon: '💧', short: '“Hydration failed” only in production',
    q: 'A server-rendered page shows a hydration error, and the content flickers when it loads. Locally you do not see it. What do you look for?',
    testing: 'Whether you understand that the **first render in the browser** must give the same result as the server.',
    say: "The server sends finished HTML. Then React renders the same components in the browser and connects them to that HTML. This only works if both results are the same. So I look for anything that differs between server and browser: the date and time zone, random numbers, `window` or localStorage, the language, the login status, or invalid HTML that the browser repairs. My laptop runs server and browser in the same time zone and language, so it looks fine locally. The fix is: the first render uses the same data on both sides, and anything that only the browser knows is added afterwards.",
    plain: 'A builder prepares the walls in the factory from a plan. On site, another builder fits the pipes using *the same* plan. If the site plan has a door somewhere else, they have to tear the wall down and build it again.',
    deep: [
      { t: 'The usual reasons', d: '`new Date()`, `toLocaleString()` without a fixed zone, `Math.random()`, `typeof window !== "undefined"` in render, and `localStorage` for the theme.' },
      { t: 'HTML that is not allowed', d: 'A `<div>` inside a `<p>`, or a `<tr>` directly in a `<table>`. The browser corrects it, and then the structure no longer matches.' },
      { t: 'It is not always your code', d: 'Browser extensions and some CDN features change the HTML. Test in a private window without extensions before you search for hours.' },
      { t: 'What it costs', d: 'React throws away the server HTML up to the nearest Suspense boundary and renders it again in the browser. You lose exactly the speed that you wanted from server rendering.' },
    ],
    code: { title: 'Same first render, then the browser’s value', lang: 'jsx', src: `import { useSyncExternalStore } from 'react';

const noop = () => () => {};
// false on the server and during hydration, true afterwards
const useHydrated = () => useSyncExternalStore(noop, () => true, () => false);

function OrderTime({ iso }) {
  const hydrated = useHydrated();
  const text = new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium', timeStyle: 'short',
    timeZone: hydrated ? undefined : 'UTC',     // fixed zone first, then the user's own
  }).format(new Date(iso));
  return <time dateTime={iso}>{text}{hydrated ? '' : ' UTC'}</time>;
}` },
    weak: '“I add suppressHydrationWarning.” It hides the message for one element. The wrong text can stay on the page.',
    strong: 'You list **what can differ between server and browser**, and explain why your laptop hides it.',
    follow: [
      { q: 'Dark mode flashes white on loading. How do you prevent it?', a: 'A tiny inline script in the head reads the saved theme and sets a class on `<html>` before the first paint. Or I store the theme in a cookie, so the server already knows it.' },
      { q: 'How would you reproduce it locally?', a: 'I run the production build with `TZ=UTC` for the server and a different time zone and language in the browser. Then the difference appears immediately.' },
    ],
  },
  {
    id: 'effect-runs-twice', icon: '👯', short: 'My effect runs twice',
    q: 'In development, every API request is sent twice when a page opens. A colleague wants to remove StrictMode. Do you agree?',
    testing: 'Whether you see it as a **test of your cleanup** and not as a bug in React.',
    say: "No. In development, StrictMode mounts each component, unmounts it and mounts it again, to check whether my effects clean up after themselves. In production it does not happen. If the second run causes a problem, I have a real bug that users will see too, for example when they leave a page and come back. So I ask what is missing. A subscription needs to be ended, a timer cleared, a request cancelled. And an action such as “buy” or “send” does not belong in an effect at all, but in the click handler. Removing StrictMode turns off the smoke detector and does not put out the fire.",
    plain: 'A fire drill is annoying: everyone goes out and comes back in. But if somebody left the stove on, you find out now, and not when it matters.',
    deep: [
      { t: 'What exactly happens', d: 'Set up, clean up, set up again. If your cleanup is right, the result is the same as running once. Rendering is also done twice, to find side effects in render.' },
      { t: 'What needs a cleanup', d: 'Listeners, WebSockets, intervals, observers and requests. Everything that starts in the effect ends in the function it returns.' },
      { t: 'What should not be in an effect', d: 'Anything the user *did*: paying, sending, deleting. That is an event, so put it in the handler.' },
      { t: 'Things that should run only once per visit', d: 'Counting a page view twice in development does no harm. Send analytics only in production. Do not use a “did run” ref to trick React, since it hides missing cleanups.' },
    ],
    code: { title: 'With a cleanup, twice does no harm', lang: 'jsx', src: `function ChatRoom({ roomId }) {
  const [messages, setMessages] = useState([]);

  useEffect(() => {
    const socket = connect(roomId);
    socket.on('message', (m) => setMessages((list) => [...list, m]));
    return () => socket.close();      // without this: two connections, every message twice
  }, [roomId]);

  // An action of the user: in the handler, not in an effect
  const send = (text) => api.post('/messages', { roomId, text });

  return <Messages items={messages} onSend={send} />;
}` },
    weak: '“I use a ref so that it runs only once.” Then the cleanup closes the connection, and the second run does not open it again.',
    strong: 'You explain the purpose, name the **missing cleanup**, and move user actions into handlers.',
    follow: [
      { q: 'How can you tell whether it is StrictMode or a real double request?', a: 'I look at the production build. If it is still there twice, two components are probably loading the same data, or a parent mounts the component again because its key or type changes.' },
      { q: 'Two components need the same user data. How do you avoid two requests?', a: 'With a shared cache such as TanStack Query, which combines requests with the same key. Or a common parent, a loader or a server component loads it once.' },
    ],
  },
];

export const NODE4 = [
  {
    id: 'cron-runs-n-times', icon: '📧', short: 'Every customer got the email three times',
    q: 'A nightly job in your Node app sends invoices by email. Since you scaled to three instances, every customer gets three emails. How do you fix it?',
    testing: 'Whether you see what changes when **more than one copy** of your program runs. And whether you know that a lock alone is not enough.',
    say: "The scheduler runs inside the app, so three instances mean three schedulers. The first improvement is to move the timing outside: one scheduled task in Kubernetes or EventBridge, instead of a timer in every instance. But even then a job can run twice, for example after a crash and a restart in the middle. So the job itself must be safe to repeat. For each customer and month I write a row with a unique constraint *before* sending. If the row already exists, somebody else has this one. So scheduling solves the normal case, and the unique constraint solves the unusual ones.",
    plain: 'Three flatmates each have an alarm to water the plant. With one alarm for the whole flat it gets better. But the safest thing is a note on the pot: “watered today”. Whoever comes looks at the note first.',
    deep: [
      { t: 'What lives in memory exists several times', d: 'Timers, caches, counters, sessions. Everything that must exist only once belongs in something shared: the database, Redis or a scheduler.' },
      { t: 'Locks have a gap', d: 'With a lock in Redis, only one instance runs. But if the job takes longer than the lock lives, a second one starts. Good as protection against double work, but not as the only guarantee.' },
      { t: 'The unique constraint', d: '`UNIQUE (customer_id, month)`. The database decides who was first, with no race.' },
      { t: 'The honest rest', d: 'If the process dies after sending but before noting “sent”, you cannot know what happened. For an invoice, I let it be repeated with an idempotency key at the email provider, if it has one.' },
      { t: 'One job per customer', d: 'The nightly task only puts 50,000 small jobs into a queue. If one fails, only that one is repeated and not the whole night.' },
    ],
    flow: ['One scheduler', 'One job per customer in the queue', 'Claim with unique row', 'Send', 'Mark as sent'],
    code: { title: 'Claim first, then send', lang: 'js', src: `// invoice_mails: PRIMARY KEY (customer_id, month), status, claimed_at
async function sendInvoice(customerId, month) {
  // New row, or take over one whose worker died more than 10 minutes ago
  const { rowCount } = await db.query(
    \`INSERT INTO invoice_mails (customer_id, month, status, claimed_at)
     VALUES ($1, $2, 'sending', now())
     ON CONFLICT (customer_id, month) DO UPDATE SET claimed_at = now()
       WHERE invoice_mails.status = 'sending'
         AND invoice_mails.claimed_at < now() - interval '10 minutes'\`,
    [customerId, month]);
  if (rowCount === 0) return 'already handled';

  await mailer.send({
    to: await emailOf(customerId),
    template: 'invoice',
    idempotencyKey: \`invoice-\${customerId}-\${month}\`,   // protects the takeover case
  });
  await db.query(
    \`UPDATE invoice_mails SET status = 'sent' WHERE customer_id = $1 AND month = $2\`,
    [customerId, month]);
  return 'sent';
}` },
    weak: '“I run the job only on instance number 1.” When exactly this instance is restarted at night, nobody gets an invoice.',
    strong: 'You name both parts: **one place that schedules, and a job that may run twice** without harm.',
    follow: [
      { q: 'How do you notice that the job did not run at all?', a: 'With an alert on silence. The job reports its success, and if no report arrives by 3 o’clock, the monitoring raises the alarm. Most teams only monitor errors, and a job that never starts produces none.' },
      { q: 'What do you do now about the customers with three emails?', a: 'I stop the job, check whether they were also *charged* three times, and send a short apology if needed. Then I look for other timers in the code with the same problem.' },
    ],
  },
  {
    id: 'partner-api-hangs', icon: '🕸️', short: 'A slow partner takes your whole API down',
    q: 'A shipping partner’s API is not down, only very slow: 60 seconds per answer. Soon even your login stops responding. How can that be, and what do you change?',
    testing: 'Whether you know that **slow is worse than broken**, and can stop a failure from spreading.',
    say: "An error would come back at once and free everything. A slow answer holds on to it: the request, the memory, perhaps a database connection. More and more requests wait, until a shared resource is empty, and then login suffers too, though it has nothing to do with shipping. First I give every outgoing call a timeout, for example two seconds, because fetch and many clients wait far too long by default. Then I limit how many calls to this partner may run at once, so that it can never use everything. And with a circuit breaker I stop asking after several failures and show an estimated price instead. I also never hold a database connection while waiting for a partner.",
    plain: 'At the only counter in a post office, one customer calls their aunt to ask for an address, and she does not answer. Behind them, 40 people wait, who only want stamps. The rule “after two minutes, please step aside” saves the whole post office.',
    deep: [
      { t: 'How it spreads', d: '50 requests per second × 60 seconds of waiting = 3,000 open requests. With a transaction open during the call, even 10 of them are enough to empty a pool of 10 connections.' },
      { t: 'Timeout', d: 'Look at the partner’s normal p99, for example 800 ms, and allow a little more. A user does not wait for 60 seconds anyway.' },
      { t: 'Bulkhead', d: 'Like the separate chambers of a ship: at most 20 calls to this partner at once. Number 21 immediately gets the fallback.' },
      { t: 'Circuit breaker', d: 'After many failures it opens: no more calls for 30 seconds. Then a single test call. This also helps the partner to recover.' },
      { t: 'The fallback', d: 'A product decision: a standard price, the last known value, or “we will calculate shipping later”. The order should never fail because of it.' },
    ],
    code: { title: 'Timeout, limit and fallback in one place', lang: 'js', src: `const MAX_PARALLEL = 20;
let running = 0, failures = 0, openUntil = 0;

export async function shippingPrice(parcel) {
  const fallback = { price: 4900, estimated: true };
  if (Date.now() < openUntil) return fallback;      // circuit is open
  if (running >= MAX_PARALLEL) return fallback;     // bulkhead is full

  running++;
  try {
    const res = await fetch('https://partner.example/price', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(parcel),
      signal: AbortSignal.timeout(2000),
    });
    if (!res.ok) throw new Error('partner answered ' + res.status);
    const { price } = await res.json();
    failures = 0;
    return { price, estimated: false };
  } catch {
    if (++failures >= 5) openUntil = Date.now() + 30_000;
    return fallback;
  } finally {
    running--;
  }
}` },
    weak: '“I add three retries.” Then every request waits up to 240 seconds, and the partner gets four times the load.',
    strong: 'You explain **why waiting is contagious**, and combine timeout, limit and fallback.',
    follow: [
      { q: 'When are retries right?', a: 'For short, random errors, on calls that are safe to repeat, once or twice, with a growing and random delay. And all attempts together must stay within the total time.' },
      { q: 'Your service has a timeout of 5 seconds, and the one that calls you has 3. What happens?', a: 'The caller has given up, but I keep working for nothing. The outer timeout should be longer than the inner one. Even better, the remaining time is passed along with the request.' },
    ],
  },
  {
    id: 'image-resize-blocks-api', icon: '🖼️', short: 'One report slows every request',
    q: 'When a user creates a large PDF report in your Node API, all other users wait as well. More memory did not help. What do you do?',
    testing: 'Whether you can tell **CPU work** from **waiting**, since Node is excellent at one and weak at the other.',
    say: "Node runs my JavaScript on one thread. It can wait for thousands of database answers at once, as waiting costs nothing. But if my own code calculates for three seconds, nobody else gets a turn, not even a health check. I would first prove it by measuring the event loop delay. Then I move the work away from this thread. For something that takes a second or so, I use a pool of worker threads. For reports that take longer, I prefer a queue: the API answers at once with 202 and a job number, a separate worker process creates the PDF, and the user gets a message when it is ready. Then I can also scale the workers independently.",
    plain: 'A waiter can look after twenty tables because the kitchen does the cooking. If the waiter starts baking a cake at table three, the other nineteen sit and wait. So give the cake to the kitchen.',
    deep: [
      { t: 'What blocks', d: 'Creating PDFs, image processing in pure JavaScript, large `JSON.parse`, sorting huge arrays, bad regular expressions, and everything whose name ends in `Sync`.' },
      { t: 'Prove it', d: '`perf_hooks.monitorEventLoopDelay()` shows the delay. If its p99 rises from 10 ms to 3 seconds while a report runs, that is your answer. A CPU profile shows the function.' },
      { t: 'Worker threads', d: 'Each has its own event loop. Use a **pool** with about as many threads as CPU cores. A new thread for each request is expensive and has no limit.' },
      { t: 'Queue and own process', d: 'Best for long work: it survives a restart, can be repeated, and does not take the CPU away from the API.' },
    ],
    table: { head: ['Solution', 'Good for', 'Weak point'], rows: [
      ['Several instances (cluster)', 'More normal traffic', 'A report still blocks one of them'],
      ['Worker thread pool', '50 ms to a few seconds', 'Same machine, same CPU'],
      ['Queue and worker process', 'Seconds to minutes', 'The user gets the result later'],
    ] },
    code: { title: 'Measure it, then hand it over', lang: 'js', src: `import { monitorEventLoopDelay } from 'node:perf_hooks';

const delay = monitorEventLoopDelay({ resolution: 20 });
delay.enable();
setInterval(() => {
  metrics.gauge('event_loop_p99_ms', delay.percentile(99) / 1e6);  // it is in nanoseconds
  delay.reset();
}, 10_000).unref();

// The API only accepts the work
app.post('/reports', async (req, res) => {
  const job = await reportQueue.add('pdf', { userId: req.user.id, month: req.body.month });
  res.status(202).location(\`/reports/\${job.id}\`).json({ id: job.id, status: 'queued' });
});` },
    weak: '“I make the function async.” It still runs on the same thread and blocks in the same way.',
    strong: 'You separate **CPU from waiting**, prove it with the event loop delay, and choose by duration.',
    follow: [
      { q: 'Does this also happen with bcrypt?', a: 'The async version runs in the libuv thread pool, so it does not block the event loop. But the pool has only 4 threads by default, so many logins at once queue up there. `bcrypt.hashSync` blocks everything.' },
      { q: 'How does the user learn that the report is ready?', a: 'The simplest way is to ask for the status every few seconds. Server-sent events are nicer. For reports that take minutes, an email with a link is best, because the user has probably left the page.' },
    ],
  },
  {
    id: 'signup-slow-email', icon: '✉️', short: 'Sign-up fails because the email server is down',
    q: 'Registration creates the user, sends a welcome email and informs the CRM. When the email provider is down, registration fails, although the user was already saved. How would you build it?',
    testing: 'Whether you separate **what must happen now** from **what may happen later**.',
    say: "Only one step is needed for the answer: creating the user. Email and CRM may happen a few seconds later. So the request saves the user and answers. The other two become jobs in a queue, each with its own retries. So a failure at the provider costs a few minutes of delay, not a registration. One gap remains: what if the user is saved, but the process dies before the job is in the queue? So I save the job in the same database transaction as the user, in an outbox table, and a separate process passes it on. And since a job may run twice, sending has to be safe to repeat.",
    plain: 'You buy a sofa. The shop does not keep you at the till until the delivery van is loaded, the invoice is filed and the thank-you card is written. You pay and go. The rest happens in the back, and if the card printer is broken, you still have your sofa.',
    deep: [
      { t: 'The test question', d: '“Would we refuse the registration if this step failed?” For the user account: yes. For the welcome email: no. So it goes into the background.' },
      { t: 'Why not just leave out the await', d: '`sendMail(user)` without `await` is fast, but a restart loses the email, an error may end the whole process, and nobody retries it.' },
      { t: 'Retries and the last stop', d: 'For example after 10 seconds, 1 minute, 10 minutes and 1 hour. After that the job goes to a **dead-letter queue**, which triggers an alert.' },
      { t: 'One job per task', d: 'If email and CRM share one job and the CRM fails, the retry sends the email again.' },
    ],
    flow: ['Save user + outbox in one transaction', 'Answer 201', 'Relay reads outbox', 'Email job', 'CRM job'],
    code: { title: 'User and jobs in one transaction', lang: 'js', src: `app.post('/signup', async (req, res) => {
  const { email, password } = SignupSchema.parse(req.body);
  const hash = await argon2.hash(password);        // slow: before the transaction

  const user = await db.transaction(async (tx) => {
    const created = await tx.users.insert({ email, hash });
    await tx.outbox.insertMany([
      { type: 'welcome-email', payload: { userId: created.id } },
      { type: 'crm-contact',   payload: { userId: created.id } },
    ]);
    return created;                                // all three rows or none
  });

  res.status(201).json({ id: user.id });
});` },
    weak: '“I wrap the email in try/catch and log the error.” Registration works, but these users never get their email.',
    strong: 'You ask **what is essential**, and close the gap between database and queue.',
    follow: [
      { q: 'And if it is the email with the confirmation link?', a: 'It still goes to the queue, but with high priority and its own alert. The page says “check your inbox” and offers “send again”. The user should not be stuck if one email is lost.' },
      { q: 'Do I need Kafka for this?', a: 'No. A table in PostgreSQL with `FOR UPDATE SKIP LOCKED`, or BullMQ with Redis, is enough for most products. Kafka makes sense when many teams read the same stream of events.' },
    ],
  },
];

export const BACKEND4 = [
  {
    id: 'cors-error-everywhere', icon: '🚧', short: 'Works in Postman, CORS error in the browser',
    q: 'Your frontend gets a CORS error. In Postman, the same request works. A colleague wants to allow all origins with a star. What do you say?',
    testing: 'Whether you know **who CORS protects** and who enforces it. Then you also know why Postman does not care.',
    say: "CORS is enforced by the browser, not by the server. It prevents a strange website from reading answers from my API with my user’s cookies. Postman is not a browser with other people’s websites in it, so it has nothing to protect. The fix belongs on the server: it lists the origins that may read the answer. A star is fine for truly public data. With cookies, browsers reject it, and the dangerous workaround is to return any origin that asks, because then every website can read my users’ data. And before I change anything, I check the real status. Often the API returned a 500 without CORS headers, and the browser only shows it as a CORS error.",
    plain: 'The browser is a guard at your door. Before handing a letter to a visitor, they check whether the sender allowed that visitor. Postman is you, collecting your own letter at the post office. Nobody has to check that.',
    deep: [
      { t: 'What is compared', d: 'Protocol, host and port. `http://localhost:3000` and `http://localhost:4000` are different origins.' },
      { t: 'The question before the request', d: 'For JSON, PUT, DELETE or an `Authorization` header, the browser first sends an **OPTIONS** request. If your login check answers it with 401, the real request is never sent.' },
      { t: 'It is no protection for your API', d: 'curl and other servers ignore CORS. And a simple form POST from a strange site still arrives; only the *answer* cannot be read. Against that you need SameSite cookies or CSRF tokens.' },
      { t: 'The best fix can be no CORS', d: 'Serve frontend and API under one domain: `/api` is passed on by the proxy. No preflight, no headers, simpler cookies.' },
    ],
    code: { title: 'An exact list, never a reflection', lang: 'js', src: `const ALLOWED = new Set(['https://app.example.com', 'https://admin.example.com']);

app.use((req, res, next) => {
  const origin = req.headers.origin;
  res.vary('Origin');                        // or a cache serves the header for the wrong origin
  if (ALLOWED.has(origin)) {
    res.set('Access-Control-Allow-Origin', origin);
    res.set('Access-Control-Allow-Credentials', 'true');
  }
  if (req.method === 'OPTIONS' && req.headers['access-control-request-method']) {
    res.set('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE');
    res.set('Access-Control-Allow-Headers', 'content-type,authorization');
    res.set('Access-Control-Max-Age', '600');
    return res.sendStatus(204);              // before the login check
  }
  next();
});` },
    weak: '“I install a browser extension that turns CORS off.” It then works for you, and for no customer.',
    strong: 'You know that **the browser enforces it and the server allows it**, and you check for a hidden 500 first.',
    follow: [
      { q: 'What is wrong with origin.endsWith("example.com")?', a: 'It also accepts `https://evil-example.com`. I compare complete origins. If I need subdomains, I check for `.example.com` with the dot, and remember that every forgotten subdomain is then trusted.' },
      { q: 'What does mode: "no-cors" do in fetch?', a: 'It sends the request, but I may not read the answer: it is “opaque”, with status 0. It almost never solves the problem, it just hides the message.' },
    ],
  },
  {
    id: 'dangerous-file-upload', icon: '🧷', short: 'Users may upload files. What can go wrong?',
    q: 'You are building an upload for profile pictures and documents. How could someone attack it, and how do you protect yourself?',
    testing: 'Whether you treat a file as **hostile input**. Checking the ending of the file name is the beginner’s answer.',
    say: "Everything about an upload is chosen by the attacker: name, type, size and content. An HTML or SVG file can contain JavaScript and attack others who open it. A name like `../../app.js` can overwrite files. A tiny archive can unpack to gigabytes. So I limit the size, accept a short list of types, and check the first bytes of the content instead of the ending. I create the storage name myself. Files go to object storage, never to the web server’s folder, and are served from a separate domain, so that a script in them cannot reach my cookies. I re-encode images, which removes hidden content and the GPS position. Documents go through a virus scan before anyone else can open them.",
    plain: 'You accept parcels from strangers. You do not believe the label. You weigh the parcel, X-ray it, stick your own number on it, and keep it in a separate building, not in your living room.',
    deep: [
      { t: 'Do not trust the declared type', d: '`Content-Type` and the ending come from the client. Libraries such as `file-type` read the first bytes. A file can still be valid as two types at once, so also serve it safely.' },
      { t: 'Serve it safely', d: 'A separate domain, `X-Content-Type-Options: nosniff`, and `Content-Disposition: attachment` for everything except images you created yourself.' },
      { t: 'SVG is a program', d: 'It may contain `<script>`. Do not allow it for profile pictures, or convert it to PNG.' },
      { t: 'Who may see it?', d: 'An invoice needs an access check and a link that expires after a few minutes. A long random name is not access control: links get shared.' },
      { t: 'Protect your bill', d: 'Limits per user and day, and deletion of uploads that were never finished. Otherwise somebody will use you as free storage.' },
    ],
    code: { title: 'Check, rename, re-encode', lang: 'js', src: `import sharp from 'sharp';
import { randomUUID } from 'node:crypto';

app.post('/avatar', requireUser, express.raw({ type: () => true, limit: '5mb' }), async (req, res) => {
  let image;
  try {
    image = await sharp(req.body, { limitInputPixels: 40_000_000 })  // against "pixel bombs"
      .rotate()                                                     // apply the camera's rotation
      .resize(512, 512, { fit: 'cover' })
      .webp({ quality: 82 })                                        // new file, no metadata
      .toBuffer();
  } catch {
    return res.status(415).json({ error: 'Please upload a JPG, PNG or WebP image.' });
  }

  const key = \`avatars/\${req.user.id}/\${randomUUID()}.webp\`;        // our name, not theirs
  await storage.put(key, image, { contentType: 'image/webp' });
  res.status(201).json({ key });
});` },
    weak: '“I only allow .jpg and .png in the input field.” The attacker does not use your input field.',
    strong: 'You control size, type, name, storage and **how it is served**, and you mention access rights.',
    follow: [
      { q: 'Files are 2 GB. Do you still send them through the server?', a: 'No, directly to object storage with a signed upload link that fixes the size and type. The file lands in a quarantine folder, an event starts the scan, and only then is it moved and visible.' },
      { q: 'Users want to import an image by URL. What is new?', a: 'My server now fetches an address chosen by the user. That is **SSRF**: they could enter `169.254.169.254` and ask for cloud credentials. I allow only https, check the resolved IP against private ranges, do not follow redirects blindly, and run it in a network without internal access.' },
    ],
  },
  {
    id: 'password-reset-flow', icon: '🔐', short: 'Design “forgot password”',
    q: 'Design the “forgot password” function. Then tell me how you would attack it.',
    testing: 'Whether you can change sides. The function is small, but it is a **second door to every account**.',
    say: "The user enters an email address. I always show the same message, “if an account exists, we have sent a link”, so that nobody can find out who is a customer. I create a long random token, store only its hash, and let it expire after 15 to 30 minutes. It works exactly once. After the change, I end all other sessions, because perhaps the reset happened due to a break-in, and I inform the user by email. Then I attack it: can I guess the token? Can I use it twice? Can I flood a mailbox with emails? Can I change the host in the request so that the link in the email points to my own website? For each of these I have an answer.",
    plain: 'You lose your key and the caretaker lends you one. They send it to your known address, not to the person who asks. It fits only once, only today. And afterwards the lock is changed, in case someone else still has the old key.',
    deep: [
      { t: 'The token', d: '32 random bytes from `crypto`, never `Math.random()`, a timestamp or the user ID. Store only a SHA-256 hash, so that a stolen database does not open accounts.' },
      { t: 'Same message, same time', d: 'If the answer takes 20 ms for unknown addresses and 400 ms for known ones, you have still given it away. Put the email in a queue, and both are equally quick.' },
      { t: 'The host header attack', d: 'If you build the link from the `Host` header, an attacker sends their own domain, and your email carries a valid token to them. Take the domain from the configuration.' },
      { t: 'Using it once', d: 'Mark it as used in the **same statement** that checks it. Otherwise, two requests at the same moment both succeed.' },
      { t: 'Do not forget 2FA', d: 'If the reset skips the second factor, the second factor is worth nothing.' },
    ],
    code: { title: 'Create and use the token', lang: 'js', src: `import { randomBytes, createHash } from 'node:crypto';
const sha256 = (s) => createHash('sha256').update(s).digest('hex');

async function requestReset(email) {               // called by a queue worker
  const user = await users.findByEmail(email);
  if (!user) return;                               // the page shows the same message
  const token = randomBytes(32).toString('base64url');
  await db.query(
    \`INSERT INTO password_resets (token_hash, user_id, expires_at)
     VALUES ($1, $2, now() + interval '20 minutes')\`, [sha256(token), user.id]);
  await mail.send(user.email, \`\${config.appUrl}/reset#token=\${token}\`);
}

async function resetPassword(token, newPassword) {
  const hash = await argon2.hash(newPassword);
  await db.transaction(async (tx) => {
    const { rows } = await tx.query(               // check and use in one step
      \`UPDATE password_resets SET used_at = now()
       WHERE token_hash = $1 AND used_at IS NULL AND expires_at > now()
       RETURNING user_id\`, [sha256(token)]);
    if (!rows.length) throw new BadRequest('This link is not valid any more.');
    const id = rows[0].user_id;
    await tx.query('UPDATE users SET password_hash = $1 WHERE id = $2', [hash, id]);
    await tx.query('UPDATE password_resets SET used_at = now() WHERE user_id = $1 AND used_at IS NULL', [id]);
    await tx.query('DELETE FROM sessions WHERE user_id = $1', [id]);
  });
}` },
    weak: '“I send a new password by email.” Then a valid password sits in the mailbox for ever, and anyone can reset anybody else’s password for fun.',
    strong: 'Random, hashed, short-lived, **used once**, and you end the old sessions. And you attack your own design without being asked.',
    follow: [
      { q: 'Why does the link in your code use `#` and not a normal `?token=`?', a: 'The part after `#` is not sent to the server. So the token does not appear in access logs or in the `Referer` header sent to analytics. The page reads it with JavaScript and sends it in the body of a POST.' },
      { q: 'Some mail scanners open every link. What happens to your one-time link?', a: 'If merely opening the page used up the token, the user would find a dead link. So opening only shows the form. The token is used when the new password is submitted.' },
    ],
  },
];
