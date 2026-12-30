// Case study: a rail booking rush. One berth, one passenger.

function run(scenario, on) {
  const s = { tickets: 0, onBerth: 0, refunds: 0, stuck: 0 };
  const steps = [];
  const say = (from, to, text, kind = 'ok') => steps.push({ from, to, text, kind, state: { ...s } });
  const ticket = () => { s.tickets += 1; s.onBerth += 1; };

  if (scenario === 'two') {
    say('asha', 'api', 'Asha picks berth B2-23');
    say('ravi', 'api', 'Ravi picks B2-23 at the same moment', 'warn');
    if (on.hold) {
      say('api', 'hold', 'Asha: SET B2-23 NX → OK', 'guard');
      say('hold', 'ravi', 'Ravi: SET B2-23 NX → nil, “choose another”', 'guard');
      ticket(); say('api', 'db', 'Asha pays, ticket issued');
    } else {
      say('api', 'db', 'Both read B2-23: AVAILABLE', 'warn');
      ticket(); say('api', 'db', 'Asha pays, ticket issued');
      if (on.unique) { s.refunds = 1; say('db', 'ravi', 'Ravi paid too: UNIQUE(train, date, berth) rejects him, refund', 'guard'); }
      else { ticket(); say('api', 'db', 'Ravi gets a ticket for the same berth', 'bad'); }
    }
  }

  if (scenario === 'late') {
    say('asha', 'hold', on.expiry ? 'Asha holds B2-23 for 5 minutes' : 'Asha holds B2-23');
    say('asha', 'pay', 'Her bank is very slow', 'warn');
    if (on.expiry) {
      say('hold', 'hold', 'Hold expires while the bank is still thinking', 'warn');
      say('ravi', 'hold', 'Ravi holds the same berth');
    } else say('hold', 'ravi', 'Ravi is refused: the hold never expires');
    if (on.expiry) { ticket(); say('ravi', 'db', 'Ravi pays, ticket issued'); }
    say('pay', 'api', 'Asha’s payment finally succeeds', 'warn');
    if (!on.expiry) { ticket(); say('api', 'db', 'Ticket issued to Asha'); }
    else if (on.guard) { s.refunds = 1; say('db', 'asha', 'UPDATE … WHERE hold_id = hers → 0 rows. Refund automatically.', 'guard'); }
    else if (on.unique) { s.refunds = 1; say('db', 'asha', 'UNIQUE(train, date, berth) rejects the second ticket. Refund.', 'guard'); }
    else { ticket(); say('api', 'db', 'Trusts the payment and issues a second ticket', 'bad'); }
  }

  if (scenario === 'walk') {
    say('asha', 'hold', 'Asha holds B2-23');
    say('asha', 'api', 'Her phone dies before paying', 'warn');
    say('ravi', 'api', 'Ravi wants that berth');
    if (on.expiry) {
      say('hold', 'hold', 'Hold expires on its own', 'guard');
      ticket(); say('ravi', 'db', 'Ravi books it');
    } else if (on.hold) { s.stuck = 1; say('hold', 'ravi', 'Still held by a dead phone. The train leaves with it empty.', 'bad'); }
    else { ticket(); say('ravi', 'db', 'No holds at all, so Ravi can book'); }
  }

  if (scenario === 'repeat') {
    say('asha', 'pay', 'Asha pays ₹1,200');
    ticket(); say('pay', 'api', 'Callback: payment OK → ticket issued');
    say('pay', 'api', 'The same callback arrives again', 'warn');
    if (on.idem) say('api', 'db', 'Booking for payment P-88 exists: return the same PNR', 'guard');
    else if (on.unique) say('db', 'api', 'UNIQUE(berth) rejects the duplicate insert', 'guard');
    else { ticket(); say('api', 'db', 'A second ticket and PNR for one payment', 'bad'); }
  }

  return { steps, ok: s.onBerth === 1 && s.stuck === 0 };
}

