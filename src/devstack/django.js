/* Django lessons 06–10 */
export const DJ = [
  {
    id: 'orm-n-plus-one', n: 6, cat: 'django', icon: '🐌', title: 'ORM laziness & the N+1 problem',
    tagline: 'One innocent loop quietly fires hundreds of SQL queries.',
    problem: 'A page lists 100 orders with the customer name. It takes 3 seconds. The debug toolbar shows **101 queries**: one for the orders and one more for each customer.',
    why: [
      'N+1 is the most common Django performance bug and the most common ORM interview question. It hides because the code looks clean and works on small test data.',
      'Understanding that QuerySets are **lazy** and that related objects load **on access** lets you predict exactly when SQL runs.',
    ],
    demo: {
      title: 'Count the queries',
      code: ['orders = Order.objects.all()', 'for o in orders:', '    print(o.customer.name)', '', '# fixed:', "orders = Order.objects.select_related('customer')", 'for o in orders:', '    print(o.customer.name)'],
      frames: [
        { hl: 0, note: 'QuerySets are **lazy**: building one runs no SQL yet.', out: 'queries: 0' },
        { hl: 1, note: 'The `for` loop evaluates the QuerySet: **1 query** fetches all orders.', out: 'queries: 1\nSELECT * FROM order' },
        { hl: 2, note: '`o.customer` was not loaded, so Django runs a query **for this order**.', out: 'queries: 2\nSELECT * FROM customer WHERE id = 7' },
        { hl: 2, note: 'Every further iteration repeats it. 100 orders gives **1 + 100 = 101 queries**.', out: 'queries: 101' },
        { hl: 5, note: '`select_related` makes Django use a SQL **JOIN** for foreign keys.', out: 'SELECT ... FROM order JOIN customer ...' },
        { hl: 7, note: 'Now `o.customer` is already in memory. **Total: 1 query.**', out: 'queries: 1' },
      ],
    },
    tryIt: ['Step to the count of 101 and note where each extra query comes from.', 'When would `prefetch_related` be needed instead of `select_related`?'],
    idea: [
      '`select_related` follows **ForeignKey / OneToOne** with a JOIN (one query). `prefetch_related` handles **ManyToMany and reverse FK** with a second query and joins in Python (2 queries total).',
      'Fetch only what you need: `.only()` / `.defer()` limit columns, `.values()` / `.values_list()` skip model objects, `.exists()` and `.count()` avoid loading rows.',
      'Push work into the database with `annotate()`, `Count`, `F()` and `Q()` rather than looping in Python. Find N+1 with django-debug-toolbar or `assertNumQueries` in tests.',
    ],
    terms: [
      { t: 'Lazy QuerySet', d: 'SQL runs only when you iterate, slice with a step, `list()`, `len()`, or `bool()` it.' },
      { t: 'select_related', d: 'JOIN for forward FK/OneToOne.' },
      { t: 'prefetch_related', d: 'Extra query for M2M / reverse relations, merged in Python.' },
      { t: 'F() / Q()', d: 'Reference columns in the DB / build OR-AND conditions.' },
    ],
    defend: ['Profile with django-debug-toolbar or `connection.queries`.', 'Add `assertNumQueries` tests on hot endpoints.', 'Use `select_related` for FKs and `prefetch_related` for to-many.', 'Aggregate in the DB, paginate large lists, add indexes for filtered columns.'],
    mistakes: ['Looping and calling `.count()` or `.filter()` inside the loop.', 'Using `len(qs)` when `qs.count()` is enough (or the reverse after you already loaded it).', 'Serializing nested relations (DRF) without prefetching.'],
    bad: { title: 'N+1 queries', lang: 'python', src: `def order_list(request):
    orders = Order.objects.all()
    data = [{"id": o.id, "customer": o.customer.name,
             "items": o.items.count()} for o in orders]   # 1 + N + N queries
    return JsonResponse(data, safe=False)` },
    code: { title: 'Constant number of queries', lang: 'python', src: `from django.db.models import Count

def order_list(request):
    orders = (Order.objects
              .select_related("customer")
              .annotate(item_count=Count("items")))
    data = [{"id": o.id, "customer": o.customer.name,
             "items": o.item_count} for o in orders]     # 1 query
    return JsonResponse(data, safe=False)` },
    interview: '“How do you fix N+1 in Django?” Name `select_related` vs `prefetch_related`, explain when each applies, mention annotate for counts, and how you would detect it (debug toolbar, `assertNumQueries`).',
    quiz: { q: 'An Order has a ForeignKey to Customer. Which call loads orders and their customers in a single SQL query?', options: ['Order.objects.prefetch_related("customer")', 'Order.objects.select_related("customer")', 'Order.objects.only("customer")', 'Order.objects.all().distinct()'], answer: 1, why: '`select_related` follows the foreign key with a JOIN. `prefetch_related` would work but uses two queries, which is the right tool for many-to-many and reverse relations.' },
  },
  {
    id: 'transactions-races', n: 7, cat: 'django', icon: '🏦', title: 'Transactions & race conditions',
    tagline: 'Two requests read the same row, both write, and one update silently disappears.',
    problem: 'Two customers buy the last ticket at the same instant. Both see `stock = 1`, both write `stock = 0`, and you sell the ticket twice.',
    why: [
      'Any read-modify-write on shared data is a race. Payments, inventory, counters and wallets all hit this, and it only appears under concurrency, so tests rarely catch it.',
      'Django gives you the tools (`atomic`, `F()`, `select_for_update`), but you must know which problem each one solves.',
    ],
    demo: {
      title: 'Lost update vs row lock',
      code: ['# Request A and B run at the same time', 'p = Product.objects.get(id=1)   # stock = 1', 'if p.stock > 0:', '    p.stock -= 1', '    p.save()', '', '# fix', 'with transaction.atomic():', '    p = Product.objects.select_for_update().get(id=1)', '    ...'],
      frames: [
        { hl: 1, note: 'A reads `stock = 1`. B also reads `stock = 1` a moment later.', out: 'A sees 1   B sees 1' },
        { hl: 2, note: 'Both pass the `stock > 0` check, because neither has written yet.', out: 'A: ok   B: ok' },
        { hl: 4, note: 'A saves 0. B saves 0. **Two tickets sold, stock only dropped by one.**', out: 'sold: 2   stock: 0   OVERSOLD' },
        { hl: 8, note: '`select_for_update()` inside `atomic()` **locks the row**. B must wait until A commits.', out: 'A holds lock   B waiting' },
        { hl: 9, note: 'A decrements and commits. B then reads the fresh `stock = 0` and correctly refuses.', out: 'sold: 1   B: sold out' },
        { hl: 3, note: 'For simple counters, skip the read entirely: `Product.objects.filter(id=1, stock__gt=0).update(stock=F("stock") - 1)` is **one atomic SQL statement**.', out: 'UPDATE ... SET stock = stock - 1 WHERE stock > 0' },
      ],
    },
    tryIt: ['Step to the oversell and say which line allowed it.', 'Compare the lock approach with the single `UPDATE ... F()` approach: which is simpler?'],
    idea: [
      '`transaction.atomic()` groups statements so they all commit or all roll back. On its own it does **not** stop two transactions reading the same old value (that depends on isolation level).',
      '`select_for_update()` takes a row lock until the transaction ends; `F()` pushes the arithmetic into SQL; **optimistic locking** (a version column and `WHERE version = n`) avoids locks and retries on conflict.',
      'Use `transaction.on_commit(callback)` to send emails or enqueue Celery tasks **only after** the data is really committed. `ATOMIC_REQUESTS = True` wraps each request in a transaction.',
    ],
    terms: [
      { t: 'Atomicity', d: 'All statements succeed or none do.' },
      { t: 'Race condition', d: 'Outcome depends on the timing of concurrent operations.' },
      { t: 'Pessimistic lock', d: 'Lock first (`select_for_update`), then work.' },
      { t: 'Optimistic lock', d: 'Work freely, detect conflict at write time, retry.' },
    ],
    defend: ['Do read-modify-write with `F()` or inside `select_for_update`.', 'Wrap multi-step changes in `atomic()`.', 'Use unique constraints as the last line of defence.', 'Use `on_commit` for side effects; keep transactions short.'],
    mistakes: ['Reading a value into Python, changing it, and saving it back.', 'Sending the confirmation email inside the transaction, then rolling back.', 'Holding a lock while calling a slow external API.'],
    bad: { title: 'Read-modify-write race', lang: 'python', src: `def buy(product_id):
    p = Product.objects.get(id=product_id)
    if p.stock > 0:
        p.stock -= 1         # two requests can both get here
        p.save()
        Order.objects.create(product=p)` },
    code: { title: 'Locked and atomic', lang: 'python', src: `from django.db import transaction

def buy(product_id):
    with transaction.atomic():
        p = Product.objects.select_for_update().get(id=product_id)
        if p.stock == 0:
            raise SoldOut()
        p.stock -= 1
        p.save(update_fields=["stock"])
        order = Order.objects.create(product=p)
        transaction.on_commit(lambda: send_receipt.delay(order.id))` },
    interview: '“How do you prevent overselling?” Compare `F()` single-statement updates, `select_for_update`, optimistic versioning and DB constraints, then state when you would pick each (hot row vs low contention).',
    quiz: { q: 'Which statement is the safest way to decrement stock without a read-modify-write race?', options: ['p.stock -= 1; p.save()', 'Product.objects.filter(id=1, stock__gt=0).update(stock=F("stock") - 1)', 'cache.set("stock", cache.get("stock") - 1)', 'Wrap the code in try/except'], answer: 1, why: 'The `UPDATE ... SET stock = stock - 1 WHERE stock > 0` runs as one atomic SQL statement, so concurrent requests cannot read stale values.' },
  },
  {
    id: 'request-lifecycle', n: 8, cat: 'django', icon: '🛣️', title: 'Request lifecycle & middleware',
    tagline: 'What happens between the browser’s request and your view, and back again.',
    problem: 'A custom auth check works on most pages but is skipped on one. A teammate adds logging that runs in the wrong order. Nobody can say where a request actually travels.',
    why: [
      'Knowing the pipeline lets you put cross-cutting code (auth, CORS, rate limits, request IDs) in the right place and debug “why did this view not run?”.',
      'It also explains WSGI vs ASGI, the foundation of deployment choices (gunicorn, uvicorn, Daphne).',
    ],
    demo: {
      title: 'Follow one request through Django',
      code: ['# settings.py', 'MIDDLEWARE = [', "  'SecurityMiddleware',", "  'SessionMiddleware',", "  'CsrfViewMiddleware',", "  'AuthenticationMiddleware',", ']', '', '# urls.py -> view -> template/JSON'],
      frames: [
        { hl: 1, note: 'The server (gunicorn/uvicorn) hands the HTTP request to Django through **WSGI or ASGI** as an `HttpRequest`.', out: 'HttpRequest created' },
        { hl: 2, note: 'Middleware runs **top to bottom** on the way in. Each can modify the request or stop it early with its own response.', out: 'SecurityMiddleware: ok' },
        { hl: 4, note: '`CsrfViewMiddleware` rejects unsafe POSTs without a valid token. Short-circuit: the view never runs.', out: 'CSRF token valid' },
        { hl: 5, note: '`AuthenticationMiddleware` attaches `request.user` from the session.', out: 'request.user = alice' },
        { hl: 8, note: 'The URL resolver matches the path, then the **view** runs, usually touching the ORM and a serializer or template.', out: 'view(request) -> HttpResponse' },
        { hl: 1, note: 'The response travels **bottom to top** through the same middleware (they can add headers or log), then back to the client.', out: '200 OK' },
      ],
    },
    tryIt: ['Which step could return a response before any view runs?', 'Why does middleware order matter (e.g. Authentication needs Session first)?'],
    idea: [
      '**Middleware** is an onion: each layer wraps the next. It wraps the whole request/response, so it suits cross-cutting concerns. Per-view concerns belong in **decorators** (`login_required`), and per-object rules in permission classes (DRF).',
      '**WSGI** is synchronous (one request per worker thread/process). **ASGI** allows async views, WebSockets and long-lived connections. Django supports both; async views need an ASGI server.',
      '**Signals** (`post_save`, etc.) react to model events but make flow hard to follow. Prefer explicit service functions, and use signals sparingly.',
    ],
    terms: [
      { t: 'WSGI / ASGI', d: 'Standard interfaces between Python web apps and servers (sync / async).' },
      { t: 'Middleware', d: 'Hook layer that wraps every request and response.' },
      { t: 'URLconf', d: 'Maps URL patterns to views.' },
      { t: 'CSRF token', d: 'Per-session secret proving a form post came from your own site.' },
    ],
    defend: ['Keep middleware small and fast: it runs on every request.', 'Order matters: Security first, Session before Auth.', 'Use `request.id` / correlation IDs in a logging middleware.', 'Run gunicorn (WSGI) or uvicorn/Daphne (ASGI) behind nginx or a load balancer, never `runserver`.'],
    mistakes: ['Doing heavy DB work in middleware for every request.', 'Disabling CSRF globally to “fix” an error.', 'Using `runserver` in production.'],
    bad: { title: 'Auth check copied into some views', lang: 'python', src: `def report(request):
    if not request.user.is_authenticated:   # forgotten in 3 other views
        return redirect("login")
    ...` },
    code: { title: 'Enforce once, centrally', lang: 'python', src: `# middleware.py
class RequireLoginMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        if not request.user.is_authenticated and request.path not in PUBLIC_PATHS:
            return redirect("login")
        response = self.get_response(request)   # next layer / view
        response["X-Request-ID"] = request.id
        return response` },
    interview: '“Walk me through a Django request.” Server (WSGI/ASGI), middleware down, URL resolver, view (ORM, serializer), middleware back up, response. Add: where CSRF and auth live, and sync vs async trade-offs.',
    quiz: { q: 'In what order does Django run middleware for the response?', options: ['Same order as the request', 'Reverse order of the request', 'Random', 'Only the first one'], answer: 1, why: 'Middleware forms an onion: requests pass top to bottom, and responses unwind bottom to top.' },
  },
  {
    id: 'safe-migrations', n: 9, cat: 'django', icon: '🧱', title: 'Zero-downtime migrations',
    tagline: 'A schema change that works on your laptop can lock a production table for minutes.',
    problem: 'You add a NOT NULL column to a 50-million-row table. The migration holds a lock, requests queue up, and the site is down. Worse, the old code (still running during the deploy) crashes because it does not know the new column.',
    why: [
      'During a rolling deploy, **old and new code run at the same time against the same database**. Every migration must work for both versions.',
      'Migrations are the riskiest part of a Django release, which is why CI/CD questions often include “how do you deploy schema changes safely?”.',
    ],
    demo: {
      title: 'Expand, migrate, contract',
      code: ['# Goal: rename user.name -> user.full_name', '', '# Release 1 (expand)', 'full_name = CharField(null=True)', '# code writes to both fields', '', '# Release 2 (backfill)', 'RunPython(copy_name_to_full_name)  # in batches', '', '# Release 3 (switch + contract)', '# read full_name, then drop name'],
      frames: [
        { hl: 3, note: '**Expand**: add the new column as nullable. This is fast and old code ignores it. A plain rename would break old servers instantly.', out: 'old code: fine   new code: fine' },
        { hl: 4, note: 'Deploy code that **writes both** columns, so new data is never missed.', out: 'writes -> name + full_name' },
        { hl: 7, note: '**Backfill** old rows in small batches (not one giant UPDATE) to avoid long locks and replication lag.', out: 'batch 1..N of 10,000 rows' },
        { hl: 10, note: 'Deploy code that reads `full_name`. Both columns still exist, so a **rollback is safe**.', out: 'reads -> full_name' },
        { hl: 10, note: '**Contract**: in a later release, drop the old column once nothing uses it.', out: 'ALTER TABLE DROP COLUMN name' },
      ],
    },
    tryIt: ['Find the step where a rollback would still be safe.', 'Why is the backfill separate from the column creation?'],
    idea: [
      'Split risky changes across releases: **expand** (additive, backwards compatible), **migrate data**, **contract** (remove old). Never combine a destructive change with the deploy that stops using it.',
      'On PostgreSQL, add indexes with `AddIndexConcurrently`, add constraints as `NOT VALID` then validate, and avoid rewriting big tables. Set a `lock_timeout` so a migration fails fast instead of queuing the whole site.',
      'Keep migrations in version control, never edit applied ones, use `makemigrations --check` in CI to catch missing migrations, and test them against a copy of production-sized data.',
    ],
    terms: [
      { t: 'Backwards compatible', d: 'Old code still works with the new schema.' },
      { t: 'RunPython', d: 'Migration operation for data changes.' },
      { t: 'CONCURRENTLY', d: 'PostgreSQL option to build an index without blocking writes.' },
      { t: 'lock_timeout', d: 'Give up if a lock cannot be taken quickly.' },
    ],
    defend: ['Make every migration compatible with the previous release.', 'Backfill in batches, outside the schema migration.', 'Create indexes concurrently on large tables.', 'Run `makemigrations --check` and a migration dry run in CI.'],
    mistakes: ['Renaming or dropping a column in the same release that stops using it.', 'Adding NOT NULL with no default on a big table.', 'Running a data migration that updates millions of rows in one transaction.'],
    bad: { title: 'Locks the table and breaks old code', lang: 'python', src: `operations = [
    migrations.RenameField("user", "name", "full_name"),       # old servers crash
    migrations.AddField("user", "plan", models.CharField(max_length=20)),  # NOT NULL, rewrite
]` },
    code: { title: 'Additive, then batched', lang: 'python', src: `operations = [
    migrations.AddField("user", "plan",
        models.CharField(max_length=20, null=True)),      # fast, compatible
    AddIndexConcurrently("user",
        models.Index(fields=["plan"], name="user_plan_idx")),
]
# next release: backfill in batches, then add NOT NULL constraint` },
    interview: '“How do you rename a column with zero downtime?” Describe expand/contract across three releases, batched backfills, concurrent indexes, and why old and new code must both work during the rollout.',
    quiz: { q: 'Why is renaming a column in one migration risky during a rolling deploy?', options: ['Django forbids renames', 'Old application servers still query the old column name and fail', 'The database cannot rename columns', 'It makes backups invalid'], answer: 1, why: 'While the deploy rolls out, old code keeps running against the new schema. Use expand/contract so both versions work.' },
  },
  {
    id: 'celery-idempotency', n: 10, cat: 'django', icon: '📬', title: 'Celery tasks, retries & idempotency',
    tagline: 'Move slow work off the request, and make sure running it twice is harmless.',
    problem: 'Your signup view sends email, resizes an avatar and calls a CRM API, so the user waits 8 seconds. You move it to a background task, then a retry charges a card twice.',
    why: [
      'Background workers (Celery, RQ, Dramatiq, or ARQ for FastAPI) are in almost every production backend. Interviewers ask about retries, failure handling and duplicate execution.',
      'Queues are **at-least-once**: a task can run more than once. If it is not idempotent, retries create duplicate emails, charges or rows.',
    ],
    demo: {
      title: 'A retried task with and without an idempotency key',
      code: ['@shared_task(bind=True, max_retries=3)', 'def charge(self, order_id):', '    order = Order.objects.get(id=order_id)', '    if order.paid:            # idempotency guard', '        return', '    gateway.charge(order.total)', '    order.paid = True', '    order.save()'],
      frames: [
        { hl: 1, note: 'The view calls `charge.delay(order.id)` and returns immediately. Only the **id** goes on the queue, not the whole object.', out: 'queue: [charge(42)]' },
        { hl: 5, note: 'A worker takes the task and charges the card.', out: 'gateway: charged $50' },
        { hl: 5, note: 'The worker crashes (or the network drops) **before saving `paid = True`**. The broker redelivers the task.', out: 'worker died after charge' },
        { hl: 3, note: 'Second run: without a guard it would charge again. Here the check would catch it only if `paid` was saved, so the real fix is to also send an **idempotency key** to the gateway.', out: 'risk: double charge' },
        { hl: 5, note: '`gateway.charge(order.total, idempotency_key=f"order-{order.id}")` makes the provider return the first result for a repeat call.', out: 'gateway: same charge returned' },
        { hl: 0, note: 'Use `max_retries` with **exponential backoff** for transient errors, and a dead-letter or alert path for permanent failures.', out: 'retry in 2s, 4s, 8s ...' },
      ],
    },
    tryIt: ['Find the exact moment a duplicate becomes possible.', 'Why pass the order id rather than the order object?'],
    idea: [
      'Celery needs a **broker** (Redis or RabbitMQ) and optional result backend. Tasks should be small, take simple serialisable arguments (ids, not model instances), and be **idempotent**.',
      'Use `acks_late` carefully (more reliable, but means possible duplicates), `retry_backoff=True` with jitter, time limits, and `transaction.on_commit` so a task never runs before its data is committed.',
      'Celery Beat schedules periodic jobs. Monitor queue length and task failures (Flower, Prometheus), and run separate queues so slow tasks do not starve urgent ones.',
    ],
    terms: [
      { t: 'Broker', d: 'Message store that holds queued tasks (Redis, RabbitMQ).' },
      { t: 'At-least-once', d: 'Delivery guarantee that may repeat a message.' },
      { t: 'Idempotent', d: 'Running it many times has the same effect as once.' },
      { t: 'Backoff + jitter', d: 'Increasing, randomised retry delays to avoid stampedes.' },
    ],
    defend: ['Pass ids, load fresh data inside the task.', 'Make tasks idempotent (guards, unique keys, provider idempotency keys).', 'Retry only transient errors, with backoff and a cap.', 'Monitor queues; route slow work to its own queue.'],
    mistakes: ['Enqueuing inside a transaction that later rolls back, or before it commits.', 'Passing large objects or model instances as arguments.', 'Infinite retries on a permanent error.'],
    bad: { title: 'Runs before commit, not idempotent', lang: 'python', src: `with transaction.atomic():
    order = Order.objects.create(...)
    charge.delay(order)             # task may run before commit; object not serialisable

@shared_task
def charge(order):
    gateway.charge(order.total)     # retried => charged twice` },
    code: { title: 'After commit, idempotent, with backoff', lang: 'python', src: `with transaction.atomic():
    order = Order.objects.create(...)
    transaction.on_commit(lambda: charge.delay(order.id))

@shared_task(bind=True, autoretry_for=(GatewayTimeout,),
             retry_backoff=True, max_retries=5)
def charge(self, order_id):
    order = Order.objects.get(id=order_id)
    if order.paid:
        return
    gateway.charge(order.total, idempotency_key=f"order-{order.id}")
    Order.objects.filter(id=order_id).update(paid=True)` },
    interview: '“Your Celery task ran twice. What now?” Explain at-least-once delivery, idempotency keys and guards, `on_commit`, backoff, and how you would monitor failures and dead letters.',
    quiz: { q: 'Why should a Celery task receive `order_id` instead of the `order` object?', options: ['Ids are faster to compare', 'Data may be stale or unserialisable; loading fresh by id inside the task is safer', 'Celery forbids objects at runtime', 'It uses less disk'], answer: 1, why: 'By the time the worker runs, the object may have changed. Passing a small id and reloading gives fresh data and keeps messages tiny and serialisable.' },
  },
];
