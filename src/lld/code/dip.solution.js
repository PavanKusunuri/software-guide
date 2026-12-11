// Dependency Inversion: high-level policy depends on abstractions (any object with save/send), injected from outside.
class OrderService {
  constructor(store, mailer) { this.store = store; this.mailer = mailer; } // constructor injection
  place(order) {
    if (!order.items?.length) throw new Error('empty order');
    this.store.save(order);
    this.mailer.send(order.email, 'Thanks for your order!');
    return order.id;
  }
}
// Production would pass real adapters. Tests pass tiny fakes:
class InMemoryStore { constructor() { this.saved = []; } save(o) { this.saved.push(o); } }
class FakeMailer { constructor() { this.sent = []; } send(to, body) { this.sent.push({ to, body }); } }
