class Num:
    def __init__(self, v): self.v = v
    def accept(self, vis): return vis.num(self)

class Add:
    def __init__(self, l, r): self.l, self.r = l, r
    def accept(self, vis): return vis.add(self)

class Mul:
    def __init__(self, l, r): self.l, self.r = l, r
    def accept(self, vis): return vis.mul(self)


class Evaluate:
    def num(self, n): return n.v
    def add(self, n): return n.l.accept(self) + n.r.accept(self)
    def mul(self, n): return n.l.accept(self) * n.r.accept(self)

class Print:
    def num(self, n): return str(n.v)
    def add(self, n): return f"({n.l.accept(self)} + {n.r.accept(self)})"
    def mul(self, n): return f"{n.l.accept(self)} * {n.r.accept(self)}"


tree = Mul(Add(Num(2), Num(3)), Num(4))
print(tree.accept(Print()))      # (2 + 3) * 4
print(tree.accept(Evaluate()))   # 20
# New operation (e.g. optimise)? Write one new class. No node class changes.

# Pythonic shortcut: functools.singledispatch picks the function by node type,
# so the nodes don't need accept() at all.
