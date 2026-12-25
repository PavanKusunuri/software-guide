/* Everything the Code Lab teaches, in one place. scripts/gen-codelab.mjs imports this file in Node
 * (so keep it free of JSX and browser APIs) and runs every snippet to produce generated.json. */
import jsArray from './data/js-array.js';
import jsString from './data/js-string.js';
import jsObject from './data/js-object.js';
import pyList from './data/py-list.js';
import pyStr from './data/py-str.js';
import pyDict from './data/py-dict.js';
import pyTuple from './data/py-tuple.js';
import pySet from './data/py-set.js';
import datatypes from './data/py-datatypes.js';
import oop from './data/oop.js';

export const JS_TYPES = [jsArray, jsString, jsObject];
export const PY_TYPES = [pyList, pyStr, pyDict, pyTuple, pySet];
export const PY_DATATYPES = datatypes;
export const OOP_GROUPS = oop.OOP_GROUPS;
export const OOP_TOPICS = oop.OOP_TOPICS;
