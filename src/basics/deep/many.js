/* Lessons 14–16: many machines. */
import { N } from '../../aws/content/helpers.js';

const hidden = { hidden: true };

const scaling = {
  watch: [
    {
      title: 'Grow one shop, one move at a time',
      intro: 'Each step answers a problem you would have measured.',
      modes: [
        {
          id: 'map', label: '📶 Seven stages',
          scene: {
            nodes: [N('u', 0, 1, '👥', 'Users', ''), N('cdn', 0, 0, '🌍', 'CDN', 'copies of files', hidden), N('lb', 1, 1, '⚖️', 'Load balancer', '', hidden), N('a', 2, 1, '🖥️', 'App server', ''), N('b', 2, 0, '🖥️', 'App server 2', '', hidden), N('db', 3, 1, '🗄️', 'Database', ''), N('c', 3, 0, '⚡', 'Cache', '', hidden), N('r', 3, 2, '📚', 'Read replica', '', hidden), N('q', 2, 2, '📮', 'Queue', '', hidden), N('w', 1, 2, '👷', 'Worker', 'sends email', hidden)],
            steps: [
              { say: 'Start with one app server and one database. For many products this is enough for a long time.', go: [['u', 'a', 'requests', 'info', 0], ['a', 'db', 'SQL', 'info', 1]] },
              { say: 'The server is full, and if it dies you are down: add a second behind a load balancer.', show: ['lb', 'b'], go: [['u', 'lb', 'requests', 'info', 0], ['lb', 'a', null, 'ok', 1], ['lb', 'b', null, 'ok', 1]], set: { b: 'ok' } },
              { say: 'The database is asked the same things again and again: put a cache beside it.', show: ['c'], go: [['b', 'c', 'hit', 'ok'], ['a', 'c', 'hit', 'ok']], set: { c: 'ok', b: '' } },
              { say: 'Images and scripts need no app server at all: serve them from a CDN near the user.', show: ['cdn'], go: [['u', 'cdn', 'images', 'ok']], set: { cdn: 'ok', c: '' } },
              { say: 'Slow work such as email goes into a queue, so the user stops waiting for it.', show: ['q', 'w'], go: [['a', 'q', 'job', 'key', 0], ['q', 'w', 'job', 'key', 1]], set: { q: 'ok', w: 'ok', cdn: '' } },
              { say: 'Reads still outgrow the database: add a replica, a copy that answers queries.', show: ['r'], go: [['db', 'r', 'copy', 'info', 0], ['a', 'r', 'reads', 'ok', 1]], set: { r: 'ok', q: '', w: '' } },
              { say: 'Seven stages, and most products never need them all. Measure, fix one bottleneck, measure again.', set: { r: '' } },
            ],
          },
        },
      ],
    },
  ],
  more: [
    {
      h: 'Symptom, then move',
      table: {
        head: ['What you measure', 'Likely move'],
        rows: [
          ['App processors busy, database calm', 'More app servers (make them stateless first)'],
          ['Database busy with repeated reads', 'A cache, then read replicas'],
          ['Database busy with writes', 'Batch them, then shard'],
          ['Requests slow because of background work', 'A queue and workers'],
          ['Far-away users slow', 'A CDN, or a region near them'],
          ['One client hurting everyone', 'A rate limit'],
        ],
      },
    },
    {
      h: 'How a load balancer chooses',
      list: [
        ['Round robin', 'Each server in turn. Simple, and fine when requests are similar.'],
        ['Least connections', 'Whoever is least busy. Better when some requests take much longer.'],
        ['By hash', 'The same user or key always reaches the same server.'],
        ['Health checks', 'A server that fails its check gets no more traffic until it passes again.'],
      ],
    },
    {
      h: 'A rate limit in a few lines',
      code: {
        title: 'Token bucket', lang: 'js', src: `// 10 requests at once, then 5 a second
function bucket(capacity = 10, perSecond = 5) {
  let tokens = capacity;
  let last = Date.now();
  return () => {
    const now = Date.now();
    tokens = Math.min(capacity, tokens + ((now - last) / 1000) * perSecond);
    last = now;
    if (tokens < 1) return false;   // answer 429 Too Many Requests
    tokens -= 1;
    return true;
  };
}`,
      },
      after: ['This works for one process. With several servers the count must be shared, for example in Redis, or each client gets the limit once per server.'],
    },
  ],
  mistakes: [
    ['Scaling before measuring', 'You add machines next to the bottleneck instead of fixing it.'],
    ['Keeping sessions or files on one server', 'It cannot be joined by a second. Move them out first.'],
    ['Forgetting the database’s connection limit', '20 app servers with a pool of 20 each is 400 connections. Adding app servers can knock the database over.'],
  ],
  asked: [
    ['Scale up or scale out?', '**Up** (a bigger machine) needs no code changes, so do it first when it is cheap, but it has a ceiling and one point of failure. **Out** (more machines) has no such ceiling and survives failures, but needs stateless servers and a load balancer.'],
    ['Your site is slow under load. What do you do?', 'Measure where the time goes: app, database, external calls. Fix the biggest: a missing index or cache often beats new hardware. Then add capacity, and load test to confirm.'],
    ['Name single points of failure people forget.', 'The one database, the load balancer itself, DNS, a single zone or region, a third-party service with no fallback, and the one person who knows how to deploy.'],
  ],
  checks: [
    { q: 'You double the app servers and the site gets slower. A likely reason?', options: ['More servers are always faster, so it is a fluke', 'They now swamp the database, which was the real limit', 'The CDN is too near', 'DNS is cached'], answer: 1, why: 'More callers means more connections and queries on the part that was already full.' },
  ],
};

