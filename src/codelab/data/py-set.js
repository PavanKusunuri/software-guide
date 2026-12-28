/* Python set: all 17 methods + the operators. Examples use small ints so the printed order is stable
 * (string sets print in a different order each run; sets are unordered). */
const AB = 'a = {1, 2, 3}\nb = {3, 4}';

export default {
  id: 'set', label: 'set', icon: '🫧', color: '#9be15d',
  blurb: 'A set is an **unordered** collection of **unique** items. Perfect for removing duplicates and for fast "is it in here?" checks, plus maths-style union and intersection.',
  groups: [
    { id: 'change', label: 'Add & remove', color: '#3ddc84' },
    { id: 'combine', label: 'Combine (new set)', color: '#4cc9f0' },
    { id: 'update', label: 'Combine (in place)', color: '#ff7a59' },
    { id: 'compare', label: 'Compare', color: '#f5c542' },
    { id: 'syntax', label: 'Syntax & idioms', color: '#b57bff' },
  ],
  items: [
    /* ---------- add & remove ---------- */
    { c: 'change', n: 'add', sig: 's.add(item)', d: 'Adds one item. Adding something already there does nothing.', mut: true, ret: 'None', tip: 'The set stays unique automatically; no need to check first.', setup: 'nums = {1, 2, 3}', call: 'nums.add(4)', recv: 'nums', extra: 'nums.add(2)\nprint(nums)' },
    { c: 'change', n: 'update', sig: 's.update(*iterables)', d: 'Adds **every item** from one or more iterables.', mut: true, ret: 'None', tip: 'Like `list.extend`, but duplicates vanish. Same as `s |= other`.', setup: 'nums = {1, 2, 3}', call: 'nums.update([3, 4, 5])', recv: 'nums' },
    { c: 'change', n: 'remove', sig: 's.remove(item)', d: 'Removes an item. Raises **KeyError** if it is not there.', mut: true, ret: 'None', tip: 'Use `discard` when absence is fine.', setup: 'nums = {1, 2, 3}', call: 'nums.remove(2)', recv: 'nums', extra: 'try:\n    nums.remove(99)\nexcept KeyError as e:\n    print("KeyError:", e)' },
    { c: 'change', n: 'discard', sig: 's.discard(item)', d: 'Removes an item **if present**; silently does nothing otherwise.', mut: true, ret: 'None', tip: 'The no-fuss version of `remove`.', setup: 'nums = {1, 2, 3}', call: 'nums.discard(2)', recv: 'nums', extra: 'nums.discard(99)\nprint(nums)' },
    { c: 'change', n: 'pop', sig: 's.pop()', d: 'Removes and returns **an arbitrary** item.', mut: true, ret: 'the removed item', tip: 'Sets have no order, so you cannot choose which one. Raises KeyError on an empty set.', setup: 'nums = {1, 2, 3}', call: 'nums.pop()', recv: 'nums' },
    { c: 'change', n: 'clear', sig: 's.clear()', d: 'Removes everything.', mut: true, ret: 'None', tip: 'An empty set is written `set()`, NOT `{}` (that is an empty dict).', setup: 'nums = {1, 2, 3}', call: 'nums.clear()', recv: 'nums', extra: 'print(type({}))\nprint(type(set()))' },
    { c: 'change', n: 'copy', sig: 's.copy()', d: 'A shallow copy.', mut: false, ret: 'a new set', tip: 'Mutating the copy leaves the original alone.', setup: 'nums = {1, 2, 3}', call: 'nums.copy()', recv: 'nums' },

    /* ---------- combine (new set) ---------- */
    { c: 'combine', n: 'union', sig: 'a.union(b)  /  a | b', d: 'Everything that is in **either** set.', mut: false, ret: 'a new set', tip: 'The operator form needs both sides to be sets; the method accepts any iterable.', setup: AB, call: 'a.union(b)', recv: 'a', extra: 'print(a | b)' },
    { c: 'combine', n: 'intersection', sig: 'a.intersection(b)  /  a & b', d: 'Only what is in **both** sets.', mut: false, ret: 'a new set', tip: 'Great for "what do these two lists have in common?".', setup: AB, call: 'a.intersection(b)', recv: 'a', extra: 'print(a & b)' },
    { c: 'combine', n: 'difference', sig: 'a.difference(b)  /  a - b', d: 'What is in `a` but **not** in `b`.', mut: false, ret: 'a new set', tip: 'Order matters: `a - b` and `b - a` differ.', setup: AB, call: 'a.difference(b)', recv: 'a', extra: 'print(a - b)\nprint(b - a)' },
    { c: 'combine', n: 'symmetric_difference', sig: 'a.symmetric_difference(b)  /  a ^ b', d: 'What is in **exactly one** of the two sets (the "either, but not both" items).', mut: false, ret: 'a new set', tip: 'The items that differ between two collections.', setup: AB, call: 'a.symmetric_difference(b)', recv: 'a', extra: 'print(a ^ b)' },

    /* ---------- combine (in place) ---------- */
    { c: 'update', n: 'difference_update', sig: 'a.difference_update(b)  /  a -= b', d: 'Removes from `a` everything that is also in `b`, **in place**.', mut: true, ret: 'None', tip: 'The in-place twin of `difference`.', setup: AB, call: 'a.difference_update(b)', recv: 'a' },
    { c: 'update', n: 'intersection_update', sig: 'a.intersection_update(b)  /  a &= b', d: 'Keeps only what both sets share, **in place**.', mut: true, ret: 'None', tip: 'The in-place twin of `intersection`.', setup: AB, call: 'a.intersection_update(b)', recv: 'a' },
    { c: 'update', n: 'symmetric_difference_update', sig: 'a.symmetric_difference_update(b)  /  a ^= b', d: 'Keeps items that are in exactly one of the two sets, **in place**.', mut: true, ret: 'None', tip: 'The in-place twin of `symmetric_difference`.', setup: AB, call: 'a.symmetric_difference_update(b)', recv: 'a' },

    /* ---------- compare ---------- */
    { c: 'compare', n: 'issubset', sig: 'a.issubset(b)  /  a <= b', d: 'Is every item of `a` also in `b`?', mut: false, ret: 'True or False', tip: '`a < b` means a PROPER subset (b has extra items).', setup: 'a = {1, 2}\nb = {1, 2, 3}', call: 'a.issubset(b)', recv: 'a', extra: 'print(a <= b)\nprint(a < b)' },
    { c: 'compare', n: 'issuperset', sig: 'a.issuperset(b)  /  a >= b', d: 'Does `a` contain every item of `b`?', mut: false, ret: 'True or False', tip: 'The reverse of `issubset`.', setup: 'a = {1, 2, 3}\nb = {1, 2}', call: 'a.issuperset(b)', recv: 'a' },
    { c: 'compare', n: 'isdisjoint', sig: 'a.isdisjoint(b)', d: 'Do the sets have **nothing in common**?', mut: false, ret: 'True or False', tip: 'Faster and clearer than `not (a & b)`.', setup: 'a = {1, 2}\nb = {3, 4}', call: 'a.isdisjoint(b)', recv: 'a', extra: 'print(a.isdisjoint({2, 9}))' },

    /* ---------- syntax & idioms ---------- */
    { c: 'syntax', n: 'in', sig: 'item in s', d: 'Membership test. **Instant**, however big the set is.', mut: false, ret: 'True or False', tip: 'Converting a big list to a set before many `in` checks can speed things up enormously.', setup: 'nums = {1, 2, 3}', call: '2 in nums', recv: 'nums', extra: 'print(9 in nums)' },
    { c: 'syntax', n: 'set() dedupe', sig: 'set(iterable)', d: 'Builds a set from any iterable. The quickest way to **remove duplicates**.', mut: false, ret: 'a new set', tip: 'Order is lost. To dedupe but keep order use `list(dict.fromkeys(items))`.', setup: 'items = [1, 2, 2, 3, 3, 3]', call: 'set(items)', recv: 'items', extra: 'print(list(dict.fromkeys(items)))\nprint(len(items), len(set(items)))' },
    { c: 'syntax', n: 'comprehension', sig: '{expr for x in iterable}', d: 'Builds a set in one expression.', mut: false, ret: 'a new set', tip: 'Duplicates collapse, so the result may be smaller than the input.', setup: '', call: '{n % 3 for n in range(10)}', extra: 'print({n * n for n in range(5)})' },
    { c: 'syntax', n: 'frozenset', sig: 'frozenset(iterable)', d: 'An **immutable** set. It can be a dict key or live inside another set.', mut: false, ret: 'a frozenset', tip: 'Regular sets are unhashable, so `{{1, 2}}` fails; `{frozenset({1, 2})}` works.', setup: '', call: 'frozenset([1, 2, 2, 3])', extra: 'fs = frozenset({1, 2})\nprint(fs | {3})\nprint({fs: "pair"})' },
    { c: 'syntax', n: 'len()', sig: 'len(s)', d: 'How many unique items.', mut: false, ret: 'an int', tip: 'Duplicates were already dropped on the way in.', setup: 'nums = {1, 2, 3}', call: 'len(nums)', recv: 'nums' },
  ],
};
