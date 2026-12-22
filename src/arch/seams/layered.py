# presentation -> business -> persistence. Each layer calls only the one below it.
class OrderRepository:                           # persistence layer
    def __init__(self):
        self.rows = {}

    def save(self, order):
        self.rows[order["id"]] = order
        return order


class OrderService:                              # business layer: the rules
    def __init__(self, repo):
        self.repo = repo

    def place(self, items):
        if not items:
            raise ValueError("empty order")
        total = sum(i["price"] * i["qty"] for i in items)
        return self.repo.save({"id": len(self.repo.rows) + 1, "items": items, "total": total})


class OrderController:                           # presentation layer: request in, response out
    def __init__(self, service):
        self.service = service

    def post(self, body):
        try:
            return {"status": 201, "body": self.service.place(body["items"])}
        except ValueError as e:
            return {"status": 400, "body": {"error": str(e)}}


controller = OrderController(OrderService(OrderRepository()))
print(controller.post({"items": [{"price": 10, "qty": 2}]}))   # 201, total 20
print(controller.post({"items": []}))                          # 400
# The controller never touches the repository. Skipping a layer is how layered code rots.
