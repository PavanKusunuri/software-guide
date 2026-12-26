export const STEPS = [
  { id: 'req', t: 'Clarify', min: 6, icon: '❓', goal: 'Know what to build, and what not.', say: '“Before I design anything, may I check what matters most?”', do: ['3 to 5 **functions**: what can a user do?', '3 to 4 **qualities** with numbers: how many users, how fast, how fresh, how safe?', 'Say what you **leave out**, and ask if that is fine'], out: 'A short list on the board that both of you agree on.' },
  { id: 'est', t: 'Estimate', min: 4, icon: '🧮', goal: 'Find out what is hard. Is it reading, writing, or storage?', say: '“100 million a day is about 1,200 per second. One database can do that, but 100 times more reads need a cache.”', do: ['Requests per second, average and peak', 'Storage per year', 'Draw a **conclusion** from every number. Otherwise skip it'], out: 'One sentence: “The difficult part is …”' },
  { id: 'api', t: 'API & data', min: 6, icon: '🔌', goal: 'Make the functions concrete.', say: '“These four calls cover our list. The main question to the data is …”', do: ['One call for each function', 'The main tables with their **keys**', 'Choose the database by the way it is **asked**'], out: '4 calls, 3 tables, a reason for the database.' },
  { id: 'high', t: 'Draw the system', min: 12, icon: '🗺️', goal: 'A complete, simple design that fulfils every function.', say: '“Let me follow one request from the user to the database and back.”', do: ['Start simple: client, load balancer, service, database', 'Walk through each function with your finger', 'Add a component only **with a reason**'], out: 'A drawing in which each function works.' },
  { id: 'deep', t: 'Go deep', min: 12, icon: '🔬', goal: 'Show real knowledge in the two or three hard places.', say: '“The hottest point is the counter. I see two ways …”', do: ['Choose the **hardest** part yourself, or ask', 'Compare two ways, **decide**, and name the price', 'What if this machine dies? What if one key is very popular?'], out: 'Two or three decisions with their price.' },
  { id: 'end', t: 'Finish', min: 5, icon: '🏁', goal: 'Leave a clear picture.', say: '“To sum up … With more time I would look at …”', do: ['Check your list of functions and qualities', 'Name the weakest point honestly', 'Monitoring, rollout, the next growth step'], out: 'A summary in 60 seconds.' },
];

export const QUALITIES = [
  ['Scale', 'How many users, today and in two years? How many at the peak?', '1 million a day, 10 times at the weekend'],
  ['Speed', 'What may a request take? For how many of them?', '99% below 200 ms'],
  ['Availability', 'What does an hour of failure cost?', '99.9% = 43 minutes a month'],
  ['Consistency', 'May somebody see an old value? For how long?', 'Likes: 10 s. Money: never'],
  ['Durability', 'May data get lost?', 'Orders: never. Positions: yes'],
  ['Security', 'Which data is sensitive? Who may attack?', 'Card numbers, health data'],
  ['Cost', 'Is there a budget? How big is the team?', '5 people, no night shift'],
];

export const MISTAKES = [
  ['Starting to draw at once', 'You solve a problem nobody asked about. Take five minutes for questions.'],
  ['Silence', 'The interviewer grades your thinking. Say what you consider and why you drop it.'],
  ['Buzzwords', '“We use Kafka.” Why? What would happen without it? Every box needs a reason.'],
  ['Numbers without conclusions', 'Ten lines of calculation, and nothing changes in the design.'],
  ['Only the happy path', 'Ask for every arrow: what if it is slow, fails, or comes twice?'],
  ['No decision', '“You could use SQL or NoSQL.” Choose, and name the price.'],
  ['Too big', 'Five regions and 30 services for 100 requests per second. Begin simple, grow with a reason.'],
  ['Fighting hints', 'A question like “are you sure?” is a gift. Think again, aloud.'],
  ['Losing track of time', '25 minutes on the database schema. Look at the clock at each step.'],
];

