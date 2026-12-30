import { N, Z, docs } from './helpers.js';

/* Topics added to complete the "43 AWS concepts" list: containers, configuration, serverless design, IaC and architecture. */
export const EXTRA_DESIGN = [
  {
    id: 'docker-on-aws', after: 'ecr', cat: 'containers', icon: '🐳', name: 'Docker on AWS', full: 'From Dockerfile to a running service',
    modeLabels: ['😖 Copying code to servers', '✅ One image everywhere'],
    tagline: 'Build once, store it in ECR, run it wherever it fits.',
    why: 'Code that works on a laptop breaks on a server with another Node version or a missing library. A container image carries the app *and* everything it needs, so the thing you tested is the thing that runs.',
    analogy: 'A shipping container. The crane does not care what is inside. Ship, train and truck all move the same box.',
    without: {
      nodes: [N('dev', 0, 1, '👩‍💻', 'Laptop', 'Node 22'), N('s1', 2, 0, '🖥️', 'Server 1', 'Node 18'), N('s2', 2, 1, '🖥️', 'Server 2', 'Node 22'), N('s3', 2, 2, '🖥️', 'Server 3', 'no libvips'), N('u', 3, 1, '👥', 'Users', '')],
      steps: [
        { say: 'You copy the code to three servers that were set up by hand at different times.', go: [['dev', 's1', 'copy', 'info'], ['dev', 's2', 'copy', 'info'], ['dev', 's3', 'copy', 'info']] },
        { say: 'Server 1 has an old Node version, and server 3 lacks a system library.', set: { s1: { s: 'bad', sub: 'syntax error' }, s2: 'ok', s3: { s: 'bad', sub: 'image resize fails' } } },
        { say: 'Two of three users see errors. “It works on my machine” is true, and it does not help.', go: [['s1', 'u', '500', 'bad'], ['s3', 'u', '500', 'bad']], set: { u: 'bad' } },
      ],
    },
    with: {
      nodes: [N('df', 0, 0, '📄', 'Dockerfile', 'the recipe'), N('ci', 1, 0, '🔨', 'CI build', 'docker build'), N('ecr', 2, 0, '🗃️', 'ECR', 'shop:9f3c2a1'), N('fg', 1, 2, '🚢', 'ECS Fargate', ''), N('eks', 2, 2, '☸️', 'EKS', ''), N('lam', 3, 2, 'λ', 'Lambda', 'container image'), N('scan', 3, 0, '🔍', 'Scan', 'CVEs')],
      steps: [
        { say: 'The Dockerfile lists the exact base image, libraries and start command.', go: [['df', 'ci', 'git push', 'info']], set: { df: 'ok' } },
        { say: 'CI builds the image once, tags it with the commit hash, and pushes it to ECR.', go: [['ci', 'ecr', 'push', 'ok']], set: { ci: 'ok', ecr: 'ok' } },
        { say: 'ECR scans it for known vulnerabilities before it is deployed.', go: [['ecr', 'scan', 'scan', 'key']], set: { scan: 'ok' } },
        { say: 'The very same image runs on ECS, EKS or Lambda. You choose the runner, not a new package.', go: [['ecr', 'fg', 'pull', 'ok'], ['ecr', 'eks', 'pull', 'ok'], ['ecr', 'lam', 'pull', 'ok']], set: { fg: 'ok', eks: 'ok', lam: 'ok' } },
        { say: 'Rolling back means running the previous tag. Nothing has to be rebuilt.', go: [['ecr', 'fg', 'shop:previous', 'warn']] },
      ],
    },
    idea: [
      '**Four places to run a container.** *ECS on Fargate*: no servers to manage, the best default for most teams. *ECS on EC2*: you manage the machines, for GPUs or lower cost at steady high load. *EKS*: Kubernetes, when you need its ecosystem or portability and have people to run it. *Lambda*: images up to 10 GB for short, event-driven work.',
      '**Good images are small and boring.** Use a multi-stage build so compilers stay out of the final image, a slim base, a pinned version, a `.dockerignore`, and a non-root user. Small images start faster, and so they also scale faster.',
      '**Layer order controls build time.** Docker caches each instruction. Copy `package.json` and install *before* copying the source, so a code change does not reinstall every dependency.',
      '**Two IAM roles that are often confused.** The *execution role* lets ECS pull the image, read secrets and write logs. The *task role* is what your code uses to call S3 or DynamoDB. "Cannot pull image" points to the first, and "AccessDenied in my app" to the second.',
      '**Architecture mismatch.** An image built on an Apple Silicon laptop is ARM64. Run it on x86 and it fails with `exec format error`. Set `--platform` in the build, or use Graviton (ARM) deliberately, which is often cheaper for the same work.',
    ],
    code: { title: 'Multi-stage Dockerfile, build and push', lang: 'dockerfile', src: `FROM node:22-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci                       # cached until package*.json changes
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
USER node                        # never root
EXPOSE 3000
CMD ["node", "dist/server.js"]   # exec form, so SIGTERM reaches Node

# --- shell ---
# REG=123456789012.dkr.ecr.ap-south-1.amazonaws.com
# TAG=$(git rev-parse --short HEAD)
# aws ecr get-login-password | docker login --username AWS --password-stdin $REG
# docker build --platform linux/amd64 -t $REG/shop:$TAG .
# docker push $REG/shop:$TAG
# aws ecs update-service --cluster prod --service shop --task-definition shop:42` },
    parts: [
      { t: 'Image', d: 'A read-only package of the app and its dependencies, built in layers.' },
      { t: 'Container', d: 'A running, isolated process started from an image.' },
      { t: 'Registry', d: 'Where images are stored and pulled from. On AWS: ECR.' },
      { t: 'Task role vs execution role', d: 'Permissions for your code, and permissions for ECS to start it.' },
    ],
    use: ['Any app that must behave the same on laptop, test and production.', 'Several services in different languages on one platform.'],
    skip: [{ when: 'One small function that reacts to events', instead: 'A plain Lambda function is less to set up', to: 'lambda' }, { when: 'A website made only of static files', instead: 'Use S3 with CloudFront', to: 's3' }],
    watch: ['Deploying `:latest`: you cannot tell what is running, nor roll back. Use commit tags and turn on tag immutability.', 'Never bake secrets into an image. Every layer can be read by anyone who can pull it.', 'Containers are temporary. Write files to S3, EFS or a database.'],
    interview: [
      { q: 'ECS or EKS?', a: 'ECS is simpler, integrates closely with AWS and has no control-plane fee. EKS gives you Kubernetes APIs, its tools and portability, with more operational work. Without a specific need for Kubernetes, start with ECS on Fargate.' },
      { q: 'How would you make a 1.2 GB image smaller?', a: 'Multi-stage build, a slim or distroless base, production dependencies only, a `.dockerignore`, joining package install and clean-up in one layer, and checking layers with `docker history`.' },
      { q: 'What happens to a container when ECS stops the task?', a: 'It gets `SIGTERM`, has 30 seconds by default to finish, and then receives `SIGKILL`. The app should stop accepting requests, finish the running ones and close connections.' },
    ],
    quiz: { q: 'ECS reports that it cannot pull the image from ECR. Which role do you check first?', options: ['The task execution role', 'The task role', 'The CI role that pushed the image'], answer: 0, why: 'The execution role is used by ECS itself to pull images, read secrets and write logs.', notes: ['', 'Your application code uses it after the container has started.', 'It can push images, but it plays no part when ECS pulls one.'] },
    docs: docs('AmazonECS/latest/developerguide/create-container-image.html'),
  },

  {
    id: 'serverless-architecture', after: 'step-functions', cat: 'serverless', icon: '🧬', name: 'Serverless architecture', full: 'Putting the serverless pieces together',
    modeLabels: ['🖥️ A server for everything', '⚡ Serverless order flow'],
    tagline: 'Small functions, managed services, and events between them.',
    why: 'Learning Lambda, SQS and DynamoDB one by one does not show how a real system is built from them. This lesson joins them into one design, with its strengths and its traps.',
    analogy: 'A restaurant that hires cooks per dish. No orders, no wages. A bus full of tourists arrives, and fifty cooks appear.',
    without: {
      nodes: [N('u', 0, 1, '👥', 'Shoppers', ''), N('srv', 1.5, 1, '🖥️', 'One server', 'does everything'), N('db', 3, 0, '🗄️', 'Database', ''), N('mail', 3, 1, '✉️', 'Email API', 'slow today'), N('pdf', 3, 2, '🧾', 'Invoice PDF', 'heavy CPU')],
      steps: [
        { say: 'At 3 a.m. there are no orders, but the server runs and is billed.', set: { srv: { s: 'warn', sub: 'idle, still billed' }, u: 'dim' } },
        { say: 'One request saves the order, sends the email and makes the PDF, one after another.', go: [['u', 'srv', 'order', 'info', 0], ['srv', 'db', 'save', 'ok', 1], ['srv', 'mail', '', 'warn', 2]], set: { u: '', srv: 'hot' } },
        { say: 'The email provider is slow. All requests pile up behind it, and checkout is down because of an email.', go: [['mail', 'srv', 'timeout', 'bad', 0], ['srv', 'u', '504', 'bad', 1]], set: { mail: 'bad', srv: { s: 'bad', sub: 'stuck' }, u: 'bad' } },
      ],
    },
    with: {
      nodes: [N('u', 0, 0, '👥', 'Shoppers', ''), N('gw', 1, 0, '🚪', 'API Gateway', ''), N('fn', 2, 0, 'λ', 'createOrder', ''), N('ddb', 3, 0, '⚡', 'DynamoDB', 'orders'), N('bus', 3, 1, '🚌', 'EventBridge', 'OrderPlaced'), N('q1', 2, 1, '📮', 'SQS email', ''), N('q2', 2, 2, '📮', 'SQS invoice', ''), N('f1', 1, 1, 'λ', 'sendEmail', ''), N('f2', 1, 2, 'λ', 'makeInvoice', ''), N('dlq', 0, 1, '🪦', 'Dead letters', 'to inspect')],
      steps: [
        { say: 'API Gateway checks and forwards the request. A small function saves the order and answers at once.', go: [['u', 'gw', 'order', 'info', 0], ['gw', 'fn', '', 'info', 1], ['fn', 'ddb', 'save', 'ok', 2]], set: { fn: 'ok', ddb: 'ok' } },
        { say: 'The database stream publishes one event: OrderPlaced. The order function does not know who listens.', go: [['ddb', 'bus', 'stream', 'key']], set: { bus: 'ok' } },
        { say: 'Rules copy the event into a queue for each consumer.', go: [['bus', 'q1', '', 'key'], ['bus', 'q2', '', 'key']], set: { q1: 'ok', q2: 'ok' } },
        { say: 'Each consumer works at its own pace. The invoice is ready, although email is slow today.', go: [['q2', 'f2', '', 'ok'], ['q1', 'f1', 'retry…', 'warn']], set: { f2: 'ok', f1: 'warn' } },
        { say: 'After several failed attempts the message goes to a dead-letter queue. No shopper ever noticed.', go: [['f1', 'dlq', 'after 5 tries', 'warn']], set: { dlq: 'hot', u: 'ok' } },
      ],
    },
    idea: [
      '**What "serverless" means:** no servers to manage, automatic scaling (often to zero), payment per use, and availability across zones built in. It is wider than Lambda: S3, DynamoDB, SQS, EventBridge, Step Functions and Fargate belong to it.',
      '**The central pattern** is a fast synchronous part (validate, save, reply) and an asynchronous part (everything else). Between them sits a queue or an event bus that absorbs spikes and failures.',
      '**Every handler must be idempotent.** SQS standard queues, SNS, EventBridge and asynchronous Lambda deliver *at least once*, so duplicates will come. Record the event id with a conditional write and skip the ones already seen.',
      '**Publish reliably.** Saving to the database and then sending an event are two steps, and a crash between them loses the event. Using DynamoDB Streams, or an outbox table, makes the event follow from the saved data itself.',
      '**Know the limits.** Lambda runs for at most 30 minutes (15 before November 2026). API Gateway waits about 29 seconds by default. A traffic spike can open a thousand database connections, so use DynamoDB, RDS Proxy or a reserved concurrency limit. Cold starts add from under 100 ms to over a second.',
      '**When not to use it:** steady high load (containers become cheaper), long computations, very strict latency, or software that needs a permanent process.',
    ],
    code: { title: 'The same design in AWS SAM', lang: 'yaml', src: `Transform: AWS::Serverless-2016-10-31
Globals:
  Function: { Runtime: nodejs22.x, Timeout: 10, MemorySize: 512, Tracing: Active }

Resources:
  Orders:
    Type: AWS::DynamoDB::Table
    Properties:
      BillingMode: PAY_PER_REQUEST
      AttributeDefinitions: [{ AttributeName: id, AttributeType: S }]
      KeySchema: [{ AttributeName: id, KeyType: HASH }]

  CreateOrder:
    Type: AWS::Serverless::Function
    Properties:
      Handler: src/create.handler
      Environment: { Variables: { TABLE: !Ref Orders } }
      Policies: [{ DynamoDBWritePolicy: { TableName: !Ref Orders } }]   # least privilege
      Events:
        Post: { Type: HttpApi, Properties: { Path: /orders, Method: post } }

  EmailQueue:
    Type: AWS::SQS::Queue
    Properties:
      VisibilityTimeout: 60                       # at least 6 x the function timeout
      RedrivePolicy: { deadLetterTargetArn: !GetAtt EmailDlq.Arn, maxReceiveCount: 5 }
  EmailDlq: { Type: AWS::SQS::Queue }

  SendEmail:
    Type: AWS::Serverless::Function
    Properties:
      Handler: src/email.handler
      ReservedConcurrentExecutions: 20            # protect the email provider
      Events:
        Q:
          Type: SQS
          Properties: { Queue: !GetAtt EmailQueue.Arn, BatchSize: 10, FunctionResponseTypes: [ReportBatchItemFailures] }` },
    parts: [
      { t: 'Event-driven', d: 'Services react to facts ("OrderPlaced") instead of calling each other.' },
      { t: 'Choreography', d: 'Each service reacts to events by itself. Loose, but harder to follow.' },
      { t: 'Orchestration', d: 'Step Functions controls the order of steps, with visible state and retries.' },
      { t: 'Scale to zero', d: 'No traffic, no compute cost. Storage is still billed.' },
    ],
    use: ['Spiky or unpredictable traffic, new products, internal tools.', 'Reacting to events: uploads, webhooks, scheduled jobs.'],
    skip: [{ when: 'Traffic is heavy and steady all day', instead: 'Containers or servers can cost less', to: 'fargate' }, { when: 'One step runs for more than 30 minutes', instead: 'Run that step in a container', to: 'fargate' }, { when: 'Every request must be consistently very fast', instead: 'Cold starts can hurt; test first, or keep containers running', to: 'fargate' }],
    watch: ['A Lambda that calls a Lambda and waits pays twice for the waiting. Use a queue or Step Functions.', 'An endless loop (S3 event → function → writes to the same bucket) can cost a lot overnight. Use another bucket or prefix, and set a budget alarm.', 'Tracing is essential: use X-Ray or OpenTelemetry and pass a correlation id through every event.'],
    interview: [
      { q: 'What are the trade-offs of serverless?', a: 'You gain no server operations, automatic scaling and pay-per-use. You accept time and payload limits, cold starts, harder local testing and tracing, stronger ties to the provider, and higher cost at constant high load.' },
      { q: 'How do you handle a poison message?', a: 'Set `maxReceiveCount` with a dead-letter queue, and return partial batch failures so that good messages are not retried with it. Alarm on the depth of the dead-letter queue, fix the bug, then redrive.' },
      { q: 'How do you reduce cold starts?', a: 'Smaller packages, fewer dependencies loaded at start, clients created outside the handler, more memory (which also gives more CPU), SnapStart for supported runtimes, or provisioned concurrency for critical paths.' },
    ],
    quiz: { q: 'An SQS message is delivered twice. What protects you from charging the customer twice?', options: ['A handler that records processed ids and skips repeats', 'A visibility timeout longer than the function timeout', 'A dead letter queue after three failures'], answer: 0, why: 'At-least-once delivery means duplicates are normal. The handler must recognise and skip them.', notes: ['', 'It makes repeats rarer, but a standard queue can still deliver twice.', 'It catches messages that fail. A repeated message succeeds twice.'] },
    docs: docs('lambda/latest/dg/concepts-event-driven-architectures.html'),
  },

  {
    id: 'parameter-store', after: 'secrets-manager', cat: 'security', icon: '🎛️', name: 'SSM Parameter Store', full: 'Systems Manager configuration store',
    tagline: 'One organised, versioned place for configuration, with free encryption support.',
    why: 'Settings end up in code, in `.env` files, and in chat messages. Changing one needs a new deployment, nobody knows which value production uses, and passwords leak along with the rest.',
    analogy: 'A labelled cabinet in the office. Everyone knows which drawer holds which setting, some drawers are locked, and there is a list of who changed what.',
    without: {
      nodes: [N('dev', 0, 1, '👩‍💻', 'Developer', ''), N('git', 1, 0, '🐙', 'Git repo', 'config.js'), N('env', 1, 2, '📄', '.env file', 'on one laptop'), N('a', 2.6, 0, '🖥️', 'Service A', 'timeout=30'), N('b', 2.6, 2, '🖥️', 'Service B', 'timeout=5')],
      steps: [
        { say: 'Settings are copied into each service: some in code, some in a file on somebody’s laptop.', go: [['dev', 'git', 'commit', 'info'], ['dev', 'env', 'copy', 'warn']] },
        { say: 'A value changes. One service is updated, the other is forgotten.', go: [['git', 'a', 'redeploy', 'ok']], set: { a: 'ok', b: { s: 'bad', sub: 'old value' } } },
        { say: 'The database password was in the same file. It is now in the Git history for ever.', set: { git: { s: 'bad', sub: 'password inside' }, env: 'bad' } },
      ],
    },
    with: {
      nodes: [N('dev', 0, 0, '👩‍💻', 'Developer', ''), N('ps', 1.4, 1, '🎛️', 'Parameter Store', '/shop/prod/*'), N('kms', 1.4, 2.05, '🔑', 'KMS', 'decrypts'), N('a', 3, 0, '🖥️', 'Service A', 'role: shop'), N('b', 3, 1, '🖥️', 'Service B', 'role: shop'), N('c', 3, 2, '🖥️', 'Other team', 'role: hr'), N('log', 0, 2, '🧾', 'CloudTrail', 'who read what')],
      steps: [
        { say: 'Settings get a path name: /shop/prod/timeout. Each change creates a new version.', go: [['dev', 'ps', 'put v2', 'info']], set: { ps: 'ok' } },
        { say: 'At start, a service loads everything under /shop/prod/ in one call.', go: [['a', 'ps', 'get by path', 'info', 0], ['ps', 'a', 'timeout=30', 'ok', 1]], set: { a: 'ok' } },
        { say: 'Passwords are SecureString: stored encrypted and decrypted with KMS only for allowed roles.', go: [['b', 'ps', 'db-password', 'info', 0], ['ps', 'kms', 'decrypt', 'key', 1], ['ps', 'b', '••••', 'ok', 2]], set: { kms: 'ok', b: 'ok' } },
        { say: 'IAM works on paths. The other team’s role may read /hr/*, not /shop/*.', go: [['c', 'ps', '/shop/prod/…', 'block']], set: { c: 'dim' } },
        { say: 'Every read and change is recorded.', go: [['ps', 'log', 'audit', 'info']], set: { log: 'ok' } },
      ],
    },
    idea: [
      '**Three types**: `String`, `StringList`, and `SecureString`, which is encrypted with a KMS key. The standard tier is free for up to 10,000 parameters of up to 4 KB; the advanced tier allows 8 KB and parameter policies such as expiry, for a fee.',
      '**Use paths as structure:** `/app/environment/name`. `get-parameters-by-path` then loads a complete configuration with one permission, and IAM can allow `/shop/prod/*` to exactly one role.',
      '**Parameter Store or Secrets Manager?** Use Secrets Manager for credentials that must **rotate automatically**, be shared across accounts or be replicated to other Regions; it costs about $0.40 per secret per month. Use Parameter Store for everything else: URLs, limits, flags, and secrets you rotate yourself.',
      '**Load once, then cache.** Fetch at start and refresh every few minutes. Calling it on each request adds latency and hits the throughput limit. ECS can inject parameters as environment variables, and Lambda has an extension that caches them.',
      '**Public parameters** published by AWS are a useful trick: the path for the latest Amazon Linux AMI always returns the current id, so your templates never contain an old one.',
    ],
    code: { title: 'Write, read by path, and cache in Node.js', lang: 'js', src: `// shell:
// aws ssm put-parameter --name /shop/prod/timeout --type String --value 30
// aws ssm put-parameter --name /shop/prod/db-password --type SecureString --value '…'

import { SSMClient, paginateGetParametersByPath } from '@aws-sdk/client-ssm';
const ssm = new SSMClient({});

let cached; let loadedAt = 0;
export async function config() {
  if (cached && Date.now() - loadedAt < 5 * 60_000) return cached;
  const out = {};
  const path = \`/shop/\${process.env.STAGE}/\`;
  for await (const page of paginateGetParametersByPath(
    { client: ssm }, { Path: path, Recursive: true, WithDecryption: true })) {
    for (const p of page.Parameters ?? []) out[p.Name.slice(path.length)] = p.Value;
  }
  if (!out['db-password']) throw new Error('missing db-password');   // fail at start
  cached = out; loadedAt = Date.now();
  return out;
}

/* IAM policy for the service role:
   { "Effect": "Allow",
     "Action": "ssm:GetParametersByPath",
     "Resource": "arn:aws:ssm:ap-south-1:123456789012:parameter/shop/prod/*" }
   plus kms:Decrypt when a customer managed key is used */` },
    parts: [
      { t: 'SecureString', d: 'A parameter whose value is encrypted with KMS.' },
      { t: 'Hierarchy', d: 'Names with slashes, so you can load and permit whole branches.' },
      { t: 'Version', d: 'Each update gets a number. You can read an older one: `name:3`.' },
      { t: 'Parameter policy', d: 'Expiry or reminder rules for a parameter (advanced tier).' },
    ],
    use: ['Endpoints, limits, feature switches, AMI ids.', 'Secrets that do not need automatic rotation.'],
    skip: [{ when: 'A secret must be rotated automatically', instead: 'Use Secrets Manager', to: 'secrets-manager' }, { when: 'The configuration is a large file', instead: 'Keep the file in S3', to: 's3' }],
    watch: ['A plain `String` is not encrypted by you: do not put passwords in it.', 'A value injected as an environment variable changes only after a restart or new deployment.', 'Forgetting `--with-decryption`: you receive the encrypted text.'],
    interview: [
      { q: 'Parameter Store vs Secrets Manager?', a: 'Both store encrypted values with IAM control. Secrets Manager adds built-in rotation, cross-Region replication, larger values (64 KB) and resource policies, and charges per secret. Parameter Store is free in its standard tier, hierarchical and good for general configuration.' },
      { q: 'How should a container get its database password?', a: 'Reference the parameter or secret in the task definition, so ECS injects it at start with the execution role, or read it in code using the task role. Never put it in the image or in plain text in the task definition.' },
      { q: 'How do you change configuration without redeploying?', a: 'Read it at runtime with a short cache, or use AWS AppConfig, which adds validation, gradual rollout and automatic rollback.' },
    ],
    quiz: { q: 'A database password must be rotated automatically every 30 days. Which service has this built in?', options: ['Secrets Manager', 'Parameter Store with a SecureString', 'KMS with automatic key rotation'], answer: 0, why: 'Secrets Manager has managed rotation. With Parameter Store you would have to build it.', notes: ['', 'It encrypts the value, but you must build the rotation yourself.', 'That rotates encryption keys, not your database password.'] },
    docs: docs('systems-manager/latest/userguide/systems-manager-parameter-store.html'),
  },

  {
    id: 'security-best-practices', after: 'waf', cat: 'security', icon: '🛡️', name: 'Security best practices', full: 'Defence in depth on AWS',
    modeLabels: ['😖 One wall', '✅ Many layers'],
    tagline: 'Assume one control will fail, and make sure the next one holds.',
    why: 'Most cloud incidents are not clever hacks. They are a leaked key, a public bucket or an over-powerful role. No single service prevents all of them, but a few layered habits stop nearly all.',
    analogy: 'A castle has a moat, a wall, guards and a locked treasure room. A thief who swims across the moat is still not rich.',
    without: {
      nodes: [N('h', 0, 1, '🦹', 'Attacker', ''), N('key', 1, 1, '🗝️', 'Leaked key', 'admin, never expires'), N('s3', 2.6, 0, '🪣', 'Customer data', 'not encrypted'), N('db', 2.6, 1, '🗄️', 'Database', ''), N('log', 2.6, 2, '🧾', 'Logs', 'switched off')],
      steps: [
        { say: 'An access key with admin rights is found in an old laptop backup.', go: [['h', 'key', 'finds it', 'bad']], set: { key: 'hot' } },
        { say: 'It opens everything. There is no second barrier.', go: [['key', 's3', 'download', 'bad'], ['key', 'db', 'dump', 'bad']], set: { s3: 'bad', db: 'bad' } },
        { say: 'No alarms and no logs. You hear about it from a journalist, four months later.', set: { log: { s: 'bad', sub: 'nothing recorded' } } },
      ],
    },
    with: {
      nodes: [N('h', 0, 1, '🦹', 'Attacker', ''), N('iam', 1, 0, '🪪', 'Identity', 'MFA, temp roles'), N('net', 1, 1, '🧱', 'Network', 'private subnets'), N('app', 1, 2, '🧯', 'Edge', 'WAF, TLS'), N('data', 2.1, 1, '🔐', 'Data', 'KMS encrypted'), N('det', 3.02, 0, '👁️', 'Detect', 'GuardDuty, Trail'), N('resp', 3.02, 2, '🚨', 'Respond', 'EventBridge')],
      steps: [
        { say: 'Identity: people use single sign-on with MFA, and apps use roles. There is no long-lived key to steal.', go: [['h', 'iam', 'old key', 'block']], set: { iam: 'ok' } },
        { say: 'Network: databases are in private subnets. Even with a password, there is no route to them.', go: [['h', 'net', 'port 5432', 'block']], set: { net: 'ok' } },
        { say: 'Edge: WAF filters injection attempts, and TLS protects data on the way.', go: [['h', 'app', 'SQL injection', 'block']], set: { app: 'ok' } },
        { say: 'Suppose one layer fails. Data is encrypted, and reading it needs a separate KMS permission.', go: [['app', 'data', 'no kms:Decrypt', 'block']], set: { app: 'warn', data: 'ok' } },
        { say: 'Detection: GuardDuty notices unusual behaviour and an automatic rule isolates the role within minutes.', go: [['data', 'det', 'unusual', 'warn', 0], ['det', 'resp', 'finding', 'warn', 1]], set: { det: 'hot', resp: 'ok' } },
      ],
    },
    idea: [
      '**Identity first.** Lock the root user away with MFA and no access keys. Give people access through IAM Identity Center with short sessions. Give workloads roles. Give CI systems such as GitHub Actions a role through **OIDC**, so no AWS key is stored there at all.',
      '**Least privilege, in practice.** Begin with a narrow policy, then use IAM Access Analyzer and "last accessed" data to remove what is not used. Use *conditions*, and *permission boundaries* when teams may create their own roles.',
      '**Separate accounts are the strongest wall.** Put production, development, security logs and shared tools in different accounts under AWS Organizations. **Service control policies** then set limits that even an account administrator cannot exceed, such as "nobody may turn off CloudTrail".',
      '**Encrypt everywhere.** KMS makes encryption at rest almost free of effort for S3, EBS, RDS and SQS. Enforce TLS with a bucket policy on `aws:SecureTransport`. Keep *Block Public Access* switched on for the whole account.',
      '**Detect and respond.** CloudTrail (what was done), Config (what changed), GuardDuty (what looks malicious), Inspector (vulnerable packages), Macie (personal data in S3), Security Hub (all findings together). A finding that nobody receives is worth nothing: send them to a channel with an owner.',
      '**Prepare for the bad day.** Write a short runbook for a leaked key: deactivate it, revoke active sessions, check CloudTrail for what it did, rotate whatever it could read, then find the source.',
    ],
    code: { title: 'Guardrails worth having on day one', lang: 'json', src: `// 1. Service control policy: limits even for account admins
{
  "Version": "2012-10-17",
  "Statement": [
    { "Sid": "ProtectAuditLogs", "Effect": "Deny",
      "Action": ["cloudtrail:StopLogging", "cloudtrail:DeleteTrail", "guardduty:DeleteDetector"],
      "Resource": "*" }
  ]
}

// 2. Bucket policy: refuse unencrypted transport
{
  "Version": "2012-10-17",
  "Statement": [
    { "Effect": "Deny", "Principal": "*", "Action": "s3:*",
      "Resource": ["arn:aws:s3:::my-data", "arn:aws:s3:::my-data/*"],
      "Condition": { "Bool": { "aws:SecureTransport": "false" } } }
  ]
}

// 3. Trust policy: GitHub Actions gets a role, no stored keys
{
  "Version": "2012-10-17",
  "Statement": [
    { "Effect": "Allow",
      "Principal": { "Federated": "arn:aws:iam::123456789012:oidc-provider/token.actions.githubusercontent.com" },
      "Action": "sts:AssumeRoleWithWebIdentity",
      "Condition": { "StringEquals": {
        "token.actions.githubusercontent.com:aud": "sts.amazonaws.com",
        "token.actions.githubusercontent.com:sub": "repo:acme/shop:ref:refs/heads/main" } } }
  ]
}` },
    parts: [
      { t: 'Defence in depth', d: 'Independent layers, so that one failure is not a breach.' },
      { t: 'Least privilege', d: 'Only the actions needed, on only the resources needed.' },
      { t: 'SCP', d: 'A service control policy: the maximum permissions of an entire account.' },
      { t: 'GuardDuty', d: 'Threat detection from CloudTrail, network and DNS activity.' },
    ],
    use: ['Every account, from the first day. Retrofitting is much harder.', 'A checklist before each launch or audit.'],
    watch: ['A trust policy with a wildcard repository lets anybody’s GitHub workflow assume your role.', 'An SCP never *grants* anything; it only limits.', 'Security groups with `0.0.0.0/0` on admin ports.', 'Secrets in environment variables shown in logs or error reports.'],
    interview: [
      { q: 'An AWS access key was pushed to a public repository. What do you do?', a: 'Deactivate the key immediately. Deny active sessions derived from it. Search CloudTrail in every Region for its activity: new users, keys, instances, roles. Remove what was created, rotate the secrets it could read, and then prevent a repeat with roles, secret scanning and a pre-commit hook. Deleting the commit is not enough.' },
      { q: 'How is an IAM request evaluated?', a: 'An explicit deny in any policy wins. Otherwise the request must be allowed by the policies that apply, inside the limits of SCPs, permission boundaries and session policies. If nothing allows it, it is denied by default.' },
      { q: 'How would you secure a public web application on AWS?', a: 'CloudFront with WAF and TLS, a load balancer in public subnets, the app and database in private subnets, security groups that reference each other, task roles with least privilege, secrets in Secrets Manager, encryption with KMS, and CloudTrail plus GuardDuty with alerts.' },
    ],
    quiz: { q: 'GitHub Actions must deploy to AWS. What is the safest way?', options: ['An IAM role assumed through OIDC, limited to your repo and branch', 'An access key for a limited IAM user, stored as a GitHub secret', 'An OIDC role that trusts every repository on GitHub'], answer: 0, why: 'OIDC gives short-lived credentials for one workflow. There is no permanent key to leak.', notes: ['', 'Better than an admin key, but it is still a permanent key that can leak.', 'Anyone could use it from their own workflow. Limit it to your repository.'] },
    docs: docs('wellarchitected/latest/security-pillar/welcome.html'),
  },

  {
    id: 'iac', after: 'cloudformation', cat: 'operate', icon: '📐', name: 'CloudFormation, CDK & Terraform', full: 'Choosing an infrastructure-as-code tool', neutral: true,
    modeLabels: ['📜 CloudFormation & CDK', '🟪 Terraform'],
    tagline: 'Three ways to write the same infrastructure, and one habit they share.',
    why: 'All of them replace clicking with reviewed, repeatable code. They differ in language, in who remembers what exists (the *state*), and in which clouds they can reach.',
    analogy: 'CloudFormation is a printed form the city accepts directly. CDK is a program that fills in the form. Terraform is your own contractor who keeps a notebook of everything built, in any city.',
    without: {
      nodes: [N('dev', 0, 1, '👩‍💻', 'You', ''), N('cdk', 0.95, 0, '🧩', 'CDK app', 'TypeScript'), N('tpl', 0.95, 2, '📜', 'Template', 'YAML / JSON'), N('cfn', 2, 1, '🏗️', 'CloudFormation', 'keeps the state'), N('aws', 3.02, 1, '☁️', 'AWS resources', '')],
      steps: [
        { say: 'With CloudFormation you write a YAML template and submit it. AWS remembers what belongs to the stack.', go: [['dev', 'tpl', 'write', 'info', 0], ['tpl', 'cfn', 'deploy', 'ok', 1]], set: { tpl: 'ok' } },
        { say: 'CloudFormation creates resources in the right order.', go: [['cfn', 'aws', 'create', 'ok']], set: { aws: 'ok', cfn: 'ok' } },
        { say: 'With CDK you write TypeScript or Python, with loops, types and tests.', go: [['dev', 'cdk', 'code', 'info']], set: { cdk: 'hot' } },
        { say: '“cdk synth” turns it into a template. In the end CloudFormation still does the work.', go: [['cdk', 'tpl', 'synth', 'key', 0], ['tpl', 'cfn', '', 'ok', 1], ['cfn', 'aws', '', 'ok', 2]], set: { cdk: 'ok' } },
        { say: 'If an update fails, CloudFormation rolls the stack back by itself.', go: [['cfn', 'aws', 'roll back', 'warn']], set: { cfn: 'hot' } },
      ],
    },
    with: {
      nodes: [N('hcl', 0, 0, '📐', 'main.tf', 'HCL'), N('tf', 1.2, 1, '🟪', 'Terraform', 'plan / apply'), N('st', 1.2, 2.05, '📒', 'State file', 'S3 + lock'), N('mate', 0, 2, '🧑‍💻', 'Teammate', ''), N('aws', 2.8, 0, '☁️', 'AWS', ''), N('cf', 2.8, 1, '🌩️', 'Cloudflare', ''), N('dd', 2.8, 2, '🐶', 'Datadog', '')],
      steps: [
        { say: 'You describe the result in HCL. “terraform plan” compares code, state and reality, and shows the difference.', go: [['hcl', 'tf', 'plan', 'info', 0], ['tf', 'st', 'read', 'info', 1]], set: { tf: 'hot' } },
        { say: 'After review, “apply” calls each provider’s API directly.', go: [['tf', 'aws', 'create', 'ok']], set: { aws: 'ok', tf: 'ok' } },
        { say: 'One project can manage AWS, DNS at Cloudflare and monitors in Datadog.', go: [['tf', 'cf', '', 'ok'], ['tf', 'dd', '', 'ok']], set: { cf: 'ok', dd: 'ok' } },
        { say: 'The state file is the memory of what Terraform owns. Keep it in a shared, encrypted bucket.', go: [['tf', 'st', 'save', 'key']], set: { st: 'ok' } },
        { say: 'A lock stops a teammate from applying at the same moment and corrupting it.', go: [['mate', 'tf', 'locked', 'block']], set: { mate: 'dim' } },
      ],
    },
    idea: [
      '**All are declarative in effect.** You describe the desired end state and the tool works out the steps. Running it twice changes nothing the second time. A shell script that runs `aws ec2 run-instances` creates another server each time.',
      '**CloudFormation**: native, no state file for you to protect, automatic rollback. It is verbose, and AWS only. **CDK**: the same engine with a real programming language; one `new ApplicationLoadBalancedFargateService()` produces dozens of resources with sensible defaults. Read the generated template, because you own the result.',
      '**Terraform** (and its open-source fork **OpenTofu**): thousands of providers, a readable `plan`, a large module library. You must look after the state, and there is **no automatic rollback**: a failed apply leaves what was created, and you fix it and apply again.',
      '**State contains secrets** in plain text. Store it encrypted, limit who can read it, turn on versioning and locking, and split it by environment and area, so that a mistake in one place cannot destroy everything.',
      '**A workflow that works everywhere:** change code → pull request → the plan is posted as a comment → review → apply from CI, not from laptops. Look for the word *replace* or *destroy* next to a database. Protect it with `prevent_destroy` or `DeletionPolicy: Retain`.',
    ],
    code: { title: 'The same bucket, three ways', lang: 'yaml', src: `# ---------- CloudFormation (YAML) ----------
Resources:
  Logs:
    Type: AWS::S3::Bucket
    DeletionPolicy: Retain
    Properties:
      VersioningConfiguration: { Status: Enabled }

# ---------- CDK (TypeScript) ----------
# new s3.Bucket(this, 'Logs', {
#   versioned: true,
#   enforceSSL: true,
#   removalPolicy: RemovalPolicy.RETAIN,
# });

# ---------- Terraform (HCL) ----------
# terraform {
#   backend "s3" {
#     bucket       = "acme-tf-state"
#     key          = "prod/logs.tfstate"
#     region       = "ap-south-1"
#     encrypt      = true
#     use_lockfile = true          # state locking
#   }
# }
# resource "aws_s3_bucket" "logs" {
#   bucket_prefix = "acme-logs-"
#   lifecycle { prevent_destroy = true }
# }
# resource "aws_s3_bucket_versioning" "logs" {
#   bucket = aws_s3_bucket.logs.id
#   versioning_configuration { status = "Enabled" }
# }
#
# terraform init && terraform plan -out=tf.plan && terraform apply tf.plan` },
    parts: [
      { t: 'State', d: 'The record linking your code to real resources. AWS keeps it for CloudFormation; you keep it for Terraform.' },
      { t: 'Plan / change set', d: 'A preview of what will be created, changed, replaced or destroyed.' },
      { t: 'Drift', d: 'Reality differs from the code because somebody changed it by hand.' },
      { t: 'Module / construct', d: 'A reusable piece of infrastructure: Terraform modules and CDK constructs.' },
    ],
    use: ['CDK: AWS-only teams who like working in one programming language.', 'Terraform: several providers, or a platform team serving many teams.', 'CloudFormation: AWS-only, minimal tools, StackSets across many accounts.'],
    skip: [{ when: 'A quick experiment you will delete today', instead: 'Clicking in the console is fine' }, { when: 'Your team already uses one of these tools', instead: 'Do not add a second one for the same resources' }],
    watch: ['Never edit the state file by hand. Use `terraform state` commands or `import` and `moved` blocks.', 'Renaming a resource can mean *destroy and create*. Read the plan.', 'Console changes will be undone by the next apply, or will block it.', 'Two tools managing one resource will fight each other.'],
    interview: [
      { q: 'What is Terraform state and why does it need a remote backend?', a: 'It maps resources in code to real ids and stores their attributes. A remote backend such as S3 lets a team share it, with encryption, versioning and a lock that prevents two applies at the same time.' },
      { q: 'CDK or Terraform?', a: 'CDK when you are only on AWS and want loops, types and unit tests in your application’s language, with CloudFormation’s rollback. Terraform when you manage several providers or want a tool independent of AWS. Existing team knowledge often decides.' },
      { q: 'How do you handle drift?', a: 'Detect it on a schedule with `terraform plan` or CloudFormation drift detection, then either bring the change into code or let the tool revert it. Prevent it by giving people read-only console access in production.' },
    ],
    quiz: { q: 'A Terraform apply fails halfway. What happens to the resources already created?', options: ['They stay and are recorded in state. You fix the problem and apply again', 'They are rolled back to the state before the apply', 'They stay, but you must import each one before the next apply'], answer: 0, why: 'Terraform has no automatic rollback. CloudFormation does.', notes: ['', 'CloudFormation does that by default. Terraform does not.', 'Import is for resources missing from state. These are normally already in it.'] },
    docs: docs('cdk/v2/guide/home.html'),
  },

  {
    id: 'scaling', after: 'cloudtrail', cat: 'design', icon: '📏', name: 'Horizontal vs vertical scaling', full: 'Bigger machine or more machines', lab: 'scaling', neutral: true,
    modeLabels: ['⬆️ Vertical: a bigger machine', '➡️ Horizontal: more machines'],
    tagline: 'Up is easy and has a ceiling. Out is flexible and needs preparation.',
    why: 'When traffic grows you can buy a larger server or add more servers. The first needs no code change. The second survives failures and has almost no limit, but only if your app keeps nothing important on one machine.',
    analogy: 'One van is too small. Buy a truck (vertical), or a second van (horizontal). A truck cannot grow for ever, and if it breaks down nothing is delivered.',
    without: {
      nodes: [N('u', 0, 1, '👥', 'Users', '1,000 / s'), N('s', 1.6, 1, '🖥️', 'm7g.large', '2 vCPU · 8 GB'), N('max', 3.02, 0, '🧱', 'Largest size', 'a hard limit'), N('bill', 3.02, 2, '💳', 'Cost', '')],
      steps: [
        { say: 'One server is at its limit.', go: [['u', 's', '1,000/s', 'warn']], set: { s: 'warn' } },
        { say: 'Stop it, choose a larger type, start it again. It is simple, but it means minutes of downtime.', go: [['u', 's', 'closed', 'block']], set: { s: { s: 'bad', sub: 'resizing…' } } },
        { say: 'It now handles four times as much, without any code change.', go: [['u', 's', '4,000/s', 'ok']], set: { s: { s: 'ok', label: 'm7g.2xlarge', sub: '8 vCPU · 32 GB' } } },
        { say: 'But there is a largest size, and the machine stays large at 3 a.m. too.', go: [['s', 'max', 'no larger one', 'warn'], ['s', 'bill', '24 h a day', 'warn']], set: { max: 'warn', bill: 'warn' } },
        { say: 'And it is still one machine. If it fails, everything stops.', go: [['u', 's', '', 'block']], set: { s: { s: 'bad', sub: 'failed' }, u: 'bad' } },
      ],
    },
    with: {
      nodes: [N('u', 0, 1, '👥', 'Users', ''), N('lb', 1, 1, '⚖️', 'Load balancer', ''), N('a', 2.1, 0, '🖥️', 'Server 1', ''), N('b', 2.1, 1, '🖥️', 'Server 2', ''), N('c', 2.1, 2, '🖥️', 'Server 3', '', { hidden: true }), N('r', 3.05, 1, '🚀', 'Redis', 'sessions')],
      steps: [
        { say: 'Several small servers share the work behind a load balancer.', go: [['u', 'lb', '', 'info', 0], ['lb', 'a', '', 'ok', 1], ['lb', 'b', '', 'ok', 1]], set: { a: 'ok', b: 'ok' } },
        { say: 'Trap: Asha’s cart is kept in the memory of server 1. Her next request goes to server 2, and the cart is empty.', go: [['u', 'lb', 'my cart?', 'info', 0], ['lb', 'b', '', 'bad', 1]], set: { b: { s: 'bad', sub: 'cart: empty?' } } },
        { say: 'So keep state outside: sessions in Redis, files in S3, data in the database. Now any server can answer.', go: [['a', 'r', '', 'key'], ['b', 'r', 'cart', 'key']], set: { b: { s: 'ok', sub: '' }, r: 'ok' } },
        { say: 'More traffic: add a server without downtime. Less traffic: remove it and save money.', show: ['c'], go: [['lb', 'c', 'new', 'ok']], set: { c: 'ok' } },
        { say: 'If one fails, the others continue. You got more capacity and more availability.', go: [['lb', 'a', '', 'block'], ['lb', 'b', '', 'ok']], set: { a: { s: 'bad', sub: 'failed' } } },
      ],
    },
    idea: [
      '**Stateless is the entry ticket** for horizontal scaling. If any request can go to any server, you can add and remove servers freely. Move sessions to Redis or a signed cookie, uploads to S3, and scheduled jobs to a queue, so that they do not run on every server.',
      '**Scale the right layer.** Web and app servers scale out easily. Databases are harder: usually scale *up* first, then add read replicas for reads, then caching, and shard only at the end. Adding app servers to a system whose database is the bottleneck makes things *worse*, since more servers compete for the same connections.',
      '**It is not perfectly linear.** Amdahl’s law: if 5% of the work must happen one at a time, no number of machines can make you more than 20 times faster. Shared locks, one hot row or one queue partition are that 5%.',
      '**Automatic scaling** needs a metric that rises with load and falls when you add capacity. CPU or requests per target work for web apps, and queue length per worker for background jobs. Scale out quickly, scale in slowly, and set a maximum that your database can survive.',
      '**Which first?** For a small app or a database, vertical: one click and no new failure modes. When you need availability, zero-downtime deployments or variable load, horizontal. Many systems do both: moderately sized machines, several of them.',
    ],
    code: { title: 'Target tracking for an ECS service', lang: 'bash', src: `aws application-autoscaling register-scalable-target \\
  --service-namespace ecs --scalable-dimension ecs:service:DesiredCount \\
  --resource-id service/prod/shop --min-capacity 2 --max-capacity 20

aws application-autoscaling put-scaling-policy \\
  --service-namespace ecs --scalable-dimension ecs:service:DesiredCount \\
  --resource-id service/prod/shop --policy-name rps --policy-type TargetTrackingScaling \\
  --target-tracking-scaling-policy-configuration '{
    "TargetValue": 500,
    "PredefinedMetricSpecification": {
      "PredefinedMetricType": "ALBRequestCountPerTarget",
      "ResourceLabel": "app/shop/abc/targetgroup/shop/def" },
    "ScaleOutCooldown": 30,
    "ScaleInCooldown": 300 }'

# rough sizing:  servers = peak rps / (rps one server handles at ~60% CPU) + 1 spare
# 6000 / 500 + 1 = 13        max connections: 13 servers x pool of 10 = 130` },
    parts: [
      { t: 'Vertical (scale up)', d: 'Give one machine more CPU or memory.' },
      { t: 'Horizontal (scale out)', d: 'Add more machines of the same kind.' },
      { t: 'Stateless', d: 'A server keeps nothing that the next request needs.' },
      { t: 'Target tracking', d: 'Keep a metric near a value, as a thermostat does.' },
    ],
    use: ['Vertical: databases, legacy software, a quick fix today.', 'Horizontal: web tiers, APIs, workers, anything that must stay up.'],
    skip: [{ when: 'The app keeps user data on one server', instead: 'Do not scale out yet; move that data out first' }, { when: 'One machine failing would stop the business', instead: 'Scaling up alone is not enough; run at least two', to: 'high-availability' }],
    watch: ['Sticky sessions hide state problems instead of solving them.', 'New servers need minutes to start. For a known event, scale *before* it.', 'Check the database connection limit before raising the maximum.'],
    interview: [
      { q: 'Compare horizontal and vertical scaling.', a: 'Vertical adds resources to one machine: simple and no code changes, but limited by the largest size, usually needs a restart, and remains a single point of failure. Horizontal adds machines: nearly unlimited, elastic and fault tolerant, but needs stateless servers, a load balancer and care with shared data.' },
      { q: 'You doubled the app servers and latency got worse. Why?', a: 'The bottleneck is shared: often the database. More servers open more connections and create more contention. Look at the database CPU, locks and pool waiting time; fix it with indexes, caching or a pooler.' },
      { q: 'How do you scale a relational database?', a: 'Tune queries and indexes, scale up, add caching, add read replicas for reads, partition or archive large tables, split by domain, and shard only when writes exceed one machine.' },
    ],
    quiz: { q: 'What must be true before a web app can scale horizontally without surprises?', options: ['It keeps no session or file on the server itself', 'It uses sticky sessions, so each user stays on one server', 'It has already been moved to the largest instance type'], answer: 0, why: 'Requests from one user reach different servers, so state must live in a shared place.', notes: ['', 'When that server is removed, its users lose their sessions.', 'That is vertical scaling. You do not have to finish it first.'] },
    docs: docs('wellarchitected/latest/reliability-pillar/design-principles.html'),
  },

  {
    id: 'high-availability', after: 'scaling', cat: 'design', icon: '🟢', name: 'High availability', full: 'Staying up when parts go down', lab: 'availability',
    modeLabels: ['😖 One zone', '✅ Several zones'],
    tagline: 'Count the nines, then remove every single point of failure.',
    why: 'Hardware fails, zones lose power, and deployments break things. High availability means the system notices and recovers by itself, with only a short interruption.',
    analogy: 'A hospital with a generator. When the power goes, the lights flicker for a few seconds and come back. Nobody has to drive to a shop to buy a generator.',
    without: {
      zones: [Z(1, 0, 2.6, 2, 'ZONE a (the only one)', 'az', { px: 78 })],
      nodes: [N('u', 0, 1, '👥', 'Users', ''), N('lb', 1, 1, '⚖️', 'Entry', ''), N('a', 1.8, 0, '🖥️', 'App 1', ''), N('b', 1.8, 2, '🖥️', 'App 2', ''), N('db', 2.6, 1, '🗄️', 'Database', 'one copy')],
      steps: [
        { say: 'Two app servers look safe.', go: [['u', 'lb', '', 'info', 0], ['lb', 'a', '', 'ok', 1], ['lb', 'b', '', 'ok', 1]], set: { a: 'ok', b: 'ok', db: 'ok' } },
        { say: 'But there is one database. It fails, and both servers can only show an error.', go: [['a', 'db', '', 'block'], ['b', 'db', '', 'block']], set: { db: { s: 'bad', sub: 'down' }, a: 'warn', b: 'warn' } },
        { say: 'And everything is in one zone. One power failure takes all of it.', go: [['u', 'lb', '', 'block']], set: { lb: 'bad', a: 'bad', b: 'bad', db: 'bad', u: 'bad' } },
      ],
    },
    with: {
      zones: [Z(1.9, 0, 3, 0, 'ZONE a', 'az', { bottom: 46, px: 72 }), Z(1.9, 2, 3, 2, 'ZONE b', 'az', { px: 72 })],
      nodes: [N('u', 0, 1, '👥', 'Users', ''), N('lb', 1, 1, '⚖️', 'ALB', 'spans zones'), N('a', 1.9, 0, '🖥️', 'App', ''), N('b', 1.9, 2, '🖥️', 'App', ''), N('p', 3, 0, '🗄️', 'DB primary', ''), N('s', 3, 2, '🗄️', 'DB standby', 'in sync')],
      steps: [
        { say: 'Everything exists twice, in two zones. The database copies each commit to its standby before confirming it.', go: [['lb', 'a', '', 'ok'], ['lb', 'b', '', 'ok'], ['p', 's', 'sync copy', 'key']], set: { a: 'ok', b: 'ok', p: 'ok', s: 'ok' } },
        { say: 'Zone a fails.', set: { a: { s: 'bad', sub: 'zone down' }, p: { s: 'bad', sub: 'zone down' } } },
        { say: 'Health checks fail, and the load balancer sends everybody to zone b within seconds.', go: [['u', 'lb', '', 'info', 0], ['lb', 'b', 'healthy', 'ok', 1]], set: { b: 'hot' } },
        { say: 'The standby is promoted, and the database’s DNS name points to it. This takes about a minute or two.', go: [['b', 's', 'reconnect', 'ok']], set: { s: { s: 'ok', label: 'DB primary', sub: 'promoted' }, b: 'ok' } },
        { say: 'Users saw a short interruption. Nobody was woken up.', go: [['u', 'lb', '', 'ok', 0], ['lb', 'b', '', 'ok', 1], ['b', 's', '', 'ok', 2]] },
      ],
    },
    idea: [
      '**Nines are minutes.** 99% allows 3.65 days of downtime a year, 99.9% allows 8.8 hours, 99.99% allows 53 minutes, and 99.999% allows 5 minutes. Each extra nine costs many times more, so decide what the business really needs.',
      '**In series, availability multiplies.** If a request needs three components with 99.9% each, you get 0.999³ ≈ 99.7%. Each *required* dependency makes you worse. Make dependencies optional where you can: show the page without recommendations.',
      '**In parallel, failure multiplies.** Two independent copies with 99% each give 1 − 0.01² = 99.99%. "Independent" is the difficult word: two servers in one zone, or running the same broken release, fail together.',
      '**The recipe:** no single point of failure, at least two AZs, health checks, automatic replacement, and enough spare capacity. With two zones, each must be able to carry **100%** of the load. With three zones, each carries a third and needs 50% spare, which is cheaper.',
      '**Most outages are caused by changes, not by hardware.** Rolling or canary deployments, automatic rollback, feature flags and tested failovers usually add more nines than another copy of the server.',
    ],
    code: { title: 'Multi-AZ database and app group in Terraform', lang: 'hcl', src: `resource "aws_db_instance" "main" {
  engine                  = "postgres"
  instance_class          = "db.m7g.large"
  allocated_storage       = 100
  multi_az                = true          # synchronous standby, automatic failover
  backup_retention_period = 14
  deletion_protection     = true
  # ... credentials, subnet group, security groups
}

resource "aws_autoscaling_group" "app" {
  min_size                  = 2
  max_size                  = 8
  desired_capacity          = 2
  vpc_zone_identifier       = [aws_subnet.private_a.id, aws_subnet.private_b.id]
  target_group_arns         = [aws_lb_target_group.app.arn]
  health_check_type         = "ELB"       # replace what the load balancer calls unhealthy
  health_check_grace_period = 60
  launch_template { id = aws_launch_template.app.id }
}

# test the failover on purpose, in office hours:
# aws rds reboot-db-instance --db-instance-identifier main --force-failover` },
    parts: [
      { t: 'SPOF', d: 'Single point of failure: one part whose loss stops everything.' },
      { t: 'Failover', d: 'Switching automatically to a healthy copy.' },
      { t: 'Active-active', d: 'All copies serve traffic. No switch-over is needed.' },
      { t: 'Active-passive', d: 'A standby waits and takes over after a failure.' },
    ],
    use: ['Any production system that customers depend on.', 'Before you promise an SLA.'],
    skip: [{ when: 'A development or test environment', instead: 'One zone is usually enough, and cheaper' }],
    watch: ['A standby that is never tested often does not work.', 'The app must *reconnect* after a failover. Set short DNS caching and connection timeouts.', 'An overloaded survivor is a second outage: check the capacity of the remaining zones.', 'Do not forget the shared parts: NAT gateway, cache, DNS, certificates.'],
    interview: [
      { q: 'What is the difference between high availability and fault tolerance?', a: 'High availability recovers quickly and accepts a short interruption, such as a one-minute database failover. Fault tolerance continues with no interruption, because enough copies are already working at the same time. It costs more.' },
      { q: 'What is the availability of a load balancer (99.99%), app (99.9%) and database (99.95%) in series?', a: 'Multiply: 0.9999 × 0.999 × 0.9995 ≈ 99.84%, about 14 hours a year. The weakest part dominates, so improve the app layer first by running redundant copies.' },
      { q: 'How would you make a simple web app highly available on AWS?', a: 'An ALB over at least two AZs, an Auto Scaling group or ECS service with instances in each, sessions in Redis with replicas, RDS Multi-AZ, a NAT gateway in each AZ, static files in S3 with CloudFront, alarms, and a tested failover.' },
    ],
    quiz: { q: 'You need two services, each 99.9% available, to answer one request. What is the best you can expect?', options: ['About 99.8%', '99.9%, the same as the weakest service', 'About 99.9999%, because there are two'], answer: 0, why: '0.999 × 0.999 ≈ 0.998. Dependencies in series multiply, so the total is lower than each part.', notes: ['', 'Both must work at the same time, so failures of either one add up.', 'That is for two redundant copies, where one is enough.'] },
    docs: docs('wellarchitected/latest/reliability-pillar/availability.html'),
  },

  {
    id: 'fault-tolerance', after: 'high-availability', cat: 'design', icon: '🧷', name: 'Fault tolerance', full: 'Working correctly while something is broken',
    modeLabels: ['😖 One failure spreads', '✅ Failure is contained'],
    tagline: 'Something is always broken. The user should not be able to tell.',
    why: 'In a system with a hundred parts, one of them is failing right now. Without protection, one slow dependency uses up all threads and connections and takes healthy services down with it.',
    analogy: 'A plane with two engines keeps flying on one. A ship has watertight compartments, so one hole does not sink it.',
    without: {
      nodes: [N('u', 0, 1, '👥', 'Users', ''), N('web', 1, 1, '🖥️', 'Checkout', '100 threads'), N('pay', 2.4, 0, '💳', 'Payments', 'healthy'), N('rec', 2.4, 2, '🎁', 'Suggestions', 'optional')],
      steps: [
        { say: 'Checkout calls payments, and also an optional suggestions service.', go: [['u', 'web', 'buy', 'info', 0], ['web', 'pay', '', 'ok', 1], ['web', 'rec', '', 'ok', 1]], set: { pay: 'ok', rec: 'ok' } },
        { say: 'Suggestions becomes slow: 30 seconds per call. Checkout waits, without a timeout.', go: [['web', 'rec', 'waiting…', 'warn']], set: { rec: { s: 'bad', sub: '30 s per call' }, web: { s: 'warn', sub: '60 threads stuck' } } },
        { say: 'Clients retry immediately, which triples the load on a service that is already struggling.', go: [['web', 'rec', 'retry', 'bad'], ['u', 'web', 'retry', 'bad']], set: { web: { s: 'bad', sub: '100 of 100 stuck' } } },
        { say: 'Nobody can pay, although payments is perfectly healthy. This is a cascading failure.', go: [['u', 'web', '', 'block']], set: { u: 'bad' } },
      ],
    },
    with: {
      nodes: [N('u', 0, 1, '👥', 'Users', ''), N('web', 1, 1, '🖥️', 'Checkout', ''), N('pay', 2.6, 0, '💳', 'Payments', 'healthy'), N('cb', 1.8, 2, '🔌', 'Circuit breaker', 'closed'), N('rec', 3.02, 2, '🎁', 'Suggestions', 'optional'), N('fb', 0.6, 2.05, '🗒️', 'Fallback', 'best sellers')],
      steps: [
        { say: 'Each call has a timeout, and optional calls get their own small pool of threads.', go: [['u', 'web', 'buy', 'info', 0], ['web', 'pay', '', 'ok', 1], ['web', 'cb', '300 ms max', 'info', 1]], set: { pay: 'ok' } },
        { say: 'Suggestions becomes slow. The call is abandoned after 300 ms.', go: [['cb', 'rec', 'timeout', 'block']], set: { rec: 'bad', cb: 'warn' } },
        { say: 'After several failures the circuit breaker opens: it stops calling and answers at once.', set: { cb: { s: 'hot', sub: 'OPEN' } } },
        { say: 'Checkout shows a cached list of best sellers instead. Customers can still pay.', go: [['fb', 'web', 'cached list', 'ok', 0], ['web', 'pay', 'pay', 'ok', 1]], set: { fb: 'ok', web: 'ok', u: 'ok' } },
        { say: 'After a pause it lets one test request through. If that works, it closes, and normal service returns.', go: [['cb', 'rec', 'test', 'ok']], set: { rec: { s: 'ok', sub: 'recovered' }, cb: { s: 'ok', sub: 'closed' }, fb: '' } },
      ],
    },
    idea: [
      '**Timeouts are the foundation.** A call without a timeout can hold a thread for ever. Choose it from the measured p99 of the dependency, and make inner timeouts shorter than outer ones, or the caller gives up while the work continues.',
      '**Retries need three rules:** only for temporary errors, with exponential backoff **and jitter**, and with a small limit. Retry in *one* layer. Three layers with three attempts each make 27 calls. The operation must be idempotent.',
      '**Circuit breaker:** after repeated failures stop calling for a while. It protects your own threads, and it gives the other service time to recover. **Bulkhead:** separate pools per dependency, so that one can only use up its own share.',
      '**Graceful degradation.** Decide in advance what is essential (paying) and what is not (suggestions, reviews). For each optional part define a fallback: cached data, a default, or simply hiding it.',
      '**On AWS**: SQS keeps work safe while a consumer is down, DynamoDB and S3 store data over several AZs, and Aurora keeps six copies over three. **Static stability** is the advanced form: run enough capacity in every zone beforehand, so that during a failure you do not depend on being able to *launch* anything.',
      '**Prove it.** AWS Fault Injection Service lets you stop instances, add latency or cut off a zone on purpose. Begin in a test environment with one clear hypothesis.',
    ],
    code: { title: 'Timeout, retry with jitter, circuit breaker, fallback', lang: 'js', src: `const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function retry(fn, { tries = 3, base = 100, cap = 2_000 } = {}) {
  for (let i = 0; ; i++) {
    try { return await fn(); } catch (e) {
      const temporary = e.name === 'TimeoutError' || e.status === 429 || e.status >= 500;
      if (!temporary || i + 1 >= tries) throw e;
      await sleep(Math.random() * Math.min(cap, base * 2 ** i));       // full jitter
    }
  }
}

class Breaker {
  constructor({ failures = 5, openMs = 10_000 } = {}) { Object.assign(this, { failures, openMs, count: 0, openedAt: 0 }); }
  async run(fn) {
    if (this.count >= this.failures) {
      if (Date.now() - this.openedAt < this.openMs) throw new Error('circuit open');
      this.openedAt = Date.now();                                      // half-open: one trial
    }
    try { const r = await fn(); this.count = 0; return r; } catch (e) {
      if (++this.count >= this.failures) this.openedAt = Date.now();
      throw e;
    }
  }
}

const suggestions = new Breaker();
export async function getSuggestions(userId) {
  try {
    return await suggestions.run(async () => {
      const res = await fetch(\`\${URL}/suggest/\${userId}\`, { signal: AbortSignal.timeout(300) });
      if (!res.ok) throw Object.assign(new Error('bad status'), { status: res.status });
      return res.json();
    });
  } catch { return bestSellersFromCache(); }                           // degrade, never fail checkout
}` },
    parts: [
      { t: 'Circuit breaker', d: 'Closed: calls pass. Open: calls fail at once. Half-open: one trial.' },
      { t: 'Bulkhead', d: 'Separate resources per dependency, so one cannot sink the others.' },
      { t: 'Jitter', d: 'Randomness in the waiting time, so clients do not all retry together.' },
      { t: 'Blast radius', d: 'How much is affected when a part fails. Make it small.' },
    ],
    use: ['Every call over a network.', 'Systems with optional features around an essential core.'],
    skip: [{ when: 'An action is not safe to repeat, such as charging a card', instead: 'Do not retry it without an idempotency key' }],
    watch: ['Retrying a payment without an idempotency key can charge twice.', 'A fallback that is never tested usually fails on the day you need it.', 'A health check that tests all dependencies can take every server out at once.'],
    interview: [
      { q: 'What is a cascading failure, and how do you prevent it?', a: 'A failure in one part overloads others until everything is down: slow calls hold threads, retries multiply load. Prevent it with timeouts, limited retries with jitter, circuit breakers, bulkheads, load shedding and fallbacks.' },
      { q: 'Explain the states of a circuit breaker.', a: 'Closed: requests pass and failures are counted. Open: after a threshold, requests fail immediately for a period. Half-open: a few trial requests are allowed; success closes the circuit, and failure opens it again.' },
      { q: 'Why add jitter to backoff?', a: 'Clients that failed at the same moment would otherwise retry at the same moments and create new spikes. Random delays spread the load.' },
    ],
    quiz: { q: 'An optional service becomes very slow. What protects your essential feature best?', options: ['A short timeout with a fallback', 'More retries with a short wait between them', 'A larger thread pool for all calls'], answer: 0, why: 'You stop waiting quickly and still give the user something useful. More threads only delay the collapse.', notes: ['', 'Retries send more work to a service that is already slow.', 'The extra threads also end up waiting. The collapse only comes later.'] },
    docs: docs('wellarchitected/latest/reliability-pillar/design-interactions-in-a-distributed-system-to-mitigate-or-withstand-failures.html'),
  },

  {
    id: 'disaster-recovery', after: 'fault-tolerance', cat: 'design', icon: '🌋', name: 'Disaster recovery', full: 'Losing a whole Region, or all your data', lab: 'dr',
    tagline: 'Decide today how much you may lose and how long you may be down.',
    why: 'Several zones protect you from a broken data centre. They do not protect you from a regional outage, a deleted database, or an attacker who encrypts everything. Disaster recovery is the plan for that day.',
    analogy: 'Fire insurance and an evacuation plan. You hope never to use them, you pay a little every month, and you practise the drill.',
    without: {
      zones: [Z(1, 0, 2.6, 2, 'REGION · Mumbai', 'vpc', { px: 78 })],
      nodes: [N('u', 0, 1, '👥', 'Users', ''), N('app', 1, 1, '🖥️', 'App', 'three zones'), N('db', 2.2, 0, '🗄️', 'Database', 'Multi-AZ'), N('bk', 2.2, 2, '💾', 'Backups', 'same account')],
      steps: [
        { say: 'Three zones, a standby database, nightly backups. It feels safe.', go: [['u', 'app', '', 'ok', 0], ['app', 'db', '', 'ok', 1], ['db', 'bk', 'nightly', 'info', 2]], set: { app: 'ok', db: 'ok', bk: 'ok' } },
        { say: 'An attacker with a stolen admin role deletes the database. The standby obeys as well.', set: { db: { s: 'bad', sub: 'deleted' }, app: 'bad' } },
        { say: 'The backups were in the same account. They are deleted too.', set: { bk: { s: 'bad', sub: 'deleted' }, u: 'bad' } },
      ],
    },
    with: {
      zones: [Z(1, 0, 2, 0, 'REGION 1 · Mumbai', 'vpc', { bottom: 46, px: 74 }), Z(1, 2, 3, 2, 'REGION 2 · Singapore (warm standby)', 'vpc', { px: 74 })],
      nodes: [N('u', 0, 1, '👥', 'Users', ''), N('dns', 1, 1, '🧭', 'Route 53', 'health check'), N('a1', 1, 0, '🖥️', 'App', 'full size'), N('d1', 2, 0, '🗄️', 'Database', ''), N('a2', 1, 2, '🖥️', 'App', 'small, running'), N('d2', 2, 2, '🗄️', 'Replica', 'seconds behind'), N('v', 3, 2, '🔒', 'Backup vault', 'locked, other account')],
      steps: [
        { say: 'Normal day: Region 1 serves users. The database replicates to Region 2, a few seconds behind.', go: [['u', 'dns', '', 'info', 0], ['dns', 'a1', '', 'ok', 1], ['a1', 'd1', '', 'ok', 2], ['d1', 'd2', 'async copy', 'key', 2]], set: { a1: 'ok', d1: 'ok', d2: 'ok' } },
        { say: 'Backups are copied to a locked vault in a separate account, where nobody can delete them.', go: [['d2', 'v', 'backup', 'key']], set: { v: 'ok' } },
        { say: 'Region 1 becomes unreachable. Health checks fail.', go: [['dns', 'a1', '', 'block']], set: { a1: 'bad', d1: 'bad', dns: 'hot' } },
        { say: 'Promote the replica and scale up the small app. Data from the last few seconds may be lost: that is the RPO.', go: [['a2', 'd2', 'promote', 'warn']], set: { a2: { s: 'ok', sub: 'scaled up' }, d2: { s: 'ok', label: 'Database', sub: 'promoted' } } },
        { say: 'DNS now sends users to Region 2. The time from failure to here is the RTO: minutes, because the plan was practised.', go: [['u', 'dns', '', 'info', 0], ['dns', 'a2', '', 'ok', 1]], set: { dns: 'ok' } },
      ],
    },
    idea: [
      '**Two numbers drive everything.** **RPO** (recovery point objective): how much data, measured in time, may be lost. **RTO** (recovery time objective): how long may you be down. Ask the *business*, for each system. "Zero and zero" is a valid answer only together with its price.',
      '**Four strategies, from cheap to expensive.** *Backup and restore*: hours; you pay for storage only. *Pilot light*: data is replicated and the core is ready but switched off; tens of minutes. *Warm standby*: a small copy is running; minutes. *Active-active*: all Regions serve users; near zero, with the highest cost and hard data conflicts.',
      '**Infrastructure as code is a requirement.** If the environment was made by clicking, you cannot rebuild it in another Region under pressure. The same goes for container images, secrets, certificates, KMS keys and service quotas in the second Region: prepare them beforehand.',
      '**Two different disasters.** A lost *Region* needs a copy elsewhere. Lost or corrupted *data* needs history: point-in-time recovery and immutable backups in another account. A replica copies corruption in seconds, so you need both.',
      '**Practise.** Restore a backup every month and fail over on a game day at least once a year. Measure the real RPO and RTO. Decide who may press the button, and plan the way *back* to the first Region, which is often harder than the failover.',
    ],
    code: { title: 'DNS failover and a cross-Region copy', lang: 'hcl', src: `resource "aws_route53_health_check" "primary" {
  fqdn              = "mumbai.api.shop.com"
  type              = "HTTPS"
  port              = 443
  resource_path     = "/healthz"
  request_interval  = 10
  failure_threshold = 3
}

resource "aws_route53_record" "primary" {
  zone_id         = var.zone_id
  name            = "api.shop.com"
  type            = "CNAME"
  ttl             = 30                       # low, so clients move quickly
  records         = ["mumbai.api.shop.com"]
  set_identifier  = "primary"
  health_check_id = aws_route53_health_check.primary.id
  failover_routing_policy { type = "PRIMARY" }
}
resource "aws_route53_record" "secondary" {
  zone_id        = var.zone_id
  name           = "api.shop.com"
  type           = "CNAME"
  ttl            = 30
  records        = ["singapore.api.shop.com"]
  set_identifier = "secondary"
  failover_routing_policy { type = "SECONDARY" }
}

resource "aws_db_instance" "replica" {       # cross-Region read replica
  provider            = aws.singapore
  replicate_source_db = aws_db_instance.main.arn
  instance_class      = "db.m7g.large"
}
# on the day:  aws rds promote-read-replica --db-instance-identifier replica` },
    parts: [
      { t: 'RPO', d: 'Maximum acceptable data loss, measured in time.' },
      { t: 'RTO', d: 'Maximum acceptable time until the service works again.' },
      { t: 'Pilot light', d: 'Data is live in the second Region; servers are off until needed.' },
      { t: 'Warm standby', d: 'A small but complete copy is running and can be scaled up.' },
    ],
    use: ['Systems with contracts, legal duties or high cost of downtime.', 'At least tested, isolated backups for *everything*.'],
    skip: [{ when: 'Hours of downtime are acceptable', instead: 'Tested backups can be enough; skip a second live Region' }],
    watch: ['Replication is not a backup.', 'Failing over automatically on a short glitch can cause more damage than the glitch. Many teams automate the steps but let a person decide.', 'Quotas in the second Region may be too small to launch your full fleet.', 'Data-residency laws may forbid some Regions.'],
    interview: [
      { q: 'Explain the four disaster recovery strategies.', a: 'Backup and restore (cheapest, hours), pilot light (data replicated, compute off, tens of minutes), warm standby (a small running copy, minutes), and multi-site active-active (near zero, most expensive). Choose by RPO, RTO and budget.' },
      { q: 'How is disaster recovery different from high availability?', a: 'High availability handles frequent, small failures automatically within a Region. Disaster recovery handles rare, large events, such as losing a Region or all data, usually with a documented procedure and some data loss.' },
      { q: 'The business wants an RPO of 1 minute and an RTO of 15 minutes. What do you propose?', a: 'A warm standby in a second Region: continuous asynchronous replication (Aurora Global Database typically lags about a second), a small running app tier, DNS failover, infrastructure as code, plus immutable backups in another account. Then a drill to prove the 15 minutes.' },
    ],
    quiz: { q: 'An RPO of one hour means…', options: ['You may lose at most one hour of data', 'The system must be back within one hour', 'Backups must be kept for at least one hour'], answer: 0, why: 'RPO measures data loss. The time to recover is the RTO.', notes: ['', 'That is the RTO, the recovery time objective.', 'That is retention. RPO is about how recent the newest copy is.'] },
    docs: docs('whitepapers/latest/disaster-recovery-workloads-on-aws/disaster-recovery-workloads-on-aws.html'),
  },

  {
    id: 'cost-optimization', after: 'disaster-recovery', cat: 'design', icon: '💰', name: 'Cost optimization', full: 'Paying for what you use, and using what you pay for', lab: 'cost',
    modeLabels: ['😖 Surprise bill', '✅ Managed cost'],
    tagline: 'See it, switch it off, shrink it, then commit to it. In that order.',
    why: 'In the cloud every engineer can spend money, and nothing stops by itself. Bills grow quietly through forgotten servers, oversized databases and data transfer that nobody noticed.',
    analogy: 'A house with the lights on in every room. First find the switches, then turn off empty rooms, then buy efficient bulbs, and only then sign a yearly contract for the electricity you really need.',
    without: {
      nodes: [N('a', 0, 0, '🖥️', 'Dev servers', 'on 24/7'), N('b', 0, 1, '🗄️', 'Database', '8% CPU'), N('c', 0, 2, '💽', 'Old volumes', 'not attached'), N('d', 1.4, 2, '📤', 'NAT gateway', 'S3 traffic'), N('bill', 2.4, 1, '💳', 'One big bill', 'no tags'), N('cfo', 3.05, 2, '😱', 'Finance', '')],
      steps: [
        { say: 'Dev servers run all night and at weekends. The database is far larger than needed.', go: [['a', 'bill', '', 'warn'], ['b', 'bill', '', 'warn']], set: { a: 'warn', b: 'warn' } },
        { say: 'Volumes of deleted servers remain, and S3 traffic takes the expensive path through NAT.', go: [['c', 'bill', '', 'warn'], ['d', 'bill', 'per GB', 'warn']], set: { c: 'warn', d: 'warn' } },
        { say: 'The bill doubles. Without tags, nobody can say which team or product caused it.', go: [['bill', 'cfo', '×2', 'bad']], set: { bill: 'bad', cfo: 'bad' } },
      ],
    },
    with: {
      nodes: [N('tag', 0, 1, '🏷️', '1. See', 'tags + budgets'), N('off', 1, 0, '🌙', '2. Switch off', 'nights, unused'), N('fit', 1, 2, '📐', '3. Right-size', 'match real use'), N('com', 2, 0, '🤝', '4. Commit', 'Savings Plans'), N('spot', 2, 2, '🎯', '4. Spot', 'batch jobs'), N('bill', 3.05, 1, '💳', 'Bill', '')],
      steps: [
        { say: 'First make cost visible: tags for team and product, a budget with alerts, and anomaly detection.', set: { tag: 'ok', bill: 'warn' } },
        { say: 'Switch things off. A dev environment used 50 hours a week costs 70% less if it stops for the other 118.', go: [['tag', 'off', '', 'ok']], set: { off: 'ok' } },
        { say: 'Make the rest smaller. A machine at 8% CPU can often be half the size or less.', go: [['tag', 'fit', '', 'ok']], set: { fit: 'ok' } },
        { say: 'Only now commit: a one- or three-year Savings Plan for the steady part, for a large discount.', go: [['off', 'com', '', 'ok'], ['fit', 'com', '', 'ok']], set: { com: 'ok' } },
        { say: 'Run work that can be interrupted on Spot, at up to 90% less.', go: [['fit', 'spot', '', 'ok', 0], ['spot', 'bill', '', 'ok', 1], ['com', 'bill', '', 'ok', 1]], set: { spot: 'ok', bill: { s: 'ok', sub: 'under control' } } },
      ],
    },
    idea: [
      '**Order matters.** If you commit before right-sizing, you sign a contract for waste. So: *visibility → switch off → right-size → better architecture → commitments*.',
      '**Ways to pay for compute.** *On-Demand*: full price, no commitment. *Savings Plans* and *Reserved Instances*: up to about 72% less for one or three years. *Spot*: up to 90% less, but AWS can take the machine back with two minutes’ warning, so use it for batch jobs, CI and stateless workers. A mix is normal: a committed base, On-Demand for variation, Spot for batch.',
      '**The quiet costs:** NAT gateway processing, traffic between AZs and to the internet, unattached EBS volumes, old snapshots, public IPv4 addresses, idle load balancers, and CloudWatch Logs without an expiry date. Together they are often larger than people expect.',
      '**Architecture saves the most.** Graviton (ARM) processors usually give better price-performance for the same work. S3 lifecycle rules, CloudFront in front of S3, gateway endpoints instead of NAT, caching repeated queries, and scaling to zero with serverless all lower the bill without buying anything.',
      '**Measure unit cost, not only the total.** "₹0.40 per order" tells you whether growth is healthy. A bill that doubles while orders triple is good news.',
      '**Make it a habit.** Show the cost to the team that causes it, look at the top five services monthly, and require an expiry tag for experiments.',
    ],
    code: { title: 'Find waste, and set an alarm', lang: 'bash', src: `# top services last month
aws ce get-cost-and-usage --time-period Start=2026-04-01,End=2026-05-01 \\
  --granularity MONTHLY --metrics UnblendedCost \\
  --group-by Type=DIMENSION,Key=SERVICE

# volumes attached to nothing (pure waste)
aws ec2 describe-volumes --filters Name=status,Values=available \\
  --query 'Volumes[].[VolumeId,Size,CreateTime]' --output table

# log groups that keep everything for ever
aws logs describe-log-groups \\
  --query 'logGroups[?!retentionInDays].[logGroupName,storedBytes]' --output table
aws logs put-retention-policy --log-group-name /ecs/shop --retention-in-days 30

# recommendations for smaller sizes (Compute Optimizer must be enabled)
aws compute-optimizer get-ec2-instance-recommendations \\
  --query 'instanceRecommendations[].[instanceArn,finding]' --output table

# stop S3 traffic from passing through NAT: this endpoint is free
aws ec2 create-vpc-endpoint --vpc-id vpc-1 --vpc-endpoint-type Gateway \\
  --service-name com.amazonaws.ap-south-1.s3 --route-table-ids rtb-private` },
    parts: [
      { t: 'Savings Plan', d: 'A promise to spend an amount per hour for one or three years, for a discount.' },
      { t: 'Spot Instance', d: 'Spare capacity at a large discount, which can be reclaimed at two minutes’ notice.' },
      { t: 'Right-sizing', d: 'Choosing the size that matches measured use.' },
      { t: 'Cost allocation tag', d: 'A label such as `team=checkout` that splits the bill.' },
    ],
    use: ['From the first day: a budget alert takes five minutes.', 'Every month: the five largest services and any anomaly.'],
    skip: [{ when: 'A saving would remove backups, monitoring or a second zone in production', instead: 'Keep them' }, { when: 'Your usage is still changing quickly', instead: 'Wait before committing to Savings Plans or Reserved Instances' }],
    watch: ['Tags work only after you activate them for billing, and not for past costs.', 'Do not save on backups, monitoring or a second zone in production.', 'Do not run a database on Spot.', 'AWS Budgets *alerts* you; by itself it does not stop spending.'],
    interview: [
      { q: 'The AWS bill doubled. How do you investigate?', a: 'Open Cost Explorer, group by service and then by usage type and tag, and find the day it changed. Compare that with deployments and CloudTrail. Typical causes: data transfer, NAT, a runaway Lambda loop, logs, or a forgotten large instance. Fix it, then add a budget and anomaly alerts.' },
      { q: 'On-Demand, Savings Plans or Spot?', a: 'Cover the steady minimum with Savings Plans, use On-Demand for normal variation, and Spot for work that can be interrupted and retried. Spread Spot over several instance types and zones.' },
      { q: 'How can data transfer costs be reduced?', a: 'Serve static content through CloudFront, use gateway endpoints for S3 and DynamoDB, keep chatty services in the same AZ where availability allows, compress responses, and avoid moving data between Regions.' },
    ],
    quiz: { q: 'What should you do BEFORE you buy a three-year Savings Plan?', options: ['Remove unused resources and right-size the rest', 'Buy it first, because the discount also covers unused resources', 'Move all steady workloads to Spot Instances'], answer: 0, why: 'Otherwise you commit for years to capacity you do not need.', notes: ['', 'You would commit to paying for waste for three years.', 'Spot can be interrupted at short notice, so it does not suit everything.'] },
    docs: docs('wellarchitected/latest/cost-optimization-pillar/welcome.html'),
  },
];
