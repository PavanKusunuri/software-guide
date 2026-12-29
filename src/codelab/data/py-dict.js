/* Python dict: all 11 methods + the operators and idioms you use with dictionaries. */
const USER = "user = {'name': 'Asha', 'age': 25}";

export default {
  id: 'dict', label: 'dict', icon: '📖', color: '#b57bff',
  blurb: 'A dict maps **keys** to **values**, like a real dictionary maps words to meanings. Lookup by key is very fast, and since Python 3.7 it remembers insertion order.',
  groups: [
    { id: 'read', label: 'Read', color: '#4cc9f0' },
    { id: 'change', label: 'Add & change', color: '#3ddc84' },
    { id: 'remove', label: 'Remove', color: '#ff7a59' },
    { id: 'create', label: 'Create & copy', color: '#f5c542' },
    { id: 'syntax', label: 'Operators & idioms', color: '#b57bff' },
  ],
  items: [
    /* ---------- read ---------- */
    { c: 'read', n: 'get', sig: 'd.get(key, default=None)', d: 'Reads a value **safely**: if the key is missing you get the default instead of an error.', mut: false, ret: 'the value, or the default', tip: '`d["city"]` raises KeyError when missing; `d.get("city")` quietly returns None.', setup: USER, call: "user.get('city', 'unknown')", recv: 'user', extra: "print(user.get('city'))\nprint(user.get('name'))" },
    { c: 'read', n: 'keys', sig: 'd.keys()', d: 'A live **view** of all the keys.', mut: false, ret: 'a dict_keys view (wrap in list() to see it)', tip: 'It updates as the dict changes, and supports set operations: `a.keys() & b.keys()`.', setup: USER, call: 'list(user.keys())', recv: 'user', extra: 'print(user.keys())' },
    { c: 'read', n: 'values', sig: 'd.values()', d: 'A live view of all the **values**.', mut: false, ret: 'a dict_values view', tip: '`sum(d.values())` totals numeric values.', setup: USER, call: 'list(user.values())', recv: 'user' },
    { c: 'read', n: 'items', sig: 'd.items()', d: 'A live view of `(key, value)` **pairs**: the standard way to loop over a dict.', mut: false, ret: 'a dict_items view', tip: '`for k, v in d.items():` is the idiom.', setup: USER, call: 'list(user.items())', recv: 'user', extra: 'for key, value in user.items():\n    print(key, "->", value)' },
    { c: 'read', n: 'd[key]', sig: 'd[key]', d: 'Reads a value by key. Raises **KeyError** if the key does not exist.', mut: false, ret: 'the value', tip: 'Use `.get()` if a missing key is normal; use `d[key]` when missing means a bug.', setup: USER, call: "user['name']", recv: 'user', extra: "try:\n    user['city']\nexcept KeyError as e:\n    print('missing key:', e)" },
    { c: 'read', n: 'in', sig: 'key in d', d: 'Is this **key** present? (It checks keys, not values.)', mut: false, ret: 'True or False', tip: 'Instant, even for huge dicts. To search values: `x in d.values()`.', setup: USER, call: "'name' in user", recv: 'user', extra: "print('Asha' in user)\nprint('Asha' in user.values())" },
    { c: 'read', n: 'len()', sig: 'len(d)', d: 'How many key/value pairs.', mut: false, ret: 'an int', tip: 'Counts keys.', setup: USER, call: 'len(user)', recv: 'user' },

    /* ---------- add & change ---------- */
    { c: 'change', n: 'd[key] = value', sig: 'd[key] = value', d: 'Adds a new key, or **overwrites** the value of an existing one.', mut: true, ret: 'nothing (it is a statement)', tip: 'There is no separate "add" vs "update" syntax for a single key.', setup: USER, stmt: "user['city'] = 'Pune'", recv: 'user', extra: "user['age'] = 26\nprint(user)" },
    { c: 'change', n: 'update', sig: 'd.update(other)', d: 'Merges another dict (or key=value pairs) **into** this one. Existing keys are overwritten.', mut: true, ret: 'None', tip: 'The other dict wins on clashes. For a merged COPY use `a | b`.', setup: USER, call: "user.update({'age': 26, 'city': 'Pune'})", recv: 'user', extra: 'user.update(age=27)\nprint(user)' },
    { c: 'change', n: 'setdefault', sig: 'd.setdefault(key, default=None)', d: 'Returns the value if the key exists; otherwise **inserts** the default and returns it.', mut: true, ret: 'the value now stored', tip: 'The classic tool for grouping: `groups.setdefault(k, []).append(x)`.', setup: USER, call: "user.setdefault('city', 'Pune')", recv: 'user', extra: "print(user.setdefault('name', 'Zed'))\nprint(user)" },
    { c: 'change', n: '| merge', sig: 'a | b   /   a |= b', d: 'Merges two dicts into a **new** dict (`|`) or into the left one (`|=`). Python 3.9+.', mut: false, ret: 'a new dict', tip: 'Right side wins on clashes. Same as `{**a, **b}`.', setup: "defaults = {'theme': 'dark', 'size': 12}\nprefs = {'size': 14}", call: 'defaults | prefs', recv: 'defaults', extra: 'defaults |= prefs\nprint(defaults)' },

    /* ---------- remove ---------- */
    { c: 'remove', n: 'pop', sig: 'd.pop(key, default)', d: 'Removes a key and **returns its value**.', mut: true, ret: 'the removed value', tip: 'Without a default, a missing key raises KeyError. `d.pop(key, None)` is the safe form.', setup: USER, call: "user.pop('age')", recv: 'user', extra: "print(user.pop('zip', None))" },
    { c: 'remove', n: 'popitem', sig: 'd.popitem()', d: 'Removes and returns the **last inserted** `(key, value)` pair.', mut: true, ret: 'a (key, value) tuple', tip: 'LIFO since Python 3.7. Raises KeyError on an empty dict.', setup: USER, call: 'user.popitem()', recv: 'user' },
    { c: 'remove', n: 'del', sig: 'del d[key]', d: 'A **statement** that deletes a key.', mut: true, ret: 'nothing (it is a statement)', tip: 'Raises KeyError if the key is missing.', setup: USER, stmt: "del user['age']", recv: 'user' },
    { c: 'remove', n: 'clear', sig: 'd.clear()', d: 'Removes **everything**.', mut: true, ret: 'None', tip: 'The dict object stays; it is just empty.', setup: USER, call: 'user.clear()', recv: 'user' },

    /* ---------- create & copy ---------- */
    { c: 'create', n: 'copy', sig: 'd.copy()', d: 'A **shallow** copy: a new dict holding the same values.', mut: false, ret: 'a new dict', tip: 'Nested lists/dicts are shared with the original. Use `copy.deepcopy` to separate them.', setup: USER, call: 'user.copy()', recv: 'user', extra: "backup = user.copy()\nuser['age'] = 99\nprint(backup)" },
    { c: 'create', n: 'fromkeys', sig: 'dict.fromkeys(keys, value=None)', d: 'Builds a dict from a list of keys, all sharing one starting value.', mut: false, ret: 'a new dict', tip: 'Do not use a list as the value: `dict.fromkeys(keys, [])` shares ONE list between all keys.', setup: '', call: "dict.fromkeys(['a', 'b'], 0)", extra: "print(dict.fromkeys('abc'))" },
    { c: 'create', n: 'dict()', sig: 'dict(pairs)  /  dict(a=1, b=2)', d: 'Builds a dict from pairs, from keyword arguments, or from another mapping.', mut: false, ret: 'a new dict', tip: '`dict(zip(keys, values))` is a neat way to build one from two lists.', setup: '', call: "dict([('a', 1), ('b', 2)])", extra: 'print(dict(x=1, y=2))\nprint(dict(zip(["k1", "k2"], [10, 20])))' },

    /* ---------- operators & idioms ---------- */
    { c: 'syntax', n: 'comprehension', sig: '{k: v for k, v in …}', d: 'Builds a dict in one expression, often to transform or filter another dict.', mut: false, ret: 'a new dict', tip: 'Invert a dict with `{v: k for k, v in d.items()}` (values must be unique and hashable).', setup: "prices = {'tea': 10, 'cake': 40, 'pie': 25}", call: '{k: v * 2 for k, v in prices.items() if v > 15}', recv: 'prices', extra: 'print({v: k for k, v in prices.items()})' },
    { c: 'syntax', n: 'sort by value', sig: 'sorted(d.items(), key=…)', d: 'Dicts do not sort themselves; you sort the `items()` and rebuild if needed.', mut: false, ret: 'a list of pairs', tip: 'Wrap in `dict(...)` to get a dict back in the new order.', setup: "scores = {'Asha': 82, 'Ravi': 95, 'Meera': 70}", call: 'sorted(scores.items(), key=lambda kv: kv[1], reverse=True)', recv: 'scores', extra: 'print(dict(sorted(scores.items())))\nprint(max(scores, key=scores.get))' },
    { c: 'syntax', n: 'unpack **', sig: '{**a, **b}', d: 'Spreads a dict into another. Later dicts win on clashes.', mut: false, ret: 'a new dict', tip: 'Also passes a dict as keyword arguments: `fn(**options)`.', setup: "a = {'x': 1}\nb = {'y': 2, 'x': 9}", call: '{**a, **b}', recv: 'a' },
    { c: 'syntax', n: 'nested access', sig: 'd["a"]["b"]', d: 'Dicts can hold dicts and lists, which is how JSON data looks in Python.', mut: false, ret: 'the inner value', tip: 'Chain `.get()` calls to avoid KeyError: `d.get("a", {}).get("b")`.', setup: "data = {'user': {'name': 'Asha', 'langs': ['py', 'js']}}", call: "data['user']['langs'][0]", recv: 'data', extra: "print(data.get('user', {}).get('city', 'n/a'))" },
  ],
};
