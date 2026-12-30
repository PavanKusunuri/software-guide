const events = [];            // WRITE side: an append-only log of facts
const balances = new Map();   // READ side: a view shaped for the screen

const balanceFromEvents = (account) =>            // the write side validates against its OWN data
  events.filter((e) => e.account === account).reduce((s, e) => s + (e.type === 'Deposited' ? e.amount : -e.amount), 0);

function project(e) {                             // keeps the read model up to date
  balances.set(e.account, (balances.get(e.account) ?? 0) + (e.type === 'Deposited' ? e.amount : -e.amount));
}

function handleCommand(cmd) {                     // COMMAND: validate, record a fact, change nothing else
  if (cmd.type === 'Withdraw' && balanceFromEvents(cmd.account) < cmd.amount) throw new Error('insufficient funds');
  const e = { type: cmd.type === 'Withdraw' ? 'Withdrawn' : 'Deposited', account: cmd.account, amount: cmd.amount };
  events.push(e);
  project(e);   // real systems do this asynchronously: the read side is eventually consistent
}

const query = (account) => balances.get(account) ?? 0;    // QUERY: never changes anything

handleCommand({ type: 'Deposit', account: 'a', amount: 100 });
handleCommand({ type: 'Withdraw', account: 'a', amount: 30 });
console.log(query('a'));   // 70
