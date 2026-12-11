/* =========================================================
   Real-world system designs.

   Evidence labels (the `badge` on every fact):
     documented – stated by the company or in its published paper / docs
     reported   – from a conference talk or third-party write-up; check the source
     general    – a standard industry pattern, NOT a claim about the company's internals
     model      – our own simplification, used only to teach the idea

   Rule for this file: if a detail could not be confirmed against a source,
   it is either left out or labelled `general` / `model`. No invented numbers.
   ========================================================= */

export const BADGES = {
  documented: { label: 'Published by the source', hint: 'Stated in the company’s own post, paper or docs.' },
  reported: { label: 'Reported', hint: 'From a talk or third-party write-up. Verify before quoting.' },
  general: { label: 'Common pattern', hint: 'A standard technique. Not a claim about internals.' },
  model: { label: 'Our simplification', hint: 'Made up to teach the idea. Not how it really works.' },
};

const BASE = [
  {
    id: 'twitter', icon: '🐦', name: 'Twitter', short: 'Twitter', topic: 'Timeline Architecture', color: '#4cc9f0',
    tagline: 'Do the hard work when a tweet is posted, so reading your timeline is one cheap lookup.',
    analogy: 'A newspaper delivery round. The paper is sorted into each subscriber’s bundle at the depot (write), so the doorstep delivery (read) is instant.',
    problem: 'Far more people read timelines than post. If every timeline view had to find everyone you follow, fetch their latest tweets and sort them, the database would be hit on every single app open.',
    decisions: [
      { h: 'Fan-out on write', t: 'When someone tweets, a fan-out service looks up their followers and adds the tweet’s ID to each follower’s precomputed home timeline.' },
      { h: 'Timelines live in memory', t: 'Each home timeline is a list of tweet IDs in a cache (Redis), not full tweets. IDs are small, and the tweet text is fetched (“hydrated”) when you read.' },
      { h: 'Reading becomes cheap', t: 'Opening the app reads one prebuilt list, then hydrates the IDs. No “who do I follow?” query at read time.' },
      { h: 'Hybrid for huge accounts', t: 'Writing one tweet into millions of lists is expensive, so very popular accounts are treated differently: their tweets are merged into your timeline when you read it.' },
    ],
    facts: [
      { t: 'Twitter described its home timeline as precomputed on write (“fan-out”) and stored in Redis.', badge: 'reported', src: 'InfoQ: “Timelines at Scale” (Twitter engineering talk)', url: 'https://www.infoq.com/presentations/Twitter-Timeline-Scalability' },
      { t: 'Each cached timeline holds a capped number of recent tweet IDs. Write-ups of the talk give the cap as 800.', badge: 'reported', src: 'Secondary summaries of the talk (e.g. High Scalability). Check the talk for the exact figure.', url: 'https://highscalability.com/the-architecture-twitter-uses-to-deal-with-150m-active-users/' },
      { t: 'High-follower accounts are handled on a separate read-time path and merged into the timeline.', badge: 'reported', src: 'Summaries of the same talk. The exact follower threshold is not confirmed, so none is shown here.' },
      { t: 'The animation’s numbers (3 followers, short lists) are drawn small so you can follow them.', badge: 'model', src: 'This project' },
    ],
    watch: [
      'Write amplification: one tweet becomes many writes, and a burst of tweets from popular accounts is the hard case.',
      'Timelines are eventually consistent: a follower may see a tweet a moment after it is posted.',
      'Unfollowing, deleting and blocking must also touch the precomputed lists.',
    ],
  },
  {
    id: 'discord', icon: '🎮', name: 'Discord', short: 'Discord', topic: 'Realtime Communication', color: '#b57bff',
    tagline: 'Keep a live connection open to every user and fan each event out to everyone who should see it.',
    analogy: 'A radio station with one studio per community. Everyone tuned in hears the broadcast the instant it is made; the recording goes into the archive.',
    problem: 'Chat must feel instant. Polling “any new messages?” wastes work and is slow, so the server must push events to millions of connected clients, while also storing every message forever.',
    decisions: [
      { h: 'A persistent connection per client', t: 'Clients keep a WebSocket open to a gateway, which holds a session for them and pushes events down it.' },
      { h: 'One coordinator per server (“guild”)', t: 'Discord runs on Elixir/Erlang, where cheap lightweight processes make “one process per guild” practical. The guild process knows which sessions are interested and fans events out.' },
      { h: 'Send over HTTP, receive over the socket', t: 'Posting a message is a normal API call. Everyone else receives a “message created” event through their gateway connection.' },
      { h: 'Storage behind data services', t: 'Messages are stored in ScyllaDB behind Rust “data services” that merge duplicate reads of hot data into one database query.' },
      { h: 'Big communities need relays', t: 'When one guild has very many online members, an extra relay layer shares the fan-out work instead of one process doing it all.' },
    ],
    facts: [
      { t: 'Elixir/Erlang processes, guilds and sessions are the core of the realtime gateway, with a library (Manifold) to batch fan-out sends.', badge: 'documented', src: 'Discord blog: How Discord Scaled Elixir to 5,000,000 Concurrent Users', url: 'https://discord.com/blog/how-discord-scaled-elixir-to-5-000-000-concurrent-users' },
      { t: 'Messages moved from Cassandra to ScyllaDB. Rust data services sit between the API and the database and coalesce duplicate requests to ease hot partitions.', badge: 'documented', src: 'Discord blog: How Discord Stores Trillions of Messages', url: 'https://discord.com/blog/how-discord-stores-trillions-of-messages' },
      { t: 'Very large guilds led Discord to add a relay layer between guilds and sessions.', badge: 'reported', src: 'Discord’s Maxjourney post covers very large servers; the relay-layer detail is from third-party summaries, so confirm it in the post', url: 'https://discord.com/blog/maxjourney-pushing-discords-limits-with-a-million-plus-online-users-in-a-single-server' },
      { t: 'Voice runs on a separate path built on WebRTC.', badge: 'documented', src: 'Discord blog: How Discord Handles Two and Half Million Concurrent Voice Users using WebRTC', url: 'https://discord.com/blog/how-discord-handles-two-and-half-million-concurrent-voice-users-using-webrtc' },
      { t: 'Exact box counts and internal service names in the animation are simplified.', badge: 'model', src: 'This project' },
    ],
    watch: [
      'Fan-out cost grows with the number of online members, so the largest guilds are the hard case.',
      'Presence (who is online) and typing indicators multiply the event volume.',
      'Reconnect storms: if a gateway restarts, many clients reconnect and resync at once.',
    ],
  },
  {
    id: 'dropbox', icon: '📦', name: 'Dropbox', short: 'Dropbox', topic: 'Distributed Storage', color: '#4f8dff',
    tagline: 'Cut files into blocks, name each block by its hash, and only ever move the blocks that changed.',
    analogy: 'A library that stores pages, not books. A book is just a list of page numbers. Edit one page and only that page travels; identical pages are stored once.',
    problem: 'Users edit large files often. Re-uploading the whole file on every save wastes bandwidth, and storing every copy of every file wastes disks.',
    decisions: [
      { h: 'Split into blocks', t: 'The desktop client splits a file into blocks (up to 4 MB) and computes a hash of each one.' },
      { h: 'Content-addressed blocks', t: 'A block is stored under the hash of its content. Identical content always has the same key, so duplicates are stored once.' },
      { h: 'Metadata and bytes are separate', t: 'A file is just an ordered list of block hashes in a metadata service. The heavy bytes live in the block store.' },
      { h: 'Upload only what is missing', t: 'The client asks which of its block hashes the servers do not have yet and uploads just those.' },
      { h: 'Immutable store, cheaper over time', t: 'Blocks never change once written. New data is replicated first, and is later erasure coded to cut storage overhead.' },
    ],
    facts: [
      { t: 'Magic Pocket stores encrypted blocks of up to 4 MB; blocks are immutable.', badge: 'documented', src: 'Dropbox Tech: Inside the Magic Pocket', url: 'https://dropbox.tech/infrastructure/inside-the-magic-pocket' },
      { t: 'A block’s key is, for most uses, the SHA-256 hash of its contents.', badge: 'documented', src: 'Dropbox Tech: Inside the Magic Pocket', url: 'https://dropbox.tech/infrastructure/inside-the-magic-pocket' },
      { t: 'Blocks are grouped into 1 GB buckets, stored replicated and later erasure coded.', badge: 'documented', src: 'Dropbox Tech: Inside the Magic Pocket', url: 'https://dropbox.tech/infrastructure/inside-the-magic-pocket' },
      { t: 'The “which blocks are new?” handshake and the notification to other devices are drawn in simplified form.', badge: 'model', src: 'This project' },
    ],
    watch: [
      'Many small files are costly: per-file metadata work can dominate the byte transfer.',
      'Deleting data safely is hard when blocks are shared by many files.',
      'Hashing and encrypting on the client costs battery and CPU on weak devices.',
    ],
  },
  {
    id: 'amazon', icon: '🛒', name: 'Amazon', short: 'Amazon', topic: 'E-Commerce Architecture', color: '#ff9f43',
    tagline: 'Many small services behind one page, and a shopping cart that must never refuse a write.',
    analogy: 'A mall instead of one giant shop. Each store owns its own stock and staff; the cart is a notebook everyone can still write in, even if the front desk is closed.',
    problem: 'Shoppers expect pages to load, carts to save and orders to complete even when machines or networks fail. Downtime directly loses sales.',
    decisions: [
      { h: 'Service-oriented architecture', t: 'A product page is assembled from many services, such as catalog, pricing, reviews and recommendations, each owned by its own team.' },
      { h: 'Availability over strict consistency for the cart', t: 'The shopping cart uses Dynamo, a key-value store designed to always accept writes, even during failures.' },
      { h: 'Replicate and reconcile', t: 'Each cart is stored on several nodes. If nodes are cut off, writes continue on the others, and diverging versions are merged later.' },
      { h: 'Checkout as a chain of steps', t: 'Reserving stock, charging payment and shipping are separate steps. If a later step fails, earlier ones are undone with compensating actions (a saga).' },
    ],
    facts: [
      { t: 'Amazon’s platform is a decentralized, loosely coupled, service-oriented architecture of hundreds of services.', badge: 'documented', src: 'Dynamo paper (SOSP 2007)', url: 'https://www.allthingsdistributed.com/2007/10/amazons_dynamo.html' },
      { t: 'The shopping cart needed to always accept writes, so Dynamo trades consistency for availability under failures.', badge: 'documented', src: 'Dynamo paper (SOSP 2007)', url: 'https://dx.doi.org/10.1145/1294261.1294281' },
      { t: 'Dynamo combines consistent hashing, vector clocks, quorum-style replication and anti-entropy repair. Merged carts can resurface a deleted item.', badge: 'documented', src: 'Dynamo paper (SOSP 2007)', url: 'https://www.allthingsdistributed.com/2007/10/amazons_dynamo.html' },
      { t: 'The checkout and saga flow is a typical e-commerce pattern. Amazon has not published its order pipeline this way.', badge: 'model', src: 'This project. Do not read it as Amazon’s actual order system.' },
    ],
    watch: [
      'Merging cart versions means a removed item can reappear. The business accepted that over losing an “add to cart”.',
      'Many services mean many network calls: timeouts, retries and tracing become essential.',
      'Sagas need every step to be reversible or safely repeatable.',
    ],
  },
  {
    id: 'razorpay', icon: '💳', name: 'Razorpay', short: 'Razorpay', topic: 'Payment Infrastructure', color: '#3ddc84',
    tagline: 'Never trust the browser: create an order, let the customer pay, then confirm with a signed server-side message.',
    analogy: 'A cashier who gives you a numbered slip (order), takes the money, and phones your shop with a password-protected confirmation. A customer waving a receipt is not proof.',
    problem: 'Money moves across banks and card or UPI networks with delays and failures. A merchant must know for sure whether a payment really succeeded, without double-charging or double-fulfilling.',
    decisions: [
      { h: 'Orders first', t: 'Your server creates an order (amount and currency) with the payment provider, and the checkout is tied to that order ID.' },
      { h: 'Authorize, then capture', t: 'A payment can be authorized by the bank first. Only a captured payment is money you will receive: authorized is not yet in your account.' },
      { h: 'Verify signatures', t: 'The checkout success response is signed with HMAC-SHA256 over order ID and payment ID, using your secret key. Your server recomputes it before trusting it.' },
      { h: 'Webhooks are the safety net', t: 'The provider calls your server with signed events even if the customer closes the tab. Each carries an HMAC-SHA256 of the raw body in a header.' },
      { h: 'Make handlers idempotent', t: 'Events can be delivered more than once or out of order, so processing the same event twice must not ship two orders.' },
    ],
    facts: [
      { t: 'Webhook requests carry an HMAC-SHA256 signature of the raw request body in the X-Razorpay-Signature header, keyed by the webhook secret.', badge: 'documented', src: 'Razorpay docs: validate webhooks', url: 'https://razorpay.com/docs/webhooks/validate-test/' },
      { t: 'The checkout success signature is a different check: HMAC-SHA256 over order_id|payment_id keyed with the API key secret.', badge: 'documented', src: 'Razorpay docs and developer guides on payment verification', url: 'https://razorpay.com/docs/developer-tools/integrations/standard-checkout/' },
      { t: 'A payment in the authorized state is not yet in your account; it must be captured.', badge: 'documented', src: 'Razorpay standard checkout guide', url: 'https://razorpay.com/docs/developer-tools/integrations/standard-checkout/' },
      { t: 'Failed webhook deliveries are retried by the provider, so receivers should expect repeats.', badge: 'reported', src: 'Razorpay blog on webhooks (retry window figures vary by source, so none is quoted)', url: 'https://razorpay.com/blog/payment-gateway-webhooks-india/' },
      { t: 'Razorpay’s internal services, routing and settlement systems are not drawn: only the public integration flow is shown.', badge: 'model', src: 'This project' },
    ],
    watch: [
      'Reconciliation: your records and the provider’s must be matched, because some payments end up in-between states.',
      'Using the wrong secret (webhook secret vs API key secret) makes every signature check fail.',
      'Verifying a re-serialised JSON body instead of the raw bytes breaks the webhook signature.',
    ],
  },
  {
    id: 'gdrive', icon: '📁', name: 'Google Drive', short: 'Google Drive', topic: 'Collaborative Storage', color: '#f5c542',
    tagline: 'Store files durably, share by permission instead of copying, and merge simultaneous edits so everyone converges.',
    analogy: 'A shared whiteboard in a locked building. The building keeps the originals safe; the guest list says who may write; a referee reorders clashing edits so the board ends up the same for everyone.',
    problem: 'Many people open the same document at once. Naive “last save wins” destroys work, and copying files for every share wastes space and goes stale.',
    decisions: [
      { h: 'Durable storage for the bytes', t: 'File contents sit in a replicated distributed store; the exact system behind Drive is not published.' },
      { h: 'Metadata is its own layer', t: 'Folders, owners, versions and sharing live in metadata, separate from the content.' },
      { h: 'Share a reference, not a copy', t: 'Sharing adds a permission entry on the same file ID. Everyone sees one document.' },
      { h: 'Operational transformation', t: 'Google Docs sends small edit operations to a server, which transforms concurrent ones against each other so all editors converge.' },
      { h: 'History from the operation log', t: 'Because edits are recorded as operations, earlier versions can be reconstructed.' },
    ],
    facts: [
      { t: 'Google Docs uses operational transformation (OT) to resolve concurrent edits, with a collaboration protocol to keep clients and server in step.', badge: 'documented', src: 'Google Drive Blog: What’s different about the new Google Docs', url: 'https://drive.googleblog.com/2010/09/whats-different-about-new-google-docs.html' },
      { t: 'Google has not published Drive’s storage and metadata internals. The storage and sharing steps show a common pattern, not Google’s design.', badge: 'general', src: 'Pattern shared by cloud file stores such as Dropbox (see that case)' },
      { t: 'The “ABC” text edit is a teaching example of how a position must shift.', badge: 'model', src: 'This project' },
    ],
    watch: [
      'OT is subtle to implement correctly; many modern editors use CRDTs instead.',
      'A central server simplifies ordering but is a scaling and availability point.',
      'Permissions must be checked on every access, including links shared with “anyone”.',
    ],
  },
  {
    id: 'spotify', icon: '🎧', name: 'Spotify', short: 'Spotify', topic: 'Recommendation & Streaming', color: '#1ed760',
    tagline: 'Turn every play and skip into signals, blend several kinds of models, and stream audio from the edge.',
    analogy: 'A record-shop clerk who has watched millions of customers. They know who buys what together, read the reviews, and can tell by listening that a new record sounds like one you love.',
    problem: 'There are far too many tracks to browse. The service must suggest music you will like (including brand-new tracks nobody has played) and start playback instantly.',
    decisions: [
      { h: 'Everything is an event', t: 'Plays, skips, saves and playlist adds are logged as events and become training data.' },
      { h: 'Collaborative filtering', t: 'Find patterns in what similar listeners play. It is strong, but needs listening history.' },
      { h: 'Text and context models', t: 'Language models over metadata and text written about music help relate artists and songs.' },
      { h: 'Audio models for the cold start', t: 'Analysing the raw audio lets a brand-new track be placed near similar ones before anyone has played it.' },
      { h: 'Precompute, then serve', t: 'Heavy recommendation work runs offline; the result is stored per user so opening the playlist is a simple read.' },
      { h: 'Stream from the edge', t: 'Audio is delivered in chunks from nearby caches so playback starts fast and survives bad networks.' },
    ],
    facts: [
      { t: 'Discover Weekly blends collaborative filtering, natural-language models and audio analysis of the tracks.', badge: 'reported', src: 'Write-ups based on Spotify talks and interviews (e.g. Hackernoon, Cornell INFO 2040 blog). Spotify’s own engineering posts are the primary source.', url: 'https://hackernoon.com/spotifys-discover-weekly-how-machine-learning-finds-your-new-music-19a41ab76efe' },
      { t: 'Spotify engineer Sander Dieleman wrote in 2014 about using convolutional neural networks on audio for recommendation.', badge: 'documented', src: 'Sander Dieleman, “Recommending music on Spotify with deep learning” (2014)' },
      { t: 'The user and track counts in some write-ups are dated, so none are shown here.', badge: 'reported', src: 'Same write-ups' },
      { t: 'The streaming path (chunked delivery from caches) is a standard technique. Spotify’s exact delivery stack is not described here.', badge: 'general', src: 'Common practice for audio and video streaming' },
      { t: 'Event pipeline, model boxes and playlist store are simplified.', badge: 'model', src: 'This project' },
    ],
    watch: [
      'Feedback loops: recommending what is already popular makes it more popular.',
      'Implicit signals are noisy: a play is not always a like.',
      'Freshness vs cost: weekly precomputation is cheap but cannot react to your mood this minute.',
    ],
  },
];

import { MORE } from './more.js';
import youtube from './deep/youtube.js';
import instagram from './deep/instagram.js';
import uber from './deep/uber.js';
import netflix from './deep/netflix.js';
import whatsapp from './deep/whatsapp.js';
import phonepe from './deep/phonepe.js';
import redbus from './deep/redbus.js';
import twitter from './deep/twitter.js';
import discord from './deep/discord.js';
import dropbox from './deep/dropbox.js';
import amazon from './deep/amazon.js';
import razorpay from './deep/razorpay.js';
import gdrive from './deep/gdrive.js';
import spotify from './deep/spotify.js';

const DEEP = { youtube, instagram, uber, netflix, whatsapp, phonepe, redbus, twitter, discord, dropbox, amazon, razorpay, gdrive, spotify };

/* Newest batch first so the topics from the latest request are easy to find; the earlier seven follow. */
export const SYSTEMS = [...MORE.map((s) => ({ ...s, ...DEEP[s.id] })), ...BASE.map((s) => ({ ...s, ...DEEP[s.id] }))];
