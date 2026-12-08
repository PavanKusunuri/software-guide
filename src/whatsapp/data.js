// Evidence levels used across the WhatsApp episode:
//  documented — stated by WhatsApp/Meta itself (whitepaper, privacy policy, engineering posts, WhatsApp engineers' talks)
//  reported   — from press or secondary write-ups of those talks; plausible but not first-party
//  general    — standard industry/platform practice, not a WhatsApp-specific source
//  model      — a simplification made for this teaching simulator
export const EVIDENCE = {
  documented: { label: 'Documented', icon: '✅', hint: 'Stated by WhatsApp / Meta or their engineers' },
  reported: { label: 'Reported', icon: '📰', hint: 'From press or secondary summaries of talks' },
  general: { label: 'General practice', icon: '📘', hint: 'Standard industry/mobile-platform practice, not a WhatsApp-specific source' },
  model: { label: 'Teaching model', icon: '🧪', hint: 'Simplified for this simulator' },
};

export const SRC = {
  whitepaper: { label: 'WhatsApp Security Whitepaper', url: 'https://www.whatsapp.com/security/WhatsApp-Security-Whitepaper.pdf' },
  privacy: { label: 'WhatsApp Privacy Policy', url: 'https://www.whatsapp.com/legal/updates/privacy-policy-eea/' },
  blog2012: { label: 'WhatsApp blog: “1 million is so 2011” (2012)', url: 'https://blog.whatsapp.com/1-million-is-so-2011' },
  reed2012: { label: 'Rick Reed, Erlang Factory 2012 slides', url: 'https://www.erlang-factory.com/upload/presentations/558/efsf2012-whatsapp-scaling.pdf' },
  reed2014: { label: 'Rick Reed, Erlang Factory 2014 talk page', url: 'https://www.erlang-factory.com/sfbay2014/rick-reed' },
  hs: { label: 'High Scalability: How WhatsApp Grew to Nearly 500 Million Users (summary of the 2014 talk)', url: 'https://highscalability.com/how-whatsapp-grew-to-nearly-500-million-users-11000-cores-an/' },
  multidevice: { label: 'Meta Engineering: WhatsApp multi-device (2021)', url: 'https://engineering.fb.com/2021/07/14/security/whatsapp-multi-device/' },
  atscale: { label: '@Scale: Calling Relay Infrastructure at WhatsApp scale', url: 'https://atscaleconference.com/?p=520814' },
  webrtchacks: { label: 'webrtcHacks: What’s up with WhatsApp and WebRTC (2016, dated)', url: 'https://webrtchacks.com/whats-up-with-whatsapp-and-webrtc/' },
  cnbc: { label: 'CNBC (2017): Facebook planning to move WhatsApp off IBM’s cloud', url: 'https://www.cnbc.com/2017/06/07/facebook-planning-to-move-whatsapp-off-ibms-public-cloud.html' },
  groups: { label: 'GSMArena (Oct 2022): group limit raised to 1,024', url: 'https://www.gsmarena.com/whatsapp_unveils_communities_feature_raises_group_limit_to_1024_participants-news-56392.php' },
  help: { label: 'WhatsApp Help Center: message status ticks (as cited by secondary sources)', url: 'https://faq.whatsapp.com/665923838265756' },
};

// order shown in the field guide
export const ORDER = ['phone', 'transport', 'chat', 'keys', 'offline', 'push', 'blob', 'relay', 'groups', 'multidevice', 'receipts', 'hosting'];

