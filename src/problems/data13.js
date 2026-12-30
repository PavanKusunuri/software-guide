/* Design problems, batch 13: shared infrastructure and the newer AI questions.
   Numbers are teaching estimates; state your own assumptions in an interview. */
export const BATCH13 = [
  {
    id: 'whiteboard', cat: 'apps', icon: '🖍️', title: 'Collaborative whiteboard (Miro-style)', tagline: 'Many hands on one endless canvas.',
    freq: 'Common', level: 'SDE-2 to Senior', minutes: 40,
    prompt: 'Design an online whiteboard. Several people draw shapes, notes and lines on a large canvas at the same time, see each other’s cursors, and can work offline for a while.',
    req: {
      functional: ['Create, move, change and delete objects', 'See changes and cursors of others live', 'Undo your own actions', 'Work through a short loss of network', 'History and sharing with rights'],
      nonfunctional: ['Own actions show instantly', 'Others see them within 200 ms', 'All copies end up the same', 'Boards with 100,000 objects open quickly'],
      out: ['Video calls', 'Drawing recognition', 'Payments'],
    },
    estimate: {
      assume: ['1M boards open at the peak with 5 people each', '20% of people are active at a time and send 20 updates per second while moving', 'An update is 100 bytes', 'A server holds 2,000 busy boards'],
      rows: [
        ['Connections', '5M', '1M × 5'],
        ['Updates arriving', '~20M/s', '5M × 20% × 20'],
        ['Sent out', '~80M/s', 'each update goes to the 4 others'],
        ['After batching every 50 ms', 'at most 20 messages per second and person', 'many updates fit in one message'],
        ['Board servers', '~500', '1M ÷ 2,000'],
      ],
      takeaway: 'The data is small but **chatty**. Cursor movement is thrown away after use; only real changes are saved. All people of one board should meet on **one server**.',
    },
    api: [
      { m: 'WS', p: '/boards/{id}', d: 'Operations both ways: `{ opId, objectId, field, value }`.' },
      { m: 'GET', p: '/v1/boards/{id}/snapshot', d: 'The current objects, plus the number of the last operation.' },
      { m: 'PUT', p: '/v1/boards/{id}/members/{user}', d: 'Role: viewer, commenter or editor.' },
    ],
    data: [
      { name: 'objects', store: 'Memory of the board server', fields: 'id → { type, x, y, size, style, z }', why: 'Each property is changed on its own.' },
      { name: 'operation log', store: 'Append-only store', fields: 'board, seq, opId, change, user', why: 'Recovery, history and catching up.' },
      { name: 'snapshots', store: 'Object storage', fields: 'board, up_to_seq, content', why: 'Opening does not replay years of history.' },
      { name: 'presence', store: 'Memory only', fields: 'user → cursor, selection', why: 'Worthless after a second.' },
    ],
    arch: {
      intro: 'A **router** sends everybody on one board to the same **board server**, which keeps the board in memory, numbers each change, saves it and forwards it to the others.',
      tiers: [
        { n: 'Devices', nodes: [['a', 'Editor A'], ['b', 'Editor B']] },
        { n: 'Edge', nodes: [['rt', 'Router', 'board → server'], ['api', 'HTTP API']] },
        { n: 'Live', nodes: [['room', 'Board server', 'in memory'], ['co', 'Coordination', 'who owns which board']] },
        { n: 'Storage', nodes: [['log', 'Operation log'], ['snap', 'Snapshots'], ['db', 'Boards + rights']] },
      ],
      paths: [
        { name: 'Open a board', steps: [
          { nodes: ['a', 'api', 'db'], text: 'Check the right to open it.' },
          { nodes: ['a', 'rt', 'co', 'room'], text: 'Find or assign the server of this board.' },
          { nodes: ['room', 'snap', 'log', 'a'], text: 'It loads the last snapshot and later operations, then sends the current state.' },
        ] },
        { name: 'Move a shape', steps: [
          { nodes: ['a'], text: 'The app moves it at once and remembers the operation as not yet confirmed.' },
          { nodes: ['a', 'room', 'log'], text: 'The server checks, numbers and saves it.' },
          { nodes: ['room', 'b'], text: 'The others receive it in the next batch.' },
        ] },
        { name: 'Reconnect', steps: [
          { nodes: ['a', 'room', 'log'], text: 'The device sends the last number it saw and its unconfirmed operations.' },
        ] },
      ],
    },
    deep: [
      { t: 'Two people change the same thing', body: [], options: [
        ['Lock the object', 'Simple', 'Feels slow; locks remain after a crash'],
        ['Last writer wins per property', 'Simple and predictable', 'One of two simultaneous changes to the same property disappears'],
        ['CRDT or operational transformation', 'Merges also offline work and text', 'More complex, more memory'],
      ], pick: 'Objects are independent, so **last writer wins per property**, decided by the server order, covers most cases. Use a text CRDT or OT only inside text boxes.' },
      { t: 'Order in layers and lines', body: ['Two people bring objects to the front. Give each object a position that can always be split (fractional indexing: between 1 and 2 comes 1.5) instead of renumbering all. A line refers to the **ids** of the shapes it connects, so it follows them; if a shape is deleted, the line keeps its last end point.'] },
      { t: 'Large boards', body: ['Do not send or draw 100,000 objects. Divide the canvas into tiles, load what is visible plus a margin, and subscribe to changes of those areas. Draw with a canvas, not one DOM element per object.'] },
      { t: 'Undo', body: ['Undo only **your own** last action, as a new operation that restores the old values. If somebody else changed the object meanwhile, skip that property instead of destroying their work.'] },
    ],
    failures: [
      ['A board server dies', 'Editing stops for a moment', 'Another takes over from snapshot and log; devices reconnect'],
      ['Two servers think they own a board', 'Diverging copies', 'Leases with fencing numbers; the log accepts only the current owner'],
      ['A device was offline for a day', 'Many old operations', 'Apply them by the normal rules; show what was not possible'],
      ['One board is shared with 10,000 viewers', 'The server is overloaded', 'Viewers get updates through a separate fan-out layer, fewer per second'],
    ],
    tradeoffs: [
      ['One server per board', 'Any server', 'One clear order without coordination between machines'],
      ['Show before confirmation', 'Wait for the server', 'Drawing feels direct'],
      ['Properties, not whole objects', 'Send the object', 'Fewer conflicts and less data'],
      ['Cursors never saved', 'Save everything', 'Most of the traffic disappears from storage'],
    ],
    evolve: [
      ['Start', 'One WebSocket server, boards as JSON in a database.'],
      ['Growth', 'Board routing, operation log and snapshots, rights.'],
      ['Scale', 'Tiles for large boards, offline editing with CRDTs, regions.'],
    ],
    answer: [
      'All people on a board connect to **one board server**, chosen by a coordination service. It holds the board in memory and gives every operation a number, so there is one order without locks.',
      'The app applies a change **at once** and confirms it later. Operations change **single properties**, so two people moving different things never clash, and on the same property the later one wins. Text boxes use a CRDT or OT.',
      'Operations go to an append-only log, with snapshots for quick opening. Cursors are sent but never stored, updates are bundled every 50 ms, and large boards are loaded by the visible area.',
    ],
    mistakes: ['Sending the whole board after each change', 'Saving every cursor movement', 'Locking objects with no expiry', 'Spreading one board over many servers', 'Undo that reverts the work of others'],
    followups: [
      { q: 'How does offline editing merge?', hint: 'Each change carries its base state; a CRDT merges automatically, while last-writer-wins needs a clear rule, such as keeping the server’s newer value and telling the person.' },
      { q: 'How do you move a board to another server?', hint: 'Stop accepting for a moment, write a snapshot, release the lease, let the new owner load it, and let devices reconnect.' },
      { q: 'How do you show a history?', hint: 'Snapshots at intervals plus the log. To show a moment, load the snapshot before it and replay up to it.' },
      { q: 'How do you stop a viewer from editing?', hint: 'The board server checks the role for every operation. Hiding buttons in the app is not enough.' },
    ],
    quiz: { q: 'Why should all editors of one board be connected to the same server?', options: ['To save memory on devices', 'It gives one order of operations without coordination between servers', 'Because WebSockets require it', 'To cache pictures'], answer: 1, why: 'With one owner, “first” and “later” are clear. The log and snapshots make a takeover possible.' },
    canvas: { needs: [['ws', 'Board connections'], ['coord', 'Which server owns which board'], ['stream', 'Operation log'], ['blob', 'Snapshots'], ['sqldb', 'Boards and rights']], good: ['client', 'lb', 'app', 'gateway', 'cache', 'cdn', 'worker', 'monitor', 'queue', 'nosql', 'replica', 'lock'] },
    related: [['problems', 'collaborative-docs', 'Design collaborative documents'], ['playbook', 'crdt-offline', 'CRDTs & offline-first'], ['playbook', 'consistent-hashing', 'Consistent hashing'], ['playbook', 'distributed-locks', 'Leases & fencing']],
  },

  {
    id: 'api-gateway-design', cat: 'core', icon: '🚪', title: 'API gateway', tagline: 'One front door for hundreds of services, and it must not become the bottleneck.',
    freq: 'Common', level: 'SDE-2 to Senior', minutes: 40,
    prompt: 'Design an API gateway that receives all calls from apps and partners, checks who is calling, limits them, forwards each call to the right service and records what happened.',
    req: {
      functional: ['Route by host, path and version', 'Check tokens and API keys', 'Rate limits per client', 'Timeouts, retries and circuit breaking', 'Logs, metrics and traces', 'Change routes without restart'],
      nonfunctional: ['Adds only a few milliseconds', 'At least 99.99% availability', 'One broken service does not slow the others', 'Scales by adding instances'],
      out: ['Business logic', 'Calls between internal services', 'A developer portal'],
    },
    estimate: {
      assume: ['100K requests per second at the peak', 'One instance handles 10K per second', '500 services, 3,000 routes', 'Average answer of the services 50 ms'],
      rows: [
        ['Instances', '~15', '10 for the load plus spare ones in three zones'],
        ['Requests in flight', '~5,000', '100K/s × 0.05 s'],
        ['Route table', 'a few MB', '3,000 routes: fits in memory'],
        ['Access logs', '~4 TB per day at most', '8.6B × 500 B if the peak lasted all day; sample or compress in practice'],
      ],
      takeaway: 'The gateway is on **every** request, so it keeps everything it needs in memory and calls nothing on the way that it can avoid. It must be boring, stateless and very hard to break.',
    },
    api: [
      { m: 'ANY', p: '/{service}/{path}', d: 'Forwarded by the route table.' },
      { m: 'PUT', p: '/admin/routes/{id}', d: '`{ match, upstream, auth, limit, timeout }`, versioned and checked before use.' },
      { m: 'GET', p: '/healthz', d: 'For the load balancer.' },
    ],
    data: [
      { name: 'routes', store: 'Control plane DB, copied to every instance', fields: 'match → upstream, plugins, version', why: 'Read on each request from memory.' },
      { name: 'keys', store: 'DB + local cache', fields: 'key hash → client, plan, expiry', why: 'Never store keys in clear text.' },
      { name: 'limit counters', store: 'Redis (or local with sync)', fields: 'client, window → count', why: 'Shared between instances.' },
    ],
    arch: {
      intro: 'A **data plane** of identical instances handles requests from memory. A separate **control plane** holds the configuration and pushes it out. If the control plane is down, traffic still flows.',
      tiers: [
        { n: 'Callers', nodes: [['app', 'Apps and partners']] },
        { n: 'Data plane', nodes: [['lb', 'Load balancer'], ['gw', 'Gateway instances']] },
        { n: 'Services', nodes: [['disc', 'Service discovery'], ['svc', 'Backend services']] },
        { n: 'Support', nodes: [['redis', 'Limit counters'], ['ctl', 'Control plane'], ['obs', 'Logs + metrics']] },
      ],
      paths: [
        { name: 'A request', steps: [
          { nodes: ['app', 'lb', 'gw'], text: 'TLS ends, the route is found in memory.' },
          { nodes: ['gw', 'redis'], text: 'Verify the token locally (signature and expiry) and check the limit.' },
          { nodes: ['gw', 'disc', 'svc'], text: 'Pick a healthy instance and forward with a deadline and a trace id.' },
          { nodes: ['gw', 'app', 'obs'], text: 'Return the answer; write metrics in the background.' },
        ] },
        { name: 'A broken service', steps: [
          { nodes: ['gw', 'svc'], text: 'Errors rise: the circuit breaker opens and answers at once for this service only.' },
        ] },
        { name: 'New route', steps: [
          { nodes: ['ctl', 'gw'], text: 'Checked, rolled out to one instance, then to all. Each keeps the last good version on disk.' },
        ] },
      ],
    },
    deep: [
      { t: 'Checking identity quickly', body: ['Signed tokens (JWT) are verified with a public key kept in memory, without a call. Because they cannot be taken back before they expire, keep them short-lived, and keep a small block list for emergencies. API keys are looked up by their hash in a local cache.'] },
      { t: 'Limits across instances', body: [], options: [
        ['Exact counter in Redis per request', 'Correct', 'One more network call for each request'],
        ['Local counters, synced often', 'Very fast', 'Short overshoot possible'],
        ['Limit ÷ number of instances', 'No sharing at all', 'Wrong when traffic is uneven'],
      ], pick: 'Redis for strict limits such as login attempts, local counting with sync for general traffic. Decide what happens when Redis is down: usually let requests through.' },
      { t: 'Retries without a storm', body: ['Retry only calls that are safe to repeat, at most once, to another instance, with jitter, and with a **retry budget** (for example at most 10% extra). Pass the remaining time budget on, so services stop working for a caller that has left.'] },
      { t: 'Keep it thin', body: ['Business rules in the gateway make every team wait for the gateway team and every release risky. Authentication, limits, routing and observability belong there; combining data for one screen belongs in a backend-for-frontend service.'] },
    ],
    failures: [
      ['A slow service holds connections', 'The gateway runs out of them', 'Separate pools and limits per service (bulkheads)'],
      ['A wrong route or regular expression', 'All traffic fails or CPU spins', 'Check, roll out in steps, keep the last good version'],
      ['The limit store is down', 'Cannot count', 'Fail open with local limits, alert'],
      ['A certificate expires', 'Every client fails', 'Automatic renewal and early alarms'],
    ],
    tradeoffs: [
      ['One gateway', 'Each service open to the world', 'One place for security, but it must be very reliable'],
      ['Local token check', 'Ask the auth service', 'Fast, but revocation is slower'],
      ['Fail open for limits', 'Fail closed', 'Availability first, except for security limits'],
      ['Ready product (Envoy, Kong)', 'Own gateway', 'Building one is rarely worth it'],
    ],
    evolve: [
      ['Start', 'A reverse proxy such as nginx with a few routes.'],
      ['Growth', 'Gateway with authentication, limits, breakers and dashboards.'],
      ['Scale', 'Control and data plane, several regions, separate gateways for partners and apps.'],
    ],
    answer: [
      'The gateway sits on every request, so instances are **stateless** and keep routes, keys and public keys **in memory**. A separate control plane distributes configuration, and traffic flows even if it is down.',
      'For each request it ends TLS, finds the route, verifies the token locally, applies rate limits, forwards with a deadline and a trace id, and records metrics asynchronously. Pools, timeouts and **circuit breakers per service** keep one broken service from taking the others down.',
      'Changes are checked and rolled out in steps. I keep business logic out, and in practice I would use Envoy or a managed gateway rather than write one.',
    ],
    mistakes: ['A database call on every request', 'One shared connection pool for all services', 'Retrying every failed call', 'Business logic in the gateway', 'A single instance'],
    followups: [
      { q: 'How is this different from a load balancer?', hint: 'A load balancer spreads requests over copies of one thing; a gateway knows clients, routes to many services and applies rules. They are often used together.' },
      { q: 'What is a service mesh?', hint: 'The same ideas for calls between services, implemented in a proxy beside each instance. The gateway handles traffic from outside.' },
      { q: 'How do you support two API versions?', hint: 'Routes by path or header lead to different services or to an adapter. Watch the usage of the old one and announce its end.' },
      { q: 'How do you handle WebSockets or streaming?', hint: 'Long connections need their own limits and timeouts, and a release must drain them slowly.' },
    ],
    quiz: { q: 'Why should the data plane keep working when the control plane is down?', options: ['To save money', 'Requests only need the last good configuration, which each instance already holds', 'The control plane is never used', 'So that logs are not written'], answer: 1, why: 'Separating them means a failure of management does not become an outage of traffic.' },
    canvas: { needs: [['lb', 'Spreads calls over instances'], ['gateway', 'Gateway instances'], ['ratelimit', 'Limits per client'], ['coord', 'Configuration and discovery'], ['app', 'Backend services'], ['monitor', 'Logs, metrics, traces']], good: ['client', 'dns', 'cache', 'cdn', 'sqldb', 'queue', 'stream', 'replica', 'worker'] },
    related: [['playbook', 'api-gateway', 'API gateway'], ['playbook', 'service-discovery', 'Service discovery'], ['playbook', 'circuit-breaker', 'Circuit breaker'], ['problems', 'rate-limiter', 'Design a rate limiter'], ['playbook', 'service-mesh', 'Service mesh']],
  },

  {
    id: 'log-aggregation', cat: 'core', icon: '🪵', title: 'Log collection and search', tagline: 'Ten thousand machines writing, and one engineer searching at 3 a.m.',
    freq: 'Common', level: 'SDE-2 to Senior', minutes: 40,
    prompt: 'Design a system that collects the logs of thousands of servers, makes them searchable within seconds, keeps them for a time and raises alerts on patterns.',
    req: {
      functional: ['Collect logs from all services', 'Search by time, service, level and text', 'Follow logs live', 'Alerts on patterns', 'Different keeping times'],
      nonfunctional: ['Logging never slows or breaks the application', 'Searchable within 10 s', 'Keeps working during error storms', 'Cost per GB as low as possible', 'No secrets or personal data stored by mistake'],
      out: ['Metrics and traces (separate systems)', 'Security event analysis in depth'],
    },
    estimate: {
      assume: ['10,000 machines writing 1,000 lines per second each', 'A line is 300 bytes', 'Compression reduces 10×', 'Kept 7 days for fast search, 90 days in cheap storage'],
      rows: [
        ['Lines', '10M/s', '10,000 × 1,000'],
        ['Raw data', '~3 GB/s, ~260 TB per day', '10M × 300 bytes'],
        ['Compressed', '~26 TB per day', '÷ 10'],
        ['7 days fast', '~180 TB plus index and copies', '26 × 7'],
        ['90 days cheap', '~2.3 PB', 'object storage'],
      ],
      takeaway: 'This is a **cost** problem. Indexing every word makes search fast and the bill enormous. Decide what to index, sample what is repetitive, and move old data to object storage.',
    },
    api: [
      { m: 'POST', p: '/v1/logs', d: 'Compressed batches from the agents.' },
      { m: 'GET', p: '/v1/search?q=&from=&to=', d: 'Time range is required.' },
      { m: 'PUT', p: '/v1/alerts/{id}', d: '`{ query, window, threshold, channel }`' },
    ],
    data: [
      { name: 'buffer', store: 'Kafka-style log', fields: 'partition by service', why: 'Absorbs waves and allows replay.' },
      { name: 'hot store', store: 'Search or column store', fields: 'time, service, level, trace_id, message', why: 'Fast queries over recent days.' },
      { name: 'cold store', store: 'Object storage', fields: 'compressed files by service and hour', why: 'Cheap and durable.' },
    ],
    arch: {
      intro: 'An **agent** on each machine reads log files and sends batches to a queue. **Processors** parse, clean and write to a fast store and to object storage.',
      tiers: [
        { n: 'Sources', nodes: [['app', 'Services'], ['agent', 'Agent per machine']] },
        { n: 'Pipeline', nodes: [['gw', 'Ingest'], ['q', 'Queue'], ['proc', 'Processors', 'parse, redact, sample']] },
        { n: 'Storage', nodes: [['hot', 'Hot store', '7 days'], ['cold', 'Object storage', '90 days']] },
        { n: 'Use', nodes: [['ui', 'Search UI'], ['alert', 'Alerting']] },
      ],
      paths: [
        { name: 'Ingest', steps: [
          { nodes: ['app', 'agent'], text: 'The service writes to standard output; it never waits for the logging system.' },
          { nodes: ['agent', 'gw', 'q'], text: 'The agent batches and compresses; if the server is unreachable it keeps a limited buffer on disk.' },
          { nodes: ['q', 'proc'], text: 'Parse into fields, remove secrets, add service and region, sample repeats.' },
          { nodes: ['proc', 'hot', 'cold'], text: 'Write both: fast search and cheap keeping.' },
        ] },
        { name: 'Search and alert', steps: [
          { nodes: ['ui', 'hot'], text: 'Queries first narrow by time and service, then scan or use the index.' },
          { nodes: ['q', 'alert'], text: 'Alerts read the stream directly, so they do not wait for indexing.' },
        ] },
      ],
    },
    deep: [
      { t: 'What to index', body: [], options: [
        ['Every word (inverted index)', 'Any search is quick', 'Index can be as large as the data; expensive to write'],
        ['Only labels, scan the text (Loki style)', 'Cheap to write and keep', 'Searching many days for one word is slow'],
        ['Columns with compression (column store)', 'Good filtering and counting, small', 'Free text search is weaker'],
      ], pick: 'Index labels and a few fields such as trace id, scan the rest in a small time window. Full indexing only where the team really needs it.' },
      { t: 'Error storms', body: ['When something breaks, logs grow ten times, exactly when you need them. The queue absorbs; quotas per service stop one noisy service from filling everything; repeated lines are counted instead of stored (“same error × 4,000”); errors are kept before debug lines when something must be dropped.'] },
      { t: 'Secrets and privacy', body: ['Tokens and addresses end up in logs by accident. Redact in the agent or processor with patterns, forbid logging whole requests, restrict access by team and keep an audit trail.'] },
      { t: 'Useful logs', body: ['Write structured lines (JSON) with fixed field names and a **trace id**, so one request can be followed through all services. Levels should mean something: an error is something a person may need to look at.'] },
    ],
    failures: [
      ['Store is slow', 'Lag grows', 'Queue buffers; alerts still read the stream'],
      ['Agent cannot reach the server', 'Lines pile up', 'Bounded disk buffer, then drop debug lines first and count the drops'],
      ['A service logs in a loop', 'Cost explodes', 'Quota and sampling per service, alert to its owner'],
      ['A query over all data', 'Cluster stalls', 'Require a time range, limit resources per query'],
    ],
    tradeoffs: [
      ['Queue in the middle', 'Agents write directly', 'Survives waves and repairs'],
      ['Index little', 'Index everything', 'Much cheaper; rare searches are slower'],
      ['Drop under pressure', 'Block the application', 'Logging must never take the product down'],
      ['Tiered storage', 'All on fast disks', 'Old logs are rarely read'],
    ],
    evolve: [
      ['Start', 'Agents to one search cluster, keep two weeks.'],
      ['Growth', 'Queue, processors, structured logs, alerts.'],
      ['Scale', 'Tiers, quotas per team, several regions, own cost report per service.'],
    ],
    answer: [
      'An **agent** per machine reads logs, batches and compresses them and sends them through a **queue**, so the application never waits. Processors parse, redact secrets and sample repeated lines.',
      'At 260 TB per day the design is about **cost**: recent days in a store that indexes labels and a few fields, everything compressed in object storage for longer. Queries need a time range.',
      'For storms there are quotas per service and priority for errors over debug, and alerts read the queue directly, so they work even when indexing is behind.',
    ],
    mistakes: ['The application calling the log server directly', 'Indexing everything for ever', 'No limit per service', 'Logging passwords or tokens', 'Unstructured text only'],
    followups: [
      { q: 'How is this different from metrics?', hint: 'Metrics are numbers at intervals, cheap and good for alerts and graphs; logs are individual events with detail. Traces show the path of one request.' },
      { q: 'How do you find all lines of one request?', hint: 'A trace id created at the entry and passed on in headers, indexed as a field.' },
      { q: 'How do you guarantee audit logs are not lost or changed?', hint: 'A separate path that waits for confirmation, write-once storage and checksums. Audit logs are not ordinary logs.' },
      { q: 'How do you choose the keeping time?', hint: 'By law, by how long after a problem people still search, and by cost. Different levels and services can differ.' },
    ],
    quiz: { q: 'What should happen in an application when the logging system is down?', options: ['Stop serving requests', 'Continue; buffer a limited amount and drop the least important lines', 'Write all logs to memory without limit', 'Restart'], answer: 1, why: 'Logs are important, but the product matters more. A bounded buffer protects the machine.' },
    canvas: { needs: [['app', 'Ingest and query service'], ['queue', 'Buffer between agents and stores'], ['worker', 'Parse, redact, sample'], ['search', 'Recent logs'], ['blob', 'Long keeping'], ['monitor', 'Alerts']], good: ['client', 'lb', 'gateway', 'stream', 'batch', 'ratelimit', 'nosql', 'notify', 'sched', 'shard', 'replica'] },
    related: [['playbook', 'observability', 'Logs, metrics & traces'], ['problems', 'metrics-monitoring', 'Design metrics monitoring'], ['playbook', 'search', 'Search & the inverted index'], ['playbook', 'backpressure', 'Backpressure']],
  },

  {
    id: 'llm-gateway', cat: 'ai', icon: '🔀', title: 'LLM gateway', tagline: 'One door to many models, with budgets, fallbacks and a bill per team.',
    freq: 'Increasingly common', level: 'SDE-2 to Senior', minutes: 40,
    prompt: 'A company has many teams that call language models from several providers and its own servers. Design the gateway through which all these calls go.',
    req: {
      functional: ['One API for all models', 'Keys and budgets per team', 'Routing and fallbacks', 'Streaming answers', 'Logs of use and cost', 'Safety rules'],
      nonfunctional: ['Adds little delay, mostly before the first word', 'Survives the failure of a provider', 'Provider keys are never given to teams', 'Sensitive content is protected'],
      out: ['Running the models', 'Prompt design of the teams', 'Training'],
    },
    estimate: {
      assume: ['300 requests per second on average, 1,000 at the peak', 'A request has 2,000 input and 500 output tokens', 'An answer streams for 10 s', 'An assumed price of 2 dollars per million tokens'],
      rows: [
        ['Open streams', '~10,000 at the peak', '1,000/s × 10 s'],
        ['Tokens per day', '~65 billion', '300 × 86,400 × 2,500'],
        ['Cost per day', 'about 130,000 dollars at that price', '65B × 2 ÷ 1M'],
        ['A 10% saving', 'about 13,000 dollars per day', 'routing and caching pay off quickly'],
      ],
      takeaway: 'The gateway moves few requests but **much money**. Limits must count tokens, the delay it adds must be tiny compared with seconds of generation, and it must be a safe place for keys.',
    },
    api: [
      { m: 'POST', p: '/v1/chat', d: '`{ model: "fast" | "smart" | exact, messages, stream }` with a team key.' },
      { m: 'GET', p: '/v1/usage?team=&day=', d: 'Tokens and cost.' },
      { m: 'PUT', p: '/admin/routes/{alias}', d: 'Which models stand behind a name, in which order.' },
    ],
    data: [
      { name: 'teams', store: 'Relational DB + cache', fields: 'key hash, budget, limits, allowed models', why: 'Checked on every call.' },
      { name: 'counters', store: 'Redis', fields: 'team → tokens per minute, spend this month', why: 'Shared by all instances.' },
      { name: 'routes', store: 'Config, in memory', fields: 'alias → [provider, model, weight, fallback]', why: 'Change models without changing any team’s code.' },
      { name: 'usage events', store: 'Stream → warehouse', fields: 'team, model, tokens, latency, status', why: 'Bills and quality.' },
    ],
    arch: {
      intro: 'Stateless instances check the key and budget, choose a model, translate to the provider’s format, **pass the stream through** and record the real token numbers at the end.',
      tiers: [
        { n: 'Teams', nodes: [['app', 'Applications']] },
        { n: 'Gateway', nodes: [['gw', 'Gateway instances'], ['guard', 'Safety checks'], ['cache', 'Response cache']] },
        { n: 'Models', nodes: [['p1', 'Provider A'], ['p2', 'Provider B'], ['own', 'Own GPU servers']] },
        { n: 'Data', nodes: [['redis', 'Limits + budgets'], ['bus', 'Usage events']] },
      ],
      paths: [
        { name: 'A call', steps: [
          { nodes: ['app', 'gw', 'redis'], text: 'Check the key; reserve an estimated number of tokens.' },
          { nodes: ['gw', 'guard'], text: 'Apply rules, for example remove personal data.' },
          { nodes: ['gw', 'p1', 'app'], text: 'Forward and pass each piece of the stream on at once.' },
          { nodes: ['gw', 'redis', 'bus'], text: 'Correct the reservation with the real usage and record it.' },
        ] },
        { name: 'A provider fails', steps: [
          { nodes: ['gw', 'p1'], text: 'Errors or timeouts open the breaker.' },
          { nodes: ['gw', 'p2'], text: 'New calls go to the fallback. A half-sent stream is not silently continued.' },
        ] },
      ],
    },
    deep: [
      { t: 'Limits in tokens', body: ['Requests differ a thousandfold, so count tokens. Before the call reserve the input plus the allowed maximum of output, afterwards return what was not used. Offer budgets per month with a warning before the end, and a hard stop as a choice per team.'] },
      { t: 'Choosing a model', body: ['Names such as `fast` and `smart` are aliases. Teams keep their code while the platform moves them to better models. Route a small share to a new model first. Automatic “easy or hard” routing can save money but must be measured, because a wrong choice lowers quality unnoticed.'] },
      { t: 'Caching', body: [], options: [
        ['Exact-match cache', 'Safe and simple', 'Few hits for free text'],
        ['Similar-meaning cache', 'More hits', 'May answer a different question; risky'],
        ['Provider prompt caching', 'Cheaper long, repeated beginnings', 'Only when the beginning is identical'],
      ], pick: 'Exact match only where answers may be shared, scoped per team. Keep fixed instructions first so the prompt cache works.' },
      { t: 'Logs', body: ['Record numbers always and content only if the team allows it, encrypted, with limited access and a short life. Prompts often contain secrets and customer data.'] },
    ],
    failures: [
      ['A provider limits us', 'Errors for all teams', 'Queue briefly, spread over keys and providers, give priority to live traffic'],
      ['A gateway instance dies', 'Its streams break', 'Clients retry; the budget is corrected from the provider’s reports'],
      ['A runaway script', 'Huge bill', 'Limits per minute and per month, alert on unusual spending'],
      ['The safety model is down', 'Unchecked text', 'Decide per route: block or continue with a note'],
    ],
    tradeoffs: [
      ['Central gateway', 'Each team calls providers', 'One place for keys, costs and rules; one thing that must not fail'],
      ['Reserve tokens', 'Count afterwards only', 'Stops overspending under load'],
      ['Aliases', 'Fixed model names', 'Change models centrally, but test the effect'],
      ['Fail over', 'Fail', 'Availability; answers may differ in style'],
    ],
    evolve: [
      ['Start', 'A proxy that holds the keys and counts tokens.'],
      ['Growth', 'Team budgets, aliases, fallbacks, dashboards.'],
      ['Scale', 'Routing by difficulty, own models beside providers, evaluation before model changes.'],
    ],
    answer: [
      'The gateway gives teams **one API and their own keys**, and keeps the provider keys. Instances are stateless with limits in Redis.',
      'It counts **tokens**: reserve before, correct after. Model names are **aliases** with fallbacks behind a circuit breaker, and the stream is passed through piece by piece so it adds almost no delay.',
      'Every call produces a usage event, so cost per team is visible. Content logging is opt-in and protected, and changes of models are tested before all traffic moves.',
    ],
    mistakes: ['Limits per request', 'Buffering the whole answer', 'Sharing cached answers between customers', 'Logging all prompts by default', 'Switching models without testing'],
    followups: [
      { q: 'How do you give live traffic priority over batch jobs?', hint: 'Separate queues and budgets; batch waits when the provider limit is close, or uses a cheaper batch interface.' },
      { q: 'How do you continue after a stream breaks halfway?', hint: 'Usually tell the client and let it retry. Continuing with another model from a half answer gives odd text.' },
      { q: 'How do you compare two providers?', hint: 'The same test set for both, plus live measurements of delay, errors, cost and user ratings.' },
      { q: 'What should the gateway never do?', hint: 'Know business logic of the teams, or give out provider keys.' },
    ],
    quiz: { q: 'Why should limits in an LLM gateway count tokens instead of requests?', options: ['Requests cannot be counted', 'Cost and load differ a thousandfold between requests', 'Providers forbid it', 'Tokens are faster to count'], answer: 1, why: 'A short question and a long document are one request each but very different in cost.' },
    canvas: { needs: [['gateway', 'One door for all teams'], ['ratelimit', 'Token limits and budgets'], ['cache', 'Counters and answer cache'], ['stream', 'Usage events'], ['sqldb', 'Teams and keys'], ['monitor', 'Delay, errors, cost']], good: ['client', 'lb', 'app', 'queue', 'worker', 'batch', 'coord', 'blob', 'nosql'] },
    related: [['problems', 'llm-chat', 'Design an AI chat assistant'], ['playbook', 'llm-serving', 'Serving LLMs'], ['problems', 'api-gateway-design', 'Design an API gateway'], ['playbook', 'circuit-breaker', 'Circuit breaker']],
  },

  {
    id: 'model-evaluation', cat: 'ai', icon: '🧪', title: 'Model evaluation pipeline', tagline: 'Is the new version really better? Prove it before users find out.',
    freq: 'Increasingly common', level: 'Senior', minutes: 40,
    prompt: 'Design a system that tests new language models or prompts before release: it runs test cases, grades the answers, compares with the current version and blocks a release that is worse.',
    req: {
      functional: ['Versioned test sets', 'Run a candidate against them', 'Grade answers automatically and by people', 'Compare with the baseline', 'Gate releases'],
      nonfunctional: ['A full run within an hour', 'Results can be reproduced', 'Cost of a run is known and limited', 'Test data is not used for training'],
      out: ['Training models', 'Online A/B testing in detail'],
    },
    estimate: {
      assume: ['20 test sets with 500 cases', 'Each case runs 3 times because answers vary', 'A call takes 5 s', 'One judge call per answer'],
      rows: [
        ['Model calls', '30,000 per candidate', '20 × 500 × 3'],
        ['Judge calls', '30,000', 'one per answer'],
        ['Time one after another', '~42 hours', '30,000 × 5 s'],
        ['With 100 in parallel', '~25 minutes for the answers', '42 h ÷ 100'],
      ],
      takeaway: 'It is a **batch job** with many slow external calls: parallelism, retries, caching and saved intermediate results matter more than speed of code.',
    },
    api: [
      { m: 'POST', p: '/v1/runs', d: '`{ candidate, baseline, suites, repeats }` → `runId`.' },
      { m: 'GET', p: '/v1/runs/{id}/report', d: 'Scores per suite, differences, cost, failed cases.' },
      { m: 'POST', p: '/v1/cases', d: 'Add a case, for example from a real complaint.' },
    ],
    data: [
      { name: 'test sets', store: 'DB with versions', fields: 'suite, version, input, expected, grader', why: 'A score means something only with the version of the test.' },
      { name: 'runs', store: 'DB', fields: 'run_id, model, prompt version, settings', why: 'Everything needed to repeat it.' },
      { name: 'answers and grades', store: 'Object storage + DB', fields: 'case, attempt, answer, score, judge reason', why: 'Look at failures, and grade again without calling the model.' },
    ],
    arch: {
      intro: 'A run becomes thousands of small **tasks** in a queue. Workers call the candidate, save the answer, grade it and add up the results. A **gate** compares with the baseline.',
      tiers: [
        { n: 'Callers', nodes: [['ci', 'CI pipeline'], ['ui', 'Engineers']] },
        { n: 'Control', nodes: [['api', 'Run service'], ['q', 'Task queue']] },
        { n: 'Work', nodes: [['w', 'Workers'], ['model', 'Model under test'], ['judge', 'Graders', 'rules, judge model']] },
        { n: 'Data', nodes: [['db', 'Sets + results'], ['rep', 'Report + gate'], ['human', 'Review queue']] },
      ],
      paths: [
        { name: 'A run', steps: [
          { nodes: ['ci', 'api', 'db', 'q'], text: 'Freeze versions of test set, prompt and model; create one task per case and attempt.' },
          { nodes: ['q', 'w', 'model'], text: 'Workers call with a limit on parallel calls; failures are repeated.' },
          { nodes: ['w', 'judge', 'db'], text: 'Grade: exact checks first, then a judge model with a clear rubric.' },
          { nodes: ['db', 'rep', 'ci'], text: 'Compare per suite with uncertainty; pass or block.' },
        ] },
        { name: 'Unclear cases', steps: [
          { nodes: ['judge', 'human', 'db'], text: 'A sample and the disagreements go to people, whose grades also check the judge.' },
        ] },
      ],
    },
    deep: [
      { t: 'How to grade', body: [], options: [
        ['Exact checks (tests, format, numbers)', 'Cheap, reliable', 'Only for answers that can be checked'],
        ['Judge model with a rubric', 'Grades open answers at scale', 'Has its own biases; must be checked against people'],
        ['People', 'The reference', 'Slow and expensive'],
      ], pick: 'Exact checks wherever possible, a judge model for the rest, and people on a sample. Hide which answer is old or new and swap the order, because judges prefer positions and longer text.' },
      { t: 'Is the difference real?', body: ['With 500 cases, 81% against 79% can be chance. Compare the **same cases** pairwise and give an interval (for example by resampling). Also report cases that changed from right to wrong: an average can hide a serious new failure.'] },
      { t: 'Good test sets', body: ['Start with real questions, including rare and dangerous ones, and add every production failure. Keep a hidden part that nobody tunes against, otherwise scores rise while quality does not.'] },
      { t: 'Cost and speed', body: ['Cache answers for the exact same model, settings and input; rerun only what changed. Run a small quick set on every change and the full set before release.'] },
    ],
    failures: [
      ['The judge model changes', 'Scores jump', 'Fix its version; re-grade both candidates together'],
      ['Test cases leak into training', 'Scores too good', 'Keep test data separate and check overlap'],
      ['The provider limits calls', 'Runs stall', 'Rate limit and resume from saved results'],
      ['A flaky case', 'Random blocks', 'Repeat, and mark or fix unstable cases'],
    ],
    tradeoffs: [
      ['Several repeats', 'One run per case', 'Answers vary; three times the cost'],
      ['Judge model', 'People only', 'Scale, with regular checks against people'],
      ['Gate on several suites', 'One total score', 'One number hides losses'],
      ['Frozen versions', 'Always latest', 'Results can be compared over time'],
    ],
    evolve: [
      ['Start', 'A script with 50 cases and checks, run by hand.'],
      ['Growth', 'Queue of tasks, judge, reports in CI.'],
      ['Scale', 'Many teams and suites, live sampling feeding new cases, dashboards over time.'],
    ],
    answer: [
      'A run is frozen to versions of the model, prompt and test set, then split into **tasks** that workers run in parallel, about 30,000 calls in under half an hour.',
      'Answers are graded by **exact checks** first and a **judge model** otherwise, with people checking a sample and the judge itself. Everything is saved, so grading can be repeated without calling the model again.',
      'The report compares the same cases pairwise with their uncertainty and lists new failures. A gate blocks releases per suite, and every production mistake becomes a new test.',
    ],
    mistakes: ['One average score', 'No record of versions', 'Trusting the judge model without checking', 'Tuning on the test set until it looks good', 'Ignoring variation between runs'],
    followups: [
      { q: 'How do you evaluate a RAG system?', hint: 'Separately: was the right document found, and is the answer supported by what was found.' },
      { q: 'How do you connect this with live traffic?', hint: 'After the gate, release to a small share and watch ratings, retries and complaints; add bad cases to the test set.' },
      { q: 'How would you test an agent?', hint: 'Run tasks in a sandbox and check the end state, such as tests passing, plus cost, steps and forbidden actions.' },
      { q: 'Scores are higher but users complain. Why?', hint: 'The test set does not represent real use, or the graders reward the wrong thing such as length. Sample real conversations and compare.' },
    ],
    quiz: { q: 'A candidate scores 81% and the current model 79% on 500 cases. What next?', options: ['Release at once', 'Check whether the difference is larger than chance and which cases got worse', 'Run only the old one again', 'Reduce the test set'], answer: 1, why: 'A small gap can be noise, and an average can hide new serious failures.' },
    canvas: { needs: [['app', 'Run service'], ['queue', 'One task per case'], ['worker', 'Call models and grade'], ['sqldb', 'Test sets and results'], ['blob', 'Answers'], ['sched', 'Scheduled runs']], good: ['client', 'lb', 'gateway', 'ratelimit', 'cache', 'batch', 'monitor', 'notify', 'nosql'] },
    related: [['problems', 'enterprise-rag', 'Design company search with AI'], ['problems', 'ai-agent-platform', 'Design an AI agent platform'], ['playbook', 'feature-flags', 'Feature flags & experiments'], ['problems', 'online-judge', 'Design an online judge']],
  },

  {
    id: 'gpu-scheduler', cat: 'ai', icon: '🎛️', title: 'GPU cluster scheduler', tagline: 'Keep very expensive chips busy, and give every team a fair share.',
    freq: 'Occasional', level: 'Senior', minutes: 45,
    prompt: 'Design the scheduler of a cluster with thousands of GPUs shared by many teams. Jobs need from one to a thousand GPUs, run from minutes to weeks, and some are more urgent than others.',
    req: {
      functional: ['Submit jobs with GPU and memory needs', 'Queue with priorities and team quotas', 'Place jobs on machines', 'Preempt and resume', 'Show status, logs and usage'],
      nonfunctional: ['High use of the GPUs', 'A large job is not starved for ever', 'Failures of machines do not lose days of work', 'Decisions within seconds'],
      out: ['The training code', 'Building the data centre', 'Serving models'],
    },
    estimate: {
      assume: ['10,000 GPUs, 8 per machine', '3,000 jobs per day, on average 16 GPUs for 4 hours', 'A machine fails about once in 1,000 days'],
      rows: [
        ['Machines', '1,250', '10,000 ÷ 8'],
        ['Demand', '192,000 GPU-hours per day', '3,000 × 16 × 4'],
        ['Capacity', '240,000 GPU-hours per day', '10,000 × 24'],
        ['Use needed', '~80%', 'little room for bad packing'],
        ['Machine failures', 'more than one a day', '1,250 ÷ 1,000'],
      ],
      takeaway: 'The scheduler decides very little per second, but each decision is worth a lot. A job on 1,000 GPUs uses 125 machines, so it meets a failure about **every 8 days**: checkpoints are required.',
    },
    api: [
      { m: 'POST', p: '/v1/jobs', d: '`{ team, image, gpus, priority, maxHours, checkpointPath }`' },
      { m: 'GET', p: '/v1/jobs/{id}', d: 'State, position in the queue, why it waits.' },
      { m: 'DELETE', p: '/v1/jobs/{id}', d: 'Stop and free the machines.' },
    ],
    data: [
      { name: 'jobs', store: 'Strongly consistent DB', fields: 'id, team, need, priority, state, placement', why: 'The truth about what should run.' },
      { name: 'machines', store: 'Same, fed by heartbeats', fields: 'node, free GPUs, rack, health', why: 'What can run where.' },
      { name: 'usage', store: 'Warehouse', fields: 'team, GPU-hours, idle time', why: 'Fair share and cost.' },
    ],
    arch: {
      intro: 'A single active **scheduler** (with a standby) reads the queue and the free machines and writes assignments. An **agent** on each machine starts containers and reports health.',
      tiers: [
        { n: 'Users', nodes: [['u', 'Teams']] },
        { n: 'Control', nodes: [['api', 'Job API'], ['sch', 'Scheduler', 'one leader'], ['db', 'Jobs + machines']] },
        { n: 'Cluster', nodes: [['agent', 'Node agents'], ['gpu', 'GPU machines']] },
        { n: 'Storage', nodes: [['ckpt', 'Checkpoints'], ['mon', 'Health + usage']] },
      ],
      paths: [
        { name: 'Start a job', steps: [
          { nodes: ['u', 'api', 'db'], text: 'Check the quota and save as waiting.' },
          { nodes: ['sch', 'db'], text: 'Order by priority and fair share; find machines that fit, preferably in the same rack.' },
          { nodes: ['sch', 'agent', 'gpu'], text: 'Start **all** workers together, or none.' },
        ] },
        { name: 'A machine fails', steps: [
          { nodes: ['agent', 'sch'], text: 'Heartbeats stop; the machine is marked unhealthy.' },
          { nodes: ['sch', 'ckpt', 'agent'], text: 'The job restarts from its last checkpoint on healthy machines.' },
        ] },
        { name: 'Urgent job', steps: [
          { nodes: ['sch', 'agent', 'ckpt'], text: 'A lower-priority job gets a signal, saves a checkpoint and returns to the queue.' },
        ] },
      ],
    },
    deep: [
      { t: 'All or nothing (gang scheduling)', body: ['A training job with 64 GPUs does nothing with 63. Giving it GPUs one by one can leave two jobs each holding half for ever: a deadlock. Reserve all at once, or none.'] },
      { t: 'Big jobs and small ones', body: [], options: [
        ['First come, first served', 'Simple and fair', 'A big job at the head blocks everything, or small jobs starve it'],
        ['Best fit', 'High use', 'Large jobs may never find room'],
        ['Reservation with backfill', 'Big job gets a start time; short jobs fill the gap', 'Needs honest maximum run times'],
      ], pick: 'Reservation with backfill: hold machines for the big job and run short jobs that finish before it can start.' },
      { t: 'Placement', body: ['GPUs in one machine talk far faster than over the network, and machines in one rack faster than across racks. Pack small jobs onto few machines, keep large jobs close together, and leave whole machines free where possible.'] },
      { t: 'Fair sharing', body: ['Give each team a guaranteed quota and let it borrow idle GPUs beyond it. Borrowed capacity can be taken back by preemption. Add ageing, so that waiting raises priority.'] },
    ],
    failures: [
      ['The scheduler dies', 'No new jobs start', 'Standby takes over from the database; running jobs continue'],
      ['A silent faulty GPU', 'Wrong results or hangs', 'Health tests before and during jobs; drain the machine'],
      ['A job hangs', 'GPUs idle', 'Watch use and progress; stop after a limit'],
      ['Many jobs checkpoint at once', 'Storage overloaded', 'Spread the times; write locally then copy'],
    ],
    tradeoffs: [
      ['Gang scheduling', 'Start what fits', 'No deadlocks, some idle time while waiting'],
      ['Preemption', 'Let jobs finish', 'Urgent work starts; lost work since the last checkpoint'],
      ['Central scheduler', 'Many schedulers', 'Simple and consistent; load is small'],
      ['Quotas with borrowing', 'Fixed partitions', 'Much higher use'],
    ],
    evolve: [
      ['Start', 'A queue and scripts on a few machines, or Kubernetes with a batch scheduler.'],
      ['Growth', 'Quotas, priorities, gang scheduling, checkpoints.'],
      ['Scale', 'Topology awareness, preemption, several clusters, usage reports per team.'],
    ],
    answer: [
      'A **leader scheduler** keeps the queue and the state of machines in a database; agents on the machines start and report. Decisions are few, so correctness matters more than speed.',
      'Distributed jobs are **gang scheduled**, placed close together, and large ones get a **reservation** while short jobs **backfill** the gap. Teams have guaranteed quotas and borrow what is idle.',
      'With over a machine failure per day, jobs **checkpoint**, unhealthy nodes are drained and urgent jobs can preempt others, which save state first.',
    ],
    mistakes: ['Assigning GPUs one by one', 'No protection against starvation', 'Ignoring where machines are', 'No checkpoints', 'Fixed shares that leave GPUs idle'],
    followups: [
      { q: 'How is this different from a normal job scheduler?', hint: 'Jobs need many machines at once, the hardware is scarce and costly, and placement changes speed.' },
      { q: 'How do you handle mixed GPU types?', hint: 'Jobs name their needs; queues per type, and allow a slower type only if the job says it can use it.' },
      { q: 'What does “why is my job waiting?” need?', hint: 'The scheduler records the blocking reason: quota, missing machines of the right shape, or a reservation ahead.' },
      { q: 'How would you use idle GPUs?', hint: 'Low-priority jobs that are preempted at any time, such as evaluation or batch inference.' },
    ],
    quiz: { q: 'Why must the workers of a distributed training job start together?', options: ['To save logs', 'With only part of them it cannot work and may block others that wait for GPUs', 'Because of licences', 'To use less network'], answer: 1, why: 'Partial allocation wastes chips and can deadlock two jobs that each hold half.' },
    canvas: { needs: [['app', 'Job API'], ['sched', 'Leader scheduler'], ['queue', 'Waiting jobs'], ['worker', 'GPU machines with agents'], ['sqldb', 'Jobs and machines'], ['blob', 'Checkpoints'], ['coord', 'Leader election']], good: ['client', 'lb', 'monitor', 'notify', 'batch', 'cache', 'replica', 'lock'] },
    related: [['problems', 'job-scheduler', 'Design a job scheduler'], ['playbook', 'leader-election', 'Leader election'], ['playbook', 'kubernetes-internals', 'Kubernetes internals'], ['problems', 'llm-chat', 'Design an AI chat assistant']],
  },

  {
    id: 'code-completion', cat: 'ai', icon: '⌨️', title: 'AI code completion (Copilot-style)', tagline: 'A suggestion that arrives late is worse than none.',
    freq: 'Increasingly common', level: 'SDE-2 to Senior', minutes: 40,
    prompt: 'Design the service behind inline code suggestions in an editor: while a developer types, it proposes the next lines.',
    req: {
      functional: ['Suggestions while typing', 'Use the open files and the project for context', 'Accept or ignore', 'Settings per company'],
      nonfunctional: ['Shown within about 300 ms', 'Code stays private', 'Cost per developer acceptable', 'Editor never blocks'],
      out: ['Chat and agents', 'Training the model'],
    },
    estimate: {
      assume: ['1M developers active per day', '400 requests each after waiting for a pause', 'Peak 3×', '3,000 input tokens and 50 output tokens per request'],
      rows: [
        ['Requests', '~4,600/s average, ~14,000/s peak', '400M ÷ 86,400, × 3'],
        ['Output tokens', '~700K/s at the peak', '14K × 50'],
        ['Input tokens', '~42M/s at the peak', '14K × 3,000'],
        ['Latency budget', '~300 ms', 'network 100, waiting 50, model 150'],
      ],
      takeaway: 'Almost all the work is **reading the input**, most of which was also in the previous request. Reusing that beginning, a small model and cancelling old requests make the product possible.',
    },
    api: [
      { m: 'POST', p: '/v1/completions', d: '`{ prefix, suffix, snippets, language, requestId }`, streamed.' },
      { m: 'DELETE', p: '/v1/completions/{requestId}', d: 'The developer kept typing.' },
      { m: 'POST', p: '/v1/feedback', d: 'Shown, accepted, kept after some minutes.' },
    ],
    data: [
      { name: 'context cache', store: 'On the editor', fields: 'open files, recent edits, symbols', why: 'Building context locally is fast and keeps data at home.' },
      { name: 'policies', store: 'DB + cache', fields: 'company → allowed, blocked paths, retention', why: 'Checked on every request.' },
      { name: 'events', store: 'Stream, without code by default', fields: 'shown, accepted, latency', why: 'Quality without storing code.' },
    ],
    arch: {
      intro: 'The editor plugin waits for a short pause, builds a compact context and sends it. A gateway routes to a model server that still holds the previous beginning. Old requests are cancelled.',
      tiers: [
        { n: 'Editor', nodes: [['ed', 'Plugin', 'debounce, context']] },
        { n: 'Edge', nodes: [['gw', 'Gateway', 'auth, limits']] },
        { n: 'Models', nodes: [['router', 'Router', 'same session → same server'], ['gpu', 'GPU servers'], ['filter', 'Output filter']] },
        { n: 'Data', nodes: [['pol', 'Policies'], ['ev', 'Events']] },
      ],
      paths: [
        { name: 'Suggest', steps: [
          { nodes: ['ed'], text: 'After a short pause: text before and after the cursor, plus relevant pieces of other files.' },
          { nodes: ['ed', 'gw', 'pol'], text: 'Check the company rules; drop excluded files.' },
          { nodes: ['gw', 'router', 'gpu'], text: 'Send to the server with this session’s cache; generate a few lines.' },
          { nodes: ['gpu', 'filter', 'ed'], text: 'Remove unsafe or copied output, show as grey text.' },
        ] },
        { name: 'Developer types on', steps: [
          { nodes: ['ed', 'gw', 'gpu'], text: 'Cancel: the server stops at once and frees the place.' },
        ] },
      ],
    },
    deep: [
      { t: 'What goes into the context', body: ['More context is not better: it costs time. Take the lines around the cursor (before **and** after), the imports, and a few pieces of other files chosen by recent edits and shared names. Keep the unchanging part first so it can be reused.'] },
      { t: 'Latency', body: [], options: [
        ['Large model', 'Better suggestions', 'Too slow and costly for every pause'],
        ['Small fast model', 'Within budget', 'Weaker on hard tasks'],
        ['Speculative decoding', 'Small model drafts, large model checks in one go', 'More machinery'],
      ], pick: 'A small or medium model, with servers in the developer’s region, and a larger model for explicit requests.' },
      { t: 'When not to suggest', body: ['Wait for a short pause, do not ask in the middle of a word, and show nothing when the model is unsure. A rejected suggestion costs attention. Cache the last suggestion: if the developer types its first letters, show the rest without a new call.'] },
      { t: 'Quality and privacy', body: ['Measure how often suggestions are accepted **and still there later**, not just how many are shown. By default store no code, encrypt in transit, respect ignore files, and check output for secrets and long copies of licensed code.'] },
    ],
    failures: [
      ['The model servers are busy', 'Late suggestions', 'Drop requests older than the budget instead of queueing'],
      ['Network is slow', 'Nothing appears', 'The editor works as usual; no spinner'],
      ['A secret is in the context', 'Leak risk', 'Filter in the plugin and in the gateway'],
      ['A new model is worse', 'Lower acceptance', 'Release to a share first and compare'],
    ],
    tradeoffs: [
      ['Speed', 'Better answers', 'A late suggestion is useless'],
      ['Context in the editor', 'Index on the server', 'Privacy and simplicity; less project-wide knowledge'],
      ['Drop when late', 'Queue', 'Old requests have no value'],
      ['Acceptance measured', 'Count of suggestions', 'It shows usefulness'],
    ],
    evolve: [
      ['Start', 'Plugin calling a hosted model with the current file.'],
      ['Growth', 'Context selection, cancellation, caching, company rules.'],
      ['Scale', 'Own servers per region, speculative decoding, project index with permission.'],
    ],
    answer: [
      'The budget is about **300 ms**, so everything serves latency. The editor waits for a pause, builds a small context from around the cursor and a few related files, and **cancels** the old request when typing continues.',
      'A gateway applies company rules and routes each session to the same model server, which reuses the already processed beginning. A small model answers, and requests that are too old are dropped, not queued.',
      'Success is measured as suggestions accepted and **kept**. No code is stored by default, excluded files are never sent, and output is filtered for secrets and copied code.',
    ],
    mistakes: ['Sending the whole repository', 'No cancellation', 'Queueing requests under load', 'Storing code by default', 'Measuring only the number of suggestions'],
    followups: [
      { q: 'How do you use the rest of the project?', hint: 'A local index of symbols and embeddings; pick a few relevant pieces. A server index needs clear permission and rights.' },
      { q: 'How do you reduce cost?', hint: 'Fewer requests (better triggering), shorter context, prefix reuse, small models, and caching the last suggestion.' },
      { q: 'How is it different from a coding agent?', hint: 'Completion must be instant and small; an agent may work for minutes with tools and checks.' },
      { q: 'How would you test quality before release?', hint: 'Hide parts of real files and compare, run the tests of projects with the completion inserted, then a small live experiment.' },
    ],
    quiz: { q: 'The developer keeps typing while a suggestion is being generated. What should happen?', options: ['Finish and show it later', 'Cancel it on the server to free the capacity', 'Start a second one and show both', 'Block the editor'], answer: 1, why: 'The result would no longer fit the text, and the GPU time would be wasted.' },
    canvas: { needs: [['gateway', 'Auth, rules, limits'], ['worker', 'Model servers'], ['cache', 'Session routing and policies'], ['stream', 'Feedback events'], ['monitor', 'Latency and acceptance']], good: ['client', 'lb', 'app', 'sqldb', 'ratelimit', 'cdn', 'queue', 'batch', 'blob'] },
    related: [['playbook', 'llm-serving', 'Serving LLMs'], ['problems', 'ai-agent-platform', 'Design an AI agent platform'], ['problems', 'typeahead', 'Design typeahead'], ['playbook', 'tail-latency', 'Tail latency']],
  },
];
