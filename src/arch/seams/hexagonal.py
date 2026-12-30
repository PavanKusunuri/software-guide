# THE HEXAGON: pure logic. It states what it NEEDS through a driven port (ledger)
class Wallet:
    def __init__(self, ledger):
        self.ledger = ledger

    def transfer(self, source, target, amount):
        if not amount > 0:
            raise ValueError("invalid amount")
        if self.ledger.balance(source) < amount:
            raise ValueError("insufficient funds")
        self.ledger.move(source, target, amount)


# DRIVEN ADAPTER: in memory for tests. A SQL adapter would implement the same two methods.
class MemoryLedger:
    def __init__(self, balances):
        self.b = balances

    def balance(self, account):
        return self.b.get(account, 0)

    def move(self, source, target, amount):
        self.b[source] -= amount
        self.b[target] = self.b.get(target, 0) + amount


# DRIVING ADAPTER: translates the outside world (HTTP here; CLI, queue or a test also work)
def http_adapter(wallet):
    def handle(req):
        try:
            wallet.transfer(req["from"], req["to"], req["amount"])
            return 204
        except ValueError:
            return 422
    return handle


balances = {"a": 100}
handle = http_adapter(Wallet(MemoryLedger(balances)))
print(handle({"from": "a", "to": "b", "amount": 30}), balances)   # 204 {'a': 70, 'b': 30}
print(handle({"from": "a", "to": "b", "amount": 500}))            # 422