export const COMPONENTS = {
  phone: {
    icon: '📱',
    title: 'Phones (sender & recipient)',
    diagramIds: ['sender', 'recipient'],
    real: 'The WhatsApp client on iOS, Android, desktop and web',
    what: 'The only place your chat history normally lives. The phone does the cryptography: it encrypts a message before it leaves and decrypts it on arrival, so WhatsApp’s servers only ever carry ciphertext.',
    how: {
      level: 'documented',
      text: 'WhatsApp uses the Signal Protocol for end-to-end encryption. Each client holds a long-term identity key pair, a signed prekey that is rotated periodically, and a queue of one-time prekeys; only the public halves are uploaded. Every message is encrypted with its own message key — 80 bytes split into a 32-byte AES-256 key, a 32-byte HMAC-SHA256 key and a 16-byte IV — and keys ratchet forward, so stealing a device’s current keys does not unlock past messages. WhatsApp’s privacy policy states that messages are stored on your device and are not typically stored on its servers once delivered.',
    },
    why: 'If the endpoints encrypt and decrypt, the servers in the middle never need — or get — the ability to read content. That also shrinks what a server breach can leak.',
    scale: 'Every extra device a person links is another endpoint that needs its own keys and its own copy of each message (see Multi-device).',
    tradeoff: 'Servers cannot search, translate or recover your messages, and a lost phone with no backup means lost history.',
    notPublic: [],
    sources: ['whitepaper', 'privacy'],
  },
  transport: {
    icon: '🔒',
    title: 'Persistent encrypted connection',
    diagramIds: ['e-send'],
    real: 'Long-lived client↔server connection secured with the Noise Protocol Framework',
    what: 'Instead of opening a fresh web request for every message, the app keeps one long-lived connection to a chat server. Messages flow both ways over it the moment they exist.',
    how: {
      level: 'documented',
      text: 'The whitepaper says clients use “Noise Pipes with Curve25519, AES-GCM, and SHA256 from the Noise Protocol Framework for long running interactive connections”, credited with very fast connection setup and resume. Clients authenticate with a Curve25519 key pair, so the server stores only a public authentication key — a compromised user database would not reveal private credentials. This transport layer is separate from, and additional to, the end-to-end encryption of message contents.',
    },
    why: 'Push-style delivery needs the server to reach the phone at any moment; a held-open connection makes that instant and cheap, and fast resume matters on flaky mobile networks.',
    scale: 'Each connection costs the server memory and a socket for as long as the user is online, so connection count per server becomes a hard capacity limit.',
    tradeoff: 'Mobile OSes aggressively kill background connections, so a held-open socket is not enough on its own — hence push notifications.',
    notPublic: [],
    sources: ['whitepaper'],
  },
  chat: {
    icon: '🖥️',
    title: 'Chat servers',
    diagramIds: ['chat'],
    real: 'Erlang on FreeBSD (per WhatsApp engineers’ talks)',
    what: 'The tier that terminates millions of live connections and moves ciphertext between them. It receives a message, acknowledges it, finds the recipient’s connection, and forwards it — or hands it to the offline store if the recipient is not connected.',
    how: {
      level: 'documented',
      text: 'WhatsApp’s own 2012 blog reported pushing past 2 million simultaneous TCP connections on a single server. Rick Reed’s Erlang Factory talks describe an Erlang/FreeBSD infrastructure, and his 2012 slides describe taking servers from roughly 200k toward 1M+ connections mostly by finding and removing contention in the Erlang VM and FreeBSD. High Scalability’s summary of the 2014 talk (reported) says production servers later ran at about 1 million connections instead of 2 million to keep headroom, and that Mnesia, Erlang’s built-in database, was a significant source of problems at that scale.',
    },
    why: 'Erlang’s lightweight processes map naturally to “one process per connection”, and its failure-isolation model suits a service that must keep running while parts crash.',
    scale: 'Scale out by adding servers. Each server is bounded by (a) how many connections it holds and (b) how many message operations it performs per second — group fan-out inflates (b) enormously. This simulator models both limits.',
    tradeoff: 'More servers means more routing complexity: the system must always be able to find which server currently holds a given user’s connection.',
    notPublic: [
      'How a user’s live connection is located across servers (the routing/session lookup mechanism).',
      'Current server counts, hardware and sharding layout.',
      'Whether Erlang is still the main backend language today — I found no recent first-party confirmation.',
    ],
    sources: ['blog2012', 'reed2012', 'reed2014', 'hs'],
  },
  keys: {
    icon: '🔑',
    title: 'Key server (prekeys)',
    diagramIds: ['keys'],
    real: 'WhatsApp server storage for public keys',
    what: 'A directory of public keys. To start an encrypted chat with someone who may be offline, your phone fetches their public key bundle from here and builds a shared secret without needing them online.',
    how: {
      level: 'documented',
      text: 'Per the whitepaper the server stores each client’s public identity key, signed prekey and a batch of one-time prekeys, and never has access to private keys. A one-time prekey is removed from server storage once it has been used, so no two sessions are started with the same one.',
    },
    why: 'Prekeys are what make asynchronous encryption possible: the recipient may be asleep, but the sender can still start a secure session immediately.',
    scale: 'Load tracks the rate of brand-new conversations (and group joins / newly linked devices), not message volume, so it is small compared with the chat tier — until a spike of new chats.',
    tradeoff: 'The server is trusted to hand out the right public keys; users can compare security codes to verify they were not given a substitute key.',
    notPublic: ['Internal capacity and replication of this service.'],
    sources: ['whitepaper'],
  },
  offline: {
    icon: '📥',
    title: 'Offline message store',
    diagramIds: ['offline'],
    real: 'Store-and-forward queue for undelivered messages',
    what: 'If the recipient has no live connection, their messages wait here in encrypted form until the phone reconnects, then are delivered and removed.',
    how: {
      level: 'documented',
      text: 'WhatsApp’s privacy policy says that if a message cannot be delivered immediately (for example the recipient is offline) it is kept in encrypted form on its servers for up to 30 days while delivery is retried; after 30 days an undelivered message is deleted. Once delivered, messages are deleted from the servers. Forwarded media may be held temporarily, encrypted, to make further forwards cheaper.',
    },
    why: 'Phones are offline constantly (tunnels, sleep, no signal). Store-and-forward makes delivery reliable without the sender needing to retry.',
    scale: 'Write load equals the share of deliveries aimed at offline phones; it spikes when a region loses connectivity and many messages queue at once.',
    tradeoff: 'Every queued message is data at rest on the server (encrypted), so retention is capped — 30 days — rather than infinite.',
    notPublic: [
      'The queue’s storage schema, sharding and replication.',
      'Talk summaries (reported) say Mnesia was part of WhatsApp’s data layer; the exact role of Mnesia in the offline queue today is not documented in sources I could verify.',
    ],
    sources: ['privacy', 'hs'],
  },
  push: {
    icon: '🔔',
    title: 'Push notification gateways',
    diagramIds: ['push'],
    real: 'Apple Push Notification service (APNs) / Firebase Cloud Messaging (FCM)',
    what: 'A tap on the shoulder for a sleeping phone. When a message is queued for an offline device, a push through the phone vendor’s notification service nudges it to wake up and reconnect.',
    how: {
      level: 'general',
      text: 'Mobile operating systems restrict long-running background connections, so messaging apps rely on the platform push services (APNs on iOS, FCM on Android) to prompt a device to wake and reconnect. This is standard platform practice; I did not find a WhatsApp-specific engineering document detailing its gateway design, so the simulator’s “one push per queued message” is a simplification.',
    },
    why: 'Without push, a phone that has killed your background connection would not learn about new messages until you opened the app.',
    scale: 'Load follows the offline-queue write rate. Real systems also coalesce or rate-limit pushes.',
    tradeoff: 'Push delivery is best-effort and controlled by Apple/Google, so it is a wake-up hint, not a source of truth for delivery status.',
    notPublic: ['WhatsApp’s own push gateway architecture, batching and coalescing.'],
    sources: [],
  },
  blob: {
    icon: '📦',
    title: 'Blob store (encrypted media)',
    diagramIds: ['blob'],
    real: 'WhatsApp media storage',
    what: 'Large files (photos, video, voice notes, documents) don’t travel inside chat messages. They are encrypted on the phone, uploaded once to a blob store, and the chat message carries only the key and a pointer.',
    how: {
      level: 'documented',
      text: 'Per the whitepaper, the sender generates an ephemeral 32-byte AES-256 key and an ephemeral 32-byte HMAC-SHA256 key, encrypts the attachment (AES-256 in CBC mode with a random IV in the editions I verified), appends an HMAC-SHA256 of the ciphertext, and uploads it to a blob store. The sender then sends an ordinary end-to-end encrypted message containing the encryption key, the HMAC key, a SHA256 hash of the encrypted blob and a pointer to the blob. Each receiving device decrypts that message, fetches the blob, verifies the hash and MAC, and decrypts the file. Forwarded media may be kept temporarily in encrypted form to speed up further forwards (privacy policy).',
    },
    why: 'Keeping bulky media out of the real-time message path keeps chat servers fast, and one upload can be fetched by many recipients.',
    scale: 'Upload bandwidth scales with media messages sent; download bandwidth scales with recipients — a photo in a 256-member group is 1 upload but up to 255 downloads.',
    tradeoff: 'Because the blob is encrypted with a per-file key, the storage layer cannot read or deduplicate by content.',
    notPublic: ['Whether and how a CDN fronts the blob store, and its internal capacity.'],
    sources: ['whitepaper', 'privacy'],
  },
  relay: {
    icon: '📞',
    title: 'Call relays',
    diagramIds: ['relay'],
    real: 'TURN-style relays (including a WhatsApp variant, WASP)',
    what: 'Voice and video calls carry real-time audio/video. When two phones cannot reach each other directly (NATs and firewalls), relay servers forward the encrypted media between them.',
    how: {
      level: 'documented',
      text: 'The whitepaper says calls are protected with SRTP and that WhatsApp servers do not have access to the SRTP master secret; in the editions I checked the call initiator generates a random 32-byte master secret and delivers it to the recipient inside an end-to-end encrypted message. WhatsApp’s engineering talk on its calling relays describes TURN as the standard protocol between devices and relays, plus a custom TURN-like variant called WASP that uses a single port. Because relays cannot decrypt the media they forward, they cannot transcode it. An older third-party analysis (webrtcHacks, 2016, dated) observed WhatsApp using STUN connectivity checks and relays.',
    },
    why: 'Direct peer-to-peer is cheapest, but many networks block it. A relay guarantees the call connects, at the cost of server bandwidth.',
    scale: 'Load is concurrent callers × bitrate, entirely independent of text-message volume. This simulator assumes every call is relayed (a worst case; how often WhatsApp calls are relayed is not public).',
    tradeoff: 'Relays add a network hop and cost bandwidth; routing through them can also hide each caller’s IP address from the other.',
    notPublic: ['How often calls are peer-to-peer vs relayed, relay capacity and placement.'],
    sources: ['whitepaper', 'atscale', 'webrtchacks'],
  },
  groups: {
    icon: '👪',
    title: 'Group messaging & fan-out',
    diagramIds: ['chat'],
    real: 'Signal “Sender Keys” with server-side fan-out',
    what: 'In a group, you encrypt a message once and the server delivers that single ciphertext to every member — instead of your phone encrypting and uploading N separate copies.',
    how: {
      level: 'documented',
      text: 'The whitepaper describes group messaging built on the pairwise sessions: a sender creates a Sender Key (a chain key plus a signature key pair) and distributes it individually to each member using the normal pairwise encrypted channel. After that, each group message is encrypted once with the sender’s chain and sent as one message to the server, which fans it out to the other members. When a member leaves, participants reset their Sender Keys and start over. The group size limit was raised to 1,024 in October 2022 (a later increase has been reported by a single source I could not date — check WhatsApp’s current limit).',
    },
    why: 'Per-recipient encryption by the sender would cost the sender’s phone and uplink O(N) work for every message; server fan-out makes one send cost one upload.',
    scale: 'The server work is N−1 deliveries per message (times each recipient’s devices in this model). That fan-out multiplier is the reason group size is capped and why group-heavy traffic dominates chat-server load in the simulator.',
    tradeoff: 'Membership changes force re-keying (when a member leaves, participants reset their Sender Keys), and fan-out cost grows with group size.',
    notPublic: ['How the fan-out is partitioned across chat servers.'],
    sources: ['whitepaper', 'groups'],
  },
  multidevice: {
    icon: '💻',
    title: 'Multi-device',
    diagramIds: ['recipient'],
    real: 'Linked companion devices with their own keys',
    what: 'Since 2021 a WhatsApp account can be used on linked companion devices that keep working without the phone being online.',
    how: {
      level: 'documented',
      text: 'Meta’s engineering post says each device now has its own identity key (previously one per account) and that linking is authenticated with signatures in both directions. For 1:1 chats WhatsApp uses client-side fan-out: the sending client encrypts and transmits the message separately for every device on the recipient’s list and on the sender’s own other devices. Groups still use Sender Keys. At launch users could link up to four companion devices (none of them phones); when a companion is linked, the primary device sends an encrypted bundle of recent history and from then on the companion reads from its own local database.',
    },
    why: 'End-to-end encryption means the server cannot simply re-encrypt for a new device; each device must hold its own keys and get its own copy.',
    scale: 'More devices means proportionally more ciphertexts per message: the simulator uses 2D−1 copies for 1:1 chats (D recipient devices + D−1 of your own other devices).',
    tradeoff: 'One outside analysis of the design observed that Meta gave no detail on the extra server traffic client fan-out causes. The limits cited here are from the 2021 launch; current limits may differ.',
    notPublic: ['Current device limits and the measured server-side cost of client fan-out.'],
    sources: ['multidevice'],
  },
  receipts: {
    icon: '✓✓',
    title: 'Delivery receipts (ticks)',
    diagramIds: ['e-deliver'],
    real: 'Acknowledgements flowing back to the sender',
    what: 'The ticks show how far a message has travelled: one grey tick means it reached WhatsApp’s server, two grey ticks mean it reached the recipient’s device, and two blue ticks mean it was read (if read receipts are on).',
    how: {
      level: 'reported',
      text: 'The tick meanings are consistent across WhatsApp’s Help Center as cited by multiple outlets; I could not open the Help Center page directly, so treat the wording as secondary. In groups, blue ticks are reported to appear only after every participant has seen the message.',
    },
    why: 'Each tick is a small acknowledgement that tells the sender which stage of the pipeline succeeded, which is how a reliable system makes delivery visible.',
    scale: 'Receipts are themselves messages, so they add traffic — the simulator does not model them.',
    tradeoff: 'Receipts reveal behaviour, so read receipts can be disabled.',
    notPublic: ['How receipts are routed and batched internally.'],
    sources: ['help'],
  },
  hosting: {
    icon: '🏢',
    title: 'Where it runs',
    diagramIds: [],
    real: 'Meta infrastructure (after the IBM SoftLayer era)',
    what: 'WhatsApp’s servers have moved with its ownership: independent company → Facebook (2014) → Meta.',
    how: {
      level: 'reported',
      text: 'CNBC reported in June 2017 that Facebook planned to move WhatsApp off IBM’s cloud (SoftLayer) into its own data centers; that was reporting about a plan, not a confirmed completion date.',
    },
    why: 'Running on the parent company’s infrastructure lets WhatsApp share networking, hardware and operations expertise.',
    scale: 'Not applicable to the simulator.',
    tradeoff: 'Consolidating infrastructure improves efficiency but couples the services’ reliability.',
    notPublic: ['Current data-center footprint, regions and server counts for WhatsApp specifically.'],
    sources: ['cnbc'],
  },
};

