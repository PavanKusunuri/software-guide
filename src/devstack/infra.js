/* Docker lessons 15–17 and CI/CD lessons 18–20 */
export const DOCKER = [
  {
    id: 'docker-layers', n: 15, cat: 'docker', icon: '🍰', title: 'Image layers & build cache',
    tagline: 'Order your Dockerfile so a one-line code change does not reinstall every dependency.',
    problem: 'Every tiny code edit makes `docker build` reinstall all Python packages. Builds take 6 minutes and CI minutes are burning.',
    why: [
      'A Docker image is a stack of **read-only layers**, one per instruction. Docker caches each layer and reuses it if the instruction and everything before it are unchanged.',
      'Understanding this is the difference between a 10-second and a 6-minute build, and it is the first Docker interview question.',
    ],
    demo: {
      title: 'Cache hit or miss, line by line',
      code: ['FROM python:3.12-slim', 'WORKDIR /app', 'COPY requirements.txt .', 'RUN pip install -r requirements.txt', 'COPY . .', 'CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0"]'],
      frames: [
        { hl: 0, note: 'First build: every layer is built and cached.', out: 'all layers: BUILT' },
        { hl: 4, note: 'You edit `app/main.py` only. The `COPY . .` layer’s input changed, so **it and everything after it** rebuild.', out: 'COPY . .  -> rebuilt' },
        { hl: 3, note: 'Because dependencies were installed **before** copying the code, `pip install` is a cache hit.', out: 'pip install -> CACHED (instant)' },
        { hl: 2, note: 'Now edit `requirements.txt`: this layer changes, so pip reinstall runs, which is correct.', out: 'COPY requirements.txt -> rebuilt\npip install -> rebuilt' },
        { hl: 4, note: 'If you had written `COPY . .` **first**, every code edit would invalidate the pip layer too.', out: 'cache busted every time' },
      ],
    },
    tryIt: ['Which instruction changes most often and should be near the end?', 'What happens to later layers when an earlier one changes?'],
    idea: [
      'Order instructions from **least to most frequently changing**: base image, system packages, dependency manifests, install, then application code.',
      'Add a `.dockerignore` (`.git`, `__pycache__`, `.venv`, `node_modules`, `.env`) so the build context stays small and secrets are not copied in. With BuildKit you can use cache mounts (`RUN --mount=type=cache,target=/root/.cache/pip`).',
      'Pin base image versions (`python:3.12-slim`, ideally by digest) for reproducible builds. Combine related `RUN` commands and clean package caches in the same layer.',
    ],
    terms: [
      { t: 'Layer', d: 'Filesystem diff created by one instruction.' },
      { t: 'Build context', d: 'Files sent to the builder; trim it with `.dockerignore`.' },
      { t: 'CMD vs ENTRYPOINT', d: 'CMD is the default command (overridable); ENTRYPOINT is the fixed executable, CMD supplies default args.' },
      { t: 'COPY vs ADD', d: 'Prefer COPY; ADD also unpacks archives and fetches URLs.' },
    ],
    defend: ['Copy dependency files first, install, then copy the rest.', 'Use `.dockerignore`.', 'Use slim base images and pin versions.', 'Use exec-form `CMD ["..."]` so signals reach your process.'],
    mistakes: ['`COPY . .` before installing dependencies.', 'Using `latest` tags.', 'Baking secrets into a layer (they stay in history even if deleted later).'],
    bad: { title: 'Cache busted on every edit', lang: 'dockerfile', src: `FROM python:3.12
WORKDIR /app
COPY . .                         # any code change invalidates what follows
RUN pip install -r requirements.txt
CMD python app/main.py` },
    code: { title: 'Dependencies cached separately', lang: 'dockerfile', src: `FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN --mount=type=cache,target=/root/.cache/pip pip install -r requirements.txt
COPY . .
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]` },
    interview: '“Why is my Docker build slow?” Explain layer caching and ordering, `.dockerignore`, BuildKit cache mounts, and cache reuse in CI (registry or GitHub Actions cache).',
    quiz: { q: 'You change one source file. Which layer ordering gives the fastest rebuild?', options: ['COPY . . then pip install', 'COPY requirements.txt, pip install, then COPY . .', 'pip install inside CMD', 'Copy nothing'], answer: 1, why: 'Dependencies change rarely, so their layer stays cached. Only the final COPY layer is rebuilt when code changes.' },
  },
  {
    id: 'docker-multistage', n: 16, cat: 'docker', icon: '🏗️', title: 'Multi-stage builds & container security',
    tagline: 'Ship a small, non-root image without compilers, caches or secrets.',
    problem: 'Your image is 1.4 GB, contains gcc and build tools, runs as root and carries the `.env` file. A vulnerability scan lists 300 findings.',
    why: [
      'Smaller images pull faster, start faster and have less attack surface. Running as root inside a container makes an escape far worse.',
      'Security reviews and “harden this Dockerfile” questions are common in backend interviews.',
    ],
    demo: {
      title: 'Build in one stage, run in another',
      code: ['FROM python:3.12 AS build', 'RUN pip wheel --wheel-dir /wheels -r requirements.txt', '', 'FROM python:3.12-slim', 'COPY --from=build /wheels /wheels', 'RUN pip install --no-index --find-links=/wheels /wheels/*', 'RUN useradd -r app', 'USER app', 'COPY --chown=app . /app', 'CMD ["uvicorn", "app.main:app"]'],
      frames: [
        { hl: 0, note: 'Stage 1 is a **fat build image** with compilers. It builds wheels for every dependency.', out: 'stage build: 1.1 GB (discarded)' },
        { hl: 3, note: 'Stage 2 starts again from a **slim runtime image**. Nothing from stage 1 comes along unless copied.', out: 'base: python:3.12-slim' },
        { hl: 4, note: '`COPY --from=build` brings only the finished wheels across, leaving gcc, headers and caches behind.', out: 'copied: /wheels only' },
        { hl: 6, note: 'Create an unprivileged user.', out: 'uid 999 app' },
        { hl: 7, note: '`USER app` means the process is not root. A compromised app cannot easily modify the system or escape.', out: 'running as: app' },
        { hl: 9, note: 'Final image: small, fewer packages to patch, no build tools, no secrets. Scan it in CI (Trivy, Grype).', out: 'final: ~150 MB' },
      ],
    },
    tryIt: ['What is discarded after stage 1?', 'Which instruction removes root privileges?'],
    idea: [
      '**Multi-stage builds** use several `FROM` stages; only the last becomes the image. Use them to compile, test or build frontends, then copy just the output.',
      'Hardening checklist: non-root `USER`, read-only filesystem where possible, drop Linux capabilities, no secrets in layers or `ENV`, pinned and scanned base images, `HEALTHCHECK`.',
      'Pass runtime secrets with environment variables from the orchestrator, mounted secret files, or BuildKit `--mount=type=secret` at build time. A container is **not a VM**: it shares the host kernel, isolated by namespaces and cgroups.',
    ],
    terms: [
      { t: 'Multi-stage build', d: 'Several FROM stages; only the last stage is shipped.' },
      { t: 'Distroless / slim', d: 'Minimal base images with fewer packages.' },
      { t: 'Namespaces / cgroups', d: 'Kernel features giving containers isolated views and resource limits.' },
      { t: 'Image scanning', d: 'Checking image packages for known CVEs (Trivy, Grype).' },
    ],
    defend: ['Multi-stage, slim base, pinned versions.', 'Run as a non-root user.', 'Never copy `.env` or keys into the image.', 'Scan images in CI and rebuild regularly for patches.'],
    mistakes: ['Deleting a secret in a later layer (it remains in earlier ones).', 'Running as root by default.', 'Installing debugging tools in the production image.'],
    bad: { title: 'Large, root, leaky', lang: 'dockerfile', src: `FROM python:3.12
RUN apt-get update && apt-get install -y gcc build-essential
COPY . .                     # includes .env
RUN pip install -r requirements.txt
CMD ["python", "main.py"]    # runs as root` },
    code: { title: 'Small, non-root', lang: 'dockerfile', src: `FROM python:3.12 AS build
WORKDIR /w
COPY requirements.txt .
RUN pip wheel --wheel-dir /wheels -r requirements.txt

FROM python:3.12-slim
RUN useradd -r -u 10001 app
COPY --from=build /wheels /wheels
RUN pip install --no-index --find-links=/wheels /wheels/* && rm -rf /wheels
USER app
WORKDIR /app
COPY --chown=app . .
HEALTHCHECK CMD python -c "import urllib.request as u; u.urlopen('http://localhost:8000/healthz')"
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0"]` },
    interview: '“How do you make a Docker image smaller and safer?” Multi-stage, slim/distroless base, non-root user, `.dockerignore`, no secrets in layers, vulnerability scanning, and pinned digests.',
    quiz: { q: 'You `COPY .env` into an image, then `RUN rm .env` in the next layer. Is the secret gone?', options: ['Yes, deleted', 'No, it remains in the earlier layer and image history', 'Only if the image is slim', 'Only in production'], answer: 1, why: 'Layers are immutable. Deleting later only hides the file in the final filesystem; anyone with the image can extract it from the earlier layer.' },
  },
  {
    id: 'docker-compose', n: 17, cat: 'docker', icon: '🔗', title: 'Compose: networking, volumes & healthchecks',
    tagline: 'Run app, database and cache together, and know what survives a restart.',
    problem: 'Your API container starts before Postgres is ready and crashes. After `docker compose down` all your database rows are gone. You also cannot reach `localhost:5432` from inside the app container.',
    why: [
      'Compose is the standard way to run a multi-service stack locally and in CI. Most “it works on my machine” problems come from networking, startup order and data persistence.',
      'The same ideas (service discovery, volumes, health probes) carry directly into Kubernetes.',
    ],
    demo: {
      title: 'Start order, DNS names and persistent data',
      code: ['services:', '  db:', '    image: postgres:16', '    volumes: [pgdata:/var/lib/postgresql/data]', '    healthcheck:', '      test: ["CMD-SHELL", "pg_isready -U app"]', '  api:', '    build: .', '    environment:', '      DATABASE_URL: postgresql://app@db:5432/app', '    depends_on:', '      db: { condition: service_healthy }', 'volumes:', '  pgdata:'],
      frames: [
        { hl: 1, note: 'Compose creates a private **network** and gives each service a DNS name equal to its service name.', out: 'network: project_default' },
        { hl: 9, note: 'The API reaches the database at host **`db`**, not `localhost` (inside a container, localhost is itself).', out: 'db -> 172.18.0.2' },
        { hl: 4, note: 'The `healthcheck` runs `pg_isready` repeatedly. Until it passes, `db` is “starting”, not “healthy”.', out: 'db: starting ...' },
        { hl: 11, note: '`depends_on: condition: service_healthy` makes `api` wait for a **healthy** db. Plain `depends_on` only waits for the container to start, not to be ready.', out: 'db: healthy -> start api' },
        { hl: 3, note: 'Data lives in the **named volume** `pgdata`, which survives `down` and image rebuilds.', out: 'volume pgdata kept' },
        { hl: 12, note: '`docker compose down -v` deletes volumes. Without a volume, data lives in the container layer and is lost with it.', out: 'down -v: pgdata deleted' },
      ],
    },
    tryIt: ['Why does the URL use `db` rather than `localhost`?', 'What is the difference between `depends_on` with and without a health condition?'],
    idea: [
      '**Volumes** (managed by Docker) persist data; **bind mounts** map a host folder (good for live code reload in dev); **tmpfs** is in-memory. Containers are ephemeral, so anything important must live in a volume or an external service.',
      'Publish ports only for what the host needs (`"8000:8000"`). Services talk to each other over the internal network without published ports. Use `profiles`, `.env` files and override files for dev/test variants.',
      'Compose is great for development and CI, while production usually runs on an orchestrator (Kubernetes, ECS, Nomad) with managed databases.',
    ],
    terms: [
      { t: 'Volume', d: 'Docker-managed persistent storage.' },
      { t: 'Bind mount', d: 'Host directory mounted into the container.' },
      { t: 'Service discovery', d: 'Containers reach each other by service name via built-in DNS.' },
      { t: 'Healthcheck', d: 'Command that reports whether a container is actually ready.' },
    ],
    defend: ['Use service names, not localhost, between containers.', 'Add healthchecks and `service_healthy` dependencies.', 'Put database files on named volumes.', 'Keep secrets out of the compose file; use env files or secrets.'],
    mistakes: ['Assuming `depends_on` waits for readiness.', 'Storing data inside the container filesystem.', 'Publishing the database port to the whole internet.'],
    bad: { title: 'Race and data loss', lang: 'yaml', src: `services:
  db:
    image: postgres:16            # no volume: data lost on down
  api:
    build: .
    environment:
      DATABASE_URL: postgresql://app@localhost:5432/app   # wrong host
    depends_on: [db]              # only waits for start` },
    code: { title: 'Ready, reachable, persistent', lang: 'yaml', src: `services:
  db:
    image: postgres:16
    environment: { POSTGRES_USER: app, POSTGRES_PASSWORD_FILE: /run/secrets/pg }
    volumes: [pgdata:/var/lib/postgresql/data]
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U app"]
      interval: 5s
      retries: 10
  api:
    build: .
    environment:
      DATABASE_URL: postgresql://app@db:5432/app
    depends_on:
      db: { condition: service_healthy }
    ports: ["8000:8000"]
volumes:
  pgdata:` },
    interview: '“Containers can’t reach each other or lose data on restart. Why?” Service-name DNS vs localhost, healthchecks vs `depends_on`, named volumes vs container filesystem, and which ports are published.',
    quiz: { q: 'Inside the `api` container, which host should it use to reach a Compose service called `db`?', options: ['localhost', '127.0.0.1', 'db', 'host.docker.internal only'], answer: 2, why: 'Compose gives each service a DNS name matching its service name on the shared network. `localhost` inside a container refers to that container itself.' },
  },
];

