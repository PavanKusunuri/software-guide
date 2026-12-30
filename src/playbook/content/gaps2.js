/* Lessons 132-137: topics from the reference collections that the second, stricter comparison found
   mentioned in the guide but never taught on a page of their own. Numbers in the text are teaching examples. */
const q = (question, options, answer, why, notes) => ({ q: question, options, answer, why, notes });

export const GAPS2 = [
  {
    id: 'latency-throughput', n: 132, cat: 'scale', icon: '⏱️', title: 'Performance, scalability, latency & throughput',
    tagline: 'Four words that are often mixed up, and one formula that links them.',
    problem: 'A team says “the system is slow, add servers”. After adding three servers each request still takes 800 ms. They scaled something that was never short of capacity.',
    idea: [
      '**Latency** is how long one request takes. **Throughput** is how many requests finish per second. A lorry full of disks has huge throughput and terrible latency.',
      'A **performance** problem means the system is slow even for **one** user. A **scalability** problem means it is fast for one user and slow when many arrive. More machines help the second and hardly ever the first.',
      '**Little’s law** links them: requests in progress = arrival rate × time each one takes. At 1,000 requests per second and 200 ms each, 200 are in progress. If only 100 can be handled at a time, a queue grows without end.',
    ],
    steps: [
      { t: 'Measure one request', d: 'Alone, without load: where does the time go?' },
      { t: 'Fix the slow part', d: 'Query, algorithm, round trips, payload.' },
      { t: 'Measure under load', d: 'Raise the rate and watch p50 and p99.' },
      { t: 'Add capacity', d: 'Only for the part that is full.' },
    ],
    tryIt: [
      'Raise the arrival rate slowly: latency barely moves, then suddenly explodes.',
      'Add workers: the breaking point moves to the right.',
      'Make each request take longer: the capacity drops although nothing else changed.',
      'Compare 70% and 95% busy.',
    ],
    terms: [
      { t: 'Capacity', d: 'Workers divided by the time per request: the most requests per second possible.' },
      { t: 'Utilisation', d: 'How busy the workers are, as a share of capacity.' },
      { t: 'Little’s law', d: 'In progress = rate × time. True for any stable system.' },
    ],
    use: ['Every design discussion about speed or growth.', 'Sizing thread pools and connection pools.'],
    watch: [
      'Averages hide the slow requests. Report percentiles.',
      'Near full capacity, waiting time grows very fast. Plan to run around 60–70%.',
      'Batching raises throughput and often raises latency too. Say which one you are buying.',
    ],
    code: { title: 'Little’s law for a connection pool', lang: 'js', src: `const requestsPerSecond = 500;
const secondsPerQuery = 0.04;           // 40 ms holding a connection

const inUse = requestsPerSecond * secondsPerQuery;   // 20 on average
const poolSize = Math.ceil(inUse / 0.7);             // 29: room for bursts

// If queries slow down to 400 ms, 200 connections are needed
// although the traffic did not change.` },
    real: 'Load tests are usually reported as a curve of latency against throughput. The bend in that curve, not the average, tells you how much the system can take.',
    quiz: q(
      'A page takes 3 seconds even when you are the only visitor. What kind of problem is it?',
      ['Scalability: add servers', 'Performance: find what is slow in one request', 'Availability: add a second region', 'Throughput: add a queue'], 1,
      'With no load there is nothing to share out. More servers would give the same 3 seconds.',
      ['More servers only help when requests have to wait for each other.', '', 'A second region does not make the work of one request smaller.', 'A queue adds waiting; it does not shorten the work.'],
    ),
  },
  {
    id: 'ip-addresses', n: 133, cat: 'architecture', icon: '🏷️', title: 'IP addresses, ports & subnets',
    tagline: 'What the numbers in a network setting mean.',
    problem: 'You create a private network for a new service and are asked for a range such as `10.0.0.0/16`. Two months later it cannot be connected to the office network, because both use the same addresses.',
    idea: [
      'An **IP address** says which machine on the network; a **port** says which program on that machine. **IPv4** has 32 bits (about 4.3 billion addresses, not enough). **IPv6** has 128 bits.',
      '**Private** ranges (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`) are used inside networks and are not reachable from the internet. A **NAT** device lets many private machines share one public address. A **static** address stays; a **dynamic** one is lent for a time (DHCP).',
      'In `10.0.1.0/24` the `/24` says that the first 24 bits are the network. The other 8 bits give 256 addresses. Each step smaller (`/25`, `/26`) halves the size.',
    ],
    steps: [
      { t: 'Choose a big private range', d: 'That no other network of yours uses.' },
      { t: 'Cut it into subnets', d: 'Per zone, public and private.' },
      { t: 'Decide the way out', d: 'NAT or gateway for private machines.' },
      { t: 'Open only needed ports', d: 'Everything else stays closed.' },
    ],
    tryIt: [
      'Move the prefix from /24 to /16 and watch the number of addresses.',
      'Try a range inside 192.168: it is private.',
      'Try an address starting with 8: it is public.',
      'Find the smallest subnet that still holds 500 machines.',
    ],
    terms: [
      { t: 'CIDR', d: 'The notation address/prefix for a range.' },
      { t: 'NAT', d: 'Rewrites private addresses to a public one and remembers the way back.' },
      { t: 'Reverse DNS', d: 'Looking up the name that belongs to an address (PTR record).' },
    ],
    use: ['Setting up cloud networks, containers and firewalls.', 'Explaining why a service cannot be reached.'],
    watch: [
      'Cloud providers keep some addresses of each subnet for themselves (AWS keeps five).',
      'Overlapping ranges cannot be connected without extra translation.',
      'Do not use an IP address to identify a person: many share one, and one person has many.',
    ],
    code: { title: 'How many addresses, and is it private?', lang: 'js', src: `const size = (prefix) => 2 ** (32 - prefix);   // IPv4
size(24);  // 256
size(16);  // 65536

const isPrivate = (ip) => {
  const [a, b] = ip.split('.').map(Number);
  return a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168);
};` },
    real: 'Every cloud network (VPC) starts with this choice, and it is hard to change later. Mobile providers put very many phones behind one public address.',
    quiz: q(
      'How many addresses does a /26 IPv4 subnet contain?',
      ['26', '32', '64', '128'], 2,
      '32 − 26 = 6 bits are left, and 2⁶ = 64. A cloud provider reserves a few of them.',
      ['26 is the number of network bits, not of addresses.', '32 is a /27.', '', '128 is a /25.'],
    ),
  },
  {
    id: 'containers-vms', n: 134, cat: 'architecture', icon: '📦', title: 'Virtual machines, containers & functions',
    tagline: 'How much of the computer each one brings with it.',
    problem: 'Twelve small services each have their own virtual machine. Each machine runs a full operating system, takes a minute to start and is 90% idle.',
    idea: [
      'A **virtual machine** imitates a whole computer. A **hypervisor** shares the real hardware and each VM runs its own operating system: strong separation, gigabytes of overhead.',
      'A **container** is a normal process with its own view of files, network and process list (Linux namespaces) and limits on CPU and memory (cgroups). It **shares the kernel** of the host: megabytes of overhead, starts in a second.',
      'A **function** (serverless) goes further: you give code and the platform starts it when a request comes and bills the time used. Providers often run your container or function **inside a small VM**, to keep customers apart.',
    ],
    steps: [
      { t: 'Pack', d: 'An image with code and libraries, the same everywhere.' },
      { t: 'Run', d: 'On a VM you manage, or on a managed platform.' },
      { t: 'Limit', d: 'Give each one CPU and memory limits.' },
      { t: 'Orchestrate', d: 'Something restarts and places them (Kubernetes).' },
    ],
    tryIt: [
      'Fill a host with virtual machines and note how many fit.',
      'Switch to containers: many more fit.',
      'Make the application bigger: the advantage shrinks.',
      'Compare the start times and what each shares.',
    ],
    terms: [
      { t: 'Image', d: 'A read-only package from which containers start.' },
      { t: 'Hypervisor', d: 'Software that runs several virtual machines on one computer.' },
      { t: 'Cold start', d: 'The delay while a new instance is started.' },
    ],
    use: ['Containers: most services today.', 'VMs: other operating systems, strong isolation, special kernels.', 'Functions: uneven or rare work.'],
    watch: [
      'Containers are not a security wall like a VM: a kernel bug affects all of them.',
      'Data inside a container is lost when it is replaced.',
      'Without memory limits one container can starve the others.',
    ],
    code: { title: 'A small container image', lang: 'dockerfile', src: `FROM node:22-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
# do not run as root
USER node
CMD ["node", "server.js"]` },
    real: 'AWS Lambda and Fargate run customer code in Firecracker micro VMs, which start in a fraction of a second. Most Kubernetes clusters themselves run on virtual machines.',
    quiz: q(
      'What do containers on one host share that virtual machines do not?',
      ['The application code', 'The operating system kernel', 'The database', 'The IP address, always'], 1,
      'That is why they are light and start quickly, and why their separation is weaker.',
      ['Each container has its own files and code.', '', 'A database is a separate thing in both cases.', 'Containers usually get their own address on a virtual network.'],
    ),
  },
  {
    id: 'failure-detection', n: 135, cat: 'reliability', icon: '💓', title: 'Heartbeats & failure detection',
    tagline: 'You cannot know that a machine is dead. You can only stop waiting.',
    problem: 'The primary database did not answer for 5 seconds, so a standby took over. The old primary had only paused for memory clean-up. It came back, and now two machines accept writes.',
    idea: [
      'Each member sends a small **heartbeat** at fixed intervals. Silence for longer than a **timeout** means “suspected dead”.',
      'The timeout is a trade: **short** finds real failures fast and also accuses healthy machines during a pause or network hiccup; **long** is calm and slow. Better detectors adapt to the delays they have seen (phi accrual), or ask other members to check too (SWIM, used in gossip systems).',
      'Because a suspect may still be alive, taking over must be safe: a **majority** decides, and each new leader gets a higher **fencing number**, so writes of the old one are refused.',
    ],
    steps: [
      { t: 'Send', d: 'A heartbeat every few hundred ms or seconds.' },
      { t: 'Suspect', d: 'After several were missed, not one.' },
      { t: 'Confirm', d: 'Others check it, or a majority agrees.' },
      { t: 'Fence', d: 'Shut the old one out before the new one writes.' },
    ],
    tryIt: [
      'Set a timeout just above the interval and watch false alarms.',
      'Raise it until they stop, and read the detection time.',
      'Add more network jitter and tune again.',
      'Add long pauses, as from garbage collection.',
    ],
    terms: [
      { t: 'Heartbeat', d: 'A periodic “I am alive” message.' },
      { t: 'False positive', d: 'A healthy machine declared dead.' },
      { t: 'Split brain', d: 'Two machines both acting as leader.' },
    ],
    use: ['Failover of databases and leaders.', 'Removing instances from load balancers and registries.', 'Online status in chat.'],
    watch: [
      'A heartbeat from a separate thread can continue while the real work is stuck. Check that work gets done.',
      'If all checks run from one place, its network problem looks like everyone else failing.',
      'Removing many “dead” instances at once can overload the rest. Stop at a safe minimum.',
    ],
    code: { title: 'The simplest detector', lang: 'js', src: `const INTERVAL = 1000, TIMEOUT = 5000;
const lastSeen = new Map();

const onHeartbeat = (node) => lastSeen.set(node, Date.now());

setInterval(() => {
  for (const [node, at] of lastSeen)
    if (Date.now() - at > TIMEOUT) suspect(node);   // suspect, do not assume
}, INTERVAL);` },
    real: 'Cassandra uses a phi accrual detector, HashiCorp Consul builds on SWIM-style gossip, and Kubernetes waits for missed node leases before moving pods.',
    quiz: q(
      'What is the main danger of a very short failure timeout?',
      ['Failures are found late', 'Healthy machines that paused briefly are declared dead', 'Heartbeats become larger', 'The network gets faster'], 1,
      'A pause of a few seconds is normal. Acting on it can cause needless failovers, or two leaders.',
      ['A short timeout finds failures early, not late.', '', 'The size of a heartbeat does not depend on the timeout.', 'The timeout has no effect on network speed.'],
    ),
  },
  {
    id: 'materialized-views', n: 136, cat: 'database', icon: '🪟', title: 'Materialised views & precomputed results',
    tagline: 'Do the heavy query once, not for every visitor.',
    problem: 'The dashboard adds up all orders of the month on every page load. With 2 million orders each load takes 6 seconds, and a hundred people open it every morning.',
    idea: [
      'A normal **view** is a saved query: it runs again each time. A **materialised view** saves the **result** as a table, so reading is quick.',
      'The price is that the copy gets **old**. You can refresh it on a schedule, refresh it after changes, or update only the changed rows (**incremental** maintenance), by triggers, a stream job or a database that does it for you.',
      'The same idea appears everywhere: a summary table, a precomputed news feed, a search index, the read side of CQRS. Each is a second shape of the data that is built **from** the source of truth and can be rebuilt.',
    ],
    steps: [
      { t: 'Find the repeated heavy read', d: 'Same question, many times.' },
      { t: 'Decide how old is acceptable', d: 'Seconds, minutes, a day.' },
      { t: 'Build the result', d: 'As a view, a table or a stream job.' },
      { t: 'Keep it current', d: 'And be able to rebuild it from scratch.' },
    ],
    tryIt: [
      'No view: raise the number of readers and watch the rows read.',
      'Refresh on a schedule: the load drops and the answer can be old.',
      'Update on every write: always current, but writes cost more.',
      'Find the mix of reads and writes where each one wins.',
    ],
    terms: [
      { t: 'Staleness', d: 'How old the saved result can be.' },
      { t: 'Incremental refresh', d: 'Applying only the changes, not recalculating everything.' },
      { t: 'Source of truth', d: 'The data the copy can always be rebuilt from.' },
    ],
    use: ['Dashboards and reports.', 'Counts, rankings and feeds read far more often than written.'],
    watch: [
      'A full refresh can be heavy and can block readers; PostgreSQL offers `CONCURRENTLY` for this (it needs a unique index).',
      'Show people how old a figure is.',
      'Never write to the copy by hand: the next refresh overwrites it.',
    ],
    code: { title: 'In PostgreSQL', lang: 'sql', src: `CREATE MATERIALIZED VIEW daily_sales AS
SELECT created_at::date AS day, sum(total) AS total, count(*) AS orders
FROM orders GROUP BY 1;

CREATE UNIQUE INDEX ON daily_sales (day);

-- readers keep seeing the old rows while the new ones are built
REFRESH MATERIALIZED VIEW CONCURRENTLY daily_sales;` },
    real: 'Data warehouses such as BigQuery and Snowflake offer materialised views that are maintained for you, and stream processors keep such tables up to date within seconds.',
    quiz: q(
      'A report may be up to one hour old and is opened 10,000 times a day. What fits best?',
      ['Run the full query each time', 'A materialised view refreshed every hour', 'Keep the result only in each browser', 'Update it inside every order transaction'], 1,
      'One heavy run per hour replaces thousands, and the age is within what is allowed.',
      ['That repeats a heavy query 10,000 times.', '', 'Each new visitor would still have to calculate it.', 'It slows every order for a freshness nobody asked for.'],
    ),
  },
  {
    id: 'distributed-training', n: 137, cat: 'architecture', icon: '🏋️', title: 'Training on many machines',
    tagline: 'Split the data, or split the model, and then pay for talking.',
    problem: 'One training run would take three weeks on a single GPU. Eight GPUs make it faster, but only five times, and the large model does not even fit on one of them.',
    idea: [
      '**Data parallelism**: every GPU holds the whole model and works on a different part of the batch. After each step they average their gradients, so all copies stay equal.',
      '**Model parallelism**: the model does not fit on one GPU, so it is split: by layers (**pipeline**), or inside a layer (**tensor**). Large training combines both kinds.',
      'The more machines, the more of each step is spent **communicating**. A fast network, larger batches and combining gradients during compute keep it small; a slow machine holds everyone back.',
    ],
    steps: [
      { t: 'Load', d: 'Feed data fast enough that GPUs do not wait.' },
      { t: 'Compute', d: 'Each GPU on its share.' },
      { t: 'Synchronise', d: 'All-reduce the gradients.' },
      { t: 'Checkpoint', d: 'Save often enough to survive failures.' },
    ],
    tryIt: [
      'Add GPUs: the time per step falls, but less each time.',
      'Make communication slower and find where more GPUs stop helping.',
      'Raise the compute per batch: communication matters less.',
      'Read the efficiency figure, not only the speed.',
    ],
    terms: [
      { t: 'All-reduce', d: 'Add up values from all machines and give everyone the result.' },
      { t: 'Parameter server', d: 'An older design: central machines hold the weights.' },
      { t: 'Efficiency', d: 'Speed-up divided by the number of machines.' },
    ],
    use: ['Models or data too large for one machine.'],
    watch: [
      'Try one machine with mixed precision first: simpler and often enough.',
      'With many machines a failure during a long run is normal; checkpoints are required.',
      'A bigger total batch changes training behaviour; the learning rate usually has to change too.',
    ],
    code: { title: 'Data parallelism in PyTorch', lang: 'python', src: `import os, torch
import torch.distributed as dist
from torch.nn.parallel import DistributedDataParallel as DDP

dist.init_process_group("nccl")          # one process per GPU (torchrun)
rank = int(os.environ["LOCAL_RANK"])
torch.cuda.set_device(rank)
model = DDP(model.to(rank), device_ids=[rank])

for batch in loader:                      # a DistributedSampler gives each
    loss = model(batch).loss              # GPU its own part
    loss.backward()                       # gradients are averaged here
    opt.step(); opt.zero_grad()` },
    real: 'Frameworks such as PyTorch DDP and FSDP, DeepSpeed and Megatron implement these splits. Recommendation models with enormous tables still often use parameter servers.',
    quiz: q(
      'The model is too large to fit on one GPU. Which split is needed?',
      ['Data parallelism only', 'Model parallelism', 'A bigger batch', 'More data loaders'], 1,
      'With data parallelism every GPU still holds the whole model.',
      ['Each GPU would still need the full model.', '', 'A larger batch needs even more memory.', 'Loading faster does not reduce the model’s size.'],
    ),
  },
];
