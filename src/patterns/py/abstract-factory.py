import os


class S3Storage:
    def put(self, key, data): print("S3 put", key)

class SqsQueue:
    def send(self, msg): print("SQS send", msg)

class GcsStorage:
    def put(self, key, data): print("GCS put", key)

class PubSubQueue:
    def send(self, msg): print("PubSub publish", msg)

class MemoryStorage(dict):            # great for tests
    def put(self, key, data): self[key] = data

class NullQueue:
    def send(self, msg): pass


# One family per provider, so you can never mix S3 with Pub/Sub:
CLOUDS = {
    "aws":   {"storage": S3Storage,     "queue": SqsQueue},
    "gcp":   {"storage": GcsStorage,    "queue": PubSubQueue},
    "local": {"storage": MemoryStorage, "queue": NullQueue},
}
cloud = CLOUDS[os.environ.get("CLOUD", "local")]

# App code is provider-agnostic and always consistent:
cloud["storage"]().put("report.pdf", b"...")
cloud["queue"]().send({"type": "report.ready"})
