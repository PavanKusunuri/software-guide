class InsertText:
    def __init__(self, doc, pos, text):
        self.doc, self.pos, self.text = doc, pos, text

    def execute(self):
        t = self.doc["text"]
        self.doc["text"] = t[:self.pos] + self.text + t[self.pos:]

    def undo(self):
        t = self.doc["text"]
        self.doc["text"] = t[:self.pos] + t[self.pos + len(self.text):]


class History:
    def __init__(self):
        self._done, self._undone = [], []

    def run(self, cmd):
        cmd.execute()
        self._done.append(cmd)
        self._undone.clear()               # a new action invalidates redo

    def undo(self):
        if self._done:
            cmd = self._done.pop()
            cmd.undo()
            self._undone.append(cmd)

    def redo(self):
        if self._undone:
            cmd = self._undone.pop()
            cmd.execute()
            self._done.append(cmd)


doc, h = {"text": "Hello"}, History()
h.run(InsertText(doc, 5, " world"))   # "Hello world"
h.undo()                              # "Hello"
h.redo()                              # "Hello world"