const nodes = [
  { id: 'users', icon: '🧳', label: 'Travellers', x: 80, y: 200 },
  { id: 'room', icon: '🚪', label: 'Virtual queue', x: 250, y: 200 },
  { id: 'api', icon: '🖥️', label: 'Booking API', x: 440, y: 200 },
  { id: 'cache', icon: '🗺️', label: 'Availability cache', x: 440, y: 60 },
  { id: 'hold', icon: '⏱️', label: 'Berth holds', x: 660, y: 100 },
  { id: 'db', icon: '🗄️', label: 'Bookings DB', x: 660, y: 290 },
  { id: 'shard', icon: '🧩', label: 'Shards by train', x: 870, y: 290 },
  { id: 'pay', icon: '💳', label: 'Payment', x: 870, y: 100 },
  { id: 'queue', icon: '📬', label: 'Ticket + SMS queue', x: 440, y: 350 },
];
const edges = [['users', 'room'], ['room', 'api'], ['users', 'api', ['room']], ['api', 'cache'], ['api', 'hold'], ['api', 'db'], ['api', 'pay'], ['db', 'shard'], ['api', 'queue']];

export default {
  id: 'rail', icon: '🚆', name: 'Rail Rush', accent: '#4cc9f0',
  tag: 'Tatkal-style 10 AM booking',
  headline: '10:00:00 AM. Half a million people. 72 berths a coach.',
  story: 'A last-minute quota opens at one exact second. Everyone searches, refreshes and grabs the same trains. A berth sold twice means two families on one bunk at midnight.',
  facts: [['Opening burst', '100k req/s'], ['Hold time', '5 minutes'], ['Berth rule', 'One passenger only']],
  nodes, edges,
  grow: {
    start: ['users', 'api', 'db', 'pay'],
    stages: [
      { hot: 'db', traffic: 'One station counter online', title: 'Two passengers, one berth', symptom: 'Both saw it free and both paid.',
        options: [
          { name: 'UNIQUE(train, date, berth) in the database', right: true, why: 'The last line of defence. Whatever else you add later, the database can never hold two passengers for one berth.' },
          { name: 'Lock in the application’s memory', why: 'Works until you run a second API server, which has its own memory.' },
          { name: 'Refresh the berth map faster', why: 'Narrows the window, never closes it.' },
        ] },
      { hot: 'db', traffic: '2k req/s', title: 'Buyers pay, then learn the berth is gone', symptom: 'The unique rule works, so hundreds of refunds a day.',
        add: ['hold'], options: [
          { name: 'Temporary holds with expiry', right: true, why: 'Claim before paying. The claim frees itself if the buyer disappears.' },
          { name: 'Keep a database transaction open during payment', why: 'A five-minute lock per buyer exhausts connections immediately.' },
          { name: 'Book first, charge later by email', why: 'Seats fill with people who never pay.' },
        ] },
      { hot: 'db', traffic: '15k req/s', title: 'Availability searches crush the database', symptom: '95% of requests only ask “is there a seat?”.',
        add: ['cache'], options: [
          { name: 'Availability cache, seconds old', right: true, why: 'A slightly stale count is fine for browsing. The hold step gives the true answer.' },
          { name: 'Cache the final booking decision', why: 'A stale decision is a double booking.' },
          { name: 'Shard the database now', why: 'These are repeat reads. A cache removes them for a fraction of the effort.' },
        ] },
      { hot: 'api', traffic: '40k req/s', title: 'SMS and PDF tickets slow down booking', symptom: 'The provider takes 2 s and booking waits for it.',
        add: ['queue'], options: [
          { name: 'Queue ticket delivery', right: true, why: 'The booking is committed; delivery can retry on its own.' },
          { name: 'Call the provider twice in parallel', why: 'Two texts, double the cost, same waiting.' },
          { name: 'More database replicas', why: 'The database is not what you are waiting on.' },
        ] },
      { hot: 'db', traffic: '70k req/s', title: 'Booking writes exceed one primary', symptom: 'Indexes are tuned, the machine is the biggest available, and it is still full.',
        add: ['shard'], options: [
          { name: 'Shard by train and date', right: true, why: 'Every transaction for a berth stays on one shard, so the unique rule still works.' },
          { name: 'Shard by user ID', why: 'Two users fighting for a berth would be on different shards, and no one can enforce uniqueness.' },
          { name: 'Multi-primary replication', why: 'Two primaries can each sell the same berth and only find out later.' },
        ] },
      { hot: 'api', traffic: '100k req/s at 10:00', title: 'One famous train is still a hot spot', symptom: 'Sharding spreads trains, not the passengers of one train.',
        add: ['room'], options: [
          { name: 'Virtual queue with fair admission', right: true, why: 'You cannot split one train’s berths, so you control how fast people reach them.' },
          { name: 'More shards', why: 'That train still lives on exactly one of them.' },
          { name: 'Drop the holds to go faster', why: 'You would be back to paying for berths that are gone.' },
        ] },
    ],
  },
  once: {
    actors: [['asha', '👩 Asha'], ['ravi', '👨 Ravi'], ['api', '🖥️ API'], ['hold', '⏱️ Holds'], ['db', '🗄️ DB'], ['pay', '💳 Pay']],
    scenarios: [['two', 'Same berth'], ['late', 'Late payment'], ['walk', 'Buyer vanishes'], ['repeat', 'Callback twice']],
    guards: [
      ['hold', 'Atomic hold', 'SET NX: first one wins'],
      ['expiry', 'Hold expiry', 'Claims free themselves'],
      ['guard', 'Confirm checks hold', 'WHERE hold_id = mine'],
      ['unique', 'Unique berth rule', 'Database backstop'],
      ['idem', 'Idempotent confirm', 'One PNR per payment'],
    ],
    counters: [['tickets', 'Tickets issued'], ['onBerth', 'People on B2-23'], ['refunds', 'Refunds'], ['stuck', 'Berths stuck']],
    target: null,
    lesson: 'A hold is a promise that expires. Always re-check it when you confirm, because money can arrive after the promise has ended.',
    // the guards a scenario needs before its bug can even appear
    preset: { late: { expiry: true }, walk: { hold: true } },
    run,
  },
  surge: {
    unit: 'requests/s', max: 100000, start: 3000, sloMs: 600,
    flows: [
      { id: 'search', label: 'searches', share: 0.9, path: ['room', 'api', 'cache', 'db'] },
      { id: 'book', label: 'bookings', share: 0.1, path: ['room', 'api', 'hold', 'db', 'queue'] },
    ],
    nodes: [
      { id: 'room', cap: 20000, cost: 4, ms: 5, max: 3, buffer: true },
      { id: 'api', cap: 2500, cost: 2, ms: 30, required: true, max: 40 },
      { id: 'cache', cap: 30000, cost: 3, ms: 2, max: 5, absorb: { search: 0.97 } },
      { id: 'hold', cap: 25000, cost: 3, ms: 1, max: 3, absorb: { book: 0.6 } },
      { id: 'db', cap: 2000, cost: 12, ms: 14, required: true, max: 1 },
      { id: 'shard', cap: Infinity, cost: 11, ms: 0, max: 6, boosts: 'db' },
      { id: 'queue', cap: 5000, cost: 2, ms: 3, max: 3, buffer: true },
    ],
  },
  decide: [
    ['Unique constraint', 'Something must never happen twice. Day one.', 'Never skip it.', 'The rows are on different shards.'],
    ['Hold with expiry', 'A human needs minutes between choosing and paying.', 'Choose and pay are one instant step.', 'Confirm does not re-check the hold.'],
    ['Availability cache', 'Browsing outnumbers buying many times over.', 'The answer decides who gets the berth.', 'Users treat a cached count as a promise.'],
    ['Sharding', 'One primary cannot take the writes.', 'The load is reads, or one hot train.', 'The shard key splits things that must be checked together.'],
    ['Virtual queue', 'A hot item cannot be split further.', 'Load spreads evenly and you can add servers.', 'Admission looks unfair or has no estimate.'],
  ],
};
