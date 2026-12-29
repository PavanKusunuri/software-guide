// A fake channel that fails a given number of times, then works.
const fake = (failures = 0, Err = TemporaryError) => ({ calls: 0, out: [], async send(user, text) { this.calls++; if (failures-- > 0) throw new Err('down'); this.out.push(`${user}: ${text}`); } });
const waits = [];
const build = (channels, prefs) => {
  const preferences = new Preferences(); preferences.set('asha', prefs);
  const templates = new Templates().add('shipped', 'Hi {name}, order {order} is on its way.').add('login', 'New login from {city}.');
  return new Notifier({ channels, templates, preferences, wait: async (ms) => { waits.push(ms); } });
};
const shipped = (id) => ({ id, userId: 'asha', category: 'orders', template: 'shipped', data: { name: 'Asha', order: 7 } });

let push = fake(2), email = fake();
let n = build({ push, email }, { channels: ['push', 'email'], muted: ['promo'] });
let r = await n.notify(shipped('m1'));
check('the template is filled in', push.out[0] === 'asha: Hi Asha, order 7 is on its way.');
check('temporary errors are retried with growing pauses', r.via === 'push' && push.calls === 3 && waits.join() === '100,200');
check('the fallback is not used when the first channel works', email.calls === 0);
await Promise.all([n.notify(shipped('m1')), n.notify(shipped('m1'))]);
check('the same message id is delivered only once', push.out.length === 1);
r = await n.notify({ ...shipped('m2'), category: 'promo' });
check('a muted category is not sent', r.status === 'muted' && push.out.length === 1);

push = fake(99, PermanentError); email = fake();
n = build({ push, email }, { channels: ['push', 'email'], muted: ['security'] });
r = await n.notify({ id: 'm3', userId: 'asha', category: 'security', template: 'login', data: { city: 'Pune' } });
check('a permanent error goes to the next channel without a retry', r.via === 'email' && push.calls === 1);
check('security messages cannot be muted', email.out.length === 1);
n = build({ push: fake(99), email: fake(99) }, { channels: ['push', 'email'] });
r = await n.notify(shipped('m4'));
check('when everything fails, the caller learns why', r.status === 'failed' && r.errors.length === 2);
let missing = ''; try { await n.notify({ ...shipped('m5'), data: {} }); } catch (e) { missing = e.message; }
check('a missing template value is an error, not "Hi undefined"', missing.includes('name'));
