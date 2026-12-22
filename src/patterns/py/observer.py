import logging
from collections import defaultdict


class Emitter:
    def __init__(self):
        self._handlers = defaultdict(list)

    def on(self, event, fn):
        self._handlers[event].append(fn)
        return lambda: self._handlers[event].remove(fn)     # returns "unsubscribe"

    def emit(self, event, data):
        for fn in list(self._handlers[event]):              # copy: a listener may unsubscribe mid-loop
            try:
                fn(data)
            except Exception:
                logging.exception("listener failed")        # one bad listener won't break others


orders = Emitter()
orders.on("placed", lambda o: send_receipt(o))
orders.on("placed", lambda o: analytics.track("order", o))
stop = orders.on("placed", lambda o: warehouse.notify(o))

orders.emit("placed", {"id": 42, "total": 99})   # all three react
stop()                                            # unsubscribe when done
