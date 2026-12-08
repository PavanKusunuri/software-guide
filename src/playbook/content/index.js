import { SCALE } from './scale.js';
import { DATABASE } from './database.js';
import { RELIABILITY } from './reliability.js';

export const CATS = {
  scale: { id: 'scale', label: 'Scale', icon: '⚡', color: '#ff7a59', blurb: 'Handle more users by adding capacity, spreading load and avoiding repeated work.' },
  database: { id: 'database', label: 'Database', icon: '🗄️', color: '#3ddc84', blurb: 'The hardest layer to scale — make it fast, shared, split and safe.' },
  reliability: { id: 'reliability', label: 'Reliability', icon: '🛡️', color: '#4cc9f0', blurb: 'Keep working when things inevitably fail, and know when they do.' },
};

export const LESSONS = [
  ...SCALE.map((l) => ({ ...l, cat: 'scale' })),
  ...DATABASE.map((l) => ({ ...l, cat: 'database' })),
  ...RELIABILITY.map((l) => ({ ...l, cat: 'reliability' })),
];

export const NEXT_UP = ['DNS & GeoDNS', 'API gateway', 'Idempotency keys', 'CAP theorem', 'Event-driven architecture', 'CQRS', 'Bulkheads', 'Blue-green & canary deploys', 'Distributed tracing', 'Multi-region design'];
