/* Lessons 21–28: Django REST Framework, pytest, REST API design */
export const DRF = [
  {
    id: 'drf-serializers-viewsets', n: 21, cat: 'drf', icon: '🧰', title: 'DRF serializers & viewsets',
    tagline: 'Turn models into JSON, validate input, and get CRUD from a few lines.',
    problem: 'You hand-write `JsonResponse` dicts in ten views. Field names drift, validation is copy-pasted, and one view forgets to hide `password`.',
    why: [
      'Django REST Framework is the default way to build APIs in Django, so “explain serializers vs viewsets vs routers” is a standard question.',
      'A serializer is both your **output filter** and your **input validator**, which makes it the main place to get API correctness and security right.',
    ],
    demo: {
      title: 'One POST through serializer and viewset',
      code: ['class OrderSerializer(serializers.ModelSerializer):', '    class Meta:', '        model = Order', '        fields = ["id", "item", "qty", "total"]', '        read_only_fields = ["id", "total"]', '', 'class OrderViewSet(viewsets.ModelViewSet):', '    serializer_class = OrderSerializer', '    def get_queryset(self):', '        return Order.objects.filter(user=self.request.user)', '', 'router.register("orders", OrderViewSet)'],
      frames: [
        { hl: 11, note: 'The **router** generates the URLs: `GET/POST /orders/`, `GET/PUT/PATCH/DELETE /orders/{id}/`.', out: '6 routes created' },
        { hl: 6, note: 'A POST reaches `OrderViewSet.create`, inherited from `ModelViewSet`. The HTTP method picks the action.', out: 'action = create' },
        { hl: 3, note: 'The body goes into the serializer. `is_valid()` checks types and constraints; **only whitelisted `fields` are accepted**.', out: '{"item":"pen","qty":2,"is_admin":true}' },
        { hl: 4, note: '`read_only_fields` ignores anything a client sends for `id` and `total`, which prevents mass-assignment.', out: 'validated: item, qty' },
        { hl: 9, note: '`get_queryset` scopes every query to the current user, so one user cannot read another’s orders (IDOR protection).', out: 'WHERE user_id = 7' },
        { hl: 3, note: 'The saved object is serialised back using the same field list. Nothing outside `fields` leaks.', out: '201 {"id":9,"item":"pen","qty":2,"total":"3.00"}' },
      ],
    },
    tryIt: ['Find which line stops `is_admin` being set.', 'Which method stops user A reading user B’s orders?'],
    idea: [
      '`ModelSerializer` builds fields and validators from a model. Override `validate_<field>()` or `validate()` for custom rules, and `create()`/`update()` for custom save logic. Never use `fields = "__all__"` for public APIs.',
      '**APIView** gives you raw methods, **GenericAPIView + mixins** gives reusable pieces, **ViewSet** groups actions, and **ModelViewSet** adds full CRUD. Routers wire viewsets to URLs.',
      'Use separate serializers for read and write via `get_serializer_class()`, and `SerializerMethodField` or nested serializers for computed or related data (with `select_related`, see the ORM lesson).',
    ],
    terms: [
      { t: 'Serializer', d: 'Converts objects to JSON and validates incoming JSON.' },
      { t: 'ViewSet', d: 'Class grouping related actions (list, create, retrieve...).' },
      { t: 'Router', d: 'Generates URL patterns from a viewset.' },
      { t: 'read_only_fields', d: 'Fields returned but never accepted from clients.' },
    ],
    defend: ['List fields explicitly.', 'Scope `get_queryset` to the user.', 'Mark server-controlled fields read-only.', 'Use `select_related`/`prefetch_related` in the viewset queryset.'],
    mistakes: ['`fields = "__all__"` leaking internal columns.', 'Querying related objects per row in a nested serializer (N+1).', 'Putting business logic in the view instead of a service or serializer.'],
    bad: { title: 'Leaky and unscoped', lang: 'python', src: `class OrderSerializer(serializers.ModelSerializer):
    class Meta:
        model = Order
        fields = "__all__"          # includes user, internal_notes, is_paid

class OrderViewSet(viewsets.ModelViewSet):
    queryset = Order.objects.all()  # everyone sees everyone’s orders
    serializer_class = OrderSerializer` },
    code: { title: 'Explicit and scoped', lang: 'python', src: `class OrderSerializer(serializers.ModelSerializer):
    class Meta:
        model = Order
        fields = ["id", "item", "qty", "total"]
        read_only_fields = ["id", "total"]

class OrderViewSet(viewsets.ModelViewSet):
    serializer_class = OrderSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Order.objects.filter(user=self.request.user).select_related("item")

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)   # never trust a user id from the body` },
    interview: '“What is the difference between APIView, GenericAPIView and ViewSet?” Describe the layers, when to drop to APIView, how routers work, and how serializers handle validation and mass-assignment.',
    quiz: { q: 'A client POSTs `{"is_admin": true}`. What best prevents it being saved?', options: ['Hiding the field in the UI', 'Not listing it in the serializer `fields` (or marking it read-only)', 'Using GET instead', 'Compressing the response'], answer: 1, why: 'Serializers only accept the fields they declare. Exposing only the needed fields and marking server-controlled ones read-only blocks mass assignment.' },
  },
  {
    id: 'drf-auth-permissions', n: 22, cat: 'drf', icon: '🛂', title: 'DRF authentication, permissions & throttling',
    tagline: 'Who are you, what may you do, and how often may you do it.',
    problem: 'Any logged-in user can DELETE any order. The login endpoint accepts 10,000 password guesses a minute. A token never expires.',
    why: [
      'Auth bugs are the top API vulnerability (broken object-level authorisation). Interviewers want to hear the difference between authentication, permission and throttle.',
      'DRF separates the three clearly, and knowing where each runs shows you understand the request pipeline.',
    ],
    demo: {
      title: 'The three gates before your handler runs',
      code: ['class OrderViewSet(ModelViewSet):', '    authentication_classes = [JWTAuthentication]', '    permission_classes = [IsAuthenticated, IsOwner]', '    throttle_classes = [UserRateThrottle]', '', 'class IsOwner(BasePermission):', '    def has_object_permission(self, request, view, obj):', '        return obj.user_id == request.user.id'],
      frames: [
        { hl: 1, note: '**Authentication** runs first and answers “who is this?”. It sets `request.user` from the token or session, or leaves an anonymous user.', out: 'request.user = alice' },
        { hl: 2, note: '**Permissions** answer “may this user do this?”. `IsAuthenticated` is checked in `has_permission` before anything loads.', out: 'has_permission: ok' },
        { hl: 3, note: '**Throttling** limits request rate per user or IP (for example 100/hour) and returns **429** when exceeded.', out: 'allowed: 12/100' },
        { hl: 6, note: 'For detail routes DRF loads the object and calls `has_object_permission`. This is the object-level check that stops reading other users’ rows.', out: 'obj.user_id == 7 ?' },
        { hl: 7, note: 'A mismatch returns **403** (or 404 to hide existence). Only after all gates does your handler run.', out: '403 Forbidden' },
      ],
    },
    tryIt: ['Which gate returns 401 and which returns 403?', 'Where would a login-brute-force limit go?'],
    idea: [
      '**401** means not authenticated (no or bad credentials); **403** means authenticated but not allowed. Choices: Session (browser apps), Token, **JWT** (stateless, short-lived access + refresh), OAuth2 for third parties.',
      'Combine permission classes with AND semantics. Override `get_permissions()` to vary by action (`list` public, `destroy` admin only). Always add **object-level** checks, since `IsAuthenticated` alone is not enough.',
      'Use scoped throttles (`login`: 5/min, `anon`: 100/day). Keep tokens short-lived, store secrets safely, and never put authorisation decisions in the client.',
    ],
    terms: [
      { t: 'Authentication', d: 'Establishing identity.' },
      { t: 'Authorisation', d: 'Deciding what that identity may do.' },
      { t: 'BOLA / IDOR', d: 'Accessing another user’s object by changing an id.' },
      { t: 'Throttle', d: 'Rate limit per user, IP or scope; returns 429.' },
    ],
    defend: ['Default to `IsAuthenticated` in settings; open endpoints explicitly.', 'Write object-level permissions and test them.', 'Throttle login and expensive endpoints.', 'Short-lived JWTs with refresh rotation; HTTPS only.'],
    mistakes: ['Only checking `IsAuthenticated` and forgetting ownership.', 'Confusing 401 and 403.', 'Long-lived tokens that cannot be revoked.'],
    bad: { title: 'Authenticated, but anyone can touch anything', lang: 'python', src: `class OrderViewSet(ModelViewSet):
    queryset = Order.objects.all()
    permission_classes = [IsAuthenticated]   # alice can DELETE bob's order` },
    code: { title: 'Ownership and rate limits', lang: 'python', src: `class IsOwner(BasePermission):
    def has_object_permission(self, request, view, obj):
        return obj.user_id == request.user.id

class OrderViewSet(ModelViewSet):
    permission_classes = [IsAuthenticated, IsOwner]
    throttle_classes = [UserRateThrottle]

    def get_queryset(self):
        return Order.objects.filter(user=self.request.user)   # defence in depth

# settings.py
REST_FRAMEWORK = {
    "DEFAULT_PERMISSION_CLASSES": ["rest_framework.permissions.IsAuthenticated"],
    "DEFAULT_THROTTLE_RATES": {"user": "1000/day", "login": "5/min"},
}` },
    interview: '“Difference between authentication, permission and throttle in DRF?” Give the order they run, 401 vs 403 vs 429, object-level permissions for IDOR, and JWT vs session trade-offs.',
    quiz: { q: 'A logged-in user deletes another user’s order. Which control was missing?', options: ['Authentication', 'Object-level permission', 'Pagination', 'CORS'], answer: 1, why: 'The user was authenticated but nothing checked ownership of that object. Object-level permissions or a user-scoped queryset prevent it.' },
  },
  {
    id: 'drf-pagination-filtering', n: 23, cat: 'drf', icon: '📄', title: 'Pagination, filtering & query performance',
    tagline: 'Never return an unbounded list, and choose offset or cursor on purpose.',
    problem: '`GET /orders/` returns 2 million rows and times out. Page 5,000 of the paginated version is slower than page 1, and rows repeat when new orders arrive between requests.',
    why: [
      'Every list endpoint needs a limit. Interviewers ask when offset pagination breaks and why cursor pagination is used for feeds.',
      'It also joins DRF to database indexing: the sort column and filters must be indexed.',
    ],
    demo: {
      title: 'Offset vs cursor on a growing table',
      code: ['# Offset', 'SELECT * FROM orders ORDER BY id DESC LIMIT 20 OFFSET 100000;', '', '# Cursor (keyset)', 'SELECT * FROM orders WHERE id < 9981 ORDER BY id DESC LIMIT 20;'],
      frames: [
        { hl: 1, note: 'Offset pagination: the database must **walk and discard 100,000 rows** before returning 20. Deep pages get slower and slower.', out: 'page 5000: ~900 ms' },
        { hl: 1, note: 'If 5 new orders arrive while the client is paging, every later page **shifts**, so the client sees duplicates or skips rows.', out: 'duplicate row on page 2' },
        { hl: 4, note: 'Cursor pagination remembers the **last seen key** (`id < 9981`) and asks for rows after it.', out: 'cursor = 9981' },
        { hl: 4, note: 'With an index on `id` the database jumps straight to that point, so **every page costs about the same**.', out: 'any page: ~3 ms' },
        { hl: 4, note: 'Trade-off: no “jump to page 500” or total count, only next/previous. That is fine for feeds and infinite scroll.', out: 'next, previous only' },
      ],
    },
    tryIt: ['Which version slows down on deep pages and why?', 'What do you give up with cursors?'],
    idea: [
      'DRF offers `PageNumberPagination`, `LimitOffsetPagination` and `CursorPagination`. Set a **default page size and a max page size** globally so clients cannot request `limit=10000000`.',
      'Use django-filter or explicit `filter_backends` for filtering/ordering, whitelist sortable fields, and **index** every filter and sort column (composite indexes for common combinations). `count(*)` on huge tables is expensive, so consider dropping or approximating it.',
      'Keep list serializers lean (fewer fields than detail) and prefetch related data to avoid N+1.',
    ],
    terms: [
      { t: 'Offset pagination', d: 'Skip N rows, take M. Simple, slows on deep pages, unstable under writes.' },
      { t: 'Cursor / keyset', d: 'Continue after the last seen key. Fast and stable, sequential only.' },
      { t: 'Max page size', d: 'Server-side cap on how many items a client may request.' },
      { t: 'Composite index', d: 'Index over several columns to serve filter + sort.' },
    ],
    defend: ['Paginate every list by default.', 'Cap page size.', 'Use cursor pagination for large, fast-changing data.', 'Index filter and sort columns; check `EXPLAIN`.'],
    mistakes: ['Unbounded `Model.objects.all()` responses.', 'Letting clients sort by any unindexed field.', 'Returning exact totals on billion-row tables.'],
    bad: { title: 'Unbounded, unindexed', lang: 'python', src: `class OrderViewSet(ModelViewSet):
    queryset = Order.objects.all()               # no pagination configured
    filter_backends = [OrderingFilter]           # any field, including unindexed` },
    code: { title: 'Bounded and cursor-based', lang: 'python', src: `class OrderCursor(CursorPagination):
    page_size = 20
    max_page_size = 100
    ordering = "-created_at"          # must be indexed (and ideally unique-ish)

class OrderViewSet(ModelViewSet):
    pagination_class = OrderCursor
    filter_backends = [DjangoFilterBackend, OrderingFilter]
    filterset_fields = ["status"]
    ordering_fields = ["created_at", "total"]` },
    interview: '“Offset vs cursor pagination?” Explain the cost of OFFSET, drift under inserts, the keyset query, index requirements and what UI features you lose.',
    quiz: { q: 'Why does `OFFSET 100000` get slow?', options: ['JSON is larger', 'The database must scan and skip 100,000 rows first', 'Indexes are disabled', 'Python is slower'], answer: 1, why: 'The database still has to read the skipped rows before returning the page. Keyset pagination avoids that by seeking directly with an indexed condition.' },
  },
];

