import functools
import time


def with_logging(fn):
    @functools.wraps(fn)
    def wrapper(*args, **kwargs):
        t0 = time.perf_counter()
        try:
            return fn(*args, **kwargs)
        finally:
            print(f"{fn.__name__} took {(time.perf_counter() - t0) * 1000:.0f}ms")
    return wrapper


def with_retry(tries=3):
    def decorate(fn):
        @functools.wraps(fn)
        def wrapper(*args, **kwargs):
            for attempt in range(1, tries + 1):
                try:
                    return fn(*args, **kwargs)
                except Exception:
                    if attempt == tries:
                        raise
        return wrapper
    return decorate


with_cache = functools.cache      # the standard library already ships one


# Stack with @: the top decorator is outermost, so a cache hit
# skips retries and logging entirely.
@with_cache
@with_retry(tries=3)
@with_logging
def get_user(user_id):
    return fetch_user(user_id)
