/* Harder follow-ups for the Python questions, keyed by question id (see content/index.js) */
export const FOLLOW_PYTHON = {
  'py-shared-default': [
    { q: 'Why did your tests not find it?', a: 'Each test passed its own cart, or called the function only once. The bug needs two calls without a cart in the same process. A test that does exactly that takes three lines.' },
    { q: '`[lambda: i for i in range(3)]`: what do the three functions return?', a: 'All return 2. They do not copy `i`, they look it up when they are called. Writing `lambda i=i: i` uses the “evaluated once” rule on purpose and keeps each value.' },
    { q: 'How do you find out which customers saw other people’s products?', a: 'I compare what was shown or ordered with what each customer added themselves, from the request logs. If the logs cannot tell, I treat everyone served by the affected processes as possibly affected, and say so.' },
  ],
  'py-threads-not-faster': [
    { q: 'In a container with a limit of 2 CPUs, how many processes do you start?', a: 'Not `os.cpu_count()`, which reports the cores of the whole machine. `os.process_cpu_count()` from 3.13 respects pinned cores but not a CPU quota. So I set the number from configuration that matches the limit.' },
    { q: 'A program with threads starts child processes with `fork` and sometimes hangs. Why?', a: '`fork` copies only the thread that called it. A lock held by another thread stays locked in the child for ever. I use `spawn` or `forkserver`, which is the default on Linux from Python 3.14.' },
    { q: 'For 1,000 HTTP requests, `asyncio` or threads?', a: 'Both work. `asyncio` is lighter per task but needs async libraries all the way down. Threads work with ordinary blocking libraries. Either way I limit how many run at once, so that I do not flood the other side.' },
  ],
  'py-async-blocked': [
    { q: 'How do you make sure that at most 20 calls go to the slow partner at once?', a: 'With an `asyncio.Semaphore(20)` around the call, or a connection limit on the client. The waiting itself also needs a time limit, otherwise requests just queue in front of it.' },
    { q: 'Where do you create and close the `AsyncClient` in a larger application?', a: 'In the lifespan of the app: one per process, opened at the start and closed at shutdown. A new client for each request loses the reuse of connections.' },
    { q: 'The user closes the browser while your endpoint is still waiting. What happens?', a: 'Often the work simply runs to its end, so I cannot rely on being cancelled. Every call has its own timeout, and writes are made safe to repeat, because the user will probably press the button again.' },
  ],
  'py-big-file-memory': [
    { q: 'Now the business wants the exact median amount per product. Does row by row still work?', a: 'No, an exact median needs all values of a group. I let DuckDB do it, which can use the disk, or offer an approximate median if that is good enough for the decision.' },
    { q: 'Why `Decimal` and not `float` for the amounts?', a: 'A `float` cannot store 0.1 exactly, and over millions of rows the total drifts by cents. I create the `Decimal` from the text, or work with whole cents.' },
    { q: 'The job starts while the file is still being uploaded. What happens?', a: 'It reads half a file and may report success. The sender should upload under a temporary name and rename at the end, or add a small “done” file with the row count that I compare.' },
  ],
  'py-worker-memory-cache': [
    { q: 'In your code, what stops somebody from asking for a new code after five wrong tries?', a: 'Nothing in this sample: a new code resets the counter. It also needs a limit on how many codes one address and one IP may request per hour, or the five tries mean little.' },
    { q: '`incr` and `expire` are two separate steps. What can go wrong?', a: 'If the process dies between them, the counter has no expiry. Here a new code deletes it, but in general I send both in one transaction, or create the key with its expiry first.' },
    { q: 'Redis is down. What happens to logins?', a: 'Codes cannot be checked, so login fails with a clear message. I do not fall back to a dictionary in memory, which brings the same bug back. For this, Redis needs a replica.' },
  ],
  'py-swallowed-exception': [
    { q: 'The import file arrives empty. What does your job report?', a: 'Success: zero rejected out of zero is not more than 1%. So I also compare with what I expect, and fail if the count is zero or far below the usual number.' },
    { q: 'A short line makes `Decimal(None)` raise a `TypeError`, which you do not catch. Is that right?', a: 'Stopping is right for something I did not expect. Once I understand it, I check the fields properly, for example with a schema, and count such rows as rejected with a clear reason.' },
    { q: 'You now load three weeks of missing orders. What must you watch?', a: 'Orders that exist must be skipped, by a unique key. And old orders must not set off today’s actions, such as a confirmation email or a new delivery, without somebody deciding that.' },
  ],
  'py-slow-script': [
    { q: 'The existing customers are in a database. How does the comparison look in SQL?', a: 'I load the new ones into a temporary table and select those where `NOT EXISTS` finds a match, with an index on `lower(email)`. I avoid `NOT IN`, which returns nothing as soon as the list contains a `NULL`.' },
    { q: 'Is it correct to lower-case email addresses?', a: 'For the domain yes. The part before the @ may in theory be case-sensitive, but practically no provider treats it so. It is a business rule, and I write it down and use it everywhere.' },
    { q: 'How do you stop it from getting slow again next year?', a: 'A test with a realistic amount of data and a time limit, and a graph of how long the job takes with an alert. The data grows slowly, and a hidden loop inside a loop grows with it.' },
  ],
  'py-celery-before-commit': [
    { q: 'The message broker is down at the moment `on_commit` runs. What happens?', a: 'The order is saved, but sending the task raises an error, and the user may see a failure. I use `robust=True`, which logs it instead, and a regular job that picks up orders without a confirmation.' },
    { q: 'By default, Celery confirms a message **before** it runs the task. What follows?', a: 'If the worker dies in the middle, the task is lost. With `acks_late=True`, together with `reject_on_worker_lost`, it is delivered again, so the task must be safe to repeat.' },
    { q: 'You use `on_commit`, and the worker still cannot find the order. How can that be?', a: 'It may read from a replica that is behind, or the order was deleted in the meantime. I read from the primary here, retry a few times with a delay and then give up with a log entry.' },
  ],

  /* ---------- Python, second batch ---------- */
  'py-same-requirements-different-versions': [
    { q: 'The lock file is the same, yet your laptop and the server install different files. How?', a: 'A lock file covers several platforms. The same version comes as different files for macOS and Linux, and some packages are only needed on one system. So I test in the same image that goes to production, and not only on my laptop.' },
    { q: 'The lock file has versions and checksums. Does that protect you from a malicious package?', a: 'Only from a change after I locked it. If the version was already bad on that day, the checksum happily confirms the bad file. So I take new versions a few days late, look at what changed, and scan for known problems in CI.' },
    { q: 'Every small code change makes the Docker build install everything again. Why, and what do you change?', a: 'Because the code is copied before the install, so each change throws that layer away. I copy `pyproject.toml` and `uv.lock` first, run `uv sync --locked --no-install-project`, and copy the code afterwards. The slow step is then reused until the dependencies really change.' },
  ],
  'py-naive-datetime': [
    { q: 'Two aware times are both in `Europe/Berlin`. You subtract them across the night the clocks go back. What do you get?', a: 'The difference on the wall clock. When both values have the same zone object, Python ignores the offset change, so noon to noon gives 24 hours, although 25 hours passed. For durations I convert both to UTC first.' },
    { q: 'How do you send a time to the browser?', a: 'As ISO 8601 text with the offset, such as `2026-10-25T08:00:00+00:00`, and the browser shows it in the user’s zone. A date with a time but without an offset is read by JavaScript as local time, which brings the same bug back on the other side.' },
    { q: 'Is a birthday a `datetime` with a time zone?', a: 'No. A birthday is a date, not a moment. Stored as midnight UTC, it shows as the day before for everyone in the Americas. I use `date` and a `date` column. The same goes for a due date, unless the business really means “at this moment”.' },
  ],
  'py-generator-empty': [
    { q: '`iter(orders) is orders` catches generators. What passes that check and can still bite you?', a: 'An object that starts a new query or request every time you loop over it. It passes, but the second pass may see different rows, so the total and the file no longer match. For money I read once and do both in that one pass.' },
    { q: 'A generator reads from a database cursor, and your loop stops halfway with an error. What stays open?', a: 'The cursor, and often the transaction and the connection behind it. The generator only releases them when it finishes or is closed. So I close it explicitly, for example with `contextlib.closing`, and do not wait for the garbage collector.' },
    { q: 'The data is too big for a list, and the total has to be at the top of the file. Now what?', a: 'Two real passes. Either I ask the database for the sum and then stream the rows from the same snapshot, or I stream the rows into a temporary file while adding up, then write the total and copy the rows after it.' },
  ],
  'py-pickle-upload': [
    { q: 'Is `json.loads` completely harmless for a file from a stranger?', a: 'It does not run code, which is the big difference. It can still hurt: a very deeply nested file ends in a `RecursionError`, and Python accepts `NaN`, which poisons later calculations. My example still lets `NaN` through, so I would add `math.isfinite` for every weight.' },
    { q: 'Does `torch.load` still run code from a file?', a: 'Since PyTorch 2.6 it loads only weights by default, with `weights_only=True`. The risk comes back as soon as someone passes `weights_only=False` to make an old file load. In code review I search for exactly that.' },
    { q: 'You must run a customer’s own model. What do you take away from that container?', a: 'The network, all secrets and cloud roles, and write access apart from one scratch folder. It runs as a normal user with limits on CPU, memory and time, one container per customer. For strangers’ code I would want a stronger wall than a plain container, such as a small virtual machine.' },
  ],
  'py-retry-decorator-live': [
    { q: 'You call an API with `httpx` or `requests`. Does your default `on=(ConnectionError, TimeoutError)` catch their errors?', a: 'No. Their connection and timeout errors are their own classes, not subclasses of the built-in ones, so nothing would be retried. I pass them in, for example `on=(httpx.TransportError,)`, and write a test that raises the library’s real error.' },
    { q: 'Someone puts `@retry` on a generator function. What happens?', a: 'Nothing is retried. Calling it only creates the generator, which cannot fail, and the errors come later in the loop, outside my `try`. It is the same trap as with `async`. I retry the single page request inside the generator instead.' },
    { q: '`TimeoutError` is in your list. Is a timeout safe to repeat?', a: 'It is the dangerous one. A timeout means I do not know whether it happened: the server may have done the work and only the answer got lost. So I retry it for reads, and for writes only with an idempotency key.' },
  ],
  'py-async-task-vanishes': [
    { q: '`close()` waits for the tasks it knows. What about a task started while it is waiting?', a: 'It is missed, because `asyncio.wait` works on a copy of the set made when it started. So I stop taking requests first and close after that. If tasks can start other tasks, I wait in a loop until the set is empty, with one overall deadline.' },
    { q: 'Someone writes `send_statistics()` with no `await` and no `create_task`. What happens?', a: 'Nothing runs at all. Calling an `async` function only creates a coroutine object. Python warns “coroutine was never awaited”, which is easy to miss in a log, so I make the tests fail on that warning.' },
    { q: 'The function calls `requests.post`. Does running it in a background task help?', a: 'No. A task runs on the same event loop, so the blocking call stops every request while it lasts. I use an async client such as `httpx.AsyncClient`, or move the call to a thread with `await asyncio.to_thread(...)`.' },
  ],
  'py-mock-wrong-place': [
    { q: 'The function you patch is `async`. Does `patch` still work?', a: 'Yes. Since Python 3.8, `patch` sees that the target is `async` and creates an `AsyncMock`, so the code can await it. I check with `assert_awaited_once_with`, because `assert_called` alone would not notice a forgotten `await`.' },
    { q: 'A function is declared as `def confirm(email, send=send_mail)`. Does patching `orders.send_mail` still work?', a: 'Not for calls that use the default. The default was stored when the module was loaded, so it still points to the real function. I use `send=None` and look the function up inside, or give no default at all.' },
    { q: 'You pass `send` in as an argument. Who passes the real one in production?', a: 'One place at start-up, which builds the real client and hands it to the code that needs it. In FastAPI that is a dependency, which a test replaces through `app.dependency_overrides`. Then no test needs to know how an import was written.' },
  ],
  'py-circular-import': [
    { q: '`import orders` instead of `from orders import Order` also makes the error go away. Is that enough?', a: '`import orders` only needs the module object, which exists even while it is half loaded, and `orders.Order` is looked up later, when the code runs. It works as long as nothing needs it during import, such as a base class or a default value. So it is first aid too.' },
    { q: 'With `TYPE_CHECKING` the type checker is happy, but Pydantic fails with “not fully defined”. Why?', a: 'Pydantic reads the type hints while the program runs, to build its validators. A name imported only for the type checker does not exist then. For such models I need a real import, so the shared type has to move to a module that both sides can import.' },
    { q: 'The circle runs through six modules. How do you find it?', a: 'The traceback already shows it: read from the top, each import line is one step, and the circle closes where a module appears for the second time. For the whole project, `import-linter` or a dependency graph shows such loops before they hurt.' },
  ],
};
