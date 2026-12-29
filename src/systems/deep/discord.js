export default {
  reqs: {
    fn: [
      '**Send and receive messages** in channels within a server (a “guild”) in real time.',
      '**Show presence and typing**: who is online, who is typing.',
      '**Keep full history**, scrollable and searchable by time.',
      '**Voice and video channels** alongside text.',
    ],
    nfn: [
      '**Real-time delivery**: events must reach clients in well under a second.',
      '**Huge concurrency**: millions of open connections at once.',
      '**Durable history**: messages are stored for years.',
      '**Survives restarts and reconnect storms**.',
    ],
    est: {
      title: 'Why fan-out is the hard part (worked example)',
      note: 'All numbers are invented for practice. They are not Discord figures.',
      rows: [
        ['Online members in one big guild', '100,000', 'Assumption.'],
        ['Messages per second in that guild', '50', 'Assumption.'],
        ['Deliveries per second', '50 × 100,000 = 5,000,000', 'Each message must be sent to every online member.'],
        ['Presence changes per second', '1,000', 'Assumption. Each also fans out.'],
        ['Lesson', 'Work grows with (events × listeners)', 'This product is dominated by fan-out, not by storage.'],
      ],
    },
  },
  components: [
    { icon: '🔌', n: 'Gateway (WebSocket servers)', what: 'Holds a long-lived connection to each client and pushes events down it.', why: 'Polling “any new messages?” is slow and wasteful. A persistent connection lets the server push instantly.', build: 'Authenticate the connection, send a heartbeat so dead connections are detected, and keep a **session** for the client that remembers what was last delivered so it can resume.', scale: 'Many gateway nodes. Spread connections across them and keep each node’s per-connection memory small.' },
    { icon: '🧵', n: 'Session process', what: 'One lightweight process per connected client, tracking its subscriptions and outgoing events.', why: 'Discord describes running on Elixir/Erlang, where very many lightweight processes are cheap.', build: 'Keep state per session (user, guilds, last sequence number). Make it restartable, and support **resume** after a brief disconnect.', scale: 'Millions of these across the fleet, each tiny.' },
    { icon: '🏠', n: 'Guild process', what: 'One coordinator per server that knows which sessions are interested and fans events out to them.', why: 'It gives a single place to order and broadcast the events of one community.', build: 'Receive “message created”, “member joined” and similar events, then send them to each subscribed session. Batch sends per node to cut network overhead (Discord’s Manifold library does this).', scale: 'The largest guilds strain one process, so very big ones add a relay layer to share the fan-out.' },
    { icon: '📡', n: 'Relay layer', what: 'Intermediate processes that take over part of the fan-out for very large guilds.', why: 'A single guild process sending to a million sessions becomes a bottleneck.', build: 'The guild sends one copy to each relay, and each relay sends to its share of sessions. Check the Maxjourney post for the details Discord documents.', scale: 'Adds a hop but divides the work.' },
    { icon: '🌐', n: 'REST API', what: 'Handles actions like sending a message, creating a channel, or fetching history.', why: 'Sending is a request/response operation; only the delivery to others needs the live connection.', build: 'Validate permissions, write the message to storage, publish the event to the guild, and return. Rate-limit per user and per channel.', scale: 'Stateless servers behind load balancers.' },
    { icon: '🛡️', n: 'Data services (Rust)', what: 'A layer between the API and the database that serves reads and writes of messages.', why: 'Discord’s post says these services coalesce duplicate requests for the same data, easing hot partitions.', build: '**Request coalescing**: if many requests ask for the same row at once, run one database query and share the result among them.', scale: 'Protects the database during spikes in a single busy channel.' },
    { icon: '🗃️', n: 'Message store (ScyllaDB)', what: 'The durable history of messages.', why: 'It must hold an enormous, ever-growing log and serve “latest messages in this channel” quickly.', build: 'The post describes partitioning messages by channel and a time bucket so one partition stays a manageable size and recent reads hit one partition. Read it for the exact schema.', scale: 'Add nodes to scale. Hot channels are the risk, which is why coalescing exists.' },
    { icon: '🎙️', n: 'Voice path (WebRTC)', what: 'Carries audio and video separately from text.', why: 'Real-time media needs low latency and tolerates loss, unlike chat messages.', build: 'Discord documents a WebRTC-based voice system. Keep signalling (who is in the call) apart from the media stream.', scale: 'Voice servers are placed by region so latency stays low.' },
  ],
  concepts: [
    { t: 'WebSockets and push', body: 'A WebSocket is a connection that stays open so **either side can send at any time**. The server pushes events as they happen instead of waiting to be asked. Clients still send actions (like posting) over normal HTTP calls.' },
    { t: 'Heartbeats and resume', body: 'Networks drop silently. The client and server exchange a **heartbeat** at a regular interval. If it stops, the connection is declared dead. Each event carries a **sequence number**, so after reconnecting the client says “I last saw #1042” and the server replays what it missed instead of forcing a full reload.' },
    { t: 'The actor model', body: 'In Erlang/Elixir, a program is many tiny isolated **processes** that communicate by messages and share no memory. One process per session and per guild maps naturally to the problem, and one process crashing does not take down the others.' },
    { t: 'Fan-out and batching', body: 'Delivering one event to N listeners costs N sends. Reduce cost by **batching**: send one message per destination node containing the list of local recipients, instead of one message per recipient.' },
    { t: 'Request coalescing', body: 'If 10,000 clients open the same busy channel at once, don’t run 10,000 identical queries. The first one runs; the rest wait and receive its result. This removes the **hot partition** problem for reads.' },
    { t: 'Hot partitions', body: 'In a partitioned database, one very busy key (a famous channel) can overload its partition while others sit idle. Mitigate with coalescing, caching, and keys that split by time.' },
    { t: 'Back-pressure', body: 'If a client is slow, its outgoing buffer grows. Set limits: drop or disconnect slow consumers rather than letting one bad client exhaust server memory.' },
    { t: 'Reconnect storms', body: 'If a gateway node restarts, all its clients reconnect at once and each needs state. Use **jittered backoff** on clients (random delays) and let sessions resume cheaply to avoid a thundering herd.' },
  ],
  code: [
    {
      title: 'Gateway event and resume (sketch)', lang: 'JSON',
      src: `// Server -> client event (shape is a simplified teaching model)
{ "op": "event", "seq": 1042, "type": "MESSAGE_CREATE",
  "data": { "channelId": "c9", "messageId": "m77", "author": "u3", "text": "hi" } }

// Client -> server heartbeat, reporting the last sequence it saw
{ "op": "heartbeat", "lastSeq": 1042 }

// After a reconnect
{ "op": "resume", "sessionId": "s-abc", "lastSeq": 1042 }
// server replays events with seq > 1042, or says "start over" if too old`,
    },
    {
      title: 'Request coalescing (sketch)', lang: 'JavaScript',
      src: `const inflight = new Map();   // key -> Promise

function getMessages(channelId, bucket) {
  const key = channelId + ':' + bucket;
  if (inflight.has(key)) return inflight.get(key);   // join the query already running

  const p = db.query(MESSAGES_SQL, [channelId, bucket])
    .finally(() => inflight.delete(key));
  inflight.set(key, p);
  return p;                                          // many callers, one database query
}`,
    },
  ],
  build: [
    { h: 'One server, WebSockets, in-memory rooms', t: 'Keep a map of channel → connected sockets. Broadcast on each message. Store messages in a normal database.' },
    { h: 'Add heartbeats, sequence numbers and resume', t: 'Detect dead connections and let clients recover missed events.' },
    { h: 'Separate gateway from API', t: 'Gateways only hold connections; stateless API servers do the writes and publish events.' },
    { h: 'Introduce a coordinator per community', t: 'Route each channel’s events through one owner so ordering is consistent, then fan out to sessions, batching per node.' },
    { h: 'Protect the database', t: 'Add coalescing and caching for hot channels, and partition message history by channel and time.' },
    { h: 'Plan for the largest rooms and for failure', t: 'Add relays for huge communities, back-pressure, jittered reconnects and graceful rolling restarts.' },
  ],
  mistakes: [
    '**Polling for new messages.** It wastes work and feels slow.',
    '**One giant broadcast loop for a huge room.** It becomes the bottleneck: shard the fan-out.',
    '**No resume.** Every blip forces a full reload for every client.',
    '**Unbounded outgoing buffers** for slow clients.',
    '**Reconnecting without jitter**, causing a thundering herd after a restart.',
    '**A single ever-growing partition** per channel with no time bucketing.',
  ],
};
