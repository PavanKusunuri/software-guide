/* WhatsApp case study chapters (see src/components/CaseChapters.jsx for the shape). */
const BIG = { users: 2_000_000, chat: 400, offline: 40, push: 40, keys: 10, blob: 50, relay: 20 };

export const WHATSAPP = {
  key: 'wa',
  accent: '#25d366',
  playgroundId: 'wa-playground',

  problem: {
    title: 'Deliver every message, once, privately, in a blink',
    intro: 'A chat app looks simple until you add up the promises: instant delivery, nothing lost when a phone is off, nobody but the two people able to read it, and billions of people doing it at once.',
    promises: [
      { icon: '⚡', t: 'Feels instant', d: 'A message should arrive in well under a second, and show ticks as it is delivered and read.' },
      { icon: '📥', t: 'Never lost', d: 'If the recipient is offline, the message waits and is delivered when they return.' },
      { icon: '🔒', t: 'Private by design', d: 'Messages are end-to-end encrypted, so the servers carry them but cannot read them.' },
      { icon: '👥', t: 'Works in groups', d: 'One send to a group becomes many deliveries, each encrypted correctly for its recipient.' },
    ],
    numbers: [
      { big: '2 / min', label: 'messages each connected user sends in the default model', level: 'model' },
      { big: '30%', label: 'of messages go to groups of about 30 in the default model', level: 'model' },
      { big: '300 KB', label: 'average attachment in the model', level: 'model' },
      { big: 'Billions', label: 'of people use the service', level: 'reported' },
    ],
    note: 'Group size and media share multiply the work. The simulator lets you turn those knobs and see which part runs out first.',
  },

  story: [
    { icon: '💬', title: 'One chat server', load: 'Thousands of users', level: 'general', broke: 'Everyone holds a connection to one machine. It is easy to build, but its memory and sockets are the limit and one crash disconnects everybody.', fix: 'Nothing yet. Keep the first version simple.', cost: 'A single point of failure with a low ceiling.' },
    { icon: '🔌', title: 'Cheap connections, many servers', load: 'Hundreds of thousands', level: 'reported', broke: 'Each connected phone needs a long-lived connection. Handling a connection with a thread each wastes memory.', fix: 'Use a runtime built for huge numbers of tiny concurrent tasks. WhatsApp is well known for choosing Erlang, so a single server could hold a very large number of connections.', cost: 'A less common language and a team that has to master it.' },
    { icon: '📮', title: 'Queue for people who are offline', load: 'Millions', level: 'reported', broke: 'Phones go in tunnels and switch off. If delivery only works when both people are online, messages vanish.', fix: 'Store the encrypted message until the recipient reconnects, then deliver it and drop it from the server. Send a push notification to wake the app.', cost: 'A queue that must survive restarts, plus a push gateway that depends on the phone makers\' services.' },
    { icon: '🔑', title: 'Encrypt end to end', load: 'Hundreds of millions', level: 'reported', broke: 'If servers can read messages, a breach or a subpoena exposes every conversation.', fix: 'Encrypt on the sender\'s phone and decrypt only on the recipient\'s, using the Signal protocol. The server stores public keys and relays ciphertext.', cost: 'The server cannot search, moderate or rebuild history for you, and every device needs key management.' },
    { icon: '📱', title: 'Many devices, big groups, media and calls', load: 'Billions', level: 'reported', broke: 'One message must reach a phone, a laptop and a tablet, and a group message must reach hundreds of members. Photos and calls are heavy.', fix: 'Fan out per device and per group member, send media through a separate encrypted blob store, and relay calls when two phones cannot connect directly.', cost: 'Every extra device and group member multiplies the work for the same single send.' },
  ],

  choices: [
    { icon: '🧵', need: 'Millions of open connections', pick: 'A runtime built for massive concurrency (Erlang on FreeBSD)', why: 'Lightweight processes and message passing let one server juggle a huge number of idle connections cheaply.', instead: ['Thread per connection', 'One process per user'], trade: 'A smaller hiring pool, and unusual tooling.', level: 'reported' },
    { icon: '📬', need: 'Messages for offline users', pick: 'A durable per-user queue, deleted after delivery', why: 'The server holds only what has not been delivered yet, which keeps storage small and limits what it knows.', instead: ['Keep all history on the server', 'Drop messages for offline users'], trade: 'Backup and device migration become the user\'s problem.', level: 'reported' },
    { icon: '🔐', need: 'Privacy', pick: 'End-to-end encryption with the Signal protocol', why: 'Only the two phones hold the keys, so a compromised server cannot read content.', instead: ['Encrypt only in transit', 'Server-side encryption'], trade: 'No server-side features that need to read the content.', level: 'reported' },
    { icon: '👥', need: 'Group messages', pick: 'Sender keys for groups', why: 'The sender encrypts a group message once with a shared sender key and the server fans the same ciphertext out, instead of encrypting separately for every member.', instead: ['Encrypt separately per member', 'Plain group messages'], trade: 'Removing a member means rotating keys.', level: 'reported' },
    { icon: '🖼️', need: 'Photos and videos', pick: 'Upload an encrypted file to blob storage, send only a link and key', why: 'Chat servers stay light, and the heavy bytes travel separately and can be cached or resumed.', instead: ['Send files through the chat servers', 'Email-style attachments'], trade: 'A second service to run, and links that expire.', level: 'reported' },
    { icon: '📞', need: 'Voice and video calls', pick: 'Peer to peer when possible, relays when not', why: 'Direct paths are cheapest and fastest, but many networks block them, so relays are the safety net.', instead: ['Always relay', 'Peer to peer only'], trade: 'A pool of relay servers that must scale with calls.', level: 'general' },
  ],

  stores: [
    { data: 'Undelivered messages (encrypted)', store: 'Durable per-user queue', why: 'Small, short-lived, written once and read once, on reconnect.', level: 'reported' },
    { data: 'Public keys and prekeys', store: 'Key-value store', why: 'Looked up whenever a new session starts, so it must be fast and always available.', level: 'general' },
    { data: 'Presence, connection location', store: 'In-memory table', why: 'Changes constantly and is only useful right now, so there is no point making it durable.', level: 'general' },
    { data: 'Photos, videos, voice notes', store: 'Object storage (encrypted blobs)', why: 'Large, immutable, downloaded by link.', level: 'reported' },
    { data: 'Chat history, contacts', store: 'On the user\'s own devices', why: 'The server deliberately does not keep it, which is part of the privacy promise.', level: 'reported' },
  ],

  drills: [
    { id: 'reconnect', icon: '📶', title: 'Everyone reconnects at once', story: 'A network outage ends and almost every user comes back online. Their queued messages all flush at the same time.', watch: 'The offline-queue tier is overwhelmed and delivery latency shoots up.', set: { ...BIG, offlinePct: 90, offline: 2 }, lesson: 'The tier that was idle during the outage is the one that takes the whole burst when it ends.', fix: { label: 'Size the queue tier', set: { ...BIG, offlinePct: 90, offline: 40 }, lesson: 'Plan for the catch-up burst, and rate-limit delivery so reconnecting users do not all hit at once.' } },
    { id: 'media', icon: '🎆', title: 'The New Year photo flood', story: 'On a festival night, six in ten messages carry a photo or video.', watch: 'The media (blob) tier is the bottleneck while the chat servers stay calm.', set: { ...BIG, mediaPct: 60, blob: 10 }, lesson: 'Media is a different workload from text, so it needs its own capacity.', fix: { label: 'Scale the blob tier', set: { ...BIG, mediaPct: 60, blob: 100 }, lesson: 'Keeping media off the chat path means you can scale it without touching the real-time system.' } },
    { id: 'calls', icon: '📞', title: 'Call night', story: 'A major event sends a third of connected users into voice calls.', watch: 'The relay tier is the first to saturate.', set: { ...BIG, callPct: 30, relay: 1 }, lesson: 'Calls carry continuous traffic, so even a small share of users adds up quickly.', fix: { label: 'Add relays', set: { ...BIG, callPct: 30, relay: 20 }, lesson: 'Relays are only used when a direct path fails, so you size for the worst case, not the average.' } },
    { id: 'push', icon: '🔔', title: 'Push gateways run short', story: 'Many users are offline and every pending message needs a notification.', watch: 'The push tier saturates, so users see messages late.', set: { ...BIG, offlinePct: 60, push: 1 }, lesson: 'Notifications go through gateways with their own limits. They are a dependency, not just a feature.', fix: { label: 'Add push workers', set: { ...BIG, offlinePct: 60, push: 40 }, lesson: 'Batch and coalesce notifications, and keep workers ready for bursts.' } },
    { id: 'groups', icon: '👥', title: 'Giant groups with media', story: 'Large groups are very active and share photos.', watch: 'One send turns into hundreds of deliveries, and the blob tier struggles.', set: { ...BIG, groupShare: 70, groupSize: 256 }, lesson: 'Fan-out is the hidden multiplier. The same single tap creates far more work in a big group.', fix: { label: 'Scale blob storage', set: { ...BIG, groupShare: 70, groupSize: 256, blob: 200 }, lesson: 'Store media once and let every member fetch the same encrypted copy.' } },
  ],

  failures: [
    { part: 'A chat server crashes', see: 'A brief reconnect, then messages catch up', guard: 'Phones reconnect automatically to another server', back: 'The queue still holds anything undelivered, so nothing is lost.' },
    { part: 'The offline queue is overloaded', see: 'Messages arrive late', guard: 'Per-user queues, backpressure and rate limits on catch-up', back: 'Delivery drains as capacity returns.' },
    { part: 'Push notifications fail', see: 'No alert until the app is opened', guard: 'The app also reconnects directly when opened', back: 'Pending messages are delivered on reconnect.' },
    { part: 'Media storage is slow', see: 'Photos take long to send or download', guard: 'Chunked, resumable uploads and retries', back: 'The upload resumes where it stopped.' },
    { part: 'The whole network path fails', see: 'Nobody can send or receive', guard: 'Several data centres and independent DNS', back: 'Traffic returns as the path is repaired.' },
  ],

  incident: {
    title: 'The 4 October 2021 outage',
    story: 'WhatsApp, Instagram and Facebook all became unreachable for roughly six hours when a routine maintenance command took down Meta\'s backbone connections and the company\'s DNS servers withdrew themselves from the internet. Meta published an account of the cause.',
    lesson: 'Redundant servers do not help when the thing that fails is shared by all of them. Keep a way in that does not depend on what you are repairing, and rehearse recovery.',
  },

  cost: {
    intro: 'Text is tiny. Media, calls and fan-out are what cost money.',
    levers: [
      { icon: '🧵', t: 'Cheap connections', d: 'A runtime that holds a huge number of idle connections per machine keeps the fleet small.', saves: 'Servers, since most connections are idle most of the time.', trade: 'Specialised skills.' },
      { icon: '🗑️', t: 'Delete after delivery', d: 'Only keep what has not been delivered yet, rather than storing all history.', saves: 'Years of storage.', trade: 'No server-side backup or search.' },
      { icon: '🗜️', t: 'Compress media on the phone', d: 'Resize and recompress photos and videos before upload.', saves: 'Upload bandwidth and storage.', trade: 'Lower quality, and the phone does the work.' },
      { icon: '📞', t: 'Prefer direct calls', d: 'Only fall back to relays when a direct connection fails.', saves: 'Relay bandwidth, the costliest part of calls.', trade: 'Needs connection negotiation logic.' },
      { icon: '📦', t: 'Store media once per group', d: 'One encrypted copy, fetched by each member, rather than one copy each.', saves: 'Storage and upload in large groups.', trade: 'Expiry and key handling.' },
      { icon: '🔔', t: 'Batch notifications', d: 'Merge several pending messages into one push.', saves: 'Push gateway calls.', trade: 'Slightly later alerts.' },
    ],
    note: 'Try the media-flood drill: the cheapest fix is a separate, easily scaled blob tier, not more chat servers.',
  },

  design: [
    { t: 'Clarify what must be true', d: 'One-to-one and group chat, delivery and read receipts, offline delivery, end-to-end encryption, media, calls. Decide what is out of scope.' },
    { t: 'Estimate the load', d: 'Users x messages per minute gives messages per second. Multiply by group size for deliveries, and by devices per user.' },
    { t: 'Choose the connection model', d: 'Long-lived connections to chat servers, a presence table to know which server holds which user, and a push path for sleeping apps.' },
    { t: 'Design delivery', d: 'Send, store if the recipient is offline, deliver and acknowledge, then delete. Explain how you avoid duplicates and loss.' },
    { t: 'Design the heavy parts separately', d: 'Media goes to blob storage, calls use relays, and key lookups hit a fast key store. Each scales independently.' },
    { t: 'Plan for failure', d: 'Reconnect storms, push outages and lost servers. Say what the user sees and how the system recovers.' },
  ],

  sourcesNote: 'These chapters summarise public knowledge from memory and were not re-verified against the originals. Check the primary sources before quoting a figure or a date.',
  sources: [
    { name: 'WhatsApp security and encryption overview', url: 'https://www.whatsapp.com/security/' },
    { name: 'Signal Protocol documentation', url: 'https://signal.org/docs/' },
    { name: 'Meta Engineering blog', url: 'https://engineering.fb.com/' },
  ],
};
