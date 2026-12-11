const s = new Splitwise();
const shares = s.addExpense({ paidBy: 'amy', amount: 1000, users: ['amy', 'bob', 'cat'] });
check('equal split gives the remainder cent to the first user', shares.amy === 334 && shares.bob === 333 && shares.cat === 333);
check('shares always add up exactly', Object.values(shares).reduce((a, b) => a + b, 0) === 1000);
check('payer is owed what the others owe', s.balance('amy') === 666 && s.balance('bob') === -333);
s.addExpense({ paidBy: 'bob', amount: 3000, users: ['amy', 'bob'], type: 'exact', detail: { amy: 2000, bob: 1000 } });
s.addExpense({ paidBy: 'cat', amount: 1001, users: ['amy', 'bob', 'cat'], type: 'percent', detail: { amy: 50, bob: 30, cat: 20 } });
const total = [...s.net.values()].reduce((a, b) => a + b, 0);
check('balances across everyone always sum to zero', total === 0);
let bad = false; try { s.addExpense({ paidBy: 'amy', amount: 100, users: ['amy', 'bob'], type: 'percent', detail: { amy: 60, bob: 60 } }); } catch (e) { bad = true; }
check('invalid percentages are rejected', bad);
const plan = s.simplify();
check('settle-up needs at most (people - 1) payments', plan.length <= 2);
const settled = new Map(s.net); plan.forEach((p) => { settled.set(p.from, settled.get(p.from) + p.amount); settled.set(p.to, settled.get(p.to) - p.amount); });
check('following the plan brings everyone to zero', [...settled.values()].every((v) => v === 0));
log(plan);
