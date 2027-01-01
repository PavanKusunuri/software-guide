/* Real-time questions, eighth batch: Python. */
export const PY8 = [
  {
    id: 'py-same-requirements-different-versions', icon: '🎁', short: 'Same requirements.txt, different result',
    q: 'Nobody has changed the code. Today’s build of the Docker image fails, or even worse, it runs and calculates differently. The requirements.txt is the same as last week. How is that possible?',
    testing: 'Whether you distinguish between **what you want** and **what is installed**.',
    say: "The file is the same, but not what is installed from it. If it says `pandas>=2`, every build takes the newest version of that day. And even if I write exact versions for my ten packages, they bring along fifty others that nobody has fixed. One of those has a new version since yesterday. So I need two files. One says what I want: my ten packages with a sensible range, in `pyproject.toml`. The other is the lock file, created by a tool such as uv or Poetry: every single package, exact version, with a checksum. It is in Git, and the build installs exactly that, and stops if both do not match. Updates then come as a pull request once a week, with tests, and not by chance in the middle of a release.",
    plain: 'Your recipe says “some cheese”. Last week the shop had a mild one, today it is a strong one. Same recipe, different cake. Write down the exact brand and batch you baked with. And if you want to try another one, do it on a quiet Sunday and not for the wedding.',
    deep: [
      { t: 'First aid today', d: 'Compare the list from the last working image with the new one: `pip freeze` in both. The difference is usually one or two lines, and there you have the culprit.' },
      { t: 'Direct and indirect', d: 'You use FastAPI, FastAPI uses Starlette. You never named Starlette, but it decides whether your app starts. The lock file contains both.' },
      { t: 'Checksums', d: 'They also protect if someone replaces a file on the way or in the package index. With pip: `--require-hashes`.' },
      { t: 'There is more than Python', d: 'The base image `python:3.13` also moves. Fix it with the exact version, or with the digest. Otherwise the C library underneath changes.' },
      { t: 'A common format', d: 'With PEP 751 there is now a standard for lock files, `pylock.toml`. The tools are adding support step by step. Until then, each one has its own file.' },
    ],
    table: { head: ['File', 'Contains', 'Written by'], rows: [
      ['`pyproject.toml`', 'What I want, with ranges', 'You'],
      ['`uv.lock` / `poetry.lock`', 'What is installed, exactly, with checksums', 'The tool'],
      ['`requirements.txt` by hand', 'A mixture of both', 'Chance'],
    ] },
    code: { title: 'Wish and reality in two files', lang: 'bash', src: `uv init --bare shop && cd shop
uv add 'httpx>=0.27,<1'          # writes the wish to pyproject.toml, and the result to uv.lock
git add pyproject.toml uv.lock   # both belong in Git

# In CI and in the Dockerfile: exactly what is in the lock file.
# Stops if somebody changed pyproject.toml and forgot the lock file
uv sync --locked --no-dev

# Update on purpose, then look at the difference and run the tests
uv lock --upgrade-package httpx
git diff uv.lock` },
    weak: '“I run pip freeze > requirements.txt.” Better than nothing. But then nobody knows any more which 10 of the 60 packages you really want, and nobody dares to remove one.',
    strong: '**Two files for two questions**, checksums, and updates as a deliberate step.',
    follow: [
      { q: 'You write a library that others install. Do you fix the versions there too?', a: 'No, not for the users. If my library demands exactly `requests==2.32.1` and another one a different version, both cannot be installed together. A library says a wide range. I still have a lock file for my own tests, but it is not shipped.' },
      { q: 'A security hole is reported in an indirect package. How do you update only this one?', a: 'With the lock file, that is one command: `uv lock --upgrade-package starlette`. If another package forbids the new version, the tool tells me which one. Then I update that one, or set an override for the time being and note why.' },
    ],
  },
  {
    id: 'py-naive-datetime', icon: '🕰️', short: '“can’t compare offset-naive and offset-aware datetimes”',
    q: 'After a change, your service crashes with “can’t compare offset-naive and offset-aware datetimes”. A colleague wants to add .replace(tzinfo=None) everywhere. And there is a second bug: reminders come one hour late since the clocks changed. How are the two connected?',
    testing: 'Whether you know that a time without a time zone is **not a moment**.',
    say: "Python knows two kinds of `datetime`. One with a time zone, which is a real moment. And one without, which is only “ten o’clock”, and nobody knows where. Comparing the two makes no sense, so Python refuses. The suggestion of my colleague removes the error message but also the information, and from then on we compare Berlin with UTC. That is exactly the second bug. So the rule is: inside, always with a zone, and always UTC. I use `datetime.now(timezone.utc)` and not `utcnow()`, because that returns a time *without* a zone. At the entrance I convert, at the exit I show the user’s zone. For future appointments, I also store the name of the zone, “Europe/Berlin”, and the local time, as the offset changes twice a year.",
    plain: '“Let’s phone at ten.” Your friend is in New York, you are in Berlin. Without the place, “ten” is not an appointment. And if you agree on “in six hours” instead of “at ten your time”, you will be wrong on the weekend when only one of you changes the clocks.',
    deep: [
      { t: 'Avoid utcnow()', d: 'It looks right but returns a naive time. `.timestamp()` then treats it as local time, and you are wrong by hours. Since Python 3.12 it is marked as deprecated.' },
      { t: 'replace or astimezone', d: '`replace(tzinfo=…)` only sticks a label on and changes nothing. `astimezone(…)` converts. Mixing them up is the most common mistake.' },
      { t: 'zoneinfo instead of pytz', d: '`zoneinfo` has been built in since 3.9. With `pytz`, `datetime(…, tzinfo=pytz.timezone("Europe/Berlin"))` gives a strange offset of 53 minutes.' },
      { t: 'Calculating across the clock change', d: '“Tomorrow at the same time” is not always 24 hours. Within one zone, Python adds to the wall clock. For real 24 hours, calculate in UTC.' },
      { t: 'The database', d: 'In PostgreSQL always `timestamptz`. In Django `USE_TZ = True`. SQLite and MySQL forget the zone, so store only UTC there.' },
    ],
    code: { title: 'With a zone, and right after the clock change', lang: 'python', src: `from datetime import datetime, time, timedelta, timezone
from zoneinfo import ZoneInfo

berlin = ZoneInfo('Europe/Berlin')

naive = datetime(2026, 10, 24, 9, 0)
try:
    naive < datetime.now(timezone.utc)
except TypeError as exc:
    print(exc)                                   # can't compare offset-naive and offset-aware ...

# Label or convert?
aware = naive.replace(tzinfo=berlin)             # "these 9 o'clock are meant in Berlin"
print(aware.astimezone(timezone.utc))            # 2026-10-24 07:00:00+00:00

# The clocks go back in the night to 25 October
print(aware + timedelta(days=1))                 # 09:00+01:00  same time on the wall
print((aware.astimezone(timezone.utc) + timedelta(days=1)).astimezone(berlin))   # 08:00  real 24 hours


def next_reminder(wall: time, zone: str, now: datetime) -> datetime:
    """Every day at the same time on the user's wall clock. Returns UTC."""
    local = now.astimezone(ZoneInfo(zone))
    day = local.date() if local.time() < wall else local.date() + timedelta(days=1)
    return datetime.combine(day, wall, ZoneInfo(zone)).astimezone(timezone.utc)


print(next_reminder(time(9), 'Europe/Berlin', datetime(2026, 10, 24, 12, tzinfo=timezone.utc)))
# 2026-10-25 08:00:00+00:00  (the day before it was 07:00 UTC)` },
    weak: '“.replace(tzinfo=None), then it runs.” It runs, and compares apples with pears. You have thrown away the only message that warned you.',
    strong: 'You explain **moment and wall clock**, keep UTC inside, and store the zone name for the future.',
    follow: [
      { q: 'A reminder is set for 02:30 on the night when the clocks go forward. What happens?', a: 'This time does not exist, as the clock jumps from 2 to 3. Python does not complain and calculates something. I decide on purpose: send it at 3:30, and it is important that it comes at all. In autumn, 02:30 exists twice, and I take the first one. Both cases are in the tests.' },
      { q: 'How do you find all naive times in an old project?', a: 'Ruff has the rules `DTZ` for that and reports `utcnow()`, `now()` without a zone and others. In the tests, I set the time zone of the machine to something unusual, such as Asia/Kolkata with its half hour. Then errors that nobody sees in UTC show up.' },
    ],
  },
  {
    id: 'py-generator-empty', icon: '🚰', short: 'The second loop finds nothing',
    q: 'A function gets a list of orders, adds up the total, and then writes each one to a file. The total is right, but the file is always empty. Since yesterday, the caller passes a generator instead of a list. Why does nobody get an error?',
    testing: 'Whether you know the difference between **something you can walk through again** and something you can only walk through once.',
    say: "A generator gives out each element once, and then it is empty. `sum` has consumed all of them. The loop afterwards asks “anything left?”, hears “no”, and is politely finished after zero rounds. For Python, this is not an error, because an empty list is allowed too. That makes it dangerous: it is silent. Before, it was a list, and you can walk through that as often as you like. So I have three solutions. If the data is small, I make a list at the start of the function: `orders = list(orders)`. If it is large, I do both in *one* pass: add up while writing. And in the type hint I say what I need: `Iterable` if I go through once, `Collection` or `list` if I go through more often. Then the type checker finds it.",
    plain: 'You can read a book twice. You can hear a speech only once. If your colleague counts the words during the speech and you want to write it down afterwards, the hall is already empty. Either record it, or do both at the same time.',
    deep: [
      { t: 'What can be used only once', d: 'Generators, `map`, `filter`, `zip`, `reversed`, `enumerate`, open files, `csv.reader`, database cursors. `range`, `dict.keys()` and lists can be used again.' },
      { t: 'in also consumes', d: '`if 5 in numbers` reads on until 5 is found. Everything before is gone. This is a really nasty version of the same mistake.' },
      { t: 'Late execution', d: 'The code in the generator only runs when somebody asks. If the file or database connection is closed by then, the error appears in a completely different place.' },
      { t: 'Late variables', d: 'A generator expression reads variables from outside at the time of running. If `factor` changes in between, the result changes too.' },
      { t: 'itertools.tee is rarely the answer', d: 'It makes two out of one, but has to remember everything one of them has not read yet. If you run through completely one after the other, a list is simpler.' },
    ],
    code: { title: 'The silent bug, and two good solutions', lang: 'python', src: `import io
from collections.abc import Collection, Iterable, Iterator


def load() -> Iterator[int]:
    yield from (100, 250, 50)


def broken(orders, out):
    total = sum(orders)                 # consumes everything
    for order in orders:                # nothing left, and no error
        out.write(f'{order}\\n')
    return total


out = io.StringIO()
print(broken(load(), out), repr(out.getvalue()))     # 400 ''


def one_pass(orders: Iterable[int], out) -> int:     # large data: do both at once
    total = 0
    for order in orders:
        total += order
        out.write(f'{order}\\n')
    return total


def two_passes(orders: Collection[int], out) -> int: # the type says: I go through more than once
    total = sum(orders)
    out.writelines(f'{order} {order / total:.0%}\\n' for order in orders)
    return total


for fn, data in ((one_pass, load()), (two_passes, list(load()))):
    out = io.StringIO()
    print(fn(data, out), repr(out.getvalue()))

numbers = iter([1, 2, 3])
print(2 in numbers, list(numbers))                   # True [3]  <- 1 and 2 are gone` },
    weak: '“I write list() around everything.” With 10 GB of orders, that is the end of the server. The generator was probably introduced for exactly this reason.',
    strong: 'You explain why it is **silent**, ask about the size, and write the requirement into the type.',
    follow: [
      { q: 'How could the function defend itself?', a: 'If it needs several passes, it can check: `if iter(orders) is orders` is true for things that can be used only once. Then I throw a clear error. For an internal function, the type hint with mypy or Pyright in CI is enough for me.' },
      { q: 'How would a test have found this?', a: 'By passing `iter([...])` instead of a list. For functions that accept `Iterable`, I do that on purpose. If it works with an iterator, it works with everything. The old test used a list and so tested the comfortable case.' },
    ],
  },
  {
    id: 'py-pickle-upload', icon: '🥒', short: 'The upload runs its own code',
    q: 'Your data team lets customers upload models as .pkl files, and the server opens them with pickle.load. A security tester says that they have full access to your server with this. How can a data file do that, and what do you offer instead?',
    testing: 'Whether you know which formats are **data** and which are really **programs**.',
    say: "A pickle file is not data. It is a list of instructions for rebuilding an object, and one of the possible instructions is: “call this function with these arguments”. So whoever writes the file decides what runs on my server, already while loading, before I can check anything. The Python documentation has a big red warning for exactly this reason. So it can only be closed by not opening such files from strangers. For models there are formats that contain only numbers, such as safetensors, or ONNX. For everything else JSON, Parquet or CSV, with a schema check. If we really have to run a customer’s own model, I treat it as what it is: foreign code, in an isolated container without network, without secrets, with limits. And I look for the relatives: `yaml.load`, `eval`, and `torch.load` in old versions.",
    plain: 'You think you are receiving a photo of a cake. In fact it is a letter to your cook: “Bake this cake, and while you are at it, open the back door.” And your cook follows every letter without asking. Let yourself be sent photos, or put the cook into a separate, locked kitchen.',
    deep: [
      { t: 'Why it is built like that', d: 'Pickle is meant to be able to save *any* Python object. For that it has to be able to call functions. It is a feature and not a mistake, only not for foreign files.' },
      { t: 'Scanning does not help much', d: 'Tools look for suspicious function names. There are always ways around that. Good as an additional alarm, but not as a door.' },
      { t: 'Where pickle hides', d: '`joblib`, `pandas.read_pickle`, `shelve`, `numpy.load(allow_pickle=True)`, and some caches and queues. If someone can write into your Redis, they can then run code on your servers.' },
      { t: 'YAML', d: '`yaml.safe_load` only builds simple values. `yaml.unsafe_load`, and `load` with an unsafe loader, can create objects like pickle.' },
      { t: 'In your own house', d: 'Between your own processes, for example with `multiprocessing`, pickle is fine. The question is always: who can write this file?' },
    ],
    table: { head: ['For', 'Instead of pickle'], rows: [
      ['Weights of a model', 'safetensors, ONNX'],
      ['Tables', 'Parquet, CSV'],
      ['Settings and messages', 'JSON with a schema check'],
      ['Session in a cookie', 'Signed JSON, or only an ID'],
      ['Foreign code that must run', 'Isolated container without network and secrets'],
    ] },
    code: { title: 'Harmless proof, and a safe entrance', lang: 'python', src: `import json
import pickle


class Surprise:
    def __reduce__(self):                  # tells pickle how to "rebuild" the object
        return (print, ('this ran while loading',))


data = pickle.dumps(Surprise())            # looks like any other file
pickle.loads(data)                         # prints the text: a function of the sender was called


def read_model(raw: bytes) -> dict:
    """Only numbers and names come in. Nothing in it can be executed."""
    if len(raw) > 5_000_000:
        raise ValueError('File is too large')
    model = json.loads(raw)
    weights = model.get('weights') if isinstance(model, dict) else None
    if not isinstance(weights, list) or not all(type(w) in (int, float) for w in weights):
        raise ValueError('weights must be a list of numbers')
    return {'name': str(model.get('name', ''))[:100], 'weights': weights}


print(read_model(b'{"name": "price", "weights": [0.2, 1.5]}'))` },
    weak: '“We only allow the extension .pkl and scan for viruses.” The file *is* a proper pickle. It just does what pickle files can do.',
    strong: 'You say clearly: **loading is executing**, name formats that contain only data, and find the relatives.',
    follow: [
      { q: 'We already have 3,000 customer models as pickle. What do you do with them?', a: 'I convert them once, in an isolated container without network and without secrets: load, take out the weights, save in the new format. After that, the service no longer accepts pickle. And as the hole was open, I look at whether one of these files has already done something.' },
      { q: 'Does it help to sign the files?', a: 'If only we create and sign them: yes. Then I know that nobody has changed them, and I check the signature *before* loading. For files from customers it does not help, because their signature only proves that it is really from them, not that it is harmless.' },
    ],
  },
  {
    id: 'py-retry-decorator-live', icon: '🎀', short: 'Write a retry decorator, live',
    q: 'Write a decorator @retry(times=3) that repeats a function if it fails. Start simple. Then tell me in which cases your decorator does harm.',
    testing: 'Whether you understand decorators as **functions that return functions**, and think about the danger of repeating.',
    say: "A decorator takes a function and returns a new one that wraps it. Because mine has an argument, there is one more layer: `retry(times=3)` returns the actual decorator. I start with a loop and a `try`. Then I add what is needed in reality. `functools.wraps`, so that name and help text stay. Only certain errors, because repeating a `ValueError` three times gives the same result three times. A growing pause with some randomness, so that not everyone comes back at the same second. And at the end, the original error must come out, not `None`. When does it do harm? If the function may not run twice, such as a payment without an idempotency key. If the other side is already overloaded. And if three layers each repeat three times: that makes 27 calls out of one.",
    plain: 'You call someone and nobody answers, so you try again after a minute. That is sensible. But if you order a pizza, the line breaks off, and you order again, two pizzas may arrive. And if the whole town calls again every second, the phone network will never recover.',
    deep: [
      { t: 'Three layers', d: '`retry(times)` → `decorator(fn)` → `wrapper(…)`. The outer one keeps the settings, the middle one the function, and the inner one runs at each call.' },
      { t: 'What often gets forgotten', d: '`return` in the wrapper (then everything returns `None`), `raise` at the end, and `wraps` (then in the log each function is called “wrapper”).' },
      { t: 'async is different', d: 'Calling an `async` function never fails, it only returns a coroutine. The error comes at the `await`. So the decorator needs its own version with `await fn(...)`.' },
      { t: 'Jitter', d: 'Without randomness, all 1,000 clients come back after exactly 2 seconds, and the server is knocked over again.' },
      { t: 'In real projects', d: 'I use `tenacity`. It can do all of this and is tested. Writing it yourself is good for the interview, and for understanding it.' },
    ],
    code: { title: 'Simple first, then fit for production', lang: 'python', src: `import functools
import random
import time


def retry(times=3, on=(ConnectionError, TimeoutError), base=0.2, max_wait=5.0, sleep=time.sleep):
    if times < 1:
        raise ValueError('times must be at least 1')

    def decorator(fn):
        @functools.wraps(fn)
        def wrapper(*args, **kwargs):
            for attempt in range(1, times + 1):
                try:
                    return fn(*args, **kwargs)
                except on:
                    if attempt == times:
                        raise                       # the original error, with its traceback
                    wait = min(max_wait, base * 2 ** (attempt - 1))
                    sleep(random.uniform(0, wait))  # random: not everybody at the same time
        return wrapper
    return decorator


calls = 0


@retry(times=3, sleep=lambda s: None)               # in tests: do not really wait
def load_rate():
    """Loads the exchange rate."""
    global calls
    calls += 1
    if calls < 3:
        raise ConnectionError('no answer')
    return 1.08


print(load_rate(), calls, load_rate.__name__)       # 1.08 3 load_rate


@retry()
def parse(text):
    return int(text)


try:
    parse('abc')                                    # not a temporary error: fails at once
except ValueError as exc:
    print('not repeated:', exc)` },
    weak: 'An `except Exception: pass` in the loop. After three attempts the function returns `None`, and the real reason is gone for ever.',
    strong: 'You speak while writing, get a **simple version** running first, and name the dangers without being asked.',
    follow: [
      { q: 'How do you make sure that a payment is safe to repeat?', a: 'I create a key *before* the first attempt and send the same one each time. The payment provider then recognises it and does not charge twice. If I create the key inside the function, each attempt gets a new one, and the protection is gone. That is a mistake I look for in reviews.' },
      { q: 'How does the decorator know when it should give up earlier?', a: 'Best with a time budget: if the caller waits 5 seconds at most, a third attempt after 6 seconds is pointless. And if the server says `Retry-After`, I follow it. After many failures in a row, a circuit breaker is the better tool, because it stops asking altogether for a while.' },
    ],
  },
  {
    id: 'py-async-task-vanishes', icon: '🫠', short: 'The background task disappears',
    q: 'In an async endpoint it says asyncio.create_task(send_statistics()), so that the user does not have to wait. Sometimes the statistics never arrive, and there is no error anywhere. What are the possible reasons?',
    testing: 'Whether you know that somebody **has to be responsible** for a task.',
    say: "I see three reasons. The first surprises many people: the event loop keeps only a weak reference to the task. If nobody else holds it, the garbage collector can remove it in the middle of its work. The documentation says so explicitly. The second: the task failed, but nobody asked for the result. Then the error only appears at some point, when the object is cleaned up, as “Task exception was never retrieved”, or not at all. The third: the server is restarted, and everything that was running is gone. So I keep the tasks in a set until they are done, attach a function that logs errors, and wait for them at shutdown. But if the statistics must not be lost, a task in memory is the wrong place. Then it belongs in a queue.",
    plain: 'You call out to a passer-by: “Please take this letter to the post!” and go on. You do not know their name, you do not know whether they arrived, and if they fall over, nobody tells you. Give it to someone whose name you write down. Or put it in the letterbox.',
    deep: [
      { t: 'When the garbage collector strikes', d: 'Only rarely, and more often under load. In a test, nobody will ever see it. Ruff reports it with the rule `RUF006`.' },
      { t: 'TaskGroup', d: 'Since Python 3.11: `async with asyncio.TaskGroup() as tg`. It holds the tasks, waits for all of them, and passes errors on. The best choice if I am allowed to wait for the end.' },
      { t: 'CancelledError', d: 'At shutdown, tasks are cancelled. Whoever catches `CancelledError` and does not pass it on prevents the program from ending. `except Exception` does not catch it, and that is good.' },
      { t: 'FastAPI', d: '`BackgroundTasks` runs after the response and is held by the framework. It is good for small things. It also disappears if the server is restarted.' },
      { t: 'How bad is a loss?', d: 'Statistics: not bad, use a task. Confirmation email: annoying, use a queue. Invoice: impossible, write it in the same transaction as the order.' },
    ],
    code: { title: 'Hold it, hear errors, wait at the end', lang: 'python', src: `import asyncio
import logging

log = logging.getLogger('background')


class Background:
    def __init__(self) -> None:
        self._tasks: set[asyncio.Task] = set()

    def start(self, coro, name: str) -> None:
        task = asyncio.create_task(coro, name=name)
        self._tasks.add(task)                    # a strong reference: it stays alive
        task.add_done_callback(self._finished)

    def _finished(self, task: asyncio.Task) -> None:
        self._tasks.discard(task)
        if not task.cancelled() and (exc := task.exception()):
            log.error('background task %s failed', task.get_name(), exc_info=exc)

    async def close(self, timeout: float = 10) -> None:
        """Call this at shutdown, for example in the lifespan of FastAPI."""
        if not self._tasks:
            return
        _, open_tasks = await asyncio.wait(self._tasks, timeout=timeout)
        for task in open_tasks:
            task.cancel()
        await asyncio.gather(*open_tasks, return_exceptions=True)


async def demo() -> None:
    done = []

    async def send(n):
        await asyncio.sleep(0.01)
        if n == 2:
            raise ConnectionError('statistics server is gone')
        done.append(n)

    background = Background()
    for n in range(4):
        background.start(send(n), name=f'stats-{n}')
    await background.close()
    print(done)                                  # [0, 1, 3], and the error of 2 is in the log


asyncio.run(demo())` },
    weak: '“I just write await in front of it.” Then it is safe, but the user waits. And if the statistics server hangs, the orders hang too.',
    strong: 'You name **all three reasons**, take responsibility for the task, and ask how bad a loss would be.',
    follow: [
      { q: 'A thousand requests per second each start such a task. What happens if the statistics server gets slow?', a: 'The tasks pile up, memory grows, and in the end the process dies. So there has to be an upper limit: an `asyncio.Queue` with a maximum size and a few workers. If it is full, I throw statistics away and count how many. For statistics, that is the right decision.' },
      { q: 'What do you need to consider if the task uses the database?', a: 'It needs its own session. The one from the request is closed as soon as the response is out, and then you get strange errors. The same goes for the user from the request: pass on the ID and not the object.' },
    ],
  },
  {
    id: 'py-mock-wrong-place', icon: '🎯', short: 'Patched, but the real email goes out',
    q: 'In the test it says @patch("mailer.send_mail"). The test is green, but a real customer has received a test email. In the code: from mailer import send_mail. Why did the patch not work?',
    testing: 'Whether you understand what an **import really does**, and draw the right conclusion for testable code.',
    say: "`from mailer import send_mail` creates a second name for the same function in my module. The patch replaces the name in `mailer`. But my code uses its own name, `orders.send_mail`, and that still points to the real function. So the rule is: patch where it is *used*, not where it comes from. Here that is `orders.send_mail`. But I draw two further conclusions. First, it must never be possible for a test to reach the outside. So in the test environment, the network is blocked, and the email settings point to nowhere. Then the test would have failed loudly. Second, I prefer to pass such things in, as an argument. Then I give the test a small fake object and do not need to patch anything. Patching is a sign that the code holds on tightly to something.",
    plain: 'You save a friend’s number in your phone. He gets a new number and changes it in the *phone book*. You still call the old one, because you look in your own phone. If you want to change whom you call, change the entry in your phone.',
    deep: [
      { t: 'What import does', d: '`import mailer` and then `mailer.send_mail(…)` looks up the name at each call. There, a patch on `mailer.send_mail` works. With `from mailer import send_mail`, it is looked up only once, at import.' },
      { t: 'Mocks say yes to everything', d: 'A `Mock` accepts every call, also with wrong arguments. Then the test is green and production crashes. `autospec=True` compares with the real function.' },
      { t: 'The typing mistake in the assertion', d: '`mock.called_once_with(…)` does not check anything on older versions, because it is simply a new mock attribute. The right one is `assert_called_once_with`. Newer versions report many of these.' },
      { t: 'Fake instead of mock', d: 'A small class that collects emails in a list is easier to read than ten lines of patch, and can be used in all tests.' },
      { t: 'One real test remains', d: 'With only fakes, nobody notices when the provider changes something. So one test against its sandbox, separate and once a day.' },
    ],
    code: { title: 'Patch where it is used, or better: pass it in', lang: 'python', src: `import sys
import types
from unittest.mock import patch

# --- mailer.py ---------------------------------------------------------
mailer = types.ModuleType('mailer')
exec("def send_mail(to, text): return f'REAL mail to {to}'", mailer.__dict__)
sys.modules['mailer'] = mailer

# --- orders.py ---------------------------------------------------------
orders = types.ModuleType('orders')
exec('''
from mailer import send_mail

def confirm(email):
    return send_mail(email, 'Thank you')

def confirm_with(email, send):          # the dependency is passed in
    return send(email, 'Thank you')
''', orders.__dict__)
sys.modules['orders'] = orders

# --- test_orders.py ----------------------------------------------------
with patch('mailer.send_mail', autospec=True):
    print(orders.confirm('customer@example.com'))        # REAL mail to customer@example.com (!)

with patch('orders.send_mail', autospec=True) as fake:
    orders.confirm('customer@example.com')
    fake.assert_called_once_with('customer@example.com', 'Thank you')
    print('patched in the right place')

# Without patching: a list is enough as a fake
outbox = []
orders.confirm_with('customer@example.com', lambda to, text: outbox.append((to, text)))
print(outbox)` },
    weak: '“I change the import to import mailer, then the patch works.” That is true, but now a test depends on how somebody writes an import. And the next test can again reach the outside.',
    strong: 'You explain it with **two names for one function**, close off the network in tests, and prefer passing things in.',
    follow: [
      { q: 'How do you block the network in tests?', a: 'With `pytest-socket`: it forbids all connections, and I only allow the local database. In CI, the job also has no production credentials at all. Then even a wrongly placed patch cannot do any damage, only turn the test red.' },
      { q: 'Do you mock the database as well?', a: 'No. With a fake one, I would only test whether I call my own SQL, and not whether it is right. I start a real PostgreSQL in a container, and roll back each test at the end. That takes a few milliseconds per test and finds real errors.' },
    ],
  },
  {
    id: 'py-circular-import', icon: '🔄', short: '“partially initialized module (most likely due to a circular import)”',
    q: 'You add one harmless import, and the app no longer starts: “cannot import name Order from partially initialized module orders (most likely due to a circular import)”. A colleague moves the import into the function, and it runs. Are you satisfied?',
    testing: 'Whether you know what happens on import, and see the **design problem** behind the message.',
    say: "On the first import, Python runs the file from top to bottom. `orders` starts and wants something from `users` in line one. So `users` starts, and wants `Order` from `orders`. But that one is only at line one and has not defined `Order` yet. So there is an unfinished module, and the name is missing. Moving the import into the function works, since by the time of the call everything is loaded. As first aid that is fine. But I am not satisfied, because the circle says something: `orders` and `users` know each other, so neither can be understood, tested or moved alone. So I ask what the shared part is. Often it is a third thing that belongs in its own file. If it is only for type hints, I use `TYPE_CHECKING`. And otherwise, one direction has to be turned around.",
    plain: 'Two recipes: “For the sauce, first make the stock, see page 5.” On page 5: “For the stock, take some of the finished sauce, see page 3.” You can begin somewhere in the middle and hope. Or you notice that both need the same vegetables, and give them their own page.',
    deep: [
      { t: 'import runs code', d: 'A module is executed once and then stored in `sys.modules`. The second import gets the entry from there, even if it is unfinished.' },
      { t: 'Why it depends on the order', d: 'If you start with `users`, it may work. If you start with `orders`, it does not. That is why tests sometimes run and the app does not.' },
      { t: 'Only for types', d: '`if TYPE_CHECKING: from orders import Order` runs only in the type checker. Annotations as text, with `from __future__ import annotations`. From Python 3.14 on, they are evaluated late anyway.' },
      { t: 'Turn the direction around', d: '`users` should not know about orders. If something has to happen to the orders when a user is deleted, `users` reports an event, and `orders` listens.' },
      { t: 'Prevent it', d: 'The tool `import-linter` checks rules in CI: “`users` may not import `orders`”. Otherwise the circle is back in half a year.' },
    ],
    flow: ['orders starts', 'imports users', 'users starts', 'wants Order from orders', 'orders is not finished yet: error'],
    code: { title: 'Three ways out, from the quick to the right one', lang: 'python', src: `# users.py -- must not know anything about orders when it is loaded
from __future__ import annotations

from typing import TYPE_CHECKING, Callable

if TYPE_CHECKING:                       # 1. only for the type checker, never runs
    from orders import Order

_on_delete: list[Callable[[int], None]] = []


def on_user_deleted(listener: Callable[[int], None]) -> None:
    _on_delete.append(listener)         # 3. turned around: orders registers itself here


def delete_user(user_id: int) -> int:
    for listener in _on_delete:
        listener(user_id)
    return len(_on_delete)


def last_order(user_id: int) -> Order | None:
    from orders import find_last        # 2. first aid: imported only when it is called
    return find_last(user_id)


# orders.py -- may import users, there is only this one direction
#
#   from users import on_user_deleted
#
#   def close_orders(user_id: int) -> None: ...
#   on_user_deleted(close_orders)` },
    weak: '“With the import in the function it runs, done.” After a year, there are forty of them, and nobody can say any more what depends on what.',
    strong: 'You explain the **unfinished module**, accept first aid for today, and then solve the shared part properly.',
    follow: [
      { q: 'Django has this problem with models all the time. How is it solved there?', a: 'With names instead of imports: `ForeignKey("orders.Order")` as text. Django looks it up when all apps are loaded. In code, `apps.get_model()` does that. That is the same idea as the import in the function, only built in properly.' },
      { q: 'The app starts, but it takes 8 seconds. Does this have to do with imports as well?', a: 'Very often. `python -X importtime` shows how long each import takes. Often one line pulls in pandas or a complete cloud SDK, although only one command needs it. There, an import inside the function is a good solution and not only first aid.' },
    ],
  },
];
