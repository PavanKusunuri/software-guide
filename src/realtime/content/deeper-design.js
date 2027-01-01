/* Harder follow-ups for the design and behavioural questions, keyed by question id (see content/index.js) */
export const FOLLOW_DESIGN = {
  'database-and-stack': [
    { q: 'A young product changes its data every week. Does that not favour a document database?', a: 'The data still has relations, and changing tables is cheap while they are small. For the parts that really vary I use `JSONB`. With documents the code must keep handling every old shape.' },
    { q: 'How do you check your choice before you commit to it?', a: 'I write the five most frequent queries against a test database with as much data as we expect in two years, and measure them. A day or two of this is cheaper than a migration.' },
    { q: 'The product is sold to companies, each with its own data. What does that change?', a: 'I plan the separation from the first day: a tenant ID in every table, rules in the database, and cache keys that include it. Adding it later means touching every query.' },
  ],
  'lambda-vs-cron': [
    { q: 'The schedule is 2:30 at night in a local time zone. What happens when the clocks change?', a: 'EventBridge Scheduler skips a time that does not exist that night, and runs only once when the hour repeats. For a job that must run daily I use UTC or a time outside that window.' },
    { q: 'How do you test a job that runs at night?', a: 'The handler takes the date from the event, so in staging I call it with any date I like. The schedule itself I check once, by letting it run in a few minutes.' },
    { q: 'Is Lambda really cheaper here?', a: 'A few minutes a night costs almost nothing, and a server running all day costs more. But the stronger reason is less to operate. On a server that already exists and is looked after, the saving is tiny.' },
  ],
  'monolith-or-microservices': [
    { q: 'An order now needs the payment service and the stock service. How do they stay consistent?', a: 'There is no shared transaction any more. I do it in steps, reserve, pay, confirm, and undo earlier steps when a later one fails. Events go out through an outbox so that none is lost.' },
    { q: 'The new service is down. What happens to the monolith?', a: 'I decide that for each call: a time limit and a fallback, or put the work in a queue. If nothing works without the new service, I have added a point of failure and gained little.' },
    { q: 'How do you move the data of the module out of the shared database?', a: 'First the new service becomes the only one that writes those tables, and others ask through its interface. Only then do I copy them to their own database, compare and switch, with a way back.' },
  ],
  'lost-event': [
    { q: 'Your relay publishes while it holds a database transaction. What is the risk?', a: 'A slow broker keeps rows locked and a connection busy. I use small batches and a time limit, or mark the rows as taken, commit, publish and then mark them as sent.' },
    { q: 'Can the events arrive in the wrong order?', a: 'Yes, with several relays or retries. If order matters for one order, its events go to the same partition through one relay, or the consumer checks a version number and ignores older ones.' },
    { q: 'The outbox table grows for ever. What do you do?', a: 'I delete sent rows after some days, or partition by date and drop old parts. A partial index on the unsent rows keeps the relay fast.' },
  ],
  'giant-if-else': [
    { q: 'In your code, what happens for a type that nobody knows, such as a typing mistake?', a: 'It falls through to `legacyPay`, which must reject it. Once the last branch has moved, I replace that call with a clear error.' },
    { q: 'For a refund, where do you get the payment type from?', a: 'From the stored payment, never from the request. The type was saved when the customer paid, and it decides which module refunds.' },
    { q: 'One payment type only reports the result later, by webhook. Does your interface still fit?', a: 'Only if `pay` can answer “pending”. So every type returns the same statuses, pending, paid or failed, and callers must handle all three. Otherwise the interface promises something that is not true.' },
  ],
  'swap-payment-provider': [
    { q: 'In your code, the old adapter always says `retryable: false`. Is that right?', a: 'It is simplified. The old SDK throws on errors, and this adapter does not catch them. Each adapter should turn errors into the shared result, or the callers still depend on the old SDK.' },
    { q: 'With the new provider, login codes are accepted but do not arrive in one country. How do you notice?', a: 'I do not trust “accepted”. I measure how many codes are actually entered, by country and provider, and alert on a drop. Then the flag switches that country back.' },
    { q: 'Both providers send delivery reports by webhook. How do you handle that during the change?', a: 'One endpoint for each, both translating into our own event. The old one stays until its last messages are reported, also after all traffic has moved.' },
  ],
  'current-architecture': [
    { q: 'Why one application and not microservices?', a: 'Answer with your own reasons. In the example: one team, one release, and modules with clear borders. We would split a part off if teams started to block each other or one part needed very different scaling.' },
    { q: 'The worker is down for an hour. What do your users notice?', a: 'In the example: orders still work, because the events wait in the queue. Emails and the warehouse message are late. An alert on the age of the oldest message tells us before customers do.' },
    { q: 'How do you notice that something is broken?', a: 'Name real signals. In the example: alerts on errors and response time, on the queue age, and on orders dropping below normal, with a request ID to follow one case through the logs.' },
  ],
  'most-difficult-task': [
    { q: 'How did you prove that the fix worked?', a: 'Have a measurement. In the example: I reproduced it with a fake warehouse that answered slowly, saw no second shipment after the fix, and counted duplicates for some weeks, with an alert for any new one.' },
    { q: 'You raised the timeout and made the consumer idempotent. Did you need both?', a: 'In the example: the longer timeout makes repeats rare, and idempotency makes them harmless. Only the second is a guarantee, and the warehouse call needs its own key, since a database cannot take back a parcel.' },
    { q: 'What did the others in the team do?', a: 'Say it plainly and give them credit. Then return to your own part: the analysis, the decisions and the code that were yours. Taking everything as your own is noticed quickly.' },
  ],
  'disagree-deadline': [
    { q: 'How sure are you about the six weeks?', a: 'I give a range and name the biggest unknowns. If one of them can be settled by trying for two days, I do that first, and the estimate gets much better.' },
    { q: 'The small version is agreed, and in week one the client asks for more. What do you do?', a: 'I write the wish down, show what it would push out of the two weeks, and let my manager choose. Quietly accepting it breaks the promise we just made.' },
    { q: 'It is day ten, and you will not make it. What do you say?', a: 'I say it the same day, with what already works, what is missing, a new date and one or two options. I do not hope for a miracle in the last three days.' },
  ],
  'review-and-mentor': [
    { q: 'The junior is upset by your feedback. What do you do?', a: 'I talk with them in person and ask how it came across. I separate the code from the person, name what they did well and agree on one or two things for next time, not ten.' },
    { q: 'A senior colleague approves every pull request within a minute. What do you do?', a: 'I speak with them privately and ask why: often it is time pressure or very large changes. We agree on smaller ones and on a real review for risky areas such as payments and permissions.' },
    { q: 'How do you keep reviews from slowing the team down?', a: 'An agreed answer time, such as the same day, small pull requests, tools for style and formatting, and design questions settled before the code is written.' },
  ],
  'using-ai-at-work': [
    { q: 'The AI suggests a package you have never heard of. What do you check?', a: 'That it exists and is the one I think: attackers register names that assistants tend to invent. Then who maintains it, how many use it, and whether I need a package at all.' },
    { q: 'You let an AI agent run commands in your project. What do you watch?', a: 'It gets only the access it needs and no production credentials, and I confirm anything that deletes or publishes. Text it reads from outside may contain instructions, and I read the diff before merging.' },
    { q: 'How do you know that it really makes you faster?', a: 'I count the whole task, including checking and repairing, not how fast code appears. For some work it clearly helps, and for some I am quicker alone, so I use it accordingly.' },
  ],
  'biggest-mistake': [
    { q: 'Why did the review not catch it?', a: 'Without blaming the reviewer. In the example: it looked like a normal line, and nothing showed how big the table was. That is why the check now lives in the pipeline and not in somebody’s memory.' },
    { q: '`CREATE INDEX CONCURRENTLY` has traps of its own. Which?', a: 'It cannot run inside a transaction, takes longer and waits for old transactions to finish. If it fails, it leaves an invalid index behind that I must drop before trying again.' },
    { q: 'What does the lock timeout protect you from?', a: 'A migration that waits for a lock makes every later query on that table wait behind it. With a timeout it gives up after a few seconds, and I run it again at a quieter moment.' },
  ],
};
