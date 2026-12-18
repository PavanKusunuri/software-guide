import { JS_TRACK } from './js.js';
import { REACT_TRACK } from './react.js';
import { NODE_TRACK } from './node.js';
import { MONGO_TRACK } from './mongo.js';

/* Numbers lessons in order and wires each track together. */
const finish = (t) => ({ ...t, lessons: t.lessons.map((l, i) => ({ ...l, n: i + 1 })) });

export const TRACKS = [JS_TRACK, REACT_TRACK, NODE_TRACK, MONGO_TRACK].map(finish);
export const TRACK_BY_ID = Object.fromEntries(TRACKS.map((t) => [t.id, t]));
