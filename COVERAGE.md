# Topic coverage: the "Concepts to master" lists

Seven lists (JavaScript, React, Next.js, Node.js, SQL, MongoDB, AWS), 254 topics. This file says how coverage is checked, what was added, and where each topic is taught.

## Plan and method

1. **List** every topic in `scripts/audit-topics.mjs`, with a pattern that finds it.
2. **Audit** (`node scripts/audit-topics.mjs`). A topic passes when a lesson names it, that lesson has every format (explanation, animation with 5+ steps, code, 2+ interview questions, quiz), and the topic is worked on in at least three places, or is the lesson's title.
3. **Read by hand.** The audit is a keyword test: it finds gaps but cannot judge quality. Topics squeezed into one sentence of a broad lesson were treated as missing.
4. **Add** a full lesson for each gap. No one-line definitions: definition, real case, problem, 2-3 animated step-throughs, in-depth explanation, pitfalls, code, interview Q&A, quiz, and a hands-on lab where trying it teaches more than reading.
5. **Verify**: `node scripts/validate-topics.mjs` (every step points to a real line, panel or box), lint, tests, build, and a browser run at 1280 and 390 px.

## Result

| | Before | After |
|---|---|---|
| Topics passing the audit | 192 / 254 | 254 / 254 |
| Dev Fundamentals lessons | 118 | 144 |
| AWS topics | 30 | 46 |
| AWS topics with in-depth text, code and interview Q&A | 0 | 46 |

Of the 62 topics that failed before, 43 are the whole AWS list: 16 had no lesson, and the others had good animations but only one-line definitions, no code and no interview questions.

- **JavaScript, MongoDB:** already complete, nothing added.
- **SQL (+10):** unique constraints & upserts, correlated subqueries, pagination, clustered/covering indexes, query execution, performance method, InnoDB, replication, partitioning vs sharding, backup & recovery.
- **Next.js (+9):** architecture, nested routing, data fetching, cache invalidation, API routes, sessions & authorization, error handling, lazy loading, production.
- **React (+4):** forms & validation, API integration, component libraries, performance.
- **Node.js (+3):** stream types, file upload, performance.
- **AWS (+16):** cloud fundamentals, subnets & routing, security groups & NACLs, EBS, S3 lifecycle, ALB vs NLB, Docker on AWS, serverless architecture, Parameter Store, security best practices, CloudFormation/CDK/Terraform, scaling, high availability, fault tolerance, disaster recovery, cost optimization.
- **14 new labs**, seven in `src/learn/labs2.jsx` and seven in `src/aws/labs.jsx`.

## Where each topic is taught

"Animation steps" and "Lab" describe the lesson as a whole. Regenerate with `node scripts/audit-topics.mjs --md`.

### JavaScript (28)

| Topic | Lesson | Animation steps | Lab |
|---|---|---|---|
| Execution Context | Execution Context & Call Stack (`execution-context`) | 11 |  |
| Call Stack | Execution Context & Call Stack (`execution-context`) | 11 |  |
| Hoisting | Hoisting & the Temporal Dead Zone (`hoisting`) | 8 |  |
| Closures | Closures (`closures`) | 10 |  |
| Scope: Global/Function/Block | Scope & Lexical Environment (`scope-lexical`) | 10 |  |
| Lexical Environment | Scope & Lexical Environment (`scope-lexical`) | 10 |  |
| this Keyword | this, call, apply & bind (`this-bind`) | 12 |  |
| Prototypes & Inheritance | Prototypes & Inheritance (`prototypes`) | 8 |  |
| Event Loop | Event Loop, Microtasks & Macrotasks (`event-loop`) | 18 |  |
| Microtasks & Macrotasks | Event Loop, Microtasks & Macrotasks (`event-loop`) | 18 |  |
| Promises | Promises (`promises`) | 10 |  |
| Async/Await | Async / Await (`async-await`) | 9 |  |
| Callback Functions | Callback Functions (`callbacks`) | 6 |  |
| Higher-Order Functions | Higher-Order Functions & Currying (`hof-currying`) | 8 |  |
| Event Delegation | Event Delegation, Bubbling & Capturing (`delegation`) | 7 | yes |
| Bubbling & Capturing | Event Delegation, Bubbling & Capturing (`delegation`) | 7 | yes |
| Debouncing & Throttling | Debouncing, Throttling & Memoization (`debounce-memo`) | 11 | yes |
| Shallow vs Deep Copy | Shallow vs Deep Copy (`copy`) | 6 | yes |
| Call, Apply & Bind | this, call, apply & bind (`this-bind`) | 12 |  |
| Currying | Higher-Order Functions & Currying (`hof-currying`) | 8 |  |
| Memoization | Debouncing, Throttling & Memoization (`debounce-memo`) | 11 | yes |
| Garbage Collection | Memory Management & Garbage Collection (`memory-gc`) | 9 |  |
| Memory Management | Memory Management & Garbage Collection (`memory-gc`) | 9 |  |
| CommonJS & ES Modules | CommonJS & ES Modules (`modules`) | 9 |  |
| Map, Set, WeakMap, WeakSet | Map, Set, WeakMap & WeakSet (`collections`) | 10 |  |
| Iterators & Generators | Iterators & Generators (`iterators-generators`) | 7 |  |
| Error Handling | Error Handling & Strict Mode (`errors-strict`) | 10 |  |
| Strict Mode | Error Handling & Strict Mode (`errors-strict`) | 10 |  |

