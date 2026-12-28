from dataclasses import dataclass, field


@dataclass
class Product:
    name: str
    amount: float

    def price(self):
        return self.amount


@dataclass
class Bundle:
    name: str
    items: list = field(default_factory=list)
    discount: float = 0

    def add(self, item):
        self.items.append(item)
        return self

    def price(self):
        total = sum(i.price() for i in self.items)   # same call on leaf or bundle
        return total * (1 - self.discount)


gaming_setup = Bundle("Gaming setup", [
    Product("Mouse", 40),
    Product("Keyboard", 80),
    Bundle("Audio", [Product("Headset", 90), Product("Mic", 60)], discount=0.1),
], discount=0.05)

print(gaming_setup.price())   # 242.25, recursion handled inside
