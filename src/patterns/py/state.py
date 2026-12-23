TRANSITIONS = {
    "draft":     {"pay": "paid",    "cancel": "cancelled"},
    "paid":      {"ship": "shipped", "cancel": "cancelled"},   # cancel from paid triggers a refund elsewhere
    "shipped":   {"deliver": "delivered"},
    "delivered": {},
    "cancelled": {},
}


class Order:
    def __init__(self):
        self.state = "draft"

    def dispatch(self, action):
        nxt = TRANSITIONS[self.state].get(action)
        if nxt is None:
            raise ValueError(f'Cannot "{action}" while {self.state}')
        print(f"{self.state} --{action}--> {nxt}")
        self.state = nxt
        return self


Order().dispatch("pay").dispatch("ship")    # OK
Order().dispatch("ship")                     # raises: can't ship a draft
