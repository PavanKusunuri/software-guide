/* Harder follow-ups for the AWS questions, keyed by question id (see content/index.js) */
export const FOLLOW_AWS = {
  's3-access-denied': [
    { q: 'Access is denied only from inside your VPC. Where do you look?', a: 'At the policy of the VPC endpoint for S3, and at bucket policies with a condition such as `aws:SourceVpce`. Both can refuse a request that the IAM policy allows.' },
    { q: 'Your presigned URL should be valid for seven days but stops after a few hours. Why?', a: 'It cannot live longer than the credentials that signed it, and the temporary credentials of a role expire after hours. For long-lived links I create them on demand, when the user clicks.' },
    { q: 'Another account uploads into your bucket, and you cannot read the files. Why?', a: 'In older setups the uploader owns the object. With Object Ownership set to “bucket owner enforced”, the default for new buckets, ACLs are off and the files belong to the bucket owner.' },
  ],
  'private-subnet-no-internet': [
    { q: 'The payment provider accepts only known IP addresses. What do you give them?', a: 'The Elastic IPs of **all** NAT gateways, one for each zone. Otherwise calls work from one zone and fail from another, and before I add a zone I tell the provider.' },
    { q: 'Under heavy load, some new connections to one partner fail. The network is configured correctly. Why?', a: 'One NAT gateway IP allows about 55,000 simultaneous connections to one destination. The metric `ErrorPortAllocation` shows it. I reuse connections, and add more IP addresses if that is not enough.' },
    { q: 'A slow report from the provider dies after about six minutes without an error from them. Why?', a: 'The NAT gateway drops connections that are silent for 350 seconds. I send TCP keep-alives more often than that, or better, ask for the report and fetch it later.' },
  ],
  'aws-bill-doubled': [
    { q: 'What do you never delete in a hurry to save money?', a: 'Backups, snapshots, logs needed for audits and disks whose owner I do not know. I stop or label them first, ask, and delete later. A saving is not worth lost data.' },
    { q: 'The largest item is traffic between availability zones. What do you look at?', a: 'Services that call each other very often across zones, servers using a NAT gateway in another zone, and copies of data. I keep calls within a zone where I can, without giving up the second zone.' },
    { q: 'Cost data is a day late. How do you know your fix works?', a: 'I watch the usage itself, such as gigabytes through the NAT gateway or log bytes written, which updates within minutes. Then I confirm it in Cost Explorer after a day or two.' },
  ],
  'lambda-kills-database': [
    { q: 'You limit the concurrency. What happens to the requests above the limit?', a: 'Direct callers get a 429, and asynchronous events are retried. For an SQS trigger I set the maximum concurrency on the trigger itself, so that messages wait in the queue instead of being throttled towards the dead-letter queue.' },
    { q: 'Why not set the pool size to 10, to be faster?', a: 'An environment handles one request at a time, so the extra connections mostly sit idle and still count against the database limit. It helps only if one handler runs several queries in parallel.' },
    { q: 'RDS Proxy is in place, and database connections still climb. What do you check?', a: 'Pinning: session settings, temporary tables or named prepared statements tie a connection to one client. The metric `DatabaseConnectionsCurrentlySessionPinned` shows it, and the proxy logs name the reason.' },
  ],
  'lambda-cold-start': [
    { q: 'Provisioned concurrency is set to 10, and there are still cold starts. Why?', a: 'More than 10 requests ran at once, and the rest got new environments. Or the caller invokes another version than the one configured. The spillover metric shows the first, and I can raise the number by schedule.' },
    { q: 'What must you **not** create outside the handler?', a: 'Anything that belongs to one user, and anything that expires without being renewed. A failed connection attempt kept there is also dangerous, because every later request gets the same error.' },
    { q: 'Cold starts are rare. How do you measure whether your smaller package helped?', a: 'I compare `Init Duration` over a day before and after. In staging I can force many new environments by changing a setting and calling the function many times in parallel.' },
  ],
  'sqs-processed-twice': [
    { q: 'The handler now also sends an email. Is it still safe to repeat?', a: 'Not by itself, because the transaction covers only the database. I write the email into an outbox table in the same transaction, or give the email provider an idempotency key.' },
    { q: 'In a FIFO queue, one message fails again and again. What happens to the others?', a: 'Messages of the same group wait behind it until it moves to the dead-letter queue. When a batch fails in the middle, I stop there and report that message and all after it, so the order is kept.' },
    { q: 'Why not delete the message first and then do the work?', a: 'Then a crash loses the order. Deleting afterwards can run it twice, which I can handle with a unique key. A lost order I may never notice.' },
  ],
  'ecs-tasks-restarting': [
    { q: 'Is exit code 137 always a lack of memory?', a: 'No, it only says the process was killed. ECS also does that if the container ignores `SIGTERM` and is still running after the stop timeout. The stopped reason and the memory graph tell which it was.' },
    { q: 'The same image tag works in staging and fails in production. How is that possible?', a: 'The tag may point to a different image now. I deploy by digest or use tags that cannot be overwritten. Then I compare what really differs: variables, secrets, roles and network.' },
    { q: 'The circuit breaker has rolled back. Can you relax?', a: 'The old version is serving again, but whatever the new one changed stays, such as a database migration. I check that the old code works with it, and then find the reason before trying again.' },
  ],
  'ec2-ecs-eks-lambda': [
    { q: 'A report runs for 40 minutes every night. Where does it run?', a: 'Not in Lambda, which stops after 30 minutes. I start a Fargate task on a schedule with EventBridge Scheduler, or use AWS Batch if there are many such jobs. The same container image can be used.' },
    { q: 'How do you deploy without downtime and go back quickly?', a: 'On ECS with a rolling or blue/green deployment that keeps the old tasks until the new ones are healthy. On Lambda with versions and an alias that shifts traffic. The database change must work with both versions.' },
    { q: 'When would the numbers tell you to move a function into a container?', a: 'When it is busy around the clock, so that I pay for it continuously, or when cold starts hurt the slowest requests. I compare the real monthly cost of both before moving, including the work.' },
  ],
  'dynamodb-hot-partition': [
    { q: 'One user presses “like” twice, or the SDK retries. What does your counter show?', a: 'Two likes, because `ADD` is not safe to repeat. I store one item per user and post with a condition that it does not exist yet, and change the counter only in the same transaction.' },
    { q: 'Why ten shards and not a hundred?', a: 'I calculate from the peak: writes per second divided by the 1,000 of one partition, plus a reserve. Each additional shard makes every read more expensive.' },
    { q: 'How do you change the key of a table that is already in production?', a: 'I write new items with the new key and read both old and new for a while. A job copies the old items over, I compare, and then the old reading path is removed.' },
  ],
  'iam-admin-everywhere': [
    { q: 'The new policy is narrow, but the role may change the code of a function that has admin rights. Is that a problem?', a: 'Yes, it is admin rights with one extra step. I check not only what a role may read, but what it may change: code, roles and policies that run with more power than itself.' },
    { q: 'The pipeline now uses OIDC instead of keys. What must the trust policy check?', a: 'Which repository and which branch or environment asks. Without that condition, other repositories could take the role as well.' },
    { q: 'How do you find roles that nobody uses any more?', a: 'IAM shows when a role was last used, and Access Analyzer can report unused access. I block it first and delete it only after a full cycle, such as a month end.' },
  ],
  'rds-failover-app-stays-down': [
    { q: 'After the failover you see “cannot execute INSERT in a read-only transaction”. Why?', a: 'The application is still connected to a machine that is not the primary any more, through an old connection or a cached address. Such connections must be thrown away, not reused.' },
    { q: 'You send reads to a replica. What can a user notice?', a: 'Replicas are a little behind, so a user may not see the change they have just made. Right after a write I read from the primary, and I alert on replication lag.' },
    { q: 'How do you test a failover without scaring everyone?', a: 'Announced, in staging, with load running, and I measure the time until the first successful write. Later once in production at a quiet hour, with people watching.' },
  ],
  'autoscaling-too-late': [
    { q: 'You want 60 tasks, but only 40 start. Where do you look?', a: 'At the service events. Typical limits are the Fargate vCPU quota of the account and free IP addresses in the subnets, since each task takes one. I check both before the sale, not during it.' },
    { q: 'New tasks are healthy but slow for the first minute. What do you do?', a: 'They have empty caches and no open connections. I report ready only after warming up, and the load balancer’s slow start mode can give a new task a growing share of traffic.' },
    { q: 'When traffic falls, some users get errors. What is missing?', a: 'Time to finish. The load balancer needs a deregistration delay, the application must handle `SIGTERM`, and workers with long jobs can protect their task from being removed.' },
  ],
  's3-bucket-public': [
    { q: 'How do you stop the next public bucket before it exists?', a: 'Block Public Access for the whole account, an organisation rule that forbids switching it off, a check of the Terraform code in CI and a Config rule that reports what slips through.' },
    { q: 'Access logs were off. Is there any other trace?', a: 'Not of single downloads. The billing data may show how much left the bucket, which hints at whether somebody took a lot. I report clearly what I know and what I cannot know.' },
    { q: 'Some invoices appear in a search engine. What now?', a: 'Closing the bucket stops new access. I ask the search engine to remove the links and cached copies, look for copies elsewhere, and add it to the report to the data protection team.' },
  ],
  'dead-letter-queue-full': [
    { q: 'How long should the dead-letter queue keep messages?', a: 'The maximum of 14 days, and longer than the main queue. In a standard queue the age counts from the first sending, so a short setting can delete a message soon after it arrives.' },
    { q: 'Somebody set `maxReceiveCount` to 1. Is that a good idea?', a: 'No. One short hiccup or a throttled function sends a good message to the dead-letter queue. With Lambda, AWS recommends at least 5.' },
    { q: 'Some messages can never succeed, whatever you fix. What do you do with them?', a: 'I store them with the reason, tell the business owner who decides how to help the customer, and only then remove them. I never empty the queue just to silence the alarm.' },
  ],
  'lambda-15-minutes': [
    { q: 'The dispatcher crashes in the middle of a page and is started again. What happens?', a: 'Some customers get a second message. The statement file has a fixed name, so creating it again is harmless. Sending the email needs its own check that it has not gone out.' },
    { q: 'One message per 100 customers instead of one each. What do you gain and lose?', a: 'Fewer messages and fewer starts. But one bad customer repeats the other 99, and each run takes longer, so the visibility timeout has to fit. I report failures singly where I can.' },
    { q: 'The database is the slow part. Does more parallelism help?', a: 'No, it makes it worse. I look for queries that run once per customer, load the data for a whole group in one query, read from a replica and limit the concurrency.' },
  ],
  'dynamodb-new-question': [
    { q: 'An order was just finished, but it still appears in the list of open orders. Why?', a: 'An index is updated shortly after the table, and reads from it are eventually consistent. Usually it is a very short delay. Before acting on an order, I read it by its key.' },
    { q: 'On a sale day, one day’s key in the index becomes too busy. What then?', a: 'I add a small number to the key, such as `OPEN#2026-12-28#3`, query all parts and merge. A throttled index also slows writes to the table, so I watch it.' },
    { q: 'Next they want the same by country, then by product. An index each?', a: 'A few fixed views are fine. If the questions keep changing, I stream the changes into a store made for analysis, such as S3 with Athena, and let them ask there.' },
  ],
  'one-aws-account': [
    { q: 'An attacker gets admin rights in the production account. Are your backups safe?', a: 'Only if copies go to another account with a lock that even an administrator cannot lift, such as AWS Backup Vault Lock in compliance mode. And I have restored from them at least once.' },
    { q: 'Developers need data like production to find bugs. How?', a: 'Not as a raw copy. I use generated data, or a job that takes a snapshot, masks names, emails and payments in an isolated place, and only then hands it to staging.' },
    { q: 'How do you keep staging and production from drifting apart?', a: 'The same Terraform code with different values, changes only through the pipeline, and a regular `terraform plan` that reports anything changed by hand.' },
  ],
};
