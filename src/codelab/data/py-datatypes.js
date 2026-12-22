/* Python data types explained. Every `code` snippet is run for real by scripts/gen-codelab.mjs,
 * which adds the "# result" comments and the sample output. Keep prints at top level, one value per line. */

export const TYPE_GROUPS = [
  { id: 'numbers', label: 'Numbers & truth', color: '#4cc9f0' },
  { id: 'text', label: 'Text & bytes', color: '#f5c542' },
  { id: 'seq', label: 'Sequences', color: '#3ddc84' },
  { id: 'map', label: 'Mappings & sets', color: '#b57bff' },
  { id: 'nothing', label: 'Nothing', color: '#ff7a59' },
];

/* quick comparison table: [type, example, mutable, ordered, duplicates, use it for] */
export const TABLE = [
  ['int', '42', 'no', '-', '-', 'whole numbers, counts, IDs'],
  ['float', '3.14', 'no', '-', '-', 'measurements, averages'],
  ['complex', '3+4j', 'no', '-', '-', 'engineering / maths'],
  ['bool', 'True', 'no', '-', '-', 'yes/no flags'],
  ['str', "'hello'", 'no', 'yes', 'yes', 'text'],
  ['bytes', "b'hi'", 'no', 'yes', 'yes', 'raw binary data'],
  ['bytearray', "bytearray(b'hi')", 'yes', 'yes', 'yes', 'editable binary data'],
  ['list', '[1, 2, 3]', 'yes', 'yes', 'yes', 'a changeable ordered collection'],
  ['tuple', '(1, 2, 3)', 'no', 'yes', 'yes', 'a fixed group of values'],
  ['range', 'range(5)', 'no', 'yes', 'no', 'counting loops, lazily'],
  ['dict', "{'a': 1}", 'yes', 'by insertion', 'keys: no', 'lookup by key'],
  ['set', '{1, 2, 3}', 'yes', 'no', 'no', 'unique items, fast membership'],
  ['frozenset', 'frozenset({1})', 'no', 'no', 'no', 'a set you can use as a dict key'],
  ['NoneType', 'None', 'no', '-', '-', '"no value here"'],
];

