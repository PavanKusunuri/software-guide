import { VerticalHorizontal, LoadBalancerDemo, StatelessDemo, AutoScalingDemo } from './scale1.jsx';
import { CdnDemo, CacheDemo, RateLimitDemo, QueueDemo } from './scale2.jsx';
import { IndexDemo, PoolDemo, ReplicationDemo } from './db1.jsx';
import { ShardingDemo, PaginationDemo, BackupDemo } from './db2.jsx';
import { HealthDemo, RetryDemo, BreakerDemo } from './rel1.jsx';
import { MonitoringDemo, LoadTestDemo, DegradeDemo } from './rel2.jsx';
import { DnsDemo, GatewayDemo, CqrsDemo, IdempotencyDemo } from './more1.jsx';
import { BulkheadDemo, DeployDemo, EventDemo, RegionDemo } from './more2.jsx';
import { MeshDemo, SagaDemo, LeaderDemo, BloomDemo, RealtimeDemo, SearchDemo, FlagDemo, AuthDemo, ChaosDemo, CostDemo } from './more3.jsx';
import { TxDemo, RaftDemo, SloDemo, OwaspDemo, MigrationDemo, FeedDemo, BackpressureDemo } from './more4.jsx';
import { KafkaDemo, GossipDemo, RateAlgoDemo, LakeDemo, TenantDemo, EdgeDemo, HttpDemo, RagDemo } from './more5.jsx';
import { SecretsDemo, DrDemo, StoreDemo, ClocksDemo, ObservabilityDemo, CrdtDemo, K8sDemo, ApiDemo, ZeroTrustDemo, MlServeDemo } from './more6.jsx';
import { SchemaDemo, RankingDemo, TimeSeriesDemo, GraphDemo, PaymentDemo, NotifyDemo, GeoDemo, VideoDemo, IacDemo, PrivacyDemo } from './more7.jsx';
import { MicroDemo, AuthzDemo, ThreadPoolDemo, PatternsDemo, SolidDemo, DiDemo } from './more8.jsx';
import { DlqDemo } from './more9.jsx';
import { TwoPcAnimated, LockingAnimated, RaceAnimated, StampedeAnimated, SemanticsAnimated, RingAnimated } from './anim.jsx';
import { RestDemo, LockDemo, CdcDemo, CacheInvalidationDemo, BackoffDemo } from './more10.jsx';
import { WalAnimated, MvccAnimated, IsolationAnimated, AcidAnimated, DeadlockAnimated, EventSourcingAnimated, OutboxAnimated, NPlusOneAnimated, PubSubAnimated, EventualAnimated, CapAnimated, TraceAnimated } from './anim2.jsx';

import { ExplainDemo, ConstraintDemo, PartitionDemo, ProxyDemo, SchedulerDemo, WebhookVerifyDemo, WebhookRetryDemo } from './extra.jsx';
import { ApiStylesDemo } from './apiStyles.jsx';

import { LatencyDemo, ParallelDemo, CompressionDemo, HttpCacheDemo, NodeLoopDemo, DjangoDemo, FastApiDemo } from './opt.jsx';
import { LatencyDemo as TailDemo, AvailabilityDemo, CachePolicyDemo, StorageDemo } from './gaps1.jsx';
import { QuorumDemo, MerkleDemo, DiscoveryDemo, MonolithDemo } from './gaps2.jsx';
import { StreamDemo, MapReduceDemo, VectorDemo, LlmDemo, RecommenderDemo } from './gaps3.jsx';
import { SpeedDemo, IpDemo, RuntimeDemo, HeartbeatDemo, ViewDemo, TrainingDemo } from './gaps4.jsx';
import { ImportDemo, OfflineDemo, CallDemo, OrderingDemo, StorageEngineDemo, CpuCacheDemo, PlanDemo, RolloutDemo, BlockchainDemo, CapacityDemo } from './more11.jsx';
import { WorkflowDemo } from './more12.jsx';

