/* Real-time questions, fourth batch: AWS. */
export const AWS4 = [
  {
    id: 's3-access-denied', icon: '🪣', short: 'S3 says “Access Denied”',
    q: 'Your service gets “AccessDenied” when it reads a file from S3. The IAM policy allows s3:GetObject. Where do you look next?',
    testing: 'Whether you know that **several policies decide together**, and that you search in an order instead of adding a star.',
    say: "The IAM policy is only one of several things that must agree. First I check who I am, with `aws sts get-caller-identity`, because very often the service runs with a different role than I think. Then the resource: GetObject needs the ARN with `/*` at the end, while ListBucket needs the bucket itself. Next, the bucket policy, where an explicit deny always wins. If the file is encrypted with a KMS key, I also need `kms:Decrypt`. For another account, both sides have to allow it. And one trap: if the file does not exist and I may not list the bucket, S3 also says 403 instead of 404. So I check whether the key is spelled correctly.",
    plain: 'To enter an office, you need a company card, the floor must allow your card, and the cupboard has its own key. One “no” is enough. And if you ask for a folder that does not exist, the guard only says “not allowed”, so as not to reveal what is there.',
    deep: [
      { t: 'The rule of evaluation', d: 'An explicit **Deny** anywhere: denied. Otherwise at least one Allow is needed. No Allow: also denied. In the same account, IAM policy *or* bucket policy is enough. Across accounts, you need both.' },
      { t: 'Bucket ARN or object ARN', d: '`arn:aws:s3:::my-bucket` for `s3:ListBucket`, `arn:aws:s3:::my-bucket/*` for `s3:GetObject`. This is the most common mistake.' },
      { t: 'The hidden parties', d: 'KMS key policy, service control policies of the organisation, permission boundaries, the policy of a VPC endpoint, and Block Public Access for public files.' },
      { t: 'Read the message', d: 'Newer error messages often say which kind of policy refused, for example “with an explicit deny in a resource-based policy”. CloudTrail data events show the details, if they are turned on.' },
    ],
    code: { title: 'Check in this order', lang: 'bash', src: `# 1. Who am I really? Run it inside the container or function
aws sts get-caller-identity

# 2. Does the object exist, and how is it encrypted?
aws s3api head-object --bucket my-bucket --key reports/2026/may.pdf

# 3. What does the bucket itself say?
aws s3api get-bucket-policy --bucket my-bucket --query Policy --output text

# 4. Ask IAM without touching the file
aws iam simulate-principal-policy \\
  --policy-source-arn arn:aws:iam::111122223333:role/report-service \\
  --action-names s3:GetObject \\
  --resource-arns arn:aws:s3:::my-bucket/reports/2026/may.pdf` },
    weak: '“I give the role s3:* on everything.” If a KMS key or an explicit deny is the reason, it does not even help. And if it helps, you have opened every bucket.',
    strong: 'You first check the **identity**, then go through the layers, and know the 403 that is really a 404.',
    follow: [
      { q: 'It works on your laptop, but not in the container. Why?', a: 'The laptop uses my user, the container uses its role. In ECS I also check that the permission is on the *task role*. The *execution role* is only for starting: pulling the image, writing logs and reading secrets.' },
      { q: 'How do you let users download a private file?', a: 'My server checks the permission and creates a presigned URL that is valid for a few minutes. The download then goes directly to S3. For many files or global users I use CloudFront with signed cookies.' },
    ],
  },
  {
    id: 'private-subnet-no-internet', icon: '🚪', short: 'The server cannot reach the internet',
    q: 'You moved your servers into a private subnet. Now they cannot call the payment provider, and pulling images fails. Explain what is missing.',
    testing: 'Whether you can follow **a packet through a VPC**, step by step, both out and back.',
    say: "A private subnet has no route to the internet gateway. That is its purpose: nobody can reach the servers from outside. For outgoing traffic they need a NAT gateway. It sits in a public subnet, and the route table of the private subnet sends `0.0.0.0/0` to it. So I check in order: is there a NAT gateway, is it really in a *public* subnet, does the private route table point to it, and do the security groups allow outgoing traffic? For AWS services such as S3 or ECR, I prefer VPC endpoints. Then the traffic stays inside AWS and I do not pay NAT charges for it. And the payment provider may have to allow the fixed IP address of my NAT gateway.",
    plain: 'Your office has no door to the street, only a reception. Staff can send letters out through reception, and replies come back the same way. But nobody from the street can walk in. The NAT gateway is the reception, and it must itself have a door to the street.',
    deep: [
      { t: 'What makes a subnet public', d: 'Only the route table: `0.0.0.0/0` goes to an **internet gateway**. The name “public-subnet” means nothing.' },
      { t: 'The classic mistake', d: 'The NAT gateway was created in the private subnet. Then it cannot get out itself.' },
      { t: 'Security group or network ACL', d: 'Security groups remember connections, so the answer comes back automatically. Network ACLs do not: you must allow the return traffic on the high ports yourself.' },
      { t: 'Timeout or refused', d: 'A **timeout** means the packet disappears on the way: route, security group or ACL. **Connection refused** means you arrived and nothing is listening. So the network is fine.' },
      { t: 'One per zone', d: 'A single NAT gateway is a single point of failure and causes charges between zones. For production, use one in each availability zone, or a regional NAT gateway.' },
    ],
    flow: ['Server in private subnet', 'Route table: 0.0.0.0/0 → NAT', 'NAT in public subnet', 'Internet gateway', 'Payment provider'],
    table: { head: ['Destination', 'Way', 'Cost'], rows: [
      ['S3, DynamoDB', 'Gateway endpoint', 'Free'],
      ['ECR, Secrets Manager, SQS…', 'Interface endpoint', 'Per hour and GB, less per GB than NAT'],
      ['Anything on the internet', 'NAT gateway', 'Per hour and GB'],
    ] },
    weak: '“I give the servers a public IP.” Without a route to the internet gateway this changes nothing. And with one, you have put them back on the internet.',
    strong: 'You follow the packet **hop by hop**, and use timeout versus refused as a clue.',
    follow: [
      { q: 'How do you get into a private server to look at it?', a: 'With SSM Session Manager. It needs no open port, no public IP and no SSH keys, and access is controlled through IAM and logged. The old way is a bastion host, which I would have to maintain and protect.' },
      { q: 'Which tool shows where the packet stops?', a: 'VPC Reachability Analyzer checks the configured path and names the blocking part. VPC Flow Logs show ACCEPT or REJECT for real traffic.' },
    ],
  },
  {
    id: 'aws-bill-doubled', icon: '🧾', short: 'The AWS bill doubled overnight',
    q: 'Your manager sends you the AWS bill: twice as high as last month, but traffic is the same. How do you proceed?',
    testing: 'Whether you look at **cost like a production incident**: with data, not by switching off random servers.',
    say: "First I rule out an attack, because stolen keys are often used to start large machines in regions we never use. Then I open Cost Explorer, by day, grouped by service and then by usage type. The day of the jump tells me what to look for in deployments and changes. The usual suspects are not the servers, but the quiet things: data through the NAT gateway, CloudWatch Logs after somebody turned on debug logging, traffic between zones, forgotten snapshots or a test environment. I fix the largest item first. Then I make sure that we notice it earlier: budgets, anomaly detection and tags, so that every cost has an owner.",
    plain: 'The water bill has doubled. You do not start by showering less. You look at the meter while everything is turned off. If it still moves, there is a leak, and it is usually behind a wall and not at the tap.',
    deep: [
      { t: 'Break-in first', d: 'Unknown regions, large GPU machines, new users or access keys. If so, it is a security incident: disable the keys and contact AWS support.' },
      { t: 'NAT gateway', d: 'You pay per hour and per gigabyte. A service that reads terabytes from S3 through NAT pays for nothing. A gateway endpoint for S3 is free.' },
      { t: 'CloudWatch Logs', d: 'You mostly pay for **writing**. One debug line in a busy loop can cost more than the server. Set a log level and an expiry, because the default is “keep for ever”.' },
      { t: 'Loops', d: 'A Lambda writes to the bucket that starts it. Or a message fails for ever because there is no dead-letter queue.' },
      { t: 'Only then discounts', d: 'Remove waste, choose the right size, and *then* buy Savings Plans. Otherwise you commit to paying for waste for one to three years.' },
    ],
    code: { title: 'Which service jumped, and on which day?', lang: 'bash', src: `# Cost per day and service (each request to this API costs one cent)
aws ce get-cost-and-usage \\
  --time-period Start=2026-05-01,End=2026-06-01 \\
  --granularity DAILY --metrics UnblendedCost \\
  --group-by Type=DIMENSION,Key=SERVICE

# Then go deeper into one service: which kind of usage?
aws ce get-cost-and-usage \\
  --time-period Start=2026-05-01,End=2026-06-01 \\
  --granularity DAILY --metrics UnblendedCost \\
  --filter '{"Dimensions":{"Key":"SERVICE","Values":["AmazonCloudWatch"]}}' \\
  --group-by Type=DIMENSION,Key=USAGE_TYPE

# Log groups that are kept for ever
aws logs describe-log-groups \\
  --query 'logGroups[?!retentionInDays].[logGroupName,storedBytes]' --output table` },
    weak: '“We buy reserved instances.” That is a discount on a problem you have not understood yet.',
    strong: 'Check for abuse, **find the day and the usage type**, fix the biggest item, then alert on it.',
    follow: [
      { q: 'Does an AWS budget stop the spending?', a: 'By default it only sends a message, and cost data is hours old. You can attach actions, such as stopping certain instances. For Lambda I set a concurrency limit, and for APIs a rate limit, because these work immediately.' },
      { q: 'How do you get developers interested in costs?', a: 'I show costs per team or feature, and as a price per order or active user. “Search costs 0.4 cents per request” leads to better decisions than one large number at the end of the month.' },
    ],
  },
  {
    id: 'lambda-kills-database', icon: '🐜', short: 'Lambda scales, the database dies',
    q: 'You moved an API to Lambda. During a campaign, PostgreSQL reports “too many connections”. The functions themselves are healthy. What happened?',
    testing: 'Whether you see that a system is only as strong as the part that **does not scale by itself**.',
    say: "One Lambda environment handles one request at a time by default. So 800 requests at once mean 800 environments, and each opens at least one connection. PostgreSQL allows perhaps 200, as every connection is a separate process with its own memory. So Lambda scaled perfectly and thereby overwhelmed the database. As first aid, I set reserved concurrency, so that only as many functions run as the database can take. The proper solution is a connection pooler such as RDS Proxy: many functions share a few real connections. In the code, I create the connection outside the handler and set the pool size to one. And writes that may wait go through SQS.",
    plain: 'A call centre can hire 800 people in one second. But there is only one archive, with ten chairs. More people do not help; they block the door. You need someone at the entrance who collects the questions and goes in with them.',
    deep: [
      { t: 'Why normal pools do not help', d: 'A pool shares connections **within** one process. 800 environments are 800 separate pools.' },
      { t: 'Outside the handler', d: 'What you create outside is reused by the next request in the same environment. If you connect inside the handler, every request pays for a new connection.' },
      { t: 'RDS Proxy', d: 'It keeps a few connections open and hands them out per transaction. Session features such as `SET` or some prepared statements “pin” a connection to one client, and then the advantage is gone.' },
      { t: 'Limits that protect', d: 'Reserved concurrency is a guarantee *and* an upper limit. Above it, callers get a 429. That is better than a database that fails for everybody.' },
      { t: 'Ask the basic question', d: 'If a relational database with constant traffic is behind it, a few containers with a normal pool may be simpler and cheaper.' },
    ],
    code: { title: 'One connection per environment, reused', lang: 'js', src: `import pg from 'pg';

// Outside the handler: lives as long as the environment
const pool = new pg.Pool({
  host: process.env.DB_PROXY_HOST,     // RDS Proxy, not the database itself
  max: 1,                              // one request at a time needs only one
  idleTimeoutMillis: 60_000,
  connectionTimeoutMillis: 3_000,      // fail early instead of waiting for 30 s
});

export const handler = async (event) => {
  const { rows } = await pool.query(
    'SELECT id, name, price FROM products WHERE id = $1', [event.pathParameters.id]);
  return rows.length
    ? { statusCode: 200, body: JSON.stringify(rows[0]) }
    : { statusCode: 404, body: '{"error":"not found"}' };
};` },
    weak: '“I raise max_connections to 5,000.” Every connection uses memory. The database then dies a little later, and more thoroughly.',
    strong: 'You calculate: **concurrent requests × connections**. And you protect the weakest part with a limit.',
    follow: [
      { q: 'Would DynamoDB have the same problem?', a: 'No, it is used over HTTP and has no connections to run out of. It has other limits: throughput per partition, and queries must be known in advance. I would not change databases only because of connections.' },
      { q: 'How many concurrent executions do you expect at 200 requests per second?', a: 'Requests per second times duration. At 100 ms that is 20. If the database slows down and each takes 3 seconds, it is 600. So the slowdown itself multiplies the connections, and that is why it collapses so suddenly.' },
    ],
  },
  {
    id: 'lambda-cold-start', icon: '🥶', short: 'The first request takes 4 seconds',
    q: 'Most requests to your Lambda take 80 ms, but some take 4 seconds. How do you find out why, and what do you do about it?',
    testing: 'Whether you measure **what makes the start slow**, before you pay for warm functions.',
    say: "That sounds like cold starts. If no free environment exists, Lambda creates one, downloads my code, starts the runtime and runs everything outside the handler. In the logs, the REPORT line then shows an `Init Duration`. So I check whether the slow requests have one. Then I look at what takes so long: usually a large package or an SDK that is loaded completely. I bundle the code with esbuild, load only what I need, and give it more memory, since CPU grows with it. If it is still too slow for users, I use provisioned concurrency for a fixed number of warm environments. For a job in the background, I do nothing: nobody notices 4 seconds there.",
    plain: 'In the morning, the first customer in a café waits until the machine is warm. The next ones get coffee at once. If ten people arrive together, more machines have to be started, and each is cold at first. So: a smaller machine that heats faster, or one that is kept warm.',
    deep: [
      { t: 'When it happens', d: 'After a quiet time, after each deployment, **and when traffic grows**, since each additional parallel request needs another environment. A “ping every 5 minutes” keeps only one warm.' },
      { t: 'What you can influence', d: 'Package size, number of imports, connections made during the start, and memory. The rest belongs to AWS and is mostly short.' },
      { t: 'More memory can be cheaper', d: 'CPU grows with memory. At 1,769 MB you have one full vCPU. If the function finishes twice as fast with twice the memory, the price is the same.' },
      { t: 'The paid way', d: '**Provisioned concurrency** keeps N environments ready, which you pay for by the hour. **SnapStart** restores a saved state and is available for Java, Python and .NET, but not for Node.' },
    ],
    code: { title: 'How many requests were cold, and how slow?', lang: 'sql', src: `# CloudWatch Logs Insights, on the log group of the function
filter @type = "REPORT"
| stats count(*) as requests,
        count(@initDuration) as cold,
        avg(@initDuration) as avg_init_ms,
        max(@initDuration) as max_init_ms,
        pct(@duration, 99) as p99_ms
  by bin(1h)` },
    weak: '“I ping the function every 5 minutes.” That keeps one environment warm. The second user at the same time still waits.',
    strong: 'You prove it with **Init Duration**, make the start smaller first, and ask whether anybody notices it at all.',
    follow: [
      { q: 'There is no Init Duration, and it is still slow. What now?', a: 'Then it is not a cold start. I look at a trace: often it is a new database connection, a slow query or a retry inside the AWS SDK. Too little memory, and therefore little CPU, also looks like this.' },
      { q: 'Does putting the function into a VPC make the start slow?', a: 'That was true until 2019, with many seconds. Since then the network connection is prepared when the function is created, so the difference is now small. Old blog posts still claim the opposite.' },
    ],
  },
  {
    id: 'sqs-processed-twice', icon: '📬', short: 'A queue message is processed twice',
    q: 'Your worker reads orders from SQS. Some orders are processed twice, and one faulty message comes back again and again. Explain both.',
    testing: 'Whether you know the **visibility timeout**, and that “at least once” is a promise your code has to deal with.',
    say: "SQS does not delete a message when I read it. It only hides it for a while, 30 seconds by default. If I am finished, I delete it. If my work takes 45 seconds, the message becomes visible again after 30, and a second worker takes it. So the timeout must be clearly longer than the work, or I extend it while working. But a standard queue can deliver twice even then, so the processing has to be safe to repeat: I store the order ID with a unique constraint. The faulty message is a different problem: it fails, is never deleted, and returns for ever. For this I set up a dead-letter queue. After, say, five attempts it goes there, and an alert tells me.",
    plain: 'You take a form from the tray, and a cover is put over its place for 30 minutes. If you are not back by then, the cover comes off and a colleague starts on the same form. And a form that nobody can read should go to the boss after five attempts, not back in the tray.',
    deep: [
      { t: 'Visibility timeout', d: 'For Lambda, AWS recommends at least **six times** the function’s timeout. For your own workers: extend it regularly with `ChangeMessageVisibility` as long as the work is running.' },
      { t: 'The batch trap', d: 'Lambda gets up to 10 messages at once. If number 7 fails and you throw an error, all 10 come back. With `ReportBatchItemFailures` you return only the failed ones.' },
      { t: 'FIFO is not magic', d: 'A FIFO queue removes duplicates when *sending*, within 5 minutes, and keeps the order per group. If your worker crashes after the work and before deleting, the message still comes again.' },
      { t: 'Using the dead-letter queue', d: 'Set an alert at more than zero messages, keep them for up to 14 days, and after the fix move them back with “redrive”. Without an alert, it is only a quieter way of losing data.' },
    ],
    code: { title: 'Lambda: only the failed ones come back', lang: 'js', src: `export const handler = async (event) => {
  const batchItemFailures = [];
  for (const record of event.Records) {
    try {
      const order = JSON.parse(record.body);
      await db.transaction(async (tx) => {
        const { rowCount } = await tx.query(
          'INSERT INTO processed_orders (order_id) VALUES ($1) ON CONFLICT DO NOTHING', [order.id]);
        if (rowCount === 0) return;          // already done: just delete the message
        await reserveStock(tx, order);       // same transaction: both or nothing
      });
    } catch (err) {
      console.error('order failed', record.messageId, err);
      batchItemFailures.push({ itemIdentifier: record.messageId });
    }
  }
  return { batchItemFailures };              // needs ReportBatchItemFailures on the trigger
};` },
    weak: '“I use a FIFO queue, then everything runs exactly once.” That is true for sending, not for a worker that crashes in the middle.',
    strong: 'Timeout, **safe to repeat**, dead-letter queue with an alert, and the batch trap.',
    follow: [
      { q: 'The queue has 2 million messages waiting. What do you do?', a: 'I look at the age of the oldest message and at why it is growing: too few workers, or each is slow? More workers help only if the database behind them can take it. If the messages are only useful when fresh, I may drop the old ones, after asking the business.' },
      { q: 'SQS, SNS or EventBridge?', a: 'SQS: one receiver works through tasks at its own speed. SNS: one message goes to many receivers immediately. EventBridge: many kinds of events, sent on by rules. Often you combine them, for example SNS with one SQS queue per receiver, so that no one loses anything.' },
    ],
  },
  {
    id: 'ecs-tasks-restarting', icon: '🔁', short: 'ECS tasks start and stop in a loop',
    q: 'After a deployment, your ECS tasks start, run for about a minute and are stopped again, over and over. The container works locally. How do you search?',
    testing: 'Whether you read **why the task was stopped** before you change anything.',
    say: "ECS tells me the reason, so I read that first: the *stopped reason* and the exit code of the task. If it says the health check of the load balancer failed, the container is running but does not answer as expected. Then I check the port, the path, the security group and whether the app listens on `0.0.0.0` and not on localhost. If it simply starts slowly, I set a grace period. Exit code 137 usually means that memory ran out. Exit code 1 means my program ended, so I look at the logs, often a missing environment variable. If the task never even started, it is often the execution role: it may not pull the image or read a secret.",
    plain: 'A new employee is sent home every morning. You can guess, or read the note at reception: “did not answer the phone”, “fell ill”, or “had no key to get in”. Each needs a different solution.',
    deep: [
      { t: 'Health check failed', d: 'The load balancer expects a 200 on `/health` within a few seconds. A redirect to the login, a wrong port or a slow start is enough to fail.' },
      { t: 'Two roles', d: 'The **execution role** is used by ECS for starting: image, logs, secrets. The **task role** is used by your code for S3, SQS and so on. Mixing them up is common.' },
      { t: 'No network, no image', d: '`CannotPullContainerError` in a private subnet: there is no NAT gateway or endpoint to ECR and S3.' },
      { t: 'Built on a Mac', d: '`exec format error` means that the image is for ARM and the task runs on x86, or the other way round. Build with `--platform linux/amd64` or choose Graviton.' },
      { t: 'Stop the loop', d: 'Turn on the **deployment circuit breaker** with rollback. Then ECS returns to the last working version by itself.' },
    ],
    code: { title: 'Read the reason', lang: 'bash', src: `# The latest events of the service, in plain text
aws ecs describe-services --cluster prod --services api \\
  --query 'services[0].events[:5].message' --output text

# Why did the last tasks stop? (kept for about an hour)
TASK=$(aws ecs list-tasks --cluster prod --service-name api \\
  --desired-status STOPPED --query 'taskArns[0]' --output text)
aws ecs describe-tasks --cluster prod --tasks "$TASK" \\
  --query 'tasks[0].{reason:stoppedReason,containers:containers[].[name,exitCode,reason]}'

# Roll back automatically when a deployment does not become healthy
aws ecs update-service --cluster prod --service api \\
  --deployment-configuration 'deploymentCircuitBreaker={enable=true,rollback=true}'` },
    weak: '“I start the deployment again.” With the same image and the same settings, you get the same result.',
    strong: 'You start with **stoppedReason and exit code**, and each value leads you to a different place.',
    follow: [
      { q: 'Should /health check the database?', a: 'Not the one for the load balancer. If the database has a short problem, all tasks would be “unhealthy” at once and restarted, and a small problem becomes an outage. I show the database status on a separate page for monitoring.' },
      { q: 'How do you look inside a running task?', a: 'With ECS Exec: `aws ecs execute-command` opens a shell without SSH. It must be enabled for the service, and the task role needs the SSM permissions. I use it to look, and never to repair something by hand.' },
    ],
  },
  {
    id: 'ec2-ecs-eks-lambda', icon: '🧮', short: 'EC2, ECS, EKS or Lambda?',
    q: 'You are starting a new product with a team of five. Where do you run the backend on AWS, and when would you change your mind?',
    testing: 'Whether you decide by **team and traffic**, and count the work of running it, not only the price list.',
    say: "For five people with a normal web API, I would take containers on ECS with Fargate. There are no servers to maintain, a container also runs locally and elsewhere, and there is little to learn. I use Lambda beside it for things that happen from time to time: a file arrives, a nightly job, a webhook. If the traffic is very irregular or tiny, I would start completely with Lambda. I would only take EKS if we already know Kubernetes well or really need its tools, because running it is a job in itself. And EC2 only for special cases, such as GPUs, special software or a large constant load. I change my mind when the bill or a limit gives me a reason, not before.",
    plain: 'You need transport. Lambda is a taxi: pay per trip, perfect now and then, expensive all day. Fargate is a rental car with service included. EC2 is your own car: cheaper if you drive a lot, but you change the tyres. EKS is your own bus company.',
    deep: [
      { t: 'What you maintain', d: 'EC2: operating system, updates, scaling. ECS on Fargate: only your container. Lambda: only your code. EKS: a platform with regular upgrades and many add-ons.' },
      { t: 'Limits of Lambda', d: '15 minutes per call, no permanent WebSocket connection in the function itself, cold starts, and care with relational databases. If you hit these, containers are better.' },
      { t: 'Costs', d: 'Lambda costs nothing without traffic, but with constant load it is often dearer than containers. Fargate costs more per CPU than EC2, but no working time.' },
      { t: 'Staying flexible', d: 'Keep the business logic separate from the handler. Then the same code can run in Lambda and in a container, and changing takes days and not months.' },
    ],
    table: { head: ['', 'Fits when', 'Does not fit when'], rows: [
      ['Lambda', 'Events, irregular traffic, small team', 'Constant high load, long tasks'],
      ['ECS + Fargate', 'Normal web services', 'Special hardware, extreme cost pressure'],
      ['EKS', 'Kubernetes knowledge, many teams', 'Five people without that experience'],
      ['EC2', 'GPU, licences, large constant load', 'Nobody wants to look after servers'],
    ] },
    weak: '“Kubernetes, because it is the standard.” For a team of five, that means one of them works for the cluster and not for the product.',
    strong: 'You make a **clear recommendation**, and name in advance what would change it.',
    follow: [
      { q: 'The company already runs EKS with a platform team. Does your answer change?', a: 'Yes, completely. Then I would use EKS, because the hard part is already done, and we get monitoring, deployment and security from the platform. The best tool is often the one that is already well run.' },
      { q: 'How do you save money on Fargate?', a: 'Choose the right size using real CPU and memory values, use Graviton, run test environments only during working hours, use Fargate Spot for work that may be interrupted, and Savings Plans for the constant part.' },
    ],
  },
  {
    id: 'dynamodb-hot-partition', icon: '🌶️', short: 'DynamoDB throttles, but has free capacity',
    q: 'DynamoDB rejects writes with throttling errors, although the table uses only a quarter of its capacity. How is that possible?',
    testing: 'Whether you understand that the **partition key** spreads the load. It is the most important decision in DynamoDB.',
    say: "The capacity of the table is spread over partitions, and each partition has a hard limit: 1,000 write units and 3,000 read units per second. The partition key decides where an item goes. If my key is the date, all writes today go to one partition. It is at its limit while the others have nothing to do. Even on-demand mode does not remove this limit. I look for the hot key with CloudWatch Contributor Insights. Then I choose a key with many different values, such as the order or customer ID. If one value really is that popular, I add a number from 0 to 9 to the key, spread the writes over ten partitions, and add them up when reading.",
    plain: 'A supermarket has 20 checkouts, but the sign says: “Everyone whose name starts with S, go to checkout 7.” Checkout 7 has a queue to the door, and 19 cashiers are bored. More checkouts do not help. You need a better sign.',
    deep: [
      { t: 'Bad keys', d: 'Date, status, country, `"PRODUCT"`: few values, or everybody uses the same one right now.' },
      { t: 'What AWS does for you', d: 'Adaptive capacity gives busy partitions more and can separate hot items. But a **single item** can never go beyond the limit of one partition.' },
      { t: 'Indexes can be hot too', d: 'If a global secondary index on `status` cannot keep up, writes to the **main table** are slowed down as well. Many people search in the wrong place.' },
      { t: 'Reads are easier', d: 'A popular product that everybody reads belongs in a cache: DAX, Redis or the CDN. Spreading over several keys is mainly for writes.' },
    ],
    code: { title: 'Spread a hot counter over ten keys', lang: 'js', src: `const SHARDS = 10;

// Write: a random shard, so 10 partitions share the load
export const addLike = (postId) => ddb.send(new UpdateCommand({
  TableName: 'counters',
  Key: { pk: \`LIKES#\${postId}#\${Math.floor(Math.random() * SHARDS)}\` },
  UpdateExpression: 'ADD #n :one',
  ExpressionAttributeNames: { '#n': 'count' },
  ExpressionAttributeValues: { ':one': 1 },
}));

// Read: collect all ten and add them up
export async function likes(postId) {
  const Keys = Array.from({ length: SHARDS }, (_, i) => ({ pk: \`LIKES#\${postId}#\${i}\` }));
  const { Responses } = await ddb.send(new BatchGetCommand({ RequestItems: { counters: { Keys } } }));
  return Responses.counters.reduce((sum, r) => sum + r.count, 0);
}` },
    weak: '“I increase the capacity of the table.” You pay more, and the one busy partition is still full.',
    strong: 'You know the **limit per partition**, find the hot key with data, and say what spreading costs when reading.',
    follow: [
      { q: 'Your code ignores something in the BatchGet answer. What?', a: '`UnprocessedKeys`. Under load, DynamoDB may return only part of the items. In production I would request the rest again with a growing delay. Otherwise the number is sometimes too low, and nobody knows why.' },
      { q: 'When would you not use DynamoDB?', a: 'When the questions are not yet known, for example for reports, free searches and many relations. DynamoDB is excellent if I know my access patterns in advance. For a young product that changes every week, PostgreSQL is usually the safer choice.' },
    ],
  },
];
