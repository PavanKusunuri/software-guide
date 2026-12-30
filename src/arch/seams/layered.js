// presentation -> business -> persistence. Each layer calls only the one below it.
const orderRepository = {                       // persistence layer
  rows: new Map(),
  save(order) { this.rows.set(order.id, order); return order; },
};

const orderService = {                          // business layer: the rules
  place(items) {
    if (!items.length) throw new Error('empty order');
    const total = items.reduce((sum, i) => sum + i.price * i.qty, 0);
    return orderRepository.save({ id: orderRepository.rows.size + 1, items, total });
  },
};

const orderController = {                       // presentation layer: request in, response out
  post(body) {
    try { return { status: 201, body: orderService.place(body.items) }; }
    catch (e) { return { status: 400, body: { error: e.message } }; }
  },
};

console.log(orderController.post({ items: [{ price: 10, qty: 2 }] }));   // 201, total 20
console.log(orderController.post({ items: [] }));                        // 400
// The controller never touches the repository. Skipping a layer is how layered code rots.
