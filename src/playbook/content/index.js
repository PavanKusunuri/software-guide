import { SCALE } from './scale.js';
import { DATABASE } from './database.js';
import { RELIABILITY } from './reliability.js';
import { MORE } from './more.js';
import { MORE2 } from './more2.js';
import { OPTIMIZATION } from './optimization.js';
import { MORE3 } from './more3.js';
import { MORE4 } from './more4.js';
import { MORE5 } from './more5.js';
import { MORE6 } from './more6.js';
import { MORE7 } from './more7.js';
import { MORE8 } from './more8.js';
import { MORE9 } from './more9.js';
import { EXTRA } from './extra.js';
import { API_STYLES } from './apiStyles.js';
import { GAPS } from './gaps.js';
import { GAPS2 } from './gaps2.js';
import { MORE10 } from './more10.js';
import { MORE11 } from './more11.js';
import { FU1 } from '../followups1.js';
import { FU2 } from '../followups2.js';
import { FU3 } from '../followups3.js';
import { FU4 } from '../followups4.js';
import { FU5 } from '../followups5.js';
import { FU6 } from '../followups6.js';
import { FU7 } from '../followups7.js';
import { FU8 } from '../followups8.js';
import { FU9 } from '../followups9.js';
import DEEP_A from '../deeper/a.js';
import DEEP_B from '../deeper/b.js';
import DEEP_C from '../deeper/c.js';
import DEEP_D from '../deeper/d.js';
import DEEP_E from '../deeper/e.js';
import DEEP_F from '../deeper/f.js';
import DEEP_G from '../deeper/g.js';
import DEEP_H from '../deeper/h.js';

const FOLLOWUPS = { ...FU1, ...FU2, ...FU3, ...FU4, ...FU5, ...FU6, ...FU7, ...FU8, ...FU9 };

/* Longer explanation (`more`) for each follow-up answer (q) and term (t), by lesson id. */
export const DEEPER = { ...DEEP_A, ...DEEP_B, ...DEEP_C, ...DEEP_D, ...DEEP_E, ...DEEP_F, ...DEEP_G, ...DEEP_H };

export const CATS = {
  optimization: {
    id: 'optimization', label: 'Optimization', icon: '🚀', color: '#ffd166', blurb: 'Make backend APIs respond faster: measure, then remove the waiting. Includes Node.js, Django and FastAPI.',
    // lessons from other categories that are also optimisation tools
    related: ['n-plus-one', 'cache-stampede', 'query-optimization', 'indexes', 'connection-pooling', 'pagination', 'redis-cache', 'cdn', 'replication', 'load-balancer', 'health-checks', 'queues', 'timeouts-retries', 'monitoring', 'load-testing'],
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
  ...MORE3,
  ...MORE4,
  ...MORE5,
  ...MORE6,
  ...MORE7,
  ...MORE8,
  ...MORE9,
  ...EXTRA,
  ...API_STYLES,
  ...GAPS,
  ...GAPS2,
  ...MORE10,
  ...MORE11,
  ...OPTIMIZATION.map((l) => ({ ...l, cat: 'optimization' })),
].map((l) => ({
  ...l,
  followups: (FOLLOWUPS[l.id] || []).map(([q, hint], i) => ({ q, hint, more: DEEPER[l.id]?.q?.[i] })),
  terms: l.terms.map((t, i) => ({ ...t, more: DEEPER[l.id]?.t[i] })),
})).sort((a, b) => a.n - b.n);

/* Topics announced but not written yet. The "coming next" box is hidden while this is empty. */
export const NEXT_UP = [];
