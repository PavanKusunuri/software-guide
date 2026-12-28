// ATM: card -> PIN (3 tries) -> withdraw with greedy note dispensing (Chain of Responsibility over denominations).
class Bank {
  constructor() { this.accounts = new Map(); }
  open(card, pin, balance) { this.accounts.set(card, { pin, balance, fails: 0, locked: false }); }
  get(card) { const a = this.accounts.get(card); if (!a) throw new Error('unknown card'); return a; }
}

class CashDispenser {
  constructor(stock) { this.stock = { ...stock }; } // { 500: 10, 100: 20, 50: 20 }
  plan(amount) { // greedy largest-first; fine for canonical denominations, returns null if impossible
    const out = {}; let left = amount;
    for (const d of Object.keys(this.stock).map(Number).sort((a, b) => b - a)) {
      const n = Math.min(this.stock[d], Math.floor(left / d));
      if (n > 0) { out[d] = n; left -= n * d; }
    }
    return left === 0 ? out : null;
  }
  dispense(plan) { for (const d in plan) this.stock[d] -= plan[d]; }
}

class ATM {
  constructor(bank, cash) { this.bank = bank; this.cash = cash; this.card = null; this.authed = false; }
  insertCard(card) { const a = this.bank.get(card); if (a.locked) throw new Error('card locked'); this.card = card; this.authed = false; }
  enterPin(pin) {
    if (!this.card) throw new Error('insert card first');
    const a = this.bank.get(this.card);
    if (a.pin === pin) { a.fails = 0; this.authed = true; return true; }
    if (++a.fails >= 3) { a.locked = true; this.eject(); throw new Error('card locked'); }
    throw new Error('wrong pin');
  }
  balance() { this._auth(); return this.bank.get(this.card).balance; }
  withdraw(amount) {
    this._auth();
    const a = this.bank.get(this.card);
    if (amount <= 0 || amount % 10 !== 0) throw new Error('invalid amount');
    if (amount > a.balance) throw new Error('insufficient funds');
    const plan = this.cash.plan(amount);
    if (!plan) throw new Error('cannot dispense that amount');
    a.balance -= amount; this.cash.dispense(plan); // debit and dispense together; real systems use a transaction + reversal
    return plan;
  }
  eject() { this.card = null; this.authed = false; }
  _auth() { if (!this.authed) throw new Error('not authenticated'); }
}
