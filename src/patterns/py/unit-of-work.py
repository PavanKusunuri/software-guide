import sqlite3
from contextlib import contextmanager


@contextmanager
def unit_of_work(conn):
    pending = []                                   # changes collected, not yet written

    class UnitOfWork:
        conn_ = conn                               # for reads inside the same transaction
        def save(self, sql, params=()):
            pending.append((sql, params))

    try:
        yield UnitOfWork()
        for sql, params in pending:                # flush
            conn.execute(sql, params)
        conn.commit()
    except Exception:
        conn.rollback()                            # all or nothing
        raise


conn = sqlite3.connect(":memory:")
conn.execute("CREATE TABLE accounts(id TEXT PRIMARY KEY, bal INTEGER)")
conn.execute("CREATE TABLE ledger(from_id TEXT, to_id TEXT, amount INTEGER)")
conn.executemany("INSERT INTO accounts VALUES (?, ?)", [("A", 500), ("B", 0)])

with unit_of_work(conn) as uow:
    uow.save("UPDATE accounts SET bal = bal - ? WHERE id = ?", (100, "A"))
    uow.save("UPDATE accounts SET bal = bal + ? WHERE id = ?", (100, "B"))
    uow.save("INSERT INTO ledger VALUES (?, ?, ?)", ("A", "B", 100))
