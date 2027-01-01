// Words and numbers for the WhatsApp chapters. Evidence levels and sources live in data.js.
// Scenarios load into the simulator: `set` is applied on top of DEFAULT_CONFIG.

// A fleet that keeps 5M connected users healthy in this model (all capacities are teaching numbers).
const FLEET = { users: 5_000_000, chat: 50, offline: 3, push: 5, keys: 2, blob: 25, relay: 2 };
const scenario = (set, say) => ({ set: { ...FLEET, ...set }, say });

export const SCENARIOS = {
  healthy: scenario({}, '✅ A healthy 5M-user fleet. Now break something.'),
  chatDown: scenario({ chat: 22 }, '🖥️ Over half the chat tier is gone. Watch deliveries fail, then add servers or turn on autoscale.'),
  offlineSpike: scenario({ offlinePct: 45, offline: 2 }, '📡 A region lost signal: 45% of recipients are offline. The queue and push tiers take the hit.'),
  pushDown: scenario({ push: 2 }, '🔔 Push gateways are short. Messages are safe in the queue, but sleeping phones are not woken.'),
  media: scenario({ mediaPct: 40 }, '🎆 New Year’s Eve: four in ten messages carry media. Watch the blob store, not the chat servers.'),
  groups: scenario({ groupShare: 80, groupSize: 256 }, '👪 80% group traffic in 256-member groups. One send is now hundreds of deliveries.'),
  calls: scenario({ callPct: 10, relay: 2 }, '📞 One user in ten is on a call. Only the relays care.'),
  oneBox: { set: { users: 100_000 }, say: '🧪 One server of each, 100K users. Push the users slider up and see what breaks first.' },
  multidevice: scenario({ devices: 4 }, '💻 Everyone links three extra devices. Look at fan-out and chat-server load.'),
};

export const PROBLEM = {
  id: 'wa-problem',
  eyebrow: '💼 Chapter 1 · The business problem · WhatsApp',
  title: 'Send it, and know it arrived',
  lead: 'A text message is a few hundred bytes. The hard part is that billions of phones are asleep, moving, or out of signal at any moment, and the sender still expects it to get there.',
  playgroundId: 'wa-playground',
  note: 'This is a **reference design built next to what WhatsApp and Meta have published**. Much of how WhatsApp works today is not public. Claims are tagged, and every capacity inside the simulator is a teaching number.',
  headlines: [
    { value: '3 billion+', label: 'monthly users, announced on Meta’s April 2025 earnings call', level: 'reported', src: 'mau' },
    { value: '2 million+', label: 'TCP connections on a single server, demonstrated in 2012', level: 'documented', src: 'blog2012' },
    { value: '~550', label: 'servers served 465M monthly users in early 2014', level: 'reported', src: 'hs' },
    { value: '~10', label: 'engineers ran the Erlang backend, doing both development and operations (2014)', level: 'reported', src: 'hs' },
  ],
  story: [
    'On the web, a request arrives, you answer it, and you forget the client. **Messaging is the opposite**: the server must be able to reach a particular phone at any second, so it holds a connection open to every online user. At 2014’s peak that was about 147 million connections at the same moment (reported). Most of them are silent most of the time, and each one still costs memory.',
    'The second problem is that **phones are unreliable endpoints**. They sleep, lose signal in a lift, run out of battery, or are replaced. So the system cannot assume that “sent” means “received”. It has to store the message, try again, and remove it only when the phone itself confirms it has it.',
    'The third is that **one send can become hundreds of deliveries**. A message to a 256-person group is one upload and 255 deliveries, and with linked devices each person may be several deliveries. Load follows the deliveries, not the messages people type.',
    'Finally, since 2016 WhatsApp’s messages are **end-to-end encrypted**, which removes the easy options. The server cannot search messages, cannot de-duplicate pictures by looking at them, cannot re-encrypt history for a new device, and cannot moderate content it cannot read. Every feature has to be designed around that.',
  ],
  actors: {
    title: 'Who is involved, and who pays',
    level: 'general',
    height: 200,
    label: 'People message each other for free through WhatsApp; businesses pay to reach customers; Apple and Google wake sleeping phones',
    nodes: [
      ['sender', 90, 50, '🧍 Sender', 'wants it to arrive', 'user'],
      ['wa', 380, 100, '💬 WhatsApp', 'relay, never reader', 'hot'],
      ['friend', 670, 50, '🧑 Recipient', 'often offline', 'user'],
      ['biz', 90, 155, '🏪 Business', 'pays to reach people', 'data'],
      ['vendor', 670, 155, '🔔 Apple / Google', 'wake the phone', 'work'],
    ],
    edges: [['sender', 'wa', 'encrypted'], ['wa', 'friend', 'deliver'], ['biz', 'wa', 'messages'], ['wa', 'vendor', 'push'], ['vendor', 'friend', null, 'dashed']],
    note: 'Personal messaging is free. Money comes mainly from **businesses paying to message customers** through the WhatsApp Business Platform, and from advertising that sends people into chats. That shapes engineering: the cost of serving one free user must stay very small.',
    src: [],
  },
  must: [
    'Send a message to one person or to a group',
    'Deliver it even if the recipient is offline right now',
    'Show how far it got: sent, delivered, read',
    'Send photos, video, voice notes and documents',
    'Make voice and video calls',
    'Work on several linked devices',
  ],
  be: [
    '**Fast**: when both people are online it should feel instant',
    '**Never silently lost**: once the server says “sent”, it will be delivered or visibly fail',
    '**In order** within a chat',
    '**Private**: the servers in the middle cannot read it',
    '**Frugal**: it must work on a cheap phone and a weak network',
    '**Available**: one dead server must not cut off a city',
  ],
};

