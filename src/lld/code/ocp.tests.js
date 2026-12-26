check('existing rules still work', engine.discount({ type: 'student', total: 100 }) === 10 && engine.discount({ type: 'vip', total: 100 }) === 20);
engine.register('employee', (o) => Math.min(o.total * 0.3, 50)); // new behaviour, zero edits to DiscountEngine
check('new customer type added without modifying existing code', engine.discount({ type: 'employee', total: 100 }) === 30 && engine.discount({ type: 'employee', total: 1000 }) === 50);
let err = null; try { engine.discount({ type: 'alien', total: 1 }); } catch (e) { err = e.message; }
check('unknown types fail loudly', err === 'unknown type alien');
