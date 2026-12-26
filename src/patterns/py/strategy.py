shipping = {
    "flat":      lambda order: 5,
    "by_weight": lambda order: 2 + order["kg"] * 1.5,
    "express":   lambda order: 15 + order["kg"] * 2,
}

def free_over(limit):                              # strategy factory
    return lambda order: 0 if order["total"] >= limit else 5


def checkout(order, strategy):
    fee = strategy(order)
    return {**order, "fee": fee, "grand": order["total"] + fee}


checkout({"total": 80, "kg": 3}, free_over(50))           # fee 0
checkout({"total": 20, "kg": 3}, shipping["by_weight"])   # fee 6.5

# Choose at runtime:
strategy = free_over(0) if user.is_prime else shipping["by_weight"]