export const LEVELS = [
  { t: 'Junior', icon: '🌱', d: 'A working design with guidance. You know the building blocks and can explain what each is for.', signs: ['Asks for the functions', 'Client, server, database, cache in the right place', 'Reacts well to hints'] },
  { t: 'Mid-level', icon: '🌿', d: 'A complete design mostly alone. You compare alternatives and know the common problems.', signs: ['Numbers lead to decisions', 'Sensible keys and indexes', 'Handles failure of single parts'] },
  { t: 'Senior', icon: '🌳', d: 'You lead the conversation. You find the hard part yourself and go deep in two or three areas.', signs: ['Names the price of each decision', 'Hot keys, repeats, races, migration', 'Thinks about operation: alerts, rollout, cost'] },
  { t: 'Staff and above', icon: '🏔️', d: 'You question the task itself, design for several teams and years, and know from experience what goes wrong.', signs: ['“Do we need this at all? Can we buy it?”', 'Path from today’s system to the new one', 'Borders between teams, simple on purpose'] },
];

/* links: same form as everywhere: playbook:id, q:id, guide:id, paper:id, … */
export const ROADMAPS = [
  { id: 'day', t: '1 day', icon: '🔥', who: 'The interview is tomorrow.', weeks: [
    ['Morning', ['section:framework', 'playbook:estimation', 'playbook:latency', 'playbook:multiple-servers', 'playbook:redis-cache']],
    ['Afternoon', ['playbook:indexes', 'playbook:replication', 'playbook:sharding', 'playbook:queues', 'guide:databases']],
    ['Evening', ['q:url-shortener', 'q:scale-millions', 'section:flashcards']]] },
  { id: 'week', t: '1 week', icon: '⚡', who: 'You know web development, but have never designed a large system.', weeks: [
    ['Day 1: method and numbers', ['section:framework', 'playbook:estimation', 'playbook:latency', 'playbook:availability-math']],
    ['Day 2: network and front door', ['playbook:dns', 'playbook:cdn', 'playbook:load-balancer', 'playbook:tcp-udp-http', 'playbook:api-styles']],
    ['Day 3: databases', ['playbook:sql-nosql', 'playbook:indexes', 'playbook:replication', 'playbook:sharding', 'playbook:isolation']],
    ['Day 4: cache and queues', ['playbook:redis-cache', 'playbook:cache-policies', 'playbook:queues', 'playbook:delivery-semantics', 'playbook:idempotency']],
    ['Day 5: failures', ['playbook:cap-theorem', 'playbook:timeouts-retries', 'playbook:circuit-breaker', 'playbook:rate-limiting']],
    ['Day 6: practise aloud', ['q:url-shortener', 'q:twitter', 'q:notifications', 'q:rate-limiter']],
    ['Day 7: practise aloud', ['q:proximity', 'q:payments', 'case:whatsapp', 'section:flashcards']]] },
  { id: 'month', t: '1 month', icon: '🗓️', who: 'About an hour a day. Enough for most interviews.', weeks: [
    ['Week 1: foundations and data', ['playbook:estimation', 'playbook:slo', 'playbook:proxies', 'playbook:sql-nosql', 'playbook:normalization', 'playbook:isolation', 'playbook:storage-engines', 'playbook:consistent-hashing']],
    ['Week 2: distributed systems', ['playbook:consistency-models', 'playbook:quorum', 'playbook:raft', 'playbook:distributed-locks', 'playbook:unique-ids', 'playbook:saga', 'guide:transactions']],
    ['Week 3: messages and architecture', ['playbook:kafka-log', 'playbook:backpressure', 'playbook:outbox-cdc', 'playbook:stream-processing', 'playbook:monolith-microservices', 'playbook:feed-fanout', 'playbook:containers']],
    ['Week 4: questions, one a day', ['q:twitter', 'q:dropbox', 'q:web-crawler', 'q:top-k', 'q:payments', 'q:google-docs', 'case:youtube', 'case:uber']]] },
  { id: 'quarter', t: '3 months', icon: '🏔️', who: 'For senior roles, or simply to become good at it.', weeks: [
    ['Month 1: all foundations', ['playbook', 'aws', 'patterns', 'guide:fallacies', 'guide:twelve-factor']],
    ['Month 2: depth', ['playbook:logical-clocks', 'playbook:crdt', 'playbook:merkle', 'playbook:sketches', 'playbook:olap', 'playbook:multi-tenancy', 'playbook:vector-search', 'playbook:llm-serving', 'security']],
    ['Month 2: read the papers', ['paper:gfs', 'paper:dynamo', 'paper:raft', 'paper:kafka', 'paper:spanner']],
    ['Month 3: two questions a week, with a partner', ['q:message-queue', 'q:stock-exchange', 'q:zoom', 'q:search-engine', 'q:maps', 'q:chatgpt', 'q:ai-agents']],
    ['Always: build something', ['arch', 'cases']]] },
];

