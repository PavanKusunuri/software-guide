# SERVER: the authority. Never trust anything a client sends.
PRICES = {"sku-1": 20, "sku-2": 35}               # the truth lives here, not in the browser


def checkout(session, body):
    if not session.get("user_id"):
        return {"status": 401}                    # authenticate in ONE place
    items = body["items"]
    if any(i["sku"] not in PRICES or not i["qty"] > 0 for i in items):
        return {"status": 400}                    # validate every input
    total = sum(PRICES[i["sku"]] * i["qty"] for i in items)   # ignore any client-sent price
    return {"status": 200, "total": total}


# CLIENT: a thin view. The user controls it (dev tools, a script), so it can only ASK.
print(checkout({"user_id": 7}, {"items": [{"sku": "sku-1", "qty": 2, "price": 0.01}]}))   # total 40: the 1-cent "price" is ignored
print(checkout({}, {"items": []}))                                                          # 401
print(checkout({"user_id": 7}, {"items": [{"sku": "sku-9", "qty": 1}]}))                    # 400
