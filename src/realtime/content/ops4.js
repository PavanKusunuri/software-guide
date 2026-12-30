/* Real-time questions, fourth batch: DevOps, one production case, and design & patterns. */
export const DEVOPS4 = [
  {
    id: 'crashloopbackoff', icon: '🌀', short: 'Pod in CrashLoopBackOff',
    q: 'A pod shows CrashLoopBackOff after a release. What does that mean, and which commands do you run first?',
    testing: 'Whether you know that it is **not an error but a waiting state**, and where the real reason is.',
    say: "CrashLoopBackOff only says: the container ends again and again, and Kubernetes waits longer each time before the next attempt. The reason is somewhere else. First `kubectl describe pod`, for the events and the last exit code. Then `kubectl logs --previous`, because the *current* container has just started and its log is empty. The one before it has the error. Exit code 1 is my application, often a missing variable or an unreachable database. 137 with the reason OOMKilled is memory. If it was killed by the liveness check, the app may just be starting slowly, and I need a startup probe. If customers are affected, I first run `kubectl rollout undo`, and search afterwards.",
    plain: 'A car does not start. After each attempt you wait a little longer, so as not to drain the battery. “Waiting before the next attempt” is not the fault. You find that by looking at the warning light from the *last* attempt.',
    deep: [
      { t: 'The waiting time', d: '10 seconds, 20, 40, up to 5 minutes. So a pod may take minutes to come back even though you have already fixed the reason. Delete it, and it starts at once.' },
      { t: 'Reading the exit code', d: '**0**: the program ended normally, so perhaps it is a job and not a server. **1**: an error in the app. **137**: killed, usually memory. **143**: asked to stop with SIGTERM.' },
      { t: 'Liveness check too strict', d: 'The app needs 40 seconds to start, but is killed after 30. A **startup probe** gives it time, without making the later checks slower.' },
      { t: 'Different states, different places', d: '`ImagePullBackOff`: name, tag or access to the registry. `Pending`: no room on any node. `CreateContainerConfigError`: a ConfigMap or Secret is missing.' },
    ],
    code: { title: 'In this order', lang: 'bash', src: `kubectl get pods                                  # which pods, how many restarts?
kubectl describe pod api-7d9f-x2k                  # last state, exit code, events
kubectl logs api-7d9f-x2k --previous --tail=50     # the container that crashed

# Users are affected: go back first, then search
kubectl rollout undo deployment/api
kubectl rollout status deployment/api

# The container ends too fast to look inside: start a copy with a shell
kubectl debug api-7d9f-x2k -it --copy-to=api-debug --container=api -- sh` },
    weak: '“I delete the pod.” A new one is created with the same image and the same error.',
    strong: 'You know `--previous`, read the **exit code**, and roll back first if customers are waiting.',
    follow: [
      { q: 'All the new pods crash, but customers notice nothing. Why?', a: 'Because of the rolling update. Kubernetes only removes old pods when new ones are ready. As they never become ready, the old ones keep running. That is exactly why a real readiness check is so valuable.' },
      { q: 'OOMKilled: do you simply raise the limit?', a: 'Only after looking at the curve. If memory jumps up at the start and then stays level, the limit was too low. If it rises steadily until the crash, it is a leak, and a higher limit only delays it.' },
    ],
  },
  {
    id: 'docker-localhost', icon: '🏠', short: 'The app cannot find the database in Docker',
    q: 'The app works on your laptop. In Docker, it says “ECONNREFUSED 127.0.0.1:5432”. The database container is running. What is wrong?',
    testing: 'Whether you understand that each container has **its own localhost**.',
    say: "Inside a container, localhost means the container itself and not my laptop. The app looks for PostgreSQL in its own container, and nothing is listening there. In Docker Compose, all services share a network, and each can be reached by its service name. So the address is `db:5432` and not `localhost:5432`. I set it with an environment variable, so the same image works everywhere. If it then still fails at the start only, the database is probably not ready yet: `depends_on` waits for the container to start, and not until PostgreSQL accepts connections. For that I add a health check, and the app should retry a few times anyway.",
    plain: '“At home” means something different for each person. If you tell a neighbour “the milk is in the fridge at home”, they look in their own fridge. You have to say whose: “in the fridge at Miller’s”.',
    deep: [
      { t: 'Three different views', d: 'From container to container: `db:5432`. From the laptop to the container: `localhost` and the **published** port. From the container to the laptop: `host.docker.internal`.' },
      { t: 'What “ports” does', d: '`5433:5432` opens port 5433 on the laptop. Between containers, the inner port 5432 always counts, and you need no `ports` at all.' },
      { t: 'The opposite case', d: 'The app runs in the container but cannot be reached from the laptop. Then it is probably listening on `127.0.0.1`. In a container, it must listen on `0.0.0.0`.' },
      { t: 'Refused or not found', d: '`ECONNREFUSED`: the address exists, but nothing is listening there. `ENOTFOUND db`: the name is unknown, so the containers are not in the same network.' },
    ],
    code: { title: 'compose.yaml', lang: 'yaml', src: `services:
  api:
    build: .
    environment:
      DATABASE_URL: postgres://app:dev-only@db:5432/shop   # "db" is the service name
    ports: ["3000:3000"]                                   # laptop:container
    depends_on:
      db:
        condition: service_healthy                         # not only "started"

  db:
    image: postgres:17
    environment:
      POSTGRES_USER: app
      POSTGRES_PASSWORD: dev-only
      POSTGRES_DB: shop
    volumes: ["pgdata:/var/lib/postgresql/data"]
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U app -d shop"]
      interval: 2s
      retries: 15

volumes:
  pgdata:` },
    weak: '“I use network_mode: host.” It hides the misunderstanding, and does not work the same way on every system.',
    strong: 'You explain **from whose point of view** an address is meant, and know that “started” is not “ready”.',
    follow: [
      { q: 'After docker compose down, is the data gone?', a: 'No, the named volume stays. Only `docker compose down -v` deletes it. Without a volume, the data belongs to the container and is lost when it is replaced.' },
      { q: 'How is it in Kubernetes?', a: 'Similar: pods reach each other through a Service, for example `db.prod.svc.cluster.local`. Containers in the *same* pod do share localhost. That is why a sidecar can be reached at 127.0.0.1.' },
    ],
  },
  {
    id: 'slow-ci-pipeline', icon: '🐢', short: 'The pipeline takes 45 minutes',
    q: 'Your CI pipeline takes 45 minutes, and developers have started merging without waiting for it. How do you make it faster?',
    testing: 'Whether you **measure the longest path** and see the human side: a slow check is a check that nobody respects.',
    say: "First I look at where the 45 minutes go, step by step, because usually two or three steps cause most of it. Then the simple things: cache dependencies and Docker layers, and cancel old runs when a new commit arrives. Next I put the steps in the right order: quick checks such as linting and types first, so that a typo is reported after one minute. What does not depend on each other runs in parallel, and I split the tests over several machines. I run the few long end-to-end tests only for important paths on each change, and the rest at night. My goal is under ten minutes. And I require the check before merging, but only once it is fast and reliable.",
    plain: 'You cook a menu and do one thing after another: boil water, wait, cut vegetables, wait. The oven is not too slow. You could cut the vegetables while the water heats up, and not peel potatoes again that are still there from yesterday.',
    deep: [
      { t: 'Do not repeat work', d: 'Cache by the hash of the lock file. In the Dockerfile, copy `package.json` and install **before** you copy the code, so that this layer stays valid.' },
      { t: 'In parallel', d: 'Lint, types, unit tests and build have nothing to do with each other. The total time is then the *longest* of them and not the sum.' },
      { t: 'Only what is affected', d: 'In a large repository, build only the projects that changed, with tools such as Nx or Turborepo. For security, run everything on the main branch.' },
      { t: 'Test the right things in the right place', d: '1,000 unit tests take a minute, 200 browser tests take half an hour. Much of what is tested through the browser can be tested one level lower.' },
      { t: 'What it really costs', d: '20 developers, 5 runs a day, 45 minutes each. They start something else in between and lose their train of thought. This number convinces every manager.' },
    ],
    code: { title: 'Parallel, cached, old runs cancelled', lang: 'yaml', src: `name: ci
on: pull_request

concurrency:
  group: ci-\${{ github.ref }}
  cancel-in-progress: true            # a new commit replaces the old run

jobs:
  quick:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 24, cache: npm }
      - run: npm ci
      - run: npm run lint && npm run typecheck

  test:
    runs-on: ubuntu-latest
    strategy:
      fail-fast: false
      matrix: { shard: [1, 2, 3, 4] }  # four machines, a quarter of the tests each
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 24, cache: npm }
      - run: npm ci
      - run: npx vitest run --shard=\${{ matrix.shard }}/4` },
    weak: '“We buy larger machines.” That helps by perhaps a third, but the steps still wait for each other.',
    strong: 'You measure, name a **target time**, and understand that people avoid slow checks.',
    follow: [
      { q: 'Would you skip tests to be faster?', a: 'I would move them, not skip them silently. A test that has never found anything in two years and takes five minutes may be deleted, but as a decision of the team, and with a reason.' },
      { q: 'The cache makes builds fast, but sometimes wrong. What do you do?', a: 'Then the key does not contain everything that influences the result, for example the Node version or the operating system. I add it to the key. Once a night, a build without any cache checks that everything still works from zero.' },
    ],
  },
  {
    id: 'flaky-tests', icon: '🎰', short: 'Tests fail at random',
    q: 'About every fifth pipeline fails because of some test. If you run it again, it passes. The team just presses “re-run”. How do you handle it?',
    testing: 'Whether you see the real danger: people **stop believing red**. And whether you know the typical causes.',
    say: "The worst part is not the lost time. It is that everybody learns to ignore red, and one day a real error is ignored too. First I collect data: which tests fail and then pass without a code change? Usually it is a handful. I take those out of the required pipeline, but with a ticket, an owner and a deadline, so that quarantine does not become a graveyard. Then I fix the causes. Mostly it is waiting for a fixed time instead of for a result, tests that share data and depend on the order, the real clock, or a real network. And sometimes the test is right, and there is a race condition in the product. That is why I do not simply add retries everywhere.",
    plain: 'A smoke alarm goes off every other day when you make toast. After two weeks everybody just presses the button. Then one day there is a fire. Do not tape over the alarm, but move it away from the toaster.',
    deep: [
      { t: 'Waiting for time', d: '`await sleep(500)` is enough on your laptop, but not on a busy CI machine. Wait for the **condition**: until the text is visible or the request has finished.' },
      { t: 'Shared data', d: 'Test A creates user 1, test B expects an empty table. Each test creates its own data with unique names, or runs in a transaction that is undone.' },
      { t: 'Clock and chance', d: 'Fails at midnight, at the end of the month or in another time zone. Use a fake clock and fixed random seeds.' },
      { t: 'How to provoke it', d: 'Run the single test 200 times, in a random order, with fewer CPUs. If you can make it fail on demand, it is nearly solved.' },
    ],
    table: { head: ['Symptom', 'Probable cause', 'Solution'], rows: [
      ['Fails only on CI', 'Slower machine, fixed waiting time', 'Wait for a condition'],
      ['Fails only with others', 'Shared data or globals', 'Own data, clean up'],
      ['Fails at night', 'Date or time zone', 'Fake clock'],
      ['Fails alone', 'Needs something from an earlier test', 'Create everything itself'],
    ] },
    code: { title: 'Not time, but a condition', lang: 'js', src: `// Unreliable: is half a second enough?
await page.click('#save');
await new Promise((r) => setTimeout(r, 500));
expect(await page.textContent('#status')).toBe('Saved');

// Reliable: waits as long as necessary, and no longer
await page.getByRole('button', { name: 'Save' }).click();
await expect(page.getByText('Saved')).toBeVisible();

// Own data for each test, so that they cannot disturb each other
const email = \`user-\${crypto.randomUUID()}@test.example\`;

// Provoke it: npx playwright test save.spec.ts --repeat-each=200 --workers=8` },
    weak: '“I set retries: 3.” The pipeline is green, and the race condition goes to production.',
    strong: 'You speak about **trust**, collect data, use quarantine with a deadline, and know that the test may be right.',
    follow: [
      { q: 'Are retries always wrong?', a: 'No. For end-to-end tests, one retry is reasonable, since a browser and a network are involved. But every success after a retry has to be counted and visible. Otherwise you only hide the number.' },
      { q: 'Nobody has time to repair the tests. How do you argue?', a: 'With numbers: 40 failed runs a week, 20 minutes each, are more than 13 hours. I suggest that the first hour of each week goes to the worst test on the list. After two months it is usually quiet.' },
    ],
  },
  {
    id: 'huge-docker-image', icon: '🐋', short: 'The Docker image is 2 GB',
    q: 'Your Node image is 2 GB. Deployments are slow, and the security scan reports 300 vulnerabilities. What do you change?',
    testing: 'Whether you understand **layers and build stages**, and see that size and security are the same problem.',
    say: "Most of this is not needed at runtime: compilers, development packages, the source of the tests, a complete operating system. So I use a build in several stages. The first stage installs everything and builds. The second starts from a slim image and receives only the finished result and the production packages. The compiler stays behind. That often brings 2 GB down to 200 MB, and most of the vulnerabilities disappear because the affected programs are no longer there. I also add a `.dockerignore`, so that `node_modules`, `.git` and above all `.env` are not copied in. And the app does not run as root.",
    plain: 'You move into a finished house, but the builders have left the crane, the cement mixer and the scaffolding in the living room. You only need the house. Build it in one place, and carry only the finished part to the other.',
    deep: [
      { t: 'Deleting does not help', d: 'Each instruction is a layer. If you copy 500 MB in one and delete it in the next, it is still in the image. The same is true for **secrets**: anyone with the image can read them.' },
      { t: 'The order decides about speed', d: 'First what rarely changes: the lock file and the installation. Then the code. Otherwise every change of one letter installs all packages again.' },
      { t: 'Slim or Alpine', d: '`slim` is Debian without extras and rarely causes trouble. Alpine is smaller but uses a different C library, which can break native packages. Test before you change.' },
      { t: 'Find what is big', d: '`docker history` shows the size per layer, and the tool `dive` shows the files in it.' },
    ],
    code: { title: 'Dockerfile in stages', lang: 'dockerfile', src: `FROM node:24-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci                              # stays cached until the lock file changes
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --from=build --chown=node:node /app/package.json ./
USER node                               # not root
EXPOSE 3000
CMD ["node", "dist/server.js"]          # not "npm start": signals must arrive

# .dockerignore: node_modules, .git, .env*, coverage, dist` },
    weak: '“I add RUN rm -rf at the end.” The image does not get a single byte smaller.',
    strong: 'Several stages, sensible order, no root, and you know that **deleted files stay in the layers**.',
    follow: [
      { q: 'The build needs a private npm token. How do you do that?', a: 'Not with `ARG` or `ENV`, because both stay readable in the image. I use a build secret: `RUN --mount=type=secret,id=npmrc …`. It exists only during this one instruction.' },
      { q: '20 vulnerabilities remain. Do you have to fix them all?', a: 'I look at whether a fix exists and whether our code can reach it at all. Critical ones with a fix go first. For the rest I update the base image regularly, for example weekly and automatically, because most of them come from there.' },
    ],
  },
  {
    id: 'bad-commit-on-main', icon: '⏪', short: 'A broken commit is on main',
    q: 'A faulty commit is on main, and three colleagues have already pulled it. Someone suggests git reset and a force push. What do you do?',
    testing: 'Whether you know the difference between **undoing** and **rewriting history**.',
    say: "I use `git revert`. It creates a new commit that does the opposite of the faulty one. Main moves forward, everyone gets it with a normal pull, and it stays visible what happened. A reset with a force push rewrites the history that others already have. Their next pull leads to confusion, the faulty commit easily comes back with someone’s merge, and in the worst case the work of others is lost. I use reset only for commits that exist on my machine alone. The one exception is a secret in a commit. But there, the first step is to make the key invalid, because rewriting history does not take back what others have already copied.",
    plain: 'In a shared accounts book, you do not tear out the page with the mistake. Others have already copied it. You add a new line: “Correction: minus 50 euros.” Then every copy is right again.',
    deep: [
      { t: 'Three commands, three meanings', d: '**revert**: new opposite commit, safe for shared branches. **reset**: moves the branch pointer, only for local work. **restore**: brings back single files.' },
      { t: 'Reverting a merge', d: '`git revert -m 1 <merge>` says which side is the main line. The trap: if you merge the same branch again later, Git thinks its changes are already there. You first have to **revert the revert**.' },
      { t: 'Nothing is lost quickly', d: '`git reflog` shows where your branch was, usually for up to 90 days. After a wrong reset, you can go back. Only changes that were never committed are really gone.' },
      { t: 'If a force push is necessary', d: 'On your own feature branch, use `--force-with-lease`. It refuses if somebody else has pushed in the meantime.' },
    ],
    code: { title: 'Undo it safely', lang: 'bash', src: `# Shared branch: add the opposite commit
git switch main && git pull
git revert --no-edit a1b2c3d
git push

# A merge commit: 1 = keep the main line
git revert -m 1 9f8e7d6

# Only local, not pushed yet: take back the commit, keep the changes
git reset --soft HEAD~1

# Oh no, wrong reset: find the old position and go back
git reflog
git reset --hard HEAD@{1}

# Which commit broke it? Git searches by halving
git bisect start HEAD v2.3.0
git bisect run npm test
git bisect reset` },
    weak: '“git reset --hard and force push, then it is gone.” It is gone from the server, but not from three laptops.',
    strong: 'Revert for shared branches, reset only locally, and with a secret **replace the key first**.',
    follow: [
      { q: 'How do you prevent it from happening again?', a: 'Main is protected: no direct push, no force push, a review and green checks are required. With a merge queue, each change is also tested together with those merged before it.' },
      { q: 'Merge or rebase?', a: 'Rebase my own branch, to keep it tidy, as long as nobody else is working on it. Merge into shared branches. The rule is the same as before: never rewrite what others already have.' },
    ],
  },
];

