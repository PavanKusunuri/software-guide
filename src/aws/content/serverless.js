import { N, Z, docs } from './helpers.js';

export const SERVERLESS = [
  {
    id: 'lambda', cat: 'serverless', icon: 'λ', name: 'Lambda', full: 'Serverless functions',
    tagline: 'Run code when something happens. No servers to manage.',
    why: 'A server that waits all day for occasional work is wasted money. Lambda runs your code only when an event arrives.',
    analogy: 'A motion-sensor light: on when someone walks in, off (and free) when the room is empty.',
    without: {
      nodes: [N('u', 0, 1, '🙂', 'User', 'rare uploads'), N('srv', 1.8, 1, '🖥️', 'Resize server', 'on 24/7'), N('bill', 3, 1, '💳', 'Bill', 'every hour')],
      steps: [
        { say: 'A whole server runs just to resize photos that arrive now and then.', set: { srv: { s: 'dim', sub: 'idle, waiting' } } },
        { say: 'It works for a moment, then waits again. You pay for the waiting.', go: [['u', 'srv', 'photo', 'info', 0], ['srv', 'bill', 'idle hours', 'warn', 1]], set: { srv: '', bill: 'warn' } },
        { say: 'Then 500 photos arrive at once, and one server cannot keep up.', go: [['u', 'srv', '500 photos', 'bad']], set: { u: 'hot', srv: { s: 'bad', sub: 'swamped' } } },
      ],
    },
    with: {
      nodes: [N('s3', 0, 1, '🪣', 'S3 upload', 'the event'), N('f1', 1.8, 0, 'λ', 'Function copy', 'running', { hidden: true }), N('f2', 1.8, 1, 'λ', 'Function copy', 'running', { hidden: true }), N('f3', 1.8, 2, 'λ', 'Function copy', 'running', { hidden: true }), N('bill', 3.05, 1, '💳', 'Bill', '0 when idle')],
      steps: [
        { say: 'No events, nothing running, and no compute charge.', set: { s3: { sub: 'quiet' }, bill: 'ok' } },
        { say: 'A photo is uploaded. Lambda runs your function for that one event.', go: [['s3', 'f2', 'event', 'info']], show: ['f2'], set: { f2: 'ok', s3: { sub: '1 photo' } } },
        { say: 'Many uploads at once? Lambda runs more copies side by side, up to your concurrency limit.', go: [['s3', 'f1', 'event', 'info'], ['s3', 'f2', 'event', 'info'], ['s3', 'f3', 'event', 'info']], show: ['f1', 'f3'], set: { f1: 'ok', f3: 'ok', s3: { s: 'hot', sub: 'many photos' } } },
        { say: 'You pay per request and for run time, measured in milliseconds.', go: [['f1', 'bill', '', 'warn'], ['f2', 'bill', 'ms used', 'warn'], ['f3', 'bill', '', 'warn']], set: { bill: { s: 'hot', sub: 'pay per use' } } },
        { say: 'Work finished, copies go away. Back to zero cost for compute.', set: { s3: { s: '', sub: 'quiet' }, f1: 'off', f2: 'off', f3: 'off', bill: { s: 'ok', sub: '0 when idle' } } },
      ],
    },
    parts: [
      { t: 'Function', d: 'Your code plus its settings.' },
      { t: 'Trigger', d: 'What invokes it: S3, API Gateway, SQS, EventBridge and many more.' },
      { t: 'Memory', d: '128 MB to 10,240 MB. CPU power grows with memory.' },
      { t: 'Concurrency', d: 'How many copies run at once. The default limit is 1,000 per Region; new accounts start lower.' },
    ],
    use: ['Event-driven work, APIs, automation, file processing.', 'Spiky or occasional workloads.'],
    watch: ['One invocation can run for at most 30 minutes.', 'A "cold start" adds delay when a new copy is created.', 'Do not keep state in the function; use a database or S3.', 'Many copies can overwhelm a SQL database; consider RDS Proxy.'],
    quiz: [{ q: 'Which workload fits Lambda best?', options: [
      ['A short task that runs on each file upload', 'Correct. Short, event-driven work is the sweet spot.'],
      ['A video export that takes 40 minutes', 'A normal function invocation stops at 15 minutes. Use a container or batch job.'],
      ['A game server that holds connections open for hours', 'Functions are short-lived. Use containers or servers.'],
    ] }],
    docs: docs('lambda/latest/dg/welcome.html'),
  },
  {
    id: 'api-gateway', cat: 'serverless', icon: '🚪', name: 'API Gateway', full: 'Managed API front door',
    tagline: 'One front door for your APIs, with security and limits built in.',
    why: 'If every service handles its own login checks and rate limits, one will get it wrong. API Gateway does it once, at the door.',
    analogy: 'A building reception: checks your ID, limits the crowd, and sends you to the right office.',
    without: {
      nodes: [N('app', 0, 0, '📱', 'Mobile app', ''), N('bot', 0, 2, '🤖', 'Abusive bot', ''), N('a', 2.5, 0, 'λ', 'Orders', 'own auth code'), N('b', 2.5, 1, 'λ', 'Users', 'own auth code'), N('c', 2.5, 2, 'λ', 'Payments', 'forgot auth!')],
      steps: [
        { say: 'The app calls each service directly. Each one re-writes login checks and limits.', go: [['app', 'a', 'call', 'info'], ['app', 'b', 'call', 'info']], set: { c: 'warn' } },
        { say: 'One service forgot the check. A bot walks right in.', go: [['bot', 'c', 'no token', 'bad']], set: { c: { s: 'bad', sub: 'wide open' } } },
        { say: 'The bot floods the others too, and real users get errors.', go: [['bot', 'a', 'flood', 'bad'], ['bot', 'b', 'flood', 'bad'], ['bot', 'c', 'flood', 'bad']], set: { a: 'bad', b: 'bad', app: 'bad' } },
      ],
    },
    with: {
      nodes: [N('app', 0, 0, '📱', 'Mobile app', 'has a token'), N('bot', 0, 2, '🤖', 'Abusive bot', 'no token'), N('gw', 1.2, 1, '🚪', 'API Gateway', 'auth + throttle'), N('a', 2.8, 0, 'λ', '/orders', ''), N('b', 2.8, 1, 'λ', '/users', ''), N('c', 2.8, 2, 'λ', '/payments', '')],
      steps: [
        { say: 'Every request enters through one URL. The gateway checks the token first.', go: [['app', 'gw', 'GET /orders', 'info', 0], ['gw', 'a', 'allowed ✓', 'ok', 1]], set: { gw: 'ok', a: 'ok' } },
        { say: 'It routes each path to the right backend.', go: [['app', 'gw', '/users', 'info', 0], ['gw', 'b', 'route', 'ok', 1]], set: { b: 'ok' } },
        { say: 'No valid token? Rejected at the door. The backend never runs.', go: [['bot', 'gw', 'no token', 'block']], set: { gw: 'hot', bot: 'warn' } },
        { say: 'Too many requests? Throttling answers "429 Too Many Requests" and protects what is behind.', go: [['bot', 'gw', 'flood', 'block', 0], ['gw', 'bot', '429', 'warn', 1]], set: { bot: 'dim' } },
      ],
    },
    parts: [
      { t: 'API types', d: 'HTTP APIs (lean and cheaper), REST APIs (more features) and WebSocket APIs (two-way).' },
      { t: 'Authorizer', d: 'Checks the caller: IAM, Cognito or JWT tokens, or your own Lambda.' },
      { t: 'Throttling', d: 'By default 10,000 requests per second per account per Region (lower in some Regions), as a best-effort target.' },
      { t: 'Stage', d: 'A deployed version of the API, such as `dev` or `prod`.' },
    ],
    use: ['Public APIs in front of Lambda or HTTP services.', 'Central authentication, throttling and logging.'],
    watch: ['Backend calls time out after 29 seconds by default.', 'HTTP and REST APIs do not have the same features; check before choosing.'],
    quiz: [{ q: 'A client sends far more requests than allowed. What does the gateway return?', options: [
      ['429 Too Many Requests', 'Correct. Throttled requests get 429 so the backend is shielded.'],
      ['503 Service Unavailable', 'That says the service has a problem. Here the client sent too much.'],
      ['403 Forbidden', 'That is about permission. The client may try again later.'],
    ] }],
    docs: docs('apigateway/latest/developerguide/welcome.html'),
  },
  {
    id: 'sqs', cat: 'serverless', icon: '📮', name: 'SQS', full: 'Simple Queue Service',
    tagline: 'A waiting line that holds work until someone can do it.',
    why: 'If one service calls another directly and it is down, the work is lost. A queue holds it safely until the worker is ready.',
    analogy: 'The order rail in a kitchen: waiters pin tickets, cooks take them when free.',
    without: {
      nodes: [N('u', 0, 1, '🙂', 'Customers', ''), N('order', 1.3, 1, '🛒', 'Order service', 'calls directly'), N('worker', 3, 1, '👷', 'Payment worker', '')],
      steps: [
        { say: 'The order service calls the worker directly and waits for it.', go: [['u', 'order', 'buy', 'info', 0], ['order', 'worker', 'charge', 'info', 1]] },
        { say: 'The worker is restarting. The call fails and that order is lost.', go: [['u', 'order', 'buy', 'info', 0], ['order', 'worker', 'order #2', 'block', 1]], set: { worker: { s: 'bad', sub: 'down' } } },
        { say: 'A rush of orders makes it worse: the failure spreads back to customers.', go: [['u', 'order', 'buy buy', 'warn', 0], ['order', 'u', 'error', 'bad', 1]], set: { order: 'bad', u: 'bad' } },
      ],
    },
    with: {
      nodes: [N('u', 0, 1, '🙂', 'Customers', ''), N('order', 1, 1, '🛒', 'Order service', ''), N('q', 2, 1, '📮', 'SQS queue', '0 waiting'), N('worker', 3.05, 1, '👷', 'Worker', ''), N('dlq', 2, 2, '🪦', 'Dead-letter queue', 'failed repeatedly')],
      steps: [
        { say: 'The order service drops a message in the queue and replies to the customer at once.', go: [['u', 'order', 'buy', 'info', 0], ['order', 'q', 'message', 'ok', 1]], set: { q: { sub: '1 waiting' }, order: 'ok' } },
        { say: 'The worker is down. Messages simply wait in the queue. Nothing is lost.', go: [['order', 'q', 'messages', 'info']], set: { worker: { s: 'off', sub: 'down' }, q: { s: 'hot', sub: '4 waiting' } } },
        { say: 'The worker returns and pulls messages at its own pace.', go: [['worker', 'q', 'poll', 'info', 0], ['q', 'worker', 'message', 'ok', 1]], set: { worker: { s: 'ok', sub: 'working' }, q: { s: '', sub: '3 waiting' } } },
        { say: 'It deletes a message only after success. If it crashes first, the message becomes visible again.', go: [['worker', 'q', 'delete ✓', 'ok']], set: { q: { sub: '0 waiting' } } },
        { say: 'A message that keeps failing is moved to a dead-letter queue for you to inspect.', go: [['q', 'dlq', 'bad message', 'bad']], set: { dlq: 'warn' } },
      ],
    },
    parts: [
      { t: 'Visibility timeout', d: 'How long a received message is hidden from others. Default 30 seconds.' },
      { t: 'Retention', d: 'How long messages are kept: 4 days by default, up to 14.' },
      { t: 'Standard vs FIFO', d: 'Standard: at-least-once, order not guaranteed. FIFO: ordered, with duplicate removal in a 5-minute window.' },
      { t: 'Dead-letter queue', d: 'Where messages go after too many failed attempts.' },
    ],
    use: ['Background jobs: emails, payments, image processing.', 'Smoothing bursts so workers are not overwhelmed.'],
    watch: ['Make workers idempotent; a message can arrive more than once.', 'A message can be at most 1 MiB; put bigger data in S3 and send a pointer.', 'Set the visibility timeout longer than the processing time.'],
    quiz: [{ q: 'The worker crashes before deleting a message. What happens?', options: [
      ['It becomes visible again and can be retried', 'Correct. Only an explicit delete removes it; after the visibility timeout it is delivered again.'],
      ['It is lost, because the worker already received it', 'Receiving only hides a message. It is gone only after it is deleted.'],
      ['It moves straight to the dead-letter queue', 'Only after it has failed the maximum number of times you set.'],
    ] }],
    docs: docs('AWSSimpleQueueService/latest/SQSDeveloperGuide/welcome.html'),
  },
  {
    id: 'sns', cat: 'serverless', icon: '📣', name: 'SNS', full: 'Simple Notification Service',
    tagline: 'Publish once, deliver to many.',
    why: 'When one event matters to many systems, calling each one in turn is slow and brittle. SNS pushes one message to every subscriber.',
    analogy: 'A group announcement: say it once, everyone in the group hears it.',
    without: {
      nodes: [N('order', 0, 1, '🛒', 'Order service', ''), N('email', 2.5, 0, '📧', 'Email', ''), N('stock', 2.5, 1, '📦', 'Inventory', ''), N('stats', 2.5, 2, '📊', 'Analytics', '')],
      steps: [
        { say: 'After each order, the code calls email, then inventory, then analytics, one by one.', go: [['order', 'email', 'call 1', 'info', 0], ['order', 'stock', 'call 2', 'info', 1], ['order', 'stats', 'call 3', 'info', 2]] },
        { say: 'Inventory is slow, so everything behind it waits.', go: [['order', 'stock', 'waiting…', 'warn']], set: { stock: { s: 'bad', sub: 'slow' }, order: 'warn' } },
        { say: 'A new team wants order events too. You must change and redeploy the order service.', set: { order: { s: 'bad', sub: 'edit code again' } } },
      ],
    },
    with: {
      nodes: [N('order', 0, 1, '🛒', 'Order service', ''), N('topic', 1.3, 1, '📣', 'SNS topic', 'orders'), N('email', 3, 0, '📧', 'Email', 'subscriber'), N('stock', 3, 1, '📮', 'Inventory queue', 'SQS subscriber'), N('stats', 3, 2, 'λ', 'Analytics', 'Lambda', { hidden: true })],
      steps: [
        { say: 'The order service publishes one message to a topic. Its job is done.', go: [['order', 'topic', 'order placed', 'info']], set: { topic: 'hot', order: 'ok' } },
        { say: 'SNS pushes a copy to every subscriber at the same time.', go: [['topic', 'email', 'copy', 'ok'], ['topic', 'stock', 'copy', 'ok']], set: { topic: '', email: 'ok', stock: 'ok' } },
        { say: 'A new team subscribes. The order service does not change at all.', show: ['stats'], set: { stats: 'hot' } },
        { say: 'Next order, all three get it. Subscribing a queue means a slow consumer can catch up later.', go: [['order', 'topic', 'order placed', 'info', 0], ['topic', 'email', '', 'ok', 1], ['topic', 'stock', 'copy', 'ok', 1], ['topic', 'stats', '', 'ok', 1]], set: { stats: 'ok' } },
      ],
    },
    parts: [
      { t: 'Topic', d: 'The channel you publish to.' },
      { t: 'Subscription', d: 'A receiver: SQS, Lambda, HTTP(S), email, SMS or mobile push.' },
      { t: 'Fan-out', d: 'One message copied to many consumers, often to several SQS queues.' },
      { t: 'Filter policy', d: 'Lets a subscriber receive only the messages it cares about.' },
    ],
    use: ['Telling several systems about the same event.', 'Alerts to people by email or SMS.'],
    watch: ['SNS pushes; it is not a place to store messages for later reading. Use an SQS subscriber for that.', 'Add dead-letter queues to subscriptions that matter.'],
    quiz: [{ q: 'What is the main difference from SQS?', options: [
      ['SNS pushes to every subscriber; SQS holds messages to be pulled', 'Correct. SNS is publish/subscribe fan-out; SQS is a queue that is polled.'],
      ['SNS keeps messages for longer than SQS', 'SNS does not keep a backlog to read later. SQS can hold messages for up to 14 days.'],
      ['SNS allows one consumer; SQS allows many', 'It is closer to the reverse: SNS copies to many, and each SQS message is for one worker.'],
    ] }],
    docs: docs('sns/latest/dg/welcome.html'),
  },
  {
    id: 'eventbridge', cat: 'serverless', icon: '🚌', name: 'EventBridge', full: 'Serverless event bus',
    tagline: 'Routes events to the right place based on what is inside them.',
    why: 'Wiring every producer to every consumer becomes a tangle. EventBridge lets producers announce facts, and rules decide who reacts.',
    analogy: 'A mail sorting centre that reads each parcel’s label and sends it down the right chute.',
    without: {
      nodes: [N('shop', 0, 0, '🛒', 'Shop', ''), N('aws', 0, 2, '☁️', 'AWS events', 'e.g. EC2 stopped'), N('ship', 2.8, 0, '🚚', 'Shipping', ''), N('fraud', 2.8, 1, '🔎', 'Fraud check', ''), N('ops', 2.8, 2, '🧑‍🔧', 'Ops alert', '')],
      steps: [
        { say: 'Each producer is hard-wired to each consumer, with its own custom code.', go: [['shop', 'ship', 'code', 'warn'], ['shop', 'fraud', 'code', 'warn'], ['aws', 'ops', 'script', 'warn']] },
        { say: 'Every producer also has to decide who cares: "if amount > 1000, also call fraud".', set: { shop: { s: 'hot', sub: 'full of if/else' } } },
        { say: 'One change breaks a connection, and nobody knows what depends on what.', go: [['shop', 'fraud', 'broke', 'block']], set: { shop: 'bad', fraud: 'bad' } },
      ],
    },
    with: {
      nodes: [N('shop', 0, 0, '🛒', 'Shop', 'sends events'), N('aws', 0, 2, '☁️', 'AWS events', 'e.g. EC2 stopped'), N('bus', 1.3, 1, '🚌', 'Event bus', 'rules'), N('ship', 3, 0, '🚚', 'Shipping', 'rule: all orders'), N('fraud', 3, 1, '🔎', 'Fraud check', 'rule: > 1000'), N('ops', 3, 2, '🧑‍🔧', 'Ops alert', 'rule: stopped')],
      steps: [
        { say: 'Producers just send an event: a small JSON fact, such as "OrderPlaced, amount 50".', go: [['shop', 'bus', 'amount: 50', 'info']], set: { bus: 'hot' } },
        { say: 'Rules match on the content. A small order goes only to shipping.', go: [['bus', 'ship', 'match', 'ok']], set: { bus: '', ship: 'ok' } },
        { say: 'A big order matches two rules, so fraud checking gets it too.', go: [['shop', 'bus', 'amount: 5000', 'info', 0], ['bus', 'ship', 'match', 'ok', 1], ['bus', 'fraud', 'match', 'warn', 1]], set: { fraud: 'ok' } },
        { say: 'Events from AWS services arrive on the default bus, and can trigger reactions too.', go: [['aws', 'bus', 'stopped', 'warn', 0], ['bus', 'ops', 'alert', 'warn', 1]], set: { ops: 'ok' } },
      ],
    },
    parts: [
      { t: 'Event', d: 'A JSON record of something that happened.' },
      { t: 'Event bus', d: 'Receives events. Every account has a default bus for AWS service events.' },
      { t: 'Rule and target', d: 'A pattern to match, and up to five places to send matching events.' },
      { t: 'Custom Event Bus', d: 'A newer model where consumers create their own subscribers. AWS recommends it for new applications.' },
    ],
    use: ['Decoupling many services around business events.', 'Reacting to AWS and SaaS events; scheduled jobs with EventBridge Scheduler.'],
    watch: ['An event can be delivered more than once; make targets idempotent.', 'Events that match no rule are not delivered anywhere.', 'For simple high-volume fan-out, SNS may be enough.'],
    quiz: [{ q: 'How does a classic EventBridge rule decide where an event goes?', options: [
      ['It matches the event content against a pattern', 'Correct. Rules match event patterns, so producers do not need to know their consumers.'],
      ['The producer names the target in the event', 'Producers only describe what happened. They do not know who listens.'],
      ['It sends each event to the next target in turn', 'That is load balancing. Every matching rule gets the event.'],
    ] }],
    docs: docs('eventbridge/latest/userguide/eb-what-is.html'),
  },
  {
    id: 'step-functions', cat: 'serverless', icon: '🪜', name: 'Step Functions', full: 'Workflow orchestration', added: true,
    tagline: 'Run multi-step processes with retries and a visible history.',
    why: 'Functions calling functions hide the process and lose track when one fails. Step Functions keeps the plan, the progress and the retries.',
    analogy: 'A checklist manager who knows which step you are on and what to do when one goes wrong.',
    without: {
      nodes: [N('a', 0, 1, 'λ', 'Reserve stock', 'calls next'), N('b', 1.5, 1, 'λ', 'Charge card', 'calls next'), N('c', 3, 1, 'λ', 'Ship order', '')],
      steps: [
        { say: 'Each function calls the next one. The process exists only inside the code.', go: [['a', 'b', 'then', 'info']], set: { a: 'ok' } },
        { say: 'Charging the card times out. Who retries? Who releases the stock?', go: [['b', 'c', '???', 'block']], set: { b: { s: 'bad', sub: 'timed out' } } },
        { say: 'The order is stuck halfway, and you dig through logs to find out where.', set: { a: { s: 'warn', sub: 'stock still held' }, c: { s: 'dim', sub: 'never ran' } } },
      ],
    },
    with: {
      nodes: [N('sf', 1.5, 0, '🪜', 'State machine', 'tracks progress'), N('a', 0, 1, 'λ', 'Reserve stock', ''), N('b', 1.5, 1.6, 'λ', 'Charge card', ''), N('c', 3, 1, 'λ', 'Ship order', ''), N('undo', 0, 2, '↩️', 'Release stock', 'if charge fails')],
      steps: [
        { say: 'You draw the workflow once. Step Functions runs step 1 and records the result.', go: [['sf', 'a', 'step 1', 'info']], set: { a: 'ok', sf: 'hot' } },
        { say: 'Step 2 fails.', go: [['sf', 'b', 'step 2', 'info']], set: { b: { s: 'bad', sub: 'timed out' } } },
        { say: 'It retries with a delay, as you configured. No retry code in the function.', go: [['sf', 'b', 'retry', 'warn']], set: { b: { s: 'ok', sub: 'succeeded' } } },
        { say: 'Step 3 runs. You can see every step, input and error in the execution history.', go: [['sf', 'c', 'step 3', 'ok']], set: { c: 'ok', sf: 'ok' } },
        { say: 'If charging had kept failing, a catch path would run the undo step instead.', go: [['sf', 'undo', 'catch', 'warn']], set: { undo: 'warn' } },
      ],
    },
    parts: [
      { t: 'State machine', d: 'The definition of your workflow.' },
      { t: 'State', d: 'One step: a task, a choice, a wait, parallel branches and so on.' },
      { t: 'Retry and Catch', d: 'Declare how to retry errors and where to go if they persist.' },
      { t: 'Standard vs Express', d: 'Standard runs up to one year; Express up to five minutes for high volume.' },
    ],
    use: ['Order processing, approvals, data pipelines.', 'Anything with several steps that must not get lost.'],
    watch: ['Express workflows may run a step more than once; design for it.', 'For a single simple task, a plain function is enough.'],
    quiz: [{ q: 'What does Step Functions add over functions calling each other?', options: [
      ['Tracked state, retries and error paths', 'Correct. The workflow is explicit, so progress and failures are managed and visible.'],
      ['Lower cost for each function call', 'You pay for the workflow as well. The benefit is control and visibility.'],
      ['Faster calls between functions', 'There is a little extra time between steps.'],
    ] }],
    docs: docs('step-functions/latest/dg/welcome.html'),
  },
];