export const TESTING = [
  {
    id: 'pytest-fixtures', n: 24, cat: 'testing', icon: '🧪', title: 'pytest fixtures & parametrization',
    tagline: 'Reusable setup, readable tests, and one test function for many cases.',
    problem: 'Your tests repeat the same 15 lines to create a user, a database row and a client. One test leaves data behind and breaks another that runs later.',
    why: [
      'pytest is the standard Python test tool. Fixtures and parametrization are what separate clean test suites from copy-paste ones, and interviewers ask for them directly.',
      'Test isolation (each test starts clean) is the key to a stable, non-flaky CI pipeline.',
    ],
    demo: {
      title: 'Fixture setup, test, teardown',
      code: ['@pytest.fixture', 'def user(db):', '    u = User.objects.create(name="ann")', '    yield u', '    # teardown happens here', '', '@pytest.mark.parametrize("qty,total", [(1, 10), (3, 30), (0, 0)])', 'def test_total(user, qty, total):', '    assert price(user, qty) == total'],
      frames: [
        { hl: 6, note: '`parametrize` expands one function into **three separate tests**, each reported on its own.', out: 'test_total[1-10]\ntest_total[3-30]\ntest_total[0-0]' },
        { hl: 7, note: 'pytest reads the argument name `user` and looks for a **fixture with that name**. Dependency injection by name.', out: 'resolving fixture: user' },
        { hl: 1, note: 'The `user` fixture needs `db`, so pytest-django first gives it a database wrapped in a **transaction**.', out: 'db: transaction started' },
        { hl: 3, note: 'Code before `yield` is setup. The value after `yield` is passed to the test.', out: 'user = <User ann>' },
        { hl: 8, note: 'The test runs and asserts against the fixture. Plain `assert` gives detailed failure messages.', out: 'PASSED' },
        { hl: 4, note: 'After the test, teardown runs and the transaction is **rolled back**, so the next test sees a clean database.', out: 'db rolled back' },
      ],
    },
    tryIt: ['Count how many tests the decorator creates.', 'Where does cleanup happen, and why does it protect the next test?'],
    idea: [
      '**Fixtures** have scopes (`function` default, `module`, `session`) and can depend on each other. Put shared ones in `conftest.py`. Prefer function scope for anything mutable.',
      'Use **factories** (factory_boy, model_bakery) instead of long hand-built objects. Use `tmp_path`, `monkeypatch`, `caplog` and `capsys` built-ins. Mark slow or integration tests with custom markers to run them selectively.',
      'In Django, `pytest-django` provides `db`, `client`, `rf` and `django_assert_num_queries`. Prefer `assert` plus `pytest.raises` for expected errors.',
    ],
    terms: [
      { t: 'Fixture', d: 'Reusable setup (and teardown) injected by argument name.' },
      { t: 'conftest.py', d: 'File where shared fixtures live.' },
      { t: 'parametrize', d: 'Run one test with many input sets.' },
      { t: 'Scope', d: 'How long a fixture lives: function, module, session.' },
    ],
    defend: ['Each test creates what it needs and cleans up.', 'Use factories for data.', 'Parametrize instead of loops inside a test.', 'Keep fixtures small and composable.'],
    mistakes: ['Session-scoped fixtures that tests mutate.', 'Tests depending on execution order.', 'One huge test asserting ten things.'],
    bad: { title: 'Copy-paste and shared state', lang: 'python', src: `def test_a():
    u = User.objects.create(name="ann")
    ...

def test_b():
    u = User.objects.create(name="ann")   # duplicate setup, may clash with leftovers
    ...

def test_totals():
    for qty, total in [(1, 10), (3, 30)]:    # stops at first failure, unclear which case
        assert price(qty) == total` },
    code: { title: 'Fixtures and parametrize', lang: 'python', src: `@pytest.fixture
def user(db):
    return UserFactory()

@pytest.mark.parametrize("qty,total", [(1, 10), (3, 30), (0, 0)])
def test_total(user, qty, total):
    assert price(user, qty) == total

def test_rejects_negative(user):
    with pytest.raises(ValueError):
        price(user, -1)` },
    interview: '“How do fixtures work in pytest?” Injection by name, scopes, yield teardown, conftest, and how they keep tests isolated and readable compared with unittest setUp.',
    quiz: { q: 'What does `@pytest.mark.parametrize` give you?', options: ['Parallel execution', 'One test function run as separate tests for each input set', 'Automatic mocking', 'Database migration'], answer: 1, why: 'Each parameter set becomes its own test case with its own pass/fail result.' },
  },
  {
    id: 'mocking-test-doubles', n: 25, cat: 'testing', icon: '🎭', title: 'Mocking & test doubles',
    tagline: 'Replace slow or external dependencies, and patch where the name is used.',
    problem: 'Your tests call the real payment API and send real emails. They are slow, fail when the network does, and one run charges a card. When you do mock, `patch` seems to have no effect.',
    why: [
      'Unit tests must be fast and deterministic, so external services need replacing. “Where do you patch?” is a classic Python trap question.',
      'Over-mocking is just as harmful: tests that only check mocks pass while the real code is broken.',
    ],
    demo: {
      title: 'Why patching the wrong path fails',
      code: ['# payments.py', 'def charge(amount): ...          # real HTTP call', '', '# orders.py', 'from payments import charge', 'def checkout(o): return charge(o.total)', '', '# test', '@patch("payments.charge")      # wrong target', '@patch("orders.charge")        # right target'],
      frames: [
        { hl: 4, note: '`from payments import charge` copies the **name** `charge` into the `orders` module namespace.', out: 'orders.charge -> real function' },
        { hl: 8, note: 'Patching `payments.charge` replaces the name in `payments`, but `orders` still holds its **own reference** to the real function.', out: 'real API called! (test slow, risky)' },
        { hl: 9, note: 'Patch the name **where it is looked up**: `orders.charge`. Now `checkout` sees the fake.', out: 'orders.charge -> MagicMock' },
        { hl: 5, note: '`checkout` calls the mock. You can then assert it was called correctly.', out: 'mock.assert_called_once_with(30)' },
        { hl: 9, note: 'Better still: pass the dependency in as a parameter (`checkout(o, gateway)`) so tests use a simple fake without `patch`.', out: 'no patching needed' },
      ],
    },
    tryIt: ['Which target fixes the problem and why?', 'What design change removes the need to patch?'],
    idea: [
      'Types of doubles: **stub** (returns canned data), **mock** (records calls, assert on them), **fake** (simple working implementation, such as in-memory repository), **spy** (wraps the real object). `unittest.mock` provides `Mock`, `MagicMock`, `patch`, `AsyncMock`; use `autospec=True` so mocks match the real signature.',
      'Mock **at boundaries** (HTTP, email, clock, randomness, queues), not your own internals. Use tools like `responses`/`respx`/`vcrpy` for HTTP and `freezegun` for time.',
      'Keep a few **integration tests** with real database and fake services so wiring bugs are caught. Dependency injection makes everything easier to test.',
    ],
    terms: [
      { t: 'Mock', d: 'Test double that records how it was used.' },
      { t: 'Stub', d: 'Double that returns fixed values.' },
      { t: 'Fake', d: 'Lightweight working substitute (in-memory DB).' },
      { t: 'autospec', d: 'Makes a mock enforce the real function’s signature.' },
    ],
    defend: ['Patch where the name is used.', 'Use `autospec=True`.', 'Mock only external boundaries.', 'Prefer injected fakes over deep patching.'],
    mistakes: ['Patching the definition module instead of the usage module.', 'Mocking the thing under test.', 'Asserting on implementation details so every refactor breaks tests.'],
    bad: { title: 'Patch has no effect', lang: 'python', src: `@patch("payments.charge")            # orders already imported its own reference
def test_checkout(mock_charge):
    checkout(order)                  # still calls the real API` },
    code: { title: 'Patch the usage site (or inject)', lang: 'python', src: `@patch("orders.charge", autospec=True)
def test_checkout(mock_charge):
    mock_charge.return_value = Receipt(ok=True)
    checkout(order)
    mock_charge.assert_called_once_with(order.total)

# even better: inject
def checkout(order, gateway):
    return gateway.charge(order.total)

def test_checkout_fake():
    assert checkout(order, FakeGateway()).ok` },
    interview: '“Where do you patch in Python and why?” Explain name binding on import, patching the lookup location, autospec, and when to prefer dependency injection or fakes over mocks.',
    quiz: { q: 'Module `orders` does `from payments import charge`. Which target should you patch?', options: ['payments.charge', 'orders.charge', 'builtins.charge', 'charge'], answer: 1, why: '`orders` holds its own reference to `charge`, so replace the name in `orders`, where it is looked up.' },
  },
  {
    id: 'testing-strategy', n: 26, cat: 'testing', icon: '🔺', title: 'Testing strategy: the pyramid & flaky tests',
    tagline: 'Many fast unit tests, fewer integration tests, very few end-to-end, and zero tolerance for flakiness.',
    problem: 'The suite takes 40 minutes, fails randomly once a day, and everyone re-runs until it passes. Real bugs get lost in the noise, so people stop trusting CI.',
    why: [
      'Test strategy shows seniority. Interviewers ask how you decide what to test at which level, and how you handle flaky tests and coverage.',
      'Fast, reliable tests are what make continuous deployment possible.',
    ],
    demo: {
      title: 'Shape of a healthy suite',
      code: ['E2E        ▲  few   (browser, full stack)     minutes', 'Integration ▲▲ some  (DB, queue, HTTP boundary)  seconds', 'Unit       ▲▲▲ many  (pure logic)                ms'],
      frames: [
        { hl: 2, note: '**Unit tests** cover pure logic with no I/O. Thousands run in seconds, fail precisely and are cheap to write.', out: '1,200 tests / 8 s' },
        { hl: 1, note: '**Integration tests** check real wiring: ORM against a real database, an API endpoint through the test client, a queue consumer.', out: '150 tests / 40 s' },
        { hl: 0, note: '**End-to-end tests** drive the whole system through a browser. They give the most confidence per test but are slow and brittle, so keep only critical user journeys.', out: '12 tests / 6 min' },
        { hl: 0, note: 'An inverted pyramid (mostly E2E) means slow feedback, flaky runs and expensive maintenance.', out: 'ice-cream cone = anti-pattern' },
        { hl: 1, note: 'Flaky causes: shared state, time, randomness, network, async races, test order. Fix the cause: isolate data, freeze time, wait on conditions not sleeps.', out: 'quarantine + ticket + fix' },
      ],
    },
    tryIt: ['Where should most of your tests live?', 'List three causes of flakiness from the last step.'],
    idea: [
      'Aim tests at **behaviour**, not implementation. Coverage is a floor (find untested code), not a goal: 100% coverage with weak assertions proves little. Consider **mutation testing** to check test quality.',
      'In Django/FastAPI, test endpoints through the test client with a real test database (rolled back per test), and run migrations in CI against the same engine as production (Postgres, not SQLite).',
      '**TDD** (red, green, refactor) is a design aid, not a religion. **Contract tests** protect service boundaries; **property-based tests** (Hypothesis) explore edge cases you did not think of.',
    ],
    terms: [
      { t: 'Test pyramid', d: 'Many unit, fewer integration, fewest E2E tests.' },
      { t: 'Flaky test', d: 'Passes and fails with no code change.' },
      { t: 'Coverage', d: 'Share of code executed by tests, not proof of correctness.' },
      { t: 'Contract test', d: 'Verifies a service meets what its consumers expect.' },
    ],
    defend: ['Keep PR feedback under about 10 minutes.', 'Quarantine and fix flaky tests immediately.', 'Test with the production database engine.', 'Assert on behaviour and outcomes.'],
    mistakes: ['`time.sleep` in tests instead of waiting for a condition.', 'Chasing a coverage number.', 'Testing private functions and mocks instead of results.'],
    bad: { title: 'Sleepy, order-dependent test', lang: 'python', src: `def test_job_runs():
    start_job()
    time.sleep(5)                        # hope it is done
    assert Result.objects.count() == 1   # depends on other tests leaving the table empty` },
    code: { title: 'Deterministic and isolated', lang: 'python', src: `def test_job_runs(db, celery_eager):
    start_job()                          # runs synchronously in test config
    assert Result.objects.filter(job="nightly").count() == 1

def test_report_date(freezer):
    freezer.move_to("2026-01-01")
    assert make_report().title == "Report 2026-01-01"` },
    interview: '“How do you decide what to test and how do you handle flaky tests?” Describe the pyramid, behaviour-focused assertions, isolation, frozen time, quarantine-and-fix, and CI speed targets.',
    quiz: { q: 'Which suite shape is healthiest?', options: ['Mostly E2E tests', 'Many unit, some integration, few E2E', 'Only integration tests', 'Only manual testing'], answer: 1, why: 'Unit tests are fast and precise, so you want many; E2E tests are slow and brittle, so keep only critical journeys.' },
  },
];

