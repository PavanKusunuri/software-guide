class OrderService {
  constructor() {
    this.db = new MySqlDatabase();     // hard-wired to a concrete class
    this.mailer = new SendGridMailer(); // can't test without a real DB and real emails
  }
  place(order) { this.db.save(order); this.mailer.send(order.email, 'Thanks!'); }
}