### React.js (38)

| Topic | Lesson | Animation steps | Lab |
|---|---|---|---|
| Component Lifecycle | useEffect & the Component Lifecycle (`useeffect`) | 7 | yes |
| Functional Components | Components, Props & State (`components-props-state`) | 6 |  |
| Props and State | Components, Props & State (`components-props-state`) | 6 |  |
| State Management | State Management: Local, Global, Redux Toolkit & Zustand (`state-management`) | 13 |  |
| Local vs Global State | State Management: Local, Global, Redux Toolkit & Zustand (`state-management`) | 13 |  |
| useState | useState & State Batching (`usestate-batching`) | 9 | yes |
| useEffect | useEffect & the Component Lifecycle (`useeffect`) | 7 | yes |
| useContext | useReducer, useContext & the Context API (`reducer-context`) | 10 |  |
| useReducer | useReducer, useContext & the Context API (`reducer-context`) | 10 |  |
| useRef | useRef, Controlled vs Uncontrolled & Forms (`refs-forms`) | 9 | yes |
| useMemo | useMemo, useCallback, React.memo & Performance (`memoization`) | 6 | yes |
| useCallback | useMemo, useCallback, React.memo & Performance (`memoization`) | 6 | yes |
| Custom Hooks | Custom Hooks (`custom-hooks`) | 5 |  |
| Controlled vs Uncontrolled | useRef, Controlled vs Uncontrolled & Forms (`refs-forms`) | 9 | yes |
| Component Re-rendering | Re-rendering, Virtual DOM & Reconciliation (`rerender-vdom`) | 10 | yes |
| Reconciliation | Re-rendering, Virtual DOM & Reconciliation (`rerender-vdom`) | 10 | yes |
| Virtual DOM | Re-rendering, Virtual DOM & Reconciliation (`rerender-vdom`) | 10 | yes |
| React Fiber | React Fiber & Concurrent Rendering (`fiber`) | 6 |  |
| React.memo | useMemo, useCallback, React.memo & Performance (`memoization`) | 6 | yes |
| State Batching | useState & State Batching (`usestate-batching`) | 9 | yes |
| React Keys | Keys & Conditional Rendering (`keys-conditional`) | 8 | yes |
| Conditional Rendering | Keys & Conditional Rendering (`keys-conditional`) | 8 | yes |
| Component Composition | Composition, HOCs & Component Libraries (`composition-hoc`) | 8 |  |
| Higher-Order Components | Composition, HOCs & Component Libraries (`composition-hoc`) | 8 |  |
| Error Boundaries | Error Boundaries (`error-boundaries`) | 5 |  |
| Lazy Loading | Lazy Loading, Code Splitting & Suspense (`lazy-suspense`) | 6 |  |
| Code Splitting | Lazy Loading, Code Splitting & Suspense (`lazy-suspense`) | 6 |  |
| Suspense | Lazy Loading, Code Splitting & Suspense (`lazy-suspense`) | 6 |  |
| Redux Toolkit | State Management: Local, Global, Redux Toolkit & Zustand (`state-management`) | 13 |  |
| Context API | useReducer, useContext & the Context API (`reducer-context`) | 10 |  |
| Zustand | State Management: Local, Global, Redux Toolkit & Zustand (`state-management`) | 13 |  |
| TanStack Query | TanStack Query & API Integration (`tanstack-query`) | 6 |  |
| API Integration | TanStack Query & API Integration (`tanstack-query`) | 6 |  |
| Forms & Validation | Forms & Validation in Depth (`forms-validation`) | 9 | yes |
| Performance Optimization | React Performance Optimization (`performance`) | 11 | yes |
| React Testing | React Testing (`react-testing`) | 5 |  |
| Component Libraries | Component Libraries & Design Systems (`component-libraries`) | 8 |  |
| Server vs Client State | State Management: Local, Global, Redux Toolkit & Zustand (`state-management`) | 13 |  |