// Message-journey traces. Each step highlights edges/nodes in the diagram.
export const TRACES = {
  online: {
    label: '💬 Text → friend online',
    steps: [
      { nodes: ['sender'], edges: [], level: 'documented', title: 'Encrypt on your phone', text: 'Your phone encrypts the message with the Signal Protocol using a session it already shares with your friend. Only ciphertext will ever leave the device.' },
      { nodes: ['sender', 'chat'], edges: ['e-send'], level: 'documented', title: 'Send over the persistent connection', text: 'The ciphertext rides your long-lived, Noise-secured connection to a chat server. When the server has it you see one grey tick ✓.' },
      { nodes: ['chat', 'recipient'], edges: ['e-deliver'], level: 'model', title: 'Server forwards to the live connection', text: 'The chat server finds your friend’s open connection and forwards the ciphertext. It cannot read it. Your friend’s phone decrypts it and you get ✓✓. (How the server locates the connection is not public — shown simplified.)' },
      { nodes: ['recipient'], edges: [], level: 'documented', title: 'Server copy is deleted', text: 'Per WhatsApp’s privacy policy, delivered messages are deleted from its servers; the only copies now live on devices. Opening the chat sends a read receipt back (blue ticks).' },
    ],
  },
  offline: {
    label: '😴 Text → friend offline',
    steps: [
      { nodes: ['sender', 'chat'], edges: ['e-send'], level: 'documented', title: 'Message reaches the server', text: 'Same as before: encrypted on-device, sent over the persistent connection, one grey tick ✓.' },
      { nodes: ['chat', 'offline'], edges: ['e-offline'], level: 'documented', title: 'No live connection → queue it', text: 'Your friend isn’t connected, so the server stores the still-encrypted message and keeps trying — for up to 30 days, after which an undelivered message is deleted (privacy policy).' },
      { nodes: ['offline', 'push'], edges: ['e-push'], level: 'general', title: 'Ask the phone vendor to wake the phone', text: 'A push notification through APNs/FCM prompts the sleeping phone to wake and reconnect. This is standard mobile-platform practice; WhatsApp’s own gateway design isn’t public.' },
      { nodes: ['push', 'recipient'], edges: ['e-wake'], level: 'general', title: 'The phone is nudged awake', text: 'The push arrives at the recipient’s device, the app reconnects, and the queued ciphertext is delivered and then removed from the server. You see ✓✓.' },
    ],
  },
  photo: {
    label: '🖼️ Photo',
    steps: [
      { nodes: ['sender'], edges: [], level: 'documented', title: 'Encrypt the file with fresh keys', text: 'The phone generates a random 32-byte AES-256 key and a 32-byte HMAC-SHA256 key, encrypts the photo, and appends a MAC.' },
      { nodes: ['sender', 'blob'], edges: ['e-mup'], level: 'documented', title: 'Upload the encrypted blob once', text: 'The encrypted file goes to a blob store. The server holds bytes it cannot decrypt.' },
      { nodes: ['sender', 'chat'], edges: ['e-send'], level: 'documented', title: 'Send a normal encrypted message', text: 'The chat message carries just the two keys, a SHA256 hash of the encrypted blob and a pointer to it — tiny, so the real-time path stays fast.' },
      { nodes: ['blob', 'recipient'], edges: ['e-mdown'], level: 'documented', title: 'Recipient fetches and verifies', text: 'Each receiving device decrypts the message, downloads the blob, checks the hash and MAC, then decrypts the photo.' },
    ],
  },
  group: {
    label: '👪 Group message',
    steps: [
      { nodes: ['sender', 'keys'], edges: ['e-keys'], level: 'documented', title: 'One-time setup: share a Sender Key', text: 'The first time you send to the group you create a Sender Key and send it to each member individually through the normal pairwise encrypted sessions (which use prekeys).' },
      { nodes: ['sender', 'chat'], edges: ['e-send'], level: 'documented', title: 'Encrypt once, upload once', text: 'Each group message is encrypted once with your sender chain and uploaded as a single ciphertext.' },
      { nodes: ['chat', 'recipient'], edges: ['e-deliver'], level: 'documented', title: 'The server fans it out', text: 'The server delivers that one ciphertext to every other member. One upload becomes N−1 deliveries — that fan-out is why group size is capped (1,024 as announced in 2022).' },
      { nodes: ['chat', 'offline'], edges: ['e-offline'], level: 'documented', title: 'Offline members are queued', text: 'Members who are offline get their copy queued (and woken via push), like any other message.' },
    ],
  },
  newchat: {
    label: '🆕 Start a new chat',
    steps: [
      { nodes: ['sender', 'chat'], edges: ['e-send'], level: 'documented', title: 'Ask for the friend’s public keys', text: 'Your phone has no shared session with this contact yet, so it asks the server for their key bundle.' },
      { nodes: ['chat', 'keys'], edges: ['e-keys'], level: 'documented', title: 'Key server returns public keys', text: 'It returns the friend’s identity key, signed prekey and one one-time prekey. The one-time prekey is then removed from the server so it can’t be reused.' },
      { nodes: ['sender'], edges: [], level: 'documented', title: 'Derive a secret — even though they’re offline', text: 'Using those public keys your phone sets up an end-to-end encrypted session without the friend being online. The server never sees any private key.' },
    ],
  },
  call: {
    label: '📞 Voice call',
    steps: [
      { nodes: ['sender', 'chat', 'recipient'], edges: ['e-send', 'e-deliver'], level: 'documented', title: 'Signal the call via encrypted message', text: 'In the whitepaper editions checked, the caller generates a random SRTP master secret and delivers it to the callee inside an end-to-end encrypted message, so the call keys never touch the server in the clear.' },
      { nodes: ['sender', 'relay'], edges: ['e-call-a'], level: 'documented', title: 'Media goes to a relay', text: 'If the phones can’t connect directly, encrypted SRTP audio is sent to a TURN-style relay (WhatsApp also uses a custom variant called WASP).' },
      { nodes: ['relay', 'recipient'], edges: ['e-call-b'], level: 'documented', title: 'The relay forwards ciphertext', text: 'The relay has no access to the SRTP master secret, so it can only forward — it cannot decode or transcode the audio.' },
    ],
  },
};

