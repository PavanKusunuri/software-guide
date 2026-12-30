import { N, Z, docs } from './helpers.js';

export const OPERATE = [
  {
    id: 'cloudformation', cat: 'operate', icon: '🏗️', name: 'CloudFormation', full: 'Infrastructure as code',
    tagline: 'Describe your infrastructure in a file; AWS builds it.',
    why: 'Clicking through the console cannot be repeated or reviewed. A template creates the same setup every time.',
    analogy: 'A blueprint: any builder following it produces the same house.',
    without: {
      nodes: [N('you', 0, 1, '🧑‍🔧', 'You', 'clicking…'), N('test', 2, 0, '🧪', 'Test setup', '12 resources'), N('prod', 2, 2, '🏭', 'Prod setup', '"same", by hand'), N('doc', 3.05, 1, '📝', 'Notes', 'out of date')],
      steps: [
        { say: 'You build the test environment by clicking through many console pages.', go: [['you', 'test', 'click ×50', 'warn']], set: { test: 'ok' } },
        { say: 'Weeks later you repeat it for production, from memory.', go: [['you', 'prod', 'click ×50?', 'warn']] },
        { say: 'One setting is missed. Production behaves differently, and nobody knows why.', set: { prod: { s: 'bad', sub: '1 setting missed' }, doc: 'bad' } },
      ],
    },
    with: {
      nodes: [N('tpl', 0, 1, '📄', 'Template', 'in Git'), N('cf', 1.3, 1, '🏗️', 'CloudFormation', 'builds stacks'), N('test', 3, 0, '🧪', 'Test stack', '', { hidden: true }), N('prod', 3, 2, '🏭', 'Prod stack', '', { hidden: true })],
      steps: [
        { say: 'You write the resources once in a template and review it like code.', go: [['tpl', 'cf', 'submit', 'info']], set: { tpl: 'ok' } },
        { say: 'CloudFormation creates them in the right order, as one stack.', go: [['cf', 'test', 'create', 'ok']], show: ['test'], set: { test: 'ok' } },
        { say: 'The same template builds production. Identical by design.', go: [['cf', 'prod', 'create', 'ok']], show: ['prod'], set: { prod: 'ok' } },
        { say: 'A change set shows what an update will do before you run it.', go: [['tpl', 'cf', 'update', 'info', 0], ['cf', 'prod', 'preview', 'warn', 1]], set: { prod: 'hot' } },
        { say: 'If an update fails, CloudFormation rolls back to the last working state by default.', go: [['cf', 'prod', 'roll back ↩', 'warn']], set: { prod: { s: 'ok', sub: 'last good state' }, cf: 'ok' } },
      ],
    },
    parts: [
      { t: 'Template', d: 'A YAML or JSON file describing resources.' },
      { t: 'Stack', d: 'The resources created from a template, managed together.' },
      { t: 'Change set', d: 'A preview of what an update would change.' },
      { t: 'Drift detection', d: 'Finds resources that were changed outside CloudFormation.' },
    ],
    use: ['Repeatable environments, reviews and disaster recovery.', 'AWS CDK also produces CloudFormation templates from code.'],
    skip: [{ when: 'A quick experiment you will delete today', instead: 'The console is fine' }, { when: 'Your team already manages AWS with Terraform', instead: 'Keep using one tool for the same resources', to: 'iac' }],
    watch: ['Manual edits cause drift.', 'Some property changes replace a resource; read the change set.', 'Protect databases with a `DeletionPolicy` before deleting stacks.'],
    quiz: { q: 'What does a change set give you?', options: ['A preview of what an update will change', 'A list of changes made outside the template', 'A way to undo the last update'], answer: 0, why: 'You can see additions, changes and replacements before executing.', notes: ['', 'That is drift detection.', 'A failed update rolls back by itself. A change set is made before you update.'] },
    docs: docs('AWSCloudFormation/latest/UserGuide/Welcome.html'),
  },
  {
    id: 'codepipeline', cat: 'operate', icon: '🚀', name: 'CodePipeline', full: 'Continuous delivery pipeline',
    tagline: 'Moves every code change through the same steps to production.',
    why: 'Deploying by hand skips tests on busy days. A pipeline runs the same checks every time and stops when one fails.',
    analogy: 'A factory assembly line with quality checks: a faulty part never reaches the shop.',
    without: {
      nodes: [N('dev', 0, 1, '👩‍💻', 'Developer', 'Friday 5 p.m.'), N('lap', 1.3, 1, '💻', 'Their laptop', 'builds by hand'), N('prod', 3, 1, '🏭', 'Production', 'live'), N('u', 3, 2, '👥', 'Users', '')],
      steps: [
        { say: 'A developer builds on their own laptop and copies the result to production.', go: [['dev', 'lap', 'build', 'info', 0], ['lap', 'prod', 'copy', 'warn', 1]] },
        { say: 'Tests were skipped, because it was "only a small change".', set: { lap: { s: 'warn', sub: 'tests skipped' } } },
        { say: 'The bug reaches users, and nobody is sure which version is running.', go: [['prod', 'u', 'bug', 'bad']], set: { prod: 'bad', u: 'bad' } },
      ],
    },
    with: {
      nodes: [N('src', 0, 0, '🐙', 'Source', 'git push'), N('build', 1, 0, '🔨', 'Build', 'CodeBuild'), N('test', 2, 0, '🧪', 'Test', 'automated'), N('ok', 3, 0, '✋', 'Approval', 'a person'), N('prod', 3, 2, '🏭', 'Production', 'v1 live'), N('dev', 0, 2, '👩‍💻', 'Developer', '')],
      steps: [
        { say: 'A push to the repository starts the pipeline automatically.', go: [['dev', 'src', 'git push', 'info']], set: { src: 'ok' } },
        { say: 'The code is built and tested, the same way every time.', go: [['src', 'build', '', 'info', 0], ['build', 'test', '', 'info', 1]], set: { build: 'ok' } },
        { say: 'A test fails. The pipeline stops, and production is untouched.', go: [['test', 'ok', 'stop', 'block']], set: { test: { s: 'bad', sub: 'failed' }, prod: 'ok' } },
        { say: 'The developer fixes it and pushes again. This time the tests pass.', go: [['dev', 'src', 'fix', 'info', 0], ['src', 'build', '', 'info', 1], ['build', 'test', '', 'ok', 2]], set: { test: { s: 'ok', sub: 'passed ✓' } } },
        { say: 'After an optional manual approval, the new version is deployed.', go: [['test', 'ok', 'ready', 'ok', 0], ['ok', 'prod', 'deploy v2', 'ok', 1]], set: { ok: 'ok', prod: { s: 'ok', sub: 'v2 live' } } },
      ],
    },
    parts: [
      { t: 'Stage', d: 'A phase such as Source, Build, Test or Deploy.' },
      { t: 'Action', d: 'A job inside a stage, run in sequence or in parallel.' },
      { t: 'Artifact', d: 'The files passed from one action to the next.' },
      { t: 'Approval', d: 'A pause until a person approves or rejects.' },
    ],
    use: ['Automating releases for ECS, Lambda, CloudFormation and more.'],
    skip: [{ when: 'You already deploy well with GitHub Actions or another CI tool', instead: 'Keep it' }, { when: 'A throwaway project with no release process', instead: 'You do not need a pipeline yet' }],
    watch: ['CodePipeline coordinates; other tools such as CodeBuild do the building.', 'A pipeline is only as good as its tests.', 'Plan how you roll back a bad release.'],
    quiz: { q: 'A test action fails in the pipeline. What happens to that change?', options: ['It stops there and does not reach later stages', 'It goes to the approval stage for a person to decide', 'It deploys, and then rolls back'], answer: 0, why: 'A failed action stops the change from progressing.', notes: ['', 'Approval is a separate step. A failed action does not turn into a question.', 'It never reaches the deploy stage, so there is nothing to undo.'] },
    docs: docs('codepipeline/latest/userguide/welcome.html'),
  },
  {
    id: 'cloudwatch', cat: 'operate', icon: '📊', name: 'CloudWatch', full: 'Metrics, logs and alarms',
    tagline: 'Your eyes on everything that is running.',
    why: 'If you cannot see it, your users find the problem first. CloudWatch collects numbers and logs, and alerts you when something is wrong.',
    analogy: 'A car dashboard with warning lights.',
    without: {
      nodes: [N('u', 0, 1, '👥', 'Users', ''), N('app', 1.5, 1, '🖥️', 'App', '???'), N('you', 3, 2, '🧑‍🔧', 'You', 'all looks fine')],
      steps: [
        { say: 'The app is running. You assume it is fine.', go: [['u', 'app', 'requests', 'info']] },
        { say: 'Errors start climbing. Nothing tells you.', go: [['app', 'u', '500 errors', 'bad']], set: { app: 'bad', u: 'warn' } },
        { say: 'An angry customer is your monitoring system, hours later.', go: [['u', 'you', '“it’s broken!”', 'bad']], set: { u: 'bad', you: { s: 'hot', sub: 'surprised' } } },
      ],
    },
    with: {
      nodes: [N('app', 0, 1, '🖥️', 'App', ''), N('cw', 1.4, 1, '📊', 'CloudWatch', 'metrics + logs'), N('alarm', 3, 0, '🚨', 'Alarm', 'errors > 5%'), N('sns', 3, 1, '📣', 'SNS topic', ''), N('you', 3, 2, '🧑‍🔧', 'You', '')],
      steps: [
        { say: 'AWS services send metrics, and your app sends its logs.', go: [['app', 'cw', 'metrics', 'info']], set: { cw: 'ok', alarm: 'ok' } },
        { say: 'Errors rise. The alarm watching that number crosses its threshold.', go: [['app', 'cw', 'errors ↑', 'bad', 0], ['cw', 'alarm', 'threshold', 'warn', 1]], set: { app: 'bad', alarm: { s: 'bad', sub: 'ALARM' } } },
        { say: 'The alarm notifies you within minutes, before most users notice.', go: [['alarm', 'sns', 'notify', 'warn', 0], ['sns', 'you', 'page', 'warn', 1]], set: { you: 'hot' } },
        { say: 'You search the logs, find the cause and fix it. The graph returns to normal.', go: [['you', 'cw', 'search logs', 'info']], set: { app: { s: 'ok', sub: 'fixed' }, alarm: { s: 'ok', sub: 'OK' }, you: 'ok' } },
      ],
    },
    parts: [
      { t: 'Metric', d: 'A number over time, such as CPU or error count.' },
      { t: 'Logs', d: 'Text records from your apps and services.' },
      { t: 'Alarm', d: 'Watches a metric and notifies or acts when it crosses a line.' },
      { t: 'Dashboard', d: 'Charts in one place.' },
    ],
    use: ['Every production system.', 'Triggering Auto Scaling and notifications.'],
    skip: [{ when: 'You need to know who changed or deleted something', instead: 'Use CloudTrail', to: 'cloudtrail' }, { when: 'You want business records of what your customers did', instead: 'Store them in your database or an analytics tool' }],
    watch: ['EC2 does not report memory or disk space use by default; install the CloudWatch agent.', 'Set log retention, or logs are kept (and billed) indefinitely.', 'Too many noisy alarms get ignored.'],
    quiz: { q: 'You need EC2 memory usage in CloudWatch. What is required?', options: ['The CloudWatch agent on the instance', 'Detailed monitoring turned on', 'A CloudWatch alarm on memory'], answer: 0, why: 'Memory is inside the operating system, so an agent has to report it.', notes: ['', 'It sends the same metrics every minute instead of every five. Memory is still missing.', 'An alarm needs a metric to watch, and this metric does not exist yet.'] },
    docs: docs('AmazonCloudWatch/latest/monitoring/WhatIsCloudWatch.html'),
  },
  {
    id: 'cloudtrail', cat: 'operate', icon: '🧾', name: 'CloudTrail', full: 'Account activity history', added: true,
    tagline: 'Records who did what in your AWS account.',
    why: 'When something is deleted or changed, you need to know who, when and from where. CloudTrail records those API calls.',
    analogy: 'A security camera log for your account.',
    without: {
      nodes: [N('a', 0, 0, '👩‍💻', 'Alice', ''), N('b', 0, 1, '👨‍💻', 'Bob', ''), N('x', 0, 2, '❓', 'Unknown', ''), N('res', 2, 1, '🗄️', 'Database', 'important'), N('boss', 3.05, 1, '🧑‍💼', 'Your boss', '')],
      steps: [
        { say: 'Several people and scripts have access to the account.', go: [['a', 'res', '', 'info'], ['b', 'res', '', 'info']] },
        { say: 'One morning the database is gone.', go: [['x', 'res', 'delete', 'bad']], set: { res: { s: 'bad', sub: 'deleted' } } },
        { say: '"Who did it?" With no record, all you have is guessing.', go: [['boss', 'res', 'who?!', 'warn']], set: { a: 'warn', b: 'warn', x: 'warn', boss: 'hot' } },
      ],
    },
    with: {
      nodes: [N('b', 0, 1, '👨‍💻', 'Bob', ''), N('res', 1.5, 0, '🗄️', 'Database', 'important'), N('ct', 1.5, 2, '🧾', 'CloudTrail', 'records API calls'), N('s3', 3, 2, '🪣', 'S3 bucket', 'long-term copy'), N('you', 3, 0, '🕵️', 'You', 'investigating')],
      steps: [
        { say: 'Actions in AWS are API calls. Someone deletes the database.', go: [['b', 'res', 'delete', 'bad']], set: { res: { s: 'bad', sub: 'deleted' } } },
        { say: 'CloudTrail records the call: who, what, when and from which IP address.', go: [['b', 'ct', 'API call', 'info']], set: { ct: 'hot' } },
        { say: 'You look it up in Event history, which keeps 90 days of management events at no charge.', go: [['you', 'ct', 'who deleted?', 'info', 0], ['ct', 'you', 'Bob, 02:14', 'ok', 1]], set: { b: 'warn', ct: 'ok', you: 'ok' } },
        { say: 'For a longer record, a trail delivers events to an S3 bucket.', go: [['ct', 's3', 'trail', 'key']], set: { s3: 'ok' } },
      ],
    },
    parts: [
      { t: 'Management events', d: 'Actions on resources, such as creating or deleting them.' },
      { t: 'Data events', d: 'Actions on the data itself, such as reading an S3 object. Not logged unless you turn them on.' },
      { t: 'Event history', d: 'The last 90 days of management events in a Region.' },
      { t: 'Trail', d: 'Ongoing delivery of events to S3.' },
    ],
    use: ['Auditing, security investigations and compliance.'],
    skip: [{ when: 'You want to see errors, speed or CPU use', instead: 'Use CloudWatch', to: 'cloudwatch' }, { when: 'You want a history of what customers did inside your app', instead: 'Log it in your app; CloudTrail records AWS API calls' }],
    watch: ['Event history is not a long-term archive; create a trail.', 'Protect the log bucket so records cannot be altered.', 'CloudWatch answers "how is it performing?"; CloudTrail answers "who did what?".'],
    quiz: { q: 'Which service tells you who deleted a resource?', options: ['CloudTrail', 'CloudWatch Logs', 'AWS Config'], answer: 0, why: 'CloudTrail records API calls with the identity that made them.', notes: ['', 'It stores what your apps and services write, not who called which AWS API by default.', 'It shows how a resource changed over time. CloudTrail names who made the call.'] },
    docs: docs('awscloudtrail/latest/userguide/cloudtrail-user-guide.html'),
  },
];