### Next.js (31)

| Topic | Lesson | Animation steps | Lab |
|---|---|---|---|
| Next.js Architecture | Next.js Architecture: Build, Server & Browser (`architecture`) | 13 |  |
| App vs Pages Router | App Router, File-based & Dynamic Routing (`routing`) | 8 |  |
| Server Components | Server Components vs Client Components (`server-client`) | 5 | yes |
| Client Components | Server Components vs Client Components (`server-client`) | 5 | yes |
| SSR | CSR, SSR, SSG & ISR: Choosing a Rendering Strategy (`rendering-strategies`) | 9 | yes |
| SSG | CSR, SSR, SSG & ISR: Choosing a Rendering Strategy (`rendering-strategies`) | 9 | yes |
| ISR | CSR, SSR, SSG & ISR: Choosing a Rendering Strategy (`rendering-strategies`) | 9 | yes |
| CSR | CSR, SSR, SSG & ISR: Choosing a Rendering Strategy (`rendering-strategies`) | 9 | yes |
| Hydration | CSR, SSR, SSG & ISR: Choosing a Rendering Strategy (`rendering-strategies`) | 9 | yes |
| Streaming & Suspense | Streaming, Suspense & loading UI (`streaming`) | 8 |  |
| Server Actions | Server Actions & Route Handlers (`actions-handlers`) | 9 |  |
| Route Handlers | API Routes vs Route Handlers (`api-routes`) | 8 |  |
| API Routes | API Routes vs Route Handlers (`api-routes`) | 8 |  |
| Dynamic Routing | App Router, File-based & Dynamic Routing (`routing`) | 8 |  |
| Nested Routing | Nested Routing & Layout Composition (`nested-routing`) | 11 |  |
| Middleware / Proxy | Middleware & Authentication (`middleware-auth`) | 5 |  |
| Data Fetching Strategies | Data Fetching Strategies: Waterfall, Parallel, Preload (`data-fetching`) | 10 | yes |
| Caching & Revalidation | Data Fetching, the Four Caches & Revalidation (`data-caching`) | 9 |  |
| Cache Invalidation | Cache Invalidation: Time, Path & Tag (`cache-invalidation`) | 12 | yes |
| Metadata & SEO | Metadata & SEO, Image, Font Optimisation & Link Prefetching (`metadata-assets`) | 9 |  |
| Image Optimization | Metadata & SEO, Image, Font Optimisation & Link Prefetching (`metadata-assets`) | 9 |  |
| Font Optimization | Metadata & SEO, Image, Font Optimisation & Link Prefetching (`metadata-assets`) | 9 |  |
| Lazy Loading | Lazy Loading & Code Splitting (`lazy-loading`) | 7 |  |
| Code Splitting | Lazy Loading & Code Splitting (`lazy-loading`) | 7 |  |
| Auth & Authorization | Cookies, Sessions & Authorization (`sessions-authz`) | 8 |  |
| Cookies & Sessions | Cookies, Sessions & Authorization (`sessions-authz`) | 8 |  |
| Environment Variables | Environment Variables, Edge vs Node Runtime & Code Splitting (`runtime-bundling`) | 8 |  |
| Error Handling | Error Handling: error, not-found & Expected Errors (`error-handling`) | 9 |  |
| Loading & Error UI | Error Handling: error, not-found & Expected Errors (`error-handling`) | 9 |  |
| Parallel & Intercept Routes | Layouts, Templates, Route Groups, Parallel & Intercepting Routes (`layouts-routes`) | 8 |  |
| Production Optimization | Production Optimization & Core Web Vitals (`production`) | 8 |  |

