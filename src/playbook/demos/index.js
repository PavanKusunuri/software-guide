import { VerticalHorizontal, LoadBalancerDemo, StatelessDemo, AutoScalingDemo } from './scale1.jsx';
import { CdnDemo, CacheDemo, RateLimitDemo, QueueDemo } from './scale2.jsx';
import { IndexDemo, PoolDemo, ReplicationDemo } from './db1.jsx';
import { ShardingDemo, PaginationDemo, BackupDemo } from './db2.jsx';
import { HealthDemo, RetryDemo, BreakerDemo } from './rel1.jsx';
import { MonitoringDemo, LoadTestDemo, DegradeDemo } from './rel2.jsx';
import { DnsDemo, GatewayDemo, CapDemo, CqrsDemo, IdempotencyDemo } from './more1.jsx';
import { BulkheadDemo, DeployDemo, TraceDemo, EventDemo, RegionDemo } from './more2.jsx';
import { MeshDemo, SagaDemo, LeaderDemo, BloomDemo, RealtimeDemo, SearchDemo, FlagDemo, AuthDemo, ChaosDemo, CostDemo } from './more3.jsx';
import { RaceDemo, DeadlockDemo, AcidDemo, IsolationDemo, LockingDemo } from './extra1.jsx';
import { NPlusOneDemo, ExplainDemo, ConstraintDemo, MigrationDemo, PartitionDemo } from './extra2.jsx';
import { StampedeDemo, RingDemo, ProxyDemo, DlqDemo, SchedulerDemo, WebhookVerifyDemo, WebhookRetryDemo, ConsistencyDemo, TwoPcDemo } from './extra3.jsx';

export const DEMOS = {
  'race-conditions': RaceDemo, deadlocks: DeadlockDemo, acid: AcidDemo, 'isolation-levels': IsolationDemo, locking: LockingDemo,
  'n-plus-one': NPlusOneDemo, 'query-optimization': ExplainDemo, constraints: ConstraintDemo, migrations: MigrationDemo, partitioning: PartitionDemo,
  'cache-stampede': StampedeDemo, 'distributed-caching': RingDemo, 'reverse-proxy': ProxyDemo, 'dead-letter-queues': DlqDemo, 'workers-scheduling': SchedulerDemo,
  'webhook-verification': WebhookVerifyDemo, 'webhook-retries': WebhookRetryDemo, 'eventual-consistency': ConsistencyDemo, 'distributed-transactions': TwoPcDemo,
  'vertical-horizontal': VerticalHorizontal,
  'load-balancer': LoadBalancerDemo,
  'multiple-servers': StatelessDemo,
  'auto-scaling': AutoScalingDemo,
  cdn: CdnDemo,
  'redis-cache': CacheDemo,
  'rate-limiting': RateLimitDemo,
  queues: QueueDemo,
  indexes: IndexDemo,
  'connection-pooling': PoolDemo,
  replication: ReplicationDemo,
  sharding: ShardingDemo,
  pagination: PaginationDemo,
  'backup-failover': BackupDemo,
  'health-checks': HealthDemo,
  'timeouts-retries': RetryDemo,
  'circuit-breaker': BreakerDemo,
  monitoring: MonitoringDemo,
  'load-testing': LoadTestDemo,
  'graceful-degradation': DegradeDemo,
  dns: DnsDemo,
  'api-gateway': GatewayDemo,
  'cap-theorem': CapDemo,
  cqrs: CqrsDemo,
  idempotency: IdempotencyDemo,
  bulkheads: BulkheadDemo,
  deployments: DeployDemo,
  tracing: TraceDemo,
  'event-driven': EventDemo,
  'multi-region': RegionDemo,
  'service-mesh': MeshDemo,
  saga: SagaDemo,
  'leader-election': LeaderDemo,
  'bloom-filters': BloomDemo,
  realtime: RealtimeDemo,
  search: SearchDemo,
  'feature-flags': FlagDemo,
  'oauth-jwt': AuthDemo,
  chaos: ChaosDemo,
  finops: CostDemo,
};
