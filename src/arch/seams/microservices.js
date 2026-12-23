// orders-service: owns its own data and calls inventory-service over the network
const orders = new Map();                          // its own database; no other service reads it

const withTimeout = (promise, ms) =>
  Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms))]);

async function placeOrder(sku, qty, inventory) {
  let reserved;
  try {
    reserved = await withTimeout(inventory.reserve(sku, qty), 300);   // the network can be slow or down
  } catch {
    return { status: 503, error: 'inventory unavailable, try again' }; // degrade, don't hang
  }
  if (!reserved) return { status: 409, error: 'out of stock' };
  const order = { id: orders.size + 1, sku, qty };
  orders.set(order.id, order);
  return { status: 201, order };
}

const healthy = { reserve: async () => true };
const empty   = { reserve: async () => false };
const slow    = { reserve: () => new Promise((resolve) => setTimeout(() => resolve(true), 2000)) };

(async () => {
  console.log(await placeOrder('A-1', 1, healthy));   // 201
  console.log(await placeOrder('A-1', 1, empty));     // 409
  console.log(await placeOrder('A-1', 1, slow));      // 503 after 300ms, not 2s
})();
