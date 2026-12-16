export const TK_CATS = {
  lld: { label: 'Low-level design', icon: '🧩', color: '#b57bff', blurb: 'Turn requirements into clean classes: the object-oriented design round.' },
  behavioral: { label: 'Behavioral', icon: '🗣️', color: '#ff7a59', blurb: 'Tell stories that prove ownership, judgement and collaboration.' },
  craft: { label: 'Interview craft', icon: '🎯', color: '#3ddc84', blurb: 'Structure, estimation, projects, negotiation and a plan to tie it together.' },
};

export const TOOLKIT = [
  {
    id: 'lld-method', n: 1, cat: 'lld', icon: '🗺️', title: 'How to run an LLD interview',
    tagline: 'Requirements → entities → relationships → behaviour → extensibility.',
    problem: '"Design a parking lot / elevator / chess" has no single right answer. Interviewers grade your process: clarifying, modelling, using patterns sensibly and writing clean code for the core path.',
    idea: [
      '**Step 1 – Clarify** (3–5 min): actors, core use cases, constraints, what is out of scope, concurrency, persistence. Write 4–6 functional requirements. **Step 2 – Entities**: nouns become classes; verbs become methods; find enums for fixed sets. **Step 3 – Relationships**: has-a (composition) vs is-a (inheritance); prefer composition and interfaces.',
      '**Step 4 – Behaviour**: draw the main flows (park a car, request a lift) and assign each responsibility to exactly one class. **Step 5 – Patterns where they earn their keep**: Strategy for swappable algorithms (pricing, eviction), State for lifecycles, Observer for notifications, Factory for creation, Singleton rarely. **Step 6 – Code** the core classes and one happy-path test; **Step 7 – Extend**: say how a new requirement (new vehicle type, new rule) changes the design.',
      'Keep it simple: no patterns for show, thread-safety only where state is shared, and talk through trade-offs aloud. A small clean design beats a sprawling one.',
    ],
    terms: [
      { t: 'Composition over inheritance', d: 'Build behaviour by combining objects rather than deep class hierarchies.' },
      { t: 'Single responsibility', d: 'A class has one reason to change.' },
      { t: 'Open/closed', d: 'Add behaviour by adding code, not editing tested code.' },
    ],
    say: ['Clarify, model nouns, assign behaviour, then extend.', 'Patterns solve named problems; name the problem first.', 'Code the core path, discuss the rest.'],
    watch: ['Diving into code with no requirements.', 'God classes that do everything.', 'Over-engineering with five patterns.'],
    code: { title: 'Skeleton you can reuse', lang: 'ts', src: `// 1. enums for fixed sets
enum VehicleType { Bike, Car, Truck }

// 2. entities
class Vehicle { constructor(readonly plate: string, readonly type: VehicleType) {} }

// 3. interfaces for things that vary (Strategy)
interface PricingStrategy { price(minutes: number, type: VehicleType): number; }

// 4. one class owns one responsibility
class ParkingLot {
  constructor(private floors: Floor[], private pricing: PricingStrategy) {}
  park(v: Vehicle): Ticket { /* find spot → occupy → issue ticket */ }
  leave(t: Ticket): number { /* free spot → pricing.price(...) */ }
}` },
    drill: [
      { q: 'What do you do in the first five minutes of an LLD question?', a: 'Ask clarifying questions, list functional requirements and non-goals, confirm scale/concurrency/persistence assumptions, and summarise them back before drawing any classes.' },
      { q: 'Inheritance vs composition?', a: 'Inheritance models "is-a" and couples subclasses to the base class; composition ("has-a") swaps behaviour at runtime through interfaces and avoids fragile hierarchies. Default to composition.' },
      { q: 'How do you show the design is extensible?', a: 'Walk through a new requirement (e.g. electric-vehicle spots) and show which classes you add vs. modify; ideally you add an implementation of an interface and change nothing else.' },
    ],
    quiz: { q: 'Which is the best first move in an LLD interview?', options: ['Write code for the main class', 'Clarify requirements and scope', 'Draw a UML class diagram with 12 classes', 'Pick a design pattern'], answer: 1, why: 'Requirements decide the entities; skipping them leads to rework.' },
  },
  {
    id: 'solid', n: 2, cat: 'lld', icon: '🧱', title: 'SOLID & clean design',
    tagline: 'Five habits that keep code easy to change.',
    problem: 'SOLID is the vocabulary of design review. You are expected to name a violation in a snippet and show the refactor.',
    idea: [
      '**S**ingle responsibility: one reason to change (split `Report` from `ReportPrinter`). **O**pen/closed: extend by adding new classes, not modifying working ones (new `PricingStrategy`, no new `if`). **L**iskov substitution: a subtype must work wherever the base type is expected (a `Square` that breaks `Rectangle` setters violates it). **I**nterface segregation: small focused interfaces rather than one fat one. **D**ependency inversion: depend on abstractions; inject dependencies instead of constructing them inside.',
      'Companion ideas: **DRY** (but duplication is cheaper than the wrong abstraction), **KISS**, **YAGNI**, **Law of Demeter** (talk to your neighbours, avoid `a.b.c.d()` chains), **tell, don’t ask**. Dependency injection makes code testable: pass a clock, repository or payment gateway in through the constructor.',
      'Smells to spot: giant `switch` on type (use polymorphism/strategy), long parameter lists (introduce a parameter object), feature envy, shotgun surgery, and classes named `Manager`/`Util` doing unrelated things.',
    ],
    terms: [
      { t: 'Dependency injection', d: 'Receiving collaborators from outside rather than creating them.' },
      { t: 'Cohesion / coupling', d: 'Aim for high cohesion inside modules, low coupling between them.' },
      { t: 'Polymorphism', d: 'Same call, different behaviour depending on the concrete type.' },
    ],
    say: ['Replace type-switches with polymorphism.', 'Depend on interfaces, inject implementations.', 'Small interfaces, small classes.'],
    watch: ['Abstractions with one implementation "just in case".', 'Violating LSP by throwing "not supported" in a subclass.', 'Static singletons that make tests impossible.'],
    code: { title: 'Open/closed + dependency inversion', lang: 'ts', src: `// ❌ must edit this function for every new discount
function total(order, type) {
  if (type === 'vip') return order.sum * 0.8;
  if (type === 'student') return order.sum * 0.9;
  return order.sum;
}

// ✅ add a class, change nothing else
interface Discount { apply(sum: number): number; }
class Vip implements Discount { apply(s: number) { return s * 0.8; } }
class Student implements Discount { apply(s: number) { return s * 0.9; } }
class Checkout {
  constructor(private discount: Discount, private payments: PaymentGateway) {}   // injected
  pay(order: Order) { return this.payments.charge(this.discount.apply(order.sum)); }
}` },
    drill: [
      { q: 'Give an example of a Liskov violation.', a: 'A `Square` extending `Rectangle` where setting width also changes height breaks callers who expect independent dimensions. A subtype that throws on an inherited method is another typical violation.' },
      { q: 'Why is dependency injection good for testing?', a: 'Dependencies become parameters, so tests pass fakes (in-memory repo, fixed clock) instead of touching the network or database, making tests fast and deterministic.' },
      { q: 'How do you remove a long if/else on type?', a: 'Introduce an interface with one implementation per type (Strategy) or put the behaviour on the type itself (polymorphism); a factory/map selects the implementation.' },
    ],
    quiz: { q: 'Adding a new payment method requires editing a big `switch` in `Checkout`. Which principle is violated?', options: ['Interface segregation', 'Open/closed', 'Law of Demeter', 'DRY'], answer: 1, why: 'The class should be extendable by adding a new implementation, not by modifying tested code.' },
  },
  {
    id: 'lru-cache', n: 3, cat: 'lld', icon: '♻️', title: 'Design an LRU cache',
    tagline: 'O(1) get and put with a hash map and a recency list.',
    problem: 'A favourite LLD/coding hybrid: it checks data-structure choice, API design, eviction policy and thread-safety in one question.',
    idea: [
      'Requirements: `get(key)` and `put(key, value)` in **O(1)**, fixed capacity, evict the **least recently used** entry when full. A hash map gives O(1) lookup; a **doubly linked list** orders entries by recency (head = most recent, tail = victim). Each node stores key and value so eviction can delete the map entry.',
      'In JavaScript a `Map` preserves insertion order, so you can emulate it: on access, delete and re-insert the key; the first key is the oldest. In Java use `LinkedHashMap` with `accessOrder=true` and override `removeEldestEntry`.',
      'Extensions interviewers ask for: **TTL**, thread-safety (a lock around get/put or sharding the cache into segments), a pluggable **eviction policy** (Strategy: LRU/LFU/FIFO), metrics (hit ratio), and write policies (write-through, write-back). Distributed caches add consistent hashing and invalidation.',
    ],
    terms: [
      { t: 'LFU', d: 'Evicts the least frequently used item.' },
      { t: 'Write-through / write-back', d: 'Write to cache and store together vs. write to cache and flush later.' },
      { t: 'Cache stampede', d: 'Many requests miss the same key at once and hit the backend.' },
    ],
    tryIt: ['Fill the cache with A, B, C, D, then GET E: which key is evicted?', 'GET A again before inserting a new key and see A survive.', 'Shrink capacity and watch the oldest keys drop.'],
    say: ['Hash map + doubly linked list = O(1).', 'Move to front on every access.', 'Eviction policy is a strategy.'],
    watch: ['Forgetting to update recency on `get`.', 'Not storing the key in the node (cannot remove from map).', 'Race conditions without a lock.'],
    code: { title: 'LRU cache (TypeScript, Map-based)', lang: 'ts', src: `class LRUCache<K, V> {
  private map = new Map<K, V>();             // Map keeps insertion order
  constructor(private capacity: number) {}

  get(key: K): V | undefined {
    if (!this.map.has(key)) return undefined;
    const value = this.map.get(key)!;
    this.map.delete(key);                    // refresh recency:
    this.map.set(key, value);                // re-insert as most recent
    return value;
  }

  put(key: K, value: V): void {
    if (this.map.has(key)) this.map.delete(key);
    else if (this.map.size >= this.capacity) {
      const oldest = this.map.keys().next().value as K;   // least recently used
      this.map.delete(oldest);
    }
    this.map.set(key, value);
  }
}` },
    drill: [
      { q: 'Why a doubly linked list and not an array?', a: 'Moving an arbitrary node to the front and removing the tail must be O(1). A doubly linked list with node pointers (reachable through the hash map) supports that; an array needs O(n) shifts.' },
      { q: 'How would you make it thread-safe?', a: 'Guard `get` and `put` with a mutex (get mutates recency, so it needs the lock too), or shard the key space into N independent caches to reduce contention; avoid holding the lock during loads.' },
      { q: 'What is a cache stampede and how do you prevent it?', a: 'When a hot key expires, many requests miss at once and overload the source. Prevent it with request coalescing (single-flight), TTL jitter, or serving stale while one request refreshes.' },
    ],
    quiz: { q: 'In an LRU cache, what must happen on a successful `get`?', options: ['Nothing', 'The entry is marked as most recently used', 'The entry is deleted', 'The cache is cleared'], answer: 1, why: 'Recency is what decides the eviction victim, so every access must refresh it.' },
  },
  {
    id: 'parking-lot', n: 4, cat: 'lld', icon: '🅿️', title: 'Design a parking lot',
    tagline: 'The canonical LLD: entities, strategy for pricing, and concurrency.',
    problem: 'Parking lot, elevator and library systems appear constantly because they exercise modelling, enums, strategy and state in a small domain.',
    idea: [
      'Clarify: vehicle types (bike, car, truck), multiple floors/entries, pay on exit, hourly pricing, spot types (compact, large, EV), capacity display. Entities: `ParkingLot` → `Floor` → `ParkingSpot` (type, occupied), `Vehicle`, `Ticket` (id, entry time, spot), `Payment`.',
      'Behaviour: **park** finds the nearest free spot compatible with the vehicle (a `SpotAllocationStrategy`: nearest, lowest-floor first), marks it occupied, issues a ticket; **unpark** computes the fee through a `PricingStrategy` (hourly, flat, peak), takes payment, frees the spot. Keep spot allocation and pricing behind interfaces so they can change independently.',
      'Concurrency: two cars must not take the same spot — make `occupy` atomic (lock per floor or an atomic compare-and-set on the spot). At scale, back it with a database row lock or a Redis atomic and make the operation idempotent.',
    ],
    terms: [
      { t: 'Strategy', d: 'Interchangeable algorithm behind an interface.' },
      { t: 'Ticket', d: 'Receipt tying a vehicle, a spot and an entry time together.' },
      { t: 'Compare-and-set', d: 'Atomically change a value only if it still equals what you read.' },
    ],
    say: ['Spot allocation and pricing are strategies.', 'Occupying a spot must be atomic.', 'Ticket links vehicle, spot and time.'],
    watch: ['Putting pricing logic inside the spot or vehicle.', 'Ignoring multi-entry concurrency.', 'Hard-coding vehicle types with `if` chains.'],
    code: { title: 'Core classes', lang: 'ts', src: `enum SpotType { Compact, Large, Ev }
class ParkingSpot {
  private taken = false;
  constructor(readonly id: string, readonly type: SpotType) {}
  tryOccupy(): boolean { if (this.taken) return false; this.taken = true; return true; }   // atomic in real code
  free() { this.taken = false; }
}

interface AllocationStrategy { find(floors: Floor[], v: Vehicle): ParkingSpot | null; }
interface PricingStrategy    { fee(entry: Date, exit: Date, v: Vehicle): number; }

class HourlyPricing implements PricingStrategy {
  constructor(private rate: Record<VehicleType, number>) {}
  fee(entry: Date, exit: Date, v: Vehicle) {
    const hours = Math.max(1, Math.ceil((+exit - +entry) / 3_600_000));
    return hours * this.rate[v.type];
  }
}

class ParkingLot {
  private active = new Map<string, Ticket>();
  constructor(private floors: Floor[], private alloc: AllocationStrategy, private pricing: PricingStrategy) {}
  park(v: Vehicle): Ticket {
    const spot = this.alloc.find(this.floors, v);
    if (!spot || !spot.tryOccupy()) throw new Error('Lot full');
    const t = new Ticket(crypto.randomUUID(), v, spot, new Date());
    this.active.set(t.id, t); return t;
  }
  leave(id: string, now = new Date()): number {
    const t = this.active.get(id)!; this.active.delete(id); t.spot.free();
    return this.pricing.fee(t.entry, now, t.vehicle);
  }
}` },
    drill: [
      { q: 'How do you support a new pricing rule (weekend surge)?', a: 'Add a new `PricingStrategy` implementation (or decorate the existing one) and inject it; `ParkingLot` does not change — an example of open/closed.' },
      { q: 'How do you prevent two cars from getting the same spot?', a: 'Make occupy an atomic compare-and-set (or lock per spot/floor); if it fails, try the next candidate. In a distributed deployment use a database transaction or Redis `SET NX`.' },
      { q: 'How would you show free spots per floor in real time?', a: 'Maintain a counter per floor/type updated on park and leave (atomic increments), and publish changes to display boards via an observer or pub-sub.' },
    ],
    quiz: { q: 'Where should the hourly fee calculation live?', options: ['Inside `ParkingSpot`', 'In a `PricingStrategy` used by the lot', 'In `Vehicle`', 'In the UI'], answer: 1, why: 'Pricing varies independently of spots and vehicles, so it belongs behind an interface.' },
  },
  {
    id: 'rate-limiter-lld', n: 5, cat: 'lld', icon: '🚰', title: 'Design a rate limiter (class level)',
    tagline: 'Token bucket, sliding window and where the limiter lives.',
    problem: 'Combines algorithms, API design and concurrency. The system-design version asks for distributed limiting; the LLD version asks for clean classes.',
    idea: [
      '**Fixed window**: count requests per minute; simple but allows a 2× burst at window edges. **Sliding window log**: store timestamps (precise, memory-heavy). **Sliding window counter**: weighted blend of two windows (cheap, approximate). **Token bucket**: tokens refill at rate `r` up to capacity `b`; each request consumes one — allows bursts and is the most common choice. **Leaky bucket** smooths output to a constant rate.',
      'Design: a `RateLimiter` interface `allow(key): boolean`, with implementations per algorithm (Strategy), a per-key bucket map (user id, API key, IP), and a config object (rate, burst). Return metadata for headers: `X-RateLimit-Remaining`, `Retry-After`.',
      'Distributed: keep counters in **Redis** with an atomic Lua script or `INCR` + `EXPIRE`; accept slight inconsistency to avoid a central bottleneck, or shard by key. Decide fail-open vs fail-closed if Redis is down, and place limiting at the API gateway.',
    ],
    terms: [
      { t: 'Burst', d: 'Short spike of requests above the steady rate.' },
      { t: 'Fail-open', d: 'Allow traffic when the limiter is unavailable (availability over protection).' },
      { t: 'Lua script', d: 'Runs atomically inside Redis; avoids read-modify-write races.' },
    ],
    say: ['Token bucket = steady rate + burst.', 'Key by user, API key or IP.', 'Atomic updates in Redis via Lua.'],
    watch: ['Fixed-window edge bursts.', 'Using the server clock inconsistently across nodes.', 'Memory growth from never-expired keys.'],
    code: { title: 'Token bucket', lang: 'ts', src: `interface RateLimiter { allow(key: string): boolean; }

class TokenBucketLimiter implements RateLimiter {
  private buckets = new Map<string, { tokens: number; last: number }>();
  constructor(private ratePerSec: number, private capacity: number, private now = () => Date.now()) {}

  allow(key: string): boolean {
    const t = this.now();
    const b = this.buckets.get(key) ?? { tokens: this.capacity, last: t };
    b.tokens = Math.min(this.capacity, b.tokens + ((t - b.last) / 1000) * this.ratePerSec);   // refill
    b.last = t;
    const ok = b.tokens >= 1;
    if (ok) b.tokens -= 1;
    this.buckets.set(key, b);
    return ok;
  }
}
const limiter = new TokenBucketLimiter(5, 10);   // 5 req/s, bursts up to 10` },
    drill: [
      { q: 'Why is a token bucket better than a fixed window?', a: 'A fixed window lets a client send a full quota at the end of one window and again at the start of the next. A token bucket enforces a steady refill rate while explicitly allowing a bounded burst.' },
      { q: 'How would you rate limit across 10 API servers?', a: 'Use a shared store such as Redis with an atomic script per key, or have the gateway enforce limits centrally; optionally keep local approximate counters and sync periodically to cut latency.' },
      { q: 'What do you return to a limited client?', a: '`429 Too Many Requests` with `Retry-After` and rate-limit headers so well-behaved clients back off.' },
    ],
    quiz: { q: 'Which algorithm allows controlled bursts while enforcing an average rate?', options: ['Fixed window', 'Token bucket', 'Random drop', 'Round robin'], answer: 1, why: 'Tokens accumulate up to capacity, permitting a burst, and refill at the steady rate.' },
  },
  {
    id: 'state-machines', n: 6, cat: 'lld', icon: '🔀', title: 'State machines: vending machine & elevator',
    tagline: 'When behaviour depends on the current state, model the state.',
    problem: 'Vending machines, elevators, orders and traffic lights share one idea. Using the State pattern avoids sprawling `if (state === …)` code.',
    idea: [
      'List the **states** (Idle, HasMoney, Dispensing, OutOfStock), the **events** (insertCoin, select, refund) and the **transitions**. Each state object implements the same interface and decides what each event does and which state comes next. Invalid events are rejected inside the state, not by checks scattered around.',
      'For an **elevator**: states Idle / MovingUp / MovingDown / DoorsOpen; requests are queued; the scheduler (strategy) decides which car and direction — e.g. SCAN: continue in the current direction serving requests, then reverse. Multiple elevators add a dispatcher and fairness concerns.',
      'The same structure models an **order lifecycle** (Created → Paid → Shipped → Delivered / Cancelled): store the state, validate transitions, record history and emit events on each change. Persisted state machines also give you an audit log and make bugs reproducible.',
    ],
    terms: [
      { t: 'State pattern', d: 'Delegates behaviour to an object representing the current state.' },
      { t: 'Transition table', d: 'Map of (state, event) → next state.' },
      { t: 'SCAN algorithm', d: 'Elevator/disk scheduling that sweeps in one direction then reverses.' },
    ],
    say: ['Enumerate states, events and transitions first.', 'Put behaviour inside the state.', 'Reject illegal transitions explicitly.'],
    watch: ['Boolean flags that can combine into impossible states.', 'Forgetting timeouts and error states.', 'Not persisting state across restarts.'],
    code: { title: 'Vending machine with the State pattern', lang: 'ts', src: `interface State {
  insertCoin(m: Machine, cents: number): void;
  select(m: Machine, slot: string): void;
}
class Idle implements State {
  insertCoin(m: Machine, cents: number) { m.credit += cents; m.setState(new HasMoney()); }
  select() { throw new Error('Insert money first'); }
}
class HasMoney implements State {
  insertCoin(m: Machine, cents: number) { m.credit += cents; }
  select(m: Machine, slot: string) {
    const item = m.inventory.get(slot);
    if (!item || item.qty === 0) throw new Error('Sold out');
    if (m.credit < item.price) throw new Error('Insufficient credit');
    item.qty--; m.credit -= item.price; m.dispense(slot);
    m.setState(m.credit > 0 ? new HasMoney() : new Idle());
  }
}
class Machine {
  credit = 0; inventory = new Map<string, { price: number; qty: number }>();
  private state: State = new Idle();
  setState(s: State) { this.state = s; }
  insertCoin(c: number) { this.state.insertCoin(this, c); }
  select(slot: string) { this.state.select(this, slot); }
  dispense(slot: string) { /* hardware */ }
}` },
    drill: [
      { q: 'Why use the State pattern instead of an enum and a switch?', a: 'It localises behaviour per state, so adding a state means adding a class instead of editing every switch, and illegal actions are handled in one place per state.' },
      { q: 'How would an elevator decide which request to serve next?', a: 'A scheduling strategy such as SCAN: keep moving in the current direction serving all requests along the way, then reverse. A dispatcher assigns new requests to the nearest suitable car.' },
      { q: 'How do you make a state machine reliable in production?', a: 'Persist the state with each transition, validate transitions server-side, make handlers idempotent, add timeouts for stuck states and log every change.' },
    ],
    quiz: { q: 'A vending machine receives `select` while in the Idle state. Where should the rejection logic live?', options: ['In every caller', 'In the Idle state object', 'In a global if/else', 'In the database'], answer: 1, why: 'Each state owns its allowed behaviour, keeping callers simple.' },
  },
  {
    id: 'observer-notifications', n: 7, cat: 'lld', icon: '🔔', title: 'Design a notification service',
    tagline: 'Observer for fan-out, strategy for channels, queues for reliability.',
    problem: 'Asked in both LLD and HLD rounds: send email/SMS/push to many users reliably without coupling the producers to each channel.',
    idea: [
      'Model **events** (OrderShipped), **subscribers/preferences** (user wants push for orders, email for promos), **channels** (Email, SMS, Push implementing `Channel.send`), and **templates**. Producers publish an event; a `NotificationService` looks up recipients and preferences and dispatches through the right channels (Observer + Strategy). Add new channels without touching producers.',
      'Reliability: put dispatch behind a **queue** (Kafka/SQS) with workers, **retry with exponential backoff and jitter**, a dead-letter queue, **idempotency keys** to avoid duplicate sends, per-user and per-channel **rate limits**, and quiet hours/opt-out. Track delivery status (queued → sent → delivered → failed).',
      'Scale: fan-out on write vs read for bulk sends, batching, priority queues (OTP before marketing), provider fallback (Twilio → alternate SMS vendor), and observability (delivery rate, latency, provider errors).',
    ],
    terms: [
      { t: 'Fan-out', d: 'One event producing many deliveries.' },
      { t: 'DLQ', d: 'Dead-letter queue for messages that keep failing.' },
      { t: 'Template', d: 'Parameterised message body per channel and locale.' },
    ],
    say: ['Producers publish events, not call channels.', 'Queue + retry + DLQ + idempotency.', 'Respect preferences and quiet hours.'],
    watch: ['Sending inline in the request path.', 'Duplicate OTPs after a retry.', 'One slow provider blocking everything.'],
    code: { title: 'Channels as strategies, fan-out via a queue', lang: 'ts', src: `interface Channel { name: 'email' | 'sms' | 'push'; send(to: User, msg: Message): Promise<void>; }

class NotificationService {
  constructor(private channels: Map<string, Channel>, private prefs: PrefStore, private queue: Queue) {}

  async notify(event: DomainEvent) {
    for (const user of await this.audience(event)) {
      for (const ch of await this.prefs.channelsFor(user, event.type)) {
        await this.queue.enqueue({ id: \`\${event.id}:\${user.id}:\${ch}\`, user, ch, msg: render(event, ch) });  // id = idempotency key
      }
    }
  }
}

// worker
queue.consume(async (job) => {
  if (await sent.has(job.id)) return;                       // dedupe
  await retry(() => channels.get(job.ch)!.send(job.user, job.msg), { max: 5, backoff: 'exp+jitter' });
  await sent.add(job.id);
}, { onGiveUp: (job) => dlq.push(job) });` },
    drill: [
      { q: 'How do you avoid sending the same notification twice?', a: 'Give every logical notification a deterministic id (event + user + channel), store processed ids, and make the worker idempotent so retries or duplicate queue deliveries are ignored.' },
      { q: 'How do you prioritise OTP over marketing?', a: 'Separate queues (or priorities) with dedicated worker capacity, so bulk campaigns cannot starve time-critical messages.' },
      { q: 'What if the SMS provider is down?', a: 'Retry with backoff, trip a circuit breaker, fail over to a secondary provider or another channel, and surface the failure through the DLQ and alerts.' },
    ],
    quiz: { q: 'Why enqueue notifications instead of sending inline in the request?', options: ['It uses less code', 'It decouples the user request from slow providers and enables retries', 'Queues are free', 'It guarantees exactly-once delivery'], answer: 1, why: 'Slow or failing providers should not block or fail the original action.' },
  },
  {
    id: 'star-method', n: 8, cat: 'behavioral', icon: '⭐', title: 'The STAR method',
    tagline: 'Situation, Task, Action, Result — with 60% of the time on Action.',
    problem: 'Behavioral rounds often decide offers for equal technical candidates. Structured stories show judgement, ownership and communication.',
    idea: [
      '**S**ituation (1–2 sentences of context), **T**ask (what you were responsible for), **A**ction (the steps *you* took, decisions and trade-offs — the bulk of the answer), **R**esult (measurable outcome and what you learned). Aim for 90–120 seconds. Say "I", not only "we": interviewers are hiring you.',
      'Make results concrete: latency down 40%, incidents cut from 5 to 1 per month, onboarding time halved, $12k/month saved. If you lack numbers, use proxies (team adoption, stakeholder feedback). Finish with a **reflection**: what you would do differently — it signals growth.',
      'Practise out loud and record yourself. Keep each story flexible enough to answer several questions (conflict, failure, leadership) by changing the emphasis.',
    ],
    terms: [
      { t: 'STAR+L', d: 'STAR plus a Learning at the end.' },
      { t: 'Impact', d: 'The business or user effect of your work, ideally quantified.' },
      { t: 'Signal', d: 'What the interviewer is trying to learn from the question.' },
    ],
    tryIt: ['Write a real story into the four boxes and watch the coach flags.', 'Cut the Situation until it is under 25% of the answer.', 'Add a number to the Result and one thing you would change.'],
    say: ['Short setup, long action, measured result.', 'I did, not we did.', 'End with what you learned.'],
    watch: ['Ten minutes of context before any action.', 'Describing the team’s work without your part.', 'Blaming others in a conflict story.'],
    code: { title: 'A well-shaped answer', lang: 'text', heading: 'An example', src: `Q: Tell me about a time you improved performance.

S: Our checkout API p95 was 2.4 s and abandonment was rising before Black Friday.
T: I owned the order service and had two weeks to get it under 800 ms.
A: I traced requests and found 60% of time in an N+1 query loading product data. I replaced it with a
   batched query, added a composite index, and cached the price list in Redis with a 60 s TTL. I load-tested
   with k6 at 3× expected traffic, then rolled out behind a flag to 5% before 100%.
R: p95 fell to 520 ms, DB CPU dropped from 85% to 40%, and checkout conversion rose 3.1% during the sale.
   I learned to add query-count assertions to our tests so N+1s are caught in CI.` },
    drill: [
      { q: 'How long should a behavioral answer be?', a: 'About 90–120 seconds. Long enough for specifics, short enough to leave room for follow-up questions.' },
      { q: 'You only have team results, no personal numbers. What do you do?', a: 'State the team result and then isolate your contribution: "I designed the retry logic, which cut failed jobs by 30%." Be precise about your part.' },
      { q: 'What do interviewers listen for?', a: 'Ownership, clear reasoning and trade-offs, collaboration, self-awareness, and results — not heroics.' },
    ],
    quiz: { q: 'In STAR, which part should take the most time?', options: ['Situation', 'Task', 'Action', 'Result'], answer: 2, why: 'Your actions and decisions are the evidence the interviewer is evaluating.' },
  },
  {
    id: 'story-bank', n: 9, cat: 'behavioral', icon: '🏦', title: 'Build your story bank',
    tagline: 'Prepare 6–8 stories; reuse them for dozens of questions.',
    problem: 'You cannot memorise answers to every question. A small portfolio of well-rehearsed stories covers almost all of them.',
    idea: [
      'Pick stories from the last 2–3 years with real stakes. Cover these themes: **1. a project you are proud of (impact)**, **2. a conflict or disagreement**, **3. a failure or mistake**, **4. leading without authority / mentoring**, **5. a tight deadline or ambiguity**, **6. a technical deep-dive/hard bug**, **7. an influence/persuasion win**, **8. a time you received tough feedback**.',
      'For each story write: one-line headline, context, your role, 3–4 key actions with trade-offs, numeric results, lesson, and the **tags** of questions it answers. Prepare follow-ups: "what would you do differently?", "what did the other person say?", "how did you measure it?".',
      'Map companies’ values (Amazon Leadership Principles, Google’s "Googleyness", Meta’s focus on impact/speed) to your stories. Rehearse with a friend; the goal is natural delivery, not recitation.',
    ],
    terms: [
      { t: 'Story bank', d: 'A table of reusable stories tagged by theme.' },
      { t: 'Follow-up ladder', d: 'The deeper questions an interviewer asks after your answer.' },
      { t: 'Leadership principles', d: 'A company’s explicit values that behavioral questions probe.' },
    ],
    say: ['6–8 stories cover everything.', 'One story, many angles.', 'Know the numbers and the lesson.'],
    watch: ['Using one story for every question.', 'Inventing details you cannot defend.', 'Stories older than five years.'],
    code: { title: 'Story bank template', lang: 'md', heading: 'Template', src: `| # | Headline                          | Themes                          | Key numbers                 | Lesson                     |
|---|-----------------------------------|---------------------------------|-----------------------------|----------------------------|
| 1 | Cut checkout p95 2.4s → 0.5s      | impact, ownership, technical    | -78% latency, +3.1% conv.   | measure before optimising  |
| 2 | Disagreed on monolith split       | conflict, influence             | decision doc, 2-week spike  | disagree, then commit      |
| 3 | Shipped a bug that dropped orders | failure, accountability         | 40 min incident, 120 orders | add canary + alert         |
| 4 | Onboarded 3 juniors               | mentoring, leadership           | ramp 8 → 4 weeks            | pair early, delegate real work |
| 5 | Vague "make search better" ask    | ambiguity, prioritisation       | defined 3 KPIs              | clarify success first      |` },
    drill: [
      { q: 'Tell me about a time you failed.', a: 'Pick a real, moderate failure you owned. Explain the context, what you did wrong, how you detected and fixed it, the impact, and the concrete process change you made afterwards. Avoid disguised strengths ("I work too hard").' },
      { q: 'Describe a conflict with a teammate.', a: 'Show empathy and a data-driven resolution: understand their goal, align on criteria, propose an experiment or doc, and commit to the decision. Do not villainise the other person.' },
      { q: 'What is your biggest weakness?', a: 'Name a real, non-critical weakness, show what you are doing about it (specific habits or feedback loops) and evidence of progress.' },
    ],
    quiz: { q: 'Best way to prepare for unknown behavioral questions?', options: ['Memorise 50 scripted answers', 'Prepare 6–8 flexible stories mapped to common themes', 'Improvise everything', 'Only practise technical problems'], answer: 1, why: 'A small, well-tagged bank can be adapted to many prompts.' },
  },
  {
    id: 'conflict-feedback', n: 10, cat: 'behavioral', icon: '🤝', title: 'Conflict, feedback & failure',
    tagline: 'Show maturity: disagree well, take feedback, own mistakes.',
    problem: 'These are the questions that reveal how it feels to work with you. Defensive or blame-shifting answers are the most common reason strong engineers are rejected.',
    idea: [
      '**Conflict**: describe a genuine disagreement (technical approach, priorities, estimates). Show you sought to understand the other view, used evidence (benchmarks, prototypes, a decision doc), involved the right people, and either won with data or **disagreed and committed**. End with the relationship still intact.',
      '**Feedback**: share feedback you received that stung, how you responded (asked clarifying questions, thanked them, made a plan) and what changed. Also be ready to explain how you **give** feedback: specific, timely, kind, about behaviour and impact, with a suggestion.',
      '**Failure/incident**: use a blameless structure — what happened, impact, your role, timeline, root cause (system and process, not a person), fix, and prevention. Quantify the impact honestly. Interviewers trust people who can describe a real mistake without drama.',
    ],
    terms: [
      { t: 'Disagree and commit', d: 'Voice your view, then fully support the decision once made.' },
      { t: 'Blameless post-mortem', d: 'Analysis focused on systems and learning, not blame.' },
      { t: 'SBI', d: 'Situation–Behaviour–Impact: a format for giving feedback.' },
    ],
    say: ['Seek to understand before persuading.', 'Own the mistake, then the fix, then the prevention.', 'Feedback is a gift; ask for more.'],
    watch: ['"I never fail"/"no conflicts".', 'Painting a colleague as incompetent.', 'Victory-lap stories where you were simply right.'],
    code: { title: 'Incident story skeleton', lang: 'text', heading: 'Blameless structure', src: `What happened:   A migration I ran locked the orders table for 12 minutes at peak.
Impact:          ~1,400 failed checkouts; support tickets spiked.
My role:         I wrote and ran the migration.
Root cause:      No lock-timeout and no staging test at production data size (a process gap).
Fix:             Rolled back, re-ran as an online migration in batches.
Prevention:      Added migration linting + a staging data-volume check; presented the post-mortem to the team.
Learning:        Treat "small" schema changes as production changes.` },
    drill: [
      { q: 'A teammate insists on an approach you think is wrong. What do you do?', a: 'Ask questions to understand their constraints, share data or run a quick prototype/benchmark, write the trade-offs down, involve a tech lead if needed, and if the decision goes the other way, commit and help it succeed.' },
      { q: 'How do you respond to critical feedback in a code review?', a: 'Assume good intent, clarify the concern, separate ego from the code, fix or explain with evidence, and thank the reviewer; follow up if a pattern reveals a knowledge gap.' },
      { q: 'How do you give difficult feedback?', a: 'Privately and promptly, using specifics (situation, behaviour, impact), asking for their view and agreeing on a next step.' },
    ],
    quiz: { q: 'In a failure story, what makes the strongest ending?', options: ['It was not my fault', 'Concrete process changes that prevent a repeat', 'A joke', 'Changing the subject'], answer: 1, why: 'Prevention shows learning and ownership.' },
  },
  {
    id: 'leadership-ownership', n: 11, cat: 'behavioral', icon: '🧭', title: 'Ownership, leadership & senior signals',
    tagline: 'Scope, influence, mentoring and judgement under ambiguity.',
    problem: 'For mid/senior roles the bar shifts from "can you build it?" to "can you decide what to build, bring others along and own outcomes?".',
    idea: [
      '**Ownership**: you follow problems beyond your ticket — monitor what you ship, fix root causes, write the runbook, fix the build. **Scope** grows with level: task → feature → system → multiple teams. Describe ambiguity you resolved: you clarified the goal, defined success metrics, chose a smallest-valuable slice and communicated trade-offs.',
      '**Influence without authority**: write design docs/RFCs, build consensus with data, address stakeholders’ concerns early, and make it easy to say yes. **Mentoring**: pair, review for learning, delegate stretch tasks, give credit publicly. **Judgement**: know when to move fast (reversible "two-way door" decisions) and when to slow down (irreversible ones); balance debt, speed and quality; say no with reasons.',
      'Communication matters: summarise status, risks and asks up front; write short, precise docs; escalate early with options; make decisions visible. Show impact in business terms (revenue, cost, reliability, developer velocity), not only technical ones.',
    ],
    terms: [
      { t: 'RFC / design doc', d: 'A written proposal that invites review and records decisions.' },
      { t: 'Two-way door', d: 'A reversible decision that can be made quickly.' },
      { t: 'Bias for action', d: 'Prefer moving with calculated risk over waiting for perfect data.' },
    ],
    say: ['Own outcomes, not tasks.', 'Write it down and build consensus.', 'Quantify business impact.'],
    watch: ['Hero culture: doing everything yourself.', 'Describing only technical details with no "why".', 'Never mentioning trade-offs you rejected.'],
    code: { title: 'Mini design-doc outline', lang: 'md', heading: 'A one-page RFC', src: `# RFC: Move image processing to a queue
**Problem**   Uploads time out at p95 > 8s during peaks; 2% error rate.
**Goals**     p95 upload < 1s; no data loss; ≤ 2 weeks of work.  **Non-goals**  new image formats.
**Options**   A) scale web tier · B) async queue + workers (recommended) · C) third-party service
**Decision**  B — cheapest, reuses our SQS + worker pattern. Cost ≈ $300/mo.
**Risks**     eventual availability of thumbnails → show placeholder; poison messages → DLQ.
**Rollout**   flag at 5% → 25% → 100%; rollback = flip flag.
**Success**   p95 < 1s, error rate < 0.2%, no support tickets about missing images.` },
    drill: [
      { q: 'Tell me about a time you led without authority.', a: 'Describe identifying a cross-team problem, writing a proposal with data, listening to objections, adjusting the plan, getting buy-in, and the measurable result. Highlight how you made it easy for others to contribute.' },
      { q: 'How do you handle an ambiguous request?', a: 'Clarify the underlying goal and users, propose success metrics, list assumptions, deliver a thin slice quickly to learn, and keep stakeholders updated as understanding improves.' },
      { q: 'How do you decide what not to build?', a: 'Compare impact vs effort against goals, consider opportunity cost and reversibility, share the reasoning transparently and revisit when constraints change.' },
    ],
    quiz: { q: 'A reversible decision with low risk should usually be…', options: ['Escalated to the CEO', 'Made quickly by the team, then learned from', 'Delayed until all data exists', 'Avoided'], answer: 1, why: 'Two-way-door decisions favour speed because mistakes are cheap to undo.' },
  },
  {
    id: 'hld-framework', n: 12, cat: 'craft', icon: '⏱️', title: 'The 45-minute system design framework',
    tagline: 'A repeatable structure so you never freeze on a blank whiteboard.',
    problem: 'System design interviews reward structure and trade-offs. A template stops you from jumping into boxes before you know the problem.',
    idea: [
      '**1. Requirements (5 min)**: functional (what it does), non-functional (scale, latency, availability, consistency, durability), constraints and out-of-scope. **2. Estimates (3–5 min)**: users, QPS, storage, bandwidth (see the estimation lesson). **3. API (3 min)**: main endpoints and data model. **4. High-level design (10 min)**: clients → CDN/LB → services → cache/DB/queue; trace one write and one read.',
      '**5. Deep dives (15 min)**: pick the 2–3 hardest parts — data model and sharding, caching, fan-out, consistency, search, real-time, hot keys — and discuss alternatives and trade-offs. **6. Reliability & ops (5 min)**: failure modes, replication, multi-region, rate limiting, monitoring, security, cost. **7. Wrap up**: summarise, name bottlenecks and what you would build next.',
      'Habits: think aloud, state assumptions, justify each component by a requirement, quantify, mention trade-offs ("SQL for transactions, Cassandra for the feed"), and ask the interviewer where to go deeper. The rest of this site (Scaling Playbook, Architectures, Case Studies) is your toolbox for step 4–6.',
    ],
    terms: [
      { t: 'Functional vs non-functional', d: 'What the system does vs how well (latency, scale, availability).' },
      { t: 'Bottleneck', d: 'The component that limits overall throughput.' },
      { t: 'Trade-off', d: 'A choice gaining one property at the cost of another.' },
    ],
    say: ['Requirements → estimates → API → design → deep dive → ops.', 'Every box justified by a requirement.', 'Name trade-offs out loud.'],
    watch: ['Starting with technology names.', 'Ignoring failure and scale.', 'Silent thinking for minutes.'],
    code: { title: 'Time-boxed checklist', lang: 'text', heading: 'Checklist', src: `[ 0- 5] Clarify: users, core features, scale, latency, consistency, what's out of scope
[ 5-10] Estimate: DAU → QPS (avg, peak), storage/yr, bandwidth, read:write ratio
[10-13] API + data model: 3–5 endpoints, main tables/keys
[13-23] High-level diagram: client → CDN → LB → services → cache → DB → queue → workers
[23-38] Deep dives: sharding/keys, caching, fan-out, consistency, hot spots, search
[38-43] Failure modes, monitoring, security, cost, multi-region
[43-45] Summary + what I'd improve next` },
    drill: [
      { q: 'Why estimate before drawing?', a: 'Numbers decide the design: 100 QPS fits one database, 100,000 QPS needs caching, sharding and queues. Estimates justify each component and show engineering judgement.' },
      { q: 'How do you choose which parts to deep dive?', a: 'Ask the interviewer, and pick the parts that are hardest or most unique to the problem (feed fan-out, matching, seat locking, consistency of payments).' },
      { q: 'What if you do not know a technology?', a: 'Say so, describe the property you need (e.g. a distributed, ordered log) and design with what you know, naming the trade-offs. Honesty beats bluffing.' },
    ],
    quiz: { q: 'Which step usually comes first in a system design interview?', options: ['Choosing the database', 'Clarifying requirements and scale', 'Drawing microservices', 'Naming a cloud provider'], answer: 1, why: 'Requirements drive every later decision.' },
  },
  {
    id: 'estimation', n: 13, cat: 'craft', icon: '🧮', title: 'Back-of-the-envelope estimation',
    tagline: 'A few numbers and one calculator turn guesses into design decisions.',
    problem: 'Estimates show whether you can size a system and spot the bottleneck. Interviewers care about reasoning, not exact digits.',
    idea: [
      'Memorise anchors: 1 day ≈ 86,400 s ≈ 10⁵ s; 1 M requests/day ≈ 12 QPS; peak ≈ 2–5× average. Latency ladder: L1 cache ~1 ns, RAM ~100 ns, SSD read ~100 µs, same-datacenter round trip ~0.5 ms, cross-continent ~150 ms, HDD seek ~10 ms. Sizes: a tweet ≈ 300 B, a photo ≈ 200 KB–2 MB, a minute of 1080p video ≈ 50–100 MB.',
      'Process: users → actions per user → QPS (average and peak) → payload size → storage per day/year (× replication) → bandwidth. Compare against single-node limits (≈ thousands of SQL write QPS, ≈ 100 K Redis ops/s, ≈ 10 Gbps NIC) to decide whether you need sharding, caching or a CDN.',
      'Round aggressively, keep units explicit and sanity-check the result ("5 PB for tweets? too high — recheck"). State assumptions so the interviewer can adjust them.',
    ],
    terms: [
      { t: 'QPS', d: 'Queries per second; size for peak, not average.' },
      { t: 'Read:write ratio', d: 'Drives caching and replica choices.' },
      { t: 'Replication factor', d: 'Copies kept for durability; multiplies storage.' },
    ],
    tryIt: ['Model a 50 M DAU app: how many peak read QPS?', 'Increase payload to 200 KB (photos) and compare storage per year.', 'Raise retention to 10 years and note the replication cost.'],
    say: ['Use 10⁵ seconds per day.', 'Peak = 2–5× average.', 'Multiply storage by replicas.'],
    watch: ['Mixing bits and bytes.', 'Forgetting peak traffic.', 'False precision.'],
    code: { title: 'A worked example', lang: 'text', heading: 'Example: photo-sharing app', src: `Assume 100 M DAU, each uploads 1 photo/day, views 50 photos/day, photo = 500 KB.
Uploads/day = 100 M            → 100e6 / 1e5 s ≈ 1,000 write QPS  (peak ×3 ≈ 3,000)
Views/day   = 5 B              → 5e9 / 1e5   ≈ 50,000 read QPS    (peak ×3 ≈ 150,000)
Storage/day = 100 M × 0.5 MB   = 50 TB/day  → 18 PB/year → ×3 replicas ≈ 55 PB
Egress peak = 150 K × 0.5 MB   = 75 GB/s    → needs a CDN; the origin can't serve this.
Conclusion: object storage (S3-like) + CDN, metadata in a sharded DB, heavy read caching.` },
    drill: [
      { q: 'Estimate QPS for 10 M daily active users doing 20 requests each.', a: '10 M × 20 = 200 M requests/day; ÷ 10⁵ s ≈ 2,000 QPS average; with a 3× peak factor ≈ 6,000 QPS.' },
      { q: 'How much storage for 1 KB records, 1 M new per day, kept 5 years, 3 replicas?', a: '1 M × 1 KB = 1 GB/day; × 365 × 5 ≈ 1.8 TB; × 3 replicas ≈ 5.5 TB — comfortably within a single sharded cluster.' },
      { q: 'When does an estimate change the design?', a: 'When it crosses a node limit: e.g. 50,000 read QPS pushes you to caching/replicas; PB-scale storage pushes you to object storage and partitioning; Gbps-scale egress pushes you to a CDN.' },
    ],
    quiz: { q: 'Roughly how many requests per second is 1 million requests per day?', options: ['≈ 1', '≈ 12', '≈ 120', '≈ 1,200'], answer: 1, why: '1e6 / 86,400 ≈ 11.6 QPS.' },
  },
  {
    id: 'projects-questions', n: 14, cat: 'craft', icon: '📁', title: 'Project deep-dives & questions to ask',
    tagline: 'Know your own projects better than anyone and interview the company back.',
    problem: 'Many interviews are a 30-minute drill into one project on your resume. Vague answers ("we used microservices") end the conversation quickly.',
    idea: [
      'For each major project prepare: the **problem and users**, your **role**, the **architecture** (draw it in 2 minutes), key **decisions and alternatives rejected** (why Postgres, why a queue), **hard problems** (a bug, a scaling bottleneck), **metrics** (latency, users, uptime, cost), what **failed** and what you would **change**. Be ready to explain every technology listed on your resume.',
      'Expect probing: "what happens if this service goes down?", "how did you test it?", "how does it scale 10×?", "what was the schema?". Practise a 2-minute overview and a 10-minute deep dive. Honest scope ("I owned the API layer; a teammate owned the pipeline") beats claiming everything.',
      '**Ask questions back**: team and on-call practices, how decisions are made, deployment frequency, testing culture, what success looks like in 6 months, biggest technical challenge, how engineers grow. They show curiosity, and you are also evaluating whether you want the job.',
    ],
    terms: [
      { t: 'ADR', d: 'Architecture decision record: context, decision, consequences.' },
      { t: 'On-call', d: 'Rotation for responding to production incidents.' },
      { t: 'Elevator pitch', d: 'A 30–60 second summary of a project.' },
    ],
    say: ['Draw the architecture in two minutes.', 'Explain why, and what you rejected.', 'Ask about on-call, deploys and growth.'],
    watch: ['Resume tech you cannot explain.', 'Taking credit for the team’s work.', 'Having no questions at the end.'],
    code: { title: 'Project cheat-sheet', lang: 'md', heading: 'One page per project', src: `## Order service rewrite (2024)
- Problem: monolith checkout timing out; 3 teams blocked on one deploy
- My role: tech lead for 4 engineers; owned design + rollout
- Architecture: API gateway → order service (Node) → Postgres; payments via queue; Redis for idempotency keys
- Decisions: queue over sync call (payment provider p99 = 4s); Postgres over DynamoDB (transactions needed)
- Hard problem: duplicate charges on retries → idempotency keys + unique constraint
- Metrics: p95 2.4s → 0.5s · deploys weekly → daily · 99.95% availability
- Failure: first migration locked a table (12 min) → online migrations + lint
- Next time: contract tests earlier; fewer big-bang cutovers` },
    drill: [
      { q: 'Walk me through the most complex system you built.', a: 'Give a 2-minute overview (problem, users, architecture sketch), then offer to deep dive into a decision, a scaling problem or a failure. Focus on your decisions and trade-offs, not a feature list.' },
      { q: 'What would you do differently?', a: 'Name a real improvement (earlier load testing, clearer ownership, simpler design) and explain how you would apply it now — it signals reflection.' },
      { q: 'What questions do you have for us?', a: 'Examples: "How do you handle incidents and on-call?", "What does the path from commit to production look like?", "What is the biggest technical risk this team faces?", "How do you measure success for this role in 6 months?"' },
    ],
    quiz: { q: 'An interviewer asks about a technology on your resume that you used only briefly. Best response?', options: ['Claim expert level', 'Describe honestly what you did, what you learned and how you would go deeper', 'Change the subject', 'Say you forgot'], answer: 1, why: 'Honesty with a learning plan builds trust; bluffing gets exposed by follow-ups.' },
  },
  {
    id: 'offer-negotiation', n: 15, cat: 'craft', icon: '💼', title: 'Offers & negotiation',
    tagline: 'Know your market, stay collaborative, negotiate the whole package.',
    problem: 'A few well-handled emails can change compensation by 10–20%. Most candidates never ask.',
    idea: [
      'Research ranges (levels.fyi, Glassdoor, peers) for your level and city. When asked for expectations early, deflect politely ("I would like to learn more about the role; I am sure we can agree on a fair number for the level") or give a **range** whose lower end you would accept. Never lie about current pay; some regions prohibit asking.',
      'Compensation is a package: base, bonus, equity (vesting schedule, cliff, refreshers, strike price and tax treatment for options), sign-on, relocation, leave, remote policy, learning budget, title/level (it sets your future range). Competing offers are your strongest lever; timelines can often be extended by asking.',
      'Process: express enthusiasm, ask for the offer in writing, request time, then counter with specific numbers and a reason ("based on my experience and the market for this level, I am looking for X"). Stay positive and collaborative — you are about to be teammates. Get changes in writing and sleep on it.',
    ],
    terms: [
      { t: 'Total compensation', d: 'Base + bonus + equity + other benefits, usually annualised.' },
      { t: 'Vesting / cliff', d: 'Schedule on which equity becomes yours; a cliff delays the first portion.' },
      { t: 'BATNA', d: 'Best alternative to a negotiated agreement — your fallback.' },
    ],
    say: ['Ask, politely, with data.', 'Negotiate the package, not just base.', 'Get it in writing.'],
    watch: ['Accepting on the call under pressure.', 'Ultimatums and bluffing.', 'Ignoring equity terms and vesting.'],
    code: { title: 'Counter-offer email', lang: 'text', heading: 'Template', src: `Hi Priya,

Thank you — I'm excited about the role and the team's mission. Having reviewed the offer, I'd like to
discuss the compensation. Based on my experience leading the checkout rewrite and market data for
senior engineers in Bangalore, I was hoping for a base of ₹X and a sign-on of ₹Y. Is there flexibility
on the base, or on the equity grant?

I'm keen to find something that works for both of us and can decide quickly once we've talked.

Best,
Sam` },
    drill: [
      { q: 'The recruiter asks for your expected salary in the first call. What do you say?', a: 'Redirect: you would like to understand the role and level first, and you are confident you can agree on market-rate compensation. If pressed, give a researched range based on the level, with a bottom you would genuinely accept.' },
      { q: 'You have one offer and are waiting for another. How do you handle it?', a: 'Tell the first company you are excited and ask for a short extension, and tell the second you have a deadline so they can accelerate. Be honest and professional.' },
      { q: 'What should you evaluate besides salary?', a: 'Equity and vesting, growth and mentorship, scope of the role, team and manager, on-call load, remote/hybrid policy, stability of the company and learning opportunities.' },
    ],
    quiz: { q: 'You receive an offer on a call. Best response?', options: ['Accept immediately', 'Thank them, express excitement and ask for the details in writing and time to review', 'Reject', 'Demand double'], answer: 1, why: 'You need the full details and time to evaluate and counter thoughtfully.' },
  },
  {
    id: 'study-plan', n: 16, cat: 'craft', icon: '📅', title: 'Your 8-week plan',
    link: { href: 'https://algolab-mu.vercel.app', label: '🧮 Open DSA Practice (AlgoLab) for the daily coding track' },
    tagline: 'Combine this site with a DSA practice track and mock interviews.',
    problem: 'Knowing what to study is half the battle. A schedule turns a long list into steady progress.',
    idea: [
      '**Weeks 1–2 – Fundamentals**: JavaScript core, event loop, HTTP, SQL; start daily DSA practice in your DSA project (arrays/strings/hashing → two pointers/sliding window → linked lists/stacks/queues). **Weeks 3–4 – Depth**: React or your backend framework, transactions and indexing, REST design; DSA trees, graphs, recursion/backtracking.',
      '**Weeks 5–6 – Design**: Scaling Playbook (caching, queues, sharding, replication), Architectures, then two case studies per week; LLD problems (parking lot, LRU, rate limiter) coded from scratch; DSA dynamic programming and heaps. **Week 7 – Behavioral & projects**: build your story bank, rehearse project deep-dives, security basics. **Week 8 – Mocks**: two mock interviews per week (coding, system design, behavioral), review mistakes, light revision.',
      'Daily rhythm: 1 DSA problem (timed), 1 lesson or case study, 15 minutes of speaking practice. Track weak spots in a notebook and revisit them weekly. Rest matters — consistent 2–3 hours beat weekend cramming.',
    ],
    terms: [
      { t: 'Spaced repetition', d: 'Revisiting material at growing intervals to retain it.' },
      { t: 'Mock interview', d: 'A realistic practice session with a peer or platform.' },
      { t: 'Deliberate practice', d: 'Focused work on your weakest areas with feedback.' },
    ],
    say: ['Breadth first, then depth.', 'Speak your answers aloud.', 'Mock interviews expose gaps fast.'],
    watch: ['Only watching videos without practising.', 'Skipping behavioral prep.', 'Burning out in week 3.'],
    code: { title: 'Weekly schedule', lang: 'text', heading: 'Template', src: `Mon  DSA (1 timed problem) + 1 lesson (frontend or backend)
Tue  DSA + LLD problem coded from scratch
Wed  DSA + 1 case study (draw it from memory, then compare)
Thu  DSA + SQL / JS drills + re-read yesterday's weak points
Fri  Behavioral story practice (record yourself) + project deep-dive
Sat  Mock interview (system design or coding) + review
Sun  Rest, light revision of quick-checks you missed` },
    drill: [
      { q: 'How should you split time between DSA and system design?', a: 'For most full-stack loops roughly half on coding practice early on, shifting toward design, behavioral and mocks in the final weeks. Weight it by the company’s actual interview format.' },
      { q: 'How do you know you are ready?', a: 'You solve typical medium problems in 25–30 minutes, can draw and defend a design for common systems in 45 minutes, deliver stories calmly and score well in mock interviews.' },
      { q: 'What do you do the day before?', a: 'Light review, sleep, test your setup if remote, prepare questions to ask, and avoid cramming new topics.' },
    ],
    quiz: { q: 'Which habit helps most in the last two weeks?', options: ['Learning new frameworks', 'Mock interviews with feedback', 'Reading only theory', 'Avoiding practice'], answer: 1, why: 'Realistic practice reveals timing and communication gaps that studying alone does not.' },
  },
];