export const DEMOS = {
  'latency-throughput': SpeedDemo, 'ip-addresses': IpDemo, 'containers-vms': RuntimeDemo, 'failure-detection': HeartbeatDemo,
  'materialized-views': ViewDemo, 'distributed-training': TrainingDemo,
  'bulk-import-export': ImportDemo, 'mobile-architecture': OfflineDemo, webrtc: CallDemo, 'message-ordering': OrderingDemo,
  'storage-engines': StorageEngineDemo, 'cpu-os-caching': CpuCacheDemo, 'api-plans': PlanDemo, 'safe-rollouts': RolloutDemo,
  'blockchain-basics': BlockchainDemo, 'capacity-planning': CapacityDemo, 'workflow-engines': WorkflowDemo,
  'tail-latency': TailDemo, 'availability-math': AvailabilityDemo, 'cache-policies': CachePolicyDemo, 'storage-types': StorageDemo,
  quorum: QuorumDemo, 'merkle-trees': MerkleDemo, 'service-discovery': DiscoveryDemo, 'strangler-fig': MonolithDemo,
  'stream-windows': StreamDemo, mapreduce: MapReduceDemo, 'vector-search': VectorDemo, 'llm-serving': LlmDemo, recommendations: RecommenderDemo,
  'query-optimization': ExplainDemo, constraints: ConstraintDemo, partitioning: PartitionDemo, 'reverse-proxy': ProxyDemo, 'workers-scheduling': SchedulerDemo, 'webhook-verification': WebhookVerifyDemo, 'webhook-retries': WebhookRetryDemo,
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
  'cap-theorem': CapAnimated,
  cqrs: CqrsDemo,
  idempotency: IdempotencyDemo,
  bulkheads: BulkheadDemo,
  deployments: DeployDemo,
  tracing: TraceAnimated,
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
  transactions: TxDemo,
  'consistent-hashing': RingAnimated,
  raft: RaftDemo,
  slo: SloDemo,
  owasp: OwaspDemo,
  'cache-stampede': StampedeAnimated,
  'zero-downtime-migrations': MigrationDemo,
  'feed-fanout': FeedDemo,
  'outbox-cdc': OutboxAnimated,
  backpressure: BackpressureDemo,
  'two-phase-commit': TwoPcAnimated,
  'kafka-internals': KafkaDemo,
  gossip: GossipDemo,
  'rate-limit-algos': RateAlgoDemo,
  'data-lakes': LakeDemo,
  'multi-tenancy': TenantDemo,
  'edge-serverless': EdgeDemo,
  'http-quic': HttpDemo,
  'event-sourcing': EventSourcingAnimated,
  'llm-rag': RagDemo,
  secrets: SecretsDemo,
  'disaster-recovery': DrDemo,
  'sql-vs-nosql': StoreDemo,
  clocks: ClocksDemo,
  observability: ObservabilityDemo,
  'crdt-offline': CrdtDemo,
  'kubernetes-internals': K8sDemo,
  'api-design': ApiDemo,
  'zero-trust': ZeroTrustDemo,
  'ml-serving': MlServeDemo,
  'schema-evolution': SchemaDemo,
  'search-ranking': RankingDemo,
  'time-series': TimeSeriesDemo,
  'graph-databases': GraphDemo,
  'payment-ledger': PaymentDemo,
  notifications: NotifyDemo,
  geospatial: GeoDemo,
  'video-streaming': VideoDemo,
  'platform-iac': IacDemo,
  'data-privacy': PrivacyDemo,
  'microservices': MicroDemo,
  'authn-authz': AuthzDemo,
  'thread-pooling': ThreadPoolDemo,
  'design-patterns': PatternsDemo,
  'solid': SolidDemo,
  'dependency-injection': DiDemo,
  'acid': AcidAnimated,
  'isolation-levels': IsolationAnimated,
  'deadlocks': DeadlockAnimated,
  'race-conditions': RaceAnimated,
  'locking': LockingAnimated,
  'eventual-consistency': EventualAnimated,
  'dead-letter-queue': DlqDemo,
  'wal': WalAnimated,
  'mvcc': MvccAnimated,
  'n-plus-one': NPlusOneAnimated,
  'pub-sub': PubSubAnimated,
  'delivery-semantics': SemanticsAnimated,
  'rest-apis': RestDemo,
  'distributed-locks': LockDemo,
  cdc: CdcDemo,
  'cache-invalidation': CacheInvalidationDemo,
  'backoff-jitter': BackoffDemo,
  'api-styles': ApiStylesDemo,
  'api-latency': LatencyDemo,
  'parallel-async': ParallelDemo,
  compression: CompressionDemo,
  'http-caching': HttpCacheDemo,
  'node-performance': NodeLoopDemo,
  'django-performance': DjangoDemo,
  'fastapi-performance': FastApiDemo,
};
