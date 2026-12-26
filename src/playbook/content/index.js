import { SCALE } from './scale.js';
import { DATABASE } from './database.js';
import { RELIABILITY } from './reliability.js';
import { MORE } from './more.js';
import { MORE2 } from './more2.js';
import { FOUNDATIONS } from './foundations.js';
import { STORAGE } from './storage.js';
import { DISTRIBUTED } from './distributed.js';

export const CATS = {
  foundations: { id: 'foundations', label: 'Foundations', icon: '🧮', color: '#f5c542', blurb: 'The numbers and network basics that every design decision rests on.' },
  scale: { id: 'scale', label: 'Scale', icon: '⚡', color: '#ff7a59', blurb: 'Handle more users by adding capacity, spreading load and avoiding repeated work.' },
  database: { id: 'database', label: 'Database', icon: '🗄️', color: '#3ddc84', blurb: 'The hardest layer to scale — make it fast, shared, split and safe.' },
  distributed: { id: 'distributed', label: 'Distributed systems', icon: '🛰️', color: '#7aa2ff', blurb: 'How machines that cannot trust clocks, networks or each other still agree.' },
  architecture: { id: 'architecture', label: 'Architecture', icon: '🏗️', color: '#b57bff', blurb: 'Patterns for building systems out of many cooperating parts, across the globe.' },
  reliability: { id: 'reliability', label: 'Reliability', icon: '🛡️', color: '#4cc9f0', blurb: 'Keep working when things inevitably fail, and know when they do.' },
};

export const LESSONS = [
  ...SCALE.map((l) => ({ ...l, cat: 'scale' })),
  ...DATABASE.map((l) => ({ ...l, cat: 'database' })),
  ...RELIABILITY.map((l) => ({ ...l, cat: 'reliability' })),
  ...MORE,
  ...MORE2,
  ...FOUNDATIONS,
  ...STORAGE,
  ...DISTRIBUTED,
].sort((a, b) => a.n - b.n);

export const NEXT_UP = ['Consistent hashing', 'Two-phase commit & distributed locks', 'Kafka internals & log compaction', 'Gossip protocols', 'Rate-limit algorithms in depth', 'Zero-downtime DB migrations', 'Data lakes & stream processing', 'Multi-tenancy', 'Edge computing & serverless', 'SLOs, SLIs & error budgets'];