export const API = [
  {
    id: 'rest-resource-design', n: 27, cat: 'api', icon: '🧭', title: 'REST resource design, status codes & errors',
    tagline: 'Nouns for URLs, verbs for methods, the right status code, and one error format.',
    problem: 'The API has `/getUser`, `/createOrderNow` and `/deleteItem?id=3`. Everything returns 200, even errors. Each endpoint reports failures differently, so clients are full of special cases.',
    why: [
      'API design is asked in almost every backend interview, often as “design the endpoints for X”. Consistency matters more than purity.',
      'Good design reduces client bugs, support tickets and breaking changes.',
    ],
    demo: {
      title: 'Same feature, designed two ways',
      code: ['POST /createOrder            -> 200 {"error": "bad qty"}', 'GET  /getOrders?user=7', '', 'POST   /orders                -> 201 Location: /orders/9', 'GET    /orders/9              -> 200', 'PATCH  /orders/9              -> 200', 'DELETE /orders/9              -> 204', 'POST   /orders  (qty=-1)      -> 422 {"type":"validation_error", ...}'],
      frames: [
        { hl: 0, note: 'RPC-style verbs in the URL, and 200 for failure. Clients must parse the body to learn whether it worked, and caches and monitoring see only “success”.', out: 'inconsistent, un-monitorable' },
        { hl: 3, note: 'Resource design: the URL is a **noun** (`/orders`), the **HTTP method** is the verb. A successful create returns **201** with a `Location` header.', out: '201 Created' },
        { hl: 4, note: '`GET` is safe and cacheable. It never changes data.', out: '200 OK' },
        { hl: 5, note: '`PUT` replaces the whole resource; `PATCH` changes some fields. Both idempotent when used correctly.', out: '200 OK' },
        { hl: 6, note: '`DELETE` removes it. **204** means success with no body.', out: '204 No Content' },
        { hl: 7, note: 'Failures use the correct 4xx code and a **single error shape** that clients can handle uniformly.', out: '422 {"type":"validation_error","fields":{"qty":"must be > 0"}}' },
      ],
    },
    tryIt: ['Find where the verb has moved from the URL to the method.', 'Which status would you use for “valid JSON but invalid value”?'],
    idea: [
      'Use plural nouns, nest only one level (`/users/7/orders`), and use query parameters for filtering, sorting and pagination. Do not leak internal ids or database structure unnecessarily.',
      'Status codes: **200** OK, **201** created, **204** no content, **400** malformed request, **401** unauthenticated, **403** forbidden, **404** not found, **409** conflict, **422** validation failed, **429** too many requests, **500** server bug, **503** unavailable. Methods: **GET/HEAD** safe, **PUT/DELETE** idempotent, **POST/PATCH** not guaranteed idempotent.',
      'Return consistent errors, ideally RFC 9457 “problem details” (`type`, `title`, `status`, `detail`) plus a request id. Never expose stack traces or SQL in responses.',
    ],
    terms: [
      { t: 'Resource', d: 'A noun your API exposes (order, user).' },
      { t: 'Safe method', d: 'Does not change server state (GET).' },
      { t: 'Idempotent', d: 'Repeating it has the same effect as once (PUT, DELETE).' },
      { t: 'Problem details', d: 'Standard JSON error format (RFC 9457).' },
    ],
    defend: ['Nouns in URLs; HTTP methods for actions.', 'Correct status codes, never 200 for errors.', 'One error format everywhere, with a request id.', 'Never expose internals in errors.'],
    mistakes: ['Verbs in paths (`/getUser`).', 'Using GET for actions that change data.', 'Returning 500 for client errors, or 404 vs 403 mixed up.'],
    bad: { title: 'Verbs and always-200', lang: 'http', src: `POST /api/createOrder
-> 200 {"success": false, "msg": "qty invalid"}

GET /api/deleteOrder?id=9        # a crawler can delete data` },
    code: { title: 'Resource-oriented with proper codes', lang: 'http', src: `POST /api/orders           {"item": "pen", "qty": -1}
-> 422
{ "type": "https://api.example.com/errors/validation",
  "title": "Validation failed", "status": 422,
  "errors": { "qty": "must be greater than 0" },
  "request_id": "7f3a9c" }

DELETE /api/orders/9
-> 204` },
    interview: '“Design the REST endpoints for a booking system.” Name resources, methods, status codes, error format, pagination and auth. Be ready to say when 409 vs 422 vs 400 applies.',
    quiz: { q: 'A client sends well-formed JSON with `qty: -1`. Which status is the best fit?', options: ['200', '404', '422 (or 400)', '503'], answer: 2, why: 'The request is understood but fails validation, which is a client error. 422 (or 400) with a clear error body fits.' },
  },
  {
    id: 'api-idempotency-versioning', n: 28, cat: 'api', icon: '🔑', title: 'Idempotency keys, versioning & caching headers',
    tagline: 'Make retries safe, change the API without breaking clients, and let HTTP do the caching.',
    problem: 'A mobile client times out on `POST /payments` and retries. The first request had actually succeeded, so the customer is charged twice. Later you rename a field and every old app version breaks.',
    why: [
      'Networks fail, clients retry. Payment and order APIs must survive duplicates, so “what is an idempotency key?” is a favourite question.',
      'Public APIs live for years. Versioning and backwards compatibility decide whether you can ever change anything.',
    ],
    demo: {
      title: 'A retried POST with an Idempotency-Key',
      code: ['POST /payments', 'Idempotency-Key: 5b1f-…', '', 'server:', '  key = header["Idempotency-Key"]', '  if saved := store.get(key):', '      return saved.response', '  result = charge(...)', '  store.set(key, result)', '  return result'],
      frames: [
        { hl: 0, note: 'The client generates a **unique key** per logical operation and sends it with the request.', out: 'Idempotency-Key: 5b1f' },
        { hl: 5, note: 'The server looks the key up. **First time: not found**, so continue.', out: 'store miss' },
        { hl: 7, note: 'The charge runs and succeeds, but the response is lost to a network timeout.', out: 'charged $50, client sees timeout' },
        { hl: 8, note: 'The server **stores the result under the key** (atomically, with the side effect where possible).', out: 'store[5b1f] = 201 {...}' },
        { hl: 5, note: 'The client retries with the **same key**. The server finds it and returns the saved response.', out: 'store hit' },
        { hl: 6, note: 'No second charge. The retry is safe. Keys expire after a window (for example 24 h), and a key reused with a different body is rejected (409/422).', out: '201 same response, charged once' },
      ],
    },
    tryIt: ['Find the step that prevents the double charge.', 'What should happen if the same key arrives with a different amount?'],
    idea: [
      'Idempotency keys make **non-idempotent methods (POST)** safe to retry. Store key, request fingerprint and response; handle two simultaneous requests with a unique constraint or lock. Clients must reuse the key only for retries of the same operation.',
      '**Versioning**: URL (`/v2/orders`), header, or media type. Prefer **additive, backwards-compatible changes** (new optional fields) and deprecate with notice (`Deprecation`/`Sunset` headers). Never remove or repurpose a field without a new version.',
      '**HTTP caching**: `ETag` + `If-None-Match` returns **304 Not Modified**; `Cache-Control` controls CDN and browser caching; `ETag`/`If-Match` also gives **optimistic concurrency** (412 on conflict). Send `Retry-After` and `RateLimit` headers with 429.',
    ],
    terms: [
      { t: 'Idempotency key', d: 'Client-supplied id that lets the server dedupe retries.' },
      { t: 'ETag', d: 'Version fingerprint of a resource for conditional requests.' },
      { t: 'Backwards compatible', d: 'Old clients keep working after the change.' },
      { t: 'Sunset', d: 'Announced date a version stops working.' },
    ],
    defend: ['Require idempotency keys on payment-like POSTs.', 'Make changes additive; version breaking ones.', 'Use ETags for caching and for lost-update protection.', 'Return `Retry-After` on 429/503.'],
    mistakes: ['Generating the key on the server for each attempt (it defeats the purpose).', 'Renaming fields in place.', 'Caching authenticated responses publicly.'],
    bad: { title: 'Retry charges twice', lang: 'python', src: `@app.post("/payments")
def pay(p: PaymentIn):
    charge = gateway.charge(p.amount)     # each retry charges again
    return {"id": charge.id}` },
    code: { title: 'Idempotent POST', lang: 'python', src: `@app.post("/payments", status_code=201)
def pay(p: PaymentIn, idempotency_key: Annotated[str, Header()], db: DB):
    saved = db.get(IdempotencyRecord, idempotency_key)
    if saved:
        if saved.request_hash != hash_body(p):
            raise HTTPException(422, "Key reused with a different request")
        return saved.response
    charge = gateway.charge(p.amount, idempotency_key=idempotency_key)
    db.add(IdempotencyRecord(key=idempotency_key, request_hash=hash_body(p),
                             response={"id": charge.id}))
    db.commit()                            # unique key blocks concurrent duplicates
    return {"id": charge.id}` },
    interview: '“How do you make a payment API safe to retry?” Idempotency keys, storing responses, unique constraints for concurrent duplicates, expiry, and passing the key on to the payment provider.',
    quiz: { q: 'Who should generate the idempotency key?', options: ['The server for each request', 'The client, once per logical operation, reused on retries', 'The load balancer', 'The database'], answer: 1, why: 'The key identifies the operation. The client creates it once and sends the same value on every retry so the server can recognise duplicates.' },
  },
];