export const TYPES = [
  {
    id: 'int', group: 'numbers', icon: '🔢', title: 'int', tagline: 'Whole numbers of any size.',
    what: 'An `int` is a whole number, positive, negative or zero. Unlike most languages, Python integers have **no size limit**: they grow as big as memory allows.',
    analogy: 'Counting apples. You never have 2.5 apples in a basket count, and the basket never overflows.',
    points: ['Written `42`, `-7`, `1_000_000` (underscores are just for readability), `0b1010` (binary), `0xFF` (hex).', '`/` always gives a **float**; use `//` for whole-number division and `%` for the remainder.', '`int("42")` converts text; `int(3.99)` chops off the decimals (gives 3, it does not round).', 'Immutable: `x += 1` makes a new int and rebinds the name.'],
    code: `age = 25
print(type(age))
print(2 ** 100)
print(7 / 2, 7 // 2, 7 % 2)
print(divmod(7, 2))
print(1_000_000 + 0b1010 + 0xFF)
print(int('42') + 1)
print(int(3.99), round(3.99))`,
    gotcha: '`-7 // 2` is `-4`, not `-3`: floor division rounds toward negative infinity.',
  },
  {
    id: 'float', group: 'numbers', icon: '🧮', title: 'float', tagline: 'Decimal numbers (approximately!).',
    what: 'A `float` is a number with a decimal point, stored in binary using the standard IEEE-754 format. It is fast, but many decimals (like 0.1) **cannot be stored exactly**.',
    analogy: 'Writing 1/3 as 0.3333 on paper. Close enough for most things, never exact.',
    points: ['Written `3.14`, `-0.5`, `2e3` (which is 2000.0).', 'Never compare floats with `==`; use `math.isclose(a, b)`.', 'For money, use `decimal.Decimal` or store whole cents as ints.', 'Special values: `float("inf")` and `float("nan")`.'],
    code: `price = 19.99
print(type(price))
print(0.1 + 0.2)
print(0.1 + 0.2 == 0.3)
import math
print(math.isclose(0.1 + 0.2, 0.3))
print(round(2.675, 2))
from decimal import Decimal
print(Decimal('0.1') + Decimal('0.2'))
print(float('inf') > 10 ** 100)`,
    gotcha: '`round(2.675, 2)` gives `2.67`, not `2.68`, because 2.675 is really stored as 2.67499999… in binary.',
  },
  {
    id: 'complex', group: 'numbers', icon: '🌀', title: 'complex', tagline: 'Numbers with a real and an imaginary part.',
    what: 'A `complex` number is written `a + bj`, where `j` is the square root of -1. Used in electronics, signal processing and physics.',
    analogy: 'A point on a 2-D map: one number east-west, one north-south, with its own multiplication rules.',
    points: ['Written `3 + 4j` (Python uses `j`, not `i`).', 'Read the parts with `.real` and `.imag`; `abs(z)` is the distance from zero.', 'All the usual operators (`+ - * /`) work.'],
    code: `z = 3 + 4j
print(type(z))
print(z.real, z.imag)
print(abs(z))
print(z * 2j)
print((1 + 2j) * (3 - 1j))`,
    gotcha: 'Complex numbers cannot be ordered: `1j < 2j` raises a TypeError.',
  },
  {
    id: 'bool', group: 'numbers', icon: '✅', title: 'bool', tagline: 'True or False.',
    what: 'A `bool` has exactly two values, `True` and `False`. It is a **subclass of int**, so `True` behaves like 1 and `False` like 0.',
    analogy: 'A light switch: on or off, nothing in between.',
    points: ['Comparisons (`==`, `<`, `in`, `is`) produce bools.', 'Combine with `and`, `or`, `not`. `and`/`or` return one of their operands, not necessarily a bool.', 'Any value can be tested for truthiness with `bool(x)` (see "Truthy & falsy" below).', 'Because `True == 1`, `sum([True, False, True])` counts the Trues.'],
    code: `done = True
print(type(done))
print(True + True)
print(isinstance(True, int))
print(bool(0), bool(''), bool([]), bool('0'))
print(5 > 3, 5 > 3 and 2 > 3)
print(None or 'default')
print(sum([True, False, True]))`,
    gotcha: '`bool("False")` is `True`: any non-empty string is truthy.',
  },
  {
    id: 'str', group: 'text', icon: '🔤', title: 'str', tagline: 'Text, as an unchangeable sequence of characters.',
    what: 'A `str` holds text. It is a sequence (you can index and slice it) and it is **immutable**: every "change" builds a new string.',
    analogy: 'A sentence printed in a book. You can read any letter, but to change one you must print a new page.',
    points: ['Quotes: `\'single\'`, `"double"` or `"""triple"""` for several lines.', 'Index with `s[0]`, slice with `s[1:4]`, measure with `len(s)`.', 'Build text with f-strings: `f"Hi {name}"`.', 'Dozens of methods: see the Python Methods page, str tab.'],
    code: `name = 'Asha'
print(type(name))
print(name[0], name[-1], name[1:3])
print(len(name), name.upper())
print(f'Hello, {name}!')
try:
    name[0] = 'B'
except TypeError as e:
    print(e)
print(name * 2)`,
    gotcha: 'Strings are immutable: `s[0] = "x"` fails. Build a new one with slicing or `replace`.',
  },
  {
    id: 'bytes', group: 'text', icon: '💾', title: 'bytes & bytearray', tagline: 'Raw binary data.',
    what: '`bytes` is an immutable sequence of numbers from 0 to 255; `bytearray` is the editable version. They are what files, networks and encodings really deal in.',
    analogy: 'Text is the letter; bytes are the ink on the page. `encode` writes the ink, `decode` reads it back.',
    points: ['Literal: `b"hi"` (only ASCII characters allowed).', '`text.encode("utf-8")` turns str into bytes; `data.decode("utf-8")` turns it back.', 'Indexing gives an **int**: `b"A"[0]` is 65.', 'One character may take several bytes (é takes 2 in UTF-8).'],
    code: `data = b'hi!'
print(type(data), len(data))
print(data[0])
print(list(data))
text = 'héllo'.encode('utf-8')
print(text)
print(text.decode('utf-8'))
buf = bytearray(b'abc')
buf[0] = 65
print(buf)`,
    gotcha: 'Mixing str and bytes (`"a" + b"b"`) raises a TypeError: decode or encode first.',
  },
  {
    id: 'list', group: 'seq', icon: '🧺', title: 'list', tagline: 'An ordered, changeable collection.',
    what: 'A `list` keeps items in order and lets you add, remove and change them freely. Items can be of **mixed types**, and duplicates are fine.',
    analogy: 'A shopping list on a whiteboard: add things, cross things out, rewrite lines.',
    points: ['Literal: `[1, "two", 3.0]`.', 'Index from 0, negative from the end: `lst[-1]` is the last item.', 'Mutable: `append`, `insert`, `remove`, `sort`… change it in place.', 'Full method list: Python Methods page, list tab.'],
    code: `fruit = ['apple', 'banana']
print(type(fruit))
fruit.append('cherry')
fruit[0] = 'avocado'
print(fruit)
print(fruit[1:], len(fruit))
print([1, 'two', 3.0, [4]])`,
    gotcha: 'Two names can point at the SAME list: `b = a` does not copy it. Use `a.copy()`.',
  },
  {
    id: 'tuple', group: 'seq', icon: '🧊', title: 'tuple', tagline: 'An ordered, unchangeable group.',
    what: 'A `tuple` is like a list that is **locked**. Use it for a fixed group of related values, such as a coordinate or an RGB colour.',
    analogy: 'A sealed envelope containing a few items: you can look at them but not swap them.',
    points: ['Literal: `(1, 2)`; a single item needs a comma: `(1,)`.', 'Fast, light, and **hashable** (if its items are), so usable as dict keys.', 'Unpack into variables: `x, y = point`.', 'Functions that return several values really return one tuple.'],
    code: `point = (3, 4)
print(type(point))
x, y = point
print(x, y)
print(point + (5,))
try:
    point[0] = 9
except TypeError as e:
    print(e)
print(type((1,)), type((1)))`,
    gotcha: 'A tuple holding a list is only shallowly locked: the list inside can still change.',
  },
  {
    id: 'range', group: 'seq', icon: '📏', title: 'range', tagline: 'A lazy sequence of numbers.',
    what: '`range(start, stop, step)` represents a run of integers **without storing them**. It is how `for` loops count.',
    analogy: 'A recipe that says "every second number from 0 to 10" instead of a printed list of them.',
    points: ['`range(5)` is 0,1,2,3,4: the stop value is **excluded**.', 'Memory use is tiny even for `range(10**12)`.', 'Supports `len`, indexing, `in`, and slicing.', 'Wrap in `list()` to see the numbers.'],
    code: `r = range(0, 10, 2)
print(type(r))
print(list(r))
print(len(r), r[2], 6 in r)
print(list(range(3)), list(range(5, 0, -2)))
big = range(10 ** 12)
print(999_999_999_999 in big, big[-1])`,
    gotcha: '`range(1, 5)` stops at 4. To include 5 write `range(1, 6)`.',
  },
  {
    id: 'dict', group: 'map', icon: '📖', title: 'dict', tagline: 'Keys that map to values.',
    what: 'A `dict` stores **key → value** pairs and finds a value by its key almost instantly. Since Python 3.7 it also remembers the order keys were added.',
    analogy: 'A phone book: look up the name (key) to get the number (value).',
    points: ['Literal: `{"name": "Asha", "age": 25}`.', 'Keys must be **hashable** (str, int, tuple… not list or dict) and unique.', '`d[key]` raises KeyError if missing; `d.get(key)` does not.', 'Full method list: Python Methods page, dict tab.'],
    code: `user = {'name': 'Asha', 'age': 25}
print(type(user))
print(user['name'])
user['city'] = 'Pune'
print(user)
print(list(user))
print(user.get('zip', 'n/a'))`,
    gotcha: 'Looping over a dict gives its **keys**. Use `.items()` for key and value together.',
  },
  {
    id: 'set', group: 'map', icon: '🫧', title: 'set', tagline: 'Unique items, no order.',
    what: 'A `set` holds each item **at most once** and has no order. It is built for fast membership tests and for union / intersection maths.',
    analogy: 'A bag of distinct stickers: adding a sticker you already own changes nothing.',
    points: ['Literal: `{1, 2, 3}`. An EMPTY set is `set()`, because `{}` is an empty dict.', 'Items must be hashable.', 'Operators: `|` union, `&` intersection, `-` difference, `^` symmetric difference.', 'Quick de-duplication: `set(my_list)`.'],
    code: `ids = {3, 1, 2, 3, 1}
print(ids)
print(len(ids), 2 in ids)
print({1, 2} | {2, 3}, {1, 2} & {2, 3})
print(type({}), type(set()))
print(sorted(set('mississippi')))`,
    gotcha: 'Sets have no order, so you cannot index them: `my_set[0]` raises a TypeError.',
  },
  {
    id: 'frozenset', group: 'map', icon: '🧊', title: 'frozenset', tagline: 'A set that cannot change.',
    what: 'A `frozenset` is an immutable set. Because it can never change it is **hashable**, so it can be a dict key or an item of another set.',
    analogy: 'A set laminated in plastic.',
    points: ['Create with `frozenset(iterable)`.', 'Supports every read-only set operation (`|`, `&`, `-`, `in`, `len`).', 'No `add` or `remove`.'],
    code: `fs = frozenset([1, 2, 2, 3])
print(fs)
print(type(fs))
try:
    fs.add(4)
except AttributeError as e:
    print(e)
print({fs: 'works as a dict key'})`,
    gotcha: 'Plain sets cannot be inside sets (unhashable). Use frozensets for "a set of sets".',
  },
  {
    id: 'none', group: 'nothing', icon: '🕳️', title: 'NoneType (None)', tagline: 'The explicit "nothing".',
    what: '`None` is Python\'s single "no value" value. Functions that do not return anything return `None`, and it is the usual default for "not given yet".',
    analogy: 'An empty box, as opposed to a box containing zero or an empty string.',
    points: ['Test with **`is None`**, not `== None`.', 'It is falsy, but not equal to `0`, `""` or `False`.', 'Methods that change something in place (`list.sort`, `append`) return `None`.', 'There is exactly one `None` object in a running program.'],
    code: `nothing = None
print(type(nothing))
print(nothing is None)
def shout(): pass
print(shout())
print(nothing == 0, nothing == False)
print(bool(None))
nums = [3, 1, 2]
print(nums.sort())`,
    gotcha: '`nums = nums.sort()` wipes your list: `sort()` returns None.',
  },
];

