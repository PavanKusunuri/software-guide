/* The in-depth layer of each Start Here lesson, by lesson id. Loaded with the Start Here page only. */
import talk from './talk.js';
import machine from './machine.js';
import data from './data.js';
import store from './store.js';
import many from './many.js';
import code from './code.js';
import layers from './layers.js';

export const DEEP = { ...talk, ...machine, ...data, ...store, ...many, ...code, layers };