### Node.js (43)

| Topic | Lesson | Animation steps | Lab |
|---|---|---|---|
| Node.js Architecture | Node.js Architecture: V8, libuv & the Single Thread (`architecture`) | 7 |  |
| V8 Engine | Node.js Architecture: V8, libuv & the Single Thread (`architecture`) | 7 |  |
| Libuv | Node.js Architecture: V8, libuv & the Single Thread (`architecture`) | 7 |  |
| Event Loop | The Event Loop and its Phases (`event-loop-phases`) | 8 |  |
| Event Loop Phases | The Event Loop and its Phases (`event-loop-phases`) | 8 |  |
| Single-threaded Model | Node.js Architecture: V8, libuv & the Single Thread (`architecture`) | 7 |  |
| Worker Threads | Worker Threads, Cluster & Child Processes (`threads`) | 13 |  |
| Cluster Module | Worker Threads, Cluster & Child Processes (`threads`) | 13 |  |
| Child Processes | Worker Threads, Cluster & Child Processes (`threads`) | 13 |  |
| Async Programming | Async Programming: Callbacks, Promises, Async/Await (`async-node`) | 6 |  |
| Callbacks/Promises/Async | Async Programming: Callbacks, Promises, Async/Await (`async-node`) | 6 |  |
| Streams & Buffers | Streams, Buffers & File Upload (`streams`) | 11 | yes |
| Readable/Writable/Duplex | Readable, Writable, Duplex & Transform (`stream-types`) | 11 |  |
| EventEmitter | EventEmitter & Node Modules (`events-modules`) | 9 |  |
| Node.js Modules | EventEmitter & Node Modules (`events-modules`) | 9 |  |
| CommonJS vs ES Modules | EventEmitter & Node Modules (`events-modules`) | 9 |  |
| Middleware Architecture | Express Architecture & Middleware (`express`) | 9 |  |
| Express.js Architecture | Express Architecture & Middleware (`express`) | 9 |  |
| REST API Design | REST API Design, HTTP Methods & Validation (`rest-api`) | 9 |  |
| HTTP Methods & Status | REST API Design, HTTP Methods & Validation (`rest-api`) | 9 |  |
| Auth & Authorization | Authentication, JWT, Refresh Tokens & Sessions (`auth`) | 13 |  |
| JWT & Refresh Tokens | Authentication, JWT, Refresh Tokens & Sessions (`auth`) | 13 |  |
| Session Management | Authentication, JWT, Refresh Tokens & Sessions (`auth`) | 13 |  |
| Error Handling | Error Handling, Crash Safety & Graceful Shutdown (`errors-shutdown`) | 11 |  |
| Global Exception Handling | Error Handling, Crash Safety & Graceful Shutdown (`errors-shutdown`) | 11 |  |
| File Upload & Streaming | File Upload: Streaming, Multipart & Presigned URLs (`file-upload`) | 13 |  |
| Rate Limiting | Rate Limiting, CORS & Security Best Practices (`security-node`) | 13 |  |
| CORS | Rate Limiting, CORS & Security Best Practices (`security-node`) | 13 |  |
| Security Best Practices | Rate Limiting, CORS & Security Best Practices (`security-node`) | 13 |  |
| Input Validation | REST API Design, HTTP Methods & Validation (`rest-api`) | 9 |  |
| Caching with Redis | Redis Caching, Connection Pooling & Transactions (`data-layer`) | 15 |  |
| Connection Pooling | Redis Caching, Connection Pooling & Transactions (`data-layer`) | 15 |  |
| DB Transactions | Redis Caching, Connection Pooling & Transactions (`data-layer`) | 15 |  |
| Background Jobs | Background Jobs & Message Queues (`queues`) | 7 |  |
| Message Queues | Background Jobs & Message Queues (`queues`) | 7 |  |
| WebSockets | WebSockets & Socket.IO (`realtime`) | 12 |  |
| Socket.IO | WebSockets & Socket.IO (`realtime`) | 12 |  |
| Logging & Monitoring | Logging, Monitoring, Memory Leaks & Performance (`observability`) | 11 |  |
| Memory Leaks | Logging, Monitoring, Memory Leaks & Performance (`observability`) | 11 |  |
| Performance Optimization | Node.js Performance Optimization (`performance`) | 12 |  |
| Graceful Shutdown | Error Handling, Crash Safety & Graceful Shutdown (`errors-shutdown`) | 11 |  |
| Unit & Integration Tests | Unit & Integration Tests (`node-testing`) | 5 |  |
| Scalability & Load Balancing | Scalability & Load Balancing (`scaling-lb`) | 6 | yes |

