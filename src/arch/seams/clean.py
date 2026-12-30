from datetime import date

# ENTITY (innermost ring): pure business rule, imports nothing from the app
def can_refund(order, today):
    return order["paid"] and (today - order["paid_at"]).days <= 30


# USE CASE: depends on PORTS (small interfaces it owns), never on a database or framework
def refund_order(orders, payments, order_id, today):
    order = orders.get(order_id)
    if not order or not can_refund(order, today):
        return {"ok": False, "reason": "not refundable"}
    payments.refund(order["id"], order["total"])
    return {"ok": True}


# OUTERMOST RING: adapters that fit the ports. Swap them freely (SQL, REST, in-memory)
class Orders:
    def get(self, order_id):
        return {"id": order_id, "paid": True, "paid_at": date(2026, 1, 1), "total": 50}

class Payments:
    def refund(self, order_id, amount):
        print("refunded", amount, "on order", order_id)


print(refund_order(Orders(), Payments(), 7, date(2026, 1, 10)))   # {'ok': True}
print(refund_order(Orders(), Payments(), 7, date(2026, 3, 10)))   # too late
# Dependencies point inward only: the entity knows nothing about use cases, use cases nothing about SQL.
