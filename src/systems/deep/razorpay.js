export default {
  reqs: {
    fn: [
      '**Create an order** for an amount and currency.',
      '**Collect payment** by card, UPI, netbanking or wallet through a checkout.',
      '**Confirm the result to the merchant** reliably and securely.',
      '**Refund** and reconcile payments.',
    ],
    nfn: [
      '**Never trust the browser**: only server-side, signed confirmation counts.',
      '**No double charge, no double fulfilment** even when requests repeat.',
      '**Survive closed tabs and flaky networks.**',
      '**Auditable**: every payment can be matched to a record.',
    ],
    est: {
      title: 'Why webhooks are not optional (worked example)',
      note: 'All numbers are invented for practice. They are not Razorpay figures.',
      rows: [
        ['Orders per day (one merchant)', '10,000', 'Assumption.'],
        ['Customers who close the tab right after paying', '1–2%', 'Assumption.'],
        ['Paid orders the merchant would miss without webhooks', '100–200 per day', 'Paid but never marked paid: angry customers.'],
        ['Webhook repeats (retries)', 'Some', 'The provider retries failed deliveries, so handlers must be idempotent.'],
      ],
    },
  },
  components: [
    { icon: '🖥️', n: 'Merchant server', what: 'The merchant’s own backend. It creates orders and is the only place that holds secrets.', why: 'Amount and key decisions must come from a server the customer cannot tamper with.', build: 'Keep the API key secret on the server only. Create the order there, store its ID against your internal order, and never take the price from the browser.', scale: 'Stateless; keep the order record in a database.' },
    { icon: '🧾', n: 'Orders API', what: 'Provider endpoint that creates an order with an amount and currency and returns an order ID.', why: 'It ties the later payment to an amount fixed on the server, so the customer cannot change what they pay.', build: 'Send `amount` in the smallest currency unit (paise for INR), `currency` and your `receipt` reference. Save the returned `id`.', scale: 'One order per purchase attempt.' },
    { icon: '🪟', n: 'Checkout (client side)', what: 'The payment form shown to the customer, opened with the order ID.', why: 'Card, UPI and bank details go to the provider, not to the merchant’s server, keeping the merchant out of most sensitive-data handling.', build: 'Open checkout with the public key id and order ID. On success it returns payment ID, order ID and a signature to your page, which you forward to your server.', scale: 'Runs in the customer’s browser or app.' },
    { icon: '🔏', n: 'Signature verification', what: 'Server-side check that the success response really came from the provider.', why: 'The browser result can be forged. A valid signature cannot be created without your secret.', build: 'Compute HMAC-SHA256 over `order_id|payment_id` with your **API key secret**, compare to the received signature using a constant-time comparison. Mark the order paid only if they match.', scale: 'Cheap, runs on every success.' },
    { icon: '📣', n: 'Webhook endpoint', what: 'A URL on your server that the provider calls with signed events such as payment captured or failed.', why: 'It works even when the customer never returns to your site.', build: 'Read the **raw body**, compute HMAC-SHA256 with your **webhook secret**, compare with the `X-Razorpay-Signature` header, then process. Respond quickly with a 2xx and do heavy work asynchronously.', scale: 'Put a queue behind it so spikes do not overload the handler.' },
    { icon: '🔁', n: 'Idempotent event processing', what: 'Logic that makes handling the same event twice harmless.', why: 'Failed deliveries are retried, and events can arrive more than once or out of order.', build: 'Record each processed event or payment ID with a unique constraint. If already processed, acknowledge and do nothing. Apply state changes only in the legal direction (for example, never move `captured` back to `created`).', scale: 'A small table, indexed by event/payment ID.' },
    { icon: '💰', n: 'Capture', what: 'The step that actually claims an authorised payment.', why: 'The docs say an authorised payment is not yet in your account; it must be captured.', build: 'Either capture automatically through account settings or call the capture API after you confirm stock or other conditions. Capture the same amount as the order.', scale: 'Capture promptly: authorisations expire.' },
    { icon: '🧮', n: 'Reconciliation job', what: 'A periodic comparison of your records with the provider’s payment list or settlement report.', why: 'Some payments end in-between states, and webhooks can be missed.', build: 'Fetch payments for a time range, compare to your orders, and fix or flag differences. Query the status of any order stuck in a pending state.', scale: 'Run on a schedule, and on demand for support cases.' },
  ],
  concepts: [
    { t: 'Order → payment → capture', body: 'The **order** says what is to be paid. A **payment** is an attempt against that order (an order can have several attempts). A payment is **authorised** when the bank agrees, and **captured** when the money is claimed. Only captured payments are money you will receive.' },
    { t: 'Why never trust the browser', body: 'Anything running on the customer’s device can be changed by them. A page that says “payment successful” proves nothing. Only a message **signed with a secret the customer does not have** is proof.' },
    { t: 'HMAC signatures', body: 'An **HMAC** mixes a message with a secret key using a hash function (here SHA-256). Both sides know the key, so the receiver recomputes the value and compares it. A different message or key gives a different value. Compare in **constant time** to avoid leaking information through timing.' },
    { t: 'Two different secrets', body: 'The checkout success signature uses your **API key secret** over `order_id|payment_id`. Webhooks use the separate **webhook secret** over the raw request body. Mixing them up is the most common reason every verification fails.' },
    { t: 'Raw body matters', body: 'The webhook signature covers the exact bytes sent. If your framework parses the JSON and you re-serialise it, spacing or key order can change and the signature will not match. Capture the raw body first.' },
    { t: 'At-least-once delivery', body: 'Providers retry until you acknowledge, so you may receive an event **more than once**, possibly out of order. The remedy is **idempotency**: processing it again has no extra effect.' },
    { t: 'Eventual agreement', body: 'Your system and the provider’s can briefly disagree. Webhooks plus periodic reconciliation make them converge, and a status query settles any doubt.' },
    { t: 'Test mode vs live mode', body: 'Use separate keys and secrets for testing, and never ship live secrets in client code or version control.' },
  ],
  code: [
    {
      title: 'Verify the checkout success signature (Node.js)', lang: 'JavaScript',
      src: `import crypto from 'node:crypto';

function verifyCheckout({ orderId, paymentId, signature }, keySecret) {
  const expected = crypto
    .createHmac('sha256', keySecret)
    .update(orderId + '|' + paymentId)
    .digest('hex');
  return safeEqual(expected, signature);
}

function safeEqual(a, b) {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);   // constant-time compare
}`,
    },
    {
      title: 'Webhook handler with raw body and idempotency (Express sketch)', lang: 'JavaScript',
      src: `app.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  const received = req.get('X-Razorpay-Signature');
  const expected = crypto.createHmac('sha256', WEBHOOK_SECRET).update(req.body).digest('hex');
  if (!safeEqual(expected, received)) return res.sendStatus(400);   // not from the provider

  const event = JSON.parse(req.body.toString());
  const first = await db.insertIfAbsent('processed_events', { id: event.id ?? event.payload?.payment?.entity?.id });
  if (first) await queue.enqueue(event);        // do the real work asynchronously
  res.sendStatus(200);                          // repeat deliveries are acknowledged and ignored
});`,
    },
  ],
  build: [
    { h: 'Create the order on your server', t: 'Save it with status `created` and your internal order number. Never accept the amount from the client.' },
    { h: 'Open checkout and verify the signature', t: 'Forward payment ID, order ID and signature to your server and verify before marking the order paid.' },
    { h: 'Add the webhook', t: 'Verify with the raw body, acknowledge fast, process through a queue. This catches closed tabs and network failures.' },
    { h: 'Make processing idempotent and ordered', t: 'Unique constraint on processed events. Only allow legal state transitions.' },
    { h: 'Capture and fulfil', t: 'Capture, then ship or grant access, exactly once.' },
    { h: 'Reconcile and handle refunds', t: 'A scheduled job compares your records with the provider’s. Support partial and full refunds.' },
  ],
  mistakes: [
    '**Marking an order paid from the browser’s success callback** alone.',
    '**Using the wrong secret** for the check.',
    '**Verifying a re-serialised JSON body** instead of the raw bytes.',
    '**Non-idempotent webhook handlers** that ship two orders.',
    '**Plain string comparison** of signatures (not constant-time).',
    '**Forgetting capture**, then wondering why money has not arrived.',
    '**Putting the key secret in front-end code.**',
  ],
};
