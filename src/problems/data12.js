/* Design problems, batch 12: classic questions that were still missing.
   Numbers are teaching estimates; state your own assumptions in an interview. */
export const BATCH12 = [
  {
    id: 'chat-messaging', cat: 'apps', icon: '💬', title: 'Chat app (WhatsApp / Messenger-style)', tagline: 'Every message arrives once, in order, even after a day without network.',
    freq: 'Very common', level: 'SDE-2 to Senior', minutes: 45,
    prompt: 'Design a messaging app for hundreds of millions of people: one-to-one and group chats, messages that arrive in real time, delivery and read ticks, online status, and messages that wait for people who are offline.',
    req: {
      functional: ['One-to-one and group chats', 'Real-time delivery; kept for offline people', 'Sent, delivered and read ticks', 'Online status and “last seen”', 'Several devices per person', 'Pictures and files'],
      nonfunctional: ['Delivery in under 500 ms when both are online', 'No accepted message is lost', 'Order is the same for everyone in a chat', 'Scales to hundreds of millions of open connections'],
      out: ['Voice and video calls', 'Payments', 'Public channels with millions of readers'],
    },
    estimate: {
      assume: ['500M people per day, 40 messages each', 'A message is 300 bytes with its metadata', '200M connections open at the same time', 'A connection server holds 500,000', 'Online status is renewed every 30 s'],
      rows: [
        ['Messages', '~230K/s average, ~700K/s peak', '20B ÷ 86,400, × 3'],
        ['Storage', '~6 TB per day before copies', '20B × 300 bytes'],
        ['Connection servers', '~400, plus spare ones', '200M ÷ 500K'],
        ['Status signals', '~6.7M/s', '200M ÷ 30'],
        ['Pictures', 'much larger than all text', 'kept in object storage, not in the chat database'],
      ],
      takeaway: 'Messages are tiny but very many, and connections are long-lived. So there are two special parts: a fleet that only **holds connections**, and a store built for **constant writing**. Status signals outnumber messages many times, so they never touch a database on disk.',
    },
    api: [
      { m: 'WS', p: '/connect', d: 'One open connection per device. Everything below travels over it.' },
      { m: 'SEND', p: '{ chatId, clientMsgId, body }', d: 'The server answers with the number in the chat: `ack { clientMsgId, seq }`.' },
      { m: 'RECV', p: '{ chatId, seq, from, body }', d: 'The device confirms with `delivered`, later `read`.' },
      { m: 'GET', p: '/v1/chats/{id}/messages?after=seq', d: 'Fetch what was missed.' },
    ],
    data: [
      { name: 'messages', store: 'Wide-column store (Cassandra, HBase)', fields: '(chat_id), seq DESC, sender, body, client_msg_id', why: 'Always written at the end and read for one chat.' },
      { name: 'connections', store: 'In memory, e.g. Redis', fields: 'user → [device, connection server]', why: 'Where to push. Rebuilt when people reconnect.' },
      { name: 'memberships', store: 'Sharded DB', fields: 'chat_id → members; user_id → chats', why: 'Fan-out to a group and the chat list.' },
      { name: 'read positions', store: 'KV store', fields: '(user, chat) → delivered_seq, read_seq', why: 'One number per person and chat gives all ticks and unread counts.' },
    ],
    arch: {
      intro: '**Connection servers** keep the WebSockets and know nothing about chats. A **chat service** gives each message a number, saves it, and then sends it to the connection servers where the receivers are.',
      tiers: [
        { n: 'Devices', nodes: [['a', 'Sender'], ['b', 'Receivers']] },
        { n: 'Edge', nodes: [['ws', 'Connection servers', 'WebSocket'], ['api', 'HTTP API', 'history, upload']] },
        { n: 'Services', nodes: [['chat', 'Chat service'], ['q', 'Fan-out queue'], ['push', 'Push service', 'APNs, FCM']] },
        { n: 'Data', nodes: [['msg', 'Messages'], ['reg', 'Connections + status'], ['grp', 'Memberships'], ['blob', 'Media']] },
      ],
      paths: [
        { name: 'Send, receiver online', steps: [
          { nodes: ['a', 'ws', 'chat'], text: 'The device sends the text with its own id `clientMsgId`.' },
          { nodes: ['chat', 'msg'], text: 'The service takes the next number in this chat and saves the message. Only now does it confirm: **one tick**.' },
          { nodes: ['chat', 'q', 'grp', 'reg'], text: 'For each member it looks up the connection servers of their devices.' },
          { nodes: ['q', 'ws', 'b'], text: 'The message is pushed. The device confirms, and the sender sees **two ticks**.' },
        ] },
        { name: 'Receiver offline', steps: [
          { nodes: ['q', 'reg', 'push'], text: 'No connection: send a push notification that wakes the app.' },
          { nodes: ['b', 'api', 'msg'], text: 'On reconnect the device asks for everything after its last `seq` in each chat.' },
        ] },
        { name: 'Send a picture', steps: [
          { nodes: ['a', 'api', 'blob'], text: 'Upload the file first, directly to object storage with a signed link.' },
          { nodes: ['a', 'ws', 'chat'], text: 'The message contains only the link and a small preview.' },
        ] },
      ],
    },
    deep: [
      { t: 'Order and no duplicates', body: ['Clocks of phones are wrong, so the server numbers messages **per chat**. One owner per chat (by a hash of the chat id) makes this easy. The network repeats messages, so the pair (sender, `clientMsgId`) is remembered: a second arrival returns the same number. A device that sees number 41 and then 43 knows that 42 is missing and fetches it. Delivery is **at least once**, and the numbers make it look like exactly once.'] },
      { t: 'Groups', body: [], options: [
        ['One copy per member (inbox)', 'Each device reads one list', '1,000 members means 1,000 writes per message'],
        ['One copy per chat', 'One write', 'On reconnect each chat has to be asked'],
      ], pick: 'One copy per chat, with a position per member. Groups are limited in size. Very large channels are a different system, built like live comments.' },
      { t: 'Online status', body: ['Each device sends a signal every 30 s; the entry in memory expires after about 60 s. Do **not** tell all contacts about every change: a person with 500 contacts who walks through a tunnel would cause thousands of messages. Send status only for chats that are open on a screen, and delay “offline” for some seconds.'] },
      { t: 'When a connection server dies', body: ['Half a million devices reconnect at once. They wait a random time first (jitter), the load balancer limits new connections, and nothing is lost because the store has every message with its number. Remove old entries from the connection list by expiry, not by hoping for a clean shutdown.'] },
      { t: 'End-to-end encryption', body: ['With the Signal protocol only the devices have the keys, and the server moves unreadable bytes. This changes the design: no server-side search, a new device cannot read old messages without a transfer from another device, and group messages need keys that change when members leave. Say that you know this price.'] },
    ],
    failures: [
      ['Acknowledgement is lost', 'The app sends again', 'Same `clientMsgId` gives the same number; no duplicate'],
      ['Push service is late', 'Offline people hear of it late', 'The message is stored; it is fetched on the next opening'],
      ['One very busy group', 'Its partition is hot', 'Limit sending speed, split storage by (chat, time period)'],
      ['A region fails', 'Connections break', 'Reconnect to another region; copy messages between regions'],
    ],
    tradeoffs: [
      ['WebSocket', 'Polling', 'Low delay and no empty requests, but connections have state'],
      ['Number per chat', 'Global order', 'Only order within a chat matters, and it scales'],
      ['Save before confirming', 'Confirm at once', 'A tick must be a promise'],
      ['Status only where visible', 'Status to all contacts', 'Saves most of the traffic'],
    ],
    evolve: [
      ['Start', 'A few servers with WebSockets, one database, one-to-one chats.'],
      ['Growth', 'Separate connection fleet, message store that scales by chat, push notifications, groups.'],
      ['Scale', 'Several regions, several devices with sync, encryption, media through a CDN.'],
    ],
    answer: [
      'I separate **holding connections** from **handling messages**. About 400 connection servers keep 200 million WebSockets and a list in memory says which device is where. The chat service is ordinary stateless code around a message store.',
      'A message carries an id from the device. The service gives it the **next number in that chat**, saves it in a wide-column store, and only then confirms. Then it pushes to the receivers that are online; the others get a push notification and fetch everything after their last number. That gives order and no duplicates.',
      'Groups store **one copy per chat** with a read position per member. Status signals are far more frequent than messages, so they stay in memory and are sent only for open chats. Media goes straight to object storage, and with end-to-end encryption the server cannot search.',
    ],
    mistakes: ['Ordering by the clock of the phone', 'Confirming before saving', 'Writing online status to the database', 'Sending large files over the chat connection', 'Forgetting people with two devices'],
    followups: [
      { q: 'How do you synchronise a second device?', hint: 'It keeps its own last number per chat and asks for what follows. Read positions belong to the person, so reading on one device clears the counter on the others.' },
      { q: 'How do you delete a message for everyone?', hint: 'Keep the entry and its number, replace the text by a deletion mark, and send an event. Devices that were offline learn it when they sync.' },
      { q: 'How would you search old messages?', hint: 'A search index per person, filled from the message stream. With end-to-end encryption the index can only live on the device.' },
      { q: 'How do you choose the connection server?', hint: 'The load balancer picks the one with the fewest connections. Do not move people without need; a reconnect storm costs more than an uneven load.' },
    ],
    quiz: { q: 'A device sends a message, loses the network before the confirmation and sends again. What prevents a double message?', options: ['The clock of the device', 'An id created by the device, which the server remembers per sender', 'A longer timeout', 'Sorting by text'], answer: 1, why: 'The second copy has the same id, so the server answers with the number it already gave.' },
    canvas: { needs: [['ws', 'Open connections'], ['app', 'Chat service'], ['nosql', 'Messages by chat'], ['cache', 'Who is connected, status'], ['queue', 'Fan-out'], ['notify', 'Push for offline people'], ['blob', 'Pictures and files']], good: ['client', 'lb', 'gateway', 'sqldb', 'shard', 'cdn', 'stream', 'idgen', 'monitor', 'coord', 'replica'] },
    related: [['systems', 'whatsapp', 'Case study: WhatsApp'], ['lld', 'chat-server', 'Chat server: object model'], ['playbook', 'realtime', 'WebSockets & real-time'], ['playbook', 'delivery-semantics', 'Delivery semantics']],
  },

  {
    id: 'payment-system', cat: 'money', icon: '💰', title: 'Payment system', tagline: 'Money must be charged once, recorded twice and checked every day.',
    freq: 'Very common', level: 'SDE-2 to Senior', minutes: 45,
    prompt: 'Design the payment service of an online shop or platform. It charges customers through external payment providers, keeps the books, pays sellers, handles refunds, and must never charge twice or lose a payment.',
    req: {
      functional: ['Charge a customer for an order', 'Refund fully or partly', 'Keep balances for sellers and pay them out', 'Report the state of each payment', 'Compare with the provider every day'],
      nonfunctional: ['Never charge twice', 'Every movement of money can be traced for years', 'Works when the provider is slow or down', 'Card data never touches our servers'],
      out: ['Being a bank', 'Fraud models in detail', 'Currency trading'],
    },
    estimate: {
      assume: ['10M payments per day, peak 10× the average', 'Each payment writes 4 ledger lines', 'A line is 500 bytes', 'The provider answers in 1 to 3 s'],
      rows: [
        ['Payments', '~120/s average, ~1,200/s peak', '10M ÷ 86,400'],
        ['Ledger lines', '40M per day', '10M × 4'],
        ['Data', '~20 GB per day, ~7 TB per year', '40M × 500 bytes'],
        ['Calls waiting on the provider', '~2,400 at the peak', '1,200/s × 2 s'],
      ],
      takeaway: 'The load is **small**: a good relational database handles it. All the difficulty is **correctness** while another company’s system is slow, silent or sends the same news twice.',
    },
    api: [
      { m: 'POST', p: '/v1/payments', d: '`{ orderId, amount, currency, methodToken }` with `Idempotency-Key`. Returns the payment with its status.' },
      { m: 'GET', p: '/v1/payments/{id}', d: 'The current state. The shop asks this and does not guess.' },
      { m: 'POST', p: '/v1/payments/{id}/refunds', d: '`{ amount }`, also with an idempotency key.' },
      { m: 'HOOK', p: '/v1/provider/events', d: 'Signed news from the provider: succeeded, failed, disputed.' },
    ],
    data: [
      { name: 'payments', store: 'Relational DB', fields: 'payment_id, order_id, amount_minor, currency, status, idempotency_key (UNIQUE), provider_ref', why: 'A state machine; the unique key stops double creation.' },
      { name: 'ledger', store: 'Relational DB, append only', fields: 'entry_id, tx_id, account, debit, credit, at', why: 'Double entry: each movement sums to zero. Never changed, only corrected by new lines.' },
      { name: 'balances', store: 'Same DB', fields: 'account → amount', why: 'Updated in the same transaction as the ledger.' },
      { name: 'outbox', store: 'Same DB', fields: 'event, payload, sent_at', why: 'Tells other services without losing or inventing events.' },
    ],
    arch: {
      intro: 'The payment service saves its **intention** first, then calls the provider, then records the result. Answers come back three ways: the direct reply, a webhook, and a daily comparison. All of them lead into the same state machine.',
      tiers: [
        { n: 'Callers', nodes: [['shop', 'Order service'], ['page', 'Payment page', 'card fields of the provider']] },
        { n: 'Our service', nodes: [['pay', 'Payment service'], ['hook', 'Webhook receiver'], ['rec', 'Reconciliation job']] },
        { n: 'Data', nodes: [['db', 'Payments + ledger'], ['out', 'Outbox / events']] },
        { n: 'Outside', nodes: [['psp', 'Payment provider'], ['bank', 'Bank statements']] },
      ],
      paths: [
        { name: 'Charge', steps: [
          { nodes: ['shop', 'page', 'psp'], text: 'Card numbers go from the browser straight to the provider, which returns a **token**.' },
          { nodes: ['shop', 'pay', 'db'], text: 'Create the payment with status `created`. A repeat with the same key returns the same payment.' },
          { nodes: ['pay', 'psp'], text: 'Call the provider with **our** payment id as their idempotency key.' },
          { nodes: ['pay', 'db', 'out'], text: 'On success: status, ledger lines, balances and an outbox event in **one** transaction.' },
        ] },
        { name: 'No answer', steps: [
          { nodes: ['pay', 'db'], text: 'Timeout: the status becomes `unknown`. It is **not** a failure.' },
          { nodes: ['psp', 'hook', 'db'], text: 'The webhook tells the result. Check the signature and ignore events already handled.' },
          { nodes: ['rec', 'psp', 'db'], text: 'If nothing arrives, a job asks the provider for the status with our id.' },
        ] },
        { name: 'Every night', steps: [
          { nodes: ['rec', 'bank', 'psp', 'db'], text: 'Compare our ledger with the reports of the provider and the bank. Every difference is opened as a case.' },
        ] },
      ],
    },
    deep: [
      { t: 'Charged once', body: ['Three guards. The caller sends an **idempotency key**, stored with a unique constraint together with a hash of the request. The provider gets a key from us, so our retries cannot charge again. And the state machine allows only legal moves (`created → pending → succeeded`), so a late “failed” cannot overwrite a success.', 'Disable the button too, but never rely on it.'] },
      { t: 'The ledger', body: ['Each movement is at least two lines that sum to zero: customer −100, seller +90, our fee +10. Balances can always be calculated again from the lines. Mistakes are corrected by **new** lines, never by changing old ones. Store whole cents (or an exact decimal type) with the currency.'] },
      { t: 'When the provider is down', body: [], options: [
        ['Fail at once', 'Simple and honest', 'Lost sales'],
        ['Queue and charge later', 'The order goes on', 'The customer may have gone; declines come late'],
        ['Second provider', 'Keeps selling', 'Two integrations; an `unknown` payment must never be retried at the other one'],
      ], pick: 'A circuit breaker, then a second provider for **new** payments only. Payments with unknown state stay with their provider until it answers.' },
      { t: 'Security and rules', body: ['Do not store card numbers: use the fields and tokens of the provider, which keeps most of the PCI DSS duties with them. Encrypt personal data, give staff the smallest rights, require two people for manual corrections and log every look. Keep records as long as the law asks.'] },
    ],
    failures: [
      ['Crash after the provider charged, before we saved', 'Money taken, order open', 'The `pending` row exists; webhook or reconciliation completes it'],
      ['The same webhook arrives three times', 'Could book three times', 'Unique id of the event, state machine'],
      ['Refund larger than the payment', 'Money lost', 'Check the sum of refunds in the same transaction with a lock on the payment'],
      ['A report does not match', 'Books are wrong', 'Case for a person; no automatic correction of large sums'],
    ],
    tradeoffs: [
      ['Relational database', 'NoSQL', 'Transactions and constraints are the core of the problem'],
      ['Status `unknown`', 'Treat timeouts as failures', 'A second attempt could charge twice'],
      ['Saga across services', 'One transaction', 'The provider cannot take part in our transaction'],
      ['Append-only ledger', 'Updating a balance only', 'You can explain every cent'],
    ],
    evolve: [
      ['Start', 'One provider, payments and ledger in PostgreSQL, a webhook and a nightly comparison.'],
      ['Growth', 'Outbox, payouts to sellers, refunds, alerts on differences.'],
      ['Scale', 'Several providers with routing, partitioned ledger, several regions with one home per account.'],
    ],
    answer: [
      'Volume is low, about 1,200 payments per second at the peak, so I use a **relational database** and spend the effort on correctness. The browser sends card data only to the provider; we keep a token.',
      'I save the payment **before** calling the provider, with a unique idempotency key, and pass our own id to them as their key. A timeout means **unknown**, never failed. The result arrives by the reply, by a signed webhook or by asking, and a state machine makes repeats harmless.',
      'A success writes status, **double-entry ledger lines**, balances and an outbox event in one transaction. A nightly **reconciliation** with provider and bank finds what slipped through. Refunds go the same way.',
    ],
    mistakes: ['Treating a timeout as a failure and charging again', 'Floating-point numbers for money', 'Updating balances without a ledger', 'Trusting webhooks without checking the signature', 'No reconciliation'],
    followups: [
      { q: 'What is the difference between authorise and capture?', hint: 'Authorising reserves the amount; capturing takes it, for example when the goods are sent. An authorisation that is never captured expires.' },
      { q: 'How do you pay sellers?', hint: 'A scheduled job takes the available balance, creates a payout with its own idempotency key, books it in the ledger and confirms it from the bank report.' },
      { q: 'A customer disputes a payment. What happens?', hint: 'The provider sends an event, the amount is held in a separate account, evidence is collected, and the result is booked either way.' },
      { q: 'How would you shard the ledger?', hint: 'By account, keeping the lines of one transaction together if possible. Transfers between shards become two bookings through a transit account, checked to sum to zero.' },
    ],
    quiz: { q: 'The call to the payment provider times out. What status should the payment get?', options: ['Failed, so the customer can try again', 'Unknown or pending, until the provider confirms the result', 'Succeeded', 'Delete the payment'], answer: 1, why: 'The provider may have charged. Only its answer, a webhook or a status query can say so.' },
    canvas: { needs: [['app', 'Payment service'], ['sqldb', 'Payments and ledger'], ['queue', 'Events from the outbox'], ['worker', 'Webhooks and retries'], ['sched', 'Reconciliation and payouts']], good: ['client', 'gateway', 'lb', 'ratelimit', 'monitor', 'replica', 'shard', 'lock', 'idgen', 'batch', 'stream', 'notify', 'cache'] },
    related: [['playbook', 'payment-ledger', 'Payment systems & ledgers'], ['playbook', 'idempotency', 'Idempotency'], ['playbook', 'webhook-verification', 'Webhook verification'], ['systems', 'razorpay', 'Case study: Razorpay'], ['playbook', 'saga', 'Saga']],
  },

  {
    id: 'cdn-design', cat: 'core', icon: '🌍', title: 'Content delivery network (CDN)', tagline: 'Keep copies near the people, and throw them away at the right moment.',
    freq: 'Common', level: 'SDE-2 to Senior', minutes: 40,
    prompt: 'Design a content delivery network. Customers point their domain at it; pictures, scripts, videos and pages are served from servers near the visitor, fetched from the customer’s origin when needed, and can be removed quickly.',
    req: {
      functional: ['Serve cached content from a nearby place', 'Fetch from the origin on a miss', 'Rules for how long to cache', 'Purge content on demand', 'HTTPS with the customer’s certificate', 'Logs and statistics'],
      nonfunctional: ['Very high availability', 'A hit answers in a few tens of milliseconds', 'Purge everywhere within seconds', 'Protects origins from traffic spikes'],
      out: ['Video conversion', 'Running customer code at the edge', 'Building the physical network'],
    },
    estimate: {
      assume: ['10M requests per second at the peak worldwide', 'An average object of 100 KB', '200 locations', '95% of requests are served from the cache'],
      rows: [
        ['Outgoing traffic', '~1 TB/s, about 8 Tbit/s', '10M × 100 KB'],
        ['Per location', '~40 Gbit/s on average', '8 Tbit ÷ 200'],
        ['Requests to origins', '~500K/s', '5% of 10M'],
        ['At a 99% hit rate instead', '~100K/s', 'five times less load for the origins'],
      ],
      takeaway: 'The product is the **hit rate**. From 95% to 99% the origins receive five times fewer requests. So the design is about what goes into the cache key, how misses are combined and how copies expire.',
    },
    api: [
      { m: 'GET', p: 'https://cdn-customer/path', d: 'The visitor’s request; the answer says whether it was a hit (`X-Cache: HIT`).' },
      { m: 'PUT', p: '/v1/sites/{id}', d: 'Origin, cache rules, certificate.' },
      { m: 'POST', p: '/v1/sites/{id}/purge', d: '`{ urls }` or `{ tag }`. Returns a job id.' },
    ],
    data: [
      { name: 'site settings', store: 'Replicated to every location', fields: 'host → origin, rules, certificate, limits', why: 'Needed for each request, so it must be local.' },
      { name: 'cached objects', store: 'Memory and SSD of the edge servers', fields: 'cache key → body, headers, expiry, tags', why: 'Hot objects in memory, the rest on disk.' },
      { name: 'logs', store: 'Stream to a warehouse', fields: 'time, site, status, bytes, hit, location', why: 'Billing and statistics, collected without slowing requests.' },
    ],
    arch: {
      intro: 'DNS or **anycast** brings the visitor to a nearby location. Inside it, a load balancer chooses a server by a hash of the URL, so each object is stored once. Misses go to a middle layer, the **origin shield**, and only then to the origin.',
      tiers: [
        { n: 'Visitors', nodes: [['user', 'Browser']] },
        { n: 'Edge location', nodes: [['any', 'Anycast / DNS'], ['lb', 'Load balancer', 'hash by URL'], ['edge', 'Edge servers', 'memory + SSD']] },
        { n: 'Middle', nodes: [['shield', 'Origin shield', 'second cache']] },
        { n: 'Customer', nodes: [['origin', 'Origin server']] },
        { n: 'Control', nodes: [['ctl', 'Control plane', 'settings, purge'], ['log', 'Logs']] },
      ],
      paths: [
        { name: 'Hit', steps: [
          { nodes: ['user', 'any', 'lb'], text: 'The address leads to the nearest healthy location. TLS ends here.' },
          { nodes: ['lb', 'edge', 'user'], text: 'The server that owns this URL has a fresh copy and sends it.' },
        ] },
        { name: 'Miss', steps: [
          { nodes: ['edge', 'shield'], text: 'No copy. All waiting requests for this object are **combined** into one.' },
          { nodes: ['shield', 'origin'], text: 'The shield usually has it. If not, it asks the origin once for the whole world region.' },
          { nodes: ['edge', 'user', 'log'], text: 'Store while sending, according to `Cache-Control`.' },
        ] },
        { name: 'Purge', steps: [
          { nodes: ['ctl', 'shield', 'edge'], text: 'The order is sent to all locations over a fast message system. Each confirms.' },
        ] },
      ],
    },
    deep: [
      { t: 'Push or pull', body: [], options: [
        ['Pull: fetch on the first request', 'Nothing to manage; only popular things take space', 'The first visitor waits; a sudden wave hits the origin'],
        ['Push: the customer uploads in advance', 'No misses, good for large releases', 'You pay for storage and must handle updates'],
      ], pick: 'Pull by default, with a shield. Push (or a warm-up) for known events such as a game download or a new film.' },
      { t: 'The cache key', body: ['Normally host, path and query. Each extra part, such as cookies or all headers, splits one object into thousands of copies and ruins the hit rate. Sort or drop unimportant query parameters, and use `Vary` with care. Never cache answers for one person under a shared key: that shows one customer the data of another.'] },
      { t: 'Freshness', body: ['`Cache-Control: max-age` for browsers, `s-maxage` for shared caches. **Versioned names** (`app.3f9a.js`) can be cached for a year and never need a purge. For pages use a short time with `stale-while-revalidate`, so the old copy is served while a new one is fetched, and `stale-if-error` so the site survives a broken origin.'] },
      { t: 'Reaching the near location', body: ['With **GeoDNS** the DNS answer depends on where the resolver is; changes take effect only when the DNS entry expires. With **anycast** all locations announce the same address and the internet routing chooses; a failing location just stops announcing. Large CDNs use one or both.'] },
    ],
    failures: [
      ['A location fails', 'Visitors there are affected', 'Stop announcing it; traffic moves to the next location'],
      ['A popular object expires', 'Thousands of misses at once', 'Combine requests, serve stale while renewing'],
      ['The origin is down', 'Errors for misses', 'Serve stale copies and a friendly error page'],
      ['A bad setting is rolled out', 'Worldwide outage', 'Release settings location by location with automatic stop'],
    ],
    tradeoffs: [
      ['Long expiry + versioned names', 'Short expiry', 'More hits, no purge needed'],
      ['Hash by URL inside a location', 'Any server', 'Each object stored once, so more fits'],
      ['Shield', 'Edges ask the origin directly', 'One more hop, far fewer origin requests'],
      ['Purge by tag', 'Purge by URL only', 'One change can touch thousands of pages'],
    ],
    evolve: [
      ['Start', 'A few locations with a reverse proxy cache and GeoDNS.'],
      ['Growth', 'Shield, anycast, purge system, automatic certificates.'],
      ['Scale', 'Hundreds of locations inside provider networks, code at the edge, protection against attacks.'],
    ],
    answer: [
      'A CDN is a huge **distributed cache** near the visitor. Anycast or DNS picks a location, and inside it a hash of the URL picks the server, so every object is kept once per location.',
      'It is normally **pull**: on a miss the edge asks a shield and the shield asks the origin, and simultaneous requests for one object are combined. What matters most is the **hit rate**: a small cache key, versioned file names with long expiry, and `stale-while-revalidate` for pages.',
      'A control plane sends settings and **purges** to all locations within seconds, released step by step because one bad setting could break everything. If the origin fails, stale copies keep the site alive.',
    ],
    mistakes: ['Putting cookies into the cache key of static files', 'Caching personal pages in a shared cache', 'Relying on purge instead of versioned names', 'No protection when a popular object expires', 'Releasing settings everywhere at once'],
    followups: [
      { q: 'How do you serve private files?', hint: 'Signed URLs or signed cookies with an expiry. The edge checks the signature without asking the origin, and the signature is not part of the cache key.' },
      { q: 'How do you cache large videos?', hint: 'In pieces: players ask for segments anyway, and range requests can be cached per block.' },
      { q: 'How does a CDN help against DDoS?', hint: 'Anycast spreads the attack over many locations, the edge absorbs cached traffic, and rate limits and filters stop requests before they reach the origin.' },
      { q: 'Dynamic pages cannot be cached. Does a CDN still help?', hint: 'Yes: TLS ends nearby, connections to the origin are kept open and reused, and the route across the provider network is often better.' },
    ],
    quiz: { q: 'Which change raises the hit rate of static files the most?', options: ['Including all cookies in the cache key', 'Versioned file names with a long expiry', 'A shorter expiry', 'More origin servers'], answer: 1, why: 'The name changes with the content, so copies can be kept for a year without ever being wrong.' },
    canvas: { needs: [['dns', 'Sends visitors to a near location'], ['cdn', 'Edge caches'], ['cache', 'Shield and memory cache'], ['lb', 'Picks the server by URL'], ['blob', 'Origin content']], good: ['client', 'app', 'queue', 'stream', 'monitor', 'ratelimit', 'gateway', 'batch', 'coord', 'replica'] },
    related: [['playbook', 'cdn', 'CDN'], ['playbook', 'cache-invalidation', 'Cache invalidation'], ['playbook', 'http-caching', 'HTTP caching + ETags'], ['playbook', 'dns', 'DNS & GeoDNS'], ['playbook', 'cache-stampede', 'Cache stampede']],
  },

  {
    id: 'ad-serving', cat: 'money', icon: '📣', title: 'Ad serving system', tagline: 'Pick one advertisement in under 100 milliseconds, and never overspend a budget.',
    freq: 'Common', level: 'Senior', minutes: 45,
    prompt: 'Design the system that chooses which advertisement to show when a page or search is opened. Advertisers set targets, bids and daily budgets. The answer must come within 100 milliseconds, and spending must stay within budget.',
    req: {
      functional: ['Create campaigns with targets, bids and budgets', 'Choose ads for a request', 'Count views and clicks for billing', 'Do not show the same ad too often to one person'],
      nonfunctional: ['Under 100 ms, better 50 ms', 'Very high availability: an empty slot is lost money', 'Overspending only by a tiny amount', 'Counts that can be checked'],
      out: ['Detailed fraud detection', 'Buying ads in outside exchanges', 'The mathematics of the models'],
    },
    estimate: {
      assume: ['10B ad requests per day, peak 2×', '1M active ads', 'Targeting leaves about 5,000 candidates, of which 200 are scored', '2% of requests give a click or other event worth counting'],
      rows: [
        ['Requests', '~116K/s average, ~230K/s peak', '10B ÷ 86,400'],
        ['Scores', '~23M/s average', '116K × 200'],
        ['Views to count', '10B per day', 'one event per shown ad'],
        ['Clicks', '~200M per day', '2% of 10B'],
      ],
      takeaway: 'A **funnel** like recommendations: 1M → 5,000 → 200 → 1. What is special is money: the **budget** of each campaign is a shared counter that hundreds of servers change at once.',
    },
    api: [
      { m: 'POST', p: '/v1/ads/request', d: '`{ slot, context, userId? }` → the winning ad with tracking links.' },
      { m: 'GET', p: '/v1/e/view?token=', d: 'The view report. The token is signed and works once.' },
      { m: 'PUT', p: '/v1/campaigns/{id}', d: 'Targets, bid, daily budget, frequency limit.' },
    ],
    data: [
      { name: 'campaigns', store: 'Relational DB', fields: 'id, advertiser, bid, budget, targets, status', why: 'The source of truth for money.' },
      { name: 'ad index', store: 'In memory of the ad servers', fields: 'target value → ad ids', why: 'An inverted index: “country=IN, topic=cricket” gives candidates at once.' },
      { name: 'budget left', store: 'Fast KV store', fields: 'campaign → remaining today', why: 'Changed constantly; corrected by the event pipeline.' },
      { name: 'events', store: 'Stream → warehouse', fields: 'auction id, ad, price, view/click, time', why: 'Billing is calculated from here.' },
    ],
    arch: {
      intro: 'Ad servers hold a fresh **index in memory**, find candidates, ask a model for the chance of a click, run the auction and answer. Views and clicks flow into a stream that updates spending within seconds.',
      tiers: [
        { n: 'Callers', nodes: [['page', 'Web page or app']] },
        { n: 'Serving', nodes: [['srv', 'Ad server', 'index in memory'], ['model', 'Click model'], ['freq', 'Frequency + budget store']] },
        { n: 'Events', nodes: [['col', 'Event collector'], ['bus', 'Stream'], ['agg', 'Aggregator', 'dedupe, spend']] },
        { n: 'Management', nodes: [['ui', 'Advertiser console'], ['db', 'Campaigns'], ['bld', 'Index builder'], ['lake', 'Warehouse + billing']] },
      ],
      paths: [
        { name: 'Choose an ad', steps: [
          { nodes: ['page', 'srv'], text: 'Request with the slot and the context.' },
          { nodes: ['srv', 'freq'], text: 'Find matching ads in the index; drop those without budget or already seen too often.' },
          { nodes: ['srv', 'model'], text: 'Predict the chance of a click for the best 200.' },
          { nodes: ['srv', 'page'], text: 'Rank by `bid × predicted click rate`, set the price, answer with a signed token.' },
        ] },
        { name: 'Count', steps: [
          { nodes: ['page', 'col', 'bus'], text: 'The view or click is reported. Answer at once, process later.' },
          { nodes: ['bus', 'agg', 'freq'], text: 'Remove duplicates, lower the remaining budget, raise the frequency counter.' },
          { nodes: ['bus', 'lake'], text: 'Raw events are kept; the bill is calculated from them.' },
        ] },
        { name: 'Change a campaign', steps: [
          { nodes: ['ui', 'db', 'bld', 'srv'], text: 'The builder sends changes to all ad servers within seconds. Pausing is the most urgent change.' },
        ] },
      ],
    },
    deep: [
      { t: 'The auction', body: ['Ads compete by expected value: the bid per click times the predicted chance of a click (eCPM when counted per 1,000 views). So a cheaper but relevant ad can beat an expensive boring one. In a **second-price** auction the winner pays just enough to beat the next one; in a **first-price** auction they pay their bid. Search advertising traditionally uses a generalised second price; many display exchanges moved to first price.'] },
      { t: 'Budgets with many servers', body: [], options: [
        ['Check a central counter each time', 'Exact', 'One hot key at 200K requests per second'],
        ['Give each server a share of the budget', 'Fast, hardly any coordination', 'Shares must be moved when traffic is uneven'],
        ['Count afterwards from events', 'Simple', 'Overspends while the pipeline is behind'],
      ], pick: 'Shares in chunks, refilled from a central store, and corrected by the event stream. Accept a small overspend and do not bill the part above the budget.' },
      { t: 'Pacing', body: ['Without control a daily budget is spent in the first hour. **Pacing** spreads it: compare the spending so far with the expected curve of the day and join only a part of the auctions when ahead.'] },
      { t: 'Counting fairly', body: ['Browsers retry, people double-click and bots click on purpose. Each shown ad gets a signed id that counts once, clicks far too fast after the view are ignored, and suspicious traffic is filtered before billing. Keep raw events so bills can be recalculated (see the ad click aggregator).'] },
    ],
    failures: [
      ['The model is slow', 'The slot stays empty', 'Time limit; rank by past click rate instead'],
      ['The budget store fails', 'Risk of overspending', 'Servers use only their remaining share, then skip the campaign'],
      ['The event pipeline is behind', 'Spending is unknown', 'Slow down campaigns close to their limit'],
      ['A bad ad is live', 'Brand damage', 'Block list that reaches all servers within seconds'],
    ],
    tradeoffs: [
      ['Index in memory', 'Query a database per request', 'Milliseconds matter'],
      ['Small overspend', 'Exact central counter', 'Speed and availability are worth a few cents'],
      ['Bid × click chance', 'Highest bid wins', 'Better for people and earns more'],
      ['Events as truth', 'Counters as truth', 'Bills can be checked and repeated'],
    ],
    evolve: [
      ['Start', 'Fixed rules, a few hundred campaigns, one database.'],
      ['Growth', 'In-memory index, click model, event stream, pacing.'],
      ['Scale', 'Budget shares across regions, feature store, fraud filtering, outside bidders with strict time limits.'],
    ],
    answer: [
      'An ad request is a **funnel** under a 100 ms limit. An index in memory turns the targets of the request into candidates, I drop ads without budget or shown too often, a model predicts the click rate of the best ones, and the auction ranks by **bid × click rate**.',
      'The special problem is money. A central counter would be a hot key, so each server spends a **share** of each budget and the event stream corrects it. **Pacing** spreads the budget over the day.',
      'Views and clicks carry a signed one-time id, go into a stream, are de-duplicated and kept raw, and **billing is calculated from the events**, not from the live counters. If the model or a store is slow, a simpler ranking still fills the slot.',
    ],
    mistakes: ['Querying the database for every ad request', 'A single counter per campaign', 'Billing from live counters', 'No pacing', 'Counting a repeated view twice'],
    followups: [
      { q: 'How do you treat new ads without click data?', hint: 'Start with an estimate from similar ads and give a small share of traffic to learn, then trust its own numbers.' },
      { q: 'How do you limit how often a person sees an ad?', hint: 'A counter per (user, campaign, day) in a KV store with expiry, or a small structure on the device. Slight mistakes are acceptable.' },
      { q: 'What if a person does not allow tracking?', hint: 'Target by the context of the page only, and do not build a profile. The system must work without a user id.' },
      { q: 'How would you test a new click model?', hint: 'Offline on past data, then an A/B test on a small share of traffic, watching revenue, click rate, complaints and latency.' },
    ],
    quiz: { q: 'Two ads: A bids 2.00 per click with a 1% click chance, B bids 1.00 with a 3% chance. Which ranks higher?', options: ['A, it bids more', 'B, its expected value of 0.03 beats 0.02', 'Both are equal', 'Neither'], answer: 1, why: 'Expected value per view: A = 2.00 × 0.01 = 0.02, B = 1.00 × 0.03 = 0.03.' },
    canvas: { needs: [['app', 'Ad servers with the index'], ['cache', 'Budgets and frequency'], ['stream', 'Views and clicks'], ['worker', 'Aggregation and index building'], ['sqldb', 'Campaigns'], ['batch', 'Billing and training']], good: ['client', 'lb', 'gateway', 'cdn', 'nosql', 'blob', 'monitor', 'ratelimit', 'search', 'replica', 'shard'] },
    related: [['problems', 'ad-click-aggregation', 'Design ad click aggregation'], ['problems', 'recommendation-engine', 'Design a recommendation engine'], ['playbook', 'ml-serving', 'ML serving'], ['playbook', 'rate-limiting', 'Rate limiting']],
  },

  {
    id: 'live-comments', cat: 'surge', icon: '📺', title: 'Live comments (Twitch / YouTube Live)', tagline: 'One stream, a million viewers, and nobody can read it all.',
    freq: 'Common', level: 'SDE-2 to Senior', minutes: 40,
    prompt: 'Design the comment stream next to a live video. Viewers post comments and reactions, and everyone watching sees new ones within a second or two. Some streams have millions of viewers.',
    req: {
      functional: ['Post a comment or reaction', 'See new comments live', 'Recent history when joining', 'Moderation: delete, slow mode, block'],
      nonfunctional: ['Comments visible within 2 s', 'Survives sudden waves', 'A little loss of display is acceptable, loss of moderation actions is not', 'Order only roughly by time'],
      out: ['The video itself', 'Private chats', 'Payments for highlighted comments'],
    },
    estimate: {
      assume: ['One huge stream with 1M viewers', '2,000 comments per second are posted in it', 'A screen can usefully show about 10 per second', 'A connection server holds 50,000 busy connections'],
      rows: [
        ['Naive deliveries', '2 billion/s', '2,000 × 1M viewers: impossible'],
        ['Showing at most 10/s', '10M comment deliveries/s', '10 × 1M'],
        ['Sent in one batch per second', '1M messages/s', 'one message per viewer and second'],
        ['Connection servers', '~20', '1M ÷ 50K'],
      ],
      takeaway: 'Nobody can read 2,000 comments per second, so **do not send them all**. Sampling and batching turn an impossible number into an ordinary one.',
    },
    api: [
      { m: 'GET', p: '/v1/streams/{id}/live', d: 'Server-sent events: one batch per second.' },
      { m: 'POST', p: '/v1/streams/{id}/comments', d: '`{ text, clientId }`, rate limited.' },
      { m: 'GET', p: '/v1/streams/{id}/recent', d: 'The last 100, served from a cache.' },
    ],
    data: [
      { name: 'comments', store: 'Wide-column store', fields: '(stream_id, minute), time, id, user, text', why: 'Written constantly, read for replay. The minute in the key avoids one giant partition.' },
      { name: 'recent window', store: 'Redis list per stream', fields: 'last 100 comments', why: 'What a new viewer sees.' },
      { name: 'counters', store: 'Redis', fields: 'reactions per stream', why: 'Reactions are added up, not sent one by one.' },
    ],
    arch: {
      intro: 'Posting goes through a small write path with checks. A **pub/sub** layer brings each comment to every connection server that has viewers of that stream, and each server batches for its own viewers.',
      tiers: [
        { n: 'Viewers', nodes: [['v', 'Apps and browsers']] },
        { n: 'Write path', nodes: [['api', 'Comment service'], ['mod', 'Moderation', 'rules, model']] },
        { n: 'Fan-out', nodes: [['bus', 'Pub/Sub', 'topic per stream'], ['conn', 'Connection servers', 'batch per second']] },
        { n: 'Data', nodes: [['db', 'All comments'], ['redis', 'Recent + counters']] },
      ],
      paths: [
        { name: 'Post', steps: [
          { nodes: ['v', 'api', 'mod'], text: 'Check the limit per person, slow mode and the content.' },
          { nodes: ['api', 'db', 'redis'], text: 'Save and add to the recent window.' },
          { nodes: ['api', 'bus'], text: 'Publish once, whatever the number of viewers.' },
        ] },
        { name: 'Deliver', steps: [
          { nodes: ['bus', 'conn'], text: 'Each connection server with viewers gets every comment once.' },
          { nodes: ['conn', 'v'], text: 'Once per second it sends a batch of at most N comments plus the reaction totals. The bytes are the same for everyone, so they are prepared once.' },
        ] },
        { name: 'Join', steps: [
          { nodes: ['v', 'api', 'redis'], text: 'Load the recent window, then open the live connection.' },
        ] },
      ],
    },
    deep: [
      { t: 'Fan-out in two levels', body: ['The publisher sends one message; the pub/sub copies it to 20 servers; each server copies it to its 50,000 connections. No single machine does a million sends. For very many servers add another level.'] },
      { t: 'What to drop', body: ['Keep comments from the streamer, moderators and people you follow, then sample the rest. Different viewers may see different comments, and that is fine. Always show a person their **own** comment at once, directly in their app.'] },
      { t: 'SSE or WebSocket', body: [], options: [
        ['Server-sent events', 'Plain HTTP, reconnects by itself', 'One direction only; posting uses normal requests'],
        ['WebSocket', 'Both directions', 'More to handle in proxies and on reconnects'],
        ['Polling every few seconds from a CDN', 'Scales extremely well, very simple', 'A few seconds of delay'],
      ], pick: 'SSE for viewers. For the very largest streams, a small file per second from the CDN is a good fallback.' },
      { t: 'Moderation', body: ['A deletion is an event with priority that is never sampled away, and the app removes the comment from the screen. Automatic checks run before publishing but with a strict time limit; doubtful comments can be shown only to their author until a person decides.'] },
    ],
    failures: [
      ['A connection server dies', 'Viewers reconnect together', 'Random delay; the recent window fills the gap'],
      ['Pub/sub is overloaded', 'Comments are late', 'Drop the oldest, keep the newest; live data loses value quickly'],
      ['A spam wave', 'Flood of junk', 'Slow mode, followers-only, per-account and per-address limits'],
      ['The stream becomes huge in minutes', 'Servers fill up', 'Scale connection servers ahead for announced events'],
    ],
    tradeoffs: [
      ['Sample and batch', 'Send everything', 'People cannot read more, and it costs 200× less'],
      ['Rough order by time', 'Exact order', 'Nobody notices a swap within a second'],
      ['SSE', 'WebSocket', 'Simpler for mostly one direction'],
      ['Drop when behind', 'Queue everything', 'Old live comments are useless'],
    ],
    evolve: [
      ['Start', 'One server with SSE and an in-memory list.'],
      ['Growth', 'Pub/sub and several connection servers, moderation rules.'],
      ['Scale', 'Batching and sampling, separate handling of hot streams, CDN fallback, regions.'],
    ],
    answer: [
      'The trap is fan-out: 2,000 comments per second to a million viewers would be 2 billion deliveries. Nobody can read that, so I **sample** to about 10 per second and send **one batch per second**, which is a million messages per second over about 20 connection servers.',
      'Posting goes through rate limits and moderation, is saved, and is published once to a **topic per stream**. Every connection server with viewers gets it once and sends a prepared batch to all of its connections over server-sent events.',
      'New viewers load the last 100 from a cache. Deletions are never dropped, own comments appear immediately, and when the system is behind it drops old comments instead of queueing them.',
    ],
    mistakes: ['Sending every comment to every viewer', 'Writing to each viewer’s own queue', 'One database partition for a whole stream', 'Sampling away moderation events', 'Asking the database for new comments once a second per viewer'],
    followups: [
      { q: 'How do you replay comments with the recorded video?', hint: 'Store each with the time position in the stream and load them in windows as the video plays.' },
      { q: 'How do you count viewers?', hint: 'Each connection server reports its count every few seconds; add them. Unique viewers are estimated with HyperLogLog.' },
      { q: 'How do reactions such as hearts work?', hint: 'Count them on the connection server for one second, add them up and send only totals.' },
      { q: 'How is this different from a group chat?', hint: 'A chat must deliver every message to every member and keep unread state. Live comments may drop, have no per-person state and have far larger audiences.' },
    ],
    quiz: { q: 'Why can a live comment system drop some comments from the screen?', options: ['To save the database', 'A person cannot read thousands per second anyway, and fan-out cost falls enormously', 'Because order matters most', 'Because SSE requires it'], answer: 1, why: 'All comments are still stored. Only what is displayed is sampled.' },
    canvas: { needs: [['app', 'Comment service'], ['ws', 'Connections with viewers'], ['queue', 'Pub/sub per stream'], ['cache', 'Recent window and counters'], ['nosql', 'All comments'], ['ratelimit', 'Spam limits']], good: ['client', 'lb', 'gateway', 'cdn', 'worker', 'stream', 'monitor', 'shard', 'replica', 'search'] },
    related: [['problems', 'live-scores', 'Design live scores'], ['systems', 'discord', 'Case study: Discord'], ['playbook', 'pub-sub', 'Publish-subscribe'], ['playbook', 'backpressure', 'Backpressure & load shedding']],
  },
];
