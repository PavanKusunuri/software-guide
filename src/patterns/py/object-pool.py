import asyncio
from contextlib import asynccontextmanager


class Pool:
    def __init__(self, create, max_size=5):
        self._create, self._max, self._count = create, max_size, 0
        self._idle = asyncio.LifoQueue()

    async def acquire(self):
        if not self._idle.empty():
            return self._idle.get_nowait()
        if self._count < self._max:
            self._count += 1
            try:
                return await self._create()
            except Exception:
                self._count -= 1               # creation failed: free the slot
                raise
        return await self._idle.get()          # pool is full: wait for a release

    def release(self, obj):
        self._idle.put_nowait(obj)

    @asynccontextmanager
    async def use(self):                       # safe helper: always releases
        obj = await self.acquire()
        try:
            yield obj
        finally:
            self.release(obj)


async def main():
    db = Pool(connect, max_size=10)
    async with db.use() as conn:
        return await conn.query("SELECT * FROM users WHERE id = $1", 7)

user = asyncio.run(main())
