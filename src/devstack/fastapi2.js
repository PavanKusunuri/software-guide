/* FastAPI core lessons (n=44, 45, 48, 49, 52, 54, 55, 56, 58, 60, 61). The rest are in fastapi.js and fastapi3.js; the order of the section is by n (44-65).
   Path: first app, params, validation, forms/files, errors, async, Depends, routers, settings, middleware/CORS, auth, databases, pagination, OpenAPI, testing, realtime, jobs, cache, observability, production. */
export const FA2 = [
  {
    id: 'fastapi-first-app', n: 44, cat: 'fastapi', icon: '🚀', title: 'Your first FastAPI app',
    tagline: 'Install it, write one endpoint, run it, and read the free interactive docs.',
    problem: 'You have heard FastAPI is fast and easy, but you do not know what actually happens between typing `uvicorn main:app` and a browser showing JSON.',
    why: [
      'Everything else in FastAPI (parameters, validation, auth, tests) hangs off one idea: a **path operation function** registered on an app object. Learn this once and the rest is variations.',
      'Interviewers ask what FastAPI is built on (Starlette for the web layer, Pydantic for data) and what ASGI is, so know the stack, not just the decorator.',
    ],
    demo: {
      title: 'From file to running API',
      code: ['# pip install "fastapi[standard]"', 'from fastapi import FastAPI', '', 'app = FastAPI()', '', '@app.get("/hello/{name}")', 'def hello(name: str):', '    return {"message": f"Hello {name}"}', '', '# run:  fastapi dev main.py'],
      frames: [
        { hl: 3, note: '`FastAPI()` creates the application object: an **ASGI app** (built on Starlette) that holds the route table, the OpenAPI schema and settings.', out: 'app = ASGI application' },
        { hl: 5, note: 'The decorator registers a **path operation**: HTTP method `GET` plus path `/hello/{name}`. This happens once at import time, not per request.', out: 'route table: GET /hello/{name}' },
        { hl: 9, note: 'The server (**Uvicorn**) imports `main:app`, opens the socket and speaks ASGI to your app. `fastapi dev` also reloads on file changes.', out: 'Uvicorn running on http://127.0.0.1:8000' },
        { hl: 6, note: 'Request `GET /hello/Ada` arrives. The router matches the path, takes `name` from the URL as a `str`, and calls your function.', out: 'name = "Ada"' },
        { hl: 7, note: 'The returned dict is serialised to JSON and sent with `Content-Type: application/json`. You never build the response by hand.', out: '200 {"message":"Hello Ada"}' },
        { hl: 5, note: 'Because routes and type hints are known, FastAPI generates an **OpenAPI** schema for free: Swagger UI at `/docs`, ReDoc at `/redoc`, raw JSON at `/openapi.json`.', out: 'GET /docs -> interactive Swagger UI' },
      ],
    },
    tryIt: ['Which line runs once at startup and which runs once per request?', 'Where does the value of `name` come from?'],
    idea: [
      'A **path operation** is an HTTP method plus a path plus a function. `@app.get`, `@app.post`, `@app.put`, `@app.patch` and `@app.delete` register one. Clients see the method and path; the function name is irrelevant to them.',
      'FastAPI is a thin layer: **Starlette** does routing, requests and responses, **Pydantic** does validation, and **Uvicorn** (an ASGI server) handles the sockets. FastAPI glues them together using Python type hints.',
      'Return any JSON-friendly value (dict, list, Pydantic model) and FastAPI serialises it. Use `fastapi dev` or `uvicorn --reload` while developing, and a plain `fastapi run` or uvicorn/gunicorn command without reload in production.',
    ],
    terms: [
      { t: 'ASGI', d: 'Async standard interface between Python web servers and apps.' },
      { t: 'Path operation', d: 'One method + path + function, e.g. `GET /hello/{name}`.' },
      { t: 'OpenAPI', d: 'Machine-readable API description that powers `/docs`.' },
      { t: 'Uvicorn', d: 'ASGI server that runs your `app` object.' },
    ],
    defend: ['Use a virtualenv per project and pin dependency versions.', 'Use the generated `/docs` page to try endpoints while you build.', 'Give the app a `title`, `version` and `description` so the docs are useful.', 'Use auto-reload locally only, never in production.'],
    mistakes: ['Running `python main.py` and wondering why nothing serves (you need an ASGI server).', 'Passing uvicorn the wrong target: it is `module:variable`, such as `main:app`.', 'Leaving `/docs` open on a public production API without deciding whether you want it.'],
    bad: { title: 'Common first-day mix-ups', lang: 'python', src: `# main.py
from fastapi import FastAPI
app = FastAPI()

@app.get("/hello")
def hello():
    return "hi"

# python main.py      <- starts nothing, no server is running
# uvicorn app:main    <- reversed: must be module:variable` },
    code: { title: 'Minimal, runnable app', lang: 'python', src: `# main.py
from fastapi import FastAPI

app = FastAPI(title="Shop API", version="1.0.0")

@app.get("/hello")
def hello():
    return {"message": "hi"}

# terminal:   uvicorn main:app --reload
#             (module "main", variable "app")
# then open:  http://127.0.0.1:8000/docs` },
    interview: '“What is FastAPI built on?” Starlette (ASGI toolkit), Pydantic (validation) and Python type hints, served by an ASGI server such as Uvicorn. Add that the OpenAPI docs are generated from your code, not written by hand.',
    quiz: { q: 'What does `uvicorn main:app` mean?', options: ['Run the function `app` in the file `main`', 'Download a package called `main`', 'Import the module `main` and serve the ASGI object named `app`', 'Start a Docker container named `main`'], answer: 2, why: 'The format is `module:variable`. Uvicorn imports the module and serves the ASGI application object stored in that variable.' },
  },
  {
    id: 'fastapi-params', n: 45, cat: 'fastapi', icon: '🧩', title: 'Path and query parameters',
    tagline: 'How FastAPI knows where each value comes from, and how to constrain it.',
    problem: 'A client calls `/items/abc` where you expected a number, or sends `?limit=-5`. Without declared types you write manual `int()` and `if` checks in every endpoint, and bad input becomes a 500 error.',
    why: [
      'Parameters are how every client talks to your API. FastAPI decides where each value comes from by reading your function signature, so knowing the rule removes most beginner confusion.',
      'Interviewers like the route-ordering trap and the difference between required and optional parameters.',
    ],
    demo: {
      title: 'Path vs query parameters',
      code: ['@app.get("/users/me")', 'def me(): ...', '', '@app.get("/users/{user_id}")', 'def user(user_id: int): ...', '', '@app.get("/items")', 'def items(q: str | None = None,', '          limit: int = Query(10, ge=1, le=100)):', '    ...'],
      frames: [
        { hl: 4, note: 'A name that appears in the path (`{user_id}`) is a **path parameter**. The type `int` makes FastAPI convert `"42"` to `42`.', out: 'GET /users/42  ->  user_id = 42 (int)' },
        { hl: 4, note: 'A bad value such as `/users/abc` cannot become an int, so FastAPI answers **422** before your function runs.', out: '422: Input should be a valid integer' },
        { hl: 7, note: 'Any other simple-typed parameter is a **query parameter**: `?q=shoes&limit=20`. A default makes it optional; no default makes it required.', out: 'q = "shoes", limit = 20' },
        { hl: 8, note: '`Query(10, ge=1, le=100)` adds rules. `?limit=500` fails validation, and leaving `limit` out uses the default 10.', out: 'limit=500 -> 422 less than or equal to 100' },
        { hl: 0, note: 'Order matters: routes are tried top to bottom. `/users/me` is declared **before** `/users/{user_id}`; otherwise `"me"` would be matched as a user_id and fail the int conversion.', out: 'GET /users/me -> me()' },
      ],
    },
    tryIt: ['Which parameters are required and which are optional?', 'What would happen if the two `/users` routes swapped places?'],
    idea: [
      'The rule: a name in the path template is a **path** parameter; a simple type (int, str, bool, float, Enum, UUID, date) that is not in the path is a **query** parameter; a Pydantic model is the request **body**.',
      'Use `Annotated[int, Query(ge=1, le=100)] = 10` (the modern style) and `Path(gt=0)` for validation. A list query parameter needs `Query` explicitly, for example `tags: Annotated[list[str], Query()] = []` gives `?tags=a&tags=b`.',
      'Use an `Enum` or `Literal` to restrict a value to fixed choices. An invalid choice returns 422 and lists the allowed values. Booleans accept `true`, `false`, `1`, `0`, `yes` and `no`.',
    ],
    terms: [
      { t: 'Path parameter', d: 'Value inside the URL path, such as `{user_id}`.' },
      { t: 'Query parameter', d: 'Value after the `?`, such as `?limit=20`.' },
      { t: 'Query() / Path()', d: 'Helpers that add validation and metadata to a parameter.' },
      { t: '422', d: 'Status FastAPI returns when a parameter fails validation.' },
    ],
    defend: ['Always type your parameters.', 'Give `limit`-style parameters a default and an upper bound.', 'Declare static routes before dynamic ones.', 'Use an Enum or Literal for fixed choices.'],
    mistakes: ['Letting clients request `limit=1000000`.', 'Declaring `/items/{id}` before `/items/export`, so `export` is read as an id.', 'Forgetting `Query()` on a list parameter, so FastAPI expects it in the request body instead.'],
    bad: { title: 'Untyped and unbounded', lang: 'python', src: `@app.get("/items")
def items(limit):                  # untyped: always a str
    n = int(limit)                 # "abc" -> ValueError -> 500
    return db.fetch(n)             # limit=10**9 is allowed` },
    code: { title: 'Typed, validated, bounded', lang: 'python', src: `@app.get("/items")
def items(
    limit: Annotated[int, Query(ge=1, le=100)] = 10,
    offset: Annotated[int, Query(ge=0)] = 0,
    sort: Literal["price", "name"] = "name",
):
    return db.fetch(limit, offset, sort)

@app.get("/items/export")          # static route first
def export(): ...

@app.get("/items/{item_id}")
def item(item_id: Annotated[int, Path(gt=0)]): ...` },
    interview: '“How does FastAPI know whether a parameter is a path, query or body value?” Path if the name is in the route template, query for simple types otherwise, body for Pydantic models. Mention 422 errors, `Query`/`Path` constraints and route ordering.',
    quiz: { q: 'For `@app.get("/items/{id}")` with `def get(id: int, verbose: bool = False)`, what is `verbose`?', options: ['A path parameter', 'A request body field', 'A header', 'An optional query parameter'], answer: 3, why: 'It is not in the path template and has a simple type with a default, so it is an optional query parameter such as `?verbose=true`.' },
  },
  {
    id: 'fastapi-forms-files', n: 48, cat: 'fastapi', icon: '📎', title: 'Headers, cookies, forms and file uploads',
    tagline: 'Not every input is JSON. Read headers, cookies, form fields and uploads safely.',
    problem: 'Your upload endpoint reads a 2 GB video fully into memory, trusts the client’s file name, and the `X-Request-ID` header is ignored because it was declared as a query parameter.',
    why: [
      'Browsers send forms and files, clients put API keys in headers, and sessions live in cookies. FastAPI has a separate declaration for each source, and a plain parameter is always a query parameter.',
      'File handling is a classic place to leak memory or open a security hole, so interviewers use it to test practical judgement.',
    ],
    demo: {
      title: 'Four more places a value can come from',
      code: ['@app.post("/avatar")', 'async def avatar(', '    file: UploadFile,', '    title: Annotated[str, Form()] = "",', '    user_agent: Annotated[str | None, Header()] = None,', '    session: Annotated[str | None, Cookie()] = None,', '):', '    if file.content_type not in ALLOWED:', '        raise HTTPException(415)', '    await save_in_chunks(file)', '    return {"name": file.filename}'],
      frames: [
        { hl: 4, note: '`Header()` reads an HTTP header. FastAPI converts underscores to hyphens, so `user_agent` reads `User-Agent` (header names are case-insensitive).', out: 'user_agent = "curl/8.5"' },
        { hl: 5, note: '`Cookie()` reads a named cookie from the request’s `Cookie` header.', out: 'session = "abc123"' },
        { hl: 3, note: 'HTML forms send `application/x-www-form-urlencoded` or `multipart/form-data`, not JSON. `Form()` reads one field. It needs the `python-multipart` package, and one route cannot mix form fields with a JSON body.', out: 'title = "Me at the beach"' },
        { hl: 2, note: '`UploadFile` is a **spooled** file: small uploads stay in memory, large ones spill to disk. It exposes `filename`, `content_type`, `size` and async `read`/`write`/`seek`/`close`.', out: 'file.filename = "me.png"' },
        { hl: 7, note: 'Never trust the client’s `content_type` or `filename`. Check the type against an allow-list, enforce a size limit and choose your own storage name.', out: '415 Unsupported Media Type' },
        { hl: 9, note: 'Read in **chunks** in a loop and stream to disk or object storage, so memory stays flat even for huge files.', out: 'memory stays flat' },
      ],
    },
    tryIt: ['Which header does `user_agent` read?', 'Why is reading the whole file with one `.read()` risky?'],
    idea: [
      'Each input source has its own declaration: `Path`, `Query`, `Header`, `Cookie`, `Form`, `File` and `Body`. They share the same validation options (`min_length`, `pattern`, `ge`, and so on).',
      'Underscores in a header parameter become hyphens. Use `alias=` for unusual names, and type it `list[str]` if a header can repeat.',
      'Prefer `UploadFile` over `bytes`: `bytes` loads the whole file into memory. Also limit request size at the reverse proxy (for example `client_max_body_size` in nginx) because the app only sees the data after it has been received.',
    ],
    terms: [
      { t: 'Header()', d: 'Declares a parameter read from an HTTP header.' },
      { t: 'Cookie()', d: 'Declares a parameter read from a cookie.' },
      { t: 'Form()', d: 'Declares a field read from form-encoded data.' },
      { t: 'UploadFile', d: 'Spooled file object for uploads, with async methods.' },
    ],
    defend: ['Prefer `UploadFile` over `bytes` for files.', 'Enforce a maximum size and an allow-list of types.', 'Store files under a generated name, ideally in object storage.', 'Send API keys in headers, never in query strings.'],
    mistakes: ['Using `file.filename` to build a path, which allows `../../etc/passwd` traversal.', 'Loading a whole upload with `.read()` into memory.', 'Putting secrets in query strings, where they end up in access logs.'],
    bad: { title: 'Whole file in RAM, client picks the path', lang: 'python', src: `@app.post("/upload")
async def upload(file: UploadFile):
    data = await file.read()                              # all of it in memory
    open("/srv/uploads/" + file.filename, "wb").write(data)   # path traversal
    return "ok"` },
    code: { title: 'Validated, chunked, own file name', lang: 'python', src: `MAX = 5 * 1024 * 1024
EXT = {"image/png": "png", "image/jpeg": "jpg"}

@app.post("/upload", status_code=201)
async def upload(file: UploadFile):
    if file.content_type not in EXT:
        raise HTTPException(415, "PNG or JPEG only")
    name = f"{uuid4()}.{EXT[file.content_type]}"       # our name, not theirs
    size = 0
    with open(f"/srv/uploads/{name}", "wb") as out:
        while chunk := await file.read(1024 * 1024):
            size += len(chunk)
            if size > MAX:
                raise HTTPException(413, "File too large")  # also delete the partial file
            out.write(chunk)
    return {"id": name}` },
    interview: '“How do you handle file uploads safely in FastAPI?” Use `UploadFile`, read in chunks, enforce size and type limits, generate your own file name, store in object storage, and set a body limit at the proxy as well.',
    quiz: { q: 'Which declaration reads the `X-Request-ID` request header?', options: ['`x_request_id: str`', '`x_request_id: Annotated[str, Header()]`', '`x_request_id: Annotated[str, Cookie()]`', '`x_request_id: Annotated[str, Query()]`'], answer: 1, why: 'Without `Header()` a plain `str` is a query parameter. `Header()` reads the header, and the underscores map to hyphens.' },
  },
  {
    id: 'fastapi-errors', n: 49, cat: 'fastapi', icon: '🚨', title: 'Status codes and error handling',
    tagline: 'Return the right code, one consistent error shape, and never leak internals.',
    problem: 'A missing record returns `200` with `null`, a bug returns an HTML 500 page, and each endpoint invents its own error JSON. Client developers cannot tell what went wrong.',
    why: [
      'Clients branch on status codes and error bodies. Consistent errors are the difference between an API people can integrate and one they fight.',
      'Interviewers ask how you turn domain errors into HTTP responses, and what FastAPI already does for you on validation failures.',
    ],
    demo: {
      title: 'From a failing lookup to a clean error',
      code: ['@app.get("/orders/{order_id}", status_code=200)', 'def get_order(order_id: int):', '    order = repo.find(order_id)', '    if order is None:', '        raise HTTPException(status_code=404, detail="Order not found")', '    return order', '', 'class OutOfStock(Exception): ...', '', '@app.exception_handler(OutOfStock)', 'async def out_of_stock(request, exc):', '    return JSONResponse(status_code=409, content={"error": "out_of_stock"})'],
      frames: [
        { hl: 0, note: 'The decorator sets the **success** status. Use 201 for a create, 204 when there is no body, and 200 otherwise.', out: 'success status: 200' },
        { hl: 3, note: 'A missing record must not be returned as `None` with a 200. The client would think the call worked.', out: 'order is None' },
        { hl: 4, note: '`raise HTTPException` stops the endpoint immediately. FastAPI turns it into JSON with the status code and a `detail`.', out: '404 {"detail":"Order not found"}' },
        { hl: 7, note: 'Business code should not know about HTTP. It raises its own exception, such as `OutOfStock`.', out: 'service raises OutOfStock' },
        { hl: 9, note: '`@app.exception_handler` maps that exception to a response in one place, so every route returns the same error format.', out: '409 {"error":"out_of_stock"}' },
        { hl: 0, note: 'FastAPI also handles validation itself: a `RequestValidationError` becomes a 422 with a list of field errors (you can override it), and any unexpected exception becomes a 500.', out: '422 and 500 handled for you' },
      ],
    },
    tryIt: ['Which line decides the success status code?', 'Where would you change the shape of every error response?'],
    idea: [
      'Status families: **2xx** success (200 OK, 201 Created, 204 No Content), **4xx** the client made a mistake (400, 401, 403, 404, 409, 422, 429), **5xx** the server failed (500, 503). The `status` module has readable names such as `status.HTTP_404_NOT_FOUND`.',
      '`HTTPException(status_code, detail, headers)` covers simple cases. Custom exception classes plus `@app.exception_handler` keep business logic free of HTTP. Override the `RequestValidationError` handler if you want 422 bodies in your own format.',
      'Document errors with `responses={404: {"model": ErrorOut}}` in the decorator so they show up in the OpenAPI docs. A single error shape (`code`, `message`, `details`), like RFC 9457 problem details, makes clients simple.',
    ],
    terms: [
      { t: 'HTTPException', d: 'Raise it to return an error response immediately.' },
      { t: 'exception_handler', d: 'Maps an exception class to a response for the whole app.' },
      { t: 'RequestValidationError', d: 'Raised when input fails validation; becomes a 422.' },
      { t: 'status', d: 'Module of named HTTP status constants.' },
    ],
    defend: ['Use the right code: 201 create, 404 missing, 409 conflict, 422 invalid input.', 'Raise domain exceptions in services and translate them in handlers.', 'Use one error JSON shape everywhere.', 'Log 5xx errors with a request id and return a generic message.'],
    mistakes: ['Returning 200 with `{"error": ...}` in the body.', 'Sending the stack trace or SQL error text to the client.', 'Wrapping endpoints in `except Exception` and hiding real bugs as 400s.'],
    bad: { title: 'Wrong codes, leaked internals', lang: 'python', src: `@app.get("/orders/{order_id}")
def get_order(order_id: int):
    try:
        return repo.find(order_id)          # None -> 200 with null
    except Exception as e:
        return {"error": str(e)}            # 200 and leaks internals` },
    code: { title: 'Domain error, one handler', lang: 'python', src: `class OrderNotFound(Exception):
    def __init__(self, order_id: int):
        self.order_id = order_id

@app.exception_handler(OrderNotFound)
async def not_found(request: Request, exc: OrderNotFound):
    return JSONResponse(
        status_code=404,
        content={"code": "order_not_found", "message": f"Order {exc.order_id} does not exist"},
    )

@app.get("/orders/{order_id}", responses={404: {"model": ErrorOut}})
def get_order(order_id: int):
    return orders.get_or_raise(order_id)    # raises OrderNotFound` },
    interview: '“How do you handle errors in FastAPI?” `HTTPException` for simple cases, custom exceptions with handlers for domain errors, overriding the 422 handler, correct status codes, and never leaking internals to the client.',
    quiz: { q: 'A client POSTs a body whose field has the wrong type. What does FastAPI return by default?', options: ['200 with an error field', '500 Internal Server Error', '422 Unprocessable Entity', '404 Not Found'], answer: 2, why: 'Validation failures raise `RequestValidationError`, which FastAPI turns into a 422 response listing each invalid field.' },
  },
  {
    id: 'fastapi-routers', n: 52, cat: 'fastapi', icon: '🗂️', title: 'APIRouter and project structure',
    tagline: 'Split a growing app into routers, schemas, services and settings.',
    problem: 'Your `main.py` has 40 routes, 10 models and database code. Two people edit it and hit merge conflicts every day, and `/v1` and `/v2` are copy-pasted versions of each other.',
    why: [
      'Real projects are never one file. `APIRouter` is how FastAPI scales a codebase, and it lets a group of routes share a prefix, tags and dependencies.',
      'Interviewers ask how you structure a service so it stays testable and where business logic should live.',
    ],
    demo: {
      title: 'A router mounted on the app',
      code: ['# app/routers/orders.py', 'router = APIRouter(prefix="/orders", tags=["orders"],', '                   dependencies=[Depends(require_user)])', '', '@router.get("/{order_id}")', 'def get_order(order_id: int): ...', '', '# app/main.py', 'app = FastAPI()', 'app.include_router(orders.router)', 'app.include_router(users.router, prefix="/v1")'],
      frames: [
        { hl: 1, note: '`APIRouter` is a mini app. It carries a shared `prefix`, `tags` (grouping in the docs) and `dependencies` that apply to **every** route inside it.', out: 'router: /orders, auth required' },
        { hl: 4, note: 'Paths inside a router are relative to its prefix, so this is really `GET /orders/{order_id}`.', out: 'GET /orders/{order_id}' },
        { hl: 9, note: '`include_router` mounts the router on the app. Until you include it, none of its routes are served.', out: 'orders routes registered' },
        { hl: 10, note: 'Including with another `prefix` moves the whole router, so `/v1` here gives `GET /v1/users/...`. It is also a cheap way to version.', out: 'GET /v1/users/...' },
        { hl: 8, note: '`main.py` stays tiny: create the app, add middleware, include routers, set the lifespan. That is all.', out: 'main.py = wiring only' },
      ],
    },
    tryIt: ['What is the full URL of the order route?', 'What would you change to put every route under `/api`?'],
    idea: [
      'A typical layout: `app/main.py`, `app/routers/` (HTTP layer), `app/schemas/` (Pydantic), `app/models/` (ORM), `app/services/` (business rules), `app/deps.py` (dependencies) and `app/core/config.py` (settings).',
      'Keep **routers thin**: parse the request, call a service, shape the response. Rules that live in services can be tested without HTTP and reused from workers or scripts.',
      'Router-level `dependencies` enforce auth for the whole group, so a new route cannot forget it. Load configuration from environment variables with `pydantic-settings`.',
    ],
    terms: [
      { t: 'APIRouter', d: 'Group of routes with shared prefix, tags and dependencies.' },
      { t: 'include_router', d: 'Mounts a router onto the app or another router.' },
      { t: 'Service layer', d: 'Plain Python modules holding business rules, free of HTTP.' },
      { t: 'pydantic-settings', d: 'Typed settings read from environment variables.' },
    ],
    defend: ['Split by feature, one router per resource.', 'Keep route functions thin and put rules in services.', 'Apply authentication at router level.', 'Read settings from the environment, not from code.'],
    mistakes: ['One giant `main.py`.', 'Circular imports because routers import `app` from `main`.', 'SQL and business rules written inside route functions.'],
    bad: { title: 'Everything in one file', lang: 'python', src: `# main.py
app = FastAPI()
engine = create_engine("postgresql://admin:secret@db/prod")   # hard-coded

@app.get("/orders")
def list_orders(): ...

@app.post("/orders")
def create_order(): ...

@app.get("/users")
def list_users(): ...
# ...40 more routes, models and helpers` },
    code: { title: 'Router per feature, thin handlers', lang: 'python', src: `# app/routers/orders.py
router = APIRouter(prefix="/orders", tags=["orders"], dependencies=[Depends(require_user)])

@router.post("", status_code=201, response_model=OrderRead)
def create(body: OrderCreate, svc: Annotated[OrderService, Depends(get_order_service)]):
    return svc.create(body)

# app/main.py
from app.routers import orders, users

app = FastAPI(lifespan=lifespan)
app.include_router(orders.router, prefix="/api")
app.include_router(users.router, prefix="/api")` },
    interview: '“How do you structure a large FastAPI app?” Routers per domain, separate schemas, models and services, dependencies for cross-cutting concerns, settings from the environment and a lifespan for shared resources. Create `app` only in `main.py` to avoid circular imports.',
    quiz: { q: 'What does `prefix="/orders"` on an `APIRouter` do?', options: ['Makes every route in it async', 'Enables CORS for it', 'Renames the router’s functions', 'Prepends `/orders` to every route path in that router'], answer: 3, why: 'The prefix is added in front of each path declared on the router, so `"/{order_id}"` becomes `/orders/{order_id}`.' },
  },
  {
    id: 'fastapi-middleware-cors', n: 54, cat: 'fastapi', icon: '🧱', title: 'Middleware and CORS',
    tagline: 'Code that wraps every request, and the browser rule that blocks your frontend.',
    problem: 'Your React app on `localhost:3000` calls the API on `localhost:8000` and the browser blocks every request with a CORS error, even though curl works. You also have no request logging or timing.',
    why: [
      'Middleware is where cross-cutting concerns live: request IDs, access logs, timing, compression and security headers.',
      'CORS is one of the most common real-world errors and a frequent interview question, because the fix is easy but the reason is often misunderstood.',
    ],
    demo: {
      title: 'A preflight, then a wrapped request',
      code: ['app.add_middleware(', '    CORSMiddleware,', '    allow_origins=["https://app.example.com"],', '    allow_methods=["GET", "POST"],', '    allow_credentials=True,', ')', '', '@app.middleware("http")', 'async def timing(request: Request, call_next):', '    start = time.perf_counter()', '    response = await call_next(request)', '    response.headers["X-Process-Time"] = str(time.perf_counter() - start)', '    return response'],
      frames: [
        { hl: 2, note: 'A page on `app.example.com` calls your API on a **different origin**. For non-simple requests (JSON bodies, custom headers, PUT/DELETE) the browser first sends a **preflight** `OPTIONS` request asking whether that is allowed.', out: 'OPTIONS /orders\nOrigin: https://app.example.com' },
        { hl: 1, note: '`CORSMiddleware` answers the preflight with `Access-Control-Allow-*` headers. Without them the browser blocks the response. curl is unaffected because CORS is enforced **by browsers**, not by servers.', out: 'Access-Control-Allow-Origin: https://app.example.com' },
        { hl: 4, note: 'Browsers refuse the wildcard `*` together with credentials (cookies), so with `allow_credentials=True` list the exact origins.', out: 'credentials need exact origins' },
        { hl: 7, note: 'A middleware wraps **every** request. `call_next` hands the request on to the rest of the app.', out: 'request enters middleware' },
        { hl: 10, note: 'Code before `call_next` runs on the way in, code after it on the way out. Here we measure the time and add a response header.', out: 'X-Process-Time: 0.0123' },
        { hl: 0, note: 'Order matters: the **last** middleware added is the outermost, so it runs first on the way in and last on the way out.', out: 'last added = outermost' },
      ],
    },
    tryIt: ['What does the browser send before a JSON POST to another origin?', 'Which line adds work after the endpoint has finished?'],
    idea: [
      'Use middleware for concerns that apply to **every** request: request IDs, access logs, timing, `GZipMiddleware`, `TrustedHostMiddleware`, HTTPS redirects and security headers. Per-route concerns such as auth and the DB session belong in dependencies.',
      'The `@app.middleware("http")` decorator is the easy form. It is built on `BaseHTTPMiddleware`, which has known limits with streaming responses and `contextvars`, so hot paths often use a pure ASGI middleware instead.',
      'CORS is a **browser** security rule. The server only declares which origins may call it. It is not authentication: curl, scripts and other servers ignore it entirely.',
    ],
    terms: [
      { t: 'Origin', d: 'Scheme + host + port, such as `https://app.example.com`.' },
      { t: 'Preflight', d: 'Automatic `OPTIONS` request a browser sends before some cross-origin calls.' },
      { t: 'CORSMiddleware', d: 'Starlette middleware that adds the CORS response headers.' },
      { t: 'call_next', d: 'Function that passes the request to the next layer.' },
    ],
    defend: ['List exact allowed origins in production.', 'Add a request-ID middleware and put the ID in every log line.', 'Keep per-route logic in dependencies, not middleware.', 'Enable `GZipMiddleware` for large JSON responses.'],
    mistakes: ['Using `allow_origins=["*"]` on an API that relies on cookies.', 'Believing CORS protects the API from non-browser clients.', 'Doing slow or blocking work inside middleware that runs for every request.'],
    bad: { title: 'Wide open', lang: 'python', src: `app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],          # any site may call the API
    allow_credentials=True,       # and browsers reject * with credentials anyway
    allow_methods=["*"],
    allow_headers=["*"],
)` },
    code: { title: 'Exact origins and a request ID', lang: 'python', src: `app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,     # ["https://app.example.com"]
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)

@app.middleware("http")
async def request_id(request: Request, call_next):
    rid = request.headers.get("X-Request-ID", str(uuid4()))
    response = await call_next(request)
    response.headers["X-Request-ID"] = rid
    return response` },
    interview: '“Why do you get a CORS error and how do you fix it?” Explain origin and preflight, that browsers enforce it, `CORSMiddleware` with exact origins, and that CORS is not an authentication mechanism.',
    quiz: { q: 'A `curl` call to your API works, but the browser frontend gets a CORS error. Why?', options: ['The API is down', 'The JSON is invalid', 'curl uses HTTP/2', 'Browsers enforce CORS and the API is not sending the right `Access-Control-Allow-*` headers'], answer: 3, why: 'CORS is checked by the browser against response headers. curl does not enforce it, so only the browser fails until the middleware allows the origin.' },
  },
  {
    id: 'fastapi-auth', n: 55, cat: 'fastapi', icon: '🔐', title: 'Authentication with OAuth2 and JWT',
    tagline: 'Hash passwords, issue tokens, protect routes with one dependency.',
    problem: 'Passwords are stored in plain text, and every endpoint trusts a `user_id` sent in the URL, so any caller can read anyone else’s orders.',
    why: [
      'Authentication appears in nearly every real API and every interview. FastAPI’s security utilities plug into the OpenAPI docs, so the `/docs` page gets a working Authorize button.',
      'It is also the best example of `Depends` doing real work: one dependency protects any route that asks for it.',
    ],
    demo: {
      title: 'Login, token, protected route',
      code: ['oauth2 = OAuth2PasswordBearer(tokenUrl="token")', '', '@app.post("/token")', 'def login(form: Annotated[OAuth2PasswordRequestForm, Depends()], db: DB):', '    user = authenticate(db, form.username, form.password)', '    return {"access_token": make_jwt(user.id), "token_type": "bearer"}', '', 'def current_user(token: Annotated[str, Depends(oauth2)], db: DB):', '    user_id = decode_jwt(token)      # 401 if bad or expired', '    return db.get(User, user_id)', '', '@app.get("/me")', 'def me(user: Annotated[User, Depends(current_user)]):', '    return user'],
      frames: [
        { hl: 3, note: 'The client sends username and password as **form data** to `/token`. `OAuth2PasswordRequestForm` reads the standard OAuth2 fields.', out: 'POST /token\nusername=ada&password=***' },
        { hl: 4, note: 'Compare the password against a stored **hash** (argon2 or bcrypt), never plain text. A wrong user or password gives the same generic 401.', out: 'password hash verified' },
        { hl: 5, note: 'Return a signed **JWT** that contains the user id and an expiry. The server stays stateless: it stores no session.', out: '{"access_token":"eyJ...","token_type":"bearer"}' },
        { hl: 0, note: '`OAuth2PasswordBearer` tells FastAPI to read `Authorization: Bearer <token>` from later requests, and adds the Authorize button to `/docs`.', out: 'Authorization: Bearer eyJ...' },
        { hl: 8, note: '`current_user` verifies the signature and expiry. A bad token raises 401 with a `WWW-Authenticate: Bearer` header.', out: 'user_id = 7' },
        { hl: 12, note: 'Any endpoint that declares `Depends(current_user)` is now protected and receives the user object.', out: 'GET /me  ->  200 user' },
      ],
    },
    tryIt: ['Where is the password checked, and where is the token checked?', 'How does a route become protected?'],
    idea: [
      '**Authentication** is who you are (login, token). **Authorization** is what you may do (roles, scopes, ownership). FastAPI gives you the plumbing for the first, and dependencies such as `require_role("admin")` for the second.',
      'A JWT has three parts: header, payload and signature. It is **signed, not encrypted**, so never put secrets in it. Keep access tokens short (minutes) and pair them with a refresh token. Use a maintained library such as PyJWT, and argon2-cffi or bcrypt for hashing.',
      'Always use HTTPS. Check **ownership** in the query (`WHERE user_id = current_user.id`), not just that the caller is logged in; otherwise any user can read other users’ objects (an IDOR bug). For machine clients, `APIKeyHeader` supports API keys.',
    ],
    terms: [
      { t: 'Bearer token', d: 'Credential sent as `Authorization: Bearer <token>`.' },
      { t: 'JWT', d: 'Signed token carrying claims such as `sub` and `exp`.' },
      { t: 'Password hashing', d: 'One-way, slow hash (argon2, bcrypt) with a salt.' },
      { t: 'IDOR', d: 'Reading another user’s object by changing an id.' },
    ],
    defend: ['Hash passwords with argon2 or bcrypt, never MD5 or SHA-1.', 'Use short-lived access tokens and load the secret key from the environment.', 'Take the user from the token, and filter queries by that user.', 'Return the same generic message for a wrong user or a wrong password.'],
    mistakes: ['Hard-coding `SECRET_KEY` in the repository.', 'Trusting an id from the URL or body instead of the token.', 'Putting sensitive data in a JWT payload, which is only base64-encoded.', 'Accepting tokens without checking expiry and the allowed algorithm.'],
    bad: { title: 'Trusts the client, plain text passwords', lang: 'python', src: `@app.get("/users/{user_id}/orders")
def orders(user_id: int, db: DB):          # anyone can pass any id
    return db.query(Order).filter_by(user_id=user_id).all()

def login(name: str, password: str):
    return db.query(User).filter_by(name=name, password=password).first()   # plain text` },
    code: { title: 'Identity comes from the token', lang: 'python', src: `# passwords are stored as argon2 hashes (PasswordHasher().hash / .verify)

def current_user(token: Annotated[str, Depends(oauth2)], db: DB) -> User:
    try:
        payload = jwt.decode(token, SECRET, algorithms=["HS256"])   # checks exp too
    except jwt.InvalidTokenError:
        raise HTTPException(401, "Invalid token", headers={"WWW-Authenticate": "Bearer"})
    return db.get(User, int(payload["sub"]))

@app.get("/orders")
def my_orders(user: Annotated[User, Depends(current_user)], db: DB):
    return db.query(Order).filter_by(user_id=user.id).all()   # id from the token` },
    interview: '“How would you implement auth in FastAPI?” Hash passwords, issue short-lived JWTs from `/token`, verify them in a `current_user` dependency applied per router, check ownership or roles for authorisation, use HTTPS, and keep the secret out of code.',
    quiz: { q: 'Why is it a bad idea to store sensitive data in a JWT payload?', options: ['JWTs cannot hold strings', 'Browsers delete them', 'The payload is only encoded and signed, so anyone holding the token can read it', 'JWTs are too large'], answer: 2, why: 'A JWT is signed so it cannot be altered, but it is not encrypted. Anyone with the token can decode and read the payload.' },
  },
  {
    id: 'fastapi-database', n: 56, cat: 'fastapi', icon: '🗄️', title: 'Databases with SQLAlchemy and Alembic',
    tagline: 'One engine, one session per request, and migrations instead of hand-edited schemas.',
    problem: 'You create the tables by hand, the app shares one global session across requests, and a column rename in production means editing the schema manually and hoping nothing breaks.',
    why: [
      'Nearly every API stores data. The standard FastAPI stack is SQLAlchemy 2.0, a session-per-request dependency and Alembic migrations.',
      'Interviewers ask about session lifecycle, sync versus async database access, N+1 queries and how schema changes ship safely.',
    ],
    demo: {
      title: 'Engine, session and one insert',
      code: ['engine = create_engine(DATABASE_URL, pool_size=10, pool_pre_ping=True)', 'SessionLocal = sessionmaker(engine, expire_on_commit=False)', '', 'def get_db():', '    with SessionLocal() as db:', '        yield db', '', '@app.post("/orders", status_code=201)', 'def create(body: OrderCreate, db: DB):', '    order = Order(**body.model_dump())', '    db.add(order)', '    db.commit()', '    db.refresh(order)', '    return order'],
      frames: [
        { hl: 0, note: 'One **engine** per process owns the **connection pool**. It is created once at startup, never per request.', out: 'pool: up to 10 connections' },
        { hl: 3, note: 'Each request gets its **own session** (a unit of work) from the `get_db` dependency. A session holds a transaction, so it must never be shared between requests.', out: 'session opened for this request' },
        { hl: 9, note: 'Build the ORM object from the already-validated Pydantic body.', out: 'Order(...) exists only in Python' },
        { hl: 10, note: '`db.add` only stages the object. Nothing has been written yet.', out: 'state: pending' },
        { hl: 11, note: '`commit()` writes and ends the transaction. If an exception happens first, the session closes without committing and the changes are rolled back.', out: 'INSERT ...; COMMIT' },
        { hl: 12, note: '`refresh` reloads database-generated values such as the id and timestamps. Then `response_model` shapes the JSON.', out: 'order.id = 42' },
        { hl: 5, note: 'After the response is sent, the `with` block closes the session and returns its connection to the pool.', out: 'connection returned to pool' },
      ],
    },
    tryIt: ['Which line creates data in memory, and which line makes it durable?', 'Why does `get_db` use `yield`?'],
    idea: [
      'SQLAlchemy 2.0 style: `DeclarativeBase`, `Mapped[...]` with `mapped_column`, and `select()` statements run through `db.scalars(...)`. SQLModel is a thin layer that merges SQLAlchemy and Pydantic if you want one class for both.',
      '**Sync vs async**: sync SQLAlchemy inside plain `def` endpoints (run in the threadpool) is simple and fine for many apps. A fully async stack needs `create_async_engine`, `AsyncSession`, an async driver such as asyncpg, and `await` everywhere. Never use a sync session inside `async def`.',
      '**Alembic** versions your schema: `alembic revision --autogenerate -m "add status"` writes a migration and `alembic upgrade head` applies it. Review autogenerated files (they miss renames), and run migrations as a separate deploy step, not in every worker at startup. Avoid **N+1** queries with `selectinload` or `joinedload`.',
    ],
    terms: [
      { t: 'Engine', d: 'Process-wide object that owns the connection pool.' },
      { t: 'Session', d: 'Unit of work holding one transaction and loaded objects.' },
      { t: 'Migration', d: 'Versioned script that changes the database schema.' },
      { t: 'N+1 query', d: 'One query for a list plus one more per row.' },
    ],
    defend: ['One session per request through a `yield` dependency.', 'Keep ORM models separate from Pydantic schemas.', 'Version every schema change with Alembic and read the generated SQL.', 'Use `selectinload` or `joinedload` for relationships you serialise.'],
    mistakes: ['A module-level global session shared by all requests.', 'Relying on `Base.metadata.create_all()` alone in production.', 'Lazy-loading a relationship for each row while serialising a list (N+1).'],
    bad: { title: 'Global session and N+1', lang: 'python', src: `db = SessionLocal()                      # one session for every request

@app.get("/orders")
def orders():
    rows = db.query(Order).all()
    return [{"id": o.id, "items": [i.name for i in o.items]} for o in rows]   # 1 + N queries` },
    code: { title: 'Eager loading, migrations for schema', lang: 'python', src: `class Order(Base):
    __tablename__ = "orders"
    id: Mapped[int] = mapped_column(primary_key=True)
    items: Mapped[list["Item"]] = relationship(back_populates="order")

@app.get("/orders", response_model=list[OrderRead])
def orders(db: DB, limit: int = 50):
    stmt = select(Order).options(selectinload(Order.items)).limit(limit)
    return db.scalars(stmt).all()          # 2 queries total, not 1 + N

# schema changes go through Alembic:
#   alembic revision --autogenerate -m "add orders"
#   alembic upgrade head` },
    interview: '“How do you manage DB sessions and migrations in FastAPI?” A session per request from a `yield` dependency, one engine and pool per process, sync in `def` or a fully async stack, Alembic migrations run in CI/CD, and eager loading to avoid N+1.',
    quiz: { q: 'Why should each request get its own SQLAlchemy session?', options: ['It makes every query faster', 'A session holds a transaction and state, so sharing one across concurrent requests mixes them up', 'Python requires it', 'Alembic cannot run otherwise'], answer: 1, why: 'A session tracks a transaction and loaded objects. Sharing it between concurrent requests causes interleaved transactions and unsafe state.' },
  },
  {
    id: 'fastapi-pagination', n: 58, cat: 'fastapi', icon: '📚', title: 'Pagination, filtering and API versioning',
    tagline: 'Never return a whole table, and change an API without breaking its clients.',
    problem: '`GET /orders` returns all 2 million rows in one response. Months later a mobile app breaks because you renamed a field, and you cannot force users to update.',
    why: [
      'Almost every list endpoint needs paging and filters, and almost every public API needs a way to evolve. Both are everyday design questions.',
      'The offset versus keyset choice shows whether you understand how the database actually executes the query.',
    ],
    demo: {
      title: 'A keyset-paginated list endpoint',
      code: ['class Page(BaseModel, Generic[T]):', '    items: list[T]', '    next_after: int | None', '', '@app.get("/v1/orders", response_model=Page[OrderRead])', 'def list_orders(db: DB, limit: int = Query(20, le=100),', '                after: int = 0, status: Status | None = None):', '    q = select(Order).where(Order.id > after).order_by(Order.id)', '    if status: q = q.where(Order.status == status)', '    rows = db.scalars(q.limit(limit + 1)).all()', '    items = rows[:limit]', '    more = len(rows) > limit', '    return {"items": items, "next_after": items[-1].id if more else None}'],
      frames: [
        { hl: 0, note: 'A generic **`Page[T]`** envelope gives every list endpoint the same shape and documentation.', out: '{"items": [...], "next_after": 140}' },
        { hl: 5, note: '`limit` is capped (`le=100`), so one client cannot ask for the whole table in one call.', out: 'limit <= 100' },
        { hl: 7, note: '**Keyset (cursor) pagination**: `WHERE id > after ORDER BY id`. The database jumps straight to that position using the index instead of counting rows.', out: 'WHERE id > 120 ORDER BY id' },
        { hl: 8, note: 'Filters are optional query parameters added to the query only when the client sends them.', out: 'status=paid -> AND status = paid' },
        { hl: 9, note: 'Fetch `limit + 1` rows. The extra row tells you whether there is another page, without a separate and expensive `COUNT(*)`.', out: 'rows fetched = 21' },
        { hl: 12, note: 'Return the last id as the cursor. The client sends it back as `after` to get the next page.', out: 'next_after = 140' },
        { hl: 4, note: 'The `/v1` prefix is the version. If the shape must change incompatibly, add `/v2` beside it and keep v1 running until clients migrate.', out: 'v1 and v2 live side by side' },
      ],
    },
    tryIt: ['How does the endpoint know there is a next page?', 'What stops a client asking for a million rows?'],
    idea: [
      '**Offset pagination** (`?limit=20&offset=40`) is simple and lets users jump to page N, but `OFFSET 1000000` makes the database read and discard a million rows, and results shift when rows are inserted. **Keyset/cursor** pagination stays fast and stable, but supports only next and previous.',
      'Always give a list a deterministic `ORDER BY` with a unique tiebreaker (such as the id). Without it, pages can overlap or skip rows. Cap `limit`, and index the columns you filter and sort by.',
      'Versioning: a URL prefix (`/v1`) is the most common and the easiest to test; header-based versions are cleaner but less visible. Prefer **additive** changes (new optional fields) that need no new version, and mark old routes with `deprecated=True`.',
    ],
    terms: [
      { t: 'Offset pagination', d: 'Skip N rows with `OFFSET`; slow for large N.' },
      { t: 'Keyset pagination', d: 'Continue after the last seen key using an index.' },
      { t: 'Envelope', d: 'Wrapper object holding items plus paging metadata.' },
      { t: 'deprecated=True', d: 'Marks a route as deprecated in the OpenAPI docs.' },
    ],
    defend: ['Cap the page size on the server.', 'Use a stable `ORDER BY` with a unique tiebreaker.', 'Prefer additive changes over new versions.', 'Announce deprecations and keep the old version until usage drops.'],
    mistakes: ['Returning an unbounded list.', 'Paginating without any `ORDER BY`.', 'Renaming or removing a response field in place.'],
    bad: { title: 'Unbounded and unversioned', lang: 'python', src: `@app.get("/orders")
def orders(db: DB):
    return db.query(Order).all()          # 2M rows, one giant response` },
    code: { title: 'Capped, ordered, versioned', lang: 'python', src: `@app.get("/v1/orders", response_model=Page[OrderRead])
def list_orders(db: DB, limit: Annotated[int, Query(ge=1, le=100)] = 20, after: int = 0):
    stmt = select(Order).where(Order.id > after).order_by(Order.id).limit(limit + 1)
    rows = db.scalars(stmt).all()
    items = rows[:limit]
    return {"items": items, "next_after": items[-1].id if len(rows) > limit else None}

@app.get("/v0/orders", deprecated=True)    # shown struck through in /docs
def list_orders_v0(db: DB):
    return db.scalars(select(Order).limit(100)).all()` },
    interview: '“How do you paginate a large table?” Contrast offset with keyset, cap the page size, use a stable ORDER BY, return a cursor, and explain how you would version an API without breaking existing clients.',
    quiz: { q: 'Why can `OFFSET 1000000` be slow?', options: ['The database must read and skip a million rows before returning any', 'OFFSET is not valid SQL', 'It locks the whole table', 'It returns random rows'], answer: 0, why: 'The database still has to walk past the skipped rows. Keyset pagination uses an index to start at the right place instead.' },
  },
  {
    id: 'fastapi-testing', n: 60, cat: 'fastapi', icon: '✅', title: 'Testing FastAPI apps',
    tagline: 'Fast in-process tests, with the database and auth swapped out cleanly.',
    problem: 'You test by clicking around in `/docs` and hoping. The few automated tests hit the real database and send real emails.',
    why: [
      '`dependency_overrides` makes FastAPI unusually easy to test: you replace the database, the current user or a payment client without touching endpoint code.',
      'Interviewers ask how you isolate external systems and when you need async tests.',
    ],
    demo: {
      title: 'One test, end to end',
      code: ['client = TestClient(app)', '', '@pytest.fixture', 'def db_session():', '    with TestSession() as s:', '        yield s', '', 'def test_create_order(db_session):', '    app.dependency_overrides[get_db] = lambda: db_session', '    r = client.post("/orders", json={"sku": "A1", "qty": 2})', '    assert r.status_code == 201', '    assert r.json()["qty"] == 2', '    app.dependency_overrides.clear()'],
      frames: [
        { hl: 0, note: '`TestClient` (built on httpx) calls your ASGI app **in-process**. There is no server and no network, so tests are fast.', out: 'no uvicorn needed' },
        { hl: 3, note: 'A fixture creates an isolated database session: a separate test database, or a transaction rolled back after each test.', out: 'test session ready' },
        { hl: 8, note: '`dependency_overrides` swaps the real `get_db` for the test session. The endpoint code does not change at all.', out: 'get_db -> test session' },
        { hl: 9, note: 'Make the request like a real client: JSON in, response out.', out: 'POST /orders -> 201' },
        { hl: 10, note: 'Assert on the status **and** the body. Also test the unhappy paths: 422, 404 and 401.', out: 'assertions pass' },
        { hl: 12, note: 'Always clear the overrides (best in fixture teardown), or they leak into the next test.', out: 'overrides cleared' },
      ],
    },
    tryIt: ['Which line makes the endpoint use the test database?', 'What could go wrong if the overrides are never cleared?'],
    idea: [
      'Use `TestClient` for normal tests; it is synchronous even for `async def` endpoints. For tests that must `await` your own async code, use `httpx.AsyncClient(transport=ASGITransport(app=app))` with `pytest-asyncio` or `anyio`.',
      'Override **external** dependencies (database, current user, email, payment client) rather than monkeypatching internals. Use a real test database where possible: SQLite for speed, or Postgres in Docker for fidelity.',
      'Aim for many fast unit tests of services, a solid set of API tests with `TestClient`, and a few end-to-end checks. Use `with TestClient(app) as client:` when the lifespan startup and shutdown must run.',
    ],
    terms: [
      { t: 'TestClient', d: 'In-process HTTP client for your ASGI app.' },
      { t: 'dependency_overrides', d: 'Dict that replaces dependencies during tests.' },
      { t: 'Fixture', d: 'pytest setup/teardown function that provides test resources.' },
      { t: 'ASGITransport', d: 'httpx transport that talks to an ASGI app directly.' },
    ],
    defend: ['Override dependencies instead of patching internals.', 'Build the client and overrides in a fixture with teardown.', 'Test validation, auth and error paths, not only the happy path.', 'Use the context-manager form when the lifespan must run.'],
    mistakes: ['Tests that use the development database.', 'Forgetting to clear `dependency_overrides`.', 'Calling the real third-party API from tests (slow, flaky, costs money).'],
    bad: { title: 'Needs a live server and real data', lang: 'python', src: `def test_orders():
    r = httpx.get("http://localhost:8000/orders")   # server must already be running
    assert r.status_code == 200                      # against whatever data is there` },
    code: { title: 'Isolated, repeatable', lang: 'python', src: `@pytest.fixture
def client(db_session):
    app.dependency_overrides[get_db] = lambda: db_session
    app.dependency_overrides[current_user] = lambda: User(id=1, email="a@b.com")
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()

def test_create_order(client):
    r = client.post("/orders", json={"sku": "A1", "qty": 2})
    assert r.status_code == 201

def test_validation(client):
    assert client.post("/orders", json={"qty": "x"}).status_code == 422` },
    interview: '“How do you test a FastAPI app?” `TestClient`, `dependency_overrides` for the database, auth and external services, an isolated test database, fixtures with cleanup, coverage of error paths, and `AsyncClient` when tests must be async.',
    quiz: { q: 'How do you replace the real database dependency in a test?', options: ['Edit the endpoint', 'Set `TESTING=True` and hope', 'Assign `app.dependency_overrides[get_db] = ...`', 'Monkeypatch Uvicorn'], answer: 2, why: '`dependency_overrides` maps the original dependency callable to a replacement, so the endpoint receives the test version.' },
  },
  {
    id: 'fastapi-realtime', n: 61, cat: 'fastapi', icon: '📡', title: 'WebSockets, streaming and SSE',
    tagline: 'Push data to clients, and send big responses without holding them in memory.',
    problem: 'A dashboard polls `/status` every second from 5,000 browsers, and a big CSV export builds the whole file in memory before sending the first byte.',
    why: [
      'Polling wastes resources, and some features need the server to push data: chat, live prices, progress bars. Streaming keeps memory flat for large downloads.',
      'This is where FastAPI’s async design pays off, and interviewers like the scaling follow-up about several replicas.',
    ],
    demo: {
      title: 'A chat socket and a streamed export',
      code: ['@app.websocket("/ws/{room}")', 'async def chat(ws: WebSocket, room: str):', '    await ws.accept()', '    hub.join(room, ws)', '    try:', '        while True:', '            msg = await ws.receive_text()', '            await hub.broadcast(room, msg)', '    except WebSocketDisconnect:', '        hub.leave(room, ws)', '', '@app.get("/export")', 'def export():', '    return StreamingResponse(rows_as_csv(), media_type="text/csv")'],
      frames: [
        { hl: 2, note: 'The client sends an HTTP Upgrade request. `await ws.accept()` completes the handshake, and the connection **stays open** in both directions.', out: 'HTTP 101 Switching Protocols' },
        { hl: 6, note: 'The handler loops, awaiting messages. While waiting it costs almost nothing, because thousands of idle sockets share one event loop.', out: 'awaiting message...' },
        { hl: 7, note: 'The server can now push to any connected client at any moment, not only when a client asks.', out: 'sent to 3 clients in the room' },
        { hl: 8, note: 'A disconnect raises `WebSocketDisconnect`. Clean up so dead connections do not pile up in memory.', out: 'client removed from room' },
        { hl: 13, note: '`StreamingResponse` takes a generator and sends chunks as they are produced, so a 2 GB export never sits in memory.', out: 'chunk 1, chunk 2, chunk 3 ...' },
        { hl: 13, note: 'For one-way push over plain HTTP, use **Server-Sent Events**: stream `text/event-stream`. Browsers reconnect automatically with `EventSource`.', out: 'data: {"progress": 40}' },
      ],
    },
    tryIt: ['What keeps a WebSocket handler from using a thread per client?', 'Which line stops a huge export from filling memory?'],
    idea: [
      '**WebSocket** is full duplex and long-lived, good for chat, collaboration and games. **SSE** is server-to-client only, simple, works over ordinary HTTP and reconnects by itself. **Polling** is the simplest but the most wasteful. Pick by direction and scale.',
      'Scaling out: each process only knows its own sockets. To broadcast across replicas, connect them through a pub/sub system such as Redis, and design clients to reconnect, because deploys and scale-downs close connections.',
      'Browsers do not apply CORS to WebSockets, so check the `Origin` header and authenticate during the handshake (cookie or token). Never run blocking code inside the socket loop: it freezes the event loop for every client.',
    ],
    terms: [
      { t: 'WebSocket', d: 'Persistent two-way connection started by an HTTP upgrade.' },
      { t: 'SSE', d: 'One-way event stream over HTTP (`text/event-stream`).' },
      { t: 'StreamingResponse', d: 'Response built from a generator, sent chunk by chunk.' },
      { t: 'Pub/sub', d: 'Message fan-out between processes, for example Redis.' },
    ],
    defend: ['Authenticate during the handshake.', 'Always handle `WebSocketDisconnect` and clean up.', 'Use Redis pub/sub to broadcast across replicas.', 'Stream large downloads instead of building them in memory.'],
    mistakes: ['Keeping the connection list only in process memory while running several replicas.', 'Calling blocking code inside the WebSocket loop.', 'Building a huge response body as one list or string.'],
    bad: { title: 'Whole export in memory', lang: 'python', src: `@app.get("/export")
def export(db: DB):
    rows = db.query(Order).all()                          # 5M rows in RAM
    csv = "\\n".join(",".join(map(str, r)) for r in rows)  # a second giant copy
    return Response(csv, media_type="text/csv")` },
    code: { title: 'Streamed in chunks', lang: 'python', src: `def rows_as_csv():
    yield "id,total\\n"
    for o in stream_orders(batch=1000):       # yields rows 1000 at a time
        yield f"{o.id},{o.total}\\n"

@app.get("/export")
def export():
    return StreamingResponse(
        rows_as_csv(),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=orders.csv"},
    )` },
    interview: '“WebSockets vs SSE vs polling?” Compare direction, complexity, infrastructure and scale. Mention authenticating on the handshake, Redis pub/sub across instances, and `StreamingResponse` for large downloads.',
    quiz: { q: 'A chat app runs on 3 replicas and users in the same room connect to different ones. What lets them see each other’s messages?', options: ['Nothing is needed, it just works', 'Using `StreamingResponse`', 'A larger thread pool', 'A shared pub/sub layer such as Redis'], answer: 3, why: 'Each replica only holds its own sockets. A shared pub/sub channel forwards a message from one replica to the others so they can push it to their clients.' },
  },
];