export const ASSUMPTIONS = [
  { name: 'Connections per chat server', value: '1,000,000', level: 'reported', note: 'WhatsApp reported 2M in 2012; a summary of the 2014 talk says production ran ~1M for headroom.' },
  { name: 'Message ops per chat server', value: '50,000 /s', level: 'model', note: 'Teaching number. No public per-server throughput figure was verified.' },
  { name: 'Offline-queue writes per node', value: '100,000 /s', level: 'model', note: 'Teaching number.' },
  { name: 'Push notifications per gateway', value: '50,000 /s', level: 'model', note: 'Teaching number; one push per queued message is a simplification.' },
  { name: 'Prekey fetches per key server', value: '20,000 /s', level: 'model', note: 'Teaching number.' },
  { name: 'New sessions per message', value: '0.2%', level: 'model', note: 'Teaching number.' },
  { name: 'Average media size', value: '300 KB', level: 'model', note: 'Teaching number.' },
  { name: 'Recipients that download media', value: '50%', level: 'model', note: 'Teaching number.' },
  { name: 'Blob-store bandwidth per node', value: '20 Gbps', level: 'model', note: 'Teaching number.' },
  { name: 'Call bitrate / relay capacity', value: '0.1 Mbps per caller · 10 Gbps per relay', level: 'model', note: 'Teaching numbers; all calls assumed relayed (worst case).' },
  { name: '1:1 multi-device copies', value: '2D − 1 per message', level: 'documented', note: 'Client-side fan-out to each recipient device and your own other devices (Meta Engineering, 2021).' },
  { name: 'Group delivery', value: '1 upload → (N−1)·D deliveries', level: 'documented', note: 'Sender Keys with server fan-out (whitepaper); per-device multiplier is this model’s extension.' },
  { name: 'Offline retention', value: 'up to 30 days, then deleted', level: 'documented', note: 'Privacy policy. Not simulated as a timer.' },
];