export const STORY = {
  id: 'wa-story',
  eyebrow: '🕰️ Chapter 2 · Scaling story',
  title: 'From one borrowed chat server to clusters of clusters',
  lead: 'Step through five snapshots. The sources are thin in places, and each snapshot says how thin.',
  stages: [
    {
      id: 'start', label: '2009 · Borrow', title: 'Start from an open-source chat server', level: 'reported', height: 120,
      nodes: [['p', 80, 60, '📱 Phones', 'XMPP chat', 'user'], ['e', 290, 60, 'ejabberd', 'Erlang, open source', 'hot'], ['d', 500, 60, 'Mnesia', 'users & queue', 'data']],
      edges: [['p', 'e', 'persistent'], ['e', 'd']],
      text: [
        'A 2014 secondary account says the WhatsApp server **started from ejabberd**, a well-known open-source XMPP chat server written in Erlang. It was free, it had been reviewed by many people, and Erlang was built for large communication systems.',
        'The following years went into rewriting it: replacing XMPP with an internally developed protocol (XMPP’s XML is verbose for a phone on a slow network), restructuring the code, and modifying the Erlang virtual machine itself.',
      ],
      lesson: 'Starting from a mature open-source server is a good way to learn a problem before rewriting it.',
      src: ['early'],
    },
    {
      id: 'vertical', label: '2012 · Fill the box', title: 'Get millions of connections onto one machine', level: 'documented', height: 120,
      nodes: [['p', 80, 60, '📱 2M phones', 'on one box', 'user'], ['s', 290, 60, 'Chat server', 'Erlang on FreeBSD', 'hot'], ['k', 500, 60, 'Tuned kernel', '& patched VM', 'work']],
      edges: [['p', 's'], ['s', 'k']],
      text: [
        'Rather than adding servers as traffic grew, the team made each server do far more. WhatsApp’s own blog reported **more than 2 million TCP connections on one server** in January 2012, and Rick Reed’s talk that year describes getting there by finding one contention point after another in the Erlang VM and FreeBSD.',
        'The reward is operational: fewer machines means fewer failures, fewer deploys, fewer things to coordinate, and a small team that can run it all. A secondary account of the same period describes hardware of 24 logical CPUs and about 100 GB of RAM per user-facing server.',
      ],
      lesson: 'Scaling up is underrated. It bought WhatsApp years before the harder distributed problems had to be solved at full size.',
      note: '2 million was a demonstrated peak, not the operating target. By 2014 production ran about 1 million per server.',
      src: ['blog2012', 'reed2012', 'early'],
    },
    {
      id: 'clusters', label: '2014 · Clusters', title: 'Partitioned services, paired nodes, linked clusters', level: 'reported', height: 250,
      nodes: [
        ['p', 80, 60, '📱 Phones', '147M at peak', 'user'], ['c', 290, 60, 'Chat servers', '~150, ~1M each', 'hot'], ['m', 290, 190, 'Media servers', '~250', 'work'],
        ['o', 510, 60, 'Offline store', 'write-back cache', 'new'], ['d', 510, 190, 'Mnesia', 'mostly 32 partitions', 'data'], ['g', 690, 125, 'Other cluster', 'second data centre', 'plain'],
      ],
      edges: [['p', 'c'], ['p', 'm'], ['c', 'o'], ['c', 'd'], ['d', 'g', null, 'dashed'], ['o', 'g', null, 'dashed']],
      text: [
        'At 465 million monthly users the reported picture is about **550 servers**: roughly 150 chat servers holding about a million phones each, about 250 multimedia servers, and databases. Phones connect to chat and media servers; chat servers talk to a transient offline store and to databases for accounts, profiles, push tokens and groups, with Mnesia as the database technology.',
        'Services are **partitioned** between 2 and 32 ways, mostly 32. Nodes run in **pairs**, one primary and one secondary, either of which can take both loads. A home-grown transport, **wandist**, meshes nodes across clusters and data centres so a message needs only a single routing hop to reach the right place.',
      ],
      lesson: 'Partition so that one failing partition hurts only its slice, and pair nodes so a slice survives a dead machine.',
      note: 'The 2014 summary gives 147M peak connections and also “~150 million” from the chat-server count. Both are the same order of magnitude; treat them as approximate.',
      src: ['hs', 'reed2014'],
    },
    {
      id: 'e2ee', label: '2016 · Encrypt all', title: 'End-to-end encryption on every chat', level: 'documented', height: 120,
      nodes: [['a', 80, 60, '📱 Sender', 'encrypts', 'user'], ['s', 300, 60, 'Servers', 'see ciphertext', 'hot'], ['b', 520, 60, '📱 Recipient', 'decrypts', 'user'], ['k', 690, 60, 'Public keys', 'identity + prekeys', 'data']],
      edges: [['a', 's'], ['s', 'b'], ['k', 's', null, 'dashed']],
      text: [
        'WhatsApp’s security whitepaper, first published in 2016, describes the **Signal Protocol** across messages, media, groups and calls, on top of a separate Noise-based transport encryption between phone and server.',
        'Architecturally, the biggest change is a new service: a **key directory** holding each device’s public identity key and a stock of one-time prekeys, so you can start an encrypted chat with someone who is offline. Media changes too: the file is encrypted on the phone, uploaded as an opaque blob, and the key travels inside the chat message.',
      ],
      lesson: 'Encryption is an architecture decision, not a library. It decides what the server is able to do for the next ten years.',
      src: ['whitepaper'],
    },
    {
      id: 'multi', label: '2021 · Multi-device', title: 'The phone stops being the only source of truth', level: 'documented', height: 200,
      nodes: [['a', 90, 100, '📱 Sender', 'encrypts per device', 'user'], ['s', 310, 100, 'Servers', 'route copies', 'hot'], ['b1', 560, 40, '📱 Their phone', 'own keys', 'new'], ['b2', 560, 100, '💻 Their laptop', 'own keys', 'new'], ['a2', 560, 160, '🖥️ My desktop', 'own keys', 'new']],
      edges: [['a', 's'], ['s', 'b1'], ['s', 'b2'], ['s', 'a2']],
      text: [
        'Before 2021, WhatsApp Web mirrored the phone: the phone had to be online, because only it held the keys. Meta’s engineering post describes the redesign: **every device gets its own identity key**, linking is signed in both directions, and a companion keeps its own local copy of the history.',
        'For one-to-one chats the sending device now encrypts a **separate copy for each of the recipient’s devices and for your own other devices** (client fan-out). Groups keep using Sender Keys. When a companion is linked, the phone sends it an encrypted bundle of recent history.',
      ],
      lesson: 'When a server cannot read data, “sync it from the server” is not available. The clients have to do the work.',
      src: ['multidevice', 'whitepaper'],
    },
  ],
  pains: [
    {
      icon: '🔌', title: 'Too many open connections', level: 'documented',
      pain: 'A thread or process per connection in a typical server runs out of memory or scheduler time long before a million users.',
      fix: 'Erlang’s very light processes, one per connection, then removing contention in the VM and FreeBSD one bottleneck at a time.',
      price: 'You now depend on rare expertise and carry your own patches to the runtime.',
      run: 'oneBox', src: ['reed2012', 'blog2012'],
    },
    {
      icon: '⏲️', title: 'Hidden single queues', level: 'reported',
      pain: 'At millions of connections, anything that is “just one” becomes the limit: one timer wheel doing hundreds of thousands of resets a second, one process serving a database table.',
      fix: 'Multiple timer wheels, several dispatcher processes in front of workers, and separate queues for reads, writes and inter-node traffic so one slow operation cannot block the rest.',
      price: 'More moving parts, and ordering guarantees must now be designed rather than assumed.',
      src: ['hs'],
    },
    {
      icon: '📥', title: 'Offline storage melts in a spike', level: 'reported',
      pain: 'Writing every queued message straight to disk could not keep up when a spike left many recipients unreachable at once.',
      fix: 'A write-back cache in front of storage. About half of messages are read within 60 seconds, so many never need the slow path. Reported cache hit rate: 98%.',
      price: 'Data that exists only in memory for a moment is a window that replication has to cover.',
      run: 'offlineSpike', src: ['hs'],
    },
    {
      icon: '🗂️', title: 'Tables too big and too busy', level: 'reported',
      pain: 'Mnesia was named as a big source of problems: slow reloads, replication that could not keep up, and one hash bug that built chains over 2,000 long where 7 was intended.',
      fix: 'Split tables into many fragments, keep replica groups to two nodes, hash each record to one worker so access is serialised without transactions. Fixing the hash improved throughput about four times.',
      price: 'No multi-record transactions to lean on, and after a network split, reconciliation is done by hand.',
      src: ['hs'],
    },
    {
      icon: '👪', title: 'Groups multiply everything', level: 'documented',
      pain: 'Encrypting a group message separately for every member would cost the sender’s phone and data plan N times over.',
      fix: 'Sender Keys: share a group key once over pairwise channels, then encrypt each message once and let the server fan out.',
      price: 'When someone leaves, everyone resets their Sender Key, so membership churn is expensive in large groups.',
      run: 'groups', src: ['whitepaper'],
    },
    {
      icon: '🖼️', title: 'Media would drown the message path', level: 'documented',
      pain: 'A video is thousands of times larger than a text. Pushing it through chat servers would delay every message behind it.',
      fix: 'Encrypt, upload to a blob store, and send only the key, hash and pointer in the chat message.',
      price: 'A second system with its own capacity, retention and failure modes.',
      run: 'media', src: ['whitepaper'],
    },
  ],
};

