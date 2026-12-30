/* Django lessons 37-43: models, queries, auth, signals, caching, class-based views and deployment settings. */
export const DJ2 = [
  {
    id: 'models-relationships', n: 37, cat: 'django', icon: '🧩', title: "Models and relationships",
    tagline: "A model is a table. ForeignKey, OneToOne and ManyToMany describe how tables connect, and on_delete decides what happens when a row disappears.",
    problem: "You delete an author and every one of their books vanishes. Or you try to delete a category and get a ProtectedError. Or you need to store the date a student joined a course, but a plain ManyToMany has no place for it.",
    why: [
      "\"Explain ForeignKey, OneToOne and ManyToMany, and what on_delete does\" is a standard Django question, and the choices decide whether your data stays consistent.",
      "Good models make queries simple, fast and correct. Bad ones cause the N+1 and integrity bugs you fix later.",
    ],
    demo: {
      title: "From model classes to tables",
      code: ["class Author(models.Model):", "    name = models.CharField(max_length=100)", "", "class Book(models.Model):", "    author = models.ForeignKey(Author, on_delete=models.CASCADE, related_name=\"books\")", "    tags = models.ManyToManyField(\"Tag\")", "", "author.books.all()", "author.delete()"],
      frames: [
        { hl: 0, note: "Each model class becomes a **table**. Each field becomes a column. Django adds an `id` primary key.", out: "table app_author (id, name)" },
        { hl: 4, note: "A **ForeignKey** puts an `author_id` column on the **many** side (Book), pointing at the author. Django also indexes it.", out: "table app_book (id, author_id -> app_author)" },
        { hl: 5, note: "A **ManyToManyField** creates a hidden **join table** with one row per pair. Use `through=` when the link needs its own data.", out: "table app_book_tags (book_id, tag_id)" },
        { hl: 7, note: "`related_name=\"books\"` names the reverse side, so `author.books.all()` returns that author's books. Without it the name is `book_set`.", out: "SELECT ... FROM app_book WHERE author_id = 1" },
        { hl: 8, note: "`on_delete=CASCADE` deletes the author **and all their books**. `PROTECT` would refuse, and `SET_NULL` would keep the books with author_id NULL.", out: "DELETE books, then DELETE author" },
      ],
    },
    tryIt: ["Step to line 4 and find which table gets the foreign key column.", "Think: which on_delete would you use for Order -> Customer, and why?"],
    idea: [
      "**ForeignKey** is many-to-one (many books, one author). **OneToOneField** is a ForeignKey that must be unique (a User and its Profile). **ManyToManyField** links many to many through a join table.",
      "**on_delete** is required: `CASCADE` (delete children), `PROTECT` (refuse), `SET_NULL` (needs null=True), `SET_DEFAULT`, `DO_NOTHING` (leave it to the database). Pick by what the data means, not by habit.",
      "`class Meta` adds **constraints and indexes**: `UniqueConstraint`, `CheckConstraint`, `indexes`, `ordering`. Put rules in the database so bad data cannot get in from any code path.",
    ],
    terms: [
      { t: "ForeignKey", d: "Many-to-one link stored as a column holding the other row's id." },
      { t: "related_name", d: "Name of the reverse accessor on the target model." },
      { t: "through model", d: "An explicit join model for a ManyToMany that carries extra fields." },
      { t: "on_delete", d: "Rule for what happens to this row when the referenced row is deleted." },
    ],
    defend: ["Set `related_name` on every relation so reverse lookups read well.", "Use `PROTECT` for important references such as order -> customer, `CASCADE` for true ownership.", "Add `UniqueConstraint` and `CheckConstraint` in `Meta` for rules the database can enforce.", "Index the fields you filter and sort by."],
    mistakes: ["Leaving the default `CASCADE` everywhere and deleting more than intended.", "Using a plain ManyToMany when the relationship needs data such as `joined_at`.", "Forgetting `null=True` with `SET_NULL`.", "Putting business rules only in Python, so a script or admin edit can break them."],
    bad: { title: "No explicit rules, no extra data", lang: "python", src: `class Enrollment(models.Model):
    student = models.ForeignKey(Student, on_delete=models.CASCADE)
    course = models.ForeignKey(Course, on_delete=models.CASCADE)
    # the same student can enroll twice; deleting a course destroys history` },
    code: { title: "Through model with a database constraint", lang: "python", src: `class Course(models.Model):
    title = models.CharField(max_length=100)
    students = models.ManyToManyField("Student", through="Enrollment", related_name="courses")

class Enrollment(models.Model):
    student = models.ForeignKey("Student", on_delete=models.PROTECT)
    course = models.ForeignKey(Course, on_delete=models.PROTECT)
    joined_at = models.DateField(auto_now_add=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["student", "course"], name="one_enrollment")]` },
    interview: "“What are the on_delete options? When would you use a through model?” Answer: CASCADE removes dependants, PROTECT blocks deletion, SET_NULL keeps rows with NULL. Use a through model when the relationship has its own attributes, such as a joined date or a role.",
    quiz: { q: "You want to forbid deleting a Customer who still has Orders. Which on_delete on Order.customer?", options: ["CASCADE", "PROTECT", "SET_NULL", "DO_NOTHING"], answer: 1, why: "PROTECT raises ProtectedError when you try to delete a referenced row, so customers with orders cannot be deleted by accident." },
  },

  {
    id: 'orm-query-tools', n: 38, cat: 'django', icon: '🔎', title: "Q objects, annotate, aggregate and bulk operations",
    tagline: "Let the database do the filtering, counting and updating instead of looping in Python.",
    problem: "A report loads 200,000 orders into Python to sum them and count by status, then saves them one by one. It takes minutes and uses gigabytes. The same work is a handful of SQL queries.",
    why: [
      "Interviewers ask how you would do OR conditions, group-by, totals and mass updates, and whether you know the difference between `annotate` and `aggregate`.",
      "These tools are the difference between a view that takes 40 ms and one that takes 40 seconds.",
    ],
    demo: {
      title: "What each ORM call becomes in SQL",
      code: ["Order.objects.filter(Q(status=\"paid\") | Q(status=\"shipped\"))", "Order.objects.aggregate(total=Sum(\"amount\"))", "Customer.objects.annotate(n=Count(\"orders\")).filter(n__gt=5)", "Order.objects.values(\"status\").annotate(c=Count(\"id\"))", "Order.objects.bulk_create(new_orders)", "Order.objects.filter(status=\"new\").update(status=\"paid\")"],
      frames: [
        { hl: 0, note: "A **Q object** builds OR, AND and NOT conditions. Plain `filter(a=1, b=2)` can only AND.", out: "WHERE status = 'paid' OR status = 'shipped'" },
        { hl: 1, note: "`aggregate` collapses **all rows into one result**, returned as a dict.", out: "SELECT SUM(amount) -> {'total': 98200}" },
        { hl: 2, note: "`annotate` adds a computed value **to every row** (here, how many orders each customer has), and you can filter on it.", out: "GROUP BY customer ... HAVING COUNT > 5" },
        { hl: 3, note: "`values(...)` then `annotate(...)` means **GROUP BY**: one row per status with its count.", out: "[{'status': 'paid', 'c': 120}, ...]" },
        { hl: 4, note: "`bulk_create` inserts many rows in **one or a few queries**. It skips `save()` and signals.", out: "INSERT ... VALUES (...), (...), (...)" },
        { hl: 5, note: "`update` changes many rows in **one query without loading them**. It also skips `save()` and signals.", out: "UPDATE order SET status='paid' WHERE status='new'" },
      ],
    },
    tryIt: ["Step through and note which calls return one dict and which return rows.", "Which two calls skip model `save()` and signals?"],
    idea: [
      "**Q objects** combine conditions with `|` (OR), `&` (AND) and `~` (NOT). **F expressions** refer to other columns in the same row or compute in SQL.",
      "**`aggregate`** returns a single summary (Sum, Avg, Count, Min, Max). **`annotate`** adds a per-row (or per-group) value. `values().annotate()` groups.",
      "**Bulk methods** (`bulk_create`, `bulk_update`, `update`, `delete`) work in few queries but bypass `save()` and signals. Use `only()`/`defer()` to load fewer columns and `exists()` instead of `len()` or `count()` when you just need to know if any row exists.",
    ],
    terms: [
      { t: "Q object", d: "A composable condition used for OR, AND, NOT in filters." },
      { t: "aggregate()", d: "One summary over the whole queryset, returned as a dict." },
      { t: "annotate()", d: "Add a computed field to each row or group." },
      { t: "bulk_create()", d: "Insert many objects with few queries; skips save() and signals." },
    ],
    defend: ["Push counting, summing and grouping into the database.", "Use `update()` and `bulk_update()` for mass changes.", "Use `exists()` for existence checks and `count()` when you only need the number.", "Use `values()` / `values_list()` when you do not need full model objects."],
    mistakes: ["Looping over all rows in Python to total or count them.", "Calling `save()` in a loop for thousands of rows.", "Using `len(qs)` just to see if anything exists.", "Expecting signals or `save()` overrides to run on `update()` or `bulk_create()`."],
    bad: { title: "Python does the database's job", lang: "python", src: `total = 0
by_status = {}
for o in Order.objects.all():                # loads every row
    total += o.amount
    by_status[o.status] = by_status.get(o.status, 0) + 1
for o in Order.objects.filter(status="new"):
    o.status = "paid"
    o.save()                                  # one UPDATE per row` },
    code: { title: "A few SQL queries instead", lang: "python", src: `from django.db.models import Count, Q, Sum

stats = Order.objects.aggregate(total=Sum("amount"))
by_status = Order.objects.values("status").annotate(c=Count("id"))

big_spenders = Customer.objects.annotate(n=Count("orders")).filter(n__gt=5)
open_orders = Order.objects.filter(Q(status="new") | Q(status="paid"))

Order.objects.filter(status="new").update(status="paid")   # one UPDATE` },
    interview: "“What is the difference between annotate and aggregate?” Answer: aggregate returns one dict summarising the whole queryset; annotate attaches a computed value to each row or group. Mention that bulk update and create skip signals and save().",
    quiz: { q: "Which call returns a single dictionary summarising all matching rows?", options: ["annotate()", "values()", "aggregate()", "filter()"], answer: 2, why: "aggregate() collapses the queryset into one dict such as {'total': 98200}. annotate() keeps one row per object." },
  },

  {
    id: 'auth-sessions-csrf', n: 39, cat: 'django', icon: '🔐', title: "Authentication, sessions, permissions and CSRF",
    tagline: "A cookie identifies the session, a middleware turns it into request.user, and a token proves a form post really came from your site.",
    problem: "A logged-in user visits a malicious page that silently submits a money-transfer form to your site. Their browser sends the session cookie automatically, so without protection the transfer goes through.",
    why: [
      "Security and auth are asked in almost every Django interview: how login works, what a session is, what CSRF is and how Django stops it.",
      "It also shows you can separate **authentication** (who are you) from **authorisation** (what may you do).",
    ],
    demo: {
      title: "What happens to a POST from a logged-in browser",
      code: ["POST /transfer   Cookie: sessionid=abc   X-CSRFToken: t0k3n", "SessionMiddleware -> load session abc", "AuthenticationMiddleware -> request.user = User(42)", "CsrfViewMiddleware -> token matches?", "@login_required -> anonymous? go to login", "@permission_required(\"bank.add_transfer\")", "view runs"],
      frames: [
        { hl: 0, note: "The browser sends the **session cookie** automatically, plus a CSRF token the page included in the form or header.", out: "request arrives" },
        { hl: 1, note: "`SessionMiddleware` uses the `sessionid` cookie to load the stored session data (database, cache or signed cookie).", out: "session = {_auth_user_id: 42}" },
        { hl: 2, note: "`AuthenticationMiddleware` reads the user id from the session and sets **`request.user`** lazily.", out: "request.user = User(42)" },
        { hl: 3, note: "`CsrfViewMiddleware` checks that unsafe methods (POST, PUT, DELETE) carry a token matching the CSRF cookie. A forged form from another site does not have it: **403**.", out: "token ok -> continue" },
        { hl: 4, note: "`@login_required` is **authentication**: no user means redirect to the login page.", out: "user is authenticated" },
        { hl: 5, note: "`@permission_required` is **authorisation**: the user needs this permission (otherwise redirect, or 403 with `raise_exception=True`).", out: "permission granted" },
        { hl: 6, note: "Only now does your view run, with `request.user` trustworthy.", out: "transfer executes" },
      ],
    },
    tryIt: ["Step to line 3 and think what an attacker's page is missing.", "Which line is authentication and which is authorisation?"],
    idea: [
      "**Sessions**: the server stores state and gives the browser a random `sessionid` cookie. Each request carries it; `request.user` is derived from it. Use `HttpOnly`, `Secure` and `SameSite` cookie settings.",
      "**CSRF** protection: a secret token must accompany unsafe requests, and a cross-site page cannot read it. Use `{% csrf_token %}` in forms and the `X-CSRFToken` header for AJAX. Do not disable it with `@csrf_exempt` unless the endpoint uses non-cookie auth.",
      "**Permissions**: models get add/change/delete/view permissions; check them with `user.has_perm`, decorators, mixins (`LoginRequiredMixin`, `PermissionRequiredMixin`) or groups. APIs often use tokens or JWT instead of sessions.",
    ],
    terms: [
      { t: "Session", d: "Server-side state tied to a random id stored in a cookie." },
      { t: "CSRF", d: "Cross-site request forgery: a hostile site makes the victim's browser send an authenticated request." },
      { t: "Authentication", d: "Proving who the user is." },
      { t: "Authorisation", d: "Deciding what that user may do." },
    ],
    defend: ["Keep CSRF middleware on and put `{% csrf_token %}` in every POST form.", "Set `SESSION_COOKIE_SECURE`, `CSRF_COOKIE_SECURE` and use `HttpOnly` cookies.", "Check permissions in the view or mixin, not only by hiding buttons.", "Use `django.contrib.auth` password hashing; never store raw passwords."],
    mistakes: ["Sprinkling `@csrf_exempt` to \"fix\" a 403 instead of sending the token.", "Treating a hidden link as security: users can still call the URL.", "Checking login but not ownership (user 1 can open user 2's order by id).", "Putting secrets or large data in a signed-cookie session."],
    bad: { title: "Logged in, but anyone's order is readable", lang: "python", src: `@login_required
@csrf_exempt                       # silences the 403 instead of fixing it
def order_detail(request, order_id):
    order = Order.objects.get(pk=order_id)     # no owner check
    return JsonResponse(order.to_dict())` },
    code: { title: "Authenticated, authorised and owner-checked", lang: "python", src: `from django.contrib.auth.decorators import login_required, permission_required
from django.shortcuts import get_object_or_404

@login_required
@permission_required("shop.view_order", raise_exception=True)
def order_detail(request, order_id):
    order = get_object_or_404(Order, pk=order_id, customer=request.user)   # owner only
    return JsonResponse(order.to_dict())

# template: <form method="post">{% csrf_token %} ... </form>` },
    interview: "“What is CSRF and how does Django prevent it?” Answer: an attacker's page makes the victim's browser send an authenticated request; Django requires a secret token (in the form or X-CSRFToken header) that the attacker cannot read, and rejects unsafe requests without it. Also mention authentication versus authorisation.",
    quiz: { q: "Which line best protects against a forged POST sent from another website?", options: ["@login_required", "A matching CSRF token on the request", "HTTPS only", "Hiding the form button"], answer: 1, why: "The browser attaches the session cookie to the forged request, so login alone does not help. The CSRF token, which the other site cannot read, is what proves the request came from your page." },
  },

  {
    id: 'signals-on-commit', n: 40, cat: 'django', icon: '📡', title: "Signals, and why on_commit is safer",
    tagline: "Signals run your code when models change, but silently, synchronously and sometimes before the data is committed.",
    problem: "A post_save signal sends a confirmation email. Then the transaction rolls back and the customer got an email for an order that does not exist. Another day bulk_create adds 5,000 orders and no emails go out at all.",
    why: [
      "Signals are a classic \"useful but dangerous\" Django feature. Interviewers want to hear the trade-offs and what you would use instead.",
      "It tests your grasp of **transactions** and **hidden control flow** in real systems.",
    ],
    demo: {
      title: "A post_save signal, and what it misses",
      code: ["@receiver(post_save, sender=Order)", "def notify(sender, instance, created, **kw):", "    if created:", "        send_confirmation(instance)", "", "Order.objects.create(user=u)", "Order.objects.bulk_create(many)", "Order.objects.filter(pk=1).update(status=\"paid\")", "transaction.on_commit(lambda: send_confirmation(o))"],
      frames: [
        { hl: 0, note: "`@receiver` registers `notify` to run after any `Order` is saved with `save()`.", out: "receiver registered" },
        { hl: 5, note: "`create()` calls `save()`, so Django sends `post_save` **synchronously**, inside the same request and transaction.", out: "post_save -> notify() runs" },
        { hl: 3, note: "The email goes out **now**, even though the transaction has not committed. If it later rolls back, the email was wrong.", out: "email sent (maybe too early)" },
        { hl: 6, note: "`bulk_create` does **not** send `post_save`, so no receiver runs for these 5,000 orders.", out: "no signals" },
        { hl: 7, note: "`update()` also skips `save()` and signals.", out: "no signals" },
        { hl: 8, note: "`transaction.on_commit` runs the callback **only after a successful commit**. It is the safe place for emails, tasks and webhooks.", out: "runs after commit" },
      ],
    },
    tryIt: ["Step to line 3 and decide what happens if the transaction rolls back afterwards.", "Which calls never trigger post_save?"],
    idea: [
      "Signals let one part of the app react to events elsewhere: `pre_save`, `post_save`, `post_delete`, `m2m_changed`, `request_finished`. They are **synchronous** and run in the caller's transaction.",
      "They **hide control flow**: reading `Order.save()` does not show that an email is sent. They are skipped by `bulk_create`, `update` and raw SQL. A slow or failing receiver breaks the save.",
      "Prefer an **explicit service function** (`place_order(...)`) that does the work, with `transaction.on_commit(...)` to queue a Celery task. Use signals mainly for decoupled, optional reactions, such as cache invalidation.",
    ],
    terms: [
      { t: "Signal", d: "Django's built-in observer: send an event, call registered receivers." },
      { t: "post_save", d: "Sent after a model's `save()`. Not sent by `update()` or `bulk_create()`." },
      { t: "transaction.on_commit", d: "Run a callback after the current transaction commits." },
      { t: "Service function", d: "An explicit function that performs a whole business action in one visible place." },
    ],
    defend: ["Do side effects (email, webhook, task) in `transaction.on_commit`.", "Keep receivers tiny and make them idempotent.", "Prefer explicit service functions for core business flows.", "Put receivers in `signals.py` and connect them in `AppConfig.ready()`."],
    mistakes: ["Sending email inside post_save before the transaction commits.", "Assuming `bulk_create` or `update()` fire signals.", "Heavy work in a receiver, making every save slow.", "Forgetting to import the signals module, so receivers never register."],
    bad: { title: "Email inside the transaction, hidden in a signal", lang: "python", src: `@receiver(post_save, sender=Order)
def notify(sender, instance, created, **kw):
    if created:
        send_confirmation(instance)      # runs before commit; rollback = wrong email` },
    code: { title: "Explicit, and only after commit", lang: "python", src: `from django.db import transaction

def place_order(user, items):
    with transaction.atomic():
        order = Order.objects.create(user=user)
        OrderLine.objects.bulk_create([OrderLine(order=order, **i) for i in items])
        transaction.on_commit(lambda: send_confirmation.delay(order.id))   # after commit
    return order` },
    interview: "“What are the drawbacks of Django signals?” Answer: they are synchronous, hide control flow, run before the transaction commits, and are skipped by bulk operations and update(). Prefer explicit service functions and transaction.on_commit to queue tasks.",
    quiz: { q: "Which call does NOT send post_save for each object?", options: ["Order.objects.create()", "order.save()", "Order.objects.bulk_create([...])", "Order(...).save()"], answer: 2, why: "bulk_create inserts rows in bulk and does not call save() on each object, so post_save is not sent. update() behaves the same way." },
  },

  {
    id: 'django-caching', n: 41, cat: 'django', icon: '🧊', title: "Caching in Django",
    tagline: "Remember expensive results for a while. The hard part is knowing when they are wrong.",
    problem: "The homepage runs 12 queries and a slow aggregation on every visit. Traffic doubles and the database falls over, although the result only changes a few times a day.",
    why: [
      "Caching is the standard answer to \"how do you make this faster?\", and the follow-up is always about invalidation and staleness.",
      "Django has several levels of caching, and choosing the right one shows practical experience.",
    ],
    demo: {
      title: "Cache hit, miss and invalidation",
      code: ["@cache_page(60)", "def home(request): ...", "", "data = cache.get(\"top_products\")", "if data is None:", "    data = expensive_query()", "    cache.set(\"top_products\", data, 300)", "", "cache.delete(\"top_products\")"],
      frames: [
        { hl: 0, note: "`@cache_page(60)` caches the **whole response** of the view for 60 seconds, keyed by URL (and Vary headers).", out: "per-view cache" },
        { hl: 3, note: "The **low-level API** lets you cache any value. First, ask the cache.", out: "cache.get(...)" },
        { hl: 4, note: "Nothing stored yet, so we have a **miss** and must do the work.", out: "None -> miss" },
        { hl: 5, note: "Run the slow query once.", out: "expensive_query() runs" },
        { hl: 6, note: "Store it with a **timeout** (300 s). The next 300 seconds of requests are hits.", out: "cache.set(..., 300)" },
        { hl: 8, note: "When the data changes, **delete the key** so the next request recomputes it. Otherwise users see stale data until the timeout.", out: "invalidated" },
      ],
    },
    tryIt: ["Step through and note when the expensive query runs and when it does not.", "What would make a cached page wrong for one user but right for another?"],
    idea: [
      "Django offers **per-site**, **per-view** (`cache_page`), **template fragment** (`{% cache %}`) and **low-level** (`cache.get/set`) caching. Pick the smallest unit that gives the win.",
      "Choose a shared backend such as **Redis or Memcached** in production. The default `LocMemCache` is **per process**, so with several workers each one has its own cache and invalidation does not reach the others.",
      "Cache only data that is the **same for many users** or tolerates staleness. Use short timeouts, versioned or explicit keys, and invalidate when you change the source. Per-user pages need `Vary: Cookie` or no page cache.",
    ],
    terms: [
      { t: "Cache hit / miss", d: "Value found in the cache, or not found so it must be computed." },
      { t: "Timeout (TTL)", d: "How long an entry stays valid before it expires." },
      { t: "Invalidation", d: "Removing or replacing cached data when the source changes." },
      { t: "LocMemCache", d: "In-memory cache per process, fine for development, not shared between workers." },
    ],
    defend: ["Use Redis or Memcached in production, not LocMemCache.", "Cache expensive, shared, read-heavy data with a sensible timeout.", "Invalidate on write for data that must be fresh.", "Use `cache.get_or_set` to keep the logic short and avoid duplicate code."],
    mistakes: ["Caching a personalised page for everyone (leaking one user's data to another).", "Relying on LocMemCache with several gunicorn workers.", "No invalidation, so stale prices or permissions linger.", "Caching without measuring whether it helps."],
    bad: { title: "Caches a page that shows the current user", lang: "python", src: `@cache_page(600)
def dashboard(request):
    return render(request, "dashboard.html", {"user": request.user})   # next user gets this copy` },
    code: { title: "Cache shared data, invalidate on change", lang: "python", src: `from django.core.cache import cache

def top_products():
    return cache.get_or_set("top_products", lambda: list(expensive_query()), 300)

def update_product(product, **fields):
    for k, v in fields.items():
        setattr(product, k, v)
    product.save()
    cache.delete("top_products")          # next read recomputes` },
    interview: "“How would you cache a slow endpoint in Django, and how do you keep it correct?” Answer: cache the shared result in Redis with a timeout, key it clearly, and invalidate or version it when the underlying data changes. Warn about per-user data and about LocMemCache with multiple workers.",
    quiz: { q: "You run 4 gunicorn workers with the default LocMemCache. What is the problem?", options: ["Nothing, it is shared", "Each worker has its own cache, so values and invalidation differ between workers", "Caching is disabled", "Django uses the database instead"], answer: 1, why: "LocMemCache lives in each process's memory. Worker 1's delete does not remove worker 2's copy, so users can see inconsistent data. Use Redis or Memcached." },
  },

  {
    id: 'cbv-vs-fbv', n: 42, cat: 'django', icon: '🏛️', title: "Function-based vs class-based views",
    tagline: "A function is the simplest view. A class gives you reusable pieces you override, not rewrite.",
    problem: "Ten list pages each repeat the same query, pagination and template code with small differences. Or the opposite: a one-line view is buried under three levels of mixins nobody can follow.",
    why: [
      "\"FBV or CBV, and why?\" is a very common Django question. The honest answer is trade-offs, not a favourite.",
      "It checks whether you understand how generic views and mixins work, including Django REST Framework's views, which use the same ideas.",
    ],
    demo: {
      title: "What a ListView does for one request",
      code: ["urlpatterns = [path(\"books/\", BookList.as_view())]", "", "class BookList(ListView):", "    model = Book", "    paginate_by = 20", "    def get_queryset(self):", "        return super().get_queryset().filter(published=True)"],
      frames: [
        { hl: 0, note: "`as_view()` returns a plain function Django can call. On each request it creates a **new view instance**.", out: "BookList() per request" },
        { hl: 2, note: "`dispatch()` looks at the HTTP method and calls `get()` for a GET. You rarely write this.", out: "dispatch -> get()" },
        { hl: 5, note: "`ListView.get` calls **`get_queryset()`**. This is the hook you override to change which rows are shown.", out: "get_queryset() called" },
        { hl: 6, note: "Calling `super()` and filtering keeps the default behaviour and adds your rule.", out: "Book.objects.filter(published=True)" },
        { hl: 4, note: "The view paginates (20 per page), builds the context and renders `book_list.html`, with `object_list` and `book_list` available.", out: "HTML response" },
      ],
    },
    tryIt: ["Step through and list which methods Django calls for you.", "Where would you add the current user to the template context?"],
    idea: [
      "A **function-based view** is a function `view(request, ...)` returning a response: explicit, easy to read, great for one-off logic.",
      "A **class-based view** splits behaviour into overridable methods (`get_queryset`, `get_context_data`, `form_valid`). **Generic views** (`ListView`, `DetailView`, `CreateView`) and **mixins** (`LoginRequiredMixin`) remove boilerplate for standard pages.",
      "Choose by shape: **CBV** for standard CRUD and reuse, **FBV** for custom flows. Keep the inheritance shallow. The same split exists in DRF: `APIView`, `GenericAPIView` and `ViewSet`.",
    ],
    terms: [
      { t: "as_view()", d: "Turns a class into a callable view function; a new instance is created per request." },
      { t: "dispatch()", d: "Routes the request to get(), post() and so on based on the method." },
      { t: "Mixin", d: "A small class that adds one behaviour, such as login checking." },
      { t: "get_queryset()", d: "Hook that decides which rows a generic view works on." },
    ],
    defend: ["Use generic CBVs for list, detail and CRUD pages.", "Override small hooks rather than `get()` or `post()` directly.", "Use `LoginRequiredMixin` first in the base class list.", "Fall back to a plain function when the flow is unusual."],
    mistakes: ["Storing per-request data on the class instead of `self` (class attributes are shared).", "Deep mixin chains nobody can read.", "Putting `LoginRequiredMixin` after the main view class, so it never runs first.", "Rewriting `get()` instead of overriding `get_queryset()`."],
    bad: { title: "Repeats the same list view again and again", lang: "python", src: `def book_list(request):
    qs = Book.objects.filter(published=True)
    paginator = Paginator(qs, 20)
    page = paginator.get_page(request.GET.get("page"))
    return render(request, "book_list.html", {"page_obj": page})
# ...and the same code for authors, genres, publishers` },
    code: { title: "One generic view with one overridden hook", lang: "python", src: `from django.contrib.auth.mixins import LoginRequiredMixin
from django.views.generic import ListView

class BookList(LoginRequiredMixin, ListView):     # mixin goes first
    model = Book
    paginate_by = 20

    def get_queryset(self):
        return super().get_queryset().filter(published=True).select_related("author")

    def get_context_data(self, **kwargs):
        ctx = super().get_context_data(**kwargs)
        ctx["genres"] = Genre.objects.all()
        return ctx` },
    interview: "“When would you choose a function-based view over a class-based view?” Answer: FBV for simple or unusual logic where explicit code reads best; CBV and generic views for standard CRUD and reuse, overriding hooks like get_queryset. Keep inheritance shallow.",
    quiz: { q: "In a ListView, which method do you override to show only some rows?", options: ["dispatch()", "get_queryset()", "as_view()", "render()"], answer: 1, why: "get_queryset() decides which objects the view lists. Overriding it (and calling super()) keeps pagination, context and rendering as they are." },
  },

  {
    id: 'django-deploy-settings', n: 43, cat: 'django', icon: '🛡️', title: "Settings and deployment security",
    tagline: "Most Django security problems in production are settings problems: DEBUG, SECRET_KEY, ALLOWED_HOSTS and insecure cookies.",
    problem: "Someone deploys with DEBUG=True. A visitor triggers an error and the yellow debug page shows settings, file paths and environment values. The SECRET_KEY is also committed in git.",
    why: [
      "\"What would you check before going to production?\" is a common question. Django ships a checklist command, and interviewers like to hear it named.",
      "It covers configuration, secrets, HTTPS and cookie settings, all common sources of real incidents.",
    ],
    demo: {
      title: "Hardening settings for production",
      code: ["DEBUG = False", "SECRET_KEY = os.environ[\"SECRET_KEY\"]", "ALLOWED_HOSTS = [\"example.com\"]", "SECURE_SSL_REDIRECT = True", "SESSION_COOKIE_SECURE = True", "CSRF_COOKIE_SECURE = True", "SECURE_HSTS_SECONDS = 31536000", "# python manage.py check --deploy"],
      frames: [
        { hl: 0, note: "With `DEBUG = True` errors show stack traces, settings and SQL to the visitor. **Never** in production.", out: "no debug pages" },
        { hl: 1, note: "`SECRET_KEY` signs sessions, tokens and password reset links. Read it from the **environment**, never commit it. Anyone with it can forge those.", out: "secret from env" },
        { hl: 2, note: "`ALLOWED_HOSTS` lists the host names the site may serve, blocking **Host header** attacks.", out: "only example.com" },
        { hl: 3, note: "Redirect all HTTP to HTTPS so credentials are not sent in clear text.", out: "http -> https" },
        { hl: 4, note: "`Secure` cookies are only sent over HTTPS, for the session and the CSRF cookie.", out: "cookies HTTPS-only" },
        { hl: 5, note: "Same flag for the CSRF cookie.", out: "csrf cookie HTTPS-only" },
        { hl: 6, note: "**HSTS** tells browsers to use HTTPS for the next year, closing downgrade attacks.", out: "HSTS 1 year" },
        { hl: 7, note: "`manage.py check --deploy` audits your settings and lists every missing hardening option.", out: "warnings listed" },
      ],
    },
    tryIt: ["Step through and say which setting protects each of: error pages, forged cookies, fake hosts, downgrade attacks.", "Where should the secret key live?"],
    idea: [
      "Keep **one settings structure** with environment-specific values (`base.py`, `production.py`, or environment variables via `django-environ`). Secrets and database URLs come from the **environment**, not from git.",
      "Run **`python manage.py check --deploy`** in CI. It flags `DEBUG`, missing HTTPS settings, insecure cookies and a weak `SECRET_KEY`.",
      "Beyond settings: keep Django and dependencies **updated**, serve static files from a CDN or WhiteNoise, run behind a reverse proxy with HTTPS, and log errors to a service instead of showing them.",
    ],
    terms: [
      { t: "DEBUG", d: "Development mode: detailed error pages. Must be False in production." },
      { t: "SECRET_KEY", d: "Key used to sign sessions, tokens and reset links." },
      { t: "ALLOWED_HOSTS", d: "Host names Django will answer to." },
      { t: "HSTS", d: "Header that makes browsers insist on HTTPS for a period." },
    ],
    defend: ["Run `check --deploy` in CI and fix every warning.", "Load secrets from environment variables or a secret manager.", "Set secure cookie flags and `SECURE_SSL_REDIRECT`.", "Keep dependencies patched and pin versions."],
    mistakes: ["Shipping with `DEBUG=True` or `ALLOWED_HOSTS = [\"*\"]`.", "Committing `SECRET_KEY` or database passwords to git.", "Forgetting `SECURE_PROXY_SSL_HEADER` behind a proxy, so redirects loop.", "Serving user uploads from the same domain without restrictions."],
    bad: { title: "Development settings in production", lang: "python", src: `DEBUG = True
SECRET_KEY = "django-insecure-abc123"          # committed to git
ALLOWED_HOSTS = ["*"]
# no HTTPS redirect, cookies sent over plain HTTP` },
    code: { title: "Environment-driven production settings", lang: "python", src: `import os

DEBUG = False
SECRET_KEY = os.environ["DJANGO_SECRET_KEY"]
ALLOWED_HOSTS = os.environ["ALLOWED_HOSTS"].split(",")

SECURE_SSL_REDIRECT = True
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True
SECURE_HSTS_SECONDS = 31536000
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")   # behind a load balancer` },
    interview: "“What do you check before deploying a Django app?” Answer: DEBUG off, secret key from the environment, ALLOWED_HOSTS set, HTTPS with secure cookies and HSTS, run manage.py check --deploy, dependencies updated, and errors going to logging instead of the browser.",
    quiz: { q: "Which command audits your settings for production readiness?", options: ["manage.py runserver --prod", "manage.py check --deploy", "manage.py collectstatic", "manage.py migrate --safe"], answer: 1, why: "check --deploy runs Django's deployment checklist and warns about DEBUG, missing HTTPS settings, insecure cookies and weak secret keys." },
  },
];
