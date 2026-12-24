import { JS_TRACK } from './js.js';
import { REACT_TRACK } from './react.js';
import { NODE_TRACK } from './node.js';
import { MONGO_TRACK } from './mongo.js';
import { TS_TRACK } from './ts.js';
import { SQL_TRACK } from './sql.js';
import { NEXT_TRACK } from './nextjs.js';
import { NEST_TRACK } from './nest.js';
import { ENRICH } from './enrich.js';
import { SQL_MORE } from './more/sql.js';
import { NEXT_MORE } from './more/next.js';
import { REACT_MORE } from './more/react.js';
import { NODE_MORE } from './more/node.js';
import JS_ANSWERS from './more/answers/js.js';
import TS_ANSWERS from './more/answers/ts.js';
import NEST_ANSWERS from './more/answers/nest.js';
import REACT_ANSWERS from './more/answers/react.js';
import NEXT_ANSWERS from './more/answers/next.js';
import NODE_ANSWERS from './more/answers/node.js';
import SQL_ANSWERS from './more/answers/sql.js';
import MONGO_ANSWERS from './more/answers/mongo.js';

/* Deep-dive lessons live in ./more; each one names the lesson it follows (`after`, null = first). */
const MORE = { sql: SQL_MORE, next: NEXT_MORE, react: REACT_MORE, node: NODE_MORE };
const ordered = (t) => (MORE[t.id] || []).reduce((list, l) => {
  const at = l.after === null ? 0 : list.findIndex((x) => x.id === l.after) + 1;
  if (l.after !== null && at === 0) throw new Error(`${t.id}/${l.id}: unknown "after" lesson ${l.after}`);
  return [...list.slice(0, at), l, ...list.slice(at)];
}, t.lessons);

/* Second paragraph (`more`) for each interview answer: the reasoning, an example or the likely follow-up. */
export const ANSWERS = { js: JS_ANSWERS, ts: TS_ANSWERS, nest: NEST_ANSWERS, react: REACT_ANSWERS, next: NEXT_ANSWERS, node: NODE_ANSWERS, sql: SQL_ANSWERS, mongo: MONGO_ANSWERS };
const deepen = (t, l) => l.interview.map((x, i) => ({ ...x, more: ANSWERS[t.id][l.id]?.[i] }));

/* Numbers lessons in order and wires each track together. */
const finish = (t) => ({ ...t, ep: `dev-${t.id}`, lessons: ordered(t).map((l, i) => ({ ...l, ...(ENRICH[`${t.id}/${l.id}`] || {}), interview: deepen(t, l), n: i + 1 })) });

export const TRACKS = [JS_TRACK, TS_TRACK, REACT_TRACK, NEXT_TRACK, NODE_TRACK, NEST_TRACK, SQL_TRACK, MONGO_TRACK].map(finish);
export const TRACK_BY_ID = Object.fromEntries(TRACKS.map((t) => [t.id, t]));
export const TRACK_BY_EP = Object.fromEntries(TRACKS.map((t) => [t.ep, t]));

export const TOTAL_LESSONS = TRACKS.reduce((a, t) => a + t.lessons.length, 0);
export const TOTAL_CONCEPTS = TRACKS.reduce((a, t) => a + new Set(t.lessons.flatMap((l) => l.covers)).size, 0);
