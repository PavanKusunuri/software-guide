import { VerticalHorizontal, LoadBalancerDemo, StatelessDemo, AutoScalingDemo } from './scale1.jsx';
import { CdnDemo, CacheDemo, RateLimitDemo, QueueDemo } from './scale2.jsx';
import { IndexDemo, PoolDemo, ReplicationDemo } from './db1.jsx';
import { ShardingDemo, PaginationDemo, BackupDemo } from './db2.jsx';
import { HealthDemo, RetryDemo, BreakerDemo } from './rel1.jsx';
import { MonitoringDemo, LoadTestDemo, DegradeDemo } from './rel2.jsx';

export const DEMOS = {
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
};