export const CHOICES = {
  id: 'wa-choices',
  eyebrow: '🧰 Chapter 3 · Tech choices',
  title: 'What was picked, and what it cost',
  lead: 'No choice here is free. Read the “give up” line as carefully as the “why”.',
  choices: [
    {
      icon: '⚙️', pick: 'Erlang / BEAM', level: 'documented', job: 'Run millions of independent conversations on one machine.',
      why: 'Processes cost very little, a crash stays inside its own process, and supervisors restart it. Code can be hot-loaded.',
      give: 'A small hiring pool, and at extreme load you end up reading and patching the VM.',
      alt: 'Go goroutines, Java virtual threads or Rust async. Facebook Chat started in Erlang and later moved away.', src: ['reed2012', 'early'],
    },
    {
      icon: '😈', pick: 'FreeBSD', level: 'documented', job: 'Operating system under the chat servers (2012–2014 talks).',
      why: 'The team knew it well and could tune its network stack for very high connection counts.',
      give: 'Fewer engineers and vendor tools than Linux.', alt: 'Linux with epoll or io_uring, which is what most teams would choose today.', src: ['reed2012'],
    },
    {
      icon: '🧱', pick: 'Mnesia', level: 'reported', job: 'Accounts, routing, groups and queue metadata.',
      why: 'It lives inside the Erlang runtime, keeps tables in RAM, and replicates between nodes without a separate database service.',
      give: 'At WhatsApp’s size it was a big source of problems: slow loads, replication limits, manual repair after splits.',
      alt: 'A sharded key-value store such as Cassandra, ScyllaDB or DynamoDB.', src: ['hs'],
    },
    {
      icon: '🔒', pick: 'Long-lived connection + Noise', level: 'documented', job: 'Reach a phone the instant a message arrives, privately.',
      why: 'No repeated handshakes, and Noise Pipes resume very quickly on flaky mobile networks.',
      give: 'Every online user occupies server memory, and load balancing is per connection rather than per request.',
      alt: 'WebSockets over TLS, or polling, which wastes battery and adds delay.', src: ['whitepaper'],
    },
    {
      icon: '🔐', pick: 'Signal Protocol', level: 'documented', job: 'End-to-end encryption with forward secrecy.',
      why: 'Works when the other person is offline (prekeys), and a stolen key does not unlock past messages.',
      give: 'No server-side search, no server-side history, hard multi-device, harder abuse handling.',
      alt: 'TLS only (the server can read), or a newer group protocol such as MLS.', src: ['whitepaper'],
    },
    {
      icon: '📦', pick: 'Separate blob store', level: 'documented', job: 'Hold encrypted photos, video and documents.',
      why: 'One upload serves many recipients, and bulk bytes never block the message path.',
      give: 'The store cannot de-duplicate by content, because identical files encrypted with different keys look unrelated.',
      alt: 'Send media inline: simpler, and unworkable at this size.', src: ['whitepaper', 'privacy'],
    },
    {
      icon: '🔔', pick: 'APNs and FCM push', level: 'general', job: 'Wake a phone whose connection was closed.',
      why: 'iOS and Android restrict background sockets, and the platform push channel is the sanctioned way in.',
      give: 'Delivery is best-effort and outside your control.', alt: 'A permanently held socket, which mobile systems will not allow.', src: [],
    },
    {
      icon: '📞', pick: 'Relays for calls', level: 'documented', job: 'Connect two phones that cannot reach each other.',
      why: 'NATs and firewalls often block a direct path. A relay close to both guarantees the call connects.',
      give: 'You pay for the bandwidth, and a relay cannot transcode audio it cannot decrypt.',
      alt: 'Peer-to-peer only: free, and it fails on many networks.', src: ['whitepaper', 'atscale'],
    },
    {
      icon: '🦀', pick: 'Rust for media checks', level: 'documented', job: 'Check untrusted media files safely on the device.',
      why: 'Meta says it replaced 160,000 lines of C++ with 90,000 lines of Rust, gaining memory safety and better performance.',
      give: 'A larger binary from the standard library, and a team that must know two languages.',
      alt: 'Keep hardening C++. Note that this is client code, not the server.', src: ['rust'],
    },
  ],
};

