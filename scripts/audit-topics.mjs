/* Audits the "concepts to master" lists: for every topic, where it is taught and how deeply.
   Run: node scripts/audit-topics.mjs [--all | --md]   (default prints only topics that need a look; --md prints the COVERAGE.md tables)
   Each entry is 'Topic name|regex that finds it'. A topic passes when
     1. a lesson names it in its title or `covers` list,
     2. that lesson has every format: explanation, animation (5+ steps), code, 2+ interview questions, quiz, and
     3. the topic is worked on in at least three separate places of it (explanation, animation steps, code, questions), or is the lesson's title.
   This is a keyword test: it finds gaps, it cannot judge quality. */
import { TRACK_BY_ID } from '../src/learn/tracks.js';
import { TOPICS } from '../src/aws/content/index.js';

const LISTS = {
  js: `Execution Context|execution context
Call Stack|call stack
Hoisting|hoist
Closures|closure
Scope: Global/Function/Block|block.scope|block
Lexical Environment|lexical
this Keyword|\`this\`
Prototypes & Inheritance|prototype
Event Loop|event loop
Microtasks & Macrotasks|macrotask|microtask
Promises|promise
Async/Await|await
Callback Functions|callback
Higher-Order Functions|higher-order
Event Delegation|delegat
Bubbling & Capturing|captur
Debouncing & Throttling|throttl
Shallow vs Deep Copy|deep copy|structuredClone
Call, Apply & Bind|bind
Currying|curr(y|ied)
Memoization|memoi
Garbage Collection|garbage|mark-and-sweep
Memory Management|memory
CommonJS & ES Modules|commonjs|ESM
Map, Set, WeakMap, WeakSet|weakset|weakmap
Iterators & Generators|generator
Error Handling|try/catch|catch
Strict Mode|strict`,
  react: `Component Lifecycle|lifecycle|unmount
Functional Components|function component|component is a function|plain function
Props and State|props
State Management|state management|global state
Local vs Global State|global state|global
useState|useState|setCount|setN
useEffect|useEffect|effect
useContext|useContext
useReducer|useReducer|reducer
useRef|useRef
useMemo|useMemo
useCallback|useCallback
Custom Hooks|custom hook
Controlled vs Uncontrolled|uncontrolled
Component Re-rendering|re-render
Reconciliation|reconcil
Virtual DOM|virtual dom
React Fiber|fiber
React.memo|React\\.memo|memo\\(|\`memo\`
State Batching|batch
React Keys|key
Conditional Rendering|condition|ternary
Component Composition|composition|children
Higher-Order Components|higher-order|HOC
Error Boundaries|boundar
Lazy Loading|lazy
Code Splitting|split
Suspense|suspense
Redux Toolkit|redux
Context API|context
Zustand|zustand
TanStack Query|useQuery|query
API Integration|api|fetch
Forms & Validation|validat
Performance Optimization|profil|performance|virtuali
React Testing|testing|getByRole
Component Libraries|component librar|headless|radix|MUI
Server vs Client State|server state`,
  next: `Next.js Architecture|architecture|SWC|turbopack|request pipeline
App vs Pages Router|pages router|pages/
Server Components|server component
Client Components|client component|use client
SSR|SSR
SSG|SSG
ISR|ISR
CSR|CSR
Hydration|hydrat
Streaming & Suspense|suspense
Server Actions|server action|use server
Route Handlers|route handler
API Routes|api route|pages/api
Dynamic Routing|dynamic|\\[slug\\]|\\[id\\]
Nested Routing|nest
Middleware / Proxy|middleware|proxy
Data Fetching Strategies|parallel|waterfall|sequential
Caching & Revalidation|revalidat
Cache Invalidation|revalidateTag|invalidat
Metadata & SEO|metadata
Image Optimization|next/image|<Image|image
Font Optimization|font
Lazy Loading|lazy|dynamic\\(
Code Splitting|split
Auth & Authorization|authori[sz]
Cookies & Sessions|cookie|session
Environment Variables|NEXT_PUBLIC|environment variable
Error Handling|notFound|global-error|error\\.(js|tsx)
Loading & Error UI|error\\.(js|tsx)
Parallel & Intercept Routes|intercept
Production Optimization|bundle.analy|web vitals|production`,
  node: `Node.js Architecture|architecture|libuv
V8 Engine|V8
Libuv|libuv
Event Loop|event loop
Event Loop Phases|phase
Single-threaded Model|single.thread|one thread
Worker Threads|worker
Cluster Module|cluster
Child Processes|child|spawn|fork
Async Programming|async
Callbacks/Promises/Async|callback
Streams & Buffers|buffer
Readable/Writable/Duplex|duplex|transform
EventEmitter|emit
Node.js Modules|require
CommonJS vs ES Modules|commonjs|ES module|ESM
Middleware Architecture|middleware
Express.js Architecture|express
REST API Design|REST|resource
HTTP Methods & Status|status|PATCH
Auth & Authorization|authori[sz]
JWT & Refresh Tokens|refresh
Session Management|session
Error Handling|error
Global Exception Handling|uncaughtException|unhandledRejection
File Upload & Streaming|upload|multer
Rate Limiting|rate.limit|token bucket
CORS|CORS|preflight
Security Best Practices|helmet|injection
Input Validation|validat|zod
Caching with Redis|redis
Connection Pooling|pool
DB Transactions|transaction|ROLLBACK
Background Jobs|job
Message Queues|queue
WebSockets|websocket
Socket.IO|socket\\.io
Logging & Monitoring|log
Memory Leaks|leak
Performance Optimization|profil|performance|flame
Graceful Shutdown|SIGTERM
Unit & Integration Tests|integration
Scalability & Load Balancing|balanc`,
  sql: `Database Fundamentals|relational|table
Normalization|normal
Primary & Foreign Keys|foreign key
Unique Constraints|unique
Indexing|index
Clustered vs Secondary|clustered|secondary
Composite Indexes|composite|leftmost
Covering Indexes|covering
Query Optimization|sargable|optimi[sz]|slow quer
EXPLAIN / EXPLAIN ANALYZE|explain
Joins|join
Subqueries|subquer
Correlated Subqueries|correlated
CTEs|CTE|with recursive
Window Functions|window|OVER
Aggregate Functions|aggregate|SUM\\(
GROUP BY & HAVING|having
Stored Procedures|procedure
Functions & Triggers|trigger
Views|view
Transactions|transaction
ACID Properties|atomic|durab
Isolation Levels|isolation|repeatable
Locks & Deadlocks|deadlock
MVCC|MVCC|undo
InnoDB Architecture|innodb|buffer pool|redo log
Query Execution|query execution|optimi[sz]er|parser|executor
Pagination|paginat|keyset|OFFSET
Connection Pooling|pool
Replication|replica
Read Replicas|read replica|replica
Partitioning|partition
Sharding|shard
Backup & Recovery|backup|point-in-time|binlog
Performance Optimization|slow query log|performance`,
  mongo: `NoSQL Fundamentals|NoSQL
Document-Oriented DB|document
Collections & Documents|collection
BSON|BSON
Schema Design|schema
Embedded vs Referenced|embed
CRUD Operations|insertOne|updateOne
Query Operators|\\$gt|\\$in|operator
Projection|projection
Indexing|index
Compound Indexes|compound|ESR
Multikey Indexes|multikey
Text Indexes|text index|\\$text
Geospatial Indexes|geo|2dsphere
Aggregation Pipeline|pipeline
$match, $group, $project|\\$group
$lookup|\\$lookup
$unwind|\\$unwind
$facet|\\$facet
Schema Validation|jsonSchema|validator
Transactions|transaction
ACID Transactions|atomic|ACID
Replication|replica|oplog
Replica Sets|election|primary
Sharding|shard
Shard Keys|shard key
Read & Write Concerns|write concern|majority
Read Preferences|read preference|secondaryPreferred
Change Streams|change stream|watch
TTL Indexes|TTL|expireAfter
Connection Pooling|pool
Performance Optimization|explain|performance
Mongoose ODM|mongoose
Populate vs Aggregation|populate
Mongoose Middleware|hook|pre\\(
Mongoose Schema Design|virtual|schema`,
  aws: `Cloud Fundamentals|availability zone|shared responsibility
IAM (Users/Roles/Policies)|IAM
EC2|EC2
S3|S3
EBS|EBS
VPC|VPC
Subnets|subnet
Route Tables|route table
Internet Gateway|internet gateway
NAT Gateway|NAT
Security Groups & NACLs|NACL|Network ACL
Load Balancers (ALB/NLB)|NLB|network load balancer
Auto Scaling Groups|auto scaling
Route 53|route 53
CloudFront|cloudfront
API Gateway|api gateway
Lambda|lambda
ECS|ECS
EKS|EKS
ECR|ECR
RDS|RDS
DynamoDB|dynamodb
ElastiCache / Redis|elasticache
SQS|SQS
SNS|SNS
EventBridge|eventbridge
Step Functions|step functions
Secrets Manager|secrets manager
SSM Parameter Store|parameter store
CloudWatch|cloudwatch
CloudTrail|cloudtrail
AWS KMS|KMS
S3 Lifecycle Policies|lifecycle
CodePipeline / CodeBuild|codepipeline|codebuild
Docker on AWS|docker|image
Serverless Architecture|serverless
High Availability|high availability|multi-az
Fault Tolerance|fault toleran
Disaster Recovery|disaster recovery|pilot light
Horizontal vs Vertical|vertical
Cost Optimization|savings plan|cost optimi[sz]
Security Best Practices|guardduty|security best practice
IaC (CFN / CDK / Terraform)|terraform`,
};