/* [group, question, answer, link] */
export const CARDS = [
  ['Numbers', 'Seconds in a day (rounded)?', 'About 100,000 (exactly 86,400). So 1 million a day ≈ 12 per second.', 'playbook:estimation'],
  ['Numbers', '99.9% availability: how long may it be down in a month?', 'About 43 minutes. 99.99%: about 4.', 'playbook:availability-math'],
  ['Numbers', 'Reading 1 MB: memory, SSD, or another continent: which order of magnitude?', 'Memory: microseconds. SSD: up to a millisecond. A single round trip to another continent: 100 to 200 ms.', 'playbook:latency'],
  ['Numbers', 'Two parts in a row with 99.9% each: what do you get?', '99.8%. In a row you multiply; next to each other (copies) the failures multiply.', 'playbook:availability-math'],
  ['Numbers', '2¹⁰, 2²⁰, 2³⁰, 2⁴⁰?', 'Thousand (KB), million (MB), billion (GB), trillion (TB).', 'playbook:estimation'],
  ['Numbers', 'Why look at p99 and not the average?', 'The average hides the slow ones. A page with 100 calls nearly always meets a 1% slow one (63%).', 'playbook:latency'],
  ['Network', 'TCP or UDP?', 'TCP: complete and in order (web, databases). UDP: quick, losses allowed (video calls, games, DNS). HTTP/3 builds its own reliability on UDP.', 'playbook:tcp-udp-http'],
  ['Network', 'L4 or L7 load balancer?', 'L4 sees only addresses and ports. L7 understands HTTP and can route by path or cookie.', 'playbook:proxies'],
  ['Network', 'Forward proxy or reverse proxy?', 'Forward: stands before the clients. Reverse: stands before the servers.', 'playbook:proxies'],
  ['Network', 'What does a CDN do for things that cannot be cached?', 'Ends TLS near the user and uses warm, quick connections to your server.', 'playbook:cdn'],
  ['Network', 'WebSocket or SSE?', 'SSE: only server to client, normal HTTP, reconnects itself. WebSocket: both directions.', 'guide:realtime'],
  ['Data', 'What does an index cost?', 'Space, and extra work with every write. In return, reads need log(n) steps instead of n.', 'playbook:indexes'],
  ['Data', 'B-tree or LSM tree?', 'B-tree: quick reading, changes in place. LSM: quick writing, tidies up later (compaction).', 'playbook:storage-engines'],
  ['Data', 'What is a phantom read?', 'The same query returns new rows the second time, because another transaction inserted them.', 'playbook:isolation'],
  ['Data', 'What is write skew?', 'Two transactions each read the same facts, change different rows, and together break a rule. Only serializable (or a lock) prevents it.', 'playbook:isolation'],
  ['Data', 'What makes a good shard key?', 'It is in nearly every query, has many values, and spreads load evenly.', 'playbook:sharding'],
  ['Data', 'Why consistent hashing?', 'With hash % N almost all keys move when N changes. On the ring only about 1/N move.', 'playbook:consistent-hashing'],
  ['Data', 'Why delete a cache key instead of updating it?', 'Two writers can update the cache in the wrong order and leave an old value.', 'playbook:cache-policies'],
  ['Data', 'What is a cache stampede?', 'A popular key ends, and thousands of requests calculate it at once. Let one do it; the others wait or take the old value.', 'playbook:redis-cache'],
  ['Data', 'What can a Bloom filter say for sure?', '“Definitely not in the set.” A yes is only “probably”.', 'playbook:bloom-filters'],
  ['Distributed', 'CAP in one sentence?', 'When the network splits, you choose: refuse some requests (consistent) or answer with possibly old data (available).', 'playbook:cap-theorem'],
  ['Distributed', 'What does PACELC add?', 'Else, without a split, you still choose between latency and consistency.', 'playbook:consistency-models'],
  ['Distributed', 'When does a read surely see the newest write?', 'When W + R > N: the two groups overlap in at least one copy.', 'playbook:quorum'],
  ['Distributed', 'Why 3 or 5 Raft servers and not 4?', '4 survive only one failure, like 3, but need one more vote.', 'playbook:raft'],
  ['Distributed', 'What is a fencing token?', 'A number that rises with each lock. The storage refuses older numbers, so a holder that wakes up late does no harm.', 'playbook:distributed-locks'],
  ['Distributed', 'Why not order events by clock time?', 'Clocks differ by milliseconds or more, and can jump back. Lamport or vector clocks follow cause and effect.', 'playbook:logical-clocks'],
  ['Distributed', 'What is the weak point of two-phase commit?', 'If the coordinator dies after “prepare”, everyone waits with their locks.', 'playbook:two-phase-commit'],
  ['Distributed', 'Saga or transaction?', 'A saga is a row of local transactions with an “undo” for each. Others can see the state in between.', 'playbook:saga'],
  ['Distributed', 'How is a Snowflake ID built?', '41 bits time, 10 bits machine, 12 bits counter.', 'playbook:unique-ids'],
  ['Messages', 'Can you get “exactly once” delivery?', 'Not across a network in general. You get “at least once”, and make the effect happen once by recognising repeats.', 'playbook:delivery-semantics'],
  ['Messages', 'Where does Kafka guarantee order?', 'Only inside one partition. So give related events the same key.', 'playbook:kafka-log'],
  ['Messages', 'Which problem does the outbox solve?', 'Saving in the database and sending a message are two steps; a crash between them loses one. The outbox puts both into one transaction.', 'playbook:outbox-cdc'],
  ['Messages', 'What is backpressure?', 'The receiver tells the sender to slow down, instead of letting an endless queue grow.', 'playbook:backpressure'],
  ['Messages', 'What is a watermark?', 'A statement “events up to this time have probably all arrived”, so a window can be closed.', 'playbook:stream-processing'],
  ['Messages', 'Count different visitors with 12 KB?', 'HyperLogLog, with about 1% error.', 'playbook:sketches'],
  ['Reliability', 'SLI, SLO, SLA?', 'What you measure; the goal you set yourself; the contract with a penalty.', 'playbook:slo'],
  ['Reliability', 'How do you repeat a failed call politely?', 'A growing pause (exponential backoff) with a random part (jitter), a maximum number, and only if repeating is harmless.', 'playbook:timeouts-retries'],
  ['Reliability', 'What does a circuit breaker do?', 'After many errors it stops calling for a while, fails at once, and then tests with a few calls.', 'playbook:circuit-breaker'],
  ['Reliability', 'RPO and RTO?', 'How much data you may lose (time since the last copy); how long the recovery may take.', 'playbook:backup-failover'],
  ['Architecture', 'What is a distributed monolith?', 'Services that must be released together or share a database: the cost of both, the advantage of neither.', 'playbook:monolith-microservices'],
  ['Architecture', 'Push or pull for feeds?', 'Push into the followers’ lists for normal people, pull for stars, merged when reading.', 'playbook:feed-fanout'],
  ['Architecture', 'Container or VM?', 'Containers share the kernel: small and quick. VMs have their own: stronger separation.', 'playbook:containers'],
  ['Architecture', 'How do you change a column without downtime?', 'Expand and contract: add the new one, write both, copy old rows, read the new one, remove the old one.', 'playbook:online-migrations'],
  ['AI', 'What limits the number of users per GPU?', 'Usually the memory for the KV cache, which grows with every token.', 'playbook:llm-serving'],
  ['AI', 'RAG gives a wrong answer. First check?', 'Whether the right passage was found. Mostly the search failed, not the model.', 'playbook:rag'],
  ['AI', 'What does HNSW give up?', 'A little recall: it may miss some true neighbours, but compares hundreds of points instead of millions.', 'playbook:vector-search'],
];
