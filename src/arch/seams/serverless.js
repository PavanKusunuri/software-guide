// Create expensive clients OUTSIDE the handler: they are reused while the instance stays warm.
const store = new Map();   // stand-in for DynamoDB / S3. Real instances come and go, so never keep state in memory.

// The handler is stateless: everything it needs arrives in the event or lives in managed storage.
async function handler(event) {
  const { requestId, userId, amount } = event;

  if (store.has(requestId)) return store.get(requestId);   // retries are normal, so make the work idempotent

  const result = { statusCode: 200, body: JSON.stringify({ userId, charged: amount }) };
  store.set(requestId, result);
  return result;
}

(async () => {
  const event = { requestId: 'req-1', userId: 7, amount: 25 };
  console.log(await handler(event));
  console.log(await handler(event));   // platform retried: same result, no double charge
})();
