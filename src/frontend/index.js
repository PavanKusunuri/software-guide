import { RENDERING } from './m1.js';
import { PERFORMANCE } from './m2.js';
import { STATE } from './m3.js';
import { NETWORKING } from './m4.js';
import { ARCHITECTURE } from './m5.js';
import { CACHING } from './m6.js';
import { SECURITY } from './m7.js';
import { ACCESSIBILITY } from './m8.js';
import { OBSERVABILITY } from './m9.js';

export const MODULES = [RENDERING, PERFORMANCE, STATE, NETWORKING, ARCHITECTURE, CACHING, SECURITY, ACCESSIBILITY, OBSERVABILITY]
  .map((m, i) => ({ ...m, n: i + 1, topics: m.topics.map(([title, what, tip], j) => ({ n: j + 1, title, what, tip })) }));
export const BY_ID = Object.fromEntries(MODULES.map((m) => [m.id, m]));