export const PRODUCTION4 = [
  {
    id: 'works-in-staging', icon: '🎭', short: 'Works in staging, fails in production',
    q: 'An API works perfectly in staging. In production, the same call fails. The code is identical. How do you find the difference?',
    testing: 'Whether you **compare systematically** instead of guessing “it is an environment variable”.',
    say: "If the code is the same, something around it is different. First I get the exact error: status, response headers and request ID. Then I ask one question that halves the problem: does the request arrive in my application at all? If the ID is not in the logs, I look in front of it: DNS, certificate, firewall, gateway. If it is there, I look at configuration, permissions, data and load. Production is usually stricter with rights and networks, has a thousand times more data, and runs on several instances. I also check that it really is the same version. And when I have found it, I ask why staging did not show us this, because that is the actual gap.",
    plain: 'A recipe works at home but not at your friend’s. You do not rewrite the recipe. You compare: is it the same flour, does the oven reach the same temperature, are you cooking for 4 or for 400? And first of all: did the right parcel arrive?',
    deep: [
      { t: 'Same version? Really?', d: 'Compare the commit or image digest through `/version`. A failed deployment, an old bundle in the CDN or a missing migration is a common and embarrassing reason.' },
      { t: 'It does not arrive', d: 'A timeout points to a firewall or route. A 403 with strange HTML comes from the WAF. A 404 from the gateway means a missing route. Look at **who** sent the answer: the `server` header helps.' },
      { t: 'It arrives and fails', d: 'Wrong or missing secrets, a sandbox address, a database user with fewer rights, or a partner who only allows known IP addresses.' },
      { t: 'It fails only sometimes', d: 'Several instances: a session in memory, a file on the local disk, or one instance with an old configuration. Group the errors by instance.' },
      { t: 'It fails only with real data', d: 'Old customers without a phone number, names with emojis, 50 million rows. Staging has 1,000 clean ones.' },
    ],
    table: { head: ['What you see', 'Probable difference', 'Check'], rows: [
      ['401 / 403', 'Key, role or WAF', 'Which layer answered?'],
      ['502 / 504', 'Crash, wrong port, timeout in the proxy', 'Timeouts at each hop'],
      ['Works with curl, not in the browser', 'CORS, cookies, mixed content', 'Allowed origins, cookie domain'],
      ['Connection timeout', 'Firewall, route, partner’s allow list', 'NAT address, security group'],
      ['Slow, then an error', 'Amount of data, empty pool', 'Query plan, pool waiting time'],
    ] },
    code: { title: 'Fail at the start, not at the customer', lang: 'js', src: `// config.js: loaded first. If something is missing, the new version does not start,
// and the old one continues to serve customers.
const required = ['DATABASE_URL', 'PAYMENT_API_URL', 'PAYMENT_API_KEY', 'ALLOWED_ORIGIN'];
const missing = required.filter((name) => !process.env[name]);
if (missing.length) throw new Error('Missing configuration: ' + missing.join(', '));  // names, never values

if (process.env.APP_ENV === 'production' && process.env.PAYMENT_API_URL.includes('sandbox')) {
  throw new Error('Production points to the payment sandbox');
}

// After every deployment: is it the right version, and does it answer?
// curl -fsS https://api.example.com/version` },
    weak: '“Probably an environment variable. I set it and deploy again.” That may be right by luck. If not, you have no second step.',
    strong: 'You halve the problem with **“does it arrive?”**, and at the end close the gap in staging.',
    follow: [
      { q: 'How do you investigate in production without breaking anything?', a: 'With logs, traces and a test account. I raise the log level only for my own request, for example with a header that is checked. I do not change code on the server, and I do not copy customer data to my laptop.' },
      { q: 'Should staging be exactly like production?', a: 'The same image, the same infrastructure code and the same kinds of services: yes. The same size: rarely, it is too expensive. Real traffic can never be copied completely, so I also release to 1% of users first.' },
    ],
  },
];

