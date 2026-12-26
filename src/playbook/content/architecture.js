const s = (t, d) => ({ t, d });

export const ARCHITECTURE = [
  {
    id: 'monolith-microservices', n: 76, cat: 'architecture', icon: '🧱', title: 'Monolith, modules, microservices',
    tagline: 'Split because teams get in each other’s way, not because it is fashionable.',
    problem: "Five developers build a new product with 14 microservices. A small feature needs changes in 6 repositories, and a bug hunt goes through 9 log files. They spend their time on plumbing while a competitor ships.",
    idea: [
      "A **monolith** is one program, deployed as a whole. Calls inside it are fast and never lost, transactions are easy, and you can test everything on a laptop. It starts to hurt when **many teams** change it at once: queues for releases, and one memory leak brings down everything.",
      "**Microservices** are small programs, each with its **own data**, that are deployed independently. Teams move on their own and scale only what needs it. But every function call becomes a **network call** that can be slow or fail, and joins and transactions across services are gone. If all services must be released together, you have a **distributed monolith**: the disadvantages of both.",
      "The best start is usually the **modular monolith**: one program with strict inner borders. Modules talk only through public interfaces and do not read each other’s tables. Later, cut out a module where there is a real reason, with the **strangler fig** method: put a proxy in front, move one route at a time to the new service, and remove the old code at the end. The older style, **SOA**, shared large services through a clever central bus (**ESB**), which often became a bottleneck itself. Microservices prefer **smart services and dumb pipes**.",
    ],
    steps: [
      s('Start as a modular monolith', 'Borders along business topics: orders, billing, stock.'),
      s('Wait for real pain', 'Teams blocking each other, or very different load.'),
      s('Cut out one module', 'First its data, then its traffic, step by step.'),
      s('Prepare the basics', 'Automatic releases, tracing, monitoring and on-call duty, before the second service.'),
    ],
    tryIt: ['One team: compare the time a feature takes. The monolith wins easily.', 'Raise the number of teams to 12: waiting for each other now dominates.', 'With microservices, untick “each service owns its data”: hello, distributed monolith.', 'Move routes with the strangler fig, one after another, then roll one back.'],
    terms: [s('Conway’s law', 'Systems end up looking like the organisation that builds them.'), s('Bounded context', 'An area where words have one clear meaning. A good place for a border.'), s('Strangler fig', 'Growing the new system around the old one until it can be removed.')],
    use: ['Monolith: new products and small teams.', 'Modular monolith: most companies, for a long time.', 'Microservices: many teams that need to release independently.'],
    watch: ['A shared database between services ties them together again.', 'Chains of calls add up the delay and multiply the failures (lesson 43).', 'Splitting along technical layers (“database service”) instead of business topics.'],
    code: { title: 'Strangler fig at the proxy', lang: 'nginx', src: `# Step 1: everything goes to the monolith, through the proxy
location / { proxy_pass http://monolith; }

# Step 2: 10% of the invoice traffic tries the new service
split_clients "$cookie_user" $invoices {
  10%  invoices-service;
  *    monolith;
}
location /invoices/ { proxy_pass http://$invoices; }

# Step 3: 100% goes to the new service. Then delete the old module.
# Trouble? Change one line back: that is your rollback.` },
    real: 'Shopify is well known for running a very large modular monolith and has written about it. In 2023 a team at Amazon Prime Video described how moving one monitoring tool from many small functions to a single process cut its cost by 90%.',
    quiz: { q: 'Your three services must always be released together. What do you have?', options: ['A good microservice architecture', 'A distributed monolith', 'A modular monolith', 'A service mesh'], answer: 1, why: 'You pay for the network and the operations, but you did not gain independence. Merge them, or fix the border between them.' },
  },
  {
    id: 'service-discovery', n: 77, cat: 'architecture', icon: '📇', title: 'Service discovery',
    tagline: 'How services find each other when addresses change every hour.',
    problem: "The orders service calls payments at `10.0.3.17`. Last night the payments container moved to another machine. The address now belongs to something else, and orders fail until someone edits a configuration file.",
    idea: [
      "Containers and auto scaling give machines **new addresses all the time**. So you need a living phone book: a **service registry**, listing which instances of each service are healthy right now.",
      "Entries get there by **self-registration** (the instance signs up and sends heartbeats) or by the **platform** doing it (Kubernetes knows what it started). Instances that go silent are removed after a time limit.",
      "Two ways to look up. **Client-side**: the caller fetches the list and picks an instance itself. No extra hop, but every language needs the logic. **Server-side**: the caller uses one stable name, and a load balancer or proxy does the choosing. In **Kubernetes** this is built in: the DNS name `payments` leads to a stable virtual address, which spreads the calls to healthy pods.",
    ],
    steps: [
      s('Register', 'On start: “payments, 10.0.7.4:8080”.'),
      s('Prove you are alive', 'Heartbeats, or health checks by the registry.'),
      s('Look up', 'By name; keep the answer for a short time.'),
      s('Sign off', 'On shutdown: first leave the list, then finish the open requests.'),
    ],
    tryIt: ['Fixed addresses: move an instance and watch the calls fail.', 'Turn on the registry and move again: calls continue.', 'Crash an instance: some calls fail until its entry expires. Shorten the time limit.', 'Compare a crash with a clean shutdown.'],
    terms: [s('Registry', 'The live list of healthy instances.'), s('TTL', 'How long an entry is valid without a new heartbeat.'), s('Virtual IP', 'A stable address in front of changing instances.')],
    use: ['Any system where instances come and go.', 'Several copies of internal services.'],
    watch: ['The registry must be highly available. Clients should keep using their last list if it is down.', 'DNS answers are cached, sometimes for longer than you asked (old Java versions: for ever).', 'Removing an instance before it stops accepting traffic avoids errors on every deploy.'],
    code: { title: 'In Kubernetes: a name instead of an address', lang: 'yaml', src: `apiVersion: v1
kind: Service
metadata: { name: payments }        # http://payments from any pod
spec:
  selector: { app: payments }       # every healthy pod with this label
  ports: [{ port: 80, targetPort: 8080 }]
---
# in the Deployment: when may a pod receive traffic?
readinessProbe:
  httpGet: { path: /ready, port: 8080 }
  periodSeconds: 5
lifecycle:
  preStop: { sleep: { seconds: 5 } }  # time to disappear from all lists` },
    real: 'Netflix built Eureka for this in the early AWS days. Today Kubernetes DNS, Consul and AWS Cloud Map are common answers.',
    quiz: { q: 'The registry is down for a minute. What should a well-built client do?', options: ['Stop all calls', 'Keep using the last known list', 'Try random addresses', 'Restart itself'], answer: 1, why: 'A slightly old list is nearly always right. Stopping would turn a small problem into a complete outage.' },
  },
  {
    id: 'containers', n: 78, cat: 'architecture', icon: '📦', title: 'VMs, containers & Kubernetes',
    tagline: 'From “works on my machine” to a cluster that repairs itself.',
    problem: "The app needs Node 22, another one Node 18, and a third a special image library. On one server they fight each other. One server each means paying for 20 machines that are 90% idle.",
    idea: [
      "A **virtual machine** imitates a whole computer. A **hypervisor** runs several of them on one real machine, each with its own operating system. Strong separation, but gigabytes in size and slow to start.",
      "A **container** shares the host’s **kernel** and brings only the app and its libraries. Linux **namespaces** limit what it can see, **cgroups** limit how much it can use. It starts in moments, and you can fit many on one machine. The separation is weaker, so running strangers’ code needs more (gVisor, Firecracker micro-VMs).",
      "With hundreds of containers someone must decide where each runs and restart what dies. **Kubernetes** does this with a **desired state**: you write “I want 5 copies”, and controllers constantly compare that with reality and correct the difference. The **scheduler** places each pod on a machine with enough free CPU and memory, based on the **requests** you state.",
    ],
    steps: [
      s('Build an image', 'App + libraries, the same everywhere.'),
      s('Declare what you want', '5 copies, 200m CPU and 256 MB each.'),
      s('The scheduler places them', 'On machines with room, spread out if possible.'),
      s('The controller watches', 'A pod or a machine dies: replacements start by themselves.'),
    ],
    tryIt: ['Ask for 6 pods and see how they are placed.', 'Kill a machine: its pods come back on the others, without you.', 'Raise the request per pod until some stay “pending”: there is no room.', 'Compare VMs with containers: how many apps fit on the same machines?'],
    terms: [s('Image / container', 'The recipe with all ingredients / a running copy of it.'), s('Pod', 'The smallest unit in Kubernetes: one or a few containers together.'), s('Requests & limits', 'What a pod is guaranteed, and the most it may use.')],
    use: ['Containers: nearly every backend today.', 'VMs: other operating systems, strict separation, older software.', 'Kubernetes: many services and a team to look after it.'],
    watch: ['For 3 services a managed platform (Fargate, Cloud Run, Fly, Render) is much less work.', 'Without memory limits one leaking pod can hurt its neighbours.', 'A container’s own disk is gone after a restart. Store data outside.'],
    code: { title: 'A small image and a Deployment', lang: 'yaml', src: `# Dockerfile
#   FROM node:22-slim AS build
#   WORKDIR /app
#   COPY package*.json ./        # copied first, so this layer stays cached
#   RUN npm ci
#   COPY . .
#   USER node
#   CMD ["node", "server.js"]

apiVersion: apps/v1
kind: Deployment
metadata: { name: api }
spec:
  replicas: 5                               # the desired state
  selector: { matchLabels: { app: api } }
  template:
    metadata: { labels: { app: api } }
    spec:
      containers:
      - name: api
        image: registry.example.com/api:1.8.2   # a version, never "latest"
        resources:
          requests: { cpu: 200m, memory: 256Mi }
          limits:   { memory: 512Mi }` },
    real: 'Kubernetes grew out of Google’s experience with Borg, its internal cluster manager. AWS Lambda runs functions in Firecracker micro-VMs, which combine VM-like separation with very fast starts.',
    quiz: { q: 'What do containers on the same machine share?', options: ['Nothing', 'The operating system kernel', 'Their files', 'Their memory'], answer: 1, why: 'That is why they are small and start quickly, and also why their separation is weaker than that of virtual machines.' },
  },
  {
    id: 'multi-tenancy', n: 79, cat: 'architecture', icon: '🏢', title: 'Multi-tenancy',
    tagline: 'Many customers in one system, who must never notice each other.',
    problem: "You sell software to 500 companies. One developer forgets `WHERE company_id = ?` in one query, and customer A sees the invoices of customer B. Meanwhile customer C starts a giant import and everybody else’s screens freeze.",
    idea: [
      "A **tenant** is a customer organisation. The question is how much they share. **Pool**: everybody in the same tables, with a `tenant_id` column. Cheapest, and easy to update. **Bridge**: one schema or database per customer on shared servers. **Silo**: separate infrastructure for each. Best separation, highest cost and effort.",
      "Two dangers. **Data leaks**: do not trust every developer to remember the filter. Let the database enforce it with **row-level security**, take the tenant from the login token and never from the URL, and include it in every cache key. **Noisy neighbours**: give each tenant limits for requests, jobs and connections, and share fairly between their queues.",
      "Most products mix: small customers share a pool, a few large ones get their own database. Put a **tenant directory** (“customer 42 lives in cell 3”) in front from the beginning, so you can move someone later. Groups of tenants in independent **cells** also mean that one failure hits only some customers.",
    ],
    steps: [
      s('Identify the tenant', 'From the signed-in user, once, at the edge.'),
      s('Look up its place', 'Directory → cell or database.'),
      s('Enforce the separation', 'Row-level security, cache keys, file paths.'),
      s('Limit each one', 'Requests, storage, background jobs.'),
    ],
    tryIt: ['Shared tables: press “Developer forgets the filter”. Data leaks.', 'Turn on row-level security and repeat: only their own rows appear.', 'Start the giant import of customer C without limits, then with limits.', 'Compare the cost for 500 small customers: pool, bridge and silo.'],
    terms: [s('Tenant', 'One customer organisation.'), s('Noisy neighbour', 'A customer whose load slows down the others.'), s('Cell', 'A complete, independent copy of the system for some of the tenants.')],
    use: ['Pool: many small customers.', 'Silo: banks, hospitals, laws about where data is stored.', 'Mixed: most growing products.'],
    watch: ['Background jobs, exports, search and logs need the separation too.', '1,000 schemas mean 1,000 migrations. Automate them.', 'Know the cost per tenant, or your biggest customer may be your biggest loss.'],
    code: { title: 'Row-level security in PostgreSQL', lang: 'sql', src: `ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices FORCE ROW LEVEL SECURITY;      -- also for the table owner

CREATE POLICY only_my_tenant ON invoices
  USING (tenant_id = current_setting('app.tenant')::bigint);

-- For each request, inside the transaction
BEGIN;
SELECT set_config('app.tenant', '42', true);        -- true = this transaction only
SELECT * FROM invoices;                             -- the filter is automatic
COMMIT;

-- Every index starts with the tenant
CREATE INDEX ON invoices (tenant_id, created_at DESC);` },
    real: 'Salesforce runs a huge number of customers in shared databases and described the design in a well-known paper on its multi-tenant architecture. Shopify and Slack have written about isolating groups of customers from each other.',
    quiz: { q: 'What is the safest way to prevent one customer from seeing another’s rows in shared tables?', options: ['A code review rule', 'Hiding the IDs in the URL', 'The database enforces the filter itself', 'A second password'], answer: 2, why: 'People forget filters. Row-level security applies to every query, including the one written in a hurry.' },
  },
  {
    id: 'feed-fanout', n: 80, cat: 'architecture', icon: '📰', title: 'News feeds: push or pull',
    tagline: 'Do the work when someone posts, or when someone looks?',
    problem: "To show a feed you find the 400 people a user follows, fetch their latest posts, and sort them. For every user, at every refresh. It is the most used page in your app and the most expensive query.",
    idea: [
      "**Pull (fan-out on read)**: build the feed when it is opened. Posting is trivial, reading is expensive. Good for people who rarely look.",
      "**Push (fan-out on write)**: when someone posts, put the post ID into a ready-made list for **every follower**. Opening the feed is one quick read. But a star with 50 million followers causes **50 million writes** for one post, and most of those followers are not even online.",
      "So large networks use a **hybrid**: push for normal people, pull for stars. When you open your feed, your prepared list is **merged** with the latest posts of the few stars you follow. Also skip users who have not visited for weeks and build their feed when they return. Store only **IDs** in the lists, keep perhaps the newest 500, and fetch the content from a cache. Ranking by relevance is a step on top of either method.",
    ],
    steps: [
      s('Someone posts', 'Save it once. A queue starts the distribution.'),
      s('Distribute', 'Workers add the ID to the lists of active followers. Stars are skipped.'),
      s('Someone opens the feed', 'Read the list, merge in the posts of the stars.'),
      s('Fill and rank', 'Load texts and pictures from the cache, sort, show.'),
    ],
    tryIt: ['Pull, with everybody following 300 people: look at the reads for one feed.', 'Push: reading is cheap. Now let the star post.', 'Hybrid: the star’s post costs one write.', 'Move the “star” limit up and down and find the cheapest point.'],
    terms: [s('Fan-out', 'One action that causes many.'), s('Timeline cache', 'The prepared list of post IDs for one user.'), s('Hybrid', 'Push for most, pull for the few with giant audiences.')],
    use: ['Social feeds, activity streams.', 'Notification lists, “new videos from your channels”.'],
    watch: ['Deleted posts and blocked people: check again when showing the feed.', 'Paging by position goes wrong when new posts arrive. Use a cursor (lesson 13).', 'The author expects their own post at once. Add it directly.'],
    code: { title: 'Hybrid feed with Redis', lang: 'js', src: `async function publish(post) {
  await db.posts.insert(post);
  if (await followerCount(post.authorId) > 100_000) return;  // star: pull later
  for await (const ids of activeFollowers(post.authorId, { batch: 1000 })) {
    const pipe = redis.multi();
    for (const id of ids) {
      pipe.zAdd('feed:' + id, { score: post.createdAt, value: post.id });
      pipe.zRemRangeByRank('feed:' + id, 0, -501);           // keep the newest 500
    }
    await pipe.exec();
  }
}

async function readFeed(userId) {
  const mine  = await redis.zRange('feed:' + userId, 0, 49, { REV: true });
  const stars = await latestPostsOf(await starsFollowedBy(userId), 50);
  return hydrate(mergeByTime(mine, stars).slice(0, 50));     // IDs → content
}` },
    real: 'Twitter engineers described this hybrid in talks: home timelines are prepared in Redis for most users, while accounts with very many followers are merged in at reading time.',
    quiz: { q: 'Why do big social networks not simply push every post to all followers?', options: ['It is against the law', 'One post by a star would cause millions of writes', 'Reading would be slower', 'Followers would get it twice'], answer: 1, why: 'A few accounts have enormous audiences. Pulling their posts when someone opens the feed is much cheaper.' },
  },
  {
    id: 'job-scheduler', n: 81, cat: 'architecture', icon: '⏲️', title: 'Scheduling jobs across machines',
    tagline: 'Cron for a fleet: on time, not twice, and not forgotten.',
    problem: "The invoice job runs by cron on one server. The server dies on the 31st, and no invoices go out. So you run cron on two servers, and every customer gets two.",
    idea: [
      "Separate **when** from **what**. A **scheduler** only notices “this job is due” and puts it into a queue. **Workers** do the work. The jobs live in a **database**, not in the memory of one server, so nothing is forgotten after a crash.",
      "Several schedulers may run for safety, but each job must be picked up **once**. Let them **claim** jobs in the database: `SELECT … FOR UPDATE SKIP LOCKED` gives every scheduler different rows. A claim is a **lease** with a time limit. If the worker dies, the job becomes free again. That means a job **can run twice**, so it must be idempotent, for example with a key such as `invoice:customer-42:2026-03`.",
      "For millions of timers, do not scan everything. Keep them **sorted by time** (an index, or a sorted set in Redis) and look only at the front. Very large systems use a **timing wheel**: buckets, like the seconds on a clock. When many steps depend on each other, use a **workflow engine** (Airflow for data pipelines, Temporal or Step Functions for business processes), which remembers each finished step.",
    ],
    steps: [
      s('Store the job', 'What, when, how often, the next run.'),
      s('Claim what is due', 'Atomically, with a lease.'),
      s('Do it', 'Idempotent, with heartbeats if it takes long.'),
      s('Finish', 'Calculate the next run, or retry later with a pause.'),
    ],
    tryIt: ['One scheduler: kill it and see the jobs being missed.', 'Two schedulers without claiming: every job runs twice.', 'Turn on claiming and kill one: the other takes over, each job once.', 'Kill a worker in the middle: after the lease ends the job runs again.'],
    terms: [s('Lease', 'A claim that ends by itself.'), s('Misfire', 'A run that was missed because nobody was there.'), s('DAG', 'A graph of steps without circles. The form of a workflow.')],
    use: ['Invoices, reports, reminders, clean-up.', 'Delayed actions: “cancel if not paid in 30 minutes”.', 'Data pipelines.'],
    watch: ['Time zones: at the change to summer time 02:30 may not exist, or happen twice. Store UTC and the user’s time zone.', 'If everything is planned for midnight, midnight is your peak. Spread it out.', 'Raise an alert when a job did **not** run. Silence is the most common failure.'],
    code: { title: 'Claiming due jobs with PostgreSQL', lang: 'sql', src: `CREATE INDEX ON jobs (run_at) WHERE status IN ('waiting', 'running');

-- Any number of workers may run this at the same time
UPDATE jobs SET status = 'running',
                lease_until = now() + interval '60 seconds',
                attempts = attempts + 1
WHERE id IN (
  SELECT id FROM jobs
  WHERE run_at <= now()
    AND (status = 'waiting' OR (status = 'running' AND lease_until < now()))
  ORDER BY run_at
  LIMIT 20
  FOR UPDATE SKIP LOCKED            -- others skip these rows
)
RETURNING *;

-- Finished: plan the next run, only if the job is still mine
UPDATE jobs SET status = 'waiting', run_at = next_run, attempts = 0
WHERE id = $1 AND attempts = $2;` },
    real: 'Google’s SRE book has a chapter on a distributed cron service, which uses Paxos to agree on which runs were started. Airflow was created at Airbnb.',
    quiz: { q: 'A worker finishes sending invoices but crashes before marking the job as done. What protects your customers?', options: ['A longer lease', 'An idempotent job that recognises invoices already sent', 'A second scheduler', 'A faster database'], answer: 1, why: 'The lease ends and the job runs again. That is correct behaviour. The job itself must notice what has already been done.' },
  },
];
