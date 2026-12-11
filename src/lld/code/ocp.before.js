function discount(order) {
  if (order.type === 'regular') return order.total * 0.0;
  if (order.type === 'student') return order.total * 0.1;
  if (order.type === 'vip') return order.total * 0.2;
  // every new customer type means editing (and re-testing) this function
  throw new Error('unknown type');
}
