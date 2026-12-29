/* Real-time questions, fifth batch: Python. */
export const PY5 = [
  {
    id: 'py-shared-default', icon: '🛒', short: 'Customers see each other’s cart',
    q: 'Your Python service has def add_to_cart(item, cart=[]). Some customers suddenly find other people’s products in their cart. Explain what happens.',
    testing: 'Whether you know **when** Python evaluates a default value. It is a small rule with an expensive effect.',
    say: "Python creates the default value once, when the function is defined, and not at each call. So all calls without a cart share the same list. The first customer puts a book in, and the second finds it there. It looks random, because it only happens when nobody passes a cart, and each server process has its own shared list. The fix is `cart=None` and creating a new list inside the function. The same mistake exists with class attributes and with global variables that collect data from requests. So I turn on the lint rule for it, because in a review it is easy to miss. And as other customers’ data was visible, I report it as a data protection incident.",
    plain: 'A restaurant sets out *one* bowl for guests who have not brought their own. The first guest puts nuts in it. The second also has no bowl, gets the same one, and is surprised by the nuts. Each guest should get a fresh bowl.',
    deep: [
      { t: 'When is it evaluated?', d: '`def` is a statement that runs once. The defaults are saved in `add_to_cart.__defaults__`, and you can watch the list grow there.' },
      { t: 'It is not only about lists', d: 'Dictionaries, sets and objects behave the same. `def log(msg, when=datetime.now())` is another version: the time is frozen at the start of the program.' },
      { t: 'When it is harmless', d: 'Numbers, strings, tuples and `None` cannot be changed, so sharing them does no harm.' },
      { t: 'The relatives', d: '`class Cart: items = []` shares one list between all objects. `@dataclass` refuses that and wants `field(default_factory=list)`. Pydantic copies such defaults for you.' },
    ],
    code: { title: 'The bug and the fix', lang: 'python', src: `def add_broken(item, cart=[]):      # one list for all calls
    cart.append(item)
    return cart

print(add_broken('book'))           # ['book']
print(add_broken('pen'))            # ['book', 'pen']  <- another customer


def add(item, cart=None):
    cart = [] if cart is None else cart   # not "cart or []": an empty list is a valid cart
    cart.append(item)
    return cart

print(add('book'))                  # ['book']
print(add('pen'))                   # ['pen']


from dataclasses import dataclass, field

@dataclass
class Cart:
    items: list[str] = field(default_factory=list)   # a new list for each cart` },
    weak: '“Probably a cache problem, I restart the service.” After the restart the list is empty, and the bug seems fixed until the next day.',
    strong: 'You know that the default is created **once, at definition**, find its relatives, and see the data protection problem.',
    follow: [
      { q: 'Why not write cart = cart or []?', a: 'If the caller passes an empty list of their own, `or` replaces it with a new one. I would then add to a different list from the one they are holding. With `is None`, I only react to “nothing was passed”.' },
      { q: 'Which tool finds this automatically?', a: 'Ruff with rule B006, from flake8-bugbear, or Pylint with `dangerous-default-value`. I put it into CI, so that nobody has to look for it in a review.' },
    ],
  },
  {
    id: 'py-threads-not-faster', icon: '🧵', short: '8 threads, not a bit faster',
    q: 'A script calculates hashes for a million records. You add 8 threads, and it takes just as long. Why, and what would help?',
    testing: 'Whether you can explain the **GIL** precisely, and also know what has changed recently.',
    say: "In normal CPython there is the GIL, a lock that lets only one thread run Python code at a time. For calculations, eight threads just take turns, and the switching costs a little extra. For waiting, it is different: while a thread waits for the network or a disk, it releases the lock. So threads are good for a thousand downloads and useless for calculations in pure Python. Here I would use processes, for example `ProcessPoolExecutor`, because each has its own interpreter. Or I move the calculation to a library that works in C and releases the lock, such as NumPy. And since Python 3.14, the version without a GIL is officially supported, but you have to choose it, and not all packages are ready.",
    plain: 'Eight cooks share *one* knife. When cutting, seven of them stand around. While something is in the oven, others can use the knife, so then many cooks do help. For cutting, you need eight kitchens, each with its own knife.',
    deep: [
      { t: 'Waiting or calculating', d: 'This one question decides everything. Waiting: threads or asyncio. Calculating: processes or a C library.' },
      { t: 'The price of processes', d: 'Arguments and results are copied with pickle, and starting takes time. With tiny tasks, that costs more than the calculation. So send blocks, with `chunksize`.' },
      { t: 'A surprise with hashing', d: '`hashlib` releases the GIL for inputs larger than about 2 KB. For large files, threads do help. For a million short strings, they do not. So measure, and do not believe in rules of thumb.' },
      { t: 'Without the GIL', d: 'The “free-threaded” build has been officially supported since 3.14, but is not the default. A single thread runs somewhat slower, and code that relied on the GIL by accident now needs real locks.' },
      { t: 'The GIL does not protect your data', d: '`counter += 1` is several steps. Between them, another thread can run. You need a `Lock` even with the GIL.' },
    ],
    table: { head: ['Work', 'Use', 'Why'], rows: [
      ['1,000 HTTP requests', '`asyncio` or threads', 'It is almost only waiting'],
      ['Calculations in pure Python', 'Processes', 'Each has its own GIL'],
      ['Calculations with arrays', 'NumPy, Polars', 'Works in C, often on several cores'],
      ['Lots of both', 'Processes with asyncio inside', 'Use the cores and the waiting time'],
    ] },
    code: { title: 'Processes, with blocks', lang: 'python', src: `import hashlib
import os
from concurrent.futures import ProcessPoolExecutor


def fingerprint(record: str) -> str:
    digest = record.encode()
    for _ in range(1_000):                    # real work for the CPU
        digest = hashlib.sha256(digest).digest()
    return digest.hex()


def main() -> None:
    records = [f'customer-{i}' for i in range(20_000)]
    with ProcessPoolExecutor(max_workers=os.cpu_count()) as pool:
        # chunksize: send 500 at a time, or copying costs more than the work
        result = list(pool.map(fingerprint, records, chunksize=500))
    print(len(result), result[0][:12])


if __name__ == '__main__':                    # needed: child processes import this file
    main()` },
    weak: '“Python is slow, I would rewrite it in Go.” Perhaps later. First, a change of four lines uses all your cores.',
    strong: 'You ask **“waiting or calculating?”**, explain the GIL correctly, and know the state of free threading.',
    follow: [
      { q: 'And if the 20 GB of data do not fit into every process?', a: 'I do not pass the data but a description: file name and range. Each process reads its own part. For arrays there is `shared_memory` or a memory-mapped file, so that all of them see the same data without copying.' },
      { q: 'How does a web server such as Gunicorn use several cores?', a: 'With several worker processes, each with its own GIL. That is why nothing in memory is shared between them, and why each worker needs its own memory and its own database connections.' },
    ],
  },
  {
    id: 'py-async-blocked', icon: '🧊', short: 'FastAPI freezes with one slow call',
    q: 'You changed your FastAPI endpoints to async def to make them faster. Now all requests hang as soon as one partner is slow. What went wrong?',
    testing: 'Whether you understand that async is **cooperation**: one selfish function stops everybody.',
    say: "With `async def`, all requests share one event loop in one thread. This works only if everyone gives back control while waiting, with `await`. Inside the endpoint there is probably something like `requests.get` or a normal database driver. That does not know anything about the loop. It blocks the thread, and nobody else gets a turn, not even the health check. The funny thing is that with a normal `def` it worked, as FastAPI runs those in a thread pool. So I have three ways: use an async library such as `httpx`, or go back to `def`, or wrap the blocking call in `asyncio.to_thread`. And every external call gets a timeout, so that a slow partner cannot hold on to us for ever.",
    plain: 'One waiter serves ten tables, because they do not stand still while the kitchen is cooking. Now they go to the kitchen, stand at the stove and stare into the pot until the soup is ready. The kitchen is not slower than before. The waiter has just stopped walking around.',
    deep: [
      { t: 'def or async def in FastAPI', d: '`def`: runs in a thread pool, may block. `async def`: runs directly in the event loop, may **never** block. If in doubt, `def` is the safe choice.' },
      { t: 'The typical culprits', d: '`requests`, `time.sleep`, `psycopg2`, `boto3`, reading large files, and CPU work such as creating an image or hashing a password.' },
      { t: 'Finding it', d: 'Start with `PYTHONASYNCIODEBUG=1`, and asyncio reports every step that takes longer than 100 ms. `py-spy dump` shows in production where the process is stuck right now.' },
      { t: 'The thread pool has a limit too', d: 'It has 40 threads by default. If 40 `def` requests wait for the slow partner, number 41 waits as well. That is why the timeout matters in both cases.' },
    ],
    code: { title: 'Blocking, and three ways out', lang: 'python', src: `import asyncio

import httpx
import requests
from fastapi import FastAPI, HTTPException

app = FastAPI()
PRICE_URL = 'https://partner.example/price'
client = httpx.AsyncClient(timeout=httpx.Timeout(2.0))   # one client, reused


@app.get('/broken')
async def broken():
    return requests.get(PRICE_URL, timeout=2).json()     # stops ALL requests for up to 2 s


@app.get('/a')                                           # 1. an async library
async def with_httpx():
    try:
        res = await client.get(PRICE_URL)
        res.raise_for_status()
        return res.json()
    except httpx.HTTPError as exc:
        raise HTTPException(503, 'Price is not available at the moment') from exc


@app.get('/b')                                           # 2. plain def: runs in a thread
def with_threadpool():
    return requests.get(PRICE_URL, timeout=2).json()


@app.get('/c')                                           # 3. wrap the blocking part
async def wrapped():
    res = await asyncio.to_thread(requests.get, PRICE_URL, timeout=2)
    return res.json()` },
    weak: '“async is always faster.” It does not make any single request faster. It only lets many of them wait at once, if everybody plays along.',
    strong: 'You find the **blocking call**, know the difference between `def` and `async def`, and set timeouts.',
    follow: [
      { q: 'An endpoint is async and creates a PDF, which takes 3 seconds of CPU. Does to_thread help?', a: 'Only partly. The loop gets turns again, but because of the GIL, they fight over the same core. For CPU work I use a process pool, or a queue with Celery if it takes longer.' },
      { q: 'How do you call three partners at the same time?', a: 'With `asyncio.gather`, or better with a `TaskGroup`: if one fails, the others are cancelled and nothing keeps running unnoticed. For optional parts I use `gather(..., return_exceptions=True)` and handle each result separately.' },
    ],
  },
  {
    id: 'py-big-file-memory', icon: '🐘', short: 'A 10 GB file kills the job',
    q: 'A nightly job reads a CSV with pandas and sums up sales. The file has grown to 10 GB, and the job is now killed without an error message. What do you do?',
    testing: 'Whether you think in **streams**, and recognise what a missing error message means.',
    say: "No error message means it was not Python that ended the job, but the operating system, because memory ran out. In Kubernetes you would see exit code 137. `pd.read_csv` loads the whole file, and in memory it often needs several times its size on disk. A bigger machine works until the file has 20 GB. But for a sum per product I do not need all rows at once. I read row by row or in blocks, and keep only the running totals. Then memory stays the same, no matter how large the file gets. If it should also be fast, I use DuckDB or Polars, which read CSV in pieces and on several cores. And I ask whether the database could calculate it before anyone creates a CSV.",
    plain: 'You want to know how much coal is in a train. You do not have to unload the whole train into your garden. You stand at the track, note the weight of each wagon as it passes, and in the end you have one number. The length of the train does not matter.',
    deep: [
      { t: 'Generators', d: 'With `yield`, a function gives out one element at a time. A chain of them works like a conveyor belt, and only one row is in memory.' },
      { t: 'What really needs everything', d: 'Sorting, exact medians and joins between two large files. DuckDB writes temporary data to disk for that. By hand, you would have to do it yourself.' },
      { t: 'Reducing in pandas', d: 'Only the needed columns with `usecols`, `category` for repeated text, `float32` where it is enough. That often saves 80%, but does not change the principle.' },
      { t: 'Survive a crash', d: 'The job runs for an hour and dies at the end? Write intermediate results and remember the position. Write the result to a temporary file and rename it at the end, so that nobody reads half a file.' },
    ],
    code: { title: 'Constant memory, no matter how large', lang: 'python', src: `import csv
from collections import defaultdict
from collections.abc import Iterator
from decimal import Decimal


def read_sales(path: str) -> Iterator[tuple[str, Decimal]]:
    with open(path, newline='', encoding='utf-8') as f:
        for row in csv.DictReader(f):            # one row at a time
            yield row['product'], Decimal(row['amount'])


def totals(path: str) -> dict[str, Decimal]:
    result: dict[str, Decimal] = defaultdict(Decimal)
    for product, amount in read_sales(path):
        result[product] += amount                # only the totals stay in memory
    return dict(result)


# The same with DuckDB: several cores, and it uses the disk if it has to
# duckdb.sql("SELECT product, sum(amount) FROM 'sales.csv' GROUP BY product")` },
    weak: '“I give the job 64 GB of memory.” That is one configuration line, and next year you are here again.',
    strong: 'You recognise the silent end as **out of memory**, and ask which data you need *at the same time*.',
    follow: [
      { q: 'How do you find out what uses the memory?', a: '`tracemalloc` compares two snapshots and names the lines that allocated the most. For NumPy and pandas, whose memory is in C, I use `memray`. In production, a curve of the process’s memory is often enough: a jump or a steady rise.' },
      { q: 'One row in the middle of the file is broken. What then?', a: 'I do not want to lose the whole night because of one row, and I do not want to skip it silently either. I write bad rows to a separate file with their line number, and stop if more than, say, 1% are bad. Then probably the format has changed.' },
    ],
  },
  {
    id: 'py-worker-memory-cache', icon: '👻', short: 'The value is there, then it is gone',
    q: 'You store a login code in a global dictionary. Locally, it works. In production, about three out of four logins fail with “code unknown”. Why?',
    testing: 'Whether you know **how Python web servers run**: as several processes that share nothing.',
    say: "In production, Gunicorn or Uvicorn starts several worker processes, for example four. Each has its own memory and therefore its own dictionary. The code is saved by worker one, and the next request goes to any of the four. So the chance is one in four that it finds the right one, and that fits the numbers exactly. Locally I have only one worker. The fix is to put this into something shared: Redis with an expiry time, or the database. As a rule: a global variable is fine for constants or a cache that may be lost. It is never fine for something a user needs in the next request. Otherwise every deployment also deletes it.",
    plain: 'Four receptionists, each with their own notepad. You give your name to the first one. An hour later the third one is there and has never heard of you. They need one shared book, not four better notepads.',
    deep: [
      { t: 'The numbers are the clue', d: '75% failures with 4 workers. With 2 workers it would be 50%. If an error rate looks like a simple fraction, think of workers or servers.' },
      { t: 'What else is affected', d: 'Counters for rate limits (each worker counts for itself), `functools.lru_cache` (four different states), lists of WebSocket connections, and schedulers that then run four times.' },
      { t: 'Sticky sessions are not a solution', d: 'They only hide it. After a restart or when scaling, the data is still gone. And between workers on one machine, they do not help at all.' },
      { t: 'Do it safely as well', d: 'A login code needs an expiry, a limit on attempts, and must work only once. Reading and deleting have to be **one** step, or two requests at the same time both succeed.' },
    ],
    code: { title: 'Shared, expiring, used once', lang: 'python', src: `import hashlib
import hmac
import secrets

import redis

r = redis.Redis(decode_responses=True)
MAX_TRIES = 5


def _hash(email: str, code: str) -> str:
    return hashlib.sha256(f'{email}:{code}'.encode()).hexdigest()


def create_code(email: str) -> str:
    code = f'{secrets.randbelow(1_000_000):06d}'          # not random.randint
    pipe = r.pipeline()
    pipe.set(f'login:{email}', _hash(email, code), ex=300)
    pipe.delete(f'login-tries:{email}')
    pipe.execute()
    return code                                           # goes out by email


def check_code(email: str, code: str) -> bool:
    tries = r.incr(f'login-tries:{email}')
    r.expire(f'login-tries:{email}', 300)
    if tries > MAX_TRIES:
        return False
    saved = r.get(f'login:{email}')
    if saved is None or not hmac.compare_digest(saved, _hash(email, code)):
        return False
    return r.delete(f'login:{email}') == 1                # only one request can delete it` },
    weak: '“I start only one worker.” It works until the next restart, and you use one core out of eight.',
    strong: 'You derive the reason **from the 75%**, and sort out which data may live in a process at all.',
    follow: [
      { q: 'When is a cache in the process still a good idea?', a: 'For things that rarely change and may be a little old: currencies, feature flags, public keys. It is faster than Redis. I give it a short lifetime and accept that workers may have different values for a minute.' },
      { q: 'Gunicorn has the option --preload. Do the workers then share memory?', a: 'Only what was loaded before the split, and only for reading. As soon as a worker writes to it, it gets its own copy. So it saves memory for a large model, but it is not a way of exchanging data.' },
    ],
  },
  {
    id: 'py-swallowed-exception', icon: '🙈', short: 'The job is “successful”, the data is missing',
    q: 'For three weeks, an import job has reported success every night. Now you notice that 12% of the orders are missing. In the code you find except: pass. How do you clean this up?',
    testing: 'Whether you treat errors as **information**, and know when a program should rather stop.',
    say: "The code has thrown away every error for three weeks. First I find out the damage: which orders are missing, and can I load them again from the source? Then I repair the handling. I catch only errors that I expect and can do something about, for example a missing field in one row. I write that down with the order number and go on. Everything else may stop the job, since an unknown error is better loud than silent. At the end, the job compares numbers: 10,000 read, 9,990 saved, 10 rejected. If too many are rejected, it ends with an error code so that the monitoring notices. “Ran through” and “was right” are two different things.",
    plain: 'The warning light in your car annoyed you, so you put tape over it. The trip was “without problems” for three weeks. The engine sees it differently. Take off the tape, read the light, and decide each time: keep driving or stop?',
    deep: [
      { t: 'What except: catches', d: 'Everything, even `KeyboardInterrupt` and `SystemExit`, and also your own typing mistakes such as a `NameError`. `except Exception` is a little better, but still too wide for a single row.' },
      { t: 'A small try block', d: 'Only the one line that may fail. If 30 lines are inside, you no longer know which one it was, and you catch errors you never thought of.' },
      { t: 'Do not lose the reason', d: '`raise ImportFailed(...) from exc` keeps the original error. `logger.exception(...)` also writes the traceback. `print(e)` often shows only `KeyError: \'id\'` without a place.' },
      { t: 'Numbers instead of “OK”', d: 'Read, saved, rejected, and the sum of the amounts on both sides. This check would have found the gap on the first night.' },
    ],
    code: { title: 'Expected errors per row, the rest stops the job', lang: 'python', src: `import logging
from decimal import Decimal, InvalidOperation

log = logging.getLogger('import')
MAX_REJECTED = 0.01                       # 1%


class ImportFailed(Exception):
    pass


def parse(row: dict) -> dict:
    return {'id': row['id'], 'amount': Decimal(row['amount'])}


def run(rows: list[dict], save) -> dict:
    saved = rejected = 0
    for number, row in enumerate(rows, start=1):
        try:
            order = parse(row)            # only this line may fail in an expected way
        except (KeyError, InvalidOperation) as exc:
            rejected += 1
            log.warning('row %d rejected: %r', number, exc)
            continue
        save(order)                       # database down? Then the job should stop
        saved += 1

    result = {'read': len(rows), 'saved': saved, 'rejected': rejected}
    log.info('import finished: %s', result)
    if rejected > len(rows) * MAX_REJECTED:
        raise ImportFailed(f'too many bad rows: {result}')   # exit code is not 0
    return result` },
    weak: '“I replace pass with print(e).” Nobody reads the output of a job at night, and it still reports success.',
    strong: 'You repair the **data first**, catch narrowly, and let the job check its own result.',
    follow: [
      { q: 'If the job stops in the middle, are half the orders saved?', a: 'Either I save everything in one transaction, or each order with a unique key and `ON CONFLICT DO NOTHING`. Then I can simply start the job again. For large imports I prefer the second.' },
      { q: 'How do you find other places like this in the project?', a: 'Ruff reports `except:` with E722, `except Exception` with BLE001, and a silent `pass` with S110. I have them listed, look at the critical ones first, and turn on the rules for new code immediately.' },
    ],
  },
  {
    id: 'py-slow-script', icon: '🐢', short: 'From 3 hours to 3 minutes',
    q: 'A script compares 200,000 new customers with 2 million existing ones and takes 3 hours. How do you make it fast, and in which order do you proceed?',
    testing: 'Whether you **measure first**, and know that the right data structure beats every other trick.',
    say: "I do not guess. I run a profiler over a smaller part of the data. With comparisons like this, I expect to see `if email in existing`, where `existing` is a list. For each new customer, Python goes through up to 2 million entries. That is 400 billion comparisons in the worst case. If I turn the list into a set, each lookup takes the same tiny time, no matter how big it is. That is one line, and hours become seconds. If the profiler shows something else, for example one database query per row, I load them in blocks or leave the comparison to the database with a join. Only when all this is done do I think about several processes or another language.",
    plain: 'You look for 200,000 names in a pile of 2 million loose sheets, and go through the whole pile for each one. Reading faster helps a bit. Sorting the sheets into a cabinet by letter once helps a thousandfold.',
    deep: [
      { t: 'Measuring', d: '`python -m cProfile -s cumtime script.py` shows the functions with the most time. `py-spy top --pid` looks into a running process, without changing it.' },
      { t: 'The typical traps', d: '`x in list` in a loop, `df.iterrows()`, a query per row, `+=` on DataFrames in a loop (copies everything each time), and compiling the same regular expression again and again.' },
      { t: 'The order', d: 'First the algorithm and data structure (factor 100 to 10,000). Then fewer round trips (10 to 100). Then vectorised calculation (10 to 100). Several cores come last (at most 8 with 8 cores).' },
      { t: 'The price of a set', d: '2 million email addresses need a few hundred megabytes. That is fine here. With 2 billion, the join belongs in the database.' },
      { t: 'Correct before fast', d: 'Compare the results of old and new on the same data. And normalise first: `Asha@X.com ` and `asha@x.com` are the same person.' },
    ],
    code: { title: 'One line makes the difference', lang: 'python', src: `import time


def norm(email: str) -> str:
    return email.strip().lower()


def find_new_slow(new, existing):               # existing is a list
    return [e for e in new if e not in existing]     # reads the list again each time


def find_new(new, existing):
    known = {norm(e) for e in existing}          # built once
    return [e for e in new if norm(e) not in known]  # each lookup takes the same time


existing = [f'user{i}@example.com' for i in range(20_000)]
new = [f'user{i}@example.com' for i in range(19_000, 21_000)]

for fn in (find_new_slow, find_new):
    start = time.perf_counter()
    count = len(fn(new, existing))
    print(f'{fn.__name__}: {count} new in {time.perf_counter() - start:.3f} s')` },
    weak: '“I use multiprocessing with 8 cores.” 3 hours become 25 minutes, at best. The set needs seconds, on one core.',
    strong: 'You measure, name the **complexity**, and know the order in which optimising is worth it.',
    follow: [
      { q: 'How do you do it in pandas?', a: '`new[~new.email.isin(existing.email)]` uses a hash table internally, or a `merge` if I need columns from both. What I avoid is `apply` with a function per row, since that is a Python loop in disguise.' },
      { q: 'The emails are only similar, not equal. What now?', a: 'Then a set does not help directly. I do not compare everything with everything, but form groups first, for example by postcode and the first letters, and compare only within a group. This is called blocking. The similarity is then calculated by a library such as RapidFuzz.' },
    ],
  },
  {
    id: 'py-celery-before-commit', icon: '🏎️', short: 'The task cannot find the order',
    q: 'In Django, you save an order and start a Celery task that sends the confirmation. Sometimes the task fails with “Order matching query does not exist”. A second later the order is there. What is happening?',
    testing: 'Whether you see the race between **transaction and queue**, and can close it completely.',
    say: "The task is too fast. The view runs in a transaction. Inside it I save the order and send the task to the queue. The worker picks it up within milliseconds, but the transaction is not committed yet, so for everyone else the order does not exist. Under load the transaction takes longer, and it happens more often. The fix is `transaction.on_commit`: Django then sends the task only when the data is really saved. That also solves the second problem: if the transaction is rolled back, no confirmation goes out for an order that does not exist. I also pass only the ID and not the object, so that the task reads the current state. And it must be able to run twice, since Celery can repeat tasks.",
    plain: 'You shout to a colleague “fetch the parcel from the shelf” while you are still writing the label. They run off, find an empty shelf, and report an error. First put the parcel on the shelf, then call.',
    deep: [
      { t: 'Why it does not happen locally', d: 'With one user, the commit takes a millisecond. In tests, Celery often runs in “eager” mode, meaning directly in the same transaction, and there the order is visible.' },
      { t: 'on_commit', d: 'The function runs right after the successful commit. After a rollback, it does not run at all. In Django with Celery 5.4 or later, `delay_on_commit` does the same.' },
      { t: 'The remaining gap', d: 'If the process dies between the commit and sending, the order is saved but the task is lost. For a confirmation, a clean-up job every few minutes is enough. For payments, use an outbox table.' },
      { t: 'Only pass the ID', d: 'An object in the message is a snapshot. If the order is cancelled in the meantime, the task would work with old data. IDs are also small, and no customer data ends up in the queue.' },
    ],
    flow: ['BEGIN', 'Save order', 'COMMIT', 'on_commit: send task', 'Worker finds the order'],
    code: { title: 'Only after the commit, and safe to repeat', lang: 'python', src: `from functools import partial

from celery import shared_task
from django.db import transaction
from django.utils import timezone


def create_order(user, items):
    with transaction.atomic():
        order = Order.objects.create(user=user)
        OrderItem.objects.bulk_create(OrderItem(order=order, **item) for item in items)
        # Not: send_confirmation.delay(order.id)  -> the worker may be faster than the commit
        transaction.on_commit(partial(send_confirmation.delay, order.id))
    return order


@shared_task(autoretry_for=(ConnectionError,), retry_backoff=True, max_retries=5)
def send_confirmation(order_id):
    with transaction.atomic():
        order = Order.objects.select_for_update().get(pk=order_id)   # a second run waits here
        if order.confirmed_at:                                       # already done
            return
        mailer.send_order_mail(order)                                # with a short timeout
        order.confirmed_at = timezone.now()
        order.save(update_fields=['confirmed_at'])` },
    weak: '“I start the task with countdown=5.” Five seconds are usually enough. On the day with the most load, they are not.',
    strong: 'You explain **who can see what, and when**, use `on_commit`, and name the small gap that remains.',
    follow: [
      { q: 'How do you test this?', a: 'Django’s normal `TestCase` never really commits, so `on_commit` does not run in it. I use `captureOnCommitCallbacks(execute=True)`, or `TransactionTestCase` for a few tests with a real commit.' },
      { q: 'Your task holds a database lock while it sends the email. Is that good?', a: 'It is a compromise. It prevents two workers from sending at the same time, but it holds a connection while waiting. With a short timeout and few emails I accept it. With many, I would first set the status to “sending”, commit, send, and then set it to “sent”.' },
    ],
  },
];
