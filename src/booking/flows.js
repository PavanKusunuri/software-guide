// Booking lifecycle and its failure modes, as message sequences.
// Each step: from → to, what is sent, an explanation, and the state of seat / booking / money AFTER it.

export const LANES = [
  { id: 'user', icon: '📱', name: 'Buyer' },
  { id: 'api', icon: '⚙️', name: 'Booking service' },
  { id: 'hold', icon: '⏱️', name: 'Hold store' },
  { id: 'db', icon: '🗄️', name: 'Database' },
  { id: 'gate', icon: '💳', name: 'Payment gateway' },
  { id: 'queue', icon: '📨', name: 'Queue & workers' },
];

export const STATES = [
  { id: 'NEW', label: 'No booking' },
  { id: 'PENDING', label: 'Pending payment' },
  { id: 'CONFIRMED', label: 'Confirmed' },
  { id: 'FAILED', label: 'Failed' },
  { id: 'EXPIRED', label: 'Expired' },
  { id: 'REFUNDING', label: 'Refunding' },
];

const s = (from, to, msg, note, state, bad = false) => ({ from, to, msg, note, ...state, bad });
const st = (seat, booking, money) => ({ seat, booking, money });

const free = st('Available', 'NEW', 'With buyer');
const held = st('Held', 'NEW', 'With buyer');
const pending = st('Held', 'PENDING', 'With buyer');
const paid = st('Held', 'PENDING', 'Debited');
const done = st('Booked', 'CONFIRMED', 'Debited');

// the opening moves shared by most scenarios
const open = [
  s('user', 'api', 'Hold seat C4', 'The buyer picks a seat. Nothing is charged yet.', free),
  s('api', 'hold', 'SET NX PX 8 min', 'An atomic “set if not exists” with an expiry. Only one buyer can get an OK.', held),
  s('api', 'db', 'INSERT booking PENDING', 'A durable record of the attempt, with an expiry time, before any money moves.', pending),
  s('api', 'gate', 'Create payment order', 'The booking id travels with the payment so the two can be matched later.', pending),
];

const confirm = [
  s('api', 'db', 'PENDING → CONFIRMED + outbox', 'One transaction: mark the booking confirmed, insert the sold-seat row, and write an “issue ticket” event.', done),
  s('api', 'hold', 'Hold → SOLD (if still mine)', 'The expiring key becomes a permanent “SOLD” marker, only if it still holds this buyer’s token. Deleting it instead would let someone else hold a sold seat.', done),
  s('db', 'queue', 'Booking confirmed event', 'A relay reads the outbox and publishes the event. Tickets are generated off the request path.', done),
  s('queue', 'user', 'E-ticket + SMS', 'Done. The seat is sold exactly once and the buyer has proof.', done),
];

