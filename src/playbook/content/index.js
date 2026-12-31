import { SCALE } from './scale.js';
import { DATABASE } from './database.js';
import { RELIABILITY } from './reliability.js';
import { MORE } from './more.js';
import { MORE2 } from './more2.js';
import { ADVANCED } from './advanced.js';

export const CATS = {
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
  ...ADVANCED,
].sort((a, b) => a.n - b.n);
