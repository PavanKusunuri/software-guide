import os
from datetime import datetime
from types import SimpleNamespace


class OrderService:
    def __init__(self, payments, orders, clock, mailer):    # dependencies are explicit
        self.payments, self.orders, self.clock, self.mailer = payments, orders, clock, mailer

    def place(self, user, cart):
        charge = self.payments.charge(user.id, cart.total)
        order = self.orders.save(user_id=user.id, charge_id=charge["id"], at=self.clock())
        self.mailer.send(user.email, f"Order {order['id']} confirmed")
        return order


# Composition root: production wiring (the only place that knows concrete classes)
service = OrderService(
    payments=StripePayments(os.environ["STRIPE_KEY"]),
    orders=PgOrderRepo(pool),
    clock=datetime.now,
    mailer=SesMailer(),
)

# Unit test: no network, no database, deterministic time
sent = []
test_service = OrderService(
    payments=SimpleNamespace(charge=lambda uid, amt: {"id": "ch_1"}),
    orders=SimpleNamespace(save=lambda **o: {"id": 7, **o}),
    clock=lambda: datetime(2026, 1, 1),
    mailer=SimpleNamespace(send=lambda to, msg: sent.append((to, msg))),
)
