/* Python lessons 31-36: the language fundamentals interviewers probe after generators, decorators, the GIL and asyncio. */
export const PY2 = [
  {
    id: 'mutability-references', n: 31, cat: 'python', icon: '🔗', title: 'Mutability, references and copying',
    tagline: "Names point to objects. Assignment never copies. That one rule explains most Python surprises.",
    problem: "A function adds an item to a list you passed in, and now your original list has changed. You copied a nested list with .copy() and editing the copy still changed the original. Is Python pass by value or by reference?",
    why: [
      "It is one of the **most asked** Python questions, because it sits behind mutable default arguments, shared state bugs and accidental data changes.",
      "Interviewers use it to see whether you think in **objects and names**, not boxes holding values.",
    ],
    demo: {
      title: "Two names, one list, and a real copy",
      code: ["a = [1, 2]", "b = a", "b.append(3)", "c = a.copy()", "c.append(4)", "print(a, b, c)", "print(a is b, a is c, a == c)"],
      frames: [
        { hl: 0, note: "`a` is a **name** pointing at a list object `[1, 2]`.", out: "a -> [1, 2]" },
        { hl: 1, note: "`b = a` does **not** copy. It makes a second name for the **same object**.", out: "a, b -> [1, 2]" },
        { hl: 2, note: "`append` **mutates** the object in place, so both names see the change.", out: "a, b -> [1, 2, 3]" },
        { hl: 3, note: "`.copy()` creates a **new** list with the same items. `c` points to it.", out: "c -> [1, 2, 3] (new object)" },
        { hl: 4, note: "Changing `c` only changes that new object.", out: "c -> [1, 2, 3, 4]" },
        { hl: 5, note: "`a` and `b` are the same object, `c` is separate.", out: "[1, 2, 3] [1, 2, 3] [1, 2, 3, 4]" },
        { hl: 6, note: "`is` asks \"same object?\". `==` asks \"equal contents?\".", out: "True False False" },
      ],
    },
    tryIt: ["Step to line 2 and notice that `a` changed although we only touched `b`.", "Think: what would `a is c` be right after `c = a.copy()`, and what would `a == c` be?"],
    idea: [
      "Variables are **names bound to objects**. Assignment, passing arguments and returning values all copy the **reference**, never the object. People call this *pass by object reference*.",
      "**Mutable** objects (list, dict, set, most classes) can change in place. **Immutable** ones (int, str, tuple, frozenset) cannot, so rebinding is the only way to change a name.",
      "`.copy()`, `list(x)` and slicing make a **shallow** copy: new outer container, same inner objects. `copy.deepcopy(x)` copies everything recursively. Use `is` for identity (`is None`), `==` for value.",
    ],
    terms: [
      { t: "Name binding", d: "A name is a label attached to an object. Many names can point to one object." },
      { t: "Mutable", d: "Can be changed in place: list, dict, set." },
      { t: "Shallow copy", d: "New outer object, inner objects shared with the original." },
      { t: "Deep copy", d: "Recursively copies inner objects too: `copy.deepcopy`." },
    ],
    defend: ["Treat arguments as shared: if you must change a list, copy it first or return a new one.", "Use `copy.deepcopy` for nested data you will edit.", "Compare with `is` only for `None`, `True`, `False` and sentinels.", "Prefer immutable data (tuples, frozen dataclasses) for values that should not change."],
    mistakes: ["Thinking `b = a` copies the list.", "Using `.copy()` on a list of lists and editing an inner list.", "Using `is` to compare numbers or strings (small values may be cached, so it sometimes works and then fails)."],
    bad: { title: "Mutates the caller's list", lang: "python", src: `def add_tax(prices):
    for i in range(len(prices)):
        prices[i] *= 1.18            # changes the caller's list
    return prices

cart = [100, 200]
total = add_tax(cart)                 # cart is now [118.0, 236.0] too` },
    code: { title: "Returns a new list, leaves the input alone", lang: "python", src: `import copy

def add_tax(prices):
    return [p * 1.18 for p in prices]      # new list

orders = [{"id": 1, "items": [1, 2]}]
snapshot = copy.deepcopy(orders)           # fully independent
orders[0]["items"].append(3)
print(snapshot[0]["items"])                # [1, 2]` },
    interview: "“Is Python pass by value or pass by reference?” Answer: neither exactly: it passes **references to objects by value**. Mutating a mutable argument is visible to the caller; rebinding the parameter is not. Then explain shallow vs deep copy.",
    quiz: { q: "def f(lst): lst.append(1)   then   x = []; f(x); print(x)   What is printed?", options: ["[]", "[1]", "An error", "None"], answer: 1, why: "The function receives a reference to the same list object. append mutates that object, so the caller sees [1]." },
  },

  {
    id: 'data-structures-complexity', n: 32, cat: 'python', icon: '📚', title: 'list, dict, set, tuple and their speed',
    tagline: "Choose the structure by the operation you do most: lookup, insert, order or membership.",
    problem: "A script checks whether each of 1 million ids is in a list of 1 million allowed ids. It runs for hours. Changing one line makes it finish in a second.",
    why: [
      "Interviewers ask for the **time complexity** of common operations and when to use each built-in type. It is the Python version of a data-structures question.",
      "Picking `set` or `dict` instead of scanning a `list` is the most common real-world Python speed-up.",
    ],
    demo: {
      title: "Why `in` is slow on a list and fast on a set",
      code: ["allowed = [\"a\", \"b\", \"c\", \"d\"]", "\"d\" in allowed", "allowed_set = set(allowed)", "\"d\" in allowed_set", "stock = {\"apple\": 5}", "stock[\"apple\"]", "q = deque([1, 2, 3])", "q.popleft()"],
      frames: [
        { hl: 0, note: "A **list** stores items in order in a row.", out: "[a, b, c, d]" },
        { hl: 1, note: "`in` on a list compares item by item until it finds a match: **O(n)**. With a million items, up to a million checks.", out: "checks a, b, c, d -> True" },
        { hl: 2, note: "A **set** stores items in a hash table, one pass to build.", out: "hash table" },
        { hl: 3, note: "Python hashes `\"d\"` and jumps straight to its slot: **O(1)** on average, however big the set is.", out: "1 check -> True" },
        { hl: 4, note: "A **dict** is the same hash table idea, mapping keys to values.", out: "{apple: 5}" },
        { hl: 5, note: "Lookup by key is **O(1)** on average.", out: "5" },
        { hl: 6, note: "A **deque** is built for both ends. A list is slow at the front.", out: "deque([1, 2, 3])" },
        { hl: 7, note: "`popleft()` is **O(1)**. `list.pop(0)` is **O(n)** because every item shifts.", out: "1" },
      ],
    },
    tryIt: ["Step to line 3 and compare how many checks the list needed with the set.", "Which structure would you use for a queue of tasks?"],
    idea: [
      "**list**: ordered, mutable. Index and append are O(1); `in`, `remove` and insert at the front are O(n). **tuple**: ordered, immutable, hashable if its items are.",
      "**dict** and **set**: hash tables. Lookup, insert and delete are O(1) on average. Keys and set members must be **hashable** (immutable). Dicts keep insertion order.",
      "**collections** adds `deque` (fast both ends), `Counter` (counting), `defaultdict` (no KeyError) and `heapq` gives a priority queue. Sorting is O(n log n) with `sorted()`.",
    ],
    terms: [
      { t: "Hashable", d: "Has a stable hash and can be a dict key or set member: ints, strings, tuples of hashables." },
      { t: "O(1) average", d: "Time that does not grow with size, in the typical case." },
      { t: "deque", d: "Double-ended queue with O(1) operations at both ends." },
      { t: "Counter", d: "A dict subclass that counts items: `Counter(words).most_common(3)`." },
    ],
    defend: ["Use a set for membership tests and removing duplicates.", "Use a dict to look things up by key instead of searching a list of objects.", "Use `deque` for queues, `heapq` for top-k and priorities.", "Use `Counter` and `defaultdict` instead of manual counting loops."],
    mistakes: ["Calling `x in some_list` inside a loop over a big input (hidden O(n squared)).", "Using `list.pop(0)` as a queue.", "Using a list or dict as a dict key (they are not hashable).", "Assuming set order: sets are unordered."],
    bad: { title: "O(n squared) membership checks", lang: "python", src: `allowed = load_allowed_ids()          # a list of 1,000,000 ids

def valid(ids):
    return [i for i in ids if i in allowed]   # scans the list every time` },
    code: { title: "One line changes the complexity", lang: "python", src: `from collections import Counter, deque

allowed = set(load_allowed_ids())      # build once: O(n)

def valid(ids):
    return [i for i in ids if i in allowed]   # O(1) each

words = ["a", "b", "a"]
print(Counter(words).most_common(1))    # [('a', 2)]

jobs = deque()
jobs.append("job1"); jobs.popleft()     # O(1) queue` },
    interview: "“What is the time complexity of `x in list` versus `x in set`? How would you find duplicates in a list?” Answer: O(n) versus O(1) average. For duplicates, walk the list with a `seen` set, or compare `len(set(xs))` with `len(xs)`.",
    quiz: { q: "You must check membership 1 million times against 1 million items. Which is best?", options: ["A list", "A tuple", "A set", "A string"], answer: 2, why: "A set checks membership by hashing in O(1) average. A list scans in O(n), which becomes about a trillion comparisons here." },
  },

  {
    id: 'context-managers', n: 33, cat: 'python', icon: '🚪', title: "Context managers and the with statement",
    tagline: "Guarantee that setup and cleanup happen, even when the code in between fails.",
    problem: "You open a file or a database connection and an exception fires halfway. The close() call after it never runs, so the handle leaks. Do this in a busy server and you run out of connections.",
    why: [
      "`with` is everywhere: files, locks, database transactions, `pytest.raises`, `torch.no_grad`. Knowing how it works shows you understand Python resource handling.",
      "Writing your own context manager with `contextlib` is a common follow-up question.",
    ],
    demo: {
      title: "What happens when the body raises",
      code: ["class Timer:", "    def __enter__(self):", "        self.t = now()", "        return self", "    def __exit__(self, exc_type, exc, tb):", "        print(now() - self.t)", "        return False", "", "with Timer():", "    risky()"],
      frames: [
        { hl: 8, note: "`with Timer():` creates the object and calls its **`__enter__`**.", out: "enter" },
        { hl: 2, note: "`__enter__` does the setup. Its return value is what `as` would bind.", out: "start the clock" },
        { hl: 9, note: "Now the body runs. Suppose `risky()` **raises an exception**.", out: "ValueError!" },
        { hl: 4, note: "Python still calls **`__exit__`**, passing the exception details. Cleanup always runs.", out: "exit(ValueError, ...)" },
        { hl: 5, note: "We do our cleanup here: print the elapsed time.", out: "0.4 s" },
        { hl: 6, note: "Returning `False` lets the exception **continue upward**. Returning `True` would swallow it.", out: "ValueError propagates" },
      ],
    },
    tryIt: ["Step through and note that `__exit__` runs even though the body failed.", "What would change if `__exit__` returned True?"],
    idea: [
      "`with obj as x:` calls `obj.__enter__()` first and **always** calls `obj.__exit__(exc_type, exc, tb)` when the block ends, whether it finished normally or raised.",
      "If `__exit__` returns a truthy value, the exception is **suppressed**. Otherwise it propagates. Never return True by accident.",
      "The easy way to write one is `@contextlib.contextmanager`: a generator that does setup, `yield`s, and cleans up in `finally`. `contextlib.suppress`, `closing` and `ExitStack` cover other cases.",
    ],
    terms: [
      { t: "__enter__", d: "Runs at the start of `with`; its return value is bound by `as`." },
      { t: "__exit__", d: "Always runs at the end; receives exception info; can suppress it." },
      { t: "@contextmanager", d: "Turn a generator function into a context manager." },
      { t: "ExitStack", d: "Manage a dynamic number of context managers." },
    ],
    defend: ["Always open files with `with open(...) as f`.", "Use `with` for locks, transactions and temporary state.", "Write small `@contextmanager` helpers for setup and teardown you repeat.", "Put the cleanup in `finally` inside a generator-based manager."],
    mistakes: ["Calling `open()` without closing it.", "Returning True from `__exit__` and hiding real errors.", "Forgetting the `try/finally` around `yield` in a `@contextmanager`, so cleanup is skipped on errors."],
    bad: { title: "Leaks the file if parse() fails", lang: "python", src: `f = open("data.csv")
rows = parse(f.read())        # raises -> next line never runs
f.close()` },
    code: { title: "with, and a custom manager", lang: "python", src: `from contextlib import contextmanager
import time

with open("data.csv") as f:           # closed automatically
    rows = parse(f.read())

@contextmanager
def timed(label):
    start = time.perf_counter()
    try:
        yield                          # the with-body runs here
    finally:
        print(label, time.perf_counter() - start)

with timed("load"):
    load_everything()` },
    interview: "“What happens if an exception is raised inside a with block?” Answer: `__exit__` is still called with the exception details, so cleanup always runs; the exception then propagates unless `__exit__` returns True. Then show a `@contextmanager` example.",
    quiz: { q: "A with-body raises ValueError and __exit__ returns True. What happens?", options: ["ValueError propagates", "ValueError is suppressed and execution continues after the with block", "The program exits", "__exit__ is skipped"], answer: 1, why: "A truthy return from __exit__ tells Python the exception was handled, so it is swallowed. That is why you should return None or False unless you mean it." },
  },

  {
    id: 'classes-dunder', n: 34, cat: 'python', icon: '🏷️', title: "Classes, dunder methods and dataclasses",
    tagline: "Special methods like __repr__ and __eq__ let your objects behave like built-ins. Dataclasses write the boring ones for you.",
    problem: "You print an object and get <Point object at 0x7f...>. Two points with the same coordinates compare as not equal. Each new class needs 20 lines of boilerplate.",
    why: [
      "Object-oriented questions in Python interviews mostly target the **data model**: `__init__`, `__repr__`, `__eq__`, `__hash__`, properties and inheritance.",
      "`@dataclass` and `@property` appear in nearly every modern Python codebase, including FastAPI and Pydantic models.",
    ],
    demo: {
      title: "What @dataclass writes for you",
      code: ["@dataclass", "class Point:", "    x: int", "    y: int", "", "p = Point(1, 2)", "q = Point(1, 2)", "print(p == q)", "print(p)"],
      frames: [
        { hl: 0, note: "`@dataclass` reads the annotated fields and **generates methods** for the class.", out: "adds __init__, __repr__, __eq__" },
        { hl: 5, note: "The generated `__init__` assigns `x` and `y`.", out: "p = Point(x=1, y=2)" },
        { hl: 6, note: "A second object with the same values, but a different identity.", out: "q = Point(x=1, y=2)" },
        { hl: 7, note: "The generated `__eq__` compares the **fields**. A plain class would compare identity and say False.", out: "True" },
        { hl: 8, note: "The generated `__repr__` gives a readable form, ideal for logs and debugging.", out: "Point(x=1, y=2)" },
      ],
    },
    tryIt: ["Compare the output of `p == q` with what a normal class without `__eq__` would give.", "Where would `frozen=True` change the picture?"],
    idea: [
      "**Dunder methods** hook into language features: `__repr__` (debug text), `__str__` (print text), `__eq__` (==), `__hash__` (dict keys), `__len__`, `__iter__`, `__enter__`, `__call__`.",
      "If you define `__eq__` without `__hash__`, Python sets `__hash__` to None and the instances become **unhashable**. `@dataclass(frozen=True)` gives you both.",
      "`@property` exposes a method as an attribute (computed or validated). `@classmethod` gets the class (alternative constructors); `@staticmethod` gets neither. `super()` follows the **MRO** (method resolution order) in inheritance.",
    ],
    terms: [
      { t: "Dunder method", d: "A double-underscore hook such as `__repr__` that Python calls for you." },
      { t: "dataclass", d: "Decorator that generates `__init__`, `__repr__`, `__eq__` from annotated fields." },
      { t: "@property", d: "Access a method like an attribute, for computed or validated values." },
      { t: "MRO", d: "The order Python searches base classes; see `Class.__mro__`." },
    ],
    defend: ["Always give classes a useful `__repr__`.", "Use `@dataclass` for plain data holders; `frozen=True` for immutable values.", "Use `@property` instead of getter and setter methods.", "Prefer composition over deep inheritance."],
    mistakes: ["Defining `__eq__` but not `__hash__`, then using the object as a dict key.", "Mutable default in a dataclass: use `field(default_factory=list)`.", "Forgetting `super().__init__()` in a subclass."],
    bad: { title: "Boilerplate, and no equality", lang: "python", src: `class Point:
    def __init__(self, x, y):
        self.x = x
        self.y = y

print(Point(1, 2) == Point(1, 2))     # False (identity)
print(Point(1, 2))                    # <Point object at 0x...>` },
    code: { title: "Dataclass plus a property", lang: "python", src: `from dataclasses import dataclass, field

@dataclass(frozen=True)
class Point:
    x: int
    y: int

    @property
    def magnitude(self):
        return (self.x ** 2 + self.y ** 2) ** 0.5

@dataclass
class Order:
    id: int
    items: list = field(default_factory=list)   # not items=[]

print(Point(3, 4) == Point(3, 4), Point(3, 4).magnitude)   # True 5.0` },
    interview: "“What is the difference between __str__ and __repr__? What happens if you define __eq__ but not __hash__?” Answer: repr is for developers (unambiguous), str for users. Defining only __eq__ makes the class unhashable, so it cannot be a dict key or set member.",
    quiz: { q: "A class defines __eq__ but not __hash__. Can its instances be dict keys?", options: ["Yes, always", "No, they become unhashable", "Only if they are immutable", "Only in Python 2"], answer: 1, why: "When __eq__ is defined without __hash__, Python sets __hash__ to None, so instances are unhashable and cannot be dict keys or set members." },
  },

  {
    id: 'exceptions', n: 35, cat: 'python', icon: '🚨', title: "Exceptions: try, except, else, finally",
    tagline: "Catch what you can handle, let the rest propagate, and always clean up.",
    problem: "A bare `except:` hides a typo and the app silently returns wrong data. Another handler swallows an error, and the real cause is lost. How do you handle errors properly?",
    why: [
      "Error handling quality separates juniors from seniors. Interviewers ask about `else`, `finally`, custom exceptions and why a bare `except` is dangerous.",
      "In web frameworks, how exceptions propagate decides whether you return a clean 4xx or crash with a 500.",
    ],
    demo: {
      title: "Which block runs, and in what order",
      code: ["def read(path):", "    try:", "        f = open(path)", "    except FileNotFoundError:", "        return None", "    else:", "        return f.read()", "    finally:", "        print(\"done\")", "", "read(\"missing.txt\")"],
      frames: [
        { hl: 10, note: "We call `read` with a file that does not exist.", out: "path = missing.txt" },
        { hl: 2, note: "`open` fails and raises `FileNotFoundError`. The rest of the `try` body is skipped.", out: "FileNotFoundError" },
        { hl: 3, note: "The matching `except` catches it. The `else` block is **skipped** because there was an error.", out: "handled" },
        { hl: 4, note: "`return None` is queued, **but** `finally` must still run first.", out: "returning None..." },
        { hl: 8, note: "`finally` **always** runs, on success, error or return. Use it for cleanup.", out: "done" },
        { hl: 4, note: "Now the function returns `None`. With an existing file, `else` would have run instead of `except`.", out: "None" },
      ],
    },
    tryIt: ["Step through and watch `finally` run even though we are returning.", "On which path would the `else` block run?"],
    idea: [
      "`try` holds the risky code. `except SomeError` handles that type. `else` runs **only if no exception** happened. `finally` runs **always**. Catch the **narrowest** exception you can handle.",
      "Create **custom exceptions** by subclassing `Exception` (`class PaymentError(Exception)`) so callers can catch your errors specifically. Use `raise NewError(...) from err` to keep the original cause.",
      "Python prefers **EAFP** (easier to ask forgiveness than permission): try the operation and handle the failure, rather than checking first (LBYL), which can race with other code.",
    ],
    terms: [
      { t: "except", d: "Catches an exception type. Order matters: put specific before general." },
      { t: "else", d: "Runs only if the try body raised nothing." },
      { t: "finally", d: "Runs always: for cleanup." },
      { t: "raise ... from", d: "Chains exceptions so the root cause stays visible." },
    ],
    defend: ["Catch specific exceptions (`KeyError`, `ValueError`), not `Exception` unless you re-raise or log.", "Keep the `try` body small.", "Use `with` or `finally` for cleanup.", "Define a small hierarchy of custom exceptions for your domain."],
    mistakes: ["A bare `except:` catches even `KeyboardInterrupt` and `SystemExit`.", "`except Exception: pass` swallowing errors silently.", "Raising a new exception inside `except` without `from`, losing the cause."],
    bad: { title: "Hides every bug", lang: "python", src: `def get_price(item):
    try:
        return prices[item["name"]] * item["qty"]
    except:                      # swallows typos, KeyboardInterrupt, everything
        return 0` },
    code: { title: "Specific, chained and cleaned up", lang: "python", src: `class PaymentError(Exception):
    pass

def charge(card, amount):
    try:
        gateway.charge(card, amount)
    except TimeoutError as err:
        raise PaymentError("gateway timed out") from err   # keeps the cause
    except ValueError:
        raise                                               # let callers see it
    else:
        audit.log("charged", amount)                        # only on success
    finally:
        metrics.incr("charge_attempts")                     # always` },
    interview: "“What is the difference between else and finally in try/except? Why is a bare except bad?” Answer: else runs only when no exception occurred, finally always runs. A bare except catches everything, including KeyboardInterrupt, and hides bugs.",
    quiz: { q: "A function has try: return 1 and finally: print('x'). What does calling it do?", options: ["Returns 1 without printing", "Prints x, then returns 1", "Prints x and returns None", "Raises an error"], answer: 1, why: "finally always runs, even when the try body returns. It prints x, then the function returns 1." },
  },

  {
    id: 'memory-gc', n: 36, cat: 'python', icon: '🧹', title: "Memory management and garbage collection",
    tagline: "Python frees an object when nothing refers to it. Cycles need the garbage collector.",
    problem: "A long-running worker's memory climbs steadily and never drops. Objects that point to each other seem to stay around forever. How does Python decide when to free memory?",
    why: [
      "\"How does Python manage memory?\" is a standard question. The expected answer is **reference counting plus a cycle collector**.",
      "It connects to real problems: leaks from caches, globals and cycles, and why `__slots__` and generators save memory.",
    ],
    demo: {
      title: "Reference counts, and a cycle that counting cannot free",
      code: ["import sys, gc", "a = []", "b = a", "sys.getrefcount(a)", "del b", "a.append(a)", "del a", "gc.collect()"],
      frames: [
        { hl: 1, note: "We create a list. One name, `a`, refers to it: **reference count 1**.", out: "refs: a" },
        { hl: 2, note: "`b = a` adds a second reference to the same object.", out: "refs: a, b" },
        { hl: 3, note: "`getrefcount` reports 3 here: `a`, `b` and the temporary argument.", out: "3" },
        { hl: 4, note: "`del b` removes a reference. The object lives on because `a` still points to it.", out: "refs: a" },
        { hl: 5, note: "The list now **contains itself**. That is a reference cycle: the count can never fall to zero by itself.", out: "refs: a, itself" },
        { hl: 6, note: "`del a` removes the name, but the list still refers to itself, so the **count is not zero**. Reference counting alone leaks it.", out: "unreachable, but still counted" },
        { hl: 7, note: "The **cycle collector** finds objects reachable only from each other and frees them.", out: "freed" },
      ],
    },
    tryIt: ["Step to line 6 and see why the object is still alive after `del a`.", "What would happen in a program that creates millions of such cycles with the collector disabled?"],
    idea: [
      "CPython frees an object **immediately** when its reference count reaches zero. That is why `with open(...)` and local variables are cleaned up promptly.",
      "Reference counting cannot free **cycles** (A refers to B, B refers to A). A **generational garbage collector** runs periodically to find and free unreachable cycles. You can control it with the `gc` module.",
      "Common leaks are **logical**, not cycles: an ever-growing global list, dict or cache, or a callback that keeps an object alive. Tools: `tracemalloc`, `objgraph`, `weakref` for references that should not keep objects alive, `__slots__` to shrink objects.",
    ],
    terms: [
      { t: "Reference count", d: "How many references point to an object. At zero it is freed." },
      { t: "Cycle", d: "Objects that refer to each other, so counts never reach zero." },
      { t: "weakref", d: "A reference that does not keep the object alive." },
      { t: "__slots__", d: "Declares fixed attributes, avoiding a per-instance dict to save memory." },
    ],
    defend: ["Use a bounded cache (`functools.lru_cache(maxsize=...)`), not an unbounded dict.", "Use generators for big data instead of lists.", "Use `weakref` for caches or observers that should not own objects.", "Profile with `tracemalloc` before guessing."],
    mistakes: ["An unbounded global list or dict that grows forever.", "A closure or callback holding a large object alive.", "Calling `gc.collect()` in a loop thinking it fixes leaks."],
    bad: { title: "A cache that never shrinks", lang: "python", src: `_cache = {}

def get_user(user_id):
    if user_id not in _cache:
        _cache[user_id] = load_user(user_id)   # grows forever
    return _cache[user_id]` },
    code: { title: "Bounded cache and a weak reference", lang: "python", src: `import weakref
from functools import lru_cache

@lru_cache(maxsize=1024)                 # evicts the oldest entries
def get_user(user_id):
    return load_user(user_id)

class Node:
    def __init__(self):
        self.children = []
        self._parent = None
    def set_parent(self, parent):
        self._parent = weakref.ref(parent)    # no cycle that keeps both alive` },
    interview: "“How does Python manage memory? What is the GIL's relation to reference counting?” Answer: reference counting frees most objects immediately, a generational GC cleans cycles, and the GIL exists partly because reference counts are not thread-safe without it.",
    quiz: { q: "Two objects refer only to each other and nothing else refers to them. What frees them in CPython?", options: ["Reference counting alone", "The cycle garbage collector", "Nothing, it is a permanent leak", "The operating system immediately"], answer: 1, why: "Their counts never reach zero because they point at each other. CPython's generational garbage collector detects such unreachable cycles and frees them." },
  },
];