export const DATA = {
  id: 'wa-data',
  eyebrow: '🗄️ Chapter 4 · Data',
  title: 'The server’s best data is the data it no longer has',
  lead: 'Most chat designs keep every message in a giant database. WhatsApp’s published policy says the opposite.',
  intro: [
    'Ask of each kind of data: **how often is it written, how is it looked up, how long must it live, and what happens if it is lost?** A queued message is written once, read once by one device and then deleted. A public key is written rarely and read at the start of a conversation. A group’s member list is read on every group send.',
    'Because delivered messages are removed, **server storage follows the backlog, not the history**. Ten years of your chats live on your phone and in your own cloud backup, not in WhatsApp’s database. That single product decision removes what would otherwise be the largest storage system in the design.',
  ],
  inventory: {
    head: ['Data', 'Looked up by', 'Where it lives', 'Lifetime', 'Evidence'],
    rows: [
      ['Chat history', 'chat, then time', 'On each of your devices', 'As long as you keep it', 'documented'],
      ['Undelivered messages', 'recipient device', 'Server offline store', 'Until delivered, at most 30 days', 'documented'],
      ['Public keys and prekeys', 'user, device', 'Key directory', 'Until rotated; a one-time prekey until used', 'documented'],
      ['Media (encrypted)', 'blob pointer', 'Blob store', 'Temporary', 'documented'],
      ['Accounts, profiles, push tokens', 'phone number or user ID', 'Mnesia tables (2014)', 'Life of the account', 'reported'],
      ['Group membership', 'group ID', 'Server database', 'Life of the group', 'reported'],
      ['Which server holds your connection', 'user ID', 'Routing layer in memory', 'While connected', 'general'],
      ['Backups', 'your account', 'iCloud or Google Drive; key optionally in an HSM vault', 'You decide', 'documented'],
    ],
  },
  stores: [
    {
      icon: '📬', title: 'The offline queue', level: 'general',
      text: [
        'Think of one small inbox per device. A message is appended, the device reconnects, reads the inbox in order, **acknowledges**, and the server deletes those entries. The access pattern is append, scan one key, delete: ideal for a key-value or wide-column store partitioned by device.',
        'Delivery is **at least once**. If the acknowledgement is lost, the server sends again, so every message carries an ID and the phone ignores one it has already stored.',
      ],
      code: `offline_queue
  partition key : recipient_device
  sort key      : message_id        -- increases with time
  value         : ciphertext, enqueued_at
  expiry        : 30 days

on connect  : SELECT ... WHERE recipient_device = ? ORDER BY message_id
on ack      : DELETE ... WHERE recipient_device = ? AND message_id <= ?`,
      src: ['privacy'],
    },
    {
      icon: '🔑', title: 'The key directory', level: 'documented',
      text: [
        'For each device the server keeps a long-term identity key, a signed prekey that is rotated now and then, and a batch of one-time prekeys. **Only public halves are uploaded.** Fetching a bundle removes one one-time prekey, so no two sessions start from the same one.',
        'That removal must be atomic: two people starting a chat with you at the same moment must not receive the same one-time prekey.',
      ],
      code: `-- take exactly one one-time prekey, never twice
DELETE FROM one_time_prekeys
 WHERE id = (SELECT id FROM one_time_prekeys
              WHERE device_id = $1
              ORDER BY id LIMIT 1
              FOR UPDATE SKIP LOCKED)
RETURNING public_key;`,
      src: ['whitepaper'],
    },
    {
      icon: '🧭', title: 'The session directory', level: 'general',
      text: [
        'With hundreds of chat servers, something must answer “which one is holding Priya’s phone right now?”. It is written on every connect and disconnect and read on every delivery, and it can be rebuilt at any time because phones simply reconnect. That makes it a good fit for **memory with replication**, not a durable database.',
        'How WhatsApp does this lookup today is not public. The 2014 account describes routing within Erlang’s own distribution layer, with a single hop to the right node.',
      ],
      src: ['hs'],
    },
    {
      icon: '☁️', title: 'Backups and the key vault', level: 'documented',
      text: [
        'An end-to-end encrypted chat with an unencrypted cloud backup has an obvious hole. Since 2021 you can encrypt the backup with a **64-digit key** you keep, or with a password, in which case the key is stored in a **hardware security module (HSM) vault** spread across data centres.',
        'The vault counts wrong password guesses and permanently locks the key after a limited number, so a stolen password database cannot be brute-forced. The front-end service that carries the exchange cannot read it.',
      ],
      src: ['backups'],
    },
  ],
};

