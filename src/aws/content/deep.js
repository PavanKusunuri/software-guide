/* In-depth part (how it works, code, interview questions) for the original 30 AWS topics.
   Keyed by topic id and merged in ./index.js. */
const D = (idea, code, interview) => ({ idea, code, interview });
const C = (title, lang, src) => ({ title, lang, src });
const Q = (q, a) => ({ q, a });

export const DEEP = {
  iam: D([
    '**Every AWS call is an IAM question:** may this *principal* do this *action* on this *resource* under these *conditions*? The default answer is no. An `Allow` opens a door, and a single `Deny` anywhere closes it again, whatever else is allowed.',
    '**A role has two policies.** The *trust policy* says who may assume it (a Lambda function, another account, GitHub Actions). The *permissions policy* says what it may do afterwards. "Is not authorized to perform sts:AssumeRole" is about the first, and "AccessDenied on s3:GetObject" is about the second.',
    '**Roles beat keys** because their credentials are temporary: AWS issues and rotates them, and they expire within hours. On EC2, ECS and Lambda the SDK finds them automatically, so there is nothing to put in your code or `.env` file.',
    '**Identity-based and resource-based policies.** The first is attached to a user or role. The second is attached to the resource (a bucket policy, a queue policy). Within one account either can allow access. Across accounts, **both** sides must allow it.',
  ], C('A least-privilege policy, explained', 'json', `{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "ReadAndWriteOwnUploads",
      "Effect": "Allow",
      "Action": ["s3:GetObject", "s3:PutObject"],
      "Resource": "arn:aws:s3:::shop-uploads/*"        // objects need /*
    },
    {
      "Sid": "ListOnlyThatPrefix",
      "Effect": "Allow",
      "Action": "s3:ListBucket",
      "Resource": "arn:aws:s3:::shop-uploads",         // the bucket itself: no /*
      "Condition": { "StringLike": { "s3:prefix": "public/*" } }
    }
  ]
}
// (remove the comments before use: IAM policies are strict JSON)
// test it without risk:
// aws iam simulate-principal-policy --policy-source-arn <role-arn> \\
//   --action-names s3:DeleteObject --resource-arns arn:aws:s3:::shop-uploads/a.png`), [
    Q('What is the difference between an IAM user and a role?', 'A user is a permanent identity with long-lived credentials. A role has no credentials of its own; trusted principals assume it and receive temporary ones. Use roles for services and for people through single sign-on.'),
    Q('One policy allows an action and another denies it. What happens?', 'It is denied. An explicit deny always wins.'),
    Q('How do you give another AWS account access to your bucket?', 'Either a bucket policy that allows their role together with a policy on their side, or, more cleanly, a role in your account that trusts their account and that they assume.'),
  ]),

  vpc: D([
    '**A VPC is regional; its subnets are zonal.** You choose one private address range, such as `10.0.0.0/16`, and divide it between zones. Two VPCs that will ever be connected must not overlap, so write down a plan before you create the second one.',
    '**Follow a packet** and you understand everything: *route table* (is there a way?), *network ACL* of the subnet, *security group* of the target, and finally the process listening on the port. When a connection fails, check those four in that order.',
    '**Connecting networks.** *VPC peering* joins two VPCs directly and is not transitive: if A–B and B–C are peered, A still cannot reach C. *Transit Gateway* is a hub for many VPCs. *Site-to-Site VPN* or *Direct Connect* links your office. *PrivateLink* exposes one service and not the entire network.',
    '**Lambda and VPC:** a function outside your VPC cannot reach a private database. Attach it to private subnets, and remember that it then needs a NAT gateway or VPC endpoints to call the internet or AWS APIs.',
  ], C('A production VPC with the community Terraform module', 'hcl', `module "vpc" {
  source  = "terraform-aws-modules/vpc/aws"
  name    = "prod"
  cidr    = "10.0.0.0/16"
  azs     = ["ap-south-1a", "ap-south-1b", "ap-south-1c"]

  public_subnets   = ["10.0.0.0/24",  "10.0.1.0/24",  "10.0.2.0/24"]    # load balancers, NAT
  private_subnets  = ["10.0.16.0/20", "10.0.32.0/20", "10.0.48.0/20"]   # apps: larger
  database_subnets = ["10.0.64.0/24", "10.0.65.0/24", "10.0.66.0/24"]   # no internet route

  enable_nat_gateway     = true
  one_nat_gateway_per_az = true        # set single_nat_gateway = true in dev to save money
  enable_dns_hostnames   = true
}`), [
    Q('Design a VPC for a three-tier web application.', 'At least two AZs. Public subnets for the load balancer and NAT gateways, private subnets for the app, isolated subnets for the database. Security groups that reference each other: load balancer → app → database. Gateway endpoints for S3 and DynamoDB, and Flow Logs switched on.'),
    Q('Is VPC peering transitive?', 'No. Each pair needs its own peering connection and routes. For many VPCs use a Transit Gateway.'),
    Q('Why can your Lambda function not reach RDS?', 'It is not attached to the VPC, or the database security group does not allow the function’s security group on the database port.'),
  ]),

  ec2: D([
    '**Reading an instance type:** in `m7g.xlarge`, `m` is the family (m general, c compute, r memory, t burstable, g and p GPU), `7` the generation, `g` the processor (Graviton ARM), and `xlarge` the size. Each size up doubles the vCPUs and memory, and about doubles the price.',
    '**Burstable `t` instances** collect *CPU credits* while idle and spend them under load. When the credits run out, the machine is limited to a small baseline (or billed extra in unlimited mode). A server that is fast in the morning and slow after lunch is the typical sign.',
    '**Treat servers as replaceable.** Do not log in and configure them by hand. Put the setup into an AMI (built with Packer or Image Builder) or a user-data script, and replace instances instead of repairing them. This is what makes auto scaling possible.',
    '**Access without open ports:** use *Session Manager* instead of SSH. It needs no key pair, no port 22 and no bastion host, and every session can be logged. Require **IMDSv2** so that a server-side request forgery bug cannot steal the instance role’s credentials.',
  ], C('Launch a hardened instance', 'bash', `aws ec2 run-instances \\
  --image-id resolve:ssm:/aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-arm64 \\
  --instance-type t4g.small --subnet-id subnet-private-a \\
  --iam-instance-profile Name=shop-app \\
  --security-group-ids sg-app \\
  --metadata-options HttpTokens=required \\
  --block-device-mappings 'DeviceName=/dev/xvda,Ebs={VolumeSize=20,VolumeType=gp3,Encrypted=true}' \\
  --user-data file://setup.sh

# setup.sh runs once, as root, at the first boot
#   #!/bin/bash
#   dnf install -y nodejs
#   systemctl enable --now shop

# a shell without SSH (the role needs AmazonSSMManagedInstanceCore)
aws ssm start-session --target i-0123456789`), [
    Q('What is the difference between stop, terminate and reboot?', 'Reboot keeps the host, IP address and disks. Stop releases the host: EBS data remains, instance-store data is lost, and an automatically assigned public IP changes. Terminate deletes the instance and, by default, its root volume.'),
    Q('When do you use EC2 instead of Lambda or Fargate?', 'When you need control of the operating system, special hardware such as GPUs, licensed or legacy software, or the lowest price for steady high load.'),
    Q('An instance runs but you cannot reach the website on it. What do you check?', 'Status checks, public IP and route to the internet gateway, security group, NACL, then on the machine: is the process running, listening on 0.0.0.0 rather than 127.0.0.1, and is a local firewall blocking it?'),
  ]),

  s3: D([
    '**Object storage, not a file system.** You put, get and delete whole objects by key. There are no real folders: `2026/05/a.png` is one long name, and the console only displays the slashes as folders. You cannot change ten bytes in the middle, you replace the object.',
    '**Durable and consistent.** Standard is designed for 99.999999999% durability by storing data across at least three AZs. Since December 2020 reads are strongly consistent: after a successful write, every read returns the new object.',
    '**Speed at scale.** Each *prefix* supports at least 3,500 writes and 5,500 reads per second, and S3 adds more partitions as load grows. Use multipart upload for files above about 100 MB (required above 5 GB), and byte-range requests to download in parallel.',
    '**Keep it private, share on purpose.** Leave *Block Public Access* on. For a website use CloudFront with *Origin Access Control*. For one user and one file, create a *presigned URL*: it carries the signer’s permission, for that object, for a limited time.',
    '**Protection:** versioning recovers from overwrites and deletes, Object Lock makes objects unchangeable for a period, and replication copies them to another Region or account.',
  ], C('Presigned upload and download in Node.js', 'js', `import { S3Client, GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
const s3 = new S3Client({});

// the browser uploads directly; your server never touches the bytes
export const uploadUrl = (key, type) => getSignedUrl(
  s3, new PutObjectCommand({ Bucket: 'shop-uploads', Key: key, ContentType: type }), { expiresIn: 300 });

// a private invoice, valid for one minute, saved under a friendly name
export const invoiceUrl = (id) => getSignedUrl(
  s3, new GetObjectCommand({
    Bucket: 'shop-invoices', Key: \`\${id}.pdf\`,
    ResponseContentDisposition: \`attachment; filename="invoice-\${id}.pdf"\`,
  }), { expiresIn: 60 });

// shell: turn the safety switches on
// aws s3api put-public-access-block --bucket shop-uploads --public-access-block-configuration \\
//   BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true
// aws s3api put-bucket-versioning --bucket shop-uploads --versioning-configuration Status=Enabled`), [
    Q('How do you host a private file for one user?', 'Keep the bucket private, check in your backend that the user may see the file, and return a short-lived presigned URL. For many files, use CloudFront signed cookies.'),
    Q('What is the difference between durability and availability in S3?', 'Durability is the chance that data is not lost (eleven nines). Availability is the chance that you can read it right now (Standard is designed for 99.99%).'),
    Q('Somebody deleted an important object. Can you get it back?', 'If versioning is on, yes: remove the delete marker or restore the previous version. Otherwise only from a replica or backup.'),
  ]),

  route53: D([
    '**A DNS lookup in short:** the browser asks a resolver, the resolver asks the root servers, then the `.com` servers, and finally Route 53, which holds your zone. The answer is cached for its **TTL**. Lower the TTL a day *before* a migration, not during it.',
    '**Alias records** are a Route 53 feature: they point a name directly to an ALB, CloudFront or S3 website, follow its changing addresses, cost nothing per query, and work at the root of the domain (`shop.com`), where a CNAME is not allowed.',
    '**Routing policies:** *simple*; *weighted* (send 5% to the new version); *latency* (nearest by measured delay); *geolocation* (by the user’s country, for language or law); *failover* (primary and secondary with a health check); *multivalue* (several healthy addresses).',
    '**DNS failover is not instant.** Clients keep the old answer until the TTL expires, and some ignore it. Combine it with load balancers inside a Region, and use DNS between Regions. *Private hosted zones* give internal names such as `db.internal` to a VPC.',
  ], C('A canary release with weighted records', 'bash', `cat > change.json <<'EOF'
{ "Changes": [
  { "Action": "UPSERT", "ResourceRecordSet": {
      "Name": "api.shop.com", "Type": "A", "SetIdentifier": "v1", "Weight": 95,
      "AliasTarget": { "HostedZoneId": "ZP97RAFLXTNZK",
        "DNSName": "alb-v1.ap-south-1.elb.amazonaws.com", "EvaluateTargetHealth": true } } },
  { "Action": "UPSERT", "ResourceRecordSet": {
      "Name": "api.shop.com", "Type": "A", "SetIdentifier": "v2", "Weight": 5,
      "AliasTarget": { "HostedZoneId": "ZP97RAFLXTNZK",
        "DNSName": "alb-v2.ap-south-1.elb.amazonaws.com", "EvaluateTargetHealth": true } } }
] }
EOF
aws route53 change-resource-record-sets --hosted-zone-id Z123 --change-batch file://change.json

dig +short api.shop.com          # what the world sees
dig +trace api.shop.com          # the whole path, from the root servers`), [
    Q('What is the difference between a CNAME and an alias record?', 'A CNAME maps one name to another for any target, is billed per query, and cannot be used at the zone apex. An alias works only for AWS targets, is free for them, and works at the apex.'),
    Q('Latency routing or geolocation routing?', 'Latency sends users to the Region with the lowest measured delay. Geolocation decides by where the user is, regardless of speed, for content rights, language or compliance.'),
    Q('You changed a record, but some users still reach the old server. Why?', 'Resolvers and browsers have cached the old answer until its TTL expires. Keep the old server running for at least that time.'),
  ]),

  cloudfront: D([
    '**What happens on a request:** the user connects to a nearby edge location. If the object is there (*hit*), it is returned at once. If not (*miss*), the edge asks a regional cache and then the *origin* (S3, an ALB or any HTTP server), stores the answer, and sends it.',
    '**The cache key** decides what counts as "the same" object. By default it is the host and path. Every header, cookie or query string you add creates more variants and lowers the hit ratio. Include only what really changes the response.',
    '**Behaviours** apply different rules per path: `/static/*` cached for a year, `/api/*` not cached and passed to the load balancer. Even uncached traffic gains, because TLS ends near the user and the edge uses warm connections to the origin.',
    '**Prefer new names to invalidation.** Build files as `app.9f3c2.js` with `Cache-Control: max-age=31536000, immutable`, and serve `index.html` with `no-cache`. A deployment then needs no invalidation, and users never get old JavaScript with new HTML.',
    '**Code at the edge:** *CloudFront Functions* for tiny, sub-millisecond work such as redirects and headers; *Lambda@Edge* for heavier logic with network access.',
  ], C('Cache headers, plus a function that rewrites SPA routes', 'js', `// deploy: long cache for hashed files, none for HTML
// aws s3 sync dist s3://shop-web --exclude index.html \\
//   --cache-control "public,max-age=31536000,immutable"
// aws s3 cp dist/index.html s3://shop-web/ --cache-control "no-cache"

// CloudFront Function, viewer request
function handler(event) {
  var req = event.request;
  // a single-page app: /orders/42 has no file, so return index.html
  if (!req.uri.includes('.')) req.uri = '/index.html';
  return req;
}

// is it cached? look at the response header
// curl -sI https://shop.com/app.9f3c2.js | grep -i x-cache
//   x-cache: Hit from cloudfront`), [
    Q('How do you serve a private S3 bucket through CloudFront?', 'Keep Block Public Access on, create an Origin Access Control, and add a bucket policy that allows the CloudFront service principal only for that distribution’s ARN.'),
    Q('Your cache hit ratio is 10%. What do you look at?', 'The cache key (cookies, headers and query strings that vary without need), short or missing `Cache-Control` headers, and content that is really personal. Origin Shield also helps when there are many edge locations.'),
    Q('How do users get a new version immediately after a deployment?', 'Use hashed file names with a long cache time and serve the HTML with `no-cache`. Use invalidation only for emergencies.'),
  ]),

  acm: D([
    '**What a certificate proves:** that the server holds the private key for this domain, as confirmed by an authority the browser trusts. TLS then creates a shared session key, so that all data is encrypted and cannot be changed on the way.',
    '**DNS validation is the right choice.** You add one CNAME record. As long as it stays there and the certificate is in use, ACM renews it automatically, forever. With email validation somebody must click a link each time, and one day nobody does.',
    '**The Region trap:** a certificate for CloudFront must be created in **us-east-1**, whatever Region your app is in. A certificate for an ALB must be in the same Region as the ALB.',
    '**Where it works:** on ALB, NLB, CloudFront, API Gateway and similar services. The normal free public certificate does not give you its private key, so it cannot be copied to Nginx on EC2. For that use an exportable certificate (paid) or Let’s Encrypt.',
  ], C('Certificate with automatic DNS validation', 'hcl', `resource "aws_acm_certificate" "web" {
  provider                  = aws.us_east_1        # required for CloudFront
  domain_name               = "shop.com"
  subject_alternative_names = ["*.shop.com"]       # covers a.shop.com, not a.b.shop.com
  validation_method         = "DNS"
  lifecycle { create_before_destroy = true }
}

resource "aws_route53_record" "validation" {
  for_each = { for o in aws_acm_certificate.web.domain_validation_options : o.domain_name => o }
  zone_id  = var.zone_id
  name     = each.value.resource_record_name
  type     = each.value.resource_record_type
  records  = [each.value.resource_record_value]
  ttl      = 300
  allow_overwrite = true
}
# check from outside:
# openssl s_client -connect shop.com:443 -servername shop.com </dev/null | openssl x509 -noout -dates`), [
    Q('Why does your certificate not appear in the CloudFront settings?', 'It is in the wrong Region. CloudFront accepts ACM certificates only from us-east-1.'),
    Q('Why did an ACM certificate not renew?', 'The DNS validation record was removed, a CAA record blocks Amazon, the certificate is not attached to any service, or it uses email validation or was imported. Imported certificates are never renewed by ACM.'),
    Q('Where should TLS end: at the load balancer or at the app?', 'Usually at the load balancer or CloudFront, for simple certificate handling and routing. If rules require encryption inside the network as well, encrypt again from the load balancer to the target.'),
  ]),

  alb: D([
    '**The path of a request:** a *listener* accepts it on a port, *rules* are checked by priority, and the first match sends it to a *target group*, where a healthy target is chosen by round robin or least outstanding requests.',
    '**One ALB, many services.** Host rules (`api.shop.com`) and path rules (`/orders/*`) let one load balancer serve several applications. This is cheaper and simpler than one per service.',
    '**Weighted target groups** give you safe releases: send 5% to the new version, watch the error rate, then raise it. That is how blue/green and canary deployments work behind an ALB.',
    '**Learn the error codes.** *502*: the target answered badly or closed the connection. *503*: no healthy target. *504*: the target was too slow. `HTTPCode_ELB_5XX` counts errors made by the load balancer, and `HTTPCode_Target_5XX` those made by your app.',
  ], C('Canary: 5% of traffic to the new version', 'bash', `aws elbv2 modify-listener --listener-arn "$LISTENER" \\
  --default-actions '[{ "Type": "forward", "ForwardConfig": { "TargetGroups": [
      { "TargetGroupArn": "'"$BLUE"'",  "Weight": 95 },
      { "TargetGroupArn": "'"$GREEN"'", "Weight": 5 } ] } }]'

# who is healthy, and if not, why?
aws elbv2 describe-target-health --target-group-arn "$GREEN" \\
  --query 'TargetHealthDescriptions[].[Target.Id,TargetHealth.State,TargetHealth.Reason]' --output table

# in Express: trust the proxy, so req.ip is the real client
# app.set('trust proxy', 1);
# server.keepAliveTimeout = 65_000;   // longer than the ALB idle timeout (60 s)`), [
    Q('What makes a good health check?', 'A fast endpoint that shows this instance can serve requests. Include checks of what is local to the instance. Do not fail because a shared dependency is down, or all targets are removed at once.'),
    Q('How do sticky sessions work, and should you use them?', 'The ALB sets a cookie that ties a user to one target. It helps legacy apps with local sessions, but creates uneven load and loses sessions when the target goes away. Prefer shared session storage.'),
    Q('How does the app learn the client’s IP address and protocol?', 'From the `X-Forwarded-For` and `X-Forwarded-Proto` headers, which should be trusted only when requests really come from the load balancer.'),
  ]),

  'auto-scaling': D([
    '**Three numbers and a template.** An Auto Scaling group keeps the instance count between *minimum* and *maximum*, near the *desired* number. The *launch template* says how to create one. It also replaces instances that fail health checks, so it is useful even with a fixed size.',
    '**Target tracking is the best default:** "keep average CPU at 50%". AWS creates the alarms and calculates how many to add. *Step scaling* gives finer control, *scheduled scaling* handles known peaks, and *predictive scaling* learns daily patterns.',
    '**Reaction time is the weak point.** Metric delay, alarm, boot and app start easily add up to 3–5 minutes. Keep some headroom (target 50%, not 90%), use prebuilt AMIs, and consider a *warm pool* of stopped, prepared instances.',
    '**Lifecycle hooks** pause an instance before it joins (load data) or before it leaves (finish jobs, upload logs). For releases, *instance refresh* replaces the fleet in steps and can roll back when an alarm fires.',
    '**Choose a metric that follows demand.** For queue workers CPU says little; scale on *backlog per instance* (messages divided by workers).',
  ], C('Target tracking plus a scheduled peak', 'bash', `aws autoscaling put-scaling-policy --auto-scaling-group-name web \\
  --policy-name cpu50 --policy-type TargetTrackingScaling \\
  --target-tracking-configuration '{
    "PredefinedMetricSpecification": { "PredefinedMetricType": "ASGAverageCPUUtilization" },
    "TargetValue": 50 }'

# the sale starts at 10:00: be ready ten minutes earlier
aws autoscaling put-scheduled-update-group-action --auto-scaling-group-name web \\
  --scheduled-action-name sale --start-time 2026-10-10T09:50:00Z \\
  --min-size 12 --desired-capacity 12 --max-size 40

# roll out a new launch template version, keeping 90% healthy
aws autoscaling start-instance-refresh --auto-scaling-group-name web \\
  --preferences '{ "MinHealthyPercentage": 90, "InstanceWarmup": 90, "AutoRollback": true }'`), [
    Q('Your group adds and removes instances all the time. How do you fix it?', 'This is called flapping. Use target tracking, increase the instance warm-up time, scale in more slowly than out, and check that the metric really falls when you add capacity.'),
    Q('How do you scale workers that read from SQS?', 'Calculate backlog per instance: `ApproximateNumberOfMessagesVisible / running workers`. Track a target based on the acceptable delay divided by the processing time per message.'),
    Q('What is the difference between EC2 and ELB health checks in a group?', 'EC2 checks see only whether the machine is running. ELB checks see whether the app answers. Turn on ELB checks, or a crashed app on a healthy machine is never replaced.'),
  ]),

  rds: D([
    '**What "managed" covers:** installation, minor version patches, backups, failover, storage growth and monitoring. **What stays yours:** the schema, indexes, slow queries, connection handling, and choosing the size.',
    '**Multi-AZ and read replicas solve different problems.** A *Multi-AZ standby* is a synchronous copy for failover and serves no traffic. A *read replica* is an asynchronous copy that serves reads and can lag. (The newer *Multi-AZ cluster* has two standbys that can be read.)',
    '**Aurora** separates compute from storage: six copies of the data over three AZs, replicas that share that storage and usually lag by milliseconds, failover often within about 30 seconds, and a serverless option that adjusts its size. It costs more per hour than plain RDS.',
    '**Connections are limited** by memory. PostgreSQL uses a process for each one. Many Lambda functions or containers will use them all up. Keep pools small and put **RDS Proxy** in between, which also makes failover smoother.',
    '**Backups:** automated ones allow a restore to any second within up to 35 days. A restore always creates a **new** instance with a new address, so practise the switch.',
  ], C('Connect safely from Node.js, and restore to a point in time', 'js', `import pg from 'pg';
import { readFileSync } from 'node:fs';

export const pool = new pg.Pool({
  host: process.env.DB_HOST,                 // the endpoint name, never an IP address
  database: 'shop', user: 'app', password: await getSecret('shop/db'),
  max: 10,                                   // per container: 20 containers = 200 connections
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 3_000,            // fail fast during a failover
  ssl: { ca: readFileSync('./global-bundle.pem', 'utf8') },
});
pool.on('error', (e) => log.warn(e, 'idle client lost'));    // happens during a failover

// "Somebody deleted the customers at 14:32":
// aws rds restore-db-instance-to-point-in-time \\
//   --source-db-instance-identifier shop \\
//   --target-db-instance-identifier shop-restored \\
//   --restore-time 2026-05-01T14:31:00Z`), [
    Q('Multi-AZ or read replica?', 'Multi-AZ for availability: synchronous, automatic failover, no reads on the standby of an instance deployment. Read replica for scaling reads: asynchronous, may lag, promoted by hand. Many systems use both.'),
    Q('The database has "too many connections". What do you do?', 'Find who opens them, reduce the pool size per process, close idle ones, and add RDS Proxy or PgBouncer. Raising `max_connections` alone only moves the problem to memory.'),
    Q('RDS or Aurora?', 'RDS for simple needs, lower cost and more engines. Aurora for faster failover, many low-lag replicas, automatic storage growth, or global replication.'),
  ]),

  dynamodb: D([
    '**The partition key decides where an item lives.** It is hashed, and the result selects a partition. An optional *sort key* keeps items with the same partition key in order, so that one `Query` can return "all orders of customer 7, newest first".',
    '**Design from the questions, not from the entities.** List your access patterns first, then create keys that answer each with one `GetItem` or `Query`. There are no joins, so related items are often stored together in one table (*single-table design*).',
    '**Hot partitions:** one partition supports about 3,000 read units and 1,000 write units per second. A key such as `status = "active"` or today’s date sends all traffic to one place. Choose a key with many values, or add a random suffix to spread the writes.',
    '**Indexes.** A *global secondary index* (GSI) is a copy with other keys, updated asynchronously, so its reads are always eventually consistent. A *local secondary index* shares the partition key and must be created with the table.',
    '**`Scan` reads the whole table** and you pay for all of it; the filter is applied afterwards. If your app needs `Scan`, a key or index is missing. *Conditional writes* give you safe counters and "create only if it does not exist" without locks.',
  ], C('Single-table access patterns', 'js', `import { DynamoDBDocumentClient, QueryCommand, PutCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
const db = DynamoDBDocumentClient.from(client);

// PK = CUST#7   SK = PROFILE | ORDER#2026-05-01#9f3c

// 1. the latest 20 orders of a customer: one Query, already sorted
const { Items, LastEvaluatedKey } = await db.send(new QueryCommand({
  TableName: 'shop',
  KeyConditionExpression: 'PK = :c AND begins_with(SK, :o)',
  ExpressionAttributeValues: { ':c': 'CUST#7', ':o': 'ORDER#' },
  ScanIndexForward: false, Limit: 20,
}));

// 2. create only once (idempotent)
await db.send(new PutCommand({
  TableName: 'shop', Item: { PK: 'EVT#' + event.id, SK: 'SEEN', ttl: nowSec + 86_400 },
  ConditionExpression: 'attribute_not_exists(PK)',
}));

// 3. sell the last item exactly once, without a lock
await db.send(new UpdateCommand({
  TableName: 'shop', Key: { PK: 'SKU#42', SK: 'STOCK' },
  UpdateExpression: 'SET qty = qty - :n', ConditionExpression: 'qty >= :n',
  ExpressionAttributeValues: { ':n': 1 },
}));`), [
    Q('What is the difference between Query and Scan?', '`Query` reads only items with one partition key, optionally a range of sort keys. `Scan` reads every item in the table and filters afterwards, so its cost grows with the table.'),
    Q('What is a hot partition and how do you avoid it?', 'Too much traffic for one partition key value. Use a key with high cardinality, add a suffix to spread writes, cache hot reads with DAX, or change the model. Adaptive capacity helps, but cannot exceed the limit of a single partition.'),
    Q('When is DynamoDB the wrong choice?', 'When queries are ad hoc or need joins and aggregations, when access patterns are still unknown, or when data is relational and moderate in size. Use PostgreSQL there.'),
  ]),

  elasticache: D([
    '**Cache-aside is the standard pattern:** read the cache; on a miss read the database and store the result with a TTL; on a write, update the database and *delete* the key. Deleting is safer than updating, because two writers in parallel cannot leave an old value behind.',
    '**Three classic problems.** *Stampede*: a popular key expires and a thousand requests hit the database together; use a short lock or refresh early. *Penetration*: requests for ids that do not exist; cache the "not found" too, briefly. *Avalanche*: many keys expire at once; add random jitter to the TTL.',
    '**Engines:** *Valkey* and *Redis OSS* offer data structures (hashes, sorted sets, streams), replication and persistence. *Memcached* is a simple multi-threaded key-value cache. Valkey is the open-source continuation of Redis and is priced lower on ElastiCache.',
    '**It is more than a cache:** sorted sets make leaderboards, `INCR` with an expiry makes rate limiters, `SET NX` makes simple locks, and hashes hold sessions.',
    '**Assume it can vanish.** Your app must work, more slowly, with an empty cache, and the database must survive that. Set a `maxmemory-policy` such as `allkeys-lru`, and watch evictions and hit rate.',
  ], C('Cache-aside with jitter and stampede protection', 'js', `const TTL = 300;

export async function getProduct(id) {
  const key = \`product:v2:\${id}\`;                         // the version makes format changes safe
  const hit = await redis.get(key);
  if (hit !== null) return hit === 'null' ? null : JSON.parse(hit);

  // only one request rebuilds the value
  const token = crypto.randomUUID();
  const got = await redis.set(\`lock:\${key}\`, token, { NX: true, PX: 5_000 });
  if (!got) {
    await sleep(50 + Math.random() * 50);
    const again = await redis.get(key);
    if (again !== null) return again === 'null' ? null : JSON.parse(again);
  }

  const row = await db.product.find(id);
  const ttl = row ? TTL + Math.floor(Math.random() * 60) : 30;   // jitter; "not found" is short
  await redis.set(key, JSON.stringify(row ?? null), { EX: ttl });
  return row;                                                    // the lock expires by itself
}

export async function updateProduct(id, data) {
  await db.product.update(id, data);                             // 1. database
  await redis.del(\`product:v2:\${id}\`);                          // 2. then delete, not set
}`), [
    Q('What do you do when the cache is down?', 'Treat it as a miss: use a short timeout, catch the error and read the database. Protect the database with limits or load shedding, because it suddenly receives all traffic.'),
    Q('Cluster mode enabled or disabled?', 'Disabled: one shard with replicas, limited by one node’s memory and write rate. Enabled: data is split over many shards, so it scales, but multi-key operations need keys in the same slot (`{user:7}:cart`).'),
    Q('How do you keep the cache and the database consistent?', 'You cannot do it perfectly without a cost. Delete the key after the write commits and use a TTL as a safety net. For strict needs, read from the database, or invalidate from its change stream.'),
  ]),

  ecr: D([
    '**A registry holds repositories, and a repository holds image versions.** A *tag* such as `v1.4` is a movable label. A *digest* such as `sha256:9f3c…` identifies the exact content. Deploy by digest or by an immutable tag, and you always know what is running.',
    '**Layers are shared.** If ten images use the same base, it is stored and pulled once. A code change then uploads only a few megabytes. This is why the order of Dockerfile instructions matters.',
    '**Login uses IAM.** `get-login-password` returns a token that is valid for 12 hours. ECS and EKS nodes pull through their roles, so no registry password exists anywhere.',
    '**Housekeeping:** each push leaves old layers behind. A *lifecycle policy* deletes untagged images after some days and keeps only the last N. *Enhanced scanning* (Amazon Inspector) checks again when new vulnerabilities are published, and not only at push time.',
  ], C('Immutable tags, scanning and clean-up', 'bash', `aws ecr create-repository --repository-name shop \\
  --image-tag-mutability IMMUTABLE --image-scanning-configuration scanOnPush=true

aws ecr put-lifecycle-policy --repository-name shop --lifecycle-policy-text '{
  "rules": [
    { "rulePriority": 1, "description": "untagged after 7 days",
      "selection": { "tagStatus": "untagged", "countType": "sinceImagePushed",
                     "countUnit": "days", "countNumber": 7 },
      "action": { "type": "expire" } },
    { "rulePriority": 2, "description": "keep the last 50",
      "selection": { "tagStatus": "any", "countType": "imageCountMoreThan", "countNumber": 50 },
      "action": { "type": "expire" } } ] }'

aws ecr get-login-password | docker login --username AWS --password-stdin "$REG"
docker push "$REG/shop:$(git rev-parse --short HEAD)"

aws ecr describe-image-scan-findings --repository-name shop \\
  --image-id imageTag=9f3c2a1 --query 'imageScanFindings.findingSeverityCounts'`), [
    Q('What is the difference between a tag and a digest?', 'A tag is a name that can be moved to another image, unless immutability is on. A digest is the hash of the content and never changes meaning.'),
    Q('How do private tasks pull images without a NAT gateway?', 'Through interface endpoints for `ecr.api` and `ecr.dkr`, a gateway endpoint for S3 (where the layers are stored), and an endpoint for CloudWatch Logs.'),
    Q('A critical vulnerability is found in your base image. What now?', 'Update the base tag, rebuild, test, push and redeploy every service using it. Automate it with Dependabot or Renovate and a regular rebuild, so that this is routine.'),
  ]),

  ecs: D([
    '**Four words:** a *task definition* is the recipe (image, CPU, memory, ports, roles). A *task* is one running copy. A *service* keeps N tasks running and connects them to a load balancer. A *cluster* is the logical place where they run.',
    '**How a rolling deployment works:** with minimum 100% and maximum 200%, ECS starts new tasks, waits until they pass health checks, then drains and stops the old ones. The *deployment circuit breaker* goes back automatically if new tasks keep failing.',
    '**Tasks have their own network interface** (`awsvpc` mode), so each has an IP address and a security group, as a server would. Plan subnets with enough addresses.',
    '**Finding a crash:** look at the *stopped reason* and exit code of the task. `137` means it was killed, usually out of memory. `1` is your app’s own error. "ResourceInitializationError" is normally about a missing network route or role for pulling images or secrets.',
  ], C('Task definition: the parts that matter', 'json', `{
  "family": "shop",
  "requiresCompatibilities": ["FARGATE"],
  "networkMode": "awsvpc",
  "cpu": "512", "memory": "1024",
  "runtimePlatform": { "cpuArchitecture": "ARM64", "operatingSystemFamily": "LINUX" },
  "executionRoleArn": "arn:aws:iam::123456789012:role/ecs-execution",
  "taskRoleArn": "arn:aws:iam::123456789012:role/shop-app",
  "containerDefinitions": [{
    "name": "web",
    "image": "123456789012.dkr.ecr.ap-south-1.amazonaws.com/shop:9f3c2a1",
    "portMappings": [{ "containerPort": 3000 }],
    "secrets": [{ "name": "DB_PASSWORD", "valueFrom": "arn:aws:ssm:ap-south-1:123456789012:parameter/shop/prod/db-password" }],
    "healthCheck": { "command": ["CMD-SHELL", "curl -f http://localhost:3000/healthz || exit 1"], "startPeriod": 20 },
    "stopTimeout": 60,
    "logConfiguration": { "logDriver": "awslogs", "options": {
      "awslogs-group": "/ecs/shop", "awslogs-region": "ap-south-1", "awslogs-stream-prefix": "web" } }
  }]
}`), [
    Q('What is the difference between a task and a service?', 'A task is one run of a task definition and may simply end, as a batch job does. A service keeps the wanted number of tasks alive, replaces failed ones, performs deployments and registers them with a load balancer.'),
    Q('How do services find each other in ECS?', 'Through an internal load balancer, or ECS Service Connect / Cloud Map, which provide names such as `http://orders:3000`.'),
    Q('Tasks start and stop in a loop. How do you debug it?', 'Read the stopped reason and exit code, then the container logs. Usual causes: the app crashes on missing configuration, the health check fails because the grace period is too short, too little memory, or the image or secrets cannot be fetched.'),
  ]),

  fargate: D([
    '**Fargate is not an orchestrator.** ECS or EKS decides *what* runs; Fargate is *where* it runs: capacity with no servers for you to see or patch. Each task is isolated in its own small virtual machine.',
    '**You pay for the CPU and memory you ask for,** per second with a one-minute minimum, not for what you use. An oversized task is wasted money, so check Container Insights and adjust.',
    '**Compared with EC2:** more expensive per unit at constant full load, but no unused half-empty hosts, no patching and no capacity planning. *Fargate Spot* is up to about 70% cheaper for work that can be interrupted.',
    '**Limits to know:** up to 16 vCPU and 120 GB per task, no GPUs, no privileged containers, no daemon per host. The image is pulled at each start, so a smaller image means faster scaling.',
  ], C('Mix regular and Spot capacity', 'bash', `# two tasks always on regular Fargate, the rest 3:1 on Spot
aws ecs create-service --cluster prod --service-name worker \\
  --task-definition worker:12 --desired-count 10 \\
  --capacity-provider-strategy \\
      capacityProvider=FARGATE,base=2,weight=1 \\
      capacityProvider=FARGATE_SPOT,weight=3 \\
  --network-configuration 'awsvpcConfiguration={subnets=[subnet-a,subnet-b],securityGroups=[sg-worker],assignPublicIp=DISABLED}' \\
  --deployment-configuration 'deploymentCircuitBreaker={enable=true,rollback=true}'

# open a shell in a running task (ECS Exec must be enabled on the service)
aws ecs execute-command --cluster prod --task "$TASK" --container web \\
  --interactive --command "/bin/sh"

# a one-off job, such as a database migration
aws ecs run-task --cluster prod --launch-type FARGATE --task-definition migrate:12 \\
  --network-configuration 'awsvpcConfiguration={subnets=[subnet-a],securityGroups=[sg-worker]}'`), [
    Q('Fargate or EC2 for ECS?', 'Fargate for small teams, variable load and strong isolation. EC2 for GPUs, special kernel settings, very large steady workloads, or heavy use of Reserved capacity.'),
    Q('Fargate or Lambda?', 'Lambda for short, event-driven work under 15 minutes that may scale to zero. Fargate for long-running processes, WebSockets, constant traffic, or more CPU and memory.'),
    Q('A Fargate Spot task is reclaimed. What happens?', 'It receives `SIGTERM` with a two-minute warning. The app should stop taking work and finish or return what it has; the service then starts a replacement when capacity exists.'),
  ]),

  eks: D([
    '**What AWS runs and what you run.** AWS operates the *control plane* (API server, etcd) over several zones, for an hourly fee per cluster. You run the *worker nodes*: managed node groups, Karpenter, Fargate, or EKS Auto Mode, where AWS handles more of it.',
    '**Desired state is the core idea.** You declare "three copies of this image" and controllers keep comparing reality with that and correcting it. If a node dies, its pods are created elsewhere without anybody acting.',
    '**The main objects:** a *Pod* is one or more containers together. A *Deployment* manages copies and rolling updates. A *Service* gives them a stable name. An *Ingress* creates an ALB through the AWS Load Balancer Controller.',
    '**Permissions for pods:** use *EKS Pod Identity* or *IRSA* to connect a Kubernetes service account to an IAM role. Without it, every pod on a node shares that node’s role.',
    '**The real cost is people.** Upgrades several times a year, add-ons, policies and monitoring all need attention. Choose EKS because you need Kubernetes, not because it is popular.',
  ], C('A production-minded Deployment', 'yaml', `apiVersion: apps/v1
kind: Deployment
metadata: { name: shop }
spec:
  replicas: 3
  strategy: { rollingUpdate: { maxUnavailable: 0, maxSurge: 1 } }
  selector: { matchLabels: { app: shop } }
  template:
    metadata: { labels: { app: shop } }
    spec:
      serviceAccountName: shop                # linked to an IAM role
      topologySpreadConstraints:              # spread over zones
        - maxSkew: 1
          topologyKey: topology.kubernetes.io/zone
          whenUnsatisfiable: ScheduleAnyway
          labelSelector: { matchLabels: { app: shop } }
      containers:
        - name: web
          image: 123456789012.dkr.ecr.ap-south-1.amazonaws.com/shop:9f3c2a1
          ports: [{ containerPort: 3000 }]
          resources:
            requests: { cpu: 250m, memory: 256Mi }   # used for scheduling
            limits: { memory: 512Mi }                # above this: OOMKilled
          readinessProbe: { httpGet: { path: /ready, port: 3000 } }    # may it get traffic?
          livenessProbe:  { httpGet: { path: /healthz, port: 3000 }, initialDelaySeconds: 15 }`), [
    Q('What is the difference between readiness and liveness probes?', 'If readiness fails, the pod receives no traffic but keeps running. If liveness fails, the container is restarted. Checking the database in a liveness probe is a mistake: one outage would restart every pod.'),
    Q('What scales what in EKS?', 'The Horizontal Pod Autoscaler changes the number of pods. Karpenter or Cluster Autoscaler changes the number of nodes when pods cannot be scheduled. KEDA scales on events, such as queue length.'),
    Q('A pod is in CrashLoopBackOff. What do you do?', '`kubectl describe pod` for events and exit code, `kubectl logs --previous` for the last crash. Common causes: missing configuration, a wrong command, too little memory, or a liveness probe that is too strict.'),
  ]),

  lambda: D([
    '**The life of an execution environment.** *Init*: download the code, start the runtime, run everything outside the handler. This is the **cold start**. *Invoke*: run the handler. Afterwards the environment is frozen and reused, so clients and connections created outside the handler stay available.',
    '**One environment handles one request at a time.** A hundred requests at once need a hundred environments. The default limit is 1,000 concurrent executions per Region. *Reserved concurrency* both guarantees and limits a function; *provisioned concurrency* keeps environments warm.',
    '**Memory also buys CPU.** At about 1,769 MB you get one full vCPU. A function with 512 MB that takes 2 s may take 0.5 s with 2 GB: the price is the same and it is four times faster. Measure with the AWS Lambda Power Tuning tool.',
    '**Three ways to be invoked.** *Synchronous* (API Gateway): the caller sees the error and must retry. *Asynchronous* (S3, SNS, EventBridge): Lambda retries twice, then sends it to a failure destination. *Polling* (SQS, Kinesis): Lambda reads batches for you.',
    '**Limits:** 15 minutes, 10 GB of memory, 6 MB for a synchronous request or response, and 250 MB unzipped code (10 GB as a container image).',
  ], C('Reuse, idempotency and partial batch failures', 'js', `import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb';

// outside the handler: runs once per environment, then reused
const db = DynamoDBDocumentClient.from(new DynamoDBClient({}));

export const handler = async (event, context) => {
  const failures = [];
  for (const record of event.Records) {
    try {
      const msg = JSON.parse(record.body);
      if (await alreadyDone(msg.id)) continue;           // delivered twice? skip it
      await sendEmail(msg);
      await markDone(msg.id);
    } catch (err) {
      console.error(JSON.stringify({ requestId: context.awsRequestId, id: record.messageId, err: String(err) }));
      failures.push({ itemIdentifier: record.messageId });
    }
  }
  return { batchItemFailures: failures };                // only these come back
};

const markDone = (id) => db.send(new PutCommand({
  TableName: process.env.DONE, Item: { id, ttl: Math.floor(Date.now() / 1000) + 86_400 } }));`), [
    Q('What is a cold start, and how do you reduce it?', 'The time to create a new environment and run the init code. Reduce it with small packages, fewer imports, more memory, SnapStart for supported runtimes, or provisioned concurrency for latency-critical paths.'),
    Q('How does Lambda handle database connections?', 'Each environment keeps its own, so a spike can open hundreds. Create the client outside the handler with a pool size of 1, use RDS Proxy, limit concurrency, or use DynamoDB or an HTTP data API.'),
    Q('A Lambda function times out after 3 seconds. Why?', 'Three seconds is the default timeout. Also check whether it is in a VPC without a NAT gateway or endpoint, waiting for a network call that can never succeed.'),
  ]),

  'api-gateway': D([
    '**A front door with staff.** It ends TLS, checks identity, limits rates, validates requests, routes to a backend and logs. Your function receives only requests that passed.',
    '**Three kinds.** *HTTP API*: cheaper and faster, with JWT authorisers and CORS; the default choice. *REST API*: more features, such as API keys with usage plans, request validation, caching, WAF and private endpoints. *WebSocket API*: two-way connections, where each message invokes a route.',
    '**Authorisation options:** IAM signatures (between services), a Cognito or other JWT authoriser (users), or a Lambda authoriser (your own logic, with a cached result).',
    '**Throttling protects your backend.** Limits exist per account, stage and route, and the client receives `429`. *Usage plans* give each customer an API key with its own quota. API keys identify customers; they are not authentication.',
    '**Limits that surprise people:** a default integration timeout of 29–30 seconds and a 10 MB payload. For long jobs return `202 Accepted` with a job id; for large files use a presigned S3 URL.',
  ], C('HTTP API with JWT authorisation (SAM)', 'yaml', `Resources:
  Api:
    Type: AWS::Serverless::HttpApi
    Properties:
      CorsConfiguration:
        AllowOrigins: ['https://shop.com']
        AllowMethods: [GET, POST]
        AllowHeaders: [authorization, content-type]
      Auth:
        DefaultAuthorizer: Users
        Authorizers:
          Users:
            IdentitySource: $request.header.Authorization
            JwtConfiguration:
              issuer: !Sub https://cognito-idp.\${AWS::Region}.amazonaws.com/\${Pool}
              audience: [!Ref WebClient]
      DefaultRouteSettings: { ThrottlingRateLimit: 100, ThrottlingBurstLimit: 200 }

  Orders:
    Type: AWS::Serverless::Function
    Properties:
      Handler: orders.handler
      Runtime: nodejs22.x
      Events:
        List: { Type: HttpApi, Properties: { ApiId: !Ref Api, Path: /orders, Method: get } }

# in the handler, the verified user:
#   const userId = event.requestContext.authorizer.jwt.claims.sub;`), [
    Q('HTTP API or REST API?', 'HTTP API by default: lower price and latency. REST API when you need usage plans, API keys, request validation, caching, WAF integration or private APIs.'),
    Q('A request needs two minutes. How do you design it?', 'Accept it, put a job in SQS or start a Step Functions execution, and return `202` with an id. The client polls a status endpoint or is told through a WebSocket or webhook.'),
    Q('API Gateway or ALB in front of Lambda?', 'API Gateway for API features: authorisers, throttling, usage plans. ALB when you already have one or have very high constant traffic, where its price per request is lower.'),
  ]),

  sqs: D([
    '**The message life cycle:** a consumer *receives* a message, which becomes invisible to others for the *visibility timeout* (30 seconds by default). If the consumer *deletes* it, it is finished. If it crashes, the message reappears and is tried again.',
    '**Set the visibility timeout longer than your processing time,** or a slow message is processed twice in parallel. For Lambda, AWS recommends at least six times the function timeout. Long jobs can extend it while they work.',
    '**Standard or FIFO.** *Standard*: almost unlimited throughput, at-least-once delivery, order not guaranteed. *FIFO*: strict order within a *message group* and removal of duplicates within five minutes, with lower throughput. Use the customer or order id as the group, not one constant value, or everything runs one at a time.',
    '**Long polling** (`WaitTimeSeconds = 20`) waits for a message instead of returning empty at once. It reduces cost and delay, and should always be on.',
    '**Dead-letter queue:** after `maxReceiveCount` attempts the message is moved aside, so one broken message cannot block or repeat for ever. Alarm on its depth, fix the cause, and *redrive* the messages back.',
  ], C('A robust worker loop', 'js', `import { SQSClient, ReceiveMessageCommand, DeleteMessageCommand, ChangeMessageVisibilityCommand } from '@aws-sdk/client-sqs';
const sqs = new SQSClient({}); const QueueUrl = process.env.QUEUE_URL;
let running = true;
process.on('SIGTERM', () => { running = false; });          // finish, then stop

while (running) {
  const { Messages = [] } = await sqs.send(new ReceiveMessageCommand({
    QueueUrl, MaxNumberOfMessages: 10, WaitTimeSeconds: 20, VisibilityTimeout: 60,
  }));

  await Promise.all(Messages.map(async (m) => {
    // still working? tell SQS before the 60 s are over
    const beat = setInterval(() => sqs.send(new ChangeMessageVisibilityCommand({
      QueueUrl, ReceiptHandle: m.ReceiptHandle, VisibilityTimeout: 60 })).catch(() => {}), 30_000);
    try {
      await handleOnce(JSON.parse(m.Body));                  // must be idempotent
      await sqs.send(new DeleteMessageCommand({ QueueUrl, ReceiptHandle: m.ReceiptHandle }));
    } catch (e) {
      log.error(e);                                          // not deleted, so it will come back
    } finally { clearInterval(beat); }
  }));
}`), [
    Q('Why can a message be processed twice?', 'Delivery is at least once: the consumer may crash after the work but before the delete, or the visibility timeout may expire. Make the handler idempotent.'),
    Q('SQS, SNS, EventBridge or Kafka?', 'SQS: one group of workers takes jobs from a queue. SNS: push one message to many subscribers. EventBridge: route events by content between services. Kafka or Kinesis: an ordered, replayable log for many independent readers and high volume.'),
    Q('The queue keeps growing. What do you do?', 'Compare the arrival and processing rates. Add consumers (scale on backlog), increase the batch size, look for slow dependencies or poison messages, and check the age of the oldest message against your target.'),
  ]),

  sns: D([
    '**Publish once, deliver to many.** The publisher knows only the topic. Subscribers can be SQS queues, Lambda functions, HTTPS endpoints, email, SMS and mobile push.',
    '**Fan-out: SNS + SQS** is the pattern to remember. If SNS calls a service directly and it is down for long, the message can be lost after the retries. With a queue per subscriber, each keeps its own copy, works at its own speed and has its own dead-letter queue.',
    '**Filter policies** let a subscriber receive only what it wants, for example `{"type": ["refund"]}`. Unwanted messages are never delivered, so you neither process nor pay for them.',
    '**SNS stores nothing for later.** A subscriber added tomorrow does not get today’s messages (FIFO topics can archive and replay). If you need history, use EventBridge archive or a stream.',
    '**Alerts:** CloudWatch alarms publish to SNS, which notifies email, Slack (through Amazon Q Developer in chat applications) or PagerDuty.',
  ], C('Fan-out with filters', 'hcl', `resource "aws_sns_topic" "orders" { name = "orders" }
resource "aws_sqs_queue" "email" { name = "orders-email" }

resource "aws_sns_topic_subscription" "email" {
  topic_arn            = aws_sns_topic.orders.arn
  protocol             = "sqs"
  endpoint             = aws_sqs_queue.email.arn
  raw_message_delivery = true                             # body without the SNS envelope
  filter_policy        = jsonencode({ type = ["placed", "shipped"] })
}

# often forgotten: the queue must allow this topic to send to it
resource "aws_sqs_queue_policy" "email" {
  queue_url = aws_sqs_queue.email.id
  policy = jsonencode({
    Version   = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Principal = { Service = "sns.amazonaws.com" }
      Action    = "sqs:SendMessage"
      Resource  = aws_sqs_queue.email.arn
      Condition = { ArnEquals = { "aws:SourceArn" = aws_sns_topic.orders.arn } }
    }]
  })
}
# publish:
# aws sns publish --topic-arn "$T" --message '{"id":42}' \\
#   --message-attributes '{"type":{"DataType":"String","StringValue":"placed"}}'`), [
    Q('Why put SQS between SNS and a consumer?', 'The queue stores messages while the consumer is down or slow, allows batching and retries, and isolates subscribers from each other.'),
    Q('SNS or EventBridge?', 'SNS for very high throughput, low latency, and SMS, email or push. EventBridge for routing on the content of events, many AWS and SaaS sources, schemas, and archive with replay.'),
    Q('Messages do not arrive in the subscribed queue. What do you check?', 'The queue policy must allow the topic, the filter policy may exclude them (attributes or body?), an encrypted queue needs a KMS key that SNS may use, and the subscription must be confirmed.'),
  ]),

  eventbridge: D([
    '**An event is a fact:** "OrderPlaced", with a source, a type and details. Producers put it on a *bus*. *Rules* compare each event with a *pattern* and send matches to up to five *targets*. Producers never learn who listens.',
    '**Patterns look inside the event:** match by type, by a value in the details, by prefix, by numeric range, or by "anything but". So "orders above ₹10,000 from India" needs no code.',
    '**Three related features.** *Scheduler* runs a target once or on a cron schedule, with time zones. *Pipes* connects one source (SQS, DynamoDB stream) to one target with filtering and enrichment. *Archive and replay* keeps events and sends them again, for example after you fix a bug.',
    '**Delivery is at least once,** with retries for up to 24 hours. Add a dead-letter queue to each target, and make consumers idempotent. Order is not guaranteed.',
    '**Treat events as a public contract.** Include an id, a time and a version, add fields but do not rename or remove them, and publish what *happened* ("OrderPlaced") rather than commands ("SendEmail").',
  ], C('Publish an event, match it by content', 'js', `import { EventBridgeClient, PutEventsCommand } from '@aws-sdk/client-eventbridge';
const bus = new EventBridgeClient({});

const res = await bus.send(new PutEventsCommand({ Entries: [{
  EventBusName: 'shop', Source: 'shop.orders', DetailType: 'OrderPlaced',
  Detail: JSON.stringify({ version: 1, eventId: crypto.randomUUID(), orderId: 42, total: 12500, country: 'IN' }),
}] }));
// the call can succeed while single entries fail!
if (res.FailedEntryCount) throw new Error(JSON.stringify(res.Entries));

/* rule pattern: large orders, not from test accounts
{
  "source": ["shop.orders"],
  "detail-type": ["OrderPlaced"],
  "detail": {
    "total": [{ "numeric": [">", 10000] }],
    "country": ["IN", "SG"],
    "account": [{ "anything-but": { "prefix": "test-" } }]
  }
}

schedule: every weekday at 09:00 in India
aws scheduler create-schedule --name daily-report \\
  --schedule-expression "cron(0 9 ? * MON-FRI *)" --schedule-expression-timezone Asia/Kolkata \\
  --flexible-time-window Mode=OFF --target '{"Arn":"…","RoleArn":"…"}' */`), [
    Q('What are the benefits and costs of event-driven design?', 'Loose coupling, independent teams and scaling, and easy new consumers. In return you get eventual consistency, duplicates, and flows that are harder to follow, so you need tracing and event documentation.'),
    Q('How do you run a job every night on AWS?', 'EventBridge Scheduler with a Lambda function or an ECS task as target, with a retry policy and a dead-letter queue, and an alarm if it did not run.'),
    Q('How do you make sure an event is published when the database commits?', 'Use the outbox pattern or a change stream such as DynamoDB Streams, so that the event follows from the committed data. Writing to both separately can lose one of them.'),
  ]),

  'step-functions': D([
    '**A workflow as a state machine:** you declare steps, and AWS keeps track of where each execution is, its input and output, retries and timers. If a server fails between steps, nothing is lost.',
    '**State types:** `Task` (do work), `Choice` (branch), `Parallel`, `Map` (repeat for each item), `Wait` (seconds or days, at no compute cost), `Succeed` and `Fail`. `Retry` and `Catch` replace the error handling you would otherwise write around each call.',
    '**Standard or Express.** *Standard*: up to one year, exactly-once execution of steps, full history, billed per state change. *Express*: up to five minutes, very high volume, at least once (asynchronous), billed by duration.',
    '**The saga pattern** fits perfectly: reserve stock → charge card → book courier. If the courier fails, `Catch` runs the compensating steps in reverse: refund, then release the stock.',
    '**Two features that save code:** direct *SDK integrations* call most AWS services without a Lambda function in between, and *callback tasks* pause until somebody returns a token, for example a manager approving.',
  ], C('An order saga in Amazon States Language', 'json', `{
  "StartAt": "ReserveStock",
  "States": {
    "ReserveStock": {
      "Type": "Task", "Resource": "arn:aws:lambda:…:reserve", "Next": "Charge"
    },
    "Charge": {
      "Type": "Task", "Resource": "arn:aws:lambda:…:charge",
      "TimeoutSeconds": 20,
      "Retry": [{ "ErrorEquals": ["GatewayTimeout"], "IntervalSeconds": 2,
                  "MaxAttempts": 3, "BackoffRate": 2, "JitterStrategy": "FULL" }],
      "Catch": [{ "ErrorEquals": ["States.ALL"], "ResultPath": "$.error", "Next": "ReleaseStock" }],
      "Next": "BookCourier"
    },
    "BookCourier": {
      "Type": "Task", "Resource": "arn:aws:lambda:…:courier",
      "Catch": [{ "ErrorEquals": ["States.ALL"], "ResultPath": "$.error", "Next": "Refund" }],
      "Next": "Done"
    },
    "Refund":       { "Type": "Task", "Resource": "arn:aws:lambda:…:refund",  "Next": "ReleaseStock" },
    "ReleaseStock": { "Type": "Task", "Resource": "arn:aws:lambda:…:release", "Next": "OrderFailed" },
    "OrderFailed":  { "Type": "Fail", "Error": "OrderFailed" },
    "Done":         { "Type": "Succeed" }
  }
}`), [
    Q('When do you choose Step Functions over SQS and Lambda?', 'When the order of steps, visible state, long waits, human approval or compensation matter. For independent background jobs a queue is simpler and cheaper.'),
    Q('Orchestration or choreography?', 'Orchestration has one coordinator: easy to see and change, but a central dependency. Choreography lets services react to events: looser, but the total flow is hidden. A common rule is orchestration within one domain and events between domains.'),
    Q('How do you wait for a human decision?', 'Use a task with `.waitForTaskToken`: send the token in an email or message, and when somebody clicks, an API calls `SendTaskSuccess` or `SendTaskFailure`. Waiting costs nothing.'),
  ]),

  cognito: D([
    '**Two separate parts.** A *user pool* is a directory: sign-up, passwords, MFA, social login, and it issues **JWTs**. An *identity pool* exchanges a login for temporary **AWS credentials**, so that a client may call S3, for example, directly. Most web apps need only the user pool.',
    '**Three tokens.** The *ID token* says who the user is, for your front end. The *access token* authorises API calls. The *refresh token* gets new ones. Your API should verify the access token: signature, issuer, client id and expiry.',
    '**The recommended login flow** is Authorization Code with **PKCE** through the hosted login pages. The password never passes through your code. Avoid the implicit flow.',
    '**Lambda triggers** customise it: check an invitation before sign-up, add claims to the token, or migrate users from an old system at their first login.',
    '**Know the limits before choosing it.** You cannot export password hashes, so leaving is difficult, some settings cannot be changed after creation, and it is regional. Groups give simple roles; put detailed permissions in your own database.',
  ], C('Verify a token in your API', 'js', `import { CognitoJwtVerifier } from 'aws-jwt-verify';

// downloads and caches the public keys; checks signature, issuer, expiry and client
const verifier = CognitoJwtVerifier.create({
  userPoolId: 'ap-south-1_AbC123', tokenUse: 'access', clientId: process.env.CLIENT_ID,
});

export async function requireUser(req, res, next) {
  const token = req.headers.authorization?.replace(/^Bearer /, '');
  if (!token) return res.status(401).json({ error: 'missing token' });
  try {
    const claims = await verifier.verify(token);
    req.user = { id: claims.sub, groups: claims['cognito:groups'] ?? [] };   // sub never changes
    next();
  } catch {
    res.status(401).json({ error: 'invalid token' });
  }
}

export const requireGroup = (g) => (req, res, next) =>
  req.user.groups.includes(g) ? next() : res.status(403).json({ error: 'forbidden' });

app.delete('/products/:id', requireUser, requireGroup('admins'), removeProduct);`), [
    Q('What is the difference between a user pool and an identity pool?', 'A user pool authenticates users and returns JWTs. An identity pool gives AWS credentials, tied to an IAM role, to users who are already authenticated.'),
    Q('Which token do you send to your API?', 'The access token. The ID token describes the user to the client. Your API verifies the signature with the pool’s public keys, and checks issuer, expiry, client id and scopes.'),
    Q('How do you sign a user out everywhere?', 'Revoke the refresh tokens with a global sign-out. Access tokens already issued remain valid until they expire, so keep their life short, or check a deny list for sensitive actions.'),
  ]),

  'secrets-manager': D([
    '**What it adds to encryption:** a place outside your code, access by IAM role, a record of every read, and above all **automatic rotation**.',
    '**How rotation works.** A schedule creates a new password, sets it in the database, tests it, and then moves the label `AWSCURRENT` to it. The old one stays as `AWSPREVIOUS`. With the *alternating users* strategy there are two database users, so that running connections do not break at the moment of change.',
    '**Your app must cooperate.** If it reads the secret once at start, rotation breaks it. Cache it for a few minutes, and when login fails, fetch it again and retry once.',
    '**Even better: no password.** RDS supports IAM database authentication with tokens valid for 15 minutes, and most AWS services need only a role. A secret that does not exist cannot leak.',
    '**Cost:** about $0.40 per secret per month plus a small amount per 10,000 calls. Put related values in one JSON secret, and cache them.',
  ], C('Cached secret with a retry after rotation', 'js', `import { SecretsManagerClient, GetSecretValueCommand } from '@aws-sdk/client-secrets-manager';
const sm = new SecretsManagerClient({});
const cache = new Map();

export async function secret(id, { fresh = false } = {}) {
  const hit = cache.get(id);
  if (!fresh && hit && Date.now() - hit.at < 5 * 60_000) return hit.value;
  const { SecretString } = await sm.send(new GetSecretValueCommand({ SecretId: id }));
  const value = JSON.parse(SecretString);          // { username, password, host }
  cache.set(id, { value, at: Date.now() });
  return value;
}

export async function connect() {
  try {
    return await open(await secret('shop/db'));
  } catch (e) {
    if (e.code !== '28P01') throw e;               // PostgreSQL: wrong password
    return open(await secret('shop/db', { fresh: true }));   // it has just been rotated
  }
}

// shell:
// aws secretsmanager rotate-secret --secret-id shop/db \\
//   --rotation-rules '{"ScheduleExpression":"rate(30 days)"}' --rotation-lambda-arn "$FN"`), [
    Q('How does rotation avoid downtime?', 'The previous version stays available during the change, and with alternating users the old login remains valid until the next rotation. The app caches briefly and re-reads on an authentication error.'),
    Q('Where should secrets never be?', 'In code, Git, container images, plain-text environment definitions, logs, front-end bundles or chat. Anything exposed there must be rotated, because deleting it is not enough.'),
    Q('How does a pod or container get a secret?', 'Through its role: ECS injects it from the task definition, EKS uses the Secrets Store CSI driver or External Secrets, or the app calls the API and caches the value.'),
  ]),

  kms: D([
    '**The key never leaves.** You send KMS a request, "encrypt this" or "decrypt this", and it works inside hardware security modules. You control *who may ask*, and every request is recorded in CloudTrail.',
    '**Envelope encryption** is the concept to explain in interviews. KMS encrypts at most 4 KB directly. For larger data, KMS creates a *data key*; you encrypt the file locally with it, store the *encrypted* data key next to the file, and forget the plain one. To read: ask KMS to decrypt the small key, then decrypt the file locally.',
    '**Three kinds of keys.** *AWS owned*: invisible and free. *AWS managed* (`aws/s3`): visible, but you cannot change the policy or share it. *Customer managed*: you control the policy, rotation, sharing and deletion, for about $1 a month.',
    '**Two locks on the door.** With a customer managed key, reading an S3 object needs both `s3:GetObject` *and* `kms:Decrypt`. "AccessDenied" although the bucket policy is correct is usually the second one.',
    '**Deleting a key destroys the data** encrypted with it, for ever. So deletion has a waiting period of 7 to 30 days. Disable a key first and see what breaks.',
  ], C('Envelope encryption by hand', 'js', `import { KMSClient, GenerateDataKeyCommand, DecryptCommand } from '@aws-sdk/client-kms';
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
const kms = new KMSClient({}); const KeyId = 'alias/shop';

export async function encrypt(plaintext, ctx) {
  // one plain copy to use now, one encrypted copy to store
  const { Plaintext: key, CiphertextBlob: wrapped } =
    await kms.send(new GenerateDataKeyCommand({ KeyId, KeySpec: 'AES_256', EncryptionContext: ctx }));
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', key, iv);
  const data = Buffer.concat([c.update(plaintext), c.final()]);
  key.fill(0);                                               // forget the plain key
  return { wrapped, iv, tag: c.getAuthTag(), data };
}

export async function decrypt({ wrapped, iv, tag, data }, ctx) {
  const { Plaintext: key } = await kms.send(new DecryptCommand({
    CiphertextBlob: wrapped, EncryptionContext: ctx }));      // must be the same context
  const d = createDecipheriv('aes-256-gcm', key, iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(data), d.final()]);
}
// encrypt(file, { tenant: '7' }) cannot be opened with { tenant: '8' }
// in real projects, prefer the AWS Encryption SDK`), [
    Q('Explain envelope encryption and its benefits.', 'Data is encrypted with a unique data key, and the data key with a KMS key. Large data stays local, so it is fast. One small KMS call opens it, each object has its own key, and access is controlled and logged centrally.'),
    Q('What happens to old data when a KMS key is rotated?', 'Automatic rotation creates new key material but keeps the old, under the same key id. Old data can still be decrypted and is not re-encrypted; new data uses the new material.'),
    Q('SSE-S3, SSE-KMS or client-side encryption?', 'SSE-S3 is the default: simple, with no key control. SSE-KMS adds key policies and an audit trail; turn on Bucket Keys to lower the cost. Client-side means that AWS never sees the plain data, but managing it is your job.'),
  ]),

  waf: D([
    '**It reads HTTP requests** before they reach CloudFront, an ALB, API Gateway or AppSync. A *web ACL* contains rules in priority order; each can allow, block, count, or present a CAPTCHA or silent challenge.',
    '**Begin with managed rule groups:** the common rule set, known bad inputs, SQL injection and the IP reputation list. Then add your own, such as a *rate-based rule* that blocks an IP address after 500 requests in five minutes on `/login`.',
    '**Always start in Count mode.** Real customers write things that look like attacks: a forum post about SQL, a surname with an apostrophe. Watch the logs for a week, exclude the rules that match them, and only then block.',
    '**WAF, Shield and security groups work at different layers.** Security groups look at IP addresses and ports. Shield Standard absorbs network floods automatically and is free. WAF looks at the content of HTTP requests.',
    '**It is one layer, not a repair.** It reduces noise and buys time when a new vulnerability appears. Parameterised queries and patched libraries are still necessary.',
  ], C('Managed rules plus a login rate limit', 'hcl', `resource "aws_wafv2_web_acl" "web" {
  name  = "web"
  scope = "REGIONAL"                         # "CLOUDFRONT" (in us-east-1) for a distribution
  default_action { allow {} }

  rule {
    name     = "common"
    priority = 1
    override_action { count {} }             # first COUNT; change to none {} to enforce
    statement {
      managed_rule_group_statement {
        vendor_name = "AWS"
        name        = "AWSManagedRulesCommonRuleSet"
      }
    }
    visibility_config {
      metric_name                = "common"
      cloudwatch_metrics_enabled = true
      sampled_requests_enabled   = true
    }
  }

  rule {
    name     = "login-rate"
    priority = 2
    action { block {} }
    statement {
      rate_based_statement {
        limit              = 500             # requests per 5 minutes and IP address
        aggregate_key_type = "IP"
        scope_down_statement {
          byte_match_statement {
            search_string         = "/login"
            positional_constraint = "STARTS_WITH"
            field_to_match { uri_path {} }
            text_transformation {
              priority = 0
              type     = "LOWERCASE"
            }
          }
        }
      }
    }
    visibility_config {
      metric_name                = "login"
      cloudwatch_metrics_enabled = true
      sampled_requests_enabled   = true
    }
  }

  visibility_config {
    metric_name                = "web"
    cloudwatch_metrics_enabled = true
    sampled_requests_enabled   = true
  }
}`), [
    Q('What does WAF protect against that a security group does not?', 'Attacks inside allowed HTTP traffic: SQL injection, cross-site scripting, bad bots and floods on single URLs. A security group sees only addresses and ports.'),
    Q('How do you introduce WAF without blocking customers?', 'Deploy in Count mode, analyse the logs, exclude or adjust rules with false positives, then switch to Block step by step, with an alarm on blocked requests.'),
    Q('Attackers use thousands of IP addresses, so a rate limit per IP does not help. What next?', 'Group by something else (a header, session or account), use Bot Control and Account Takeover Prevention, a challenge or CAPTCHA, and limits per account in your application.'),
  ]),

  cloudformation: D([
    '**How a deployment runs:** CloudFormation reads the template, works out the order from the references (`!Ref`, `!GetAtt`), creates resources in parallel where possible, and records them as a *stack*. If something fails, it returns to the previous state.',
    '**Three kinds of update:** *no interruption*, *some interruption*, and *replacement*. Replacement creates a new resource and deletes the old one, together with its data. The documentation of each property says which applies, and a **change set** shows it before you execute.',
    '**Make templates reusable:** *Parameters* for what differs per environment, *Conditions* for optional resources, *Outputs* and *Exports* to share values between stacks. An exported value cannot change while another stack imports it, so many teams use Parameter Store instead.',
    '**Split by life cycle.** Keep the network, databases and applications in separate stacks. Then the daily app deployment cannot touch the database.',
    '**If a stack is stuck** in `UPDATE_ROLLBACK_FAILED`, repair the cause (often something changed by hand) and use *continue update rollback*, skipping the broken resource if necessary.',
  ], C('Parameters, conditions and data protection', 'yaml', `AWSTemplateFormatVersion: '2010-09-09'
Parameters:
  Stage: { Type: String, AllowedValues: [dev, prod] }
Conditions:
  IsProd: !Equals [!Ref Stage, prod]

Resources:
  Uploads:
    Type: AWS::S3::Bucket
    DeletionPolicy: Retain                 # deleting the stack keeps the data
    UpdateReplacePolicy: Retain            # so does a replacement
    Properties:
      BucketName: !Sub 'shop-uploads-\${Stage}-\${AWS::AccountId}'
      VersioningConfiguration: { Status: !If [IsProd, Enabled, Suspended] }

  ErrorAlarm:
    Type: AWS::CloudWatch::Alarm
    Condition: IsProd                      # exists only in production
    Properties:
      Namespace: AWS/ApplicationELB
      MetricName: HTTPCode_Target_5XX_Count
      Statistic: Sum
      Period: 60
      EvaluationPeriods: 3
      Threshold: 10
      ComparisonOperator: GreaterThanThreshold

Outputs:
  UploadsBucket: { Value: !Ref Uploads }

# aws cloudformation deploy --template-file t.yaml --stack-name shop-dev \\
#   --parameter-overrides Stage=dev --no-execute-changeset     # preview only`), [
    Q('What is a change set, and why use it?', 'A preview of an update that lists resources to add, change, replace or remove. It prevents surprises such as the replacement of a database after a small property change.'),
    Q('How do you protect data when a stack is deleted?', 'Set `DeletionPolicy` and `UpdateReplacePolicy` to `Retain` or `Snapshot`, turn on deletion protection for databases, and termination protection for the stack.'),
    Q('What is drift, and what do you do about it?', 'Resources were changed outside CloudFormation. Run drift detection, then put the change into the template or revert it, and limit manual changes in production.'),
  ]),

  codepipeline: D([
    '**The family.** *CodeBuild* runs commands in a fresh container (install, test, build an image). *CodeDeploy* moves the new version to EC2, ECS or Lambda with traffic shifting. *CodePipeline* connects them, and passes *artifacts* between stages.',
    '**`buildspec.yml` controls CodeBuild.** Its phases run in order: `install`, `pre_build`, `build`, `post_build`. The build runs with an IAM role, and secrets come from Parameter Store or Secrets Manager, never from the file.',
    '**Build once, promote the same artifact.** The image tested in staging must be the one that reaches production. Building again per environment means that production runs something nobody tested.',
    '**Deployment strategies.** *All at once*: fast and risky. *Rolling*: in batches. *Blue/green*: a complete second environment, a quick switch and quick return. *Canary*: 10% first, then the rest if the alarms stay quiet. CodeDeploy can roll back automatically on a CloudWatch alarm.',
    '**CodePipeline or GitHub Actions?** Many teams use Actions, close to the code, with an OIDC role for AWS. CodePipeline fits when everything must stay inside AWS accounts, or for strict approvals and cross-account releases.',
  ], C('buildspec.yml: test, build, push', 'yaml', `version: 0.2
env:
  parameter-store:
    NPM_TOKEN: /ci/npm-token
phases:
  install:
    runtime-versions: { nodejs: 22 }
    commands: [npm ci]
  pre_build:
    commands:
      - npm run lint && npm test             # a failure stops the pipeline here
      - aws ecr get-login-password | docker login --username AWS --password-stdin $REG
      - TAG=$(echo $CODEBUILD_RESOLVED_SOURCE_VERSION | cut -c1-7)
  build:
    commands:
      - docker build -t $REG/shop:$TAG .
  post_build:
    commands:
      # post_build also runs after a failed build, so check first
      - test "$CODEBUILD_BUILD_SUCCEEDING" = "1"
      - docker push $REG/shop:$TAG
      - printf '[{"name":"web","imageUri":"%s"}]' "$REG/shop:$TAG" > imagedefinitions.json
artifacts: { files: [imagedefinitions.json] }      # read by the ECS deploy action
cache: { paths: ['/root/.npm/**/*'] }`), [
    Q('What is the difference between CodeBuild, CodeDeploy and CodePipeline?', 'CodeBuild compiles, tests and packages. CodeDeploy releases a version to servers, containers or functions with a chosen strategy. CodePipeline runs the stages in order, with approvals.'),
    Q('Blue/green or canary?', 'Blue/green switches all traffic between two full environments, so rollback is immediate. Canary exposes a small share first, so problems affect few users, but both versions run at the same time and must be compatible.'),
    Q('How do you deploy a database change safely?', 'Expand and contract: add the new column, deploy code that writes both, copy old data, deploy code that reads the new one, and remove the old column later. Each step works with the previous version, so you can always roll back the code.'),
  ]),

  cloudwatch: D([
    '**Four tools under one name.** *Metrics*: numbers over time. *Logs*: text events, searched with Logs Insights. *Alarms*: watch a metric and act. *Dashboards*: show it all. X-Ray and Application Signals add traces.',
    '**What you do not get by default:** EC2 memory and disk usage. AWS cannot look inside your operating system, so install the CloudWatch agent. EC2 metrics arrive every five minutes unless you turn on detailed monitoring (one minute).',
    '**Percentiles, not averages.** If 99 requests take 50 ms and one takes 10 s, the average is 150 ms and looks fine. p99 shows the problem. Alarm on what users feel: error rate, p99 latency, age of the oldest queue message.',
    '**Good alarms are few and need action.** Use "3 of 5 periods" to avoid single spikes, decide how *missing data* should be treated, and combine related alarms into a *composite alarm*, so that one incident sends one message.',
    '**Log cost control:** ingestion is the expensive part. Write structured JSON, avoid debug level in production, and set a retention period, because the default is to keep logs *for ever*. The **embedded metric format** creates metrics from a log line without API calls.',
  ], C('Structured logs, a query, and a useful alarm', 'bash', `# in the app: one JSON object per line
#   console.log(JSON.stringify({ level: 'info', route: '/checkout', status: 500, ms: 812, requestId }))

# Logs Insights: slowest and most broken routes
#   fields @timestamp, route, status, ms
#   | filter status >= 500 or ms > 1000
#   | stats count(*) as n, pct(ms, 99) as p99, sum(status >= 500) as errors by route
#   | sort errors desc | limit 20

# alarm on p99 latency, three of five minutes
aws cloudwatch put-metric-alarm --alarm-name checkout-p99 \\
  --namespace AWS/ApplicationELB --metric-name TargetResponseTime \\
  --dimensions Name=LoadBalancer,Value=app/shop/abc \\
  --extended-statistic p99 --period 60 \\
  --evaluation-periods 5 --datapoints-to-alarm 3 \\
  --threshold 1 --comparison-operator GreaterThanThreshold \\
  --treat-missing-data notBreaching \\
  --alarm-actions "$ONCALL_TOPIC" --ok-actions "$ONCALL_TOPIC"

aws logs put-retention-policy --log-group-name /ecs/shop --retention-in-days 30`), [
    Q('What is the difference between CloudWatch and CloudTrail?', 'CloudWatch shows how systems *perform*: metrics, logs, alarms. CloudTrail shows *who did what* in the AWS account: API calls, for security and audits.'),
    Q('What would you put on a dashboard for a web service?', 'The four golden signals: traffic, errors, latency (p50, p95, p99) and saturation (CPU, memory, connections), plus queue age and a business number such as orders per minute.'),
    Q('Your alarms wake people for nothing. How do you improve this?', 'Alarm on user-visible symptoms instead of causes, require several data points, use composite alarms, delete alarms nobody acts on, and give every remaining one a runbook.'),
  ]),

  cloudtrail: D([
    '**Nearly everything in AWS is an API call,** whether from the console, the CLI, an SDK or another service. CloudTrail records them: who, what, when, from which IP address, with which parameters, and whether it was allowed.',
    '**Event history is free and limited:** 90 days, one Region at a time, management events only. For longer storage create a **trail** that writes to S3, for all Regions, and for all accounts in an organisation.',
    '**Management events and data events.** *Management*: creating, changing or deleting resources, recorded by default. *Data*: reading an S3 object or invoking a function. These are very numerous, cost extra and are off by default. Turn them on for sensitive buckets; without them you cannot answer "who downloaded this file?"',
    '**Protect the evidence.** An attacker deletes logs first. Send them to a separate security account, with Object Lock and *log file validation*, and prevent `StopLogging` with a service control policy.',
    '**It is a record, not an alarm.** Events normally arrive within some minutes. Combine it with EventBridge rules or GuardDuty to react, for example when the root user signs in.',
  ], C('Investigate: who did it?', 'bash', `# who deleted that security group? (last 90 days, one Region)
aws cloudtrail lookup-events \\
  --lookup-attributes AttributeKey=EventName,AttributeValue=DeleteSecurityGroup \\
  --query 'Events[].[EventTime,Username,EventId]' --output table

# everything a leaked key did
aws cloudtrail lookup-events \\
  --lookup-attributes AttributeKey=AccessKeyId,AttributeValue=AKIAEXAMPLE

# a trail for all Regions, with tamper detection
aws cloudtrail create-trail --name org-trail --s3-bucket-name acme-audit \\
  --is-multi-region-trail --enable-log-file-validation
aws cloudtrail start-logging --name org-trail

# large investigations: Athena over the S3 files
#   SELECT eventtime, useridentity.arn, eventname, sourceipaddress, errorcode
#   FROM cloudtrail_logs
#   WHERE errorcode IN ('AccessDenied', 'Client.UnauthorizedOperation')
#   ORDER BY eventtime DESC LIMIT 100;`), [
    Q('Somebody terminated a production server. How do you find out who?', 'Search CloudTrail for `TerminateInstances` with that instance id. The event shows the identity, source IP, time and user agent. If it was a role, `sessionName` or the matching `AssumeRole` event leads to the person.'),
    Q('Why can you not see who read an S3 object?', 'Object reads are data events, which are off by default. Turn them on for that bucket (or use S3 server access logs). It does not work for the past.'),
    Q('CloudTrail, AWS Config or GuardDuty?', 'CloudTrail: which API calls were made. Config: what a resource looked like over time and whether it follows your rules. GuardDuty: analyses these and other signals and reports suspicious behaviour.'),
  ]),
};
