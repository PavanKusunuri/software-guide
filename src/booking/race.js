// "Two people, one seat": a tiny discrete-event model of four ways to claim a seat.
// Times are illustrative. The point is the ordering: what each request can see, and when.

export const ROWS = ['A', 'B', 'C', 'D', 'E'];
export const COLS = 8;
export const SEATS = ROWS.length * COLS;
export const seatName = (i) => `${ROWS[Math.floor(i / COLS)]}${(i % COLS) + 1}`;

const WINDOW = 200; // ms over which the crowd arrives
const WORK = 40; // ms between "I read the seat" and "I write it"
const READ = 5;
const MEMORY = 1; // ms for an in-memory SET NX

export const STRATEGIES = {
  naive: {
    label: 'Check, then write',
    short: 'No protection',
    code: "SELECT status FROM seat WHERE id = 'C4';   -- 'AVAILABLE'\n-- … application thinks …\nUPDATE seat SET status = 'BOOKED' WHERE id = 'C4';",
    blurb: 'Both requests can read “available” before either writes. Looks fine in testing, sells the same seat twice under load.',
    safe: false,
  },
  pessimistic: {
    label: 'Pessimistic row lock',
    short: 'SELECT … FOR UPDATE',
    code: "BEGIN;\nSELECT status FROM seat WHERE id = 'C4' FOR UPDATE;  -- others wait here\nUPDATE seat SET status = 'BOOKED' WHERE id = 'C4';\nCOMMIT;",
    blurb: 'Correct. The database makes rivals wait their turn, but every waiter holds a connection. Never keep this lock open while the user pays.',
    safe: true,
  },
  optimistic: {
    label: 'Conditional update',
    short: 'WHERE status = AVAILABLE',
    code: "UPDATE seat SET status = 'BOOKED', version = version + 1\n WHERE id = 'C4' AND status = 'AVAILABLE';\n-- 1 row changed: you won.  0 rows: someone beat you.",
    blurb: 'Correct and nobody queues: the check and the write are one atomic statement. Losers may only find out after doing work.',
    safe: true,
  },
  redis: {
    label: 'In-memory hold + DB guard',
    short: 'SET NX PX',
    code: "SET seat:{show42}:C4 <my-token> NX PX 480000\n-- OK: seat is yours for 8 minutes.  nil: already held.\n-- Final write is still guarded by a UNIQUE(show_id, seat_id) rule.",
    blurb: 'Losers are turned away in about a millisecond and never touch the database. The hold expires by itself if the buyer walks away.',
    safe: true,
  },
};

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Everyone wants the middle of the hall.
const WEIGHTS = Array.from({ length: SEATS }, (_, i) => {
  const r = Math.floor(i / COLS);
  const c = i % COLS;
  const dr = Math.abs(r - (ROWS.length - 1) / 2);
  const dc = Math.abs(c - (COLS - 1) / 2);
  return 1 / (1 + dr * dr + dc * dc * 0.6) ** 1.4;
});
const WEIGHT_SUM = WEIGHTS.reduce((a, b) => a + b, 0);

export function makeCrowd(n, seed) {
  const rand = rng(seed);
  return Array.from({ length: n }, (_, id) => {
    let pick = rand() * WEIGHT_SUM;
    let seat = 0;
    while (seat < SEATS - 1 && pick > WEIGHTS[seat]) pick -= WEIGHTS[seat++];
    return { id, seat, at: Math.round(rand() * WINDOW) };
  }).sort((a, b) => a.at - b.at || a.id - b.id);
}

