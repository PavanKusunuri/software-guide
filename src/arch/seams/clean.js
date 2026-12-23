// ENTITY (innermost ring): pure business rule, imports nothing
const canRefund = (order, now) => order.paid && (now - order.paidAt) / 864e5 <= 30;

// USE CASE: depends on PORTS (small interfaces it owns), never on a database or framework
function refundOrder({ orders, payments }, id, now) {
  const order = orders.get(id);
  if (!order || !canRefund(order, now)) return { ok: false, reason: 'not refundable' };
  payments.refund(order.id, order.total);
  return { ok: true };
}

// OUTERMOST RING: adapters that fit the ports. Swap them freely (SQL, REST, in-memory)
const orders = { get: (id) => ({ id, paid: true, paidAt: Date.parse('2026-01-01'), total: 50 }) };
const payments = { refund: (id, amount) => console.log('refunded', amount, 'on order', id) };

console.log(refundOrder({ orders, payments }, 7, Date.parse('2026-01-10')));   // { ok: true }
console.log(refundOrder({ orders, payments }, 7, Date.parse('2026-03-10')));   // too late
// Dependencies point inward only: the entity knows nothing about use cases, use cases nothing about SQL.