export const INFRA = {
  id: 'wa-infra',
  eyebrow: '🌍 Chapter 5 · Infrastructure',
  title: 'Layers, from the phone to a second data centre',
  lead: 'Pick a layer. Today’s details are Meta’s and largely private; the dated facts are labelled.',
  layers: [
    {
      icon: '📱', name: 'The device', short: 'Storage and cryptography', level: 'documented',
      runs: 'The message database, all encryption keys, media encryption and decryption, and a queue of messages typed while offline.',
      scale: 'It scales itself: each new user brings their own processor and storage.',
      fail: 'A lost phone without a backup loses history. A full storage card stops media downloads.',
      metric: 'App crash rate and time from tapping send to the first tick.', src: ['whitepaper'],
    },
    {
      icon: '🚪', name: 'Connection layer', short: 'Holds millions of sockets', level: 'reported',
      runs: 'Chat servers terminating the Noise-encrypted connection, one lightweight process per connected phone. About a million connections each in 2014 production.',
      scale: 'Add servers. Bound by memory per connection and by message operations per second.',
      fail: 'Its phones notice the connection drop and reconnect to another server, then receive anything unacknowledged.',
      metric: 'Connections per server, and logins per second (a reconnect storm shows up here first).', src: ['hs'],
    },
    {
      icon: '🧭', name: 'Routing', short: 'Finds the right server', level: 'general',
      runs: 'The mapping from user to the server holding their connection, and the transport between servers and clusters.',
      scale: 'Partition by user ID. Keep it in memory, replicated.',
      fail: 'Messages cannot find their destination, so they fall back to the offline queue.',
      metric: 'Lookup latency and the share of deliveries that miss.', src: ['hs'],
    },
    {
      icon: '🗄️', name: 'State services', short: 'Offline queue, accounts, groups, keys', level: 'reported',
      runs: 'Partitioned services with a primary and a secondary for each partition, historically Mnesia islands of two nodes.',
      scale: 'More partitions, up to the point where resharding becomes the hard part (the 2014 account said 32 worked, 64 would work, 128 was impractical for that design).',
      fail: 'The secondary takes over its partition; other partitions never notice.',
      metric: 'Queue depth and replication lag per partition.', src: ['hs'],
    },
    {
      icon: '📦', name: 'Media layer', short: 'Encrypted blobs', level: 'documented',
      runs: 'Upload and download of encrypted files. About 250 multimedia servers in 2014 (reported).',
      scale: 'Bandwidth and storage. Downloads dominate because one upload has many readers.',
      fail: 'Text keeps flowing; media shows a spinner and can be retried.',
      metric: 'Upload success on weak networks and egress in gigabits per second.', src: ['whitepaper', 'hs'],
    },
    {
      icon: '📞', name: 'Call relays', short: 'Real-time audio and video', level: 'documented',
      runs: 'TURN-style relays that forward encrypted media packets.',
      scale: 'Concurrent callers times bitrate. Place relays near users, because delay is audible.',
      fail: 'Calls drop or renegotiate through another relay. Messaging is unaffected.',
      metric: 'Call setup success and packet loss.', src: ['atscale'],
    },
    {
      icon: '🏢', name: 'Data centres', short: 'Where it all runs', level: 'reported',
      runs: 'In 2014: bare-metal servers at SoftLayer in two data centres. In 2017 CNBC reported a planned move into Facebook’s own centres.',
      scale: 'More sites, with enough headroom in the survivors to absorb one.',
      fail: 'Every phone on that site reconnects somewhere else at once, which is its own load spike.',
      metric: 'Spare capacity, and how long a full reconnect takes.', src: ['hs', 'cnbc'],
    },
  ],
  facts: [
    { title: 'The hardware in 2014', level: 'reported', text: 'Twin 10-core processors per server; 512 GB of RAM in database nodes and 64 GB in the others; SSDs; two network interfaces, one facing users and one for the back end.', src: ['hs'] },
    { title: 'Upgrades while running', level: 'reported', text: 'Everything redundant, restarts rolled across the cluster, risky changes tried on a small slice of traffic first. Hot code loading exists but full upgrades were the usual path.', src: ['hs'] },
    { title: 'Load testing', level: 'reported', text: 'Synthetic load was of little use at this size, so the team copied real production traffic onto a machine under test to find the next bottleneck before users did.', src: ['early'] },
  ],
};