export const CONCEPTS = [
  {
    id: 'objects', icon: '🧠', title: 'Everything is an object',
    body: ['Every value in Python, even a number or a function, is an **object** with a type. `type(x)` tells you which, and `isinstance(x, T)` asks "is it a T?".', 'Python is **dynamically typed**: names have no fixed type, values do. `x = 5` then `x = "five"` is perfectly legal.', 'It is also **strongly typed**: `"5" + 5` is an error, never a silent conversion.'],
    code: `x = 42
print(type(x))
print(type('hi'), type([1]), type(len))
print(isinstance(x, int))
print((255).bit_length(), (3.5).is_integer())
x = 'now a string'
print(type(x))
try:
    print('5' + 5)
except TypeError as e:
    print(type(e).__name__)`,
  },
  {
    id: 'mutable', icon: '🔓', title: 'Mutable vs immutable',
    body: ['**Immutable** types can never change after creation: int, float, bool, str, tuple, frozenset, bytes. **Mutable** types can be edited in place: list, dict, set, bytearray.', 'Assignment never copies. `b = a` makes both names point at the **same object**, so editing a mutable object through one name shows up through the other.', 'With immutable values you cannot notice this, because "changing" them creates a new object.'],
    code: `a = [1, 2]
b = a
b.append(3)
print(a)
print(a is b)
c = a.copy()
c.append(4)
print(a, c)
s = 'hi'
t = s
t += '!'
print(s, t)
n = 5
m = n
m += 1
print(n, m)`,
  },
  {
    id: 'conversion', icon: '🔁', title: 'Type conversion (casting)',
    body: ['Convert explicitly with the type\'s name as a function: `int()`, `float()`, `str()`, `list()`, `tuple()`, `set()`, `dict()`, `bool()`.', 'Conversions that make no sense raise a **ValueError** (e.g. `int("abc")`) rather than guessing.', 'Python converts automatically only in safe numeric cases such as `int + float` (the result is a float).'],
    code: `print(int('42') + 1)
print(float('3.5') * 2)
print(str(99) + ' balloons')
print(list('abc'), tuple([1, 2]))
print(sorted(set('aab')))
print(dict([('a', 1)]))
print(int(3.99), round(3.99), int(True))
try:
    int('3.5')
except ValueError as e:
    print(e)
print(int(float('3.5')))
print(1 + 2.5)`,
  },
  {
    id: 'truthy', icon: '⚖️', title: 'Truthy & falsy',
    body: ['Every value counts as true or false in an `if`. The **falsy** ones are: `False`, `None`, zero (`0`, `0.0`), and every **empty** container (`""`, `[]`, `()`, `{}`, `set()`).', 'Everything else is truthy, including the string `"0"`, `"False"` and a list that merely contains a zero.', 'This is why Python code writes `if items:` instead of `if len(items) > 0:`.'],
    code: `falsy = [0, 0.0, '', [], {}, set(), (), None, False]
print([bool(v) for v in falsy])
items = []
if not items:
    print('empty list is falsy')
print(bool(' '), bool('0'), bool([0]))
print('' or 'fallback')`,
  },
  {
    id: 'isinstance', icon: '🔍', title: 'type() vs isinstance()',
    body: ['`type(x) == int` demands an **exact** type. `isinstance(x, int)` also accepts subclasses, which is almost always what you want.', 'Pass a tuple to test several types at once: `isinstance(x, (int, float))`.', 'Remember `bool` is a subclass of `int`.'],
    code: `n = True
print(type(n) == int)
print(isinstance(n, int))
print(isinstance(3, (int, float)))
print(type(3.0) is float)
print(isinstance([], (list, tuple)))`,
  },
  {
    id: 'identity', icon: '🪪', title: 'is vs ==',
    body: ['`==` asks "do they have the **same value**?". `is` asks "are they the **very same object**?".', 'Use `is` only for singletons: `x is None`, `x is True`. For everything else use `==`.', 'Two equal lists are two separate objects.'],
    code: `a = [1, 2]
b = [1, 2]
print(a == b)
print(a is b)
c = a
print(c is a)
x = None
print(x is None)`,
  },
  {
    id: 'hashable', icon: '#️⃣', title: 'Hashable: what can be a key?',
    body: ['Dict keys and set items must be **hashable**: they need a fixed hash number that never changes. Immutable built-ins (int, str, tuple of hashables, frozenset) qualify; mutable ones (list, dict, set) do not.', 'Two equal hashable values always have the same hash, which is how lookups are instant.'],
    code: `d = {(1, 2): 'tuple ok', 'a': 1}
print(d[(1, 2)])
try:
    {[1, 2]: 'nope'}
except TypeError as e:
    print(e)
print(hash('a') == hash('a'))
print(hash((1, 2)) == hash((1, 2)))`,
  },
  {
    id: 'copying', icon: '📑', title: 'Shallow vs deep copy',
    body: ['`copy()` (or `list(x)`, `x[:]`, `dict(x)`) makes a **shallow** copy: a new outer container that still shares the inner objects.', '`copy.deepcopy(x)` duplicates everything, all the way down.', 'This only matters for containers that hold other containers.'],
    code: `import copy
grid = [[1, 2], [3, 4]]
shallow = grid.copy()
deep = copy.deepcopy(grid)
grid[0][0] = 99
print(shallow)
print(deep)`,
  },
  {
    id: 'defaults', icon: '🪤', title: 'The mutable default argument trap',
    body: ['Default values are created **once**, when the function is defined, not each time it is called. A mutable default (like `[]`) is therefore shared between calls.', 'The fix: default to `None` and create the list inside the function.'],
    code: `def add_item(item, box=[]):
    box.append(item)
    return box
print(add_item('a'))
print(add_item('b'))
def add_safe(item, box=None):
    if box is None:
        box = []
    box.append(item)
    return box
print(add_safe('a'))
print(add_safe('b'))`,
  },
];

export default { types: [...TYPES, ...CONCEPTS], TYPES, CONCEPTS, TYPE_GROUPS, TABLE };
