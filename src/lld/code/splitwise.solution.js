// Expense sharing. All money is integer cents (never floats). Split rules are strategies.
const equal = (amount, users) => { // remainder cents go to the first users so shares always sum to amount
  const base = Math.floor(amount / users.length), extra = amount - base * users.length;
  return Object.fromEntries(users.map((u, i) => [u, base + (i < extra ? 1 : 0)]));
};
const exact = (amount, users, shares) => {
  if (users.reduce((s, u) => s + shares[u], 0) !== amount) throw new Error('exact shares must add up to the amount');
  return { ...shares };
};
const percent = (amount, users, pct) => {
  if (users.reduce((s, u) => s + pct[u], 0) !== 100) throw new Error('percentages must add up to 100');
  const out = {}; let used = 0;
  users.forEach((u, i) => { out[u] = i === users.length - 1 ? amount - used : Math.floor((amount * pct[u]) / 100); used += out[u]; });
  return out;
};
const SPLITS = { equal, exact, percent };

class Splitwise {
  constructor() { this.net = new Map(); this.expenses = []; } // net > 0: others owe this person; net < 0: this person owes
  _add(u, v) { this.net.set(u, (this.net.get(u) || 0) + v); }
  addExpense({ paidBy, amount, users, type = 'equal', detail }) {
    if (!Number.isInteger(amount) || amount <= 0) throw new Error('amount must be positive integer cents');
    const shares = SPLITS[type](amount, users, detail);
    this._add(paidBy, amount);
    for (const u of users) this._add(u, -shares[u]);
    this.expenses.push({ paidBy, amount, shares });
    return shares;
  }
  balance(user) { return this.net.get(user) || 0; }
  // Greedy settle-up: repeatedly match the biggest debtor with the biggest creditor.
  simplify() {
    const cr = [], db = [];
    for (const [u, v] of this.net) { if (v > 0) cr.push([u, v]); else if (v < 0) db.push([u, -v]); }
    const out = [];
    while (cr.length && db.length) {
      cr.sort((a, b) => b[1] - a[1]); db.sort((a, b) => b[1] - a[1]);
      const pay = Math.min(cr[0][1], db[0][1]);
      out.push({ from: db[0][0], to: cr[0][0], amount: pay });
      cr[0][1] -= pay; db[0][1] -= pay;
      if (cr[0][1] === 0) cr.shift(); if (db[0][1] === 0) db.shift();
    }
    return out;
  }
}
