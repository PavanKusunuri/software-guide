import json

# Create expensive clients OUTSIDE the handler: they are reused while the instance stays warm.
store = {}   # stand-in for DynamoDB / S3. Real instances come and go, so never keep state in memory.


# The handler is stateless: everything it needs arrives in the event or lives in managed storage.
def handler(event, context=None):
    request_id = event["request_id"]

    if request_id in store:                      # retries are normal, so make the work idempotent
        return store[request_id]

    result = {"statusCode": 200, "body": json.dumps({"user_id": event["user_id"], "charged": event["amount"]})}
    store[request_id] = result
    return result


event = {"request_id": "req-1", "user_id": 7, "amount": 25}
print(handler(event))
print(handler(event))   # platform retried: same result, no double charge
