/* FastAPI lessons n=46, 50, 51, 65. The rest are in fastapi2.js and fastapi3.js; the order of the section is by n (44-65) */
export const FA = [
  {
    id: 'fastapi-sync-async', n: 50, cat: 'fastapi', icon: '🚦', title: 'def vs async def in FastAPI',
    tagline: 'FastAPI runs the two very differently, and picking wrong can freeze your server.',
    problem: 'You write `async def` endpoints that call a normal sync database driver. Under load, every request slows down together, even though CPU usage is low.',
    why: [
      'This is the most asked FastAPI question. The framework supports both styles, but they run in different places, and mixing them incorrectly loses the benefit of async.',
      'It connects directly to the asyncio lesson: an `async def` handler runs **on the event loop**, so anything blocking in it blocks everyone.',
    ],
    demo: {
      title: 'Where each kind of endpoint runs',
      code: ['@app.get("/a")', 'def sync_endpoint():           # plain def', '    return db.query()', '', '@app.get("/b")', 'async def async_endpoint():   # coroutine', '    return await adb.query()', '', '@app.get("/c")', 'async def bad_endpoint():', '    return db.query()         # blocking call'],
      frames: [
        { hl: 1, note: 'FastAPI sees a plain `def` and runs it in a **threadpool** (default about 40 threads), so blocking code is fine and the loop stays free.', out: 'runs in: worker thread' },
        { hl: 5, note: 'An `async def` runs **directly on the event loop**. It is cheapest for I/O because thousands of requests share one thread, but only if you `await` async libraries.', out: 'runs in: event loop' },
        { hl: 6, note: '`await adb.query()` yields while waiting on the database, so other requests proceed.', out: 'loop stays responsive' },
        { hl: 10, note: '**The trap**: a blocking call inside `async def` stalls the loop. Every request waits behind it.', out: 'loop BLOCKED: all requests stall' },
        { hl: 10, note: 'Fix: make it `def`, use an async driver, or wrap the call with `await run_in_threadpool(...)` / `asyncio.to_thread`.', out: 'fixed' },
      ],
    },
    tryIt: ['Which two styles are safe with a blocking library?', 'What is the one style that is dangerous with it?'],
    idea: [
      '**Rule of thumb**: use `async def` only if everything you call inside is awaitable (httpx, asyncpg, SQLAlchemy async, Motor). Otherwise use plain `def` and let FastAPI manage threads.',
      'The threadpool is limited, so a flood of slow sync endpoints can exhaust it. CPU-heavy work belongs in a separate process or worker queue either way.',
      '**Dependencies** (`Depends`) follow the same rule: sync dependencies run in the threadpool, async ones on the loop.',
    ],
    terms: [
      { t: 'Event loop', d: 'Single thread scheduling all coroutines.' },
      { t: 'Threadpool', d: 'Fixed set of threads FastAPI uses for sync endpoints.' },
      { t: 'run_in_threadpool', d: 'Starlette helper to run blocking code off the loop.' },
      { t: 'ASGI', d: 'Async server interface FastAPI is built on (via Starlette).' },
    ],
    defend: ['Match endpoint style to your libraries.', 'Never call `requests`, sync ORM sessions or `time.sleep` in `async def`.', 'Offload CPU-bound work to workers or processes.', 'Load test and watch event-loop lag.'],
    mistakes: ['Marking everything `async` “because FastAPI is async”.', 'Using a sync SQLAlchemy session inside `async def`.', 'Running CPU-heavy code in the event loop.'],
    bad: { title: 'Blocks the loop', lang: 'python', src: `@app.get("/report")
async def report():
    data = requests.get(SLOW_API).json()   # blocking
    return process(data)` },
    code: { title: 'Two correct options', lang: 'python', src: `# Option 1: plain def -> runs in the threadpool
@app.get("/report")
def report():
    return process(requests.get(SLOW_API).json())

# Option 2: async + async client
@app.get("/report2")
async def report2(client: httpx.AsyncClient = Depends(get_client)):
    r = await client.get(SLOW_API)
    return process(r.json())` },
    interview: '“When do you use async def vs def in FastAPI?” Answer with where each runs (loop vs threadpool), the “no blocking calls in async def” rule, and how you would offload CPU work.',
    quiz: { q: 'A FastAPI endpoint is `async def` and calls a blocking `requests.get`. What is the effect?', options: ['Runs in a thread, no problem', 'It blocks the event loop and slows all requests', 'FastAPI raises an error', 'The call is cached'], answer: 1, why: 'Async endpoints run on the event loop. A blocking call there freezes the loop, so use `def`, an async client, or a threadpool wrapper.' },
  },
  {
    id: 'fastapi-depends', n: 51, cat: 'fastapi', icon: '💉', title: 'Dependency injection with Depends',
    tagline: 'Declare what an endpoint needs; FastAPI builds it, shares it and cleans it up.',
    problem: 'Every endpoint opens a DB session, forgets to close it on errors, and re-implements the “current user” check. Tests cannot swap the real database for a fake one.',
    why: [
      '`Depends` is the heart of FastAPI’s design. It covers DB sessions, auth, pagination, rate limits and config, and is how you make code testable.',
      'Interviewers use it to see whether you understand resource lifecycles (yield dependencies) and overriding for tests.',
    ],
    demo: {
      title: 'A request resolving its dependency tree',
      code: ['def get_db():', '    db = Session()', '    try:', '        yield db', '    finally:', '        db.close()', '', 'def current_user(token=Depends(oauth2), db=Depends(get_db)):', '    return db.get(User, decode(token))', '', '@app.get("/me")', 'def me(user=Depends(current_user)):', '    return user'],
      frames: [
        { hl: 11, note: 'A request arrives at `/me`. FastAPI inspects the signature and sees `Depends(current_user)`.', out: 'resolving: current_user' },
        { hl: 7, note: '`current_user` itself needs the token and `get_db`. FastAPI resolves the **whole tree**, and reuses the same `db` within one request.', out: 'resolving: oauth2, get_db' },
        { hl: 3, note: '`get_db` runs up to `yield` and hands the session to the dependants.', out: 'db session opened' },
        { hl: 11, note: 'The endpoint runs with `user` already built and validated.', out: 'endpoint executes' },
        { hl: 5, note: 'After the response, code after `yield` runs: the session is **always closed**, even on errors.', out: 'db.close()' },
        { hl: 12, note: 'In tests: `app.dependency_overrides[get_db] = fake_db` swaps the dependency without touching the endpoint.', out: 'test uses fake_db' },
      ],
    },
    tryIt: ['Find where the DB is closed and why that is reliable.', 'Which line would a test override?'],
    idea: [
      'A dependency is any callable. Its parameters can be dependencies too, so they form a graph that FastAPI resolves per request and caches within that request.',
      '`yield` dependencies give you setup/teardown (sessions, locks, transactions). Router-level or app-level dependencies (`dependencies=[Depends(auth)]`) apply to a whole group of routes.',
      'Combine with `Annotated[...]` aliases (`CurrentUser = Annotated[User, Depends(current_user)]`) for readable signatures. `Security()` adds OAuth scopes.',
    ],
    terms: [
      { t: 'Dependency', d: 'Callable FastAPI calls to produce a value for your endpoint.' },
      { t: 'yield dependency', d: 'Dependency with setup before `yield` and cleanup after.' },
      { t: 'dependency_overrides', d: 'Dict used to replace dependencies in tests.' },
      { t: 'Annotated', d: 'Typing helper to attach `Depends` to a type alias.' },
    ],
    defend: ['Put sessions, auth and config behind `Depends`.', 'Use `yield` so cleanup always runs.', 'Override dependencies in tests instead of monkey-patching.', 'Apply auth at router level so no route is forgotten.'],
    mistakes: ['Creating a global DB session shared across requests.', 'Doing heavy work in a dependency used by every route.', 'Forgetting that dependencies run in the threadpool if sync.'],
    bad: { title: 'Manual, leaky, untestable', lang: 'python', src: `@app.get("/orders")
def orders():
    db = SessionLocal()           # never closed on exceptions
    user = decode(request.headers["Authorization"])   # duplicated everywhere
    return db.query(Order).filter_by(user_id=user.id).all()` },
    code: { title: 'Injected and testable', lang: 'python', src: `def get_db():
    with SessionLocal() as db:
        yield db

CurrentUser = Annotated[User, Depends(current_user)]

@app.get("/orders")
def orders(db: Annotated[Session, Depends(get_db)], user: CurrentUser):
    return db.query(Order).filter_by(user_id=user.id).all()

# tests
app.dependency_overrides[get_db] = lambda: fake_session` },
    interview: '“How does dependency injection work in FastAPI and why is it useful?” Cover the dependency graph, per-request caching, yield-based cleanup, router-level auth and test overrides.',
    quiz: { q: 'What guarantees the DB session is closed when an endpoint raises an exception?', options: ['Python garbage collector only', 'The code after `yield` in a yield dependency (in a finally block)', 'The client closes it', 'Nothing does'], answer: 1, why: 'FastAPI runs the teardown part of a yield dependency after the response, including when the endpoint fails. Use try/finally or a context manager there.' },
  },
  {
    id: 'pydantic-validation', n: 46, cat: 'fastapi', icon: '🧪', title: 'Pydantic validation & response models',
    tagline: 'Parse, validate and shape data at the boundary, and never leak a field by accident.',
    problem: 'A client posts `{"age": "abc"}` and your code crashes deep inside business logic. Another endpoint returns the whole user record, including `password_hash`.',
    why: [
      'FastAPI turns type hints into validation, documentation and serialisation using Pydantic. Understanding it prevents both bad input and accidental data exposure.',
      'Separating **input**, **database** and **output** models is a standard design question and a security best practice.',
    ],
    demo: {
      title: 'A request through validation and output filtering',
      code: ['class UserIn(BaseModel):', '    email: EmailStr', '    age: int = Field(ge=0, le=120)', '    password: str', '', 'class UserOut(BaseModel):', '    id: int', '    email: EmailStr', '', '@app.post("/users", response_model=UserOut)', 'def create(u: UserIn): ...'],
      frames: [
        { hl: 10, note: 'The JSON body arrives and FastAPI hands it to `UserIn` **before your function runs**.', out: '{"email":"a@b.com","age":"abc","password":"x"}' },
        { hl: 2, note: '`age: "abc"` is not an int in range. Validation fails, so your code **never executes**.', out: '422 Unprocessable Entity\nage: Input should be a valid integer' },
        { hl: 2, note: 'A corrected body (`age: 30`) passes. Pydantic coerces types where safe (`"30"` becomes `30` in lax mode).', out: 'UserIn(email=..., age=30)' },
        { hl: 10, note: 'The function returns an object that still contains `password` and other internal fields.', out: 'returned: id, email, age, password_hash' },
        { hl: 9, note: '`response_model=UserOut` **filters and validates the output**, so only `id` and `email` leave the server.', out: '{"id":1,"email":"a@b.com"}' },
      ],
    },
    tryIt: ['Find the exact line that stops bad input before your code runs.', 'Which line removes `password_hash` from the response?'],
    idea: [
      'Use separate models: `UserCreate` (input, has password), `UserInDB` (stored, hash), `UserRead` (output, no secrets). This stops **mass assignment** (clients setting `is_admin`) and data leaks.',
      '`Field` constraints, `field_validator` and `model_validator` express rules; `model_config = ConfigDict(from_attributes=True)` lets models read ORM objects. Pydantic v2 is implemented in Rust and is much faster than v1.',
      'Validation covers **shape and type**, not authorisation. You still need explicit permission checks, and `extra="forbid"` rejects unknown fields.',
    ],
    terms: [
      { t: 'BaseModel', d: 'Class whose annotated fields are validated on creation.' },
      { t: 'response_model', d: 'Schema FastAPI uses to filter and document the output.' },
      { t: 'Mass assignment', d: 'Client sets fields they should not (e.g. `is_admin`).' },
      { t: '422', d: 'HTTP status FastAPI returns for validation errors.' },
    ],
    defend: ['Use separate in/out models.', 'Constrain fields (lengths, ranges, enums, regex).', 'Set `extra="forbid"` for strict inputs.', 'Never return ORM objects without a `response_model`.'],
    mistakes: ['One model for everything, including secrets.', 'Trusting validation as authorisation.', 'Catching and hiding 422 errors instead of fixing the client.'],
    bad: { title: 'One model leaks and over-accepts', lang: 'python', src: `class User(BaseModel):
    id: int | None = None
    email: str
    password_hash: str
    is_admin: bool = False        # client can send is_admin: true

@app.post("/users")
def create(u: User):
    return save(u)                # returns password_hash` },
    code: { title: 'Separate input and output', lang: 'python', src: `class UserCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    email: EmailStr
    password: str = Field(min_length=12)

class UserRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    email: EmailStr

@app.post("/users", response_model=UserRead, status_code=201)
def create(u: UserCreate, db: DB):
    return users.create(db, email=u.email, password_hash=hash_pw(u.password))` },
    interview: '“How do you stop FastAPI leaking sensitive fields?” Use response models, separate schema classes, `extra="forbid"`, and explain that authorisation is checked separately.',
    quiz: { q: 'What does `response_model=UserRead` guarantee?', options: ['The user is authorised', 'Returned data is filtered and validated to the UserRead schema', 'The database is updated', 'The endpoint becomes async'], answer: 1, why: 'FastAPI serialises the return value through the response model, dropping fields not in the schema. It does not check permissions.' },
  },
  {
    id: 'fastapi-production', n: 65, cat: 'fastapi', icon: '🏭', title: 'Running FastAPI in production',
    tagline: 'Workers, connection pools, lifespan hooks, background tasks and health checks.',
    problem: 'The app is fast with `uvicorn --reload` on your laptop. In production it opens a new DB connection per request, exhausts Postgres, and an email “background task” is lost when the pod restarts.',
    why: [
      'Deployment settings decide whether an app survives real traffic. Interviewers ask how you scale, how many workers you run and where background work belongs.',
      'It ties together async, pooling, Docker and CI/CD from the rest of this section.',
    ],
    demo: {
      title: 'Startup, serving and shutdown',
      code: ['@asynccontextmanager', 'async def lifespan(app):', '    app.state.pool = await create_pool()   # startup', '    yield', '    await app.state.pool.close()            # shutdown', '', 'app = FastAPI(lifespan=lifespan)', '', '@app.get("/healthz")', 'def health(): return {"ok": True}'],
      frames: [
        { hl: 2, note: 'On startup the **lifespan** hook creates shared resources once per worker process: DB pool, HTTP client, ML model.', out: 'pool created (size 10)' },
        { hl: 3, note: 'Requests are served. Each reuses a pooled connection rather than opening a new one.', out: 'serving...' },
        { hl: 8, note: '`/healthz` lets the load balancer or Kubernetes know the process is alive (liveness) and ready (readiness).', out: '200 {"ok": true}' },
        { hl: 4, note: 'On SIGTERM (deploy or scale-down) uvicorn stops accepting traffic, finishes in-flight requests, then runs the shutdown code.', out: 'pool closed gracefully' },
        { hl: 6, note: 'Scale out with **more worker processes** (gunicorn + UvicornWorker or `uvicorn --workers`) and more replicas behind a load balancer. Remember pool size x workers x replicas vs the DB connection limit.', out: '4 workers x 10 conns = 40 per pod' },
      ],
    },
    tryIt: ['What runs only once per worker process?', 'Why must pool size be multiplied by workers and replicas?'],
    idea: [
      '**BackgroundTasks** run after the response in the same process: fine for quick, non-critical work, but lost if the process dies. For anything important use a queue (Celery, ARQ, RQ, SQS).',
      'Use `lifespan` (the modern replacement for `startup`/`shutdown` events) to manage pools and clients. Configure with environment variables via `pydantic-settings`, never hard-coded secrets.',
      'Run behind a reverse proxy/load balancer, set timeouts, enable structured logging and request IDs, add CORS only for known origins, and expose `/metrics` for Prometheus.',
    ],
    terms: [
      { t: 'Lifespan', d: 'Async context manager running at app startup and shutdown.' },
      { t: 'Worker', d: 'One OS process serving requests; each has its own memory and loop.' },
      { t: 'Liveness / readiness', d: 'Probes: “is it running?” vs “can it take traffic?”.' },
      { t: 'Graceful shutdown', d: 'Finish in-flight requests before exiting.' },
    ],
    defend: ['Create pools and clients in `lifespan`, not per request.', 'Size pools against the DB limit (workers x replicas).', 'Use a real queue for work that must not be lost.', 'Add health endpoints, timeouts and structured logs.'],
    mistakes: ['Running with `--reload` or one worker in production without thought.', 'Opening a connection inside every endpoint.', 'Treating BackgroundTasks as a durable queue.'],
    bad: { title: 'Connection per request, fragile background work', lang: 'python', src: `@app.post("/signup")
async def signup(u: UserIn, bg: BackgroundTasks):
    conn = await asyncpg.connect(DSN)      # new connection every request
    ...
    bg.add_task(send_welcome_email, u.email)   # lost if the pod restarts` },
    code: { title: 'Pooled and durable', lang: 'python', src: `@asynccontextmanager
async def lifespan(app):
    app.state.pool = await asyncpg.create_pool(DSN, min_size=2, max_size=10)
    yield
    await app.state.pool.close()

app = FastAPI(lifespan=lifespan)

@app.post("/signup", status_code=202)
async def signup(u: UserIn, request: Request):
    async with request.app.state.pool.acquire() as conn:
        user_id = await create_user(conn, u)
    send_welcome_email_task.delay(user_id)      # durable queue
    return {"id": user_id}` },
    interview: '“How would you deploy and scale a FastAPI service?” Mention workers per container, replicas behind a load balancer, connection pool maths, lifespan, queues vs BackgroundTasks, health checks and graceful shutdown.',
    quiz: { q: 'Which is the right place to run a payment-confirmation email that must not be lost?', options: ['FastAPI BackgroundTasks', 'A durable task queue with retries', 'A global thread', 'Inside the response before returning'], answer: 1, why: 'BackgroundTasks live in the web process and vanish if it restarts. A durable queue persists tasks and supports retries.' },
  },
];