const str = (x) => (typeof x === 'string' ? x : JSON.stringify(x ?? ''));
const parts = {
  aws: (t) => ({ id: t.id, name: t.name, head: `${t.name} ${t.full}`, title: `${t.name} ${t.full}`, lab: !!t.lab, full: t.idea?.length >= 3 && !!t.code?.src && t.interview?.length >= 2 && !!t.quiz, prose: str([t.tagline, t.why, t.idea, t.parts, t.use, t.watch]), sim: [...(t.without?.steps || []), ...(t.with?.steps || [])].map((s) => s.say), code: str(t.code), qa: (t.interview || []).map((q) => str(q)) }),
  learn: (l) => ({ id: l.id, name: l.title, head: l.title, title: `${l.title} ${l.covers.join(' ')}`, lab: !!l.lab, full: l.idea?.length >= 2 && !!l.code?.src && l.interview?.length >= 2 && !!l.quiz, prose: str([l.definition, l.idea, l.remember]), sim: (l.sim.sims || [l.sim]).flatMap((s) => s.steps.map((x) => x.say + str(x.set))), code: l.code.src, qa: l.interview.map(str) }),
};

const all = process.argv.includes('--all');
const md = process.argv.includes('--md');
let weak = 0; let total = 0;
for (const [k, raw] of Object.entries(LISTS)) {
  const lessons = (k === 'aws' ? TOPICS.map(parts.aws) : TRACK_BY_ID[k].lessons.map(parts.learn));
  const topics = raw.split('\n');
  console.log(md ? `\n### ${k === 'aws' ? 'AWS' : TRACK_BY_ID[k].name} (${topics.length})\n\n| Topic | Lesson | Animation steps | Lab |\n|---|---|---|---|` : `\n## ${k}`);
  for (const line of topics) {
    const [name, ...rx] = line.split('|');
    const re = new RegExp(rx.join('|').replace(/^\||\|$/g, ''), 'gi'); const has = (s) => (s.match(re) || []).length;
    const plain = (s) => s.toLowerCase().replace(/[^a-z0-9$]/g, '');
    const named = (l, f) => has(l[f]) > 0 || plain(l[f]).includes(plain(name));
    const best = lessons.map((l) => {
      const p = has(l.prose); const s = l.sim.filter((x) => has(x)).length; const c = has(l.code); const q = l.qa.filter((x) => has(x)).length;
      const t = named(l, 'head') ? 2 : named(l, 'title') ? 1 : 0;
      return { l, p, s, c, q, t, places: Math.min(p, 3) + s + Math.min(c, 1) + q, score: Math.min(p, 5) + Math.min(s, 5) * 1.5 + Math.min(c, 3) + q * 2 + t * 6 + (plain(l.name) === plain(name) ? 20 : 0) };
    }).sort((a, b) => b.score - a.score)[0];
    const ok = best.t > 0 && best.l.full && best.l.sim.length >= 5 && (best.places >= 3 || best.t === 2);
    total += 1; if (!ok) weak += 1;
    if (md) console.log(`| ${name} | ${best.l.name} (\`${best.l.id}\`) | ${best.l.sim.length} | ${best.l.lab ? 'yes' : ''} |`);
    else if (all || !ok) console.log(`${ok ? 'ok  ' : 'LOOK'} ${name.padEnd(32)} ${best.l.id.padEnd(24)} named:${best.t} prose:${best.p} anim:${best.s} code:${best.c} qa:${best.q}`);
  }
}
if (!md) console.log(`\n${total - weak}/${total} topics pass, ${weak} need a look`);
