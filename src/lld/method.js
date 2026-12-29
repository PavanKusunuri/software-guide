/* "Start here" lessons for the low-level design round. Same shape as the Core CS lessons, shown on the Machine Coding page. */
const L = (o) => ({ cat: 'method', level: 'All levels', ...o });

export const METHOD = [
  L({
    id: 'lld-round', icon: '🧭', minutes: 15, title: 'How to run a low-level design round', tagline: 'Six steps, a clock, and the sentences to say at each step.',
    intro: 'The interviewer wants to see **how you get to a design**, not a perfect class diagram. Use the same six steps every time: **C-E-R-C-T-E** — Clarify, Entities, Relationships, Core flow in code, Test, Extend.',
    points: [
      { t: '1. Clarify (5 min)', d: 'Ask four or five questions: who uses it, which features now, which later, how many at once. Write down what is **in** and what is **out**. “I will leave payment out unless you want it.”' },
      { t: '2. Entities (5 min)', d: 'Underline the nouns in the requirements. Keep a noun as a class only if it has **state that changes** or **rules of its own**. The rest are fields.' },
      { t: '3. Relationships (5 min)', d: 'Who owns whom, and how many? For each verb ask: **which class has the data for it?** Put the method there.' },
      { t: '4. Core flow in code (20 min)', d: 'Write the one path that matters from start to end: park and leave, book and cancel. It must run. Leave small helpers for later and say so.' },
      { t: '5. Test (5 min)', d: 'Run the normal case and two edge cases: full, empty, twice, at the same time. Say what you expect **before** you run it.' },
      { t: '6. Extend (5 min)', d: 'They will ask for a change. Show the place where it fits: “Only a new pricing class; nothing else changes.” This is what the interfaces were for.' },
    ],
    table: { title: 'What they write down about you', head: ['They look for', 'You show it by', 'You lose it by'], rows: [['Handling an unclear task', 'Questions, then a written scope', 'Coding after 30 seconds'], ['Sensible classes', 'Each class explained in one sentence', 'A `Manager` that does everything'], ['Working code', 'Running it early', 'Empty classes for 40 minutes'], ['Room for change', 'One or two interfaces where change is likely', 'An interface for every class'], ['Checking yourself', 'Edge cases without being asked', '“I think it works”'], ['Working together', 'Thinking aloud, taking hints', 'Silence, or defending a mistake']] },
    example: { title: 'The first five minutes, spoken', text: '**You:** “Before I design, some questions. For the parking lot: several floors? Different vehicle sizes? Do we charge by the hour?”\n\n**You:** “Then I will support cars, bikes and trucks, several floors, and a price for each started hour. I leave out reservations and card payment, but I keep them in mind. Is that the right focus?”\n\n**You:** “The nouns are lot, floor, spot, vehicle, ticket and price. Floor has no rules of its own, so it becomes a field of the spot. Price rules will change, so they get an interface. The main flow is: park gives a ticket, leave takes the ticket and returns the price. I will write that first and then handle a full lot.”' },
    terms: [
      ['Scope', 'What you will build now, and what you will not.', 'Saying it aloud protects you: nobody can blame you for a missing feature that both of you agreed to leave out. Write it at the top of the editor so you can point to it later.'],
      ['Core flow', 'The one path without which the system is useless.', 'For a booking system it is “book”, for a bank “transfer”. Finish it completely before you add a second feature, because one working path is worth more than five half ones.'],
      ['Extension point', 'A place where you expect change and prepared for it.', 'Usually an interface with one method, such as pricing or matching. Two are enough in 45 minutes. More of them make the code harder to read without a benefit.'],
    ],
    mistakes: ['Starting with a singleton, a factory and an abstract class before knowing the task', 'Talking about databases and load balancers: that is the *system design* round', 'Not running the code until the last minute'],
    followups: [
      { q: 'You have 45 minutes and are only halfway at minute 35. What do you do?', hint: 'Say it, and choose: “I have ten minutes left. I will finish the booking path and run it, and describe cancelling instead of writing it.”', more: 'Interviewers accept missing parts when you decide on purpose. They do not like a surprise at the end. A working core with a clear list of what is missing looks like someone who can deliver; five open classes do not.' },
      { q: 'How is this different from system design?', hint: 'Low-level design is about classes, methods and running code in one process. System design is about services, databases and traffic across many machines.', more: 'The question often sounds the same: “design Uber”. So ask: “Do you want the classes and the code, or the architecture for millions of users?” Many candidates prepare the wrong one, and this single question saves the interview.' },
      { q: 'The interviewer asks for a feature that breaks your design. What now?', hint: 'Do not defend it. Say what the change touches, propose the smallest change, and mention what you would do with more time.', more: 'For example: “My trip has exactly one rider. For shared rides I would move rider, pick-up and price into a Booking, and a trip has many of them. It touches request and finish; the state machine stays.” That answer is often worth more than the original design.' },
    ],
    quiz: { q: 'What should you do in the first five minutes?', options: ['Write the class names so the interviewer sees progress', 'Ask about users, features and limits, and agree on what is in and out', 'Choose the design patterns you want to use', 'Draw a complete UML diagram'], answer: 1, why: 'Everything else depends on the scope. It also shows how you handle an unclear task, and that is part of the score.', notes: ['They may be the wrong classes, and you will have to throw them away.', '', 'Patterns follow from problems. You do not know the problems yet.', 'It takes too long and will change after the first question.'] },
    related: [['lld', 'parking-lot', 'Practise: parking lot'], ['lld', 'library-management', 'Practise: library'], ['patterns', 'strategy', 'Strategy pattern']],
  }),
  L({
    id: 'class-relationships', icon: '🔗', minutes: 14, title: 'Class relationships and UML in ten minutes', tagline: 'Is-a, has-a, uses: the arrows, and how to choose between them.',
    intro: 'You need only five relationships and a simple drawing. The question that matters most: **“Is it really a kind of…, or does it only have or use it?”** When in doubt, choose *has*.',
    points: [
      { t: 'Inheritance: is a', d: 'A `SavingsAccount` is an `Account`. Use it only if it can stand in for the parent **everywhere** without surprises. Drawn as a line with an empty triangle.' },
      { t: 'Implementation: can do', d: '`EmailChannel` can `send`. The class promises the methods of an interface. A dashed line with an empty triangle.' },
      { t: 'Composition: owns', d: 'An `Order` owns its `OrderLine`s. If the order is deleted, they go too. A **filled** diamond at the owner.' },
      { t: 'Aggregation: has, but does not own', d: 'A `Team` has `Player`s, and they live on without it. An **empty** diamond.' },
      { t: 'Association and dependency', d: 'Association: an object keeps a reference to another (plain line). Dependency: it only uses it for a moment, for example as a parameter (dashed arrow).' },
      { t: 'How many?', d: 'Write the number at both ends: 1, 0..1, *. “One order has many lines, one line belongs to one order.” This finds more mistakes than any arrow.' },
    ],
    table: { title: 'Which relationship?', head: ['Test sentence', 'Relationship', 'Java'], rows: [['“Every X is a Y, always”', 'Inheritance', '`class X extends Y`'], ['“X can do Y”', 'Implementation', '`class X implements Y`'], ['“X is made of Y, and Y dies with X”', 'Composition', '`X` creates `Y` in its constructor'], ['“X has Y, and Y can live alone”', 'Aggregation', '`Y` is passed into the constructor'], ['“X needs Y for a moment”', 'Dependency', '`Y` is a method parameter']] },
    example: { title: 'The same model, drawn and coded', code: { title: 'Java', lang: 'java', src: `//  Order <>filled── 1..* OrderLine      composition: lines live and die with the order
//  Order ───────── 1    Customer       association: the customer lives without the order
//  Order ─ ─ ─ ─ ─>      PriceRule      dependency: used only while calculating
//  HolidayPrice ─ ─|>    PriceRule      implementation

interface PriceRule { long apply(long cents); }

record HolidayPrice(int percentOff) implements PriceRule {
  public long apply(long cents) { return cents - cents * percentOff / 100; }
}

record OrderLine(String sku, int qty, long priceCents) {}

class Order {
  private final Customer customer;                          // association
  private final List<OrderLine> lines = new ArrayList<>();  // composition: private, never handed out

  Order(Customer customer) { this.customer = customer; }

  void add(String sku, int qty, long priceCents) { lines.add(new OrderLine(sku, qty, priceCents)); }
  List<OrderLine> lines() { return List.copyOf(lines); }    // a copy, so nobody can change ours

  long total(PriceRule rule) {                              // dependency
    return rule.apply(lines.stream().mapToLong(l -> l.qty() * l.priceCents()).sum());
  }
}` } },
    terms: [
      ['Composition over inheritance', 'Build behaviour from parts instead of from parent classes.', 'With inheritance, `ElectricTruck` and `ElectricCar` need the same battery code twice or a strange parent. As a part, `Vehicle` simply has an `Engine`, and you can exchange it while the program runs.'],
      ['Cohesion', 'How well the parts of one class belong together.', 'High is good. If you need the word “and” to explain a class, split it. “It stores the order **and** sends the email” is two classes.'],
      ['Coupling', 'How much one class depends on the details of another.', 'Low is good. A class that only knows an interface can be tested with a fake and does not change when the other side does.'],
      ['Multiplicity', 'How many objects can stand at each end.', 'Ask it for each line in your drawing, in both directions. “Can a book have several authors?” changes the design more than any pattern.'],
    ],
    mistakes: ['Inheritance only to reuse code', 'Returning the internal list, so that everybody can change it', 'Five minutes of drawing diamonds: names and numbers matter more'],
    followups: [
      { q: 'Square extends Rectangle: what is wrong?', hint: 'In mathematics a square is a rectangle, but in code it breaks the promise: setting the width must not change the height.', more: 'Code that sets width 5 and height 4 and expects an area of 20 fails with a square. That is the Liskov substitution principle: a subclass must work wherever the parent does. The simple repair is an interface `Shape` with `area()`, and both classes immutable.' },
      { q: 'Composition or aggregation: does the difference matter in an interview?', hint: 'The diamond hardly matters. The question behind it does: who creates the object, who deletes it, and may others hold it?', more: 'I say it in words: “The lot owns its spots; vehicles come and go.” In the database this becomes a real decision: `ON DELETE CASCADE` for the lines of an order, but never for the customer.' },
      { q: 'When is inheritance the right choice?', hint: 'When the subclass is truly a kind of the parent, the parent was written to be extended, and the tree stays flat.', more: 'Exceptions are a good example, and so are framework base classes. Also closed families: in Java, `sealed interface Payment permits Card, Cash` lets the compiler check that every kind is handled. For behaviour that changes independently, I choose composition.' },
    ],
    quiz: { q: 'A playlist contains songs. If you delete the playlist, the songs stay in the library. Which relationship is it?', options: ['Composition', 'Aggregation', 'Inheritance', 'Implementation'], answer: 1, why: 'The playlist has songs but does not own them: they live on without it.', notes: ['Then the songs would be deleted together with the playlist.', '', 'A playlist is not a kind of song.', 'It does not promise a set of methods.'] },
    related: [['patterns', 'composite', 'Composite pattern'], ['lld', 'lsp', 'Liskov refactor'], ['lld', 'library-management', 'Library management']],
  }),
  L({
    id: 'lld-thread-safety', icon: '🧵', minutes: 15, title: '“Now make it thread-safe”', tagline: 'The most common follow-up in this round, and a method to answer it.',
    intro: 'Do not put `synchronized` on every method. Ask three questions: **What is shared? Which rule must always be true? What is the smallest step that has to be one?** Then protect exactly that step.',
    points: [
      { t: '1. Find the shared state', d: 'Data that more than one thread **changes**. Values that never change and local variables are safe already.' },
      { t: '2. Say the rule', d: '“A spot holds at most one car.” “The sum of all accounts stays the same.” If you can say the rule, you know what to protect.' },
      { t: '3. Find check-then-act', d: 'Look for *if free, then take*. Between the two, another thread can come in. That pair must be **one step**.' },
      { t: '4. Choose the smallest tool', d: 'No sharing or immutable → one atomic value → a concurrent collection method → one lock → several locks in a fixed order.' },
      { t: '5. Say what happens on many servers', d: 'A Java lock protects one process only. With several servers the same rule moves to the database: a conditional update, a row lock or a unique constraint.' },
    ],
    table: { title: 'The same question for problems on this page', head: ['Problem', 'The step that must be one', 'Tool in one process', 'With several servers'], rows: [['Parking lot', 'Spot free → taken', '`AtomicReference.compareAndSet`', '`UPDATE … WHERE car IS NULL`'], ['Bank transfer', 'Check, debit, credit', 'Two locks, smaller id first', 'Transaction with row locks'], ['Meeting rooms', 'No overlap → insert', 'One lock for each room', 'Exclusion constraint'], ['LRU cache', 'Read and move to the front', 'One lock, or split into segments', 'Redis'], ['Notification', 'Id not seen → send', '`putIfAbsent`', 'Unique key on the message id'], ['Rate limiter', 'Read tokens → take one', '`synchronized` for each client', 'Atomic script in Redis']] },
    example: { title: 'From wrong to right in three versions', code: { title: 'Java', lang: 'java', src: `// 1. WRONG: two threads can both see null and both park
class Spot {
  private Car car;
  boolean park(Car c) { if (car == null) { car = c; return true; } return false; }
}

// 2. RIGHT: a lock makes check and act one step
class LockedSpot {
  private Car car;                                   // guarded by this
  synchronized boolean park(Car c) { if (car == null) { car = c; return true; } return false; }
  synchronized void leave() { car = null; }          // the same lock everywhere the field is used
}

// 3. RIGHT and shorter: one value, so one atomic operation
class AtomicSpot {
  private final AtomicReference<Car> car = new AtomicReference<>();
  boolean park(Car c) { return car.compareAndSet(null, c); }
  void leave() { car.set(null); }
}

// Say in the interview: "Finding a free spot may use old information. That is fine,
// because park() decides. If it returns false, I try the next spot."` } },
    terms: [
      ['Check-then-act', 'A decision based on something that may already have changed.', '“If the file does not exist, create it.” “If there is stock, sell it.” The cure is always the same: let one atomic operation do both and tell you whether it worked.'],
      ['Confinement', 'Only one thread ever touches the data.', 'For example, one thread for each chat room reads commands from a queue. No locks are needed inside. Actors, event loops and the JavaScript main thread work this way.'],
      ['Lock granularity', 'How much one lock protects.', 'One lock for the whole hotel is simple but slow; one lock for each room allows more at once, but steps over several rooms then need a fixed order. Start coarse and refine only when measured.'],
    ],
    mistakes: ['`synchronized` on all methods while the caller does check and act in two calls', 'Using a ConcurrentHashMap and thinking that everything is safe now', 'Holding a lock during a network call or a callback', 'Forgetting that reads need the lock too'],
    followups: [
      { q: 'Why not simply make every method synchronized?', hint: 'It is not enough when the caller combines two methods, and it makes threads wait that have nothing to do with each other.', more: '`if (!list.isFull()) list.add(x)` is still broken, although both methods are synchronized, because another thread can come in between. The class must offer one method that does both, such as `tryAdd`. So thread safety is a question of the interface, not only of locks.' },
      { q: 'How would you prove to me that it is thread-safe?', hint: 'First by reasoning: this rule, this lock, every access inside it. Then with a stress test that checks the rule.', more: 'For the bank: eight threads transfer in both directions, and afterwards the total must be unchanged and no balance below zero. I also break the code on purpose, by removing the lock, to see that the test fails. A test alone never proves it, but it finds most mistakes.' },
    ],
    quiz: { q: 'All methods of `Hotel` are synchronized. A thread calls `if (hotel.isFree(7)) hotel.book(7, guest);`. Is that safe?', options: ['Yes, because both methods hold the lock', 'No, because another thread can book between the two calls', 'Yes, if there is only one hotel object', 'No, because synchronized methods can run at the same time'], answer: 1, why: 'The lock is released after `isFree`. Offer one method, `tryBook`, that checks and books while holding the lock.', notes: ['Each call is safe, but the pair is not.', '', 'One object is exactly the situation in which threads meet.', 'On one object they cannot; the problem lies between the calls.'] },
    related: [['cs', 'race-conditions', 'Race conditions'], ['cs', 'java-locks', 'Java locks'], ['lld', 'bank-ledger', 'Bank with locks']],
  }),
];
