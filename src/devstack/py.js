/* Python lessons 01–05 */
export const PY = [
  {
    id: 'generators', n: 1, cat: 'python', icon: '🔁', title: 'Iterators & generators',
    tagline: 'Produce values one at a time instead of building a giant list in memory.',
    problem: 'You read a 20 GB log file and `readlines()` crashes the server with a MemoryError. Another script builds a list of 10 million squares just to sum them. How do you process data bigger than RAM?',
    why: [
      'Generators are how Python does **lazy evaluation**. They underpin `for` loops, file reading, `range`, `zip`, database cursors and pipeline-style code, so interviewers use them to test whether you understand Python beyond syntax.',
      'A generator holds **one item and a paused frame** instead of the whole collection: memory is O(1) instead of O(n), and the first result arrives immediately.',
    ],
    demo: {
      title: 'Watch a generator pause and resume at each yield',
      code: ['def countdown(n):', '    while n > 0:', '        yield n', '        n -= 1', '', 'g = countdown(3)', 'next(g)', 'next(g)', 'next(g)', 'next(g)'],
      frames: [
        { hl: 5, note: 'Calling `countdown(3)` runs **nothing yet**. Python only creates a generator object.', out: 'g = <generator object countdown>' },
        { hl: 6, note: '`next(g)` starts the body. It runs until the first `yield` and **pauses**, keeping `n` alive.', out: '3' },
        { hl: 7, note: 'The next `next()` resumes right after the yield, runs `n -= 1`, loops, and yields again.', out: '2' },
        { hl: 8, note: 'Same again. The generator remembers its local state between calls.', out: '1' },
        { hl: 9, note: 'The loop ends, the function returns, so Python raises **StopIteration**. A `for` loop catches it silently.', out: 'StopIteration' },
      ],
    },
    tryIt: ['Step to the end and note that no list ever existed.', 'Think: what would `list(countdown(10**9))` do?'],
    idea: [
      'An **iterable** has `__iter__`; an **iterator** also has `__next__` and raises `StopIteration` when finished. A **generator function** (any function with `yield`) returns an iterator for free.',
      '**Generator expressions** `(x*x for x in data)` are the lazy cousin of list comprehensions `[x*x for x in data]`. Generators are single-use: once exhausted they stay empty.',
      '`yield from` delegates to another generator, and `send()` turns a generator into a coroutine-like object (the ancestor of `async`).',
    ],
    terms: [
      { t: 'Iterable', d: 'Anything you can loop over: list, str, dict, file, generator.' },
      { t: 'Iterator', d: 'Object with `__next__`; remembers its position.' },
      { t: 'Lazy evaluation', d: 'Compute a value only when it is asked for.' },
      { t: 'itertools', d: 'Standard library of lazy building blocks: `islice`, `chain`, `groupby`, `tee`.' },
    ],
    defend: ['Stream big inputs: `for line in open(path)` reads one line at a time.', 'Use generator expressions inside `sum()`, `any()`, `max()`.', 'Chain small generators into pipelines (read → parse → filter → write).', 'Use `itertools.islice` to take the first N from an infinite generator.'],
    mistakes: ['Iterating a generator twice and getting nothing the second time.', 'Calling `list(gen)` on huge data and losing all the benefit.', 'Using `len()` on a generator (it has none).'],
    bad: { title: 'Loads everything into memory', lang: 'python', src: `def error_lines(path):
    lines = open(path).readlines()          # whole file in RAM
    return [l for l in lines if "ERROR" in l]

total = len(error_lines("app.log"))` },
    code: { title: 'Streams one line at a time', lang: 'python', src: `def error_lines(path):
    with open(path) as f:
        for line in f:                       # lazy, O(1) memory
            if "ERROR" in line:
                yield line

total = sum(1 for _ in error_lines("app.log"))` },
    interview: '“What is the difference between an iterator and a generator? When would a list comprehension be a bad idea?” Answer: a generator is an iterator written as a function with `yield`; use lazy versions for large or unbounded data, a list when you need random access, `len` or several passes.',
    quiz: { q: 'You call `g = (x*x for x in range(5))`, then `list(g)` twice. What does the second call return?', options: ['[0, 1, 4, 9, 16]', 'An empty list', 'It raises StopIteration', 'A new generator'], answer: 1, why: 'Generators are single-use. The first `list(g)` exhausts it, so the second call finds nothing left and returns `[]`.' },
  },
  {
    id: 'decorators', n: 2, cat: 'python', icon: '🎀', title: 'Decorators & closures',
    tagline: 'Wrap a function with extra behaviour (logging, caching, auth) without touching its body.',
    problem: 'Twenty endpoints each need timing, logging and a permission check. Copy-pasting the same five lines into every function makes the code noisy, and one forgotten copy becomes a security hole.',
    why: [
      'Django (`@login_required`, `@transaction.atomic`), FastAPI (`@app.get`) and pytest (`@pytest.fixture`) are all built on decorators. If you cannot read one, you cannot read the frameworks.',
      'They also test your grasp of **closures** and **first-class functions**, two ideas behind callbacks, partial application and middleware.',
    ],
    demo: {
      title: 'What `@timed` really does',
      code: ['def timed(fn):', '    def wrapper(*a, **kw):', '        t = now()', '        r = fn(*a, **kw)', '        print(now() - t)', '        return r', '    return wrapper', '', '@timed', 'def work(): ...', '', 'work()'],
      frames: [
        { hl: 8, note: '`@timed` above `def work` is just sugar for `work = timed(work)`.' },
        { hl: 0, note: '`timed` receives the **original** `work` and returns something new.', out: 'fn = original work' },
        { hl: 6, note: 'It returns `wrapper`. The name `work` now points to `wrapper`, which **closes over** `fn`.', out: 'work -> wrapper (remembers fn)' },
        { hl: 11, note: 'Calling `work()` really calls `wrapper()`.' },
        { hl: 3, note: 'The wrapper calls the **original** function in the middle, adding behaviour before and after.', out: 'original work runs' },
        { hl: 4, note: 'Extra behaviour runs, then the result passes through unchanged.', out: 'elapsed: 0.02s' },
      ],
    },
    tryIt: ['Notice that `fn` is remembered after `timed` has returned. That is a closure.', 'Where would `functools.wraps` fit in?'],
    idea: [
      'A **closure** is an inner function that remembers variables from the enclosing function even after it returned. A **decorator** is a function that takes a function and returns a (usually wrapped) function.',
      'Always add `@functools.wraps(fn)` inside the decorator so the wrapped function keeps its `__name__`, docstring and signature. Without it, debugging and frameworks that inspect names break.',
      'A decorator **with arguments** (`@retry(times=3)`) is a function returning a decorator, so three nested levels. Decorators can also be classes.',
    ],
    terms: [
      { t: 'Closure', d: 'Function plus the variables it captured from its birth scope.' },
      { t: 'functools.wraps', d: 'Copies name/doc/signature from the wrapped function onto the wrapper.' },
      { t: 'functools.lru_cache', d: 'Built-in decorator that memoises results by arguments.' },
      { t: 'Cross-cutting concern', d: 'Behaviour needed in many places: logging, auth, retries, metrics.' },
    ],
    defend: ['Use `@wraps(fn)` every time.', 'Accept `*args, **kwargs` so the decorator works on any signature.', 'Use `lru_cache` or `cache` for pure functions.', 'Keep decorators small and single-purpose; stack them in a readable order.'],
    mistakes: ['Forgetting `return wrapper`, so the decorated name becomes `None`.', 'Forgetting to return the wrapped function’s result.', 'Caching functions with side effects or unhashable arguments.'],
    bad: { title: 'Repeated boilerplate', lang: 'python', src: `def get_user(id):
    start = time.time()
    try:
        return db.fetch(id)
    finally:
        log.info("get_user %.3f", time.time() - start)

def get_order(id):
    start = time.time()      # copy-pasted again...
    ...` },
    code: { title: 'One reusable decorator', lang: 'python', src: `import functools, time

def timed(fn):
    @functools.wraps(fn)
    def wrapper(*args, **kwargs):
        start = time.perf_counter()
        try:
            return fn(*args, **kwargs)
        finally:
            log.info("%s %.3f", fn.__name__, time.perf_counter() - start)
    return wrapper

@timed
def get_user(id): return db.fetch(id)` },
    interview: '“Write a decorator that retries a function 3 times.” Expect the three-level pattern (outer takes `times`, middle takes `fn`, inner is the wrapper), plus `functools.wraps` and a note on only retrying idempotent calls.',
    quiz: { q: 'What does `@timed` above `def work()` actually do?', options: ['Runs `work` once at import time', 'Replaces the name `work` with `timed(work)`', 'Makes `work` a class method', 'Copies `work` into a new module'], answer: 1, why: 'The decorator syntax is shorthand for `work = timed(work)`; the wrapper returned by `timed` now lives under the old name.' },
  },
  {
    id: 'gil-concurrency', n: 3, cat: 'python', icon: '🔒', title: 'The GIL: threads vs processes',
    tagline: 'Why Python threads do not speed up CPU work, and what to use instead.',
    problem: 'You add 8 threads to a number-crunching function and it runs **no faster**, maybe slower. Yet the same trick makes a web scraper 8x faster. What is going on?',
    why: [
      'CPython has a **Global Interpreter Lock (GIL)**: only one thread runs Python bytecode at a time. It protects the interpreter’s memory management, but it shapes every concurrency decision you make in Python.',
      'Picking the wrong model wastes cores or adds complexity for nothing. “Threads vs processes vs asyncio” is one of the most common Python interview questions.',
    ],
    demo: {
      title: 'Two CPU-bound threads sharing one GIL',
      code: ['def crunch():', '    total = 0', '    for i in range(10**8):', '        total += i', '', 't1 = Thread(target=crunch)', 't2 = Thread(target=crunch)', 't1.start(); t2.start()'],
      frames: [
        { hl: 7, note: 'Both threads start. The OS could run them on **two cores**.', out: 'T1: ready   T2: ready' },
        { hl: 2, note: 'T1 grabs the **GIL** and runs bytecode. T2 is runnable but must wait.', out: 'T1: RUNNING (holds GIL)   T2: waiting' },
        { hl: 3, note: 'Every few milliseconds the interpreter forces a switch; T2 gets the lock and T1 waits.', out: 'T1: waiting   T2: RUNNING (holds GIL)' },
        { hl: 3, note: 'Net effect: one core busy, plus switching overhead. **Total time is about the same or worse.**', out: 'speedup ≈ 1.0x' },
        { hl: 5, note: 'Fix for CPU work: **multiprocessing**. Each process has its own interpreter and GIL, so they use separate cores.', out: 'P1 on core 1   P2 on core 2   speedup ≈ 2x' },
        { hl: 5, note: 'For I/O work (network, disk) a thread **releases the GIL while waiting**, so threads or asyncio do help.', out: 'I/O-bound: threads ≈ Nx faster' },
      ],
    },
    tryIt: ['Find the step where CPU-bound threads gain nothing.', 'Then find why I/O-bound threads still win.'],
    idea: [
      '**CPU-bound** work (parsing, maths, image processing) needs `multiprocessing` or `concurrent.futures.ProcessPoolExecutor`, or native extensions (NumPy releases the GIL).',
      '**I/O-bound** work (HTTP calls, DB queries, files) can use `ThreadPoolExecutor` or `asyncio`, because the GIL is released while waiting on the OS.',
      'Python 3.13 added an experimental free-threaded build with no GIL. It is opt-in and the ecosystem is still catching up, so production code today still plans around the GIL.',
    ],
    terms: [
      { t: 'GIL', d: 'A mutex that lets only one thread execute Python bytecode at a time.' },
      { t: 'CPU-bound', d: 'Limited by processor speed.' },
      { t: 'I/O-bound', d: 'Limited by waiting for network or disk.' },
      { t: 'ProcessPoolExecutor', d: 'Pool of worker processes; arguments and results are pickled between them.' },
    ],
    defend: ['Classify the workload first: CPU or I/O?', 'CPU: process pool, NumPy/vectorise, or push to a task queue.', 'I/O: asyncio for thousands of connections, threads for blocking libraries.', 'Measure before and after; do not assume a speedup.'],
    mistakes: ['Using threads for CPU-heavy loops.', 'Spawning processes for tiny tasks, where pickling costs more than the work.', 'Sharing mutable state across threads without locks (the GIL does not make `x += 1` atomic).'],
    bad: { title: 'Threads for CPU work: no gain', lang: 'python', src: `from concurrent.futures import ThreadPoolExecutor

with ThreadPoolExecutor(8) as pool:
    results = list(pool.map(heavy_math, chunks))   # still one core` },
    code: { title: 'Processes for CPU work', lang: 'python', src: `from concurrent.futures import ProcessPoolExecutor

if __name__ == "__main__":
    with ProcessPoolExecutor() as pool:            # one worker per core
        results = list(pool.map(heavy_math, chunks))` },
    interview: '“How do you speed up Python?” First profile. Then: I/O-bound goes to asyncio or threads, CPU-bound goes to multiprocessing, NumPy or a faster language for the hot path. Mention that the GIL is per process.',
    quiz: { q: 'Which workload benefits most from `ThreadPoolExecutor` in standard CPython?', options: ['Matrix multiplication in pure Python', 'Downloading 200 web pages', 'Computing SHA hashes in a loop', 'Sorting a huge list'], answer: 1, why: 'Downloads spend most time waiting on the network, and a waiting thread releases the GIL, so other threads make progress. The other tasks are CPU-bound.' },
  },
  {
    id: 'asyncio', n: 4, cat: 'python', icon: '⚡', title: 'asyncio & the event loop',
    tagline: 'One thread, thousands of concurrent waits, as long as nothing blocks the loop.',
    problem: 'Your service calls three slow APIs one after another: 3 x 1s = 3s per request. With 1,000 users you would need 1,000 threads. And one stray `time.sleep(5)` freezes every request at once.',
    why: [
      '`asyncio` is the foundation of FastAPI, aiohttp, async SQLAlchemy and modern Django (ASGI). Its mental model (cooperative multitasking) is different from threads, and the bugs are different too.',
      'The key rule, **never block the event loop**, is the number one cause of “my async app is slow” incidents.',
    ],
    demo: {
      title: 'Sequential vs gather: three 1-second calls',
      code: ['async def fetch(n):', '    await asyncio.sleep(1)   # stands in for an API call', '    return n', '', 'async def main():', '    a = await fetch(1)', '    b = await fetch(2)', '    c = await fetch(3)', '', '# vs', 'async def main2():', '    return await asyncio.gather(fetch(1), fetch(2), fetch(3))'],
      frames: [
        { hl: 5, note: 'Awaiting one call at a time: `fetch(1)` suspends `main`, the loop idles for 1s.', out: 't = 1s' },
        { hl: 6, note: 'Then `fetch(2)`. Still waiting on one thing at a time.', out: 't = 2s' },
        { hl: 7, note: 'Then `fetch(3)`. **Total about 3s**, because we serialised independent work.', out: 't = 3s' },
        { hl: 11, note: '`gather` schedules all three coroutines as tasks. Each hits `await sleep` and **yields control**, so the loop starts the next one.', out: 'fetch1, fetch2, fetch3 all waiting' },
        { hl: 11, note: 'All three timers run in parallel. **Total about 1s.** One thread did it, because waiting costs nothing.', out: 't = 1s  results [1, 2, 3]' },
        { hl: 1, note: 'Danger: replace `await asyncio.sleep(1)` with `time.sleep(1)` and the loop is **frozen**. Nothing else can run.', out: 'BLOCKED: every request stalls' },
      ],
    },
    tryIt: ['Compare the “t =” values between sequential and gather.', 'Read the last step: why does one blocking call hurt everyone?'],
    idea: [
      '`async def` creates a **coroutine**. `await` marks a point where it may pause so the **event loop** can run something else. Nothing runs concurrently inside one coroutine, but many coroutines interleave on one thread.',
      '`asyncio.gather()` and `asyncio.TaskGroup` (3.11+) run coroutines concurrently. Use `asyncio.to_thread()` or `run_in_executor` to push unavoidable blocking calls to a thread, and `asyncio.Semaphore` to cap concurrency.',
      'Async helps **I/O-bound** work. It does nothing for CPU-bound work, since there is still one thread under the GIL.',
    ],
    terms: [
      { t: 'Coroutine', d: 'A function defined with `async def`; calling it returns an awaitable.' },
      { t: 'Event loop', d: 'The scheduler that runs ready tasks and resumes them when I/O completes.' },
      { t: 'Task', d: 'A coroutine wrapped so the loop runs it concurrently.' },
      { t: 'Cooperative multitasking', d: 'Tasks switch only at `await`, not preemptively.' },
    ],
    defend: ['Use async libraries (httpx, asyncpg, aioredis) inside async code.', 'Run independent calls with `gather` or `TaskGroup`.', 'Wrap blocking code in `asyncio.to_thread`.', 'Add timeouts (`asyncio.timeout`) and limit concurrency with a semaphore.'],
    mistakes: ['Calling `requests.get` or `time.sleep` inside `async def`.', 'Forgetting `await`, so you get a coroutine object and a “never awaited” warning.', 'Starting unbounded numbers of tasks and overwhelming a downstream service.'],
    bad: { title: 'Blocks the loop and runs serially', lang: 'python', src: `import requests

async def handler():
    a = requests.get(URL_A).json()   # blocking: freezes the loop
    b = requests.get(URL_B).json()
    return a, b` },
    code: { title: 'Non-blocking and concurrent', lang: 'python', src: `import asyncio, httpx

async def handler():
    async with httpx.AsyncClient(timeout=5) as client:
        ra, rb = await asyncio.gather(client.get(URL_A), client.get(URL_B))
    return ra.json(), rb.json()` },
    interview: '“Why is my async endpoint slow under load?” Look for blocking calls (sync DB driver, `requests`, CPU work) on the loop. Fix with async drivers, `to_thread`, or a process/worker pool. Explain `await` as a yield point.',
    quiz: { q: 'Inside an `async def` handler you call `time.sleep(2)`. What happens?', options: ['Only that request waits 2 seconds', 'The whole event loop stalls for 2 seconds', 'Python raises a SyntaxError', 'The sleep runs in a background thread automatically'], answer: 1, why: '`time.sleep` blocks the single thread running the loop, so every other coroutine is frozen. Use `await asyncio.sleep(2)` instead.' },
  },
  {
    id: 'python-pitfalls', n: 5, cat: 'python', icon: '🪤', title: 'Mutable defaults & other classic traps',
    tagline: 'Shared defaults, late-binding closures, and `is` vs `==`: the bugs that look impossible.',
    problem: 'You write `def add(item, bucket=[])`. The first call returns `[1]`. The second call, with no bucket argument, returns `[1, 2]`. Two users’ carts are now merged.',
    why: [
      'These traps appear in code reviews and interviews because they reveal whether you know how Python **binds names to objects**, not just what the syntax does.',
      'In web services they become real incidents: data from one request leaking into the next is a security and correctness bug.',
    ],
    demo: {
      title: 'The shared default list',
      code: ['def add(item, bucket=[]):', '    bucket.append(item)', '    return bucket', '', 'add(1)', 'add(2)', 'add(3, [])'],
      frames: [
        { hl: 0, note: 'Default values are evaluated **once, when `def` runs**, not on each call. That single list lives on the function object.', out: 'add.__defaults__ = ([],)' },
        { hl: 4, note: 'First call without a bucket uses the shared list.', out: '[1]' },
        { hl: 5, note: 'Second call uses the **same** list, which already contains 1.', out: '[1, 2]   <- surprise' },
        { hl: 6, note: 'Passing your own list works fine, which is why the bug hides.', out: '[3]' },
        { hl: 0, note: 'Fix: default to `None` and create a fresh list inside the function.', out: 'def add(item, bucket=None):\n    if bucket is None: bucket = []' },
      ],
    },
    tryIt: ['Spot the line where the list is created once.', 'Why does `add(3, [])` hide the bug in tests?'],
    idea: [
      'Names are **labels attached to objects**. Assignment never copies. `b = a` makes two names for one list; `copy.copy` makes a shallow copy (nested objects still shared), `copy.deepcopy` copies everything.',
      '**Late binding**: closures capture the *variable*, not its value, so `[lambda: i for i in range(3)]` all return 2. Bind with a default arg (`lambda i=i: i`) or `functools.partial`.',
      '`==` compares values; `is` compares identity. Use `is` only for `None`, `True`, `False`. Small ints and interned strings can make `is` appear to work by accident.',
    ],
    terms: [
      { t: 'Mutable', d: 'Can change in place: list, dict, set, most objects.' },
      { t: 'Immutable', d: 'Cannot change: int, str, tuple, frozenset, bytes.' },
      { t: 'Shallow copy', d: 'New outer container, same inner objects.' },
      { t: 'Late binding', d: 'Closure looks the variable up when called, not when defined.' },
    ],
    defend: ['Use `None` as the default for any mutable parameter.', 'Use `dataclasses.field(default_factory=list)` for class fields.', 'Compare with `==`; check `is None` for None.', 'Use `deepcopy` (or rebuild) when nested data must be independent.'],
    mistakes: ['Class-level `items = []` shared by all instances.', 'Thinking `list2 = list1` copies the list.', 'Using `is` to compare strings or numbers.'],
    bad: { title: 'State leaks between calls', lang: 'python', src: `def add_to_cart(item, cart=[]):
    cart.append(item)
    return cart

@dataclass
class User:
    roles: list = []          # raises ValueError in dataclasses; bug in plain classes` },
    code: { title: 'Fresh object each time', lang: 'python', src: `def add_to_cart(item, cart=None):
    if cart is None:
        cart = []
    cart.append(item)
    return cart

@dataclass
class User:
    roles: list[str] = field(default_factory=list)` },
    interview: '“What does this print?” questions on mutable defaults and `[lambda: i ...]` are standard. State the rule (defaults evaluated once, closures bind late) and the `None`-default fix.',
    quiz: { q: 'Why does `def f(x, acc=[])` keep growing `acc` across calls?', options: ['Lists are global variables', 'The default list is created once at function definition', 'Python caches function results', 'Append always copies the list'], answer: 1, why: 'Default argument values are evaluated once when `def` executes, so every call that omits the argument shares that one list object.' },
  },
];
