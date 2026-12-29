const store = new InMemoryStore(), mailer = new FakeMailer();
const svc = new OrderService(store, mailer);
svc.place({ id: 1, items: ['pen'], email: 'a@x.com' });
check('service works with in-memory fakes (no DB, no network)', store.saved.length === 1 && mailer.sent[0].to === 'a@x.com');
let err = null; try { svc.place({ id: 2, items: [], email: 'b@x.com' }); } catch (e) { err = e.message; }
check('business rule is testable in isolation', err === 'empty order' && store.saved.length === 1);
const failing = new OrderService({ save() { throw new Error('db down'); } }, mailer);
let e2 = null; try { failing.place({ id: 3, items: ['x'], email: 'c@x.com' }); } catch (e) { e2 = e.message; }
check('failure of a dependency is easy to simulate; no email goes out', e2 === 'db down' && mailer.sent.length === 1);
