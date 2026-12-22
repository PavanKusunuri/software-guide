import Trace from './Trace.jsx';
import { SCENES } from './scenes.js';
import { ArrayLab, StringLab, PipelineLab, DebounceLab, CombinatorLab, LoopLab, CoercionLab, BubbleLab, ChainLab, DestructureLab } from './Labs.jsx';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BY_YEAR } from './content/index.js';

function Timeline({ go }) {
  const years = Object.keys(BY_YEAR).map(Number).sort((a, b) => a - b);
  const [y, setY] = useState(2015);
  const list = BY_YEAR[y] || [];
  return (
    <div className="jl">
      <div className="jl-years" role="tablist" aria-label="ECMAScript editions">
        {years.map((yr) => (
          <button key={yr} role="tab" aria-selected={yr === y} className={yr === y ? 'on' : ''} onClick={() => setY(yr)}>
            <b>{yr === 2015 ? 'ES6' : `ES${yr}`}</b><small>{yr}</small><i style={{ height: 6 + BY_YEAR[yr].length * 4 }} />
          </button>
        ))}
      </div>
      <div className="jl-feat">
        <h5>{y === 2015 ? 'ES6 / ES2015' : `ES${y}`} · {list.length} headline features</h5>
        <div className="jl-chips">
          <AnimatePresence mode="popLayout" initial={false}>
            {list.map((f) => (
              <motion.button layout key={`${y}-${f.name}`} className="jl-chip key link" onClick={() => go(f.topic)} initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} title="Open the lesson">
                {f.name}
              </motion.button>
            ))}
          </AnimatePresence>
        </div>
        <p className="pb-hintline">Click a feature to jump to its lesson. Bar height = how many headline features that year added.</p>
      </div>
    </div>
  );
}

const T = (id, label) => ({ title: label, C: () => <Trace scene={SCENES[id]} label={label} /> });

export const DEMOS = {
  stack: T('stack', 'The call stack, step by step'),
  hoist: T('hoist', 'Hoisting: creation phase vs execution phase'),
  closure: T('closure', 'A closure and its backpack'),
  this: T('this', 'What is `this` at each call?'),
  callback: T('callback', 'A callback travelling through the runtime'),
  loop: T('loop', 'The event loop: stack, microtasks, tasks'),
  promise: T('promise', 'A promise chain, state by state'),
  async: T('async', 'await pauses a function, not the page'),
  error: T('error', 'A thrown error unwinding the stack'),
  proto: T('proto', 'Prototype chain lookup'),
  new: T('new', 'What `new` does'),
  generator: T('generator', 'A generator pausing and resuming'),
  arrays: { title: 'Array method lab: edit the array, pick a method', C: ArrayLab },
  strings: { title: 'String method lab: edit the string and the arguments', C: StringLab },
  pipeline: { title: 'map → filter → reduce pipeline', C: PipelineLab },
  debounce: { title: 'Debounce vs throttle', C: DebounceLab },
  combinators: { title: 'Promise.all / allSettled / race / any', C: CombinatorLab },
  looplab: { title: 'The var vs let loop bug', C: LoopLab },
  coercion: { title: '== vs === vs Object.is lab', C: CoercionLab },
  bubbling: { title: 'Event capture & bubbling', C: BubbleLab },
  chain: { title: '?. and ?? lab', C: ChainLab },
  destructure: { title: 'Destructuring lab', C: DestructureLab },
  timeline: { title: 'ES timeline: click a year', C: Timeline },
};
