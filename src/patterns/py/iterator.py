import asyncio


async def all_users(api):                         # async generator
    cursor = None
    while True:
        page = await api.get("/users", cursor=cursor, limit=100)
        for user in page["items"]:
            yield user                            # hand out one user at a time
        cursor = page["next_cursor"]
        if not cursor:
            break


async def main():
    # Caller has no idea about pages or cursors, and stops early at will:
    async for user in all_users(api):
        if user["plan"] == "enterprise":
            print(user["email"])
            break                                 # later pages never fetched

asyncio.run(main())


# Tree traversal with a sync generator:
def walk(node):
    yield node["value"]
    for child in node.get("children", []):
        yield from walk(child)

print(list(walk(tree)))
