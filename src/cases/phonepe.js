/* PhonePe / UPI case study chapters (see src/components/CaseChapters.jsx for the shape). */
const BASE = { tps: 3000, edge: 30, pay: 60, risk: 20, store: 60, bus: 10, notify: 30, recon: 20 };

export const PHONEPE = {
  key: 'pp',
  accent: '#7b4dff',
  playgroundId: 'pp-playground',

  problem: {
    title: 'Move money between banks in seconds, and never lose or double it',
    intro: 'A payment app is trusted with other people\'s money. Slow is annoying. Wrong is unacceptable. So the real challenge is correctness when networks, banks and phones all misbehave.',
    promises: [
      { icon: '⚡', t: 'Done in seconds', d: 'A payment should finish while the person is still standing at the counter.' },
      { icon: '🎯', t: 'Exactly once', d: 'A tap that is retried must never charge twice, and a charge must never vanish.' },
      { icon: '🧾', t: 'Always explainable', d: 'Every rupee needs a record that can be reconciled against the banks.' },
      { icon: '🛡️', t: 'Safe from fraud', d: 'Risky payments are checked in real time, without slowing the honest ones.' },
    ],
    numbers: [
      { big: '400 / s', label: 'payments per second in the default model', level: 'model' },
      { big: '15 s', label: 'time the network allows for a payment request in the simulator', level: 'model' },
      { big: '6', label: 'store writes per payment in the model', level: 'model' },
      { big: 'Billions', label: 'of UPI payments every month across India', level: 'reported' },
    ],
    note: 'The numbers that matter most are the slowest bank and the retry rate. The simulator makes both adjustable.',
  },

  story: [
    { icon: '📱', title: 'App talks to one bank', load: 'Thousands of payments', level: 'general', broke: 'A single synchronous call from the app to one bank is simple, but any slowness or crash shows straight to the user.', fix: 'Nothing yet. Keep the first version simple.', cost: 'No retry safety, and tied to one bank.' },
    { icon: '🔀', title: 'Go through a shared switch', load: 'Millions', level: 'reported', broke: 'Every app integrating with every bank does not scale, and it cannot guarantee that money moves consistently.', fix: 'UPI uses a central switch run by NPCI. A payment app (through a partner bank) sends the request to the switch, which debits the payer\'s bank and credits the payee\'s.', cost: 'You depend on a partner bank and on the switch, and you must follow their rules and time limits.' },
    { icon: '🔁', title: 'Make retries safe', load: 'Tens of millions', level: 'general', broke: 'Phones lose signal mid-payment. The user taps again, and the system cannot tell a retry from a new payment.', fix: 'Give each payment a unique key and refuse to execute the same key twice. A retry returns the original result.', cost: 'You must store and check keys on every payment, and keep them long enough.' },
    { icon: '⏳', title: 'Handle the "pending" payment', load: 'Hundreds of millions', level: 'general', broke: 'Sometimes a bank does not answer in time. The money may or may not have moved.', fix: 'Mark the payment pending, ask the switch for its final status, and reconcile later. Never guess.', cost: 'A status-check service, and a UI that explains "we are checking" without alarming people.' },
    { icon: '🚦', title: 'Protect against slow banks and festival peaks', load: 'Billions', level: 'general', broke: 'One slow bank ties up your workers waiting for replies. A festival or a cricket final multiplies traffic in minutes.', fix: 'Per-bank circuit breakers fail fast on a sick bank, queues absorb bursts, and capacity is added ahead of known peaks.', cost: 'Some payments are declined fast on purpose, and you must plan capacity for events.' },
  ],

  choices: [
    { icon: '🔑', need: 'Safe retries', pick: 'Idempotency keys on every payment', why: 'A repeated request with the same key returns the first result instead of moving money twice.', instead: ['Hope users do not tap twice', 'Dedupe later in reports'], trade: 'A key store on the critical path.', level: 'general' },
    { icon: '🧯', need: 'A slow or failing bank', pick: 'A circuit breaker per bank', why: 'When one bank is slow, stop sending it work and fail fast, so the other banks keep flowing.', instead: ['Wait for every reply', 'Retry harder'], trade: 'Some payments to that bank are declined while it is open.', level: 'general' },
    { icon: '🗃️', need: 'Money records', pick: 'A transactional database with a clear state machine', why: 'Each payment moves through states (created, pending, success, failed) with strict rules, inside a database transaction.', instead: ['Eventually consistent store for balances', 'Free-form status fields'], trade: 'Harder to scale writes, so you shard and queue.', level: 'general' },
    { icon: '📡', need: 'Everything that happens after a payment', pick: 'An event bus', why: 'Notifications, rewards, analytics and ledgers react to a payment event without slowing the payment.', instead: ['Call every service inline', 'Nightly batch only'], trade: 'Consumers must tolerate duplicates and order changes.', level: 'general' },
    { icon: '🔍', need: 'Fraud and risk', pick: 'Real-time risk scoring before the payment is sent', why: 'Cheap rules and models decide in milliseconds whether to allow, challenge or block.', instead: ['Review after the fact', 'No automated checks'], trade: 'An extra hop that must be fast and always available.', level: 'general' },
    { icon: '📊', need: 'Matching against banks', pick: 'Reconciliation jobs', why: 'Compare your records with the switch and banks, find mismatches, and settle them.', instead: ['Trust your own records', 'Manual spreadsheet checks'], trade: 'More systems, and a team that investigates the mismatches.', level: 'general' },
  ],

  stores: [
    { data: 'Payments and their state', store: 'Sharded relational database', why: 'Needs transactions and strict state changes. Shard by user or payment id to spread writes.', level: 'general' },
    { data: 'Idempotency keys', store: 'Fast key-value store with expiry', why: 'Checked on every request, small, and only needs to live for a while.', level: 'general' },
    { data: 'Events (payment succeeded, failed, pending)', store: 'Event log / message bus', why: 'Many consumers read the same events at their own pace.', level: 'general' },
    { data: 'Transaction history shown in the app', store: 'Read-optimised store or cache', why: 'Read far more than it is written, so keep it off the transactional database.', level: 'general' },
    { data: 'Reconciliation files and audit trail', store: 'Object storage and a data warehouse', why: 'Large, append-only, queried by analysts and auditors.', level: 'general' },
  ],

  drills: [
    { id: 'slowbank', icon: '🐢', title: 'One bank gets slow', story: 'A fifth of payments go to a bank that takes 25 seconds to answer.', watch: 'Workers sit waiting, latency rises and a share of payments end up "pending".', set: { ...BASE, slowShare: 20, slowSecs: 25 }, lesson: 'A slow dependency is worse than a dead one: it ties up your capacity while you wait.', fix: { label: 'Turn on the circuit breaker', set: { ...BASE, slowShare: 20, slowSecs: 25, breaker: true }, lesson: 'Failing fast on the sick bank protects every other payment. The affected ones are declined or checked later.' } },
    { id: 'retry', icon: '🌪️', title: 'The retry storm', story: 'A glitch makes 40% of users tap again. There are no idempotency keys.', watch: 'Duplicate payments appear and the status goes red.', set: { ...BASE, retryPct: 40, idem: false }, lesson: 'Without keys, every retry is a brand new payment, which is exactly how people are charged twice.', fix: { label: 'Enable idempotency keys', set: { ...BASE, retryPct: 40, idem: true }, lesson: 'With keys, the system recognises the retry and returns the first result. No duplicate, no extra work.' } },
    { id: 'festival', icon: '🪔', title: 'Festival peak', story: 'Traffic jumps to 50,000 payments a second while the tiers are sized for normal days.', watch: 'The API edge saturates first and most payments fail.', set: { ...BASE, tps: 50_000 }, lesson: 'Peaks are known in advance, so the lesson is to provision before the event, not during.', fix: { label: 'Scale every tier', set: { tps: 50_000, edge: 200, pay: 300, risk: 100, store: 300, bus: 60, notify: 200, recon: 200 }, lesson: 'Every tier in the path has to scale together. One small tier sets the ceiling for everyone.' } },
    { id: 'risk', icon: '🕵️', title: 'Fraud scoring starves', story: 'The risk service is down to a single instance during busy hours.', watch: 'Every payment waits in the queue in front of risk scoring.', set: { ...BASE, risk: 1 }, lesson: 'A check that every payment must pass through becomes the bottleneck for all of them.', fix: { label: 'Scale the risk tier', set: BASE, lesson: 'Keep inline checks fast and horizontally scalable, and move slow analysis out of the payment path.' } },
  ],

  failures: [
    { part: 'The payer\'s bank is slow', see: '"Payment pending" for a few seconds', guard: 'Circuit breaker per bank and fast timeouts', back: 'Status check against the switch, then success or auto-refund.' },
    { part: 'The user\'s phone loses signal', see: 'A spinner, then the right result when it returns', guard: 'Idempotency keys and push of the final state', back: 'The app fetches the true state when it reconnects.' },
    { part: 'A service crashes mid-payment', see: 'Nothing, or a short delay', guard: 'State machine with durable states and retries', back: 'The payment resumes from its last recorded state.' },
    { part: 'Debit happened but credit did not', see: 'Money appears to have left the account', guard: 'Reconciliation and a fixed reversal window', back: 'Automatic reversal when the switch confirms the failure.' },
    { part: 'The partner bank is unavailable', see: 'Payments fail to start for some users', guard: 'More than one partner bank and a fast switch-over', back: 'Traffic moves to the other partner.' },
  ],

  incident: {
    title: 'The March 2020 partner-bank restriction',
    story: 'When the bank that sponsored PhonePe\'s UPI access was placed under a regulatory moratorium in March 2020, many UPI payments through the app failed for a day or more, until traffic was moved to other partner banks. The episode was widely reported at the time.',
    lesson: 'A single partner is a single point of failure, however well your own code is written. Multiple sponsor banks, rehearsed so the switch-over is quick, are part of the architecture.',
  },

  cost: {
    intro: 'The cost of a payment is mostly the many small things around it: checks, writes, notifications and reconciliation.',
    levers: [
      { icon: '🔑', t: 'Stop duplicate work', d: 'Idempotency keys stop retries from becoming new payments, so you do not pay for them in fraud checks, writes and notifications.', saves: 'A large share of wasted work during storms.', trade: 'A key store to run.' },
      { icon: '📲', t: 'Push state to the app', d: 'Send the result to the app instead of letting it poll repeatedly.', saves: 'Read traffic on the edge.', trade: 'A push channel and fallback polling.' },
      { icon: '🧯', t: 'Fail fast on sick banks', d: 'Stop holding workers for 25-second waits.', saves: 'Workers, since each wait costs capacity.', trade: 'Some payments are declined quickly.' },
      { icon: '📅', t: 'Provision for known peaks', d: 'Add capacity for festivals and big matches, and release it afterwards.', saves: 'Constant over-provisioning.', trade: 'Needs forecasting and rehearsal.' },
      { icon: '📚', t: 'Keep history off the hot database', d: 'Serve transaction history from a read store or cache.', saves: 'Expensive transactional capacity.', trade: 'Slightly stale history.' },
      { icon: '🧮', t: 'Automate reconciliation', d: 'Match files from banks automatically and raise only the exceptions.', saves: 'Human review time.', trade: 'Rules to maintain.' },
    ],
    note: 'Try the retry-storm drill: switching idempotency on removes duplicates and also load.',
  },

  design: [
    { t: 'Clarify what must be true', d: 'Pay by UPI id or QR, show success or failure, never double charge, keep a history, support refunds. Decide what is out of scope (lending, rewards).' },
    { t: 'Estimate the load', d: 'Payments per second at peak, multiplied by the reads per payment (status polls, history). Reads often outnumber writes.' },
    { t: 'Draw the money path', d: 'App, your servers, partner bank, the switch, the payer\'s bank, the payee\'s bank, and back. Mark every timeout.' },
    { t: 'Make it safe to retry', d: 'Idempotency keys, a payment state machine, and a clear rule for the pending state. This is the heart of the interview.' },
    { t: 'Add risk, events and reconciliation', d: 'Inline fraud checks, an event bus for everything that happens afterwards, and nightly matching against the banks.' },
    { t: 'Plan for failure and peaks', d: 'Slow banks, retry storms, festival traffic, partner-bank outages. Say what the user sees in each.' },
  ],

  sourcesNote: 'These chapters summarise public knowledge from memory and were not re-verified against the originals. Check the primary sources before quoting a figure or a date.',
  sources: [
    { name: 'NPCI: Unified Payments Interface', url: 'https://www.npci.org.in/' },
    { name: 'PhonePe engineering and press pages', url: 'https://www.phonepe.com/' },
  ],
};
