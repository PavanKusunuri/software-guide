// Single Responsibility: one reason to change per class. Invoice = business data; others = presentation, storage, delivery.
class Invoice {
  constructor(items) { this.items = items; }
  total() { return this.items.reduce((s, i) => s + i.price * i.qty, 0); }
}
class InvoiceHtmlRenderer { render(inv) { return '<h1>Invoice</h1>' + inv.items.map((i) => `<p>${i.name}</p>`).join(''); } }
class InvoiceRepository { constructor(db) { this.db = db; } save(inv) { this.db.insert('invoices', { total: inv.total() }); } }
class InvoiceMailer {
  constructor(smtp, renderer) { this.smtp = smtp; this.renderer = renderer; }
  send(inv, to) { this.smtp.send(to, this.renderer.render(inv)); }
}
