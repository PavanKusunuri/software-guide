/* Object-oriented design questions, with short code that runs */
export const OOD_STEPS = [
  ['Limit the task', 'Which functions are needed? How many users at once? What is left out?'],
  ['Find the nouns', 'Things in the description become classes: car, space, ticket.'],
  ['Find the verbs', 'They become methods, in the class that has the necessary data.'],
  ['Draw the relations', '“Has a” is a field. “Is a” is inheritance: use it rarely.'],
  ['Walk through one case', 'A car drives in, parks, pays, leaves. What is missing?'],
  ['Change a rule', '“Now with electric cars.” How much code changes? Little: good design.'],
];

export const OOD = [
  { id: 'hash-map', icon: '#️⃣', title: 'Hash map', ask: 'Build a map with put, get and remove, all in constant time on average.', classes: ['HashMap: the array of buckets', 'Bucket: a list of [key, value]'], decide: ['**Collisions**: two keys in one bucket. A small list for each bucket is the simplest way.', '**Growing**: when it is 75% full, double the array and put everything in again. A single put may then be slow, on average it stays constant.', '**Equality**: the hash only finds the bucket. The keys themselves must still be compared.'], follow: ['Several threads? One lock per group of buckets instead of one for all.', 'Attackers choose keys that all collide: use a random secret in the hash.'], links: ['playbook:consistent-hashing', 'pattern:iterator'],
    code: `class HashMap {
  constructor(size = 8) { this.buckets = Array.from({ length: size }, () => []); this.count = 0; }

  #bucket(key) {
    let h = 0;
    for (const c of String(key)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return this.buckets[h % this.buckets.length];
  }
  get(key) { return this.#bucket(key).find((e) => e[0] === key)?.[1]; }

  put(key, value) {
    const b = this.#bucket(key);
    const e = b.find((x) => x[0] === key);
    if (e) { e[1] = value; return; }
    b.push([key, value]);
    if (++this.count > this.buckets.length * 0.75) this.#grow();
  }
  remove(key) {
    const b = this.#bucket(key);
    const i = b.findIndex((e) => e[0] === key);
    if (i < 0) return false;
    b.splice(i, 1); this.count -= 1;
    return true;
  }
  #grow() {
    const old = this.buckets.flat();
    this.buckets = Array.from({ length: this.buckets.length * 2 }, () => []);
    this.count = 0;
    for (const [k, v] of old) this.put(k, v);
  }
}`, test: 'const m = new C(); for (let i = 0; i < 500; i++) m.put("k" + i, i); m.put("k3", 99); m.remove("k4"); return m.get("k3") === 99 && m.get("k4") === undefined && m.get("k499") === 499 && m.count === 499 && !m.remove("zz");' },
  { id: 'lru-cache', icon: '🧊', title: 'LRU cache', ask: 'A cache with a fixed number of places. When it is full, throw out what was not used for the longest time.', classes: ['LRUCache', 'Node: key, value, previous, next'], decide: ['Two structures together: a **map** finds the entry at once, a **doubly linked list** keeps the order of use.', 'Each access moves the entry to the front. The one at the end goes first.', 'Two **dummy nodes** at the start and the end remove all special cases.'], follow: ['With an end time: store it in the node and check it in get.', 'In JavaScript a Map remembers the order of insertion, so delete + set is enough. Say so, then show the real structure.'], links: ['playbook:cache-policies', 'playbook:redis-cache'],
    code: `class LRUCache {
  constructor(max) {
    this.max = max; this.map = new Map();
    this.head = {}; this.tail = {};                 // dummy nodes
    this.head.next = this.tail; this.tail.prev = this.head;
  }
  #cut(n) { n.prev.next = n.next; n.next.prev = n.prev; }
  #front(n) {
    n.next = this.head.next; n.prev = this.head;
    this.head.next.prev = n; this.head.next = n;
  }
  get(key) {
    const n = this.map.get(key);
    if (!n) return undefined;
    this.#cut(n); this.#front(n);                   // just used
    return n.value;
  }
  put(key, value) {
    const old = this.map.get(key);
    if (old) { old.value = value; this.#cut(old); this.#front(old); return; }
    if (this.map.size === this.max) {
      const last = this.tail.prev;                  // unused the longest
      this.#cut(last); this.map.delete(last.key);
    }
    const n = { key, value };
    this.map.set(key, n); this.#front(n);
  }
}`, test: 'const c = new C(2); c.put("a", 1); c.put("b", 2); c.get("a"); c.put("c", 3); c.put("a", 7); c.put("d", 4); return c.get("b") === undefined && c.get("c") === undefined && c.get("a") === 7 && c.get("d") === 4 && c.map.size === 2;' },
  { id: 'call-center', icon: '☎️', title: 'Call centre', ask: 'Calls go to a free agent. If nobody is free, to a supervisor, then to the manager. Otherwise the caller waits.', classes: ['CallCenter: free people for each level, waiting calls', 'Employee: name, level', 'Call: caller, level needed'], decide: ['A **queue of free people for each level**, so you never search the whole list.', 'When somebody becomes free, look first at the **waiting calls** they may take.', '“Escalate” means: raise the needed level and assign again. No subclasses with nearly the same code.'], follow: ['Languages or subjects: the queue key becomes level + skill.', 'Important customers: a priority queue instead of a simple one.'], links: ['pattern:chain-of-responsibility', 'playbook:queues'],
    code: `const LEVELS = ['agent', 'supervisor', 'manager'];

class CallCenter {
  constructor(staff) {                               // [{ name, level: 0 }]
    this.free = LEVELS.map((_, l) => staff.filter((e) => e.level === l));
    this.waiting = [];
  }
  dispatch(call) {                                   // { caller, need: 0 }
    for (let l = call.need; l < LEVELS.length; l += 1) {
      const e = this.free[l].shift();
      if (e) { call.employee = e; return e; }
    }
    this.waiting.push(call);
    return null;
  }
  finish(call) {
    const e = call.employee; call.employee = null;
    const i = this.waiting.findIndex((c) => c.need <= e.level);
    if (i < 0) { this.free[e.level].push(e); return; }
    const [next] = this.waiting.splice(i, 1);        // the first one they may take
    next.employee = e;
  }
  escalate(call) {
    const e = call.employee;
    if (e.level === LEVELS.length - 1) return e;     // nobody above the manager
    this.finish(call);
    call.need = e.level + 1;
    return this.dispatch(call);
  }
}`, test: 'const cc = new C([{ name: "a", level: 0 }, { name: "s", level: 1 }]); const x = { need: 0 }, y = { need: 0 }, z = { need: 0 }; const r1 = cc.dispatch(x).name, r2 = cc.dispatch(y).name, r3 = cc.dispatch(z); cc.finish(x); const ok = z.employee.name === "a"; cc.finish(y); const up = cc.escalate(z).name; return r1 === "a" && r2 === "s" && r3 === null && ok && up === "s" && cc.free[0].length === 1;' },
  { id: 'deck-of-cards', icon: '🃏', title: 'Deck of cards & blackjack', ask: 'A deck that several games can use, and blackjack as an example.', classes: ['Card: suit, rank (never changes)', 'Deck: shuffle, deal', 'Hand: cards, points', 'BlackjackHand extends Hand'], decide: ['**The value belongs to the game, not to the card.** An ace is 1 or 11 in blackjack and something else in poker.', 'Shuffle with **Fisher–Yates**. Sorting with a random comparison is not fair.', 'Here inheritance fits: a blackjack hand is a hand, only the points differ.'], follow: ['Six decks: Deck takes the number in its constructor.', 'Real money: random numbers from a cryptographic source, shuffled on the server.'], links: ['q:card-game', 'pattern:template-method', 'pattern:prototype'],
    code: `const SUITS = ['♠', '♥', '♦', '♣'];
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

class Deck {
  constructor(random = Math.random) {
    this.random = random;
    this.cards = SUITS.flatMap((suit) => RANKS.map((rank) => Object.freeze({ suit, rank })));
  }
  shuffle() {                                        // Fisher–Yates
    for (let i = this.cards.length - 1; i > 0; i -= 1) {
      const j = Math.floor(this.random() * (i + 1));
      [this.cards[i], this.cards[j]] = [this.cards[j], this.cards[i]];
    }
    return this;
  }
  deal(n = 1) {
    if (n > this.cards.length) throw new Error('Not enough cards');
    return this.cards.splice(-n);
  }
}
class Hand {
  constructor(cards = []) { this.cards = [...cards]; }
  add(...cards) { this.cards.push(...cards); }
}
class BlackjackHand extends Hand {
  get points() {
    let sum = 0; let aces = 0;
    for (const { rank } of this.cards) {
      if (rank === 'A') { aces += 1; sum += 11; } else sum += Number(rank) || 10;
    }
    while (sum > 21 && aces > 0) { sum -= 10; aces -= 1; }   // ace counts 1
    return sum;
  }
  get bust() { return this.points > 21; }
}`, main: 'Deck, BlackjackHand', test: 'const d = new Deck().shuffle(); const u = new Set(d.cards.map((c) => c.suit + c.rank)).size; const h = d.deal(5); const b = (...r) => new BlackjackHand(r.map((rank) => ({ rank }))).points; return u === 52 && h.length === 5 && d.cards.length === 47 && b("A", "K") === 21 && b("A", "A", "9") === 21 && b("K", "Q", "5") === 25;' },
  { id: 'parking-lot', icon: '🅿️', title: 'Parking lot', ask: 'Several levels, spaces for motorcycles, cars and buses, a ticket when entering, and payment when leaving.', classes: ['ParkingLot: levels, tickets', 'Space: size, vehicle', 'Ticket: space, start time', 'Tariff: calculates the price'], decide: ['A vehicle has a **size**, a space has a size. “Fits” is one comparison. No class for each combination.', 'Keep a list of **free spaces by size**, so the search is quick.', 'The **price** is a separate object (strategy). New prices do not touch the parking.'], follow: ['Two entrances at the same time: assigning a space must be atomic. In a database: UPDATE … WHERE vehicle IS NULL.', 'Electric cars: an additional property of the space, not a new hierarchy.'], links: ['pattern:strategy', 'pattern:factory-method', 'case:booking'],
    code: `const SIZE = { motorcycle: 1, car: 2, bus: 3 };

class ParkingLot {
  constructor(spaces, tariff, now = Date.now) {     // [{ id, size }]
    this.tariff = tariff; this.now = now; this.tickets = new Map(); this.n = 0;
    this.free = new Map([1, 2, 3].map((s) => [s, spaces.filter((x) => x.size === s)]));
  }
  enter(type) {
    for (let s = SIZE[type]; s <= 3; s += 1) {       // smallest space that fits
      const space = this.free.get(s).shift();
      if (!space) continue;
      const ticket = { id: (this.n += 1), type, space, start: this.now() };
      this.tickets.set(ticket.id, ticket);
      return ticket;
    }
    return null;                                     // full
  }
  leave(id) {
    const t = this.tickets.get(id);
    if (!t) throw new Error('Unknown ticket');
    this.tickets.delete(id);
    this.free.get(t.space.size).push(t.space);
    return this.tariff(t.type, this.now() - t.start);
  }
}
const hourly = (type, ms) => Math.ceil(ms / 3_600_000) * { motorcycle: 1, car: 3, bus: 8 }[type];`, main: 'ParkingLot, hourly', test: 'let t = 0; const p = new ParkingLot([{ id: 1, size: 1 }, { id: 2, size: 2 }], hourly, () => t); const a = p.enter("motorcycle"), b = p.enter("motorcycle"), c = p.enter("car"); t = 2.5 * 3600000; const price = p.leave(b.id); const d = p.enter("car"); return a.space.id === 1 && b.space.id === 2 && c === null && price === 3 && d.space.id === 2;' },
  { id: 'chat-server', icon: '💬', title: 'Chat server', ask: 'Users, friends, private chats and groups: the classes, not the scaling.', classes: ['ChatServer: users, rooms', 'User: name, connection, friends', 'Room: members, messages', 'Message: sender, text, number'], decide: ['A private chat is a **room with two members**. So everything exists only once.', 'The room **numbers** its messages. Clients then notice gaps and repeats.', 'The user does not know how messages travel. It gets a function `send`: easy to test, any protocol.'], follow: ['Someone is offline: remember the last number read, and send the rest after the login.', 'Millions of users: see the Discord question and the WhatsApp case study.'], links: ['pattern:observer', 'pattern:mediator', 'q:discord', 'case:whatsapp'],
    code: `class Room {
  constructor(id, members) { this.id = id; this.members = new Set(members); this.messages = []; }

  post(sender, text) {
    if (!this.members.has(sender)) throw new Error('Not a member');
    const msg = { n: this.messages.length + 1, room: this.id, from: sender.name, text };
    this.messages.push(msg);
    for (const m of this.members) m.receive(msg);
    return msg;
  }
  since(n) { return this.messages.slice(n); }
}
class User {
  constructor(name) { this.name = name; this.send = null; this.seen = new Map(); }

  connect(send, rooms) {                             // send: any transport
    this.send = send;
    for (const r of rooms) if (r.members.has(this)) r.since(this.seen.get(r.id) ?? 0).forEach((m) => this.receive(m));
  }
  disconnect() { this.send = null; }
  receive(msg) {
    if (!this.send) return;                          // offline: comes later
    this.seen.set(msg.room, msg.n);
    this.send(msg);
  }
}`, main: 'Room, User', test: 'const a = new User("a"), b = new User("b"), x = new User("x"); const r = new Room("r", [a, b]); const got = []; a.connect(() => {}, [r]); r.post(a, "one"); r.post(a, "two"); b.connect((m) => got.push(m.text), [r]); r.post(a, "three"); b.disconnect(); r.post(a, "four"); b.connect((m) => got.push(m.text), [r]); let no = false; try { r.post(x, "!"); } catch { no = true; } return got.join() === "one,two,three,four" && no;' },
  { id: 'circular-array', icon: '⭕', title: 'Circular buffer', ask: 'A queue with a fixed size that never moves its elements. When it is full, the oldest is overwritten.', classes: ['RingBuffer: array, start, length'], decide: ['Remember **start and length**, not start and end. Otherwise “full” and “empty” look the same.', 'The position is `(start + i) % size`. Nothing is ever moved.', 'Decide what happens when it is full: overwrite (logs), refuse (orders), or wait (between threads).'], follow: ['Rotate by k: only change the start. Constant time.', 'With a size that is a power of two, `& (size - 1)` replaces the slower division.'], links: ['pattern:iterator', 'playbook:backpressure'],
    code: `class RingBuffer {
  constructor(size) { this.data = new Array(size); this.start = 0; this.length = 0; }

  push(value) {
    const size = this.data.length;
    this.data[(this.start + this.length) % size] = value;
    if (this.length < size) this.length += 1;
    else this.start = (this.start + 1) % size;       // the oldest was overwritten
  }
  shift() {
    if (!this.length) return undefined;
    const v = this.data[this.start];
    this.data[this.start] = undefined;               // let the memory go
    this.start = (this.start + 1) % this.data.length;
    this.length -= 1;
    return v;
  }
  *[Symbol.iterator]() {
    for (let i = 0; i < this.length; i += 1) yield this.data[(this.start + i) % this.data.length];
  }
}`, test: 'const r = new C(3); [1, 2, 3, 4, 5].forEach((x) => r.push(x)); const a = [...r].join(); const s = r.shift(); r.push(6); r.push(7); return a === "3,4,5" && s === 3 && [...r].join() === "5,6,7" && r.length === 3;' },
];
/* Runs the printed code with its test, so that the examples in the guide are known to work (used by scripts/check.mjs) */
export function runOod(o) { const main = o.main || o.code.match(/class (\w+)/g).pop().slice(6); return new Function(`${o.code}\n${o.main ? '' : `const C = ${main};`}\n${o.test}`)(); } // eslint-disable-line no-new-func
