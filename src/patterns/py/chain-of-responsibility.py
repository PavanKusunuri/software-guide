def compose(middlewares):
    def run(ctx):
        called = -1

        def dispatch(n):
            nonlocal called
            if n <= called:
                raise RuntimeError("next() called twice")
            called = n
            if n < len(middlewares):
                return middlewares[n](ctx, lambda: dispatch(n + 1))
        return dispatch(0)
    return run


def logger(ctx, nxt):
    print(ctx["method"], ctx["path"])
    nxt()
    print("->", ctx["status"])

def rate_limit(ctx, nxt):
    if too_many(ctx["ip"]):
        ctx["status"] = 429               # short-circuit: the chain stops here
        return
    nxt()

def auth(ctx, nxt):
    if not ctx.get("user"):
        ctx["status"] = 401
        return
    nxt()

def handler(ctx, nxt):
    ctx["status"], ctx["body"] = 200, "hello " + ctx["user"]["name"]


app = compose([logger, rate_limit, auth, handler])
app({"method": "GET", "path": "/me", "ip": "1.2.3.4", "user": {"name": "Ada"}})
