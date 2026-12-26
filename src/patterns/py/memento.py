from collections import deque
from dataclasses import dataclass


@dataclass(frozen=True)                       # the memento: an immutable snapshot
class Snapshot:
    text: str
    cursor: int


class Editor:
    def __init__(self):
        self._text, self._cursor = "", 0

    def type(self, s):
        self._text += s
        self._cursor = len(self._text)

    @property
    def text(self):
        return self._text

    def save(self):
        return Snapshot(self._text, self._cursor)

    def restore(self, m):
        self._text, self._cursor = m.text, m.cursor


class Versions:                               # caretaker: never inspects snapshots
    def __init__(self):
        self._stack = deque(maxlen=50)        # cap memory: oldest drops off

    def push(self, m): self._stack.append(m)
    def pop(self):     return self._stack.pop()


ed, history = Editor(), Versions()
history.push(ed.save()); ed.type("Hello")
history.push(ed.save()); ed.type(" world")
ed.restore(history.pop())
print(ed.text)   # "Hello"
