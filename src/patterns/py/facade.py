class OrderFacade:
    def __init__(self, inventory, pricing, payments, shipping, mailer):
        self.inventory, self.pricing = inventory, pricing
        self.payments, self.shipping, self.mailer = payments, shipping, mailer

    def place_order(self, user, cart):
        self.inventory.reserve(cart.items)                       # 1
        total = self.pricing.total(cart, user)                   # 2
        try:
            payment = self.payments.charge(user, total)          # 3
            label = self.shipping.create_label(user, cart)       # 4
            self.mailer.send_receipt(user, total=total, label=label)  # 5
            return {"ok": True, "payment": payment, "label": label}
        except Exception:
            self.inventory.release(cart.items)                   # consistent cleanup
            raise


# Controllers now just do:  orders.place_order(user, cart)
