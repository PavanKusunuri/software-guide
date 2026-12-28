events = []       # WRITE side: an append-only log of facts
balances = {}     # READ side: a view shaped for the screen


def signed(e):
    return e["amount"] if e["type"] == "Deposited" else -e["amount"]


def balance_from_events(account):                 # the write side validates against its OWN data
    return sum(signed(e) for e in events if e["account"] == account)


def project(e):                                   # keeps the read model up to date
    balances[e["account"]] = balances.get(e["account"], 0) + signed(e)


def handle_command(cmd):                          # COMMAND: validate, record a fact, change nothing else
    if cmd["type"] == "Withdraw" and balance_from_events(cmd["account"]) < cmd["amount"]:
        raise ValueError("insufficient funds")
    e = {"type": "Withdrawn" if cmd["type"] == "Withdraw" else "Deposited",
         "account": cmd["account"], "amount": cmd["amount"]}
    events.append(e)
    project(e)    # real systems do this asynchronously: the read side is eventually consistent


def query(account):                               # QUERY: never changes anything
    return balances.get(account, 0)


handle_command({"type": "Deposit", "account": "a", "amount": 100})
handle_command({"type": "Withdraw", "account": "a", "amount": 30})
print(query("a"))   # 70