const distributed = {
  watch: [
    {
      title: 'The reply that never came',
      intro: 'Charge a customer 20 across an unreliable network.',
      modes: [
        {
          id: 'without', label: '💳 Retry blindly',
          scene: {
            nodes: [N('s', 0, 1, '🛒', 'Your shop', ''), N('p', 1.5, 1, '💳', 'Payment service', ''), N('b', 3, 1, '🏦', 'Customer’s bank', '')],
            steps: [
              { say: 'Your shop asks the payment service to charge 20.', go: [['s', 'p', 'charge 20', 'info', 0], ['p', 'b', 'take 20', 'info', 1]] },
              { say: 'It works. The money moves.', go: [['b', 'p', 'done', 'ok']], set: { b: { s: 'ok', sub: 'taken: 20' } } },
              { say: 'The reply is lost on its way back. Your shop waits, then gives up.', go: [['p', 's', 'ok', 'block']], set: { s: { s: 'warn', sub: 'timed out' } } },
              { say: '"It failed", you assume, and send it again.', go: [['s', 'p', 'charge 20', 'warn', 0], ['p', 'b', 'take 20', 'warn', 1]] },
              { say: 'The customer has paid 40 for one order.', set: { b: { s: 'bad', sub: 'taken: 40' }, s: 'bad' } },
            ],
          },
        },
        {
          id: 'with', label: '🔑 Same key again',
          scene: {
            nodes: [N('s', 0, 1, '🛒', 'Your shop', ''), N('p', 1.5, 1, '💳', 'Payment service', ''), N('b', 3, 1, '🏦', 'Customer’s bank', ''), N('k', 1.5, 2, '📒', 'Keys seen', 'none yet')],
            steps: [
              { say: 'This time the request carries a unique key made for this order.', go: [['s', 'p', 'key 981', 'info', 0], ['p', 'k', 'note 981', 'key', 1], ['p', 'b', 'take 20', 'info', 1]] },
              { say: 'The money moves, and the result is saved beside the key.', go: [['b', 'p', 'done', 'ok']], set: { k: { s: 'ok', sub: '981: paid' }, b: { s: 'ok', sub: 'taken: 20' } } },
              { say: 'The reply is lost again. So far nothing is different.', go: [['p', 's', 'ok', 'block']], set: { s: { s: 'warn', sub: 'timed out' } } },
              { say: 'Retry with the same key. The service finds 981, charges nothing and returns the saved result.', go: [['s', 'p', 'key 981', 'info', 0], ['p', 'k', 'seen?', 'key', 1], ['k', 'p', 'yes', 'ok', 2], ['p', 's', 'paid ✓', 'ok', 3]], set: { s: { s: 'ok', sub: 'paid once' } } },
              { say: 'One charge, however many times the message is sent.', set: { p: 'ok' } },
            ],
          },
        },
      ],
    },
    {
      title: 'Two out of three: deciding by majority',
      intro: 'A write must reach two copies, and a read asks two.',
      modes: [
        {
          id: 'map', label: '🗳️ Quorum',
          scene: {
            nodes: [N('c', 0, 1, '💻', 'Client', ''), N('a', 2.5, 0, '🗄️', 'Copy 1', ''), N('b', 2.5, 1, '🗄️', 'Copy 2', ''), N('d', 2.5, 2, '🗄️', 'Copy 3', '')],
            steps: [
              { say: 'The data is kept on three machines. A write succeeds once two of them have it.', go: [['c', 'a', 'x = 5', 'info'], ['c', 'b', 'x = 5', 'info'], ['c', 'd', 'x = 5', 'info']], set: { a: { s: 'ok', sub: 'x = 5' }, b: { s: 'ok', sub: 'x = 5' }, d: { s: 'ok', sub: 'x = 5' } } },
              { say: 'One machine dies. Two still answer, so writing carries on.', set: { d: { s: 'bad', sub: 'dead' }, a: { sub: 'x = 7' }, b: { sub: 'x = 7' } }, go: [['c', 'a', 'x = 7', 'ok'], ['c', 'b', 'x = 7', 'ok']] },
              { say: 'A read asks two copies, so at least one of them took part in the latest write.', go: [['c', 'b', 'x?', 'info', 0], ['b', 'c', '7', 'ok', 1]] },
              { say: 'Two machines die. One is not a majority, so the system refuses rather than guess.', set: { b: { s: 'bad', sub: 'dead' }, a: { s: 'warn', sub: 'alone' } }, go: [['c', 'a', 'x = 9', 'warn', 0], ['a', 'c', 'refused', 'bad', 1]] },
            ],
          },
        },
      ],
    },
  ],
  more: [
    {
      h: 'What a message queue can promise',
      table: {
        head: ['Promise', 'Meaning', 'So you must'],
        rows: [
          ['At most once', 'May be lost, never repeated', 'Accept some loss.'],
          ['At least once', 'Not lost, may repeat', 'Make handling idempotent.'],
          ['"Exactly once" effect', 'At least once, with repeats ignored', 'Record what you have already handled.'],
        ],
      },
    },
    {
      h: 'Retry like a good neighbour',
      code: {
        title: 'Timeout, backoff and jitter', lang: 'js', src: `async function withRetry(call, attempts = 4) {
  for (let i = 0; ; i += 1) {
    try {
      return await call(AbortSignal.timeout(2000));   // never wait for ever
    } catch (error) {
      const theirFault = error.status >= 400 && error.status < 500 && error.status !== 429;
      if (theirFault || i === attempts - 1) throw error;  // a bad request stays bad
      const wait = Math.random() * 200 * 2 ** i;          // backoff with jitter
      await new Promise((done) => setTimeout(done, wait));
    }
  }
}`,
      },
      after: ['Only retry things that are safe to repeat: reads, or writes that carry an idempotency key.'],
    },
    {
      h: 'How up to date must a read be?',
      list: [
        ['Strong consistency', 'Every read sees the latest write. Needed for balances and stock.'],
        ['Read your own writes', 'You see your change at once; others shortly after. Good for profiles and comments.'],
        ['Eventual consistency', 'Copies agree after a while. Fine for like counts and search results.'],
      ],
      after: ['The **CAP theorem** is about the moment a network split cuts copies apart: each side must either refuse (stay consistent) or answer with what it has (stay available). Even without a split, waiting for more copies to agree costs time.'],
    },
  ],
  mistakes: [
    ['A call with no timeout', 'One hung service ties up every request that depends on it.'],
    ['Retrying at every layer', 'Three callers in a chain, each trying 3 times, can send 27 requests to a service that is already struggling.'],
    ['Ordering events by different machines’ clocks', 'Clocks disagree by milliseconds or more. Use a sequence number from one place, or version numbers.'],
  ],
  asked: [
    ['Explain CAP with an example.', 'Two data centres lose the link between them. A bank refuses withdrawals it cannot confirm (consistency). A social feed keeps serving slightly old posts (availability). The choice only bites during the split.'],
    ['How do you get exactly-once processing?', 'You cannot guarantee a message is delivered exactly once, so deliver at least once and make the effect happen once: store each message id in the same transaction as the change, and skip ids already seen.'],
    ['Where is eventual consistency acceptable?', 'Where a short delay costs nothing: counters, feeds, search, analytics. Not where a decision depends on the latest value: balances, stock, permissions.'],
  ],
  checks: [
    { q: 'Three services call one another in a chain and each makes 3 attempts. The last one is down. How many calls can one user request send it?', options: ['3', '9', '27', '1'], answer: 2, why: 'Each layer multiplies the one above: 3 × 3 × 3. Retry in one place, or give each request a retry budget.' },
  ],
};