export const FLOWS = [
  {
    id: 'happy',
    label: '✅ Happy path',
    summary: 'Hold, pay, confirm, send the ticket.',
    safe: [
      ...open,
      s('user', 'gate', 'Pays (UPI / card)', 'The buyer pays on the gateway’s page or app.', paid),
      s('gate', 'api', 'Webhook: payment captured', 'The gateway tells the server directly. The server verifies the signature and does not rely on the buyer’s browser.', paid),
      ...confirm,
    ],
  },
  {
    id: 'declined',
    label: '❌ Payment fails',
    summary: 'Give the seat back straight away.',
    safe: [
      ...open,
      s('user', 'gate', 'Pays — bank declines', 'Wrong PIN, insufficient balance, bank downtime.', pending),
      s('gate', 'api', 'Webhook: payment failed', 'The failure is reported to the server.', pending),
      s('api', 'db', 'PENDING → FAILED', 'The attempt is recorded, not deleted.', st('Held', 'FAILED', 'With buyer')),
      s('api', 'hold', 'Release hold', 'Someone else can buy the seat now instead of waiting for the countdown to end.', st('Available', 'FAILED', 'With buyer')),
    ],
  },
  {
    id: 'abandon',
    label: '🚶 Buyer walks away',
    summary: 'A TTL cleans up what nobody else will.',
    guard: 'Expiry (TTL) on holds',
    safe: [
      ...open,
      s('user', 'user', 'Closes the app', 'No “cancel” ever reaches the server. Most abandoned checkouts look like this.', pending),
      s('hold', 'hold', 'TTL reaches 0', 'The hold deletes itself. No code needs to be alive for this to happen.', st('Available', 'PENDING', 'With buyer')),
      s('queue', 'db', 'Sweeper: PENDING → EXPIRED', 'A periodic job closes bookings whose expiry has passed.', st('Available', 'EXPIRED', 'With buyer')),
    ],
    unsafe: [
      s('user', 'api', 'Hold seat C4', 'The buyer picks a seat.', free),
      s('api', 'db', "UPDATE seat SET status='HELD'", 'A flag with no expiry time.', st('Held', 'NEW', 'With buyer')),
      s('user', 'user', 'Closes the app', 'Nothing tells the server.', st('Held', 'NEW', 'With buyer')),
      s('db', 'db', 'Hours pass…', 'The seat is neither sold nor sellable. Multiply by every abandoned checkout and a “sold out” hall plays to empty chairs.', st('Stuck HELD', 'NEW', 'With buyer'), true),
    ],
  },
  {
    id: 'late',
    label: '🐢 Money arrives late',
    summary: 'The hardest case: paid after the hold expired and the seat was resold.',
    guard: 'Re-check at confirm time, then refund',
    safe: [
      ...open,
      s('user', 'gate', 'Pays — bank is slow', 'The bank debits the buyer but the confirmation is delayed.', paid),
      s('hold', 'hold', 'TTL reaches 0', 'The 8 minutes run out while the money is in flight.', st('Available', 'PENDING', 'Debited')),
      s('api', 'db', 'Another buyer books C4', 'Correct behaviour: the hold had expired.', st('Sold to #2', 'EXPIRED', 'Debited')),
      s('gate', 'api', 'Webhook: captured (late)', 'Success arrives for a booking that is no longer valid.', st('Sold to #2', 'EXPIRED', 'Debited')),
      s('api', 'db', 'Confirm? Seat is taken', 'The confirm step only works if the booking is still PENDING, not past its expiry, and the seat unsold. It matches nothing.', st('Sold to #2', 'EXPIRED', 'Debited')),
      s('api', 'gate', 'Refund (idempotency key)', 'Return the money automatically. A stable key means retrying the refund cannot pay it twice.', st('Sold to #2', 'REFUNDING', 'Refund started')),
      s('queue', 'user', '“Refund initiated” message', 'Tell the buyer before they have to ask.', st('Sold to #2', 'REFUNDING', 'Refund started')),
    ],
    unsafe: [
      ...open,
      s('user', 'gate', 'Pays — bank is slow', 'The confirmation is delayed.', paid),
      s('hold', 'hold', 'TTL reaches 0', 'The hold expires.', st('Available', 'PENDING', 'Debited')),
      s('api', 'db', 'Another buyer books C4', 'The seat is sold to buyer #2.', st('Sold to #2', 'PENDING', 'Debited')),
      s('gate', 'api', 'Webhook: captured (late)', 'Success arrives.', st('Sold to #2', 'PENDING', 'Debited')),
      s('api', 'db', 'Blindly set CONFIRMED', 'The handler trusts the webhook and never re-checks the seat. Two buyers now hold tickets for C4.', st('DOUBLE SOLD', 'CONFIRMED', 'Debited'), true),
    ],
  },
  {
    id: 'webhook',
    label: '🔁 Duplicate webhook',
    summary: 'Gateways deliver at least once, so expect twice.',
    guard: 'Store processed event ids',
    safe: [
      ...open,
      s('user', 'gate', 'Pays', 'Payment succeeds.', paid),
      s('gate', 'api', 'Webhook evt_91: captured', 'The handler records evt_91 as processed in the same transaction that confirms the booking.', paid),
      s('api', 'db', 'Confirm + remember evt_91', 'The event id has a unique constraint.', done),
      s('gate', 'api', 'Webhook evt_91 again', 'The first response was slow or lost, so the gateway retries. This is normal.', done),
      s('api', 'db', 'evt_91 already seen → 200', 'Acknowledge and do nothing. One ticket, one confirmation.', done),
    ],
    unsafe: [
      ...open,
      s('user', 'gate', 'Pays', 'Payment succeeds.', paid),
      s('gate', 'api', 'Webhook evt_91: captured', 'The booking is confirmed.', paid),
      s('api', 'queue', 'Issue ticket', 'A ticket is generated.', done),
      s('gate', 'api', 'Webhook evt_91 again', 'A retry of the same event.', done),
      s('api', 'queue', 'Issue ticket (again)', 'The handler has no memory. The buyer gets two tickets and any wallet credit or loyalty points are applied twice.', st('Booked', 'CONFIRMED', 'Debited · 2 tickets'), true),
    ],
  },
  {
    id: 'doubletap',
    label: '👆 Double-tapped “Pay”',
    summary: 'The same intent must not charge twice.',
    guard: 'Idempotency key per checkout',
    safe: [
      s('user', 'api', 'Pay · key=K7', 'The app creates one key per checkout and sends it with every retry.', pending),
      s('api', 'db', 'Insert K7 (unique)', 'The first request claims the key.', pending),
      s('api', 'gate', 'Charge with K7', 'The same key goes to the gateway.', pending),
      s('user', 'api', 'Pay · key=K7 (2nd tap)', 'Impatient tap, or an automatic retry on flaky mobile data.', pending),
      s('api', 'db', 'K7 exists → reuse result', 'No new charge. The second request gets the same answer as the first.', pending),
      s('gate', 'api', 'Captured once', 'One debit.', paid),
      ...confirm.slice(0, 1),
    ],
    unsafe: [
      s('user', 'api', 'Pay', 'No key is sent.', pending),
      s('api', 'gate', 'Charge #1', 'First charge.', pending),
      s('user', 'api', 'Pay (2nd tap)', 'The server cannot tell this from a new purchase.', pending),
      s('api', 'gate', 'Charge #2', 'Second charge for the same seat.', st('Held', 'PENDING', 'Debited TWICE'), true),
    ],
  },
  {
    id: 'failover',
    label: '💥 Hold store fails over',
    summary: 'A lock in a replicated cache can vanish. The database must still say no.',
    guard: 'UNIQUE(show_id, seat_id) in the database',
    safe: [
      s('user', 'hold', 'Buyer #1 holds C4', 'SET NX succeeds on the primary node.', held),
      s('hold', 'hold', 'Primary dies before replicating', 'Replication is asynchronous, so the new primary has never heard of the key.', free),
      s('user', 'hold', 'Buyer #2 holds C4', 'SET NX succeeds again. Two buyers now believe the seat is theirs.', held, true),
      s('api', 'db', 'Buyer #1 confirms', 'The sold-seat row for C4 is inserted.', st('Booked', 'CONFIRMED', 'Both debited')),
      s('api', 'db', 'Buyer #2 confirms → rejected', 'The unique constraint refuses a second row for the same show and seat.', st('Booked', 'FAILED', 'Both debited')),
      s('api', 'gate', 'Refund buyer #2', 'An apology and a refund instead of two people at one chair.', st('Booked', 'REFUNDING', 'Refund started')),
    ],
    unsafe: [
      s('user', 'hold', 'Buyer #1 holds C4', 'SET NX succeeds.', held),
      s('hold', 'hold', 'Primary dies before replicating', 'The key is lost.', free),
      s('user', 'hold', 'Buyer #2 holds C4', 'SET NX succeeds again.', held),
      s('api', 'db', 'Buyer #1 confirms', 'A row is written.', st('Booked', 'CONFIRMED', 'Both debited')),
      s('api', 'db', 'Buyer #2 confirms too', 'The database trusted the cache and has no rule of its own.', st('DOUBLE SOLD', 'CONFIRMED', 'Both debited'), true),
    ],
  },
  {
    id: 'outbox',
    label: '📪 Ticket service down',
    summary: 'The booking stands; the ticket just arrives later.',
    guard: 'Outbox + queue with retries',
    safe: [
      s('gate', 'api', 'Webhook: captured', 'Payment succeeded.', paid),
      s('api', 'db', 'Confirm + outbox row', 'Both are written in one transaction, so the event cannot be forgotten.', done),
      s('db', 'queue', 'Publish → workers down', 'The message waits in the queue.', done),
      s('queue', 'queue', 'Retry with back-off', 'Workers recover and drain the backlog.', done),
      s('queue', 'user', 'E-ticket (late)', 'Delayed, but never lost. The booking was confirmed all along.', done),
    ],
    unsafe: [
      s('gate', 'api', 'Webhook: captured', 'Payment succeeded.', paid),
      s('api', 'db', 'Confirm booking', 'The booking is saved.', done),
      s('api', 'queue', 'Call ticket service directly', 'A synchronous call inside the request. It times out.', done),
      s('api', 'user', 'Error 500', 'The buyer sees a failure although they were charged and the seat is theirs. No one will retry the ticket.', st('Booked', 'CONFIRMED', 'Debited · no ticket'), true),
    ],
  },
];
