/* Follow-up questions for lesson 148: [question, short answer]. */
export const FU9 = {
  'workflow-engines': [
    ['A workflow engine, or just queues?', 'Queues are fine for one or two independent tasks. Once you are writing a status column, retry counters, a job that looks for stuck rows and undo logic, an engine already has all of that.'],
    ['Orchestration or choreography?', 'With orchestration one workflow tells each service what to do, which is easy to follow and monitor. With choreography services react to events: looser coupling, but the process is spread out and hard to see.'],
    ['How do you deploy new code while thousands of instances are still running?', 'Old instances must finish with the old logic or be moved deliberately. Use the engine’s versioning, or start new instances on a new workflow type and let the old ones drain.'],
  ],
};
