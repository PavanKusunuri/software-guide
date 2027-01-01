/* Real-time questions, sixth batch: AWS. */
export const AWS6 = [
  {
    id: 'iam-admin-everywhere', icon: '👑', short: 'Everything runs with AdministratorAccess',
    q: 'You take over a project. All services and the pipeline use one role with AdministratorAccess, “because otherwise something did not work”. How do you reduce this without breaking production?',
    testing: 'Whether you can bring in security **step by step with evidence**, instead of with courage.',
    say: "I do not take the rights away on Friday and wait for the complaints. First, I separate: each service gets its own role, still with the wide rights. That changes nothing in operation, but from now on I see who does what. Then I look at what is really used. CloudTrail records the calls, and IAM Access Analyzer can create a suggestion for a policy from them. I add the exact resources, meaning this bucket and not all of them. I try the narrow policy in staging, then in production with one service, starting with the least important. An alarm on “AccessDenied” shows me if something is missing. And I look at a long enough period, since the monthly invoice job runs only on the first.",
    plain: 'Everyone in the building has the master key, even the flower delivery. You do not collect all the keys on one morning. You first give everyone their own, write down for a month which doors they open, and then cut keys that fit exactly those doors.',
    deep: [
      { t: 'Why it matters', d: 'If one service is broken into, the attacker has the rights of its role. With admin rights, a hole in the image service means: all customer data, new users, and servers for mining at your expense.' },
      { t: 'What CloudTrail does not show', d: 'Reading and writing single S3 objects or DynamoDB rows are “data events”, and they are not recorded by default. So the suggestion lacks them, and you have to add them yourself.' },
      { t: 'The dangerous little ones', d: '`iam:PassRole` with `*` lets someone start a server with a stronger role. `iam:CreatePolicyVersion` or `iam:AttachRolePolicy` are practically the same as admin.' },
      { t: 'Limits from above', d: 'A permissions boundary limits what a role can ever get, even if someone attaches a policy that is too wide. This is useful for roles that the pipeline creates.' },
      { t: 'People too', d: 'No permanent IAM users with keys, but a login through IAM Identity Center with rights that expire after a few hours. Admin only on request, with a reason.' },
    ],
    flow: ['One role per service', 'Record what is used', 'Write a narrow policy', 'Staging, then one service', 'Alarm on AccessDenied'],
    code: { title: 'Narrow: these actions, on these resources', lang: 'json', src: `{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "InvoiceFiles",
      "Effect": "Allow",
      "Action": ["s3:GetObject", "s3:PutObject"],
      "Resource": "arn:aws:s3:::acme-invoices-prod/invoices/*"
    },
    {
      "Sid": "ReadOwnQueue",
      "Effect": "Allow",
      "Action": ["sqs:ReceiveMessage", "sqs:DeleteMessage", "sqs:GetQueueAttributes"],
      "Resource": "arn:aws:sqs:eu-central-1:111122223333:invoice-jobs"
    },
    {
      "Sid": "OwnSecretOnly",
      "Effect": "Allow",
      "Action": "secretsmanager:GetSecretValue",
      "Resource": "arn:aws:secretsmanager:eu-central-1:111122223333:secret:prod/invoice/*"
    }
  ]
}` },
    weak: '“I write a policy with the rights that I think it needs.” On the first of the month, the invoices do not go out.',
    strong: '**Separate, observe, narrow, watch**, and you know what the log does not show.',
    follow: [
      { q: 'How does a server get these rights without a key?', a: 'Through the role that is attached to it. The SDK fetches temporary credentials from the metadata service, and they renew themselves. I require IMDSv2 there, so that an attacker who can make the server call any URL does not get the credentials so easily.' },
      { q: 'A developer says: “This slows me down.” What do you answer?', a: 'They have a point, so I make the right way the easy one. In the development account they have wide rights and can try things out. From that we create the narrow policy together and put it into the code. Production goes only through the pipeline.' },
    ],
  },
  {
    id: 'rds-failover-app-stays-down', icon: '🔀', short: 'Database back after 1 minute, app after 20',
    q: 'Your RDS database runs in Multi-AZ. A machine failed, and AWS switched over in about a minute. But your application was down for 20 minutes, until someone restarted it. What was missing?',
    testing: 'Whether you know that high availability **does not end at the database**. The client has to play along.',
    say: "The failover worked. The address stays the same, and only the DNS entry now points to the other machine. But our application did not notice. The connection pool was full of connections to the dead machine. Nobody closed them properly, so they look healthy, and each query waits for an answer that never comes. Without a timeout, that can take many minutes. Some runtimes also remember the old IP address. So the client needs three things: a short timeout for connecting, a timeout for each query that the *client* watches, and a maximum lifetime for connections. Broken ones are then thrown out and replaced. For Lambda or many small services, RDS Proxy can take this over. And I test it: “reboot with failover” in staging, with a stopwatch.",
    plain: 'The doctor’s practice has moved, and the phone number is redirected. But you are still on the line with the old practice, listening to silence, because nobody has hung up. Everything works, if you hang up and call again. So agree with yourself: after 5 seconds of silence, I hang up.',
    deep: [
      { t: 'What Multi-AZ does', d: 'A copy in another data centre, written synchronously. The standby in the classic version cannot be read. AWS names 60 to 120 seconds for the switch. A Multi-AZ *cluster* with two readable copies is usually below 35.' },
      { t: 'The silent connection', d: 'If a machine disappears, there is no goodbye. Linux tries to resend for about 15 minutes before it gives up. That fits the 20 minutes surprisingly well.' },
      { t: 'The timeout on the server does not help', d: '`statement_timeout` is watched by the database, and that is exactly what is gone. You need one in the client.' },
      { t: 'DNS', d: 'The entry is valid for only a few seconds, but some Java settings and self-built caches keep an address for ever. Always use the name, never the IP address.' },
      { t: 'Repeating', d: 'Reading may simply be repeated. For writing, you do not know whether it arrived. So only repeat if a double execution does no harm, for example with a unique key.' },
    ],
    code: { title: 'A pool that survives a failover', lang: 'js', src: `import pg from 'pg';

export const pool = new pg.Pool({
  host: process.env.DB_HOST,           // the name, never the IP address
  max: 10,
  connectionTimeoutMillis: 3_000,      // do not wait for ever for a new connection
  query_timeout: 10_000,               // the CLIENT gives up and discards the connection
  keepAlive: true,
  maxLifetimeSeconds: 900,             // renew connections regularly
});

// Without this, a broken idle connection ends the whole Node process
pool.on('error', (err) => console.warn('idle db connection lost:', err.message));

const TEMPORARY = new Set(['ECONNRESET', 'ECONNREFUSED', 'ETIMEDOUT', '57P01', '57P03', '25006']);
const isTemporary = (e) => TEMPORARY.has(e.code) || /timeout|terminated/i.test(e.message);

// Only for reading, or for writes that may safely run twice
export async function readWithRetry(sql, params, tries = 5) {
  for (let i = 1; ; i++) {
    try {
      return await pool.query(sql, params);
    } catch (e) {
      if (i === tries || !isTemporary(e)) throw e;
      await new Promise((r) => setTimeout(r, 2 ** i * 200 * (0.5 + Math.random() / 2)));
    }
  }
}` },
    weak: '“Multi-AZ is on, so we are safe.” The database was. The customers looked at an error page for 20 minutes.',
    strong: 'You follow the path **to the client**: pool, timeouts, DNS, repetition. And you practise the failover.',
    follow: [
      { q: 'Does the standby help you with a load problem or a wrong DELETE?', a: 'Neither. In the classic version it cannot be read, so for load you need read replicas. And a wrong DELETE is copied to it immediately. For that you need backups with point-in-time recovery. Three problems, three tools.' },
      { q: 'Should the health check of the load balancer check the database?', a: 'Not if it leads to all servers being taken out of service at once. Then customers get an error for everything, even for pages that do not need the database. I prefer to show a clear message for affected functions, and keep the rest running.' },
    ],
  },
  {
    id: 'autoscaling-too-late', icon: '🏃', short: 'Auto scaling comes 8 minutes too late',
    q: 'Every day at 10:00 a sale starts, and traffic rises tenfold within a minute. Auto scaling is on, but customers see errors for the first 8 minutes. Then everything is fine. How do you solve this?',
    testing: 'Whether you can add up the **reaction time** of scaling, and know when it is the wrong tool.',
    say: "Auto scaling reacts, it does not predict. I add up the chain: the metric is measured once a minute, the alarm wants to see it several times, a new machine starts, the image is loaded, the application warms up, and the load balancer waits for successful checks. That easily makes 8 minutes. For a known time I do not need a reaction: a scheduled rule raises the minimum at 9:45 and lowers it at 10:30. For surprises, I make the chain shorter: smaller image, faster start, and the number of requests per server as the metric instead of CPU, because that rises first. And I keep some reserve. For the very first minute, only something that is already there helps: the CDN, a cache, or a waiting room.",
    plain: 'A restaurant calls more staff when the queue reaches the street. They need an hour to arrive. For Saturday evening, which comes every week, you do not wait for the queue. You write them into the rota.',
    deep: [
      { t: 'Measure the chain', d: 'Metric 1 min, alarm 3 min, machine 1 min, image 1 min, application start 1 min, health checks 1 min. Now you see which part is worth working on.' },
      { t: 'The right metric', d: 'CPU is only a consequence. If your service mainly waits for a database, the CPU stays at 20% while everything stands still. Requests per server, or the length of the queue for workers, is closer to the truth.' },
      { t: 'What is behind it?', d: 'Ten times as many servers open ten times as many database connections. If the database is the bottleneck, scaling makes it worse. Check that first.' },
      { t: 'Up fast, down slowly', d: 'Too many servers cost a few cents, too few cost customers. And do not shut down a server while it is still answering requests.' },
      { t: 'Predictive scaling', d: 'AWS can learn a daily or weekly pattern and start early. It helps with regular curves, but not with the sale that marketing announces today.' },
    ],
    table: { head: ['Load', 'What helps'], rows: [
      ['Known time', 'Scheduled scaling, 15 minutes earlier'],
      ['Same curve each day', 'Predictive scaling'],
      ['Slow rise', 'Target tracking on requests per server'],
      ['Surprise within seconds', 'Reserve, CDN, cache, waiting room'],
    ] },
    code: { title: 'Raise the minimum in time, and react to requests', lang: 'hcl', src: `resource "aws_appautoscaling_target" "shop" {
  service_namespace  = "ecs"
  resource_id        = "service/prod/shop"
  scalable_dimension = "ecs:service:DesiredCount"
  min_capacity       = 4
  max_capacity       = 60

  lifecycle { ignore_changes = [min_capacity] } # changed by the schedule below
}

resource "aws_appautoscaling_scheduled_action" "before_sale" {
  name               = "before-sale"
  service_namespace  = aws_appautoscaling_target.shop.service_namespace
  resource_id        = aws_appautoscaling_target.shop.resource_id
  scalable_dimension = aws_appautoscaling_target.shop.scalable_dimension
  schedule           = "cron(45 9 * * ? *)"
  timezone           = "Asia/Kolkata"
  scalable_target_action {
    min_capacity = 40
    max_capacity = 60
  }
}
# A second scheduled action at 10:30 lowers the minimum to 4 again

resource "aws_appautoscaling_policy" "requests" {
  name               = "requests-per-task"
  policy_type        = "TargetTrackingScaling"
  service_namespace  = aws_appautoscaling_target.shop.service_namespace
  resource_id        = aws_appautoscaling_target.shop.resource_id
  scalable_dimension = aws_appautoscaling_target.shop.scalable_dimension
  target_tracking_scaling_policy_configuration {
    target_value       = 600 # requests per task and minute, from a load test
    scale_out_cooldown = 30
    scale_in_cooldown  = 300
    predefined_metric_specification {
      predefined_metric_type = "ALBRequestCountPerTarget"
      resource_label         = var.alb_resource_label
    }
  }
}` },
    weak: '“I set the CPU threshold from 70% to 40%.” You gain perhaps one minute out of eight, and pay for more servers all day long.',
    strong: 'You **add up the chain**, use the calendar if the time is known, and check what is behind it.',
    follow: [
      { q: 'Would Lambda solve this?', a: 'It starts much faster, but not without limits. There is a limit per account and region, and each function can only grow by 1,000 parallel executions every 10 seconds. And the database behind it still does not grow along. For a known peak, provisioned concurrency can be switched on by schedule here too.' },
      { q: 'How do you find out that 600 requests per task is right?', a: 'With a load test on *one* task: I increase the load until the response time rises noticeably. If that happens at 900, I take about two thirds of it. This leaves a reserve for the minutes until the new ones are there.' },
    ],
  },
  {
    id: 's3-bucket-public', icon: '🔓', short: 'Customer invoices are publicly on the internet',
    q: 'A security researcher writes to you: your customers’ invoices can be opened by anyone in an S3 bucket. It is Friday, 5 p.m. What do you do in the first hour, and what in the week after?',
    testing: 'Whether you have the **right order**: close, preserve evidence, understand, inform, prevent.',
    say: "First, close it: turn on Block Public Access for the bucket. That overrides every policy and takes effect in seconds. If the website needs the files, the download page breaks for a while, and I accept that. Then I inform the security and data protection people at once, because under the GDPR there are 72 hours from the moment we become aware of it. I delete nothing, as I need the evidence. Now the important question: who has downloaded what? CloudTrail does not record single S3 downloads by default. I only know it if access logs were on. If not, I have to assume the worst. In the week after: files only through short-lived signed links, Block Public Access for the entire account, and a rule that reports a public bucket immediately.",
    plain: 'Someone calls: your archive door is open. You close it first and only then ask who left it open. Next, you check the visitors’ book. If there is none, you must assume that somebody was inside, and tell the people whose files are there.',
    deep: [
      { t: 'How it happens', d: 'Someone needed one public image and wrote a policy for `/*`. Or an old rule was taken over. New buckets have been closed by default since 2023, so it is mostly old ones, or someone has deliberately switched off the protection.' },
      { t: 'Signed links', d: 'The server checks whether this invoice belongs to this customer, and creates a link that is valid for five minutes. The bucket stays completely closed.' },
      { t: 'Public files belong elsewhere', d: 'Images for the website go into a separate bucket, with CloudFront in front (Origin Access Control). The bucket itself is not public even then. Never mix public and private in one.' },
      { t: 'Who decides about informing customers?', d: 'Not you alone. But you provide the facts: since when, which files, how many people, what is proven and what is only not ruled out.' },
      { t: 'The researcher', d: 'Say thank you, answer quickly, and do not threaten. They could have sold it. A `security.txt` file helps the next one to reach you.' },
    ],
    flow: ['Close it', 'Inform internally', 'Preserve the logs', 'Who had access?', 'Report within 72 h', 'Prevent it'],
    code: { title: 'Close, check, then deliver only signed links', lang: 'bash', src: `BUCKET=acme-invoices-prod

# 1. Close. Overrides all bucket policies and ACLs
aws s3api put-public-access-block --bucket "$BUCKET" \\
  --public-access-block-configuration \\
  BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true

# 2. Save the state as evidence, change nothing else
aws s3api get-bucket-policy  --bucket "$BUCKET" > evidence-policy.json
aws s3api get-bucket-logging --bucket "$BUCKET" > evidence-logging.json   # empty: no access logs

# 3. Check from the outside, without your own login. Must be 403
curl -s -o /dev/null -w '%{http_code}\\n' "https://$BUCKET.s3.amazonaws.com/invoices/1001.pdf"

# 4. The same protection for the whole account
aws s3control put-public-access-block --account-id 111122223333 \\
  --public-access-block-configuration \\
  BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true

# From now on: a link for one file, valid for 5 minutes
aws s3 presign "s3://$BUCKET/invoices/1001.pdf" --expires-in 300` },
    weak: '“I delete the bucket.” Then the invoices are gone, the evidence as well, and you can no longer answer which customers are affected.',
    strong: '**Close it in one minute**, involve others at once, and be honest about what you cannot prove.',
    follow: [
      { q: 'The file names contained a random ID. Is it then only half as bad?', a: 'It makes guessing harder, but does not replace protection. If the bucket allows listing, the names are visible anyway. And links end up in emails, browser histories and logs. It belongs in the report as a detail, not as an excuse.' },
      { q: 'What can happen if someone passes on a signed link?', a: 'Until it expires, anyone who has it can use it. So make it short, for one file only, and create it only at the click. For very sensitive documents, I deliver the file through my own server, which checks the login every time.' },
    ],
  },
  {
    id: 'dead-letter-queue-full', icon: '📬', short: '4,000 messages in the dead-letter queue',
    q: 'You look into the dead-letter queue by chance and find 4,000 messages, the oldest 12 days old. They are orders. What do you do, and what do you not do?',
    testing: 'Whether you **look first** before you press “redrive”, and know that time is running out.',
    say: "First I look at the clock: SQS keeps messages for 14 days at most, and in a standard queue the time counts from when they were first sent, not from when they moved. So the oldest will be gone in two days. I therefore save all of them to S3 before I do anything else. Then I sort them by reason: usually it is two or three reasons, not 4,000. For example, a bug with foreign addresses, and one hour when a partner was down. I do not simply send them all back, because the bug is still there, and they would come straight back. So: repair it, try ten, check the result, then the rest slowly. And before each group I ask: is this order still wanted after 12 days? Afterwards there is an alarm from the very first message.",
    plain: 'In the corner of the post office stands a box “undeliverable”. You open it and find 4,000 letters, and in two days the cleaners will throw it away. Do not put all of them straight back into the van. First take a photo of them, then sort by reason: wrong postcode, no bell, moved away.',
    deep: [
      { t: 'What a DLQ is', d: 'A message that fails too often (`maxReceiveCount`, for example 5 times) is put aside, so that it does not block the others for ever. It is a waiting room, not a bin.' },
      { t: 'The number also counts looking', d: 'Reading a message in the console counts as an attempt as well. Someone who looks around curiously can push messages into the DLQ.' },
      { t: 'Redrive slowly', d: 'You can set the speed. 4,000 orders at once on a partner that has just recovered would be the next failure.' },
      { t: 'Are they still valid?', d: 'The customer may have ordered again, or cancelled. An invoice can be sent late. A login code cannot. So decide for each type, together with the business.' },
      { t: 'The message in the DLQ lacks the reason', d: 'SQS does not store why it failed. So the consumer logs the message ID with each error. Otherwise you have 4,000 riddles.' },
    ],
    flow: ['Save them', 'Group by reason', 'Repair the cause', 'Try 10', 'Rest slowly', 'Alarm from 1'],
    code: { title: 'Look, then send back with the brake on', lang: 'bash', src: `DLQ_URL=https://sqs.eu-central-1.amazonaws.com/111122223333/orders-dlq
DLQ_ARN=arn:aws:sqs:eu-central-1:111122223333:orders-dlq

aws sqs get-queue-attributes --queue-url "$DLQ_URL" \\
  --attribute-names ApproximateNumberOfMessages MessageRetentionPeriod

# After the repair: back into the original queue, at most 20 per second
aws sqs start-message-move-task --source-arn "$DLQ_ARN" --max-number-of-messages-per-second 20
aws sqs list-message-move-tasks --source-arn "$DLQ_ARN"

# Alarm from the first message. Nobody should find it by chance again
aws cloudwatch put-metric-alarm --alarm-name orders-dlq-not-empty \\
  --namespace AWS/SQS --metric-name ApproximateNumberOfMessagesVisible \\
  --dimensions Name=QueueName,Value=orders-dlq \\
  --statistic Maximum --period 60 --evaluation-periods 1 \\
  --threshold 0 --comparison-operator GreaterThanThreshold \\
  --alarm-actions arn:aws:sns:eu-central-1:111122223333:oncall` },
    weak: '“I click on redrive.” If the bug is still there, they are all back in five minutes. If it is not, 4,000 customers get goods that some of them no longer want.',
    strong: '**Save, sort, repair, test a few, then the rest.** And you know the 14-day limit.',
    follow: [
      { q: 'The messages must be processed twice without damage. How do you make sure?', a: 'Each order has its own number, and the consumer stores it with a unique key. If it already exists, it only confirms the message. I check that before the redrive, because some of the 4,000 may have gone through halfway: paid, but no confirmation.' },
      { q: 'Why did nobody notice for 12 days?', a: 'Because the main queue was empty and looked healthy. A DLQ takes problems out of sight, which is precisely its job. So no DLQ may exist without an alarm. I put both into the same Terraform module, and then nobody can forget it.' },
    ],
  },
  {
    id: 'lambda-15-minutes', icon: '⏳', short: 'The Lambda is cut off after 30 minutes',
    q: 'A Lambda function creates the monthly statements for all customers. With 40,000 customers it now reaches the limit of 30 minutes and is cut off. How do you rebuild it?',
    testing: 'Whether you **divide work** instead of just looking for a longer timeout.',
    say: "The limit is only the messenger. The real problem is that one run does 40,000 independent things, and if number 39,000 fails, everything starts again. So I divide it. One small function only creates one message per customer, or per hundred customers, in a queue. Another takes them and creates the statements, with many running at the same time. If one fails, only that one is repeated. I limit how many run in parallel, to protect the database. Each statement has a fixed name with customer and month, so a second run does no damage. If there are steps with waiting or approvals, I take Step Functions or a durable function. And if the work really is one long piece, such as a video, a container on Fargate is simply the right tool.",
    plain: 'One person is supposed to pack 40,000 parcels in 30 minutes, and if they do not manage, all of them are unpacked again. Do not give them more time. Put the parcels on a conveyor belt and stand 50 people beside it. If one drops a parcel, only that one is packed again.',
    deep: [
      { t: 'Creating the messages can take too long too', d: 'Send them in groups of 10 with `SendMessageBatch`, and remember the last customer ID. If time gets short, the function calls itself again with this position.' },
      { t: 'When is everything finished?', d: 'With a queue, that is not easy to see. Count: 40,000 expected, how many exist? Or use a Step Functions “Distributed Map”, which does the dividing and counting itself.' },
      { t: 'Protect what is behind it', d: '`MaximumConcurrency` at the queue limits how many functions run in parallel. Without it, hundreds open their own connection to the database.' },
      { t: 'Durable functions', d: 'Since the end of 2025, a Lambda function can save its progress and pause, for up to a year in total. But each single run still has a limit, now 30 minutes. It suits processes with many steps and waiting, not one long calculation.' },
    ],
    table: { head: ['Work', 'Suitable'], rows: [
      ['Many independent parts', 'SQS + Lambda'],
      ['The same, with an overview and an end', 'Step Functions, Distributed Map'],
      ['Steps with waiting or approval', 'Step Functions or durable function'],
      ['One long, indivisible calculation', 'Fargate or AWS Batch'],
    ] },
    code: { title: 'Distribute with a position, stop in time', lang: 'js', src: `const PAGE = 500;
const RESERVE_MS = 60_000;

// Creates one message per customer. Continues where the last run stopped.
export function makeDispatcher({ customersAfter, sendBatch, startAgain }) {
  return async function handler({ month, after = 0 }, context) {
    for (;;) {
      if (context.getRemainingTimeInMillis() < RESERVE_MS) {
        await startAgain({ month, after });
        return { finished: false, after };
      }
      const ids = await customersAfter(after, PAGE);      // WHERE id > $1 ORDER BY id LIMIT $2
      if (!ids.length) return { finished: true, after };
      for (let i = 0; i < ids.length; i += 10) {          // SQS takes at most 10 at once
        await sendBatch(ids.slice(i, i + 10).map((id) => ({ customerId: id, month })));
      }
      after = ids.at(-1);
    }
  };
}

// One statement. Fixed name: running it twice creates the same file
export const statementKey = ({ customerId, month }) => \`statements/\${month}/\${customerId}.pdf\`;` },
    weak: '“We put it on a server where there is no timeout.” It then runs for 3 hours, and if it breaks off after 2:50, it starts from the beginning.',
    strong: 'You see the **40,000 independent parts**, make each repeatable, and protect the database.',
    follow: [
      { q: 'What if sendBatch reports success, but 2 of 10 messages were rejected?', a: 'That really happens: `SendMessageBatch` answers with status 200 and a list called `Failed`. If you do not look at it, two customers get no statement. So check this list and send exactly those again.' },
      { q: 'How do you know in the morning that all 40,000 have been created?', a: 'I compare: number of customers against number of files for this month, and list the missing ones. This check runs as its own small job and raises an alarm. I trust the comparison more than the message “no errors”.' },
    ],
  },
  {
    id: 'dynamodb-new-question', icon: '🗂️', short: 'DynamoDB is great, until a new question comes',
    q: 'Your orders are in DynamoDB with customerId as the key, and it is very fast. Now the business wants: “all open orders above 1,000 euros from the last week, sorted by amount”. The first version with a Scan takes 4 minutes. What now?',
    testing: 'Whether you know that in DynamoDB the **questions come before the table**.',
    say: "A Scan reads the whole table, and the filter is applied only afterwards. So we pay for every order in order to show 50. DynamoDB is fast only if a key leads directly to the answer. So I ask first: is this one fixed page or the first of many new questions? If it is one, I create an index for exactly that. The key is status plus day, for example `OPEN#2026-12-28`, and the sort key is the amount. Then I read seven small pieces directly and merge them. Orders that are finished lose this field, and disappear from the index by themselves. But if every week a new question comes, DynamoDB is the wrong place for it. Then I copy the data through a stream to a system for analysis and leave the shop as it is.",
    plain: 'A coat check sorts by ticket number. With a ticket, you get your coat in seconds. But “all blue coats, size L” means going through every single one. If that question comes daily, hang up a second list. If a different one comes each day, you want a department store and not a coat check.',
    deep: [
      { t: 'Query or Scan', d: '**Query** goes directly to one key. **Scan** reads everything, in pieces of 1 MB. A `FilterExpression` does not make it cheaper: you pay for what is read, not for what is returned.' },
      { t: 'A second index (GSI)', d: 'It is a copy with a different key, and updates itself. It costs storage and writes, and is a few milliseconds behind. You can add one later, without downtime.' },
      { t: 'Do not put everything under one key', d: 'Only `status = OPEN` as the key would send all new orders to the same place, and that becomes the bottleneck. The day in the key spreads them.' },
      { t: 'Sparse indexes', d: 'Only entries that have the field appear in the index. So the index contains 3,000 open orders and not 90 million old ones.' },
      { t: 'And the honest question', d: 'If you do not know the questions yet, start with PostgreSQL. DynamoDB pays off with known, simple access and very high load.' },
    ],
    code: { title: 'Seven direct reads instead of one Scan', lang: 'js', src: `import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, paginateQuery } from '@aws-sdk/lib-dynamodb';

const client = DynamoDBDocumentClient.from(new DynamoDBClient({}));

// Index "openByDay": key openDay ("OPEN#2026-12-28"), sort key totalCents.
// When the order is finished, openDay is removed, and it leaves the index.
export const openDay = (date) => \`OPEN#\${date.toISOString().slice(0, 10)}\`;

export function lastDays(n, now = new Date()) {
  return Array.from({ length: n }, (_, i) => openDay(new Date(now.getTime() - i * 86_400_000)));
}

async function readDay(day, minCents) {
  const items = [];
  const pages = paginateQuery({ client }, {
    TableName: 'orders',
    IndexName: 'openByDay',
    KeyConditionExpression: 'openDay = :d AND totalCents > :min',
    ExpressionAttributeValues: { ':d': day, ':min': minCents },
    ScanIndexForward: false,                       // largest amount first
  });
  for await (const page of pages) items.push(...(page.Items ?? []));   // there can be several pages
  return items;
}

export async function largeOpenOrders(minCents = 100_000) {
  const perDay = await Promise.all(lastDays(7).map((d) => readDay(d, minCents)));
  return perDay.flat().sort((a, b) => b.totalCents - a.totalCents);
}` },
    weak: '“I give the table more read capacity.” The Scan is then faster, still reads 90 million orders for 50 results, and uses up the capacity of the shop.',
    strong: 'You ask **whether more questions will come**, build an index for one, and a different system for many.',
    follow: [
      { q: 'You add the index to a table with 90 million old orders. What happens?', a: 'DynamoDB fills the index in the background, and the table continues to work. But only orders that already have the field `openDay` appear. So a small job has to add it to the open ones. The finished ones do not need it, and that is the nice part.' },
      { q: 'Could you move to PostgreSQL completely?', a: 'If the load allows it, yes, and I would calculate that seriously. A few hundred orders per second are no problem for it, and the new question would be a single SQL query. I only decide it together with the effort of moving, and not because of one report.' },
    ],
  },
  {
    id: 'one-aws-account', icon: '🏠', short: 'Someone deleted “staging”. It was production.',
    q: 'Development, staging and production are in the same AWS account. A developer wanted to delete the staging database and hit the production one. What do you change, so that this can no longer happen?',
    testing: 'Whether you build a **wall** instead of asking people to be careful.',
    say: "Nobody should have to be careful enough here. The names were similar, the rights were the same, and the window looked identical. So I separate by account: one for production, one for staging, one for development, all under AWS Organizations. An account is the strongest border AWS has. With the staging login, you cannot even see production. In production, people normally have only read rights, and changes go through the pipeline. For emergencies there is a special role with a reason, an alarm, and an end after an hour. On top come protections that also stop the pipeline: deletion protection on the database, and an organisation rule that forbids deleting. And backups are copied to another account, where even a production admin cannot delete them.",
    plain: 'In a workshop, the switch for the lamp is right beside the one for the big saw, and both look the same. A sign saying “Caution!” does not help for long. Put the saw into another room, with its own key.',
    deep: [
      { t: 'What else accounts separate', d: 'Costs (you see at once what staging costs), limits (a load test in staging does not take the Lambda capacity from production), and the damage of a break-in.' },
      { t: 'Rules for all (SCP)', d: 'An organisation rule is stronger than any right in the account. Even an administrator there cannot do what it forbids. Good for: no deleting of backups, CloudTrail stays on, only certain regions.' },
      { t: 'Moving takes time', d: 'Leave production where it is and move staging and development out. They can be built again from Terraform. That is much less risky than the other way round.' },
      { t: 'If you have to stay in one account for now', d: 'Separate roles that recognise the environment by tags, deletion protection, a red bar in the console for production, and separate Terraform states.' },
      { t: 'The conversation with the developer', d: 'No blame. If a single click can destroy production, the click was going to come from someone. They probably know best which other places are just as dangerous.' },
    ],
    flow: ['Restore first', 'Deletion protection today', 'Staging and dev into their own accounts', 'Read-only for people', 'Backups in a separate account'],
    code: { title: 'A rule that even an administrator cannot bypass', lang: 'json', src: `{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "NobodyDeletesDataInProd",
      "Effect": "Deny",
      "Action": [
        "rds:DeleteDBInstance",
        "rds:DeleteDBCluster",
        "dynamodb:DeleteTable",
        "s3:DeleteBucket",
        "backup:DeleteRecoveryPoint",
        "cloudtrail:StopLogging"
      ],
      "Resource": "*",
      "Condition": {
        "ArnNotLike": { "aws:PrincipalArn": "arn:aws:iam::*:role/BreakGlass" }
      }
    }
  ]
}` },
    weak: '“We write a guide, and everyone has to type the name before deleting.” They did type the name. It was only the wrong one.',
    strong: '**Separate accounts, no permanent write rights, deletion protection**, and backups where nobody can reach them.',
    follow: [
      { q: 'Does this rule also apply to the main account of the organisation?', a: 'No, SCPs do not apply to the management account. That is why nothing may run there: only billing and the administration of the accounts, with as few people as possible. This is an easily overlooked hole.' },
      { q: 'How do developers find an error in production if they can only read?', a: 'With good logs, metrics and traces, which they can see at any time. For the rare case, there is the emergency role: anyone on call may take it, it is recorded, and the team learns of it. If it is needed weekly, a tool is missing.' },
    ],
  },
];
