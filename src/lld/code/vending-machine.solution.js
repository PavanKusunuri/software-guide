// Vending machine as a State pattern: each state decides what every action means.
class Inventory {
  constructor(items) { this.items = new Map(Object.entries(items).map(([code, v]) => [code, { ...v }])); }
  has(code) { const i = this.items.get(code); return !!i && i.qty > 0; }
  price(code) { return this.items.get(code).price; }
  take(code) { this.items.get(code).qty--; }
}

class IdleState {
  constructor(m) { this.m = m; this.name = 'IDLE'; }
  insert(cents) { this.m.balance += cents; this.m.state = this.m.hasMoney; return 'accepted'; }
  select() { throw new Error('insert money first'); }
  cancel() { return 0; }
}
class HasMoneyState {
  constructor(m) { this.m = m; this.name = 'HAS_MONEY'; }
  insert(cents) { this.m.balance += cents; return 'accepted'; }
  select(code) {
    const m = this.m;
    if (!m.inventory.has(code)) throw new Error('sold out or unknown');
    const price = m.inventory.price(code);
    if (m.balance < price) throw new Error('need ' + (price - m.balance) + ' more');
    m.inventory.take(code);
    const change = m.balance - price;
    m.balance = 0; m.state = m.idle; // dispensing is atomic here; a real machine adds a DISPENSING state
    return { dispensed: code, change };
  }
  cancel() { const refund = this.m.balance; this.m.balance = 0; this.m.state = this.m.idle; return refund; }
}

class VendingMachine {
  constructor(items) {
    this.inventory = new Inventory(items); this.balance = 0;
    this.idle = new IdleState(this); this.hasMoney = new HasMoneyState(this); this.state = this.idle;
  }
  insert(c) { return this.state.insert(c); }
  select(code) { return this.state.select(code); }
  cancel() { return this.state.cancel(); }
}
