/* Extra questions for the design problems in data12.js and data13.js:
   id -> [[question, options, index of the answer, why]]. */
export default {
  'chat-messaging': [
    ['Why are messages numbered per chat and not by the phone’s clock?', ['Clocks are too precise', 'Phone clocks can be wrong, and only the order inside a chat matters', 'Numbers use less space', 'To encrypt them'], 1, 'One owner per chat can hand out numbers in order, and a gap shows that something is missing.'],
    ['A group has 500 members. Why store one copy of each message per chat?', ['So it can be encrypted', 'To avoid 500 writes for every message', 'Because databases forbid copies', 'To show read ticks'], 1, 'Each member keeps only a read position.'],
  ],
  'payment-system': [
    ['What does a double-entry ledger guarantee?', ['Payments are faster', 'Every movement has matching debit and credit lines that sum to zero', 'No refunds are needed', 'The provider cannot fail'], 1, 'Money is moved between accounts, never created or lost, and every change can be traced.'],
    ['Why run a daily reconciliation if webhooks exist?', ['Webhooks can be lost, late or wrong, and books must match the provider', 'To charge customers again', 'To speed up payments', 'Because the law forbids webhooks'], 0, 'It is the safety net that finds what every other path missed.'],
  ],
  'cdn-design': [
    ['What does an origin shield do?', ['Encrypts the origin disk', 'Lets many edge locations share one second cache, so the origin gets far fewer requests', 'Blocks all attacks', 'Replaces DNS'], 1, 'Misses from all edges meet there first.'],
    ['Which header lets the CDN serve an old copy while it fetches a new one?', ['no-store', 'stale-while-revalidate', 'must-understand', 'Set-Cookie'], 1, 'The visitor does not wait for the refresh.'],
  ],
  'ad-serving': [
    ['Why does each ad server get a share of a campaign’s budget?', ['To hide the budget', 'A single counter for all requests would be a hot spot', 'Servers cannot read databases', 'To make the auction fair'], 1, 'The price is a small possible overspend, corrected by the event pipeline.'],
    ['What is pacing?', ['Showing ads more slowly on screen', 'Spreading a daily budget over the day', 'Limiting request size', 'Sorting ads by age'], 1, 'Without it the budget can be gone in the first hour.'],
  ],
  'live-comments': [
    ['Why is one batch per second sent to each viewer?', ['It reduces the number of messages enormously at almost no cost to the experience', 'SSE allows only one message', 'To keep order exact', 'To avoid a database'], 0, 'A million viewers get a million messages per second instead of billions.'],
    ['Which events must never be sampled away?', ['Hearts', 'Moderation deletions', 'Greetings', 'Emoji'], 1, 'A removed comment has to disappear for everyone.'],
  ],
  whiteboard: [
    ['Two people change the colour of the same shape at once. What does a per-property last-writer-wins rule do?', ['Deletes the shape', 'Keeps the change the server ordered last', 'Creates two shapes', 'Locks the board'], 1, 'Simple and predictable; other properties are not affected.'],
    ['Why are cursor positions not saved?', ['They are secret', 'They are worthless a moment later and would be most of the writes', 'Databases cannot store points', 'They never change'], 1, 'Presence data lives in memory only.'],
  ],
  'api-gateway-design': [
    ['Why does the gateway keep routes in memory?', ['It has no disk', 'They are needed on every request and must not depend on another call', 'To encrypt them', 'Routes never change'], 1, 'The control plane pushes changes; requests never wait for it.'],
    ['One service becomes very slow. What protects the others?', ['A bigger gateway disk', 'Separate connection limits and a circuit breaker per service', 'Retrying every call three times', 'Removing all timeouts'], 1, 'Otherwise the slow service uses up all connections.'],
  ],
  'log-aggregation': [
    ['Why put a queue between the agents and the search store?', ['To make logs shorter', 'It absorbs bursts and lets the store be repaired without losing lines', 'Search stores cannot read files', 'To add indexes'], 1, 'Error storms arrive faster than the store can index.'],
    ['What makes “index labels only” cheaper than full-text indexing?', ['The logs are deleted', 'Far less index is written and stored; the text is scanned at query time', 'Queries are not allowed', 'It uses no disk'], 1, 'The trade is slower searches over long periods.'],
  ],
  'llm-gateway': [
    ['What is a model alias such as “fast” for?', ['Hiding the price', 'Teams keep their code while the platform changes the model behind the name', 'Compressing prompts', 'Skipping authentication'], 1, 'Routing and fallbacks are configured in one place.'],
    ['Why is a similar-meaning response cache risky?', ['It is slow', 'A question that only looks alike can get the wrong answer', 'It needs no memory', 'It breaks streaming'], 1, '“Cancel my order” and “how do I cancel an order” are not the same request.'],
  ],
  'model-evaluation': [
    ['Why run each test case several times?', ['To warm the cache', 'Model answers vary, and one run can be lucky or unlucky', 'The judge needs training', 'To use the budget'], 1, 'Repeats show how stable a score is.'],
    ['Why hide from the judge which answer is from the new model?', ['To save tokens', 'So that names and positions cannot bias the grade', 'Because the law requires it', 'So it runs faster'], 1, 'Swapping the order also removes position bias.'],
  ],
  'gpu-scheduler': [
    ['What is backfill?', ['Copying data to new GPUs', 'Running short jobs in the gap while machines are held for a big job', 'Restarting failed jobs twice', 'Adding more teams'], 1, 'It raises use without delaying the reserved job.'],
    ['What limits the damage when a job is preempted or a machine fails?', ['A faster scheduler', 'Regular checkpoints', 'More log lines', 'A second queue'], 1, 'Only the work since the last checkpoint is lost.'],
  ],
  'code-completion': [
    ['Why send the same session to the same model server?', ['To share passwords', 'It can reuse the already processed beginning of the context', 'Other servers are offline', 'To count developers'], 1, 'Most of the input repeats between keystrokes.'],
    ['Which measure says most about usefulness?', ['Suggestions shown', 'Suggestions accepted and still in the code later', 'Tokens produced', 'Requests per second'], 1, 'An accepted line that is deleted at once did not help.'],
  ],
};
