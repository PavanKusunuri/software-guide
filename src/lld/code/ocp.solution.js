// Open/Closed: add behaviour by adding code, not by editing tested code. Each rule is a small strategy in a registry.
class DiscountEngine {
  constructor() { this.rules = new Map(); }
  register(type, rule) { this.rules.set(type, rule); return this; } // extension point
  discount(order) {
    const rule = this.rules.get(order.type);
    if (!rule) throw new Error('unknown type ' + order.type);
    return rule(order);
  }
}
const percent = (p) => (o) => o.total * p;
const engine = new DiscountEngine().register('regular', percent(0)).register('student', percent(0.1)).register('vip', percent(0.2));