const SHIP = (extra = {}) => [N('dev', 0, 0, '💻', 'Your laptop', ''), N('git', 1, 0, '🌿', 'Git', ''), N('ci', 2, 0, '🧪', 'CI', 'runs tests'), N('reg', 3, 0, '📦', 'Image registry', ''), N('s1', 3, 2, '🖥️', 'Server 1', 'v1'), N('s2', 2, 2, '🖥️', 'Server 2', 'v1'), N('s3', 1, 2, '🖥️', 'Server 3', 'v1'), N('u', 0, 2, '👥', 'Users', '', extra)];

const cloud = {
  watch: [
    {
      title: 'From your laptop to your users',
      intro: 'A release pipeline, on a good day and a bad one.',
      modes: [
        {
          id: 'with', label: '✅ Good release',
          scene: {
            nodes: SHIP(),
            steps: [
              { say: 'You push a commit.', go: [['dev', 'git', 'push', 'info']] },
              { say: 'CI notices, installs the dependencies and runs the tests.', go: [['git', 'ci', 'commit', 'info']], set: { ci: 'hot' } },
              { say: 'They pass, so CI builds a container image and stores it, tagged with the commit.', go: [['ci', 'reg', 'image v2', 'ok']], set: { ci: 'ok', reg: { sub: 'shop:9f3c1a' } } },
              { say: 'Canary: one server gets v2 and a small share of real traffic.', go: [['reg', 's1', 'v2', 'key']], set: { s1: { s: 'hot', sub: 'v2 (canary)' } } },
              { say: 'Errors and latency stay normal, so the rest follow.', go: [['reg', 's2', 'v2', 'ok'], ['reg', 's3', 'v2', 'ok']], set: { s1: { s: 'ok', sub: 'v2' }, s2: { s: 'ok', sub: 'v2' }, s3: { s: 'ok', sub: 'v2' }, u: 'ok' } },
            ],
          },
        },
        {
          id: 'without', label: '💥 Bad release',
          scene: {
            nodes: SHIP(),
            steps: [
              { say: 'A commit with a bug is pushed. No test covers that case.', go: [['dev', 'git', 'push', 'info', 0], ['git', 'ci', 'commit', 'info', 1]], set: { ci: { s: 'ok', sub: 'tests pass' } } },
              { say: 'The image is built and sent to the canary.', go: [['ci', 'reg', 'image v2', 'info', 0], ['reg', 's1', 'v2', 'key', 1]], set: { s1: { s: 'hot', sub: 'v2 (canary)' } } },
              { say: 'Its error rate jumps. Only the few users sent to the canary notice.', set: { s1: { s: 'bad', sub: 'errors!' }, u: { s: 'warn', sub: 'a few affected' } } },
              { say: 'Roll back. The old image is still in the registry, so v1 returns in moments.', go: [['reg', 's1', 'v1', 'ok']], set: { s1: { s: 'ok', sub: 'v1' }, u: { s: 'ok', sub: '' } } },
              { say: 'The other two servers were never touched. That is what a canary buys.', set: { s2: 'ok', s3: 'ok' } },
            ],
          },
        },
      ],
    },
  ],
  more: [
    {
      h: 'Virtual machine, container or function?',
      table: {
        head: ['', 'Virtual machine', 'Container', 'Function'],
        rows: [
          ['You look after', 'Operating system, runtime, app', 'The image: runtime and app', 'Your code'],
          ['Starts in', 'Tens of seconds to minutes', 'Seconds or less', 'Well under a second; longer when cold'],
          ['You pay for', 'Time it is on', 'Time it is on', 'Each call and how long it runs'],
          ['Suits', 'Software needing full control', 'Most web services', 'Spiky or event-driven work'],
        ],
      },
    },
    {
      h: 'Why a Dockerfile copies `package.json` first',
      code: {
        title: 'Dockerfile', lang: 'dockerfile', src: `FROM node:20-slim
WORKDIR /app

# changes rarely
COPY package*.json ./
# the slow step: reused from cache while the lock file is unchanged
RUN npm ci --omit=dev

# changes on every commit
COPY . .

# do not run as root
USER node
CMD ["node", "server.js"]`,
      },
      after: ['Each instruction makes a cached layer. Once one changes, everything after it is rebuilt, so put what changes least first.'],
    },
    {
      h: 'A pipeline, written down',
      code: {
        title: '.github/workflows/release.yml', lang: 'yaml', src: `on: push
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: npm ci
      - run: npm test
  deploy:
    needs: test                          # only if the tests passed
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: ./deploy.sh \${{ github.sha }}`,
      },
    },
    {
      h: 'Ways to release',
      list: [
        ['Rolling', 'Replace servers a few at a time.'],
        ['Blue-green', 'Run the new version beside the old, then switch all traffic. Switch back if needed.'],
        ['Canary', 'Send a small share of traffic to the new version and watch before continuing.'],
        ['Feature flag', 'Ship the code switched off, then turn it on for chosen users without deploying.'],
      ],
    },
  ],
  mistakes: [
    ['Putting secrets in the image', 'Anyone who can pull it can read them. Pass them in when it runs.'],
    ['Deploying the tag `latest`', 'You cannot tell what is running or go back to it. Tag images with the commit.'],
    ['A database change the old version cannot read', 'During a rollout, and after a rollback, both versions run. Add first, remove later.'],
  ],
  asked: [
    ['Container or virtual machine?', 'A VM runs a whole guest operating system on virtual hardware. A container shares the host’s kernel and isolates just the process and its files, so it is smaller and starts faster, with a thinner wall between neighbours.'],
    ['Blue-green or canary?', 'Blue-green switches everyone at once and is quick to reverse, but a bug hits all users until you do. Canary exposes a few first, which limits the damage, but needs good monitoring and two versions living together longer.'],
    ['What is a cold start?', 'The extra delay when a function has no warm copy and one must be created and initialised. Reduce it with a small package, little start-up work, or by keeping copies warm.'],
  ],
  checks: [
    { q: 'You must rename a database column with no downtime. What is safe?', options: ['Rename it and deploy at once', 'Add the new column, write to both, move readers over, then drop the old', 'Stop the site for a minute', 'Let the ORM handle it'], answer: 1, why: 'At every moment both the old and new code find the columns they expect.' },
  ],
};

export default { scaling, distributed, cloud };
