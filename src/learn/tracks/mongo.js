import { MONGO_TRACK } from '../mongo.js';
import { MONGO_MORE } from '../more/mongo.js';
import ANSWERS from '../more/answers/mongo.js';
import { finish } from '../finish.js';

export default finish(MONGO_TRACK, ANSWERS, MONGO_MORE);
