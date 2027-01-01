/* Interview Prep 08–12 · Low-level design */
export const LLD = [
  {
    id: 'solid', n: 8, cat: 'lld', icon: '🧱', title: 'SOLID principles',
    tagline: 'Five habits that keep one small change from breaking ten other things.',
    asked: ['Explain SOLID with examples from your own code.', 'What is wrong with this class?', 'What does “open for extension, closed for modification” mean in practice?'],
    short: '**S**: a class should have one reason to change. **O**: add behaviour by adding code, not by editing working code. **L**: a subclass must be usable anywhere its parent is. **I**: many small interfaces beat one big one. **D**: depend on abstractions, not on concrete details. They share one goal: **a change in one place should stay in one place**.',
    idea: [
      "**Single Responsibility.** An `Invoice` class that calculates totals, builds a PDF *and* sends email has three reasons to change: tax rules, design, and the mail provider. Three different people will edit the same file. Split it, and each change touches one small class. “One responsibility” does not mean “one method”; it means one *kind of reason* to change.",
      "**Open/Closed.** If every new discount means another `else if` in `checkout()`, you keep reopening tested code. Instead give each discount a class with the same `apply(total)` method. A new discount is a new file. The Strategy pattern is this principle in action.",
      "**Liskov Substitution.** If `Penguin extends Bird` and `fly()` throws an error, code that works with birds breaks when handed a penguin. The type system says “is a Bird”, but the behaviour says otherwise. Model *what it can do* (a `Flyer` capability), not what it is called in everyday language.",
      "**Interface Segregation.** A `Worker` interface with `code()`, `design()` and `manage()` forces a designer to implement empty methods. Small, focused interfaces mean nobody depends on methods they never use.",
      "**Dependency Inversion.** If `OrderService` creates its own `new MySqlDatabase()`, you cannot test it without MySQL. Let it accept *something that can save orders*, and pass in the real one in production and a fake one in tests. High-level business rules should not know low-level details. Passing it in is called **dependency injection**.",
      "Be honest about the limits too. Applied blindly, SOLID gives you forty tiny files for a twenty-line script. Add an abstraction when a *second* case appears or when you need it for a test, not in case you might need it one day.",
    ],
    terms: [
      { t: 'Coupling', d: 'How much one class must know about another. Lower is better.' },
      { t: 'Cohesion', d: 'How well the things inside a class belong together. Higher is better.' },
      { t: 'Abstraction', d: 'A promise about behaviour (“can save orders”) without saying how.' },
      { t: 'Composition', d: 'Building behaviour by combining objects, often better than inheriting it.' },
    ],
    example: {
      title: 'Spot the smell, name the principle',
      table: {
        head: ['You notice…', 'Principle', 'Fix'],
        rows: [
          ['The class name contains “And” or “Manager”', 'S', 'Split by reason to change'],
          ['A `switch (type)` repeated in several files', 'O', 'One class per type behind one interface'],
          ['`throw new Error("not supported")` in a subclass', 'L', 'Do not inherit; model the capability'],
          ['Empty methods written just to satisfy an interface', 'I', 'Break up the interface'],
          ['`new StripeClient()` inside business logic', 'D', 'Pass it in through the constructor'],
        ],
      },
    },
    tryIt: ['For each letter, read the change request and guess how many files it touches **before** you look.', 'Compare the number of edited files before and after.', 'Find the letter where the “after” version has *more* files. Why is it still better?'],
    code: { title: 'Open/Closed + Dependency Inversion together', lang: 'js', src: `// Each discount is its own small class with the same method
class PercentOff {
  constructor(percent) { this.percent = percent; }
  apply(total) { return total * (1 - this.percent / 100); }
}
class FlatOff {
  constructor(amount) { this.amount = amount; }
  apply(total) { return Math.max(0, total - this.amount); }
}

// Checkout knows nothing about Stripe or about specific discounts
class Checkout {
  constructor(payments, discounts = []) {
    this.payments = payments;
    this.discounts = discounts;
  }
  async pay(total, card) {
    const due = this.discounts.reduce((sum, d) => d.apply(sum), total);
    return this.payments.charge(card, due);
  }
}

// In a test: no network, no real card
const charged = [];
const fakePayments = { charge: async (card, amount) => { charged.push(amount); return 'ok'; } };
const checkout = new Checkout(fakePayments, [new PercentOff(10), new FlatOff(50)]);
await checkout.pay(1000, 'test-card');
console.log(charged);   // [ 850 ]` },
    strong: ['Gives a **before and after** for each letter, not just a definition.', 'Connects them to patterns: O → Strategy, D → dependency injection.', 'Says when *not* to apply them.'],
    mistakes: ['Confusing Dependency **Inversion** (the principle) with dependency **injection** (one way to achieve it).', 'Explaining Liskov as just “use inheritance correctly”.', 'Making an interface for every class, even with a single implementation and no test need.'],
    follow: [
      { q: 'Is a Square a Rectangle?', a: 'In maths, yes. In code, not if `Rectangle` lets you set width and height independently. Code that sets width to 5 and height to 4 expects an area of 20; a Square gives 16 or 25. That breaks Liskov. Make both **immutable** shapes with an `area()` method and the problem goes away.' },
      { q: 'Composition or inheritance?', a: 'Prefer composition. Inheritance fixes the relationship when you write the code and drags in everything the parent has. Use it only for a true, stable “is a” where the child honours every promise of the parent.' },
      { q: 'Do these apply to functional code?', a: 'Yes, in spirit. Small single-purpose functions (S), passing functions as arguments (O and D), and asking only for the parameters you need (I).' },
    ],
    quiz: { q: 'Adding PayPal meant editing a tested 300-line `processPayment()` with a new `else if`. Which principle would have helped most?', options: ['Single Responsibility', 'Open/Closed', 'Liskov Substitution', 'Interface Segregation'], answer: 1, why: 'The code should have been open to a new payment method (a new class) while the existing, tested function stayed closed to edits.' },
  },
  {
    id: 'parking-lot', n: 9, cat: 'lld', icon: '🅿️', title: 'Design a parking lot',
    tagline: 'The most famous low-level design question, and a method that works for all the others.',
    asked: ['Design a parking lot system.', 'Which classes would you create, and what does each one do?', 'How do you stop two cars from getting the same spot?'],
    short: 'First agree the scope: vehicle types, floors, pricing. Then pull out the **nouns** (`ParkingLot`, `Spot`, `Vehicle`, `Ticket`) and the **verbs** (`park`, `leave`). Put the parts likely to change, **how a spot is chosen** and **how the price is calculated**, behind interfaces. Finish with concurrency: claiming a spot must be atomic.',
    idea: [
      "Low-level design interviews test whether you can turn a fuzzy request into tidy code in 45 minutes. The mistake is to start typing classes at once. Use the same five steps every time: **clarify → list entities → define the main operations → write the core flow → handle change and concurrency**.",
      "**Clarify.** Which vehicles? Several floors? Paid by the hour? One entrance or many? Can a motorcycle use a car spot? Two minutes of questions saves you from designing the wrong thing, and the interviewer is listening for it.",
      "**Entities.** A `Spot` has a size and may hold a vehicle. A `Vehicle` has a plate and a size. A `Ticket` records *who, where, when*. `ParkingLot` coordinates. Keep behaviour next to the data it uses: `spot.canFit(vehicle)` belongs in `Spot`, not in a giant manager class.",
      "**What will change?** Ask this out loud. Pricing will change (weekend rates, first 15 minutes free). The rule for choosing a spot will change (nearest to the lift, smallest that fits). Each becomes a **Strategy**, so the lot never needs editing. Things that will not change do not need an interface.",
      "**Concurrency.** Two entrances, one free spot, same millisecond. “Find a free spot, then mark it taken” is two steps, so both gates can find the same one. In one process, guard both steps with a lock. With a shared database, use one conditional update: `UPDATE spots SET vehicle = ? WHERE id = ? AND vehicle IS NULL`. Whoever updates 1 row wins, and the other picks again.",
    ],
    terms: [
      { t: 'Entity', d: 'Something with an identity that lasts: a ticket, a spot.' },
      { t: 'Strategy', d: 'A swappable rule: how to choose a spot, how to price a stay.' },
      { t: 'Invariant', d: 'Something that must always be true: one spot holds at most one vehicle.' },
      { t: 'Enum', d: 'A fixed list of values, such as SMALL, MEDIUM, LARGE.' },
    ],
    stepsTitle: 'The 45-minute method (works for any LLD question)',
    steps: [
      { t: 'Clarify (5 min)', d: 'Write 5 or 6 requirements and say what is **out** of scope.' },
      { t: 'Entities (5 min)', d: 'Nouns become classes. One sentence each on what it is responsible for.' },
      { t: 'Operations (5 min)', d: 'Verbs become methods: `park(vehicle) → ticket`, `leave(ticket) → fee`.' },
      { t: 'Core flow (20 min)', d: 'Write the code for the main path. It should run in your head.' },
      { t: 'Stretch (10 min)', d: 'Concurrency, a new requirement, and how you would test it.' },
    ],
    example: {
      title: 'Who does what',
      table: {
        head: ['Class', 'Knows', 'Does'],
        rows: [
          ['`Vehicle`', 'plate, size', 'nothing else; it is plain data'],
          ['`Spot`', 'id, size, current vehicle', '`canFit()`, `occupy()`, `release()`'],
          ['`Ticket`', 'vehicle, spot, entry time', 'proof of parking'],
          ['`SpotPicker`', 'a rule', '`pick(spots, vehicle)`'],
          ['`Pricing`', 'rates', '`fee(ticket, now)`'],
          ['`ParkingLot`', 'spots, active tickets', '`park()`, `leave()`: coordinates the rest'],
        ],
      },
      outro: 'Fee example: ₹20 for the first hour, ₹10 for each hour after that, part-hours rounded up. A stay of 2 h 10 min counts as 3 hours: 20 + 10 + 10 = **₹40**.',
    },
    tryIt: ['Park two motorcycles with “First free spot”, then try to park a truck and some cars. Who gets turned away?', 'Reset, switch to “Smallest that fits”, and repeat.', 'Move the clock forward by 130 minutes, then click a vehicle to leave. Check the fee by hand.'],
    code: { title: 'The core, with two swappable strategies', lang: 'js', src: `const SIZE = { MOTORCYCLE: 1, CAR: 2, TRUCK: 3 };

class Spot {
  constructor(id, size) { this.id = id; this.size = size; this.vehicle = null; }
  canFit(v) { return !this.vehicle && this.size >= v.size; }
  occupy(v) { if (!this.canFit(v)) throw new Error('Spot not available'); this.vehicle = v; }
  release() { this.vehicle = null; }
}

// Strategy 1: how do we choose a spot?
const smallestFit = {
  pick: (spots, v) => spots.filter((s) => s.canFit(v)).sort((a, b) => a.size - b.size)[0],
};

// Strategy 2: how do we price a stay?
const hourly = (first, next) => ({
  fee: (ticket, now) => {
    const hours = Math.max(1, Math.ceil((now - ticket.entryAt) / 3_600_000));
    return first + (hours - 1) * next;
  },
});

class ParkingLot {
  #tickets = new Map();
  #nextId = 1;
  constructor(spots, picker, pricing) { Object.assign(this, { spots, picker, pricing }); }

  park(vehicle, now = Date.now()) {
    const spot = this.picker.pick(this.spots, vehicle);
    if (!spot) return null;                       // full: the caller decides what to show
    spot.occupy(vehicle);
    const ticket = { id: this.#nextId++, vehicle, spot, entryAt: now };
    this.#tickets.set(ticket.id, ticket);
    return ticket;
  }

  leave(ticketId, now = Date.now()) {
    const ticket = this.#tickets.get(ticketId);
    if (!ticket) throw new Error('Unknown or already used ticket');
    this.#tickets.delete(ticketId);
    ticket.spot.release();
    return this.pricing.fee(ticket, now);
  }
}

const lot = new ParkingLot(
  [new Spot('A1', SIZE.CAR), new Spot('A2', SIZE.MOTORCYCLE)], smallestFit, hourly(20, 10));
const t = lot.park({ plate: 'KA-01', size: SIZE.MOTORCYCLE }, 0);
console.log(t.spot.id, lot.leave(t.id, 130 * 60_000));   // A2 40` },
    strong: ['Asks scope questions first and writes the answers down.', 'Puts exactly **two** things behind strategies, and explains why those two.', 'Handles unhappy paths: lot full, ticket used twice, lost ticket.', 'Raises the two-entrances race without being asked.'],
    mistakes: ['Making `Car`, `Bike` and `Truck` subclasses that differ only in size. A field is enough.', 'One `ParkingLotManager` class that does everything.', 'Spending 30 minutes on a class diagram and never writing `park()`.'],
    follow: [
      { q: 'How would you find a free spot quickly in a lot with 50,000 spots?', a: 'Do not scan. Keep a collection of free spots **per size**: a queue if any spot will do, or a min-heap ordered by distance if nearest matters. Parking takes one out and leaving puts it back.' },
      { q: 'Add electric-car charging.', a: 'Give `Spot` a set of features such as `{charger}` and let a request state what it needs. Add a charging fee as another pricing rule added to the base one (Decorator). No existing class is rewritten, which shows the design holds.' },
      { q: 'How would you test the pricing?', a: 'Pass the time in, as `now` is above, instead of calling the clock inside. Then test the edges: 0 minutes, 59, 60, 61, and a stay over midnight.' },
    ],
    quiz: { q: 'Management wants weekend pricing next month and surge pricing after that. Where should the price logic live?', options: ['Inside `ParkingLot.leave()` with if-statements', 'In `Ticket`', 'Behind a `Pricing` strategy passed to the lot', 'In each `Vehicle` subclass'], answer: 2, why: 'Pricing changes often and for its own reasons. A strategy lets you add a rule without touching parking logic.' },
  },
  {
    id: 'lru-cache', n: 10, cat: 'lld', icon: '♻️', title: 'Design an LRU cache',
    tagline: 'When memory is full, throw out whatever has gone unused the longest.',
    asked: ['Design an LRU cache with O(1) get and put.', 'Why do you need both a map and a linked list?', 'How would you make it thread-safe?'],
    short: 'Combine a **hash map** (find any key instantly) with a **doubly linked list** (keep keys in order of use). On every `get` or `put`, move that key to the front. When the cache is full, remove the key at the back. Both operations take constant time because unlinking a node needs only its two neighbours.',
    idea: [
      "A cache is small and fast, so sooner or later it fills up. **LRU** (least recently used) bets that something you used a moment ago will be used again soon, and something untouched for an hour probably will not. For most workloads that bet pays off.",
      "Why two structures? A hash map finds a key instantly but has no idea which key is oldest. A list keeps the order but finding a key means walking through it. Together, each covers the other’s weakness: the map stores key → **node in the list**, so you jump straight to the node and move it.",
      "Why *doubly* linked? To unlink a node you must connect its previous neighbour to its next one. With only `next` pointers you would have to walk from the start to find the previous one. Two dummy nodes, a `head` and a `tail` that never hold data, remove every “is this the first or last one?” special case.",
      "In JavaScript a `Map` remembers insertion order, so the short version is: delete the key, then set it again. Java’s `LinkedHashMap` has an access-order mode too. Mention the shortcut, then offer to build it by hand, because the interviewer usually wants to see the pointers.",
      "LRU has a famous weakness: **one big scan ruins it**. Read a million rows once for a report and every popular item is pushed out. That is why real systems adjust it: Redis uses an *approximate* LRU that samples a few keys, and also offers LFU, which counts how often a key is used.",
    ],
    terms: [
      { t: 'Hit ratio', d: 'Share of requests answered from the cache.' },
      { t: 'Eviction', d: 'Removing an item to make room.' },
      { t: 'LFU', d: 'Least *frequently* used: evict the item with the fewest uses.' },
      { t: 'TTL', d: 'Time to live: expire after a fixed time, no matter how popular it is.' },
    ],
    example: {
      title: 'Capacity 3, step by step (left = most recent)',
      table: {
        head: ['Operation', 'Result', 'Order afterwards', 'Evicted'],
        rows: [
          ['`put(A) put(B) put(C)`', '', 'C · B · A', ''],
          ['`get(A)`', 'hit', '**A** · C · B', ''],
          ['`put(D)`', '', '**D** · A · C', 'B'],
          ['`get(B)`', 'miss', 'D · A · C', ''],
          ['`put(C)` (update)', '', '**C** · D · A', 'nothing: it was already there'],
        ],
      },
      outro: 'Notice that `get(A)` saved A. Without it, A would have been evicted instead of B.',
    },
    tryIt: ['Fill the cache with A, B, C, then `get A`, then `put D`. Which key leaves?', 'Press “Big scan” and watch popular keys being wiped out.', 'Raise the capacity and compare the hit ratio on the popular workload.'],
    code: { title: 'LRU cache with a map and a doubly linked list', lang: 'js', src: `class LRUCache {
  constructor(capacity) {
    this.capacity = capacity;
    this.map = new Map();                       // key -> node
    this.head = {}; this.tail = {};             // dummies: no special cases
    this.head.next = this.tail;
    this.tail.prev = this.head;
  }
  #unlink(node) { node.prev.next = node.next; node.next.prev = node.prev; }
  #pushFront(node) {
    node.prev = this.head; node.next = this.head.next;
    this.head.next.prev = node; this.head.next = node;
  }
  get(key) {
    const node = this.map.get(key);
    if (!node) return undefined;
    this.#unlink(node); this.#pushFront(node);  // used just now
    return node.value;
  }
  put(key, value) {
    const old = this.map.get(key);
    if (old) { old.value = value; this.#unlink(old); this.#pushFront(old); return; }
    if (this.map.size >= this.capacity) {
      const lru = this.tail.prev;               // the one right before the tail dummy
      this.#unlink(lru);
      this.map.delete(lru.key);                 // this is why a node stores its key
    }
    const node = { key, value };
    this.map.set(key, node); this.#pushFront(node);
  }
}

const c = new LRUCache(3);
c.put('A', 1); c.put('B', 2); c.put('C', 3);
c.get('A'); c.put('D', 4);
console.log(c.get('B'), c.get('A'));   // undefined 1` },
    strong: ['Explains why **neither** structure is enough alone.', 'Uses dummy head and tail nodes.', 'Remembers that updating an existing key must not evict anything.', 'Mentions scan pollution and one alternative (LFU or segmented LRU).'],
    mistakes: ['Forgetting to store the key in the node, so you cannot delete it from the map on eviction.', 'Forgetting that `get` also changes the order.', 'Using an array and `splice`, which is not O(1).'],
    follow: [
      { q: 'How do you make it thread-safe?', a: 'Simplest: one lock around `get` and `put`. Remember `get` *writes*, because it reorders the list, so a read-write lock does not help much. Under heavy load, split the cache into shards by key hash, each with its own lock. Libraries such as Caffeine record accesses in buffers and reorder later.' },
      { q: 'Add a time limit per key.', a: 'Store `expiresAt` in the node and treat an expired node as a miss when it is read. Then clean up in the background, or only on eviction. Lazy expiry alone is correct but wastes memory on keys nobody reads again.' },
      { q: 'How do you turn this into a distributed cache?', a: 'Run many cache servers and choose one per key with **consistent hashing** (lesson 24). Each server does its own LRU. Then discuss replication, hot keys, and what happens to the database when a cache server dies.' },
    ],
    quiz: { q: 'Capacity 2. `put(1)`, `put(2)`, `get(1)`, `put(3)`. Which keys are in the cache?', options: ['2 and 3', '1 and 3', '1 and 2', 'Only 3'], answer: 1, why: '`get(1)` made 1 the most recent, so 2 was the least recently used and was evicted when 3 arrived.' },
  },
  {
    id: 'elevator', n: 11, cat: 'lld', icon: '🛗', title: 'Design an elevator system',
    tagline: 'A state machine with a scheduling problem hiding inside.',
    asked: ['Design the software for an elevator.', 'How does it decide which floor to visit next?', 'How would you handle a building with six lifts?'],
    short: 'Model each lift as a **state machine** (idle, moving, doors open) with a set of stops. Serve stops with the **LOOK** algorithm: keep going in one direction while there are stops ahead, then turn round. Never first-come-first-served, which makes the lift zigzag. For several lifts, add a **dispatcher** that gives each call to the lift with the lowest estimated cost.',
    idea: [
      "There are two kinds of request, and naming them is half the design. A **hall call** comes from someone waiting: “floor 5, going down”. A **car call** comes from inside: “take me to 9”. A hall call has a direction; a car call belongs to one particular lift.",
      "The obvious approach, first come first served, is bad. With requests 9, 2, 8, 3 a lift starting at floor 5 travels 4 + 7 + 6 + 5 = **22 floors**. **LOOK** sweeps instead: up to 8 and 9, then down to 3 and 2, which is 4 + 7 = **11 floors**. Same people, half the travel. Old hard disks moved their heads the same way, where it is known as the elevator algorithm.",
      "LOOK also guarantees nobody waits forever. “Always go to the nearest request” (shortest seek first) sounds clever, but busy lower floors can keep a person on floor 20 waiting indefinitely. That is **starvation**, and it is a good word to use.",
      "The lift itself is a **state machine**: `IDLE → MOVING → DOORS_OPEN → MOVING …`. Writing the allowed transitions down prevents dangerous bugs: you can never go from `DOORS_OPEN` to `MOVING` without closing the doors first. In code, keep that rule in one place.",
      "With several lifts, separate the two jobs. A **Dispatcher** decides *which lift* answers a hall call; each `Elevator` decides *in what order* to visit its own stops. Dispatch rules change (rush hour, one lift out of service), so make the dispatcher a strategy.",
    ],
    terms: [
      { t: 'Hall call', d: 'Button outside: a floor plus a direction.' },
      { t: 'Car call', d: 'Button inside: a destination for this lift only.' },
      { t: 'LOOK', d: 'Sweep in one direction until there are no more stops ahead, then reverse.' },
      { t: 'Starvation', d: 'A request that waits forever because others keep jumping ahead.' },
    ],
    example: {
      title: 'Starting at floor 5, requests arrive as 9, 2, 8, 3',
      table: {
        head: ['Algorithm', 'Order of stops', 'Floors travelled'],
        rows: [
          ['First come, first served', '9 → 2 → 8 → 3', '4 + 7 + 6 + 5 = **22**'],
          ['LOOK (going up)', '8 → 9 → 3 → 2', '3 + 1 + 6 + 1 = **11**'],
          ['Nearest first', '3 → 2 → 8 → 9', '2 + 1 + 6 + 1 = **10**'],
        ],
      },
      outro: 'Nearest first wins by one floor here but can starve people. A good answer says: “I would accept slightly more travel for a fair worst case.”',
    },
    tryIt: ['Load the example and run all three algorithms. Check the totals in the table.', 'Add floors 4, 6 and 5 again and again. Which algorithm never reaches floor 10?', 'Press “Move one stop” and watch the direction change at the top.'],
    code: { title: 'One lift as a state machine, plus a dispatcher', lang: 'js', src: `class Elevator {
  constructor(id, floor = 0) {
    Object.assign(this, { id, floor, dir: 0, state: 'IDLE', stops: new Set() });
  }
  request(floor) { this.stops.add(floor); }

  // Called once per tick. Each tick does exactly one thing.
  step() {
    if (this.stops.has(this.floor)) {                 // arrived: open up
      this.stops.delete(this.floor);
      this.state = 'DOORS_OPEN';
      return;
    }
    if (this.stops.size === 0) { this.state = 'IDLE'; this.dir = 0; return; }

    const all = [...this.stops];
    const above = all.some((f) => f > this.floor);
    const below = all.some((f) => f < this.floor);
    if (this.dir === 0) this.dir = above ? 1 : -1;
    if (this.dir === 1 && !above) this.dir = -1;      // LOOK: nothing ahead, turn round
    else if (this.dir === -1 && !below) this.dir = 1;

    this.state = 'MOVING';
    this.floor += this.dir;
  }
}

// Strategy: lowest cost wins. Going towards the caller is cheap, turning back is not.
const nearestCar = (lifts, floor) => {
  const cost = (l) => {
    const towards = l.dir === 0 || Math.sign(floor - l.floor) === l.dir || floor === l.floor;
    return Math.abs(l.floor - floor) + (towards ? 0 : 20);
  };
  return lifts.reduce((best, l) => (cost(l) < cost(best) ? l : best));
};

const lift = new Elevator('L1', 5);
[9, 2, 8, 3].forEach((f) => lift.request(f));
const served = [];
while (lift.stops.size) { lift.step(); if (lift.state === 'DOORS_OPEN') served.push(lift.floor); }
console.log(served);   // [ 8, 9, 3, 2 ]` },
    strong: ['Separates hall calls from car calls early.', 'Draws the state machine, with doors included.', 'Compares algorithms with **numbers**, and mentions starvation.', 'Keeps “which lift” and “which order” in separate classes.'],
    mistakes: ['Jumping straight to six lifts before one lift works.', 'Ignoring direction: stopping on the way **up** for someone who wants to go **down**.', 'Modelling buttons, lights and motors as classes while the scheduling stays vague.'],
    follow: [
      { q: 'How do you handle morning rush hour?', a: 'Use a different dispatch strategy: send idle lifts back to the lobby, and group passengers by destination. Modern buildings ask for your floor *before* you get in (destination dispatch), so people going to the same floors share a lift.' },
      { q: 'What happens in a fire alarm?', a: 'Add an `EMERGENCY` state that every state can move to. It clears all stops, goes to the safe floor, opens the doors and ignores normal requests. This is why a state machine beats scattered boolean flags.' },
      { q: 'How would you test it?', a: 'The `step()` design makes time explicit, so tests have no real waiting: add requests, call `step()` N times, check the floors. Add property tests such as “every request is eventually served” and “never moves with the doors open”.' },
    ],
    quiz: { q: 'Why is “always go to the nearest request” risky?', options: ['It uses too much memory', 'A far-away request can wait forever', 'It travels more than first-come-first-served', 'It cannot handle two lifts'], answer: 1, why: 'If new nearby requests keep arriving, the distant one is never the nearest. That is starvation. LOOK avoids it by finishing each sweep.' },
  },
  {
    id: 'splitwise', n: 12, cat: 'lld', icon: '💰', title: 'Design Splitwise',
    tagline: 'Who paid, who owes, and how to settle up with the fewest payments.',
    asked: ['Design an expense-sharing app like Splitwise.', 'How do you support equal, exact and percentage splits?', 'How do you simplify debts within a group?'],
    short: 'Store each expense with who paid and each person’s share. Use a **strategy per split type** (equal, exact, percent) that turns an amount into shares and checks that they add up. Work out each person’s **net balance**: paid minus owed. To settle, repeatedly match the person who owes the most with the person who is owed the most. Keep money in **integer paise or cents**, never in floats.',
    idea: [
      "An expense is three facts: who paid, how much, and how it is shared. The *sharing rule* is what varies, so that is your strategy. Each split type does the same job, turning an amount into shares per person, and each must **validate**: exact shares add up to the total, percentages to 100.",
      "**Money is where candidates lose points.** `0.1 + 0.2` is `0.30000000000000004` in floating point. Store whole paise or cents as integers. Then ₹100 split three ways is 10000 / 3 = 3333 paise with 1 paisa left over. Somebody has to take that extra paisa. Hand leftovers out one at a time, to the first people on the list, so the shares **always** add up to the total.",
      "You could track every “A owes B” pair, but the key insight is simpler: only each person’s **net balance** matters. Someone who paid 900 and owes 300 is at +600. All balances in a group add up to **zero**, always. That is your invariant, and a wonderful thing to check in a test.",
      "**Simplifying debts** means settling with fewer payments. Take the person who owes the most and the person who is owed the most, and let one pay the other the smaller of the two amounts. At least one of them is now finished, so N people need **at most N − 1 payments**.",
      "Is that the true minimum? Not always. Finding the absolute minimum is NP-hard, because it hides the problem of finding subgroups that sum to zero. Saying “this greedy approach is at most N − 1 payments, and the perfect answer is NP-hard, so greedy is a sensible choice” is exactly the level of depth interviewers hope for.",
    ],
    terms: [
      { t: 'Net balance', d: 'Everything you paid minus everything you owe.' },
      { t: 'Ledger', d: 'An append-only list of entries. Corrections are new entries, not edits.' },
      { t: 'Minor unit', d: 'The smallest unit of a currency: paise, cents.' },
      { t: 'Greedy', d: 'Take the best-looking step each time, without looking further ahead.' },
    ],
    example: {
      title: 'A weekend trip, three friends, split equally',
      table: {
        head: ['Expense', 'Paid by', 'Each owes', 'Balances after: Asha / Ben / Chen'],
        rows: [
          ['Hotel ₹900', 'Asha', '₹300', '+600 / −300 / −300'],
          ['Dinner ₹300', 'Ben', '₹100', '+500 / −100 / −400'],
          ['Taxi ₹150', 'Chen', '₹50', '+450 / −150 / −300'],
        ],
      },
      outro: 'Settle: Chen pays Asha ₹300, Ben pays Asha ₹150. Two payments instead of six separate little debts, and the balances add up to zero on every line.',
    },
    tryIt: ['Load the trip and compare the raw debts with the simplified ones.', 'Add a ₹100 expense split three ways. Who takes the extra paisa?', 'Check that the balances always add up to zero.'],
    code: { title: 'Splits, balances and settling up', lang: 'js', src: `// All amounts are integers in paise
const splits = {
  equal(total, people) {
    const base = Math.floor(total / people.length);
    let left = total - base * people.length;            // e.g. 1 paisa left over
    return Object.fromEntries(people.map((p) => [p, base + (left-- > 0 ? 1 : 0)]));
  },
  exact(total, people, amounts) {
    const sum = Object.values(amounts).reduce((a, b) => a + b, 0);
    if (sum !== total) throw new Error('Shares add up to ' + sum + ', expected ' + total);
    return amounts;
  },
};

class Group {
  balances = new Map();
  #add(p, n) { this.balances.set(p, (this.balances.get(p) ?? 0) + n); }

  addExpense({ paidBy, total, people, type = 'equal', detail }) {
    const shares = splits[type](total, people, detail);
    this.#add(paidBy, total);
    for (const [p, share] of Object.entries(shares)) this.#add(p, -share);
  }

  settle() {
    const all = [...this.balances].map(([p, n]) => ({ p, n }));
    const payments = [];
    for (;;) {
      const owes = all.reduce((a, b) => (b.n < a.n ? b : a));
      const owed = all.reduce((a, b) => (b.n > a.n ? b : a));
      if (owes.n === 0) return payments;                 // everyone is at zero
      const amount = Math.min(-owes.n, owed.n);
      owes.n += amount; owed.n -= amount;
      payments.push([owes.p, owed.p, amount]);
    }
  }
}

const trip = new Group();
const people = ['Asha', 'Ben', 'Chen'];
trip.addExpense({ paidBy: 'Asha', total: 90000, people });
trip.addExpense({ paidBy: 'Ben', total: 30000, people });
trip.addExpense({ paidBy: 'Chen', total: 15000, people });
console.log(trip.settle());
// [ [ 'Chen', 'Asha', 30000 ], [ 'Ben', 'Asha', 15000 ] ]` },
    strong: ['Uses integers for money and explains the left-over paisa.', 'States the invariant: **balances add up to zero**.', 'Adds a new split type without touching `Group`.', 'Knows that simplifying is greedy, and why.'],
    mistakes: ['Storing money in floating-point numbers.', 'Storing only the current balance, with no history to explain it.', 'Deleting an expense by removing the row. Record a reversal so the history still makes sense.'],
    follow: [
      { q: 'Two people add expenses to the same group at once. Is that a problem?', a: 'Not if expenses are **appended** as separate rows and balances are worked out from them. If you also cache balances, update them in the same transaction with an atomic `balance = balance + x`, never a read-modify-write in app code.' },
      { q: 'How do you support several currencies?', a: 'Keep balances **per currency** and never mix them silently. Convert only when settling, and save the exchange rate used on that settlement, so history does not change when rates do.' },
      { q: 'How would you store this in a database?', a: 'Tables: `groups`, `group_members`, `expenses(id, group_id, paid_by, total_minor, currency, created_at)`, `expense_shares(expense_id, user_id, share_minor)` and `settlements`. Check in the same transaction that the shares add up to the total.' },
    ],
    quiz: { q: '₹100.00 split equally between 3 people. What should be stored?', options: ['33.333333 each', '33.33 each, and ignore the rest', '3334, 3333 and 3333 paise', '33.34 each'], answer: 2, why: 'Integers in the smallest unit, with the left-over paisa given to someone, so the shares add up to exactly 10000.' },
  },
];