### SQL / MySQL (35)

| Topic | Lesson | Animation steps | Lab |
|---|---|---|---|
| Database Fundamentals | The Relational Model, Keys & Data Types (`relational-model`) | 5 |  |
| Normalization | ER Modelling, Normalisation & Denormalisation (`normalization`) | 8 |  |
| Primary & Foreign Keys | The Relational Model, Keys & Data Types (`relational-model`) | 5 |  |
| Unique Constraints | Unique Constraints & Upserts (`unique-constraints`) | 12 |  |
| Indexing | Indexes, B-Trees, Composite Indexes & EXPLAIN (`indexes`) | 9 |  |
| Clustered vs Secondary | Clustered, Secondary & Covering Indexes (`clustered-covering`) | 9 |  |
| Composite Indexes | Indexes, B-Trees, Composite Indexes & EXPLAIN (`indexes`) | 9 |  |
| Covering Indexes | Clustered, Secondary & Covering Indexes (`clustered-covering`) | 9 |  |
| Query Optimization | SQL Performance Optimization: a Method (`sql-performance`) | 11 |  |
| EXPLAIN / EXPLAIN ANALYZE | Query Execution & EXPLAIN ANALYZE (`query-execution`) | 12 |  |
| Joins | JOINs: INNER, LEFT, RIGHT, FULL, CROSS & Self (`joins`) | 8 | yes |
| Subqueries | Subqueries, CTEs & Set Operations (`subqueries-cte`) | 9 |  |
| Correlated Subqueries | Correlated Subqueries (`correlated-subqueries`) | 12 |  |
| CTEs | Subqueries, CTEs & Set Operations (`subqueries-cte`) | 9 |  |
| Window Functions | Window Functions: ROW_NUMBER, RANK, LAG & Running Totals (`window-functions`) | 8 |  |
| Aggregate Functions | GROUP BY, Aggregates & HAVING (`group-agg`) | 6 |  |
| GROUP BY & HAVING | GROUP BY, Aggregates & HAVING (`group-agg`) | 6 |  |
| Stored Procedures | Views, Stored Procedures, Functions & Triggers (`views-routines`) | 9 |  |
| Functions & Triggers | Views, Stored Procedures, Functions & Triggers (`views-routines`) | 9 |  |
| Views | Views, Stored Procedures, Functions & Triggers (`views-routines`) | 9 |  |
| Transactions | Transactions & ACID (`transactions`) | 5 |  |
| ACID Properties | Transactions & ACID (`transactions`) | 5 |  |
| Isolation Levels | Isolation Levels, Locking, Deadlocks & MVCC (`isolation-locking`) | 10 | yes |
| Locks & Deadlocks | Isolation Levels, Locking, Deadlocks & MVCC (`isolation-locking`) | 10 | yes |
| MVCC | Isolation Levels, Locking, Deadlocks & MVCC (`isolation-locking`) | 10 | yes |
| InnoDB Architecture | InnoDB Architecture (`innodb`) | 11 |  |
| Query Execution | Query Execution & EXPLAIN ANALYZE (`query-execution`) | 12 |  |
| Pagination | Pagination: OFFSET vs Keyset (`pagination`) | 10 | yes |
| Connection Pooling | Replication, Partitioning, Pooling & Prepared Statements (`sql-scale`) | 8 |  |
| Replication | Replication & Read Replicas (`replication-replicas`) | 12 |  |
| Read Replicas | Replication & Read Replicas (`replication-replicas`) | 12 |  |
| Partitioning | Partitioning vs Sharding (`partition-shard`) | 8 | yes |
| Sharding | Partitioning vs Sharding (`partition-shard`) | 8 | yes |
| Backup & Recovery | Backup & Point-in-Time Recovery (`backup-recovery`) | 9 |  |
| Performance Optimization | SQL Performance Optimization: a Method (`sql-performance`) | 11 |  |

