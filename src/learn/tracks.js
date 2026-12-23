import { JS_TRACK } from './js.js';
import { REACT_TRACK } from './react.js';
import { NODE_TRACK } from './node.js';
import { MONGO_TRACK } from './mongo.js';
import { TS_TRACK } from './ts.js';
import { SQL_TRACK } from './sql.js';
import { NEXT_TRACK } from './nextjs.js';
import { NEST_TRACK } from './nest.js';
import { ENRICH } from './enrich.js';

/* Numbers lessons in order and wires each track together. */
const finish = (t) => ({ ...t, ep: `dev-${t.id}`, lessons: t.lessons.map((l, i) => ({ ...l, ...(ENRICH[`${t.id}/${l.id}`] || {}), n: i + 1 })) });

export const TRACKS = [JS_TRACK, TS_TRACK, REACT_TRACK, NEXT_TRACK, NODE_TRACK, NEST_TRACK, SQL_TRACK, MONGO_TRACK].map(finish);
export const TRACK_BY_ID = Object.fromEntries(TRACKS.map((t) => [t.id, t]));
export const TRACK_BY_EP = Object.fromEntries(TRACKS.map((t) => [t.ep, t]));

export const TOTAL_LESSONS = TRACKS.reduce((a, t) => a + t.lessons.length, 0);
export const TOTAL_CONCEPTS = TRACKS.reduce((a, t) => a + new Set(t.lessons.flatMap((l) => l.covers)).size, 0);
