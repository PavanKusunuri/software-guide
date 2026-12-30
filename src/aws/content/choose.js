/* Side-by-side help for services that are easy to mix up.
   `steps` is read top to bottom: stop at the first "yes". `to` is a topic id. */
export const CHOOSE = [
  {
    id: 'compute', icon: '🖥️', title: 'Where should my code run?', short: 'EC2, Fargate, EKS or Lambda',
    steps: [
      { ask: 'Does your team already use Kubernetes?', then: 'EKS', to: 'eks' },
      { ask: 'Do you need control of the operating system, or GPUs?', then: 'EC2', to: 'ec2' },
      { ask: 'Is it short work (under 30 minutes) that starts when something happens?', then: 'Lambda', to: 'lambda' },
      { ask: 'Is it none of these, such as a web app that runs all the time?', then: 'ECS on Fargate', to: 'fargate' },
    ],
    options: [
      { to: 'lambda', name: 'Lambda', what: 'Runs one function when something happens.', example: 'Resize each photo as it is uploaded.', you: 'Your code.', pay: 'Per request and running time. No compute charge when idle.' },
      { to: 'fargate', also: ['ecs'], name: 'ECS on Fargate', what: 'Keeps containers running without servers to manage.', example: 'The web API of an online shop.', you: 'Your container image and task settings.', pay: 'CPU and memory of each task while it runs.' },
      { to: 'eks', name: 'EKS', what: 'Kubernetes, with AWS running its control plane.', example: 'A company whose teams already deploy with Kubernetes.', you: 'Kubernetes settings, upgrades and usually the worker machines.', pay: 'An hourly fee per cluster, plus the compute.' },
      { to: 'ec2', name: 'EC2', what: 'A whole virtual server.', example: 'Older software that must be installed on a machine, or training a model on GPUs.', you: 'The operating system, patches and scaling.', pay: 'While the server runs, busy or idle.' },
    ],
    note: 'ECS decides how containers are kept running; Fargate is where they run. They are used together.',
  },
  {
    id: 'database', icon: '🗄️', title: 'Which database?', short: 'RDS or DynamoDB, and where a cache fits',
    steps: [
      { ask: 'Do you need joins, reports, or questions you cannot predict yet?', then: 'RDS', to: 'rds' },
      { ask: 'Do you know exactly which keys you will look up, and expect very large or spiky traffic?', then: 'DynamoDB', to: 'dynamodb' },
      { ask: 'Still not sure?', then: 'RDS', to: 'rds' },
    ],
    options: [
      { to: 'rds', name: 'RDS', what: 'A SQL database with tables that relate to each other.', example: 'Customers, orders and products in a shop.', you: 'Table design, indexes and slow queries.', pay: 'Usually per hour of database server, plus storage.' },
      { to: 'dynamodb', name: 'DynamoDB', what: 'Finds items by key, at any scale.', example: 'Shopping carts and login sessions.', you: 'Choosing keys that match your queries.', pay: 'Per request (or reserved throughput), plus storage.' },
      { to: 'elasticache', name: 'ElastiCache', what: 'Keeps copies of popular data in memory. It goes in front of a database.', example: 'The “top products” list on a home page.', you: 'What to cache and for how long.', pay: 'For the cache, on top of your database.' },
    ],
    note: 'Many apps start with RDS alone and add ElastiCache only when the same reads keep the database busy.',
  },
  {
    id: 'front-door', icon: '🚪', title: 'Which front door for requests?', short: 'API Gateway or ALB',
    steps: [
      { ask: 'Is the traffic something other than HTTP, such as raw TCP or UDP?', then: 'Network Load Balancer (neither of these two)', to: 'nlb' },
      { ask: 'Do you need API keys or per-customer limits, or want an API in front of Lambda that costs nothing while unused?', then: 'API Gateway', to: 'api-gateway' },
      { ask: 'Do you have servers or containers with steady web traffic?', then: 'ALB', to: 'alb' },
    ],
    options: [
      { to: 'api-gateway', name: 'API Gateway', what: 'A managed front door for APIs: checks callers and limits request rates.', example: 'A mobile app calling a few Lambda functions.', you: 'Routes, authorizers and limits.', pay: 'Mainly per request.' },
      { to: 'alb', name: 'ALB', what: 'Spreads web requests across healthy targets and can sign users in.', example: 'A website running on several containers.', you: 'Listeners, rules and health checks.', pay: 'Per hour it exists, plus usage.' },
    ],
    note: 'API Gateway gives a backend 29 seconds to answer by default. Check this before choosing it for slow requests.',
  },
  {
    id: 'messaging', icon: '📮', title: 'How should my services talk to each other?', short: 'SQS, SNS, EventBridge or Step Functions',
    steps: [
      { ask: 'Are there several steps that must happen in order, with retries?', then: 'Step Functions', to: 'step-functions' },
      { ask: 'Should one worker do each job, when it is ready?', then: 'SQS', to: 'sqs' },
      { ask: 'Should who receives it depend on what is inside the message, or does it come from an AWS or SaaS service?', then: 'EventBridge', to: 'eventbridge' },
      { ask: 'Should every subscriber get its own copy of the same message?', then: 'SNS', to: 'sns' },
    ],
    options: [
      { to: 'sqs', name: 'SQS', what: 'A to-do list. A worker takes a job and deletes it when done.', example: 'Creating invoices after checkout.', you: 'The worker, and what to do with failed messages.', pay: 'Per request.' },
      { to: 'sns', name: 'SNS', what: 'An announcement. Pushes a copy to every subscriber.', example: '“Order placed” goes to inventory, analytics and alerts.', you: 'Topics and subscriptions.', pay: 'Per message published and delivered.' },
      { to: 'eventbridge', name: 'EventBridge', what: 'A sorting office. Delivers events that match each receiver’s filter.', example: 'Only orders over 1000 go to fraud checking.', you: 'Event shapes and filters.', pay: 'Per event or data volume, depending on the bus type.' },
      { to: 'step-functions', name: 'Step Functions', what: 'A checklist. Runs each step and remembers where it is.', example: 'Reserve stock, charge the card, ship; undo if payment fails.', you: 'The workflow definition.', pay: 'Per step, or per run and duration.' },
    ],
    note: 'These combine well: for example, SNS can copy one message into several SQS queues, one per worker.',
  },
];

/* Topic id -> the comparison it appears in. */
export const COMPARE_OF = Object.fromEntries(
  CHOOSE.flatMap((g) => g.options.flatMap((o) => [o.to, ...(o.also || [])].map((id) => [id, g.id]))),
);
