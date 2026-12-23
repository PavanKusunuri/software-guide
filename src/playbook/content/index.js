import { SCALE } from './scale.js';
import { DATABASE } from './database.js';
import { RELIABILITY } from './reliability.js';
import { MORE } from './more.js';
import { MORE2 } from './more2.js';
import { OPTIMIZATION } from './optimization.js';

export const CATS = {
  optimization: {
    id: 'optimization', label: 'Optimization', icon: '🚀', color: '#ffd166', blurb: 'Make backend APIs respond faster: measure, then remove the waiting. Includes Node.js, Django and FastAPI.',
    // lessons from other categories that are also optimisation tools
    related: ['indexes', 'connection-pooling', 'pagination', 'redis-cache', 'cdn', 'replication', 'load-balancer', 'health-checks', 'queues', 'timeouts-retries', 'monitoring', 'load-testing'],
  },
  scale: { id: 'scale', label: 'Scale', icon: '⚡', color: '#ff7a59', blurb: 'Handle more users by adding capacity, spreading load and avoiding repeated work.' },
  database: { id: 'database', label: 'Database', icon: '🗄️', color: '#3ddc84', blurb: 'The hardest layer to scale — make it fast, shared, split and safe.' },
  architecture: { id: 'architecture', label: 'Architecture', icon: '🏗️', color: '#b57bff', blurb: 'Patterns for building systems out of many cooperating parts, across the globe.' },
  reliability: { id: 'reliability', label: 'Reliability', icon: '🛡️', color: '#4cc9f0', blurb: 'Keep working when things inevitably fail, and know when they do.' },
};

export const LESSONS = [
  ...SCALE.map((l) => ({ ...l, cat: 'scale' })),
  ...DATABASE.map((l) => ({ ...l, cat: 'database' })),
  ...RELIABILITY.map((l) => ({ ...l, cat: 'reliability' })),
  ...MORE,
  ...MORE2,
  ...OPTIMIZATION.map((l) => ({ ...l, cat: 'optimization' })),
].sort((a, b) => a.n - b.n);

export const NEXT_UP = ['Consistent hashing', 'Two-phase commit & distributed locks', 'Kafka internals & log compaction', 'Gossip protocols', 'Rate-limit algorithms in depth', 'Zero-downtime DB migrations', 'Data lakes & stream processing', 'Multi-tenancy', 'Edge computing & serverless', 'SLOs, SLIs & error budgets'];
