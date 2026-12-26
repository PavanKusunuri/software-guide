/* Every track at once: for build scripts and tests. Pages load one track each from ./tracks/ (see src/pages.jsx). */
import css from './tracks/css.js';
import js from './tracks/js.js';
import ts from './tracks/ts.js';
import react from './tracks/react.js';
import next from './tracks/next.js';
import node from './tracks/node.js';
import nest from './tracks/nest.js';
import sql from './tracks/sql.js';
import mongo from './tracks/mongo.js';
import CSS_ANSWERS from './more/answers/css.js';
import JS_ANSWERS from './more/answers/js.js';
import TS_ANSWERS from './more/answers/ts.js';
import REACT_ANSWERS from './more/answers/react.js';
import NEXT_ANSWERS from './more/answers/next.js';
import NODE_ANSWERS from './more/answers/node.js';
import NEST_ANSWERS from './more/answers/nest.js';
import SQL_ANSWERS from './more/answers/sql.js';
import MONGO_ANSWERS from './more/answers/mongo.js';

/* Second paragraph (`more`) for each interview answer: the reasoning, an example or the likely follow-up. */
export const ANSWERS = { css: CSS_ANSWERS, js: JS_ANSWERS, ts: TS_ANSWERS, react: REACT_ANSWERS, next: NEXT_ANSWERS, node: NODE_ANSWERS, nest: NEST_ANSWERS, sql: SQL_ANSWERS, mongo: MONGO_ANSWERS };

export const TRACKS = [css, js, ts, react, next, node, nest, sql, mongo];
export const TRACK_INFO = TRACKS.map(({ id, ep, icon, name, lessons }) => ({ id, ep, icon, name, lessons: lessons.length }));
export const TRACK_BY_ID = Object.fromEntries(TRACKS.map((t) => [t.id, t]));
