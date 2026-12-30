// A lending library. The key idea: a Title (what you search for) is not a Copy (what you carry home).
const DAY = 24 * 60 * 60 * 1000;

class Copy { constructor(barcode, title) { this.barcode = barcode; this.title = title; this.status = 'available'; } } // available | loaned | held | lost
class Title {
  constructor(isbn, name, author) { this.isbn = isbn; this.name = name; this.author = author; this.copies = []; this.queue = []; } // queue: member ids waiting, in order
}
class Member { constructor(id, name) { this.id = id; this.name = name; this.loans = new Map(); this.fineCents = 0; } } // barcode -> loan

// Rules that change often are passed in, not written into the classes.
const standardPolicy = { maxLoans: 3, days: 14, maxRenewals: 1, maxFineCents: 1000, holdDays: 3, fine: (daysLate) => Math.min(daysLate * 20, 2000) };

class Library {
  constructor({ policy = standardPolicy, now = () => Date.now(), notify = () => {} } = {}) {
    Object.assign(this, { policy, now, notify });
    this.titles = new Map(); this.copies = new Map(); this.members = new Map();
  }
  addTitle(isbn, name, author, copies = 1) {
    const t = new Title(isbn, name, author); this.titles.set(isbn, t);
    for (let i = 1; i <= copies; i++) { const c = new Copy(`${isbn}-${i}`, t); t.copies.push(c); this.copies.set(c.barcode, c); }
    return t;
  }
  join(id, name) { const m = new Member(id, name); this.members.set(id, m); return m; }
  search(text) { const q = text.toLowerCase(); return [...this.titles.values()].filter((t) => `${t.name} ${t.author}`.toLowerCase().includes(q)); }

  borrow(memberId, isbn) {
    const m = this.members.get(memberId), t = this.titles.get(isbn);
    if (m.fineCents > this.policy.maxFineCents) throw new Error('pay your fines first');
    if (m.loans.size >= this.policy.maxLoans) throw new Error('loan limit reached');
    this._expireHolds(t);
    const copy = t.copies.find((c) => c.status === 'held' && c.heldFor === memberId) || t.copies.find((c) => c.status === 'available');
    if (!copy) return null;                         // the caller can offer a reservation
    copy.status = 'loaned'; copy.heldFor = copy.heldUntil = undefined;
    t.queue = t.queue.filter((id) => id !== memberId);
    const loan = { copy, due: this.now() + this.policy.days * DAY, renewals: 0 };
    m.loans.set(copy.barcode, loan);
    return loan;
  }
  reserve(memberId, isbn) { const t = this.titles.get(isbn); if (!t.queue.includes(memberId)) t.queue.push(memberId); return t.queue.indexOf(memberId) + 1; }
  renew(memberId, barcode) {
    const loan = this.members.get(memberId).loans.get(barcode);
    if (!loan || loan.renewals >= this.policy.maxRenewals || loan.copy.title.queue.length || this.now() > loan.due) return false;
    loan.renewals++; loan.due += this.policy.days * DAY;
    return true;
  }
  giveBack(memberId, barcode) {
    const m = this.members.get(memberId), loan = m.loans.get(barcode);
    if (!loan) throw new Error('this member does not have that copy');
    m.loans.delete(barcode);
    const daysLate = Math.max(0, Math.ceil((this.now() - loan.due) / DAY));
    const fine = this.policy.fine(daysLate);
    m.fineCents += fine;
    this._passOn(loan.copy);
    return fine;
  }
  _passOn(copy) {                                   // the next person in the queue gets it, otherwise the shelf
    const next = copy.title.queue.shift();
    if (next === undefined) { copy.status = 'available'; copy.heldFor = copy.heldUntil = undefined; return; }
    copy.status = 'held'; copy.heldFor = next; copy.heldUntil = this.now() + this.policy.holdDays * DAY;
    this.notify(next, copy.title.name);
  }
  _expireHolds(t) { for (const c of t.copies) if (c.status === 'held' && this.now() > c.heldUntil) this._passOn(c); }
}
