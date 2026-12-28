import lru from './java/lru/LruCache.java?raw';
import parking from './java/parking/ParkingLot.java?raw';
import elevator from './java/elevator/ElevatorSystem.java?raw';
import ratelimit from './java/ratelimit/RateLimiter.java?raw';
import splitwise from './java/splitwise/ExpenseService.java?raw';
import vending from './java/vending/VendingMachine.java?raw';
import scheduler from './java/scheduler/JobScheduler.java?raw';

const java = (title, src) => ({ title, lang: 'java', src: src.replace(/^package .*;\n+/, '') });

export const STEPS = [
  { t: 'Clarify', min: 5, d: 'Agree on 4 or 5 features and say what you leave out. Ask about scale, concurrency and what is likely to change.', say: '“Can I assume one building with several floors, and leave out online booking for now?”' },
  { t: 'Find the entities', min: 5, d: 'Underline the nouns and verbs. Nouns that hold data become classes. Verbs become methods on the class that owns the data.', say: '“I see Vehicle, Spot, Ticket and ParkingLot. A Spot knows whether it is free, so parking belongs there.”' },
  { t: 'Draw the relations', min: 5, d: 'Has-a, uses, implements. Prefer composition over inheritance. Keep it to 5–8 boxes.', say: '“ParkingLot has many Spots. Pricing varies, so I will put it behind an interface.”' },
  { t: 'Write the API', min: 5, d: 'Public method signatures first, with errors and return types. The interviewer can still change direction cheaply.', say: '“enter returns an optional Ticket, because the lot can be full. That is not an exception.”' },
  { t: 'Code the core', min: 20, d: 'Start with the hardest flow, not the getters. Keep it running in your head as you type.', say: '“I will write enter and exit completely, then the pricing.”' },
  { t: 'Test and extend', min: 5, d: 'Walk through one normal case, one edge case and one race. Then show where a new requirement would plug in.', say: '“If two gates pick the same spot, compareAndSet lets only one win, and the other tries the next.”' },
];

export const RUBRIC = [
  { t: 'Weak', c: 'bad', d: ['Starts coding in the first minute', 'One God class with a long if/else on type', 'Public mutable fields', 'Names a pattern without a reason'] },
  { t: 'Good', c: 'warn', d: ['Clarifies, then lists classes', 'Clear responsibilities, private state', 'Working code for the main flow', 'Handles the obvious edge cases'] },
  { t: 'Strong', c: 'ok', d: ['Names what is likely to change and isolates exactly that', 'Thinks about concurrency without being asked', 'Injects the clock and strategies, so it can be tested', 'Says what was left out, and why'] },
];

