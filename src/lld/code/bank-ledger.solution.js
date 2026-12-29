// Bank accounts with a double-entry ledger. All money is whole cents. A movement is written once and never edited.
class Account {
  constructor(id, owner, { overdraft = 0 } = {}) { this.id = id; this.owner = owner; this.overdraft = overdraft; this.balance = 0; this.frozen = false; }
  canPay(cents) { return this.balance - cents >= -this.overdraft; }
}

class Bank {
  constructor({ now = () => new Date() } = {}) {
    this.now = now;
    this.accounts = new Map();
    this.ledger = [];            // { txId, accountId, delta, type, at }: the deltas of one transaction add up to 0
    this.results = new Map();    // idempotency key -> { request, result }
    this.nextTx = 1;
    this.open('CASH', 'the bank itself', { overdraft: Infinity }); // the other side of deposits and withdrawals
  }
  open(id, owner, options) {
    if (this.accounts.has(id)) throw new Error(`account ${id} exists`);
    const a = new Account(id, owner, options); this.accounts.set(id, a); return a;
  }
  get(id) { const a = this.accounts.get(id); if (!a) throw new Error(`no account ${id}`); return a; }

  deposit(key, id, cents) { return this._post(key, 'deposit', 'CASH', id, cents); }
  withdraw(key, id, cents) { return this._post(key, 'withdrawal', id, 'CASH', cents); }
  transfer(key, from, to, cents) { return this._post(key, 'transfer', from, to, cents); }

  // Every operation is the same movement: take from one account, give to another.
  _post(key, type, fromId, toId, cents, { correction = false } = {}) {
    const request = [type, fromId, toId, cents].join('|');
    const seen = this.results.get(key);
    if (seen) {
      if (seen.request !== request) throw new Error('this key was used for another request');
      return seen.result;                                   // a retry gets the first answer
    }
    // 1. Check everything first, so a failure changes nothing.
    if (!Number.isSafeInteger(cents) || cents <= 0) throw new Error('amount must be positive whole cents');
    if (fromId === toId) throw new Error('choose two different accounts');
    const from = this.get(fromId), to = this.get(toId);
    if (!correction) {                                      // the bank must be able to undo its own mistake
      if (from.frozen || to.frozen) throw new Error('account is frozen');
      if (!from.canPay(cents)) throw new Error('not enough money');
    }
    // 2. Then write. In a real system steps 1 and 2 are one database transaction.
    const txId = this.nextTx++, at = this.now();
    for (const [account, delta] of [[from, -cents], [to, cents]]) {
      account.balance += delta;
      this.ledger.push(Object.freeze({ txId, accountId: account.id, delta, type, at }));
    }
    const result = Object.freeze({ txId, type, from: fromId, to: toId, cents });
    this.results.set(key, { request, result });
    return result;
  }

  // A mistake is corrected with an opposite movement. History stays. The account may go below its limit.
  reverse(key, txId) {
    const [debit, credit] = this.ledger.filter((e) => e.txId === txId);
    if (!debit) throw new Error('unknown transaction');
    return this._post(key, `reversal of ${txId}`, credit.accountId, debit.accountId, credit.delta, { correction: true });
  }
  statement(id) {
    let balance = 0;
    return this.ledger.filter((e) => e.accountId === id).map((e) => ({ txId: e.txId, type: e.type, delta: e.delta, balance: (balance += e.delta) }));
  }
  audit() { // the books must balance: in total, and for each account
    const sum = (list) => list.reduce((s, e) => s + e.delta, 0);
    return sum(this.ledger) === 0 && [...this.accounts.values()].every((a) => a.balance === sum(this.ledger.filter((e) => e.accountId === a.id)));
  }
}
