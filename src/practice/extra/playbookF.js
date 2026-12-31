/* Extra questions for content/more11.js: id -> [[question, options, index of the answer, why]]. */
export default {
  'workflow-engines': [
    ['Why must replayed workflow code be deterministic?', ['To run faster', 'On replay it must ask for the same steps in the same order as the history', 'To use less memory', 'So that it can be compiled'], 1, 'If the code takes a different path, the recorded results no longer fit.'],
    ['A process must wait three days and then send a reminder. What is the sound way?', ['Sleep inside a web request', 'A durable timer kept by the engine', 'A loop in memory that checks the clock', 'Ask the user to click again'], 1, 'A durable timer survives restarts and deploys.'],
  ],
};
