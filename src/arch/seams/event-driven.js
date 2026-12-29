const handlers = {};
const on = (type, fn) => (handlers[type] ??= []).push(fn);
const publish = (event) => (handlers[event.type] ?? []).forEach((fn) => fn(event));   // a real broker sits here

// Brokers deliver "at least once", so every consumer must tolerate duplicates:
const idempotent = (fn) => {
  const seen = new Set();
  return (event) => { if (seen.has(event.id)) return; seen.add(event.id); fn(event); };
};

on('OrderPlaced', idempotent((e) => console.log('email receipt for order', e.orderId)));
on('OrderPlaced', idempotent((e) => console.log('reserve stock for order', e.orderId)));
// A new consumer (analytics, fraud check) is one more on(...). The publisher never changes.

const event = { id: 'evt-1', type: 'OrderPlaced', orderId: 42 };
publish(event);
publish(event);   // the broker retried: each consumer still acts only once