export const DESIGN4 = [
  {
    id: 'ten-times-traffic', icon: '📺', short: 'We are on TV next week: 10× traffic',
    q: 'Marketing tells you that your shop will be on television in seven days. They expect ten times the traffic. How do you prepare?',
    testing: 'Whether you find the **first bottleneck** with a test, and have a plan for the case that everyone is wrong.',
    say: "I first turn “ten times” into numbers: which pages, how many requests per second, how long? Then I run a load test with the real path: product page, cart, payment. I increase it until something breaks. That is what I fix, and then I test again. Usually it is the database and not the web servers. In a week I do not rebuild anything. I put product pages in the CDN, cache frequent reads, move emails and invoices to a queue, and start enough instances *beforehand*, because a TV audience arrives within seconds and autoscaling needs minutes. And I plan for the case that it is thirty times: a waiting room in front of checkout, and switches for everything that is not needed for selling.",
    plain: 'You expect 200 guests instead of 20. You do not build a bigger house in a week. You put the drinks outside so that nobody has to go through the kitchen, prepare the food the day before, and think about who stands at the door if 600 come.',
    deep: [
      { t: 'From words to numbers', d: 'Today 50 requests per second at peak. Ten times is 500. But a TV spot is not evenly spread: most come in the first two minutes. So test for 1,500.' },
      { t: 'The cheapest request', d: 'The one that never reaches you. If product pages stay in the CDN for 60 seconds, the origin sees a handful of requests instead of thousands.' },
      { t: 'Scale beforehand', d: 'Raise the minimum number of instances and the size of the database a day earlier. Check cloud quotas, and warn the payment and email providers. They have limits too.' },
      { t: 'Decide what may fail', d: 'First recommendations, then reviews, then search suggestions. Last of all checkout. Write the order down now, not in the middle of it.' },
      { t: 'The day itself', d: 'No releases for two days before. One dashboard, one channel, clear roles. And a rehearsal of turning off the switches.' },
    ],
    flow: ['Numbers', 'Load test', 'Fix the first bottleneck', 'Test again', 'Scale up beforehand', 'Plan B: waiting room'],
    weak: '“We have autoscaling.” New instances take minutes, the rush lasts two. And your database does not scale along.',
    strong: 'Measure, **fix what breaks first**, scale beforehand, and have a plan for being wrong.',
    follow: [
      { q: 'You have only one day. What do you do?', a: 'CDN for public pages, a larger database, more instances, a rate limit, and a simple static page as an emergency solution. Then one load test, to see whether it holds. Nothing else.' },
      { q: 'How do you run a load test without disturbing real customers?', a: 'Ideally in an environment of the same size, with fake payments. If I must test in production, then at night, step by step, with marked test data and someone who can stop it at once. And I tell our providers beforehand, or they will take it for an attack.' },
    ],
  },
  {
    id: 'giant-if-else', icon: '🌲', short: 'A 600-line if/else for payment types',
    q: 'A function handles cards, UPI, PayPal and wallets in one huge if/else. Every new payment type breaks an old one. How do you clean it up, while features continue?',
    testing: 'Whether you know the **Strategy pattern** from practice, and can restructure safely in small steps.',
    say: "Every branch does the same three things in its own way: check, pay, refund. So I define one interface with these three methods and make a small class or module for each payment type. A map from the name to the module replaces the if/else. A new type is then a new file and one line in the map, and the old ones are not touched. That is the Strategy pattern. I do not do it in one go. First I write tests that record the current behaviour, including its oddities. Then I move one payment type at a time, each as a small release. After each step everything works, and I can stop at any time.",
    plain: 'One big remote control with 200 buttons for the TV, heating and garage. Any repair on one breaks another. Better: one remote for each device, all with the same three buttons “on, off, louder”. Whoever buys a new device adds a new remote and leaves the others alone.',
    deep: [
      { t: 'When it is worth it', d: 'The variants change independently, there are more than two or three, and the same `if` appears in several places. Two short branches may stay as they are.' },
      { t: 'Tests before restructuring', d: 'So-called characterisation tests record what the code does **today**, even if it looks wrong. Otherwise you do not know whether you have changed something.' },
      { t: 'Step by step', d: 'The map is asked first, and the old if/else takes the rest. So old and new live side by side until the last branch is empty.' },
      { t: 'Common parts', d: 'Logging, timeouts and retries belong around the strategy, not in each one. Then nobody forgets them in the sixth payment type.' },
    ],
    code: { title: 'One module per type, one map', lang: 'js', src: `// Each type has the same three methods
const card = {
  validate: (p) => Boolean(p.token),
  pay: (p, amount) => cardGateway.charge(p.token, amount),
  refund: (id, amount) => cardGateway.refund(id, amount),
};
const upi = {
  validate: (p) => /^[\\w.-]+@[a-z]+$/i.test(p.vpa ?? ''),
  pay: (p, amount) => upiGateway.collect(p.vpa, amount),
  refund: (id, amount) => upiGateway.refund(id, amount),
};

const METHODS = new Map([['card', card], ['upi', upi]]);   // a new type = one line

export async function pay(type, details, amount) {
  const method = METHODS.get(type);
  if (!method) return legacyPay(type, details, amount);    // not moved yet
  if (!method.validate(details)) throw new Error('Payment details are not valid');
  return method.pay(details, amount);
}` },
    weak: '“I rewrite the module over the weekend.” 600 lines contain many special cases that nobody remembers, and customers find each one of them.',
    strong: 'You name the pattern **after** the problem, secure it with tests, and move one type at a time.',
    follow: [
      { q: 'When would you leave the if/else?', a: 'If it is short and rarely changes. An `if` with three lines is easier to read than an interface with three classes. I restructure when it hurts, not because a pattern exists.' },
      { q: 'What is the difference between Strategy and State?', a: 'They look the same in code. With Strategy, the caller chooses the variant, for example the payment type. With State, the object changes by itself, for example an order from “paid” to “shipped”, and then behaves differently.' },
    ],
  },
  {
    id: 'swap-payment-provider', icon: '🔌', short: 'Change the SMS provider in two weeks',
    q: 'Your SMS provider is raising its prices, and you must switch in two weeks. Its SDK is used in 40 files. How do you do it, and what should have been different?',
    testing: 'Whether you isolate foreign systems behind **your own interface**, and switch without a big bang.',
    say: "The real problem is not the new provider, but that the old one is spread over 40 files. So first I define a small interface in *our* language: `sendSms(to, text)` returns an ID and a status. Behind it I put an adapter for the old provider and move the 40 places over, without changing behaviour. That is boring and safe. Then I write a second adapter for the new one. I switch over with a flag: first our own numbers, then 1%, then more, and I compare the delivery rate. The old one stays in reserve. In the end, the price increase has given us something good: next time, it is one file.",
    plain: 'A travel adapter. Your charger does not know which country it is in. If you had cut off the plug and connected the cable directly to the wall in 40 places, every move would mean 40 electricians.',
    deep: [
      { t: 'Speak your own language', d: 'If the interface returns the provider’s object with its field names and error codes, then you have moved the dependency and not removed it. Translate it into your own types.' },
      { t: 'What differs in reality', d: 'Error codes, limits, sender names, characters per SMS, delivery reports by webhook. The happy path takes one day, these take the other nine.' },
      { t: 'Compare, do not hope', d: 'Delivery rate and time by country and network. A cheaper provider that loses 3% of login codes is more expensive.' },
      { t: 'Two are better than one', d: 'With two adapters, you can switch automatically in a breakdown. For login codes, that is worth it.' },
      { t: 'Not everything needs this', d: 'I would not wrap React or the date library. An interface is worth it for external services that cost money, can fail or may be replaced.' },
    ],
    flow: ['Own interface', 'Adapter for the old one', 'Move 40 places', 'Adapter for the new one', '1% → 100% with a flag', 'Old one in reserve'],
    code: { title: 'Two adapters, one switch', lang: 'js', src: `// Our contract: { id, status: 'queued' | 'failed', retryable }
const oldSms = {
  async send(to, text) {
    const r = await oldSdk.messages.create({ to, body: text });
    return { id: r.sid, status: r.status === 'failed' ? 'failed' : 'queued', retryable: false };
  },
};
const newSms = {
  async send(to, text) {
    const r = await newClient.post('/sms', { recipient: to.replace('+', ''), message: text });
    return { id: r.messageId, status: r.ok ? 'queued' : 'failed', retryable: r.code === 'BUSY' };
  },
};

// The same number always gets the same provider: fair to compare
export async function sendSms(to, text) {
  const provider = await flags.isOn('sms-new-provider', { key: to }) ? newSms : oldSms;
  const result = await provider.send(to, text);
  metrics.count('sms.sent', { provider: provider === newSms ? 'new' : 'old', status: result.status });
  return result;
}` },
    weak: '“Search and replace in 40 files, and release everything on Friday.” If something goes wrong, you have 40 places to undo.',
    strong: 'First **isolate, then replace**, switch gradually, and measure what matters to users.',
    follow: [
      { q: 'If the new one does not answer in time, do you send through the old one?', a: 'Carefully. After a timeout I do not know whether the SMS was sent, and the user might receive two codes. For login codes I accept that and send the *same* code again. For marketing I would not, as each SMS costs money.' },
      { q: 'How do you test the adapters?', a: 'With the same set of tests for both: a valid number, an invalid one, limit reached, provider down. If both pass, they are interchangeable. In addition, one real SMS per day to a test number tells us whether the provider has changed something.' },
    ],
  },
  {
    id: 'trip-booking-saga', icon: '🧳', short: 'Flight booked, hotel failed',
    q: 'A trip consists of flight, hotel and payment, each in its own service. The flight is booked, then the hotel fails. How do you keep everything consistent?',
    testing: 'Whether you know that there is **no shared rollback** across services, and design the way back as carefully as the way forward.',
    say: "One database transaction does not work across three services, two of which belong to other companies. So I use a saga: a series of small steps, and for each step an action that undoes it. If the hotel fails, I cancel the flight and release the payment. An orchestrator stores after each step where we are. So after a crash, it knows whether to continue or go back. The order matters: I first *reserve* what can be undone for free, and do last what is hard to undo. For the payment, that means authorise first and collect only at the end. The user meanwhile sees “your booking is being processed”, and not an error or a promise that is too early.",
    plain: 'You organise a wedding. You reserve the hall, the band and the cook, but do not sign anything yet. If the cook cancels, you call the hall and the band and release them. There is no button that undoes everything at once. But there is a list of who has to be called.',
    deep: [
      { t: 'Undoing is not a rollback', d: 'The flight *was* booked, and others could see it. Cancelling is a new action, which can cost a fee. This belongs in the design and in the conversation with the business.' },
      { t: 'One conductor or none', d: '**Orchestration**: one service knows the process. Easy to follow, my choice for more than two steps. **Choreography**: each reacts to events. Loosely coupled, but nobody sees the whole picture.' },
      { t: 'If undoing fails as well', d: 'Repeat with growing delays, with an idempotency key. If it does not work after hours, a person has to do it, with an alert and a list. Never just give up quietly.' },
      { t: 'The unclear case', d: 'The hotel’s answer never came. Booked or not? First ask for the status with your own reference number, and only then decide. Cancelling blindly or booking twice are both wrong.' },
    ],
    table: { head: ['Step', 'Forward', 'Back'], rows: [
      ['1', 'Authorise payment', 'Release authorisation'],
      ['2', 'Reserve flight', 'Cancel reservation'],
      ['3', 'Book hotel', 'Cancel hotel'],
      ['4', 'Collect payment and issue ticket', 'Refund (costs money, so last)'],
    ] },
    code: { title: 'A small orchestrator', lang: 'js', src: `const STEPS = [
  { name: 'payment', run: (t) => payments.authorise(t), undo: (t) => payments.release(t) },
  { name: 'flight',  run: (t) => flights.reserve(t),    undo: (t) => flights.cancel(t) },
  { name: 'hotel',   run: (t) => hotels.book(t),        undo: (t) => hotels.cancel(t) },
  { name: 'capture', run: (t) => payments.capture(t),   undo: (t) => payments.refund(t) },
];

// Every call carries t.id as idempotency key, so repeating is safe
export async function bookTrip(t, store) {
  const done = [];
  try {
    for (const step of STEPS) {
      await store.save(t.id, { state: 'running', step: step.name });   // before, for crashes
      await step.run(t);
      done.push(step);
    }
    await store.save(t.id, { state: 'booked' });
    return 'booked';
  } catch (err) {
    await store.save(t.id, { state: 'undoing', reason: err.message });
    for (const step of done.reverse()) await retryUntilDone(() => step.undo(t));
    await store.save(t.id, { state: 'cancelled' });
    return 'cancelled';
  }
}` },
    weak: '“I use a distributed transaction with two-phase commit.” The airline will not take part, and during the wait everybody holds locks.',
    strong: 'You plan the **way back for each step**, choose the order deliberately, and have an answer when undoing fails.',
    follow: [
      { q: 'Your server crashes between flight and hotel. What happens?', a: 'At the start, a process looks for trips that have been “running” for more than a few minutes. As each step is saved, it knows where to continue. It repeats the last step with the same key, because it does not know whether it went through. Tools such as Temporal or Step Functions do exactly this for you.' },
      { q: 'In your code, what if the failed step did half its work?', a: 'Good catch: a hotel call that times out is not in `done`, but may have been booked. In production I also run the undo for the step that failed, and cancelling something that does not exist has to be harmless.' },
    ],
  },
  {
    id: 'notify-million-users', icon: '🔔', short: 'Send a notification to 5 million users',
    q: 'Marketing wants to send a push message to 5 million users at 18:00. Design it, and tell me what will go wrong.',
    testing: 'Whether you think in **queues and rates**, and see that you may be attacking your own servers.',
    say: "I split it up. A first job reads the users in blocks and puts, for example, 5,000 small jobs of 1,000 users into a queue. Workers send them in parallel, at a speed that the push services accept. Each user and campaign has a unique key, so that a repeated block does not send twice. Before sending I check opt-out, quiet hours and time zone. What will go wrong is mostly not the sending: if 5 million people get a message at the same minute and 10% tap on it, 500,000 open the app at once. So I spread the sending over, say, 20 minutes, and the page they land on comes from the CDN. And there is a stop button, for the day when the text has a mistake.",
    plain: 'You invite a whole city to your shop, by loudspeaker, at the same second. The loudspeaker works perfectly. The door does not. Better to invite street by street, and to have a way of stopping when you notice that the wrong address is on the poster.',
    deep: [
      { t: 'Calculate', d: '5 million in 20 minutes is about 4,200 per second. Firebase accepts limited amounts per minute and project, so check your quota first.' },
      { t: 'Not one big loop', d: 'If a script stops at 3.2 million, nobody knows who already has the message. With small jobs and saved progress, you simply continue.' },
      { t: 'Important before advertising', d: 'A login code must not wait behind 5 million offers. Use separate queues for transactions and for marketing.' },
      { t: 'Clean up', d: 'Push services report devices that no longer exist. Delete these tokens, or every campaign becomes slower and your delivery rate worse.' },
      { t: 'Sent is not received', d: 'Measure accepted, delivered, opened and unsubscribed. If many unsubscribe, the message was the mistake and not the technology.' },
    ],
    flow: ['Campaign approved', 'Blocks of 1,000 into the queue', 'Workers with a rate limit', 'Push service', 'App opens page from the CDN'],
    code: { title: 'A worker that can be repeated and stopped', lang: 'js', src: `export async function sendBlock({ campaignId, userIds }) {
  const campaign = await campaigns.get(campaignId);
  if (campaign.status !== 'running') return;             // the stop button

  // Claim: only rows that did not exist yet come back
  const { rows } = await db.query(
    \`INSERT INTO deliveries (campaign_id, user_id)
     SELECT $1, u.id FROM users u
     WHERE u.id = ANY($2) AND u.marketing_opt_in
     ON CONFLICT (campaign_id, user_id) DO NOTHING
     RETURNING user_id\`, [campaignId, userIds]);
  if (!rows.length) return;

  await rateLimiter.take(rows.length);                   // shared by all workers
  const devices = await tokens.forUsers(rows.map((r) => r.user_id));
  const results = await push.send(devices, campaign.message);
  await tokens.remove(results.filter((r) => r.unregistered).map((r) => r.token));
}` },
    weak: '“A cron job with a loop over all users.” At 100 ms each, it takes almost six days.',
    strong: 'Blocks, unique keys, rate limits, a stop button, and you protect **your own system from the success**.',
    follow: [
      { q: 'The worker crashes after claiming and before sending. What happens?', a: 'With this code, these users get nothing, because on a retry they already count as done. For advertising I accept that: rather once too few than twice. For an important message, I would store “claimed” and “sent” separately and repeat what was claimed but not sent.' },
      { q: 'How do you send at 18:00 *local* time?', a: 'I group users by time zone and plan one start per zone. This also spreads the load over the day. Whoever has no known zone gets it at the time of the country they registered in.' },
    ],
  },
];
