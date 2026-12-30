from html import escape
from flask import Flask, request

app = Flask(__name__)


# MODEL: rules + data access, no HTTP, no HTML
class OrderModel:
    @staticmethod
    def total_for(user_id, items):
        user = users.get(user_id)
        subtotal = sum(i["price"] * i["qty"] for i in items)
        return subtotal * 0.9 if user["vip"] else subtotal      # business rule lives here


# VIEW: pure presentation (escape anything a user could have typed)
def order_view(total, items):
    rows = "".join(f"<li>{escape(i['name'])} x {i['qty']}</li>" for i in items)
    return f"<h1>Order</h1><ul>{rows}</ul><b>{total:.2f}</b>"


# CONTROLLER: glue
@app.post("/orders/preview")
def preview():
    data = request.get_json()                                    # input
    total = OrderModel.total_for(data["user_id"], data["items"]) # ask the model
    return order_view(total, data["items"])                      # choose the view
