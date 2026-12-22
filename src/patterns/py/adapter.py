from typing import Protocol


class PaymentGateway(Protocol):               # what our app expects
    def charge(self, amount_usd: float, customer_id: str) -> dict: ...


class StripeAdapter:
    def __init__(self, stripe):
        self.stripe = stripe

    def charge(self, amount_usd, customer_id):
        intent = self.stripe.PaymentIntent.create(
            amount=round(amount_usd * 100),    # dollars -> cents (use Decimal for real money)
            currency="usd",
            customer=customer_id,
            confirm=True,
        )
        return {"ok": intent["status"] == "succeeded", "id": intent["id"]}


class PaypalAdapter:
    def __init__(self, paypal):
        self.paypal = paypal

    def charge(self, amount_usd, customer_id):
        r = self.paypal.capture_order(value=f"{amount_usd:.2f}", payer=customer_id)
        return {"ok": r["state"] == "COMPLETED", "id": r["txn"]}


# Checkout code never changes when we swap providers:
def checkout(gateway: PaymentGateway, cart):
    return gateway.charge(cart.total, cart.user_id)