export const FAILURE = {
  id: 'wa-failures',
  eyebrow: '🧯 Chapter 6 · Failure handling',
  title: 'The message must survive the server',
  lead: 'The reliability of a messenger comes from a simple rule: nothing is deleted until the next holder confirms it has a copy.',
  playgroundId: 'wa-playground',
  drills: [
    { icon: '🖥️', title: 'Chat servers die', run: 'chatDown', impact: 'Their phones disconnect and the survivors cannot keep up.', defence: 'Spare capacity, automatic reconnect, resend what was not acknowledged.',
      fix: { label: 'Bring servers back', set: { chat: FLEET.chat }, say: '🩹 The chat tier is whole again. In real life the phones would now reconnect, gradually.' } },
    { icon: '📡', title: 'A region loses signal', run: 'offlineSpike', impact: 'A backlog builds up, then arrives all at once.', defence: 'A queue with room, a write-back cache, and rate-limited redelivery.',
      fix: { label: 'Grow the queue', set: { offline: 10, push: 18 }, say: '🩹 More queue and push capacity. Size for the catch-up, not the quiet hours.' } },
    { icon: '🔔', title: 'Push gateways are short', run: 'pushDown', impact: 'Messages wait until people open the app.', defence: 'Spare gateways. The queue keeps the message safe meanwhile.',
      fix: { label: 'Add gateways', set: { push: FLEET.push }, say: '🩹 Gateways restored. The queued messages can wake their phones.' } },
    { icon: '🎆', title: 'New Year’s Eve', run: 'media', impact: 'Media bandwidth spikes far above a normal night.', defence: 'Capacity planned ahead, smaller uploads, text kept on a separate path.',
      fix: { label: 'Scale the blob store', set: { blob: 75 }, say: '🩹 Three times the media capacity, and the chat tier did not need to change.' } },
    { icon: '👪', title: 'Group storm', run: 'groups', impact: 'Delivery load multiplies while send volume looks normal.', defence: 'Group size limits, per-group rate limits, fan-out spread across servers.',
      fix: { label: 'Scale for deliveries', set: { chat: 800, blob: 400, offline: 45, push: 90 }, say: '🩹 It takes a far bigger fleet. That is why group size has a limit.' } },
    { icon: '📞', title: 'Everyone calls', run: 'calls', impact: 'Calls stutter while messages stay fine.', defence: 'Separate relay capacity and direct connections where the network allows.',
      fix: { label: 'Add relays', set: { relay: 7 }, say: '🩹 More relays. Messaging was never affected.' } },
  ],
  table: [
    ['A chat server', 'A moment of “Connecting…”', 'Clients retry with random back-off; unacknowledged messages are resent', 'Phones land on other servers; IDs remove duplicates'],
    ['An offline-store node', 'Some queued messages arrive late', 'A primary and secondary for each partition', 'The secondary takes the partition'],
    ['Push gateways', 'No notification until the app is opened', 'Several gateways; the queue holds the message', 'Pending wake-ups are retried'],
    ['The key directory', 'Cannot start brand-new chats', 'Existing sessions need no lookup', 'Replicas take over'],
    ['The blob store', 'Media spinners; text works', 'Media kept off the message path', 'The phone retries the upload or download'],
    ['Call relays', 'Calls fail to connect or drop', 'Many relays near users', 'Call renegotiates on another relay'],
    ['A whole site', 'Everyone reconnects at once', 'Headroom elsewhere and jittered retries', 'Admit logins gradually'],
  ],
  rules: [
    '**Delete only after the next holder has it.** Sender keeps the message until the server acknowledges; server keeps it until the device acknowledges.',
    '**Make every step safe to repeat.** Retries are normal, so message IDs must let the receiver discard duplicates.',
    '**Back off with jitter.** Ten million phones retrying on the same second is an attack on yourself.',
    '**Keep slices small.** Partitions and paired nodes mean one failure affects a fraction of users.',
    '**Separate the bulky from the urgent.** Media and calls must not be able to delay text.',
  ],
  incidents: [
    {
      icon: '🔀', when: '22 February 2014', title: 'A router fault that turned into a cluster-wide storm', level: 'reported',
      text: [
        'The 2014 account describes a **210-minute outage** that was not caused by load. A back-end router dropped a VLAN, which disconnected and reconnected a large number of nodes and left the cluster unstable.',
        'A library for process groups then generated messages growing with the cube of the number of nodes; its queues went from zero to 4 million within seconds. Recovery needed a full stop and restart, and a patch.',
      ],
      lesson: 'Recovery traffic can be far larger than normal traffic. Test what happens when many nodes reconnect together.',
      src: ['hs'],
    },
    {
      icon: '🌐', when: '4 October 2021', title: 'A maintenance command made Meta unreachable', level: 'documented',
      text: [
        'Meta’s account: a command meant to assess backbone capacity **took down all backbone connections**, and a bug in the audit tool failed to stop it. Meta’s DNS locations are designed to withdraw their routes when they cannot reach a data centre, so they vanished from the internet while still running. WhatsApp was widely reported to be down along with Facebook and Instagram.',
        'Recovery was slow because normal and out-of-band access were down and internal tools failed too, so engineers went on site. Services were then brought back in stages to avoid a crash from the returning load.',
      ],
      lesson: 'Redundant servers do not help when what fails is shared by all of them. Keep a way in that does not depend on the thing you are repairing.',
      src: ['outage2021'],
    },
  ],
};

