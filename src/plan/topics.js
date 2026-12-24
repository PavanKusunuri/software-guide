/* What to study for each role. Priorities: 1 must know, 2 should know, 3 if there is time, 0 leave out.
   `lvl`: 'jr' matters more early in a career, 'sr' matters more later. Order is the learning order inside a section. */
const T = (ep, min, rows) => rows.map(([id, name, full, front, back, lvl]) => ({ key: `${ep}/${id}`, ep, id, name, min, pri: { full, front, back }, lvl }));

export const TOPICS = [
  ...T('frontend', 35, [
    ['event-loop', 'The event loop', 1, 1, 2], ['closures', 'Closures & scope', 1, 1, 3], ['promises', 'Promises & async/await', 1, 1, 1],
    ['this', 'this, bind & arrow functions', 2, 1, 0], ['references', 'Equality, copies & references', 2, 1, 3], ['debounce', 'Debounce & throttle', 2, 1, 0],
    ['typescript', 'TypeScript essentials', 1, 1, 2], ['prototypes', 'Prototypes & classes', 3, 2, 0],
    ['rendering', 'Rendering, reconciliation & keys', 1, 1, 0], ['state', 'State, batching & stale values', 1, 1, 0], ['effects', 'useEffect, cleanup & races', 1, 1, 0],
    ['hooks', 'Rules of hooks & custom hooks', 2, 1, 0], ['memo', 'memo, useMemo & useCallback', 2, 1, 0], ['context', 'Context & state management', 2, 1, 0],
    ['performance', 'Frontend performance', 2, 1, 0, 'sr'], ['ssr', 'CSR, SSR & Server Components', 2, 1, 0, 'sr'],
  ]),
  ...T('playbook', 20, [
    ['vertical-horizontal', 'Vertical vs horizontal scaling', 1, 3, 1, 'jr'], ['load-balancer', 'Load balancer', 1, 3, 1], ['multiple-servers', 'Stateless servers', 2, 3, 1],
    ['indexes', 'Indexes', 1, 0, 1], ['redis-cache', 'Redis cache', 1, 2, 1], ['cdn', 'CDN', 2, 1, 2], ['queues', 'Queues & background jobs', 1, 0, 1],
    ['idempotency', 'Idempotency keys', 1, 0, 1], ['rate-limiting', 'Rate limiting', 1, 3, 1], ['pagination', 'Pagination', 1, 2, 1], ['oauth-jwt', 'OAuth 2.0 & JWT', 1, 1, 1],
    ['replication', 'Database replication', 1, 0, 1], ['connection-pooling', 'Connection pooling', 2, 0, 1], ['sharding', 'Sharding', 2, 0, 1, 'sr'], ['cap-theorem', 'CAP theorem', 2, 0, 1, 'sr'],
    ['realtime', 'WebSockets & real-time', 2, 2, 2], ['timeouts-retries', 'Timeouts & retries', 2, 0, 1], ['api-gateway', 'API gateway', 2, 0, 2], ['event-driven', 'Event-driven architecture', 2, 0, 2],
    ['deployments', 'Blue-green & canary deploys', 2, 3, 2], ['monitoring', 'Monitoring & alerts', 2, 3, 2], ['circuit-breaker', 'Circuit breaker', 3, 0, 2, 'sr'], ['search', 'Search & inverted indexes', 3, 3, 2],
    ['auto-scaling', 'Auto scaling', 3, 0, 2], ['health-checks', 'Health checks', 3, 0, 2], ['graceful-degradation', 'Graceful degradation', 3, 3, 2], ['tracing', 'Distributed tracing', 3, 0, 2, 'sr'],
    ['saga', 'Saga pattern', 3, 0, 2, 'sr'], ['cqrs', 'CQRS', 0, 0, 3, 'sr'], ['backup-failover', 'Backup & failover', 3, 0, 3], ['dns', 'DNS & GeoDNS', 3, 3, 3], ['feature-flags', 'Feature flags', 3, 3, 3],
    ['bulkheads', 'Bulkheads', 0, 0, 3, 'sr'], ['multi-region', 'Multi-region design', 0, 0, 3, 'sr'], ['leader-election', 'Leader election', 0, 0, 3, 'sr'], ['load-testing', 'Load testing', 0, 0, 3],
  ]),
  ...T('security', 25, [
    ['owasp-top-10', 'OWASP Top 10', 1, 2, 1], ['xss', 'XSS', 1, 1, 2], ['sql-injection', 'SQL injection', 1, 0, 1], ['cors', 'CORS', 1, 1, 2], ['csrf', 'CSRF', 2, 1, 2],
    ['password-hashing', 'Password hashing', 2, 0, 1], ['secure-sessions', 'Secure sessions', 2, 2, 2], ['https-tls', 'HTTPS & TLS', 2, 2, 2], ['security-headers-csp', 'Security headers & CSP', 3, 2, 3],
    ['jwt-security', 'JWT security', 3, 3, 2], ['input-validation', 'Input validation', 3, 3, 2], ['secrets-management', 'Secrets management', 3, 0, 3], ['ssrf', 'SSRF', 0, 0, 3],
  ]),
  ...T('patterns', 20, [
    ['strategy', 'Strategy', 1, 3, 1], ['factory-method', 'Factory Method', 1, 3, 1], ['observer', 'Observer', 1, 2, 1], ['dependency-injection', 'Dependency Injection', 1, 0, 1], ['singleton', 'Singleton', 2, 3, 1],
    ['repository', 'Repository', 2, 0, 2], ['decorator', 'Decorator', 2, 3, 2], ['adapter', 'Adapter', 2, 0, 2], ['state', 'State', 3, 3, 3], ['builder', 'Builder', 3, 0, 3], ['facade', 'Facade', 3, 0, 3], ['command', 'Command', 3, 0, 3],
  ]),
  ...T('arch', 15, [
    ['layered', 'Layered architecture', 1, 3, 1, 'jr'], ['microservices', 'Microservices', 1, 0, 1], ['event-driven', 'Event-driven style', 2, 0, 2], ['hexagonal', 'Hexagonal architecture', 3, 0, 2, 'sr'], ['serverless', 'Serverless', 3, 0, 3],
  ]),
  ...T('aws', 15, [
    ['s3', 'AWS S3', 2, 0, 2], ['lambda', 'AWS Lambda', 2, 0, 2], ['ec2', 'AWS EC2', 3, 0, 2], ['iam', 'AWS IAM', 3, 0, 2], ['vpc', 'AWS VPC', 3, 0, 2], ['rds', 'AWS RDS', 3, 0, 3], ['sqs', 'AWS SQS', 3, 0, 3],
  ]),
  ...T('case', 45, [
    ['booking', 'Case study: ticket booking', 1, 0, 1], ['instagram', 'Case study: Instagram feed', 1, 2, 1], ['whatsapp', 'Case study: WhatsApp', 2, 3, 1], ['youtube', 'Case study: YouTube', 3, 3, 2],
    ['uber', 'Case study: Uber', 3, 0, 2, 'sr'], ['phonepe', 'Case study: PhonePe payments', 3, 0, 2, 'sr'], ['netflix', 'Case study: Netflix', 3, 0, 3],
  ]),
  // Asked in interviews but not taught here yet. We say so instead of hiding the gap.
  ...T('own', 45, [
    ['stories', 'Write 5 work stories: situation, action, result', 1, 1, 1], ['project', 'Practise explaining your best project in 5 minutes', 1, 1, 1],
    ['sql', 'Practise SQL: joins, GROUP BY, window functions', 1, 0, 1], ['css', 'Revise CSS layout and accessibility basics', 2, 1, 0],
  ]),
];

export const SECTION = {
  frontend: { label: 'JavaScript & React', icon: '⚛️' }, playbook: { label: 'Scaling', icon: '📘' }, security: { label: 'Security', icon: '🔐' }, patterns: { label: 'Design patterns', icon: '🧩' },
  arch: { label: 'Architecture', icon: '🏗️' }, aws: { label: 'AWS', icon: '☁️' }, case: { label: 'Case study', icon: '🏛️' }, own: { label: 'On your own', icon: '✍️' },
};
/* Address of a topic, or null when it is not on this site. */
export function linkTo({ ep, id }) {
  if (ep === 'own') return null;
  if (ep === 'case') return { ep: id };
  return { ep, [{ patterns: 'p', arch: 'a' }[ep] || 't']: id };
}
