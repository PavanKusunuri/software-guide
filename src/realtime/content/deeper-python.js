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
};