export const SOLID = [
  {
    s: 'S', t: 'Single responsibility', d: 'A class should have one reason to change.', change: 'Accounting wants the invoice as a PDF.',
    badHit: ['Invoice (which also contains the tax rules)'], goodHit: ['new PdfRenderer'], badNote: 'You edit the class that calculates money in order to change a layout. A mistake there breaks billing.', goodNote: 'The calculation is not touched, so it cannot break.',
    bad: `class Invoice {
  Money total() { ... }          // business rule
  void saveToDb() { ... }        // storage
  String toHtml() { ... }        // presentation
}`,
    good: `class Invoice { Money total() { ... } }
class InvoiceRepository { void save(Invoice i) { ... } }
interface InvoiceRenderer { byte[] render(Invoice i); }
class HtmlRenderer implements InvoiceRenderer { ... }`,
  },
  {
    s: 'O', t: 'Open / closed', d: 'Add behaviour by adding code, not by editing working code.', change: 'Marketing launches a “buy 2, get 1” discount.',
    badHit: ['DiscountService (the shared if/else)', 'every test of the old discounts'], goodHit: ['new BuyTwoGetOne'], badNote: 'Each new rule edits the same method, and all old rules are at risk again.', goodNote: 'One new class. The old ones stay closed.',
    bad: `long apply(String type, Cart c) {
  if (type.equals("PERCENT")) return ...;
  else if (type.equals("FLAT")) return ...;
  // the next one goes here, and the next...
}`,
    good: `interface Discount { long apply(Cart c); }
record Percent(int pc) implements Discount { ... }
record Flat(long off) implements Discount { ... }

long total = discount.apply(cart);`,
  },
  {
    s: 'L', t: 'Liskov substitution', d: 'A subtype must work everywhere the parent works, without surprises.', change: 'Someone passes a read-only file to the code that saves files.',
    badHit: ['every caller of write() needs a try/catch or an instanceof'], goodHit: ['nothing: the compiler refuses the call'], badNote: 'The subclass breaks the promise that write() works. The failure appears at run time.', goodNote: 'The type says what is possible, so the mistake cannot be written.',
    bad: `class File { void write(byte[] b) { ... } }

class ReadOnlyFile extends File {
  void write(byte[] b) {
    throw new UnsupportedOperationException();
  }
}`,
    good: `interface Readable { byte[] read(); }
interface Writable extends Readable { void write(byte[] b); }

class ReadOnlyFile implements Readable { ... }
class DiskFile implements Writable { ... }

void save(Writable f) { ... }  // a ReadOnlyFile does not fit`,
  },
  {
    s: 'I', t: 'Interface segregation', d: 'Do not force a class to implement methods it does not need.', change: 'You add a cheap printer that can only print.',
    badHit: ['CheapPrinter gets fake scan() and fax()', 'all printers, when fax() changes'], goodHit: ['new CheapPrinter with one method'], badNote: 'Empty methods lie to their callers.', goodNote: 'Small interfaces combine freely.',
    bad: `interface Machine {
  void print(Doc d);
  void scan(Doc d);
  void fax(Doc d);
}`,
    good: `interface Printer { void print(Doc d); }
interface Scanner { void scan(Doc d); }

class CheapPrinter implements Printer { ... }
class OfficeMachine implements Printer, Scanner { ... }`,
  },
  {
    s: 'D', t: 'Dependency inversion', d: 'Business code depends on an interface, and the details implement it.', change: 'You want to unit-test OrderService without sending real SMS messages.',
    badHit: ['OrderService', 'a real SMS account for the tests'], goodHit: ['new FakeNotifier in the test folder'], badNote: 'The service creates its own dependency, so nobody can replace it.', goodNote: 'Pass the dependency in. Production gets the real one and tests get a fake.',
    bad: `class OrderService {
  private final TwilioClient sms = new TwilioClient(KEY);

  void place(Order o) { ...; sms.send(o.phone(), "Thanks!"); }
}`,
    good: `interface Notifier { void notify(User u, String text); }

class OrderService {
  private final Notifier notifier;
  OrderService(Notifier n) { this.notifier = n; }

  void place(Order o) { ...; notifier.notify(o.user(), "Thanks!"); }
}`,
  },
];

