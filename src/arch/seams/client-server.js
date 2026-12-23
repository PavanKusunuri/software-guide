// SERVER: the authority. Never trust anything a client sends.
const prices = { 'sku-1': 20, 'sku-2': 35 };      // the truth lives here, not in the browser

function checkout(session, body) {
  if (!session.userId) return { status: 401 };    // authenticate in ONE place
  const bad = body.items.some((i) => !(i.sku in prices) || !(i.qty > 0));
  if (bad) return { status: 400 };                // validate every input
  const total = body.items.reduce((sum, i) => sum + prices[i.sku] * i.qty, 0);   // ignore any client-sent price
  return { status: 200, total };
}

// CLIENT: a thin view. The user controls it (dev tools, a script), so it can only ASK.
console.log(checkout({ userId: 7 }, { items: [{ sku: 'sku-1', qty: 2, price: 0.01 }] }));   // total 40: the 1-cent "price" is ignored
console.log(checkout({}, { items: [] }));                                                    // 401
console.log(checkout({ userId: 7 }, { items: [{ sku: 'sku-9', qty: 1 }] }));                 // 400
