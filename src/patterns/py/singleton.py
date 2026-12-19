# db.py: a module runs once and is cached in sys.modules, so this IS a singleton
import os
from psycopg_pool import ConnectionPool

pool = ConnectionPool(os.environ["DATABASE_URL"], max_size=10)

# anywhere else:
#   from db import pool
#   with pool.connection() as conn:
#       conn.execute("SELECT 1")


# Classic form (when you need lazy creation):
from functools import lru_cache


class Config:
    def __init__(self):
        self._values = {"region": "eu-west-1"}

    def get(self, key):
        return self._values[key]


@lru_cache(maxsize=None)
def get_config() -> Config:      # first call builds it, every later call returns the same object
    return Config()


assert get_config() is get_config()
