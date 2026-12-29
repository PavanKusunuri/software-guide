/* FastAPI advanced lessons (n=47, 53, 57, 59, 62, 63, 64). The order of the whole section is by n (44-65). */
export const FA3 = [
  {
    id: 'pydantic-advanced', n: 47, cat: 'fastapi', icon: '🔬', title: 'Custom validators, unions and serialization',
    tagline: 'Pydantic v2 beyond type hints: cross-field rules, polymorphic payloads and shaped output.',
    problem: 'A signup form must check that two passwords match, an events API accepts several different payload shapes, and the JSON you return shows internal field names and `Decimal` values in the wrong format. Plain type hints cannot express any of this.',
    why: [
      'FastAPI is only as strong as its Pydantic usage. Real APIs need rules across fields, payloads that come in several shapes, and control over how output looks.',
      'Pydantic v2 renamed much of the v1 API. Interviewers notice whether you know the current names and what the Rust core changed.',
    ],
    demo: {
      title: 'Field rules and whole-model rules',
      code: ['class Signup(BaseModel):', '    email: EmailStr', '    password: str', '    confirm: str', '', '    @field_validator("email")', '    @classmethod', '    def lower(cls, v: str) -> str:', '        return v.lower()', '', '    @model_validator(mode="after")', '    def match(self):', '        if self.password != self.confirm:', '            raise ValueError("passwords do not match")', '        return self'],
      frames: [
        { hl: 1, note: 'Type checks run first. `EmailStr` rejects anything that does not look like an address (it needs the `email-validator` package).', out: 'type check: ok' },
        { hl: 5, note: '`field_validator` runs for **one field**. In the default “after” mode it receives the already-parsed value and must return the value to keep.', out: 'email normalised to ada@example.com' },
        { hl: 10, note: '`model_validator(mode="after")` receives the **whole object**, so it can check rules that involve several fields at once.', out: 'all fields are available' },
        { hl: 13, note: 'Raising `ValueError` becomes a validation error. FastAPI returns 422 with the location and the message.', out: '422: Value error, passwords do not match' },
        { hl: 14, note: 'Return `self`. When validation passes, your endpoint receives a fully checked object.', out: 'Signup(...) built' },
      ],
    },
    tryIt: ['Which validator can compare two fields, and why?', 'What does your endpoint receive if a validator raises?'],
    idea: [
      '**Pydantic v2 names**: `field_validator` replaces `validator`, `model_validator` replaces `root_validator`, `model_dump()` replaces `.dict()`, `model_validate()` replaces `parse_obj`, and `ConfigDict` replaces `class Config`. Use `mode="before"` to clean raw input and `mode="after"` to work on parsed values.',
      '**Discriminated unions** parse payloads that come in several shapes: `Annotated[Card | Bank, Field(discriminator="type")]`, where each class has `type: Literal["card"]` or similar. Pydantic reads the tag and checks only the matching model, which is faster and gives one clear error instead of a noisy list.',
      '**Serialisation**: `computed_field` adds derived values to the output, `field_serializer` formats one field, `alias_generator=to_camel` with `populate_by_name=True` gives camelCase JSON, and `response_model_exclude_none=True` drops nulls. Reusable constrained types use `Annotated[str, StringConstraints(...)]`.',
    ],
    terms: [
      { t: 'field_validator', d: 'Validates or transforms a single field.' },
      { t: 'model_validator', d: 'Validates the whole model, for cross-field rules.' },
      { t: 'Discriminated union', d: 'Union where a tag field selects the matching model.' },
      { t: 'computed_field', d: 'Derived value included when the model is serialised.' },
    ],
    defend: ['Keep validators pure: no database or network calls.', 'Use discriminated unions for polymorphic payloads.', 'Define reusable constrained types with `Annotated`.', 'Put checks that need data (such as unique email) in the service layer.'],
    mistakes: ['Querying the database inside a validator.', 'Using Pydantic v1 names such as `@validator` and `.dict()` in new code.', 'Using a union without a discriminator and then reading confusing error lists.'],
    bad: { title: 'No rule links the fields', lang: 'python', src: `class Payment(BaseModel):
    method: str
    card_number: str | None = None     # only for cards
    iban: str | None = None            # only for bank transfers
    # nothing stops method="card" with no card_number

    @validator("method")               # Pydantic v1 name, deprecated in v2
    def lower(cls, v):
        return v.lower()` },
    code: { title: 'One model per shape, shaped output', lang: 'python', src: `class Card(BaseModel):
    type: Literal["card"]
    number: Annotated[str, StringConstraints(pattern=r"^\\d{16}$")]

class Bank(BaseModel):
    type: Literal["bank"]
    iban: str

Payment = Annotated[Card | Bank, Field(discriminator="type")]

@app.post("/pay")
def pay(p: Payment): ...

class OrderOut(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)
    total: Decimal
    created_at: datetime              # sent as "createdAt"

    @computed_field
    @property
    def total_cents(self) -> int:
        return int(self.total * 100)` },
    interview: '“What changed in Pydantic v2 and how do you handle complex validation?” Mention the Rust core for speed, the renamed APIs, field versus model validators, discriminated unions, serialisers and aliases, and that uniqueness and permission checks belong outside validators.',
    quiz: { q: 'Where is the natural place for a rule that compares two fields of the same model?', options: ['A route dependency only', '`Query()` constraints', 'A `model_validator`, which receives the whole object', 'The `response_model`'], answer: 2, why: 'A model validator runs with every field available, so it can compare them. A field validator sees only its own field (plus earlier ones through the validation info).' },
  },
  {
    id: 'fastapi-settings', n: 53, cat: 'fastapi', icon: '⚙️', title: 'Configuration with pydantic-settings',
    tagline: 'Typed settings from the environment that fail fast when something is wrong.',
    problem: 'The database password is hard-coded, staging and production differ by editing code, and a typo in an environment variable is only discovered when a request first reaches that code path.',
    why: [
      'Configuration that changes between deployments belongs in the **environment**, not in code. This is the twelve-factor rule, and every deployed service follows it.',
      'Interviewers ask how you manage secrets and what happens when configuration is missing. Typed settings give a clean answer: the app refuses to start.',
    ],
    demo: {
      title: 'Typed settings, loaded once',
      code: ['class Settings(BaseSettings):', '    model_config = SettingsConfigDict(env_file=".env")', '    database_url: PostgresDsn', '    secret_key: SecretStr', '    debug: bool = False', '    cors_origins: list[str] = []', '', '@lru_cache', 'def get_settings() -> Settings:', '    return Settings()', '', '@app.get("/info")', 'def info(s: Annotated[Settings, Depends(get_settings)]):', '    return {"debug": s.debug}'],
      frames: [
        { hl: 0, note: 'A `BaseSettings` class declares every setting with a type. Values are read from **environment variables**, matched case-insensitively (`DATABASE_URL`).', out: 'reads DATABASE_URL, SECRET_KEY, DEBUG ...' },
        { hl: 1, note: 'For local development a `.env` file is also read. Real environment variables win over the file. In production set real variables (or mounted secrets) and never commit `.env`.', out: 'priority: env vars > .env > defaults' },
        { hl: 2, note: 'Types are validated when `Settings()` is created. A missing or malformed `DATABASE_URL` raises an error immediately, so the app **fails fast** instead of failing on the first request.', out: 'ValidationError: database_url Field required' },
        { hl: 3, note: '`SecretStr` hides the value in logs and `repr` output. Call `.get_secret_value()` only where you really need the secret.', out: 'secret_key = **********' },
        { hl: 7, note: '`lru_cache` makes `Settings()` run once, so every request shares the same object.', out: 'settings built once' },
        { hl: 12, note: 'Inject with `Depends(get_settings)`. In tests, `app.dependency_overrides[get_settings]` returns a test configuration without touching real environment variables.', out: 'tests override settings' },
      ],
    },
    tryIt: ['What happens at startup if `DATABASE_URL` is missing?', 'Which line makes sure settings are created only once?'],
    idea: [
      'Follow the **twelve-factor** rule: the same build runs in every environment and only the environment variables change. No `if env == "prod"` branches scattered through the code.',
      'Useful options: `env_prefix="APP_"` to namespace variables, `env_nested_delimiter="__"` for nested values (`DB__HOST`), JSON for complex values (`CORS_ORIGINS=["https://app.example.com"]`), and `secrets_dir="/run/secrets"` for Docker or Kubernetes secrets.',
      'Keep settings read-only (`frozen=True`) and inject one object. Do not call `os.getenv` all over the codebase: you lose types, defaults become silent, and tests become hard.',
    ],
    terms: [
      { t: 'BaseSettings', d: 'Pydantic class that loads typed values from the environment.' },
      { t: 'SecretStr', d: 'String type that hides its value when printed or logged.' },
      { t: 'Twelve-factor', d: 'Method of building apps whose config lives in the environment.' },
      { t: 'lru_cache', d: 'Caches a function result so it runs only once.' },
    ],
    defend: ['Validate all settings at startup so bad config stops the app.', 'Use `SecretStr` and keep real secrets out of git.', 'Inject settings with `Depends` so tests can override them.', 'Keep a `.env.example` listing every variable without real values.'],
    mistakes: ['Hard-coding credentials or URLs.', 'Committing the `.env` file.', 'Reading `os.getenv` in many modules with silent string defaults.'],
    bad: { title: 'Silent defaults and a string trap', lang: 'python', src: `import os

DB_URL = os.getenv("DATABASE_URL", "postgresql://admin:admin@localhost/prod")  # silent fallback
DEBUG = os.getenv("DEBUG")        # "false" is a non-empty string, so "if DEBUG:" is True` },
    code: { title: 'Typed, validated, injected', lang: 'python', src: `class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_prefix="APP_", frozen=True)
    database_url: PostgresDsn
    secret_key: SecretStr
    debug: bool = False                  # "false", "0" and "no" parse correctly
    cors_origins: list[str] = []         # APP_CORS_ORIGINS='["https://app.example.com"]'

@lru_cache
def get_settings() -> Settings:
    return Settings()

engine = create_engine(str(get_settings().database_url))` },
    interview: '“How do you manage configuration and secrets?” Environment variables validated by pydantic-settings, fail fast at startup, `SecretStr`, secrets from the platform’s secret manager rather than git, one injected settings object, and overrides in tests.',
    quiz: { q: 'What is the main benefit of loading settings through `BaseSettings` at startup?', options: ['Requests become faster', 'A missing or malformed value stops the app immediately instead of failing later at runtime', 'The settings become public', 'It replaces Docker'], answer: 1, why: 'Validation runs when the settings object is created, so a bad deployment fails at once and visibly instead of on the first request that needs the value.' },
  },
  {
    id: 'fastapi-async-db', n: 57, cat: 'fastapi', icon: '🌀', title: 'Async SQLAlchemy done right',
    tagline: 'AsyncSession, async drivers and the lazy-loading error everyone meets.',
    problem: 'You switched endpoints to `async def` but still use a sync SQLAlchemy session, and the server stalls under load. After moving to `AsyncSession`, touching a relationship suddenly raises `MissingGreenlet`.',
    why: [
      'This is the natural follow-up to the `def` vs `async def` lesson: if you choose an async endpoint, the database layer has to be async as well.',
      '`MissingGreenlet` is the most common async SQLAlchemy error. Knowing why it happens shows real hands-on experience.',
    ],
    demo: {
      title: 'An async engine, session and query',
      code: ['engine = create_async_engine("postgresql+asyncpg://...", pool_size=10)', 'SessionLocal = async_sessionmaker(engine, expire_on_commit=False)', '', 'async def get_db():', '    async with SessionLocal() as db:', '        yield db', '', '@app.get("/orders/{oid}", response_model=OrderRead)', 'async def get_order(oid: int, db: DB):', '    stmt = select(Order).options(selectinload(Order.items)).where(Order.id == oid)', '    order = (await db.scalars(stmt)).one_or_none()', '    if order is None:', '        raise HTTPException(404)', '    return order'],
      frames: [
        { hl: 0, note: 'An **async engine** needs an async-capable driver in the URL: `postgresql+asyncpg://` for Postgres, `sqlite+aiosqlite://` for SQLite. A plain sync driver will not work here.', out: 'driver: asyncpg' },
        { hl: 1, note: '`async_sessionmaker` creates `AsyncSession` objects. `expire_on_commit=False` stops attributes from expiring after a commit, which would otherwise trigger a hidden lazy load that async code cannot perform.', out: 'attributes stay loaded after commit' },
        { hl: 3, note: 'Same session-per-request pattern as before, now with `async with` and `yield`.', out: 'session opened (async)' },
        { hl: 10, note: 'Every database call is **awaited**. While Postgres works, the event loop serves other requests instead of waiting.', out: 'event loop stays free' },
        { hl: 9, note: '**Eager load** what you will return (`selectinload`). An async session cannot lazy-load a relationship when you touch the attribute, and trying raises `MissingGreenlet`.', out: 'items loaded up front' },
        { hl: 13, note: 'Return the object. `response_model` reads attributes that are already loaded and builds the JSON.', out: '200 OrderRead' },
      ],
    },
    tryIt: ['Which line prevents a hidden lazy load after commit?', 'What would happen if `selectinload` were removed and the response included `items`?'],
    idea: [
      'Async database access helps when many requests wait on I/O at once. It does not make one query faster. Sync SQLAlchemy in plain `def` endpoints is often just as good; pick async when the rest of the stack (HTTP clients, queues, WebSockets) is async too.',
      'Pitfalls: implicit lazy loading (`MissingGreenlet`), forgetting `await` (you get a coroutine, not rows), sync libraries inside `async def`, and exhausting the pool. Size `pool_size` plus `max_overflow` against Postgres `max_connections`, and consider PgBouncer when many processes connect.',
      'An `AsyncSession` is **not** safe for concurrent use: with `asyncio.gather`, give each task its own session. For explicit transactions use `async with db.begin():`. For Alembic, use the async template (`alembic init -t async`) or run migrations with a sync URL.',
    ],
    terms: [
      { t: 'AsyncSession', d: 'SQLAlchemy session whose operations are awaited.' },
      { t: 'asyncpg', d: 'Async PostgreSQL driver commonly used with SQLAlchemy.' },
      { t: 'MissingGreenlet', d: 'Error raised when sync-style lazy loading runs in async code.' },
      { t: 'selectinload', d: 'Eager-loading strategy that fetches relations in one extra query.' },
    ],
    defend: ['Use an async driver and `await` every database call.', 'Eager load relationships you return.', 'Never share one `AsyncSession` between concurrent tasks.', 'Size the pool against the database connection limit.'],
    mistakes: ['Using a sync session inside `async def`.', 'Relying on lazy loading in async code.', 'Forgetting `await` and returning a coroutine object.'],
    bad: { title: 'Sync session in an async endpoint', lang: 'python', src: `@app.get("/orders")
async def orders(db: Session = Depends(get_sync_db)):      # sync session
    rows = db.query(Order).all()                           # blocks the event loop
    return [{"id": o.id, "items": [i.name for i in o.items]} for o in rows]   # lazy loads` },
    code: { title: 'Awaited, eager loaded', lang: 'python', src: `@app.get("/orders", response_model=list[OrderRead])
async def orders(db: DB, limit: int = 50):
    stmt = select(Order).options(selectinload(Order.items)).limit(limit)
    return (await db.scalars(stmt)).all()

@app.post("/orders", status_code=201, response_model=OrderRead)
async def create(body: OrderCreate, db: DB):
    order = Order(**body.model_dump())
    db.add(order)
    await db.commit()          # expire_on_commit=False keeps fields readable
    await db.refresh(order)
    return order` },
    interview: '“How do you use SQLAlchemy asynchronously with FastAPI?” `create_async_engine` with an async driver, `async_sessionmaker`, a session per request, awaiting every call, `expire_on_commit=False`, eager loading to avoid `MissingGreenlet`, and pool sizing.',
    quiz: { q: 'What usually causes `MissingGreenlet` in async SQLAlchemy?', options: ['The database driver is too fast', 'Alembic is missing', 'The route is declared with `def`', 'A relationship was lazy-loaded implicitly when an attribute was accessed'], answer: 3, why: 'Lazy loading needs a synchronous database call. In async code it must be replaced by eager loading or an explicit awaited query.' },
  },
  {
    id: 'fastapi-openapi', n: 59, cat: 'fastapi', icon: '📖', title: 'OpenAPI docs, schemas and typed clients',
    tagline: 'Turn the auto-generated docs into a contract frontend teams can trust.',
    problem: 'Frontend developers keep asking what an endpoint returns, the `/docs` page shows `200: string`, and two teams hand-write (and mis-write) the same TypeScript types.',
    why: [
      'Documentation is part of the product. FastAPI already generates it, but quality depends on how well you describe your routes and models.',
      'The OpenAPI schema is a machine-readable contract. It can generate typed clients and catch breaking changes before a release.',
    ],
    demo: {
      title: 'Describing one endpoint well',
      code: ['app = FastAPI(title="Shop API", version="2.1.0", description="Orders and payments")', '', '@app.post(', '    "/orders",', '    response_model=OrderRead,', '    status_code=201,', '    tags=["orders"],', '    summary="Create an order",', '    responses={409: {"model": ErrorOut, "description": "Out of stock"}},', ')', 'def create_order(body: Annotated[OrderCreate, Body(examples=[{"sku": "A1", "qty": 2}])]):', '    """Create an order. Stock is reserved for 15 minutes."""'],
      frames: [
        { hl: 0, note: 'Title, version and description fill the header of `/docs` and the `info` block of `/openapi.json`.', out: 'info: Shop API 2.1.0' },
        { hl: 4, note: '`response_model` and `status_code` document the success response exactly: its schema and the 201 code.', out: '201: OrderRead schema' },
        { hl: 6, note: '`tags` group endpoints in the sidebar, and `summary` is the short title of the operation.', out: 'group: orders' },
        { hl: 8, note: '`responses` documents the other outcomes, such as errors, each with its own schema.', out: '409: ErrorOut' },
        { hl: 11, note: 'The docstring becomes the long description (Markdown works). `Body(examples=[...])` pre-fills the “Try it out” request.', out: 'Try it out is pre-filled' },
        { hl: 0, note: 'Everything ends up in one JSON document, `/openapi.json`. Tools read it to generate **typed clients** (for example `openapi-typescript` or `openapi-generator`), so frontend types cannot drift from the API.', out: 'GET /openapi.json' },
      ],
    },
    tryIt: ['Where does the 409 error appear in the docs?', 'Which line gives the endpoint its long description?'],
    idea: [
      'OpenAPI is the contract. Swagger UI (`/docs`) and ReDoc (`/redoc`) are just viewers of it. For a private API, disable or protect them with `docs_url=None`, `redoc_url=None` and `openapi_url=None`.',
      'Pydantic models drive the schema: `Field(description=..., examples=[...])` documents each field. Set `operation_id` or a `generate_unique_id_function` so generated client methods get clean names instead of `create_order_orders_post`.',
      'Treat the schema as a tested artifact. Export `app.openapi()` in CI and diff it to catch **breaking changes** (a removed field, a changed type) before release. Use `deprecated=True` for old routes and `include_in_schema=False` for internal ones.',
    ],
    terms: [
      { t: 'OpenAPI', d: 'Standard machine-readable description of an HTTP API.' },
      { t: 'tags', d: 'Labels that group operations in the docs.' },
      { t: 'operation_id', d: 'Unique name of an operation, used by client generators.' },
      { t: 'include_in_schema', d: 'Set to False to hide a route from the docs.' },
    ],
    defend: ['Declare `response_model`, `status_code` and error `responses` on every route.', 'Describe fields with `Field(description=..., examples=...)`.', 'Generate typed clients from `/openapi.json`.', 'Diff the schema in CI to detect breaking changes.'],
    mistakes: ['Accepting `dict` bodies, so the schema says only “object”.', 'Leaving auto-generated operation ids that make client method names ugly.', 'Exposing internal admin routes in the public docs.'],
    bad: { title: 'Nothing to document', lang: 'python', src: `@app.post("/orders")                  # no response_model, no status, no tags
def create(body: dict):               # schema shows only "object"
    return do_it(body)                # response shows only "string"/"object"` },
    code: { title: 'A described, client-friendly route', lang: 'python', src: `def unique_id(route: APIRoute) -> str:
    return f"{route.tags[0]}-{route.name}"          # orders-create_order

app = FastAPI(title="Shop API", version="2.1.0", generate_unique_id_function=unique_id)

class OrderCreate(BaseModel):
    sku: str = Field(description="Product SKU", examples=["A1"])
    qty: int = Field(ge=1, le=100, description="Units to order")

@app.post("/orders", response_model=OrderRead, status_code=201, tags=["orders"],
          responses={409: {"model": ErrorOut}})
def create_order(body: OrderCreate):
    """Create an order and reserve stock for 15 minutes."""
    return orders.create(body)` },
    interview: '“How does FastAPI generate docs and how do you keep clients in sync?” OpenAPI is built from type hints and models. Enrich it with tags, summaries, examples and error responses, publish `/openapi.json`, generate typed clients from it, and diff the schema in CI to catch breaking changes.',
    quiz: { q: 'Where does the Swagger UI at `/docs` get its information?', options: ['A hand-written YAML file', 'The OpenAPI JSON that FastAPI generates from your routes and type hints', 'The database', 'Uvicorn logs'], answer: 1, why: 'FastAPI builds the OpenAPI schema from your path operations and Pydantic models, and Swagger UI renders that document.' },
  },
  {
    id: 'fastapi-background-jobs', n: 62, cat: 'fastapi', icon: '⏱️', title: 'Background tasks and job queues',
    tagline: 'Move slow or important work out of the request, without losing it.',
    problem: 'Signup sends an email, resizes an avatar and calls a CRM inside the request, so it takes 6 seconds. After moving the work to `BackgroundTasks`, a deploy restarts the pod and welcome emails silently disappear.',
    why: [
      'Slow work in the request path hurts users, and lost work hurts the business. Knowing which tool fits which job is a standard senior-level question.',
      'It brings together async, idempotency, retries and the database commit order.',
    ],
    demo: {
      title: 'Best-effort vs durable work',
      code: ['@app.post("/signup", status_code=202)', 'async def signup(u: UserIn, bg: BackgroundTasks, db: DB):', '    user = await create_user(db, u)', '    bg.add_task(log_signup, user.id)             # cheap, loss is OK', '    send_welcome.delay(user.id)                  # important: durable queue', '    return {"id": user.id}', '', '# worker process (separate):  celery -A worker worker', '@celery.task(bind=True, max_retries=5, acks_late=True)', 'def send_welcome(self, user_id):', '    try:', '        mailer.send(user_id)', '    except TemporaryError as e:', '        raise self.retry(exc=e, countdown=2 ** self.request.retries)'],
      frames: [
        { hl: 2, note: 'The endpoint does only what the response needs: create the user.', out: 'user saved' },
        { hl: 3, note: '`BackgroundTasks` run **after the response is sent**, inside the same process. They suit cheap, non-critical work such as an audit log. If the process dies, the task is lost.', out: 'runs after the response, same process' },
        { hl: 4, note: '`.delay()` publishes a message to a **broker** (Redis or RabbitMQ). The job is now stored outside the web process.', out: 'message queued in broker' },
        { hl: 5, note: 'The response returns immediately. `202 Accepted` means “accepted, not finished yet”.', out: '202 {"id": 7}' },
        { hl: 9, note: 'A separate **worker** process takes messages from the broker and runs the function. Workers scale independently of the web app.', out: 'worker picks up the job' },
        { hl: 13, note: 'On a temporary failure the task **retries with exponential backoff**. `acks_late=True` confirms the message only after success, so a crashed worker causes redelivery.', out: 'retry in 1s, 2s, 4s ...' },
      ],
    },
    tryIt: ['Which of the two lines survives a pod restart?', 'Why does the second task retry with a growing delay?'],
    idea: [
      'Choose by importance. **BackgroundTasks** suit small best-effort work. A **queue** (Celery, ARQ for asyncio, RQ, Dramatiq, or a cloud queue such as SQS) suits anything slow, important, scheduled or needing retries. CPU-heavy work belongs in workers, not in the web process.',
      'Queues usually give **at-least-once** delivery, so a job can run twice. Make jobs **idempotent** with an idempotency key or a “already sent” flag, so a repeat does no harm.',
      'Pass **ids**, not objects, in messages and let the worker reload fresh data. **Commit the database transaction before publishing**, or the worker may run before the data exists. Return a job id and a `GET /jobs/{id}` status endpoint, and monitor queue length, failures and the age of the oldest job. Use a dead-letter queue for poison messages.',
    ],
    terms: [
      { t: 'Broker', d: 'Message store between web app and workers (Redis, RabbitMQ).' },
      { t: 'Worker', d: 'Separate process that runs queued jobs.' },
      { t: 'Idempotent', d: 'Running it twice has the same effect as running it once.' },
      { t: 'At-least-once', d: 'Delivery guarantee: a message may arrive more than once.' },
    ],
    defend: ['Use a real queue for work that must not be lost.', 'Make jobs idempotent and retry with backoff.', 'Commit the transaction before publishing the job.', 'Monitor queue depth and failed jobs.'],
    mistakes: ['Treating `BackgroundTasks` as a durable queue.', 'Publishing the job before the database commit.', 'Passing large objects instead of ids, which then go stale.'],
    bad: { title: 'Important work in the web process', lang: 'python', src: `@app.post("/signup")
async def signup(u: UserIn, bg: BackgroundTasks, db: DB):
    user = await create_user(db, u)
    bg.add_task(send_welcome_email, user.email)     # lost if the pod restarts
    bg.add_task(resize_avatar, user.avatar)         # heavy work inside the web process
    return user` },
    code: { title: 'Committed, queued, idempotent', lang: 'python', src: `@app.post("/signup", status_code=202)
async def signup(u: UserIn, db: DB):
    user = await create_user(db, u)
    await db.commit()                               # commit BEFORE publishing
    send_welcome.delay(user.id)                     # pass the id, not the object
    return {"id": user.id}

@celery.task(bind=True, max_retries=5, acks_late=True)
def send_welcome(self, user_id: int):
    user = load_user(user_id)
    if user.welcome_sent:                           # idempotent: safe to run twice
        return
    try:
        mailer.send(user.email)
    except TemporaryError as exc:
        raise self.retry(exc=exc, countdown=2 ** self.request.retries)
    mark_welcome_sent(user_id)` },
    interview: '“Where do you run slow or important work?” `BackgroundTasks` only for best-effort jobs; otherwise a queue with workers, retries, idempotent jobs, commit-before-publish, job status for the client, and monitoring of queue depth.',
    quiz: { q: 'Why must queue jobs be idempotent?', options: ['Queues usually deliver at least once, so a job may run more than once', 'Python is single-threaded', 'Redis is fast', 'Workers cannot read databases'], answer: 0, why: 'Retries and redeliveries after crashes mean the same message can be processed twice. An idempotent job makes the repeat harmless.' },
  },
  {
    id: 'fastapi-rate-cache', n: 63, cat: 'fastapi', icon: '🧊', title: 'Rate limiting and caching',
    tagline: 'Protect the API from floods and stop recomputing the same answer.',
    problem: 'One buggy client loops and sends 5,000 requests a second to `/search`, and the same expensive product list is recomputed for every visitor.',
    why: [
      'Rate limiting keeps one caller from hurting everyone else, and caching is the cheapest way to cut latency and database load.',
      'Both are classic design questions, and both are easy to get subtly wrong (shared cache keys, stale data, unfair limits).',
    ],
    demo: {
      title: 'A Redis rate limit and a cache-aside read',
      code: ['async def rate_limit(request: Request, r: Redis = Depends(get_redis)):', '    key = f"rl:{request.client.host}:{int(time.time() // 60)}"', '    count = await r.incr(key)', '    if count == 1:', '        await r.expire(key, 60)', '    if count > 100:', '        raise HTTPException(429, headers={"Retry-After": "60"})', '', '@app.get("/products", dependencies=[Depends(rate_limit)])', 'async def products(r: Redis = Depends(get_redis)):', '    if cached := await r.get("products:v1"):', '        return json.loads(cached)', '    data = await load_products()', '    await r.set("products:v1", json.dumps(data), ex=30)', '    return data'],
      frames: [
        { hl: 1, note: 'Build a key from the client (IP, or better an API key or user id) and the current **minute**. Each minute gets a fresh counter: a **fixed window**.', out: 'key = rl:203.0.113.5:29561234' },
        { hl: 2, note: '`INCR` is atomic in Redis, so many workers and replicas share one correct count.', out: 'count = 57' },
        { hl: 4, note: 'The first hit sets a 60-second expiry so old counters clean themselves up.', out: 'TTL 60s' },
        { hl: 6, note: 'Over the limit: reply **429 Too Many Requests** with `Retry-After`. The expensive work never runs.', out: '429  Retry-After: 60' },
        { hl: 10, note: '**Cache-aside**: look in the cache first. A hit returns in well under a millisecond.', out: 'cache hit' },
        { hl: 12, note: 'On a miss, compute the data the slow way.', out: 'cache miss: loading from the database' },
        { hl: 13, note: 'Store it with a **TTL** (`ex=30`) so stale data fixes itself. The `v1` in the key lets you invalidate everything by changing the version.', out: 'stored for 30 seconds' },
      ],
    },
    tryIt: ['What stops two replicas from counting separately?', 'What happens to cached data after 30 seconds?'],
    idea: [
      '**Rate-limit algorithms**: fixed window (simple, but allows a burst at the boundary), sliding window, **token bucket** (smooths bursts) and leaky bucket. Limit by user id or API key, not only IP, because many users share one IP behind NAT. Where possible enforce limits at the edge (gateway, nginx, CDN) and use Redis in the app for per-user rules. Libraries include slowapi and fastapi-limiter.',
      '**Caching layers**: browser and CDN through HTTP headers (`Cache-Control: max-age=60`, `ETag` with `304 Not Modified`), shared app cache in Redis, and in-process `lru_cache` for small static data. Cache-aside is the usual pattern.',
      'The hard parts are **invalidation** (TTL, delete on write, versioned keys), **stampedes** (many misses at once; use locking or jittered TTLs) and never storing per-user data under a shared key.',
    ],
    terms: [
      { t: '429', d: 'Status meaning “Too Many Requests”.' },
      { t: 'Token bucket', d: 'Limiter that refills tokens over time and allows small bursts.' },
      { t: 'Cache-aside', d: 'App checks cache, loads on a miss, then stores the result.' },
      { t: 'TTL', d: 'Time to live: how long a cached value stays valid.' },
    ],
    defend: ['Return 429 with `Retry-After`.', 'Limit per user or API key, and use Redis so replicas share counts.', 'Give every cache entry a TTL and a versioned key.', 'Invalidate or delete cache entries when the data changes.'],
    mistakes: ['A per-process dict as a cache: it is unbounded, never expires and differs on every replica.', 'One cache key shared by all users for personal data.', 'No jitter on TTLs, so entries expire together and cause a stampede.'],
    bad: { title: 'Shared key, never expires', lang: 'python', src: `CACHE = {}                                       # per process, unbounded, no TTL

@app.get("/profile")
async def profile(user: CurrentUser):
    if "profile" in CACHE:                       # same key for every user!
        return CACHE["profile"]
    CACHE["profile"] = await load_profile(user.id)
    return CACHE["profile"]` },
    code: { title: 'Per-user key, TTL with jitter, invalidate on write', lang: 'python', src: `async def cached(r: Redis, key: str, ttl: int, loader):
    if hit := await r.get(key):
        return json.loads(hit)
    data = await loader()
    await r.set(key, json.dumps(data), ex=ttl + random.randint(0, 5))   # jitter
    return data

@app.get("/profile")
async def profile(user: CurrentUser, r: Redis = Depends(get_redis)):
    return await cached(r, f"profile:{user.id}", 60, lambda: load_profile(user.id))

@app.put("/profile")
async def update(body: ProfileIn, user: CurrentUser, r: Redis = Depends(get_redis)):
    await save_profile(user.id, body)
    await r.delete(f"profile:{user.id}")         # invalidate on write` },
    interview: '“How do you rate limit and cache an API?” Compare limiter algorithms, use Redis so replicas share counters, return 429 with `Retry-After`, apply cache-aside with TTLs and per-user keys, and explain invalidation and stampede protection.',
    quiz: { q: 'A client goes over its rate limit. Which response is the right one?', options: ['200 with an empty list', '500 Internal Server Error', '429 Too Many Requests, ideally with `Retry-After`', '404 Not Found'], answer: 2, why: '429 tells the client it is sending too many requests, and `Retry-After` says when to try again.' },
  },
  {
    id: 'fastapi-observability', n: 64, cat: 'fastapi', icon: '🔭', title: 'Logging, metrics and tracing',
    tagline: 'Find out what production is doing, and why, before users tell you.',
    problem: 'A customer says “checkout failed at 14:03”. You have `print` statements, no request ids, no idea which of three replicas handled it, and no graph of error rates.',
    why: [
      'A service you cannot observe is a service you cannot run. “How would you debug a problem in production?” is a near-certain interview question.',
      'Good logs, metrics and traces turn an hour of guessing into a few minutes of looking.',
    ],
    demo: {
      title: 'One request, three signals',
      code: ['structlog.configure(processors=[merge_contextvars, JSONRenderer()])', 'log = structlog.get_logger()', '', '@app.middleware("http")', 'async def observe(request: Request, call_next):', '    rid = request.headers.get("X-Request-ID", str(uuid4()))', '    bind_contextvars(request_id=rid, path=request.url.path)', '    start = time.perf_counter()', '    response = await call_next(request)', '    log.info("request", status=response.status_code, ms=round((time.perf_counter() - start) * 1000))', '    clear_contextvars()', '    return response', '', 'Instrumentator().instrument(app).expose(app)    # GET /metrics'],
      frames: [
        { hl: 0, note: 'Log as **structured JSON**: one event per line, with fields instead of free text. Log systems (Loki, Elasticsearch, CloudWatch) can then filter by any field.', out: '{"event":"request","status":200,...}' },
        { hl: 5, note: 'Take the caller’s `X-Request-ID` or create one. This **correlation id** ties together every log line produced by one request, even across services.', out: 'request_id = 7f3a...' },
        { hl: 6, note: 'Bind it to a context variable once. Every log line written during this request, even deep inside other functions, now includes it automatically.', out: 'context: request_id, path' },
        { hl: 9, note: 'One access line per request with status and latency. This is the raw material for dashboards and alerts.', out: '{"event":"request","status":200,"ms":42,"request_id":"7f3a"}' },
        { hl: 13, note: 'Expose **metrics** at `/metrics` for Prometheus: request counts, latency histograms and status codes. Alert on error rate and p95 or p99 latency, not on averages.', out: 'http_request_duration_seconds_bucket{...}' },
        { hl: 8, note: '**Tracing** (OpenTelemetry) follows one request across services and the database as a tree of timed spans, so you can see exactly which hop was slow.', out: 'trace: api 180ms -> db 120ms' },
      ],
    },
    tryIt: ['How does a log line deep in a service get the request id?', 'Why alert on p99 latency instead of the average?'],
    idea: [
      'Three pillars: **logs** say what happened, **metrics** say how much and how often (cheap, aggregated), **traces** say where the time went. Start with logs and metrics, and add tracing once you have several services.',
      'Watch the **RED** signals for every endpoint (Rate, Errors, Duration) and the **USE** signals for resources (Utilisation, Saturation, Errors). Add liveness and readiness endpoints, and track event-loop lag.',
      'Never log secrets, tokens or full personal data; log a user id, not an email. Use levels properly (INFO normal, WARNING recoverable, ERROR needs attention), send exceptions to an error tracker with the request id, and use `opentelemetry-instrumentation-fastapi` for traces.',
    ],
    terms: [
      { t: 'Correlation id', d: 'Id attached to every log line of one request.' },
      { t: 'Structured logging', d: 'Logs written as JSON fields rather than text.' },
      { t: 'RED metrics', d: 'Rate, Errors, Duration per endpoint.' },
      { t: 'OpenTelemetry', d: 'Standard for traces, metrics and logs across services.' },
    ],
    defend: ['Log structured JSON with a request id on every line.', 'Expose metrics and alert on error rate and tail latency.', 'Add tracing when requests cross several services.', 'Keep secrets and personal data out of logs.'],
    mistakes: ['Using `print` and unstructured text logs.', 'Logging full request bodies that contain card numbers or tokens.', 'Alerting on average latency, which hides slow outliers.'],
    bad: { title: 'Blind and leaky', lang: 'python', src: `@app.post("/checkout")
async def checkout(order: OrderIn):
    print("checkout started", order)             # includes card data, no request id
    try:
        return await pay(order)
    except Exception:
        print("failed")                          # no stack trace, no context
        raise` },
    code: { title: 'Structured, contextual, safe', lang: 'python', src: `log = structlog.get_logger()      # request_id is added by the middleware

@app.post("/checkout")
async def checkout(order: OrderIn, user: CurrentUser):
    log.info("checkout_started", user_id=user.id, items=len(order.items))
    try:
        return await pay(order)
    except PaymentDeclined as exc:
        log.warning("payment_declined", user_id=user.id, reason=exc.code)
        raise HTTPException(402, "Payment declined")
    except Exception:
        log.exception("checkout_failed", user_id=user.id)     # includes the stack trace
        raise` },
    interview: '“A user reports an error in production. How do you investigate?” Find the request id, search the structured logs, check metrics for changes in error rate and latency, follow the trace to the slow or failing hop, and say what alert or log you would add so it is caught next time.',
    quiz: { q: 'What is a correlation (request) id used for?', options: ['Encrypting responses', 'Rate limiting clients', 'Choosing a cache key', 'Tying together all logs and traces that belong to one request'], answer: 3, why: 'The same id appears on every log line and trace span of a request, so you can reconstruct exactly what happened to it.' },
  },
];
