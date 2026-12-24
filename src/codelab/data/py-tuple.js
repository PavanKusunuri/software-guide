/* Python tuple: its 2 methods plus everything else you do with tuples. */
const PT = 'point = (3, 4, 3)';

export default {
  id: 'tuple', label: 'tuple', icon: '🧊', color: '#6ab4ff',
  blurb: 'A tuple is an ordered, **unchangeable** (immutable) collection. Use it for a fixed group of related values, like a point (x, y) or an RGB colour.',
  groups: [
    { id: 'methods', label: 'The 2 methods', color: '#4cc9f0' },
    { id: 'access', label: 'Read & slice', color: '#3ddc84' },
    { id: 'combine', label: 'Combine & convert', color: '#f5c542' },
    { id: 'special', label: 'Tuple superpowers', color: '#b57bff' },
  ],
  items: [
    { c: 'methods', n: 'count', sig: 't.count(value)', d: 'How many times a value appears in the tuple.', mut: false, ret: 'an int', tip: 'Tuples have only two methods, because they cannot be changed.', setup: PT, call: 'point.count(3)', recv: 'point' },
    { c: 'methods', n: 'index', sig: 't.index(value, start, stop)', d: 'Position of the **first** matching value.', mut: false, ret: 'an index', tip: 'Raises `ValueError` if the value is not there.', setup: PT, call: 'point.index(4)', recv: 'point', extra: "try:\n    point.index(9)\nexcept ValueError as e:\n    print(e)" },

    { c: 'access', n: 't[i] index', sig: 't[index]', d: 'Reads one item by position. Negative indexes count from the end.', mut: false, ret: 'the item', tip: 'An out-of-range index raises `IndexError`.', setup: PT, call: 'point[0]', recv: 'point', extra: 'print(point[-1])' },
    { c: 'access', n: '[a:b] slice', sig: 't[start:stop:step]', d: 'Takes a portion as a **new tuple**.', mut: false, ret: 'a new tuple', tip: '`t[::-1]` gives a reversed tuple.', setup: 'nums = (10, 20, 30, 40, 50)', call: 'nums[1:4]', recv: 'nums', extra: 'print(nums[::-1])' },
    { c: 'access', n: 'len()', sig: 'len(t)', d: 'The number of items.', mut: false, ret: 'an int', tip: 'Works on all collections.', setup: PT, call: 'len(point)', recv: 'point' },
    { c: 'access', n: 'in', sig: 'value in t', d: 'Membership test.', mut: false, ret: 'True or False', tip: 'Linear scan, like a list.', setup: PT, call: '4 in point', recv: 'point' },
    { c: 'access', n: 'min / max / sum', sig: 'min(t)  max(t)  sum(t)', d: 'The usual built-ins work on tuples too.', mut: false, ret: 'a number', tip: 'All three read the tuple without changing it.', setup: PT, call: 'sum(point)', recv: 'point', extra: 'print(min(point))\nprint(max(point))' },

    { c: 'combine', n: '+ concat', sig: 'a + b', d: 'Joins two tuples into a **new** tuple.', mut: false, ret: 'a new tuple', tip: 'Neither original changes.', setup: 'a = (1, 2)\nb = (3,)', call: 'a + b', recv: 'a' },
    { c: 'combine', n: '* repeat', sig: 't * n', d: 'Repeats a tuple into a new tuple.', mut: false, ret: 'a new tuple', tip: 'Handy for padding: `(0,) * 3`.', setup: "pair = ('ha',)", call: 'pair * 3', recv: 'pair' },
    { c: 'combine', n: 'tuple()', sig: 'tuple(iterable)', d: 'Converts a list, string, set or range into a tuple.', mut: false, ret: 'a new tuple', tip: 'Convert a list to a tuple to make it read-only (and hashable).', setup: 'lst = [1, 2, 3]', call: 'tuple(lst)', recv: 'lst', extra: "print(tuple('abc'))" },
    { c: 'combine', n: 'sorted()', sig: 'sorted(t)', d: 'Sorts a tuple, but you get back a **list** (tuples cannot change).', mut: false, ret: 'a new list', tip: 'Wrap in `tuple(...)` if you need a tuple again.', setup: 'nums = (3, 1, 2)', call: 'sorted(nums)', recv: 'nums', extra: 'print(tuple(sorted(nums)))' },

    { c: 'special', n: 'immutable', sig: 't[0] = x  →  TypeError', d: 'You cannot assign to a tuple item, add to it or remove from it.', mut: false, ret: 'a TypeError', tip: 'A tuple holding a list can still have that LIST changed; only the tuple\'s own slots are locked.', setup: 'point = (3, 4)', stmt: "try:\n    point[0] = 99\nexcept TypeError as e:\n    print(e)", recv: 'point', extra: 'box = ([1, 2], 3)\nbox[0].append(99)\nprint(box)' },
    { c: 'special', n: 'unpacking', sig: 'x, y, z = t', d: 'Spreads a tuple into separate variables in one line.', mut: false, ret: 'variables, not a value', tip: 'The number of names must match, unless you use `*rest`.', setup: 'point = (3, 4, 5)', stmt: 'x, y, z = point', recv: 'point', extra: 'print(x)\nprint(y + z)\nhead, *tail = point\nprint(tail)' },
    { c: 'special', n: 'swap values', sig: 'a, b = b, a', d: 'The Python way to swap two variables with no temporary variable (tuple packing and unpacking).', mut: false, ret: 'variables, not a value', tip: 'The right side is built as a tuple first, then unpacked.', setup: 'a, b = 1, 2', stmt: 'a, b = b, a', extra: 'print(a, b)' },
    { c: 'special', n: 'single item (5,)', sig: '(5,)', d: 'A one-item tuple needs a **trailing comma**. Without it, the brackets are just maths grouping.', mut: false, ret: 'a tuple', tip: 'The comma makes the tuple, not the brackets: `5,` is also a tuple.', setup: '', call: '(5,)', extra: 'print(type((5)))\nprint(type((5,)))' },
    { c: 'special', n: 'namedtuple', sig: 'namedtuple("Point", ["x", "y"])', d: 'A tuple whose items also have **names**: readable like an object, light like a tuple.', mut: false, ret: 'a tuple subclass', tip: 'Great for returning several values from a function with clear meaning.', setup: "from collections import namedtuple\nPoint = namedtuple('Point', ['x', 'y'])\np = Point(3, 4)", call: 'p.x + p.y', recv: 'p', extra: 'print(p)\nprint(p[0])\nprint(p._asdict())' },
    { c: 'special', n: 'dict key', sig: '{(1, 2): "A"}', d: 'Tuples are **hashable**, so they work as dictionary keys or set members (lists do not).', mut: false, ret: 'a dict', tip: 'Handy for coordinates: `grid[(row, col)]`.', setup: '', call: "{(1, 2): 'A', (3, 4): 'B'}", extra: "grid = {(1, 2): 'A'}\nprint(grid[(1, 2)])" },
    { c: 'special', n: 'comparison', sig: 't1 < t2', d: 'Tuples compare **item by item** from the left (like words in a dictionary).', mut: false, ret: 'True or False', tip: 'Why `sorted(list_of_tuples)` sorts by the first item, then the second.', setup: '', call: '(1, 2) < (1, 3)', extra: 'print((2, 0) < (1, 99))\nprint(sorted([(2, "b"), (1, "z"), (1, "a")]))' },
  ],
};
