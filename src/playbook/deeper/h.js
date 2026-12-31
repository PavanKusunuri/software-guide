/* Longer answers for lesson 148: q matches the three follow-ups, t the three terms. */
export default {
  'workflow-engines': {
    q: [
      'Example: “send a welcome email” is a queue job. “Create the account, verify identity, wait up to a week for documents, then open the account or cancel” is a workflow. The engine also shows where every instance is right now, which support teams ask for daily.',
      'Many systems mix them: one service orchestrates the steps of an order, where the sequence and the undo matter, and publishes an “order completed” event that analytics and marketing react to on their own.',
      'Example: you add a fraud check before the charge. An instance that already passed that point would find an unexpected step on replay. A version marker in the code sends old histories down the old path until none are left.',
    ],
    t: [
      'It is both the recovery mechanism and an audit trail. Very long histories slow replay, so loops are usually restarted with a fresh history from time to time.',
      'Activities get timeouts and retry policies. A long one should report progress now and then, so that a dead worker is noticed quickly.',
      'It is not a database rollback: others may already have seen the earlier step. A refund appears on a statement, and an email can only be followed by a correction.',
    ],
  },
};
