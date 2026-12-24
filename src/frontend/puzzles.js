/* Event-loop puzzles. `steps` is what the visualiser plays; the last step's `out`
   is the real output of `code` when it runs. */
export const PUZZLES = [
  {
    id: 'classic', name: 'Timer vs promise',
    code: `console.log('A');
setTimeout(() => console.log('B'), 0);
Promise.resolve().then(() => console.log('C'));
console.log('D');`,
    steps: [
      { line: 1, stack: ["console.log('A')"], micro: [], macro: [], out: ['A'], say: 'The script itself runs first, top to bottom.' },
      { line: 2, stack: ['setTimeout'], micro: [], macro: ['log B'], out: ['A'], say: 'The timer callback goes to the task queue. Zero ms means "soon", not "now".' },
      { line: 3, stack: ['.then'], micro: ['log C'], macro: ['log B'], out: ['A'], say: 'The promise is already resolved, so its callback goes to the microtask queue.' },
      { line: 4, stack: ["console.log('D')"], micro: ['log C'], macro: ['log B'], out: ['A', 'D'], say: 'Still synchronous code, so D prints before both callbacks.' },
      { line: 3, stack: ['log C'], micro: [], macro: ['log B'], out: ['A', 'D', 'C'], say: 'The stack is empty. ALL microtasks run before the next task.' },
      { line: 2, stack: ['log B'], micro: [], macro: [], out: ['A', 'D', 'C', 'B'], say: 'Only now does the loop take one task: the timer.' },
    ],
  },
  {
    id: 'await', name: 'async / await',
    code: `async function run() {
  console.log('1');
  await null;
  console.log('2');
}
run();
console.log('3');`,
    steps: [
      { line: 6, stack: ['run()'], micro: [], macro: [], out: [], say: 'Calling an async function runs it straight away, like any function.' },
      { line: 2, stack: ['run()', "console.log('1')"], micro: [], macro: [], out: ['1'], say: 'Everything before the first await is synchronous.' },
      { line: 3, stack: ['run()'], micro: ['rest of run()'], macro: [], out: ['1'], say: 'await pauses run() and queues the rest of it as a microtask, even for null.' },
      { line: 7, stack: ["console.log('3')"], micro: ['rest of run()'], macro: [], out: ['1', '3'], say: 'Control returns to the caller, which keeps going.' },
      { line: 4, stack: ['rest of run()'], micro: [], macro: [], out: ['1', '3', '2'], say: 'The script is finished, so the microtask resumes run().' },
    ],
  },
  {
    id: 'chain', name: 'Chained microtasks',
    code: `setTimeout(() => console.log('timeout'), 0);
Promise.resolve()
  .then(() => console.log('micro 1'))
  .then(() => console.log('micro 2'));
console.log('sync');`,
    steps: [
      { line: 1, stack: ['setTimeout'], micro: [], macro: ['timeout'], out: [], say: 'The timer callback waits in the task queue.' },
      { line: 3, stack: ['.then'], micro: ['micro 1'], macro: ['timeout'], out: [], say: 'Only the first .then is ready. The second waits for the first to finish.' },
      { line: 5, stack: ["console.log('sync')"], micro: ['micro 1'], macro: ['timeout'], out: ['sync'], say: 'Synchronous code always wins.' },
      { line: 3, stack: ['micro 1'], micro: ['micro 2'], macro: ['timeout'], out: ['sync', 'micro 1'], say: 'Running micro 1 resolves its promise, which queues micro 2.' },
      { line: 4, stack: ['micro 2'], micro: [], macro: ['timeout'], out: ['sync', 'micro 1', 'micro 2'], say: 'A microtask added during the drain still runs before the timer.' },
      { line: 1, stack: ['timeout'], micro: [], macro: [], out: ['sync', 'micro 1', 'micro 2', 'timeout'], say: 'The microtask queue is finally empty, so the timer gets its turn.' },
    ],
  },
];
