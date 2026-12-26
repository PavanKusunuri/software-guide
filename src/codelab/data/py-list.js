/* Python list: all 11 methods + the operators, statements and built-ins you use on lists every day.
 * See js-array.js for the field legend (same shape; code is Python). */
const FRUIT2 = "fruit = ['apple', 'banana']";
const FRUIT3 = "fruit = ['apple', 'banana', 'cherry']";
const FRUIT4 = "fruit = ['apple', 'banana', 'cherry', 'banana']";
const NUMS = 'nums = [1, 2, 3, 4, 5]';

export default {
  id: 'list', label: 'list', icon: '🧺', color: '#4cc9f0',
  blurb: 'A list is an ordered, changeable (mutable) collection. It can hold anything, even mixed types, and allows duplicates.',
  groups: [
    { id: 'add', label: 'Add items', color: '#3ddc84' },
    { id: 'remove', label: 'Remove items', color: '#ff7a59' },
    { id: 'search', label: 'Search & count', color: '#4cc9f0' },
    { id: 'order', label: 'Order', color: '#f5c542' },
    { id: 'copy', label: 'Copy, slice & combine', color: '#6ab4ff' },
    { id: 'builtin', label: 'Built-ins & syntax', color: '#b57bff' },
  ],
  items: [
    /* ---------- add ---------- */
    { c: 'add', n: 'append', sig: 'lst.append(item)', d: 'Adds **one** item to the END of the list.', mut: true, ret: 'None (it changes the list in place)', tip: 'Common bug: `fruit = fruit.append(x)` sets `fruit` to `None`. Just call `fruit.append(x)`.', setup: FRUIT2, call: "fruit.append('cherry')", recv: 'fruit', extra: "fruit.append(['x', 'y'])\nprint(fruit)" },
    { c: 'add', n: 'extend', sig: 'lst.extend(iterable)', d: 'Adds **every item** of another iterable (list, tuple, string, set…) to the end.', mut: true, ret: 'None', tip: '`append([1, 2])` adds ONE nested list; `extend([1, 2])` adds two items. `lst += other` does the same as extend.', setup: FRUIT2, call: "fruit.extend(['cherry', 'date'])", recv: 'fruit', extra: "fruit.extend('hi')\nprint(fruit)" },
    { c: 'add', n: 'insert', sig: 'lst.insert(index, item)', d: 'Puts an item at a position; everything from there on shifts right.', mut: true, ret: 'None', tip: 'An index past the end simply appends. Inserting at the front is slow on huge lists; use `collections.deque` for that.', setup: FRUIT2, call: "fruit.insert(1, 'kiwi')", recv: 'fruit', extra: "fruit.insert(99, 'end')\nprint(fruit)" },

    /* ---------- remove ---------- */
    { c: 'remove', n: 'remove', sig: 'lst.remove(value)', d: 'Deletes the **first** item equal to the value.', mut: true, ret: 'None', tip: 'Raises `ValueError` if the value is missing, so check with `in` first or use try/except. Only the first match goes.', setup: FRUIT4, call: "fruit.remove('banana')", recv: 'fruit', extra: "try:\n    fruit.remove('mango')\nexcept ValueError as e:\n    print(e)" },
    { c: 'remove', n: 'pop', sig: 'lst.pop(index=-1)', d: 'Removes the item at an index (the **last** one by default) and returns it.', mut: true, ret: 'the removed item', tip: '`pop()` is a stack; `pop(0)` is a queue (but slow on big lists). Empty list raises `IndexError`.', setup: FRUIT3, call: 'fruit.pop()', recv: 'fruit', extra: 'print(fruit.pop(0))\nprint(fruit)' },
    { c: 'remove', n: 'clear', sig: 'lst.clear()', d: 'Empties the list in place.', mut: true, ret: 'None', tip: 'Other variables pointing at the same list see it become empty too. `fruit = []` would only rebind this name.', setup: FRUIT3, call: 'fruit.clear()', recv: 'fruit' },
    { c: 'remove', n: 'del', sig: 'del lst[i]  /  del lst[a:b]', d: 'A **statement** (not a method) that removes an item or a whole slice by position.', mut: true, ret: 'nothing (it is a statement)', tip: '`del lst[:]` also empties the list.', setup: NUMS, stmt: 'del nums[1:3]', recv: 'nums', extra: 'del nums[0]\nprint(nums)' },

    /* ---------- search & count ---------- */
    { c: 'search', n: 'index', sig: 'lst.index(value, start, stop)', d: 'Position of the **first** item equal to the value.', mut: false, ret: 'an index', tip: 'Raises `ValueError` if not found (unlike string `find`, which returns -1).', setup: FRUIT4, call: "fruit.index('banana')", recv: 'fruit', extra: "print(fruit.index('banana', 2))\ntry:\n    fruit.index('kiwi')\nexcept ValueError as e:\n    print(e)" },
    { c: 'search', n: 'count', sig: 'lst.count(value)', d: 'How many items are equal to the value.', mut: false, ret: 'an int', tip: 'Counting everything at once? Use `collections.Counter(lst)`.', setup: FRUIT4, call: "fruit.count('banana')", recv: 'fruit' },
    { c: 'search', n: 'in', sig: 'value in lst', d: 'Membership test: is the value somewhere in the list?', mut: false, ret: 'True or False', tip: 'It scans the list one by one. Use a `set` if you do many lookups.', setup: FRUIT3, call: "'cherry' in fruit", recv: 'fruit', extra: "print('mango' not in fruit)" },

    /* ---------- order ---------- */
    { c: 'order', n: 'sort', sig: 'lst.sort(key=None, reverse=False)', d: 'Sorts the list **in place**.', mut: true, ret: 'None', tip: 'Like `append`, it returns `None`. `key=` takes a function that picks what to sort by. Use `sorted()` to keep the original.', setup: 'nums = [3, 1, 2]', call: 'nums.sort()', recv: 'nums', extra: "nums.sort(reverse=True)\nprint(nums)\nwords = ['banana', 'kiwi', 'apple']\nwords.sort(key=len)\nprint(words)" },
    { c: 'order', n: 'reverse', sig: 'lst.reverse()', d: 'Flips the list **in place**.', mut: true, ret: 'None', tip: 'To get a reversed COPY use `lst[::-1]` or `reversed(lst)`.', setup: 'nums = [1, 2, 3]', call: 'nums.reverse()', recv: 'nums', extra: 'print(nums[::-1])' },
    { c: 'order', n: 'sorted()', sig: 'sorted(iterable, key=None, reverse=False)', d: 'Returns a **new** sorted list and leaves the original alone. Works on any iterable.', mut: false, ret: 'a new list', tip: 'Python\'s sort is stable: equal items keep their original order.', setup: 'nums = [3, 1, 2]', call: 'sorted(nums)', recv: 'nums', extra: 'print(sorted(nums, reverse=True))\nprint(sorted(["b", "A", "c"], key=str.lower))' },
    { c: 'order', n: 'reversed()', sig: 'reversed(seq)', d: 'A **lazy reverse iterator** over a sequence. Wrap it in `list()` to see the items.', mut: false, ret: 'an iterator', tip: 'It does not copy the list, so it is memory-friendly for huge lists.', setup: 'nums = [1, 2, 3]', call: 'list(reversed(nums))', recv: 'nums' },

    /* ---------- copy, slice & combine ---------- */
    { c: 'copy', n: 'copy', sig: 'lst.copy()', d: 'A **shallow copy**: a new list holding the same items.', mut: false, ret: 'a new list', tip: 'Shallow means nested lists are still shared. For a full duplicate use `copy.deepcopy`. `lst[:]` and `list(lst)` also copy.', setup: FRUIT2, call: 'fruit.copy()', recv: 'fruit', extra: "alias = fruit\nbackup = fruit.copy()\nfruit.append('cherry')\nprint(alias)\nprint(backup)" },
    { c: 'copy', n: '[a:b] slice', sig: 'lst[start:stop:step]', d: 'Takes a **portion**. `stop` is not included; negative numbers count from the end.', mut: false, ret: 'a new list', tip: '`lst[::-1]` reverses; `lst[::2]` takes every second item. Out-of-range slices never raise.', setup: 'nums = [10, 20, 30, 40, 50]', call: 'nums[1:4]', recv: 'nums', extra: 'print(nums[:2])\nprint(nums[-2:])\nprint(nums[::2])\nprint(nums[::-1])' },
    { c: 'copy', n: '+ concat', sig: 'a + b', d: 'Joins two lists into a **new** list.', mut: false, ret: 'a new list', tip: 'Each `+` copies everything. To grow one list repeatedly use `extend` or `+=`.', setup: 'a = [1, 2]\nb = [3, 4]', call: 'a + b', recv: 'a' },
    { c: 'copy', n: '* repeat', sig: 'lst * n', d: 'Repeats a list `n` times into a new list.', mut: false, ret: 'a new list', tip: 'Trap: `[[0] * 2] * 2` repeats a REFERENCE to the same inner list. Build grids with a comprehension.', setup: 'zeros = [0]', call: 'zeros * 3', recv: 'zeros', extra: 'grid = [[0] * 2] * 2\ngrid[0][0] = 1\nprint(grid)' },
    { c: 'copy', n: 'list()', sig: 'list(iterable)', d: 'Builds a list from anything iterable: a string, tuple, set, range, dict keys…', mut: false, ret: 'a new list', tip: '`list(range(5))` gives `[0, 1, 2, 3, 4]`. `list()` alone gives an empty list.', setup: '', call: "list('abc')", extra: 'print(list(range(3)))\nprint(list((1, 2)))\nprint(list({"a": 1}))' },

    /* ---------- built-ins & syntax ---------- */
    { c: 'builtin', n: 'len()', sig: 'len(lst)', d: 'How many items the list holds.', mut: false, ret: 'an int', tip: 'Works on every sized collection: str, tuple, dict, set, range.', setup: FRUIT3, call: 'len(fruit)', recv: 'fruit' },
    { c: 'builtin', n: 'sum()', sig: 'sum(iterable, start=0)', d: 'Adds up numbers.', mut: false, ret: 'a number', tip: 'Only for numbers. To join strings use `"".join(...)`.', setup: NUMS, call: 'sum(nums)', recv: 'nums' },
    { c: 'builtin', n: 'min()', sig: 'min(iterable, key=None)', d: 'The smallest item.', mut: false, ret: 'an item', tip: 'On an empty list it raises `ValueError`; pass `default=0` to avoid that.', setup: 'nums = [4, 1, 7]', call: 'min(nums)', recv: 'nums', extra: "print(min(['kiwi', 'fig', 'banana'], key=len))" },
    { c: 'builtin', n: 'max()', sig: 'max(iterable, key=None)', d: 'The largest item.', mut: false, ret: 'an item', tip: '`key=` lets you pick by a rule: `max(words, key=len)` is the longest word.', setup: 'nums = [4, 1, 7]', call: 'max(nums)', recv: 'nums', extra: "print(max(['kiwi', 'fig', 'banana'], key=len))" },
    { c: 'builtin', n: 'any()', sig: 'any(iterable)', d: 'True if **at least one** item is truthy.', mut: false, ret: 'True or False', tip: 'Pair it with a generator: `any(n > 3 for n in nums)`. Empty gives False.', setup: NUMS, call: 'any(n > 4 for n in nums)', recv: 'nums', extra: 'print(any([]))' },
    { c: 'builtin', n: 'all()', sig: 'all(iterable)', d: 'True if **every** item is truthy.', mut: false, ret: 'True or False', tip: 'Empty gives True (nothing fails the test).', setup: NUMS, call: 'all(n > 0 for n in nums)', recv: 'nums', extra: 'print(all([]))' },
    { c: 'builtin', n: 'enumerate()', sig: 'enumerate(iterable, start=0)', d: 'Pairs each item with its **index**: the clean replacement for `range(len(...))`.', mut: false, ret: 'an iterator of (index, item) tuples', tip: '`for i, x in enumerate(items, start=1):` numbers from 1.', setup: FRUIT2, call: 'list(enumerate(fruit))', recv: 'fruit', extra: 'for i, f in enumerate(fruit, start=1):\n    print(i, f)' },
    { c: 'builtin', n: 'zip()', sig: 'zip(a, b, …)', d: 'Walks several iterables **side by side**, pairing items up. Stops at the shortest.', mut: false, ret: 'an iterator of tuples', tip: '`dict(zip(keys, values))` builds a dict; `zip(*pairs)` un-zips.', setup: "names = ['Asha', 'Ravi']\nages = [25, 30]", call: 'list(zip(names, ages))', recv: 'names' },
    { c: 'builtin', n: 'comprehension', sig: '[expr for x in iterable if cond]', d: 'Builds a new list from another in one readable line: map and filter together.', mut: false, ret: 'a new list', tip: 'If it needs more than one `if` or nested loop, a normal `for` loop is clearer.', setup: NUMS, call: '[n * n for n in nums if n % 2 == 1]', recv: 'nums', extra: 'print([n * 2 for n in nums])' },
    { c: 'builtin', n: 'unpacking *', sig: 'first, *rest = lst', d: 'Splits a list into named pieces. `*rest` soaks up whatever is left over.', mut: false, ret: 'variables, not a value', tip: 'Also spreads lists into one: `[*a, *b]`.', setup: 'nums = [1, 2, 3, 4]', stmt: 'first, *rest = nums', recv: 'nums', extra: 'print(first)\nprint(rest)\nfirst, *middle, last = nums\nprint(middle)' },
  ],
};
