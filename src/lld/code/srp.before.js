class Invoice {
  constructor(items) { this.items = items; }
  total() { return this.items.reduce((s, i) => s + i.price * i.qty, 0); }
  // Three more reasons to change this class:
  toHtml() { return '<h1>Invoice</h1>' + this.items.map((i) => `<p>${i.name}</p>`).join(''); }
  saveToDatabase(db) { db.insert('invoices', { total: this.total() }); }
  sendEmail(smtp, to) { smtp.send(to, this.toHtml()); }
}
