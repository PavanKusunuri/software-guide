export const PALETTE = {
  client: ['📱', 'Client', 'edge'], dns: ['📖', 'DNS / GeoDNS', 'edge'], cdn: ['🌍', 'CDN', 'edge'], lb: ['⚖️', 'Load balancer', 'edge'], gateway: ['🚪', 'API gateway', 'edge'], ratelimit: ['🚦', 'Rate limiter', 'edge'],
  app: ['🧩', 'Stateless app servers', 'app'], ws: ['🔌', 'WebSocket servers', 'app'], worker: ['⚙️', 'Workers', 'app'], sched: ['⏰', 'Scheduler', 'app'], notify: ['🔔', 'Notification service', 'app'], geo: ['📍', 'Geo index', 'app'], search: ['🔎', 'Search index', 'app'],
  cache: ['⚡', 'Cache (Redis)', 'data'], sqldb: ['🗄️', 'SQL database', 'data'], nosql: ['📚', 'NoSQL / KV store', 'data'], replica: ['🪞', 'Read replicas', 'data'], shard: ['🧱', 'Sharding', 'data'], blob: ['🪣', 'Object storage', 'data'],
  queue: ['📨', 'Message queue', 'async'], stream: ['🌊', 'Event stream (Kafka)', 'async'], batch: ['📊', 'Batch / analytics', 'async'], idgen: ['🆔', 'ID generator', 'support'], coord: ['🧭', 'Coordination (etcd / ZK)', 'support'], lock: ['🔒', 'Distributed lock', 'support'], monitor: ['📈', 'Monitoring and alerts', 'support'],
};
export const TIERS = [['edge', 'Edge and entry'], ['app', 'Application'], ['data', 'Data'], ['async', 'Async and streaming'], ['support', 'Supporting services']];
