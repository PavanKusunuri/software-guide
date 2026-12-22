// THE HEXAGON: pure logic. It states what it NEEDS through a driven port (ledger)
class Wallet {
  constructor(ledger) { this.ledger = ledger; }
  transfer(from, to, amount) {
    if (!(amount > 0)) throw new Error('invalid amount');
    if (this.ledger.balance(from) < amount) throw new Error('insufficient funds');
    this.ledger.move(from, to, amount);
  }
}

// DRIVEN ADAPTER: in memory for tests. A SQL adapter would implement the same two methods.
const memoryLedger = (b) => ({
  balance: (id) => b[id] ?? 0,
  move: (from, to, amount) => { b[from] -= amount; b[to] = (b[to] ?? 0) + amount; },
});

// DRIVING ADAPTER: translates the outside world (HTTP here; CLI, queue or a test also work)
const httpAdapter = (wallet) => (req) => {
  try { wallet.transfer(req.from, req.to, req.amount); return 204; }
  catch { return 422; }
};

const balances = { a: 100 };
const handle = httpAdapter(new Wallet(memoryLedger(balances)));
console.log(handle({ from: 'a', to: 'b', amount: 30 }), balances);   // 204 { a: 70, b: 30 }
console.log(handle({ from: 'a', to: 'b', amount: 500 }));            // 422
