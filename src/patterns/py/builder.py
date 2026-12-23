import json
from dataclasses import dataclass, field


@dataclass(frozen=True)                       # the finished product is immutable
class Request:
    url: str
    method: str = "GET"
    headers: dict = field(default_factory=dict)
    body: str | None = None
    timeout: int = 3000


class RequestBuilder:
    def __init__(self):
        self._url, self._method, self._headers = None, "GET", {}
        self._body, self._timeout = None, 3000

    def url(self, u):         self._url = u; return self
    def method(self, m):      self._method = m; return self
    def header(self, k, v):   self._headers[k] = v; return self
    def timeout(self, ms):    self._timeout = ms; return self
    def json(self, body):
        self._body = json.dumps(body)
        return self.header("Content-Type", "application/json")

    def build(self) -> Request:
        if not self._url:
            raise ValueError("url is required")
        return Request(self._url, self._method, dict(self._headers), self._body, self._timeout)


req = (RequestBuilder()
       .url("https://api.shop.io/orders")
       .method("POST")
       .json({"sku": "A-1", "qty": 2})
       .timeout(5000)
       .build())

# Python tip: keyword arguments + a dataclass often replace a builder entirely:
# Request(url="https://api.shop.io/orders", method="POST", timeout=5000)
