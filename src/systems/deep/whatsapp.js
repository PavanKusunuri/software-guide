export default {
  reqs: {
    fn: [
      '**Send and receive one-to-one and group messages** instantly.',
      '**Show delivery status**: sent, delivered, read.',
      '**Deliver messages even when the recipient is offline**, as soon as they return.',
      '**Share media** (photos, voice notes, documents) and make calls.',
    ],
    nfn: [
      '**Messages are never lost and never duplicated** from the user’s point of view.',
      '**Per-conversation order is preserved.**',
      '**Very many simultaneous connections**, mostly idle.',
      '**Privacy:** the service should not be able to read message content.',
    ],
    est: {
      title: 'Connections and message rate (worked example)',
      note: 'Assumptions are invented for practice. They are not WhatsApp figures. The 1 million connections per server figure is a number WhatsApp engineers have reported for their servers.',
      rows: [
        ['Users connected at once', '100 million', 'Assumption.'],
        ['Connections per chat server', '1 million', 'Reported by WhatsApp’s engineers as achievable and later used in production.'],
        ['Minimum chat servers', '100 million ÷ 1 million = 100', 'The theoretical floor.'],
        ['With headroom (run at ~50%)', '≈ 200', 'You need spare capacity for failures and spikes.'],
        ['Messages per day', '50 billion', 'Assumption.'],
        ['Average message rate', '50B ÷ 86,400 ≈ 580,000 / s', 'Peaks are several times higher.'],
        ['Why connections matter more than CPU', 'most connections are idle', 'A connection costs **memory**, not constant work. The challenge is holding millions cheaply.'],
      ],
    },
  },

  components: [
    { icon: '📱', n: 'Mobile and web clients', what: 'The apps. They keep a long-lived connection, store messages locally and encrypt them.', why: 'Instant delivery needs the server to be able to push, so the client must stay reachable.', build: 'Open a persistent connection when the app is active, send **heartbeats**, reconnect with backoff, and keep a local database so history works offline. Give every message a client-generated unique ID.', scale: 'Mobile networks drop constantly, so reconnection and resend must be automatic and invisible.' },
    { icon: '🔌', n: 'Connection (chat) servers', what: 'Servers that hold the open connections and move messages in and out.', why: 'They are the real-time front line: a user’s presence and delivery depend on them.', build: 'Each server keeps a table of connected users. Browsers use **WebSockets**, a standard way to keep a two-way connection open over HTTP’s ports. WhatsApp’s servers run on **Erlang**, where each connection is a tiny lightweight process.', scale: 'WhatsApp engineers reported tuning FreeBSD and the Erlang VM to reach over a million connections on one machine. The design goal is **millions of mostly idle connections per machine**.' },
    { icon: '🧭', n: 'Session registry and router', what: 'A directory that answers “which chat server is this user connected to right now?”, plus the logic that forwards a message there.', why: 'Sender and recipient are usually on different servers.', build: 'On connect, register `user → server` in a fast store; on disconnect remove it (or let it expire). To deliver: look up the recipient, forward to that server, which writes to their connection.', scale: 'Make it a shared, replicated store. Handle stale entries: if forwarding fails, treat the user as offline.' },
    { icon: '📥', n: 'Offline message store', what: 'Temporary storage for messages whose recipient is not connected.', why: 'Phones are often off or out of coverage. The message must wait safely.', build: 'Write the message to a durable per-user queue **before** acknowledging the sender. When the recipient reconnects, send queued messages in order and **delete after the recipient acknowledges**.', scale: 'The store is **temporary**: it holds messages only until delivery, so it stays small. Set a retention limit for users who never return.' },
    { icon: '🔔', n: 'Push notification gateway', what: 'Talks to the phone makers’ push services to wake an app that is not connected.', why: 'A closed app cannot hold a connection, but the user still wants to know there is a message.', build: 'When a message arrives for an offline user, send a small push (“you have a message”) through the platform’s push service. Opening the app reconnects and pulls the real content.', scale: 'Push is **best effort**: it can be delayed or dropped, so the message itself must always live in the offline store, never only in the push.' },
    { icon: '🔑', n: 'Key server and end-to-end encryption', what: 'Stores users’ **public** keys so that devices can encrypt to each other. Private keys never leave the devices.', why: 'Because messages are encrypted device to device, the servers carry unreadable ciphertext.', build: 'Clients upload a bundle of public keys. A sender fetches the recipient’s bundle and sets up a session using the **Signal protocol**, which WhatsApp’s security whitepaper says it uses. Messages are then encrypted with keys that change as the conversation progresses.', scale: 'Group messages need keys shared among members; membership changes require rotating them.' },
    { icon: '👥', n: 'Group service', what: 'Tracks group membership and fans a message out to every member.', why: 'A group message is one send but many deliveries.', build: 'On send, look up members and deliver individually to each (each over its own encrypted channel, or a shared sender key scheme). Track per-member delivery.', scale: 'Fan-out cost grows with group size, so cap group size and process delivery in parallel.' },
    { icon: '🧾', n: 'Receipts and presence', what: 'Delivery and read acknowledgements, and “online / last seen”.', why: 'Users rely on the ticks to know their message arrived.', build: 'The recipient’s device sends an acknowledgement when it receives a message and another when it displays it. The server relays these small messages back to the sender.', scale: 'Receipts and presence can double the message count, so keep them tiny and drop old presence updates freely.' },
    { icon: '🖼️', n: 'Media blob store and CDN', what: 'Storage for photos, videos and voice notes, separate from the message path.', why: 'Large files must not travel through the chat connection servers.', build: 'The sender encrypts the media with a random key, uploads the encrypted blob, and sends a normal message containing the blob’s location and the key. The recipient downloads and decrypts.', scale: 'Serve blobs through a CDN. Delete blobs after a retention period.' },
    { icon: '📞', n: 'Call signalling and relay', what: 'Sets up voice and video calls, and relays media when two phones cannot connect directly.', why: 'Phones behind NATs often cannot reach each other.', build: 'Use the chat connection to exchange call setup messages, then try a direct peer-to-peer path and fall back to a **relay** server.', scale: 'Relays handle heavy bandwidth, so deploy them regionally.' },
    { icon: '📇', n: 'Directory and contacts', what: 'Maps phone numbers to accounts.', why: 'Lets the app find which of your contacts are on the service.', build: 'Verify the number with a code sent by SMS, then match hashed contact lists to registered numbers.', scale: 'Rate limit lookups to prevent harvesting numbers.' },
  ],

  concepts: [
    { t: 'Persistent connections and WebSockets', body: 'Ordinary HTTP is request then response. For chat the server must **push**. A **WebSocket** starts as an HTTP request, then upgrades to a two-way connection that stays open. Either side can send at any time. The server keeps one per active user, so cost is memory per connection.' },
    { t: 'Heartbeats and dead-connection detection', body: 'A phone that loses signal does not say goodbye. The server therefore expects a small **ping** every so often; if none arrives it closes the connection and marks the user offline. Without this, servers fill with ghost connections.' },
    { t: 'Why Erlang suits this problem', body: 'Erlang runs on the BEAM virtual machine, which can host **huge numbers of tiny, isolated processes**, each with its own small memory and a mailbox. One process per connection is natural. Processes communicate by **messages**, not shared memory, so there are no locks to fight over. This model is called the **actor model**.' },
    { t: '“Let it crash” and supervision', body: 'Erlang programs do not try to handle every error inline. If a process hits a bad state it **crashes**, and a **supervisor** process restarts it in a clean state. Failures stay small and local. This is a big part of the reliability story.' },
    { t: 'Store and forward', body: 'The server accepts the message, stores it durably, then forwards it. If the recipient is offline, it stays stored until they return. The sender sees “sent” once the **server** has it, and “delivered” once the **recipient’s device** has it.' },
    { t: 'At-least-once delivery plus de-duplication', body: 'Networks fail, so the sender **retries until acknowledged**. That can produce duplicates. Each message has a unique ID, and the receiver keeps recent IDs and ignores repeats. The combination looks like “exactly once” to the user.' },
    { t: 'Ordering within a conversation', body: 'Messages in a chat must appear in order. Attach a per-conversation sequence number or timestamp and have the receiver sort by it. Strict global ordering across all chats is **not** needed, which makes scaling far easier.' },
    { t: 'Acknowledgements (the ticks)', body: 'One tick: the server stored it. Two ticks: the recipient’s device received it. Blue ticks: the recipient read it. Each is a tiny acknowledgement message travelling back.' },
    { t: 'End-to-end encryption', body: 'Messages are encrypted on the sender’s device and decrypted only on the recipient’s. The servers see ciphertext, so even a server breach does not reveal content. Trade-off: the server cannot index or search messages, and multi-device sync needs extra design.' },
    { t: 'Reliability through simplicity', body: 'A general engineering lesson that fits this design: few moving parts, cheap connections and fast recovery usually beat clever features. Every extra component is another thing that can fail at 3 a.m.' },
  ],

  code: [
    {
      title: 'Messages on the wire (sketch)', lang: 'JSON',
      src: `// client -> server
{ "type": "msg", "id": "c8e1-77", "to": "userB", "chat": "ab12", "seq": 42, "ciphertext": "<bytes>" }

// server -> sender
{ "type": "ack", "id": "c8e1-77", "status": "sent" }

// server -> recipient, later recipient -> server
{ "type": "msg", ... }
{ "type": "ack", "id": "c8e1-77", "status": "delivered" }   // then "read"`,
    },
    {
      title: 'Routing a message (pseudocode)', lang: 'pseudocode',
      src: `on message(m) from senderConn:
    if seen(m.id): return ack(m.id)               # duplicate from a retry
    store(m)                                      # durable BEFORE acking
    send(senderConn, ack(m.id, "sent"))

    server = registry.lookup(m.to)
    if server and forward(server, m):             # recipient is online
        return
    offlineQueue.push(m.to, m)
    push.notify(m.to)                             # best-effort wake-up`,
    },
    {
      title: 'A tiny Erlang supervisor (concept)', lang: 'erlang',
      src: `%% one supervisor, children are restarted individually if they crash
init([]) ->
    Child = #{id => conn, start => {conn_worker, start_link, []},
              restart => transient},
    {ok, {#{strategy => simple_one_for_one, intensity => 5, period => 10}, [Child]}}.`,
    },
  ],

  build: [
    { h: 'Single server, long-polling or WebSockets', t: 'One server holds connections and keeps a map `user → connection`. Messages are delivered if the recipient is connected, otherwise dropped. Good for a prototype.' },
    { h: 'Add a durable message store and acknowledgements', t: 'Store before acknowledging, add message IDs, retries and de-duplication. Now nothing is lost.' },
    { h: 'Support offline users', t: 'Add the offline queue, reconnect-and-sync, and platform push notifications.' },
    { h: 'Split into many connection servers', t: 'Add the session registry so servers can forward to each other. Use consistent hashing or a shared store, and plan for server loss.' },
    { h: 'Add media and groups', t: 'Upload encrypted blobs separately, send references in messages, and fan out group messages with per-member delivery tracking.' },
    { h: 'Add end-to-end encryption', t: 'Introduce the key server and a proven protocol (do not invent your own cryptography).' },
    { h: 'Tune for connection density and failure', t: 'Measure memory per connection, tune OS and runtime limits, test restarting a server with a million connections, and rehearse reconnect storms.' },
  ],

  mistakes: [
    '**Acknowledging before storing.** If the server crashes, the message vanishes while the sender sees “sent”.',
    '**Relying on push notifications for delivery.** They are best effort; the message must live in the queue.',
    '**No de-duplication.** Retries will show messages twice.',
    '**Reconnect storms.** If every client reconnects at once after an outage, add jittered backoff.',
    '**Inventing your own encryption.** Use a reviewed protocol and library.',
  ],

  lab: 'whatsapp',
};