### MongoDB (36)

| Topic | Lesson | Animation steps | Lab |
|---|---|---|---|
| NoSQL Fundamentals | NoSQL, Documents, Collections & BSON (`nosql-docs`) | 8 |  |
| Document-Oriented DB | NoSQL, Documents, Collections & BSON (`nosql-docs`) | 8 |  |
| Collections & Documents | NoSQL, Documents, Collections & BSON (`nosql-docs`) | 8 |  |
| BSON | NoSQL, Documents, Collections & BSON (`nosql-docs`) | 8 |  |
| Schema Design | Mongoose ODM & Schema Design (`mongoose-odm`) | 5 |  |
| Embedded vs Referenced | Schema Design: Embedded vs Referenced (`schema-design`) | 9 |  |
| CRUD Operations | CRUD, Query Operators & Projection (`crud-queries`) | 6 |  |
| Query Operators | CRUD, Query Operators & Projection (`crud-queries`) | 6 |  |
| Projection | CRUD, Query Operators & Projection (`crud-queries`) | 6 |  |
| Indexing | Indexing & Compound Indexes (`indexing`) | 8 | yes |
| Compound Indexes | Indexing & Compound Indexes (`indexing`) | 8 | yes |
| Multikey Indexes | Multikey, Text, Geospatial & TTL Indexes (`special-indexes`) | 12 |  |
| Text Indexes | Multikey, Text, Geospatial & TTL Indexes (`special-indexes`) | 12 |  |
| Geospatial Indexes | Multikey, Text, Geospatial & TTL Indexes (`special-indexes`) | 12 |  |
| Aggregation Pipeline | Aggregation Pipeline: $match, $group, $project (`aggregation`) | 5 | yes |
| $match, $group, $project | Aggregation Pipeline: $match, $group, $project (`aggregation`) | 5 | yes |
| $lookup | $lookup, $unwind & $facet (`lookup-unwind-facet`) | 10 |  |
| $unwind | $lookup, $unwind & $facet (`lookup-unwind-facet`) | 10 |  |
| $facet | $lookup, $unwind & $facet (`lookup-unwind-facet`) | 10 |  |
| Schema Validation | Schema Validation (`validation`) | 5 |  |
| Transactions | Transactions & ACID (`transactions`) | 9 |  |
| ACID Transactions | Transactions & ACID (`transactions`) | 9 |  |
| Replication | Replication & Replica Sets (`replication`) | 6 | yes |
| Replica Sets | Replication & Replica Sets (`replication`) | 6 | yes |
| Sharding | Sharding & Shard Keys (`sharding`) | 8 | yes |
| Shard Keys | Sharding & Shard Keys (`sharding`) | 8 | yes |
| Read & Write Concerns | Read & Write Concerns, Read Preferences (`concerns`) | 7 |  |
| Read Preferences | Read & Write Concerns, Read Preferences (`concerns`) | 7 |  |
| Change Streams | Change Streams (`change-streams`) | 5 |  |
| TTL Indexes | Multikey, Text, Geospatial & TTL Indexes (`special-indexes`) | 12 |  |
| Connection Pooling | Connection Pooling & Performance Optimization (`performance`) | 7 |  |
| Performance Optimization | Connection Pooling & Performance Optimization (`performance`) | 7 |  |
| Mongoose ODM | Mongoose ODM & Schema Design (`mongoose-odm`) | 5 |  |
| Populate vs Aggregation | Mongoose Middleware & Populate vs Aggregation (`mongoose-middleware`) | 11 |  |
| Mongoose Middleware | Mongoose Middleware & Populate vs Aggregation (`mongoose-middleware`) | 11 |  |
| Mongoose Schema Design | Mongoose ODM & Schema Design (`mongoose-odm`) | 5 |  |

### AWS (43)