export function runRace(strategy, crowd) {
  const events = []; // { t, seat, kind: 'wait' | 'hold' | 'book' | 'reject' }
  const bookings = Array(SEATS).fill(0);
  const soldAt = Array(SEATS).fill(Infinity); // when the first booking commits
  const lockFree = Array(SEATS).fill(0);
  const waits = [];
  const loserLatency = [];
  let dbTx = 0;
  let rejected = 0;

  const reject = (t, bot) => {
    rejected += 1;
    loserLatency.push(t - bot.at);
    events.push({ t, seat: bot.seat, kind: 'reject' });
  };
  const book = (t, bot) => {
    bookings[bot.seat] += 1;
    soldAt[bot.seat] = Math.min(soldAt[bot.seat], t);
    events.push({ t, seat: bot.seat, kind: 'book' });
  };

  for (const bot of crowd) {
    const { seat, at } = bot;
    if (strategy === 'naive') {
      dbTx += 1;
      if (soldAt[seat] <= at) reject(at + READ, bot);
      else book(at + WORK, bot); // saw "available" — writes no matter what happened meanwhile
    } else if (strategy === 'pessimistic') {
      dbTx += 1;
      const start = Math.max(at, lockFree[seat]);
      if (start > at) {
        waits.push([at, start]);
        events.push({ t: at, seat, kind: 'wait' });
      }
      if (soldAt[seat] <= start) {
        lockFree[seat] = start + READ;
        reject(start + READ, bot);
      } else {
        lockFree[seat] = start + WORK;
        book(start + WORK, bot);
      }
    } else if (strategy === 'optimistic') {
      dbTx += 1;
      if (soldAt[seat] <= at) reject(at + READ, bot);
      else if (soldAt[seat] === Infinity) book(at + WORK, bot);
      else reject(at + WORK, bot); // conditional update matches 0 rows
    } else {
      if (lockFree[seat] > 0) reject(at + MEMORY, bot);
      else {
        lockFree[seat] = at + MEMORY;
        events.push({ t: at + MEMORY, seat, kind: 'hold' });
        dbTx += 1;
        book(at + MEMORY + WORK, bot);
      }
    }
  }

  events.sort((a, b) => a.t - b.t);

  let maxWaiting = 0;
  for (const [from] of waits) {
    const n = waits.filter(([a, b]) => a <= from && b > from).length;
    maxWaiting = Math.max(maxWaiting, n);
  }

  const issued = bookings.reduce((a, b) => a + b, 0);
  const seatsSold = bookings.filter((b) => b > 0).length;
  const avg = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

  return {
    events,
    duration: events.length ? events[events.length - 1].t : 0,
    stats: {
      people: crowd.length,
      issued,
      seatsSold,
      doubleSold: issued - seatsSold,
      rejected,
      dbTx,
      maxWaiting,
      loserMs: Math.round(avg(loserLatency)),
    },
  };
}

// Slow motion: Asha and Ravi both tap seat C4. Each step says who acts and what the seat looks like.
export const DUEL = {
  naive: [
    { who: 'a', seat: 'free', text: 'Asha reads C4: AVAILABLE.' },
    { who: 'b', seat: 'free', text: 'Ravi reads C4 a few milliseconds later: also AVAILABLE. Nothing has been written yet.' },
    { who: 'a', seat: 'sold', a: 'won', text: 'Asha writes BOOKED and gets a ticket.' },
    { who: 'b', seat: 'double', a: 'won', b: 'won', text: 'Ravi still believes the seat is free, writes BOOKED over it, and gets a ticket too. Two tickets, one seat.' },
  ],
  pessimistic: [
    { who: 'a', seat: 'locked', text: 'Asha runs SELECT … FOR UPDATE and locks the row.' },
    { who: 'b', seat: 'locked', b: 'waiting', text: 'Ravi runs the same query. The database parks it: Ravi waits, holding a connection.' },
    { who: 'a', seat: 'sold', a: 'won', b: 'waiting', text: 'Asha writes BOOKED and commits. The lock is released.' },
    { who: 'b', seat: 'sold', a: 'won', b: 'lost', text: 'Ravi’s query finally returns, sees BOOKED, and is told to pick another seat.' },
  ],
  optimistic: [
    { who: 'a', seat: 'free', text: 'Asha reads C4: AVAILABLE.' },
    { who: 'b', seat: 'free', text: 'Ravi reads C4: AVAILABLE. No locks, nobody waits.' },
    { who: 'a', seat: 'sold', a: 'won', text: 'Asha’s UPDATE … WHERE status = ‘AVAILABLE’ changes 1 row. Asha won.' },
    { who: 'b', seat: 'sold', a: 'won', b: 'lost', text: 'Ravi’s identical UPDATE matches 0 rows, because the status is no longer AVAILABLE. Ravi is told the seat is gone.' },
  ],
  redis: [
    { who: 'a', seat: 'held', text: 'Asha: SET seat:C4 NX PX → OK. The seat is held with a countdown.' },
    { who: 'b', seat: 'held', b: 'lost', text: 'Ravi: the same command returns nil within about a millisecond. No database call at all.' },
    { who: 'a', seat: 'held', b: 'lost', text: 'Asha pays. The hold keeps C4 safe while the payment runs.' },
    { who: 'a', seat: 'sold', a: 'won', b: 'lost', text: 'The booking is written with a UNIQUE(show, seat) guard, and the hold becomes a permanent SOLD marker, only if its token is still Asha’s.' },
  ],
};