export const GQL = [
  {
    id: 'graphql-vs-rest', n: 29, cat: 'graphql', icon: '🕸️', title: 'GraphQL basics: schema, queries & REST trade-offs',
    tagline: 'One endpoint, a typed schema, and the client chooses exactly which fields it gets.',
    problem: 'A mobile screen needs a user, their last 3 orders and each order’s items. With REST that is 3 round trips, and every response carries fields the screen never shows.',
    why: [
      'GraphQL appears in many job descriptions and interviews, usually as “GraphQL vs REST: when would you choose each?”.',
      'Understanding the **schema, resolvers and the single-endpoint model** also explains its main risks: N+1 queries and expensive queries.',
    ],
    demo: {
      title: 'One query, the client picks the shape',
      code: ['type Query { user(id: ID!): User }', 'type User { id: ID!  name: String!  orders(first: Int): [Order!]! }', 'type Order { id: ID!  total: Float!  items: [Item!]! }', '', 'query {', '  user(id: 7) {', '    name', '    orders(first: 3) { total  items { title } }', '  }', '}'],
      frames: [
        { hl: 0, note: 'The **schema** is a typed contract. `!` means non-null. Clients and tools (autocomplete, codegen) rely on it.', out: 'POST /graphql  (single endpoint)' },
        { hl: 4, note: 'The client sends a **query** describing exactly the data it wants, nothing more.', out: 'fields: name, orders.total, items.title' },
        { hl: 5, note: 'The server validates the query against the schema before running anything. Unknown fields fail early.', out: 'validation: ok' },
        { hl: 5, note: 'Execution walks the tree. Each field has a **resolver** function that fetches its value; `user` runs first.', out: 'resolve Query.user(7)' },
        { hl: 7, note: 'Then `orders` is resolved for that user, and `items` for each order, following the shape of the query.', out: 'resolve User.orders -> Order.items' },
        { hl: 7, note: 'The response mirrors the query: **one round trip**, no extra fields (no over-fetching), nothing missing (no under-fetching).', out: '{"data":{"user":{"name":"Ann","orders":[...]}}}' },
      ],
    },
    tryIt: ['Count the round trips REST would need for the same screen.', 'What does the server check before running resolvers?'],
    idea: [
      'Operation types: **Query** (read), **Mutation** (write, run serially), **Subscription** (push over WebSocket). Errors come back in an `errors` array, usually with HTTP 200, so monitor by operation, not status code.',
      '**Choose GraphQL** for varied clients (web, mobile, partners) needing flexible reads, or for aggregating many services behind a gateway. **Choose REST** for simple CRUD, public cacheable APIs, file transfer and when HTTP caching and tooling matter. Many teams use both.',
      'In Python: **Strawberry** (type-hint based, pairs well with FastAPI) and **Graphene** or `graphene-django`. Design the schema around the domain, deprecate fields with `@deprecated` instead of versioning, and use cursor-based connections for lists.',
    ],
    terms: [
      { t: 'Schema', d: 'Typed description of every type, query and mutation.' },
      { t: 'Resolver', d: 'Function that produces the value for one field.' },
      { t: 'Over-fetching', d: 'Receiving more data than the client needs.' },
      { t: 'Introspection', d: 'Schema can be queried; disable or restrict it in production if the API is private.' },
    ],
    defend: ['Design the schema around the domain, not tables.', 'Use non-null and enums deliberately.', 'Deprecate fields instead of breaking them.', 'Monitor per-operation latency and errors.'],
    mistakes: ['Assuming GraphQL is always faster (it moves work to the server).', 'Ignoring HTTP caching loss (everything is POST /graphql).', 'Exposing the database schema one-to-one.'],
    bad: { title: 'REST: three calls, extra fields', lang: 'http', src: `GET /users/7                 -> 40 fields, screen uses 1
GET /users/7/orders?limit=3  -> 25 fields each
GET /orders/12/items         -> repeat for every order` },
    code: { title: 'Strawberry schema + FastAPI', lang: 'python', src: `import strawberry
from strawberry.fastapi import GraphQLRouter

@strawberry.type
class Order:
    id: strawberry.ID
    total: float

@strawberry.type
class User:
    id: strawberry.ID
    name: str

    @strawberry.field
    def orders(self, first: int = 10) -> list[Order]:
        return fetch_orders(self.id, limit=min(first, 50))   # cap client input

@strawberry.type
class Query:
    @strawberry.field
    def user(self, id: strawberry.ID) -> User | None:
        return fetch_user(id)

app.include_router(GraphQLRouter(strawberry.Schema(Query)), prefix="/graphql")` },
    interview: '“GraphQL vs REST?” Over/under-fetching, typed schema and tooling versus HTTP caching, simplicity, N+1 and query-cost risks. Say you would pick by client diversity and team needs, not fashion.',
    quiz: { q: 'What is a resolver?', options: ['A DNS lookup', 'A function that produces the value of one schema field', 'A database index', 'A REST route'], answer: 1, why: 'GraphQL executes a query by calling a resolver for each requested field to fetch or compute its value.' },
  },
  {
    id: 'graphql-dataloader-security', n: 30, cat: 'graphql', icon: '🛡️', title: 'GraphQL N+1, DataLoader & query security',
    tagline: 'Flexible queries are powerful, so batch the lookups and limit what a client may ask.',
    problem: 'Your query asks for 100 orders and each order’s customer. The server runs 101 database queries. Then a client sends a deeply nested query that takes the server down.',
    why: [
      'GraphQL makes the N+1 problem easy to create because each field resolves independently. DataLoader is the standard fix and a frequent interview topic.',
      'Because clients write the queries, you must defend against **abusive queries**: depth, complexity, batching and introspection.',
    ],
    demo: {
      title: 'N+1 resolvers, then batching with DataLoader',
      code: ['@strawberry.field', 'async def customer(self, info) -> Customer:', '    return await db.get_customer(self.customer_id)      # per order', '', '# batched', 'async def load_customers(ids: list[int]):', '    rows = await db.customers_in(ids)', '    return [rows[i] for i in ids]', '', 'loader = DataLoader(load_fn=load_customers)'],
      frames: [
        { hl: 0, note: 'The query returns 100 orders. GraphQL now calls the `customer` resolver **once per order**.', out: 'resolver calls: 100' },
        { hl: 2, note: 'Each call runs its own `SELECT ... WHERE id = ?`. Result: **1 + 100 queries**, the same N+1 as in the ORM lesson.', out: 'queries: 101' },
        { hl: 9, note: '**DataLoader** collects every `loader.load(id)` call made during one tick of the event loop.', out: 'collected ids: 100' },
        { hl: 5, note: 'It then calls the batch function **once** with all the ids, and returns results in the same order.', out: 'SELECT ... WHERE id IN (...)' },
        { hl: 6, note: 'It also **caches per request**, so asking for the same customer twice costs one lookup.', out: 'queries: 2 total' },
        { hl: 9, note: 'Create the loader **per request** (in context), never globally, so cached data is not shared between users.', out: 'loader scoped to request' },
      ],
    },
    tryIt: ['Compare the query count before and after.', 'Why must a loader be per request?'],
    idea: [
      'The batch function must return one result per key, **in the same order**, including `None` for missing ids. Use it for any relationship: foreign keys, counts, permissions checks.',
      '**Security limits**: maximum query **depth**, query **complexity or cost** scoring, pagination caps on every list, request timeouts, rate limiting per client or token, persisted/allow-listed queries for public apps, and disabling introspection for private APIs.',
      '**Authorisation belongs in resolvers or the domain layer**, per field and object, not only at the endpoint. Remember that aliases and batching let one HTTP request run many operations, so rate-limit by cost, not request count.',
    ],
    terms: [
      { t: 'DataLoader', d: 'Batches and caches lookups within one request.' },
      { t: 'Depth limit', d: 'Rejects queries nested deeper than N levels.' },
      { t: 'Query cost', d: 'Estimated work of a query, used for limits.' },
      { t: 'Persisted queries', d: 'Server only runs pre-registered query ids.' },
    ],
    defend: ['Use DataLoader for every relationship resolver.', 'Limit depth, cost and page sizes.', 'Authorise inside resolvers.', 'Use timeouts, rate limits and persisted queries where possible.'],
    mistakes: ['Global DataLoader instances leaking data across users.', 'Allowing unbounded lists or recursive relations.', 'Trusting the endpoint-level auth only.'],
    bad: { title: 'Per-row lookups, no limits', lang: 'python', src: `@strawberry.type
class Order:
    customer_id: int

    @strawberry.field
    async def customer(self) -> Customer:
        return await db.get_customer(self.customer_id)   # N queries

schema = strawberry.Schema(Query)       # no depth or cost limit, unbounded lists` },
    code: { title: 'Batched with limits', lang: 'python', src: `from strawberry.dataloader import DataLoader
from strawberry.extensions import QueryDepthLimiter

async def load_customers(ids: list[int]) -> list[Customer | None]:
    rows = {c.id: c for c in await db.customers_in(ids)}
    return [rows.get(i) for i in ids]            # same order as ids

async def get_context():
    return {"customer_loader": DataLoader(load_fn=load_customers)}  # per request

@strawberry.type
class Order:
    customer_id: int

    @strawberry.field
    async def customer(self, info) -> Customer | None:
        return await info.context["customer_loader"].load(self.customer_id)

schema = strawberry.Schema(Query, extensions=[QueryDepthLimiter(max_depth=6)])` },
    interview: '“How do you stop N+1 and abusive queries in GraphQL?” DataLoader batching and per-request caching, depth and cost limits, pagination caps, persisted queries, resolver-level authorisation and rate limiting by cost.',
    quiz: { q: 'What does DataLoader do?', options: ['Compresses responses', 'Batches many per-item lookups into one query within a request', 'Generates the schema', 'Encrypts tokens'], answer: 1, why: 'It gathers the keys requested in one tick, calls a single batch function, and caches results for the request, removing N+1 queries.' },
  },
  {
    id: 'graphql-shop-schema', n: 75, cat: 'graphql', icon: '🛍️', title: 'Schema design: a shop with many sellers',
    tagline: 'Separate the product from each seller’s offer, page every list and return business errors as data.',
    problem: 'A marketplace adds a second seller for the same phone. The schema has `Product.price` and `Product.stock`, so there is nowhere to put the second price, and every client has to change.',
    why: [
      '“Design a GraphQL schema for a marketplace” is a common senior frontend and full-stack question, because it shows whether you model the **domain** or copy database tables.',
      'A schema is a public contract. Mistakes such as a price on the product are expensive to undo once apps depend on them.',
    ],
    demo: {
      title: 'One product page across three sellers',
      code: ['type Product { id: ID!  title: String!  offers(first: Int = 3, after: String): OfferConnection! }', 'type Offer   { id: ID!  seller: Seller!  price: Money!  inStock: Boolean! }', 'type Money   { amountMinor: Int!  currency: String! }', 'type Cart    { id: ID!  lines: [CartLine!]! }', 'type CartLine { offer: Offer!  quantity: Int! }', 'type Order   { id: ID!  shipments: [Shipment!]! }', 'type Shipment { seller: Seller!  status: ShipmentStatus!  lines: [CartLine!]! }', 'union AddToCartResult = Cart | OutOfStock | PriceChanged'],
      frames: [
        { hl: 0, note: 'A **Product** is the catalogue entry: title, photos, description. It has no price of its own.', out: 'Product: “Phone X”' },
        { hl: 1, note: 'An **Offer** is one seller’s price and stock for that product. A second seller is just another offer.', out: 'offers: 3 sellers' },
        { hl: 4, note: 'The cart refers to an **offer**, not a product, so it is clear who is selling and at what price.', out: 'cart line -> offerId' },
        { hl: 6, note: 'One payment can become several **shipments**, each with its own seller and status.', out: 'order: 2 shipments' },
        { hl: 7, note: 'Expected failures are part of the schema. The client has to handle `PriceChanged`, instead of parsing an error string.', out: '__typename: PriceChanged' },
      ],
    },
    tryIt: ['Where would a seller rating go, and why not on Offer?', 'What should the client do when it receives `PriceChanged`?'],
    idea: [
      'Model what the business talks about: **Product**, **Offer**, **Seller**, **Cart**, **Order**, **Shipment**. Keep database ids and table shapes out of the contract. Give every object a globally unique `id` so clients can cache it.',
      'Every list that can grow uses a **connection**: `edges`, `cursor` and `pageInfo`, with a capped `first`. **Money** is an integer in the smallest unit plus a currency, never a floating point number.',
      'Authorise per field and object: `Offer.costPrice` is visible only to the seller who owns it. Resolvers batch with **DataLoader**, so a list of 20 offers does not mean 20 seller queries. In a large company each team can own part of the graph through **federation**.',
    ],
    terms: [
      { t: 'Connection', d: 'The cursor pagination shape: edges, cursors and page info.' },
      { t: 'Union result', d: 'A mutation returns one of several types: success or a named failure.' },
      { t: 'Deprecation', d: 'Mark a field `@deprecated`, watch who still uses it, then remove it.' },
      { t: 'Federation', d: 'Several services each define part of one graph behind a router.' },
    ],
    defend: ['Separate Product from Offer from the start.', 'Cursor connections with a maximum page size.', 'Typed results for expected failures.', 'Add fields; deprecate rather than rename.'],
    mistakes: ['Putting price and stock on Product.', 'Returning unbounded lists.', 'Using Float for money.'],
    bad: { title: 'One seller baked into the product', lang: 'graphql', src: `type Product {
  id: ID!
  title: String!
  price: Float!          # whose price?
  stock: Int!
  reviews: [Review!]!    # all of them, every time
}` },
    code: { title: 'Offers, money and typed failures', lang: 'graphql', src: `type Product {
  id: ID!
  title: String!
  offers(first: Int = 3, after: String): OfferConnection!
}

type Offer {
  id: ID!
  seller: Seller!
  price: Money!
  inStock: Boolean!
}

type Money { amountMinor: Int!  currency: String! }

type OfferConnection { edges: [OfferEdge!]!  pageInfo: PageInfo! }
type OfferEdge { cursor: String!  node: Offer! }
type PageInfo { endCursor: String  hasNextPage: Boolean! }

input AddToCartInput { offerId: ID!  quantity: Int!  seenPriceMinor: Int! }

type OutOfStock   { offer: Offer! }
type PriceChanged { offer: Offer! }
union AddToCartResult = Cart | OutOfStock | PriceChanged

type Mutation { addToCart(input: AddToCartInput!): AddToCartResult! }` },
    interview: '“Design the schema for a marketplace.” Product and Offer are different things, carts hold offers, one order splits into a shipment per seller. Add connections, integer money, typed failures, per-field authorisation and DataLoader.',
    quiz: { q: 'Two sellers sell the same product at different prices. Where does the price belong?', options: ['On Product', 'On an Offer that links a product and a seller', 'On Seller', 'On the cart only'], answer: 1, why: 'The price depends on both the product and the seller, so it lives on the object that joins them.' },
  },
  {
    id: 'graphql-apollo-client', n: 76, cat: 'graphql', icon: '🚀', title: 'GraphQL on the client: Apollo cache and persisted queries',
    tagline: 'A normalised cache updates every screen at once, and sending a query’s hash instead of its text lets a CDN help.',
    problem: 'The cart badge says 2 and the cart page says 3. Meanwhile millions of clients POST the same 4 KB query text on every page view, and nothing can cache it.',
    why: [
      'Frontend interviews for GraphQL teams ask about **Apollo’s cache**: how data is stored, when it refetches and how to paginate.',
      '“How would you serve millions of queries?” is about **persisted queries**, HTTP caching and keeping queries small.',
    ],
    demo: {
      title: 'One update, every component follows',
      code: ['const cache = new InMemoryCache();', '// stored flat: "Offer:42" -> { price, inStock }', 'useQuery(PRODUCT, { fetchPolicy: "cache-and-network" });', 'useMutation(SET_QTY, { optimisticResponse });', '// GET /graphql?extensions={"persistedQuery":{"sha256Hash":"9f2c..."}}', '// -> PersistedQueryNotFound  -> send text once  -> stored'],
      frames: [
        { hl: 1, note: 'Apollo splits a response into objects and stores each under `__typename:id`. Queries hold references to them.', out: 'cache: Offer:42, Seller:7' },
        { hl: 2, note: '`cache-and-network` shows what is cached at once, then refreshes it. Good for prices that may be stale.', out: 'render cached, then update' },
        { hl: 3, note: 'A mutation returns the changed object with its id, so **every** component showing it re-renders. `optimisticResponse` shows it before the reply.', out: 'badge 3, cart page 3' },
        { hl: 4, note: 'The client sends only a **hash** of the query. The request is small and, as a GET, can be cached by a CDN.', out: 'request: about 100 bytes of query' },
        { hl: 5, note: 'If the server has not seen the hash, the client sends the text once. After that everyone benefits.', out: 'stored for all clients' },
      ],
    },
    tryIt: ['Why does a mutation need to return `id`?', 'Which of these responses must never be cached publicly?'],
    idea: [
      'The cache key is `__typename` plus `id` (or `keyFields` that you choose). Without a stable id, objects are stored inside one query and other screens do not update. Lists need a **field policy** so that page two is appended, not overwritten.',
      'Choose a fetch policy per screen: `cache-first` for data that rarely changes, `cache-and-network` for freshness with no blank screen, `network-only` for checkout totals. Server data belongs in the Apollo cache; do not copy it into Redux as well.',
      '**Automatic persisted queries** save bandwidth and enable CDN caching. An **allow-list** (trusted documents registered at build time) is different: the server runs only those, which also blocks hand-written abusive queries. Personal data must not be cached at a shared CDN.',
    ],
    terms: [
      { t: 'Normalised cache', d: 'Each object is stored once and referenced by every query that uses it.' },
      { t: 'Fetch policy', d: 'Whether to read the cache, the network or both.' },
      { t: 'Automatic persisted query', d: 'Send a hash; send the full text only when the server does not know it.' },
      { t: 'Trusted documents', d: 'A build-time allow-list of the queries the server will run.' },
    ],
    defend: ['Request `id` on every object.', 'Use fragments so components declare their own fields.', 'Set a fetch policy on purpose.', 'Allow-list queries for your own apps.'],
    mistakes: ['Refetching every query after every mutation.', 'Treating persisted queries as security when any new query is still accepted.', 'Caching personalised responses publicly.'],
    bad: { title: 'No ids, refetch everything', lang: 'tsx', src: `const [setQty] = useMutation(SET_QTY, {
  refetchQueries: 'active',   // every query on screen, again
});

// query { cart { lines { quantity } } }   no ids: nothing can be merged` },
    code: { title: 'Cache policies, optimistic update, persisted queries (Apollo Client 3)', lang: 'tsx', src: `import { ApolloClient, InMemoryCache, HttpLink, useMutation } from '@apollo/client';
import { createPersistedQueryLink } from '@apollo/client/link/persisted-queries';
import { relayStylePagination } from '@apollo/client/utilities';
import { sha256 } from 'crypto-hash';

export const client = new ApolloClient({
  link: createPersistedQueryLink({ sha256, useGETForHashedQueries: true })
    .concat(new HttpLink({ uri: '/graphql' })),
  cache: new InMemoryCache({
    typePolicies: {
      Product: { fields: { offers: relayStylePagination() } },   // append pages
    },
  }),
});

const [setQty] = useMutation(SET_QTY);
setQty({
  variables: { lineId, quantity },
  optimisticResponse: { setQuantity: { __typename: 'CartLine', id: lineId, quantity } },
});` },
    interview: '“Redux, Zustand or Apollo?” Apollo (or TanStack Query) for server data, because it caches and refetches; a small store for UI state. For scale: fragments, pagination, persisted queries over GET with a CDN, and an allow-list.',
    quiz: { q: 'A mutation succeeds but another component still shows the old quantity. What is the most likely cause?', options: ['Apollo never updates other components', 'The result has no id, so it cannot be matched to the cached object', 'The mutation must use GET', 'DataLoader is missing on the server'], answer: 1, why: 'The cache merges by type and id. Without the id it cannot tell which stored object changed.' },
  },
];
