export default {
  reqs: {
    fn: [
      '**Search** buses between two places on a date and show available seats.',
      '**Select seats** and hold them while the user pays.',
      '**Confirm** a booking exactly once and issue a ticket.',
      '**Cancel and refund**, and release the seat for others.',
    ],
    nfn: [
      '**A seat must never be sold twice.** This is the one hard correctness rule.',
      '**Handle contention**: many people want the same popular seat at the same moment.',
      '**Holds must expire** if payment is not completed.',
      '**Search is read-heavy and can be a little stale; booking must be exact.**',
    ],
    est: {
      title: 'Low volume, high contention (worked example)',
      note: 'Assumptions are invented for practice. They are not redBus figures.',
      rows: [
        ['Bookings per day', '1 million', 'Assumption.'],
        ['Average booking rate', '1M ÷ 86,400 ≈ 12 per second', 'Tiny for a database.'],
        ['Seats on one bus', '40', 'Assumption.'],
        ['People trying one popular trip in 5 minutes (festival)', '10,000', 'Assumption.'],
        ['Contention on that one trip', '10,000 users for 40 seats', 'Overall load is small, but **everyone hits the same few rows**.'],
        ['Hold time', '5–10 minutes', 'Assumption. Long enough to pay, short enough not to waste inventory.'],
        ['Lesson', 'correctness, not throughput', 'The difficulty is **concurrency on hot items**, not raw volume.'],
      ],
    },
  },

  components: [
    { icon: '🔎', n: 'Search service', what: 'Finds trips for a route and date and shows seat availability.', why: 'Browsing is the most common action and should be quick.', build: 'Keep a **read-optimised copy** of trips (in a search index or cache), refreshed when inventory changes. It may be a few seconds stale: it is a hint, not a promise.', scale: 'Cache popular routes. Because it may lag, the booking step must **re-check** availability.' },
    { icon: '🗺️', n: 'Seat map and inventory service', what: 'The authority on which seats exist on a trip and their state.', why: 'There must be exactly one place that decides whether a seat is free.', build: 'Store `(trip_id, seat_no, state)` with states `AVAILABLE`, `HELD`, `BOOKED`. For routes with several stops, also track the **segment** the seat is occupied for, since a seat can be sold A→B and again B→C.', scale: 'Make this the single writer for a trip. Shard by trip so each trip’s seats are decided in one place.' },
    { icon: '⏳', n: 'Hold (seat lock) store', what: 'Temporary reservations that expire automatically.', why: 'A user selecting a seat should not lose it while typing card details, but abandoned selections must not block the seat forever.', build: 'In a fast store such as Redis, set a key per seat **only if it does not exist**, with an expiry: `SET hold:{trip}:{seat} {userId} NX EX 600`. The `NX` makes the claim atomic, so only one user wins; `EX` makes it self-clean.', scale: 'Keep the hold short and extend only on activity. Remember the store is a cache of intent: the database stays the truth for final bookings.' },
    { icon: '🧾', n: 'Booking service (orchestrator)', what: 'Coordinates a booking from hold to confirmation.', why: 'Booking involves inventory, payment and ticketing, each of which can fail separately.', build: 'Steps: validate holds → create a `PENDING` booking → start payment → on success, confirm seats → issue ticket. Persist each step so a crashed instance can resume.', scale: 'Use idempotency keys so a double-click does not create two bookings.' },
    { icon: '🗄️', n: 'Relational database (source of truth)', what: 'The durable record of bookings and seat state.', why: 'Strong, transactional guarantees are exactly what booking needs.', build: 'Use a relational database with a **unique constraint on `(trip_id, seat_no, segment)`** for booked seats. This is the **last line of defence**: even if every lock fails, the database refuses the second sale.', scale: 'Booking volume is modest, so a primary with replicas goes a long way. Shard by trip when needed.' },
    { icon: '💳', n: 'Payment service', what: 'Charges the user and reports success or failure, sometimes much later.', why: 'Payment is slow, external and uncertain.', build: 'Create the payment with an idempotency key, redirect or call the gateway, then confirm through a **server-to-server callback** rather than trusting the browser. Handle “pending” outcomes with a status check.', scale: 'Payment may succeed **after** the hold expired. Plan for that case (see concepts).' },
    { icon: '🧹', n: 'Hold expiry and cleanup worker', what: 'Releases seats whose holds have lapsed and cancels stale pending bookings.', why: 'Inventory stuck in “held” is lost revenue.', build: 'Rely on key expiry for the hold itself, and run a periodic job to cancel `PENDING` bookings older than the hold window and clear leftover state.', scale: 'Make cleanup idempotent and safe to run on multiple workers.' },
    { icon: '🚦', n: 'Rate limiter and waiting room', what: 'Controls how many users can enter the booking flow at once.', why: 'For a very popular sale a rush of users can overwhelm even a well-designed system.', build: 'Put excess users in a queue with a position estimate, admitting them at a rate the booking path can handle. Add bot protection.', scale: 'Fairness and clear messaging matter as much as the throttle itself.' },
    { icon: '🚌', n: 'Operator integration', what: 'Connects to bus operators’ own systems to sync trips and seat counts.', why: 'Operators also sell seats directly, so inventory can change outside your system.', build: 'Pull or receive updates, map their seat model to yours, and block or reconcile when they disagree. Treat the operator’s confirmation as part of booking where required.', scale: 'External systems are slow and unreliable: use timeouts, retries and clear states such as `AWAITING_OPERATOR`.' },
    { icon: '🎫', n: 'Ticketing and notifications', what: 'Produces the ticket and sends SMS, email or push.', why: 'It is the product the customer actually receives.', build: 'Generate the ticket **after** the booking is confirmed, driven by an event from an outbox. Make it re-sendable.', scale: 'Notification failures must not undo a confirmed booking.' },
    { icon: '↩️', n: 'Cancellation and refund', what: 'Cancels bookings per the rules and returns money.', why: 'Real customers change plans and the rules vary by time to departure.', build: 'A cancellation is a new state transition that **releases the seat** and starts a refund. Make the refund idempotent and track its status.', scale: 'Refunds are asynchronous, so show progress.' },
  ],

  concepts: [
    { t: 'Race condition and double booking', body: 'Two users read “seat 12 is free” at the same moment, both write “booked”, and both succeed. The classic **check-then-act** bug. It only appears under concurrency, so ordinary testing misses it. The fix is to make “check and claim” a **single atomic step**.' },
    { t: 'Pessimistic locking', body: '“Lock first, then work.” In SQL: `SELECT ... FOR UPDATE` locks the seat row; other transactions wanting it wait until you commit. Simple and safe, but long locks create queues, so keep the transaction **short** and never hold it while waiting for payment.' },
    { t: 'Optimistic locking', body: '“Do the work, then check nothing changed.” Each row carries a **version**. Update with `WHERE id = ? AND version = ?`; if zero rows change, someone else won, so retry or tell the user. No waiting, ideal when conflicts are uncommon.' },
    { t: 'Atomic compare-and-set', body: 'An operation that sets a value only if it currently equals what you expect, as one indivisible step. Redis `SET key value NX` (set only if absent) is an example. It is what lets a fast store decide “who got the seat” without a transaction.' },
    { t: 'Seat hold with expiry (TTL)', body: 'The seat moves `AVAILABLE → HELD` for a limited time, then either `BOOKED` (paid) or back to `AVAILABLE` (expired). The expiry is not a nicety: it is what prevents abandoned carts from killing inventory.' },
    { t: 'Unique constraint as the last line of defence', body: 'Even with perfect locking code, a bug or a network quirk might let two writers through. A database **unique constraint** on `(trip, seat, segment)` makes the second insert fail no matter what. Design so the database can say no.' },
    { t: 'The expired-hold problem and fencing', body: 'A user’s hold expires at minute 10, but their payment completes at minute 11, after another user took the seat. When confirming, **verify the hold still belongs to this user** (compare the owner). If not, the booking fails and the payment must be **refunded automatically**. A unique, increasing **token** stored with the hold helps detect a stale owner.' },
    { t: 'Distributed transaction: two-phase commit vs saga', body: 'Booking spans inventory, payment and ticketing. **Two-phase commit** makes all participants prepare and then commit together, but it blocks if the coordinator fails and external payment systems do not support it. A **saga** runs local steps and undoes earlier ones with **compensating actions** (release seat, refund) if a later one fails. Most booking systems choose sagas.' },
    { t: 'Segments for multi-stop routes', body: 'A bus A → B → C can sell seat 12 for A→B and again for B→C. Model occupancy per **segment** (each hop) and treat a booking as a set of segments; a seat is free for a request only if **all** its segments are free. This is why naive “seat booked = yes/no” is not enough.' },
    { t: 'Hot keys and waiting rooms', body: 'A few popular trips receive most attempts. Contention on those rows is the bottleneck, not total volume. Techniques: short critical sections, in-memory holds, a waiting room to limit concurrency, and single-writer ownership of each trip.' },
    { t: 'Idempotent confirmation', body: 'The payment callback may arrive twice. Confirmation must check “is this booking already confirmed?” and return success without doing the work again.' },
  ],

  code: [
    {
      title: 'Seat states and the database safety net', lang: 'SQL',
      src: `CREATE TABLE seat_booking (
  trip_id   BIGINT NOT NULL,
  seat_no   INT    NOT NULL,
  from_stop INT    NOT NULL,       -- segment start
  to_stop   INT    NOT NULL,       -- segment end
  booking_id BIGINT NOT NULL,
  PRIMARY KEY (trip_id, seat_no, from_stop)   -- a second sale of the same segment fails
);

-- Pessimistic version: lock the rows you are about to sell, keep it short
BEGIN;
SELECT * FROM seat_inventory
 WHERE trip_id = 7 AND seat_no = 12 FOR UPDATE;
-- check state = 'HELD' by this user, then:
UPDATE seat_inventory SET state = 'BOOKED' WHERE trip_id = 7 AND seat_no = 12;
INSERT INTO seat_booking (...) VALUES (...);
COMMIT;`,
    },
    {
      title: 'Taking a hold atomically with Redis', lang: 'redis',
      src: `# claim seat 12 of trip 7 for user 42 for 10 minutes, only if nobody holds it
SET hold:7:12 42 NX EX 600
# -> OK      you got it
# -> (nil)   someone else holds it

# release only if it is still yours (use a script so check+delete is atomic)
EVAL "if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('del', KEYS[1]) else return 0 end" 1 hold:7:12 42`,
    },
    {
      title: 'Confirming after payment (pseudocode)', lang: 'pseudocode',
      src: `on PaymentSucceeded(bookingId):
    b = load(bookingId)
    if b.state == 'CONFIRMED': return              # idempotent: callback may repeat

    begin transaction
        for seat in b.seats:
            if holdOwner(seat) != b.userId:         # hold expired and someone else took it
                rollback; refund(b.payment); markFailed(b); return
        insert seat_booking rows                    # unique constraint is the last defence
        setState(b, 'CONFIRMED')
        insert outbox('TicketIssued', b)
    commit
    deleteHolds(b.seats)`,
    },
    {
      title: 'Optimistic update with a version', lang: 'SQL',
      src: `UPDATE seat_inventory
   SET state = 'HELD', held_by = 42, version = version + 1
 WHERE trip_id = 7 AND seat_no = 12
   AND state = 'AVAILABLE' AND version = 5;
-- rows affected = 1  -> you won
-- rows affected = 0  -> somebody changed it first; tell the user to pick another seat`,
    },
  ],

  build: [
    { h: 'Reproduce the bug first', t: 'Build the naive version (read seat, then write). Run two requests in parallel and watch a seat get sold twice. Seeing it makes the fix obvious.' },
    { h: 'Add a unique constraint', t: 'Add `(trip, seat, segment)` uniqueness so the database rejects a second sale. The user may get an error, but you never double sell.' },
    { h: 'Make claim-and-check atomic', t: 'Use `SELECT ... FOR UPDATE` in a short transaction, or an optimistic version check. Keep transactions short.' },
    { h: 'Add holds with expiry', t: 'Introduce the `HELD` state with a timeout, ideally in a fast store using set-if-absent with expiry. Add the cleanup job.' },
    { h: 'Wire in payment safely', t: 'Create the booking as `PENDING`, take payment with an idempotency key, confirm via a server callback, and **re-verify the hold at confirmation**. Refund automatically if verification fails.' },
    { h: 'Support segments', t: 'Change seat occupancy to per-segment and make search and holds respect segment overlap.' },
    { h: 'Protect the hot path', t: 'Add a waiting room, rate limits and caching for seat maps. Make each trip’s inventory have a single writer.' },
    { h: 'Test concurrency and failure', t: 'Write tests that fire hundreds of simultaneous requests at one seat, kill the lock store mid-hold, and deliver payment callbacks twice and late.' },
  ],

  mistakes: [
    '**Check-then-act in application code.** Reading “free” then writing “booked” in two steps is the textbook race.',
    '**Holding a database lock while the user pays.** Locks must be milliseconds, not minutes.',
    '**Trusting the redirect from the payment page.** Confirm with a verified server-to-server callback.',
    '**Holds that never expire.** One abandoned cart blocks a seat all day.',
    '**Ignoring segments.** Modelling a seat as sold or free breaks multi-stop routes.',
    '**Relying on a cache alone.** Keep the database constraint as the final authority.',
  ],

  lab: 'booking',
};
