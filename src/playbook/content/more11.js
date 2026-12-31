/* Lesson 148. Numbers in the text are teaching examples. */
const q = (question, options, answer, why, notes) => ({ q: question, options, answer, why, notes });

export const MORE11 = [
  {
    id: 'workflow-engines', n: 148, cat: 'architecture', icon: '🧭', title: 'Workflow engines',
    tagline: 'Processes of many steps that survive crashes, deploys and days of waiting.',
    problem: 'An order is charged, then waits two days for the warehouse. A deploy restarts the server in between. The customer has paid, nothing is shipped, and no log says where the process stopped.',
    idea: [
      'Many business processes have **several steps**, call **other systems** and can take **days**: an order, a sign-up, a loan approval. Written as one ordinary function, the progress lives only in memory, so a crash or a deploy forgets where it was.',
      'A **workflow engine** stores that progress. It records each finished step in a **history**, and after a crash another worker rebuilds the state from it and carries on. Retries, timeouts, long **timers** and waiting for a person are built in.',
      'Steps that touch the outside world (often called **activities**) can still run **more than once**, because a worker may die after acting and before recording. Make them **idempotent**. When a later step fails for good, run **compensating** steps that undo the earlier ones: the **saga** pattern.',
    ],
    steps: [
      { t: 'Define', d: 'Write the steps as code, a state machine or a graph of tasks.' },
      { t: 'Start', d: 'The engine stores the new instance and queues the first task.' },
      { t: 'Run and record', d: 'Workers run tasks; each result is added to the history.' },
      { t: 'Recover or finish', d: 'After a failure, continue from the history; compensate if needed.' },
    ],
    tryIt: [
      'Crash plain code during the wait: the customer has paid and nothing is ever shipped.',
      'Switch to the engine: a new worker carries on from the history.',
      'Crash at the charge before it is recorded, with no idempotency key: charged twice.',
      'Make shipping fail for good and watch the refund and release steps.',
    ],
    terms: [
      { t: 'History', d: 'The stored list of what a workflow instance has done, with each result.' },
      { t: 'Activity', d: 'One step that does real work outside the engine, such as a payment call.' },
      { t: 'Compensation', d: 'A step that undoes the effect of an earlier one that had succeeded.' },
    ],
    use: ['Order fulfilment, payments, subscriptions and onboarding.', 'Processes that wait hours or days for a timer, a message or a person.', 'Data pipelines of dependent jobs, where only the failed job should run again.'],
    watch: [
      'Where the engine replays your code, that code must be **deterministic**: no direct clock, random numbers or network calls.',
      'Changing the code while instances are running can break them. Version your workflows.',
      'It is another system to run and learn. For one task with a retry, a queue is enough.',
    ],
    code: { title: 'A tiny durable runner: finished steps are not run again', lang: 'js', src: `// \`store\` keeps the history of each instance: [{ name, result }] or [{ name, error }]
async function run(id, workflow, store) {
  const history = await store.load(id);
  let position = 0;

  async function step(name, action) {
    let done = history[position];
    position += 1;

    if (!done) {                                     // not done yet: do it, then write it down
      try {
        done = { name, result: await action(\`\${id}:\${name}\`) };   // the key makes a repeat harmless
      } catch (error) {
        done = { name, error: error.message };       // a real engine retries before giving up
      }
      await store.append(id, done);
    }
    if (done.name !== name) throw new Error('the code no longer matches the history');
    if (done.error) throw new Error(done.error);
    return done.result;                              // replayed steps have no side effect
  }

  return workflow(step);
}

async function order(step) {                         // stock, payments, warehouse: your services
  await step('reserve', (key) => stock.reserve(key));
  const payment = await step('charge', (key) => payments.charge(key, 49));
  try {
    await step('ship', (key) => warehouse.ship(key));
    return 'shipped';
  } catch {
    await step('refund', (key) => payments.refund(key, payment));
    await step('release', (key) => stock.release(key));
    return 'refunded';
  }
}` },
    real: 'Temporal, which grew out of the Cadence engine built at Uber, rebuilds a workflow by replaying its event history, so workflow code must be deterministic. AWS Step Functions Standard workflows can run for up to one year.',
    quiz: q(
      'A worker charges a card and crashes before the result is recorded. What happens next, and what protects the customer?',
      ['The engine knows the card was charged and skips the step', 'The step runs again, and an idempotency key stops a second charge', 'The whole workflow is cancelled', 'Nothing happens until someone restarts it by hand'], 1,
      'An engine only knows what was recorded, so it runs the step again. The payment service must recognise the repeat.',
      ['It cannot know about a result that was never written down.', '', 'A crashed worker is not a failed business process.', 'Carrying on by itself is the point of the engine.'],
    ),
  },
];
