/* The hands-on labs, in one place for the home page and /labs. `brk` is what you can actually do to
   the simulation and `learn` is what it shows. Keep both true to the controls on the page. */
export const TOPICS = ['System design', 'Reliability', 'Data', 'Payments & surges', 'Frontend', 'Backend', 'Cloud', 'Security'];

const L = (id, topic, icon, title, to, brk, learn) => ({ id, topic, icon, title, ...to, brk, learn });
const lesson = (item) => ({ ep: 'playbook', item });
const page = (ep, item) => ({ ep, item: item ?? null });
const atlas = (name) => ({ href: `/${name}/index.html` });

export const LABS = [
  L('scaling', 'System design', '↕️', 'Vertical vs horizontal scaling', lesson('vertical-horizontal'), 'Push traffic past one machine, then kill it.', 'Why one bigger server is still a single point of failure.'),
  L('charge-once', 'Payments & surges', '💳', 'Charge Once: one payment, never two', page('checkout'), 'Double-tap, time out the gateway or crash after charging.', 'Idempotency keys, unique constraints, an outbox and reconciliation.'),
  L('react-atlas', 'Frontend', '⚛️', 'React Interview Atlas', atlas('react-atlas'), 'Use an index as a key or capture a stale value.', 'Rendering, keys, hooks and effects in ten small labs.'),
  L('load-balancer', 'System design', '🚦', 'Load balancer', lesson('load-balancer'), 'Slow one server down and switch algorithms.', 'Why round robin struggles when requests are uneven.'),
  L('redis-cache', 'Data', '⚡', 'Redis cache', lesson('redis-cache'), 'Shrink the cache, flush it or change a row behind its back.', 'Hit rate, eviction, TTL and stale data.'),
  L('incidents', 'Reliability', '🚨', 'Incident Lab', page('incidents'), 'Take the on-call role during an outage.', 'Make each call, see the score, then read the postmortem.'),

  L('auto-scaling', 'System design', '📈', 'Auto scaling', lesson('auto-scaling'), 'Replay a traffic wave or a flash-sale spike with slow server boots.', 'Why scaling lags behind spikes, and what it costs compared with a fixed fleet.'),
  L('queues', 'Backend', '📬', 'Queues and background jobs', lesson('queues'), 'Crash a worker or send a poison job.', 'Why async work survives spikes, and what a dead-letter queue is for.'),
  L('cdn', 'System design', '🌍', 'CDN', lesson('cdn'), 'Change the TTL, purge the edges and send a burst of users.', 'How edge caching cuts latency and origin load.'),
  L('rate-limiting', 'Reliability', '🛑', 'Rate limiting', lesson('rate-limiting'), 'Send bursts at fixed window, sliding window and token bucket.', 'How each one treats a burst.'),
  L('replication', 'Data', '🪞', 'Database replication', lesson('replication'), 'Add lag, write, read a replica and crash the primary.', 'Stale reads and the async versus sync trade-off.'),
  L('sharding', 'Data', '🧩', 'Sharding', lesson('sharding'), 'Add a shard, or add one celebrity account.', 'Hot shards and the cost of moving keys.'),
  L('indexes', 'Data', '🔎', 'Indexes', lesson('indexes'), 'Grow a table to millions of rows and run queries.', 'Why scan cost grows with the table and index cost barely does.'),
  L('connection-pooling', 'Data', '🔌', 'Connection pooling', lesson('connection-pooling'), 'Add app instances and watch the connection count.', 'Why pool size times instances matters.'),
  L('timeouts-retries', 'Reliability', '⏱️', 'Timeouts and retries', lesson('timeouts-retries'), 'Make a dependency slow and tune timeouts and retries.', 'How retries without backoff make an outage worse.'),
  L('circuit-breaker', 'Reliability', '🔌', 'Circuit breaker', lesson('circuit-breaker'), 'Kill a downstream service and watch the breaker open.', 'Failing fast instead of queuing on a dead dependency.'),
  L('health-checks', 'Reliability', '🩺', 'Health checks', lesson('health-checks'), 'Crash or freeze a server and tune the probes.', 'Fast detection against false alarms.'),
  L('chaos', 'Reliability', '🐒', 'Chaos experiments', lesson('chaos'), 'Switch off the database, cache or API.', 'Which fallbacks keep checkout working.'),
  L('degradation', 'Reliability', '🪂', 'Graceful degradation', lesson('graceful-degradation'), 'Overload a shop page and take services down.', 'Choosing what to drop before the whole page fails.'),
  L('idempotency', 'Payments & surges', '🔁', 'Idempotency keys', lesson('idempotency'), 'Lose the reply and pay again, with and without a key.', 'Why a retried request must not charge twice.'),
  L('flash-sale', 'Payments & surges', '⚡', 'Flash Sale', page('flashsale'), 'Send a same-instant rush and fail Redis over.', 'Never oversell, and turn losers away cheaply.'),
  L('rail-rush', 'Payments & surges', '🚆', 'Rail Rush', page('rail'), 'Race two buyers for one berth, or pay late.', 'Seat holds, payment timeouts and duplicate callbacks.'),
  L('live-match', 'Payments & surges', '🏏', 'Live Match', page('livematch'), 'Send updates twice, out of order or all at once.', 'Ordering, de-duplication and cache stampedes.'),
  L('react-deep', 'Frontend', '🔬', 'React Deep Dive', page('react'), 'Change state and count the re-renders.', 'What re-renders, and what memoisation buys you.'),
  L('react-build', 'Frontend', '🛠️', 'React machine coding', page('reactbuild'), 'Use the components an interview asks you to build.', 'Search, forms, tables, Kanban and more.'),
  L('js-labs', 'Frontend', '🟨', 'JavaScript labs', page('jslab'), 'Run the closure loop bug, copy and promise examples.', 'What the code really does, step by step.'),
  L('node-atlas', 'Backend', '🟢', 'Node.js Interview Atlas', atlas('node-atlas'), 'Order the event loop, block it, or apply backpressure.', 'How Node schedules work.'),
  L('node-labs', 'Backend', '🧵', 'Node.js interview labs', page('nodelab'), 'Block the event loop, then move the work to a Worker.', 'Streams, rate limiting and caching.'),
  L('sql', 'Data', '🗄️', 'SQL Lab', page('sql'), 'Run your own queries on a real SQLite database in the browser.', 'WHERE, joins and GROUP BY, animated.'),
  L('dynamodb-atlas', 'Data', '⚡', 'DynamoDB Interview Atlas', atlas('dynamodb-atlas'), 'Melt a hot partition and compare Query with Scan.', 'Partition keys, capacity and single-table design.'),
  L('aws-atlas', 'Cloud', '☁️', 'AWS Interview Atlas', atlas('aws-atlas'), 'Fail a zone, scale a fleet and test IAM policies.', 'Core AWS services in twenty labs.'),
  L('git-cicd', 'Cloud', '🌿', 'Git and CI/CD', page('gitcicd'), 'Run Git commands on a live graph and break a pipeline.', 'What each command does, and how gates catch bad releases.'),
  L('defense', 'Security', '🛡️', 'Defense Lab', page('defense'), 'Pick tools while an attack is running.', 'Which control stops DDoS, bots, injection and clickjacking.'),
];

export const FEATURED = ['scaling', 'charge-once', 'react-atlas', 'load-balancer', 'redis-cache', 'incidents'].map((id) => LABS.find((l) => l.id === id));