export const COST = {
  id: 'wa-cost',
  eyebrow: '💰 Chapter 7 · Cost',
  title: 'Free to use means cheap to run',
  lead: 'Change the usage and pull the levers. Prices are invented round numbers; the proportions are the lesson.',
  defaults: { mau: 100, msgs: 40, media: 8, kb: 250, calls: 4, conns: 1000 },
  inputs: [
    ['mau', 'Monthly users', 10, 1000, 10, (v) => `${v}M`],
    ['msgs', 'Messages per user per day', 5, 100, 5],
    ['media', 'Messages with media', 0, 30, 1, (v) => `${v}%`],
    ['kb', 'Average media size', 50, 1000, 50, (v) => `${v} KB`],
    ['calls', 'Call minutes per user per day', 0, 30, 1],
    ['conns', 'Connections per chat server', 100, 2000, 100, (v) => `${v}K`],
  ],
  levers: [
    ['compress', 'Compress media on the phone', 'Media bytes fall by about half before they are ever uploaded.', 'Lower picture quality, and phone battery.'],
    ['forward', 'Keep a forwarded file once', 'Forwards reuse the stored blob instead of uploading again.', 'The service keeps encrypted files a while longer.'],
    ['p2p', 'Direct calls when possible', 'Most call media stops crossing your relays.', 'Callers can see each other’s IP address.'],
    ['cache', 'Regional media caches', 'Popular files are served closer and cheaper.', 'Another layer to run and invalidate.'],
  ],
  assumptions: 'Assumed: 25% of users online at peak, $600 per server a month, $0.02 per GB sent, 3 downloads per media message, 40% of calls needing a relay before direct calls are enabled.',
  takeaways: [
    '**Text is almost free.** Billions of short messages are a rounding error next to media bytes.',
    '**Connections per server sets the chat fleet.** Drag it from 100K to 2M: this is why WhatsApp spent engineering time on one machine.',
    '**Deleting after delivery keeps storage small.** There is no line here for keeping years of everyone’s messages.',
    '**Bandwidth is the lever.** Compressing on the phone helps both your bill and the user’s data plan.',
  ],
};

/* Monthly bill in this model. */
export function costModel(v, on) {
  const users = v.mau * 1e6;
  const msgsMonth = users * v.msgs * 30;
  const mediaMsgs = msgsMonth * (v.media / 100);
  const mediaBytes = v.kb * 1000 * (on.compress ? 0.5 : 1);
  const upGB = (mediaMsgs * mediaBytes * (on.forward ? 0.75 : 1)) / 1e9;
  const downGB = (mediaMsgs * mediaBytes * 3) / 1e9;
  const chatServers = Math.ceil(((users * 0.25) / (v.conns * 1000)) * 1.5); // 50% headroom
  const chat = chatServers * 600;
  const media = downGB * 0.02 * (on.cache ? 0.6 : 1) + upGB * 0.01;
  const storage = upGB * 0.02 * 0.5; // files kept about two weeks on average
  const relayShare = on.p2p ? 0.12 : 0.4;
  const callGB = (users * v.calls * 30 * 0.3 / 1000) * relayShare; // about 0.3 MB a minute
  const calls = callGB * 0.02;
  const data = Math.ceil(users / 2e6) * 600 * 2; // state services, primary + secondary
  return {
    lines: [['Chat servers', chat], ['Databases & queues', data], ['Media bandwidth', media], ['Media storage', storage], ['Call relays', calls]],
    facts: [[String(chatServers), 'chat servers needed'], [`${Math.round((upGB + downGB) / 1e6).toLocaleString('en-US')} PB`, 'media moved a month']],
  };
}

