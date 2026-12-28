/* Guided paths on the home page. Each step is `section:lesson`; the build fails if one does not exist. */
export const PATHS = [
  { id: 'scale', icon: '🚀', title: 'Scale to a million users', level: 'Beginner', blurb: 'The classic journey from one server to a system that grows.',
    steps: ['playbook:vertical-horizontal', 'playbook:load-balancer', 'playbook:redis-cache', 'playbook:queues', 'playbook:replication', 'playbook:sharding'] },
  { id: 'data', icon: '🗄️', title: 'Databases & transactions', level: 'Intermediate', blurb: 'Keep data correct and fast while many users change it at once.',
    steps: ['playbook:indexes', 'playbook:acid', 'playbook:isolation-levels', 'playbook:locking', 'playbook:wal', 'playbook:mvcc'] },
  { id: 'reliable', icon: '🛡️', title: 'Build it to survive', level: 'Intermediate', blurb: 'Timeouts, retries, breakers and chaos: stay up when parts fail.',
    steps: ['playbook:timeouts-retries', 'playbook:circuit-breaker', 'playbook:bulkheads', 'playbook:idempotency', 'playbook:graceful-degradation', 'playbook:chaos'] },
  { id: 'code', icon: '🧩', title: 'Write cleaner code', level: 'Beginner', blurb: 'Patterns and principles that make code easy to change and test.',
    steps: ['playbook:solid', 'playbook:dependency-injection', 'patterns:strategy', 'patterns:observer', 'patterns:decorator', 'patterns:factory-method'] },
  { id: 'secure', icon: '🔐', title: 'Secure your app', level: 'Beginner', blurb: 'The attacks that matter most, and the habits that stop them.',
    steps: ['security:owasp-top-10', 'security:sql-injection', 'security:xss', 'security:password-hashing', 'security:jwt-security', 'security:secrets-management'] },
  { id: 'aws', icon: '☁️', title: 'AWS from zero', level: 'Beginner', blurb: 'Why each core service exists, one animated story at a time.',
    steps: ['aws:iam', 'aws:vpc', 'aws:ec2', 'aws:s3', 'aws:rds', 'aws:lambda'] },
];