export const GLOSSARY = [
  { term: 'Persistent connection', icon: '🔌', text: 'One long-lived connection per online phone, so the server can push a message the instant it arrives.' },
  { term: 'End-to-end encryption', icon: '🔐', text: 'Only the sending and receiving devices hold the keys. Servers relay ciphertext they cannot read.' },
  { term: 'Prekeys', icon: '🗝️', text: 'Public keys parked on the server so someone can start an encrypted session with you while you are offline.' },
  { term: 'Forward secrecy', icon: '⏩', text: 'Keys change as messages flow, so stealing today’s keys does not decrypt yesterday’s traffic.' },
  { term: 'Store-and-forward', icon: '📬', text: 'Hold a message until the recipient reconnects, deliver it, then delete it from the server.' },
  { term: 'Fan-out', icon: '📣', text: 'One send becoming many deliveries. The cost multiplier behind group chats and multi-device.' },
  { term: 'Sender Keys', icon: '🧷', text: 'A group scheme: you share one sending key with each member, then encrypt each message once.' },
  { term: 'Client-side fan-out', icon: '🧮', text: 'The sender’s phone encrypts a separate copy for each of the recipient’s devices — used for 1:1 multi-device.' },
  { term: 'Blob store', icon: '🧊', text: 'Storage for large opaque files. WhatsApp stores media there encrypted; chat messages just point to it.' },
  { term: 'TURN relay', icon: '🔁', text: 'A server that forwards real-time media between two phones that cannot reach each other directly.' },
  { term: 'Push notification', icon: '🔔', text: 'A wake-up hint delivered by Apple or Google so a sleeping app can reconnect.' },
  { term: 'Erlang / BEAM', icon: '⚙️', text: 'A language and VM built for huge numbers of lightweight processes and fault isolation — WhatsApp’s documented server runtime.' },
  { term: 'Mnesia', icon: '🧱', text: 'Erlang’s built-in distributed database. Talk summaries say WhatsApp used it, and that it caused real problems at their scale.' },
  { term: 'Acknowledgement (ack)', icon: '✅', text: 'A tiny “got it” message. WhatsApp’s ticks are acks surfaced to the user.' },
];
