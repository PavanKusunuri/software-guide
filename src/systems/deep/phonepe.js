export default {
  reqs: {
    fn: [
      '**Send money** to a person or merchant using their UPI ID, phone number or QR code.',
      '**Request money** (a “collect” request) and approve incoming requests.',
      '**Show an accurate status** (success, failed, pending) and history.',
      '**Refund and reverse** failed or disputed payments.',
    ],
    nfn: [
      '**Never debit twice, never lose money**: correctness beats speed.',
      '**Consistent records**: the app, the bank and the ledger must eventually agree.',
      '**Survive partial failure**: banks go down, networks time out, servers restart.',
      '**Very high peak load** around festivals and sales.',
    ],
    est: {
      title: 'Payment throughput (worked example)',
      note: 'Assumptions are invented for practice. They are not PhonePe figures.',
      rows: [
        ['Payments per day', '100 million', 'Assumption.'],
        ['Average rate', '100M ÷ 86,400 ≈ 1,160 per second', 'Averages hide the peaks.'],
        ['Festival peak (5× average)', '≈ 5,800 per second', 'Assumption. Plan capacity for the peak.'],
        ['Ledger rows per payment', '~4 (debit, credit, fee, state change)', 'Assumption.'],
        ['Ledger writes at average', '≈ 4,600 per second', 'Every one must be durable and consistent.'],
        ['Share that end up “pending”', 'small, but millions per year', 'Even 0.1% of 100M is 100,000 payments a day needing follow-up.'],
        ['Cost of one wrong debit', 'a real person’s money', 'This is why the design favours **safe and slower** over **fast and wrong**.'],
      ],
    },
  },

  components: [
    { icon: '📱', n: 'Mobile app', what: 'Where the user enters the payee and amount and authorises with their UPI PIN.', why: 'It is the user’s only view of what happened, so it must be honest about uncertainty (“pending”).', build: 'Generate a **unique request ID** (idempotency key) for each payment attempt on the client. On a timeout, **do not blindly retry with a new ID**; retry with the same one or ask for status. Reports of how UPI works say the PIN is entered on the device and is encrypted there, so only the user’s own bank can check it.', scale: 'Handle flaky networks: show a clear pending state, then poll or receive a push when the result is known.' },
    { icon: '🚪', n: 'API gateway and authentication', what: 'The entry point: verifies the user, the device and the request signature, and applies rate limits.', why: 'Payments are a prime target for fraud. Reject bad requests as early as possible.', build: 'Bind the account to the device and SIM, authenticate each request, and limit attempts per user and per device. Keep the gateway stateless.', scale: 'Throttle abusive clients without blocking legitimate bursts, such as a shop doing many payments.' },
    { icon: '🗝️', n: 'Idempotency store', what: 'A table of “request ID → outcome” that lets the system recognise a repeated request.', why: 'Networks retry. Without it a retry would create a second payment.', build: 'On each request, **insert** the idempotency key with a unique constraint. If the insert succeeds, you own this request and proceed. If it already exists, return the **stored result** (or “still in progress”) and do nothing else. Store the key with the request’s fingerprint so a reused key with different data is rejected.', scale: 'Keep keys for long enough to cover all realistic retries (hours to days). Use the same database transaction as the payment record where possible.' },
    { icon: '🎼', n: 'Payment orchestrator', what: 'The service that drives a payment through its steps and owns its **state machine**.', why: 'A payment is a multi-step process spanning your system, a gateway and several banks. Someone must remember where each one is.', build: 'Persist each state before and after every external call: `INITIATED → SENT_TO_NETWORK → SUCCESS | FAILED | UNKNOWN`. Make every step safe to retry. Never hold a database transaction open across a network call to a bank.', scale: 'Run many instances; state lives in the database, not in memory, so any instance can resume any payment.' },
    { icon: '📒', n: 'Ledger (double-entry)', what: 'The permanent record of money movements: every movement is **two equal and opposite entries**.', why: 'It makes mistakes visible: the total of all entries must always be zero.', build: 'Append-only `ledger_entries(account, amount, payment_id, direction)`. Write the debit and credit entries in **one ACID transaction** so you can never have one without the other. Never update or delete rows; correct errors with new reversing entries.', scale: 'Shard by account, but keep the two sides of a transfer consistent: that is the hard part. Reconcile balances against the sum of entries regularly.' },
    { icon: '🔌', n: 'Network gateway (UPI adapter)', what: 'Translates your internal payment request into the messages the UPI network expects, and back.', why: 'In the UPI model, a central **switch run by NPCI** sits between the payer’s app and bank and the payee’s app and bank. Your system talks to it through a regulated interface.', build: 'Isolate all protocol details in one adapter. Sign and encrypt messages as required. Map every network response code to your internal states, including the ambiguous ones.', scale: 'Treat it as an unreliable remote dependency: timeouts, retries and circuit breakers.' },
    { icon: '🏦', n: 'Bank connectors', what: 'The links to individual banks, each with different speed, hours and failure patterns.', why: 'Some banks are slower or less reliable than others, and a bad one must not drag the rest down.', build: 'One connector per bank with its own **timeout, circuit breaker and rate limit** (a bulkhead). Track success rate per bank and show users a clear message when a particular bank is struggling.', scale: 'When a bank is down, **fail fast** for new payments to it rather than queueing thousands of doomed requests.' },
    { icon: '🔍', n: 'Status inquiry and reconciliation', what: 'Jobs that resolve payments of unknown outcome and compare your records with the network’s and banks’.', why: 'A timeout does not mean failure. The money might have moved even though you never saw the reply.', build: 'For each `UNKNOWN` payment, repeatedly **ask the network for the status** with backoff until a final answer arrives. Daily, compare your ledger against settlement files from the network and flag differences for resolution.', scale: 'Reconciliation is not optional. It is how the system **eventually** becomes correct despite lost messages.' },
    { icon: '📤', n: 'Outbox and event bus', what: 'A reliable way to publish “payment succeeded” events to other systems.', why: 'If you update the database and then fail before sending the event, notifications and rewards never happen.', build: 'Write the event to an **outbox table in the same transaction** as the payment update. A separate publisher reads the outbox and sends to a message queue, retrying until acknowledged. Consumers must be idempotent.', scale: 'Events can arrive twice or late; design consumers around that.' },
    { icon: '🕵️', n: 'Risk and fraud engine', what: 'Scores each payment for suspicious patterns and may block, challenge or allow it.', why: 'Instant, irreversible payments are attractive to fraudsters.', build: 'Run fast rule checks (velocity, new device, odd amount) inline within a tight time budget, with heavier models offline.', scale: 'If it is slow or fails, decide in advance whether to fail open or closed, per risk level.' },
    { icon: '🔔', n: 'Notifications', what: 'SMS, push and in-app messages telling the user the outcome.', why: 'Users need confirmation, especially for pending outcomes.', build: 'Driven by events from the outbox. Include the transaction reference and never include sensitive data.', scale: 'Rate limit and de-duplicate so a retry does not send three messages.' },
    { icon: '💸', n: 'Settlement and payouts', what: 'Moving the net money between banks (and out to merchants) on a schedule.', why: 'Money in the ledger is a promise until the banks actually settle.', build: 'Batch transactions, compute net positions, create payout instructions, then reconcile the result.', scale: 'Make every payout idempotent and auditable.' },
  ],

  concepts: [
    { t: 'The four-party UPI model', body: 'A payment involves the **payer’s app** (a payment service provider) and **payer’s bank**, the **payee’s app** and **payee’s bank**, with a central **switch (NPCI)** between them that routes messages and settles. Reports on the flow say the switch resolves the payee’s UPI address to an account, then the payer’s bank debits and the payee’s bank credits. Your app is one participant, not the whole system.' },
    { t: 'Idempotency', body: 'An operation is **idempotent** if doing it twice has the same effect as doing it once. Attach a unique key to each payment attempt. The server remembers the outcome per key. A retry with the same key returns the saved outcome rather than moving money again. This is the single most important idea in payments.' },
    { t: '“Exactly once” is really at-least-once plus idempotency', body: 'You cannot guarantee a message arrives exactly once over an unreliable network. You can guarantee it arrives **at least once** (by retrying), and make repeats harmless (idempotency). Together they behave as exactly once.' },
    { t: 'Payment state machine', body: 'List every state and every legal transition: `INITIATED`, `PENDING`, `SUCCESS`, `FAILED`, `REVERSED`. Add an explicit `UNKNOWN` for “we asked and did not get a clear answer”. Refuse impossible transitions (for example `FAILED → SUCCESS` without a verified reason).' },
    { t: 'Timeout does not mean failure', body: 'If the call to the bank times out, three things are possible: it never arrived, it was processed but the reply was lost, or it is still running. Marking the payment failed and letting the user retry may debit them twice. Mark it **pending/unknown** and ask for the status.' },
    { t: 'ACID transactions, locally', body: '**A**tomic (all or nothing), **C**onsistent (rules stay true), **I**solated (concurrent changes do not corrupt each other), **D**urable (committed data survives a crash). Use them inside one database to write debit and credit entries together.' },
    { t: 'Consistency across systems: saga and compensation', body: 'You cannot wrap your database and a bank in one ACID transaction. Instead, run a **sequence of local steps** and, if a later step fails, run **compensating steps** (such as a reversal or refund) for the earlier ones. The system is temporarily inconsistent and **eventually consistent**.' },
    { t: 'Double-entry ledger', body: 'Every movement is recorded as equal debit and credit entries. The sum across all accounts is always zero, which makes errors detectable. Entries are append-only; mistakes are fixed by adding reversing entries, not by editing history.' },
    { t: 'Fault tolerance: timeout, retry, circuit breaker, bulkhead', body: '**Timeouts** stop waiting forever. **Retries with exponential backoff and jitter** handle brief faults without a retry storm. A **circuit breaker** stops calling a failing bank. A **bulkhead** isolates each bank’s resources so one cannot starve the others.' },
    { t: 'Reconciliation', body: 'Comparing your records with the counterparty’s (the network’s settlement files) to catch mismatches caused by lost messages or bugs. Without it, errors accumulate silently.' },
    { t: 'The outbox pattern', body: 'Save the “event to publish” in the same transaction as the data change, then publish it from that table. It removes the dangerous gap between “database updated” and “message sent”.' },
  ],

  code: [
    {
      title: 'Idempotent payment endpoint (sketch)', lang: 'HTTP',
      src: `POST /v1/payments
Idempotency-Key: 6f1d-...-a91          <- generated once per user attempt
{ "payeeVpa": "shop@bank", "amountPaise": 49900 }

-> 202 { "paymentId": "P123", "status": "PENDING" }

# same key again (user taps twice, or network retry):
-> 200 { "paymentId": "P123", "status": "PENDING" }   # same answer, no second debit`,
    },
    {
      title: 'Idempotency table and ledger (sketch)', lang: 'SQL',
      src: `CREATE TABLE idempotency (
  key         TEXT PRIMARY KEY,         -- unique constraint is the whole trick
  request_sha TEXT NOT NULL,            -- reject same key with different body
  payment_id  TEXT,
  response    JSONB,
  created_at  TIMESTAMP NOT NULL
);

CREATE TABLE ledger_entries (
  id          BIGSERIAL PRIMARY KEY,
  payment_id  TEXT   NOT NULL,
  account_id  TEXT   NOT NULL,
  amount      BIGINT NOT NULL,          -- paise; debit negative, credit positive
  created_at  TIMESTAMP NOT NULL
);
-- invariant: SUM(amount) over all rows of one payment_id = 0`,
    },
    {
      title: 'Handling a request (pseudocode)', lang: 'pseudocode',
      src: `function pay(key, req):
    begin transaction
        inserted = insert idempotency(key, hash(req)) on conflict do nothing
        if not inserted:
            row = select idempotency where key
            if row.request_sha != hash(req): return 422
            return row.response or "PENDING"
        payment = insert payments(state = 'INITIATED', ...)
    commit                                   # nothing is held open across the network call

    result = network.send(payment)           # may time out
    if result is timeout:
        setState(payment, 'UNKNOWN'); scheduleStatusCheck(payment)
    else if result.success:
        begin transaction
            insert ledger_entries(payer, -amt), (payee, +amt)   # together
            setState(payment, 'SUCCESS')
            insert outbox('PaymentSucceeded', payment)
        commit
    else:
        setState(payment, 'FAILED')`,
    },
  ],

  build: [
    { h: 'A single database, a single bank call', t: 'Create the payments table and a basic state machine. Call the bank synchronously. Fine for a demo, dangerous for real money.' },
    { h: 'Add idempotency from day one', t: 'Require a client-generated key and a unique constraint. This one change prevents most double charges.' },
    { h: 'Make state explicit and persistent', t: 'Model every state including `UNKNOWN`. Persist before and after every external call. Never keep a transaction open over a network call.' },
    { h: 'Add the double-entry ledger', t: 'Write debit and credit entries atomically and add an invariant check job that verifies totals.' },
    { h: 'Handle uncertainty', t: 'Build status inquiry with backoff for `UNKNOWN` payments and a daily reconciliation job against the network’s files.' },
    { h: 'Add resilience around each bank', t: 'Timeouts, retries with jitter, circuit breakers and a bulkhead per bank. Show users bank-specific messages.' },
    { h: 'Add the outbox and notifications', t: 'Publish events reliably and build idempotent consumers for receipts, rewards and analytics.' },
    { h: 'Scale and secure', t: 'Shard by account, add the risk engine, rate limits and device binding, and rehearse failures: bank down, database failover, duplicate events.' },
  ],

  mistakes: [
    '**Treating a timeout as a failure.** It may have succeeded. Mark pending and ask.',
    '**No idempotency key.** Every retry becomes a potential double debit.',
    '**Updating balances with a plain `UPDATE`.** Use append-only ledger entries and verify the invariant.',
    '**Holding a database transaction while calling a bank.** It locks rows and exhausts connections when the bank is slow.',
    '**Skipping reconciliation.** Lost messages will otherwise go unnoticed until customers complain.',
    '**Sending notifications from the same code path as the commit.** Use the outbox.',
  ],

  lab: 'phonepe',
};