| Topic | Lesson | Animation steps | Lab |
|---|---|---|---|
| Cloud Fundamentals | Cloud fundamentals (`cloud-fundamentals`) | 9 |  |
| IAM (Users/Roles/Policies) | IAM (`iam`) | 9 |  |
| EC2 | EC2 (`ec2`) | 8 |  |
| S3 | S3 (`s3`) | 7 |  |
| EBS | EBS (`ebs`) | 8 |  |
| VPC | VPC (`vpc`) | 8 |  |
| Subnets | Subnets & routing (`subnets-routing`) | 8 | yes |
| Route Tables | Subnets & routing (`subnets-routing`) | 8 | yes |
| Internet Gateway | Subnets & routing (`subnets-routing`) | 8 | yes |
| NAT Gateway | Subnets & routing (`subnets-routing`) | 8 | yes |
| Security Groups & NACLs | Security groups & NACLs (`security-groups-nacl`) | 8 | yes |
| Load Balancers (ALB/NLB) | ALB vs NLB (`nlb`) | 8 |  |
| Auto Scaling Groups | Auto Scaling (`auto-scaling`) | 8 |  |
| Route 53 | Route 53 (`route53`) | 8 |  |
| CloudFront | CloudFront (`cloudfront`) | 7 |  |
| API Gateway | API Gateway (`api-gateway`) | 7 |  |
| Lambda | Lambda (`lambda`) | 8 |  |
| ECS | ECS (`ecs`) | 7 |  |
| EKS | EKS (`eks`) | 7 |  |
| ECR | ECR (`ecr`) | 7 |  |
| RDS | RDS (`rds`) | 9 |  |
| DynamoDB | DynamoDB (`dynamodb`) | 7 |  |
| ElastiCache / Redis | ElastiCache (`elasticache`) | 7 |  |
| SQS | SQS (`sqs`) | 8 |  |
| SNS | SNS (`sns`) | 7 |  |
| EventBridge | EventBridge (`eventbridge`) | 7 |  |
| Step Functions | Step Functions (`step-functions`) | 8 |  |
| Secrets Manager | Secrets Manager (`secrets-manager`) | 9 |  |
| SSM Parameter Store | SSM Parameter Store (`parameter-store`) | 8 |  |
| CloudWatch | CloudWatch (`cloudwatch`) | 7 |  |
| CloudTrail | CloudTrail (`cloudtrail`) | 7 |  |
| AWS KMS | KMS (`kms`) | 9 |  |
| S3 Lifecycle Policies | S3 lifecycle policies (`s3-lifecycle`) | 8 | yes |
| CodePipeline / CodeBuild | CodePipeline (`codepipeline`) | 8 |  |
| Docker on AWS | Docker on AWS (`docker-on-aws`) | 8 |  |
| Serverless Architecture | Serverless architecture (`serverless-architecture`) | 8 |  |
| High Availability | High availability (`high-availability`) | 8 | yes |
| Fault Tolerance | Fault tolerance (`fault-tolerance`) | 9 |  |
| Disaster Recovery | Disaster recovery (`disaster-recovery`) | 8 | yes |
| Horizontal vs Vertical | Horizontal vs vertical scaling (`scaling`) | 10 | yes |
| Cost Optimization | Cost optimization (`cost-optimization`) | 8 | yes |
| Security Best Practices | Security best practices (`security-best-practices`) | 8 |  |
| IaC (CFN / CDK / Terraform) | CloudFormation, CDK & Terraform (`iac`) | 10 |  |

## Second check: a real list of about 190 interview questions (2026-12-25)

A list of questions asked in real interviews was compared with the lessons by hand. Most were covered. These lessons were added for the rest (Dev Fundamentals: 144 to 163 lessons):

- **HTML & CSS (new track, 10):** box model, position & z-index, selectors & specificity, flexbox vs grid, responsive design, HTML5, `img` vs `picture`, SVG vs canvas, Sass, shadow DOM vs virtual DOM. Six labs in `src/learn/labs3.jsx`.
- **React (+4):** class components & lifecycle, Redux flow with `connect` and Redux Persist, Thunk vs Saga, React Router.
- **JavaScript (+2):** Axios vs Fetch, bundlers and webpack from scratch.
- **Node.js (+2):** `package.json`, dependency types and nodemon, Express + SQLite.
- **MongoDB (+1):** `find` vs `findOne`, sorting and date ranges.
- **JS Interviews (+3):** merge two sorted arrays and a `sort` polyfill, 2D arrays, BFS vs DFS.
- **Career (+1):** Agile, Scrum, Kanban, Waterfall and ticket tools.
