/* Harder follow-ups for the Node.js questions, keyed by question id (see content/index.js) */
export const FOLLOW_NODE = {
  'node-event-loop': [
    { q: 'You run one process per CPU core. Does that solve the blocking problem?', a: 'No. A blocked process still holds all of its own requests. It only means that the others keep working. And each process has its own memory, so sessions and counters have to move to something shared.' },
    { q: 'You split a long loop into chunks. `process.nextTick` or `setImmediate`?', a: '`setImmediate`. It lets waiting I/O run before the next chunk. `nextTick` runs before the loop goes on at all, so timers and requests would still starve.' },
    { q: 'Many password hashes wait for each other. Would a larger thread pool help?', a: 'Only up to the number of CPU cores, because hashing is pure calculation. `UV_THREADPOOL_SIZE`, set before the process starts, helps more for work that mostly waits, such as slow file systems or DNS lookups.' },
  ],
  'graceful-shutdown': [
    { q: 'Some teams use a Kubernetes `preStop` sleep instead of waiting in the code. What must they watch?', a: 'The effect is the same and needs no code. But the time of the hook counts as part of the grace period, so the sleep plus the time to finish requests must fit into those 30 seconds.' },
    { q: 'How do you prove that a deployment loses no requests?', a: 'I run a steady load test, deploy in the middle of it and count the errors. The aim is zero. I do it for a rollback as well, and again when the load balancer settings change.' },
    { q: 'After `process.exit(0)` the last log lines are missing. Why?', a: '`process.exit` stops at once, and writes that are still waiting are lost. I flush the logger first, or close everything and let the process end by itself.' },
  ],
  'random-502': [
    { q: 'Nginx sits between the load balancer and Node. Does the rule change?', a: 'It applies at every step: the side that sends the requests should close first. So Nginx waits longer than the load balancer, Node waits longer than Nginx keeps its connection to Node, and I check both pairs.' },
    { q: 'Can the client simply retry after a 502?', a: 'For reading, yes. For a POST I cannot know whether the application had already started the work. I repeat it only if the request carries an idempotency key.' },
    { q: 'Why not switch keep-alive off and be done?', a: 'Then every request opens a new connection, with more delay and CPU, and with much traffic free ports can run out. Correcting one timeout is far cheaper.' },
  ],
  'unhandled-rejection': [
    { q: 'An object emits `error` and nobody listens. What happens?', a: 'Node throws it, and the process ends. Streams, sockets and database pools all do this, so each needs its own `error` listener, for example `pool.on("error", …)`.' },
    { q: 'You use `await` inside `forEach`. Why do errors escape your `try/catch`?', a: '`forEach` ignores the promises it gets back, so nothing waits for them. I use `for…of` to work one at a time, or `Promise.all` with `map` to work together.' },
    { q: 'Which errors should wake somebody up?', a: 'Not the expected ones such as invalid input. I alert on the share of 500 answers, on new kinds of errors and on restarts, grouped together, and not one message per error. Otherwise people stop reading them.' },
  ],
  'big-export-streams': [
    { q: 'The export is cut off after 60 seconds by a proxy. Why, if data is flowing?', a: 'Such timeouts usually measure silence, not total time. Probably the query needs long before the first row, or stalls in between. I send the header line at once, and if there can still be long gaps, I make it a background job.' },
    { q: 'Data changes while you export. Is the file consistent?', a: 'One query sees one snapshot in PostgreSQL. If I export with many queries, it does not, unless they share a repeatable read transaction or stop at a fixed time. A very long snapshot also holds back cleanup, so I prefer a replica.' },
    { q: 'Excel shows “Müller” wrongly. How do you fix it?', a: 'Excel may guess an old character set. A UTF-8 byte order mark at the start of the file tells it what to use. It is a small thing that causes many support tickets.' },
  ],
  'pool-exhausted': [
    { q: 'How do you find the line of code that keeps the connection?', a: 'In `pg_stat_activity`, an “idle in transaction” session shows its last query. In the code, I can record the stack when a client is taken and log a warning if it is not returned after some seconds.' },
    { q: 'A request holds one connection and asks the pool for a second one. What can happen under load?', a: 'A deadlock: ten requests hold one each and all wait for another that never comes. I pass the same client down to the functions that need the database.' },
    { q: 'The database restarts. What does your pool do?', a: 'Requests that are running fail. Idle connections report an error, which I must listen for with `pool.on("error")`, or the process crashes. New queries then open new connections.' },
  ],
  'websocket-scaling': [
    { q: 'How do you log in a WebSocket, and what if the session ends while it is open?', a: 'I check the cookie or token and the `Origin` during the handshake, and never put the token in the URL, which ends up in logs. The connection can live for hours, so I close it on logout and check rights again for each action.' },
    { q: 'Redis goes down. What happens to the chat?', a: 'Messages can still be saved, but they no longer cross from one server to another. When it returns, or when clients reconnect, they ask for everything after their last number. That is why the database is the truth.' },
    { q: 'Two servers save messages in one room at once. Who gives the increasing number?', a: 'The database, for example by updating a counter on the room row and inserting the message in the same transaction. The row lock puts one room in order without slowing down the others.' },
  ],
  'request-tracing-logs': [
    { q: '`AsyncLocalStorage` returns nothing, or the wrong ID, in one place. Why could that be?', a: 'The work was not started inside that request, such as a message on a shared subscription or a batch collected from several requests. I pass the ID along with the data, and use `AsyncResource.bind` for my own queues.' },
    { q: 'A customer asks you to delete their data. What about the logs?', a: 'The logs should hold as little as possible: internal IDs, no names or email addresses. They are kept for a limited time and only few people can read them. Then the answer is short and honest.' },
    { q: 'The servers’ clocks differ a little. What does that do to your investigation?', a: 'Lines from different services can appear in the wrong order. A trace records which step called which, so I do not rely on the time stamps alone. The clocks are kept in sync as well.' },
  ],
  'node-framework-choice': [
    { q: 'One action writes through two repositories in one transaction. How, if the service knows no SQL?', a: 'The service gets a helper such as `transaction(async (tx) => …)` and hands `tx` to both. It knows that the two steps belong together, not how the database does it.' },
    { q: 'Where do you check that this user may do this?', a: 'Who the user is, in middleware. Whether they may do this with this record, in the service, because a job or another route may call the same action and must not get around the rule.' },
    { q: 'How do you share types and validation with the frontend?', a: 'With a small shared package of schemas, such as Zod, or code generated from an OpenAPI file. I share the shape of requests and answers, not database models. The server still checks everything itself.' },
  ],
  'cron-runs-n-times': [
    { q: 'The job is planned for 2:30 at night local time. What happens when the clocks change?', a: 'That time may not exist one night and happen twice on another. I schedule in UTC, or away from the change, and the job must be safe to run twice in any case.' },
    { q: 'Yesterday’s run is still busy when today’s starts. What now?', a: 'In Kubernetes, `concurrencyPolicy: Forbid` stops the second one, and a lock does the same elsewhere. Then I fix the speed, usually with many small jobs, and alert when a run takes close to its interval.' },
    { q: 'Last night’s run was missed. Can you simply start it now?', a: 'Only if the job takes the period as an input and does not read today’s date. Then I run it for that day, and the unique constraint protects against doubles.' },
  ],
  'partner-api-hangs': [
    { q: 'In your code, what happens at the moment the 30 seconds are over?', a: 'Calls go through again, up to 20 at once, not a single test call. A proper circuit breaker has a “half-open” state that lets exactly one through. I would add that flag or use a library such as `opossum`.' },
    { q: 'You run 20 instances. Is “20 parallel calls” still the limit?', a: 'No, the partner can now get 400, and each instance notices failures on its own. If the partner has a real limit, I need a shared counter in Redis, or one group of workers that makes all the calls.' },
    { q: 'The slow call is a payment and it times out. Do you show the fallback?', a: 'No. A timeout does not say that it failed. I mark the payment as pending, ask the provider for the state, and repeat only with the same idempotency key.' },
  ],
  'image-resize-blocks-api': [
    { q: 'The worker process dies halfway through a report. What happens to the job?', a: 'The queue notices that its lock was not renewed and gives it to another worker. So the job must be safe to repeat: write to a temporary file, and mark the report as ready only at the very end.' },
    { q: 'A user presses “Create report” five times. What do you do?', a: 'I build the job ID from the user and the month, so the queue ignores repeats while that job exists, and I answer with the existing one. A limit per user protects against the rest.' },
    { q: 'Who may download the finished report?', a: 'Only its owner. The status endpoint checks that, the file lies in private storage, and the download link is short-lived. A hard-to-guess job ID is not a permission check.' },
  ],
  'signup-slow-email': [
    { q: 'The process that reads the outbox dies after queuing a job, before marking the row. What happens?', a: 'The row is queued again, so the same job exists twice. That is expected: delivery is at least once. The consumer uses the row ID as a key, so the second run does nothing.' },
    { q: 'The email provider was down for a day and comes back. What happens now?', a: 'Thousands of jobs are waiting. I send them at a limited rate, so the provider does not block us, and skip messages that are useless by now, such as an expired link.' },
    { q: 'Two requests register the same email address at the same moment. What happens?', a: 'A unique index on the lower-case address lets only one insert succeed, and I turn the other error into a normal answer. Checking first and then inserting is not enough.' },
  ],
  'regex-freezes-server': [
    { q: 'The field is limited to 80 characters. Is the bad expression safe now?', a: 'No. The time doubles with each character, so 40 characters are already enough to stop the server. A length limit helps against milder cases, but this expression has to be rewritten.' },
    { q: 'Is `\\s*\\s*$` as dangerous as the first one?', a: 'It grows with a power of the length instead of doubling with each character: harmless for 100 characters, very slow for a large text. I still remove it, here simply with `trimEnd()`.' },
    { q: 'How do you stop such an expression from reaching production?', a: 'A lint rule, for example from `eslint-plugin-regexp`, that warns about runaway backtracking, and a test that feeds a long text which almost matches and has a time limit. In review, I question every nested repetition.' },
  ],
  'node-container-killed': [
    { q: 'Does `--max-old-space-size` limit the memory for Buffers?', a: 'No. It limits only the long-lived part of the JavaScript heap. Buffers lie outside, so I limit them by the size of request bodies and by how many large jobs run at once.' },
    { q: 'Can you take a heap snapshot in production?', a: 'Yes, with care. The process stops while it writes, and needs much extra memory, so it may be killed. I take the instance out of the load balancer first, and treat the file as secret, because it contains user data.' },
    { q: 'On your laptop it uses 300 MB, in production 900 MB. What is different?', a: 'The load, above all: many requests at once, each holding buffers. The machine may also have more cores, so libraries start more threads. I compare under the same load and with the same memory limit.' },
  ],
  'global-request-state': [
    { q: 'You keep a promise in a module variable, so that ten requests share one database call. Is that the same mistake?', a: 'Not if the result is the same for everybody, such as exchange rates. For data of a user, the key must contain the user ID. In both cases I remove a promise that failed, or every later request gets the same error.' },
    { q: 'AWS Lambda handles one request at a time. Are global variables safe there?', a: 'No. The same environment is used again for the next request, and what the last user left in a variable is still there. The rule is the same: request data stays with the request.' },
    { q: 'What do you tell the data protection team?', a: 'Since which release it happened, which fields could be seen, how many customers may be affected and how I know that. In the EU a report to the authority may be due within 72 hours, so I do not wait for the full picture.' },
  ],
  'require-esm-error': [
    { q: 'You wrote `await import()` in TypeScript, and the built file still calls `require`. Why?', a: 'With `"module": "commonjs"`, TypeScript rewrites it. With `node16` or `nodenext` it follows the rules of Node and keeps `import()`.' },
    { q: 'What is the “dual package hazard”?', a: 'A package ships both forms, and one program loads both. Then there are two copies, with two caches and two classes, so `instanceof` can be false for an object that looks right.' },
    { q: 'How would you move a large project to ES modules?', a: 'First update Node, so that `require` can load the converted files. Then convert folder by folder, with green tests after each step, and fix `__dirname`, file extensions and JSON imports.' },
  ],
  'node-version-end-of-life': [
    { q: 'Something breaks on Friday after the upgrade. How do you go back?', a: 'I deploy the previous image, which contains the old Node and its compiled native packages together. That works only if this release contained nothing else, above all no change to the database.' },
    { q: 'Do you update the packages first or Node first?', a: 'Packages first, on the old Node, to versions that support both. Then Node alone. Each step can be tested and undone by itself.' },
    { q: 'The customer wants proof, not a promise. What do you show?', a: 'The version that really runs in production, the end dates from the official release schedule, and the ticket with a date. An automatic scan of our images shows that we keep watching.' },
  ],
  'ssrf-link-preview': [
    { q: 'All outgoing traffic goes through a company proxy. Does your `lookup` check still work?', a: 'No. The proxy resolves the name, and my code only sees the address of the proxy. Then the proxy has to block the internal ranges, and I test that it does.' },
    { q: 'Why not use a headless browser to make nicer previews?', a: 'A browser follows redirects and loads images, scripts and frames by itself, and each of these can point inside. It needs a fully isolated network. For a title and a picture that is not worth it.' },
    { q: 'The page names a preview image on the attacker’s server. What do you do with it?', a: 'I do not let other users’ browsers load it directly, which would reveal their IP addresses. My server fetches it through the same safe function, checks size and type, re-encodes it and stores a copy.' },
  ],
  'mass-assignment-admin': [
    { q: 'In a `PATCH`, how do you tell “remove my phone number” from “not sent”?', a: 'A missing field means no change, and an explicit `null` means remove. The schema allows `null` only for fields that may be empty.' },
    { q: 'User input is merged deeply into an object. What can a `__proto__` key do?', a: 'It can change the prototype that all objects share, so that suddenly every object seems to have `isAdmin`. This is prototype pollution. I do not deep-merge input, and I copy only known fields.' },
    { q: 'How do you make sure it does not come back?', a: 'A test for each update endpoint that sends an extra field such as `role`, expects an error and checks that the database did not change.' },
  ],
  'too-many-open-files': [
    { q: 'Your agent has `maxSockets: 50`. What happens to request number 51?', a: 'It waits inside the agent for a free socket. Without a timeout that can be very long, and it looks like an exhausted database pool. So each call has a time limit, and I watch how many are waiting.' },
    { q: 'How do you reproduce this before it happens in production?', a: 'I lower the limit, for example with `ulimit -n 256`, put load on the service and watch the number of open files. After the load stops, it should return to where it started.' },
    { q: 'Clients open connections and send almost nothing. What protects you?', a: 'Time limits for receiving headers and the whole request (`headersTimeout`, `requestTimeout`), and a load balancer in front that closes silent connections. Each such connection is an open file.' },
  ],
};