export const DESIGN = {
  id: 'wa-design',
  title: 'The interview answer, and the honest footnotes',
  lead: '“Design WhatsApp” is one of the most asked questions. Here is what the public record says about the usual answer.',
  compare: [
    ['Connection', 'WebSockets to a gateway', 'A long-lived connection to a chat server, secured with Noise Pipes', 'documented', 'Same idea'],
    ['Message storage', 'Keep every message in Cassandra or HBase', 'Delivered messages are deleted; undelivered kept at most 30 days', 'documented', 'The most common mistake'],
    ['Server language', 'Java, Go or Node', 'Erlang on FreeBSD (2012–2014 talks)', 'documented', 'Match the tool to the concurrency'],
    ['Who holds a user', 'Redis map of user → server', 'Not public; 2014 account describes routing inside Erlang’s distribution layer', 'reported', 'Say what you would build, not what they did'],
    ['Encryption', 'TLS', 'Signal Protocol end to end, plus Noise transport', 'documented', 'Changes the whole design'],
    ['Group send', 'Server copies the message to everyone, often via Kafka', 'One Sender-Key ciphertext; the server fans it out. No public evidence of Kafka here', 'documented', 'Fan-out is the cost either way'],
    ['Media', 'S3 plus CDN', 'Encrypted blob plus key in the message; CDN use not described', 'documented', 'Same idea, with encryption'],
    ['Multi-device', 'Sync from the server', 'Each device has its own keys; the sender fans out', 'documented', 'The server cannot sync what it cannot read'],
  ],
  compareNote: 'The middle column summarises the common teaching answer, not any one video. Parts of the public record are years old and WhatsApp today is certainly different.',
  requirements: {
    must: PROBLEM.must,
    be: [
      '**Delivery latency**: under 500 ms for 99% of messages when both are online',
      '**Availability**: 99.99% for sending and receiving',
      '**Durability**: an acknowledged message survives the loss of any one server',
      '**Scale**: 100M+ concurrent connections, hundreds of thousands of messages a second',
      '**Privacy**: servers hold no message content in readable form',
    ],
  },
  numbers: [
    ['Queued messages', 'Durable before the ack', 'Losing one breaks the single tick’s promise.'],
    ['Order within a chat', 'Per sender, preserved', 'Replies before questions look broken. No global order is needed.'],
    ['Group membership', 'Strong enough to re-key', 'A removed member must not receive the next message.'],
    ['Presence and typing', 'Best effort', 'A stale “online” harms nobody. Drop it under load.'],
    ['Read receipts', 'Eventual', 'They can arrive late.'],
  ],
  schema: [
    {
      title: 'On the server: only what delivery needs',
      code: `devices        (user_id, device_id, identity_key, signed_prekey, push_token)
prekeys        (device_id, prekey_id, public_key)          -- deleted on use
offline_queue  (device_id, message_id, ciphertext, enqueued_at)
groups         (group_id, created_at, settings)
group_members  (group_id, user_id, role, PRIMARY KEY (group_id, user_id))`,
      note: 'There is no messages table with history in it. Partition offline_queue by device and group_members by group.',
    },
    {
      title: 'On the phone: the real message database',
      code: `chats     (chat_id PK, title, last_message_at)
messages  (chat_id, message_id, sender_id, sent_at,
           status,      -- pending | sent | delivered | read
           body, media_key, media_hash, media_url,
           PRIMARY KEY (chat_id, message_id))`,
      note: 'The client generates message_id before sending, so a retry is recognised everywhere and the message appears once.',
    },
  ],
  apis: [
    ['connect → handshake', 'Authenticate with the device key; the server replies with anything queued.'],
    ['send {to, message_id, ciphertext}', 'Server stores, then acknowledges. That ack is the single tick.'],
    ['deliver → ack {message_id}', 'The device confirms. Only now is the server copy deleted; the sender gets two ticks.'],
    ['receipt {message_id, read}', 'Blue ticks, if the reader allows them.'],
    ['GET keys/{user}', 'Fetch a public key bundle to start a session.'],
    ['POST media → {url, expiry}', 'Upload ciphertext; large files resume after a dropped connection.'],
  ],
  apiNote: 'These are not WhatsApp’s real protocol messages. They show the acknowledgements a reliable messenger needs.',
  script: [
    ['Scope it', 'One-to-one and group text, media, receipts, offline delivery. Ask whether calls, multi-device and encryption are in. **Say what you are leaving out.**'],
    ['Estimate', '20 billion messages a day is about 230,000 a second on average; plan for about 350,000. With 150 million online and a million per server you need at least 150 chat servers.'],
    ['Connect', 'A persistent connection per device to a stateful gateway, with a directory of who is where.'],
    ['Deliver', 'Persist, ack the sender, push to the recipient, delete on their ack. Queue and send a push notification if offline.'],
    ['Make it safe to repeat', 'Client-generated IDs, at-least-once delivery, duplicate removal on the device.'],
    ['Groups', 'Server-side fan-out with a size cap. Discuss why fan-out on read suits huge channels better.'],
    ['Media and keys', 'Blob store with a pointer in the message; prekeys for asynchronous encryption.'],
    ['Failure', 'Kill a gateway, then a queue node. Talk about reconnect storms and jitter before the interviewer does.'],
  ],
};