/* diagram: boxes sit on a grid [col, row]; edges: has | uses | is */
export const PROBLEMS = [
  {
    id: 'lru', n: 3, icon: '🗃️', title: 'LRU cache', tagline: 'Two data structures that fix each other’s weakness.', level: 'Warm-up', time: '25 min',
    ask: 'Design a cache with a fixed capacity. `get` and `put` must both be O(1). When it is full, remove the entry that has not been used for the longest time.',
    clarify: [['Does a read count as a use?', 'Yes, both get and put.'], ['What does get return for a missing key?', 'null (LeetCode uses −1).'], ['Several threads?', 'Start simple, then make it thread-safe.']],
    boxes: [['LruCache', 0, 0, ['capacity', 'get(key)', 'put(key, value)']], ['HashMap', 1, 0, ['key → Node', 'finds in O(1)']], ['Node', 1, 1, ['key, value', 'prev, next']], ['Doubly linked list', 0, 1, ['head = newest', 'tail = oldest']]],
    edges: [[0, 1, 'has'], [0, 3, 'has'], [1, 2, 'has'], [3, 2, 'has']],
    decisions: [['Why both structures?', 'The map finds a node at once but knows no order. The list knows the order but cannot search. Together each operation is O(1).'], ['Why doubly linked?', 'To unlink a node you need its previous neighbour without walking the list.'], ['Why does a node store its key?', 'When you evict the tail you must also delete it from the map.'], ['Why sentinel nodes?', 'A fake head and tail remove all null checks, which is where most bugs in this question come from.']],
    code: java('LruCache.java', lru),
    extend: [['Make it faster under many threads.', 'One lock is the bottleneck, because even reads change the order. Split the cache into 16 segments by key hash, each with its own lock and list. Eviction is then only approximately LRU. Caffeine goes further and records reads in buffers that are applied later.'], ['Add expiry (TTL).', 'Store an expiry time in the node and check it on read. A background task removes entries nobody reads, using a priority queue or a timing wheel.'], ['Change it to LFU.', 'Keep a count per key, and a map from count to a list of keys in order of use. Track the lowest count. Eviction takes the oldest key in that list, so it is still O(1).']],
    mistakes: ['Updating the value but forgetting to move the node to the front.', 'Removing from the list but not from the map: a memory leak.', 'Saying “I would use LinkedHashMap” and stopping. Mention it, then write it by hand.'],
    quiz: { q: 'Why is a hash map plus an array of keys not enough?', options: ['Arrays cannot store strings', 'Moving a key to the front of an array is O(n)', 'Hash maps are not thread-safe', 'Arrays use more memory'], answer: 1, why: 'All elements in between must shift. A linked node can be moved by changing a few pointers.' },
  },
  {
    id: 'parking', n: 4, icon: '🅿️', title: 'Parking lot', tagline: 'The most asked question. The trap is two gates and one free spot.', level: 'Core', time: '45 min',
    ask: 'Design a parking lot with several floors and different spot sizes. Vehicles enter, get a ticket, and pay when they leave.',
    clarify: [['Which vehicles?', 'Bike, car, truck. A small vehicle may use a larger spot.'], ['How is the price calculated?', 'Per started hour, by type. Expect it to change.'], ['How many gates?', 'Several, working at the same time.'], ['Out of scope?', 'Reservations, payment provider, number-plate cameras.']],
    boxes: [['ParkingLot', 1, 0, ['enter(vehicle)', 'exit(ticketId)']], ['Spot', 0, 1, ['id, floor, size', 'tryPark(), leave()']], ['Ticket', 0, 0, ['id, entry time', 'vehicle, spot']], ['«interface» SpotStrategy', 2, 0, ['order(spots, vehicle)']], ['«interface» PricingStrategy', 2, 1, ['price(vehicle, stay)']], ['HourlyPricing', 1, 1, ['rate per type']]],
    edges: [[0, 1, 'has'], [0, 2, 'has'], [0, 3, 'uses'], [0, 4, 'uses'], [5, 4, 'is']],
    decisions: [['Who guards against double parking?', 'The Spot itself, with one atomic compareAndSet. A check in ParkingLot followed by an update would be a race.'], ['Why Strategy for price and spot?', 'These two are what the business will change. Everything else stays simple.'], ['Why no class per vehicle type?', 'Car, Bike and Truck behave the same. Only data differs, so an enum is enough. Inheritance here is a common over-design.'], ['Why inject the clock?', 'So that a test can “wait” three hours in a millisecond.']],
    code: java('ParkingLot.java', parking),
    extend: [['1,000 spots and many gates: is scanning the list fine?', 'For 1,000, yes. For speed, keep a concurrent queue of free spots per size and poll from it. Then enter is O(1), and leaving puts the spot back.'], ['Add electric charging.', 'Give Spot a set of features and Vehicle a set of needs. `fits` checks both. No new subclasses.'], ['Several buildings, online reservations.', 'Now it is a system design question: a database row per spot and time slot, a hold with an expiry, and an idempotent payment. See the Ticket Booking case study.']],
    mistakes: ['A Vehicle hierarchy with empty subclasses.', 'Making ParkingLot a singleton without being asked. It makes testing harder.', 'Using double for money.', 'Charging a lost or reused ticket twice.'],
    quiz: { q: 'Two gates see the same free spot. What makes the solution correct?', options: ['A synchronized getter', 'Checking isFree() twice', 'Putting cars in a queue', 'compareAndSet(null, vehicle) on the spot'], answer: 3, why: 'Check and update happen as one atomic step, so exactly one gate succeeds and the other tries the next spot.' },
  },
  {
    id: 'elevator', n: 5, icon: '🛗', title: 'Elevator system', tagline: 'A scheduling problem dressed as a class diagram.', level: 'Core', time: '45 min',
    ask: 'Design the control software for a building with several elevators. People press up or down in the hallway and choose a floor inside.',
    clarify: [['One or several elevators?', 'Several, with shared hallway buttons.'], ['What should we optimise?', 'Waiting time, and nobody may be forgotten.'], ['Do the hallway buttons have a direction?', 'Yes: up and down.'], ['Out of scope?', 'Weight, fire mode, door sensors. Mention them.']],
    boxes: [['ElevatorSystem', 1, 0, ['call(floor, direction)', 'select(elevator, floor)', 'step()']], ['Elevator', 0, 1, ['floor, direction', 'up / down stops', 'step(), cost()']], ['«interface» Dispatcher', 2, 0, ['choose(elevators, call)']], ['CheapestFirst', 2, 1, ['lowest cost()']], ['«enum» Direction', 0, 0, ['UP, DOWN, IDLE']]],
    edges: [[0, 1, 'has'], [0, 2, 'uses'], [3, 2, 'is'], [1, 4, 'uses'], [3, 1, 'uses']],
    decisions: [['Why LOOK and not first come, first served?', 'FCFS would travel 1 → 10 → 2 → 9. LOOK serves everything on the way and then turns, like a bus. Nobody starves.'], ['Why two sorted sets?', 'Someone on floor 6 going down should not be picked up on the way up. Two TreeSets make “next stop ahead” an O(log n) question.'], ['Why is dispatching separate?', 'One class decides which elevator, the other how it moves. You can change either alone.'], ['Why step() and not threads?', 'A clock tick makes the logic deterministic and easy to test. A timer calls it in production.']],
    code: java('ElevatorSystem.java', elevator),
    extend: [['A 60-floor tower at 9 in the morning.', 'Use zones (some elevators serve only floors 1–30), send idle ones to the lobby, and group people by destination: they choose the floor in the hallway and are told which elevator to take. That is a new Dispatcher.'], ['An elevator breaks down.', 'Mark it out of service, take its hallway calls back and dispatch them again. Its cabin calls cannot be moved.']],
    mistakes: ['Ignoring the direction of hallway calls.', 'A plain queue of floors.', 'Sending the nearest elevator even though it is moving away.', 'Spending 15 minutes on doors and buttons before the algorithm.'],
    quiz: { q: 'The elevator is at 3 going up, with stops at 5 and 9. Someone on 6 wants to go down. When are they picked up with LOOK?', options: ['On the way down from 9', 'Immediately, on the way up', 'After the elevator is idle', 'Only by another elevator'], answer: 0, why: 'The call is in the “down” set. The elevator finishes going up, turns at 9 and stops at 6.' },
  },
  {
    id: 'ratelimit', n: 6, icon: '🚦', title: 'Rate limiter', tagline: 'Small code, deep follow-up questions.', level: 'Core', time: '35 min',
    ask: 'Write a class with `allow(key)` that returns false when a client sends too many requests.',
    clarify: [['Are short bursts all right?', 'Yes: token bucket. If not: sliding window.'], ['One server or many?', 'One first. Then discuss many.'], ['Same limit for everyone?', 'Start with one, then per plan.'], ['How many keys?', 'Millions, so memory matters.']],
    boxes: [['«interface» RateLimiter', 1, 0, ['allow(key): boolean']], ['TokenBucket', 0, 1, ['capacity, refill rate', '2 numbers per key']], ['SlidingWindowLog', 1, 1, ['limit, window', 'timestamps per key']], ['Clock (LongSupplier)', 2, 1, ['now in nanoseconds']]],
    edges: [[1, 0, 'is'], [2, 0, 'is'], [2, 3, 'uses']],
    decisions: [['Why no timer that adds tokens?', 'A million keys would mean a million updates per tick. Calculating the refill from the elapsed time gives the same result with no work for idle clients.'], ['Where is the lock?', 'On the bucket of one key. Different clients never wait for each other.'], ['Why nanoTime and not currentTimeMillis?', 'The wall clock can jump when it is synchronised. nanoTime only moves forward.'], ['Which algorithm?', 'Token bucket: cheap, allows bursts. Log: exact, costs memory for each request. Two window counters weighted by time are a good middle way.']],
    code: java('RateLimiter.java', ratelimit),
    extend: [['Now there are 20 servers.', 'Move the bucket to Redis and do read-refill-take in one Lua script, so it is atomic. To save the round trip, each server can take tokens in batches of 50 and be slightly inexact.'], ['What if Redis is down?', 'Decide in advance. For a public API usually fail open with a local limiter. For login attempts, fail closed.'], ['The map grows forever.', 'Remove a bucket once it would be full again, because a full bucket equals a new one.']],
    mistakes: ['Fixed windows without mentioning that twice the limit can pass at the edge.', 'Check and update in two separate steps.', 'One global lock.', 'Forgetting to say what the client sees: status 429 with Retry-After.'],
    quiz: { q: 'Capacity 10, refill 2 per second. A client was silent for a minute and sends 50 requests at once. How many pass?', options: ['50', '120', '10', '2'], answer: 2, why: 'Tokens stop at the capacity. A minute of refill is 120, but the bucket holds only 10.' },
  },
  {
    id: 'splitwise', n: 7, icon: '💸', title: 'Splitwise', tagline: 'Share costs without losing a single paisa.', level: 'Core', time: '45 min',
    ask: 'Friends share expenses. Someone pays, and the cost is split equally, by exact amounts or by percentage. Show who owes whom, with as few payments as possible.',
    clarify: [['How can an expense be split?', 'Equal, exact, percent. More may come.'], ['How do we round?', 'The parts must add up exactly to the total.'], ['Fewest payments or keep the original debts?', 'Few payments. A greedy result is fine.'], ['Several currencies?', 'Out of scope, but amounts would need one.']],
    boxes: [['ExpenseService', 1, 0, ['net balance per person', 'addExpense(), settle()', 'simplify()']], ['«interface» SplitStrategy', 1, 1, ['split(total): parts']], ['EqualSplit', 0, 1, ['people']], ['ExactSplit', 0, 0, ['amount per person']], ['PercentSplit', 2, 1, ['percent per person']], ['Transfer', 2, 0, ['from, to, amount']]],
    edges: [[0, 1, 'uses'], [2, 1, 'is'], [3, 1, 'is'], [4, 1, 'is'], [0, 5, 'uses']],
    decisions: [['Why whole paise and not double?', '0.1 + 0.2 is not 0.3 in floating point. Money is counted in the smallest unit.'], ['Who gets the extra paisa?', '100.00 ÷ 3 leaves one over. The first person takes it. Any rule will do, as long as the sum is right.'], ['Why store only net balances?', 'One number per person is enough to settle. Keep the expenses as history for display.'], ['Is the greedy result minimal?', 'Not always. The true minimum is NP-hard. Greedy needs at most n − 1 payments, and saying this earns points.']],
    code: java('ExpenseService.java', splitwise),
    extend: [['Someone edits an old expense.', 'Do not change it. Add a reversing entry and a new one, like in accounting. The history stays honest, and balances can be recalculated.'], ['Two people add expenses at once.', 'In a database: insert the expense and update the balances in one transaction, with an idempotency key so that a double tap counts once.']],
    mistakes: ['Losing the rounding remainder.', 'Storing a full matrix of who owes whom and trying to keep it consistent.', 'Changing balances before the split is validated.', 'An if/else on the split type.'],
    quiz: { q: '₹100.00 is split equally among three. What should be stored, in paise?', options: ['3333.33 each', '3334, 3333, 3333', '3333 each', '3334 each'], answer: 1, why: 'Only this adds up to 10,000 paise. The third option silently loses one paisa each time.' },
  },
  {
    id: 'vending', n: 8, icon: '🥤', title: 'Vending machine', tagline: 'The State pattern, for once with a good reason.', level: 'Core', time: '40 min',
    ask: 'Design a vending machine: insert coins, choose a product, get the product and the change. Handle everything that can go wrong.',
    clarify: [['Which payments?', 'Coins now, cards later.'], ['What if exact change is impossible?', 'Refuse the sale and keep the credit.'], ['Can the user cancel?', 'Yes, with a full refund.'], ['Who refills it?', 'An operator loads slots and coins.']],
    boxes: [['VendingMachine', 1, 0, ['insert(), select(), cancel()', 'credit, coins']], ['«interface» State', 2, 0, ['refuses all by default']], ['Slot', 0, 0, ['product, price, count']], ['Idle', 0, 1, ['insert → HasMoney']], ['HasMoney', 1, 1, ['select, cancel → Idle']], ['OutOfService', 2, 1, ['nothing works']]],
    edges: [[0, 1, 'has'], [0, 2, 'has'], [3, 1, 'is'], [4, 1, 'is'], [5, 1, 'is']],
    decisions: [['Why the State pattern?', 'The same button means different things in different situations. With a flag, every method would begin with the same if/else, and a new state would touch them all.'], ['Why default methods that throw?', 'A new state is safe from the start: it only allows what it overrides.'], ['Why calculate change first?', 'If the machine cannot give change, it must find out before the product falls.'], ['Why not greedy change?', 'For 60 with one 50 and three 20s, greedy takes 50 and gets stuck. Backtracking finds 20 + 20 + 20.']],
    code: java('VendingMachine.java', vending),
    extend: [['Add card payment.', 'A PaymentMethod interface with authorise, capture and cancel. Authorise when a product is chosen, capture only after the sensor confirms it fell.'], ['Power fails between payment and delivery.', 'Write each step to a small log on disk. After a restart, finish or refund what is open. It is the write-ahead log idea from CS Fundamentals.']],
    mistakes: ['Booleans such as hasMoney and isDispensing that can contradict each other.', 'Reducing the stock before checking change.', 'No way to get the money back.'],
    quiz: { q: 'What is the main benefit of State here?', options: ['It runs faster', 'It uses less memory', 'Each state decides which actions are legal, so no flags to combine', 'It is required for coins'], answer: 2, why: 'Illegal combinations cannot be expressed, and a new state does not change the others.' },
  },
  {
    id: 'scheduler', n: 9, icon: '⏰', title: 'Job scheduler', tagline: 'Sleep exactly as long as needed, and wake up early if plans change.', level: 'Hard', time: '45 min',
    ask: 'Write a scheduler that runs a task once after a delay, or repeatedly. Tasks can be added and cancelled from any thread. Do not use ScheduledExecutorService.',
    clarify: [['Can runs of the same job overlap?', 'No. The next run is planned after the previous one ends.'], ['What if a task throws?', 'Log it. The others must continue.'], ['Must jobs survive a restart?', 'Not in this version.'], ['How precise?', 'A few milliseconds.']],
    boxes: [['JobScheduler', 1, 0, ['once(), every()', 'close()']], ['Job', 0, 0, ['task, due time', 'period, cancelled']], ['PriorityQueue', 0, 1, ['earliest first']], ['Timer thread', 1, 1, ['waits for the next due job']], ['Worker pool', 2, 0, ['runs the tasks']], ['Handle', 2, 1, ['cancel()']]],
    edges: [[0, 2, 'has'], [2, 1, 'has'], [0, 3, 'has'], [0, 4, 'has'], [0, 5, 'uses']],
    decisions: [['How does the timer wait?', 'Not with sleep(100) in a loop. It waits on a condition for exactly the time until the next job. Adding an earlier job signals it to look again.'], ['Why separate workers?', 'A slow task on the timer thread would delay all others.'], ['Why cancel lazily?', 'Removing from the middle of a heap is O(n). A flag is O(1), and the job is dropped when its time comes.'], ['Why catch exceptions?', 'Otherwise one bad task ends the repetition silently. The JDK’s own scheduler stops repeating a task that throws, which surprises many people.']],
    code: java('JobScheduler.java', scheduler),
    extend: [['Make it distributed and durable.', 'Store jobs in a table with next_run_at. Workers claim due rows with FOR UPDATE SKIP LOCKED and a lease. If a worker dies, the lease ends and another takes over. Tasks may run twice, so they must be idempotent.'], ['A million timers.', 'Use a timing wheel: buckets per tick, O(1) to add and cancel. Kafka and Netty do this for request timeouts.']],
    mistakes: ['Polling every few milliseconds.', 'Holding the lock while running a task.', '`if` instead of a loop around the wait.', 'Never shutting the threads down, so the program cannot exit.'],
    quiz: { q: 'The timer waits for a job due in 10 s. A new job due in 1 s is added. What must happen?', options: ['Nothing, it runs after 10 s', 'A second timer thread starts', 'The new job runs on the caller’s thread', 'The timer is signalled and calculates its wait again'], answer: 3, why: 'offer() signals the condition, the loop looks at the head of the queue again and now waits only 1 s.' },
  },
];
