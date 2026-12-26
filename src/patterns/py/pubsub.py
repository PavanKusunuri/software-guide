import asyncio
import logging
from collections import defaultdict


class Broker:
    def __init__(self):
        self._subs = defaultdict(list)         # topic -> [handler]
        self._tasks = set()                    # keep references so tasks aren't garbage-collected

    def subscribe(self, topic, handler):
        self._subs[topic].append(handler)
        return lambda: self._subs[topic].remove(handler)

    def publish(self, topic, event):
        # async + isolated: a slow or failing subscriber never blocks the publisher
        for handler in list(self._subs[topic]):
            task = asyncio.create_task(self._safe(handler, event))
            self._tasks.add(task)
            task.add_done_callback(self._tasks.discard)

    @staticmethod
    async def _safe(handler, event):
        try:
            await handler(event)
        except Exception:
            logging.exception("subscriber failed")


async def main():
    bus = Broker()
    bus.subscribe("order.placed", send_receipt)
    bus.subscribe("order.placed", reserve_stock)
    bus.subscribe("order.placed", add_loyalty_points)

    bus.publish("order.placed", {"id": "o-42", "user_id": 7, "total": 99})
    # Orders knows about NONE of the three. Adding a fourth subscriber changes nothing upstream.
    await asyncio.sleep(0.1)                   # demo only: let the handlers finish

asyncio.run(main())
