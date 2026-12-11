export default {
  reqs: {
    fn: [
      '**Browse and search** products, see prices, reviews and availability.',
      '**Keep a shopping cart** that survives failures.',
      '**Place an order**: reserve stock, take payment, arrange shipping.',
      '**Track orders** and handle cancellations and returns.',
    ],
    nfn: [
      '**Always available**: downtime directly loses sales, and the cart must never refuse an add.',
      '**Scales for peaks** such as big sale days.',
      '**Independent teams** can change their service without coordinating everything.',
      '**Correct money and stock**: no charging without an order, no overselling.',
    ],
    est: {
      title: 'Fan-out of one page view (worked example)',
      note: 'All numbers are invented for practice. They are not Amazon figures.',
      rows: [
        ['Services called per product page', '≈ 10', 'Assumption: catalog, price, stock, reviews, recommendations, ads…'],
        ['Chance one service is slow (>1 s)', '1%', 'Assumption.'],
        ['Chance the page is slow if it waits for all', '1 − 0.99¹⁰ ≈ 10%', 'Slowness compounds. This is why timeouts and fallbacks are essential.'],
        ['Cart requests', 'Must succeed even when nodes fail', 'The Dynamo paper says the cart needed to “always accept writes”.'],
      ],
    },
  },
  components: [
    { icon: '🧩', n: 'Page assembly layer', what: 'Builds a product page by calling many backend services and combining their answers.', why: 'The Dynamo paper describes Amazon’s platform as hundreds of loosely coupled services. A page is the composition of many.', build: 'Call services **in parallel** with strict timeouts. If a non-essential part (reviews, recommendations) is slow, render the page without it.', scale: 'Cache stable parts. Degrade gracefully: a missing recommendations box is better than no page.' },
    { icon: '📚', n: 'Catalog service', what: 'Owns product data: titles, descriptions, images, categories.', why: 'It is read far more than written, and many other services depend on it.', build: 'Store products by ID, expose a read API, and cache aggressively. Updates are infrequent and can propagate with a delay.', scale: 'Read replicas and caches. Search uses a separate index (a general pattern).' },
    { icon: '🏷️', n: 'Pricing and offers', what: 'Computes the current price and promotions.', why: 'Prices change often and must be consistent between the page and the checkout.', build: 'Treat the price shown as a hint; **re-validate at checkout** and show the user any change.', scale: 'Short cache lifetimes, since prices change.' },
    { icon: '🛒', n: 'Shopping cart on Dynamo', what: 'The per-customer cart, stored in a key-value store designed to always accept writes.', why: 'The paper says a cart refusing an “add” directly loses business, so availability beats strict consistency here.', build: 'Key by customer or session. Store the cart as a document. Accept writes even when some replicas are unreachable, and reconcile later by merging versions.', scale: 'Replicated on several nodes. Add nodes and the ring rebalances.' },
    { icon: '📦', n: 'Inventory service', what: 'Tracks how many of each item can be sold.', why: 'Overselling is expensive; blocking sales unnecessarily is also expensive.', build: 'Reserve stock at checkout with an **atomic decrement** (`stock = stock − n` only if `stock ≥ n`). Release the reservation if payment fails or times out.', scale: 'Hot items need care: one row everyone updates is a contention point. Split stock across several counters or warehouses.' },
    { icon: '🧾', n: 'Order service and saga', what: 'Coordinates reserve stock → charge payment → arrange shipping.', why: 'No single transaction spans all these services, so you need a way to undo earlier steps if a later one fails.', build: 'Model the order as a state machine. For each step define a **compensating action** (release stock, refund). Persist progress so it can resume after a crash. Amazon has not published its order pipeline this way, so this is the common pattern, not Amazon’s.', scale: 'Run workers in parallel; make each step idempotent.' },
    { icon: '💳', n: 'Payment integration', what: 'Authorises and captures payment through a provider.', why: 'Money steps must not be repeated by accident.', build: 'Use an idempotency key per order so a retried charge cannot double-charge. See the Razorpay and PhonePe cases.', scale: 'Treat the provider as an unreliable dependency: timeouts, retries, circuit breakers.' },
    { icon: '🔭', n: 'Tracing and monitoring', what: 'Follows one request across all the services it touched.', why: 'With many services, “why was this slow?” cannot be answered from one log.', build: 'Pass a **request ID** through every call. Record latency percentiles per service, not just averages.', scale: 'Sample traces to control cost.' },
  ],
  concepts: [
    { t: 'Service-oriented architecture', body: 'Instead of one giant program, the system is **many small services**, each owning its data and exposing an API. Teams can build, deploy and scale them independently. The cost is more network calls and more ways to fail.' },
    { t: 'CAP trade-off in plain words', body: 'When a network splits, a system must choose: refuse some requests to stay consistent, or keep answering and risk inconsistency. For the **cart**, Amazon’s Dynamo paper chose to keep answering. For **payments**, the choice is the opposite. The right answer depends on the data.' },
    { t: 'Consistent hashing', body: 'Place nodes and keys on a **ring** using a hash. A key belongs to the next node clockwise. When a node joins or leaves, only its neighbours’ keys move, not everything. Dynamo uses this to scale smoothly. Virtual nodes (each machine owns several ring positions) even out the load.' },
    { t: 'Replication and quorums (N, R, W)', body: 'Each item is stored on **N** nodes. A write succeeds after **W** acknowledge; a read asks **R**. If **R + W > N**, reads and writes overlap on at least one node, so a read usually sees the latest write. Lower W or R means faster and more available but less consistent. The paper discusses these as tunable settings.' },
    { t: 'Vector clocks and reconciliation', body: 'During failures, two replicas can accept different updates to the same cart. A **vector clock** records the update history so the system can tell “B came after A” (take B) from “A and B happened concurrently” (keep both and merge). The paper says merging carts can bring back a deleted item, which the business accepted.' },
    { t: 'Hinted handoff and anti-entropy', body: 'If a replica is down, another node temporarily holds its writes with a **hint** and hands them over when it returns. Replicas that drifted apart are compared and repaired in the background using **Merkle trees** (hashes of hashes that quickly locate differences). Both techniques appear in the Dynamo paper.' },
    { t: 'Sagas', body: 'A **saga** is a sequence of local transactions where each step has a **compensating action**. If step 3 fails, run the compensations for steps 2 and 1. It gives you “all or nothing” behaviour without a distributed lock, but only if every step is reversible or safely repeatable.' },
    { t: 'Timeouts, retries and circuit breakers', body: 'Always set a timeout. Retry only idempotent calls, with backoff. A **circuit breaker** stops calling a failing service for a while so it can recover and your threads do not pile up waiting.' },
  ],
  code: [
    {
      title: 'Merging two cart versions (sketch)', lang: 'JavaScript',
      src: `// Each cart: { items: { sku: qty } }. A concurrent conflict is reconciled by union.
function mergeCarts(a, b) {
  const items = { ...a.items };
  for (const [sku, qty] of Object.entries(b.items)) {
    items[sku] = Math.max(items[sku] ?? 0, qty);   // keep the larger quantity
  }
  return { items };
}
// Trade-off (documented in the Dynamo paper): a removed item can reappear.
// Losing an "add to cart" was judged worse than showing a removed item again.`,
    },
    {
      title: 'Checkout saga with compensations (sketch)', lang: 'JavaScript',
      src: `async function checkout(order) {
  const done = [];
  try {
    await inventory.reserve(order);   done.push(() => inventory.release(order));
    await payments.charge(order);     done.push(() => payments.refund(order));
    await shipping.create(order);
    return 'CONFIRMED';
  } catch (err) {
    for (const undo of done.reverse()) await undo();   // compensate in reverse order
    return 'FAILED';
  }
}
// In production: persist progress so a crash can resume; make every step idempotent.`,
    },
  ],
  build: [
    { h: 'Monolith with one database', t: 'Fine at the start. Keep clear module boundaries so you can split later.' },
    { h: 'Split out the services that need to scale or change independently', t: 'Catalog, cart, orders, payments. Give each its own data store.' },
    { h: 'Add timeouts, retries and fallbacks', t: 'Page assembly must tolerate any single service being slow or down.' },
    { h: 'Make the cart always-available', t: 'Use a replicated key-value store, accept writes during failures, and define a merge rule.' },
    { h: 'Coordinate checkout with a saga', t: 'Define each step, its compensation and its idempotency key. Persist the order state.' },
    { h: 'Invest in observability', t: 'Request IDs, tracing, percentile latencies and alerts for every service.' },
  ],
  mistakes: [
    '**Calling services one after another** instead of in parallel with timeouts.',
    '**No fallbacks:** one slow optional service takes the whole page down.',
    '**Using strong consistency for the cart** and refusing writes during a failure.',
    '**Sagas without compensations** or with non-idempotent steps.',
    '**Trusting the price on the page** at checkout.',
    '**One shared database** for every service, which quietly re-couples them.',
  ],
};
