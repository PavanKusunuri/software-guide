const s = new ChatService();
['ann', 'ben', 'cem', 'eve'].forEach((x) => s.register(x, x.toUpperCase()));
const fails = (f) => { try { f(); return false; } catch (e) { return true; } };

check('strangers cannot write to each other', fails(() => s.direct('ann', 'ben')));
s.requestContact('ann', 'ben'); s.accept('ben', 'ann');
s.requestContact('cem', 'ann'); s.accept('ann', 'cem');
const dm = s.direct('ann', 'ben');
check('the same pair has one chat', s.direct('ben', 'ann') === dm);

const got = [];
const leave = s.connect('ben', (m) => got.push(m.text));
s.send('ann', dm.id, 'hi');
check('an online user gets it at once', got.join() === 'hi');
leave();
s.send('ann', dm.id, 'are you there?');
check('an offline user finds it later', got.length === 1 && s.unread('ben', dm.id) === 2);
s.markRead('ben', dm.id);
check('reading clears the counter', s.unread('ben', dm.id) === 0);
check('own messages are never unread', s.unread('ann', dm.id) === 0);

const g = s.createGroup('ann', ['ben', 'cem']);
s.send('ben', g.id, 'hello group');
check('groups deliver to all others', s.unread('ann', g.id) === 1 && s.unread('cem', g.id) === 1 && s.unread('ben', g.id) === 0);
check('outsiders cannot write into a group', fails(() => s.send('eve', g.id, 'spam')));
check('messages are numbered in order', dm.messages.map((m) => m.seq).join() === '1,2');

s.block('ben', 'ann');
check('a blocked person cannot write any more', fails(() => s.send('ann', dm.id, 'hello?')));
s.requestContact('ann', 'ben');
check('a request from a blocked person is ignored', s.user('ben').requests.size === 0);
log('chats:', [...s.chats.keys()]);
