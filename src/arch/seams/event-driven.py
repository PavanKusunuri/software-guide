from collections import defaultdict

handlers = defaultdict(list)

def on(event_type, fn):
    handlers[event_type].append(fn)

def publish(event):                                   # a real broker sits here
    for fn in handlers[event["type"]]:
        fn(event)

# Brokers deliver "at least once", so every consumer must tolerate duplicates:
def idempotent(fn):
    seen = set()
    def wrapper(event):
        if event["id"] in seen:
            return
        seen.add(event["id"])
        fn(event)
    return wrapper

on("OrderPlaced", idempotent(lambda e: print("email receipt for order", e["order_id"])))
on("OrderPlaced", idempotent(lambda e: print("reserve stock for order", e["order_id"])))
# A new consumer (analytics, fraud check) is one more on(...). The publisher never changes.

event = {"id": "evt-1", "type": "OrderPlaced", "order_id": 42}
publish(event)
publish(event)   # the broker retried: each consumer still acts only once
