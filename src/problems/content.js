import { BATCH1 } from './data1.js';
import { BATCH2 } from './data2.js';
import { BATCH3 } from './data3.js';
import { BATCH4 } from './data4.js';
import { BATCH5 } from './data5.js';
import { BATCH6 } from './data6.js';
import { BATCH7 } from './data7.js';
import { BATCH8 } from './data8.js';
import { BATCH9 } from './data9.js';
import { BATCH10 } from './data10.js';
import { BATCH11 } from './data11.js';
import { BATCH12 } from './data12.js';
import { BATCH13 } from './data13.js';

export const PROBLEM_GROUPS = [
  { id: 'apps', label: 'Product systems', icon: '📱', color: '#4cc9f0', blurb: 'The classic "design X" questions: links, feeds, search, files and documents.' },
  { id: 'core', label: 'Building blocks', icon: '🧱', color: '#b57bff', blurb: 'Infrastructure you are expected to reason about: limiters, caches, stores, queues and schedulers.' },
  { id: 'money', label: 'Transactions & real time', icon: '💳', color: '#ff7a59', blurb: 'Correctness under concurrency: bookings, orders, trading, dispatch and live media.' },
  { id: 'ai', label: 'Search, news & AI', icon: '🤖', color: '#46d18c', blurb: 'Finding and generating: web search, news, recommendations, AI chat, agents and answers from company documents.' },
  { id: 'surge', label: 'Traffic surges & booking', icon: '🔥', color: '#ffd166', blurb: 'Tatkal rushes, sale-day crashes, live scores and seat inventory: what breaks when everyone arrives at once.' },
];

const ALL = [...BATCH1, ...BATCH2, ...BATCH3, ...BATCH4, ...BATCH5, ...BATCH6, ...BATCH7, ...BATCH8, ...BATCH9, ...BATCH10, ...BATCH11, ...BATCH12, ...BATCH13];
export const PROBLEMS = ALL.map((p, i) => ({ ...p, n: i + 1 }));
export const BY_ID = Object.fromEntries(PROBLEMS.map((p) => [p.id, p]));