export const CICD = [
  {
    id: 'ci-pipeline', n: 18, cat: 'cicd', icon: '🏁', title: 'A CI pipeline: stages, caching & quality gates',
    tagline: 'Every push is linted, tested, scanned and built automatically, so main stays releasable.',
    problem: 'Someone merges code that “worked on my machine”, tests were skipped, and main is broken for the whole team for two days.',
    why: [
      '**Continuous Integration** means merging small changes often and verifying each one automatically. It is the safety net that makes frequent deploys possible.',
      'GitHub Actions (or GitLab CI, Jenkins) is on almost every job description, and “design a pipeline” is a standard question.',
    ],
    demo: {
      title: 'One pull request through the pipeline',
      code: ['on: [pull_request]', 'jobs:', '  test:', '    strategy: { matrix: { python: ["3.11", "3.12"] } }', '    steps:', '      - uses: actions/checkout@v4', '      - uses: actions/setup-python@v5', '        with: { python-version: ${{ matrix.python }}, cache: pip }', '      - run: pip install -r requirements.txt', '      - run: ruff check . && mypy .', '      - run: pytest --cov --cov-fail-under=80', '  build:', '    needs: test', '    steps: [docker build, trivy scan, push]'],
      frames: [
        { hl: 0, note: 'A pull request is opened. The workflow trigger fires on GitHub-hosted runners.', out: 'workflow started' },
        { hl: 3, note: 'A **matrix** runs the same job on several Python versions **in parallel**.', out: '3.11 ✔ running   3.12 ✔ running' },
        { hl: 7, note: '`cache: pip` restores dependencies keyed by the lockfile hash, saving minutes.', out: 'cache hit' },
        { hl: 9, note: '**Fast checks first**: lint and type-check fail in seconds, before slow tests start. This is “fail fast”.', out: 'ruff ✔  mypy ✔' },
        { hl: 10, note: 'Tests run with a **quality gate**: coverage below 80% fails the job, and a required status check blocks merging.', out: '212 passed, coverage 86% ✔' },
        { hl: 12, note: '`needs: test` means build and image scan run only if tests passed. Branch protection requires green checks to merge.', out: 'build: waiting for test' },
        { hl: 13, note: 'The image is built once, scanned (Trivy) and pushed to a registry tagged with the commit SHA.', out: 'ghcr.io/app:3f9c2ab' },
      ],
    },
    tryIt: ['Which step would you move earlier to fail faster?', 'Where does the quality gate stop a bad merge?'],
    idea: [
      'Typical stages: **lint → unit tests → build → security scans (SAST, dependency, image) → integration tests → publish artifact**. Keep PR feedback under about 10 minutes; split slow suites and run them in parallel.',
      'Treat secrets with care: use repository/environment secrets, prefer short-lived OIDC credentials to cloud providers, pin third-party actions to a version or SHA, and limit `GITHUB_TOKEN` permissions.',
      'Flaky tests destroy trust: quarantine and fix them with a ticket, do not just re-run. Add service containers (Postgres, Redis) for realistic integration tests, and follow the **testing pyramid** (many unit, fewer integration, few end-to-end).',
    ],
    terms: [
      { t: 'Runner', d: 'Machine that executes a job.' },
      { t: 'Matrix', d: 'Run a job across combinations (versions, OS).' },
      { t: 'Quality gate', d: 'Rule that must pass to continue (coverage, scan severity).' },
      { t: 'Branch protection', d: 'Repo rule requiring reviews and green checks before merge.' },
    ],
    defend: ['Run on every pull request and require it to merge.', 'Fail fast: lint and unit tests first.', 'Cache dependencies and Docker layers.', 'Least-privilege tokens; pin action versions; never echo secrets.'],
    mistakes: ['Long, serial pipelines nobody waits for.', 'Re-running flaky tests until they pass.', 'Letting people push directly to main.'],
    bad: { title: 'Slow, unguarded', lang: 'yaml', src: `on: push
jobs:
  all:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@main          # unpinned
      - run: pip install -r requirements.txt   # no cache
      - run: pytest || true                  # failures ignored` },
    code: { title: 'Fast, gated, least privilege', lang: 'yaml', src: `on: pull_request
permissions: { contents: read }
jobs:
  test:
    runs-on: ubuntu-latest
    services:
      postgres: { image: "postgres:16", env: { POSTGRES_PASSWORD: ci }, ports: ["5432:5432"] }
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with: { python-version: "3.12", cache: pip }
      - run: pip install -r requirements.txt
      - run: ruff check . && mypy .
      - run: pytest --cov --cov-fail-under=80` },
    interview: '“Design a CI pipeline for a Django/FastAPI service.” Stages, caching, matrix, service containers, quality gates, branch protection, secrets handling and keeping it fast.',
    quiz: { q: 'What does `needs: test` do for a `build` job?', options: ['Installs test tools', 'Makes build wait for test and run only if it succeeded', 'Runs both at once', 'Skips test'], answer: 1, why: '`needs` creates a dependency between jobs, so build starts after test passes. A failed test stops the pipeline.' },
  },
  {
    id: 'deploy-strategies', n: 19, cat: 'cicd', icon: '🚀', title: 'Deployment strategies & rollback',
    tagline: 'Rolling, blue/green and canary: how to ship without taking users down.',
    problem: 'Friday 5pm deploy replaces all servers at once. The new version has a bug, every user sees errors, and rollback means another 15-minute deploy.',
    why: [
      'How you release determines your **blast radius** and **time to recover**. Elite teams deploy many times a day because each release is small, observable and reversible.',
      'Interviews ask you to compare strategies and to name the metrics you would watch (DORA: deploy frequency, lead time, change failure rate, time to restore).',
    ],
    demo: {
      title: 'Canary release with automatic rollback',
      code: ['# v1 serving 100% traffic', 'deploy v2 -> 5% of traffic', 'watch error rate, p95 latency', 'if healthy: 25% -> 50% -> 100%', 'else: route back to v1'],
      frames: [
        { hl: 0, note: 'Version 1 serves all users from the current set of instances.', out: 'v1: 100%' },
        { hl: 1, note: '**Canary**: start v2 and send just 5% of traffic to it. Only a small group of users can be affected.', out: 'v1: 95%   v2: 5%' },
        { hl: 2, note: 'Compare v2 metrics with v1: error rate, latency, saturation. Automated analysis (Argo Rollouts, Flagger) can do this.', out: 'v2 errors: 0.1% (ok)' },
        { hl: 3, note: 'Healthy, so increase in steps: 25%, 50%, 100%.', out: 'v1: 0%   v2: 100%' },
        { hl: 4, note: 'Had v2 looked bad, **traffic flips back to v1 in seconds**, because v1 was never removed. Rollback is a routing change, not a rebuild.', out: 'rollback: v1 100%' },
      ],
    },
    tryIt: ['Which step limits the number of affected users?', 'Why is rollback fast here?'],
    idea: [
      '**Rolling**: replace instances gradually (default in Kubernetes); cheap, but old and new run together, so schema and API changes must be compatible. **Blue/green**: run two full environments and switch traffic at once; instant rollback, double the infrastructure. **Canary**: expose a small share first. **Recreate**: stop all, start new (downtime).',
      '**Feature flags** decouple deploy from release: ship code dark, turn it on for 1% of users, switch it off without redeploying.',
      'Build once, **promote the same artifact** (image tagged by commit SHA) through staging to production, never rebuild per environment. Add smoke tests after deploy and readiness probes so traffic only reaches healthy pods.',
    ],
    terms: [
      { t: 'Blast radius', d: 'How much a bad release can hurt.' },
      { t: 'Feature flag', d: 'Runtime switch that enables code paths for chosen users.' },
      { t: 'GitOps', d: 'Desired deployment state lives in Git; a controller (ArgoCD, Flux) syncs the cluster.' },
      { t: 'DORA metrics', d: 'Deploy frequency, lead time, change failure rate, time to restore.' },
    ],
    defend: ['Release small and often.', 'Make every release backward compatible with the previous one.', 'Automate health checks and rollback triggers.', 'Keep the previous version ready until the new one is proven.'],
    mistakes: ['Big-bang releases on Fridays with no rollback plan.', 'Rebuilding an artifact per environment (what you tested is not what you ship).', 'Rolling back code but not the incompatible data change.'],
    bad: { title: 'All-at-once replace', lang: 'yaml', src: `strategy:
  type: Recreate          # stop everything, start new: downtime, no easy rollback
image: myapp:latest       # which version is that?` },
    code: { title: 'Rolling update with probes', lang: 'yaml', src: `strategy:
  type: RollingUpdate
  rollingUpdate: { maxSurge: 1, maxUnavailable: 0 }
containers:
  - name: api
    image: ghcr.io/acme/api:3f9c2ab        # immutable SHA tag
    readinessProbe: { httpGet: { path: /healthz, port: 8000 } }
    livenessProbe:  { httpGet: { path: /healthz, port: 8000 } }
# rollback: kubectl rollout undo deployment/api` },
    interview: '“Compare blue/green and canary.” Cost, rollback speed, risk exposure, need for traffic shaping and metrics; plus feature flags, backward-compatible schema changes and promoting one immutable artifact.',
    quiz: { q: 'Which strategy sends a small percentage of real traffic to the new version first?', options: ['Recreate', 'Blue/green', 'Canary', 'Big bang'], answer: 2, why: 'A canary release exposes only a small slice of users to the new version, then widens if metrics stay healthy.' },
  },
  {
    id: 'cd-migrations-secrets', n: 20, cat: 'cicd', icon: '🔐', title: 'CD for databases, secrets & environments',
    tagline: 'Release the schema, config and secrets as carefully as the code.',
    problem: 'The pipeline deploys the new image, but the migration runs after traffic arrives, so requests hit missing columns. A staging API key is also baked into the production image.',
    why: [
      'Code is the easy half of a release. Schema changes, configuration and credentials cause many of the worst production incidents.',
      'It is also where Django, Docker and CI/CD meet, which makes it a favourite end-to-end interview question.',
    ],
    demo: {
      title: 'Safe release order for code + migration',
      code: ['1. CI: test, build image :sha, scan, push', '2. Deploy to staging, run smoke tests', '3. Run migration job (expand only)', '4. Rolling deploy of new image', '5. Verify metrics; later release: contract migration'],
      frames: [
        { hl: 0, note: 'CI builds **one image** tagged with the commit SHA. The same image goes to every environment; config comes from the environment, not the image.', out: 'api:3f9c2ab' },
        { hl: 1, note: 'Staging receives it first. Smoke tests exercise login, a write and a read against a production-like database.', out: 'staging ✔' },
        { hl: 2, note: 'A **separate migration job** runs once (not in every pod at startup) and only applies backwards-compatible changes.', out: 'migrate: 1 job, 0 downtime' },
        { hl: 3, note: 'Pods roll out gradually. Old pods still work with the expanded schema, new pods use it.', out: 'v_old + v_new both healthy' },
        { hl: 4, note: 'After metrics look good, a later release removes old columns (contract). Rollback of code stays possible at every step.', out: 'release complete' },
      ],
    },
    tryIt: ['Why run migrations as one job rather than in each pod?', 'Where do secrets enter this flow (and where must they not)?'],
    idea: [
      'Follow the **twelve-factor** rule: config in environment variables, one codebase, many deploys. Secrets come from a secret manager (AWS Secrets Manager, Vault, GitHub environment secrets, Kubernetes secrets with encryption) injected at runtime, never committed or baked into images.',
      'Use **protected environments**: staging deploys automatically, production needs an approval and is limited to certain branches. Use OIDC federation so CI gets short-lived cloud credentials instead of stored keys.',
      '**Infrastructure as Code** (Terraform, Pulumi) and **GitOps** (ArgoCD, Flux) make environments reproducible and reviewable. Rotate secrets, scan for leaked ones (gitleaks), and keep an audit trail of who deployed what.',
    ],
    terms: [
      { t: 'Immutable artifact', d: 'Build once; the same image is promoted everywhere.' },
      { t: 'Twelve-factor', d: 'Methodology for portable cloud apps (config in env, stateless processes, logs as streams).' },
      { t: 'OIDC federation', d: 'CI proves its identity to the cloud to get temporary credentials.' },
      { t: 'IaC', d: 'Define infrastructure in versioned code.' },
    ],
    defend: ['Build once, promote the same artifact.', 'Run migrations as a single controlled step, expand-first.', 'Use a secret manager and short-lived credentials; scan for leaks.', 'Require approvals for production and keep audit logs.'],
    mistakes: ['Running `migrate` in every container’s entrypoint concurrently.', 'Different builds per environment.', 'Secrets in the repo, image or CI logs.'],
    bad: { title: 'Secrets baked in, migrations racing', lang: 'dockerfile', src: `ENV STRIPE_KEY=sk_live_abc123          # in image history forever
CMD python manage.py migrate && gunicorn app.wsgi   # every pod migrates at once` },
    code: { title: 'Runtime config, single migration job', lang: 'yaml', src: `# deploy.yml (excerpt)
migrate:
  runs-on: ubuntu-latest
  environment: production            # requires approval
  permissions: { id-token: write, contents: read }
  steps:
    - uses: aws-actions/configure-aws-credentials@v4   # OIDC, no stored keys
      with: { role-to-assume: \${{ vars.DEPLOY_ROLE }}, aws-region: eu-west-1 }
    - run: ./scripts/run-migration-job.sh \${{ github.sha }}
deploy:
  needs: migrate
  steps:
    - run: ./scripts/rolling-deploy.sh \${{ github.sha }}   # secrets come from the secret manager` },
    interview: '“Walk me through deploying a Django app with a schema change.” Single immutable image, expand-only migration job, rolling deploy, smoke tests, secrets from a manager via OIDC, approvals, and a later contract step.',
    quiz: { q: 'Where should a production API key live?', options: ['In the Dockerfile as ENV', 'In the git repository', 'In a secret manager injected at runtime', 'In the README'], answer: 2, why: 'Secrets baked into images or code leak through history and registries. Inject them at runtime from a secret manager, ideally with rotation.' },
  },
];
