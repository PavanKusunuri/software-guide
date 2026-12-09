import { SCALE } from './scale.js';
import { DATABASE } from './database.js';
import { RELIABILITY } from './reliability.js';
import { MORE } from './more.js';
import { MORE2 } from './more2.js';
import { MORE3 } from './more3.js';
import { MORE4 } from './more4.js';
import { MORE5 } from './more5.js';

export const CATS = {
  scale: { id: 'scale', label: 'Scale', icon: '⚡', color: '#ff7a59', blurb: 'Handle more users by adding capacity, spreading load and avoiding repeated work.' },
  database: { id: 'database', label: 'Database', icon: '🗄️', color: '#3ddc84', blurb: 'The hardest layer to scale — make it fast, shared, split and safe.' },
  architecture: { id: 'architecture', label: 'Architecture', icon: '🏗️', color: '#b57bff', blurb: 'Patterns for building systems out of many cooperating parts, across the globe.' },
  design: { id: 'design', label: 'Code & Design', icon: '🧰', color: '#f5c542', blurb: 'API style and the code-level principles that keep systems easy to change and test.' },
  reliability: { id: 'reliability', label: 'Reliability', icon: '🛡️', color: '#4cc9f0', blurb: 'Keep working when things inevitably fail, and know when they do.' },
};

export const LESSONS = [
  ...SCALE.map((l) => ({ ...l, cat: 'scale' })),
  ...DATABASE.map((l) => ({ ...l, cat: 'database' })),
  ...RELIABILITY.map((l) => ({ ...l, cat: 'reliability' })),
  ...MORE,
  ...MORE2,
  ...MORE3,
  ...MORE4,
  ...MORE5,
].sort((a, b) => a.n - b.n);

export const NEXT_UP = ['Kafka internals & log compaction', 'Gossip protocols', 'Rate-limit algorithms in depth', 'Zero-downtime DB migrations', 'Data lakes & stream processing', 'Multi-tenancy', 'Edge computing & serverless', 'SLOs, SLIs & error budgets'];
