# orders-service: owns its own data and calls inventory-service over the network
import asyncio

orders = {}                                        # its own database; no other service reads it


async def place_order(sku, qty, inventory):
    try:
        reserved = await asyncio.wait_for(inventory.reserve(sku, qty), timeout=0.3)   # network can be slow or down
    except (asyncio.TimeoutError, ConnectionError):
        return {"status": 503, "error": "inventory unavailable, try again"}           # degrade, don't hang
    if not reserved:
        return {"status": 409, "error": "out of stock"}
    order = {"id": len(orders) + 1, "sku": sku, "qty": qty}
    orders[order["id"]] = order
    return {"status": 201, "order": order}


class Inventory:
    def __init__(self, result, delay=0):
        self.result, self.delay = result, delay

    async def reserve(self, sku, qty):
        await asyncio.sleep(self.delay)
        return self.result


async def main():
    print(await place_order("A-1", 1, Inventory(True)))               # 201
    print(await place_order("A-1", 1, Inventory(False)))              # 409
    print(await place_order("A-1", 1, Inventory(True, delay=2)))      # 503 after 0.3s, not 2s

asyncio.run(main())
