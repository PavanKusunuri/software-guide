from collections import defaultdict


class Core:                                        # the kernel: small, stable, knows no plugin by name
    def __init__(self):
        self._hooks = defaultdict(list)

    def register(self, plugin):
        plugin.init(self)

    def hook(self, point, fn):
        self._hooks[point].append(fn)

    def run(self, point, data):
        for fn in self._hooks[point]:
            data = fn(data)
        return data


# Plugins: independent, added or removed without touching the core.
class UpperTitle:
    def init(self, core):
        core.hook("save", lambda doc: {**doc, "title": doc["title"].upper()})

class WordCount:
    def init(self, core):
        core.hook("save", lambda doc: {**doc, "words": len(doc["body"].split())})


core = Core()
for plugin in (UpperTitle(), WordCount()):         # in real systems: discovered via entry points / config
    core.register(plugin)

print(core.run("save", {"title": "hello", "body": "one two three"}))
# {'title': 'HELLO', 'body': 'one two three', 'words': 3}
