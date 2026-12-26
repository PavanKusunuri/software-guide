import sqlite3
from dataclasses import dataclass
from typing import Protocol


@dataclass
class User:
    id: int
    email: str
    last_seen: str          # ISO date, so string comparison orders correctly


class UserRepo(Protocol):   # the contract the domain relies on
    def get(self, id): ...
    def add(self, user): ...
    def find_by_email(self, email): ...
    def list_inactive_since(self, date): ...


class SqliteUserRepo:
    def __init__(self, conn):
        self.conn = conn
        conn.execute("CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, email TEXT, last_seen TEXT)")

    def get(self, id):
        row = self.conn.execute("SELECT id, email, last_seen FROM users WHERE id = ?", (id,)).fetchone()
        return User(*row) if row else None

    def add(self, u):
        self.conn.execute("INSERT INTO users VALUES (?, ?, ?)", (u.id, u.email, u.last_seen))

    def find_by_email(self, email):
        row = self.conn.execute("SELECT id, email, last_seen FROM users WHERE email = ?", (email,)).fetchone()
        return User(*row) if row else None

    def list_inactive_since(self, date):
        rows = self.conn.execute("SELECT id, email, last_seen FROM users WHERE last_seen < ?", (date,))
        return [User(*r) for r in rows]


class InMemoryUserRepo:      # same contract, perfect for tests
    def __init__(self): self._m = {}
    def get(self, id): return self._m.get(id)
    def add(self, u): self._m[u.id] = u
    def find_by_email(self, e): return next((u for u in self._m.values() if u.email == e), None)
    def list_inactive_since(self, d): return [u for u in self._m.values() if u.last_seen < d]


repo: UserRepo = SqliteUserRepo(sqlite3.connect(":memory:"))   # or InMemoryUserRepo() in tests
