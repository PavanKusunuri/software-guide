import random
from dataclasses import dataclass
from functools import lru_cache


@dataclass(frozen=True)
class TreeType:                       # intrinsic state: shared, immutable
    name: str
    texture: str
    mesh: object


@lru_cache(maxsize=None)              # flyweight factory: one TreeType per (name, texture)
def tree_type(name, texture):
    return TreeType(name, texture, load_mesh(name))     # heavy, built once


class Tree:                           # extrinsic state + a pointer to the shared type
    __slots__ = ("x", "y", "size", "kind")             # no per-instance __dict__

    def __init__(self, x, y, size, kind):
        self.x, self.y, self.size, self.kind = x, y, size, kind

    def draw(self, ctx):
        ctx.draw_mesh(self.kind.mesh, self.x, self.y, self.size)


forest = [
    Tree(random.random(), random.random(), random.uniform(1, 3), tree_type("oak", "oak.png"))
    for _ in range(1_000_000)
]
# 1M small Tree objects, ONE shared mesh.
